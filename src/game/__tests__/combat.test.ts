import { describe, expect, it } from 'vitest';
import { CHARGE_FRAMES, SPECIAL_COSTS } from '../../engine/constants';
import { VfxPools } from '../../engine/pools';
import { EnemyEntity, InputState, Projectile } from '../../engine/types';
import { createEBikeJoustState, updateEBikeJoust } from '../ebikeJoust';
import { createEnemy, updateEnemy } from '../enemySystem';
import { applyEvolutionTier, CombatCallbacks, createHero, updateHero } from '../heroSystem';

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

describe("Bad Scandi's v0.2 Hand-to-Hand, Charge & Special Energy Combat", () => {
  it('names Player 2 EL MONSTRO cleanly', () => {
    const hero = createHero(1, 'ant', false, 140, 260);
    expect(hero.name).toBe('EL MONSTRO');
  });

  it("both Odin's Marksman and El Monstro fight hand-to-hand on basic attack1 (no blaster projectile)", () => {
    const odin = createHero(0, 'odin', false, 150, 260);
    const ninja = createEnemy('hipster_ninja', 184, 262);
    const { projectiles, hits, cb } = makeHarness();

    updateHero(odin, idleInput({ attackPressed: true, attack: true }), [ninja], [], 0, 24, 616, cb);
    for (let f = 0; f < 5; f++) {
      updateHero(odin, idleInput(), [ninja], [], 0, 24, 616, cb);
    }

    expect(projectiles).toHaveLength(0);
    expect(hits).toHaveLength(1);
    expect(hits[0].damage).toBe(11);
  });

  it("holding Attack charges Odin's Marksman into Twin-Blaster Burst (3 shots + shells)", () => {
    const odin = createHero(0, 'odin', false, 150, 260);
    const { projectiles, shells, cb } = makeHarness();

    for (let f = 0; f < CHARGE_FRAMES; f++) {
      updateHero(odin, idleInput({ attack: true }), [], [], 0, 24, 616, cb);
    }
    expect(odin.chargeReady).toBe(true);

    // Release attack to fire Twin-Blaster Burst!
    updateHero(odin, idleInput({ attack: false }), [], [], 0, 24, 616, cb);
    expect(odin.action).toBe('charge_attack');

    for (let f = 0; f < 16; f++) {
      updateHero(odin, idleInput(), [], [], 0, 24, 616, cb);
    }
    expect(projectiles.filter((p) => p.kind === 'blaster_bolt')).toHaveLength(3);
    expect(shells).toHaveLength(3);
  });

  it("holding Attack charges El Monstro into shield-breaking Thunder-Axe Cleave", () => {
    const monstro = createHero(1, 'ant', false, 160, 260);
    const barista = createEnemy('aggressive_barista', 216, 262);
    const { hits, cb } = makeHarness();

    for (let f = 0; f < CHARGE_FRAMES; f++) {
      updateHero(monstro, idleInput({ attack: true }), [barista], [], 0, 24, 616, cb);
    }
    expect(monstro.chargeReady).toBe(true);

    updateHero(monstro, idleInput({ attack: false }), [barista], [], 0, 24, 616, cb);
    expect(monstro.action).toBe('charge_attack');

    for (let f = 0; f < 10; f++) {
      updateHero(monstro, idleInput(), [barista], [], 0, 24, 616, cb);
    }
    expect(hits).toHaveLength(1);
    expect(hits[0].breaksShield).toBe(true);
    expect(barista.shieldHp).toBe(0);
  });

  it("Forward Special spends 30 SP and blocks when Special Energy is too low", () => {
    const hero = createHero(0, 'odin', false, 150, 260);
    hero.overdrive = 20;
    const { projectiles, cb } = makeHarness();

    // Insufficient SP -> does not fire
    updateHero(hero, idleInput({ fwdSpecialPressed: true }), [], [], 0, 24, 616, cb);
    expect(projectiles).toHaveLength(0);

    // Sufficient SP -> fires Gungnir's Rail-Shot and deducts 30 SP
    hero.overdrive = 50;
    updateHero(hero, idleInput({ fwdSpecialPressed: true }), [], [], 0, 24, 616, cb);
    expect(projectiles).toHaveLength(1);
    expect(projectiles[0].kind).toBe('gungnir_rail');
    expect(hero.overdrive).toBeCloseTo(50 - SPECIAL_COSTS.FWD, 0);
  });

  it('Defensive Special spends 35 SP, or falls back to emergency HP breakout when SP is low', () => {
    const monstro = createHero(1, 'ant', false, 160, 260);
    const barista = createEnemy('aggressive_barista', 220, 266);
    const { hits, decals, cb } = makeHarness();

    // Emergency HP cast when SP = 0
    monstro.overdrive = 0;
    const hpBefore = monstro.hp;
    updateHero(monstro, idleInput({ defSpecialPressed: true }), [barista], [], 0, 24, 616, cb);

    expect(hits).toHaveLength(1);
    expect(barista.state).toBe('frozen');
    expect(decals).toContain('frost_patch');
    expect(monstro.hp).toBe(hpBefore - SPECIAL_COSTS.DEF_EMERGENCY_HP);
  });

  it("El Monstro's Mjölnir Keg-Return launches a piercing boomerang keg when SP >= 30", () => {
    const monstro = createHero(1, 'ant', false, 160, 260);
    monstro.overdrive = 40;
    const { projectiles, cb } = makeHarness();

    updateHero(monstro, idleInput({ fwdSpecialPressed: true }), [], [], 0, 24, 616, cb);

    expect(projectiles).toHaveLength(1);
    expect(projectiles[0].kind).toBe('mjolnir_keg');
    expect(projectiles[0].piercing).toBe(true);
    expect(projectiles[0].returning).toBe(false);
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
    expect(pools.shells.length).toBe(160);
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

  it('Altered Beast Tier 2 evolution boosts Max HP, triggers POWER UP anim, and speeds SP regen', () => {
    const hero1 = createHero(0, 'odin', false, 160, 260, 1);
    const hero2 = createHero(0, 'odin', false, 160, 260, 1);
    const { cb } = makeHarness();

    applyEvolutionTier(hero2, 2);
    expect(hero2.evolutionTier).toBe(2);
    expect(hero2.maxHp).toBe(hero1.maxHp + 20);
    expect(hero2.powerUpAnimFrames).toBeGreaterThan(0);

    hero1.overdrive = 0;
    hero2.overdrive = 0;
    updateHero(hero1, idleInput(), [], [], 0, 24, 616, cb);
    updateHero(hero2, idleInput(), [], [], 0, 24, 616, cb);
    expect(hero2.overdrive).toBeGreaterThan(hero1.overdrive);
  });

  it('Stage 2 Long Island spawns airborne Dive Seagulls and triggers Big Tony Phase 2 Overdrive', () => {
    const hero = createHero(0, 'ant', false, 180, 260, 2);
    const gull = createEnemy('dive_seagull', 420, 260);
    expect(gull.z).toBeGreaterThan(40);

    const tony = createEnemy('big_tony', 460, 260);
    tony.hp = Math.floor(tony.maxHp * 0.45);
    const spawned: string[] = [];
    updateEnemy(tony, [hero], 0, 640, {
      damageHero: () => {},
      spawnProjectile: () => {},
      spawnEnemy: (kind) => spawned.push(kind),
      spawnParticles: () => {},
      spawnText: () => {},
      playSound: () => {},
    });
    expect(tony.phase).toBe(2);
    expect(spawned).toContain('tracksuit_goon');
    expect(spawned).toContain('dive_seagull');
  });

  it('Altered Beast Tier 3 evolution adds +40 Max HP and faster SP regen than Tier 2', () => {
    const hero1 = createHero(0, 'ant', false, 160, 260, 1);
    const hero2 = createHero(0, 'ant', false, 160, 260, 2);
    const hero3 = createHero(0, 'ant', false, 160, 260, 1);
    const { cb } = makeHarness();

    applyEvolutionTier(hero3, 3);
    expect(hero3.evolutionTier).toBe(3);
    expect(hero3.maxHp).toBe(hero1.maxHp + 40);
    expect(hero3.powerUpAnimFrames).toBeGreaterThan(0);

    hero2.overdrive = 0;
    hero3.overdrive = 0;
    updateHero(hero2, idleInput(), [], [], 0, 24, 616, cb);
    updateHero(hero3, idleInput(), [], [], 0, 24, 616, cb);
    expect(hero3.overdrive).toBeGreaterThan(hero2.overdrive);
  });

  it('Stage 3 Denmark spawns shielded Viking Cosplayers and triggers Baron Von Flatpack Phase 2 Overdrive', () => {
    const hero = createHero(0, 'odin', false, 180, 260, 3);
    const viking = createEnemy('viking_cosplayer', 420, 260);
    expect(viking.shieldHp).toBeGreaterThan(0);

    const baron = createEnemy('baron_flatpack', 460, 260);
    baron.hp = Math.floor(baron.maxHp * 0.45);
    const spawned: string[] = [];
    updateEnemy(baron, [hero], 0, 640, {
      damageHero: () => {},
      spawnProjectile: () => {},
      spawnEnemy: (kind) => spawned.push(kind),
      spawnParticles: () => {},
      spawnText: () => {},
      playSound: () => {},
    });
    expect(baron.phase).toBe(2);
    expect(spawned).toContain('hygge_assassin');
    expect(spawned).toContain('minimalist_thug');
  });

  it('Altered Beast Tier 4 evolution adds +60 Max HP and faster SP regen than Tier 3', () => {
    const hero1 = createHero(0, 'odin', false, 160, 260, 1);
    const hero3 = createHero(0, 'odin', false, 160, 260, 3);
    const hero4 = createHero(0, 'odin', false, 160, 260, 1);
    const { cb } = makeHarness();

    applyEvolutionTier(hero4, 4);
    expect(hero4.evolutionTier).toBe(4);
    expect(hero4.maxHp).toBe(hero1.maxHp + 60);
    expect(hero4.powerUpAnimFrames).toBeGreaterThan(0);

    hero3.overdrive = 0;
    hero4.overdrive = 0;
    updateHero(hero3, idleInput(), [], [], 0, 24, 616, cb);
    updateHero(hero4, idleInput(), [], [], 0, 24, 616, cb);
    expect(hero4.overdrive).toBeGreaterThan(hero3.overdrive);
  });

  it('Stage 4 Germany spawns shielded Pretzel Knights and triggers Mecha-Klaus Phase 2 Overdrive', () => {
    const hero = createHero(0, 'ant', false, 180, 260, 4);
    const knight = createEnemy('pretzel_knight', 420, 260);
    expect(knight.shieldHp).toBeGreaterThan(0);

    const klaus = createEnemy('mecha_klaus', 460, 260);
    klaus.hp = Math.floor(klaus.maxHp * 0.45);
    const spawned: string[] = [];
    updateEnemy(klaus, [hero], 0, 640, {
      damageHero: () => {},
      spawnProjectile: () => {},
      spawnEnemy: (kind) => spawned.push(kind),
      spawnParticles: () => {},
      spawnText: () => {},
      playSound: () => {},
    });
    expect(klaus.phase).toBe(2);
    expect(spawned).toContain('techno_raver');
    expect(spawned).toContain('bavarian_bouncer');
  });

  it('Altered Beast Tier 5 Full Asgardian Ascension adds +80 Max HP and faster SP regen than Tier 4', () => {
    const hero1 = createHero(0, 'odin', false, 160, 260, 1);
    const hero4 = createHero(0, 'odin', false, 160, 260, 4);
    const hero5 = createHero(0, 'odin', false, 160, 260, 1);
    const { cb } = makeHarness();

    applyEvolutionTier(hero5, 5);
    expect(hero5.evolutionTier).toBe(5);
    expect(hero5.maxHp).toBe(hero1.maxHp + 80);
    expect(hero5.powerUpAnimFrames).toBeGreaterThan(0);

    hero4.overdrive = 0;
    hero5.overdrive = 0;
    updateHero(hero4, idleInput(), [], [], 0, 24, 616, cb);
    updateHero(hero5, idleInput(), [], [], 0, 24, 616, cb);
    expect(hero5.overdrive).toBeGreaterThan(hero4.overdrive);
  });

  it('Stage 5 Barcelona spawns shielded Mosaic Golems and triggers El Jefe Supremo Phase 2 Ascension Overdrive', () => {
    const hero = createHero(0, 'ant', false, 180, 260, 5);
    const golem = createEnemy('mosaic_golem', 420, 260);
    expect(golem.shieldHp).toBeGreaterThan(0);

    const boss = createEnemy('mastermind_boss', 460, 260);
    boss.hp = Math.floor(boss.maxHp * 0.45);
    const spawned: string[] = [];
    updateEnemy(boss, [hero], 0, 640, {
      damageHero: () => {},
      spawnProjectile: () => {},
      spawnEnemy: (kind) => spawned.push(kind),
      spawnParticles: () => {},
      spawnText: () => {},
      playSound: () => {},
    });
    expect(boss.phase).toBe(2);
    expect(spawned).toContain('flamenco_duelist');
    expect(spawned).toContain('mosaic_golem');
  });
});
