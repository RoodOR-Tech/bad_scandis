export type HeroId = 'odin' | 'ant';

export type PlayMode = '1p_duo' | '1p_solo' | '2p_local';

export type GamePhase =
  | 'title'
  | 'select'
  | 'controls_brief'
  | 'stage1'
  | 'stage2'
  | 'stage3'
  | 'stage4'
  | 'stage5'
  | 'ebike_joust'
  | 'stage_clear'
  | 'game_over';

export type Facing = 1 | -1;

export interface InputState {
  moveX: number; // -1..1
  moveY: number; // -1..1
  upPressed: boolean;
  downPressed: boolean;
  leftPressed: boolean;
  rightPressed: boolean;
  attack: boolean;
  attackPressed: boolean;
  jump: boolean;
  jumpPressed: boolean;
  fwdSpecialPressed: boolean;
  defSpecialPressed: boolean;
  dashPressed: boolean;
  overdrivePressed: boolean;
  pausePressed: boolean;
  confirmPressed: boolean;
  backPressed: boolean;
  doubleTapDir: -1 | 0 | 1;
  doubleTapVert: -1 | 0 | 1; // Streets of Rage 3 vertical evade roll!
}

export type HeroAction =
  | 'idle'
  | 'walk'
  | 'jump'
  | 'attack1'
  | 'attack2'
  | 'attack3'
  | 'attack4'
  | 'charge_attack'
  | 'air_attack'
  | 'fwd_special'
  | 'def_special'
  | 'dash'
  | 'evade_roll'
  | 'suplex_grab'
  | 'suplex_leap'
  | 'suplex_slam'
  | 'overdrive'
  | 'hurt'
  | 'knockdown'
  | 'getup'
  | 'ko';

export interface HeroEntity {
  id: string;
  slot: 0 | 1;
  heroId: HeroId;
  name: string;
  subtitle: string;
  isAI: boolean;
  /** Altered Beast stage-by-stage evolution tier (1=Portland, 2=Long Island Runic Awakening, ..., 5=Asgardian Ascension) */
  evolutionTier: 1 | 2 | 3 | 4 | 5;
  /** Dramatic Altered Beast "POWER UP!" transformation timer */
  powerUpAnimFrames: number;
  x: number;
  y: number;
  z: number;
  prevX: number;
  prevY: number;
  prevZ: number;
  vx: number;
  vy: number;
  vz: number;
  facing: Facing;
  hp: number;
  displayHp: number; // Smooth SoR4 trailing damage-drain bar
  maxHp: number;
  lives: number;
  overdrive: number; // Special Energy (0..100 SP)
  score: number;
  comboCount: number;
  comboTimer: number;
  action: HeroAction;
  actionFrame: number;
  actionDuration: number;
  comboBuffered: boolean;
  chargeFrames: number;
  chargeReady: boolean;
  hitIdsThisSwing: Set<string>;
  invulnFrames: number;
  flashFrames: number;
  hudFlashFrames: number;
  localHitStopFrames: number;
  idleFrames: number;
  spawnBadgeFrames: number; // Subtle P1/P2 overhead micro-chevron fades cleanly
  specialCooldown: number;
  defCooldown: number;
  dashCooldown: number;
  rollDir: -1 | 1;
  // Odin overdrive: Huginn & Muninn ravens
  ravensTimer: number;
  ravenAngle: number;
  ravenZapCooldown: number;
  // El Monstro overdrive: Jörmungandr Lariat
  lariatTimer: number;
  // El Monstro suplex grabbed enemy id
  grabbedEnemyId: string | null;
}

export type EnemyKind =
  | 'hipster_ninja'
  | 'aggressive_barista'
  | 'unicycle_bruiser'
  | 'subzero_cyclist'
  | 'tracksuit_goon'
  | 'dive_seagull'
  | 'bouncer_bruiser'
  | 'big_tony'
  | 'hygge_assassin'
  | 'viking_cosplayer'
  | 'minimalist_thug'
  | 'baron_flatpack'
  | 'bavarian_bouncer'
  | 'techno_raver'
  | 'pretzel_knight'
  | 'mecha_klaus'
  | 'tapas_chef'
  | 'flamenco_duelist'
  | 'mosaic_golem'
  | 'mastermind_boss';

export type EnemyState =
  | 'spawn'
  | 'idle'
  | 'approach'
  | 'windup'
  | 'attack'
  | 'charge'
  | 'special'
  | 'hurt'
  | 'frozen'
  | 'grabbed'
  | 'knockdown'
  | 'getup'
  | 'dead';

export interface EnemyEntity {
  id: string;
  kind: EnemyKind;
  name: string;
  isBoss: boolean;
  x: number;
  y: number;
  z: number;
  prevX: number;
  prevY: number;
  prevZ: number;
  vx: number;
  vy: number;
  vz: number;
  facing: Facing;
  hp: number;
  displayHp: number;
  maxHp: number;
  shieldHp: number;
  maxShieldHp: number;
  state: EnemyState;
  stateFrame: number;
  stateDuration: number;
  aiCooldown: number;
  flashFrames: number;
  localHitStopFrames: number;
  freezeFrames: number;
  hitDone: boolean;
  phase: 1 | 2;
  mounted: boolean;
  attackPattern: number;
  scoreValue: number;
}

export type ProjectileKind =
  | 'blaster_bolt'
  | 'gungnir_rail'
  | 'mjolnir_keg'
  | 'raven_zap'
  | 'bifrost_decoy'
  | 'latte_splash'
  | 'ninja_kunai'
  | 'cryo_shard'
  | 'pizza_disc'
  | 'flatpack_bolt'
  | 'klaus_keg'
  | 'bureaucracy_seal'
  | 'ebike_bolt'
  | 'drone_laser';

export interface Projectile {
  id: string;
  kind: ProjectileKind;
  owner: 'player' | 'enemy';
  ownerId: string;
  x: number;
  y: number;
  z: number;
  prevX: number;
  prevY: number;
  prevZ: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  damage: number;
  piercing: boolean;
  breaksShield: boolean;
  knockdown: boolean;
  life: number;
  maxLife: number;
  hitIds: Set<string>;
  returning?: boolean;
  spinAngle?: number;
}

export type PropKind = 'beer_crate' | 'arcade_cabinet' | 'trash_can' | 'kombucha_keg';

export interface DestructibleProp {
  id: string;
  kind: PropKind;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  flashFrames: number;
  destroyed: boolean;
  loot: PickupKind | 'explosion' | null;
}

export type PickupKind =
  | 'tallboy'
  | 'crowler'
  | 'growler'
  | 'pink_donut'
  | 'bec_roll'
  | 'polser'
  | 'pretzel'
  | 'paella';

export interface PickupItem {
  id: string;
  kind: PickupKind;
  x: number;
  y: number;
  z: number;
  vz: number;
  life: number;
}

export interface ScooterHazard {
  id: string;
  x: number;
  y: number;
  prevX: number;
  vx: number;
  facing: Facing;
  warningFrames: number;
  active: boolean;
  hitIds: Set<string>;
}

export type ParticleKind = 'spark' | 'hit_ray' | 'lightning' | 'frost' | 'rune_ring' | 'dust' | 'wood' | 'prism';

export interface Particle {
  active: boolean;
  kind: ParticleKind;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  gravity: number;
  glow: boolean;
  angle: number;
}

export interface ShellCasing {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  angle: number;
  vAngle: number;
  bounces: number;
  life: number;
  maxLife: number;
}

export interface SplashRing {
  active: boolean;
  x: number; // world x
  y: number;
  life: number;
  maxLife: number;
  maxRadius: number;
}

export interface GroundDecal {
  active: boolean;
  kind: 'crater' | 'scorch' | 'frost_patch';
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
}

export interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  z: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface LightSource {
  x: number; // world x (or screen x if screenSpace)
  y: number;
  radius: number;
  color: string;
  intensity: number;
  screenSpace?: boolean;
  reflectInPuddles?: boolean;
}

export interface ArenaLock {
  id: string;
  triggerX: number;
  cameraX: number;
  cleared: boolean;
  active: boolean;
  bannerText: string;
  waves: Array<{
    enemies: Array<{ kind: EnemyKind; offsetX: number; y: number }>;
  }>;
  currentWave: number;
}

// E-Bike Joust state
export interface EBikeEnemy {
  id: string;
  kind: 'drone' | 'scooter_raider' | 'road_cone';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  shootTimer: number;
  flashFrames: number;
}

export interface EBikeJoustState {
  active: boolean;
  timerFrames: number;
  totalFrames: number;
  roadScroll: number;
  bikeX: number;
  bikeY: number;
  prevBikeX: number;
  prevBikeY: number;
  hp: number;
  displayHp: number;
  maxHp: number;
  invulnFrames: number;
  shootCooldown: number;
  railCooldown: number;
  axeSwingFrames: number;
  axeCooldown: number;
  score: number;
  enemiesDefeated: number;
  enemies: EBikeEnemy[];
  spawnTimer: number;
  speedBoostFrames: number;
}
