import { hash2 } from '@kit/math';
import { COLS, ROWS, TILE } from './data';
import type { MapDef, Route } from './maps';

export type Spot = 'frei' | 'weg' | 'torte' | 'wasser' | 'baum' | 'stein' | 'deckchen' | 'hebel';
const CORNER = 9, STEP = 3;
export const mid = (n: number) => (n + 0.5) * TILE;

/** A route as points every few pixels, so guests can walk it by distance in both directions. */
export class Way {
  readonly x: number[] = []; readonly y: number[] = [];
  readonly length: number;
  /** Stretches in pixels along the way. */
  tunnel: [number, number] | null = null;
  ice: [number, number][] = [];
  belt: [number, number][] = [];

  constructor(route: Route, air = false) {
    const c = (air && route.sky ? [route.sky, route.at.at(-1)!] : route.at).map(([a, b]) => [mid(a), mid(b)] as const), pts: [number, number][] = [], corners: number[] = [];
    if (air) {
      // Fliers take a lazy curve instead of the road.
      const [ax, ay] = c[0], [bx, by] = c[c.length - 1], dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy), side = ax < bx ? 1 : -1;
      for (let i = 0; i <= 40; i++) { const t = i / 40, bow = Math.sin(t * Math.PI * 2) * l * 0.1 * side; pts.push([ax + dx * t - (dy / l) * bow, ay + dy * t + (dx / l) * bow]); }
    } else c.forEach(([x, y], i) => {
      const p = c[i - 1], n = c[i + 1];
      corners.push(pts.length);
      if (!p || !n) { pts.push([x, y]); return; }
      const inn = [Math.sign(x - p[0]), Math.sign(y - p[1])], out = [Math.sign(n[0] - x), Math.sign(n[1] - y)];
      for (let k = 0; k <= 4; k++) { const t = k / 4, a = (1 - t) ** 2, b = t * t; pts.push([x - inn[0] * CORNER * a + out[0] * CORNER * b, y - inn[1] * CORNER * a + out[1] * CORNER * b]); }
    });
    // Resample evenly.
    let total = 0;
    const at = pts.map((p, i) => (total += i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0));
    this.length = total;
    for (let d = 0, i = 1; d <= total + STEP; d += STEP) {
      const q = Math.min(d, total);
      while (i < pts.length - 1 && at[i] < q) i++;
      const t = (q - at[i - 1]) / (at[i] - at[i - 1] || 1);
      this.x.push(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t); this.y.push(pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t);
    }
    if (!air) {
      const far = (k: number) => at[corners[k]];
      if (route.tunnel !== undefined) this.tunnel = [far(route.tunnel) + 6, far(route.tunnel + 1) + 2];
      const from = (k: number) => [far(k) + 8, far(k + 1)] as [number, number];
      this.ice = (route.ice ?? []).map(from); this.belt = (route.belt ?? []).map(from);
    }
  }
  private read(list: number[], d: number) {
    const q = Math.max(0, Math.min(this.length, d)) / STEP, i = Math.min(list.length - 2, Math.floor(q)), t = q - i;
    return list[i] + (list[i + 1] - list[i]) * Math.min(1, t);
  }
  px(d: number) { return this.read(this.x, d); }
  py(d: number) { return this.read(this.y, d); }
  heading(d: number) { return Math.atan2(this.py(d + 4) - this.py(d - 4), this.px(d + 4) - this.px(d - 4)); }
  hidden(d: number) { return !!this.tunnel && d > this.tunnel[0] && d < this.tunnel[1]; }
  rolling(d: number) { return this.belt.some(([a, b]) => d > a && d < b); }
  icy(d: number) { return this.ice.some(([a, b]) => d > a && d < b); }
}

/** Tiles between two corners, both included. */
export function tilesOf(route: Route): [number, number][] {
  const out: [number, number][] = [];
  route.at.forEach(([c, r], i) => {
    const n = route.at[i + 1];
    if (!n) { out.push([c, r]); return; }
    if (route.tunnel === i) { out.push([c, r]); return; }
    const dc = Math.sign(n[0] - c), dr = Math.sign(n[1] - r);
    for (let a = c, b = r; a !== n[0] || b !== n[1]; a += dc, b += dr) out.push([a, b]);
  });
  return out;
}

export const key = (c: number, r: number) => r * COLS + c;
export const inside = (c: number, r: number) => c >= 0 && r >= 0 && c < COLS && r < ROWS;

export class Board {
  readonly spots: Spot[] = Array(COLS * ROWS).fill('frei');
  readonly ways: Way[]; readonly air: Way[];
  readonly cake: { c: number; r: number; x: number; y: number };

  constructor(readonly map: MapDef) {
    this.ways = map.routes.map((r) => new Way(r)); this.air = map.routes.map((r) => new Way(r, true));
    const put = (c: number, r: number, s: Spot) => { if (inside(c, r)) this.spots[key(c, r)] = s; };
    for (const [c, r, w, h] of map.water ?? []) for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) put(c + i, r + j, 'wasser');
    for (const route of map.routes) for (const [c, r] of tilesOf(route)) put(c, r, 'weg');
    const [cc, cr] = map.routes[0].at.at(-1)!;
    this.cake = { c: cc, r: cr, x: mid(cc), y: mid(cr) };
    for (const d of [-1, 0, 1]) if (this.at(cc + d, cr) !== 'weg' || !d) put(cc + d, cr, 'torte');
    // Whatever stood right behind the cake would be hidden by it.
    if (this.at(cc, cr - 1) === 'frei') put(cc, cr - 1, 'torte');
    for (const [c, r] of map.doilies ?? []) put(c, r, 'deckchen');
    for (const [c, r] of map.rocks ?? []) put(c, r, 'stein');
    if (map.lever) put(...map.lever, 'hebel');
    // Trees only where the road is out of reach for most things anyway.
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (this.at(c, r) !== 'frei') continue;
      let near = false;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const s = this.at(c + i, r + j); if (s === 'weg' || s === 'torte') near = true; }
      if (!near && hash2(c, r, map.id.charCodeAt(0) * 7 + map.id.charCodeAt(1)) < 0.5) put(c, r, 'baum');
    }
  }
  at(c: number, r: number): Spot | null { return inside(c, r) ? this.spots[key(c, r)] : null; }
  free(c: number, r: number) { const s = this.at(c, r); return s === 'frei' || s === 'deckchen'; }
}
