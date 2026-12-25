import { expect, test } from 'vitest';
import { world } from '../data/rooms';
import { locks } from '../ui/map';
import { Cell, CH, CW } from './room';
import { folkOf, fresh, type State } from './state';

test('whoever was helped lives in the village and nowhere else', () => {
  const s = { ...fresh(), talk: { ringel: 2, fledi: 1 } }, homes = [...world(false).rooms.values()].flatMap((r) => folkOf(r, s).map((f) => `${f.who}@${r.id}`));
  expect(homes.filter((h) => /ringel|fledi/.test(h)).sort()).toEqual(['fledi@k2', 'ringel@g3']);
});
test('nobody in the village stands in a wall, a hole or somebody else', () => {
  for (const mirror of [false, true]) {
    const r = world(mirror).rooms.get('g3')!, all = folkOf(r, { ...fresh(mirror), talk: { ringel: 2, fledi: 2, quacki: 2, schraub: 2, luzi: 2 } }), at = (x: number, y: number) => r.cells[y * r.w + Math.floor(x / 16)];
    expect(all).toHaveLength(9);
    for (const f of all) { expect(at(f.x, f.y / 16 - 1), f.who).toBe(Cell.Air); expect([Cell.Solid, Cell.Plank], f.who).toContain(at(f.x, f.y / 16)); }
    const x = [...all, ...r.lilies, ...r.buckets].map((f) => f.x).sort((a, b) => a - b); expect(Math.min(...x.slice(1).map((v, i) => v - x[i]))).toBeGreaterThanOrEqual(40);
  }
});
test('a crystal is grey on the map, then bright, then gone', () => {
  const r = [...world(false).rooms.values()].find((q) => q.cells.includes(Cell.Crystal))!, tiles = [...r.cells.keys()].filter((i) => r.cells[i] === Cell.Crystal), i = tiles[0], seen = [(r.cy + Math.floor(Math.floor(i / r.w) / CH)) * 26 + r.cx + Math.floor((i % r.w) / CW)];
  const signs = (more: Partial<State>) => locks({ ...fresh(), seen, ...more }).filter((l) => l.skill === 'quak').map((l) => l.can);
  expect(signs({ seen: [] })).toEqual([]); expect(signs({})).toEqual([false]); expect(signs({ skills: ['quak'] })).toEqual([true]); expect(signs({ skills: ['quak'], broken: { [r.id]: tiles } })).toEqual([]);
});
