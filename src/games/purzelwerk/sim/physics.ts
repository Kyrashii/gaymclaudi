import { cos, len, sin } from './trig';

/** A small rigid-body engine: circles and convex polygons, sequential impulses at 240 Hz. Same input, same result, everywhere. */
export const SUB = 4;
const H = 1 / 60 / SUB, PASSES = 7, SLOP = 0.012, REACH = 0.06, G = -14;

export interface Shape {
  id: number; body: Body;
  /** Circle radius; 0 for polygons. */
  r: number;
  /** Polygon corners, counter-clockwise, or the centre of the circle. Local, and as `w` in the world. */
  p: number[]; w: number[];
  /** Outward normals of the polygon's sides, in the world. */
  n: number[];
  friction: number; bounce: number;
  /** Speed of the surface along the outline, for belts. */
  belt: number;
  box: [number, number, number, number];
}
export class Body {
  x = 0; y = 0; a = 0; c = 1; s = 0; vx = 0; vy = 0; w = 0;
  /** Inverse mass and inertia; 0 does not give way. */
  im = 0; ii = 0;
  gravity = 1; drag = 0; roll = 0;
  /** Angle limits, for seesaws. */
  lo = -Infinity; hi = Infinity;
  shapes: Shape[] = [];
  on = true;
  constructor(readonly tag: string, readonly item: number) {}
  place(x: number, y: number, a = this.a) { this.x = x; this.y = y; this.a = a; this.c = cos(a); this.s = sin(a); for (const s of this.shapes) update(s); }
}
/** Holds a body at most `length` away from a point. */
export interface Rope { body: Body; lx: number; ly: number; x: number; y: number; length: number; on: boolean; acc: number }
export interface Hit { a: Shape; b: Shape; nx: number; ny: number; x: number; y: number; /** Speed of the two towards each other. */ speed: number; depth: number }
interface Contact { a: Shape; b: Shape; key: number; nx: number; ny: number; x: number; y: number; sep: number; jn: number; jt: number; mn: number; mt: number; rax: number; ray: number; rbx: number; rby: number; back: number; mu: number; belt: number }

function update(s: Shape) {
  const { x, y, c, s: sn } = s.body;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < s.p.length; i += 2) {
    const wx = (s.w[i] = x + c * s.p[i] - sn * s.p[i + 1]), wy = (s.w[i + 1] = y + sn * s.p[i] + c * s.p[i + 1]);
    if (wx < x0) x0 = wx; if (wx > x1) x1 = wx; if (wy < y0) y0 = wy; if (wy > y1) y1 = wy;
  }
  const b = s.box; b[0] = x0 - s.r; b[1] = y0 - s.r; b[2] = x1 + s.r; b[3] = y1 + s.r;
  if (s.r) return;
  const n = s.w.length;
  for (let i = 0; i < n; i += 2) {
    const j = (i + 2) % n, ex = s.w[j] - s.w[i], ey = s.w[j + 1] - s.w[i + 1], l = len(ex, ey);
    s.n[i] = ey / l; s.n[i + 1] = -ex / l;
  }
}

/** Points of touch, normal from a to b. */
type Found = { nx: number; ny: number; x: number; y: number; sep: number };
const out: Found[] = [];
function circles(a: Shape, b: Shape) {
  let dx = b.w[0] - a.w[0], dy = b.w[1] - a.w[1]; const d = len(dx, dy), sep = d - a.r - b.r;
  if (sep > REACH) return;
  if (d > 1e-9) { dx /= d; dy /= d; } else { dx = 0; dy = 1; }
  out.push({ nx: dx, ny: dy, x: a.w[0] + dx * (a.r + sep / 2), y: a.w[1] + dy * (a.r + sep / 2), sep });
}
function polyCircle(p: Shape, c: Shape, flip: boolean) {
  const n = p.w.length, cx = c.w[0], cy = c.w[1]; let best = -Infinity, at = 0;
  for (let i = 0; i < n; i += 2) { const d = (cx - p.w[i]) * p.n[i] + (cy - p.w[i + 1]) * p.n[i + 1]; if (d > best) { best = d; at = i; } }
  if (best > c.r + REACH) return;
  const j = (at + 2) % n, ax = p.w[at], ay = p.w[at + 1], bx = p.w[j], by = p.w[j + 1];
  let nx = p.n[at], ny = p.n[at + 1], sep = best - c.r;
  if (best > 1e-9) {
    const u = (cx - ax) * (bx - ax) + (cy - ay) * (by - ay), v = (cx - bx) * (ax - bx) + (cy - by) * (ay - by);
    if (u <= 0 || v <= 0) { const qx = u <= 0 ? ax : bx, qy = u <= 0 ? ay : by, d = len(cx - qx, cy - qy); if (d - c.r > REACH) return; if (d > 1e-9) { nx = (cx - qx) / d; ny = (cy - qy) / d; sep = d - c.r; } }
  }
  const x = cx - nx * (c.r + sep / 2), y = cy - ny * (c.r + sep / 2);
  out.push(flip ? { nx: -nx, ny: -ny, x, y, sep } : { nx, ny, x, y, sep });
}
function gap(a: Shape, b: Shape): [number, number] {
  let best = -Infinity, at = 0;
  for (let i = 0; i < a.w.length; i += 2) {
    let low = Infinity;
    for (let j = 0; j < b.w.length; j += 2) { const d = (b.w[j] - a.w[i]) * a.n[i] + (b.w[j + 1] - a.w[i + 1]) * a.n[i + 1]; if (d < low) low = d; }
    if (low > best) { best = low; at = i; }
  }
  return [best, at];
}
function polys(a: Shape, b: Shape) {
  const [da, ea] = gap(a, b); if (da > REACH) return;
  const [db, eb] = gap(b, a); if (db > REACH) return;
  const flip = db > da + 0.001, r = flip ? b : a, o = flip ? a : b, e = flip ? eb : ea, nx = r.n[e], ny = r.n[e + 1], n = r.w.length, m = o.w.length;
  let k = 0, low = Infinity;
  for (let i = 0; i < m; i += 2) { const d = o.n[i] * nx + o.n[i + 1] * ny; if (d < low) { low = d; k = i; } }
  const f = (e + 2) % n, g = (k + 2) % m, tx = -ny, ty = nx, lo = r.w[e] * tx + r.w[e + 1] * ty, hi = r.w[f] * tx + r.w[f + 1] * ty;
  let px = o.w[k], py = o.w[k + 1], qx = o.w[g], qy = o.w[g + 1];
  const clip = (lim: number, sign: number) => {
    const u = (px * tx + py * ty - lim) * sign, v = (qx * tx + qy * ty - lim) * sign;
    if (u < 0 && v < 0) return false;
    if (u < 0) { const t = u / (u - v); px += (qx - px) * t; py += (qy - py) * t; } else if (v < 0) { const t = v / (v - u); qx += (px - qx) * t; qy += (py - qy) * t; }
    return true;
  };
  if (!clip(Math.min(lo, hi), 1) || !clip(Math.max(lo, hi), -1)) return;
  for (let i = 0; i < 2; i++) {
    const x = i ? qx : px, y = i ? qy : py, sep = (x - r.w[e]) * nx + (y - r.w[e + 1]) * ny;
    if (sep < REACH) out.push({ nx: flip ? -nx : nx, ny: flip ? -ny : ny, x: x - (nx * sep) / 2, y: y - (ny * sep) / 2, sep });
  }
}
function touch(a: Shape, b: Shape) {
  out.length = 0;
  if (a.r) { if (b.r) circles(a, b); else polyCircle(b, a, true); } else if (b.r) polyCircle(a, b, false); else polys(a, b);
  return out;
}
/** How deep two shapes sink into each other, 0 when they do not. */
export function overlap(a: Shape, b: Shape) { let d = 0; for (const f of touch(a, b)) d = Math.max(d, -f.sep); return d; }

/** Last step's contact at the same spot. Side numbers would jump whenever two sides are equally close, places do not. */
function nearest(list: Contact[] | undefined, f: Found) {
  let best: Contact | undefined, d = 0.02;
  if (list) for (const c of list) { const e = (c.x - f.x) * (c.x - f.x) + (c.y - f.y) * (c.y - f.y); if (e < d) { d = e; best = c; } }
  return best;
}

export class Physics {
  bodies: Body[] = []; ropes: Rope[] = []; hits: Hit[] = [];
  private contacts: Contact[] = []; private old = new Map<number, Contact[]>(); private ids = 0;

  body(tag: string, item: number, x: number, y: number, a = 0) { const b = new Body(tag, item); b.x = x; b.y = y; b.a = a; b.c = cos(a); b.s = sin(a); this.bodies.push(b); return b; }
  private shape(b: Body, r: number, p: number[], o: { friction?: number; bounce?: number; belt?: number }) {
    const s: Shape = { id: this.ids++, body: b, r, p, w: p.slice(), n: r ? [] : p.slice(), friction: o.friction ?? 0.6, bounce: o.bounce ?? 0.15, belt: o.belt ?? 0, box: [0, 0, 0, 0] };
    b.shapes.push(s); update(s); return s;
  }
  circle(b: Body, x: number, y: number, r: number, o = {}) { return this.shape(b, r, [x, y], o); }
  poly(b: Body, p: number[], o = {}) { return this.shape(b, 0, p, o); }
  rect(b: Body, x: number, y: number, hw: number, hh: number, o = {}) { return this.shape(b, 0, [x - hw, y - hh, x + hw, y - hh, x + hw, y + hh, x - hw, y + hh], o); }

  /** One sub-step. `forces` runs after gravity, `touched` after contacts are known and before they are solved. */
  step(forces: (h: number) => void, touched: () => void) {
    for (const b of this.bodies) if (b.on && b.im) { b.vy += G * b.gravity * H; if (b.drag) { const k = 1 - b.drag * H; b.vx *= k; b.vy *= k; } }
    for (const b of this.bodies) if (b.on && b.ii && b.roll) b.w *= 1 - b.roll * H;
    forces(H);
    this.find(); touched();
    for (const c of this.contacts) this.push(c, c.nx * c.jn - c.ny * c.jt, c.ny * c.jn + c.nx * c.jt);
    for (const r of this.ropes) if (r.on) r.acc = 0;
    for (let i = 0; i < PASSES; i++) this.solve(true);
    for (const b of this.bodies) if (b.on && (b.im || b.ii)) b.place(b.x + (b.im ? b.vx * H : 0), b.y + (b.im ? b.vy * H : 0), b.a + b.w * H);
    // Once more without the push that parts overlapping bodies, or that push would stay in them as speed.
    this.solve(false);
  }

  private find() {
    const { bodies, old } = this; old.clear(); for (const c of this.contacts) { const l = old.get(c.key); if (l) l.push(c); else old.set(c.key, [c]); }
    this.contacts = []; this.hits.length = 0;
    for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
      const p = bodies[i], q = bodies[j]; if (!p.on || !q.on || (!p.im && !q.im && !p.ii && !q.ii) || (!p.im && !q.im)) continue;
      for (const a of p.shapes) for (const b of q.shapes) {
        if (a.box[0] > b.box[2] + REACH || b.box[0] > a.box[2] + REACH || a.box[1] > b.box[3] + REACH || b.box[1] > a.box[3] + REACH) continue;
        for (const f of touch(a, b)) {
          const key = a.id * 4096 + b.id, was = nearest(old.get(key), f), rax = f.x - p.x, ray = f.y - p.y, rbx = f.x - q.x, rby = f.y - q.y;
          const na = rax * f.ny - ray * f.nx, nb = rbx * f.ny - rby * f.nx, ta = rax * f.nx + ray * f.ny, tb = rbx * f.nx + rby * f.ny, m = p.im + q.im;
          const vn = (q.vx - q.w * rby - p.vx + p.w * ray) * f.nx + (q.vy + q.w * rbx - p.vy - p.w * rax) * f.ny, e = Math.max(a.bounce, b.bounce);
          this.contacts.push({ a, b, key, nx: f.nx, ny: f.ny, x: f.x, y: f.y, sep: f.sep, jn: was ? was.jn : 0, jt: was ? was.jt : 0, mn: 1 / (m + na * na * p.ii + nb * nb * q.ii), mt: 1 / (m + ta * ta * p.ii + tb * tb * q.ii), rax, ray, rbx, rby, back: vn < -1.2 && f.sep < 0.02 ? -vn * e : 0, mu: Math.sqrt(a.friction * b.friction), belt: a.belt + b.belt });
          if (f.sep < 0.015) this.hits.push({ a, b, nx: f.nx, ny: f.ny, x: f.x, y: f.y, speed: -vn, depth: -f.sep });
        }
      }
    }
  }
  /** Drops every contact of a body that a rule has just moved or thrown. */
  forget(b: Body) { this.contacts = this.contacts.filter((c) => c.a.body !== b && c.b.body !== b); }

  private push(c: Contact, ix: number, iy: number) {
    const p = c.a.body, q = c.b.body;
    p.vx -= ix * p.im; p.vy -= iy * p.im; p.w -= (c.rax * iy - c.ray * ix) * p.ii;
    q.vx += ix * q.im; q.vy += iy * q.im; q.w += (c.rbx * iy - c.rby * ix) * q.ii;
  }
  private solve(bias: boolean) {
    for (const r of this.ropes) {
      const b = r.body; if (!r.on || !b.on || !b.im) continue;
      const ax = b.c * r.lx - b.s * r.ly, ay = b.s * r.lx + b.c * r.ly; let dx = b.x + ax - r.x, dy = b.y + ay - r.y; const d = len(dx, dy);
      if (d < r.length - 0.01) continue;
      dx /= d; dy /= d; const k = ax * dy - ay * dx, v = (b.vx - b.w * ay) * dx + (b.vy + b.w * ax) * dy, want = r.acc - (v + (bias ? (Math.max(0, d - r.length) * 0.2) / H : 0)) / (b.im + k * k * b.ii), acc = Math.min(0, want), j = acc - r.acc; r.acc = acc;
      b.vx += dx * j * b.im; b.vy += dy * j * b.im; b.w += k * j * b.ii;
    }
    for (const b of this.bodies) if (b.ii && b.on) { if (b.a <= b.lo && b.w < 0) b.w = Math.min(0, bias ? (b.lo - b.a) * 0.2 / H : 0); if (b.a >= b.hi && b.w > 0) b.w = Math.max(0, bias ? (b.hi - b.a) * 0.2 / H : 0); }
    for (const c of this.contacts) {
      const p = c.a.body, q = c.b.body, { nx, ny } = c;
      let vx = q.vx - q.w * c.rby - p.vx + p.w * c.ray, vy = q.vy + q.w * c.rbx - p.vy - p.w * c.rax;
      const vt = -vx * ny + vy * nx + c.belt, most = c.mu * c.jn, jt = Math.max(-most, Math.min(most, c.jt - vt * c.mt)), dt = jt - c.jt; c.jt = jt;
      this.push(c, -ny * dt, nx * dt);
      vx = q.vx - q.w * c.rby - p.vx + p.w * c.ray; vy = q.vy + q.w * c.rbx - p.vy - p.w * c.rax;
      const vn = vx * nx + vy * ny, extra = c.sep > 0 ? c.sep / H : bias ? Math.max(-4, (0.15 * Math.min(0, c.sep + SLOP)) / H) : 0;
      const jn = Math.max(0, c.jn - (vn + Math.min(extra, c.back ? -c.back : Infinity)) * c.mn), dn = jn - c.jn; c.jn = jn;
      this.push(c, nx * dn, ny * dn);
    }
  }
}
