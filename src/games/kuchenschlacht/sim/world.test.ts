import { expect, test } from 'vitest';
import { openSave } from '@kit/save';
import { FRESH, Progress } from '../progress';
import { Board } from './board';
import { Bot } from './bot';
import { BOOK_ORDER, TOWER_ORDER, type TowerId } from './data';
import type { CookId } from './koch';
import { MAPS } from './maps';
import { PERK_ORDER } from './zutaten';
import { World, type SimEvent } from './world';

const start = (map = 'w1', kitchen: TowerId[] = [...TOWER_ORDER]) => new World({ map, mode: 'normal', recipes: {}, kitchen, seed: 4 });
const run = (w: World, time: number, each?: () => void) => { const seen: SimEvent[] = []; for (let t = 0; t < time && w.phase === 'play'; t += 1 / 60) { each?.(); w.step(1 / 60); seen.push(...w.events); w.events = []; } return seen; };

test('a thief that gets full on the way out brings the slice back, one that escapes keeps it', () => {
  const w = start(); w.callWave(); w.tasks = [];
  const g = w.spawn('ameise', 0, w.board.ways[0].length - 20);
  expect(run(w, 4).some((e) => e.t === 'steal')).toBe(true);
  expect([w.slices, g.carry, g.dir]).toEqual([9, 1, -1]);
  g.hunger = 1; w.cast('pfannkuchen', g.x, g.y);
  run(w, 3); expect(w.slices).toBe(10);

  const x = start(); x.callWave(); x.tasks = []; x.spawn('maus', 0, x.board.ways[0].length - 20);
  expect(run(x, 30).some((e) => e.t === 'lost')).toBe(true); expect(x.slices).toBe(9);
});

test('a game picked up from a snapshot goes on like the one that was never left', () => {
  const w = start('w5'), bot = new Bot(); run(w, 70, () => bot.act(w, 1 / 60));
  if (w.guests.length + w.tasks.length === 0) w.callWave();
  const copy = new World(w.setup, JSON.parse(JSON.stringify(w.snapshot())));
  expect(copy.towers).toEqual(JSON.parse(JSON.stringify(w.towers)));
  for (const x of [w, copy]) { x.shots = []; run(x, 25); }
  expect([copy.wave, copy.served, copy.slices]).toEqual([w.wave, w.served, w.slices]);
  expect(Math.abs(copy.coins - w.coins)).toBeLessThan(30);
});

test('each guest trick changes what works against it', () => {
  const hunger = (kind: Parameters<World['spawn']>[0], tower: TowerId) => { const w = start(); w.coins = 999; w.callWave(); w.tasks = []; const t = w.build(tower, 3, 4)!, way = w.board.ways[0]; let near = 0; while (Math.hypot(way.px(near) - t.x, way.py(near) - t.y) > 34) near++; const g = w.spawn(kind, 0, near); g.max = g.hunger = 900; const d = g.d; run(w, 3); return { fed: 900 - g.hunger, way: g.d - d }; };
  expect(hunger('schnecke', 'honig').way / 13).toBeGreaterThan(hunger('ameise', 'honig').way / 27);
  expect(hunger('krebs', 'toaster').fed).toBeLessThan(hunger('ameise', 'toaster').fed * 0.5);
  expect(hunger('krebs', 'pfeffer').fed).toBeGreaterThan(hunger('krebs', 'toaster').fed * 2);
  expect(hunger('wespe', 'honig').fed).toBe(0);
});

test('every map leaves room to build, and its extras are where they can be used', () => {
  for (const m of MAPS) {
    const b = new Board(m), free = b.spots.filter((s) => s === 'frei' || s === 'deckchen').length;
    expect(free, m.id).toBeGreaterThan(22);
    for (const [c, r] of m.doilies ?? []) expect(b.at(c, r), `${m.id} doily`).toBe('deckchen');
    for (const [c, r] of m.rocks ?? []) expect(b.at(c, r), `${m.id} rock`).toBe('stein');
    for (const a of b.air) expect(a.length, `${m.id} air`).toBeGreaterThan(150);
    // Something that reaches fliers has to stay in the hard order.
    expect(['toaster', 'pfeffer', 'eis', 'tee', 'nuss'].filter((t) => !m.without.includes(t as TowerId)).length, m.id).toBeGreaterThan(1);
  }
});

test('stars pay for recipes, open maps and hand out kitchen things exactly once', () => {
  const p = new Progress(openSave('t', FRESH, {}, null));
  const win = (map: string, slices: number, mode: 'normal' | 'hart' = 'normal') => { const w = new World({ map, mode, recipes: {}, kitchen: ['toaster'], seed: 1 }); w.phase = 'won'; w.slices = slices; return p.finish(w); };
  expect([p.open('w2'), p.kitchen.length]).toEqual([false, 1]);
  expect(win('w1', 5)).toMatchObject({ stars: 1, fresh: 1, gift: 'honig' });
  expect(win('w1', 10)).toMatchObject({ stars: 3, fresh: 2, gift: null });
  expect(win('w1', 3)).toMatchObject({ fresh: 0 });
  expect([p.earned, p.open('w2')]).toEqual([3, true]);
  expect([p.learn('toaster'), p.learn('toaster'), p.learn('toaster'), p.learn('muffin')]).toEqual([true, true, false, false]);
  expect(p.free).toBe(0); p.forget(); expect(p.free).toBe(3);
  for (const m of MAPS) { win(m.id, 10); win(m.id, 10, 'hart'); }
  for (const id of BOOK_ORDER) while (p.learn(id));
  expect(p.free).toBeGreaterThanOrEqual(0); expect(BOOK_ORDER.every((id) => p.cost(id) === null)).toBe(true);
});

test('a pudding on the road stops whoever walks, in both directions, until it is eaten', () => {
  const w = start('w1'); w.coins = 999; const way = w.board.ways[0]; let at: [number, number] | null = null;
  for (let r = 0; r < 12 && !at; r++) for (let c = 0; c < 9; c++) if (w.canStand(c, r, 'pudding')) { at = [c, r]; break; }
  expect([w.build('toaster', ...at!), w.canStand(3, 4, 'pudding')]).toEqual([null, false]);
  const t = w.build('pudding', ...at!)!; w.callWave(); w.tasks = [];
  let d = 0; while (Math.hypot(way.px(d) - t.x, way.py(d) - t.y) > 4) d++;
  const strong = (kind: Parameters<World['spawn']>[0], from: number) => { const g = w.spawn(kind, 0, from); g.max = g.hunger = 9000; return g; };
  const ant = strong('ameise', d - 24), thief = strong('ameise', d + 24), wasp = strong('wespe', 10); thief.carry = 1; thief.dir = -1;
  run(w, 2.5); expect(ant.d).toBeLessThan(d); expect(thief.d).toBeGreaterThan(d); expect(wasp.d).toBeGreaterThan(60); expect(ant.hunger).toBeLessThan(9000);
  const seen = run(w, 8); expect(seen.some((e) => e.t === 'gone')).toBe(true); expect(ant.d).toBeGreaterThan(d + 10);
  for (let r = 0; r < 12; r++) for (let c = 0; c < 9; c++) w.build('pudding', c, r);
  expect(w.puddings).toBe(3);
});

test('belts carry guests to the cake, and back while the lever is pulled', () => {
  const way = new Board(MAPS.find((m) => m.id === 'b1')!).ways[0], [a] = way.belt[0];
  const walked = (pull: boolean, from: number) => { const w = start('b1'); w.callWave(); w.tasks = []; const g = w.spawn('ameise', 0, from), d = g.d; if (pull) { expect(w.pullLever()).toBe(true); expect(w.pullLever()).toBe(false); } run(w, 1.5); return g.d - d; };
  expect(walked(false, a + 30)).toBeGreaterThan(walked(false, 5) + 15);
  expect(walked(true, a + 60)).toBeLessThan(-10);
});

test('what was just put up goes back for its full price, later it does not', () => {
  const w = start(); const money = w.coins; w.sell(w.build('toaster', 3, 4)!); expect(w.coins).toBe(money);
  w.callWave(); w.tasks = []; w.spawn('ameise', 0, 0).hunger = 1e6; const t = w.build('toaster', 3, 4)!; expect(w.fresh(t)).toBe(true);
  run(w, 7); expect(w.sellPrice(t)).toBeLessThan(t.spent);
});

test('saves and half-played maps from before the bakery still work', () => {
  // Exactly the fields the first version wrote.
  const old = { stars: Object.fromEntries(MAPS.slice(0, 11).map((m) => [m.id, 2])), hard: { w1: 1 }, endless: {}, recipes: { toaster: 2 }, met: ['ameise'], map: 's5', speed: 2, tour: 6, served: 900, rescued: 60 };
  const p = new Progress(openSave('t', FRESH, {}, { getItem: () => JSON.stringify({ v: 1, d: old }), setItem() {}, removeItem() {} } as unknown as Storage));
  expect(p.data.served).toBe(900); expect(p.unseen).toBe('pudding'); expect(p.earned).toBe(23); expect(p.award().map((m) => m.id)).toEqual(['satt1', 'dieb']); expect([p.cook, p.newCook, p.team.length]).toEqual(['minka', 'minka', 3]);
  const w = start('w5', ['toaster', 'honig']); w.build('toaster', 3, 4); w.callWave(); run(w, 9);
  const snap = JSON.parse(JSON.stringify(w.snapshot()));
  delete snap.state.lever; delete snap.state.backwards; for (const k of ['cook', 'perks', 'offer', 'owed', 'dealt', 'watched']) delete snap.state[k];
  for (const t of snap.state.towers) { delete t.sated; delete t.built; }
  for (const g of snap.state.guests) for (const k of ['glue', 'rush', 'eats', 'ghost', 'scare', 'numb', 'shoved']) delete g[k];
  const x = new World(snap.setup, snap); run(x, 20); run(w, 20);
  expect([x.wave, x.lever]).toEqual([w.wave, 0]); expect(Number.isFinite(x.coins)).toBe(true); expect(x.guests.every((g) => Number.isFinite(g.d))).toBe(true);
});

test('a dish of the day stamps once a day, and every third stamp is a star', () => {
  const p = new Progress(openSave('t', FRESH, {}, null)), eat = (day: string) => { const w = new World({ map: 'w1', mode: 'tag', recipes: {}, kitchen: ['toaster'], day, twists: ['klein'], seed: 1 }); w.phase = 'won'; return p.finish(w); };
  expect(new World({ map: 'w1', mode: 'tag', recipes: {}, kitchen: ['toaster'], twists: ['klein'] }).slices).toBe(4);
  expect([eat('2027-02-28').stamp, eat('2027-02-28').stamp, p.data.stamps]).toEqual([true, false, 1]);
  eat('2027-03-01'); expect([p.data.streak, p.earned, p.won('w1')]).toEqual([2, 0, false]);
  eat('2027-03-05'); expect([p.data.streak, p.earned]).toEqual([1, 1]);
});

const withCook = (cook: CookId, map = 'w1') => { const w = new World({ map, mode: 'normal', recipes: {}, kitchen: [...TOWER_ORDER], seed: 4, cook }); w.callWave(); w.tasks = []; return w; };
const hungry = (w: World, kind: Parameters<World['spawn']>[0], d: number) => { const g = w.spawn(kind, 0, d); g.max = g.hunger = 1e6; return g; };

test('a cook walks where it is sent, holds up only as many guests as it can, and naps when worn out', () => {
  const w = withCook('minka'), way = w.board.ways[0], c = w.cook!, at = Math.round(way.length / 2);
  expect(w.send(way.px(at) + 6, way.py(at))).toBe(true); run(w, 8);
  expect(Math.hypot(c.x - way.px(at), c.y - way.py(at))).toBeLessThan(8); expect(c.path).toEqual([]);
  const ants = [0, 1, 2, 3].map(() => hungry(w, 'ameise', at - 20)), wasp = hungry(w, 'wespe', 0);
  run(w, 4); expect(ants.filter((g) => g.d < at + 16).length).toBe(2); expect(wasp.d).toBeGreaterThan(100);
  const seen = run(w, 14); expect(seen.some((e) => e.t === 'cookNap')).toBe(true); expect(ants.every((g) => g.d > at + 16 || g.dir < 0)).toBe(true); expect(w.send(20, 20)).toBe(false);
  expect(run(w, 14).some((e) => e.t === 'cookBack')).toBe(true); expect(w.send(20, 20)).toBe(true);
});

test('each cook has a trick of its own', () => {
  const near = (cook: CookId) => { const w = withCook(cook), way = w.board.ways[0], c = w.cook!; let d = 0; while (Math.hypot(way.px(d) - c.x, way.py(d) - c.y) > 4) d++; return { w, c, d }; };
  { const { w, d } = near('minka'), g = hungry(w, 'maus', d - 10); expect(w.cookSkill()).toBe(true); expect(w.cookSkill()).toBe(false); expect(g.d).toBeLessThan(d - 30); }
  // A thief close to the cake is chased back to it and drops the slice there.
  { const { w, d } = near('bruno'), g = hungry(w, 'maus', d + 10); g.dir = -1; g.carry = 1; w.slices = 9; w.cookSkill(); run(w, 4); expect([w.slices, g.carry]).toEqual([10, 0]); }
  { const { w, c } = near('flora'); w.coins = 999; for (let i = 0; i < 117 && !w.towers.length; i++) { const col = i % 9, r = Math.floor(i / 9); if (Math.hypot(col * 24 + 12 - c.x, r * 24 + 12 - c.y) < 60) w.build('toaster', col, r); } w.cookSkill(); expect(w.towers[0].quick).toBeGreaterThan(5); }
});

test('endless orders offer three different ingredients that all do something, and a resumed game keeps them', () => {
  const w = new World({ map: 'w5', mode: 'endlos', recipes: {}, kitchen: ['toaster', 'honig'], seed: 3 }), took: string[] = [];
  for (let i = 0; i < 40; i++) { w.owed = Math.max(1, w.owed); if (!w.offer) (w as unknown as { deal(): void }).deal(); expect(new Set(w.offer).size).toBe(3); const id = w.offer![i % 3]; took.push(id); expect(w.take(id)).toBe(true); }
  // Nobody to wear the hat, no pudding to store.
  expect(took).not.toContain('muetze'); expect(took).not.toContain('vorrat'); expect(w.take('butter')).toBe(false);
  const copy = new World(w.setup, JSON.parse(JSON.stringify(w.snapshot()))); expect([copy.perks, copy.cakeSize, copy.dealt]).toEqual([w.perks, w.cakeSize, w.dealt]);
  const fed = (id?: (typeof PERK_ORDER)[number]) => { const x = start(); if (id) x.perks[id] = 1; x.coins = 999; x.callWave(); x.tasks = []; const t = x.build('toaster', 3, 4)!; return x.level(t).dmg / x.level(t).cd * x.level(t).range; };
  for (const id of ['butter', 'hefe', 'loeffel'] as const) expect(fed(id), id).toBeGreaterThan(fed());
});

test('nobody can be pushed back or frozen for ever', () => {
  const w = start('w1'); w.callWave(); w.tasks = []; const g = hungry(w, 'ameise', 60), far = w.board.ways[0].length - 20;
  for (let i = 0; i < 60 && g.d < far && !g.carry; i++) { (w as unknown as { shove(g: unknown, n: number): void }).shove(g, 36); g.frozen = 1.4; run(w, 2.6); }
  expect(g.d > far - 60 || g.dir < 0).toBe(true);
});
