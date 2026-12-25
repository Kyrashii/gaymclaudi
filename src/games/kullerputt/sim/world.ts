import { BALL, CUP, CURB, gridKey, knobs, lob, rad, sway, type Course, type Deck, type Floor, type P3, type Rail, type Spot, type Thing, type Treat } from './course';
import type { P } from './shape';

const { hypot, abs, min, max, sqrt, cos, sin } = Math;
export const SUB = 4, DT = 1 / 60 / SUB;
export const TOP_SPEED = 11;
/** Rolling resistance and drag per surface. */
const GRIP: Record<Floor | 'water', [stop: number, drag: number]> = { grass: [1.5, 0.22], wood: [1.1, 0.16], ice: [0.22, 0.05], sand: [7.5, 1.4], cream: [5, 2.6], water: [6, 3] };

export type SimEvent =
  | { t: 'bag'; thing: Extract<Thing, { kind: 'bag' }> } | { t: 'use'; treat: Treat }
  | { t: 'putt'; power: number } | { t: 'wall'; speed: number; x: number; y: number; h: number } | { t: 'land'; speed: number }
  | { t: 'bump'; thing: Thing; x: number; y: number; h: number } | { t: 'hit'; thing: Thing; speed: number } | { t: 'boost' } | { t: 'jump'; thing: Thing } | { t: 'portal'; from: P3; to: P3 }
  | { t: 'rail'; rail: Rail } | { t: 'load' } | { t: 'boom'; thing: Thing } | { t: 'coin'; i: number; x: number; y: number; h: number } | { t: 'lip' } | { t: 'switch'; thing: Thing; open: boolean } | { t: 'note'; n: number } | { t: 'cup'; speed: number } | { t: 'out'; water: boolean; x: number; y: number; h: number } | { t: 'back' } | { t: 'rest' };

export interface Ball { x: number; y: number; h: number; vx: number; vy: number; vh: number; ground: boolean }
/** Everything that changes, as plain numbers, so the search can copy it cheaply. */
export interface State {
  ball: Ball; tick: number; strokes: number; mode: 'play' | 'rail' | 'load' | 'out' | 'cup'; timer: number;
  rail: number; s: number; vs: number; side: number;
  still: number; moving: number; safe: P3; coins: number; lipped: boolean; busy: number; lost: boolean;
  /** Switches that are down, and what the ball has touched on this hole. Older saved rounds lack these. */
  flags?: number; walls?: number; bumps?: number; key?: number;
  /** Curbs touched by the current putt, and the tick of the first putt. */
  banks?: number; since?: number;
  /** The treat in hand, and the bags that are gone until the next putt. */
  treat?: Treat; bags?: number;
}

export const powerToSpeed = (p: number) => 0.55 + (TOP_SPEED - 0.55) * p ** 1.35;

export class World {
  s: State;
  events: SimEvent[] = [];
  /** Off for previews: movers are ignored and nothing is reported. */
  live = true;

  constructor(readonly c: Course, state?: State) {
    const [x, y] = c.def.tee, h = c.floorAt(x, y) + BALL;
    this.s = state ?? { ball: { x, y, h, vx: 0, vy: 0, vh: 0, ground: true }, tick: 0, strokes: 0, mode: 'play', timer: 0, rail: -1, s: 0, vs: 0, side: 0, still: 99, moving: 0, safe: [x, y, h], coins: 0, lipped: false, busy: 0, lost: false };
  }
  get ball() { return this.s.ball; }
  get time() { return this.s.tick / 60; }
  get ready() { return this.s.mode === 'play' && (this.s.still > 10 || this.s.moving > 60 * 14); }
  get speed() { const b = this.s.ball; return hypot(b.vx, b.vy, b.vh); }
  copy() { const w = new World(this.c, { ...this.s, ball: { ...this.s.ball }, safe: [...this.s.safe] }); w.live = this.live; return w; }
  private emit(e: SimEvent) { if (this.live) this.events.push(e); }

  shoot(angle: number, power: number) {
    if (!this.ready) return false;
    const { s } = this, b = s.ball, v = powerToSpeed(min(1, max(0, power)));
    b.vx += cos(angle) * v; b.vy += sin(angle) * v;
    s.strokes++; s.still = 0; s.moving = 0; s.lipped = false; s.lost = false; s.banks = 0; s.bags = 0; s.since ??= s.tick;
    const d = this.deckAt(b.x, b.y, b.h, this.time);
    if (d && !d.def.move && !d.def.on) s.safe = [b.x, b.y, b.h];
    this.emit({ t: 'putt', power });
    return true;
  }

  /** Can the treat in hand be used right now? */
  get armed() { return !!this.s.treat && this.s.mode === 'play' && !this.ready; }
  /** Uses the treat in hand while the ball is on its way. */
  use() {
    if (!this.armed) return false;
    const { s } = this, b = s.ball, treat = s.treat!, [cx, cy] = this.c.def.cup;
    if (treat === 'hopp') { b.vh = Math.max(0, b.vh) + 5.2; b.h += 0.02; b.ground = false; }
    else if (treat === 'halt') { b.vx = b.vy = 0; b.vh = min(0, b.vh); }
    else { const v = max(3.4, hypot(b.vx, b.vy)), l = hypot(cx - b.x, cy - b.y) || 1; b.vx = ((cx - b.x) / l) * v; b.vy = ((cy - b.y) / l) * v; }
    delete s.treat; s.still = 0;
    this.emit({ t: 'use', treat });
    return true;
  }

  /** Path the ball would take over still ground, until just after the first bounce or `most` units. */
  preview(angle: number, power: number, most = 6): P3[] {
    const w = this.copy(), pts: P3[] = [];
    w.live = false; w.s.still = 99; w.s.moving = 0;
    if (!w.shoot(angle, power)) return pts;
    let left = most, lx = w.ball.x, ly = w.ball.y, turn = false;
    for (let i = 0; i < 150 && left > 0 && w.s.mode === 'play'; i++) {
      const { vx, vy } = w.ball;
      w.step();
      const b = w.ball, d = hypot(b.x - lx, b.y - ly);
      left -= d; lx = b.x; ly = b.y;
      if (!turn && vx * b.vx + vy * b.vy < 0.92 * hypot(vx, vy) * hypot(b.vx, b.vy)) { turn = true; left = min(left, 1.1); }
      pts.push([b.x, b.y, b.h]);
      if (hypot(b.vx, b.vy) < 0.12 && b.ground) break;
    }
    return pts;
  }

  step() {
    const { s } = this;
    if (s.mode === 'cup') { s.tick++; s.timer++; return; }
    if (s.mode === 'out') {
      s.tick++;
      if (--s.timer <= 0) { const b = s.ball; [b.x, b.y, b.h] = s.safe; b.vx = b.vy = b.vh = 0; b.ground = true; s.mode = 'play'; s.still = 11; s.moving = 0; s.busy = 0; this.emit({ t: 'back' }); }
      return;
    }
    for (let i = 0; i < SUB && (s.mode === 'play' || s.mode === 'rail' || s.mode === 'load'); i++) {
      const t = s.tick / 60 + i * DT;
      if (s.mode === 'play') this.roll(t); else if (s.mode === 'rail') this.ride(); else this.load();
    }
    s.tick++;
    if (s.mode === 'play') {
      s.moving++;
      const b = s.ball, d = b.ground ? this.deckAt(b.x, b.y, b.h, s.tick / 60) : null, [dx, dy] = d ? this.drift(d, b.x, b.y, s.tick / 60) : [0, 0];
      if (d && hypot(b.vx - dx, b.vy - dy) < 0.06) { if (++s.still === 11) { this.emit({ t: 'rest' }); s.moving = 0; } } else s.still = 0;
    }
    this.collect();
  }

  /* ------------------------------------------------ floor */

  private local(d: Deck, x: number, y: number, t: number): P & { h?: number } {
    if (!d.def.move) return [x, y];
    const m = d.def.move(t); let u = x - (m.x ?? 0), v = y - (m.y ?? 0);
    if (m.turn) { const [px, py] = d.def.pivot ?? [0, 0], c = cos(-m.turn), n = sin(-m.turn), a = u - px, b = v - py; u = px + a * c - b * n; v = py + a * n + b * c; }
    return [u, v];
  }
  heightOn(d: Deck, x: number, y: number, t: number) {
    const [u, v] = this.local(d, x, y, t);
    return d.shape.d(u, v) > 0.001 ? -Infinity : d.h(u, v) + (d.def.move?.(t).h ?? 0);
  }
  /** Speed of the deck itself at this place. */
  private drift(d: Deck, x: number, y: number, t: number): P3 {
    if (!d.def.move) return [0, 0, 0];
    const e = 0.01, [u, v] = this.local(d, x, y, t), m = d.def.move(t + e), a = m.turn ?? 0, [px, py] = d.def.pivot ?? [0, 0], c = cos(a), n = sin(a);
    return [(px + (u - px) * c - (v - py) * n + (m.x ?? 0) - x) / e, (py + (u - px) * n + (v - py) * c + (m.y ?? 0) - y) / e, ((m.h ?? 0) - (d.def.move(t).h ?? 0)) / e];
  }
  /** Is this a drawbridge that nobody has let down yet? */
  private up(d: Deck) { return ((this.s.flags ?? 0) & d.by) !== d.by; }
  /** Marks a switch or bell as touched. */
  private press(thing: Thing, i: number) {
    const { s, c } = this, was = s.flags ?? 0, now = was | (1 << i), opens = (by: number) => (now & by) === by && (was & by) !== by;
    if (now === was) return;
    s.flags = now; this.emit({ t: 'switch', thing, open: c.colliders.some((k) => k.by && opens(k.by)) || c.decks.some((d) => d.by && opens(d.by)) });
  }
  deckAt(x: number, y: number, h: number, t: number): Deck | null {
    let best = -Infinity, deck: Deck | null = null;
    for (const d of this.c.decks) {
      if ((d.def.on && !d.def.on(t)) || this.up(d)) continue;
      const g = this.heightOn(d, x, y, t);
      if (g > best && g < h - BALL + 0.16) { best = g; deck = d; }
    }
    return deck;
  }

  /* ------------------------------------------------ rolling and flying */

  private roll(t: number) {
    const { s, c } = this, b = s.ball, g = c.gravity;
    if (s.busy > 0) s.busy--;
    // Wind and gravity wells reach flying balls too.
    for (const p of c.patches) if (p.kind === 'wind' && p.shape.d(b.x, b.y) < 0) {
      const k = p.period ? (sway(t, p.period, p.phase) > 0.42 ? 1 : 0) : 1, a = rad(p.dir);
      b.vx += cos(a) * p.power * k * DT; b.vy += sin(a) * p.power * k * DT;
    }
    if (c.def.things) for (const w of c.def.things) if (w.kind === 'well') {
      const dx = w.at[0] - b.x, dy = w.at[1] - b.y, l = hypot(dx, dy);
      if (l < w.r && l > 0.05) { const k = (w.power * (1 - l / w.r) * DT) / l; b.vx += dx * k; b.vy += dy * k; }
    }
    b.vh -= g * DT;
    b.x += b.vx * DT; b.y += b.vy * DT; b.h += b.vh * DT;

    const [cx, cy] = c.def.cup, cd = hypot(b.x - cx, b.y - cy), wasGround = b.ground;
    const deck = this.deckAt(b.x, b.y, b.h, t + DT);
    b.ground = false;
    if (deck) {
      const f = this.heightOn(deck, b.x, b.y, t + DT), e = 0.02, at = (x: number, y: number) => { const k = this.heightOn(deck, x, y, t + DT); return k === -Infinity ? f : k; };
      const gx = (at(b.x + e, b.y) - at(b.x - e, b.y)) / (2 * e), gy = (at(b.x, b.y + e) - at(b.x, b.y - e)) / (2 * e), l = sqrt(1 + gx * gx + gy * gy);
      const rest = f + BALL * l, gap = b.h - rest;
      if (gap < 0 || (wasGround && gap < 0.012)) {
        const [dx, dy, dh] = this.drift(deck, b.x, b.y, t), nx = -gx / l, ny = -gy / l, nh = 1 / l, vn = (b.vx - dx) * nx + (b.vy - dy) * ny + (b.vh - dh) * nh;
        b.h = rest;
        if (vn < -1.6 && !wasGround) {
          const k = -vn * 1.42; b.vx += nx * k; b.vy += ny * k; b.vh += nh * k;
          this.emit({ t: 'land', speed: -vn });
        } else {
          b.vx -= nx * vn; b.vy -= ny * vn; b.vh -= nh * vn;
          b.ground = true;
          if (this.surface(deck, dx, dy, cd)) return;
        }
      }
    }
    // Walls of every deck, then everything that moves.
    for (const d of c.decks) if ((!d.def.on || d.def.on(t)) && !this.up(d)) this.walls(d, t);
    if (this.live) for (const k of c.colliders) { if (k.by && ((s.flags ?? 0) & k.by) === k.by) continue; const at = k.at(t + DT); if (at) this.bodies(at, k.at(t), k.thing, k.kick); }
    else for (const k of c.colliders) if (k.thing.kind === 'post' || k.thing.kind === 'block' || k.thing.kind === 'bumper' || k.thing.kind === 'well' || k.thing.kind === 'windmill' || k.thing.kind === 'bell' || k.thing.kind === 'gate') { const at = k.at(0); if (at && k.at(0.37)?.x === at.x && !(k.by && ((s.flags ?? 0) & k.by) === k.by)) this.bodies(at, at, k.thing, k.kick); }

    if (cd < CUP && b.ground) {
      const v = hypot(b.vx, b.vy), most = 4.6 * (1 - 0.55 * (cd / CUP) ** 2);
      if (v < most) { s.mode = 'cup'; s.timer = 0; this.emit({ t: 'cup', speed: v }); return; }
      if (!s.lipped && cd < CUP * 0.7) { s.lipped = true; const a = ((b.x - cx) * b.vy - (b.y - cy) * b.vx > 0 ? -1 : 1) * 0.16; const { vx } = b; b.vx = (vx * cos(a) - b.vy * sin(a)) * 0.78; b.vy = (vx * sin(a) + b.vy * cos(a)) * 0.78; b.vh = 1.3; b.ground = false; this.emit({ t: 'lip' }); }
    }
    this.gadgets();
    if (s.mode !== 'play') return;
    if (b.h - BALL < c.ground || (deck === null && b.h < c.ground + 0.1)) this.lose(c.wet(b.x, b.y));
  }

  /** Friction, belts, boosters, sand. Returns true if the ball is gone. */
  private surface(deck: Deck, dx: number, dy: number, cd: number) {
    const { s, c } = this, b = s.ball;
    let kind: Floor | 'water' = deck.floor, sx = dx, sy = dy, grip = 1;
    for (const p of c.patches) if (p.kind !== 'wind' && p.shape.d(b.x, b.y) < 0) {
      if (p.kind === 'keys') { const a = rad(p.dir), [x0, y0, x1, y1] = p.shape.box, long = abs(cos(a)) * (x1 - x0) + abs(sin(a)) * (y1 - y0), n = Math.floor((((b.x - (x0 + x1) / 2) * cos(a) + (b.y - (y0 + y1) / 2) * sin(a)) / long + 0.5) * p.n); if (n !== s.key) { s.key = n; if (hypot(b.vx, b.vy) > 0.15) this.emit({ t: 'note', n }); } continue; }
      if (p.kind === 'water') { this.lose(true); return true; }
      if (p.kind === 'belt') { const a = rad(p.dir); sx += cos(a) * p.speed; sy += sin(a) * p.speed; grip = 3.2; }
      else if (p.kind === 'boost') {
        const a = rad(p.dir), k = (p.power ?? 26) * DT, along = b.vx * cos(a) + b.vy * sin(a);
        if (along < 10.5) { b.vx += cos(a) * k; b.vy += sin(a) * k; }
        if (!s.busy) this.emit({ t: 'boost' });
        s.busy = 90;
      } else kind = p.kind;
    }
    let [stop, drag] = GRIP[kind];
    // A touch of goodwill: a slow ball near the cup finds its way.
    const v0 = hypot(b.vx, b.vy);
    if (cd < 0.62 && v0 < 1.5 && v0 > 0.03 && deck.floor !== 'ice') { const k = (3.4 * DT) / (cd || 1); b.vx += (c.def.cup[0] - b.x) * k; b.vy += (c.def.cup[1] - b.y) * k; }
    if (grip > 1) stop *= grip;
    const rx = b.vx - sx, ry = b.vy - sy, v = hypot(rx, ry);
    if (v > 0) { const n = max(0, v - (stop + drag * v) * DT) / v; b.vx = sx + rx * n; b.vy = sy + ry * n; }
    return false;
  }

  private bounce(nx: number, ny: number, wx: number, wy: number, e: number, kick: number) {
    const b = this.s.ball, vn = (b.vx - wx) * nx + (b.vy - wy) * ny;
    if (vn >= 0) return 0;
    const out = max(-vn * e, kick);
    b.vx += nx * (out - vn); b.vy += ny * (out - vn);
    return -vn;
  }

  private walls(d: Deck, t: number) {
    const b = this.s.ball, [u, v] = this.local(d, b.x, b.y, t), list = d.grid.get(gridKey(u, v));
    if (!list) return;
    const m = d.def.move?.(t), lift = m?.h ?? 0, turn = m?.turn ?? 0;
    let best = BALL, nx = 0, ny = 0;
    for (const w of list) {
      const dx = w.bx - w.ax, dy = w.by - w.ay, k = min(1, max(0, ((u - w.ax) * dx + (v - w.ay) * dy) / (dx * dx + dy * dy))), px = w.ax + dx * k, py = w.ay + dy * k, l = hypot(u - px, v - py);
      if (l >= best) continue;
      const base = d.h(px, py) + lift, low = d.def.bridge || d.def.move ? base - 0.3 : -Infinity;
      if (b.h - BALL * 0.5 > base + (w.curb ? CURB : 0) || b.h + BALL * 0.5 < low) continue;
      best = l; nx = (u - px) / (l || 1); ny = (v - py) / (l || 1);
    }
    if (best >= BALL) return;
    if (best < 1e-6) return;
    if (turn) { const c = cos(turn), n = sin(turn), a = nx; nx = a * c - ny * n; ny = a * n + ny * c; }
    b.x += nx * (BALL - best); b.y += ny * (BALL - best);
    const [wx, wy] = this.drift(d, b.x, b.y, t), hit = this.bounce(nx, ny, wx, wy, this.c.def.bounce ?? 0.74, 0);
    if (hit > 0.5) { this.s.walls = (this.s.walls ?? 0) + 1; this.s.banks = (this.s.banks ?? 0) + 1; }
    if (hit > 0.5) this.emit({ t: 'wall', speed: hit, x: b.x - nx * BALL, y: b.y - ny * BALL, h: b.h });
  }

  private bodies(a: Spot, was: Spot | null, thing: Thing, kick: number) {
    const b = this.s.ball;
    if (b.h - BALL * 0.6 > a.z1 || b.h + BALL * 0.6 < a.z0) return;
    const c = cos(a.turn), n = sin(a.turn), dx = b.x - a.x, dy = b.y - a.y, u = dx * c + dy * n, v = -dx * n + dy * c;
    const pu = min(a.hx, max(-a.hx, u)), pv = min(a.hy, max(-a.hy, v)), l = hypot(u - pu, v - pv), reach = a.r + BALL;
    if (l >= reach) return;
    let nu: number, nv: number, push: number;
    if (l > 1e-6) { nu = (u - pu) / l; nv = (v - pv) / l; push = reach - l; }
    else if (a.hx - abs(u) < a.hy - abs(v)) { nu = u < 0 ? -1 : 1; nv = 0; push = a.hx - abs(u) + reach; }
    else { nu = 0; nv = v < 0 ? -1 : 1; push = a.hy - abs(v) + reach; }
    const nx = nu * c - nv * n, ny = nu * n + nv * c;
    // Speed of the body at the point of contact.
    let wx = 0, wy = 0;
    if (was && was !== a) { const q = a.turn - was.turn, w = abs(q) > 1 ? 0 : q / DT, rx = pu * c - pv * n, ry = pu * n + pv * c; wx = (a.x - was.x) / DT - w * ry; wy = (a.y - was.y) / DT + w * rx; }
    b.x += nx * push; b.y += ny * push;
    const hit = this.bounce(nx, ny, wx, wy, 0.62, kick);
    if (thing.kind === 'bell') { if (hit > 0) { this.emit({ t: 'hit', thing, speed: hit }); this.press(thing, knobs(this.c.def.things).indexOf(thing)); } return; }
    if (kick && hit > 0) this.s.bumps = (this.s.bumps ?? 0) + 1;
    if (kick && hit > 0) this.emit({ t: 'bump', thing, x: a.x, y: a.y, h: b.h });
    else if (hit > 0.4) this.emit({ t: 'hit', thing, speed: hit });
  }

  /* ------------------------------------------------ gadgets */

  private gadgets() {
    const { s, c } = this, b = s.ball;
    if (b.ground) knobs(c.def.things).forEach((w, i) => { if (w.kind === 'switch' && hypot(b.x - w.at[0], b.y - w.at[1]) < (w.r ?? 0.42)) this.press(w, i); });
    if (s.busy > 0) return;
    for (const w of c.def.things ?? []) {
      if (w.kind === 'jump' && b.ground && hypot(b.x - w.at[0], b.y - w.at[1]) < (w.r ?? 0.4)) { b.vh = w.up; if (w.push) { b.vx += w.push[0]; b.vy += w.push[1]; } b.ground = false; b.h += 0.02; s.busy = 60; this.emit({ t: 'jump', thing: w }); return; }
      if (w.kind === 'portal') for (const [from, to, sign] of [[w.a, w.b, 1], [w.b, w.a, -1]] as const) if (hypot(b.x - from[0], b.y - from[1]) < 0.42 && abs(b.h - BALL - c.floorAt(...from)) < 0.7) {
        const v = max(2, hypot(b.vx, b.vy)), a = w.out !== undefined && sign === 1 ? rad(w.out) : Math.atan2(b.vy, b.vx), p: P3 = [b.x, b.y, b.h];
        b.x = to[0]; b.y = to[1]; b.h = c.floorAt(...to) + BALL; b.vx = cos(a) * v; b.vy = sin(a) * v; b.vh = 0; s.busy = 160;
        this.emit({ t: 'portal', from: p, to: [b.x, b.y, b.h] });
        return;
      }
      if (w.kind === 'cannon' && hypot(b.x - w.at[0], b.y - w.at[1]) < 0.42 && b.h < c.floorAt(...w.at) + 0.7) { s.mode = 'load'; s.timer = 55 * SUB; s.rail = c.def.things!.indexOf(w); b.vx = b.vy = b.vh = 0; this.emit({ t: 'load' }); return; }
    }
    c.rails.forEach((r, i) => {
      if (s.mode !== 'play') return;
      const dx = b.x - r.entry[0], dy = b.y - r.entry[1], v = b.vx * r.dir[0] + b.vy * r.dir[1];
      if (r.kind === 'pipe') { if (hypot(dx, dy) > 0.42 || abs(b.h - r.entry[2]) > 0.5) return; s.vs = max(r.push, v); s.side = 0; }
      else {
        const f = dx * r.dir[0] + dy * r.dir[1], side = dx * r.dir[1] - dy * r.dir[0];
        if (v < 0.3 || f < 0 || f > 0.35 || abs(side) > 0.62 || abs(b.h - r.entry[2]) > 0.3) return;
        s.vs = v; s.side = side;
      }
      s.mode = 'rail'; s.rail = i; s.s = 0; this.emit({ t: 'rail', rail: r });
    });
  }

  private ride() {
    const { s, c } = this, r = c.rails[s.rail], b = s.ball, i = min(r.n - 1, max(0, Math.floor(s.s / r.step))), k = s.s / r.step - i, p = r.pts, o = i * 3;
    const slope = (p[o + 5] - p[o + 2]) / r.step;
    s.vs -= (c.gravity * slope + 0.15 * s.vs) * DT;
    if (r.kind === 'pipe') s.vs = max(s.vs, r.push * 0.75);
    s.s += s.vs * DT;
    const fade = r.kind === 'loop' ? 1 - min(1, s.s / 0.9) : 0;
    const ox = b.x, oy = b.y, oh = b.h;
    b.x = p[o] + (p[o + 3] - p[o]) * k + r.dir[1] * s.side * fade; b.y = p[o + 1] + (p[o + 4] - p[o + 1]) * k - r.dir[0] * s.side * fade; b.h = p[o + 2] + (p[o + 5] - p[o + 2]) * k;
    b.vx = (b.x - ox) / DT; b.vy = (b.y - oy) / DT; b.vh = (b.h - oh) / DT;
    if (s.s < 0 || s.s >= r.len) {
      const end = s.s >= r.len, d = end ? r.out : r.dir, v = s.vs, last = end ? r.n : 0;
      b.x = p[last * 3]; b.y = p[last * 3 + 1]; b.h = p[last * 3 + 2];
      b.vx = d[0] * v; b.vy = d[1] * v; b.vh = 0; b.ground = true;
      s.mode = 'play'; s.busy = 50; s.still = 0;
    }
  }

  private load() {
    const { s, c } = this, b = s.ball, w = c.def.things![s.rail] as Extract<Thing, { kind: 'cannon' }>, h = c.floorAt(...w.at) + BALL + 0.35;
    b.x += (w.at[0] - b.x) * 0.05; b.y += (w.at[1] - b.y) * 0.05; b.h += (h - b.h) * 0.05;
    if (--s.timer > 0) return;
    b.x = w.at[0]; b.y = w.at[1]; b.h = h;
    [b.vx, b.vy, b.vh] = lob([b.x, b.y, h], [w.to[0], w.to[1], c.floorAt(...w.to) + BALL], w.peak ?? 2, c.gravity);
    b.ground = false; s.mode = 'play'; s.busy = 100; s.still = 0;
    this.emit({ t: 'boom', thing: w });
  }

  private lose(water: boolean) {
    const { s } = this, b = s.ball;
    this.emit({ t: 'out', water, x: b.x, y: b.y, h: b.h });
    s.mode = 'out'; s.timer = 48; s.lost = true; b.vx = b.vy = b.vh = 0;
  }
  private collect() {
    const { s, c } = this, b = s.ball;
    if (s.mode === 'play' && !this.ready) (c.def.things ?? []).forEach((w, i) => { if (w.kind === 'bag' && !((s.bags ?? 0) & (1 << i)) && hypot(b.x - w.at[0], b.y - w.at[1]) < 0.55 && abs(b.h - BALL - c.floorAt(...w.at)) < 0.7) { s.bags = (s.bags ?? 0) | (1 << i); s.treat = w.give; this.emit({ t: 'bag', thing: w }); } });
    for (let i = 0; i < c.coins.length; i++) if (!(s.coins & (1 << i))) { const p = c.coins[i]; if (hypot(b.x - p[0], b.y - p[1]) < 0.46 && abs(b.h - p[2]) < 0.6) { s.coins |= 1 << i; this.emit({ t: 'coin', i, x: p[0], y: p[1], h: p[2] }); } }
  }
}
