# *Bad Scandi's* — Game Design Document (v0.2 — Hi-Bit Production Standard)

---

## 1. High Concept, Benchmark & Design Pillars

* **Title:** *Bad Scandi's*
* **Genre:** 2.5D Belt-Scrolling Beat-'Em-Up (1–2 Player Local Co-op + Future WebRTC Online Co-op)
* **Target Platform:** **PC Web Browser** (Desktop Chrome / Edge / Firefox / Safari — 16:9 Fullscreen 1080p–4K, Keyboard + Dual USB/Bluetooth Gamepads / Arcade Fightsticks)
* **Visual & Mechanical Benchmark:** *Streets of Rage 3* dash-and-roll kinetic combat and stage variety, elevated with **desktop-class HD-2D Hi-Bit polish** (*Streets of Rage 4*, *TMNT: Shredder's Revenge*, *Final Fight LNS*).
* **Core Tone:** 1980s *Bad Dudes* arcade bravado meets craft beer, rock music, e-bikes, video games, and Norse mythology.
* **Three Design Pillars:**
  1. **Matched-Weight Contrast:** Both heroes share the same ~200 lb athletic build, but play completely differently (Tactical Hand-to-Hand + Dual Blasters vs. Heavy Street Brawler + War-Axe Guitar).
  2. **Locked Arcade Feel:** 60 Hz fixed combat physics with localized hit-stop, crisp desktop 2D lighting/reflections, and interpolated 60–240 Hz rendering.
  3. **Mythic Street Style:** Gritty, textured real-world cities (Portland → Long Island → Denmark → Germany → Barcelona) elevated by Norse-themed special moves.

### v0.1 Vertical Slice Gap Audit (Eliminated in v0.2+)
The v0.1 proof-of-concept validated the core 60 Hz loop, Norse movesets, and portraits, but exposed three visual gaps that are **strictly disallowed** in v0.2+ production builds:
1. **No Tiny Blocky Silhouettes:** Flat 1–2 frame primitive characters are retired in favor of articulated Hi-Bit pixel-art fighters matching the quality of the HUD portraits.
2. **No Flat Repeating Rectangles:** Solid-color storefronts and untextured asphalt are retired in favor of a gritty, textured 5-layer parallax environment.
3. **No Disconnected Lighting/Ground Plane:** Generic colored foot ovals and flat overlays are replaced by grounded contact shadows, puddle-clipped neon reflections, normal-mapped rim lighting, and multi-depth rain with asphalt splash rings.

---

## 2. Story & Stage Flow

* **Premise:** The **Syndicate of Mild Inconvenience** (aka **Red Tape Cartel**) steals the package. Two buddies skip happy hour in Portland to brawl their way across the US and Europe to get it back.
* **Opening Hook:** *"ARE YOU BAD ENOUGH SCANDIS?"* — `[PRESS START]`

### Stage Progression
1. **Stage 1: Portland, Oregon — *"Rain, Coffee & Chaos"*** *(Vertical Slice Benchmark Gate)*
   * *Setting:* Burnside Street in the pouring rain, food cart pods, under the St. Johns Bridge, Willamette waterfront.
   * *Hazards & Pickups:* Pressurized kombucha kegs, pink donut boxes, rogue Lime scooters.
   * *Enemies:* Hipster Ninja Punks, Aggressive Baristas (breakable espresso tray shields), Unicycle Bruisers.
   * *Boss:* **The Sub-Zero Cyclist** (armored cryo fat-bike, multi-phase frost overdrive).
2. **Stage 2: Long Island, New York — *"Suburban Fury"***
   * *Setting:* Dusk boardwalk, diner parking lot, moving LIRR train roof, Montauk Lighthouse.
   * *Hazards & Pickups:* Bacon-egg-and-cheese rolls, overhead train clearance signs.
   * *Enemies:* Tracksuit Goons, Aggressive Seagulls, Tollbooth Enforcers.
   * *Boss:* **Big Tony "Two-Slices"**
3. **Stage 3: Denmark — *"The Smørrebrød Showdown"***
   * *Setting:* Nyhavn canal docks, cobblestone Copenhagen, Tivoli Gardens at night, wind-swept bridge.
   * *Hazards & Pickups:* Pickled herring, *pølser* (hot dogs), rogue cargo bikes.
   * *Enemies:* Minimalist Street Thugs, Heavyweight Viking Cosplayers, Hygge Assassins.
   * *Boss:* **Baron Von Flatpack**
4. **Stage 4: Germany — *"Autobahn & Iron"***
   * *Setting:* Outdoor beer garden, moving Autobahn flatbed trucks, Berlin industrial techno warehouse.
   * *Hazards & Pickups:* Pretzels, bratwursts, pulsing bass-drop shockwaves.
   * *Enemies:* Techno Bouncers, Leather-Clad Bikers, Efficiency Drones.
   * *Boss:* **Mecha-Klaus**
5. **Stage 5: Barcelona, Spain — *"The Final Tapas"***
   * *Setting:* Las Ramblas, Park Güell, Gothic tower elevator, Mediterranean sunrise rooftop.
   * *Hazards & Pickups:* Jamón, churros, elite palette-swapped enemy variants.
   * *Final Boss:* **The Grand Bureaucratic Mastermind**
   * *Ending:* `"MISSION COMPLETE. Let's go grab some patatas bravas."`

* **Stage Transitions (Playable Loading):** High-speed **E-Bike Joust** sequences between cities—Ant drives and swings his War-Axe Guitar out the side to smash raiders and deflect lasers while Player 1 shoots pursuing drones from the back.

---

## 3. Playable Characters & Norse-Infused Kits

Both heroes share a complete **hand-to-hand street brawling core** (4-hit punch/kick combos, jump kicks/knees, dash strikes, and *Streets of Rage 3* vertical evade rolls) that builds **Special Energy** (`0–100 SP`, plus slow passive regen). Each fighter differentiates through their **Hold-to-Charge Signature Weapon Skill** (free) and **Special Energy Norse Moves** (`30 / 35 / 100 SP`):

| Stat / Trait | Player 1: You (*Odin's Marksman*) | Player 2: **El Monstro** (*Ant — Von Huginstein*) |
| :--- | :--- | :--- |
| **Build & Likeness** | 6'0", ~200 lbs (rangy, tactical striker). Dark brown swept-back hair, thin dark-rimmed rectangular glasses, neatly trimmed full dark-brown beard & mustache, olive-green jacket with gold Norse rune collar trim over burnt-orange tee. | 5'10", ~200 lbs (coiled, broad-shouldered brawler). Short sleek black side-parted hair, clean-shaven jaw with light stubble & confident grin, sleeveless charcoal/crimson leather biker vest with cyan Thor bolt pin over olive tee. |
| **Mythic Motif** | Odin & the Einherjar (Precision, Ravens, Spear) | Thor & Berserkers (Thunder, Iron, Frost) |
| **Core Hand-to-Hand (`J`/`Z`)** | Jab → Tactical Cross → Snap Front Kick → Spinning Roundhouse (knockback); Jump Flying Side-Kick. | Heavy Jab → Body Hook → Heavy Boot Kick → Overhead Hammerfist (launch); Jump Flying Knee. |
| **Dash / Grapple (`I` / Double-Tap)** | **Sleipnir Slide:** Low sweeping slide kick + *SoR3* vertical evade roll. | **Midgard Suplex:** Shoulder ram into bear-hug leap off-screen & seismic crater slam + *SoR3* vertical evade roll. |
| **Hold-to-Charge Skill (Hold `J` 0.6 s — Free)** | **Twin-Blaster Burst:** Draws dual retro-arcade blasters for a rapid 3-shot plasma volley with ejecting brass shells. | **Thunder-Axe Cleave:** Unslings War-Axe Guitar for a wide lightning-charged cleave that breaks guards & launches foes. |
| **Forward Special (`L`/`C` — 30 SP)** | **Gungnir's Rail-Shot:** Piercing golden blaster rail-bolt across the lane; shatters shields. | **Mjölnir's Keg-Return:** Throws iron-banded keg down the lane; boomerangs back hitting twice. |
| **Defensive Special (`U`/`V` — 35 SP or Emergency HP)** | **Bifröst Warp-Step:** Chromatic pixel-blink to opposite side; leaves exploding rune decoy. | **Fimbulwinter Riff:** Frost-charged War-Axe Guitar power chord freezing nearby enemies in ice. |
| **Overdrive (`O`/`Space` — 100 SP)** | **Huginn & Muninn:** Two animated pixel-ravens orbit and auto-zap flankers. | **Jörmungandr Lariat:** Lightning-wreathed spinning clothesline hurricane clearing the lane. |

* **Idle Flair:** Player 1 twirls his blaster and taps his foot after 2.5 s idle; **El Monstro** tunes his War-Axe Guitar or crushes a craft beer tallboy on his forehead.
* **Pickups:** Smashing wood-grain beer crates, glowing arcade cabinets, and dented trash cans yields **tallboys / crowlers / growlers** (health) and regional snacks such as **pink donut boxes** (Portland) or **bacon-egg-and-cheese rolls** (Long Island).

### 3.1 *Altered Beast* Stage-by-Stage Character Evolution (Tiers 1 → 5)
In the spirit of Sega's *Altered Beast*, both **Odin's Marksman** and **El Monstro** visibly grow **larger, more muscular, and more intimidating** at the start of every major city (`"POWER UP!"` transformation sequence), unlocking both evolved painted pixel-art atlases and escalating combat power:

| Stage / Locale | Weather & Lighting | Locale-Exclusive Enemy Roster & Boss | Evolution Tier & Visual Transformation | Gameplay Power Buff |
| :--- | :--- | :--- | :--- | :--- |
| **1. Portland, OR** (*Rain, Coffee & Chaos*) | Pouring 3-speed twilight rain, storm lightning, neon reflections in wet asphalt | Hipster Ninja Punk, Aggressive Barista, Unicycle Bruiser • Boss: **The Sub-Zero Cyclist** | **Tier 1: Street Brawlers** — Baseline grounded street gear (olive jacket & retro blasters / crimson biker vest & War-Axe Guitar). | Baseline (`1.00×` DMG, `100` Max HP) |
| **2. Long Island, NY** (*Suburban Fury*) | Golden-violet coastal sunset, swirling ocean wind gusts, autumn leaves, warm pizzeria/boardwalk neon | Tracksuit Goon, Boardwalk Dive-Bomb Seagull, Club Security Enforcer • Boss: **Big Tony "Two-Slices"** | **Tier 2: Runic Awakening** — Noticeably broader/taller stature (`+7%` frame), glowing golden eyes & obsidian-gold rune-etched jacket/blasters (Odin); blazing cyan lightning eyes, storm-forged vest & electrified forearms/War-Axe Guitar (El Monstro) + pulsing Norse aura. | **`1.15×` DMG**, **`120` Max HP**, `+15%` SP regen, dash afterimages |
| **3. Denmark** (*The Smørrebrød Showdown*) | Crisp Nordic dusk sleet & drifting canal fog, warm Nyhavn lanterns | Minimalist Street Thug, Viking Cosplayer, Hygge Assassin • Boss: **Baron Von Flatpack** | **Tier 3: Storm-Forged Einherjar** — Pauldron armor plates, flowing tattered Norse cape accents, crackling dual energy trails. | **`1.30×` DMG**, **`135` Max HP**, heavier hit-stop & shockwaves |
| **4. Germany** (*Autobahn & Iron*) | Industrial neon fog, pulsing club strobes & Autobahn sparks | Techno Bouncer, Leather Biker, Efficiency Drone • Boss: **Mecha-Klaus** | **Tier 4: Berserker Iron** — Heavy runic battle-plate gauntlets, roaring aura flares, hyper-charged charge weapons. | **`1.45×` DMG**, **`150` Max HP**, faster charge (`0.45 s`) |
| **5. Barcelona, Spain** (*The Final Tapas*) | Blazing Mediterranean sunrise golden-hour rays & rooftop embers | Elite Syndicate Guards, Rooftop Enforcers, Bureaucracy Drones • Final Boss: **The Grand Bureaucratic Mastermind** | **Tier 5: Full Asgardian Ascension** — Maximum *Altered Beast* mythic stature, radiant Bifrost/thunder god-form aura, full mythic weapons. | **`1.65×` DMG**, **`170` Max HP**, extended Overdrive duration |

---

## 4. Visual Art Direction & Hi-Bit Production Standards

### 4.1 Sprite Resolution, Proportions & Grounding (Portrait-Matched)
* **Logical Playfield Resolution:** **`640 × 360 px`** (native 16:9 Hi-Bit; clean integer scaling to 720p, 1080p, 1440p, and modern mobile displays).
* **Character Sprite Cell Size (Locked Minimum):** **`96 × 128 px` Hi-Bit sprite cell** per frame (with standing character anatomy occupying **`~64 × 96 px`** centered over the bottom-center foot pivot `(48, 120)`). The generous padding inside `96 × 128` accommodates extended blaster recoil, War-Axe Guitar cleave arcs, mid-air poses, and suplex grapples without clipping.
* **Proportional Hierarchy:**
  * **Odin's Marksman (6'0", ~200 lbs):** `92 px` tall standing silhouette (`~26%` of 360 px screen height); athletic broad shoulders, visible jacket lapels with gold Norse rune trim, burnt-orange shirt, glasses glint, beard shading, articulated fingers/blasters, and tactical boots.
  * **Ant (5'10", ~200 lbs):** `88 px` tall standing silhouette, `~12%` wider shoulder/chest mass; articulated bare forearms, leather biker vest with crimson piping & cyan thunderbolt pin, guitar strap, clean-shaven expressive jaw, and oversized double-bladed War-Axe Guitar.
  * **Standard Enemies:** `80–98 px` tall inside `96 × 128` cells (Unicycle Bruiser uses `128 × 128` mounted cell).
  * **Bosses (e.g., The Sub-Zero Cyclist):** **`160 × 144 px`** cell size so bosses command unmistakable arcade presence.
* **Shading & Detail Mandate:** Minimum 4-value ramp per material (deep outline/shadow, base tone, mid-lit tone, specular rim highlight) with pixel-clean cluster shading—zero unshaded solid rectangles or 1-pixel noisy pillow shading.
* **Grounded Contact Shadows (No Colored Foot Ovals):**
  * Bright colored neon circles/ovals beneath feet are **strictly prohibited**.
  * Every grounded actor, prop, and pickup casts a **soft, two-stage elliptical dark contact shadow** directly onto the asphalt (`outer penumbra` + `dense core`) anchored at `(x, y)` that shrinks and softens proportionally with altitude `z`.
  * Player 1 / Player 2 slot clarity is conveyed via the **HUD portraits** and an optional subtle overhead micro-chevron (`P1`/`P2`) that fades cleanly after spawn or on button tap.

### 4.2 Mandatory Character Animation Frame Budgets
Every playable hero must ship with complete, articulated frame sequences (authored for 60 Hz playback with explicit **Windup / Active Impact / Recovery** rhythm):

| Animation State | Mandatory Frames | Timing & Art Direction Notes |
| :--- | :--- | :--- |
| **Idle (Combat Stance)** | **4–6 frames** | Rhythmic knee bounce, chest breathing, subtle head/weapon bob. |
| **Idle Flair** | **6–8 frames** | Triggered at 2.5 s idle: P1 blaster finger-spin + boot tap; Ant War-Axe Guitar riff / tallboy forehead crush. |
| **Walk Cycle** | **6–8 frames** | Full heel-to-toe weight transfer, hip twist, coat/strap secondary motion, crisp footstep sync. |
| **Jab / Combo Chain (Hits 1–4)** | **3–4f / 4f / 5–6f / 6–8f** | Distinct Windup → Smear/Impact → Recovery per hit. Hit 4 delivers heavy launch/knockback with weapon trail smear. |
| **Jump & Air Attack** | **6f jump + 4f air attack** | Crouch anticipation (1f) → Rise (2f) → Apex/Descent (2f) → Landing squash (1f); distinct air diagonal blaster shot (P1) & flying War-Axe drop-kick (Ant). |
| **Dash & Vertical Roll (SoR3)** | **5–6f dash + 6f roll** | Forward sprint/dash with forward lean + classic *Streets of Rage 3* up/down lane evade roll with asphalt dust puff and i-frames. |
| **Hitstun / Knockdown / Get-up** | **3f / 5f / 4f** | Snap-back recoil pose, airborne tumble + ground bounce squash, athletic kip-up / roll recovery. |
| **Norse Special Moves** | **6–10 frames each** | Every signature move has bespoke silhouettes & VFX: **Gungnir's Rail-Shot** (6–8f lock-on charge & recoil), **Bifröst Warp-Step** (6f prism split + decoy pose), **Sleipnir Slide** (6f low spark slide), **Huginn & Muninn** (6f summon + 4f flapping ravens), **Mjölnir's Keg-Return** (7f windup heave + catch + 4f spinning keg), **Fimbulwinter Riff** (8f knee-drop power chord), **Midgard Suplex** (10f grab → skyward leap → inverted dive → crater slam), **Jörmungandr Lariat** (6f looping 360° thunder spin). |

### 4.3 Environment Art, Grit & 5-Layer Parallax (Portland / Burnside Slice)
Stage 1 (*Burnside Street → Food Cart Pods → Under St. Johns Bridge → Willamette Waterfront*) must implement a strict **5-layer depth stack** with concrete weathered surface textures (no flat primitive fills):

1. **Layer 1 — Far Sky & Skyline (`0.12x–0.20x` parallax):** Storm-lit PNW twilight gradient, drifting rain clouds, distant Mt. Hood snowcap, layered downtown Portland skyline with varied warm/cool lit office grids, and St. Johns Bridge cathedral-green gothic towers with pulsing red aviation beacons.
2. **Layer 2 — Mid-Ground Rain-Slicked Architecture (`0.65x–1.00x` parallax):**
   * Weathered dark-red & charcoal brick facades with visible mortar courses, water staining, chipped plaster, and drainpipes.
   * Corrugated tin & striped canvas awnings dripping rainwater, wrought-iron fire escapes zig-zagging between floors, recessed dark alleyways with dumpsters and rising steam.
   * Detailed bar, vinyl shop, coffee roaster, and food-cart windows showing interior booth/bottle silhouettes, glass condensation streaks, and warm tungsten spill.
   * Mounted glass-tube neon signs (`BURNSIDE`, `CRAFT BREW`, `VINYL BAR`, `VOODOO DONUTS`, `PORTLAND WATERFRONT`) with dark metal backing frames, electrical transformers, and subtle per-tube flicker.
3. **Layer 3 — Playable Textured Asphalt Lane (`1.00x` world scroll):**
   * Gritty wet-aggregate asphalt texture tiles (subtle grain, crack decals, patched tar seams, worn faded yellow double-dashes, crosswalk wear).
   * Sunken cast-iron storm drain grates (some venting wispy steam), granite curbs with puddles pooled along the gutter, scattered rain-soaked leaves, torn concert flyers, and bottle caps.
   * **Organic Asphalt Puddles** with irregular painted shapes that reflect Layer 2 neon signs and overhead actors.
   * **Textured Destructible Props:** Slatted wood-grain IPA beer crates with iron corner brackets, scuffed retro arcade cabinets with glowing CRT attract screens & wear marks, dented ribbed steel trash cans, and frost-beaded stainless steel kombucha kegs.
4. **Layer 4 — Foreground Passing Elements (`1.25x–1.40x` parallax):** Fast-passing dark silhouettes of ornate Burnside cast-iron streetlights, wooden utility poles covered in stapled indie show posters, overhead trolley/power lines, and fast close-camera rain sheets.
5. **Layer 5 — Atmospheric Fog & Mist:** Subtle low-lying PNW rain mist drifting across the far skyline/midground boundary and glowing volumetric halos around neon/streetlamps—carefully tuned so the playable Layer 3 fighters retain crisp, high-contrast silhouette readability at all times.

### 4.4 PC-Class 2D Lighting, Wet Reflections, Storm Atmosphere & Combat VFX
* **Neon Light Pools, Storm Lightning & Real-Time Wet-Asphalt Reflections:**
  * Every neon sign (hot pink, amber gold, electric cyan, lime green) and streetlamp projects colored light pools onto nearby brickwork, rim-lights characters passing underneath, and renders **vertically flipped, horizontally ripple-shimmered reflections of BOTH neon signs AND live passing fighters/combat beams strictly masked inside Layer 3 asphalt puddles**.
  * Periodic **PNW storm lightning flashes** illuminate the stormy sky, Mt. Hood, downtown skyline, and St. Johns Bridge silhouette, synced to rolling procedural thunder and an ambient pouring-rain stereo soundscape.
* **Dense Multi-Speed Parallax Rain & Pavement Splashes:**
  * Three distinct rain planes (`420` streaks: far slow mist, mid combat rain, fast foreground streaks) angled cleanly with wind drift, paired with high-density **pavement splash rings** (`220` pool) popping across wet asphalt and puddles.
* **Crisp Arcade Combat VFX:**
  * **Odin's Marksman:** Multi-frame star/cone muzzle flashes with momentary point light; **persistent spinning brass shell casings** (`160` pool) ejecting backward, bouncing on wet asphalt with metallic clink SFX; **Gungnir's Rail-Shot** manifests rotating golden Norse rune rings at the barrel, a piercing multi-core beam, ionized embers, and radial metal shards when shattering Barista tray shields.
  * **El Monstro:** Jagged electric-cyan lightning arcs crackling off the War-Axe Guitar during **Thunder-Axe Cleave** and **Jörmungandr Lariat**, **Mjölnir's Keg-Return** boomerang wind-rings, **Fimbulwinter Riff** crystalline frost wave + semi-transparent cracked-ice blocks encasing frozen enemies, and **Midgard Suplex** shockwave dust plumes + persistent cracked-asphalt impact craters.
  * **Universal Hit Feedback:** High-contrast radial arcade hit-sparks (white core + gold/crimson rays), wood splinters/debris (`2048` particle pool), and **3–4 frame localized hit-stop** on heavy impacts (`6–8` frames on finishers, suplex slams, and Boss KOs) with `±1.5 px` victim vibration.

### 4.5 Desktop Arcade HUD & Fullscreen Viewport
* **Preserved 16-Bit Portraits:** Keep the finalized custom 16-bit portraits (`public/portraits/odin.png` and `public/portraits/ant.png`) inside beveled metallic arcade bezels that flash red on damage and glow gold/cyan at `100 SP`.
* **Clean Desktop Viewport (Zero Mobile Touch Clutter):** No virtual touch sticks, phone buttons, or portrait rotate overlays—pure 16:9 widescreen arcade viewport scaling cleanly to 1080p / 1440p / 4K fullscreen with subtle optional CRT scanlines.
* **Styled Arcade Health & Special Energy (`SP`) Meters:**
  * **Health:** Beveled metallic recess, 10-segment tick marks, emerald → amber → pulsing crimson ramp, and a *Streets of Rage 4*-style trailing damage drain bar.
  * **Special Energy (`SP`):** 5 rune-notched segments (`0–100 SP`), animated diagonal shimmer, bright cyan indicator at `≥30 SP`, and pulsing multi-color `MAX!` overdrive glow at `100 SP`.
* **Dynamic `"GO! >>>"` Indicator:** Anchored cleanly in the upper-right HUD zone (above the walkable asphalt lane), animating with glowing chevrons and a 2-tone arcade `"GO!"` chime when an arena lock clears.

---

## 5. Stage 1 Acceptance Checklist (Strict Gate Before Stage 2)

Stage 1 (*Portland — "Rain, Coffee & Chaos"*) is **not considered complete** until every item below passes visual, gameplay, and desktop browser performance review:

- [ ] **Sprites & Portraits:** Both heroes render at minimum `96 × 128 px` Hi-Bit cells matching their HUD portraits (P1 glasses/beard/olive+orange jacket; El Monstro side-part black hair/clean-shaven/biker vest + War-Axe Guitar) with full hand-to-hand combos, Hold-to-Charge weapon skills, and Special Energy (`30 / 35 / 100 SP`) moves.
- [ ] **Contact Shadows:** Zero colored neon ovals under characters; grounded dark soft-elliptical contact shadows scale accurately with jump altitude `z`.
- [ ] **5-Layer Portland Parallax:** All 5 layers (far skyline/bridge, gritty textured Burnside storefronts with fire escapes/alleys/condensation windows, weathered wet asphalt with grates/debris/puddles/textured props, passing foreground streetlights/poles/rain sheets, atmospheric mist & storm lightning) are active with zero flat placeholder rectangles.
- [ ] **PC-Class 2D Lighting & Reflections:** Neon signs (pink/amber/cyan) cast colored light pools, rim-light passing fighters, and reflect BOTH neon signs AND live actors/beams inside ripple-shimmered asphalt puddles.
- [ ] **Rain & Combat VFX:** 3-speed angled rain (`420` streaks) + dense ground splash rings, muzzle flashes + persistent bouncing brass shell casings, golden rune arcs on Gungnir's Rail-Shot, jagged ice/lightning VFX on El Monstro's kit, arcade hit-sparks, and 3–4 frame localized hit-stop on heavy impacts.
- [ ] **Desktop HUD & Controls:** High-res pixel portraits preserved; styled segmented Health (damage trail) and `SP` meters; zero mobile touch clutter; crisp Keyboard + Dual Gamepad/Fightstick controls; dynamic `"GO! >>>"` cue with audio chime.
- [ ] **PC Browser Performance Guardrails:** Locked 60 Hz combat physics with interpolated rendering running smoothly at 60–144+ FPS on desktop browsers using packed atlases and zero-GC pre-allocated VFX pools (`2048` particles, `220` splashes, `160` shells, `64` decals).
