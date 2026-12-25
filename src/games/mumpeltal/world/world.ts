import { Rng, clamp, damp } from '@kit/math';
import type { SpeciesId } from '../data/species';
import { alive, type Mon } from '../sim/mon';
import type { Guest } from '../sim/gaeste';
import { piece } from '../data/moebel';
import { HOME, around, middle, solids } from './heim';
import { isNight, type State } from '../state';
import { TILE, type Berry, type Exit, type Face, type GameMap, type Npc, type Pickup, type Spot, type Thing } from './builder';
import { buttonsOf, maps } from './maps';
import type { Button } from './buttons';
import { blocked, carried, kindAt, type Ground } from './walk';

export const FACE: Record<Face, number> = { o: 0, s: Math.PI / 2, w: Math.PI, n: -Math.PI / 2 };
export interface Actor { npc: Npc; x: number; y: number; heading: number; moving: boolean; t: number; home: [number, number]; goal: [number, number] | null; idle: number; alert: number; push: number }
/** A creature one can see walking about. */
export interface Roamer { id: SpeciesId; lvl: number; gold: boolean; x: number; y: number; heading: number; mood: 'ruhig' | 'scheu' | 'mutig'; state: 'bummel' | 'jagt' | 'flieht'; t: number; idle: number; goal: [number, number] | null; seen: number; pop: number; mon?: Mon; guest?: Guest; route?: [number, number][]; want?: Seat | null; play?: Playing | null }
export interface Seat { i: number; seat: number }
/** Somebody on a piece of the meadow; `x`, `y` is the grass it came from. */
export interface Playing extends Seat { t: number; dur: number; x: number; y: number }
export type Target = { t: 'npc'; a: Actor } | { t: 'thing'; o: Thing } | { t: 'pickup'; p: Pickup } | { t: 'berry'; b: Berry } | { t: 'pet'; m: Mon } | { t: 'guest'; r: Roamer } | { t: 'piece'; i: number };
export interface Hooks {
  exit(e: Exit): void; spot(s: Spot): void; wild(r: Roamer): void; trainer(a: Actor): void; use(t: Target): void;
  step(kind: string): void; burnt(): void;
  /** Stepped onto a hidden golden button. */
  gold(b: Button): void;
  /** The yarn is all unrolled. */
  hatch(): void;
  /** The meadow lets time pass for its guests: on the way in, and once a second. */
  visits(live: boolean): void;
  /** Someone brought the ball back. */
  fetched(m: Mon, x: number, y: number): void; bounce(): void;
}
const R = 5, SPEED = 82;
export const VENT = { period: 2.6, hot: 0.95 };

/** Walking about: the player, everyone on the map, wild creatures and what one can touch. Knows nothing about the screen. */
export class World {
  map!: GameMap;
  x = 0; y = 0; heading = Math.PI / 2; moving = false; t = 0; steps = 0;
  actors: Actor[] = []; roamers: Roamer[] = []; target: Target | null = null;
  /** Where the first of the team walks, some steps behind. */
  pal: { x: number; y: number; heading: number; moving: boolean; hop: number; sniff: Button | null; mood: string | null; moodT: number; play?: Playing | null } = { x: 0, y: 0, heading: 0, moving: false, hop: 0, sniff: null, mood: null, moodT: 0 };
  /** The ball of yarn that rolls behind everyone. */
  yarn = { x: 0, y: 0, rot: 0 };
  /** The ball one throws on the meadow. */
  ball: { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; by: Roamer | 'pal' | null } | null = null;
  private still = 0;
  /** A script or a menu has the say. */
  busy = false;
  /** While furnishing, life on the meadow goes on; `lifted` is the piece in the hand. */
  idyll = false; lifted = -1; private tock = 0;
  /** Way to a tapped place. */
  route: [number, number][] = []; private then: Target | null = null;
  grace = 0; time = 0;
  private trail: [number, number][] = [];
  private slide: { to: [number, number]; dir: [number, number] } | null = null;
  private safe: [number, number] = [0, 0];
  private spawnIn = 0; private stuck = 0;
  private rng = new Rng();
  private waits: { left: number; done: () => void }[] = [];
  private walks = new Map<Actor | null, { x: number; y: number; done: () => void; left: number }>();
  private inSpot = new Set<string>(); private outside = false;

  constructor(readonly st: State, private hooks: Hooks) {}
  get home() { return this.map?.id === HOME; }
  private extra: Set<number> | undefined;
  get ground(): Ground { return { map: this.map, flags: this.st.d.flags, gates: this.st.d.gates, extra: this.extra }; }
  /** Something was put up, moved or taken away: everybody gets off, and nobody ends up inside of it. */
  furnish() {
    this.extra = this.home ? solids(this.st.d.moebel, this.map.w) : undefined; this.pal.play = null; if (!this.home) return;
    const out = (o: { x: number; y: number }) => { if (!this.solidAt(o.x, o.y)) return; let d = 1e9, to: [number, number] = [o.x, o.y]; for (let y = 1; y < this.map.h - 1; y++) for (let x = 1; x < this.map.w - 1; x++) { const px = x * TILE + 8, py = y * TILE + 10, q = Math.hypot(px - o.x, py - o.y); if (q < d && !this.solidAt(px, py)) { d = q; to = [px, py]; } } [o.x, o.y] = to; };
    for (const r of this.roamers) { if (r.play) { r.x = r.play.x; r.y = r.play.y; } r.play = r.want = null; r.route = undefined; r.goal = null; r.idle = this.rng.range(0.4, 3); out(r); }
    out(this); out(this.pal); for (const a of this.actors) out(a);
  }
  /** Seats nobody has or is heading for. */
  private seats(i: number): number[] { if (i === this.lifted) return []; const p = this.st.d.moebel[i], n = p ? piece(p[0]).seats ?? 0 : 0, used = new Set([...this.roamers.flatMap((r) => [r.play, r.want]), this.pal.play].filter((q) => q?.i === i).map((q) => q!.seat)); return Array.from({ length: n }, (_, k) => k).filter((k) => !used.has(k)); }
  riders(i: number) { return this.roamers.filter((r) => r.play?.i === i).length + (this.pal.play?.i === i ? 1 : 0); }
  get night() { return !this.map.biome.indoor && isNight(this.st.d.time); }

  load(id: string, x: number, y: number, face: Face) {
    const other = !this.map || this.map.id !== id;
    this.map = maps()[id]; this.x = x * TILE; this.y = y * TILE; this.heading = FACE[face]; this.moving = false; this.slide = null; this.route = []; this.then = null; this.safe = [this.x, this.y];
    if (other) { this.st.d.gates = 0; this.roamers = []; this.inSpot.clear(); }
    this.st.d.flags[`ort:${id}`] = 1; this.outside = false;
    this.pal = { x: this.x - Math.cos(this.heading) * 14, y: this.y - Math.sin(this.heading) * 10, heading: this.heading, moving: false, hop: 0, sniff: null, mood: null, moodT: 0 }; this.ball = null; this.still = 0;
    if (this.solidAt(this.pal.x, this.pal.y)) { this.pal.x = this.x; this.pal.y = this.y; }
    this.yarn.x = this.pal.x; this.yarn.y = this.pal.y; this.trail = [[this.pal.x, this.pal.y]]; this.grace = 1; this.spawnIn = 0;
    this.extra = this.home ? solids(this.st.d.moebel, this.map.w) : undefined;
    this.actors = []; this.refresh();
    if (this.home) { this.hooks.visits(false); this.graze(); } else for (let i = 0; i < 7; i++) this.spawn(true);
  }
  /** Shows and hides people after the story moved on. */
  refresh() {
    const f = this.st.d.flags;
    this.actors = this.map.npcs.filter((n) => !n.when || n.when(f)).map((n) => this.actors.find((a) => a.npc === n) ?? { npc: n, x: n.x * TILE, y: n.y * TILE, heading: FACE[n.face ?? 's'], moving: false, t: this.rng.range(0, 3), home: [n.x * TILE, n.y * TILE], goal: null, idle: this.rng.range(1, 4), alert: 0, push: 0 });
  }
  actor(id: string) { return this.actors.find((a) => a.npc.id === id); }

  /* ---------------------------------------------- for scripts */
  wait(s: number) { return new Promise<void>((done) => this.waits.push({ left: s, done })); }
  walk(id: string | null, x: number, y: number) {
    const a = id === null ? null : this.actor(id);
    if (a === undefined) return Promise.resolve();
    return new Promise<void>((done) => this.walks.set(a, { x, y, done, left: 6 }));
  }
  save() { const { d } = this.st, f = ((Math.round((this.heading / Math.PI) * 2) % 4) + 4) % 4; d.at = { map: this.map.id, x: this.x / TILE, y: this.y / TILE, face: (['o', 's', 'w', 'n'] as const)[f] }; if (this.slide) { d.at.x = this.safe[0] / TILE; d.at.y = this.safe[1] / TILE; } }

  /* ---------------------------------------------- walking */
  private solidAt(px: number, py: number) { return blocked(this.ground, Math.floor(px / TILE), Math.floor(py / TILE)); }
  private free(px: number, py: number) { return !this.solidAt(px - R, py - 5) && !this.solidAt(px + R, py - 5) && !this.solidAt(px - R, py + 1) && !this.solidAt(px + R, py + 1); }
  private move(dx: number, dy: number) {
    const x0 = this.x, y0 = this.y;
    if (dx && this.free(this.x + dx, this.y)) this.x += dx;
    if (dy && this.free(this.x, this.y + dy)) this.y += dy;
    // Round corners by themselves: a thumb is not that exact.
    const n = Math.max(Math.abs(dx), Math.abs(dy)) * 0.8;
    if (this.y === y0 && Math.abs(dy) > Math.abs(dx) * 1.5) for (const s of [1, -1]) for (let k = 2; k <= 9; k += 2) if (this.y === y0 && this.x === x0 + (dx && this.x !== x0 ? dx : 0) && this.free(this.x + s * k, this.y + Math.sign(dy) * 3) && this.free(this.x + s * n, this.y)) { this.x += s * n; return; }
    if (this.x === x0 && Math.abs(dx) > Math.abs(dy) * 1.5) for (const s of [1, -1]) for (let k = 2; k <= 9; k += 2) if (this.x === x0 && this.free(this.x + Math.sign(dx) * 3, this.y + s * k) && this.free(this.x, this.y + s * n)) { this.y += s * n; return; }
  }
  /** Breadth first over tiles; good enough for maps of this size. */
  path(tx: number, ty: number, near = false, who: { x: number; y: number } = this): [number, number][] | null {
    const { w, h } = this.map, g = this.ground, sx = Math.floor(who.x / TILE), sy = Math.floor(who.y / TILE), from = new Int32Array(w * h).fill(-1), q = [sy * w + sx];
    from[q[0]] = q[0]; let hit = -1, best = 1e9, close = -1;
    const people = new Set(this.actors.map((a) => Math.floor(a.y / TILE) * w + Math.floor(a.x / TILE)));
    for (let i = 0; i < q.length && i < 4000; i++) {
      const p = q[i], x = p % w, y = (p / w) | 0, d = Math.abs(x - tx) + Math.abs(y - ty);
      if (d === 0 || (near && d === 1)) { hit = p; break; }
      if (d < best) { best = d; close = p; }
      const k = kindAt(this.map, x, y); if (p !== q[0] && (k === 'eis' || k.startsWith('strom'))) continue;
      for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const a = x + dx, b = y + dy, n = b * w + a; if (a < 0 || b < 0 || a >= w || b >= h || from[n] >= 0 || blocked(g, a, b) || people.has(n)) continue; from[n] = p; q.push(n); }
    }
    // A tap into the bushes leads as close as one gets.
    if (hit < 0 && !near && best <= 3) hit = close;
    if (hit < 0) return null;
    const out: [number, number][] = [];
    for (let p = hit; p !== q[0]; p = from[p]) out.push([(p % w) * TILE + 8, ((p / w) | 0) * TILE + 11]);
    return out.reverse();
  }
  tap(px: number, py: number) {
    // Doors and ways out lie at the very edge of a tile, so take the last bit as well.
    const e = this.map.exits.find((e) => px > e.x * TILE - 12 && px < (e.x + e.w) * TILE + 12 && py > e.y * TILE - 14 && py < (e.y + e.h) * TILE + 14);
    const t = this.pickAt(px, py);
    if (t && !(e && t.t === 'pet') && !(t.t === 'pet' && t.m !== this.st.lead && this.roamers.some((r) => r.mon === t.m && r.play))) { const [x, y] = this.spotOf(t); if (Math.hypot(x - this.x, y - this.y) < 30) { this.route = []; this.hooks.use(t); return; } this.route = this.path(Math.floor(x / TILE), Math.floor(y / TILE), true) ?? []; this.then = this.route.length ? t : null; return; }
    this.then = null; this.route = this.path(Math.floor(px / TILE), Math.floor(py / TILE)) ?? [];
    if (e) { const [ax, ay] = this.route.at(-1) ?? [this.x, this.y], bx = clamp(ax, e.x * TILE + 2, (e.x + e.w) * TILE - 2), by = clamp(ay, e.y * TILE + 2, (e.y + e.h) * TILE - 2); if (Math.hypot(bx - ax, by - ay) < 26) this.route.push([bx, by]); return; }
    const last = this.route.at(-1); if (last && Math.floor(px / TILE) === Math.floor(last[0] / TILE)) { last[0] = clamp(px, last[0] - 3, last[0] + 3); }
  }
  spotOf(t: Target): [number, number] {
    if (t.t === 'guest') return [t.r.x, t.r.y];
    if (t.t === 'piece') { const p = this.st.d.moebel[t.i], { w, h } = piece(p[0]); return [clamp(this.x, p[1] * TILE + 5, (p[1] + w) * TILE - 5), clamp(this.y, p[2] * TILE + 5, (p[2] + h) * TILE - 5)]; }
    return t.t === 'npc' ? [t.a.x, t.a.y] : t.t === 'thing' ? [clamp(this.x, t.o.x * TILE + 5, (t.o.x + t.o.w) * TILE - 5), clamp(this.y, t.o.y * TILE + 5, (t.o.y + t.o.h) * TILE - 5)] : t.t === 'pickup' ? [t.p.x * TILE + 8, t.p.y * TILE + 9] : t.t === 'berry' ? [t.b.x * TILE + 8, t.b.y * TILE + 9] : [this.pal.x, this.pal.y];
  }
  /** Everything one could use right now. */
  private *targets(): Generator<Target> {
    const { d } = this.st;
    if (this.home) { for (const r of this.roamers) if (r.guest && !r.guest.met) yield { t: 'guest', r }; for (const [i, p] of d.moebel.entries()) if (piece(p[0]).verb && (p[0] === 'decke' || (this.st.lead && !this.pal.play && this.seats(i).length))) yield { t: 'piece', i }; }
    for (const a of this.actors) yield { t: 'npc', a };
    for (const o of this.map.things) if (o.use && (!o.when || o.when(d.flags))) yield { t: 'thing', o };
    for (const p of this.map.pickups) if (!d.picked.includes(p.id) && (!p.when || p.when(d.flags))) yield { t: 'pickup', p };
    for (const b of this.map.berries) if ((d.berries[b.id] ?? 0) <= d.time) yield { t: 'berry', b };
  }
  private pickAt(px: number, py: number): Target | null {
    let best: Target | null = null, d = 17; const d0 = this.st.d.moebel;
    for (const t of this.targets()) {
      if (t.t === 'piece') { const [id, x, y] = d0[t.i], { w, h } = piece(id); if (!best && px >= x * TILE && px < (x + w) * TILE && py >= y * TILE - 12 && py < (y + h) * TILE + 2) { best = t; d = 9; } continue; }
      if (t.t === 'thing' && px >= t.o.x * TILE - 4 && px < (t.o.x + t.o.w) * TILE + 4 && py >= t.o.y * TILE - 18 && py < (t.o.y + t.o.h) * TILE + 4) return t;
      const [x, y] = t.t === 'thing' ? [(t.o.x + t.o.w / 2) * TILE, (t.o.y + t.o.h / 2) * TILE] : this.spotOf(t), q = Math.hypot(px - x, (py - y + 6) * 0.8); if (q < d) { d = q; best = t; }
    }
    if (best?.t !== 'guest') for (const r of this.roamers) if (r.mon && !r.play && Math.hypot(px - r.x, py - r.y + 6) < 14) return { t: 'pet', m: r.mon };
    if (!best && this.st.lead && Math.hypot(px - this.pal.x, py - this.pal.y + 6) < 13) return { t: 'pet', m: this.st.lead };
    return best;
  }

  /* ---------------------------------------------- one step */
  step(dt: number, sx: number, sy: number) {
    this.t += dt; this.time += dt; this.grace = Math.max(0, this.grace - dt);
    for (const w of [...this.waits]) if ((w.left -= dt) <= 0) { this.waits.splice(this.waits.indexOf(w), 1); w.done(); }
    if (!this.busy) this.st.d.time += dt;
    let vx = 0, vy = 0; const own = this.walks.get(null);
    if (own) { const gx = own.x * TILE - this.x, gy = own.y * TILE - this.y, l = Math.hypot(gx, gy); if (l < 2 || (own.left -= dt) < 0) { this.walks.delete(null); own.done(); } else { vx = gx / l; vy = gy / l; } }
    else if (!this.busy) {
      if (Math.hypot(sx, sy) > 0.05) { this.route = []; this.then = null; vx = sx; vy = sy; }
      else if (this.route.length) {
        const [gx, gy] = this.route[0], l = Math.hypot(gx - this.x, gy - this.y);
        if (l < 2.5) { this.route.shift(); if (!this.route.length && this.then) { const t = this.then; this.then = null; this.look(...this.spotOf(t)); this.hooks.use(t); } } else { vx = (gx - this.x) / l; vy = (gy - this.y) / l; }
      }
    }
    this.moving = false;
    if (this.slide) this.glide(dt);
    else if (vx || vy) {
      const l = Math.min(1, Math.hypot(vx, vy)), v = SPEED * (own ? 0.8 : 1) * dt, x0 = this.x, y0 = this.y; this.heading = Math.atan2(vy, vx);
      if (own) { this.x += vx * v; this.y += vy * v; } else this.move(vx * v, vy * v);
      const went = Math.hypot(this.x - x0, this.y - y0); this.moving = went > 0.15 * v || l > 0.3;
      if (went < 0.1 * v && this.route.length && (this.stuck += dt) > 0.5) { this.route = []; this.then = null; this.stuck = 0; } else if (went >= 0.1 * v) this.stuck = 0;
      const before = Math.floor(this.steps / 15); this.steps += went; if (this.st.d.wolle && !own) this.st.d.wolle.left = Math.max(0, this.st.d.wolle.left - went); if (Math.floor(this.steps / 15) !== before) this.hooks.step(kindAt(this.map, Math.floor(this.x / TILE), Math.floor(this.y / TILE)));
    }
    if (this.home && !this.busy && (this.tock += dt) > 1) { this.tock = 0; this.hooks.visits(true); }
    this.people(dt); this.follow(dt); this.wilds(dt); this.play(dt);
    if (this.busy || own) { this.target = null; return; }
    this.floor(); if (this.busy) return;
    if (this.secrets()) return;
    this.reachable();
  }
  look(x: number, y: number) { this.heading = Math.atan2(y - this.y, x - this.x); }

  /** Ice and currents take over once one steps on them. */
  private glide(dt: number) {
    const s = this.slide!, [tx, ty] = s.to, gx = tx * TILE + 8 - this.x, gy = ty * TILE + 10 - this.y, l = Math.hypot(gx, gy), v = 118 * dt;
    if (l > v) { this.x += (gx / l) * v; this.y += (gy / l) * v; return; }
    this.x = tx * TILE + 8; this.y = ty * TILE + 10;
    const to = carried(this.ground, tx, ty, ...s.dir); if (!to) { this.slide = null; return; }
    s.dir = [Math.sign(to[0] - tx), Math.sign(to[1] - ty)]; s.to = to;
  }
  private floor() {
    const tx = Math.floor(this.x / TILE), ty = Math.floor(this.y / TILE), k = kindAt(this.map, tx, ty);
    if (!this.slide && (k === 'eis' || k.startsWith('strom'))) {
      // Straight ahead only, so the way over the ice can be planned.
      const c = Math.cos(this.heading), s = Math.sin(this.heading), dir: [number, number] = Math.abs(c) > Math.abs(s) ? [Math.sign(c), 0] : [0, Math.sign(s)], to = this.moving || k !== 'eis' ? carried(this.ground, tx, ty, ...dir) : null;
      if (to) { this.slide = { to, dir: [to[0] - tx, to[1] - ty] }; this.route = []; this.hooks.step(k); return; }
    } else if (!this.slide) this.safeTile(tx, ty);
    if (!this.slide) for (const v of this.map.vents) if (v.x === tx && v.y === ty && this.hot(v.phase)) { [this.x, this.y] = this.safe; this.route = []; this.hooks.burnt(); return; }
    for (const e of this.map.exits) {
      const hit = this.x + 5 > e.x * TILE && this.x - 5 < (e.x + e.w) * TILE && this.y + 5 > e.y * TILE && this.y - 7 < (e.y + e.h) * TILE;
      if (!hit) continue;
      if (e.when && !e.when(this.st.d.flags)) { if (this.outside) return; this.outside = true; this.heading += Math.PI; }
      this.hooks.exit(e); return;
    }
    this.outside = false;
    for (const s of this.map.spots) {
      const inside = this.x > s.x * TILE && this.x < (s.x + s.w) * TILE && this.y > s.y * TILE && this.y < (s.y + s.h) * TILE;
      if (!inside) { this.inSpot.delete(s.id); continue; }
      if (this.inSpot.has(s.id) || (s.when && !s.when(this.st.d.flags))) continue;
      this.inSpot.add(s.id); this.hooks.spot(s); return;
    }
    for (const a of this.actors) if (this.sees(a)) { this.hooks.trainer(a); return; }
  }
  private safeTile(tx: number, ty: number) { if (!this.map.vents.some((v) => Math.abs(v.x - tx) <= 0 && Math.abs(v.y - ty) <= 1)) this.safe = [this.x, this.y]; }
  hot(phase: number) { return ((this.time / VENT.period + phase) % 1) < VENT.hot / VENT.period; }
  /** Pushed back from a door that stays shut. */
  bounce() { const a = this.heading; for (let i = 0; i < 14; i++) { const x = this.x + Math.cos(a), y = this.y + Math.sin(a); if (this.free(x, y)) { this.x = x; this.y = y; } } this.route = []; }

  beaten(n: Npc) { return !!this.st.d.flags[`t:${this.map.id}:${n.id}`]; }
  private sees(a: Actor) {
    const tr = a.npc.trainer; if (!tr?.sight || this.beaten(a.npc) || !this.st.fit) return false;
    const dx = this.x - a.x, dy = this.y - a.y, c = Math.cos(a.heading), s = Math.sin(a.heading), ahead = dx * c + dy * s, side = Math.abs(-dx * s + dy * c);
    if (ahead < 0 || ahead > tr.sight * TILE || side > 11) return false;
    for (let k = 10; k < ahead; k += 8) if (this.solidAt(a.x + c * k, a.y + s * k)) return false;
    return true;
  }

  private people(dt: number) {
    for (const a of this.actors) {
      a.t += dt; a.alert = Math.max(0, a.alert - dt); a.moving = false;
      const w = this.walks.get(a), g: [number, number] | null = w ? [w.x * TILE, w.y * TILE] : a.goal;
      if (g) {
        const dx = g[0] - a.x, dy = g[1] - a.y, l = Math.hypot(dx, dy), v = (w ? 66 : 26) * dt, close = !w && Math.hypot(this.x - a.x, this.y - a.y) < 22;
        if (l < 2 || (w && (w.left -= dt) < 0)) { if (w) { this.walks.delete(a); w.done(); } else { a.goal = null; a.idle = this.rng.range(1.5, 5); } }
        else if (!close) { const nx = a.x + (dx / l) * v, ny = a.y + (dy / l) * v; if (!w && this.solidAt(nx, ny)) a.goal = null; else { a.x = nx; a.y = ny; a.moving = true; a.heading = Math.atan2(dy, dx); } }
      } else if (a.npc.wander && !this.busy && (a.idle -= dt) < 0) { const q = this.rng.range(0, 6.28), r = a.npc.wander * TILE * this.rng.next(); a.goal = [a.home[0] + Math.cos(q) * r, a.home[1] + Math.sin(q) * r]; }
      // People give way slowly, so nobody can lock the player in.
      const dx = this.x - a.x, dy = this.y - a.y, l = Math.hypot(dx, dy);
      if (l < 11 && !this.walks.has(null) && !w) { a.push += dt; if (a.push < 0.7 && l > 0.1) { const k = (11 - l) / l; if (this.free(this.x + dx * k, this.y)) this.x += dx * k; if (this.free(this.x, this.y + dy * k)) this.y += dy * k; } } else a.push = Math.max(0, a.push - dt * 2);
    }
  }
  /** Hidden buttons and the yarn: things that happen by walking. */
  private secrets() {
    const { d } = this.st;
    if (d.wolle && d.wolle.left <= 0 && !this.slide) { this.hooks.hatch(); return true; }
    this.pal.sniff = null;
    for (const b of buttonsOf(this.map.id)) {
      if (d.flags[b.id]) continue; const dx = b.x * TILE + 8 - this.x, dy = b.y * TILE + 10 - this.y, l = Math.hypot(dx, dy);
      if (l < 13) { this.hooks.gold(b); return true; }
      if (l < 88 && d.team.length) this.pal.sniff = b;
    }
    return false;
  }
  /** Throws the ball ahead; everyone on the meadow runs after it. */
  throwBall() { if (this.ball) return; const c = Math.cos(this.heading), s = Math.sin(this.heading); this.ball = { x: this.x + c * 6, y: this.y + s * 6, z: 14, vx: c * 105, vy: s * 105, vz: 95, t: 0, by: null }; }
  private play(dt: number) {
    const b = this.ball; if (!b) return; b.t += dt; if (b.t > 14) { this.ball = null; return; }
    if (!b.by) {
      const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt; if (this.solidAt(nx, b.y)) b.vx *= -0.6; else b.x = nx; if (this.solidAt(b.x, ny)) b.vy *= -0.6; else b.y = ny;
      b.vz -= 330 * dt; b.z += b.vz * dt; if (b.z < 0) { b.z = 0; if (b.vz < -40) this.hooks.bounce(); b.vz = b.vz < -30 ? -b.vz * 0.55 : 0; b.vx *= 0.72; b.vy *= 0.72; }
    }
    const chase = this.roamers.filter((r) => r.mon && !r.play).sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y)).slice(0, 5);
    const run = (o: { x: number; y: number; heading: number }, tx: number, ty: number, v: number) => { const dx = tx - o.x, dy = ty - o.y, l = Math.hypot(dx, dy) || 1, nx = o.x + (dx / l) * v * dt, ny = o.y + (dy / l) * v * dt; if (!this.solidAt(nx, o.y)) o.x = nx; if (!this.solidAt(o.x, ny)) o.y = ny; o.heading = Math.atan2(dy, dx); return l; };
    if (!b.by) {
      if (b.t < 0.35) return;
      for (const [i, r] of chase.entries()) { r.goal = [b.x, b.y]; r.idle = 1; r.route = undefined; r.want = null; if (run(r, b.x + Math.cos(i * 2.4) * 7 * Math.min(1, i), b.y + Math.sin(i * 2.4) * 5 * Math.min(1, i), 62 - i * 3) < 9 && b.z < 9) { b.by = r; return; } }
      if (this.st.lead && !this.pal.play) { const p = this.pal; p.moving = true; if (run(p, b.x, b.y, 58) < 9 && b.z < 9) b.by = 'pal'; }
      return;
    }
    const o = b.by === 'pal' ? this.pal : b.by, m = b.by === 'pal' ? this.st.lead : b.by.mon; if (!m) { this.ball = null; return; }
    if (b.by === 'pal') this.pal.moving = true; else { b.by.goal = [this.x, this.y]; b.by.idle = 1; }
    const l = run(o, this.x, this.y, 68); b.x = o.x + Math.cos(o.heading) * 7; b.y = o.y + 1; b.z = 5;
    if (l < 21) { this.ball = null; this.trail = [[this.pal.x, this.pal.y]]; this.hooks.fetched(m, o.x, o.y); }
  }
  private follow(dt: number) {
    if (this.pal.play) { const p = this.pal, q = p.play!; if (!this.busy) q.t += dt; if (q.t > q.dur || Math.hypot(this.x - p.x, this.y - p.y) > 84) { p.x = q.x; p.y = q.y; p.play = null; p.hop = 1; this.trail = [[p.x, p.y]]; } return; }
    const p = this.pal, last = this.trail.at(-1)!, y = this.yarn, yx = p.x - y.x, yy = p.y - y.y, yl = Math.hypot(yx, yy);
    if (yl > 60) { y.x = p.x; y.y = p.y; } else if (yl > 13) { const k = (yl - 13) / yl, s = Math.min(1, 9 * dt); y.x += yx * k * s; y.y += yy * k * s; y.rot += ((yx < 0 ? -1 : 1) * yl * k * s) / 6; }
    p.hop = Math.max(0, p.hop - dt * 2.4);
    // After a while of standing around it shows how it feels.
    p.moodT = Math.max(0, p.moodT - dt); this.still = this.moving || this.busy ? 0 : this.still + dt;
    if (this.still > 4) { this.still = -9; const m = this.st.lead; if (m) { p.moodT = 2.2; p.mood = m.hp < m.lvl ? 'fx-tropfen' : this.night ? 'fx-zz' : m.heart > 50 ? 'fx-herz' : this.map.biome.indoor ? 'fx-funkeln' : 'fx-note'; p.hop = 1; } }
    if (this.ball && this.ball.t > 0.35) return;
    // Its nose is better than yours: it runs ahead and digs.
    if (p.sniff && !this.busy) {
      const gx = p.sniff.x * TILE + 8 - p.x, gy = p.sniff.y * TILE + 12 - p.y, l = Math.hypot(gx, gy); let clear = true; for (let k = 8; k < l; k += 8) if (this.solidAt(p.x + (gx / l) * k, p.y + (gy / l) * k)) clear = false;
      if (clear) { p.moving = l > 9; if (p.moving) { p.x += (gx / l) * SPEED * dt; p.y += (gy / l) * SPEED * dt; p.heading = Math.atan2(gy, gx); } else if (p.hop <= 0) p.hop = 0.8; this.trail = [[p.x, p.y]]; return; }
    }
    if (Math.hypot(this.x - last[0], this.y - last[1]) > 2) this.trail.push([this.x, this.y]);
    if (this.trail.length > 60) this.trail.shift();
    let far = Math.hypot(this.x - p.x, this.y - p.y); p.moving = false;
    if (far > 90) { [p.x, p.y] = [this.x, this.y]; this.trail = [[this.x, this.y]]; far = 0; }
    if (far > 19 && this.trail.length) {
      const [gx, gy] = this.trail[0], dx = gx - p.x, dy = gy - p.y, l = Math.hypot(dx, dy), v = SPEED * dt * (far > 30 ? 1.35 : 1.02);
      if (l <= v) { [p.x, p.y] = [gx, gy]; this.trail.shift(); } else { p.x += (dx / l) * v; p.y += (dy / l) * v; p.heading = Math.atan2(dy, dx); }
      p.moving = true;
    }
  }

  /* ---------------------------------------------- wild ones */
  private spawn(first = false) {
    const m = this.map; if (!m.wild.length || this.roamers.length >= 7) return;
    for (let i = 0; i < 24; i++) {
      const tx = clamp(Math.floor(this.x / TILE) + this.rng.int(-13, 13), 0, m.w - 1), ty = clamp(Math.floor(this.y / TILE) + this.rng.int(-15, 15), 0, m.h - 1), d = Math.hypot(tx - this.x / TILE, ty - this.y / TILE);
      if (!m.tall[ty * m.w + tx] || d < (first ? 4 : 6.5)) continue;
      const when = this.night ? 'nacht' : 'tag', list = m.wild.filter((w) => !w[4] || w[4] === when), [id, , lo, hi] = this.rng.weighted(list, (w) => w[1]), r = this.rng.next();
      this.roamers.push({ id, lvl: this.rng.int(lo, hi), gold: this.rng.chance(1 / 128), x: tx * TILE + 8, y: ty * TILE + 11, heading: this.rng.range(0, 6.28), mood: r < 0.25 ? 'scheu' : r < 0.6 ? 'mutig' : 'ruhig', state: 'bummel', t: this.rng.range(0, 4), idle: this.rng.range(0, 3), goal: null, seen: 0, pop: 0 });
      return;
    }
  }
  /** The meadow is home to everyone who is not travelling. */
  graze() {
    const m = this.map; this.roamers = []; for (const g of this.st.d.besuch.here) this.arrive(g, false);
    for (const mon of this.st.d.meadow.slice(0, 40)) for (let i = 0; i < 30; i++) {
      const tx = this.rng.int(3, m.w - 4), ty = this.rng.int(4, m.h - 4); if (blocked(this.ground, tx, ty)) continue;
      this.roamers.push({ id: mon.id, lvl: mon.lvl, gold: !!mon.gold, x: tx * TILE + 8, y: ty * TILE + 10, heading: this.rng.range(0, 6.28), mood: 'ruhig', state: 'bummel', t: this.rng.range(0, 4), idle: this.rng.range(0, 4), goal: null, seen: 0, pop: 1, mon }); break;
    }
  }
  /** A wild one comes to visit, through the gate or as if it had been here all along. */
  arrive(guest: Guest, live: boolean) {
    const m = this.map; let x = 28, y = 11 + this.rng.int(0, 1); if (!live) for (let i = 0; i < 40; i++) { x = this.rng.int(3, m.w - 6); y = this.rng.int(4, m.h - 4); if (!blocked(this.ground, x, y)) break; }
    const r: Roamer = { id: guest.id, lvl: 1, gold: guest.gold, x: x * TILE + 8, y: y * TILE + 10, heading: Math.PI, mood: 'ruhig', state: 'bummel', t: this.rng.range(0, 4), idle: 0, goal: null, seen: 0, pop: live ? 0 : 1, guest }; this.roamers.push(r); this.choose(r, true); return r;
  }
  /** Picks a piece with a free seat, or a patch of grass. */
  private choose(r: Roamer, eager = false) {
    const list = this.st.d.moebel.flatMap((p, i) => (piece(p[0]).seats && (p[0] !== 'decke' || (r.guest && this.st.d.besuch.food)) ? this.seats(i).slice(0, 1).map((seat) => ({ i, seat })) : []));
    if (list.length && this.rng.chance(eager ? 0.9 : 0.5)) {
      const s = this.rng.pick(list), p = this.st.d.moebel[s.i], to = around(this.map, this.extra ?? new Set(), p), at = to.length ? this.rng.pick(to.slice(0, 3)) : null, way = at && this.path(at[0], at[1], false, r);
      if (at && way) { r.want = s; r.route = way; return; }
    }
    // A few steps across the grass, around whatever stands there.
    for (let i = 0; i < 8; i++) { const x = Math.floor(r.x / TILE) + this.rng.int(-4, 4), y = Math.floor(r.y / TILE) + this.rng.int(-3, 3); if (blocked(this.ground, x, y)) continue; const way = this.path(x, y, false, r); if (way && way.length < 9) { r.route = way; return; } }
    r.idle = 1;
  }
  /** Life on the meadow: strolling, playing, dozing. */
  private romp(r: Roamer, dt: number) {
    if (r.play) { const p = r.play; p.t += dt; if (p.t > p.dur) { r.x = p.x; r.y = p.y; r.play = null; r.idle = this.rng.range(0.6, 3); } return; }
    if (r.route) {
      const to = r.route[0];
      if (!to) { r.route = undefined; const w = r.want; r.want = null; if (w && this.st.d.moebel[w.i]) { r.play = { ...w, t: 0, dur: this.rng.range(9, 20), x: r.x, y: r.y }; [r.x, r.y] = middle(this.st.d.moebel[w.i]); } else r.idle = this.rng.range(1, 5); return; }
      const dx = to[0] - r.x, dy = to[1] - r.y, l = Math.hypot(dx, dy), v = (r.want ? 40 : 22) * dt; if (l <= v) { [r.x, r.y] = to; r.route.shift(); } else { r.x += (dx / l) * v; r.y += (dy / l) * v; r.heading = Math.atan2(dy, dx); } return;
    }
    if ((r.idle -= dt) < 0) this.choose(r);
  }
  /** The first of the team has a go. */
  playPal(i: number) { const [seat] = this.seats(i); if (seat === undefined) return; const p = this.pal; p.play = { i, seat, t: 0, dur: 9, x: p.x, y: p.y }; [p.x, p.y] = middle(this.st.d.moebel[i]); }
  private wilds(dt: number) {
    const { map } = this, home = this.home, tall = (x: number, y: number) => home ? !this.solidAt(x, y) : !!map.tall[Math.floor(y / TILE) * map.w + Math.floor(x / TILE)];
    if (!home && !this.busy && (this.spawnIn -= dt) < 0) { this.spawnIn = this.rng.range(1.2, 3); this.spawn(); }
    for (const r of [...this.roamers]) {
      r.t += dt; r.pop = Math.min(1, r.pop + dt * 3); if (this.busy && !this.idyll) continue;
      if (home && !(this.ball && r.goal && !r.play)) { this.romp(r, dt); continue; }
      const dx = this.x - r.x, dy = this.y - r.y, d = Math.hypot(dx, dy), calm = this.grace > 0 || !this.st.fit;
      r.seen = Math.max(0, r.seen - dt);
      if (!home && d > 15 * TILE) { this.roamers.splice(this.roamers.indexOf(r), 1); continue; }
      if (!home && !calm && r.state === 'bummel' && d < 62 && r.mood !== 'ruhig') { r.state = r.mood === 'mutig' ? 'jagt' : 'flieht'; r.seen = 0.8; r.idle = 0.45; }
      if (r.state !== 'bummel' && (d > 104 || calm)) { r.state = 'bummel'; r.goal = null; }
      let gx = 0, gy = 0, v = 20;
      if (r.state === 'jagt') { if ((r.idle -= dt) > 0) { r.heading = Math.atan2(dy, dx); continue; } gx = dx; gy = dy; v = 62; }
      else if (r.state === 'flieht') { if ((r.idle -= dt) > 0) continue; gx = -dx; gy = -dy; v = 64; }
      else if (r.goal) { gx = r.goal[0] - r.x; gy = r.goal[1] - r.y; if (Math.hypot(gx, gy) < 2) { r.goal = null; r.idle = this.rng.range(0.8, 3.5); gx = gy = 0; } }
      else if ((r.idle -= dt) < 0) { const a = this.rng.range(0, 6.28), l = this.rng.range(12, 40); r.goal = [r.x + Math.cos(a) * l, r.y + Math.sin(a) * l * 0.8]; }
      const l = Math.hypot(gx, gy);
      if (l > 0.5) {
        const nx = r.x + (gx / l) * v * dt, ny = r.y + (gy / l) * v * dt, ok = (x: number, y: number) => (r.state === 'jagt' ? !this.solidAt(x, y) : tall(x, y));
        if (ok(nx, ny)) { r.x = nx; r.y = ny; } else if (ok(nx, r.y)) r.x = nx; else if (ok(r.x, ny)) r.y = ny; else r.goal = null;
        r.heading = Math.atan2(gy, gx);
      }
      if (!home && !calm && d < 12) { this.hooks.wild(r); return; }
    }
  }
  remove(r: Roamer) { const i = this.roamers.indexOf(r); if (i >= 0) this.roamers.splice(i, 1); }

  /** The one thing the button in the corner would use. */
  private reachable() {
    let best: Target | null = null, bd = 27;
    const c = Math.cos(this.heading), s = Math.sin(this.heading);
    for (const t of this.targets()) { const [x, y] = this.spotOf(t), dx = x - this.x, dy = y - this.y, d = Math.hypot(dx, dy); if (d > 27) continue; const q = d - ((dx * c + dy * s) / (d || 1)) * 9; if (q < bd) { bd = q; best = t; } }
    if ((!best || best.t === 'piece') && this.home) for (const r of this.roamers) { if (r.play) continue; const d = Math.hypot(r.x - this.x, r.y - this.y); if (r.mon && d < 24 && d < bd) { bd = d; best = { t: 'pet', m: r.mon }; } }
    this.target = best;
  }
  get lead(): Mon | undefined { return this.st.d.team.find(alive) ?? this.st.d.team[0]; }
  camera(cx: number, cy: number, w: number, h: number, dt: number, to?: [number, number]): [number, number] {
    const W = this.map.w * TILE, H = this.map.h * TILE, gx = to ? to[0] : this.x + (this.moving ? Math.cos(this.heading) * 10 : 0), gy = to ? to[1] : this.y - 8, fit = (v: number, view: number, size: number) => (size <= view ? (size - view) / 2 : clamp(v - view / 2, 0, size - view));
    const x = fit(gx, w, W), y = fit(gy, h, H); return dt > 0 ? [damp(cx, x, 7, dt), damp(cy, y, 7, dt)] : [x, y];
  }
}
