import { SCREEN_H, SCREEN_W } from '../engine/constants';
import {
  EBikeEnemy,
  EBikeJoustState,
  InputState,
  LightSource,
  Particle,
  Projectile,
} from '../engine/types';
import { nextUid } from './heroSystem';

/**
 * Playable Stage Transition: E-BIKE JOUST (Portland -> Long Island)!
 * Ant drives the fat-tire Norse E-Bike and swings his War-Axe Guitar out the side
 * to smash close-range Scooter Raiders & deflect hazards, while Odin's Marksman rides
 * pillion shooting twin blasters & Gungnir Rail-Shots at pursuing Efficiency Drones!
 */
export function createEBikeJoustState(): EBikeJoustState {
  return {
    active: true,
    timerFrames: 30 * 60, // 30-second high-octane highway run!
    totalFrames: 30 * 60,
    roadScroll: 0,
    bikeX: 115,
    bikeY: 196,
    bikeVx: 0,
    bikeVy: 0,
    hp: 120,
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
  state.timerFrames--;
  const boost = state.speedBoostFrames > 0 ? 1.55 : 1.0;
  state.roadScroll += 8.5 * boost;

  if (state.invulnFrames > 0) state.invulnFrames--;
  if (state.shootCooldown > 0) state.shootCooldown--;
  if (state.railCooldown > 0) state.railCooldown--;
  if (state.axeSwingFrames > 0) state.axeSwingFrames--;
  if (state.axeCooldown > 0) state.axeCooldown--;
  if (state.speedBoostFrames > 0) state.speedBoostFrames--;

  // Combine P1 (or P2) movement so either solo or 2P co-op feels effortless
  const moveX = Math.abs(p1.moveX) > 0.1 ? p1.moveX : p2.moveX;
  const moveY = Math.abs(p1.moveY) > 0.1 ? p1.moveY : p2.moveY;
  state.bikeX = Math.max(54, Math.min(250, state.bikeX + moveX * 3.4));
  state.bikeY = Math.max(138, Math.min(244, state.bikeY + moveY * 2.8));

  // Dash / Nitro boost
  if ((p1.dashPressed || p2.dashPressed) && state.speedBoostFrames === 0) {
    state.speedBoostFrames = 40;
    state.invulnFrames = Math.max(state.invulnFrames, 18);
    cb.playSound('jump');
    cb.spawnParticles(state.bikeX - 24, state.bikeY, 10, '#5ce1e6', 10, 3.2, true);
  }

  // Odin's Marksman: Twin Blasters (Attack) & Gungnir Rail-Shot (Fwd Special)
  if ((p1.attack || p2.attack) && state.shootCooldown === 0) {
    state.shootCooldown = 9;
    cb.playSound('blaster');
    cb.spawnProjectile({
      id: nextUid('ebolt'),
      kind: 'ebike_bolt',
      owner: 'player',
      ownerId: 'ebike_odin',
      x: state.bikeX + 18,
      y: state.bikeY,
      z: 22,
      vx: 10.5,
      vy: 0,
      vz: 0,
      radius: 10,
      damage: 14,
      piercing: false,
      breaksShield: false,
      knockdown: false,
      life: 44,
      maxLife: 44,
      hitIds: new Set(),
    });
  }

  if ((p1.fwdSpecialPressed || p1.overdrivePressed || p2.fwdSpecialPressed) && state.railCooldown === 0) {
    state.railCooldown = 75;
    cb.playSound('rail');
    cb.triggerHitStop(3, 4);
    cb.spawnText(state.bikeX + 20, state.bikeY, 44, 'GUNGNIR RAIL!', '#ffe066', 1.0);
    cb.spawnProjectile({
      id: nextUid('erail'),
      kind: 'gungnir_rail',
      owner: 'player',
      ownerId: 'ebike_odin',
      x: state.bikeX + 28,
      y: state.bikeY,
      z: 22,
      vx: 14,
      vy: 0,
      vz: 0,
      radius: 18,
      damage: 34,
      piercing: true,
      breaksShield: true,
      knockdown: true,
      life: 36,
      maxLife: 36,
      hitIds: new Set(),
    });
  }

  // Ant: Side War-Axe Guitar Joust Swing (Jump / Def Special / P2 Attack)
  if (
    (p1.jumpPressed || p1.defSpecialPressed || p2.jumpPressed || p2.defSpecialPressed) &&
    state.axeCooldown === 0
  ) {
    state.axeSwingFrames = 16;
    state.axeCooldown = 26;
    cb.playSound('heavy');
    cb.spawnParticles(state.bikeX + 24, state.bikeY, 16, '#f5c242', 10, 3.0, true);
  }

  // Spawn pursuing drones & scooter raiders!
  state.spawnTimer--;
  if (state.spawnTimer <= 0) {
    const roll = Math.random();
    const laneY = 144 + Math.random() * 94;
    if (roll < 0.5) {
      state.enemies.push({
        id: nextUid('drone'),
        kind: 'drone',
        x: SCREEN_W + 24,
        y: laneY,
        z: 18,
        vx: -2.4,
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
        x: SCREEN_W + 24,
        y: laneY,
        z: 0,
        vx: -3.6,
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
        x: SCREEN_W + 24,
        y: laneY,
        z: 0,
        vx: -6.2 * boost,
        vy: 0,
        hp: 12,
        maxHp: 12,
        shootTimer: 999,
        flashFrames: 0,
      });
    }
    state.spawnTimer = Math.max(24, 52 - Math.floor(((state.totalFrames - state.timerFrames) / state.totalFrames) * 24));
  }

  // Update enemies
  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const e = state.enemies[i];
    if (e.flashFrames > 0) e.flashFrames--;

    if (e.kind === 'drone') {
      // Hover near right side and fire lasers!
      if (e.x > 330) {
        e.x += e.vx;
      } else {
        e.y += Math.sign(state.bikeY - e.y) * 1.1;
      }
      e.shootTimer--;
      if (e.shootTimer <= 0) {
        e.shootTimer = 78;
        cb.spawnProjectile({
          id: nextUid('dlaser'),
          kind: 'drone_laser',
          owner: 'enemy',
          ownerId: e.id,
          x: e.x - 12,
          y: e.y,
          z: 20,
          vx: -6.4,
          vy: 0,
          vz: 0,
          radius: 8,
          damage: 10,
          piercing: false,
          breaksShield: false,
          knockdown: false,
          life: 80,
          maxLife: 80,
          hitIds: new Set(),
        });
      }
    } else if (e.kind === 'scooter_raider') {
      e.x += e.vx;
      e.y += Math.sign(state.bikeY - e.y) * 0.9;
    } else {
      e.x += e.vx;
    }

    // Ant's War-Axe Guitar Joust Cleave!
    if (state.axeSwingFrames > 0) {
      if (
        Math.abs(e.x - (state.bikeX + 24)) < 46 &&
        Math.abs(e.y - state.bikeY) < 28
      ) {
        e.hp -= 40;
        e.flashFrames = 6;
        cb.triggerHitStop(3, 4);
        cb.playSound('heavy');
        cb.spawnParticles(e.x, e.y, 16, '#ffe066', 10, 3.6, true);
      }
    }

    // Collision with player E-bike
    if (
      state.invulnFrames === 0 &&
      Math.abs(e.x - state.bikeX) < 26 &&
      Math.abs(e.y - state.bikeY) < 18
    ) {
      state.hp = Math.max(0, state.hp - 14);
      state.invulnFrames = 38;
      e.hp = 0;
      cb.triggerHitStop(4, 6);
      cb.playSound('hit');
      cb.spawnText(state.bikeX, state.bikeY, 40, '-14', '#ff4d6d', 1.0);
      cb.spawnParticles(state.bikeX, state.bikeY, 16, '#ff4d6d', 12, 3.5, true);
    }

    if (e.hp <= 0) {
      state.score += e.kind === 'drone' ? 300 : e.kind === 'scooter_raider' ? 250 : 100;
      state.enemiesDefeated++;
      cb.playSound('ko');
      cb.spawnParticles(e.x, e.y, 16, '#f5c242', 14, 3.8, true);
      cb.spawnText(e.x, e.y, 28, '+300', '#ffe066', 0.9);
      state.enemies.splice(i, 1);
      continue;
    }

    if (e.x < -50) {
      state.enemies.splice(i, 1);
    }
  }

  // Update projectiles in E-Bike mode
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.life--;

    if (p.owner === 'player') {
      for (const e of state.enemies) {
        if (p.hitIds.has(e.id)) continue;
        if (Math.abs(p.x - e.x) < p.radius + 14 && Math.abs(p.y - e.y) < 18) {
          p.hitIds.add(e.id);
          e.hp -= p.damage;
          e.flashFrames = 5;
          cb.spawnParticles(p.x, p.y, 18, '#5ce1e6', 6, 2.5, true);
          if (!p.piercing) p.life = 0;
        }
      }
    } else if (
      state.invulnFrames === 0 &&
      Math.abs(p.x - state.bikeX) < 22 &&
      Math.abs(p.y - state.bikeY) < 16
    ) {
      if (state.axeSwingFrames > 0) {
        // Ant deflects drone laser with his War-Axe Guitar!
        p.owner = 'player';
        p.vx = Math.abs(p.vx) * 1.4;
        p.damage = 28;
        cb.spawnText(state.bikeX + 20, state.bikeY, 34, 'DEFLECT!', '#6cf0ff', 1.0);
        cb.playSound('heavy');
      } else {
        state.hp = Math.max(0, state.hp - p.damage);
        state.invulnFrames = 32;
        p.life = 0;
        cb.playSound('hit');
        cb.triggerHitStop(3, 4);
      }
    }

    if (p.life <= 0 || p.x > SCREEN_W + 40 || p.x < -40) {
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
  tick: number,
  lights: LightSource[]
): void {
  // Synthwave sunset-to-night interstate sky
  const sky = ctx.createLinearGradient(0, 0, 0, 128);
  sky.addColorStop(0, '#100a26');
  sky.addColorStop(0.55, '#3b154c');
  sky.addColorStop(1, '#c44569');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, SCREEN_W, 132);

  // Retro glowing sunset disc
  ctx.fillStyle = '#ffbe0b';
  ctx.beginPath();
  ctx.arc(370, 88, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3b154c';
  for (let stripe = 0; stripe < 5; stripe++) {
    ctx.fillRect(334, 88 + stripe * 7, 72, 2 + stripe * 0.6);
  }

  // Fast-scrolling silhouettes (trees + interstate bridge pylons)
  const treeOff = Math.floor(state.roadScroll * 0.35) % 40;
  ctx.fillStyle = '#18102e';
  for (let i = -1; i < 15; i++) {
    const tx = i * 40 - treeOff;
    ctx.beginPath();
    ctx.moveTo(tx, 130);
    ctx.lineTo(tx + 20, 92 + ((i * 13) % 14));
    ctx.lineTo(tx + 40, 130);
    ctx.closePath();
    ctx.fill();
  }

  // Highway guardrail
  ctx.fillStyle = '#53627a';
  ctx.fillRect(0, 126, SCREEN_W, 8);
  const postOff = Math.floor(state.roadScroll) % 48;
  ctx.fillStyle = '#9aaec4';
  for (let px = -postOff; px < SCREEN_W; px += 48) {
    ctx.fillRect(px, 124, 4, 12);
  }

  // High-speed asphalt highway
  ctx.fillStyle = '#171a26';
  ctx.fillRect(0, 134, SCREEN_W, SCREEN_H - 134);
  // Dashed highway speed lines
  const dashOff = Math.floor(state.roadScroll * 1.4) % 72;
  ctx.fillStyle = '#f5c242';
  for (let dx = -dashOff; dx < SCREEN_W; dx += 72) {
    ctx.fillRect(dx, 174, 38, 3);
    ctx.fillRect(dx, 214, 38, 3);
  }

  // Sort bike & enemies by Y
  type DrawItem = { y: number; draw: () => void };
  const items: DrawItem[] = [];

  // The Bad Scandi's Duo E-Bike!
  items.push({
    y: state.bikeY,
    draw: () => {
      const bx = Math.round(state.bikeX);
      const by = Math.round(state.bikeY);
      const blink = state.invulnFrames > 0 && Math.floor(state.invulnFrames / 3) % 2 === 0;
      ctx.save();
      if (blink) ctx.globalAlpha = 0.5;
      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.beginPath();
      ctx.ellipse(bx, by + 2, 26, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Fat-tire E-Bike wheels
      ctx.strokeStyle = '#5ce1e6';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bx - 16, by - 8, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(bx + 18, by - 8, 9, 0, Math.PI * 2);
      ctx.stroke();
      // Bike frame & battery pack
      ctx.fillStyle = '#26344d';
      ctx.fillRect(bx - 16, by - 16, 34, 6);
      ctx.fillStyle = '#f5c242';
      ctx.fillRect(bx - 4, by - 15, 14, 4);
      // Headlight beam
      ctx.fillStyle = '#fff5b8';
      ctx.fillRect(bx + 18, by - 22, 6, 4);
      lights.push({ x: bx + 38, y: by - 18, radius: 68, color: '#ffe588', intensity: 0.35, screenSpace: true });

      // Front Driver: Ant (sleek black side-part hair, clean-shaven, dark/crimson biker vest)
      ctx.fillStyle = '#1e1b24';
      ctx.fillRect(bx + 2, by - 32, 12, 15);
      ctx.fillStyle = '#8f2234';
      ctx.fillRect(bx + 4, by - 31, 8, 12);
      ctx.fillStyle = '#5ce1e6';
      ctx.fillRect(bx + 8, by - 28, 2, 4); // cyan thunder pin
      ctx.fillStyle = '#f2c19c';
      ctx.fillRect(bx + 4, by - 41, 9, 9);
      ctx.fillStyle = '#16171f';
      ctx.fillRect(bx + 3, by - 43, 10, 4); // sleek black hair
      ctx.fillRect(bx + 3, by - 41, 3, 4);
      ctx.fillStyle = '#241812';
      ctx.fillRect(bx + 9, by - 38, 2, 2); // eyes (clean-shaven!)

      // Ant's War-Axe Guitar Swing Arc!
      if (state.axeSwingFrames > 0) {
        ctx.strokeStyle = '#ffe066';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(bx + 14, by - 22, 34, -0.9, 0.9);
        ctx.stroke();
        ctx.strokeStyle = '#5ce1e6';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bx + 14, by - 22, 28, -0.8, 0.8);
        ctx.stroke();
      }

      // Rear Gunner: Odin's Marksman (olive jacket + orange tee, dark brown hair & beard, glasses!)
      ctx.fillStyle = '#4a572c';
      ctx.fillRect(bx - 16, by - 34, 12, 16);
      ctx.fillStyle = '#d95d24';
      ctx.fillRect(bx - 12, by - 33, 6, 13); // orange shirt
      ctx.fillStyle = '#f2c19c';
      ctx.fillRect(bx - 14, by - 43, 9, 9);
      ctx.fillStyle = '#3b2416';
      ctx.fillRect(bx - 15, by - 45, 10, 4); // dark brown hair
      ctx.fillRect(bx - 14, by - 37, 9, 4); // full beard
      ctx.fillStyle = '#181a24';
      ctx.fillRect(bx - 10, by - 40, 6, 3); // rectangular glasses frame
      ctx.fillStyle = '#d8f3ff';
      ctx.fillRect(bx - 9, by - 39, 4, 1); // lens glint
      ctx.fillStyle = '#d0dce8';
      ctx.fillRect(bx - 3, by - 28, 10, 4); // blaster

      ctx.restore();
    },
  });

  // Draw enemies
  for (const e of state.enemies) {
    items.push({
      y: e.y,
      draw: () => {
        const ex = Math.round(e.x);
        const ey = Math.round(e.y - e.z);
        const flash = e.flashFrames > 0;
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.beginPath();
        ctx.ellipse(ex, Math.round(e.y), 12, 4, 0, 0, Math.PI * 2);
        ctx.fill();

        if (e.kind === 'drone') {
          const hover = Math.sin(tick * 0.25 + e.x) * 3;
          ctx.fillStyle = flash ? '#fff' : '#2d3748';
          ctx.fillRect(ex - 11, ey - 8 + hover, 22, 12);
          ctx.fillStyle = '#ff4d6d';
          ctx.fillRect(ex - 9, ey - 4 + hover, 6, 4);
          ctx.fillStyle = '#5ce1e6';
          ctx.fillRect(ex - 14, ey - 11 + hover, 28, 2);
          lights.push({ x: ex, y: ey, radius: 34, color: '#ff4d6d', intensity: 0.32, screenSpace: true });
        } else if (e.kind === 'scooter_raider') {
          ctx.fillStyle = '#76ff03';
          ctx.fillRect(ex - 12, ey - 6, 24, 4);
          ctx.fillRect(ex - 10, ey - 24, 3, 18);
          ctx.fillStyle = flash ? '#fff' : '#1b1d2b';
          ctx.fillRect(ex - 6, ey - 32, 12, 22);
          ctx.fillStyle = '#e09f3e';
          ctx.fillRect(ex - 5, ey - 38, 10, 6);
        } else {
          // Road hazard barrier
          ctx.fillStyle = '#ff7b00';
          ctx.fillRect(ex - 8, ey - 16, 16, 16);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(ex - 7, ey - 12, 14, 4);
        }
        ctx.restore();
      },
    });
  }

  items.sort((a, b) => a.y - b.y);
  for (const it of items) it.draw();

  // Projectiles
  for (const p of projectiles) {
    const px = Math.round(p.x);
    const py = Math.round(p.y - p.z);
    if (p.kind === 'gungnir_rail') {
      ctx.fillStyle = '#fff9d6';
      ctx.fillRect(px - 24, py - 3, 48, 6);
      ctx.fillStyle = '#f5c242';
      ctx.fillRect(px - 28, py - 5, 56, 2);
      ctx.fillRect(px - 28, py + 3, 56, 2);
    } else if (p.owner === 'player') {
      ctx.fillStyle = '#5ce1e6';
      ctx.fillRect(px - 7, py - 2, 14, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px - 4, py - 1, 8, 2);
    } else {
      ctx.fillStyle = '#ff4d6d';
      ctx.fillRect(px - 7, py - 2, 14, 4);
    }
  }

  // Particles
  for (const pt of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(Math.round(pt.x), Math.round(pt.y - pt.z), pt.size, pt.size);
    ctx.restore();
  }

  // E-Bike HUD bar (clean 3-column non-overlapping layout)
  ctx.fillStyle = 'rgba(8, 12, 24, 0.84)';
  ctx.fillRect(0, 0, SCREEN_W, 32);
  ctx.fillStyle = 'rgba(92, 225, 230, 0.35)';
  ctx.fillRect(0, 32, SCREEN_W, 1);

  // Left: Title & Bike HP Bar
  ctx.fillStyle = '#f5c242';
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('E-BIKE JOUST // PDX -> LI', 8, 11);

  ctx.fillStyle = '#1b243b';
  ctx.fillRect(8, 16, 124, 9);
  ctx.fillStyle = state.hp > 40 ? '#5ce1e6' : '#ff4d6d';
  ctx.fillRect(9, 17, Math.round((state.hp / state.maxHp) * 122), 7);
  ctx.fillStyle = '#070911';
  ctx.font = 'bold 6px monospace';
  ctx.fillText(`HP ${state.hp}`, 12, 23);

  // Center: Progress bar & Countdown to Long Island
  const progress = 1 - state.timerFrames / state.totalFrames;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.ceil(state.timerFrames / 60)}s TO LONG ISLAND`, 240, 11);
  ctx.fillStyle = '#1b243b';
  ctx.fillRect(162, 16, 156, 9);
  ctx.fillStyle = '#f5c242';
  ctx.fillRect(163, 17, Math.round(progress * 154), 7);

  // Right: Score & concise controls
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffe066';
  ctx.font = 'bold 9px monospace';
  ctx.fillText(`SCORE ${state.score}`, SCREEN_W - 8, 11);
  ctx.fillStyle = '#9fe8ff';
  ctx.font = 'bold 6.5px monospace';
  ctx.fillText('J:SHOT  K:AXE  L:RAIL  I:NITRO', SCREEN_W - 8, 24);
}
