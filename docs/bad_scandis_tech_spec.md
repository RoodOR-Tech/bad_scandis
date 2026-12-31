# *Bad Scandi's* — Technical Specification (v0.3 — PC Browser HD-2D Hi-Bit Architecture)

This document defines the rendering, asset pipeline, animation, 2D lighting, audio, and performance architecture for *Bad Scandi's* on **PC Web Browsers** (16:9 1080p–4K fullscreen, Keyboard + Dual Gamepads/Fightsticks), leveraging desktop GPU/CPU horsepower for **Streets of Rage 3 + HD-2D Hi-Bit** richness at **60–144+ FPS**.

---

## 1. Display, Logical Resolution & Desktop Render Architecture

### 1.1 Internal Resolution & Crisp Integer Scaling
* **Logical Playfield:** **`640 × 360 px`** (native 16:9 Hi-Bit — exact `2×` to 720p, `3×` to 1080p, `4×` to 1440p, `6×` to 4K with nearest-neighbor crisp pixel presentation).
* **Walkable 2.5D Belt Band:** `LANE_MIN_Y = 204` to `LANE_MAX_Y = 334` (`130 px` depth range).
* **Desktop GPU Acceleration Path:**
  * Current v0.2/v0.3 renderer uses pre-baked offscreen tile/texture canvases + hardware-accelerated 2D compositing with masked real-time puddle reflections (neon + live actors) and dynamic lighting.
  * Planned WebGL2 upgrade path unlocks single-pass `diffuse + normalMap` per-pixel rim lighting, real-time Gaussian neon bloom, and optional authentic CRT aperture-grille post-processing with zero CPU overhead.

### 1.2 Desktop Fullscreen Viewport & Controls (Zero Mobile Clutter)
* Pure desktop arcade viewport (`16:9` aspect-locked, instant Fullscreen toggle, zero touch controls or portrait hints).
* Input priority: **PC Keyboard** (1P `WASD`+`J/K/L/U/I/O` or local 2P split `WASD` vs `Arrow Keys` + Numpad) and **Dual USB/Bluetooth Gamepads / Arcade Fightsticks** via the Web Gamepad API.
* Logical **`HUD_SAFE = { TOP: 6, SIDE: 14, BOTTOM: 8 }`** keeps all HUD portraits, meters, scores, and `"GO! >>>"` prompts framed cleanly with balanced arcade bezel margins.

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

## 6. Performance Guardrails (60–144+ FPS on PC Browsers)

### 6.1 Fixed 60 Hz Simulation + Interpolated High-Refresh Rendering
To guarantee deterministic combat frame data across 60 Hz, 120 Hz, 144 Hz, and 240 Hz desktop monitors (and future WebRTC rollback online co-op):
* All combat physics, AI, hitboxes, cooldowns, and localized hit-stop run strictly at **`FIXED_DT = 1 / 60` s** (`max accumulator clamp = 0.05 s`).
* Every dynamic entity and the stage camera store `(prevX, prevY, prevZ)` copied at the start of each fixed tick.
* The render loop runs at native monitor refresh rate using `alpha = accumulator / FIXED_DT`:
  ```ts
  const renderX = entity.prevX + (entity.x - entity.prevX) * alpha;
  const renderY = entity.prevY + (entity.y - entity.prevY) * alpha;
  const renderZ = entity.prevZ + (entity.z - entity.prevZ) * alpha;
  ```

### 6.2 Zero-GC Pre-Allocated Desktop VFX Pools (4× Capacity)
Desktop CPU/RAM allows generous persistent debris, rain, and combat density with zero per-frame GC allocations:

| Pool | Desktop Capacity | Notes |
| :--- | :---: | :--- |
| Combat Particles | `2048` | Sparks, hit rays, lightning forks, frost crystals, wood splinters, dust, prism trails |
| Rain Streaks | `420` | 3 parallax depth tiers (`130` far / `200` mid / `90` near) |
| Pavement Splash Rings | `220` | High-density ground ellipses across wet asphalt & puddles |
| Ejected Shell Casings | `160` | Gravity + 2-bounce brass shells persisting on wet asphalt |
| Active Projectiles | `128` | Blasters, rail-shots, kegs, kunai, cryo shards, drone lasers |
| Floating Damage / Callouts | `48` | Pre-pooled structs; edge-clamped so text never clips |
| Ground Decals (Cracks/Scorch) | `64` | Persistent Suplex craters, frost patches & Kombucha scorches |

### 6.3 Desktop Frame Budgets & Lighting Headroom
* **Target Hardware Baseline:** Mid-range Desktop/Laptop GPU (integrated Iris Xe / Apple M1 / GTX 1650 or better) in Chrome, Firefox, Edge, or Safari at 1080p–4K fullscreen.
* **Frame Budgets:**
  * Fixed 60 Hz Simulation CPU: **`< 2.0 ms`** per tick.
  * Render + Post-Processing: **`< 4.5 ms`** per frame (`< 6.9 ms` total for locked 144 Hz / `< 16.6 ms` for 60 Hz).
  * Simultaneous Dynamic 2D Lights: Up to **`32` active lights** (neon signs, streetlamps, muzzle flashes, storm lightning, Norse specials, cryo boss aura) + real-time puddle reflections of both neon signs and live passing actors.
  * Texture Atlas VRAM Budget per Stage: **`≤ 128 MB`** uncompressed (up to `4096 × 4096` packed diffuse + normal atlases).

---

## 7. Engineering Implementation Roadmap (v0.1 → v0.2 Stage 1 Gate)

1. **Resolution & Interpolation Upgrade:** Upgrade logical canvas from `480×270` → `640×360`, add `prevX/prevY/prevZ` render interpolation to [`FixedLoop`](../src/engine/loop.ts) and entity structs, and switch hit-stop to per-entity localized freeze frames.
2. **Pre-Allocated Pools & Atlas Pipeline:** Add `ObjectPool<T>` for particles, rain, splashes, shell casings, and decals; upgrade [`SpriteSheetRegistry`](../src/render/spriteRegistry.ts) to consume packed `AtlasManifest` diffuse + normal sheets with pivot & hitbox sockets.
3. **Hi-Bit Hero & Enemy Art Pass:** Author/bake `96×128` articulated hero sprites (Odin's Marksman & Ant matching `public/portraits/`) and Stage 1 enemies + `160×144` Sub-Zero Cyclist with full mandatory frame budgets and grounded dark contact shadows.
4. **5-Layer Burnside Environment & Wet Lighting Pass:** Build textured multi-layer Portland tiles (weathered brick, fire escapes, alleys, condensation windows, wet asphalt + puddle masks, passing foreground poles/lights, mist) and implement the masked puddle-reflection + normal-mapped 2D lighting pass.
5. **Safe-Area Styled HUD & Acceptance Verification:** Upgrade [`HudRenderer`](../src/render/hudRenderer.ts) with safe-area insets, segmented damage-trail health bars, rune-glowing overdrive meters, and kinetic `"GO! >>>"` audio-visual cue; profile at 60–120 FPS and sign off every item in the Stage 1 Acceptance Checklist (`docs/bad_scandis_gdd.md` §5).
