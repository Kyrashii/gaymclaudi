import { describe, expect, it } from 'vitest';
import { Rng } from '@kit';
import { SCHICHTEN, Stellwerk, W, plan } from './stellwerk';

/** Looks at the train next in line for every switch and turns it, one tap every `slow` seconds. */
function work(n: number, slow: number, seed: number, endless = false, limit = 600) {
  const rng = new Rng(seed), g = new Stellwerk(SCHICHTEN[n], () => rng.next(), endless), route = new Map<number, Map<number, number>>();
  // Which way leads to which door, found by walking the plan.
  const p = plan(SCHICHTEN[n].plan), step = (c: number, d: number) => c + [1, 0, -1, 0][d] + [0, 1, 0, -1][d] * W;
  const find = (c: number, trail: [number, number][]) => { if (p.homes.has(c)) { for (const [s, i] of trail) { if (!route.has(s)) route.set(s, new Map()); route.get(s)!.set(p.homes.get(c)!, i); } return; } const w = p.weichen.get(c); if (w) w.ways.forEach((d, i) => find(step(c, d), [...trail, [c, i]])); else find(step(c, p.next.get(c)!), trail); };
  find(p.start, []);
  let wait = 0;
  while (!g.over && g.time < limit) {
    g.update(1 / 60); wait -= 1 / 60;
    if (wait > 0) continue;
    for (const [cell, w] of g.plan.weichen) {
      const reach = (z: (typeof g.zuege)[0]) => { let c = z.steps[z.steps.length - 1].cell; for (let i = 0; i < 30; i++) { if (c === cell) return i; if (p.homes.has(c)) return -1; const q = g.plan.weichen.get(c); c = step(c, q ? p.weichen.get(c)!.ways[route.get(c)!.get(z.kind) ?? 0] : p.next.get(c)!); } return -1; };
      const next = g.zuege.filter((z) => !z.done && !z.steps.slice(0, -1).some((q) => q.cell === cell)).map((z) => ({ z, far: reach(z) })).filter((x) => x.far >= 0 && route.get(cell)!.has(x.z.kind)).sort((a, b) => a.far - b.far)[0];
      if (next && w.on !== route.get(cell)!.get(next.z.kind) && g.tap(cell)) { wait = slow; break; }
    }
  }
  return g;
}
describe('signal box', () => {
  it('every shift can be worked without a mistake by somebody with a calm hand', () => {
    SCHICHTEN.forEach((s, n) => { for (const seed of [1, 2, 3]) { const g = work(n, 0.45, seed); expect(`${s.name} ${g.over} ${g.hearts}`).toBe(`${s.name} true 3`); } });
  });
  it('doing nothing loses, and endless ends for a slow hand', () => {
    SCHICHTEN.forEach((s, n) => { const g = work(n, 1e9, 4); expect(g.hearts, s.name).toBe(0); });
    const g = work(8, 0.9, 5, true, 1500); expect(g.over).toBe(true); expect(g.score).toBeGreaterThan(15);
  });
});
