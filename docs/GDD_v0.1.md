# *Bad Scandi's* — Game Design Document (v0.1)

## 1. High Concept & Design Pillars
* **Title:** *Bad Scandi's*
* **Genre:** 2.5D Belt-Scrolling Beat-'Em-Up (1–2 Player Local/Online Co-op)
* **Target Platform:** Modern iOS & Android (Landscape, Touch + Bluetooth Controller)
* **Core Tone:** 1980s *Bad Dudes* arcade bravado meets *Streets of Rage 3* dash-and-roll combat, infused with rock music, craft beer, e-bikes, video games, and Norse mythology.
* **Three Design Pillars:**
  1. **Matched-Weight Contrast:** Both heroes share the same ~200 lb build, but play completely differently (Ranged Gunslinger vs. Melee Weapon Master).
  2. **Locked Arcade Feel:** 60 Hz fixed combat physics with intentional hit-stop and crisp 2D lighting—zero stutter on modern phones.
  3. **Mythic Street Style:** Grounded real-world cities (Portland → Long Island → Denmark → Germany → Barcelona) elevated by Norse-themed special moves.

---

## 2. Story & Stage Flow
* **Premise:** The **Syndicate of Mild Inconvenience** (or **Red Tape Cartel**) steals the package. Two buddies skip happy hour in Portland to brawl their way across the US and Europe to get it back.
* **Opening Hook:** *"ARE YOU BAD ENOUGH SCANDIS?"* — `[PRESS START]`

### Stage Progression
1. **Stage 1: Portland, Oregon — *"Rain, Coffee & Chaos"***
   * *Setting:* Burnside Street in the pouring rain, food cart pods, under the St. Johns Bridge, waterfront.
   * *Hazards & Pickups:* Kombucha kegs, pink donut boxes, rogue Lime scooters.
   * *Enemies:* Hipster Ninja Punks, Aggressive Baristas, Unicycle Bruisers.
   * *Boss:* **The Sub-Zero Cyclist**
2. **Stage 2: Long Island, New York — *"Suburban Fury"***
   * *Setting:* Dusk boardwalk, diner parking lot, moving LIRR train roof, Montauk Lighthouse.
   * *Hazards & Pickups:* Bacon-egg-and-cheese rolls, overhead train signs.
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

* **Stage Transitions (Playable Loading):** High-speed **E-Bike Joust** sequences between cities—Ant drives and swings melee out the side while Player 1 shoots pursuing drones and enemies from the back.

---

## 3. Playable Characters & Norse-Infused Kits

| Stat / Trait | Player 1: You (*Odin's Marksman*) | Player 2: Ant (*El Monstro Von Huginstein*) |
| :--- | :--- | :--- |
| **Build** | 6'0", ~200 lbs (rangy, tactical stance) | 5'10", ~200 lbs (coiled, grounded brawler) |
| **Mythic Motif** | Odin & the Einherjar (Precision, Ravens, Spear) | Thor & Berserkers (Thunder, Iron, Frost) |
| **Primary Style** | Dual retro-arcade blasters + crisp strikes | Street melee weapons + War-Axe Guitar |
| **Forward Special** | **Gungnir's Rail-Shot:** Piercing golden bolt across the lane; breaks shields. | **Mjölnir's Keg-Return:** Throws iron-banded keg/axe down the lane; returns hitting twice. |
| **Defensive Special** | **Bifröst Warp-Step:** Rainbow-pixel blink to opposite side; leaves exploding decoy. | **Fimbulwinter Riff:** Power chord shockwave that briefly freezes nearby enemies. |
| **Grapple / Dash** | **Sleipnir Slide:** Low dash-shot covering heavy horizontal ground. | **Midgard Suplex:** Bear hug leap off-screen into seismic slam that pops enemies up. |
| **Overdrive (Full Meter)** | **Huginn & Muninn:** Two pixel-ravens orbit and auto-zap flankers. | **Jörmungandr Lariat:** Lightning-wreathed spinning clothesline clearing the lane. |

* **Idle Animations & Flair:** Player 1 twirls his blaster and taps his foot; Ant tunes his War-Axe Guitar or crushes a tallboy on his forehead.
* **Pickups:** Smashing beer crates, arcade cabinets, and trash cans yields **tallboys/crowlers/growlers** (health) and regional snacks (bonus score).