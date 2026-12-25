import { boxOf } from './shape';
import { knobs, type Course } from './course';
import { World, type State } from './world';

/** One putt: wait some ticks, then angle in radians and power 0..1. After that the ticks of its way on which a treat is used. */
export type Shot = [wait: number, angle: number, power: number, ...uses: number[]];

/** Walking distance to the cup from everywhere, over ramps, drops, rafts, rails and portals. */
export function distances(c: Course, cell = 0.25) {
  const box = boxOf(c.decks.map((d) => d.shape.box)), pad = 3, x0 = box[0] - pad, y0 = box[1] - pad, nx = Math.ceil((box[2] - box[0] + 2 * pad) / cell), ny = Math.ceil((box[3] - box[1] + 2 * pad) / cell), n = nx * ny, D = c.decks.length;
  const h = new Float32Array(n * D).fill(-Infinity), dist = new Float32Array(n * D).fill(Infinity);
  const world = new World(c), wet = new Uint8Array(n);
  const blocks = c.colliders.filter((k) => k.thing.kind === 'block' || k.thing.kind === 'post' || k.thing.kind === 'bell' || k.thing.kind === 'well').map((k) => k.at(0)!);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + (i + 0.5) * cell, y = y0 + (j + 0.5) * cell;
    if (c.patches.some((p) => p.kind === 'water' && p.shape.d(x, y) < 0)) wet[j * nx + i] = 1;
    if (blocks.some((b) => { const q = Math.cos(b.turn), s = Math.sin(b.turn), dx = x - b.x, dy = y - b.y; return Math.abs(dx * q + dy * s) < b.hx + b.r + 0.1 && Math.abs(-dx * s + dy * q) < b.hy + b.r + 0.1; })) wet[j * nx + i] = 2;
    c.decks.forEach((d, k) => { for (let m = 0; m < (d.def.move ? 24 : 1); m++) h[k * n + j * nx + i] = Math.max(h[k * n + j * nx + i], world.heightOn(d, x, y, m * 0.41)); });
  }
  const at = (x: number, y: number) => { const i = Math.floor((x - x0) / cell), j = Math.floor((y - y0) / cell); return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : j * nx + i; };
  const top = (x: number, y: number, below = Infinity) => { const q = at(x, y); if (q < 0) return -1; let b = -1; for (let k = 0; k < D; k++) if (h[k * n + q] > -Infinity && h[k * n + q] < below && (b < 0 || h[k * n + q] > h[b])) b = k * n + q; return b; };
  // Jumps in the graph, stored backwards: from the place you arrive to the places you can leave.
  const back = new Map<number, [number, number][]>();
  const link = (a: number, b: number, cost: number) => { if (a >= 0 && b >= 0) (back.get(b) ?? back.set(b, []).get(b)!).push([a, cost]); };
  for (const r of c.rails) { const a = top(r.entry[0], r.entry[1], r.entry[2] + 0.2), b = top(r.exit[0], r.exit[1], r.exit[2] + 0.2); link(a, b, 0.5); }
  for (const t of c.def.things ?? []) {
    if (t.kind === 'portal') { link(top(...t.a), top(...t.b), 0.3); link(top(...t.b), top(...t.a), 0.3); }
    if (t.kind === 'cannon') link(top(...t.at), top(...t.to), 0.5);
  }
  for (const [a, b] of c.def.links ?? []) link(top(...a), top(...b), 1);
  const start = top(...c.def.cup), heap: [number, number][] = [[0, start]];
  dist[start] = 0;
  const pop = () => { const r = heap[0], l = heap.pop()!; if (heap.length) { let i = 0; heap[0] = l; for (;;) { const a = 2 * i + 1; if (a >= heap.length) break; const b = a + 1 < heap.length && heap[a + 1][0] < heap[a][0] ? a + 1 : a; if (heap[b][0] >= heap[i][0]) break; [heap[i], heap[b]] = [heap[b], heap[i]]; i = b; } } return r; };
  const put = (exact: number, q: number) => { const d = Math.fround(exact); if (d >= dist[q]) return; // Same precision as the table, otherwise places count as outdated and get lost.
     dist[q] = d; heap.push([d, q]); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[i], heap[p]] = [heap[p], heap[i]]; i = p; } };
  while (heap.length) {
    const [d, q] = pop();
    if (d > dist[q]) continue;
    const k = Math.floor(q / n), o = q - k * n, i = o % nx, j = (o - i) / nx;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      if ((!a && !b) || i + a < 0 || i + a >= nx || j + b < 0 || j + b >= ny) continue;
      const m = o + b * nx + a;
      for (let e = 0; e < D; e++) {
        // We walk backwards: the ball goes from the neighbour to here, so it may only drop, or climb gently.
        const p = e * n + m, up = h[q] - h[p];
        if (h[p] === -Infinity || up > 0.3 || (e !== k && !c.decks[e].def.move && !c.decks[k].def.move && h[p] - h[q] > 3)) continue;
        put(d + Math.hypot(a, b) * cell * (wet[m] ? 6 : 1) + Math.max(0, up) * 1.5, p);
      }
    }
    for (const [a, cost] of back.get(q) ?? []) put(d + cost, a);
  }
  return (x: number, y: number, z: number) => { let b = Infinity; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const q = top(x + i * cell, y + j * cell, z + 0.1); if (q >= 0) b = Math.min(b, dist[q] + Math.hypot(i, j) * cell); } return b; };
}

/** Lets the ball run until it can be hit again, drops in or is lost. */
export function settle(w: World, most = 60 * 15, uses: number[] = []) {
  w.s.lost = false;
  for (let i = 0; i < most; i++) { if (uses.includes(i)) w.use(); w.step(); if (w.s.mode === 'cup') return 'cup'; if (w.ready) return w.s.lost ? 'lost' : 'rest'; }
  return 'rest';
}
export function putt(w: World, [wait, angle, power, ...uses]: Shot) {
  for (let i = 0; i < wait || !w.ready; i++) { w.step(); if (i > 60 * 30) break; }
  w.shoot(angle, power);
  return settle(w, undefined, uses);
}
/** The same putt with treats used at one moment or another, `n` ways for each treat that it picks up. */
export function moments(start: () => World, shot: Shot, n: number, rnd: () => number): Shot[] {
  const [wait, angle, power, ...uses] = shot, w = start(), ticks: number[] = [];
  if (uses.length > 2) return [];
  for (let i = 0; i < wait || !w.ready; i++) { w.step(); if (i > 60 * 30) break; }
  w.shoot(angle, power);
  for (let i = 0; i < 60 * 15 && w.s.mode !== 'cup' && !w.ready; i++) { if (uses.includes(i)) w.use(); w.step(); if (w.armed && i >= (uses.at(-1) ?? -1)) ticks.push(i + 1); }
  if (!ticks.length) return [];
  return Array.from({ length: n }, (_, k): Shot => [wait, angle, power, ...uses, ticks[Math.floor(((k + rnd()) / n) * ticks.length)]]).flatMap((s) => [s, ...moments(start, s, 2, rnd)]);
}

/** Rounded as stored, so the recording plays back exactly. */
const tidy = ([wait, angle, power, ...uses]: Shot): Shot => [wait, +angle.toFixed(4), +power.toFixed(4), ...uses];
const from = (c: Course, s: State) => new World(c, { ...s, ball: { ...s.ball }, safe: [...s.safe] });

/** How far a state is from done: first to the switches (and coins, if they matter), then to the cup. */
export function compass(c: Course, wants = false) {
  const way = distances(c), buttons = knobs(c.def.things).map((t) => t.at), need = c.colliders.reduce((m, k) => m | (k.by ?? 0), c.decks.reduce((m, d) => m | d.by, 0));
  return (s: State) => { const open = buttons.filter((_, i) => need & ~(s.flags ?? 0) & (1 << i)); if (wants && s.coins !== 7) open.push(...c.coins.filter((_, i) => !(s.coins & (1 << i))).map((p): [number, number] => [p[0], p[1]])); return open.length ? open.length * 60 + Math.min(...open.map((p) => Math.hypot(p[0] - s.ball.x, p[1] - s.ball.y))) : way(s.ball.x, s.ball.y, s.ball.h); };
}

/** Beam search for a way round the hole within par that a hand could repeat: `sure` is the share of slightly different last putts that drop too. */
export function solve(c: Course, o: { par: number; most?: number; angles?: number; powers?: number[]; waits?: number[]; beam?: number; random?: () => number; won?: (s: State) => boolean; lost?: (s: State) => boolean; coins?: boolean }): { shots: Shot[]; state: State; sure: number } | null {
  const won = o.won ?? (() => true), far = compass(c, o.coins);
  const treats = c.def.things?.some((t) => t.kind === 'bag');
  const { angles = 72, beam = 5, most = 6 } = o, powers = o.powers ?? [0.12, 0.2, 0.28, 0.36, 0.45, 0.55, 0.66, 0.78, 0.9, 1], waits = o.waits ?? [0], rnd = o.random ?? Math.random;
  interface Node { shots: Shot[]; state: State; score: number; from: State }
  let front: Node[] = [{ shots: [], state: new World(c).s, score: Infinity, from: new World(c).s }], best: { shots: Shot[]; state: State; sure: number } | null = null;
  for (let depth = 0; depth < most && !(best && (best.sure >= 0.6 || depth >= o.par)); depth++) {
    const next: Node[] = [], wins: Node[] = [];
    for (const f of front) for (const wait of waits) for (let i = 0; i < angles; i++) for (const p0 of powers) {
      const shot = tidy([wait, ((i + rnd()) / angles) * Math.PI * 2, Math.min(1, p0 * (0.93 + rnd() * 0.14))]);
      for (const s of treats ? [shot, ...moments(() => from(c, f.state), shot, 4, rnd)] : [shot]) add(f, s);
    }
    function add(f: Node, shot: Shot) {
      const w = from(c, f.state), r = putt(w, shot);
      if (r !== 'lost' && !o.lost?.(w.s) && (r !== 'cup' || won(w.s))) (r === 'cup' ? wins : next).push({ shots: [...f.shots, shot], state: w.s, score: far(w.s), from: f.state });
    }
    for (const n of wins) {
      const [wait, a, p, ...uses] = n.shots.at(-1)!, tries: [number, number, number?][] = [...(uses.length ? [[0, 0, 4], [0, 0, -4], [0, 0, 7], [0, 0, -7]] as [number, number, number][] : []), [0.012, 0], [-0.012, 0], [0, 0.02], [0, -0.02], [0.025, 0], [-0.025, 0], [0.01, -0.04], [-0.01, 0.04]];
      const sure = tries.filter(([da, dp, late = 0]) => { const w = from(c, n.from); return putt(w, [wait, a + da, Math.min(1, p + dp), ...uses.map((u) => u + late)]) === 'cup' && won(w.s); }).length / tries.length + n.state.coins.toString(2).replaceAll('0', '').length * 0.01;
      if (!best || sure > best.sure + 0.1 * (n.shots.length - best.shots.length)) best = { shots: n.shots, state: n.state, sure };
    }
    next.sort((a, b) => a.score - b.score);
    front = [];
    for (const n of next) { if (front.every((f) => Math.hypot(f.state.ball.x - n.state.ball.x, f.state.ball.y - n.state.ball.y) > 0.6)) front.push(n); if (front.length >= beam) break; }
    if (!front.length) break;
  }
  return best;
}
