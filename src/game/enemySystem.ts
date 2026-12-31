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
  ParticleKind,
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
    glow?: boolean,
    kind?: ParticleKind
  ) => void;
  spawnText: (x: number, y: number, z: number, text: string, color: string, scale?: number) => void;
  playSound: (sfx: 'hit' | 'heavy' | 'blaster' | 'riff' | 'suplex') => void;
}

export function createEnemy(kind: EnemyKind, x: number, y: number): EnemyEntity {
  const base = {
    x,
    y,
    z: 0,
    prevX: x,
    prevY: y,
    prevZ: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    facing: -1 as const,
    state: 'approach' as const,
    stateFrame: 0,
    stateDuration: 0,
    flashFrames: 0,
    localHitStopFrames: 0,
    freezeFrames: 0,
    hitDone: false,
    phase: 1 as const,
    attackPattern: 0,
  };

  if (kind === 'hipster_ninja') {
    return {
      ...base,
      id: nextUid('ninja'),
      kind,
      name: 'HIPSTER NINJA PUNK',
      isBoss: false,
      hp: 48,
      displayHp: 48,
      maxHp: 48,
      shieldHp: 0,
      maxShieldHp: 0,
      aiCooldown: 20 + Math.floor(Math.random() * 25),
      mounted: false,
      scoreValue: 250,
    };
  }
  if (kind === 'aggressive_barista') {
    return {
      ...base,
      id: nextUid('barista'),
      kind,
      name: 'AGGRESSIVE BARISTA',
      isBoss: false,
      hp: 60,
      displayHp: 60,
      maxHp: 60,
      shieldHp: 24,
      maxShieldHp: 24,
      aiCooldown: 30 + Math.floor(Math.random() * 25),
      mounted: false,
      scoreValue: 350,
    };
  }
  if (kind === 'unicycle_bruiser') {
    return {
      ...base,
      id: nextUid('unicycle'),
      kind,
      name: 'UNICYCLE BRUISER',
      isBoss: false,
      hp: 90,
      displayHp: 90,
      maxHp: 90,
      shieldHp: 0,
      maxShieldHp: 0,
      aiCooldown: 35,
      mounted: true,
      scoreValue: 500,
    };
  }

  return {
    ...base,
    id: nextUid('boss_cyclist'),
    kind: 'subzero_cyclist',
    name: 'THE SUB-ZERO CYCLIST',
    isBoss: true,
    hp: 380,
    displayHp: 380,
    maxHp: 380,
    shieldHp: 0,
    maxShieldHp: 0,
    aiCooldown: 48,
    mounted: true,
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
  enemy.prevX = enemy.x;
  enemy.prevY = enemy.y;
  enemy.prevZ = enemy.z;

  if (enemy.displayHp > enemy.hp) {
    enemy.displayHp = Math.max(enemy.hp, enemy.displayHp - Math.max(0.45, (enemy.displayHp - enemy.hp) * 0.09));
  } else {
    enemy.displayHp = enemy.hp;
  }

  if (enemy.state === 'dead') {
    enemy.stateFrame++;
    return;
  }

  // Localized per-entity hit-stop freeze!
  if (enemy.localHitStopFrames > 0) {
    enemy.localHitStopFrames--;
    return;
  }

  if (enemy.flashFrames > 0) enemy.flashFrames--;
  if (enemy.aiCooldown > 0) enemy.aiCooldown--;

  if (enemy.state === 'grabbed') return;

  if (enemy.freezeFrames > 0) {
    enemy.freezeFrames--;
    enemy.state = 'frozen';
    if (enemy.freezeFrames === 0) {
      enemy.state = 'approach';
      cb.spawnParticles(enemy.x, enemy.y, 44, '#9ff7ff', 10, 3.6, true, 'frost');
    }
    return;
  }

  if (enemy.isBoss && enemy.phase === 1 && enemy.hp <= enemy.maxHp * 0.5) {
    enemy.phase = 2;
    enemy.state = 'special';
    enemy.stateFrame = 0;
    enemy.stateDuration = 40;
    cb.playSound('riff');
    cb.spawnText(enemy.x, enemy.y, 114, 'SUB-ZERO OVERDRIVE!', '#ff4d94', 1.3);
    cb.spawnParticles(enemy.x, enemy.y, 50, '#ff4d94', 28, 5.4, true, 'frost');
    cb.spawnEnemy('hipster_ninja', cameraMinX + 20, 236);
    cb.spawnEnemy('hipster_ninja', cameraMaxX - 20, 310);
  }

  if (enemy.z > 0 || enemy.vz !== 0) {
    enemy.vz -= GRAVITY;
    enemy.z += enemy.vz;
    if (enemy.z <= 0) {
      enemy.z = 0;
      enemy.vz = 0;
      if (enemy.state === 'knockdown') enemy.vx *= 0.4;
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
    clampEnemyBounds(enemy, cameraMinX - 50, cameraMaxX + 50);
    return;
  }

  if (enemy.state === 'knockdown') {
    enemy.stateFrame++;
    enemy.x += enemy.vx;
    enemy.vx *= 0.9;
    if (enemy.kind === 'unicycle_bruiser' && enemy.mounted) {
      enemy.mounted = false;
      cb.spawnText(enemy.x, enemy.y, 76, 'DISMOUNTED!', '#f5c242', 1.0);
    }
    if (enemy.z === 0 && enemy.stateFrame > 36) {
      enemy.state = 'getup';
      enemy.stateFrame = 0;
      enemy.stateDuration = 16;
    }
    clampEnemyBounds(enemy, cameraMinX - 32, cameraMaxX + 32);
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

  const aliveHeroes = heroes.filter((h) => h.action !== 'ko');
  if (aliveHeroes.length === 0) return;
  const target = aliveHeroes.reduce((best, cur) =>
    Math.hypot(cur.x - enemy.x, cur.y - enemy.y) < Math.hypot(best.x - enemy.x, best.y - enemy.y)
      ? cur
      : best
  );

  const dx = target.x - enemy.x;
  const dy = target.y - enemy.y;

  if (enemy.kind === 'subzero_cyclist') {
    updateSubZeroBoss(enemy, target, aliveHeroes, cameraMinX, cameraMaxX, cb);
    return;
  }

  if (enemy.state === 'windup') {
    enemy.stateFrame++;
    if (enemy.stateFrame >= enemy.stateDuration) {
      if (enemy.kind === 'unicycle_bruiser' && enemy.mounted) {
        enemy.state = 'charge';
        enemy.stateFrame = 0;
        enemy.stateDuration = 34;
        enemy.vx = enemy.facing * 6.8;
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
        if (Math.abs(h.x - enemy.x) < 38 && Math.abs(h.y - enemy.y) < HIT_DEPTH_TOLERANCE) {
          cb.damageHero(h, 16, enemy.facing * 5.6, true);
          enemy.hitDone = true;
        }
      }
    }
    if (enemy.stateFrame >= enemy.stateDuration) {
      enemy.state = 'approach';
      enemy.aiCooldown = 48;
      enemy.vx = 0;
    }
    clampEnemyBounds(enemy, cameraMinX + 14, cameraMaxX - 14);
    return;
  }

  if (enemy.state === 'attack') {
    enemy.stateFrame++;
    if (enemy.stateFrame === 6 && !enemy.hitDone) {
      enemy.hitDone = true;
      if (enemy.kind === 'aggressive_barista' && Math.abs(dx) > 64) {
        const sx = enemy.x + enemy.facing * 20;
        cb.spawnProjectile({
          id: nextUid('latte'),
          kind: 'latte_splash',
          owner: 'enemy',
          ownerId: enemy.id,
          x: sx,
          y: enemy.y,
          z: 48,
          prevX: sx,
          prevY: enemy.y,
          prevZ: 48,
          vx: enemy.facing * 6.0,
          vy: 0,
          vz: 0,
          radius: 12,
          damage: 10,
          piercing: false,
          breaksShield: false,
          knockdown: false,
          life: 64,
          maxLife: 64,
          hitIds: new Set(),
        });
        cb.playSound('blaster');
      } else if (enemy.kind === 'hipster_ninja' && Math.abs(dx) > 76) {
        const sx = enemy.x + enemy.facing * 20;
        cb.spawnProjectile({
          id: nextUid('kunai'),
          kind: 'ninja_kunai',
          owner: 'enemy',
          ownerId: enemy.id,
          x: sx,
          y: enemy.y,
          z: 52,
          prevX: sx,
          prevY: enemy.y,
          prevZ: 52,
          vx: enemy.facing * 7.6,
          vy: 0,
          vz: 0,
          radius: 11,
          damage: 8,
          piercing: false,
          breaksShield: false,
          knockdown: false,
          life: 58,
          maxLife: 58,
          hitIds: new Set(),
        });
        cb.playSound('blaster');
      } else {
        for (const h of aliveHeroes) {
          const hitX = enemy.x + enemy.facing * 28;
          if (Math.abs(h.x - hitX) < 34 && Math.abs(h.y - enemy.y) < HIT_DEPTH_TOLERANCE) {
            cb.damageHero(
              h,
              enemy.kind === 'unicycle_bruiser' ? 14 : 9,
              enemy.facing * 3.8,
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

  enemy.facing = dx >= 0 ? 1 : -1;
  const speed =
    enemy.kind === 'hipster_ninja'
      ? 2.55
      : enemy.kind === 'unicycle_bruiser' && enemy.mounted
        ? 2.3
        : 1.8;

  const stopDist = enemy.kind === 'aggressive_barista' ? 58 : 44;
  if (Math.abs(dx) > stopDist) enemy.x += Math.sign(dx) * speed;
  if (Math.abs(dy) > 10) enemy.y += Math.sign(dy) * (speed * 0.65);

  if (enemy.aiCooldown === 0 && Math.abs(dy) < 22) {
    const canMelee = Math.abs(dx) < 58;
    const canRanged =
      (enemy.kind === 'aggressive_barista' || enemy.kind === 'hipster_ninja') &&
      Math.abs(dx) < 235 &&
      Math.abs(dx) > 86;
    const canCharge = enemy.kind === 'unicycle_bruiser' && enemy.mounted && Math.abs(dx) < 250;

    if (canMelee || canRanged || canCharge) {
      enemy.state = 'windup';
      enemy.stateFrame = 0;
      enemy.stateDuration = canCharge ? 24 : 15;
    }
  }

  clampEnemyBounds(enemy, cameraMinX - 64, cameraMaxX + 64);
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
        boss.state = 'charge';
        boss.stateFrame = 0;
        boss.stateDuration = 42;
        boss.vx = boss.facing * (8.2 * speedMult);
        cb.spawnText(boss.x, boss.y, 108, 'CRYO WHEELIE!', '#4de8ff', 1.05);
      } else if (pattern === 1) {
        boss.state = 'attack';
        boss.stateFrame = 0;
        boss.stateDuration = 28;
        cb.spawnText(boss.x, boss.y, 108, 'SUB-ZERO SHARDS!', '#9ef7ff', 1.05);
        [-1, 0, 1].forEach((spread) => {
          const sx = boss.x + boss.facing * 30;
          cb.spawnProjectile({
            id: nextUid('cryo'),
            kind: 'cryo_shard',
            owner: 'enemy',
            ownerId: boss.id,
            x: sx,
            y: boss.y,
            z: 52,
            prevX: sx,
            prevY: boss.y,
            prevZ: 52,
            vx: boss.facing * (7.8 * speedMult),
            vy: spread * 1.5,
            vz: 0,
            radius: 14,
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
        boss.state = 'special';
        boss.stateFrame = 0;
        boss.stateDuration = 34;
        cb.playSound('riff');
        cb.spawnText(boss.x, boss.y, 112, 'FROST NOVA!', '#ff4d94', 1.15);
        cb.spawnParticles(boss.x, boss.y, 44, '#4de8ff', 26, 5.4, true, 'frost');
        for (const h of heroes) {
          if (Math.abs(h.x - boss.x) < 104 && Math.abs(h.y - boss.y) < 46) {
            cb.damageHero(h, 15, Math.sign(h.x - boss.x || 1) * 5.8, true);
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
      cb.spawnParticles(boss.x - boss.facing * 24, boss.y, 8, '#6cf0ff', 3, 2.2, true, 'frost');
    }
    if (!boss.hitDone) {
      for (const h of heroes) {
        if (Math.abs(h.x - boss.x) < 46 && Math.abs(h.y - boss.y) < HIT_DEPTH_TOLERANCE + 4) {
          cb.damageHero(h, 17, boss.facing * 6.6, true);
          boss.hitDone = true;
        }
      }
    }
    if (boss.stateFrame >= boss.stateDuration || boss.x < cameraMinX + 26 || boss.x > cameraMaxX - 26) {
      boss.state = 'approach';
      boss.vx = 0;
      boss.aiCooldown = boss.phase === 2 ? 32 : 48;
    }
    clampEnemyBounds(boss, cameraMinX + 24, cameraMaxX - 24);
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

  boss.facing = dx >= 0 ? 1 : -1;
  const moveSpd = 2.5 * speedMult;
  if (Math.abs(dx) > 128) boss.x += Math.sign(dx) * moveSpd;
  else if (Math.abs(dx) < 76) boss.x -= Math.sign(dx || 1) * (moveSpd * 0.7);
  if (Math.abs(dy) > 10) boss.y += Math.sign(dy) * (moveSpd * 0.85);

  if (boss.aiCooldown === 0 && Math.abs(dy) < 28) {
    boss.state = 'windup';
    boss.stateFrame = 0;
    boss.stateDuration = boss.phase === 2 ? 18 : 26;
  }

  clampEnemyBounds(boss, cameraMinX + 24, cameraMaxX - 24);
}

function clampEnemyBounds(enemy: EnemyEntity, minX: number, maxX: number): void {
  enemy.x = Math.max(minX, Math.min(maxX, enemy.x));
  enemy.y = Math.max(LANE_MIN_Y, Math.min(LANE_MAX_Y, enemy.y));
}
