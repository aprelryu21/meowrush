export type MusicMode = 'menu' | 'race';

// Musik latar dari URL eksternal (Royalty-free Kevin MacLeod / Incompetech)
// dengan daftar cadangan otomatis bila satu URL sedang lambat/gagal dimuat.
const MENU_BGM_URLS = [
  'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Pixelland.mp3',
  'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Jaunty%20Gumption.mp3'
];

const RACE_BGM_URLS = [
  'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Run%20Amok.mp3',
  'https://incompetech.com/music/royalty-free/mp3-royaltyfree/8bit%20Dungeon%20Level.mp3'
];

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private unlocked = false;
  private musicVolume = 0.7; // 0..1
  private sfxVolume = 0.85;  // 0..1

  private musicMode: MusicMode = 'menu';
  private bgmAudio: HTMLAudioElement | null = null;
  private currentUrlIndex = 0;

  constructor() {
    // Hanya buat/aktifkan AudioContext & BGM setelah interaksi pertama (capture: true)
    // agar console Chrome 100% bebas peringatan autoplay.
    const unlock = () => {
      if (this.unlocked) return;
      this.unlocked = true;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx && !this.ctx) {
          this.ctx = new AudioCtx();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
      } catch {
        // Ignore audio init errors on restricted browsers
      }

      this.startBgmForCurrentMode();

      window.removeEventListener('pointerdown', unlock, { capture: true });
      window.removeEventListener('keydown', unlock, { capture: true });
      window.removeEventListener('touchstart', unlock, { capture: true });
    };

    window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
    window.addEventListener('keydown', unlock, { capture: true, passive: true });
    window.addEventListener('touchstart', unlock, { capture: true, passive: true });
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setVolumes(musicPct: number, sfxPct: number): void {
    this.musicVolume = Math.max(0, Math.min(1, musicPct / 100));
    this.sfxVolume = Math.max(0, Math.min(1, sfxPct / 100));
    if (this.bgmAudio) {
      const base = this.musicMode === 'race' ? 0.42 : 0.34;
      this.bgmAudio.volume = base * this.musicVolume;
    }
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.bgmAudio) {
      this.bgmAudio.muted = this.muted;
      if (!this.muted && this.unlocked && this.bgmAudio.paused) {
        this.bgmAudio.play().catch(() => {});
      }
    }
    return this.muted;
  }

  public setMusicMode(mode: MusicMode): void {
    if (this.musicMode === mode && this.bgmAudio) {
      if (this.unlocked && !this.muted && this.bgmAudio.paused) {
        this.bgmAudio.play().catch(() => {});
      }
      return;
    }
    this.musicMode = mode;
    this.currentUrlIndex = 0;
    if (this.unlocked) {
      this.startBgmForCurrentMode();
    }
  }

  private startBgmForCurrentMode(): void {
    const urls = this.musicMode === 'race' ? RACE_BGM_URLS : MENU_BGM_URLS;
    const url = urls[this.currentUrlIndex % urls.length];

    if (this.bgmAudio) {
      this.bgmAudio.pause();
      this.bgmAudio.removeAttribute('src');
      this.bgmAudio.load();
    }

    const audio = new Audio(url);
    audio.loop = true;
    audio.preload = 'auto';
    const base = this.musicMode === 'race' ? 0.42 : 0.34;
    audio.volume = base * this.musicVolume;
    audio.muted = this.muted;

    audio.addEventListener('error', () => {
      if (this.currentUrlIndex + 1 < urls.length) {
        this.currentUrlIndex += 1;
        this.startBgmForCurrentMode();
      }
    });

    this.bgmAudio = audio;
    if (!this.muted) {
      audio.play().catch(() => {});
    }
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainVal = 0.14,
    delay = 0
  ): void {
    if (this.muted || this.sfxVolume <= 0.01 || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, freqStart), now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);

      const finalGain = Math.max(0.002, gainVal * this.sfxVolume);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(finalGain, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore transient Web Audio errors
    }
  }

  public playClick(): void {
    this.tone(520, 740, 0.07, 'triangle', 0.1);
  }

  public playCountdown(go: boolean): void {
    if (go) {
      this.tone(587, 880, 0.28, 'square', 0.14);
      this.tone(880, 1174, 0.25, 'triangle', 0.12, 0.06);
    } else {
      this.tone(440, 420, 0.16, 'triangle', 0.12);
    }
  }

  public playJump(): void {
    this.tone(240, 620, 0.16, 'sine', 0.14);
  }

  public playStunt(): void {
    this.tone(440, 660, 0.1, 'triangle', 0.14, 0);
    this.tone(660, 990, 0.16, 'triangle', 0.16, 0.08);
  }

  public playFish(): void {
    this.tone(660, 990, 0.09, 'sine', 0.12);
    this.tone(990, 1320, 0.1, 'sine', 0.1, 0.06);
  }

  public playBubble(): void {
    this.tone(360, 780, 0.12, 'sine', 0.14);
    this.tone(540, 1080, 0.14, 'triangle', 0.12, 0.07);
  }

  public playZoomies(): void {
    this.tone(220, 880, 0.28, 'sawtooth', 0.09);
  }

  public playClaw(): void {
    this.tone(720, 260, 0.12, 'sawtooth', 0.13);
  }

  public playMeow(): void {
    this.tone(620, 920, 0.1, 'triangle', 0.14, 0);
    this.tone(920, 480, 0.2, 'triangle', 0.14, 0.09);
  }

  public playItemUse(): void {
    this.tone(420, 760, 0.15, 'square', 0.09);
  }

  public playShieldBlock(): void {
    this.tone(300, 620, 0.14, 'square', 0.12);
  }

  public playFinish(): void {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => {
      this.tone(n, n * 1.02, 0.22, 'triangle', 0.14, i * 0.11);
    });
  }

  public playVictory(): void {
    const fanfare = [
      { f: 523, d: 0.14, t: 0 },
      { f: 659, d: 0.14, t: 0.12 },
      { f: 784, d: 0.14, t: 0.24 },
      { f: 1046, d: 0.38, t: 0.36 },
      { f: 784, d: 0.16, t: 0.56 },
      { f: 1046, d: 0.52, t: 0.72 }
    ];
    fanfare.forEach((n) => {
      this.tone(n.f, n.f * 1.01, n.d, 'triangle', 0.15, n.t);
      this.tone(n.f * 0.5, n.f * 0.5, n.d, 'square', 0.06, n.t);
    });
  }

  public playDefeat(): void {
    const sad = [
      { f: 440, e: 415, d: 0.28, t: 0 },
      { f: 415, e: 370, d: 0.28, t: 0.26 },
      { f: 370, e: 311, d: 0.32, t: 0.52 },
      { f: 294, e: 220, d: 0.58, t: 0.82 }
    ];
    sad.forEach((n) => {
      this.tone(n.f, n.e, n.d, 'triangle', 0.13, n.t);
    });
    this.tone(540, 320, 0.36, 'sine', 0.08, 1.12);
  }
}

export const soundEngine = new SoundEngine();
