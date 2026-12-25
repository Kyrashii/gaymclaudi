import { T, mid, type LevelDef } from './level.ts';
import { CHEEKS, SNEAK, TRAITS, World, isStatue } from './world.ts';

/** One move takes this many steps, which is a tile at sneaking speed. */
export const BEAT = 28;
const DT = 1 / 60;

export interface Result { ok: boolean; /** Seconds until everything is at home. */ time: number; seen: number; /** Squeaks and gadgets that were needed. */ tricks: string[]; why?: string }

/** Runs a level without Bommel and notes which tiles are in sight during each half move. */
export function watch(w: World, beats: number) {
  const g = w.clone(), { w: W, h: H } = g.level, N = W * H, seen = new Uint8Array(beats * 2 * N);
  g.hero.safe = 1e9; g.hero.vx = g.hero.vy = 0;
  for (let k = 0; k < beats * 2; k++) for (let s = 0; s < 14; s++) {
    if (s % 7 === 0) for (const u of g.guards) {
      const r = (g.blind(u) ? 0 : TRAITS[u.k].sight * 1.05) + 14, x0 = Math.max(0, Math.floor((u.x - r) / T)), x1 = Math.min(W - 1, Math.floor((u.x + r) / T)), y0 = Math.max(0, Math.floor((u.y - r) / T)), y1 = Math.min(H - 1, Math.floor((u.y + r) / T));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const i = y * W + x, a = x * T + 8, b = y * T + 8;
        if (seen[k * N + i] || g.level.tiles[i] === 'U' || g.level.tiles[i] === '@') continue;
        if ((u.k !== 'eule' && !isStatue(u.k) && Math.hypot(a - u.x, b - u.y) < 20) || g.sees(u, a, b)) seen[k * N + i] = 1;
      }
    }
    g.step(DT, { x: 0, y: 0 });
  }
  return seen;
}

/** The quickest unseen way to one of the goals, as tiles per beat. */
export function plan(w: World, goals: Set<number>, seen: Uint8Array, beats: number, loud: boolean, flip: number): number[] | null {
  const { w: W, h: H, tiles, holes, ground } = w.level, N = W * H, back = new Int32Array((beats + 1) * N).fill(-1), start = w.index(w.hero.x, w.hero.y);
  let layer = [start]; back[start] = start;
  const dirs = [[0, 1, -1, W, -W], [0, -W, W, -1, 1], [W, 1, -W, -1, 0], [-1, -W, 1, W, 0]][flip % 4];
  for (let k = 0; k < beats; k++) {
    const next: number[] = [];
    for (const i of layer) for (const d of dirs) {
      const j = i + d, at = (k + 1) * N;
      if (w.blocks(tiles[j]) || (d && !loud && ground[j] === '!') || (tiles[j] === '%' || tiles[j] === '=') && !goals.has(j)) continue;
      if (seen[k * 2 * N + i] && k > 0 && i !== start || seen[(k * 2 + 1) * N + j]) continue;
      // Through a mouse hole: one beat to get in, one to come out.
      if (d && holes[j] !== undefined) {
        const o = holes[j];
        if (k + 2 <= beats && back[(k + 2) * N + o] < 0 && !seen[Math.min(beats * 2 - 1, k * 2 + 3) * N + o]) { back[(k + 2) * N + o] = -2 - (k * N + i); (tunnels[k + 2] ??= []).push(o); }
        continue;
      }
      if (back[at + j] !== -1) continue;
      back[at + j] = i; next.push(j);
      if (goals.has(j)) return trace(back, N, k + 1, j, holes);
    }
    if (tunnels[k + 1]) { next.push(...tunnels[k + 1]); delete tunnels[k + 1]; }
    layer = next;
    if (!layer.length && !Object.keys(tunnels).length) return null;
  }
  for (const k of Object.keys(tunnels)) delete tunnels[Number(k)];
  return null;
}
const tunnels: Record<number, number[]> = {};
function trace(back: Int32Array, N: number, k: number, i: number, holes: Record<number, number>) {
  for (const q of Object.keys(tunnels)) delete tunnels[Number(q)];
  const out: number[] = [];
  while (k > 0) {
    out.push(i);
    const b = back[k * N + i];
    if (b <= -2) { const from = -2 - b; out.push(holes[i]); k = Math.floor(from / N); i = from % N; } else { i = b; k--; }
  }
  return out.reverse();
}

/** Plays a plan in the real rules. Returns the beat in which somebody noticed, or -1. */
export function replay(w: World, steps: number[], each?: (w: World) => void) {
  const seen = w.seen + w.caught;
  for (const [k, to] of steps.entries()) {
    const p = mid(to, w.level.w);
    for (let s = 0; s < BEAT; s++) {
      const h = w.hero, dx = p.x - h.x, dy = p.y - h.y, d = Math.hypot(dx, dy);
      const far = d > T * 1.5 || h.hole > 0; // on the way through a hole
      const v = far ? 0 : Math.min(0.6, d / (SNEAK * DT) * 0.6);
      if (d < SNEAK * DT) { if (!far && d > 0.01) { h.x = p.x; h.y = p.y; } w.step(DT, { x: 0, y: 0 }); } else w.step(DT, far ? { x: 0, y: 0 } : { x: (dx / d) * v, y: (dy / d) * v });
      each?.(w);
    }
    if (w.seen + w.caught > seen) return k;
  }
  return -1;
}

/**
 * Proves that a level can be cleared without being seen, only sneaking. Where no quiet moment
 * comes by itself, it squeaks or uses egg timers, light switches and ducks.
 */
export function solve(def: LevelDef, tries = 3, each?: (w: World) => void): Result {
  let best: Result = { ok: false, time: 0, seen: 0, tricks: [], why: 'no way' };
  for (let t = 0; t < tries; t++) {
    const r = attempt(def, t, each);
    if (r.ok && (!best.ok || r.time < best.time)) best = r;
    if (r.ok && t >= 1) break;
    if (!r.ok && !best.ok) best = r;
  }
  return best;
}

interface Step { c: World; p: number[] }
const BEATS = 110;

function attempt(def: LevelDef, flip: number, each?: (w: World) => void): Result {
  let w = new World(def), last = 'no way', undone = 0; const L = w.level, done: { w: World; to: number; p: number[]; tricks: string[]; not: Set<number> }[] = [];
  let not = new Set<number>(), seen: Uint8Array | null = null;
  const tricks = () => done.flatMap((d) => d.tricks);
  /** Plans, plays, and learns from every glance that the plan did not expect. */
  const go = (from: World, to: Set<number>, loud: boolean, view: Uint8Array = watch(from, BEATS)): Step | null => {
    const N = L.w * L.h; let v = view;
    for (let t = 0; t < 7; t++) {
      const p = plan(from, to, v, BEATS, loud, flip + t);
      if (!p) return null;
      const c = from.clone(), k = replay(c, p);
      if (k < 0) return { c, p };
      if (v === view) v = view.slice();
      for (let b = Math.max(0, k - 2); b <= k; b++) for (const half of [0, 1]) v[(b * 2 + half) * N + p[b]] = 1;
    }
    return null;
  };
  for (let round = 0; round < 90; round++) {
    if (w.cleared) { if (each) { const r = new World(def); for (const d of done) { r.restore(d.w.plain()); replay(r, d.p, each); } } return { ok: true, time: w.time, seen: w.seen, tricks: tricks() }; }
    const home = w.index(L.home.x, L.home.y), loot = w.treats.filter((q) => q.state === 'da').map((q) => w.index(q.x, q.y)), full = w.hero.cheeks.length >= CHEEKS;
    const plates = L.plates.filter((p) => !w.open.includes(p.key)).map((p) => p.i), goals = new Set((full || !loot.length ? [home] : [...loot, ...plates]).filter((g) => !not.has(g)));
    const take = (r: Step, used: string[] = []) => { done.push({ w, to: r.p.at(-1)!, p: r.p, tricks: used, not }); w = r.c; not = new Set(); seen = null; return true; };
    if (goals.size) {
      seen ??= watch(w, BEATS);
      const r = go(w, goals, false, seen) ?? go(w, goals, true, seen);
      if (r && take(r)) continue;
      // Something has to happen first: a gadget, then a squeak from a few places.
      let helped = false;
      for (const i of [...L.clocks, ...L.switches.map((s) => s.i)]) { const a = go(w, new Set([i]), false, seen), b = a && go(a.c, goals, true); if (b) { helped = take({ c: b.c, p: [...a.p, ...b.p] }, [L.tiles[i]]); break; } }
      if (helped) continue;
      const N = L.w * L.h, spots: number[] = [];
      for (let n = 0; n < N; n++) { const i = (n * 37 + flip * 11) % N, p = mid(i, L.w); if (!w.blocks(L.tiles[i]) && !'OQ@%='.includes(L.tiles[i]) && w.guards.some((g) => Math.hypot(g.x - p.x, g.y - p.y) < 105)) spots.push(i); }
      for (const i of spots.slice(0, 5)) {
        const a = go(w, new Set([i]), true, seen); if (!a) continue;
        const c = a.c.clone(); if (c.hero.cheeks.length) c.noise(c.hero.x, c.hero.y, 104, true); else c.step(DT, { x: 0, y: 0, spit: { x: c.hero.x, y: c.hero.y } });
        const b = go(c, goals, true); if (b) { helped = take(b, ['fiep']); break; }
      }
      if (helped) continue;
    }
    last = `stuck at ${w.hero.x >> 4},${w.hero.y >> 4} at ${w.time.toFixed(0)}s, left ${[...goals].map((g) => `${g % L.w},${Math.floor(g / L.w)}`).join(' ')}`;
    const back = done.pop();
    if (!back || ++undone > 12) break;
    w = back.w; not = new Set([...back.not, back.to]); seen = null;
  }
  return { ok: false, time: w.time, seen: w.seen, tricks: tricks(), why: last };
}
