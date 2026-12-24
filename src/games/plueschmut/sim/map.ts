import type { Rng } from '@kit/math';

export type NodeKind = 'fight' | 'elite' | 'event' | 'shop' | 'rest' | 'chest' | 'boss';
export interface MapNode { kind: NodeKind; row: number; col: number; to: number[] }
export const COLS = 5, ROWS = 12;
const LONELY: NodeKind[] = ['elite', 'shop', 'rest'];

/** Paths that wander upwards and never cross, like seams on a quilt. Index 0.. are the starts, the last node is the boss. */
export function makeMap(rng: Rng): MapNode[] {
  for (;;) {
    const map = attempt(rng), n = (k: NodeKind) => map.filter((x) => x.kind === k).length;
    if (n('shop') >= 1 && n('elite') >= 2 && n('event') >= 3 && n('rest') >= 3 && map.filter((x) => x.row === 0).length >= 2) return map;
  }
}
function attempt(rng: Rng): MapNode[] {
  const grid = new Map<string, MapNode & { next: Set<number> }>(), key = (r: number, c: number) => `${r},${c}`;
  const at = (row: number, col: number) => { let n = grid.get(key(row, col)); if (!n) grid.set(key(row, col), (n = { kind: 'fight', row, col, to: [], next: new Set() })); return n; };
  let before = -1;
  for (let p = 0; p < 5; p++) {
    let col = rng.int(0, COLS - 1);
    if (p === 1) while (col === before) col = rng.int(0, COLS - 1);
    before = col;
    at(0, col);
    for (let row = 0; row < ROWS - 1; row++) {
      const free = [-1, 0, 1].filter((d) => col + d >= 0 && col + d < COLS && !(d && grid.get(key(row, col + d))?.next.has(col)));
      const to = col + rng.pick(free);
      at(row, col).next.add(to); at(row + 1, to); col = to;
    }
  }
  const list = [...grid.values()].sort((a, b) => a.row - b.row || a.col - b.col), index = new Map(list.map((n, i) => [key(n.row, n.col), i]));
  for (const n of list) n.to = [...n.next].sort().map((c) => index.get(key(n.row + 1, c))!);
  for (const n of list) {
    if (n.row === 0) continue;
    if (n.row === 5) { n.kind = 'chest'; continue; }
    if (n.row === ROWS - 1) { n.kind = 'rest'; continue; }
    const me = index.get(key(n.row, n.col))!, parents = list.filter((p) => p.to.includes(me)), taken = new Set(parents.filter((p) => LONELY.includes(p.kind)).map((p) => p.kind));
    const sisters = new Set(parents.flatMap((p) => p.to.filter((i) => i < me).map((i) => list[i].kind)));
    const odds: [NodeKind, number][] = [['fight', 44], ['event', 25], ['elite', n.row >= 4 ? 15 : 0], ['shop', n.row >= 2 ? 9 : 0], ['rest', n.row >= 4 && n.row < ROWS - 2 ? 12 : 0]];
    n.kind = rng.weighted(odds, ([k, w]) => (taken.has(k) ? 0 : sisters.has(k) ? w * 0.25 : w))[0];
  }
  const boss = list.length;
  for (const n of list) if (n.row === ROWS - 1) n.to = [boss];
  return [...list.map(({ kind, row, col, to }) => ({ kind, row, col, to })), { kind: 'boss', row: ROWS, col: 2, to: [] }];
}
