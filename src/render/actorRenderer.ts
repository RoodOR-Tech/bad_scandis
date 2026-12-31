import {
  DestructibleProp,
  EnemyEntity,
  FloatingText,
  HeroEntity,
  LightSource,
  Particle,
  PickupItem,
  Projectile,
  ScooterHazard,
} from '../engine/types';
import { SpriteSheetRegistry } from './spriteRegistry';

/**
 * Crisp 16-bit arcade pixel-art actor renderer for heroes, enemies,
 * Norse special VFX, destructible props, craft beer pickups, and scooters.
 * Checks SpriteSheetRegistry first so custom PNG sprite sheets drop right in!
 */
export class ActorRenderer {
  constructor(private readonly sprites: SpriteSheetRegistry) {}

  public drawShadow(
    ctx: CanvasRenderingContext2D,
    screenX: number,
    groundY: number,
    radiusX: number,
    z: number
  ): void {
    const scale = Math.max(0.45, 1 - z / 110);
    ctx.save();
    ctx.fillStyle = 'rgba(4, 6, 14, 0.56)';
    ctx.beginPath();
    ctx.ellipse(
      Math.round(screenX),
      Math.round(groundY),
      Math.round(radiusX * scale),
      Math.round(radiusX * 0.36 * scale),
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();
  }

  public drawHero(
    ctx: CanvasRenderingContext2D,
    hero: HeroEntity,
    cameraX: number,
    tick: number,
    lights: LightSource[]
  ): void {
    const sx = Math.round(hero.x - cameraX);
    const sy = Math.round(hero.y - hero.z);

    this.drawShadow(ctx, sx, hero.y, 14, hero.z);

    // Invulnerability blink
    if (hero.invulnFrames > 0 && Math.floor(hero.invulnFrames / 3) % 2 === 0 && hero.action !== 'overdrive') {
      ctx.save();
      ctx.globalAlpha = 0.45;
      this.drawHeroInternal(ctx, hero, sx, sy, tick, lights);
      ctx.restore();
      return;
    }

    this.drawHeroInternal(ctx, hero, sx, sy, tick, lights);
  }

  private drawHeroInternal(
    ctx: CanvasRenderingContext2D,
    hero: HeroEntity,
    sx: number,
    sy: number,
    tick: number,
    lights: LightSource[]
  ): void {
    // Allow custom sprite-sheet drop-in override
    if (
      this.sprites.drawIfRegistered(
        ctx,
        hero.heroId,
        hero.action,
        tick,
        sx,
        sy,
        hero.facing
      )
    ) {
      return;
    }

    const isOdin = hero.heroId === 'odin';
    const isHitFlash = hero.flashFrames > 0;
    const walking = hero.action === 'walk';
    const stride = walking ? Math.sin(tick * 0.34) * 5 : 0;
    const bob = walking ? Math.abs(Math.cos(tick * 0.34)) * 2 : Math.sin(tick * 0.1) * 0.6;
    const idleFlair = hero.action === 'idle' && hero.idleFrames > 140;

    // Player ground indicator ring (P1 gold / P2 electric blue)
    ctx.save();
    ctx.strokeStyle = hero.slot === 0 ? 'rgba(245, 194, 66, 0.72)' : 'rgba(92, 225, 230, 0.72)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(sx, Math.round(hero.y), 13, 4.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Overdrive aura VFX
    if (hero.lariatTimer > 0) {
      // Ant's Jörmungandr Lariat lightning whirlwind
      ctx.save();
      const spin = tick * 0.7;
      ctx.strokeStyle = '#6cf0ff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(sx, sy - 20, 34, 12, 0, spin, spin + Math.PI * 1.4);
      ctx.stroke();
      ctx.strokeStyle = '#ffe966';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(sx, sy - 24, 28, 9, 0, -spin, -spin + Math.PI * 1.3);
      ctx.stroke();
      ctx.restore();
      lights.push({
        x: hero.x,
        y: sy - 20,
        radius: 68,
        color: '#5ce1e6',
        intensity: 0.45,
      });
    }

    // Odin's Huginn & Muninn orbiting pixel-ravens
    if (hero.ravensTimer > 0) {
      for (let r = 0; r < 2; r++) {
        const ang = hero.ravenAngle + r * Math.PI;
        const rx = sx + Math.cos(ang) * 32;
        const ry = sy - 28 + Math.sin(ang) * 12;
        ctx.fillStyle = '#141724';
        ctx.fillRect(Math.round(rx) - 5, Math.round(ry) - 3, 10, 5);
        // Wings flapping
        const flap = Math.sin(tick * 0.45 + r) * 3;
        ctx.fillStyle = '#f5c242';
        ctx.fillRect(Math.round(rx) - 8, Math.round(ry - 4 + flap), 4, 2);
        ctx.fillRect(Math.round(rx) + 4, Math.round(ry - 4 + flap), 4, 2);
        // Glowing golden eye
        ctx.fillStyle = '#fff5b8';
        ctx.fillRect(Math.round(rx) + 2, Math.round(ry) - 2, 2, 2);
        lights.push({
          x: hero.x + Math.cos(ang) * 32,
          y: ry,
          radius: 26,
          color: '#f5c242',
          intensity: 0.35,
        });
      }
    }

    ctx.save();
    ctx.translate(sx, Math.round(sy - bob));

    // Knockdown rotation
    if (hero.action === 'knockdown' || hero.action === 'ko') {
      ctx.translate(0, -6);
      ctx.rotate(-hero.facing * (Math.PI / 2));
    } else if (hero.lariatTimer > 0) {
      const flipSpin = Math.floor(tick / 3) % 2 === 0 ? 1 : -1;
      ctx.scale(flipSpin, 1);
    } else {
      ctx.scale(hero.facing, 1);
    }

    // Fimbulwinter frost ring VFX during Ant def_special
    if (!isOdin && hero.action === 'def_special') {
      const prog = hero.actionFrame / Math.max(1, hero.actionDuration);
      ctx.save();
      ctx.strokeStyle = '#9ff7ff';
      ctx.lineWidth = 3;
      ctx.globalAlpha = 1 - prog;
      ctx.beginPath();
      ctx.ellipse(0, -8, 18 + prog * 64, 7 + prog * 24, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      lights.push({
        x: hero.x,
        y: sy - 14,
        radius: 85,
        color: '#6cf0ff',
        intensity: 0.48 * (1 - prog),
      });
    }

    // Sleipnir Slide crouch tilt
    if (isOdin && hero.action === 'dash') {
      ctx.translate(0, 8);
      ctx.rotate(-0.35);
    }

    const skin = isHitFlash ? '#ffffff' : '#f2c19c';
    const hair = isHitFlash ? '#ffffff' : isOdin ? '#3b2416' : '#16171f';

    // Height nuance: Odin 6'0" rangy (height ~42px), Ant 5'10" coiled broad brawler (height ~39px, broader shoulders)
    const torsoH = isOdin ? 16 : 15;
    const torsoW = isOdin ? 14 : 18;
    const legH = isOdin ? 14 : 12;

    // Legs & Boots
    ctx.fillStyle = isHitFlash ? '#ffffff' : isOdin ? '#222b3d' : '#1d2433';
    ctx.fillRect(-6 + Math.round(stride * 0.5), -legH, 5, legH - 3);
    ctx.fillRect(1 - Math.round(stride * 0.5), -legH, 5, legH - 3);
    // Combat boots
    ctx.fillStyle = isHitFlash ? '#ffffff' : '#11141e';
    ctx.fillRect(-7 + Math.round(stride * 0.5), -4, 7, 4);
    ctx.fillRect(1 - Math.round(stride * 0.5), -4, 7, 4);

    // Torso / Jacket / Biker Vest
    const torsoTop = -legH - torsoH;
    if (isOdin) {
      // Olive-green overshirt/jacket with gold Norse rune trim over burnt-orange tee!
      ctx.fillStyle = isHitFlash ? '#ffffff' : '#4a572c';
      ctx.fillRect(-torsoW / 2, torsoTop, torsoW, torsoH);
      // Burnt-orange t-shirt center
      ctx.fillStyle = isHitFlash ? '#ffffff' : '#d95d24';
      ctx.fillRect(-3, torsoTop + 1, 7, torsoH - 2);
      // Gold Einherjar collar trim
      ctx.fillStyle = isHitFlash ? '#ffffff' : '#f5c242';
      ctx.fillRect(-torsoW / 2, torsoTop, 4, 2);
      ctx.fillRect(3, torsoTop, 4, 2);
      // Belt
      ctx.fillStyle = '#241c16';
      ctx.fillRect(-torsoW / 2, torsoTop + torsoH - 2, torsoW, 2);
    } else {
      // Ant: El Monstro Von Huginstein — broad muscular shoulders, sleeveless dark leather/crimson vest over olive tee + cyan Thor bolt!
      ctx.fillStyle = isHitFlash ? '#ffffff' : '#3d4732';
      ctx.fillRect(-torsoW / 2, torsoTop, torsoW, torsoH);
      // Leather & crimson biker vest panels
      ctx.fillStyle = isHitFlash ? '#ffffff' : '#1e1b24';
      ctx.fillRect(-torsoW / 2, torsoTop, 5, torsoH);
      ctx.fillRect(torsoW / 2 - 5, torsoTop, 5, torsoH);
      ctx.fillStyle = isHitFlash ? '#ffffff' : '#8f2234';
      ctx.fillRect(-torsoW / 2 + 1, torsoTop + 1, 3, torsoH - 4);
      ctx.fillRect(torsoW / 2 - 4, torsoTop + 1, 3, torsoH - 4);
      // Cyan Thor thunderbolt pin on vest
      ctx.fillStyle = '#5ce1e6';
      ctx.fillRect(torsoW / 2 - 4, torsoTop + 5, 2, 4);
      // Belt & buckle
      ctx.fillStyle = '#f5c242';
      ctx.fillRect(-torsoW / 2, torsoTop + torsoH - 3, torsoW, 3);
    }

    // Head
    const headY = torsoTop - 11;
    ctx.fillStyle = skin;
    ctx.fillRect(-5, headY, 10, 10);

    if (isOdin) {
      // Swept-back dark brown hair with high forehead
      ctx.fillStyle = hair;
      ctx.fillRect(-6, headY - 2, 11, 4);
      ctx.fillRect(-6, headY, 3, 6);
      // Distinct thin dark-rimmed rectangular glasses with crisp lens glint!
      ctx.fillStyle = '#181a24';
      ctx.fillRect(-1, headY + 3, 7, 4);
      ctx.fillStyle = '#d8f3ff';
      ctx.fillRect(0, headY + 4, 2, 2);
      ctx.fillRect(3, headY + 4, 2, 2);
      // Full neatly trimmed dark brown beard & mustache!
      ctx.fillStyle = hair;
      ctx.fillRect(-4, headY + 7, 10, 4);
      ctx.fillRect(-1, headY + 6, 6, 2);
    } else {
      // Ant: Short sleek black hair neatly side-parted across forehead
      ctx.fillStyle = hair;
      ctx.fillRect(-6, headY - 2, 12, 4);
      ctx.fillRect(-6, headY, 3, 5);
      ctx.fillRect(3, headY, 2, 2); // neat side sweep
      // Clean-shaven confident brawler face + dark eyes & grin (NO beard, NO shades)
      ctx.fillStyle = '#241812';
      ctx.fillRect(1, headY + 4, 2, 2);
      ctx.fillRect(4, headY + 4, 1, 2);
      // Confident smirk + light athletic stubble
      ctx.fillStyle = '#d49d79';
      ctx.fillRect(-2, headY + 8, 7, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(1, headY + 7, 3, 1);
    }

    // Arms & Signature Weapons
    const isAttacking =
      hero.action === 'attack1' ||
      hero.action === 'attack2' ||
      hero.action === 'attack3' ||
      hero.action === 'attack4' ||
      hero.action === 'air_attack' ||
      hero.action === 'fwd_special';

    if (isOdin) {
      // Dual Retro-Arcade Blasters
      const armReach = isAttacking ? 12 : 6;
      ctx.fillStyle = skin;
      ctx.fillRect(2, torsoTop + 3, armReach, 4);
      // Blaster body
      const twirl = idleFlair ? Math.sin(tick * 0.45) * 2.4 : 0;
      ctx.save();
      ctx.translate(armReach + 4, torsoTop + 4);
      if (idleFlair) ctx.rotate(twirl);
      ctx.fillStyle = '#d0dce8';
      ctx.fillRect(-2, -3, 9, 4);
      ctx.fillStyle = '#f5c242';
      ctx.fillRect(4, -3, 4, 2);
      ctx.fillStyle = '#2c354a';
      ctx.fillRect(-2, 0, 3, 4);
      ctx.restore();

      // Muzzle flash on blaster attacks
      if (
        (hero.action === 'attack1' ||
          hero.action === 'attack3' ||
          hero.action === 'attack4' ||
          hero.action === 'fwd_special' ||
          hero.action === 'dash') &&
        hero.actionFrame < 6
      ) {
        ctx.fillStyle = hero.action === 'fwd_special' ? '#ffe066' : '#7ff5ff';
        ctx.fillRect(armReach + 12, torsoTop - 1, 9, 6);
        lights.push({
          x: hero.x + hero.facing * 20,
          y: sy - 24,
          radius: 46,
          color: hero.action === 'fwd_special' ? '#f5c242' : '#5ce1e6',
          intensity: 0.5,
        });
      }
    } else {
      // Ant's War-Axe Guitar!
      const swingAngle =
        hero.action === 'attack3'
          ? -1.2 + (hero.actionFrame / Math.max(1, hero.actionDuration)) * 2.6
          : hero.action === 'attack4'
            ? -1.8 + (hero.actionFrame / Math.max(1, hero.actionDuration)) * 3.0
            : hero.action === 'def_special'
              ? -0.35 + Math.sin(tick * 0.8) * 0.2
              : idleFlair
                ? 0.2 + Math.sin(tick * 0.25) * 0.15
                : -0.75;

      // Punch arm for attack1/attack2
      if (hero.action === 'attack1' || hero.action === 'attack2') {
        ctx.fillStyle = skin;
        ctx.fillRect(4, torsoTop + 3, 14, 5);
        ctx.fillStyle = '#ffe28a';
        ctx.fillRect(15, torsoTop + 2, 5, 6);
      } else {
        ctx.fillStyle = skin;
        ctx.fillRect(2, torsoTop + 4, 8, 4);
      }

      // War-Axe Guitar (drawn on swing or slung across torso)
      ctx.save();
      ctx.translate(hero.action === 'attack3' || hero.action === 'attack4' ? 8 : 2, torsoTop + 6);
      ctx.rotate(swingAngle);
      // Guitar neck
      ctx.fillStyle = '#d9a45b';
      ctx.fillRect(-14, -2, 22, 3);
      // Battle-axe double blade guitar body
      ctx.fillStyle = '#b0c4de';
      ctx.fillRect(6, -9, 10, 17);
      ctx.fillStyle = '#e63946';
      ctx.fillRect(8, -6, 6, 11);
      // Electric blue rune edge
      ctx.fillStyle = '#5ce1e6';
      ctx.fillRect(15, -9, 2, 17);
      ctx.restore();

      // Idle flair: crushing a craft beer tallboy on forehead occasionally!
      if (idleFlair && Math.floor(tick / 40) % 2 === 1) {
        ctx.fillStyle = '#f5c242';
        ctx.fillRect(4, headY - 3, 4, 7);
      }
    }

    ctx.restore();
  }

  public drawEnemy(
    ctx: CanvasRenderingContext2D,
    enemy: EnemyEntity,
    cameraX: number,
    tick: number,
    lights: LightSource[]
  ): void {
    const sx = Math.round(enemy.x - cameraX);
    const sy = Math.round(enemy.y - enemy.z);

    this.drawShadow(ctx, sx, enemy.y, enemy.isBoss ? 20 : 13, enemy.z);

    if (
      this.sprites.drawIfRegistered(
        ctx,
        enemy.kind,
        enemy.state,
        tick,
        sx,
        sy,
        enemy.facing
      )
    ) {
      return;
    }

    const flash = enemy.flashFrames > 0;
    const frozen = enemy.freezeFrames > 0;
    const stride = enemy.state === 'approach' ? Math.sin(tick * 0.32) * 4 : 0;

    ctx.save();
    ctx.translate(sx, sy);

    if (enemy.state === 'knockdown' || enemy.state === 'dead') {
      ctx.translate(0, -6);
      ctx.rotate(-enemy.facing * (Math.PI / 2));
    } else {
      ctx.scale(enemy.facing, 1);
    }

    if (enemy.kind === 'hipster_ninja') {
      // Agile beanie + plaid scarf + dark stealth hoodie
      ctx.fillStyle = flash ? '#fff' : '#1b1d2b';
      ctx.fillRect(-5 + stride * 0.4, -13, 4, 12);
      ctx.fillRect(1 - stride * 0.4, -13, 4, 12);
      ctx.fillRect(-6, -27, 12, 14);
      // Scarf & Beanie
      ctx.fillStyle = flash ? '#fff' : '#d94a64';
      ctx.fillRect(-7, -28, 14, 4);
      ctx.fillRect(-10, -26, 5, 6);
      // Head + ninja mask
      ctx.fillStyle = flash ? '#fff' : '#e6b89c';
      ctx.fillRect(-4, -36, 9, 8);
      ctx.fillStyle = '#1b1d2b';
      ctx.fillRect(-4, -33, 9, 5);
      // Mustard knit beanie
      ctx.fillStyle = '#e09f3e';
      ctx.fillRect(-5, -40, 10, 5);
      // Attack kick/slash
      if (enemy.state === 'attack') {
        ctx.fillStyle = '#5ce1e6';
        ctx.fillRect(6, -24, 12, 4);
      }
    } else if (enemy.kind === 'aggressive_barista') {
      // Green/brown espresso apron, white shirt, mustache, tamper weapon, optional metal tray shield!
      ctx.fillStyle = flash ? '#fff' : '#262936';
      ctx.fillRect(-5 + stride * 0.4, -13, 5, 13);
      ctx.fillRect(1 - stride * 0.4, -13, 5, 13);
      ctx.fillStyle = flash ? '#fff' : '#e8e4dc';
      ctx.fillRect(-7, -29, 14, 16);
      // Barista apron
      ctx.fillStyle = flash ? '#fff' : '#1d6b4c';
      ctx.fillRect(-5, -27, 10, 16);
      // Head + handlebar mustache + cap
      ctx.fillStyle = flash ? '#fff' : '#f0c2a2';
      ctx.fillRect(-5, -38, 10, 9);
      ctx.fillStyle = '#4a2e1b';
      ctx.fillRect(-3, -32, 8, 2);
      ctx.fillStyle = '#1d6b4c';
      ctx.fillRect(-6, -41, 12, 4);
      // Serving tray shield (breakable with Gungnir's Rail-Shot!)
      if (enemy.shieldHp > 0) {
        ctx.fillStyle = '#c2d4e8';
        ctx.fillRect(7, -32, 4, 22);
        ctx.fillStyle = '#5ce1e6';
        ctx.fillRect(10, -32, 2, 22);
      }
      if (enemy.state === 'attack') {
        ctx.fillStyle = '#c97b36';
        ctx.fillRect(6, -26, 11, 5);
      }
    } else if (enemy.kind === 'unicycle_bruiser') {
      // Heavyweight bruiser on a tall wobbling unicycle!
      if (enemy.mounted) {
        // Tall unicycle wheel
        const wheelSpin = tick * 0.4;
        ctx.strokeStyle = '#9aa8bd';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, -10, 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#f5c242';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(wheelSpin) * 9, -10 + Math.sin(wheelSpin) * 9);
        ctx.lineTo(-Math.cos(wheelSpin) * 9, -10 - Math.sin(wheelSpin) * 9);
        ctx.stroke();
        // Seat post
        ctx.fillStyle = '#56647a';
        ctx.fillRect(-2, -24, 4, 14);
        ctx.translate(0, -14);
      }
      // Big burly bruiser torso
      ctx.fillStyle = flash ? '#fff' : '#303b54';
      ctx.fillRect(-7, -14, 6, 14);
      ctx.fillRect(1, -14, 6, 14);
      ctx.fillStyle = flash ? '#fff' : '#b8422b';
      ctx.fillRect(-10, -32, 20, 18);
      // Suspenders
      ctx.fillStyle = '#f5c242';
      ctx.fillRect(-6, -32, 2, 18);
      ctx.fillRect(4, -32, 2, 18);
      // Head + lumberjack beard
      ctx.fillStyle = flash ? '#fff' : '#f0bea0';
      ctx.fillRect(-6, -42, 12, 10);
      ctx.fillStyle = '#63351c';
      ctx.fillRect(-6, -36, 12, 5);
      // Windup glow
      if (enemy.state === 'windup' || enemy.state === 'charge') {
        ctx.fillStyle = '#ff6644';
        ctx.fillRect(8, -28, 7, 7);
      }
    } else if (enemy.kind === 'subzero_cyclist') {
      // BOSS: THE SUB-ZERO CYCLIST! Armored cryo-biker on neon ice fat-bike
      const isP2 = enemy.phase === 2;
      const glowCol = isP2 ? '#ff4d94' : '#4de8ff';

      // Cryo Fat-Bike Frame & Wheels
      ctx.strokeStyle = glowCol;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-14, -10, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(16, -10, 10, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#182436';
      ctx.fillRect(-14, -16, 30, 5);
      ctx.fillStyle = glowCol;
      ctx.fillRect(-10, -14, 22, 2);
      // Handlebars
      ctx.fillStyle = '#cfd8e3';
      ctx.fillRect(10, -28, 3, 14);
      ctx.fillRect(8, -29, 8, 3);

      // Boss Rider: Armored Cryo Jacket + Frost Cape + Aero Helmet
      ctx.fillStyle = flash ? '#fff' : '#1b2d47';
      ctx.fillRect(-11, -40, 20, 20);
      // Ice shoulder pauldrons
      ctx.fillStyle = flash ? '#fff' : '#7ef4ff';
      ctx.fillRect(-13, -41, 7, 6);
      ctx.fillRect(5, -41, 7, 6);
      // Flowing frost cape
      ctx.fillStyle = isP2 ? 'rgba(255, 77, 148, 0.72)' : 'rgba(92, 225, 230, 0.72)';
      ctx.fillRect(-22, -38, 12, 16 + Math.sin(tick * 0.3) * 3);
      // Aero Cryo-Helmet & glowing visor
      ctx.fillStyle = flash ? '#fff' : '#d6eaff';
      ctx.fillRect(-7, -51, 14, 11);
      ctx.fillStyle = glowCol;
      ctx.fillRect(-1, -48, 9, 4);

      // Chain-lock / frost nova attack indicator
      if (enemy.state === 'windup' || enemy.state === 'special') {
        ctx.strokeStyle = glowCol;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -24, 26 + Math.sin(tick * 0.5) * 4, 0, Math.PI * 2);
        ctx.stroke();
      }

      lights.push({
        x: enemy.x,
        y: sy - 24,
        radius: isP2 ? 95 : 72,
        color: glowCol,
        intensity: isP2 ? 0.42 : 0.3,
      });
    }

    // Frozen ice block overlay (Ant's Fimbulwinter Riff!)
    if (frozen) {
      ctx.fillStyle = 'rgba(130, 240, 255, 0.52)';
      ctx.fillRect(-14, -46, 28, 48);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-14, -46, 28, 48);
    }

    ctx.restore();

    // Small overhead HP bar for damaged non-boss enemies
    if (!enemy.isBoss && enemy.hp < enemy.maxHp && enemy.hp > 0) {
      const bw = 24;
      ctx.fillStyle = '#090c14';
      ctx.fillRect(sx - bw / 2 - 1, sy - 50, bw + 2, 5);
      ctx.fillStyle = '#e63946';
      ctx.fillRect(sx - bw / 2, sy - 49, Math.max(1, Math.round((enemy.hp / enemy.maxHp) * bw)), 3);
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
    this.drawShadow(ctx, sx, sy, 14, 0);

    ctx.save();
    ctx.translate(sx, sy);

    if (prop.kind === 'beer_crate') {
      ctx.fillStyle = flash ? '#fff' : '#8c5a2b';
      ctx.fillRect(-12, -20, 24, 20);
      ctx.strokeStyle = '#4f2f12';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-12, -20, 24, 20);
      ctx.fillStyle = '#f5c242';
      ctx.fillRect(-8, -14, 16, 6);
      ctx.fillStyle = '#4f2f12';
      ctx.font = 'bold 5px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('IPA', 0, -9);
    } else if (prop.kind === 'arcade_cabinet') {
      ctx.fillStyle = flash ? '#fff' : '#262e4d';
      ctx.fillRect(-11, -36, 22, 36);
      // Glowing marquee + CRT screen
      ctx.fillStyle = '#ff4d8d';
      ctx.fillRect(-9, -34, 18, 5);
      ctx.fillStyle = '#5ce1e6';
      ctx.fillRect(-8, -26, 16, 11);
      // Joystick deck
      ctx.fillStyle = '#f5c242';
      ctx.fillRect(-10, -14, 20, 3);
      lights.push({
        x: prop.x,
        y: sy - 22,
        radius: 42,
        color: '#5ce1e6',
        intensity: 0.28,
      });
    } else if (prop.kind === 'trash_can') {
      ctx.fillStyle = flash ? '#fff' : '#5e6b7c';
      ctx.fillRect(-9, -22, 18, 22);
      ctx.fillStyle = '#8b99ab';
      ctx.fillRect(-10, -25, 20, 4);
      ctx.fillStyle = '#3d4754';
      ctx.fillRect(-5, -19, 2, 15);
      ctx.fillRect(0, -19, 2, 15);
      ctx.fillRect(5, -19, 2, 15);
    } else if (prop.kind === 'kombucha_keg') {
      // Pressurized bright green/amber kombucha keg (explodes in fizzy shockwave!)
      ctx.fillStyle = flash ? '#fff' : '#738290';
      ctx.fillRect(-9, -24, 18, 24);
      ctx.fillStyle = '#7dff66';
      ctx.fillRect(-9, -16, 18, 7);
      ctx.fillStyle = '#182419';
      ctx.font = 'bold 5px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('BOOCH', 0, -11);
      lights.push({
        x: prop.x,
        y: sy - 14,
        radius: 34,
        color: '#7dff66',
        intensity: 0.24,
      });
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
    const bob = Math.sin(tick * 0.16 + item.x) * 2.5;
    const sy = Math.round(item.y - item.z - bob);

    this.drawShadow(ctx, sx, item.y, 7, item.z);

    ctx.save();
    ctx.translate(sx, sy);

    if (item.kind === 'tallboy') {
      ctx.fillStyle = '#f5c242';
      ctx.fillRect(-4, -14, 8, 13);
      ctx.fillStyle = '#d9e3f0';
      ctx.fillRect(-4, -15, 8, 2);
      ctx.fillStyle = '#c9384a';
      ctx.fillRect(-4, -10, 8, 4);
    } else if (item.kind === 'crowler') {
      ctx.fillStyle = '#2d9c8c';
      ctx.fillRect(-5, -16, 10, 15);
      ctx.fillStyle = '#e5edf7';
      ctx.fillRect(-5, -17, 10, 2);
      ctx.fillStyle = '#f5c242';
      ctx.fillRect(-5, -11, 10, 5);
    } else if (item.kind === 'growler') {
      ctx.fillStyle = '#9c5221';
      ctx.fillRect(-6, -15, 12, 14);
      ctx.fillRect(-3, -19, 6, 4);
      ctx.fillStyle = '#f5c242';
      ctx.fillRect(-4, -11, 8, 6);
    } else if (item.kind === 'pink_donut') {
      // Iconic Portland pink donut box!
      ctx.fillStyle = '#ff7eb9';
      ctx.fillRect(-9, -10, 18, 9);
      ctx.fillStyle = '#ffd1e8';
      ctx.fillRect(-9, -12, 18, 3);
      ctx.fillStyle = '#ff4081';
      ctx.fillRect(-3, -8, 6, 4);
    }

    ctx.restore();

    lights.push({
      x: item.x,
      y: sy - 8,
      radius: 26,
      color: item.kind === 'pink_donut' ? '#ff7eb9' : '#f5c242',
      intensity: 0.25,
    });
  }

  public drawScooter(
    ctx: CanvasRenderingContext2D,
    scooter: ScooterHazard,
    cameraX: number,
    tick: number,
    lights: LightSource[]
  ): void {
    const sx = Math.round(scooter.x - cameraX);
    const sy = Math.round(scooter.y);

    if (scooter.warningFrames > 0) {
      // Flashing arcade lane warning arrow!
      if (Math.floor(tick / 4) % 2 === 0) {
        const edgeX = scooter.facing === -1 ? 452 : 28;
        ctx.save();
        ctx.fillStyle = '#7dff42';
        ctx.fillRect(edgeX - 18, sy - 16, 36, 16);
        ctx.fillStyle = '#091408';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('!LIME!', edgeX, sy - 5);
        ctx.restore();
      }
      return;
    }

    this.drawShadow(ctx, sx, sy, 14, 0);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(scooter.facing, 1);
    // Bright lime scooter deck + stem + headlight
    ctx.fillStyle = '#1b2029';
    ctx.fillRect(-14, -5, 6, 5);
    ctx.fillRect(8, -5, 6, 5);
    ctx.fillStyle = '#76ff03';
    ctx.fillRect(-13, -8, 25, 4);
    ctx.fillRect(8, -28, 3, 22);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(10, -26, 4, 3);
    ctx.restore();

    lights.push({
      x: scooter.x + scooter.facing * 12,
      y: sy - 20,
      radius: 44,
      color: '#76ff03',
      intensity: 0.34,
    });
  }

  public drawProjectile(
    ctx: CanvasRenderingContext2D,
    proj: Projectile,
    cameraX: number,
    tick: number,
    lights: LightSource[]
  ): void {
    const sx = Math.round(proj.x - cameraX);
    const sy = Math.round(proj.y - proj.z);

    ctx.save();
    ctx.translate(sx, sy);

    if (proj.kind === 'blaster_bolt' || proj.kind === 'ebike_bolt') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-6, -2, 12, 4);
      ctx.fillStyle = '#5ce1e6';
      ctx.fillRect(-8, -3, 16, 2);
      ctx.fillRect(-8, 1, 16, 2);
      lights.push({ x: proj.x, y: sy, radius: 24, color: '#5ce1e6', intensity: 0.35 });
    } else if (proj.kind === 'gungnir_rail') {
      // Odin's piercing golden spear-beam!
      ctx.fillStyle = '#fff9d6';
      ctx.fillRect(-26, -3, 52, 6);
      ctx.fillStyle = '#f5c242';
      ctx.fillRect(-32, -5, 64, 2);
      ctx.fillRect(-32, 3, 64, 2);
      lights.push({ x: proj.x, y: sy, radius: 56, color: '#f5c242', intensity: 0.52 });
    } else if (proj.kind === 'mjolnir_keg') {
      // Ant's spinning iron-banded boomerang craft keg!
      ctx.rotate((proj.spinAngle ?? tick * 0.4));
      ctx.fillStyle = '#b87435';
      ctx.fillRect(-8, -10, 16, 20);
      ctx.fillStyle = '#9aaec4';
      ctx.fillRect(-9, -7, 18, 3);
      ctx.fillRect(-9, 4, 18, 3);
      ctx.strokeStyle = '#5ce1e6';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-10, -11, 20, 22);
      lights.push({ x: proj.x, y: sy, radius: 38, color: '#5ce1e6', intensity: 0.38 });
    } else if (proj.kind === 'bifrost_decoy') {
      // Rainbow-pixel blinking decoy before explosion!
      const rainbow = ['#ff4d6d', '#ffbe0b', '#8ac926', '#1982c4', '#9b5de5'];
      ctx.fillStyle = rainbow[Math.floor(tick / 2) % rainbow.length];
      ctx.fillRect(-7, -34, 14, 34);
      ctx.strokeStyle = '#ffffff';
      ctx.strokeRect(-8, -35, 16, 36);
      lights.push({
        x: proj.x,
        y: sy - 16,
        radius: 52,
        color: rainbow[Math.floor(tick / 2) % rainbow.length],
        intensity: 0.45,
      });
    } else if (proj.kind === 'raven_zap') {
      ctx.fillStyle = '#ffe566';
      ctx.fillRect(-5, -2, 10, 4);
      lights.push({ x: proj.x, y: sy, radius: 22, color: '#ffe566', intensity: 0.4 });
    } else if (proj.kind === 'latte_splash') {
      ctx.fillStyle = '#d99b66';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff5e6';
      ctx.fillRect(-3, -3, 4, 3);
    } else if (proj.kind === 'ninja_kunai') {
      ctx.fillStyle = '#dce6f2';
      ctx.fillRect(-5, -1, 10, 2);
      ctx.fillStyle = '#ff4d6d';
      ctx.fillRect(-7, -2, 3, 4);
    } else if (proj.kind === 'cryo_shard') {
      ctx.fillStyle = '#9ef7ff';
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(-6, -5);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-6, 5);
      ctx.closePath();
      ctx.fill();
      lights.push({ x: proj.x, y: sy, radius: 28, color: '#4de8ff', intensity: 0.42 });
    } else if (proj.kind === 'drone_laser') {
      ctx.fillStyle = '#ff4d6d';
      ctx.fillRect(-7, -2, 14, 4);
      ctx.fillStyle = '#fff';
      ctx.fillRect(-4, -1, 8, 2);
      lights.push({ x: proj.x, y: sy, radius: 24, color: '#ff4d6d', intensity: 0.35 });
    }

    ctx.restore();
  }

  public drawParticles(
    ctx: CanvasRenderingContext2D,
    particles: Particle[],
    cameraX: number
  ): void {
    for (const p of particles) {
      const sx = Math.round(p.x - cameraX);
      const sy = Math.round(p.y - p.z);
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      if (p.glow) ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = p.color;
      ctx.fillRect(sx - p.size / 2, sy - p.size / 2, p.size, p.size);
      ctx.restore();
    }
  }

  public drawFloatingTexts(
    ctx: CanvasRenderingContext2D,
    texts: FloatingText[],
    cameraX: number
  ): void {
    for (const ft of texts) {
      const sx = Math.round(ft.x - cameraX);
      const sy = Math.round(ft.y - ft.z);
      ctx.save();
      ctx.globalAlpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.font = `bold ${Math.round(9 * (ft.scale ?? 1))}px monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#070911';
      ctx.fillText(ft.text, sx + 1, sy + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, sx, sy);
      ctx.restore();
    }
  }
}
