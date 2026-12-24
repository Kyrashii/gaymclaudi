import { expect, test } from 'vitest';
import { play } from './bot';
import { BOOK_ORDER, RECIPE_COSTS, TOWERS, TOWER_ORDER, TWISTS, type Recipes, type TowerId } from './data';
import { dishOf } from './daily';
import { MAPS } from './maps';
import { World } from './world';

/** The kitchen a player has on a map: every gift up to there. */
const kitchen = (n: number) => MAPS.slice(0, n + 1).flatMap((m): TowerId[] => (m.gift ? [m.gift] : []));

/** What one star per map buys, the least a player can own. */
function recipes(stars: number, things: TowerId[]) {
  const out: Recipes = {};
  RECIPE_COSTS.forEach((cost, rank) => { for (const id of BOOK_ORDER) if (stars >= cost && (out[id] ?? 0) === rank && (id === 'kueche' || (id !== 'koch' && things.includes(id)))) { out[id] = rank + 1; stars -= cost; } });
  return out;
}

// Whoever scrapes through with a single star each time must still be able to finish the campaign.
test.each(MAPS.map((m, i) => [m.name, i] as const))('%s can be won by a decent player with one star per map', (_, i) => {
  const won = [1, 2, 3, 4, 5].some((seed) => play(new World({ map: MAPS[i].id, mode: 'normal', recipes: recipes(i, kitchen(i)), kitchen: kitchen(i), seed }), { mix: { toaster: 1, honig: 0.6, muffin: 1, pfeffer: 0.8, eis: 0.7, tee: 0.9, nuss: 0.7, dose: 0.4, popcorn: 0.8, pudding: 0.4 }, first: 3, more: 0.7, path: 0.5, seed }).phase === 'won');
  expect(won).toBe(true);
}, 60000);

test.each(['w3', 'w5', 's3', 'p5'])('three things that are never upgraded lose %s', (map) => {
  const w = new World({ map, mode: 'normal', recipes: {}, kitchen: ['toaster'], seed: 1 });
  w.callWave();
  const spots = [[2, 4], [3, 4], [5, 7], [3, 3], [6, 4]].filter(([c, r]) => w.canStand(c, r)).slice(0, 3);
  for (const [c, r] of spots) w.build('toaster', c, r);
  for (let t = 0; t < 1200 && w.phase === 'play'; t += 1 / 30) { w.step(1 / 30); w.events.length = 0; }
  expect(w.phase).toBe('over');
});

test('endless mode gets past ten waves and still ends', () => {
  const w = play(new World({ map: 'w5', mode: 'endlos', recipes: {}, kitchen: ['toaster', 'honig', 'muffin', 'pfeffer', 'eis', 'dose', 'tee', 'nuss'], seed: 2 }), undefined, 4000);
  expect(w.phase).toBe('over'); expect(w.wave).toBeGreaterThan(10);
}, 60000);

test('every day of a year has a dish that can be cooked, and it is the same one all day', () => {
  const all = MAPS.map((m) => m.id), seen = new Set<string>();
  for (let i = 0; i < 365; i++) {
    const day = new Date(2027, 0, 1 + i).toISOString().slice(0, 10), d = dishOf(day, all, TOWER_ORDER);
    expect(dishOf(day, all, TOWER_ORDER)).toEqual(d);
    expect(d.kitchen.length, day).toBeGreaterThan(3);
    // Fliers need two things that reach them, armour one that ignores it.
    expect(d.kitchen.filter((t) => TOWERS[t].air && t !== 'honig').length, day).toBeGreaterThan(1);
    expect(d.kitchen.some((t) => TOWERS[t].pure || t === 'muffin' || t === 'nuss'), day).toBe(true);
    d.twists.forEach((t) => { expect(TWISTS[t]).toBeDefined(); seen.add(t); });
  }
  expect(seen.size).toBe(Object.keys(TWISTS).length);
});
