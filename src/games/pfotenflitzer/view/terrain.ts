import { clamp, hash2, lerp } from '@kit/math';
import { BRIDGE, GAP, type Track } from '../sim/track';
import type { Place } from './themes';

const { floor, hypot } = Math;
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export function noise(x: number, z: number, seed = 0) {
  const i = floor(x), j = floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return lerp(lerp(hash2(i, j, seed), hash2(i + 1, j, seed), a), lerp(hash2(i, j + 1, seed), hash2(i + 1, j + 1, seed), a), b);
}
/** Two turned layers, so no grid shows through. */
export const patches = (x: number, z: number, seed = 0) => noise(x * 0.8 + z * 0.6, z * 0.8 - x * 0.6, seed) * 0.62 + noise((x * 0.42 - z * 0.91) * 2.1, (z * 0.42 + x * 0.91) * 2.1, seed + 1) * 0.38;
const CELL = 5, MARGIN = 115;

/** Land that hugs the roads and does what it likes elsewhere. */
export class Terrain {
  readonly x0: number; readonly z0: number; readonly nx: number; readonly nz: number;
  readonly cell = CELL;
  readonly h: Float32Array;
  /** Metres to the closest road edge. */
  readonly away: Float32Array;

  /** `plots` are [x, z, radius]: places that need dry, level ground. */
  constructor(t: Track, place: Place, plots: [number, number, number][] = []) {
    const { main } = t, x = [Math.min(...main.x), Math.max(...main.x)], z = [Math.min(...main.z), Math.max(...main.z)], m = t.mirror ? -1 : 1;
    this.x0 = floor((x[0] - MARGIN) / CELL) * CELL; this.z0 = floor((z[0] - MARGIN) / CELL) * CELL;
    this.nx = Math.ceil((x[1] + MARGIN - this.x0) / CELL) + 1; this.nz = Math.ceil((z[1] + MARGIN - this.z0) / CELL) + 1;
    const n = this.nx * this.nz; this.h = new Float32Array(n); this.away = new Float32Array(n);
    const pts: number[] = [];
    for (const p of t.paths) for (let i = 0; i < p.n; i += 2) pts.push(p.x[i], p.z[i], p.y[i], p.half[i] + p.shoulder[i], p.flags[i] & (BRIDGE | GAP) ? 1 : 0);
    const rivers = (place.rivers ?? []).map((r) => ({ w: r.width / 2, p: r.points.map(([a, b]) => [a * m, b]) })), level = place.water ?? 0;
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) {
      const px = this.x0 + i * CELL, pz = this.z0 + j * CELL;
      let near = 1e9, land = 1e9, sum = 0, all = 0;
      for (let k = 0; k < pts.length; k += 5) {
        const d2 = (pts[k] - px) ** 2 + (pts[k + 1] - pz) ** 2, d = Math.sqrt(d2) - pts[k + 3];
        if (d < near) near = d;
        if (pts[k + 4]) continue;
        if (d < land) land = d;
        const w = 1 / (d2 * d2 * d2 * d2 + 1); sum += pts[k + 2] * w; all += w;
      }
      const road = all ? sum / all : 0, far = smooth(1.5, 30, land);
      const bumps = (noise(px * 0.018, pz * 0.018, 3) - 0.35) * 1.3 + (noise(px * 0.05, pz * 0.05, 5) - 0.5) * 0.4;
      let natural = (place.low ?? road) + bumps * place.hills * smooth(6, 46, near) + smooth(55, 112, near) * place.hills * 1.1;
      for (const [sx, sz, dx, dz] of place.sea ?? []) natural = lerp(natural, level - 4, smooth(0, 26, (px - sx * m) * dx * m + (pz - sz) * dz));
      let h = lerp(road - 1, natural, far);
      for (const r of rivers) {
        let d = 1e9;
        for (let q = 0; q + 1 < r.p.length; q++) { const [ax, az] = r.p[q], [bx, bz] = r.p[q + 1], l = (bx - ax) ** 2 + (bz - az) ** 2, u = clamp(((px - ax) * (bx - ax) + (pz - az) * (bz - az)) / l); d = Math.min(d, hypot(px - lerp(ax, bx, u), pz - lerp(az, bz, u))); }
        const k = (1 - smooth(r.w * 0.75, r.w + 7, d)) * smooth(-1, 5, land);
        if (k > 0) h = lerp(h, Math.min(h, level - 1.7), k);
      }
      if (place.water !== undefined) for (const [a, b, r] of plots) { const k = 1 - smooth(r, r + 11, hypot(px - a, pz - b)); if (k > 0) h = lerp(h, Math.max(h, level + 1.5), k); }
      this.h[j * this.nx + i] = h; this.away[j * this.nx + i] = near;
    }
  }
  private read(v: Float32Array, x: number, z: number) {
    const u = clamp((x - this.x0) / CELL, 0, this.nx - 1.001), w = clamp((z - this.z0) / CELL, 0, this.nz - 1.001), i = floor(u), j = floor(w), k = j * this.nx + i;
    return lerp(lerp(v[k], v[k + 1], u - i), lerp(v[k + this.nx], v[k + this.nx + 1], u - i), w - j);
  }
  at(x: number, z: number) { return this.read(this.h, x, z); }
  free(x: number, z: number) { return this.read(this.away, x, z); }
  steep(x: number, z: number) { return hypot(this.at(x + 3, z) - this.at(x - 3, z), this.at(x, z + 3) - this.at(x, z - 3)) / 6; }
}
