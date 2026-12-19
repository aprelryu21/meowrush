import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import {
  getDatabase,
  Database,
  ref,
  set,
  update,
  get,
  remove,
  onValue,
  off,
  onDisconnect,
  runTransaction,
  DataSnapshot
} from 'firebase/database';
import {
  CatId,
  MultiplayerPlayer,
  MultiplayerRoom,
  SyncPlayerPacket
} from '../types';
import { getSavedPlayerName, savePlayerName } from '../storage/ProgressStore';

const DB_URL =
  import.meta.env.VITE_FIREBASE_DATABASE_URL ||
  'https://portalgame-47247-default-rtdb.asia-southeast1.firebasedatabase.app';

const FIREBASE_CONFIG = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyPortalGamePublicClientKey',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'portalgame-47247.firebaseapp.com',
  databaseURL: DB_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'portalgame-47247',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'portalgame-47247.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '000000000000',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:000000000000:web:meowrush'
};

// Node akar terpisah dari NISKALA
const ROOT_ROOMS = 'meowrush_rooms';
const ROOT_SYNC = 'meowrush_sync';
const ROOT_META_SEQ = 'meowrush_meta/playerSeq';

const ONE_HOUR_MS = 60 * 60 * 1000;
const RECONNECT_GRACE_MS = 5000;

/**
 * Pastikan tidak pernah ada nilai `undefined` yang ditulis ke Firebase RTDB.
 */
function sanitizeForFirebase<T>(value: T): T {
  if (value === undefined) return null as unknown as T;
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.map((v) => sanitizeForFirebase(v)) as unknown as T;
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    out[k] = v === undefined ? null : sanitizeForFirebase(v);
  }
  return out as T;
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function generatePlayerId(): string {
  return 'p_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export class FirebaseMultiplayer {
  private app: FirebaseApp | null = null;
  private db: Database | null = null;
  public readonly playerId: string;
  public playerName = 'APRELRYU-001';
  public isOnline = false;

  private currentRoomCode: string | null = null;
  private currentRoom: MultiplayerRoom | null = null;
  private isHost = false;

  private publicRoomsListener: (() => void) | null = null;
  private roomListener: (() => void) | null = null;
  private syncListener: (() => void) | null = null;
  private reconnectTimer: number | null = null;

  private onConnectionChange?: (online: boolean, reconnecting: boolean) => void;

  constructor(onConnectionChange?: (online: boolean, reconnecting: boolean) => void) {
    this.playerId = generatePlayerId();
    this.onConnectionChange = onConnectionChange;

    try {
      this.app = getApps().length > 0 ? getApps()[0] : initializeApp(FIREBASE_CONFIG);
      this.db = getDatabase(this.app, DB_URL);
      this.watchConnection();
    } catch {
      this.isOnline = false;
    }
  }

  private watchConnection(): void {
    if (!this.db) return;
    const connRef = ref(this.db, '.info/connected');
    onValue(connRef, (snap) => {
      const connected = Boolean(snap.val());
      if (connected) {
        if (this.reconnectTimer !== null) {
          window.clearTimeout(this.reconnectTimer);
          this.reconnectTimer = null;
        }
        this.isOnline = true;
        this.onConnectionChange?.(true, false);
        // Re-register onDisconnect jika sedang di dalam room saat sinyal pulih
        if (this.currentRoomCode) {
          this.setupDisconnectHandlers(this.currentRoomCode, this.isHost);
        }
      } else {
        // Masa tenggang reconnect 5 detik saat sinyal goyang
        this.onConnectionChange?.(true, true);
        if (this.reconnectTimer === null) {
          this.reconnectTimer = window.setTimeout(() => {
            this.reconnectTimer = null;
            this.isOnline = false;
            this.onConnectionChange?.(false, false);
          }, RECONNECT_GRACE_MS);
        }
      }
    });
  }

  public async ensureDefaultPlayerName(): Promise<string> {
    const saved = getSavedPlayerName();
    if (saved) {
      this.playerName = saved;
      return saved;
    }

    if (this.db) {
      try {
        const seqRef = ref(this.db, ROOT_META_SEQ);
        const result = await runTransaction(seqRef, (curr) => {
          const n = typeof curr === 'number' && Number.isFinite(curr) ? curr : 0;
          return n + 1;
        });
        const nextNum = Number(result.snapshot.val()) || 1;
        const formatted = `APRELRYU-${String(nextNum).padStart(3, '0')}`;
        this.playerName = formatted;
        savePlayerName(formatted);
        return formatted;
      } catch {
        // Fallback jika sedang offline
      }
    }

    const fallback = `APRELRYU-${String(Math.floor(1 + Math.random() * 99)).padStart(3, '0')}`;
    this.playerName = fallback;
    savePlayerName(fallback);
    return fallback;
  }

  public setPlayerName(name: string): void {
    const cleaned = name.trim().slice(0, 18) || this.playerName;
    this.playerName = cleaned;
    savePlayerName(cleaned);
  }

  public getCurrentRoom(): MultiplayerRoom | null {
    return this.currentRoom;
  }

  public getCurrentRoomCode(): string | null {
    return this.currentRoomCode;
  }

  public isLocalHost(): boolean {
    return this.isHost;
  }

  public subscribePublicRooms(onRooms: (rooms: MultiplayerRoom[]) => void): () => void {
    if (!this.db) {
      onRooms([]);
      return () => {};
    }
    this.unsubscribePublicRooms();

    const roomsRef = ref(this.db, ROOT_ROOMS);
    const handler = (snap: DataSnapshot) => {
      const val = snap.val() as Record<string, MultiplayerRoom> | null;
      const now = Date.now();
      const activePublic: MultiplayerRoom[] = [];

      if (val) {
        for (const [code, room] of Object.entries(val)) {
          if (!room) continue;
          const playersCount = room.players ? Object.keys(room.players).length : 0;
          const age = now - (room.updatedAt || room.createdAt || now);

          // Penghapusan Room Otomatis jika > 1 jam belum dimulai atau kosong
          if (
            (age > ONE_HOUR_MS && room.status !== 'playing') ||
            (playersCount === 0 && age > 15_000)
          ) {
            this.safeRemove(`${ROOT_ROOMS}/${code}`);
            this.safeRemove(`${ROOT_SYNC}/${code}`);
            continue;
          }

          if (room.isPublic && (room.status === 'waiting' || room.status === 'lobby') && playersCount < (room.maxPlayers || 6)) {
            activePublic.push({
              ...room,
              code,
              players: room.players || {}
            });
          }
        }
      }

      activePublic.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      onRooms(activePublic);
    };

    onValue(roomsRef, handler);
    this.publicRoomsListener = () => off(roomsRef, 'value', handler);
    return () => this.unsubscribePublicRooms();
  }

  public unsubscribePublicRooms(): void {
    if (this.publicRoomsListener) {
      this.publicRoomsListener();
      this.publicRoomsListener = null;
    }
  }

  public async createRoom(opts: {
    roomName: string;
    isPublic: boolean;
    catId: CatId;
    trackIndex: number;
  }): Promise<{ ok: boolean; code?: string; error?: string }> {
    if (!this.db) return { ok: false, error: 'Koneksi Firebase belum tersedia.' };

    const code = generateRoomCode();
    const now = Date.now();
    const player: MultiplayerPlayer = {
      id: this.playerId,
      name: this.playerName,
      catId: opts.catId,
      ready: true,
      isHost: true,
      joinedAt: now,
      lastSeen: now
    };

    const room: MultiplayerRoom = {
      code,
      name: (opts.roomName.trim() || `Room ${this.playerName}`).slice(0, 28),
      hostId: this.playerId,
      hostName: this.playerName,
      isPublic: Boolean(opts.isPublic),
      status: 'lobby',
      trackIndex: opts.trackIndex,
      maxPlayers: 6,
      createdAt: now,
      updatedAt: now,
      raceStartAt: 0,
      players: {
        [this.playerId]: player
      }
    };

    try {
      await set(ref(this.db, `${ROOT_ROOMS}/${code}`), sanitizeForFirebase(room));
      this.currentRoomCode = code;
      this.currentRoom = room;
      this.isHost = true;
      this.setupDisconnectHandlers(code, true);
      return { ok: true, code };
    } catch {
      return { ok: false, error: 'Gagal membuat room. Coba lagi.' };
    }
  }

  public async joinRoom(codeRaw: string, catId: CatId): Promise<{ ok: boolean; code?: string; error?: string }> {
    if (!this.db) return { ok: false, error: 'Koneksi Firebase belum tersedia.' };
    const code = codeRaw.trim().toUpperCase();
    if (code.length < 4) return { ok: false, error: 'Kode room tidak valid.' };

    try {
      const roomRef = ref(this.db, `${ROOT_ROOMS}/${code}`);
      const snap = await get(roomRef);
      if (!snap.exists()) {
        return { ok: false, error: `Room "${code}" tidak ditemukan.` };
      }

      const room = snap.val() as MultiplayerRoom;
      const players = room.players || {};
      const count = Object.keys(players).length;
      if (room.status === 'playing') {
        return { ok: false, error: 'Balapan di room ini sudah dimulai.' };
      }
      if (count >= (room.maxPlayers || 6) && !players[this.playerId]) {
        return { ok: false, error: 'Room sudah penuh (maksimal 6 pemain).' };
      }

      const now = Date.now();
      const player: MultiplayerPlayer = {
        id: this.playerId,
        name: this.playerName,
        catId,
        ready: false,
        isHost: false,
        joinedAt: now,
        lastSeen: now
      };

      await set(ref(this.db, `${ROOT_ROOMS}/${code}/players/${this.playerId}`), sanitizeForFirebase(player));
      await update(roomRef, sanitizeForFirebase({ updatedAt: now }));

      this.currentRoomCode = code;
      this.currentRoom = { ...room, players: { ...players, [this.playerId]: player } };
      this.isHost = room.hostId === this.playerId;
      this.setupDisconnectHandlers(code, this.isHost);
      return { ok: true, code };
    } catch {
      return { ok: false, error: 'Gagal bergabung ke room. Periksa koneksi internet.' };
    }
  }

  private setupDisconnectHandlers(code: string, isHost: boolean): void {
    if (!this.db) return;
    try {
      if (isHost) {
        onDisconnect(ref(this.db, `${ROOT_ROOMS}/${code}`)).remove();
        onDisconnect(ref(this.db, `${ROOT_SYNC}/${code}`)).remove();
      } else {
        onDisconnect(ref(this.db, `${ROOT_ROOMS}/${code}/players/${this.playerId}`)).remove();
        onDisconnect(ref(this.db, `${ROOT_SYNC}/${code}/${this.playerId}`)).remove();
      }
    } catch {
      // Ignore onDisconnect errors
    }
  }

  public subscribeRoom(
    code: string,
    onUpdate: (room: MultiplayerRoom | null) => void
  ): () => void {
    if (!this.db) return () => {};
    this.unsubscribeRoom();

    const roomRef = ref(this.db, `${ROOT_ROOMS}/${code}`);
    const handler = (snap: DataSnapshot) => {
      if (!snap.exists()) {
        this.currentRoom = null;
        onUpdate(null);
        return;
      }
      const data = snap.val() as MultiplayerRoom;
      data.players = data.players || {};
      this.currentRoom = data;
      this.isHost = data.hostId === this.playerId;
      onUpdate(data);
    };

    onValue(roomRef, handler);
    this.roomListener = () => off(roomRef, 'value', handler);
    return () => this.unsubscribeRoom();
  }

  public unsubscribeRoom(): void {
    if (this.roomListener) {
      this.roomListener();
      this.roomListener = null;
    }
  }

  public async updateMyCat(catId: CatId): Promise<void> {
    if (!this.db || !this.currentRoomCode) return;
    try {
      await update(
        ref(this.db, `${ROOT_ROOMS}/${this.currentRoomCode}/players/${this.playerId}`),
        sanitizeForFirebase({ catId, lastSeen: Date.now() })
      );
    } catch {
      // Ignore
    }
  }

  public async toggleReady(ready: boolean): Promise<void> {
    if (!this.db || !this.currentRoomCode) return;
    try {
      await update(
        ref(this.db, `${ROOT_ROOMS}/${this.currentRoomCode}/players/${this.playerId}`),
        sanitizeForFirebase({ ready: Boolean(ready), lastSeen: Date.now() })
      );
    } catch {
      // Ignore
    }
  }

  public async updateTrack(trackIndex: number): Promise<void> {
    if (!this.db || !this.currentRoomCode || !this.isHost) return;
    try {
      await update(
        ref(this.db, `${ROOT_ROOMS}/${this.currentRoomCode}`),
        sanitizeForFirebase({ trackIndex: Number(trackIndex), updatedAt: Date.now() })
      );
    } catch {
      // Ignore
    }
  }

  public async startRaceAsHost(): Promise<boolean> {
    if (!this.db || !this.currentRoomCode || !this.isHost) return false;
    try {
      await this.safeRemove(`${ROOT_SYNC}/${this.currentRoomCode}`);
      await update(
        ref(this.db, `${ROOT_ROOMS}/${this.currentRoomCode}`),
        sanitizeForFirebase({
          status: 'playing',
          raceStartAt: Date.now() + 800,
          updatedAt: Date.now()
        })
      );
      return true;
    } catch {
      return false;
    }
  }

  public async returnRoomToLobby(): Promise<void> {
    if (!this.db || !this.currentRoomCode || !this.isHost) return;
    try {
      await update(
        ref(this.db, `${ROOT_ROOMS}/${this.currentRoomCode}`),
        sanitizeForFirebase({
          status: 'lobby',
          raceStartAt: 0,
          updatedAt: Date.now()
        })
      );
    } catch {
      // Ignore
    }
  }

  /**
   * Pipelined update ~24Hz tanpa menunggu ACK agar tidak terjadi antrean lag.
   */
  public pushSyncPacket(packet: SyncPlayerPacket): void {
    if (!this.db || !this.currentRoomCode) return;
    try {
      const pRef = ref(this.db, `${ROOT_SYNC}/${this.currentRoomCode}/${this.playerId}`);
      set(pRef, sanitizeForFirebase(packet)).catch(() => {});
    } catch {
      // Never crash game loop on transient network error
    }
  }

  public subscribeSync(onPacket: (playerId: string, packet: SyncPlayerPacket) => void): () => void {
    if (!this.db || !this.currentRoomCode) return () => {};
    this.unsubscribeSync();

    const syncRef = ref(this.db, `${ROOT_SYNC}/${this.currentRoomCode}`);
    const handler = (snap: DataSnapshot) => {
      const all = snap.val() as Record<string, SyncPlayerPacket> | null;
      if (!all) return;
      for (const [pid, pkt] of Object.entries(all)) {
        if (pid === this.playerId || !pkt) continue;
        onPacket(pid, pkt);
      }
    };
    onValue(syncRef, handler);
    this.syncListener = () => off(syncRef, 'value', handler);
    return () => this.unsubscribeSync();
  }

  public unsubscribeSync(): void {
    if (this.syncListener) {
      this.syncListener();
      this.syncListener = null;
    }
  }

  public async leaveRoom(): Promise<void> {
    const code = this.currentRoomCode;
    const wasHost = this.isHost;
    this.unsubscribeRoom();
    this.unsubscribeSync();
    this.currentRoomCode = null;
    this.currentRoom = null;
    this.isHost = false;

    if (!this.db || !code) return;
    try {
      if (wasHost) {
        await this.safeRemove(`${ROOT_ROOMS}/${code}`);
        await this.safeRemove(`${ROOT_SYNC}/${code}`);
      } else {
        await this.safeRemove(`${ROOT_ROOMS}/${code}/players/${this.playerId}`);
        await this.safeRemove(`${ROOT_SYNC}/${code}/${this.playerId}`);
      }
    } catch {
      // Ignore
    }
  }

  private async safeRemove(path: string): Promise<void> {
    if (!this.db) return;
    try {
      await remove(ref(this.db, path));
    } catch {
      // Ignore
    }
  }
}
