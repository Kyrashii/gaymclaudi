import { expect, test } from 'vitest';
import { FEST_TIME, feed, festBlocked, festCost, startFest, touch } from './besuch';
import demo from './demo.json';
import { FUNDE, PAGES, gifts, turnUp } from './funde';
import { SCENES } from './scenes';
import { World, type State } from './world';

const run = (w: World, s: number) => { for (let i = 0; i < s * 20; i++) w.step(1 / 20); };
/** A grown village saved before there were visitors and feasts. */
const village = () => new World(SCENES.find((s) => s.id === 'hummel')!, demo as unknown as State);
const here = (w: World) => w.s.guest?.phase === 'da';
const visit = (w: World, n: number) => { Object.assign(w.s, { guest: null, visits: n, guestT: 0 }); for (let i = 0; i < 90 && !here(w); i++) run(w, 1); return w.s.guest!; };
const food = (w: World) => (['beeren', 'fisch', 'brot'] as const).reduce((a, g) => a + w.stock(g), 0);

test('visitors find old villages too, and the cat lies down where no house is', () => {
  const w = village(); expect(w.s.guestT).toBeUndefined(); run(w, 200); expect(w.s.visits).toBe(1);
  const cat = visit(w, 0); expect(cat.k).toBe('kater'); for (let x = -3; x < 3; x++) for (const y of [0, 1, 2]) expect(w.occ[w.at(cat.x + x, cat.y - y)]).toBe(0);
  let n = 0; while (touch(w)) n++; expect(n).toBeGreaterThan(5); expect(w.s.stats.kater).toBe(1);
  run(w, 140); expect(w.s.guest).toBeFalsy();
});

test('the hedgehog eats exactly what it asked for, once', () => {
  const w = village(), g = visit(w, 2), { g: good, n } = g.want!; w.s.stock[good] = n - 1; expect(feed(w)).toBe(false); expect(w.stock(good)).toBe(n - 1);
  w.s.stock[good] = n + 3; expect(feed(w)).toBe(true); expect(w.stock(good)).toBe(3); w.s.stock[good] = 99; expect(feed(w)).toBe(false); expect(w.stock(good)).toBe(99);
});

test('a feast costs food, brings nearly everybody to the fire and needs a rest afterwards', () => {
  const w = village(); w.unlock(['feuer']); w.s.knopf = 999; let at: [number, number] = [0, 0], far = 99;
  for (let y = 1; y < w.size - 3; y++) for (let x = 1; x < w.size - 3; x++) if (!w.blocked('feuer', x, y)) { const d = Math.hypot(x - w.boot.x, y - w.boot.y); if (d < far) { far = d; at = [x, y]; } }
  const fire = w.place('feuer', ...at)!; expect(startFest(w, fire)).toBe(false); fire.ok = true; fire.works = null;
  for (const g of ['beeren', 'fisch', 'brot']) w.s.stock[g as 'brot'] = 0; expect(startFest(w, fire)).toBe(false);
  w.s.stock.beeren = 40; w.s.stock.brot = 40; const had = food(w); expect(startFest(w, fire)).toBe(true); expect(had - food(w)).toBe(festCost(w));
  run(w, FEST_TIME * 0.6); const near = w.s.folk.filter((f) => Math.hypot(f.x - fire.x - 1, f.y - fire.y - 1) < 9).length; expect(near / w.pop).toBeGreaterThan(0.7);
  run(w, FEST_TIME); expect(w.s.stats.fest).toBe(1); expect(w.s.cheer).toBeGreaterThan(0); w.s.stock.beeren = 99; expect(festBlocked(w, fire)).toBeTruthy(); run(w, 200); w.s.stock.beeren = 99; expect(festBlocked(w, fire)).toBeNull();
});

test('the collection can be completed, and only full pages give their present', () => {
  const found: string[] = []; let seed = 7, tries = 0; const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (; found.length < FUNDE.length && tries < 200; tries++) { const f = turnUp(found, roll); if (!found.includes(f.id)) found.push(f.id); }
  expect(found.length).toBe(FUNDE.length); expect(gifts(found)).toEqual(PAGES.map((p) => p.gift));
  expect(gifts(PAGES[1].list.map((q) => q.id))).toEqual([PAGES[1].gift]); expect(gifts(PAGES[1].list.slice(1).map((q) => q.id))).toEqual([]);
});
