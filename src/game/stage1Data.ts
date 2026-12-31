import { ArenaLock, DestructibleProp } from '../engine/types';
import { nextUid } from './heroSystem';

/**
 * Stage 1: Portland, Oregon — "Rain, Coffee & Chaos" (scaled to 4480px world & 640x360 lanes)
 */
export function createStage1Locks(): ArenaLock[] {
  return [
    {
      id: 'lock_burnside',
      triggerX: 620,
      cameraX: 380,
      cleared: false,
      active: false,
      bannerText: 'BURNSIDE STREET — RAIN & BRAWL',
      currentWave: 0,
      waves: [
        {
          enemies: [
            { kind: 'hipster_ninja', offsetX: 660, y: 244 },
            { kind: 'hipster_ninja', offsetX: -36, y: 288 },
            { kind: 'aggressive_barista', offsetX: 680, y: 304 },
          ],
        },
        {
          enemies: [
            { kind: 'hipster_ninja', offsetX: 670, y: 234 },
            { kind: 'aggressive_barista', offsetX: -36, y: 264 },
            { kind: 'unicycle_bruiser', offsetX: 690, y: 294 },
          ],
        },
      ],
    },
    {
      id: 'lock_foodcarts',
      triggerX: 1680,
      cameraX: 1440,
      cleared: false,
      active: false,
      bannerText: 'FOOD CART PODS — CAFFEINE FURY',
      currentWave: 0,
      waves: [
        {
          enemies: [
            { kind: 'aggressive_barista', offsetX: 670, y: 244 },
            { kind: 'aggressive_barista', offsetX: -36, y: 308 },
            { kind: 'hipster_ninja', offsetX: 690, y: 280 },
          ],
        },
        {
          enemies: [
            { kind: 'unicycle_bruiser', offsetX: 680, y: 252 },
            { kind: 'unicycle_bruiser', offsetX: -40, y: 304 },
            { kind: 'hipster_ninja', offsetX: 690, y: 274 },
          ],
        },
      ],
    },
    {
      id: 'lock_bridge',
      triggerX: 2740,
      cameraX: 2500,
      cleared: false,
      active: false,
      bannerText: 'UNDER ST. JOHNS BRIDGE — HEAVY HEAT',
      currentWave: 0,
      waves: [
        {
          enemies: [
            { kind: 'hipster_ninja', offsetX: -36, y: 238 },
            { kind: 'hipster_ninja', offsetX: 675, y: 312 },
            { kind: 'aggressive_barista', offsetX: 685, y: 266 },
            { kind: 'unicycle_bruiser', offsetX: 700, y: 288 },
          ],
        },
        {
          enemies: [
            { kind: 'unicycle_bruiser', offsetX: -40, y: 248 },
            { kind: 'aggressive_barista', offsetX: 675, y: 242 },
            { kind: 'aggressive_barista', offsetX: 685, y: 316 },
            { kind: 'hipster_ninja', offsetX: -36, y: 296 },
          ],
        },
      ],
    },
    {
      id: 'lock_boss',
      triggerX: 3820,
      cameraX: 3650,
      cleared: false,
      active: false,
      bannerText: 'BOSS: THE SUB-ZERO CYCLIST',
      currentWave: 0,
      waves: [
        {
          enemies: [
            { kind: 'subzero_cyclist', offsetX: 560, y: 276 },
            { kind: 'hipster_ninja', offsetX: -36, y: 248 },
          ],
        },
      ],
    },
  ];
}

export function createStage1Props(): DestructibleProp[] {
  const defs: Array<{
    kind: DestructibleProp['kind'];
    x: number;
    y: number;
    loot: DestructibleProp['loot'];
  }> = [
    { kind: 'beer_crate', x: 510, y: 226, loot: 'tallboy' },
    { kind: 'trash_can', x: 870, y: 314, loot: 'pink_donut' },
    { kind: 'arcade_cabinet', x: 1180, y: 222, loot: 'crowler' },
    { kind: 'kombucha_keg', x: 1610, y: 288, loot: 'explosion' },
    { kind: 'beer_crate', x: 1960, y: 234, loot: 'pink_donut' },
    { kind: 'trash_can', x: 2240, y: 318, loot: 'tallboy' },
    { kind: 'kombucha_keg', x: 2720, y: 274, loot: 'explosion' },
    { kind: 'arcade_cabinet', x: 3080, y: 224, loot: 'growler' },
    { kind: 'beer_crate', x: 3520, y: 230, loot: 'crowler' },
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
