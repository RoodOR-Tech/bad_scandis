import { LANE_MAX_Y, LANE_MIN_Y, SCREEN_H, SCREEN_W } from '../engine/constants';
import { LightSource } from '../engine/types';

interface SnowFlake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

interface HarborPuddle {
  wx: number;
  y: number;
  rx: number;
  ry: number;
}

/**
 * Stage 3: Copenhagen, Denmark — "The Smørrebrød Showdown" (5-Layer Nordic Night Hi-Bit Renderer)
 * Completely distinct locale, architecture, cobblestone ground, lighting, and winter weather:
 *  - Layer 1 (0.15x): Nordic midnight sky, animated Emerald/Cyan/Violet Aurora Borealis ribbons,
 *    distant Øresund cable-stayed bridge & Copenhagen copper spires!
 *  - Layer 2 (1.00x): 4 Danish Real-World Zones:
 *      Zone 1: Nyhavn Canal Waterfront (colorful 17th-century steep-gabled ochre/cobalt/coral/mint townhouses
 *              alternating with open canal water & swaying wooden tall-ships!)
 *      Zone 2: Flatpack Design District (Scandinavian birch-wood & glass pavilions + Dannebrog pennants)
 *      Zone 3: Tivoli Gardens Night Carnival (rotating illuminated Ferris wheel, Moorish arches & fairy lights!)
 *      Zone 4: Copenhagen Assembly Dock (royal-blue/yellow flatpack containers & gantry crane — Boss Arena!)
 *  - Layer 3 (1.00x): Pre-baked fan-pattern granite Copenhagen cobblestones + icy canal puddles
 *  - Layer 4 (1.30x): Passing iron harbor bollards & gaslamp silhouettes
 *  - Layer 5: 3-speed drifting Nordic snow/sleet flurries, cold canal mist & additive 2D lighting!
 */
export class DenmarkRenderer {
  private snow: SnowFlake[] = [];
  private puddles: HarborPuddle[] = [];
  private cobbleTile: HTMLCanvasElement | null = null;

  constructor() {
    for (let i = 0; i < 115; i++) {
      const layer = i % 3;
      this.snow.push({
        x: Math.random() * SCREEN_W,
        y: Math.random() * SCREEN_H,
        vx: -(0.35 + layer * 0.45 + Math.random() * 0.4),
        vy: 0.7 + layer * 0.65 + Math.random() * 0.5,
        size: layer === 2 ? 3 : layer === 1 ? 2 : 1.5,
        alpha: 0.35 + layer * 0.22,
        phase: Math.random() * Math.PI * 2,
      });
    }

    for (let wx = 190; wx < 4420; wx += 250) {
      const jitter = ((wx * 31) % 56) - 28;
      const py = LANE_MIN_Y + 30 + ((wx * 23) % (LANE_MAX_Y - LANE_MIN_Y - 52));
      this.puddles.push({
        wx: wx + jitter,
        y: py,
        rx: 36 + ((wx * 13) % 28),
        ry: 10 + ((wx * 7) % 6),
      });
    }

    this.bakeTextures();
  }

  private bakeTextures(): void {
    if (typeof document === 'undefined') return;

    // Pre-baked Copenhagen Granite Cobblestone Quay tile (256x160)
    const cob = document.createElement('canvas');
    cob.width = 256;
    cob.height = 160;
    const cctx = cob.getContext('2d');
    if (cctx) {
      const grad = cctx.createLinearGradient(0, 0, 0, 160);
      grad.addColorStop(0, '#273247');
      grad.addColorStop(0.5, '#1d2638');
      grad.addColorStop(1, '#131a29');
      cctx.fillStyle = grad;
      cctx.fillRect(0, 0, 256, 160);

      let seed = 4242;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      const stoneCols = ['#33415c', '#2c3850', '#3c4b69', '#253045', '#374661'];
      for (let row = 0; row < 20; row++) {
        const y = row * 8;
        const offset = (row % 2) * 8;
        for (let col = -1; col < 17; col++) {
          const x = col * 16 + offset;
          // Subtle arched wave offset for European cobblestone fan texture
          const archY = Math.round(Math.sin((col / 4) * Math.PI) * 1.5);
          cctx.fillStyle = stoneCols[Math.floor(rand() * stoneCols.length)];
          cctx.fillRect(x + 1, y + archY + 1, 14, 6);
          // Icy moonlight bevel highlight along top edge of each granite stone
          if (rand() > 0.42) {
            cctx.fillStyle = 'rgba(165, 220, 255, 0.14)';
            cctx.fillRect(x + 2, y + archY + 1, 11, 1);
          }
          // Subtle frost dusting between stones
          if (rand() > 0.85) {
            cctx.fillStyle = 'rgba(220, 245, 255, 0.18)';
            cctx.fillRect(x, y + archY + 7, 15, 1);
          }
        }
      }
      this.cobbleTile = cob;
    }
  }

  public drawBackground(
    ctx: CanvasRenderingContext2D,
    cameraX: number,
    tick: number,
    lights: LightSource[]
  ): void {
    // === LAYER 1: NORDIC MIDNIGHT SKY & ANIMATED AURORA BOREALIS (0.15x) ===
    const sky = ctx.createLinearGradient(0, 0, 0, 196);
    sky.addColorStop(0, '#060b1c');
    sky.addColorStop(0.45, '#0b1933');
    sky.addColorStop(0.85, '#132a47');
    sky.addColorStop(1, '#1d3c59');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, SCREEN_W, 206);

    // Crisp winter stars
    for (let s = 0; s < 36; s++) {
      const sx = ((s * 83 + 17) % SCREEN_W);
      const sy = 10 + ((s * 37) % 86);
      const twinkle = 0.35 + 0.45 * Math.sin(tick * 0.06 + s * 1.7);
      ctx.fillStyle = `rgba(220, 245, 255, ${twinkle.toFixed(2)})`;
      ctx.fillRect(sx, sy, s % 4 === 0 ? 2 : 1, s % 4 === 0 ? 2 : 1);
    }

    // Animated Emerald-Cyan-Violet Aurora Borealis Ribbons sweeping across the Danish sky!
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let band = 0; band < 3; band++) {
      const baseY = 30 + band * 18;
      const col =
        band === 0
          ? 'rgba(56, 239, 175, 0.22)'
          : band === 1
            ? 'rgba(76, 201, 240, 0.19)'
            : 'rgba(166, 99, 246, 0.16)';
      ctx.fillStyle = col;
      for (let x = 0; x < SCREEN_W; x += 12) {
        const wave =
          Math.sin(x * 0.012 + tick * 0.025 + band * 1.6 - cameraX * 0.0015) * 14 +
          Math.cos(x * 0.024 - tick * 0.018 + band) * 6;
        const h = 24 + Math.sin(x * 0.018 + tick * 0.03 + band) * 10;
        ctx.fillRect(x, Math.round(baseY + wave), 13, Math.round(h));
      }
    }
    ctx.restore();

    // Distant Øresund Cable-Stayed Bridge Pylons (0.14x)
    const farShift = Math.floor(cameraX * 0.14);
    const bridgeX = 460 - (farShift % 760);
    ctx.fillStyle = '#0d1a2e';
    ctx.fillRect(bridgeX - 4, 58, 8, 128);
    ctx.fillRect(bridgeX + 94, 58, 8, 128);
    ctx.fillRect(bridgeX - 110, 140, 320, 6);
    ctx.strokeStyle = 'rgba(130, 210, 255, 0.22)';
    ctx.lineWidth = 1;
    for (let c = 1; c <= 5; c++) {
      ctx.beginPath();
      ctx.moveTo(bridgeX, 64 + c * 6);
      ctx.lineTo(bridgeX - c * 18, 140);
      ctx.moveTo(bridgeX, 64 + c * 6);
      ctx.lineTo(bridgeX + c * 18, 140);
      ctx.moveTo(bridgeX + 98, 64 + c * 6);
      ctx.lineTo(bridgeX + 98 - c * 18, 140);
      ctx.moveTo(bridgeX + 98, 64 + c * 6);
      ctx.lineTo(bridgeX + 98 + c * 18, 140);
      ctx.stroke();
    }

    // Distant Copenhagen Copper Spires & Harbor Skyline (0.34x)
    const midShift = Math.floor(cameraX * 0.34);
    for (let i = -1; i < 18; i++) {
      const bx = i * 48 - (midShift % 48);
      const h = 34 + ((i * 23) & 31);
      ctx.fillStyle = i % 2 === 0 ? '#0f1f36' : '#152942';
      ctx.fillRect(bx, 188 - h, 42, h);
      // Iconic oxidized verdigris-copper Copenhagen church spires every 4th block
      if (((i % 4) + 4) % 4 === 1) {
        ctx.fillStyle = '#2d6e66';
        ctx.beginPath();
        ctx.moveTo(bx + 12, 188 - h);
        ctx.lineTo(bx + 21, 188 - h - 38);
        ctx.lineTo(bx + 30, 188 - h);
        ctx.closePath();
        ctx.fill();
      }
      // Warm hygge amber windows
      for (let wy = 188 - h + 7; wy < 176; wy += 9) {
        if (((i + wy) & 3) === 0) {
          ctx.fillStyle = 'rgba(255, 222, 130, 0.42)';
          ctx.fillRect(bx + 7, wy, 5, 5);
          ctx.fillRect(bx + 26, wy, 5, 5);
        }
      }
    }

    // Cold Nordic harbor horizon mist
    const haze = ctx.createLinearGradient(0, 134, 0, 198);
    haze.addColorStop(0, 'rgba(76, 201, 240, 0)');
    haze.addColorStop(1, 'rgba(76, 201, 240, 0.18)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 134, SCREEN_W, 64);

    // === LAYER 2: 4 DISTINCT DANISH ZONES (1.00x) ===
    this.drawDenmarkZones(ctx, cameraX, tick, lights);

    // === LAYER 3: COPENHAGEN GRANITE COBBLESTONE QUAY & ICY PUDDLES ===
    this.drawCobbleRoadAndPuddles(ctx, cameraX, tick, lights);
  }

  private drawDenmarkZones(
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
        // ZONE 1: NYHAVN CANAL WATERFRONT (4 distinct colorful Copenhagen blocks — NO brick strip!)
        const variant = idx % 4;

        if (variant === 0) {
          // VARIANT 0: ICONIC NYHAVN OCHRE-YELLOW & COBALT-BLUE STEEP-GABLED TOWNHOUSES!
          // Left House: Warm Ochre-Mustard Yellow (108px)
          ctx.fillStyle = '#c98e2c';
          ctx.fillRect(sx + 2, 72, 106, 126);
          // Steep terracotta-tile pitched gable roof
          ctx.fillStyle = '#733029';
          ctx.beginPath();
          ctx.moveTo(sx, 74);
          ctx.lineTo(sx + 55, 42);
          ctx.lineTo(sx + 110, 74);
          ctx.closePath();
          ctx.fill();
          // Crisp white Nordic cornice & dormer windows
          ctx.fillStyle = '#f2ede4';
          ctx.fillRect(sx + 2, 72, 106, 4);
          for (let wy = 84; wy <= 116; wy += 32) {
            for (let wxw = 0; wxw < 2; wxw++) {
              const xw = sx + 16 + wxw * 46;
              ctx.fillStyle = '#f2ede4';
              ctx.fillRect(xw, wy, 28, 24);
              ctx.fillStyle = '#ffd97d';
              ctx.fillRect(xw + 3, wy + 3, 22, 18);
              ctx.fillStyle = '#f2ede4';
              ctx.fillRect(xw + 13, wy + 3, 2, 18);
              ctx.fillRect(xw + 3, wy + 11, 22, 2);
            }
          }
          // Warm candle-lit Smørrebrød café window below
          ctx.fillStyle = '#1b1d2b';
          ctx.fillRect(sx + 10, 146, 90, 48);
          ctx.fillStyle = '#ffe599';
          ctx.fillRect(sx + 14, 150, 82, 40);
          ctx.fillStyle = 'rgba(40, 22, 16, 0.55)';
          ctx.fillRect(sx + 14, 174, 82, 16);

          // Right House: Deep Nordic Cobalt-Blue (108px)
          ctx.fillStyle = '#255387';
          ctx.fillRect(sx + 110, 64, 106, 134);
          // Stepped Copenhagen gable roof
          ctx.fillStyle = '#203b5e';
          ctx.fillRect(sx + 124, 48, 78, 16);
          ctx.fillRect(sx + 142, 36, 42, 14);
          ctx.fillStyle = '#f2ede4';
          ctx.fillRect(sx + 110, 64, 106, 4);
          for (let wy = 78; wy <= 112; wy += 34) {
            for (let wxw = 0; wxw < 2; wxw++) {
              const xw = sx + 124 + wxw * 46;
              ctx.fillStyle = '#f2ede4';
              ctx.fillRect(xw, wy, 28, 24);
              ctx.fillStyle = wxw === 0 ? '#ffd97d' : '#85d6ff';
              ctx.fillRect(xw + 3, wy + 3, 22, 18);
              ctx.fillStyle = '#f2ede4';
              ctx.fillRect(xw + 13, wy + 3, 2, 18);
            }
          }
          // Fluttering Red-and-White Danish Flag (Dannebrog)!
          const sway = Math.round(Math.sin(tick * 0.1 + idx) * 2);
          ctx.fillStyle = '#d62828';
          ctx.fillRect(sx + 194, 120 + sway, 22, 14);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(sx + 201, 120 + sway, 3, 14);
          ctx.fillRect(sx + 194, 125 + sway, 22, 3);

          // Glowing SMORREBROD sign
          ctx.fillStyle = '#121a29';
          ctx.fillRect(sx + 26, 132, 168, 18);
          ctx.strokeStyle = '#ffe066';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(sx + 28, 134, 164, 14);
          ctx.fillStyle = '#fff3b0';
          ctx.font = 'bold 10px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('NYHAVN SMORREBROD', sx + 110, 144);

          lights.push({
            x: wx + 110,
            y: 146,
            radius: 130,
            color: '#ffd166',
            intensity: 0.3,
            reflectInPuddles: true,
          });
        } else if (variant === 1) {
          // VARIANT 1: OPEN NYHAVN CANAL WATER & SWAYING HISTORIC WOODEN TALL-SHIP! (NO wall!)
          // Shimmering dark-teal Copenhagen canal water reflecting Aurora & harbor lights
          const canalGrad = ctx.createLinearGradient(0, 132, 0, 198);
          canalGrad.addColorStop(0, '#0d2638');
          canalGrad.addColorStop(0.55, '#13384d');
          canalGrad.addColorStop(1, '#1a495c');
          ctx.fillStyle = canalGrad;
          ctx.fillRect(sx, 134, modW, 64);

          // Shimmering emerald Aurora & warm gold canal reflections
          for (let w = 0; w < 10; w++) {
            const rx = sx + ((w * 29 + Math.floor(tick * 0.45)) % (modW - 28));
            ctx.fillStyle =
              w % 3 === 0
                ? 'rgba(56, 239, 175, 0.24)'
                : w % 3 === 1
                  ? 'rgba(255, 214, 102, 0.24)'
                  : 'rgba(110, 215, 255, 0.2)';
            ctx.fillRect(rx, 142 + (w % 5) * 10, 26, 2);
          }

          // Swaying Historic Wooden Danish Schooner Tall-Ship moored at Nyhavn Quay!
          const bob = Math.round(Math.sin(tick * 0.055 + idx) * 2);
          // Dark varnished oak hull
          ctx.fillStyle = '#3d2217';
          ctx.beginPath();
          ctx.moveTo(sx + 28, 152 + bob);
          ctx.lineTo(sx + 188, 152 + bob);
          ctx.lineTo(sx + 174, 176 + bob);
          ctx.lineTo(sx + 42, 176 + bob);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#c43b3b'; // red waterline stripe
          ctx.fillRect(sx + 38, 169 + bob, 140, 4);
          ctx.fillStyle = '#f2ede4'; // cream rail trim
          ctx.fillRect(sx + 30, 150 + bob, 156, 3);
          // Twin tall masts, yardarms & rigging lines rising into the Aurora sky!
          ctx.fillStyle = '#633c24';
          ctx.fillRect(sx + 74, 42 + bob, 5, 110);
          ctx.fillRect(sx + 142, 54 + bob, 4, 98);
          ctx.fillRect(sx + 50, 74 + bob, 54, 3);
          ctx.fillRect(sx + 56, 102 + bob, 42, 3);
          ctx.fillRect(sx + 122, 84 + bob, 44, 3);
          // Furled cream sails & taut rigging ropes
          ctx.fillStyle = '#d9d2c5';
          ctx.fillRect(sx + 54, 77 + bob, 46, 5);
          ctx.fillRect(sx + 124, 87 + bob, 40, 5);
          ctx.strokeStyle = 'rgba(200, 220, 235, 0.35)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(sx + 76, 44 + bob);
          ctx.lineTo(sx + 30, 150 + bob);
          ctx.moveTo(sx + 76, 44 + bob);
          ctx.lineTo(sx + 144, 56 + bob);
          ctx.moveTo(sx + 144, 56 + bob);
          ctx.lineTo(sx + 186, 150 + bob);
          ctx.stroke();
          // Warm glowing brass ship deck lantern
          ctx.fillStyle = '#ffe588';
          ctx.fillRect(sx + 106, 138 + bob, 6, 8);

          // Granite quay coping & dark iron mooring bollards
          ctx.fillStyle = '#3c4a5e';
          ctx.fillRect(sx, 184, modW, 14);
          ctx.fillStyle = '#5a6d87';
          ctx.fillRect(sx, 184, modW, 3);
          ctx.fillStyle = '#18202c';
          ctx.fillRect(sx + 20, 174, 10, 14);
          ctx.fillRect(sx + 190, 174, 10, 14);

          lights.push({
            x: wx + 110,
            y: 142,
            radius: 120,
            color: '#4cc9f0',
            intensity: 0.28,
            reflectInPuddles: true,
          });
        } else if (variant === 2) {
          // VARIANT 2: NYHAVN TERRACOTTA-CORAL & SEAFOAM-MINT CANAL CAFES ("HYGGE PUB")!
          // Left House: Warm Terracotta-Coral Red
          ctx.fillStyle = '#b5463b';
          ctx.fillRect(sx + 2, 66, 106, 132);
          ctx.fillStyle = '#252d3d'; // slate pitched roof
          ctx.beginPath();
          ctx.moveTo(sx, 68);
          ctx.lineTo(sx + 55, 38);
          ctx.lineTo(sx + 110, 68);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#f5f0e6';
          ctx.fillRect(sx + 2, 66, 106, 4);
          for (let wxw = 0; wxw < 2; wxw++) {
            const xw = sx + 16 + wxw * 46;
            ctx.fillStyle = '#f5f0e6';
            ctx.fillRect(xw, 82, 28, 28);
            ctx.fillStyle = '#ffe08a';
            ctx.fillRect(xw + 3, 85, 22, 22);
          }

          // Right House: Nordic Seafoam-Mint Green
          ctx.fillStyle = '#3c8578';
          ctx.fillRect(sx + 110, 74, 106, 124);
          ctx.fillStyle = '#6e322b';
          ctx.beginPath();
          ctx.moveTo(sx + 108, 76);
          ctx.lineTo(sx + 163, 46);
          ctx.lineTo(sx + 218, 76);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#f5f0e6';
          ctx.fillRect(sx + 110, 74, 106, 4);
          for (let wxw = 0; wxw < 2; wxw++) {
            const xw = sx + 124 + wxw * 46;
            ctx.fillStyle = '#f5f0e6';
            ctx.fillRect(xw, 88, 28, 26);
            ctx.fillStyle = '#ffd97d';
            ctx.fillRect(xw + 3, 91, 22, 20);
          }

          // Striped crimson-and-cream outdoor Hygge awning & warm patio tables
          for (let st = 0; st < modW - 16; st += 12) {
            ctx.fillStyle = (st / 12) % 2 === 0 ? '#a82936' : '#f2ede4';
            ctx.fillRect(sx + 8 + st, 126, 12, 12);
          }
          ctx.fillStyle = '#ffe599';
          ctx.fillRect(sx + 18, 144, 184, 48);
          ctx.fillStyle = 'rgba(34, 20, 22, 0.58)';
          ctx.fillRect(sx + 18, 174, 184, 18);

          // Glowing HYGGE PUB sign
          ctx.fillStyle = '#121926';
          ctx.fillRect(sx + 48, 108, 124, 18);
          ctx.strokeStyle = '#ff6b6b';
          ctx.lineWidth = 1.6;
          ctx.strokeRect(sx + 50, 110, 120, 14);
          ctx.fillStyle = '#ffd6a5';
          ctx.font = 'bold 10px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('HYGGE PUB', sx + 110, 121);

          lights.push({
            x: wx + 110,
            y: 146,
            radius: 132,
            color: '#ffb703',
            intensity: 0.32,
            reflectInPuddles: true,
          });
        } else {
          // VARIANT 3: HALF-TIMBERED HARBOR WAREHOUSE & COPPER VERDIGRIS CLOCK TOWER!
          ctx.fillStyle = '#d9c6a3';
          ctx.fillRect(sx + 8, 72, 204, 126);
          // Dark Nordic timber beams (half-timbered Danish facade)
          ctx.fillStyle = '#38261c';
          for (let vx = 8; vx <= 210; vx += 40) ctx.fillRect(sx + vx, 72, 5, 126);
          ctx.fillRect(sx + 8, 72, 204, 5);
          ctx.fillRect(sx + 8, 124, 204, 5);
          // Copper Verdigris Clock Spire rising above roof!
          ctx.fillStyle = '#2c786c';
          ctx.beginPath();
          ctx.moveTo(sx + 76, 72);
          ctx.lineTo(sx + 110, 22);
          ctx.lineTo(sx + 144, 72);
          ctx.closePath();
          ctx.fill();
          // Illuminated gold harbor clock face
          ctx.fillStyle = '#fff3b0';
          ctx.beginPath();
          ctx.arc(sx + 110, 56, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#18202c';
          ctx.fillRect(sx + 109, 50, 2, 7);
          ctx.fillRect(sx + 110, 55, 6, 2);
          // Arched harbor cargo doors
          ctx.fillStyle = '#223042';
          ctx.fillRect(sx + 32, 138, 62, 60);
          ctx.fillRect(sx + 124, 138, 62, 60);
          ctx.fillStyle = '#ffe599';
          ctx.fillRect(sx + 40, 146, 46, 24);
          ctx.fillRect(sx + 132, 146, 46, 24);

          lights.push({
            x: wx + 110,
            y: 66,
            radius: 120,
            color: '#56e39f',
            intensity: 0.25,
            reflectInPuddles: true,
          });
        }
      } else if (wx < 2420) {
        // ZONE 2: SCANDINAVIAN BIRCH-WOOD & GLASS DESIGN PAVILION ("FLATPACK HAUS")
        // Clean modern Nordic architecture — light birch wood slats & panoramic glass!
        ctx.fillStyle = '#1c2a3d';
        ctx.fillRect(sx + 4, 54, modW - 8, 144);
        // Warm pale Nordic birch vertical slats
        for (let sl = 8; sl < modW - 12; sl += 8) {
          ctx.fillStyle = (sl / 8) % 2 === 0 ? '#d9b98b' : '#c4a173';
          ctx.fillRect(sx + sl, 56, 6, 44);
        }
        // Floor-to-ceiling illuminated Scandinavian showroom glass
        ctx.fillStyle = '#101b29';
        ctx.fillRect(sx + 12, 106, modW - 24, 88);
        const showGrad = ctx.createLinearGradient(0, 108, 0, 192);
        showGrad.addColorStop(0, '#fff7d6');
        showGrad.addColorStop(0.65, '#d9d0be');
        showGrad.addColorStop(1, '#4c5769');
        ctx.fillStyle = showGrad;
        ctx.fillRect(sx + 16, 110, modW - 32, 80);
        // Minimalist hanging globe pendant lamps & stacked blue/yellow flatpack boxes inside!
        for (let p = 0; p < 3; p++) {
          const px = sx + 48 + p * 60;
          ctx.fillStyle = '#243040';
          ctx.fillRect(px, 110, 2, 18);
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(px + 1, 130, 6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#1d56a8';
        ctx.fillRect(sx + 34, 162, 54, 24);
        ctx.fillStyle = '#ffd100';
        ctx.fillRect(sx + 40, 168, 42, 6);
        ctx.fillStyle = '#243247';
        ctx.fillRect(sx + 126, 158, 56, 28);

        // Iconic Royal-Blue & Signal-Yellow FLATPACK HAUS Marquee
        const labels = ['FLATPACK HAUS', 'NORDIC DESIGN', 'LAGOM LAB', 'HYGGE STUDIO'];
        ctx.fillStyle = '#12468f';
        ctx.fillRect(sx + 24, 70, 172, 26);
        ctx.strokeStyle = '#ffd100';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx + 27, 73, 166, 20);
        ctx.fillStyle = '#ffd100';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(labels[idx % labels.length], sx + 110, 87);

        // Fluttering Danish red-and-white pennant string overhead
        for (let pf = 0; pf < 7; pf++) {
          ctx.fillStyle = pf % 2 === 0 ? '#d62828' : '#ffffff';
          ctx.beginPath();
          ctx.moveTo(sx + 14 + pf * 30, 56);
          ctx.lineTo(sx + 28 + pf * 30, 56);
          ctx.lineTo(sx + 21 + pf * 30, 68);
          ctx.closePath();
          ctx.fill();
        }

        lights.push({
          x: wx + 110,
          y: 128,
          radius: 138,
          color: '#ffe066',
          intensity: 0.3,
          reflectInPuddles: true,
        });
      } else if (wx < 3520) {
        // ZONE 3: TIVOLI GARDENS ILLUMINATED NIGHT CARNIVAL — Rotating Ferris Wheel & Fairy Lights!
        // Giant illuminated golden Tivoli Ferris Wheel every other block!
        if (idx % 2 === 0) {
          const cx = sx + 110;
          const cy = 92;
          const r = 68;
          ctx.save();
          // Support A-frame legs
          ctx.strokeStyle = '#2c3d59';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(cx - 38, 198);
          ctx.lineTo(cx, cy);
          ctx.lineTo(cx + 38, 198);
          ctx.stroke();
          // Glowing golden rim & rotating spokes + gondolas
          ctx.strokeStyle = '#ffd166';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255, 224, 130, 0.45)';
          ctx.lineWidth = 1.2;
          const rot = tick * 0.008;
          for (let sp = 0; sp < 10; sp++) {
            const ang = rot + (sp / 10) * Math.PI * 2;
            const gx = cx + Math.cos(ang) * r;
            const gy = cy + Math.sin(ang) * r;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(gx, gy);
            ctx.stroke();
            ctx.fillStyle = sp % 2 === 0 ? '#ff4d6d' : '#4cc9f0';
            ctx.fillRect(Math.round(gx - 4), Math.round(gy - 2), 8, 7);
          }
          ctx.restore();
        } else {
          // Ornate Tivoli Moorish / Pagoda Illuminated Carnival Pavilion!
          ctx.fillStyle = '#331d3b';
          ctx.fillRect(sx + 20, 96, 180, 102);
          // Onion-dome glowing turquoise & gold roof
          ctx.fillStyle = '#2a8c82';
          ctx.beginPath();
          ctx.moveTo(sx + 16, 98);
          ctx.quadraticCurveTo(sx + 110, 44, sx + 204, 98);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffd166';
          ctx.fillRect(sx + 107, 46, 6, 18);
          // Illuminated carnival arches
          for (let a = 0; a < 3; a++) {
            const ax = sx + 34 + a * 54;
            ctx.fillStyle = '#ffe599';
            ctx.beginPath();
            ctx.arc(ax + 22, 136, 18, Math.PI, 0);
            ctx.lineTo(ax + 40, 194);
            ctx.lineTo(ax + 4, 194);
            ctx.closePath();
            ctx.fill();
          }
          ctx.fillStyle = '#191326';
          ctx.fillRect(sx + 46, 100, 128, 18);
          ctx.fillStyle = '#ffe066';
          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('TIVOLI GARDENS', sx + 110, 113);
        }

        // Warm golden Tivoli fairy-light garlands across every block
        ctx.strokeStyle = '#3d4c66';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(sx, 112);
        ctx.quadraticCurveTo(sx + modW / 2, 136, sx + modW, 112);
        ctx.stroke();
        for (let b = 0; b < 8; b++) {
          const bx = sx + 14 + b * 27;
          const by = 117 + Math.sin((b / 7) * Math.PI) * 16;
          ctx.fillStyle = b % 3 === 0 ? '#ffe066' : b % 3 === 1 ? '#ff6b9d' : '#5ce1e6';
          ctx.fillRect(bx - 2, by - 2, 4, 4);
        }

        lights.push({
          x: wx + 110,
          y: 108,
          radius: 150,
          color: idx % 2 === 0 ? '#ffd166' : '#ff6b9d',
          intensity: 0.34,
          reflectInPuddles: true,
        });
      } else {
        // ZONE 4: COPENHAGEN ASSEMBLY DOCK (BOSS ARENA — Baron Von Flatpack's Shipping Yard!)
        // Harbor night water behind dock wall
        ctx.fillStyle = '#0c2036';
        ctx.fillRect(sx, 118, modW, 80);
        // Overhead yellow/blue steel gantry crane girder
        ctx.fillStyle = '#1c3557';
        ctx.fillRect(sx, 48, modW, 12);
        ctx.fillStyle = '#ffd100';
        ctx.fillRect(sx, 58, modW, 3);

        // Stacked Royal-Blue & Signal-Yellow Corrugated Flatpack Shipping Containers!
        ctx.fillStyle = idx % 2 === 0 ? '#144b99' : '#c99b12';
        ctx.fillRect(sx + 10, 124, 198, 72);
        ctx.fillStyle = 'rgba(0,0,0,0.24)';
        for (let rib = 18; rib < 204; rib += 12) {
          ctx.fillRect(sx + rib, 126, 4, 68);
        }
        ctx.fillStyle = idx % 2 === 0 ? '#ffd100' : '#144b99';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('FLATPACK CARGO', sx + 109, 162);

        if (idx === 17) {
          // Boss Arena Landmark Neon Marquee
          ctx.fillStyle = '#0d1b33';
          ctx.fillRect(sx + 12, 54, 196, 60);
          ctx.strokeStyle = '#ffd100';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(sx + 15, 57, 190, 54);
          ctx.fillStyle = '#4cc9f0';
          ctx.font = 'bold 14px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('VON FLATPACK', sx + 110, 81);
          ctx.fillStyle = '#ffd100';
          ctx.font = 'bold 10px monospace';
          ctx.fillText('ASSEMBLY DOCK #09', sx + 110, 100);

          lights.push({
            x: wx + 110,
            y: 84,
            radius: 175,
            color: '#4cc9f0',
            intensity: 0.36,
            reflectInPuddles: true,
          });
        }
      }
    }
  }

  private drawCobbleRoadAndPuddles(
    ctx: CanvasRenderingContext2D,
    cameraX: number,
    tick: number,
    lights: LightSource[]
  ): void {
    // Granite Harbor Quay Sidewalk Strip with frosty rim
    ctx.fillStyle = '#3c4b63';
    ctx.fillRect(0, 192, SCREEN_W, 15);
    ctx.fillStyle = '#8cb6d9';
    ctx.fillRect(0, 192, SCREEN_W, 2);
    ctx.fillStyle = '#1d2638';
    ctx.fillRect(0, 205, SCREEN_W, 3);
    const curbOff = Math.floor(cameraX) % 44;
    for (let cx = -curbOff; cx < SCREEN_W; cx += 44) {
      ctx.fillRect(cx, 192, 2, 15);
    }

    // Playable Copenhagen Granite Cobblestones!
    if (this.cobbleTile) {
      const tileOff = Math.floor(cameraX) % 256;
      for (let tx = -tileOff; tx < SCREEN_W; tx += 256) {
        ctx.drawImage(this.cobbleTile, tx, LANE_MIN_Y);
      }
    } else {
      ctx.fillStyle = '#1d2638';
      ctx.fillRect(0, LANE_MIN_Y, SCREEN_W, SCREEN_H - LANE_MIN_Y);
    }

    // Subtle historic tram rails glinting along the Copenhagen quay lane!
    const midY = Math.round((LANE_MIN_Y + LANE_MAX_Y) / 2);
    ctx.fillStyle = 'rgba(160, 210, 245, 0.22)';
    ctx.fillRect(0, midY - 10, SCREEN_W, 2);
    ctx.fillRect(0, midY + 10, SCREEN_W, 2);

    // Icy Harbor Puddles with Aurora & Warm Hygge Reflections
    for (const p of this.puddles) {
      const sx = Math.round(p.wx - cameraX);
      if (sx + p.rx < -16 || sx - p.rx > SCREEN_W + 16) continue;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(sx, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = 'rgba(10, 26, 44, 0.72)';
      ctx.fillRect(sx - p.rx - 4, p.y - p.ry - 4, p.rx * 2 + 8, p.ry * 2 + 8);
      // Shimmering emerald Aurora reflection inside icy puddles
      ctx.fillStyle = 'rgba(56, 239, 175, 0.16)';
      ctx.fillRect(sx - p.rx, p.y - 2, p.rx * 2, 4);
      ctx.globalCompositeOperation = 'lighter';
      for (const light of lights) {
        if (light.screenSpace || !light.reflectInPuddles) continue;
        const lx = light.x - cameraX;
        if (Math.abs(lx - sx) > light.radius + p.rx) continue;
        for (let st = 0; st < 5; st++) {
          const sy = p.y - p.ry + (st / 5) * (p.ry * 2);
          const ripple = Math.sin(sy * 0.7 + tick * 0.2 + st) * 3;
          ctx.globalAlpha = light.intensity * 0.45;
          ctx.fillStyle = light.color;
          ctx.fillRect(Math.round(lx - 20 + ripple), Math.round(sy), 40 - st * 3, 2);
        }
      }
      ctx.restore();
    }

    ctx.fillStyle = '#0c1220';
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
          const ripple = Math.sin(sy * 0.7 + tick * 0.22 + s) * 2.5;
          ctx.globalAlpha = 0.24 * (1 - s / 5);
          ctx.fillStyle = s < 2 ? a.color : a.accent;
          ctx.fillRect(Math.round(ax - a.width / 2 + ripple), sy, a.width, 3);
        }
      }
      ctx.restore();
    }
  }

  /**
   * Layer 4 & 5: Additive 2D Nordic Lights, Drifting Snow/Sleet Flurries & Harbor Lamp Silhouettes!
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

    // 3-Speed Drifting Nordic Snow & Crisp Winter Sleet Flurries!
    ctx.save();
    for (const fl of this.snow) {
      fl.x += fl.vx + Math.sin(tick * 0.04 + fl.phase) * 0.35;
      fl.y += fl.vy;
      if (fl.x < -8) fl.x = SCREEN_W + 6;
      if (fl.y > SCREEN_H + 6) {
        fl.y = -4;
        fl.x = Math.random() * SCREEN_W;
      }
      ctx.fillStyle = `rgba(225, 246, 255, ${fl.alpha.toFixed(2)})`;
      ctx.fillRect(Math.round(fl.x), Math.round(fl.y), Math.ceil(fl.size), Math.ceil(fl.size));
    }
    ctx.restore();

    // Subtle cold harbor mist along the lower cobblestone edge
    const mist = ctx.createLinearGradient(0, SCREEN_H - 46, 0, SCREEN_H);
    mist.addColorStop(0, 'rgba(130, 215, 255, 0)');
    mist.addColorStop(1, 'rgba(130, 215, 255, 0.14)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, SCREEN_H - 46, SCREEN_W, 46);

    // Foreground passing iron Copenhagen harbor gaslamp silhouettes (1.30x)
    const fgSpan = 430;
    const fgOff = Math.floor(cameraX * 1.3) % fgSpan;
    ctx.save();
    for (let fx = -fgOff; fx < SCREEN_W + fgSpan; fx += fgSpan) {
      ctx.fillStyle = 'rgba(10, 16, 28, 0.74)';
      ctx.fillRect(fx, 0, 11, SCREEN_H);
      ctx.fillStyle = 'rgba(120, 230, 255, 0.22)';
      ctx.fillRect(fx + 9, 0, 2, SCREEN_H);
    }
    ctx.restore();
  }
}
