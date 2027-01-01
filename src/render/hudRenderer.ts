import { HUD_SAFE, MAX_OVERDRIVE, SCREEN_H, SCREEN_W } from '../engine/constants';
import { EnemyEntity, HeroEntity, HeroId, PlayMode } from '../engine/types';

/**
 * v0.2 HD-2D Hi-Bit Safe-Area Arcade HUD & Menus (640x360)
 * - Preserves high-resolution 16-bit pixel portraits (public/portraits/odin.png & ant.png)
 * - All HUD & title chrome strictly locked inside mobile safe-area margins (x: 14..626)
 * - Styled beveled 10-segment Health Bars with SoR4 trailing damage-drain bar
 * - Rune-notched Overdrive Meters with animated electric shimmer & MAX pulse
 * - Kinetic upper-right "GO! >>>" chevron prompt (never obscures walkable asphalt lane)
 */
export class HudRenderer {
  private portraits: Record<HeroId, HTMLImageElement | null> = {
    odin: null,
    ant: null,
  };
  private portraitReady: Record<HeroId, boolean> = {
    odin: false,
    ant: false,
  };

  constructor() {
    if (typeof Image !== 'undefined') {
      (['odin', 'ant'] as HeroId[]).forEach((id) => {
        const img = new Image();
        img.onload = () => {
          this.portraitReady[id] = true;
        };
        img.src = `./portraits/${id}.png`;
        this.portraits[id] = img;
      });
    }
  }

  private drawHeroPortrait(
    ctx: CanvasRenderingContext2D,
    heroId: HeroId,
    x: number,
    y: number,
    w: number,
    h: number
  ): void {
    const img = this.portraits[heroId];
    if (img && this.portraitReady[heroId]) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, x, y, w, h);
      ctx.restore();
      return;
    }

    ctx.fillStyle = '#151c33';
    ctx.fillRect(x, y, w, h);
    const cx = x + Math.floor(w / 2);
    const cy = y + Math.floor(h / 2);
    ctx.fillStyle = '#e8b38c';
    ctx.fillRect(cx - 8, cy - 6, 16, 16);
    if (heroId === 'odin') {
      ctx.fillStyle = '#422818';
      ctx.fillRect(cx - 9, cy - 10, 18, 6);
      ctx.fillRect(cx - 8, cy + 4, 16, 6);
      ctx.fillStyle = '#151822';
      ctx.fillRect(cx - 6, cy - 2, 12, 5);
    } else {
      ctx.fillStyle = '#16171f';
      ctx.fillRect(cx - 9, cy - 10, 18, 6);
    }
  }

  private drawSegmentedHealthBar(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    hp: number,
    displayHp: number,
    maxHp: number,
    tick: number
  ): void {
    // Beveled metallic outer recess
    ctx.fillStyle = '#090c14';
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = '#1b1626';
    ctx.fillRect(x, y, w, h);

    // Trailing SoR4 damage drain bar
    const trailRatio = Math.max(0, Math.min(1, displayHp / maxHp));
    if (trailRatio > 0) {
      ctx.fillStyle = '#fff3c4';
      ctx.fillRect(x + 1, y + 1, Math.round((w - 2) * trailRatio), h - 2);
    }

    // Active Health Fill with dynamic color ramp
    const hpRatio = Math.max(0, Math.min(1, hp / maxHp));
    const fillW = Math.round((w - 2) * hpRatio);
    if (fillW > 0) {
      const grad = ctx.createLinearGradient(x, y, x, y + h);
      if (hpRatio > 0.4) {
        grad.addColorStop(0, '#5ef2a5');
        grad.addColorStop(0.55, '#2bc472');
        grad.addColorStop(1, '#19874c');
      } else if (hpRatio > 0.2) {
        grad.addColorStop(0, '#ffe47a');
        grad.addColorStop(0.55, '#f5b82e');
        grad.addColorStop(1, '#b87814');
      } else {
        const pulse = Math.floor(tick / 6) % 2 === 0;
        grad.addColorStop(0, pulse ? '#ff99ac' : '#ff5e7a');
        grad.addColorStop(1, '#b81d38');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(x + 1, y + 1, fillW, h - 2);
      // Specular top bevel highlight
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(x + 1, y + 1, fillW, 2);
    }

    // 10 crisp arcade segment dividers
    ctx.fillStyle = 'rgba(9, 12, 20, 0.58)';
    for (let s = 1; s < 10; s++) {
      ctx.fillRect(x + Math.round((w * s) / 10), y + 1, 1, h - 2);
    }
    ctx.strokeStyle = 'rgba(130, 165, 210, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 0.5, y - 0.5, w + 1, h + 1);
  }

  private drawSegmentedOverdriveBar(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    overdrive: number,
    accent: string,
    tick: number
  ): void {
    ctx.fillStyle = '#090c14';
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = '#121930';
    ctx.fillRect(x, y, w, h);

    const ratio = Math.max(0, Math.min(1, overdrive / MAX_OVERDRIVE));
    const fillW = Math.round((w - 2) * ratio);
    const full = overdrive >= MAX_OVERDRIVE;

    if (fillW > 0) {
      const grad = ctx.createLinearGradient(x, y, x + w, y);
      if (full) {
        const pulse = Math.floor(tick / 6) % 2 === 0;
        grad.addColorStop(0, pulse ? '#ffffff' : '#ffe066');
        grad.addColorStop(0.5, '#ff4d8d');
        grad.addColorStop(1, '#5ce1e6');
      } else {
        grad.addColorStop(0, '#2a80b8');
        grad.addColorStop(1, accent);
      }
      ctx.fillStyle = grad;
      ctx.fillRect(x + 1, y + 1, fillW, h - 2);

      // Animated electric shimmer sweep
      const sweepX = ((tick * 3) % (fillW + 24)) - 12;
      if (sweepX >= 0 && sweepX < fillW) {
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.fillRect(x + 1 + sweepX, y + 1, Math.min(8, fillW - sweepX), h - 2);
      }
    }

    // 5 rune segment notches
    ctx.fillStyle = 'rgba(9, 12, 20, 0.65)';
    for (let s = 1; s < 5; s++) {
      ctx.fillRect(x + Math.round((w * s) / 5), y + 1, 1, h - 2);
    }
    ctx.strokeStyle = full ? '#ffe066' : 'rgba(92, 225, 230, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 0.5, y - 0.5, w + 1, h + 1);
  }

  public drawStageHud(
    ctx: CanvasRenderingContext2D,
    heroes: HeroEntity[],
    boss: EnemyEntity | undefined,
    zoneLabel: string,
    showGoArrow: boolean,
    bannerText: string,
    bannerTimer: number,
    tick: number,
    stageTitle = 'STAGE 1: PORTLAND',
    stageSub = 'RAIN, COFFEE & CHAOS'
  ): void {
    // Sleek dark metallic HUD strip inside top safe area
    const barH = 50;
    const hudGrad = ctx.createLinearGradient(0, 0, 0, barH);
    hudGrad.addColorStop(0, 'rgba(7, 10, 20, 0.92)');
    hudGrad.addColorStop(1, 'rgba(11, 16, 30, 0.78)');
    ctx.fillStyle = hudGrad;
    ctx.fillRect(0, 0, SCREEN_W, barH);
    ctx.fillStyle = 'rgba(92, 225, 230, 0.38)';
    ctx.fillRect(0, barH, SCREEN_W, 1);

    heroes.forEach((hero, idx) => {
      const moduleW = 224;
      const left = idx === 0 ? HUD_SAFE.SIDE : SCREEN_W - HUD_SAFE.SIDE - moduleW;
      const accent = hero.heroId === 'odin' ? '#f5c242' : '#5ce1e6';
      const ovFull = hero.overdrive >= MAX_OVERDRIVE;

      // Beveled metallic portrait bezel (38x38) with reactive damage flash / overdrive pulse
      const px = left;
      const py = HUD_SAFE.TOP;
      const pSize = 38;
      this.drawHeroPortrait(ctx, hero.heroId, px + 1, py + 1, pSize - 2, pSize - 2);
      if (hero.hudFlashFrames > 0) {
        ctx.fillStyle = 'rgba(255, 64, 96, 0.42)';
        ctx.fillRect(px + 1, py + 1, pSize - 2, pSize - 2);
      }
      ctx.strokeStyle =
        hero.hudFlashFrames > 0
          ? '#ff4d6d'
          : ovFull && Math.floor(tick / 8) % 2 === 0
            ? '#ffffff'
            : accent;
      ctx.lineWidth = 2;
      ctx.strokeRect(px, py, pSize, pSize);

      // Altered Beast Evolution Tier badge tucked cleanly on portrait corner!
      if (hero.evolutionTier >= 2) {
        ctx.fillStyle = '#090c14';
        ctx.fillRect(px + 1, py + pSize - 11, 22, 10);
        ctx.fillStyle = accent;
        ctx.font = 'bold 7.5px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`LV${hero.evolutionTier}`, px + 3, py + pSize - 3);
      }

      // Name + Tag + Score
      const tx = left + pSize + 7;
      const barW = 144;
      ctx.font = 'bold 9.5px monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = accent;
      const tag = hero.isAI ? ' [AI]' : ` P${idx + 1}`;
      ctx.fillText(`${hero.name}${tag}`, tx, py + 9);

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'right';
      ctx.fillText(`${hero.score.toString().padStart(6, '0')}`, left + moduleW, py + 9);

      // Styled 10-segment Health Bar + Lives
      this.drawSegmentedHealthBar(ctx, tx, py + 13, barW, 11, hero.hp, hero.displayHp, hero.maxHp, tick);
      ctx.fillStyle = '#ffe066';
      ctx.textAlign = 'left';
      ctx.font = 'bold 9.5px monospace';
      ctx.fillText(`x${hero.lives}`, tx + barW + 6, py + 22);

      // Styled Rune-Notched Special Energy (SP) Bar
      this.drawSegmentedOverdriveBar(ctx, tx, py + 28, barW, 8, hero.overdrive, accent, tick);
      ctx.fillStyle = ovFull ? '#ffe066' : hero.overdrive >= 30 ? '#9ff7ff' : '#8aa2c8';
      ctx.font = 'bold 7.5px monospace';
      ctx.fillText(ovFull ? 'MAX!' : 'SP', tx + barW + 6, py + 35);

      // Combo Counter Badge cleanly below HUD bar
      if (hero.comboCount >= 2) {
        ctx.save();
        ctx.font = 'bold 13px monospace';
        ctx.textAlign = idx === 0 ? 'left' : 'right';
        const cx = idx === 0 ? HUD_SAFE.SIDE : SCREEN_W - HUD_SAFE.SIDE;
        ctx.fillStyle = '#070911';
        ctx.fillText(`${hero.comboCount} HIT COMBO!`, cx + 1, 70);
        ctx.fillStyle = '#ffe066';
        ctx.fillText(`${hero.comboCount} HIT COMBO!`, cx, 69);
        ctx.restore();
      }
    });

    // Center Stage Badge (strictly inside safe area between P1 & P2 modules)
    ctx.textAlign = 'center';
    ctx.fillStyle = '#dce8ff';
    ctx.font = 'bold 9px monospace';
    ctx.fillText(stageTitle, SCREEN_W / 2, 18);
    ctx.fillStyle = '#5ce1e6';
    ctx.font = 'bold 8.5px monospace';
    ctx.fillText(zoneLabel, SCREEN_W / 2, 31);
    ctx.fillStyle = 'rgba(245, 194, 66, 0.78)';
    ctx.font = 'bold 7px monospace';
    ctx.fillText(stageSub, SCREEN_W / 2, 43);

    // Boss HP Bar in bottom safe zone (with damage-trail drain!)
    if (boss && boss.state !== 'dead') {
      const bw = 380;
      const bx = Math.round((SCREEN_W - bw) / 2);
      const by = SCREEN_H - HUD_SAFE.BOTTOM - 22;
      const isFireBoss = boss.kind === 'big_tony';
      const isBaronBoss = boss.kind === 'baron_flatpack';
      const isKlausBoss = boss.kind === 'mecha_klaus';
      const isMastermindBoss = boss.kind === 'mastermind_boss';
      const frameCol = isMastermindBoss
        ? boss.phase === 2
          ? '#ff4d6d'
          : '#ffd100'
        : isKlausBoss
          ? boss.phase === 2
            ? '#ff3b30'
            : '#ff9f1c'
          : isBaronBoss
            ? boss.phase === 2
              ? '#ffd100'
              : '#4cc9f0'
            : isFireBoss
              ? '#ff7b47'
              : boss.phase === 2
                ? '#ff4d94'
                : '#4de8ff';
      const fillCol = isMastermindBoss
        ? boss.phase === 2
          ? '#ff4d6d'
          : '#ffd100'
        : isKlausBoss
          ? boss.phase === 2
            ? '#ff3b30'
            : '#ff9f1c'
          : isBaronBoss
            ? boss.phase === 2
              ? '#ffd100'
              : '#1e90ff'
            : isFireBoss
              ? '#ff595e'
              : boss.phase === 2
                ? '#ff4d94'
                : '#4de8ff';
      ctx.fillStyle = 'rgba(8, 12, 24, 0.9)';
      ctx.fillRect(bx - 10, by - 14, bw + 20, 32);
      ctx.strokeStyle = frameCol;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx - 9.5, by - 13.5, bw + 19, 31);

      ctx.fillStyle =
        isMastermindBoss || isKlausBoss || isBaronBoss || isFireBoss
          ? '#ffe066'
          : boss.phase === 2
            ? '#ff85b3'
            : '#9ff7ff';
      ctx.font = 'bold 9.5px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(
        `${boss.name}${boss.phase === 2 ? ' // PHASE 2 OVERDRIVE' : ''}`,
        bx,
        by - 3
      );

      // Boss segmented bar + trail
      ctx.fillStyle = '#201226';
      ctx.fillRect(bx, by + 1, bw, 11);
      ctx.fillStyle = '#ffe599';
      ctx.fillRect(bx + 1, by + 2, Math.round((bw - 2) * Math.max(0, boss.displayHp / boss.maxHp)), 9);
      ctx.fillStyle = fillCol;
      ctx.fillRect(bx + 1, by + 2, Math.round((bw - 2) * Math.max(0, boss.hp / boss.maxHp)), 9);
      ctx.fillStyle = 'rgba(9,12,20,0.45)';
      for (let s = 1; s < 10; s++) ctx.fillRect(bx + Math.round((bw * s) / 10), by + 2, 1, 9);
    }

    // Dynamic Arcade "GO! >>>" Indicator (upper-right safe zone, cleanly ABOVE walkable asphalt!)
    if (showGoArrow) {
      const pulse = Math.floor(tick / 12) % 2 === 0;
      const slide = Math.sin(tick * 0.24) * 5;
      const gx = SCREEN_W - HUD_SAFE.SIDE - 4 + Math.round(slide);
      const gy = 74;
      ctx.save();
      ctx.fillStyle = 'rgba(10, 14, 28, 0.8)';
      ctx.fillRect(gx - 92, gy - 17, 94, 22);
      ctx.strokeStyle = pulse ? '#ffffff' : '#ffe066';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(gx - 92, gy - 17, 94, 22);
      ctx.font = 'bold 15px monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#090c14';
      ctx.fillText('GO! >>>', gx - 4, gy + 1);
      ctx.fillStyle = pulse ? '#ffffff' : '#ffe066';
      ctx.fillText('GO! >>>', gx - 5, gy);
      ctx.restore();
    }

    // Arena lock banner (cleanly positioned above combat lane)
    if (bannerTimer > 0 && bannerText) {
      const alpha = Math.min(1, bannerTimer / 20);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(9, 13, 26, 0.88)';
      ctx.fillRect(100, 62, SCREEN_W - 200, 28);
      ctx.strokeStyle = '#f5c242';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(100.5, 62.5, SCREEN_W - 201, 27);
      ctx.fillStyle = '#ffe066';
      ctx.font = 'bold 11.5px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(bannerText, SCREEN_W / 2, 80);
      ctx.restore();
    }
  }

  public drawTitleScreen(
    ctx: CanvasRenderingContext2D,
    tick: number,
    selectedIndex: number
  ): void {
    const bg = ctx.createLinearGradient(0, 0, 0, SCREEN_H);
    bg.addColorStop(0, '#080b18');
    bg.addColorStop(0.5, '#191434');
    bg.addColorStop(0.84, '#3d173f');
    bg.addColorStop(1, '#0e111c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    // Synth horizon perspective grid
    ctx.strokeStyle = 'rgba(92, 225, 230, 0.22)';
    ctx.lineWidth = 1;
    for (let y = 232; y < SCREEN_H; y += 18) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(SCREEN_W, y);
      ctx.stroke();
    }
    const gridOff = (tick * 1.6) % 52;
    for (let x = -52; x <= SCREEN_W + 52; x += 52) {
      ctx.beginPath();
      ctx.moveTo(SCREEN_W / 2 + (x - SCREEN_W / 2) * 0.2, 232);
      ctx.lineTo(x + gridOff - 26, SCREEN_H);
      ctx.stroke();
    }

    // Logo frame inside safe area
    ctx.fillStyle = 'rgba(245, 194, 66, 0.13)';
    ctx.fillRect(68, 18, SCREEN_W - 136, 82);
    ctx.strokeStyle = '#f5c242';
    ctx.lineWidth = 2;
    ctx.strokeRect(68, 18, SCREEN_W - 136, 82);

    ctx.textAlign = 'center';
    ctx.font = 'bold 42px monospace';
    ctx.fillStyle = '#d93848';
    ctx.fillText("BAD SCANDI'S", SCREEN_W / 2 + 3, 67);
    ctx.fillStyle = '#ffe066';
    ctx.fillText("BAD SCANDI'S", SCREEN_W / 2, 64);

    ctx.font = 'bold 10.5px monospace';
    ctx.fillStyle = '#5ce1e6';
    ctx.fillText('PORTLAND -> LONG ISLAND -> DENMARK -> GERMANY -> BARCELONA', SCREEN_W / 2, 90);

    // GDD Opening Hook
    ctx.font = 'bold 15px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('"ARE YOU BAD ENOUGH SCANDIS?"', SCREEN_W / 2, 124);

    ctx.font = '10px monospace';
    ctx.fillStyle = '#c5d4f0';
    ctx.fillText(
      'Evolve your Norse power each city — new locales, weather, enemies & bosses!',
      SCREEN_W / 2,
      142
    );

    const options = [
      'STAGE 1: PORTLAND (RAIN • BURNSIDE & PNW)',
      'STAGE 2: LONG ISLAND (SUNSET • LV2 AWAKENED)',
      'STAGE 3: DENMARK (AURORA • LV3 STORM-FORGED)',
      'STAGE 4: GERMANY (OKTOBERFEST • LV4 WARLORD)',
      'STAGE 5: BARCELONA (SUNRISE • LV5 FINALE)',
      'QUICK LAUNCH — E-BIKE JOUST DEMO',
    ];
    options.forEach((label, idx) => {
      const y = 166 + idx * 24;
      const active = idx === selectedIndex;
      const strokeCol =
        idx === 4
          ? '#ff5e78'
          : idx === 3
            ? '#d894ff'
            : idx === 2
              ? '#56e39f'
              : idx === 1
                ? '#ff9f1c'
                : '#ffe066';
      const fillBg =
        idx === 4
          ? 'rgba(255, 94, 120, 0.24)'
          : idx === 3
            ? 'rgba(216, 148, 255, 0.22)'
            : idx === 2
              ? 'rgba(86, 227, 159, 0.22)'
              : idx === 1
                ? 'rgba(255, 123, 71, 0.24)'
                : 'rgba(245, 194, 66, 0.2)';
      if (active) {
        ctx.fillStyle = fillBg;
        ctx.fillRect(96, y - 14, SCREEN_W - 192, 19);
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2;
        ctx.strokeRect(96, y - 14, SCREEN_W - 192, 19);
      }
      ctx.font = 'bold 11px monospace';
      ctx.fillStyle =
        active && Math.floor(tick / 16) % 2 === 0
          ? '#ffffff'
          : active
            ? strokeCol
            : '#8ea2c7';
      ctx.fillText(active ? `> ${label} <` : label, SCREEN_W / 2, y);
    });

    // Safe-area bottom control strip (ample side margins, zero clipping!)
    ctx.font = '9px monospace';
    ctx.fillStyle = '#97b0d6';
    ctx.fillText(
      'WASD: MOVE • J: PUNCH/KICK • HOLD J: CHARGE WEAPON • K: JUMP • L/U: SP SKILLS • I: DASH/ROLL • O: MAX SP',
      SCREEN_W / 2,
      SCREEN_H - HUD_SAFE.BOTTOM - 4
    );
  }

  public drawSelectScreen(
    ctx: CanvasRenderingContext2D,
    selectedHero: HeroId,
    playMode: PlayMode,
    tick: number
  ): void {
    ctx.fillStyle = '#0b0f1e';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    ctx.textAlign = 'center';
    ctx.font = 'bold 19px monospace';
    ctx.fillStyle = '#ffe066';
    ctx.fillText('CHOOSE YOUR SCANDI & CO-OP MODE', SCREEN_W / 2, 30);

    const cards: Array<{
      id: HeroId;
      x: number;
      title: string;
      sub: string;
      color: string;
      moves: string[];
    }> = [
      {
        id: 'odin',
        x: 24,
        title: "ODIN'S MARKSMAN",
        sub: 'TACTICAL STRIKER • DUAL BLASTERS',
        color: '#f5c242',
        moves: [
          'ATK (J): Jab -> Cross -> Kick -> Roundhouse',
          'HOLD J: Twin-Blaster Burst (Charged)',
          "FWD (L • 30 SP): Gungnir's Rail-Shot",
          'DEF (U • 35 SP): Bifrost Warp + Decoy',
          'OVR (O • 100 SP): Huginn & Muninn Ravens',
        ],
      },
      {
        id: 'ant',
        x: 332,
        title: 'EL MONSTRO',
        sub: 'HEAVY BRAWLER • WAR-AXE GUITAR',
        color: '#5ce1e6',
        moves: [
          'ATK (J): Jab -> Hook -> Boot -> Hammerfist',
          'HOLD J: Thunder-Axe Guitar Cleave (Charged)',
          "FWD (L • 30 SP): Mjolnir's Keg-Return",
          'DEF (U • 35 SP): Fimbulwinter Freeze Riff',
          'OVR (O • 100 SP): Jormungandr Lariat',
        ],
      },
    ];

    for (const c of cards) {
      const selected = selectedHero === c.id;
      ctx.fillStyle = selected ? 'rgba(28, 42, 74, 0.95)' : 'rgba(16, 22, 40, 0.74)';
      ctx.fillRect(c.x, 46, 284, 194);
      ctx.strokeStyle = selected ? c.color : '#2c3a5c';
      ctx.lineWidth = selected ? 2.5 : 1;
      ctx.strokeRect(c.x, 46, 284, 194);

      // Crisp 64x64 16-bit Arcade Portrait!
      const px = c.x + 12;
      const py = 58;
      this.drawHeroPortrait(ctx, c.id, px, py, 64, 64);
      ctx.strokeStyle = c.color;
      ctx.lineWidth = 2;
      ctx.strokeRect(px - 1, py - 1, 66, 66);

      ctx.textAlign = 'left';
      ctx.fillStyle = c.color;
      ctx.font = 'bold 14px monospace';
      ctx.fillText(c.title, c.x + 88, 76);
      ctx.fillStyle = '#c0d0eb';
      ctx.font = 'bold 9px monospace';
      ctx.fillText(c.sub, c.x + 88, 92);

      if (selected) {
        ctx.fillStyle = c.color;
        ctx.fillRect(c.x + 88, 102, 68, 17);
        ctx.fillStyle = '#090d1a';
        ctx.font = 'bold 9.5px monospace';
        ctx.fillText('P1 PICK', c.x + 98, 114);
      }

      ctx.fillStyle = '#e5eeff';
      ctx.font = '9.5px monospace';
      c.moves.forEach((m, idx) => {
        ctx.fillText(m, c.x + 12, 144 + idx * 19);
      });
    }

    const modes: Array<{ id: PlayMode; label: string }> = [
      { id: '1p_duo', label: '1P + AI BUDDY' },
      { id: '1p_solo', label: '1P SOLO' },
      { id: '2p_local', label: '2P LOCAL CO-OP' },
    ];
    ctx.textAlign = 'center';
    ctx.fillStyle = '#9db4d9';
    ctx.font = 'bold 9.5px monospace';
    ctx.fillText('UP / DOWN: CO-OP MODE  •  LEFT / RIGHT: PICK HERO  •  CLICK ANY CARD', SCREEN_W / 2, 260);

    modes.forEach((m, idx) => {
      const mx = 66 + idx * 176;
      const active = playMode === m.id;
      ctx.fillStyle = active ? '#283d66' : '#141b30';
      ctx.fillRect(mx, 270, 156, 30);
      ctx.strokeStyle = active ? '#ffe066' : '#33466b';
      ctx.lineWidth = active ? 2 : 1;
      ctx.strokeRect(mx, 270, 156, 30);
      ctx.fillStyle = active ? '#ffe066' : '#8aa0c4';
      ctx.font = 'bold 11.5px monospace';
      ctx.fillText(m.label, mx + 78, 289);
    });

    ctx.fillStyle = Math.floor(tick / 14) % 2 === 0 ? '#ffffff' : '#ffe066';
    ctx.font = 'bold 13.5px monospace';
    ctx.fillText('PRESS ENTER / J / START TO CONTINUE ->', SCREEN_W / 2, 334);
  }

  public drawControlsBriefScreen(
    ctx: CanvasRenderingContext2D,
    selectedHero: HeroId,
    playMode: PlayMode,
    stageNum: 1 | 2 | 3 | 4 | 5,
    isEBike: boolean,
    tick: number
  ): void {
    const bg = ctx.createLinearGradient(0, 0, 0, SCREEN_H);
    bg.addColorStop(0, '#080c1a');
    bg.addColorStop(1, '#121830');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    // Outer arcade cabinet frame
    ctx.strokeStyle = '#f5c242';
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 12, SCREEN_W - 32, SCREEN_H - 24);
    ctx.strokeStyle = 'rgba(92, 225, 230, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(20, 16, SCREEN_W - 40, SCREEN_H - 32);

    const stageNames: Record<1 | 2 | 3 | 4 | 5, string> = {
      1: 'STAGE 1: PORTLAND',
      2: 'STAGE 2: LONG ISLAND (LV2)',
      3: 'STAGE 3: DENMARK (LV3)',
      4: 'STAGE 4: GERMANY (LV4)',
      5: 'STAGE 5: BARCELONA (LV5 FINALE)',
    };
    const isOdin = selectedHero === 'odin';
    const heroCol = isOdin ? '#f5c242' : '#5ce1e6';

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('HOW TO BRAWL — QUICK KEY OVERVIEW', SCREEN_W / 2, 37);

    ctx.fillStyle = '#5ce1e6';
    ctx.font = 'bold 9.5px monospace';
    ctx.fillText(
      isEBike
        ? 'E-BIKE JOUST DEMO — ODIN SHOOTS, EL MONSTRO SWINGS!'
        : `${isOdin ? "ODIN'S MARKSMAN" : 'EL MONSTRO'}  •  ${stageNames[stageNum]}`,
      SCREEN_W / 2,
      53
    );

    // LEFT PANEL: P1 Core & Special Keycaps
    ctx.fillStyle = 'rgba(12, 18, 36, 0.92)';
    ctx.fillRect(28, 63, 286, 214);
    ctx.strokeStyle = '#334a73';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(28, 63, 286, 214);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 10px monospace';
    ctx.fillText('PLAYER 1 — KEYBOARD CONTROLS', 38, 79);

    const p1Rows: Array<[string, string, string]> = isEBike
      ? [
          ['W / S', 'Steer E-Bike Up / Down', '#dce8ff'],
          ['A / D', 'Move Left / Right', '#dce8ff'],
          ['J / Z', "Odin's Blaster Fire", '#ffe066'],
          ['K / X', "El Monstro's Axe Swing", '#5ce1e6'],
          ['L / U', 'Turbo Boost / Deflect', '#ff9f1c'],
          ['ESC / P', 'Pause Anytime', '#9eb8d9'],
        ]
      : [
          ['WASD', 'Move & Shift Depth Lanes', '#dce8ff'],
          ['J / Z', '4-Hit Hand-to-Hand Combo', '#ffffff'],
          ['HOLD J', 'Charge Signature Weapon (Free!)', '#ffe066'],
          ['K / X', 'Jump  •  K + J = Flying Kick', '#dce8ff'],
          ['L / C', 'Fwd Special (30 SP • Shield Break)', '#5ce1e6'],
          ['U / V', 'Def Special (35 SP • Crowd Escape)', '#5ce1e6'],
          ['I / SHFT', 'Dash / Suplex / Vertical Roll', '#ff9f1c'],
          ['O / SPC', 'Full Norse Overdrive (100 SP)', '#ff6b9d'],
        ];

    p1Rows.forEach(([keyLabel, desc, descCol], idx) => {
      const ry = 95 + idx * 23;
      // Beveled pixel keycap badge
      ctx.fillStyle = '#1f2c4a';
      ctx.fillRect(38, ry - 11, 64, 16);
      ctx.strokeStyle = '#6c88bd';
      ctx.lineWidth = 1;
      ctx.strokeRect(38.5, ry - 10.5, 63, 15);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(keyLabel, 70, ry);

      ctx.textAlign = 'left';
      ctx.fillStyle = descCol;
      ctx.font = '9px monospace';
      ctx.fillText(desc, 110, ry);
    });

    // RIGHT TOP PANEL: Picked Hero Signature Moves
    ctx.fillStyle = 'rgba(12, 18, 36, 0.92)';
    ctx.fillRect(326, 63, 286, 112);
    ctx.strokeStyle = heroCol;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(326, 63, 286, 112);

    this.drawHeroPortrait(ctx, selectedHero, 336, 73, 42, 42);
    ctx.strokeStyle = heroCol;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(335.5, 72.5, 43, 43);

    ctx.textAlign = 'left';
    ctx.fillStyle = heroCol;
    ctx.font = 'bold 11px monospace';
    ctx.fillText(isOdin ? "ODIN'S MARKSMAN KIT" : 'EL MONSTRO KIT', 388, 86);
    ctx.fillStyle = '#c5d4f0';
    ctx.font = '8.5px monospace';
    ctx.fillText(
      isOdin ? 'HOLD J: Twin-Blaster Burst' : 'HOLD J: Thunder-Axe Cleave',
      388,
      102
    );
    ctx.fillText(
      isOdin ? "L: Gungnir's Rail-Shot" : "L: Mjolnir's Keg-Return",
      388,
      115
    );
    ctx.fillText(
      isOdin ? 'U: Bifrost Warp + Decoy' : 'U: Fimbulwinter Freeze Riff',
      336,
      136
    );
    ctx.fillText(
      isOdin ? 'I: Sleipnir Slide   •  O: Twin Ravens' : 'I: Midgard Suplex  •  O: Lariat Spin',
      336,
      152
    );
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 8px monospace';
    ctx.fillText('TIP: Combos refill SP • Smash crates for beer!', 336, 167);

    // RIGHT BOTTOM PANEL: 2P Local Co-op & Gamepad Reference
    ctx.fillStyle = 'rgba(12, 18, 36, 0.92)';
    ctx.fillRect(326, 183, 286, 94);
    ctx.strokeStyle = playMode === '2p_local' ? '#5ce1e6' : '#334a73';
    ctx.lineWidth = playMode === '2p_local' ? 1.5 : 1;
    ctx.strokeRect(326, 183, 286, 94);

    ctx.fillStyle = '#5ce1e6';
    ctx.font = 'bold 9.5px monospace';
    ctx.fillText(
      playMode === '2p_local' ? 'PLAYER 2 (ACTIVE) & GAMEPADS' : 'GAMEPADS & 2P CO-OP',
      336,
      199
    );
    ctx.fillStyle = '#dce8ff';
    ctx.font = '8.5px monospace';
    ctx.fillText('Gamepad: Stick/D-Pad Move • X Atk (Hold=Chg)', 336, 216);
    ctx.fillText('         A Jump • B/Y SP • RB Dash • LB Ovr', 336, 230);
    ctx.fillStyle = playMode === '2p_local' ? '#ffe066' : '#9eb8d9';
    ctx.fillText('2P Keys: Arrows Move • Numpad 1-6 (or , . / ; \' RSh)', 336, 248);
    ctx.fillStyle = '#9eb8d9';
    ctx.fillText('Pause: ESC or P  •  Top Bar: SFX / CRT / Fullscreen', 336, 266);

    // BOTTOM LAUNCH BUTTON BAR
    const pulse = Math.floor(tick / 14) % 2 === 0;
    ctx.fillStyle = pulse ? 'rgba(245, 194, 66, 0.28)' : 'rgba(245, 194, 66, 0.14)';
    ctx.fillRect(114, 287, SCREEN_W - 228, 30);
    ctx.strokeStyle = pulse ? '#ffffff' : '#ffe066';
    ctx.lineWidth = 2;
    ctx.strokeRect(114, 287, SCREEN_W - 228, 30);

    ctx.textAlign = 'center';
    ctx.fillStyle = pulse ? '#ffffff' : '#ffe066';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('PRESS ENTER / J / SPACE OR CLICK TO BRAWL!', SCREEN_W / 2, 307);

    ctx.fillStyle = '#8fa6c9';
    ctx.font = '8.5px monospace';
    ctx.fillText('BACKSPACE: RETURN TO PREVIOUS SCREEN', SCREEN_W / 2, 333);
  }

  public drawOverlayScreen(
    ctx: CanvasRenderingContext2D,
    title: string,
    subtitle: string,
    lines: string[],
    prompt: string,
    accent: string
  ): void {
    ctx.fillStyle = 'rgba(7, 10, 20, 0.86)';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(72, 48, SCREEN_W - 144, SCREEN_H - 96);

    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = 'bold 26px monospace';
    ctx.fillText(title, SCREEN_W / 2, 98);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(subtitle, SCREEN_W / 2, 126);

    ctx.fillStyle = '#c8d9f5';
    ctx.font = '11.5px monospace';
    lines.forEach((line, idx) => {
      ctx.fillText(line, SCREEN_W / 2, 162 + idx * 24);
    });

    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(prompt, SCREEN_W / 2, SCREEN_H - 72);
  }
}
