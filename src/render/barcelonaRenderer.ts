import { LANE_MAX_Y, LANE_MIN_Y, SCREEN_H, SCREEN_W } from '../engine/constants';
import { LightSource } from '../engine/types';

interface RosePetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  size: number;
  color: string;
}

interface SunPuddle {
  wx: number;
  y: number;
  rx: number;
  ry: number;
}

/**
 * Stage 5: Barcelona, Spain — "The Final Tapas" (5-Layer Mediterranean Sunrise & Gaudí Hi-Bit Renderer)
 * The grand finale of the Bad Scandi's World Tour — completely distinct sunlit Catalan palette & architecture:
 *  - Layer 1 (0.15x): Blazing golden-rose Mediterranean sunrise sky, glowing rising sun over azure sea,
 *    soaring La Sagrada Família cathedral spires & distant Montjuïc hillside silhouette!
 *  - Layer 2 (1.00x): 4 Distinct Barcelona Real-World Zones:
 *      Zone 1: Las Ramblas & Gothic Quarter (Casa Batlló colorful mosaic facade, Open Palm Promenade &
 *              La Boqueria stained-glass archway, Barri Gòtic limestone cloister + Catalan Senyera flags,
 *              Barceloneta beachfront turquoise surf & Sangria terrace!)
 *      Zone 2: Park Güell Gaudí Ceramic Mosaic Terrace (serpentine colorful trencadís benches & gingerbread towers!)
 *      Zone 3: Sagrada Família Sunlit Colonnade (soaring sculpted sandstone pillars & radiant stained-glass rose windows!)
 *      Zone 4: El Jefe Supremo's Sky-Penthouse Rooftop (gold-and-glass penthouse overlooking Barcelona — FINAL BOSS ARENA!)
 *  - Layer 3 (1.00x): Pre-baked Barcelona Panot flower-tile & Las Ramblas wave mosaic pavement + sunlit puddles
 *  - Layer 4 (1.30x): Passing Mediterranean palm fronds & ornate Catalan Modernisme streetlamp silhouettes
 *  - Layer 5: Drifting Mediterranean rose petals, golden sunrise motes & warm rainbow stained-glass 2D lights!
 */
export class BarcelonaRenderer {
  private petals: RosePetal[] = [];
  private puddles: SunPuddle[] = [];
  private mosaicTile: HTMLCanvasElement | null = null;

  constructor() {
    const petalCols = ['#ff595e', '#ffd166', '#ff8fab', '#fff3b0', '#4cc9f0'];
    for (let i = 0; i < 90; i++) {
      this.petals.push({
        x: Math.random() * SCREEN_W,
        y: Math.random() * SCREEN_H,
        vx: -(0.9 + Math.random() * 1.6),
        vy: 0.35 + Math.random() * 0.65,
        rot: Math.random() * Math.PI * 2,
        size: i % 3 === 0 ? 4 : 3,
        color: petalCols[i % petalCols.length],
      });
    }

    for (let wx = 190; wx < 4420; wx += 260) {
      const jitter = ((wx * 29) % 56) - 28;
      const py = LANE_MIN_Y + 30 + ((wx * 19) % (LANE_MAX_Y - LANE_MIN_Y - 52));
      this.puddles.push({
        wx: wx + jitter,
        y: py,
        rx: 34 + ((wx * 13) % 28),
        ry: 10 + ((wx * 5) % 6),
      });
    }

    this.bakeTextures();
  }

  private bakeTextures(): void {
    if (typeof document === 'undefined') return;

    // Pre-baked Iconic Barcelona Las Ramblas Wave & Panot Flower-Tile Mosaic Pavement (256x160)!
    const tile = document.createElement('canvas');
    tile.width = 256;
    tile.height = 160;
    const tctx = tile.getContext('2d');
    if (tctx) {
      const grad = tctx.createLinearGradient(0, 0, 0, 160);
      grad.addColorStop(0, '#594745');
      grad.addColorStop(0.5, '#423438');
      grad.addColorStop(1, '#2b2029');
      tctx.fillStyle = grad;
      tctx.fillRect(0, 0, 256, 160);

      // Iconic Las Ramblas undulating sandstone & terracotta wave mosaic bands!
      for (let row = 0; row < 20; row++) {
        const y = row * 8;
        for (let col = 0; col < 32; col++) {
          const x = col * 8;
          const wave = Math.sin(col * 0.45 + row * 0.55);
          if (wave > 0.35) {
            tctx.fillStyle = '#735c56'; // warm sunlit Catalan limestone
          } else if (wave < -0.35) {
            tctx.fillStyle = '#30252d'; // deep basalt contrast wave
          } else {
            tctx.fillStyle = '#544144'; // terracotta sandstone
          }
          tctx.fillRect(x + 1, y + 1, 6, 6);
          // Subtle Barcelona Panot flower center dot every 4th tile
          if (row % 2 === 0 && col % 2 === 0) {
            tctx.fillStyle = 'rgba(255, 224, 150, 0.14)';
            tctx.fillRect(x + 3, y + 3, 2, 2);
          }
        }
      }
      this.mosaicTile = tile;
    }
  }

  public drawBackground(
    ctx: CanvasRenderingContext2D,
    cameraX: number,
    tick: number,
    lights: LightSource[]
  ): void {
    // === LAYER 1: BLAZING MEDITERRANEAN GOLDEN-ROSE SUNRISE SKY (0.15x) ===
    const sky = ctx.createLinearGradient(0, 0, 0, 198);
    sky.addColorStop(0, '#1e194a');
    sky.addColorStop(0.32, '#692d6b');
    sky.addColorStop(0.68, '#d95b59');
    sky.addColorStop(1, '#ffd166');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, SCREEN_W, 206);

    // Radiant Rising Mediterranean Sun Disc & Golden Rays!
    const farShift = Math.floor(cameraX * 0.14);
    const sunX = 340 - (farShift % 820);
    ctx.save();
    const sunGrad = ctx.createLinearGradient(0, 42, 0, 156);
    sunGrad.addColorStop(0, '#fffbe0');
    sunGrad.addColorStop(0.55, '#ffd166');
    sunGrad.addColorStop(1, '#ff7b54');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(sunX, 114, 48, 0, Math.PI * 2);
    ctx.fill();
    // Soft drifting Mediterranean rose-gold sunrise clouds
    ctx.fillStyle = 'rgba(255, 226, 170, 0.28)';
    for (let c = 0; c < 6; c++) {
      const cx =
        (((c * 144 - cameraX * 0.04 - tick * 0.16) % (SCREEN_W + 220)) + SCREEN_W + 220) %
          (SCREEN_W + 220) -
        110;
      ctx.fillRect(Math.round(cx), 26 + (c % 3) * 18, 126, 7);
    }
    ctx.restore();

    // Iconic Soaring La Sagrada Família Cathedral Spires silhouetted against the sunrise!
    const sagX = 290 - (farShift % 680);
    ctx.fillStyle = '#331c3d';
    // Cathedral nave base
    ctx.fillRect(sagX - 52, 118, 104, 72);
    // 4 sculpted Nativity Facade bell towers + tall central Jesus Christ spire!
    const spires = [
      { ox: -42, w: 12, top: 44 },
      { ox: -24, w: 13, top: 34 },
      { ox: -6, w: 18, top: 20 },
      { ox: 18, w: 13, top: 36 },
      { ox: 36, w: 12, top: 48 },
    ];
    for (const sp of spires) {
      ctx.beginPath();
      ctx.moveTo(sagX + sp.ox, 122);
      ctx.lineTo(sagX + sp.ox + sp.w / 2, sp.top);
      ctx.lineTo(sagX + sp.ox + sp.w, 122);
      ctx.closePath();
      ctx.fill();
      // Golden sunlit cross / pinnacle star atop each Sagrada tower!
      ctx.fillStyle = '#ffe588';
      ctx.fillRect(sagX + sp.ox + Math.floor(sp.w / 2) - 1, sp.top - 4, 3, 4);
      ctx.fillStyle = '#331c3d';
    }

    // Distant Mediterranean Skyline & Montjuïc Hill (0.32x)
    const midShift = Math.floor(cameraX * 0.32);
    for (let i = -1; i < 18; i++) {
      const bx = i * 46 - (midShift % 46);
      const h = 28 + ((i * 27) & 29);
      ctx.fillStyle = i % 2 === 0 ? '#422347' : '#52294d';
      ctx.fillRect(bx, 188 - h, 40, h);
      for (let wy = 188 - h + 6; wy < 176; wy += 9) {
        if (((i + wy) & 3) === 0) {
          ctx.fillStyle = 'rgba(255, 232, 150, 0.48)';
          ctx.fillRect(bx + 7, wy, 5, 5);
          ctx.fillRect(bx + 24, wy, 5, 5);
        }
      }
    }

    // Warm golden sunrise atmospheric haze
    const haze = ctx.createLinearGradient(0, 134, 0, 198);
    haze.addColorStop(0, 'rgba(255, 209, 102, 0)');
    haze.addColorStop(1, 'rgba(255, 185, 102, 0.28)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 134, SCREEN_W, 64);

    // === LAYER 2: 4 DISTINCT BARCELONA ZONES (1.00x) ===
    this.drawBarcelonaZones(ctx, cameraX, tick, lights);

    // === LAYER 3: LAS RAMBLAS MOSAIC PAVEMENT & SUNLIT PUDDLES ===
    this.drawMosaicRoadAndPuddles(ctx, cameraX, tick, lights);
  }

  private drawBarcelonaZones(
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
        // ZONE 1: LAS RAMBLAS & GOTHIC QUARTER (4 distinct sunlit Catalan landmarks!)
        const variant = idx % 4;

        if (variant === 0) {
          // VARIANT 0: GAUDÍ "CASA BATLLÓ" MODERNISME COLORFUL MOSAIC FACADE ("CASA TAPAS")!
          // Undulating dragon-scale ceramic roof crest
          ctx.fillStyle = '#1e7a8c';
          ctx.beginPath();
          ctx.moveTo(sx + 2, 70);
          ctx.quadraticCurveTo(sx + 56, 44, sx + 110, 62);
          ctx.quadraticCurveTo(sx + 164, 44, sx + modW - 2, 70);
          ctx.lineTo(sx + modW - 2, 82);
          ctx.lineTo(sx + 2, 82);
          ctx.closePath();
          ctx.fill();

          // Shimmering Trencadís Ceramic Mosaic Facade (pastel turquoise, cream, coral & saffron!)
          ctx.fillStyle = '#e8dec8';
          ctx.fillRect(sx + 4, 72, modW - 8, 126);
          const tileCols = ['#2ec4b6', '#ffbf69', '#ff6b6b', '#4cc9f0', '#f7b801'];
          for (let r = 0; r < 6; r++) {
            for (let c = 0; c < 18; c++) {
              if ((r + c * 3) % 3 === 0) {
                ctx.fillStyle = tileCols[(r + c) % tileCols.length];
                ctx.fillRect(sx + 10 + c * 11, 76 + r * 9, 8, 6);
              }
            }
          }

          // Sculpted Gaudí organic oval balconies
          for (let b = 0; b < 3; b++) {
            const bx = sx + 22 + b * 64;
            ctx.fillStyle = '#382a3b';
            ctx.fillRect(bx + 6, 86, 36, 28);
            ctx.fillStyle = '#ffe599';
            ctx.fillRect(bx + 10, 90, 28, 22);
            ctx.fillStyle = '#f5ede0';
            ctx.fillRect(bx, 110, 48, 8);
          }

          // Glowing Catalan Tapas Bar Archway below
          ctx.fillStyle = '#241824';
          ctx.fillRect(sx + 18, 136, modW - 36, 62);
          const tapasGrad = ctx.createLinearGradient(0, 138, 0, 194);
          tapasGrad.addColorStop(0, '#fff2b2');
          tapasGrad.addColorStop(0.6, '#e08b36');
          tapasGrad.addColorStop(1, '#52251f');
          ctx.fillStyle = tapasGrad;
          ctx.fillRect(sx + 24, 142, modW - 48, 52);
          ctx.fillStyle = 'rgba(34, 16, 20, 0.58)';
          ctx.fillRect(sx + 24, 174, modW - 48, 20);

          // Glowing CASA TAPAS Modernisme marquee
          ctx.fillStyle = '#1b1629';
          ctx.fillRect(sx + 44, 122, 132, 18);
          ctx.strokeStyle = '#ffbf69';
          ctx.lineWidth = 1.8;
          ctx.strokeRect(sx + 46, 124, 128, 14);
          ctx.fillStyle = '#ffe588';
          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('CASA TAPAS', sx + 110, 135);

          lights.push({
            x: wx + 110,
            y: 146,
            radius: 138,
            color: '#ffd166',
            intensity: 0.34,
            reflectInPuddles: true,
          });
        } else if (variant === 1) {
          // VARIANT 1: OPEN LAS RAMBLAS PALM PROMENADE & ICONIC "LA BOQUERIA" STAINED-GLASS ARCH!
          // Open sunrise view showing La Sagrada Família spires behind swaying palm trees!
          const sway = Math.sin(tick * 0.045 + idx) * 4;
          for (let p = 0; p < 2; p++) {
            const px = p === 0 ? sx + 26 : sx + modW - 26;
            // Curved Mediterranean palm trunk
            ctx.fillStyle = '#5c3c28';
            ctx.fillRect(px - 4, 86, 8, 112);
            // Lush swaying green palm fronds!
            ctx.fillStyle = '#1f6f54';
            for (let fr = -2; fr <= 2; fr++) {
              ctx.beginPath();
              ctx.moveTo(px, 88);
              ctx.quadraticCurveTo(
                px + fr * 18 + sway,
                68 + Math.abs(fr) * 4,
                px + fr * 30 + sway,
                92 + Math.abs(fr) * 6
              );
              ctx.lineTo(px + fr * 22 + sway, 98 + Math.abs(fr) * 5);
              ctx.closePath();
              ctx.fill();
            }
          }

          // Iconic Ornate Ironwork & Stained-Glass "LA BOQUERIA" Market Archway!
          ctx.fillStyle = '#1d2b3a';
          ctx.fillRect(sx + 38, 116, 10, 82);
          ctx.fillRect(sx + modW - 48, 116, 10, 82);
          // Rainbow Catalan stained-glass arch crown
          const glassCols = ['#ff595e', '#ffd166', '#2ec4b6', '#4cc9f0', '#ff9f1c'];
          for (let g = 0; g < 5; g++) {
            ctx.fillStyle = glassCols[g];
            ctx.fillRect(sx + 46 + g * 26, 98, 24, 18);
          }
          ctx.strokeStyle = '#1d2b3a';
          ctx.lineWidth = 3;
          ctx.strokeRect(sx + 44, 96, modW - 88, 22);
          // Glowing LA BOQUERIA market sign
          ctx.fillStyle = '#131d2b';
          ctx.fillRect(sx + 48, 114, modW - 96, 18);
          ctx.fillStyle = '#ffe588';
          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('LA BOQUERIA', sx + 110, 127);

          // Colorful open fruit & flower market stalls underneath!
          ctx.fillStyle = '#d62828';
          ctx.fillRect(sx + 54, 162, 52, 34);
          ctx.fillStyle = '#f7b801';
          ctx.fillRect(sx + 114, 162, 52, 34);
          ctx.fillStyle = '#fff3b0';
          ctx.fillRect(sx + 54, 152, 112, 10);

          lights.push({
            x: wx + 110,
            y: 112,
            radius: 145,
            color: '#ffbf69',
            intensity: 0.34,
            reflectInPuddles: true,
          });
        } else if (variant === 2) {
          // VARIANT 2: BARRI GÒTIC HONEY-LIMESTONE CLOISTER & CATALAN SENYERA BANNERS!
          ctx.fillStyle = '#c49d72';
          ctx.fillRect(sx + 6, 62, modW - 12, 136);
          ctx.fillStyle = '#a37e56';
          ctx.fillRect(sx + 6, 62, modW - 12, 8);
          ctx.fillRect(sx + 6, 124, modW - 12, 6);

          // Fluttering Yellow-and-Red Striped Catalan Senyera Flags!
          const flagSway = Math.round(Math.sin(tick * 0.1 + idx) * 2);
          for (let fl = 0; fl < 2; fl++) {
            const fx = sx + 22 + fl * 150;
            for (let stripe = 0; stripe < 5; stripe++) {
              ctx.fillStyle = stripe % 2 === 0 ? '#ffd100' : '#d62828';
              ctx.fillRect(fx, 76 + stripe * 4 + flagSway, 24, 4);
            }
          }

          // Warm Honey-Stone Gothic Arches with Flamenco Courtyard Glow
          for (let a = 0; a < 3; a++) {
            const ax = sx + 24 + a * 60;
            ctx.fillStyle = '#ffe599';
            ctx.beginPath();
            ctx.arc(ax + 24, 150, 20, Math.PI, 0);
            ctx.lineTo(ax + 44, 196);
            ctx.lineTo(ax + 4, 196);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = 'rgba(42, 18, 22, 0.52)';
            ctx.fillRect(ax + 4, 176, 40, 20);
          }

          ctx.fillStyle = '#241620';
          ctx.fillRect(sx + 50, 104, 120, 18);
          ctx.strokeStyle = '#ff595e';
          ctx.lineWidth = 1.6;
          ctx.strokeRect(sx + 52, 106, 116, 14);
          ctx.fillStyle = '#ffe066';
          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('BARRI GOTIC', sx + 110, 117);

          lights.push({
            x: wx + 110,
            y: 148,
            radius: 130,
            color: '#ff9f1c',
            intensity: 0.3,
            reflectInPuddles: true,
          });
        } else {
          // VARIANT 3: BARCELONETA BEACHFRONT SUN-TERRACE & SANGRIA PERGOLA! (Open Turquoise Sea!)
          const seaGrad = ctx.createLinearGradient(0, 134, 0, 196);
          seaGrad.addColorStop(0, '#1e88a8');
          seaGrad.addColorStop(0.55, '#2ec4b6');
          seaGrad.addColorStop(1, '#f4d3a1'); // Mediterranean golden sand edge!
          ctx.fillStyle = seaGrad;
          ctx.fillRect(sx, 134, modW, 64);

          // Shimmering sunrise sparkles on Mediterranean waves
          for (let w = 0; w < 8; w++) {
            const rx = sx + ((w * 31 + Math.floor(tick * 0.5)) % (modW - 24));
            ctx.fillStyle = 'rgba(255, 245, 190, 0.52)';
            ctx.fillRect(rx, 142 + (w % 4) * 10, 20, 2);
          }

          // Whitewashed Stucco Beach Pergola with Terracotta Tile Roof & Sangria Bar!
          ctx.fillStyle = '#c4492b'; // terracotta clay roof
          ctx.fillRect(sx + 26, 112, 168, 12);
          ctx.fillStyle = '#f5efe6'; // whitewashed pillars
          ctx.fillRect(sx + 34, 124, 10, 74);
          ctx.fillRect(sx + 176, 124, 10, 74);
          ctx.fillStyle = '#ff595e';
          ctx.fillRect(sx + 54, 158, 112, 38);
          ctx.fillStyle = '#fff3b0';
          ctx.fillRect(sx + 58, 162, 104, 12);
          ctx.fillStyle = '#1d1424';
          ctx.font = 'bold 10px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('SANGRIA & TAPAS', sx + 110, 172);

          lights.push({
            x: wx + 110,
            y: 144,
            radius: 132,
            color: '#ffd166',
            intensity: 0.3,
            reflectInPuddles: true,
          });
        }
      } else if (wx < 2420) {
        // ZONE 2: PARK GÜELL GAUDÍ CERAMIC MOSAIC TERRACE!
        // Lush cypress trees rising behind mosaic terrace
        for (let t = 0; t < 3; t++) {
          const tx = sx + 30 + t * 76;
          ctx.fillStyle = '#184e3c';
          ctx.beginPath();
          ctx.ellipse(tx, 104, 16, 48, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Fairy-tale Park Güell Gingerbread Pavilion Tower every other block!
        if (idx % 2 === 0) {
          ctx.fillStyle = '#f2e8d5';
          ctx.fillRect(sx + 74, 78, 72, 118);
          // Blue-and-white checkered Gaudí pinnacle spire!
          ctx.fillStyle = '#1e78c8';
          ctx.beginPath();
          ctx.moveTo(sx + 68, 80);
          ctx.lineTo(sx + 110, 32);
          ctx.lineTo(sx + 152, 80);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffd100';
          ctx.beginPath();
          ctx.arc(sx + 110, 32, 6, 0, Math.PI * 2);
          ctx.fill();
        }

        // Iconic Serpentine Colorful Trencadís Mosaic Bench Wall!
        const benchCols = ['#1e78c8', '#ffd100', '#2ec4b6', '#ff595e', '#f5f0e6'];
        for (let seg = 0; seg < 11; seg++) {
          const segX = sx + seg * 20;
          const waveY = Math.round(Math.sin(seg * 0.7 + idx) * 6);
          ctx.fillStyle = benchCols[(seg + idx) % benchCols.length];
          ctx.fillRect(segX, 152 + waveY, 20, 46 - waveY);
          ctx.fillStyle = '#f5f0e6';
          ctx.fillRect(segX, 148 + waveY, 20, 5);
        }

        ctx.fillStyle = '#142033';
        ctx.fillRect(sx + 48, 126, 124, 18);
        ctx.strokeStyle = '#2ec4b6';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(sx + 50, 128, 120, 14);
        ctx.fillStyle = '#ffe588';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('PARK GUELL', sx + 110, 139);

        lights.push({
          x: wx + 110,
          y: 136,
          radius: 135,
          color: '#2ec4b6',
          intensity: 0.3,
          reflectInPuddles: true,
        });
      } else if (wx < 3520) {
        // ZONE 3: SAGRADA FAMÍLIA SUNLIT COLONNADE — Sculpted Pillars & Rainbow Stained Glass!
        ctx.fillStyle = '#5c413c';
        ctx.fillRect(sx, 54, modW, 144);
        // Massive sculpted sandstone branching pillars
        ctx.fillStyle = '#c9a67d';
        ctx.fillRect(sx + 16, 54, 34, 144);
        ctx.fillRect(sx + modW - 50, 54, 34, 144);
        ctx.fillStyle = '#e8cba5';
        ctx.fillRect(sx + 20, 54, 8, 144);
        ctx.fillRect(sx + modW - 46, 54, 8, 144);

        // Radiant Stained-Glass Rose Window casting rainbow light!
        const rcx = sx + 110;
        const rcy = 114;
        const roseCols = ['#ff595e', '#ffd166', '#2ec4b6', '#4cc9f0', '#b5179e', '#ff9f1c'];
        for (let s = 0; s < 6; s++) {
          ctx.fillStyle = roseCols[(s + idx) % roseCols.length];
          ctx.beginPath();
          ctx.moveTo(rcx, rcy);
          ctx.arc(rcx, rcy, 36, (s / 6) * Math.PI * 2, ((s + 1) / 6) * Math.PI * 2);
          ctx.closePath();
          ctx.fill();
        }
        ctx.strokeStyle = '#382524';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(rcx, rcy, 36, 0, Math.PI * 2);
        ctx.stroke();

        lights.push({
          x: wx + 110,
          y: 118,
          radius: 165,
          color: idx % 2 === 0 ? '#ffd166' : '#4cc9f0',
          intensity: 0.38,
          reflectInPuddles: true,
        });
      } else {
        // ZONE 4: EL JEFE SUPREMO'S SYNDICATE SKY-PENTHOUSE ROOFTOP (FINAL BOSS ARENA!)
        // Panoramic glass-and-gold rooftop balustrade overlooking sunrise Barcelona!
        ctx.fillStyle = 'rgba(255, 214, 102, 0.16)';
        ctx.fillRect(sx, 128, modW, 70);
        // Ornate gold & white marble penthouse columns
        ctx.fillStyle = '#f2ede4';
        ctx.fillRect(sx + 10, 62, 18, 136);
        ctx.fillRect(sx + modW - 28, 62, 18, 136);
        ctx.fillStyle = '#ffd100';
        ctx.fillRect(sx + 8, 60, 22, 8);
        ctx.fillRect(sx + modW - 30, 60, 22, 8);
        // Glass railing with crimson-and-gold Syndicate trim
        ctx.fillStyle = '#ffd100';
        ctx.fillRect(sx, 162, modW, 4);
        ctx.fillStyle = '#d62828';
        ctx.fillRect(sx, 186, modW, 12);

        if (idx === 17) {
          ctx.fillStyle = '#1b1024';
          ctx.fillRect(sx + 10, 52, 200, 62);
          ctx.strokeStyle = '#ffd100';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(sx + 13, 55, 194, 56);
          ctx.fillStyle = '#ffd100';
          ctx.font = 'bold 14px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('EL JEFE SUPREMO', sx + 110, 79);
          ctx.fillStyle = '#ff595e';
          ctx.font = 'bold 10px monospace';
          ctx.fillText('SYNDICATE SKY-PENTHOUSE', sx + 110, 99);

          lights.push({
            x: wx + 110,
            y: 84,
            radius: 195,
            color: '#ffd100',
            intensity: 0.44,
            reflectInPuddles: true,
          });
        }
      }
    }
  }

  private drawMosaicRoadAndPuddles(
    ctx: CanvasRenderingContext2D,
    cameraX: number,
    tick: number,
    lights: LightSource[]
  ): void {
    // Sunlit Catalan Limestone Promenade Curb
    ctx.fillStyle = '#80695e';
    ctx.fillRect(0, 192, SCREEN_W, 15);
    ctx.fillStyle = '#ffdca8';
    ctx.fillRect(0, 192, SCREEN_W, 2);
    ctx.fillStyle = '#362729';
    ctx.fillRect(0, 205, SCREEN_W, 3);
    const curbOff = Math.floor(cameraX) % 44;
    for (let cx = -curbOff; cx < SCREEN_W; cx += 44) {
      ctx.fillRect(cx, 192, 2, 15);
    }

    // Playable Las Ramblas Mosaic Wave Pavement!
    if (this.mosaicTile) {
      const tileOff = Math.floor(cameraX) % 256;
      for (let tx = -tileOff; tx < SCREEN_W; tx += 256) {
        ctx.drawImage(this.mosaicTile, tx, LANE_MIN_Y);
      }
    } else {
      ctx.fillStyle = '#423438';
      ctx.fillRect(0, LANE_MIN_Y, SCREEN_W, SCREEN_H - LANE_MIN_Y);
    }

    // Sunlit Mediterranean Puddles with Golden-Rose & Stained-Glass Reflections
    for (const p of this.puddles) {
      const sx = Math.round(p.wx - cameraX);
      if (sx + p.rx < -16 || sx - p.rx > SCREEN_W + 16) continue;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(sx, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = 'rgba(38, 22, 40, 0.65)';
      ctx.fillRect(sx - p.rx - 4, p.y - p.ry - 4, p.rx * 2 + 8, p.ry * 2 + 8);
      ctx.fillStyle = 'rgba(255, 209, 102, 0.22)';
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

    ctx.fillStyle = '#1b131c';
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
   * Layer 4 & 5: Additive Mediterranean Sunrise Lights, Drifting Rose Petals & Sun-Motes!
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

    // Drifting Mediterranean rose petals & warm golden sun-motes!
    ctx.save();
    for (const pt of this.petals) {
      pt.x += pt.vx;
      pt.y += pt.vy + Math.sin(tick * 0.07 + pt.rot) * 0.4;
      pt.rot += 0.08;
      if (pt.x < -10) {
        pt.x = SCREEN_W + 8;
        pt.y = 48 + Math.random() * (SCREEN_H - 60);
      }
      if (pt.y > SCREEN_H + 8) {
        pt.y = 48;
        pt.x = Math.random() * SCREEN_W;
      }
      ctx.save();
      ctx.translate(Math.round(pt.x), Math.round(pt.y));
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      ctx.fillRect(-pt.size / 2, -1.5, pt.size, 3);
      ctx.restore();
    }
    ctx.restore();

    // Foreground passing ornate Catalan Modernisme streetlamp silhouettes (1.30x)
    const fgSpan = 445;
    const fgOff = Math.floor(cameraX * 1.3) % fgSpan;
    ctx.save();
    for (let fx = -fgOff; fx < SCREEN_W + fgSpan; fx += fgSpan) {
      ctx.fillStyle = 'rgba(26, 16, 28, 0.68)';
      ctx.fillRect(fx, 0, 11, SCREEN_H);
      ctx.fillStyle = 'rgba(255, 224, 120, 0.28)';
      ctx.fillRect(fx + 9, 0, 2, SCREEN_H);
    }
    ctx.restore();
  }
}
