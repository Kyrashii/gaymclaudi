import { boxOf, trace, type Box, type Loop, type P, type Shape } from './shape';

export type Height = (x: number, y: number) => number;
export type P3 = [x: number, y: number, h: number];
const { hypot, abs, min, max, cos, sin, sqrt, PI } = Math;

/* ------------------------------------------------ heights */

const soft = (t: number) => { t = min(1, max(0, t)); return t * t * (3 - 2 * t); };
/** Straight ramp from line a to line b; flat before and after. Edges are rounded a little. */
export function ramp(a: P, b: P, h0: number, h1: number): Height {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy), e = min(0.12, l / 4) / l;
  return (x, y) => {
    const t = ((x - a[0]) * dx + (y - a[1]) * dy) / (l * l);
    const u = t < -e ? 0 : t < e ? (t + e) ** 2 / (4 * e) : t < 1 - e ? t : t < 1 + e ? 1 - (1 + e - t) ** 2 / (4 * e) : 1;
    return h0 + (h1 - h0) * u;
  };
}
/** Round hill (or, with a negative height, a hollow). */
export const hill = (x0: number, y0: number, r: number, h: number): Height => (x, y) => h * soft(1 - hypot(x - x0, y - y0) / r);
/** Hill whose flanks are oval. */
export const mound = (x0: number, y0: number, rx: number, ry: number, h: number): Height => (x, y) => h * soft(1 - hypot((x - x0) / rx, (y - y0) / ry));
/** Banked sides: the floor rises towards |x - x0| = w. */
export const gutter = (x0: number, w: number, h: number, y0 = -1e9, y1 = 1e9): Height => (x, y) => (h * min(1, abs(x - x0) / w) ** 2) * soft((y - y0) / 0.8) * soft((y1 - y) / 0.8);
export const waves = (y0: number, y1: number, n: number, h: number): Height => (_x, y) => (y <= y0 || y >= y1 ? 0 : (h * (1 - cos(((y - y0) / (y1 - y0)) * n * 2 * PI))) / 2);
export const sum = (...f: Height[]): Height => (x, y) => { let h = 0; for (const g of f) h += g(x, y); return h; };
export const flat = (h: number): Height => () => h;

/* ------------------------------------------------ definition of a hole */

export type Floor = 'grass' | 'ice' | 'sand' | 'cream' | 'wood';
export interface DeckDef {
  shape: Shape;
  h?: Height | number;
  floor?: Floor;
  /** The curb is left out where one of these covers the edge. */
  open?: Shape[];
  /** No curb at all. */
  bare?: boolean;
  /** Thin, with air (or another lane) below. */
  bridge?: boolean;
  /** Moves as a whole. Offset and turn about `pivot`, a function of seconds. */
  move?: (t: number) => { x?: number; y?: number; h?: number; turn?: number };
  pivot?: P;
  /** Solid only while this is true. */
  on?: (t: number) => boolean;
  /** A drawbridge: only down once these switches have been touched. Needs `on` as well, so that nothing builds on it. */
  by?: number[];
}
export type Patch =
  | { kind: 'sand' | 'ice' | 'cream' | 'water'; shape: Shape }
  /** Speeds the ball up in one direction. */
  | { kind: 'boost'; shape: Shape; dir: number; power?: number }
  /** Conveyor belt, moves whatever lies on it. */
  /** Piano keys, only for the sound of it. */
  | { kind: 'keys'; shape: Shape; dir: number; n: number }
  | { kind: 'belt'; shape: Shape; dir: number; speed: number }
  /** Air stream. Works on flying balls too. */
  | { kind: 'wind'; shape: Shape; dir: number; power: number; period?: number; phase?: number };
/** Hop, stop dead, or turn towards the cup. */
export type Treat = 'hopp' | 'halt' | 'kurs';
/** Directions are degrees: 0 is right, 90 is up the screen. */
export type Thing =
  | { kind: 'bumper'; at: P; r?: number }
  | { kind: 'post'; at: P; r?: number }
  | { kind: 'block'; at: P; size: P; turn?: number; tall?: number }
  | { kind: 'slider'; a: P; b: P; r?: number; period: number; phase?: number }
  | { kind: 'spinner'; at: P; len: number; arms?: number; speed: number; phase?: number; r?: number }
  | { kind: 'windmill'; at: P; dir?: number; period: number; phase?: number; gap?: number }
  | { kind: 'popper'; at: P; r?: number; period: number; phase?: number; up?: number }
  | { kind: 'press'; at: P; size: P; period: number; phase?: number; up?: number }
  | { kind: 'pendulum'; at: P; dir?: number; swing: number; period: number; phase?: number }
  | { kind: 'orbit'; at: P; radius: number; r?: number; period: number; phase?: number; n?: number }
  | { kind: 'jump'; at: P; r?: number; up: number; push?: P }
  | { kind: 'well'; at: P; r: number; power: number; core?: number }
  | { kind: 'portal'; a: P; b: P; out?: number }
  | { kind: 'loop'; at: P; r: number; shift?: number; dir?: number }
  | { kind: 'pipe'; pts: P3[]; push?: number; glass?: boolean }
  | { kind: 'cannon'; at: P; to: P; peak?: number }
  /** A button on the floor. Rolling over it opens the gates that wait for it. */
  | { kind: 'switch'; at: P; r?: number }
  /** The big wheel, only to look at. The cabins are moving decks. */
  | { kind: 'wheel'; at: P; r: number; h: number; period: number }
  /** A paper bag with a treat inside. It is used by a tap while the ball rolls, and is back for the next putt. */
  | { kind: 'bag'; at: P; give: Treat }
  /** Works like a switch, but stands in the way and wants to be hit. */
  | { kind: 'bell'; at: P; r?: number }
  /** Stays shut until every switch or bell in `by` (counted in the order of the list) has been rolled over. */
  | { kind: 'gate'; at: P; size: P; turn?: number; by: number[] }
  /** Runs round a closed track. */
  | { kind: 'train'; pts: P[]; period: number; phase?: number; cars?: number }
  /** A bat that flicks from `turn` to `turn + swing` (degrees) once per period. */
  | { kind: 'flipper'; at: P; len: number; turn: number; swing: number; period: number; phase?: number };

export interface HoleDef {
  name: string;
  par: number;
  tee: P; cup: P;
  decks: DeckDef[];
  patches?: Patch[];
  things?: Thing[];
  coins: (P | P3)[];
  /** Shortcuts the path finder cannot guess, such as a jump over a gap. */
  links?: [P, P][];
  gravity?: number;
  /** Share of the speed a curb gives back. */
  bounce?: number;
  /** Replaces the turf of every lane. */
  turf?: Floor;
  /** Water beside the lanes. Falling in there makes a splash. */
  ponds?: Shape[];
  /** How deep the land lies, if not just below the lowest lane. */
  ground?: number;
  /** Extra scenery room, in units, around the lanes. */
  margin?: number;
}
export type WorldId = 'wiese' | 'zucker' | 'lagune' | 'spuk' | 'frost' | 'sterne' | 'spiel' | 'schloss' | 'rummel';

/* ------------------------------------------------ built hole */

export interface Wall { ax: number; ay: number; bx: number; by: number; curb: boolean }
export interface Deck {
  def: DeckDef; shape: Shape; h: Height; floor: Floor;
  loops: Loop[]; cells: P[][]; walls: Wall[];
  grid: Map<number, Wall[]>;
  /** Mask of the switches this one waits for. */
  by: number;
}
export interface Rail { kind: 'loop' | 'pipe'; pts: Float64Array; len: number; n: number; step: number; push: number; entry: P3; exit: P3; dir: P; out: P; thing: Thing }
export interface Collider {
  thing: Thing;
  /** Where it is at time t; false while it is out of the way. */
  at(t: number): Spot | null;
  kick: number;
  /** Gone once all these switches are down. */
  by?: number;
}
export interface Spot { x: number; y: number; turn: number; hx: number; hy: number; r: number; z0: number; z1: number }
export interface Course { def: HoleDef; decks: Deck[]; colliders: Collider[]; rails: Rail[]; patches: Patch[]; coins: P3[]; box: Box; ground: number; gravity: number; wet(x: number, y: number): boolean; floorAt(x: number, y: number): number; staticTop(x: number, y: number): number }

export const CURB = 0.24;
export const BALL = 0.2;
export const CUP = 0.31;
export const gridKey = (x: number, y: number) => (Math.floor(x) + 512) * 1024 + Math.floor(y) + 512;
export const rad = (deg: number) => (deg * PI) / 180;

/** Things that remember being touched, in the order that `by` counts them. */
export const knobs = (list: Thing[] = []) => list.filter((t): t is Extract<Thing, { kind: 'switch' | 'bell' }> => t.kind === 'switch' || t.kind === 'bell');
const mask = (by: number[] = []) => by.reduce((m, i) => m | (1 << i), 0);

export function build(def: HoleDef, sea = false): Course {
  const decks: Deck[] = def.decks.map((d) => {
    const h = typeof d.h === 'function' ? d.h : flat(d.h ?? 0);
    return { def: d, shape: d.shape, h, floor: d.floor ?? def.turf ?? 'grass', ...trace(d.shape, 0.2), walls: [], grid: new Map(), by: mask(d.by) };
  });
  const still = decks.filter((d) => !d.def.move && !d.def.on);
  for (const d of decks) {
    for (const loop of d.loops) for (let i = 0; i < loop.length; i++) {
      // Openings rarely start exactly at a corner of the outline, so long walls are cut into short pieces first.
      const a = loop[i], b = loop[(i + 1) % loop.length], l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, Math.round(l / 0.1)), ox = (b[1] - a[1]) / l, oy = -(b[0] - a[0]) / l;
      let from = 0, was: boolean | null = null;
      const push = (k0: number, k1: number, curb: boolean) => d.walls.push({ ax: a[0] + ((b[0] - a[0]) * k0) / n, ay: a[1] + ((b[1] - a[1]) * k0) / n, bx: a[0] + ((b[0] - a[0]) * k1) / n, by: a[1] + ((b[1] - a[1]) * k1) / n, curb });
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, h = d.h(x, y);
        const open = d.def.bare || d.def.open?.some((s) => s.d(x, y) < 0) || (!d.def.move && !d.def.on && still.some((e) => {
          if (e === d || e.shape.d(x + ox * 0.06, y + oy * 0.06) > 0) return false;
          const g = e.h(x + ox * 0.06, y + oy * 0.06);
          return abs(g - h) < 0.12 || (g < h && !d.def.bridge && !e.def.bridge);
        }));
        if (was === null) was = !open; else if (was !== !open) { push(from, k, was); from = k; was = !open; }
      }
      push(from, n, was!);
    }
    for (const w of d.walls) {
      const r = BALL + 0.05;
      for (let x = Math.floor(min(w.ax, w.bx) - r); x <= max(w.ax, w.bx) + r; x++) for (let y = Math.floor(min(w.ay, w.by) - r); y <= max(w.ay, w.by) + r; y++) {
        const k = gridKey(x, y);
        (d.grid.get(k) ?? d.grid.set(k, []).get(k)!).push(w);
      }
    }
  }
  const top = (x: number, y: number, list: Deck[]) => { let h = -Infinity; for (const d of list) if (d.shape.d(x, y) <= 0.02) h = max(h, d.h(x, y)); return h; };
  const floorAt = (x: number, y: number) => { let h = top(x, y, still); if (h === -Infinity) h = top(x, y, decks); return h === -Infinity ? 0 : h; };
  let low = Infinity;
  for (const d of still) if (!d.def.bridge) for (const l of d.cells) for (const [x, y] of l) low = min(low, d.h(x, y));
  const things = def.things ?? [];
  return {
    def, decks, patches: def.patches ?? [], gravity: def.gravity ?? 14, box: boxOf(decks.map((d) => d.shape.box)), ground: def.ground ?? (low === Infinity ? 0 : low) - 0.4,
    colliders: things.flatMap((t) => colliders(t, floorAt)), rails: things.flatMap((t) => rails(t, floorAt)),
    coins: def.coins.map((c) => [c[0], c[1], c[2] ?? floorAt(c[0], c[1]) + 0.25] as P3),
    wet: (x, y) => sea || !!def.ponds?.some((p) => p.d(x, y) < 0),
    floorAt, staticTop: (x, y) => top(x, y, still),
  };
}

/** Back and forth, slow at the ends: 0..1. */
export const sway = (t: number, period: number, phase = 0) => 0.5 - 0.5 * cos(2 * PI * (t / period + phase));
/** Up for the share `up` of every period, with quick smooth edges: 0..1. */
export function rise(t: number, period: number, phase = 0, up = 0.5, edge = 0.18) {
  const u = (((t / period + phase) % 1) + 1) % 1 * period, on = up * period;
  return u < edge ? soft(u / edge) : u < on ? 1 : u < on + edge ? 1 - soft((u - on) / edge) : 0;
}
/** Closed smooth curve through the points, evenly paced: place and heading at 0..1. */
export function lap(pts: P[]) {
  const n = pts.length, raw: P[] = [], at = [0];
  for (let i = 0; i < n; i++) for (let k = 0; k < 16; k++) {
    const u = k / 16, [a, b, c, d] = [-1, 0, 1, 2].map((j) => pts[(i + j + n) % n]);
    raw.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u ** 3)) as P);
  }
  raw.push(raw[0]);
  for (let i = 1; i < raw.length; i++) at.push(at[i - 1] + hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const len = at[at.length - 1];
  return { len, raw, at(u: number): Pick<Spot, 'x' | 'y' | 'turn'> {
    const s = (((u % 1) + 1) % 1) * len; let lo = 0, hi = raw.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (at[m] <= s) lo = m; else hi = m; }
    const k = (s - at[lo]) / (at[hi] - at[lo] || 1), [ax, ay] = raw[lo], [bx, by] = raw[hi];
    return { x: ax + (bx - ax) * k, y: ay + (by - ay) * k, turn: Math.atan2(by - ay, bx - ax) };
  } };
}
export const CAR = 0.92;
/** How far a flipper has swung out, 0..1: a quick flick, a short hold, a lazy return. */
export function flick(t: number, period: number, phase = 0) { const u = (((t / period + phase) % 1) + 1) % 1 * period; return u < 0.11 ? soft(u / 0.11) : u < 0.35 ? 1 : u < 0.9 ? 1 - soft((u - 0.35) / 0.55) : 0; }
export const MILL_BLADES = 4, MILL_LEN = 1.5, MILL_AXIS = 1.62;

function colliders(t: Thing, floor: Height): Collider[] {
  const make = (at: (t: number) => Spot | null, kick = 0): Collider => ({ thing: t, at, kick });
  const fixed = (x: number, y: number, r: number, tall: number, kick = 0) => { const z = floor(x, y), s: Spot = { x, y, turn: 0, hx: 0, hy: 0, r, z0: z - 0.5, z1: z + tall }; return make(() => s, kick); };
  switch (t.kind) {
    case 'bumper': return [fixed(t.at[0], t.at[1], t.r ?? 0.42, 0.7, 5.2)];
    case 'bell': return [fixed(t.at[0], t.at[1], t.r ?? 0.34, 1.2, 1.6)];
    case 'post': return [fixed(t.at[0], t.at[1], t.r ?? 0.35, 0.9)];
    case 'block': { const z = floor(...t.at), s: Spot = { x: t.at[0], y: t.at[1], turn: rad(t.turn ?? 0), hx: t.size[0] / 2 - 0.06, hy: t.size[1] / 2 - 0.06, r: 0.06, z0: z - 0.5, z1: z + (t.tall ?? 0.6) }; return [make(() => s)]; }
    case 'slider': {
      const za = floor(...t.a), zb = floor(...t.b), r = t.r ?? 0.36;
      return [make((s) => { const k = sway(s, t.period, t.phase), z = za + (zb - za) * k; return { x: t.a[0] + (t.b[0] - t.a[0]) * k, y: t.a[1] + (t.b[1] - t.a[1]) * k, turn: 0, hx: 0, hy: 0, r, z0: z - 0.3, z1: z + 0.8 }; })];
    }
    case 'spinner': {
      const z = floor(...t.at), n = t.arms ?? 2, r = t.r ?? 0.13;
      return [fixed(t.at[0], t.at[1], 0.26, 0.7), ...Array.from({ length: n }, (_, i) => make((s) => { const a = t.speed * s + (t.phase ?? 0) * 2 * PI + (i / n) * 2 * PI, m = t.len / 2; return { x: t.at[0] + cos(a) * m, y: t.at[1] + sin(a) * m, turn: a, hx: m - r, hy: 0, r, z0: z - 0.1, z1: z + 0.45 }; }))];
    }
    case 'windmill': {
      // The tower stands on both sides of a gate; a blade sweeping past the bottom closes it.
      const z = floor(...t.at), d = rad(t.dir ?? 90), px = -sin(d), py = cos(d), gap = t.gap ?? 0.42, side = (k: number) => { const s: Spot = { x: t.at[0] + px * k * (gap + 0.4), y: t.at[1] + py * k * (gap + 0.4), turn: d, hx: 0.5, hy: 0.36, r: 0.04, z0: z - 0.5, z1: z + 1.9 }; return make(() => s); };
      const lintel: Spot = { x: t.at[0], y: t.at[1], turn: d, hx: 0.5, hy: gap, r: 0.02, z0: z + 0.75, z1: z + 1.9 };
      return [side(1), side(-1), make(() => lintel), ...Array.from({ length: MILL_BLADES }, (_, i) => make((s) => {
        let a = ((s / t.period + (t.phase ?? 0) + i) / MILL_BLADES) * 2 * PI; a = ((((a + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI;
        if (abs(a) > 0.75) return null;
        const reach = (MILL_AXIS - 0.24) / cos(a);
        if (reach > MILL_LEN) return null;
        const off = (MILL_AXIS - 0.24) * Math.tan(a);
        return { x: t.at[0] - cos(d) * 0.78 + px * off, y: t.at[1] - sin(d) * 0.78 + py * off, turn: d, hx: 0.02, hy: 0.14, r: 0.05, z0: z, z1: z + 0.6 };
      }))];
    }
    case 'popper': { const z = floor(...t.at), r = t.r ?? 0.4; return [make((s) => { const k = rise(s, t.period, t.phase, t.up); return k < 0.12 ? null : { x: t.at[0], y: t.at[1], turn: 0, hx: 0, hy: 0, r, z0: z - 0.5, z1: z - 0.05 + 0.8 * k }; })]; }
    case 'press': { const z = floor(...t.at); return [make((s) => { const k = rise(s, t.period, t.phase, t.up, 0.14); return k < 0.5 ? null : { x: t.at[0], y: t.at[1], turn: 0, hx: t.size[0] / 2 - 0.08, hy: t.size[1] / 2 - 0.08, r: 0.08, z0: z - 0.2, z1: z + 1.4 }; })]; }
    case 'pendulum': {
      const z = floor(...t.at), d = rad(t.dir ?? 0);
      return [make((s) => { const a = 1.05 * cos(2 * PI * (s / t.period + (t.phase ?? 0))), off = (sin(a) * t.swing) / sin(1.05), up = (1 - cos(a)) * 1.7; return up > 0.45 ? null : { x: t.at[0] + cos(d) * off, y: t.at[1] + sin(d) * off, turn: 0, hx: 0, hy: 0, r: 0.36, z0: z + up, z1: z + up + 0.75 }; })];
    }
    case 'orbit': {
      const z = floor(...t.at), n = t.n ?? 1;
      return Array.from({ length: n }, (_, i) => make((s) => { const a = 2 * PI * (s / t.period + (t.phase ?? 0) + i / n); return { x: t.at[0] + cos(a) * t.radius, y: t.at[1] + sin(a) * t.radius, turn: 0, hx: 0, hy: 0, r: t.r ?? 0.34, z0: z - 0.2, z1: z + 0.8 }; }));
    }
    case 'gate': { const z = floor(...t.at), s: Spot = { x: t.at[0], y: t.at[1], turn: rad(t.turn ?? 0), hx: t.size[0] / 2 - 0.06, hy: t.size[1] / 2 - 0.06, r: 0.06, z0: z - 0.5, z1: z + 1.5 }; return [{ ...make(() => s), by: mask(t.by) }]; }
    case 'train': {
      const way = lap(t.pts), n = t.cars ?? 3;
      return Array.from({ length: n }, (_, i) => make((s) => { const p = way.at(s / t.period + (t.phase ?? 0) - (i * CAR) / way.len), z = floor(p.x, p.y); return { ...p, hx: 0.26, hy: 0.1, r: 0.16, z0: z - 0.3, z1: z + 0.7 }; }));
    }
    case 'flipper': { const z = floor(...t.at); return [make((s) => { const a = rad(t.turn + t.swing * flick(s, t.period, t.phase)), m = t.len / 2; return { x: t.at[0] + cos(a) * m, y: t.at[1] + sin(a) * m, turn: a, hx: m, hy: 0, r: 0.15, z0: z - 0.1, z1: z + 0.5 }; })]; }
    case 'well': return t.core ? [fixed(t.at[0], t.at[1], t.core, t.core * 1.6)] : [];
    default: return [];
  }
}

function rails(t: Thing, floor: Height): Rail[] {
  const finish = (kind: Rail['kind'], raw: P3[], push: number): Rail => {
    let total = 0;
    const at = [0];
    for (let i = 1; i < raw.length; i++) at.push((total += hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1], raw[i][2] - raw[i - 1][2])));
    const n = max(8, Math.ceil(total / 0.06)), pts = new Float64Array((n + 1) * 3);
    for (let i = 0, j = 0; i <= n; i++) {
      const s = (total * i) / n;
      while (j < raw.length - 2 && at[j + 1] < s) j++;
      const k = min(1, (s - at[j]) / (at[j + 1] - at[j] || 1));
      for (let c = 0; c < 3; c++) pts[i * 3 + c] = raw[j][c] + (raw[j + 1][c] - raw[j][c]) * k;
    }
    const unit = (i: number, j: number): P => { const x = pts[j * 3] - pts[i * 3], y = pts[j * 3 + 1] - pts[i * 3 + 1], l = hypot(x, y) || 1; return [x / l, y / l]; };
    return { kind, pts, n, step: total / n, len: total, push, entry: raw[0], exit: raw[raw.length - 1], dir: unit(0, 3), out: unit(n - 3, n), thing: t };
  };
  if (t.kind === 'loop') {
    const [x, y] = t.at, z = floor(x, y) + BALL, r = t.r, s = t.shift ?? 0.62, d = rad(t.dir ?? 90), c = cos(d), n = sin(d), out: P3[] = [];
    const put = (f: number, side: number, h: number) => out.push([x + c * f + n * side, y + n * f - c * side, h]);
    const run = 0.9;
    put(-run, -s / 2, z);
    for (let i = 0; i <= 48; i++) { const a = (i / 48) * 2 * PI; put(sin(a) * r, -s / 2 + s * soft(i / 48), z + r * (1 - cos(a))); }
    put(run, s / 2, z);
    return [finish('loop', out, 0)];
  }
  if (t.kind === 'pipe') {
    // Catmull-Rom through the given points.
    const p = t.pts, out: P3[] = [], g = (i: number) => p[min(p.length - 1, max(0, i))];
    for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 12; k++) {
      const u = k / 12, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
      out.push([0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u ** 3)) as P3);
    }
    out.push(p[p.length - 1]);
    return [finish('pipe', out, t.push ?? 4)];
  }
  return [];
}

/** Launch speed for a flight from a to b that peaks `peak` above the higher end. */
export function lob(a: P3, b: P3, peak: number, g: number): P3 {
  const top = max(a[2], b[2]) + peak, up = sqrt(2 * g * (top - a[2])), time = up / g + sqrt((2 * (top - b[2])) / g);
  return [(b[0] - a[0]) / time, (b[1] - a[1]) / time, up];
}
