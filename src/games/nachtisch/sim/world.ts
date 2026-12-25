import { T, faces, mid, parse, route, type Kind, type Level, type LevelDef, type Spot } from './level.ts';

/** Sneaking takes exactly 28 steps per tile, which lets the solver plan in whole tiles. */
export const SNEAK = (T * 60) / 28, RUN = 76, CHEEKS = 8, REACH = 92;
const TAU = Math.PI * 2;
export const turnBy = (a: number, b: number) => { const d = (b - a) % TAU; return d > Math.PI ? d - TAU : d < -Math.PI ? d + TAU : d; };

export interface Trait {
  /** Sight in px and half its angle. A half angle of π is a circle. */
  sight: number; half: number;
  /** How well somebody hears; 0 is deaf. */
  ears: number; walk: number; run: number;
}
export const TRAITS: Record<Kind, Trait> = {
  katze: { sight: 86, half: 0.55, ears: 1, walk: 25, run: 64 },
  robo: { sight: 104, half: 0.24, ears: 0, walk: 32, run: 56 },
  papagei: { sight: 112, half: 0.36, ears: 0.7, walk: 0, run: 0 },
  dackel: { sight: 46, half: 0.75, ears: 1.5, walk: 27, run: 60 },
  zwerg: { sight: 132, half: 0.22, ears: 0, walk: 0, run: 0 },
  eule: { sight: 27, half: Math.PI, ears: 0, walk: 38, run: 120 },
  geist: { sight: 38, half: Math.PI, ears: 0.8, walk: 20, run: 44 },
};
export const isStatue = (k: Kind) => k === 'papagei' || k === 'zwerg';
export const flies = (k: Kind) => k === 'eule' || k === 'geist';

export type Mood = 'ruhig' | 'stutzt' | 'hin' | 'schaut' | 'jagt' | 'spur' | 'aus' | 'ruft';
export interface Guard {
  k: Kind; n: number; x: number; y: number; px: number; py: number; h: number; mood: Mood; t: number;
  /** How sure somebody is of having seen Bommel, 0..1. */
  sure: number;
  /** Point of the round somebody is heading for, and the wait there. */
  at: number; wait: number; asleep: boolean; moving: boolean;
  tx: number; ty: number; path: number[]; repath: number; lost: number; dwell: number; clock: number; seenAgo: number;
}
export interface Treat { id: string; order: boolean; x: number; y: number; hx: number; hy: number; state: 'da' | 'backe' | 'flug' | 'zuhause' }
export interface Flight { item: number; x0: number; y0: number; x1: number; y1: number; t: number }
export interface Hero {
  x: number; y: number; px: number; py: number; h: number; vx: number; vy: number;
  cup: boolean; still: number; stepD: number; run: boolean; hidden: boolean;
  /** Seconds on the way through a mouse hole. */
  hole: number; to: number; lock: number;
  cheeks: number[]; grabbed: number; grabber: number; safe: number;
}
export type Ev = { t: string; x: number; y: number; r?: number; n?: number; id?: string; k?: Kind };
export interface Pad { x: number; y: number; cup?: boolean; /** Lands here; without cheeks full of treats Bommel squeaks. */ spit?: Spot | null }
export type Help = 'socken' | 'backen' | 'nase' | 'knopf' | 'murmel' | 'flink' | 'schummer';

const PLAIN = ['hero', 'guards', 'treats', 'flights', 'open', 'lit', 'clockT', 'ducks', 'trail', 'told', 'time', 'seen', 'caught', 'button', 'marbles'] as const;

export class World {
  readonly level: Level;
  hero: Hero; guards: Guard[]; treats: Treat[]; flights: Flight[] = [];
  open: string[] = []; lit: boolean[]; clockT: number[]; ducks: { x: number; y: number; vx: number; vy: number; t: number; q: number }[];
  trail: { x: number; y: number; t: number }[] = []; told: number[] = [];
  time = 0; seen = 0; caught = 0; button: boolean; marbles: number;
  events: Ev[] = [];

  constructor(readonly def: LevelDef, readonly helps: Help[] = []) {
    const L = (this.level = parse(def)), h = L.home;
    this.hero = { x: h.x, y: h.y, px: h.x, py: h.y, h: Math.PI / 2, vx: 0, vy: 0, cup: false, still: 0, stepD: 0, run: false, hidden: false, hole: 0, to: 0, lock: -1, cheeks: [], grabbed: 0, grabber: -1, safe: 0 };
    this.guards = def.guards.map((g, n) => { const p = L.points[route(g)[0].at]; return { k: g.k, n, x: p.x, y: p.y, px: p.x, py: p.y, h: faces(g)[0], mood: 'ruhig', t: 0, sure: 0, at: 0, wait: route(g)[0].wait, asleep: !!g.asleep, moving: false, tx: 0, ty: 0, path: [], repath: 0, lost: 0, dwell: 0, clock: 0, seenAgo: 9 }; });
    this.treats = L.loot.map((l) => ({ id: l.id, order: l.order, x: l.x, y: l.y, hx: l.x, hy: l.y, state: 'da' }));
    this.lit = L.lamps.map(() => true); this.clockT = L.clocks.map(() => 0);
    this.ducks = L.ducks.map((i) => ({ ...mid(i, L.w), vx: 0, vy: 0, t: 0, q: 0 }));
    this.button = helps.includes('knopf'); this.marbles = helps.includes('murmel') ? 3 : 0;
  }

  /** Everything that changes, for a save or a copy. */
  plain() { return Object.fromEntries(PLAIN.map((k) => [k, this[k]])); }
  restore(d: Record<string, unknown>) { for (const k of PLAIN) if (d[k] !== undefined) (this as any)[k] = structuredClone(d[k]); return this; }
  clone() { return new World(this.def, this.helps).restore(this.plain()); }

  emit(t: string, x = this.hero.x, y = this.hero.y, more: Partial<Ev> = {}) { this.events.push({ t, x, y, ...more }); }

  /* ------------------------------------------------------------ the place */
  tile(x: number, y: number) { const { w, h, tiles } = this.level, a = Math.floor(x / T), b = Math.floor(y / T); return a < 0 || b < 0 || a >= w || b >= h ? '#' : tiles[b * w + a]; }
  index(x: number, y: number) { return Math.floor(y / T) * this.level.w + Math.floor(x / T); }
  blocks(c: string) { return c === '#' || c === 'T' || c === 'L' || c === '+' || ((c === 'D' || c === 'E') && !this.open.includes(c)); }
  /** Guards also stay out of holes and from under the furniture. */
  bars(c: string) { return this.blocks(c) || c === 'U' || c === 'O' || c === 'Q' || c === '@'; }
  opaque(c: string) { return c === '#' || c === 'T' || ((c === 'D' || c === 'E') && !this.open.includes(c)); }

  /** How far one can look from a point in a direction. */
  ray(x: number, y: number, a: number, max: number) {
    const dx = Math.cos(a), dy = Math.sin(a), sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, { w, h, tiles } = this.level;
    let i = Math.floor(x / T), j = Math.floor(y / T), d = 0;
    const kx = Math.abs(T / dx), ky = Math.abs(T / dy);
    let nx = (dx > 0 ? (i + 1) * T - x : x - i * T) / (Math.abs(dx) || 1e-9), ny = (dy > 0 ? (j + 1) * T - y : y - j * T) / (Math.abs(dy) || 1e-9);
    while (d < max) {
      if (nx < ny) { d = nx; nx += kx; i += sx; } else { d = ny; ny += ky; j += sy; }
      if (i < 0 || j < 0 || i >= w || j >= h || this.opaque(tiles[j * w + i])) return Math.min(d, max);
    }
    return max;
  }
  clear(x0: number, y0: number, x1: number, y1: number) { const d = Math.hypot(x1 - x0, y1 - y0); return d < 1 || this.ray(x0, y0, Math.atan2(y1 - y0, x1 - x0), d) >= d - 0.01; }
  bright(x: number, y: number) {
    if (!this.def.dark && !this.lit.length) return true;
    return this.level.lamps.some((l, n) => { const p = mid(l, this.level.w); return this.lit[n] && Math.hypot(p.x - x, p.y - y) < 60; });
  }
  sight(g: Guard) { const s = TRAITS[g.k]; return s.sight * (this.has('schummer') ? 0.86 : 1) * (this.def.dark && !flies(g.k) ? 0.6 : 1) * (g.mood === 'jagt' ? 1.25 : 1); }
  /** Somebody who sleeps, is switched off or has caught Bommel sees nothing. */
  blind(g: Guard) { return (g.asleep && g.mood === 'ruhig') || g.mood === 'aus' || this.hero.grabbed > 0; }
  sees(g: Guard, x: number, y: number) {
    if (this.blind(g)) return false;
    const d = Math.hypot(x - g.x, y - g.y), s = TRAITS[g.k];
    // A lit spot is seen from afar even in a dark flat.
    const far = this.def.dark && !flies(g.k) && this.bright(x, y) ? s.sight * (this.has('schummer') ? 0.86 : 1) : this.sight(g);
    if (d > far) return false;
    if (s.half < 3 && d > 4 && Math.abs(turnBy(g.h, Math.atan2(y - g.y, x - g.x))) > s.half) return false;
    return flies(g.k) || this.clear(g.x, g.y, x, y);
  }

  /** Way over tiles for somebody who walks, without the tile they stand on. */
  way(x0: number, y0: number, x1: number, y1: number): number[] | null {
    const { w, h, tiles } = this.level, from = this.index(x0, y0), to = this.index(x1, y1);
    if (from === to) return [];
    const back = new Int32Array(w * h).fill(-1), q = [from]; back[from] = from;
    for (let n = 0; n < q.length; n++) {
      const i = q[n];
      for (const s of [1, -1, w, -w]) {
        const j = i + s;
        if (j < 0 || j >= w * h || back[j] >= 0 || this.bars(tiles[j])) continue;
        back[j] = i;
        if (j === to) { const out = [j]; for (let k = i; k !== from; k = back[k]) out.push(k); return out.reverse(); }
        q.push(j);
      }
    }
    return null;
  }
  /** The nearest tile to a place that a walker can reach. */
  private near(g: Guard, x: number, y: number): Spot | null {
    const { w, h, tiles } = this.level; let best: Spot | null = null, d0 = 40;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const a = i * T + 8, b = j * T + 8, d = Math.hypot(a - x, b - y);
      if (d < d0 && !this.bars(tiles[j * w + i]) && this.way(g.x, g.y, a, b)) { d0 = d; best = { x: a, y: b }; }
    }
    return best;
  }

  /* ------------------------------------------------------------ noise */
  noise(x: number, y: number, r: number, lure = false) {
    if (r > 20) this.emit('laut', x, y, { r });
    for (const g of this.guards) {
      const s = TRAITS[g.k];
      if (g.mood === 'jagt' || g.mood === 'aus' || g.mood === 'ruft') continue;
      const d = Math.hypot(g.x - x, g.y - y);
      // The robot is deaf, but it cannot resist something lying on its floor.
      if (g.k === 'robo' ? !(lure && d < 110) : d > r * s.ears * (flies(g.k) || this.clear(g.x, g.y, x, y) ? 1 : 0.68)) continue;
      this.wonder(g, x, y, lure ? 3.6 : 1.8);
    }
  }
  private wonder(g: Guard, x: number, y: number, dwell: number) {
    const fresh = g.mood === 'ruhig' || g.mood === 'spur';
    g.tx = x; g.ty = y; g.dwell = Math.max(dwell, fresh ? 0 : g.dwell); g.asleep && fresh && this.emit('wach', g.x, g.y, { k: g.k });
    if (!fresh && g.mood !== 'schaut') return;
    g.mood = 'stutzt'; g.t = 0; g.path = []; g.moving = false;
    if (fresh) this.emit('huh', g.x, g.y, { k: g.k });
  }

  /* ------------------------------------------------------------ one step */
  step(dt: number, pad: Pad) {
    const h = this.hero;
    this.time += dt;
    h.px = h.x; h.py = h.y; for (const g of this.guards) { g.px = g.x; g.py = g.y; }
    if (h.grabbed > 0) { this.carried(dt); return; }
    h.safe = Math.max(0, h.safe - dt);
    if (h.hole > 0) this.tunnel(dt); else this.walk(dt, pad);
    this.fly(dt); this.things(dt);
    for (const g of this.guards) this.guard(g, dt);
  }

  has(h: Help) { return this.helps.includes(h); }
  get load() { return this.hero.cheeks.length / CHEEKS; }
  get heavy() { return this.load * (this.has('backen') ? 0.4 : 1); }

  private walk(dt: number, pad: Pad) {
    const h = this.hero, L = this.level;
    if (pad.cup) { h.cup = !h.cup; h.still = 0; this.emit(h.cup ? 'becher' : 'becherweg'); }
    if (pad.spit) this.spit(pad.spit);
    const m = Math.min(1, Math.hypot(pad.x, pad.y));
    h.run = m > 0.72 && !h.cup;
    const v = m < 0.05 ? 0 : h.cup ? 21 : h.run ? RUN * (this.has('flink') ? 1.12 : 1) * (1 - 0.3 * this.heavy) : SNEAK;
    h.still = v ? 0 : h.still + dt;
    h.vx = v ? (pad.x / m) * v : 0; h.vy = v ? (pad.y / m) * v : 0;
    const x0 = h.x, y0 = h.y;
    if (v) { h.h = Math.atan2(pad.y, pad.x); this.move(h.vx * dt, h.vy * dt); }
    const went = Math.hypot(h.x - x0, h.y - y0), c = this.tile(h.x, h.y), i = this.index(h.x, h.y), floor = L.ground[i];
    h.hidden = c === 'U';
    if (went) {
      h.stepD += went;
      if (h.stepD > (h.run ? 15 : 10)) {
        h.stepD = 0;
        const loud = floor === ',' ? 0.35 : floor === ':' ? 1.45 : floor === '!' ? 2 : floor === '~' ? 1.6 : 1, socks = this.has('socken') ? 0.6 : 1;
        if (h.run) this.noise(h.x, h.y, 46 * loud * socks * (1 + 0.55 * this.heavy));
        else if (floor === '!') this.noise(h.x, h.y, 62 * socks);
        this.emit(floor === '!' ? 'knarz' : floor === '~' ? 'platsch' : h.run ? 'tapp' : 'tipp');
        if (floor !== '~') this.trail.push({ x: h.x, y: h.y, t: this.time });
        while (this.trail.length && this.trail[0].t < this.time - 9) this.trail.shift();
      }
    }
    if (h.lock >= 0 && h.lock !== i) h.lock = -1;
    if (h.lock < 0) this.enter(c, i);
    this.pick();
    if (Math.hypot(h.x - L.home.x, h.y - L.home.y) < 9) this.deliver();
  }

  private solid(x: number, y: number) { for (const [a, b] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) if (this.blocks(this.tile(x + a, y + b))) return true; return false; }
  private move(dx: number, dy: number) {
    const h = this.hero;
    if (!this.solid(h.x + dx, h.y)) h.x += dx;
    else if (Math.abs(dx) > Math.abs(dy) * 1.5) this.slip(dx, 0);
    if (!this.solid(h.x, h.y + dy)) h.y += dy;
    else if (Math.abs(dy) > Math.abs(dx) * 1.5) this.slip(0, dy);
  }
  /** Rounds a corner for a thumb that is a few pixels off. */
  private slip(dx: number, dy: number) {
    const h = this.hero, v = Math.abs(dx + dy);
    for (let n = 1; n <= 7; n++) for (const s of [-1, 1]) {
      const x = h.x + (dy ? s * n : dx), y = h.y + (dx ? s * n : dy);
      if (this.solid(x, y)) continue;
      const step = Math.min(v, n) * s, a = h.x + (dy ? step : 0), b = h.y + (dx ? step : 0);
      if (!this.solid(a, b)) { h.x = a; h.y = b; }
      return;
    }
  }

  private enter(c: string, i: number) {
    const h = this.hero, L = this.level;
    if ((c === 'O' || c === 'Q') && !h.cup) { const p = mid(i, L.w); if (Math.hypot(p.x - h.x, p.y - h.y) < 6) { h.hole = 28 / 60; h.to = L.holes[i]; this.emit('loch'); } return; }
    if (c === 'P' || c === 'B') { const key = c === 'P' ? 'D' : 'E'; if (!this.open.includes(key)) { this.open.push(key); this.emit('knopf'); for (const d of L.doors) if (d.key === key) { const p = mid(d.i, L.w); this.emit('tuer', p.x, p.y); } } }
    if (c === '%') { const n = L.clocks.indexOf(i); if (this.clockT[n] <= 0) { this.clockT[n] = 7; this.emit('aufziehen', h.x, h.y); } h.lock = i; }
    if (c === '=') { const s = L.switches.find((q) => q.i === i)!; this.lit[s.lamp] = !this.lit[s.lamp]; const p = mid(L.lamps[s.lamp], L.w); this.emit(this.lit[s.lamp] ? 'lichtan' : 'lichtaus', p.x, p.y); h.lock = i; }
    const tip = L.tips.findIndex((t) => t.i === i);
    if (tip >= 0 && !this.told.includes(tip)) { this.told.push(tip); this.emit('tipp!', h.x, h.y, { id: L.tips[tip].text }); }
  }
  private tunnel(dt: number) {
    const h = this.hero; h.hidden = true; h.vx = h.vy = 0;
    h.hole -= dt;
    if (h.hole > 1e-6) return;
    h.hole = 0; Object.assign(h, mid(h.to, this.level.w)); h.px = h.x; h.py = h.y; h.lock = h.to; h.hidden = false; this.emit('lochraus');
  }

  private pick() {
    const h = this.hero;
    if (h.cup) return;
    this.treats.forEach((t, n) => {
      if (t.state !== 'da' || Math.hypot(t.x - h.x, t.y - h.y) > 10) return;
      if (h.cheeks.length >= CHEEKS) { if (h.stepD === 0) this.emit('voll'); return; }
      t.state = 'backe'; h.cheeks.push(n); this.emit('mampf', t.x, t.y, { id: t.id, n: h.cheeks.length });
    });
  }
  private deliver() {
    const h = this.hero;
    if (h.cheeks.length) {
      for (const n of h.cheeks) this.treats[n].state = 'zuhause';
      this.emit('abladen', h.x, h.y, { n: h.cheeks.length }); h.cheeks = [];
    }
  }
  get atHome() { const { home } = this.level, h = this.hero; return Math.hypot(h.x - home.x, h.y - home.y) < 12; }
  /** The guests have what they ordered. */
  get served() { return this.treats.every((t) => !t.order || t.state === 'zuhause'); }
  get cleared() { return this.treats.every((t) => t.state === 'zuhause'); }

  /** Where something spat out towards a point really lands. */
  landing(x: number, y: number): Spot {
    const h = this.hero, a = Math.atan2(y - h.y, x - h.x), d = Math.min(REACH, Math.hypot(x - h.x, y - h.y));
    for (let r = Math.min(d, this.ray(h.x, h.y, a, d) - (d < 6 ? 0 : 5)); r > 6; r -= 3) { const p = { x: h.x + Math.cos(a) * r, y: h.y + Math.sin(a) * r }; if (!this.solid(p.x, p.y) && !'OQ@U'.includes(this.tile(p.x, p.y))) return p; }
    return { x: h.x, y: h.y };
  }
  private spit(to: Spot) {
    const h = this.hero;
    if (h.cup) { h.cup = false; this.emit('becherweg'); }
    h.h = Math.atan2(to.y - h.y, to.x - h.x);
    if (!h.cheeks.length && !this.marbles) { this.emit('fiep'); this.noise(h.x, h.y, 104, true); return; }
    const p = this.landing(to.x, to.y), marble = this.marbles > 0, item = marble ? -1 : h.cheeks.pop()!;
    if (marble) this.marbles--; else this.treats[item].state = 'flug';
    this.flights.push({ item, x0: h.x, y0: h.y, x1: p.x, y1: p.y, t: 0 }); this.emit('spuck');
  }
  private fly(dt: number) {
    for (const f of this.flights) {
      if ((f.t += dt / 0.42) < 1) continue;
      if (f.item >= 0) { const t = this.treats[f.item]; t.state = 'da'; t.x = f.x1; t.y = f.y1; }
      this.emit('plopp', f.x1, f.y1); this.noise(f.x1, f.y1, 96, true);
    }
    this.flights = this.flights.filter((f) => f.t < 1);
  }

  private things(dt: number) {
    const h = this.hero, L = this.level;
    this.clockT.forEach((t, n) => {
      if (t <= 0) return;
      const p = mid(L.clocks[n], L.w), a = (this.clockT[n] = t - dt);
      if (a > 4 ? Math.floor(a * 2) !== Math.floor(t * 2) : false) this.emit('tick', p.x, p.y);
      if (a <= 4 && Math.floor(a * 2) !== Math.floor(t * 2)) { this.emit('ring', p.x, p.y); this.noise(p.x, p.y, 150, true); }
    });
    for (const d of this.ducks) {
      if (d.t <= 0) {
        if (Math.hypot(d.x - h.x, d.y - h.y) < 11 && !h.cup && (h.vx || h.vy)) { const s = Math.abs(h.vx) > Math.abs(h.vy); d.vx = s ? Math.sign(h.vx) * 34 : 0; d.vy = s ? 0 : Math.sign(h.vy) * 34; d.t = 6; d.q = 0.5; this.emit('aufziehen', d.x, d.y); }
        continue;
      }
      d.t -= dt;
      const x = d.x + d.vx * dt, y = d.y + d.vy * dt, c = this.tile(x + Math.sign(d.vx) * 6, y + Math.sign(d.vy) * 6);
      if (!this.bars(c)) { d.x = x; d.y = y; }
      if ((d.q -= dt) < 0) { d.q = 0.7; this.emit('quak', d.x, d.y); this.noise(d.x, d.y, 92, true); }
    }
  }

  /* ------------------------------------------------------------ those who watch */
  private guard(g: Guard, dt: number) {
    const h = this.hero, s = TRAITS[g.k], def = this.def.guards[g.n];
    g.t += dt; g.clock += dt; g.moving = false; g.seenAgo += dt;
    if (g.mood === 'aus') { if (g.t > 7) { g.mood = 'ruhig'; g.path = []; this.emit('an', g.x, g.y); } return; }
    const d = Math.hypot(h.x - g.x, h.y - g.y), out = h.hidden || h.hole > 0 || h.safe > 0 || this.atHome;
    if (g.k === 'robo' && !out && d < 14 && (g.mood !== 'jagt') && Math.abs(turnBy(g.h, Math.atan2(h.y - g.y, h.x - g.x))) > 1.9) { g.mood = 'aus'; g.t = 0; g.sure = 0; this.emit('klick', g.x, g.y); return; }

    const inView = !out && this.sees(g, h.x, h.y);
    if (g.mood !== 'jagt' && g.mood !== 'ruft') {
      let rate = 0;
      if (inView) {
        const far = Math.min(1, d / s.sight);
        rate = (3.4 - 2.4 * far) * (h.run ? 1.35 : 1);
        if (h.cup) rate = h.still > 0.12 ? (d < 28 ? 0.3 : 0) : rate * 0.8;
        if (g.mood !== 'ruhig') rate *= 1.25;
        if (this.def.dark && !flies(g.k) && !this.bright(h.x, h.y)) rate *= 0.75;
      }
      if (rate) {
        if (g.sure === 0) this.emit('blick', g.x, g.y, { k: g.k });
        g.sure += rate * dt; g.seenAgo = 0; g.tx = h.x; g.ty = h.y;
        if (g.sure > 0.35 && g.mood === 'ruhig' && !isStatue(g.k) && g.k !== 'eule') { g.mood = 'stutzt'; g.t = 0; g.path = []; g.dwell = 1.6; this.emit('huh', g.x, g.y, { k: g.k }); }
      } else if (g.seenAgo > 0.5) g.sure = Math.max(0, g.sure - 0.45 * dt);
      // Bumping into somebody is hard to overlook.
      if (!out && !h.cup && d < 11 && g.k !== 'eule' && !isStatue(g.k)) g.sure = 1;
      if (g.sure >= 1) { this.spot(g); return; }
    }

    if (g.mood === 'stutzt') {
      this.face(g, Math.atan2(g.ty - g.y, g.tx - g.x), 7, dt);
      if (g.t > (inView ? 1.1 : 0.7)) {
        if (isStatue(g.k)) { g.mood = 'schaut'; g.t = 0; return; }
        const p = flies(g.k) ? { x: g.tx, y: g.ty } : this.near(g, g.tx, g.ty);
        g.path = p && !flies(g.k) ? this.way(g.x, g.y, p.x, p.y) ?? [] : []; g.mood = p ? 'hin' : 'schaut'; g.t = 0;
      }
    } else if (g.mood === 'hin') {
      const there = flies(g.k) ? this.glide(g, g.tx, g.ty, s.walk * 1.35, dt) : this.follow(g, s.walk * 1.45, dt);
      if (there || g.t > 12) { g.mood = 'schaut'; g.t = 0; g.clock = 0; }
    } else if (g.mood === 'schaut') {
      if (!isStatue(g.k)) this.face(g, g.h + Math.sin(g.t * 2.6) * 0.9, 1.6, dt); else this.face(g, Math.atan2(g.ty - g.y, g.tx - g.x), 5, dt);
      if (g.t > Math.max(1.6, g.dwell)) this.calm(g);
    } else if (g.mood === 'ruft') {
      this.face(g, Math.atan2(h.y - g.y, h.x - g.x), 6, dt);
      if (inView) { g.tx = h.x; g.ty = h.y; g.lost = 0; } else g.lost += dt;
      if (Math.floor(g.t * 1.4) !== Math.floor((g.t - dt) * 1.4) && g.t < 2.6) { this.emit('schrei', g.x, g.y, { k: g.k }); this.call(g); }
      if (g.lost > 1.4 && g.t > 2.2) this.calm(g);
    } else if (g.mood === 'jagt') this.chase(g, dt, inView, out, d);
    else if (g.mood === 'spur') this.sniff(g, dt, out, d);
    else this.patrol(g, dt, def);
  }

  /** Whoever has seen Bommel for sure. */
  private spot(g: Guard) {
    const h = this.hero;
    if (this.button) { this.button = false; g.sure = 0; h.safe = 2.5; g.mood = 'schaut'; g.t = 0; g.dwell = 1.6; this.emit('knopfglueck'); return; }
    g.sure = 1; g.t = 0; g.lost = 0; g.path = []; g.repath = 0; g.tx = h.x; g.ty = h.y; g.asleep = false;
    g.mood = isStatue(g.k) ? 'ruft' : 'jagt'; this.seen++;
    this.emit('gesehen', g.x, g.y, { k: g.k });
    if (isStatue(g.k)) this.call(g);
  }
  /** Parrot and gnome cannot run, so they call those who can. */
  private call(by: Guard) {
    this.emit('laut', by.x, by.y, { r: 170 });
    for (const g of this.guards) if (g !== by && !isStatue(g.k) && g.mood !== 'jagt' && g.mood !== 'aus' && Math.hypot(g.x - by.tx, g.y - by.ty) < 240) { if (g.mood === 'ruhig' || g.mood === 'spur') this.wonder(g, by.tx, by.ty, 2.4); else { g.tx = by.tx; g.ty = by.ty; } }
  }
  private calm(g: Guard) { g.mood = 'ruhig'; g.t = 0; g.path = []; g.sure = Math.min(g.sure, 0.3); g.wait = 0; g.dwell = 0; g.asleep = !!this.def.guards[g.n].asleep && this.home(g); this.emit('hmpf', g.x, g.y, { k: g.k }); }
  private home(g: Guard) { const p = this.level.points[route(this.def.guards[g.n])[0].at]; return Math.hypot(p.x - g.x, p.y - g.y) < 3; }

  private patrol(g: Guard, dt: number, def: LevelDef['guards'][number]) {
    const R = route(def), s = TRAITS[g.k], look = faces(def);
    if (g.k === 'dackel' && !g.asleep) {
      // Fresh footprints are more interesting than any round.
      const n = this.trail.findIndex((p) => this.time - p.t < 6 && this.time - p.t > 0.7 && Math.hypot(p.x - g.x, p.y - g.y) < 11);
      if (n >= 0) { g.mood = 'spur'; g.t = 0; g.path = []; g.repath = this.trail[n].t; this.emit('schnueff', g.x, g.y); return; }
    }
    if (R.length === 1) {
      const p = this.level.points[R[0].at];
      if (Math.hypot(p.x - g.x, p.y - g.y) > 1.5) {
        if (!g.path.length) g.path = this.way(g.x, g.y, p.x, p.y) ?? [];
        if (this.follow(g, s.walk * 1.2, dt)) { g.x = p.x; g.y = p.y; g.clock = 0; }
        return;
      }
      g.asleep = !!def.asleep;
      if (g.k === 'papagei' && look.length > 1) { const k = (1 - Math.cos((this.time * Math.PI) / 3.2)) / 2, n = look.length === 2 ? k : 0; this.face(g, look[0] + turnBy(look[0], look[1]) * n, 5, dt); return; }
      this.face(g, look[Math.floor(this.time / 2.6) % look.length], g.k === 'zwerg' ? 14 : 3, dt);
      return;
    }
    if (g.wait > 0) { g.wait -= dt; if (g.k !== 'robo' && g.k !== 'eule' && R[g.at].wait > 1) this.face(g, g.h + Math.sin(this.time * 2.4) * 0.5, 1.2, dt); if (g.wait <= 0) { g.at = (g.at + 1) % R.length; g.path = []; } return; }
    const p = this.level.points[R[g.at].at];
    if (flies(g.k)) {
      if (g.k === 'geist' && this.level.lamps.some((l, n) => { const q = mid(l, this.level.w), a = Math.atan2(p.y - g.y, p.x - g.x); return this.lit[n] && Math.hypot(q.x - g.x - Math.cos(a) * 4, q.y - g.y - Math.sin(a) * 4) < 62; })) { g.wait = 0.4; this.emit('scheu', g.x, g.y); return; }
      if (this.glide(g, p.x, p.y, s.walk, dt)) g.wait = Math.max(0.05, R[g.at].wait);
      return;
    }
    if (!g.path.length) {
      if (Math.hypot(p.x - g.x, p.y - g.y) < 2) { g.wait = Math.max(0.05, R[g.at].wait); return; }
      const w = this.way(g.x, g.y, p.x, p.y);
      if (!w) { g.wait = 0.5; return; }
      g.path = w.length ? w : [this.index(p.x, p.y)];
    }
    if (this.follow(g, s.walk, dt)) { g.path = []; g.wait = Math.max(0.05, R[g.at].wait); }
  }

  private face(g: Guard, a: number, speed: number, dt: number) { const d = turnBy(g.h, a), m = speed * dt; g.h += Math.abs(d) < m ? d : Math.sign(d) * m; return Math.abs(d); }
  /** Along the stored way; true at its end. */
  private follow(g: Guard, v: number, dt: number) {
    if (!g.path.length) return true;
    const p = mid(g.path[0], this.level.w), dx = p.x - g.x, dy = p.y - g.y, d = Math.hypot(dx, dy);
    if (this.blocks(this.tile(p.x, p.y))) { g.path = []; return true; }
    if (d > 0.5 && this.face(g, Math.atan2(dy, dx), g.mood === 'jagt' ? 9 : 4.5, dt) > 0.9) return false;
    g.moving = true;
    const m = v * dt;
    if (d <= m) { g.x = p.x; g.y = p.y; g.path.shift(); return !g.path.length; }
    g.x += (dx / d) * m; g.y += (dy / d) * m;
    return false;
  }
  private glide(g: Guard, x: number, y: number, v: number, dt: number) {
    const dx = x - g.x, dy = y - g.y, d = Math.hypot(dx, dy), m = v * dt;
    if (d > 0.5) this.face(g, Math.atan2(dy, dx), 5, dt);
    g.moving = true;
    if (d <= m) { g.x = x; g.y = y; return true; }
    g.x += (dx / d) * m; g.y += (dy / d) * m;
    return false;
  }

  private chase(g: Guard, dt: number, inView: boolean, out: boolean, d: number) {
    const h = this.hero, s = TRAITS[g.k];
    // The owl circles for a moment before it dives, so there is time to vanish.
    if (g.k === 'eule') {
      if (g.t < 0.75) { if (!out) { g.tx = h.x; g.ty = h.y; } this.glide(g, g.tx, g.ty, 60, dt); return; }
      if (this.glide(g, g.tx, g.ty, s.run, dt) || g.t > 1.6) { if (!out && Math.hypot(h.x - g.x, h.y - g.y) < 14) this.grab(g); else { this.emit('sturz', g.x, g.y); g.mood = 'schaut'; g.t = 0; g.dwell = 1.6; g.sure = 0; } }
      return;
    }
    if (inView) { g.lost = 0; g.tx = h.x; g.ty = h.y; } else g.lost += dt;
    if (g.t < 0.35) { this.face(g, Math.atan2(g.ty - g.y, g.tx - g.x), 10, dt); return; }
    if (!out && d < 12) { this.grab(g); return; }
    const lit = g.k === 'geist' && this.lit.length > 0 && this.bright(g.x, g.y);
    if (g.lost > 2.6 || lit) { g.mood = 'schaut'; g.t = 0; g.dwell = 2.4; g.sure = 0.3; this.emit('verloren', g.x, g.y, { k: g.k }); return; }
    if (flies(g.k)) { this.glide(g, g.tx, g.ty, s.run, dt); return; }
    if ((g.repath -= dt) <= 0) {
      g.repath = 0.22;
      const p = this.bars(this.tile(g.tx, g.ty)) ? this.near(g, g.tx, g.ty) : { x: g.tx, y: g.ty }, w = p && this.way(g.x, g.y, p.x, p.y);
      g.path = w ?? [];
    }
    if (g.path.length) this.follow(g, s.run, dt);
    else if (!out && d < 26) { const a = Math.atan2(h.y - g.y, h.x - g.x), x = g.x + Math.cos(a) * s.run * dt, y = g.y + Math.sin(a) * s.run * dt; this.face(g, a, 9, dt); if (!this.bars(this.tile(x, g.y))) g.x = x; if (!this.bars(this.tile(g.x, y))) g.y = y; g.moving = true; }
    else this.face(g, Math.atan2(g.ty - g.y, g.tx - g.x), 6, dt);
  }

  private sniff(g: Guard, dt: number, out: boolean, d: number) {
    // `repath` holds the time stamp of the footprint under the nose.
    const next = this.trail.find((p) => p.t > g.repath);
    if (!next) { if (!out && !this.hero.cup && d < 34 && this.clear(g.x, g.y, this.hero.x, this.hero.y)) { this.spot(g); return; } g.mood = 'schaut'; g.t = 0; g.dwell = 1.6; return; }
    if (this.bars(this.tile(next.x, next.y)) || g.t > 9) { g.mood = 'schaut'; g.t = 0; g.dwell = 1.8; g.path = []; return; }
    if (this.glide(g, next.x, next.y, 41, dt)) g.repath = next.t;
  }

  private grab(g: Guard) { const h = this.hero; h.grabbed = 2.1; h.grabber = g.n; h.cup = false; h.run = false; h.vx = h.vy = 0; this.caught++; this.emit('erwischt', h.x, h.y, { k: g.k }); }
  /** Bommel is put back in front of the hole, a bit ruffled and with empty cheeks. */
  private carried(dt: number) {
    const h = this.hero;
    if ((h.grabbed -= dt) > 0) return;
    h.grabbed = 0; h.grabber = -1;
    for (const n of h.cheeks) { const t = this.treats[n]; t.state = 'da'; t.x = t.hx; t.y = t.hy; }
    h.cheeks = []; Object.assign(h, this.level.home); h.px = h.x; h.py = h.y; h.h = Math.PI / 2; h.safe = 1.5; h.lock = -1; this.trail = [];
    for (const g of this.guards) if (g.mood !== 'aus') { g.mood = 'ruhig'; g.sure = 0; g.path = []; g.wait = 0; g.t = 0; g.asleep = !!this.def.guards[g.n].asleep && this.home(g); }
    this.emit('zurueck');
  }
}
