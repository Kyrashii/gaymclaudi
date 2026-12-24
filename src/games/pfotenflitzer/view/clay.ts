import { BufferAttribute, BufferGeometry, Euler, Matrix4, Quaternion, Vector3 } from 'three';

export type V3 = [number, number, number];
export type Rgb = [number, number, number];
/** One colour, or a colour per place in the shape's own space. */
export type Paint = string | ((x: number, y: number, z: number) => string);
const seen = new Map<string, Rgb>();
export function rgb(hex: string): Rgb {
  let c = seen.get(hex);
  if (!c) { const n = parseInt(hex.slice(1), 16); seen.set(hex, (c = [n >> 16, (n >> 8) & 255, n & 255])); }
  return c;
}
export const mixHex = (a: string, b: string, t: number) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

interface Shape { p: number[]; n: number[]; i: number[] }
const shapes = new Map<string, Shape>();
const memo = (key: string, make: () => Shape) => { let s = shapes.get(key); if (!s) shapes.set(key, (s = make())); return s; };

/** Grid of points wrapped to a surface; `f` gives position and normal. */
function patch(u: number, v: number, f: (a: number, b: number) => [V3, V3]): Shape {
  const s: Shape = { p: [], n: [], i: [] };
  for (let j = 0; j <= v; j++) for (let i = 0; i <= u; i++) { const [p, n] = f(i / u, j / v); s.p.push(...p); s.n.push(...n); }
  for (let j = 0; j < v; j++) for (let i = 0; i < u; i++) { const a = j * (u + 1) + i, b = a + u + 1; s.i.push(a, b, a + 1, b, b + 1, a + 1); }
  return s;
}
const { sin, cos, PI, hypot, abs, sign, max, min } = Math;
const sphere = (u: number, v: number) => memo(`s${u},${v}`, () => patch(u, v, (a, b) => { const t = a * PI * 2, q = b * PI, n: V3 = [sin(q) * sin(t), cos(q), sin(q) * cos(t)]; return [n, n]; }));

/** A pile of coloured shapes that ends up as one mesh, so a whole village costs one draw call. */
export class Clay {
  private p: number[] = []; private n: number[] = []; private c: number[] = []; private i: number[] = [];
  private stack: Matrix4[] = [new Matrix4()];
  /** How much the next shapes shine on their own, 0..1. */
  glow = 0;
  /** How much the next shapes move in the wind, 0..1. */
  sway = 0;
  /** Level of detail for round shapes. */
  detail = 1;
  get size() { return this.p.length / 3; }
  get empty() { return !this.i.length; }

  private get m() { return this.stack[this.stack.length - 1]; }
  /** Draws inside a moved, turned and scaled space. */
  at(pos: V3, draw: () => void, turn: V3 = [0, 0, 0], scale: number | V3 = 1) {
    const s = typeof scale === 'number' ? new Vector3(scale, scale, scale) : new Vector3(...scale);
    this.stack.push(this.m.clone().multiply(new Matrix4().compose(new Vector3(...pos), new Quaternion().setFromEuler(new Euler(turn[0], turn[1], turn[2], 'YXZ')), s)));
    draw();
    this.stack.pop();
    return this;
  }
  both(draw: (side: 1 | -1) => void) { draw(1); draw(-1); }

  add(s: Shape, paint: Paint, at: V3 = [0, 0, 0], scale: V3 = [1, 1, 1], turn?: V3) {
    const base = this.size, m = this.m.clone().multiply(new Matrix4().compose(new Vector3(...at), turn ? new Quaternion().setFromEuler(new Euler(turn[0], turn[1], turn[2], 'YXZ')) : new Quaternion(), new Vector3(...scale)));
    const v = new Vector3(), nm = m.clone().invert().transpose(), flip = m.determinant() < 0, fixed = typeof paint === 'string' ? rgb(paint) : null;
    for (let k = 0; k < s.p.length; k += 3) {
      const c = fixed ?? rgb((paint as Exclude<Paint, string>)(s.p[k] * scale[0], s.p[k + 1] * scale[1], s.p[k + 2] * scale[2]));
      v.set(s.p[k], s.p[k + 1], s.p[k + 2]).applyMatrix4(m); this.p.push(v.x, v.y, v.z);
      v.set(s.n[k], s.n[k + 1], s.n[k + 2]).transformDirection(nm); this.n.push(v.x * 127, v.y * 127, v.z * 127, this.sway * 127);
      this.c.push(c[0], c[1], c[2], this.glow * 255);
    }
    for (let k = 0; k < s.i.length; k += 3) this.i.push(base + s.i[k], base + s.i[k + (flip ? 2 : 1)], base + s.i[k + (flip ? 1 : 2)]);
    return this;
  }

  ball(r: number | V3, paint: Paint, at: V3 = [0, 0, 0], turn?: V3, fine = 1) {
    const s: V3 = typeof r === 'number' ? [r, r, r] : r, d = this.detail * fine, u = max(5, Math.round((8 + min(12, max(...s) * 12)) * d));
    return this.add(sphere(u, max(3, Math.round(u * 0.6))), paint, at, s, turn);
  }
  /** Stands on `at`. */
  tube(r0: number, r1: number, h: number, paint: Paint, at: V3 = [0, 0, 0], turn?: V3, sides = Math.round(12 * this.detail)) {
    const e = 0.0001;
    return this.lathe([[0, 0], [r0 - e, 0], [r0, 0], [r1, h], [r1 - e, h], [0, h]], paint, at, turn, max(5, sides));
  }
  /** Profile of [radius, height] spun around y. Points that sit close together make an edge. */
  lathe(q: [number, number][], paint: Paint, at: V3 = [0, 0, 0], turn?: V3, sides = Math.round(14 * this.detail)) {
    const s: Shape = { p: [], n: [], i: [] };
    for (let j = 0; j < q.length - 1; j++) {
      const [r0, y0] = q[j], [r1, y1] = q[j + 1], l = hypot(r1 - r0, y1 - y0);
      if (l < 0.001) continue;
      const nr = (y1 - y0) / l, ny = -(r1 - r0) / l, base = s.p.length / 3;
      // Smooth where neighbours continue the curve, hard where they do not.
      const soft = (k: number): [number, number] => { const a = q[k], b = q[k + 1]; if (!a || !b) return [nr, ny]; const m = hypot(b[0] - a[0], b[1] - a[1]); if (m < 0.001) return [nr, ny]; const x = (b[1] - a[1]) / m, y = -(b[0] - a[0]) / m; if (x * nr + y * ny < 0.6) return [nr, ny]; const g = hypot(x + nr, y + ny); return [(x + nr) / g, (y + ny) / g]; };
      const n0 = soft(j - 1), n1 = soft(j + 1);
      for (let i = 0; i <= sides; i++) { const t = (i / sides) * PI * 2, x = sin(t), z = cos(t); s.p.push(x * r0, y0, z * r0, x * r1, y1, z * r1); s.n.push(x * n0[0], n0[1], z * n0[0], x * n1[0], n1[1], z * n1[0]); }
      for (let i = 0; i < sides; i++) { const a = base + i * 2; if (r0 > 0.001) s.i.push(a, a + 2, a + 1); if (r1 > 0.001) s.i.push(a + 1, a + 2, a + 3); }
    }
    return this.add(s, paint, at, [1, 1, 1], turn);
  }
  /** Box with round edges, centred. */
  box(w: number, h: number, d: number, paint: Paint, at: V3 = [0, 0, 0], turn?: V3, r = min(w, h, d) * 0.22) {
    // Small things in the scenery get six plain sides whose normals bend at the corners; that looks round enough.
    const level = this.detail >= 1 ? 6 : this.detail >= 0.75 ? 4 : 2;
    const s = memo(`b${level},${[w, h, d, r].map((x) => x.toFixed(2))}`, () => {
      const out: Shape = { p: [], n: [], i: [] }, half: V3 = [w / 2, h / 2, d / 2], marks = (k: number) => (level === 6 ? [-half[k], -half[k] + r * 0.45, -half[k] + r, half[k] - r, half[k] - r * 0.45, half[k]] : level === 4 ? [-half[k], -half[k] + r, half[k] - r, half[k]] : [-half[k], half[k]]);
      for (let ax = 0; ax < 3; ax++) for (const sd of [-1, 1]) {
        const b = (ax + 1) % 3, c = (ax + 2) % 3, mb = marks(b), mc = marks(c), base = out.p.length / 3;
        for (const y of mc) for (const x of mb) {
          const q: V3 = [0, 0, 0]; q[ax] = half[ax] * sd; q[b] = x; q[c] = y;
          if (level === 2) { const e = q.map((v, k) => (k === ax ? sd : sign(v) * 0.42)) as V3, l = hypot(...e); out.p.push(...q); out.n.push(e[0] / l, e[1] / l, e[2] / l); continue; }
          const core = q.map((v, k) => sign(v) * min(abs(v), half[k] - r)) as V3, e = q.map((v, k) => v - core[k]) as V3, l = hypot(...e) || 1;
          for (let k = 0; k < 3; k++) { out.p.push(core[k] + (e[k] / l) * r); out.n.push(e[k] / l); }
        }
        for (let j = 0; j < level - 1; j++) for (let i = 0; i < level - 1; i++) { const a = base + j * level + i, b = a + level; if (sd > 0) out.i.push(a, a + 1, b, a + 1, b + 1, b); else out.i.push(a, b, a + 1, a + 1, b, b + 1); }
      }
      return out;
    });
    return this.add(s, paint, at, [1, 1, 1], turn);
  }
  ring(R: number, r: number, paint: Paint, at: V3 = [0, 0, 0], turn?: V3, arc = 1, sides = Math.round(18 * this.detail)) {
    const s = memo(`r${R},${r},${arc},${sides}`, () => patch(max(6, Math.round(sides * max(0.4, arc))), max(5, Math.round(7 * this.detail)), (a, b) => { const t = a * PI * 2 * arc, q = -b * PI * 2, n: V3 = [cos(q) * cos(t), sin(q), cos(q) * sin(t)]; return [[(R + r * cos(q)) * cos(t), r * sin(q), (R + r * cos(q)) * sin(t)], n]; }));
    return this.add(s, paint, at, [1, 1, 1], turn);
  }
  /** Round pipe along points; the radius may change on the way. */
  pipe(points: V3[], r: number | ((t: number) => number), paint: Paint, sides = Math.round(8 * this.detail), caps = true) {
    const v = points.map((p) => new Vector3(...p)), R = typeof r === 'number' ? () => r : r, up = new Vector3(0.31, 0.9, 0.2).normalize(), s: Shape = { p: [], n: [], i: [] }, m = max(5, sides);
    v.forEach((q, j) => {
      const f = (v[j + 1] ?? q).clone().sub(v[j - 1] ?? q).normalize(), a = f.clone().cross(up).normalize(), b = a.clone().cross(f), rr = R(j / (v.length - 1));
      for (let i = 0; i <= m; i++) { const t = (i / m) * PI * 2, n = a.clone().multiplyScalar(cos(t)).addScaledVector(b, sin(t)); s.n.push(n.x, n.y, n.z); s.p.push(q.x + n.x * rr, q.y + n.y * rr, q.z + n.z * rr); }
    });
    for (let j = 0; j < v.length - 1; j++) for (let i = 0; i < m; i++) { const a = j * (m + 1) + i, b = a + m + 1; s.i.push(a, b, a + 1, b, b + 1, a + 1); }
    this.add(s, paint);
    const cap = (k: number) => { const q = R(k ? 1 : 0); if (q > 0.06) this.ball(q * 0.995, paint, points[k ? points.length - 1 : 0], undefined, q < 0.3 ? 0.5 : 1); };
    if (caps) { cap(0); cap(1); }
    return this;
  }
  /** Flat outline with a thickness, centred on z. */
  cookie(o: [number, number][], depth: number, paint: Paint, at: V3 = [0, 0, 0], turn?: V3) {
    const s: Shape = { p: [], n: [], i: [] }, h = depth / 2, N = o.length;
    let cx = 0, cy = 0; for (const [x, y] of o) { cx += x / N; cy += y / N; }
    for (const sd of [1, -1]) {
      const b = s.p.length / 3; s.p.push(cx, cy, h * sd * 1.25); s.n.push(0, 0, sd);
      o.forEach(([x, y], k) => { const l = hypot(x - cx, y - cy) || 1; s.p.push(x, y, h * sd); s.n.push(((x - cx) / l) * 0.35, ((y - cy) / l) * 0.35, sd * 0.93); const a = b + 1 + k, c = b + 1 + ((k + 1) % N); if (sd > 0) s.i.push(b, a, c); else s.i.push(b, c, a); });
    }
    o.forEach(([x, y], k) => { const [u, v] = o[(k + 1) % N], l = hypot(u - x, v - y) || 1, nx = (v - y) / l, ny = -(u - x) / l, b = s.p.length / 3; s.p.push(x, y, h, u, v, h, u, v, -h, x, y, -h); for (let q = 0; q < 4; q++) s.n.push(nx, ny, 0); s.i.push(b, b + 2, b + 1, b, b + 3, b + 2); });
    return this.add(s, paint, at, [1, 1, 1], turn);
  }
  /** Raw surface, for roads and terrain. */
  mesh(s: Shape, paint: Paint) { return this.add(s, paint); }

  /** Darkens everything between two heights towards the bottom, like light that does not reach the ground. */
  ground(y0: number, y1: number, k = 0.3, from = 0) {
    for (let v = from; v < this.size; v++) { const t = min(1, max(0, (this.p[v * 3 + 1] - y0) / (y1 - y0))), f = 1 - k * (1 - t) ** 1.5; if (this.c[v * 4 + 3] < 100) { this.c[v * 4] *= f; this.c[v * 4 + 1] *= f * 0.99; this.c[v * 4 + 2] *= f + (1 - f) * 0.25; } }
    return this;
  }

  build() {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('dir', new BufferAttribute(new Int8Array(this.n), 4, true));
    g.setAttribute('color', new BufferAttribute(new Uint8Array(this.c), 4, true));
    g.setIndex(new BufferAttribute(this.size > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1));
    g.computeBoundingSphere();
    return g;
  }
}

export const starOutline = (n: number, r0: number, r1: number, turn = PI / 2): [number, number][] => Array.from({ length: n * 2 }, (_, i) => { const r = i % 2 ? r1 : r0, a = turn + (i * PI) / n; return [cos(a) * r, sin(a) * r]; });
