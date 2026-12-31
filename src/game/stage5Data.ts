import { ArenaLock, DestructibleProp } from '../engine/types';
import { nextUid } from './heroSystem';

/**
 * Stage 5: Barcelona, Spain — "The Final Tapas" (4480px Mediterranean Sunrise Finale)
 * Locale-exclusive enemies: Tapas Chefs, Flamenco Duelists, Shielded Gaudí Mosaic Golems,
 * and FINAL BOSS: EL JEFE SUPREMO (The Grand Bureaucratic Mastermind)!
 */
export function createStage5Locks(): ArenaLock[] {
  return [
    {
      id: 'lock_ramblas',
      triggerX: 620,
      cameraX: 380,
      cleared: false,
      active: false,
      bannerText: 'LAS RAMBLAS — THE FINAL TAPAS',
      currentWave: 0,
      waves: [
        {
          enemies: [
            { kind: 'flamenco_duelist', offsetX: 660, y: 244 },
            { kind: 'tapas_chef', offsetX: -36, y: 294 },
            { kind: 'flamenco_duelist', offsetX: 685, y: 278 },
          ],
        },
        {
          enemies: [
            { kind: 'tapas_chef', offsetX: 670, y: 238 },
            { kind: 'mosaic_golem', offsetX: 695, y: 294 },
            { kind: 'flamenco_duelist', offsetX: -36, y: 262 },
          ],
        },
      ],
    },
    {
      id: 'lock_parkguell',
      triggerX: 1680,
      cameraX: 1440,
      cleared: false,
      active: false,
      bannerText: 'PARK GUELL — MOSAIC GUARDIANS',
      currentWave: 0,
      waves: [
        {
          enemies: [
            { kind: 'flamenco_duelist', offsetX: 670, y: 240 },
            { kind: 'flamenco_duelist', offsetX: -36, y: 300 },
            { kind: 'mosaic_golem', offsetX: 685, y: 274 },
            { kind: 'tapas_chef', offsetX: 700, y: 310 },
          ],
        },
        {
          enemies: [
            { kind: 'mosaic_golem', offsetX: -40, y: 256 },
            { kind: 'mosaic_golem', offsetX: 690, y: 304 },
            { kind: 'flamenco_duelist', offsetX: 675, y: 244 },
          ],
        },
      ],
    },
    {
      id: 'lock_sagrada',
      triggerX: 2740,
      cameraX: 2500,
      cleared: false,
      active: false,
      bannerText: 'SAGRADA PLAZA — SUNRISE GAUNTLET',
      currentWave: 0,
      waves: [
        {
          enemies: [
            { kind: 'flamenco_duelist', offsetX: -36, y: 238 },
            { kind: 'flamenco_duelist', offsetX: 675, y: 312 },
            { kind: 'tapas_chef', offsetX: 685, y: 252 },
            { kind: 'mosaic_golem', offsetX: 700, y: 290 },
          ],
        },
        {
          enemies: [
            { kind: 'tapas_chef', offsetX: -36, y: 244 },
            { kind: 'flamenco_duelist', offsetX: 680, y: 280 },
            { kind: 'mosaic_golem', offsetX: 695, y: 312 },
            { kind: 'tapas_chef', offsetX: -36, y: 298 },
          ],
        },
      ],
    },
    {
      id: 'lock_boss_mastermind',
      triggerX: 3820,
      cameraX: 3650,
      cleared: false,
      active: false,
      bannerText: 'FINAL BOSS: EL JEFE SUPREMO',
      currentWave: 0,
      waves: [
        {
          enemies: [
            { kind: 'mastermind_boss', offsetX: 560, y: 276 },
            { kind: 'flamenco_duelist', offsetX: -36, y: 248 },
          ],
        },
      ],
    },
  ];
}

export function createStage5Props(): DestructibleProp[] {
  const defs: Array<{
    kind: DestructibleProp['kind'];
    x: number;
    y: number;
    loot: DestructibleProp['loot'];
  }> = [
    { kind: 'beer_crate', x: 510, y: 226, loot: 'paella' },
    { kind: 'trash_can', x: 870, y: 314, loot: 'tallboy' },
    { kind: 'arcade_cabinet', x: 1180, y: 222, loot: 'crowler' },
    { kind: 'kombucha_keg', x: 1610, y: 288, loot: 'explosion' },
    { kind: 'beer_crate', x: 1960, y: 234, loot: 'paella' },
    { kind: 'trash_can', x: 2240, y: 318, loot: 'tallboy' },
    { kind: 'kombucha_keg', x: 2720, y: 274, loot: 'explosion' },
    { kind: 'arcade_cabinet', x: 3080, y: 224, loot: 'growler' },
    { kind: 'beer_crate', x: 3520, y: 230, loot: 'paella' },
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
