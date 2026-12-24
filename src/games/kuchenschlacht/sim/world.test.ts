import { expect, test } from 'vitest';
import { openSave } from '@kit/save';
import { FRESH, Progress } from '../progress';
import { Board } from './board';
import { Bot } from './bot';
import { BOOK_ORDER, TOWER_ORDER, type TowerId } from './data';
import { MAPS } from './maps';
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
