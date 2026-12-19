import * as THREE from 'three';
import { CatConfig } from '../types';
import { voxelRes } from './VoxelResources';

export class CatMesh {
  public readonly root = new THREE.Group();
  public readonly bodyPivot = new THREE.Group();
  public readonly shadow: THREE.Mesh;

  private legFL: THREE.Group;
  private legFR: THREE.Group;
  private legBL: THREE.Group;
  private legBR: THREE.Group;
  private pawFL: THREE.Group;
  private pawFR: THREE.Group;
  private pawBL: THREE.Group;
  private pawBR: THREE.Group;

  private tailBase: THREE.Group;
  private tailMid: THREE.Group;
  private tailTip: THREE.Group;
  private headGroup: THREE.Group;
  private earLeft: THREE.Group;
  private earRight: THREE.Group;

  private shieldBox: THREE.Mesh;
  private catnipAura: THREE.Mesh;
  private stunRing: THREE.Group;
  private clawArc: THREE.Group;
  private laserDot: THREE.Mesh;
  private zoomiesFlames: THREE.Group;

  private runPhase = 0;
  private wasAirborne = false;
  private squashTimer = 0;

  constructor(cat: CatConfig, label?: string) {
    this.root.add(this.bodyPivot);

    // Blob shadow (ringan di GPU HP)
    this.shadow = new THREE.Mesh(voxelRes.shadowPlane, voxelRes.getBlobShadowMaterial());
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.scale.set(2.4, 3.0, 1);
    this.shadow.position.y = 0.05;
    this.root.add(this.shadow);

    const bodyW = cat.fluffy ? 1.22 : 0.98;
    const bodyH = cat.fluffy ? 0.96 : 0.82;
    const bodyD = 1.74;

    // Torso + Chest + Hip volume
    this.bodyPivot.add(voxelRes.makeBox(bodyW, bodyH, bodyD, cat.primaryColor, 0, 1.04, 0));
    this.bodyPivot.add(voxelRes.makeBox(bodyW * 0.88, bodyH * 0.84, 0.46, cat.primaryColor, 0, 1.08, 0.72));
    this.bodyPivot.add(voxelRes.makeBox(bodyW * 0.92, bodyH * 0.88, 0.44, cat.primaryColor, 0, 1.02, -0.72));

    // Belly & chest fur
    this.bodyPivot.add(voxelRes.makeBox(bodyW * 0.74, 0.22, bodyD * 0.8, cat.bellyColor, 0, 0.65, 0.04));
    this.bodyPivot.add(voxelRes.makeBox(bodyW * 0.68, 0.5, 0.2, cat.bellyColor, 0, 0.98, 0.88));

    // Breed-specific torso details
    if (cat.striped) {
      for (let i = -1; i <= 1; i++) {
        this.bodyPivot.add(
          voxelRes.makeBox(bodyW + 0.06, 0.14, 0.22, cat.secondaryColor, 0, 1.42, i * 0.44)
        );
        this.bodyPivot.add(
          voxelRes.makeBox(bodyW + 0.06, 0.24, 0.16, cat.secondaryColor, 0, 1.18, i * 0.44)
        );
      }
    }
    if (cat.spotted) {
      this.bodyPivot.add(voxelRes.makeBox(0.46, 0.44, 0.56, cat.secondaryColor, 0.3, 1.18, -0.25));
      this.bodyPivot.add(voxelRes.makeBox(0.44, 0.4, 0.5, cat.accentColor, -0.32, 1.12, 0.32));
      this.bodyPivot.add(voxelRes.makeBox(0.38, 0.36, 0.4, cat.secondaryColor, -0.25, 1.28, -0.45));
    }
    if (cat.id === 'tuxedo') {
      this.bodyPivot.add(voxelRes.makeBox(0.7, 0.58, 0.18, 0xffffff, 0, 1.0, 0.9));
      this.bodyPivot.add(voxelRes.makeBox(0.18, 0.16, 0.16, cat.collarColor, 0, 1.16, 1.0));
      this.bodyPivot.add(voxelRes.makeBox(0.16, 0.22, 0.12, cat.collarColor, -0.16, 1.16, 1.0));
      this.bodyPivot.add(voxelRes.makeBox(0.16, 0.22, 0.12, cat.collarColor, 0.16, 1.16, 1.0));
    }
    if (cat.fluffy) {
      this.bodyPivot.add(voxelRes.makeBox(1.3, 0.56, 0.54, cat.bellyColor, 0, 1.18, 0.72));
      this.bodyPivot.add(voxelRes.makeBox(1.26, 0.42, 0.45, cat.accentColor, 0, 1.02, -0.68));
    }
    if (cat.id === 'sphynx') {
      this.bodyPivot.add(voxelRes.makeBox(bodyW + 0.04, 0.08, 0.14, cat.secondaryColor, 0, 1.44, 0.2));
      this.bodyPivot.add(voxelRes.makeBox(bodyW + 0.04, 0.08, 0.14, cat.secondaryColor, 0, 1.44, -0.2));
    }

    // Collar + Golden Bell
    this.bodyPivot.add(voxelRes.makeBox(bodyW * 0.88, 0.16, 0.26, cat.collarColor, 0, 1.2, 0.82));
    this.bodyPivot.add(voxelRes.makeBox(0.2, 0.2, 0.2, 0xfacc15, 0, 1.04, 0.99, 0xca8a04));

    // Head Group
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 1.62, 0.94);
    this.bodyPivot.add(this.headGroup);

    const headW = cat.fluffy ? 1.06 : 0.94;
    this.headGroup.add(voxelRes.makeBox(headW, 0.84, 0.86, cat.primaryColor, 0, 0, 0));

    // Cheek tufts
    this.headGroup.add(voxelRes.makeBox(0.14, 0.24, 0.34, cat.accentColor, -headW * 0.52, -0.14, 0.08));
    this.headGroup.add(voxelRes.makeBox(0.14, 0.24, 0.34, cat.accentColor, headW * 0.52, -0.14, 0.08));

    // Muzzle + nose + smile
    this.headGroup.add(voxelRes.makeBox(0.58, 0.3, 0.24, cat.bellyColor, 0, -0.18, 0.44));
    this.headGroup.add(voxelRes.makeBox(0.18, 0.12, 0.12, 0xf472b6, 0, -0.08, 0.57));
    this.headGroup.add(voxelRes.makeBox(0.24, 0.06, 0.06, 0x334155, 0, -0.22, 0.56));

    // Whiskers
    for (const side of [-1, 1]) {
      this.headGroup.add(voxelRes.makeBox(0.32, 0.04, 0.04, 0xf8fafc, side * 0.44, -0.14, 0.48));
      this.headGroup.add(voxelRes.makeBox(0.28, 0.04, 0.04, 0xf8fafc, side * 0.42, -0.23, 0.48));
    }

    // Eyes with highlight & brow
    const eyeY = 0.08;
    const eyeZ = 0.44;
    for (const side of [-1, 1]) {
      this.headGroup.add(voxelRes.makeBox(0.22, 0.24, 0.06, 0xffffff, side * 0.24, eyeY, eyeZ));
      this.headGroup.add(voxelRes.makeBox(0.17, 0.2, 0.07, cat.eyeColor, side * 0.23, eyeY, eyeZ + 0.01));
      this.headGroup.add(voxelRes.makeBox(0.09, 0.16, 0.08, 0x0f172a, side * 0.22, eyeY, eyeZ + 0.02));
      this.headGroup.add(voxelRes.makeBox(0.06, 0.06, 0.09, 0xffffff, side * 0.26, eyeY + 0.06, eyeZ + 0.02));
      this.headGroup.add(voxelRes.makeBox(0.24, 0.07, 0.08, cat.secondaryColor, side * 0.24, eyeY + 0.17, eyeZ + 0.02));
    }

    if (cat.striped) {
      this.headGroup.add(voxelRes.makeBox(0.1, 0.22, 0.1, cat.secondaryColor, 0, 0.28, 0.4));
      this.headGroup.add(voxelRes.makeBox(0.08, 0.18, 0.1, cat.secondaryColor, -0.16, 0.26, 0.4));
      this.headGroup.add(voxelRes.makeBox(0.08, 0.18, 0.1, cat.secondaryColor, 0.16, 0.26, 0.4));
    }
    if (cat.spotted) {
      this.headGroup.add(voxelRes.makeBox(0.44, 0.36, 0.48, cat.accentColor, 0.26, 0.25, 0.16));
      this.headGroup.add(voxelRes.makeBox(0.38, 0.32, 0.42, cat.secondaryColor, -0.27, 0.23, -0.1));
    }

    // Articulated Ears
    const earH = 0.42 * cat.earScale;
    const earW = 0.26 * Math.min(1.22, cat.earScale);
    const makeEar = (side: number, notched = false): THREE.Group => {
      const g = new THREE.Group();
      g.position.set(side * 0.3, 0.42, -0.04);
      g.add(voxelRes.makeBox(earW, earH, 0.18, cat.primaryColor, 0, earH * 0.42, 0));
      if (!notched) {
        g.add(voxelRes.makeBox(earW * 0.62, earH * 0.35, 0.14, cat.primaryColor, 0, earH * 0.9, 0));
      }
      g.add(voxelRes.makeBox(earW * 0.56, earH * 0.62, 0.08, 0xf9a8d4, 0, earH * 0.4, 0.08));
      this.headGroup.add(g);
      return g;
    };
    this.earLeft = makeEar(-1, cat.id === 'kampung');
    this.earRight = makeEar(1, false);

    // 2-Segment Articulated Legs (paha + kaki bawah/cakar agar tekukan saat lari sangat alami!)
    const makeArticulatedLeg = (x: number, z: number): { hip: THREE.Group; paw: THREE.Group } => {
      const hip = new THREE.Group();
      hip.position.set(x, 0.74, z);
      hip.add(voxelRes.makeBox(0.3, 0.36, 0.3, cat.primaryColor, 0, -0.18, 0));

      const paw = new THREE.Group();
      paw.position.set(0, -0.34, 0);
      paw.add(voxelRes.makeBox(0.26, 0.24, 0.26, cat.primaryColor, 0, -0.12, 0));
      paw.add(voxelRes.makeBox(0.3, 0.16, 0.34, cat.bellyColor, 0, -0.28, 0.05));
      hip.add(paw);

      this.bodyPivot.add(hip);
      return { hip, paw };
    };

    const fl = makeArticulatedLeg(-0.36, 0.6);
    const fr = makeArticulatedLeg(0.36, 0.6);
    const bl = makeArticulatedLeg(-0.36, -0.6);
    const br = makeArticulatedLeg(0.36, -0.6);
    this.legFL = fl.hip;
    this.pawFL = fl.paw;
    this.legFR = fr.hip;
    this.pawFR = fr.paw;
    this.legBL = bl.hip;
    this.pawBL = bl.paw;
    this.legBR = br.hip;
    this.pawBR = br.paw;

    // 3-Segment Articulated Tail
    this.tailBase = new THREE.Group();
    this.tailBase.position.set(0, 1.26, -0.88);
    this.tailBase.rotation.x = 0.52;
    this.bodyPivot.add(this.tailBase);
    this.tailBase.add(voxelRes.makeBox(0.22, 0.48, 0.22, cat.primaryColor, 0, 0.24, 0));

    this.tailMid = new THREE.Group();
    this.tailMid.position.set(0, 0.44, 0);
    this.tailMid.rotation.x = 0.28;
    this.tailBase.add(this.tailMid);
    this.tailMid.add(voxelRes.makeBox(0.2, 0.42, 0.2, cat.secondaryColor, 0, 0.2, 0));

    this.tailTip = new THREE.Group();
    this.tailTip.position.set(0, 0.38, 0);
    this.tailTip.rotation.x = 0.26;
    this.tailMid.add(this.tailTip);
    this.tailTip.add(voxelRes.makeBox(0.22, 0.34, 0.22, cat.bellyColor, 0, 0.16, 0));

    // Status Visual Overlays
    this.shieldBox = voxelRes.makeBox(2.15, 2.0, 2.55, 0xd97706, 0, 1.08, 0.1, 0x78350f, 0.48);
    this.shieldBox.visible = false;
    this.bodyPivot.add(this.shieldBox);

    this.catnipAura = voxelRes.makeBox(1.88, 1.66, 2.48, 0x4ade80, 0, 1.06, 0.1, 0x22c55e, 0.32);
    this.catnipAura.visible = false;
    this.bodyPivot.add(this.catnipAura);

    this.stunRing = new THREE.Group();
    this.stunRing.position.set(0, 2.55, 0.65);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const star = voxelRes.makeBox(
        0.24,
        0.24,
        0.24,
        i % 2 === 0 ? 0xfacc15 : 0xec4899,
        Math.cos(a) * 0.6,
        0,
        Math.sin(a) * 0.6,
        0xf59e0b
      );
      this.stunRing.add(star);
    }
    this.stunRing.visible = false;
    this.bodyPivot.add(this.stunRing);

    this.clawArc = new THREE.Group();
    this.clawArc.position.set(0, 1.15, 1.45);
    this.clawArc.add(voxelRes.makeBox(2.5, 0.14, 0.55, 0xffffff, 0, 0.22, 0, 0xf97316, 0.9));
    this.clawArc.add(voxelRes.makeBox(2.7, 0.14, 0.65, 0xfef08a, 0, 0, 0.15, 0xf97316, 0.9));
    this.clawArc.add(voxelRes.makeBox(2.4, 0.14, 0.55, 0xffffff, 0, -0.22, 0, 0xf97316, 0.9));
    this.clawArc.visible = false;
    this.bodyPivot.add(this.clawArc);

    this.laserDot = voxelRes.makeBox(0.36, 0.14, 0.36, 0xef4444, 0, 0.14, 2.7, 0xff0000);
    this.laserDot.visible = false;
    this.bodyPivot.add(this.laserDot);

    this.zoomiesFlames = new THREE.Group();
    this.zoomiesFlames.position.set(0, 0.88, -1.32);
    this.zoomiesFlames.add(voxelRes.makeBox(0.32, 0.32, 0.78, 0x38bdf8, -0.26, 0, -0.28, 0x0ea5e9));
    this.zoomiesFlames.add(voxelRes.makeBox(0.32, 0.32, 0.78, 0xf97316, 0.26, 0, -0.28, 0xf59e0b));
    this.zoomiesFlames.add(voxelRes.makeBox(0.24, 0.24, 0.92, 0xfef08a, 0, 0.08, -0.42, 0xfacc15));
    this.zoomiesFlames.visible = false;
    this.bodyPivot.add(this.zoomiesFlames);

    if (label) {
      const sprite = this.createNameSprite(label);
      sprite.position.set(0, 3.15, 0);
      this.root.add(sprite);
    }
  }

  /**
   * Pose santai / duduk tenang untuk halaman awal (tidak berlari).
   */
  public updateRelaxing(dt: number): void {
    this.runPhase += dt;
    const t = this.runPhase;

    // Duduk santai dengan napas pelan & nyaman
    const breath = Math.sin(t * 2.1) * 0.035;
    this.bodyPivot.position.y = -0.32 + breath;
    this.bodyPivot.rotation.set(-0.2, 0, 0);
    this.bodyPivot.scale.set(1 + breath * 0.4, 1 - breath * 0.2, 1);

    // Kaki belakang terlipat santai, kaki depan menopang tenang
    this.legBL.rotation.x = -1.28;
    this.legBR.rotation.x = -1.28;
    this.pawBL.rotation.x = 1.1;
    this.pawBR.rotation.x = 1.1;

    this.legFL.rotation.x = -0.22;
    this.legFR.rotation.x = -0.22;
    this.pawFL.rotation.x = 0.24;
    this.pawFR.rotation.x = 0.24;

    // Kepala menoleh santai kiri-kanan + telinga berkedut imut
    this.headGroup.rotation.y = Math.sin(t * 0.65) * 0.34;
    this.headGroup.rotation.z = Math.sin(t * 0.45) * 0.08;
    this.headGroup.rotation.x = 0.14 + Math.sin(t * 1.1) * 0.04;

    const earFlick = Math.sin(t * 3.8) > 0.92 ? -0.28 : 0;
    this.earLeft.rotation.x = earFlick;
    this.earRight.rotation.x = Math.sin(t * 2.7) > 0.94 ? -0.24 : 0;
    this.earLeft.rotation.z = 0.08;
    this.earRight.rotation.z = -0.08;

    // Ekor melambai pelan penuh rasa santai
    this.tailBase.rotation.z = Math.sin(t * 1.2) * 0.28;
    this.tailMid.rotation.z = Math.sin(t * 1.2 - 0.65) * 0.34;
    this.tailTip.rotation.z = Math.sin(t * 1.2 - 1.3) * 0.38;

    this.shadow.position.y = 0.06;
    this.shadow.scale.set(2.5, 2.9, 1);

    this.shieldBox.visible = false;
    this.catnipAura.visible = false;
    this.stunRing.visible = false;
    this.clawArc.visible = false;
    this.laserDot.visible = false;
    this.zoomiesFlames.visible = false;
  }

  private createNameSprite(text: string): THREE.Sprite {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
      ctx.fillRect(10, 10, 236, 44);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 4;
      ctx.strokeRect(10, 10, 236, 44);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 24px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const trimmed = text.length > 14 ? text.slice(0, 13) + '...' : text;
      ctx.fillText(trimmed, 128, 33);
    }
    const tex = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(3.3, 0.82, 1);
    return sprite;
  }

  public updateAnimation(
    dt: number,
    speed: number,
    steer: number,
    airborne: boolean,
    stuntSpin: number,
    dashRollAngle: number,
    heightAboveGround: number,
    state: {
      zoomies: boolean;
      catnip: boolean;
      shield: boolean;
      stunned: boolean;
      clawFlash: number;
      laserTime: number;
    }
  ): void {
    if (this.wasAirborne && !airborne) {
      this.squashTimer = 0.22;
    }
    this.wasAirborne = airborne;

    const absSpeed = Math.abs(speed);
    const speedFactor = Math.min(1.6, absSpeed / 34);
    this.runPhase += dt * (5.0 + speedFactor * 15.5);

    if (dashRollAngle > 0.001) {
      // Animasi berguling cepat saat awal sprint / boost!
      this.legFL.rotation.x = -0.9;
      this.legFR.rotation.x = -0.9;
      this.legBL.rotation.x = 0.9;
      this.legBR.rotation.x = 0.9;
      this.pawFL.rotation.x = 0.7;
      this.pawFR.rotation.x = 0.7;
      this.pawBL.rotation.x = -0.6;
      this.pawBR.rotation.x = -0.6;
      this.bodyPivot.position.y = Math.sin(dashRollAngle * 0.5) * 0.65;
      this.bodyPivot.rotation.x = dashRollAngle;
    } else if (airborne) {
      // Lompatan bergaya saat melewati tanjakan/ramp
      this.legFL.rotation.x = -0.95;
      this.legFR.rotation.x = -0.78;
      this.legBL.rotation.x = 0.98;
      this.legBR.rotation.x = 0.82;
      this.pawFL.rotation.x = 0.45;
      this.pawFR.rotation.x = 0.45;
      this.pawBL.rotation.x = -0.4;
      this.pawBR.rotation.x = -0.4;
      this.bodyPivot.position.y = 0;
      this.bodyPivot.rotation.x = stuntSpin !== 0 ? stuntSpin : -0.22;
    } else if (absSpeed > 1.2) {
      // Gerakan lari kucing asli: 4-beat bergantian kiri-kanan depan-belakang!
      // Kiri-Belakang (0) -> Kanan-Belakang (0.55π) -> Kiri-Depan (1.05π) -> Kanan-Depan (1.6π)
      const amp = 1.05 * Math.min(1, speedFactor + 0.18);
      const pBL = this.runPhase;
      const pBR = this.runPhase + Math.PI * 0.58;
      const pFL = this.runPhase + Math.PI * 1.08;
      const pFR = this.runPhase + Math.PI * 1.64;

      const sBL = Math.sin(pBL);
      const sBR = Math.sin(pBR);
      const sFL = Math.sin(pFL);
      const sFR = Math.sin(pFR);

      this.legBL.rotation.x = sBL * amp;
      this.legBR.rotation.x = sBR * amp;
      this.legFL.rotation.x = sFL * amp;
      this.legFR.rotation.x = sFR * amp;

      // Tekukan lutut/cakar alami ketika kaki terangkat ke belakang/depan
      this.pawFL.rotation.x = Math.max(0, Math.cos(pFL)) * 0.78 * speedFactor;
      this.pawFR.rotation.x = Math.max(0, Math.cos(pFR)) * 0.78 * speedFactor;
      this.pawBL.rotation.x = -Math.max(0, -Math.cos(pBL)) * 0.68 * speedFactor;
      this.pawBR.rotation.x = -Math.max(0, -Math.cos(pBR)) * 0.68 * speedFactor;

      // Ayunan punggung & pinggul alami kucing berlari
      this.bodyPivot.position.y = Math.abs(Math.sin(this.runPhase)) * 0.24 * speedFactor;
      this.bodyPivot.rotation.x = Math.cos(this.runPhase) * 0.11 * speedFactor;
    } else {
      // Idle bernapas halus
      const breath = Math.sin(this.runPhase * 0.45) * 0.04;
      this.legFL.rotation.x *= 0.85;
      this.legFR.rotation.x *= 0.85;
      this.legBL.rotation.x *= 0.85;
      this.legBR.rotation.x *= 0.85;
      this.pawFL.rotation.x *= 0.85;
      this.pawFR.rotation.x *= 0.85;
      this.pawBL.rotation.x *= 0.85;
      this.pawBR.rotation.x *= 0.85;
      this.bodyPivot.position.y = breath;
      this.bodyPivot.rotation.x = 0;
    }

    // Landing squash-and-stretch
    if (this.squashTimer > 0) {
      this.squashTimer = Math.max(0, this.squashTimer - dt);
      const t = Math.sin((this.squashTimer / 0.22) * Math.PI);
      this.bodyPivot.scale.set(1 + t * 0.18, 1 - t * 0.22, 1 + t * 0.14);
    } else if (airborne) {
      this.bodyPivot.scale.set(0.94, 1.08, 1.06);
    } else {
      this.bodyPivot.scale.set(1, 1, 1);
    }

    // Smooth banking + subtle lateral hip rock while running
    const runRoll = !airborne && absSpeed > 2 && dashRollAngle <= 0.001 ? Math.sin(this.runPhase) * 0.05 * speedFactor : 0;
    this.bodyPivot.rotation.z = -steer * 0.24 + runRoll;

    // Expressive head & ears
    this.headGroup.rotation.y = -steer * 0.36;
    this.headGroup.rotation.z = -steer * 0.14;
    const earAero = state.zoomies || state.catnip ? -0.48 : state.stunned ? -0.65 : 0;
    const earTwitch = Math.sin(this.runPhase * 0.6) * 0.07;
    this.earLeft.rotation.x = earAero + earTwitch;
    this.earRight.rotation.x = earAero - earTwitch;
    this.earLeft.rotation.z = state.stunned ? 0.35 : 0.06;
    this.earRight.rotation.z = state.stunned ? -0.35 : -0.06;

    // 3-segment lively wagging tail
    this.tailBase.rotation.z = Math.sin(this.runPhase * 0.75) * 0.38 - steer * 0.25;
    this.tailMid.rotation.z = Math.sin(this.runPhase * 0.75 - 0.7) * 0.42;
    this.tailTip.rotation.z = Math.sin(this.runPhase * 0.75 - 1.4) * 0.48;

    // Blob shadow glued to road surface
    this.shadow.position.y = -heightAboveGround + 0.06;
    const shadowScale = Math.max(0.42, 1 - heightAboveGround * 0.07);
    this.shadow.scale.set(2.4 * shadowScale, 3.0 * shadowScale, 1);

    // Status visuals
    this.shieldBox.visible = state.shield;
    if (state.shield) this.shieldBox.rotation.y += dt * 1.5;

    this.catnipAura.visible = state.catnip;
    if (state.catnip) {
      const s = 1 + Math.sin(this.runPhase * 2) * 0.08;
      this.catnipAura.scale.set(1.88 * s, 1.66 * s, 2.48 * s);
    }

    this.stunRing.visible = state.stunned;
    if (state.stunned) this.stunRing.rotation.y += dt * 7;

    this.clawArc.visible = state.clawFlash > 0;
    if (state.clawFlash > 0) {
      this.clawArc.rotation.y = (0.28 - state.clawFlash) * 5.2;
    }

    this.laserDot.visible = state.laserTime > 0;
    if (state.laserTime > 0) {
      this.laserDot.position.x = Math.sin(this.runPhase * 2.6) * 1.5;
    }

    this.zoomiesFlames.visible = state.zoomies || state.catnip;
    if (this.zoomiesFlames.visible) {
      const f = 0.8 + Math.random() * 0.65;
      this.zoomiesFlames.scale.set(1, 1, f);
    }
  }
}
