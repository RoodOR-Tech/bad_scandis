# *Bad Scandi's* — PC Browser HD-2D Hi-Bit Arcade Beat-'Em-Up (v0.3)

> *"ARE YOU BAD ENOUGH SCANDIS?"*

A 2.5D belt-scrolling arcade beat-'em-up built for **PC Web Browsers** in **TypeScript + HTML5 Canvas** with a locked **60 Hz fixed-timestep combat engine** and interpolated **60–144+ Hz desktop rendering**, custom 16-bit portraits, 5-layer rain-slicked Portland parallax with real-time wet-puddle reflections, storm lightning, and a zero-dependency Web Audio synth rock & ambient rainstorm engine.

See [`docs/bad_scandis_gdd.md`](docs/bad_scandis_gdd.md) and [`docs/bad_scandis_tech_spec.md`](docs/bad_scandis_tech_spec.md) for the complete PC HD-2D Hi-Bit specifications and Stage 1 acceptance checklist.

## Key Features (v0.3 PC Browser Edition)

- **Locked 60 Hz Combat + High-Refresh PC Interpolation**: Deterministic fixed-timestep combat physics, localized per-entity hit-stop, `2048`-particle zero-GC VFX pools, and smooth 60–144+ Hz monitor rendering.
- **Hand-to-Hand Core + Hold-to-Charge Weapon Skill + Special Energy (`SP`)**:
  - **Player 1 — Odin's Marksman** (*Tactical Striker*): 4-hit **Jab → Cross → Snap Front Kick → Spinning Roundhouse** + Flying Side-Kick + **Sleipnir Slide**; **Hold `J`** for **Twin-Blaster Burst** (3 rapid shots + bouncing brass shells); **Special Energy (`30 / 35 / 100 SP`)** for **Gungnir's Rail-Shot**, **Bifröst Warp-Step**, and **Huginn & Muninn** ravens.
  - **Player 2 — El Monstro** (*Heavy Brawler*): 4-hit **Heavy Jab → Body Hook → Boot Kick → Overhead Hammerfist** + Flying Knee + **Shoulder Ram → Midgard Suplex**; **Hold `J`** for **Thunder-Axe Guitar Cleave**; **Special Energy (`30 / 35 / 100 SP`)** for **Mjölnir's Keg-Return**, **Fimbulwinter Riff**, and **Jörmungandr Lariat**.
  - **Co-op Modes**: `1P + AI BUDDY`, `1P SOLO`, and `2P LOCAL CO-OP` (split keyboard or dual USB/Bluetooth gamepads / arcade fightsticks).
- **Stage 1: Portland, Oregon — *"Rain, Coffee & Chaos"***:
  - 5-layer textured Burnside Street → Food Cart Pods → Under St. Johns Bridge → Willamette Waterfront with real-time puddle reflections (neon signs + live passing actors), storm lightning flashes, 3-speed rain (`420` streaks) + pavement splash rings, destructible props, Rogue Lime Scooters, and multi-phase boss **The Sub-Zero Cyclist**.
- **Playable Stage Transition — E-Bike Joust (`Portland → Long Island`)**: High-speed synthwave highway sequence playable right after Stage 1 or via Quick Launch.

## Quick Start

```bash
npm install
npm run dev
```

Run tests and production build:

```bash
npm test
npm run build
```

## PC Controls

| Action | P1 Keyboard | P2 Local Keyboard | Gamepad / Fightstick |
| :--- | :--- | :--- | :--- |
| Move | `W A S D` (or Arrows in 1P) | `Arrow Keys` | D-Pad / Left Stick |
| Hand-to-Hand Combo | Tap `J` or `Z` (4×) | `Numpad 1` or `,` | `X` / Square |
| Charge Weapon Skill (Free) | Hold `J` / `Z` (0.6 s) → Release | Hold `Numpad 1` / `,` | Hold `X` → Release |
| Jump / Air Kick | `K` or `X` | `Numpad 2` or `.` | `A` / Cross |
| Forward Special (`30 SP`) | `L` or `C` | `Numpad 3` or `/` | `B` / Circle |
| Defensive Special (`35 SP` or `12 HP`) | `U` or `V` | `Numpad 4` or `;` | `Y` / Triangle |
| Dash / Suplex / SoR3 Vertical Roll | `I` / `Left Shift` / Double-Tap | `Numpad 5` or `'` | `RB` / R1 |
| Full Overdrive (`100 SP`) | `O` or `Space` | `Numpad 6` or `Right Shift` | `LB` / `LT` |
| Start / Pause | `Enter` / `Esc` / `P` | — | `Start` |
