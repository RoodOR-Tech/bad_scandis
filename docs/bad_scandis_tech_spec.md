# *Bad Scandi's* — Technical Specification (v0.2 — HD-2D Hi-Bit Architecture)

This document defines the concrete rendering, asset pipeline, animation, 2D lighting, HUD, and performance architecture required to elevate *Bad Scandi's* from the v0.1 prototype to our **Streets of Rage 3 + HD-2D Hi-Bit** production benchmark while sustaining **60–120 FPS** on modern iOS and Android phones.

---

## 1. Display, Logical Resolution & Render Architecture

### 1.1 Internal Resolution & Scaling
* **Logical Playfield:** **`640 × 360 px`** (16:9 native Hi-Bit).
  * Scales cleanly at integer `2×` (`1280×720`), `3×` (`1920×1080`), and `4×` (`2560×1440`) with nearest-neighbor upscaling (`image-rendering: pixelated` / `GL_NEAREST`) so pixel clusters stay razor-sharp.
  * Walkable 2.5D belt band: `LANE_MIN_Y = 204` to `LANE_MAX_Y = 334` (`130 px` depth range, giving generous vertical lane dodging and clear fighter separation).
* **Rendering Backend Strategy:**
  * **Primary Production Renderer:** Lightweight **WebGL2 2D Sprite & Lighting Batcher** (zero heavy engine bloat, or PixiJS v8 custom filter pass) supporting single-pass diffuse + baked normal-map lighting, puddle-mask reflection shaders, and additive VFX blending.
  * **Fallback / Tooling Renderer:** HTML5 Canvas 2D renderer sharing the exact same atlas metadata (`AtlasManifest`) and pre-baked offscreen tile/light buffers for instant browser/headless testing.

### 1.2 Mobile Viewport & Safe-Area Handling
* Wrap the viewport canvas with CSS safe-area insets (`env(safe-area-inset-top)`, `env(safe-area-inset-left)`, `env(safe-area-inset-right)`, `env(safe-area-inset-bottom)`).
* Define a logical **`HUD_SAFE_INSET = { top: 6, side: 14, bottom: 8 }`** inside `640 × 360`. All top HUD elements, portraits, titles, `"GO! >>>"` prompts, and bottom control hints **must** lay out strictly within `[14, 626]` horizontally so zero characters clip on notched/rounded mobile screens or 16:9 desktop viewports.

---

## 2. Sprite Atlas, Resolution & Animation Pipeline

### 2.1 Locked Sprite Dimensions & Atlas Packing
* **Playable Hero Frame Cell:** **`96 × 128 px`** (`footPivot = { x: 48, y: 120 }`, standing body `~64 × 96 px`).
* **Standard Enemy Frame Cell:** **`96 × 128 px`** (`128 × 128 px` for mounted Unicycle Bruiser).
* **Boss Frame Cell:** **`160 × 144 px`** (The Sub-Zero Cyclist & future stage bosses).
* **Destructible Props:** **`48 × 64 px`** to **`64 × 80 px`** (wood-grain beer crates, CRT arcade cabinets, dented trash cans, frosted kombucha kegs) with 3 visual damage states (`intact`, `cracked`, `debris_chunks`).
* **Packed Texture Atlas Standard:**
  * Pack sprites into **single power-of-two PNG atlases** (`max 2048 × 2048 px` per sheet, `2 px` extruded gutter padding to prevent mip/edge bleed):
    1. `atlas_heroes_diffuse.png` + `atlas_heroes_normal.png` (Odin's Marksman + Ant + shared Norse weapons/ravens/keg)
    2. `atlas_stage1_actors_diffuse.png` + `atlas_stage1_actors_normal.png` (Portland enemies, Sub-Zero Cyclist boss, props, pickups, Lime scooters)
    3. `atlas_stage1_env_diffuse.png` + `atlas_stage1_env_normal.png` + `atlas_stage1_puddles_mask.png` (5-layer Portland parallax art, weathered brick/asphalt tiles, neon signs)
    4. `atlas_vfx_ui.png` (muzzle flashes, shell casings, rune rings, ice shards, hit-sparks, segmented HUD bezels, `"GO! >>>"` chevrons)
  * Companion JSON (`AtlasManifest`) defines exact UV rects, pivot offsets, and per-frame **hurtbox / hitbox / muzzle-socket** coordinates.

### 2.2 Animation State Machine & Frame Data Schema
Every character action is data-driven at **60 Hz** ticks with deterministic frame windows (compatible with future GGPO/rollback online co-op):

```ts
export interface AnimFrameSpec {
  frameId: string;           // UV lookup key in packed atlas
  durationTicks: number;     // Duration in 60 Hz ticks (e.g., 4..8)
  phase: 'windup' | 'active' | 'recovery';
  hitbox?: {
    offsetX: number;         // Relative to facing & footPivot
    offsetY: number;         // Altitude Z band
    width: number;
    height: number;
    depthTolerance: number;  // Default 20 px on 640x360
  };
  vfxSocket?: { x: number; y: number; event: string }; // e.g., 'muzzle_flash', 'shell_eject', 'axe_spark'
}

export interface CharacterAnimManifest {
  cellWidth: 96 | 128 | 160;
  cellHeight: 128 | 144;
  pivot: { x: number; y: number };
  states: Record<string, { loop: boolean; frames: AnimFrameSpec[] }>;
}
```

### 2.3 Mandatory Minimum Frame Counts & Combat Resource Rules
A build-time script (`scripts/validate-atlases.ts`) verifies every hero manifest contains at least:
* `idle`: 4–6 frames | `idle_flair`: 6–8 frames
* `walk`: 6–8 frames
* `attack1` (jab): 3–4f | `attack2` (cross/hook): 4f | `attack3` (snap/boot kick): 5–6f | `attack4` (roundhouse/hammerfist): 6–8f
* `charge_hold` (weapon charge stance + aura): 2f loop | `charge_attack` (`twin_blaster_burst` / `thunder_axe_cleave`, hold Attack 36 ticks = 0.6 s): 6–8f
* `jump_rise` / `jump_fall` / `land`: 6f total | `air_attack` (flying kick/knee): 4f
* `dash` (Sleipnir Slide / Shoulder Ram): 5–6f | `evade_roll_up` / `evade_roll_down` (SoR3 vertical roll): 6f each
* `hurt`: 3f | `knockdown`: 5f | `getup`: 4f
* `fwd_special` (`gungnir_rail` / `mjolnir_keg`, **30 SP**): 6–8f
* `def_special` (`bifrost_warp` / `fimbulwinter_riff`, **35 SP** or `12 HP` emergency cast): 6–8f
* `grapple_special` (`midgard_suplex`): 8–10f
* `overdrive` (`huginn_muninn` / `jormungandr_lariat`, **100 SP**): 6f

**Special Energy Economy (`0–100 SP`):**
* Hand-to-hand combo hits grant `+4..+12 SP`; slow *SoR3*-style passive recharge grants `+4.8 SP/sec` while active; Pink Donut Boxes grant `+35 SP`.
* Forward Special consumes `30 SP`; Defensive Special consumes `35 SP` (or `12 HP` emergency cast if `< 35 SP` and `HP > 14`); Overdrive consumes `100 SP`.

### 2.4 Grounded Contact Shadows
* Rendered in a dedicated pre-actor ground pass directly on top of the Layer 3 asphalt/puddle composite:
  * Soft dark two-layer ellipse (`outer rgba(5, 8, 16, 0.30)`, `inner core rgba(4, 6, 12, 0.62)`).
  * Dynamic height scaling: `scale = clamp(1 - z / 150, 0.38, 1.0)` and `alpha = clamp(1 - z / 190, 0.25, 1.0)`.
  * **Forbidden:** Bright colored player selection rings/ovals beneath feet.

---

## 3. 5-Layer Environment & Parallax Pipeline (Stage 1: Portland)

| Layer | Name | Parallax Factor | Content & Surface Detail Rules |
| :--- | :--- | :--- | :--- |
| **L1** | **Far Sky & Skyline** | `0.15x` | Stormy gradient, drifting cloud strata, Mt. Hood, downtown Portland towers with varied warm/cool lit windows, St. Johns Bridge gothic green arches + pulsing beacons. |
| **L2** | **Mid-Ground Streetfront** | `0.65x` (alleys/back) & `1.00x` (curb wall) | Modular **non-repeating** weathered brick buildings (`320 px` hero modules + randomized graffiti, drainpipes, AC units, wrought-iron fire escapes, dripping awnings, recessed alley steam vents, bar windows with glass condensation & interior silhouettes, mounted neon glass tubes with flicker curves). |
| **L3** | **Playable Asphalt & Props** | `1.00x` | Baked wet-asphalt tile strips (`256 × 160 px`) with aggregate noise, tar crack decals, faded yellow lane markings, storm grates, scattered curb litter/leaves, painted organic **puddle masks**, and Z-sorted textured props + actors. |
| **L4** | **Foreground Passing** | `1.30x` | Dark silhouetted cast-iron Burnside streetlamps, poster-wrapped utility poles, overhead power lines, and fast close-camera rain sheets passing smoothly over the bottom/top edges without blocking central combat sightlines. |
| **L5** | **Atmospheric Mist & Glow** | `0.40x` + Screen | Low-opacity drifting PNW fog bands separating L1/L2 from L3 + additive bloom halos around neon lights and Norse specials. |

---

## 4. 2D Lighting, Wet Puddle Reflections & VFX Engine

### 4.1 Multi-Pass 2D Lighting & Baked Normal Maps
Rendering pipeline executes in **5 deterministic passes** per frame:

1. **Pass 1 — World Diffuse (L1 + L2 + L3 Ground):** Draw parallax sky, weathered streetfronts, and textured asphalt into the main color buffer.
2. **Pass 2 — Wet Puddle Reflection Pass (Masked):**
   * Render vertically inverted neon signs, lit bar windows, and nearby bright combat VFX into a half-resolution (`320 × 180`) reflection FBO.
   * Composite onto Layer 3 **strictly clipped by `atlas_stage1_puddles_mask.png`**, applying a subtle horizontal sine-wave rain ripple (`sin(y * 0.65 + time * 7.5) * 1.5 px`) and Fresnel attenuation (`0.45–0.65` opacity).
3. **Pass 3 — Depth-Sorted Entities + Normal Buffer:**
   * Draw grounded contact shadows, then Y-sorted props, pickups, scooters, enemies, heroes, and projectiles.
   * Simultaneously (or via normal-atlas sampling in the sprite fragment shader), compute per-pixel **2D diffuse + rim lighting** against active lights using each sprite's baked normal map (`*_normal.png`):
     ```glsl
     vec3 N = normalize(texture(uNormalAtlas, vUv).rgb * 2.0 - 1.0);
     vec3 L = normalize(vec3(lightPos.xy - fragPos.xy, lightHeight));
     float atten = smoothstep(lightRadius, 0.0, distance(lightPos.xy, fragPos.xy));
     float ndotl = max(dot(N, L), 0.0);
     lightAccum += lightColor * lightIntensity * atten * (0.35 + 0.65 * ndotl);
     ```
   * Cap simultaneous dynamic point lights to **16 active lights** sorted by screen proximity (neon signs, streetlamps, muzzle flashes, Norse specials, cryo boss aura).
4. **Pass 4 — Rain, Splash Rings & Additive Combat VFX:**
   * 3-strata angled rain streaks (`far: 70`, `mid: 110`, `foreground: 45`) + animated pavement splash rings (`pool: 96`) spawned on Layer 3 `y ∈ [LANE_MIN_Y, LANE_MAX_Y]`.
   * Additive combat particles, shell casings, golden rune arcs, lightning forks, frost crystals, and hit-sparks.
5. **Pass 5 — Unshaken Safe-Area HUD & Optional Subtle CRT Pass:**
   * Always rendered **after** restoring camera screen-shake transform so the HUD never ghosts or jitters.

### 4.2 Combat VFX & Localized Hit-Stop
* **Localized Hit-Stop (`3–4` frames heavy melee/blaster finisher, `6–8` frames suplex/rail-shot/KO):**
  * Freeze only the attacker and impacted victim(s) (`entity.localHitStopFrames`) while applying `±1.5 px` high-frequency horizontal vibration to the struck entity—allowing background rain, neon flicker, shell casings, and co-op partner motion to stay fluid (preventing full-screen co-op hitching except on Overdrive/Boss KO global freezes!).
* **Ejecting Brass Shell Casings:** Pooled rigid-body sprites (`size 3×2 px`, gold/brass spin) spawned from P1's blaster socket on every shot (`vx = -facing * (1.2..2.4)`, `vz = 2.6..3.8`), bouncing twice off the ground plane `z = 0` before fading out after `90` ticks.
* **Norse Signature VFX Specifications:**
  * *Gungnir's Rail-Shot:* Rotating 24 px golden Elder Futhark rune ring at barrel + dual-layer beam (white core / gold halo) + lingering ember trail + radial metal shrapnel on shield shatter.
  * *Bifröst Warp-Step:* 5-stripe rainbow chromatic smear between origin & destination + pulsing rune hologram decoy exploding in prismatic ring.
  * *Mjölnir's Keg-Return:* Spinning oak/iron keg + cyan wind-vortex wake + double-hit spark burst on return catch.
  * *Fimbulwinter Riff:* Expanding jagged frost shockwave + translucent faceted ice-block sprite overlay with shatter chunks on thaw/break.
  * *Midgard Suplex:* Speed-lines during vertical ascent + persistent 180-tick cracked-asphalt ground decal + radial dust cloud on impact.

---

## 5. HUD Architecture & Dynamic Audio-Visual Cues

* **Top Arcade Bar Layout (`y: 6..48`, `x: 14..626`):**
  * **P1 Left Module (`x: 14..234`) & P2 Right Module (`x: 406..626`):**
    * `38 × 38 px` beveled metallic portrait frame rendering `public/portraits/odin.png` / `ant.png` (`imageSmoothingEnabled = false`) with reactive damage red flash & Overdrive gold/cyan border pulse.
    * **Segmented Health Bar (`148 × 11 px`):** 10 tick dividers, inner bevel highlight, dynamic color shift, plus a smooth delayed white/crimson **damage-trail bar** (`displayHp += (hp - displayHp) * 0.12`).
    * **Segmented Overdrive Bar (`148 × 7 px`):** 5 rune ticks, animated diagonal sheen sweep, glowing `OVR READY!` indicator at 100%.
  * **Center Stage Badge (`x: 244..396`):** Compact two-line stage & zone header (`STAGE 1: PORTLAND` / `BURNSIDE STREET`).
* **Dynamic `"GO! >>>"` Indicator:**
  * Positioned at top-right safe area (`x: 540..624, y: 58..82`, cleanly above `LANE_MIN_Y = 204`).
  * Slides in with ease-out bounce, cycling glowing gold/white chevrons (`>>>`) synced to a crisp 2-note retro FM chime (`G5 → C6`) on lock clear.
* **Boss Health Bar:** Bottom-center safe zone (`y: 326..352`, width `380 px`) with multi-phase color shift (Phase 1 cryo-cyan → Phase 2 overdrive magenta) and damage-trail drain.

---

## 6. Performance Guardrails (60–120 FPS on Modern Mobile)

### 6.1 Fixed 60 Hz Simulation + Interpolated Rendering
To guarantee deterministic combat frame data across 60 Hz, 90 Hz, and 120 Hz (iOS ProMotion / Android LTPO) displays:
* All combat physics, AI, hitboxes, cooldowns, and hit-stop run strictly at **`FIXED_DT = 1 / 60` s** (`max accumulator clamp = 0.05 s`).
* Every dynamic entity and the stage camera store `(prevX, prevY, prevZ)` copied at the start of each fixed tick.
* The render loop runs at native display refresh rate (`60–120 Hz`) using `alpha = accumulator / FIXED_DT`:
  ```ts
  const renderX = entity.prevX + (entity.x - entity.prevX) * alpha;
  const renderY = entity.prevY + (entity.y - entity.prevY) * alpha;
  const renderZ = entity.prevZ + (entity.z - entity.prevZ) * alpha;
  ```

### 6.2 Zero-GC Pre-Allocated Pools
No `new` allocations or array splicing inside hot 60 Hz / 120 Hz loops. All transient objects use fixed-capacity typed/struct pools with active-count swap-remove:

| Pool | Fixed Capacity | Notes |
| :--- | :---: | :--- |
| Combat Particles | `512` | Sparks, frost shards, lightning bits, dust, wood splinters |
| Rain Streaks | `240` | 3 parallax depth tiers (`70` far / `120` mid / `50` near) |
| Pavement Splash Rings | `96` | Animated ground ellipses clipped to walkable road |
| Ejected Shell Casings | `64` | Gravity + 2-bounce lifetime ring buffer |
| Active Projectiles | `64` | Blasters, rail-shots, kegs, kunai, cryo shards, drone lasers |
| Floating Damage / Callouts | `32` | Pre-pooled structs; drawn in single HUD pass |
| Ground Decals (Cracks/Scorch) | `24` | FIFO ring buffer for Suplex craters & Kombucha blasts |

### 6.3 Mobile Frame Budget, Draw Calls & Thermal Tiers
* **Target Hardware Baseline:** iPhone 13 / Pixel 7 (or equivalent mid-tier mobile GPU) in landscape via Capacitor WKWebView / Android WebView or mobile Safari/Chrome.
* **Hard Frame Budgets:**
  * Fixed 60 Hz Simulation CPU: **`< 3.5 ms`** per tick.
  * Render CPU + GPU Submission: **`< 5.0 ms`** per frame (`< 8.3 ms` total to hold locked 120 FPS on ProMotion, `< 16.6 ms` on 60 Hz).
  * Draw Calls: **`≤ 35 draw calls/frame`** via texture atlas batching.
  * Texture VRAM Footprint per Stage: **`≤ 64 MB`** uncompressed GPU memory (4 packed 2048² atlases max + 2 portraits).
* **Dynamic Thermal / Quality Scaling (Never Drops 60 Hz Combat):**
  * **High (Default):** Full `320×180` normal-mapped lightmap + puddle reflections + 240 rain streaks + 96 splashes.
  * **Balanced (Auto-fallback if rolling FPS < 55 for 3 s):** Half-density rain (`120` streaks), simplified radial light pools (skip per-pixel normal sampling on distant background), puddle reflection update every 2nd frame.
  * **Battery Saver (User Toggle):** Locked 60 FPS render cap, baked neon glow sprites without offscreen reflection FBO.

---

## 7. Engineering Implementation Roadmap (v0.1 → v0.2 Stage 1 Gate)

1. **Resolution & Interpolation Upgrade:** Upgrade logical canvas from `480×270` → `640×360`, add `prevX/prevY/prevZ` render interpolation to [`FixedLoop`](../src/engine/loop.ts) and entity structs, and switch hit-stop to per-entity localized freeze frames.
2. **Pre-Allocated Pools & Atlas Pipeline:** Add `ObjectPool<T>` for particles, rain, splashes, shell casings, and decals; upgrade [`SpriteSheetRegistry`](../src/render/spriteRegistry.ts) to consume packed `AtlasManifest` diffuse + normal sheets with pivot & hitbox sockets.
3. **Hi-Bit Hero & Enemy Art Pass:** Author/bake `96×128` articulated hero sprites (Odin's Marksman & Ant matching `public/portraits/`) and Stage 1 enemies + `160×144` Sub-Zero Cyclist with full mandatory frame budgets and grounded dark contact shadows.
4. **5-Layer Burnside Environment & Wet Lighting Pass:** Build textured multi-layer Portland tiles (weathered brick, fire escapes, alleys, condensation windows, wet asphalt + puddle masks, passing foreground poles/lights, mist) and implement the masked puddle-reflection + normal-mapped 2D lighting pass.
5. **Safe-Area Styled HUD & Acceptance Verification:** Upgrade [`HudRenderer`](../src/render/hudRenderer.ts) with safe-area insets, segmented damage-trail health bars, rune-glowing overdrive meters, and kinetic `"GO! >>>"` audio-visual cue; profile at 60–120 FPS and sign off every item in the Stage 1 Acceptance Checklist (`docs/bad_scandis_gdd.md` §5).
