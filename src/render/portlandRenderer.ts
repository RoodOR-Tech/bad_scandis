import { LANE_MAX_Y, LANE_MIN_Y, SCREEN_H, SCREEN_W } from '../engine/constants';
import { LightSource, SplashRing } from '../engine/types';

interface RainDrop {
  x: number;
  y: number;
  speed: number;
  len: number;
  tier: 0 | 1 | 2; // 0=far slow, 1=mid combat lane, 2=foreground fast thick
}

interface PuddleDef {
  wx: number;
  y: number;
  rx: number;
  ry: number;
}

/**
 * Stage 1: Portland, Oregon — "Rain, Coffee & Chaos" (v0.2 HD-2D Hi-Bit 5-Layer Renderer)
 * - Layer 1 (0.15x): Stormy twilight sky, Mt. Hood, downtown skyline, St. Johns Bridge silhouette
 * - Layer 2 (0.65x-1.00x): Pre-baked weathered brick storefronts, recessed steam alleys,
 *   wrought-iron fire escapes, dripping awnings, condensation windows, mounted neon signs
 * - Layer 3 (1.00x): Baked wet aggregate asphalt, cracks, storm grates, curb debris,
 *   and organic puddles with clipped, ripple-shimmered neon reflections!
 * - Layer 4 (1.30x): Foreground passing cast-iron streetlamps, poster poles, overhead cables, fast rain
 * - Layer 5: Drifting PNW mist, additive 2D neon/combat lighting, 3-speed parallax rain + ground splash rings
 */
export class PortlandRenderer {
  private rain: RainDrop[] = [];
  private puddles: PuddleDef[] = [];
  private brickTile: HTMLCanvasElement | null = null;
  private asphaltTile: HTMLCanvasElement | null = null;

  constructor() {
    // PC 3-strata angled parallax rain pool (130 far / 200 mid / 90 near = 420 streaks!)
    const counts: [number, number, number] = [130, 200, 90];
    counts.forEach((cnt, tierIdx) => {
      const tier = tierIdx as 0 | 1 | 2;
      for (let i = 0; i < cnt; i++) {
        this.rain.push({
          x: Math.random() * SCREEN_W,
          y: Math.random() * SCREEN_H,
          speed: tier === 0 ? 3.8 + Math.random() * 1.4 : tier === 1 ? 6.4 + Math.random() * 2.2 : 9.8 + Math.random() * 2.8,
          len: tier === 0 ? 6 : tier === 1 ? 12 : 20,
          tier,
        });
      }
    });

    // Deterministic organic puddles distributed across Stage 1 asphalt
    for (let wx = 120; wx < 4420; wx += 185) {
      const jitter = ((wx * 31) % 70) - 35;
      const py = LANE_MIN_Y + 26 + ((wx * 17) % (LANE_MAX_Y - LANE_MIN_Y - 44));
      this.puddles.push({
        wx: wx + jitter,
        y: py,
        rx: 38 + ((wx * 13) % 34),
        ry: 11 + ((wx * 7) % 8),
      });
    }

    this.bakeTextures();
  }

  private bakeTextures(): void {
    if (typeof document === 'undefined') return;

    // 1. Pre-bake weathered brick facade texture (128x128)
    const brick = document.createElement('canvas');
    brick.width = 128;
    brick.height = 128;
    const bctx = brick.getContext('2d');
    if (bctx) {
      bctx.fillStyle = '#1d141c'; // dark mortar base
      bctx.fillRect(0, 0, 128, 128);
      const shades = ['#38222a', '#442830', '#2e1b22', '#4d2e35', '#342028'];
      let seed = 1337;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      for (let row = 0; row < 16; row++) {
        const y = row * 8;
        const offset = (row % 2) * 8;
        for (let col = -1; col < 9; col++) {
          const x = col * 16 + offset;
          bctx.fillStyle = shades[Math.floor(rand() * shades.length)];
          bctx.fillRect(x + 1, y + 1, 14, 6);
          // Subtle top highlight / chipped wear
          if (rand() > 0.65) {
            bctx.fillStyle = 'rgba(255,220,200,0.08)';
            bctx.fillRect(x + 2, y + 1, 10, 1);
          }
          if (rand() > 0.8) {
            bctx.fillStyle = 'rgba(0,0,0,0.22)';
            bctx.fillRect(x + 2, y + 5, 12, 2);
          }
        }
      }
      // Vertical rain grime streaks
      for (let i = 0; i < 14; i++) {
        const gx = Math.floor(rand() * 124);
        bctx.fillStyle = 'rgba(8, 10, 18, 0.22)';
        bctx.fillRect(gx, 0, 2 + Math.floor(rand() * 3), 128);
      }
      this.brickTile = brick;
    }

    // 2. Pre-bake gritty wet aggregate asphalt texture (256x160)
    const asph = document.createElement('canvas');
    asph.width = 256;
    asph.height = 160;
    const actx = asph.getContext('2d');
    if (actx) {
      const grad = actx.createLinearGradient(0, 0, 0, 160);
      grad.addColorStop(0, '#1e2333');
      grad.addColorStop(0.5, '#171c29');
      grad.addColorStop(1, '#10141f');
      actx.fillStyle = grad;
      actx.fillRect(0, 0, 256, 160);

      let seed = 4242;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      // Fine wet mineral aggregate speckle
      for (let i = 0; i < 1800; i++) {
        const x = Math.floor(rand() * 256);
        const y = Math.floor(rand() * 160);
        const bright = rand() > 0.52;
        actx.fillStyle = bright
          ? 'rgba(130, 155, 200, 0.09)'
          : 'rgba(5, 7, 14, 0.25)';
        actx.fillRect(x, y, 2, 1);
      }
      // Tar-patched asphalt cracks
      actx.strokeStyle = 'rgba(8, 10, 18, 0.58)';
      actx.lineWidth = 1;
      for (let c = 0; c < 6; c++) {
        let cx = Math.floor(rand() * 220) + 16;
        let cy = Math.floor(rand() * 130) + 12;
        actx.beginPath();
        actx.moveTo(cx, cy);
        for (let s = 0; s < 5; s++) {
          cx += (rand() - 0.3) * 16;
          cy += (rand() - 0.5) * 10;
          actx.lineTo(cx, cy);
        }
        actx.stroke();
      }
      this.asphaltTile = asph;
    }
  }

  public drawBackground(
    ctx: CanvasRenderingContext2D,
    cameraX: number,
    tick: number,
    lights: LightSource[],
    stormFlash = 0
  ): void {
    // === LAYER 1: FAR SKY, CLOUDS, MT. HOOD, SKYLINE & ST. JOHNS BRIDGE (0.15x) ===
    const sky = ctx.createLinearGradient(0, 0, 0, 198);
    sky.addColorStop(0, '#070b17');
    sky.addColorStop(0.5, '#131d38');
    sky.addColorStop(1, '#233154');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, SCREEN_W, 206);

    // PC Storm Lightning Flash illuminating the Portland sky & Mt. Hood!
    if (stormFlash > 0.02) {
      ctx.save();
      ctx.fillStyle = `rgba(175, 222, 255, ${(stormFlash * 0.42).toFixed(2)})`;
      ctx.fillRect(0, 0, SCREEN_W, 198);
      if (stormFlash > 0.45) {
        const bx = 180 + ((tick * 73) % 300);
        ctx.strokeStyle = `rgba(235, 248, 255, ${Math.min(1, stormFlash).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx - 12, 34);
        ctx.lineTo(bx + 8, 62);
        ctx.lineTo(bx - 14, 108);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Drifting storm clouds
    ctx.fillStyle = 'rgba(130, 165, 220, 0.08)';
    for (let i = 0; i < 6; i++) {
      const cx =
        (((i * 155 - cameraX * 0.05 - tick * 0.14) % (SCREEN_W + 220)) +
          SCREEN_W +
          220) %
          (SCREEN_W + 220) -
        110;
      ctx.fillRect(Math.round(cx), 22 + (i % 3) * 18, 128, 11);
      ctx.fillRect(Math.round(cx) + 22, 16 + (i % 3) * 18, 82, 8);
    }

    const farShift = Math.floor(cameraX * 0.15);
    // Distant Mt. Hood silhouette + moonlit snowcap
    const hoodX = 480 - (farShift % 760);
    ctx.fillStyle = '#10182d';
    ctx.beginPath();
    ctx.moveTo(hoodX - 125, 172);
    ctx.lineTo(hoodX, 68);
    ctx.lineTo(hoodX + 130, 172);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(185, 220, 255, 0.16)';
    ctx.beginPath();
    ctx.moveTo(hoodX - 34, 96);
    ctx.lineTo(hoodX, 68);
    ctx.lineTo(hoodX + 36, 98);
    ctx.lineTo(hoodX + 12, 92);
    ctx.lineTo(hoodX - 8, 102);
    ctx.closePath();
    ctx.fill();

    // Layered downtown Portland skyline
    for (let i = -1; i < 18; i++) {
      const bx = i * 48 - (farShift % 48);
      const h = 48 + ((i * 43) & 47);
      ctx.fillStyle = i % 2 === 0 ? '#0d1426' : '#121b33';
      ctx.fillRect(bx, 180 - h, 42, h);
      // Warm & cool lit office grids
      for (let wy = 180 - h + 8; wy < 168; wy += 10) {
        for (let wx = bx + 5; wx < bx + 36; wx += 9) {
          const hash = (wx * 13 + wy * 7 + i * 5) & 7;
          if (hash === 0 || hash === 3) {
            ctx.fillStyle = hash === 0 ? 'rgba(255, 214, 115, 0.34)' : 'rgba(92, 225, 230, 0.25)';
            ctx.fillRect(wx, wy, 4, 5);
          }
        }
      }
    }

    // Mid-far evergreen ridge & iconic St. Johns Bridge cathedral-green silhouette (0.40x)
    const midShift = Math.floor(cameraX * 0.4);
    ctx.fillStyle = '#0e1f26';
    for (let i = -1; i < 28; i++) {
      const px = i * 28 - (midShift % 28);
      const th = 26 + ((i * 19) % 20);
      ctx.beginPath();
      ctx.moveTo(px, 186);
      ctx.lineTo(px + 14, 186 - th);
      ctx.lineTo(px + 28, 186);
      ctx.closePath();
      ctx.fill();
    }

    const bridgeScreenX = 1480 - midShift;
    if (bridgeScreenX > -380 && bridgeScreenX < SCREEN_W + 380) {
      this.drawStJohnsBridge(ctx, bridgeScreenX, tick);
    }

    // Subtle Layer 5 distant rain-mist separating skyline from streetfronts
    const mistGrad = ctx.createLinearGradient(0, 120, 0, 194);
    mistGrad.addColorStop(0, 'rgba(34, 50, 82, 0)');
    mistGrad.addColorStop(1, 'rgba(38, 58, 92, 0.35)');
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, 120, SCREEN_W, 74);

    // === LAYER 2: MID-GROUND GRITTY RAIN-SLICKED ARCHITECTURE (1.00x) ===
    this.drawStreetZones(ctx, cameraX, tick, lights);

    // === LAYER 3: PLAYABLE TEXTURED WET ASPHALT, GRATES, DEBRIS & PUDDLE REFLECTIONS ===
    this.drawRoadAndPuddleReflections(ctx, cameraX, tick, lights);
  }

  private drawStJohnsBridge(
    ctx: CanvasRenderingContext2D,
    baseX: number,
    tick: number
  ): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(72, 148, 130, 0.58)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(baseX - 240, 168);
    ctx.quadraticCurveTo(baseX - 120, 122, baseX, 26);
    ctx.quadraticCurveTo(baseX + 145, 154, baseX + 290, 26);
    ctx.quadraticCurveTo(baseX + 410, 122, baseX + 530, 168);
    ctx.stroke();

    [baseX, baseX + 290].forEach((tx) => {
      ctx.fillStyle = '#285e53';
      ctx.fillRect(tx - 20, 24, 10, 162);
      ctx.fillRect(tx + 10, 24, 10, 162);
      ctx.fillStyle = '#3a8475';
      ctx.fillRect(tx - 18, 42, 36, 9);
      ctx.fillRect(tx - 18, 92, 36, 9);
      ctx.fillRect(tx - 8, 12, 16, 15);
      ctx.fillRect(tx - 2, 2, 4, 12);
      // Blinking aviation beacon
      if (Math.floor(tick / 24) % 2 === 0) {
        ctx.fillStyle = '#ff4d6d';
        ctx.fillRect(tx - 2, 0, 4, 4);
      }
    });
    ctx.restore();
  }

  private drawStreetZones(
    ctx: CanvasRenderingContext2D,
    cameraX: number,
    tick: number,
    lights: LightSource[]
  ): void {
    const modW = 220;
    const startX = Math.floor(cameraX / modW) * modW - modW;
    const endX = cameraX + SCREEN_W + modW;

    for (let wx = startX; wx <= endX; wx += modW) {
      if (wx < 0) continue;
      const sx = Math.round(wx - cameraX);
      const idx = Math.floor(wx / modW);

      if (wx < 1320) {
        // ZONE 1: BURNSIDE STREET — weathered brick, recessed alleys, fire escapes, condensation bar windows!
        const alleyW = idx % 2 === 1 ? 34 : 0;
        const bldgW = modW - alleyW;

        // Recessed Dark Alleyway with Dumpster & Steam Vent!
        if (alleyW > 0) {
          ctx.fillStyle = '#0c0f1a';
          ctx.fillRect(sx + bldgW, 64, alleyW, 134);
          // Back alley brick & dumpster silhouette
          ctx.fillStyle = '#182421';
          ctx.fillRect(sx + bldgW + 4, 162, 24, 24);
          ctx.fillStyle = '#0e1614';
          ctx.fillRect(sx + bldgW + 3, 159, 26, 4);
          // Rising alley steam wisps
          ctx.fillStyle = 'rgba(180, 210, 240, 0.12)';
          const stY = 148 - ((tick * 0.6 + idx * 17) % 38);
          ctx.fillRect(sx + bldgW + 10, Math.round(stY), 12, 18);
        }

        // Textured Weathered Brick Facade (from pre-baked offscreen tile!)
        if (this.brickTile) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(sx, 58, bldgW, 140);
          ctx.clip();
          ctx.drawImage(this.brickTile, sx, 58);
          ctx.drawImage(this.brickTile, sx + 128, 58);
          ctx.drawImage(this.brickTile, sx, 186);
          ctx.restore();
        } else {
          ctx.fillStyle = '#2b1c24';
          ctx.fillRect(sx, 58, bldgW, 140);
        }
        // Subtle per-building color tint so adjacent blocks feel distinct
        ctx.fillStyle =
          idx % 3 === 0
            ? 'rgba(30, 14, 24, 0.25)'
            : idx % 3 === 1
              ? 'rgba(14, 26, 36, 0.3)'
              : 'rgba(38, 28, 16, 0.22)';
        ctx.fillRect(sx, 58, bldgW, 140);

        // Cornice & Rooftop parapet
        ctx.fillStyle = '#15121d';
        ctx.fillRect(sx, 52, bldgW, 9);
        ctx.fillStyle = '#383047';
        ctx.fillRect(sx, 59, bldgW, 2);

        // Drainpipe down left edge
        ctx.fillStyle = '#222a38';
        ctx.fillRect(sx + 4, 61, 4, 136);
        ctx.fillStyle = '#48556e';
        ctx.fillRect(sx + 5, 61, 1, 136);

        // Upper-story apartment windows + Wrought-Iron Fire Escape!
        for (let uw = 0; uw < 2; uw++) {
          const uwx = sx + 22 + uw * 74;
          ctx.fillStyle = '#121622';
          ctx.fillRect(uwx, 72, 34, 34);
          ctx.fillStyle = (idx + uw) % 2 === 0 ? 'rgba(245, 198, 108, 0.34)' : 'rgba(62, 92, 135, 0.32)';
          ctx.fillRect(uwx + 3, 75, 28, 28);
          ctx.fillStyle = '#1b2030';
          ctx.fillRect(uwx + 16, 75, 2, 28);
          ctx.fillRect(uwx + 3, 88, 28, 2);
        }
        // Wrought-iron fire escape balcony & diagonal stairs
        if (idx % 2 === 0) {
          ctx.strokeStyle = '#121621';
          ctx.lineWidth = 2;
          ctx.strokeRect(sx + 16, 98, 118, 14);
          ctx.beginPath();
          ctx.moveTo(sx + 30, 112);
          ctx.lineTo(sx + 74, 136);
          ctx.stroke();
          for (let bar = 24; bar < 130; bar += 10) {
            ctx.fillStyle = '#141926';
            ctx.fillRect(sx + bar, 98, 2, 14);
          }
        }

        // Corrugated / Striped Rain-Dripping Awning
        const awnCol = idx % 2 === 0 ? '#781f32' : '#1b5463';
        const awnAlt = idx % 2 === 0 ? '#541523' : '#123945';
        for (let st = 0; st < bldgW - 20; st += 12) {
          ctx.fillStyle = (st / 12) % 2 === 0 ? awnCol : awnAlt;
          ctx.fillRect(sx + 10 + st, 124, 12, 14);
        }
        ctx.fillStyle = 'rgba(0,0,0,0.38)';
        ctx.fillRect(sx + 10, 138, bldgW - 20, 4);

        // Detailed Storefront Bar / Vinyl Window (warm interior silhouettes + glass condensation!)
        ctx.fillStyle = '#121521';
        ctx.fillRect(sx + 16, 144, 88, 48);
        const winGrad = ctx.createLinearGradient(0, 146, 0, 190);
        winGrad.addColorStop(0, '#ffd470');
        winGrad.addColorStop(0.55, '#c97b36');
        winGrad.addColorStop(1, '#3d2424');
        ctx.fillStyle = winGrad;
        ctx.fillRect(sx + 19, 147, 82, 42);
        // Interior hanging bar lamps & bottle/booth silhouettes
        ctx.fillStyle = 'rgba(24, 16, 28, 0.72)';
        ctx.fillRect(sx + 19, 172, 82, 17); // bar counter silhouette
        ctx.fillRect(sx + 32, 162, 6, 10);
        ctx.fillRect(sx + 44, 160, 5, 12);
        ctx.fillRect(sx + 76, 158, 12, 14); // patron silhouette
        // Vertical glass condensation streaks & specular pane line
        ctx.fillStyle = 'rgba(200, 235, 255, 0.22)';
        ctx.fillRect(sx + 26, 147, 2, 40);
        ctx.fillRect(sx + 68, 147, 3, 38);
        ctx.fillRect(sx + 89, 147, 2, 42);

        // Recessed Bar Entrance Door with glowing OPEN sign
        ctx.fillStyle = '#12141f';
        ctx.fillRect(sx + 118, 144, 42, 54);
        ctx.fillStyle = '#243a54';
        ctx.fillRect(sx + 123, 149, 32, 24);
        ctx.fillStyle = '#ff4d8d';
        ctx.fillRect(sx + 129, 157, 20, 7);

        // Mounted Glass-Tube Neon Sign with Metal Backing Frame & Organic Flicker!
        const signs = ['BURNSIDE', 'CRAFT BREW', 'VINYL BAR', 'ARCADE', 'ROASTERS', 'DONUTS'];
        const cols = ['#ff4d8d', '#f5c242', '#5ce1e6', '#88ff66', '#ff8c42', '#ff66cc'];
        const label = signs[idx % signs.length];
        const col = cols[idx % cols.length];
        const flicker = Math.sin(tick * 0.16 + idx * 2.3) > -0.9 ? 1 : 0.3;

        ctx.save();
        ctx.fillStyle = '#0c0f1a';
        ctx.fillRect(sx + 26, 94, 136, 26);
        ctx.strokeStyle = '#2d374d';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx + 26, 94, 136, 26);
        ctx.globalAlpha = flicker;
        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        ctx.strokeRect(sx + 29, 97, 130, 20);
        ctx.fillStyle = col;
        ctx.font = 'bold 13px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(label, sx + 94, 112);
        ctx.restore();

        lights.push({
          x: wx + 94,
          y: 108,
          radius: 120,
          color: col,
          intensity: 0.3 * flicker,
          reflectInPuddles: true,
        });
      } else if (wx < 2420) {
        // ZONE 2: PORTLAND FOOD CART PODS — weathered plank fence, Edison string bulbs, detailed trailers!
        ctx.fillStyle = '#1b1621';
        ctx.fillRect(sx, 112, modW, 86);
        // Wooden fence planks
        ctx.fillStyle = '#2a2229';
        for (let fp = 0; fp < modW; fp += 14) ctx.fillRect(sx + fp, 114, 12, 82);
        // Overhead Edison string light cable & warm bulbs
        ctx.strokeStyle = '#333c52';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sx, 94);
        ctx.quadraticCurveTo(sx + modW / 2, 116, sx + modW, 94);
        ctx.stroke();
        for (let b = 0; b < 6; b++) {
          const bx = sx + 18 + b * 36;
          const by = 100 + Math.sin((b / 5) * Math.PI) * 11;
          ctx.fillStyle = b % 2 === 0 ? '#ffe07d' : '#ff9f5a';
          ctx.fillRect(bx - 2, by - 2, 4, 4);
        }

        // Food Cart Trailer with stainless hood, steam & awning
        const cartColors = ['#b8334e', '#227568', '#c47621', '#4452a6', '#a83677'];
        const cartNames = ['VOODOO DONUTS', 'KOMBUCHA POD', 'NORDIC TACOS', 'ROAST & RAGE', 'HOT POLSER'];
        ctx.fillStyle = '#0c0f18';
        ctx.fillRect(sx + 20, 116, 178, 76);
        ctx.fillStyle = cartColors[idx % cartColors.length];
        ctx.fillRect(sx + 22, 118, 174, 72);
        ctx.fillStyle = '#e5edf7';
        ctx.fillRect(sx + 22, 118, 174, 16);
        // Glowing order window & stainless counter
        ctx.fillStyle = '#fff0b3';
        ctx.fillRect(sx + 44, 140, 96, 30);
        ctx.fillStyle = 'rgba(26, 20, 32, 0.5)';
        ctx.fillRect(sx + 44, 158, 96, 12);
        ctx.fillStyle = '#252c3d';
        ctx.fillRect(sx + 38, 170, 108, 6);
        // Tires
        ctx.fillStyle = '#0b0e16';
        ctx.fillRect(sx + 40, 184, 22, 14);
        ctx.fillRect(sx + 154, 184, 22, 14);
        ctx.fillStyle = '#141826';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(cartNames[idx % cartNames.length], sx + 109, 130);

        lights.push({
          x: wx + 92,
          y: 154,
          radius: 112,
          color: '#ffd166',
          intensity: 0.3,
          reflectInPuddles: true,
        });
      } else if (wx < 3520) {
        // ZONE 3: UNDER ST. JOHNS BRIDGE — massive weathered concrete piers & cathedral-green riveted steel girders!
        ctx.fillStyle = '#152026';
        ctx.fillRect(sx, 58, modW, 140);
        ctx.fillStyle = '#29373f';
        ctx.fillRect(sx + 22, 58, 58, 140);
        ctx.fillStyle = '#1e2a30';
        ctx.fillRect(sx + 34, 78, 34, 120);
        // Steel cross-trusses
        ctx.fillStyle = '#28594f';
        ctx.fillRect(sx, 56, modW, 16);
        ctx.strokeStyle = '#3c8072';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sx, 72);
        ctx.lineTo(sx + modW / 2, 56);
        ctx.lineTo(sx + modW, 72);
        ctx.stroke();

        // Warm sodium-vapor cobrahead streetlamp
        ctx.fillStyle = '#33424a';
        ctx.fillRect(sx + 166, 94, 6, 104);
        ctx.fillStyle = '#ffbb55';
        ctx.fillRect(sx + 154, 94, 20, 5);

        lights.push({
          x: wx + 164,
          y: 102,
          radius: 128,
          color: '#ffaa44',
          intensity: 0.32,
          reflectInPuddles: true,
        });
      } else {
        // ZONE 4: WILLAMETTE WATERFRONT BOSS ARENA
        const riverGrad = ctx.createLinearGradient(0, 124, 0, 198);
        riverGrad.addColorStop(0, '#0d192b');
        riverGrad.addColorStop(1, '#162d4a');
        ctx.fillStyle = riverGrad;
        ctx.fillRect(sx, 124, modW, 74);

        // Shimmering neon reflections across the Willamette River
        for (let r = 0; r < 8; r++) {
          const rx = sx + ((r * 34 + Math.floor(tick * 0.5)) % (modW - 24));
          ctx.fillStyle = r % 2 === 0 ? 'rgba(92, 225, 230, 0.28)' : 'rgba(255, 77, 109, 0.24)';
          ctx.fillRect(rx, 134 + r * 8, 22 + (r % 3) * 8, 2);
        }

        // Waterfront iron balustrade
        ctx.fillStyle = '#182336';
        ctx.fillRect(sx, 174, modW, 5);
        ctx.fillRect(sx, 188, modW, 10);
        for (let p = 0; p < modW; p += 22) ctx.fillRect(sx + p, 174, 4, 18);

        // Iconic glowing "PORTLAND WATERFRONT" landmark neon sign
        if (idx === 17) {
          ctx.fillStyle = '#121729';
          ctx.fillRect(sx + 14, 56, 192, 62);
          ctx.strokeStyle = '#ff4d6d';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(sx + 17, 59, 186, 56);
          ctx.fillStyle = '#fff5f7';
          ctx.font = 'bold 18px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('PORTLAND', sx + 110, 84);
          ctx.fillStyle = '#5ce1e6';
          ctx.font = 'bold 11px monospace';
          ctx.fillText('WATERFRONT', sx + 110, 104);

          lights.push({
            x: wx + 110,
            y: 86,
            radius: 175,
            color: '#ff4d6d',
            intensity: 0.36,
            reflectInPuddles: true,
          });
        }
      }
    }
  }

  private drawRoadAndPuddleReflections(
    ctx: CanvasRenderingContext2D,
    cameraX: number,
    tick: number,
    lights: LightSource[]
  ): void {
    // Granite Sidewalk Strip with wet curb bevel & seams
    ctx.fillStyle = '#333a4f';
    ctx.fillRect(0, 192, SCREEN_W, 15);
    ctx.fillStyle = '#525c78';
    ctx.fillRect(0, 192, SCREEN_W, 2);
    ctx.fillStyle = '#1c202e';
    ctx.fillRect(0, 205, SCREEN_W, 3);
    const curbOff = Math.floor(cameraX) % 48;
    for (let cx = -curbOff; cx < SCREEN_W; cx += 48) {
      ctx.fillRect(cx, 192, 2, 15);
    }

    // Playable Wet Textured Asphalt (tiled from pre-baked aggregate grain canvas!)
    if (this.asphaltTile) {
      const tileOff = Math.floor(cameraX) % 256;
      for (let tx = -tileOff; tx < SCREEN_W; tx += 256) {
        ctx.drawImage(this.asphaltTile, tx, LANE_MIN_Y);
      }
    } else {
      ctx.fillStyle = '#171c29';
      ctx.fillRect(0, LANE_MIN_Y, SCREEN_W, SCREEN_H - LANE_MIN_Y);
    }

    // Worn faded yellow double-dashed center lane markings
    const dashOff = Math.floor(cameraX) % 88;
    const midRoadY = Math.round((LANE_MIN_Y + LANE_MAX_Y) / 2);
    ctx.fillStyle = 'rgba(235, 185, 58, 0.34)';
    for (let dx = -dashOff; dx < SCREEN_W; dx += 88) {
      ctx.fillRect(dx, midRoadY - 2, 44, 3);
      ctx.fillRect(dx + 4, midRoadY + 3, 38, 2);
    }

    // Sunken Cast-Iron Storm Drain Grates & Scattered Street Debris along gutter
    const grateOff = Math.floor(cameraX) % 320;
    for (let gx = -grateOff + 80; gx < SCREEN_W + 60; gx += 320) {
      ctx.fillStyle = '#0c0f17';
      ctx.fillRect(gx, LANE_MIN_Y + 4, 32, 11);
      ctx.fillStyle = '#384357';
      for (let sl = 3; sl < 30; sl += 5) ctx.fillRect(gx + sl, LANE_MIN_Y + 5, 2, 9);
      // Scattered wet leaves & flyers near curb
      ctx.fillStyle = '#8a4c24';
      ctx.fillRect(gx + 54, LANE_MIN_Y + 8, 5, 3);
      ctx.fillStyle = '#cfd8e8';
      ctx.fillRect(gx + 148, LANE_MIN_Y + 6, 7, 4);
    }

    // === MASKED ORGANIC PUDDLE REFLECTION PASS ===
    for (const p of this.puddles) {
      const sx = Math.round(p.wx - cameraX);
      if (sx + p.rx < -20 || sx - p.rx > SCREEN_W + 20) continue;

      ctx.save();
      // Irregular organic puddle silhouette clip
      ctx.beginPath();
      ctx.ellipse(sx, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.ellipse(sx + p.rx * 0.45, p.y + 3, p.rx * 0.55, p.ry * 0.72, 0.15, 0, Math.PI * 2);
      ctx.clip();

      // Deep glossy wet puddle base
      ctx.fillStyle = 'rgba(8, 12, 24, 0.72)';
      ctx.fillRect(sx - p.rx - 10, p.y - p.ry - 4, p.rx * 2.5, p.ry * 2.5);

      // Render vertically mirrored, horizontally ripple-shimmered neon light reflections strictly inside puddle!
      ctx.globalCompositeOperation = 'lighter';
      for (const light of lights) {
        if (light.screenSpace || !light.reflectInPuddles) continue;
        const lx = light.x - cameraX;
        if (Math.abs(lx - sx) > light.radius + p.rx) continue;

        const stripCount = 7;
        for (let st = 0; st < stripCount; st++) {
          const sy = p.y - p.ry + (st / stripCount) * (p.ry * 2.1);
          const ripple = Math.sin(sy * 0.7 + tick * 0.24 + st) * 4.5;
          const distFade = Math.max(0, 1 - Math.abs(lx - sx) / (light.radius + p.rx));
          ctx.globalAlpha = light.intensity * distFade * 0.58;
          ctx.fillStyle = light.color;
          ctx.fillRect(
            Math.round(lx - 26 + ripple),
            Math.round(sy),
            52 - st * 3,
            2
          );
        }
      }
      ctx.restore();

      // Subtle glossy puddle rim glint
      ctx.save();
      ctx.strokeStyle = 'rgba(155, 200, 240, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(sx, p.y, p.rx, p.ry, 0, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.restore();
    }

    // Bottom foreground asphalt edge
    ctx.fillStyle = '#090c14';
    ctx.fillRect(0, LANE_MAX_Y + 10, SCREEN_W, SCREEN_H - (LANE_MAX_Y + 10));
  }

  /**
   * PC-Class Real-Time Wet Puddle Reflection Pass for live heroes & enemies!
   * Clips strictly to organic asphalt puddles and draws vertically mirrored, ripple-shimmered
   * painted pixel-art hero sprites (and stylized reflections for enemies).
   */
  public drawActorPuddleReflections(
    ctx: CanvasRenderingContext2D,
    cameraX: number,
    actors: Array<{
      x: number;
      y: number;
      z: number;
      color: string;
      accent: string;
      width: number;
      height: number;
      drawMirrored?: (ctx: CanvasRenderingContext2D, sx: number, groundY: number, z: number) => boolean;
    }>,
    tick: number
  ): void {
    for (const p of this.puddles) {
      const psx = Math.round(p.wx - cameraX);
      if (psx + p.rx < -24 || psx - p.rx > SCREEN_W + 24) continue;

      // Fast reject if no actor is near this puddle
      let hasNear = false;
      for (const a of actors) {
        if (Math.abs(a.x - p.wx) < p.rx + 36 && Math.abs(a.y - p.y) < p.ry + 48) {
          hasNear = true;
          break;
        }
      }
      if (!hasNear) continue;

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(psx, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.ellipse(psx + p.rx * 0.45, p.y + 3, p.rx * 0.55, p.ry * 0.72, 0.15, 0, Math.PI * 2);
      ctx.clip();

      for (const a of actors) {
        if (Math.abs(a.x - p.wx) > p.rx + 36 || Math.abs(a.y - p.y) > p.ry + 48) continue;
        const ax = Math.round(a.x - cameraX);
        if (a.drawMirrored && a.drawMirrored(ctx, ax, a.y, a.z)) {
          continue;
        }
        const topY = Math.round(a.y + a.z * 0.35);
        const strips = 6;
        const refH = Math.round(a.height * 0.42);
        for (let s = 0; s < strips; s++) {
          const sy = topY + Math.round((s / strips) * refH);
          const ripple = Math.sin(sy * 0.8 + tick * 0.28 + s) * 3;
          ctx.globalAlpha = 0.26 * (1 - s / strips);
          ctx.fillStyle = s < 3 ? a.color : a.accent;
          ctx.fillRect(Math.round(ax - a.width / 2 + ripple), sy, a.width, 3);
        }
      }
      ctx.restore();
    }
  }

  public drawSplashRings(
    ctx: CanvasRenderingContext2D,
    splashes: SplashRing[],
    cameraX: number
  ): void {
    ctx.save();
    ctx.lineWidth = 1;
    for (const sp of splashes) {
      if (!sp.active) continue;
      const sx = Math.round(sp.x - cameraX);
      if (sx < -10 || sx > SCREEN_W + 10) continue;
      const prog = 1 - sp.life / sp.maxLife;
      const r = 1.5 + prog * sp.maxRadius;
      ctx.strokeStyle = `rgba(180, 225, 255, ${((1 - prog) * 0.42).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(sx, Math.round(sp.y), r, r * 0.38, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Layer 4 (1.30x foreground passing occluders) + Layer 5 (32-light PC 2D lighting & 420-streak rain).
   */
  public drawForegroundAndLighting(
    ctx: CanvasRenderingContext2D,
    cameraX: number,
    lights: LightSource[],
    showForegroundPoles = true
  ): void {
    // Additive 2D light pool pass (32 simultaneous desktop lights!)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const maxLights = Math.min(32, lights.length);
    for (let i = 0; i < maxLights; i++) {
      const light = lights[i];
      const sx = light.screenSpace ? light.x : light.x - cameraX;
      if (sx < -light.radius || sx > SCREEN_W + light.radius) continue;
      const g = ctx.createRadialGradient(sx, light.y, 2, sx, light.y, light.radius);
      g.addColorStop(0, light.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = light.intensity;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, light.y, light.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 3-Strata Multi-Speed Angled Parallax Rain
    ctx.save();
    for (let t = 0; t < 3; t++) {
      ctx.strokeStyle =
        t === 0
          ? 'rgba(155, 198, 240, 0.16)'
          : t === 1
            ? 'rgba(178, 224, 255, 0.30)'
            : 'rgba(215, 242, 255, 0.42)';
      ctx.lineWidth = t === 2 ? 1.4 : 1;
      ctx.beginPath();
      for (const drop of this.rain) {
        if (drop.tier !== t) continue;
        drop.x -= drop.speed * 0.32;
        drop.y += drop.speed;
        if (drop.y > SCREEN_H) {
          drop.y = -16;
          drop.x = Math.random() * (SCREEN_W + 90);
        }
        if (drop.x < -16) drop.x += SCREEN_W + 80;
        ctx.moveTo(drop.x, drop.y);
        ctx.lineTo(drop.x - drop.len * 0.32, drop.y + drop.len);
      }
      ctx.stroke();
    }
    ctx.restore();

    // Layer 4: Fast-Passing Silhouetted Burnside Streetlamps & Poster Utility Poles (1.30x parallax!)
    if (showForegroundPoles) {
      const fgSpacing = 440;
      const fgShift = Math.floor(cameraX * 1.3) % fgSpacing;
      ctx.save();
      for (let fx = -fgShift + 380; fx < SCREEN_W + 120; fx += fgSpacing) {
        // Dark silhouetted wooden utility pole / ornate cast-iron post
        ctx.fillStyle = 'rgba(7, 10, 18, 0.84)';
        ctx.fillRect(fx, 0, 12, SCREEN_H);
        // Cross-arm & hanging power line
        ctx.fillRect(fx - 14, 52, 40, 5);
        // Stapled indie gig poster accent on foreground pole
        ctx.fillStyle = 'rgba(245, 194, 66, 0.35)';
        ctx.fillRect(fx + 2, 255, 8, 12);
        ctx.fillStyle = 'rgba(255, 77, 141, 0.32)';
        ctx.fillRect(fx + 1, 274, 9, 10);
      }
      ctx.restore();
    }
  }
}
