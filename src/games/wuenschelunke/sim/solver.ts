import { HALF, newHero, pricked, stepHero, Terrain, type Hero, type Pad, type Skills } from './hero';
import { Cell, T, type Room, type Spot } from './room';

/** A way is a list of [direction x, direction y, buttons, frames]; buttons: 1 jump, 2 tongue. */
export type Way = [number, number, number, number][];
export interface Goal extends Spot { r?: number; /** Leaves the room through this side. */ side?: Side }
export type Side = 'l' | 'r' | 'u' | 'd';
const DT = 1 / 60, HOLD = 6;

/** Tile distance to the goal, through everything that this set of skills could open. */
function field(r: Room, goal: Goal, s: Skills) {
  const d = new Float32Array(r.w * r.h).fill(1e9), rock = (c: Cell) => c === Cell.Solid || c === Cell.Left || c === Cell.Right || (c === Cell.Crack && !s.stone) || (c === Cell.Crystal && !s.quak), start = Math.min(r.h - 1, Math.max(0, Math.floor((goal.y - 1) / T))) * r.w + Math.min(r.w - 1, Math.max(0, Math.floor(goal.x / T)));
  let edge = [start]; d[start] = 0;
  while (edge.length) {
    const next: number[] = [];
    for (const i of edge) { const x = i % r.w, y = (i - x) / r.w; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + a, ny = y + b, j = ny * r.w + nx; if (nx < 0 || ny < 0 || nx >= r.w || ny >= r.h || rock(r.cells[j])) continue; const c = d[i] + 1 + (r.cells[j] === Cell.Spike ? 5 : 0); if (c < d[j]) { d[j] = c; next.push(j); } } }
    edge = next;
  }
  return (h: Hero) => d[Math.max(0, Math.min(r.h - 1, Math.floor((h.y - 4) / T))) * r.w + Math.max(0, Math.min(r.w - 1, Math.floor(h.x / T)))];
}

export function outside(h: Hero, r: Room): Side | null {
  if (h.x < 0) return 'l';
  if (h.x > r.w * T) return 'r';
  if (h.y - 9 < 0) return 'u';
  if (h.y - 9 > r.h * T) return 'd';
  return null;
}
const there = (h: Hero, g: Goal, r: Room) => {
  const o = outside(h, r);
  if (g.side) return o === g.side && (g.side === 'l' || g.side === 'r' ? Math.abs(h.y - g.y) < 40 : Math.abs(h.x - g.x) < 40);
  return !o && Math.abs(h.x - g.x) < (g.r ?? 12) && h.y > g.y - 22 && h.y - 18 < g.y;
};

interface Node { h: Hero; cells: Uint8Array; from: Node | null; pad: Way[number]; steps: number; score: number }

/** Best-first search with the real rules of movement. It does not know about foes. */
export function solve(r: Room, from: Hero, goal: Goal, s: Skills, limit = 20000, cells = r.cells, greed = 5): { way: Way; cells: Uint8Array; end: Hero } | null {
  const far = field(r, goal, s), heap: Node[] = [], seen = new Map<string, number>();
  if (far(from) > 1e8) return null;
  const push = (n: Node) => { let i = heap.push(n) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p].score <= n.score) break; heap[i] = heap[p]; i = p; } heap[i] = n; };
  const pop = () => { const top = heap[0], n = heap.pop()!; if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].score < heap[c].score) c++; if (heap[c].score >= n.score) break; heap[i] = heap[c]; i = c; } heap[i] = n; } return top; };
  const water = r.cells.includes(Cell.Water), pads: [number, number, number][] = [];
  for (const x of [1, -1, 0]) pads.push([x, 0, 0], [x, 0, 1]);
  if (s.hook && r.hooks.length) pads.push([1, 0, 2], [-1, 0, 2], [0, -1, 2]);
  if (s.quak && r.cells.includes(Cell.Crystal)) pads.push([0, 0, 2]);
  pads.push([0, 1, 1]);
  if (s.flat || water) pads.push([1, 1, 0], [-1, 1, 0]);
  if (water && s.stone) pads.push([0, 1, 0], [0, -1, 0], [1, -1, 0], [-1, -1, 0]);
  push({ h: { ...from }, cells, from: null, pad: [0, 0, 0, 0], steps: 0, score: far(from) });
  let turns = 0;
  while (heap.length && turns++ < limit) {
    const n = pop();
    for (const [x, y, b] of pads) {
      // Holding a button and pressing it anew are different things, a press lets go first.
      for (const fresh of b && (b === 1 ? n.h.jumpWas : n.h.tongueWas) ? [false, true] : [false]) {
        const h = { ...n.h }, t = new Terrain(r, n.cells, s.glow), frames = b === 2 && !x && !y ? 36 : !b && y > 0 && x ? HOLD * 2 : HOLD, pad: Pad = { x, y, jump: b === 1, tongue: b === 2 };
        if (fresh) { h.jumpWas = false; h.tongueWas = false; h.charge = 0; if (n.h.charge > 0.5) t.cells = n.cells; }
        let dead = false, won = false, i = 0;
        for (; i < frames; i++) {
          stepHero(h, pad, t, s, DT, () => {});
          if (pricked(h, t)) { dead = true; break; }
          if (there(h, goal, r)) { won = true; i++; break; }
          if (outside(h, r)) { dead = true; break; }
        }
        if (b === 2 && !x && !y && !won && !dead) { stepHero(h, { x: 0, y: 0, jump: false, tongue: false }, t, s, DT, () => {}); }
        if (dead) continue;
        const node: Node = { h, cells: t.cells, from: n, pad: [x, y, b + (fresh ? 4 : 0), i], steps: n.steps + i, score: 0 };
        if (won) { const way: Way = []; for (let q: Node | null = node; q?.from; q = q.from) way.unshift(q.pad); return { way: pack(way), cells: t.cells, end: h }; }
        const open = t.cells === cells ? 0 : t.cells.reduce((a, c) => a + (c === Cell.Crack || c === Cell.Crystal ? 1 : 0), 0);
        const key = `${Math.round(h.x / 7)},${Math.round(h.y / 7)},${Math.round(h.vx / 90)},${Math.round(h.vy / 110)},${+h.ground}${+h.jumpWas}${h.bubbles}${+h.flat}${+h.pound}${h.zip}${h.wall}${open}`, was = seen.get(key);
        if (was !== undefined && was <= node.steps + 12) continue;
        seen.set(key, node.steps);
        const f = far(h); if (f > 1e8) continue;
        node.score = f * greed + node.steps * 0.22 + (t.cells !== cells ? -10 : 0);
        push(node);
      }
    }
  }
  return null;
}
/** Joins equal steps. Numbers above 3 mean: let go of the button first. */
function pack(way: Way): Way { const out: Way = []; for (const w of way) { const l = out[out.length - 1]; if (l && w[2] < 4 && l[0] === w[0] && l[1] === w[1] && (l[2] & 3) === w[2] && !(w[2] === 2 && !w[0] && !w[1])) l[3] += w[3]; else out.push([...w]); } return out; }

/** Plays a stored way with the real rules. */
export function replay(r: Room, from: Hero, goal: Goal, s: Skills, way: Way, cells = r.cells): { cells: Uint8Array; end: Hero } | null {
  const h = { ...from }, t = new Terrain(r, cells, s.glow);
  for (const [x, y, b, n] of way) {
    if (b > 3) { h.jumpWas = false; h.tongueWas = false; h.charge = 0; }
    const pad: Pad = { x, y, jump: (b & 3) === 1, tongue: (b & 3) === 2 };
    for (let i = 0; i < n; i++) { stepHero(h, pad, t, s, DT, () => {}); if (pricked(h, t)) return null; if (there(h, goal, r)) return { cells: t.cells, end: h }; if (outside(h, r)) return null; }
    if (pad.tongue && !x && !y) stepHero(h, { x: 0, y: 0, jump: false, tongue: false }, t, s, DT, () => {});
  }
  return null;
}
export const stand = (x: number, y: number, face: 1 | -1 = 1): Hero => ({ ...newHero(x, y), face });
export { HALF };
