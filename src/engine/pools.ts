import { GRAVITY, POOL_CAPS } from './constants';
import {
  FloatingText,
  GroundDecal,
  Particle,
  ParticleKind,
  ShellCasing,
  SplashRing,
} from './types';

/**
 * Zero-GC pre-allocated VFX pools for 60-120 FPS mobile smoothness.
 * Avoids per-frame heap allocations and array splicing inside simulation/render loops.
 */
export class VfxPools {
  public readonly particles: Particle[];
  public readonly shells: ShellCasing[];
  public readonly splashes: SplashRing[];
  public readonly decals: GroundDecal[];
  public readonly texts: FloatingText[];

  private particleCursor = 0;
  private shellCursor = 0;
  private splashCursor = 0;
  private decalCursor = 0;
  private textCursor = 0;

  constructor() {
    this.particles = Array.from({ length: POOL_CAPS.PARTICLES }, () => ({
      active: false,
      kind: 'spark',
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      color: '#ffffff',
      size: 2,
      life: 0,
      maxLife: 1,
      gravity: 0.16,
      glow: false,
      angle: 0,
    }));

    this.shells = Array.from({ length: POOL_CAPS.SHELLS }, () => ({
      active: false,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      angle: 0,
      vAngle: 0,
      bounces: 0,
      life: 0,
      maxLife: 90,
    }));

    this.splashes = Array.from({ length: POOL_CAPS.SPLASHES }, () => ({
      active: false,
      x: 0,
      y: 0,
      life: 0,
      maxLife: 14,
      maxRadius: 5,
    }));

    this.decals = Array.from({ length: POOL_CAPS.DECALS }, () => ({
      active: false,
      kind: 'crater',
      x: 0,
      y: 0,
      radius: 28,
      life: 0,
      maxLife: 180,
    }));

    this.texts = Array.from({ length: POOL_CAPS.TEXTS }, () => ({
      active: false,
      x: 0,
      y: 0,
      z: 0,
      text: '',
      color: '#ffffff',
      life: 0,
      maxLife: 42,
      scale: 1,
    }));
  }

  public clear(): void {
    for (const p of this.particles) p.active = false;
    for (const s of this.shells) s.active = false;
    for (const sp of this.splashes) sp.active = false;
    for (const d of this.decals) d.active = false;
    for (const t of this.texts) t.active = false;
  }

  public spawnParticles(
    x: number,
    y: number,
    z: number,
    color: string,
    count: number,
    speed = 3.2,
    glow = false,
    kind: ParticleKind = 'spark'
  ): void {
    const cap = this.particles.length;
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % cap;
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.85) * speed;
      p.active = true;
      p.kind = kind;
      p.x = x;
      p.y = y;
      p.z = z;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd * 0.35;
      p.vz = kind === 'rune_ring' ? 0 : 1.4 + Math.random() * 3.4;
      p.color = color;
      p.size = kind === 'rune_ring' ? 14 : kind === 'hit_ray' ? 7 : 2 + Math.floor(Math.random() * 3.5);
      p.life = kind === 'rune_ring' ? 16 : 14 + Math.floor(Math.random() * 14);
      p.maxLife = p.life;
      p.gravity = kind === 'rune_ring' || kind === 'hit_ray' || kind === 'lightning' ? 0.02 : 0.2;
      p.glow = glow;
      p.angle = ang;
    }
  }

  public spawnHitSparks(x: number, y: number, z: number, heavy: boolean): void {
    // High-contrast radial arcade hit-sparks!
    this.spawnParticles(x, y, z, '#ffffff', heavy ? 6 : 4, heavy ? 4.8 : 3.2, true, 'hit_ray');
    this.spawnParticles(
      x,
      y,
      z,
      heavy ? '#ffe066' : '#ff8c42',
      heavy ? 10 : 5,
      heavy ? 4.2 : 2.8,
      true,
      'spark'
    );
  }

  public spawnShellCasing(x: number, y: number, z: number, facing: 1 | -1): void {
    const s = this.shells[this.shellCursor];
    this.shellCursor = (this.shellCursor + 1) % this.shells.length;
    s.active = true;
    s.x = x;
    s.y = y;
    s.z = z;
    s.vx = -facing * (1.5 + Math.random() * 1.4);
    s.vy = (Math.random() - 0.5) * 0.6;
    s.vz = 2.8 + Math.random() * 1.5;
    s.angle = Math.random() * Math.PI;
    s.vAngle = (Math.random() > 0.5 ? 1 : -1) * (0.28 + Math.random() * 0.2);
    s.bounces = 0;
    s.life = 88;
    s.maxLife = 88;
  }

  public spawnSplash(x: number, y: number, maxRadius = 4.5): void {
    const sp = this.splashes[this.splashCursor];
    this.splashCursor = (this.splashCursor + 1) % this.splashes.length;
    sp.active = true;
    sp.x = x;
    sp.y = y;
    sp.life = 14;
    sp.maxLife = 14;
    sp.maxRadius = maxRadius;
  }

  public spawnDecal(
    kind: GroundDecal['kind'],
    x: number,
    y: number,
    radius = 34,
    duration = 210
  ): void {
    const d = this.decals[this.decalCursor];
    this.decalCursor = (this.decalCursor + 1) % this.decals.length;
    d.active = true;
    d.kind = kind;
    d.x = x;
    d.y = y;
    d.radius = radius;
    d.life = duration;
    d.maxLife = duration;
  }

  public spawnText(
    x: number,
    y: number,
    z: number,
    text: string,
    color: string,
    scale = 1
  ): void {
    const t = this.texts[this.textCursor];
    this.textCursor = (this.textCursor + 1) % this.texts.length;
    t.active = true;
    t.x = x;
    t.y = y;
    t.z = z;
    t.text = text;
    t.color = color;
    t.life = 44;
    t.maxLife = 44;
    t.scale = scale;
  }

  public update(onShellBounce?: () => void): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.x += p.vx;
      p.y += p.vy;
      p.vz -= p.gravity;
      p.z = Math.max(0, p.z + p.vz);
      if (p.kind === 'rune_ring') {
        p.size += 2.2;
      }
      p.life--;
      if (p.life <= 0) p.active = false;
    }

    for (const s of this.shells) {
      if (!s.active) continue;
      s.x += s.vx;
      s.y += s.vy;
      s.vz -= GRAVITY * 0.65;
      s.z += s.vz;
      s.angle += s.vAngle;
      if (s.z <= 0) {
        s.z = 0;
        if (s.bounces < 2 && Math.abs(s.vz) > 1.0) {
          s.vz = -s.vz * 0.45;
          s.vx *= 0.62;
          s.vAngle *= 0.6;
          s.bounces++;
          if (s.bounces === 1 && onShellBounce) onShellBounce();
        } else {
          s.vz = 0;
          s.vx *= 0.72;
          s.vAngle = 0;
        }
      }
      s.life--;
      if (s.life <= 0) s.active = false;
    }

    for (const sp of this.splashes) {
      if (!sp.active) continue;
      sp.life--;
      if (sp.life <= 0) sp.active = false;
    }

    for (const d of this.decals) {
      if (!d.active) continue;
      d.life--;
      if (d.life <= 0) d.active = false;
    }

    for (const t of this.texts) {
      if (!t.active) continue;
      t.z += 0.7;
      t.life--;
      if (t.life <= 0) t.active = false;
    }
  }
}
