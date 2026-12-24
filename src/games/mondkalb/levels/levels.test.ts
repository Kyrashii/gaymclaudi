import { describe, expect, it } from 'vitest';
import { look } from '../sim/rules';
import { parse } from '../sim/parse';
import { replay, solve } from '../sim/solver';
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
