import { Path, type Pt } from './geom';

/** Everything is in table pixels and seconds. A ball is 11 px wide, as on a real table of this width. */
export const R = 5.5;
export const GRAVITY = 390;
const SUB = 14, TOP_SPEED = 980;

export interface Mat { /** Bounce at a gentle touch. */ e: number; /** How much of it a hard hit loses. */ fall: number; /** Grip, turns glancing hits into spin. */ mu: number }
export const MATS = {
  wall: { e: 0.46, fall: 0.0006, mu: 0.12 },
  rubber: { e: 0.82, fall: 0.0009, mu: 0.45 },
  metal: { e: 0.34, fall: 0.0003, mu: 0.05 },
  paddle: { e: 0.62, fall: 0.0011, mu: 0.5 },
  soft: { e: 0.2, fall: 0, mu: 0.3 },
} satisfies Record<string, Mat>;

/** A capsule; with a = b it is a round post. */
export interface Part {
  ax: number; ay: number; bx: number; by: number; r: number; mat: Mat;
  on: boolean;
  /** One-way: solid only for balls that move against this direction. */
  way?: Pt;
  /** Speed of the surface along the edge, for turning wheels. */
  spin?: number;
  /** Speed the part itself has, for things that move. */
  vx?: number; vy?: number;
  /** Name for the rules. Parts without one are silent walls. */
  tag?: string;
}

export interface Ball {
  id: number; x: number; y: number; vx: number; vy: number;
  /** Turning around the vertical axis, rad/s. */
  w: number;
  rail: { r: Rail; s: number; v: number } | null;
  /** Something holds the ball: a hole, the plunger, a boss. The rules set it free. */
  held: string | null;
  /** Rails and holes ignore the ball for a moment after they let it go. */
  numb: number;
  /** Seconds without getting anywhere. */
  still: number; sx: number; sy: number;
  /** Lighter or heavier than usual, 1 is normal. */
  weight: number;
}

export interface Rail {
  id: string; path: Path;
  /** Slowest speed that gets on. */
  min: number;
  /** Climb added to that of the table itself, 0..1. */
  steep: number;
  /** A tube carries the ball at this speed instead of letting it roll. */
  drive?: number;
  /** Speed when it leaves; without it the ball keeps its own. */
  out?: number;
  /** The way in only counts for balls about on course. */
  on: boolean;
}

export interface Flipper { x: number; y: number; side: -1 | 1; len: number; r0: number; r1: number; rest: number; up: number; a: number; w: number; press: boolean; floor: number }

const ACC = 1900, FAST = 23.5, BACK = 11;

export function flipper(x: number, y: number, side: -1 | 1, floor: number, len = 27): Flipper {
  // Angles are measured for the left one; `side` mirrors the right one.
  return { x, y, side, len, r0: 5, r1: 3, rest: 0.47, up: -0.5, a: 0.47, w: 0, press: false, floor };
}
export const tip = (f: Flipper, a = f.a): Pt => [f.x + Math.cos(a) * f.len * f.side, f.y + Math.sin(a) * f.len];

export type Hit = (part: Part, b: Ball, speed: number, nx: number, ny: number) => void;

/** Balls, walls and flippers. Knows nothing about points. */
export class Physics {
  balls: Ball[] = [];
  flippers: Flipper[] = [];
  rails: Rail[] = [];
  /** Parts that move or come and go. */
  loose: Part[] = [];
  /** Extra pull at a place, for water, wind and magnets. */
  force: ((b: Ball) => Pt | null) | null = null;
  onHit: Hit = () => {};
  onRail: (r: Rail, b: Ball, what: 'in' | 'out' | 'back') => void = () => {};
  gravity = GRAVITY;
  private grid = new Map<number, Part[]>();
  private ids = 0;

  constructor(readonly parts: Part[]) {
    for (const p of parts) this.eachCell(Math.min(p.ax, p.bx) - p.r, Math.min(p.ay, p.by) - p.r, Math.max(p.ax, p.bx) + p.r, Math.max(p.ay, p.by) + p.r, (k) => { const c = this.grid.get(k); if (c) c.push(p); else this.grid.set(k, [p]); });
  }
  private eachCell(x0: number, y0: number, x1: number, y1: number, f: (k: number) => void) {
    for (let j = Math.floor((y0 - R - 1) / 16); j <= Math.floor((y1 + R + 1) / 16); j++) for (let i = Math.floor((x0 - R - 1) / 16); i <= Math.floor((x1 + R + 1) / 16); i++) f(j * 64 + i + 8);
  }

  add(x: number, y: number, vx = 0, vy = 0): Ball {
    const b: Ball = { id: ++this.ids, x, y, vx, vy, w: 0, rail: null, held: null, numb: 0, still: 0, sx: x, sy: y, weight: 1 };
    this.balls.push(b);
    return b;
  }

  step(dt: number) {
    const h = dt / SUB;
    for (let i = 0; i < SUB; i++) {
      for (const f of this.flippers) this.swing(f, h);
      for (const p of this.loose) if (p.vx || p.vy) { const dx = (p.vx ?? 0) * h, dy = (p.vy ?? 0) * h; p.ax += dx; p.bx += dx; p.ay += dy; p.by += dy; }
      for (const b of this.balls) if (!b.held) { if (b.rail) this.ride(b, h); else this.roll(b, h); }
      this.meet();
    }
    for (const b of this.balls) {
      b.numb = Math.max(0, b.numb - dt);
      if (b.held || b.rail) { b.still = 0; b.sx = b.x; b.sy = b.y; continue; }
      if (Math.hypot(b.x - b.sx, b.y - b.sy) > 9) { b.still = 0; b.sx = b.x; b.sy = b.y; } else b.still += dt;
    }
  }

  private swing(f: Flipper, h: number) {
    const goal = f.press ? f.up : f.rest, dir = f.press ? -1 : 1;
    if (f.a === goal) { f.w = 0; return; }
    f.w += dir * ACC * h * (f.press ? 1 : 0.4);
    f.w = Math.max(-FAST, Math.min(BACK, f.w));
    f.a += f.w * h;
    if ((f.a - goal) * dir >= 0) { f.a = goal; f.w = 0; }
  }

  private roll(b: Ball, h: number) {
    b.vy += this.gravity * b.weight * h;
    const pull = this.force?.(b);
    if (pull) { b.vx += pull[0] * h; b.vy += pull[1] * h; }
    const drag = 1 - 0.13 * h;
    b.vx *= drag; b.vy *= drag; b.w *= 1 - 0.8 * h;
    const v = Math.hypot(b.vx, b.vy);
    if (v > TOP_SPEED) { b.vx *= TOP_SPEED / v; b.vy *= TOP_SPEED / v; }
    b.x += b.vx * h; b.y += b.vy * h;
    if (!b.numb) for (const r of this.rails) {
      if (!r.on) continue;
      const p = r.path.pts[0], dx = b.x - p[0], dy = b.y - p[1];
      if (dx * dx + dy * dy > 64) continue;
      const t = r.path.point(0), v0 = b.vx * t.tx + b.vy * t.ty;
      if (v0 < r.min || v0 < 0.45 * Math.hypot(b.vx, b.vy)) continue;
      b.rail = { r, s: 0, v: r.drive ?? Math.hypot(b.vx, b.vy) }; b.w = 0;
      this.onRail(r, b, 'in');
      return;
    }
    const cell = this.grid.get(Math.floor(b.y / 16) * 64 + Math.floor(b.x / 16) + 8);
    if (cell) for (const p of cell) if (p.on) this.touch(b, p);
    for (const p of this.loose) if (p.on) this.touch(b, p);
    for (const f of this.flippers) if (Math.abs(b.x - f.x) < 42 && Math.abs(b.y - f.y) < 42) this.paddle(b, f);
  }

  private ride(b: Ball, h: number) {
    const q = b.rail!, { r } = q, t = r.path.point(q.s);
    if (r.drive) q.v = r.drive;
    else { q.v += (this.gravity * b.weight * t.ty * (1 + r.steep)) * h; q.v *= 1 - 0.2 * h; }
    q.s += q.v * h;
    const over = q.s >= r.path.length, back = q.s < 0;
    if (over || back) {
      const v = over ? r.out ?? q.v : q.v, e = r.path.point(over ? r.path.length : 0);
      b.x = e.x; b.y = e.y; b.vx = e.tx * v; b.vy = e.ty * v; b.rail = null; b.numb = 0.25;
      this.onRail(r, b, over ? 'out' : 'back');
      return;
    }
    const n = r.path.point(q.s);
    b.x = n.x; b.y = n.y; b.vx = n.tx * q.v; b.vy = n.ty * q.v;
  }

  private touch(b: Ball, p: Part) {
    const dx = p.bx - p.ax, dy = p.by - p.ay, l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((b.x - p.ax) * dx + (b.y - p.ay) * dy) / l2)) : 0;
    const ox = b.x - p.ax - dx * t, oy = b.y - p.ay - dy * t, reach = R + p.r, d2 = ox * ox + oy * oy;
    if (d2 >= reach * reach || d2 === 0) return;
    if (p.way && (b.vx * p.way[0] + b.vy * p.way[1] > -4 || ox * p.way[0] + oy * p.way[1] < 0)) return;
    const d = Math.sqrt(d2), nx = ox / d, ny = oy / d;
    b.x += nx * (reach - d); b.y += ny * (reach - d);
    const s = p.spin ?? 0;
    this.bounce(b, nx, ny, (p.vx ?? 0) - ny * s, (p.vy ?? 0) + nx * s, p.mat, p);
  }

  /** Bounce off a surface that moves with (sx, sy); grip trades speed along the surface for spin. */
  private bounce(b: Ball, nx: number, ny: number, sx: number, sy: number, m: Mat, p: Part | null) {
    const rx = b.vx - sx, ry = b.vy - sy, vn = rx * nx + ry * ny;
    if (vn >= 0) return;
    const hard = -vn, e = hard < 14 ? 0 : m.e / (1 + hard * m.fall), jn = hard * (1 + e);
    const tx = -ny, ty = nx, slip = rx * tx + ry * ty - b.w * R, jt = Math.max(-m.mu * jn, Math.min(m.mu * jn, (-slip * 2) / 7));
    b.vx += nx * jn + tx * jt; b.vy += ny * jn + ty * jt; b.w -= (jt * 2.5) / R;
    if (p?.tag) this.onHit(p, b, hard, nx, ny);
  }

  /** Two circles and the straight edges between them, turning around the first. */
  private paddle(b: Ball, f: Flipper) {
    const s = f.side, c = Math.cos(f.a), q = Math.sin(f.a), x = (b.x - f.x) * s, y = b.y - f.y;
    // u runs from the pivot to the tip, v across it (down is positive).
    const u = x * c + y * q, v = -x * q + y * c, k = (f.r0 - f.r1) / f.len, cosk = Math.sqrt(1 - k * k), side = v < 0 ? -1 : 1, av = v * side;
    const along = u * cosk - av * k;
    let nu: number, nv: number, gap: number;
    if (along <= 0) { const d = Math.hypot(u, v) || 1; nu = u / d; nv = v / d; gap = d - f.r0; }
    else if (along >= f.len * cosk) { const d = Math.hypot(u - f.len, v) || 1; nu = (u - f.len) / d; nv = v / d; gap = d - f.r1; }
    else { nu = k; nv = cosk * side; gap = u * k + av * cosk - f.r0; }
    if (gap >= R) return;
    const nx = (nu * c - nv * q) * s, ny = nu * q + nv * c;
    b.x += nx * (R - gap); b.y += ny * (R - gap);
    const px = b.x - nx * R - f.x, py = b.y - ny * R - f.y, w = f.w * s;
    this.bounce(b, nx, ny, -w * py, w * px, MATS.paddle, null);
  }

  private meet() {
    for (let i = 1; i < this.balls.length; i++) for (let j = 0; j < i; j++) {
      const a = this.balls[i], b = this.balls[j];
      if (a.held || b.held || a.rail || b.rail) continue;
      const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy);
      if (d >= R * 2 || !d) continue;
      const nx = dx / d, ny = dy / d, push = (R * 2 - d) / 2, vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      a.x += nx * push; a.y += ny * push; b.x -= nx * push; b.y -= ny * push;
      if (vn < 0) { const k = (-vn * 1.86) / 2; a.vx += nx * k; a.vy += ny * k; b.vx -= nx * k; b.vy -= ny * k; }
    }
  }
}

export const segment = (a: Pt, b: Pt, mat: Mat, r = 0, more: Partial<Part> = {}): Part => ({ ax: a[0], ay: a[1], bx: b[0], by: b[1], r, mat, on: true, ...more });
export const chain = (p: Pt[], mat: Mat, r = 0, closed = false, more: Partial<Part> = {}): Part[] => p.slice(closed ? 0 : 1).map((q, i) => segment(closed ? p[(i + p.length - 1) % p.length] : p[i], q, mat, r, more));
