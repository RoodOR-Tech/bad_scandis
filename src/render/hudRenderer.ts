import { MAX_OVERDRIVE, SCREEN_H, SCREEN_W } from '../engine/constants';
import { EnemyEntity, HeroEntity, HeroId, PlayMode } from '../engine/types';

/**
 * Renders 1980s/16-bit arcade HUD, Boss HP Bar, GO! arrows, Title Screen,
 * Character/Mode Select, Pause Overlay, Stage Clear, and Game Over screens.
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

    // Crisp procedural likeness fallback while image loads
    ctx.fillStyle = '#151c33';
    ctx.fillRect(x, y, w, h);
    const cx = x + Math.floor(w / 2);
    const cy = y + Math.floor(h / 2);
    ctx.fillStyle = '#f2c19c';
    ctx.fillRect(cx - 6, cy - 5, 12, 12);
    if (heroId === 'odin') {
      ctx.fillStyle = '#3b2416';
      ctx.fillRect(cx - 7, cy - 8, 14, 5);
      ctx.fillRect(cx - 6, cy + 3, 12, 5); // beard
      ctx.fillStyle = '#181a24';
      ctx.fillRect(cx - 5, cy - 2, 10, 4); // glasses
      ctx.fillStyle = '#d8f3ff';
      ctx.fillRect(cx - 4, cy - 1, 3, 2);
      ctx.fillRect(cx + 1, cy - 1, 3, 2);
    } else {
      ctx.fillStyle = '#16171f';
      ctx.fillRect(cx - 7, cy - 8, 14, 5); // sleek side-part hair
      ctx.fillStyle = '#241812';
      ctx.fillRect(cx - 3, cy - 1, 2, 2);
      ctx.fillRect(cx + 2, cy - 1, 2, 2);
    }
  }

  public drawStageHud(
    ctx: CanvasRenderingContext2D,
    heroes: HeroEntity[],
    boss: EnemyEntity | undefined,
    zoneLabel: string,
    showGoArrow: boolean,
    bannerText: string,
    bannerTimer: number,
    tick: number
  ): void {
    // Top translucent arcade HUD bar
    ctx.fillStyle = 'rgba(8, 11, 22, 0.78)';
    ctx.fillRect(0, 0, SCREEN_W, 38);
    ctx.fillStyle = 'rgba(92, 225, 230, 0.35)';
    ctx.fillRect(0, 38, SCREEN_W, 1);

    heroes.forEach((hero, idx) => {
      const left = idx === 0 ? 8 : SCREEN_W - 182;
      const accent = hero.heroId === 'odin' ? '#f5c242' : '#5ce1e6';

      // Portrait badge (custom 16-bit portrait!)
      this.drawHeroPortrait(ctx, hero.heroId, left + 1, 5, 26, 28);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(left + 0.5, 4.5, 27, 29);

      // Name + Lives + AI tag + Score
      const tx = left + 33;
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = accent;
      const tag = hero.isAI ? ' [AI]' : ` P${idx + 1}`;
      ctx.fillText(`${hero.heroId === 'odin' ? "ODIN'S MARKSMAN" : 'ANT'}${tag}`, tx, 11);

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'right';
      ctx.fillText(`${hero.score.toString().padStart(6, '0')}`, left + 174, 11);

      // HP Bar
      const barW = 112;
      ctx.fillStyle = '#201828';
      ctx.fillRect(tx, 14, barW, 8);
      const hpRatio = Math.max(0, hero.hp / hero.maxHp);
      ctx.fillStyle = hpRatio > 0.35 ? '#35d07f' : hpRatio > 0.18 ? '#f5c242' : '#ff4d6d';
      ctx.fillRect(tx + 1, 15, Math.round((barW - 2) * hpRatio), 6);

      // Lives pips
      ctx.fillStyle = '#ffe066';
      ctx.textAlign = 'left';
      ctx.font = 'bold 8px monospace';
      ctx.fillText(`x${hero.lives}`, tx + barW + 4, 21);

      // Overdrive meter bar
      ctx.fillStyle = '#161f38';
      ctx.fillRect(tx, 25, barW, 6);
      const ovRatio = Math.min(1, hero.overdrive / MAX_OVERDRIVE);
      const ovFull = hero.overdrive >= MAX_OVERDRIVE;
      const pulse = ovFull && Math.floor(tick / 6) % 2 === 0;
      ctx.fillStyle = pulse ? '#ffffff' : ovFull ? '#ff4d8d' : '#5ce1e6';
      ctx.fillRect(tx + 1, 26, Math.round((barW - 2) * ovRatio), 4);
      ctx.fillStyle = ovFull ? '#ffe066' : '#8aa2c8';
      ctx.font = 'bold 6px monospace';
      ctx.fillText(ovFull ? 'OVR READY!' : 'OVR', tx + barW + 4, 30);

      // Combo counter badge!
      if (hero.comboCount >= 2) {
        ctx.save();
        ctx.fillStyle = '#ffe066';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = idx === 0 ? 'left' : 'right';
        ctx.fillText(
          `${hero.comboCount} HIT COMBO!`,
          idx === 0 ? 12 : SCREEN_W - 12,
          54
        );
        ctx.restore();
      }
    });

    // Center stage zone indicator
    ctx.fillStyle = '#d6e4ff';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('STAGE 1: PORTLAND', SCREEN_W / 2, 13);
    ctx.fillStyle = '#5ce1e6';
    ctx.fillText(zoneLabel, SCREEN_W / 2, 23);

    // Boss HP Bar at bottom of screen!
    if (boss && boss.state !== 'dead') {
      const bw = 290;
      const bx = Math.round((SCREEN_W - bw) / 2);
      const by = SCREEN_H - 22;
      ctx.fillStyle = 'rgba(10, 14, 28, 0.88)';
      ctx.fillRect(bx - 6, by - 12, bw + 12, 26);
      ctx.strokeStyle = boss.phase === 2 ? '#ff4d94' : '#4de8ff';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx - 5.5, by - 11.5, bw + 11, 25);

      ctx.fillStyle = boss.phase === 2 ? '#ff85b3' : '#9ff7ff';
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(
        `${boss.name}${boss.phase === 2 ? ' // PHASE 2 OVERDRIVE' : ''}`,
        bx,
        by - 3
      );

      ctx.fillStyle = '#241428';
      ctx.fillRect(bx, by + 1, bw, 9);
      const ratio = Math.max(0, boss.hp / boss.maxHp);
      ctx.fillStyle = boss.phase === 2 ? '#ff4d94' : '#4de8ff';
      ctx.fillRect(bx + 1, by + 2, Math.round((bw - 2) * ratio), 7);
    }

    // Classic Arcade Flashing "GO! ->" arrow when camera can advance
    if (showGoArrow && Math.floor(tick / 14) % 2 === 0) {
      ctx.save();
      ctx.fillStyle = '#ffe066';
      ctx.strokeStyle = '#141826';
      ctx.lineWidth = 3;
      ctx.font = 'bold 16px monospace';
      ctx.textAlign = 'right';
      ctx.strokeText('GO! >>>', SCREEN_W - 14, 72);
      ctx.fillText('GO! >>>', SCREEN_W - 14, 72);
      ctx.restore();
    }

    // Arena banner slide-in
    if (bannerTimer > 0 && bannerText) {
      const alpha = Math.min(1, bannerTimer / 20);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(10, 14, 28, 0.86)';
      ctx.fillRect(70, 56, SCREEN_W - 140, 24);
      ctx.strokeStyle = '#f5c242';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(70.5, 56.5, SCREEN_W - 141, 23);
      ctx.fillStyle = '#ffe066';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(bannerText, SCREEN_W / 2, 72);
      ctx.restore();
    }
  }

  public drawTitleScreen(
    ctx: CanvasRenderingContext2D,
    tick: number,
    selectedIndex: number
  ): void {
    // Dramatic 80s arcade sunset/storm skyline backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, SCREEN_H);
    bg.addColorStop(0, '#090d1c');
    bg.addColorStop(0.5, '#191433');
    bg.addColorStop(0.85, '#3b183d');
    bg.addColorStop(1, '#10131e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    // Synth grid horizon
    ctx.strokeStyle = 'rgba(92, 225, 230, 0.22)';
    ctx.lineWidth = 1;
    for (let y = 175; y < SCREEN_H; y += 14) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(SCREEN_W, y);
      ctx.stroke();
    }
    const gridOff = (tick * 1.4) % 40;
    for (let x = -40; x <= SCREEN_W + 40; x += 40) {
      ctx.beginPath();
      ctx.moveTo(SCREEN_W / 2 + (x - SCREEN_W / 2) * 0.2, 175);
      ctx.lineTo(x + gridOff - 20, SCREEN_H);
      ctx.stroke();
    }

    // Norse lightning runes accent
    ctx.fillStyle = 'rgba(245, 194, 66, 0.14)';
    ctx.fillRect(46, 26, SCREEN_W - 92, 68);
    ctx.strokeStyle = '#f5c242';
    ctx.lineWidth = 2;
    ctx.strokeRect(46, 26, SCREEN_W - 92, 68);

    // Title Logo: BAD SCANDI'S
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px monospace';
    ctx.fillStyle = '#d93848';
    ctx.fillText("BAD SCANDI'S", SCREEN_W / 2 + 3, 66);
    ctx.fillStyle = '#ffe066';
    ctx.fillText("BAD SCANDI'S", SCREEN_W / 2, 63);

    ctx.font = 'bold 9px monospace';
    ctx.fillStyle = '#5ce1e6';
    ctx.fillText('PORTLAND -> LONG ISLAND -> DENMARK -> GERMANY -> BARCELONA', SCREEN_W / 2, 83);

    // GDD Opening Hook!
    ctx.font = 'bold 13px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('"ARE YOU BAD ENOUGH SCANDIS?"', SCREEN_W / 2, 118);

    ctx.font = '9px monospace';
    ctx.fillStyle = '#c5d4f0';
    ctx.fillText(
      'The Syndicate of Mild Inconvenience stole the package. Skip happy hour. Brawl Europe.',
      SCREEN_W / 2,
      136
    );

    // Menu options
    const options = [
      '[ PRESS START ] — STAGE 1: PORTLAND',
      'QUICK LAUNCH — E-BIKE JOUST DEMO',
    ];
    options.forEach((label, idx) => {
      const y = 176 + idx * 24;
      const active = idx === selectedIndex;
      if (active) {
        ctx.fillStyle = 'rgba(245, 194, 66, 0.2)';
        ctx.fillRect(102, y - 13, SCREEN_W - 204, 18);
        ctx.strokeStyle = '#ffe066';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(102, y - 13, SCREEN_W - 204, 18);
      }
      ctx.font = 'bold 11px monospace';
      ctx.fillStyle =
        active && Math.floor(tick / 16) % 2 === 0
          ? '#ffffff'
          : active
            ? '#ffe066'
            : '#8ea2c7';
      ctx.fillText(active ? `> ${label} <` : label, SCREEN_W / 2, y);
    });

    ctx.font = '7px monospace';
    ctx.fillStyle = '#8aa2c8';
    ctx.fillText(
      'WASD/ARROWS: MOVE  •  J/Z: ATK  •  K/X: JUMP  •  L/C & U/V: NORSE SPECIALS  •  I: DASH  •  O: OVR',
      SCREEN_W / 2,
      SCREEN_H - 10
    );
  }

  public drawSelectScreen(
    ctx: CanvasRenderingContext2D,
    selectedHero: HeroId,
    playMode: PlayMode,
    tick: number
  ): void {
    ctx.fillStyle = '#0c1020';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    ctx.textAlign = 'center';
    ctx.font = 'bold 15px monospace';
    ctx.fillStyle = '#ffe066';
    ctx.fillText('CHOOSE YOUR SCANDI & CO-OP MODE', SCREEN_W / 2, 24);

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
        x: 20,
        title: "ODIN'S MARKSMAN",
        sub: '6\'0" 200 LB • GUNSLINGER',
        color: '#f5c242',
        moves: [
          'ATK: Dual Retro-Arcade Blasters',
          "FWD (L): Gungnir's Rail-Shot",
          'DEF (U): Bifrost Warp + Decoy',
          'DSH (I): Sleipnir Slide Shot',
          'OVR (O): Huginn & Muninn Ravens',
        ],
      },
      {
        id: 'ant',
        x: 248,
        title: 'ANT (EL MONSTRO)',
        sub: '5\'10" 200 LB • WEAPON MASTER',
        color: '#5ce1e6',
        moves: [
          'ATK: Heavy Brawler + Axe Guitar',
          "FWD (L): Mjolnir's Keg-Return",
          'DEF (U): Fimbulwinter Freeze Riff',
          'DSH (I): Midgard Suplex Slam!',
          'OVR (O): Jormungandr Lariat',
        ],
      },
    ];

    for (const c of cards) {
      const selected = selectedHero === c.id;
      ctx.fillStyle = selected ? 'rgba(30, 44, 78, 0.94)' : 'rgba(18, 24, 42, 0.72)';
      ctx.fillRect(c.x, 36, 212, 142);
      ctx.strokeStyle = selected ? c.color : '#2c3a5c';
      ctx.lineWidth = selected ? 2.5 : 1;
      ctx.strokeRect(c.x, 36, 212, 142);

      // 16-bit Character Select Portrait!
      const px = c.x + 8;
      const py = 44;
      this.drawHeroPortrait(ctx, c.id, px, py, 48, 48);
      ctx.strokeStyle = c.color;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px - 0.5, py - 0.5, 49, 49);

      // Header beside portrait
      ctx.textAlign = 'left';
      ctx.fillStyle = c.color;
      ctx.font = 'bold 11px monospace';
      ctx.fillText(c.title, c.x + 64, 57);
      ctx.fillStyle = '#c0d0eb';
      ctx.font = 'bold 7px monospace';
      ctx.fillText(c.sub, c.x + 64, 69);

      if (selected) {
        ctx.fillStyle = c.color;
        ctx.fillRect(c.x + 64, 76, 52, 13);
        ctx.fillStyle = '#090d1a';
        ctx.font = 'bold 7.5px monospace';
        ctx.fillText('P1 PICK', c.x + 71, 85);
      }

      // Move kit list below portrait
      ctx.fillStyle = '#e5eeff';
      ctx.font = '7.5px monospace';
      c.moves.forEach((m, idx) => {
        ctx.fillText(m, c.x + 10, 107 + idx * 14);
      });
    }

    // Play Mode selector strip
    const modes: Array<{ id: PlayMode; label: string }> = [
      { id: '1p_duo', label: '1P + AI BUDDY' },
      { id: '1p_solo', label: '1P SOLO' },
      { id: '2p_local', label: '2P LOCAL CO-OP' },
    ];
    ctx.textAlign = 'center';
    ctx.fillStyle = '#9db4d9';
    ctx.font = 'bold 8px monospace';
    ctx.fillText('UP / DOWN TO SWITCH CO-OP MODE  •  LEFT / RIGHT TO PICK HERO', SCREEN_W / 2, 194);

    modes.forEach((m, idx) => {
      const mx = 46 + idx * 134;
      const active = playMode === m.id;
      ctx.fillStyle = active ? '#283d66' : '#141b30';
      ctx.fillRect(mx, 202, 122, 22);
      ctx.strokeStyle = active ? '#ffe066' : '#33466b';
      ctx.lineWidth = active ? 2 : 1;
      ctx.strokeRect(mx, 202, 122, 22);
      ctx.fillStyle = active ? '#ffe066' : '#8aa0c4';
      ctx.font = 'bold 9px monospace';
      ctx.fillText(m.label, mx + 61, 216);
    });

    ctx.fillStyle = Math.floor(tick / 14) % 2 === 0 ? '#ffffff' : '#ffe066';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('PRESS ENTER / J / START TO HIT BURNSIDE STREET!', SCREEN_W / 2, 250);
  }

  public drawOverlayScreen(
    ctx: CanvasRenderingContext2D,
    title: string,
    subtitle: string,
    lines: string[],
    prompt: string,
    accent: string
  ): void {
    ctx.fillStyle = 'rgba(7, 10, 20, 0.84)';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(58, 36, SCREEN_W - 116, SCREEN_H - 72);

    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = 'bold 20px monospace';
    ctx.fillText(title, SCREEN_W / 2, 74);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px monospace';
    ctx.fillText(subtitle, SCREEN_W / 2, 96);

    ctx.fillStyle = '#c8d9f5';
    ctx.font = '9px monospace';
    lines.forEach((line, idx) => {
      ctx.fillText(line, SCREEN_W / 2, 124 + idx * 18);
    });

    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 10px monospace';
    ctx.fillText(prompt, SCREEN_W / 2, SCREEN_H - 54);
  }
}
