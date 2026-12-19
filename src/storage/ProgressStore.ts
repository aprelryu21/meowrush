import { ArcadeProgress, CatId } from '../types';

const PROGRESS_KEY = 'meowrush_arcade_progress_v1';
const PLAYER_NAME_KEY = 'meowrush_player_name_v1';
const SETTINGS_KEY = 'meowrush_settings_v1';

export type TouchSizeMode = 'KECIL' | 'SEDANG' | 'BESAR';

export interface GameSettings {
  musicVolume: number; // 0..100
  sfxVolume: number;   // 0..100
  autoGasTouch: boolean;
  touchSize: TouchSizeMode;
}

const DEFAULT_PROGRESS: ArcadeProgress = {
  highestUnlocked: 1,
  completedLevels: {},
  selectedCat: 'oyen'
};

export const DEFAULT_SETTINGS: GameSettings = {
  musicVolume: 70,
  sfxVolume: 85,
  autoGasTouch: true,
  touchSize: 'SEDANG'
};

export function loadArcadeProgress(): ArcadeProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS, completedLevels: {} };
    const parsed = JSON.parse(raw) as Partial<ArcadeProgress>;
    return {
      highestUnlocked: Math.max(1, Math.min(15, Number(parsed.highestUnlocked) || 1)),
      completedLevels: parsed.completedLevels ?? {},
      selectedCat: (parsed.selectedCat as CatId) || 'oyen'
    };
  } catch {
    return { ...DEFAULT_PROGRESS, completedLevels: {} };
  }
}

export function saveArcadeProgress(progress: ArcadeProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetAllProgress(): ArcadeProgress {
  try {
    localStorage.removeItem(PROGRESS_KEY);
    localStorage.removeItem(PLAYER_NAME_KEY);
  } catch {
    // Ignore
  }
  return { ...DEFAULT_PROGRESS, completedLevels: {} };
}

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      musicVolume:
        typeof parsed.musicVolume === 'number'
          ? Math.max(0, Math.min(100, Math.round(parsed.musicVolume)))
          : DEFAULT_SETTINGS.musicVolume,
      sfxVolume:
        typeof parsed.sfxVolume === 'number'
          ? Math.max(0, Math.min(100, Math.round(parsed.sfxVolume)))
          : DEFAULT_SETTINGS.sfxVolume,
      autoGasTouch: typeof parsed.autoGasTouch === 'boolean' ? parsed.autoGasTouch : DEFAULT_SETTINGS.autoGasTouch,
      touchSize:
        parsed.touchSize === 'KECIL' || parsed.touchSize === 'SEDANG' || parsed.touchSize === 'BESAR'
          ? parsed.touchSize
          : DEFAULT_SETTINGS.touchSize
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

export function recordArcadeResult(level: number, rank: number, finishTime: number): {
  progress: ArcadeProgress;
  unlockedNext: boolean;
} {
  const prog = loadArcadeProgress();
  const prev = prog.completedLevels[level];
  let unlockedNext = false;

  if (rank <= 3) {
    if (!prev || rank < prev.bestRank || (rank === prev.bestRank && finishTime < prev.bestTime)) {
      prog.completedLevels[level] = {
        bestRank: rank,
        bestTime: Number(finishTime.toFixed(2))
      };
    }
    if (level >= prog.highestUnlocked && level < 15) {
      prog.highestUnlocked = level + 1;
      unlockedNext = true;
    }
  }
  saveArcadeProgress(prog);
  return { progress: prog, unlockedNext };
}

export function getSavedPlayerName(): string | null {
  try {
    const name = localStorage.getItem(PLAYER_NAME_KEY);
    return name && name.trim().length > 0 ? name.trim() : null;
  } catch {
    return null;
  }
}

export function savePlayerName(name: string): void {
  try {
    localStorage.setItem(PLAYER_NAME_KEY, name.trim());
  } catch {
    // Ignore
  }
}
