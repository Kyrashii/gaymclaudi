/** Pictures painted at runtime: waves, islands and the ground under water. */
import { hash2, lerp } from '@kit';
import { REGION_IDS, type Island } from '../sim/data';
import { SQUASH, coast } from '../sim/sea';
import { BAYER, LOOK, bytes } from './palette';

const smooth = (t: number) => t * t * (3 - 2 * t);
export function noise(x: number, y: number, seed: number, wrap = 0) {
  const x0 = Math.floor(x), y0 = Math.floor(y), u = smooth(x - x0), v = smooth(y - y0), m = (n: number) => (wrap ? ((n % wrap) + wrap) % wrap : n), h = (i: number, j: number) => hash2(m(x0 + i), m(y0 + j), seed);
  return lerp(lerp(h(0, 0), h(1, 0), u), lerp(h(0, 1), h(1, 1), u), v);
}

export const WAVE = 128, WAVE_FRAMES = 6;
/** Six frames of the net of light that lies on moving water, plus soft darker patches. All of it tiles. */
export function waves() {
  const img = new ImageData(WAVE * WAVE_FRAMES, WAVE), d = img.data, nx = 4, ny = 6, cw = WAVE / nx, ch = WAVE / ny;
  for (let f = 0; f < WAVE_FRAMES; f++) {
    const t = (f / WAVE_FRAMES) * Math.PI * 2, px: number[] = [], py: number[] = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { px.push((i + 0.5 + 0.34 * Math.sin(t + hash2(i, j, 1) * 6.28)) * cw); py.push((j + 0.5 + 0.34 * Math.cos(t + hash2(i, j, 2) * 6.28)) * ch); }
    for (let y = 0; y < WAVE; y++) for (let x = 0; x < WAVE; x++) {
      let a = 1e9, b = 1e9;
      const ci = Math.floor(x / cw), cj = Math.floor(y / ch);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const i = ci + di, j = cj + dj, k = ((j + ny) % ny) * nx + ((i + nx) % nx), ex = px[k] + Math.floor(i / nx) * WAVE - x, ey = (py[k] + Math.floor(j / ny) * WAVE - y) * 1.5, q = Math.sqrt(ex * ex + ey * ey);
        if (q < a) { b = a; a = q; } else if (q < b) b = q;
      }
      const fade = noise(x / 32, y / 32, 9, 4), o = (y * WAVE * WAVE_FRAMES + f * WAVE + x) * 4;
      if (b - a < 3.4 * (fade - 0.36) * (0.7 + 0.6 * hash2(Math.floor(x / 3), Math.floor(y / 3), 6)) && fade > 0.44) { d[o] = d[o + 1] = d[o + 2] = 255; d[o + 3] = 255; }
    }
  }
  return img;
}
export function patches() {
  const n = 256, img = new ImageData(n, n), d = img.data;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = noise(x / 64, y / 64, 4, 4) * 0.7 + noise(x / 32, y / 32, 5, 8) * 0.3, o = (y * n + x) * 4; d[o] = d[o + 1] = d[o + 2] = 255; d[o + 3] = v + (BAYER[(x & 3) + (y & 3) * 4] - 0.5) * 0.12 > 0.52 ? 255 : 0; }
  return img;
}

const LIFT = 8;
export interface Painted { image: ImageData; ox: number; oy: number }
/**
 * Beach, cliff and meadow of one island. Works through its rows in slices, because the whole
 * picture at once would make the boat stutter; `next()` returns true when it is done.
 */
export function island(i: Island): { out: Painted; next(rows: number): boolean } {
  const c = LOOK[i.region], R = Math.ceil(i.r * 1.24) + 44, W = R * 2, H = Math.ceil(R * 2 * SQUASH) + LIFT, ox = R, oy = Math.ceil(R * SQUASH), image = new ImageData(W, H), px = image.data, dist = new Float32Array(W * (H + LIFT + 1));
  const at = [...c.shoal, ...c.sand, ...c.top, ...c.cliff, c.path].map(bytes), [S0, S1, A0, A1, A2, T0, T1, T2, K0, K1, PATH] = at;
  const put = (o: number, k: readonly [number, number, number], a = 255) => { px[o] = k[0]; px[o + 1] = k[1]; px[o + 2] = k[2]; px[o + 3] = a; };
  let y = 0, filled = 0;
  const fill = (to: number) => { for (; filled < Math.min(to, H + LIFT + 1); filled++) for (let x = 0; x < W; x++) { const dx = x - ox, dy = (filled - oy) / SQUASH; dist[filled * W + x] = Math.hypot(dx, dy) - coast(i, Math.atan2(dy, dx)); } };
  const inland = (x: number, yy: number) => { const d = dist[yy * W + x]; return d < -13 && d < -13 - noise(x / 9, yy / 9, i.seed) * 9; };
  return {
    out: { image, ox, oy },
    next(rows) {
      const end = Math.min(H, y + rows); fill(end + LIFT + 1);
      for (; y < end; y++) for (let x = 0; x < W; x++) {
        const o = (y * W + x) * 4, d = dist[y * W + x], b = BAYER[(x & 3) + (y & 3) * 4];
        if (d > 40) continue;
        if (inland(x, y + LIFT)) {
          const n = noise(x / 13, y / 9, i.seed + 7) + (b - 0.5) * 0.16, rim = !inland(x, y + LIFT + 1), wx = x - ox - Math.sin((y - oy) * 0.07 + i.seed) * 5, way = y > oy - 6 && Math.abs(wx) < 5.5 + noise(x / 4, y / 4, 2) * 2.5;
          put(o, rim ? T2 : way ? PATH : n > 0.64 ? T2 : n < 0.36 ? T1 : hash2(x, y, i.seed) > 0.985 ? T2 : hash2(x, y, i.seed + 1) > 0.985 ? T1 : T0); continue;
        }
        let drop = 0; for (let k = LIFT - 1; k >= 0; k--) if (inland(x, y + k)) { drop = LIFT - k; break; }
        if (drop) { put(o, drop === 1 ? K1 : drop > 6 || hash2(x >> 1, y >> 1, 3) > 0.8 ? K1 : K0); continue; }
        if (d < 0) { const shade = inland(x, Math.max(0, y - 3)); put(o, d > -3 ? A2 : shade || d > -6 + b * 3 ? A1 : hash2(x, y, 5) > 0.975 ? A1 : A0); continue; }
        const e = d + (noise(x / 14, y / 11, i.seed + 3) - 0.5) * 9;
        if (e < 11 + b * 5) put(o, S1); else if (e < 24 + b * 8) put(o, S0); else if (e < 36 && b > (e - 24) / 12) put(o, S0, 150);
      }
      return y >= H;
    },
  };
}

/** Vertical gradient of the water column, dithered, 32 pixels wide. */
export function column(region: (typeof REGION_IDS)[number], height: number) {
  const c = LOOK[region].deep.map(bytes), w = 32, img = new ImageData(w, height), d = img.data, steps = 22;
  for (let y = 0; y < height; y++) for (let x = 0; x < w; x++) {
    const t = Math.min(0.999, Math.max(0, y / height + (BAYER[(x & 3) + (y & 3) * 4] - 0.5) / steps)), q = (Math.floor(t * steps) / steps) * (c.length - 1), i = Math.min(c.length - 2, Math.floor(q)), f = q - i, o = (y * w + x) * 4;
    for (let k = 0; k < 3; k++) d[o + k] = lerp(c[i][k], c[i + 1][k], f); d[o + 3] = 255;
  }
  return img;
}
/** Evening glow at the bottom, plain colour at the top; repeats sideways. */
export const SKY = 200;
export function heaven(region: (typeof REGION_IDS)[number]) {
  const c = LOOK[region].sky.map(bytes), w = 32, img = new ImageData(w, SKY), d = img.data;
  for (let y = 0; y < SKY; y++) for (let x = 0; x < w; x++) { const q = Math.min(1.999, Math.max(0, (Math.floor((y / SKY) * 12 + BAYER[(x & 3) + (y & 3) * 4] - 0.5) / 11) * 2)), i = Math.floor(q), o = (y * w + x) * 4; for (let k = 0; k < 3; k++) d[o + k] = lerp(c[i][k], c[i + 1][k], q - i); d[o + 3] = 255; }
  return img;
}
/** Rock walls left and right, in two depths, as white shapes that are tinted while drawing. */
export function cliffs(height: number, seed: number, mirror = false) {
  const w = 96, img = new ImageData(w * 2, height), d = img.data;
  for (let layer = 0; layer < 2; layer++) for (let y = 0; y < height; y++) {
    const e = 14 + noise(y / 46, layer * 7, seed + layer) * 46 + noise(y / 13, layer * 3, seed + 5) * 13 + (layer ? 0 : 18) - 14 * Math.max(0, 1 - y / 90);
    for (let x = 0; x < Math.min(w, e); x++) { const o = (y * w * 2 + layer * w + (mirror ? w - 1 - x : x)) * 4, edge = e - x < 3, v = edge ? 255 : noise(x / 12, y / 8, seed + 9) > 0.62 ? 214 : 232; d[o] = d[o + 1] = d[o + 2] = v; d[o + 3] = 255; }
  }
  return img;
}
/** The ground: a strip that tiles sideways. */
export const GROUND = 256;
export function ground(region: (typeof REGION_IDS)[number], seed: number) {
  const c = LOOK[region].floor.map(bytes), w = GROUND, h = 90, img = new ImageData(w, h), d = img.data;
  for (let x = 0; x < w; x++) { const top = 6 + noise(x / 32, 1, seed, 8) * 7 + noise(x / 16, 2, seed, 16) * 3; for (let y = Math.floor(top); y < h; y++) { const o = (y * w + x) * 4, b = BAYER[(x & 3) + (y & 3) * 4], k = y - top < 2 ? c[0] : (y - top) / 34 + (b - 0.5) * 0.5 + (noise(x / 16, y / 6, seed + 3, 16) - 0.5) * 0.7 < 0.32 ? c[0] : (y - top) / 60 + b * 0.4 < 0.7 ? c[1] : c[2]; d[o] = k[0]; d[o + 1] = k[1]; d[o + 2] = k[2]; d[o + 3] = 255; } }
  return img;
}
