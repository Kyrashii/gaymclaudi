import { hash2 } from '@kit/math';
import { bau, type Season } from '../sim/data';
import { T } from '../sim/maps';
import type { World } from '../sim/world';

export const TILE = 16;
/** Tiles painted around the map, so a wide screen never sees the end of the world. */
export const RIM = 14;
type C3 = [number, number, number];
const hex = (h: string): C3 => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const pack = (c: C3) => (0xff000000 | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0;
const tones = (...h: string[]) => h.map((x) => pack(hex(x)));
interface Look { grass: number[]; wild: number[]; path: number[]; sand: number[]; soil: number[]; water: number[]; bank: number; foam: number; fleck: number[]; bloom: number[] }
/** Four tones each from dark to light. */
const LOOK: Record<Season, Look> = {
  fruehling: { grass: tones('#79bf5e', '#86ca64', '#94d56d', '#a3de79'), wild: tones('#4c944f', '#559e54', '#60a85a', '#6bb260'), path: tones('#cfa572', '#dab17e', '#e4bd8b', '#ecc998'), sand: tones('#ead09a', '#f1dba9', '#f7e6b9', '#fbeec9'), soil: tones('#8d5f46', '#99694d', '#a57456', '#b07f60'), water: tones('#3f9bd4', '#4baadf', '#5ab8e7', '#70c7ee'), bank: pack(hex('#a07a52')), foam: pack(hex('#dcf5ff')), fleck: tones('#bbe98a', '#68ae54'), bloom: tones('#ffffff', '#ffb3cc', '#ffe27a') },
  sommer: { grass: tones('#6bb554', '#77c159', '#85cc61', '#94d66b'), wild: tones('#3f884a', '#48924e', '#529d53', '#5da759'), path: tones('#d2a66d', '#deb37a', '#e8c088', '#f0cc97'), sand: tones('#eed393', '#f5dfa4', '#faeab6', '#fef2c8'), soil: tones('#8a5a42', '#966449', '#a26f52', '#ad7a5c'), water: tones('#3296d3', '#3ea7e0', '#4eb7ea', '#66c8f1'), bank: pack(hex('#a0764c')), foam: pack(hex('#dcf5ff')), fleck: tones('#b0e27c', '#58a24c'), bloom: tones('#ffffff', '#ffd84a', '#ff9b8a') },
  herbst: { grass: tones('#aca550', '#b9b158', '#c5bc62', '#d0c66e'), wild: tones('#8d7a44', '#98844a', '#a48f51', '#b09a5a'), path: tones('#c59867', '#d1a573', '#dcb280', '#e6bf8f'), sand: tones('#e4c996', '#ecd5a5', '#f3e0b5', '#f8e9c5'), soil: tones('#7f5440', '#8b5e47', '#976850', '#a2735a'), water: tones('#3f8abb', '#4b99c8', '#5aa8d2', '#6fb8dc'), bank: pack(hex('#8c6644')), foam: pack(hex('#d5ecf7')), fleck: tones('#e4d786', '#938d46'), bloom: tones('#e8763f', '#d9543f', '#f2b13f') },
  winter: { grass: tones('#d4e3f3', '#e0ecf8', '#ebf4fc', '#f5fafe'), wild: tones('#b7cee5', '#c4d8ec', '#d0e2f1', '#dcebf6'), path: tones('#c6bbc8', '#d1c7d2', '#dbd3dc', '#e5dfe6'), sand: tones('#dedada', '#e7e5e4', '#f0eeee', '#f8f7f7'), soil: tones('#b5a3a0', '#c0afab', '#cbbcb7', '#d5c8c3'), water: tones('#64a4d0', '#74b3db', '#87c2e4', '#9dd0ec'), bank: pack(hex('#949cb4')), foam: pack(hex('#f2faff')), fleck: tones('#ffffff', '#c0d3e9'), bloom: tones('#ffffff', '#d0e3f6', '#ffffff') },
};
const STONE = tones('#9f97b0', '#bdb5ca', '#d2ccdc', '#e4e0ea'), PLANK = tones('#a8763f', '#e3b877', '#efc98b', '#f8d9a2'), HOLE = pack(hex('#6a4450'));
const BUTTON = [tones('#d9587a', '#ff8fae', '#ffb4c8'), tones('#4a9cc4', '#6fc3e8', '#a3dcf4'), tones('#dda53a', '#ffcf5a', '#ffe494'), tones('#8f6fc8', '#b795ea', '#d3bdf5')];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], N = 256;

let cloud: Float32Array | null = null;
function clouds() {
  if (cloud) return cloud;
  const out = new Float32Array(N * N);
  for (const [cells, amp, seed] of [[4, 0.5, 1], [10, 0.3, 2], [32, 0.2, 3]]) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x / N) * cells, v = (y / N) * cells, xi = Math.floor(u), yi = Math.floor(v), fx = u - xi, fy = v - yi, a = fx * fx * (3 - 2 * fx), b = fy * fy * (3 - 2 * fy), h = (i: number, j: number) => hash2(i % cells, j % cells, seed);
    const p = h(xi, yi), q = h(xi + 1, yi), r = h(xi, yi + 1), s = h(xi + 1, yi + 1);
    out[y * N + x] += amp * (p + (q - p) * a + (r - p) * b + (p - q - r + s) * a * b);
  }
  return (cloud = out);
}

/**
 * The meadow as one picture. Only tiles that changed are painted again; a new season is painted
 * a few rows per frame, so nothing stutters. The picture repeats, which puts the rim around the map.
 */
export class Ground {
  readonly image: ImageData; readonly full: number;
  private d: Uint32Array; private kind: Uint8Array; private n = clouds();
  /** What each tile showed when it was last painted. */
  private was: Int16Array; private season: Season; private row = -1; private wait = 0; private seen = -1;

  constructor(private w: World) {
    const f = (this.full = w.size + RIM * 2), px = f * TILE;
    this.image = new ImageData(px, px); this.d = new Uint32Array(this.image.data.buffer); this.kind = new Uint8Array(px * px); this.was = new Int16Array(w.size * w.size); this.season = w.season;
    this.shapes(); this.diff(); for (let y = 0; y < f; y++) this.paintRow(y);
    this.seen = w.version; w.dirt.clear();
  }
  land(x: number, y: number) { const s = this.w.size; return this.w.land.ground[Math.max(0, Math.min(s - 1, y)) * s + Math.max(0, Math.min(s - 1, x))]; }
  private noise(x: number, y: number) { return this.n[(y & 255) * N + (x & 255)]; }

  /** Tiles blend at their corners and the seam wanders a little. The land itself never changes. */
  private shapes() {
    const px = this.full * TILE, off = RIM * TILE, sum = new Float32Array(8);
    for (let j = 0; j < px; j++) for (let i = 0; i < px; i++) {
      const x = i >= px - off ? i - px : i, y = j >= px - off ? j - px : j;
      const wx = (x + 0.5) / TILE - 0.5 + (this.noise(x * 3 + 90, y * 3) - 0.5) * 0.8, wy = (y + 0.5) / TILE - 0.5 + (this.noise(x * 3, y * 3 + 77) - 0.5) * 0.8;
      const x0 = Math.floor(wx), y0 = Math.floor(wy), fx = wx - x0, fy = wy - y0, a = this.land(x0, y0), b = this.land(x0 + 1, y0), c = this.land(x0, y0 + 1), e = this.land(x0 + 1, y0 + 1);
      let best = a;
      if (a !== b || b !== c || c !== e) { sum[a] = sum[b] = sum[c] = sum[e] = 0; sum[a] += (1 - fx) * (1 - fy); sum[b] += fx * (1 - fy); sum[c] += (1 - fx) * fy; sum[e] += fx * fy; for (const k of [b, c, e]) if (sum[k] > sum[best]) best = k; }
      this.kind[j * px + i] = best;
    }
  }
  /** Compares every tile with what was painted and returns the ones that look different now. */
  private diff() {
    const { w } = this, out: number[] = [];
    for (let t = 0; t < this.was.length; t++) { const h = w.occ[t] ? w.house(w.occ[t]) : undefined, v = w.trail(t) + w.ways[t] * 4 + (h && bau(h.k).kind === 'feld' ? 32 : 0); if (v !== this.was[t]) { this.was[t] = v; out.push(t); } }
    return out;
  }
  /** Returns true when the picture has to be sent to the graphics chip again. */
  update(dt: number) {
    const { w, full } = this; this.wait -= dt;
    if (w.season !== this.season) { this.season = w.season; this.row = 0; }
    if (this.row >= 0) { for (let i = 0; i < 2 && this.row < full; i++) this.paintRow(this.row++); if (this.row < full) return false; this.row = -1; return true; }
    if (this.wait > 0 || (this.seen === w.version && !w.dirt.size)) return false;
    if (this.seen === w.version && this.wait > -2.4) return false;
    this.seen = w.version; w.dirt.clear(); this.wait = 0.12;
    const s = w.size, todo = new Set<number>(); for (const t of this.diff()) { const x = t % s, y = Math.floor(t / s); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) todo.add(((y + j + full) % full) * full + ((x + i + full) % full)); }
    for (const t of todo) this.paint(t % full, Math.floor(t / full));
    return todo.size > 0;
  }
  private paintRow(y: number) { for (let x = 0; x < this.full; x++) this.paint(x, y); }
  private trail(x: number, y: number) { const s = this.w.size; return x < 0 || y < 0 || x >= s || y >= s ? 0 : this.was[y * s + x] & 3; }
  private way(x: number, y: number) { const s = this.w.size; return x < 0 || y < 0 || x >= s || y >= s ? 0 : (this.was[y * s + x] >> 2) & 7; }

  private paint(tx: number, ty: number) {
    const { full, kind, d } = this, L = LOOK[this.season], PX = full * TILE, wx = tx >= full - RIM ? tx - full : tx, wy = ty >= full - RIM ? ty - full : ty, winter = this.season === 'winter';
    const inside = wx >= 0 && wy >= 0 && wx < this.w.size && wy < this.w.size, state = inside ? this.was[wy * this.w.size + wx] : 0, way = (state >> 2) & 7, field = state >= 32;
    const around = this.trail(wx, wy) + this.trail(wx - 1, wy) + this.trail(wx + 1, wy) + this.trail(wx, wy - 1) + this.trail(wx, wy + 1) + this.trail(wx - 1, wy - 1) + this.trail(wx + 1, wy - 1) + this.trail(wx - 1, wy + 1) + this.trail(wx + 1, wy + 1) > 0;
    const look = (i: number, j: number) => kind[(((j % PX) + PX) % PX) * PX + (((i % PX) + PX) % PX)];
    for (let j = 0; j < TILE; j++) for (let i = 0; i < TILE; i++) {
      const ax = tx * TILE + i, ay = ty * TILE + j, x = wx * TILE + i, y = wy * TILE + j, k = kind[ay * PX + ax];
      const bay = BAYER[(x & 3) + (y & 3) * 4] / 16 - 0.5, v = this.noise(x, y), t = Math.max(0, Math.min(3, Math.floor((v - 0.28) * 9 + bay * 0.45)));
      let c = L.grass[t];
      if (k === T.Dickicht) c = L.wild[t];
      else if (k === T.Sand) { c = L.sand[t]; if (look(ax, ay + 3) === T.Wasser) c = L.sand[0]; else if (hash2(x, y, 5) > 0.991) c = L.path[0]; }
      else if (k === T.Erde) { c = L.soil[t]; if (hash2(x >> 1, y, 6) > 0.97) c = L.soil[0]; }
      else if (k === T.Wasser) {
        c = L.water[Math.max(0, Math.min(3, Math.floor((this.noise(x, y * 2) - 0.28) * 9 + bay * 0.45)))];
        let up = 0; for (let q = 1; q <= 7; q++) if (look(ax, ay - q) !== T.Wasser) { up = q; break; }
        if (up) c = up <= 3 ? L.bank : up === 4 ? L.foam : up < 7 ? L.water[3] : c;
        else if (look(ax - 1, ay) !== T.Wasser || look(ax + 1, ay) !== T.Wasser || look(ax, ay + 1) !== T.Wasser) c = L.foam;
        else if (look(ax - 3, ay) !== T.Wasser || look(ax + 3, ay) !== T.Wasser || look(ax, ay + 3) !== T.Wasser) c = L.water[3];
      }
      if (around && k !== T.Wasser && !way && !field) {
        // Paws wear the grass down, first in prints, then in a real path.
        const u = (x + 0.5) / TILE - 0.5, q = (y + 0.5) / TILE - 0.5, x0 = Math.floor(u), y0 = Math.floor(q), fx = u - x0, fy = q - y0, a = (this.trail(x0, y0) * (1 - fx) + this.trail(x0 + 1, y0) * fx) * (1 - fy) + (this.trail(x0, y0 + 1) * (1 - fx) + this.trail(x0 + 1, y0 + 1) * fx) * fy;
        const m = a * 0.5 + (this.noise(x * 3, y * 3) - 0.5) * 0.7 + bay * 0.12;
        if (m > 0.46) c = L.path[t]; else if (m > 0.38) c = k === T.Wiese ? L.fleck[1] : L.path[0];
      }
      if (field) {
        const sz = 48, h = this.w.house(this.w.occ[wy * this.w.size + wx]), fx = h ? x - h.x * TILE : 8, fy = h ? y - h.y * TILE : 8, rim = Math.min(fx, fy, sz - 1 - fx, sz - 1 - fy);
        if (rim >= this.noise(x * 5, y * 5) * 5 - 1.4) c = fy % 8 < 2 ? L.soil[0] : fy % 8 === 7 ? L.soil[3] : L.soil[Math.min(2, t)];
      }
      if (way === 1) c = this.pebble(x, y, c, winter);
      else if (way === 2) c = this.button(i, j, wx, wy, c);
      else if (way === 3) {
        const flat = this.way(wx - 1, wy) === 3 || this.way(wx + 1, wy) === 3 || (this.land(wx - 1, wy) !== T.Wasser) || (this.land(wx + 1, wy) !== T.Wasser), a = flat ? i : j, b = flat ? j : i;
        if (b > 0 && b < 14) { const p = Math.floor(a / 4); c = a % 4 === 3 ? PLANK[0] : b === 1 || b === 13 ? PLANK[1] : PLANK[1 + ((p + wx * 3 + wy) % 3)]; if (winter && b < 4 && a % 4 !== 3) c = L.grass[3]; } else if (b >= 14 && flat) c = PLANK[0];
      }
      d[ay * PX + ax] = c;
    }
    if (state) return;
    /* strokes of grass and specks of blossom */
    for (let q = 0; q < 6; q++) {
      const x = 1 + Math.floor(hash2(wx * 7 + q, wy, 9) * 10), y = 3 + Math.floor(hash2(wx, wy * 7 + q, 10) * 11), i = (ty * TILE + y) * PX + tx * TILE + x, k = kind[i], r = hash2(wx + q * 31, wy, 11);
      if ((k !== T.Wiese && k !== T.Dickicht) || kind[i + 3] !== k || d[i] === L.path[0] || L.path.includes(d[i])) continue;
      const c = L.fleck[r > 0.45 ? 0 : 1]; d[i] = c; if (winter) { if (r > 0.6) d[i + 1] = c; continue; }
      d[i - PX] = c; if (r > 0.3) d[i + 2] = c; if (r > 0.6) { d[i + 1] = c; d[i + 2 - PX] = c; }
      if (r > 0.9) { const b = L.bloom[(wx + q) % 3]; d[i + 3] = d[i + 4] = d[i + 3 - PX] = d[i + 4 - PX] = b; }
    }
  }
  /** Rounded stones in rows that do not quite line up. */
  private pebble(x: number, y: number, under: number, winter: boolean) {
    const row = Math.floor(y / 5), sh = (row & 1) * 3 + Math.floor(hash2(row, 1, 3) * 2), col = Math.floor((x + sh) / 7), ox = (((x + sh) % 7) + 7) % 7, oy = ((y % 5) + 5) % 5;
    if (ox === 6 || oy === 4 || ((ox === 0 || ox === 5) && (oy === 0 || oy === 3))) return hash2(x, y, 4) > 0.5 ? STONE[0] : under;
    const v = hash2(col, row, 4); return winter && oy === 0 ? STONE[3] : oy === 0 ? STONE[3] : oy === 3 ? STONE[1] : v > 0.6 ? STONE[2] : v > 0.25 ? STONE[2] : STONE[1];
  }
  private button(i: number, j: number, wx: number, wy: number, under: number) {
    const dx = i - 7.5, dy = (j - 7.5) * 1.08, r = Math.hypot(dx, dy); if (r > 7.6) return under;
    const c = BUTTON[Math.floor(hash2(wx, wy, 12) * 4)];
    if (r > 6.5) return c[0]; if (r > 5.2) return dy < 0 ? c[2] : c[1];
    if ((i === 6 || i === 9) && (j === 6 || j === 9)) return HOLE;
    return r > 4.4 ? c[0] : c[1];
  }
}
