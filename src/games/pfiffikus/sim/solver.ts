import { Cell, T, type Level, type Spot } from './level';
import { inDanger, newHero, stepHero, type Hero, type Pad, type Skills } from './hero';
import { BEAT, SWING, Terrain } from './terrain';

interface Node { h: Hero; t: Terrain; from: Node | null; pad: [x: number, y: number, jump: 0 | 1 | 2, dash: boolean, frames?: number]; steps: number; score: number }
const WEAR = 0.05, HOLD = 6, DT = 1 / 60;

/** Tile distance to the goal through everything that is not rock. */
function field(l: Level, goal: Spot) {
  const d = new Float32Array(l.w * l.h).fill(1e9), gx = Math.floor(goal.x / T), gy = Math.floor((goal.y - 1) / T);
  let edge = [gy * l.w + gx]; d[edge[0]] = 0;
  const rock = (c: Cell) => c === Cell.Solid || c === Cell.Ice || c === Cell.Honey || c === Cell.Right || c === Cell.Left;
  while (edge.length) {
    const next: number[] = [];
    for (const i of edge) { const x = i % l.w, y = (i - x) / l.w; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, j = ny * l.w + nx; if (nx < 0 || ny < 0 || nx >= l.w || ny >= l.h || rock(l.cells[j])) continue; const c = d[i] + 1 + (l.cells[j] === Cell.Spike || l.cells[j] === Cell.Liquid ? 6 : 0); if (c < d[j]) { d[j] = c; next.push(j); } } }
    edge = next;
  }
  return (h: Hero) => { const y = Math.max(0, Math.min(l.h - 1, Math.floor((h.y - 1) / T))), x = Math.max(0, Math.min(l.w - 1, Math.floor(h.x / T))), v = d[y * l.w + x]; return (v > 1e8 ? Math.hypot(h.x - goal.x, h.y - goal.y) / T + 20 : v) + Math.max(0, h.y / T - l.h) * 5 + Math.abs(h.x - goal.x) / 400; };
}

export interface Found { pads: Pad[]; hero: Hero; terrain: Terrain; tried: number }
export interface From { hero: Hero; terrain: Terrain }

/** Plays the real movement rules towards a spot. Ignores foes. Null means: no way found. */
export function solve(l: Level, from: From, goal: Spot, skills: Skills, most = 60000, reach: [number, number] = [11, 14], visits = new Map<number, number>()): Found | null {
  const dist = field(l, goal), start: Node = { h: { ...from.hero }, t: from.terrain.clone(), from: null, pad: [0, 0, 0, false], steps: 0, score: 0 };
  const heap: Node[] = [], seen = new Set<string>();
  const push = (n: Node) => { let i = heap.push(n) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p].score <= n.score) break; heap[i] = heap[p]; i = p; } heap[i] = n; };
  const pop = () => { const top = heap[0], n = heap.pop()!; if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].score < heap[c].score) c++; if (heap[c].score >= n.score) break; heap[i] = heap[c]; i = c; } heap[i] = n; } return top; };
  const timed = l.movers.length || l.fans.some((f) => f.hot) || l.cells.includes(Cell.Beat1), swings = l.guns.some((g) => g.angle === null);
  const nearest = (h: Hero) => { let best: (typeof l.movers)[0] | null = null, d = 14 * T; for (const m of l.movers) { const away = Math.max(0, Math.abs(h.x - (m.ax + m.bx) / 2) - Math.abs(m.bx - m.ax) / 2); if (away < d) { d = away; best = m; } } return best; };
  /** Where the platform nearby, the beats and the jets are in their cycles. */
  const clock = (h: Hero, time: number) => { const m = timed && nearest(h); return m ? Math.floor((time % m.period) * 2.5) : timed ? Math.floor((time % (2 * BEAT)) * 2.5) : ''; };
  /** Frames to stand still for: a moment, or until the platform nearby turns around. */
  const waits = (h: Hero, time: number) => { const m = nearest(h); return m ? [24, ...[0.85, 0.35].map((at) => 6 + Math.round((((at - (time % m.period) / m.period + 1) % 1) * m.period) * 60))] : [12, 24, 48]; };
  const fine = timed ? 8 : 5;
  push(start);
  let tried = 0;
  while (heap.length && tried < most) {
    const n = pop(), h = n.h;
    const acts: Node['pad'][] = [];
    if (h.gun >= 0) { acts.push([0, 0, 1, false], [0, 0, 0, false]); } else {
    for (const x of [1, -1, 0]) { acts.push([x, 0, 0, false], [x, 0, 1, false]); if (h.jumpWas && !h.ground) acts.push([x, 0, 2, false]); }
    if (h.dash <= 0 && h.cool <= 0 && !h.pound) { if (h.dashes > 0) acts.push([1, 0, 0, true], [-1, 0, 0, true], [0, -1, 0, true], [1, -1, 0, true], [-1, -1, 0, true]); if (!h.ground) acts.push([0, 1, 0, true]); }
    // Waiting for a platform or a beat in one go keeps the search short.
    if (timed && h.ground) for (const f of waits(h, n.t.time)) acts.push([0, 0, 0, false, f]);
    }
    for (const pad of acts) {
      const c: Hero = { ...h }, t = n.t.clone();
      let ok = true, hit = false;
      for (let i = 0; i < (pad[4] ?? HOLD); i++) {
        t.step(DT); stepHero(c, expand(pad, i, h.jumpWas), t, skills, DT, () => {});
        if (inDanger(c, t)) { ok = false; break; }
        if (Math.abs(c.x - goal.x) < reach[0] && c.y > goal.y - reach[1] - 7 && c.y <= goal.y + 6) { hit = true; tried++; const node: Node = { h: c, t, from: n, pad, steps: n.steps + 1, score: 0 }; return { ...unroll(node, i + 1), hero: c, terrain: t, tried }; }
      }
      if (!ok || hit) continue;
      const key = `${Math.round(c.x / fine)},${Math.round(c.y / fine)},${Math.round(c.vy / 120)},${Math.round(c.vx / 80)},${c.dashes}${c.ground ? 'g' : ''}${c.pound ? 'p' : ''}${c.jumpWas ? 'j' : ''},${t.gone.size},${t.held},${clock(c, t.time)},${c.gun}${c.fly > 0 ? 'f' : ''}${swings && c.gun >= 0 ? Math.floor(((t.time % SWING) / SWING) * 26) : ''}`;
      if (seen.has(key)) continue;
      seen.add(key); tried++;
      // Tiles that were tried often become less interesting, so the search leaves dead ends.
      const tile = Math.floor((c.y - 1) / T) * l.w + Math.floor(c.x / T), often = visits.get(tile) ?? 0;
      visits.set(tile, often + 1);
      push({ h: c, t, from: n, pad, steps: n.steps + 1, score: dist(c) * 3 + (n.steps + 1) * 0.35 + often * WEAR });
    }
  }
  return null;
}
const expand = ([x, y, jump, dash]: Node['pad'], i: number, was: boolean): Pad => ({ x, y, jump: jump === 1 || (jump === 2 && (i > 0 || !was)), dash: dash && i > 0 });
function unroll(n: Node, last: number) {
  const pads: Pad[] = [];
  for (let k: Node | null = n; k?.from; k = k.from) { const part = Array.from({ length: k === n ? last : k!.pad[4] ?? HOLD }, (_, i) => expand(k!.pad, i, k!.from!.h.jumpWas)); pads.unshift(...part); }
  return { pads };
}

/** A goal and the inputs that lead to it from tea light `from` (0 = start). */
export interface Way { name: string; from: number; pads: Pad[] }

/** Checks a whole level: every lamp, spoon and the exit, each from the tea light before it. */
export function survey(l: Level, skills: Skills, log?: (s: string) => void) {
  const stops: Spot[] = [l.start, ...l.lamps], bad: string[] = [], fresh = (s: Spot): From => ({ hero: { ...newHero(s.x, s.y), dashes: skills.dashes }, terrain: new Terrain(l) });
  const route: Pad[][] = [], ways: Way[] = [];
  const goals = [...l.lamps.map((s, i) => ({ s, name: `lamp ${i + 1}`, from: [i] })), { s: l.exit ?? { x: (l.last + 3) * T, y: l.boss?.y ?? 0 }, name: 'exit', from: [stops.length - 1] }];
  for (const g of goals) {
    // Without tricks first: the main road must not need them.
    const start = fresh(stops[g.from[0]]);
    let r = solve(l, start, g.s, { ...skills, tricks: false });
    if (!r && l.keys.length) r = viaKeys(l, start, g.s, { ...skills, tricks: false });
    if (r) { route.push(r.pads); ways.push({ name: g.name, from: g.from[0], pads: r.pads }); } else bad.push(g.name);
    log?.(`${g.name}: ${r ? `${(r.pads.length / 60).toFixed(1)} s, ${r.tried} tried` : 'NO WAY'}`);
  }
  l.spoons.forEach((s, i) => {
    // From the closest lamps to the left and right; a secret may lie behind either.
    const order = stops.map((p, k) => ({ k, d: Math.hypot(p.x - s.x, p.y - s.y) + (p.x > s.x ? 60 : 0) })).sort((a, b) => a.d - b.d).slice(0, 3);
    let r: Found | null = null, k = 0;
    for (const o of order) { const st = fresh(stops[o.k]); r = solve(l, st, s, skills, 40000, [13, 12]) ?? (l.keys.length ? viaKeys(l, st, s, skills) : null); k = o.k; if (r) break; }
    if (r) ways.push({ name: `spoon ${i + 1}`, from: k, pads: r.pads }); else bad.push(`spoon ${i + 1}`);
    log?.(`spoon ${i + 1} at ${Math.floor(s.x / T)}: ${r ? `from stop ${k}, ${(r.pads.length / 60).toFixed(1)} s, ${r.tried} tried` : 'NO WAY'}`);
  });
  return { bad, route, ways };
}
function viaKeys(l: Level, start: From, goal: Spot, skills: Skills): Found | null {
  let at: From = start, pads: Pad[] = [], tried = 0;
  for (const k of [...l.keys].sort((a, b) => Math.hypot(a.x - start.hero.x, a.y - start.hero.y) - Math.hypot(b.x - start.hero.x, b.y - start.hero.y))) {
    const r = solve(l, at, k, skills, 40000);
    if (!r) continue;
    at = { hero: r.hero, terrain: r.terrain }; pads = pads.concat(r.pads); tried += r.tried;
    const g = solve(l, at, goal, skills, 40000);
    if (g) return { ...g, pads: pads.concat(g.pads), tried: tried + g.tried };
  }
  return null;
}
