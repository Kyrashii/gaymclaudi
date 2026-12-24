import { clamp, hash2 } from '@kit/math';
import type { Battle } from '../sim/battle';
import type { ChapterId } from '../sim/maps';

/** Size of a tile and how much one layer of books lifts it, in game pixels. */
export const TW = 26, TH = 24, LIFT = 9;
/** Tiles painted around the board, so the room goes on. */
export const PAD = 7;

type C = [number, number, number];
const hex = (s: string): C => { const n = parseInt(s.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const mix = (a: C, b: C, t: number): C => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (a: C, k: number): C => [a[0] * k, a[1] * k, a[2] * k];
const NIGHT = hex('#1d1838');

class Canvas {
  color: ImageData; normal: ImageData;
  constructor(readonly w: number, readonly h: number) { this.color = new ImageData(w, h); this.normal = new ImageData(w, h); }
  /** `nx`, `ny` tilt the surface, -1..1; `glow` keeps it bright in the dark. */
  put(x: number, y: number, c: C, nx = 0, ny = 0.6, glow = 0) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4, d = this.color.data, n = this.normal.data;
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    n[i] = 128 + nx * 127; n[i + 1] = 128 + ny * 127; n[i + 2] = glow * 255; n[i + 3] = 255;
  }
  get(x: number, y: number): C { const i = (y * this.w + x) * 4, d = this.color.data; return [d[i], d[i + 1], d[i + 2]]; }
}

/* ------------------------------------------------------------- floors */
type Floor = (x: number, y: number) => { c: C; ny?: number; nx?: number };
const planks = (tones: string[], gap: string, high: number, long: number, seed: number, grain = 0.05): Floor => {
  const t = tones.map(hex), g = hex(gap);
  return (x, y) => {
    const row = Math.floor(y / high), off = Math.floor(hash2(row, 3, seed) * long), k = Math.floor((x + off) / long), u = (((x + off) % long) + long) % long, v = ((y % high) + high) % high;
    if (v === 0 || u === 0) return { c: g, ny: 0.2 };
    const base = t[Math.floor(hash2(k, row, seed) * t.length)], streak = hash2(Math.floor(x / 7) + Math.floor(hash2(0, y, seed) * 9), y, seed + 1);
    const knot = hash2(k, row, seed + 7) > 0.86 && Math.hypot(u - long * 0.4, (v - high / 2) * 1.6) < 3.2;
    return { c: mul(base, (knot ? 0.86 : 1) + (streak > 0.72 ? -grain : streak < 0.12 ? grain : 0) + (v === 1 ? 0.06 : v === high - 1 ? -0.05 : 0)), ny: v === 1 ? 0.8 : 0.6 };
  };
};
function rug(x: number, y: number, cx: number, cy: number, rx: number, ry: number, tones: C[]): { c: C } | null {
  const a = Math.atan2((y - cy) / ry, (x - cx) / rx), d = Math.hypot((x - cx) / rx, (y - cy) / ry) + Math.sin(a * 24) * 0.008;
  if (d > 1) return null;
  const ring = d > 0.94 ? 3 : d > 0.8 ? 0 : d > 0.74 ? 2 : d > 0.5 ? 1 : d > 0.45 ? 2 : 0, wool = hash2(x, y, 5), stitch = (x + y * 2) % 4 === 0 ? 0.97 : 1;
  return { c: mul(tones[ring], stitch * (0.97 + wool * 0.06)) };
}
const FLOORS: Record<ChapterId, (w: number, h: number) => Floor> = {
  zimmer: (w, h) => {
    const wood = planks(['#e0b283', '#d9a878', '#e6bb8e'], '#b98660', 12, 74, 1), tones = ['#7cc4b8', '#a5dccb', '#fff0d2', '#5aa79f'].map(hex);
    return (x, y) => rug(x, y, w / 2, h / 2, w * 0.33, h * 0.36, tones) ?? wood(x, y);
  },
  bett: () => {
    const wood = planks(['#8a7aa6', '#81719d', '#9283ae'], '#5f5280', 14, 92, 2, 0.04), dust = hex('#b0a4c6');
    return (x, y) => { const f = wood(x, y), n = hash2(Math.floor(x / 9), Math.floor(y / 6), 8), s = hash2(x, y, 9); return n > 0.8 && s > 0.62 ? { c: dust } : s > 0.985 ? { c: dust } : f; };
  },
  bad: () => {
    const a = hex('#e9f5f3'), b = hex('#a9dcd6'), gap = hex('#86b9ba');
    return (x, y) => { const tx = Math.floor(x / 13), ty = Math.floor(y / 12), u = ((x % 13) + 13) % 13, v = ((y % 12) + 12) % 12; if (!u || !v) return { c: gap, ny: 0.3 }; const c = (tx + ty) % 2 ? a : b; return { c: mul(c, (u === 1 || v === 1 ? 1.04 : u === 12 || v === 11 ? 0.94 : 1) - hash2(tx, ty, 4) * 0.05 + (u + v === 7 && hash2(tx, ty, 6) > 0.6 ? 0.07 : 0)) }; };
  },
  tisch: (w, h) => {
    const wood = planks(['#cf8f5c', '#c98755', '#d49762'], '#b87546', 34, 400, 4, 0.05), sheet = hex('#fdf7ea'), ln = hex('#b9cfe8'), red = hex('#f0a0a8'), sq = hex('#d3e2c9');
    const on = (x: number, y: number, cx: number, cy: number, pw: number, ph: number, a: number) => { const dx = x - cx, dy = y - cy, u = dx * Math.cos(a) + dy * Math.sin(a), v = dy * Math.cos(a) - dx * Math.sin(a); return Math.abs(u) < pw && Math.abs(v) < ph ? [u + pw, v + ph] : null; };
    return (x, y) => {
      const p = on(x, y, w * 0.44, h * 0.6, 58, 76, -0.1); if (p) return { c: Math.floor(p[0]) === 14 ? red : Math.floor(p[1]) % 9 === 4 ? ln : p[0] > 115 || p[1] > 151 ? mul(sheet, 0.9) : sheet };
      const q = on(x, y, w * 0.66, h * 0.36, 46, 56, 0.16); if (q) return { c: Math.floor(q[0]) % 7 === 0 || Math.floor(q[1]) % 7 === 0 ? sq : q[0] > 91 || q[1] > 111 ? mul(sheet, 0.88) : mul(sheet, 0.97) };
      return wood(x, y);
    };
  },
  dach: () => {
    const wood = planks(['#a87f6b', '#9f7664', '#b18873'], '#6c4a4c', 16, 84, 5, 0.07), nail = hex('#6f5458');
    return (x, y) => { const row = Math.floor(y / 16), off = Math.floor(hash2(row, 3, 5) * 84), u = (((x + off) % 84) + 84) % 84, v = ((y % 16) + 16) % 16; return (u === 4 || u === 80) && (v === 4 || v === 11) ? { c: nail } : wood(x, y); };
  },
};
/** Each chapter's own colours for things that glow and drop away. */
const DEEP: Record<ChapterId, string> = { zimmer: '#2c2550', bett: '#201a3c', bad: '#24405c', tisch: '#352a5c', dach: '#291d38' };
const RIM: Record<ChapterId, string> = { zimmer: '#a8714c', bett: '#54486f', bad: '#6fa5a8', tisch: '#8d5538', dach: '#5c3f44' };

const BOOKS = ['#d9596a', '#4f8fc4', '#e3a13a', '#5aa77a', '#8a74cf', '#d97a4a', '#3f8f96'].map(hex), PAGE = hex('#f6e9cd'), PAGE2 = hex('#d8c4a0');

export interface Painted { floor: Canvas; blocks: Canvas; }
/** The whole board: `floor` is everything at ground level, `blocks` holds one book stack per raised tile. */
export function paint(b: Battle, chapter: ChapterId): Painted {
  const { s } = b, w = (s.cols + PAD * 2) * TW, h = (s.rows + PAD * 2) * TH, floor = new Canvas(w, h), tex = FLOORS[chapter](w, h);
  const tile = (c: number, r: number) => (b.inside(c, r) ? s.t[b.i(c, r)] : 'aussen'), ox = PAD * TW, oy = PAD * TH, deep = hex(DEEP[chapter]), rim = hex(RIM[chapter]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = Math.floor((x - ox) / TW), r = Math.floor((y - oy) / TH), u = (x - ox) - c * TW, v = (y - oy) - r * TH, t = tile(c, r), inside = t !== 'aussen';
    let { c: col, ny = 0.6, nx = 0 } = tex(x, y) as { c: C; ny?: number; nx?: number };
    if (inside) {
      if ((c + r) % 2) col = mul(col, 0.945);
      if (u === 0 || v === 0) col = mul(col, 0.9);
    } else {
      // Beyond the board the room sinks into the dark.
      const dx = Math.max(ox - x, x - (ox + s.cols * TW - 1), 0), dy = Math.max(oy - y, y - (oy + s.rows * TH - 1), 0), d = Math.hypot(dx, dy), B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5][(x & 3) + (y & 3) * 4] / 16;
      const k = clamp(0.36 + Math.floor((d / 95) * 7 + B * 0.9) / 7 * 0.56, 0.36, 0.92);
      col = mix(col, NIGHT, k);
      if (d <= 2) col = mix(hex('#fff0cf'), NIGHT, 0.55);
    }
    if (t === 'leer') {
      const above = tile(c, r - 1);
      if (above !== 'leer' && above !== 'aussen' && v < 11) { col = v === 0 ? mul(rim, 1.3) : mul(rim, 1 - v * 0.055 - ((x >> 2) % 5 === 0 ? 0.06 : 0)); ny = -0.4; }
      else { const far = hash2(x >> 2, y >> 2, 12); col = mix(deep, NIGHT, 0.25 + (far > 0.5 ? 0.12 : 0) + ((x + y) & 1 ? 0.05 : 0)); if (tile(c - 1, r) !== 'leer' && tile(c - 1, r) !== 'aussen' && u < 2) col = mul(rim, 0.7); if (tile(c + 1, r) !== 'leer' && tile(c + 1, r) !== 'aussen' && u > TW - 3) col = mul(rim, 0.6); }
    }
    if (t === 'ziel') { const chev = Math.abs(u - 12.5) + ((v + 20) % 8), on = chev > 8 && chev < 11 && u > 3 && u < 23; col = on ? hex('#fff6cf') : mix(hex('#f7c65a'), col, 0.25); floor.put(x, y, col, 0, 0.6, on ? 0.9 : 0.45); continue; }
    floor.put(x, y, col, nx, ny);
  }
  for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) if (s.t[b.i(c, r)] === 'gleis') rails(floor, b, c, r, ox, oy);
  b.s.t.forEach((t, i) => { if (t === 'pfuetze') puddle(floor, b, i); });
  const blocks = new Canvas(s.cols * TW, s.rows * (TH + LIFT * 2));
  for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) { const n = s.h[b.i(c, r)]; if (n) stack(blocks, b, c, r, n); }
  return { floor, blocks };
}

function rails(f: Canvas, b: Battle, c: number, r: number, ox: number, oy: number) {
  const track = b.m.track ?? [], k = track.findIndex(([x, y]) => x === c && y === r), at = (n: number) => track[n], wood = hex('#e8c186'), dark = hex('#b98a55'), groove = hex('#8f6240');
  const ways = [at(k - 1), at(k + 1)].filter(Boolean).map(([x, y]) => [x - c, y - r]);
  if (ways.length === 1) ways.push([-ways[0][0], -ways[0][1]]);
  for (let v = 0; v < TH; v++) for (let u = 0; u < TW; u++) {
    const x = u - (TW - 1) / 2, y = (v - (TH - 1) / 2) * (TW / TH);
    let d = 99, along = 0;
    const [p, q] = ways;
    if (p[0] === -q[0] && p[1] === -q[1]) { d = p[0] ? y : x; along = p[0] ? u : v; }
    else { const cx = (p[0] + q[0]) * 13, cy = (p[1] + q[1]) * 13; d = Math.hypot(x - cx, y - cy) - 13; along = Math.atan2(y - cy, x - cx) * 13; }
    const e = Math.abs(d); if (e > 9) continue;
    const seam = ((Math.floor(along) % 13) + 13) % 13 === 0;
    f.put(ox + c * TW + u, oy + r * TH + v, e > 8 ? dark : e > 3.4 && e < 5.6 ? groove : seam ? dark : wood);
  }
}

const WATER = ['#4f9fd8', '#6fbfec', '#9fdcf8', '#dff6ff'].map(hex);
/** Rounded where it meets dry floor. Also called when a puddle appears during a battle. */
export function puddle(f: Canvas, b: Battle, i: number) {
  const { cols, t } = b.s, c = i % cols, r = Math.floor(i / cols), wet = (x: number, y: number) => b.inside(c + x, r + y) && t[b.i(c + x, r + y)] === 'pfuetze';
  for (let v = 0; v < TH; v++) for (let u = 0; u < TW; u++) {
    const dx = u < TW / 2 ? -1 : 1, dy = v < TH / 2 ? -1 : 1, ex = u < TW / 2 ? u : TW - 1 - u, ey = v < TH / 2 ? v : TH - 1 - v, wx = wet(dx, 0), wy = wet(0, dy);
    const wob = Math.sin((c * TW + u) * 0.55) * 0.8 + Math.sin((r * TH + v) * 0.6 + 1) * 0.8;
    let e = 99;
    if (!wx && !wy) e = 8 - Math.hypot(Math.max(0, 9 - ex), Math.max(0, 9 - ey)); else { if (!wx) e = Math.min(e, ex - 1); if (!wy) e = Math.min(e, ey - 1); if (wx && wy && !wet(dx, dy)) e = Math.min(e, Math.hypot(ex, ey) - 2); }
    e += wob * 0.5;
    if (e < 0) continue;
    const shine = hash2((c * TW + u) >> 2, r * TH + v, 21) > 0.93;
    f.put((c + PAD) * TW + u, (r + PAD) * TH + v, e < 1 ? WATER[3] : e < 2.4 ? WATER[2] : shine ? WATER[2] : e < 5 ? WATER[1] : mix(WATER[1], WATER[0], 0.6), 0, 0.7, 0.12);
  }
}

/** A pile of books filling one tile. Neighbours of the same height use other colours. */
function stack(f: Canvas, b: Battle, c: number, r: number, n: number) {
  const x0 = c * TW, y0 = r * (TH + LIFT * 2), pick = (k: number) => BOOKS[Math.floor(hash2(c * 3 + k, r * 5 + k * 7, 31) * BOOKS.length)], cover = pick(n), side = (x: number, y: number) => (b.inside(c + x, r + y) ? b.s.h[b.i(c + x, r + y)] : 0) >= n;
  for (let v = 0; v < TH; v++) for (let u = 0; u < TW; u++) {
    const frame = (u === 3 || u === TW - 4) && v > 2 && v < TH - 3 || (v === 3 || v === TH - 4) && u > 2 && u < TW - 3, plate = u > 7 && u < TW - 8 && v > 7 && v < 12, edge = u === 0 || v === 0 || u === TW - 1 || v === TH - 1;
    let col = frame ? mix(cover, hex('#ffe9b0'), 0.5) : plate ? (v === 9 && u > 9 && u < TW - 10 ? mul(cover, 0.7) : mix(cover, hex('#fff3d8'), 0.75)) : mul(cover, 1.05 + hash2(x0 + u, y0 + v, 3) * 0.05);
    if (edge) col = mul(cover, v === 0 || u === 0 ? (side(v === 0 ? 0 : -1, v === 0 ? -1 : 0) ? 0.85 : 1.3) : 0.8);
    f.put(x0 + u, y0 + v, col, u < 2 ? -0.4 : u > TW - 3 ? 0.4 : 0, v < 2 ? 0.8 : 0.6);
  }
  for (let v = 0; v < n * LIFT; v++) for (let u = 0; u < TW; u++) {
    const level = Math.floor(v / LIFT), w = v % LIFT, col = pick(n - level), spine = hash2(c, r + level, 17) > 0.5, last = level === n - 1 && w === LIFT - 1;
    let q = w === 0 || w >= LIFT - 2 ? mul(col, w === 0 ? 0.95 : 0.7) : spine ? (u % 9 === 4 && w > 1 && w < 6 ? hex('#ffe08a') : mul(col, 0.86)) : u < 2 ? mul(col, 0.8) : w % 2 ? PAGE : PAGE2;
    if (u === 0 || u === TW - 1) q = mul(q, 0.75);
    if (last) q = mul(col, 0.42);
    f.put(x0 + u, y0 + TH + v, q, 0, -0.35);
  }
}
/** Where the picture of a raised tile sits inside `blocks`. */
export const blockAt = (c: number, r: number) => ({ u: c * TW, v: r * (TH + LIFT * 2) });
