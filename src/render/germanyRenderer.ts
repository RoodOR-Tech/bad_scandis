import { LANE_MAX_Y, LANE_MIN_Y, SCREEN_H, SCREEN_W } from '../engine/constants';
import { LightSource } from '../engine/types';

interface FestivalEmber {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  phase: number;
}

interface PlazaPuddle {
  wx: number;
  y: number;
  rx: number;
  ry: number;
}

/**
 * Stage 4: Germany — "Oktoberfest Overdrive" (5-Layer Alpine Dusk / Berlin Neon Hi-Bit Renderer)
 * Completely distinct locale, architecture, ground textures, lighting, and weather:
 *  - Layer 1 (0.15x): Bavarian Alpine twilight sky, snow-capped Alps peaks, Neuschwanstein Castle
 *    silhouette on an alpine crag, and distant Berlin Fernsehturm TV Tower!
 *  - Layer 2 (1.00x): 4 Distinct German Real-World Zones:
 *      Zone 1: Munich Marienplatz & Oktoberfest (Half-timbered Fachwerk Biergarten, Open Alps & Blue/White
 *              Oktoberfest Tent, Neo-Gothic Glockenspiel Clock Tower, Alpine Spruce & Brezel/Wurst Chalet!)
 *      Zone 2: Autobahn A9 Overpass (Live streaking German sports cars, headlights/taillights & ∞ NO LIMIT gantries!)
 *      Zone 3: Berlin Underground Techno District (Brutalist concrete clubs, live pulsing neon EQ bars & spotlights!)
 *      Zone 4: Mecha-Klaus's Iron Brewery Foundry (Towering copper fermentation vats & furnace grates — Boss Arena!)
 *  - Layer 3 (1.00x): Pre-baked Bavarian sandstone/granite flagstone plaza + puddles
 *  - Layer 4 (1.30x): Passing Bavarian iron beer-hall lantern & Berlin steel girder silhouettes
 *  - Layer 5: Drifting warm golden Oktoberfest lantern embers, crisp alpine wind sparks & additive 2D lighting!
 */
export class GermanyRenderer {
  private embers: FestivalEmber[] = [];
  private puddles: PlazaPuddle[] = [];
  private plazaTile: HTMLCanvasElement | null = null;

  constructor() {
    const emberCols = ['#ffe066', '#ff9f1c', '#ff595e', '#4cc9f0', '#fff3b0'];
    for (let i = 0; i < 95; i++) {
      this.embers.push({
        x: Math.random() * SCREEN_W,
        y: Math.random() * SCREEN_H,
        vx: -(0.6 + Math.random() * 1.4),
        vy: -(0.25 + Math.random() * 0.55),
        size: i % 4 === 0 ? 3 : 2,
        color: emberCols[i % emberCols.length],
        phase: Math.random() * Math.PI * 2,
      });
    }

    for (let wx = 185; wx < 4420; wx += 255) {
      const jitter = ((wx * 27) % 56) - 28;
      const py = LANE_MIN_Y + 30 + ((wx * 21) % (LANE_MAX_Y - LANE_MIN_Y - 52));
      this.puddles.push({
        wx: wx + jitter,
        y: py,
        rx: 35 + ((wx * 11) % 28),
        ry: 10 + ((wx * 5) % 6),
      });
    }

    this.bakeTextures();
  }

  private bakeTextures(): void {
    if (typeof document === 'undefined') return;

    // Pre-baked Bavarian Warm Granite & Sandstone Flagstone Plaza tile (256x160)
    const tile = document.createElement('canvas');
    tile.width = 256;
    tile.height = 160;
    const tctx = tile.getContext('2d');
    if (tctx) {
      const grad = tctx.createLinearGradient(0, 0, 0, 160);
      grad.addColorStop(0, '#362e3d');
      grad.addColorStop(0.5, '#292230');
      grad.addColorStop(1, '#1a1521');
      tctx.fillStyle = grad;
      tctx.fillRect(0, 0, 256, 160);

      let seed = 6464;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      const flagCols = ['#453b4d', '#3b3242', '#4f4252', '#332b3b', '#4a3d47'];
      for (let row = 0; row < 10; row++) {
        const y = row * 16;
        const offset = (row % 2) * 16;
        for (let col = -1; col < 9; col++) {
          const x = col * 32 + offset;
          tctx.fillStyle = flagCols[Math.floor(rand() * flagCols.length)];
          tctx.fillRect(x + 1, y + 1, 30, 14);
          // Warm amber bevel highlight along stone top edge
          if (rand() > 0.45) {
            tctx.fillStyle = 'rgba(255, 210, 140, 0.12)';
            tctx.fillRect(x + 2, y + 1, 26, 2);
          }
          // Fine stone speckle grain
          for (let d = 0; d < 6; d++) {
            tctx.fillStyle = rand() > 0.5 ? 'rgba(255, 224, 175, 0.06)' : 'rgba(10, 8, 16, 0.25)';
            tctx.fillRect(x + 3 + Math.floor(rand() * 24), y + 3 + Math.floor(rand() * 10), 2, 1);
          }
        }
      }
      this.plazaTile = tile;
    }
  }

  public drawBackground(
    ctx: CanvasRenderingContext2D,
    cameraX: number,
    tick: number,
    lights: LightSource[]
  ): void {
    // === LAYER 1: BAVARIAN ALPINE TWILIGHT SKY & SNOW-CAPPED ALPS (0.15x) ===
    const sky = ctx.createLinearGradient(0, 0, 0, 198);
    sky.addColorStop(0, '#0d0c24');
    sky.addColorStop(0.4, '#291745');
    sky.addColorStop(0.75, '#6e2649');
    sky.addColorStop(1, '#d96b38');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, SCREEN_W, 206);

    // Crisp alpine twilight stars
    for (let s = 0; s < 28; s++) {
      const sx = (s * 97 + 23) % SCREEN_W;
      const sy = 10 + ((s * 31) % 68);
      const tw = 0.3 + 0.45 * Math.sin(tick * 0.05 + s * 1.9);
      ctx.fillStyle = `rgba(255, 240, 210, ${tw.toFixed(2)})`;
      ctx.fillRect(sx, sy, s % 5 === 0 ? 2 : 1, s % 5 === 0 ? 2 : 1);
    }

    // Sweeping Oktoberfest / Berlin Searchlight Beams cutting the twilight sky!
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let b = 0; b < 2; b++) {
      const bx = b === 0 ? 170 : 490;
      const ang = Math.sin(tick * 0.02 + b * 2.1) * 0.45;
      ctx.fillStyle = b === 0 ? 'rgba(255, 214, 102, 0.1)' : 'rgba(76, 201, 240, 0.1)';
      ctx.beginPath();
      ctx.moveTo(bx - 6, 196);
      ctx.lineTo(bx + Math.sin(ang) * 220 - 38, 0);
      ctx.lineTo(bx + Math.sin(ang) * 220 + 38, 0);
      ctx.lineTo(bx + 6, 196);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Snow-Capped Bavarian Alps Mountain Range (0.14x parallax!)
    const farShift = Math.floor(cameraX * 0.14);
    for (let m = -1; m < 8; m++) {
      const mx = m * 124 - (farShift % 124);
      const peakH = 82 + ((m * 37) & 31);
      // Dark indigo alpine massif
      ctx.fillStyle = m % 2 === 0 ? '#1d1638' : '#261b42';
      ctx.beginPath();
      ctx.moveTo(mx - 42, 192);
      ctx.lineTo(mx + 44, 192 - peakH);
      ctx.lineTo(mx + 128, 192);
      ctx.closePath();
      ctx.fill();
      // Sunset-tinted snow cap on peak!
      ctx.fillStyle = '#f2d9d0';
      ctx.beginPath();
      ctx.moveTo(mx + 44, 192 - peakH);
      ctx.lineTo(mx + 22, 192 - peakH + 26);
      ctx.lineTo(mx + 38, 192 - peakH + 20);
      ctx.lineTo(mx + 50, 192 - peakH + 28);
      ctx.lineTo(mx + 64, 192 - peakH + 24);
      ctx.closePath();
      ctx.fill();
    }

    // Fairy-Tale Neuschwanstein Castle Silhouette perched on an alpine crag!
    const castleX = 330 - (farShift % 720);
    ctx.fillStyle = '#18112e';
    ctx.fillRect(castleX - 28, 102, 56, 36);
    ctx.fillRect(castleX - 36, 86, 12, 52);
    ctx.fillRect(castleX + 20, 78, 14, 60);
    ctx.fillRect(castleX - 4, 88, 14, 50);
    // Pointed fairy-tale castle turrets
    const drawTurret = (tx: number, ty: number, w: number, h: number) => {
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx + w / 2, ty - h);
      ctx.lineTo(tx + w, ty);
      ctx.closePath();
      ctx.fill();
    };
    drawTurret(castleX - 37, 86, 14, 18);
    drawTurret(castleX - 5, 88, 16, 20);
    drawTurret(castleX + 19, 78, 16, 24);
    // Warm tiny lit castle windows
    ctx.fillStyle = '#ffe08a';
    ctx.fillRect(castleX - 20, 110, 4, 5);
    ctx.fillRect(castleX - 8, 110, 4, 5);
    ctx.fillRect(castleX + 4, 110, 4, 5);

    // Distant Berlin Fernsehturm (TV Tower) spire on right horizon!
    const tvX = 560 - (farShift % 760);
    ctx.fillStyle = '#1b1633';
    ctx.fillRect(tvX - 2, 34, 4, 152);
    ctx.beginPath();
    ctx.arc(tvX, 78, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff4d6d';
    if (Math.floor(tick / 18) % 2 === 0) ctx.fillRect(tvX - 1, 31, 3, 3);

    // Warm alpine twilight haze
    const haze = ctx.createLinearGradient(0, 134, 0, 198);
    haze.addColorStop(0, 'rgba(217, 107, 56, 0)');
    haze.addColorStop(1, 'rgba(217, 107, 56, 0.24)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 134, SCREEN_W, 64);

    // === LAYER 2: 4 DISTINCT REAL-WORLD GERMAN ZONES (1.00x) ===
    this.drawGermanyZones(ctx, cameraX, tick, lights);

    // === LAYER 3: BAVARIAN FLAGSTONE PLAZA & PUDDLES ===
    this.drawPlazaAndPuddles(ctx, cameraX, tick, lights);
  }

  private drawGermanyZones(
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
        // ZONE 1: MUNICH MARIENPLATZ & OKTOBERFEST STREET (4 distinct real-world landmarks!)
        const variant = idx % 4;

        if (variant === 0) {
          // VARIANT 0: HALF-TIMBERED BAVARIAN "FACHWERK" BIERGARTEN HALL!
          // Steep Bavarian terracotta-tile gabled roof
          ctx.fillStyle = '#8c3128';
          ctx.beginPath();
          ctx.moveTo(sx, 76);
          ctx.lineTo(sx + 110, 38);
          ctx.lineTo(sx + modW, 76);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#5c1e18';
          ctx.fillRect(sx, 74, modW, 5);

          // Warm cream plaster facade with iconic dark-oak Fachwerk timber framing!
          ctx.fillStyle = '#ebd9b9';
          ctx.fillRect(sx + 6, 78, modW - 12, 120);
          ctx.fillStyle = '#472a1a';
          // Vertical & horizontal oak beams
          for (let vx = 6; vx <= modW - 10; vx += 40) ctx.fillRect(sx + vx, 78, 5, 120);
          ctx.fillRect(sx + 6, 78, modW - 12, 5);
          ctx.fillRect(sx + 6, 126, modW - 12, 5);
          // Diagonal Fachwerk timber braces
          ctx.strokeStyle = '#472a1a';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(sx + 10, 126);
          ctx.lineTo(sx + 46, 82);
          ctx.moveTo(sx + 170, 82);
          ctx.lineTo(sx + 208, 126);
          ctx.stroke();

          // Upper shuttered windows with red Bavarian geranium flower boxes!
          for (let w = 0; w < 2; w++) {
            const wx0 = sx + 56 + w * 72;
            ctx.fillStyle = '#214e3a'; // alpine green shutters
            ctx.fillRect(wx0 - 6, 88, 6, 26);
            ctx.fillRect(wx0 + 28, 88, 6, 26);
            ctx.fillStyle = '#ffe08a';
            ctx.fillRect(wx0, 88, 28, 26);
            // Red geranium flower box
            ctx.fillStyle = '#5c331c';
            ctx.fillRect(wx0 - 2, 113, 32, 6);
            ctx.fillStyle = '#e63946';
            for (let fl = 0; fl < 5; fl++) ctx.fillRect(wx0 + fl * 6, 110, 4, 4);
          }

          // Warm glowing beer-hall tavern window & oak barrel outside
          ctx.fillStyle = '#1b1418';
          ctx.fillRect(sx + 18, 142, 124, 52);
          const hallGrad = ctx.createLinearGradient(0, 144, 0, 192);
          hallGrad.addColorStop(0, '#fff0a8');
          hallGrad.addColorStop(0.6, '#d98a2b');
          hallGrad.addColorStop(1, '#472617');
          ctx.fillStyle = hallGrad;
          ctx.fillRect(sx + 22, 146, 116, 44);
          ctx.fillStyle = 'rgba(30, 16, 14, 0.65)';
          ctx.fillRect(sx + 22, 174, 116, 16);
          // Oak arched tavern door
          ctx.fillStyle = '#3d2214';
          ctx.fillRect(sx + 156, 144, 42, 54);
          ctx.fillStyle = '#ffe066';
          ctx.fillRect(sx + 166, 154, 22, 16);

          // Blue-and-white Bavarian diamond festoon banner!
          for (let b = 0; b < 11; b++) {
            ctx.fillStyle = b % 2 === 0 ? '#1c85e8' : '#ffffff';
            ctx.fillRect(sx + 10 + b * 18, 131, 18, 7);
          }

          // Glowing BIERGARTEN tavern sign
          ctx.fillStyle = '#1a1216';
          ctx.fillRect(sx + 44, 118, 132, 18);
          ctx.strokeStyle = '#ffd166';
          ctx.lineWidth = 1.6;
          ctx.strokeRect(sx + 46, 120, 128, 14);
          ctx.fillStyle = '#ffe588';
          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('BIERGARTEN', sx + 110, 131);

          lights.push({
            x: wx + 110,
            y: 148,
            radius: 132,
            color: '#ffb703',
            intensity: 0.32,
            reflectInPuddles: true,
          });
        } else if (variant === 1) {
          // VARIANT 1: OPEN OKTOBERFEST FESTIVAL TENT & ALPS VIEW! (NO solid wall — shows Alps & Neuschwanstein!)
          // Striped Blue-and-White Bavarian Oktoberfest Marquee Tent!
          const tentW = 188;
          const tx = sx + 16;
          for (let st = 0; st < tentW; st += 16) {
            ctx.fillStyle = (st / 16) % 2 === 0 ? '#1c85e8' : '#f5f7fa';
            ctx.beginPath();
            ctx.moveTo(tx + tentW / 2, 74);
            ctx.lineTo(tx + st, 126);
            ctx.lineTo(tx + Math.min(tentW, st + 16), 126);
            ctx.closePath();
            ctx.fill();
          }
          // Golden Oktoberfest crown finial atop tent peak
          ctx.fillStyle = '#ffd100';
          ctx.fillRect(tx + tentW / 2 - 2, 58, 4, 18);
          ctx.beginPath();
          ctx.arc(tx + tentW / 2, 58, 6, 0, Math.PI * 2);
          ctx.fill();

          // Warm illuminated open beer-tent interior & oak barrel archway
          ctx.fillStyle = '#241517';
          ctx.fillRect(tx + 4, 126, tentW - 8, 72);
          const tentGlow = ctx.createLinearGradient(0, 126, 0, 194);
          tentGlow.addColorStop(0, '#ffe899');
          tentGlow.addColorStop(0.65, '#d9822b');
          tentGlow.addColorStop(1, '#4a2414');
          ctx.fillStyle = tentGlow;
          ctx.fillRect(tx + 12, 134, tentW - 24, 60);
          // Silhouetted festival benches & hoisted beer steins inside!
          ctx.fillStyle = 'rgba(28, 16, 16, 0.72)';
          ctx.fillRect(tx + 12, 174, tentW - 24, 20);
          ctx.fillRect(tx + 38, 158, 12, 16);
          ctx.fillRect(tx + 78, 155, 14, 19);
          ctx.fillRect(tx + 130, 158, 12, 16);

          // Glowing OKTOBERFEST marquee across tent entrance
          ctx.fillStyle = '#0d2240';
          ctx.fillRect(sx + 34, 114, 152, 20);
          ctx.strokeStyle = '#ffe066';
          ctx.lineWidth = 2;
          ctx.strokeRect(sx + 36, 116, 148, 16);
          ctx.fillStyle = '#ffe066';
          ctx.font = 'bold 11.5px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('OKTOBERFEST', sx + 110, 128);

          // Overhead warm festival lantern garland
          ctx.strokeStyle = '#33415c';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(sx, 96);
          ctx.quadraticCurveTo(sx + modW / 2, 112, sx + modW, 96);
          ctx.stroke();
          for (let b = 0; b < 6; b++) {
            const bx = sx + 18 + b * 36;
            const by = 99 + Math.sin((b / 5) * Math.PI) * 10;
            ctx.fillStyle = b % 2 === 0 ? '#ffe066' : '#4cc9f0';
            ctx.fillRect(bx - 2, by - 2, 4, 4);
          }

          lights.push({
            x: wx + 110,
            y: 148,
            radius: 145,
            color: '#ffd166',
            intensity: 0.36,
            reflectInPuddles: true,
          });
        } else if (variant === 2) {
          // VARIANT 2: MUNICH NEO-GOTHIC RATHAUS CLOCK TOWER ("GLOCKENSPIEL")!
          // Warm weathered limestone gothic facade
          ctx.fillStyle = '#857766';
          ctx.fillRect(sx + 10, 62, modW - 20, 136);
          ctx.fillStyle = '#6b5e50';
          ctx.fillRect(sx + 10, 62, 24, 136);
          ctx.fillRect(sx + modW - 34, 62, 24, 136);

          // Tall central Neo-Gothic copper turret rising into the alpine twilight!
          ctx.fillStyle = '#2d7a6e';
          ctx.beginPath();
          ctx.moveTo(sx + 76, 62);
          ctx.lineTo(sx + 110, 14);
          ctx.lineTo(sx + 144, 62);
          ctx.closePath();
          ctx.fill();
          // Illuminated gold Glockenspiel astronomical clock face
          ctx.fillStyle = '#182030';
          ctx.beginPath();
          ctx.arc(sx + 110, 82, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffd100';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = '#fff0a8';
          ctx.fillRect(sx + 109, 71, 2, 12);
          ctx.fillRect(sx + 110, 81, 9, 2);

          // Pointed Gothic limestone ground arches with warm interior glow
          for (let a = 0; a < 3; a++) {
            const ax = sx + 28 + a * 58;
            ctx.fillStyle = '#ffe08a';
            ctx.beginPath();
            ctx.arc(ax + 24, 148, 20, Math.PI, 0);
            ctx.lineTo(ax + 44, 196);
            ctx.lineTo(ax + 4, 196);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = 'rgba(26, 20, 28, 0.55)';
            ctx.fillRect(ax + 4, 176, 40, 20);
          }

          ctx.fillStyle = '#1c1824';
          ctx.fillRect(sx + 46, 106, 128, 17);
          ctx.fillStyle = '#ffe066';
          ctx.font = 'bold 10.5px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('GLOCKENSPIEL', sx + 110, 118);

          lights.push({
            x: wx + 110,
            y: 96,
            radius: 132,
            color: '#ffd166',
            intensity: 0.3,
            reflectInPuddles: true,
          });
        } else {
          // VARIANT 3: ALPINE SPRUCE GROVE & CARVED TIMBER PRETZEL/BRATWURST CHALET!
          for (let t = 0; t < 4; t++) {
            const fx = sx + 22 + t * 56;
            ctx.fillStyle = t % 2 === 0 ? '#0f2622' : '#16362e';
            ctx.fillRect(fx - 4, 92, 8, 106);
            for (let tier = 0; tier < 4; tier++) {
              const ty = 48 + tier * 20;
              const tw = 14 + tier * 8;
              ctx.beginPath();
              ctx.moveTo(fx, ty);
              ctx.lineTo(fx - tw, ty + 26);
              ctx.lineTo(fx + tw, ty + 26);
              ctx.closePath();
              ctx.fill();
            }
          }

          // Carved Alpine Timber Pretzel & Bratwurst Chalet Kiosk
          ctx.fillStyle = '#5c341d';
          ctx.fillRect(sx + 24, 116, 172, 82);
          ctx.fillStyle = '#784628';
          for (let py = 120; py < 194; py += 8) ctx.fillRect(sx + 28, py, 164, 5);
          // Pitched wooden chalet roof with snow/trim
          ctx.fillStyle = '#3b2113';
          ctx.beginPath();
          ctx.moveTo(sx + 14, 118);
          ctx.lineTo(sx + 110, 86);
          ctx.lineTo(sx + 206, 118);
          ctx.closePath();
          ctx.fill();
          // Glowing warm Bratwurst & Pretzel order counter + rising grill smoke
          ctx.fillStyle = '#fff0b3';
          ctx.fillRect(sx + 48, 138, 124, 34);
          ctx.fillStyle = '#3d2214';
          ctx.fillRect(sx + 44, 170, 132, 8);
          ctx.fillStyle = 'rgba(245, 240, 230, 0.24)';
          const smY = 92 - ((tick * 0.55 + idx * 11) % 24);
          ctx.fillRect(sx + 146, Math.round(smY), 10, 16);

          ctx.fillStyle = '#1b1216';
          ctx.fillRect(sx + 38, 112, 144, 18);
          ctx.strokeStyle = '#ff9f1c';
          ctx.lineWidth = 1.6;
          ctx.strokeRect(sx + 40, 114, 140, 14);
          ctx.fillStyle = '#ffe066';
          ctx.font = 'bold 10.5px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('BREZEL & WURST', sx + 110, 125);

          lights.push({
            x: wx + 110,
            y: 148,
            radius: 124,
            color: '#ff9f1c',
            intensity: 0.3,
            reflectInPuddles: true,
          });
        }
      } else if (wx < 2420) {
        // ZONE 2: AUTOBAHN A9 OVERPASS — LIVE STREAKING GERMAN SPORTS CARS & ∞ NO LIMIT GANTRIES!
        // Concrete highway retaining barrier wall
        ctx.fillStyle = '#333b4a';
        ctx.fillRect(sx, 148, modW, 50);
        ctx.fillStyle = '#536075';
        ctx.fillRect(sx, 146, modW, 4);
        // Steel overhead Autobahn blue gantry sign every other block
        if (idx % 2 === 0) {
          ctx.fillStyle = '#252d3b';
          ctx.fillRect(sx + 14, 66, 8, 132);
          ctx.fillRect(sx + modW - 22, 66, 8, 132);
          ctx.fillRect(sx + 14, 66, modW - 28, 8);
          // Classic German Royal-Blue Autobahn Sign!
          ctx.fillStyle = '#124e9c';
          ctx.fillRect(sx + 34, 72, 152, 42);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.strokeRect(sx + 37, 75, 146, 36);
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('AUTOBAHN A9', sx + 110, 91);
          ctx.fillStyle = '#ffe066';
          ctx.font = 'bold 9.5px monospace';
          ctx.fillText('MUNCHEN -> BERLIN ∞', sx + 110, 105);
        }

        // Live blazing German sports cars streaking across the overpass!
        const carPos = ((tick * 6.4 + idx * 140) % 420) - 90;
        const cx = sx + Math.round(carPos);
        if (cx > sx - 40 && cx < sx + modW + 20) {
          ctx.fillStyle = idx % 2 === 0 ? '#e63946' : '#dce8f5';
          ctx.fillRect(cx, 134, 46, 12);
          ctx.fillRect(cx + 10, 126, 24, 9);
          // Glowing headlight cone + red taillight trail!
          ctx.fillStyle = 'rgba(255, 240, 160, 0.55)';
          ctx.fillRect(cx + 46, 136, 32, 6);
          ctx.fillStyle = 'rgba(255, 50, 75, 0.72)';
          ctx.fillRect(cx - 24, 138, 24, 4);
        }

        lights.push({
          x: wx + 110,
          y: 102,
          radius: 132,
          color: '#4cc9f0',
          intensity: 0.28,
          reflectInPuddles: true,
        });
      } else if (wx < 3520) {
        // ZONE 3: BERLIN UNDERGROUND NEON TECHNO DISTRICT ("TRESOR / KRAFTWERK")!
        // Brutalist dark concrete Berlin industrial club facade
        ctx.fillStyle = '#1b1f2b';
        ctx.fillRect(sx + 4, 54, modW - 8, 144);
        ctx.fillStyle = '#2a3042';
        ctx.fillRect(sx + 4, 54, modW - 8, 10);
        ctx.fillRect(sx + 4, 120, modW - 8, 6);

        // Live pulsing Neon Magenta & Acid-Cyan Techno Equalizer Bars synced to tick!
        const eqCols = ['#ff2e93', '#4cc9f0', '#b5179e', '#56e39f'];
        for (let bar = 0; bar < 10; bar++) {
          const h = Math.round(14 + Math.abs(Math.sin(tick * 0.16 + bar * 0.9 + idx)) * 38);
          ctx.fillStyle = eqCols[(bar + idx) % eqCols.length];
          ctx.fillRect(sx + 18 + bar * 18, 118 - h, 12, h);
        }

        // Steel club entrance doors & glowing Berlin neon club marquee
        const clubNames = ['TRESOR CLUB', 'KRAFTWERK', 'BERLIN BASS', 'TECHNO BUNKER'];
        const neonCol = idx % 2 === 0 ? '#ff2e93' : '#4cc9f0';
        ctx.fillStyle = '#0e111a';
        ctx.fillRect(sx + 36, 132, 148, 22);
        ctx.strokeStyle = neonCol;
        ctx.lineWidth = 2;
        ctx.strokeRect(sx + 38, 134, 144, 18);
        ctx.fillStyle = neonCol;
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(clubNames[idx % clubNames.length], sx + 110, 147);

        // Club steel doors & velvet rope posts
        ctx.fillStyle = '#111521';
        ctx.fillRect(sx + 76, 158, 68, 40);
        ctx.fillStyle = neonCol;
        ctx.fillRect(sx + 76, 158, 68, 2);

        lights.push({
          x: wx + 110,
          y: 120,
          radius: 155,
          color: neonCol,
          intensity: 0.36,
          reflectInPuddles: true,
        });
      } else {
        // ZONE 4: MECHA-KLAUS'S IRON BREWERY FOUNDRY (BOSS ARENA!)
        ctx.fillStyle = '#1b1822';
        ctx.fillRect(sx, 50, modW, 148);
        // Overhead heavy industrial steel girder
        ctx.fillStyle = '#2d3445';
        ctx.fillRect(sx, 48, modW, 12);
        ctx.fillStyle = '#ff9f1c';
        ctx.fillRect(sx, 58, modW, 3);

        // Towering Riveted Copper Fermentation Vats & Glowing Furnace Grates!
        for (let v = 0; v < 2; v++) {
          const vx = sx + 18 + v * 102;
          const copGrad = ctx.createLinearGradient(vx, 0, vx + 82, 0);
          copGrad.addColorStop(0, '#592c17');
          copGrad.addColorStop(0.45, '#c96f32');
          copGrad.addColorStop(0.8, '#87431f');
          copGrad.addColorStop(1, '#3d1c0e');
          ctx.fillStyle = copGrad;
          ctx.fillRect(vx, 74, 82, 124);
          // Copper dome cap & pressure gauge
          ctx.beginPath();
          ctx.arc(vx + 41, 76, 41, Math.PI, 0);
          ctx.fill();
          ctx.fillStyle = '#ffe066';
          ctx.beginPath();
          ctx.arc(vx + 41, 118, 9, 0, Math.PI * 2);
          ctx.fill();
          // Glowing orange foundry furnace grate at base
          ctx.fillStyle = '#ff595e';
          ctx.fillRect(vx + 16, 166, 50, 22);
          ctx.fillStyle = '#ffe066';
          ctx.fillRect(vx + 22, 172, 38, 10);
        }

        if (idx === 17) {
          ctx.fillStyle = '#120f1c';
          ctx.fillRect(sx + 10, 56, 200, 58);
          ctx.strokeStyle = '#ff9f1c';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(sx + 13, 59, 194, 52);
          ctx.fillStyle = '#ffe066';
          ctx.font = 'bold 16px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('MECHA-KLAUS', sx + 110, 83);
          ctx.fillStyle = '#ff595e';
          ctx.font = 'bold 10px monospace';
          ctx.fillText('IRON BREWERY FOUNDRY', sx + 110, 101);

          lights.push({
            x: wx + 110,
            y: 86,
            radius: 185,
            color: '#ff9f1c',
            intensity: 0.4,
            reflectInPuddles: true,
          });
        }
      }
    }
  }

  private drawPlazaAndPuddles(
    ctx: CanvasRenderingContext2D,
    cameraX: number,
    tick: number,
    lights: LightSource[]
  ): void {
    // Bavarian Carved Granite Curb
    ctx.fillStyle = '#473e52';
    ctx.fillRect(0, 192, SCREEN_W, 15);
    ctx.fillStyle = '#85778f';
    ctx.fillRect(0, 192, SCREEN_W, 2);
    ctx.fillStyle = '#1c1724';
    ctx.fillRect(0, 205, SCREEN_W, 3);
    const curbOff = Math.floor(cameraX) % 48;
    for (let cx = -curbOff; cx < SCREEN_W; cx += 48) {
      ctx.fillRect(cx, 192, 2, 15);
    }

    // Playable Bavarian Flagstone Plaza (pre-baked tile!)
    if (this.plazaTile) {
      const tileOff = Math.floor(cameraX) % 256;
      for (let tx = -tileOff; tx < SCREEN_W; tx += 256) {
        ctx.drawImage(this.plazaTile, tx, LANE_MIN_Y);
      }
    } else {
      ctx.fillStyle = '#261f2e';
      ctx.fillRect(0, LANE_MIN_Y, SCREEN_W, SCREEN_H - LANE_MIN_Y);
    }

    // Subtle Autobahn dashed white center strip in Zone 2 or tram lines in Munich/Berlin!
    const dashOff = Math.floor(cameraX) % 90;
    const midY = Math.round((LANE_MIN_Y + LANE_MAX_Y) / 2);
    if (cameraX >= 1100 && cameraX < 2300) {
      ctx.fillStyle = 'rgba(245, 248, 255, 0.36)';
      for (let dx = -dashOff; dx < SCREEN_W; dx += 90) {
        ctx.fillRect(dx, midY - 1, 46, 3);
      }
    } else {
      ctx.fillStyle = 'rgba(255, 210, 140, 0.14)';
      ctx.fillRect(0, midY - 11, SCREEN_W, 2);
      ctx.fillRect(0, midY + 11, SCREEN_W, 2);
    }

    // Reflective Festival & Berlin Puddles
    for (const p of this.puddles) {
      const sx = Math.round(p.wx - cameraX);
      if (sx + p.rx < -16 || sx - p.rx > SCREEN_W + 16) continue;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(sx, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = 'rgba(22, 16, 34, 0.7)';
      ctx.fillRect(sx - p.rx - 4, p.y - p.ry - 4, p.rx * 2 + 8, p.ry * 2 + 8);
      ctx.fillStyle = 'rgba(255, 190, 95, 0.16)';
      ctx.fillRect(sx - p.rx, p.y - 2, p.rx * 2, 4);
      ctx.globalCompositeOperation = 'lighter';
      for (const light of lights) {
        if (light.screenSpace || !light.reflectInPuddles) continue;
        const lx = light.x - cameraX;
        if (Math.abs(lx - sx) > light.radius + p.rx) continue;
        for (let st = 0; st < 5; st++) {
          const sy = p.y - p.ry + (st / 5) * (p.ry * 2);
          const ripple = Math.sin(sy * 0.7 + tick * 0.22 + st) * 3;
          ctx.globalAlpha = light.intensity * 0.45;
          ctx.fillStyle = light.color;
          ctx.fillRect(Math.round(lx - 20 + ripple), Math.round(sy), 40 - st * 3, 2);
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
          const ripple = Math.sin(sy * 0.7 + tick * 0.24 + s) * 2.5;
          ctx.globalAlpha = 0.24 * (1 - s / 5);
          ctx.fillStyle = s < 2 ? a.color : a.accent;
          ctx.fillRect(Math.round(ax - a.width / 2 + ripple), sy, a.width, 3);
        }
      }
      ctx.restore();
    }
  }

  /**
   * Layer 4 & 5: Additive 2D Warm Festival / Berlin Neon Lights & Rising Bavarian Lantern Embers!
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

    // Rising warm Oktoberfest festival sparks & drifting Berlin neon motes!
    ctx.save();
    for (const em of this.embers) {
      em.x += em.vx + Math.sin(tick * 0.05 + em.phase) * 0.4;
      em.y += em.vy;
      if (em.x < -8) em.x = SCREEN_W + 6;
      if (em.y < 44) {
        em.y = SCREEN_H + 4;
        em.x = Math.random() * SCREEN_W;
      }
      ctx.globalAlpha = 0.68;
      ctx.fillStyle = em.color;
      ctx.fillRect(Math.round(em.x), Math.round(em.y), em.size, em.size);
    }
    ctx.restore();

    // Foreground passing iron beer-hall lantern post silhouettes (1.30x)
    const fgSpan = 435;
    const fgOff = Math.floor(cameraX * 1.3) % fgSpan;
    ctx.save();
    for (let fx = -fgOff; fx < SCREEN_W + fgSpan; fx += fgSpan) {
      ctx.fillStyle = 'rgba(18, 12, 24, 0.72)';
      ctx.fillRect(fx, 0, 11, SCREEN_H);
      ctx.fillStyle = 'rgba(255, 198, 92, 0.25)';
      ctx.fillRect(fx + 9, 0, 2, SCREEN_H);
    }
    ctx.restore();
  }
}
