import * as THREE from 'three';
import {
  CatId,
  Difficulty,
  HudSnapshot,
  InputState,
  ItemId,
  RaceConfig,
  RaceResult,
  RacerHudInfo,
  SyncPlayerPacket
} from '../types';
import { CATS, getCatConfig } from '../data/cats';
import { getTrackConfig } from '../data/tracks';
import { ITEM_MAP, pickRandomItem } from '../data/items';
import { CatMesh } from './CatMesh';
import { BuiltTrack } from './TrackBuilder';
import { voxelRes } from './VoxelResources';
import { soundEngine } from '../audio/SoundEngine';

interface RacerEntity {
  id: string;
  name: string;
  catId: CatId;
  isPlayer: boolean;
  isAI: boolean;
  isRemote: boolean;
  mesh: CatMesh;

  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  speed: number;
  rotY: number;
  steer: number;

  s: number;
  prevS: number;
  lap: number;
  totalProgress: number;
  finished: boolean;
  finishTime: number;
  rank: number;

  airborne: boolean;
  stuntPerformed: boolean;
  stuntSpin: number;
  dashRollTimer: number;
  hasStartRolled: boolean;
  landingBoostTimer: number;
  padBoostCooldown: number;

  zoomies: number;
  zoomiesActive: boolean;

  item: ItemId | null;
  clawCooldown: number;
  clawFlash: number;

  slowTimer: number;
  slowFactor: number;
  catnipTimer: number;
  hasShield: boolean;
  laserTimer: number;
  vacuumTimer: number;

  aiTargetLat: number;
  aiLaneTimer: number;
  aiSkill: number;
  aiItemTimer: number;

  remoteTargetX: number;
  remoteTargetY: number;
  remoteTargetZ: number;
  remoteVx: number;
  remoteVy: number;
  remoteVz: number;
  remoteRotY: number;
  remoteLastTs: number;
  lastClawSeq: number;
  lastItemSeq: number;
}

interface WorldEffect {
  kind: 'yarn' | 'fishbone' | 'water_wave' | 'vacuum';
  ownerId: string;
  mesh: THREE.Object3D;
  x: number;
  y: number;
  z: number;
  s: number;
  lateral: number;
  speed: number;
  life: number;
  maxLife: number;
  targetId?: string;
}

interface VoxelParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

const FIXED_DT = 1 / 60;
const GRAVITY = 36;

export class RaceEngine {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private dirLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;

  private mode: 'menu' | 'cat_select' | 'track_preview' | 'race' | 'podium' = 'menu';
  private paused = false;
  private rafId = 0;
  private lastFrameTime = 0;
  private accumulator = 0;

  // Menu preview diorama
  private menuGroup = new THREE.Group();
  private menuCat: CatMesh | null = null;
  private menuCatId: CatId = 'oyen';
  private menuFloaterA: THREE.Object3D | null = null;
  private menuFloaterB: THREE.Object3D | null = null;
  private menuClouds: THREE.Object3D | null = null;
  private menuTrophy: THREE.Object3D | null = null;
  private menuTime = 0;
  private catSelectYaw = 0.42;

  // 3D Podium Celebration state
  private podiumGroup = new THREE.Group();
  private podiumRacers: Array<{ mesh: CatMesh; rank: number; isDefeated?: boolean }> = [];
  private podiumConfetti: Array<{ mesh: THREE.Mesh; vx: number; vy: number; vz: number; rot: number }> = [];
  private podiumSpectators: Array<{ mesh: THREE.Object3D; phase: number; baseY: number }> = [];
  private podiumTime = 0;
  private podiumWon = false;

  // Track preview state
  private previewTrack: BuiltTrack | null = null;
  private previewTrackIndex = -1;
  private previewFlyS = 0;

  // Active race state
  private raceConfig: RaceConfig | null = null;
  private track: BuiltTrack | null = null;
  private racers: RacerEntity[] = [];
  private effects: WorldEffect[] = [];
  private particles: VoxelParticle[] = [];
  private particleSpawnAccum = 0;

  private countdownTimer = 3.2;
  private lastCountdownInt = 4;
  private raceTime = 0;
  private raceFinished = false;
  private finishDelayTimer = 0;
  private playerAutoRun = false;
  private prevUpInput = false;
  private prevDownInput = false;
  private localFinishSynced = false;

  private bannerText = '';
  private bannerColor = '#facc15';
  private bannerTimer = 0;

  // Camera smoothing
  private camPos = new THREE.Vector3(0, 7, -14);
  private camLook = new THREE.Vector3(0, 2, 0);

  // Input & callbacks
  private getInput: () => InputState;
  private isTouchDevice: () => boolean;
  private onHudUpdate: (hud: HudSnapshot) => void;
  private onRaceFinish: (result: RaceResult) => void;
  private onSyncEmit?: (packet: SyncPlayerPacket) => void;

  private prevJump = false;
  private prevClaw = false;
  private prevItem = false;
  private localClawSeq = 0;
  private localItemSeq = 0;
  private localLastItemType = '';
  private hudEmitAccum = 0;
  private syncEmitAccum = 0;

  constructor(
    canvas: HTMLCanvasElement,
    opts: {
      getInput: () => InputState;
      isTouchDevice: () => boolean;
      onHudUpdate: (hud: HudSnapshot) => void;
      onRaceFinish: (result: RaceResult) => void;
      onSyncEmit?: (packet: SyncPlayerPacket) => void;
    }
  ) {
    this.canvas = canvas;
    this.getInput = opts.getInput;
    this.isTouchDevice = opts.isTouchDevice;
    this.onHudUpdate = opts.onHudUpdate;
    this.onRaceFinish = opts.onRaceFinish;
    this.onSyncEmit = opts.onSyncEmit;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    // Optimasi wajib untuk perangkat spesifikasi rendah
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x38bdf8);
    this.scene.fog = new THREE.Fog(0xbae6fd, 120, 420);

    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.4, 520);

    this.hemiLight = new THREE.HemisphereLight(0xffffff, 0x334155, 0.9);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfffbeb, 1.0);
    this.dirLight.position.set(55, 95, 45);
    this.scene.add(this.dirLight);

    this.buildMenuDiorama('oyen');
    window.addEventListener('resize', this.handleResize);

    this.lastFrameTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private handleResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  };

  public setMenuCat(catId: CatId): void {
    if (this.menuCatId === catId && this.menuCat) return;
    this.menuCatId = catId;
    if (this.mode === 'menu' || this.mode === 'cat_select') {
      this.buildMenuDiorama(catId);
    }
  }

  public showMenu(catId?: CatId): void {
    this.clearRace();
    this.clearTrackPreview();
    this.clearPodium();
    this.mode = 'menu';
    this.paused = false;
    this.scene.background = new THREE.Color(0x38bdf8);
    this.scene.fog = new THREE.Fog(0xbae6fd, 34, 145);
    this.hemiLight.intensity = 0.96;
    this.dirLight.color.setHex(0xfffbeb);
    this.buildMenuDiorama(catId ?? this.menuCatId);
  }

  public showCatSelectPreview(catId: CatId): void {
    const entering = this.mode !== 'cat_select';
    this.clearRace();
    this.clearTrackPreview();
    this.clearPodium();
    this.mode = 'cat_select';
    this.paused = false;
    this.menuCatId = catId;
    if (entering) {
      this.catSelectYaw = 0.42;
    }
    this.scene.background = new THREE.Color(0x38bdf8);
    this.scene.fog = new THREE.Fog(0xbae6fd, 34, 145);
    this.hemiLight.intensity = 0.98;
    this.dirLight.color.setHex(0xfffbeb);
    this.buildMenuDiorama(catId);
  }

  public rotateCatSelect(deltaYaw: number): void {
    this.catSelectYaw += deltaYaw;
  }

  public showTrackPreview(trackIndex: number): void {
    this.clearRace();
    this.clearPodium();
    this.scene.remove(this.menuGroup);
    this.mode = 'track_preview';
    this.paused = false;

    if (this.previewTrack && this.previewTrackIndex === trackIndex) {
      return;
    }

    this.clearTrackPreview();
    const trackCfg = getTrackConfig(trackIndex);
    this.scene.background = new THREE.Color(trackCfg.skyColor);
    this.scene.fog = new THREE.Fog(trackCfg.fogColor, 140, 460);
    this.hemiLight.intensity = trackCfg.ambientIntensity;
    this.dirLight.color.setHex(trackCfg.sunColor);

    this.previewTrack = new BuiltTrack(trackCfg);
    this.previewTrackIndex = trackIndex;
    this.previewFlyS = 0;
    this.scene.add(this.previewTrack.group);
  }

  private clearTrackPreview(): void {
    if (this.previewTrack) {
      this.scene.remove(this.previewTrack.group);
      this.previewTrack = null;
      this.previewTrackIndex = -1;
    }
  }

  private clearPodium(): void {
    this.scene.remove(this.podiumGroup);
    this.podiumGroup = new THREE.Group();
    this.podiumRacers = [];
    this.podiumConfetti = [];
    this.podiumSpectators = [];
  }

  private buildMenuDiorama(catId: CatId): void {
    this.scene.remove(this.menuGroup);
    this.menuGroup = new THREE.Group();

    // Gradient Sky Dome cerah + Pelangi Voxel + Matahari bersinar di latar halaman awal!
    this.menuGroup.add(voxelRes.makeSkyDome(0x0284c7, 0xbae6fd, false, 180));
    const sun = voxelRes.makeBox(8, 8, 2, 0xfef08a, 24, 24, -52, 0xfacc15);
    const sunGlow = voxelRes.makeBox(14, 14, 1, 0xfef9c3, 24, 24, -54, 0xfacc15, 0.35);
    this.menuGroup.add(sun, sunGlow);

    const rainbow = voxelRes.makeVoxelRainbow(1.15);
    rainbow.position.set(0, -1, -46);
    this.menuGroup.add(rainbow);

    // Pulau Paddock Voxel berlapis + tepian bunga
    const grassTex = voxelRes.getVoxelTileTexture(0x22c55e, 5, 5, 16);
    const grassTop = new THREE.Mesh(voxelRes.unitBox, new THREE.MeshLambertMaterial({ map: grassTex }));
    grassTop.scale.set(22, 1.2, 20);
    grassTop.position.set(0, -0.6, 0);
    this.menuGroup.add(grassTop);
    this.menuGroup.add(voxelRes.makeTexturedBox(21.4, 2.2, 19.4, 0x78350f, 0, -2.3, 0, 14));
    this.menuGroup.add(voxelRes.makeTexturedBox(19.6, 1.6, 17.6, 0x475569, 0, -4.2, 0, 14));

    // Podium karpet merah & tepi emas tempat kucing bersantai
    this.menuGroup.add(voxelRes.makeBox(4.2, 0.24, 4.2, 0xfacc15, 0, 0.08, 0.2, 0xca8a04));
    this.menuGroup.add(voxelRes.makeBox(3.6, 0.28, 3.6, 0xef4444, 0, 0.1, 0.2));

    // Lintasan start/finis mini + curb merah-putih
    this.menuGroup.add(voxelRes.makeBox(6.2, 0.16, 20, 0x334155, 0, 0.04, 0));
    for (let z = -8; z <= 8; z += 2) {
      const col = Math.abs(z) % 4 === 0 ? 0xef4444 : 0xffffff;
      this.menuGroup.add(voxelRes.makeBox(0.75, 0.24, 1.9, col, -3.45, 0.09, z));
      this.menuGroup.add(voxelRes.makeBox(0.75, 0.24, 1.9, col, 3.45, 0.09, z));
    }
    const checkTex = voxelRes.getCheckeredTexture().clone();
    checkTex.repeat.set(4, 1);
    checkTex.needsUpdate = true;
    const checkStrip = new THREE.Mesh(voxelRes.unitBox, new THREE.MeshBasicMaterial({ map: checkTex }));
    checkStrip.scale.set(6.2, 0.08, 1.6);
    checkStrip.position.set(0, 0.14, 3.0);
    this.menuGroup.add(checkStrip);

    // Gerbang Start Voxel megah dengan lampu balap warna-warni!
    this.menuGroup.add(voxelRes.makeBox(0.95, 5.8, 0.95, 0xfacc15, -4.1, 2.9, -4.8));
    this.menuGroup.add(voxelRes.makeBox(0.95, 5.8, 0.95, 0xfacc15, 4.1, 2.9, -4.8));
    const miniBanner = new THREE.Mesh(voxelRes.unitBox, new THREE.MeshLambertMaterial({ map: checkTex }));
    miniBanner.scale.set(9.2, 1.25, 0.72);
    miniBanner.position.set(0, 5.4, -4.8);
    this.menuGroup.add(miniBanner);
    // Lampu start balap
    this.menuGroup.add(voxelRes.makeBox(0.65, 0.65, 0.85, 0xef4444, -1.6, 4.5, -4.8, 0xef4444));
    this.menuGroup.add(voxelRes.makeBox(0.65, 0.65, 0.85, 0xfacc15, 0, 4.5, -4.8, 0xf59e0b));
    this.menuGroup.add(voxelRes.makeBox(0.65, 0.65, 0.85, 0x22c55e, 1.6, 4.5, -4.8, 0x22c55e));

    // Pohon Voxel 3-lapis + Bunga warna-warni + Penonton mini bersorak!
    for (const [tx, tz] of [
      [-7.6, -6.2],
      [7.8, -5.8],
      [-8.0, 5.4],
      [7.6, 5.8]
    ]) {
      this.menuGroup.add(voxelRes.makeBox(1.0, 3.0, 1.0, 0x78350f, tx, 1.5, tz));
      this.menuGroup.add(voxelRes.makeBox(3.1, 2.0, 3.1, 0x16a34a, tx, 3.4, tz));
      this.menuGroup.add(voxelRes.makeBox(2.2, 1.4, 2.2, 0x22c55e, tx, 4.8, tz));
      this.menuGroup.add(voxelRes.makeBox(1.2, 1.0, 1.2, 0x4ade80, tx, 5.8, tz));
    }
    const flowerCols = [0xf43f5e, 0xfacc15, 0xec4899, 0x38bdf8, 0xfb923c];
    for (let i = 0; i < 12; i++) {
      const fx = i % 2 === 0 ? -5.0 - (i % 3) * 1.1 : 5.0 + (i % 3) * 1.1;
      const fz = -4.2 + i * 0.72;
      this.menuGroup.add(voxelRes.makeBox(0.45, 0.55, 0.45, flowerCols[i % flowerCols.length], fx, 0.28, fz));
    }

    // Lampion voxel hangat
    for (const [lx, lz] of [
      [-4.6, 1.4],
      [4.6, 1.4]
    ]) {
      this.menuGroup.add(voxelRes.makeBox(0.3, 3.2, 0.3, 0x475569, lx, 1.6, lz));
      this.menuGroup.add(voxelRes.makeBox(0.85, 0.85, 0.85, 0xfef08a, lx, 3.3, lz, 0xf59e0b));
    }

    // Mystery Bubble, Ikan Kecil & Piala Emas mini melayang
    const bubble = new THREE.Group();
    bubble.position.set(-3.1, 1.7, 2.5);
    bubble.add(voxelRes.makeBox(1.05, 1.05, 1.05, 0x38bdf8, 0, 0, 0, 0x0284c7, 0.56));
    bubble.add(voxelRes.makeBox(0.5, 0.5, 0.5, 0xfacc15, 0, 0, 0, 0xf59e0b));
    this.menuGroup.add(bubble);
    this.menuFloaterA = bubble;

    const fish = new THREE.Group();
    fish.position.set(3.1, 1.55, 2.5);
    fish.add(voxelRes.makeBox(0.36, 0.42, 0.85, 0x38bdf8, 0, 0, 0, 0x0ea5e9));
    fish.add(voxelRes.makeBox(0.18, 0.52, 0.32, 0xfacc15, 0, 0, -0.52, 0xd97706));
    this.menuGroup.add(fish);
    this.menuFloaterB = fish;

    const trophy = new THREE.Group();
    trophy.position.set(0, 6.9, -4.8);
    trophy.add(voxelRes.makeBox(1.1, 0.8, 1.1, 0xfacc15, 0, 0.5, 0, 0xca8a04));
    trophy.add(voxelRes.makeBox(0.42, 0.5, 0.42, 0xeab308, 0, -0.1, 0));
    trophy.add(voxelRes.makeBox(1.2, 0.25, 1.2, 0x92400e, 0, -0.4, 0));
    this.menuGroup.add(trophy);
    this.menuTrophy = trophy;

    // Awan Voxel melayang
    const clouds = new THREE.Group();
    clouds.add(voxelRes.makeBox(8.5, 1.8, 4.5, 0xffffff, -16, 11, -22, 0x000000, 0.9));
    clouds.add(voxelRes.makeBox(5.5, 1.5, 3.5, 0xffffff, -15, 12.4, -22, 0x000000, 0.9));
    clouds.add(voxelRes.makeBox(10.5, 2.0, 5.0, 0xffffff, 17, 13, -26, 0x000000, 0.9));
    clouds.add(voxelRes.makeBox(6.8, 1.6, 3.8, 0xffffff, 18, 14.4, -26, 0x000000, 0.9));
    this.menuGroup.add(clouds);
    this.menuClouds = clouds;

    // Kucing terpilih di tengah karpet podium
    this.menuCat = new CatMesh(getCatConfig(catId));
    this.menuCat.root.position.set(0, 0.22, 0.2);
    this.menuGroup.add(this.menuCat.root);

    this.scene.add(this.menuGroup);
  }

  public startRace(config: RaceConfig): void {
    this.clearRace();
    this.clearTrackPreview();
    this.clearPodium();
    this.scene.remove(this.menuGroup);

    this.mode = 'race';
    this.paused = false;
    this.raceConfig = config;
    this.raceFinished = false;
    this.finishDelayTimer = 0;
    this.raceTime = 0;
    this.countdownTimer = 3.2;
    this.lastCountdownInt = 4;
    this.bannerText = '';
    this.bannerTimer = 0;
    this.localClawSeq = 0;
    this.localItemSeq = 0;
    this.localLastItemType = '';
    this.playerAutoRun = false;
    this.prevUpInput = false;
    this.prevDownInput = false;
    this.localFinishSynced = false;

    const trackCfg = getTrackConfig(config.trackIndex);
    this.scene.background = new THREE.Color(trackCfg.skyColor);
    this.scene.fog = new THREE.Fog(trackCfg.fogColor, 140, 460);
    this.hemiLight.intensity = trackCfg.ambientIntensity;
    this.dirLight.color.setHex(trackCfg.sunColor);

    this.track = new BuiltTrack(trackCfg);
    this.scene.add(this.track.group);

    this.spawnRacers(config);

    const player = this.getLocalPlayer();
    if (player) {
      const backX = -Math.sin(player.rotY) * 11.5;
      const backZ = -Math.cos(player.rotY) * 11.5;
      this.camPos.set(player.x + backX, player.y + 5.8, player.z + backZ);
      this.camLook.set(player.x, player.y + 1.8, player.z);
    }
  }

  private spawnRacers(config: RaceConfig): void {
    if (!this.track) return;

    const entries: Array<{
      id: string;
      name: string;
      catId: CatId;
      isPlayer: boolean;
      isAI: boolean;
      isRemote: boolean;
    }> = [];

    if (config.mode === 'multiplayer' && config.multiplayer) {
      const sorted = [...config.multiplayer.players].sort((a, b) => a.joinedAt - b.joinedAt);
      for (const p of sorted) {
        const isLocal = p.id === config.multiplayer.localPlayerId;
        entries.push({
          id: p.id,
          name: p.name,
          catId: p.catId,
          isPlayer: isLocal,
          isAI: false,
          isRemote: !isLocal
        });
      }
    } else {
      const aiNames = ['Mochi', 'Cimol', 'Belang', 'Kiko', 'Boba', 'Neko', 'Susu', 'Poci'];
      entries.push({
        id: 'local',
        name: 'Kamu',
        catId: config.playerCat,
        isPlayer: true,
        isAI: false,
        isRemote: false
      });

      const otherCats = CATS.filter((c) => c.id !== config.playerCat);
      const count = Math.max(2, Math.min(6, config.racerCount));
      for (let i = 1; i < count; i++) {
        const cat = otherCats[(i - 1) % otherCats.length];
        entries.push({
          id: `ai_${i}`,
          name: `${cat.name} (${aiNames[(i + config.trackIndex) % aiNames.length]})`,
          catId: cat.id,
          isPlayer: false,
          isAI: true,
          isRemote: false
        });
      }
    }

    const totalLen = this.track.totalLength;
    entries.forEach((entry, idx) => {
      const row = Math.floor(idx / 2);
      const col = idx % 2 === 0 ? -3.0 : 3.0;
      const startS = this.track!.wrapS(totalLen - 5.5 - row * 4.8);
      const sample = this.track!.getSampleAtS(startS);
      const pos = sample.pos.clone().addScaledVector(sample.right, col);
      const rotY = Math.atan2(sample.tangent.x, sample.tangent.z);

      const catMesh = new CatMesh(getCatConfig(entry.catId), entry.isPlayer ? undefined : entry.name);
      catMesh.root.position.set(pos.x, pos.y, pos.z);
      catMesh.root.rotation.y = rotY;
      this.scene.add(catMesh.root);

      const diffBase = this.getDifficultySkill(config.difficulty, idx);

      this.racers.push({
        id: entry.id,
        name: entry.name,
        catId: entry.catId,
        isPlayer: entry.isPlayer,
        isAI: entry.isAI,
        isRemote: entry.isRemote,
        mesh: catMesh,
        x: pos.x,
        y: pos.y,
        z: pos.z,
        vx: 0,
        vy: 0,
        vz: 0,
        speed: 0,
        rotY,
        steer: 0,
        s: startS,
        prevS: startS,
        lap: 1,
        totalProgress: -(5.5 + row * 4.8),
        finished: false,
        finishTime: 0,
        rank: idx + 1,
        airborne: false,
        stuntPerformed: false,
        stuntSpin: 0,
        dashRollTimer: 0,
        hasStartRolled: false,
        landingBoostTimer: 0,
        padBoostCooldown: 0,
        zoomies: 25,
        zoomiesActive: false,
        item: null,
        clawCooldown: 0,
        clawFlash: 0,
        slowTimer: 0,
        slowFactor: 1,
        catnipTimer: 0,
        hasShield: false,
        laserTimer: 0,
        vacuumTimer: 0,
        aiTargetLat: col,
        aiLaneTimer: 2.0 + Math.random() * 2.5,
        aiSkill: diffBase,
        aiItemTimer: 2.2,
        remoteTargetX: pos.x,
        remoteTargetY: pos.y,
        remoteTargetZ: pos.z,
        remoteVx: 0,
        remoteVy: 0,
        remoteVz: 0,
        remoteRotY: rotY,
        remoteLastTs: performance.now(),
        lastClawSeq: 0,
        lastItemSeq: 0
      });
    });
  }

  private getDifficultySkill(diff: Difficulty, idx: number): number {
    const spread = (idx % 3) * 0.025;
    if (diff === 'MUDAH') return 0.77 + spread;
    if (diff === 'SEDANG') return 0.91 + spread;
    return 1.0 + spread;
  }

  public setPaused(paused: boolean): void {
    // Tombol jeda dinonaktifkan total pada mode Multiplayer!
    if (this.raceConfig?.mode === 'multiplayer') {
      this.paused = false;
      return;
    }
    this.paused = paused;
  }

  public isPaused(): boolean {
    return this.paused;
  }

  public getRequiredFinishers(totalPlayers: number): number {
    if (totalPlayers <= 1) return 1;
    if (totalPlayers === 2) return 1; // 2 pemain -> selesai saat 1 finis
    if (totalPlayers === 3) return 2; // 3 pemain -> tunggu 2 finis
    return 3; // > 3 pemain -> tunggu 3 finis
  }

  public forceFinishMultiplayer(finalStandings: RacerHudInfo[]): void {
    if (this.raceFinished || this.mode !== 'race' || !this.raceConfig) return;
    this.raceFinished = true;
    const local = this.getLocalPlayer();
    const myEntry = finalStandings.find((s) => s.id === local?.id || s.isPlayer);
    const playerRank = myEntry?.rank ?? local?.rank ?? finalStandings.length;
    const finishTime = myEntry?.finishTime ?? this.raceTime;
    const normalized = finalStandings.map((s) => ({
      ...s,
      isPlayer: s.id === local?.id
    }));
    const total = normalized.length;
    const won = total <= 2 ? playerRank === 1 : playerRank <= 3;

    const result: RaceResult = {
      mode: this.raceConfig.mode,
      trackIndex: this.raceConfig.trackIndex,
      arcadeLevel: this.raceConfig.arcadeLevel,
      playerRank,
      totalRacers: total,
      finishTime,
      won,
      standings: normalized,
      unlockedNextLevel: false
    };

    this.enterPodiumScene(result);
    this.onRaceFinish(result);
  }

  public applyRemoteSync(playerId: string, packet: SyncPlayerPacket): void {
    const racer = this.racers.find((r) => r.id === playerId && r.isRemote);
    if (!racer) return;

    racer.remoteTargetX = packet.x;
    racer.remoteTargetY = packet.y;
    racer.remoteTargetZ = packet.z;
    racer.remoteVx = packet.vx;
    racer.remoteVy = packet.vy;
    racer.remoteVz = packet.vz;
    racer.remoteRotY = packet.rotY;
    racer.remoteLastTs = performance.now();

    racer.s = packet.s;
    racer.lap = packet.lap;
    racer.finished = packet.finished;
    racer.finishTime = packet.finishTime;
    racer.zoomiesActive = packet.zoomies;
    racer.catnipTimer = packet.catnip ? 0.5 : 0;
    racer.hasShield = packet.shield;
    if (packet.stun && racer.slowTimer <= 0) {
      racer.slowTimer = 0.4;
      racer.slowFactor = 0.65;
    }

    if (packet.clawSeq > racer.lastClawSeq) {
      racer.lastClawSeq = packet.clawSeq;
      this.triggerClawSwipe(racer, true);
    }

    if (packet.itemSeq > racer.lastItemSeq && packet.itemType) {
      racer.lastItemSeq = packet.itemSeq;
      this.triggerItem(racer, packet.itemType as ItemId, true);
    }
  }

  private clearRace(): void {
    if (this.track) {
      this.scene.remove(this.track.group);
      this.track = null;
    }
    for (const r of this.racers) {
      this.scene.remove(r.mesh.root);
    }
    this.racers = [];
    for (const e of this.effects) {
      this.scene.remove(e.mesh);
    }
    this.effects = [];
    for (const p of this.particles) {
      this.scene.remove(p.mesh);
    }
    this.particles = [];
  }

  private getLocalPlayer(): RacerEntity | undefined {
    return this.racers.find((r) => r.isPlayer);
  }

  private showBanner(text: string, color = '#facc15', duration = 1.6): void {
    this.bannerText = text;
    this.bannerColor = color;
    this.bannerTimer = duration;
  }

  private spawnParticle(
    x: number,
    y: number,
    z: number,
    color: number,
    size = 0.3,
    life = 0.45,
    vx = 0,
    vy = 2.2,
    vz = 0
  ): void {
    if (this.particles.length >= 75) return;
    const mesh = voxelRes.makeBox(size, size, size, color, x, y, z, color, 0.85);
    this.scene.add(mesh);
    this.particles.push({ mesh, vx, vy, vz, life, maxLife: life });
  }

  private stepParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.vy -= 5.5 * dt;
      const ratio = p.life / p.maxLife;
      p.mesh.scale.setScalar(Math.max(0.05, ratio * 0.38));
    }
  }

  private loop = (now: number): void => {
    this.rafId = requestAnimationFrame(this.loop);
    const rawDt = Math.min(0.05, Math.max(0, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;

    if (this.mode === 'menu' || this.mode === 'cat_select') {
      this.updateMenu(rawDt);
      this.renderer.render(this.scene, this.camera);
      return;
    }

    if (this.mode === 'track_preview') {
      this.updateTrackPreview(rawDt);
      this.renderer.render(this.scene, this.camera);
      return;
    }

    if (this.mode === 'podium') {
      this.updatePodium(rawDt);
      this.renderer.render(this.scene, this.camera);
      return;
    }

    if (!this.paused) {
      this.accumulator += rawDt;
      while (this.accumulator >= FIXED_DT) {
        this.stepRace(FIXED_DT);
        this.accumulator -= FIXED_DT;
      }
      this.updateCamera(rawDt);
    }

    this.renderer.render(this.scene, this.camera);
  };

  private updateMenu(dt: number): void {
    this.menuTime += dt;
    if (this.menuCat) {
      if (this.mode === 'menu') {
        // Halaman awal: kucing bersantai tenang (tidak berlari)
        this.menuCat.updateRelaxing(dt);
      } else {
        // Pemilihan karakter: diam tenang (berdiri santai, tidak berputar terus) agar user bisa memutar sendiri!
        this.menuCat.updateAnimation(dt, 0, 0, false, 0, 0, 0, {
          zoomies: false,
          catnip: false,
          shield: false,
          stunned: false,
          clawFlash: 0,
          laserTime: 0
        });
      }
    }
    if (this.menuFloaterA) {
      this.menuFloaterA.rotation.y += dt * 1.8;
      this.menuFloaterA.position.y = 1.6 + Math.sin(this.menuTime * 3) * 0.2;
    }
    if (this.menuFloaterB) {
      this.menuFloaterB.rotation.y -= dt * 2.2;
      this.menuFloaterB.position.y = 1.45 + Math.cos(this.menuTime * 3.2) * 0.2;
    }
    if (this.menuClouds) {
      this.menuClouds.position.x = Math.sin(this.menuTime * 0.16) * 4.5;
    }
    if (this.menuTrophy) {
      this.menuTrophy.rotation.y += dt * 1.4;
      this.menuTrophy.position.y = 6.9 + Math.sin(this.menuTime * 2.4) * 0.22;
    }

    if (this.mode === 'cat_select') {
      // Kamera sedikit lebih jauh agar karakter (termasuk yang tinggi seperti Dora/Meowth) tidak terpotong layar,
      // dan berputar hanya ketika digeser oleh user!
      const angle = this.catSelectYaw;
      this.camera.fov = 48;
      this.camera.updateProjectionMatrix();
      this.camera.position.set(Math.sin(angle) * 8.4, 3.3, Math.cos(angle) * 8.4);
      this.camera.lookAt(0, 0.2, 0);
    } else {
      const angle = Math.sin(this.menuTime * 0.35) * 0.65;
      this.camera.fov = 50;
      this.camera.updateProjectionMatrix();
      this.camera.position.set(Math.sin(angle) * 7.8, 3.8, Math.cos(angle) * 7.8);
      this.camera.lookAt(0, 1.3, 0);
    }
  }

  private updateTrackPreview(dt: number): void {
    if (!this.previewTrack) return;
    this.previewTrack.updateVisuals(dt);

    // Kamera sinematik melayang mulus menyusuri lintasan 3D di bagian atas layar
    this.previewFlyS = this.previewTrack.wrapS(this.previewFlyS + dt * 42);
    const camSample = this.previewTrack.getSampleAtS(this.previewFlyS);
    const lookSample = this.previewTrack.getSampleAtS(this.previewFlyS + 48);

    const sideWave = Math.sin(this.previewFlyS * 0.015) * 7;
    const camPos = camSample.pos
      .clone()
      .addScaledVector(camSample.right, sideWave);
    camPos.y += 16.5;

    const lookAt = lookSample.pos.clone();
    lookAt.y += 0.5; // Sedikit rendah agar lintasan tampil tinggi di separuh atas layar

    this.camera.fov = 58;
    this.camera.updateProjectionMatrix();
    this.camera.position.copy(camPos);
    this.camera.lookAt(lookAt);
  }

  private stepRace(dt: number): void {
    if (!this.track || !this.raceConfig) return;

    this.track.updateVisuals(dt);
    this.stepParticles(dt);

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerText = '';
    }

    if (this.countdownTimer > 0) {
      this.countdownTimer -= dt;
      const curInt = Math.ceil(this.countdownTimer);
      if (curInt < this.lastCountdownInt && curInt >= 1 && curInt <= 3) {
        this.lastCountdownInt = curInt;
        soundEngine.playCountdown(false);
      }
      if (this.countdownTimer <= 0) {
        this.lastCountdownInt = 0;
        soundEngine.playCountdown(true);
        this.showBanner('LARI SEKARANG!', '#4ade80', 1.2);
      }
    } else {
      this.raceTime += dt;
    }

    const canMove = this.countdownTimer <= 0;
    const input = this.getInput();
    const touchAutoGas = this.isTouchDevice();

    for (const r of this.racers) {
      if (r.isRemote) {
        this.stepRemoteRacer(r, dt);
      } else {
        this.stepSimulatedRacer(r, dt, canMove, r.isPlayer ? input : this.computeAIInput(r, dt), touchAutoGas);
      }
    }

    // Spawn lightweight voxel dust / boost particles for local player
    const local = this.getLocalPlayer();
    if (local && canMove && !local.finished) {
      this.particleSpawnAccum += dt;
      if (this.particleSpawnAccum >= 0.065 && local.speed > 12) {
        this.particleSpawnAccum = 0;
        const backX = local.x - Math.sin(local.rotY) * 1.1 + (Math.random() - 0.5) * 0.7;
        const backZ = local.z - Math.cos(local.rotY) * 1.1 + (Math.random() - 0.5) * 0.7;
        if (local.catnipTimer > 0) {
          this.spawnParticle(backX, local.y + 0.5, backZ, 0x4ade80, 0.34, 0.45);
        } else if (local.zoomiesActive || local.landingBoostTimer > 0) {
          this.spawnParticle(backX, local.y + 0.45, backZ, Math.random() < 0.5 ? 0x38bdf8 : 0xf97316, 0.34, 0.4);
        } else if (!local.airborne && (Math.abs(local.steer) > 0.35 || Math.random() < 0.4)) {
          this.spawnParticle(backX, local.y + 0.25, backZ, 0xe2e8f0, 0.24, 0.35, 0, 1.5, 0);
        }
      }
    }

    this.resolveRacerCollisions();
    this.stepEffects(dt);
    this.updateRankings();

    // Check finish condition (Single-player vs Multiplayer threshold!)
    if (local && !this.raceFinished) {
      if (this.raceConfig.mode === 'multiplayer') {
        const req = this.getRequiredFinishers(this.racers.length);
        const finishedCount = this.racers.filter((r) => r.finished).length;
        // Segera kirim paket sync saat pemain lokal baru saja melewati garis finis
        if (local.finished && !this.localFinishSynced && this.onSyncEmit) {
          this.localFinishSynced = true;
          this.emitLocalSyncPacket(local);
        }
        if (finishedCount >= req) {
          this.raceFinished = true;
          this.emitRaceResult();
        }
      } else if (local.finished) {
        this.finishDelayTimer += dt;
        if (this.finishDelayTimer >= 1.15) {
          this.raceFinished = true;
          this.emitRaceResult();
        }
      }
    }

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.05) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }

    if (this.raceConfig.mode === 'multiplayer' && this.onSyncEmit && local) {
      this.syncEmitAccum += dt;
      if (this.syncEmitAccum >= 0.042) {
        this.syncEmitAccum = 0;
        this.emitLocalSyncPacket(local);
      }
    }
  }

  private emitLocalSyncPacket(local: RacerEntity): void {
    if (!this.onSyncEmit) return;
    this.onSyncEmit({
      x: Number(local.x.toFixed(2)),
      y: Number(local.y.toFixed(2)),
      z: Number(local.z.toFixed(2)),
      vx: Number(local.vx.toFixed(2)),
      vy: Number(local.vy.toFixed(2)),
      vz: Number(local.vz.toFixed(2)),
      rotY: Number(local.rotY.toFixed(3)),
      s: Number(local.s.toFixed(1)),
      lap: local.lap,
      finished: local.finished,
      finishTime: Number(local.finishTime.toFixed(2)),
      zoomies: local.zoomiesActive,
      catnip: local.catnipTimer > 0,
      shield: local.hasShield,
      stun: local.slowTimer > 0,
      clawSeq: this.localClawSeq,
      itemSeq: this.localItemSeq,
      itemType: this.localLastItemType,
      ts: Date.now()
    });
  }

  private computeAIInput(r: RacerEntity, dt: number): InputState {
    if (!this.track || r.finished) {
      return { left: false, right: false, up: false, down: false, jump: false, zoomies: false, claw: false, item: false };
    }

    r.aiLaneTimer -= dt;
    if (r.aiLaneTimer <= 0) {
      r.aiLaneTimer = 2.0 + Math.random() * 2.8;
      const half = this.track.config.roadWidth * 0.34;
      r.aiTargetLat = (Math.random() * 2 - 1) * half;
    }

    const lookAhead = 22 + r.speed * 0.36;
    const sample = this.track.getSampleAtS(r.s + lookAhead);
    const target = sample.pos.clone().addScaledVector(sample.right, r.aiTargetLat);

    const dx = target.x - r.x;
    const dz = target.z - r.z;
    const desiredYaw = Math.atan2(dx, dz);
    let diff = desiredYaw - r.rotY;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    const left = diff > 0.06;
    const right = diff < -0.06;

    let useItem = false;
    if (r.item) {
      r.aiItemTimer -= dt;
      if (r.aiItemTimer <= 0) {
        useItem = true;
        r.aiItemTimer = 2.4 + Math.random() * 2.8;
      }
    }

    let useClaw = false;
    if (r.clawCooldown <= 0 && this.raceConfig?.difficulty !== 'MUDAH') {
      for (const other of this.racers) {
        if (other.id === r.id) continue;
        const dist = Math.hypot(other.x - r.x, other.z - r.z);
        if (dist < 4.8 && Math.random() < 0.08) {
          useClaw = true;
          break;
        }
      }
    }

    const useZoomies =
      r.zoomies > 68 &&
      Math.abs(diff) < 0.2 &&
      (this.raceConfig?.difficulty !== 'MUDAH' || Math.random() < 0.01);

    const jump = r.airborne && !r.stuntPerformed && this.raceConfig?.difficulty === 'SULIT';

    return {
      left,
      right,
      up: true,
      down: false,
      jump,
      zoomies: useZoomies,
      claw: useClaw,
      item: useItem
    };
  }

  private stepSimulatedRacer(
    r: RacerEntity,
    dt: number,
    canMove: boolean,
    input: InputState,
    touchAutoGas: boolean
  ): void {
    if (!this.track || !this.raceConfig) return;
    const catCfg = getCatConfig(r.catId);

    if (r.clawCooldown > 0) r.clawCooldown = Math.max(0, r.clawCooldown - dt);
    if (r.clawFlash > 0) r.clawFlash = Math.max(0, r.clawFlash - dt);
    if (r.padBoostCooldown > 0) r.padBoostCooldown = Math.max(0, r.padBoostCooldown - dt);
    if (r.dashRollTimer > 0) r.dashRollTimer = Math.max(0, r.dashRollTimer - dt);
    if (r.slowTimer > 0) {
      r.slowTimer -= dt;
      if (r.slowTimer <= 0) r.slowFactor = 1;
    }
    if (r.catnipTimer > 0) r.catnipTimer = Math.max(0, r.catnipTimer - dt);
    if (r.landingBoostTimer > 0) r.landingBoostTimer = Math.max(0, r.landingBoostTimer - dt);
    if (r.laserTimer > 0) r.laserTimer = Math.max(0, r.laserTimer - dt);
    if (r.vacuumTimer > 0) r.vacuumTimer = Math.max(0, r.vacuumTimer - dt);

    if (canMove && !r.zoomiesActive && !r.finished) {
      r.zoomies = Math.min(100, r.zoomies + dt * 2.2);
    }

    const jumpPressed = r.isPlayer ? input.jump && !this.prevJump : input.jump;
    const clawPressed = r.isPlayer ? input.claw && !this.prevClaw : input.claw;
    const itemPressed = r.isPlayer ? input.item && !this.prevItem : input.item;
    if (r.isPlayer) {
      this.prevJump = input.jump;
      this.prevClaw = input.claw;
      this.prevItem = input.item;
    }

    // Kecepatan seimbang (seamless: tidak terlalu cepat & tidak terlalu lambat pada lintasan 5x panjang)
    const baseMaxSpeed = (34 + catCfg.stats.speed * 1.1) * (r.isAI ? r.aiSkill : 1);
    const accel = (20 + catCfg.stats.acceleration * 1.3) * (r.isAI ? r.aiSkill : 1);
    const turnRate = 1.95 + catCfg.stats.handling * 0.13;

    if (canMove && !r.finished && input.zoomies && r.zoomies > (r.zoomiesActive ? 1 : 18)) {
      if (!r.zoomiesActive) {
        if (r.isPlayer) soundEngine.playZoomies();
        if (!r.airborne && r.dashRollTimer <= 0) {
          r.dashRollTimer = 0.42; // Berguling cepat saat mulai Zoomies!
        }
      }
      r.zoomiesActive = true;
      r.zoomies = Math.max(0, r.zoomies - dt * 34);
    } else {
      r.zoomiesActive = false;
    }

    if (canMove && !r.finished && clawPressed && r.clawCooldown <= 0) {
      this.triggerClawSwipe(r, false);
    }

    if (canMove && !r.finished && itemPressed && r.item) {
      const used = r.item;
      r.item = null;
      this.triggerItem(r, used, false);
    }

    // Progressive smooth steering (presisi untuk koreksi halus, mantap untuk tikungan tajam)
    let steerInput = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    if (r.laserTimer > 0) {
      steerInput += Math.sin(this.raceTime * 13) * 0.9;
    }
    const steerSmooth = Math.abs(steerInput) > 0.05 ? 9.5 : 13.0;
    r.steer += (steerInput - r.steer) * Math.min(1, dt * steerSmooth);

    if (canMove) {
      // Kurva belok responsif yang tetap mulus di kecepatan tinggi
      const speedRatio = Math.min(1, Math.abs(r.speed) / 26);
      const speedTurnFactor = r.airborne ? 0.42 : 0.62 + 0.38 * speedRatio;
      const progressiveSteer = Math.sign(r.steer) * Math.pow(Math.abs(r.steer), 1.12);
      r.rotY += progressiveSteer * turnRate * speedTurnFactor * dt;

      let maxSpd = baseMaxSpeed;
      if (r.catnipTimer > 0) maxSpd *= 1.35;
      else if (r.zoomiesActive) maxSpd *= 1.28;
      if (r.landingBoostTimer > 0) maxSpd *= 1.22;
      if (r.slowTimer > 0 && r.catnipTimer <= 0) maxSpd *= r.slowFactor;
      if (r.vacuumTimer > 0 && r.catnipTimer <= 0) maxSpd *= 0.48;

      // Auto-Run Control: tekan tombol ATAS 1x agar kucing otomatis berlari terus!
      // Tekan BAWAH/REM untuk mengerem & mematikan auto-run sementara.
      if (r.isPlayer) {
        const upJustPressed = input.up && !this.prevUpInput;
        const downJustPressed = input.down && !this.prevDownInput;
        this.prevUpInput = input.up;
        this.prevDownInput = input.down;

        if (upJustPressed && !r.finished) {
          this.playerAutoRun = true;
        }
        if (input.down || downJustPressed) {
          this.playerAutoRun = false;
        }
      }

      const wantGas = r.finished
        ? false
        : r.isPlayer
        ? input.up || this.playerAutoRun || (touchAutoGas && !input.down)
        : input.up;
      if (wantGas) {
        // Animasi kucing berguling saat awal mulai berlari cepat dari garis start!
        if (!r.hasStartRolled && r.speed > 6 && !r.airborne) {
          r.hasStartRolled = true;
          r.dashRollTimer = 0.45;
        }
        const boostAccel = r.zoomiesActive || r.catnipTimer > 0 || r.landingBoostTimer > 0 ? 1.5 : 1;
        const turnDrag = 1 - Math.abs(r.steer) * 0.06;
        r.speed += accel * boostAccel * turnDrag * dt;
      } else if (input.down) {
        r.speed -= accel * 1.45 * dt;
      } else {
        r.speed *= Math.pow(0.32, dt);
      }

      if (r.speed > maxSpd) {
        r.speed += (maxSpd - r.speed) * Math.min(1, dt * 5.2);
      }
      if (r.speed < -10) r.speed = -10;
    } else {
      r.speed = 0;
    }

    // Seamless velocity blending (grip lateral lembut ala Rumble Racing / Mario Kart!)
    const targetVx = Math.sin(r.rotY) * r.speed;
    const targetVz = Math.cos(r.rotY) * r.speed;
    const lateralGrip = r.airborne ? 2.8 : 8.5 + catCfg.stats.handling * 0.35;
    const blend = Math.min(1, dt * lateralGrip);
    r.vx += (targetVx - r.vx) * blend;
    r.vz += (targetVz - r.vz) * blend;

    r.x += r.vx * dt;
    r.z += r.vz * dt;

    // Proyeksi ke lintasan (batas fisik tepat di pagar pembatas balapan mobil!)
    const proj = this.track.projectPosition(r.x, r.z, r.s);
    const halfRoad = this.track.config.roadWidth * 0.5 + 0.35;

    // Wall glide halus: meluncur rapi mengikuti pagar tanpa tersangkut
    if (Math.abs(proj.lateral) > halfRoad) {
      const clampedLat = Math.sign(proj.lateral) * halfRoad;
      const clamped = proj.center.clone().addScaledVector(proj.right, clampedLat);
      r.x = clamped.x;
      r.z = clamped.z;
      r.speed *= 0.96;

      // Gently align heading toward track tangent
      const trackYaw = Math.atan2(proj.tangent.x, proj.tangent.z);
      let dYaw = trackYaw - r.rotY;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      r.rotY += dYaw * Math.min(1, dt * 4.5);
    }

    // Boost Pad check
    if (canMove && !r.airborne && r.padBoostCooldown <= 0 && this.track.isOnBoostPad(proj.s, proj.lateral)) {
      r.landingBoostTimer = Math.max(r.landingBoostTimer, 1.25);
      r.padBoostCooldown = 1.1;
      r.zoomies = Math.min(100, r.zoomies + 12);
      if (r.isPlayer) {
        soundEngine.playZoomies();
        this.showBanner('BOOST PAD! +ZOOMIES', '#38bdf8', 1.0);
      }
    }

    // Ramp & Jump / Stunt physics
    const ramp = this.track.getRampHeightAt(proj.s, proj.lateral);
    const surfaceY = proj.groundY + ramp.height;

    if (!r.airborne) {
      if (ramp.nearEnd && r.speed > 14) {
        // Lompatan dengan gaya otomatis saat melewati lintasan naik (ramp)!
        r.airborne = true;
        r.vy = 15.2 + r.speed * 0.14;
        r.stuntPerformed = true;
        r.stuntSpin = 0.01;
        r.zoomies = Math.min(100, r.zoomies + 14);
        if (r.isPlayer) {
          soundEngine.playStunt();
          this.showBanner('LOMPATAN GAYA! +BOOST', '#38bdf8', 1.25);
        }
      } else if (canMove && jumpPressed) {
        r.airborne = true;
        r.vy = ramp.onRamp ? 16.4 : 11.4;
        r.stuntPerformed = ramp.onRamp;
        r.stuntSpin = ramp.onRamp ? 0.01 : 0;
        r.zoomies = Math.min(100, r.zoomies + 6);
        if (r.isPlayer) soundEngine.playJump();
      } else {
        r.y = surfaceY;
        r.vy = 0;
      }
    } else {
      if (!r.stuntPerformed && r.y > surfaceY + 0.9 && (jumpPressed || (r.isPlayer && Math.abs(steerInput) > 0.5 && r.vy > 0))) {
        r.stuntPerformed = true;
        if (r.isPlayer) {
          soundEngine.playStunt();
          this.showBanner('STUNT KEREN! +BOOST', '#38bdf8', 1.3);
        }
      }
      if (r.stuntPerformed) {
        r.stuntSpin += dt * 10.8;
      }

      r.vy -= GRAVITY * dt;
      r.y += r.vy * dt;

      if (r.y <= surfaceY) {
        r.y = surfaceY;
        r.vy = 0;
        r.airborne = false;
        if (r.stuntPerformed) {
          r.landingBoostTimer = 1.5;
          r.zoomies = Math.min(100, r.zoomies + 25);
          for (let k = 0; k < 6; k++) {
            this.spawnParticle(
              r.x + (Math.random() - 0.5) * 1.4,
              r.y + 0.4,
              r.z + (Math.random() - 0.5) * 1.4,
              0xfacc15,
              0.36,
              0.5,
              (Math.random() - 0.5) * 6,
              3.5,
              (Math.random() - 0.5) * 6
            );
          }
        }
        r.stuntPerformed = false;
        r.stuntSpin = 0;
      }
    }

    // Lap counting
    const totalLen = this.track.totalLength;
    const prevS = r.s;
    r.prevS = prevS;
    r.s = proj.s;

    if (prevS > totalLen * 0.85 && r.s < totalLen * 0.15 && canMove) {
      if (r.totalProgress >= 0) {
        r.lap += 1;
        if (r.isPlayer && r.lap <= this.track.config.laps) {
          soundEngine.playCountdown(false);
          this.showBanner(
            r.lap === this.track.config.laps ? 'PUTARAN TERAKHIR!' : `PUTARAN ${r.lap}/${this.track.config.laps}`,
            '#facc15',
            1.5
          );
        }
        if (r.lap > this.track.config.laps && !r.finished) {
          r.finished = true;
          r.finishTime = this.raceTime;
          if (r.isPlayer) {
            soundEngine.playFinish();
            this.showBanner('GARIS FINIS!', '#4ade80', 2.4);
          }
        }
      }
    }

    const deltaS = this.signedDeltaS(prevS, r.s, totalLen);
    r.totalProgress += deltaS;

    // Pickup collision
    if (canMove && !r.finished) {
      for (const p of this.track.pickups) {
        if (p.respawnTimer > 0) continue;
        const dx = p.pos.x - r.x;
        const dz = p.pos.z - r.z;
        if (dx * dx + dz * dz < 4.8) {
          p.respawnTimer = p.kind === 'bubble' ? 5.5 : 7.0;
          p.mesh.visible = false;
          if (p.kind === 'fish') {
            r.zoomies = Math.min(100, r.zoomies + 22);
            if (r.isPlayer) soundEngine.playFish();
          } else if (p.kind === 'bubble' && !r.item) {
            r.item = pickRandomItem(r.rank, this.racers.length);
            if (r.isPlayer) {
              soundEngine.playBubble();
              const itemCfg = ITEM_MAP[r.item];
              this.showBanner(`ITEM: ${itemCfg.name.toUpperCase()}`, itemCfg.color, 1.3);
            }
          }
        }
      }
    }

    r.mesh.root.position.set(r.x, r.y, r.z);
    r.mesh.root.rotation.y = r.rotY;
    const dashRollAngle = r.dashRollTimer > 0 ? ((0.45 - r.dashRollTimer) / 0.45) * Math.PI * 2 : 0;
    r.mesh.updateAnimation(dt, r.speed, r.steer, r.airborne, r.stuntSpin, dashRollAngle, Math.max(0, r.y - surfaceY), {
      zoomies: r.zoomiesActive || r.landingBoostTimer > 0,
      catnip: r.catnipTimer > 0,
      shield: r.hasShield,
      stunned: r.slowTimer > 0 || r.vacuumTimer > 0,
      clawFlash: r.clawFlash,
      laserTime: r.laserTimer
    });
  }

  private stepRemoteRacer(r: RacerEntity, dt: number): void {
    if (!this.track) return;
    if (r.clawFlash > 0) r.clawFlash = Math.max(0, r.clawFlash - dt);
    if (r.slowTimer > 0) r.slowTimer = Math.max(0, r.slowTimer - dt);
    if (r.laserTimer > 0) r.laserTimer = Math.max(0, r.laserTimer - dt);

    const age = Math.min(0.35, Math.max(0, (performance.now() - r.remoteLastTs) / 1000));
    const predX = r.remoteTargetX + r.remoteVx * age;
    const predY = r.remoteTargetY + r.remoteVy * age * 0.5;
    const predZ = r.remoteTargetZ + r.remoteVz * age;

    const blend = Math.min(1, dt * 14);
    r.x += (predX - r.x) * blend;
    r.y += (predY - r.y) * blend;
    r.z += (predZ - r.z) * blend;

    let dRot = r.remoteRotY - r.rotY;
    while (dRot > Math.PI) dRot -= Math.PI * 2;
    while (dRot < -Math.PI) dRot += Math.PI * 2;
    r.rotY += dRot * blend;

    r.speed = Math.hypot(r.remoteVx, r.remoteVz);
    r.totalProgress = (r.lap - 1) * this.track.totalLength + r.s;

    const proj = this.track.projectPosition(r.x, r.z, r.s);
    const heightAbove = Math.max(0, r.y - proj.groundY);

    r.mesh.root.position.set(r.x, r.y, r.z);
    r.mesh.root.rotation.y = r.rotY;
    r.mesh.updateAnimation(dt, r.speed, dRot * 2, heightAbove > 0.5, 0, 0, heightAbove, {
      zoomies: r.zoomiesActive,
      catnip: r.catnipTimer > 0,
      shield: r.hasShield,
      stunned: r.slowTimer > 0,
      clawFlash: r.clawFlash,
      laserTime: r.laserTimer
    });
  }

  private signedDeltaS(prevS: number, currS: number, totalLen: number): number {
    let d = currS - prevS;
    if (d < -totalLen * 0.5) d += totalLen;
    if (d > totalLen * 0.5) d -= totalLen;
    return d;
  }

  private resolveRacerCollisions(): void {
    const minDist = 2.05;
    for (let i = 0; i < this.racers.length; i++) {
      for (let j = i + 1; j < this.racers.length; j++) {
        const a = this.racers[i];
        const b = this.racers[j];
        if (Math.abs(a.y - b.y) > 1.8) continue;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.01 && d < minDist) {
          const push = (minDist - d) * 0.5;
          const nx = dx / d;
          const nz = dz / d;
          if (!a.isRemote) {
            a.x -= nx * push;
            a.z -= nz * push;
          }
          if (!b.isRemote) {
            b.x += nx * push;
            b.z += nz * push;
          }
        }
      }
    }
  }

  private triggerClawSwipe(attacker: RacerEntity, fromRemote: boolean): void {
    const catCfg = getCatConfig(attacker.catId);
    attacker.clawCooldown = 2.5;
    attacker.clawFlash = 0.28;
    if (attacker.isPlayer) {
      this.localClawSeq += 1;
      soundEngine.playClaw();
    }

    const reach = 4.8 + catCfg.stats.claw * 0.18;
    let hitAnyone = false;
    for (const target of this.racers) {
      if (target.id === attacker.id || target.finished) continue;
      if (fromRemote && !target.isPlayer) continue;
      const dist = Math.hypot(target.x - attacker.x, target.z - attacker.z);
      if (dist <= reach) {
        hitAnyone = true;
        this.applyHit(target, 0.65, 1.5, 'MEOW! Kena Cakar Lawan!');
      }
    }

    if (hitAnyone && attacker.isPlayer) {
      soundEngine.playMeow();
      this.showBanner('CAKAR TELAK! MEOW!', '#f97316', 1.2);
      for (let k = 0; k < 5; k++) {
        this.spawnParticle(
          attacker.x + Math.sin(attacker.rotY) * 1.6,
          attacker.y + 1.2,
          attacker.z + Math.cos(attacker.rotY) * 1.6,
          0xf97316,
          0.32,
          0.38,
          (Math.random() - 0.5) * 7,
          3.2,
          (Math.random() - 0.5) * 7
        );
      }
    }
  }

  private applyHit(target: RacerEntity, slowFactor: number, duration: number, victimMsg: string): void {
    if (target.catnipTimer > 0) return;
    if (target.hasShield) {
      target.hasShield = false;
      if (target.isPlayer) {
        soundEngine.playShieldBlock();
        this.showBanner('Kardus Menahan Serangan!', '#d97706', 1.3);
      }
      return;
    }

    target.slowFactor = Math.min(target.slowFactor, slowFactor);
    target.slowTimer = Math.max(target.slowTimer, duration);
    target.speed *= slowFactor;

    if (target.isPlayer) {
      soundEngine.playMeow();
      this.showBanner(victimMsg, '#ef4444', 1.4);
    }
  }

  private triggerItem(user: RacerEntity, item: ItemId, fromRemote: boolean): void {
    if (!this.track) return;
    if (user.isPlayer) {
      this.localItemSeq += 1;
      this.localLastItemType = item;
      soundEngine.playItemUse();
    }

    switch (item) {
      case 'catnip_turbo': {
        user.catnipTimer = 3.0;
        user.slowTimer = 0;
        user.slowFactor = 1;
        if (user.isPlayer) {
          soundEngine.playZoomies();
          this.showBanner('CATNIP TURBO! KEBAL 3 DETIK!', '#22c55e', 1.6);
        }
        break;
      }

      case 'kardus_pelindung': {
        user.hasShield = true;
        if (user.isPlayer) {
          this.showBanner('KARDUS PELINDUNG AKTIF!', '#d97706', 1.4);
        }
        break;
      }

      case 'bola_benang': {
        const mesh = voxelRes.makeBox(1.2, 1.2, 1.2, 0xec4899, user.x, user.y + 0.85, user.z, 0xdb2777);
        this.scene.add(mesh);
        const proj = this.track.projectPosition(user.x, user.z, user.s);
        this.effects.push({
          kind: 'yarn',
          ownerId: user.id,
          mesh,
          x: user.x,
          y: user.y + 0.85,
          z: user.z,
          s: proj.s + 2.4,
          lateral: proj.lateral,
          speed: 74,
          life: 4.0,
          maxLife: 4.0
        });
        break;
      }

      case 'tulang_ikan': {
        const group = new THREE.Group();
        group.add(voxelRes.makeBox(1.6, 0.25, 0.36, 0xf8fafc, 0, 0.22, 0));
        group.add(voxelRes.makeBox(0.32, 0.25, 0.95, 0x38bdf8, -0.42, 0.22, 0));
        group.add(voxelRes.makeBox(0.32, 0.25, 0.95, 0x38bdf8, 0.42, 0.22, 0));
        const bx = user.x - Math.sin(user.rotY) * 2.8;
        const bz = user.z - Math.cos(user.rotY) * 2.8;
        group.position.set(bx, user.y, bz);
        this.scene.add(group);
        this.effects.push({
          kind: 'fishbone',
          ownerId: user.id,
          mesh: group,
          x: bx,
          y: user.y,
          z: bz,
          s: user.s,
          lateral: 0,
          speed: 0,
          life: 16,
          maxLife: 16
        });
        break;
      }

      case 'laser_pointer': {
        let bestTarget: RacerEntity | null = null;
        let bestDelta = 75;
        for (const other of this.racers) {
          if (other.id === user.id || other.finished) continue;
          const ds = this.signedDeltaS(user.s, other.s, this.track.totalLength);
          if (ds > 2 && ds < bestDelta) {
            bestDelta = ds;
            bestTarget = other;
          }
        }
        if (bestTarget && (!fromRemote || bestTarget.isPlayer)) {
          if (bestTarget.catnipTimer <= 0) {
            if (bestTarget.hasShield) {
              bestTarget.hasShield = false;
              if (bestTarget.isPlayer) soundEngine.playShieldBlock();
            } else {
              bestTarget.laserTimer = 2.2;
              if (bestTarget.isPlayer) {
                soundEngine.playMeow();
                this.showBanner('Terdistraksi Laser Merah!', '#ef4444', 1.5);
              }
            }
          }
          if (user.isPlayer) {
            this.showBanner(`Laser mengenai ${bestTarget.name}!`, '#ef4444', 1.3);
          }
        }
        break;
      }

      case 'semprotan_air': {
        const ring = voxelRes.makeBox(2.4, 0.7, 2.4, 0x06b6d4, user.x, user.y + 0.6, user.z, 0x0891b2, 0.55);
        this.scene.add(ring);
        this.effects.push({
          kind: 'water_wave',
          ownerId: user.id,
          mesh: ring,
          x: user.x,
          y: user.y + 0.6,
          z: user.z,
          s: user.s,
          lateral: 0,
          speed: 0,
          life: 0.55,
          maxLife: 0.55
        });

        for (const other of this.racers) {
          if (other.id === user.id || other.finished) continue;
          if (fromRemote && !other.isPlayer) continue;
          const dist = Math.hypot(other.x - user.x, other.z - user.z);
          if (dist < 12.5) {
            this.applyHit(other, 0.62, 1.8, 'Basah Kena Semprotan Air!');
          }
        }
        break;
      }

      case 'vacuum_cleaner': {
        const leader = this.racers.find((r) => r.rank === 1 && r.id !== user.id) ?? this.racers[0];
        if (!leader) break;

        const vac = new THREE.Group();
        vac.add(voxelRes.makeBox(1.5, 1.05, 1.9, 0x8b5cf6, 0, 0.9, 0, 0x6d28d9));
        vac.add(voxelRes.makeBox(0.55, 0.55, 1.25, 0xe2e8f0, 0, 0.7, 1.25));
        vac.position.set(user.x, user.y + 0.8, user.z);
        this.scene.add(vac);

        this.effects.push({
          kind: 'vacuum',
          ownerId: user.id,
          mesh: vac,
          x: user.x,
          y: user.y + 0.8,
          z: user.z,
          s: user.s + 2,
          lateral: 0,
          speed: 95,
          life: 6.5,
          maxLife: 6.5,
          targetId: leader.id
        });
        if (user.isPlayer) {
          this.showBanner(`Vacuum mengejar ${leader.name}!`, '#a855f7', 1.5);
        }
        break;
      }
    }
  }

  private stepEffects(dt: number): void {
    if (!this.track) return;

    for (let i = this.effects.length - 1; i >= 0; i--) {
      const eff = this.effects[i];
      eff.life -= dt;

      if (eff.kind === 'yarn') {
        eff.s = this.track.wrapS(eff.s + eff.speed * dt);
        const sample = this.track.getSampleAtS(eff.s);
        const pos = sample.pos.clone().addScaledVector(sample.right, eff.lateral);
        eff.x = pos.x;
        eff.y = pos.y + 0.85;
        eff.z = pos.z;
        eff.mesh.position.set(eff.x, eff.y, eff.z);
        eff.mesh.rotation.x += dt * 10;

        for (const r of this.racers) {
          if (r.id === eff.ownerId || r.finished) continue;
          if (Math.hypot(r.x - eff.x, r.z - eff.z) < 2.6) {
            this.applyHit(r, 0.55, 2.1, 'Terlilit Bola Benang!');
            eff.life = 0;
            break;
          }
        }
      } else if (eff.kind === 'fishbone') {
        eff.mesh.rotation.y += dt * 1.2;
        for (const r of this.racers) {
          if (r.finished) continue;
          if (r.id === eff.ownerId && eff.maxLife - eff.life < 0.8) continue;
          if (Math.hypot(r.x - eff.x, r.z - eff.z) < 2.2 && Math.abs(r.y - eff.y) < 1.2) {
            this.applyHit(r, 0.52, 1.8, 'Terpeleset Tulang Ikan!');
            eff.life = 0;
            break;
          }
        }
      } else if (eff.kind === 'water_wave') {
        const t = 1 - eff.life / eff.maxLife;
        const scale = 2.6 + t * 20;
        eff.mesh.scale.set(scale, 0.65, scale);
      } else if (eff.kind === 'vacuum') {
        const target = this.racers.find((r) => r.id === eff.targetId);
        if (target) {
          const dx = target.x - eff.x;
          const dz = target.z - eff.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 2.8) {
            if (target.catnipTimer <= 0) {
              if (target.hasShield) {
                target.hasShield = false;
                if (target.isPlayer) soundEngine.playShieldBlock();
              } else {
                target.vacuumTimer = 2.2;
                target.speed *= 0.5;
                if (target.isPlayer) {
                  soundEngine.playMeow();
                  this.showBanner('Tersedot Vacuum Cleaner!', '#a855f7', 1.6);
                }
              }
            }
            eff.life = 0;
          } else {
            eff.x += (dx / dist) * eff.speed * dt;
            eff.z += (dz / dist) * eff.speed * dt;
            eff.y = target.y + 1.0;
            eff.mesh.position.set(eff.x, eff.y, eff.z);
            eff.mesh.rotation.y = Math.atan2(dx, dz);
          }
        }
      }

      if (eff.life <= 0) {
        this.scene.remove(eff.mesh);
        this.effects.splice(i, 1);
      }
    }
  }

  private updateRankings(): void {
    const sorted = [...this.racers].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.totalProgress - a.totalProgress;
    });
    sorted.forEach((r, idx) => {
      r.rank = idx + 1;
    });
  }

  private updateCamera(dt: number): void {
    const player = this.getLocalPlayer();
    if (!player) return;

    const backDist = 11.2;
    const height = 5.6;
    // Sedikit pergeseran lateral saat berbelok agar tikungan di depan terlihat luas
    const sideShift = -player.steer * 1.4;
    const rightX = Math.cos(player.rotY);
    const rightZ = -Math.sin(player.rotY);

    const targetX = player.x - Math.sin(player.rotY) * backDist + rightX * sideShift;
    const targetY = player.y + height;
    const targetZ = player.z - Math.cos(player.rotY) * backDist + rightZ * sideShift;

    const smooth = 1 - Math.exp(-6.2 * dt);
    this.camPos.x += (targetX - this.camPos.x) * smooth;
    this.camPos.y += (targetY - this.camPos.y) * smooth;
    this.camPos.z += (targetZ - this.camPos.z) * smooth;

    const lookX = player.x + Math.sin(player.rotY) * 8.5;
    const lookY = player.y + 1.85;
    const lookZ = player.z + Math.cos(player.rotY) * 8.5;
    this.camLook.x += (lookX - this.camLook.x) * (1 - Math.exp(-8.8 * dt));
    this.camLook.y += (lookY - this.camLook.y) * (1 - Math.exp(-8.8 * dt));
    this.camLook.z += (lookZ - this.camLook.z) * (1 - Math.exp(-8.8 * dt));

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    const boosting = player.zoomiesActive || player.catnipTimer > 0 || player.landingBoostTimer > 0;
    const targetFov = boosting ? 72 : 62;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 5.5);
      this.camera.updateProjectionMatrix();
    }
  }

  private emitHud(): void {
    const player = this.getLocalPlayer();
    if (!player || !this.track) return;

    const proj = this.track.projectPosition(player.x, player.z, player.s);
    const fwdDot = Math.sin(player.rotY) * proj.tangent.x + Math.cos(player.rotY) * proj.tangent.z;
    const wrongWay = this.countdownTimer <= 0 && !player.finished && player.speed > 5 && fwdDot < -0.35;

    const racersInfo: RacerHudInfo[] = [...this.racers]
      .sort((a, b) => a.rank - b.rank)
      .map((r) => ({
        id: r.id,
        name: r.name,
        catId: r.catId,
        rank: r.rank,
        lap: Math.min(r.lap, this.track!.config.laps),
        totalLaps: this.track!.config.laps,
        finished: r.finished,
        finishTime: r.finishTime,
        isPlayer: r.isPlayer
      }));

    const minimapRacers = this.racers.map((r) => {
      const pt = this.track!.normalizeToMinimap(r.x, r.z);
      return {
        x: pt.x,
        y: pt.y,
        color: r.isPlayer ? '#facc15' : getCatConfig(r.catId).cssColor,
        isPlayer: r.isPlayer
      };
    });

    const mpWaitingFinishers =
      this.raceConfig?.mode === 'multiplayer' && player.finished && !this.raceFinished
        ? Math.max(
            0,
            this.getRequiredFinishers(this.racers.length) -
              this.racers.filter((r) => r.finished).length
          )
        : 0;

    this.onHudUpdate({
      rank: player.rank,
      totalRacers: this.racers.length,
      lap: Math.min(player.lap, this.track.config.laps),
      totalLaps: this.track.config.laps,
      speedKmh: Math.max(0, Math.round(player.speed * 2.4)),
      autoRun: this.playerAutoRun || (this.isTouchDevice() && !this.prevDownInput && this.countdownTimer <= 0 && !player.finished),
      zoomies: Math.round(player.zoomies),
      zoomiesActive: player.zoomiesActive || player.catnipTimer > 0,
      item: player.item,
      clawCooldown: Number(player.clawCooldown.toFixed(1)),
      clawReady: player.clawCooldown <= 0,
      hasShield: player.hasShield,
      catnipTimer: Number(player.catnipTimer.toFixed(1)),
      countdown: this.countdownTimer > 0 ? Math.ceil(this.countdownTimer) : -1,
      raceTime: this.raceTime,
      bannerText: this.bannerText,
      bannerColor: this.bannerColor,
      wrongWay,
      racers: racersInfo,
      minimapPoints: this.track.minimapPoints,
      minimapRacers,
      mpWaitingFinishers
    });
  }

  private emitRaceResult(): void {
    const player = this.getLocalPlayer();
    if (!player || !this.raceConfig || !this.track) return;

    const standings: RacerHudInfo[] = [...this.racers]
      .sort((a, b) => a.rank - b.rank)
      .map((r) => ({
        id: r.id,
        name: r.name,
        catId: r.catId,
        rank: r.rank,
        lap: Math.min(r.lap, this.track!.config.laps),
        totalLaps: this.track!.config.laps,
        finished: r.finished,
        finishTime: r.finished ? r.finishTime : this.raceTime + (r.rank - player.rank) * 1.4,
        isPlayer: r.isPlayer
      }));

    const won = this.racers.length <= 2 ? player.rank === 1 : player.rank <= 3;

    const result: RaceResult = {
      mode: this.raceConfig.mode,
      trackIndex: this.raceConfig.trackIndex,
      arcadeLevel: this.raceConfig.arcadeLevel,
      playerRank: player.rank,
      totalRacers: this.racers.length,
      finishTime: player.finished ? player.finishTime : this.raceTime,
      won,
      standings,
      unlockedNextLevel: false
    };

    this.enterPodiumScene(result);
    this.onRaceFinish(result);
  }

  /**
   * Membangun panggung Podium Juara 1, 2, dan 3 dalam 3D Voxel lengkap dengan konfeti & animasi kalah!
   */
  private enterPodiumScene(result: RaceResult): void {
    const trackCfg = getTrackConfig(result.trackIndex);
    this.clearRace();
    this.clearTrackPreview();
    this.scene.remove(this.menuGroup);
    this.clearPodium();

    this.mode = 'podium';
    this.paused = false;
    this.podiumTime = 0;
    this.podiumWon = result.won;

    const isNight = trackCfg.theme === 'gang_neon' || trackCfg.theme === 'pasar_malam';
    this.scene.background = new THREE.Color(trackCfg.skyColor);
    this.scene.fog = new THREE.Fog(trackCfg.fogColor, 42, 165);
    this.hemiLight.intensity = 1.0;
    this.dirLight.color.setHex(0xfffbeb);

    this.podiumGroup.add(voxelRes.makeSkyDome(trackCfg.skyColor, trackCfg.fogColor, isNight, 180));

    // Lantai panggung kotak-kotak balap & pelangi kemenangan
    const checkTex = voxelRes.getCheckeredTexture().clone();
    checkTex.repeat.set(8, 8);
    checkTex.needsUpdate = true;
    const floor = new THREE.Mesh(voxelRes.unitBox, new THREE.MeshLambertMaterial({ map: checkTex }));
    floor.scale.set(28, 1.0, 22);
    floor.position.set(0, -0.5, 0);
    this.podiumGroup.add(floor);

    if (result.won) {
      const rainbow = voxelRes.makeVoxelRainbow(1.0);
      rainbow.position.set(0, -2, -26);
      this.podiumGroup.add(rainbow);
    }

    // Blok Podium Juara 1 (Emas, tengah), 2 (Perak, kiri), 3 (Perunggu, kanan)
    const slots = [
      { rank: 1, x: 0, h: 3.0, col: 0xfacc15, trim: 0xca8a04 },
      { rank: 2, x: -4.2, h: 2.0, col: 0xe2e8f0, trim: 0x94a3b8 },
      { rank: 3, x: 4.2, h: 1.35, col: 0xd97706, trim: 0x92400e }
    ];

    for (const s of slots) {
      this.podiumGroup.add(voxelRes.makeTexturedBox(3.5, s.h, 3.5, s.col, s.x, s.h * 0.5, 0, 10));
      this.podiumGroup.add(voxelRes.makeBox(3.8, 0.25, 3.8, s.trim, s.x, s.h + 0.05, 0));
      // Plat angka depan podium
      const numCanvas = document.createElement('canvas');
      numCanvas.width = 64;
      numCanvas.height = 64;
      const nCtx = numCanvas.getContext('2d');
      if (nCtx) {
        nCtx.fillStyle = '#0f172a';
        nCtx.fillRect(0, 0, 64, 64);
        nCtx.strokeStyle = '#ffffff';
        nCtx.lineWidth = 4;
        nCtx.strokeRect(4, 4, 56, 56);
        nCtx.fillStyle = s.rank === 1 ? '#facc15' : s.rank === 2 ? '#f8fafc' : '#fb923c';
        nCtx.font = 'bold 42px "Silkscreen", monospace';
        nCtx.textAlign = 'center';
        nCtx.textBaseline = 'middle';
        nCtx.fillText(String(s.rank), 32, 35);
      }
      const nTex = new THREE.CanvasTexture(numCanvas);
      const badge = new THREE.Mesh(voxelRes.unitBox, new THREE.MeshBasicMaterial({ map: nTex }));
      badge.scale.set(1.3, 1.3, 0.12);
      badge.position.set(s.x, s.h * 0.55, 1.78);
      this.podiumGroup.add(badge);

      // Tempatkan pembalap Juara 1, 2, 3 di atas podium!
      const racerInfo = result.standings.find((st) => st.rank === s.rank);
      if (racerInfo) {
        const isLocalLoserIn2P = result.totalRacers <= 2 && racerInfo.isPlayer && !result.won;
        const mesh = new CatMesh(getCatConfig(racerInfo.catId), racerInfo.name);
        mesh.root.position.set(s.x, s.h + 0.18, 0);
        this.podiumGroup.add(mesh.root);
        this.podiumRacers.push({ mesh, rank: s.rank, isDefeated: isLocalLoserIn2P });
      }
    }

    // Jika pemain lokal kalah / di luar podium (rank 4+), tampilkan kucingnya bersedih di samping podium!
    const localInfo = result.standings.find((st) => st.isPlayer);
    if (localInfo && !result.won && !this.podiumRacers.some((p) => p.rank === localInfo.rank)) {
      const sadMesh = new CatMesh(getCatConfig(localInfo.catId), localInfo.name);
      sadMesh.root.position.set(8.2, 0.05, 1.4);
      sadMesh.root.rotation.y = -0.45;
      this.podiumGroup.add(sadMesh.root);
      this.podiumRacers.push({ mesh: sadMesh, rank: localInfo.rank, isDefeated: true });
    }

    // Pilar panggung & penonton bersorak di belakang
    for (const px of [-7.5, 7.5]) {
      this.podiumGroup.add(voxelRes.makeBox(1.1, 7.2, 1.1, 0x334155, px, 3.6, -4.5));
      this.podiumGroup.add(voxelRes.makeBox(1.6, 1.0, 1.6, 0xfacc15, px, 7.4, -4.5, 0xf59e0b));
    }
    const specColors = [0xf97316, 0x38bdf8, 0xfacc15, 0xec4899, 0x4ade80, 0xa78bfa];
    for (let i = 0; i < 12; i++) {
      const sx = -10.5 + i * 1.9;
      const spec = voxelRes.makeBox(1.0, 1.6, 1.0, specColors[i % specColors.length], sx, 0.8, -5.8 - (i % 2) * 1.2);
      this.podiumGroup.add(spec);
      this.podiumSpectators.push({ mesh: spec, phase: i * 0.7, baseY: 0.8 });
    }

    // Konfeti Voxel warna-warni berjatuhan!
    const confCols = [0xfacc15, 0xef4444, 0x38bdf8, 0x4ade80, 0xec4899, 0xa855f7, 0xffffff];
    const confCount = result.won ? 64 : 20;
    for (let i = 0; i < confCount; i++) {
      const m = voxelRes.makeBox(0.32, 0.32, 0.14, confCols[i % confCols.length], 0, 0, 0, confCols[i % confCols.length]);
      m.position.set((Math.random() - 0.5) * 20, 2 + Math.random() * 14, (Math.random() - 0.5) * 10);
      this.podiumGroup.add(m);
      this.podiumConfetti.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 1.4,
        vy: -2.0 - Math.random() * 2.5,
        vz: (Math.random() - 0.5) * 1.2,
        rot: (Math.random() - 0.5) * 6
      });
    }

    this.scene.add(this.podiumGroup);
  }

  private updatePodium(dt: number): void {
    this.podiumTime += dt;

    for (const p of this.podiumRacers) {
      if (p.isDefeated) {
        p.mesh.updateDefeat(dt);
      } else {
        p.mesh.updateVictory(dt, p.rank);
      }
    }

    for (const sp of this.podiumSpectators) {
      const amp = this.podiumWon ? 0.65 : 0.25;
      sp.mesh.position.y = sp.baseY + Math.abs(Math.sin(this.podiumTime * 5.2 + sp.phase)) * amp;
    }

    for (const c of this.podiumConfetti) {
      c.mesh.position.x += c.vx * dt;
      c.mesh.position.y += c.vy * dt;
      c.mesh.position.z += c.vz * dt;
      c.mesh.rotation.x += c.rot * dt;
      c.mesh.rotation.z += c.rot * dt;
      if (c.mesh.position.y < 0.2) {
        c.mesh.position.y = 14 + Math.random() * 3;
        c.mesh.position.x = (Math.random() - 0.5) * 20;
      }
    }

    // Kamera sinematik lembut di atas-depan podium (agar tidak tertutup panel hasil di bawah!)
    const sway = Math.sin(this.podiumTime * 0.48) * 3.4;
    this.camera.fov = 52;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(sway, 5.6, 13.8);
    this.camera.lookAt(0, 1.85, 0);
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.clearRace();
    this.clearPodium();
    this.renderer.dispose();
  }
}
