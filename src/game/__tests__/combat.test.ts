import { describe, expect, it } from 'vitest';
import { createEnemy } from '../enemySystem';
import { CombatCallbacks, createHero, updateHero } from '../heroSystem';
import { createEBikeJoustState, updateEBikeJoust } from '../ebikeJoust';
import { EnemyEntity, InputState, Projectile } from '../../engine/types';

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
    ...overrides,
  };
}

function makeHarness() {
  const projectiles: Projectile[] = [];
  const hits: Array<{ enemyId: string; damage: number; breaksShield: boolean; freezeFrames?: number }> = [];
  const cb: CombatCallbacks = {
    spawnProjectile: (p) => projectiles.push(p),
    spawnParticles: () => {},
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
    triggerHitStop: () => {},
    playSound: () => {},
  };
  return { projectiles, hits, cb };
}

describe("Bad Scandi's Norse Combat Kits", () => {
  it("Odin's Marksman fires piercing shield-breaking Gungnir's Rail-Shot", () => {
    const hero = createHero(0, 'odin', false, 100, 200);
    const { projectiles, cb } = makeHarness();

    updateHero(hero, idleInput({ fwdSpecialPressed: true }), [], [], 0, 16, 464, cb);

    expect(projectiles).toHaveLength(1);
    expect(projectiles[0].kind).toBe('gungnir_rail');
    expect(projectiles[0].piercing).toBe(true);
    expect(projectiles[0].breaksShield).toBe(true);
  });

  it("Odin's Bifröst Warp-Step teleports hero and leaves an exploding decoy", () => {
    const hero = createHero(0, 'odin', false, 100, 200);
    const { projectiles, cb } = makeHarness();

    updateHero(hero, idleInput({ defSpecialPressed: true }), [], [], 0, 16, 464, cb);

    expect(hero.x).toBeGreaterThan(150);
    expect(hero.facing).toBe(-1);
    expect(projectiles.some((p) => p.kind === 'bifrost_decoy' && p.x === 100)).toBe(true);
  });

  it("Ant's Mjölnir Keg-Return launches a piercing boomerang keg", () => {
    const ant = createHero(1, 'ant', false, 120, 200);
    const { projectiles, cb } = makeHarness();

    updateHero(ant, idleInput({ fwdSpecialPressed: true }), [], [], 0, 16, 464, cb);

    expect(projectiles).toHaveLength(1);
    expect(projectiles[0].kind).toBe('mjolnir_keg');
    expect(projectiles[0].piercing).toBe(true);
    expect(projectiles[0].returning).toBe(false);
  });

  it("Ant's Fimbulwinter Riff freezes nearby enemies", () => {
    const ant = createHero(1, 'ant', false, 120, 200);
    const barista = createEnemy('aggressive_barista', 165, 204);
    const { hits, cb } = makeHarness();

    updateHero(ant, idleInput({ defSpecialPressed: true }), [barista], [], 0, 16, 464, cb);

    expect(hits).toHaveLength(1);
    expect(hits[0].freezeFrames).toBeGreaterThan(0);
    expect(barista.state).toBe('frozen');
  });

  it("Ant's Midgard Suplex grabs a nearby enemy and leaps vertically", () => {
    const ant = createHero(1, 'ant', false, 120, 200);
    const ninja: EnemyEntity = createEnemy('hipster_ninja', 140, 202);
    const { cb } = makeHarness();

    // Start dash toward ninja
    updateHero(ant, idleInput({ dashPressed: true }), [ninja], [], 0, 16, 464, cb);
    expect(ant.action).toBe('dash');

    // Step dash frame into grab range
    updateHero(ant, idleInput(), [ninja], [], 0, 16, 464, cb);
    expect(ant.action).toBe('suplex_leap');
    expect(ant.grabbedEnemyId).toBe(ninja.id);
    expect(ninja.state).toBe('grabbed');
  });

  it('E-Bike Joust spawns Odin shots and Ant axe swings cleanly', () => {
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
