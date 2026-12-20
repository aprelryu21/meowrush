import {
  ArcadeProgress,
  CatId,
  Difficulty,
  HudSnapshot,
  InputState,
  MultiplayerRoom,
  RaceConfig,
  RaceResult,
  RacerHudInfo,
  TrackConfig
} from '../types';
import { CATS, getCatConfig } from '../data/cats';
import { TRACKS, getTrackConfig } from '../data/tracks';
import { ITEM_MAP } from '../data/items';
import { soundEngine } from '../audio/SoundEngine';
import { InputManager } from '../input/InputManager';
import { FirebaseMultiplayer } from '../multiplayer/FirebaseMultiplayer';
import {
  GameSettings,
  TouchSizeMode,
  loadArcadeProgress,
  loadSettings,
  resetAllProgress,
  saveArcadeProgress,
  saveSettings
} from '../storage/ProgressStore';
import { catFaceSvg, voxelIcon } from './VoxelIcons';

type ScreenName =
  | 'home'
  | 'cat_select'
  | 'track_select'
  | 'classic_settings'
  | 'mp_browser'
  | 'mp_lobby'
  | 'mp_track_select'
  | 'loading_tutorial'
  | 'race';

export interface UIActions {
  onSelectPreviewCat: (catId: CatId) => void;
  onShowCatSelect: (catId: CatId) => void;
  onRotateCatSelect: (deltaYaw: number) => void;
  onShowTrackPreview: (trackIndex: number) => void;
  onStartRace: (config: RaceConfig) => void;
  onRemoteRaceFinished: (standings: RacerHudInfo[]) => void;
  onBackToMenu: () => void;
  onTogglePause: (paused: boolean) => void;
}

const SOCIAL_LINKS = [
  {
    name: 'YouTube',
    url: 'https://youtube.com/aprelryu',
    svg: '<svg viewBox="0 0 24 24"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.2 31.2 0 0 0 0 12a31.2 31.2 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.2 31.2 0 0 0 24 12a31.2 31.2 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/></svg>'
  },
  {
    name: 'Instagram',
    url: 'https://instagram.com/aprelryu',
    svg: '<svg viewBox="0 0 24 24"><path d="M12 2.2c3.2 0 3.6 0 4.9.1 1.2.1 1.9.3 2.4.5.6.2 1 .5 1.5 1 .5.5.8.9 1 1.5.2.5.4 1.2.5 2.4.1 1.3.1 1.7.1 4.9s0 3.6-.1 4.9c-.1 1.2-.3 1.9-.5 2.4-.2.6-.5 1-1 1.5-.5.5-.9.8-1.5 1-.5.2-1.2.4-2.4.5-1.3.1-1.7.1-4.9.1s-3.6 0-4.9-.1c-1.2-.1-1.9-.3-2.4-.5a4 4 0 0 1-1.5-1 4 4 0 0 1-1-1.5c-.2-.5-.4-1.2-.5-2.4C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.9c.1-1.2.3-1.9.5-2.4.2-.6.5-1 1-1.5.5-.5.9-.8 1.5-1 .5-.2 1.2-.4 2.4-.5C8.4 2.2 8.8 2.2 12 2.2zm0 3.6a6.2 6.2 0 1 0 0 12.4 6.2 6.2 0 0 0 0-12.4zm0 10.2a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.4-11.8a1.4 1.4 0 1 0 0 2.9 1.4 1.4 0 0 0 0-2.9z"/></svg>'
  },
  {
    name: 'Threads',
    url: 'https://www.threads.com/@aprelryu',
    svg: '<svg viewBox="0 0 24 24"><path d="M12.2 2C6.5 2 2.5 5.9 2.5 12s4 10 9.7 10c4.8 0 8.2-2.6 9.1-6.5h-2.5c-.7 2.5-3 4.2-6.6 4.2-4.3 0-7.2-3-7.2-7.7s2.9-7.7 7.2-7.7c4.1 0 6.8 2.5 7 6.3.1 2-.7 3.2-2 3.2-.9 0-1.4-.6-1.4-1.8V8.1h-2.3v1.1c-.7-.8-1.7-1.3-3-1.3-2.5 0-4.3 1.9-4.3 4.4s1.8 4.4 4.3 4.4c1.5 0 2.6-.6 3.3-1.6.5 1 1.5 1.6 2.9 1.6 2.7 0 4.5-2.2 4.4-5.7C21.2 5.4 17.5 2 12.2 2zm-.8 12.5c-1.4 0-2.3-1-2.3-2.3s.9-2.3 2.3-2.3 2.3 1 2.3 2.3-.9 2.3-2.3 2.3z"/></svg>'
  },
  {
    name: 'TikTok',
    url: 'https://tiktok.com/@aprelryu',
    svg: '<svg viewBox="0 0 24 24"><path d="M19.6 6.7a4.9 4.9 0 0 1-3.9-4.7h-3.4v13.6a2.9 2.9 0 1 1-2-2.8V9.3a6.3 6.3 0 1 0 5.4 6.2V8.8a8.2 8.2 0 0 0 4.8 1.5V6.9c-.3 0-.6-.1-.9-.2z"/></svg>'
  },
  {
    name: 'Lynk.id',
    url: 'https://lynk.id/aprelryu',
    svg: '<svg viewBox="0 0 24 24"><path d="M10.6 13.4a1 1 0 0 1 0-1.4l3.4-3.4a3 3 0 1 1 4.2 4.2l-2.3 2.3a3 3 0 0 1-4.2 0 1 1 0 1 1 1.4-1.4 1 1 0 0 0 1.4 0l2.3-2.3a1 1 0 1 0-1.4-1.4l-3.4 3.4a1 1 0 0 1-1.4 0zm2.8-2.8a1 1 0 0 1 0 1.4L10 15.4a3 3 0 1 1-4.2-4.2l2.3-2.3a3 3 0 0 1 4.2 0 1 1 0 1 1-1.4 1.4 1 1 0 0 0-1.4 0l-2.3 2.3a1 1 0 1 0 1.4 1.4l3.4-3.4a1 1 0 0 1 1.4 0z"/></svg>'
  }
];

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const ms = Math.floor((sec % 1) * 100);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(ms).padStart(2, '0')}`;
}

function hexToCss(hex: number): string {
  return '#' + hex.toString(16).padStart(6, '0');
}

function renderTrackMiniSvg(track: TrackConfig): string {
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const p of track.controlPoints) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  }
  const spanX = Math.max(1, maxX - minX);
  const spanZ = Math.max(1, maxZ - minZ);
  const pts = track.controlPoints
    .map((p) => {
      const x = 12 + ((p.x - minX) / spanX) * 76;
      const y = 12 + ((p.z - minZ) / spanZ) * 76;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return `<svg class="track-thumb-svg" viewBox="0 0 100 100" aria-hidden="true">
    <polygon points="${pts}" fill="none" stroke="${hexToCss(track.curbColorA)}" stroke-width="11" stroke-linejoin="round" />
    <polygon points="${pts}" fill="none" stroke="${hexToCss(track.roadColor)}" stroke-width="6" stroke-linejoin="round" />
  </svg>`;
}

export class UIManager {
  private root: HTMLElement;
  private input: InputManager;
  private mp: FirebaseMultiplayer;
  private actions: UIActions;

  private screen: ScreenName = 'home';
  private flowMode: 'arcade' | 'classic' = 'arcade';
  private progress: ArcadeProgress;
  private selectedCat: CatId;
  private selectedArcadeLevel: number;

  private classicTrack = 0;
  private classicRacers = 6;
  private classicDifficulty: Difficulty = 'MUDAH';

  private onlineStatus: 'online' | 'reconnecting' | 'offline' = 'online';
  private publicRooms: MultiplayerRoom[] = [];
  private roomSearch = '';
  private mpError = '';
  private mpNotice = '';
  private mpRoomName = '';
  private mpIsPublic = true;
  private mpJoinCode = '';
  private currentRoom: MultiplayerRoom | null = null;
  private mpRaceStarted = false;

  private paused = false;
  private raceResult: RaceResult | null = null;
  private lastHudItemKey = '';
  private currentRaceMode: RaceConfig['mode'] = 'arcade';
  private pendingRaceConfig: RaceConfig | null = null;
  private loadingTimer: number | null = null;
  private loadingStartAt = 0;

  // Settings popup state
  private settingsOpen = false;
  private draftSettings: GameSettings = loadSettings();
  private confirmReset = false;
  private settingsNotice = '';
  private createRoomModalOpen = false;

  private hudEls: {
    rank?: HTMLElement | null;
    lap?: HTMLElement | null;
    speed?: HTMLElement | null;
    autoBadge?: HTMLElement | null;
    gasBtn?: HTMLElement | null;
    itemIcon?: HTMLElement | null;
    itemName?: HTMLElement | null;
    zoomiesFill?: HTMLElement | null;
    zoomiesText?: HTMLElement | null;
    clawBadge?: HTMLElement | null;
    countdown?: HTMLElement | null;
    banner?: HTMLElement | null;
    minimap?: SVGSVGElement | null;
  } = {};

  constructor(
    root: HTMLElement,
    input: InputManager,
    mp: FirebaseMultiplayer,
    actions: UIActions
  ) {
    this.root = root;
    this.input = input;
    this.mp = mp;
    this.actions = actions;

    this.progress = loadArcadeProgress();
    this.selectedCat = this.progress.selectedCat;
    this.selectedArcadeLevel = this.progress.highestUnlocked;
    document.addEventListener('fullscreenchange', () => this.syncFullscreenButtons());
    this.render();
  }

  private isFullscreen(): boolean {
    const doc = document as Document & { webkitFullscreenElement?: Element | null };
    return Boolean(document.fullscreenElement || doc.webkitFullscreenElement);
  }

  private toggleFullscreen(): void {
    const doc = document as Document & {
      webkitExitFullscreen?: () => Promise<void>;
      webkitFullscreenElement?: Element | null;
    };
    const el = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void>;
    };
    try {
      if (this.isFullscreen()) {
        if (document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        } else if (doc.webkitExitFullscreen) {
          doc.webkitExitFullscreen().catch(() => {});
        }
      } else {
        if (el.requestFullscreen) {
          el.requestFullscreen().catch(() => {});
        } else if (el.webkitRequestFullscreen) {
          el.webkitRequestFullscreen().catch(() => {});
        }
      }
    } catch {
      // Ignore fullscreen API restrictions on unsupported devices
    }
  }

  private syncFullscreenButtons(): void {
    const active = this.isFullscreen();
    const html = voxelIcon(active ? 'fullscreen_exit' : 'fullscreen', 20);
    const title = active ? 'Keluar Layar Penuh' : 'Layar Penuh';
    this.root.querySelectorAll('[data-fullscreen-btn]').forEach((btn) => {
      btn.innerHTML = html;
      btn.setAttribute('title', title);
    });
  }

  public setOnlineStatus(online: boolean, reconnecting: boolean): void {
    this.onlineStatus = reconnecting ? 'reconnecting' : online ? 'online' : 'offline';
    const badge = this.root.querySelector('.online-pill');
    if (badge) {
      badge.className = `online-pill ${this.onlineStatus === 'online' ? '' : this.onlineStatus}`;
      badge.textContent =
        this.onlineStatus === 'reconnecting'
          ? '● MENYAMBUNG...'
          : this.onlineStatus === 'online'
          ? '● ONLINE'
          : '● OFFLINE';
    }
  }

  public refreshProgress(): void {
    this.progress = loadArcadeProgress();
    this.selectedArcadeLevel = this.progress.highestUnlocked;
  }

  private clearLoadingTimer(): void {
    if (this.loadingTimer !== null) {
      window.clearInterval(this.loadingTimer);
      this.loadingTimer = null;
    }
  }

  public showHome(): void {
    this.clearLoadingTimer();
    this.mp.unsubscribePublicRooms();
    this.paused = false;
    this.raceResult = null;
    this.mpRaceStarted = false;
    this.pendingRaceConfig = null;
    this.screen = 'home';
    this.input.setPlaying(false);
    this.actions.onBackToMenu();
    this.actions.onSelectPreviewCat(this.selectedCat);
    this.render();
  }

  public showPause(paused: boolean): void {
    // Nonaktifkan pause di mode Multiplayer untuk semua pemain!
    if (this.screen !== 'race' || this.raceResult || this.currentRaceMode === 'multiplayer') return;
    this.paused = paused;
    this.actions.onTogglePause(paused);
    this.renderRaceOverlay();
  }

  public showRaceResult(result: RaceResult): void {
    this.raceResult = result;
    this.paused = false;
    this.input.setPlaying(false);
    this.refreshProgress();
    this.renderRaceOverlay();
  }

  public updateHud(hud: HudSnapshot): void {
    if (this.screen !== 'race') return;
    if (this.hudEls.rank) this.hudEls.rank.textContent = `${hud.rank}/${hud.totalRacers}`;
    if (this.hudEls.lap) this.hudEls.lap.textContent = `${hud.lap}/${hud.totalLaps}`;
    if (this.hudEls.speed) this.hudEls.speed.textContent = `${hud.speedKmh}`;
    if (this.hudEls.autoBadge) {
      this.hudEls.autoBadge.style.display = hud.autoRun ? 'inline-block' : 'none';
    }
    if (this.hudEls.gasBtn) {
      this.hudEls.gasBtn.classList.toggle('auto-active', hud.autoRun);
    }
    if (this.hudEls.zoomiesFill) this.hudEls.zoomiesFill.style.width = `${hud.zoomies}%`;
    if (this.hudEls.zoomiesText) {
      this.hudEls.zoomiesText.textContent =
        hud.catnipTimer > 0 ? `CATNIP ${hud.catnipTimer}s` : `ZOOMIES ${hud.zoomies}%`;
    }
    if (this.hudEls.clawBadge) {
      this.hudEls.clawBadge.textContent = hud.clawReady ? 'CAKAR SIAP' : `CAKAR ${hud.clawCooldown}s`;
    }

    const itemKey = hud.item ?? 'none';
    if (itemKey !== this.lastHudItemKey && this.hudEls.itemIcon && this.hudEls.itemName) {
      this.lastHudItemKey = itemKey;
      if (hud.item) {
        const cfg = ITEM_MAP[hud.item];
        this.hudEls.itemIcon.innerHTML = voxelIcon(cfg.iconName, 26);
        this.hudEls.itemName.textContent = cfg.name;
      } else {
        this.hudEls.itemIcon.innerHTML = voxelIcon('bubble', 26);
        this.hudEls.itemName.textContent = 'Kosong';
      }
    }

    if (this.hudEls.countdown) {
      this.hudEls.countdown.textContent = hud.countdown > 0 ? String(hud.countdown) : '';
    }
    if (this.hudEls.banner) {
      if (hud.mpWaitingFinishers > 0) {
        this.hudEls.banner.textContent = `FINIS #${hud.rank}! MENUNGGU ${hud.mpWaitingFinishers} PEMAIN...`;
        this.hudEls.banner.style.color = '#38bdf8';
      } else if (hud.wrongWay) {
        this.hudEls.banner.textContent = 'ARAH TERBALIK!';
        this.hudEls.banner.style.color = '#ef4444';
      } else {
        this.hudEls.banner.textContent = hud.bannerText;
        this.hudEls.banner.style.color = hud.bannerColor;
      }
    }

    if (this.hudEls.minimap) {
      const pts = hud.minimapPoints
        .map((p) => `${(p.x * 100).toFixed(1)},${(p.y * 100).toFixed(1)}`)
        .join(' ');
      const dots = hud.minimapRacers
        .map(
          (r) =>
            `<rect x="${(r.x * 100 - (r.isPlayer ? 4 : 3)).toFixed(1)}" y="${(
              r.y * 100 -
              (r.isPlayer ? 4 : 3)
            ).toFixed(1)}" width="${r.isPlayer ? 8 : 6}" height="${r.isPlayer ? 8 : 6}" fill="${
              r.color
            }" stroke="#0f172a" stroke-width="1.2" />`
        )
        .join('');
      this.hudEls.minimap.innerHTML = `<polygon points="${pts}" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="4" stroke-linejoin="miter" />${dots}`;
    }
  }

  private renderOnlinePill(): string {
    const cls = this.onlineStatus === 'online' ? '' : this.onlineStatus;
    const text =
      this.onlineStatus === 'reconnecting'
        ? '● MENYAMBUNG...'
        : this.onlineStatus === 'online'
        ? '● ONLINE'
        : '● OFFLINE';
    return `<span class="online-pill ${cls}">${text}</span>`;
  }

  private renderCatPickerInline(): string {
    const cur = getCatConfig(this.selectedCat);
    const cards = CATS.map(
      (c) => `
      <button class="cat-card ${c.id === this.selectedCat ? 'selected' : ''}" data-pick-cat="${c.id}">
        <div class="cat-face-wrap">${catFaceSvg(c.id, 42)}</div>
        <div class="cat-name">${c.name}</div>
      </button>`
    ).join('');

    return `
      <div>
        <div class="section-label">Pilih Kucing Voxel (${cur.name} — ${cur.tagline})</div>
        <div class="cat-grid">${cards}</div>
        <div class="cat-stats-box" style="margin-top:8px;">
          <div class="stat-row"><span>Kecepatan</span><div class="stat-bar"><div class="stat-fill" style="width:${cur.stats.speed * 10}%"></div></div></div>
          <div class="stat-row"><span>Akselerasi</span><div class="stat-bar"><div class="stat-fill" style="width:${cur.stats.acceleration * 10}%"></div></div></div>
          <div class="stat-row"><span>Cakaran</span><div class="stat-bar"><div class="stat-fill" style="width:${cur.stats.claw * 10}%"></div></div></div>
          <div class="stat-row"><span>Kendali</span><div class="stat-bar"><div class="stat-fill" style="width:${cur.stats.handling * 10}%"></div></div></div>
        </div>
      </div>
    `;
  }

  private render(): void {
    if (this.screen === 'home') this.renderHome();
    else if (this.screen === 'cat_select') this.renderCatSelect();
    else if (this.screen === 'track_select') this.renderTrackSelect();
    else if (this.screen === 'classic_settings') this.renderClassicSettingsPopup();
    else if (this.screen === 'mp_browser') this.renderMpBrowser();
    else if (this.screen === 'mp_lobby') this.renderMpLobby();
    else if (this.screen === 'mp_track_select') this.renderMpTrackSelect();
    else if (this.screen === 'loading_tutorial') this.renderLoadingTutorial();
    else if (this.screen === 'race') this.renderRaceHud();
  }

  private renderHome(): void {
    const completedCount = Object.keys(this.progress.completedLevels).length;
    const socials = SOCIAL_LINKS.map(
      (s) =>
        `<a class="social-link" href="${s.url}" target="_blank" rel="noopener noreferrer" title="${s.name}" aria-label="${s.name}">${s.svg}</a>`
    ).join('');

    this.root.innerHTML = `
      <div class="screen home-screen">
        <div class="home-top interactive">
          <div class="home-top-spacer"></div>
          <div class="brand-hero">
            <div class="logo-emblem-row">
              ${voxelIcon('paw', 34)}
              <h1 class="game-logo">
                <span class="logo-meow">MEOW</span>
                <span class="logo-rush">RUSH</span>
              </h1>
              ${voxelIcon('bolt', 32)}
            </div>
            <div class="logo-speed-bar"></div>
            <p class="game-subtitle">Adu Cepat Para Kucing Juara!</p>
          </div>
          <div class="top-badges">
            <button class="icon-btn" id="btn-fullscreen-home" data-fullscreen-btn title="${
              this.isFullscreen() ? 'Keluar Layar Penuh' : 'Layar Penuh'
            }">
              ${voxelIcon(this.isFullscreen() ? 'fullscreen_exit' : 'fullscreen', 20)}
            </button>
            <button class="icon-btn" id="btn-settings" title="Setelan">
              ${voxelIcon('settings', 22)}
            </button>
            <button class="icon-btn" id="btn-mute" title="Suara">
              ${voxelIcon(soundEngine.isMuted() ? 'sound_off' : 'sound_on', 22)}
            </button>
          </div>
        </div>

        <div class="home-deck interactive">
          <div class="arcade-row">
            <button class="btn btn-orange" id="btn-arcade">${voxelIcon('trophy', 20)} ARCADE</button>
            <button class="btn btn-green" id="btn-continue">${voxelIcon('play', 20)} LANJUTKAN (${completedCount}/15)</button>
          </div>
          <button class="btn btn-sky" id="btn-classic">${voxelIcon('flag', 20)} CLASSIC (MAIN BEBAS)</button>
          <button class="btn btn-purple" id="btn-mp">${voxelIcon('globe', 20)} MULTIPLAYER ONLINE</button>
        </div>

        <div class="home-footer interactive">
          <div class="credit-text">DIBUAT OLEH APRELRYU</div>
          <div class="social-links">${socials}</div>
        </div>
      </div>
      ${this.settingsOpen ? this.renderSettingsModalHtml() : ''}
    `;

    this.root.querySelector('#btn-fullscreen-home')?.addEventListener('click', () => {
      soundEngine.playClick();
      this.toggleFullscreen();
    });

    this.root.querySelector('#btn-settings')?.addEventListener('click', () => {
      soundEngine.playClick();
      this.draftSettings = loadSettings();
      this.confirmReset = false;
      this.settingsNotice = '';
      this.settingsOpen = true;
      this.renderHome();
    });

    if (this.settingsOpen) {
      this.bindSettingsModalEvents();
    }

    this.root.querySelector('#btn-mute')?.addEventListener('click', () => {
      soundEngine.toggleMute();
      soundEngine.playClick();
      this.renderHome();
    });

    this.root.querySelector('#btn-arcade')?.addEventListener('click', () => {
      soundEngine.playClick();
      this.flowMode = 'arcade';
      this.screen = 'cat_select';
      this.actions.onShowCatSelect(this.selectedCat);
      this.render();
    });

    this.root.querySelector('#btn-continue')?.addEventListener('click', () => {
      soundEngine.playClick();
      const lvl = Math.min(15, this.progress.highestUnlocked);
      this.launchRace({
        mode: 'arcade',
        trackIndex: lvl - 1,
        playerCat: this.selectedCat,
        racerCount: 6,
        difficulty: getTrackConfig(lvl - 1).aiDifficulty,
        arcadeLevel: lvl
      });
    });

    this.root.querySelector('#btn-classic')?.addEventListener('click', () => {
      soundEngine.playClick();
      this.flowMode = 'classic';
      this.screen = 'cat_select';
      this.actions.onShowCatSelect(this.selectedCat);
      this.render();
    });

    this.root.querySelector('#btn-mp')?.addEventListener('click', async () => {
      soundEngine.playClick();
      this.mpError = '';
      this.screen = 'mp_browser';
      this.render();
      await this.mp.ensureDefaultPlayerName();
      this.mp.subscribePublicRooms((rooms) => {
        this.publicRooms = rooms;
        if (this.screen === 'mp_browser') this.updatePublicRoomListDom();
      });
      if (this.screen === 'mp_browser') {
        const nameInput = this.root.querySelector('#mp-player-name') as HTMLInputElement | null;
        if (nameInput && !nameInput.value) nameInput.value = this.mp.playerName;
      }
    });
  }

  private renderSettingsModalHtml(): string {
    const s = this.draftSettings;
    return `
      <div class="overlay-modal">
        <div class="modal-box" style="max-width:480px;text-align:left;">
          <div class="panel-header" style="padding-bottom:8px;">
            <h2 class="panel-title">${voxelIcon('settings', 20)} SETELAN</h2>
            <button class="close-x-btn" id="btn-settings-close" title="Tutup" aria-label="Tutup">
              ${voxelIcon('close', 18)}
            </button>
          </div>

          <div class="settings-section">
            <div class="section-label" style="margin:0;">Pengaturan Volume</div>
            <div class="slider-row">
              <div class="slider-head">
                <span>Volume Musik</span>
                <span id="set-music-val" style="color:#facc15;">${s.musicVolume}%</span>
              </div>
              <input type="range" class="voxel-range" id="set-music-range" min="0" max="100" value="${s.musicVolume}" />
            </div>
            <div class="slider-row">
              <div class="slider-head">
                <span>Volume Efek Suara</span>
                <span id="set-sfx-val" style="color:#38bdf8;">${s.sfxVolume}%</span>
              </div>
              <input type="range" class="voxel-range" id="set-sfx-range" min="0" max="100" value="${s.sfxVolume}" />
            </div>
          </div>

          <div class="settings-section">
            <div class="section-label" style="margin:0;">Pengaturan Tombol & Kontroler</div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
              <span style="font-size:0.84rem;font-weight:700;">Gas Otomatis (HP)</span>
              <button class="btn btn-sm ${s.autoGasTouch ? 'btn-green' : 'btn-slate'}" id="set-autogas">
                ${s.autoGasTouch ? 'NYALA' : 'MATI (MANUAL)'}
              </button>
            </div>
            <div>
              <div style="font-size:0.78rem;color:#cbd5e1;font-weight:700;margin-bottom:6px;">Ukuran Tombol Sentuh</div>
              <div class="chip-row-3">
                ${(['KECIL', 'SEDANG', 'BESAR'] as TouchSizeMode[])
                  .map(
                    (sz) =>
                      `<button class="voxel-chip ${s.touchSize === sz ? 'selected' : ''}" data-touch-size="${sz}" style="font-size:0.78rem;padding:8px 6px;">${sz}</button>`
                  )
                  .join('')}
              </div>
            </div>
            <div style="font-size:0.74rem;color:#94a3b8;line-height:1.45;">
              Kontroler PS: Segitiga = Nitro • Kotak = Item • Bulat = Cakar • X = Lompat • Bawah = Rem
            </div>
          </div>

          <div class="settings-section">
            <div class="section-label" style="margin:0;">Data Progres</div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
              <span style="font-size:0.78rem;color:#cbd5e1;">Hapus progres Arcade & nama tersimpan</span>
              <button class="btn btn-red btn-sm" id="set-reset-data">
                ${voxelIcon('reset', 16)} ${this.confirmReset ? 'KLIK LAGI UNTUK HAPUS' : 'RESET DATA'}
              </button>
            </div>
          </div>

          ${this.settingsNotice ? `<div style="color:#4ade80;font-size:0.82rem;font-weight:700;text-align:center;">${escapeHtml(this.settingsNotice)}</div>` : ''}

          <button class="btn btn-green" id="set-save">
            ${voxelIcon('save', 18)} SIMPAN SETELAN
          </button>
        </div>
      </div>
    `;
  }

  private bindSettingsModalEvents(): void {
    this.root.querySelector('#btn-settings-close')?.addEventListener('click', () => {
      soundEngine.playClick();
      const saved = loadSettings();
      soundEngine.setVolumes(saved.musicVolume, saved.sfxVolume);
      this.settingsOpen = false;
      this.renderHome();
    });

    this.root.querySelector('#set-music-range')?.addEventListener('input', (e) => {
      const val = Number((e.target as HTMLInputElement).value);
      this.draftSettings.musicVolume = val;
      const lbl = this.root.querySelector('#set-music-val');
      if (lbl) lbl.textContent = `${val}%`;
      soundEngine.setVolumes(val, this.draftSettings.sfxVolume);
    });

    this.root.querySelector('#set-sfx-range')?.addEventListener('input', (e) => {
      const val = Number((e.target as HTMLInputElement).value);
      this.draftSettings.sfxVolume = val;
      const lbl = this.root.querySelector('#set-sfx-val');
      if (lbl) lbl.textContent = `${val}%`;
      soundEngine.setVolumes(this.draftSettings.musicVolume, val);
    });

    this.root.querySelector('#set-autogas')?.addEventListener('click', () => {
      soundEngine.playClick();
      this.draftSettings.autoGasTouch = !this.draftSettings.autoGasTouch;
      this.renderHome();
    });

    this.root.querySelectorAll('[data-touch-size]').forEach((el) => {
      el.addEventListener('click', () => {
        soundEngine.playClick();
        this.draftSettings.touchSize = el.getAttribute('data-touch-size') as TouchSizeMode;
        this.renderHome();
      });
    });

    this.root.querySelector('#set-reset-data')?.addEventListener('click', () => {
      soundEngine.playClick();
      if (!this.confirmReset) {
        this.confirmReset = true;
        this.renderHome();
        return;
      }
      this.progress = resetAllProgress();
      this.selectedCat = this.progress.selectedCat;
      this.selectedArcadeLevel = 1;
      this.actions.onSelectPreviewCat(this.selectedCat);
      this.confirmReset = false;
      this.settingsNotice = 'Data progres berhasil direset!';
      this.renderHome();
    });

    this.root.querySelector('#set-save')?.addEventListener('click', () => {
      soundEngine.playClick();
      saveSettings(this.draftSettings);
      soundEngine.setVolumes(this.draftSettings.musicVolume, this.draftSettings.sfxVolume);
      this.settingsOpen = false;
      this.renderHome();
    });
  }

  /**
   * LANGKAH 1: PEMILIHAN KARAKTER
   * Visual 3D kucing pilihan tampil besar & jelas di bagian atas;
   * kartu 6 kucing + statistik + tombol Lanjut di bagian bawah.
   */
  private renderCatSelect(): void {
    const cur = getCatConfig(this.selectedCat);
    const modeLabel = this.flowMode === 'arcade' ? 'ARCADE • LANGKAH 1/2' : 'CLASSIC • LANGKAH 1/3';
    const cards = CATS.map(
      (c) => `
      <button class="cat-card ${c.id === this.selectedCat ? 'selected' : ''}" data-pick-cat="${c.id}">
        <div class="cat-face-wrap">${catFaceSvg(c.id, 42)}</div>
        <div class="cat-name">${c.name}</div>
      </button>`
    ).join('');

    this.root.innerHTML = `
      <div class="screen stage-screen">
        <div class="stage-top-bar interactive">
          <div class="stage-step-badge">
            ${voxelIcon(this.flowMode === 'arcade' ? 'trophy' : 'flag', 20)}
            <span>${modeLabel}: PILIH KUCING</span>
          </div>
          <button class="btn btn-slate btn-sm" id="btn-back">${voxelIcon('back', 16)} Kembali</button>
        </div>

        <div class="cat-drag-zone interactive" id="cat-drag-zone">
          <span class="cat-drag-hint">Geser untuk memutar karakter</span>
        </div>

        <div class="stage-bottom-tray interactive">
          <div class="stage-tray-head">
            <div>
              <div class="stage-cat-title">${cur.name}</div>
              <div class="stage-cat-sub">${cur.tagline}</div>
            </div>
            <button class="btn ${this.flowMode === 'arcade' ? 'btn-orange' : 'btn-sky'}" id="btn-next-track">
              ${voxelIcon('play', 18)} PILIH LINTASAN
            </button>
          </div>

          <div class="cat-stats-box">
            <div class="stat-row"><span>Kecepatan</span><div class="stat-bar"><div class="stat-fill" style="width:${cur.stats.speed * 10}%"></div></div></div>
            <div class="stat-row"><span>Akselerasi</span><div class="stat-bar"><div class="stat-fill" style="width:${cur.stats.acceleration * 10}%"></div></div></div>
            <div class="stat-row"><span>Cakaran</span><div class="stat-bar"><div class="stat-fill" style="width:${cur.stats.claw * 10}%"></div></div></div>
            <div class="stat-row"><span>Kendali</span><div class="stat-bar"><div class="stat-fill" style="width:${cur.stats.handling * 10}%"></div></div></div>
          </div>

          <div class="cat-grid">${cards}</div>
        </div>
      </div>
    `;

    this.bindCatPicker();
    this.bindCatDragRotate();

    this.root.querySelector('#btn-back')?.addEventListener('click', () => {
      soundEngine.playClick();
      this.showHome();
    });

    this.root.querySelector('#btn-next-track')?.addEventListener('click', () => {
      soundEngine.playClick();
      this.screen = 'track_select';
      const idx = this.flowMode === 'arcade' ? this.selectedArcadeLevel - 1 : this.classicTrack;
      this.actions.onShowTrackPreview(idx);
      this.render();
    });
  }

  /**
   * LANGKAH 2: POP-UP / LAYAR PEMILIHAN LINTASAN TERSENDIRI
   * Animasi visual lintasan 3D live tampil di bagian atas;
   * thumbnail kecil seluruh lintasan di bagian bawah.
   */
  private renderTrackSelect(): void {
    const isArcade = this.flowMode === 'arcade';
    const activeIdx = isArcade ? this.selectedArcadeLevel - 1 : this.classicTrack;
    const curTrack = getTrackConfig(activeIdx);
    const stepLabel = isArcade ? 'ARCADE • LANGKAH 2/2' : 'CLASSIC • LANGKAH 2/3';

    const thumbsHtml = TRACKS.map((t, i) => {
      const unlocked = !isArcade || t.level <= this.progress.highestUnlocked;
      const done = isArcade ? this.progress.completedLevels[t.level] : null;
      const meta = !unlocked
        ? `${voxelIcon('lock', 12)} Terkunci`
        : done
        ? `${voxelIcon('medal', 12)} #${done.bestRank}`
        : `${t.laps} Putaran`;

      const bgGrad = `linear-gradient(180deg, ${hexToCss(t.skyColor)} 0%, ${hexToCss(t.groundColor)} 100%)`;

      return `
        <button class="track-thumb ${i === activeIdx ? 'selected' : ''} ${unlocked ? '' : 'locked'}"
          data-track-idx="${i}" ${unlocked ? '' : 'disabled'}>
          <div class="track-thumb-preview" style="background:${bgGrad};">
            <span class="track-thumb-lvl">LV ${t.level}</span>
            ${renderTrackMiniSvg(t)}
          </div>
          <div class="track-thumb-name">${t.name}</div>
          <div class="track-thumb-meta">${meta}</div>
        </button>
      `;
    }).join('');

    this.root.innerHTML = `
      <div class="screen stage-screen">
        <div class="stage-top-bar interactive">
          <div class="stage-step-badge">
            ${voxelIcon('flag', 20)}
            <span>${stepLabel}: PILIH LINTASAN</span>
          </div>
          <button class="btn btn-slate btn-sm" id="btn-back-cat">${voxelIcon('back', 16)} Ganti Kucing</button>
        </div>

        <div class="stage-bottom-tray interactive">
          <div class="stage-tray-head">
            <div>
              <div class="stage-cat-title">Level ${curTrack.level} — ${curTrack.name}</div>
              <div class="stage-cat-sub">${curTrack.subtitle} • ${curTrack.laps} Putaran</div>
            </div>
            ${
              isArcade
                ? `<button class="btn btn-orange" id="btn-track-next">${voxelIcon('rocket', 18)} MULAI LEVEL ${curTrack.level}</button>`
                : `<button class="btn btn-sky" id="btn-track-next">${voxelIcon('play', 18)} LANJUT ATUR BALAPAN</button>`
            }
          </div>

          <div class="track-thumb-strip" id="track-thumb-strip">${thumbsHtml}</div>
        </div>
      </div>
    `;

    // Auto-scroll thumbnail terpilih agar terlihat rapi
    const selectedEl = this.root.querySelector('.track-thumb.selected');
    selectedEl?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });

    this.root.querySelector('#btn-back-cat')?.addEventListener('click', () => {
      soundEngine.playClick();
      this.screen = 'cat_select';
      this.actions.onShowCatSelect(this.selectedCat);
      this.render();
    });

    this.root.querySelectorAll('[data-track-idx]').forEach((el) => {
      el.addEventListener('click', () => {
        soundEngine.playClick();
        const idx = Number(el.getAttribute('data-track-idx'));
        if (isArcade) {
          this.selectedArcadeLevel = idx + 1;
        } else {
          this.classicTrack = idx;
        }
        this.actions.onShowTrackPreview(idx);
        this.renderTrackSelect();
      });
    });

    this.root.querySelector('#btn-track-next')?.addEventListener('click', () => {
      soundEngine.playClick();
      if (isArcade) {
        this.launchRace({
          mode: 'arcade',
          trackIndex: this.selectedArcadeLevel - 1,
          playerCat: this.selectedCat,
          racerCount: 6,
          difficulty: curTrack.aiDifficulty,
          arcadeLevel: this.selectedArcadeLevel
        });
      } else {
        this.screen = 'classic_settings';
        this.render();
      }
    });
  }

  /**
   * LANGKAH 3 (CLASSIC): POP-UP JUMLAH PEMBALAP & KESULITAN AI
   */
  private renderClassicSettingsPopup(): void {
    const curCat = getCatConfig(this.selectedCat);
    const curTrack = getTrackConfig(this.classicTrack);

    const diffDescriptions: Record<Difficulty, string> = {
      MUDAH: 'AI santai, ramah pemula, dan mudah dimenangkan.',
      SEDANG: 'AI seimbang dan seru untuk balapan kompetitif.',
      SULIT: 'AI agresif dengan stunt, zoomies, dan item cerdas!'
    };

    this.root.innerHTML = `
      <div class="overlay-modal">
        <div class="modal-box" style="max-width:490px;text-align:left;">
          <div class="panel-header" style="padding-bottom:8px;">
            <h2 class="panel-title">${voxelIcon('users', 22)} ATUR BALAPAN (3/3)</h2>
            <button class="btn btn-slate btn-sm" id="btn-back-track">${voxelIcon('back', 16)} Lintasan</button>
          </div>

          <div class="summary-strip">
            <div>
              <div style="font-size:0.7rem;color:#94a3b8;font-weight:800;">KUCING</div>
              <strong style="color:#fef08a;">${curCat.name}</strong>
            </div>
            <div style="text-align:right;">
              <div style="font-size:0.7rem;color:#94a3b8;font-weight:800;">LINTASAN</div>
              <strong style="color:#38bdf8;">${curTrack.level}. ${curTrack.name}</strong>
            </div>
          </div>

          <div>
            <div class="section-label">Jumlah Pembalap (Kucing)</div>
            <div class="chip-row">
              ${[2, 3, 4, 5, 6]
                .map(
                  (n) =>
                    `<button class="voxel-chip ${n === this.classicRacers ? 'selected' : ''}" data-racers="${n}">${n}</button>`
                )
                .join('')}
            </div>
          </div>

          <div>
            <div class="section-label">Tingkat Kesulitan AI</div>
            <div class="chip-row-3">
              ${(['MUDAH', 'SEDANG', 'SULIT'] as Difficulty[])
                .map(
                  (d) =>
                    `<button class="voxel-chip ${d === this.classicDifficulty ? 'selected' : ''}" data-diff="${d}">${d}</button>`
                )
                .join('')}
            </div>
            <div style="font-size:0.78rem;color:#cbd5e1;margin-top:6px;">
              ${diffDescriptions[this.classicDifficulty]}
            </div>
          </div>

          <button class="btn btn-green" id="btn-start-classic" style="margin-top:4px;">
            ${voxelIcon('rocket', 20)} MULAI BALAPAN CLASSIC
          </button>
        </div>
      </div>
    `;

    this.root.querySelector('#btn-back-track')?.addEventListener('click', () => {
      soundEngine.playClick();
      this.screen = 'track_select';
      this.actions.onShowTrackPreview(this.classicTrack);
      this.render();
    });

    this.root.querySelectorAll('[data-racers]').forEach((el) => {
      el.addEventListener('click', () => {
        soundEngine.playClick();
        this.classicRacers = Number(el.getAttribute('data-racers'));
        this.renderClassicSettingsPopup();
      });
    });

    this.root.querySelectorAll('[data-diff]').forEach((el) => {
      el.addEventListener('click', () => {
        soundEngine.playClick();
        this.classicDifficulty = el.getAttribute('data-diff') as Difficulty;
        this.renderClassicSettingsPopup();
      });
    });

    this.root.querySelector('#btn-start-classic')?.addEventListener('click', () => {
      soundEngine.playClick();
      this.launchRace({
        mode: 'classic',
        trackIndex: this.classicTrack,
        playerCat: this.selectedCat,
        racerCount: this.classicRacers,
        difficulty: this.classicDifficulty
      });
    });
  }

  private renderMpBrowser(): void {
    this.root.innerHTML = `
      <div class="screen mp-screen">
        <div class="mp-shell interactive">
          <div class="mp-top-header">
            <button class="btn btn-slate btn-sm" id="btn-back">${voxelIcon('back', 16)} KEMBALI</button>
            <h2 class="mp-main-title">MULTIPLAYER ONLINE</h2>
            ${this.renderOnlinePill()}
          </div>

          <div class="mp-action-strip">
            <div class="mp-action-field mp-name-col">
              <div class="mp-mini-label">NAMA PEMAIN</div>
              <input class="input" id="mp-player-name" maxlength="18" value="${escapeHtml(this.mp.playerName)}" placeholder="APRELRYU-001" />
            </div>

            <div class="mp-action-field mp-join-col">
              <div class="mp-mini-label">GABUNG KODE ROOM</div>
              <div class="mp-join-inline">
                <input class="input" id="mp-join-code" maxlength="6" value="${escapeHtml(this.mpJoinCode)}" placeholder="KODE" style="text-transform:uppercase;width:120px;" />
                <button class="btn btn-sky btn-sm" id="btn-join-code">GABUNG ${voxelIcon('play', 14)}</button>
              </div>
            </div>

            <div class="mp-create-col">
              <button class="btn btn-orange" id="btn-open-create">${voxelIcon('plus', 16)} BUAT ROOM</button>
            </div>
          </div>

          ${this.mpError ? `<div class="error-msg">${voxelIcon('warning', 16)} ${escapeHtml(this.mpError)}</div>` : ''}
          ${this.mpNotice ? `<div style="color:#4ade80;font-size:0.84rem;font-weight:700;display:inline-flex;align-items:center;gap:6px;">${voxelIcon('check', 16)} ${escapeHtml(this.mpNotice)}</div>` : ''}

          <div class="mp-rooms-panel">
            <div class="mp-rooms-toolbar">
              <div class="mp-search-wrap">
                <input class="input" id="mp-room-search" value="${escapeHtml(this.roomSearch)}" placeholder="Cari nama room, kode, host, atau lintasan..." style="padding:8px 10px 8px 34px;font-size:0.84rem;" />
                <span class="mp-search-ico">${voxelIcon('search', 16)}</span>
              </div>
              <span class="mp-count-badge" id="mp-rooms-count">${this.publicRooms.length}/20 ROOM</span>
              <span class="mp-auto-note">Room kosong terhapus otomatis (15 menit)</span>
            </div>

            <div class="mp-rooms-body" id="mp-public-list"></div>
          </div>
        </div>
      </div>
      ${this.createRoomModalOpen ? this.renderCreateRoomModalHtml() : ''}
    `;

    this.updatePublicRoomListDom();

    this.root.querySelector('#btn-back')?.addEventListener('click', () => {
      soundEngine.playClick();
      this.createRoomModalOpen = false;
      this.showHome();
    });

    this.root.querySelector('#mp-player-name')?.addEventListener('input', (e) => {
      this.mp.setPlayerName((e.target as HTMLInputElement).value);
    });
    this.root.querySelector('#mp-join-code')?.addEventListener('input', (e) => {
      this.mpJoinCode = (e.target as HTMLInputElement).value.toUpperCase();
    });
    this.root.querySelector('#mp-room-search')?.addEventListener('input', (e) => {
      this.roomSearch = (e.target as HTMLInputElement).value;
      this.updatePublicRoomListDom();
    });

    this.root.querySelector('#btn-open-create')?.addEventListener('click', () => {
      soundEngine.playClick();
      this.mpError = '';
      this.createRoomModalOpen = true;
      this.renderMpBrowser();
    });

    this.root.querySelector('#btn-join-code')?.addEventListener('click', async () => {
      soundEngine.playClick();
      this.mpError = '';
      const res = await this.mp.joinRoom(this.mpJoinCode, this.selectedCat);
      if (!res.ok || !res.code) {
        this.mpError = res.error || 'Gagal bergabung.';
        this.renderMpBrowser();
        return;
      }
      this.enterMultiplayerLobby(res.code);
    });

    if (this.createRoomModalOpen) {
      this.bindCreateRoomModalEvents();
    }
  }

  private renderCreateRoomModalHtml(): string {
    return `
      <div class="overlay-modal">
        <div class="modal-box" style="max-width:440px;text-align:left;">
          <div class="panel-header" style="padding-bottom:8px;">
            <h2 class="panel-title">${voxelIcon('plus', 20)} BUAT ROOM BARU</h2>
            <button class="close-x-btn" id="btn-create-close" title="Tutup" aria-label="Tutup">
              ${voxelIcon('close', 18)}
            </button>
          </div>
          <div class="field">
            <div class="section-label">Nama Room (Opsional)</div>
            <input class="input" id="mp-room-name" maxlength="26" value="${escapeHtml(this.mpRoomName)}" placeholder="Contoh: Balap Kucing Santai" />
          </div>
          <div class="field">
            <div class="section-label">Tipe Room</div>
            <div class="chip-row-3" style="grid-template-columns:1fr 1fr;">
              <button class="voxel-chip ${this.mpIsPublic ? 'selected' : ''}" data-room-vis="public">PUBLIK</button>
              <button class="voxel-chip ${!this.mpIsPublic ? 'selected' : ''}" data-room-vis="private">PRIVAT</button>
            </div>
            <div style="font-size:0.75rem;color:#94a3b8;margin-top:4px;">
              ${this.mpIsPublic ? 'Tampil di daftar room publik agar semua pemain bisa bergabung.' : 'Hanya pemain yang punya kode room 5 huruf yang bisa masuk.'}
            </div>
          </div>
          <button class="btn btn-orange" id="btn-create-room" style="margin-top:4px;">
            ${voxelIcon('plus', 18)} BUAT ROOM
          </button>
        </div>
      </div>
    `;
  }

  private bindCreateRoomModalEvents(): void {
    this.root.querySelector('#btn-create-close')?.addEventListener('click', () => {
      soundEngine.playClick();
      this.createRoomModalOpen = false;
      this.renderMpBrowser();
    });

    this.root.querySelector('#mp-room-name')?.addEventListener('input', (e) => {
      this.mpRoomName = (e.target as HTMLInputElement).value;
    });

    this.root.querySelectorAll('[data-room-vis]').forEach((el) => {
      el.addEventListener('click', () => {
        soundEngine.playClick();
        this.mpIsPublic = el.getAttribute('data-room-vis') === 'public';
        this.renderMpBrowser();
      });
    });

    this.root.querySelector('#btn-create-room')?.addEventListener('click', async () => {
      soundEngine.playClick();
      this.mpError = '';
      this.mpNotice = '';
      const res = await this.mp.createRoom({
        roomName: this.mpRoomName,
        isPublic: this.mpIsPublic,
        catId: this.selectedCat,
        trackIndex: 0
      });
      this.createRoomModalOpen = false;
      if (!res.ok || !res.code) {
        this.mpError = res.error || 'Gagal membuat room.';
        this.renderMpBrowser();
        return;
      }
      // Jangan langsung masuk ke room — tetap di daftar room agar pemain bisa klik Gabung!
      this.mpRoomName = '';
      this.mpNotice = `Room [${res.code}] berhasil dibuat! Klik Gabung untuk masuk ke lobi.`;
      this.renderMpBrowser();
    });
  }

  private updatePublicRoomListDom(): void {
    const listEl = this.root.querySelector('#mp-public-list');
    if (!listEl) return;

    const q = this.roomSearch.trim().toLowerCase();
    const filtered = this.publicRooms.filter((r) => {
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q) ||
        r.hostName.toLowerCase().includes(q)
      );
    });

    const countHeader = this.root.querySelector('#mp-rooms-count');
    if (countHeader) {
      countHeader.textContent = `${filtered.length}/20 ROOM`;
    }

    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="mp-empty-state">Belum ada room publik yang terbuka. Klik <strong>+ BUAT ROOM</strong> untuk memulai balapan!</div>`;
      return;
    }

    listEl.innerHTML = filtered
      .map((r) => {
        const count = Object.keys(r.players || {}).length;
        const maxP = r.maxPlayers || 6;
        const tr = getTrackConfig(r.trackIndex || 0);
        const isFull = count >= maxP;
        const dots = Array.from({ length: maxP }, (_, idx) =>
          `<span class="slot-dot ${idx < count ? 'filled' : ''}"></span>`
        ).join('');
        return `
          <div class="room-item">
            <div style="min-width:0;flex:1;">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <strong style="font-size:0.92rem;">${escapeHtml(r.name)}</strong>
                <span class="room-code-tag">${r.code}</span>
              </div>
              <div style="font-size:0.75rem;color:#cbd5e1;margin-top:3px;">
                Host: ${escapeHtml(r.hostName)} • Lintasan: ${tr.name}
              </div>
            </div>
            <div class="room-players-pill">
              <div style="display:flex;align-items:center;gap:5px;font-weight:800;font-size:0.82rem;color:#fef08a;">
                ${voxelIcon('users', 15)}
                <span>${count}/${maxP}</span>
              </div>
              <div class="slot-dots">${dots}</div>
            </div>
            <button class="btn ${isFull ? 'btn-slate' : 'btn-green'} btn-sm" data-join-public="${r.code}" ${
              isFull ? 'disabled' : ''
            }>${isFull ? 'Penuh' : 'Gabung'}</button>
          </div>
        `;
      })
      .join('');

    listEl.querySelectorAll('[data-join-public]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        soundEngine.playClick();
        const code = btn.getAttribute('data-join-public') || '';
        const res = await this.mp.joinRoom(code, this.selectedCat);
        if (!res.ok || !res.code) {
          this.mpError = res.error || 'Gagal bergabung.';
          this.renderMpBrowser();
          return;
        }
        this.enterMultiplayerLobby(res.code);
      });
    });
  }

  private enterMultiplayerLobby(code: string): void {
    this.mp.unsubscribePublicRooms();
    this.mpRaceStarted = false;
    this.currentRoom = this.mp.getCurrentRoom();
    this.screen = 'mp_lobby';
    this.actions.onShowCatSelect(this.selectedCat);
    this.mp.subscribeRoom(code, (room) => {
      if (!room) {
        this.currentRoom = null;
        this.mpError = 'Room telah ditutup oleh Host.';
        this.screen = 'mp_browser';
        this.mp.leaveRoom();
        this.actions.onBackToMenu();
        this.render();
        return;
      }
      this.currentRoom = room;
      if (room.status === 'playing' && !this.mpRaceStarted) {
        this.mpRaceStarted = true;
        const players = Object.values(room.players || {});
        this.launchRace({
          mode: 'multiplayer',
          trackIndex: room.trackIndex || 0,
          playerCat: this.selectedCat,
          racerCount: players.length,
          difficulty: 'SEDANG',
          multiplayer: {
            roomCode: room.code,
            localPlayerId: this.mp.playerId,
            isHost: this.mp.isLocalHost(),
            players
          }
        });
        return;
      }
      if (room.status === 'finished' && room.finalStandings && this.screen === 'race' && !this.raceResult) {
        this.actions.onRemoteRaceFinished(room.finalStandings);
        return;
      }
      // Jika Host mengembalikan room ke lobi setelah balapan selesai, semua pemain ikut kembali ke visual pilih kucing!
      if (room.status === 'lobby' && this.screen === 'race' && this.raceResult) {
        this.mpRaceStarted = false;
        this.raceResult = null;
        this.screen = 'mp_lobby';
        this.actions.onShowCatSelect(this.selectedCat);
        this.renderMpLobby();
        return;
      }
      if (this.screen === 'mp_lobby') {
        this.actions.onShowCatSelect(this.selectedCat);
        this.renderMpLobby();
      } else if (this.screen === 'mp_track_select') {
        this.actions.onShowTrackPreview(room.trackIndex || 0);
        this.renderMpTrackSelect();
      }
    });
    this.renderMpLobby();
  }

  private renderMpLobby(): void {
    const room = this.currentRoom;
    if (!room) {
      this.root.innerHTML = `<div class="screen panel-screen"><div class="panel-card interactive"><p>Memuat lobi...</p></div></div>`;
      return;
    }

    const players = Object.values(room.players || {}).sort((a, b) => a.joinedAt - b.joinedAt);
    const me = room.players?.[this.mp.playerId];
    const isHost = this.mp.isLocalHost();
    const track = getTrackConfig(room.trackIndex || 0);
    const curCat = getCatConfig(this.selectedCat);
    const allReady = players.length >= 1 && players.every((p) => p.ready || p.isHost);

    const slotsHtml = players
      .map((p) => {
        return `
          <div class="mp-mini-slot ${p.ready ? 'ready' : ''}">
            ${catFaceSvg(p.catId, 18)}
            <span class="mp-mini-name">${escapeHtml(p.name)}${p.isHost ? ` ${voxelIcon('crown', 12)}` : ''}</span>
            <span class="mp-mini-status ${p.ready ? 'ok' : ''}">${p.ready ? 'SIAP' : '...'}</span>
          </div>
        `;
      })
      .join('');

    const cards = CATS.map(
      (c) => `
      <button class="cat-card ${c.id === this.selectedCat ? 'selected' : ''}" data-pick-cat="${c.id}">
        <div class="cat-face-wrap">${catFaceSvg(c.id, 42)}</div>
        <div class="cat-name">${c.name}</div>
      </button>`
    ).join('');

    this.root.innerHTML = `
      <div class="screen stage-screen">
        <div class="stage-top-bar interactive">
          <div class="stage-step-badge">
            ${voxelIcon('users', 18)}
            <span>${escapeHtml(room.name)} • KODE: <strong style="color:#ffffff;">${room.code}</strong> (${players.length}/6)</span>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            ${this.renderOnlinePill()}
            <button class="btn btn-red btn-sm" id="btn-leave-room">Keluar</button>
          </div>
        </div>

        <div class="cat-drag-zone interactive" id="cat-drag-zone">
          <span class="cat-drag-hint">Geser untuk memutar karakter</span>
        </div>

        <div class="stage-bottom-tray interactive">
          <div class="mp-mini-roster">${slotsHtml}</div>

          <div class="stage-tray-head">
            <div>
              <div class="stage-cat-title">${curCat.name} <span style="font-size:0.76rem;color:#38bdf8;font-family:var(--font-body);">• Lintasan: ${track.level}. ${track.name}</span></div>
              <div class="stage-cat-sub">${curCat.tagline}</div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              ${
                isHost
                  ? `<button class="btn btn-sky btn-sm" id="btn-mp-pick-track">${voxelIcon('flag', 16)} PILIH LINTASAN</button>
                     <button class="btn btn-orange btn-sm" id="btn-start-mp" ${allReady ? '' : 'disabled'}>${voxelIcon('rocket', 16)} MULAI (${players.length})</button>`
                  : `<button class="btn btn-sky btn-sm" id="btn-mp-pick-track">${voxelIcon('flag', 16)} LIHAT LINTASAN</button>
                     <button class="btn ${me?.ready ? 'btn-slate' : 'btn-green'} btn-sm" id="btn-toggle-ready">
                      ${me?.ready ? 'Batal Siap' : `${voxelIcon('check', 16)} SIAP BALAPAN`}
                    </button>`
              }
            </div>
          </div>

          <div class="cat-stats-box">
            <div class="stat-row"><span>Kecepatan</span><div class="stat-bar"><div class="stat-fill" style="width:${curCat.stats.speed * 10}%"></div></div></div>
            <div class="stat-row"><span>Akselerasi</span><div class="stat-bar"><div class="stat-fill" style="width:${curCat.stats.acceleration * 10}%"></div></div></div>
            <div class="stat-row"><span>Cakaran</span><div class="stat-bar"><div class="stat-fill" style="width:${curCat.stats.claw * 10}%"></div></div></div>
            <div class="stat-row"><span>Kendali</span><div class="stat-bar"><div class="stat-fill" style="width:${curCat.stats.handling * 10}%"></div></div></div>
          </div>

          <div class="cat-grid">${cards}</div>
        </div>
      </div>
    `;

    this.bindCatPicker((catId) => {
      this.mp.updateMyCat(catId);
    });
    this.bindCatDragRotate();

    this.root.querySelector('#btn-leave-room')?.addEventListener('click', async () => {
      soundEngine.playClick();
      await this.mp.leaveRoom();
      this.showHome();
    });

    this.root.querySelector('#btn-mp-pick-track')?.addEventListener('click', () => {
      soundEngine.playClick();
      this.screen = 'mp_track_select';
      this.actions.onShowTrackPreview(room.trackIndex || 0);
      this.render();
    });

    this.root.querySelector('#btn-toggle-ready')?.addEventListener('click', () => {
      soundEngine.playClick();
      this.mp.toggleReady(!(me?.ready ?? false));
    });

    this.root.querySelector('#btn-start-mp')?.addEventListener('click', () => {
      soundEngine.playClick();
      this.mp.startRaceAsHost();
    });
  }

  /**
   * Pemilihan Lintasan Multiplayer (gaya identik dengan Classic:
   * animasi lintasan 3D di atas, thumbnail kecil di bawah!)
   */
  private renderMpTrackSelect(): void {
    const room = this.currentRoom;
    if (!room) {
      this.screen = 'mp_lobby';
      this.render();
      return;
    }

    const activeIdx = room.trackIndex || 0;
    const curTrack = getTrackConfig(activeIdx);
    const isHost = this.mp.isLocalHost();

    const thumbsHtml = TRACKS.map((t, i) => {
      const bgGrad = `linear-gradient(180deg, ${hexToCss(t.skyColor)} 0%, ${hexToCss(t.groundColor)} 100%)`;
      return `
        <button class="track-thumb ${i === activeIdx ? 'selected' : ''}" data-mp-track-idx="${i}" ${isHost ? '' : 'disabled'}>
          <div class="track-thumb-preview" style="background:${bgGrad};">
            <span class="track-thumb-lvl">LV ${t.level}</span>
            ${renderTrackMiniSvg(t)}
          </div>
          <div class="track-thumb-name">${t.name}</div>
          <div class="track-thumb-meta">${t.laps} Putaran</div>
        </button>
      `;
    }).join('');

    this.root.innerHTML = `
      <div class="screen stage-screen">
        <div class="stage-top-bar interactive">
          <div class="stage-step-badge">
            ${voxelIcon('flag', 20)}
            <span>LOBI ${room.code} • ${isHost ? 'PILIH LINTASAN' : 'LINTASAN DIPILIH HOST'}</span>
          </div>
          <button class="btn btn-slate btn-sm" id="btn-mp-track-back">${voxelIcon('back', 16)} Kembali ke Lobi</button>
        </div>

        <div class="stage-bottom-tray interactive">
          <div class="stage-tray-head">
            <div>
              <div class="stage-cat-title">Level ${curTrack.level} — ${curTrack.name}</div>
              <div class="stage-cat-sub">${curTrack.subtitle} • ${curTrack.laps} Putaran</div>
            </div>
            <button class="btn btn-green" id="btn-mp-track-confirm">
              ${voxelIcon('check', 18)} ${isHost ? 'GUNAKAN LINTASAN INI' : 'KEMBALI KE PILIH KUCING'}
            </button>
          </div>

          <div class="track-thumb-strip">${thumbsHtml}</div>
        </div>
      </div>
    `;

    const selectedEl = this.root.querySelector('.track-thumb.selected');
    selectedEl?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });

    if (isHost) {
      this.root.querySelectorAll('[data-mp-track-idx]').forEach((el) => {
        el.addEventListener('click', () => {
          soundEngine.playClick();
          const idx = Number(el.getAttribute('data-mp-track-idx'));
          this.actions.onShowTrackPreview(idx);
          this.mp.updateTrack(idx);
        });
      });
    }

    const returnToLobby = () => {
      soundEngine.playClick();
      this.screen = 'mp_lobby';
      this.actions.onShowCatSelect(this.selectedCat);
      this.render();
    };

    this.root.querySelector('#btn-mp-track-back')?.addEventListener('click', returnToLobby);
    this.root.querySelector('#btn-mp-track-confirm')?.addEventListener('click', returnToLobby);
  }

  private bindCatDragRotate(): void {
    const zone = this.root.querySelector<HTMLElement>('#cat-drag-zone');
    if (!zone) return;
    let dragging = false;
    let lastX = 0;
    zone.addEventListener('pointerdown', (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      zone.setPointerCapture?.(e.pointerId);
    });
    zone.addEventListener('pointermove', (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      this.actions.onRotateCatSelect(-dx * 0.012);
    });
    const endDrag = () => {
      dragging = false;
    };
    zone.addEventListener('pointerup', endDrag);
    zone.addEventListener('pointercancel', endDrag);
  }

  private bindCatPicker(extra?: (catId: CatId) => void): void {
    this.root.querySelectorAll('[data-pick-cat]').forEach((el) => {
      el.addEventListener('click', () => {
        soundEngine.playClick();
        const catId = el.getAttribute('data-pick-cat') as CatId;
        this.selectedCat = catId;
        this.progress.selectedCat = catId;
        saveArcadeProgress(this.progress);
        this.actions.onSelectPreviewCat(catId);
        extra?.(catId);
        this.render();
      });
    });
  }

  private launchRace(config: RaceConfig): void {
    this.clearLoadingTimer();
    this.paused = false;
    this.raceResult = null;
    this.lastHudItemKey = '';
    this.currentRaceMode = config.mode;
    this.pendingRaceConfig = config;
    this.loadingStartAt = performance.now();
    this.screen = 'loading_tutorial';
    this.input.setPlaying(false);
    // Tampilkan preview lintasan 3D live di belakang layar loading tutorial
    this.actions.onShowTrackPreview(config.trackIndex);
    this.renderLoadingTutorial();
  }

  private finalizeRaceStart(): void {
    this.clearLoadingTimer();
    const config = this.pendingRaceConfig;
    if (!config) return;
    this.pendingRaceConfig = null;
    this.paused = false;
    this.raceResult = null;
    this.lastHudItemKey = '';
    this.screen = 'race';
    this.input.setPlaying(true);
    this.actions.onStartRace(config);
    this.renderRaceHud();
  }

  private renderLoadingTutorial(): void {
    const cfg = this.pendingRaceConfig;
    if (!cfg) {
      this.showHome();
      return;
    }
    const track = getTrackConfig(cfg.trackIndex);
    const cat = getCatConfig(cfg.playerCat);
    const isMp = cfg.mode === 'multiplayer';
    const durationMs = isMp ? 2600 : 3200;

    this.root.innerHTML = `
      <div class="screen loading-screen">
        <div class="loading-card interactive">
          <div class="loading-head">
            <div class="loading-head-left">
              <div class="cat-face-wrap" style="margin:0;flex-shrink:0;">${catFaceSvg(cat.id, 42)}</div>
              <div>
                <div class="loading-kicker">${
                  isMp ? 'MULTIPLAYER ONLINE' : cfg.mode === 'arcade' ? `ARCADE • LEVEL ${cfg.arcadeLevel || track.level}` : 'MODE CLASSIC'
                }</div>
                <h2 class="loading-title">${track.name}</h2>
                <div class="loading-sub">${cat.name} • ${track.laps} Putaran • ${track.subtitle}</div>
              </div>
            </div>
            <div class="loading-mini-track">${renderTrackMiniSvg(track)}</div>
          </div>

          <div class="tut-title">${voxelIcon('paw', 16)} TUTORIAL CARA BERMAIN</div>
          <div class="tut-grid">
            <div class="tut-item">
              <div class="tut-ico">${voxelIcon('up', 22)}</div>
              <div>
                <strong>Lari Otomatis (1x Tekan)</strong>
                <span>Tekan <b>W / Panah Atas / GAS</b> cukup 1x agar kucing terus berlari!</span>
              </div>
            </div>
            <div class="tut-item">
              <div class="tut-ico">${voxelIcon('down', 22)}</div>
              <div>
                <strong>Rem & Berbelok</strong>
                <span>Tekan <b>S / Bawah / REM</b> untuk berhenti & mengerem di tikungan tajam.</span>
              </div>
            </div>
            <div class="tut-item">
              <div class="tut-ico">${voxelIcon('ps_cross', 22)}</div>
              <div>
                <strong>Lompat & Stunt</strong>
                <span><b>Spasi / X</b> — Lompat di tanjakan untuk gaya & landing boost!</span>
              </div>
            </div>
            <div class="tut-item">
              <div class="tut-ico">${voxelIcon('ps_triangle', 22)}</div>
              <div>
                <strong>Zoomies (Nitro)</strong>
                <span><b>Shift / Segitiga</b> — Kumpulkan ikan kecil untuk mengisi turbo!</span>
              </div>
            </div>
            <div class="tut-item">
              <div class="tut-ico">${voxelIcon('ps_circle', 22)}</div>
              <div>
                <strong>Cakar Lawan</strong>
                <span><b>J / Bulat</b> — Kejutkan lawan di dekatmu (slow 1,5 dtk).</span>
              </div>
            </div>
            <div class="tut-item">
              <div class="tut-ico">${voxelIcon('ps_square', 22)}</div>
              <div>
                <strong>Item Mystery Bubble</strong>
                <span><b>K / Kotak</b> — Gunakan 1 dari 7 item kocak untuk mengacaukan lawan!</span>
              </div>
            </div>
          </div>

          ${
            isMp
              ? `<div class="tut-mp-note">${voxelIcon('globe', 15)} Mode Multiplayer: tombol jeda dinonaktifkan. ${
                  cfg.racerCount <= 2
                    ? 'Balapan berhenti saat 1 pemain finis!'
                    : cfg.racerCount === 3
                    ? 'Balapan berhenti saat 2 pemain finis!'
                    : 'Balapan berhenti saat 3 pemain finis!'
                }</div>`
              : ''
          }

          <div class="loading-bar-wrap">
            <div class="loading-bar-head">
              <span id="load-label">Menyiapkan lintasan & pembalap...</span>
              <span id="load-pct">0%</span>
            </div>
            <div class="loading-bar-track">
              <div class="loading-bar-fill" id="load-fill" style="width:0%;"></div>
            </div>
          </div>

          ${
            !isMp
              ? `<button class="btn btn-green" id="btn-skip-loading">${voxelIcon('play', 18)} MULAI SEKARANG</button>`
              : ''
          }
        </div>
      </div>
    `;

    this.root.querySelector('#btn-skip-loading')?.addEventListener('click', () => {
      soundEngine.playClick();
      this.finalizeRaceStart();
    });

    const fillEl = this.root.querySelector<HTMLElement>('#load-fill');
    const pctEl = this.root.querySelector<HTMLElement>('#load-pct');
    const lblEl = this.root.querySelector<HTMLElement>('#load-label');

    this.clearLoadingTimer();
    this.loadingTimer = window.setInterval(() => {
      const elapsed = performance.now() - this.loadingStartAt;
      const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));
      if (fillEl) fillEl.style.width = `${pct}%`;
      if (pctEl) pctEl.textContent = `${pct}%`;
      if (lblEl && pct >= 60) {
        lblEl.textContent = pct >= 100 ? 'Siap melesat!' : 'Memanaskan cakar kucing...';
      }
      if (elapsed >= durationMs) {
        this.finalizeRaceStart();
      }
    }, 60);
  }

  private renderRaceHud(): void {
    const settings = loadSettings();
    const isMp = this.currentRaceMode === 'multiplayer';
    const sizeCls =
      settings.touchSize === 'KECIL'
        ? 'ts-small'
        : settings.touchSize === 'BESAR'
        ? 'ts-large'
        : '';

    this.root.innerHTML = `
      <div class="screen hud-screen">
        <div class="hud-top">
          <div class="hud-left-group">
            <div class="hud-pill">
              <span class="hud-pill-label">Posisi</span>
              <span class="hud-pill-val" id="hud-rank">1/6</span>
            </div>
            <div class="hud-pill">
              <span class="hud-pill-label">Putaran</span>
              <span class="hud-pill-val" id="hud-lap">1/2</span>
            </div>
            <div class="hud-pill">
              <span class="hud-pill-label">KM/J <span class="hud-auto-tag" id="hud-auto-badge" style="display:none;">AUTO</span></span>
              <span class="hud-pill-val" id="hud-speed">0</span>
            </div>
            <div class="hud-item-box">
              <span class="hud-item-icon" id="hud-item-icon">${voxelIcon('bubble', 26)}</span>
              <div>
                <div class="hud-pill-label">Item (K)</div>
                <div class="hud-item-name" id="hud-item-name">Kosong</div>
              </div>
            </div>
          </div>

          <div class="hud-right-group interactive">
            <svg class="minimap-svg" id="hud-minimap" viewBox="0 0 100 100"></svg>
            <button class="icon-btn" id="btn-fullscreen-hud" data-fullscreen-btn title="${
              this.isFullscreen() ? 'Keluar Layar Penuh' : 'Layar Penuh'
            }">
              ${voxelIcon(this.isFullscreen() ? 'fullscreen_exit' : 'fullscreen', 20)}
            </button>
            ${
              !isMp
                ? `<button class="icon-btn" id="btn-pause" title="Jeda">${voxelIcon('pause', 20)}</button>`
                : ''
            }
          </div>
        </div>

        <div class="hud-center-alerts">
          <div class="countdown-num" id="hud-countdown"></div>
          <div class="banner-text" id="hud-banner"></div>
        </div>

        <div class="hud-bottom">
          <div class="zoomies-wrap">
            <div class="zoomies-head">
              <span class="zoomies-head-item">${voxelIcon('bolt', 14)} <span id="hud-zoomies-text">ZOOMIES 25%</span></span>
              <span class="zoomies-head-item" style="color:#fb923c;">${voxelIcon('paw', 14)} <span id="hud-claw-badge">CAKAR SIAP</span></span>
            </div>
            <div class="zoomies-track">
              <div class="zoomies-fill" id="hud-zoomies-fill" style="width:25%;"></div>
            </div>
          </div>
          <div class="pc-hints">W/Atas (1x): Auto Lari • S/Bawah: Rem • Spasi: Lompat • Shift: Nitro • J: Cakar • K: Item</div>
        </div>
      </div>

      <!-- Kontrol Sentuh Multitouch Voxel (Kiri: D-Pad 4 Arah Renggang, Kanan: PS Diamond) -->
      <div class="touch-controls ${sizeCls}">
        <button class="touch-btn tb-up" id="tb-gas-btn" data-touch="up" aria-label="Gas">${voxelIcon('up', 22)}<span>GAS</span></button>
        <button class="touch-btn tb-down" data-touch="down" aria-label="Rem">${voxelIcon('down', 22)}<span>REM</span></button>
        <button class="touch-btn tb-left" data-touch="left" aria-label="Belok Kiri">${voxelIcon('left', 26)}</button>
        <button class="touch-btn tb-right" data-touch="right" aria-label="Belok Kanan">${voxelIcon('right', 26)}</button>

        <button class="touch-btn tb-ps-triangle" data-touch="zoomies" aria-label="Nitro">${voxelIcon('ps_triangle', 22)}<span>NITRO</span></button>
        <button class="touch-btn tb-ps-square" data-touch="item" aria-label="Item">${voxelIcon('ps_square', 22)}<span>ITEM</span></button>
        <button class="touch-btn tb-ps-circle" data-touch="claw" aria-label="Cakar">${voxelIcon('ps_circle', 22)}<span>CAKAR</span></button>
        <button class="touch-btn tb-ps-cross" data-touch="jump" aria-label="Lompat">${voxelIcon('ps_cross', 22)}<span>LOMPAT</span></button>
      </div>

      <div id="race-overlay-slot"></div>
    `;

    this.hudEls = {
      rank: this.root.querySelector<HTMLElement>('#hud-rank'),
      lap: this.root.querySelector<HTMLElement>('#hud-lap'),
      speed: this.root.querySelector<HTMLElement>('#hud-speed'),
      autoBadge: this.root.querySelector<HTMLElement>('#hud-auto-badge'),
      gasBtn: this.root.querySelector<HTMLElement>('#tb-gas-btn'),
      itemIcon: this.root.querySelector<HTMLElement>('#hud-item-icon'),
      itemName: this.root.querySelector<HTMLElement>('#hud-item-name'),
      zoomiesFill: this.root.querySelector<HTMLElement>('#hud-zoomies-fill'),
      zoomiesText: this.root.querySelector<HTMLElement>('#hud-zoomies-text'),
      clawBadge: this.root.querySelector<HTMLElement>('#hud-claw-badge'),
      countdown: this.root.querySelector<HTMLElement>('#hud-countdown'),
      banner: this.root.querySelector<HTMLElement>('#hud-banner'),
      minimap: this.root.querySelector<SVGSVGElement>('#hud-minimap')
    };

    this.root.querySelector('#btn-fullscreen-hud')?.addEventListener('click', () => {
      soundEngine.playClick();
      this.toggleFullscreen();
    });

    this.root.querySelector('#btn-pause')?.addEventListener('click', () => {
      soundEngine.playClick();
      this.showPause(!this.paused);
    });

    this.root.querySelectorAll('[data-touch]').forEach((el) => {
      const action = el.getAttribute('data-touch') as keyof InputState;
      const onDown = (e: Event) => {
        e.preventDefault();
        el.classList.add('pressed');
        this.input.setTouchButton(action, true);
      };
      const onUp = (e: Event) => {
        e.preventDefault();
        el.classList.remove('pressed');
        this.input.setTouchButton(action, false);
      };
      el.addEventListener('pointerdown', onDown);
      el.addEventListener('pointerup', onUp);
      el.addEventListener('pointercancel', onUp);
      el.addEventListener('pointerleave', onUp);
    });

    this.renderRaceOverlay();
  }

  private renderRaceOverlay(): void {
    const slot = this.root.querySelector('#race-overlay-slot');
    if (!slot) return;

    if (this.raceResult) {
      // Sembunyikan HUD & kontroler sentuh agar panggung Podium 3D tampil bersih!
      const hudEl = this.root.querySelector<HTMLElement>('.hud-screen');
      const touchEl = this.root.querySelector<HTMLElement>('.touch-controls');
      if (hudEl) hudEl.style.display = 'none';
      if (touchEl) touchEl.style.display = 'none';

      const r = this.raceResult;
      const track = getTrackConfig(r.trackIndex);
      const rows = r.standings
        .map(
          (s) => `
          <div class="standing-row ${s.isPlayer ? 'me' : ''}">
            <span style="display:inline-flex;align-items:center;gap:8px;">
              <strong style="color:${s.rank === 1 ? '#facc15' : s.rank === 2 ? '#e2e8f0' : s.rank === 3 ? '#fb923c' : '#94a3b8'};">#${s.rank}</strong>
              ${catFaceSvg(s.catId, 20)}
              <span>${escapeHtml(s.name)}</span>
              ${s.rank <= 3 ? voxelIcon(s.rank === 1 ? 'trophy' : 'medal', 15) : ''}
            </span>
            <span>${s.finished ? formatTime(s.finishTime) : 'Belum finis'}</span>
          </div>`
        )
        .join('');

      const hasNextArcade = r.mode === 'arcade' && (r.arcadeLevel || 1) < 15 && r.playerRank <= 3;
      const bannerTitle = r.playerRank === 1
        ? 'MENANG! JUARA 1'
        : r.won
        ? `PODIUM! JUARA #${r.playerRank}`
        : `KALAH • POSISI #${r.playerRank}`;
      const titleIcon = r.playerRank === 1 ? 'trophy' : r.won ? 'medal' : 'warning';

      // Tampilan hasil terbuka di atas sehingga Podium 3D Juara 1, 2, 3 & animasi menang/kalah tampil jelas!
      slot.innerHTML = `
        <div class="podium-overlay">
          <div class="podium-top-banner ${r.won ? 'win-anim' : 'lose-anim'}">
            ${voxelIcon(titleIcon, 28)}
            <span>${bannerTitle}</span>
          </div>

          <div class="podium-bottom-tray interactive">
            <div class="podium-meta-row">
              <span>${track.name} • Waktu: <strong>${formatTime(r.finishTime)}</strong></span>
              ${
                r.unlockedNextLevel
                  ? `<span style="color:#4ade80;font-weight:800;display:inline-flex;align-items:center;gap:5px;">${voxelIcon('star', 15)} Level Berikutnya Terbuka!</span>`
                  : ''
              }
            </div>
            <div class="standings-list" style="max-height:132px;">${rows}</div>
            <div class="podium-actions">
              ${hasNextArcade ? `<button class="btn btn-green btn-sm" id="res-next">${voxelIcon('play', 16)} LEVEL BERIKUTNYA</button>` : ''}
              ${r.mode !== 'multiplayer' ? `<button class="btn btn-orange btn-sm" id="res-retry">${voxelIcon('retry', 16)} MAIN LAGI</button>` : ''}
              ${
                r.mode === 'multiplayer' && this.mp.isLocalHost()
                  ? `<button class="btn btn-purple btn-sm" id="res-lobby">${voxelIcon('users', 16)} KEMBALI KE LOBI</button>`
                  : ''
              }
              <button class="btn btn-slate btn-sm" id="res-home">${voxelIcon('home', 16)} MENU UTAMA</button>
            </div>
            ${
              r.mode === 'multiplayer' && !this.mp.isLocalHost()
                ? `<div style="font-size:0.72rem;color:#94a3b8;text-align:center;">Menunggu Host kembali ke lobi untuk balapan berikutnya...</div>`
                : ''
            }
          </div>
        </div>
      `;

      slot.querySelector('#res-next')?.addEventListener('click', () => {
        soundEngine.playClick();
        const nextLvl = Math.min(15, (r.arcadeLevel || 1) + 1);
        this.selectedArcadeLevel = nextLvl;
        this.launchRace({
          mode: 'arcade',
          trackIndex: nextLvl - 1,
          playerCat: this.selectedCat,
          racerCount: 6,
          difficulty: getTrackConfig(nextLvl - 1).aiDifficulty,
          arcadeLevel: nextLvl
        });
      });

      slot.querySelector('#res-retry')?.addEventListener('click', () => {
        soundEngine.playClick();
        this.launchRace({
          mode: r.mode,
          trackIndex: r.trackIndex,
          playerCat: this.selectedCat,
          racerCount: r.totalRacers,
          difficulty: r.mode === 'arcade' ? getTrackConfig(r.trackIndex).aiDifficulty : this.classicDifficulty,
          arcadeLevel: r.arcadeLevel
        });
      });

      slot.querySelector('#res-lobby')?.addEventListener('click', async () => {
        soundEngine.playClick();
        await this.mp.returnRoomToLobby();
        this.mpRaceStarted = false;
        this.raceResult = null;
        this.screen = 'mp_lobby';
        this.actions.onShowCatSelect(this.selectedCat);
        this.render();
      });

      slot.querySelector('#res-home')?.addEventListener('click', async () => {
        soundEngine.playClick();
        if (r.mode === 'multiplayer') await this.mp.leaveRoom();
        this.showHome();
      });
      return;
    }

    if (this.paused) {
      slot.innerHTML = `
        <div class="overlay-modal">
          <div class="modal-box">
            <h2 class="panel-title" style="justify-content:center;">${voxelIcon('pause', 22)} JEDA</h2>
            <p style="margin:0;color:#cbd5e1;font-size:0.9rem;">Balapan dijeda sejenak.</p>
            <button class="btn btn-green" id="pause-resume">${voxelIcon('play', 18)} LANJUTKAN</button>
            <button class="btn btn-slate" id="pause-mute">
              ${voxelIcon(soundEngine.isMuted() ? 'sound_off' : 'sound_on', 18)}
              ${soundEngine.isMuted() ? 'Suara: MATI' : 'Suara: NYALA'}
            </button>
            <button class="btn btn-red" id="pause-quit">${voxelIcon('home', 18)} KELUAR KE MENU</button>
          </div>
        </div>
      `;

      slot.querySelector('#pause-resume')?.addEventListener('click', () => {
        soundEngine.playClick();
        this.showPause(false);
      });
      slot.querySelector('#pause-mute')?.addEventListener('click', () => {
        soundEngine.toggleMute();
        soundEngine.playClick();
        this.renderRaceOverlay();
      });
      slot.querySelector('#pause-quit')?.addEventListener('click', async () => {
        soundEngine.playClick();
        await this.mp.leaveRoom();
        this.showHome();
      });
      return;
    }

    slot.innerHTML = '';
  }
}
