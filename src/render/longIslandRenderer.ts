import { LANE_MAX_Y, LANE_MIN_Y, SCREEN_H, SCREEN_W } from '../engine/constants';
import { LightSource } from '../engine/types';

interface WindLeaf {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  color: string;
  size: number;
}

interface CoastalPuddle {
  wx: number;
  y: number;
  rx: number;
  ry: number;
}

/**
 * Stage 2: Long Island, New York — "Suburban Fury" (5-Layer Coastal Sunset Hi-Bit Renderer)
 * Completely distinct locale, architecture, palette, lighting, and weather from Portland's rainstorm:
 *  - Layer 1 (0.15x): Blazing golden-violet Atlantic sunset sky, glowing sun disc, ocean horizon,
 *    distant Jones Beach Water Tower obelisk & suburban Long Island silhouette!
 *  - Layer 2 (1.00x): 4 Long Island Zones:
 *      Zone 1: Merrick Strip Mall (red-brick & stucco storefronts, striped Italian awnings, LI signs)
 *      Zone 2: Bagel Row & Diner Strip (chrome diners, warm tungsten windows, Edison bulb string)
 *      Zone 3: Jones Beach Boardwalk (coastal timber railing, surf-break waves, sunset boardwalk stalls)
 *      Zone 4: Tony's Two-Slices Pizzeria Courtyard (glowing brick oven, neon pizza landmark — Boss Arena!)
 *  - Layer 3 (1.00x): Sun-baked cracked suburban asphalt & warm boardwalk planks + coastal puddles
 *  - Layer 4 (1.30x): Passing Long Island parkway signs & warm amber coastal streetlamps
 *  - Layer 5: Crisp coastal wind gusts, swirling crimson/amber autumn leaves & warm sunset glow lights!
 */
export class LongIslandRenderer {
  private leaves: WindLeaf[] = [];
  private puddles: CoastalPuddle[] = [];
  private asphaltTile: HTMLCanvasElement | null = null;

  constructor() {
    const leafCols = ['#ff6b35', '#f7b801', '#d62828', '#ff9f1c', '#fcbf49'];
    for (let i = 0; i < 85; i++) {
      this.leaves.push({
        x: Math.random() * SCREEN_W,
        y: Math.random() * SCREEN_H,
        vx: -(1.8 + Math.random() * 2.6),
        vy: 0.45 + Math.random() * 0.9,
        rot: Math.random() * Math.PI * 2,
        color: leafCols[i % leafCols.length],
        size: i % 3 === 0 ? 4 : 3,
      });
    }

    // Coastal puddles along the Long Island curb/boardwalk edge
    for (let wx = 180; wx < 4420; wx += 260) {
      const jitter = ((wx * 29) % 60) - 30;
      const py = LANE_MIN_Y + 32 + ((wx * 19) % (LANE_MAX_Y - LANE_MIN_Y - 52));
      this.puddles.push({
        wx: wx + jitter,
        y: py,
        rx: 34 + ((wx * 11) % 28),
        ry: 10 + ((wx * 5) % 6),
      });
    }

    this.bakeTextures();
  }

  private bakeTextures(): void {
    if (typeof document === 'undefined') return;

    // Warm dusk suburban asphalt with aggregate & heat cracks (256x160)
    const asph = document.createElement('canvas');
    asph.width = 256;
    asph.height = 160;
    const actx = asph.getContext('2d');
    if (actx) {
      const grad = actx.createLinearGradient(0, 0, 0, 160);
      grad.addColorStop(0, '#302838');
      grad.addColorStop(0.5, '#25202e');
      grad.addColorStop(1, '#191622');
      actx.fillStyle = grad;
      actx.fillRect(0, 0, 256, 160);

      let seed = 9191;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      for (let i = 0; i < 1600; i++) {
        const x = Math.floor(rand() * 256);
        const y = Math.floor(rand() * 160);
        actx.fillStyle =
          rand() > 0.52 ? 'rgba(255, 196, 140, 0.08)' : 'rgba(12, 8, 18, 0.24)';
        actx.fillRect(x, y, 2, 1);
      }
      actx.strokeStyle = 'rgba(14, 10, 20, 0.55)';
      actx.lineWidth = 1;
      for (let c = 0; c < 5; c++) {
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
    lights: LightSource[]
  ): void {
    // === LAYER 1: GOLDEN-VIOLET LONG ISLAND COASTAL SUNSET (0.15x) ===
    const sky = ctx.createLinearGradient(0, 0, 0, 196);
    sky.addColorStop(0, '#1c1238');
    sky.addColorStop(0.38, '#54224a');
    sky.addColorStop(0.72, '#b8443b');
    sky.addColorStop(1, '#f4a242');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, SCREEN_W, 206);

    // Huge blazing coastal sunset sun disc with retro scan-bands!
    const farShift = Math.floor(cameraX * 0.14);
    const sunX = 470 - (farShift % 900);
    ctx.save();
    const sunGrad = ctx.createLinearGradient(0, 44, 0, 146);
    sunGrad.addColorStop(0, '#fff4b8');
    sunGrad.addColorStop(0.55, '#ffae42');
    sunGrad.addColorStop(1, '#ff4d5a');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(sunX, 108, 44, 0, Math.PI * 2);
    ctx.fill();
    // Horizon cloud bands slicing sunset
    ctx.fillStyle = 'rgba(255, 190, 120, 0.24)';
    for (let i = 0; i < 6; i++) {
      const cx =
        (((i * 150 - cameraX * 0.05 - tick * 0.2) % (SCREEN_W + 220)) +
          SCREEN_W +
          220) %
          (SCREEN_W + 220) -
        110;
      ctx.fillRect(Math.round(cx), 28 + (i % 3) * 20, 134, 8);
    }
    ctx.restore();

    // Distant Atlantic Ocean & Iconic Jones Beach Water Tower Obelisk!
    const towerX = 320 - (farShift % 680);
    ctx.fillStyle = '#2a1636';
    // Water tower obelisk silhouette
    ctx.fillRect(towerX - 10, 62, 20, 120);
    ctx.fillRect(towerX - 14, 152, 28, 30);
    ctx.beginPath();
    ctx.moveTo(towerX - 10, 62);
    ctx.lineTo(towerX, 34);
    ctx.lineTo(towerX + 10, 62);
    ctx.closePath();
    ctx.fill();
    // Warm aviation beacon
    if (Math.floor(tick / 20) % 2 === 0) {
      ctx.fillStyle = '#ff595e';
      ctx.fillRect(towerX - 2, 31, 4, 4);
    }

    // Distant suburban Long Island skyline & water towers (0.35x)
    const midShift = Math.floor(cameraX * 0.35);
    for (let i = -1; i < 20; i++) {
      const bx = i * 44 - (midShift % 44);
      const h = 30 + ((i * 29) & 31);
      ctx.fillStyle = i % 2 === 0 ? '#2b1938' : '#3a2042';
      ctx.fillRect(bx, 184 - h, 38, h);
      // Warm sunset lit windows
      for (let wy = 184 - h + 6; wy < 174; wy += 9) {
        if (((i + wy) & 3) === 0) {
          ctx.fillStyle = 'rgba(255, 222, 120, 0.45)';
          ctx.fillRect(bx + 6, wy, 5, 5);
          ctx.fillRect(bx + 22, wy, 5, 5);
        }
      }
    }

    // Golden coastal haze separating far horizon from storefronts
    const haze = ctx.createLinearGradient(0, 128, 0, 198);
    haze.addColorStop(0, 'rgba(244, 162, 66, 0)');
    haze.addColorStop(1, 'rgba(244, 140, 72, 0.28)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 128, SCREEN_W, 70);

    // === MID-GROUND (0.55x): ELEVATED LIRR COMMUTER TRAIN VIADUCT STREAKING ACROSS SUNSET! ===
    const lirrShift = Math.floor(cameraX * 0.55);
    // Steel trestle viaduct deck & columns
    ctx.fillStyle = '#251a30';
    ctx.fillRect(0, 96, SCREEN_W, 8);
    ctx.fillStyle = '#3a2947';
    ctx.fillRect(0, 95, SCREEN_W, 2);
    for (let col = -(lirrShift % 96); col < SCREEN_W + 40; col += 96) {
      ctx.fillStyle = '#1f1529';
      ctx.fillRect(col, 104, 10, 88);
    }
    // Animated silver-and-blue LIRR commuter train cars!
    const trainSpan = SCREEN_W + 460;
    const trainX = SCREEN_W + 80 - ((tick * 2.8 + lirrShift * 0.25) % trainSpan);
    for (let car = 0; car < 4; car++) {
      const cx = Math.round(trainX + car * 78);
      if (cx > SCREEN_W + 20 || cx + 74 < -20) continue;
      ctx.fillStyle = '#151826';
      ctx.fillRect(cx, 77, 74, 19);
      ctx.fillStyle = '#b9c6d6'; // brushed steel LIRR car body
      ctx.fillRect(cx + 1, 78, 72, 16);
      ctx.fillStyle = '#1d5e9e'; // iconic LIRR royal blue stripe
      ctx.fillRect(cx + 1, 88, 72, 3);
      ctx.fillStyle = '#ffbe0b'; // gold accent line
      ctx.fillRect(cx + 1, 91, 72, 1);
      // Warm illuminated commuter windows
      ctx.fillStyle = '#ffe899';
      for (let w = 6; w < 66; w += 12) {
        ctx.fillRect(cx + w, 81, 8, 5);
      }
      if (car === 0) {
        // Bright train headlight cone
        ctx.fillStyle = 'rgba(255, 240, 180, 0.35)';
        ctx.beginPath();
        ctx.moveTo(cx, 86);
        ctx.lineTo(cx - 38, 76);
        ctx.lineTo(cx - 38, 96);
        ctx.closePath();
        ctx.fill();
      }
    }

    // === LAYER 2: VARIED LONG ISLAND LANDMARKS — CHROME DINER, ATLANTIC BEACH, SURF SHACK & PIZZERIA (1.00x) ===
    this.drawLongIslandZones(ctx, cameraX, tick, lights);

    // === LAYER 3: SUN-BAKED ASPHALT & COASTAL PUDDLE REFLECTIONS ===
    this.drawRoadAndPuddles(ctx, cameraX, tick, lights);
  }

  private drawLongIslandZones(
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

      if (wx < 2420) {
        const variant = idx % 4;
        if (variant === 0) {
          // VARIANT A (OPENING SCREEN!): 1950s ART-DECO STAINLESS-STEEL CHROME DINER!
          // Brushed stainless ribbed diner hull
          ctx.fillStyle = '#252c3b';
          ctx.fillRect(sx + 4, 96, modW - 8, 100);
          const chromeGrad = ctx.createLinearGradient(0, 98, 0, 194);
          chromeGrad.addColorStop(0, '#e3edf7');
          chromeGrad.addColorStop(0.28, '#9eb1c7');
          chromeGrad.addColorStop(0.55, '#c8d6e8');
          chromeGrad.addColorStop(1, '#58677d');
          ctx.fillStyle = chromeGrad;
          ctx.fillRect(sx + 6, 98, modW - 12, 96);
          // Classic fluted chrome horizontal trim lines
          ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
          ctx.fillRect(sx + 6, 106, modW - 12, 2);
          ctx.fillRect(sx + 6, 112, modW - 12, 2);
          ctx.fillStyle = '#c92a2a'; // retro crimson diner enamel stripe!
          ctx.fillRect(sx + 6, 118, modW - 12, 6);

          // Retro art-deco rooftop neon fin sign ("MERRICK DINER 24HR")
          ctx.fillStyle = '#181426';
          ctx.fillRect(sx + 24, 68, 172, 28);
          ctx.strokeStyle = '#ff595e';
          ctx.lineWidth = 2;
          ctx.strokeRect(sx + 26, 70, 168, 24);
          ctx.fillStyle = '#ffbe0b';
          ctx.font = 'bold 12px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(idx === 0 ? 'MERRICK DINER 24HR' : 'SUNSET DINER 24HR', sx + 110, 86);

          // Panoramic chrome-framed diner windows with warm neon interior & red booth silhouettes!
          ctx.fillStyle = '#1a1524';
          ctx.fillRect(sx + 16, 130, 132, 54);
          const winGrad = ctx.createLinearGradient(0, 132, 0, 182);
          winGrad.addColorStop(0, '#fff2b2');
          winGrad.addColorStop(0.65, '#f29e4c');
          winGrad.addColorStop(1, '#5e2c2e');
          ctx.fillStyle = winGrad;
          ctx.fillRect(sx + 19, 133, 126, 48);
          // Diner chrome window mullions & booth silhouettes
          ctx.fillStyle = '#9aaec4';
          ctx.fillRect(sx + 60, 133, 3, 48);
          ctx.fillRect(sx + 102, 133, 3, 48);
          ctx.fillStyle = 'rgba(130, 26, 38, 0.78)';
          ctx.fillRect(sx + 24, 162, 32, 19);
          ctx.fillRect(sx + 68, 162, 30, 19);
          ctx.fillRect(sx + 110, 162, 30, 19);

          // Rounded glass-block diner vestibule door
          ctx.fillStyle = '#1b2638';
          ctx.fillRect(sx + 158, 130, 44, 64);
          ctx.fillStyle = '#5ce1e6';
          ctx.fillRect(sx + 162, 135, 36, 30);
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          for (let gy = 141; gy < 163; gy += 6) ctx.fillRect(sx + 162, gy, 36, 1);

          lights.push({
            x: wx + 110,
            y: 84,
            radius: 138,
            color: '#ffbe0b',
            intensity: 0.34,
            reflectInPuddles: true,
          });
        } else if (variant === 1) {
          // VARIANT B: OPEN ATLANTIC OCEAN BEACH, SUNSET SURF & SAND DUNES (NO BUILDING WALL!)
          const surfGrad = ctx.createLinearGradient(0, 118, 0, 194);
          surfGrad.addColorStop(0, '#4a2c59');
          surfGrad.addColorStop(0.38, '#b85058');
          surfGrad.addColorStop(0.7, '#f29e4c');
          surfGrad.addColorStop(1, '#c99768'); // warm sunset sand
          ctx.fillStyle = surfGrad;
          ctx.fillRect(sx, 118, modW, 76);

          // Shimmering ocean surf foam bands
          for (let w = 0; w < 5; w++) {
            const wxOff = sx + ((w * 42 + Math.floor(tick * 0.6)) % (modW - 34));
            ctx.fillStyle = w % 2 === 0 ? 'rgba(255, 240, 200, 0.55)' : 'rgba(255, 175, 120, 0.38)';
            ctx.fillRect(wxOff, 128 + w * 7, 32, 2);
          }

          // Rolling golden-lit coastal sand dunes
          ctx.fillStyle = '#a87b51';
          ctx.beginPath();
          ctx.moveTo(sx, 194);
          ctx.quadraticCurveTo(sx + 65, 152, sx + 135, 174);
          ctx.quadraticCurveTo(sx + 185, 156, sx + modW, 180);
          ctx.lineTo(sx + modW, 194);
          ctx.closePath();
          ctx.fill();

          // Striped coastal beach umbrella & driftwood dune fence!
          ctx.fillStyle = '#3d281a';
          ctx.fillRect(sx + 148, 140, 3, 38);
          ctx.fillStyle = '#ff595e';
          ctx.beginPath();
          ctx.arc(sx + 149, 142, 22, Math.PI, 0);
          ctx.fill();
          ctx.fillStyle = '#fff5e6';
          ctx.beginPath();
          ctx.moveTo(sx + 149, 120);
          ctx.lineTo(sx + 141, 142);
          ctx.lineTo(sx + 157, 142);
          ctx.closePath();
          ctx.fill();

          // Weathered timber driftwood dune fence + swaying sea grass
          ctx.fillStyle = '#5c4130';
          ctx.fillRect(sx, 178, modW, 3);
          ctx.fillRect(sx, 186, modW, 3);
          for (let p = 8; p < modW; p += 18) {
            ctx.fillRect(sx + p, 172, 4, 22);
          }
          ctx.fillStyle = '#597a3a';
          for (let g = 14; g < modW; g += 24) {
            const sway = Math.round(Math.sin(tick * 0.08 + g) * 2);
            ctx.fillRect(sx + g + sway, 166, 2, 14);
            ctx.fillRect(sx + g + 4 + sway, 169, 2, 11);
          }
        } else if (variant === 2) {
          // VARIANT C: SALT-BLEACHED CEDAR SHINGLE COASTAL SURF & BAGEL SHACK!
          ctx.fillStyle = '#4a3d38';
          ctx.fillRect(sx + 8, 92, modW - 16, 102);
          // Weathered pale coastal clapboard planks
          for (let py = 94; py < 192; py += 7) {
            ctx.fillStyle = (py / 7) % 2 === 0 ? '#6e5e54' : '#5e4f46';
            ctx.fillRect(sx + 10, py, modW - 20, 6);
          }
          // Sloped pitched shingle coastal roof
          ctx.fillStyle = '#2d2733';
          ctx.beginPath();
          ctx.moveTo(sx + 2, 96);
          ctx.lineTo(sx + 28, 66);
          ctx.lineTo(sx + modW - 28, 66);
          ctx.lineTo(sx + modW - 2, 96);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#473e52';
          ctx.fillRect(sx + 26, 66, modW - 52, 4);

          // Coastal blue & gold striped sun awning
          for (let st = 0; st < modW - 36; st += 12) {
            ctx.fillStyle = (st / 12) % 2 === 0 ? '#1d6fa3' : '#ffbe0b';
            ctx.fillRect(sx + 18 + st, 124, 12, 13);
          }

          // Bright painted wooden surfboards leaning beside the bagel counter!
          ctx.save();
          ctx.fillStyle = '#4cc9f0';
          ctx.beginPath();
          ctx.ellipse(sx + 178, 166, 7, 26, 0.14, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffe066';
          ctx.fillRect(sx + 176, 144, 3, 44);
          ctx.fillStyle = '#ff595e';
          ctx.beginPath();
          ctx.ellipse(sx + 194, 168, 7, 24, -0.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Warm bagel shop window
          ctx.fillStyle = '#1b1420';
          ctx.fillRect(sx + 22, 142, 132, 48);
          ctx.fillStyle = '#ffd166';
          ctx.fillRect(sx + 25, 145, 126, 42);
          ctx.fillStyle = 'rgba(42, 24, 24, 0.65)';
          ctx.fillRect(sx + 25, 170, 126, 17);

          // Neon sign
          ctx.fillStyle = '#14192b';
          ctx.fillRect(sx + 32, 96, 156, 22);
          ctx.strokeStyle = '#4cc9f0';
          ctx.lineWidth = 2;
          ctx.strokeRect(sx + 34, 98, 152, 18);
          ctx.fillStyle = '#4cc9f0';
          ctx.font = 'bold 12px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(idx < 5 ? 'LI BAGELS & SURF' : 'JONES BEACH SURF', sx + 110, 111);

          lights.push({
            x: wx + 110,
            y: 108,
            radius: 124,
            color: '#4cc9f0',
            intensity: 0.3,
            reflectInPuddles: true,
          });
        } else {
          // VARIANT D: CREAM STUCCO LONG ISLAND ITALIAN DELI & HEROES CORNER!
          ctx.fillStyle = '#c4a88e';
          ctx.fillRect(sx + 4, 72, modW - 8, 122);
          ctx.fillStyle = '#ad9178';
          ctx.fillRect(sx + 4, 158, modW - 8, 36);
          // Terracotta clay-tile roof overhang
          ctx.fillStyle = '#9c3e2a';
          ctx.fillRect(sx, 64, modW, 12);
          ctx.fillStyle = '#c45439';
          for (let t = 2; t < modW - 4; t += 14) ctx.fillRect(sx + t, 66, 10, 8);

          // Iconic Italian Green / White / Red striped canopy
          for (let st = 0; st < modW - 22; st += 12) {
            const band = (st / 12) % 3;
            ctx.fillStyle = band === 0 ? '#1e7a46' : band === 1 ? '#f4efe6' : '#c92a2a';
            ctx.fillRect(sx + 10 + st, 122, 12, 15);
          }

          // Warm deli showcase window & arched door
          ctx.fillStyle = '#211820';
          ctx.fillRect(sx + 16, 142, 114, 48);
          ctx.fillStyle = '#ffdf85';
          ctx.fillRect(sx + 19, 145, 108, 42);
          ctx.fillStyle = 'rgba(40, 20, 28, 0.65)';
          ctx.fillRect(sx + 19, 171, 108, 16);
          ctx.fillStyle = '#1b1824';
          ctx.fillRect(sx + 144, 142, 52, 52);
          ctx.fillStyle = '#ff7b47';
          ctx.fillRect(sx + 150, 150, 40, 24);

          ctx.fillStyle = '#181020';
          ctx.fillRect(sx + 28, 86, 164, 26);
          ctx.strokeStyle = '#ff595e';
          ctx.lineWidth = 2;
          ctx.strokeRect(sx + 30, 88, 160, 22);
          ctx.fillStyle = '#ff595e';
          ctx.font = 'bold 12.5px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('HEROES & SUBS', sx + 110, 103);

          lights.push({
            x: wx + 110,
            y: 100,
            radius: 122,
            color: '#ff595e',
            intensity: 0.3,
            reflectInPuddles: true,
          });
        }
      } else if (wx < 3520) {
        // ZONE 3: JONES BEACH BOARDWALK — Atlantic Surf, Timber Railings & MONTAUK POINT LIGHTHOUSE!
        const oceanGrad = ctx.createLinearGradient(0, 116, 0, 196);
        oceanGrad.addColorStop(0, '#3a2c59');
        oceanGrad.addColorStop(0.5, '#7a3f5e');
        oceanGrad.addColorStop(1, '#e07a48');
        ctx.fillStyle = oceanGrad;
        ctx.fillRect(sx, 116, modW, 80);

        for (let w = 0; w < 7; w++) {
          const rx = sx + ((w * 36 + Math.floor(tick * 0.65)) % (modW - 26));
          ctx.fillStyle = w % 2 === 0 ? 'rgba(255, 222, 130, 0.45)' : 'rgba(255, 130, 90, 0.32)';
          ctx.fillRect(rx, 126 + w * 9, 26, 2);
        }

        // Iconic Montauk Point Striped Lighthouse with sweeping golden beam!
        if (idx === 13) {
          const lx = sx + 110;
          ctx.fillStyle = '#f4efe6';
          ctx.beginPath();
          ctx.moveTo(lx - 14, 166);
          ctx.lineTo(lx - 8, 66);
          ctx.lineTo(lx + 8, 66);
          ctx.lineTo(lx + 14, 166);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#7a2e2e'; // iconic Montauk brown/red center band
          ctx.fillRect(lx - 11, 108, 22, 18);
          ctx.fillStyle = '#1d2230';
          ctx.fillRect(lx - 10, 56, 20, 10);
          ctx.fillStyle = '#fff3b0';
          ctx.fillRect(lx - 5, 58, 10, 6);
          // Rotating volumetric golden lighthouse beam!
          const beamLen = 140 * Math.cos(tick * 0.045);
          ctx.save();
          ctx.fillStyle = 'rgba(255, 232, 130, 0.24)';
          ctx.beginPath();
          ctx.moveTo(lx, 61);
          ctx.lineTo(lx + beamLen, 36);
          ctx.lineTo(lx + beamLen, 86);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
          lights.push({ x: wx + 110, y: 62, radius: 135, color: '#ffe066', intensity: 0.42 });
        }

        // Weathered timber boardwalk railing
        ctx.fillStyle = '#5c3c28';
        ctx.fillRect(sx, 166, modW, 6);
        ctx.fillRect(sx, 184, modW, 12);
        for (let p = 0; p < modW; p += 26) {
          ctx.fillStyle = '#472d1d';
          ctx.fillRect(sx + p, 164, 6, 32);
        }

        // Vintage amber boardwalk globe lamp
        ctx.fillStyle = '#2c3547';
        ctx.fillRect(sx + 184, 86, 6, 108);
        ctx.fillStyle = '#ffe599';
        ctx.beginPath();
        ctx.arc(sx + 187, 84, 9, 0, Math.PI * 2);
        ctx.fill();

        lights.push({
          x: wx + 187,
          y: 86,
          radius: 145,
          color: '#ffbe55',
          intensity: 0.36,
          reflectInPuddles: true,
        });
      } else {
        // ZONE 4: BIG TONY'S TWO-SLICES STUCCO COURTYARD — BOSS ARENA!
        ctx.fillStyle = '#b8967a'; // warm Mediterranean cream stucco (NOT dark brick!)
        ctx.fillRect(sx, 54, modW, 142);
        ctx.fillStyle = '#9e7c62';
        ctx.fillRect(sx, 152, modW, 44);
        // Festive Italian string bulbs overhead
        ctx.strokeStyle = '#2b2024';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sx, 68);
        ctx.quadraticCurveTo(sx + modW / 2, 86, sx + modW, 68);
        ctx.stroke();
        const bulbCols = ['#1e7a46', '#fff5e6', '#ff595e'];
        for (let b = 0; b < 6; b++) {
          ctx.fillStyle = bulbCols[b % 3];
          ctx.fillRect(sx + 18 + b * 36, 75 + Math.round(Math.sin((b / 5) * Math.PI) * 9), 4, 4);
        }

        // Blazing wood-fired brick pizza oven arch!
        ctx.fillStyle = '#331c18';
        ctx.beginPath();
        ctx.arc(sx + 110, 178, 36, Math.PI, 0);
        ctx.lineTo(sx + 146, 196);
        ctx.lineTo(sx + 74, 196);
        ctx.closePath();
        ctx.fill();
        const ovenPulse = 0.78 + Math.sin(tick * 0.25 + idx) * 0.22;
        ctx.fillStyle = `rgba(255, 118, 34, ${ovenPulse.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx + 110, 178, 26, Math.PI, 0);
        ctx.lineTo(sx + 136, 194);
        ctx.lineTo(sx + 84, 194);
        ctx.closePath();
        ctx.fill();

        if (idx === 17) {
          ctx.fillStyle = '#191021';
          ctx.fillRect(sx + 8, 56, 204, 62);
          ctx.strokeStyle = '#ff595e';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(sx + 11, 59, 198, 56);
          ctx.fillStyle = '#ffe066';
          ctx.font = 'bold 16px monospace';
          ctx.textAlign = 'center';
          ctx.fillText("BIG TONY'S", sx + 110, 82);
          ctx.fillStyle = '#ff7b47';
          ctx.font = 'bold 11px monospace';
          ctx.fillText('TWO-SLICES PIZZERIA', sx + 110, 102);

          lights.push({
            x: wx + 110,
            y: 92,
            radius: 190,
            color: '#ff7b47',
            intensity: 0.42,
            reflectInPuddles: true,
          });
        }
      }
    }
  }

  private drawRoadAndPuddles(
    ctx: CanvasRenderingContext2D,
    cameraX: number,
    tick: number,
    lights: LightSource[]
  ): void {
    // Warm sandstone sidewalk curb
    ctx.fillStyle = '#5c4d52';
    ctx.fillRect(0, 192, SCREEN_W, 15);
    ctx.fillStyle = '#877275';
    ctx.fillRect(0, 192, SCREEN_W, 2);
    ctx.fillStyle = '#2d232b';
    ctx.fillRect(0, 205, SCREEN_W, 3);
    const curbOff = Math.floor(cameraX) % 48;
    for (let cx = -curbOff; cx < SCREEN_W; cx += 48) {
      ctx.fillRect(cx, 192, 2, 15);
    }

    // Playable warm dusk suburban asphalt
    if (this.asphaltTile) {
      const tileOff = Math.floor(cameraX) % 256;
      for (let tx = -tileOff; tx < SCREEN_W; tx += 256) {
        ctx.drawImage(this.asphaltTile, tx, LANE_MIN_Y);
      }
    } else {
      ctx.fillStyle = '#25202e';
      ctx.fillRect(0, LANE_MIN_Y, SCREEN_W, SCREEN_H - LANE_MIN_Y);
    }

    // Bright Long Island double yellow street centerlines
    const dashOff = Math.floor(cameraX) % 88;
    const midRoadY = Math.round((LANE_MIN_Y + LANE_MAX_Y) / 2);
    ctx.fillStyle = 'rgba(255, 204, 64, 0.42)';
    for (let dx = -dashOff; dx < SCREEN_W; dx += 88) {
      ctx.fillRect(dx, midRoadY - 2, 46, 3);
      ctx.fillRect(dx + 4, midRoadY + 3, 40, 2);
    }

    // Coastal puddles with warm sunset neon reflections
    for (const p of this.puddles) {
      const sx = Math.round(p.wx - cameraX);
      if (sx + p.rx < -24 || sx - p.rx > SCREEN_W + 24) continue;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(sx, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = 'rgba(32, 18, 38, 0.68)';
      ctx.fillRect(sx - p.rx - 4, p.y - p.ry - 4, p.rx * 2 + 8, p.ry * 2 + 8);
      // Warm sunset reflection shimmer
      ctx.fillStyle = 'rgba(255, 165, 75, 0.16)';
      ctx.fillRect(sx - p.rx, p.y - 2, p.rx * 2, 4);
      ctx.globalCompositeOperation = 'lighter';
      for (const light of lights) {
        if (light.screenSpace || !light.reflectInPuddles) continue;
        const lx = light.x - cameraX;
        if (Math.abs(lx - sx) > light.radius + p.rx) continue;
        for (let st = 0; st < 5; st++) {
          const sy = p.y - p.ry + (st / 5) * (p.ry * 2);
          const ripple = Math.sin(sy * 0.7 + tick * 0.22 + st) * 3.5;
          ctx.globalAlpha = light.intensity * 0.45;
          ctx.fillStyle = light.color;
          ctx.fillRect(Math.round(lx - 22 + ripple), Math.round(sy), 44 - st * 3, 2);
        }
      }
      ctx.restore();
    }

    ctx.fillStyle = '#110d18';
    ctx.fillRect(0, LANE_MAX_Y + 10, SCREEN_W, SCREEN_H - (LANE_MAX_Y + 10));
  }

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
      ctx.clip();
      for (const a of actors) {
        if (Math.abs(a.x - p.wx) > p.rx + 36 || Math.abs(a.y - p.y) > p.ry + 48) continue;
        const ax = Math.round(a.x - cameraX);
        if (a.drawMirrored && a.drawMirrored(ctx, ax, a.y, a.z)) continue;
        const topY = Math.round(a.y + a.z * 0.35);
        for (let s = 0; s < 5; s++) {
          const sy = topY + s * 6;
          const ripple = Math.sin(sy * 0.7 + tick * 0.25 + s) * 2.5;
          ctx.globalAlpha = 0.24 * (1 - s / 5);
          ctx.fillStyle = s < 2 ? a.color : a.accent;
          ctx.fillRect(Math.round(ax - a.width / 2 + ripple), sy, a.width, 3);
        }
      }
      ctx.restore();
    }
  }

  /**
   * Layer 4 & 5: Additive Warm Sunset 2D Lights, Coastal Wind Gusts & Swirling Autumn Leaves!
   */
  public drawForegroundAndWeather(
    ctx: CanvasRenderingContext2D,
    cameraX: number,
    lights: LightSource[],
    tick: number
  ): void {
    // Additive 2D light pool pass
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const maxLights = Math.min(32, lights.length);
    for (let i = 0; i < maxLights; i++) {
      const light = lights[i];
      const lx = light.screenSpace ? light.x : light.x - cameraX;
      if (lx + light.radius < -20 || lx - light.radius > SCREEN_W + 20) continue;
      const g = ctx.createRadialGradient(lx, light.y, 2, lx, light.y, light.radius);
      g.addColorStop(0, light.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = light.intensity;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, light.y, light.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Subtle crisp coastal wind streaks
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 224, 175, 0.16)';
    ctx.lineWidth = 1;
    for (let g = 0; g < 12; g++) {
      const gx = (((g * 97 - tick * 5.2) % (SCREEN_W + 120)) + SCREEN_W + 120) % (SCREEN_W + 120) - 60;
      const gy = 68 + ((g * 43) % 250);
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + 34 + (g % 3) * 12, gy + 2);
      ctx.stroke();
    }

    // Swirling Long Island autumn leaves blowing across the sunset boulevard!
    for (const lf of this.leaves) {
      lf.x += lf.vx;
      lf.y += lf.vy + Math.sin(tick * 0.08 + lf.rot) * 0.45;
      lf.rot += 0.09;
      if (lf.x < -12) {
        lf.x = SCREEN_W + 10;
        lf.y = 48 + Math.random() * (SCREEN_H - 60);
      }
      if (lf.y > SCREEN_H + 8) {
        lf.y = 48;
        lf.x = Math.random() * SCREEN_W;
      }
      ctx.save();
      ctx.translate(Math.round(lf.x), Math.round(lf.y));
      ctx.rotate(lf.rot);
      ctx.fillStyle = lf.color;
      ctx.fillRect(-lf.size / 2, -1.5, lf.size, 3);
      ctx.restore();
    }
    ctx.restore();

    // Foreground passing warm sunset boardwalk lamp silhouettes (1.30x)
    const fgSpan = 420;
    const fgOff = Math.floor(cameraX * 1.3) % fgSpan;
    ctx.save();
    for (let fx = -fgOff; fx < SCREEN_W + fgSpan; fx += fgSpan) {
      ctx.fillStyle = 'rgba(20, 12, 26, 0.72)';
      ctx.fillRect(fx, 0, 11, SCREEN_H);
      ctx.fillStyle = 'rgba(255, 194, 92, 0.25)';
      ctx.fillRect(fx + 9, 0, 2, SCREEN_H);
    }
    ctx.restore();
  }
}
