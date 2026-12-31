import { LANE_MAX_Y, LANE_MIN_Y, SCREEN_H, SCREEN_W } from '../engine/constants';
import { LightSource } from '../engine/types';

interface RainDrop {
  x: number;
  y: number;
  speed: number;
  len: number;
}

/**
 * Renders Stage 1: Portland, Oregon — "Rain, Coffee & Chaos"
 * Features multi-layer parallax:
 * - Twilight stormy sky + Mt. Hood & downtown skyline silhouette
 * - St. Johns Bridge gothic green suspension towers
 * - 4 continuous street zones: Burnside Street, Food Cart Pods, Under St. Johns Bridge, Willamette Waterfront
 * - Crisp 2D neon additive lighting, wet asphalt puddle reflections, and slanted PNW rain!
 */
export class PortlandRenderer {
  private rain: RainDrop[] = [];

  constructor() {
    for (let i = 0; i < 95; i++) {
      this.rain.push({
        x: Math.random() * SCREEN_W,
        y: Math.random() * SCREEN_H,
        speed: 4.5 + Math.random() * 3.5,
        len: 7 + Math.random() * 6,
      });
    }
  }

  public drawBackground(
    ctx: CanvasRenderingContext2D,
    cameraX: number,
    tick: number,
    lights: LightSource[]
  ): void {
    // 1. Stormy PNW twilight sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, 145);
    sky.addColorStop(0, '#0a0f1f');
    sky.addColorStop(0.55, '#16213e');
    sky.addColorStop(1, '#263354');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, SCREEN_W, 155);

    // Distant cloud bands
    ctx.fillStyle = 'rgba(130, 165, 210, 0.08)';
    for (let i = 0; i < 5; i++) {
      const cx = ((i * 140 - cameraX * 0.06 - tick * 0.12) % (SCREEN_W + 180) + SCREEN_W + 180) % (SCREEN_W + 180) - 90;
      ctx.fillRect(Math.round(cx), 16 + (i % 3) * 14, 96, 8);
      ctx.fillRect(Math.round(cx) + 18, 12 + (i % 3) * 14, 60, 6);
    }

    // 2. Far parallax: Mt. Hood silhouette & Portland skyline (0.15x)
    const farShift = Math.floor(cameraX * 0.15);
    ctx.fillStyle = '#12192e';
    // Distant Mt Hood peak
    const hoodX = 360 - (farShift % 600);
    ctx.beginPath();
    ctx.moveTo(hoodX - 90, 130);
    ctx.lineTo(hoodX, 54);
    ctx.lineTo(hoodX + 95, 130);
    ctx.closePath();
    ctx.fill();
    // Snow cap
    ctx.fillStyle = 'rgba(190, 220, 255, 0.18)';
    ctx.beginPath();
    ctx.moveTo(hoodX - 24, 75);
    ctx.lineTo(hoodX, 54);
    ctx.lineTo(hoodX + 26, 77);
    ctx.lineTo(hoodX + 8, 72);
    ctx.lineTo(hoodX - 6, 80);
    ctx.closePath();
    ctx.fill();

    // Skyline towers
    ctx.fillStyle = '#0f1629';
    for (let i = -1; i < 16; i++) {
      const bx = i * 44 - (farShift % 44);
      const h = 38 + ((i * 37) & 31);
      ctx.fillRect(bx, 134 - h, 36, h);
      // Warm glowing windows
      ctx.fillStyle = 'rgba(248, 210, 110, 0.28)';
      for (let wy = 134 - h + 6; wy < 126; wy += 9) {
        for (let wx = bx + 5; wx < bx + 30; wx += 8) {
          if (((wx * 13 + wy * 7) & 3) === 0) {
            ctx.fillRect(wx, wy, 3, 4);
          }
        }
      }
      ctx.fillStyle = '#0f1629';
    }

    // 3. Mid parallax: Pine trees + iconic St. Johns Bridge gothic green towers (0.45x)
    const midShift = Math.floor(cameraX * 0.45);
    // Evergreen ridge
    ctx.fillStyle = '#112229';
    for (let i = -1; i < 24; i++) {
      const px = i * 26 - (midShift % 26);
      const th = 22 + ((i * 19) % 16);
      ctx.beginPath();
      ctx.moveTo(px, 142);
      ctx.lineTo(px + 13, 142 - th);
      ctx.lineTo(px + 26, 142);
      ctx.closePath();
      ctx.fill();
    }

    // St. Johns Bridge green gothic arches (appears prominently in mid/late stage)
    const bridgeScreenX = 1120 - midShift;
    if (bridgeScreenX > -280 && bridgeScreenX < SCREEN_W + 280) {
      this.drawStJohnsBridge(ctx, bridgeScreenX);
    }

    // 4. Foreground Zone Architecture (1.0x world scroll)
    this.drawStreetZones(ctx, cameraX, tick, lights);

    // 5. Wet Asphalt Road + Sidewalk + Neon Reflections
    this.drawRoadAndReflections(ctx, cameraX, tick, lights);
  }

  private drawStJohnsBridge(ctx: CanvasRenderingContext2D, baseX: number): void {
    ctx.save();
    // Suspension cables
    ctx.strokeStyle = 'rgba(72, 138, 122, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(baseX - 180, 126);
    ctx.quadraticCurveTo(baseX - 90, 95, baseX, 24);
    ctx.quadraticCurveTo(baseX + 110, 118, baseX + 220, 24);
    ctx.quadraticCurveTo(baseX + 310, 95, baseX + 400, 126);
    ctx.stroke();

    // Two cathedral-green gothic towers
    [baseX, baseX + 220].forEach((tx) => {
      ctx.fillStyle = '#2d6a5e';
      ctx.fillRect(tx - 16, 22, 8, 124);
      ctx.fillRect(tx + 8, 22, 8, 124);
      // Gothic pointed arches
      ctx.fillStyle = '#3a8475';
      ctx.fillRect(tx - 14, 34, 28, 7);
      ctx.fillRect(tx - 14, 72, 28, 7);
      ctx.fillRect(tx - 6, 12, 12, 12);
      // Spire
      ctx.fillRect(tx - 2, 4, 4, 10);
      // Tower beacon light
      ctx.fillStyle = '#ff5468';
      ctx.fillRect(tx - 1, 2, 2, 2);
    });
    ctx.restore();
  }

  private drawStreetZones(
    ctx: CanvasRenderingContext2D,
    cameraX: number,
    tick: number,
    lights: LightSource[]
  ): void {
    const startX = Math.floor(cameraX / 160) * 160 - 160;
    const endX = cameraX + SCREEN_W + 160;

    for (let wx = startX; wx <= endX; wx += 160) {
      const sx = Math.round(wx - cameraX);
      if (wx < 0) continue;

      if (wx < 960) {
        // ZONE 1: Burnside Street brick storefronts & neon signs
        const idx = Math.floor(wx / 160);
        const wallColor = idx % 2 === 0 ? '#2b1e28' : '#23202e';
        ctx.fillStyle = wallColor;
        ctx.fillRect(sx, 54, 156, 98);
        // Roof trim
        ctx.fillStyle = '#18131d';
        ctx.fillRect(sx, 50, 156, 6);
        // Brick bands
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        for (let by = 60; by < 146; by += 10) {
          ctx.fillRect(sx + 2, by, 152, 1);
        }
        // Awning
        ctx.fillStyle = idx % 2 === 0 ? '#782438' : '#1f5361';
        ctx.fillRect(sx + 8, 96, 140, 11);
        // Storefront glowing window
        ctx.fillStyle = '#253954';
        ctx.fillRect(sx + 16, 110, 56, 36);
        ctx.fillStyle = '#f5c242';
        ctx.fillRect(sx + 20, 114, 48, 28);
        ctx.fillStyle = 'rgba(26, 20, 42, 0.55)';
        ctx.fillRect(sx + 20, 126, 48, 16);
        // Door
        ctx.fillStyle = '#171420';
        ctx.fillRect(sx + 92, 110, 28, 42);
        ctx.fillStyle = '#5ce1e6';
        ctx.fillRect(sx + 96, 114, 20, 16);

        // Neon signs
        const signs = ['BURNSIDE', 'CRAFT BREW', 'VINYL BAR', 'ARCADE', 'ESPRESSO', 'DONUTS'];
        const neonColors = ['#ff4d8d', '#f5c242', '#5ce1e6', '#88ff66', '#ff8c42', '#ff66cc'];
        const label = signs[idx % signs.length];
        const col = neonColors[idx % neonColors.length];
        const flicker = Math.sin(tick * 0.14 + idx * 2.1) > -0.88 ? 1 : 0.35;

        ctx.save();
        ctx.fillStyle = '#10121f';
        ctx.fillRect(sx + 24, 64, 108, 22);
        ctx.strokeStyle = col;
        ctx.globalAlpha = flicker;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(sx + 25.5, 65.5, 105, 19);
        ctx.fillStyle = col;
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(label, sx + 78, 79);
        ctx.restore();

        lights.push({
          x: wx + 78,
          y: 78,
          radius: 75,
          color: col,
          intensity: 0.24 * flicker,
        });
      } else if (wx < 1760) {
        // ZONE 2: Portland Food Cart Pods
        const idx = Math.floor((wx - 960) / 160);
        // Back fence & glowing fairy string lights
        ctx.fillStyle = '#1c1824';
        ctx.fillRect(sx, 86, 160, 66);
        // String light cable
        ctx.strokeStyle = '#333b52';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx, 72);
        ctx.quadraticCurveTo(sx + 80, 88, sx + 160, 72);
        ctx.stroke();
        // Warm string bulbs
        for (let b = 0; b < 5; b++) {
          const bx = sx + 16 + b * 32;
          const by = 77 + Math.sin((b / 4) * Math.PI) * 7;
          ctx.fillStyle = b % 2 === 0 ? '#ffe07d' : '#ff9966';
          ctx.fillRect(bx - 1, by - 1, 3, 3);
        }

        // Food Cart Trailer
        const cartColors = ['#d94a64', '#2c8c7c', '#d98a2b', '#5260b8', '#c44b8f'];
        const cartNames = ['VOODOO DONUTS', 'KOMBUCHA POD', 'NORDIC TACOS', 'ROAST & RAGE', 'HOT PØLSER'];
        ctx.fillStyle = cartColors[idx % cartColors.length];
        ctx.fillRect(sx + 18, 92, 122, 54);
        ctx.fillStyle = '#e8eef7';
        ctx.fillRect(sx + 18, 92, 122, 12);
        // Service window
        ctx.fillStyle = '#fff1b8';
        ctx.fillRect(sx + 34, 108, 66, 22);
        // Counter shelf
        ctx.fillStyle = '#202636';
        ctx.fillRect(sx + 30, 130, 74, 4);
        // Wheels
        ctx.fillStyle = '#0d1018';
        ctx.fillRect(sx + 32, 142, 16, 10);
        ctx.fillRect(sx + 108, 142, 16, 10);
        // Cart signage
        ctx.fillStyle = '#141826';
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(cartNames[idx % cartNames.length], sx + 79, 101);

        lights.push({
          x: wx + 68,
          y: 118,
          radius: 72,
          color: '#ffd166',
          intensity: 0.25,
        });
      } else if (wx < 2560) {
        // ZONE 3: Under the St. Johns Bridge (concrete piers & steel girders)
        ctx.fillStyle = '#1a252b';
        ctx.fillRect(sx, 48, 160, 104);
        // Heavy concrete gothic pillar
        ctx.fillStyle = '#2a383f';
        ctx.fillRect(sx + 16, 48, 42, 104);
        ctx.fillStyle = '#1f2b31';
        ctx.fillRect(sx + 24, 62, 26, 90);
        // Steel overhead cross-trusses
        ctx.fillStyle = '#2b5950';
        ctx.fillRect(sx, 46, 160, 12);
        ctx.strokeStyle = '#3b7a6d';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx, 58);
        ctx.lineTo(sx + 80, 46);
        ctx.lineTo(sx + 160, 58);
        ctx.stroke();

        // Streetlamp / sodium vapor glow
        ctx.fillStyle = '#37474f';
        ctx.fillRect(sx + 120, 74, 4, 78);
        ctx.fillStyle = '#ffbb55';
        ctx.fillRect(sx + 112, 74, 14, 4);

        lights.push({
          x: wx + 118,
          y: 80,
          radius: 85,
          color: '#ffaa44',
          intensity: 0.22,
        });
      } else {
        // ZONE 4: Willamette Waterfront Boss Arena
        // River water behind railing
        const riverGrad = ctx.createLinearGradient(0, 96, 0, 148);
        riverGrad.addColorStop(0, '#0f1c30');
        riverGrad.addColorStop(1, '#162b46');
        ctx.fillStyle = riverGrad;
        ctx.fillRect(sx, 96, 160, 56);

        // Shimmering river neon reflections
        ctx.fillStyle = 'rgba(92, 225, 230, 0.24)';
        for (let r = 0; r < 6; r++) {
          const rx = sx + ((r * 29 + Math.floor(tick * 0.4)) % 140);
          ctx.fillRect(rx, 104 + r * 7, 16 + (r % 3) * 6, 2);
        }

        // Waterfront iron railing & lampposts
        ctx.fillStyle = '#1b2638';
        ctx.fillRect(sx, 134, 160, 4);
        ctx.fillRect(sx, 144, 160, 8);
        for (let p = 0; p < 160; p += 20) {
          ctx.fillRect(sx + p, 134, 3, 14);
        }

        // Iconic "PORTLAND OREGON" neon riverfront sign around wx=2880
        if (wx === 2880) {
          ctx.fillStyle = '#161b2e';
          ctx.fillRect(sx + 10, 44, 140, 46);
          ctx.strokeStyle = '#ff4d6d';
          ctx.lineWidth = 2;
          ctx.strokeRect(sx + 12, 46, 136, 42);
          ctx.fillStyle = '#fff5f7';
          ctx.font = 'bold 12px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('PORTLAND', sx + 80, 65);
          ctx.fillStyle = '#5ce1e6';
          ctx.font = 'bold 9px monospace';
          ctx.fillText('WATERFRONT', sx + 80, 80);

          lights.push({
            x: wx + 80,
            y: 66,
            radius: 120,
            color: '#ff4d6d',
            intensity: 0.3,
          });
        }
      }
    }
  }

  private drawRoadAndReflections(
    ctx: CanvasRenderingContext2D,
    cameraX: number,
    tick: number,
    lights: LightSource[]
  ): void {
    // Sidewalk strip
    ctx.fillStyle = '#363b4d';
    ctx.fillRect(0, 146, SCREEN_W, 14);
    ctx.fillStyle = '#4e556e';
    ctx.fillRect(0, 146, SCREEN_W, 2);
    // Sidewalk curb cracks
    ctx.fillStyle = '#252938';
    const curbOff = Math.floor(cameraX) % 36;
    for (let cx = -curbOff; cx < SCREEN_W; cx += 36) {
      ctx.fillRect(cx, 146, 2, 14);
    }

    // Wet asphalt street (walkable belt)
    const roadGrad = ctx.createLinearGradient(0, LANE_MIN_Y, 0, SCREEN_H);
    roadGrad.addColorStop(0, '#1e2230');
    roadGrad.addColorStop(0.55, '#171b27');
    roadGrad.addColorStop(1, '#10131d');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(0, LANE_MIN_Y, SCREEN_W, SCREEN_H - LANE_MIN_Y);

    // Dashed yellow center lane lines
    ctx.fillStyle = 'rgba(245, 194, 66, 0.36)';
    const dashOff = Math.floor(cameraX) % 64;
    for (let dx = -dashOff; dx < SCREEN_W; dx += 64) {
      ctx.fillRect(dx, Math.round((LANE_MIN_Y + LANE_MAX_Y) / 2), 34, 3);
    }

    // Wet puddles reflecting neon lights above!
    for (const light of lights) {
      if (light.screenSpace) continue;
      const sx = light.x - cameraX;
      if (sx < -90 || sx > SCREEN_W + 90) continue;
      const reflGrad = ctx.createRadialGradient(
        sx,
        204,
        4,
        sx,
        204,
        light.radius * 0.75
      );
      reflGrad.addColorStop(0, light.color);
      reflGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save();
      ctx.globalAlpha = light.intensity * 0.48;
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = reflGrad;
      ctx.fillRect(sx - light.radius, LANE_MIN_Y, light.radius * 2, SCREEN_H - LANE_MIN_Y);
      ctx.restore();
    }

    // Foreground curb strip at very bottom
    ctx.fillStyle = '#0c0f18';
    ctx.fillRect(0, LANE_MAX_Y + 8, SCREEN_W, SCREEN_H - (LANE_MAX_Y + 8));

    // Rain splash ripples on wet pavement
    ctx.fillStyle = 'rgba(170, 225, 255, 0.25)';
    for (let i = 0; i < 14; i++) {
      const rx = ((i * 97 + tick * 3) % SCREEN_W);
      const ry = LANE_MIN_Y + 6 + ((i * 41 + Math.floor(tick / 4) * 19) % (LANE_MAX_Y - LANE_MIN_Y - 8));
      ctx.fillRect(rx, ry, 4, 1);
    }
  }

  public drawRainAndLighting(
    ctx: CanvasRenderingContext2D,
    cameraX: number,
    lights: LightSource[]
  ): void {
    // Crisp additive 2D lighting pass (neon signs, Norse specials, gunfire, frost glow)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const light of lights) {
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

    // Slanted pouring Portland rain
    ctx.save();
    ctx.strokeStyle = 'rgba(175, 220, 255, 0.32)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const drop of this.rain) {
      drop.x -= drop.speed * 0.34;
      drop.y += drop.speed;
      if (drop.y > SCREEN_H) {
        drop.y = -10;
        drop.x = Math.random() * (SCREEN_W + 60);
      }
      if (drop.x < -10) drop.x += SCREEN_W + 40;
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(drop.x - drop.len * 0.34, drop.y + drop.len);
    }
    ctx.stroke();
    ctx.restore();
  }
}
