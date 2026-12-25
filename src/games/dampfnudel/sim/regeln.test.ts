import { describe, expect, it } from 'vitest';
import { Track, type Level } from './regeln';
import { solve } from './loeser';
import { frisch, gebracht, nachtragen, naechstes, seiten, stempel, verspaetung } from '../progress';
import reise from './reise.json';
import tage from './tage.json';

const all = [...(reise as Level[]).map((l, i) => ({ l, name: `${Math.floor(i / 15) + 1}-${(i % 15) + 1}` })), ...(tage as Level[]).map((l, i) => ({ l, name: `day ${i}` }))];
const line = (map: string, w: number, more: Partial<Level> = {}): Level => ({ w, h: map.length / w, map, seats: 1, par: 0, sol: '', gold: '', ...more });

describe('levels', () => {
  it('has nine stretches and a year of days', () => { expect(reise.length).toBe(135); expect(tage.length).toBeGreaterThanOrEqual(365); });
  it('every stored track brings everybody home, the short one on par, the other one with the stamp', () => {
    for (const { l, name } of all) {
      const t = new Track(l);
      expect(t.play(l.sol) && t.done && t.rails === l.par, `${name} short`).toBe(true);
      t.reset(); expect(t.play(l.gold) && t.done && t.stamp, `${name} stamp`).toBe(true);
    }
  });
  it('nobody can beat par', () => { for (const { l, name } of all.slice(0, 135)) { const s = solve(l, 1e6); expect(s.whole, name).toBe(true); expect(s.par, name).toBe(l.par); } }, 60000);
});

describe('friends', () => {
  it('every page can be reached on the journey alone, and rides count once', () => {
    const s = frisch(); expect(seiten(s)).toEqual([0, 0, 0, 0, 0, 0, 0]);
    s.sterne[0] = 1; const one = gebracht(s); s.sterne[0] = 7; expect(gebracht(s)).toEqual(one);
    s.sterne.fill(1); expect(seiten(s)).toEqual([5, 5, 5, 5, 5, 5, 5]);
  });
  it('an old save gets the new stretch without losing a stamp', () => {
    const s = frisch(); s.sterne = Array(120).fill(7); nachtragen(s); expect(s.sterne.length).toBe(135); expect(verspaetung(s)).toBe('keine'); expect(naechstes(s)).toBe(120); expect(stempel(s)).toBe(360);
  });
});

describe('rules', () => {
  it('takes rails back without a trace', () => {
    for (const { l } of all.slice(0, 135)) {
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
  it('a cloud carries nobody but the train, a rainbow only a full one', () => {
    const t = new Track(line('S.=..=Z' + '#a##A##', 7)); t.push(0); expect(t.riders).toEqual([8]); expect(t.why(0)).toBe('wolke');
    const free = new Track(line('S...=Z' + '#aA###', 6)); expect(free.play('rrrrr')).toBe(true); expect(free.done).toBe(true);
    const bow = new Track(line('S.^..Z' + '#a#A##', 6, { seats: 2 })); bow.push(0); expect(bow.why(0)).toBe('bogen');
    const full = new Track(line('S.^..Z' + '#a#A##', 6)); expect(full.play('rrrrr') && full.done).toBe(true);
  });
  it('rafts follow the lever, ice and crossings go straight, tunnels keep the direction', () => {
    const r = new Track(line('S.uxo.Z', 7)); r.push(0); expect(r.why(0)).toBe('floss');
    const i = new Track(line('S~.' + '...', 3)); i.push(0); expect(i.why(1)).toBe('eis');
    const u = new Track(line('S1#' + '1.Z', 3)); u.push(0); expect(u.tip.cell).toBe(3); expect(u.rails).toBe(1); u.push(0); expect(u.tip.cell).toBe(4);
  });
});
