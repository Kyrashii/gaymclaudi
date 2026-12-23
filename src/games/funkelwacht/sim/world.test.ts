import { describe, expect, it } from 'vitest';
import { FRESH, Progress } from '../progress';
import { pick, steer } from './bot';
import { STAGE_ORDER, WEAPONS, type WeaponId } from './data';
import { World, type RunSetup } from './world';

const setup = (o: Partial<RunSetup> = {}): RunSetup => ({ hero: 'fox', stage: 'garten', endless: false, perms: {}, seed: 5, ...o });
function night(w: World, until: number) {
  let m = { x: 0, y: 0 }, n = 0;
  while ((w.phase === 'play' || w.phase === 'choose') && w.time < until) {
    if (w.phase === 'choose') { w.choose(pick(w, w.offers())); continue; }
    if (n++ % 6 === 0) m = steer(w);
    w.step(1 / 60, m.x, m.y); w.events.length = 0;
  }
  return w;
}

describe('gifts', () => {
  it.each(Object.keys(WEAPONS) as WeaponId[])('%s hurts foes at level 1, 6 and evolved', (id) => {
    for (const level of [1, 6, 7]) {
      const w = new World(setup());
      w.weapons = [{ id, level, timer: 0, spin: 0 }]; w.refresh();
      // A snail that walks into everything, but too tough to go down.
      const foes = [0, 1, 2].map((i) => { const f = w.addFoe('schnecke', 40 + i * 6, i * 8); f.hp = f.maxHp = 1e6; return f; });
      for (let i = 0; i < 60 * 6; i++) { w.hero.hp = w.hero.maxHp; w.step(1 / 60, 0, 0); }
      expect(foes.reduce((s, f) => s + f.maxHp - f.hp, 0), `level ${level}`).toBeGreaterThan(20);
    }
  });
});

it('a level-up always offers at least two different cards, even with everything maxed', () => {
  const w = new World(setup());
  for (let i = 0; i < 120; i++) {
    const o = w.offers();
    expect(o.length).toBeGreaterThanOrEqual(2);
    expect(new Set(o.map((x) => JSON.stringify(x))).size).toBe(o.length);
    w.gain(pick(w, o));
  }
  expect(w.weapons.every((x) => x.level >= 6)).toBe(true);
});

it('a night resumed from storage continues with the same build', () => {
  const a = night(new World(setup()), 95), b = new World(a.setup, JSON.parse(JSON.stringify(a.snapshot())));
  const view = (w: World) => ({ t: w.time, l: w.level, xp: w.xp, w: w.weapons.map((x) => [x.id, x.level]), p: w.passives, lit: w.lit, hp: w.hero.hp, max: w.hero.maxHp, x: w.hero.x });
  expect(view(b)).toEqual(view(a));
  night(b, 100);
  expect(b.time).toBeGreaterThan(99);
});

it('winning opens the next place and pays quests once', () => {
  const p = new Progress({ data: structuredClone(FRESH), write() {}, reset() {} }), w = new World(setup());
  w.phase = 'won'; w.sleep = 600; w.time = 430;
  expect(p.hasStage('moor')).toBe(false);
  const first = p.finish(w), dust = p.data.dust;
  expect(first.stage).toBe('moor'); expect(first.quests).toContain('garten'); expect(p.hasHero('hedgehog')).toBe(true);
  const again = p.finish(w);
  expect(again.quests).toEqual([]); expect(again.stage).toBeNull(); expect(p.data.dust - dust).toBe(again.dust);
  expect(STAGE_ORDER.filter((s) => p.hasStage(s))).toEqual(['garten', 'moor']);
});
