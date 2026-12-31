/**
 * Extensible SpriteSheetRegistry so custom PNG pixel-art sprite sheets
 * can seamlessly override any procedural actor without touching game logic.
 */

export interface SpriteSheetDef {
  image: HTMLImageElement;
  frameWidth: number;
  frameHeight: number;
  animations: Record<string, { row: number; frames: number; fps: number }>;
}

export class SpriteSheetRegistry {
  private sheets = new Map<string, SpriteSheetDef>();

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
    this.sheets.set(key, { image: img, frameWidth, frameHeight, animations });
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
      -sheet.frameWidth / 2,
      -sheet.frameHeight,
      sheet.frameWidth,
      sheet.frameHeight
    );
    ctx.restore();
    return true;
  }
}
