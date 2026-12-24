/** The surface: sailing, islands, weather, time of day and where something bites. */
import { Rng, TAU, clamp, damp, hash2, lerp } from '@kit/math';
import { ISLANDS, LAIRS, REGIONS, REGION_IDS, WORLD, type GateId, type Island, type RegionId } from './data';
import type { Hour, Spot, SpotKind } from './deep';

/** Seconds from one sunrise to the next. */
export const DAY = 540;
export const SQUASH = 0.8;
export interface SeaState { x: number; y: number; heading: number; /** Days since the start, with fraction; .0 is six in the morning. */ clock: number; empty: Record<string, number> }

export const hourOf = (clock: number) => ((clock % 1) * 24 + 6) % 24;
export const isNight = (h: number) => h >= 20 || h < 5;
export const isDusk = (h: number) => (h >= 5 && h < 8) || (h >= 17 && h < 20);
export const partOf = (h: number) => (isNight(h) ? 'Nacht' : h < 8 ? 'Morgen' : h < 17 ? 'Tag' : 'Abend');
/** 0 at noon, 1 in the middle of the night, smooth in between. */
export function darkness(h: number) { return h >= 21 || h < 4 ? 1 : h < 7 ? clamp((7 - h) / 3) : h > 18 ? clamp((h - 18) / 3) : 0; }
/** Weather changes every four hours and is the same on every visit. */
export const rainAt = (clock: number) => { const n = Math.floor(clock * 6); return n > 1 && hash2(n, 77, 5) < 0.24; };

/** Coast as a function of the angle; painter, collisions and foam share it. */
export function coast(i: Island, a: number) {
  const s = i.seed;
  return i.r * (1 + 0.1 * Math.sin(a * 2 + s) + 0.07 * Math.sin(a * 3 + s * 1.7) + 0.045 * Math.sin(a * 5 + s * 2.3));
}
/** Distance to the waterline, negative on land. The island is squashed like everything seen from above at an angle. */
export function shore(i: Island, x: number, y: number) { const dx = x - i.x, dy = (y - i.y) / SQUASH; return Math.hypot(dx, dy) - coast(i, Math.atan2(dy, dx)); }

const toCentre = (r: RegionId, x: number, y: number) => Math.hypot(x - REGIONS[r].x, y - REGIONS[r].y);
export function regionAt(x: number, y: number): RegionId { let best: RegionId = 'heimat', d = Infinity; for (const r of REGION_IDS) { const n = toCentre(r, x, y); if (n < d) { d = n; best = r; } } return best; }
/** How far the point lies behind the border, in pixels, and the way back out. */
export function trespass(r: RegionId, x: number, y: number, open: (r: RegionId) => boolean) {
  const here = toCentre(r, x, y); let near = Infinity, back: RegionId = 'heimat';
  for (const o of REGION_IDS) if (open(o)) { const d = toCentre(o, x, y); if (d < near) { near = d; back = o; } }
  const { x: bx, y: by } = REGIONS[back], l = Math.hypot(bx - x, by - y) || 1;
  return { depth: (near - here) / 2, dx: (bx - x) / l, dy: (by - y) / l };
}

export interface Float { id: number; kind: 'kiste' | 'flasche' | 'fass' | 'boe'; x: number; y: number; t: number }
export type SeaEvent = { t: 'region'; r: RegionId } | { t: 'gate'; r: RegionId } | { t: 'bump'; power: number } | { t: 'float'; kind: Float['kind']; x: number; y: number } | { t: 'rain'; on: boolean } | { t: 'part'; name: string };

const CELL = 210, REEF = 176;
export class Sea {
  vx = 0; vy = 0; speed = 0; boost = 0; floats: Float[] = []; events: SeaEvent[] = []; region: RegionId; rain: boolean; part: string;
  private rng = new Rng(); private spotCache = new Map<string, (Spot & { x: number; y: number }) | null>(); private epoch = -1; private nextFloat = 3; private ids = 1; private told = 0; private travelled = 0;

  constructor(public s: SeaState, private o: { speed(): number; has(g: GateId): boolean; wanted(): RegionId[] }) { this.region = regionAt(s.x, s.y); this.rain = rainAt(s.clock); this.part = partOf(this.hour); }
  get hour() { return hourOf(this.s.clock); }
  /** In the star deep the sun never comes up. */
  get dark() { return this.region === 'stern' ? 1 : darkness(this.hour); }
  get when(): Hour { const h = this.hour, star = this.region === 'stern'; return { night: star || isNight(h), dusk: !star && isDusk(h), rain: this.rain }; }
  open(r: RegionId) { const { gate } = REGIONS[r]; return !gate || this.o.has(gate.item); }

  tick(dt: number) {
    this.s.clock += dt / DAY;
    const rain = rainAt(this.s.clock), part = partOf(this.hour);
    if (rain !== this.rain) { this.rain = rain; this.events.push({ t: 'rain', on: rain }); }
    if (part !== this.part) { this.part = part; this.events.push({ t: 'part', name: part }); }
  }

  step(dt: number, stick: { x: number; y: number }) {
    this.tick(dt);
    const { s } = this, top = this.o.speed() * (this.boost > 0 ? 1.65 : 1), l = Math.hypot(stick.x, stick.y);
    this.boost = Math.max(0, this.boost - dt); this.told = Math.max(0, this.told - dt);
    // Water has grip along the keel only, so the boat swings through a curve.
    if (l > 0.05) { const want = Math.atan2(stick.y, stick.x), d = Math.atan2(Math.sin(want - s.heading), Math.cos(want - s.heading)); s.heading += clamp(d, -1, 1) * Math.min(1, dt * 5.2) * (0.6 + Math.min(1, l) * 0.4); }
    const go = Math.min(1, l) * top, tx = l > 0.05 ? Math.cos(s.heading) * go : 0, ty = l > 0.05 ? Math.sin(s.heading) * go * 0.92 : 0;
    this.vx = damp(this.vx, tx, l > 0.05 ? 2.6 : 1.3, dt); this.vy = damp(this.vy, ty, l > 0.05 ? 2.6 : 1.3, dt);
    s.x += this.vx * dt; s.y += this.vy * dt;
    this.speed = Math.hypot(this.vx, this.vy);

    for (const i of ISLANDS) {
      if (Math.abs(i.x - s.x) > 190 || Math.abs(i.y - s.y) > 170) continue;
      const d = shore(i, s.x, s.y) - 15;
      if (d >= 0) continue;
      const nx = s.x - i.x, ny = (s.y - i.y) / SQUASH, n = Math.hypot(nx, ny) || 1, vn = (this.vx * nx + this.vy * ny) / n;
      s.x -= (nx / n) * d; s.y -= (ny / n) * d * SQUASH;
      if (vn < 0) { if (vn < -30) this.events.push({ t: 'bump', power: -vn }); this.vx -= (nx / n) * vn * 1.25; this.vy -= (ny / n) * vn * 1.25; }
    }
    for (const o of this.rocks(s.x - 40, s.y - 40, s.x + 40, s.y + 40)) {
      const dx = s.x - o.x, dy = (s.y - o.y) / SQUASH, d = Math.hypot(dx, dy) || 1;
      if (d >= 24) continue;
      const vn = (this.vx * dx + this.vy * dy) / d; s.x += (dx / d) * (24 - d); s.y += (dy / d) * (24 - d) * SQUASH;
      if (vn < 0) { if (vn < -30) this.events.push({ t: 'bump', power: -vn }); this.vx -= (dx / d) * vn * 1.3; this.vy -= (dy / d) * vn * 1.3; }
    }
    const r = regionAt(s.x, s.y);
    if (!this.open(r)) {
      const p = trespass(r, s.x, s.y, (q) => this.open(q)), k = clamp(p.depth / 70);
      this.vx += p.dx * k * 420 * dt; this.vy += p.dy * k * 420 * dt; s.x += p.dx * k * 60 * dt; s.y += p.dy * k * 60 * dt;
      if (p.depth > 14 && !this.told) { this.told = 7; this.events.push({ t: 'gate', r }); }
    } else if (r !== this.region) { this.region = r; this.events.push({ t: 'region', r }); }
    const edge = (v: number, lo: number, hi: number) => (v < lo ? lo - v : v > hi ? hi - v : 0);
    this.vx += edge(s.x, WORLD.x0, WORLD.x1) * 6 * dt; this.vy += edge(s.y, WORLD.y0, WORLD.y1) * 6 * dt;
    s.x = clamp(s.x, WORLD.x0 - 60, WORLD.x1 + 60); s.y = clamp(s.y, WORLD.y0 - 60, WORLD.y1 + 60);
    this.drift(dt);
  }

  /** Things that float by, more of them the further one sails. */
  private drift(dt: number) {
    const { s, rng } = this;
    this.travelled += this.speed * dt;
    if (this.travelled > 230 * this.nextFloat / 3 && this.speed > 20) {
      this.travelled = 0; this.nextFloat = rng.range(1.6, 4);
      const a = s.heading + rng.range(-0.7, 0.7), x = s.x + Math.cos(a) * 280, y = s.y + Math.sin(a) * 280;
      if (ISLANDS.every((i) => shore(i, x, y) > 34) && this.open(regionAt(x, y))) this.floats.push({ id: this.ids++, kind: rng.weighted(['kiste', 'fass', 'boe', 'flasche'] as const, (k) => ({ kiste: 4, fass: 3, boe: 4, flasche: 1 })[k]), x, y, t: 0 });
    }
    for (const f of this.floats) f.t += dt;
    this.floats = this.floats.filter((f) => {
      const d = Math.hypot(f.x - s.x, f.y - s.y);
      if (d < (f.kind === 'boe' ? 24 : 20)) { if (f.kind === 'boe') this.boost = 2.6; this.events.push({ t: 'float', kind: f.kind, x: f.x, y: f.y }); return false; }
      return d < 520 && f.t < 90;
    });
  }

  /** The island one could land on right now. */
  get berth(): Island | null { const { x, y } = this.s; let best: Island | null = null, d = Infinity; for (const i of ISLANDS) { if (Math.abs(i.x - x) > 200 || Math.abs(i.y - y) > 180) continue; const n = shore(i, x, y); if (n < (i.harbor ? 82 : 44) && n < d) { d = n; best = i; } } return best; }

  /** Lone rocks, floes and lily pads between the islands. They stay where they are. */
  private reef = new Map<string, { x: number; y: number; r: RegionId; flip: boolean } | null>();
  rocks(x0: number, y0: number, x1: number, y1: number) {
    const out: { x: number; y: number; r: RegionId; flip: boolean }[] = [];
    for (let cy = Math.floor(y0 / REEF); cy <= Math.floor(y1 / REEF); cy++) for (let cx = Math.floor(x0 / REEF); cx <= Math.floor(x1 / REEF); cx++) {
      const key = `${cx},${cy}`;
      if (!this.reef.has(key)) {
        const x = (cx + 0.15 + hash2(cx, cy, 31) * 0.7) * REEF, y = (cy + 0.15 + hash2(cx, cy, 32) * 0.7) * REEF, r = regionAt(x, y), near = Math.min(...ISLANDS.map((i) => shore(i, x, y))), lair = Math.hypot(x - REGIONS[r].x - LAIRS[r][0], y - REGIONS[r].y - LAIRS[r][1]);
        this.reef.set(key, hash2(cx, cy, 33) < 0.34 && near > 46 && lair > 90 ? { x, y, r, flip: hash2(cx, cy, 34) < 0.5 } : null);
      }
      const o = this.reef.get(key); if (o) out.push(o);
    }
    return out;
  }

  /* ------------------------------------------------ places to fish */
  private spot(cx: number, cy: number) {
    const key = `${cx},${cy}`, day = Math.floor(this.s.clock);
    if (day !== this.epoch) { this.epoch = day; this.spotCache.clear(); for (const k in this.s.empty) if (this.s.empty[k] < this.s.clock) delete this.s.empty[k]; }
    if (this.spotCache.has(key)) return this.spotCache.get(key)!;
    const h = (n: number) => hash2(cx * 7 + n, cy * 13 - n, day + 11), x = (cx + 0.2 + h(1) * 0.6) * CELL, y = (cy + 0.2 + h(2) * 0.6) * CELL, near = Math.min(...ISLANDS.map((i) => shore(i, x, y))), r = regionAt(x, y);
    let out: (Spot & { x: number; y: number }) | null = null;
    if (h(3) < 0.62 && near > 34 && !this.rocks(x - 34, y - 30, x + 34, y + 30).some((o) => Math.hypot(o.x - x, o.y - y) < 34) && trespass(r, x, y, (q) => q !== r).depth > 30) {
      const { shallow, deep } = REGIONS[r], k = h(4), kind: SpotKind = k < 0.17 ? 'glitzer' : k < 0.34 ? 'blasen' : 'schwarm';
      out = { key, region: r, kind, x, y, depth: Math.round(lerp(shallow, deep, clamp((near - 30) / 230 + (h(5) - 0.5) * 0.3))), seed: Math.floor(h(6) * 1e9), charge: kind === 'blasen' ? 4 : 5 };
    }
    this.spotCache.set(key, out);
    return out;
  }
  spots(x0: number, y0: number, x1: number, y1: number) {
    const out: (Spot & { x: number; y: number })[] = [];
    for (let cy = Math.floor(y0 / CELL); cy <= Math.floor(y1 / CELL); cy++) for (let cx = Math.floor(x0 / CELL); cx <= Math.floor(x1 / CELL); cx++) { const p = this.spot(cx, cy); if (p && !(this.s.empty[p.key] > this.s.clock) && this.open(p.region)) out.push(p); }
    for (const w of this.o.wanted()) { const x = REGIONS[w].x + LAIRS[w][0], y = REGIONS[w].y + LAIRS[w][1]; if (x > x0 && x < x1 && y > y0 && y < y1) out.push({ key: `lair-${w}`, region: w, kind: 'waechter', x, y, depth: { heimat: 29, koralle: 43, nebel: 58, eis: 77, glut: 97, stern: 120 }[w], seed: 5, charge: 9 }); }
    return out;
  }
  get near() { const { x, y } = this.s; let best: (Spot & { x: number; y: number }) | null = null, d = 38; for (const p of this.spots(x - 60, y - 60, x + 60, y + 60)) { const n = Math.hypot(p.x - x, p.y - y) - (p.kind === 'waechter' ? 18 : 0); if (n < d) { d = n; best = p; } } return best; }
  /** Somebody has to rest here for half a day. */
  drain(key: string, days = 0.5) { this.s.empty[key] = this.s.clock + days; }
}
export const ringPoints = (i: Island, n: number, grow: number) => Array.from({ length: n }, (_, k) => { const a = (k / n) * TAU, r = coast(i, a) + grow; return [Math.cos(a) * r, Math.sin(a) * r * SQUASH] as const; });
