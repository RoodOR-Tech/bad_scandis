# *Bad Scandi's* — Project Status & Resume Report

**Current Build:** `v0.6 PC HI-BIT` (Vite 6 + TypeScript + HTML5 Canvas + Web Audio API)
**Repository:** `https://github.com/RoodOR-Tech/bad_scandis` (`main`)
**Verification Status:** `npm run typecheck` clean • `npm test` **15/15 passing** • `npm run build` clean (all 18 packed sprite atlases bundled in `dist/sprites/`) • Live browser playtests passed with **zero console errors** across Title, Select, Stage 1, Stage 2, and Stage 3.

---

## 1. Locked Design Decisions (Do Not Regress)

1. **Target Platform — PC Web Browser:**
   - Fullscreen 16:9 desktop experience (`640 × 360` native Hi-Bit pixel canvas scaled cleanly to 1080p–4K), 60 Hz locked combat physics with interpolated rendering, Keyboard (1P + 2P Local Co-op) + Dual USB/Bluetooth Gamepads & Arcade Fightsticks.
   - Zero mobile touch overlays, zero mobile portrait hints.
2. **Playable Heroes (Matched to Reference Photos & Custom 16-Bit HUD Portraits):**
   - **Player 1 — Odin's Marksman** (`public/portraits/odin.png`): Glasses, dark brown swept-back hair & full trimmed beard, olive tactical jacket over burnt-orange tee (evolving across tiers). Archetype subtitle: `TACTICAL STRIKER • DUAL BLASTERS`.
   - **Player 2 — El Monstro** (`public/portraits/ant.png`): Clean-shaven grin, short sleek side-parted black hair, muscular arms, leather biker vest with cyan Thor bolt pin, War-Axe Guitar strapped across back during brawling. Archetype subtitle: `HEAVY BRAWLER • WAR-AXE GUITAR`.
   - *UI Rule:* **No height/weight measurements** on Character Select profile cards.
3. **Combat System (Hand-to-Hand Core + Hold-to-Charge + Special Energy):**
   - **Tap `J`/`Z` (4-Hit Combo):** Pure hand-to-hand martial arts/brawling, plus Flying Side-Kick / Flying Knee (`K` + `J`), Dash / Midgard Suplex (`I`), and *Streets of Rage 3* vertical lane evade roll (double-tap Up/Down).
   - **Hold `J`/`Z` (`0.6 s`) → Release (Free):** Odin's **Twin-Blaster Burst** / El Monstro's **Thunder-Axe Guitar Cleave**.
   - **Special Energy (`0–100 SP`):** `L`/`C` (`30 SP` Forward Special), `U`/`V` (`35 SP` or `12 HP` Defensive Special), `O`/`Space` (`100 SP` Overdrive).
4. ***Altered Beast* Stage-by-Stage Character Evolution (Tiers 1 → 5):**
   - Each major city visibly transforms both heroes (`"POWER UP!"` lightning pillar + muscle-flex pulse + bigger/more imposing 19-frame sprites + rising Norse sparks + `LV2`–`LV5` portrait badge; Tier 3+ adds kinetic burst afterimages!) and scales combat power (`+15%` DMG, `+20` Max HP, `+15%` SP regen per tier). Full 5-stage matrix in `docs/bad_scandis_gdd.md` Section 3.1.
5. **Visual Quality Guardrails:**
   - **Painted 16-bit Hi-Bit sprite atlases** with dark pixel outlines, white `source-atop` arcade hit-flash silhouettes, and live mirrored wet-puddle sprite reflections.
   - **Grounded dark elliptical contact shadows only** — strictly **NO generic colored ovals/rings under feet**.
   - **Locale-authentic varied environments & enemies** — every city has distinct real-world landmarks, sky, ground surface, weather, pickups, enemies, and boss (no repeating brick walls!).

---

## 2. What Is Built & Playable Right Now (`v0.6 PC HI-BIT`)

### Playable Stages & Modes
- **Title Screen (4 Options):**
  1. `STAGE 1: PORTLAND (RAIN • BURNSIDE & PNW)`
  2. `STAGE 2: LONG ISLAND (SUNSET • LV2 AWAKENED)`
  3. `STAGE 3: DENMARK (AURORA • LV3 STORM-FORGED)`
  4. `QUICK LAUNCH — E-BIKE JOUST DEMO`
- **Character & Co-op Select:** `1P + AI BUDDY`, `1P SOLO`, `2P LOCAL CO-OP` (clickable cards + keyboard/gamepad).
- **Stage 1: Portland, OR (*"Rain, Coffee & Chaos"*) — Tier 1 (`src/render/portlandRenderer.ts`, `src/game/stage1Data.ts`):**
  - **Overhauled PNW Variety:** Zone 1 alternates 4 distinct blocks — Cedar-Timber & Corrugated-Steel `CRAFT BREW` pub + Douglas firs, Open Douglas-Fir Pocket Park + Silver Airstream Espresso Trailer (`ROASTERS`), Historic Old Town Brick + Portland "White Stag" `BURNSIDE` rooftop neon, and Powell's-style Mid-Century Concrete & Glass Bookstore (`POWELL'S VINYL`). Zone 2: Food Cart Pods. Zone 3: Burnside Skatepark concrete quarter-pipes & graffiti under gothic St. Johns Bridge arches. Zone 4: Willamette Waterfront Boss Arena.
  - **Enemies & Boss:** Hipster Ninja Punk, Aggressive Barista (breakable tray shield), Unicycle Bruiser, and Boss **The Sub-Zero Cyclist**.
- **Playable Transition — E-Bike Joust (`src/game/ebikeJoust.ts`):**
  - Seamless transition from Stage 1 into Stage 2 with automatic Tier 2 evolution.
- **Stage 2: Long Island, NY (*"Suburban Fury"*) — Tier 2 *Runic Awakening* (`src/render/longIslandRenderer.ts`, `src/game/stage2Data.ts`):**
  - **Overhauled Coastal Variety:** Animated elevated **LIRR Commuter Train Viaduct** streaking across the golden-violet sunset sky, **1950s Stainless Chrome Diner** (`MERRICK DINER 24HR` / `SUNSET DINER`), **Open Atlantic Ocean Sunset Beach & Sand Dunes** (umbrella & driftwood fence), Salt-Bleached Cedar-Shingle **`LI BAGELS & SURF`** with surfboards, Cream Stucco Italian Deli (`HEROES & SUBS`), **Montauk Point Striped Lighthouse** sweeping a golden beam over Jones Beach Boardwalk, and Big Tony's Mediterranean Stucco Courtyard.
  - **Tier 2 Heroes (`LV2`, `+15%` DMG, `+20` Max HP):** `odin_tier2_atlas.png` & `ant_tier2_atlas.png`.
  - **Enemies & Boss:** Tracksuit Goon, Airborne Boardwalk Dive-Bomb Seagull, Security Enforcer, and Boss **Big Tony "Two-Slices"** (clearing automatically evolves heroes into Stage 3!).
- **Stage 3: Copenhagen, Denmark (*"The Smørrebrød Showdown"*) — Tier 3 *Storm-Forged Einherjar* (`src/render/denmarkRenderer.ts`, `src/game/stage3Data.ts`):**
  - **Nordic Night Locale:** Animated emerald-cyan-violet **Aurora Borealis** ribbons + Øresund bridge & copper spires; **Nyhavn Canal** colorful ochre/cobalt/coral/seafoam steep-gabled 17th-century townhouses alternating with open canal water & swaying wooden tall-ships + *Dannebrog* flag; **Scandinavian Birch & Glass `FLATPACK HAUS`** pavilion; **Tivoli Gardens** with a smoothly rotating golden Ferris wheel & Moorish arches; **Copenhagen Assembly Dock** shipping containers; pre-baked **fan-pattern granite Copenhagen cobblestones**; icy Aurora-reflecting puddles; 3-speed drifting **Nordic snow/sleet flurries**; and **Hot *Pølser*** (`polser`) pickups!
  - **Tier 3 Heroes (`LV3`, `+30%` DMG, `+40` Max HP, burst afterimages):** `odin_tier3_atlas.png` (Royal Valhallan crimson coat, solar-gold tunic, deep royal blue greaves) & `ant_tier3_atlas.png` (electric-blue storm-plate vest, blazing crimson shirt, white-cyan War-Axe Guitar).
  - **Painted 8-Frame Hi-Bit Danish Enemies & Boss:** Hygge Assassin (twin ice daggers), Minimalist Thug (high snap-kick), Viking Cosplayer (breakable round red-and-white Viking shield + shield charge + battle axe), and Boss **Baron Von Flatpack** (`160 × 160`, giant runed Hex Allen-Key Battle Hammer, spinning Hex-Bolt Barrage, Flatpack Quake, Phase 2 Allen-Key Overdrive!).

### Packed Sprite Atlases (`public/sprites/` — 18 Total)
- **Heroes (6 × `640 × 512`, 19 frames each):** `odin_atlas.png`, `odin_tier2_atlas.png`, `odin_tier3_atlas.png`, `ant_atlas.png`, `ant_tier2_atlas.png`, `ant_tier3_atlas.png`.
- **Stage 1 Portland (4):** `hipster_ninja_atlas.png`, `aggressive_barista_atlas.png`, `unicycle_bruiser_atlas.png`, `subzero_cyclist_atlas.png`.
- **Stage 2 Long Island (4):** `tracksuit_goon_atlas.png`, `dive_seagull_atlas.png`, `bouncer_bruiser_atlas.png`, `big_tony_atlas.png`.
- **Stage 3 Denmark (4):** `hygge_assassin_atlas.png`, `minimalist_thug_atlas.png`, `viking_cosplayer_atlas.png`, `baron_flatpack_atlas.png`.

---

## 3. Next Up on the World Tour

1. **Stage 4: Germany (*"Oktoberfest Overdrive"*) + Tier 4 *Altered Beast* Evolution (*"Valkyrie Warlord"*):**
   - Varied Bavarian beer garden, moving Autobahn flatbed trucks, Berlin neon techno warehouse, drifting beer-hall sparks/rain, painted German enemies + Boss **Mecha-Klaus**, and `odin_tier4_atlas.png` / `ant_tier4_atlas.png` (`LV4`, `+45%` DMG, `+60` Max HP).
2. **Stage 5: Barcelona (*"The Final Tapas"*) + Tier 5 *Altered Beast* Evolution (*"Full Asgardian Ascension"*):**
   - Las Ramblas mosaic promenade, Park Güell Gaudí tile terrace, Mediterranean sunrise rooftop finale, Final Boss **The Grand Bureaucratic Mastermind**, and full golden/storm-god Tier 5 hero atlases.
3. **Final Polish Pass:**
   - Painted Hi-Bit sprite upgrades for destructible props, pickups, and E-Bike Joust, plus locale-specific Web Audio chiptune stage themes!

---

## 4. Quick Resume Commands

```bash
cd /home/antigravity/RoodOR-Tech/bad_scandis
npm run typecheck && npm test && npm run build
npx vite preview --port 4173 --host 127.0.0.1
```
