import {
  CHARGE_FRAMES,
  ENERGY_REGEN_PER_TICK,
  GRAVITY,
  HIT_DEPTH_TOLERANCE,
  HITSTOP,
  LANE_MAX_Y,
  LANE_MIN_Y,
  MAX_OVERDRIVE,
  SCREEN_W,
  SPECIAL_COSTS,
} from '../engine/constants';
import {
  DestructibleProp,
  EnemyEntity,
  GroundDecal,
  HeroEntity,
  HeroId,
  InputState,
  ParticleKind,
  Projectile,
} from '../engine/types';

export interface CombatCallbacks {
  spawnProjectile: (proj: Projectile) => void;
  spawnParticles: (
    x: number,
    y: number,
    z: number,
    color: string,
    count: number,
    speed?: number,
    glow?: boolean,
    kind?: ParticleKind
  ) => void;
  spawnShellCasing: (x: number, y: number, z: number, facing: 1 | -1) => void;
  spawnDecal: (kind: GroundDecal['kind'], x: number, y: number, radius?: number) => void;
  spawnText: (x: number, y: number, z: number, text: string, color: string, scale?: number) => void;
  damageEnemy: (
    enemy: EnemyEntity,
    hero: HeroEntity,
    damage: number,
    knockbackX: number,
    launchZ: number,
    breaksShield: boolean,
    freezeFrames?: number
  ) => void;
  damageProp: (prop: DestructibleProp, hero: HeroEntity, damage: number) => void;
  triggerGlobalHitStop: (frames: number, shake?: number) => void;
  playSound: (
    sfx:
      | 'hit'
      | 'heavy'
      | 'blaster'
      | 'rail'
      | 'warp'
      | 'riff'
      | 'keg'
      | 'suplex'
      | 'overdrive'
      | 'jump'
  ) => void;
}

let projUid = 1;
export function nextUid(prefix: string): string {
  return `${prefix}_${projUid++}`;
}

export function createHero(
  slot: 0 | 1,
  heroId: HeroId,
  isAI: boolean,
  startX: number,
  startY: number,
  evolutionTier: 1 | 2 | 3 | 4 | 5 = 1
): HeroEntity {
  const isOdin = heroId === 'odin';
  const baseHp = isOdin ? 115 : 130;
  const maxHp = baseHp + (evolutionTier - 1) * 20;
  return {
    id: `hero_${slot}_${heroId}`,
    slot,
    heroId,
    name: isOdin ? "ODIN'S MARKSMAN" : 'EL MONSTRO',
    subtitle: isOdin ? 'TACTICAL STRIKER' : 'VON HUGINSTEIN',
    isAI,
    evolutionTier,
    powerUpAnimFrames: evolutionTier > 1 ? 92 : 0,
    x: startX,
    y: startY,
    z: 0,
    prevX: startX,
    prevY: startY,
    prevZ: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    facing: 1,
    hp: maxHp,
    displayHp: maxHp,
    maxHp,
    lives: 3,
    overdrive: evolutionTier > 1 ? 60 : 40,
    score: 0,
    comboCount: 0,
    comboTimer: 0,
    action: 'idle',
    actionFrame: 0,
    actionDuration: 0,
    comboBuffered: false,
    chargeFrames: 0,
    chargeReady: false,
    hitIdsThisSwing: new Set(),
    invulnFrames: 45,
    flashFrames: 0,
    hudFlashFrames: 0,
    localHitStopFrames: 0,
    idleFrames: 0,
    spawnBadgeFrames: 180,
    specialCooldown: 0,
    defCooldown: 0,
    dashCooldown: 0,
    rollDir: 1,
    ravensTimer: 0,
    ravenAngle: 0,
    ravenZapCooldown: 0,
    lariatTimer: 0,
    grabbedEnemyId: null,
  };
}

/**
 * Altered Beast-style stage-by-stage character evolution!
 * Upgrades tier, boosts Max HP, refills health, and triggers the dramatic POWER UP! burst.
 */
export function applyEvolutionTier(hero: HeroEntity, tier: 1 | 2 | 3 | 4 | 5): void {
  hero.evolutionTier = tier;
  const baseHp = hero.heroId === 'odin' ? 115 : 130;
  hero.maxHp = baseHp + (tier - 1) * 20;
  hero.hp = hero.maxHp;
  hero.displayHp = hero.maxHp;
  hero.overdrive = Math.max(hero.overdrive, 60);
  hero.powerUpAnimFrames = tier > 1 ? 96 : 0;
  hero.invulnFrames = Math.max(hero.invulnFrames, 70);
}

/**
 * AI Co-op Partner controller:
 * Brawls hand-to-hand to build Special Energy, dashes/grapples, and spends SP on Norse specials!
 */
export function computeAIHeroInput(
  hero: HeroEntity,
  partner: HeroEntity | undefined,
  enemies: EnemyEntity[],
  tick: number
): InputState {
  const out: InputState = {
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

  const living = enemies.filter((e) => e.state !== 'dead');
  if (living.length === 0) {
    if (partner) {
      const targetX = partner.x - 56;
      const targetY = Math.max(
        LANE_MIN_Y + 12,
        Math.min(LANE_MAX_Y - 12, partner.y + (hero.slot === 1 ? 26 : -26))
      );
      const dx = targetX - hero.x;
      const dy = targetY - hero.y;
      if (Math.abs(dx) > 16) out.moveX = Math.sign(dx);
      if (Math.abs(dy) > 10) out.moveY = Math.sign(dy);
    }
    return out;
  }

  let target = living[0];
  let bestDist = Infinity;
  for (const e of living) {
    const d = Math.hypot(e.x - hero.x, (e.y - hero.y) * 1.5);
    if (d < bestDist) {
      bestDist = d;
      target = e;
    }
  }

  const isOdin = hero.heroId === 'odin';
  // Both heroes now brawl hand-to-hand at close/mid range!
  const preferredDist = isOdin ? 52 : 46;
  const dx = target.x - hero.x;
  const dy = target.y - hero.y;

  if (Math.abs(dy) > 14) out.moveY = Math.sign(dy);
  if (Math.abs(dx) > preferredDist + 16) {
    out.moveX = Math.sign(dx);
  }

  const inLane = Math.abs(dy) < 22;
  const inMeleeRange = Math.abs(dx) < 68;
  const inSpecialRange = Math.abs(dx) < 210;

  if (hero.overdrive >= SPECIAL_COSTS.OVERDRIVE && (living.length >= 2 || target.isBoss)) {
    out.overdrivePressed = true;
    return out;
  }

  const closeCount = living.filter((e) => Math.hypot(e.x - hero.x, e.y - hero.y) < 70).length;
  if (
    closeCount >= 2 &&
    hero.defCooldown === 0 &&
    hero.overdrive >= SPECIAL_COSTS.DEF &&
    tick % 24 === 0
  ) {
    out.defSpecialPressed = true;
    return out;
  }

  if (inLane) {
    if (Math.sign(dx) !== 0 && Math.sign(dx) !== hero.facing) {
      out.moveX = Math.sign(dx);
    }
    if (
      inSpecialRange &&
      hero.specialCooldown === 0 &&
      hero.overdrive >= SPECIAL_COSTS.FWD &&
      (target.shieldHp > 0 || tick % 110 === 0)
    ) {
      out.fwdSpecialPressed = true;
    } else if (inMeleeRange) {
      if (hero.dashCooldown === 0 && !isOdin && Math.abs(dx) < 52 && tick % 120 === 0) {
        out.dashPressed = true;
      } else if (tick % 13 === 0) {
        out.attackPressed = true;
        out.attack = true;
      }
    }
  }

  return out;
}

export function updateHero(
  hero: HeroEntity,
  input: InputState,
  enemies: EnemyEntity[],
  props: DestructibleProp[],
  cameraX: number,
  cameraMinX: number,
  cameraMaxX: number,
  cb: CombatCallbacks
): void {
  hero.prevX = hero.x;
  hero.prevY = hero.y;
  hero.prevZ = hero.z;

  if (hero.displayHp > hero.hp) {
    hero.displayHp = Math.max(hero.hp, hero.displayHp - Math.max(0.35, (hero.displayHp - hero.hp) * 0.08));
  } else {
    hero.displayHp = hero.hp;
  }

  if (hero.hudFlashFrames > 0) hero.hudFlashFrames--;
  if (hero.spawnBadgeFrames > 0) hero.spawnBadgeFrames--;
  if (hero.powerUpAnimFrames > 0) hero.powerUpAnimFrames--;
  if (hero.action === 'ko') return;

  if (hero.localHitStopFrames > 0) {
    hero.localHitStopFrames--;
    return;
  }

  if (hero.invulnFrames > 0) hero.invulnFrames--;
  if (hero.flashFrames > 0) hero.flashFrames--;
  if (hero.specialCooldown > 0) hero.specialCooldown--;
  if (hero.defCooldown > 0) hero.defCooldown--;
  if (hero.dashCooldown > 0) hero.dashCooldown--;
  if (hero.comboTimer > 0) {
    hero.comboTimer--;
    if (hero.comboTimer === 0) hero.comboCount = 0;
  }

  // Passive Streets of Rage 3-style Special Energy trickle recharge (boosted +15% per Altered Beast tier!)
  if (hero.lariatTimer === 0 && hero.ravensTimer === 0 && hero.overdrive < MAX_OVERDRIVE) {
    const tierRegenMult = 1 + (hero.evolutionTier - 1) * 0.15;
    hero.overdrive = Math.min(MAX_OVERDRIVE, hero.overdrive + ENERGY_REGEN_PER_TICK * tierRegenMult);
  }

  // Odin Overdrive: Huginn & Muninn ravens
  if (hero.ravensTimer > 0) {
    hero.ravensTimer--;
    hero.ravenAngle += 0.11;
    if (hero.ravenZapCooldown > 0) {
      hero.ravenZapCooldown--;
    } else {
      const target = enemies
        .filter((e) => e.state !== 'dead' && Math.hypot(e.x - hero.x, e.y - hero.y) < 250)
        .sort((a, b) => Math.hypot(a.x - hero.x, a.y - hero.y) - Math.hypot(b.x - hero.x, b.y - hero.y))[0];
      if (target) {
        const ang = Math.atan2(target.y - hero.y, target.x - hero.x);
        const rx = hero.x + Math.cos(hero.ravenAngle) * 44;
        const ry = hero.y;
        cb.spawnProjectile({
          id: nextUid('raven'),
          kind: 'raven_zap',
          owner: 'player',
          ownerId: hero.id,
          x: rx,
          y: ry,
          z: hero.z + 52,
          prevX: rx,
          prevY: ry,
          prevZ: hero.z + 52,
          vx: Math.cos(ang) * 9.8,
          vy: Math.sin(ang) * 4.4,
          vz: 0,
          radius: 13,
          damage: 10,
          piercing: false,
          breaksShield: false,
          knockdown: false,
          life: 36,
          maxLife: 36,
          hitIds: new Set(),
        });
        cb.playSound('blaster');
        hero.ravenZapCooldown = 20;
      }
    }
  }

  // El Monstro Overdrive: Jörmungandr Lightning Lariat
  if (hero.lariatTimer > 0) {
    hero.lariatTimer--;
    hero.chargeFrames = 0;
    hero.chargeReady = false;
    hero.vx = input.moveX * 4.1;
    hero.vy = input.moveY * 2.5;
    hero.x += hero.vx;
    hero.y += hero.vy;

    if (hero.lariatTimer % 7 === 0) {
      for (const enemy of enemies) {
        if (enemy.state === 'dead') continue;
        if (Math.abs(enemy.x - hero.x) < 68 && Math.abs(enemy.y - hero.y) < 34) {
          cb.damageEnemy(
            enemy,
            hero,
            11,
            Math.sign(enemy.x - hero.x || hero.facing) * 4.2,
            hero.lariatTimer < 16 ? 7.4 : 2.6,
            true
          );
        }
      }
      for (const prop of props) {
        if (!prop.destroyed && Math.abs(prop.x - hero.x) < 68 && Math.abs(prop.y - hero.y) < 34) {
          cb.damageProp(prop, hero, 22);
        }
      }
      cb.spawnParticles(hero.x, hero.y, 40, '#5ce1e6', 5, 4.2, true, 'lightning');
    }

    if (hero.lariatTimer === 0) {
      hero.action = 'idle';
      hero.actionFrame = 0;
    }
    clampHeroBounds(hero, cameraMinX, cameraMaxX);
    return;
  }

  const isOdin = hero.heroId === 'odin';

  // Full-Energy Overdrive (100 SP!)
  if (
    input.overdrivePressed &&
    hero.action !== 'hurt' &&
    hero.action !== 'knockdown' &&
    hero.action !== 'suplex_leap'
  ) {
    if (hero.overdrive >= SPECIAL_COSTS.OVERDRIVE) {
      hero.overdrive = 0;
      hero.chargeFrames = 0;
      hero.chargeReady = false;
      hero.invulnFrames = 65;
      cb.playSound('overdrive');
      cb.triggerGlobalHitStop(6, 6);
      if (isOdin) {
        hero.ravensTimer = 540;
        cb.spawnText(hero.x, hero.y, 92, 'HUGINN & MUNINN!', '#ffe066', 1.2);
        cb.spawnParticles(hero.x, hero.y, 52, '#f5c242', 20, 4.4, true, 'spark');
        cb.spawnParticles(hero.x, hero.y, 52, '#ffe066', 2, 0.1, true, 'rune_ring');
      } else {
        hero.lariatTimer = 210;
        hero.action = 'overdrive';
        hero.invulnFrames = 210;
        cb.spawnText(hero.x, hero.y, 92, 'JORMUNGANDR LARIAT!', '#6cf0ff', 1.2);
        cb.spawnParticles(hero.x, hero.y, 48, '#5ce1e6', 24, 5.0, true, 'lightning');
        return;
      }
    } else {
      cb.spawnText(hero.x, hero.y, 88, 'NEED 100 SP!', '#8ea2c7', 0.88);
    }
  }

  // Hurt / Knockdown / Getup / Roll
  if (hero.action === 'hurt') {
    hero.chargeFrames = 0;
    hero.chargeReady = false;
    hero.actionFrame++;
    hero.x += hero.vx;
    hero.vx *= 0.82;
    if (hero.actionFrame >= hero.actionDuration) {
      hero.action = 'idle';
      hero.actionFrame = 0;
    }
    applyVerticalPhysics(hero);
    clampHeroBounds(hero, cameraMinX, cameraMaxX);
    return;
  }

  if (hero.action === 'knockdown') {
    hero.chargeFrames = 0;
    hero.chargeReady = false;
    hero.actionFrame++;
    hero.x += hero.vx;
    hero.vx *= 0.88;
    applyVerticalPhysics(hero);
    if (hero.z === 0 && hero.actionFrame > 32) {
      hero.action = 'getup';
      hero.actionFrame = 0;
      hero.actionDuration = 14;
      hero.invulnFrames = 45;
    }
    clampHeroBounds(hero, cameraMinX, cameraMaxX);
    return;
  }

  if (hero.action === 'getup') {
    hero.actionFrame++;
    if (hero.actionFrame >= hero.actionDuration) {
      hero.action = 'idle';
      hero.actionFrame = 0;
    }
    clampHeroBounds(hero, cameraMinX, cameraMaxX);
    return;
  }

  if (hero.action === 'evade_roll') {
    hero.actionFrame++;
    hero.y += hero.rollDir * 4.4;
    hero.x += hero.facing * 1.4;
    if (hero.actionFrame % 4 === 0) {
      cb.spawnParticles(hero.x, hero.y, 4, '#9fb0c9', 3, 1.8, false, 'dust');
    }
    if (hero.actionFrame >= hero.actionDuration) {
      hero.action = 'idle';
      hero.actionFrame = 0;
    }
    clampHeroBounds(hero, cameraMinX, cameraMaxX);
    return;
  }

  // El Monstro's Midgard Suplex
  if (hero.action === 'suplex_leap') {
    hero.actionFrame++;
    const grabbed = enemies.find((e) => e.id === hero.grabbedEnemyId);
    hero.vz -= GRAVITY * 1.18;
    hero.z += hero.vz;
    hero.x += hero.facing * 2.8;
    if (grabbed) {
      grabbed.x = hero.x + hero.facing * 10;
      grabbed.y = hero.y;
      grabbed.z = hero.z + 16;
    }
    if (hero.z <= 0) {
      hero.z = 0;
      hero.vz = 0;
      hero.action = 'suplex_slam';
      hero.actionFrame = 0;
      hero.actionDuration = 18;
      cb.playSound('suplex');
      cb.triggerGlobalHitStop(HITSTOP.SUPLEX, 9);
      cb.spawnDecal('crater', hero.x, hero.y, 46);
      cb.spawnText(hero.x, hero.y, 92, 'MIDGARD SUPLEX!', '#ffe066', 1.25);
      cb.spawnParticles(hero.x, hero.y, 8, '#f5c242', 22, 5.4, true, 'spark');
      cb.spawnParticles(hero.x, hero.y, 8, '#5ce1e6', 14, 4.6, true, 'lightning');

      if (grabbed && grabbed.state !== 'dead') {
        grabbed.state = 'hurt';
        cb.damageEnemy(grabbed, hero, 38, hero.facing * 5.2, 7.6, true);
      }
      for (const e of enemies) {
        if (e.state === 'dead' || e.id === hero.grabbedEnemyId) continue;
        if (Math.abs(e.x - hero.x) < 104 && Math.abs(e.y - hero.y) < 46) {
          cb.damageEnemy(e, hero, 20, Math.sign(e.x - hero.x || 1) * 4.4, 6.8, true);
        }
      }
      hero.grabbedEnemyId = null;
    }
    clampHeroBounds(hero, cameraMinX, cameraMaxX);
    return;
  }

  if (hero.action === 'suplex_slam') {
    hero.actionFrame++;
    if (hero.actionFrame >= hero.actionDuration) {
      hero.action = 'idle';
      hero.actionFrame = 0;
    }
    clampHeroBounds(hero, cameraMinX, cameraMaxX);
    return;
  }

  // === HOLD-TO-CHARGE SIGNATURE WEAPON SKILL EXECUTION ===
  if (hero.action === 'charge_attack') {
    hero.actionFrame++;
    if (isOdin) {
      // ODIN'S MARKSMAN: Twin-Blaster Burst (3 rapid plasma shots + brass shell casings!)
      if (hero.actionFrame === 3 || hero.actionFrame === 8 || hero.actionFrame === 13) {
        const isLast = hero.actionFrame === 13;
        const sx = hero.x + hero.facing * 36;
        const shotZ = hero.actionFrame === 8 ? 56 : 48;
        cb.spawnProjectile({
          id: nextUid('burst'),
          kind: 'blaster_bolt',
          owner: 'player',
          ownerId: hero.id,
          x: sx,
          y: hero.y,
          z: shotZ,
          prevX: sx,
          prevY: hero.y,
          prevZ: shotZ,
          vx: hero.facing * (isLast ? 13.4 : 11.8),
          vy: 0,
          vz: 0,
          radius: isLast ? 16 : 13,
          damage: isLast ? 18 : 12,
          piercing: false,
          breaksShield: isLast,
          knockdown: isLast,
          life: 36,
          maxLife: 36,
          hitIds: new Set(),
        });
        cb.spawnShellCasing(hero.x + hero.facing * 16, hero.y, 56, hero.facing);
        cb.playSound('blaster');
      }
    } else {
      // EL MONSTRO: Charged Thunder-Axe Cleave (wide lightning War-Axe Guitar smash!)
      if (hero.actionFrame === 6) {
        cb.playSound('heavy');
        cb.spawnParticles(hero.x + hero.facing * 44, hero.y, 44, '#5ce1e6', 14, 4.8, true, 'lightning');
        cb.spawnParticles(hero.x + hero.facing * 44, hero.y, 44, '#ffe066', 10, 4.2, true, 'spark');
        performMeleeHitbox(hero, enemies, props, 86, 32, 6.4, 7.2, true, cb);
      }
    }

    if (hero.actionFrame >= hero.actionDuration) {
      hero.action = hero.z > 0 ? 'jump' : 'idle';
      hero.actionFrame = 0;
    }
    applyVerticalPhysics(hero);
    clampHeroBounds(hero, cameraMinX, cameraMaxX);
    return;
  }

  // Forward Special, Defensive Special, Dash
  if (hero.action === 'fwd_special' || hero.action === 'def_special' || hero.action === 'dash') {
    hero.actionFrame++;

    if (hero.action === 'dash') {
      hero.x += hero.vx;
      if (isOdin) {
        // Sleipnir Slide: low sweeping hand-to-hand slide kick covering heavy horizontal ground!
        performMeleeHitbox(hero, enemies, props, 48, 16, 4.8, 5.4, false, cb);
        if (hero.actionFrame % 4 === 0) {
          cb.spawnParticles(hero.x - hero.facing * 10, hero.y, 4, '#5ce1e6', 3, 2.2, true, 'spark');
        }
      } else {
        // El Monstro dash -> Midgard Suplex grab on contact, or shoulder ram!
        const grabbable = enemies.find(
          (e) =>
            e.state !== 'dead' &&
            e.state !== 'knockdown' &&
            !e.isBoss &&
            Math.abs(e.x - (hero.x + hero.facing * 24)) < 36 &&
            Math.abs(e.y - hero.y) < HIT_DEPTH_TOLERANCE
        );
        if (grabbable) {
          hero.grabbedEnemyId = grabbable.id;
          grabbable.state = 'grabbed';
          hero.action = 'suplex_leap';
          hero.actionFrame = 0;
          hero.vz = 14.5;
          hero.invulnFrames = 52;
          cb.playSound('jump');
          return;
        }
        performMeleeHitbox(hero, enemies, props, 44, 19, 5.8, 5.4, true, cb);
      }
      hero.vx *= 0.93;
    }

    if (hero.actionFrame >= hero.actionDuration) {
      hero.action = hero.z > 0 ? 'jump' : 'idle';
      hero.actionFrame = 0;
    }
    applyVerticalPhysics(hero);
    clampHeroBounds(hero, cameraMinX, cameraMaxX);
    return;
  }

  // === CORE HAND-TO-HAND 4-HIT COMBO CHAIN + JUMP KICK/KNEE (BOTH HEROES!) ===
  if (
    hero.action === 'attack1' ||
    hero.action === 'attack2' ||
    hero.action === 'attack3' ||
    hero.action === 'attack4' ||
    hero.action === 'air_attack'
  ) {
    hero.actionFrame++;
    // Allow holding Attack through an attack to smoothly start building charge!
    if (input.attack) {
      hero.chargeFrames = Math.min(CHARGE_FRAMES + 4, hero.chargeFrames + 1);
      if (hero.chargeFrames >= CHARGE_FRAMES) hero.chargeReady = true;
    } else {
      hero.chargeFrames = 0;
      hero.chargeReady = false;
    }

    if (input.attackPressed && hero.action !== 'attack4' && hero.action !== 'air_attack') {
      hero.comboBuffered = true;
    }

    if (hero.action === 'air_attack') {
      hero.x += hero.vx;
      hero.y += hero.vy;
      // Odin: crisp Flying Side-Kick | El Monstro: Heavy Flying Knee / Elbow Drop!
      performMeleeHitbox(
        hero,
        enemies,
        props,
        isOdin ? 52 : 46,
        isOdin ? 15 : 18,
        4.4,
        4.6,
        false,
        cb
      );
    } else if (hero.actionFrame === 4) {
      if (isOdin) {
        // ODIN'S MARKSMAN Hand-to-Hand: Jab -> Cross -> Snap Front Kick -> Spinning Roundhouse!
        const reach =
          hero.action === 'attack4'
            ? 62
            : hero.action === 'attack3'
              ? 56
              : 46;
        const dmg =
          hero.action === 'attack1'
            ? 11
            : hero.action === 'attack2'
              ? 13
              : hero.action === 'attack3'
                ? 16
                : 23;
        const kb =
          hero.action === 'attack4'
            ? 5.8
            : hero.action === 'attack3'
              ? 3.4
              : 1.9;
        const launch = hero.action === 'attack4' ? 6.0 : 0;
        performMeleeHitbox(hero, enemies, props, reach, dmg, kb, launch, hero.action === 'attack4', cb);
      } else {
        // EL MONSTRO Hand-to-Hand: Heavy Jab -> Body Hook -> Boot Kick -> Overhead Hammerfist!
        const reach = hero.action === 'attack3' || hero.action === 'attack4' ? 58 : 48;
        const dmg =
          hero.action === 'attack1'
            ? 13
            : hero.action === 'attack2'
              ? 15
              : hero.action === 'attack3'
                ? 19
                : 27;
        const kb = hero.action === 'attack4' ? 6.0 : hero.action === 'attack3' ? 3.8 : 2.1;
        const launch = hero.action === 'attack4' ? 7.0 : 0;
        performMeleeHitbox(hero, enemies, props, reach, dmg, kb, launch, hero.action === 'attack4', cb);
      }
    }

    if (hero.actionFrame >= hero.actionDuration) {
      if (hero.comboBuffered && hero.z === 0) {
        const nextMap: Record<string, 'attack1' | 'attack2' | 'attack3' | 'attack4'> = {
          attack1: 'attack2',
          attack2: 'attack3',
          attack3: 'attack4',
        };
        const nextAction = nextMap[hero.action];
        if (nextAction) {
          startAttack(hero, nextAction);
          applyVerticalPhysics(hero);
          clampHeroBounds(hero, cameraMinX, cameraMaxX);
          return;
        }
      }
      hero.action = hero.z > 0 ? 'jump' : 'idle';
      hero.actionFrame = 0;
    }

    applyVerticalPhysics(hero);
    clampHeroBounds(hero, cameraMinX, cameraMaxX);
    return;
  }

  // --- FREE STATE (idle / walk / jump) ---

  // Hold-to-Charge Weapon Skill logic!
  if (input.attack && hero.z === 0) {
    const wasReady = hero.chargeReady;
    hero.chargeFrames = Math.min(CHARGE_FRAMES + 4, hero.chargeFrames + 1);
    if (hero.chargeFrames >= CHARGE_FRAMES) {
      hero.chargeReady = true;
      if (!wasReady) {
        cb.playSound('warp');
        cb.spawnParticles(
          hero.x,
          hero.y,
          48,
          isOdin ? '#ffe066' : '#5ce1e6',
          10,
          3.4,
          true,
          'rune_ring'
        );
      }
    }
  } else if (hero.chargeReady && !input.attack && hero.z === 0) {
    // RELEASED FULL CHARGE -> Unleash Signature Weapon Skill (FREE)!
    hero.chargeFrames = 0;
    hero.chargeReady = false;
    hero.action = 'charge_attack';
    hero.actionFrame = 0;
    hero.actionDuration = isOdin ? 22 : 20;
    hero.hitIdsThisSwing.clear();
    hero.vx = hero.facing * (isOdin ? -0.6 : 2.8);
    hero.vy = 0;
    hero.idleFrames = 0;
    cb.spawnText(
      hero.x,
      hero.y,
      92,
      isOdin ? 'TWIN-BLASTER BURST!' : 'THUNDER-AXE CLEAVE!',
      isOdin ? '#ffe066' : '#6cf0ff',
      1.1
    );
    return;
  } else if (!input.attack) {
    hero.chargeFrames = 0;
    hero.chargeReady = false;
  }

  const speedX = isOdin ? 3.85 : 3.45;
  const speedY = isOdin ? 2.45 : 2.25;
  // Slight movement dampening while actively charging a heavy weapon
  const chargeSlow = hero.chargeFrames > 10 ? 0.72 : 1.0;

  if (Math.abs(input.moveX) > 0.1 || Math.abs(input.moveY) > 0.1) {
    hero.vx = input.moveX * speedX * chargeSlow;
    hero.vy = input.moveY * speedY * chargeSlow;
    if (Math.abs(input.moveX) > 0.15) hero.facing = input.moveX > 0 ? 1 : -1;
    hero.idleFrames = 0;
    if (hero.z === 0) hero.action = 'walk';
  } else {
    hero.vx *= 0.65;
    hero.vy *= 0.65;
    if (hero.z === 0) {
      hero.action = 'idle';
      hero.idleFrames++;
    }
  }

  // SoR3 Vertical Lane Evade Roll
  const wantsRollDir: -1 | 0 | 1 =
    input.doubleTapVert !== 0
      ? input.doubleTapVert
      : input.dashPressed && Math.abs(input.moveY) > 0.55 && Math.abs(input.moveX) < 0.4
        ? (Math.sign(input.moveY) as -1 | 1)
        : 0;
  if (wantsRollDir !== 0 && hero.dashCooldown === 0 && hero.z === 0) {
    hero.action = 'evade_roll';
    hero.actionFrame = 0;
    hero.actionDuration = 16;
    hero.dashCooldown = 28;
    hero.invulnFrames = 16;
    hero.rollDir = wantsRollDir;
    hero.chargeFrames = 0;
    hero.chargeReady = false;
    hero.idleFrames = 0;
    cb.spawnParticles(hero.x, hero.y, 4, '#9fb0c9', 8, 2.4, false, 'dust');
    return;
  }

  // Forward Special (L / C — costs 30 Special Energy!)
  if (input.fwdSpecialPressed && hero.specialCooldown === 0 && hero.z === 0) {
    if (hero.overdrive < SPECIAL_COSTS.FWD) {
      cb.spawnText(hero.x, hero.y, 88, `NEED ${SPECIAL_COSTS.FWD} SP!`, '#8ea2c7', 0.88);
    } else {
      hero.overdrive = Math.max(0, hero.overdrive - SPECIAL_COSTS.FWD);
      hero.chargeFrames = 0;
      hero.chargeReady = false;
      hero.action = 'fwd_special';
      hero.actionFrame = 0;
      hero.actionDuration = 22;
      hero.specialCooldown = 28;
      hero.vx = 0;
      hero.vy = 0;
      hero.idleFrames = 0;

      if (isOdin) {
        cb.playSound('rail');
        cb.triggerGlobalHitStop(3, 5);
        cb.spawnText(hero.x, hero.y, 92, "GUNGNIR'S RAIL-SHOT!", '#ffe066', 1.08);
        const sx = hero.x + hero.facing * 42;
        cb.spawnParticles(sx, hero.y, 52, '#ffe066', 2, 0.1, true, 'rune_ring');
        cb.spawnShellCasing(hero.x + hero.facing * 18, hero.y, 56, hero.facing);
        cb.spawnProjectile({
          id: nextUid('gungnir'),
          kind: 'gungnir_rail',
          owner: 'player',
          ownerId: hero.id,
          x: sx,
          y: hero.y,
          z: 52,
          prevX: sx,
          prevY: hero.y,
          prevZ: 52,
          vx: hero.facing * 16.5,
          vy: 0,
          vz: 0,
          radius: 22,
          damage: 28,
          piercing: true,
          breaksShield: true,
          knockdown: true,
          life: 44,
          maxLife: 44,
          hitIds: new Set(),
        });
      } else {
        cb.playSound('keg');
        cb.spawnText(hero.x, hero.y, 92, "MJOLNIR'S KEG!", '#6cf0ff', 1.08);
        const sx = hero.x + hero.facing * 32;
        cb.spawnProjectile({
          id: nextUid('keg'),
          kind: 'mjolnir_keg',
          owner: 'player',
          ownerId: hero.id,
          x: sx,
          y: hero.y,
          z: 44,
          prevX: sx,
          prevY: hero.y,
          prevZ: 44,
          vx: hero.facing * 9.0,
          vy: 0,
          vz: 0,
          radius: 22,
          damage: 20,
          piercing: true,
          breaksShield: true,
          knockdown: false,
          life: 72,
          maxLife: 72,
          hitIds: new Set(),
          returning: false,
          spinAngle: 0,
        });
      }
      return;
    }
  }

  // Defensive Special (U / V — costs 35 SP, OR emergency 12 HP SoR-style breakout if low SP!)
  if (input.defSpecialPressed && hero.defCooldown === 0) {
    const hasSp = hero.overdrive >= SPECIAL_COSTS.DEF;
    const canEmergency = !hasSp && hero.hp > SPECIAL_COSTS.DEF_EMERGENCY_HP + 2;

    if (!hasSp && !canEmergency) {
      cb.spawnText(hero.x, hero.y, 88, 'LOW SP & HP!', '#ff7a90', 0.88);
    } else {
      if (hasSp) {
        hero.overdrive = Math.max(0, hero.overdrive - SPECIAL_COSTS.DEF);
      } else {
        hero.hp = Math.max(1, hero.hp - SPECIAL_COSTS.DEF_EMERGENCY_HP);
        hero.hudFlashFrames = 10;
      }

      hero.chargeFrames = 0;
      hero.chargeReady = false;
      hero.action = 'def_special';
      hero.actionFrame = 0;
      hero.actionDuration = 24;
      hero.defCooldown = 36;
      hero.invulnFrames = 26;
      hero.vx = 0;
      hero.vy = 0;
      hero.idleFrames = 0;

      if (isOdin) {
        const oldX = hero.x;
        const oldY = hero.y;
        cb.playSound('warp');
        cb.spawnText(oldX, oldY, 92, 'BIFROST WARP!', '#ff77dd', 1.05);
        cb.spawnParticles(oldX, oldY, 44, '#ff4d6d', 10, 3.6, true, 'prism');
        cb.spawnParticles(oldX, oldY, 44, '#5ce1e6', 10, 3.6, true, 'prism');

        cb.spawnProjectile({
          id: nextUid('decoy'),
          kind: 'bifrost_decoy',
          owner: 'player',
          ownerId: hero.id,
          x: oldX,
          y: oldY,
          z: 0,
          prevX: oldX,
          prevY: oldY,
          prevZ: 0,
          vx: 0,
          vy: 0,
          vz: 0,
          radius: 62,
          damage: 26,
          piercing: true,
          breaksShield: true,
          knockdown: true,
          life: 24,
          maxLife: 24,
          hitIds: new Set(),
        });

        const shift = hero.facing * 130;
        hero.x = Math.max(cameraX + 32, Math.min(cameraX + SCREEN_W - 32, hero.x + shift));
        hero.prevX = hero.x;
        hero.facing = (hero.facing * -1) as 1 | -1;
        cb.spawnParticles(hero.x, hero.y, 44, '#ffe066', 12, 3.8, true, 'prism');
      } else {
        cb.playSound('riff');
        cb.triggerGlobalHitStop(4, 5);
        cb.spawnDecal('frost_patch', hero.x, hero.y, 72);
        cb.spawnText(hero.x, hero.y, 92, 'FIMBULWINTER RIFF!', '#9ff7ff', 1.15);
        cb.spawnParticles(hero.x, hero.y, 28, '#9ff7ff', 22, 5.2, true, 'frost');
        for (const e of enemies) {
          if (e.state === 'dead') continue;
          if (Math.abs(e.x - hero.x) < 120 && Math.abs(e.y - hero.y) < 54) {
            cb.damageEnemy(e, hero, 16, Math.sign(e.x - hero.x || 1) * 3.0, 0, true, 145);
          }
        }
        for (const prop of props) {
          if (!prop.destroyed && Math.abs(prop.x - hero.x) < 115 && Math.abs(prop.y - hero.y) < 50) {
            cb.damageProp(prop, hero, 28);
          }
        }
      }
      return;
    }
  }

  // Forward Dash / Grapple (I / Shift / Double-Tap Left/Right)
  if ((input.dashPressed || input.doubleTapDir !== 0) && hero.dashCooldown === 0 && hero.z === 0) {
    if (input.doubleTapDir !== 0) hero.facing = input.doubleTapDir;
    hero.chargeFrames = 0;
    hero.chargeReady = false;
    hero.action = 'dash';
    hero.actionFrame = 0;
    hero.actionDuration = isOdin ? 20 : 18;
    hero.dashCooldown = 34;
    hero.invulnFrames = 14;
    hero.hitIdsThisSwing.clear();
    hero.vx = hero.facing * (isOdin ? 8.6 : 7.4);
    hero.vy = 0;
    hero.idleFrames = 0;
    if (isOdin) cb.spawnText(hero.x, hero.y, 82, 'SLEIPNIR SLIDE!', '#5ce1e6', 0.95);
    cb.spawnParticles(hero.x, hero.y, 6, '#b8e8ff', 9, 2.8, false, 'dust');
    return;
  }

  // Jump (K / X / A)
  if (input.jumpPressed && hero.z === 0) {
    hero.vz = 10.2;
    hero.action = 'jump';
    hero.actionFrame = 0;
    hero.idleFrames = 0;
    cb.playSound('jump');
  }

  // Core Hand-to-Hand Attack (J / Z)
  if (input.attackPressed) {
    if (hero.z > 0) {
      hero.action = 'air_attack';
      hero.actionFrame = 0;
      hero.actionDuration = 16;
      hero.hitIdsThisSwing.clear();
    } else {
      startAttack(hero, 'attack1');
    }
    hero.idleFrames = 0;
    return;
  }

  hero.x += hero.vx;
  hero.y += hero.vy;
  applyVerticalPhysics(hero);
  clampHeroBounds(hero, cameraMinX, cameraMaxX);
}

function startAttack(hero: HeroEntity, kind: 'attack1' | 'attack2' | 'attack3' | 'attack4'): void {
  hero.action = kind;
  hero.actionFrame = 0;
  hero.comboBuffered = false;
  hero.hitIdsThisSwing.clear();
  hero.vx = hero.facing * (kind === 'attack4' ? 2.6 : 0.9);
  hero.vy = 0;
  const durations: Record<typeof kind, number> = {
    attack1: 12,
    attack2: 12,
    attack3: 15,
    attack4: 20,
  };
  hero.actionDuration = durations[kind];
}

function performMeleeHitbox(
  hero: HeroEntity,
  enemies: EnemyEntity[],
  props: DestructibleProp[],
  reach: number,
  damage: number,
  knockbackX: number,
  launchZ: number,
  breaksShield: boolean,
  cb: CombatCallbacks
): void {
  const hitCenterX = hero.x + hero.facing * (reach * 0.56);
  const halfW = reach * 0.56;

  for (const enemy of enemies) {
    if (enemy.state === 'dead' || enemy.state === 'grabbed') continue;
    if (hero.hitIdsThisSwing.has(enemy.id)) continue;
    if (
      Math.abs(enemy.x - hitCenterX) <= halfW + (enemy.isBoss ? 24 : 14) &&
      Math.abs(enemy.y - hero.y) <= HIT_DEPTH_TOLERANCE
    ) {
      hero.hitIdsThisSwing.add(enemy.id);
      cb.damageEnemy(enemy, hero, damage, hero.facing * knockbackX, launchZ, breaksShield);
    }
  }

  for (const prop of props) {
    if (prop.destroyed || hero.hitIdsThisSwing.has(prop.id)) continue;
    if (
      Math.abs(prop.x - hitCenterX) <= halfW + 18 &&
      Math.abs(prop.y - hero.y) <= HIT_DEPTH_TOLERANCE + 6
    ) {
      hero.hitIdsThisSwing.add(prop.id);
      cb.damageProp(prop, hero, damage);
    }
  }
}

function applyVerticalPhysics(hero: HeroEntity): void {
  if (hero.z > 0 || hero.vz !== 0) {
    hero.vz -= GRAVITY;
    hero.z += hero.vz;
    if (hero.z <= 0) {
      hero.z = 0;
      hero.vz = 0;
      if (hero.action === 'jump' || hero.action === 'air_attack') {
        hero.action = 'idle';
        hero.actionFrame = 0;
      }
    }
  }
}

function clampHeroBounds(hero: HeroEntity, minX: number, maxX: number): void {
  hero.x = Math.max(minX, Math.min(maxX, hero.x));
  hero.y = Math.max(LANE_MIN_Y, Math.min(LANE_MAX_Y, hero.y));
}
