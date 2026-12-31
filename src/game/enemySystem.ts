import {
  GRAVITY,
  HIT_DEPTH_TOLERANCE,
  LANE_MAX_Y,
  LANE_MIN_Y,
} from '../engine/constants';
import {
  EnemyEntity,
  EnemyKind,
  HeroEntity,
  Projectile,
} from '../engine/types';
import { nextUid } from './heroSystem';

export interface EnemyCallbacks {
  damageHero: (
    hero: HeroEntity,
    damage: number,
    knockbackX: number,
    knockdown: boolean
  ) => void;
  spawnProjectile: (proj: Projectile) => void;
  spawnEnemy: (kind: EnemyKind, x: number, y: number) => void;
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
  playSound: (sfx: 'hit' | 'heavy' | 'blaster' | 'riff' | 'suplex') => void;
}

export function createEnemy(kind: EnemyKind, x: number, y: number): EnemyEntity {
  if (kind === 'hipster_ninja') {
    return {
      id: nextUid('ninja'),
      kind,
      name: 'HIPSTER NINJA PUNK',
      isBoss: false,
      x,
      y,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      facing: -1,
      hp: 46,
      maxHp: 46,
      shieldHp: 0,
      maxShieldHp: 0,
      state: 'approach',
      stateFrame: 0,
      stateDuration: 0,
      aiCooldown: 20 + Math.floor(Math.random() * 25),
      flashFrames: 0,
      freezeFrames: 0,
      hitDone: false,
      phase: 1,
      mounted: false,
      attackPattern: 0,
      scoreValue: 250,
    };
  }
  if (kind === 'aggressive_barista') {
    return {
      id: nextUid('barista'),
      kind,
      name: 'AGGRESSIVE BARISTA',
      isBoss: false,
      x,
      y,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      facing: -1,
      hp: 58,
      maxHp: 58,
      shieldHp: 22, // Espresso tray shield: shattered by Gungnir's Rail-Shot or heavy hits!
      maxShieldHp: 22,
      state: 'approach',
      stateFrame: 0,
      stateDuration: 0,
      aiCooldown: 30 + Math.floor(Math.random() * 25),
      flashFrames: 0,
      freezeFrames: 0,
      hitDone: false,
      phase: 1,
      mounted: false,
      attackPattern: 0,
      scoreValue: 350,
    };
  }
  if (kind === 'unicycle_bruiser') {
    return {
      id: nextUid('unicycle'),
      kind,
      name: 'UNICYCLE BRUISER',
      isBoss: false,
      x,
      y,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      facing: -1,
      hp: 86,
      maxHp: 86,
      shieldHp: 0,
      maxShieldHp: 0,
      state: 'approach',
      stateFrame: 0,
      stateDuration: 0,
      aiCooldown: 35,
      flashFrames: 0,
      freezeFrames: 0,
      hitDone: false,
      phase: 1,
      mounted: true,
      attackPattern: 0,
      scoreValue: 500,
    };
  }

  // BOSS: THE SUB-ZERO CYCLIST!
  return {
    id: nextUid('boss_cyclist'),
    kind: 'subzero_cyclist',
    name: 'THE SUB-ZERO CYCLIST',
    isBoss: true,
    x,
    y,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    facing: -1,
    hp: 360,
    maxHp: 360,
    shieldHp: 0,
    maxShieldHp: 0,
    state: 'approach',
    stateFrame: 0,
    stateDuration: 0,
    aiCooldown: 48,
    flashFrames: 0,
    freezeFrames: 0,
    hitDone: false,
    phase: 1,
    mounted: true,
    attackPattern: 0,
    scoreValue: 3000,
  };
}

export function updateEnemy(
  enemy: EnemyEntity,
  heroes: HeroEntity[],
  cameraMinX: number,
  cameraMaxX: number,
  cb: EnemyCallbacks
): void {
  if (enemy.state === 'dead') {
    enemy.stateFrame++;
    return;
  }

  if (enemy.flashFrames > 0) enemy.flashFrames--;
  if (enemy.aiCooldown > 0) enemy.aiCooldown--;

  // Grabbed by Ant's Midgard Suplex (controlled by heroSystem)
  if (enemy.state === 'grabbed') {
    return;
  }

  // Frozen by Ant's Fimbulwinter Riff!
  if (enemy.freezeFrames > 0) {
    enemy.freezeFrames--;
    enemy.state = 'frozen';
    if (enemy.freezeFrames === 0) {
      enemy.state = 'approach';
      cb.spawnParticles(enemy.x, enemy.y, 20, '#9ff7ff', 8, 2.5, true);
    }
    return;
  }

  // Boss Phase 2 transition at 50% HP!
  if (enemy.isBoss && enemy.phase === 1 && enemy.hp <= enemy.maxHp * 0.5) {
    enemy.phase = 2;
    enemy.state = 'special';
    enemy.stateFrame = 0;
    enemy.stateDuration = 40;
    cb.playSound('riff');
    cb.spawnText(enemy.x, enemy.y, 58, 'SUB-ZERO OVERDRIVE!', '#ff4d94', 1.3);
    cb.spawnParticles(enemy.x, enemy.y, 24, '#ff4d94', 24, 4.5, true);
    // Summon two hipster ninja wingmen
    cb.spawnEnemy('hipster_ninja', cameraMinX + 12, 180);
    cb.spawnEnemy('hipster_ninja', cameraMaxX - 12, 234);
  }

  // Apply vertical gravity
  if (enemy.z > 0 || enemy.vz !== 0) {
    enemy.vz -= GRAVITY;
    enemy.z += enemy.vz;
    if (enemy.z <= 0) {
      enemy.z = 0;
      enemy.vz = 0;
      if (enemy.state === 'knockdown') {
        enemy.vx *= 0.4;
      }
    }
  }

  if (enemy.state === 'hurt') {
    enemy.stateFrame++;
    enemy.x += enemy.vx;
    enemy.vx *= 0.82;
    if (enemy.stateFrame >= enemy.stateDuration && enemy.z === 0) {
      enemy.state = 'approach';
      enemy.stateFrame = 0;
    }
    clampEnemyBounds(enemy, cameraMinX - 40, cameraMaxX + 40);
    return;
  }

  if (enemy.state === 'knockdown') {
    enemy.stateFrame++;
    enemy.x += enemy.vx;
    enemy.vx *= 0.9;
    // Unicycle bruiser loses unicycle on knockdown!
    if (enemy.kind === 'unicycle_bruiser' && enemy.mounted) {
      enemy.mounted = false;
      cb.spawnText(enemy.x, enemy.y, 34, 'DISMOUNTED!', '#f5c242', 0.95);
    }
    if (enemy.z === 0 && enemy.stateFrame > 36) {
      enemy.state = 'getup';
      enemy.stateFrame = 0;
      enemy.stateDuration = 16;
    }
    clampEnemyBounds(enemy, cameraMinX - 24, cameraMaxX + 24);
    return;
  }

  if (enemy.state === 'getup') {
    enemy.stateFrame++;
    if (enemy.stateFrame >= enemy.stateDuration) {
      enemy.state = 'approach';
      enemy.stateFrame = 0;
      enemy.aiCooldown = 18;
    }
    return;
  }

  // Pick nearest living hero
  const aliveHeroes = heroes.filter((h) => h.action !== 'ko');
  if (aliveHeroes.length === 0) return;
  const target = aliveHeroes.reduce((best, cur) =>
    Math.hypot(cur.x - enemy.x, cur.y - enemy.y) <
    Math.hypot(best.x - enemy.x, best.y - enemy.y)
      ? cur
      : best
  );

  const dx = target.x - enemy.x;
  const dy = target.y - enemy.y;

  // --- BOSS: THE SUB-ZERO CYCLIST AI ---
  if (enemy.kind === 'subzero_cyclist') {
    updateSubZeroBoss(enemy, target, aliveHeroes, cameraMinX, cameraMaxX, cb);
    return;
  }

  // --- STANDARD ENEMIES ---
  if (enemy.state === 'windup') {
    enemy.stateFrame++;
    if (enemy.stateFrame >= enemy.stateDuration) {
      if (enemy.kind === 'unicycle_bruiser' && enemy.mounted) {
        enemy.state = 'charge';
        enemy.stateFrame = 0;
        enemy.stateDuration = 34;
        enemy.vx = enemy.facing * 5.2;
        enemy.hitDone = false;
      } else {
        enemy.state = 'attack';
        enemy.stateFrame = 0;
        enemy.stateDuration = 16;
        enemy.hitDone = false;
      }
    }
    return;
  }

  if (enemy.state === 'charge') {
    enemy.stateFrame++;
    enemy.x += enemy.vx;
    if (!enemy.hitDone) {
      for (const h of aliveHeroes) {
        if (Math.abs(h.x - enemy.x) < 28 && Math.abs(h.y - enemy.y) < HIT_DEPTH_TOLERANCE) {
          cb.damageHero(h, 16, enemy.facing * 4.5, true);
          enemy.hitDone = true;
        }
      }
    }
    if (enemy.stateFrame >= enemy.stateDuration) {
      enemy.state = 'approach';
      enemy.aiCooldown = 48;
      enemy.vx = 0;
    }
    clampEnemyBounds(enemy, cameraMinX + 10, cameraMaxX - 10);
    return;
  }

  if (enemy.state === 'attack') {
    enemy.stateFrame++;
    if (enemy.stateFrame === 6 && !enemy.hitDone) {
      enemy.hitDone = true;
      if (enemy.kind === 'aggressive_barista' && Math.abs(dx) > 46) {
        // Throws scalding oat-milk latte splash!
        cb.spawnProjectile({
          id: nextUid('latte'),
          kind: 'latte_splash',
          owner: 'enemy',
          ownerId: enemy.id,
          x: enemy.x + enemy.facing * 14,
          y: enemy.y,
          z: 22,
          vx: enemy.facing * 4.6,
          vy: 0,
          vz: 0,
          radius: 9,
          damage: 10,
          piercing: false,
          breaksShield: false,
          knockdown: false,
          life: 62,
          maxLife: 62,
          hitIds: new Set(),
        });
        cb.playSound('blaster');
      } else if (enemy.kind === 'hipster_ninja' && Math.abs(dx) > 54) {
        // Throws ninja kunai
        cb.spawnProjectile({
          id: nextUid('kunai'),
          kind: 'ninja_kunai',
          owner: 'enemy',
          ownerId: enemy.id,
          x: enemy.x + enemy.facing * 14,
          y: enemy.y,
          z: 24,
          vx: enemy.facing * 5.8,
          vy: 0,
          vz: 0,
          radius: 8,
          damage: 8,
          piercing: false,
          breaksShield: false,
          knockdown: false,
          life: 55,
          maxLife: 55,
          hitIds: new Set(),
        });
        cb.playSound('blaster');
      } else {
        // Melee strike
        for (const h of aliveHeroes) {
          const hitX = enemy.x + enemy.facing * 20;
          if (Math.abs(h.x - hitX) < 24 && Math.abs(h.y - enemy.y) < HIT_DEPTH_TOLERANCE) {
            cb.damageHero(
              h,
              enemy.kind === 'unicycle_bruiser' ? 14 : 9,
              enemy.facing * 2.8,
              enemy.kind === 'unicycle_bruiser'
            );
          }
        }
      }
    }
    if (enemy.stateFrame >= enemy.stateDuration) {
      enemy.state = 'approach';
      enemy.aiCooldown = enemy.kind === 'hipster_ninja' ? 36 : 52;
    }
    return;
  }

  // Approach movement
  enemy.facing = dx >= 0 ? 1 : -1;
  const speed =
    enemy.kind === 'hipster_ninja'
      ? 1.95
      : enemy.kind === 'unicycle_bruiser' && enemy.mounted
        ? 1.75
        : 1.35;

  const stopDist = enemy.kind === 'aggressive_barista' ? 42 : 30;
  if (Math.abs(dx) > stopDist) {
    enemy.x += Math.sign(dx) * speed;
  }
  if (Math.abs(dy) > 8) {
    enemy.y += Math.sign(dy) * (speed * 0.65);
  }

  // Decide to attack
  if (enemy.aiCooldown === 0 && Math.abs(dy) < 16) {
    const canMelee = Math.abs(dx) < 42;
    const canRanged =
      (enemy.kind === 'aggressive_barista' || enemy.kind === 'hipster_ninja') &&
      Math.abs(dx) < 175 &&
      Math.abs(dx) > 65;
    const canCharge =
      enemy.kind === 'unicycle_bruiser' && enemy.mounted && Math.abs(dx) < 190;

    if (canMelee || canRanged || canCharge) {
      enemy.state = 'windup';
      enemy.stateFrame = 0;
      enemy.stateDuration = canCharge ? 24 : 15;
    }
  }

  clampEnemyBounds(enemy, cameraMinX - 50, cameraMaxX + 50);
}

function updateSubZeroBoss(
  boss: EnemyEntity,
  target: HeroEntity,
  heroes: HeroEntity[],
  cameraMinX: number,
  cameraMaxX: number,
  cb: EnemyCallbacks
): void {
  const dx = target.x - boss.x;
  const dy = target.y - boss.y;
  const speedMult = boss.phase === 2 ? 1.28 : 1.0;

  if (boss.state === 'windup') {
    boss.stateFrame++;
    if (boss.stateFrame >= boss.stateDuration) {
      const pattern = boss.attackPattern % 3;
      boss.attackPattern++;
      boss.hitDone = false;

      if (pattern === 0) {
        // Pattern 1: Cryo Wheelie Charge across the lane!
        boss.state = 'charge';
        boss.stateFrame = 0;
        boss.stateDuration = 42;
        boss.vx = boss.facing * (6.2 * speedMult);
        cb.spawnText(boss.x, boss.y, 52, 'CRYO WHEELIE!', '#4de8ff', 1.0);
      } else if (pattern === 1) {
        // Pattern 2: Triple Cryo-Shard Volley!
        boss.state = 'attack';
        boss.stateFrame = 0;
        boss.stateDuration = 28;
        cb.spawnText(boss.x, boss.y, 52, 'SUB-ZERO SHARDS!', '#9ef7ff', 1.0);
        [-1, 0, 1].forEach((spread) => {
          cb.spawnProjectile({
            id: nextUid('cryo'),
            kind: 'cryo_shard',
            owner: 'enemy',
            ownerId: boss.id,
            x: boss.x + boss.facing * 20,
            y: boss.y,
            z: 24,
            vx: boss.facing * (5.8 * speedMult),
            vy: spread * 1.15,
            vz: 0,
            radius: 10,
            damage: 12,
            piercing: false,
            breaksShield: false,
            knockdown: false,
            life: 75,
            maxLife: 75,
            hitIds: new Set(),
          });
        });
        cb.playSound('blaster');
      } else {
        // Pattern 3: Frost Nova Chain-Spin AoE!
        boss.state = 'special';
        boss.stateFrame = 0;
        boss.stateDuration = 34;
        cb.playSound('riff');
        cb.spawnText(boss.x, boss.y, 54, 'FROST NOVA!', '#ff4d94', 1.1);
        cb.spawnParticles(boss.x, boss.y, 20, '#4de8ff', 22, 4.4, true);
        for (const h of heroes) {
          if (Math.abs(h.x - boss.x) < 76 && Math.abs(h.y - boss.y) < 34) {
            cb.damageHero(h, 15, Math.sign(h.x - boss.x || 1) * 4.5, true);
          }
        }
      }
    }
    return;
  }

  if (boss.state === 'charge') {
    boss.stateFrame++;
    boss.x += boss.vx;
    if (boss.stateFrame % 4 === 0) {
      cb.spawnParticles(boss.x - boss.facing * 14, boss.y, 4, '#6cf0ff', 2, 1.5, true);
    }
    if (!boss.hitDone) {
      for (const h of heroes) {
        if (Math.abs(h.x - boss.x) < 32 && Math.abs(h.y - boss.y) < HIT_DEPTH_TOLERANCE + 2) {
          cb.damageHero(h, 17, boss.facing * 5.2, true);
          boss.hitDone = true;
        }
      }
    }
    if (boss.stateFrame >= boss.stateDuration || boss.x < cameraMinX + 20 || boss.x > cameraMaxX - 20) {
      boss.state = 'approach';
      boss.vx = 0;
      boss.aiCooldown = boss.phase === 2 ? 32 : 48;
    }
    clampEnemyBounds(boss, cameraMinX + 18, cameraMaxX - 18);
    return;
  }

  if (boss.state === 'attack' || boss.state === 'special') {
    boss.stateFrame++;
    if (boss.stateFrame >= boss.stateDuration) {
      boss.state = 'approach';
      boss.aiCooldown = boss.phase === 2 ? 30 : 46;
    }
    return;
  }

  // Boss approach & stalk
  boss.facing = dx >= 0 ? 1 : -1;
  const moveSpd = 1.9 * speedMult;
  if (Math.abs(dx) > 95) {
    boss.x += Math.sign(dx) * moveSpd;
  } else if (Math.abs(dx) < 55) {
    boss.x -= Math.sign(dx || 1) * (moveSpd * 0.7);
  }
  if (Math.abs(dy) > 8) {
    boss.y += Math.sign(dy) * (moveSpd * 0.85);
  }

  if (boss.aiCooldown === 0 && Math.abs(dy) < 22) {
    boss.state = 'windup';
    boss.stateFrame = 0;
    boss.stateDuration = boss.phase === 2 ? 18 : 26;
  }

  clampEnemyBounds(boss, cameraMinX + 18, cameraMaxX - 18);
}

function clampEnemyBounds(enemy: EnemyEntity, minX: number, maxX: number): void {
  enemy.x = Math.max(minX, Math.min(maxX, enemy.x));
  enemy.y = Math.max(LANE_MIN_Y, Math.min(LANE_MAX_Y, enemy.y));
}
