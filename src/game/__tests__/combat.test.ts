import { describe, expect, it } from 'vitest';
import { VfxPools } from '../../engine/pools';
import { EnemyEntity, InputState, Projectile } from '../../engine/types';
import { createEBikeJoustState, updateEBikeJoust } from '../ebikeJoust';
import { createEnemy } from '../enemySystem';
import { CombatCallbacks, createHero, updateHero } from '../heroSystem';

function idleInput(overrides: Partial<InputState> = {}): InputState {
  return {
    moveX: 0,
    moveY: 0,
    upPressed: false,
    downPressed: false,
    leftPressed: false,
    rightPressed: false,
    attack: false,
    attackPressed: false,
    jump: false,
    jumpPressed: false,
    fwdSpecialPressed: false,
    defSpecialPressed: false,
    dashPressed: false,
    overdrivePressed: false,
    pausePressed: false,
    confirmPressed: false,
    backPressed: false,
    doubleTapDir: 0,
    doubleTapVert: 0,
    ...overrides,
  };
}

function makeHarness() {
  const projectiles: Projectile[] = [];
  const hits: Array<{ enemyId: string; damage: number; breaksShield: boolean; freezeFrames?: number }> = [];
  const shells: number[] = [];
  const decals: string[] = [];
  const cb: CombatCallbacks = {
    spawnProjectile: (p) => projectiles.push(p),
    spawnParticles: () => {},
    spawnShellCasing: (x) => shells.push(x),
    spawnDecal: (kind) => decals.push(kind),
    spawnText: () => {},
    damageEnemy: (e, _h, damage, _kb, _lz, breaksShield, freezeFrames) => {
      hits.push({ enemyId: e.id, damage, breaksShield, freezeFrames });
      if (breaksShield) e.shieldHp = 0;
      e.hp -= damage;
      if (freezeFrames) {
        e.freezeFrames = freezeFrames;
        e.state = 'frozen';
      }
    },
    damageProp: () => {},
    triggerGlobalHitStop: () => {},
    playSound: () => {},
  };
  return { projectiles, hits, shells, decals, cb };
}

describe("Bad Scandi's v0.2 Hi-Bit Combat & VFX Systems", () => {
  it('names Player 2 EL MONSTRO cleanly', () => {
    const hero = createHero(1, 'ant', false, 140, 260);
    expect(hero.name).toBe('EL MONSTRO');
  });

  it("Odin's Marksman fires piercing Gungnir's Rail-Shot and ejects a brass shell casing", () => {
    const hero = createHero(0, 'odin', false, 150, 260);
    const { projectiles, shells, cb } = makeHarness();

    updateHero(hero, idleInput({ fwdSpecialPressed: true }), [], [], 0, 24, 616, cb);

    expect(projectiles).toHaveLength(1);
    expect(projectiles[0].kind).toBe('gungnir_rail');
    expect(projectiles[0].piercing).toBe(true);
    expect(projectiles[0].breaksShield).toBe(true);
    expect(shells).toHaveLength(1);
  });

  it("Odin's Bifröst Warp-Step teleports hero and leaves an exploding decoy", () => {
    const hero = createHero(0, 'odin', false, 150, 260);
    const { projectiles, cb } = makeHarness();

    updateHero(hero, idleInput({ defSpecialPressed: true }), [], [], 0, 24, 616, cb);

    expect(hero.x).toBeGreaterThan(250);
    expect(hero.facing).toBe(-1);
    expect(projectiles.some((p) => p.kind === 'bifrost_decoy' && p.x === 150)).toBe(true);
  });

  it("El Monstro's Mjölnir Keg-Return launches a piercing boomerang keg", () => {
    const monstro = createHero(1, 'ant', false, 160, 260);
    const { projectiles, cb } = makeHarness();

    updateHero(monstro, idleInput({ fwdSpecialPressed: true }), [], [], 0, 24, 616, cb);

    expect(projectiles).toHaveLength(1);
    expect(projectiles[0].kind).toBe('mjolnir_keg');
    expect(projectiles[0].piercing).toBe(true);
    expect(projectiles[0].returning).toBe(false);
  });

  it("El Monstro's Fimbulwinter Riff freezes nearby enemies and leaves a frost patch decal", () => {
    const monstro = createHero(1, 'ant', false, 160, 260);
    const barista = createEnemy('aggressive_barista', 220, 266);
    const { hits, decals, cb } = makeHarness();

    updateHero(monstro, idleInput({ defSpecialPressed: true }), [barista], [], 0, 24, 616, cb);

    expect(hits).toHaveLength(1);
    expect(hits[0].freezeFrames).toBeGreaterThan(0);
    expect(barista.state).toBe('frozen');
    expect(decals).toContain('frost_patch');
  });

  it("El Monstro's Midgard Suplex grabs a nearby enemy and leaps vertically", () => {
    const monstro = createHero(1, 'ant', false, 160, 260);
    const ninja: EnemyEntity = createEnemy('hipster_ninja', 190, 264);
    const { cb } = makeHarness();

    updateHero(monstro, idleInput({ dashPressed: true }), [ninja], [], 0, 24, 616, cb);
    expect(monstro.action).toBe('dash');

    updateHero(monstro, idleInput(), [ninja], [], 0, 24, 616, cb);
    expect(monstro.action).toBe('suplex_leap');
    expect(monstro.grabbedEnemyId).toBe(ninja.id);
    expect(ninja.state).toBe('grabbed');
  });

  it('supports Streets of Rage 3 vertical lane evade roll with i-frames', () => {
    const hero = createHero(0, 'odin', false, 160, 270);
    const { cb } = makeHarness();

    updateHero(hero, idleInput({ doubleTapVert: -1 }), [], [], 0, 24, 616, cb);
    expect(hero.action).toBe('evade_roll');
    expect(hero.invulnFrames).toBeGreaterThan(0);
    const yBefore = hero.y;
    updateHero(hero, idleInput(), [], [], 0, 24, 616, cb);
    expect(hero.y).toBeLessThan(yBefore);
  });

  it('VfxPools pre-allocates fixed capacity and updates shells with asphalt bounce', () => {
    const pools = new VfxPools();
    pools.spawnShellCasing(200, 260, 40, 1);
    let bounced = false;
    for (let i = 0; i < 40; i++) {
      pools.update(() => {
        bounced = true;
      });
    }
    expect(bounced).toBe(true);
    expect(pools.shells.length).toBe(64);
  });

  it('E-Bike Joust spawns Odin shots and El Monstro axe swings cleanly at 640x360', () => {
    const state = createEBikeJoustState();
    const projs: Projectile[] = [];
    const status = updateEBikeJoust(
      state,
      idleInput({ attack: true, jumpPressed: true }),
      idleInput(),
      projs,
      {
        spawnProjectile: (p) => projs.push(p),
        spawnParticles: () => {},
        spawnText: () => {},
        triggerHitStop: () => {},
        playSound: () => {},
      }
    );

    expect(status).toBe('running');
    expect(projs.some((p) => p.kind === 'ebike_bolt')).toBe(true);
    expect(state.axeSwingFrames).toBeGreaterThan(0);
  });
});
