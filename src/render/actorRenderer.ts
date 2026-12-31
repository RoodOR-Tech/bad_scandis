import {
  DestructibleProp,
  EnemyEntity,
  FloatingText,
  GroundDecal,
  HeroEntity,
  LightSource,
  Particle,
  PickupItem,
  Projectile,
  ScooterHazard,
  ShellCasing,
} from '../engine/types';
import { SpriteSheetRegistry } from './spriteRegistry';

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * HD-2D Hi-Bit Actor & VFX Renderer (v0.2)
 * - Articulated 96x128 Hi-Bit fighters (~88-92px tall standing anatomy) matching the 16-bit HUD portraits!
 * - 4-value cluster shading, outlines, specular rim-lighting from nearby neon signs, weapon smear arcs.
 * - ZERO generic colored foot ovals: uses grounded two-stage dark elliptical contact shadows scaling with jump height.
 * - Textured destructible props (wood-grain IPA crates, CRT arcade cabs, ribbed trash cans, frosted kombucha kegs).
 * - Crisp combat VFX: ejecting spinning brass shell casings, Elder Futhark rune rings, jagged lightning, faceted ice blocks, ground craters.
 */
export class ActorRenderer {
  constructor(private readonly sprites: SpriteSheetRegistry) {}

  /**
   * Grounded two-stage dark elliptical contact shadow anchored to the wet asphalt.
   * Shrinks and softens proportionally with jump altitude z.
   */
  public drawContactShadow(
    ctx: CanvasRenderingContext2D,
    screenX: number,
    groundY: number,
    radiusX: number,
    z: number
  ): void {
    const scale = Math.max(0.38, Math.min(1, 1 - z / 150));
    const alpha = Math.max(0.24, Math.min(1, 1 - z / 190));
    const rx = Math.round(radiusX * scale);
    const ry = Math.max(3, Math.round(radiusX * 0.32 * scale));

    ctx.save();
    // Soft outer penumbra
    ctx.fillStyle = `rgba(4, 7, 14, ${(0.32 * alpha).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(Math.round(screenX), Math.round(groundY) + 1, rx + 4, ry + 2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Dense dark contact core
    ctx.fillStyle = `rgba(3, 5, 11, ${(0.64 * alpha).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(Math.round(screenX), Math.round(groundY), rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  public drawDecals(
    ctx: CanvasRenderingContext2D,
    decals: GroundDecal[],
    cameraX: number
  ): void {
    for (const d of decals) {
      if (!d.active) continue;
      const sx = Math.round(d.x - cameraX);
      const sy = Math.round(d.y);
      const alpha = Math.min(1, d.life / 40);
      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      if (d.kind === 'crater') {
        // Midgard Suplex radial cracked asphalt crater!
        ctx.fillStyle = '#090b12';
        ctx.beginPath();
        ctx.ellipse(sx, sy, d.radius * 0.85, d.radius * 0.32, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#394257';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2 + 0.2;
          ctx.beginPath();
          ctx.moveTo(sx + Math.cos(ang) * 6, sy + Math.sin(ang) * 2.5);
          ctx.lineTo(sx + Math.cos(ang) * d.radius * 1.15, sy + Math.sin(ang) * d.radius * 0.44);
          ctx.stroke();
        }
      } else if (d.kind === 'scorch') {
        ctx.fillStyle = 'rgba(20, 48, 22, 0.55)';
        ctx.beginPath();
        ctx.ellipse(sx, sy, d.radius, d.radius * 0.36, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(125, 255, 102, 0.45)';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(120, 235, 255, 0.32)';
        ctx.beginPath();
        ctx.ellipse(sx, sy, d.radius, d.radius * 0.35, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  /**
   * Computes subtle colored rim highlight from nearest active 2D neon/combat light source!
   */
  private sampleRimColor(wx: number, wy: number, lights: LightSource[]): string | null {
    let best = 0;
    let col: string | null = null;
    for (const l of lights) {
      if (l.screenSpace) continue;
      const d = Math.hypot(l.x - wx, (l.y - wy) * 1.2);
      if (d < l.radius * 1.35) {
        const strength = (1 - d / (l.radius * 1.35)) * l.intensity;
        if (strength > best) {
          best = strength;
          col = l.color;
        }
      }
    }
    return best > 0.08 ? col : null;
  }

  private drawLariatVfx(
    ctx: CanvasRenderingContext2D,
    wx: number,
    sx: number,
    sy: number,
    tick: number,
    lights: LightSource[]
  ): void {
    ctx.save();
    const spin = tick * 0.65;
    ctx.strokeStyle = '#6cf0ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(sx, sy - 46, 56, 18, 0, spin, spin + Math.PI * 1.35);
    ctx.stroke();
    ctx.strokeStyle = '#ffe966';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(sx, sy - 54, 46, 14, 0, -spin, -spin + Math.PI * 1.3);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    for (let b = 0; b < 3; b++) {
      const a0 = spin + b * 2.1;
      const lx = sx + Math.cos(a0) * 44;
      const ly = sy - 48 + Math.sin(a0) * 14;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 46);
      ctx.lineTo((sx + lx) / 2 + ((tick + b) % 5) - 2, (sy - 46 + ly) / 2 - 5);
      ctx.lineTo(lx, ly);
      ctx.stroke();
    }
    ctx.restore();
    lights.push({ x: wx, y: sy - 46, radius: 112, color: '#5ce1e6', intensity: 0.48 });
  }

  private drawRavensVfx(
    ctx: CanvasRenderingContext2D,
    hero: HeroEntity,
    wx: number,
    sx: number,
    sy: number,
    tick: number,
    lights: LightSource[]
  ): void {
    for (let r = 0; r < 2; r++) {
      const ang = hero.ravenAngle + r * Math.PI;
      const rx = Math.round(sx + Math.cos(ang) * 48);
      const ry = Math.round(sy - 64 + Math.sin(ang) * 16);
      const wingFrame = Math.floor((tick + r * 4) / 4) % 4;
      const wingY = [-7, -2, 4, -1][wingFrame];
      ctx.save();
      ctx.fillStyle = '#0d101c';
      ctx.fillRect(rx - 7, ry - 4, 14, 7);
      ctx.fillStyle = '#242b42';
      ctx.fillRect(rx - 5, ry - 3, 10, 4);
      ctx.fillStyle = '#151929';
      ctx.fillRect(rx - 14, ry + wingY, 9, 4);
      ctx.fillRect(rx + 5, ry + wingY, 9, 4);
      ctx.fillStyle = '#f5c242';
      ctx.fillRect(rx - 14, ry + wingY, 9, 1);
      ctx.fillRect(rx + 5, ry + wingY, 9, 1);
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(rx + 7, ry - 2, 4, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(rx + 3, ry - 3, 2, 2);
      ctx.restore();
      lights.push({ x: wx + Math.cos(ang) * 48, y: ry, radius: 44, color: '#f5c242', intensity: 0.36 });
    }
  }

  /**
   * Crisp arcade combat smears, muzzle bursts, rune rings, and Overdrive VFX layered
   * directly onto the painted Hi-Bit sprites for maximum Streets-of-Rage-4 impact feel!
   */
  private drawHeroSpriteCombatVfx(
    ctx: CanvasRenderingContext2D,
    hero: HeroEntity,
    wx: number,
    sx: number,
    sy: number,
    tick: number,
    lights: LightSource[]
  ): void {
    const isOdin = hero.heroId === 'odin';
    const f = hero.facing;

    // Overdrive aura VFX
    if (hero.lariatTimer > 0) {
      this.drawLariatVfx(ctx, wx, sx, sy, tick, lights);
    }
    if (hero.ravensTimer > 0) {
      this.drawRavensVfx(ctx, hero, wx, sx, sy, tick, lights);
    }

    ctx.save();
    ctx.translate(Math.round(sx), Math.round(sy));
    ctx.scale(f, 1);

    // 1. Hand-to-hand kick & finisher kinetic smear trails!
    if (
      (hero.action === 'attack3' && hero.actionFrame >= 3 && hero.actionFrame <= 9) ||
      (isOdin && hero.action === 'attack4' && hero.actionFrame >= 3 && hero.actionFrame <= 12)
    ) {
      const high = isOdin && hero.action === 'attack4';
      ctx.strokeStyle = high ? '#ffe066' : '#5ce1e6';
      ctx.lineWidth = high ? 4 : 3;
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.arc(8, high ? -52 : -44, high ? 42 : 34, -0.75, 0.45);
      ctx.stroke();
    } else if (!isOdin && hero.action === 'attack4' && hero.actionFrame >= 5 && hero.actionFrame <= 12) {
      // El Monstro Overhead Hammerfist slam arc!
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 6;
      ctx.globalAlpha = 0.82;
      ctx.beginPath();
      ctx.arc(16, -54, 40, -1.65, 0.75);
      ctx.stroke();
    }

    // 2. Hold-to-Charge Signature Weapon Skill VFX!
    if (hero.action === 'charge_attack') {
      if (isOdin) {
        const firingBurst =
          Math.abs(hero.actionFrame - 4) <= 2 ||
          Math.abs(hero.actionFrame - 9) <= 2 ||
          Math.abs(hero.actionFrame - 14) <= 2;
        if (firingBurst) {
          const fx = 42;
          const fy = -63;
          ctx.fillStyle = '#5ce1e6';
          ctx.beginPath();
          ctx.moveTo(fx - 2, fy);
          ctx.lineTo(fx + 22, fy - 8);
          ctx.lineTo(fx + 12, fy);
          ctx.lineTo(fx + 22, fy + 8);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(fx, fy - 3, 11, 6);
          lights.push({ x: wx + f * 44, y: sy - 63, radius: 82, color: '#5ce1e6', intensity: 0.52 });
        }
      } else if (hero.actionFrame >= 4 && hero.actionFrame <= 14) {
        // El Monstro Thunder-Axe Guitar Cleave glowing cyan & gold crescent!
        ctx.strokeStyle = '#5ce1e6';
        ctx.lineWidth = 11;
        ctx.globalAlpha = 0.86;
        ctx.beginPath();
        ctx.arc(18, -56, 56, -1.8, 0.95);
        ctx.stroke();
        ctx.strokeStyle = '#ffe066';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(18, -56, 59, -1.6, 0.85);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(18, -56, 54, -1.4, 0.7);
        ctx.stroke();
        lights.push({ x: wx + f * 38, y: sy - 54, radius: 118, color: '#5ce1e6', intensity: 0.58 });
      }
    }

    // 3. Odin Gungnir's Golden Rune Railgun Muzzle + Spinning Elder Futhark Rune Ring!
    if (isOdin && hero.action === 'fwd_special' && hero.actionFrame >= 2 && hero.actionFrame <= 11) {
      const fx = 46;
      const fy = -58;
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.moveTo(fx - 4, fy);
      ctx.lineTo(fx + 32, fy - 12);
      ctx.lineTo(fx + 18, fy);
      ctx.lineTo(fx + 32, fy + 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(fx, fy - 4, 16, 8);
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(fx + 4, fy, 8, 18 + hero.actionFrame * 1.4, 0, 0, Math.PI * 2);
      ctx.stroke();
      lights.push({ x: wx + f * 50, y: sy - 58, radius: 126, color: '#f5c242', intensity: 0.65 });
    }

    // 4. Odin Bifröst Warp Prismatic Energy Flash!
    if (isOdin && hero.action === 'def_special' && hero.actionFrame < 12) {
      const colors = ['#ff4d8d', '#ffe066', '#5ce1e6'];
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = colors[i];
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.72 * (1 - hero.actionFrame / 12);
        ctx.beginPath();
        ctx.ellipse(0, -34, 24 + i * 8 + hero.actionFrame * 2, 12 + i * 5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      lights.push({ x: wx, y: sy - 34, radius: 96, color: '#5ce1e6', intensity: 0.45 });
    }

    ctx.restore();
  }

  public drawHero(
    ctx: CanvasRenderingContext2D,
    hero: HeroEntity,
    cameraX: number,
    alpha: number,
    tick: number,
    lights: LightSource[]
  ): void {
    const ix = lerp(hero.prevX, hero.x, alpha);
    const iy = lerp(hero.prevY, hero.y, alpha);
    const iz = lerp(hero.prevZ, hero.z, alpha);

    // Localized hit-stop micro-vibration!
    const vibX =
      hero.localHitStopFrames > 0 ? (tick % 2 === 0 ? 1.5 : -1.5) : 0;

    const sx = Math.round(ix - cameraX + vibX);
    const sy = Math.round(iy - iz);

    // Grounded soft contact shadow (NO colored oval!)
    this.drawContactShadow(ctx, Math.round(ix - cameraX), iy, 22, iz);

    if (
      hero.invulnFrames > 0 &&
      Math.floor(hero.invulnFrames / 3) % 2 === 0 &&
      hero.action !== 'overdrive'
    ) {
      ctx.save();
      ctx.globalAlpha = 0.5;
      this.drawHeroHiBit(ctx, hero, ix, iy, sx, sy, tick, lights);
      ctx.restore();
      return;
    }

    this.drawHeroHiBit(ctx, hero, ix, iy, sx, sy, tick, lights);
  }

  private drawHeroHiBit(
    ctx: CanvasRenderingContext2D,
    hero: HeroEntity,
    wx: number,
    wy: number,
    sx: number,
    sy: number,
    tick: number,
    lights: LightSource[]
  ): void {
    const isOdin = hero.heroId === 'odin';
    const flash = hero.flashFrames > 0;

    // Subtle fading P1/P2 overhead micro-chevron right after spawn (replaces foot oval!)
    if (hero.spawnBadgeFrames > 0) {
      const a = Math.min(1, hero.spawnBadgeFrames / 30);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = hero.slot === 0 ? '#ffe066' : '#5ce1e6';
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(hero.isAI ? 'AI' : `P${hero.slot + 1}`, sx, sy - 102);
      ctx.beginPath();
      ctx.moveTo(sx - 4, sy - 99);
      ctx.lineTo(sx + 4, sy - 99);
      ctx.lineTo(sx, sy - 94);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Hold-to-Charge Norse Aura & compact overhead charge indicator!
    if (hero.chargeFrames > 8) {
      const chargePct = Math.min(1, hero.chargeFrames / 36);
      const cCol = isOdin ? '#ffe066' : '#5ce1e6';
      ctx.save();
      const pulse = hero.chargeReady ? 0.48 + Math.sin(tick * 0.55) * 0.25 : 0.24 * chargePct;
      ctx.strokeStyle = hero.chargeReady && Math.floor(tick / 4) % 2 === 0 ? '#ffffff' : cCol;
      ctx.lineWidth = hero.chargeReady ? 2.5 : 1.5;
      ctx.globalAlpha = pulse;
      ctx.beginPath();
      ctx.ellipse(sx, sy - 46, 26 + chargePct * 9, 44 + chargePct * 6, 0, 0, Math.PI * 2);
      ctx.stroke();
      const cw = 36;
      const cx = sx - cw / 2;
      const cy = sy - 108;
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = '#090c14';
      ctx.fillRect(cx - 1, cy - 1, cw + 2, 6);
      ctx.fillStyle = hero.chargeReady && Math.floor(tick / 4) % 2 === 0 ? '#ffffff' : cCol;
      ctx.fillRect(cx, cy, Math.round(cw * chargePct), 4);
      ctx.restore();
      if (hero.chargeReady) {
        lights.push({ x: wx, y: sy - 46, radius: 78, color: cCol, intensity: 0.38 });
      }
    }

    // Fimbulwinter Riff frost shockwave ground ring (drawn underneath El Monstro's kneeling shred!)
    if (!isOdin && hero.action === 'def_special') {
      const prog = hero.actionFrame / Math.max(1, hero.actionDuration);
      ctx.save();
      ctx.strokeStyle = '#9ff7ff';
      ctx.lineWidth = 4;
      ctx.globalAlpha = 1 - prog;
      ctx.beginPath();
      ctx.ellipse(sx, sy - 12, 28 + prog * 110, 11 + prog * 42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(sx, sy - 14, 20 + prog * 88, 8 + prog * 30, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      lights.push({ x: wx, y: sy - 24, radius: 140, color: '#6cf0ff', intensity: 0.54 * (1 - prog) });
    }

    // === ALTERED BEAST TIER 2 -> TIER 5 FULL ASGARDIAN ASCENSION AURA! ===
    if (hero.evolutionTier >= 2) {
      const isTier5 = hero.evolutionTier >= 5;
      const isTier4 = hero.evolutionTier >= 4;
      const isTier3 = hero.evolutionTier >= 3;
      const auraCol = isTier5
        ? isOdin
          ? '#fff3a8'
          : '#7ef9ff'
        : isOdin
          ? '#ffe066'
          : isTier4
            ? '#d894ff'
            : '#5ce1e6';
      const sparkCount = isTier5 ? 18 : isTier4 ? 14 : isTier3 ? 10 : 6;
      ctx.save();

      // Tier 5 Full Asgardian Ascension radiant Valkyrie wing-arcs behind shoulders (strictly NO foot ring!)
      if (isTier5) {
        const wingPulse = 0.34 + Math.sin(tick * 0.22) * 0.14;
        ctx.globalAlpha = wingPulse;
        ctx.strokeStyle = isOdin ? '#ffe878' : '#7ef9ff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(sx - 6, sy - 64);
        ctx.quadraticCurveTo(sx - 34, sy - 86, sx - 26, sy - 44);
        ctx.moveTo(sx + 6, sy - 64);
        ctx.quadraticCurveTo(sx + 34, sy - 86, sx + 26, sy - 44);
        ctx.stroke();
      }

      // Rising crackling Altered Beast Norse energy sparks around evolved silhouette!
      for (let sp = 0; sp < sparkCount; sp++) {
        const ang =
          tick * (isTier5 ? 0.24 : isTier4 ? 0.21 : isTier3 ? 0.18 : 0.14) +
          sp * ((Math.PI * 2) / sparkCount);
        const rise = (tick * (isTier5 ? 3.2 : isTier4 ? 2.8 : isTier3 ? 2.4 : 1.9) + sp * 8) % 102;
        const px = Math.round(sx + Math.cos(ang) * (20 + (sp % 3) * 6));
        const py = Math.round(sy - 10 - rise);
        ctx.globalAlpha = (1 - rise / 102) * (isTier5 ? 1.0 : isTier4 ? 0.96 : isTier3 ? 0.92 : 0.8);
        ctx.fillStyle =
          sp % 3 === 0
            ? '#ffffff'
            : isTier5 && sp % 4 === 1
              ? isOdin
                ? '#7ef9ff'
                : '#ffe878'
              : isTier4 && sp % 4 === 1
                ? '#5ce1e6'
                : auraCol;
        ctx.fillRect(px - 1, py - 2, isTier3 && sp % 2 === 0 ? 3 : 2, isTier5 ? 8 : isTier4 ? 7 : isTier3 ? 6 : 5);
      }
      ctx.restore();
      lights.push({
        x: wx,
        y: sy - 48,
        radius: isTier5 ? 124 : isTier4 ? 104 : isTier3 ? 88 : 66,
        color: auraCol,
        intensity: isTier5 ? 0.5 : isTier4 ? 0.42 : isTier3 ? 0.36 : 0.28,
      });

      // Tier 3+ kinetic afterimage ghost (Tier 4 twin, Tier 5 TRIPLE Asgardian afterimages!) during bursts!
      const isBurstAction =
        hero.action === 'dash' ||
        hero.action === 'attack4' ||
        hero.action === 'charge_attack' ||
        hero.action === 'fwd_special' ||
        hero.action === 'def_special' ||
        hero.action === 'overdrive';
      if (isTier3 && isBurstAction) {
        if (isTier5) {
          ctx.save();
          ctx.globalAlpha = 0.14;
          this.sprites.drawHeroAtlas(ctx, hero, sx - hero.facing * 32, sy, tick - 6, false);
          ctx.restore();
        }
        if (isTier4) {
          ctx.save();
          ctx.globalAlpha = 0.2;
          this.sprites.drawHeroAtlas(ctx, hero, sx - hero.facing * 22, sy, tick - 4, false);
          ctx.restore();
        }
        ctx.save();
        ctx.globalAlpha = isTier4 ? 0.36 : 0.28;
        this.sprites.drawHeroAtlas(ctx, hero, sx - hero.facing * 12, sy, tick - 2, false);
        ctx.restore();
      }
    }

    if (hero.powerUpAnimFrames > 0) {
      const pCol = isOdin ? '#ffe066' : '#5ce1e6';
      const pct = hero.powerUpAnimFrames / 96;
      ctx.save();
      ctx.globalAlpha = Math.min(0.85, pct * 1.2);
      // Blazing Altered Beast vertical power-up beam & shockwaves!
      const beamW = 24 + (1 - pct) * 26;
      ctx.fillStyle = pCol;
      ctx.globalAlpha = pct * 0.34;
      ctx.fillRect(Math.round(sx - beamW / 2), 0, Math.round(beamW), sy);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = pct * 0.85;
      ctx.beginPath();
      ctx.moveTo(sx - 8, 0);
      ctx.lineTo(sx + 6, sy * 0.35);
      ctx.lineTo(sx - 10, sy * 0.65);
      ctx.lineTo(sx, sy - 20);
      ctx.stroke();
      ctx.restore();
      lights.push({ x: wx, y: sy - 48, radius: 145, color: pCol, intensity: 0.6 * pct });
    }

    // === PRIMARY RENDERER: PACKED 19-FRAME PAINTED HI-BIT SPRITE ATLAS ===
    if (
      this.sprites.drawHeroAtlas(ctx, hero, sx, sy, tick, flash) ||
      this.sprites.drawIfRegistered(ctx, hero.heroId, hero.action, tick, sx, sy, hero.facing)
    ) {
      this.drawHeroSpriteCombatVfx(ctx, hero, wx, sx, sy, tick, lights);
      return;
    }

    // === PROCEDURAL FALLBACK (only while atlas PNGs are still loading or in headless tests) ===
    const rim = this.sampleRimColor(wx, wy, lights);
    const walking = hero.action === 'walk';
    // 6-8 frame articulated stride phase
    const walkPhase = walking ? Math.floor((tick * 0.28) % 8) : 0;
    const walkRad = (walkPhase / 8) * Math.PI * 2;
    const stride = walking ? Math.sin(walkRad) * 11 : 0;
    const liftL = walking ? Math.max(0, -Math.cos(walkRad) * 5) : 0;
    const liftR = walking ? Math.max(0, Math.cos(walkRad) * 5) : 0;
    const idleStep = Math.floor((tick / 10) % 6);
    const breath = walking
      ? Math.abs(Math.cos(walkRad)) * 2.5
      : [0, 0.8, 1.5, 1.8, 1.2, 0.4][idleStep];
    const idleFlair = hero.action === 'idle' && hero.idleFrames > 140;

    // Overdrive aura: El Monstro's Jörmungandr Lariat lightning whirlwind
    if (hero.lariatTimer > 0) {
      this.drawLariatVfx(ctx, wx, sx, sy, tick, lights);
    }

    // Odin's Huginn & Muninn animated multi-frame pixel ravens
    if (hero.ravensTimer > 0) {
      this.drawRavensVfx(ctx, hero, wx, sx, sy, tick, lights);
    }

    ctx.save();
    ctx.translate(sx, Math.round(sy - breath));

    // Action transforms (SoR3 roll, knockdown, slide, lariat spin)
    if (hero.action === 'knockdown' || hero.action === 'ko') {
      ctx.translate(0, -14);
      ctx.rotate(-hero.facing * (Math.PI / 2));
    } else if (hero.action === 'evade_roll') {
      const prog = hero.actionFrame / Math.max(1, hero.actionDuration);
      ctx.translate(0, -28);
      ctx.rotate(prog * Math.PI * 2 * hero.facing);
      ctx.translate(0, 28);
      ctx.scale(hero.facing, 1);
    } else if (hero.lariatTimer > 0) {
      const spinFlip = Math.floor(tick / 3) % 2 === 0 ? 1 : -1;
      ctx.scale(spinFlip, 1);
    } else {
      ctx.scale(hero.facing, 1);
    }

    // Sleipnir Slide low baseball-slide kick posture
    if (isOdin && hero.action === 'dash') {
      ctx.translate(0, 18);
      ctx.rotate(-0.48);
    }
    // Fimbulwinter knee-drop rock stance
    if (!isOdin && hero.action === 'def_special') {
      ctx.translate(0, 10);
    }

    // 4-value Hi-Bit Palette (deep shadow, base, mid-lit, highlight)
    const outline = '#090c14';
    const skinBase = flash ? '#ffffff' : '#e8b38c';
    const skinShade = flash ? '#ffffff' : '#bf805a';
    const skinHi = flash ? '#ffffff' : '#ffdac0';

    const hairDark = flash ? '#ffffff' : isOdin ? '#24150c' : '#0c0e14';
    const hairBase = flash ? '#ffffff' : isOdin ? '#422818' : '#1b1f2b';
    const hairHi = flash ? '#ffffff' : isOdin ? '#69442c' : '#3a4257';

    // Proportions: Odin 6'0" (~92px tall, rangy) vs El Monstro 5'10" (~88px tall, wider shoulders)
    const legH = isOdin ? 34 : 31;
    const torsoH = isOdin ? 32 : 30;
    const torsoW = isOdin ? 26 : 32;
    const torsoTop = -legH - torsoH;

    // Attack posture lean & recoil
    const atkProg =
      hero.actionDuration > 0 ? hero.actionFrame / hero.actionDuration : 0;
    const isAttacking =
      hero.action === 'attack1' ||
      hero.action === 'attack2' ||
      hero.action === 'attack3' ||
      hero.action === 'attack4' ||
      hero.action === 'charge_attack' ||
      hero.action === 'air_attack' ||
      hero.action === 'fwd_special';
    const torsoLean = isAttacking && atkProg > 0.15 && atkProg < 0.75 ? 4 : walking ? 2 : 0;

    // Check active kick animations!
    const isKickFrame =
      (hero.action === 'attack3' && hero.actionFrame >= 2 && hero.actionFrame <= 10) ||
      (isOdin && hero.action === 'attack4' && hero.actionFrame >= 2 && hero.actionFrame <= 13) ||
      hero.action === 'air_attack';

    // === BACK LEG ===
    const bLegX = Math.round(-7 - stride * 0.65);
    const bLegY = Math.round(-legH - liftL);
    ctx.fillStyle = outline;
    ctx.fillRect(bLegX - 1, bLegY - 1, 11, legH - 6);
    ctx.fillStyle = flash ? '#fff' : isOdin ? '#1a2233' : '#161b29';
    ctx.fillRect(bLegX, bLegY, 9, legH - 8);
    ctx.fillStyle = flash ? '#fff' : isOdin ? '#2a354d' : '#252c40';
    ctx.fillRect(bLegX + 2, bLegY, 4, legH - 10);
    // Back boot with sole & toe highlight
    ctx.fillStyle = outline;
    ctx.fillRect(bLegX - 2, -9 - liftL, 14, 9);
    ctx.fillStyle = '#1b1f2b';
    ctx.fillRect(bLegX - 1, -8 - liftL, 12, 6);
    ctx.fillStyle = '#40495e';
    ctx.fillRect(bLegX + 6, -7 - liftL, 4, 2);

    // === FRONT LEG (DYNAMIC KICK EXTENSION ON ATTACK3 / ROUNDHOUSE / FLYING KICK!) ===
    if (isKickFrame) {
      const highKick = isOdin && hero.action === 'attack4';
      const kickY = highKick ? -46 : hero.action === 'air_attack' ? -30 : -34;
      const kickLen = highKick ? 34 : hero.action === 'air_attack' && !isOdin ? 20 : 30;
      ctx.fillStyle = outline;
      ctx.fillRect(2, kickY - 1, kickLen + 8, 13);
      ctx.fillStyle = flash ? '#fff' : isOdin ? '#253147' : '#1d2436';
      ctx.fillRect(3, kickY, kickLen, 11);
      // Extended combat boot!
      ctx.fillStyle = '#222736';
      ctx.fillRect(kickLen, kickY - 2, 11, 13);
      ctx.fillStyle = '#525e78';
      ctx.fillRect(kickLen + 4, kickY, 5, 5);
      // Kinetic kick smear trail!
      ctx.save();
      ctx.strokeStyle = highKick ? '#ffe066' : '#5ce1e6';
      ctx.lineWidth = highKick ? 5 : 3;
      ctx.beginPath();
      ctx.arc(6, kickY + 6, kickLen + 6, -0.7, 0.55);
      ctx.stroke();
      ctx.restore();
    } else {
      const fLegX = Math.round(1 + stride * 0.7);
      const fLegY = Math.round(-legH - liftR);
      ctx.fillStyle = outline;
      ctx.fillRect(fLegX - 1, fLegY - 1, 12, legH - 6);
      ctx.fillStyle = flash ? '#fff' : isOdin ? '#253147' : '#1d2436';
      ctx.fillRect(fLegX, fLegY, 10, legH - 8);
      ctx.fillStyle = flash ? '#fff' : isOdin ? '#394966' : '#313b54';
      ctx.fillRect(fLegX + 4, fLegY + 4, 5, 10);
      ctx.fillStyle = outline;
      ctx.fillRect(fLegX - 1, -9 - liftR, 15, 9);
      ctx.fillStyle = '#222736';
      ctx.fillRect(fLegX, -8 - liftR, 13, 6);
      ctx.fillStyle = '#525e78';
      ctx.fillRect(fLegX + 7, -7 - liftR, 5, 2);
    }

    // === EL MONSTRO'S WAR-AXE GUITAR SLUNG ON BACK DURING HAND-TO-HAND BRAWLING! ===
    const monstroUsingGuitar =
      !isOdin &&
      (hero.action === 'charge_attack' ||
        hero.action === 'def_special' ||
        hero.chargeReady ||
        idleFlair);
    if (!isOdin && !monstroUsingGuitar) {
      ctx.save();
      ctx.translate(-8 + torsoLean, torsoTop + 14);
      ctx.rotate(-0.85);
      ctx.fillStyle = outline;
      ctx.fillRect(-26, -4, 38, 7);
      ctx.fillStyle = '#c48f47';
      ctx.fillRect(-24, -2, 34, 3);
      ctx.fillStyle = outline;
      ctx.fillRect(8, -14, 18, 28);
      ctx.fillStyle = '#8fa4bd';
      ctx.fillRect(10, -12, 14, 24);
      ctx.fillStyle = '#b8253b';
      ctx.fillRect(11, -7, 9, 14);
      ctx.fillStyle = '#5ce1e6';
      ctx.fillRect(23, -11, 2, 22);
      ctx.restore();
    }

    // === TORSO (4-VALUE SHADING + PORTRAIT-MATCHED OUTFITS!) ===
    const tx = Math.round(-torsoW / 2 + torsoLean);
    ctx.fillStyle = outline;
    ctx.fillRect(tx - 2, torsoTop - 2, torsoW + 4, torsoH + 4);

    if (isOdin) {
      ctx.fillStyle = flash ? '#fff' : '#35401e';
      ctx.fillRect(tx, torsoTop, torsoW, torsoH);
      ctx.fillStyle = flash ? '#fff' : '#4e5e2e';
      ctx.fillRect(tx + 2, torsoTop + 1, torsoW - 4, torsoH - 3);
      ctx.fillStyle = flash ? '#fff' : '#6c8041';
      ctx.fillRect(tx + 3, torsoTop + 1, 8, 9);
      ctx.fillStyle = flash ? '#fff' : '#b84618';
      ctx.fillRect(tx + 9, torsoTop + 2, 11, torsoH - 5);
      ctx.fillStyle = flash ? '#fff' : '#e8682c';
      ctx.fillRect(tx + 10, torsoTop + 2, 8, torsoH - 6);
      ctx.fillStyle = flash ? '#fff' : '#ff9452';
      ctx.fillRect(tx + 12, torsoTop + 4, 4, 10);
      ctx.fillStyle = '#f5c242';
      ctx.fillRect(tx + 5, torsoTop, 4, 12);
      ctx.fillRect(tx + 19, torsoTop, 4, 12);
      ctx.fillStyle = '#fff3b0';
      ctx.fillRect(tx + 6, torsoTop + 2, 2, 2);
      ctx.fillRect(tx + 6, torsoTop + 6, 2, 2);
      ctx.fillRect(tx + 20, torsoTop + 2, 2, 2);
      ctx.fillRect(tx + 20, torsoTop + 6, 2, 2);
      ctx.fillStyle = '#1b1410';
      ctx.fillRect(tx, torsoTop + torsoH - 5, torsoW, 5);
      ctx.fillStyle = '#f5c242';
      ctx.fillRect(tx + 12, torsoTop + torsoH - 5, 6, 5);
      // Holstered retro blaster visible at hip when brawling hand-to-hand!
      if (hero.action !== 'charge_attack' && hero.action !== 'fwd_special' && !hero.chargeReady) {
        ctx.fillStyle = '#252e42';
        ctx.fillRect(tx + 2, torsoTop + torsoH - 4, 8, 9);
        ctx.fillStyle = '#c8d6e8';
        ctx.fillRect(tx + 3, torsoTop + torsoH - 5, 6, 3);
      }
    } else {
      ctx.fillStyle = flash ? '#fff' : '#2d3624';
      ctx.fillRect(tx, torsoTop, torsoW, torsoH);
      ctx.fillStyle = flash ? '#fff' : '#434f36';
      ctx.fillRect(tx + 8, torsoTop + 2, 16, torsoH - 6);
      ctx.fillStyle = flash ? '#fff' : '#16141d';
      ctx.fillRect(tx, torsoTop, 10, torsoH - 4);
      ctx.fillRect(tx + torsoW - 10, torsoTop, 10, torsoH - 4);
      ctx.fillStyle = flash ? '#fff' : '#7a1c2d';
      ctx.fillRect(tx + 2, torsoTop + 2, 6, torsoH - 8);
      ctx.fillRect(tx + torsoW - 8, torsoTop + 2, 6, torsoH - 8);
      ctx.fillStyle = flash ? '#fff' : '#b8324a';
      ctx.fillRect(tx + 3, torsoTop + 3, 2, 10);
      ctx.fillRect(tx + torsoW - 6, torsoTop + 3, 2, 10);
      ctx.fillStyle = '#cfd8e8';
      ctx.fillRect(tx + 8, torsoTop + 3, 2, 2);
      ctx.fillRect(tx + torsoW - 10, torsoTop + 3, 2, 2);
      ctx.fillStyle = '#121017';
      for (let st = 0; st < 20; st += 4) {
        ctx.fillRect(tx + 5 + st * 0.7, torsoTop + 2 + st, 4, 5);
      }
      ctx.fillStyle = '#5ce1e6';
      ctx.fillRect(tx + torsoW - 7, torsoTop + 10, 3, 4);
      ctx.fillRect(tx + torsoW - 6, torsoTop + 13, 3, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(tx + torsoW - 6, torsoTop + 11, 1, 2);
      ctx.fillStyle = '#141118';
      ctx.fillRect(tx, torsoTop + torsoH - 5, torsoW, 5);
      ctx.fillStyle = '#f5c242';
      ctx.fillRect(tx + 14, torsoTop + torsoH - 5, 7, 5);
    }

    if (rim && !flash) {
      ctx.fillStyle = rim;
      ctx.globalAlpha = 0.5;
      ctx.fillRect(tx + torsoW - 2, torsoTop + 1, 2, torsoH - 4);
      ctx.globalAlpha = 1;
    }

    // === HEAD (PORTRAIT-MATCHED HI-BIT LIKENESS!) ===
    const headW = 20;
    const headH = 22;
    const headX = Math.round(-9 + torsoLean);
    const headY = torsoTop - headH + 1;

    ctx.fillStyle = skinShade;
    ctx.fillRect(headX + 4, torsoTop - 4, 10, 6);
    ctx.fillStyle = outline;
    ctx.fillRect(headX - 1, headY - 1, headW + 2, headH + 2);
    ctx.fillStyle = skinBase;
    ctx.fillRect(headX, headY, headW, headH);
    ctx.fillStyle = skinShade;
    ctx.fillRect(headX, headY + 12, 5, 9);
    ctx.fillStyle = skinHi;
    ctx.fillRect(headX + 6, headY + 3, 8, 5);

    if (isOdin) {
      ctx.fillStyle = hairDark;
      ctx.fillRect(headX - 2, headY - 4, headW + 1, 7);
      ctx.fillRect(headX - 2, headY, 6, 12);
      ctx.fillStyle = hairBase;
      ctx.fillRect(headX, headY - 3, headW - 2, 5);
      ctx.fillStyle = hairHi;
      ctx.fillRect(headX + 4, headY - 2, 9, 2);

      ctx.fillStyle = hairDark;
      ctx.fillRect(headX + 7, headY + 7, 11, 2);

      ctx.fillStyle = '#151822';
      ctx.fillRect(headX + 6, headY + 8, 14, 7);
      ctx.fillStyle = '#c8efff';
      ctx.fillRect(headX + 7, headY + 9, 5, 5);
      ctx.fillRect(headX + 14, headY + 9, 5, 5);
      ctx.fillStyle = '#1e1612';
      ctx.fillRect(headX + 9, headY + 10, 2, 2);
      ctx.fillRect(headX + 16, headY + 10, 2, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(headX + 7, headY + 9, 2, 2);
      ctx.fillRect(headX + 14, headY + 9, 2, 2);

      ctx.fillStyle = hairDark;
      ctx.fillRect(headX + 1, headY + 15, headW, 9);
      ctx.fillStyle = hairBase;
      ctx.fillRect(headX + 3, headY + 16, headW - 3, 7);
      ctx.fillStyle = hairHi;
      ctx.fillRect(headX + 8, headY + 17, 6, 2);
      ctx.fillStyle = skinShade;
      ctx.fillRect(headX + 10, headY + 18, 6, 1);
    } else {
      ctx.fillStyle = hairDark;
      ctx.fillRect(headX - 2, headY - 4, headW + 3, 7);
      ctx.fillRect(headX - 2, headY, 6, 11);
      ctx.fillStyle = hairBase;
      ctx.fillRect(headX, headY - 3, headW, 5);
      ctx.fillStyle = hairHi;
      ctx.fillRect(headX + 3, headY - 2, 10, 2);
      ctx.fillStyle = skinHi;
      ctx.fillRect(headX + 14, headY + 1, 2, 2);

      ctx.fillStyle = hairDark;
      ctx.fillRect(headX + 7, headY + 7, 5, 2);
      ctx.fillRect(headX + 14, headY + 7, 5, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(headX + 8, headY + 9, 4, 3);
      ctx.fillRect(headX + 14, headY + 9, 4, 3);
      ctx.fillStyle = '#3b2416';
      ctx.fillRect(headX + 10, headY + 9, 2, 3);
      ctx.fillRect(headX + 16, headY + 9, 2, 3);

      ctx.fillStyle = '#cfa080';
      ctx.fillRect(headX + 4, headY + 17, 15, 5);
      ctx.fillStyle = '#75342b';
      ctx.fillRect(headX + 10, headY + 16, 7, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(headX + 11, headY + 16, 5, 2);
    }

    // === ARMS: HAND-TO-HAND CORE + DRAWN SIGNATURE WEAPONS ON CHARGE & SPECIALS ===
    if (isOdin) {
      const shoulderY = torsoTop + 5;
      const odinUsingBlaster =
        hero.action === 'charge_attack' ||
        hero.action === 'fwd_special' ||
        hero.chargeReady ||
        idleFlair;

      if (odinUsingBlaster) {
        // DRAWN DUAL RETRO-ARCADE BLASTERS (Twin-Blaster Burst / Gungnir's Rail-Shot / Idle Twirl!)
        const armReach = hero.action === 'fwd_special' || hero.action === 'charge_attack' ? 20 : 13;
        ctx.fillStyle = outline;
        ctx.fillRect(tx + 12, shoulderY - 1, armReach + 4, 10);
        ctx.fillStyle = flash ? '#fff' : '#4e5e2e';
        ctx.fillRect(tx + 13, shoulderY, Math.min(12, armReach), 8);
        ctx.fillStyle = skinBase;
        ctx.fillRect(tx + 13 + Math.min(10, armReach), shoulderY + 1, Math.max(4, armReach - 8), 6);

        const twirl = idleFlair && hero.action === 'idle' ? Math.sin(tick * 0.42) * 3.1 : 0;
        ctx.save();
        ctx.translate(tx + 14 + armReach, shoulderY + 3);
        if (idleFlair && hero.action === 'idle') ctx.rotate(twirl);
        ctx.fillStyle = outline;
        ctx.fillRect(-3, -6, 19, 11);
        ctx.fillStyle = '#c8d6e8';
        ctx.fillRect(-2, -5, 16, 6);
        ctx.fillStyle = '#f5c242';
        ctx.fillRect(6, -5, 8, 3);
        ctx.fillStyle = '#5ce1e6';
        ctx.fillRect(2, -2, 6, 2);
        ctx.fillStyle = '#252e42';
        ctx.fillRect(-2, 1, 5, 6);
        ctx.restore();

        const firingBurst =
          hero.action === 'charge_attack' &&
          (Math.abs(hero.actionFrame - 4) <= 2 ||
            Math.abs(hero.actionFrame - 9) <= 2 ||
            Math.abs(hero.actionFrame - 14) <= 2);
        const firingRail = hero.action === 'fwd_special' && hero.actionFrame >= 2 && hero.actionFrame <= 9;
        if (firingBurst || firingRail) {
          const fx = tx + 32 + armReach;
          const fy = shoulderY + 1;
          ctx.save();
          ctx.fillStyle = firingRail ? '#ffe066' : '#5ce1e6';
          ctx.beginPath();
          ctx.moveTo(fx - 2, fy);
          ctx.lineTo(fx + (firingRail ? 28 : 18), fy - (firingRail ? 10 : 7));
          ctx.lineTo(fx + (firingRail ? 16 : 10), fy);
          ctx.lineTo(fx + (firingRail ? 28 : 18), fy + (firingRail ? 10 : 7));
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(fx, fy - 3, firingRail ? 14 : 9, 6);
          if (firingRail) {
            ctx.strokeStyle = '#ffe066';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(fx + 4, fy, 7, 16 + hero.actionFrame * 1.5, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
          lights.push({
            x: wx + hero.facing * 36,
            y: sy - 54,
            radius: firingRail ? 115 : 74,
            color: firingRail ? '#f5c242' : '#5ce1e6',
            intensity: firingRail ? 0.62 : 0.48,
          });
        }
      } else {
        // CORE HAND-TO-HAND BOXING GUARD & CRISP JAB / CROSS PUNCHES!
        const punching =
          (hero.action === 'attack1' || hero.action === 'attack2') &&
          hero.actionFrame >= 2 &&
          hero.actionFrame <= 8;
        const reach = punching ? (hero.action === 'attack2' ? 26 : 21) : 11;
        ctx.fillStyle = outline;
        ctx.fillRect(tx + 12, shoulderY - 1, reach + 6, 10);
        ctx.fillStyle = flash ? '#fff' : '#4e5e2e';
        ctx.fillRect(tx + 13, shoulderY, Math.min(13, reach), 8);
        ctx.fillStyle = skinBase;
        ctx.fillRect(tx + 13 + Math.min(11, reach), shoulderY + 1, Math.max(5, reach - 7), 6);
        // Wrapped tactical fist & punch flash
        ctx.fillStyle = punching ? '#ffe066' : skinHi;
        ctx.fillRect(tx + 14 + reach, shoulderY, 7, 8);
      }
    } else {
      // EL MONSTRO: Heavy Hand-to-Hand Boxing / Hammerfist + Unslung War-Axe Guitar on Charge & Riff!
      const shoulderY = torsoTop + 5;
      if (hero.action === 'attack1' || hero.action === 'attack2') {
        const ext = hero.actionFrame >= 2 && hero.actionFrame <= 8 ? 25 : 10;
        ctx.fillStyle = outline;
        ctx.fillRect(tx + 14, shoulderY - 1, ext + 10, 12);
        ctx.fillStyle = skinBase;
        ctx.fillRect(tx + 15, shoulderY, ext + 6, 10);
        ctx.fillStyle = skinHi;
        ctx.fillRect(tx + 16, shoulderY + 1, ext, 3);
        ctx.fillStyle = '#ffe066';
        ctx.fillRect(tx + 18 + ext, shoulderY - 1, 9, 11);
      } else if (hero.action === 'attack4') {
        // Overhead Hammerfist Slam!
        const slamY = hero.actionFrame < 6 ? shoulderY - 14 : shoulderY + 8;
        ctx.fillStyle = outline;
        ctx.fillRect(tx + 14, slamY - 1, 24, 13);
        ctx.fillStyle = skinBase;
        ctx.fillRect(tx + 15, slamY, 22, 11);
        ctx.fillStyle = '#ffe066';
        ctx.fillRect(tx + 32, slamY - 1, 10, 12);
        if (hero.actionFrame >= 4 && hero.actionFrame <= 11) {
          ctx.save();
          ctx.strokeStyle = '#ffe066';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(tx + 20, torsoTop + 14, 34, -1.6, 0.9);
          ctx.stroke();
          ctx.restore();
        }
      } else {
        ctx.fillStyle = outline;
        ctx.fillRect(tx + 12, shoulderY, 16, 11);
        ctx.fillStyle = skinBase;
        ctx.fillRect(tx + 13, shoulderY + 1, 14, 9);
        ctx.fillStyle = skinHi;
        ctx.fillRect(tx + 14, shoulderY + 2, 10, 3);
      }

      if (monstroUsingGuitar) {
        // UNSLUNG WAR-AXE GUITAR (Charged Thunder-Axe Cleave / Fimbulwinter Riff / Idle Shred!)
        const swingAngle =
          hero.action === 'charge_attack'
            ? -2.2 + atkProg * 3.6
            : hero.action === 'def_special'
              ? -0.25 + Math.sin(tick * 0.9) * 0.25
              : idleFlair
                ? 0.15 + Math.sin(tick * 0.25) * 0.22
                : -1.1;

        if (hero.action === 'charge_attack' && hero.actionFrame >= 3 && hero.actionFrame <= 14) {
          ctx.save();
          ctx.strokeStyle = '#5ce1e6';
          ctx.lineWidth = 10;
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.arc(tx + 22, torsoTop + 12, 52, -1.7, 1.15);
          ctx.stroke();
          ctx.strokeStyle = '#ffe066';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(tx + 22, torsoTop + 12, 54, -1.5, 1.0);
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.translate(hero.action === 'charge_attack' ? tx + 24 : tx + 10, torsoTop + 12);
        ctx.rotate(swingAngle);
        ctx.fillStyle = outline;
        ctx.fillRect(-30, -5, 42, 9);
        ctx.fillStyle = '#c48f47';
        ctx.fillRect(-26, -3, 36, 5);
        ctx.fillStyle = '#e8eef7';
        ctx.fillRect(-24, -1, 32, 1);
        ctx.fillStyle = '#f5c242';
        ctx.fillRect(-29, -6, 3, 2);
        ctx.fillRect(-25, -6, 3, 2);
        ctx.fillStyle = outline;
        ctx.fillRect(8, -19, 24, 38);
        ctx.fillStyle = '#8fa4bd';
        ctx.fillRect(10, -17, 20, 34);
        ctx.fillStyle = '#d4e4f7';
        ctx.fillRect(25, -17, 4, 34);
        ctx.fillStyle = '#b8253b';
        ctx.fillRect(12, -11, 13, 22);
        ctx.fillStyle = '#181c28';
        ctx.fillRect(15, -7, 6, 4);
        ctx.fillRect(15, 3, 6, 4);
        ctx.fillStyle = '#5ce1e6';
        ctx.fillRect(28, -16, 2, 32);
        ctx.restore();
      }

      // Idle flair: crushing an IPA tallboy on forehead!
      if (idleFlair && hero.action === 'idle' && Math.floor(tick / 42) % 2 === 1) {
        ctx.fillStyle = outline;
        ctx.fillRect(headX + 12, headY - 7, 10, 14);
        ctx.fillStyle = '#f5c242';
        ctx.fillRect(headX + 13, headY - 6, 8, 12);
        ctx.fillStyle = '#d93848';
        ctx.fillRect(headX + 13, headY - 2, 8, 4);
      }
    }

    ctx.restore();
  }

  public drawEnemy(
    ctx: CanvasRenderingContext2D,
    enemy: EnemyEntity,
    cameraX: number,
    alpha: number,
    tick: number,
    lights: LightSource[]
  ): void {
    const ix = lerp(enemy.prevX, enemy.x, alpha);
    const iy = lerp(enemy.prevY, enemy.y, alpha);
    const iz = lerp(enemy.prevZ, enemy.z, alpha);
    const vibX =
      enemy.localHitStopFrames > 0 ? (tick % 2 === 0 ? 1.8 : -1.8) : 0;

    const sx = Math.round(ix - cameraX + vibX);
    const sy = Math.round(iy - iz);

    this.drawContactShadow(ctx, Math.round(ix - cameraX), iy, enemy.isBoss ? 44 : 20, iz);

    const flash = enemy.flashFrames > 0;
    const frozen = enemy.freezeFrames > 0;

    // === PRIMARY RENDERER: PAINTED HI-BIT ENEMY & BOSS SPRITE ATLASES ===
    if (
      this.sprites.drawEnemyAtlas(ctx, enemy, sx, sy, tick, flash) ||
      this.sprites.drawIfRegistered(ctx, enemy.kind, enemy.state, tick, sx, sy, enemy.facing)
    ) {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(enemy.facing, 1);

      // Hipster Ninja cyan kunai slash arc
      if (enemy.kind === 'hipster_ninja' && enemy.state === 'attack') {
        ctx.strokeStyle = '#5ce1e6';
        ctx.lineWidth = 3.5;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(14, -46, 26, -0.95, 0.85);
        ctx.stroke();
      }

      // Aggressive Barista stainless tray shield sheen + telegraph
      if (enemy.kind === 'aggressive_barista' && enemy.shieldHp > 0 && enemy.state !== 'knockdown' && enemy.state !== 'dead') {
        ctx.strokeStyle = 'rgba(130, 235, 255, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(22, -68);
        ctx.lineTo(22, -30);
        ctx.stroke();
      }

      // Unicycle Bruiser charge telegraph & speed streaks
      if (enemy.kind === 'unicycle_bruiser' && (enemy.state === 'windup' || enemy.state === 'charge')) {
        ctx.strokeStyle = '#ff7b47';
        ctx.lineWidth = 2.5;
        ctx.globalAlpha = 0.8;
        ctx.beginPath();
        ctx.moveTo(-26, -68);
        ctx.lineTo(-46, -68);
        ctx.moveTo(-22, -46);
        ctx.lineTo(-44, -46);
        ctx.stroke();
      }

      // THE SUB-ZERO CYCLIST Boss Cryo Aura, Phase 2 Overdrive Halo & Telegraph Ring!
      if (enemy.kind === 'subzero_cyclist') {
        const isP2 = enemy.phase === 2;
        const glow = isP2 ? '#ff4d94' : '#4de8ff';
        if (isP2 && enemy.state !== 'dead') {
          ctx.strokeStyle = '#ff4d94';
          ctx.lineWidth = 2;
          ctx.globalAlpha = 0.45 + Math.sin(tick * 0.4) * 0.25;
          ctx.beginPath();
          ctx.ellipse(0, -56, 54, 48, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (enemy.state === 'windup' || enemy.state === 'special') {
          ctx.strokeStyle = glow;
          ctx.lineWidth = 3;
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.arc(0, -56, 50 + Math.sin(tick * 0.5) * 6, 0, Math.PI * 2);
          ctx.stroke();
        }
        lights.push({
          x: ix,
          y: sy - 54,
          radius: isP2 ? 165 : 128,
          color: glow,
          intensity: isP2 ? 0.52 : 0.36,
        });
      }

      // STAGE 2 BOSS: BIG TONY "TWO-SLICES" Fiery Oven Aura & Telegraph Ring!
      if (enemy.kind === 'big_tony') {
        const isP2 = enemy.phase === 2;
        const glow = isP2 ? '#ff3b30' : '#ff8c42';
        if (isP2 && enemy.state !== 'dead') {
          ctx.strokeStyle = '#ff595e';
          ctx.lineWidth = 2.5;
          ctx.globalAlpha = 0.5 + Math.sin(tick * 0.45) * 0.25;
          ctx.beginPath();
          ctx.ellipse(0, -56, 56, 50, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (enemy.state === 'windup' || enemy.state === 'special') {
          ctx.strokeStyle = '#ffe066';
          ctx.lineWidth = 3;
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.arc(0, -58, 52 + Math.sin(tick * 0.5) * 6, 0, Math.PI * 2);
          ctx.stroke();
        }
        lights.push({
          x: ix,
          y: sy - 54,
          radius: isP2 ? 175 : 132,
          color: glow,
          intensity: isP2 ? 0.56 : 0.36,
        });
      }

      // STAGE 3 BOSS: BARON VON FLATPACK Electric Allen-Key Aura & Telegraph Ring!
      if (enemy.kind === 'baron_flatpack') {
        const isP2 = enemy.phase === 2;
        const glow = isP2 ? '#ffd100' : '#4cc9f0';
        if (isP2 && enemy.state !== 'dead') {
          ctx.strokeStyle = '#ffd100';
          ctx.lineWidth = 2.5;
          ctx.globalAlpha = 0.55 + Math.sin(tick * 0.45) * 0.25;
          ctx.beginPath();
          ctx.ellipse(0, -58, 58, 52, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (enemy.state === 'windup' || enemy.state === 'special') {
          ctx.strokeStyle = glow;
          ctx.lineWidth = 3;
          ctx.globalAlpha = 0.88;
          ctx.beginPath();
          ctx.arc(0, -58, 54 + Math.sin(tick * 0.5) * 6, 0, Math.PI * 2);
          ctx.stroke();
        }
        lights.push({
          x: ix,
          y: sy - 56,
          radius: isP2 ? 180 : 138,
          color: glow,
          intensity: isP2 ? 0.58 : 0.38,
        });
      }

      // Viking Cosplayer round red-and-white shield sheen
      if (enemy.kind === 'viking_cosplayer' && enemy.shieldHp > 0 && enemy.state !== 'knockdown' && enemy.state !== 'dead') {
        ctx.strokeStyle = 'rgba(255, 224, 102, 0.65)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(18, -48, 18, -0.9, 0.9);
        ctx.stroke();
      }

      // Hygge Assassin twin ice-dagger frost smear
      if (enemy.kind === 'hygge_assassin' && enemy.state === 'attack') {
        ctx.strokeStyle = '#9ef7ff';
        ctx.lineWidth = 3;
        ctx.globalAlpha = 0.82;
        ctx.beginPath();
        ctx.arc(14, -46, 26, -1.0, 0.9);
        ctx.stroke();
      }

      // STAGE 4 BOSS: MECHA-KLAUS Diesel-Rocket Furnace Aura & Telegraph Ring!
      if (enemy.kind === 'mecha_klaus') {
        const isP2 = enemy.phase === 2;
        const glow = isP2 ? '#ff3b30' : '#ff9f1c';
        if (isP2 && enemy.state !== 'dead') {
          ctx.strokeStyle = '#ff595e';
          ctx.lineWidth = 3;
          ctx.globalAlpha = 0.58 + Math.sin(tick * 0.45) * 0.25;
          ctx.beginPath();
          ctx.ellipse(0, -60, 62, 56, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (enemy.state === 'windup' || enemy.state === 'special') {
          ctx.strokeStyle = '#ffe066';
          ctx.lineWidth = 3;
          ctx.globalAlpha = 0.9;
          ctx.beginPath();
          ctx.arc(0, -60, 56 + Math.sin(tick * 0.5) * 6, 0, Math.PI * 2);
          ctx.stroke();
        }
        lights.push({
          x: ix,
          y: sy - 58,
          radius: isP2 ? 190 : 145,
          color: glow,
          intensity: isP2 ? 0.62 : 0.4,
        });
      }

      // Pretzel Knight armored golden pretzel-shield sheen
      if (enemy.kind === 'pretzel_knight' && enemy.shieldHp > 0 && enemy.state !== 'knockdown' && enemy.state !== 'dead') {
        ctx.strokeStyle = 'rgba(255, 209, 102, 0.72)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(19, -50, 19, -0.95, 0.95);
        ctx.stroke();
      }

      // Berlin Techno Raver UV neon baton cross-smear!
      if (enemy.kind === 'techno_raver' && enemy.state === 'attack') {
        ctx.strokeStyle = '#4cc9f0';
        ctx.lineWidth = 3.5;
        ctx.globalAlpha = 0.88;
        ctx.beginPath();
        ctx.arc(14, -48, 28, -1.05, 0.95);
        ctx.stroke();
      }

      // FINAL BOSS: EL JEFE SUPREMO Golden-Crimson Ascension Aura & Telegraph Ring!
      if (enemy.kind === 'mastermind_boss') {
        const isP2 = enemy.phase === 2;
        const glow = isP2 ? '#ffd100' : '#ff595e';
        if (isP2 && enemy.state !== 'dead') {
          ctx.strokeStyle = '#ffd100';
          ctx.lineWidth = 3.5;
          ctx.globalAlpha = 0.65 + Math.sin(tick * 0.45) * 0.25;
          ctx.beginPath();
          ctx.ellipse(0, -64, 66, 60, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (enemy.state === 'windup' || enemy.state === 'special') {
          ctx.strokeStyle = glow;
          ctx.lineWidth = 3.5;
          ctx.globalAlpha = 0.92;
          ctx.beginPath();
          ctx.arc(0, -62, 58 + Math.sin(tick * 0.5) * 6, 0, Math.PI * 2);
          ctx.stroke();
        }
        lights.push({
          x: ix,
          y: sy - 60,
          radius: isP2 ? 210 : 155,
          color: glow,
          intensity: isP2 ? 0.68 : 0.44,
        });
      }

      // Gaudí Mosaic Golem stained-glass shield shimmer
      if (enemy.kind === 'mosaic_golem' && enemy.shieldHp > 0 && enemy.state !== 'knockdown' && enemy.state !== 'dead') {
        ctx.strokeStyle = 'rgba(46, 196, 182, 0.8)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(19, -50, 20, -0.95, 0.95);
        ctx.stroke();
      }

      // Flamenco Duelist crimson & gold war-fan slash arc!
      if (enemy.kind === 'flamenco_duelist' && enemy.state === 'attack') {
        ctx.strokeStyle = '#ff4d6d';
        ctx.lineWidth = 3.5;
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.arc(14, -48, 28, -1.1, 0.95);
        ctx.stroke();
      }

      // Boardwalk Dive-Bomb Seagull swoop speed streaks
      if (enemy.kind === 'dive_seagull' && enemy.state === 'charge') {
        ctx.strokeStyle = 'rgba(255, 240, 200, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-18, -32);
        ctx.lineTo(-42, -46);
        ctx.moveTo(-14, -22);
        ctx.lineTo(-36, -34);
        ctx.stroke();
      }

      // Faceted Cracked Ice Encasement (El Monstro's Fimbulwinter Riff!)
      if (frozen) {
        const hBox = enemy.isBoss ? 124 : enemy.kind === 'unicycle_bruiser' && enemy.mounted ? 116 : 94;
        const wBox = enemy.isBoss ? 86 : 48;
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(120, 235, 255, 0.44)';
        ctx.fillRect(-wBox / 2, -hBox, wBox, hBox + 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
        ctx.beginPath();
        ctx.moveTo(-wBox / 2 + 2, -hBox + 2);
        ctx.lineTo(-wBox / 2 + 18, -hBox + 2);
        ctx.lineTo(-wBox / 2 + 2, -hBox + 30);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(-wBox / 2, -hBox, wBox, hBox + 2);
      }

      ctx.restore();

      // Styled mini overhead HP bar for damaged non-boss enemies
      if (!enemy.isBoss && enemy.hp < enemy.maxHp && enemy.hp > 0) {
        const bw = 38;
        const bx = sx - bw / 2;
        const by = sy - (enemy.kind === 'unicycle_bruiser' && enemy.mounted ? 122 : 102);
        ctx.fillStyle = '#090c14';
        ctx.fillRect(bx - 1, by - 1, bw + 2, 6);
        ctx.fillStyle = '#ffe066';
        ctx.fillRect(bx, by, Math.max(1, Math.round((enemy.displayHp / enemy.maxHp) * bw)), 4);
        ctx.fillStyle = '#e63946';
        ctx.fillRect(bx, by, Math.max(1, Math.round((enemy.hp / enemy.maxHp) * bw)), 4);
      }
      return;
    }

    const walking = enemy.state === 'approach';
    const walkRad = (Math.floor((tick * 0.25) % 8) / 8) * Math.PI * 2;
    const stride = walking ? Math.sin(walkRad) * 9 : 0;
    const rim = this.sampleRimColor(ix, iy, lights);
    const outline = '#090c14';

    ctx.save();
    ctx.translate(sx, sy);

    if (enemy.state === 'knockdown' || enemy.state === 'dead') {
      ctx.translate(0, -14);
      ctx.rotate(-enemy.facing * (Math.PI / 2));
    } else {
      ctx.scale(enemy.facing, 1);
    }

    if (enemy.kind === 'hipster_ninja') {
      // Articulated ~84px Hi-Bit Hipster Ninja Punk!
      // Legs
      ctx.fillStyle = outline;
      ctx.fillRect(-10 + stride * 0.5, -31, 9, 31);
      ctx.fillRect(2 - stride * 0.5, -31, 9, 31);
      ctx.fillStyle = flash ? '#fff' : '#1b1f2e';
      ctx.fillRect(-9 + stride * 0.5, -30, 7, 24);
      ctx.fillRect(3 - stride * 0.5, -30, 7, 24);
      // Crimson shin wraps & sneakers
      ctx.fillStyle = '#c4364e';
      ctx.fillRect(-9 + stride * 0.5, -14, 7, 7);
      ctx.fillRect(3 - stride * 0.5, -14, 7, 7);
      ctx.fillStyle = '#e8eef7';
      ctx.fillRect(-9 + stride * 0.5, -5, 10, 5);
      ctx.fillRect(3 - stride * 0.5, -5, 10, 5);
      // Stealth hoodie torso
      ctx.fillStyle = outline;
      ctx.fillRect(-13, -62, 26, 33);
      ctx.fillStyle = flash ? '#fff' : '#202436';
      ctx.fillRect(-12, -61, 24, 31);
      ctx.fillStyle = flash ? '#fff' : '#323854';
      ctx.fillRect(-8, -59, 10, 14);
      // Flowing plaid scarf
      const scarfWave = Math.sin(tick * 0.25) * 3;
      ctx.fillStyle = flash ? '#fff' : '#d9445f';
      ctx.fillRect(-13, -62, 26, 8);
      ctx.fillRect(-24, -60 + scarfWave, 14, 7);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(-22, -58 + scarfWave, 10, 2);
      // Head, ninja mask & mustard knit beanie
      ctx.fillStyle = outline;
      ctx.fillRect(-9, -82, 19, 21);
      ctx.fillStyle = flash ? '#fff' : '#e6b89c';
      ctx.fillRect(-8, -81, 17, 19);
      ctx.fillStyle = '#181c2b'; // lower mask
      ctx.fillRect(-8, -71, 17, 9);
      ctx.fillStyle = '#ffffff'; // fierce eyes
      ctx.fillRect(2, -75, 4, 2);
      ctx.fillStyle = '#e09f3e'; // knit beanie
      ctx.fillRect(-10, -86, 20, 9);
      ctx.fillStyle = '#b57b24';
      ctx.fillRect(-10, -79, 20, 2);
      // Kunai slash
      if (enemy.state === 'attack') {
        ctx.strokeStyle = '#5ce1e6';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(10, -48, 22, -0.9, 0.8);
        ctx.stroke();
      }
    } else if (enemy.kind === 'aggressive_barista') {
      // Articulated ~88px Aggressive Barista with espresso apron & metallic tray shield!
      ctx.fillStyle = outline;
      ctx.fillRect(-10 + stride * 0.5, -32, 10, 32);
      ctx.fillRect(2 - stride * 0.5, -32, 10, 32);
      ctx.fillStyle = flash ? '#fff' : '#262b3b';
      ctx.fillRect(-9 + stride * 0.5, -31, 8, 26);
      ctx.fillRect(3 - stride * 0.5, -31, 8, 26);
      // Rolled-sleeve white shirt & forest-green barista apron
      ctx.fillStyle = outline;
      ctx.fillRect(-15, -65, 30, 35);
      ctx.fillStyle = flash ? '#fff' : '#ebe6dc';
      ctx.fillRect(-14, -64, 28, 33);
      ctx.fillStyle = flash ? '#fff' : '#196346';
      ctx.fillRect(-11, -60, 22, 34);
      ctx.fillStyle = flash ? '#fff' : '#278a62';
      ctx.fillRect(-8, -58, 12, 14);
      // Apron neck strap & pocket
      ctx.fillStyle = '#104530';
      ctx.fillRect(-7, -42, 14, 9);
      // Head, handlebar mustache & flat cap
      ctx.fillStyle = outline;
      ctx.fillRect(-10, -86, 20, 22);
      ctx.fillStyle = flash ? '#fff' : '#f0c09e';
      ctx.fillRect(-9, -85, 18, 20);
      ctx.fillStyle = '#4a2e1b'; // handlebar mustache
      ctx.fillRect(-4, -71, 14, 4);
      ctx.fillRect(-6, -69, 3, 3);
      ctx.fillRect(9, -69, 3, 3);
      ctx.fillStyle = '#196346'; // barista cap
      ctx.fillRect(-11, -90, 22, 8);
      ctx.fillRect(2, -84, 12, 3);

      // Gleaming Stainless Steel Espresso Tray Shield (shattered by Gungnir's Rail-Shot!)
      if (enemy.shieldHp > 0) {
        ctx.fillStyle = outline;
        ctx.fillRect(14, -68, 9, 44);
        ctx.fillStyle = '#b8cce0';
        ctx.fillRect(15, -67, 7, 42);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(19, -66, 2, 40);
        ctx.fillStyle = '#5ce1e6';
        ctx.fillRect(21, -67, 2, 42);
      }
      if (enemy.state === 'attack') {
        ctx.fillStyle = '#d98a3b';
        ctx.fillRect(12, -56, 20, 8);
      }
    } else if (enemy.kind === 'unicycle_bruiser') {
      // Heavyweight ~240lb Unicycle Bruiser!
      if (enemy.mounted) {
        const wheelSpin = tick * 0.38;
        ctx.strokeStyle = outline;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(0, -18, 17, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#9aaec4';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, -18, 16, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#f5c242';
        ctx.lineWidth = 2;
        for (let sp = 0; sp < 3; sp++) {
          const a = wheelSpin + (sp * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 14, -18 + Math.sin(a) * 14);
          ctx.lineTo(-Math.cos(a) * 14, -18 - Math.sin(a) * 14);
          ctx.stroke();
        }
        // Fork & seat post
        ctx.fillStyle = '#4e5d73';
        ctx.fillRect(-3, -44, 6, 26);
        ctx.translate(0, -28);
      }
      // Massive broad torso & plaid flannel + suspenders
      ctx.fillStyle = outline;
      ctx.fillRect(-13, -30, 12, 30);
      ctx.fillRect(1, -30, 12, 30);
      ctx.fillStyle = flash ? '#fff' : '#28334d';
      ctx.fillRect(-12, -29, 10, 26);
      ctx.fillRect(2, -29, 10, 26);

      ctx.fillStyle = outline;
      ctx.fillRect(-20, -68, 40, 40);
      ctx.fillStyle = flash ? '#fff' : '#a83622';
      ctx.fillRect(-19, -67, 38, 38);
      ctx.fillStyle = flash ? '#fff' : '#d65238';
      ctx.fillRect(-15, -65, 16, 16);
      // Gold suspenders
      ctx.fillStyle = '#f5c242';
      ctx.fillRect(-12, -67, 4, 38);
      ctx.fillRect(8, -67, 4, 38);
      // Head & thick lumberjack beard
      ctx.fillStyle = outline;
      ctx.fillRect(-12, -90, 24, 23);
      ctx.fillStyle = flash ? '#fff' : '#f0bea0';
      ctx.fillRect(-11, -89, 22, 21);
      ctx.fillStyle = '#5c311a';
      ctx.fillRect(-11, -77, 22, 11);
      ctx.fillRect(-12, -93, 24, 7);
      if (enemy.state === 'windup' || enemy.state === 'charge') {
        ctx.fillStyle = '#ff6644';
        ctx.fillRect(14, -58, 12, 12);
      }
    } else if (enemy.kind === 'subzero_cyclist') {
      // BOSS (160x144 presence): THE SUB-ZERO CYCLIST on armored Cryo Fat-Bike!
      const isP2 = enemy.phase === 2;
      const glow = isP2 ? '#ff4d94' : '#4de8ff';
      const wheelSpin = tick * (isP2 ? 0.55 : 0.35);

      // Massive glowing cryo fat-bike tires
      [-28, 30].forEach((wxOff) => {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.arc(wxOff, -20, 19, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#1b2638';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(wxOff, -20, 18, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = glow;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(wxOff, -20, 14, 0, Math.PI * 2);
        ctx.stroke();
        // Spinning cryo turbine spokes
        for (let s = 0; s < 3; s++) {
          const a = wheelSpin + (s * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(wxOff + Math.cos(a) * 13, -20 + Math.sin(a) * 13);
          ctx.lineTo(wxOff - Math.cos(a) * 13, -20 - Math.sin(a) * 13);
          ctx.stroke();
        }
      });

      // Armored Cryo Frame & Handlebars
      ctx.fillStyle = outline;
      ctx.fillRect(-30, -35, 62, 13);
      ctx.fillStyle = '#1a273d';
      ctx.fillRect(-28, -33, 58, 9);
      ctx.fillStyle = glow;
      ctx.fillRect(-20, -30, 40, 3);
      ctx.fillStyle = '#cfdce8';
      ctx.fillRect(18, -56, 6, 26);
      ctx.fillRect(14, -58, 16, 5);

      // Flowing tattered frost cape
      const capeWave = Math.sin(tick * 0.28) * 5;
      ctx.fillStyle = isP2 ? 'rgba(255, 77, 148, 0.78)' : 'rgba(77, 232, 255, 0.74)';
      ctx.beginPath();
      ctx.moveTo(-18, -76);
      ctx.lineTo(-46, -54 + capeWave);
      ctx.lineTo(-40, -38 + capeWave * 0.7);
      ctx.lineTo(-14, -46);
      ctx.closePath();
      ctx.fill();

      // Armored Cryo Rider Torso & Ice Pauldrons
      ctx.fillStyle = outline;
      ctx.fillRect(-22, -82, 40, 42);
      ctx.fillStyle = flash ? '#fff' : '#1b2e4a';
      ctx.fillRect(-20, -80, 36, 38);
      ctx.fillStyle = flash ? '#fff' : '#2d4b73';
      ctx.fillRect(-14, -76, 18, 22);
      // Crystalline shoulder pauldrons
      ctx.fillStyle = flash ? '#fff' : '#9ff7ff';
      ctx.fillRect(-26, -84, 14, 12);
      ctx.fillRect(10, -84, 14, 12);
      ctx.fillStyle = glow;
      ctx.fillRect(-24, -76, 10, 4);
      ctx.fillRect(12, -76, 10, 4);

      // Aero Cryo-Helmet & Glowing Visor
      ctx.fillStyle = outline;
      ctx.fillRect(-15, -106, 28, 25);
      ctx.fillStyle = flash ? '#fff' : '#d6ebff';
      ctx.fillRect(-14, -105, 26, 23);
      ctx.fillStyle = '#8db4d9';
      ctx.fillRect(-14, -90, 26, 8);
      ctx.fillStyle = glow;
      ctx.fillRect(-2, -100, 16, 8);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(4, -98, 6, 3);

      // Attack telegraph frost ring
      if (enemy.state === 'windup' || enemy.state === 'special') {
        ctx.strokeStyle = glow;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, -52, 46 + Math.sin(tick * 0.5) * 6, 0, Math.PI * 2);
        ctx.stroke();
      }

      lights.push({
        x: ix,
        y: sy - 50,
        radius: isP2 ? 155 : 120,
        color: glow,
        intensity: isP2 ? 0.48 : 0.35,
      });
    }

    // Subtle neon rim light on enemy back edge
    if (rim && !flash && !enemy.isBoss) {
      ctx.fillStyle = rim;
      ctx.globalAlpha = 0.42;
      ctx.fillRect(-12, -62, 2, 34);
      ctx.globalAlpha = 1;
    }

    // Faceted Cracked Ice Encasement (El Monstro's Fimbulwinter Riff!)
    if (frozen) {
      const hBox = enemy.isBoss ? 112 : 94;
      const wBox = enemy.isBoss ? 68 : 42;
      ctx.fillStyle = 'rgba(120, 235, 255, 0.48)';
      ctx.fillRect(-wBox / 2, -hBox, wBox, hBox + 2);
      // Facet highlights & frost cracks
      ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
      ctx.beginPath();
      ctx.moveTo(-wBox / 2 + 2, -hBox + 2);
      ctx.lineTo(-wBox / 2 + 16, -hBox + 2);
      ctx.lineTo(-wBox / 2 + 2, -hBox + 28);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(-wBox / 2, -hBox, wBox, hBox + 2);
    }

    ctx.restore();

    // Styled mini overhead HP bar for damaged non-boss enemies
    if (!enemy.isBoss && enemy.hp < enemy.maxHp && enemy.hp > 0) {
      const bw = 38;
      const bx = sx - bw / 2;
      const by = sy - 98;
      ctx.fillStyle = '#090c14';
      ctx.fillRect(bx - 1, by - 1, bw + 2, 6);
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(bx, by, Math.max(1, Math.round((enemy.displayHp / enemy.maxHp) * bw)), 4);
      ctx.fillStyle = '#e63946';
      ctx.fillRect(bx, by, Math.max(1, Math.round((enemy.hp / enemy.maxHp) * bw)), 4);
    }
  }

  public drawProp(
    ctx: CanvasRenderingContext2D,
    prop: DestructibleProp,
    cameraX: number,
    lights: LightSource[]
  ): void {
    const sx = Math.round(prop.x - cameraX);
    const sy = Math.round(prop.y);
    const flash = prop.flashFrames > 0;
    const cracked = prop.hp < prop.maxHp * 0.6;
    this.drawContactShadow(ctx, sx, sy, 22, 0);

    ctx.save();
    ctx.translate(sx, sy);

    if (prop.kind === 'beer_crate') {
      // Textured wood-grain IPA beer crate with iron corner brackets!
      ctx.fillStyle = '#090c14';
      ctx.fillRect(-20, -34, 40, 34);
      ctx.fillStyle = flash ? '#fff' : '#804f24';
      ctx.fillRect(-19, -33, 38, 32);
      // Individual wood slats & grain lines
      ctx.fillStyle = flash ? '#fff' : '#9c6633';
      ctx.fillRect(-17, -31, 34, 8);
      ctx.fillRect(-17, -21, 34, 8);
      ctx.fillRect(-17, -11, 34, 8);
      ctx.fillStyle = '#5c3616';
      ctx.fillRect(-17, -23, 34, 2);
      ctx.fillRect(-17, -13, 34, 2);
      // Iron corner brackets & nails
      ctx.fillStyle = '#6f7e91';
      ctx.fillRect(-19, -33, 5, 5);
      ctx.fillRect(14, -33, 5, 5);
      ctx.fillRect(-19, -6, 5, 5);
      ctx.fillRect(14, -6, 5, 5);
      // Stenciled IPA craft label
      ctx.fillStyle = '#f5c242';
      ctx.fillRect(-11, -22, 22, 10);
      ctx.fillStyle = '#3b210c';
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('IPA', 0, -14);
      if (cracked) {
        ctx.strokeStyle = '#140c06';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-10, -30);
        ctx.lineTo(2, -16);
        ctx.lineTo(12, -4);
        ctx.stroke();
      }
    } else if (prop.kind === 'arcade_cabinet') {
      // Detailed scuffed 80s retro arcade cabinet with glowing CRT!
      ctx.fillStyle = '#090c14';
      ctx.fillRect(-19, -64, 38, 64);
      ctx.fillStyle = flash ? '#fff' : '#222b4a';
      ctx.fillRect(-18, -63, 36, 62);
      ctx.fillStyle = '#323f69';
      ctx.fillRect(-16, -61, 8, 58);
      // Glowing marquee header
      ctx.fillStyle = '#ff4d8d';
      ctx.fillRect(-15, -60, 30, 9);
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(-11, -57, 22, 3);
      // Recessed CRT monitor with scanlines
      ctx.fillStyle = '#0d1424';
      ctx.fillRect(-14, -48, 28, 20);
      ctx.fillStyle = '#5ce1e6';
      ctx.fillRect(-12, -46, 24, 16);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      for (let sl = -45; sl < -31; sl += 3) ctx.fillRect(-12, sl, 24, 1);
      // Control deck + red joystick + coin door
      ctx.fillStyle = '#f5c242';
      ctx.fillRect(-16, -26, 32, 5);
      ctx.fillStyle = '#ff4d6d';
      ctx.fillRect(-9, -30, 4, 4);
      ctx.fillStyle = '#14192b';
      ctx.fillRect(-9, -18, 18, 14);
      ctx.fillStyle = '#ff595e';
      ctx.fillRect(-5, -14, 3, 4);
      ctx.fillRect(2, -14, 3, 4);
      lights.push({ x: prop.x, y: sy - 38, radius: 66, color: '#5ce1e6', intensity: 0.3, reflectInPuddles: true });
    } else if (prop.kind === 'trash_can') {
      // Dented corrugated steel street trash can
      ctx.fillStyle = '#090c14';
      ctx.fillRect(-15, -40, 30, 40);
      ctx.fillStyle = flash ? '#fff' : '#536173';
      ctx.fillRect(-14, -36, 28, 35);
      ctx.fillStyle = '#7e8fa3';
      ctx.fillRect(-16, -42, 32, 6);
      ctx.fillRect(-5, -45, 10, 3);
      // Corrugated ribs & highlight
      ctx.fillStyle = '#384352';
      for (let rx = -9; rx <= 9; rx += 6) ctx.fillRect(rx, -33, 2, 29);
      ctx.fillStyle = '#97a9bd';
      ctx.fillRect(-11, -33, 2, 29);
    } else if (prop.kind === 'kombucha_keg') {
      // Frost-beaded pressurized stainless steel kombucha keg!
      ctx.fillStyle = '#090c14';
      ctx.fillRect(-16, -42, 32, 42);
      ctx.fillStyle = flash ? '#fff' : '#6c7c8c';
      ctx.fillRect(-15, -41, 30, 40);
      ctx.fillStyle = '#9fb2c4';
      ctx.fillRect(-12, -39, 8, 36);
      ctx.fillStyle = '#475563';
      ctx.fillRect(-15, -31, 30, 3);
      ctx.fillRect(-15, -13, 30, 3);
      // Glowing green BOOCH hazard band
      ctx.fillStyle = '#7dff66';
      ctx.fillRect(-15, -26, 30, 11);
      ctx.fillStyle = '#142614';
      ctx.font = 'bold 7px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('BOOCH', 0, -18);
      lights.push({ x: prop.x, y: sy - 22, radius: 52, color: '#7dff66', intensity: 0.28, reflectInPuddles: true });
    }
    ctx.restore();
  }

  public drawPickup(
    ctx: CanvasRenderingContext2D,
    item: PickupItem,
    cameraX: number,
    tick: number,
    lights: LightSource[]
  ): void {
    const sx = Math.round(item.x - cameraX);
    const bob = Math.sin(tick * 0.16 + item.x) * 3;
    const sy = Math.round(item.y - item.z - bob);

    this.drawContactShadow(ctx, sx, item.y, 11, item.z);

    ctx.save();
    ctx.translate(sx, sy);

    if (item.kind === 'tallboy') {
      ctx.fillStyle = '#090c14';
      ctx.fillRect(-7, -24, 14, 23);
      ctx.fillStyle = '#f5c242';
      ctx.fillRect(-6, -22, 12, 20);
      ctx.fillStyle = '#e5eef7';
      ctx.fillRect(-6, -23, 12, 3);
      ctx.fillStyle = '#c9384a';
      ctx.fillRect(-6, -15, 12, 7);
    } else if (item.kind === 'crowler') {
      ctx.fillStyle = '#090c14';
      ctx.fillRect(-9, -26, 18, 25);
      ctx.fillStyle = '#2d9c8c';
      ctx.fillRect(-8, -24, 16, 22);
      ctx.fillStyle = '#e5edf7';
      ctx.fillRect(-8, -25, 16, 3);
      ctx.fillStyle = '#f5c242';
      ctx.fillRect(-8, -16, 16, 8);
    } else if (item.kind === 'growler') {
      ctx.fillStyle = '#090c14';
      ctx.fillRect(-10, -24, 20, 23);
      ctx.fillRect(-5, -30, 10, 7);
      ctx.fillStyle = '#8c471b';
      ctx.fillRect(-9, -23, 18, 21);
      ctx.fillRect(-4, -29, 8, 6);
      ctx.fillStyle = '#f5c242';
      ctx.fillRect(-7, -17, 14, 10);
    } else if (item.kind === 'pink_donut') {
      // Iconic Portland pink donut box!
      ctx.fillStyle = '#090c14';
      ctx.fillRect(-15, -18, 30, 17);
      ctx.fillStyle = '#ff7eb9';
      ctx.fillRect(-14, -15, 28, 13);
      ctx.fillStyle = '#ffd1e8';
      ctx.fillRect(-14, -17, 28, 4);
      ctx.fillStyle = '#ff3b7f';
      ctx.fillRect(-5, -12, 10, 6);
    } else if (item.kind === 'bec_roll') {
      // Foil-wrapped Long Island Bacon-Egg-and-Cheese Kaiser Roll!
      ctx.fillStyle = '#090c14';
      ctx.fillRect(-15, -18, 30, 17);
      ctx.fillStyle = '#dce6f2';
      ctx.fillRect(-14, -16, 28, 14);
      ctx.fillStyle = '#f5b841';
      ctx.fillRect(-10, -14, 20, 6);
      ctx.fillStyle = '#d62828';
      ctx.fillRect(-10, -8, 20, 3);
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(-10, -11, 20, 3);
    } else if (item.kind === 'polser') {
      // Classic Copenhagen Røde Pølser (Danish Red Hot Dog with mustard & remoulade)!
      ctx.fillStyle = '#090c14';
      ctx.fillRect(-16, -17, 32, 16);
      ctx.fillStyle = '#f2c179'; // toasted Danish bun
      ctx.fillRect(-13, -15, 26, 12);
      ctx.fillStyle = '#d62828'; // iconic red pølse sausage extending out ends!
      ctx.fillRect(-15, -12, 30, 6);
      ctx.fillStyle = '#ffe066'; // zig-zag mustard drizzle
      ctx.fillRect(-10, -11, 4, 2);
      ctx.fillRect(-3, -9, 5, 2);
      ctx.fillRect(5, -11, 5, 2);
    } else if (item.kind === 'pretzel') {
      // Giant Salted Golden Bavarian Oktoberfest Pretzel!
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(-5, -11, 6, 0, Math.PI * 2);
      ctx.arc(5, -11, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#d9822b';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(-5, -11, 6, 0, Math.PI * 2);
      ctx.arc(5, -11, 6, 0, Math.PI * 2);
      ctx.stroke();
      // Coarse white pretzel salt flecks!
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-8, -15, 2, 2);
      ctx.fillRect(4, -16, 2, 2);
      ctx.fillRect(-1, -10, 2, 2);
      ctx.fillRect(7, -8, 2, 2);
    } else if (item.kind === 'paella') {
      // Sizzling Barcelona Cast-Iron Seafood Paella Pan with saffron rice & red peppers!
      ctx.fillStyle = '#090c14';
      ctx.fillRect(-18, -13, 36, 5); // cast-iron side handles
      ctx.beginPath();
      ctx.ellipse(0, -10, 15, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2d3142';
      ctx.beginPath();
      ctx.ellipse(0, -10, 13.5, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Golden saffron rice bed
      ctx.fillStyle = '#f5a623';
      ctx.beginPath();
      ctx.ellipse(0, -11, 11.5, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.ellipse(0, -12, 9, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      // Red pepper strips, prawns & green peas!
      ctx.fillStyle = '#e63946';
      ctx.fillRect(-7, -13, 5, 2);
      ctx.fillRect(2, -11, 5, 2);
      ctx.fillStyle = '#ff6b4a';
      ctx.fillRect(-2, -15, 4, 3);
      ctx.fillStyle = '#52b788';
      ctx.fillRect(-5, -9, 2, 2);
      ctx.fillRect(4, -14, 2, 2);
      ctx.fillRect(0, -9, 2, 2);
    }

    ctx.restore();

    lights.push({
      x: item.x,
      y: sy - 10,
      radius: 38,
      color:
        item.kind === 'pink_donut'
          ? '#ff7eb9'
          : item.kind === 'bec_roll'
            ? '#ffae42'
            : item.kind === 'polser'
              ? '#ff595e'
              : item.kind === 'pretzel'
                ? '#ffd166'
                : item.kind === 'paella'
                  ? '#ff9f1c'
                  : '#f5c242',
      intensity: 0.28,
    });
  }

  public drawScooter(
    ctx: CanvasRenderingContext2D,
    scooter: ScooterHazard,
    cameraX: number,
    alpha: number,
    tick: number,
    lights: LightSource[]
  ): void {
    const ix = lerp(scooter.prevX, scooter.x, alpha);
    const sx = Math.round(ix - cameraX);
    const sy = Math.round(scooter.y);

    if (scooter.warningFrames > 0) {
      if (Math.floor(tick / 4) % 2 === 0) {
        const edgeX = scooter.facing === -1 ? 604 : 36;
        ctx.save();
        ctx.fillStyle = '#091408';
        ctx.fillRect(edgeX - 24, sy - 22, 48, 20);
        ctx.strokeStyle = '#76ff03';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(edgeX - 24, sy - 22, 48, 20);
        ctx.fillStyle = '#76ff03';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('!LIME!', edgeX, sy - 8);
        ctx.restore();
      }
      return;
    }

    this.drawContactShadow(ctx, sx, sy, 22, 0);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(scooter.facing, 1);
    ctx.fillStyle = '#090c14';
    ctx.fillRect(-20, -9, 9, 9);
    ctx.fillRect(11, -9, 9, 9);
    ctx.fillStyle = '#76ff03';
    ctx.fillRect(-19, -13, 37, 6);
    ctx.fillRect(11, -44, 5, 34);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(14, -41, 6, 4);
    ctx.restore();

    lights.push({
      x: ix + scooter.facing * 18,
      y: sy - 28,
      radius: 64,
      color: '#76ff03',
      intensity: 0.36,
      reflectInPuddles: true,
    });
  }

  public drawProjectile(
    ctx: CanvasRenderingContext2D,
    proj: Projectile,
    cameraX: number,
    alpha: number,
    tick: number,
    lights: LightSource[]
  ): void {
    const ix = lerp(proj.prevX, proj.x, alpha);
    const iy = lerp(proj.prevY, proj.y, alpha);
    const iz = lerp(proj.prevZ, proj.z, alpha);
    const sx = Math.round(ix - cameraX);
    const sy = Math.round(iy - iz);

    ctx.save();
    ctx.translate(sx, sy);

    if (proj.kind === 'blaster_bolt' || proj.kind === 'ebike_bolt') {
      ctx.fillStyle = '#5ce1e6';
      ctx.fillRect(-12, -4, 24, 8);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-9, -2, 18, 4);
      lights.push({ x: ix, y: sy, radius: 34, color: '#5ce1e6', intensity: 0.36 });
    } else if (proj.kind === 'gungnir_rail') {
      // Piercing Golden Spear-Beam with Rune Flare!
      ctx.fillStyle = 'rgba(245, 194, 66, 0.55)';
      ctx.fillRect(-46, -8, 92, 16);
      ctx.fillStyle = '#f5c242';
      ctx.fillRect(-42, -5, 84, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-38, -2, 76, 4);
      lights.push({ x: ix, y: sy, radius: 86, color: '#f5c242', intensity: 0.55, reflectInPuddles: true });
    } else if (proj.kind === 'mjolnir_keg') {
      // Spinning iron-banded oak craft keg + cyan wind vortex!
      ctx.strokeStyle = 'rgba(92, 225, 230, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 1.5);
      ctx.stroke();
      ctx.rotate(proj.spinAngle ?? tick * 0.42);
      ctx.fillStyle = '#090c14';
      ctx.fillRect(-12, -15, 24, 30);
      ctx.fillStyle = '#a8672e';
      ctx.fillRect(-10, -13, 20, 26);
      ctx.fillStyle = '#8fa6bd';
      ctx.fillRect(-12, -9, 24, 4);
      ctx.fillRect(-12, 5, 24, 4);
      lights.push({ x: ix, y: sy, radius: 58, color: '#5ce1e6', intensity: 0.4 });
    } else if (proj.kind === 'bifrost_decoy') {
      const rainbow = ['#ff4d6d', '#ffbe0b', '#8ac926', '#1982c4', '#9b5de5'];
      const col = rainbow[Math.floor(tick / 2) % rainbow.length];
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.8;
      ctx.fillRect(-14, -76, 28, 76);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(-15, -77, 30, 78);
      lights.push({ x: ix, y: sy - 38, radius: 78, color: col, intensity: 0.52, reflectInPuddles: true });
    } else if (proj.kind === 'raven_zap') {
      ctx.fillStyle = '#ffe566';
      ctx.fillRect(-9, -3, 18, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-6, -1, 12, 2);
      lights.push({ x: ix, y: sy, radius: 32, color: '#ffe566', intensity: 0.42 });
    } else if (proj.kind === 'latte_splash') {
      ctx.fillStyle = '#d99b66';
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff5e6';
      ctx.fillRect(-4, -4, 5, 4);
    } else if (proj.kind === 'ninja_kunai') {
      ctx.fillStyle = '#dce6f2';
      ctx.fillRect(-8, -2, 16, 4);
      ctx.fillStyle = '#ff4d6d';
      ctx.fillRect(-11, -3, 4, 6);
    } else if (proj.kind === 'cryo_shard') {
      ctx.fillStyle = '#9ef7ff';
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-9, -7);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-9, 7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-2, -2, 8, 4);
      lights.push({ x: ix, y: sy, radius: 42, color: '#4de8ff', intensity: 0.45 });
    } else if (proj.kind === 'pizza_disc') {
      // Big Tony's blazing spinning pepperoni pizza disc!
      ctx.rotate((proj.spinAngle ?? 0) + tick * 0.42);
      ctx.fillStyle = '#ff595e';
      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e09f3e';
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c92a2a';
      ctx.fillRect(-6, -2, 3, 3);
      ctx.fillRect(3, -3, 3, 3);
      ctx.fillRect(-1, 1, 3, 3);
      lights.push({ x: ix, y: sy, radius: 52, color: '#ff7b47', intensity: 0.48, reflectInPuddles: true });
    } else if (proj.kind === 'flatpack_bolt') {
      // Baron Von Flatpack's spinning chrome-and-gold electric hex bolt!
      ctx.rotate((proj.spinAngle ?? 0) + tick * 0.45);
      ctx.fillStyle = '#ffd100';
      ctx.beginPath();
      for (let s = 0; s < 6; s++) {
        const a = (s / 6) * Math.PI * 2;
        const hx = Math.cos(a) * 13;
        const hy = Math.sin(a) * 13;
        if (s === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#dce8f5';
      ctx.fillRect(-5, -5, 10, 10);
      ctx.fillStyle = '#144b99';
      ctx.fillRect(-3, -3, 6, 6);
      lights.push({ x: ix, y: sy, radius: 56, color: '#4cc9f0', intensity: 0.5, reflectInPuddles: true });
    } else if (proj.kind === 'klaus_keg') {
      // Mecha-Klaus's blazing pressurized copper-and-iron Oktoberfest rocket keg!
      ctx.strokeStyle = 'rgba(255, 159, 28, 0.72)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 19, 0, Math.PI * 1.5);
      ctx.stroke();
      ctx.rotate((proj.spinAngle ?? 0) + tick * 0.44);
      ctx.fillStyle = '#090c14';
      ctx.fillRect(-13, -15, 26, 30);
      ctx.fillStyle = '#c96f32';
      ctx.fillRect(-11, -13, 22, 26);
      ctx.fillStyle = '#ffd100';
      ctx.fillRect(-13, -9, 26, 4);
      ctx.fillRect(-13, 5, 26, 4);
      ctx.fillStyle = '#ff3b30';
      ctx.fillRect(-4, -3, 8, 6);
      lights.push({ x: ix, y: sy, radius: 64, color: '#ff9f1c', intensity: 0.52, reflectInPuddles: true });
    } else if (proj.kind === 'bureaucracy_seal') {
      // El Jefe Supremo's spinning crimson-and-gold bureaucratic wax seal stamp!
      ctx.strokeStyle = 'rgba(255, 209, 0, 0.78)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 1.5);
      ctx.stroke();
      ctx.rotate((proj.spinAngle ?? 0) + tick * 0.46);
      // Scalloped crimson wax seal
      ctx.fillStyle = '#b81d38';
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e63946';
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      // Embossed golden sovereign crown crest
      ctx.strokeStyle = '#ffd100';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(-5, -3, 10, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-2, -1, 4, 2);
      lights.push({ x: ix, y: sy, radius: 68, color: '#ffd100', intensity: 0.56, reflectInPuddles: true });
    } else if (proj.kind === 'drone_laser') {
      ctx.fillStyle = '#ff4d6d';
      ctx.fillRect(-11, -3, 22, 6);
      ctx.fillStyle = '#fff';
      ctx.fillRect(-7, -1, 14, 2);
      lights.push({ x: ix, y: sy, radius: 34, color: '#ff4d6d', intensity: 0.36 });
    }

    ctx.restore();
  }

  public drawShellCasings(
    ctx: CanvasRenderingContext2D,
    shells: ShellCasing[],
    cameraX: number
  ): void {
    for (const s of shells) {
      if (!s.active) continue;
      const sx = Math.round(s.x - cameraX);
      const sy = Math.round(s.y - s.z);
      ctx.save();
      ctx.globalAlpha = Math.min(1, s.life / 24);
      ctx.translate(sx, sy);
      ctx.rotate(s.angle);
      ctx.fillStyle = '#d4a024';
      ctx.fillRect(-2, -1, 4, 2);
      ctx.fillStyle = '#fff3b0';
      ctx.fillRect(-1, -1, 2, 1);
      ctx.restore();
    }
  }

  public drawParticles(
    ctx: CanvasRenderingContext2D,
    particles: Particle[],
    cameraX: number
  ): void {
    for (const p of particles) {
      if (!p.active) continue;
      const sx = Math.round(p.x - cameraX);
      const sy = Math.round(p.y - p.z);
      const ratio = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = ratio;
      if (p.glow) ctx.globalCompositeOperation = 'lighter';

      if (p.kind === 'rune_ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(sx, sy, p.size * 0.45, p.size, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'hit_ray') {
        // Directional comic/arcade hit-spark ray!
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + Math.cos(p.angle) * (p.size * 1.9), sy + Math.sin(p.angle) * (p.size * 1.9));
        ctx.stroke();
      } else if (p.kind === 'lightning') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sx - 4, sy - 4);
        ctx.lineTo(sx + 2, sy);
        ctx.lineTo(sx - 2, sy + 5);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(sx - p.size / 2), Math.round(sy - p.size / 2), p.size, p.size);
      }
      ctx.restore();
    }
  }

  public drawFloatingTexts(
    ctx: CanvasRenderingContext2D,
    texts: FloatingText[],
    cameraX: number
  ): void {
    for (const ft of texts) {
      if (!ft.active) continue;
      const fontSize = Math.round(12 * ft.scale);
      const halfEst = Math.min(120, Math.ceil((ft.text.length * fontSize * 0.62) / 2) + 8);
      const rawSx = Math.round(ft.x - cameraX);
      const sx = Math.max(halfEst, Math.min(640 - halfEst, rawSx));
      const sy = Math.round(ft.y - ft.z);
      ctx.save();
      ctx.globalAlpha = Math.min(1, (ft.life / ft.maxLife) * 1.45);
      ctx.font = `bold ${fontSize}px monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#070911';
      ctx.fillText(ft.text, sx + 1, sy + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, sx, sy);
      ctx.restore();
    }
  }
}
