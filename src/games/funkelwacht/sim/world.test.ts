import { describe, expect, it } from 'vitest';
import { openSave } from '@kit/save';
import { FRESH, Progress } from '../progress';
import { pick, steer } from './bot';
import { STAGE_ORDER, WEAPONS, type WeaponId } from './data';
import { World, type RunSetup, type Snapshot } from './world';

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

it('a night stored by the first release still loads and can be finished', () => {
  // Shape written before lanterns had colours and before the night had guests.
  const old = {
    setup: { hero: 'rabbit', stage: 'moor', endless: false, perms: { kraft: 2 } }, seed: 77, rng: 1234, time: 200, hp: 60, x: 40, y: -20, level: 12, xp: 5, dust: 30, sleep: 400, chests: 1, evos: 1, rerolls: 1, revives: 0, pending: 1, nova: 20, blessing: 2, bosses: 0, eliteAt: 1, beatAt: 2, bossDone: 0,
    weapons: [{ id: 'ruebe', level: 7 }, { id: 'funke', level: 3 }], passives: [{ id: 'muschel', level: 2 }], lanterns: [0, 1, 2, 3, 4, 5].map((i) => ({ x: 200 + i * 90, y: i * 40, lit: i < 2, progress: i < 2 ? 1 : 0 })),
  } as Snapshot;
  const w = new World(old.setup, JSON.parse(JSON.stringify(old)));
  expect([w.lit, w.level, w.phase, w.hero.hp]).toEqual([2, 12, 'choose', 60]);
  expect(Object.values(w.stats).every(Number.isFinite)).toBe(true);
  w.revives = 99; const visits = w.snapshot().guestAt!; night(w, 330);
  expect(w.time).toBeGreaterThan(329); expect(w.snapshot().guestAt).toBeGreaterThan(visits);
});

it('every guest of the night can be satisfied by walking', () => {
  const seen = new Set<string>(), w = new World(setup({ seed: 9 }));
  w.weapons = [{ id: 'funke', level: 7, timer: 0, spin: 0 }];
  for (let i = 0; i < 60 * 300 && seen.size < 4; i++) {
    if (w.phase === 'choose') { w.choose(w.offers()[0]); continue; }
    w.hero.hp = w.hero.maxHp = 1e6;
    const g = w.guest, dx = g ? g.x - w.hero.x : 0, dy = g ? g.y - w.hero.y : 0, d = Math.hypot(dx, dy);
    w.step(1 / 60, d > 8 ? dx / d : 0, d > 8 ? dy / d : 0);
    for (const e of w.events) if (e.t === 'guestdone') seen.add(e.kind);
    w.events.length = 0;
  }
  expect([...seen].sort()).toEqual(['lichtlein', 'mondkreis', 'schnuppe', 'stibitz']);
});

it('heroes who joined an old quest wake up for players who had already finished it', () => {
  const p = new Progress(openSave('x', FRESH, {}, { getItem: () => JSON.stringify({ v: 1, d: { dust: 5, heroes: ['fox', 'rabbit'], done: ['moor'], best: { won: ['garten', 'moor', 'gipfel'] } } }), setItem() {}, removeItem() {} }));
  expect(p.data.heroes).toEqual(['fox', 'rabbit', 'owl']);
  expect(p.hasStage('strand')).toBe(true); expect(p.topMoon('garten')).toBe(1); expect(p.topMoon('strand')).toBe(0);
});

it('moon phases open one at a time', () => {
  const p = new Progress({ data: structuredClone(FRESH), write() {}, reset() {} });
  for (const moon of [0, 1, 1]) { const w = new World(setup({ moon })); w.phase = 'won'; p.finish(w); }
  expect(p.topMoon('garten')).toBe(2);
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
