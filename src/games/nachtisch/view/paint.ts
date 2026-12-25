import { hash2, type Rgb, rgb } from '@kit';
import { T, type Level } from '../sim/level';

/** Height the pictures reach above the first row, for the tall wall at the back. */
export const LIFT = 14;
interface Look { floor: string[]; tile: [string, string]; rug: [string, string, string]; paper: [string, string]; board: string; top: string; edge: string; kind: 'dielen' | 'wiese' | 'matte'; ambient: Rgb; lamp: Rgb }
export const LOOKS: Look[] = [
  { floor: ['#c98a5e', '#c18257', '#d1946a'], tile: ['#f0dcc0', '#7fa8c9'], rug: ['#d9596a', '#f0a08a', '#b8435a'], paper: ['#f2cf9a', '#e8bd84'], board: '#a5653f', top: '#5b3a4f', edge: '#7a5063', kind: 'dielen', ambient: [0.66, 0.62, 0.9], lamp: [1, 0.8, 0.5] },
  { floor: ['#8a93b5', '#838cae', '#939cbd'], tile: ['#dfe9ee', '#58b5b0'], rug: ['#e86aa0', '#7f5fd0', '#5a4a9f'], paper: ['#6f86c9', '#657bbd'], board: '#3f4a78', top: '#2f3358', edge: '#4a5185', kind: 'dielen', ambient: [0.6, 0.66, 0.95], lamp: [0.6, 0.85, 1] },
  { floor: ['#a8744f', '#9c6a48', '#b27f59'], tile: ['#f4ecd9', '#3f5f94'], rug: ['#3f6fa5', '#f4e2b0', '#2f4f80'], paper: ['#5fa0b5', '#5594a9'], board: '#f0e4c9', top: '#26405a', edge: '#3a5f7d', kind: 'dielen', ambient: [0.62, 0.68, 0.96], lamp: [1, 0.8, 0.5] },
  { floor: ['#f0c0c4', '#c9d9f0', '#f7e3b5'], tile: ['#fff4ec', '#ffb0c4'], rug: ['#8a9fe8', '#ffe07a', '#6f80d0'], paper: ['#ffd3dc', '#c9b8f2'], board: '#fff4ec', top: '#6a4f86', edge: '#8a6fa8', kind: 'matte', ambient: [0.68, 0.62, 0.92], lamp: [1, 0.78, 0.6] },
  { floor: ['#5f9f58', '#579552', '#69aa5f'], tile: ['#c9c3d0', '#b0a8bd'], rug: ['#7fc06a', '#ffe9a0', '#6fb35f'], paper: ['#b8705a', '#a5604e'], board: '#7a4a42', top: '#8f5a4c', edge: '#c08a70', kind: 'wiese', ambient: [0.58, 0.68, 0.98], lamp: [1, 0.85, 0.5] },
  { floor: ['#94785f', '#8a6f58', '#9d8168'], tile: ['#b5a8b8', '#8a7d94'], rug: ['#8a4f70', '#d9a56a', '#6a3a5a'], paper: ['#7d6a8f', '#726085'], board: '#5a4560', top: '#3a2c48', edge: '#594668', kind: 'dielen', ambient: [0.58, 0.58, 0.94], lamp: [1, 0.78, 0.45] },
  // Behind the wall: bricks, planks and candle light.
  { floor: ['#b87f52', '#ae774c', '#c28a5c'], tile: ['#e8c9a0', '#c98a5a'], rug: ['#c9495f', '#ffcf7a', '#a53a52'], paper: ['#c4705a', '#b06150'], board: '#7a4a35', top: '#4a2c3a', edge: '#6b4250', kind: 'dielen', ambient: [0.62, 0.5, 0.6], lamp: [1, 0.76, 0.42] },
];
type C3 = [number, number, number];
const c3 = (h: string): C3 => rgb(h).map((v) => v * 255) as C3;
const mix = (a: C3, b: C3, t: number): C3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const DARK: C3 = [46, 28, 66];

/** Floor and walls of a whole flat in one picture, `LIFT` px taller than the map. */
export function paint(L: Level, look: number): ImageData {
  const K = LOOKS[look], W = L.w * T, H = L.h * T + LIFT, img = new ImageData(W, H), d = img.data;
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= L.w || y >= L.h ? '#' : L.tiles[y * L.w + x]), wall = (x: number, y: number) => at(x, y) === '#' || at(x, y) === 'D' || at(x, y) === 'E';
  const g = (x: number, y: number) => (x < 0 || y < 0 || x >= L.w || y >= L.h ? '#' : wall(x, y) ? '#' : L.ground[y * L.w + x]);
  const F = K.floor.map(c3), A = K.tile.map(c3), R = K.rug.map(c3), P = K.paper.map(c3), B = c3(K.board), TOP = c3(K.top), EDGE = c3(K.edge), WATER = c3('#6fb8e8'), SHINE = c3('#d5f2ff'), CREAK = c3('#f2c98a');
  const put = (x: number, y: number, c: C3) => { const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; };

  const plank = (x: number, y: number): C3 => {
    const row = Math.floor(y / 8), off = Math.floor(hash2(row, 3) * 40), n = Math.floor((x + off) / 40), c = F[Math.floor(hash2(n, row, 5) * 3)];
    if (y % 8 === 7 || (x + off) % 40 === 39) return mix(c, DARK, 0.26);
    if (y % 8 === 0) return mix(c, [255, 240, 210], 0.12);
    return hash2(x >> 2, y, 9) > 0.86 ? mix(c, DARK, 0.09) : c;
  };
  const base = (x: number, y: number): C3 => {
    if (K.kind === 'matte') { const a = Math.floor(x / 24), b = Math.floor(y / 24), c = F[(((a + b * 2) % 3) + 3) % 3], u = x % 24, v = y % 24; if (u === 0 || v === 0 || (Math.abs(u - 12) < 3 && v < 3 && v > 0 ? v === 2 : false)) return mix(c, DARK, 0.2); return u === 1 || v === 1 ? mix(c, [255, 255, 255], 0.3) : c; }
    if (K.kind === 'wiese') {
      const n = hash2(x >> 3, y >> 3, 2) * 0.5 + hash2(x >> 2, y >> 2, 4) * 0.5, c = F[n > 0.62 ? 2 : n < 0.36 ? 1 : 0], t = hash2(Math.floor(x / 5), Math.floor(y / 5), 7), u = x % 5, v = y % 5;
      if (t > 0.94 && u < 2 && v < 2) return hash2(x / 5, y / 5, 8) > 0.5 ? [255, 236, 170] : [250, 190, 210];
      return t > 0.7 && u === 2 && v > 1 ? mix(c, DARK, 0.18) : t > 0.55 && t < 0.62 && (u === 1 || u === 3) && v === 2 ? mix(c, [240, 255, 190], 0.25) : c;
    }
    return plank(x, y);
  };
  const floor = (x: number, y: number, a: number, b: number, k: string): C3 => {
    const u = x - a * T, v = y - b * T;
    if (k === ':') {
      if (K.kind === 'wiese') { const s = (x + (Math.floor(y / 8) % 2) * 8) % 16, q = y % 8, c = mix(A[0], A[1], hash2(Math.floor((x + (Math.floor(y / 8) % 2) * 8) / 16), Math.floor(y / 8))); return s === 0 || q === 0 ? mix(c, DARK, 0.4) : s === 1 || q === 1 ? mix(c, [255, 255, 255], 0.25) : c; }
      const c = A[(a + b) % 2]; return u === 0 || v === 0 ? mix(c, DARK, 0.18) : u === 1 || v === 1 ? mix(c, [255, 255, 255], 0.3) : u + v === 9 || u + v === 10 ? mix(c, [255, 255, 255], 0.16) : c;
    }
    if (k === ',') {
      const e = Math.min(g(a - 1, b) === ',' ? 99 : u, g(a + 1, b) === ',' ? 99 : T - 1 - u, g(a, b - 1) === ',' ? 99 : v, g(a, b + 1) === ',' ? 99 : T - 1 - v);
      if (K.kind === 'wiese') return hash2(x, y, 3) > 0.9 ? R[1] : e < 2 && hash2(x, y) > 0.5 ? base(x, y) : hash2(x >> 1, y >> 1, 6) > 0.5 ? R[0] : R[2];
      if (e < 1) return (x + y) % 2 ? R[1] : mix(base(x, y), DARK, 0.25);
      if (e === 3 || e === 4) return R[1];
      const q = Math.abs(u - 7.5) + Math.abs(v - 7.5); return q < 2.2 ? R[1] : q > 4 && q < 5.4 ? R[2] : (x + y * 2) % 4 === 0 ? mix(R[0], R[2], 0.35) : R[0];
    }
    if (k === '!') {
      const s = u + Math.floor(v / 5.4) * 3, q = v % 5.4;
      if (q < 0.9 || u === 0 || u === T - 1) return mix(CREAK, DARK, 0.72);
      if (((u > 1 && u < 4) || (u > 11 && u < 14)) && q > 2 && q < 3.6) return mix(CREAK, DARK, 0.6);
      return s % 11 === 0 ? mix(CREAK, DARK, 0.3) : v < 6 && v > 1 ? CREAK : mix(CREAK, F[0], 0.35);
    }
    if (k === '~') {
      const e = Math.min(g(a - 1, b) === '~' ? 99 : u, g(a + 1, b) === '~' ? 99 : T - 1 - u, g(a, b - 1) === '~' ? 99 : v, g(a, b + 1) === '~' ? 99 : T - 1 - v) + (hash2(x >> 2, y >> 2, 12) - 0.5) * 3;
      const corner = [[-1, -1, u, v], [1, -1, 15 - u, v], [-1, 1, u, 15 - v], [1, 1, 15 - u, 15 - v]].some(([p, q, r, s]) => g(a + p, b) !== '~' && g(a, b + q) !== '~' && r + s < 9);
      if (corner || e < 1) return base(x, y);
      return e < 2.4 ? mix(WATER, DARK, 0.35) : (y + (hash2(x >> 3, y >> 2, 4) > 0.5 ? 1 : 0)) % 7 === 0 && hash2(x >> 2, y >> 1, 5) > 0.62 ? SHINE : WATER;
    }
    return base(x, y);
  };

  for (let py = 0; py < H; py++) for (let x = 0; x < W; x++) {
    const y = py - LIFT, a = Math.floor(x / T), b = Math.floor(y / T), u = x - a * T, v = y - b * T, inner = b >= 0 && wall(a, b);
    const under = b < 0 ? 0 : b;
    // The wall face hangs above every open floor. At the back of the flat it is taller.
    const face = (r: number) => r >= 0 && wall(a, r) && !wall(a, r + 1) && r + 1 < L.h, tall = face(under) && (under === 0 || (wall(a, under - 1) && b === under)) ? (under === 0 ? 22 : 12) : 11;
    if (b < 0 || inner) {
      const bottom = (under + 1) * T - 1 - y;
      if (face(under) && bottom < tall) {
        let c: C3;
        if (K.kind === 'wiese' || look === 6) { const r = Math.floor((y + 64) / 4), s = (x + (r % 2) * 5) % 10; c = (y + 64) % 4 === 0 || s === 0 ? mix(P[1], DARK, 0.35) : hash2(Math.floor((x + (r % 2) * 5) / 10), r) > 0.6 ? mix(P[0], [255, 220, 190], 0.18) : P[0]; }
        else { c = Math.floor(x / 8) % 2 ? P[0] : P[1]; if (look === 3 && (x % 16 === 4) && (y + 64) % 8 === 3) c = [255, 255, 255]; if (look === 0 && x % 16 === 3 && Math.abs(((y + 64) % 8) - 4) < 1) c = mix(c, [255, 120, 120], 0.6); if (look === 2 && bottom < 9) c = mix(B, DARK, x % 6 === 0 ? 0.25 : 0); if (look === 5 && hash2(x >> 2, y >> 2, 6) > 0.86) c = mix(c, DARK, 0.2); }
        if (bottom < 3) c = bottom === 2 ? mix(B, [255, 240, 220], 0.35) : bottom === 0 ? mix(B, DARK, 0.45) : B;
        if (bottom === tall - 1) c = mix(c, DARK, 0.35);
        put(x, py, c);
      } else {
        const lip = face(under) && bottom === tall, side = (!wall(a - 1, under) && u === 0) || (!wall(a + 1, under) && u === T - 1) || (b >= 0 && b > 0 && !wall(a, b - 1) && v === 0);
        put(x, py, lip || side ? EDGE : (x + y * 3 + 90) % 17 === 0 ? mix(TOP, DARK, 0.25) : TOP);
      }
      continue;
    }
    const k = L.ground[b * L.w + a]; let c = floor(x, y, a, b, k);
    // Soft shade below walls and to their right.
    if (wall(a, b - 1) && v < 5) c = mix(c, DARK, 0.42 - v * 0.08);
    if (wall(a - 1, b) && u < 3) c = mix(c, DARK, 0.26 - u * 0.08);
    put(x, py, c);
  }

  /* windows with the night outside, and their light on the floor */
  if (look !== 4 && look !== 6) for (let a = 2; a < L.w - 2; a++) if (wall(a, 0) && wall(a + 1, 0) && '.:,'.includes(at(a, 1)) && '.:,'.includes(at(a + 1, 1)) && at(a - 1, 1) !== '@' && at(a, 1) !== '@' && at(a + 1, 1) !== '@' && at(a + 2, 1) !== '@' && hash2(a, L.h, 77) > 0.42) {
    const x0 = a * T + 7, y0 = LIFT - 6;
    for (let v = 0; v < 14; v++) for (let u = 0; u < 18; u++) { const f = u === 0 || v === 0 || u === 17 || v === 13 || u === 8 || u === 9 || v === 6; put(x0 + u, y0 + v, f ? [255, 246, 226] : hash2(u + a * 9, v, 5) > 0.95 ? [255, 255, 230] : (u - 13) ** 2 + (v - 3) ** 2 < 5 ? [255, 240, 180] : mix([44, 56, 120], [96, 104, 180], v / 14)); }
    for (let v = 0; v < 40; v++) for (let u = 0; u < 18; u++) { const x = x0 + u + Math.floor(v * 0.35), y = LIFT + T + 2 + v, A1 = Math.floor(x / T), B1 = Math.floor((y - LIFT) / T); if (u === 8 || u === 9 || v === 19 || v === 20 || x >= W || y >= H || wall(A1, B1)) continue; const i = (y * W + x) * 4; for (let q = 0; q < 3; q++) d[i + q] = Math.min(255, d[i + q] * (1.16 - v * 0.002) + [8, 12, 26][q]); }
    a += 3;
  }
  /* pictures on the walls inside */
  if (look !== 4) for (let b = 1; b < L.h - 1; b++) for (let a = 1; a < L.w - 1; a++) if (wall(a, b) && at(a, b) === '#' && !wall(a, b + 1) && at(a, b + 1) !== '@' && hash2(a * 3, b * 5, 31) > 0.8) {
    const x0 = a * T + 4, y0 = b * T + LIFT + 6, hue = c3(['#ff8fa8', '#7fd0c0', '#ffd07a', '#8fb0ff'][Math.floor(hash2(a, b, 8) * 4)]);
    for (let v = 0; v < 6; v++) for (let u = 0; u < 8; u++) put(x0 + u, y0 + v, u === 0 || v === 0 || u === 7 || v === 5 ? [120, 74, 60] : (u - 3.5) ** 2 + (v - 3) ** 2 < 3 ? [255, 250, 230] : hue);
  }
  /* mouse holes */
  const hole = (i: number, home: boolean) => {
    const a = i % L.w, b = Math.floor(i / L.w), up = wall(a, b - 1), x0 = a * T + 8, y0 = b * T + LIFT;
    if (up) for (let v = 0; v < 11; v++) for (let u = -5; u <= 5; u++) { const r = v < 5 ? Math.sqrt(Math.max(0, 25 - (5 - v) ** 2)) : 5; if (Math.abs(u) > r) continue; const rim = Math.abs(u) > r - 1.2 || v === 0; put(x0 + u, y0 - 11 + v, rim ? (home ? [255, 207, 110] : [140, 92, 70]) : home ? mix([255, 190, 90], [90, 44, 50], Math.min(1, (Math.abs(u) + (10 - v)) / 9)) : [38, 22, 46]); }
    if (!up || !home) for (let v = -6; v <= 6; v++) for (let u = -7; u <= 7; u++) { const q = (u / 7) ** 2 + (v / 5.4) ** 2; if (q > 1) continue; put(x0 + u, y0 + 8 + v, q > 0.66 ? (v < 0 ? [96, 60, 66] : [226, 176, 120]) : [34, 20, 42]); }
  };
  L.tiles.forEach((c, i) => { if (c === 'O' || c === 'Q') hole(i, false); });
  hole(Math.floor(L.home.y / T) * L.w + Math.floor(L.home.x / T), true);
  // A little doormat in front of the way home.
  for (let v = 0; v < 9; v++) for (let u = 0; u < 14; u++) put(L.home.x - 7 + u, L.home.y - 3 + v + LIFT, u === 0 || u === 13 ? [255, 236, 190] : v === 0 || v === 8 ? [150, 60, 74] : (u + v) % 4 === 0 ? [236, 120, 112] : [204, 84, 92]);
  return img;
}

/* ------------------------------------------------------------ who stands where */
export interface Piece { sheet: string; x: number; y: number; w: number; d: number; hide: boolean; tiles: number[] }
const SIZES: Record<string, [number, number][]> = { U: [[3, 3], [4, 2], [3, 2], [2, 2], [2, 1], [1, 1]], T: [[2, 1], [1, 1]], L: [[2, 1], [1, 1]] };
export function furnish(L: Level, look: number): Piece[] {
  const out: Piece[] = [], used = new Set<number>(), f = Math.min(5, look);
  for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) {
    const i = y * L.w + x, c = L.tiles[i];
    if (used.has(i) || !SIZES[c]) continue;
    for (const [w, d] of SIZES[c]) {
      const tiles: number[] = [];
      for (let b = 0; b < d; b++) for (let a = 0; a < w; a++) if (x + a < L.w && L.tiles[(y + b) * L.w + x + a] === c && !used.has((y + b) * L.w + x + a)) tiles.push((y + b) * L.w + x + a);
      if (tiles.length < w * d) continue;
      tiles.forEach((t) => used.add(t));
      const v = 'ab'[Math.floor(hash2(x * 7, y * 3, 19) * 2)], kind = c === 'U' ? `u${f}` : c === 'L' ? `l${f}` : `t${f}${v}`;
      out.push({ sheet: look === 6 ? `${c === 'L' ? (w > 1 ? 'theke' : 'tisch') : w > 1 ? 'regal' : 'ofen'}-${w}-${d}` : `${kind}-${w}-${d}`, x: x * T + (w * T) / 2, y: (y + d) * T - 1, w, d, hide: c === 'U', tiles });
      break;
    }
  }
  return out;
}
