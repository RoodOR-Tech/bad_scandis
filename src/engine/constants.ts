// Core locked 60 Hz arcade constants for Bad Scandi's

export const SCREEN_W = 480;
export const SCREEN_H = 270;

export const FIXED_FPS = 60;
export const FIXED_DT = 1 / FIXED_FPS;
export const MAX_FRAME_DT = 0.1;

// 2.5D Belt-Scrolling walkable ground band
export const LANE_MIN_Y = 158;
export const LANE_MAX_Y = 250;

// World physics
export const GRAVITY = 0.44;
export const HIT_DEPTH_TOLERANCE = 18;
export const GROUND_FRICTION = 0.78;

// Stage 1: Portland ("Rain, Coffee & Chaos")
export const STAGE_1_WIDTH = 3360;

// Overdrive meter
export const MAX_OVERDRIVE = 100;

// Hit-stop durations in frames (60 Hz)
export const HITSTOP = {
  LIGHT: 3,
  HEAVY: 5,
  SPECIAL: 6,
  SUPLEX: 8,
  KO: 9,
} as const;
