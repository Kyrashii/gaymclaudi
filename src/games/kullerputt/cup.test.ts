import { describe, expect, it, vi } from 'vitest';
import { LEGS, RIVALS, STAGES, cupHole, outcome, played, rivalRound, score, startCup, type Cup } from './cup';
import { unkey } from './progress';
import { ALL, WORLDS, courseOf } from './sim/holes';
import recorded from './sim/rivals.json';
import { Replay } from './sim/replay';
import type { Shot } from './sim/solve';
import { World } from './sim/world';

// Real physics takes its time when other suites run beside it.
vi.setConfig({ testTimeout: 60_000 });

const rounds = recorded as unknown as Record<string, Shot[][]>;

// The rival is on screen, so a round that no longer ends in the cup would leave it standing around.
it.each(ALL)('rivals still get round %s after changes to the physics', (id) => {
  expect(rounds[id].length).toBeGreaterThan(2);
  for (const shots of rounds[id]) {
    const w = new World(courseOf(id)), play = new Replay(w, shots);
    for (let i = 0; i < 60 * 150 && w.s.mode !== 'cup'; i++) play.step();
    expect(w.s.mode === 'cup' && play.i, `${id} in ${shots.length}`).toBe(shots.length);
  }
});

describe('a match', () => {
  const run = (c: Cup, results: [mine: number, theirs: number][]) => results.reduce<Cup>((s, [a, b]) => ({ ...s, mine: [...s.mine, a], theirs: [...s.theirs, b] }), c);
  it('ends as soon as the lead cannot be caught up, and goes on after a draw', () => {
    const c = startCup('wiese', 1, 0, 4);
    expect(outcome(run(c, [[1, 2]]))).toBe('open');
    expect(outcome(run(c, [[1, 2], [2, 3]]))).toBe('won');
    expect(outcome(run(c, [[1, 2], [3, 2]]))).toBe('open');
    const level = run(c, [[1, 2], [3, 2], [2, 2]]);
    expect(outcome(level)).toBe('open');
    expect(outcome(run(level, [[2, 2]]))).toBe('open');
    expect(outcome(run(level, [[3, 2]]))).toBe('lost');
    expect(score(level)).toEqual([1, 1]);
  });
  it('plays every hole of its world once on the way to the trophy', () => {
    const keys = STAGES.flatMap((_, stage) => { let c = startCup('lagune', 2, stage, 9); return Array.from({ length: LEGS }, () => { const k = cupHole(c); c = played(c, 3); return k; }); });
    expect(new Set(keys).size).toBe(9);
    expect(keys.every((k) => unkey(k).mirror && unkey(k).world === 'lagune')).toBe(true);
  });
  it('gets harder from match to match and from silver to gold', () => {
    const over = (tier: 1 | 2, stage: number) => { let s = 0, n = 0; for (const w of WORLDS) for (let seed = 1; seed < 40; seed++) { let c = startCup(w, tier, stage, seed * 7717); for (let i = 0; i < LEGS; i++) { s += rivalRound(c).length - unkey(cupHole(c)).def.par; n++; c = played(c, 3); } } return s / n; };
    const all = [over(1, 0), over(1, 1), over(1, 2), over(2, 0), over(2, 1), over(2, 2)];
    expect(all[0]).toBeGreaterThan(0.6);
    expect(all[2]).toBeLessThan(all[1]); expect(all[1]).toBeLessThan(all[0]);
    expect(all[5]).toBeLessThan(all[4]); expect(all[4]).toBeLessThan(all[3]);
    expect(all[2]).toBeGreaterThan(-0.4); // Playing to par has to be enough for a fair chance at silver.
  });
  it('never meets the same rival twice in a cup', () => { for (const w of WORLDS) expect(new Set(RIVALS[w].map(([s]) => s)).size).toBe(STAGES.length); });
});
