# *Bad Scandi's* — Project Status & Resume Report

**Current Build:** `v0.7 PC HI-BIT` (Vite 6 + TypeScript + HTML5 Canvas + Web Audio API)
**Repository:** `https://github.com/RoodOR-Tech/bad_scandis` (`main`)
**Verification Status:** `npm run typecheck` clean • `npm test` **17/17 passing** • `npm run build` clean (all 24 packed sprite atlases bundled in `dist/sprites/`) • Live browser playtests passed with **zero console errors** across Title, Select, Stage 1, Stage 2, Stage 3, and Stage 4.

---

## 1. Locked Design Decisions (Do Not Regress)

1. **Target Platform — PC Web Browser:**
   - Fullscreen 16:9 desktop experience (`640 × 360` native Hi-Bit pixel canvas scaled cleanly to 1080p–4K), 60 Hz locked combat physics with interpolated rendering, Keyboard (1P + 2P Local Co-op) + Dual USB/Bluetooth Gamepads & Arcade Fightsticks.
   - Zero mobile touch overlays, zero mobile portrait hints.
2. **Playable Heroes (Matched to Reference Photos & Custom 16-Bit HUD Portraits):**
   - **Player 1 — Odin's Marksman** (`public/portraits/odin.png`): `TACTICAL STRIKER • DUAL BLASTERS`.
   - **Player 2 — El Monstro** (`public/portraits/ant.png`): `HEAVY BRAWLER • WAR-AXE GUITAR`.
   - *UI Rule:* **No height/weight measurements** on Character Select profile cards.
3. **Combat System:** Hand-to-hand 4-hit combo (`J`/`Z`), Hold-to-Charge signature weapons (free), Special Energy (`0–100 SP`) moves (`L`/`U`/`O`), Midgard Suplex & SoR3 lane evade roll (`I` / double-tap).
4. ***Altered Beast* Stage-by-Stage Evolution (Tiers 1 → 5):**
   - Visible stature/armor transformation + `"POWER UP!"` lightning pillar + `+15%` DMG, `+20` Max HP, `+15%` SP regen per tier (`LV1` Portland → `LV2` Long Island → `LV3` Denmark → `LV4` Germany → `LV5` Barcelona). Tier 3 adds kinetic burst afterimages; Tier 4 adds twin afterimages!
5. **Visual Quality Guardrails:**
   - Painted 16-bit Hi-Bit sprite atlases, grounded dark elliptical contact shadows only (**strictly NO colored foot ovals/rings**), varied real-world city landmarks per stage (no repeating brick walls!).

---

## 2. What Is Built & Playable Right Now (`v0.7 PC HI-BIT`)

### Title Screen (5 Options)
1. `STAGE 1: PORTLAND (RAIN • BURNSIDE & PNW)`
2. `STAGE 2: LONG ISLAND (SUNSET • LV2 AWAKENED)`
3. `STAGE 3: DENMARK (AURORA • LV3 STORM-FORGED)`
4. `STAGE 4: GERMANY (OKTOBERFEST • LV4 WARLORD)`
5. `QUICK LAUNCH — E-BIKE JOUST DEMO`

### Playable World Tour Stages
- **Stage 1: Portland (`portlandRenderer.ts`, `stage1Data.ts`) — Tier 1:** PNW Cedar Brewpub, Douglas-Fir Pocket Park & Silver Airstream Roasters, Old Town White Stag neon, Powell's Vinyl glass bookstore, Food Cart Pods, Burnside Skatepark under St. Johns Bridge, Willamette Waterfront. Enemies: Hipster Ninja, Aggressive Barista, Unicycle Bruiser, Boss **The Sub-Zero Cyclist** → **E-Bike Joust**.
- **Stage 2: Long Island (`longIslandRenderer.ts`, `stage2Data.ts`) — Tier 2 (`LV2` Runic Awakening):** Elevated LIRR Commuter Train Viaduct, 1950s Chrome Diner, Open Atlantic Sunset Beach & Dunes, Cedar `LI BAGELS & SURF`, Italian Deli, Montauk Point Striped Lighthouse, Big Tony's Stucco Courtyard. Enemies: Tracksuit Goon, Airborne Dive Seagull, Security Enforcer, Boss **Big Tony "Two-Slices"**.
- **Stage 3: Denmark (`denmarkRenderer.ts`, `stage3Data.ts`) — Tier 3 (`LV3` Storm-Forged Einherjar):** Aurora Borealis sky, Øresund Bridge, colorful Nyhavn 17th-century townhouses + open canal & swaying wooden tall-ships, Scandinavian Birch & Glass `FLATPACK HAUS`, Tivoli Gardens rotating golden Ferris wheel, Copenhagen Assembly Dock, granite cobblestones, Nordic snow flurries, Hot *Pølser* pickups. Enemies: Hygge Assassin, Minimalist Thug, Shielded Viking Cosplayer, Boss **Baron Von Flatpack**.
- **Stage 4: Germany (`germanyRenderer.ts`, `stage4Data.ts`) — Tier 4 (`LV4` Valkyrie Warlord):** Bavarian Alpine twilight sky, snow-capped Alps, Neuschwanstein Castle silhouette, Berlin Fernsehturm, Half-Timbered *Fachwerk* Biergarten, Striped Blue-and-White Oktoberfest Tent, Munich Glockenspiel Clock Tower, Alpine Brezel & Wurst Chalet, **Autobahn A9** with live streaking German sports cars, **Berlin Techno District** with pulsing neon EQ bars, **Mecha-Klaus's Iron Brewery Foundry**, Bavarian flagstone plaza, drifting festival embers, Giant Pretzel pickups. Enemies: Bavarian Bouncer, Berlin Techno Raver, Shielded Pretzel Knight, and Boss **Mecha-Klaus** (`160 × 160`, Rocket Piston Slam, Pressurized Keg Barrage, Iron Brewery Quake, Phase 2 Oktoberfest Overdrive!).

### Packed Sprite Atlases (`public/sprites/` — 24 Total)
- **Heroes (8 × `640 × 512`, 19 frames each):** `odin_atlas.png` + `tier2`/`tier3`/`tier4`, `ant_atlas.png` + `tier2`/`tier3`/`tier4`.
- **Stage 1–4 Enemies & Bosses (16 × 8-frame atlases):** 4 Portland, 4 Long Island, 4 Denmark, 4 Germany.

---

## 3. Final World Tour Milestone (Next Up!)

- **Stage 5: Barcelona, Spain (*"The Final Tapas"*) + Tier 5 *Altered Beast* Evolution (*"Full Asgardian Ascension"*):**
  - Las Ramblas mosaic promenade, Sagrada Família spires against Mediterranean sunrise, Park Güell Gaudí mosaic terrace, rooftop finale, exclusive Spanish enemies & Final Boss **The Grand Bureaucratic Mastermind**, full Tier 5 Golden/Storm-God Ascended 19-frame hero atlases (`LV5`, `+60%` DMG, `+80` Max HP!), and complete Campaign Victory Ending!

---

## 4. Quick Resume Commands

```bash
cd /home/antigravity/RoodOR-Tech/bad_scandis
npm run typecheck && npm test && npm run build
npx vite preview --port 4173 --host 127.0.0.1
```
