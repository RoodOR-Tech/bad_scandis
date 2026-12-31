import { InputState } from './types';

function emptyInput(): InputState {
  return {
    moveX: 0,
    moveY: 0,
    upPressed: false,
    downPressed: false,
    leftPressed: false,
    rightPressed: false,
    attack: false,
    attackPressed: false,
    jump: false,
    jumpPressed: false,
    fwdSpecialPressed: false,
    defSpecialPressed: false,
    dashPressed: false,
    overdrivePressed: false,
    pausePressed: false,
    confirmPressed: false,
    backPressed: false,
    doubleTapDir: 0,
    doubleTapVert: 0,
  };
}

interface TouchVirtualState {
  moveX: number;
  moveY: number;
  buttons: Record<string, boolean>;
}

/**
 * Unified 60 Hz arcade input manager supporting:
 * - Keyboard (1P WASD+Arrows, or 2P local split WASD vs Arrows)
 * - Touch landscape virtual stick + 6-button arcade deck
 * - Bluetooth Gamepad API (up to 2 controllers)
 * Latches rapid keydowns so single-frame taps are never dropped.
 */
export class InputManager {
  private keysDown = new Set<string>();
  private pendingKeyPresses = new Set<string>();

  private touchState: TouchVirtualState = {
    moveX: 0,
    moveY: 0,
    buttons: {},
  };
  private prevTouchButtons: Record<string, boolean> = {};

  private prevGamepadButtons: boolean[][] = [[], []];
  private lastTapDir: [-1 | 0 | 1, -1 | 0 | 1] = [0, 0];
  private lastTapTimer: [number, number] = [0, 0];
  private prevHorizDir: [-1 | 0 | 1, -1 | 0 | 1] = [0, 0];
  private lastVertDir: [-1 | 0 | 1, -1 | 0 | 1] = [0, 0];
  private lastVertTimer: [number, number] = [0, 0];
  private prevVertDir: [-1 | 0 | 1, -1 | 0 | 1] = [0, 0];

  private p1: InputState = emptyInput();
  private p2: InputState = emptyInput();
  private twoPlayerKeyboard = false;

  public touchAutoDetected = false;

  constructor() {
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);

    this.touchAutoDetected =
      'ontouchstart' in window || navigator.maxTouchPoints > 0;
  }

  public setTwoPlayerKeyboard(enabled: boolean): void {
    this.twoPlayerKeyboard = enabled;
  }

  public bindTouchControls(
    dpadZone: HTMLElement | null,
    dpadKnob: HTMLElement | null,
    actionButtons: NodeListOf<HTMLElement>
  ): void {
    if (dpadZone && dpadKnob) {
      let activeTouchId: number | null = null;
      const maxRadius = 38;

      const updateStick = (clientX: number, clientY: number) => {
        const rect = dpadZone.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        let dx = clientX - cx;
        let dy = clientY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > maxRadius) {
          dx = (dx / dist) * maxRadius;
          dy = (dy / dist) * maxRadius;
        }
        dpadKnob.style.transform = `translate(${dx}px, ${dy}px)`;
        const normX = dx / maxRadius;
        const normY = dy / maxRadius;
        this.touchState.moveX = Math.abs(normX) > 0.18 ? normX : 0;
        this.touchState.moveY = Math.abs(normY) > 0.18 ? normY : 0;
      };

      const resetStick = () => {
        activeTouchId = null;
        this.touchState.moveX = 0;
        this.touchState.moveY = 0;
        dpadKnob.style.transform = 'translate(0px, 0px)';
      };

      dpadZone.addEventListener(
        'pointerdown',
        (e) => {
          e.preventDefault();
          activeTouchId = e.pointerId;
          dpadZone.setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        },
        { passive: false }
      );
      dpadZone.addEventListener(
        'pointermove',
        (e) => {
          if (activeTouchId !== e.pointerId) return;
          e.preventDefault();
          updateStick(e.clientX, e.clientY);
        },
        { passive: false }
      );
      dpadZone.addEventListener('pointerup', (e) => {
        if (activeTouchId === e.pointerId) resetStick();
      });
      dpadZone.addEventListener('pointercancel', (e) => {
        if (activeTouchId === e.pointerId) resetStick();
      });
    }

    actionButtons.forEach((btn) => {
      const action = btn.dataset.action;
      if (!action) return;

      const setActive = (val: boolean) => {
        this.touchState.buttons[action] = val;
        btn.classList.toggle('active', val);
      };

      btn.addEventListener(
        'pointerdown',
        (e) => {
          e.preventDefault();
          btn.setPointerCapture(e.pointerId);
          setActive(true);
        },
        { passive: false }
      );
      btn.addEventListener('pointerup', () => setActive(false));
      btn.addEventListener('pointercancel', () => setActive(false));
    });
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const blocked = [
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'Space',
    ];
    if (blocked.includes(e.code)) {
      e.preventDefault();
    }
    if (!this.keysDown.has(e.code)) {
      this.pendingKeyPresses.add(e.code);
    }
    this.keysDown.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keysDown.delete(e.code);
  };

  private onBlur = (): void => {
    this.keysDown.clear();
    this.pendingKeyPresses.clear();
    this.touchState.moveX = 0;
    this.touchState.moveY = 0;
    this.touchState.buttons = {};
  };

  private keyDown(code: string): boolean {
    return this.keysDown.has(code);
  }

  private keyPressed(code: string): boolean {
    return this.pendingKeyPresses.has(code);
  }

  private touchDown(action: string): boolean {
    return !!this.touchState.buttons[action];
  }

  private touchPressed(action: string): boolean {
    return !!this.touchState.buttons[action] && !this.prevTouchButtons[action];
  }

  private readGamepad(index: 0 | 1): {
    moveX: number;
    moveY: number;
    buttons: boolean[];
    pressed: boolean[];
  } {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads[index];
    const buttons: boolean[] = [];
    const pressed: boolean[] = [];
    if (!pad) {
      this.prevGamepadButtons[index] = [];
      return { moveX: 0, moveY: 0, buttons, pressed };
    }
    const prev = this.prevGamepadButtons[index] || [];
    for (let i = 0; i < pad.buttons.length; i++) {
      const down = pad.buttons[i]?.pressed ?? false;
      buttons[i] = down;
      pressed[i] = down && !prev[i];
    }
    this.prevGamepadButtons[index] = buttons;

    let moveX = Math.abs(pad.axes[0] ?? 0) > 0.22 ? pad.axes[0] : 0;
    let moveY = Math.abs(pad.axes[1] ?? 0) > 0.22 ? pad.axes[1] : 0;
    if (buttons[14]) moveX = -1;
    if (buttons[15]) moveX = 1;
    if (buttons[12]) moveY = -1;
    if (buttons[13]) moveY = 1;

    return { moveX, moveY, buttons, pressed };
  }

  private updateDoubleTap(slot: 0 | 1, moveX: number): -1 | 0 | 1 {
    if (this.lastTapTimer[slot] > 0) this.lastTapTimer[slot]--;
    const curDir: -1 | 0 | 1 = moveX > 0.5 ? 1 : moveX < -0.5 ? -1 : 0;
    let triggered: -1 | 0 | 1 = 0;

    if (curDir !== 0 && this.prevHorizDir[slot] === 0) {
      if (this.lastTapDir[slot] === curDir && this.lastTapTimer[slot] > 0) {
        triggered = curDir;
        this.lastTapTimer[slot] = 0;
      } else {
        this.lastTapDir[slot] = curDir;
        this.lastTapTimer[slot] = 14;
      }
    }
    this.prevHorizDir[slot] = curDir;
    return triggered;
  }

  private updateDoubleTapVert(slot: 0 | 1, moveY: number): -1 | 0 | 1 {
    if (this.lastVertTimer[slot] > 0) this.lastVertTimer[slot]--;
    const curDir: -1 | 0 | 1 = moveY > 0.5 ? 1 : moveY < -0.5 ? -1 : 0;
    let triggered: -1 | 0 | 1 = 0;

    if (curDir !== 0 && this.prevVertDir[slot] === 0) {
      if (this.lastVertDir[slot] === curDir && this.lastVertTimer[slot] > 0) {
        triggered = curDir;
        this.lastVertTimer[slot] = 0;
      } else {
        this.lastVertDir[slot] = curDir;
        this.lastVertTimer[slot] = 14;
      }
    }
    this.prevVertDir[slot] = curDir;
    return triggered;
  }

  /**
   * Poll once per 60 Hz simulation step.
   */
  public poll(): void {
    const gp0 = this.readGamepad(0);
    const gp1 = this.readGamepad(1);

    // Player 1
    let p1x = 0;
    let p1y = 0;
    if (this.keyDown('KeyA') || (!this.twoPlayerKeyboard && this.keyDown('ArrowLeft'))) p1x -= 1;
    if (this.keyDown('KeyD') || (!this.twoPlayerKeyboard && this.keyDown('ArrowRight'))) p1x += 1;
    if (this.keyDown('KeyW') || (!this.twoPlayerKeyboard && this.keyDown('ArrowUp'))) p1y -= 1;
    if (this.keyDown('KeyS') || (!this.twoPlayerKeyboard && this.keyDown('ArrowDown'))) p1y += 1;

    if (Math.abs(this.touchState.moveX) > 0.05) p1x = this.touchState.moveX;
    if (Math.abs(this.touchState.moveY) > 0.05) p1y = this.touchState.moveY;
    if (Math.abs(gp0.moveX) > 0.1) p1x = gp0.moveX;
    if (Math.abs(gp0.moveY) > 0.1) p1y = gp0.moveY;

    const p1Mag = Math.hypot(p1x, p1y);
    if (p1Mag > 1) {
      p1x /= p1Mag;
      p1y /= p1Mag;
    }

    const p1AtkDown =
      this.keyDown('KeyJ') ||
      this.keyDown('KeyZ') ||
      this.touchDown('attack') ||
      !!gp0.buttons[2];
    const p1AtkPressed =
      this.keyPressed('KeyJ') ||
      this.keyPressed('KeyZ') ||
      this.touchPressed('attack') ||
      !!gp0.pressed[2];

    const p1JmpDown =
      this.keyDown('KeyK') ||
      this.keyDown('KeyX') ||
      this.touchDown('jump') ||
      !!gp0.buttons[0];
    const p1JmpPressed =
      this.keyPressed('KeyK') ||
      this.keyPressed('KeyX') ||
      this.touchPressed('jump') ||
      !!gp0.pressed[0];

    this.p1 = {
      moveX: p1x,
      moveY: p1y,
      upPressed:
        this.keyPressed('KeyW') ||
        (!this.twoPlayerKeyboard && this.keyPressed('ArrowUp')) ||
        !!gp0.pressed[12],
      downPressed:
        this.keyPressed('KeyS') ||
        (!this.twoPlayerKeyboard && this.keyPressed('ArrowDown')) ||
        !!gp0.pressed[13],
      leftPressed:
        this.keyPressed('KeyA') ||
        (!this.twoPlayerKeyboard && this.keyPressed('ArrowLeft')) ||
        !!gp0.pressed[14],
      rightPressed:
        this.keyPressed('KeyD') ||
        (!this.twoPlayerKeyboard && this.keyPressed('ArrowRight')) ||
        !!gp0.pressed[15],
      attack: p1AtkDown,
      attackPressed: p1AtkPressed,
      jump: p1JmpDown,
      jumpPressed: p1JmpPressed,
      fwdSpecialPressed:
        this.keyPressed('KeyL') ||
        this.keyPressed('KeyC') ||
        this.touchPressed('fwdSpecial') ||
        !!gp0.pressed[1],
      defSpecialPressed:
        this.keyPressed('KeyU') ||
        this.keyPressed('KeyV') ||
        this.touchPressed('defSpecial') ||
        !!gp0.pressed[3],
      dashPressed:
        this.keyPressed('KeyI') ||
        this.keyPressed('ShiftLeft') ||
        this.touchPressed('dash') ||
        !!gp0.pressed[5],
      overdrivePressed:
        this.keyPressed('KeyO') ||
        this.keyPressed('Space') ||
        this.touchPressed('overdrive') ||
        !!gp0.pressed[4] ||
        !!gp0.pressed[6],
      pausePressed:
        this.keyPressed('Escape') ||
        this.keyPressed('KeyP') ||
        this.touchPressed('pause') ||
        !!gp0.pressed[9],
      confirmPressed:
        this.keyPressed('Enter') ||
        this.keyPressed('Space') ||
        p1AtkPressed ||
        p1JmpPressed ||
        !!gp0.pressed[9],
      backPressed: this.keyPressed('Escape') || this.keyPressed('Backspace') || !!gp0.pressed[1],
      doubleTapDir: this.updateDoubleTap(0, p1x),
      doubleTapVert: this.updateDoubleTapVert(0, p1y),
    };

    // Player 2 (Arrows + Numpad / punctuation or Gamepad #2)
    let p2x = 0;
    let p2y = 0;
    if (this.twoPlayerKeyboard) {
      if (this.keyDown('ArrowLeft')) p2x -= 1;
      if (this.keyDown('ArrowRight')) p2x += 1;
      if (this.keyDown('ArrowUp')) p2y -= 1;
      if (this.keyDown('ArrowDown')) p2y += 1;
    }
    if (Math.abs(gp1.moveX) > 0.1) p2x = gp1.moveX;
    if (Math.abs(gp1.moveY) > 0.1) p2y = gp1.moveY;
    const p2Mag = Math.hypot(p2x, p2y);
    if (p2Mag > 1) {
      p2x /= p2Mag;
      p2y /= p2Mag;
    }

    this.p2 = {
      moveX: p2x,
      moveY: p2y,
      upPressed: this.keyPressed('ArrowUp') || !!gp1.pressed[12],
      downPressed: this.keyPressed('ArrowDown') || !!gp1.pressed[13],
      leftPressed: this.keyPressed('ArrowLeft') || !!gp1.pressed[14],
      rightPressed: this.keyPressed('ArrowRight') || !!gp1.pressed[15],
      attack:
        this.keyDown('Numpad1') ||
        this.keyDown('Comma') ||
        !!gp1.buttons[2],
      attackPressed:
        this.keyPressed('Numpad1') ||
        this.keyPressed('Comma') ||
        !!gp1.pressed[2],
      jump:
        this.keyDown('Numpad2') ||
        this.keyDown('Period') ||
        !!gp1.buttons[0],
      jumpPressed:
        this.keyPressed('Numpad2') ||
        this.keyPressed('Period') ||
        !!gp1.pressed[0],
      fwdSpecialPressed:
        this.keyPressed('Numpad3') ||
        this.keyPressed('Slash') ||
        !!gp1.pressed[1],
      defSpecialPressed:
        this.keyPressed('Numpad4') ||
        this.keyPressed('Semicolon') ||
        !!gp1.pressed[3],
      dashPressed:
        this.keyPressed('Numpad5') ||
        this.keyPressed('Quote') ||
        !!gp1.pressed[5],
      overdrivePressed:
        this.keyPressed('Numpad6') ||
        this.keyPressed('ShiftRight') ||
        !!gp1.pressed[4] ||
        !!gp1.pressed[6],
      pausePressed: !!gp1.pressed[9],
      confirmPressed: !!gp1.pressed[9] || this.keyPressed('Numpad1'),
      backPressed: !!gp1.pressed[1],
      doubleTapDir: this.updateDoubleTap(1, p2x),
      doubleTapVert: this.updateDoubleTapVert(1, p2y),
    };

    // Consume latched key presses for this 60 Hz frame
    this.pendingKeyPresses.clear();
    this.prevTouchButtons = { ...this.touchState.buttons };
  }

  public getInput(slot: 0 | 1): InputState {
    return slot === 0 ? this.p1 : this.p2;
  }

  public anyKeyOrPress(): boolean {
    return (
      this.p1.confirmPressed ||
      this.p1.attackPressed ||
      this.p1.jumpPressed ||
      this.p1.pausePressed
    );
  }
}
