import { Board, ROCK, type Item, type Merge } from './board';
import { CHAINS, type Chain } from './data';

/** Rows of cells: `.` empty, `#` rock, otherwise a letter for the chain and the level. A capital letter hangs in a cobweb. */
export interface PuzzleDef { rows: string[]; /** Fewest moves, proven by the solver. */ par: number }
const LETTERS = 'abcdefghij';

export function parse(rows: string[]): Board {
  const grid = rows.map((r) => r.split(' ')), cells: (Item | null)[] = [], rubble: number[] = [];
  for (const c of grid.flat()) {
    rubble.push(c === '#' ? ROCK : 0);
    const i = LETTERS.indexOf(c[0].toLowerCase());
    cells.push(i < 0 ? null : { k: CHAINS[i], l: Number(c[1]), ...(c[0] < 'a' ? { web: true } : {}) });
  }
  return new Board(grid[0].length, grid.length, cells, rubble);
}
/** Solved when every kind is one single thing. */
export const isSolved = (b: Board) => { const n = new Map<string, number>(); for (const c of b.cells) if (c) n.set(c.k, (n.get(c.k) ?? 0) + 1); return [...n.values()].every((x) => x === 1); };

export class Puzzle {
  board: Board;
  moves = 0;
  private past: { cells: (Item | null)[] }[] = [];
  constructor(readonly def: PuzzleDef) { this.board = parse(def.rows); }
  get solved() { return isSolved(this.board); }
  get stars() { return this.moves <= this.def.par ? 3 : this.moves <= this.def.par + 1 ? 2 : 1; }
  /** True when no pair is left or can ever be made, so only undo or a new start helps. */
  get stuck() { if (this.solved) return false; const by = new Map<string, number>(); for (const c of this.board.cells) if (c) by.set(c.k + c.l, (by.get(c.k + c.l) ?? 0) + 1); return ![...by.values()].some((n) => n > 1); }
  move(from: number, to: number): { merge?: Merge } | null {
    const b = this.board;
    if (from === to || !b.movable(from) || b.rubble[to]) return null;
    const before = b.cells.map((c) => c && { ...c });
    let merge: Merge | undefined;
    if (b.canMerge(from, to)) merge = b.merge(from, to);
    else if (!b.cells[to]) { b.cells[to] = b.cells[from]; b.cells[from] = null; }
    else return null;
    this.past.push({ cells: before }); this.moves++;
    return { merge };
  }
  get canUndo() { return this.past.length > 0; }
  undo() { const p = this.past.pop(); if (!p) return false; this.board.cells.splice(0, p.cells.length, ...p.cells); this.moves--; return true; }
  reset() { this.board = parse(this.def.rows); this.moves = 0; this.past = []; }
}

/** Shortest way to the end from any position, or null when there is none (or it is too far for `cap`). */
export function solve(board: Board, cap = 400000): [number, number][] | null {
  const n = board.cells.length, near = board.cells.map((_, i) => board.around(i)), kinds = [...new Set(board.cells.flatMap((c) => (c ? [c.k] : [])))] as Chain[];
  // One number per cell: kind * 16 + level, 128 for a cobweb, 255 for rock.
  const start = Uint8Array.from(board.cells, (c, i) => (board.rubble[i] ? 255 : c ? kinds.indexOf(c.k as Chain) * 16 + c.l + (c.web ? 128 : 0) : 0));
  const key = (s: Uint8Array) => String.fromCharCode(...s), done = (s: Uint8Array) => { let left = 0; for (const c of s) if (c && c !== 255) left++; return left === kinds.length; };
  if (done(start)) return [];
  const seen = new Set([key(start)]), list: { s: Uint8Array; up: number; a: number; b: number }[] = [{ s: start, up: -1, a: 0, b: 0 }];
  for (let q = 0; q < list.length && list.length < cap; q++) {
    const { s } = list[q];
    for (let a = 0; a < n; a++) {
      if (!s[a] || s[a] & 128) continue;
      for (let b = 0; b < n; b++) {
        if (a === b || (s[b] && ((s[b] & 127) !== s[a] || s[b] === 255 || (s[a] & 15) === 8))) continue;
        const t = s.slice();
        t[a] = 0;
        if (!s[b]) t[b] = s[a];
        else {
          let v = s[a] + 1;
          for (;;) { t[b] = v; if ((v & 15) === 8) break; const i = near[b].find((j) => t[j] !== 255 && (t[j] & 127) === v); if (i === undefined) break; t[i] = 0; v++; }
        }
        const k = key(t);
        if (seen.has(k)) continue;
        seen.add(k); list.push({ s: t, up: q, a, b });
        if (s[b] && done(t)) { const out: [number, number][] = []; for (let i = list.length - 1; i > 0; i = list[i].up) out.unshift([list[i].a, list[i].b]); return out; }
      }
    }
  }
  return null;
}

export const PACKS = [
  { id: 'funken', name: 'Erste Funken', text: 'Leg alles zu einer einzigen Fundsache zusammen.' },
  { id: 'fels', name: 'Felsenfest', text: 'Felsen stehen im Weg und bleiben da.' },
  { id: 'netz', name: 'Eingesponnen', text: 'Was im Spinnennetz hängt, bewegt sich nicht. Drauflegen geht.' },
  { id: 'zwei', name: 'Doppelglut', text: 'Zwei Sorten. Von jeder bleibt eine übrig.' },
  { id: 'meister', name: 'Drachenprüfung', text: 'Alles auf einmal. Tief Luft holen.' },
] as const;
