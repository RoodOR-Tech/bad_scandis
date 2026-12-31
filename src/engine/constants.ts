// Core locked 60 Hz HD-2D Hi-Bit arcade constants for Bad Scandi's (v0.2)

export const SCREEN_W = 640;
export const SCREEN_H = 360;

export const FIXED_FPS = 60;
export const FIXED_DT = 1 / FIXED_FPS;
export const MAX_FRAME_DT = 0.05; // Tight clamp for 60-120 Hz mobile smoothness

// Mobile safe-area logical insets inside 640x360
export const HUD_SAFE = {
  TOP: 6,
  SIDE: 14,
  BOTTOM: 8,
} as const;

// 2.5D Belt-Scrolling walkable asphalt ground band
export const LANE_MIN_Y = 204;
export const LANE_MAX_Y = 334;

// Hi-Bit Sprite Cell Standard
export const HERO_CELL_W = 96;
export const HERO_CELL_H = 128;

// World physics (scaled proportionally for 640x360 Hi-Bit fighters)
export const GRAVITY = 0.56;
export const HIT_DEPTH_TOLERANCE = 22;
export const GROUND_FRICTION = 0.78;

// Stage 1: Portland ("Rain, Coffee & Chaos")
export const STAGE_1_WIDTH = 4480;

// Special Energy (SP) economy & Hold-to-Charge constants
export const MAX_OVERDRIVE = 100;
export const SPECIAL_COSTS = {
  FWD: 30,
  DEF: 35,
  DEF_EMERGENCY_HP: 12,
  OVERDRIVE: 100,
} as const;
export const ENERGY_REGEN_PER_TICK = 0.08; // ~4.8 SP/sec passive SoR3-style recharge
export const CHARGE_FRAMES = 36; // 0.60s hold-to-charge threshold at 60 Hz

// Hit-stop durations in 60 Hz frames (localized on heavy hits, global on Overdrive/KO)
export const HITSTOP = {
  LIGHT: 2,
  HEAVY: 4,
  SPECIAL: 5,
  SUPLEX: 7,
  KO: 8,
} as const;

// Pre-allocated zero-GC desktop VFX pool capacities (4x PC headroom)
export const POOL_CAPS = {
  PARTICLES: 2048,
  SPLASHES: 220,
  SHELLS: 160,
  DECALS: 64,
  TEXTS: 48,
} as const;
