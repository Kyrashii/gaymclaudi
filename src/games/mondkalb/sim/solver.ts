import { land, look, move, next, path, shine, T, won, type Dir, type Field, type Level, type Move, type State } from './rules';

/** One thing worth remembering: walk to `at`, then do `move`. */
export interface Step { at: number; move: Move | null }
export interface Solution { steps: Step[]; turns: number; pushes: number; seen: number }

const TURNS = [1, -1, 0] as const, DIRS = [0, 1, 2, 3] as Dir[];

/** Everything the calf can reach on foot. */
function patch(l: Level, f: Field, from: number, mark: Uint8Array, id: number) {
  const cells = [from]; mark[from] = id;
  for (const c of cells) for (const d of DIRS) { const n = land(l, f, c, d); if (n >= 0 && mark[n] !== id) { mark[n] = id; cells.push(n); } }
  return cells;
}

/** Two spots are the same if the calf can walk between them, so the lowest cell stands for all. Moon holes can be one-way, there the whole patch counts. */
const spot = (l: Level, cells: number[]) => (l.terrain.includes(T.Hole) ? String.fromCharCode(...[...cells].sort((a, b) => a - b), 999) : String.fromCharCode(Math.min(...cells)));
const key = (s: State, at: string) => at + String.fromCharCode( s.sun * 4 + (s.low ? 2 : 0) + (s.star ? 1 : 0), ...[...s.crates].sort((a, b) => a - b), 999, ...s.beans, ...[...s.cats].sort((a, b) => a - b), 999, ...[...s.clouds].sort((a, b) => a - b), 999, ...s.filled.map((c) => c >> 2).sort((a, b) => a - b));

interface Node { s: State; cells: number[]; f: Field; from: Node | null; step: Step | null; cost: number }

/**
 * Searches patch by patch instead of step by step, which keeps the space small enough for a phone.
 * `cheap` counts only moves of the sun; otherwise pushes count too, which gives calmer hints.
 */
export function solve(l: Level, start: State, o: { star?: boolean; cheap?: boolean; limit?: number } = {}): Solution | null {
  if (start.pal !== undefined) return solveTogether(l, start, o);
  const seen = new Map<string, number>(), limit = o.limit ?? 200000, n = l.w * l.h;
  // Buckets by cost: every action costs 0 or 1, so two lists are enough.
  let now: Node[] = [], later: Node[] = [], count = 0;
  const add = (s: State, f: Field, cells: number[], from: Node | null, step: Step | null, cost: number) => {
    if (!s.star && cells.includes(l.star)) s = { ...s, star: true };
    const k = key(s, spot(l, cells)), old = seen.get(k);
    if (old !== undefined && old <= cost) return;
    seen.set(k, cost); count++;
    (from && cost === from.cost ? now : later).push({ s, f, cells, from, step, cost });
  };
  const f0 = look(l, start);
  add(start, f0, patch(l, f0, start.hero, new Uint8Array(n), 1), null, null, 0);
  while (now.length || later.length) {
    if (!now.length) { now = later; later = []; }
    const list = now; now = [];
    for (const a of list) {
      if (seen.get(key(a.s, spot(l, a.cells)))! < a.cost) continue;
      const goal = !o.star || a.s.star ? a.cells.find((c) => l.terrain[c] === T.Goal) : undefined;
      if (goal !== undefined) return trace(a, goal, count);
      if (count > limit) return null;
      for (const by of TURNS) {
        if (by === 0 && !l.dusk) continue;
        const spread = (to: State, f: Field, from: number[]) => {
          const mark = new Uint8Array(n);
          let id = 0;
          for (const c of from) if (f.shade[c] && !f.block[c] && !mark[c]) { const cells = patch(l, f, c, mark, ++id); add({ ...to, hero: c }, f, cells, a, { at: c, move: { t: 'turn', by } }, a.cost + 1); }
        };
        if (!l.start.cats.length) { const to = shine(l, a.s, by); spread(to, look(l, to), a.cells); }
        // The calf stands in the way of cats, so where it waits makes a difference.
        else for (const c of a.cells) { const to = shine(l, { ...a.s, hero: c }, by); spread(to, look(l, to), [c]); }
      }
      if (a.s.crates.length) for (const c of a.cells) for (const dir of DIRS) {
        const box = next(l, c, dir);
        if (box < 0 || !a.s.crates.some((k) => k >> 2 === box)) continue;
        const to = move(l, { ...a.s, hero: c }, { t: 'step', dir }, a.f);
        if (typeof to === 'string') continue;
        const f = look(l, to);
        add(to, f, patch(l, f, to.hero, new Uint8Array(n), 1), a, { at: c, move: { t: 'step', dir } }, a.cost + (o.cheap ? 0 : 1));
      }
    }
  }
  return null;
}

function trace(end: Node, goal: number, seen: number): Solution {
  const steps: Step[] = [{ at: goal, move: null }];
  for (let a: Node | null = end; a?.step; a = a.from) steps.unshift(a.step);
  return { steps, seen, turns: steps.filter((s) => s.move?.t === 'turn').length, pushes: steps.filter((s) => s.move?.t === 'step').length };
}

/** Writes a solution out as single moves. Throws if the rules refuse one, so it doubles as a proof. */
export function replay(l: Level, start: State, sol: Solution): Move[] {
  const out: Move[] = [];
  let s = start;
  const run = (m: Move) => { const to = move(l, s, m); if (typeof to === 'string') throw new Error(`${to} at move ${out.length}`); s = to; out.push(m); };
  // The clover may lie on the way inside a patch, so fetch it whenever it is in reach.
  for (const step of sol.steps) {
    if (!s.star && l.star >= 0 && s.pal === undefined) path(l, s, l.star)?.forEach((dir) => run({ t: 'step', dir }));
    const way = path(l, s, step.at);
    if (!way) throw new Error('no way');
    for (const dir of way) { run({ t: 'step', dir }); }
    if (step.move) run(step.move);
  }
  if (!won(l, s)) throw new Error('not at the goal');
  return out;
}

/**
 * With Flocke every single step matters, so this one goes step by step: fewest moves of the sun first, then fewest steps.
 * Steps then hold one move each, and `pushes` counts all steps.
 */
function solveTogether(l: Level, start: State, o: { star?: boolean; limit?: number }): Solution | null {
  interface Spot { s: State; from: Spot | null; m: Move | null; turns: number }
  const seen = new Set<string>(), fields = new Map<string, Field>(), n = l.w * l.h, limit = o.limit ?? 200000;
  const lie = (s: State) => String.fromCharCode(s.sun * 2 + (s.low ? 1 : 0), ...[...s.crates].sort((a, b) => a - b), 999, ...s.beans, ...s.cats, 999, ...s.clouds, 999, ...s.filled), id = (s: State) => String.fromCharCode(s.hero * n + s.pal!, s.star ? 1 : 0) + lie(s);
  // Light depends on the cats' cells and those on nothing else here, so fields can be shared.
  const light = (s: State) => { const k = lie(s); let f = fields.get(k); if (!f) fields.set(k, (f = look(l, s))); return f; };
  let now: Spot[] = [{ s: start, from: null, m: null, turns: 0 }];
  while (now.length) {
    const later: Spot[] = [];
    for (const a of now) {
      const k = id(a.s); if (seen.has(k)) continue; seen.add(k);
      if (won(l, a.s) && (!o.star || a.s.star)) { const steps: Step[] = [{ at: a.s.hero, move: null }]; for (let p: Spot = a; p.from; p = p.from) steps.unshift({ at: p.from.s.hero, move: p.m }); return { steps, seen: seen.size, turns: a.turns, pushes: steps.length - 1 - a.turns }; }
      if (seen.size > limit) return null;
      const f = light(a.s);
      for (const dir of DIRS) { const s = move(l, a.s, { t: 'step', dir }, f); if (typeof s !== 'string' && !seen.has(id(s))) now.push({ s, from: a, m: { t: 'step', dir }, turns: a.turns }); }
      for (const by of TURNS) { if (by === 0 && !l.dusk) continue; const s = move(l, a.s, { t: 'turn', by }, f); if (typeof s !== 'string' && !seen.has(id(s))) later.push({ s, from: a, m: { t: 'turn', by }, turns: a.turns + 1 }); }
    }
    now = later;
  }
  return null;
}
