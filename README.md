# *Bad Scandi's* — Playable Vertical Slice (v0.1)

> *"ARE YOU BAD ENOUGH SCANDIS?"*

A 2.5D belt-scrolling arcade beat-'em-up built in **TypeScript + HTML5 Canvas** with a locked **60 Hz fixed-timestep combat engine**, crisp 16-bit procedural pixel art (with drop-in PNG sprite-sheet support), 2D neon/rain lighting, and a zero-dependency Web Audio synth rock & SFX engine. Ready for desktop browsers, mobile landscape PWA play, Bluetooth gamepads, and **Capacitor** wrapping for iOS & Android.

See [`docs/bad_scandis_gdd.md`](docs/bad_scandis_gdd.md) (v0.2 Hi-Bit Production Standard) and [`docs/bad_scandis_tech_spec.md`](docs/bad_scandis_tech_spec.md) for the full visual benchmark, engineering architecture, and Stage 1 acceptance checklist (original v0.1 brief archived in [`docs/GDD_v0.1.md`](docs/GDD_v0.1.md)).

## What's Included in v0.1 Vertical Slice

- **Locked 60 Hz Arcade Combat Engine**: Deterministic fixed-timestep physics (`src/engine/loop.ts`), intentional hit-stop freeze frames, screen shake, 2.5D lane depth sorting, and double-tap *Streets of Rage 3*-style dashes.
- **Both Playable Heroes (Matched-Weight Contrast ~200 lbs each)**:
  - **Player 1 — Odin's Marksman** (*Ranged Gunslinger*): 4-hit dual retro-arcade blaster + crisp strike combo, **Gungnir's Rail-Shot** (piercing golden shield-breaker), **Bifröst Warp-Step** (rainbow blink + exploding decoy), **Sleipnir Slide** (low dash-shot), and **Huginn & Muninn** (orbiting auto-zapping pixel ravens Overdrive).
  - **Player 2 — Ant (*El Monstro Von Huginstein*)** (*Melee Weapon Master*): 4-hit heavy brawler + War-Axe Guitar cleave/pop-up combo, **Mjölnir's Keg-Return** (boomerang iron-banded keg hitting twice), **Fimbulwinter Riff** (frost power chord freezing nearby enemies), **Midgard Suplex** (bear-hug leap off-screen into seismic AoE slam), and **Jörmungandr Lariat** (lightning spinning clothesline Overdrive).
- **Co-op Modes**: `1P + AI BUDDY`, `1P SOLO`, and `2P LOCAL CO-OP` (split keyboard or dual Bluetooth gamepads).
- **Stage 1: Portland, Oregon — *"Rain, Coffee & Chaos"***:
  - 4 continuous zones with multi-layer parallax & 2D wet-pavement neon reflections: **Burnside Street** → **Food Cart Pods** → **Under St. Johns Bridge** → **Willamette Waterfront**.
  - Destructible **Beer Crates**, **Retro Arcade Cabinets**, **Trash Cans**, and exploding **Kombucha Kegs**, dropping **Tallboys**, **Crowlers**, **Growlers**, and **Pink Donut Boxes**.
  - Lane Hazard: **Rogue Lime Scooters** with flashing lane warnings.
  - Enemies: **Hipster Ninja Punks**, **Aggressive Baristas** (with breakable espresso tray shields), **Unicycle Bruisers**, and multi-phase boss **The Sub-Zero Cyclist**.
- **Playable Stage Transition — E-Bike Joust (`Portland → Long Island`)**: High-speed highway chase where Ant drives and swings his War-Axe Guitar to cleave raiders and deflect lasers while Odin's Marksman fires blasters and Gungnir Rail-Shots from the back.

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

## Controls

| Action | P1 Keyboard | P2 Local Keyboard | Gamepad (Bluetooth) |
| :--- | :--- | :--- | :--- |
| Move | `W A S D` (or Arrows in 1P) | `Arrow Keys` | D-Pad / Left Stick |
| Attack / Combo | `J` or `Z` | `Numpad 1` or `,` | `X` / Square |
| Jump | `K` or `X` | `Numpad 2` or `.` | `A` / Cross |
| Forward Special | `L` or `C` | `Numpad 3` or `/` | `B` / Circle |
| Defensive Special | `U` or `V` | `Numpad 4` or `;` | `Y` / Triangle |
| Dash / Grapple | `I` or `Left Shift` (or Double-Tap) | `Numpad 5` or `'` | `RB` / R1 |
| Overdrive (Full Meter) | `O` or `Space` | `Numpad 6` or `Right Shift` | `LB` / `LT` |
| Start / Pause | `Enter` / `Esc` / `P` | — | `Start` |

Mobile landscape touch controls appear automatically on touch devices (or toggle via the top bar `TOUCH` button).

## Swapping in Custom Pixel-Art Sprite Sheets

The renderer checks `SpriteSheetRegistry` (`src/render/spriteRegistry.ts`) before drawing procedural sprites. Drop custom PNG sprite sheets into `public/sprites/` and register them via `game.sprites.registerSheet(...)` to replace any hero or enemy without changing combat logic.

## Packaging for iOS & Android (Capacitor)

```bash
npm install @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android
npx cap init "Bad Scandi's" com.roodortech.badscandis --web-dir dist
npm run build
npx cap add ios
npx cap add android
```
