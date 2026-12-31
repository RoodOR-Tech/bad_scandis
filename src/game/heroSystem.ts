import {
  GRAVITY,
  HIT_DEPTH_TOLERANCE,
  HITSTOP,
  LANE_MAX_Y,
  LANE_MIN_Y,
  MAX_OVERDRIVE,
} from '../engine/constants';
import {
  DestructibleProp,
  EnemyEntity,
  HeroEntity,
  HeroId,
  InputState,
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
    glow?: boolean
  ) => void;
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
  triggerHitStop: (frames: number, shake?: number) => void;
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
  startY: number
): HeroEntity {
  const isOdin = heroId === 'odin';
  return {
    id: `hero_${slot}_${heroId}`,
    slot,
    heroId,
    name: isOdin ? "ODIN'S MARKSMAN" : 'ANT',
    subtitle: isOdin ? 'RANGED GUNSLINGER' : 'EL MONSTRO VON HUGINSTEIN',
    isAI,
    x: startX,
    y: startY,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    facing: 1,
    hp: isOdin ? 115 : 130,
    maxHp: isOdin ? 115 : 130,
    lives: 3,
    overdrive: 30, // Start with partial meter so players can build quickly
    score: 0,
    comboCount: 0,
    comboTimer: 0,
    action: 'idle',
    actionFrame: 0,
    actionDuration: 0,
    comboBuffered: false,
    hitIdsThisSwing: new Set(),
    invulnFrames: 40,
    flashFrames: 0,
    idleFrames: 0,
    specialCooldown: 0,
    defCooldown: 0,
    dashCooldown: 0,
    ravensTimer: 0,
    ravenAngle: 0,
    ravenZapCooldown: 0,
    lariatTimer: 0,
    grabbedEnemyId: null,
  };
}

/**
 * Generates tactical input for an AI co-op buddy so 1P players get
 * the full 2-buddy Bad Scandi's experience!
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
  };

  const living = enemies.filter((e) => e.state !== 'dead');
  if (living.length === 0) {
    // Follow partner smoothly
    if (partner) {
      const targetX = partner.x - 42;
      const targetY = Math.max(LANE_MIN_Y + 8, Math.min(LANE_MAX_Y - 8, partner.y + (hero.slot === 1 ? 18 : -18)));
      const dx = targetX - hero.x;
      const dy = targetY - hero.y;
      if (Math.abs(dx) > 12) out.moveX = Math.sign(dx);
      if (Math.abs(dy) > 8) out.moveY = Math.sign(dy);
    }
    return out;
  }

  // Pick nearest enemy
  let target = living[0];
  let bestDist = Infinity;
  for (const e of living) {
    const d = Math.hypot(e.x - hero.x, (e.y - hero.y) * 1.6);
    if (d < bestDist) {
      bestDist = d;
      target = e;
    }
  }

  const isOdin = hero.heroId === 'odin';
  const preferredDist = isOdin ? 105 : 34;
  const dx = target.x - hero.x;
  const dy = target.y - hero.y;

  // Align lane
  if (Math.abs(dy) > 10) {
    out.moveY = Math.sign(dy);
  }
  // Position horizontally
  if (Math.abs(dx) > preferredDist + 16) {
    out.moveX = Math.sign(dx);
  } else if (isOdin && Math.abs(dx) < 52) {
    out.moveX = -Math.sign(dx || 1);
  }

  const inLane = Math.abs(dy) < 16;
  const inRange = isOdin ? Math.abs(dx) < 170 : Math.abs(dx) < 46;

  // Pop Overdrive when full and multiple enemies or boss present
  if (hero.overdrive >= MAX_OVERDRIVE && (living.length >= 2 || target.isBoss)) {
    out.overdrivePressed = true;
    return out;
  }

  // Defensive special if crowded
  const closeCount = living.filter((e) => Math.hypot(e.x - hero.x, e.y - hero.y) < 48).length;
  if (closeCount >= 2 && hero.defCooldown === 0 && tick % 25 === 0) {
    out.defSpecialPressed = true;
    return out;
  }

  if (inLane && inRange) {
    // Face target
    if (Math.sign(dx) !== 0 && Math.sign(dx) !== hero.facing) {
      out.moveX = Math.sign(dx);
    }
    if (hero.specialCooldown === 0 && (target.shieldHp > 0 || tick % 95 === 0)) {
      out.fwdSpecialPressed = true;
    } else if (hero.dashCooldown === 0 && !isOdin && Math.abs(dx) < 38 && tick % 110 === 0) {
      out.dashPressed = true;
    } else if (tick % 14 === 0) {
      out.attackPressed = true;
      out.attack = true;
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
  if (hero.action === 'ko') return;

  if (hero.invulnFrames > 0) hero.invulnFrames--;
  if (hero.flashFrames > 0) hero.flashFrames--;
  if (hero.specialCooldown > 0) hero.specialCooldown--;
  if (hero.defCooldown > 0) hero.defCooldown--;
  if (hero.dashCooldown > 0) hero.dashCooldown--;
  if (hero.comboTimer > 0) {
    hero.comboTimer--;
    if (hero.comboTimer === 0) hero.comboCount = 0;
  }

  // Overdrive passive behaviors
  if (hero.ravensTimer > 0) {
    hero.ravensTimer--;
    hero.ravenAngle += 0.11;
    if (hero.ravenZapCooldown > 0) {
      hero.ravenZapCooldown--;
    } else {
      // Huginn & Muninn auto-zap nearest living enemy within 180px!
      const target = enemies
        .filter((e) => e.state !== 'dead' && Math.hypot(e.x - hero.x, e.y - hero.y) < 185)
        .sort((a, b) => Math.hypot(a.x - hero.x, a.y - hero.y) - Math.hypot(b.x - hero.x, b.y - hero.y))[0];
      if (target) {
        const ang = Math.atan2(target.y - hero.y, target.x - hero.x);
        cb.spawnProjectile({
          id: nextUid('raven'),
          kind: 'raven_zap',
          owner: 'player',
          ownerId: hero.id,
          x: hero.x + Math.cos(hero.ravenAngle) * 28,
          y: hero.y,
          z: hero.z + 26,
          vx: Math.cos(ang) * 7.5,
          vy: Math.sin(ang) * 3.5,
          vz: 0,
          radius: 10,
          damage: 9,
          piercing: false,
          breaksShield: false,
          knockdown: false,
          life: 32,
          maxLife: 32,
          hitIds: new Set(),
        });
        cb.playSound('blaster');
        hero.ravenZapCooldown = 22;
      }
    }
  }

  if (hero.lariatTimer > 0) {
    hero.lariatTimer--;
    // Ant moves freely while spinning in Jörmungandr Lariat!
    hero.vx = input.moveX * 3.1;
    hero.vy = input.moveY * 1.9;
    hero.x += hero.vx;
    hero.y += hero.vy;

    if (hero.lariatTimer % 7 === 0) {
      // Periodic AoE thunder hits!
      for (const enemy of enemies) {
        if (enemy.state === 'dead') continue;
        if (
          Math.abs(enemy.x - hero.x) < 48 &&
          Math.abs(enemy.y - hero.y) < 26
        ) {
          cb.damageEnemy(
            enemy,
            hero,
            10,
            Math.sign(enemy.x - hero.x || hero.facing) * 3.2,
            hero.lariatTimer < 16 ? 5.8 : 2.2,
            true
          );
        }
      }
      for (const prop of props) {
        if (!prop.destroyed && Math.abs(prop.x - hero.x) < 48 && Math.abs(prop.y - hero.y) < 26) {
          cb.damageProp(prop, hero, 20);
        }
      }
      cb.spawnParticles(hero.x, hero.y, 18, '#5ce1e6', 4, 3.2, true);
    }

    if (hero.lariatTimer === 0) {
      hero.action = 'idle';
      hero.actionFrame = 0;
    }
    clampHeroBounds(hero, cameraMinX, cameraMaxX);
    return;
  }

  const isOdin = hero.heroId === 'odin';

  // Trigger Overdrive anytime when not knocked down/hurt and meter is full!
  if (
    input.overdrivePressed &&
    hero.overdrive >= MAX_OVERDRIVE &&
    hero.action !== 'hurt' &&
    hero.action !== 'knockdown' &&
    hero.action !== 'suplex_leap'
  ) {
    hero.overdrive = 0;
    hero.invulnFrames = 60;
    cb.playSound('overdrive');
    cb.triggerHitStop(6, 5);
    if (isOdin) {
      hero.ravensTimer = 540; // 9 seconds
      cb.spawnText(hero.x, hero.y, 46, 'HUGINN & MUNINN!', '#ffe066', 1.2);
      cb.spawnParticles(hero.x, hero.y, 26, '#f5c242', 18, 3.5, true);
    } else {
      hero.lariatTimer = 210; // 3.5 seconds whirlwind
      hero.action = 'overdrive';
      hero.invulnFrames = 210;
      cb.spawnText(hero.x, hero.y, 46, 'JORMUNGANDR LARIAT!', '#6cf0ff', 1.2);
      cb.spawnParticles(hero.x, hero.y, 22, '#5ce1e6', 22, 4.2, true);
      return;
    }
  }

  // Handle locked animation states
  if (hero.action === 'hurt') {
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

  // Ant's Midgard Suplex leap -> seismic slam!
  if (hero.action === 'suplex_leap') {
    hero.actionFrame++;
    const grabbed = enemies.find((e) => e.id === hero.grabbedEnemyId);
    hero.vz -= GRAVITY * 1.15;
    hero.z += hero.vz;
    hero.x += hero.facing * 2.2;
    if (grabbed) {
      grabbed.x = hero.x + hero.facing * 6;
      grabbed.y = hero.y;
      grabbed.z = hero.z + 10;
    }
    if (hero.z <= 0) {
      hero.z = 0;
      hero.vz = 0;
      hero.action = 'suplex_slam';
      hero.actionFrame = 0;
      hero.actionDuration = 18;
      cb.playSound('suplex');
      cb.triggerHitStop(HITSTOP.SUPLEX, 8);
      cb.spawnText(hero.x, hero.y, 44, 'MIDGARD SUPLEX!', '#ffe066', 1.25);
      cb.spawnParticles(hero.x, hero.y, 4, '#f5c242', 20, 4.5, true);
      cb.spawnParticles(hero.x, hero.y, 4, '#5ce1e6', 12, 3.8, true);

      if (grabbed && grabbed.state !== 'dead') {
        grabbed.state = 'hurt';
        cb.damageEnemy(grabbed, hero, 36, hero.facing * 4.2, 6.2, true);
      }
      // Seismic AoE shockwave pops up surrounding enemies!
      for (const e of enemies) {
        if (e.state === 'dead' || e.id === hero.grabbedEnemyId) continue;
        if (Math.abs(e.x - hero.x) < 74 && Math.abs(e.y - hero.y) < 34) {
          cb.damageEnemy(e, hero, 18, Math.sign(e.x - hero.x || 1) * 3.5, 5.4, true);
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

  // Forward Special, Defensive Special, Dash
  if (hero.action === 'fwd_special' || hero.action === 'def_special' || hero.action === 'dash') {
    hero.actionFrame++;

    if (hero.action === 'dash') {
      hero.x += hero.vx;
      if (isOdin) {
        // Sleipnir Slide: fires low blaster bolts during slide!
        if (hero.actionFrame === 4 || hero.actionFrame === 11) {
          cb.spawnProjectile({
            id: nextUid('sleipnir'),
            kind: 'blaster_bolt',
            owner: 'player',
            ownerId: hero.id,
            x: hero.x + hero.facing * 18,
            y: hero.y,
            z: 10,
            vx: hero.facing * 8.5,
            vy: 0,
            vz: 0,
            radius: 10,
            damage: 11,
            piercing: false,
            breaksShield: false,
            knockdown: hero.actionFrame === 11,
            life: 24,
            maxLife: 24,
            hitIds: new Set(),
          });
          cb.playSound('blaster');
        }
        // Slide trip contact
        performMeleeHitbox(hero, enemies, props, 24, 10, 3.2, 4.2, false, cb);
      } else {
        // Ant dash/grapple check: grabs nearest enemy for Midgard Suplex!
        const grabbable = enemies.find(
          (e) =>
            e.state !== 'dead' &&
            e.state !== 'knockdown' &&
            !e.isBoss &&
            Math.abs(e.x - (hero.x + hero.facing * 16)) < 26 &&
            Math.abs(e.y - hero.y) < HIT_DEPTH_TOLERANCE
        );
        if (grabbable) {
          hero.grabbedEnemyId = grabbable.id;
          grabbable.state = 'grabbed';
          hero.action = 'suplex_leap';
          hero.actionFrame = 0;
          hero.vz = 11.5;
          hero.invulnFrames = 48;
          cb.playSound('jump');
          return;
        }
        // Otherwise shoulder-check ram (also works on bosses!)
        performMeleeHitbox(hero, enemies, props, 30, 18, 4.8, 4.4, true, cb);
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

  // Ground attack combo chain (attack1 -> attack2 -> attack3 -> attack4)
  if (
    hero.action === 'attack1' ||
    hero.action === 'attack2' ||
    hero.action === 'attack3' ||
    hero.action === 'attack4' ||
    hero.action === 'air_attack'
  ) {
    hero.actionFrame++;
    if (input.attackPressed && hero.action !== 'attack4' && hero.action !== 'air_attack') {
      hero.comboBuffered = true;
    }

    // Active hit frames
    if (hero.action === 'air_attack') {
      hero.x += hero.vx;
      hero.y += hero.vy;
      if (isOdin && hero.actionFrame === 3) {
        cb.spawnProjectile({
          id: nextUid('airbolt'),
          kind: 'blaster_bolt',
          owner: 'player',
          ownerId: hero.id,
          x: hero.x + hero.facing * 14,
          y: hero.y,
          z: hero.z + 18,
          vx: hero.facing * 7.6,
          vy: 0,
          vz: -1.6,
          radius: 9,
          damage: 13,
          piercing: false,
          breaksShield: false,
          knockdown: false,
          life: 24,
          maxLife: 24,
          hitIds: new Set(),
        });
        cb.playSound('blaster');
      }
      performMeleeHitbox(hero, enemies, props, 30, isOdin ? 12 : 17, 3.2, 3.5, false, cb);
    } else if (hero.actionFrame === 4) {
      if (isOdin) {
        if (hero.action === 'attack1' || hero.action === 'attack3') {
          // Retro-arcade blaster shot!
          cb.spawnProjectile({
            id: nextUid('bolt'),
            kind: 'blaster_bolt',
            owner: 'player',
            ownerId: hero.id,
            x: hero.x + hero.facing * 18,
            y: hero.y,
            z: 24,
            vx: hero.facing * 8.6,
            vy: 0,
            vz: 0,
            radius: 9,
            damage: hero.action === 'attack3' ? 14 : 11,
            piercing: false,
            breaksShield: false,
            knockdown: false,
            life: 26,
            maxLife: 26,
            hitIds: new Set(),
          });
          cb.playSound('blaster');
          // Also close-range pistol whip check
          performMeleeHitbox(hero, enemies, props, 28, 10, 1.8, 0, false, cb);
        } else if (hero.action === 'attack2') {
          // Crisp close tactical strike
          performMeleeHitbox(hero, enemies, props, 32, 12, 2.0, 0, false, cb);
        } else if (hero.action === 'attack4') {
          // Golden finisher bolt + heavy roundhouse!
          cb.spawnProjectile({
            id: nextUid('finbolt'),
            kind: 'blaster_bolt',
            owner: 'player',
            ownerId: hero.id,
            x: hero.x + hero.facing * 20,
            y: hero.y,
            z: 24,
            vx: hero.facing * 9.5,
            vy: 0,
            vz: 0,
            radius: 12,
            damage: 20,
            piercing: false,
            breaksShield: true,
            knockdown: true,
            life: 32,
            maxLife: 32,
            hitIds: new Set(),
          });
          cb.playSound('blaster');
          performMeleeHitbox(hero, enemies, props, 36, 18, 4.5, 4.6, true, cb);
        }
      } else {
        // Ant: Heavy grounded brawler + War-Axe Guitar cleave & overhead pop-up slam!
        const reach = hero.action === 'attack3' || hero.action === 'attack4' ? 46 : 34;
        const dmg =
          hero.action === 'attack1'
            ? 12
            : hero.action === 'attack2'
              ? 14
              : hero.action === 'attack3'
                ? 19
                : 26;
        const kb = hero.action === 'attack4' ? 4.8 : hero.action === 'attack3' ? 3.2 : 1.6;
        const launch = hero.action === 'attack4' ? 5.6 : 0;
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

  // Movement
  const speedX = isOdin ? 2.85 : 2.55;
  const speedY = isOdin ? 1.85 : 1.7;

  if (Math.abs(input.moveX) > 0.1 || Math.abs(input.moveY) > 0.1) {
    hero.vx = input.moveX * speedX;
    hero.vy = input.moveY * speedY;
    if (Math.abs(input.moveX) > 0.15) {
      hero.facing = input.moveX > 0 ? 1 : -1;
    }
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

  // Forward Special (L / C / B)
  if (input.fwdSpecialPressed && hero.specialCooldown === 0 && hero.z === 0) {
    hero.action = 'fwd_special';
    hero.actionFrame = 0;
    hero.actionDuration = 22;
    hero.specialCooldown = 58;
    hero.vx = 0;
    hero.vy = 0;
    hero.idleFrames = 0;

    if (isOdin) {
      // GUNGNIR'S RAIL-SHOT: Piercing golden bolt across the entire lane; breaks shields!
      cb.playSound('rail');
      cb.triggerHitStop(3, 4);
      cb.spawnText(hero.x, hero.y, 44, "GUNGNIR'S RAIL-SHOT!", '#ffe066', 1.05);
      cb.spawnProjectile({
        id: nextUid('gungnir'),
        kind: 'gungnir_rail',
        owner: 'player',
        ownerId: hero.id,
        x: hero.x + hero.facing * 28,
        y: hero.y,
        z: 24,
        vx: hero.facing * 12.5,
        vy: 0,
        vz: 0,
        radius: 16,
        damage: 26,
        piercing: true,
        breaksShield: true,
        knockdown: true,
        life: 44,
        maxLife: 44,
        hitIds: new Set(),
      });
    } else {
      // MJÖLNIR'S KEG-RETURN: Throws iron-banded keg down lane, boomerangs back hitting TWICE!
      cb.playSound('keg');
      cb.spawnText(hero.x, hero.y, 44, "MJOLNIR'S KEG!", '#6cf0ff', 1.05);
      cb.spawnProjectile({
        id: nextUid('keg'),
        kind: 'mjolnir_keg',
        owner: 'player',
        ownerId: hero.id,
        x: hero.x + hero.facing * 20,
        y: hero.y,
        z: 20,
        vx: hero.facing * 6.8,
        vy: 0,
        vz: 0,
        radius: 16,
        damage: 19,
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

  // Defensive Special (U / V / Y)
  if (input.defSpecialPressed && hero.defCooldown === 0) {
    hero.action = 'def_special';
    hero.actionFrame = 0;
    hero.actionDuration = 24;
    hero.defCooldown = 78;
    hero.invulnFrames = 24;
    hero.vx = 0;
    hero.vy = 0;
    hero.idleFrames = 0;

    if (isOdin) {
      // BIFRÖST WARP-STEP: Rainbow-pixel blink to opposite side; leaves exploding decoy!
      const oldX = hero.x;
      const oldY = hero.y;
      cb.playSound('warp');
      cb.spawnText(oldX, oldY, 44, 'BIFROST WARP!', '#ff77dd', 1.0);
      cb.spawnParticles(oldX, oldY, 20, '#ff4d6d', 8, 2.8, true);
      cb.spawnParticles(oldX, oldY, 20, '#5ce1e6', 8, 2.8, true);

      // Leave exploding decoy behind
      cb.spawnProjectile({
        id: nextUid('decoy'),
        kind: 'bifrost_decoy',
        owner: 'player',
        ownerId: hero.id,
        x: oldX,
        y: oldY,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        radius: 44,
        damage: 24,
        piercing: true,
        breaksShield: true,
        knockdown: true,
        life: 24,
        maxLife: 24,
        hitIds: new Set(),
      });

      // Blink forward past enemies (or behind nearest attacker)
      const shift = hero.facing * 96;
      hero.x = Math.max(cameraX + 24, Math.min(cameraX + 456, hero.x + shift));
      hero.facing = (hero.facing * -1) as 1 | -1;
      cb.spawnParticles(hero.x, hero.y, 20, '#ffe066', 10, 3.0, true);
    } else {
      // FIMBULWINTER RIFF: Frost power-chord shockwave that briefly freezes nearby enemies!
      cb.playSound('riff');
      cb.triggerHitStop(4, 4);
      cb.spawnText(hero.x, hero.y, 44, 'FIMBULWINTER RIFF!', '#9ff7ff', 1.1);
      cb.spawnParticles(hero.x, hero.y, 14, '#9ff7ff', 18, 4.2, true);
      for (const e of enemies) {
        if (e.state === 'dead') continue;
        if (Math.abs(e.x - hero.x) < 88 && Math.abs(e.y - hero.y) < 42) {
          cb.damageEnemy(e, hero, 15, Math.sign(e.x - hero.x || 1) * 2.2, 0, true, 140);
        }
      }
      for (const prop of props) {
        if (!prop.destroyed && Math.abs(prop.x - hero.x) < 84 && Math.abs(prop.y - hero.y) < 40) {
          cb.damageProp(prop, hero, 25);
        }
      }
    }
    return;
  }

  // Dash / Grapple (I / Shift / RB / Double-tap!)
  if (
    (input.dashPressed || input.doubleTapDir !== 0) &&
    hero.dashCooldown === 0 &&
    hero.z === 0
  ) {
    if (input.doubleTapDir !== 0) hero.facing = input.doubleTapDir;
    hero.action = 'dash';
    hero.actionFrame = 0;
    hero.actionDuration = isOdin ? 20 : 18;
    hero.dashCooldown = 36;
    hero.invulnFrames = 14;
    hero.hitIdsThisSwing.clear();
    hero.vx = hero.facing * (isOdin ? 6.4 : 5.6);
    hero.vy = 0;
    hero.idleFrames = 0;
    if (isOdin) {
      cb.spawnText(hero.x, hero.y, 38, 'SLEIPNIR SLIDE!', '#5ce1e6', 0.92);
    }
    cb.spawnParticles(hero.x, hero.y, 4, '#b8e8ff', 8, 2.2, false);
    return;
  }

  // Jump (K / X / A)
  if (input.jumpPressed && hero.z === 0) {
    hero.vz = 7.8;
    hero.action = 'jump';
    hero.actionFrame = 0;
    hero.idleFrames = 0;
    cb.playSound('jump');
  }

  // Primary Attack (J / Z / X-btn)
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
  hero.vx = hero.facing * (kind === 'attack4' ? 1.8 : 0.6);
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
  const hitCenterX = hero.x + hero.facing * (reach * 0.55);
  const halfW = reach * 0.55;

  for (const enemy of enemies) {
    if (enemy.state === 'dead' || enemy.state === 'grabbed') continue;
    if (hero.hitIdsThisSwing.has(enemy.id)) continue;
    if (
      Math.abs(enemy.x - hitCenterX) <= halfW + (enemy.isBoss ? 16 : 10) &&
      Math.abs(enemy.y - hero.y) <= HIT_DEPTH_TOLERANCE
    ) {
      hero.hitIdsThisSwing.add(enemy.id);
      cb.damageEnemy(enemy, hero, damage, hero.facing * knockbackX, launchZ, breaksShield);
    }
  }

  for (const prop of props) {
    if (prop.destroyed || hero.hitIdsThisSwing.has(prop.id)) continue;
    if (
      Math.abs(prop.x - hitCenterX) <= halfW + 12 &&
      Math.abs(prop.y - hero.y) <= HIT_DEPTH_TOLERANCE + 4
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
