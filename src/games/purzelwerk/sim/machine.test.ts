import { describe, expect, it } from 'vitest';
import { angles, turned, type Item, type Level } from './kinds';
import { DAYS, GIANTS, LEVELS, WORLD_COUNT } from './levels';
import { Room, run } from './machine';

const base = (items: Item[], o: Partial<Level> = {}): Level => ({ name: '', start: { x: 1, y: 14, dir: -1 }, nest: { x: 10.5, y: 0.25 }, items, tray: {}, berries: [], ...o });

/** The stored way must be buildable from the drawer, catch every berry, and really be needed. */
function check(l: Level) {
  const used: Record<string, number> = {}, placed: Item[] = [];
  for (const i of l.way!) { if (!new Room(l, placed).fits(i)) return `${i.k} has no room`; if (!angles(i.k).includes(i.a ?? 0)) return `${i.k} cannot be turned like that`; if ((i.x * 2) % 1 || (i.y * 2) % 1) return `${i.k} is off the grid`; placed.push(i); used[i.k] = (used[i.k] ?? 0) + 1; }
  if (JSON.stringify(Object.entries(used).sort()) !== JSON.stringify(Object.entries(l.tray).sort())) return 'the drawer holds something else';
  const m = run(l, l.way!); if (m.mode !== 'home') return `ends ${m.mode}`; if (m.got !== 7) return `berries ${m.got}`;
  return run(l, []).mode === 'home' ? 'solves itself' : 'ok';
}
describe('puzzles', () => {
  it.each(LEVELS.map((w, i) => [i + 1, w] as const))('world %i can be solved with every berry', (_n, world) => { expect(world).toHaveLength(12); expect(world.map(check)).toEqual(world.map(() => 'ok')); });
  it('so can every machine of the day', () => { expect(DAYS.map((d) => check(d.level)).filter((s) => s !== 'ok')).toEqual([]); });
  it('so can every giant, two for each world', () => { expect(GIANTS).toHaveLength(WORLD_COUNT * 2); expect(GIANTS.map(check)).toEqual(GIANTS.map(() => 'ok')); });
  it('a machine does the same every time', () => { const l = LEVELS[1][6], a = run(l, l.way!), b = run(l, l.way!); expect([a.time, a.hog.a]).toEqual([b.time, b.hog.a]); });
});

describe('machine', () => {
  it('a crooked tower of crates stands', () => { const m = run(base([0, 1, 2, 3, 4].map((n) => ({ k: 'kiste', x: 5 + (n % 2) * 0.3, y: 0.5 + n }))), []); m.p.bodies.filter((b) => b.tag === 'kiste').forEach((b, n) => { expect(b.y).toBeCloseTo(0.5 + n, 1); expect(Math.abs(b.a)).toBeLessThan(0.02); }); });
  it('nobody falls through a plank, however fast', () => { for (let x = 3; x < 6; x += 0.5) { const m = run(base([{ k: 'brett', x, y: 0.5 }], { start: { x: x - 0.5, y: 15, dir: 1 } }), [], (q) => { const h = q.hog; if (h.on && Math.abs(h.x - x) < 1.4) expect(h.y).toBeGreaterThan(1.1); }); expect(m.over).toBe(true); } });
  it('biscuits pass a push on to the button', () => { const m = run(base([{ k: 'kekse', x: 5.5, y: 0.5 }, { k: 'knopf', x: 7.5, y: 0.14 }, { k: 'tor', x: 9, y: 1.5, h: 3 }, { k: 'brett', x: 3.5, y: 6, a: -3 }], { start: { x: 1.5, y: 8, dir: 1 } }), []); expect(m.pressed).toBe(1); expect(m.open[0]).toBe(1); });
  it('a puddle ends the run and a frog throws him over it', () => { const pond: Item = { k: 'pfuetze', x: 6, y: 0.14, w: 6 }, l = base([pond], { start: { x: 2, y: 6, dir: 1 } }); expect(run(l, []).mode).toBe('wet'); expect(run(l, [{ k: 'frosch', x: 4, y: 4, a: -3 }]).mode).not.toBe('wet'); });
  it('turning right goes clockwise and round again', () => { let a = 0; for (let i = 0; i < 24; i++) a = turned('brett', a, 1); expect(a).toBe(0); expect(turned('brett', 0, 1)).toBe(-1); expect(turned('brett', 0, -1)).toBe(1); expect(turned('raupe', 0, 1)).toBe(1); expect(turned('puste', 12, -1)).toBe(-9); });
  it('a mill wheel throws him off to the side it turns to', () => { for (const a of [0, 1]) { const m = run(base([{ k: 'rad', x: 6, y: 5, a }], { start: { x: 6 - (a ? -1 : 1) * 1, y: 9, dir: a ? -1 : 1 } }), [], (q) => { if (q.hog.y < 2) q.time = 99; }); expect(Math.sign(m.hog.x - 6)).toBe(a ? -1 : 1); } });
  it('a cuckoo shoves whoever passes its door, and nobody behind it', () => { const clock = (a: number) => { let far = 0; run(base([{ k: 'kuckuck', x: 6, y: 5, a }], { start: { x: 4, y: 7, dir: 1 }, nest: { x: 1, y: 0.25 } }), [], (q) => { for (const e of q.events) if (e.t === 'shove') far++; q.events = []; }); return far; }; expect([clock(1), clock(0)]).toEqual([0, 1]); });
});
