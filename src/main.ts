import './styles.css';
import { SoundEngine } from './audio/soundEngine';
import { InputManager } from './engine/input';
import { FixedLoop } from './engine/loop';
import { BadScandisGame } from './game/gameEngine';

function bootstrap(): void {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  if (!canvas) throw new Error('Missing #game-canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to acquire 2D context');

  const input = new InputManager();
  const sound = new SoundEngine();
  const game = new BadScandisGame(ctx, input, sound);

  // Bind mobile landscape virtual touch deck
  const touchOverlay = document.getElementById('touch-controls');
  const dpadZone = document.getElementById('dpad-zone');
  const dpadKnob = document.getElementById('dpad-knob');
  const actionBtns = document.querySelectorAll<HTMLElement>('[data-action]');
  input.bindTouchControls(dpadZone, dpadKnob, actionBtns);

  let touchMode: 'auto' | 'on' | 'off' = 'auto';
  const applyTouchVisibility = () => {
    if (!touchOverlay) return;
    const show =
      touchMode === 'on' || (touchMode === 'auto' && input.touchAutoDetected);
    touchOverlay.classList.toggle('hidden', !show);
  };
  applyTouchVisibility();

  // Top bar arcade chrome controls
  const btnMute = document.getElementById('btn-mute');
  btnMute?.addEventListener('click', () => {
    sound.unlock();
    const muted = sound.toggleMute();
    btnMute.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
  });

  const crtOverlay = document.getElementById('crt-overlay');
  const btnCrt = document.getElementById('btn-crt');
  let crtOn = true;
  btnCrt?.addEventListener('click', () => {
    crtOn = !crtOn;
    crtOverlay?.classList.toggle('off', !crtOn);
    btnCrt.textContent = crtOn ? 'CRT: ON' : 'CRT: OFF';
  });

  const btnTouch = document.getElementById('btn-touch-toggle');
  btnTouch?.addEventListener('click', () => {
    touchMode = touchMode === 'auto' ? 'on' : touchMode === 'on' ? 'off' : 'auto';
    btnTouch.textContent = `TOUCH: ${touchMode.toUpperCase()}`;
    applyTouchVisibility();
  });

  const helpModal = document.getElementById('controls-modal');
  const btnHelp = document.getElementById('btn-help');
  const btnCloseHelp = document.getElementById('btn-close-help');
  btnHelp?.addEventListener('click', () => helpModal?.classList.remove('hidden'));
  btnCloseHelp?.addEventListener('click', () => helpModal?.classList.add('hidden'));
  helpModal?.addEventListener('click', (e) => {
    if (e.target === helpModal) helpModal.classList.add('hidden');
  });

  const btnFull = document.getElementById('btn-fullscreen');
  btnFull?.addEventListener('click', () => {
    const shell = document.getElementById('stage-shell');
    if (!document.fullscreenElement) {
      void shell?.requestFullscreen?.();
    } else {
      void document.exitFullscreen?.();
    }
  });

  // Portrait mobile rotate hint
  const rotateHint = document.getElementById('rotate-hint');
  if (input.touchAutoDetected && rotateHint) {
    rotateHint.classList.add('mobile-portrait');
  }

  // Direct mouse/touch menu click support (640x360 logical coordinates)
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const lx = ((e.clientX - rect.left) / rect.width) * 640;
    const ly = ((e.clientY - rect.top) / rect.height) * 360;
    game.handleCanvasPointer(lx, ly);
  });

  // Expose debug handle for playtesting / custom sprite-sheet hot-swapping
  (window as unknown as { __BAD_SCANDIS__: BadScandisGame }).__BAD_SCANDIS__ = game;

  // Start locked 60 Hz fixed-timestep loop with interpolated 60-120 Hz rendering!
  const loop = new FixedLoop(
    () => game.fixedUpdate(),
    (alpha) => game.render(alpha)
  );
  loop.start();
}

bootstrap();
