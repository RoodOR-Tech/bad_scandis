import { HUD_SAFE, SCREEN_H, SCREEN_W } from '../engine/constants';
import {
  EBikeJoustState,
  InputState,
  LightSource,
  Particle,
  Projectile,
} from '../engine/types';
import { nextUid } from './heroSystem';

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Playable Stage Transition: E-BIKE JOUST (Portland -> Long Island, 640x360 Hi-Bit)!
 * El Monstro drives the fat-tire Norse E-Bike and swings his War-Axe Guitar out the side
 * to cleave raiders & deflect lasers, while Odin's Marksman rides pillion firing twin blasters
 * and Gungnir Rail-Shots at pursuing Efficiency Drones!
 */
export function createEBikeJoustState(): EBikeJoustState {
  return {
    active: true,
    timerFrames: 30 * 60,
    totalFrames: 30 * 60,
    roadScroll: 0,
    bikeX: 156,
    bikeY: 262,
    prevBikeX: 156,
    prevBikeY: 262,
    hp: 120,
    displayHp: 120,
    maxHp: 120,
    invulnFrames: 45,
    shootCooldown: 0,
    railCooldown: 0,
    axeSwingFrames: 0,
    axeCooldown: 0,
    score: 0,
    enemiesDefeated: 0,
    enemies: [],
    spawnTimer: 40,
    speedBoostFrames: 0,
  };
}

export interface EBikeCallbacks {
  spawnProjectile: (p: Projectile) => void;
  spawnParticles: (
    x: number,
    y: number,
    z: number,
    color: string,
    count: number,
    speed?: number,
    glow?: boolean
  ) => void;
  spawnText: (x: number, y: number, z: number, text: string, color: string, scale?: number) => void;
  triggerHitStop: (frames: number, shake?: number) => void;
  playSound: (sfx: 'blaster' | 'rail' | 'hit' | 'heavy' | 'jump' | 'ko') => void;
}

export function updateEBikeJoust(
  state: EBikeJoustState,
  p1: InputState,
  p2: InputState,
  projectiles: Projectile[],
  cb: EBikeCallbacks
): 'running' | 'clear' | 'failed' {
  state.prevBikeX = state.bikeX;
  state.prevBikeY = state.bikeY;
  if (state.displayHp > state.hp) {
    state.displayHp = Math.max(state.hp, state.displayHp - 0.55);
  } else {
    state.displayHp = state.hp;
  }

  state.timerFrames--;
  const boost = state.speedBoostFrames > 0 ? 1.55 : 1.0;
  state.roadScroll += 11.2 * boost;

  if (state.invulnFrames > 0) state.invulnFrames--;
  if (state.shootCooldown > 0) state.shootCooldown--;
  if (state.railCooldown > 0) state.railCooldown--;
  if (state.axeSwingFrames > 0) state.axeSwingFrames--;
  if (state.axeCooldown > 0) state.axeCooldown--;
  if (state.speedBoostFrames > 0) state.speedBoostFrames--;

  const moveX = Math.abs(p1.moveX) > 0.1 ? p1.moveX : p2.moveX;
  const moveY = Math.abs(p1.moveY) > 0.1 ? p1.moveY : p2.moveY;
  state.bikeX = Math.max(76, Math.min(340, state.bikeX + moveX * 4.5));
  state.bikeY = Math.max(186, Math.min(330, state.bikeY + moveY * 3.7));

  if ((p1.dashPressed || p2.dashPressed) && state.speedBoostFrames === 0) {
    state.speedBoostFrames = 40;
    state.invulnFrames = Math.max(state.invulnFrames, 18);
    cb.playSound('jump');
    cb.spawnParticles(state.bikeX - 32, state.bikeY, 14, '#5ce1e6', 12, 4.0, true);
  }

  // Odin's Marksman: Twin Blasters
  if ((p1.attack || p2.attack) && state.shootCooldown === 0) {
    state.shootCooldown = 9;
    cb.playSound('blaster');
    const sx = state.bikeX + 26;
    cb.spawnProjectile({
      id: nextUid('ebolt'),
      kind: 'ebike_bolt',
      owner: 'player',
      ownerId: 'ebike_odin',
      x: sx,
      y: state.bikeY,
      z: 30,
      prevX: sx,
      prevY: state.bikeY,
      prevZ: 30,
      vx: 13.8,
      vy: 0,
      vz: 0,
      radius: 14,
      damage: 14,
      piercing: false,
      breaksShield: false,
      knockdown: false,
      life: 48,
      maxLife: 48,
      hitIds: new Set(),
    });
  }

  // Gungnir Rail-Shot
  if ((p1.fwdSpecialPressed || p1.overdrivePressed || p2.fwdSpecialPressed) && state.railCooldown === 0) {
    state.railCooldown = 75;
    cb.playSound('rail');
    cb.triggerHitStop(3, 5);
    cb.spawnText(state.bikeX + 26, state.bikeY, 64, 'GUNGNIR RAIL!', '#ffe066', 1.1);
    const sx = state.bikeX + 38;
    cb.spawnProjectile({
      id: nextUid('erail'),
      kind: 'gungnir_rail',
      owner: 'player',
      ownerId: 'ebike_odin',
      x: sx,
      y: state.bikeY,
      z: 30,
      prevX: sx,
      prevY: state.bikeY,
      prevZ: 30,
      vx: 18,
      vy: 0,
      vz: 0,
      radius: 24,
      damage: 36,
      piercing: true,
      breaksShield: true,
      knockdown: true,
      life: 38,
      maxLife: 38,
      hitIds: new Set(),
    });
  }

  // El Monstro: Side War-Axe Guitar Joust Cleave
  if (
    (p1.jumpPressed || p1.defSpecialPressed || p2.jumpPressed || p2.defSpecialPressed) &&
    state.axeCooldown === 0
  ) {
    state.axeSwingFrames = 16;
    state.axeCooldown = 26;
    cb.playSound('heavy');
    cb.spawnParticles(state.bikeX + 32, state.bikeY, 22, '#f5c242', 12, 3.8, true);
  }

  state.spawnTimer--;
  if (state.spawnTimer <= 0) {
    const roll = Math.random();
    const laneY = 192 + Math.random() * 130;
    if (roll < 0.5) {
      state.enemies.push({
        id: nextUid('drone'),
        kind: 'drone',
        x: SCREEN_W + 32,
        y: laneY,
        z: 26,
        vx: -3.2,
        vy: 0,
        hp: 26,
        maxHp: 26,
        shootTimer: 55 + Math.floor(Math.random() * 35),
        flashFrames: 0,
      });
    } else if (roll < 0.84) {
      state.enemies.push({
        id: nextUid('raider'),
        kind: 'scooter_raider',
        x: SCREEN_W + 32,
        y: laneY,
        z: 0,
        vx: -4.8,
        vy: 0,
        hp: 34,
        maxHp: 34,
        shootTimer: 999,
        flashFrames: 0,
      });
    } else {
      state.enemies.push({
        id: nextUid('cone'),
        kind: 'road_cone',
        x: SCREEN_W + 32,
        y: laneY,
        z: 0,
        vx: -8.2 * boost,
        vy: 0,
        hp: 12,
        maxHp: 12,
        shootTimer: 999,
        flashFrames: 0,
      });
    }
    state.spawnTimer = Math.max(
      24,
      52 - Math.floor(((state.totalFrames - state.timerFrames) / state.totalFrames) * 24)
    );
  }

  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const e = state.enemies[i];
    if (e.flashFrames > 0) e.flashFrames--;

    if (e.kind === 'drone') {
      if (e.x > 440) e.x += e.vx;
      else e.y += Math.sign(state.bikeY - e.y) * 1.4;
      e.shootTimer--;
      if (e.shootTimer <= 0) {
        e.shootTimer = 78;
        cb.spawnProjectile({
          id: nextUid('dlaser'),
          kind: 'drone_laser',
          owner: 'enemy',
          ownerId: e.id,
          x: e.x - 16,
          y: e.y,
          z: 28,
          prevX: e.x - 16,
          prevY: e.y,
          prevZ: 28,
          vx: -8.5,
          vy: 0,
          vz: 0,
          radius: 11,
          damage: 10,
          piercing: false,
          breaksShield: false,
          knockdown: false,
          life: 84,
          maxLife: 84,
          hitIds: new Set(),
        });
      }
    } else if (e.kind === 'scooter_raider') {
      e.x += e.vx;
      e.y += Math.sign(state.bikeY - e.y) * 1.2;
    } else {
      e.x += e.vx;
    }

    if (state.axeSwingFrames > 0) {
      if (Math.abs(e.x - (state.bikeX + 34)) < 62 && Math.abs(e.y - state.bikeY) < 38) {
        e.hp -= 40;
        e.flashFrames = 6;
        cb.triggerHitStop(3, 4);
        cb.playSound('heavy');
        cb.spawnParticles(e.x, e.y, 24, '#ffe066', 12, 4.4, true);
      }
    }

    if (
      state.invulnFrames === 0 &&
      Math.abs(e.x - state.bikeX) < 36 &&
      Math.abs(e.y - state.bikeY) < 24
    ) {
      state.hp = Math.max(0, state.hp - 14);
      state.invulnFrames = 38;
      e.hp = 0;
      cb.triggerHitStop(4, 6);
      cb.playSound('hit');
      cb.spawnText(state.bikeX, state.bikeY, 54, '-14', '#ff4d6d', 1.0);
      cb.spawnParticles(state.bikeX, state.bikeY, 24, '#ff4d6d', 14, 4.2, true);
    }

    if (e.hp <= 0) {
      state.score += e.kind === 'drone' ? 300 : e.kind === 'scooter_raider' ? 250 : 100;
      state.enemiesDefeated++;
      cb.playSound('ko');
      cb.spawnParticles(e.x, e.y, 22, '#f5c242', 16, 4.5, true);
      cb.spawnText(e.x, e.y, 38, '+300', '#ffe066', 0.95);
      state.enemies.splice(i, 1);
      continue;
    }

    if (e.x < -64) state.enemies.splice(i, 1);
  }

  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.prevX = p.x;
    p.prevY = p.y;
    p.prevZ = p.z;
    p.x += p.vx;
    p.y += p.vy;
    p.life--;

    if (p.owner === 'player') {
      for (const e of state.enemies) {
        if (p.hitIds.has(e.id)) continue;
        if (Math.abs(p.x - e.x) < p.radius + 18 && Math.abs(p.y - e.y) < 24) {
          p.hitIds.add(e.id);
          e.hp -= p.damage;
          e.flashFrames = 5;
          cb.spawnParticles(p.x, p.y, 24, '#5ce1e6', 7, 3.2, true);
          if (!p.piercing) p.life = 0;
        }
      }
    } else if (
      state.invulnFrames === 0 &&
      Math.abs(p.x - state.bikeX) < 30 &&
      Math.abs(p.y - state.bikeY) < 22
    ) {
      if (state.axeSwingFrames > 0) {
        p.owner = 'player';
        p.vx = Math.abs(p.vx) * 1.4;
        p.damage = 28;
        cb.spawnText(state.bikeX + 28, state.bikeY, 48, 'DEFLECT!', '#6cf0ff', 1.05);
        cb.playSound('heavy');
      } else {
        state.hp = Math.max(0, state.hp - p.damage);
        state.invulnFrames = 32;
        p.life = 0;
        cb.playSound('hit');
        cb.triggerHitStop(3, 4);
      }
    }

    if (p.life <= 0 || p.x > SCREEN_W + 50 || p.x < -50) {
      projectiles.splice(i, 1);
    }
  }

  if (state.hp <= 0) return 'failed';
  if (state.timerFrames <= 0) return 'clear';
  return 'running';
}

export function renderEBikeJoust(
  ctx: CanvasRenderingContext2D,
  state: EBikeJoustState,
  projectiles: Projectile[],
  particles: Particle[],
  alpha: number,
  tick: number,
  lights: LightSource[]
): void {
  const sky = ctx.createLinearGradient(0, 0, 0, 174);
  sky.addColorStop(0, '#0f0924');
  sky.addColorStop(0.55, '#3b154c');
  sky.addColorStop(1, '#c44569');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, SCREEN_W, 180);

  // Retro synthwave sun
  ctx.fillStyle = '#ffbe0b';
  ctx.beginPath();
  ctx.arc(492, 118, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3b154c';
  for (let stripe = 0; stripe < 5; stripe++) {
    ctx.fillRect(442, 118 + stripe * 9, 100, 3 + stripe * 0.8);
  }

  // Fast-scrolling PNW pine silhouettes
  const treeOff = Math.floor(state.roadScroll * 0.35) % 52;
  ctx.fillStyle = '#18102e';
  for (let i = -1; i < 16; i++) {
    const tx = i * 52 - treeOff;
    ctx.beginPath();
    ctx.moveTo(tx, 176);
    ctx.lineTo(tx + 26, 124 + ((i * 13) % 18));
    ctx.lineTo(tx + 52, 176);
    ctx.closePath();
    ctx.fill();
  }

  // Highway steel guardrail
  ctx.fillStyle = '#53627a';
  ctx.fillRect(0, 170, SCREEN_W, 10);
  const postOff = Math.floor(state.roadScroll) % 64;
  ctx.fillStyle = '#9aaec4';
  for (let px = -postOff; px < SCREEN_W; px += 64) {
    ctx.fillRect(px, 168, 5, 16);
  }

  // High-speed asphalt highway
  ctx.fillStyle = '#151926';
  ctx.fillRect(0, 180, SCREEN_W, SCREEN_H - 180);
  const dashOff = Math.floor(state.roadScroll * 1.4) % 96;
  ctx.fillStyle = '#f5c242';
  for (let dx = -dashOff; dx < SCREEN_W; dx += 96) {
    ctx.fillRect(dx, 232, 48, 4);
    ctx.fillRect(dx, 286, 48, 4);
  }

  type DrawItem = { y: number; draw: () => void };
  const items: DrawItem[] = [];

  const ibx = lerp(state.prevBikeX, state.bikeX, alpha);
  const iby = lerp(state.prevBikeY, state.bikeY, alpha);

  items.push({
    y: iby,
    draw: () => {
      const bx = Math.round(ibx);
      const by = Math.round(iby);
      const blink = state.invulnFrames > 0 && Math.floor(state.invulnFrames / 3) % 2 === 0;
      ctx.save();
      if (blink) ctx.globalAlpha = 0.5;
      // Soft contact shadow
      ctx.fillStyle = 'rgba(4,6,12,0.58)';
      ctx.beginPath();
      ctx.ellipse(bx, by + 3, 38, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Fat-tire Norse E-Bike
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(bx - 22, by - 12, 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(bx + 24, by - 12, 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#5ce1e6';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bx - 22, by - 12, 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(bx + 24, by - 12, 11, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#26344d';
      ctx.fillRect(bx - 22, by - 23, 46, 8);
      ctx.fillStyle = '#f5c242';
      ctx.fillRect(bx - 6, by - 21, 18, 5);
      ctx.fillStyle = '#fff5b8';
      ctx.fillRect(bx + 24, by - 30, 8, 5);
      lights.push({ x: bx + 50, y: by - 24, radius: 92, color: '#ffe588', intensity: 0.36, screenSpace: true });

      // Front Driver: EL MONSTRO (sleek black side-part hair, clean-shaven, crimson/black vest)
      ctx.fillStyle = '#16141d';
      ctx.fillRect(bx + 2, by - 46, 17, 22);
      ctx.fillStyle = '#8f2234';
      ctx.fillRect(bx + 5, by - 44, 11, 17);
      ctx.fillStyle = '#5ce1e6';
      ctx.fillRect(bx + 11, by - 39, 3, 5);
      ctx.fillStyle = '#e8b38c';
      ctx.fillRect(bx + 5, by - 58, 13, 13);
      ctx.fillStyle = '#16171f';
      ctx.fillRect(bx + 4, by - 61, 14, 5);
      ctx.fillRect(bx + 4, by - 58, 4, 6);
      ctx.fillStyle = '#241812';
      ctx.fillRect(bx + 12, by - 54, 3, 3);

      // War-Axe Guitar Swing Arc!
      if (state.axeSwingFrames > 0) {
        ctx.strokeStyle = '#ffe066';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(bx + 18, by - 32, 46, -0.95, 0.95);
        ctx.stroke();
        ctx.strokeStyle = '#5ce1e6';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(bx + 18, by - 32, 38, -0.85, 0.85);
        ctx.stroke();
      }

      // Rear Gunner: ODIN'S MARKSMAN (olive jacket + orange tee, dark brown hair & beard, glasses!)
      ctx.fillStyle = '#4a572c';
      ctx.fillRect(bx - 22, by - 48, 17, 23);
      ctx.fillStyle = '#d95d24';
      ctx.fillRect(bx - 16, by - 46, 8, 18);
      ctx.fillStyle = '#e8b38c';
      ctx.fillRect(bx - 19, by - 61, 13, 13);
      ctx.fillStyle = '#422818';
      ctx.fillRect(bx - 21, by - 64, 14, 5);
      ctx.fillRect(bx - 19, by - 53, 13, 6); // beard
      ctx.fillStyle = '#151822';
      ctx.fillRect(bx - 14, by - 57, 9, 4); // rectangular glasses
      ctx.fillStyle = '#d8f3ff';
      ctx.fillRect(bx - 13, by - 56, 6, 2);
      ctx.fillStyle = '#d0dce8';
      ctx.fillRect(bx - 4, by - 40, 14, 5);
      ctx.restore();
    },
  });

  for (const e of state.enemies) {
    items.push({
      y: e.y,
      draw: () => {
        const ex = Math.round(e.x);
        const ey = Math.round(e.y - e.z);
        const flash = e.flashFrames > 0;
        ctx.save();
        ctx.fillStyle = 'rgba(4,6,12,0.45)';
        ctx.beginPath();
        ctx.ellipse(ex, Math.round(e.y), 16, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        if (e.kind === 'drone') {
          const hover = Math.sin(tick * 0.25 + e.x) * 4;
          ctx.fillStyle = flash ? '#fff' : '#2d3748';
          ctx.fillRect(ex - 15, ey - 10 + hover, 30, 16);
          ctx.fillStyle = '#ff4d6d';
          ctx.fillRect(ex - 12, ey - 5 + hover, 8, 5);
          ctx.fillStyle = '#5ce1e6';
          ctx.fillRect(ex - 18, ey - 14 + hover, 36, 3);
          lights.push({ x: ex, y: ey, radius: 46, color: '#ff4d6d', intensity: 0.34, screenSpace: true });
        } else if (e.kind === 'scooter_raider') {
          ctx.fillStyle = '#76ff03';
          ctx.fillRect(ex - 16, ey - 8, 32, 5);
          ctx.fillRect(ex - 13, ey - 32, 4, 24);
          ctx.fillStyle = flash ? '#fff' : '#1b1d2b';
          ctx.fillRect(ex - 8, ey - 44, 16, 30);
          ctx.fillStyle = '#e09f3e';
          ctx.fillRect(ex - 7, ey - 52, 14, 8);
        } else {
          ctx.fillStyle = '#ff7b00';
          ctx.fillRect(ex - 11, ey - 22, 22, 22);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(ex - 9, ey - 16, 18, 5);
        }
        ctx.restore();
      },
    });
  }

  items.sort((a, b) => a.y - b.y);
  for (const it of items) it.draw();

  for (const p of projectiles) {
    const px = Math.round(p.x);
    const py = Math.round(p.y - p.z);
    if (p.kind === 'gungnir_rail') {
      ctx.fillStyle = '#f5c242';
      ctx.fillRect(px - 36, py - 6, 72, 12);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px - 30, py - 2, 60, 4);
    } else if (p.owner === 'player') {
      ctx.fillStyle = '#5ce1e6';
      ctx.fillRect(px - 10, py - 3, 20, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px - 6, py - 1, 12, 2);
    } else {
      ctx.fillStyle = '#ff4d6d';
      ctx.fillRect(px - 10, py - 3, 20, 6);
    }
  }

  for (const pt of particles) {
    if (!pt.active) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(Math.round(pt.x), Math.round(pt.y - pt.z), pt.size, pt.size);
    ctx.restore();
  }
}

export function renderEBikeHud(
  ctx: CanvasRenderingContext2D,
  state: EBikeJoustState
): void {
  // Unshaken safe-area 3-column E-Bike HUD
  ctx.fillStyle = 'rgba(8, 12, 24, 0.88)';
  ctx.fillRect(0, 0, SCREEN_W, 44);
  ctx.fillStyle = 'rgba(92, 225, 230, 0.35)';
  ctx.fillRect(0, 44, SCREEN_W, 1);

  const left = HUD_SAFE.SIDE;
  const right = SCREEN_W - HUD_SAFE.SIDE;

  // Left: Title & Segmented Bike HP Bar with damage trail
  ctx.fillStyle = '#f5c242';
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('E-BIKE JOUST // PDX -> LI', left, 16);

  const hpW = 166;
  ctx.fillStyle = '#090c14';
  ctx.fillRect(left - 1, 22, hpW + 2, 13);
  ctx.fillStyle = '#1b243b';
  ctx.fillRect(left, 23, hpW, 11);
  ctx.fillStyle = '#fff0b3';
  ctx.fillRect(left + 1, 24, Math.round((state.displayHp / state.maxHp) * (hpW - 2)), 9);
  ctx.fillStyle = state.hp > 40 ? '#5ce1e6' : '#ff4d6d';
  ctx.fillRect(left + 1, 24, Math.round((state.hp / state.maxHp) * (hpW - 2)), 9);
  ctx.fillStyle = '#070911';
  ctx.font = 'bold 8px monospace';
  ctx.fillText(`BIKE HP ${state.hp}`, left + 6, 32);

  // Center: Progress bar to Long Island
  const progress = 1 - state.timerFrames / state.totalFrames;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.ceil(state.timerFrames / 60)}s TO LONG ISLAND`, SCREEN_W / 2, 16);
  const progW = 200;
  const progX = Math.round((SCREEN_W - progW) / 2);
  ctx.fillStyle = '#1b243b';
  ctx.fillRect(progX, 23, progW, 11);
  ctx.fillStyle = '#f5c242';
  ctx.fillRect(progX + 1, 24, Math.round(progress * (progW - 2)), 9);

  // Right: Score & concise controls
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffe066';
  ctx.font = 'bold 11px monospace';
  ctx.fillText(`SCORE ${state.score}`, right, 16);
  ctx.fillStyle = '#9fe8ff';
  ctx.font = 'bold 8.5px monospace';
  ctx.fillText('J:SHOT  K:AXE  L:RAIL  I:NITRO', right, 32);
}
