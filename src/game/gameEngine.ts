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
import { VfxPools } from '../engine/pools';
import {
  ArenaLock,
  DestructibleProp,
  EBikeJoustState,
  EnemyEntity,
  GamePhase,
  HeroEntity,
  HeroId,
  LightSource,
  ParticleKind,
  PickupItem,
  PickupKind,
  PlayMode,
  Projectile,
  ScooterHazard,
} from '../engine/types';
import { ActorRenderer } from '../render/actorRenderer';
import { BarcelonaRenderer } from '../render/barcelonaRenderer';
import { DenmarkRenderer } from '../render/denmarkRenderer';
import { GermanyRenderer } from '../render/germanyRenderer';
import { HudRenderer } from '../render/hudRenderer';
import { LongIslandRenderer } from '../render/longIslandRenderer';
import { PortlandRenderer } from '../render/portlandRenderer';
import { SpriteSheetRegistry } from '../render/spriteRegistry';
import {
  createEBikeJoustState,
  renderEBikeHud,
  renderEBikeJoust,
  updateEBikeJoust,
} from './ebikeJoust';
import { createEnemy, updateEnemy } from './enemySystem';
import {
  applyEvolutionTier,
  CombatCallbacks,
  computeAIHeroInput,
  createHero,
  nextUid,
  updateHero,
} from './heroSystem';
import { createStage1Locks, createStage1Props } from './stage1Data';
import { createStage2Locks, createStage2Props } from './stage2Data';
import { createStage3Locks, createStage3Props } from './stage3Data';
import { createStage4Locks, createStage4Props } from './stage4Data';
import { createStage5Locks, createStage5Props } from './stage5Data';

export class BadScandisGame {
  public readonly sprites = new SpriteSheetRegistry();
  public readonly vfx = new VfxPools();
  private readonly portland = new PortlandRenderer();
  private readonly longIsland = new LongIslandRenderer();
  private readonly denmark = new DenmarkRenderer();
  private readonly germany = new GermanyRenderer();
  private readonly barcelona = new BarcelonaRenderer();
  private readonly actors = new ActorRenderer(this.sprites);
  private readonly hud = new HudRenderer();

  public phase: GamePhase = 'title';
  public paused = false;
  public tick = 0;

  private titleIndex = 0;
  private selectedStartStage: 1 | 2 | 3 | 4 | 5 = 1;
  private lastClearedStage: 1 | 2 | 3 | 4 | 5 = 1;
  private pendingEBikeLaunch = false;
  private selectedHero: HeroId = 'odin';
  private playMode: PlayMode = '1p_duo';
  private menuNavCooldown = 0;

  private cameraX = 0;
  private prevCameraX = 0;
  private globalHitStopFrames = 0;
  private shakeFrames = 0;
  private shakeIntensity = 0;

  public heroes: HeroEntity[] = [];
  public enemies: EnemyEntity[] = [];
  public projectiles: Projectile[] = [];
  public props: DestructibleProp[] = [];
  public pickups: PickupItem[] = [];
  public scooters: ScooterHazard[] = [];
  private locks: ArenaLock[] = [];

  private bannerText = '';
  private bannerTimer = 0;
  private scooterTimer = 320;
  private stageClearDelay = 0;
  private goArrowWasShown = false;
  private stormFlash = 0;
  private stormTimer = 280;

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
    this.prevCameraX = 0;
    this.globalHitStopFrames = 0;
    this.shakeFrames = 0;
    this.enemies = [];
    this.projectiles = [];
    this.pickups = [];
    this.scooters = [];
    this.vfx.clear();
    this.locks = createStage1Locks();
    this.props = createStage1Props();
    this.scooterTimer = 260;
    this.stageClearDelay = 0;
    this.totalStageScore = 0;
    this.goArrowWasShown = false;
    this.stormFlash = 0;
    this.stormTimer = 260;

    const p2Hero: HeroId = this.selectedHero === 'odin' ? 'ant' : 'odin';
    this.input.setTwoPlayerKeyboard(this.playMode === '2p_local');

    if (this.playMode === '1p_solo') {
      this.heroes = [createHero(0, this.selectedHero, false, 150, 274, 1)];
    } else if (this.playMode === '1p_duo') {
      this.heroes = [
        createHero(0, this.selectedHero, false, 162, 256, 1),
        createHero(1, p2Hero, true, 108, 298, 1),
      ];
    } else {
      this.heroes = [
        createHero(0, this.selectedHero, false, 162, 256, 1),
        createHero(1, p2Hero, false, 108, 298, 1),
      ];
    }

    // Immediate opening Burnside encounter!
    this.enemies.push(createEnemy('hipster_ninja', 470, 252));
    this.enemies.push(createEnemy('hipster_ninja', 560, 296));

    this.bannerText = 'STAGE 1: PORTLAND — RAIN, COFFEE & CHAOS';
    this.bannerTimer = 170;
    this.sound.playTheme('portland');
    this.sound.setRainAmbience(true);
  }

  /**
   * Stage 2: Long Island, NY — "Suburban Fury"
   * Evolves both heroes to Altered Beast Tier 2 ("RUNIC AWAKENING": +15% DMG, +20 HP, evolved sprites & aura!)
   */
  public startStage2(carryHeroes = false): void {
    this.phase = 'stage2';
    this.paused = false;
    this.cameraX = 0;
    this.prevCameraX = 0;
    this.globalHitStopFrames = 0;
    this.shakeFrames = 0;
    this.enemies = [];
    this.projectiles = [];
    this.pickups = [];
    this.scooters = [];
    this.vfx.clear();
    this.locks = createStage2Locks();
    this.props = createStage2Props();
    this.stageClearDelay = 0;
    this.goArrowWasShown = false;
    this.stormFlash = 0;

    if (carryHeroes && this.heroes.length > 0) {
      this.heroes.forEach((h, idx) => {
        h.x = idx === 0 ? 162 : 108;
        h.y = idx === 0 ? 256 : 298;
        h.z = 0;
        h.prevX = h.x;
        h.prevY = h.y;
        h.prevZ = 0;
        h.facing = 1;
        h.action = 'idle';
        h.lives = Math.max(h.lives, 2);
        applyEvolutionTier(h, 2);
      });
    } else {
      const p2Hero: HeroId = this.selectedHero === 'odin' ? 'ant' : 'odin';
      this.input.setTwoPlayerKeyboard(this.playMode === '2p_local');
      if (this.playMode === '1p_solo') {
        this.heroes = [createHero(0, this.selectedHero, false, 150, 274, 2)];
      } else if (this.playMode === '1p_duo') {
        this.heroes = [
          createHero(0, this.selectedHero, false, 162, 256, 2),
          createHero(1, p2Hero, true, 108, 298, 2),
        ];
      } else {
        this.heroes = [
          createHero(0, this.selectedHero, false, 162, 256, 2),
          createHero(1, p2Hero, false, 108, 298, 2),
        ];
      }
      this.heroes.forEach((h) => applyEvolutionTier(h, 2));
    }

    // Altered Beast "POWER UP!" callout + particle burst!
    for (const h of this.heroes) {
      const col = h.heroId === 'odin' ? '#ffe066' : '#5ce1e6';
      this.vfx.spawnParticles(h.x, h.y, 44, col, 22, 4.8, true, 'lightning');
      this.vfx.spawnText(h.x, h.y, 108, 'POWER UP! LV2 AWAKENED!', col, 1.15);
    }

    // Immediate Long Island opening encounter: Tracksuit Goon + Dive-Bomb Seagull!
    this.enemies.push(createEnemy('tracksuit_goon', 470, 256));
    this.enemies.push(createEnemy('dive_seagull', 555, 294));

    this.bannerText = 'STAGE 2: LONG ISLAND — POWER UP! RUNIC AWAKENING';
    this.bannerTimer = 185;
    this.sound.setRainAmbience(false);
    this.sound.playTheme('portland');
    this.sound.playOverdrive();
  }

  /**
   * Stage 3: Copenhagen, Denmark — "The Smørrebrød Showdown"
   * Evolves both heroes to Altered Beast Tier 3 ("STORM-FORGED EINHERJAR": +30% DMG, +40 Max HP, Valhallan sprites & afterimages!)
   */
  public startStage3(carryHeroes = false): void {
    this.phase = 'stage3';
    this.paused = false;
    this.cameraX = 0;
    this.prevCameraX = 0;
    this.globalHitStopFrames = 0;
    this.shakeFrames = 0;
    this.enemies = [];
    this.projectiles = [];
    this.pickups = [];
    this.scooters = [];
    this.vfx.clear();
    this.locks = createStage3Locks();
    this.props = createStage3Props();
    this.stageClearDelay = 0;
    this.goArrowWasShown = false;
    this.stormFlash = 0;

    if (carryHeroes && this.heroes.length > 0) {
      this.heroes.forEach((h, idx) => {
        h.x = idx === 0 ? 162 : 108;
        h.y = idx === 0 ? 256 : 298;
        h.z = 0;
        h.prevX = h.x;
        h.prevY = h.y;
        h.prevZ = 0;
        h.facing = 1;
        h.action = 'idle';
        h.lives = Math.max(h.lives, 2);
        applyEvolutionTier(h, 3);
      });
    } else {
      const p2Hero: HeroId = this.selectedHero === 'odin' ? 'ant' : 'odin';
      this.input.setTwoPlayerKeyboard(this.playMode === '2p_local');
      if (this.playMode === '1p_solo') {
        this.heroes = [createHero(0, this.selectedHero, false, 150, 274, 3)];
      } else if (this.playMode === '1p_duo') {
        this.heroes = [
          createHero(0, this.selectedHero, false, 162, 256, 3),
          createHero(1, p2Hero, true, 108, 298, 3),
        ];
      } else {
        this.heroes = [
          createHero(0, this.selectedHero, false, 162, 256, 3),
          createHero(1, p2Hero, false, 108, 298, 3),
        ];
      }
      this.heroes.forEach((h) => applyEvolutionTier(h, 3));
    }

    // Altered Beast Tier 3 "POWER UP!" lightning callout!
    for (const h of this.heroes) {
      const col = h.heroId === 'odin' ? '#ffe066' : '#5ce1e6';
      this.vfx.spawnParticles(h.x, h.y, 48, col, 28, 5.4, true, 'lightning');
      this.vfx.spawnText(h.x, h.y, 112, 'POWER UP! LV3 STORM-FORGED!', col, 1.18);
    }

    // Immediate Nyhavn Canal opening encounter: Hygge Assassin + Minimalist Thug!
    this.enemies.push(createEnemy('hygge_assassin', 465, 254));
    this.enemies.push(createEnemy('minimalist_thug', 555, 298));

    this.bannerText = 'STAGE 3: DENMARK — POWER UP! STORM-FORGED EINHERJAR';
    this.bannerTimer = 190;
    this.sound.setRainAmbience(false);
    this.sound.playTheme('portland');
    this.sound.playOverdrive();
  }

  /**
   * Stage 4: Germany — "Oktoberfest Overdrive"
   * Evolves both heroes to Altered Beast Tier 4 ("VALKYRIE WARLORD": +45% DMG, +60 Max HP, Obsidian/Gold & Electric-Violet Titan sprites & twin afterimages!)
   */
  public startStage4(carryHeroes = false): void {
    this.phase = 'stage4';
    this.paused = false;
    this.cameraX = 0;
    this.prevCameraX = 0;
    this.globalHitStopFrames = 0;
    this.shakeFrames = 0;
    this.enemies = [];
    this.projectiles = [];
    this.pickups = [];
    this.scooters = [];
    this.vfx.clear();
    this.locks = createStage4Locks();
    this.props = createStage4Props();
    this.stageClearDelay = 0;
    this.goArrowWasShown = false;
    this.stormFlash = 0;

    if (carryHeroes && this.heroes.length > 0) {
      this.heroes.forEach((h, idx) => {
        h.x = idx === 0 ? 162 : 108;
        h.y = idx === 0 ? 256 : 298;
        h.z = 0;
        h.prevX = h.x;
        h.prevY = h.y;
        h.prevZ = 0;
        h.facing = 1;
        h.action = 'idle';
        h.lives = Math.max(h.lives, 2);
        applyEvolutionTier(h, 4);
      });
    } else {
      const p2Hero: HeroId = this.selectedHero === 'odin' ? 'ant' : 'odin';
      this.input.setTwoPlayerKeyboard(this.playMode === '2p_local');
      if (this.playMode === '1p_solo') {
        this.heroes = [createHero(0, this.selectedHero, false, 150, 274, 4)];
      } else if (this.playMode === '1p_duo') {
        this.heroes = [
          createHero(0, this.selectedHero, false, 162, 256, 4),
          createHero(1, p2Hero, true, 108, 298, 4),
        ];
      } else {
        this.heroes = [
          createHero(0, this.selectedHero, false, 162, 256, 4),
          createHero(1, p2Hero, false, 108, 298, 4),
        ];
      }
      this.heroes.forEach((h) => applyEvolutionTier(h, 4));
    }

    // Altered Beast Tier 4 "POWER UP!" thunderbolt callout!
    for (const h of this.heroes) {
      const col = h.heroId === 'odin' ? '#ffe066' : '#d894ff';
      this.vfx.spawnParticles(h.x, h.y, 50, col, 32, 5.8, true, 'lightning');
      this.vfx.spawnText(h.x, h.y, 114, 'POWER UP! LV4 VALKYRIE WARLORD!', col, 1.2);
    }

    // Immediate Oktoberfest Marienplatz opening encounter: Bavarian Bouncer + Berlin Techno Raver!
    this.enemies.push(createEnemy('bavarian_bouncer', 465, 254));
    this.enemies.push(createEnemy('techno_raver', 555, 298));

    this.bannerText = 'STAGE 4: GERMANY — POWER UP! VALKYRIE WARLORD';
    this.bannerTimer = 195;
    this.sound.setRainAmbience(false);
    this.sound.playTheme('portland');
    this.sound.playOverdrive();
  }

  /**
   * Stage 5: Barcelona, Spain — "The Final Tapas" (World Tour Grand Finale!)
   * Evolves both heroes to Altered Beast Tier 5 ("FULL ASGARDIAN ASCENSION": +60% DMG, +80 Max HP, White-Platinum/Solar-Gold & Thor Storm-God Titan sprites, Valkyrie wing-arcs & triple afterimages!)
   */
  public startStage5(carryHeroes = false): void {
    this.phase = 'stage5';
    this.paused = false;
    this.cameraX = 0;
    this.prevCameraX = 0;
    this.globalHitStopFrames = 0;
    this.shakeFrames = 0;
    this.enemies = [];
    this.projectiles = [];
    this.pickups = [];
    this.scooters = [];
    this.vfx.clear();
    this.locks = createStage5Locks();
    this.props = createStage5Props();
    this.stageClearDelay = 0;
    this.goArrowWasShown = false;
    this.stormFlash = 0;

    if (carryHeroes && this.heroes.length > 0) {
      this.heroes.forEach((h, idx) => {
        h.x = idx === 0 ? 162 : 108;
        h.y = idx === 0 ? 256 : 298;
        h.z = 0;
        h.prevX = h.x;
        h.prevY = h.y;
        h.prevZ = 0;
        h.facing = 1;
        h.action = 'idle';
        h.lives = Math.max(h.lives, 2);
        applyEvolutionTier(h, 5);
      });
    } else {
      const p2Hero: HeroId = this.selectedHero === 'odin' ? 'ant' : 'odin';
      this.input.setTwoPlayerKeyboard(this.playMode === '2p_local');
      if (this.playMode === '1p_solo') {
        this.heroes = [createHero(0, this.selectedHero, false, 150, 274, 5)];
      } else if (this.playMode === '1p_duo') {
        this.heroes = [
          createHero(0, this.selectedHero, false, 162, 256, 5),
          createHero(1, p2Hero, true, 108, 298, 5),
        ];
      } else {
        this.heroes = [
          createHero(0, this.selectedHero, false, 162, 256, 5),
          createHero(1, p2Hero, false, 108, 298, 5),
        ];
      }
      this.heroes.forEach((h) => applyEvolutionTier(h, 5));
    }

    // Altered Beast Tier 5 "FULL ASGARDIAN ASCENSION!" radiant starburst!
    for (const h of this.heroes) {
      const col = h.heroId === 'odin' ? '#fff3a8' : '#7ef9ff';
      this.vfx.spawnParticles(h.x, h.y, 54, col, 36, 6.2, true, 'lightning');
      this.vfx.spawnText(h.x, h.y, 118, 'POWER UP! LV5 ASGARDIAN ASCENSION!', col, 1.22);
    }

    // Immediate Las Ramblas opening encounter: Flamenco Duelist + Tapas Chef!
    this.enemies.push(createEnemy('flamenco_duelist', 465, 254));
    this.enemies.push(createEnemy('tapas_chef', 555, 298));

    this.bannerText = 'STAGE 5: BARCELONA — FULL ASGARDIAN ASCENSION!';
    this.bannerTimer = 200;
    this.sound.setRainAmbience(false);
    this.sound.playTheme('portland');
    this.sound.playOverdrive();
  }

  public startEBikeJoust(): void {
    this.phase = 'ebike_joust';
    this.paused = false;
    this.projectiles = [];
    this.vfx.clear();
    this.ebikeState = createEBikeJoustState();
    this.sound.setRainAmbience(false);
    this.sound.playTheme('ebike');
  }

  private launchSelectedStage(): void {
    if (this.pendingEBikeLaunch) {
      this.pendingEBikeLaunch = false;
      this.startEBikeJoust();
      return;
    }
    if (this.selectedStartStage === 5) this.startStage5(false);
    else if (this.selectedStartStage === 4) this.startStage4(false);
    else if (this.selectedStartStage === 3) this.startStage3(false);
    else if (this.selectedStartStage === 2) this.startStage2(false);
    else this.startStage1();
  }

  public handleCanvasPointer(lx: number, ly: number): void {
    this.sound.unlock();
    if (this.phase === 'title') {
      if (ly >= 150 && ly < 174) {
        this.titleIndex = 0;
        this.selectedStartStage = 1;
        this.pendingEBikeLaunch = false;
        this.sound.playMenuBlip(true);
        this.phase = 'select';
        this.menuNavCooldown = 10;
      } else if (ly >= 174 && ly < 198) {
        this.titleIndex = 1;
        this.selectedStartStage = 2;
        this.pendingEBikeLaunch = false;
        this.sound.playMenuBlip(true);
        this.phase = 'select';
        this.menuNavCooldown = 10;
      } else if (ly >= 198 && ly < 222) {
        this.titleIndex = 2;
        this.selectedStartStage = 3;
        this.pendingEBikeLaunch = false;
        this.sound.playMenuBlip(true);
        this.phase = 'select';
        this.menuNavCooldown = 10;
      } else if (ly >= 222 && ly < 246) {
        this.titleIndex = 3;
        this.selectedStartStage = 4;
        this.pendingEBikeLaunch = false;
        this.sound.playMenuBlip(true);
        this.phase = 'select';
        this.menuNavCooldown = 10;
      } else if (ly >= 246 && ly < 270) {
        this.titleIndex = 4;
        this.selectedStartStage = 5;
        this.pendingEBikeLaunch = false;
        this.sound.playMenuBlip(true);
        this.phase = 'select';
        this.menuNavCooldown = 10;
      } else if (ly >= 270 && ly <= 300) {
        this.titleIndex = 5;
        this.pendingEBikeLaunch = true;
        this.sound.playMenuBlip(true);
        this.phase = 'controls_brief';
        this.menuNavCooldown = 14;
      }
      return;
    }

    if (this.phase === 'select') {
      if (ly >= 46 && ly <= 240) {
        if (lx >= 24 && lx <= 308) {
          this.selectedHero = 'odin';
          this.sound.playMenuBlip(false);
        } else if (lx >= 332 && lx <= 616) {
          this.selectedHero = 'ant';
          this.sound.playMenuBlip(false);
        }
        return;
      }
      if (ly >= 266 && ly <= 304) {
        if (lx >= 66 && lx <= 222) {
          this.playMode = '1p_duo';
          this.sound.playMenuBlip(false);
        } else if (lx >= 242 && lx <= 398) {
          this.playMode = '1p_solo';
          this.sound.playMenuBlip(false);
        } else if (lx >= 418 && lx <= 574) {
          this.playMode = '2p_local';
          this.sound.playMenuBlip(false);
        }
        return;
      }
      if (ly > 312) {
        this.pendingEBikeLaunch = false;
        this.sound.playMenuBlip(true);
        this.phase = 'controls_brief';
        this.menuNavCooldown = 14;
      }
      return;
    }

    if (this.phase === 'controls_brief') {
      if (ly >= 322) {
        this.sound.playMenuBlip(false);
        this.phase = this.pendingEBikeLaunch ? 'title' : 'select';
        this.pendingEBikeLaunch = false;
        this.menuNavCooldown = 10;
        return;
      }
      this.sound.playMenuBlip(true);
      this.launchSelectedStage();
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

    if (this.input.anyKeyOrPress()) this.sound.unlock();

    if (this.phase === 'title') {
      this.sound.playTheme('title');
      if (p1.upPressed || (this.menuNavCooldown === 0 && p1.moveY < -0.5)) {
        this.titleIndex = (this.titleIndex + 5) % 6;
        this.menuNavCooldown = 14;
        this.sound.playMenuBlip(false);
      } else if (p1.downPressed || (this.menuNavCooldown === 0 && p1.moveY > 0.5)) {
        this.titleIndex = (this.titleIndex + 1) % 6;
        this.menuNavCooldown = 14;
        this.sound.playMenuBlip(false);
      }
      if (p1.confirmPressed) {
        this.sound.playMenuBlip(true);
        if (this.titleIndex === 0) {
          this.selectedStartStage = 1;
          this.pendingEBikeLaunch = false;
          this.phase = 'select';
          this.menuNavCooldown = 10;
        } else if (this.titleIndex === 1) {
          this.selectedStartStage = 2;
          this.pendingEBikeLaunch = false;
          this.phase = 'select';
          this.menuNavCooldown = 10;
        } else if (this.titleIndex === 2) {
          this.selectedStartStage = 3;
          this.pendingEBikeLaunch = false;
          this.phase = 'select';
          this.menuNavCooldown = 10;
        } else if (this.titleIndex === 3) {
          this.selectedStartStage = 4;
          this.pendingEBikeLaunch = false;
          this.phase = 'select';
          this.menuNavCooldown = 10;
        } else if (this.titleIndex === 4) {
          this.selectedStartStage = 5;
          this.pendingEBikeLaunch = false;
          this.phase = 'select';
          this.menuNavCooldown = 10;
        } else {
          this.pendingEBikeLaunch = true;
          this.phase = 'controls_brief';
          this.menuNavCooldown = 14;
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
        this.pendingEBikeLaunch = false;
        this.sound.playMenuBlip(true);
        this.phase = 'controls_brief';
        this.menuNavCooldown = 14;
      }
      return;
    }

    if (this.phase === 'controls_brief') {
      if (p1.backPressed && this.menuNavCooldown === 0) {
        this.sound.playMenuBlip(false);
        this.phase = this.pendingEBikeLaunch ? 'title' : 'select';
        this.pendingEBikeLaunch = false;
        this.menuNavCooldown = 10;
        return;
      }
      if (
        this.menuNavCooldown === 0 &&
        (p1.confirmPressed || p1.attackPressed || p1.jumpPressed || p1.overdrivePressed)
      ) {
        this.sound.playMenuBlip(true);
        this.launchSelectedStage();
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

    if (this.shakeFrames > 0) this.shakeFrames--;

    // Global freeze only on big cinematic beats (Overdrive, Suplex Slam, Boss KO)
    if (this.globalHitStopFrames > 0) {
      this.globalHitStopFrames--;
      return;
    }

    if (this.phase === 'ebike_joust' && this.ebikeState) {
      this.vfx.update();
      const result = updateEBikeJoust(
        this.ebikeState,
        p1,
        p2,
        this.projectiles,
        {
          spawnProjectile: (pr) => this.projectiles.push(pr),
          spawnParticles: (x, y, z, col, count, spd, glow) =>
            this.vfx.spawnParticles(x, y, z, col, count, spd, glow),
          spawnText: (x, y, z, text, col, scale) =>
            this.vfx.spawnText(x, y, z, text, col, scale),
          triggerHitStop: (f, s) => this.triggerGlobalHitStop(f, s),
          playSound: (s) => this.playMappedSfx(s),
        }
      );
      if (result === 'clear') {
        this.totalStageScore += this.ebikeState.score;
        if (this.lastClearedStage === 1) {
          this.startStage2(this.heroes.length > 0);
        } else {
          this.phase = 'stage_clear';
          this.menuNavCooldown = 30;
          this.sound.playTheme('victory');
        }
      } else if (result === 'failed') {
        this.phase = 'game_over';
        this.menuNavCooldown = 30;
        this.sound.playTheme('title');
      }
      return;
    }

    this.updateStage1(p1, p2);
  }

  private updateStage1(
    p1: ReturnType<InputManager['getInput']>,
    p2: ReturnType<InputManager['getInput']>
  ): void {
    const isStage1 = this.phase === 'stage1';
    const isStage2 = this.phase === 'stage2';
    const isStage3 = this.phase === 'stage3';
    const isStage4 = this.phase === 'stage4';
    const isStage5 = this.phase === 'stage5';
    this.prevCameraX = this.cameraX;
    if (this.bannerTimer > 0) this.bannerTimer--;

    // Stage 1 Portland rainstorm lightning & ground splash rings
    if (isStage1) {
      if (this.stormFlash > 0) {
        this.stormFlash = Math.max(0, this.stormFlash - 0.045);
      }
      this.stormTimer--;
      if (this.stormTimer <= 0) {
        this.stormFlash = 0.92;
        this.stormTimer = 420 + Math.floor(Math.random() * 440);
        this.sound.playThunder();
      }

      for (let s = 0; s < 6; s++) {
        this.vfx.spawnSplash(
          this.cameraX + Math.random() * SCREEN_W,
          LANE_MIN_Y + 6 + Math.random() * (LANE_MAX_Y - LANE_MIN_Y - 6),
          3.5 + Math.random() * 3.0
        );
      }
    }

    const activeLock = this.locks.find((l) => l.active && !l.cleared);
    const leadX = Math.max(...this.heroes.filter((h) => h.action !== 'ko').map((h) => h.x), 0);

    if (!activeLock) {
      for (const lock of this.locks) {
        if (!lock.cleared && leadX >= lock.triggerX) {
          lock.active = true;
          this.bannerText = lock.bannerText;
          this.bannerTimer = 150;
          this.spawnLockWave(lock);
          if (
            lock.id === 'lock_boss' ||
            lock.id === 'lock_boss_tony' ||
            lock.id === 'lock_boss_baron' ||
            lock.id === 'lock_boss_klaus' ||
            lock.id === 'lock_boss_mastermind'
          ) {
            this.sound.playTheme('boss');
          }
          break;
        }
      }
    }

    const targetCamX = activeLock
      ? activeLock.cameraX
      : Math.max(this.cameraX, Math.min(STAGE_1_WIDTH - SCREEN_W, leadX - 240));
    this.cameraX += (targetCamX - this.cameraX) * 0.14;
    if (Math.abs(targetCamX - this.cameraX) < 0.5) this.cameraX = targetCamX;

    const camMinX = this.cameraX + 24;
    const camMaxX = this.cameraX + SCREEN_W - 24;

    const combatCb: CombatCallbacks = {
      spawnProjectile: (pr) => this.projectiles.push(pr),
      spawnParticles: (x, y, z, col, count, spd, glow, kind) =>
        this.vfx.spawnParticles(x, y, z, col, count, spd, glow, kind),
      spawnShellCasing: (x, y, z, f) => this.vfx.spawnShellCasing(x, y, z, f),
      spawnDecal: (k, x, y, r) => this.vfx.spawnDecal(k, x, y, r),
      spawnText: (x, y, z, text, col, scale) => this.vfx.spawnText(x, y, z, text, col, scale),
      damageEnemy: (e, h, dmg, kbx, lz, brk, frz) =>
        this.damageEnemy(e, h, dmg, kbx, lz, brk, frz),
      damageProp: (pr, h, dmg) => this.damageProp(pr, h, dmg),
      triggerGlobalHitStop: (f, s) => this.triggerGlobalHitStop(f, s),
      playSound: (s) => this.playMappedSfx(s),
    };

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

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      updateEnemy(enemy, this.heroes, this.cameraX, this.cameraX + SCREEN_W, {
        damageHero: (h, dmg, kbx, kd) => this.damageHero(h, dmg, kbx, kd),
        spawnProjectile: (pr) => this.projectiles.push(pr),
        spawnEnemy: (kind, x, y) => this.enemies.push(createEnemy(kind, x, y)),
        spawnParticles: (x, y, z, col, count, spd, glow, kind) =>
          this.vfx.spawnParticles(x, y, z, col, count, spd, glow, kind),
        spawnText: (x, y, z, text, col, scale) => this.vfx.spawnText(x, y, z, text, col, scale),
        playSound: (s) => this.playMappedSfx(s),
      });

      if (enemy.state === 'dead' && enemy.stateFrame > 38) {
        this.enemies.splice(i, 1);
      }
    }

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
            this.lastClearedStage = 1;
            this.stageClearDelay = 120;
            this.bannerText = 'SUB-ZERO CYCLIST DEFEATED! TO THE E-BIKE!';
            this.bannerTimer = 120;
            this.totalStageScore = this.heroes.reduce((sum, h) => sum + h.score, 0);
          } else if (activeLock.id === 'lock_boss_tony') {
            this.lastClearedStage = 2;
            this.stageClearDelay = 120;
            this.bannerText = 'BIG TONY DEFEATED! NEXT STOP: COPENHAGEN!';
            this.bannerTimer = 120;
            this.totalStageScore = this.heroes.reduce((sum, h) => sum + h.score, 0);
          } else if (activeLock.id === 'lock_boss_baron') {
            this.lastClearedStage = 3;
            this.stageClearDelay = 120;
            this.bannerText = 'BARON VON FLATPACK DISASSEMBLED! TO GERMANY!';
            this.bannerTimer = 120;
            this.totalStageScore = this.heroes.reduce((sum, h) => sum + h.score, 0);
          } else if (activeLock.id === 'lock_boss_klaus') {
            this.lastClearedStage = 4;
            this.stageClearDelay = 120;
            this.bannerText = 'MECHA-KLAUS SCRAPPED! FINAL STOP: BARCELONA!';
            this.bannerTimer = 120;
            this.totalStageScore = this.heroes.reduce((sum, h) => sum + h.score, 0);
          } else if (activeLock.id === 'lock_boss_mastermind') {
            this.lastClearedStage = 5;
            this.stageClearDelay = 130;
            this.bannerText = 'EL JEFE SUPREMO DEFEATED! WORLD TOUR COMPLETE!!';
            this.bannerTimer = 130;
            this.totalStageScore = this.heroes.reduce((sum, h) => sum + h.score, 0);
          } else {
            this.bannerText = 'AREA CLEAR — PUSH FORWARD!';
            this.bannerTimer = 85;
            this.sound.playGoChime();
          }
        }
      }
    }

    // Play arcade GO! chime on first clear after opening street brawl
    const showGoNow =
      !activeLock &&
      this.enemies.filter((e) => e.state !== 'dead').length === 0 &&
      this.stageClearDelay === 0;
    if (showGoNow && !this.goArrowWasShown) {
      this.sound.playGoChime();
    }
    this.goArrowWasShown = showGoNow;

    if (this.stageClearDelay > 0) {
      this.stageClearDelay--;
      if (this.stageClearDelay === 0) {
        if (isStage5) {
          this.phase = 'stage_clear';
          this.menuNavCooldown = 30;
          this.sound.playTheme('victory');
        } else if (isStage4) {
          // Seamless Altered Beast World Tour Finale: Stage 4 Germany -> Stage 5 Barcelona!
          this.startStage5(true);
        } else if (isStage3) {
          this.startStage4(true);
        } else if (isStage2) {
          this.startStage3(true);
        } else {
          this.startEBikeJoust();
        }
        return;
      }
    }

    this.updateStageProjectiles();
    for (const prop of this.props) {
      if (prop.flashFrames > 0) prop.flashFrames--;
    }
    this.updatePickups();
    if (isStage1) this.updateScooters();
    this.vfx.update(() => this.sound.playShellClink());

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
      p.prevX = p.x;
      p.prevY = p.y;
      p.prevZ = p.z;
      p.life--;

      if (p.kind === 'mjolnir_keg') {
        p.spinAngle = (p.spinAngle ?? 0) + 0.42;
        if (!p.returning && p.life <= Math.floor(p.maxLife * 0.5)) {
          p.returning = true;
          p.vx = -p.vx * 1.1;
          p.hitIds.clear();
          p.knockdown = true;
        }
        if (p.returning) {
          const owner = this.heroes.find((h) => h.id === p.ownerId);
          if (owner) {
            p.y += Math.sign(owner.y - p.y) * 1.8;
            if (Math.abs(owner.x - p.x) < 24 && Math.abs(owner.y - p.y) < 22) {
              p.life = 0;
            }
          }
        }
      }

      if (p.kind === 'bifrost_decoy') {
        if (p.life === 1) {
          this.playMappedSfx('suplex');
          this.triggerGlobalHitStop(4, 5);
          this.vfx.spawnParticles(p.x, p.y, 40, '#ff4d6d', 16, 4.8, true, 'prism');
          this.vfx.spawnParticles(p.x, p.y, 40, '#ffe066', 16, 4.8, true, 'prism');
          const owner = this.heroes.find((h) => h.id === p.ownerId) ?? this.heroes[0];
          for (const e of this.enemies) {
            if (e.state === 'dead') continue;
            if (Math.abs(e.x - p.x) < 88 && Math.abs(e.y - p.y) < 44) {
              this.damageEnemy(e, owner, p.damage, Math.sign(e.x - p.x || 1) * 5.6, 6.0, true);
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
            Math.abs(e.x - p.x) < p.radius + (e.isBoss ? 26 : 16) &&
            Math.abs(e.y - p.y) < HIT_DEPTH_TOLERANCE
          ) {
            p.hitIds.add(e.id);
            this.damageEnemy(
              e,
              owner,
              p.damage,
              Math.sign(p.vx || 1) * (p.knockdown ? 5.6 : 2.8),
              p.knockdown ? 5.6 : 0,
              p.breaksShield
            );
            if (!p.piercing) {
              p.life = 0;
              break;
            }
          }
        }

        for (const prop of this.props) {
          if (prop.destroyed || p.hitIds.has(prop.id)) continue;
          if (Math.abs(prop.x - p.x) < p.radius + 18 && Math.abs(prop.y - p.y) < HIT_DEPTH_TOLERANCE) {
            p.hitIds.add(prop.id);
            this.damageProp(prop, owner, p.damage);
            if (!p.piercing) {
              p.life = 0;
              break;
            }
          }
        }
      } else {
        for (const h of this.heroes) {
          if (h.action === 'ko' || h.invulnFrames > 0) continue;
          if (
            Math.abs(h.x - p.x) < p.radius + 14 &&
            Math.abs(h.y - p.y) < HIT_DEPTH_TOLERANCE - 2 &&
            h.z < 38
          ) {
            this.damageHero(h, p.damage, Math.sign(p.vx || -1) * 3.4, p.knockdown);
            p.life = 0;
            break;
          }
        }
      }

      if (p.life <= 0 || p.x < this.cameraX - 80 || p.x > this.cameraX + SCREEN_W + 80) {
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

      for (const h of this.heroes) {
        if (h.action === 'ko') continue;
        if (Math.abs(h.x - item.x) < 28 && Math.abs(h.y - item.y) < 24) {
          this.sound.playPickup();
          if (item.kind === 'tallboy') {
            const heal = Math.round(h.maxHp * 0.25);
            h.hp = Math.min(h.maxHp, h.hp + heal);
            this.vfx.spawnText(item.x, item.y, 44, `TALLBOY +${heal}HP`, '#35d07f', 1.0);
          } else if (item.kind === 'crowler') {
            const heal = Math.round(h.maxHp * 0.45);
            h.hp = Math.min(h.maxHp, h.hp + heal);
            this.vfx.spawnText(item.x, item.y, 44, `CROWLER +${heal}HP`, '#5ce1e6', 1.05);
          } else if (item.kind === 'growler') {
            const heal = Math.round(h.maxHp * 0.8);
            h.hp = Math.min(h.maxHp, h.hp + heal);
            this.vfx.spawnText(item.x, item.y, 44, `GROWLER +${heal}HP!`, '#ffe066', 1.12);
          } else if (item.kind === 'pink_donut') {
            h.score += 500;
            h.overdrive = Math.min(MAX_OVERDRIVE, h.overdrive + 30);
            this.vfx.spawnText(item.x, item.y, 44, 'PINK DONUT +500 & SP!', '#ff7eb9', 1.05);
          } else if (item.kind === 'bec_roll') {
            const heal = Math.round(h.maxHp * 0.35);
            h.hp = Math.min(h.maxHp, h.hp + heal);
            h.score += 400;
            h.overdrive = Math.min(MAX_OVERDRIVE, h.overdrive + 25);
            this.vfx.spawnText(item.x, item.y, 44, 'BACON EGG & CHEESE!', '#ffae42', 1.08);
          } else if (item.kind === 'polser') {
            const heal = Math.round(h.maxHp * 0.4);
            h.hp = Math.min(h.maxHp, h.hp + heal);
            h.score += 600;
            h.overdrive = Math.min(MAX_OVERDRIVE, h.overdrive + 35);
            this.vfx.spawnText(item.x, item.y, 44, 'HOT POLSER +HP & SP!', '#ff595e', 1.1);
          } else if (item.kind === 'pretzel') {
            const heal = Math.round(h.maxHp * 0.45);
            h.hp = Math.min(h.maxHp, h.hp + heal);
            h.score += 750;
            h.overdrive = Math.min(MAX_OVERDRIVE, h.overdrive + 40);
            this.vfx.spawnText(item.x, item.y, 44, 'BAVARIAN PRETZEL +HP & SP!', '#ffd166', 1.12);
          } else if (item.kind === 'paella') {
            const heal = Math.round(h.maxHp * 0.55);
            h.hp = Math.min(h.maxHp, h.hp + heal);
            h.score += 1000;
            h.overdrive = Math.min(MAX_OVERDRIVE, h.overdrive + 50);
            this.vfx.spawnText(item.x, item.y, 44, 'SEAFOOD PAELLA +HP & SP!', '#ff9f1c', 1.15);
          }
          this.pickups.splice(i, 1);
          break;
        }
      }
      if (item.life <= 0) this.pickups.splice(i, 1);
    }
  }

  private updateScooters(): void {
    if (this.cameraX > 850 && this.cameraX < 3400) {
      this.scooterTimer--;
      if (this.scooterTimer <= 0) {
        this.scooterTimer = 260 + Math.floor(Math.random() * 140);
        const fromRight = Math.random() > 0.35;
        const laneY = LANE_MIN_Y + 18 + Math.random() * (LANE_MAX_Y - LANE_MIN_Y - 36);
        const sx = fromRight ? this.cameraX + SCREEN_W + 40 : this.cameraX - 40;
        this.scooters.push({
          id: nextUid('lime'),
          x: sx,
          prevX: sx,
          y: laneY,
          vx: fromRight ? -9.0 : 9.0,
          facing: fromRight ? -1 : 1,
          warningFrames: 55,
          active: true,
          hitIds: new Set(),
        });
      }
    }

    for (let i = this.scooters.length - 1; i >= 0; i--) {
      const sc = this.scooters[i];
      sc.prevX = sc.x;
      if (sc.warningFrames > 0) {
        sc.warningFrames--;
        sc.x = sc.facing === -1 ? this.cameraX + SCREEN_W + 32 : this.cameraX - 32;
        sc.prevX = sc.x;
        continue;
      }
      sc.x += sc.vx;

      for (const h of this.heroes) {
        if (h.action === 'ko' || h.invulnFrames > 0 || h.z > 20 || sc.hitIds.has(h.id)) continue;
        if (Math.abs(h.x - sc.x) < 28 && Math.abs(h.y - sc.y) < 18) {
          sc.hitIds.add(h.id);
          this.damageHero(h, 12, sc.facing * 5.6, true);
          this.vfx.spawnText(h.x, h.y, 76, 'SCOOTERED!', '#76ff03', 1.05);
        }
      }
      for (const e of this.enemies) {
        if (e.state === 'dead' || e.z > 20 || sc.hitIds.has(e.id)) continue;
        if (Math.abs(e.x - sc.x) < 28 && Math.abs(e.y - sc.y) < 18) {
          sc.hitIds.add(e.id);
          this.damageEnemy(e, this.heroes[0], 18, sc.facing * 6.4, 6.2, true);
        }
      }

      if (sc.x < this.cameraX - 100 || sc.x > this.cameraX + SCREEN_W + 100) {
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
    const scaledDamage = Math.round(damage * (1 + (hero.evolutionTier - 1) * 0.15));

    if (enemy.shieldHp > 0) {
      if (breaksShield) {
        enemy.shieldHp = 0;
        this.vfx.spawnText(enemy.x, enemy.y, 92, 'SHIELD SHATTERED!', '#ffe066', 1.1);
        this.vfx.spawnParticles(enemy.x, enemy.y, 50, '#5ce1e6', 18, 4.8, true, 'spark');
        enemy.localHitStopFrames = HITSTOP.SPECIAL;
        hero.localHitStopFrames = 3;
        this.shakeFrames = Math.max(this.shakeFrames, 8);
        this.shakeIntensity = Math.max(this.shakeIntensity, 4);
      } else {
        enemy.shieldHp = Math.max(0, enemy.shieldHp - scaledDamage * 0.65);
        enemy.vx = knockbackX * 0.4;
        enemy.flashFrames = 4;
        this.playMappedSfx('hit');
        this.vfx.spawnText(enemy.x, enemy.y, 84, 'BLOCKED', '#9eb8d9', 0.9);
        return;
      }
    }

    enemy.hp -= scaledDamage;
    enemy.flashFrames = 6;
    hero.comboCount++;
    hero.comboTimer = 110;
    hero.overdrive = Math.min(MAX_OVERDRIVE, hero.overdrive + Math.max(3, Math.round(scaledDamage * 0.45)));
    hero.score += Math.round(scaledDamage * (1 + hero.comboCount * 0.1));

    const isHeavy = scaledDamage >= 18 || launchZ > 0;
    this.playMappedSfx(isHeavy ? 'heavy' : 'hit');
    const freeze = isHeavy ? HITSTOP.HEAVY : HITSTOP.LIGHT;
    enemy.localHitStopFrames = Math.max(enemy.localHitStopFrames, freeze);
    hero.localHitStopFrames = Math.max(hero.localHitStopFrames, Math.max(1, freeze - 1));
    this.shakeFrames = Math.max(this.shakeFrames, isHeavy ? 7 : 3);
    this.shakeIntensity = Math.max(this.shakeIntensity, isHeavy ? 3.5 : 1.5);

    this.vfx.spawnHitSparks(enemy.x, enemy.y, 52, isHeavy);
    this.vfx.spawnText(
      enemy.x,
      enemy.y,
      82,
      `${scaledDamage}`,
      isHeavy ? '#ffe066' : '#ffffff',
      isHeavy ? 1.1 : 0.92
    );

    if (freezeFrames > 0) {
      enemy.freezeFrames = enemy.isBoss ? Math.round(freezeFrames * 0.45) : freezeFrames;
      enemy.state = 'frozen';
      this.vfx.spawnText(enemy.x, enemy.y, 96, 'FROZEN!', '#9ff7ff', 1.05);
    } else if (enemy.hp <= 0) {
      enemy.hp = 0;
      enemy.state = 'dead';
      enemy.stateFrame = 0;
      enemy.vx = knockbackX * 1.1;
      enemy.vz = Math.max(launchZ, 5.6);
      hero.score += enemy.scoreValue;
      this.sound.playKO();
      if (enemy.isBoss) {
        this.triggerGlobalHitStop(HITSTOP.KO, 7);
      }
      this.vfx.spawnParticles(enemy.x, enemy.y, 44, '#ff4d6d', 18, 4.8, true, 'spark');
      this.vfx.spawnText(enemy.x, enemy.y, 94, enemy.isBoss ? 'BOSS K.O.!!' : 'K.O.!', '#ff4d6d', 1.2);
      if (!enemy.isBoss && Math.random() < 0.24) {
        const snack =
          this.phase === 'stage5'
            ? 'paella'
            : this.phase === 'stage4'
              ? 'pretzel'
              : this.phase === 'stage3'
                ? 'polser'
                : this.phase === 'stage2'
                  ? 'bec_roll'
                  : 'pink_donut';
        this.spawnPickup(Math.random() < 0.55 ? 'tallboy' : snack, enemy.x, enemy.y);
      }
    } else if (launchZ > 0 && (!enemy.isBoss || launchZ > 6.2)) {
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
    hero.hudFlashFrames = 14;
    hero.invulnFrames = knockdown ? 48 : 26;
    hero.comboCount = 0;
    hero.overdrive = Math.min(MAX_OVERDRIVE, hero.overdrive + 7);
    hero.localHitStopFrames = HITSTOP.LIGHT;
    this.playMappedSfx('hit');
    this.shakeFrames = Math.max(this.shakeFrames, 6);
    this.shakeIntensity = Math.max(this.shakeIntensity, 3);
    this.vfx.spawnParticles(hero.x, hero.y, 48, '#ff4d6d', 8, 3.4, true, 'spark');
    this.vfx.spawnText(hero.x, hero.y, 88, `-${damage}`, '#ff4d6d', 1.0);

    if (hero.hp <= 0) {
      if (hero.lives > 1) {
        hero.lives--;
        hero.hp = hero.maxHp;
        hero.displayHp = hero.maxHp;
        hero.action = 'knockdown';
        hero.actionFrame = 0;
        hero.vz = 6.2;
        hero.vx = knockbackX;
        hero.invulnFrames = 90;
        this.vfx.spawnText(hero.x, hero.y, 98, 'SECOND WIND!', '#ffe066', 1.2);
      } else {
        hero.hp = 0;
        hero.lives = 0;
        hero.action = 'ko';
        hero.vz = 5.8;
        hero.vx = knockbackX;
        this.sound.playKO();
      }
    } else if (knockdown) {
      hero.action = 'knockdown';
      hero.actionFrame = 0;
      hero.vx = knockbackX;
      hero.vz = 5.8;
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
    this.vfx.spawnParticles(prop.x, prop.y, 26, '#c48f47', 8, 3.2, false, 'wood');

    if (prop.hp <= 0) {
      prop.destroyed = true;
      hero.score += 150;
      this.playMappedSfx('heavy');
      this.shakeFrames = Math.max(this.shakeFrames, 6);
      this.shakeIntensity = Math.max(this.shakeIntensity, 3);
      if (prop.loot === 'explosion') {
        this.vfx.spawnDecal('scorch', prop.x, prop.y, 48);
        this.vfx.spawnText(prop.x, prop.y, 68, 'KOMBUCHA BLAST!', '#7dff66', 1.18);
        this.vfx.spawnParticles(prop.x, prop.y, 32, '#7dff66', 24, 5.4, true, 'spark');
        for (const e of this.enemies) {
          if (e.state === 'dead') continue;
          if (Math.abs(e.x - prop.x) < 118 && Math.abs(e.y - prop.y) < 54) {
            this.damageEnemy(e, hero, 28, Math.sign(e.x - prop.x || 1) * 6.2, 6.6, true);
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
      z: 10,
      vz: 5.2,
      life: 900,
    });
  }

  private triggerGlobalHitStop(frames: number, shake = 0): void {
    this.globalHitStopFrames = Math.max(this.globalHitStopFrames, frames);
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

  public render(alpha = 1): void {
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
    if (this.phase === 'controls_brief') {
      this.hud.drawControlsBriefScreen(
        ctx,
        this.selectedHero,
        this.playMode,
        this.selectedStartStage,
        this.pendingEBikeLaunch,
        this.tick
      );
      return;
    }

    ctx.fillStyle = '#070911';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    // Interpolated camera X for silky 60-120 Hz scrolling!
    const renderCamX = this.prevCameraX + (this.cameraX - this.prevCameraX) * alpha;

    ctx.save();
    if (this.shakeFrames > 0) {
      const mag = this.shakeIntensity * (this.shakeFrames / 12);
      ctx.translate(
        Math.round((Math.random() - 0.5) * mag * 2),
        Math.round((Math.random() - 0.5) * mag * 2)
      );
    }

    const lights: LightSource[] = [];
    const isStage2 = this.phase === 'stage2';
    const isStage3 = this.phase === 'stage3';
    const isStage4 = this.phase === 'stage4';
    const isStage5 = this.phase === 'stage5';

    if (this.phase === 'ebike_joust' && this.ebikeState) {
      renderEBikeJoust(ctx, this.ebikeState, this.projectiles, this.vfx.particles, alpha, this.tick, lights);
      this.actors.drawFloatingTexts(ctx, this.vfx.texts, 0);
      this.portland.drawForegroundAndLighting(ctx, 0, lights, false);
      ctx.restore();
      renderEBikeHud(ctx, this.ebikeState);
    } else {
      // Layers 1-3: Locale-Specific Sky, Landmarks, Ground Plane & Puddles!
      if (isStage5) {
        this.barcelona.drawBackground(ctx, renderCamX, this.tick, lights);
      } else if (isStage4) {
        this.germany.drawBackground(ctx, renderCamX, this.tick, lights);
      } else if (isStage3) {
        this.denmark.drawBackground(ctx, renderCamX, this.tick, lights);
      } else if (isStage2) {
        this.longIsland.drawBackground(ctx, renderCamX, this.tick, lights);
      } else {
        this.portland.drawBackground(ctx, renderCamX, this.tick, lights, this.stormFlash);
      }
      // PC-Class Real-Time Puddle Reflections of live heroes & enemies!
      const reflectActors: Array<{
        x: number;
        y: number;
        z: number;
        color: string;
        accent: string;
        width: number;
        height: number;
        drawMirrored?: (ctx: CanvasRenderingContext2D, sx: number, groundY: number, z: number) => boolean;
      }> = [];
      for (const h of this.heroes) {
        if (h.action === 'ko') continue;
        reflectActors.push({
          x: h.prevX + (h.x - h.prevX) * alpha,
          y: h.prevY + (h.y - h.prevY) * alpha,
          z: h.prevZ + (h.z - h.prevZ) * alpha,
          color: h.heroId === 'odin' ? '#4e5e2e' : '#7a1c2d',
          accent: h.heroId === 'odin' ? '#e8682c' : '#5ce1e6',
          width: 24,
          height: 92,
          drawMirrored: (rctx, sx, gy, gz) =>
            this.sprites.drawHeroMirroredReflection(rctx, h, sx, gy, gz, this.tick),
        });
      }
      for (const e of this.enemies) {
        if (e.state === 'dead') continue;
        reflectActors.push({
          x: e.prevX + (e.x - e.prevX) * alpha,
          y: e.prevY + (e.y - e.prevY) * alpha,
          z: e.prevZ + (e.z - e.prevZ) * alpha,
          color: e.isBoss ? '#4de8ff' : '#2b314a',
          accent: e.isBoss ? '#ff4d94' : '#d9445f',
          width: e.isBoss ? 44 : 22,
          height: e.isBoss ? 120 : 88,
          drawMirrored: (rctx, sx, gy, gz) =>
            this.sprites.drawEnemyMirroredReflection(rctx, e, sx, gy, gz, this.tick),
        });
      }
      if (isStage5) {
        this.barcelona.drawActorPuddleReflections(ctx, renderCamX, reflectActors, this.tick);
      } else if (isStage4) {
        this.germany.drawActorPuddleReflections(ctx, renderCamX, reflectActors, this.tick);
      } else if (isStage3) {
        this.denmark.drawActorPuddleReflections(ctx, renderCamX, reflectActors, this.tick);
      } else if (isStage2) {
        this.longIsland.drawActorPuddleReflections(ctx, renderCamX, reflectActors, this.tick);
      } else {
        this.portland.drawActorPuddleReflections(ctx, renderCamX, reflectActors, this.tick);
      }
      // Ground impact craters/decals & Portland raindrop splash rings
      this.actors.drawDecals(ctx, this.vfx.decals, renderCamX);
      if (!isStage2 && !isStage3 && !isStage4 && !isStage5) {
        this.portland.drawSplashRings(ctx, this.vfx.splashes, renderCamX);
      }

      // Depth-sorted 2.5D entities
      type RenderEntry = { y: number; draw: () => void };
      const queue: RenderEntry[] = [];

      for (const prop of this.props) {
        if (prop.destroyed) continue;
        queue.push({ y: prop.y, draw: () => this.actors.drawProp(ctx, prop, renderCamX, lights) });
      }
      for (const item of this.pickups) {
        queue.push({
          y: item.y,
          draw: () => this.actors.drawPickup(ctx, item, renderCamX, this.tick, lights),
        });
      }
      for (const sc of this.scooters) {
        queue.push({
          y: sc.y,
          draw: () => this.actors.drawScooter(ctx, sc, renderCamX, alpha, this.tick, lights),
        });
      }
      for (const enemy of this.enemies) {
        queue.push({
          y: enemy.y,
          draw: () => this.actors.drawEnemy(ctx, enemy, renderCamX, alpha, this.tick, lights),
        });
      }
      for (const hero of this.heroes) {
        queue.push({
          y: hero.y,
          draw: () => this.actors.drawHero(ctx, hero, renderCamX, alpha, this.tick, lights),
        });
      }
      for (const proj of this.projectiles) {
        queue.push({
          y: proj.y + 1,
          draw: () => this.actors.drawProjectile(ctx, proj, renderCamX, alpha, this.tick, lights),
        });
      }

      queue.sort((a, b) => a.y - b.y);
      for (const entry of queue) entry.draw();

      // Shell casings & combat particles
      this.actors.drawShellCasings(ctx, this.vfx.shells, renderCamX);
      this.actors.drawParticles(ctx, this.vfx.particles, renderCamX);

      // Layers 4-5: Locale-Specific Weather!
      if (isStage5) {
        this.barcelona.drawForegroundAndWeather(ctx, renderCamX, lights, this.tick);
      } else if (isStage4) {
        this.germany.drawForegroundAndWeather(ctx, renderCamX, lights, this.tick);
      } else if (isStage3) {
        this.denmark.drawForegroundAndWeather(ctx, renderCamX, lights, this.tick);
      } else if (isStage2) {
        this.longIsland.drawForegroundAndWeather(ctx, renderCamX, lights, this.tick);
      } else {
        this.portland.drawForegroundAndLighting(ctx, renderCamX, lights, true);
      }
      this.actors.drawFloatingTexts(ctx, this.vfx.texts, renderCamX);

      ctx.restore();

      // Unshaken Safe-Area Arcade HUD!
      const zoneLabel = isStage5
        ? this.cameraX < 1100
          ? 'LAS RAMBLAS'
          : this.cameraX < 2200
            ? 'BARRI GOTIC & BEACH'
            : this.cameraX < 3300
              ? 'PARK GUELL'
              : 'SAGRADA PENTHOUSE'
        : isStage4
          ? this.cameraX < 1100
            ? 'MUNICH MARIENPLATZ'
            : this.cameraX < 2200
              ? 'AUTOBAHN A9'
              : this.cameraX < 3300
                ? 'BERLIN TECHNO DISTRICT'
                : 'IRON BREWERY FOUNDRY'
          : isStage3
            ? this.cameraX < 1100
              ? 'NYHAVN CANAL'
              : this.cameraX < 2200
                ? 'FLATPACK HAUS'
                : this.cameraX < 3300
                  ? 'TIVOLI GARDENS'
                  : 'ASSEMBLY DOCK'
            : isStage2
              ? this.cameraX < 1100
                ? 'MERRICK STRIP MALL'
                : this.cameraX < 2200
                  ? 'BAGEL ROW'
                  : this.cameraX < 3300
                    ? 'JONES BEACH BOARDWALK'
                    : "TONY'S PIZZERIA"
              : this.cameraX < 1100
                ? 'BURNSIDE STREET'
                : this.cameraX < 2200
                  ? 'FOOD CART PODS'
                  : this.cameraX < 3300
                    ? 'ST. JOHNS BRIDGE'
                    : 'WATERFRONT ARENA';

      const activeLock = this.locks.find((l) => l.active && !l.cleared);
      const boss = this.enemies.find((e) => e.isBoss);
      const showGo =
        !activeLock &&
        this.enemies.filter((e) => e.state !== 'dead').length === 0 &&
        this.stageClearDelay === 0;

      this.hud.drawStageHud(
        ctx,
        this.heroes,
        boss,
        zoneLabel,
        showGo,
        this.bannerText,
        this.bannerTimer,
        this.tick,
        isStage5
          ? 'STAGE 5: BARCELONA'
          : isStage4
            ? 'STAGE 4: GERMANY'
            : isStage3
              ? 'STAGE 3: DENMARK'
              : isStage2
                ? 'STAGE 2: LONG ISLAND'
                : 'STAGE 1: PORTLAND',
        isStage5
          ? 'THE FINAL TAPAS • LV5'
          : isStage4
            ? 'OKTOBERFEST OVERDRIVE • LV4'
            : isStage3
              ? 'SMORREBROD SHOWDOWN • LV3'
              : isStage2
                ? 'SUBURBAN FURY • LV2'
                : 'RAIN, COFFEE & CHAOS'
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
      const cleared5 = this.lastClearedStage === 5;
      const cleared4 = this.lastClearedStage === 4;
      const cleared3 = this.lastClearedStage === 3;
      const cleared2 = this.lastClearedStage === 2;
      this.hud.drawOverlayScreen(
        ctx,
        cleared5
          ? 'WORLD TOUR COMPLETE!!'
          : cleared4
            ? 'STAGE 4 CLEAR!'
            : cleared3
              ? 'STAGE 3 CLEAR!'
              : cleared2
                ? 'STAGE 2 CLEAR!'
                : 'STAGE 1 CLEAR!',
        cleared5
          ? 'YOU ARE OFFICIALLY THE BADDEST SCANDIS!'
          : cleared4
            ? 'GERMANY CONQUERED — MECHA-KLAUS SCRAPPED!'
            : cleared3
              ? 'DENMARK CONQUERED — BARON VON FLATPACK DISASSEMBLED!'
              : cleared2
                ? 'LONG ISLAND CONQUERED — BIG TONY DEFEATED!'
                : 'PORTLAND CONQUERED — E-BIKE JOUST COMPLETE',
        cleared5
          ? [
              `FINAL CAMPAIGN SCORE: ${this.totalStageScore}`,
              'EL JEFE SUPREMO DEFEATED — SYNDICATE SHATTERED!',
              'PORTLAND -> LONG ISLAND -> DENMARK -> GERMANY -> BARCELONA',
              'THE VALHALLAN PACKAGE IS SAFE. DRINKS ARE ON ODIN!',
            ]
          : [
              `TOTAL ARCADE SCORE: ${this.totalStageScore}`,
              cleared4
                ? 'BOSS DEFEATED: MECHA-KLAUS'
                : cleared3
                  ? 'BOSS DEFEATED: BARON VON FLATPACK'
                  : cleared2
                    ? 'BOSS DEFEATED: BIG TONY "TWO-SLICES"'
                    : 'BOSS DEFEATED: THE SUB-ZERO CYCLIST',
              cleared4
                ? 'FINAL STOP: STAGE 5 — BARCELONA ("THE FINAL TAPAS")'
                : cleared3
                  ? 'NEXT STOP: STAGE 4 — GERMANY ("OKTOBERFEST OVERDRIVE")'
                  : cleared2
                    ? 'NEXT STOP: STAGE 3 — DENMARK ("THE SMORREBROD SHOWDOWN")'
                    : 'NEXT STOP: STAGE 2 — LONG ISLAND, NY ("SUBURBAN FURY")',
              cleared4
                ? 'Tier 5 FULL ASGARDIAN ASCENSION awaits in Barcelona!'
                : cleared3
                  ? 'Tier 4 Valkyrie Warlord Evolution & Autobahn Brawl!'
                  : cleared2
                    ? 'Tier 3 Storm-Forged Evolution & Baron Von Flatpack!'
                    : 'Tracksuit Goons, Seagulls & Big Tony "Two-Slices"!',
            ],
        cleared5
          ? 'PRESS ENTER / ATTACK TO PLAY AGAIN'
          : 'PRESS ENTER / ATTACK TO RETURN TO TITLE',
        cleared5 ? '#ffd100' : cleared4 ? '#d894ff' : cleared3 ? '#56e39f' : '#ffe066'
      );
    } else if (this.phase === 'game_over') {
      const score = this.heroes.reduce((s, h) => s + h.score, 0) + (this.ebikeState?.score ?? 0);
      this.hud.drawOverlayScreen(
        ctx,
        'GAME OVER',
        'THE SYNDICATE GOT AWAY WITH THE PACKAGE...',
        [
          `FINAL SCORE: ${score}`,
          'Tip: Use Gungnir Rail-Shot (L) to shatter enemy shields',
          'and Fimbulwinter Riff (U) to freeze rushing crowds!',
        ],
        'PRESS ENTER / ATTACK TO TRY AGAIN',
        '#ff4d6d'
      );
    }
  }
}
