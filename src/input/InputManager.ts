import { InputState } from '../types';

export class InputManager {
  private keys = new Set<string>();
  private touchState: InputState = {
    left: false,
    right: false,
    up: false,
    down: false,
    jump: false,
    zoomies: false,
    claw: false,
    item: false
  };
  private playing = false;
  private detectedTouch = false;
  private onPauseToggle?: () => void;

  constructor(onPauseToggle?: () => void) {
    this.onPauseToggle = onPauseToggle;
    this.detectedTouch =
      'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.matchMedia('(pointer: coarse)').matches;

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.resetAll);

    // Anti pull-to-refresh saat bermain
    document.addEventListener(
      'touchmove',
      (e) => {
        if (this.playing) {
          e.preventDefault();
        }
      },
      { passive: false }
    );
  }

  public setPlaying(playing: boolean): void {
    this.playing = playing;
    if (!playing) {
      this.resetTouch();
    }
  }

  public isTouchDevice(): boolean {
    return this.detectedTouch;
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (this.playing && (e.code === 'Escape' || e.code === 'KeyP')) {
      e.preventDefault();
      this.onPauseToggle?.();
      return;
    }

    if (
      this.playing &&
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)
    ) {
      e.preventDefault();
    }
    this.keys.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  public setTouchButton(action: keyof InputState, pressed: boolean): void {
    this.detectedTouch = true;
    this.touchState[action] = pressed;
  }

  public resetTouch(): void {
    this.touchState.left = false;
    this.touchState.right = false;
    this.touchState.up = false;
    this.touchState.down = false;
    this.touchState.jump = false;
    this.touchState.zoomies = false;
    this.touchState.claw = false;
    this.touchState.item = false;
  }

  public resetAll = (): void => {
    this.keys.clear();
    this.resetTouch();
  };

  public getState(): InputState {
    return {
      left: this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.touchState.left,
      right: this.keys.has('KeyD') || this.keys.has('ArrowRight') || this.touchState.right,
      up: this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.touchState.up,
      down: this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.touchState.down,
      jump: this.keys.has('Space') || this.touchState.jump,
      zoomies:
        this.keys.has('ShiftLeft') ||
        this.keys.has('ShiftRight') ||
        this.touchState.zoomies,
      claw: this.keys.has('KeyJ') || this.touchState.claw,
      item: this.keys.has('KeyK') || this.touchState.item
    };
  }
}
