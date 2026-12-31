# *Bad Scandi's* — Project Status & Resume Report

**Current Build:** `v0.5 PC HI-BIT` (Vite 6 + TypeScript + HTML5 Canvas + Web Audio API)
**Repository:** `https://github.com/RoodOR-Tech/bad_scandis` (`main`)
**Verification Status:** `npm run typecheck` clean • `npm test` **13/13 passing** • `npm run build` clean • Live browser playtests passed with **zero console errors** across Title, Select, Stage 1, and Stage 2.

---

## 1. Locked Design Decisions (Do Not Regress)

1. **Target Platform — PC Web Browser (Pivoted from Mobile):**
   - Fullscreen 16:9 desktop experience (`640 × 360` native Hi-Bit pixel canvas scaled cleanly to 1080p–4K), 60 Hz locked combat physics with interpolated rendering, Keyboard (1P + 2P Local Co-op) + Dual USB/Bluetooth Gamepads & Arcade Fightsticks.
   - Zero mobile touch overlays, zero mobile portrait hints.
2. **Playable Heroes (Matched to Reference Photos & Custom 16-Bit HUD Portraits):**
   - **Player 1 — Odin's Marksman** (`public/portraits/odin.png`): Glasses, dark brown swept-back hair & full trimmed beard, olive tactical jacket over burnt-orange tee, hip holster, dark cargo pants, combat boots. Archetype subtitle: `TACTICAL STRIKER • DUAL BLASTERS`.
   - **Player 2 — El Monstro** (`public/portraits/ant.png`): Clean-shaven grin, short sleek side-parted black hair, muscular arms, sleeveless black-and-crimson leather biker vest with cyan Thor bolt pin, War-Axe Guitar strapped across back during brawling. Archetype subtitle: `HEAVY BRAWLER • WAR-AXE GUITAR`.
   - *UI Rule:* **No height/weight measurements** on Character Select profile cards.
3. **Combat System (Hand-to-Hand Core + Hold-to-Charge + Special Energy):**
   - **Tap `J`/`Z` (4-Hit Combo):** Pure hand-to-hand martial arts/brawling (Odin: Jab → Cross → Snap Kick → Spinning Roundhouse; El Monstro: Heavy Jab → Body Hook → Boot Kick → Overhead Hammerfist), plus Flying Side-Kick / Flying Knee (`K` + `J`), Dash / Midgard Suplex (`I`), and *Streets of Rage 3* vertical lane evade roll (double-tap Up/Down).
   - **Hold `J`/`Z` (`0.6 s`) → Release (Free):** Signature weapon skill — Odin's **Twin-Blaster Burst** (3 shots + brass shell casings) / El Monstro's **Thunder-Axe Guitar Cleave** (guard-breaking launch cleave).
   - **Special Energy (`0–100 SP`, passive regen + combo gains):**
     - `L`/`C` (`30 SP`): **Gungnir's Rail-Shot** (shield-piercing golden railgun) / **Mjölnir's Keg-Return** (boomerang keg).
     - `U`/`V` (`35 SP` or `12 HP` emergency breakout): **Bifröst Warp-Step** (blink + exploding decoy) / **Fimbulwinter Riff** (area ice-freeze shockwave).
     - `O`/`Space` (`100 SP` Overdrive): **Huginn & Muninn** (orbiting auto-zapping pixel ravens) / **Jörmungandr Lariat** (lightning whirlwind clothesline).
4. ***Altered Beast* Stage-by-Stage Character Evolution (Tiers 1 → 5):**
   - Each major city visibly transforms both heroes (`"POWER UP!"` lightning pillar + muscle-flex pulse + evolved bigger/more intimidating 19-frame sprites + rising Norse sparks + `LV2`–`LV5` portrait badge) and scales combat power (`+15%` DMG, `+20` Max HP, `+15%` SP regen per tier). Full 5-stage matrix is locked in `docs/bad_scandis_gdd.md` Section 3.1.
5. **Visual Quality Guardrails:**
   - **Painted 16-bit Hi-Bit sprite atlases** (Streets of Rage 4 / TMNT: Shredder's Revenge standard) with dark pixel outlines, white `source-atop` arcade hit-flash silhouettes, and live mirrored wet-puddle sprite reflections.
   - **Grounded dark elliptical contact shadows only** — strictly **NO generic colored ovals/rings under feet**.
   - **Locale-distinct environments & enemies** — each city must have its own weather, palette, landmarks, pickups, enemies, and boss (avoid generic repeating brick facades!).

---

## 2. What Is Built & Playable Right Now

### Playable Stages & Modes
- **Title Screen (3 Options):**
  1. `[ PRESS START ] — STAGE 1: PORTLAND (RAIN)`
  2. `STAGE 2: LONG ISLAND — POWER UP! (TIER 2)` (direct jump-in!)
  3. `QUICK LAUNCH — E-BIKE JOUST DEMO`
- **Character & Co-op Select:** `1P + AI BUDDY`, `1P SOLO`, `2P LOCAL CO-OP` (clickable cards + keyboard/gamepad).
- **Stage 1: Portland, OR (*"Rain, Coffee & Chaos"*) — Tier 1:**
  - `src/render/portlandRenderer.ts` + `src/game/stage1Data.ts`
  - 5-layer parallax, 420-streak 3-speed rain, storm lightning & thunder, ground splash rings, masked puddle reflections, Lime scooter hazards, destructible crates/arcade cabs/kombucha kegs, tallboy/crowler/growler/pink donut pickups.
  - **Painted 8-Frame Hi-Bit Enemies & Boss:** Hipster Ninja Punk, Aggressive Barista (breakable stainless espresso tray shield), Unicycle Bruiser (mounted ram + dismounted brawler), and Boss **The Sub-Zero Cyclist** (`160 × 160`, cryo fat-bike + Phase 2 Overdrive).
- **Playable Transition — E-Bike Joust (`src/game/ebikeJoust.ts`):**
  - El Monstro drives & swings War-Axe Guitar while Odin blasts pursuing drones; clearing it automatically evolves both heroes into Stage 2!
- **Stage 2: Long Island, NY (*"Suburban Fury"*) — Tier 2 (*Runic Awakening*):**
  - `src/render/longIslandRenderer.ts` + `src/game/stage2Data.ts`
  - Golden-violet Atlantic sunset sky, Jones Beach Water Tower, Merrick Strip Mall → Bagel Row → Jones Beach Boardwalk → Tony's Two-Slices Courtyard, coastal wind gusts & swirling autumn leaves, foil-wrapped Bacon-Egg-and-Cheese (`bec_roll`) pickups.
  - **Tier 2 Evolved Heroes (19 frames each):** `odin_tier2_atlas.png` (obsidian-gold armored coat, molten-gold tunic, golden eyes & rune rim) & `ant_tier2_atlas.png` (storm-indigo shirt, blazing crimson vest, electrified cyan War-Axe Guitar & cyan rim).
  - **Painted 8-Frame Hi-Bit Long Island Enemies & Boss:** Tracksuit Goon, Airborne Boardwalk Dive-Bomb Seagull, Security Enforcer, and Boss **Big Tony "Two-Slices"** (`160 × 160`, flaming pizza peel cleave, spinning pepperoni pizza discs, Phase 2 Extra Cheese Overdrive).

### Packed Sprite Atlases (`public/sprites/`)
| File | Dimensions & Frames | Role |
| :--- | :--- | :--- |
| `odin_atlas.png` / `odin_tier2_atlas.png` | `640 × 512` (19 frames, `128 × 128`) | Odin's Marksman (Tier 1 & Tier 2 Evolved) |
| `ant_atlas.png` / `ant_tier2_atlas.png` | `640 × 512` (19 frames, `128 × 128`) | El Monstro (Tier 1 & Tier 2 Evolved) |
| `hipster_ninja_atlas.png` | `512 × 256` (8 frames, `128 × 128`) | Stage 1 Portland agile enemy |
| `aggressive_barista_atlas.png` | `512 × 256` (8 frames, `128 × 128`) | Stage 1 Portland shield enemy |
| `unicycle_bruiser_atlas.png` | `512 × 256` (8 frames, `128 × 128`) | Stage 1 Portland mounted/dismounted heavy |
| `subzero_cyclist_atlas.png` | `640 × 320` (8 frames, `160 × 160`) | Stage 1 Boss: The Sub-Zero Cyclist |
| `tracksuit_goon_atlas.png` | `512 × 256` (8 frames, `128 × 128`) | Stage 2 Long Island brawler |
| `dive_seagull_atlas.png` | `512 × 256` (8 frames, `128 × 128`) | Stage 2 Long Island airborne swooper |
| `bouncer_bruiser_atlas.png` | `512 × 256` (8 frames, `128 × 128`) | Stage 2 Long Island heavy enforcer |
| `big_tony_atlas.png` | `640 × 320` (8 frames, `160 × 160`) | Stage 2 Boss: Big Tony "Two-Slices" |

### Key Source Files
- `src/game/gameEngine.ts` — Main state machine, 60 Hz simulation, Stage 1/2/E-Bike orchestration, Tier damage scaling, render queue.
- `src/game/heroSystem.ts` — Hero combat combos, Hold-to-Charge, SP specials, AI buddy, `applyEvolutionTier`.
- `src/game/enemySystem.ts` — Stage 1 & Stage 2 enemy AI, Dive Seagull aerial AI, Sub-Zero Cyclist & Big Tony boss AI.
- `src/render/spriteRegistry.ts` — Atlas preloader, Tier 1/2 selector, 19-frame hero & 8-frame enemy pose resolvers, dynamic hit-flash silhouette canvas, mirrored puddle reflections.
- `src/render/actorRenderer.ts` — Hero/enemy combat VFX overlays, Tier 2+ rising Norse sparks & POWER UP beams, props, pickups, projectiles.
- `src/render/portlandRenderer.ts` & `src/render/longIslandRenderer.ts` — 5-layer locale renderers.
- `src/render/hudRenderer.ts` — Title screen, Character Select, Safe-Area Stage HUD (`LV2` badges, 10-segment health & SP bars).
- `src/audio/soundEngine.ts` — Synthesized Web Audio arcade soundtrack, combat SFX, rain & thunder ambience.
- `scripts/build_hero_atlases.py`, `scripts/build_enemy_atlases.py`, `scripts/build_stage2_atlases.py` — Pure-PIL (zero-numpy) sprite slicers, magenta chroma-key defringers, and Tier 2 evolution forge.

---

## 3. Pick Up Here (Exact Next-Session Plan)

### Priority 1: Background & Landmark Variety Overhaul (User's Latest Request!)
Break up repeating brick storefronts on **both Stage 1 & Stage 2** so every screen screams its real-world city from frame 1:
1. **Upgrade `src/render/portlandRenderer.ts` (Stage 1: Portland):**
   - Mix architectural silhouettes per block instead of repeating brick shops: PNW Douglas-fir timber & corrugated-steel brewpub, towering evergreens between structures, mid-century concrete/glass indie bookstore corner, open gravel Food Cart Pod lot with Airstream/cedar trailers, Burnside skatepark concrete ramps & graffiti under St. Johns Bridge, and the glowing iconic **"PORTLAND, OREGON" White Stag** neon sign.
2. **Upgrade `src/render/longIslandRenderer.ts` (Stage 2: Long Island):**
   - Replace the opening brick strip with unmistakably Long Island scenery right on frame 1: **gleaming 1950s stainless-steel Art-Deco Chrome Diner**, **open Atlantic sunset beach & sand dunes**, **elevated LIRR commuter train viaduct with a live silver-and-blue LIRR train streaking past**, cedar-shingle surf shack, and **Montauk Point Lighthouse** sweeping a golden beam across the twilight horizon before reaching Big Tony's stucco courtyard.

### Priority 2: Build Stage 3 — Denmark (*"The Smørrebrød Showdown"*) + Tier 3 *Altered Beast* Evolution
1. **Environment (`src/render/denmarkRenderer.ts` + `src/game/stage3Data.ts`):**
   - Zero brick strip-malls: bright **ochre/cobalt/coral/seafoam steep-gabled 17th-century Nyhavn canal townhouses** with **wooden tall-ship masts swaying along the canal**, baked **granite cobblestone quay**, minimalist Nordic birch/glass design pavilion (`FLATPACK HAUS`), **Tivoli Gardens illuminated night carnival with a slowly rotating golden Ferris wheel**, **Øresund bridge & Aurora Borealis (Northern Lights)**, and **drifting Nordic snow/sleet flurries**!
2. **Tier 3 *Altered Beast* Evolution ("Storm-Forged Einherjar"):**
   - Build `odin_tier3_atlas.png` & `ant_tier3_atlas.png` (bigger/more armored Valhallan gold-obsidian & storm-forged crimson/electric-cyan sprites across all 19 frames, `1.30×` DMG, `+40` Max HP, `LV3` badge, dash afterimages!).
3. **Stage 3 Danish Enemies & Boss:**
   - **Hygge Assassin**, **Heavyweight Viking Cosplayer**, **Minimalist Street Thug**, and Boss **Baron Von Flatpack** (wielding giant Allen-key hammer + spinning flatpack saw-blades, Phase 2 Allen-Key Overdrive) + hot *pølser* pickups!

### Priority 3: Complete the 5-City World Tour & Polish
- **Stage 4: Germany (*"Autobahn & Iron"*)** + Tier 4 (*Berserker Iron*) — Beer garden, moving Autobahn flatbed trucks, Berlin techno warehouse, Boss **Mecha-Klaus**.
- **Stage 5: Barcelona (*"The Final Tapas"*)** + Tier 5 (*Full Asgardian Ascension*) — Las Ramblas, Park Güell mosaic terrace, sunrise rooftop, Final Boss **The Grand Bureaucratic Mastermind**.
- Upgrade E-Bike Joust & destructible props/pickups to painted Hi-Bit sprites once image-generation quota resets.

---

## 4. Quick Resume Commands

```bash
cd /home/antigravity/RoodOR-Tech/bad_scandis
npm run typecheck && npm test && npm run build
npx vite preview --port 4173 --host 127.0.0.1
```
