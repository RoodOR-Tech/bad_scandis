import { ArenaLock, DestructibleProp } from '../engine/types';
import { nextUid } from './heroSystem';

/**
 * Stage 4: Germany — "Oktoberfest Overdrive" (4480px Munich -> Autobahn -> Berlin brawl)
 * Locale-exclusive enemies: Bavarian Bouncers, Berlin Techno Ravers, Shielded Pretzel Knights,
 * and Stage 4 Boss: MECHA-KLAUS!
 */
export function createStage4Locks(): ArenaLock[] {
  return [
    {
      id: 'lock_oktoberfest',
      triggerX: 620,
      cameraX: 380,
      cleared: false,
      active: false,
      bannerText: 'MUNICH MARIENPLATZ — OKTOBERFEST BRAWL',
      currentWave: 0,
      waves: [
        {
          enemies: [
            { kind: 'bavarian_bouncer', offsetX: 660, y: 244 },
            { kind: 'techno_raver', offsetX: -36, y: 294 },
            { kind: 'bavarian_bouncer', offsetX: 685, y: 278 },
          ],
        },
        {
          enemies: [
            { kind: 'techno_raver', offsetX: 670, y: 238 },
            { kind: 'pretzel_knight', offsetX: 695, y: 294 },
            { kind: 'bavarian_bouncer', offsetX: -36, y: 262 },
          ],
        },
      ],
    },
    {
      id: 'lock_autobahn',
      triggerX: 1680,
      cameraX: 1440,
      cleared: false,
      active: false,
      bannerText: 'AUTOBAHN A9 — NO SPEED LIMIT',
      currentWave: 0,
      waves: [
        {
          enemies: [
            { kind: 'techno_raver', offsetX: 670, y: 240 },
            { kind: 'techno_raver', offsetX: -36, y: 300 },
            { kind: 'pretzel_knight', offsetX: 685, y: 274 },
            { kind: 'bavarian_bouncer', offsetX: 700, y: 310 },
          ],
        },
        {
          enemies: [
            { kind: 'pretzel_knight', offsetX: -40, y: 256 },
            { kind: 'pretzel_knight', offsetX: 690, y: 304 },
            { kind: 'techno_raver', offsetX: 675, y: 244 },
          ],
        },
      ],
    },
    {
      id: 'lock_berlin',
      triggerX: 2740,
      cameraX: 2500,
      cleared: false,
      active: false,
      bannerText: 'BERLIN TECHNO DISTRICT — BASS DROP',
      currentWave: 0,
      waves: [
        {
          enemies: [
            { kind: 'techno_raver', offsetX: -36, y: 238 },
            { kind: 'techno_raver', offsetX: 675, y: 312 },
            { kind: 'bavarian_bouncer', offsetX: 685, y: 252 },
            { kind: 'pretzel_knight', offsetX: 700, y: 290 },
          ],
        },
        {
          enemies: [
            { kind: 'bavarian_bouncer', offsetX: -36, y: 244 },
            { kind: 'techno_raver', offsetX: 680, y: 280 },
            { kind: 'pretzel_knight', offsetX: 695, y: 312 },
            { kind: 'techno_raver', offsetX: -36, y: 298 },
          ],
        },
      ],
    },
    {
      id: 'lock_boss_klaus',
      triggerX: 3820,
      cameraX: 3650,
      cleared: false,
      active: false,
      bannerText: 'BOSS: MECHA-KLAUS — IRON BREWERY',
      currentWave: 0,
      waves: [
        {
          enemies: [
            { kind: 'mecha_klaus', offsetX: 560, y: 276 },
            { kind: 'techno_raver', offsetX: -36, y: 248 },
          ],
        },
      ],
    },
  ];
}

export function createStage4Props(): DestructibleProp[] {
  const defs: Array<{
    kind: DestructibleProp['kind'];
    x: number;
    y: number;
    loot: DestructibleProp['loot'];
  }> = [
    { kind: 'beer_crate', x: 510, y: 226, loot: 'pretzel' },
    { kind: 'trash_can', x: 870, y: 314, loot: 'tallboy' },
    { kind: 'arcade_cabinet', x: 1180, y: 222, loot: 'crowler' },
    { kind: 'kombucha_keg', x: 1610, y: 288, loot: 'explosion' },
    { kind: 'beer_crate', x: 1960, y: 234, loot: 'pretzel' },
    { kind: 'trash_can', x: 2240, y: 318, loot: 'tallboy' },
    { kind: 'kombucha_keg', x: 2720, y: 274, loot: 'explosion' },
    { kind: 'arcade_cabinet', x: 3080, y: 224, loot: 'growler' },
    { kind: 'beer_crate', x: 3520, y: 230, loot: 'pretzel' },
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
