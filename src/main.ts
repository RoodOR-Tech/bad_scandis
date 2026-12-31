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

  // Desktop arcade top-bar chrome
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

  // Direct mouse menu click support (640x360 logical coordinates)
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const lx = ((e.clientX - rect.left) / rect.width) * 640;
    const ly = ((e.clientY - rect.top) / rect.height) * 360;
    game.handleCanvasPointer(lx, ly);
  });

  // Live desktop render FPS readout
  const fpsEl = document.getElementById('fps-readout');
  let frames = 0;
  let lastFpsSample = performance.now();

  (window as unknown as { __BAD_SCANDIS__: BadScandisGame }).__BAD_SCANDIS__ = game;

  // Locked 60 Hz deterministic combat physics + interpolated 60-240 Hz PC rendering!
  const loop = new FixedLoop(
    () => game.fixedUpdate(),
    (alpha) => {
      game.render(alpha);
      frames++;
      const now = performance.now();
      if (now - lastFpsSample >= 500) {
        const fps = Math.round((frames * 1000) / (now - lastFpsSample));
        if (fpsEl) fpsEl.textContent = `${fps} FPS`;
        frames = 0;
        lastFpsSample = now;
      }
    }
  );
  loop.start();
}

bootstrap();
