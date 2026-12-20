export type CatId =
  | 'oyen'
  | 'tuxedo'
  | 'sphynx'
  | 'persia'
  | 'calico'
  | 'kampung'
  | 'rocky'
  | 'dora'
  | 'gery'
  | 'meowth'
  | 'garfield'
  | 'turbo'
  | 'tom'
  | 'kurama'
  | 'ojiisan'
  | 'sadaharu'
  | 'gumbal'
  | 'kitty';

export type Difficulty = 'MUDAH' | 'SEDANG' | 'SULIT';

export type GameMode = 'arcade' | 'classic' | 'multiplayer';

export type ItemId =
  | 'bola_benang'
  | 'tulang_ikan'
  | 'catnip_turbo'
  | 'laser_pointer'
  | 'semprotan_air'
  | 'kardus_pelindung'
  | 'vacuum_cleaner';

export type TrackTheme =
  | 'komplek'
  | 'pasar_ikan'
  | 'atap_genteng'
  | 'taman_kota'
  | 'dapur'
  | 'gang_neon'
  | 'pelabuhan'
  | 'pantai'
  | 'hutan_bambu'
  | 'pasar_malam'
  | 'gudang_kardus'
  | 'salju'
  | 'jembatan'
  | 'istana'
  | 'grand_prix';

export interface CatStats {
  speed: number;        // 1 - 10
  acceleration: number; // 1 - 10
  claw: number;         // 1 - 10
  handling: number;     // 1 - 10
}

export interface CatConfig {
  id: CatId;
  name: string;
  tagline: string;
  primaryColor: number;
  secondaryColor: number;
  accentColor: number;
  bellyColor: number;
  eyeColor: number;
  collarColor: number;
  earScale: number;
  fluffy: boolean;
  striped: boolean;
  spotted: boolean;
  stats: CatStats;
  cssColor: string;
}

export interface ItemConfig {
  id: ItemId;
  name: string;
  shortDesc: string;
  icon: string;
  color: string;
}

export interface TrackPoint2D {
  x: number;
  z: number;
  y?: number;
}

export interface TrackConfig {
  id: string;
  level: number; // 1..15
  name: string;
  subtitle: string;
  theme: TrackTheme;
  laps: number;
  roadWidth: number;
  skyColor: number;
  fogColor: number;
  groundColor: number;
  roadColor: number;
  curbColorA: number;
  curbColorB: number;
  accentColor: number;
  ambientIntensity: number;
  sunColor: number;
  aiDifficulty: Difficulty;
  controlPoints: TrackPoint2D[];
  rampFractions: number[]; // normalized 0..1 along track
}

export interface RaceConfig {
  mode: GameMode;
  trackIndex: number; // 0..14
  playerCat: CatId;
  racerCount: number; // 2..6
  difficulty: Difficulty;
  arcadeLevel?: number; // 1..15
  multiplayer?: {
    roomCode: string;
    localPlayerId: string;
    isHost: boolean;
    players: MultiplayerPlayer[];
  };
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jump: boolean;
  zoomies: boolean;
  claw: boolean;
  item: boolean;
}

export interface RacerHudInfo {
  id: string;
  name: string;
  catId: CatId;
  rank: number;
  lap: number;
  totalLaps: number;
  finished: boolean;
  finishTime: number;
  isPlayer: boolean;
}

export interface HudSnapshot {
  rank: number;
  totalRacers: number;
  lap: number;
  totalLaps: number;
  speedKmh: number;
  autoRun: boolean;
  zoomies: number; // 0..100
  zoomiesActive: boolean;
  item: ItemId | null;
  clawCooldown: number; // 0..2.5
  clawReady: boolean;
  hasShield: boolean;
  catnipTimer: number;
  countdown: number; // 3,2,1,0,-1
  raceTime: number;
  bannerText: string;
  bannerColor: string;
  wrongWay: boolean;
  racers: RacerHudInfo[];
  minimapPoints: Array<{ x: number; y: number }>;
  minimapRacers: Array<{ x: number; y: number; color: string; isPlayer: boolean }>;
  mpWaitingFinishers: number; // >0 ketika sudah finis & menunggu pemain lain di multiplayer
}

export interface RaceResult {
  mode: GameMode;
  trackIndex: number;
  arcadeLevel?: number;
  playerRank: number;
  totalRacers: number;
  finishTime: number;
  won: boolean;
  standings: RacerHudInfo[];
  unlockedNextLevel: boolean;
}

export type RoomStatus = 'waiting' | 'lobby' | 'playing' | 'finished';

export interface MultiplayerPlayer {
  id: string;
  name: string;
  catId: CatId;
  ready: boolean;
  isHost: boolean;
  joinedAt: number;
  lastSeen: number;
}

export interface MultiplayerRoom {
  code: string;
  name: string;
  hostId: string;
  hostName: string;
  isPublic: boolean;
  status: RoomStatus;
  trackIndex: number;
  maxPlayers: number;
  createdAt: number;
  updatedAt: number;
  emptySince?: number;
  raceStartAt: number;
  finishedAt?: number;
  finalStandings?: RacerHudInfo[] | null;
  players: Record<string, MultiplayerPlayer>;
}

export interface SyncPlayerPacket {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rotY: number;
  s: number;
  lap: number;
  finished: boolean;
  finishTime: number;
  zoomies: boolean;
  catnip: boolean;
  shield: boolean;
  stun: boolean;
  clawSeq: number;
  itemSeq: number;
  itemType: string;
  ts: number;
}

export interface ArcadeProgress {
  highestUnlocked: number; // 1..15
  completedLevels: Record<number, { bestRank: number; bestTime: number }>;
  selectedCat: CatId;
}
