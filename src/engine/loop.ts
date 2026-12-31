import { FIXED_DT, MAX_FRAME_DT } from './constants';

/**
 * Locked 60 Hz fixed-timestep game loop.
 * Decouples simulation physics from variable display refresh rates (60/90/120/144 Hz)
 * so combat frame data, hit-stop, and combo windows are 100% deterministic.
 */
export class FixedLoop {
  private rafId: number | null = null;
  private lastTime = 0;
  private accumulator = 0;
  private running = false;

  constructor(
    private readonly onFixedUpdate: (dt: number) => void,
    private readonly onRender: (alpha: number) => void
  ) {}

  public start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.accumulator = 0;
    this.rafId = requestAnimationFrame(this.tick);
  }

  public stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private tick = (now: number): void => {
    if (!this.running) return;

    let frameDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    if (frameDt > MAX_FRAME_DT) frameDt = MAX_FRAME_DT;
    if (frameDt < 0) frameDt = 0;

    this.accumulator += frameDt;
    while (this.accumulator >= FIXED_DT) {
      this.onFixedUpdate(FIXED_DT);
      this.accumulator -= FIXED_DT;
    }

    this.onRender(this.accumulator / FIXED_DT);
    this.rafId = requestAnimationFrame(this.tick);
  };
}
