import { Rng } from '@kit/math';
import { CAMP, HEART_FLOOR, ORES, ORE_IDS, type OreId } from './data';
import { H, W, at } from './map';
import { route } from './path';

/** The cave borrows a corner of the valley's grid, so walking and path finding are the same everywhere. */
export const CAVE = { x: 10, y: 6, w: 15, h: 19 };
export type Stone = 'stein' | 'kristall' | OreId;
/** `crab`: it only looks like ore. */
export interface Rock { kind: Stone; look: number; hits: number; crab?: 1 }
export type CritterKind = 'assel' | 'flatterohr' | 'krebs';
export interface Critter { kind: CritterKind; x: number; y: number; face: number; t: number; wait: number; mood: 'geht' | 'stutzt' | 'rollt' | 'benommen' | 'froh'; dx: number; dy: number; aim: [number, number][]; moving: boolean }
export interface Pip { x: number; y: number }

/** One floor of the mine: walls, rocks, one hidden ladder and whoever lives there. */
export class Cave {
  /** What stops Pip, and what stops only the mountain. */
  readonly block = new Uint8Array(W * H).fill(1); readonly wall = new Uint8Array(W * H).fill(1);
  readonly rocks = new Map<number, Rock>(); readonly shrooms = new Map<number, number>(); readonly critters: Critter[] = [];
  readonly start: number; ladder: { tile: number; open: boolean }; chest: { tile: number; open: boolean; heart?: 1 } | null = null; fire: number | null = null;
  readonly layer: number; readonly camp: boolean;
  /** Just bumped: nobody can bump Pip again right away. */
  safe = 0;
  /** Seconds until the cat knows where the ladder is. */
  clue = 7;

  constructor(readonly floor: number, readonly seed: number) {
    const rng = new Rng(seed), { x: X, y: Y, w, h } = CAVE, camp = (this.camp = floor % CAMP === 0), mid = X + (w >> 1);
    this.layer = Math.floor((floor - 1) / 10) % 3;
    this.start = (Y + 3) * W + mid;
    const near = (t: number) => Math.hypot((t % W) - mid, Math.floor(t / W) - Y - 3), open = (t: number) => !this.wall[t];
    /* an uneven oval with a few pillars */
    const wob = [rng.next() * 6, rng.next() * 6], top = Y + 3, low = Y + h - (camp ? 7 : 2), cy = (top + low) / 2;
    for (let y = top; y <= low; y++) for (let x = X + 1; x < X + w - 1; x++) {
      const u = (x - mid) / 6.4, v = (y - cy) / ((low - top) / 2 + 0.4), a = Math.atan2(v, u);
      if (u ** 4 + v ** 4 < 1 + Math.sin(a * 3 + wob[0]) * 0.22 + Math.sin(a * 5 + wob[1]) * 0.14) this.wall[y * W + x] = 0;
    }
    for (let y = top; y < top + 2; y++) for (let x = mid - 1; x <= mid + 1; x++) this.wall[y * W + x] = 0;
    if (!camp) for (let i = rng.int(2, 5); i > 0; i--) {
      const pw = rng.int(1, 3), ph = rng.int(1, 2), px = rng.int(X + 2, X + w - 3 - pw), py = rng.int(top + 3, low - 2 - ph);
      for (let y = py; y < py + ph; y++) for (let x = px; x < px + pw; x++) this.wall[y * W + x] = 1;
    }
    /* whatever got cut off belongs to the mountain */
    const seen = new Set([this.start]);
    for (const t of seen) for (const n of [t - 1, t + 1, t - W, t + W]) if (open(n)) seen.add(n);
    for (let t = 0; t < this.wall.length; t++) if (!seen.has(t)) this.wall[t] = 1;
    this.block.set(this.wall);
    const free = rng.shuffle([...seen].filter((t) => near(t) > 1.6)), take = (ok: (t: number) => boolean = () => true) => { const i = free.findIndex(ok); return i < 0 ? free.pop()! : free.splice(i, 1)[0]; };
    if (camp) {
      this.fire = (top + 3) * W + mid - 2; const box = (top + 3) * W + mid + 2; this.ladder = { tile: (low - 1) * W + mid, open: true };
      this.chest = { tile: box, open: false, ...(floor === HEART_FLOOR ? { heart: 1 as const } : {}) };
      this.block[this.fire] = this.block[box] = 1;
      for (let i = 0; i < 3; i++) this.shrooms.set(take((t) => !this.block[t] && t !== this.ladder.tile), rng.int(0, 2));
      return;
    }
    const n = Math.round(seen.size * rng.range(0.26, 0.36)), ores = 3 + Math.min(5, Math.floor(floor / 6)) + rng.int(0, 2), can = ORE_IDS.filter((o) => ORES[o].from <= floor);
    for (let i = 0; i < n; i++) {
      const t = take(), kind: Stone = i >= ores ? 'stein' : rng.chance(0.1) ? 'kristall' : rng.weighted(can, (o) => ORES[o].often * (floor - ORES[o].from > 14 ? 0.35 : 1));
      this.rocks.set(t, { kind, look: rng.int(0, 2), hits: 0 }); this.block[t] = 1;
    }
    /* the ladder lies under a plain rock, not right at the entrance */
    const plain = [...this.rocks].filter(([, r]) => r.kind === 'stein').map(([t]) => t).sort((a, b) => near(a) - near(b));
    this.ladder = { tile: plain[Math.min(plain.length - 1, Math.floor(plain.length * rng.range(0.4, 1)))], open: false };
    for (let i = rng.int(1, 3); i > 0; i--) this.shrooms.set(take(), rng.int(0, 2));
    if (rng.chance(0.24)) { const t = take((q) => near(q) > 4); this.chest = { tile: t, open: false }; this.block[t] = 1; }
    const kinds: CritterKind[] = floor < 6 ? ['assel'] : ['assel', 'flatterohr'];
    for (let i = Math.min(4, (floor > 2 ? 1 : 0) + Math.floor(floor / 9) + rng.int(0, 1)); i > 0; i--) { const t = take((q) => near(q) > 4.5); this.critters.push(critter(rng.pick(kinds), t)); }
    if (floor > 10 && rng.chance(0.45)) for (const [, r] of this.rocks) if (r.kind !== 'stein' && r.kind !== 'kristall') { r.crab = 1; break; }
  }

  free(x: number, y: number, grid = this.block, r = 0.3) { return !grid[at(x - r, y - r)] && !grid[at(x + r, y - r)] && !grid[at(x - r, y + r)] && !grid[at(x + r, y + r)]; }
  /** Nothing but air between two spots in one row or column. */
  private clear(a: Pip, b: Pip) { const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 3); for (let i = 1; i < n; i++) if (this.block[at(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)]) return false; return true; }

  /** The first rock to knock away on the cheapest way to a tile that `done` accepts. */
  breach(pip: Pip, done: (tile: number) => boolean): number | null {
    const from = new Map<number, number>(), cost = new Map<number, number>([[at(pip.x, pip.y), 0]]), open = [at(pip.x, pip.y)], shut = new Set<number>();
    while (open.length) {
      const c = open.splice(open.reduce((b, t, i) => (cost.get(t)! < cost.get(open[b])! ? i : b), 0), 1)[0];
      if (done(c)) { let first: number | null = null; for (let t: number | undefined = c; t !== undefined; t = from.get(t)) if (this.rocks.has(t)) first = t; return first; }
      shut.add(c);
      for (const n of [c - 1, c + 1, c - W, c + W]) {
        if (shut.has(n) || (this.block[n] && !this.rocks.has(n))) continue;
        const v = cost.get(c)! + (this.rocks.has(n) ? 6 : 1);
        if (v < (cost.get(n) ?? 1e9)) { if (!cost.has(n)) open.push(n); cost.set(n, v); from.set(n, c); }
      }
    }
    return null;
  }

  /** Moves everybody. Returns who has bumped into Pip. */
  step(dt: number, pip: Pip, rng: Rng): Critter | null {
    this.safe -= dt;
    let bump: Critter | null = null;
    for (const c of this.critters) {
      c.t += dt; c.wait -= dt;
      const dx = pip.x - c.x, dy = pip.y - c.y, far = Math.hypot(dx, dy);
      if (c.kind === 'flatterohr') this.fly(c, dt, dx, dy, far); else this.crawl(c, dt, pip, dx, dy, far, rng);
      if (far < 0.62 && this.safe <= 0 && (c.mood === 'rollt' || (c.kind === 'flatterohr' && c.mood === 'geht' && c.wait < 0))) { bump = c; this.safe = 1.4; if (c.kind === 'flatterohr') c.wait = 2.2; }
    }
    return bump;
  }
  private fly(c: Critter, dt: number, dx: number, dy: number, far: number) {
    c.moving = true;
    if (c.mood === 'froh') { c.x += Math.cos(c.t * 1.3) * dt * 1.4; c.y += Math.sin(c.t * 1.7) * dt * 0.8; c.face = Math.atan2(Math.sin(c.t * 1.7), Math.cos(c.t * 1.3)); }
    else {
      // Curious, so it comes closer, but in loops. After a bump it is embarrassed and keeps away.
      const s = c.wait > 0 ? -1.5 : far < 6 ? 1.35 : 0.3, l = far || 1, w = Math.sin(c.t * 3) * 1.5;
      c.x += ((dx / l) * s - (dy / l) * w) * dt; c.y += ((dy / l) * s + (dx / l) * w) * dt; c.face = Math.atan2(dy * Math.sign(s), dx * Math.sign(s));
    }
    c.x = Math.max(CAVE.x + 1.4, Math.min(CAVE.x + CAVE.w - 1.4, c.x)); c.y = Math.max(CAVE.y + 3.4, Math.min(CAVE.y + CAVE.h - 1.6, c.y));
  }
  private crawl(c: Critter, dt: number, pip: Pip, dx: number, dy: number, far: number, rng: Rng) {
    const go = (v: number) => { const nx = c.x + c.dx * v * dt, ny = c.y + c.dy * v * dt; if (!this.free(nx, ny)) return false; c.x = nx; c.y = ny; c.moving = true; return true; };
    c.moving = false;
    if (c.mood === 'rollt') { if (!go(6.6) || c.wait < 0) { c.mood = 'benommen'; c.wait = 2; } return; }
    if (c.mood === 'stutzt') { if (c.wait < 0) { c.mood = 'rollt'; c.wait = 1.5; } return; }
    if (c.mood === 'benommen') { if (c.wait < 0) { c.mood = 'geht'; c.wait = 1; c.aim = []; } return; }
    if (c.kind === 'krebs' && c.mood !== 'froh') { if (far < 4 && !c.aim.length) this.wander(c, rng, (t) => Math.hypot((t % W) + 0.5 - pip.x, Math.floor(t / W) + 0.5 - pip.y) > 3.5); }
    else if (c.mood === 'geht' && c.wait < 0 && far < 5.5 && far > 1 && (Math.abs(dx) < 0.45 || Math.abs(dy) < 0.45) && this.clear(c, pip)) {
      const side = Math.abs(dx) > Math.abs(dy); c.dx = side ? Math.sign(dx) : 0; c.dy = side ? 0 : Math.sign(dy); c.face = Math.atan2(c.dy, c.dx);
      c.mood = 'stutzt'; c.wait = 0.6; return;
    }
    if (!c.aim.length) { if (c.wait < 0) { c.wait = 1 + rng.next() * 2; this.wander(c, rng, () => true); } return; }
    const [x, y] = c.aim[0], ax = x - c.x, ay = y - c.y, l = Math.hypot(ax, ay), v = (c.kind === 'krebs' && c.mood !== 'froh' ? 3.3 : 0.9) * dt;
    c.moving = true;
    if (l <= v) { c.x = x; c.y = y; c.aim.shift(); } else { c.x += (ax / l) * v; c.y += (ay / l) * v; c.face = Math.atan2(ay, ax); }
  }
  private wander(c: Critter, rng: Rng, ok: (t: number) => boolean) {
    for (let i = 0; i < 6; i++) { const t = at(c.x + rng.range(-4, 4), c.y + rng.range(-4, 4)); if (this.block[t] || !ok(t)) continue; const w = route(this.block, c.x, c.y, (q) => q === t); if (w?.length) { c.aim = w; return; } }
  }
  /** A crab that has been found out. */
  reveal(t: number) { this.rocks.delete(t); this.block[t] = 0; const c = critter('krebs', t); this.critters.push(c); return c; }
}
const critter = (kind: CritterKind, t: number): Critter => ({ kind, x: (t % W) + 0.5, y: Math.floor(t / W) + 0.55, face: Math.PI / 2, t: (t % 7) * 0.4, wait: 1.5, mood: 'geht', dx: 0, dy: 0, aim: [], moving: false });
