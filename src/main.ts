import './styles/main.css';
import { RaceEngine } from './engine/RaceEngine';
import { InputManager } from './input/InputManager';
import { FirebaseMultiplayer } from './multiplayer/FirebaseMultiplayer';
import { UIManager } from './ui/UIManager';
import { loadSettings, recordArcadeResult } from './storage/ProgressStore';
import { soundEngine } from './audio/SoundEngine';
import { RaceConfig, RaceResult } from './types';

function bootstrap(): void {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  const uiRoot = document.getElementById('ui-root');
  if (!canvas || !uiRoot) return;

  const initSettings = loadSettings();
  soundEngine.setVolumes(initSettings.musicVolume, initSettings.sfxVolume);

  let ui: UIManager;
  let engine: RaceEngine;

  const input = new InputManager(() => {
    ui?.showPause(!engine.isPaused());
  });

  const mp = new FirebaseMultiplayer((online, reconnecting) => {
    ui?.setOnlineStatus(online, reconnecting);
  });

  engine = new RaceEngine(canvas, {
    getInput: () => input.getState(),
    isTouchDevice: () => input.isTouchDevice() && loadSettings().autoGasTouch,
    onHudUpdate: (hud) => ui?.updateHud(hud),
    onRaceFinish: (result: RaceResult) => {
      if (result.mode === 'arcade' && result.arcadeLevel) {
        const { unlockedNext } = recordArcadeResult(
          result.arcadeLevel,
          result.playerRank,
          result.finishTime
        );
        result.unlockedNextLevel = unlockedNext;
      }
      if (result.mode === 'multiplayer') {
        mp.finishRaceRoom(result.standings).catch(() => {});
      }
      if (result.won) {
        soundEngine.playVictory();
      } else {
        soundEngine.playDefeat();
      }
      mp.unsubscribeSync();
      ui?.showRaceResult(result);
    },
    onSyncEmit: (packet) => {
      mp.pushSyncPacket(packet);
    }
  });

  ui = new UIManager(uiRoot, input, mp, {
    onSelectPreviewCat: (catId) => engine.setMenuCat(catId),
    onShowCatSelect: (catId) => engine.showCatSelectPreview(catId),
    onRotateCatSelect: (deltaYaw) => engine.rotateCatSelect(deltaYaw),
    onShowTrackPreview: (trackIndex) => engine.showTrackPreview(trackIndex),
    onStartRace: (config: RaceConfig) => {
      soundEngine.setMusicMode('race');
      engine.startRace(config);
      if (config.mode === 'multiplayer') {
        mp.subscribeSync((playerId, packet) => {
          engine.applyRemoteSync(playerId, packet);
        });
      }
    },
    onRemoteRaceFinished: (standings) => {
      engine.forceFinishMultiplayer(standings);
    },
    onBackToMenu: () => {
      soundEngine.setMusicMode('menu');
      mp.unsubscribeSync();
      engine.showMenu();
    },
    onTogglePause: (paused: boolean) => {
      engine.setPaused(paused);
    }
  });

  // Pre-fetch default sequential name (APRELRYU-001 dst) di latar belakang
  mp.ensureDefaultPlayerName().catch(() => {});
}

bootstrap();
