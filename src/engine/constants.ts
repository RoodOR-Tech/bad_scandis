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

// Overdrive meter
export const MAX_OVERDRIVE = 100;

// Hit-stop durations in 60 Hz frames (localized on heavy hits, global on Overdrive/KO)
export const HITSTOP = {
  LIGHT: 2,
  HEAVY: 4,
  SPECIAL: 5,
  SUPLEX: 7,
  KO: 8,
} as const;

// Pre-allocated zero-GC pool capacities
export const POOL_CAPS = {
  PARTICLES: 512,
  SPLASHES: 96,
  SHELLS: 64,
  DECALS: 24,
  TEXTS: 32,
} as const;
