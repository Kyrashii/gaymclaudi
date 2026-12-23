import { describe, expect, it } from 'vitest';
import { FRESH, GOALS, HEARTS, NEED, Progress, TIGHT, advance, dailyHoles, keyOf, runHearts, runPar, startRun, unkey, type Key } from './progress';
import { ALL, HOLES, WORLDS } from './sim/holes';

const fresh = () => new Progress({ data: structuredClone(FRESH), write() {} } as never);

describe('tour', () => {
  it('can be played from the first hole to the last mirror hole with one star each on the way', () => {
    const p = fresh(), seen = new Set<Key>();
    for (let i = 0; i < ALL.length * 2; i++) { const k = p.next(); expect(p.playable(k)).toBe(true); expect(seen.has(k), `${k} comes twice, the next world stays shut`).toBe(false); seen.add(k); p.finish(k, unkey(k).def.par, 0); }
    expect(seen.size).toBe(ALL.length * 2);
  });
  it('opens a world with a clumsy but complete tour so far', () => {
    WORLDS.forEach((w, i) => expect(NEED[w], w).toBeLessThanOrEqual(WORLDS.slice(0, i).reduce((s, x) => s + HOLES[x].length * 2, 0)));
  });
  it('pays every star and button only once', () => {
    const p = fresh(), first = p.finish('wiese/0', 1, 7), money = p.data.buttons;
    expect(first.buttons).toBeGreaterThan(5);
    expect(p.finish('wiese/0', 1, 7).buttons).toBe(0);
    expect(p.data.buttons).toBe(money);
    p.finish('wiese/0', 6, 0);
    expect(p.data.best['wiese/0']).toBe(1);
  });
  it('hands out every goal figure to someone who does everything', () => {
    const p = fresh();
    for (const mirror of [false, true]) for (const id of ALL) p.finish(keyOf(id, mirror), 1, 7);
    Object.assign(p.data.totals, { bumps: 9999, lost: 9999, daily: 99 }); p.data.run = 99; p.goals();
    for (const g of GOALS) expect(p.data.skins, g.text).toContain(g.skin);
    p.data.buttons = 9999;
    while (p.left().length) expect(p.pull()).not.toBeNull();
    expect(new Set(p.data.skins).size).toBe(p.data.skins.length);
  });
});

describe('rounds', () => {
  it('gives everyone with the same worlds the same daily holes', () => {
    const a = dailyHoles('2026-12-24', fresh());
    expect(dailyHoles('2026-12-24', fresh())).toEqual(a);
    expect(new Set(a.map((k) => unkey(k).id)).size).toBe(5);
    expect(dailyHoles('2026-12-25', fresh())).not.toEqual(a);
  });
  it('takes hearts for strokes over par and gets stricter', () => {
    const p = fresh(); let r = startRun(p, 5);
    const par = runPar(r);
    expect(runHearts(r, par + 2)).toBe(HEARTS - 2);
    expect(advance(p, r, par + 1).hearts).toBe(HEARTS - 1);
    expect(advance(p, { ...r, hearts: 2 }, par - 1).hearts).toBeGreaterThan(2);
    const seen = new Set<string>();
    for (let i = 0; i < 9; i++) { seen.add(unkey(r.key).id); r = advance(p, r, runPar(r)); }
    expect(seen.size).toBe(9);
    const hard = { ...r, n: TIGHT, key: ALL.find((id) => unkey(id).def.par > 2)! };
    expect(runPar(hard)).toBeLessThan(unkey(hard.key).def.par);
  });
});
