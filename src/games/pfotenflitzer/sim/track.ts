import { clamp, lerp, TAU } from '@kit/math';

/** Control point: x, z, height, half road width. Left out values carry over from the point before. */
export type Point = [x: number, z: number, y?: number, half?: number];
export const BRIDGE = 1, GAP = 2, ICE = 4, TUNNEL = 8, OPEN = 16;
export type ZoneKind = 'bridge' | 'gap' | 'ice' | 'tunnel' | 'open';
const BITS: Record<ZoneKind, number> = { bridge: BRIDGE, gap: GAP, ice: ICE, tunnel: TUNNEL, open: OPEN };

/** Places on a track are given as control point numbers with a fraction, so they move along when a point moves. */
export interface TrackDef {
  id: string;
  name: string;
  line: string;
  theme: ThemeId;
  /** 3 when left out. */
  laps?: number;
  points: Point[];
  /** Width of the rough strip next to the road. */
  shoulder?: number;
  zones?: [ZoneKind, number, number][];
  /** Side roads. They begin and end on the main road. */
  branches?: { from: number; to: number; points: Point[]; rough?: boolean; zones?: [ZoneKind, number, number][] }[];
  /** [where, sideways -1..1, half width] */
  ramps?: [number, number, number][];
  /** Boost arrows: [where, sideways -1..1] */
  pads?: [number, number][];
  /** Rows of item boxes. */
  boxes: number[];
  /** Coin lines: [from, to, sideways at the start, sideways at the end] */
  coins: [number, number, number, number][];
  /** Little walkers that cross the road: [where, how far -1..1, speed] */
  critters?: [number, number, number][];
}
export type ThemeId = 'wiese' | 'wald' | 'strand' | 'hafen' | 'naschi' | 'schnee' | 'laternen' | 'sterne' | 'zimmer' | 'riff' | 'vulkan';

/** Distance between two samples in metres, roughly. */
const STEP = 2;
/** Portrait screens are narrow, so roads are a little slimmer than drawn. */
const SLIM = 0.88;

export class Path {
  readonly n: number;
  readonly ds: number;
  readonly len: number;
  readonly x: Float32Array; readonly y: Float32Array; readonly z: Float32Array;
  /** Heading of the road: forward is (sin a, cos a), right is (-cos a, sin a). */
  readonly a: Float32Array;
  readonly half: Float32Array;
  readonly shoulder: Float32Array;
  /** Turn per metre, positive to the right. */
  readonly curve: Float32Array;
  /** Height gained per metre to the right. */
  readonly bank: Float32Array;
  readonly flags: Uint8Array;
  /** Best way through the bends, sideways in metres. */
  readonly line: Float32Array;
  readonly ramps: { s: number; lat: number; w: number }[] = [];
  /** For side roads: where they leave and join the main road, in metres. */
  from = 0; to = 0;
  private readonly at: Float32Array;

  constructor(points: Point[], readonly closed: boolean, shoulder: number, zones: [ZoneKind, number, number][] = [], readonly rough = false) {
    let y0 = 0, h0 = 7;
    const p = points.map(([x, z, y = y0, h = h0]) => { y0 = y; h0 = h; return [x, y, z, closed ? h * SLIM : h]; });
    const m = p.length, segments = closed ? m : m - 1, get = (i: number) => (closed ? p[((i % m) + m) % m] : p[clamp(i, 0, m - 1)]);
    const fine: number[][] = [], SUB = 40;
    for (let i = 0; i < segments; i++) for (let k = 0; k < SUB; k++) fine.push([...centripetal(get(i - 1), get(i), get(i + 1), get(i + 2), k / SUB), i + k / SUB]);
    fine.push(closed ? [...fine[0].slice(0, 4), m] : [...p[m - 1], m - 1]);
    const dist = [0];
    for (let i = 1; i < fine.length; i++) dist.push(dist[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][2] - fine[i - 1][2]));
    this.len = dist[dist.length - 1];
    const cells = Math.round(this.len / STEP), n = (this.n = closed ? cells : cells + 1);
    this.ds = this.len / cells;
    const make = () => new Float32Array(n);
    this.x = make(); this.y = make(); this.z = make(); this.a = make(); this.half = make(); this.shoulder = make().fill(shoulder); this.curve = make(); this.bank = make(); this.line = make(); this.at = make(); this.flags = new Uint8Array(n);
    for (let i = 0, j = 0; i < n; i++) {
      const s = i * this.ds;
      while (j < fine.length - 2 && dist[j + 1] < s) j++;
      const t = clamp((s - dist[j]) / (dist[j + 1] - dist[j] || 1)), a = fine[j], b = fine[j + 1];
      this.x[i] = lerp(a[0], b[0], t); this.y[i] = lerp(a[1], b[1], t); this.z[i] = lerp(a[2], b[2], t); this.half[i] = lerp(a[3], b[3], t); this.at[i] = lerp(a[4], b[4], t);
    }
    this.smooth(this.y, 3);
    for (let i = 0; i < n; i++) { const [p0, p1] = [this.idx(i - 1), this.idx(i + 1)]; this.a[i] = Math.atan2(this.x[p1] - this.x[p0], this.z[p1] - this.z[p0]); }
    for (let i = 0; i < n; i++) this.curve[i] = -wrap(this.a[this.idx(i + 1)] - this.a[this.idx(i - 1)]) / (2 * this.ds);
    this.smooth(this.curve, 3);
    // The outside of a bend is higher, like on a marble run.
    for (let i = 0; i < n; i++) this.bank[i] = clamp(-this.curve[i] * 2.2, -0.11, 0.11);
    this.smooth(this.bank, 6);
    for (const [kind, from, to] of zones) {
      for (let i = 0; i < n; i++) { const u = this.at[i]; if (from <= to ? u >= from && u <= to : u >= from || u <= to) this.flags[i] |= BITS[kind]; }
    }
    // Bridges have planks right up to the railing, so the way narrows towards them.
    for (let i = 0; i < n; i++) if (this.flags[i] & (BRIDGE | GAP | TUNNEL)) this.shoulder[i] = Math.min(shoulder, 0.9);
    this.smooth(this.shoulder, 5);
    this.relax();
  }

  idx(i: number) { return this.closed ? ((i % this.n) + this.n) % this.n : clamp(i, 0, this.n - 1); }
  wrapS(s: number) { return this.closed ? ((s % this.len) + this.len) % this.len : clamp(s, 0, this.len - 0.001); }

  /** Control point number to metres. */
  metres(u: number) {
    for (let i = 0; i < this.n - 1; i++) if (this.at[i + 1] >= u) return (i + clamp((u - this.at[i]) / (this.at[i + 1] - this.at[i] || 1))) * this.ds;
    return (this.n - 1) * this.ds;
  }

  private smooth(v: Float32Array, times: number) {
    for (let k = 0; k < times; k++) { const o = v.slice(); for (let i = 0; i < this.n; i++) v[i] = (o[this.idx(i - 1)] + o[i] * 2 + o[this.idx(i + 1)]) / 4; }
  }

  /** A rubber band pulled tight inside the road gives a good racing line. */
  private relax() {
    const { n, line } = this;
    for (let k = 0; k < 260; k++) for (let i = 0; i < n; i++) {
      const p = this.idx(i - 4), q = this.idx(i + 4), [px, pz] = this.point(p, line[p]), [qx, qz] = this.point(q, line[q]);
      const want = ((px + qx) / 2 - this.x[i]) * -Math.cos(this.a[i]) + ((pz + qz) / 2 - this.z[i]) * Math.sin(this.a[i]), room = this.half[i] - 2.4;
      line[i] = clamp(line[i] + (want - line[i]) * 0.5, -room, room);
    }
  }
  private point(i: number, lat: number): [number, number] { return [this.x[i] - Math.cos(this.a[i]) * lat, this.z[i] + Math.sin(this.a[i]) * lat]; }

  /** Value of a sample array at s, blended. */
  sample(v: Float32Array, s: number) {
    const f = this.wrapS(s) / this.ds, i = Math.floor(f);
    return lerp(v[this.idx(i)], v[this.idx(i + 1)], f - i);
  }
  heading(s: number) {
    const f = this.wrapS(s) / this.ds, i = Math.floor(f), a = this.a[this.idx(i)];
    return a + wrap(this.a[this.idx(i + 1)] - a) * (f - i);
  }
  flag(s: number) { return this.flags[this.idx(Math.round(this.wrapS(s) / this.ds))]; }

  /** World position of a place on the road. */
  place(s: number, lat: number): { x: number; y: number; z: number; a: number } {
    const a = this.heading(s);
    return { x: this.sample(this.x, s) - Math.cos(a) * lat, z: this.sample(this.z, s) + Math.sin(a) * lat, y: this.height(s, lat), a };
  }
  /** Road height without ramps. */
  height(s: number, lat: number) {
    const h = this.sample(this.half, s);
    return this.sample(this.y, s) + this.sample(this.bank, s) * clamp(lat, -h, h);
  }
  rampHeight(s: number, lat: number) {
    for (const r of this.ramps) { const d = s - r.s; if (d >= 0 && d <= RAMP_LEN && Math.abs(lat - r.lat) < r.w) return (d / RAMP_LEN) * RAMP_HIGH; }
    return 0;
  }

  /** Walks from the hint to the closest place on this road. */
  project(x: number, z: number, hint: number, out: { s: number; lat: number }) {
    let i = this.idx(Math.floor(this.wrapS(hint) / this.ds)), best = this.d2(i, x, z);
    for (let guard = 0; guard < 60; guard++) {
      const p = this.idx(i - 1), q = this.idx(i + 1), dp = this.d2(p, x, z), dq = this.d2(q, x, z);
      if (dp < best && dp <= dq) { i = p; best = dp; } else if (dq < best) { i = q; best = dq; } else break;
    }
    const along = (k: number) => (x - this.x[k]) * Math.sin(this.a[k]) + (z - this.z[k]) * Math.cos(this.a[k]);
    let f = along(i);
    if (f < 0 && (this.closed || i > 0)) { i = this.idx(i - 1); f = along(i); }
    // Between two samples, share the distance by how far each one is, so bends stay smooth.
    const j = this.idx(i + 1), g = -along(j), t = i === j ? 0 : clamp(f / (f + g || 1)), a = this.a[i] + wrap(this.a[j] - this.a[i]) * t;
    const cx = lerp(this.x[i], this.x[j], t), cz = lerp(this.z[i], this.z[j], t);
    out.s = this.wrapS((i + t) * this.ds);
    out.lat = (x - cx) * -Math.cos(a) + (z - cz) * Math.sin(a);
    return out;
  }
  private d2(i: number, x: number, z: number) { return (this.x[i] - x) ** 2 + (this.z[i] - z) ** 2; }
}
export const RAMP_LEN = 7, RAMP_HIGH = 1.7;

export const wrap = (a: number) => a - TAU * Math.round(a / TAU);

/** Catmull-Rom that neither loops nor overshoots when points sit unevenly. */
function centripetal(a: number[], b: number[], c: number[], d: number[], t: number): number[] {
  const gap = (p: number[], q: number[]) => Math.max(1e-3, Math.sqrt(Math.hypot(p[0] - q[0], p[2] - q[2])));
  const t1 = gap(a, b), t2 = t1 + gap(b, c), t3 = t2 + gap(c, d), u = lerp(t1, t2, t);
  return b.map((_, k) => {
    const A1 = lerp(a[k], b[k], u / t1), A2 = lerp(b[k], c[k], (u - t1) / (t2 - t1)), A3 = lerp(c[k], d[k], (u - t2) / (t3 - t2));
    if (k === 3) return lerp(b[k], c[k], t);
    return lerp(lerp(A1, A2, u / t2), lerp(A2, A3, (u - t1) / (t3 - t1)), (u - t1) / (t2 - t1));
  });
}

export interface Critter { s: number; reach: number; speed: number }
export interface Track {
  def: TrackDef;
  mirror: boolean;
  main: Path;
  /** paths[0] is the main road. */
  paths: Path[];
  pads: { path: number; s: number; lat: number }[];
  boxes: { s: number; lat: number }[];
  coins: { path: number; s: number; lat: number }[];
  critters: Critter[];
  /** Rain on the road. */
  wet?: boolean;
}

export function buildTrack(def: TrackDef, mirror = false): Track {
  const m = mirror ? -1 : 1, flip = (p: Point[]): Point[] => p.map(([x, ...r]) => [x * m, ...r] as Point), shoulder = def.shoulder ?? 4;
  const main = new Path(flip(def.points), true, shoulder, def.zones);
  const paths = [main];
  for (const b of def.branches ?? []) {
    const s0 = main.metres(b.from), s1 = main.metres(b.to), a = main.place(s0, 0), z = main.place(s1, 0);
    const p = new Path([[a.x, a.z, a.y, b.points[0][3] ?? 4], ...flip(b.points), [z.x, z.z, z.y]], false, 2, b.zones, b.rough);
    p.from = s0; p.to = s1 < s0 ? s1 + main.len : s1;
    // Near the main road the side road takes over its height, so nobody trips at the fork.
    const at = { s: 0, lat: 0 };
    for (let i = 0; i < p.n; i++) { main.project(p.x[i], p.z[i], main.wrapS(lerp(p.from, p.to, i / p.n)), at); const k = clamp((Math.abs(at.lat) - main.sample(main.half, at.s) - shoulder) / 9); p.y[i] = lerp(main.height(at.s, at.lat), p.y[i], k * k * (3 - 2 * k)); }
    paths.push(p);
  }
  for (const [u, lat, w] of def.ramps ?? []) { const s = main.metres(u), h = main.sample(main.half, s); main.ramps.push({ s, lat: lat * m * (h - w), w }); }
  const coins: Track['coins'] = [];
  for (const [u0, u1, l0, l1] of def.coins) {
    const s0 = main.metres(u0), s1 = main.metres(u1), n = Math.max(2, Math.round((s1 - s0) / 5) + 1);
    for (let i = 0; i < n; i++) { const t = i / (n - 1), s = lerp(s0, s1, t); coins.push({ path: 0, s, lat: lerp(l0, l1, t) * m * (main.sample(main.half, s) - 1.6) }); }
  }
  // Side roads always pay off a little.
  paths.forEach((p, i) => { if (i) for (let s = p.len * 0.4; s <= p.len * 0.6 + 0.1; s += 5) if (!(p.flag(s) & GAP)) coins.push({ path: i, s, lat: 0 }); });
  const boxes = def.boxes.flatMap((u) => { const s = main.metres(u), h = main.sample(main.half, s) - 1.7, n = h > 6 ? 5 : 4; return Array.from({ length: n }, (_, i) => ({ s, lat: lerp(-h, h, i / (n - 1)) })); });
  return {
    def, mirror, main, paths, boxes, coins,
    pads: (def.pads ?? []).map(([u, lat]) => { const s = main.metres(u); return { path: 0, s, lat: lat * m * (main.sample(main.half, s) - 2) }; }),
    critters: (def.critters ?? []).map(([u, reach, speed]) => ({ s: main.metres(u), reach: reach * (main.sample(main.half, main.metres(u)) + 1), speed })),
  };
}
