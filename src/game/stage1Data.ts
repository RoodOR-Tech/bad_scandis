import { ArenaLock, DestructibleProp } from '../engine/types';
import { nextUid } from './heroSystem';

/**
 * Stage 1: Portland, Oregon — "Rain, Coffee & Chaos"
 * 4 sequential arena locks from Burnside Street -> Food Cart Pods -> St. Johns Bridge -> Waterfront Boss.
 */
export function createStage1Locks(): ArenaLock[] {
  return [
    {
      id: 'lock_burnside',
      triggerX: 460,
      cameraX: 280,
      cleared: false,
      active: false,
      bannerText: 'BURNSIDE STREET — RAIN & BRAWL',
      currentWave: 0,
      waves: [
        {
          enemies: [
            { kind: 'hipster_ninja', offsetX: 500, y: 185 },
            { kind: 'hipster_ninja', offsetX: -30, y: 215 },
            { kind: 'aggressive_barista', offsetX: 515, y: 225 },
          ],
        },
        {
          enemies: [
            { kind: 'hipster_ninja', offsetX: 505, y: 175 },
            { kind: 'aggressive_barista', offsetX: -30, y: 196 },
            { kind: 'unicycle_bruiser', offsetX: 520, y: 218 },
          ],
        },
      ],
    },
    {
      id: 'lock_foodcarts',
      triggerX: 1260,
      cameraX: 1080,
      cleared: false,
      active: false,
      bannerText: 'FOOD CART PODS — CAFFEINE FURY',
      currentWave: 0,
      waves: [
        {
          enemies: [
            { kind: 'aggressive_barista', offsetX: 505, y: 182 },
            { kind: 'aggressive_barista', offsetX: -30, y: 230 },
            { kind: 'hipster_ninja', offsetX: 520, y: 210 },
          ],
        },
        {
          enemies: [
            { kind: 'unicycle_bruiser', offsetX: 510, y: 188 },
            { kind: 'unicycle_bruiser', offsetX: -35, y: 226 },
            { kind: 'hipster_ninja', offsetX: 520, y: 206 },
          ],
        },
      ],
    },
    {
      id: 'lock_bridge',
      triggerX: 2060,
      cameraX: 1880,
      cleared: false,
      active: false,
      bannerText: 'UNDER ST. JOHNS BRIDGE — HEAVY HEAT',
      currentWave: 0,
      waves: [
        {
          enemies: [
            { kind: 'hipster_ninja', offsetX: -30, y: 178 },
            { kind: 'hipster_ninja', offsetX: 510, y: 232 },
            { kind: 'aggressive_barista', offsetX: 515, y: 198 },
            { kind: 'unicycle_bruiser', offsetX: 530, y: 214 },
          ],
        },
        {
          enemies: [
            { kind: 'unicycle_bruiser', offsetX: -35, y: 185 },
            { kind: 'aggressive_barista', offsetX: 510, y: 182 },
            { kind: 'aggressive_barista', offsetX: 520, y: 235 },
            { kind: 'hipster_ninja', offsetX: -30, y: 222 },
          ],
        },
      ],
    },
    {
      id: 'lock_boss',
      triggerX: 2860,
      cameraX: 2740,
      cleared: false,
      active: false,
      bannerText: 'BOSS: THE SUB-ZERO CYCLIST',
      currentWave: 0,
      waves: [
        {
          enemies: [
            { kind: 'subzero_cyclist', offsetX: 430, y: 206 },
            { kind: 'hipster_ninja', offsetX: -28, y: 186 },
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
    { kind: 'beer_crate', x: 380, y: 172, loot: 'tallboy' },
    { kind: 'trash_can', x: 650, y: 234, loot: 'pink_donut' },
    { kind: 'arcade_cabinet', x: 890, y: 168, loot: 'crowler' },
    { kind: 'kombucha_keg', x: 1210, y: 216, loot: 'explosion' },
    { kind: 'beer_crate', x: 1470, y: 176, loot: 'pink_donut' },
    { kind: 'trash_can', x: 1680, y: 238, loot: 'tallboy' },
    { kind: 'kombucha_keg', x: 2040, y: 204, loot: 'explosion' },
    { kind: 'arcade_cabinet', x: 2310, y: 170, loot: 'growler' },
    { kind: 'beer_crate', x: 2640, y: 174, loot: 'crowler' },
    { kind: 'kombucha_keg', x: 2980, y: 178, loot: 'explosion' },
    { kind: 'beer_crate', x: 3130, y: 236, loot: 'growler' },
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
