import * as THREE from 'three';
import { TrackConfig } from '../types';
import { voxelRes } from './VoxelResources';

export interface TrackSample {
  s: number;
  pos: THREE.Vector3;
  tangent: THREE.Vector3;
  right: THREE.Vector3;
}

export interface RampInfo {
  sStart: number;
  sEnd: number;
  lateralOffset: number;
  halfWidth: number;
  height: number;
}

export interface BoostPadInfo {
  sStart: number;
  sEnd: number;
  lateral: number;
  halfWidth: number;
}

export interface PickupObject {
  id: number;
  kind: 'bubble' | 'fish';
  s: number;
  lateral: number;
  pos: THREE.Vector3;
  mesh: THREE.Object3D;
  respawnTimer: number;
}

export class BuiltTrack {
  public readonly group = new THREE.Group();
  public readonly config: TrackConfig;
  public readonly samples: TrackSample[] = [];
  public readonly totalLength: number;
  public readonly ramps: RampInfo[] = [];
  public readonly boostPads: BoostPadInfo[] = [];
  public readonly pickups: PickupObject[] = [];
  public readonly minimapPoints: Array<{ x: number; y: number }> = [];

  private spectatorMesh: THREE.InstancedMesh | null = null;
  private spectatorMatrices: THREE.Matrix4[] = [];
  private spectatorPhases: number[] = [];
  private cloudGroup = new THREE.Group();
  private balloonGroup = new THREE.Group();
  private birdGroup = new THREE.Group();
  private animTime = 0;

  public minX = 0;
  public maxX = 1;
  public minZ = 0;
  public maxZ = 1;

  constructor(config: TrackConfig) {
    this.config = config;

    // 1. Build smooth closed CatmullRomCurve3 (960 samples untuk lintasan 5x lebih panjang!)
    const pts = config.controlPoints.map((p) => new THREE.Vector3(p.x, p.y ?? 0, p.z));
    const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.5);
    const numSamples = 960;
    const rawPts = curve.getSpacedPoints(numSamples);

    let accumS = 0;
    this.minX = Infinity;
    this.maxX = -Infinity;
    this.minZ = Infinity;
    this.maxZ = -Infinity;

    for (let i = 0; i < numSamples; i++) {
      const curr = rawPts[i];
      const next = rawPts[(i + 1) % numSamples];
      const prev = rawPts[(i - 1 + numSamples) % numSamples];
      if (i > 0) {
        accumS += curr.distanceTo(rawPts[i - 1]);
      }
      const tangent = new THREE.Vector3().subVectors(next, prev).normalize();
      const right = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

      this.samples.push({ s: accumS, pos: curr.clone(), tangent, right });
      if (curr.x < this.minX) this.minX = curr.x;
      if (curr.x > this.maxX) this.maxX = curr.x;
      if (curr.z < this.minZ) this.minZ = curr.z;
      if (curr.z > this.maxZ) this.maxZ = curr.z;
    }
    this.totalLength = accumS + rawPts[numSamples - 1].distanceTo(rawPts[0]);

    // Minimap polyline (72 titik agar bentuk sirkuit panjang terlihat jelas)
    const spanX = Math.max(1, this.maxX - this.minX);
    const spanZ = Math.max(1, this.maxZ - this.minZ);
    const pad = 0.1;
    for (let i = 0; i < 72; i++) {
      const sample = this.samples[Math.floor((i / 72) * this.samples.length)];
      this.minimapPoints.push({
        x: pad + ((sample.pos.x - this.minX) / spanX) * (1 - pad * 2),
        y: pad + ((sample.pos.z - this.minZ) / spanZ) * (1 - pad * 2)
      });
    }

    this.buildGround();
    this.buildSkyAndClouds();
    this.buildRoadMesh();
    this.buildStartArchAndGantries();
    this.buildRampsAndBoostPads();
    this.buildPickups();
    this.buildDecorationsInstanced();
  }

  public normalizeToMinimap(x: number, z: number): { x: number; y: number } {
    const spanX = Math.max(1, this.maxX - this.minX);
    const spanZ = Math.max(1, this.maxZ - this.minZ);
    const pad = 0.1;
    return {
      x: pad + ((x - this.minX) / spanX) * (1 - pad * 2),
      y: pad + ((z - this.minZ) / spanZ) * (1 - pad * 2)
    };
  }

  public wrapS(s: number): number {
    let r = s % this.totalLength;
    if (r < 0) r += this.totalLength;
    return r;
  }

  public getSampleAtS(s: number): { pos: THREE.Vector3; tangent: THREE.Vector3; right: THREE.Vector3 } {
    const ws = this.wrapS(s);
    const n = this.samples.length;
    const fIdx = (ws / this.totalLength) * n;
    const i0 = Math.floor(fIdx) % n;
    const i1 = (i0 + 1) % n;
    const t = fIdx - Math.floor(fIdx);

    const a = this.samples[i0];
    const b = this.samples[i1];
    return {
      pos: new THREE.Vector3().lerpVectors(a.pos, b.pos, t),
      tangent: new THREE.Vector3().lerpVectors(a.tangent, b.tangent, t).normalize(),
      right: new THREE.Vector3().lerpVectors(a.right, b.right, t).normalize()
    };
  }

  public projectPosition(
    x: number,
    z: number,
    hintS?: number
  ): { s: number; lateral: number; groundY: number; tangent: THREE.Vector3; right: THREE.Vector3; center: THREE.Vector3 } {
    const n = this.samples.length;
    let bestIdx = 0;
    let bestDistSq = Infinity;

    if (hintS !== undefined) {
      const centerIdx = Math.floor((this.wrapS(hintS) / this.totalLength) * n) % n;
      const window = 34;
      for (let offset = -window; offset <= window; offset++) {
        const idx = (centerIdx + offset + n) % n;
        const p = this.samples[idx].pos;
        const dx = x - p.x;
        const dz = z - p.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          bestIdx = idx;
        }
      }
    } else {
      for (let idx = 0; idx < n; idx++) {
        const p = this.samples[idx].pos;
        const dx = x - p.x;
        const dz = z - p.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          bestIdx = idx;
        }
      }
    }

    const s0 = this.samples[bestIdx];
    const relX = x - s0.pos.x;
    const relZ = z - s0.pos.z;
    const along = relX * s0.tangent.x + relZ * s0.tangent.z;
    const lateral = relX * s0.right.x + relZ * s0.right.z;
    const s = this.wrapS(s0.s + along);
    const exact = this.getSampleAtS(s);

    return {
      s,
      lateral,
      groundY: exact.pos.y,
      tangent: exact.tangent,
      right: exact.right,
      center: exact.pos
    };
  }

  public getRampHeightAt(s: number, lateral: number): { height: number; onRamp: boolean; nearEnd: boolean } {
    const ws = this.wrapS(s);
    for (const ramp of this.ramps) {
      if (ws >= ramp.sStart && ws <= ramp.sEnd && Math.abs(lateral - ramp.lateralOffset) <= ramp.halfWidth) {
        const t = (ws - ramp.sStart) / (ramp.sEnd - ramp.sStart);
        return {
          height: t * ramp.height,
          onRamp: true,
          nearEnd: t >= 0.78
        };
      }
    }
    return { height: 0, onRamp: false, nearEnd: false };
  }

  public isOnBoostPad(s: number, lateral: number): boolean {
    const ws = this.wrapS(s);
    for (const pad of this.boostPads) {
      if (ws >= pad.sStart && ws <= pad.sEnd && Math.abs(lateral - pad.lateral) <= pad.halfWidth) {
        return true;
      }
    }
    return false;
  }

  private buildGround(): void {
    // Tekstur voxel Minecraft-style menempel rapat tepat di bawah aspal (tanpa celah melayang!)
    const tex = voxelRes.getVoxelTileTexture(this.config.groundColor, 180, 180, 14);
    const geo = new THREE.PlaneGeometry(2600, 2600);
    const mat = new THREE.MeshLambertMaterial({ map: tex });
    const ground = new THREE.Mesh(geo, mat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.04;
    this.group.add(ground);
  }

  private buildSkyAndClouds(): void {
    const isNight = this.config.theme === 'gang_neon' || this.config.theme === 'pasar_malam';
    const isSunnyRainbow =
      this.config.theme === 'komplek' ||
      this.config.theme === 'taman_kota' ||
      this.config.theme === 'pantai' ||
      this.config.theme === 'grand_prix';

    // Gradient Sky Dome (dengan bintang malam berkedip untuk Gang Neon & Pasar Malam!)
    const skyDome = voxelRes.makeSkyDome(this.config.skyColor, this.config.fogColor, isNight, 1480);
    this.group.add(skyDome);

    // Matahari / Bulan Voxel + Halo Cahaya
    const sunColor = isNight ? 0xe0f2fe : 0xfef08a;
    const sunEmissive = isNight ? 0x38bdf8 : 0xfacc15;
    const sun = voxelRes.makeBox(42, 42, 42, sunColor, 420, 265, -520, sunEmissive);
    const sunHalo = voxelRes.makeBox(74, 74, 18, sunColor, 420, 265, -535, sunEmissive, isNight ? 0.18 : 0.28);
    this.group.add(sun, sunHalo);

    // Pelangi Voxel di cakrawala untuk lintasan cerah
    if (isSunnyRainbow) {
      const rainbow = voxelRes.makeVoxelRainbow(14);
      rainbow.position.set(-180, -40, -680);
      rainbow.rotation.y = 0.28;
      this.group.add(rainbow);
    }

    // Burung Voxel kecil berputar santai di langit
    if (!isNight) {
      const birdMatrices: THREE.Matrix4[] = [];
      const bDummy = new THREE.Object3D();
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        const rad = 160 + (i % 4) * 55;
        bDummy.position.set(Math.cos(ang) * rad, 58 + (i % 3) * 12, Math.sin(ang) * rad);
        bDummy.rotation.set(0, -ang, 0);
        bDummy.scale.set(4.5, 0.7, 1.8);
        bDummy.updateMatrix();
        birdMatrices.push(bDummy.matrix.clone());
      }
      const birdIM = new THREE.InstancedMesh(voxelRes.unitBox, voxelRes.getBasic(0xf8fafc, 0.9), birdMatrices.length);
      birdMatrices.forEach((m, i) => birdIM.setMatrixAt(i, m));
      birdIM.instanceMatrix.needsUpdate = true;
      this.birdGroup.add(birdIM);
      this.group.add(this.birdGroup);
    }

    // Awan Voxel kotak-kotak di langit (InstancedMesh -> 1 draw call!)
    const cloudMatrices: THREE.Matrix4[] = [];
    const dummy = new THREE.Object3D();
    let seed = this.config.level * 911 + 7;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 42; i++) {
      const cx = (rand() - 0.5) * 1450;
      const cy = 95 + rand() * 55;
      const cz = (rand() - 0.5) * 1450;
      const w = 28 + rand() * 36;
      const d = 16 + rand() * 20;
      dummy.position.set(cx, cy, cz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(w, 6 + rand() * 4, d);
      dummy.updateMatrix();
      cloudMatrices.push(dummy.matrix.clone());

      // Upper cloud puff
      dummy.position.set(cx + (rand() - 0.5) * 8, cy + 4.5, cz);
      dummy.scale.set(w * 0.62, 5, d * 0.72);
      dummy.updateMatrix();
      cloudMatrices.push(dummy.matrix.clone());
    }

    const cloudColor = isNight ? 0x4c1d95 : 0xffffff;
    const cloudMat = voxelRes.getBasic(cloudColor, isNight ? 0.45 : 0.85);
    const cloudIM = new THREE.InstancedMesh(voxelRes.unitBox, cloudMat, cloudMatrices.length);
    cloudMatrices.forEach((m, i) => cloudIM.setMatrixAt(i, m));
    cloudIM.instanceMatrix.needsUpdate = true;
    this.cloudGroup.add(cloudIM);
    this.group.add(this.cloudGroup);

    // Balon Udara Voxel warna-warni melayang di langit festival balap (InstancedMesh!)
    const bCanopyMatrices: THREE.Matrix4[] = [];
    const bBasketMatrices: THREE.Matrix4[] = [];
    for (let b = 0; b < 14; b++) {
      const ang = (b / 14) * Math.PI * 2 + rand() * 0.3;
      const rad = 260 + rand() * 340;
      const bx = Math.cos(ang) * rad;
      const by = 48 + rand() * 44;
      const bz = Math.sin(ang) * rad;
      const sc = 0.85 + rand() * 0.5;

      dummy.position.set(bx, by, bz);
      dummy.rotation.set(0, rand() * Math.PI, 0);
      dummy.scale.set(11 * sc, 13 * sc, 11 * sc);
      dummy.updateMatrix();
      bCanopyMatrices.push(dummy.matrix.clone());

      dummy.position.set(bx, by - 10.5 * sc, bz);
      dummy.scale.set(3.4 * sc, 3.0 * sc, 3.4 * sc);
      dummy.updateMatrix();
      bBasketMatrices.push(dummy.matrix.clone());
    }

    const bCanopyIM = new THREE.InstancedMesh(
      voxelRes.unitBox,
      voxelRes.getLambert(0xffffff),
      bCanopyMatrices.length
    );
    const bPalette = [0xef4444, 0xf97316, 0xfacc15, 0x38bdf8, 0xec4899, 0x22c55e, 0xa855f7];
    const tmpCol = new THREE.Color();
    bCanopyMatrices.forEach((m, i) => {
      bCanopyIM.setMatrixAt(i, m);
      tmpCol.setHex(bPalette[i % bPalette.length]);
      bCanopyIM.setColorAt(i, tmpCol);
    });
    bCanopyIM.instanceMatrix.needsUpdate = true;
    if (bCanopyIM.instanceColor) bCanopyIM.instanceColor.needsUpdate = true;

    const bBasketIM = new THREE.InstancedMesh(
      voxelRes.unitBox,
      voxelRes.getLambert(0x78350f),
      bBasketMatrices.length
    );
    bBasketMatrices.forEach((m, i) => bBasketIM.setMatrixAt(i, m));
    bBasketIM.instanceMatrix.needsUpdate = true;

    this.balloonGroup.add(bCanopyIM, bBasketIM);
    this.group.add(this.balloonGroup);
  }

  private buildRoadMesh(): void {
    const n = this.samples.length;
    const halfW = this.config.roadWidth * 0.5;
    const rumbleW = 1.45; // Rumble strip datar bergaris merah-putih / warna tema
    const wallThick = 0.72; // Ketebalan pagar pembatas balapan mobil
    const baseH = 0.65; // Bagian bawah beton pagar pembatas
    const railH = 1.55; // Tinggi total pagar pembatas balapan mobil

    const positions: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];

    const roadCol = new THREE.Color(this.config.roadColor);
    const roadAlt = roadCol.clone().multiplyScalar(0.94);
    const curbA = new THREE.Color(this.config.curbColorA);
    const curbB = new THREE.Color(this.config.curbColorB);
    const concreteLight = new THREE.Color(0xe2e8f0);
    const concreteDark = new THREE.Color(0x94a3b8);
    const dashCol = new THREE.Color(0xffffff);

    // Winding CCW benar: (p1 - p0) x (p2 - p0) menghadap +Y / keluar!
    const pushQuad = (
      p0: THREE.Vector3,
      p1: THREE.Vector3,
      p2: THREE.Vector3,
      p3: THREE.Vector3,
      col: THREE.Color
    ) => {
      const base = positions.length / 3;
      positions.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z, p3.x, p3.y, p3.z);
      for (let k = 0; k < 4; k++) {
        colors.push(col.r, col.g, col.b);
      }
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    };

    for (let i = 0; i < n; i++) {
      const a = this.samples[i];
      const b = this.samples[(i + 1) % n];

      const roadY = 0.04;
      const aL = a.pos.clone().addScaledVector(a.right, -halfW).setY(roadY);
      const aR = a.pos.clone().addScaledVector(a.right, halfW).setY(roadY);
      const bL = b.pos.clone().addScaledVector(b.right, -halfW).setY(roadY);
      const bR = b.pos.clone().addScaledVector(b.right, halfW).setY(roadY);

      // 1. Aspal utama (menempel rapat di tanah y=0)
      const segCol = i % 2 === 0 ? roadCol : roadAlt;
      pushQuad(aL, aR, bL, bR, segCol);

      // 2. Garis tengah putus-putus
      if (i % 6 < 3) {
        const dAL = a.pos.clone().addScaledVector(a.right, -0.38).setY(roadY + 0.03);
        const dAR = a.pos.clone().addScaledVector(a.right, 0.38).setY(roadY + 0.03);
        const dBL = b.pos.clone().addScaledVector(b.right, -0.38).setY(roadY + 0.03);
        const dBR = b.pos.clone().addScaledVector(b.right, 0.38).setY(roadY + 0.03);
        pushQuad(dAL, dAR, dBL, dBR, dashCol);
      }

      // 3. Garis tepi balap putih di kedua sisi aspal
      for (const side of [-1, 1]) {
        const edgeOff = side * (halfW - 0.55);
        const eAL = a.pos.clone().addScaledVector(a.right, edgeOff - 0.22).setY(roadY + 0.03);
        const eAR = a.pos.clone().addScaledVector(a.right, edgeOff + 0.22).setY(roadY + 0.03);
        const eBL = b.pos.clone().addScaledVector(b.right, edgeOff - 0.22).setY(roadY + 0.03);
        const eBR = b.pos.clone().addScaledVector(b.right, edgeOff + 0.22).setY(roadY + 0.03);
        pushQuad(eAL, eAR, eBL, eBR, dashCol);
      }

      // 4. Rumble Strip Datar + Pagar Pembatas Balapan Mobil 3D Solid di Kiri & Kanan
      const stripeCol = Math.floor(i / 2) % 2 === 0 ? curbA : curbB;
      const wallInnerOff = halfW + rumbleW;
      const wallOuterOff = wallInnerOff + wallThick;

      // --- SISI KIRI ---
      const aLRumOut = a.pos.clone().addScaledVector(a.right, -wallInnerOff).setY(roadY + 0.03);
      const bLRumOut = b.pos.clone().addScaledVector(b.right, -wallInnerOff).setY(roadY + 0.03);
      pushQuad(aLRumOut, aL.clone().setY(roadY + 0.03), bLRumOut, bL.clone().setY(roadY + 0.03), stripeCol);

      // Pagar Pembatas Kiri: beton bawah (y=0..baseH) + papan pembatas bergaris atas (y=baseH..railH)
      const aLBotIn = a.pos.clone().addScaledVector(a.right, -wallInnerOff).setY(0);
      const bLBotIn = b.pos.clone().addScaledVector(b.right, -wallInnerOff).setY(0);
      const aLMidIn = a.pos.clone().addScaledVector(a.right, -wallInnerOff).setY(baseH);
      const bLMidIn = b.pos.clone().addScaledVector(b.right, -wallInnerOff).setY(baseH);
      const aLTopIn = a.pos.clone().addScaledVector(a.right, -wallInnerOff).setY(railH);
      const bLTopIn = b.pos.clone().addScaledVector(b.right, -wallInnerOff).setY(railH);

      const aLBotOut = a.pos.clone().addScaledVector(a.right, -wallOuterOff).setY(0);
      const bLBotOut = b.pos.clone().addScaledVector(b.right, -wallOuterOff).setY(0);
      const aLTopOut = a.pos.clone().addScaledVector(a.right, -wallOuterOff).setY(railH);
      const bLTopOut = b.pos.clone().addScaledVector(b.right, -wallOuterOff).setY(railH);

      // Muka dalam pagar kiri (menghadap lintasan!)
      pushQuad(aLMidIn, aLBotIn, bLMidIn, bLBotIn, concreteLight);
      pushQuad(aLTopIn, aLMidIn, bLTopIn, bLMidIn, stripeCol);
      // Bagian atas pagar kiri
      pushQuad(aLTopOut, aLTopIn, bLTopOut, bLTopIn, stripeCol);
      // Bagian belakang pagar kiri
      pushQuad(aLBotOut, aLTopOut, bLBotOut, bLTopOut, concreteDark);

      // --- SISI KANAN ---
      const aRRumOut = a.pos.clone().addScaledVector(a.right, wallInnerOff).setY(roadY + 0.03);
      const bRRumOut = b.pos.clone().addScaledVector(b.right, wallInnerOff).setY(roadY + 0.03);
      pushQuad(aR.clone().setY(roadY + 0.03), aRRumOut, bR.clone().setY(roadY + 0.03), bRRumOut, stripeCol);

      // Pagar Pembatas Kanan: beton bawah + papan pembatas bergaris atas
      const aRBotIn = a.pos.clone().addScaledVector(a.right, wallInnerOff).setY(0);
      const bRBotIn = b.pos.clone().addScaledVector(b.right, wallInnerOff).setY(0);
      const aRMidIn = a.pos.clone().addScaledVector(a.right, wallInnerOff).setY(baseH);
      const bRMidIn = b.pos.clone().addScaledVector(b.right, wallInnerOff).setY(baseH);
      const aRTopIn = a.pos.clone().addScaledVector(a.right, wallInnerOff).setY(railH);
      const bRTopIn = b.pos.clone().addScaledVector(b.right, wallInnerOff).setY(railH);

      const aRBotOut = a.pos.clone().addScaledVector(a.right, wallOuterOff).setY(0);
      const bRBotOut = b.pos.clone().addScaledVector(b.right, wallOuterOff).setY(0);
      const aRTopOut = a.pos.clone().addScaledVector(a.right, wallOuterOff).setY(railH);
      const bRTopOut = b.pos.clone().addScaledVector(b.right, wallOuterOff).setY(railH);

      // Muka dalam pagar kanan (menghadap lintasan!)
      pushQuad(aRBotIn, aRMidIn, bRBotIn, bRMidIn, concreteLight);
      pushQuad(aRMidIn, aRTopIn, bRMidIn, bRTopIn, stripeCol);
      // Bagian atas pagar kanan
      pushQuad(aRTopIn, aRTopOut, bRTopIn, bRTopOut, stripeCol);
      // Bagian belakang pagar kanan
      pushQuad(aRTopOut, aRBotOut, bRTopOut, bRBotOut, concreteDark);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    this.group.add(new THREE.Mesh(geo, mat));
  }

  private buildStartArchAndGantries(): void {
    const start = this.samples[0];
    const halfW = this.config.roadWidth * 0.5 + 1.8;

    const archGroup = new THREE.Group();
    archGroup.position.copy(start.pos);
    archGroup.rotation.y = Math.atan2(start.tangent.x, start.tangent.z);

    // Grand start pillars with voxel lamps
    archGroup.add(voxelRes.makeBox(1.8, 10.5, 1.8, this.config.curbColorA, -halfW, 5.25, 0));
    archGroup.add(voxelRes.makeBox(1.8, 10.5, 1.8, this.config.curbColorA, halfW, 5.25, 0));
    archGroup.add(voxelRes.makeBox(2.4, 1.8, 2.4, this.config.accentColor, -halfW, 10.8, 0, this.config.accentColor));
    archGroup.add(voxelRes.makeBox(2.4, 1.8, 2.4, this.config.accentColor, halfW, 10.8, 0, this.config.accentColor));

    // Checkered overhead banner
    const bannerTex = voxelRes.getCheckeredTexture().clone();
    bannerTex.repeat.set(8, 1);
    bannerTex.needsUpdate = true;
    const bannerMat = new THREE.MeshLambertMaterial({ map: bannerTex });
    const banner = new THREE.Mesh(voxelRes.unitBox, bannerMat);
    banner.scale.set(halfW * 2 + 1.6, 2.2, 1.1);
    banner.position.set(0, 9.2, 0);
    archGroup.add(banner);

    // Checkered finish line on asphalt
    const lineMat = new THREE.MeshBasicMaterial({ map: bannerTex });
    const line = new THREE.Mesh(voxelRes.unitBox, lineMat);
    line.scale.set(this.config.roadWidth, 0.08, 2.6);
    line.position.set(0, 0.06, 0);
    archGroup.add(line);

    // Tribun penonton voxel megah di kanan & kiri garis start/finis
    for (const side of [-1, 1]) {
      const gx = side * (halfW + 6.8);
      archGroup.add(voxelRes.makeBox(4.8, 1.4, 24, 0x334155, gx, 0.7, -4));
      archGroup.add(voxelRes.makeBox(3.4, 1.4, 24, 0x475569, gx + side * 0.7, 2.1, -4));
      archGroup.add(voxelRes.makeBox(2.0, 1.4, 24, 0x64748b, gx + side * 1.4, 3.5, -4));
      // Atap tribun
      archGroup.add(voxelRes.makeBox(5.6, 0.7, 25, this.config.accentColor, gx + side * 0.4, 6.8, -4));
      archGroup.add(voxelRes.makeBox(0.5, 6.4, 0.5, 0x94a3b8, gx + side * 2.1, 3.4, -15));
      archGroup.add(voxelRes.makeBox(0.5, 6.4, 0.5, 0x94a3b8, gx + side * 2.1, 3.4, 7));
    }

    this.group.add(archGroup);

    // Sector Gantries (gerbang sektor keren di 25%, 50%, 75% sirkuit)
    for (const frac of [0.25, 0.5, 0.75]) {
      const sample = this.getSampleAtS(frac * this.totalLength);
      const g = new THREE.Group();
      g.position.copy(sample.pos);
      g.rotation.y = Math.atan2(sample.tangent.x, sample.tangent.z);

      g.add(voxelRes.makeBox(1.2, 8.8, 1.2, this.config.curbColorB, -halfW, 4.4, 0));
      g.add(voxelRes.makeBox(1.2, 8.8, 1.2, this.config.curbColorB, halfW, 4.4, 0));
      g.add(voxelRes.makeBox(halfW * 2 + 1.2, 1.4, 0.9, this.config.accentColor, 0, 8.6, 0, this.config.accentColor));
      this.group.add(g);
    }
  }

  private buildRampsAndBoostPads(): void {
    const rampLen = 12.5;
    const rampHeight = 3.2;
    const rampWidth = 7.4;

    for (const frac of this.config.rampFractions) {
      const sStart = frac * this.totalLength;
      const sEnd = sStart + rampLen;
      const sMid = sStart + rampLen * 0.5;
      const sample = this.getSampleAtS(sMid);

      this.ramps.push({
        sStart,
        sEnd,
        lateralOffset: 0,
        halfWidth: rampWidth * 0.5 + 0.7,
        height: rampHeight
      });

      const rampGroup = new THREE.Group();
      rampGroup.position.copy(sample.pos);
      rampGroup.rotation.y = Math.atan2(sample.tangent.x, sample.tangent.z);

      const steps = 6;
      for (let i = 0; i < steps; i++) {
        const h = ((i + 1) / steps) * rampHeight;
        const z = -rampLen * 0.5 + ((i + 0.5) / steps) * rampLen;
        const color = i % 2 === 0 ? 0xf59e0b : 0xfacc15;
        rampGroup.add(voxelRes.makeBox(rampWidth, h, rampLen / steps + 0.12, color, 0, h * 0.5, z));
      }
      rampGroup.add(voxelRes.makeBox(0.55, 0.9, rampLen, 0xef4444, -rampWidth * 0.5, rampHeight * 0.5, 0));
      rampGroup.add(voxelRes.makeBox(0.55, 0.9, rampLen, 0xef4444, rampWidth * 0.5, rampHeight * 0.5, 0));

      this.group.add(rampGroup);
    }

    // Voxel Boost Pads di lintasan (10 buah menyebar di jalur cepat!)
    const padFractions = [0.04, 0.14, 0.24, 0.34, 0.44, 0.54, 0.64, 0.74, 0.84, 0.91];
    padFractions.forEach((frac, idx) => {
      const sStart = frac * this.totalLength;
      const padLen = 8.0;
      const lat = (idx % 2 === 0 ? -1 : 1) * (this.config.roadWidth * 0.18);
      const sample = this.getSampleAtS(sStart + padLen * 0.5);

      this.boostPads.push({
        sStart,
        sEnd: sStart + padLen,
        lateral: lat,
        halfWidth: 2.8
      });

      const pGroup = new THREE.Group();
      const pos = sample.pos.clone().addScaledVector(sample.right, lat);
      pGroup.position.copy(pos);
      pGroup.rotation.y = Math.atan2(sample.tangent.x, sample.tangent.z);

      pGroup.add(voxelRes.makeBox(4.8, 0.14, padLen, 0x0ea5e9, 0, 0.08, 0, 0x0284c7));
      pGroup.add(voxelRes.makeBox(3.4, 0.18, 1.4, 0xfef08a, 0, 0.1, -2.2, 0xfacc15));
      pGroup.add(voxelRes.makeBox(3.4, 0.18, 1.4, 0xfef08a, 0, 0.1, 0.0, 0xfacc15));
      pGroup.add(voxelRes.makeBox(3.4, 0.18, 1.4, 0xfef08a, 0, 0.1, 2.2, 0xfacc15));
      this.group.add(pGroup);
    });
  }

  private buildPickups(): void {
    let nextId = 1;
    // 16 barisan Mystery Bubble (48 bubble) tersebar di sirkuit 5x panjang
    const bubbleRows = 16;
    for (let i = 0; i < bubbleRows; i++) {
      const frac = (i + 0.5) / bubbleRows;
      const s = frac * this.totalLength;
      const sample = this.getSampleAtS(s);
      for (const lat of [-5.2, 0, 5.2]) {
        const pos = sample.pos.clone().addScaledVector(sample.right, lat);
        pos.y += 1.5;

        const g = new THREE.Group();
        g.position.copy(pos);
        const outer = voxelRes.makeBox(1.45, 1.45, 1.45, 0x38bdf8, 0, 0, 0, 0x0284c7, 0.52);
        const inner = voxelRes.makeBox(0.72, 0.72, 0.72, 0xfacc15, 0, 0, 0, 0xf59e0b);
        g.add(outer, inner);
        this.group.add(g);

        this.pickups.push({
          id: nextId++,
          kind: 'bubble',
          s,
          lateral: lat,
          pos,
          mesh: g,
          respawnTimer: 0
        });
      }
    }

    // 72 Ikan Kecil (Zoomies) tersusun mengalir di garis balap
    const fishCount = 72;
    for (let i = 0; i < fishCount; i++) {
      const frac = (i + 0.35) / fishCount;
      const s = frac * this.totalLength;
      const sample = this.getSampleAtS(s);
      const lat = Math.sin(i * 0.65) * (this.config.roadWidth * 0.3);
      const pos = sample.pos.clone().addScaledVector(sample.right, lat);
      pos.y += 1.05;

      const fish = new THREE.Group();
      fish.position.copy(pos);
      fish.add(voxelRes.makeBox(0.38, 0.44, 0.86, 0x38bdf8, 0, 0, 0, 0x0ea5e9));
      fish.add(voxelRes.makeBox(0.2, 0.54, 0.34, 0xfacc15, 0, 0, -0.54, 0xd97706));
      this.group.add(fish);

      this.pickups.push({
        id: nextId++,
        kind: 'fish',
        s,
        lateral: lat,
        pos,
        mesh: fish,
        respawnTimer: 0
      });
    }
  }

  private buildDecorationsInstanced(): void {
    const dummy = new THREE.Object3D();
    const halfW = this.config.roadWidth * 0.5;
    const theme = this.config.theme;

    const trunkMatrices: THREE.Matrix4[] = [];
    const foliageLowMatrices: THREE.Matrix4[] = [];
    const foliageTopMatrices: THREE.Matrix4[] = [];
    const foliageCrownMatrices: THREE.Matrix4[] = [];
    const buildingMatrices: THREE.Matrix4[] = [];
    const roofMatrices: THREE.Matrix4[] = [];
    const fenceMatrices: THREE.Matrix4[] = [];
    const lampPostMatrices: THREE.Matrix4[] = [];
    const lampBulbMatrices: THREE.Matrix4[] = [];
    const bushMatrices: THREE.Matrix4[] = [];
    const rockMatrices: THREE.Matrix4[] = [];
    const flowerMatrices: THREE.Matrix4[] = [];
    const bannerFlagMatrices: THREE.Matrix4[] = [];
    const pillarMatrices: THREE.Matrix4[] = [];
    const mountainBaseMatrices: THREE.Matrix4[] = [];
    const mountainPeakMatrices: THREE.Matrix4[] = [];
    const mountainCapMatrices: THREE.Matrix4[] = [];
    this.spectatorMatrices = [];
    this.spectatorPhases = [];

    let seed = this.config.level * 1337 + 42;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    // Pegunungan voxel 3-tingkat megah di cakrawala!
    for (let m = 0; m < 32; m++) {
      const ang = (m / 32) * Math.PI * 2 + rand() * 0.14;
      const rad = 820 + rand() * 240;
      const mx = Math.cos(ang) * rad;
      const mz = Math.sin(ang) * rad;
      const baseW = 95 + rand() * 90;
      const baseH = 44 + rand() * 56;
      dummy.position.set(mx, baseH * 0.5 - 1, mz);
      dummy.rotation.set(0, rand() * Math.PI, 0);
      dummy.scale.set(baseW, baseH, baseW * (0.75 + rand() * 0.4));
      dummy.updateMatrix();
      mountainBaseMatrices.push(dummy.matrix.clone());

      dummy.position.set(mx, baseH + baseH * 0.28 - 1, mz);
      dummy.scale.set(baseW * 0.6, baseH * 0.56, baseW * 0.6);
      dummy.updateMatrix();
      mountainPeakMatrices.push(dummy.matrix.clone());

      dummy.position.set(mx, baseH + baseH * 0.65 - 1, mz);
      dummy.scale.set(baseW * 0.3, baseH * 0.28, baseW * 0.3);
      dummy.updateMatrix();
      mountainCapMatrices.push(dummy.matrix.clone());
    }

    const step = 6;
    for (let i = 0; i < this.samples.length; i += step) {
      const sample = this.samples[i];
      const yaw = Math.atan2(sample.tangent.x, sample.tangent.z);

      // Pilar jembatan voxel di bawah jalan yang menanjak tinggi
      if (sample.pos.y > 2.2 && i % 24 === 0) {
        const h = sample.pos.y + 0.6;
        for (const side of [-1, 1]) {
          const pp = sample.pos.clone().addScaledVector(sample.right, side * (halfW - 1.5));
          dummy.position.set(pp.x, h * 0.5 - 0.5, pp.z);
          dummy.rotation.set(0, yaw, 0);
          dummy.scale.set(2.2, h, 2.2);
          dummy.updateMatrix();
          pillarMatrices.push(dummy.matrix.clone());
        }
      }

      for (const side of [-1, 1]) {
        // Tiang besi penopang pagar pembatas balapan mobil menancap kuat ke tanah
        if (i % 6 === 0) {
          const fp = sample.pos.clone().addScaledVector(sample.right, side * (halfW + 2.0));
          dummy.position.set(fp.x, 0.92, fp.z);
          dummy.rotation.set(0, yaw, 0);
          dummy.scale.set(0.34, 1.85, 0.34);
          dummy.updateMatrix();
          fenceMatrices.push(dummy.matrix.clone());
        }

        // Bendera balap warna-warni di pinggir tikungan (menancap ke curb)
        if (i % 30 === 0) {
          const bp = sample.pos.clone().addScaledVector(sample.right, side * (halfW + 2.2));
          dummy.position.set(bp.x, bp.y + 2.6, bp.z);
          dummy.rotation.set(0, yaw, 0);
          dummy.scale.set(0.28, 3.6, 2.2);
          dummy.updateMatrix();
          bannerFlagMatrices.push(dummy.matrix.clone());
        }

        // Semak, batu & rumpun bunga voxel menempel solid di tanah (y = 0)
        if (rand() < 0.42) {
          const bDist = halfW + 5.2 + rand() * 7.5;
          const bp = sample.pos.clone().addScaledVector(sample.right, side * bDist);
          const bs = 1.0 + rand() * 1.15;
          dummy.position.set(bp.x, bs * 0.45, bp.z);
          dummy.rotation.set(0, rand() * Math.PI, 0);
          dummy.scale.set(bs * 1.25, bs, bs * 1.25);
          dummy.updateMatrix();
          bushMatrices.push(dummy.matrix.clone());

          // Rumpun bunga warna-warni di dekat semak
          if (rand() < 0.65) {
            dummy.position.set(bp.x + (rand() - 0.5) * 1.8, 0.32, bp.z + (rand() - 0.5) * 1.8);
            dummy.scale.set(0.55, 0.64, 0.55);
            dummy.updateMatrix();
            flowerMatrices.push(dummy.matrix.clone());
          }
        } else if (rand() < 0.22) {
          // Batu alam voxel di tepi padang
          const rDist = halfW + 6.8 + rand() * 12.0;
          const rp = sample.pos.clone().addScaledVector(sample.right, side * rDist);
          const rs = 1.2 + rand() * 1.6;
          dummy.position.set(rp.x, rs * 0.36, rp.z);
          dummy.rotation.set(0, rand() * Math.PI, 0);
          dummy.scale.set(rs * 1.4, rs * 0.85, rs * 1.2);
          dummy.updateMatrix();
          rockMatrices.push(dummy.matrix.clone());
        }

        // Lampu jalan voxel tiap interval
        if (i % 36 === 0 && side === 1) {
          const lp = sample.pos.clone().addScaledVector(sample.right, side * (halfW + 1.8));
          dummy.position.set(lp.x, lp.y + 4.0, lp.z);
          dummy.rotation.set(0, yaw, 0);
          dummy.scale.set(0.48, 8.0, 0.48);
          dummy.updateMatrix();
          lampPostMatrices.push(dummy.matrix.clone());

          dummy.position.set(lp.x, lp.y + 8.1, lp.z);
          dummy.scale.set(1.5, 0.85, 1.5);
          dummy.updateMatrix();
          lampBulbMatrices.push(dummy.matrix.clone());
        }

        // Penonton voxel bersorak menempel solid di tanah
        if ((i < 42 || i > this.samples.length - 30 || rand() < 0.16) && i % 12 === 0) {
          const sp = sample.pos.clone().addScaledVector(sample.right, side * (halfW + 6.2 + sample.pos.y * 0.4 + rand() * 2.2));
          dummy.position.set(sp.x, 0.88, sp.z);
          dummy.rotation.set(0, yaw + (side === 1 ? -Math.PI / 2 : Math.PI / 2), 0);
          dummy.scale.set(1.05, 1.75, 1.05);
          dummy.updateMatrix();
          this.spectatorMatrices.push(dummy.matrix.clone());
          this.spectatorPhases.push(rand() * Math.PI * 2);
        }

        // Pohon Voxel 2-lapis atau Bangunan Voxel menempel solid di tanah (y = 0)
        const roll = rand();
        if (roll < 0.5) {
          const dist = halfW + 11 + sample.pos.y * 0.4 + rand() * 26;
          const p = sample.pos.clone().addScaledVector(sample.right, side * dist);
          const treeH = theme === 'hutan_bambu' ? 9 + rand() * 6 : 4.2 + rand() * 3.0;
          dummy.position.set(p.x, treeH * 0.5 - 0.1, p.z);
          dummy.rotation.set(0, rand() * Math.PI, 0);
          dummy.scale.set(theme === 'hutan_bambu' ? 0.65 : 1.15, treeH, theme === 'hutan_bambu' ? 0.65 : 1.15);
          dummy.updateMatrix();
          trunkMatrices.push(dummy.matrix.clone());

          const crownW = theme === 'hutan_bambu' ? 2.2 : 4.0 + rand() * 1.8;
          dummy.position.set(p.x, treeH + 1.3, p.z);
          dummy.scale.set(crownW, theme === 'pantai' ? 1.4 : 2.6, crownW);
          dummy.updateMatrix();
          foliageLowMatrices.push(dummy.matrix.clone());

          dummy.position.set(p.x, treeH + 3.1, p.z);
          dummy.scale.set(crownW * 0.68, 1.8, crownW * 0.68);
          dummy.updateMatrix();
          foliageTopMatrices.push(dummy.matrix.clone());

          // Puncak mahkota pohon lapis ke-3
          dummy.position.set(p.x, treeH + 4.4, p.z);
          dummy.scale.set(crownW * 0.38, 1.2, crownW * 0.38);
          dummy.updateMatrix();
          foliageCrownMatrices.push(dummy.matrix.clone());
        } else if (roll < 0.84) {
          const dist = halfW + 15 + sample.pos.y * 0.4 + rand() * 24;
          const p = sample.pos.clone().addScaledVector(sample.right, side * dist);
          const w = 5.5 + rand() * 5.5;
          const h =
            theme === 'gang_neon' || theme === 'jembatan' || theme === 'istana'
              ? 12 + rand() * 14
              : 5.5 + rand() * 6.0;
          const d = 5.5 + rand() * 5.5;
          dummy.position.set(p.x, h * 0.5 - 0.1, p.z);
          dummy.rotation.set(0, yaw, 0);
          dummy.scale.set(w, h, d);
          dummy.updateMatrix();
          buildingMatrices.push(dummy.matrix.clone());

          dummy.position.set(p.x, h + 0.6, p.z);
          dummy.scale.set(w + 0.9, 1.5, d + 0.9);
          dummy.updateMatrix();
          roofMatrices.push(dummy.matrix.clone());
        }
      }
    }

    const addInstanced = (
      matrices: THREE.Matrix4[],
      color: number,
      emissive = 0x000000,
      colorPalette?: number[],
      map?: THREE.Texture
    ): THREE.InstancedMesh | null => {
      if (matrices.length === 0) return null;
      const mat = map
        ? new THREE.MeshLambertMaterial({ color: colorPalette ? 0xffffff : color, emissive, map })
        : voxelRes.getLambert(colorPalette ? 0xffffff : color, emissive);
      const im = new THREE.InstancedMesh(voxelRes.unitBox, mat, matrices.length);
      const tmpColor = new THREE.Color();
      for (let i = 0; i < matrices.length; i++) {
        im.setMatrixAt(i, matrices[i]);
        if (colorPalette) {
          tmpColor.setHex(colorPalette[i % colorPalette.length]);
          im.setColorAt(i, tmpColor);
        }
      }
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      this.group.add(im);
      return im;
    };

    const trunkColor =
      theme === 'hutan_bambu' ? 0x65a30d : theme === 'gang_neon' ? 0x334155 : 0x78350f;
    const foliageColor =
      theme === 'salju'
        ? 0xe0f2fe
        : theme === 'gang_neon'
        ? 0x06b6d4
        : theme === 'gudang_kardus'
        ? 0xd97706
        : 0x16a34a;
    const foliageTopColor =
      theme === 'salju' ? 0xffffff : theme === 'gang_neon' ? 0x22d3ee : 0x22c55e;

    const buildingPalette =
      theme === 'gang_neon'
        ? [0x1e293b, 0x312e81, 0x0f172a]
        : theme === 'pelabuhan'
        ? [0xef4444, 0x2563eb, 0xf59e0b, 0x10b981]
        : theme === 'gudang_kardus'
        ? [0xb45309, 0xd97706, 0x92400e]
        : [0xfef3c7, 0xe0f2fe, 0xfce7f3, 0xdcfce7, 0xffedd5];

    const roofPalette =
      theme === 'gang_neon'
        ? [0xec4899, 0x22d3ee, 0xa855f7]
        : theme === 'salju'
        ? [0xffffff, 0xbae6fd]
        : [0xef4444, 0xf97316, 0x0284c7, 0xeab308];

    addInstanced(trunkMatrices, trunkColor);
    addInstanced(foliageLowMatrices, foliageColor);
    addInstanced(foliageTopMatrices, foliageTopColor);
    addInstanced(foliageCrownMatrices, foliageTopColor);
    addInstanced(buildingMatrices, 0xffffff, 0x000000, buildingPalette, voxelRes.getBuildingWindowTexture());
    addInstanced(roofMatrices, 0xffffff, theme === 'gang_neon' ? 0x3b0764 : 0x000000, roofPalette);
    addInstanced(fenceMatrices, this.config.curbColorB);
    addInstanced(lampPostMatrices, 0x475569);
    addInstanced(lampBulbMatrices, 0xfef08a, 0xf59e0b);
    addInstanced(pillarMatrices, 0x64748b);
    addInstanced(bushMatrices, 0xffffff, 0x000000, [foliageColor, foliageTopColor, 0x15803d]);
    addInstanced(rockMatrices, 0xffffff, 0x000000, [0x64748b, 0x94a3b8, 0x475569]);
    addInstanced(flowerMatrices, 0xffffff, 0x000000, [0xf43f5e, 0xfacc15, 0xec4899, 0x38bdf8, 0xfb923c]);
    addInstanced(bannerFlagMatrices, 0xffffff, 0x000000, [this.config.curbColorA, this.config.accentColor, 0x38bdf8]);

    const mountainBaseCol =
      theme === 'salju' ? 0x94a3b8 : theme === 'gang_neon' ? 0x1e1b4b : theme === 'pantai' ? 0xca8a04 : 0x334155;
    const mountainPeakCol =
      theme === 'salju' ? 0xe0f2fe : theme === 'gang_neon' ? 0x4c1d95 : theme === 'atap_genteng' ? 0xb45309 : 0x15803d;
    const mountainCapCol = theme === 'gang_neon' ? 0x22d3ee : 0xf8fafc;
    addInstanced(mountainBaseMatrices, mountainBaseCol);
    addInstanced(mountainPeakMatrices, mountainPeakCol);
    addInstanced(mountainCapMatrices, mountainCapCol);

    this.spectatorMesh = addInstanced(
      this.spectatorMatrices,
      0xffffff,
      0x000000,
      [0xf97316, 0x38bdf8, 0xfacc15, 0xec4899, 0x4ade80, 0xa78bfa]
    );
  }

  public updateVisuals(dt: number): void {
    this.animTime += dt;

    // Awan, burung & balon udara melayang hidup di langit
    this.cloudGroup.position.x = Math.sin(this.animTime * 0.03) * 40;
    this.balloonGroup.position.y = Math.sin(this.animTime * 0.7) * 4.5;
    this.balloonGroup.rotation.y = this.animTime * 0.012;
    this.birdGroup.rotation.y = this.animTime * 0.05;
    this.birdGroup.position.y = Math.sin(this.animTime * 1.6) * 2.2;

    for (const p of this.pickups) {
      if (p.respawnTimer > 0) {
        p.respawnTimer -= dt;
        if (p.respawnTimer <= 0) {
          p.respawnTimer = 0;
          p.mesh.visible = true;
        }
      } else {
        p.mesh.rotation.y += dt * (p.kind === 'bubble' ? 2.2 : 3.2);
        p.mesh.position.y = p.pos.y + Math.sin(this.animTime * 3.5 + p.id) * 0.22;
      }
    }

    if (this.spectatorMesh && this.spectatorMatrices.length > 0) {
      const m = new THREE.Matrix4();
      for (let i = 0; i < this.spectatorMatrices.length; i++) {
        m.copy(this.spectatorMatrices[i]);
        const bounce = Math.abs(Math.sin(this.animTime * 5.2 + this.spectatorPhases[i])) * 0.48;
        m.elements[13] += bounce;
        this.spectatorMesh.setMatrixAt(i, m);
      }
      this.spectatorMesh.instanceMatrix.needsUpdate = true;
    }
  }
}
