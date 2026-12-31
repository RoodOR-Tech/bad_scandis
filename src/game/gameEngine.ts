import { SoundEngine } from '../audio/soundEngine';
import {
  GRAVITY,
  HIT_DEPTH_TOLERANCE,
  HITSTOP,
  LANE_MAX_Y,
  LANE_MIN_Y,
  MAX_OVERDRIVE,
  SCREEN_H,
  SCREEN_W,
  STAGE_1_WIDTH,
} from '../engine/constants';
import { InputManager } from '../engine/input';
import {
  ArenaLock,
  DestructibleProp,
  EBikeJoustState,
  EnemyEntity,
  EnemyKind,
  FloatingText,
  GamePhase,
  HeroEntity,
  HeroId,
  LightSource,
  Particle,
  PickupItem,
  PickupKind,
  PlayMode,
  Projectile,
  ScooterHazard,
} from '../engine/types';
import { ActorRenderer } from '../render/actorRenderer';
import { HudRenderer } from '../render/hudRenderer';
import { PortlandRenderer } from '../render/portlandRenderer';
import { SpriteSheetRegistry } from '../render/spriteRegistry';
import {
  createEBikeJoustState,
  renderEBikeJoust,
  updateEBikeJoust,
} from './ebikeJoust';
import { createEnemy, updateEnemy } from './enemySystem';
import {
  CombatCallbacks,
  computeAIHeroInput,
  createHero,
  nextUid,
  updateHero,
} from './heroSystem';
import { createStage1Locks, createStage1Props } from './stage1Data';

export class BadScandisGame {
  public readonly sprites = new SpriteSheetRegistry();
  private readonly portland = new PortlandRenderer();
  private readonly actors = new ActorRenderer(this.sprites);
  private readonly hud = new HudRenderer();

  public phase: GamePhase = 'title';
  public paused = false;
  public tick = 0;

  // Menu selections
  private titleIndex = 0;
  private selectedHero: HeroId = 'odin';
  private playMode: PlayMode = '1p_duo';
  private menuNavCooldown = 0;

  // Stage 1 world state
  private cameraX = 0;
  private hitStopFrames = 0;
  private shakeFrames = 0;
  private shakeIntensity = 0;

  public heroes: HeroEntity[] = [];
  public enemies: EnemyEntity[] = [];
  public projectiles: Projectile[] = [];
  public props: DestructibleProp[] = [];
  public pickups: PickupItem[] = [];
  public scooters: ScooterHazard[] = [];
  public particles: Particle[] = [];
  public texts: FloatingText[] = [];
  private locks: ArenaLock[] = [];

  private bannerText = '';
  private bannerTimer = 0;
  private scooterTimer = 320;
  private stageClearDelay = 0;

  private ebikeState: EBikeJoustState | null = null;
  private totalStageScore = 0;

  constructor(
    private readonly ctx: CanvasRenderingContext2D,
    private readonly input: InputManager,
    public readonly sound: SoundEngine
  ) {}

  public startStage1(): void {
    this.phase = 'stage1';
    this.paused = false;
    this.cameraX = 0;
    this.hitStopFrames = 0;
    this.shakeFrames = 0;
    this.enemies = [];
    this.projectiles = [];
    this.pickups = [];
    this.scooters = [];
    this.particles = [];
    this.texts = [];
    this.locks = createStage1Locks();
    this.props = createStage1Props();
    this.scooterTimer = 260;
    this.stageClearDelay = 0;
    this.totalStageScore = 0;

    const p2Hero: HeroId = this.selectedHero === 'odin' ? 'ant' : 'odin';
    this.input.setTwoPlayerKeyboard(this.playMode === '2p_local');

    if (this.playMode === '1p_solo') {
      this.heroes = [createHero(0, this.selectedHero, false, 110, 206)];
    } else if (this.playMode === '1p_duo') {
      this.heroes = [
        createHero(0, this.selectedHero, false, 115, 194),
        createHero(1, p2Hero, true, 78, 224),
      ];
    } else {
      this.heroes = [
        createHero(0, this.selectedHero, false, 115, 194),
        createHero(1, p2Hero, false, 78, 224),
      ];
    }

    // Immediate opening street encounter so action starts within 2 seconds!
    this.enemies.push(createEnemy('hipster_ninja', 360, 190));
    this.enemies.push(createEnemy('hipster_ninja', 425, 222));

    this.bannerText = 'STAGE 1: PORTLAND — RAIN, COFFEE & CHAOS';
    this.bannerTimer = 170;
    this.sound.playTheme('portland');
  }

  public startEBikeJoust(): void {
    this.phase = 'ebike_joust';
    this.paused = false;
    this.projectiles = [];
    this.particles = [];
    this.texts = [];
    this.ebikeState = createEBikeJoustState();
    this.sound.playTheme('ebike');
  }

  public handleCanvasPointer(lx: number, ly: number): void {
    this.sound.unlock();
    if (this.phase === 'title') {
      if (ly >= 160 && ly < 188) {
        this.titleIndex = 0;
        this.sound.playMenuBlip(true);
        this.phase = 'select';
        this.menuNavCooldown = 10;
      } else if (ly >= 188 && ly <= 216) {
        this.titleIndex = 1;
        this.sound.playMenuBlip(true);
        this.startEBikeJoust();
      }
      return;
    }

    if (this.phase === 'select') {
      // Hero cards (y: 42..176)
      if (ly >= 42 && ly <= 176) {
        if (lx >= 24 && lx <= 232) {
          this.selectedHero = 'odin';
          this.sound.playMenuBlip(false);
        } else if (lx >= 248 && lx <= 456) {
          this.selectedHero = 'ant';
          this.sound.playMenuBlip(false);
        }
        return;
      }
      // Co-op mode buttons (y: 200..226)
      if (ly >= 198 && ly <= 228) {
        if (lx >= 46 && lx <= 168) {
          this.playMode = '1p_duo';
          this.sound.playMenuBlip(false);
        } else if (lx >= 180 && lx <= 302) {
          this.playMode = '1p_solo';
          this.sound.playMenuBlip(false);
        } else if (lx >= 314 && lx <= 436) {
          this.playMode = '2p_local';
          this.sound.playMenuBlip(false);
        }
        return;
      }
      // Bottom Start prompt
      if (ly > 232) {
        this.sound.playMenuBlip(true);
        this.startStage1();
      }
      return;
    }

    if (this.phase === 'stage_clear' || this.phase === 'game_over') {
      this.sound.playMenuBlip(true);
      this.phase = 'title';
      this.menuNavCooldown = 14;
    }
  }

  public fixedUpdate(): void {
    this.tick++;
    this.input.poll();
    if (this.menuNavCooldown > 0) this.menuNavCooldown--;

    const p1 = this.input.getInput(0);
    const p2 = this.input.getInput(1);

    // Unlock Web Audio on first user input
    if (this.input.anyKeyOrPress()) {
      this.sound.unlock();
    }

    if (this.phase === 'title') {
      this.sound.playTheme('title');
      if (p1.upPressed || p1.downPressed || (this.menuNavCooldown === 0 && Math.abs(p1.moveY) > 0.5)) {
        this.titleIndex = this.titleIndex === 0 ? 1 : 0;
        this.menuNavCooldown = 14;
        this.sound.playMenuBlip(false);
      }
      if (p1.confirmPressed) {
        this.sound.playMenuBlip(true);
        if (this.titleIndex === 0) {
          this.phase = 'select';
          this.menuNavCooldown = 10;
        } else {
          this.startEBikeJoust();
        }
      }
      return;
    }

    if (this.phase === 'select') {
      if (p1.leftPressed || p1.rightPressed || (this.menuNavCooldown === 0 && Math.abs(p1.moveX) > 0.5)) {
        this.selectedHero = this.selectedHero === 'odin' ? 'ant' : 'odin';
        this.menuNavCooldown = 14;
        this.sound.playMenuBlip(false);
      } else if (p1.upPressed || p1.downPressed || (this.menuNavCooldown === 0 && Math.abs(p1.moveY) > 0.5)) {
        const modes: PlayMode[] = ['1p_duo', '1p_solo', '2p_local'];
        const dir = p1.downPressed || p1.moveY > 0 ? 1 : -1;
        const next = (modes.indexOf(this.playMode) + dir + modes.length) % modes.length;
        this.playMode = modes[next];
        this.menuNavCooldown = 14;
        this.sound.playMenuBlip(false);
      }
      if (p1.backPressed) {
        this.phase = 'title';
        this.sound.playMenuBlip(false);
        return;
      }
      if (p1.confirmPressed && this.menuNavCooldown === 0) {
        this.sound.playMenuBlip(true);
        this.startStage1();
      }
      return;
    }

    if (this.phase === 'stage_clear' || this.phase === 'game_over') {
      if (p1.confirmPressed && this.menuNavCooldown === 0) {
        this.sound.playMenuBlip(true);
        this.phase = 'title';
        this.menuNavCooldown = 18;
      }
      return;
    }

    // Pause toggle during active gameplay
    if (p1.pausePressed || p2.pausePressed) {
      this.paused = !this.paused;
      this.sound.playMenuBlip(false);
      return;
    }
    if (this.paused) {
      if (p1.backPressed) {
        this.paused = false;
        this.phase = 'title';
      }
      return;
    }

    // Intentional Arcade Hit-Stop freeze frames!
    if (this.hitStopFrames > 0) {
      this.hitStopFrames--;
      return;
    }
    if (this.shakeFrames > 0) {
      this.shakeFrames--;
    }

    if (this.phase === 'ebike_joust' && this.ebikeState) {
      this.updateParticlesAndTexts();
      const result = updateEBikeJoust(
        this.ebikeState,
        p1,
        p2,
        this.projectiles,
        {
          spawnProjectile: (pr) => this.projectiles.push(pr),
          spawnParticles: (x, y, z, col, count, spd, glow) =>
            this.spawnParticles(x, y, z, col, count, spd, glow),
          spawnText: (x, y, z, text, col, scale) =>
            this.spawnText(x, y, z, text, col, scale),
          triggerHitStop: (f, s) => this.triggerHitStop(f, s),
          playSound: (s) => this.playMappedSfx(s),
        }
      );
      if (result === 'clear') {
        this.totalStageScore += this.ebikeState.score;
        this.phase = 'stage_clear';
        this.menuNavCooldown = 30;
        this.sound.playTheme('victory');
      } else if (result === 'failed') {
        this.phase = 'game_over';
        this.menuNavCooldown = 30;
        this.sound.playTheme('title');
      }
      return;
    }

    // --- STAGE 1: PORTLAND FIXED 60 HZ SIMULATION ---
    this.updateStage1(p1, p2);
  }

  private updateStage1(p1: ReturnType<InputManager['getInput']>, p2: ReturnType<InputManager['getInput']>): void {
    if (this.bannerTimer > 0) this.bannerTimer--;

    const activeLock = this.locks.find((l) => l.active && !l.cleared);

    // Trigger next arena lock as players advance
    const leadX = Math.max(...this.heroes.filter((h) => h.action !== 'ko').map((h) => h.x), 0);
    if (!activeLock) {
      for (const lock of this.locks) {
        if (!lock.cleared && leadX >= lock.triggerX) {
          lock.active = true;
          this.bannerText = lock.bannerText;
          this.bannerTimer = 150;
          this.spawnLockWave(lock);
          if (lock.id === 'lock_boss') {
            this.sound.playTheme('boss');
          }
          break;
        }
      }
    }

    // Smooth camera belt-scroll tracking
    const targetCamX = activeLock
      ? activeLock.cameraX
      : Math.max(this.cameraX, Math.min(STAGE_1_WIDTH - SCREEN_W, leadX - 180));
    this.cameraX += (targetCamX - this.cameraX) * 0.14;
    if (Math.abs(targetCamX - this.cameraX) < 0.5) this.cameraX = targetCamX;

    const camMinX = this.cameraX + 16;
    const camMaxX = this.cameraX + SCREEN_W - 16;

    const combatCb: CombatCallbacks = {
      spawnProjectile: (pr) => this.projectiles.push(pr),
      spawnParticles: (x, y, z, col, count, spd, glow) =>
        this.spawnParticles(x, y, z, col, count, spd, glow),
      spawnText: (x, y, z, text, col, scale) =>
        this.spawnText(x, y, z, text, col, scale),
      damageEnemy: (e, h, dmg, kbx, lz, brk, frz) =>
        this.damageEnemy(e, h, dmg, kbx, lz, brk, frz),
      damageProp: (pr, h, dmg) => this.damageProp(pr, h, dmg),
      triggerHitStop: (f, s) => this.triggerHitStop(f, s),
      playSound: (s) => this.playMappedSfx(s),
    };

    // Update Heroes
    for (const hero of this.heroes) {
      const heroInput = hero.isAI
        ? computeAIHeroInput(
            hero,
            this.heroes.find((h) => h.id !== hero.id && h.action !== 'ko'),
            this.enemies,
            this.tick
          )
        : hero.slot === 0
          ? p1
          : p2;
      updateHero(hero, heroInput, this.enemies, this.props, this.cameraX, camMinX, camMaxX, combatCb);
    }

    // Update Enemies
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      updateEnemy(enemy, this.heroes, this.cameraX, this.cameraX + SCREEN_W, {
        damageHero: (h, dmg, kbx, kd) => this.damageHero(h, dmg, kbx, kd),
        spawnProjectile: (pr) => this.projectiles.push(pr),
        spawnEnemy: (kind, x, y) => this.enemies.push(createEnemy(kind, x, y)),
        spawnParticles: (x, y, z, col, count, spd, glow) =>
          this.spawnParticles(x, y, z, col, count, spd, glow),
        spawnText: (x, y, z, text, col, scale) =>
          this.spawnText(x, y, z, text, col, scale),
        playSound: (s) => this.playMappedSfx(s),
      });

      if (enemy.state === 'dead' && enemy.stateFrame > 38) {
        this.enemies.splice(i, 1);
      }
    }

    // Advance arena lock waves or clear lock
    if (activeLock) {
      const livingEnemies = this.enemies.filter((e) => e.state !== 'dead');
      if (livingEnemies.length === 0) {
        if (activeLock.currentWave + 1 < activeLock.waves.length) {
          activeLock.currentWave++;
          this.spawnLockWave(activeLock);
        } else {
          activeLock.cleared = true;
          activeLock.active = false;
          if (activeLock.id === 'lock_boss') {
            // Boss defeated! Transition to playable E-Bike Joust!
            this.stageClearDelay = 120;
            this.bannerText = 'SUB-ZERO CYCLIST DEFEATED! TO THE E-BIKE!';
            this.bannerTimer = 120;
            this.totalStageScore = this.heroes.reduce((sum, h) => sum + h.score, 0);
          } else {
            this.bannerText = 'AREA CLEAR — PUSH FORWARD!';
            this.bannerTimer = 85;
          }
        }
      }
    }

    if (this.stageClearDelay > 0) {
      this.stageClearDelay--;
      if (this.stageClearDelay === 0) {
        this.startEBikeJoust();
        return;
      }
    }

    // Update Projectiles (including Boomerang Mjölnir Keg & Exploding Bifröst Decoy!)
    this.updateStageProjectiles();

    // Update Props & Pickups
    for (const prop of this.props) {
      if (prop.flashFrames > 0) prop.flashFrames--;
    }
    this.updatePickups();

    // Update Rogue Lime Scooters in Zones 2 & 3!
    this.updateScooters();

    // Update Particles & Floating Damage/Callout Text
    this.updateParticlesAndTexts();

    // Check Game Over (all heroes out of lives)
    if (this.heroes.every((h) => h.action === 'ko')) {
      this.phase = 'game_over';
      this.menuNavCooldown = 30;
      this.sound.playTheme('title');
    }
  }

  private spawnLockWave(lock: ArenaLock): void {
    const wave = lock.waves[lock.currentWave];
    if (!wave) return;
    for (const def of wave.enemies) {
      this.enemies.push(createEnemy(def.kind, lock.cameraX + def.offsetX, def.y));
    }
  }

  private updateStageProjectiles(): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life--;

      // Ant's Mjölnir Keg-Return: reverses at halfway point and resets hitIds to hit TWICE!
      if (p.kind === 'mjolnir_keg') {
        p.spinAngle = (p.spinAngle ?? 0) + 0.42;
        if (!p.returning && p.life <= Math.floor(p.maxLife * 0.5)) {
          p.returning = true;
          p.vx = -p.vx * 1.1;
          p.hitIds.clear(); // Hits enemies a SECOND time on the return!
          p.knockdown = true;
        }
        if (p.returning) {
          const owner = this.heroes.find((h) => h.id === p.ownerId);
          if (owner) {
            p.y += Math.sign(owner.y - p.y) * 1.4;
            if (Math.abs(owner.x - p.x) < 18 && Math.abs(owner.y - p.y) < 18) {
              p.life = 0; // Caught cleanly by Ant!
            }
          }
        }
      }

      // Odin's Bifröst Warp Decoy explodes when life reaches 1!
      if (p.kind === 'bifrost_decoy') {
        if (p.life === 1) {
          this.playMappedSfx('suplex');
          this.triggerHitStop(4, 5);
          this.spawnParticles(p.x, p.y, 18, '#ff4d6d', 14, 4.0, true);
          this.spawnParticles(p.x, p.y, 18, '#ffe066', 14, 4.0, true);
          const owner = this.heroes.find((h) => h.id === p.ownerId) ?? this.heroes[0];
          for (const e of this.enemies) {
            if (e.state === 'dead') continue;
            if (Math.abs(e.x - p.x) < 62 && Math.abs(e.y - p.y) < 34) {
              this.damageEnemy(e, owner, p.damage, Math.sign(e.x - p.x || 1) * 4.5, 4.8, true);
            }
          }
        }
        if (p.life <= 0) this.projectiles.splice(i, 1);
        continue;
      }

      p.x += p.vx;
      p.y += p.vy;
      p.z = Math.max(0, p.z + p.vz);

      if (p.owner === 'player') {
        const owner = this.heroes.find((h) => h.id === p.ownerId) ?? this.heroes[0];
        for (const e of this.enemies) {
          if (e.state === 'dead' || e.state === 'grabbed' || p.hitIds.has(e.id)) continue;
          if (
            Math.abs(e.x - p.x) < p.radius + (e.isBoss ? 18 : 11) &&
            Math.abs(e.y - p.y) < HIT_DEPTH_TOLERANCE
          ) {
            p.hitIds.add(e.id);
            this.damageEnemy(
              e,
              owner,
              p.damage,
              Math.sign(p.vx || 1) * (p.knockdown ? 4.4 : 2.1),
              p.knockdown ? 4.4 : 0,
              p.breaksShield
            );
            if (!p.piercing) {
              p.life = 0;
              break;
            }
          }
        }

        // Projectiles can smash crates & kombucha kegs too!
        for (const prop of this.props) {
          if (prop.destroyed || p.hitIds.has(prop.id)) continue;
          if (Math.abs(prop.x - p.x) < p.radius + 12 && Math.abs(prop.y - p.y) < HIT_DEPTH_TOLERANCE) {
            p.hitIds.add(prop.id);
            this.damageProp(prop, owner, p.damage);
            if (!p.piercing) {
              p.life = 0;
              break;
            }
          }
        }
      } else {
        // Enemy projectile hits heroes
        for (const h of this.heroes) {
          if (h.action === 'ko' || h.invulnFrames > 0) continue;
          if (
            Math.abs(h.x - p.x) < p.radius + 10 &&
            Math.abs(h.y - p.y) < HIT_DEPTH_TOLERANCE - 2 &&
            h.z < 26
          ) {
            this.damageHero(h, p.damage, Math.sign(p.vx || -1) * 2.5, p.knockdown);
            p.life = 0;
            break;
          }
        }
      }

      if (p.life <= 0 || p.x < this.cameraX - 60 || p.x > this.cameraX + SCREEN_W + 60) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updatePickups(): void {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const item = this.pickups[i];
      item.life--;
      if (item.z > 0 || item.vz !== 0) {
        item.vz -= GRAVITY;
        item.z += item.vz;
        if (item.z <= 0) {
          item.z = 0;
          item.vz = 0;
        }
      }

      // Check hero collection
      for (const h of this.heroes) {
        if (h.action === 'ko') continue;
        if (Math.abs(h.x - item.x) < 22 && Math.abs(h.y - item.y) < 18) {
          this.sound.playPickup();
          if (item.kind === 'tallboy') {
            const heal = Math.round(h.maxHp * 0.25);
            h.hp = Math.min(h.maxHp, h.hp + heal);
            this.spawnText(item.x, item.y, 26, `TALLBOY +${heal}HP`, '#35d07f', 0.95);
          } else if (item.kind === 'crowler') {
            const heal = Math.round(h.maxHp * 0.45);
            h.hp = Math.min(h.maxHp, h.hp + heal);
            this.spawnText(item.x, item.y, 26, `CROWLER +${heal}HP`, '#5ce1e6', 1.0);
          } else if (item.kind === 'growler') {
            const heal = Math.round(h.maxHp * 0.8);
            h.hp = Math.min(h.maxHp, h.hp + heal);
            this.spawnText(item.x, item.y, 26, `GROWLER +${heal}HP!`, '#ffe066', 1.1);
          } else if (item.kind === 'pink_donut') {
            h.score += 500;
            h.overdrive = Math.min(MAX_OVERDRIVE, h.overdrive + 30);
            this.spawnText(item.x, item.y, 26, 'PINK DONUT +500 & OVR!', '#ff7eb9', 1.0);
          }
          this.pickups.splice(i, 1);
          break;
        }
      }
      if (item.life <= 0) this.pickups.splice(i, 1);
    }
  }

  private updateScooters(): void {
    // Rogue Lime Scooters zoom down lanes in Food Cart & Bridge zones!
    if (this.cameraX > 650 && this.cameraX < 2550) {
      this.scooterTimer--;
      if (this.scooterTimer <= 0) {
        this.scooterTimer = 260 + Math.floor(Math.random() * 140);
        const fromRight = Math.random() > 0.35;
        const laneY = LANE_MIN_Y + 14 + Math.random() * (LANE_MAX_Y - LANE_MIN_Y - 26);
        this.scooters.push({
          id: nextUid('lime'),
          x: fromRight ? this.cameraX + SCREEN_W + 30 : this.cameraX - 30,
          y: laneY,
          vx: fromRight ? -6.8 : 6.8,
          facing: fromRight ? -1 : 1,
          warningFrames: 55,
          active: true,
          hitIds: new Set(),
        });
      }
    }

    for (let i = this.scooters.length - 1; i >= 0; i--) {
      const sc = this.scooters[i];
      if (sc.warningFrames > 0) {
        sc.warningFrames--;
        sc.x = sc.facing === -1 ? this.cameraX + SCREEN_W + 24 : this.cameraX - 24;
        continue;
      }
      sc.x += sc.vx;

      // Knocks down ANYONE (heroes OR enemies!) in its lane if not jumped over!
      for (const h of this.heroes) {
        if (h.action === 'ko' || h.invulnFrames > 0 || h.z > 14 || sc.hitIds.has(h.id)) continue;
        if (Math.abs(h.x - sc.x) < 22 && Math.abs(h.y - sc.y) < 14) {
          sc.hitIds.add(h.id);
          this.damageHero(h, 12, sc.facing * 4.5, true);
          this.spawnText(h.x, h.y, 34, 'SCOOTERED!', '#76ff03', 1.0);
        }
      }
      for (const e of this.enemies) {
        if (e.state === 'dead' || e.z > 14 || sc.hitIds.has(e.id)) continue;
        if (Math.abs(e.x - sc.x) < 22 && Math.abs(e.y - sc.y) < 14) {
          sc.hitIds.add(e.id);
          this.damageEnemy(e, this.heroes[0], 18, sc.facing * 5.0, 4.8, true);
        }
      }

      if (sc.x < this.cameraX - 80 || sc.x > this.cameraX + SCREEN_W + 80) {
        this.scooters.splice(i, 1);
      }
    }
  }

  public damageEnemy(
    enemy: EnemyEntity,
    hero: HeroEntity,
    damage: number,
    knockbackX: number,
    launchZ: number,
    breaksShield: boolean,
    freezeFrames = 0
  ): void {
    if (enemy.state === 'dead') return;

    // Barista Espresso Tray Shield check!
    if (enemy.shieldHp > 0) {
      if (breaksShield) {
        enemy.shieldHp = 0;
        this.spawnText(enemy.x, enemy.y, 44, 'SHIELD SHATTERED!', '#ffe066', 1.05);
        this.spawnParticles(enemy.x, enemy.y, 24, '#5ce1e6', 14, 3.8, true);
        this.triggerHitStop(HITSTOP.SPECIAL, 4);
      } else {
        enemy.shieldHp = Math.max(0, enemy.shieldHp - damage * 0.65);
        enemy.vx = knockbackX * 0.4;
        enemy.flashFrames = 4;
        this.playMappedSfx('hit');
        this.spawnText(enemy.x, enemy.y, 40, 'BLOCKED', '#9eb8d9', 0.85);
        return;
      }
    }

    enemy.hp -= damage;
    enemy.flashFrames = 6;
    hero.comboCount++;
    hero.comboTimer = 110;
    hero.overdrive = Math.min(MAX_OVERDRIVE, hero.overdrive + Math.max(3, Math.round(damage * 0.45)));
    hero.score += Math.round(damage * (1 + hero.comboCount * 0.1));

    const isHeavy = damage >= 18 || launchZ > 0;
    this.playMappedSfx(isHeavy ? 'heavy' : 'hit');
    this.triggerHitStop(isHeavy ? HITSTOP.HEAVY : HITSTOP.LIGHT, isHeavy ? 3 : 1.5);
    this.spawnParticles(enemy.x, enemy.y, 24, isHeavy ? '#ffe066' : '#ffffff', isHeavy ? 9 : 5, 3.2, true);
    this.spawnText(enemy.x, enemy.y, 38, `${damage}`, isHeavy ? '#ffe066' : '#ffffff', isHeavy ? 1.05 : 0.88);

    if (freezeFrames > 0) {
      enemy.freezeFrames = enemy.isBoss ? Math.round(freezeFrames * 0.45) : freezeFrames;
      enemy.state = 'frozen';
      this.spawnText(enemy.x, enemy.y, 48, 'FROZEN!', '#9ff7ff', 1.0);
    } else if (enemy.hp <= 0) {
      enemy.hp = 0;
      enemy.state = 'dead';
      enemy.stateFrame = 0;
      enemy.vx = knockbackX * 1.1;
      enemy.vz = Math.max(launchZ, 4.4);
      hero.score += enemy.scoreValue;
      this.sound.playKO();
      this.triggerHitStop(HITSTOP.KO, 5);
      this.spawnParticles(enemy.x, enemy.y, 20, '#ff4d6d', 16, 4.2, true);
      this.spawnText(enemy.x, enemy.y, 44, enemy.isBoss ? 'BOSS K.O.!!' : 'K.O.!', '#ff4d6d', 1.15);
      // Chance to drop a tallboy or pink donut on KO!
      if (!enemy.isBoss && Math.random() < 0.22) {
        this.spawnPickup(Math.random() < 0.6 ? 'tallboy' : 'pink_donut', enemy.x, enemy.y);
      }
    } else if (launchZ > 0 && (!enemy.isBoss || launchZ > 5.0)) {
      enemy.state = 'knockdown';
      enemy.stateFrame = 0;
      enemy.vx = knockbackX;
      enemy.vz = launchZ;
    } else if (!enemy.isBoss || enemy.state === 'approach') {
      enemy.state = 'hurt';
      enemy.stateFrame = 0;
      enemy.stateDuration = 12;
      enemy.vx = knockbackX;
    }
  }

  public damageHero(
    hero: HeroEntity,
    damage: number,
    knockbackX: number,
    knockdown: boolean
  ): void {
    if (hero.invulnFrames > 0 || hero.action === 'ko') return;
    hero.hp -= damage;
    hero.flashFrames = 8;
    hero.invulnFrames = knockdown ? 48 : 26;
    hero.comboCount = 0;
    hero.overdrive = Math.min(MAX_OVERDRIVE, hero.overdrive + 7);
    this.playMappedSfx('hit');
    this.triggerHitStop(HITSTOP.LIGHT, 3);
    this.spawnParticles(hero.x, hero.y, 22, '#ff4d6d', 7, 2.8, true);
    this.spawnText(hero.x, hero.y, 42, `-${damage}`, '#ff4d6d', 0.95);

    if (hero.hp <= 0) {
      if (hero.lives > 1) {
        hero.lives--;
        hero.hp = hero.maxHp;
        hero.action = 'knockdown';
        hero.actionFrame = 0;
        hero.vz = 5.0;
        hero.vx = knockbackX;
        hero.invulnFrames = 90;
        this.spawnText(hero.x, hero.y, 48, 'SECOND WIND!', '#ffe066', 1.15);
      } else {
        hero.hp = 0;
        hero.lives = 0;
        hero.action = 'ko';
        hero.vz = 4.6;
        hero.vx = knockbackX;
        this.sound.playKO();
      }
    } else if (knockdown) {
      hero.action = 'knockdown';
      hero.actionFrame = 0;
      hero.vx = knockbackX;
      hero.vz = 4.6;
    } else {
      hero.action = 'hurt';
      hero.actionFrame = 0;
      hero.actionDuration = 12;
      hero.vx = knockbackX;
    }
  }

  public damageProp(prop: DestructibleProp, hero: HeroEntity, damage: number): void {
    if (prop.destroyed) return;
    prop.hp -= damage;
    prop.flashFrames = 6;
    this.playMappedSfx('hit');
    this.spawnParticles(prop.x, prop.y, 14, '#d9a45b', 7, 2.6, false);

    if (prop.hp <= 0) {
      prop.destroyed = true;
      hero.score += 150;
      this.playMappedSfx('heavy');
      this.triggerHitStop(3, 3);
      if (prop.loot === 'explosion') {
        // Kombucha Keg pressurized fizzy shockwave!
        this.spawnText(prop.x, prop.y, 34, 'KOMBUCHA BLAST!', '#7dff66', 1.15);
        this.spawnParticles(prop.x, prop.y, 16, '#7dff66', 22, 4.6, true);
        for (const e of this.enemies) {
          if (e.state === 'dead') continue;
          if (Math.abs(e.x - prop.x) < 88 && Math.abs(e.y - prop.y) < 42) {
            this.damageEnemy(e, hero, 28, Math.sign(e.x - prop.x || 1) * 5.0, 5.4, true);
          }
        }
      } else if (prop.loot) {
        this.spawnPickup(prop.loot, prop.x, prop.y);
      }
    }
  }

  private spawnPickup(kind: PickupKind, x: number, y: number): void {
    this.pickups.push({
      id: nextUid('pick'),
      kind,
      x,
      y,
      z: 8,
      vz: 4.0,
      life: 900,
    });
  }

  private updateParticlesAndTexts(): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vz -= p.gravity;
      p.z = Math.max(0, p.z + p.vz);
      p.life--;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.z += 0.55;
      t.life--;
      if (t.life <= 0) this.texts.splice(i, 1);
    }
  }

  private spawnParticles(
    x: number,
    y: number,
    z: number,
    color: string,
    count: number,
    speed = 2.8,
    glow = false
  ): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 0.8) * speed;
      this.particles.push({
        x,
        y,
        z,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd * 0.4,
        vz: 1.2 + Math.random() * 2.8,
        color,
        size: 2 + Math.floor(Math.random() * 3),
        life: 14 + Math.floor(Math.random() * 14),
        maxLife: 28,
        gravity: 0.16,
        glow,
      });
    }
  }

  private spawnText(
    x: number,
    y: number,
    z: number,
    text: string,
    color: string,
    scale = 1
  ): void {
    this.texts.push({ x, y, z, text, color, life: 42, maxLife: 42, scale });
  }

  private triggerHitStop(frames: number, shake = 0): void {
    this.hitStopFrames = Math.max(this.hitStopFrames, frames);
    if (shake > 0) {
      this.shakeFrames = Math.max(this.shakeFrames, Math.ceil(shake * 2.2));
      this.shakeIntensity = Math.max(this.shakeIntensity, shake);
    }
  }

  private playMappedSfx(sfx: string): void {
    switch (sfx) {
      case 'hit':
        this.sound.playHit(false);
        break;
      case 'heavy':
        this.sound.playHit(true);
        break;
      case 'blaster':
        this.sound.playBlaster();
        break;
      case 'rail':
        this.sound.playRailShot();
        break;
      case 'warp':
        this.sound.playWarp();
        break;
      case 'riff':
        this.sound.playGuitarRiff();
        break;
      case 'keg':
        this.sound.playKegThrow();
        break;
      case 'suplex':
        this.sound.playSuplexSlam();
        break;
      case 'overdrive':
        this.sound.playOverdrive();
        break;
      case 'jump':
        this.sound.playJump();
        break;
      case 'ko':
        this.sound.playKO();
        break;
    }
  }

  public render(): void {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    if (this.phase === 'title') {
      this.hud.drawTitleScreen(ctx, this.tick, this.titleIndex);
      return;
    }
    if (this.phase === 'select') {
      this.hud.drawSelectScreen(ctx, this.selectedHero, this.playMode, this.tick);
      return;
    }

    ctx.fillStyle = '#070911';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    ctx.save();
    if (this.shakeFrames > 0) {
      const mag = this.shakeIntensity * (this.shakeFrames / 12);
      ctx.translate(
        Math.round((Math.random() - 0.5) * mag * 2),
        Math.round((Math.random() - 0.5) * mag * 2)
      );
    }

    const lights: LightSource[] = [];

    if (this.phase === 'ebike_joust' && this.ebikeState) {
      renderEBikeJoust(ctx, this.ebikeState, this.projectiles, this.particles, this.tick, lights);
      this.actors.drawFloatingTexts(ctx, this.texts, 0);
      this.portland.drawRainAndLighting(ctx, 0, lights);
      ctx.restore();
    } else {
      // Stage 1: Portland render
      this.portland.drawBackground(ctx, this.cameraX, this.tick, lights);

      // Depth-sorted 2.5D belt-scrolling draw queue!
      type RenderEntry = { y: number; draw: () => void };
      const queue: RenderEntry[] = [];

      for (const prop of this.props) {
        if (prop.destroyed) continue;
        queue.push({
          y: prop.y,
          draw: () => this.actors.drawProp(ctx, prop, this.cameraX, lights),
        });
      }
      for (const item of this.pickups) {
        queue.push({
          y: item.y,
          draw: () => this.actors.drawPickup(ctx, item, this.cameraX, this.tick, lights),
        });
      }
      for (const sc of this.scooters) {
        queue.push({
          y: sc.y,
          draw: () => this.actors.drawScooter(ctx, sc, this.cameraX, this.tick, lights),
        });
      }
      for (const enemy of this.enemies) {
        queue.push({
          y: enemy.y,
          draw: () => this.actors.drawEnemy(ctx, enemy, this.cameraX, this.tick, lights),
        });
      }
      for (const hero of this.heroes) {
        queue.push({
          y: hero.y,
          draw: () => this.actors.drawHero(ctx, hero, this.cameraX, this.tick, lights),
        });
      }
      for (const proj of this.projectiles) {
        queue.push({
          y: proj.y + 1,
          draw: () => this.actors.drawProjectile(ctx, proj, this.cameraX, this.tick, lights),
        });
      }

      queue.sort((a, b) => a.y - b.y);
      for (const entry of queue) entry.draw();

      this.actors.drawParticles(ctx, this.particles, this.cameraX);
      this.portland.drawRainAndLighting(ctx, this.cameraX, lights);
      this.actors.drawFloatingTexts(ctx, this.texts, this.cameraX);

      ctx.restore();

      const zoneLabel =
        this.cameraX < 820
          ? 'BURNSIDE STREET'
          : this.cameraX < 1640
            ? 'FOOD CART PODS'
            : this.cameraX < 2450
              ? 'ST. JOHNS BRIDGE'
              : 'WATERFRONT ARENA';

      const activeLock = this.locks.find((l) => l.active && !l.cleared);
      const boss = this.enemies.find((e) => e.isBoss);
      const showGo = !activeLock && this.enemies.filter((e) => e.state !== 'dead').length === 0 && this.stageClearDelay === 0;

      this.hud.drawStageHud(
        ctx,
        this.heroes,
        boss,
        zoneLabel,
        showGo,
        this.bannerText,
        this.bannerTimer,
        this.tick
      );
    }

    if (this.paused) {
      this.hud.drawOverlayScreen(
        ctx,
        'PAUSED',
        'GRAB A COLD ONE — BREATHER MODE',
        [
          'Press ESC / P / START to Resume',
          'Press BACKSPACE to Return to Title Screen',
        ],
        'ARE YOU BAD ENOUGH SCANDIS?',
        '#5ce1e6'
      );
    } else if (this.phase === 'stage_clear') {
      this.hud.drawOverlayScreen(
        ctx,
        'STAGE 1 CLEAR!',
        'PORTLAND CONQUERED — E-BIKE JOUST COMPLETE',
        [
          `TOTAL ARCADE SCORE: ${this.totalStageScore}`,
          'BOSS DEFEATED: THE SUB-ZERO CYCLIST',
          'NEXT STOP: STAGE 2 — LONG ISLAND, NY ("SUBURBAN FURY")',
          'Coming up: Tracksuit Goons, Seagulls & Big Tony "Two-Slices"!',
        ],
        'PRESS ENTER / ATTACK TO RETURN TO TITLE',
        '#ffe066'
      );
    } else if (this.phase === 'game_over') {
      const score = this.heroes.reduce((s, h) => s + h.score, 0) + (this.ebikeState?.score ?? 0);
      this.hud.drawOverlayScreen(
        ctx,
        'GAME OVER',
        'THE SYNDICATE GOT AWAY WITH THE PACKAGE...',
        [
          `FINAL SCORE: ${score}`,
          'Tip: Use Gungnir Rail-Shot (L) to shatter Barista shields',
          'and Fimbulwinter Riff (U) to freeze rushing crowds!',
        ],
        'PRESS ENTER / ATTACK TO TRY AGAIN',
        '#ff4d6d'
      );
    }
  }
}
