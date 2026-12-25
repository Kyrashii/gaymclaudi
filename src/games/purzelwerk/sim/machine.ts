import { H, INFO, W, type Item, type Level } from './kinds';
import { Physics, SUB, overlap, type Body, type Hit, type Rope } from './physics';
import { NOTCH, cos, len, sin } from './trig';

export const R = 0.55;
const DT = 1 / 60, HOP = 11.6, SPIT = 13, TURN = 1.7, SHOVE = 11;
export type Mode = 'sit' | 'roll' | 'bubble' | 'frog' | 'hole' | 'home' | 'stuck' | 'wet';
export type Event =
  | { t: 'go' | 'snip' | 'pop' | 'home' | 'stuck' | 'wet' | 'bubble' | 'burst' | 'gate'; x: number; y: number; item?: number }
  | { t: 'bounce' | 'swallow' | 'spit' | 'dive' | 'rise' | 'press' | 'shove'; x: number; y: number; item: number }
  | { t: 'berry'; x: number; y: number; n: number }
  | { t: 'knock'; x: number; y: number; speed: number; a: string; b: string };
/** The outline of a piece, for placing it: boxes as [x, y, half width, half height] and circles as [x, y, r], in its own frame. */
type Part = [number, number, number, number] | [number, number, number];

export function parts(i: Item): Part[] {
  switch (i.k) {
    case 'mauer': return [[0, 0, (i.w ?? 2) / 2, (i.h ?? 0.5) / 2]];
    case 'brett': return [[0, 0, 1.5, 0.16]];
    case 'eis': case 'honig': return [[0, 0, 1.5, 0.16]];
    case 'leiste': return [[0, 0, 0.9, 0.16]];
    case 'pilz': return [[0, 0.02, 0.85, 0.2], [0, -0.38, 0.24, 0.3]];
    case 'kiste': return [[0, 0, 0.5, 0.5]];
    case 'wippe': return [[0, 0, 2, 0.13]];
    // Stands on whatever is half a unit below its middle, like the crate, so both fit the same grid.
    case 'kekse': return [[-0.8, 0.25, 0.14, 0.75], [0, 0.25, 0.14, 0.75], [0.8, 0.25, 0.14, 0.75]];
    case 'raupe': return [[0, 0, 1.25, 0.3], [-1.25, 0, 0.3], [1.25, 0, 0.3]];
    case 'frosch': return [[0, 0, 0.62]];
    case 'blase': return [[0, 0, 0.45]];
    case 'puste': return [[0, 0, 0.55]];
    case 'loch': return [[0, -0.15, 0.75, 0.2]];
    case 'nuss': return [[0, 0, 0.45]];
    case 'knopf': return [[0, 0, 0.45, 0.14]];
    case 'tor': return [[0, 0, 0.2, (i.h ?? 3) / 2]];
    case 'pfuetze': return [[0, 0, (i.w ?? 2) / 2, 0.14]];
    case 'haenger': return [[0, -(i.h ?? 3) - 0.5, 0.5, 0.5]];
    case 'schwebe': return [[0, 0, 0.5, 0.5], [0, 1.5, 0.5]];
    case 'rad': return [[0, 0, 1.5, 0.12], [0, 0, 0.12, 1.5], [0, 0, 0.4]];
    case 'kuckuck': return [[0, 0, 0.5, 0.6]];
  }
}
const angle = (i: Item) => (INFO[i.k].flip ? 0 : (i.a ?? 0) * NOTCH);

function solid(p: Physics, b: Body, i: Item, o: { friction?: number; bounce?: number; belt?: number } = {}) { for (const q of parts(i)) if (q.length === 3) p.circle(b, q[0], q[1], q[2], o); else p.rect(b, q[0], q[1], q[2], q[3], o); }
const mass = (b: Body, m: number, inertia: number) => { b.im = 1 / m; b.ii = 1 / inertia; };

const PLANKS = new Set(['brett', 'leiste', 'mauer']);

/** Tells whether a new piece may hang where it is: inside the box and clear of everything else. */
export class Room {
  private p = new Physics(); private fixed: Body[] = [];
  private top: number;
  constructor(level: Pick<Level, 'items' | 'start' | 'nest' | 'berries' | 'h'>, placed: Item[] = []) {
    this.top = level.h ?? H;
    for (const i of [...level.items, ...placed]) this.fixed.push(this.shape(i));
    const s = this.p.body('start', -1, level.start.x, level.start.y); this.p.rect(s, 0, 0.35, 0.65, 0.75);
    const n = this.p.body('nest', -1, level.nest.x, level.nest.y); this.p.rect(n, 0, 0.5, 0.85, 0.6); this.fixed.push(s, n);
    for (const [x, y] of level.berries) { const b = this.p.body('berry', -1, x, y); this.p.circle(b, 0, 0, 0.2); this.fixed.push(b); }
  }
  private shape(i: Item) { const b = this.p.body(i.k, 0, i.x, i.y, angle(i)); if (i.k === 'rad') this.p.circle(b, 0, 0, 1.52); else solid(this.p, b, i); if (i.k === 'haenger') this.p.rect(b, 0, -(i.h ?? 3) / 2, 0.08, (i.h ?? 3) / 2); return b; }
  fits(i: Item) {
    const b = this.shape(i);
    for (const s of b.shapes) if (s.box[0] < -0.02 || s.box[1] < -0.02 || s.box[2] > W + 0.02 || s.box[3] > this.top + 0.02) return false;
    // Two pieces may touch, so that planks can be joined to one long ramp.
    return !this.fixed.some((f) => f.shapes.some((q) => b.shapes.some((s) => overlap(s, q) > (PLANKS.has(f.tag) || PLANKS.has(i.k) ? 0.17 : 0.06))));
  }
}

export class Machine {
  readonly p = new Physics(); readonly items: Item[]; readonly bodies: (Body | null)[] = []; readonly ropes: (Rope | null)[] = [];
  readonly hog: Body; mode: Mode = 'sit'; events: Event[] = [];
  /** Berries on his spines, as bits, and the seconds since the start. */
  got = 0; time = 0;
  /** Pressed buttons as bits of their group, and how far each group's gates are open, 0..1. */
  pressed = 0; open: number[] = [0, 0, 0, 0];
  /** The piece that holds him (frog or hole) and for how much longer. */
  holder = -1; hold = 0;
  /** Pieces that are used up: burst balloons, bubbles, cut threads. */
  gone = new Set<number>();
  private speed = 0; private still = 0; private cool: number[]; private calm = 0; private knock = 0;

  constructor(readonly level: Level, placed: Item[]) {
    const { p } = this, items = (this.items = [...level.items, ...placed]);
    this.cool = items.map(() => 0);
    const box = p.body('kasten', -1, 0, 0); p.rect(box, W / 2, -1, W / 2 + 2, 1); p.rect(box, -1, H, 1, H * 2); p.rect(box, W + 1, H, 1, H * 2);
    const s = p.body('start', -1, level.start.x, level.start.y); p.rect(s, 0, -0.16, 0.7, 0.16);
    const n = p.body('nest', -1, level.nest.x, level.nest.y); p.rect(n, 0, -0.12, 0.85, 0.12);
    items.forEach((i, at) => {
      const b = p.body(i.k, at, i.x, i.y, angle(i)); let rope: Rope | null = null;
      switch (i.k) {
        case 'mauer': case 'brett': case 'leiste': solid(p, b, i, { friction: 0.8 }); break;
        case 'eis': solid(p, b, i, { friction: 0.01 }); break;
        case 'honig': solid(p, b, i, { friction: 1.4, bounce: 0 }); break;
        case 'pilz': solid(p, b, i, { friction: 0.4 }); break;
        case 'kiste': solid(p, b, i, { friction: 0.55 }); mass(b, 1.6, 0.27); break;
        case 'nuss': solid(p, b, i, { friction: 0.7 }); mass(b, 3.2, 0.32); b.roll = 0.25; break;
        case 'wippe': solid(p, b, i, { friction: 0.8 }); b.ii = 1 / 1.6; b.lo = -0.4; b.hi = 0.4; b.roll = 0.6; b.place(b.x, b.y, i.a ? -0.4 : 0.4); break;
        case 'kekse': this.p.bodies.pop(); for (const [x] of parts(i)) { const c = p.body('keks', at, i.x + x, i.y + 0.25); p.rect(c, 0, 0, 0.14, 0.75, { friction: 0.5, bounce: 0 }); mass(c, 0.55, 0.107); } break;
        case 'raupe': solid(p, b, i, { friction: 1.2, belt: i.a ? -4.5 : 4.5 }); break;
        case 'frosch': case 'puste': case 'blase': case 'loch': b.on = i.k === 'puste'; solid(p, b, i); break;
        case 'knopf': case 'kuckuck': solid(p, b, i); break;
        case 'rad': solid(p, b, i, { friction: 0.9, bounce: 0 }); break;
        case 'tor': solid(p, b, i); break;
        case 'pfuetze': b.on = false; solid(p, b, i); break;
        case 'haenger': { const l = i.h ?? 3; this.p.bodies.pop(); const c = p.body('kiste', at, i.x, i.y - l - 0.5); p.rect(c, 0, 0, 0.5, 0.5, { friction: 0.55 }); mass(c, 1.6, 0.27); rope = { body: c, lx: 0, ly: 0.5, x: i.x, y: i.y, length: l, on: true, acc: 0 }; p.ropes.push(rope); this.bodies[at] = c; break; }
        case 'schwebe': p.rect(b, 0, 0, 0.5, 0.5, { friction: 0.55 }); break;
      }
      this.bodies[at] ??= i.k === 'kekse' ? null : b; this.ropes[at] = rope;
    });
    this.hog = p.body('igel', -1, level.start.x, level.start.y + R); p.circle(this.hog, 0, 0, R, { friction: 0.75, bounce: 0.28 }); mass(this.hog, 1, 0.15); this.hog.roll = 0.22; this.hog.on = false;
  }

  go() { if (this.mode !== 'sit') return; const { hog, level } = this; this.mode = 'roll'; hog.on = true; hog.vx = 2.6 * level.start.dir; hog.vy = 4; hog.w = -4 * level.start.dir; this.events.push({ t: 'go', x: hog.x, y: hog.y }); }
  get over() { return this.mode === 'home' || this.mode === 'stuck' || this.mode === 'wet'; }

  /** A sixtieth of a second. */
  step() {
    this.time += DT; this.knock = Math.max(0, this.knock - DT);
    for (let i = 0; i < this.cool.length; i++) if (this.cool[i] > 0) this.cool[i] -= DT;
    for (let i = 0; i < SUB; i++) this.p.step(this.forces, this.touched);
    this.rules();
  }

  private forces = (h: number) => {
    const { hog, p } = this;
    if (this.mode === 'bubble') { hog.vy += 14 * h; const k = Math.min(1, 3 * h); hog.vx -= hog.vx * k * 0.6; hog.vy += (2.3 - hog.vy) * k; }
    this.items.forEach((f, n) => {
      if (f.k === 'rad') { const b = this.bodies[n]!; b.w = f.a ? TURN : -TURN; b.place(b.x, b.y, b.a + b.w * h); return; }
      if (f.k !== 'puste') return;
      const dx = cos(angle(f)), dy = sin(angle(f));
      for (const b of p.bodies) {
        if (!b.im || !b.on) continue;
        const rx = b.x - f.x, ry = b.y - f.y, far = rx * dx + ry * dy, side = Math.abs(-rx * dy + ry * dx);
        if (far < 0.3 || far > 6.5 || side > 1 || this.blocked(f.x, f.y, b, n)) continue;
        const push = 26 * (1 - far / 8) * (b === hog ? (this.mode === 'bubble' ? 0.62 : 1) : b.im) * h;
        b.vx += dx * push; b.vy += dy * push;
      }
    });
  };
  /** Something solid stands between a fan and a body. */
  private blocked(x: number, y: number, to: Body, n: number) {
    const dx = to.x - x, dy = to.y - y;
    for (const b of this.p.bodies) {
      if (!b.on || b === to || b.item === n) continue;
      for (const s of b.shapes) {
        if (s.r) continue; let t0 = 0, t1 = 1;
        for (let i = 0; i < s.w.length && t0 <= t1; i += 2) { const d = (s.w[i] - x) * s.n[i] + (s.w[i + 1] - y) * s.n[i + 1], v = dx * s.n[i] + dy * s.n[i + 1]; if (Math.abs(v) < 1e-9) { if (d < 0) t0 = 2; } else if (v > 0) t1 = Math.min(t1, d / v); else t0 = Math.max(t0, d / v); }
        if (t0 <= t1) return true;
      }
    }
    return false;
  }

  private touched = () => {
    for (const h of this.p.hits) { this.hit(h, h.a.body, h.b.body, 1); this.hit(h, h.b.body, h.a.body, -1); }
  };
  /** `me` is touched by `it`; `sign` turns the normal so that it points from me to it. */
  private hit(h: Hit, me: Body, it: Body, sign: number) {
    const { events } = this, i = me.item;
    if (sign === 1 && h.speed > 2.2 && this.knock <= 0) { this.knock = 0.05; events.push({ t: 'knock', x: h.x, y: h.y, speed: h.speed, a: me.tag, b: it.tag }); }
    if (me.tag === 'pilz' && it.im && this.cool[i] <= 0) {
      const ux = -me.s, uy = me.c, nx = h.nx * sign, ny = h.ny * sign;
      if (nx * ux + ny * uy > 0.8) { const v = it.vx * ux + it.vy * uy, f = it.im < 0.9 ? 0.8 : 1; if (v < 0.5) { it.vx += ux * (HOP * f - v); it.vy += uy * (HOP * f - v); this.cool[i] = 0.18; this.p.forget(it); events.push({ t: 'bounce', x: h.x, y: h.y, item: i }); } }
    }
    if (me.tag === 'knopf' && it.im && !(this.pressed & (1 << (this.items[i].g ?? 0)))) { this.pressed |= 1 << (this.items[i].g ?? 0); events.push({ t: 'press', x: me.x, y: me.y, item: i }); }
    // Rolling costs a little, so nobody creeps along for ever.
    if (me === this.hog && this.mode === 'roll') me.w -= Math.sign(me.w) * Math.min(Math.abs(me.w), (1.6 * DT) / SUB);
    if (me.tag === 'honig' && it.im) { const k = 1 - 5 * DT / SUB; it.vx *= k; it.w *= k; }
    if (it === this.hog && this.mode === 'bubble' && me.im === 0) { this.mode = 'roll'; events.push({ t: 'burst', x: it.x, y: it.y }); }
  }
  private pop(i: number, x: number, y: number) { this.gone.add(i); mass(this.bodies[i]!, 1.6, 0.27); this.events.push({ t: 'pop', x, y, item: i }); }

  private rules() {
    const { hog, items, level, events } = this;
    items.forEach((i, n) => {
      if (i.k !== 'kuckuck' || this.cool[n] > 0) return; const to = i.a ? -1 : 1;
      for (const b of this.p.bodies) { const far = (b.x - i.x) * to; if (!b.on || !b.im || far < 0.5 || far > 1.6 || Math.abs(b.y - i.y) > 0.8) continue; if (b === hog && this.mode === 'bubble') this.mode = 'roll'; b.vx = to * SHOVE * (b.im < 0.9 ? 0.7 : 1); b.vy = Math.max(b.vy * 0.3, 0) + 3; this.p.forget(b); this.cool[n] = 1; events.push({ t: 'shove', x: i.x + to * 0.9, y: i.y, item: n }); }
    });
    items.forEach((i, n) => {
      if (i.k !== 'tor') return; const g = i.g ?? 0, b = this.bodies[n]!;
      if (this.pressed & (1 << g) && this.open[g] < 1) { if (!this.gone.has(n)) { this.gone.add(n); events.push({ t: 'gate', x: i.x, y: i.y, item: n }); } }
      if (this.gone.has(n)) { const o = Math.min(1, this.open[g] + (this.first(g) === n ? DT * 2.2 : 0)); this.open[g] = o; b.on = o < 0.85; const d = (i.h ?? 3) * o * 0.95; b.place(i.x - b.s * d, i.y + b.c * d); }
    });
    if (this.mode === 'frog' || this.mode === 'hole') { if ((this.hold -= DT) <= 0) this.release(); return; }
    if (this.mode === 'roll' || this.mode === 'bubble') {
      items.forEach((i, n) => {
        const dx = hog.x - i.x, dy = hog.y - i.y, d = len(dx, dy);
        if (i.k === 'frosch' && d < 1.25 && this.cool[n] <= 0) this.enter('frog', n, 0.75);
        else if (i.k === 'loch' && d < 0.62 && this.cool[n] <= 0 && (hog.vx * -sin(angle(i)) + hog.vy * cos(angle(i))) < 0.5) this.enter('hole', n, 0.45);
        else if (i.k === 'blase' && d < R + 0.4 && !this.gone.has(n) && this.mode === 'roll') { this.gone.add(n); this.mode = 'bubble'; hog.vx *= 0.35; hog.vy *= 0.2; hog.x = (hog.x + i.x) / 2; hog.y = (hog.y + i.y) / 2; events.push({ t: 'bubble', x: i.x, y: i.y, item: n }); }
        else if (i.k === 'pfuetze' && dy < 0.75 && dy > -0.4 && Math.abs(dx) < (i.w ?? 2) / 2) { this.mode = 'wet'; hog.on = false; events.push({ t: 'wet', x: hog.x, y: i.y }); }
        else if (i.k === 'schwebe' && !this.gone.has(n) && len(dx, dy - 1.5) < R + 0.5) this.pop(n, i.x, i.y + 1.5);
        const r = this.ropes[n];
        if (r?.on) { const bx = r.body.x - r.body.s * r.ly, by = r.body.y + r.body.c * r.ly, ex = bx - r.x, ey = by - r.y, t = Math.max(0, Math.min(1, ((hog.x - r.x) * ex + (hog.y - r.y) * ey) / (ex * ex + ey * ey))); if (t < 0.96 && len(hog.x - r.x - ex * t, hog.y - r.y - ey * t) < R + 0.02) { r.on = false; this.gone.add(n); events.push({ t: 'snip', x: r.x + ex * t, y: r.y + ey * t, item: n }); } }
      });
      level.berries.forEach(([x, y], n) => { if (!(this.got & (1 << n)) && len(hog.x - x, hog.y - y) < R + 0.35) { this.got |= 1 << n; events.push({ t: 'berry', x, y, n }); } });
      const dx = hog.x - level.nest.x, dy = hog.y - level.nest.y;
      if (!this.over && Math.abs(dx) < 1.05 && dy > -0.05 && dy < 1.15) { this.mode = 'home'; hog.on = false; events.push({ t: 'home', x: level.nest.x, y: level.nest.y }); }
    }
    if (this.over || this.mode === 'sit') return;
    const busy = this.p.bodies.some((b) => b.on && b !== hog && (b.im || b.ii) && (len(b.vx, b.vy) > 0.4 || Math.abs(b.w) > 0.4)), slow = len(hog.vx, hog.vy) < 0.22;
    // Rocking back and forth in one spot counts as resting too.
    if (this.time % 1 < DT) { if (len(hog.x - this.lx, hog.y - this.ly) < 0.4) this.calm++; else this.calm = 0; this.lx = hog.x; this.ly = hog.y; }
    this.still = slow ? this.still + DT * (busy ? 0.35 : 1) : 0;
    if (this.still > 1.1 || this.calm > 4 || this.time > (level.h ? 60 : 30)) { this.mode = 'stuck'; events.push({ t: 'stuck', x: hog.x, y: hog.y }); }
  }
  private lx = -9; private ly = -9;
  private first(g: number) { return this.items.findIndex((i) => i.k === 'tor' && (i.g ?? 0) === g); }

  private enter(mode: 'frog' | 'hole', n: number, hold: number) {
    if (mode === 'hole' && this.items.filter((i) => i.k === 'loch').length < 2) return;
    const { hog } = this; this.speed = len(hog.vx, hog.vy); this.mode = mode; this.holder = n; this.hold = hold; hog.on = false; hog.vx = hog.vy = 0; hog.x = this.items[n].x; hog.y = this.items[n].y;
    this.events.push({ t: mode === 'frog' ? 'swallow' : 'dive', x: hog.x, y: hog.y, item: n });
  }
  private release() {
    const { hog, items } = this; let n = this.holder;
    if (this.mode === 'hole') { this.cool[n] = 0.6; do n = (n + 1) % items.length; while (items[n].k !== 'loch'); }
    const i = items[n], ux = -sin(angle(i)), uy = cos(angle(i)), v = this.mode === 'frog' ? SPIT : Math.max(6.5, Math.min(13, this.speed)), far = this.mode === 'frog' ? 0.8 : 0.45;
    hog.on = true; hog.place(i.x + ux * far, i.y + uy * far); hog.vx = ux * v; hog.vy = uy * v; hog.w = ux > 0 ? -6 : 6; this.cool[n] = 0.6; this.holder = -1; this.still = 0;
    this.events.push({ t: this.mode === 'frog' ? 'spit' : 'rise', x: hog.x, y: hog.y, item: n }); this.mode = 'roll';
  }
}

/** Runs a machine to its end without a screen. */
export function run(level: Level, placed: Item[], each?: (m: Machine) => void) { const m = new Machine(level, placed); m.go(); while (!m.over) { m.step(); each?.(m); } return m; }
