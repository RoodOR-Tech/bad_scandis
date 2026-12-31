import { ArenaLock, DestructibleProp } from '../engine/types';
import { nextUid } from './heroSystem';

/**
 * Stage 2: Long Island, New York — "Suburban Fury" (4480px coastal sunset brawl)
 * Locale-exclusive enemies: Tracksuit Goons, Boardwalk Dive-Bomb Seagulls,
 * Long Island Club Security Enforcers, and Stage 2 Boss: BIG TONY "TWO-SLICES"!
 */
export function createStage2Locks(): ArenaLock[] {
  return [
    {
      id: 'lock_stripmall',
      triggerX: 620,
      cameraX: 380,
      cleared: false,
      active: false,
      bannerText: 'MERRICK STRIP MALL — SUBURBAN FURY',
      currentWave: 0,
      waves: [
        {
          enemies: [
            { kind: 'tracksuit_goon', offsetX: 660, y: 244 },
            { kind: 'tracksuit_goon', offsetX: -36, y: 292 },
            { kind: 'dive_seagull', offsetX: 680, y: 266 },
          ],
        },
        {
          enemies: [
            { kind: 'tracksuit_goon', offsetX: 670, y: 238 },
            { kind: 'bouncer_bruiser', offsetX: 690, y: 296 },
            { kind: 'dive_seagull', offsetX: -36, y: 262 },
          ],
        },
      ],
    },
    {
      id: 'lock_bagelrow',
      triggerX: 1680,
      cameraX: 1440,
      cleared: false,
      active: false,
      bannerText: 'BAGEL ROW — COASTAL AMBUSH',
      currentWave: 0,
      waves: [
        {
          enemies: [
            { kind: 'dive_seagull', offsetX: 670, y: 240 },
            { kind: 'dive_seagull', offsetX: -36, y: 300 },
            { kind: 'tracksuit_goon', offsetX: 680, y: 274 },
            { kind: 'bouncer_bruiser', offsetX: 700, y: 308 },
          ],
        },
        {
          enemies: [
            { kind: 'bouncer_bruiser', offsetX: -40, y: 256 },
            { kind: 'bouncer_bruiser', offsetX: 685, y: 304 },
            { kind: 'tracksuit_goon', offsetX: 675, y: 244 },
          ],
        },
      ],
    },
    {
      id: 'lock_boardwalk',
      triggerX: 2740,
      cameraX: 2500,
      cleared: false,
      active: false,
      bannerText: 'JONES BEACH BOARDWALK — SEA SPRAY BRAWL',
      currentWave: 0,
      waves: [
        {
          enemies: [
            { kind: 'tracksuit_goon', offsetX: -36, y: 238 },
            { kind: 'tracksuit_goon', offsetX: 675, y: 312 },
            { kind: 'dive_seagull', offsetX: 685, y: 252 },
            { kind: 'bouncer_bruiser', offsetX: 700, y: 290 },
          ],
        },
        {
          enemies: [
            { kind: 'dive_seagull', offsetX: -36, y: 244 },
            { kind: 'dive_seagull', offsetX: 680, y: 280 },
            { kind: 'bouncer_bruiser', offsetX: 690, y: 314 },
            { kind: 'tracksuit_goon', offsetX: -36, y: 298 },
          ],
        },
      ],
    },
    {
      id: 'lock_boss_tony',
      triggerX: 3820,
      cameraX: 3650,
      cleared: false,
      active: false,
      bannerText: 'BOSS: BIG TONY "TWO-SLICES"',
      currentWave: 0,
      waves: [
        {
          enemies: [
            { kind: 'big_tony', offsetX: 560, y: 276 },
            { kind: 'tracksuit_goon', offsetX: -36, y: 248 },
          ],
        },
      ],
    },
  ];
}

export function createStage2Props(): DestructibleProp[] {
  const defs: Array<{
    kind: DestructibleProp['kind'];
    x: number;
    y: number;
    loot: DestructibleProp['loot'];
  }> = [
    { kind: 'beer_crate', x: 510, y: 226, loot: 'bec_roll' },
    { kind: 'trash_can', x: 870, y: 314, loot: 'tallboy' },
    { kind: 'arcade_cabinet', x: 1180, y: 222, loot: 'crowler' },
    { kind: 'kombucha_keg', x: 1610, y: 288, loot: 'explosion' },
    { kind: 'beer_crate', x: 1960, y: 234, loot: 'bec_roll' },
    { kind: 'trash_can', x: 2240, y: 318, loot: 'tallboy' },
    { kind: 'kombucha_keg', x: 2720, y: 274, loot: 'explosion' },
    { kind: 'arcade_cabinet', x: 3080, y: 224, loot: 'growler' },
    { kind: 'beer_crate', x: 3520, y: 230, loot: 'bec_roll' },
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
