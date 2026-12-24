import { expect, test } from 'vitest';
import { play } from './bot';
import { BAU, GOOD_IDS, bau, type BauId, type Good } from './data';
import { SCENES, freeScene } from './scenes';
import { World } from './world';

const scene = (id: string) => SCENES.find((s) => s.id === id)!, run = (w: World, s: number) => { for (let i = 0; i < s * 20; i++) w.step(1 / 20); };
/** Everything of one good that exists: in the store, in huts, on building sites and in paws. */
const all = (w: World, g: Good) => (w.s.stock[g] ?? 0) + w.s.houses.reduce((a, h) => a + (h.in[g] ?? 0) + (h.out[g] ?? 0) + (h.works?.got[g] ?? 0), 0) + w.s.folk.reduce((a, f) => a + (f.hold?.g === g ? f.hold.n : 0), 0);
/** First free place for a plan. */
const spot = (w: World, p: BauId) => { for (let y = 1; y < w.size; y++) for (let x = 1; x < w.size; x++) if (!w.blocked(p, x, y)) return [x, y] as const; throw new Error(`no room for ${p}`); };

test('a village saved in the middle of its work comes back whole and goes on', () => {
  const w = new World(scene('toast')); play(w, 6); run(w, 3.3);
  const back = new World(scene('toast'), JSON.parse(JSON.stringify(w.snapshot())));
  for (const g of GOOD_IDS) expect(all(back, g), g).toBeCloseTo(all(w, g), 5);
  expect([back.pop, back.s.houses.length, back.s.step, back.season]).toEqual([w.pop, w.s.houses.length, w.s.step, w.season]);
  // The ground below a house stays taken: it can be tapped, and nothing else fits there.
  for (const h of back.s.houses) { expect(back.house(back.occ[back.at(h.x, h.y)])?.k).toBe(h.k); expect(back.blocked('haus', h.x, h.y)).toBeTruthy(); }
  play(back, 20); expect(back.s.won).toBe(true);
});

test('taking a building down gives back all it was made of', () => {
  const w = new World(freeScene({ ground: 'wiese', seed: 4, calm: true })), was = Object.fromEntries(GOOD_IDS.map((g) => [g, all(w, g)])), k = w.s.knopf;
  // Only on the drawing board: nobody has eaten or carried anything yet.
  const h = w.place('zweigler', ...spot(w, 'zweigler'))!; w.remove(h);
  for (const g of GOOD_IDS) expect(all(w, g), g).toBe(was[g]); expect(w.s.knopf).toBe(k);
  const wood = all(w, 'zweige'), f = w.place('zweigler', ...spot(w, 'zweigler'))!; f.off = true; for (let i = 0; i < 90 && !f.ok; i++) run(w, 1);
  expect(f.ok).toBe(true); expect(all(w, 'zweige')).toBe(wood - bau('zweigler').cost.zweige!); w.remove(f); expect(all(w, 'zweige')).toBe(wood);
});

test('nothing can be built on water, on top of something or without its shore', () => {
  const w = new World(scene('inseln')), boot = w.s.houses[0], shore = (Object.keys(BAU) as BauId[]).filter((k) => bau(k).shore);
  expect(w.blocked('haus', boot.x, boot.y)).toBeTruthy(); expect(w.place('haus', boot.x, boot.y)).toBeNull();
  let wet = 0; for (let y = 0; y < w.size; y++) for (let x = 0; x < w.size; x++) if (!w.blocked('steg', x, y)) { wet++; expect(w.blocked('haus', x, y)).toBeTruthy(); }
  expect(wet).toBeGreaterThan(50); expect(shore.length).toBeGreaterThan(0);
  for (const k of shore) { const [x, y] = spot(w, k), b = bau(k); let near = false; for (let j = -1; j <= b.h; j++) for (let i = -1; i <= b.w; i++) near ||= !w.blocked('steg', x + i, y + j); expect(near, k).toBe(true); }
});

test('a village that is never fed gets unhappy but the founders stay', () => {
  const w = new World(scene('stiefel')); run(w, 600);
  expect(w.glad).toBeLessThan(0.3); expect(w.pop).toBe(6);
});
