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
  private brickTile: HTMLCanvasElement | null = null;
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

    // 1. Warm Long Island sun-washed terracotta/red brick tile (128x128)
    const brick = document.createElement('canvas');
    brick.width = 128;
    brick.height = 128;
    const bctx = brick.getContext('2d');
    if (bctx) {
      bctx.fillStyle = '#38231f';
      bctx.fillRect(0, 0, 128, 128);
      const shades = ['#6b3329', '#7d3d30', '#5a2a23', '#8c4736', '#663026'];
      let seed = 7777;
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
          if (rand() > 0.58) {
            bctx.fillStyle = 'rgba(255, 215, 160, 0.14)';
            bctx.fillRect(x + 2, y + 1, 11, 1);
          }
        }
      }
      this.brickTile = brick;
    }

    // 2. Warm dusk suburban asphalt with aggregate & heat cracks (256x160)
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

    // === LAYER 2: LONG ISLAND STOREFRONTS, BOARDWALK & TONY'S PIZZERIA (1.00x) ===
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
        // ZONES 1 & 2: MERRICK STRIP MALL & BAGEL ROW (Terracotta Brick, Italian Striped Awnings, Neon!)
        if (this.brickTile) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(sx, 62, modW - 6, 134);
          ctx.clip();
          ctx.drawImage(this.brickTile, sx, 62);
          ctx.drawImage(this.brickTile, sx + 128, 62);
          ctx.restore();
        } else {
          ctx.fillStyle = '#5e2c24';
          ctx.fillRect(sx, 62, modW - 6, 134);
        }

        // Cream stucco cornice & parapet
        ctx.fillStyle = '#d9c2a3';
        ctx.fillRect(sx, 54, modW - 6, 10);
        ctx.fillStyle = '#8f7254';
        ctx.fillRect(sx, 62, modW - 6, 3);

        // Iconic Italian-American Green / White / Red Striped Awning (or Coastal Blue/Gold!)
        const isItalian = idx % 2 === 0;
        for (let st = 0; st < modW - 22; st += 12) {
          const band = (st / 12) % 3;
          ctx.fillStyle = isItalian
            ? band === 0
              ? '#1e7a46'
              : band === 1
                ? '#f4efe6'
                : '#c92a2a'
            : band % 2 === 0
              ? '#1d5e8a'
              : '#f4a242';
          ctx.fillRect(sx + 8 + st, 122, 12, 15);
        }
        ctx.fillStyle = 'rgba(0,0,0,0.34)';
        ctx.fillRect(sx + 8, 137, modW - 22, 4);

        // Warm glowing pizzeria / bagel shop display window
        ctx.fillStyle = '#1b1420';
        ctx.fillRect(sx + 14, 144, 104, 48);
        const wGrad = ctx.createLinearGradient(0, 146, 0, 190);
        wGrad.addColorStop(0, '#ffe899');
        wGrad.addColorStop(0.6, '#e07a34');
        wGrad.addColorStop(1, '#4a2124');
        ctx.fillStyle = wGrad;
        ctx.fillRect(sx + 17, 147, 98, 42);
        // Interior counter & pizza display boxes
        ctx.fillStyle = 'rgba(34, 18, 28, 0.72)';
        ctx.fillRect(sx + 17, 173, 98, 16);
        ctx.fillRect(sx + 28, 164, 16, 9);
        ctx.fillRect(sx + 52, 160, 12, 13);
        ctx.fillRect(sx + 82, 162, 18, 11);

        // Recessed glass entrance door
        ctx.fillStyle = '#16131f';
        ctx.fillRect(sx + 132, 144, 46, 52);
        ctx.fillStyle = '#384e6e';
        ctx.fillRect(sx + 137, 149, 36, 26);
        ctx.fillStyle = '#ffe066';
        ctx.fillRect(sx + 143, 157, 24, 7);

        // Mounted Long Island Neon Sign!
        const signs = [
          'LI BAGELS',
          'TWO-SLICES',
          'MERRICK DELI',
          'SUBURBAN PUB',
          'HEROES & SUBS',
          'DINER 24HR',
        ];
        const cols = ['#ffbe0b', '#ff595e', '#4cc9f0', '#80ed99', '#ff9f1c', '#f72585'];
        const label = signs[idx % signs.length];
        const col = cols[idx % cols.length];
        const flicker = Math.sin(tick * 0.14 + idx * 1.9) > -0.92 ? 1 : 0.35;

        ctx.save();
        ctx.fillStyle = '#151020';
        ctx.fillRect(sx + 24, 86, 164, 28);
        ctx.strokeStyle = '#3a2d4a';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx + 24, 86, 164, 28);
        ctx.globalAlpha = flicker;
        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        ctx.strokeRect(sx + 27, 89, 158, 22);
        ctx.fillStyle = col;
        ctx.font = 'bold 13px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(label, sx + 106, 105);
        ctx.restore();

        lights.push({
          x: wx + 106,
          y: 102,
          radius: 126,
          color: col,
          intensity: 0.3 * flicker,
          reflectInPuddles: true,
        });
      } else if (wx < 3520) {
        // ZONE 3: JONES BEACH BOARDWALK — Atlantic Surf, Timber Railings & Sunset Lamps!
        const oceanGrad = ctx.createLinearGradient(0, 120, 0, 196);
        oceanGrad.addColorStop(0, '#3a2c59');
        oceanGrad.addColorStop(0.5, '#6b3e5e');
        oceanGrad.addColorStop(1, '#d97a48');
        ctx.fillStyle = oceanGrad;
        ctx.fillRect(sx, 120, modW, 76);

        // Shimmering sunset ocean wave crests
        for (let w = 0; w < 7; w++) {
          const rx = sx + ((w * 36 + Math.floor(tick * 0.65)) % (modW - 26));
          ctx.fillStyle = w % 2 === 0 ? 'rgba(255, 222, 130, 0.4)' : 'rgba(255, 130, 90, 0.3)';
          ctx.fillRect(rx, 130 + w * 9, 26, 2);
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
        ctx.fillRect(sx + 104, 86, 6, 108);
        ctx.fillStyle = '#ffe599';
        ctx.beginPath();
        ctx.arc(sx + 107, 84, 9, 0, Math.PI * 2);
        ctx.fill();

        lights.push({
          x: wx + 107,
          y: 86,
          radius: 145,
          color: '#ffbe55',
          intensity: 0.36,
          reflectInPuddles: true,
        });
      } else {
        // ZONE 4: TONY'S TWO-SLICES PIZZERIA COURTYARD — BOSS ARENA!
        if (this.brickTile) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(sx, 54, modW, 142);
          ctx.clip();
          ctx.drawImage(this.brickTile, sx, 54);
          ctx.drawImage(this.brickTile, sx + 128, 54);
          ctx.restore();
        }

        // Blazing wood-fired brick pizza oven arch!
        ctx.fillStyle = '#21131a';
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
