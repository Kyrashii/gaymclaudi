import { PIECES, piece, type Placed } from '../data/moebel';
import { TILE, type GameMap } from './builder';

/** The meadow one furnishes: where things may stand, so that nobody is ever locked in. */
export const HOME = 'mumpelwiese';
const DOOR: [number, number] = [28, 12];
/** Stays free: the way in, Oma Masche, the spot where yarn appears, and the front of sign and letter box. */
const KEEP: [x: number, y: number, w: number, h: number][] = [[25, 10, 5, 4], [20, 13, 3, 3], [12, 13, 3, 3], [23, 11, 4, 1]];
/** These must be reached on foot. */
const REACH: [number, number][] = [[20, 14], [13, 14], [24, 11], [25, 10]];

export const tilesOf = ([id, x, y]: Placed): [number, number][] => { const { w, h } = PIECES[id]; return Array.from({ length: w * h }, (_, i) => [x + (i % w), y + Math.floor(i / w)]); };
/** Tiles nobody can walk on because of what was put there. */
export function solids(list: readonly Placed[], w: number) { const out = new Set<number>(); for (const p of list) if (PIECES[p[0]] && !piece(p[0]).open) for (const [x, y] of tilesOf(p)) out.add(y * w + x); return out; }
/** Free tiles around a piece, nearest to the viewer first. */
export function around(map: GameMap, solid: Set<number>, p: Placed) {
  const own = new Set(tilesOf(p).map(([x, y]) => y * map.w + x)), out: [number, number][] = [], open = piece(p[0]).open;
  for (const [x, y] of tilesOf(p)) { if (open) out.push([x, y]); else for (const [dx, dy] of [[0, 1], [-1, 0], [1, 0], [0, -1]]) { const a = x + dx, b = y + dy, i = b * map.w + a; if (a > 0 && b > 0 && a < map.w - 1 && b < map.h - 1 && !own.has(i) && !map.solid[i] && !solid.has(i)) out.push([a, b]); } }
  return out.sort((a, b) => b[1] - a[1]);
}
export function reached(map: GameMap, solid: Set<number>) {
  const start = DOOR[1] * map.w + DOOR[0], seen = new Set([start]), todo = [start];
  while (todo.length) { const p = todo.pop()!, x = p % map.w, y = (p / map.w) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b = y + dy, i = b * map.w + a; if (a < 0 || b < 0 || a >= map.w || b >= map.h || seen.has(i) || map.solid[i] || solid.has(i)) continue; seen.add(i); todo.push(i); } }
  return seen;
}
/** May this piece stand here, next to all the others? */
export function fits(map: GameMap, others: readonly Placed[], p: Placed): boolean {
  const taken = new Set(others.flatMap(tilesOf).map(([x, y]) => y * map.w + x)), mine = tilesOf(p);
  if (mine.some(([x, y]) => x < 1 || y < 1 || x >= map.w - 1 || y >= map.h - 1 || map.solid[y * map.w + x] || taken.has(y * map.w + x) || KEEP.some(([a, b, w, h]) => x >= a && y >= b && x < a + w && y < b + h))) return false;
  if (piece(p[0]).open) return others.every((o) => piece(o[0]).open || around(map, solids(others, map.w), o).length > 0);
  const all = [...others, p], solid = solids(all, map.w), seen = reached(map, solid);
  return REACH.every(([x, y]) => seen.has(y * map.w + x)) && all.every((o) => !piece(o[0]).seats || around(map, solid, o).some(([x, y]) => seen.has(y * map.w + x)));
}
/** The nearest place where it fits, seen from a tile. */
export function near(map: GameMap, others: readonly Placed[], id: Placed[0], x: number, y: number): [number, number] {
  let best: [number, number] = [x, y], d = 1e9;
  for (let j = 1; j < map.h - 1; j++) for (let i = 1; i < map.w - 1; i++) { const q = Math.hypot(i - x, j - y); if (q < d && fits(map, others, [id, i, j])) { d = q; best = [i, j]; } }
  return best;
}
export const middle = ([id, x, y]: Placed): [number, number] => [(x + PIECES[id].w / 2) * TILE, (y + PIECES[id].h) * TILE - 4];
