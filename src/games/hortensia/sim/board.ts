import { topOf, type Kind } from './data';

export interface Item { k: Kind; l: number; /** Caught in a cobweb: cannot be moved, but something equal can be laid on it. */ web?: boolean }
export interface Merge { at: number; /** Neighbours that were pulled in one after the other, with the level they made. */ steps: { from: number; l: number }[]; /** Rubble that was hit and what is left of it. `n` counts the links: 0 is the merge itself. */ hits: { i: number; left: number; n: number }[] }
/** Rubble of this strength never breaks, except in the mine. */
export const ROCK = 9;
/** Links a glow needs in the mine before it blasts rock. */
export const BLAST = 3;

/** The rules of laying together. The cave and the puzzle box both use them. */
export class Board {
  constructor(readonly w: number, readonly h: number, public cells: (Item | null)[], public rubble: number[], /** In the mine a glow also hits the corners, and a long one blasts rock. */ readonly mine = false) {}

  /** Up, right, down, left: always in this order, so a glow can be planned. */
  around(i: number) {
    const x = i % this.w, y = Math.floor(i / this.w), out: number[] = [];
    if (y > 0) out.push(i - this.w);
    if (x < this.w - 1) out.push(i + 1);
    if (y < this.h - 1) out.push(i + this.w);
    if (x > 0) out.push(i - 1);
    return out;
  }
  free(i: number) { return !this.cells[i] && !this.rubble[i]; }
  movable(i: number) { const c = this.cells[i]; return !!c && !c.web; }
  fits(a: Item | null, b: Item | null) { return !!a && !!b && a.k === b.k && a.l === b.l && a.l < topOf(a.k); }
  canMerge(from: number, to: number) { return from !== to && this.movable(from) && this.fits(this.cells[from], this.cells[to]); }

  /** Lays `from` on `to`. If an equal thing lies next to the result, it glows in as well, and so on. */
  merge(from: number, to: number): Merge {
    const a = this.cells[from]!;
    this.cells[from] = null;
    return this.raise(to, a.l + 1);
  }
  /** Lays something that is not on the board yet on an equal thing. */
  lay(item: Item, to: number): Merge { return this.raise(to, item.l + 1); }
  /** Lifts the thing on `at` to level `l` and lets the glow run. */
  raise(at: number, l: number): Merge {
    const k = this.cells[at]!.k, made: Merge = { at, steps: [], hits: [] };
    let item: Item = (this.cells[at] = { k, l });
    this.shake(at, made);
    for (;;) {
      const next = this.around(at).find((i) => this.fits(item, this.cells[i]));
      if (next === undefined) return made;
      this.cells[next] = null;
      item = this.cells[at] = { k, l: item.l + 1 };
      made.steps.push({ from: next, l: item.l });
      this.shake(at, made);
    }
  }
  private shake(at: number, made: Merge) {
    const n = made.steps.length;
    for (const i of this.mine && n ? this.near(at) : this.around(at)) {
      if (this.rubble[i] && this.rubble[i] < ROCK) made.hits.push({ i, left: --this.rubble[i], n });
      else if (this.mine && this.rubble[i] === ROCK && n + 1 >= BLAST) made.hits.push({ i, left: (this.rubble[i] = 0), n });
    }
  }
  /** All eight neighbours. */
  near(i: number) {
    const x = i % this.w, y = Math.floor(i / this.w), out: number[] = [];
    for (let v = Math.max(0, y - 1); v <= Math.min(this.h - 1, y + 1); v++) for (let u = Math.max(0, x - 1); u <= Math.min(this.w - 1, x + 1); u++) if (u !== x || v !== y) out.push(v * this.w + u);
    return out;
  }

  /** Free cell closest to `from`, or -1. */
  nearest(from: number) {
    const fx = from % this.w, fy = Math.floor(from / this.w);
    let best = -1, d = Infinity;
    for (let i = 0; i < this.cells.length; i++) {
      if (!this.free(i)) continue;
      const q = Math.hypot((i % this.w) - fx, Math.floor(i / this.w) - fy) + i * 1e-4;
      if (q < d) { d = q; best = i; }
    }
    return best;
  }
  /** Two equal things that could be laid together, for the hint. The longest glow wins. */
  pair(): [number, number] | null {
    let best: [number, number] | null = null, len = -1;
    for (let a = 0; a < this.cells.length; a++) for (let b = 0; b < this.cells.length; b++) {
      if (!this.canMerge(a, b)) continue;
      const n = this.copy().merge(a, b).steps.length;
      if (n > len) { len = n; best = [a, b]; }
    }
    return best;
  }
  copy() { return new Board(this.w, this.h, this.cells.map((c) => c && { ...c }), [...this.rubble], this.mine); }
}
