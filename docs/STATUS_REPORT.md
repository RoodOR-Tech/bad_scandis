# *Bad Scandi's* — Project Status & Release Report

**Current Build:** `v1.0 PC HI-BIT` — Complete 5-City World Tour (Vite 6 + TypeScript + HTML5 Canvas + Web Audio API)
**Repository:** `https://github.com/RoodOR-Tech/bad_scandis` (`main`)
**Verification Status:** `npm run typecheck` clean • `npm test` **19/19 passing** • `npm run build` clean (all **30 packed sprite atlases** bundled in `dist/sprites/`) • Live browser playtests passed with **zero console errors** across Title, Select, Stage 1, Stage 2, Stage 3, Stage 4, and Stage 5.

---

## 1. Locked Design Decisions

1. **Target Platform — PC Web Browser:**
   - Fullscreen 16:9 desktop experience (`640 × 360` native Hi-Bit pixel canvas scaled cleanly to 1080p–4K), 60 Hz locked combat physics with interpolated rendering, Keyboard (1P + 2P Local Co-op) + Dual USB/Bluetooth Gamepads & Arcade Fightsticks.
   - Zero mobile touch overlays, zero mobile portrait hints.
2. **Playable Heroes (Matched to Reference Photos & Custom 16-Bit HUD Portraits):**
   - **Player 1 — Odin's Marksman** (`public/portraits/odin.png`): `TACTICAL STRIKER • DUAL BLASTERS`.
   - **Player 2 — El Monstro** (`public/portraits/ant.png`): `HEAVY BRAWLER • WAR-AXE GUITAR`.
   - *UI Rule:* **No height/weight measurements** on Character Select profile cards.
3. **Combat System:** Hand-to-hand 4-hit combo (`J`/`Z`), Hold-to-Charge signature weapons (free), Special Energy (`0–100 SP`) moves (`L`/`U`/`O`), Midgard Suplex & SoR3 lane evade roll (`I` / double-tap).
4. ***Altered Beast* Stage-by-Stage Evolution (Tiers 1 → 5 Complete!):**
   - Visible stature/armor transformation + `"POWER UP!"` lightning pillar + `+15%` DMG, `+20` Max HP, `+15%` SP regen per tier (`LV1` Portland → `LV2` Long Island → `LV3` Denmark → `LV4` Germany → `LV5` Barcelona: `+60%` DMG, `+80` Max HP, `+60%` SP regen, radiant Valkyrie shoulder wing-arcs & triple kinetic afterimages!).
5. **Visual Quality Guardrails:**
   - Painted 16-bit Hi-Bit sprite atlases, grounded dark elliptical contact shadows only (**strictly NO colored foot ovals/rings**), authentic varied real-world city landmarks per stage.

---

## 2. Complete 5-City World Tour (`v1.0 PC HI-BIT`)

### Title Screen (6 Options)
1. `STAGE 1: PORTLAND (RAIN • BURNSIDE & PNW)`
2. `STAGE 2: LONG ISLAND (SUNSET • LV2 AWAKENED)`
3. `STAGE 3: DENMARK (AURORA • LV3 STORM-FORGED)`
4. `STAGE 4: GERMANY (OKTOBERFEST • LV4 WARLORD)`
5. `STAGE 5: BARCELONA (SUNRISE • LV5 FINALE)`
6. `QUICK LAUNCH — E-BIKE JOUST DEMO`

### All 5 Playable Stages + Campaign Ending
- **Stage 1: Portland (`portlandRenderer.ts`, `stage1Data.ts`) — Tier 1:** PNW Cedar Brewpub, Douglas-Fir Pocket Park & Silver Airstream Roasters, Old Town White Stag neon, Powell's Vinyl glass bookstore, Food Cart Pods, Burnside Skatepark under St. Johns Bridge, Willamette Waterfront. Enemies: Hipster Ninja, Aggressive Barista, Unicycle Bruiser, Boss **The Sub-Zero Cyclist** → **E-Bike Joust**.
- **Stage 2: Long Island (`longIslandRenderer.ts`, `stage2Data.ts`) — Tier 2 (`LV2` Runic Awakening):** Elevated LIRR Commuter Train Viaduct, 1950s Chrome Diner, Open Atlantic Sunset Beach & Dunes, Cedar `LI BAGELS & SURF`, Italian Deli, Montauk Point Striped Lighthouse, Big Tony's Stucco Courtyard. Enemies: Tracksuit Goon, Airborne Dive Seagull, Security Enforcer, Boss **Big Tony "Two-Slices"**.
- **Stage 3: Denmark (`denmarkRenderer.ts`, `stage3Data.ts`) — Tier 3 (`LV3` Storm-Forged Einherjar):** Aurora Borealis sky, Øresund Bridge, colorful Nyhavn 17th-century townhouses + open canal & swaying wooden tall-ships, Scandinavian Birch & Glass `FLATPACK HAUS`, Tivoli Gardens rotating golden Ferris wheel, Copenhagen Assembly Dock, granite cobblestones, Nordic snow flurries, Hot *Pølser* pickups. Enemies: Hygge Assassin, Minimalist Thug, Shielded Viking Cosplayer, Boss **Baron Von Flatpack**.
- **Stage 4: Germany (`germanyRenderer.ts`, `stage4Data.ts`) — Tier 4 (`LV4` Valkyrie Warlord):** Bavarian Alpine twilight sky, snow-capped Alps, Neuschwanstein Castle silhouette, Berlin Fernsehturm, Half-Timbered *Fachwerk* Biergarten, Striped Oktoberfest Tent, Munich Glockenspiel Clock Tower, Alpine Brezel & Wurst Chalet, Autobahn A9 with live streaking sports cars, Berlin Techno District, Mecha-Klaus's Iron Brewery Foundry, Bavarian flagstone plaza, drifting festival embers, Giant Pretzel pickups. Enemies: Bavarian Bouncer, Berlin Techno Raver, Shielded Pretzel Knight, Boss **Mecha-Klaus**.
- **Stage 5: Barcelona (`barcelonaRenderer.ts`, `stage5Data.ts`) — Tier 5 (`LV5` Full Asgardian Ascension):** Mediterranean golden-rose sunrise sky, La Sagrada Família spires, Casa Batlló trencadís mosaic facade, Las Ramblas palm promenade & stained-glass `LA BOQUERIA` archway, Barri Gòtic arches & Catalan *Senyera* flags, open Barceloneta turquoise sea & `SANGRIA & TAPAS` pergola, Park Güell mosaic benches, Sagrada Família rose windows, El Jefe Supremo Sky-Penthouse, baked Las Ramblas wave/*Panot* mosaic pavement, drifting rose petals & sun-motes, sizzling Seafood Paella pickups (`+55% HP`, `+50 SP`, `+1000` pts). Enemies: Tapas Chef, Flamenco Duelist, Shielded Gaudí Mosaic Golem, and Final Boss **El Jefe Supremo** (`160 × 160`, Scepter Judgment Slam, Red-Tape Seal Barrage, Executive Veto Nova, Phase 2 Supreme Ascension Overdrive!) → **WORLD TOUR COMPLETE!! Campaign Victory Screen**.

### Packed Sprite Atlases (`public/sprites/` — 30 Total)
- **Heroes (10 × `640 × 512`, 19 frames each):** `odin_atlas.png` + `tier2`/`tier3`/`tier4`/`tier5`, `ant_atlas.png` + `tier2`/`tier3`/`tier4`/`tier5`.
- **Stage 1–5 Enemies & Bosses (20 × 8-frame atlases):** 4 Portland, 4 Long Island, 4 Denmark, 4 Germany, 4 Barcelona.

---

## 3. Quick Run & Build Commands

```bash
cd /home/antigravity/RoodOR-Tech/bad_scandis
npm run typecheck && npm test && npm run build
npx vite preview --port 4173 --host 127.0.0.1
```
