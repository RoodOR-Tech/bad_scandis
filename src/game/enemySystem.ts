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

  if (kind === 'tracksuit_goon') {
    return {
      ...base,
      id: nextUid('goon'),
      kind,
      name: 'TRACKSUIT GOON',
      isBoss: false,
      hp: 62,
      displayHp: 62,
      maxHp: 62,
      shieldHp: 0,
      maxShieldHp: 0,
      aiCooldown: 18 + Math.floor(Math.random() * 20),
      mounted: false,
      scoreValue: 300,
    };
  }
  if (kind === 'dive_seagull') {
    return {
      ...base,
      id: nextUid('gull'),
      kind,
      name: 'BOARDWALK SEAGULL',
      isBoss: false,
      z: 56,
      prevZ: 56,
      hp: 42,
      displayHp: 42,
      maxHp: 42,
      shieldHp: 0,
      maxShieldHp: 0,
      aiCooldown: 24 + Math.floor(Math.random() * 22),
      mounted: false,
      scoreValue: 275,
    };
  }
  if (kind === 'bouncer_bruiser') {
    return {
      ...base,
      id: nextUid('bouncer'),
      kind,
      name: 'SECURITY ENFORCER',
      isBoss: false,
      hp: 108,
      displayHp: 108,
      maxHp: 108,
      shieldHp: 20,
      maxShieldHp: 20,
      aiCooldown: 30,
      mounted: false,
      scoreValue: 550,
    };
  }
  if (kind === 'big_tony') {
    return {
      ...base,
      id: nextUid('boss_tony'),
      kind: 'big_tony',
      name: 'BIG TONY "TWO-SLICES"',
      isBoss: true,
      hp: 460,
      displayHp: 460,
      maxHp: 460,
      shieldHp: 0,
      maxShieldHp: 0,
      aiCooldown: 44,
      mounted: false,
      scoreValue: 4500,
    };
  }

  if (kind === 'hygge_assassin') {
    return {
      ...base,
      id: nextUid('hygge'),
      kind,
      name: 'HYGGE ASSASSIN',
      isBoss: false,
      hp: 68,
      displayHp: 68,
      maxHp: 68,
      shieldHp: 0,
      maxShieldHp: 0,
      aiCooldown: 16 + Math.floor(Math.random() * 18),
      mounted: false,
      scoreValue: 380,
    };
  }
  if (kind === 'minimalist_thug') {
    return {
      ...base,
      id: nextUid('min_thug'),
      kind,
      name: 'MINIMALIST THUG',
      isBoss: false,
      hp: 78,
      displayHp: 78,
      maxHp: 78,
      shieldHp: 0,
      maxShieldHp: 0,
      aiCooldown: 20 + Math.floor(Math.random() * 20),
      mounted: false,
      scoreValue: 420,
    };
  }
  if (kind === 'viking_cosplayer') {
    return {
      ...base,
      id: nextUid('viking'),
      kind,
      name: 'VIKING COSPLAYER',
      isBoss: false,
      hp: 118,
      displayHp: 118,
      maxHp: 118,
      shieldHp: 28,
      maxShieldHp: 28,
      aiCooldown: 28,
      mounted: false,
      scoreValue: 650,
    };
  }
  if (kind === 'baron_flatpack') {
    return {
      ...base,
      id: nextUid('boss_baron'),
      kind: 'baron_flatpack',
      name: 'BARON VON FLATPACK',
      isBoss: true,
      hp: 540,
      displayHp: 540,
      maxHp: 540,
      shieldHp: 0,
      maxShieldHp: 0,
      aiCooldown: 40,
      mounted: false,
      scoreValue: 6000,
    };
  }
  if (kind === 'bavarian_bouncer') {
    return {
      ...base,
      id: nextUid('bouncer_de'),
      kind,
      name: 'BAVARIAN BOUNCER',
      isBoss: false,
      hp: 96,
      displayHp: 96,
      maxHp: 96,
      shieldHp: 0,
      maxShieldHp: 0,
      aiCooldown: 20 + Math.floor(Math.random() * 18),
      mounted: false,
      scoreValue: 480,
    };
  }
  if (kind === 'techno_raver') {
    return {
      ...base,
      id: nextUid('raver'),
      kind,
      name: 'BERLIN TECHNO RAVER',
      isBoss: false,
      hp: 74,
      displayHp: 74,
      maxHp: 74,
      shieldHp: 0,
      maxShieldHp: 0,
      aiCooldown: 15 + Math.floor(Math.random() * 16),
      mounted: false,
      scoreValue: 440,
    };
  }
  if (kind === 'pretzel_knight') {
    return {
      ...base,
      id: nextUid('pknight'),
      kind,
      name: 'PRETZEL KNIGHT',
      isBoss: false,
      hp: 128,
      displayHp: 128,
      maxHp: 128,
      shieldHp: 34,
      maxShieldHp: 34,
      aiCooldown: 26,
      mounted: false,
      scoreValue: 720,
    };
  }
  if (kind === 'mecha_klaus') {
    return {
      ...base,
      id: nextUid('boss_klaus'),
      kind: 'mecha_klaus',
      name: 'MECHA-KLAUS',
      isBoss: true,
      hp: 620,
      displayHp: 620,
      maxHp: 620,
      shieldHp: 0,
      maxShieldHp: 0,
      aiCooldown: 38,
      mounted: false,
      scoreValue: 8000,
    };
  }
  if (kind === 'tapas_chef') {
    return {
      ...base,
      id: nextUid('chef'),
      kind,
      name: 'CATALAN TAPAS CHEF',
      isBoss: false,
      hp: 108,
      displayHp: 108,
      maxHp: 108,
      shieldHp: 0,
      maxShieldHp: 0,
      aiCooldown: 18 + Math.floor(Math.random() * 18),
      mounted: false,
      scoreValue: 550,
    };
  }
  if (kind === 'flamenco_duelist') {
    return {
      ...base,
      id: nextUid('flamenco'),
      kind,
      name: 'FLAMENCO DUELIST',
      isBoss: false,
      hp: 86,
      displayHp: 86,
      maxHp: 86,
      shieldHp: 0,
      maxShieldHp: 0,
      aiCooldown: 14 + Math.floor(Math.random() * 15),
      mounted: false,
      scoreValue: 520,
    };
  }
  if (kind === 'mosaic_golem') {
    return {
      ...base,
      id: nextUid('golem'),
      kind,
      name: 'GAUDI MOSAIC GOLEM',
      isBoss: false,
      hp: 145,
      displayHp: 145,
      maxHp: 145,
      shieldHp: 42,
      maxShieldHp: 42,
      aiCooldown: 24,
      mounted: false,
      scoreValue: 850,
    };
  }
  if (kind === 'mastermind_boss') {
    return {
      ...base,
      id: nextUid('boss_jefe'),
      kind: 'mastermind_boss',
      name: 'EL JEFE SUPREMO',
      isBoss: true,
      hp: 760,
      displayHp: 760,
      maxHp: 760,
      shieldHp: 0,
      maxShieldHp: 0,
      aiCooldown: 34,
      mounted: false,
      scoreValue: 15000,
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
    enemy.stateDuration = 42;
    cb.playSound('riff');
    if (enemy.kind === 'mastermind_boss') {
      cb.spawnText(enemy.x, enemy.y, 130, 'SUPREME ASCENSION OVERDRIVE!!', '#ffd100', 1.4);
      cb.spawnParticles(enemy.x, enemy.y, 64, '#ffd100', 42, 6.6, true, 'spark');
      cb.spawnEnemy('flamenco_duelist', cameraMinX + 20, 238);
      cb.spawnEnemy('mosaic_golem', cameraMaxX - 20, 304);
    } else if (enemy.kind === 'mecha_klaus') {
      cb.spawnText(enemy.x, enemy.y, 126, 'OKTOBERFEST OVERDRIVE!!', '#ff9f1c', 1.35);
      cb.spawnParticles(enemy.x, enemy.y, 60, '#ff595e', 36, 6.2, true, 'spark');
      cb.spawnEnemy('techno_raver', cameraMinX + 20, 238);
      cb.spawnEnemy('bavarian_bouncer', cameraMaxX - 20, 304);
    } else if (enemy.kind === 'baron_flatpack') {
      cb.spawnText(enemy.x, enemy.y, 122, 'ALLEN-KEY OVERDRIVE!', '#4cc9f0', 1.32);
      cb.spawnParticles(enemy.x, enemy.y, 56, '#ffd100', 32, 5.8, true, 'lightning');
      cb.spawnEnemy('hygge_assassin', cameraMinX + 20, 238);
      cb.spawnEnemy('minimalist_thug', cameraMaxX - 20, 304);
    } else if (enemy.kind === 'big_tony') {
      cb.spawnText(enemy.x, enemy.y, 118, 'EXTRA CHEESE OVERDRIVE!', '#ff7b47', 1.3);
      cb.spawnParticles(enemy.x, enemy.y, 54, '#ff7b47', 30, 5.6, true, 'spark');
      cb.spawnEnemy('tracksuit_goon', cameraMinX + 20, 236);
      cb.spawnEnemy('dive_seagull', cameraMaxX - 20, 298);
    } else {
      cb.spawnText(enemy.x, enemy.y, 114, 'SUB-ZERO OVERDRIVE!', '#ff4d94', 1.3);
      cb.spawnParticles(enemy.x, enemy.y, 50, '#ff4d94', 28, 5.4, true, 'frost');
      cb.spawnEnemy('hipster_ninja', cameraMinX + 20, 236);
      cb.spawnEnemy('hipster_ninja', cameraMaxX - 20, 310);
    }
  }

  // Gravity applies to grounded enemies (or knocked-down seagulls)
  const flyingGull =
    enemy.kind === 'dive_seagull' &&
    enemy.state !== 'knockdown' &&
    enemy.state !== 'hurt';
  if (!flyingGull && (enemy.z > 0 || enemy.vz !== 0)) {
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
  if (enemy.kind === 'big_tony') {
    updateBigTonyBoss(enemy, target, aliveHeroes, cameraMinX, cameraMaxX, cb);
    return;
  }
  if (enemy.kind === 'baron_flatpack') {
    updateBaronFlatpackBoss(enemy, target, aliveHeroes, cameraMinX, cameraMaxX, cb);
    return;
  }
  if (enemy.kind === 'mecha_klaus') {
    updateMechaKlausBoss(enemy, target, aliveHeroes, cameraMinX, cameraMaxX, cb);
    return;
  }
  if (enemy.kind === 'mastermind_boss') {
    updateMastermindBoss(enemy, target, aliveHeroes, cameraMinX, cameraMaxX, cb);
    return;
  }
  if (enemy.kind === 'dive_seagull') {
    updateDiveSeagull(enemy, target, aliveHeroes, cameraMinX, cameraMaxX, cb);
    return;
  }

  if (enemy.state === 'windup') {
    enemy.stateFrame++;
    if (enemy.stateFrame >= enemy.stateDuration) {
      if (
        (enemy.kind === 'unicycle_bruiser' && enemy.mounted) ||
        enemy.kind === 'bouncer_bruiser' ||
        ((enemy.kind === 'viking_cosplayer' ||
          enemy.kind === 'pretzel_knight' ||
          enemy.kind === 'mosaic_golem') &&
          enemy.shieldHp > 0)
      ) {
        enemy.state = 'charge';
        enemy.stateFrame = 0;
        enemy.stateDuration = 32;
        enemy.vx =
          enemy.facing *
          (enemy.kind === 'bouncer_bruiser'
            ? 6.2
            : enemy.kind === 'viking_cosplayer' ||
                enemy.kind === 'pretzel_knight' ||
                enemy.kind === 'mosaic_golem'
              ? 6.8
              : 6.8);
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
          cb.damageHero(h, 17, enemy.facing * 5.6, true);
          enemy.hitDone = true;
        }
      }
    }
    if (enemy.stateFrame >= enemy.stateDuration) {
      enemy.state = 'approach';
      enemy.aiCooldown = 46;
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
            const heavyHit =
              enemy.kind === 'unicycle_bruiser' ||
              enemy.kind === 'viking_cosplayer' ||
              enemy.kind === 'minimalist_thug' ||
              enemy.kind === 'bavarian_bouncer' ||
              enemy.kind === 'pretzel_knight' ||
              enemy.kind === 'tapas_chef' ||
              enemy.kind === 'mosaic_golem';
            cb.damageHero(
              h,
              enemy.kind === 'mosaic_golem'
                ? 17
                : enemy.kind === 'pretzel_knight' || enemy.kind === 'tapas_chef'
                  ? 16
                  : enemy.kind === 'viking_cosplayer' || enemy.kind === 'bavarian_bouncer'
                    ? 15
                    : enemy.kind === 'unicycle_bruiser' || enemy.kind === 'flamenco_duelist'
                      ? 14
                      : enemy.kind === 'minimalist_thug' || enemy.kind === 'techno_raver'
                        ? 12
                        : enemy.kind === 'hygge_assassin'
                          ? 11
                          : 9,
              enemy.facing * (heavyHit ? 4.6 : 3.8),
              enemy.kind === 'unicycle_bruiser' ||
                enemy.kind === 'viking_cosplayer' ||
                enemy.kind === 'pretzel_knight' ||
                enemy.kind === 'bavarian_bouncer' ||
                enemy.kind === 'tapas_chef' ||
                enemy.kind === 'mosaic_golem'
            );
          }
        }
      }
    }
    if (enemy.stateFrame >= enemy.stateDuration) {
      enemy.state = 'approach';
      enemy.aiCooldown =
        enemy.kind === 'hipster_ninja' ||
        enemy.kind === 'hygge_assassin' ||
        enemy.kind === 'techno_raver' ||
        enemy.kind === 'flamenco_duelist'
          ? 28
          : 44;
    }
    return;
  }

  enemy.facing = dx >= 0 ? 1 : -1;
  const speed =
    enemy.kind === 'flamenco_duelist'
      ? 2.95
      : enemy.kind === 'techno_raver'
        ? 2.85
        : enemy.kind === 'hygge_assassin'
          ? 2.75
          : enemy.kind === 'hipster_ninja'
            ? 2.55
            : enemy.kind === 'tracksuit_goon' || enemy.kind === 'minimalist_thug'
              ? 2.38
              : enemy.kind === 'unicycle_bruiser' && enemy.mounted
                ? 2.3
                : enemy.kind === 'bavarian_bouncer' || enemy.kind === 'tapas_chef'
                  ? 2.1
                  : enemy.kind === 'viking_cosplayer' ||
                      enemy.kind === 'pretzel_knight' ||
                      enemy.kind === 'mosaic_golem'
                    ? 2.0
                    : enemy.kind === 'bouncer_bruiser'
                      ? 1.75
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
    const canCharge =
      ((enemy.kind === 'unicycle_bruiser' && enemy.mounted) ||
        enemy.kind === 'bouncer_bruiser' ||
        ((enemy.kind === 'viking_cosplayer' ||
          enemy.kind === 'pretzel_knight' ||
          enemy.kind === 'mosaic_golem') &&
          enemy.shieldHp > 0)) &&
      Math.abs(dx) < 245 &&
      Math.abs(dx) > 74;

    if (canMelee || canRanged || canCharge) {
      enemy.state = 'windup';
      enemy.stateFrame = 0;
      enemy.stateDuration = canCharge ? 24 : 15;
    }
  }

  clampEnemyBounds(enemy, cameraMinX - 64, cameraMaxX + 64);
}

function updateDiveSeagull(
  gull: EnemyEntity,
  target: HeroEntity,
  heroes: HeroEntity[],
  cameraMinX: number,
  cameraMaxX: number,
  cb: EnemyCallbacks
): void {
  const dx = target.x - gull.x;
  const dy = target.y - gull.y;

  if (gull.state === 'windup') {
    gull.stateFrame++;
    gull.z += (68 - gull.z) * 0.14;
    if (gull.stateFrame >= gull.stateDuration) {
      gull.state = 'charge';
      gull.stateFrame = 0;
      gull.stateDuration = 28;
      gull.vx = gull.facing * 7.2;
      gull.hitDone = false;
      cb.spawnText(gull.x, gull.y, gull.z + 34, 'SQUAWK!', '#ffe066', 0.85);
    }
    return;
  }

  if (gull.state === 'charge') {
    gull.stateFrame++;
    gull.x += gull.vx;
    const prog = gull.stateFrame / Math.max(1, gull.stateDuration);
    // Swoop down to player chest height mid-dive, then climb back up!
    gull.z = Math.max(10, 62 - Math.sin(prog * Math.PI) * 52);
    if (!gull.hitDone && gull.z < 36) {
      for (const h of heroes) {
        if (Math.abs(h.x - gull.x) < 34 && Math.abs(h.y - gull.y) < HIT_DEPTH_TOLERANCE) {
          cb.damageHero(h, 11, gull.facing * 4.4, false);
          gull.hitDone = true;
        }
      }
    }
    if (gull.stateFrame >= gull.stateDuration) {
      gull.state = 'approach';
      gull.vx = 0;
      gull.aiCooldown = 44;
    }
    clampEnemyBounds(gull, cameraMinX - 24, cameraMaxX + 24);
    return;
  }

  // Hover smoothly above lane and line up diagonal dive-bombs!
  gull.facing = dx >= 0 ? 1 : -1;
  gull.z += (54 + Math.sin(gull.x * 0.05) * 6 - gull.z) * 0.12;
  const targetDist = 115;
  if (Math.abs(dx) > targetDist) gull.x += Math.sign(dx) * 2.8;
  else if (Math.abs(dx) < 75) gull.x -= Math.sign(dx || 1) * 1.9;
  if (Math.abs(dy) > 8) gull.y += Math.sign(dy) * 2.1;

  if (gull.aiCooldown === 0 && Math.abs(dy) < 22 && Math.abs(dx) < 210) {
    gull.state = 'windup';
    gull.stateFrame = 0;
    gull.stateDuration = 18;
  }
  clampEnemyBounds(gull, cameraMinX - 48, cameraMaxX + 48);
}

function updateBigTonyBoss(
  boss: EnemyEntity,
  target: HeroEntity,
  heroes: HeroEntity[],
  cameraMinX: number,
  cameraMaxX: number,
  cb: EnemyCallbacks
): void {
  const dx = target.x - boss.x;
  const dy = target.y - boss.y;
  const speedMult = boss.phase === 2 ? 1.26 : 1.0;

  if (boss.state === 'windup') {
    boss.stateFrame++;
    if (boss.stateFrame >= boss.stateDuration) {
      const pattern = boss.attackPattern % 3;
      boss.attackPattern++;
      boss.hitDone = false;

      if (pattern === 0) {
        // Pattern 0: FLAMING PIZZA PEEL SWEEPING CLEAVE!
        boss.state = 'charge';
        boss.stateFrame = 0;
        boss.stateDuration = 28;
        boss.vx = boss.facing * (7.2 * speedMult);
        cb.spawnText(boss.x, boss.y, 114, 'FLAMING PEEL!', '#ff7b47', 1.1);
      } else if (pattern === 1) {
        // Pattern 1: TWO-SLICES EXPRESS — blazing spinning pepperoni pizza discs!
        boss.state = 'attack';
        boss.stateFrame = 0;
        boss.stateDuration = 28;
        cb.spawnText(boss.x, boss.y, 114, 'TWO-SLICES EXPRESS!', '#ffe066', 1.1);
        const spreads = boss.phase === 2 ? [-1, 0, 1] : [-0.6, 0.6];
        spreads.forEach((spread) => {
          const sx = boss.x + boss.facing * 32;
          cb.spawnProjectile({
            id: nextUid('pizza'),
            kind: 'pizza_disc',
            owner: 'enemy',
            ownerId: boss.id,
            x: sx,
            y: boss.y,
            z: 52,
            prevX: sx,
            prevY: boss.y,
            prevZ: 52,
            vx: boss.facing * (7.2 * speedMult),
            vy: spread * 1.6,
            vz: 0,
            radius: 16,
            damage: 14,
            piercing: false,
            breaksShield: false,
            knockdown: false,
            life: 84,
            maxLife: 84,
            hitIds: new Set(),
            spinAngle: 0,
          });
        });
        cb.playSound('keg' as 'heavy');
      } else {
        // Pattern 2: BRICK-OVEN SHOCKWAVE SLAM!
        boss.state = 'special';
        boss.stateFrame = 0;
        boss.stateDuration = 34;
        cb.playSound('suplex');
        cb.spawnText(boss.x, boss.y, 118, 'BRICK OVEN BLAST!', '#ff595e', 1.18);
        cb.spawnParticles(boss.x, boss.y, 44, '#ff7b47', 28, 5.6, true, 'spark');
        for (const h of heroes) {
          if (Math.abs(h.x - boss.x) < 112 && Math.abs(h.y - boss.y) < 48) {
            cb.damageHero(h, 17, Math.sign(h.x - boss.x || 1) * 6.4, true);
          }
        }
      }
    }
    return;
  }

  if (boss.state === 'charge') {
    boss.stateFrame++;
    boss.x += boss.vx;
    boss.vx *= 0.94;
    if (boss.stateFrame % 3 === 0) {
      cb.spawnParticles(boss.x + boss.facing * 26, boss.y, 38, '#ff7b47', 4, 2.8, true, 'spark');
    }
    if (!boss.hitDone && boss.stateFrame >= 6 && boss.stateFrame <= 20) {
      for (const h of heroes) {
        if (Math.abs(h.x - (boss.x + boss.facing * 32)) < 54 && Math.abs(h.y - boss.y) < HIT_DEPTH_TOLERANCE + 6) {
          cb.damageHero(h, 18, boss.facing * 6.8, true);
          boss.hitDone = true;
        }
      }
    }
    if (boss.stateFrame >= boss.stateDuration) {
      boss.state = 'approach';
      boss.vx = 0;
      boss.aiCooldown = boss.phase === 2 ? 30 : 46;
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
  const moveSpd = 2.1 * speedMult;
  if (Math.abs(dx) > 96) boss.x += Math.sign(dx) * moveSpd;
  else if (Math.abs(dx) < 58) boss.x -= Math.sign(dx || 1) * (moveSpd * 0.6);
  if (Math.abs(dy) > 10) boss.y += Math.sign(dy) * (moveSpd * 0.8);

  if (boss.aiCooldown === 0 && Math.abs(dy) < 28) {
    boss.state = 'windup';
    boss.stateFrame = 0;
    boss.stateDuration = boss.phase === 2 ? 18 : 26;
  }

  clampEnemyBounds(boss, cameraMinX + 24, cameraMaxX - 24);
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

function updateBaronFlatpackBoss(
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
        // Pattern 0: ALLEN-KEY HAMMER SLAM LUNGE!
        boss.state = 'charge';
        boss.stateFrame = 0;
        boss.stateDuration = 28;
        boss.vx = boss.facing * (7.5 * speedMult);
        cb.spawnText(boss.x, boss.y, 120, 'ALLEN-KEY SLAM!', '#4cc9f0', 1.12);
      } else if (pattern === 1) {
        // Pattern 1: HEX-BOLT BARRAGE — spinning chrome/gold flatpack hex bolts!
        boss.state = 'attack';
        boss.stateFrame = 0;
        boss.stateDuration = 28;
        cb.spawnText(boss.x, boss.y, 120, 'HEX-BOLT BARRAGE!', '#ffd100', 1.12);
        const spreads = boss.phase === 2 ? [-1.1, 0, 1.1] : [-0.65, 0.65];
        spreads.forEach((spread) => {
          const sx = boss.x + boss.facing * 32;
          cb.spawnProjectile({
            id: nextUid('bolt'),
            kind: 'flatpack_bolt',
            owner: 'enemy',
            ownerId: boss.id,
            x: sx,
            y: boss.y,
            z: 52,
            prevX: sx,
            prevY: boss.y,
            prevZ: 52,
            vx: boss.facing * (7.6 * speedMult),
            vy: spread * 1.6,
            vz: 0,
            radius: 15,
            damage: 15,
            piercing: false,
            breaksShield: false,
            knockdown: false,
            life: 84,
            maxLife: 84,
            hitIds: new Set(),
            spinAngle: 0,
          });
        });
        cb.playSound('heavy');
      } else {
        // Pattern 2: FLATPACK QUAKE — radial electric hammer shockwave!
        boss.state = 'special';
        boss.stateFrame = 0;
        boss.stateDuration = 34;
        cb.playSound('suplex');
        cb.spawnText(boss.x, boss.y, 122, 'FLATPACK QUAKE!', '#ffd100', 1.2);
        cb.spawnParticles(boss.x, boss.y, 46, '#4cc9f0', 30, 5.8, true, 'lightning');
        for (const h of heroes) {
          if (Math.abs(h.x - boss.x) < 120 && Math.abs(h.y - boss.y) < 52) {
            cb.damageHero(h, 19, Math.sign(h.x - boss.x || 1) * 6.8, true);
          }
        }
      }
    }
    return;
  }

  if (boss.state === 'charge') {
    boss.stateFrame++;
    boss.x += boss.vx;
    boss.vx *= 0.94;
    if (boss.stateFrame % 3 === 0) {
      cb.spawnParticles(boss.x + boss.facing * 26, boss.y, 40, '#ffd100', 4, 2.8, true, 'lightning');
    }
    if (!boss.hitDone && boss.stateFrame >= 6 && boss.stateFrame <= 20) {
      for (const h of heroes) {
        if (Math.abs(h.x - (boss.x + boss.facing * 32)) < 56 && Math.abs(h.y - boss.y) < HIT_DEPTH_TOLERANCE + 6) {
          cb.damageHero(h, 19, boss.facing * 7.0, true);
          boss.hitDone = true;
        }
      }
    }
    if (boss.stateFrame >= boss.stateDuration) {
      boss.state = 'approach';
      boss.vx = 0;
      boss.aiCooldown = boss.phase === 2 ? 28 : 44;
    }
    clampEnemyBounds(boss, cameraMinX + 24, cameraMaxX - 24);
    return;
  }

  if (boss.state === 'attack' || boss.state === 'special') {
    boss.stateFrame++;
    if (boss.stateFrame >= boss.stateDuration) {
      boss.state = 'approach';
      boss.aiCooldown = boss.phase === 2 ? 28 : 44;
    }
    return;
  }

  boss.facing = dx >= 0 ? 1 : -1;
  const moveSpd = 2.25 * speedMult;
  if (Math.abs(dx) > 96) boss.x += Math.sign(dx) * moveSpd;
  else if (Math.abs(dx) < 58) boss.x -= Math.sign(dx || 1) * (moveSpd * 0.6);
  if (Math.abs(dy) > 10) boss.y += Math.sign(dy) * (moveSpd * 0.8);

  if (boss.aiCooldown === 0 && Math.abs(dy) < 28) {
    boss.state = 'windup';
    boss.stateFrame = 0;
    boss.stateDuration = boss.phase === 2 ? 17 : 25;
  }

  clampEnemyBounds(boss, cameraMinX + 24, cameraMaxX - 24);
}

function updateMechaKlausBoss(
  boss: EnemyEntity,
  target: HeroEntity,
  heroes: HeroEntity[],
  cameraMinX: number,
  cameraMaxX: number,
  cb: EnemyCallbacks
): void {
  const dx = target.x - boss.x;
  const dy = target.y - boss.y;
  const speedMult = boss.phase === 2 ? 1.3 : 1.0;

  if (boss.state === 'windup') {
    boss.stateFrame++;
    if (boss.stateFrame >= boss.stateDuration) {
      const pattern = boss.attackPattern % 3;
      boss.attackPattern++;
      boss.hitDone = false;

      if (pattern === 0) {
        // Pattern 0: ROCKET PISTON SLAM LUNGE!
        boss.state = 'charge';
        boss.stateFrame = 0;
        boss.stateDuration = 28;
        boss.vx = boss.facing * (8.0 * speedMult);
        cb.spawnText(boss.x, boss.y, 124, 'ROCKET PISTON SLAM!', '#ff9f1c', 1.15);
      } else if (pattern === 1) {
        // Pattern 1: PRESSURIZED KEG BARRAGE — blazing copper brewery kegs!
        boss.state = 'attack';
        boss.stateFrame = 0;
        boss.stateDuration = 28;
        cb.spawnText(boss.x, boss.y, 124, 'PRESSURIZED KEG BARRAGE!', '#ffe066', 1.12);
        const spreads = boss.phase === 2 ? [-1.1, 0, 1.1] : [-0.65, 0.65];
        spreads.forEach((spread) => {
          const sx = boss.x + boss.facing * 34;
          cb.spawnProjectile({
            id: nextUid('kkeg'),
            kind: 'klaus_keg',
            owner: 'enemy',
            ownerId: boss.id,
            x: sx,
            y: boss.y,
            z: 52,
            prevX: sx,
            prevY: boss.y,
            prevZ: 52,
            vx: boss.facing * (7.8 * speedMult),
            vy: spread * 1.65,
            vz: 0,
            radius: 16,
            damage: 16,
            piercing: false,
            breaksShield: false,
            knockdown: true,
            life: 84,
            maxLife: 84,
            hitIds: new Set(),
            spinAngle: 0,
          });
        });
        cb.playSound('heavy');
      } else {
        // Pattern 2: IRON BREWERY QUAKE — radial steam & rocket shockwave!
        boss.state = 'special';
        boss.stateFrame = 0;
        boss.stateDuration = 34;
        cb.playSound('suplex');
        cb.spawnText(boss.x, boss.y, 126, 'IRON BREWERY QUAKE!', '#ff595e', 1.22);
        cb.spawnParticles(boss.x, boss.y, 48, '#ff9f1c', 34, 6.0, true, 'spark');
        for (const h of heroes) {
          if (Math.abs(h.x - boss.x) < 126 && Math.abs(h.y - boss.y) < 54) {
            cb.damageHero(h, 21, Math.sign(h.x - boss.x || 1) * 7.2, true);
          }
        }
      }
    }
    return;
  }

  if (boss.state === 'charge') {
    boss.stateFrame++;
    boss.x += boss.vx;
    boss.vx *= 0.94;
    if (boss.stateFrame % 3 === 0) {
      cb.spawnParticles(boss.x - boss.facing * 26, boss.y, 44, '#ff9f1c', 5, 3.0, true, 'spark');
    }
    if (!boss.hitDone && boss.stateFrame >= 6 && boss.stateFrame <= 20) {
      for (const h of heroes) {
        if (Math.abs(h.x - (boss.x + boss.facing * 34)) < 58 && Math.abs(h.y - boss.y) < HIT_DEPTH_TOLERANCE + 6) {
          cb.damageHero(h, 21, boss.facing * 7.2, true);
          boss.hitDone = true;
        }
      }
    }
    if (boss.stateFrame >= boss.stateDuration) {
      boss.state = 'approach';
      boss.vx = 0;
      boss.aiCooldown = boss.phase === 2 ? 26 : 42;
    }
    clampEnemyBounds(boss, cameraMinX + 24, cameraMaxX - 24);
    return;
  }

  if (boss.state === 'attack' || boss.state === 'special') {
    boss.stateFrame++;
    if (boss.stateFrame >= boss.stateDuration) {
      boss.state = 'approach';
      boss.aiCooldown = boss.phase === 2 ? 26 : 42;
    }
    return;
  }

  boss.facing = dx >= 0 ? 1 : -1;
  const moveSpd = 2.3 * speedMult;
  if (Math.abs(dx) > 96) boss.x += Math.sign(dx) * moveSpd;
  else if (Math.abs(dx) < 58) boss.x -= Math.sign(dx || 1) * (moveSpd * 0.6);
  if (Math.abs(dy) > 10) boss.y += Math.sign(dy) * (moveSpd * 0.8);

  if (boss.aiCooldown === 0 && Math.abs(dy) < 28) {
    boss.state = 'windup';
    boss.stateFrame = 0;
    boss.stateDuration = boss.phase === 2 ? 16 : 24;
  }

  clampEnemyBounds(boss, cameraMinX + 24, cameraMaxX - 24);
}

function updateMastermindBoss(
  boss: EnemyEntity,
  target: HeroEntity,
  heroes: HeroEntity[],
  cameraMinX: number,
  cameraMaxX: number,
  cb: EnemyCallbacks
): void {
  const dx = target.x - boss.x;
  const dy = target.y - boss.y;
  const speedMult = boss.phase === 2 ? 1.32 : 1.0;

  if (boss.state === 'windup') {
    boss.stateFrame++;
    if (boss.stateFrame >= boss.stateDuration) {
      const pattern = boss.attackPattern % 3;
      boss.attackPattern++;
      boss.hitDone = false;

      if (pattern === 0) {
        // Pattern 0: SCEPTER JUDGMENT SLAM LUNGE!
        boss.state = 'charge';
        boss.stateFrame = 0;
        boss.stateDuration = 28;
        boss.vx = boss.facing * (8.4 * speedMult);
        cb.spawnText(boss.x, boss.y, 128, 'SCEPTER JUDGMENT!', '#ffd100', 1.18);
      } else if (pattern === 1) {
        // Pattern 1: RED-TAPE SEAL BARRAGE — spinning crimson & gold bureaucratic wax seals!
        boss.state = 'attack';
        boss.stateFrame = 0;
        boss.stateDuration = 28;
        cb.spawnText(boss.x, boss.y, 128, 'RED-TAPE SEAL BARRAGE!', '#ff595e', 1.15);
        const spreads = boss.phase === 2 ? [-1.2, -0.4, 0.4, 1.2] : [-0.8, 0, 0.8];
        spreads.forEach((spread) => {
          const sx = boss.x + boss.facing * 36;
          cb.spawnProjectile({
            id: nextUid('seal'),
            kind: 'bureaucracy_seal',
            owner: 'enemy',
            ownerId: boss.id,
            x: sx,
            y: boss.y,
            z: 54,
            prevX: sx,
            prevY: boss.y,
            prevZ: 54,
            vx: boss.facing * (8.0 * speedMult),
            vy: spread * 1.55,
            vz: 0,
            radius: 16,
            damage: 17,
            piercing: false,
            breaksShield: false,
            knockdown: true,
            life: 86,
            maxLife: 86,
            hitIds: new Set(),
            spinAngle: 0,
          });
        });
        cb.playSound('heavy');
      } else {
        // Pattern 2: EXECUTIVE VETO NOVA — radial golden-crimson solar shockwave!
        boss.state = 'special';
        boss.stateFrame = 0;
        boss.stateDuration = 34;
        cb.playSound('suplex');
        cb.spawnText(boss.x, boss.y, 130, 'EXECUTIVE VETO NOVA!!', '#ffd100', 1.25);
        cb.spawnParticles(boss.x, boss.y, 50, '#ffd100', 24, 6.2, true, 'spark');
        cb.spawnParticles(boss.x, boss.y, 46, '#ff4d6d', 18, 5.4, true, 'lightning');
        for (const h of heroes) {
          if (Math.abs(h.x - boss.x) < 134 && Math.abs(h.y - boss.y) < 56) {
            cb.damageHero(h, 22, Math.sign(h.x - boss.x || 1) * 7.6, true);
          }
        }
      }
    }
    return;
  }

  if (boss.state === 'charge') {
    boss.stateFrame++;
    boss.x += boss.vx;
    boss.vx *= 0.94;
    if (boss.stateFrame % 3 === 0) {
      cb.spawnParticles(boss.x - boss.facing * 26, boss.y, 46, '#ffd100', 5, 3.2, true, 'spark');
    }
    if (!boss.hitDone && boss.stateFrame >= 6 && boss.stateFrame <= 20) {
      for (const h of heroes) {
        if (Math.abs(h.x - (boss.x + boss.facing * 36)) < 60 && Math.abs(h.y - boss.y) < HIT_DEPTH_TOLERANCE + 6) {
          cb.damageHero(h, 22, boss.facing * 7.4, true);
          boss.hitDone = true;
        }
      }
    }
    if (boss.stateFrame >= boss.stateDuration) {
      boss.state = 'approach';
      boss.vx = 0;
      boss.aiCooldown = boss.phase === 2 ? 24 : 40;
    }
    clampEnemyBounds(boss, cameraMinX + 24, cameraMaxX - 24);
    return;
  }

  if (boss.state === 'attack' || boss.state === 'special') {
    boss.stateFrame++;
    if (boss.stateFrame >= boss.stateDuration) {
      boss.state = 'approach';
      boss.aiCooldown = boss.phase === 2 ? 24 : 40;
    }
    return;
  }

  boss.facing = dx >= 0 ? 1 : -1;
  const moveSpd = 2.4 * speedMult;
  if (Math.abs(dx) > 98) boss.x += Math.sign(dx) * moveSpd;
  else if (Math.abs(dx) < 58) boss.x -= Math.sign(dx || 1) * (moveSpd * 0.62);
  if (Math.abs(dy) > 10) boss.y += Math.sign(dy) * (moveSpd * 0.82);

  if (boss.aiCooldown === 0 && Math.abs(dy) < 28) {
    boss.state = 'windup';
    boss.stateFrame = 0;
    boss.stateDuration = boss.phase === 2 ? 15 : 23;
  }

  clampEnemyBounds(boss, cameraMinX + 24, cameraMaxX - 24);
}

function clampEnemyBounds(enemy: EnemyEntity, minX: number, maxX: number): void {
  enemy.x = Math.max(minX, Math.min(maxX, enemy.x));
  enemy.y = Math.max(LANE_MIN_Y, Math.min(LANE_MAX_Y, enemy.y));
}
