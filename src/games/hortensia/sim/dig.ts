import { Rng } from '@kit/math';
import { BLAST, Board, ROCK, type Item, type Merge } from './board';
import { CHAINS, TREASURES, isChain, topOf, treasure, type Chain } from './data';

/** Cells along one side of a dig. */
export const DIG = 7;
/** What lies under rubble: light, coins or a thing. */
export type Under = 'licht' | 'taler' | Item;
export interface Goal { id: string; x: number; y: number; w: number; h: number; up?: boolean }
/** One dig, ready to be written. The finds in the cart follow from `depth` and `drawn`. */
export interface DigState {
  depth: number; kinds: Chain[];
  cells: (Item | null)[]; rubble: number[]; under: (Under | null)[]; goals: Goal[];
  /** Finds that were taken out of the cart, and how many are left. */
  drawn: number; left: number; spot: number; loot: number; /** Times light was bought. */ oil: number; /** Glows that were long enough to blast rock. */ blasts: number;
}
export type DigEvent = { t: 'land'; at: number; item: Item } | { t: 'licht'; at: number; n: number } | { t: 'taler'; at: number; n: number } | { t: 'goal'; goal: Goal };
/** Light that lies in the ground, and the amount that can be bought. */
export const FLASK = 2, OIL = 4;

const seedOf = (depth: number, salt: number) => (Math.imul(depth + 1, 2654435761) ^ Math.imul(salt + 1, 1597334677)) >>> 0;
export const kindsAt = (depth: number) => (depth < 4 ? 2 : depth < 13 ? 3 : 4);
/** The `n`th find in the cart. Everybody gets the same ones, so a second try can be planned. */
export function findAt(depth: number, kinds: Chain[], n: number): Item {
  const r = new Rng(seedOf(depth, 1000 + n)); r.next();
  if (depth > 3 && n % 11 === 7) return { k: 'funke', l: 1 };
  const x = r.next();
  return { k: kinds[r.int(0, kinds.length - 1)], l: x < 0.68 ? 1 : x < 0.94 ? 2 : 3 };
}

export class Dig {
  readonly board: Board;
  events: DigEvent[] = [];
  constructor(readonly s: DigState) { this.board = new Board(DIG, DIG, s.cells, s.rubble, true); }
  take() { const e = this.events; this.events = []; return e; }
  next(n = 0) { return findAt(this.s.depth, this.s.kinds, this.s.drawn + n); }
  cellsOf(g: Goal) { const out: number[] = []; for (let y = g.y; y < g.y + g.h; y++) for (let x = g.x; x < g.x + g.w; x++) out.push(y * DIG + x); return out; }
  get solved() { return this.s.goals.every((g) => g.up); }
  /** Nothing can be laid together any more and the cart is empty. */
  get over() { return !this.solved && this.s.left <= 0 && !this.board.pair() && !(this.board.cells.some((c) => c?.k === 'funke') && this.board.cells.some((c) => c && isChain(c.k) && c.l < topOf(c.k))); }

  /** Takes the next find out of the cart: onto a free cell or straight onto something it fits with. */
  put(at?: number): { at: number; merge?: Merge } | null {
    const { s, board: b } = this;
    if (s.left <= 0 || this.solved) return null;
    const item = this.next(), to = at ?? b.nearest(s.spot), there = to >= 0 ? b.cells[to] : null;
    if (to < 0 || b.rubble[to]) return null;
    let merge: Merge | undefined;
    if (!there) b.cells[to] = item;
    else if (b.fits(item, there)) merge = b.lay(item, to);
    else if (item.k === 'funke' && there.l < topOf(there.k)) merge = b.raise(to, there.l + 1);
    else return null;
    s.drawn++; s.left--; s.spot = to;
    if (merge) this.after(merge);
    return { at: to, merge };
  }
  move(from: number, to: number): { did: 'move' | 'swap' | 'merge' | 'funke'; merge?: Merge } | null {
    const b = this.board, a = b.cells[from], t = b.cells[to];
    if (from === to || !b.movable(from) || b.rubble[to] || this.solved) return null;
    this.s.spot = to;
    if (!t) { b.cells[to] = a; b.cells[from] = null; return { did: 'move' }; }
    if (b.canMerge(from, to)) return { did: 'merge', merge: this.after(b.merge(from, to)) };
    if (a!.k === 'funke' && t.l < topOf(t.k)) { b.cells[from] = null; return { did: 'funke', merge: this.after(b.raise(to, t.l + 1)) }; }
    if (t.web) return null;
    b.cells[to] = a; b.cells[from] = t;
    return { did: 'swap' };
  }
  /** Hortensia takes a thing away that is only in the way. */
  drop(i: number) { const c = this.board.cells[i]; if (!c || c.web) return false; this.board.cells[i] = null; return true; }
  private after(m: Merge) {
    const { s } = this;
    if (m.steps.length >= BLAST - 1) s.blasts++;
    for (const h of m.hits) {
      if (h.left) continue;
      const u = s.under[h.i]; s.under[h.i] = null;
      if (!u) continue;
      if (u === 'licht') { s.left += FLASK; this.events.push({ t: 'licht', at: h.i, n: FLASK }); }
      else if (u === 'taler') { const n = 4 + s.depth * 2; s.loot += n; this.events.push({ t: 'taler', at: h.i, n }); }
      else { this.board.cells[h.i] = u; this.events.push({ t: 'land', at: h.i, item: u }); }
    }
    for (const g of s.goals) if (!g.up && this.cellsOf(g).every((i) => !this.board.rubble[i])) { g.up = true; this.events.push({ t: 'goal', goal: g }); }
    return m;
  }
}

/** Draws a dig from its number. `salt` gives another one for the same depth. */
function draft(depth: number, salt: number): DigState {
  const r = new Rng(seedOf(depth, salt)), n = DIG * DIG, kinds = CHAINS.slice(0, kindsAt(depth)); r.next();
  const s: DigState = { depth, kinds, cells: Array(n).fill(null), rubble: Array(n).fill(1), under: Array(n).fill(null), goals: [], drawn: 0, left: 99, spot: 24, loot: 0, oil: 0, blasts: 0 };
  const xy = (i: number) => [i % DIG, Math.floor(i / DIG)], b = new Board(DIG, DIG, s.cells, s.rubble);
  // The way in: a small hollow that grows cell by cell.
  const start = depth === 1 ? 24 : r.pick([15, 17, 19, 24, 24, 29, 31, 33]), open = new Set([start]), size = Math.max(10, 14 - Math.floor(depth / 5));
  while (open.size < size) { const edge = [...open].flatMap((i) => b.around(i)).filter((i) => !open.has(i)); open.add(r.pick(edge)); }
  for (const i of open) s.rubble[i] = 0;
  s.spot = start;
  // Treasures lie away from the hollow and from each other.
  const taken = new Set(open), far = (i: number) => Math.min(...[...open].map((o) => Math.abs(xy(o)[0] - xy(i)[0]) + Math.abs(xy(o)[1] - xy(i)[1])));
  const ids = [treasure(depth), ...(depth >= 4 ? [r.pick(['klumpen', 'knochen'])] : []), ...(depth >= 10 ? ['klumpen'] : []), ...(depth >= 17 ? [r.pick(['geode', 'ammonit'])] : [])];
  for (const id of ids) {
    const [w, h] = TREASURES[id].size, spots: number[] = [];
    for (let y = 0; y + h <= DIG; y++) for (let x = 0; x + w <= DIG; x++) { let ok = true; for (let v = y; v < y + h; v++) for (let u = x; u < x + w; u++) if (taken.has(v * DIG + u)) ok = false; if (ok) spots.push(y * DIG + x); }
    if (!spots.length) continue;
    const at = r.weighted(spots, (i) => far(i) ** (depth === 1 ? 0.01 : 1.5)), [x, y] = xy(at);
    s.goals.push({ id, x, y, w, h });
    for (let v = y; v < y + h; v++) for (let u = x; u < x + w; u++) taken.add(v * DIG + u);
  }
  // The further in, the harder.
  const hard = Math.min(0.62, 0.1 + depth * 0.035), harder = depth < 6 ? 0 : Math.min(0.4, 0.06 + depth * 0.012);
  s.rubble.forEach((v, i) => { if (v) s.rubble[i] = r.chance(hard) && far(i) > (depth < 3 ? 1 : 0) ? (r.chance(harder) ? 3 : 2) : 1; });
  const plain = () => r.shuffle(s.rubble.map((_, i) => i).filter((i) => s.rubble[i] && !taken.has(i)));
  plain().slice(0, depth < 3 ? 0 : Math.min(9, 2 + Math.floor(depth / 2.5))).forEach((i) => { s.rubble[i] = ROCK; });
  const spots = plain().filter((i) => s.rubble[i] !== ROCK), things: Under[] = ['licht', ...(depth > 7 ? ['licht' as const] : []), 'taler', 'taler', ...kinds.flatMap((k): Item[] => [{ k, l: 2, web: true }, { k, l: 3, web: true }]), { k: kinds[0], l: 1 }, { k: kinds[1], l: 2 }];
  things.forEach((t, j) => { if (spots[j] !== undefined) s.under[spots[j]] = t; });
  // A few things lie about already. The first dig starts with a pair.
  const hollow = r.shuffle([...open].filter((i) => i !== start));
  (depth === 1 ? [[0, 1], [0, 1], [0, 2]] : [[0, 1], [1, 1], [r.int(0, kinds.length - 1), 2]]).forEach(([k, l], j) => { s.cells[hollow[j]] = { k: kinds[k], l }; });
  return s;
}

/**
 * Digs like somebody who looks one merge ahead. Tells how many finds it took, or null when it got stuck.
 * `careless` lays things together wherever they happen to lie.
 */
export function digger(s: DigState, most = 90, careless = false): number | null {
  const d = new Dig(s), b = d.board; let used = 0;
  for (let turn = 0; turn < 400; turn++) {
    if (d.solved) return used;
    const goal = s.goals.filter((g) => !g.up).flatMap((g) => d.cellsOf(g).filter((i) => b.rubble[i])), far = b.cells.map((_, i) => Math.min(...goal.map((g) => Math.abs((g % DIG) - (i % DIG)) + Math.abs(Math.floor(g / DIG) - Math.floor(i / DIG)))));
    const worth = (m: Merge) => m.hits.reduce((t, h) => t + (far[h.i] ? 2 / (1 + far[h.i]) ** 1.6 : 4), 0) * (1 + m.steps.length * 0.05);
    let best: { v: number; run(): void } | null = null;
    const free = b.cells.map((_, i) => i).filter((i) => b.free(i));
    for (let from = 0; from < b.cells.length; from++) {
      if (!b.movable(from)) continue;
      const it = b.cells[from]!;
      for (let to = 0; to < b.cells.length; to++) {
        const other = b.cells[to];
        if (from === to || !other || !(it.k === 'funke' ? other.k !== 'funke' && other.l < topOf(other.k) : b.canMerge(from, to))) continue;
        // Laid together where it lies, or carried to a better place first.
        for (const at of other.web || careless ? [to] : [to, ...free, from]) {
          const moves: [number, number][] = [], c = b.copy();
          const go = (x: number, y: number) => { moves.push([x, y]); c.cells[y] = c.cells[x]; c.cells[x] = null; };
          let src = from;
          if (at === from) { const spare = free[0]; if (spare === undefined) continue; go(from, spare); go(to, from); src = spare; } else if (at !== to) go(to, at);
          // What comes next in the chain is laid beside it.
          for (let l = it.k === 'funke' ? other.l + 1 : it.l + 1; !careless; l++) {
            const near = c.around(at);
            if (near.some((i) => { const q = c.cells[i]; return q?.k === other.k && q.l === l; })) continue;
            const x = c.cells.findIndex((q, i) => !!q && !q.web && q.k === other.k && q.l === l && i !== src && i !== at), y = near.find((i) => c.free(i));
            if (x < 0 || y === undefined) break;
            go(x, y);
          }
          const v = worth(it.k === 'funke' ? c.raise(at, other.l + 1) : c.merge(src, at));
          if (!best || v > best.v) best = { v, run: () => { for (const [x, y] of moves) d.move(x, y); d.move(src, at); } };
        }
      }
    }
    const room = free.length;
    if (best && (best.v > 1.2 || room < 3)) best.run();
    else if (used < most && room > 0) { d.put(); used++; }
    else if (best) best.run();
    else { const worst = b.cells.map((c, i) => ({ c, i })).filter((x) => x.c && !x.c.web).sort((x, y) => x.c!.l - y.c!.l)[0]; if (!worst || used >= most) return null; d.drop(worst.i); }
    d.take();
  }
  return null;
}

/** Finds more than the digger needed. It gets tighter further down. */
export const spare = (depth: number) => Math.max(3, 9 - Math.floor(depth / 4));
const known = new Map<number, DigState>();
/** A new dig that can surely be done: the digger did it with the same finds. */
export function dig(depth: number, kinds: Chain[]): DigState {
  let plan = known.get(depth);
  for (let salt = 0; !plan; salt++) {
    const s = draft(depth, salt), used = digger(structuredClone(s));
    if (used !== null && used <= Math.min(36, 22 + depth) && used >= Math.min(20, 5 + depth)) { s.left = used + spare(depth); known.set(depth, (plan = s)); }
    else if (salt > 40 && used !== null) { s.left = used + spare(depth); known.set(depth, (plan = s)); }
  }
  // The rules only know kinds by number. The player sees things from chests that are open.
  const s = structuredClone(plan), r = new Rng(seedOf(depth, 77)), own = r.shuffle([...new Set([...kinds, ...CHAINS])].slice(0, Math.max(kinds.length, plan.kinds.length))).slice(0, plan.kinds.length), to = (c: Item) => ({ ...c, k: isChain(c.k) ? own[plan!.kinds.indexOf(c.k)] : c.k });
  s.cells = s.cells.map((c) => c && to(c)); s.under = s.under.map((u) => (u && typeof u === 'object' ? to(u) : u)); s.kinds = own;
  return s;
}
