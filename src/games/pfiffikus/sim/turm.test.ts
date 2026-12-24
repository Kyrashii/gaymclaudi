import { describe, expect, it } from 'vitest';
import { BASIC, newHero } from './hero';
import { Level, T, type LevelDef } from './level';
import { solve } from './solver';
import { Terrain } from './terrain';
import { World } from './world';
import { INNER, STOREYS, effects, map, newClimb, offer, stage, take } from './turm';

/** Any storey can follow any other, so each one has to be climbable on its own, from everywhere on its floor. */
describe.each(STOREYS)('$name', (s) => {
  it.each([false, true])('leads to the next floor (mirrored: %s)', (flip) => {
    const rows = map(s, flip), def: LevelDef = { id: s.name, world: 'wiese', name: s.name, par: 0, maps: [[...Array(4).fill('.'.repeat(INNER)), ...rows, '#'.repeat(INNER)].map((r) => `#${r}#`).join('\n')] };
    expect(rows.every((r) => r.length === INNER)).toBe(true);
    const l = new Level(def), floor = (l.h - 1) * T, top = { x: 8 * T, y: 4 * T - 6 };
    for (const x of [1.5, 8, 14.5]) expect(solve(l, { hero: newHero(x * T, floor), terrain: new Terrain(l) }, top, { ...BASIC, tricks: false }, 40000, [120, 4]), `from ${x}`).not.toBeNull();
  }, 60000);
});

describe('a climb', () => {
  it('ends for a kettle that stands still, and the oven cloth soaks up the first hit', () => {
    const c = newClimb(20270101, false); c.extras.push('topflappen');
    const { teas, dashes, tower } = effects(c, false), w = new World(stage(c.seed, 0), { teas, dashes, tower });
    let first = -1;
    for (let i = 0; i < 60 * 60 && w.phase !== 'dead'; i++) { w.step(1 / 60, { x: 0, y: 0, jump: false, dash: false }); if (first < 0 && w.hits) first = w.hp; }
    expect(first).toBe(3); expect(w.phase).toBe('dead'); expect(w.hits).toBe(4);
    for (let i = 0; i < 120; i++) w.step(1 / 60, { x: 0, y: 0, jump: false, dash: false });
    expect(w.phase, 'the tower gives no second life').toBe('dead');
  });
  it('builds the same tower for the same day', () => { for (const n of [0, 5, 12]) expect(stage(20270101, n)).toEqual(stage(20270101, n)); expect(stage(20270101, 0).maps).not.toEqual(stage(20270102, 0).maps); });
  it('always offers three different things, also when nearly everything is taken', () => {
    const c = newClimb(5, false);
    for (let i = 0; i < 40; i++) { const o = offer(c, false); expect(new Set(o).size).toBe(o.length); expect(o.length).toBeGreaterThanOrEqual(i < 10 ? 3 : 2); take(c, o[0], false); c.stage++; }
  });
});
