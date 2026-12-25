import { describe, expect, it } from 'vitest';
import { Track, type Level } from './regeln';
import { solve } from './loeser';
import reise from './reise.json';
import tage from './tage.json';

const all = [...(reise as Level[]).map((l, i) => ({ l, name: `${Math.floor(i / 15) + 1}-${(i % 15) + 1}` })), ...(tage as Level[]).map((l, i) => ({ l, name: `day ${i}` }))];
const line = (map: string, w: number, more: Partial<Level> = {}): Level => ({ w, h: map.length / w, map, seats: 1, par: 0, sol: '', gold: '', ...more });

describe('levels', () => {
  it('has 120 levels and a year of days', () => { expect(reise.length).toBe(120); expect(tage.length).toBeGreaterThanOrEqual(365); });
  it('every stored track brings everybody home, the short one on par, the other one with the stamp', () => {
    for (const { l, name } of all) {
      const t = new Track(l);
      expect(t.play(l.sol) && t.done && t.rails === l.par, `${name} short`).toBe(true);
      t.reset(); expect(t.play(l.gold) && t.done && t.stamp, `${name} stamp`).toBe(true);
    }
  });
  it('nobody can beat par', () => { for (const { l, name } of all.slice(0, 120)) { const s = solve(l, 1e6); expect(s.whole, name).toBe(true); expect(s.par, name).toBe(l.par); } }, 60000);
});

describe('rules', () => {
  it('takes rails back without a trace', () => {
    for (const { l } of all.slice(0, 120)) {
      const t = new Track(l), fresh = new Track(l), half = Math.floor(l.sol.length / 2);
      t.play(l.sol); t.cut(half); fresh.play(t.moves);
      expect([t.riders, t.home, t.steam, t.flips, [...t.gone]]).toEqual([fresh.riders, fresh.home, fresh.steam, fresh.flips, [...fresh.gone]]);
      expect(t.moves).toBe(l.sol.slice(0, t.moves.length)); expect(t.tip.jump && t.steps.length < 3).toBeFalsy();
    }
  });
  it('a full train leaves people standing, a wagon makes room', () => {
    const t = new Track(line('S.w.Z' + '#a#b#', 5)); t.push(0); expect(t.riders).toEqual([5 + 1]); t.push(0); t.push(0); expect(t.riders).toEqual([6, 8]); expect(t.why(0)).toBe('warten');
  });
  it('in the sleeping car only the last one gets off', () => {
    const map = 'S....Z' + '#abAB#', open = new Track(line(map, 6, { seats: 2 })), sleeper = new Track(line(map, 6, { seats: 2, stack: true }));
    open.play('rrrr'); sleeper.play('rrrr');
    expect(open.home).toEqual([7, 8]); expect(sleeper.home).toEqual([8]);
  });
  it('the skunk travels alone', () => { const t = new Track(line('S...Z' + '#ag##', 5, { seats: 2 })); t.push(0); t.push(0); expect(t.riders).toEqual([6, -1]); });
  it('rafts follow the lever, ice and crossings go straight, tunnels keep the direction', () => {
    const r = new Track(line('S.uxo.Z', 7)); r.push(0); expect(r.why(0)).toBe('floss');
    const i = new Track(line('S~.' + '...', 3)); i.push(0); expect(i.why(1)).toBe('eis');
    const u = new Track(line('S1#' + '1.Z', 3)); u.push(0); expect(u.tip.cell).toBe(3); expect(u.rails).toBe(1); u.push(0); expect(u.tip.cell).toBe(4);
  });
});
