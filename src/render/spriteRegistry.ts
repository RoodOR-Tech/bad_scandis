import { EnemyEntity, EnemyKind, HeroEntity, HeroId } from '../engine/types';

/**
 * Hi-Bit Packed Sprite Atlas Registry (v0.4 PC Pixel Art Upgrade)
 *
 * Hero 5x4 (640x512, 128x128 cells, pivot 64, 122) Frame Index Map:
 *  0: idle_0           1: idle_1
 *  2: walk_0           3: walk_1           4: walk_2           5: walk_3
 *  6: attack1 (jab)    7: attack2 (cross)  8: attack3 (kick)   9: attack4 (finisher)
 * 10: air_attack      11: dash            12: charge_hold     13: charge_attack
 * 14: fwd_special     15: def_special     16: hurt            17: knockdown (prone)
 * 18: overdrive / weapon flair
 *
 * Enemy 4x2 Atlases (128x128 standard, 160x160 Sub-Zero Cyclist Boss):
 *  - hipster_ninja_atlas.png      (0:idle, 1-2:walk, 3:windup, 4:slash, 5:hurt, 6:kd, 7:getup)
 *  - aggressive_barista_atlas.png (0:shield_idle, 1-2:shield_walk, 3:unshielded, 4:throw, 5:hurt, 6:kd, 7:bash)
 *  - unicycle_bruiser_atlas.png   (0-1:ride, 2:ram, 3:foot_idle, 4:foot_walk, 5:punch, 6:hurt, 7:kd)
 *  - subzero_cyclist_atlas.png    (0:cruise, 1:wheelie, 2:charge, 3:windup, 4:throw, 5:overdrive, 6:hurt, 7:crashed)
 */

export interface SpriteSheetDef {
  image: HTMLImageElement;
  frameWidth: number;
  frameHeight: number;
  cols: number;
  pivotX: number;
  pivotY: number;
  animations: Record<string, { row: number; frames: number; fps: number }>;
}

export interface HeroPoseFrame {
  frameIndex: number;
  offsetX: number;
  offsetY: number;
  scaleX: number;
  scaleY: number;
  rotation: number;
  flipX: 1 | -1;
}

interface EnemyAtlasMeta {
  image: HTMLImageElement;
  cellW: number;
  cellH: number;
  cols: number;
  pivotX: number;
  pivotY: number;
}

export class SpriteSheetRegistry {
  private sheets = new Map<string, SpriteSheetDef>();
  private heroAtlases = new Map<HeroId, HTMLImageElement>();
  private heroReady = new Set<HeroId>();
  private heroTier2Atlases = new Map<HeroId, HTMLImageElement>();
  private heroTier2Ready = new Set<HeroId>();
  private heroTier3Atlases = new Map<HeroId, HTMLImageElement>();
  private heroTier3Ready = new Set<HeroId>();
  private heroTier4Atlases = new Map<HeroId, HTMLImageElement>();
  private heroTier4Ready = new Set<HeroId>();
  private heroTier5Atlases = new Map<HeroId, HTMLImageElement>();
  private heroTier5Ready = new Set<HeroId>();
  private enemyAtlases = new Map<EnemyKind, EnemyAtlasMeta>();
  private enemyReady = new Set<EnemyKind>();
  private flashCanvas: HTMLCanvasElement | null = null;
  private flashCtx: CanvasRenderingContext2D | null = null;

  constructor() {
    this.preloadHeroAtlases();
    this.preloadEnemyAtlases();
  }

  private preloadHeroAtlases(): void {
    if (typeof Image === 'undefined') return;
    const entries: Array<[HeroId, string, string, string, string, string]> = [
      [
        'odin',
        './sprites/odin_atlas.png',
        './sprites/odin_tier2_atlas.png',
        './sprites/odin_tier3_atlas.png',
        './sprites/odin_tier4_atlas.png',
        './sprites/odin_tier5_atlas.png',
      ],
      [
        'ant',
        './sprites/ant_atlas.png',
        './sprites/ant_tier2_atlas.png',
        './sprites/ant_tier3_atlas.png',
        './sprites/ant_tier4_atlas.png',
        './sprites/ant_tier5_atlas.png',
      ],
    ];
    for (const [id, url1, url2, url3, url4, url5] of entries) {
      const img1 = new Image();
      img1.onload = () => {
        if (img1.naturalWidth > 0 && img1.naturalHeight > 0) this.heroReady.add(id);
      };
      img1.src = url1;
      this.heroAtlases.set(id, img1);

      const img2 = new Image();
      img2.onload = () => {
        if (img2.naturalWidth > 0 && img2.naturalHeight > 0) this.heroTier2Ready.add(id);
      };
      img2.src = url2;
      this.heroTier2Atlases.set(id, img2);

      const img3 = new Image();
      img3.onload = () => {
        if (img3.naturalWidth > 0 && img3.naturalHeight > 0) this.heroTier3Ready.add(id);
      };
      img3.src = url3;
      this.heroTier3Atlases.set(id, img3);

      const img4 = new Image();
      img4.onload = () => {
        if (img4.naturalWidth > 0 && img4.naturalHeight > 0) this.heroTier4Ready.add(id);
      };
      img4.src = url4;
      this.heroTier4Atlases.set(id, img4);

      const img5 = new Image();
      img5.onload = () => {
        if (img5.naturalWidth > 0 && img5.naturalHeight > 0) this.heroTier5Ready.add(id);
      };
      img5.src = url5;
      this.heroTier5Atlases.set(id, img5);
    }
  }

  private preloadEnemyAtlases(): void {
    if (typeof Image === 'undefined') return;
    const entries: Array<[EnemyKind, string, number, number, number, number]> = [
      ['hipster_ninja', './sprites/hipster_ninja_atlas.png', 128, 128, 64, 122],
      ['aggressive_barista', './sprites/aggressive_barista_atlas.png', 128, 128, 64, 122],
      ['unicycle_bruiser', './sprites/unicycle_bruiser_atlas.png', 128, 128, 64, 122],
      ['subzero_cyclist', './sprites/subzero_cyclist_atlas.png', 160, 160, 80, 152],
      ['tracksuit_goon', './sprites/tracksuit_goon_atlas.png', 128, 128, 64, 122],
      ['dive_seagull', './sprites/dive_seagull_atlas.png', 128, 128, 64, 112],
      ['bouncer_bruiser', './sprites/bouncer_bruiser_atlas.png', 128, 128, 64, 122],
      ['big_tony', './sprites/big_tony_atlas.png', 160, 160, 80, 152],
      ['hygge_assassin', './sprites/hygge_assassin_atlas.png', 128, 128, 64, 122],
      ['viking_cosplayer', './sprites/viking_cosplayer_atlas.png', 128, 128, 64, 122],
      ['minimalist_thug', './sprites/minimalist_thug_atlas.png', 128, 128, 64, 122],
      ['baron_flatpack', './sprites/baron_flatpack_atlas.png', 160, 160, 80, 152],
      ['bavarian_bouncer', './sprites/bavarian_bouncer_atlas.png', 128, 128, 64, 122],
      ['techno_raver', './sprites/techno_raver_atlas.png', 128, 128, 64, 122],
      ['pretzel_knight', './sprites/pretzel_knight_atlas.png', 128, 128, 64, 122],
      ['mecha_klaus', './sprites/mecha_klaus_atlas.png', 160, 160, 80, 152],
      ['tapas_chef', './sprites/tapas_chef_atlas.png', 128, 128, 64, 122],
      ['flamenco_duelist', './sprites/flamenco_duelist_atlas.png', 128, 128, 64, 122],
      ['mosaic_golem', './sprites/mosaic_golem_atlas.png', 128, 128, 64, 122],
      ['mastermind_boss', './sprites/mastermind_boss_atlas.png', 160, 160, 80, 152],
    ];
    for (const [kind, url, cellW, cellH, pivotX, pivotY] of entries) {
      const img = new Image();
      img.onload = () => {
        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
          this.enemyReady.add(kind);
        }
      };
      img.src = url;
      this.enemyAtlases.set(kind, { image: img, cellW, cellH, cols: 4, pivotX, pivotY });
    }
  }

  private getHeroAtlasImage(hero: HeroEntity): HTMLImageElement | null {
    if (hero.evolutionTier >= 5) {
      const t5 = this.heroTier5Atlases.get(hero.heroId);
      if (t5 && (this.heroTier5Ready.has(hero.heroId) || (t5.complete && t5.naturalWidth > 0))) {
        return t5;
      }
    }
    if (hero.evolutionTier >= 4) {
      const t4 = this.heroTier4Atlases.get(hero.heroId);
      if (t4 && (this.heroTier4Ready.has(hero.heroId) || (t4.complete && t4.naturalWidth > 0))) {
        return t4;
      }
    }
    if (hero.evolutionTier >= 3) {
      const t3 = this.heroTier3Atlases.get(hero.heroId);
      if (t3 && (this.heroTier3Ready.has(hero.heroId) || (t3.complete && t3.naturalWidth > 0))) {
        return t3;
      }
    }
    if (hero.evolutionTier >= 2) {
      const t2 = this.heroTier2Atlases.get(hero.heroId);
      if (t2 && (this.heroTier2Ready.has(hero.heroId) || (t2.complete && t2.naturalWidth > 0))) {
        return t2;
      }
    }
    const t1 = this.heroAtlases.get(hero.heroId);
    if (t1 && (this.heroReady.has(hero.heroId) || (t1.complete && t1.naturalWidth > 0))) {
      return t1;
    }
    return null;
  }

  public isHeroAtlasReady(heroId: HeroId): boolean {
    const img = this.heroAtlases.get(heroId);
    return Boolean(img && (this.heroReady.has(heroId) || (img.complete && img.naturalWidth > 0)));
  }

  public isEnemyAtlasReady(kind: EnemyKind): boolean {
    const meta = this.enemyAtlases.get(kind);
    return Boolean(
      meta && (this.enemyReady.has(kind) || (meta.image.complete && meta.image.naturalWidth > 0))
    );
  }

  public async registerSheet(
    key: string,
    url: string,
    frameWidth: number,
    frameHeight: number,
    animations: Record<string, { row: number; frames: number; fps: number }>
  ): Promise<void> {
    const img = new Image();
    img.src = url;
    await img.decode();
    this.sheets.set(key, {
      image: img,
      frameWidth,
      frameHeight,
      cols: Math.max(1, Math.floor(img.naturalWidth / frameWidth)),
      pivotX: frameWidth / 2,
      pivotY: frameHeight,
      animations,
    });
  }

  public get(key: string): SpriteSheetDef | undefined {
    return this.sheets.get(key);
  }

  public drawIfRegistered(
    ctx: CanvasRenderingContext2D,
    key: string,
    animName: string,
    frameTick: number,
    x: number,
    y: number,
    facing: 1 | -1
  ): boolean {
    const sheet = this.sheets.get(key);
    if (!sheet) return false;
    const anim = sheet.animations[animName] ?? sheet.animations['idle'];
    if (!anim) return false;

    const frameIdx = Math.floor((frameTick * anim.fps) / 60) % anim.frames;
    const sx = frameIdx * sheet.frameWidth;
    const sy = anim.row * sheet.frameHeight;

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(facing, 1);
    ctx.drawImage(
      sheet.image,
      sx,
      sy,
      sheet.frameWidth,
      sheet.frameHeight,
      -sheet.pivotX,
      -sheet.pivotY,
      sheet.frameWidth,
      sheet.frameHeight
    );
    ctx.restore();
    return true;
  }

  /**
   * Computes the exact Hi-Bit atlas cell index plus arcade secondary motion
   * (breathing, windup anticipation, forward lunge, cleave arc rotation, spin-roll).
   */
  public resolveHeroPose(hero: HeroEntity, tick: number): HeroPoseFrame {
    const isOdin = hero.heroId === 'odin';
    const dur = Math.max(1, hero.actionDuration);
    const prog = Math.min(1, hero.actionFrame / dur);

    let frameIndex = 0;
    let offsetX = 0;
    let offsetY = 0;
    let scaleX = 1;
    let scaleY = 1;
    let rotation = 0;
    let flipX: 1 | -1 = hero.facing;

    // Spin rapidly during El Monstro's Jörmungandr Lariat Overdrive
    if (hero.lariatTimer > 0) {
      frameIndex = 18;
      flipX = Math.floor(tick / 3) % 2 === 0 ? 1 : -1;
      offsetY = Math.sin(tick * 0.6) * 2;
      return { frameIndex, offsetX, offsetY, scaleX, scaleY, rotation, flipX };
    }

    switch (hero.action) {
      case 'idle': {
        // Hold-to-charge switches cleanly into signature weapon-ready stance!
        if (hero.chargeFrames > 14) {
          frameIndex = 12;
          const pulse = hero.chargeReady ? Math.sin(tick * 0.5) * 0.025 : 0;
          scaleX = 1 + pulse;
          scaleY = 1 - pulse;
        } else if (hero.idleFrames > 150 && Math.floor(hero.idleFrames / 24) % 3 !== 0) {
          // Expressive arcade idle flair (Odin draws blasters / El Monstro hefts War-Axe Guitar)
          frameIndex = isOdin ? 18 : 12;
          offsetY = Math.sin(tick * 0.22) * 1.5;
        } else {
          // Smooth 2-pose breathing guard with subtle arcade squash-stretch
          const breathCycle = Math.floor(tick / 16) % 4;
          frameIndex = breathCycle === 1 || breathCycle === 2 ? 1 : 0;
          const b = Math.sin(tick * 0.14);
          scaleX = 1 - b * 0.014;
          scaleY = 1 + b * 0.018;
        }
        break;
      }

      case 'walk': {
        // Smooth 4-keyframe heel-to-toe arcade walk cycle (~9.2 fps)
        const walkFrames = [2, 3, 4, 5];
        const step = Math.floor(tick * 0.155) % 4;
        frameIndex = hero.chargeFrames > 22 && step % 2 === 0 ? 12 : walkFrames[step];
        // Subtle stride bob on passing frames (1 & 3)
        offsetY = step === 1 || step === 3 ? -2 : 0;
        break;
      }

      case 'jump': {
        frameIndex = hero.vz > 0 ? 2 : 4;
        rotation = hero.vz > 0 ? -0.07 : 0.08;
        scaleY = hero.vz > 2 ? 1.04 : 0.98;
        scaleX = hero.vz > 2 ? 0.97 : 1.02;
        break;
      }

      case 'attack1': {
        // Crisp Jab: 2f windup -> snappy jab lunge -> recovery
        if (hero.actionFrame < 2) {
          frameIndex = 1;
          offsetX = -3;
        } else {
          frameIndex = 6;
          offsetX = hero.actionFrame < 7 ? 7 : 3;
          scaleX = hero.actionFrame < 5 ? 1.05 : 1;
        }
        break;
      }

      case 'attack2': {
        // Turning Cross / Body Hook
        if (hero.actionFrame < 2) {
          frameIndex = 1;
          offsetX = -4;
        } else {
          frameIndex = 7;
          offsetX = hero.actionFrame < 8 ? 9 : 4;
          scaleX = hero.actionFrame < 6 ? 1.06 : 1;
        }
        break;
      }

      case 'attack3': {
        // Snap Front Kick / Heavy Boot Kick
        if (hero.actionFrame < 3) {
          frameIndex = 1;
          offsetX = -3;
        } else {
          frameIndex = 8;
          offsetX = hero.actionFrame < 10 ? 8 : 3;
        }
        break;
      }

      case 'attack4': {
        // Finisher: Odin Spinning Roundhouse / El Monstro Overhead Hammerfist Slam
        if (hero.actionFrame < 3) {
          frameIndex = isOdin ? 1 : 9;
          offsetX = -5;
          offsetY = isOdin ? 0 : -4;
        } else {
          frameIndex = 9;
          offsetX = hero.actionFrame < 13 ? 11 : 4;
          if (!isOdin && hero.actionFrame >= 6) {
            rotation = 0.22;
            offsetY = 3;
            scaleY = 0.94;
            scaleX = 1.06;
          }
        }
        break;
      }

      case 'air_attack': {
        frameIndex = 10;
        offsetX = 4;
        break;
      }

      case 'dash': {
        frameIndex = 11;
        offsetX = 6;
        break;
      }

      case 'evade_roll': {
        frameIndex = 15;
        offsetY = -28;
        rotation = prog * Math.PI * 2;
        break;
      }

      case 'charge_attack': {
        if (isOdin) {
          // Odin's Twin-Blaster Burst: rapid recoil kick on each of the 3 shots!
          frameIndex = hero.actionFrame < 2 ? 12 : 13;
          const recoil =
            Math.abs(hero.actionFrame - 4) <= 1 ||
            Math.abs(hero.actionFrame - 9) <= 1 ||
            Math.abs(hero.actionFrame - 14) <= 1;
          offsetX = recoil ? -5 : 4;
        } else {
          // El Monstro's Thunder-Axe Guitar Cleave: overhead windup -> violent downward cleave arc!
          frameIndex = 13;
          if (hero.actionFrame < 4) {
            rotation = -0.26;
            offsetX = -6;
            offsetY = -5;
          } else if (hero.actionFrame < 13) {
            const cleaveT = (hero.actionFrame - 4) / 8;
            rotation = -0.24 + cleaveT * 0.62;
            offsetX = 12;
            offsetY = 4;
            scaleX = 1.07;
            scaleY = 0.96;
          } else {
            rotation = 0.34 * (1 - (hero.actionFrame - 13) / Math.max(1, dur - 13));
            offsetX = 6;
          }
        }
        break;
      }

      case 'fwd_special': {
        // Odin: Gungnir's Golden Rune Railgun! / El Monstro: Mjölnir Keg Throw!
        frameIndex = 14;
        if (isOdin) {
          offsetX = hero.actionFrame >= 4 && hero.actionFrame <= 9 ? -6 : 3;
        } else {
          offsetX = hero.actionFrame < 4 ? -6 : 9;
          rotation = hero.actionFrame < 4 ? -0.14 : 0.12;
        }
        break;
      }

      case 'def_special': {
        // Odin: Bifröst Warp Crouch / El Monstro: Kneeling Fimbulwinter Frost Guitar Shred!
        frameIndex = 15;
        if (!isOdin) {
          offsetY = Math.sin(tick * 0.85) * 1.5;
        }
        break;
      }

      case 'suplex_leap': {
        frameIndex = 10;
        rotation = -0.35 - prog * 0.9;
        offsetY = -10;
        break;
      }

      case 'suplex_slam': {
        frameIndex = 15;
        offsetY = 4;
        scaleX = 1.08;
        scaleY = 0.92;
        break;
      }

      case 'overdrive': {
        frameIndex = 18;
        offsetY = -2;
        break;
      }

      case 'hurt': {
        frameIndex = 16;
        offsetX = hero.actionFrame % 2 === 0 ? -4 : -1;
        break;
      }

      case 'knockdown':
      case 'ko': {
        frameIndex = 17;
        offsetY = 2;
        break;
      }
    }

    return { frameIndex, offsetX, offsetY, scaleX, scaleY, rotation, flipX };
  }

  private getFlashSilhouette(
    img: HTMLImageElement,
    srcX: number,
    srcY: number,
    w: number,
    h: number
  ): HTMLCanvasElement | null {
    if (typeof document === 'undefined') return null;
    if (!this.flashCanvas) {
      this.flashCanvas = document.createElement('canvas');
      this.flashCanvas.width = w;
      this.flashCanvas.height = h;
      this.flashCtx = this.flashCanvas.getContext('2d');
    } else if (this.flashCanvas.width !== w || this.flashCanvas.height !== h) {
      this.flashCanvas.width = w;
      this.flashCanvas.height = h;
    }
    const fctx = this.flashCtx;
    if (!fctx || !this.flashCanvas) return null;
    fctx.globalCompositeOperation = 'source-over';
    fctx.clearRect(0, 0, w, h);
    fctx.drawImage(img, srcX, srcY, w, h, 0, 0, w, h);
    fctx.globalCompositeOperation = 'source-atop';
    fctx.fillStyle = '#ffffff';
    fctx.fillRect(0, 0, w, h);
    fctx.globalCompositeOperation = 'source-over';
    return this.flashCanvas;
  }

  /**
   * Resolves the exact Hi-Bit atlas cell index + arcade secondary motion for every Stage 1 enemy & boss.
   */
  public resolveEnemyPose(enemy: EnemyEntity, tick: number): HeroPoseFrame {
    let frameIndex = 0;
    let offsetX = 0;
    let offsetY = 0;
    let scaleX = 1;
    let scaleY = 1;
    let rotation = 0;
    const flipX: 1 | -1 = enemy.facing;
    const walkStep = Math.floor(tick * 0.14) % 4;
    const moving = enemy.state === 'approach';

    if (enemy.kind === 'hipster_ninja') {
      switch (enemy.state) {
        case 'approach':
          frameIndex = walkStep === 0 ? 1 : walkStep === 2 ? 2 : 0;
          offsetY = walkStep === 1 || walkStep === 3 ? -2 : 0;
          break;
        case 'windup':
          frameIndex = 3;
          offsetX = -3;
          break;
        case 'attack':
          frameIndex = 4;
          offsetX = 8;
          scaleX = 1.05;
          break;
        case 'hurt':
        case 'frozen':
        case 'grabbed':
          frameIndex = 5;
          offsetX = enemy.state === 'hurt' ? -3 : 0;
          break;
        case 'knockdown':
        case 'dead':
          frameIndex = 6;
          offsetY = 2;
          break;
        case 'getup':
          frameIndex = 7;
          break;
        default:
          frameIndex = 0;
          scaleY = 1 + Math.sin(tick * 0.15) * 0.018;
          break;
      }
    } else if (enemy.kind === 'aggressive_barista') {
      const shielded = enemy.shieldHp > 0;
      switch (enemy.state) {
        case 'approach':
          if (shielded) {
            frameIndex = walkStep % 2 === 0 ? 1 : 2;
            offsetY = walkStep === 1 || walkStep === 3 ? -2 : 0;
          } else {
            frameIndex = 3;
            offsetY = walkStep % 2 === 0 ? -2 : 0;
            rotation = walkStep % 2 === 0 ? 0.04 : -0.04;
          }
          break;
        case 'windup':
          frameIndex = shielded ? 7 : 3;
          offsetX = -3;
          break;
        case 'charge':
          frameIndex = shielded ? 7 : 4;
          offsetX = 8;
          break;
        case 'attack':
          frameIndex = 4;
          offsetX = 7;
          break;
        case 'hurt':
        case 'frozen':
        case 'grabbed':
          frameIndex = 5;
          break;
        case 'knockdown':
        case 'dead':
          frameIndex = 6;
          offsetY = 2;
          break;
        default:
          frameIndex = shielded ? 0 : 3;
          scaleY = 1 + Math.sin(tick * 0.14) * 0.018;
          break;
      }
    } else if (enemy.kind === 'unicycle_bruiser') {
      if (enemy.mounted && enemy.state !== 'knockdown' && enemy.state !== 'dead' && enemy.state !== 'hurt') {
        switch (enemy.state) {
          case 'windup':
            frameIndex = 2;
            offsetX = -4;
            break;
          case 'charge':
          case 'attack':
            frameIndex = 2;
            offsetX = 8;
            offsetY = Math.sin(tick * 0.6) * 2;
            break;
          default:
            frameIndex = Math.floor(tick * 0.18) % 2 === 0 ? 0 : 1;
            offsetY = moving ? Math.sin(tick * 0.35) * 2 : 0;
            break;
        }
      } else {
        switch (enemy.state) {
          case 'approach':
            frameIndex = walkStep % 2 === 0 ? 4 : 3;
            offsetY = walkStep % 2 === 0 ? -2 : 0;
            break;
          case 'windup':
            frameIndex = 3;
            offsetX = -4;
            scaleY = 0.96;
            break;
          case 'attack':
          case 'charge':
            frameIndex = 5;
            offsetX = 10;
            scaleX = 1.06;
            break;
          case 'hurt':
          case 'frozen':
          case 'grabbed':
            frameIndex = 6;
            break;
          case 'knockdown':
          case 'dead':
            frameIndex = 7;
            offsetY = 2;
            break;
          default:
            frameIndex = 3;
            scaleY = 1 + Math.sin(tick * 0.12) * 0.018;
            break;
        }
      }
    } else if (enemy.kind === 'tracksuit_goon') {
      switch (enemy.state) {
        case 'approach':
          frameIndex = walkStep === 0 ? 1 : walkStep === 2 ? 2 : 0;
          offsetY = walkStep === 1 || walkStep === 3 ? -2 : 0;
          break;
        case 'windup':
          frameIndex = 3;
          offsetX = -3;
          break;
        case 'attack':
          frameIndex = 4;
          offsetX = 9;
          scaleX = 1.06;
          break;
        case 'hurt':
        case 'frozen':
        case 'grabbed':
          frameIndex = 5;
          break;
        case 'knockdown':
        case 'dead':
          frameIndex = 6;
          offsetY = 2;
          break;
        case 'getup':
          frameIndex = 7;
          break;
        default:
          frameIndex = 0;
          scaleY = 1 + Math.sin(tick * 0.16) * 0.018;
          break;
      }
    } else if (enemy.kind === 'dive_seagull') {
      switch (enemy.state) {
        case 'windup':
          frameIndex = 3;
          offsetY = -4;
          break;
        case 'charge':
          frameIndex = 4;
          offsetX = 6;
          break;
        case 'attack':
          frameIndex = 5;
          offsetX = 6;
          break;
        case 'hurt':
        case 'frozen':
        case 'grabbed':
          frameIndex = 6;
          break;
        case 'knockdown':
        case 'dead':
          frameIndex = 7;
          offsetY = 6;
          break;
        default:
          frameIndex = Math.floor(tick * 0.24) % 3;
          offsetY = Math.sin(tick * 0.25) * 3;
          break;
      }
    } else if (enemy.kind === 'bouncer_bruiser') {
      switch (enemy.state) {
        case 'approach':
          frameIndex = walkStep % 2 === 0 ? 1 : 2;
          offsetY = walkStep % 2 === 0 ? -2 : 0;
          break;
        case 'windup':
          frameIndex = 3;
          offsetX = -4;
          scaleY = 0.95;
          break;
        case 'charge':
        case 'attack':
          frameIndex = 4;
          offsetX = 10;
          scaleX = 1.06;
          break;
        case 'hurt':
        case 'frozen':
        case 'grabbed':
          frameIndex = 6;
          break;
        case 'knockdown':
        case 'dead':
          frameIndex = 7;
          offsetY = 2;
          break;
        default:
          frameIndex = 0;
          scaleY = 1 + Math.sin(tick * 0.12) * 0.018;
          break;
      }
    } else if (enemy.kind === 'big_tony') {
      // STAGE 2 BOSS: BIG TONY "TWO-SLICES"!
      switch (enemy.state) {
        case 'approach':
          frameIndex = Math.floor(tick * 0.13) % 2 === 0 ? 1 : 0;
          offsetY = Math.sin(tick * 0.26) * 1.5;
          break;
        case 'windup':
          frameIndex = 2;
          offsetX = -5;
          break;
        case 'charge':
          frameIndex = 3;
          offsetX = 12;
          scaleX = 1.06;
          break;
        case 'attack':
          frameIndex = 4;
          offsetX = 8;
          break;
        case 'special':
          frameIndex = 5;
          offsetY = Math.sin(tick * 0.5) * 2.5;
          scaleX = 1.05;
          scaleY = 1.05;
          break;
        case 'hurt':
        case 'frozen':
          frameIndex = 6;
          offsetX = -4;
          break;
        case 'knockdown':
        case 'dead':
          frameIndex = 7;
          offsetY = 2;
          break;
        default:
          frameIndex = 0;
          scaleY = 1 + Math.sin(tick * 0.12) * 0.018;
          break;
      }
    } else if (enemy.kind === 'hygge_assassin') {
      switch (enemy.state) {
        case 'approach': {
          const step = Math.floor(tick * 0.18) % 2;
          frameIndex = step === 0 ? 1 : 2;
          offsetY = step === 0 ? -1.5 : 0;
          break;
        }
        case 'windup':
          frameIndex = 3;
          offsetX = -4;
          break;
        case 'attack':
          frameIndex = 4;
          offsetX = 9;
          scaleX = 1.05;
          break;
        case 'hurt':
        case 'frozen':
          frameIndex = 5;
          offsetX = -3;
          break;
        case 'knockdown':
        case 'dead':
          frameIndex = 6;
          offsetY = 2;
          break;
        case 'getup':
          frameIndex = 7;
          break;
        default:
          frameIndex = 0;
          scaleY = 1 + Math.sin(tick * 0.14) * 0.015;
          break;
      }
    } else if (enemy.kind === 'viking_cosplayer') {
      const hasShield = enemy.shieldHp > 0;
      switch (enemy.state) {
        case 'approach': {
          const step = Math.floor(tick * 0.14) % 2;
          frameIndex = hasShield ? (step === 0 ? 1 : 2) : step === 0 ? 3 : 2;
          offsetY = step === 0 ? -1.5 : 0;
          break;
        }
        case 'windup':
          frameIndex = hasShield ? 0 : 7;
          offsetX = -4;
          break;
        case 'charge':
          frameIndex = 4;
          offsetX = 8;
          break;
        case 'attack':
          frameIndex = hasShield ? 4 : 3;
          offsetX = 7;
          break;
        case 'hurt':
        case 'frozen':
          frameIndex = 5;
          offsetX = -3;
          break;
        case 'knockdown':
        case 'dead':
          frameIndex = 6;
          offsetY = 2;
          break;
        case 'getup':
          frameIndex = 7;
          break;
        default:
          frameIndex = hasShield ? 0 : 3;
          scaleY = 1 + Math.sin(tick * 0.12) * 0.015;
          break;
      }
    } else if (enemy.kind === 'minimalist_thug') {
      switch (enemy.state) {
        case 'approach': {
          const step = Math.floor(tick * 0.16) % 2;
          frameIndex = step === 0 ? 1 : 2;
          offsetY = step === 0 ? -1.5 : 0;
          break;
        }
        case 'windup':
          frameIndex = 3;
          offsetX = -4;
          break;
        case 'attack':
          frameIndex = 4;
          offsetX = 9;
          scaleX = 1.05;
          break;
        case 'hurt':
        case 'frozen':
          frameIndex = 5;
          offsetX = -3;
          break;
        case 'knockdown':
        case 'dead':
          frameIndex = 6;
          offsetY = 2;
          break;
        case 'getup':
          frameIndex = 7;
          break;
        default:
          frameIndex = 0;
          scaleY = 1 + Math.sin(tick * 0.13) * 0.015;
          break;
      }
    } else if (enemy.kind === 'baron_flatpack') {
      // STAGE 3 BOSS: BARON VON FLATPACK! (0:idle, 1:walk, 2:windup, 3:hammer_slam, 4:bolt_throw, 5:phase2_roar, 6:hurt, 7:defeated)
      switch (enemy.state) {
        case 'approach':
          frameIndex = Math.floor(tick * 0.14) % 2 === 0 ? 0 : 1;
          offsetY = Math.sin(tick * 0.28) * 1.5;
          break;
        case 'windup':
          frameIndex = 2;
          offsetX = -5;
          break;
        case 'charge':
          frameIndex = 3;
          offsetX = 10;
          scaleX = 1.05;
          break;
        case 'attack':
          frameIndex = 4;
          offsetX = 7;
          break;
        case 'special':
          frameIndex = 5;
          offsetY = Math.sin(tick * 0.5) * 2;
          scaleX = 1.06;
          scaleY = 1.06;
          break;
        case 'hurt':
        case 'frozen':
          frameIndex = 6;
          offsetX = -4;
          break;
        case 'knockdown':
        case 'dead':
          frameIndex = 7;
          offsetY = 2;
          break;
        default:
          frameIndex = 0;
          scaleY = 1 + Math.sin(tick * 0.12) * 0.018;
          break;
      }
    } else if (enemy.kind === 'bavarian_bouncer' || enemy.kind === 'techno_raver') {
      const fast = enemy.kind === 'techno_raver';
      switch (enemy.state) {
        case 'approach': {
          const step = Math.floor(tick * (fast ? 0.18 : 0.14)) % 2;
          frameIndex = step === 0 ? 1 : 2;
          offsetY = step === 0 ? -1.5 : 0;
          break;
        }
        case 'windup':
          frameIndex = 3;
          offsetX = -4;
          break;
        case 'attack':
          frameIndex = 4;
          offsetX = 9;
          scaleX = 1.05;
          break;
        case 'hurt':
        case 'frozen':
          frameIndex = 5;
          offsetX = -3;
          break;
        case 'knockdown':
        case 'dead':
          frameIndex = 6;
          offsetY = 2;
          break;
        case 'getup':
          frameIndex = 7;
          break;
        default:
          frameIndex = 0;
          scaleY = 1 + Math.sin(tick * 0.13) * 0.015;
          break;
      }
    } else if (enemy.kind === 'pretzel_knight') {
      const hasShield = enemy.shieldHp > 0;
      switch (enemy.state) {
        case 'approach': {
          const step = Math.floor(tick * 0.14) % 2;
          frameIndex = hasShield ? (step === 0 ? 1 : 2) : step === 0 ? 3 : 2;
          offsetY = step === 0 ? -1.5 : 0;
          break;
        }
        case 'windup':
          frameIndex = hasShield ? 0 : 7;
          offsetX = -4;
          break;
        case 'charge':
          frameIndex = 4;
          offsetX = 8;
          break;
        case 'attack':
          frameIndex = hasShield ? 4 : 3;
          offsetX = 7;
          break;
        case 'hurt':
        case 'frozen':
          frameIndex = 5;
          offsetX = -3;
          break;
        case 'knockdown':
        case 'dead':
          frameIndex = 6;
          offsetY = 2;
          break;
        case 'getup':
          frameIndex = 7;
          break;
        default:
          frameIndex = hasShield ? 0 : 3;
          scaleY = 1 + Math.sin(tick * 0.12) * 0.015;
          break;
      }
    } else if (enemy.kind === 'mecha_klaus') {
      // STAGE 4 BOSS: MECHA-KLAUS! (0:idle, 1:stomp, 2:windup, 3:rocket_slam, 4:keg_toss, 5:phase2_jet_roar, 6:hurt, 7:defeated)
      switch (enemy.state) {
        case 'approach':
          frameIndex = Math.floor(tick * 0.14) % 2 === 0 ? 0 : 1;
          offsetY = Math.sin(tick * 0.28) * 1.5;
          break;
        case 'windup':
          frameIndex = 2;
          offsetX = -5;
          break;
        case 'charge':
          frameIndex = 3;
          offsetX = 11;
          scaleX = 1.06;
          break;
        case 'attack':
          frameIndex = 4;
          offsetX = 7;
          break;
        case 'special':
          frameIndex = 5;
          offsetY = Math.sin(tick * 0.5) * 2;
          scaleX = 1.06;
          scaleY = 1.06;
          break;
        case 'hurt':
        case 'frozen':
          frameIndex = 6;
          offsetX = -4;
          break;
        case 'knockdown':
        case 'dead':
          frameIndex = 7;
          offsetY = 2;
          break;
        default:
          frameIndex = 0;
          scaleY = 1 + Math.sin(tick * 0.12) * 0.018;
          break;
      }
    } else if (enemy.kind === 'tapas_chef' || enemy.kind === 'flamenco_duelist') {
      const fast = enemy.kind === 'flamenco_duelist';
      switch (enemy.state) {
        case 'approach': {
          const step = Math.floor(tick * (fast ? 0.19 : 0.14)) % 2;
          frameIndex = step === 0 ? 1 : 2;
          offsetY = step === 0 ? -1.5 : 0;
          break;
        }
        case 'windup':
          frameIndex = 3;
          offsetX = -4;
          break;
        case 'attack':
          frameIndex = 4;
          offsetX = 10;
          scaleX = 1.05;
          break;
        case 'hurt':
        case 'frozen':
          frameIndex = 5;
          offsetX = -3;
          break;
        case 'knockdown':
        case 'dead':
          frameIndex = 6;
          offsetY = 2;
          break;
        case 'getup':
          frameIndex = 7;
          break;
        default:
          frameIndex = 0;
          scaleY = 1 + Math.sin(tick * 0.13) * 0.015;
          break;
      }
    } else if (enemy.kind === 'mosaic_golem') {
      const hasShield = enemy.shieldHp > 0;
      switch (enemy.state) {
        case 'approach': {
          const step = Math.floor(tick * 0.13) % 2;
          frameIndex = hasShield ? (step === 0 ? 1 : 2) : step === 0 ? 3 : 2;
          offsetY = step === 0 ? -1.5 : 0;
          break;
        }
        case 'windup':
          frameIndex = hasShield ? 0 : 7;
          offsetX = -4;
          break;
        case 'charge':
          frameIndex = 4;
          offsetX = 9;
          break;
        case 'attack':
          frameIndex = hasShield ? 4 : 3;
          offsetX = 7;
          break;
        case 'hurt':
        case 'frozen':
          frameIndex = 5;
          offsetX = -3;
          break;
        case 'knockdown':
        case 'dead':
          frameIndex = 6;
          offsetY = 2;
          break;
        case 'getup':
          frameIndex = 7;
          break;
        default:
          frameIndex = hasShield ? 0 : 3;
          scaleY = 1 + Math.sin(tick * 0.12) * 0.015;
          break;
      }
    } else if (enemy.kind === 'mastermind_boss') {
      // FINAL BOSS: EL JEFE SUPREMO! (0:idle, 1:stride, 2:windup, 3:scepter_slam, 4:seal_cast, 5:phase2_ascended_roar, 6:hurt, 7:defeated)
      switch (enemy.state) {
        case 'approach':
          frameIndex = Math.floor(tick * 0.14) % 2 === 0 ? 0 : 1;
          offsetY = enemy.phase === 2 ? Math.sin(tick * 0.25) * 4 - 4 : Math.sin(tick * 0.28) * 1.5;
          break;
        case 'windup':
          frameIndex = 2;
          offsetX = -5;
          break;
        case 'charge':
          frameIndex = 3;
          offsetX = 11;
          scaleX = 1.06;
          break;
        case 'attack':
          frameIndex = 4;
          offsetX = 7;
          break;
        case 'special':
          frameIndex = 5;
          offsetY = Math.sin(tick * 0.45) * 4 - 6;
          scaleX = 1.08;
          scaleY = 1.08;
          break;
        case 'hurt':
        case 'frozen':
          frameIndex = 6;
          offsetX = -4;
          break;
        case 'knockdown':
        case 'dead':
          frameIndex = 7;
          offsetY = 2;
          break;
        default:
          frameIndex = 0;
          scaleY = 1 + Math.sin(tick * 0.12) * 0.018;
          break;
      }
    } else {
      // STAGE 1 BOSS: THE SUB-ZERO CYCLIST!
      switch (enemy.state) {
        case 'approach':
          frameIndex = Math.floor(tick * 0.16) % 2 === 0 ? 0 : 1;
          offsetY = Math.sin(tick * 0.35) * 1.5;
          break;
        case 'charge':
          frameIndex = 2;
          offsetX = 8;
          offsetY = Math.sin(tick * 0.7) * 1.5;
          break;
        case 'windup':
          frameIndex = 3;
          offsetX = -4;
          break;
        case 'attack':
          frameIndex = 4;
          offsetX = 6;
          break;
        case 'special':
          frameIndex = 5;
          offsetY = Math.sin(tick * 0.5) * 2;
          scaleX = 1.04;
          scaleY = 1.04;
          break;
        case 'hurt':
        case 'frozen':
          frameIndex = 6;
          offsetX = -4;
          break;
        case 'knockdown':
        case 'dead':
          frameIndex = 7;
          offsetY = 2;
          break;
        default:
          frameIndex = 0;
          offsetY = Math.sin(tick * 0.2) * 1.2;
          break;
      }
    }

    return { frameIndex, offsetX, offsetY, scaleX, scaleY, rotation, flipX };
  }

  /**
   * Draws a foot-anchored Hi-Bit sprite frame for any Stage 1/2 enemy or Boss.
   */
  public drawEnemyAtlas(
    ctx: CanvasRenderingContext2D,
    enemy: EnemyEntity,
    sx: number,
    sy: number,
    tick: number,
    flash: boolean
  ): boolean {
    if (!this.isEnemyAtlasReady(enemy.kind)) return false;
    const meta = this.enemyAtlases.get(enemy.kind);
    if (!meta) return false;

    const pose = this.resolveEnemyPose(enemy, tick);
    const col = pose.frameIndex % meta.cols;
    const row = Math.floor(pose.frameIndex / meta.cols);
    const srcX = col * meta.cellW;
    const srcY = row * meta.cellH;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(sx), Math.round(sy));
    ctx.scale(pose.flipX, 1);
    if (pose.offsetX !== 0 || pose.offsetY !== 0) {
      ctx.translate(Math.round(pose.offsetX), Math.round(pose.offsetY));
    }
    if (pose.rotation !== 0) {
      ctx.translate(0, -46);
      ctx.rotate(pose.rotation);
      ctx.translate(0, 46);
    }
    if (pose.scaleX !== 1 || pose.scaleY !== 1) {
      ctx.scale(pose.scaleX, pose.scaleY);
    }

    if (flash) {
      const white = this.getFlashSilhouette(meta.image, srcX, srcY, meta.cellW, meta.cellH);
      if (white) {
        ctx.drawImage(white, 0, 0, meta.cellW, meta.cellH, -meta.pivotX, -meta.pivotY, meta.cellW, meta.cellH);
        ctx.restore();
        return true;
      }
    }

    ctx.drawImage(
      meta.image,
      srcX,
      srcY,
      meta.cellW,
      meta.cellH,
      -meta.pivotX,
      -meta.pivotY,
      meta.cellW,
      meta.cellH
    );
    ctx.restore();
    return true;
  }

  /**
   * Real vertically mirrored, ripple-distorted puddle reflection for enemies & bosses!
   */
  public drawEnemyMirroredReflection(
    ctx: CanvasRenderingContext2D,
    enemy: EnemyEntity,
    sx: number,
    groundY: number,
    z: number,
    tick: number
  ): boolean {
    if (!this.isEnemyAtlasReady(enemy.kind)) return false;
    const meta = this.enemyAtlases.get(enemy.kind);
    if (!meta) return false;

    const pose = this.resolveEnemyPose(enemy, tick);
    const col = pose.frameIndex % meta.cols;
    const row = Math.floor(pose.frameIndex / meta.cols);
    const srcX = col * meta.cellW;
    const srcY = row * meta.cellH;

    const bands = 9;
    const sliceH = 8;
    const refScaleY = 0.54;
    const baseY = Math.round(groundY + z * 0.32);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (let b = 0; b < bands; b++) {
      const syFromFeet = b * sliceH;
      const sampleY = srcY + meta.pivotY - syFromFeet - sliceH;
      if (sampleY < srcY) break;
      const destY = baseY + Math.round(syFromFeet * refScaleY);
      const rippleX = Math.sin(destY * 0.45 + tick * 0.25 + b * 0.8) * (1.8 + b * 0.26);
      ctx.globalAlpha = Math.max(0.05, 0.3 * (1 - b / bands));

      ctx.save();
      ctx.translate(Math.round(sx + rippleX), destY);
      ctx.scale(pose.flipX, -refScaleY);
      ctx.drawImage(
        meta.image,
        srcX,
        sampleY,
        meta.cellW,
        sliceH,
        -meta.pivotX + Math.round(pose.offsetX),
        -sliceH,
        meta.cellW,
        sliceH
      );
      ctx.restore();
    }
    ctx.restore();
    return true;
  }

  /**
   * Draws a foot-anchored 128x128 Hi-Bit pixel-art frame from the hero's packed atlas
   * (automatically switches to the bulkier, armored Tier 2 Runic Awakening atlas on Stage 2+!).
   */
  public drawHeroAtlas(
    ctx: CanvasRenderingContext2D,
    hero: HeroEntity,
    sx: number,
    sy: number,
    tick: number,
    flash: boolean
  ): boolean {
    const img = this.getHeroAtlasImage(hero);
    if (!img) return false;

    const pose = this.resolveHeroPose(hero, tick);
    const cellW = 128;
    const cellH = 128;
    const cols = 5;
    const pivotX = 64;
    const pivotY = 122;

    const col = pose.frameIndex % cols;
    const row = Math.floor(pose.frameIndex / cols);
    const srcX = col * cellW;
    const srcY = row * cellH;

    // Altered Beast "POWER UP!" muscle-flex pulse on stage evolution!
    const powerPulse =
      hero.powerUpAnimFrames > 0 ? 1 + Math.sin(hero.powerUpAnimFrames * 0.55) * 0.08 : 1;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(sx), Math.round(sy));
    ctx.scale(pose.flipX, 1);
    if (pose.offsetX !== 0 || pose.offsetY !== 0) {
      ctx.translate(Math.round(pose.offsetX), Math.round(pose.offsetY));
    }
    if (pose.rotation !== 0) {
      const rotCenterY = hero.action === 'evade_roll' ? 0 : -46;
      ctx.translate(0, rotCenterY);
      ctx.rotate(pose.rotation);
      ctx.translate(0, -rotCenterY);
    }
    const finalScaleX = pose.scaleX * powerPulse;
    const finalScaleY = pose.scaleY * powerPulse;
    if (finalScaleX !== 1 || finalScaleY !== 1) {
      ctx.scale(finalScaleX, finalScaleY);
    }

    const doWhiteFlash =
      flash || (hero.powerUpAnimFrames > 40 && Math.floor(hero.powerUpAnimFrames / 4) % 2 === 0);
    if (doWhiteFlash) {
      const white = this.getFlashSilhouette(img, srcX, srcY, cellW, cellH);
      if (white) {
        ctx.drawImage(white, 0, 0, cellW, cellH, -pivotX, -pivotY, cellW, cellH);
        ctx.restore();
        return true;
      }
    }

    ctx.drawImage(img, srcX, srcY, cellW, cellH, -pivotX, -pivotY, cellW, cellH);
    ctx.restore();
    return true;
  }

  /**
   * Draws a real vertically mirrored, horizontal-ripple-distorted puddle reflection
   * directly from the hero's live painted sprite frame (Tier 1 or Tier 2 evolved!).
   */
  public drawHeroMirroredReflection(
    ctx: CanvasRenderingContext2D,
    hero: HeroEntity,
    sx: number,
    groundY: number,
    z: number,
    tick: number
  ): boolean {
    const img = this.getHeroAtlasImage(hero);
    if (!img) return false;

    const pose = this.resolveHeroPose(hero, tick);
    const cellW = 128;
    const cellH = 128;
    const cols = 5;
    const pivotX = 64;
    const pivotY = 122;

    const col = pose.frameIndex % cols;
    const row = Math.floor(pose.frameIndex / cols);
    const srcX = col * cellW;
    const srcY = row * cellH;

    // Slice the lower 78px of the sprite into shimmering ripple bands projected downward into the puddle!
    const bands = 10;
    const sliceH = 8;
    const refScaleY = 0.56;
    const baseY = Math.round(groundY + z * 0.32);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (let b = 0; b < bands; b++) {
      const syFromFeet = b * sliceH;
      const sampleY = srcY + pivotY - syFromFeet - sliceH;
      if (sampleY < srcY) break;
      const destY = baseY + Math.round(syFromFeet * refScaleY);
      const rippleX = Math.sin(destY * 0.45 + tick * 0.25 + b * 0.8) * (1.8 + b * 0.28);
      ctx.globalAlpha = Math.max(0.05, 0.34 * (1 - b / bands));

      ctx.save();
      ctx.translate(Math.round(sx + rippleX), destY);
      ctx.scale(pose.flipX, -refScaleY);
      ctx.drawImage(
        img,
        srcX,
        sampleY,
        cellW,
        sliceH,
        -pivotX + Math.round(pose.offsetX),
        -sliceH,
        cellW,
        sliceH
      );
      ctx.restore();
    }
    ctx.restore();
    return true;
  }
}
