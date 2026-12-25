import { clamp, rgb } from '@kit';
import type { WorldId } from '../sim/data';

type Px = [number, number, number];
const px = (hex: string): Px => rgb(hex).map((v) => Math.round(v * 255)) as Px;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Smooth noise that repeats after `per` cells. */
function noise(seed: number, per: [number, number]) {
  const [nx, ny] = per, v = Float32Array.from({ length: nx * ny }, (_, i) => { const s = Math.sin((i + 1) * 127.1 + seed * 311.7) * 43758.5453; return s - Math.floor(s); });
  return (x: number, y: number) => {
    const X = x * nx, Y = y * ny, i = Math.floor(X), j = Math.floor(Y), u = X - i, w = Y - j, a = u * u * (3 - 2 * u), b = w * w * (3 - 2 * w);
    const at = (p: number, q: number) => v[(((q % ny) + ny) % ny) * nx + (((p % nx) + nx) % nx)];
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  };
}
const cloud = (seed: number) => { const f = [noise(seed, [2, 4]), noise(seed + 1, [5, 10]), noise(seed + 2, [11, 22]), noise(seed + 3, [24, 48])]; return (x: number, y: number) => f[0](x, y) * 0.46 + f[1](x, y) * 0.29 + f[2](x, y) * 0.16 + f[3](x, y) * 0.09; };

/** Five tones from dark to light, dark enough that every bullet stands out. */
export const SKY: Record<WorldId, { sky: string[]; dust: string; star: string }> = {
  staub: { sky: ['#17163a', '#1f1c4a', '#2b255c', '#3a2f6e', '#4b3b80'], dust: '#8a7fa6', star: '#ffe9b8' },
  milch: { sky: ['#161f4e', '#1d2a60', '#283874', '#374a88', '#4a5f9c'], dust: '#cfc4c0', star: '#ffffff' },
  rost: { sky: ['#21142e', '#2f1a38', '#422340', '#573045', '#6b3f49'], dust: '#a9785a', star: '#ffd9a0' },
  tinte: { sky: ['#0a2038', '#0e2c4a', '#143c5e', '#1c4f72', '#286685'], dust: '#3b2f86', star: '#b8fff0' },
  kalk: { sky: ['#122446', '#19325c', '#234472', '#325a88', '#46739f'], dust: '#c8dcec', star: '#ffffff' },
  loch: { sky: ['#0b0819', '#130d29', '#1e143d', '#2d1c55', '#40276d'], dust: '#5a2f6a', star: '#ffc6f0' },
};
export const TILE_W = 256, TILE_H = 512;

export function paintSky(id: WorldId, seed: number) {
  const img = new ImageData(TILE_W, TILE_H), d = img.data, f = cloud(seed), g = cloud(seed + 9), tone = SKY[id].sky.map(px);
  for (let y = 0, i = 0; y < TILE_H; y++) for (let x = 0; x < TILE_W; x++, i += 4) {
    const u = x / TILE_W, v = y / TILE_H, n = f(u + (g(u, v) - 0.5) * 0.2, v), k = clamp((n - 0.28) * 2.1) * 4 + (BAYER[(x & 3) + (y & 3) * 4] / 16 - 0.5) * 0.7, c = tone[clamp(Math.round(k), 0, 4)];
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
  }
  return img;
}
/** Smears of dirt that hang in front of the sky until it is clean. */
export function paintDust(id: WorldId, seed: number) {
  const img = new ImageData(TILE_W, TILE_H), d = img.data, f = cloud(seed + 40), g = cloud(seed + 60), c = px(SKY[id].dust);
  for (let y = 0, i = 0; y < TILE_H; y++) for (let x = 0; x < TILE_W; x++, i += 4) {
    const u = x / TILE_W, v = y / TILE_H, n = f(u + (g(u, v) - 0.5) * 0.35, v), k = clamp((n - 0.5) * 5) * 3 + (BAYER[(x & 3) + (y & 3) * 4] / 16 - 0.5), a = clamp(Math.round(k), 0, 3);
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = a * 32;
  }
  return img;
}

/* ---------------------------------------------------------------- bullets and shots */

/** Pink, orange, lime, red, magenta, violet. The player's own shots are pale blue and see-through. */
export const BULLET = ['#ff3f86', '#ff8f2e', '#9fe83a', '#ff4a3d', '#ff62e6', '#b26bff'];
export const CELL = 20, TURNS = 16;
/** Rows of the sheet: one per bullet colour, then the ship's shots. */
export const ROW = { borste: 6, seife: 7 };
export const COL = { punkt: 0, gross: 1, ring: 2, nadel: 3 };

export function paintBullets() {
  const w = CELL * (3 + TURNS), h = CELL * 8, img = new ImageData(w, h), d = img.data, dark: Px = [30, 14, 48];
  const mix = (a: Px, b: Px, t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t)) as Px;
  /** `f` is the distance to the rim, positive inside. */
  const stamp = (col: number, row: number, f: (x: number, y: number) => number, tones: (inside: number) => [Px, number] | null) => {
    for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) {
      const t = tones(f(x - CELL / 2 + 0.5, y - CELL / 2 + 0.5)); if (!t) continue;
      const i = ((row * CELL + y) * w + col * CELL + x) * 4; d[i] = t[0][0]; d[i + 1] = t[0][1]; d[i + 2] = t[0][2]; d[i + 3] = t[1];
    }
  };
  const needle = (len: number, wide: number, t: number) => { const a = (t / TURNS) * Math.PI, c = Math.cos(a), s = Math.sin(a); return (x: number, y: number) => { const u = x * c + y * s, v = -x * s + y * c, k = Math.max(0, Math.abs(u) - len); return wide * (1 - Math.max(0, (Math.abs(u) / (len + wide)) ** 3) * 0.5) - Math.hypot(k, v); }; };
  const white: Px = [255, 255, 255];
  BULLET.forEach((hex, r) => {
    const c = px(hex), light = mix(c, white, 0.55), ball = (core: number) => (q: number): [Px, number] | null => (q < 0 ? null : q < 1 ? [dark, 255] : q < 2 ? [c, 255] : q < core ? [light, 255] : [white, 255]);
    stamp(COL.punkt, r, (x, y) => 5 - Math.hypot(x, y), ball(2.6));
    stamp(COL.gross, r, (x, y) => 9 - Math.hypot(x, y), (q) => (q < 0 ? null : q < 1.1 ? [dark, 255] : q < 3 ? [c, 255] : q < 4.8 ? [light, 255] : [white, 255]));
    stamp(COL.ring, r, (x, y) => 6 - Math.hypot(x, y), (q) => (q < 0 ? null : q < 1 ? [dark, 255] : q < 2.6 ? [c, 255] : q < 3.4 ? [white, 255] : q < 4.4 ? [c, 200] : [dark, 170]));
    for (let t = 0; t < TURNS; t++) stamp(COL.nadel + t, r, needle(4.5, 3.4, t), ball(2.2));
  });
  const straw: Px = [255, 226, 150], straw2: Px = [214, 140, 74];
  for (let t = 0; t < TURNS; t++) stamp(COL.nadel + t, ROW.borste, needle(5, 1.7, t), (q) => (q < 0 ? null : q < 0.7 ? [straw2, 235] : [straw, 245]));
  const foam: Px = [214, 244, 255], sea: Px = [112, 196, 245];
  stamp(0, ROW.seife, (x, y) => (y < -2 ? 2.9 : 2.9 - (y + 2) * 0.24) - Math.hypot(x, Math.max(0, -3 - y)), (q) => (q < 0.1 ? null : q < 1 ? [sea, 200] : q < 2 ? [foam, 235] : [white, 255]));
  stamp(1, ROW.seife, (x, y) => 6 - Math.hypot(x, y), (q) => (q < 0 ? null : q < 1.2 ? [foam, 235] : q < 2 ? [sea, 150] : [sea, 60]));
  stamp(2, ROW.seife, (x) => 2.4 - Math.abs(x), (q) => (q < 0 ? null : q < 1 ? [sea, 200] : [[240, 252, 255], 245]));
  // Glint on the bubble.
  const glint = ((ROW.seife * CELL + CELL / 2 - 3) * w + CELL + CELL / 2 - 3) * 4; for (const o of [0, 4, w * 4]) { d[glint + o] = d[glint + o + 1] = d[glint + o + 2] = d[glint + o + 3] = 255; }
  return img;
}
/** Spilt milk: a wobbly flat puddle with a bright rim. */
export function paintPuddle() {
  const s = 96, img = new ImageData(s, s), d = img.data, milk: Px = [214, 224, 250], rim: Px = [255, 255, 255];
  for (let y = 0, i = 0; y < s; y++) for (let x = 0; x < s; x++, i += 4) {
    const u = x - s / 2 + 0.5, v = y - s / 2 + 0.5, a = Math.atan2(v, u), q = 42 + Math.sin(a * 7 + 1) * 1.2 + Math.sin(a * 3) * 1.4 - Math.hypot(u, v);
    if (q < 0) continue;
    const wave = Math.abs(Math.sin(v * 0.42 + Math.sin(u * 0.16) * 0.9)) > 0.975 && Math.sin(u * 0.21 + v * 0.5) > 0.35 && q > 9, shine = q < 2 || (q > 5 && q < 7 && a > -2.6 && a < -1.4), c = shine ? rim : milk;
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = shine ? 190 : wave ? 110 : 66 + (BAYER[(x & 3) + (y & 3) * 4] > 9 ? 16 : 0);
  }
  return img;
}
export const turnOf = (a: number) => ((Math.round((a / Math.PI) * TURNS) % TURNS) + TURNS) % TURNS;
