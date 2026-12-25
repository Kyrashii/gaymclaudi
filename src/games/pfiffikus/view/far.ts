import { hash2 } from '@kit/math';
import type { WorldId } from '../sim/level';
import { hex } from './look';

/** The land far behind a level, painted once per world. Every strip repeats after WIDE pixels. */
export const WIDE = 512, HIGH = 210;
/** Rows above the line on which the scenery stands. */
const HEAD = 56;
type Col = readonly [number, number, number];
type Shape = (x: number) => number;
type Put = (x: number, y: number, c: Col) => void;
interface Ridge { at: number; shape: Shape; /** Rim, light, base, shade. */ tones: string[]; skin?: (x: number, d: number, tone: Col, y: number) => Col; extra?: (put: Put, top: Shape) => void }
export interface Strip { image: ImageData; /** Height of the first ridge at x, above the line. */ rise: Shape; floor: Col; head: number }

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], TAU = Math.PI * 2;
const wrap = (v: number, n: number) => ((v % n) + n) % n;
const wave = (x: number, k: number, p = 0) => Math.sin((x / WIDE) * TAU * k + p);
const scale = (c: Col, k: number): Col => [Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k)];

/* ------------------------------------------------------------ outlines */
const hills = (a: number, k: number, p: number): Shape => (x) => a * (0.62 * wave(x, k, p) + 0.38 * wave(x, k * 2 + 1, p * 1.7));
/** Round heads, for treetops and clouds. `wide` divides WIDE. */
const heads = (wide: number, tall: number, seed: number): Shape => (x) => { let best = 0; for (const [w, o] of [[wide, 0], [wide / 2, wide / 3]]) { const i = Math.floor(wrap(x + o, WIDE) / w), q = (wrap(x + o, w) / w) * 2 - 1; best = Math.max(best, Math.sqrt(1 - q * q) * tall * (w / wide) ** 0.5 * (0.5 + 0.5 * hash2(i, seed, 51))); } return best; };
/** Broken rock: straight slopes between random points. */
const crags = (cell: number, tall: number, seed: number): Shape => (x) => { const n = WIDE / cell, q = wrap(x, WIDE) / cell, i = Math.floor(q), f = q - i, h = (j: number) => hash2(j % n, seed, 52); return tall * (h(i) + (h(i + 1) - h(i)) * f) + (hash2(Math.floor(wrap(x, WIDE) / 5), seed, 53) - 0.5) * 3; };
const plus = (...s: Shape[]): Shape => (x) => s.reduce((n, f) => n + f(x), 0);

/* ------------------------------------------------------------ small things on the land */
const dot = (put: Put, x: number, y: number, rx: number, ry: number, c: Col, lit: Col, dark: Col) => { for (let b = -ry; b <= ry; b++) for (let a = -rx; a <= rx; a++) if ((a / (rx + 0.4)) ** 2 + (b / (ry + 0.4)) ** 2 <= 1) put(x + a, y + b, a / rx + b / ry < -0.55 ? lit : a / rx + b / ry > 0.7 ? dark : c); };
const box = (put: Put, x: number, y: number, w: number, h: number, c: Col) => { for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) put(x + a, y + b, c); };
/** Scatters over the width; the callback gets the x, a random number and the index. */
const strew = (n: number, seed: number, f: (x: number, q: number, i: number) => void) => { for (let i = 0; i < n; i++) f(Math.floor(((i + hash2(i, seed, 61) * 0.8) / n) * WIDE), hash2(i, seed, 62), i); };
const tree = (put: Put, x: number, y: number, r: number, c: string[]) => { const [lit, mid, dark, stem] = c.map(hex); box(put, x - 1, y - r, 2, r + 2, stem); dot(put, x, y - r - 2, r, r, mid, lit, dark); };
const pine = (put: Put, x: number, y: number, h: number, c: string[]) => { const [snow, mid, dark] = c.map(hex); for (let b = 0; b < h; b++) { const w = Math.floor(((b % 5) + 1) * 0.6 + (b / h) * h * 0.3); for (let a = -w; a <= w; a++) put(x + a, y - h + b, b % 5 < 2 && a < 1 ? snow : a > 0 ? dark : mid); } };
const hut = (put: Put, x: number, y: number, w: number, roof: Col, wall: Col, light: Col, snow?: Col) => {
  const h = Math.round(w * 0.6), top = Math.round(w * 0.55);
  box(put, x - (w >> 1), y - h, w, h + 3, wall); box(put, x + (w >> 1) - 2, y - h, 2, h + 3, scale(wall, 0.82));
  for (let b = 0; b < top; b++) { const q = Math.round(((b + 1) / top) * (w / 2 + 2)); for (let a = -q; a <= q; a++) put(x + a, y - h - top + b, snow && b < top - 1 ? (a > q - 2 ? scale(snow, 0.88) : snow) : a > 0 ? scale(roof, 0.86) : roof); }
  box(put, x + (w >> 2), y - h - top, 2, 4, scale(roof, 0.7)); box(put, x - 2, y - h + 2, 3, 3, light); if (w > 11) box(put, x + 2, y - h + 2, 2, 3, light);
};
/** Fields with furrows, split by hedges. */
const fields = (cols: string[], hedge: string): Ridge['skin'] => { const c = cols.map(hex), g = hex(hedge); return (x, d, tone) => {
  const slant = x + d * 0.7 + wave(x, 3) * 9, i = Math.floor(wrap(slant, WIDE) / 64), q = wrap(slant, 64), row = Math.floor(d / 34), kind = hash2(i, row, 71);
  if (d < 3) return tone;
  if ((q < 2 && d % 5 < 4) || (row > 0 && d % 34 < 2 && x % 6 < 5)) return g;
  if (kind < 0.42) return tone;
  const f = c[Math.floor(kind * 97) % c.length], furrow = wrap(slant * (kind > 0.7 ? 1 : 0.4) + d * (kind > 0.7 ? 0.2 : 1.1), 6) < 2;
  return scale(f, furrow ? 0.93 : 1);
}; };

const G = ['#a5dd7c', '#6fbd68', '#4a9a5c', '#8d6a4a'];
const FAR: Record<WorldId, [Ridge[], Ridge[]]> = {
  wiese: [[
    { at: 0, shape: hills(13, 2, 0.4), tones: ['#eef0bc', '#d8e3a4', '#cbdb99', '#bdd18e'], skin: fields(['#f1dd9a', '#dfe6a6', '#e9cf8c'], '#a9c484'), extra: (put, top) => strew(17, 1, (x, q) => tree(put, x, top(x) + 1, 2 + Math.floor(q * 3), ['#c6e09a', '#a3c983', '#8bb478', '#a98f6c'])) },
    { at: 34, shape: hills(9, 3, 2), tones: ['#dcec9f', '#c2dc8b', '#b3d180', '#a4c577'], skin: fields(['#e6d588', '#cfe08e'], '#8fbb70'), extra: (put, top) => { strew(12, 2, (x, q) => tree(put, x, top(x) + 1, 3 + Math.floor(q * 3), ['#b6da83', '#8fc071', '#76a866', '#957754'])); strew(4, 3, (x) => hut(put, x + 20, top(x + 20) + 1, 13, hex('#d98a78'), hex('#fbeed2'), hex('#a7c8d8'))); } },
  ], [
    { at: 0, shape: hills(10, 2, 3.4), tones: ['#d2f0a0', '#b0db82', '#a0cf77', '#90c26d'], skin: fields(['#e9d983', '#bfe08a', '#f0c98a'], '#6fae5f'), extra: (put, top) => { strew(9, 4, (x, q) => tree(put, x, top(x) + 1, 5 + Math.floor(q * 4), G)); strew(26, 5, (x, q) => dot(put, x, Math.round(top(x) + 9 + q * 26), 1, 1, hex(q > 0.5 ? '#ffffff' : '#ffb3c0'), hex('#ffffff'), hex('#ffe27a'))); } },
    { at: 40, shape: hills(7, 3, 1), tones: ['#bfe88e', '#96cf72', '#85c268', '#74b45f'], extra: (put, top) => { strew(20, 6, (x, q) => dot(put, x, Math.round(top(x)), 4 + Math.floor(q * 5), 3, hex('#5fa85c'), hex('#8ad075'), hex('#478a52'))); strew(40, 7, (x, q) => dot(put, x, Math.round(top(x) + 10 + q * 46), 1, 1, hex(['#ffffff', '#ff9db0', '#ffe27a'][Math.floor(q * 30) % 3]), hex('#ffffff'), hex('#ffd35c'))); } },
  ]],
  honig: [[
    { at: 4, shape: heads(64, 34, 1), tones: ['#7fc09a', '#569b88', '#498c80', '#3f7e77'], extra: (put, top) => strew(16, 11, (x, q) => { for (let y = top(x) + 16; y < 90; y++) box(put, x, Math.round(y), 3 + Math.floor(q * 3), 1, hex('#3a736f')); }) },
    { at: 40, shape: heads(64, 26, 5), tones: ['#64ab8d', '#41857a', '#387871', '#306b68'], extra: (put, top) => strew(22, 12, (x, q) => dot(put, x, Math.round(top(x) + 12 + q * 40), 1, 2, hex('#f7c95c'), hex('#fff0a8'), hex('#d99a3c'))) },
  ], [
    { at: 6, shape: heads(64, 26, 9), tones: ['#5db28c', '#33786f', '#2b6a67', '#245c5e'], extra: (put, top) => strew(12, 13, (x, q) => { const y = Math.round(top(x) + 6); box(put, x, y, 1, 8 + Math.floor(q * 12), hex('#1f5257')); dot(put, x, y + 12 + Math.floor(q * 12), 4, 5, hex('#e5a342'), hex('#ffd576'), hex('#a8602f')); }) },
    { at: 48, shape: heads(32, 15, 3), tones: ['#479a80', '#255f60', '#1f5357', '#1a484f'], extra: (put, top) => strew(18, 14, (x, q) => { const y = Math.round(top(x) + 8 + q * 22); box(put, x, y, 2, 5, hex('#cfeee0')); dot(put, x, y - 1, 4, 2, hex('#79e0c4'), hex('#d8fff0'), hex('#4bb8a8')); }) },
  ]],
  eis: [[
    { at: 0, shape: plus(crags(64, 26, 1), hills(6, 2, 1)), tones: ['#ffffff', '#d6d3f4', '#b6b7e6', '#a2a6dc'], skin: (x, d, tone) => (d < 16 && wrap(x * 0.8 + d * 1.6, 15) < 6 ? hex('#eeeafd') : d >= 16 && d < 60 && wrap(x - d * 0.9, 37) < 7 ? hex('#a6a8de') : tone), extra: (put, top) => strew(30, 21, (x, q) => pine(put, x, Math.round(top(x) + 12 + q * 10), 7 + Math.floor(q * 5), ['#e8e8fb', '#9a9fd8', '#878ccb'])) },
    { at: 38, shape: hills(8, 2, 2.2), tones: ['#ffffff', '#cdd6f6', '#bac7f0', '#a9b8e8'], extra: (put, top) => strew(24, 22, (x, q) => pine(put, x, Math.round(top(x) + 3 + q * 6), 9 + Math.floor(q * 7), ['#f1f4ff', '#8f9fd8', '#7c8bca'])) },
  ], [
    { at: 0, shape: hills(9, 2, 4.4), tones: ['#ffffff', '#dfe9fd', '#cddcf9', '#bbcdf2'], extra: (put, top) => { strew(9, 23, (x, q) => pine(put, x, Math.round(top(x) + 2), 15 + Math.floor(q * 8), ['#ffffff', '#7d93d2', '#6a7fc2'])); strew(6, 24, (x, q) => { const u = x + 34; hut(put, u, Math.round(top(u) + 3), 13 + Math.floor(q * 5), hex('#a8643a'), hex('#d1884f'), hex('#ffe27a'), hex('#ffffff')); }); } },
    { at: 44, shape: hills(6, 3, 0.7), tones: ['#ffffff', '#eaf2ff', '#d9e6fd', '#c8d8f7'], extra: (put, top) => strew(34, 25, (x, q) => { const y = Math.round(top(x) + 8 + q * 40); put(x, y, hex('#ffffff')); if (q > 0.6) { put(x - 1, y, hex('#ffffff')); put(x + 1, y, hex('#ffffff')); put(x, y - 1, hex('#ffffff')); put(x, y + 1, hex('#ffffff')); } }) },
  ]],
  kakao: [[
    { at: 0, shape: plus(crags(32, 24, 2), hills(7, 2, 2)), tones: ['#c25a55', '#823a50', '#6d3049', '#5d2943'], skin: (x, d, tone) => (wrap(x + d * 0.6, 29) < 4 && d > 4 ? scale(tone, 0.86) : tone), extra: (put, top) => strew(7, 31, (x, q) => { let u = x; for (let y = top(x) + 1; y < top(x) + 50 + q * 40; y++) { if (hash2(x, Math.floor(y), 33) < 0.3) u += hash2(x, Math.floor(y), 34) < 0.5 ? -1 : 1; put(u - 1, y, hex('#d9562f')); put(u, y, hex('#ffd07a')); put(u + 1, y, hex('#f28a3c')); } }) },
    { at: 38, shape: crags(64, 14, 7), tones: ['#a04a50', '#642c48', '#562641', '#4a213b'], extra: (put, top) => strew(10, 32, (x, q) => { const h = 20 + Math.floor(q * 24), y = Math.round(top(x)) + 6; box(put, x, y - h, 12, h + 8, hex('#4a203c')); box(put, x, y - h, 2, h + 8, hex('#7a3650')); box(put, x - 1, y - h, 14, 3, hex('#8a3f55')); for (let a = 0; a < 6; a++) if (hash2(x, a, 35) > 0.35) box(put, x + 3 + (a % 2) * 4, y - h + 7 + (a >> 1) * 7, 2, 3, hex('#ffb84d')); }) },
  ], [
    { at: 0, shape: crags(64, 16, 4), tones: ['#b8544c', '#632c52', '#532649', '#46203f'], extra: (put, top) => { strew(8, 36, (x, q) => { const y = Math.round(top(x)) + 4, h = 12 + Math.floor(q * 10); for (let b = 0; b < h; b++) box(put, x - Math.floor(b / 2.4), y - h + b, 1 + Math.floor(b / 1.2), 1, hex(b < 3 ? '#ffb84d' : '#6b2c47')); }); strew(30, 37, (x, q) => put(x, Math.round(top(x) + 8 + q * 30), hex('#f28a3c'))); } },
    { at: 46, shape: crags(32, 8, 8), tones: ['#d9693f', '#4c2344', '#411d3b', '#371834'], extra: (put, top) => strew(16, 38, (x, q) => { const w = 7 + Math.floor(q * 16), y = Math.round(top(x) + 10 + q * 26); box(put, x, y, w, 2, hex('#f28a3c')); box(put, x + 2, y, w - 4, 1, hex('#ffe09a')); }) },
  ]],
  sahne: [[
    { at: 0, shape: heads(64, 22, 2), tones: ['#ffffff', '#fbe3ee', '#f4d2e7', '#eac2e0'] },
    { at: 34, shape: heads(64, 19, 6), tones: ['#ffffff', '#fde9f1', '#f8d9ea', '#f0cbe4'], extra: (put, top) => strew(16, 41, (x, q) => dot(put, x, Math.round(top(x) + 1), 2, 2, hex('#f07a98'), hex('#ffc2cf'), hex('#cf5a80'))) },
  ], [
    { at: 0, shape: heads(64, 20, 8), tones: ['#ffffff', '#fff1f5', '#fde4ee', '#f7d5e6'] },
    { at: 38, shape: heads(32, 13, 4), tones: ['#ffffff', '#fff6f8', '#ffedf3', '#fbdfea'], extra: (put, top) => strew(46, 42, (x, q) => { const y = Math.round(top(x) + 8 + q * 40), c = hex(['#ff9db8', '#ffd35c', '#8fd3e8', '#b98cf0', '#8fdcae'][Math.floor(q * 50) % 5]); for (let a = 0; a < 3; a++) put(x + a, y + (q > 0.5 ? a : 0), c); }) },
  ]],
};

export function paintFar(world: WorldId, row: 0 | 1): Strip {
  const ridges = FAR[world][row], image = new ImageData(WIDE, HIGH), px = image.data;
  const put: Put = (x, y, c) => { y = Math.round(y); if (y < 0 || y >= HIGH) return; const o = (y * WIDE + wrap(Math.round(x), WIDE)) * 4; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; px[o + 3] = 255; };
  let floor: Col = [0, 0, 0];
  for (const r of ridges) {
    const tones = r.tones.map(hex), top: Shape = (x) => Math.round(HEAD + r.at - r.shape(x));
    floor = tones[3];
    for (let x = 0; x < WIDE; x++) {
      const y0 = top(x), slope = top(x + 3) - top(x - 3);
      for (let y = Math.max(0, y0); y < HIGH; y++) {
        const d = y - y0, grain = (BAYER[(x & 3) + (y & 3) * 4] / 16 - 0.5) * 0.9;
        // Lit from the left: slopes that rise to the right stay bright for longer.
        const k = Math.max(1, Math.min(3, Math.round(1 + d / 34 + slope * 0.09 + grain * 0.7)));
        const tone = d < 1 ? tones[0] : d < 3 && slope <= 1 ? tones[1] : tones[k];
        put(x, y, d < 2 ? tone : r.skin?.(x, d, tone, y) ?? tone);
      }
    }
    r.extra?.(put, top);
  }
  return { image, rise: (x) => ridges[0].shape(x) - ridges[0].at, floor, head: HEAD };
}

/** The far wall of a cave: the shape of a hall with pillars, see-through where the hall is open. */
export function paintCave(world: WorldId): ImageData {
  const image = new ImageData(WIDE, 256), px = image.data;
  const [rim, base, dark, spark] = ({ wiese: ['#8a5c44', '#5d3b38', '#4c3034', '#ffcf87'], honig: ['#b07a3c', '#6a4634', '#543832', '#ffd35c'], eis: ['#7fa6ec', '#4562ac', '#38529a', '#d8f6ff'], kakao: ['#a04a42', '#572a3c', '#452236', '#ffb84d'], sahne: ['#f3b6dd', '#a873b4', '#8f60a4', '#fff0f8'] } as Record<WorldId, string[]>)[world].map(hex);
  const cone = (x: number, cell: number, tall: number, seed: number) => { const i = Math.floor(wrap(x, WIDE) / cell), q = Math.abs((wrap(x, cell) / cell) * 2 - 1); return (1 - q) ** 1.6 * tall * hash2(i, seed, 81); };
  for (let x = 0; x < WIDE; x++) {
    const up = Math.round(36 + 9 * wave(x, 3) + cone(x, 32, 70, 1) + cone(x + 11, 16, 26, 2)), low = Math.round(214 - 8 * wave(x, 2, 1) - cone(x + 7, 64, 80, 3) - cone(x, 32, 30, 4));
    for (let y = 0; y < 256; y++) {
      if (y > up && y < low) continue;
      const edge = y === up || y === low, o = (y * WIDE + x) * 4, n = hash2(x >> 2, y >> 2, 82), c = edge ? rim : n > 0.88 ? dark : base;
      px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; px[o + 3] = 255;
      if (hash2(x, y, 83) > 0.9985) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const p = (Math.min(255, y + b) * WIDE + wrap(x + a, WIDE)) * 4; px[p] = spark[0]; px[p + 1] = spark[1]; px[p + 2] = spark[2]; px[p + 3] = 255; }
    }
  }
  return image;
}
