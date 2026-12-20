import * as THREE from 'three';
import { CatConfig, CatId } from '../types';
import { voxelRes } from './VoxelResources';

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.min(1, Math.max(0, t));
}

export class CatMesh {
  public readonly root = new THREE.Group();
  public readonly bodyPivot = new THREE.Group();
  public readonly shadow: THREE.Mesh;

  private readonly catId: CatId;
  private readonly baseScale: number;
  private readonly variant: 'cat' | 'rocky' | 'dora' | 'gery' | 'meowth' | 'garfield' | 'turbo' | 'tom' | 'gumbal' | 'kitty';
  private companionMouse: THREE.Group | null = null;
  private extraTails: { base: THREE.Group; tip: THREE.Group }[] = [];
  private wingLeft: { inner: THREE.Group; outer: THREE.Group } | null = null;
  private wingRight: { inner: THREE.Group; outer: THREE.Group } | null = null;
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
  private eyelidL: THREE.Mesh;
  private eyelidR: THREE.Mesh;
  private scarfSeg1: THREE.Group;
  private scarfSeg2: THREE.Group;

  private shieldBox: THREE.Mesh;
  private catnipAura: THREE.Mesh;
  private stunRing: THREE.Group;
  private clawArc: THREE.Group;
  private laserDot: THREE.Mesh;
  private zoomiesFlames: THREE.Group;

  private runPhase = 0;
  private blinkTimer = 2.6;
  private wasAirborne = false;
  private squashTimer = 0;

  constructor(cat: CatConfig, label?: string) {
    this.root.add(this.bodyPivot);
    this.catId = cat.id;
    this.baseScale = cat.id === 'sadaharu' ? 2.0 : 1.0;
    this.bodyPivot.scale.setScalar(this.baseScale);
    this.variant =
      cat.id === 'rocky'
        ? 'rocky'
        : cat.id === 'dora'
        ? 'dora'
        : cat.id === 'gery'
        ? 'gery'
        : cat.id === 'meowth'
        ? 'meowth'
        : cat.id === 'garfield'
        ? 'garfield'
        : cat.id === 'turbo'
        ? 'turbo'
        : cat.id === 'tom'
        ? 'tom'
        : cat.id === 'gumbal'
        ? 'gumbal'
        : cat.id === 'kitty'
        ? 'kitty'
        : 'cat';

    // Blob shadow (ringan di GPU HP)
    this.shadow = new THREE.Mesh(voxelRes.shadowPlane, voxelRes.getBlobShadowMaterial());
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.scale.set(2.45, 3.05, 1);
    this.shadow.position.y = 0.05;
    this.root.add(this.shadow);

    // Default dummy groups (akan diisi sesuai karakter)
    this.legFL = new THREE.Group();
    this.legFR = new THREE.Group();
    this.legBL = new THREE.Group();
    this.legBR = new THREE.Group();
    this.pawFL = new THREE.Group();
    this.pawFR = new THREE.Group();
    this.pawBL = new THREE.Group();
    this.pawBR = new THREE.Group();
    this.tailBase = new THREE.Group();
    this.tailMid = new THREE.Group();
    this.tailTip = new THREE.Group();
    this.headGroup = new THREE.Group();
    this.earLeft = new THREE.Group();
    this.earRight = new THREE.Group();
    this.scarfSeg1 = new THREE.Group();
    this.scarfSeg2 = new THREE.Group();
    this.eyelidL = voxelRes.makeBox(0.25, 0.26, 0.09, cat.primaryColor, 0, 0, 0);
    this.eyelidR = voxelRes.makeBox(0.25, 0.26, 0.09, cat.primaryColor, 0, 0, 0);
    this.eyelidL.visible = false;
    this.eyelidR.visible = false;

    if (this.variant === 'rocky') {
      this.buildRockyModel(cat);
    } else if (this.variant === 'dora') {
      this.buildDoraModel(cat);
    } else if (this.variant === 'gery') {
      this.buildGeryModel(cat);
    } else if (this.variant === 'meowth') {
      this.buildMeowthModel(cat);
    } else if (this.variant === 'garfield') {
      this.buildGarfieldModel(cat);
    } else if (this.variant === 'turbo') {
      this.buildTurboModel(cat);
    } else if (this.variant === 'tom') {
      this.buildTomModel(cat);
    } else if (this.variant === 'gumbal') {
      this.buildGumbalModel(cat);
    } else if (this.variant === 'kitty') {
      this.buildKittyModel(cat);
    } else if (this.catId === 'kurama') {
      this.buildKuramaModel(cat);
    } else if (this.catId === 'ojiisan') {
      this.buildOjiisanModel(cat);
    } else {
      this.buildStandardCatModel(cat);
    }

    // Status Visual Overlays (dipakai semua karakter!)
    this.shieldBox = voxelRes.makeBox(2.2, 2.05, 2.6, 0xd97706, 0, 1.08, 0.1, 0x78350f, 0.48);
    this.shieldBox.visible = false;
    this.bodyPivot.add(this.shieldBox);

    this.catnipAura = voxelRes.makeBox(1.9, 1.68, 2.5, 0x4ade80, 0, 1.06, 0.1, 0x22c55e, 0.32);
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
    this.zoomiesFlames.position.set(0, 0.88, -1.35);
    this.zoomiesFlames.add(voxelRes.makeBox(0.32, 0.32, 0.8, 0x38bdf8, -0.26, 0, -0.28, 0x0ea5e9));
    this.zoomiesFlames.add(voxelRes.makeBox(0.32, 0.32, 0.8, 0xf97316, 0.26, 0, -0.28, 0xf59e0b));
    this.zoomiesFlames.add(voxelRes.makeBox(0.24, 0.24, 0.95, 0xfef08a, 0, 0.08, -0.44, 0xfacc15));
    this.zoomiesFlames.visible = false;
    this.bodyPivot.add(this.zoomiesFlames);

    if (label) {
      const sprite = this.createNameSprite(label);
      sprite.position.set(0, this.baseScale > 1 ? 5.6 : 3.2, 0);
      this.root.add(sprite);
    }
  }

  /**
   * ROCKY — Batu peliharaan Patrick yang legendaris (batu voxel berlapis + mata kocak + ikat kepala balap!)
   */
  private buildRockyModel(cat: CatConfig): void {
    // Batu utama berlapis bergaya voxel bertekstur batu alami
    this.bodyPivot.add(voxelRes.makeTexturedBox(1.56, 0.86, 1.72, 0x64748b, 0, 0.52, 0, 16));
    this.bodyPivot.add(voxelRes.makeTexturedBox(1.24, 0.56, 1.38, 0x7c8ca3, 0, 1.12, -0.04, 15));
    this.bodyPivot.add(voxelRes.makeTexturedBox(0.84, 0.32, 0.94, 0x94a3b8, -0.06, 1.48, -0.08, 12));
    // Sisi batu menonjol & bintik mineral
    this.bodyPivot.add(voxelRes.makeBox(0.32, 0.58, 1.18, 0x475569, -0.82, 0.44, 0.08));
    this.bodyPivot.add(voxelRes.makeBox(0.28, 0.52, 1.06, 0x475569, 0.82, 0.42, -0.08));
    this.bodyPivot.add(voxelRes.makeBox(0.36, 0.24, 0.36, 0x334155, 0.48, 0.88, -0.58));
    this.bodyPivot.add(voxelRes.makeBox(0.26, 0.22, 0.26, 0xcbd5e1, -0.44, 1.16, 0.44));

    // Ikat kepala balap merah + pita berkibar di belakang!
    this.bodyPivot.add(voxelRes.makeBox(1.32, 0.18, 1.46, 0xef4444, 0, 1.2, -0.04));
    this.scarfSeg1 = new THREE.Group();
    this.scarfSeg1.position.set(0.14, 1.2, -0.74);
    this.scarfSeg1.add(voxelRes.makeBox(0.28, 0.1, 0.65, 0xef4444, 0, 0, -0.32));
    this.bodyPivot.add(this.scarfSeg1);
    this.scarfSeg2 = new THREE.Group();
    this.scarfSeg2.position.set(0, 0, -0.6);
    this.scarfSeg2.add(voxelRes.makeBox(0.24, 0.09, 0.56, 0xfef08a, 0, 0, -0.28));
    this.scarfSeg1.add(this.scarfSeg2);

    // Mata tempel kocak (googly eyes) di bagian depan batu!
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 0.82, 0.86);
    this.bodyPivot.add(this.headGroup);

    this.headGroup.add(voxelRes.makeBox(0.32, 0.32, 0.1, 0xffffff, -0.3, 0.05, 0));
    this.headGroup.add(voxelRes.makeBox(0.14, 0.14, 0.12, 0x0f172a, -0.27, 0.04, 0.02));
    this.headGroup.add(voxelRes.makeBox(0.32, 0.32, 0.1, 0xffffff, 0.3, 0.02, 0));
    this.headGroup.add(voxelRes.makeBox(0.14, 0.14, 0.12, 0x0f172a, 0.28, 0.04, 0.02));
    this.headGroup.add(voxelRes.makeBox(0.28, 0.06, 0.08, 0x1e293b, 0, -0.22, 0.02));

    this.eyelidL = voxelRes.makeBox(0.34, 0.34, 0.13, cat.primaryColor, -0.3, 0.05, 0.02);
    this.eyelidR = voxelRes.makeBox(0.34, 0.34, 0.13, cat.primaryColor, 0.3, 0.02, 0.02);
    this.eyelidL.visible = false;
    this.eyelidR.visible = false;
    this.headGroup.add(this.eyelidL, this.eyelidR);
  }

  /**
   * DORA — Kucing robot biru bertubuh gemuk yang berjalan & berlari dengan 2 kaki!
   */
  private buildDoraModel(cat: CatConfig): void {
    // Badan gemuk bulat biru + perut putih + kantong ajaib 4D!
    this.bodyPivot.add(voxelRes.makeBox(1.36, 1.18, 1.12, 0x0ea5e9, 0, 1.18, 0));
    this.bodyPivot.add(voxelRes.makeBox(1.44, 0.88, 1.0, 0x0ea5e9, 0, 1.14, 0));
    // Perut putih & kantong ajaib
    this.bodyPivot.add(voxelRes.makeBox(1.04, 0.86, 0.18, 0xffffff, 0, 1.12, 0.54));
    this.bodyPivot.add(voxelRes.makeBox(0.76, 0.36, 0.08, 0xe2e8f0, 0, 0.96, 0.64));
    this.bodyPivot.add(voxelRes.makeBox(0.76, 0.06, 0.1, 0x334155, 0, 1.14, 0.65));

    // Kalung merah + lonceng emas besar
    this.bodyPivot.add(voxelRes.makeBox(1.26, 0.18, 1.06, 0xef4444, 0, 1.76, 0));
    this.bodyPivot.add(voxelRes.makeBox(0.28, 0.28, 0.28, 0xfacc15, 0, 1.62, 0.62, 0xca8a04));
    this.bodyPivot.add(voxelRes.makeBox(0.28, 0.06, 0.3, 0x78350f, 0, 1.62, 0.63));

    // Ekor bola merah kecil di belakang
    this.tailBase = new THREE.Group();
    this.tailBase.position.set(0, 0.9, -0.62);
    this.tailBase.add(voxelRes.makeBox(0.12, 0.12, 0.22, 0x1e293b, 0, 0, -0.1));
    this.tailBase.add(voxelRes.makeBox(0.32, 0.32, 0.32, 0xef4444, 0, 0, -0.32, 0x991b1b));
    this.bodyPivot.add(this.tailBase);

    // Kepala robot kucing biru bulat besar (tanpa telinga!)
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 2.36, 0.04);
    this.bodyPivot.add(this.headGroup);

    this.headGroup.add(voxelRes.makeBox(1.38, 1.16, 1.18, 0x0ea5e9, 0, 0, 0));
    this.headGroup.add(voxelRes.makeBox(1.22, 0.14, 1.04, 0x0ea5e9, 0, 0.62, 0));
    // Wajah putih di depan
    this.headGroup.add(voxelRes.makeBox(1.16, 0.86, 0.18, 0xffffff, 0, -0.12, 0.56));
    // Mata bulat besar menempel berdekatan
    this.headGroup.add(voxelRes.makeBox(0.28, 0.34, 0.12, 0xffffff, -0.16, 0.26, 0.62));
    this.headGroup.add(voxelRes.makeBox(0.28, 0.34, 0.12, 0xffffff, 0.16, 0.26, 0.62));
    this.headGroup.add(voxelRes.makeBox(0.11, 0.16, 0.14, 0x0f172a, -0.12, 0.24, 0.64));
    this.headGroup.add(voxelRes.makeBox(0.11, 0.16, 0.14, 0x0f172a, 0.12, 0.24, 0.64));
    // Hidung merah bulat ikonik + garis senyum + kumis hitam
    this.headGroup.add(voxelRes.makeBox(0.24, 0.24, 0.22, 0xef4444, 0, 0.04, 0.7, 0xb91c1c));
    this.headGroup.add(voxelRes.makeBox(0.06, 0.28, 0.06, 0x0f172a, 0, -0.2, 0.66));
    this.headGroup.add(voxelRes.makeBox(0.56, 0.06, 0.06, 0x0f172a, 0, -0.34, 0.66));
    for (const side of [-1, 1]) {
      this.headGroup.add(voxelRes.makeBox(0.36, 0.05, 0.05, 0x0f172a, side * 0.42, -0.06, 0.66));
      this.headGroup.add(voxelRes.makeBox(0.38, 0.05, 0.05, 0x0f172a, side * 0.44, -0.17, 0.66));
      this.headGroup.add(voxelRes.makeBox(0.36, 0.05, 0.05, 0x0f172a, side * 0.42, -0.28, 0.66));
    }

    this.eyelidL = voxelRes.makeBox(0.3, 0.36, 0.15, cat.primaryColor, -0.16, 0.26, 0.64);
    this.eyelidR = voxelRes.makeBox(0.3, 0.36, 0.15, cat.primaryColor, 0.16, 0.26, 0.64);
    this.eyelidL.visible = false;
    this.eyelidR.visible = false;
    this.headGroup.add(this.eyelidL, this.eyelidR);

    // 2 Lengan gemuk biru + tangan bulat putih (legFL & legFR berfungsi sebagai lengan!)
    const makeArm = (side: number): THREE.Group => {
      const arm = new THREE.Group();
      arm.position.set(side * 0.82, 1.56, 0.04);
      arm.add(voxelRes.makeBox(0.32, 0.56, 0.32, 0x0ea5e9, 0, -0.26, 0));
      arm.add(voxelRes.makeBox(0.36, 0.34, 0.36, 0xffffff, 0, -0.58, 0.02));
      this.bodyPivot.add(arm);
      return arm;
    };
    this.legFL = makeArm(-1);
    this.legFR = makeArm(1);

    // 2 Kaki pendek gemuk putih (legBL & legBR berfungsi sebagai 2 kaki bipedal!)
    const makeFoot = (side: number): THREE.Group => {
      const leg = new THREE.Group();
      leg.position.set(side * 0.38, 0.62, 0.02);
      leg.add(voxelRes.makeBox(0.42, 0.36, 0.44, 0x0ea5e9, 0, -0.18, 0));
      leg.add(voxelRes.makeBox(0.48, 0.24, 0.64, 0xffffff, 0, -0.44, 0.1));
      this.bodyPivot.add(leg);
      return leg;
    };
    this.legBL = makeFoot(-1);
    this.legBR = makeFoot(1);
  }

  /**
   * GERY — Siput peliharaan SpongeBob: tubuh biru-kuning, cangkang spiral pink, 2 tangkai mata tinggi!
   */
  private buildGeryModel(_cat: CatConfig): void {
    // Kaki perut siput kuning datar di bawah + badan biru lembut bertekstur
    this.bodyPivot.add(voxelRes.makeBox(1.18, 0.24, 2.05, 0xfef08a, 0, 0.16, 0.08));
    this.bodyPivot.add(voxelRes.makeTexturedBox(1.06, 0.56, 1.85, 0x38bdf8, 0, 0.52, 0.04, 10));
    // Ekor siput meruncing di belakang
    this.bodyPivot.add(voxelRes.makeBox(0.74, 0.36, 0.52, 0x38bdf8, 0, 0.38, -1.02));

    // Cangkang spiral pink besar di punggung + pola ungu & garis spiral!
    this.bodyPivot.add(voxelRes.makeTexturedBox(1.36, 1.32, 1.42, 0xf472b6, 0, 1.34, -0.18, 12));
    this.bodyPivot.add(voxelRes.makeBox(1.06, 1.54, 1.12, 0xf472b6, 0, 1.34, -0.18));
    // Pola bintik ungu & spiral di sisi kiri-kanan cangkang
    for (const side of [-1, 1]) {
      this.bodyPivot.add(voxelRes.makeBox(0.12, 0.72, 0.72, 0xa855f7, side * 0.68, 1.34, -0.18));
      this.bodyPivot.add(voxelRes.makeBox(0.16, 0.34, 0.34, 0x7e22ce, side * 0.7, 1.34, -0.18));
    }
    this.bodyPivot.add(voxelRes.makeBox(0.45, 0.32, 0.45, 0xa855f7, 0.26, 2.02, -0.34));

    // Kalung merah kecil di leher
    this.bodyPivot.add(voxelRes.makeBox(1.12, 0.16, 0.28, 0xef4444, 0, 0.74, 0.72));

    // Kepala siput + senyum imut
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 0.72, 0.92);
    this.bodyPivot.add(this.headGroup);
    this.headGroup.add(voxelRes.makeBox(0.96, 0.64, 0.72, 0x38bdf8, 0, 0, 0));
    this.headGroup.add(voxelRes.makeBox(0.36, 0.08, 0.08, 0x0f172a, 0, -0.14, 0.38));

    // 2 Tangkai Mata Tinggi (earLeft & earRight sebagai tangkai mata!)
    const makeEyeStalk = (side: number): { stalk: THREE.Group; lid: THREE.Mesh } => {
      const stalk = new THREE.Group();
      stalk.position.set(side * 0.28, 0.32, 0.12);
      stalk.add(voxelRes.makeBox(0.16, 0.92, 0.16, 0x38bdf8, 0, 0.44, 0));
      // Bola mata kuning-putih besar + pupil merah-hitam
      stalk.add(voxelRes.makeBox(0.44, 0.44, 0.4, 0xfef08a, 0, 1.02, 0.04));
      stalk.add(voxelRes.makeBox(0.24, 0.24, 0.12, 0xef4444, 0, 1.02, 0.24));
      stalk.add(voxelRes.makeBox(0.12, 0.14, 0.14, 0x0f172a, 0, 1.02, 0.26));
      const lid = voxelRes.makeBox(0.46, 0.46, 0.44, 0x38bdf8, 0, 1.02, 0.05);
      lid.visible = false;
      stalk.add(lid);
      this.headGroup.add(stalk);
      return { stalk, lid };
    };
    const eL = makeEyeStalk(-1);
    const eR = makeEyeStalk(1);
    this.earLeft = eL.stalk;
    this.earRight = eR.stalk;
    this.eyelidL = eL.lid;
    this.eyelidR = eR.lid;
  }

  /**
   * MEOWTH — Kucing ramping dari Pokemon, berjalan 2 kaki, koin emas di dahi!
   */
  private buildMeowthModel(cat: CatConfig): void {
    // Tubuh ramping berwarna krem pucat
    this.bodyPivot.add(voxelRes.makeTexturedBox(0.82, 0.98, 0.68, cat.primaryColor, 0, 1.18, 0, 8));
    this.bodyPivot.add(voxelRes.makeBox(0.58, 0.66, 0.16, 0xfffbeb, 0, 1.14, 0.34));

    // Ekor melengkung ke atas berujung cokelat
    this.tailBase = new THREE.Group();
    this.tailBase.position.set(0, 0.95, -0.38);
    this.tailBase.rotation.x = 0.72;
    this.bodyPivot.add(this.tailBase);
    this.tailBase.add(voxelRes.makeBox(0.16, 0.56, 0.16, cat.primaryColor, 0, 0.26, 0));

    this.tailMid = new THREE.Group();
    this.tailMid.position.set(0, 0.52, 0);
    this.tailMid.rotation.x = 0.42;
    this.tailBase.add(this.tailMid);
    this.tailMid.add(voxelRes.makeBox(0.18, 0.46, 0.18, cat.primaryColor, 0, 0.22, 0));

    this.tailTip = new THREE.Group();
    this.tailTip.position.set(0, 0.44, 0);
    this.tailTip.rotation.x = 0.35;
    this.tailMid.add(this.tailTip);
    this.tailTip.add(voxelRes.makeBox(0.24, 0.34, 0.24, 0x78350f, 0, 0.18, 0));

    // Kepala ramping + Koin Emas (Koban) di dahi + telinga hitam besar + 4 kumis!
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 2.08, 0.06);
    this.bodyPivot.add(this.headGroup);

    this.headGroup.add(voxelRes.makeTexturedBox(1.06, 0.88, 0.86, cat.primaryColor, 0, 0, 0, 8));
    // Koin Emas (Koban) di dahi
    this.headGroup.add(voxelRes.makeBox(0.34, 0.44, 0.14, 0xfacc15, 0, 0.26, 0.45, 0xca8a04));
    this.headGroup.add(voxelRes.makeBox(0.12, 0.26, 0.16, 0x92400e, 0, 0.26, 0.46));

    // Mata ekspresif + pupil vertikal khas kucing + senyum lebar
    for (const side of [-1, 1]) {
      this.headGroup.add(voxelRes.makeBox(0.24, 0.26, 0.08, 0xffffff, side * 0.26, -0.02, 0.44));
      this.headGroup.add(voxelRes.makeBox(0.1, 0.22, 0.1, 0x0f172a, side * 0.25, -0.02, 0.45));
      // Kumis hitam 2 pasang di samping pipi
      this.headGroup.add(voxelRes.makeBox(0.4, 0.05, 0.05, 0x1e293b, side * 0.54, 0.02, 0.36));
      this.headGroup.add(voxelRes.makeBox(0.38, 0.05, 0.05, 0x1e293b, side * 0.52, -0.14, 0.36));
    }
    this.headGroup.add(voxelRes.makeBox(0.38, 0.07, 0.08, 0x78350f, 0, -0.24, 0.45));

    this.eyelidL = voxelRes.makeBox(0.26, 0.28, 0.12, cat.primaryColor, -0.26, -0.02, 0.45);
    this.eyelidR = voxelRes.makeBox(0.26, 0.28, 0.12, cat.primaryColor, 0.26, -0.02, 0.45);
    this.eyelidL.visible = false;
    this.eyelidR.visible = false;
    this.headGroup.add(this.eyelidL, this.eyelidR);

    // Telinga besar hitam dengan bagian dalam krem
    const makeEar = (side: number): THREE.Group => {
      const g = new THREE.Group();
      g.position.set(side * 0.38, 0.44, 0);
      g.add(voxelRes.makeBox(0.34, 0.48, 0.18, 0x1e293b, 0, 0.24, 0));
      g.add(voxelRes.makeBox(0.2, 0.26, 0.14, 0x1e293b, 0, 0.52, 0));
      g.add(voxelRes.makeBox(0.18, 0.28, 0.1, cat.primaryColor, 0, 0.2, 0.06));
      this.headGroup.add(g);
      return g;
    };
    this.earLeft = makeEar(-1);
    this.earRight = makeEar(1);

    // 2 Lengan ramping (legFL & legFR)
    const makeArm = (side: number): THREE.Group => {
      const arm = new THREE.Group();
      arm.position.set(side * 0.54, 1.56, 0.02);
      arm.add(voxelRes.makeBox(0.2, 0.56, 0.2, cat.primaryColor, 0, -0.26, 0));
      arm.add(voxelRes.makeBox(0.24, 0.2, 0.24, 0xfffbeb, 0, -0.58, 0.02));
      this.bodyPivot.add(arm);
      return arm;
    };
    this.legFL = makeArm(-1);
    this.legFR = makeArm(1);

    // 2 Kaki ramping panjang berujung cokelat (legBL & legBR bipedal!)
    const makeLeg = (side: number): THREE.Group => {
      const leg = new THREE.Group();
      leg.position.set(side * 0.24, 0.7, 0);
      leg.add(voxelRes.makeBox(0.22, 0.44, 0.22, cat.primaryColor, 0, -0.22, 0));
      leg.add(voxelRes.makeBox(0.28, 0.2, 0.44, 0x78350f, 0, -0.52, 0.08));
      this.bodyPivot.add(leg);
      return leg;
    };
    this.legBL = makeLeg(-1);
    this.legBR = makeLeg(1);
  }

  /**
   * GARFIELD — Kucing oranye gembul, mata mengantuk khas, berlari dengan 2 kaki!
   */
  private buildGarfieldModel(cat: CatConfig): void {
    // Tubuh gembul oranye + perut krem besar + garis belang cokelat/hitam
    this.bodyPivot.add(voxelRes.makeTexturedBox(1.36, 1.18, 1.12, cat.primaryColor, 0, 1.16, 0, 10));
    this.bodyPivot.add(voxelRes.makeBox(1.44, 0.84, 1.04, cat.primaryColor, 0, 1.08, 0.04));
    this.bodyPivot.add(voxelRes.makeBox(1.02, 0.84, 0.22, cat.bellyColor, 0, 1.08, 0.56));
    // Belang punggung
    for (let i = 0; i < 3; i++) {
      this.bodyPivot.add(voxelRes.makeBox(1.12, 0.14, 0.14, 0x1e293b, 0, 0.88 + i * 0.28, -0.56));
    }

    // Ekor belang oranye-hitam
    this.tailBase = new THREE.Group();
    this.tailBase.position.set(0, 0.86, -0.6);
    this.tailBase.rotation.x = 0.65;
    this.bodyPivot.add(this.tailBase);
    this.tailBase.add(voxelRes.makeBox(0.22, 0.54, 0.22, cat.primaryColor, 0, 0.25, 0));
    this.tailMid = new THREE.Group();
    this.tailMid.position.set(0, 0.5, 0);
    this.tailBase.add(this.tailMid);
    this.tailMid.add(voxelRes.makeBox(0.22, 0.42, 0.22, 0x1e293b, 0, 0.2, 0));

    // Kepala Garfield + mata mengantuk setengah tertutup + moncong besar
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 2.22, 0.06);
    this.bodyPivot.add(this.headGroup);
    this.headGroup.add(voxelRes.makeTexturedBox(1.24, 0.96, 1.02, cat.primaryColor, 0, 0, 0, 9));
    // Belang pipi & dahi
    this.headGroup.add(voxelRes.makeBox(0.16, 0.24, 0.1, 0x1e293b, 0, 0.36, 0.5));
    this.headGroup.add(voxelRes.makeBox(0.2, 0.1, 0.1, 0x1e293b, -0.58, -0.08, 0.36));
    this.headGroup.add(voxelRes.makeBox(0.2, 0.1, 0.1, 0x1e293b, 0.58, -0.08, 0.36));
    // Moncong krem chubby + hidung pink
    this.headGroup.add(voxelRes.makeBox(0.84, 0.38, 0.26, cat.bellyColor, 0, -0.22, 0.52));
    this.headGroup.add(voxelRes.makeBox(0.2, 0.14, 0.14, 0xf472b6, 0, -0.08, 0.65));
    this.headGroup.add(voxelRes.makeBox(0.42, 0.06, 0.08, 0x78350f, 0, -0.32, 0.65));
    // Mata bulat + kelopak mengantuk oranye di bagian atas mata!
    for (const side of [-1, 1]) {
      this.headGroup.add(voxelRes.makeBox(0.32, 0.34, 0.1, 0xffffff, side * 0.2, 0.1, 0.52));
      this.headGroup.add(voxelRes.makeBox(0.12, 0.16, 0.12, 0x0f172a, side * 0.18, 0.06, 0.54));
      this.headGroup.add(voxelRes.makeBox(0.34, 0.15, 0.13, cat.primaryColor, side * 0.2, 0.2, 0.54)); // Half-lidded!
    }
    this.eyelidL = voxelRes.makeBox(0.34, 0.36, 0.15, cat.primaryColor, -0.2, 0.1, 0.54);
    this.eyelidR = voxelRes.makeBox(0.34, 0.36, 0.15, cat.primaryColor, 0.2, 0.1, 0.54);
    this.eyelidL.visible = false;
    this.eyelidR.visible = false;
    this.headGroup.add(this.eyelidL, this.eyelidR);

    const makeEar = (side: number): THREE.Group => {
      const g = new THREE.Group();
      g.position.set(side * 0.42, 0.46, 0);
      g.add(voxelRes.makeBox(0.28, 0.34, 0.18, cat.primaryColor, 0, 0.16, 0));
      g.add(voxelRes.makeBox(0.16, 0.2, 0.1, 0xf9a8d4, 0, 0.14, 0.06));
      this.headGroup.add(g);
      return g;
    };
    this.earLeft = makeEar(-1);
    this.earRight = makeEar(1);

    // 2 Lengan & 2 Kaki besar bipedal
    const makeArm = (side: number): THREE.Group => {
      const arm = new THREE.Group();
      arm.position.set(side * 0.78, 1.54, 0.04);
      arm.add(voxelRes.makeBox(0.28, 0.54, 0.28, cat.primaryColor, 0, -0.26, 0));
      arm.add(voxelRes.makeBox(0.32, 0.26, 0.32, cat.accentColor, 0, -0.56, 0.04));
      this.bodyPivot.add(arm);
      return arm;
    };
    this.legFL = makeArm(-1);
    this.legFR = makeArm(1);

    const makeFoot = (side: number): THREE.Group => {
      const leg = new THREE.Group();
      leg.position.set(side * 0.36, 0.62, 0.02);
      leg.add(voxelRes.makeBox(0.36, 0.38, 0.36, cat.primaryColor, 0, -0.18, 0));
      leg.add(voxelRes.makeBox(0.42, 0.22, 0.62, cat.accentColor, 0, -0.44, 0.12));
      this.bodyPivot.add(leg);
      return leg;
    };
    this.legBL = makeFoot(-1);
    this.legBR = makeFoot(1);
  }

  /**
   * TURBO — Kucing Maneki-neko kecil (Turbo Granny Dandadan) yang berlari menggunakan 2 TANGAN!
   */
  private buildTurboModel(cat: CatConfig): void {
    // Tubuh kecil kompak putih + bib merah + koin emas kecil!
    const bodyScale = 0.82;
    this.bodyPivot.add(voxelRes.makeTexturedBox(0.92 * bodyScale, 0.94 * bodyScale, 0.82 * bodyScale, 0xffffff, 0, 1.1, 0, 6));
    // Bib merah + koin emas Maneki-neko
    this.bodyPivot.add(voxelRes.makeBox(0.76 * bodyScale, 0.34 * bodyScale, 0.24, 0xef4444, 0, 1.32, 0.34));
    this.bodyPivot.add(voxelRes.makeBox(0.28, 0.36, 0.14, 0xfacc15, 0, 1.14, 0.42, 0xca8a04));

    // Kepala Maneki-neko + telinga merah-putih + mata hitam tajam bernyala merah
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 1.88, 0.06);
    this.bodyPivot.add(this.headGroup);
    this.headGroup.add(voxelRes.makeTexturedBox(0.96, 0.8, 0.84, 0xffffff, 0, 0, 0, 6));
    // Bercak merah & emas khas Maneki-neko
    this.headGroup.add(voxelRes.makeBox(0.36, 0.24, 0.22, 0xef4444, -0.3, 0.34, 0.22));
    this.headGroup.add(voxelRes.makeBox(0.3, 0.22, 0.22, 0xfacc15, 0.32, 0.34, 0.22));
    // Mata tajam + pupil merah menyala
    for (const side of [-1, 1]) {
      this.headGroup.add(voxelRes.makeBox(0.22, 0.22, 0.08, 0x0f172a, side * 0.22, 0.04, 0.42));
      this.headGroup.add(voxelRes.makeBox(0.09, 0.09, 0.1, 0xef4444, side * 0.22, 0.04, 0.43, 0xef4444));
    }
    this.headGroup.add(voxelRes.makeBox(0.16, 0.1, 0.1, 0xef4444, 0, -0.1, 0.45));
    this.headGroup.add(voxelRes.makeBox(0.36, 0.06, 0.08, 0x0f172a, 0, -0.24, 0.44));

    this.eyelidL = voxelRes.makeBox(0.24, 0.24, 0.12, 0xffffff, -0.22, 0.04, 0.44);
    this.eyelidR = voxelRes.makeBox(0.24, 0.24, 0.12, 0xffffff, 0.22, 0.04, 0.44);
    this.eyelidL.visible = false;
    this.eyelidR.visible = false;
    this.headGroup.add(this.eyelidL, this.eyelidR);

    const makeEar = (side: number): THREE.Group => {
      const g = new THREE.Group();
      g.position.set(side * 0.34, 0.4, 0);
      g.add(voxelRes.makeBox(0.24, 0.34, 0.16, 0xffffff, 0, 0.16, 0));
      g.add(voxelRes.makeBox(0.14, 0.22, 0.1, 0xef4444, 0, 0.14, 0.05));
      this.headGroup.add(g);
      return g;
    };
    this.earLeft = makeEar(-1);
    this.earRight = makeEar(1);

    // 2 TANGAN kuat (digunakan untuk berlari handstand!) + 2 kaki mungil
    const makeHandArm = (side: number): THREE.Group => {
      const arm = new THREE.Group();
      arm.position.set(side * 0.48, 1.38, 0.08);
      arm.add(voxelRes.makeBox(0.24, 0.62, 0.24, 0xffffff, 0, -0.3, 0));
      arm.add(voxelRes.makeBox(0.3, 0.22, 0.32, 0xfacc15, 0, -0.68, 0.04)); // Cakar emas!
      this.bodyPivot.add(arm);
      return arm;
    };
    this.legFL = makeHandArm(-1);
    this.legFR = makeHandArm(1);

    const makeTinyLeg = (side: number): THREE.Group => {
      const leg = new THREE.Group();
      leg.position.set(side * 0.22, 0.72, -0.02);
      leg.add(voxelRes.makeBox(0.22, 0.38, 0.22, 0xffffff, 0, -0.2, 0));
      leg.add(voxelRes.makeBox(0.26, 0.16, 0.3, 0xef4444, 0, -0.44, 0.04));
      this.bodyPivot.add(leg);
      return leg;
    };
    this.legBL = makeTinyLeg(-1);
    this.legBR = makeTinyLeg(1);

    this.tailBase = new THREE.Group();
    this.tailBase.position.set(0, 0.88, -0.42);
    this.tailBase.rotation.x = 0.6;
    this.bodyPivot.add(this.tailBase);
    this.tailBase.add(voxelRes.makeBox(0.18, 0.44, 0.18, cat.secondaryColor, 0, 0.2, 0));
  }

  /**
   * TOM — Kucing biru-abu & putih berjalan 2 kaki, diikuti tikus kecil cokelat (Jerry)!
   */
  private buildTomModel(cat: CatConfig): void {
    // Tubuh ramping biru-abu + dada putih
    this.bodyPivot.add(voxelRes.makeTexturedBox(0.92, 1.12, 0.76, cat.primaryColor, 0, 1.24, 0, 9));
    this.bodyPivot.add(voxelRes.makeBox(0.64, 0.86, 0.18, 0xffffff, 0, 1.18, 0.36));

    // Ekor biru panjang berujung putih
    this.tailBase = new THREE.Group();
    this.tailBase.position.set(0, 0.86, -0.42);
    this.tailBase.rotation.x = 0.68;
    this.bodyPivot.add(this.tailBase);
    this.tailBase.add(voxelRes.makeBox(0.18, 0.56, 0.18, cat.primaryColor, 0, 0.26, 0));
    this.tailMid = new THREE.Group();
    this.tailMid.position.set(0, 0.52, 0);
    this.tailMid.rotation.x = 0.35;
    this.tailBase.add(this.tailMid);
    this.tailMid.add(voxelRes.makeBox(0.16, 0.44, 0.16, cat.primaryColor, 0, 0.2, 0));
    this.tailTip = new THREE.Group();
    this.tailTip.position.set(0, 0.42, 0);
    this.tailMid.add(this.tailTip);
    this.tailTip.add(voxelRes.makeBox(0.2, 0.28, 0.2, 0xffffff, 0, 0.14, 0));

    // Kepala Tom biru + pipi/moncong putih + alis ekspresif!
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 2.22, 0.06);
    this.bodyPivot.add(this.headGroup);
    this.headGroup.add(voxelRes.makeTexturedBox(1.06, 0.9, 0.88, cat.primaryColor, 0, 0, 0, 8));
    this.headGroup.add(voxelRes.makeBox(0.76, 0.36, 0.24, 0xffffff, 0, -0.2, 0.44));
    this.headGroup.add(voxelRes.makeBox(0.18, 0.12, 0.12, 0xef4444, 0, -0.06, 0.57));
    for (const side of [-1, 1]) {
      this.headGroup.add(voxelRes.makeBox(0.24, 0.28, 0.08, 0xfacc15, side * 0.22, 0.12, 0.45));
      this.headGroup.add(voxelRes.makeBox(0.1, 0.2, 0.1, 0x0f172a, side * 0.22, 0.1, 0.46));
      this.headGroup.add(voxelRes.makeBox(0.26, 0.07, 0.08, 0x1e293b, side * 0.22, 0.3, 0.46));
      this.headGroup.add(voxelRes.makeBox(0.36, 0.04, 0.04, 0x0f172a, side * 0.48, -0.14, 0.48));
    }

    this.eyelidL = voxelRes.makeBox(0.26, 0.3, 0.12, cat.primaryColor, -0.22, 0.12, 0.46);
    this.eyelidR = voxelRes.makeBox(0.26, 0.3, 0.12, cat.primaryColor, 0.22, 0.12, 0.46);
    this.eyelidL.visible = false;
    this.eyelidR.visible = false;
    this.headGroup.add(this.eyelidL, this.eyelidR);

    const makeEar = (side: number): THREE.Group => {
      const g = new THREE.Group();
      g.position.set(side * 0.34, 0.45, 0);
      g.add(voxelRes.makeBox(0.26, 0.44, 0.18, cat.primaryColor, 0, 0.2, 0));
      g.add(voxelRes.makeBox(0.14, 0.28, 0.1, 0xf9a8d4, 0, 0.18, 0.05));
      this.headGroup.add(g);
      return g;
    };
    this.earLeft = makeEar(-1);
    this.earRight = makeEar(1);

    // 2 Lengan & 2 Kaki bipedal Tom
    const makeArm = (side: number): THREE.Group => {
      const arm = new THREE.Group();
      arm.position.set(side * 0.58, 1.62, 0.02);
      arm.add(voxelRes.makeBox(0.22, 0.56, 0.22, cat.primaryColor, 0, -0.26, 0));
      arm.add(voxelRes.makeBox(0.26, 0.22, 0.26, 0xffffff, 0, -0.58, 0.04));
      this.bodyPivot.add(arm);
      return arm;
    };
    this.legFL = makeArm(-1);
    this.legFR = makeArm(1);

    const makeLeg = (side: number): THREE.Group => {
      const leg = new THREE.Group();
      leg.position.set(side * 0.26, 0.7, 0);
      leg.add(voxelRes.makeBox(0.24, 0.44, 0.24, cat.primaryColor, 0, -0.22, 0));
      leg.add(voxelRes.makeBox(0.3, 0.2, 0.48, 0xffffff, 0, -0.52, 0.1));
      this.bodyPivot.add(leg);
      return leg;
    };
    this.legBL = makeLeg(-1);
    this.legBR = makeLeg(1);

    // TIKUS KECIL COKLAT (Jerry!) ikut berlari mengikuti Tom!
    const mouse = new THREE.Group();
    mouse.position.set(-1.15, 0.24, -1.05);
    mouse.add(voxelRes.makeBox(0.36, 0.34, 0.48, 0x92400e, 0, 0.16, 0)); // Badan cokelat
    mouse.add(voxelRes.makeBox(0.24, 0.2, 0.18, 0xfde68a, 0, 0.1, 0.18)); // Perut krem
    mouse.add(voxelRes.makeBox(0.34, 0.3, 0.32, 0x92400e, 0, 0.34, 0.2)); // Kepala
    mouse.add(voxelRes.makeBox(0.2, 0.2, 0.08, 0x92400e, -0.18, 0.54, 0.16)); // Telinga kiri
    mouse.add(voxelRes.makeBox(0.12, 0.12, 0.1, 0xf9a8d4, -0.18, 0.54, 0.18));
    mouse.add(voxelRes.makeBox(0.2, 0.2, 0.08, 0x92400e, 0.18, 0.54, 0.16)); // Telinga kanan
    mouse.add(voxelRes.makeBox(0.12, 0.12, 0.1, 0xf9a8d4, 0.18, 0.54, 0.18));
    mouse.add(voxelRes.makeBox(0.08, 0.08, 0.08, 0x0f172a, -0.09, 0.38, 0.37)); // Mata
    mouse.add(voxelRes.makeBox(0.08, 0.08, 0.08, 0x0f172a, 0.09, 0.38, 0.37));
    mouse.add(voxelRes.makeBox(0.08, 0.08, 0.42, 0xf472b6, 0, 0.16, -0.4)); // Ekor pink panjang
    this.root.add(mouse);
    this.companionMouse = mouse;
  }

  private buildStandardCatModel(cat: CatConfig): void {

    const bodyW = cat.fluffy ? 1.24 : 1.0;
    const bodyH = cat.fluffy ? 0.98 : 0.84;
    const bodyD = 1.76;

    // Torso berlapis (bertekstur voxel lembut agar tidak polos)
    this.bodyPivot.add(voxelRes.makeTexturedBox(bodyW, bodyH, bodyD, cat.primaryColor, 0, 1.05, 0, 10));
    this.bodyPivot.add(voxelRes.makeTexturedBox(bodyW * 0.9, bodyH * 0.86, 0.5, cat.primaryColor, 0, 1.09, 0.74, 8));
    this.bodyPivot.add(voxelRes.makeTexturedBox(bodyW * 0.94, bodyH * 0.9, 0.48, cat.primaryColor, 0, 1.03, -0.72, 8));
    // Punggung atas halus
    this.bodyPivot.add(voxelRes.makeBox(bodyW * 0.82, 0.14, bodyD * 0.86, cat.primaryColor, 0, 1.48, -0.02));

    // Perut & dada cerah
    this.bodyPivot.add(voxelRes.makeBox(bodyW * 0.74, 0.22, bodyD * 0.82, cat.bellyColor, 0, 0.65, 0.04));
    this.bodyPivot.add(voxelRes.makeBox(bodyW * 0.7, 0.54, 0.22, cat.bellyColor, 0, 0.98, 0.9));

    // Detail corak ras kucing
    if (cat.striped) {
      for (let i = -1; i <= 1; i++) {
        this.bodyPivot.add(
          voxelRes.makeBox(bodyW + 0.06, 0.14, 0.22, cat.secondaryColor, 0, 1.44, i * 0.44)
        );
        this.bodyPivot.add(
          voxelRes.makeBox(bodyW + 0.06, 0.24, 0.16, cat.secondaryColor, 0, 1.18, i * 0.44)
        );
      }
    }
    if (cat.spotted) {
      this.bodyPivot.add(voxelRes.makeBox(0.48, 0.46, 0.58, cat.secondaryColor, 0.3, 1.18, -0.25));
      this.bodyPivot.add(voxelRes.makeBox(0.46, 0.42, 0.52, cat.accentColor, -0.32, 1.12, 0.32));
      this.bodyPivot.add(voxelRes.makeBox(0.4, 0.36, 0.42, cat.secondaryColor, -0.25, 1.3, -0.45));
    }
    if (cat.id === 'tuxedo') {
      this.bodyPivot.add(voxelRes.makeBox(0.72, 0.6, 0.18, 0xffffff, 0, 1.0, 0.92));
      this.bodyPivot.add(voxelRes.makeBox(0.18, 0.16, 0.16, cat.collarColor, 0, 1.16, 1.02));
      this.bodyPivot.add(voxelRes.makeBox(0.16, 0.22, 0.12, cat.collarColor, -0.16, 1.16, 1.02));
      this.bodyPivot.add(voxelRes.makeBox(0.16, 0.22, 0.12, cat.collarColor, 0.16, 1.16, 1.02));
    }
    if (cat.fluffy) {
      this.bodyPivot.add(voxelRes.makeBox(1.34, 0.58, 0.56, cat.bellyColor, 0, 1.18, 0.72));
      this.bodyPivot.add(voxelRes.makeBox(1.28, 0.44, 0.48, cat.accentColor, 0, 1.02, -0.68));
    }
    if (cat.id === 'sphynx') {
      this.bodyPivot.add(voxelRes.makeBox(bodyW + 0.04, 0.08, 0.14, cat.secondaryColor, 0, 1.46, 0.22));
      this.bodyPivot.add(voxelRes.makeBox(bodyW + 0.04, 0.08, 0.14, cat.secondaryColor, 0, 1.46, -0.22));
    }

    // Kalung + Lonceng Emas + Syal Balap Berkibar (Racing Scarf!)
    this.bodyPivot.add(voxelRes.makeBox(bodyW * 0.94, 0.2, 0.3, cat.collarColor, 0, 1.24, 0.8));
    this.bodyPivot.add(voxelRes.makeBox(0.22, 0.22, 0.22, 0xfacc15, 0, 1.04, 1.0, 0xca8a04));

    this.scarfSeg1 = new THREE.Group();
    this.scarfSeg1.position.set(0.18, 1.34, 0.62);
    this.scarfSeg1.add(voxelRes.makeBox(0.32, 0.1, 0.68, cat.collarColor, 0, 0, -0.34));
    this.bodyPivot.add(this.scarfSeg1);

    this.scarfSeg2 = new THREE.Group();
    this.scarfSeg2.position.set(0, 0, -0.64);
    this.scarfSeg2.add(voxelRes.makeBox(0.28, 0.09, 0.64, cat.collarColor, 0, 0, -0.32));
    this.scarfSeg2.add(voxelRes.makeBox(0.28, 0.09, 0.14, 0xfef08a, 0, 0, -0.64));
    this.scarfSeg1.add(this.scarfSeg2);

    // Head Group
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 1.64, 0.94);
    this.bodyPivot.add(this.headGroup);

    const headW = cat.fluffy ? 1.08 : 0.96;
    this.headGroup.add(voxelRes.makeTexturedBox(headW, 0.86, 0.88, cat.primaryColor, 0, 0, 0, 9));
    // Puncak kepala sedikit membulat voxel
    this.headGroup.add(voxelRes.makeBox(headW * 0.84, 0.1, 0.74, cat.primaryColor, 0, 0.45, -0.02));

    // Pipi berbulu + rona pipi imut (blush)
    this.headGroup.add(voxelRes.makeBox(0.16, 0.26, 0.36, cat.accentColor, -headW * 0.52, -0.14, 0.08));
    this.headGroup.add(voxelRes.makeBox(0.16, 0.26, 0.36, cat.accentColor, headW * 0.52, -0.14, 0.08));
    this.headGroup.add(voxelRes.makeBox(0.14, 0.09, 0.05, 0xfda4af, -0.34, -0.11, 0.44, 0xf472b6, 0.72));
    this.headGroup.add(voxelRes.makeBox(0.14, 0.09, 0.05, 0xfda4af, 0.34, -0.11, 0.44, 0xf472b6, 0.72));

    // Moncong + hidung pink + senyum imut
    this.headGroup.add(voxelRes.makeBox(0.6, 0.32, 0.26, cat.bellyColor, 0, -0.18, 0.45));
    this.headGroup.add(voxelRes.makeBox(0.18, 0.12, 0.12, 0xf472b6, 0, -0.08, 0.59));
    this.headGroup.add(voxelRes.makeBox(0.24, 0.06, 0.06, 0x334155, 0, -0.22, 0.58));

    // Kumis kucing
    for (const side of [-1, 1]) {
      this.headGroup.add(voxelRes.makeBox(0.34, 0.04, 0.04, 0xf8fafc, side * 0.45, -0.14, 0.49));
      this.headGroup.add(voxelRes.makeBox(0.3, 0.04, 0.04, 0xf8fafc, side * 0.43, -0.23, 0.49));
    }

    // Mata ekspresif + kelopak mata yang bisa berkedip!
    const eyeY = 0.08;
    const eyeZ = 0.45;
    for (const side of [-1, 1]) {
      this.headGroup.add(voxelRes.makeBox(0.23, 0.25, 0.06, 0xffffff, side * 0.24, eyeY, eyeZ));
      this.headGroup.add(voxelRes.makeBox(0.18, 0.21, 0.07, cat.eyeColor, side * 0.23, eyeY, eyeZ + 0.01));
      this.headGroup.add(voxelRes.makeBox(0.09, 0.16, 0.08, 0x0f172a, side * 0.22, eyeY, eyeZ + 0.02));
      this.headGroup.add(voxelRes.makeBox(0.06, 0.06, 0.09, 0xffffff, side * 0.26, eyeY + 0.06, eyeZ + 0.02));
      this.headGroup.add(voxelRes.makeBox(0.25, 0.07, 0.08, cat.secondaryColor, side * 0.24, eyeY + 0.18, eyeZ + 0.02));
    }

    this.eyelidL = voxelRes.makeBox(0.25, 0.26, 0.09, cat.primaryColor, -0.24, eyeY, eyeZ + 0.02);
    this.eyelidR = voxelRes.makeBox(0.25, 0.26, 0.09, cat.primaryColor, 0.24, eyeY, eyeZ + 0.02);
    this.eyelidL.visible = false;
    this.eyelidR.visible = false;
    this.headGroup.add(this.eyelidL, this.eyelidR);

    if (cat.striped) {
      this.headGroup.add(voxelRes.makeBox(0.1, 0.22, 0.1, cat.secondaryColor, 0, 0.29, 0.41));
      this.headGroup.add(voxelRes.makeBox(0.08, 0.18, 0.1, cat.secondaryColor, -0.16, 0.27, 0.41));
      this.headGroup.add(voxelRes.makeBox(0.08, 0.18, 0.1, cat.secondaryColor, 0.16, 0.27, 0.41));
    }
    if (cat.spotted) {
      this.headGroup.add(voxelRes.makeBox(0.46, 0.38, 0.48, cat.accentColor, 0.26, 0.25, 0.16));
      this.headGroup.add(voxelRes.makeBox(0.4, 0.32, 0.42, cat.secondaryColor, -0.27, 0.23, -0.1));
    }

    // Telinga artikulasi
    const earH = 0.44 * cat.earScale;
    const earW = 0.27 * Math.min(1.22, cat.earScale);
    const makeEar = (side: number, notched = false): THREE.Group => {
      const g = new THREE.Group();
      g.position.set(side * 0.31, 0.43, -0.04);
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

    // Kaki 2-segmen + bantalan cakar pink (terlihat imut saat lompat & salto!)
    const makeArticulatedLeg = (x: number, z: number): { hip: THREE.Group; paw: THREE.Group } => {
      const hip = new THREE.Group();
      hip.position.set(x, 0.74, z);
      hip.add(voxelRes.makeBox(0.31, 0.38, 0.31, cat.primaryColor, 0, -0.18, 0));

      const paw = new THREE.Group();
      paw.position.set(0, -0.35, 0);
      paw.add(voxelRes.makeBox(0.27, 0.25, 0.27, cat.primaryColor, 0, -0.12, 0));
      paw.add(voxelRes.makeBox(0.31, 0.16, 0.35, cat.bellyColor, 0, -0.28, 0.05));
      paw.add(voxelRes.makeBox(0.18, 0.05, 0.2, 0xf9a8d4, 0, -0.36, 0.05)); // Bantalan telapak pink
      hip.add(paw);

      this.bodyPivot.add(hip);
      return { hip, paw };
    };

    const fl = makeArticulatedLeg(-0.36, 0.62);
    const fr = makeArticulatedLeg(0.36, 0.62);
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

    // Ekor 3-segmen lentur
    this.tailBase = new THREE.Group();
    this.tailBase.position.set(0, 1.28, -0.9);
    this.tailBase.rotation.x = 0.52;
    this.bodyPivot.add(this.tailBase);
    this.tailBase.add(voxelRes.makeBox(0.23, 0.48, 0.23, cat.primaryColor, 0, 0.24, 0));

    this.tailMid = new THREE.Group();
    this.tailMid.position.set(0, 0.44, 0);
    this.tailMid.rotation.x = 0.28;
    this.tailBase.add(this.tailMid);
    this.tailMid.add(voxelRes.makeBox(0.21, 0.42, 0.21, cat.secondaryColor, 0, 0.2, 0));

    this.tailTip = new THREE.Group();
    this.tailTip.position.set(0, 0.38, 0);
    this.tailTip.rotation.x = 0.26;
    this.tailMid.add(this.tailTip);
    this.tailTip.add(voxelRes.makeBox(0.23, 0.36, 0.23, cat.bellyColor, 0, 0.17, 0));
  }

  private setBodyScale(x: number, y: number, z: number): void {
    this.bodyPivot.scale.set(x * this.baseScale, y * this.baseScale, z * this.baseScale);
  }

  /**
   * GUMBAL — Kucing biru berjalan 2 kaki memakai sweater krem cokelat!
   */
  private buildGumbalModel(cat: CatConfig): void {
    // Kepala bulat besar biru khas Gumball
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 1.98, 0.08);
    this.bodyPivot.add(this.headGroup);

    this.headGroup.add(voxelRes.makeTexturedBox(1.24, 0.96, 0.96, cat.primaryColor, 0, 0, 0, 8));
    this.headGroup.add(voxelRes.makeBox(1.38, 0.42, 0.78, cat.primaryColor, 0, -0.14, 0.04)); // Pipi gembul
    // Moncong putih-biru + hidung pink + senyum
    this.headGroup.add(voxelRes.makeBox(0.58, 0.34, 0.24, 0xbae6fd, 0, -0.16, 0.46));
    this.headGroup.add(voxelRes.makeBox(0.18, 0.12, 0.1, 0xf472b6, 0, -0.06, 0.59));
    this.headGroup.add(voxelRes.makeBox(0.28, 0.06, 0.06, 0x0f172a, 0, -0.22, 0.59));
    // Kumis hitam
    for (const side of [-1, 1]) {
      this.headGroup.add(voxelRes.makeBox(0.32, 0.04, 0.04, 0x0f172a, side * 0.56, -0.1, 0.48));
      this.headGroup.add(voxelRes.makeBox(0.3, 0.04, 0.04, 0x0f172a, side * 0.54, -0.2, 0.48));
    }
    // Mata bulat besar ekspresif
    for (const side of [-1, 1]) {
      this.headGroup.add(voxelRes.makeBox(0.32, 0.38, 0.08, 0xffffff, side * 0.26, 0.1, 0.48));
      this.headGroup.add(voxelRes.makeBox(0.14, 0.22, 0.09, 0x0f172a, side * 0.24, 0.08, 0.5));
      this.headGroup.add(voxelRes.makeBox(0.06, 0.06, 0.1, 0xffffff, side * 0.27, 0.15, 0.51));
    }
    this.eyelidL = voxelRes.makeBox(0.34, 0.4, 0.1, cat.primaryColor, -0.26, 0.1, 0.5);
    this.eyelidR = voxelRes.makeBox(0.34, 0.4, 0.1, cat.primaryColor, 0.26, 0.1, 0.5);
    this.eyelidL.visible = false;
    this.eyelidR.visible = false;
    this.headGroup.add(this.eyelidL, this.eyelidR);

    this.earLeft = new THREE.Group();
    this.earLeft.position.set(-0.42, 0.5, -0.02);
    this.earLeft.add(voxelRes.makeBox(0.3, 0.38, 0.22, cat.primaryColor, 0, 0.18, 0));
    this.earRight = new THREE.Group();
    this.earRight.position.set(0.42, 0.5, -0.02);
    this.earRight.add(voxelRes.makeBox(0.3, 0.38, 0.22, cat.primaryColor, 0, 0.18, 0));
    this.headGroup.add(this.earLeft, this.earRight);

    // Tubuh memakai Sweater Krem Cokelat + kerah & list cokelat tua!
    this.bodyPivot.add(voxelRes.makeBox(0.92, 0.86, 0.72, 0xd6b88d, 0, 1.05, 0));
    this.bodyPivot.add(voxelRes.makeBox(0.96, 0.16, 0.76, 0x78350f, 0, 1.44, 0)); // Kerah sweater cokelat
    this.bodyPivot.add(voxelRes.makeBox(0.96, 0.14, 0.76, 0x78350f, 0, 0.66, 0)); // List bawah sweater
    // Celana abu-abu gelap
    this.bodyPivot.add(voxelRes.makeBox(0.86, 0.24, 0.68, 0x475569, 0, 0.5, 0));

    // Lengan berlengan sweater krem + tangan biru
    const makeArm = (side: number): THREE.Group => {
      const g = new THREE.Group();
      g.position.set(side * 0.58, 1.32, 0.04);
      g.add(voxelRes.makeBox(0.24, 0.44, 0.24, 0xd6b88d, 0, -0.2, 0));
      g.add(voxelRes.makeBox(0.26, 0.1, 0.26, 0x78350f, 0, -0.4, 0)); // Manset cokelat
      g.add(voxelRes.makeBox(0.22, 0.2, 0.22, cat.primaryColor, 0, -0.54, 0));
      this.bodyPivot.add(g);
      return g;
    };
    this.legFL = makeArm(-1);
    this.legFR = makeArm(1);

    // 2 Kaki biru + cakar
    const makeLeg = (side: number): THREE.Group => {
      const g = new THREE.Group();
      g.position.set(side * 0.25, 0.42, 0.02);
      g.add(voxelRes.makeBox(0.24, 0.36, 0.24, cat.primaryColor, 0, -0.18, 0));
      g.add(voxelRes.makeBox(0.28, 0.14, 0.36, cat.primaryColor, 0, -0.36, 0.06));
      this.bodyPivot.add(g);
      return g;
    };
    this.legBL = makeLeg(-1);
    this.legBR = makeLeg(1);

    // Ekor biru panjang
    this.tailBase = new THREE.Group();
    this.tailBase.position.set(0, 0.64, -0.38);
    this.tailBase.rotation.x = 0.6;
    this.tailBase.add(voxelRes.makeBox(0.18, 0.65, 0.18, cat.primaryColor, 0, 0.32, 0));
    this.bodyPivot.add(this.tailBase);
  }

  /**
   * KITTY — Hello Kitty putih imut berpitamerah + baju overall merah!
   */
  private buildKittyModel(cat: CatConfig): void {
    // Kepala bulat lebar putih polos khas Hello Kitty
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 1.92, 0.06);
    this.bodyPivot.add(this.headGroup);

    this.headGroup.add(voxelRes.makeTexturedBox(1.34, 0.94, 0.96, 0xffffff, 0, 0, 0, 4));
    // Mata oval hitam + hidung kuning oval ikonik (tanpa mulut)
    for (const side of [-1, 1]) {
      this.headGroup.add(voxelRes.makeBox(0.14, 0.22, 0.08, 0x0f172a, side * 0.34, -0.02, 0.48));
      // 3 kumis hitam di kedua pipi
      this.headGroup.add(voxelRes.makeBox(0.32, 0.04, 0.04, 0x0f172a, side * 0.64, 0.05, 0.44));
      this.headGroup.add(voxelRes.makeBox(0.34, 0.04, 0.04, 0x0f172a, side * 0.66, -0.06, 0.44));
      this.headGroup.add(voxelRes.makeBox(0.3, 0.04, 0.04, 0x0f172a, side * 0.62, -0.17, 0.44));
    }
    this.headGroup.add(voxelRes.makeBox(0.2, 0.14, 0.1, 0xfacc15, 0, -0.12, 0.5)); // Hidung kuning
    this.eyelidL = voxelRes.makeBox(0.16, 0.24, 0.1, 0xffffff, -0.34, -0.02, 0.5);
    this.eyelidR = voxelRes.makeBox(0.16, 0.24, 0.1, 0xffffff, 0.34, -0.02, 0.5);
    this.eyelidL.visible = false;
    this.eyelidR.visible = false;
    this.headGroup.add(this.eyelidL, this.eyelidR);

    // Telinga putih + Pita Merah ikonik di telinga kanan/kiri!
    this.earLeft = new THREE.Group();
    this.earLeft.position.set(-0.46, 0.48, -0.02);
    this.earLeft.add(voxelRes.makeBox(0.32, 0.34, 0.22, 0xffffff, 0, 0.16, 0));
    this.earRight = new THREE.Group();
    this.earRight.position.set(0.46, 0.48, -0.02);
    this.earRight.add(voxelRes.makeBox(0.32, 0.34, 0.22, 0xffffff, 0, 0.16, 0));
    // Pita merah Hello Kitty!
    this.earRight.add(voxelRes.makeBox(0.26, 0.24, 0.16, 0xef4444, -0.14, 0.08, 0.14));
    this.earRight.add(voxelRes.makeBox(0.26, 0.24, 0.16, 0xef4444, 0.18, 0.08, 0.14));
    this.earRight.add(voxelRes.makeBox(0.16, 0.16, 0.2, 0xdc2626, 0.02, 0.08, 0.16));
    this.headGroup.add(this.earLeft, this.earRight);

    // Baju overall merah + kaos kuning di dalam + 2 kancing kuning
    this.bodyPivot.add(voxelRes.makeBox(0.9, 0.78, 0.72, 0xef4444, 0, 0.98, 0));
    this.bodyPivot.add(voxelRes.makeBox(0.56, 0.22, 0.74, 0xfef08a, 0, 1.3, 0));
    this.bodyPivot.add(voxelRes.makeBox(0.12, 0.12, 0.08, 0xfacc15, -0.22, 1.12, 0.38));
    this.bodyPivot.add(voxelRes.makeBox(0.12, 0.12, 0.08, 0xfacc15, 0.22, 1.12, 0.38));

    // Lengan putih mungil
    const makeArm = (side: number): THREE.Group => {
      const g = new THREE.Group();
      g.position.set(side * 0.56, 1.24, 0.04);
      g.add(voxelRes.makeBox(0.24, 0.44, 0.24, 0xfef08a, 0, -0.14, 0));
      g.add(voxelRes.makeBox(0.24, 0.24, 0.24, 0xffffff, 0, -0.4, 0));
      this.bodyPivot.add(g);
      return g;
    };
    this.legFL = makeArm(-1);
    this.legFR = makeArm(1);

    // 2 kaki putih pendek imut
    const makeLeg = (side: number): THREE.Group => {
      const g = new THREE.Group();
      g.position.set(side * 0.24, 0.56, 0.02);
      g.add(voxelRes.makeBox(0.28, 0.38, 0.3, 0xffffff, 0, -0.2, 0));
      g.add(voxelRes.makeBox(0.3, 0.16, 0.38, 0xffffff, 0, -0.42, 0.05));
      this.bodyPivot.add(g);
      return g;
    };
    this.legBL = makeLeg(-1);
    this.legBR = makeLeg(1);

    this.tailBase = new THREE.Group();
    this.tailBase.position.set(0, 0.7, -0.38);
    this.tailBase.add(voxelRes.makeBox(0.2, 0.24, 0.2, 0xffffff, 0, 0.1, -0.1));
    this.bodyPivot.add(this.tailBase);
  }

  private buildKuramaModel(cat: CatConfig): void {
    this.buildStandardCatModel(cat);

    // Surai cakra berlapis & aura oranye membara di leher dan bahu
    this.bodyPivot.add(voxelRes.makeBox(1.28, 0.34, 0.68, 0xfb923c, 0, 1.48, 0.44));
    this.bodyPivot.add(voxelRes.makeBox(1.42, 0.24, 0.48, 0xea580c, 0, 1.56, 0.35));
    // Paku-paku surai di punggung
    for (const zOff of [0.1, -0.35, -0.75]) {
      this.bodyPivot.add(voxelRes.makeBox(0.26, 0.32, 0.26, 0xf97316, 0, 1.62, zOff));
    }

    // Wajah rubah-kucing lebih tajam: bulu pipi runcing 3 lapis + garis mata gelap + mata merah menyala
    for (const side of [-1, 1]) {
      this.headGroup.add(voxelRes.makeBox(0.24, 0.26, 0.34, 0xfb923c, side * 0.58, -0.06, 0.04));
      this.headGroup.add(voxelRes.makeBox(0.2, 0.18, 0.26, 0xfdba74, side * 0.68, -0.16, 0.02));
      this.headGroup.add(voxelRes.makeBox(0.28, 0.08, 0.09, 0x431407, side * 0.32, -0.08, 0.46));
      this.headGroup.add(voxelRes.makeBox(0.28, 0.08, 0.09, 0x431407, side * 0.24, 0.25, 0.47));
      // Mata merah menyala
      this.headGroup.add(voxelRes.makeBox(0.2, 0.18, 0.08, 0xdc2626, side * 0.23, 0.08, 0.47, 0xef4444, 0.85));
      this.headGroup.add(voxelRes.makeBox(0.06, 0.16, 0.09, 0x0f172a, side * 0.23, 0.08, 0.48));
    }

    // Ujung telinga gelap runcing
    this.earLeft.add(voxelRes.makeBox(0.22, 0.24, 0.16, 0x431407, 0, 0.56, 0));
    this.earRight.add(voxelRes.makeBox(0.22, 0.24, 0.16, 0x431407, 0, 0.56, 0));

    // 9 ekor artikulasi 2-segmen yang mengembang indah (tidak kaku/bergetar)
    this.tailBase.visible = false;
    this.extraTails = [];
    for (let i = 0; i < 9; i++) {
      const idx = i - 4; // -4 .. +4
      const base = new THREE.Group();
      base.position.set(idx * 0.12, 1.24 + (4 - Math.abs(idx)) * 0.04, -0.88);
      base.rotation.z = -idx * 0.23;
      base.rotation.x = 0.62 + Math.abs(idx) * 0.05;

      // Pangkal ekor
      base.add(voxelRes.makeBox(0.22, 0.66, 0.22, 0xea580c, 0, 0.33, 0));
      base.add(voxelRes.makeBox(0.28, 0.46, 0.28, 0xf97316, 0, 0.56, 0.04));

      // Segmen ujung ekor artikulasi tersendiri agar melambai mulus!
      const tip = new THREE.Group();
      tip.position.set(0, 0.72, 0.05);
      tip.rotation.x = 0.24;
      tip.add(voxelRes.makeBox(0.24, 0.52, 0.24, 0xfb923c, 0, 0.26, 0.02));
      tip.add(voxelRes.makeBox(0.18, 0.34, 0.18, 0xfdba74, 0, 0.58, 0.06, 0xf97316, 0.4));
      tip.add(voxelRes.makeBox(0.12, 0.18, 0.12, 0x7c2d12, 0, 0.76, 0.08));

      base.add(tip);
      this.bodyPivot.add(base);
      this.extraTails.push({ base, tip });
    }
  }

  private buildOjiisanModel(cat: CatConfig): void {
    this.buildStandardCatModel(cat);

    // Dada putih berbulu berlapis sesuai foto Ojii-san
    this.bodyPivot.add(voxelRes.makeBox(0.46, 0.74, 0.26, 0xffffff, 0, 1.0, 0.92));
    this.bodyPivot.add(voxelRes.makeBox(0.36, 0.52, 0.24, 0xffffff, 0, 0.6, 0.88));
    this.bodyPivot.add(voxelRes.makeBox(0.26, 0.26, 0.18, 0xf8fafc, -0.16, 1.12, 0.95));
    this.bodyPivot.add(voxelRes.makeBox(0.26, 0.26, 0.18, 0xf8fafc, 0.16, 1.12, 0.95));

    // Tanda bintang/salib putih tajam di dahi + guratan putih pipi + alis tegas
    this.headGroup.add(voxelRes.makeBox(0.12, 0.48, 0.09, 0xffffff, 0, 0.24, 0.45));
    this.headGroup.add(voxelRes.makeBox(0.4, 0.11, 0.09, 0xffffff, 0, 0.05, 0.45));
    this.headGroup.add(voxelRes.makeBox(0.14, 0.22, 0.08, 0xffffff, -0.35, -0.04, 0.45));
    this.headGroup.add(voxelRes.makeBox(0.14, 0.22, 0.08, 0xffffff, 0.35, -0.04, 0.45));
    // Mata emas tajam + pupil vertikal
    for (const side of [-1, 1]) {
      this.headGroup.add(voxelRes.makeBox(0.21, 0.18, 0.08, 0xf59e0b, side * 0.23, 0.08, 0.47, 0xd97706, 0.35));
      this.headGroup.add(voxelRes.makeBox(0.06, 0.16, 0.09, 0x0f172a, side * 0.23, 0.08, 0.48));
    }

    // Sayap kelelawar/naga artikulasi 2-segmen (inner + outer) untuk kepakan nyata!
    const makeWing = (side: number): { inner: THREE.Group; outer: THREE.Group } => {
      const inner = new THREE.Group();
      inner.position.set(side * 0.44, 1.38, -0.04);

      // Lengan sayap dalam naik + membran dalam
      inner.add(voxelRes.makeBox(0.18, 0.92, 0.18, 0xb84339, side * 0.24, 0.44, -0.04));
      inner.add(voxelRes.makeBox(0.5, 0.88, 0.06, 0x6b221d, side * 0.26, 0.36, -0.1));

      // Sendi atas + cakar tulang gading melengkung
      inner.add(voxelRes.makeBox(0.24, 0.24, 0.24, 0xb84339, side * 0.46, 0.9, 0.02));
      inner.add(voxelRes.makeBox(0.12, 0.28, 0.15, 0xe7e5e4, side * 0.46, 1.14, 0.08));

      // Segmen sayap luar (melipat & membentang saat mengepak!)
      const outer = new THREE.Group();
      outer.position.set(side * 0.48, 0.86, 0.0);
      // Tulang jari sayap luar
      outer.add(voxelRes.makeBox(0.16, 1.12, 0.14, 0xb84339, side * 0.34, -0.46, -0.12));
      outer.add(voxelRes.makeBox(0.12, 0.96, 0.12, 0x9c332b, side * 0.16, -0.44, -0.14));
      // Membran sayap luar lebar merah marun gelap
      outer.add(voxelRes.makeBox(0.52, 1.0, 0.05, 0x6b221d, side * 0.26, -0.44, -0.15));
      outer.add(voxelRes.makeBox(0.28, 0.72, 0.05, 0x521814, side * 0.52, -0.36, -0.18));

      inner.add(outer);
      this.bodyPivot.add(inner);
      return { inner, outer };
    };

    this.wingLeft = makeWing(-1);
    this.wingRight = makeWing(1);

    // Ujung ekor putih lebat berlapis sesuai foto
    this.tailTip.add(voxelRes.makeBox(0.32, 0.48, 0.32, 0xffffff, 0, 0.2, 0));
    this.tailTip.add(voxelRes.makeBox(0.22, 0.28, 0.22, 0xf8fafc, 0, 0.48, 0.04));
  }

  private updateSpecialAttachments(t: number, speedFactor: number, airborne: boolean, steer: number): void {
    // Gerakan gelombang 9 ekor Kurama yang mengalir lembut & bergelombang (tidak sekadar bergetar!)
    if (this.extraTails.length > 0) {
      const freq = 1.95 + speedFactor * 2.1;
      for (let i = 0; i < this.extraTails.length; i++) {
        const idx = i - 4;
        const { base, tip } = this.extraTails[i];
        const phase = t * freq - i * 0.55;
        const sweepZ = Math.sin(phase) * (0.24 + speedFactor * 0.14);
        const sweepX = Math.cos(phase * 0.85) * (0.16 + speedFactor * 0.12);
        base.rotation.z = -idx * 0.24 + sweepZ - steer * 0.16;
        base.rotation.x = 0.58 + Math.abs(idx) * 0.04 + sweepX;
        // Segmen ujung melengkung mengikuti gerakan pangkal secara tertunda (wave follow-through)
        tip.rotation.z = Math.sin(phase - 0.9) * (0.34 + speedFactor * 0.18);
        tip.rotation.x = 0.24 + Math.cos(phase - 0.9) * 0.24;
      }
    }

    // Kepakan sayap artikulasi 2-segmen Ojii-san (membentang saat menghentak ke bawah, melipat saat naik)
    if (this.wingLeft && this.wingRight) {
      const flapFreq = airborne ? 6.8 : 2.3 + speedFactor * 3.2;
      const flapAmp = airborne ? 0.55 : 0.26 + speedFactor * 0.24;
      const p = t * flapFreq;
      const stroke = Math.sin(p) + 0.22 * Math.sin(p * 2);
      const baseLift = airborne ? 0.36 : 0.14 + speedFactor * 0.12;

      this.wingLeft.inner.rotation.z = baseLift + stroke * flapAmp;
      this.wingRight.inner.rotation.z = -(baseLift + stroke * flapAmp);
      this.wingLeft.inner.rotation.y = 0.24 + Math.cos(p) * 0.2;
      this.wingRight.inner.rotation.y = -(0.24 + Math.cos(p) * 0.2);

      // Sayap luar melipat & membentang dengan jeda fase alami
      const outerFold = 0.28 + Math.sin(p - 0.85) * (airborne ? 0.58 : 0.36);
      this.wingLeft.outer.rotation.z = -outerFold;
      this.wingRight.outer.rotation.z = outerFold;
      this.wingLeft.outer.rotation.y = -0.18 + Math.cos(p - 0.85) * 0.24;
      this.wingRight.outer.rotation.y = -(-0.18 + Math.cos(p - 0.85) * 0.24);
    }
  }

  private updateBlink(dt: number): void {
    this.blinkTimer -= dt;
    const blinking = this.blinkTimer <= 0.13;
    this.eyelidL.visible = blinking;
    this.eyelidR.visible = blinking;
    if (this.blinkTimer <= 0) {
      this.blinkTimer = 2.6 + Math.random() * 2.4;
    }
  }

  /**
   * Pose santai / duduk tenang untuk halaman awal (bernapas pelan, berkedip, menoleh santai).
   */
  public updateRelaxing(dt: number): void {
    this.runPhase += dt;
    this.updateBlink(dt);
    const t = this.runPhase;
    const k = Math.min(1, dt * 9);

    if (this.variant === 'rocky') {
      // Rocky bersantai seperti batu sejati: diam tenang + kedip kocak + sesekali goyang kecil
      const tinyHop = Math.sin(t * 2.2) > 0.94 ? 0.08 : 0;
      this.bodyPivot.position.y = lerp(this.bodyPivot.position.y, tinyHop, k);
      this.bodyPivot.rotation.set(0, 0, Math.sin(t * 1.1) * 0.03);
      this.bodyPivot.scale.set(1, 1, 1);
      this.scarfSeg1.rotation.y = Math.sin(t * 1.5) * 0.12;
      this.scarfSeg2.rotation.y = Math.sin(t * 1.5 - 0.7) * 0.16;
      this.shadow.position.y = 0.06;
      this.shadow.scale.set(2.3, 2.4, 1);
      this.hideOverlays();
      return;
    }

    if (this.variant === 'dora' || this.variant === 'meowth' || this.variant === 'garfield' || this.variant === 'tom' || this.variant === 'gumbal' || this.variant === 'kitty') {
      // Karakter bipedal: berdiri santai goyang ceria sambil bernapas!
      const breath = Math.sin(t * 2.4) * 0.03;
      this.bodyPivot.position.y = lerp(this.bodyPivot.position.y, breath, k);
      this.bodyPivot.rotation.set(0, 0, Math.sin(t * 1.4) * 0.06);
      this.bodyPivot.scale.set(1 + breath * 0.5, 1 - breath * 0.3, 1);
      this.headGroup.rotation.y = Math.sin(t * 0.8) * 0.28;
      this.headGroup.rotation.z = Math.sin(t * 1.4) * 0.06;
      this.legFL.rotation.x = Math.sin(t * 2.0) * 0.25 - 0.15;
      this.legFR.rotation.x = -Math.sin(t * 2.0) * 0.25 - 0.15;
      this.legBL.rotation.x = lerp(this.legBL.rotation.x, 0, k);
      this.legBR.rotation.x = lerp(this.legBR.rotation.x, 0, k);
      this.tailBase.rotation.z = Math.sin(t * 2.2) * 0.26;
      if (this.companionMouse) {
        this.companionMouse.position.x = -1.15 + Math.sin(t * 1.8) * 0.25;
        this.companionMouse.position.y = 0.24 + Math.abs(Math.sin(t * 4.5)) * 0.14;
        this.companionMouse.position.z = -0.75 + Math.cos(t * 1.8) * 0.35;
        this.companionMouse.rotation.y = Math.sin(t * 1.8) * 0.4;
      }
      this.shadow.position.y = 0.06;
      this.shadow.scale.set(2.2, 2.2, 1);
      this.hideOverlays();
      return;
    }

    if (this.variant === 'turbo') {
      // Turbo (Maneki-neko): duduk manis sambil melambaikan satu tangan pemanggil keberuntungan!
      this.bodyPivot.position.y = lerp(this.bodyPivot.position.y, -0.1, k);
      this.bodyPivot.rotation.set(0, 0, Math.sin(t * 1.6) * 0.04);
      this.bodyPivot.scale.set(1, 1, 1);
      this.legFL.rotation.x = -2.2 + Math.sin(t * 5.2) * 0.35; // Lambaian tangan Maneki-neko!
      this.legFR.rotation.x = 0.15;
      this.legBL.rotation.x = -0.8;
      this.legBR.rotation.x = -0.8;
      this.headGroup.rotation.y = Math.sin(t * 1.1) * 0.18;
      this.shadow.position.y = 0.06;
      this.shadow.scale.set(1.9, 1.9, 1);
      this.hideOverlays();
      return;
    }

    if (this.variant === 'gery') {
      // Gery: napas siput pelan & 2 tangkai mata bergoyang santai
      const squish = Math.sin(t * 2.0) * 0.05;
      this.bodyPivot.position.y = lerp(this.bodyPivot.position.y, 0, k);
      this.bodyPivot.rotation.set(0, 0, 0);
      this.bodyPivot.scale.set(1 - squish * 0.4, 1 + squish * 0.5, 1 + squish);
      this.earLeft.rotation.z = 0.1 + Math.sin(t * 1.5) * 0.08;
      this.earRight.rotation.z = -0.1 - Math.sin(t * 1.5) * 0.08;
      this.headGroup.rotation.y = Math.sin(t * 0.7) * 0.2;
      this.shadow.position.y = 0.06;
      this.shadow.scale.set(2.3, 2.8, 1);
      this.hideOverlays();
      return;
    }

    const breath = Math.sin(t * 2.1) * 0.035;
    this.bodyPivot.position.y = lerp(this.bodyPivot.position.y, -0.32 + breath, k);
    this.bodyPivot.rotation.x = lerp(this.bodyPivot.rotation.x, -0.2, k);
    this.bodyPivot.rotation.z = lerp(this.bodyPivot.rotation.z, 0, k);
    this.setBodyScale(1 + breath * 0.45, 1 - breath * 0.2, 1);

    this.legBL.rotation.x = lerp(this.legBL.rotation.x, -1.28, k);
    this.legBR.rotation.x = lerp(this.legBR.rotation.x, -1.28, k);
    this.pawBL.rotation.x = lerp(this.pawBL.rotation.x, 1.1, k);
    this.pawBR.rotation.x = lerp(this.pawBR.rotation.x, 1.1, k);

    this.legFL.rotation.x = lerp(this.legFL.rotation.x, -0.22, k);
    this.legFR.rotation.x = lerp(this.legFR.rotation.x, -0.22, k);
    this.pawFL.rotation.x = lerp(this.pawFL.rotation.x, 0.24, k);
    this.pawFR.rotation.x = lerp(this.pawFR.rotation.x, 0.24, k);

    this.headGroup.rotation.y = lerp(this.headGroup.rotation.y, Math.sin(t * 0.65) * 0.36, k);
    this.headGroup.rotation.z = lerp(this.headGroup.rotation.z, Math.sin(t * 0.45) * 0.1, k);
    this.headGroup.rotation.x = lerp(this.headGroup.rotation.x, 0.15 + Math.sin(t * 1.1) * 0.04, k);

    const earFlick = Math.sin(t * 3.8) > 0.92 ? -0.28 : 0;
    this.earLeft.rotation.x = lerp(this.earLeft.rotation.x, earFlick, dt * 14);
    this.earRight.rotation.x = lerp(this.earRight.rotation.x, Math.sin(t * 2.7) > 0.94 ? -0.24 : 0, dt * 14);
    this.earLeft.rotation.z = 0.08;
    this.earRight.rotation.z = -0.08;

    this.tailBase.rotation.z = Math.sin(t * 1.2) * 0.28;
    this.tailMid.rotation.z = Math.sin(t * 1.2 - 0.65) * 0.34;
    this.tailTip.rotation.z = Math.sin(t * 1.2 - 1.3) * 0.4;

    // Syal balap turun santai mengikuti punggung
    this.scarfSeg1.rotation.x = lerp(this.scarfSeg1.rotation.x, -0.22, k);
    this.scarfSeg1.rotation.y = Math.sin(t * 1.4) * 0.08;
    this.scarfSeg2.rotation.x = lerp(this.scarfSeg2.rotation.x, -0.18, k);
    this.scarfSeg2.rotation.y = Math.sin(t * 1.4 - 0.6) * 0.12;

    this.shadow.position.y = 0.06;
    this.shadow.scale.set(2.55, 2.95, 1);
    this.hideOverlays();
    this.updateSpecialAttachments(t, 0, false, 0);
  }

  /**
   * Animasi Showcase Unik di Halaman Pemilihan Karakter (berbeda-beda untuk setiap karakter!)
   */
  public updateShowcase(dt: number): void {
    this.runPhase += dt;
    this.updateBlink(dt);
    const t = this.runPhase;
    const k = Math.min(1, dt * 12);
    this.hideOverlays();
    this.shadow.position.y = 0.06;
    this.shadow.scale.set(2.4, 2.7, 1);

    switch (this.catId) {
      case 'oyen': {
        // Oyen: tinju cakar bayangan bersemangat & ekor tegak goyang cepat!
        this.bodyPivot.position.y = Math.abs(Math.sin(t * 4.2)) * 0.22 - 0.05;
        this.bodyPivot.rotation.set(-0.22, Math.sin(t * 2.1) * 0.16, 0);
        this.legFL.rotation.x = -1.25 + Math.sin(t * 9.5) * 0.65;
        this.legFR.rotation.x = -1.25 - Math.sin(t * 9.5) * 0.65;
        this.legBL.rotation.x = 0.25;
        this.legBR.rotation.x = 0.25;
        this.tailBase.rotation.z = Math.sin(t * 7) * 0.48;
        this.tailMid.rotation.z = Math.sin(t * 7 - 0.6) * 0.52;
        this.tailTip.rotation.z = Math.sin(t * 7 - 1.2) * 0.55;
        this.headGroup.rotation.y = Math.sin(t * 2.5) * 0.2;
        break;
      }
      case 'tuxedo': {
        // Tuxedo: membungkuk hormat ala gentleman & goyang elegan!
        const bow = Math.max(0, Math.sin(t * 2.0)) * 0.35;
        this.bodyPivot.position.y = Math.sin(t * 4.0) * 0.05;
        this.bodyPivot.rotation.set(bow, Math.sin(t * 1.4) * 0.22, 0);
        this.legFL.rotation.x = -0.35 + bow;
        this.legFR.rotation.x = 0.1;
        this.legBL.rotation.x = 0;
        this.legBR.rotation.x = 0;
        this.headGroup.rotation.x = bow * 0.4;
        this.tailBase.rotation.z = Math.sin(t * 3.0) * 0.32;
        break;
      }
      case 'sphynx': {
        // Sphynx: pemanasan lari kecil di tempat dengan kecepatan tinggi!
        const p = t * 14;
        this.bodyPivot.position.y = Math.abs(Math.sin(p)) * 0.18;
        this.bodyPivot.rotation.x = Math.cos(p) * 0.08;
        this.legFL.rotation.x = Math.sin(p) * 0.85;
        this.legFR.rotation.x = -Math.sin(p) * 0.85;
        this.legBL.rotation.x = -Math.sin(p) * 0.85;
        this.legBR.rotation.x = Math.sin(p) * 0.85;
        this.earLeft.rotation.x = Math.sin(t * 12) * 0.18;
        this.earRight.rotation.x = -Math.sin(t * 12) * 0.18;
        break;
      }
      case 'persia': {
        // Persia: peregangan anggun & mengibas ekor mewah!
        const stretch = Math.sin(t * 1.6) * 0.18;
        this.bodyPivot.position.y = 0.04;
        this.bodyPivot.rotation.set(stretch, Math.sin(t * 0.9) * 0.12, 0);
        this.legFL.rotation.x = -0.45 - Math.max(0, stretch) * 1.2;
        this.legFR.rotation.x = -0.45 - Math.max(0, stretch) * 1.2;
        this.tailBase.rotation.z = Math.sin(t * 2.4) * 0.55;
        this.tailMid.rotation.z = Math.sin(t * 2.4 - 0.7) * 0.6;
        this.headGroup.rotation.z = Math.sin(t * 1.6) * 0.14;
        break;
      }
      case 'calico': {
        // Calico: mengetuk-ngetuk cakar imut & miringkan kepala penuh rasa ingin tahu!
        this.bodyPivot.position.y = Math.abs(Math.sin(t * 3.6)) * 0.1;
        this.legFL.rotation.x = -0.7 + Math.sin(t * 7.2) * 0.45;
        this.legFR.rotation.x = -0.2;
        this.headGroup.rotation.z = Math.sin(t * 2.2) * 0.28;
        this.headGroup.rotation.y = Math.cos(t * 1.8) * 0.25;
        this.tailBase.rotation.z = Math.sin(t * 4.5) * 0.35;
        break;
      }
      case 'kampung': {
        // Kucing Kampung: kuda-kuda petarung gang siap menerkam!
        this.bodyPivot.position.y = Math.abs(Math.sin(t * 5.0)) * 0.14;
        this.bodyPivot.rotation.set(0.08, Math.sin(t * 2.5) * 0.25, 0);
        this.legFL.rotation.x = -0.9 + Math.max(0, Math.sin(t * 6.0)) * 0.7;
        this.legFR.rotation.x = -0.4;
        this.earLeft.rotation.x = -0.25;
        this.tailBase.rotation.z = Math.sin(t * 6) * 0.45;
        break;
      }
      case 'rocky': {
        // Rocky: sesekali melompat berputar 360 derajat kocak lalu diam lagi!
        const cycle = t % 2.8;
        if (cycle < 0.75) {
          const p = cycle / 0.75;
          this.bodyPivot.position.y = Math.sin(p * Math.PI) * 1.25;
          this.bodyPivot.rotation.set(0, p * Math.PI * 2, Math.sin(p * Math.PI) * 0.2);
        } else {
          this.bodyPivot.position.y = lerp(this.bodyPivot.position.y, 0, k);
          this.bodyPivot.rotation.set(0, 0, Math.sin(t * 2.2) * 0.05);
        }
        this.scarfSeg1.rotation.y = Math.sin(t * 5) * 0.3;
        this.scarfSeg2.rotation.y = Math.sin(t * 5 - 0.8) * 0.4;
        break;
      }
      case 'dora': {
        // Dora: menari gembira mengayun 2 lengan ke atas & menggoyangkan pinggul!
        this.bodyPivot.position.y = Math.abs(Math.sin(t * 4.8)) * 0.24;
        this.bodyPivot.rotation.set(0, Math.sin(t * 2.4) * 0.22, Math.sin(t * 4.8) * 0.12);
        this.legFL.rotation.x = -1.6 + Math.sin(t * 6.5) * 0.65;
        this.legFR.rotation.x = -1.6 - Math.sin(t * 6.5) * 0.65;
        this.legBL.rotation.x = Math.sin(t * 4.8) * 0.35;
        this.legBR.rotation.x = -Math.sin(t * 4.8) * 0.35;
        this.headGroup.rotation.z = Math.sin(t * 4.8) * 0.12;
        break;
      }
      case 'gery': {
        // Gery: menggeliat memanjang ke atas sambil melihat sekeliling dengan tangkai mata!
        const stretch = Math.sin(t * 2.8) * 0.16;
        this.bodyPivot.position.y = 0;
        this.bodyPivot.scale.set(1 - stretch * 0.4, 1 + stretch * 0.8, 1 + stretch * 0.6);
        this.headGroup.rotation.y = Math.sin(t * 1.8) * 0.35;
        this.earLeft.rotation.z = 0.15 + Math.sin(t * 3.6) * 0.22;
        this.earRight.rotation.z = -0.15 - Math.cos(t * 3.6) * 0.22;
        break;
      }
      case 'meowth': {
        // Meowth: jalan gaya di tempat + memamerkan koin emas di dahi!
        const p = t * 6.5;
        this.bodyPivot.position.y = Math.abs(Math.sin(p)) * 0.16;
        this.bodyPivot.rotation.set(0.05, Math.sin(t * 1.6) * 0.32, Math.sin(p) * 0.08);
        this.legBL.rotation.x = Math.sin(p) * 0.55;
        this.legBR.rotation.x = -Math.sin(p) * 0.55;
        this.legFL.rotation.x = -Math.sin(p) * 0.65 - 0.35;
        this.legFR.rotation.x = Math.sin(p) * 0.65 - 0.35;
        this.headGroup.rotation.x = Math.sin(t * 2.8) * 0.15;
        this.tailBase.rotation.z = Math.sin(t * 5) * 0.4;
        break;
      }
      case 'garfield': {
        // Garfield: menguap malas sambil menepuk-nepuk perut buncitnya!
        const breath = Math.sin(t * 2.2) * 0.08;
        this.bodyPivot.position.y = breath * 0.4;
        this.bodyPivot.rotation.set(-0.08, Math.sin(t * 1.2) * 0.16, Math.sin(t * 2.2) * 0.06);
        this.bodyPivot.scale.set(1 + breath * 0.6, 1 - breath * 0.4, 1 + breath * 0.5);
        this.legFL.rotation.x = -0.95 + Math.sin(t * 5.2) * 0.3;
        this.legFR.rotation.x = -0.95 - Math.sin(t * 5.2) * 0.3;
        this.headGroup.rotation.z = Math.sin(t * 1.5) * 0.14;
        this.tailBase.rotation.z = Math.sin(t * 2.6) * 0.25;
        break;
      }
      case 'turbo': {
        // Turbo: handstand bertumpu 2 tangan + kaki melayang + getar kecepatan turbo!
        const handstand = Math.sin(t * 3.0) > 0.0;
        if (handstand) {
          this.bodyPivot.position.y = 0.72 + Math.abs(Math.sin(t * 14)) * 0.12;
          this.bodyPivot.rotation.set(1.25, 0, Math.sin(t * 14) * 0.08);
          this.legFL.rotation.x = -1.2 + Math.sin(t * 16) * 0.45;
          this.legFR.rotation.x = -1.2 - Math.sin(t * 16) * 0.45;
          this.legBL.rotation.x = 0.45 + Math.sin(t * 10) * 0.25;
          this.legBR.rotation.x = 0.45 - Math.sin(t * 10) * 0.25;
          this.headGroup.rotation.x = -0.8;
        } else {
          this.bodyPivot.position.y = Math.abs(Math.sin(t * 8)) * 0.15;
          this.bodyPivot.rotation.set(0, Math.sin(t * 4) * 0.2, 0);
          this.legFL.rotation.x = -2.2 + Math.sin(t * 10) * 0.4;
          this.legFR.rotation.x = 0.1;
          this.headGroup.rotation.x = 0;
        }
        break;
      }
      case 'tom': {
        // Tom: mengendap-endap mengawasi Jerry yang berlari mengitarinya!
        this.bodyPivot.position.y = Math.abs(Math.sin(t * 5.0)) * 0.12;
        this.bodyPivot.rotation.set(0.18, Math.sin(t * 1.8) * 0.4, 0);
        this.legBL.rotation.x = Math.sin(t * 5.0) * 0.45;
        this.legBR.rotation.x = -Math.sin(t * 5.0) * 0.45;
        this.legFL.rotation.x = -0.85 + Math.sin(t * 5.0) * 0.35;
        this.legFR.rotation.x = -0.85 - Math.sin(t * 5.0) * 0.35;
        this.headGroup.rotation.x = 0.22;
        this.headGroup.rotation.y = Math.sin(t * 2.4) * 0.38;
        if (this.companionMouse) {
          const orbit = t * 3.2;
          this.companionMouse.position.x = Math.cos(orbit) * 1.55;
          this.companionMouse.position.z = Math.sin(orbit) * 1.55;
          this.companionMouse.position.y = 0.24 + Math.abs(Math.sin(t * 11)) * 0.22;
          this.companionMouse.rotation.y = -orbit;
        }
        break;
      }
      case 'kurama': {
        // Kurama: kuda-kuda buas dengan 9 ekor cakra mengembang bergelombang!
        const pulse = Math.sin(t * 4.2) * 0.06;
        this.bodyPivot.position.y = Math.abs(Math.sin(t * 3.5)) * 0.14;
        this.bodyPivot.rotation.set(0.08 + pulse, Math.sin(t * 1.5) * 0.22, 0);
        this.legFL.rotation.x = -0.55 + Math.sin(t * 3.5) * 0.2;
        this.legFR.rotation.x = -0.35 - Math.sin(t * 3.5) * 0.2;
        this.headGroup.rotation.x = -0.1 + pulse;
        this.headGroup.rotation.y = Math.sin(t * 2.0) * 0.28;
        this.updateSpecialAttachments(t, 0.85, false, 0);
        break;
      }
      case 'ojiisan': {
        // Ojii-san: duduk gagah sambil mengepakkan sayap kelelawar dan mengibas ekor putih!
        const hover = Math.abs(Math.sin(t * 3.2)) * 0.22;
        this.bodyPivot.position.y = hover;
        this.bodyPivot.rotation.set(-0.08, Math.sin(t * 1.4) * 0.18, 0);
        this.headGroup.rotation.y = Math.sin(t * 1.8) * 0.26;
        this.headGroup.rotation.x = 0.06;
        this.tailBase.rotation.z = Math.sin(t * 4.5) * 0.45;
        this.tailMid.rotation.z = Math.sin(t * 4.5 - 0.6) * 0.5;
        this.tailTip.rotation.z = Math.sin(t * 4.5 - 1.2) * 0.55;
        this.updateSpecialAttachments(t, 0.65, true, 0);
        break;
      }
      case 'sadaharu': {
        // Sadaharu: raksasa putih ramah mengangguk-angguk & mengibas ekor besar!
        this.setBodyScale(1, 1, 1);
        this.bodyPivot.position.y = Math.abs(Math.sin(t * 2.8)) * 0.16;
        this.bodyPivot.rotation.set(0.05, Math.sin(t * 1.1) * 0.14, 0);
        this.headGroup.rotation.x = Math.sin(t * 2.2) * 0.14;
        this.headGroup.rotation.y = Math.sin(t * 1.3) * 0.24;
        this.tailBase.rotation.z = Math.sin(t * 3.8) * 0.42;
        this.tailMid.rotation.z = Math.sin(t * 3.8 - 0.6) * 0.45;
        this.shadow.scale.set(2.4 * this.baseScale, 2.7 * this.baseScale, 1);
        break;
      }
      case 'gumbal': {
        // Gumbal: joget ceria mengayunkan lengan sweater & melompat kecil!
        this.bodyPivot.position.y = Math.abs(Math.sin(t * 5.6)) * 0.22;
        this.bodyPivot.rotation.set(0, Math.sin(t * 2.6) * 0.24, Math.sin(t * 5.6) * 0.1);
        this.legFL.rotation.x = -1.1 + Math.sin(t * 6.5) * 0.55;
        this.legFR.rotation.x = -1.1 - Math.sin(t * 6.5) * 0.55;
        this.legBL.rotation.x = Math.sin(t * 5.6) * 0.35;
        this.legBR.rotation.x = -Math.sin(t * 5.6) * 0.35;
        this.headGroup.rotation.z = Math.sin(t * 5.6) * 0.14;
        this.tailBase.rotation.z = Math.sin(t * 6.2) * 0.4;
        break;
      }
      case 'kitty': {
        // Kitty: melambai manis ke kiri & kanan sambil memiringkan kepala imut!
        this.bodyPivot.position.y = Math.abs(Math.sin(t * 4.2)) * 0.15;
        this.bodyPivot.rotation.set(0, Math.sin(t * 1.6) * 0.16, Math.sin(t * 4.2) * 0.08);
        this.legFL.rotation.x = -2.1 + Math.sin(t * 7.5) * 0.35;
        this.legFR.rotation.x = -0.25;
        this.legBL.rotation.x = Math.sin(t * 4.2) * 0.25;
        this.legBR.rotation.x = -Math.sin(t * 4.2) * 0.25;
        this.headGroup.rotation.z = Math.sin(t * 2.4) * 0.2;
        break;
      }
    }
  }
  private hideOverlays(): void {
    this.shieldBox.visible = false;
    this.catnipAura.visible = false;
    this.stunRing.visible = false;
    this.clawArc.visible = false;
    this.laserDot.visible = false;
    this.zoomiesFlames.visible = false;
  }

  /**
   * Animasi Kemenangan meriah di atas Podium 3D!
   * Juara 1 melompat penuh semangat + melambai, Juara 2 & 3 ikut bersorak ceria.
   */
  public updateVictory(dt: number, rank: number): void {
    this.runPhase += dt;
    this.updateBlink(dt);
    const t = this.runPhase;
    const k = Math.min(1, dt * 12);
    const energy = rank === 1 ? 1.15 : 0.78;
    const hopFreq = rank === 1 ? 6.2 : 4.4;
    const hopHeight = Math.abs(Math.sin(t * hopFreq)) * (rank === 1 ? 0.92 : 0.52);

    this.hideOverlays();
    this.shadow.position.y = -hopHeight + 0.06;
    const sc = Math.max(0.55, 1 - hopHeight * 0.25);
    this.shadow.scale.set(2.3 * sc, 2.6 * sc, 1);

    if (this.variant === 'rocky') {
      this.bodyPivot.position.y = hopHeight;
      this.bodyPivot.rotation.set(Math.sin(t * hopFreq) * 0.14 * energy, Math.sin(t * 2.2) * 0.25, Math.sin(t * hopFreq * 0.5) * 0.18);
      const stretch = 1 + (hopHeight > 0.3 ? 0.12 : -0.06);
      this.bodyPivot.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
      this.scarfSeg1.rotation.y = Math.sin(t * 8) * 0.42;
      this.scarfSeg2.rotation.y = Math.sin(t * 8 - 0.8) * 0.55;
      return;
    }

    if (this.variant === 'dora' || this.variant === 'meowth' || this.variant === 'garfield' || this.variant === 'tom' || this.variant === 'turbo' || this.variant === 'gumbal' || this.variant === 'kitty') {
      this.bodyPivot.position.y = hopHeight;
      this.bodyPivot.rotation.set(-0.08, Math.sin(t * 2.6) * 0.28, Math.sin(t * hopFreq * 0.5) * 0.1);
      this.bodyPivot.scale.set(1, 1, 1);
      this.legFL.rotation.x = -2.45 + Math.sin(t * 10) * 0.32;
      this.legFR.rotation.x = -2.45 - Math.sin(t * 10) * 0.32;
      this.legBL.rotation.x = Math.sin(t * hopFreq) * 0.35;
      this.legBR.rotation.x = -Math.sin(t * hopFreq) * 0.35;
      this.headGroup.rotation.y = Math.sin(t * 2.4) * 0.24;
      this.headGroup.rotation.z = Math.sin(t * 4.5) * 0.12;
      this.tailBase.rotation.z = Math.sin(t * 10) * 0.48;
      if (this.companionMouse) {
        this.companionMouse.position.x = -1.25 + Math.sin(t * 5) * 0.35;
        this.companionMouse.position.y = 0.24 + Math.abs(Math.sin(t * 8)) * 0.45;
        this.companionMouse.position.z = 0.35;
      }
      return;
    }

    if (this.variant === 'gery') {
      this.bodyPivot.position.y = hopHeight;
      this.bodyPivot.rotation.set(Math.sin(t * hopFreq) * 0.12, Math.sin(t * 2.2) * 0.22, 0);
      this.earLeft.rotation.z = 0.15 + Math.sin(t * 8) * 0.22;
      this.earRight.rotation.z = -0.15 - Math.sin(t * 8) * 0.22;
      return;
    }

    // Standard cat victory dance: melompat gembira, cakar depan melambai, ekor bergoyang kencang!
    this.bodyPivot.position.y = hopHeight + (rank === 1 ? 0.28 : 0.16);
    this.bodyPivot.rotation.set(rank === 1 ? -0.45 : -0.25, Math.sin(t * 2.0) * 0.18, Math.sin(t * 5.0) * 0.08);
    this.setBodyScale(1, 1, 1);

    this.legFL.rotation.x = -1.35 + Math.sin(t * 11) * 0.55 * energy;
    this.legFR.rotation.x = -1.35 - Math.sin(t * 11) * 0.55 * energy;
    this.pawFL.rotation.x = 0.35;
    this.pawFR.rotation.x = 0.35;

    this.legBL.rotation.x = lerp(this.legBL.rotation.x, 0.35, k);
    this.legBR.rotation.x = lerp(this.legBR.rotation.x, 0.35, k);
    this.pawBL.rotation.x = -0.15;
    this.pawBR.rotation.x = -0.15;

    this.headGroup.rotation.x = 0.2;
    this.headGroup.rotation.y = Math.sin(t * 2.8) * 0.24;
    this.headGroup.rotation.z = Math.sin(t * 5.5) * 0.12;
    this.earLeft.rotation.x = 0.08 + Math.sin(t * 9) * 0.12;
    this.earRight.rotation.x = 0.08 - Math.sin(t * 9) * 0.12;
    this.earLeft.rotation.z = 0.05;
    this.earRight.rotation.z = -0.05;

    this.tailBase.rotation.z = Math.sin(t * 9.5) * 0.55;
    this.tailMid.rotation.z = Math.sin(t * 9.5 - 0.6) * 0.55;
    this.tailTip.rotation.z = Math.sin(t * 9.5 - 1.2) * 0.55;

    this.scarfSeg1.rotation.y = Math.sin(t * 7.5) * 0.35;
    this.scarfSeg2.rotation.y = Math.sin(t * 7.5 - 0.8) * 0.48;
    this.updateSpecialAttachments(t, 0.8, hopHeight > 0.25, 0);
  }

  /**
   * Animasi Kekalahan lucu: kepala tertunduk lesu, telinga terkulai, napas berat, dan bintang pusing!
   */
  public updateDefeat(dt: number): void {
    this.runPhase += dt;
    const t = this.runPhase;
    const k = Math.min(1, dt * 8);

    this.hideOverlays();
    this.stunRing.visible = true;
    this.stunRing.rotation.y += dt * 3.2;

    this.eyelidL.visible = true;
    this.eyelidR.visible = true;

    const sigh = Math.sin(t * 1.9) * 0.05;
    this.shadow.position.y = 0.06;
    this.shadow.scale.set(2.5, 2.8, 1);

    if (this.variant === 'rocky') {
      // Rocky miring ke samping pasrah dengan bintang pusing
      this.bodyPivot.position.y = lerp(this.bodyPivot.position.y, -0.06, k);
      this.bodyPivot.rotation.set(0.18, 0, 0.28 + Math.sin(t * 1.4) * 0.05);
      this.bodyPivot.scale.set(1.06, 0.9, 1.04);
      this.scarfSeg1.rotation.x = -0.35;
      this.scarfSeg1.rotation.y = Math.sin(t * 1.2) * 0.06;
      return;
    }

    if (this.variant === 'dora' || this.variant === 'meowth' || this.variant === 'garfield' || this.variant === 'tom' || this.variant === 'turbo' || this.variant === 'gumbal' || this.variant === 'kitty') {
      this.bodyPivot.position.y = lerp(this.bodyPivot.position.y, -0.18 + sigh, k);
      this.bodyPivot.rotation.set(0.22, 0, Math.sin(t * 1.6) * 0.07);
      this.bodyPivot.scale.set(1.04, 0.92, 1.04);
      this.headGroup.rotation.x = 0.36 + sigh * 0.8;
      this.headGroup.rotation.y = Math.sin(t * 1.3) * 0.2;
      this.legFL.rotation.x = 0.25;
      this.legFR.rotation.x = 0.25;
      this.legBL.rotation.x = 0;
      this.legBR.rotation.x = 0;
      return;
    }

    if (this.variant === 'gery') {
      this.bodyPivot.position.y = lerp(this.bodyPivot.position.y, -0.05, k);
      this.bodyPivot.rotation.set(0.08, 0, 0);
      this.bodyPivot.scale.set(1.08, 0.85, 1.06);
      this.earLeft.rotation.x = 0.65;
      this.earRight.rotation.x = 0.65;
      this.earLeft.rotation.z = 0.45;
      this.earRight.rotation.z = -0.45;
      return;
    }

    // Standard cat slumped defeat pose
    this.bodyPivot.position.y = lerp(this.bodyPivot.position.y, -0.38 + sigh, k);
    this.bodyPivot.rotation.set(0.12, 0, Math.sin(t * 1.5) * 0.04);
    this.setBodyScale(1.05, 0.92, 1.02);

    this.legFL.rotation.x = -0.5;
    this.legFR.rotation.x = -0.5;
    this.pawFL.rotation.x = 0.55;
    this.pawFR.rotation.x = 0.55;
    this.legBL.rotation.x = -1.2;
    this.legBR.rotation.x = -1.2;
    this.pawBL.rotation.x = 1.0;
    this.pawBR.rotation.x = 1.0;

    this.headGroup.rotation.x = 0.42 + sigh;
    this.headGroup.rotation.y = Math.sin(t * 1.2) * 0.22;
    this.headGroup.rotation.z = Math.sin(t * 0.9) * 0.08;
    this.earLeft.rotation.x = -0.55;
    this.earRight.rotation.x = -0.55;
    this.earLeft.rotation.z = 0.55;
    this.earRight.rotation.z = -0.55;

    this.tailBase.rotation.z = Math.sin(t * 0.8) * 0.08;
    this.tailMid.rotation.z = 0;
    this.tailTip.rotation.z = 0;
    this.scarfSeg1.rotation.x = -0.3;
    this.scarfSeg2.rotation.x = -0.25;
    this.updateSpecialAttachments(t, 0, false, 0);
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
    this.updateBlink(dt);
    if (this.wasAirborne && !airborne) {
      this.squashTimer = 0.24;
    }
    this.wasAirborne = airborne;

    const absSpeed = Math.abs(speed);
    const speedFactor = Math.min(1.65, absSpeed / 34);
    this.runPhase += dt * (5.2 + speedFactor * 16.0);
    const smoothK = Math.min(1, dt * 15);

    if (dashRollAngle > 0.001) {
      // Berguling cepat & mulus (berlaku untuk semua karakter termasuk Rocky & Dora!)
      const rollProgress = Math.min(1, dashRollAngle / (Math.PI * 2));
      const easedAngle = (0.5 - 0.5 * Math.cos(rollProgress * Math.PI)) * Math.PI * 2;
      if (this.variant === 'cat') {
        this.legFL.rotation.x = lerp(this.legFL.rotation.x, -1.1, smoothK);
        this.legFR.rotation.x = lerp(this.legFR.rotation.x, -1.1, smoothK);
        this.legBL.rotation.x = lerp(this.legBL.rotation.x, 1.1, smoothK);
        this.legBR.rotation.x = lerp(this.legBR.rotation.x, 1.1, smoothK);
        this.pawFL.rotation.x = 0.9;
        this.pawFR.rotation.x = 0.9;
        this.pawBL.rotation.x = -0.8;
        this.pawBR.rotation.x = -0.8;
      }
      this.bodyPivot.position.y = Math.sin(rollProgress * Math.PI) * 0.75;
      this.bodyPivot.rotation.x = easedAngle;
    } else if (this.variant === 'rocky') {
      // Animasi ROCKY: meluncur cepat sambil memantul kecil & miring kocak saat belok!
      if (airborne) {
        this.bodyPivot.position.y = lerp(this.bodyPivot.position.y, 0, smoothK);
        this.bodyPivot.rotation.x = stuntSpin !== 0 ? stuntSpin : lerp(this.bodyPivot.rotation.x, -0.22, smoothK);
      } else if (absSpeed > 1.2) {
        this.bodyPivot.position.y = lerp(this.bodyPivot.position.y, Math.abs(Math.sin(this.runPhase * 0.75)) * 0.22 * speedFactor, smoothK);
        this.bodyPivot.rotation.x = lerp(this.bodyPivot.rotation.x, Math.sin(this.runPhase * 0.75) * 0.14 * speedFactor, smoothK);
      } else {
        this.bodyPivot.position.y = lerp(this.bodyPivot.position.y, 0, smoothK);
        this.bodyPivot.rotation.x = lerp(this.bodyPivot.rotation.x, 0, smoothK);
      }
    } else if (this.variant === 'gery') {
      // Animasi GERY: meluncur dengan gerakan memanjang-memendek (snail inching) & tangkai mata condong ke depan!
      if (airborne) {
        this.bodyPivot.position.y = lerp(this.bodyPivot.position.y, 0, smoothK);
        this.bodyPivot.rotation.x = stuntSpin !== 0 ? stuntSpin : lerp(this.bodyPivot.rotation.x, -0.22, smoothK);
        this.earLeft.rotation.x = lerp(this.earLeft.rotation.x, -0.4, smoothK);
        this.earRight.rotation.x = lerp(this.earRight.rotation.x, -0.4, smoothK);
      } else if (absSpeed > 1.2) {
        const pulse = Math.sin(this.runPhase * 0.85) * 0.14 * Math.min(1, speedFactor);
        this.bodyPivot.position.y = lerp(this.bodyPivot.position.y, 0, smoothK);
        this.bodyPivot.rotation.x = lerp(this.bodyPivot.rotation.x, 0, smoothK);
        this.bodyPivot.scale.set(1 - pulse * 0.45, 1 - pulse * 0.35, 1 + pulse * 1.15);
        this.earLeft.rotation.x = lerp(this.earLeft.rotation.x, -0.28 * speedFactor, smoothK);
        this.earRight.rotation.x = lerp(this.earRight.rotation.x, -0.28 * speedFactor, smoothK);
        this.earLeft.rotation.z = 0.12 - steer * 0.22;
        this.earRight.rotation.z = -0.12 - steer * 0.22;
      } else {
        this.bodyPivot.position.y = lerp(this.bodyPivot.position.y, 0, smoothK);
        this.bodyPivot.rotation.x = lerp(this.bodyPivot.rotation.x, 0, smoothK);
        this.earLeft.rotation.x = lerp(this.earLeft.rotation.x, 0, smoothK);
        this.earRight.rotation.x = lerp(this.earRight.rotation.x, 0, smoothK);
      }
    } else if (this.variant === 'turbo') {
      // Animasi TURBO (Maneki-neko): berlari cepat dengan 2 TANGAN (handstand sprint!)
      if (airborne) {
        this.bodyPivot.position.y = lerp(this.bodyPivot.position.y, 0, smoothK);
        this.bodyPivot.rotation.x = stuntSpin !== 0 ? stuntSpin : lerp(this.bodyPivot.rotation.x, 0.3, smoothK);
        this.legFL.rotation.x = -1.8;
        this.legFR.rotation.x = -1.8;
      } else if (absSpeed > 1.2) {
        const handStride = Math.sin(this.runPhase * 1.35) * 1.05 * Math.min(1, speedFactor + 0.25);
        // Badan condong ke depan bertumpu pada kedua tangan!
        this.bodyPivot.position.y = lerp(this.bodyPivot.position.y, 0.68 + Math.abs(Math.cos(this.runPhase * 1.35)) * 0.22 * speedFactor, smoothK);
        this.bodyPivot.rotation.x = lerp(this.bodyPivot.rotation.x, 1.28, smoothK);
        this.legFL.rotation.x = lerp(this.legFL.rotation.x, -1.25 + handStride, smoothK);
        this.legFR.rotation.x = lerp(this.legFR.rotation.x, -1.25 - handStride, smoothK);
        // Kedua kaki belakang terangkat tinggi di udara!
        this.legBL.rotation.x = lerp(this.legBL.rotation.x, 0.45 + Math.sin(this.runPhase) * 0.25, smoothK);
        this.legBR.rotation.x = lerp(this.legBR.rotation.x, 0.45 - Math.sin(this.runPhase) * 0.25, smoothK);
        this.headGroup.rotation.x = lerp(this.headGroup.rotation.x, -0.85, smoothK);
      } else {
        this.bodyPivot.position.y = lerp(this.bodyPivot.position.y, 0, smoothK);
        this.bodyPivot.rotation.x = lerp(this.bodyPivot.rotation.x, 0, smoothK);
        this.legFL.rotation.x = -2.2 + Math.sin(this.runPhase * 0.8) * 0.3;
        this.legFR.rotation.x = 0.1;
        this.legBL.rotation.x = 0;
        this.legBR.rotation.x = 0;
      }
    } else if (this.variant === 'dora' || this.variant === 'meowth' || this.variant === 'garfield' || this.variant === 'tom' || this.variant === 'gumbal' || this.variant === 'kitty') {
      // Animasi Bipedal 2 KAKI (untuk Dora, Meowth, Garfield, dan Tom!)
      if (airborne) {
        this.legFL.rotation.x = lerp(this.legFL.rotation.x, -2.1, smoothK); // Tangan terangkat ceria saat lompat!
        this.legFR.rotation.x = lerp(this.legFR.rotation.x, -2.1, smoothK);
        this.legBL.rotation.x = lerp(this.legBL.rotation.x, 0.55, smoothK);
        this.legBR.rotation.x = lerp(this.legBR.rotation.x, -0.35, smoothK);
        this.bodyPivot.position.y = lerp(this.bodyPivot.position.y, 0, smoothK);
        this.bodyPivot.rotation.x = stuntSpin !== 0 ? stuntSpin : lerp(this.bodyPivot.rotation.x, -0.16, smoothK);
      } else if (absSpeed > 1.2) {
        const stride = Math.sin(this.runPhase) * 0.95 * Math.min(1, speedFactor + 0.2);
        // 2 Kaki bipedal bergantian kiri-kanan
        this.legBL.rotation.x = lerp(this.legBL.rotation.x, stride, smoothK);
        this.legBR.rotation.x = lerp(this.legBR.rotation.x, -stride, smoothK);
        // 2 Lengan berlawanan arah dengan kaki
        this.legFL.rotation.x = lerp(this.legFL.rotation.x, -stride * 1.15, smoothK);
        this.legFR.rotation.x = lerp(this.legFR.rotation.x, stride * 1.15, smoothK);
        // Pantulan tubuh & goyangan lari
        this.bodyPivot.position.y = lerp(this.bodyPivot.position.y, Math.abs(Math.cos(this.runPhase)) * 0.22 * speedFactor, smoothK);
        this.bodyPivot.rotation.x = lerp(this.bodyPivot.rotation.x, 0.16 * speedFactor, smoothK);
      } else {
        this.legBL.rotation.x = lerp(this.legBL.rotation.x, 0, smoothK);
        this.legBR.rotation.x = lerp(this.legBR.rotation.x, 0, smoothK);
        this.legFL.rotation.x = lerp(this.legFL.rotation.x, 0, smoothK);
        this.legFR.rotation.x = lerp(this.legFR.rotation.x, 0, smoothK);
        this.bodyPivot.position.y = lerp(this.bodyPivot.position.y, Math.sin(this.runPhase * 0.5) * 0.03, smoothK);
        this.bodyPivot.rotation.x = lerp(this.bodyPivot.rotation.x, 0, smoothK);
      }
      // Animasi tikus kecil cokelat (Jerry) berlari mengikuti di samping/belakang Tom!
      if (this.companionMouse) {
        if (absSpeed > 1.2) {
          this.companionMouse.position.x = -1.2 + Math.sin(this.runPhase * 0.4) * 0.28;
          this.companionMouse.position.y = 0.22 + Math.abs(Math.sin(this.runPhase * 1.6)) * 0.24;
          this.companionMouse.position.z = -1.05 + Math.cos(this.runPhase * 0.5) * 0.18;
          this.companionMouse.rotation.y = Math.sin(this.runPhase * 0.4) * 0.18;
        } else {
          this.companionMouse.position.x = -1.15;
          this.companionMouse.position.y = 0.22 + Math.abs(Math.sin(this.runPhase * 0.9)) * 0.06;
          this.companionMouse.position.z = -0.95;
          this.companionMouse.rotation.y = 0.1;
        }
      }
    } else if (airborne) {
      // Lompatan bergaya & lentur di udara
      this.legFL.rotation.x = lerp(this.legFL.rotation.x, -1.02, smoothK);
      this.legFR.rotation.x = lerp(this.legFR.rotation.x, -0.84, smoothK);
      this.legBL.rotation.x = lerp(this.legBL.rotation.x, 1.04, smoothK);
      this.legBR.rotation.x = lerp(this.legBR.rotation.x, 0.86, smoothK);
      this.pawFL.rotation.x = lerp(this.pawFL.rotation.x, 0.45, smoothK);
      this.pawFR.rotation.x = lerp(this.pawFR.rotation.x, 0.45, smoothK);
      this.pawBL.rotation.x = lerp(this.pawBL.rotation.x, -0.45, smoothK);
      this.pawBR.rotation.x = lerp(this.pawBR.rotation.x, -0.45, smoothK);
      this.bodyPivot.position.y = lerp(this.bodyPivot.position.y, 0, smoothK);
      this.bodyPivot.rotation.x = stuntSpin !== 0 ? stuntSpin : lerp(this.bodyPivot.rotation.x, -0.24, smoothK);
    } else if (absSpeed > 1.2) {
      // Lari kucing asli 4-beat bergantian mulus (BL -> BR -> FL -> FR) + tekukan lutut
      const amp = 1.08 * Math.min(1, speedFactor + 0.2);
      const pBL = this.runPhase;
      const pBR = this.runPhase + Math.PI * 0.58;
      const pFL = this.runPhase + Math.PI * 1.08;
      const pFR = this.runPhase + Math.PI * 1.64;

      this.legBL.rotation.x = lerp(this.legBL.rotation.x, Math.sin(pBL) * amp, smoothK);
      this.legBR.rotation.x = lerp(this.legBR.rotation.x, Math.sin(pBR) * amp, smoothK);
      this.legFL.rotation.x = lerp(this.legFL.rotation.x, Math.sin(pFL) * amp, smoothK);
      this.legFR.rotation.x = lerp(this.legFR.rotation.x, Math.sin(pFR) * amp, smoothK);

      this.pawFL.rotation.x = lerp(this.pawFL.rotation.x, Math.max(0, Math.cos(pFL)) * 0.85 * speedFactor, smoothK);
      this.pawFR.rotation.x = lerp(this.pawFR.rotation.x, Math.max(0, Math.cos(pFR)) * 0.85 * speedFactor, smoothK);
      this.pawBL.rotation.x = lerp(this.pawBL.rotation.x, -Math.max(0, -Math.cos(pBL)) * 0.72 * speedFactor, smoothK);
      this.pawBR.rotation.x = lerp(this.pawBR.rotation.x, -Math.max(0, -Math.cos(pBR)) * 0.72 * speedFactor, smoothK);

      this.bodyPivot.position.y = lerp(this.bodyPivot.position.y, Math.abs(Math.sin(this.runPhase)) * 0.24 * speedFactor, smoothK);
      this.bodyPivot.rotation.x = lerp(this.bodyPivot.rotation.x, Math.cos(this.runPhase) * 0.11 * speedFactor, smoothK);
    } else {
      // Idle berdiri tenang sebelum start
      const breath = Math.sin(this.runPhase * 0.45) * 0.04;
      this.legFL.rotation.x = lerp(this.legFL.rotation.x, 0, smoothK);
      this.legFR.rotation.x = lerp(this.legFR.rotation.x, 0, smoothK);
      this.legBL.rotation.x = lerp(this.legBL.rotation.x, 0, smoothK);
      this.legBR.rotation.x = lerp(this.legBR.rotation.x, 0, smoothK);
      this.pawFL.rotation.x = lerp(this.pawFL.rotation.x, 0, smoothK);
      this.pawFR.rotation.x = lerp(this.pawFR.rotation.x, 0, smoothK);
      this.pawBL.rotation.x = lerp(this.pawBL.rotation.x, 0, smoothK);
      this.pawBR.rotation.x = lerp(this.pawBR.rotation.x, 0, smoothK);
      this.bodyPivot.position.y = lerp(this.bodyPivot.position.y, breath, smoothK);
      this.bodyPivot.rotation.x = lerp(this.bodyPivot.rotation.x, 0, smoothK);
    }

    // Squash & stretch membal saat mendarat
    if (this.squashTimer > 0) {
      this.squashTimer = Math.max(0, this.squashTimer - dt);
      const t = Math.sin((this.squashTimer / 0.24) * Math.PI);
      this.setBodyScale(1 + t * 0.2, 1 - t * 0.24, 1 + t * 0.14);
    } else if (airborne) {
      this.setBodyScale(0.93, 1.09, 1.08);
    } else if (this.variant !== 'gery' || absSpeed <= 1.2) {
      this.setBodyScale(1, 1, 1);
    }

    // Smooth banking + subtle hip rock
    const runRoll = !airborne && absSpeed > 2 && dashRollAngle <= 0.001 ? Math.sin(this.runPhase) * 0.055 * speedFactor : 0;
    this.bodyPivot.rotation.z = lerp(this.bodyPivot.rotation.z, -steer * 0.25 + runRoll, smoothK);

    // Kepala & telinga ekspresif (untuk Gery, tangkai mata sudah dianimasikan khusus)
    this.headGroup.rotation.y = lerp(this.headGroup.rotation.y, -steer * 0.36, smoothK);
    this.headGroup.rotation.z = lerp(this.headGroup.rotation.z, -steer * 0.14, smoothK);
    this.headGroup.rotation.x = lerp(this.headGroup.rotation.x, airborne ? -0.14 : 0, smoothK);
    if (this.variant !== 'gery') {
      const earAero = state.zoomies || state.catnip ? -0.52 : state.stunned ? -0.65 : 0;
      const earTwitch = Math.sin(this.runPhase * 0.6) * 0.07;
      this.earLeft.rotation.x = lerp(this.earLeft.rotation.x, earAero + earTwitch, smoothK);
      this.earRight.rotation.x = lerp(this.earRight.rotation.x, earAero - earTwitch, smoothK);
      this.earLeft.rotation.z = state.stunned ? 0.35 : 0.06;
      this.earRight.rotation.z = state.stunned ? -0.35 : -0.06;
    }

    // Ekor 3-segmen lincah
    this.tailBase.rotation.z = Math.sin(this.runPhase * 0.75) * 0.38 - steer * 0.26;
    this.tailMid.rotation.z = Math.sin(this.runPhase * 0.75 - 0.7) * 0.44;
    this.tailTip.rotation.z = Math.sin(this.runPhase * 0.75 - 1.4) * 0.5;
    this.updateSpecialAttachments(this.runPhase, speedFactor, airborne, steer);

    // Syal balap berkibar dinamis mengikuti kecepatan & belokan!
    const flutterAmp = 0.12 + speedFactor * 0.28 + (state.zoomies || state.catnip ? 0.25 : 0);
    this.scarfSeg1.rotation.x = lerp(this.scarfSeg1.rotation.x, speedFactor * 0.14, smoothK);
    this.scarfSeg1.rotation.y = Math.sin(this.runPhase * 1.4) * flutterAmp - steer * 0.35;
    this.scarfSeg2.rotation.y = Math.sin(this.runPhase * 1.4 - 0.9) * (flutterAmp * 1.35) - steer * 0.25;

    // Blob shadow menempel ke jalan
    this.shadow.position.y = -heightAboveGround + 0.06;
    const shadowScale = Math.max(0.42, 1 - heightAboveGround * 0.07) * this.baseScale;
    this.shadow.scale.set(2.45 * shadowScale, 3.05 * shadowScale, 1);

    // Status visuals
    this.shieldBox.visible = state.shield;
    if (state.shield) this.shieldBox.rotation.y += dt * 1.5;

    this.catnipAura.visible = state.catnip;
    if (state.catnip) {
      const s = 1 + Math.sin(this.runPhase * 2) * 0.08;
      this.catnipAura.scale.set(1.9 * s, 1.68 * s, 2.5 * s);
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
