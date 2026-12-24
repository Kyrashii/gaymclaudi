import { describe, expect, it } from 'vitest';
import { look } from '../sim/rules';
import { parse } from '../sim/parse';
import { replay, solve } from '../sim/solver';
import { FIRST, daily, today, weekday } from './daily';
import DAYS from './days';
import { PER_WORLD, WORLDS } from './index';

describe.each(WORLDS.map((w) => [w.name, w] as const))('%s', (_, world) => {
  it('has twelve different levels', () => {
    expect(world.levels).toHaveLength(PER_WORLD);
    expect(new Set(world.levels.map((l) => l.map)).size).toBe(PER_WORLD);
  });
  it.each(world.levels.map((l) => [l.name, l] as const))('%s leads home in exactly its par, and the clover can be had', (_, sketch) => {
    const l = parse(sketch), home = solve(l, l.start, { cheap: true }), both = solve(l, l.start, { cheap: true, star: true });
    expect(home?.turns).toBe(sketch.par);
    // The replay goes through the real rules move by move and throws if one is refused.
    replay(l, l.start, home!); replay(l, l.start, both!);
    expect(l.start.cats.filter((c) => look(l, l.start).shade[c])).toEqual([]);
  }, 20000);
});
it('no level name is used twice', () => { const names = WORLDS.flatMap((w) => w.levels.map((l) => l.name)); expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]); });

describe('puzzles of the day', () => {
  // A board can be reached by any date, so all of them have to work.
  it.each([0, 1, 2, 3, 4, 5, 6])('weekday %i: every board leads home in exactly its par, and the clover can be had', (wd) => {
    for (let i = 0; i < DAYS.length; i++) {
      const day = FIRST + i; if (weekday(day) !== wd) continue;
      const k = daily(day), l = parse(k), home = solve(l, l.start, { cheap: true }), both = solve(l, l.start, { cheap: true, star: true });
      expect(home?.turns, `board of day ${day}`).toBe(k.par);
      replay(l, l.start, home!); replay(l, l.start, both!);
      expect(l.star).toBeGreaterThanOrEqual(0);
    }
  }, 60000);
  it('are short on Mondays and long on Sundays', () => {
    const monday = today(new Date(2026, 11, 28)), pars = Array.from({ length: 53 }, (_, w) => [daily(monday + w * 7).par, daily(monday + w * 7 + 6).par]);
    expect(Math.max(...pars.map((p) => p[0]))).toBeLessThan(Math.min(...pars.map((p) => p[1])));
  });
  it('change at midnight where the player is', () => { expect(today(new Date(2026, 11, 24, 23, 59)) + 1).toBe(today(new Date(2026, 11, 25, 0, 0))); });
});
