import { ArenaLock, DestructibleProp } from '../engine/types';
import { nextUid } from './heroSystem';

/**
 * Stage 3: Copenhagen, Denmark — "The Smørrebrød Showdown" (4480px Aurora harbor brawl)
 * Locale-exclusive enemies: Hygge Assassins, Minimalist Thugs, Shield-bearing Viking Cosplayers,
 * and Stage 3 Boss: BARON VON FLATPACK!
 */
export function createStage3Locks(): ArenaLock[] {
  return [
    {
      id: 'lock_nyhavn',
      triggerX: 620,
      cameraX: 380,
      cleared: false,
      active: false,
      bannerText: 'NYHAVN CANAL — HYGGE AMBUSH',
      currentWave: 0,
      waves: [
        {
          enemies: [
            { kind: 'hygge_assassin', offsetX: 660, y: 244 },
            { kind: 'minimalist_thug', offsetX: -36, y: 292 },
            { kind: 'hygge_assassin', offsetX: 685, y: 274 },
          ],
        },
        {
          enemies: [
            { kind: 'minimalist_thug', offsetX: 670, y: 238 },
            { kind: 'viking_cosplayer', offsetX: 695, y: 292 },
            { kind: 'hygge_assassin', offsetX: -36, y: 262 },
          ],
        },
      ],
    },
    {
      id: 'lock_flatpack',
      triggerX: 1680,
      cameraX: 1440,
      cleared: false,
      active: false,
      bannerText: 'FLATPACK HAUS — ASSEMBLY REQUIRED',
      currentWave: 0,
      waves: [
        {
          enemies: [
            { kind: 'minimalist_thug', offsetX: 670, y: 240 },
            { kind: 'minimalist_thug', offsetX: -36, y: 300 },
            { kind: 'viking_cosplayer', offsetX: 685, y: 274 },
            { kind: 'hygge_assassin', offsetX: 700, y: 310 },
          ],
        },
        {
          enemies: [
            { kind: 'viking_cosplayer', offsetX: -40, y: 256 },
            { kind: 'viking_cosplayer', offsetX: 690, y: 304 },
            { kind: 'hygge_assassin', offsetX: 675, y: 244 },
          ],
        },
      ],
    },
    {
      id: 'lock_tivoli',
      triggerX: 2740,
      cameraX: 2500,
      cleared: false,
      active: false,
      bannerText: 'TIVOLI GARDENS — AURORA BRAWL',
      currentWave: 0,
      waves: [
        {
          enemies: [
            { kind: 'hygge_assassin', offsetX: -36, y: 238 },
            { kind: 'hygge_assassin', offsetX: 675, y: 312 },
            { kind: 'minimalist_thug', offsetX: 685, y: 252 },
            { kind: 'viking_cosplayer', offsetX: 700, y: 290 },
          ],
        },
        {
          enemies: [
            { kind: 'minimalist_thug', offsetX: -36, y: 244 },
            { kind: 'hygge_assassin', offsetX: 680, y: 280 },
            { kind: 'viking_cosplayer', offsetX: 695, y: 312 },
            { kind: 'minimalist_thug', offsetX: -36, y: 298 },
          ],
        },
      ],
    },
    {
      id: 'lock_boss_baron',
      triggerX: 3820,
      cameraX: 3650,
      cleared: false,
      active: false,
      bannerText: 'BOSS: BARON VON FLATPACK',
      currentWave: 0,
      waves: [
        {
          enemies: [
            { kind: 'baron_flatpack', offsetX: 560, y: 276 },
            { kind: 'minimalist_thug', offsetX: -36, y: 248 },
          ],
        },
      ],
    },
  ];
}

export function createStage3Props(): DestructibleProp[] {
  const defs: Array<{
    kind: DestructibleProp['kind'];
    x: number;
    y: number;
    loot: DestructibleProp['loot'];
  }> = [
    { kind: 'beer_crate', x: 510, y: 226, loot: 'polser' },
    { kind: 'trash_can', x: 870, y: 314, loot: 'tallboy' },
    { kind: 'arcade_cabinet', x: 1180, y: 222, loot: 'crowler' },
    { kind: 'kombucha_keg', x: 1610, y: 288, loot: 'explosion' },
    { kind: 'beer_crate', x: 1960, y: 234, loot: 'polser' },
    { kind: 'trash_can', x: 2240, y: 318, loot: 'tallboy' },
    { kind: 'kombucha_keg', x: 2720, y: 274, loot: 'explosion' },
    { kind: 'arcade_cabinet', x: 3080, y: 224, loot: 'growler' },
    { kind: 'beer_crate', x: 3520, y: 230, loot: 'polser' },
    { kind: 'kombucha_keg', x: 3960, y: 236, loot: 'explosion' },
    { kind: 'beer_crate', x: 4160, y: 314, loot: 'growler' },
  ];

  return defs.map((d) => ({
    id: nextUid('prop'),
    kind: d.kind,
    x: d.x,
    y: d.y,
    hp: d.kind === 'arcade_cabinet' ? 35 : 22,
    maxHp: d.kind === 'arcade_cabinet' ? 35 : 22,
    flashFrames: 0,
    destroyed: false,
    loot: d.loot,
  }));
}
