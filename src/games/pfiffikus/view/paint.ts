import { hash2 } from '@kit/math';
import { Cell, T, type Level } from '../sim/level';
import { LOOKS, hex } from './look';

/** Tiles per picture. */
export const CHUNK = 16;
export const PAD = 2;
const SIZE = 256, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
type Col = [number, number, number];
export interface Picture { color: ImageData; normal: ImageData }

const wrap = (v: number, n: number) => ((v % n) + n) % n;
/** Smooth noise that repeats every 256 px. */
function noise(x: number, y: number, cell: number, seed: number) {
  const n = SIZE / cell, fx = wrap(x, SIZE) / cell, fy = wrap(y, SIZE) / cell, xi = Math.floor(fx), yi = Math.floor(fy), u = fx - xi, v = fy - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  const h = (i: number, j: number) => hash2(i % n, j % n, seed);
  return (h(xi, yi) * (1 - a) + h(xi + 1, yi) * a) * (1 - b) + (h(xi, yi + 1) * (1 - a) + h(xi + 1, yi + 1) * a) * b;
}
const rock = (c: Cell) => c === Cell.Solid || c === Cell.Ice || c === Cell.Honey || c === Cell.Fake || c === Cell.Right || c === Cell.Left;

/**
 * Paints rock from the real shape of the level instead of repeating tiles: rounded corners, icing
 * that drips, and an inside that gets darker with depth. Everything repeats every 256 px, so the
 * endless ground below the level can use one small picture.
 */
export class Painter {
  private inside: Uint8ClampedArray;
  readonly deep: ImageData;
  private icing: Int8Array;

  constructor(private level: Level) {
    const look = LOOKS[level.def.world], w = level.def.world, [b0, b1, b2] = look.body.map(hex) as [Col, Col, Col], mark = hex(look.mark), deep = hex(look.deep);
    this.inside = new Uint8ClampedArray(SIZE * SIZE * 3);
    const put = (x: number, y: number, c: Col) => this.inside.set(c, (wrap(y, SIZE) * SIZE + wrap(x, SIZE)) * 3);
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const n = noise(x, y, 32, 1) * 0.65 + noise(x, y, 8, 2) * 0.35 + (BAYER[(x & 3) + (y & 3) * 4] / 16 - 0.5) * 0.12;
      let c = n < 0.4 ? b0 : n < 0.68 ? b1 : b2;
      if (w === 'wiese') { const s = wrap(y + Math.round(Math.sin((x / SIZE) * Math.PI * 4) * 4 + Math.sin((x / SIZE) * Math.PI * 14) * 1.5), 128); if (s < 5) c = s === 0 || s === 4 ? hex('#f3dcb4') : hex('#fff4dc'); else if (s === 5) c = b0; else if (s > 63 && s < 68) c = s === 64 ? hex('#ff8b9c') : hex('#dd5570'); else if (s === 68) c = b0; }
      else if (w === 'honig') { const hx = 32, hy = 32, k = Math.floor(y / (hy / 2)), px = wrap(x + (k % 2 ? hx / 2 : 0), hx) - hx / 2, py = wrap(y, hy / 2) - hy / 4, d = Math.max(Math.abs(px) * 0.87 + Math.abs(py) * 0.5, Math.abs(py) * 1.7); if (d > 12.2) c = mark; else if (d > 11) c = b0; else if (px < -3 && py < -2 && d > 7 && d < 9.4) c = hex('#ffcf6b'); }
      else if (w === 'eis') { const q = wrap(x + y * 0.5 + noise(x, y, 64, 5) * 20, 64), r = wrap(x * 0.5 - y + noise(x, y, 64, 6) * 24, 128); if (q < 1.2) c = hex('#e3f3ff'); else if (q < 2.2 || r < 1) c = mark; }
      else if (w === 'sahne') {
        // Sponge with two layers: cream and strawberry, both a little wavy.
        const s = wrap(y + Math.round(Math.sin((x / SIZE) * Math.PI * 6) * 3 + Math.sin((x / SIZE) * Math.PI * 16) * 1.4), 64);
        if (s < 8) c = s === 0 || s === 7 ? hex('#f3dbe6') : hex('#fffaf5'); else if (s === 8) c = b0; else if (s > 34 && s < 40) c = s === 35 ? hex('#ff9db6') : hex('#ea5f86'); else if (s === 40) c = b0;
      }
      else { const bx = wrap(x + (Math.floor(y / 32) % 2 ? 0 : 0), 32), by = wrap(y, 32); if (bx < 2 || by < 2) c = mark; else if (bx < 4 || by < 4) c = b2; else if (bx > 29 || by > 29) c = b0; else if (bx > 8 && bx < 25 && by > 8 && by < 25) c = bx === 9 || by === 9 ? b0 : b1; else c = b1; }
      put(x, y, c);
    }
    // Pores, sprinkles, bubbles.
    for (let i = 0; i < 120; i++) {
      const x = Math.floor(hash2(i, 1, 3) * SIZE), y = Math.floor(hash2(i, 2, 3) * SIZE), q = hash2(i, 3, 3);
      if (w === 'wiese') { const rx = 1 + Math.floor(q * 3), ry = 1 + Math.floor(q * 1.6); for (let b = -ry; b <= ry; b++) for (let a = -rx; a <= rx; a++) if ((a / (rx + 0.3)) ** 2 + (b / (ry + 0.3)) ** 2 <= 1) put(x + a, y + b, b === ry ? b2 : mark); }
      else if (w === 'eis' && i < 60) { put(x, y, hex('#ffffff')); if (q > 0.5) { put(x + 1, y, hex('#ffffff')); put(x, y + 1, hex('#e3f3ff')); } }
      else if (w === 'sahne' && i < 70) { const c = [hex('#ffd84f'), hex('#8fd3e8'), hex('#ffffff'), hex('#b98cf0'), hex('#7fd6a0')][i % 5]; for (let a = 0; a < 3; a++) put(x + a, y + (q > 0.6 ? a : q > 0.3 ? 0 : -a), c); }
      else if (w === 'kakao' && i < 46) { const c = [hex('#d98b52'), hex('#f0c08a'), hex('#b0563c')][i % 3]; for (let a = 0; a < 3; a++) put(x + a, y + (q > 0.5 ? a : 0), c); }
    }
    this.deep = new ImageData(SIZE, SIZE);
    for (let i = 0; i < SIZE * SIZE; i++) { for (let k = 0; k < 3; k++) this.deep.data[i * 4 + k] = this.inside[i * 3 + k] * 0.3 + deep[k] * 0.7 * 0.86; this.deep.data[i * 4 + 3] = 255; }
    // How far the icing runs down, for every column.
    this.icing = Int8Array.from({ length: SIZE }, (_, x) => { const drip = noise(x, 0, 16, 7), fine = noise(x, 9, 8, 8); return Math.round(look.capThick + (drip > 0.62 ? (drip - 0.62) * 22 : 0) + fine * 3 - 1); });
  }

  /** `fake` paints only the walls one can walk through, otherwise everything else. */
  chunk(index: number, fake: boolean): Picture | null {
    const l = this.level, look = LOOKS[l.def.world], x0 = index * CHUNK, cols = Math.min(CHUNK, l.w - x0), rows = l.h + PAD;
    let any = false;
    for (let ty = 0; ty < l.h && !any; ty++) for (let tx = x0; tx < x0 + cols; tx++) { const c = l.at(tx, ty); if (rock(c) && (c === Cell.Fake) === fake) { any = true; break; } }
    if (!any) return null;
    const W = cols * T, H = rows * T, color = new ImageData(W, H), normal = new ImageData(W, H), cd = color.data, nd = normal.data;
    const line = hex(look.line), deep = hex(look.deep), cap = look.cap.map(hex), ice = ['#5f9fe0', '#9fdcfb', '#d8f6ff', '#ffffff'].map(hex), honey = ['#b5651d', '#f0a02c', '#ffc94f', '#fff0a8'].map(hex);
    const air: [number, number, number, number][] = [];
    for (let ty = 0; ty < rows; ty++) for (let tx = x0; tx < x0 + cols; tx++) {
      const kind = l.at(tx, ty);
      if (!rock(kind) || (kind === Cell.Fake) !== fake) continue;
      air.length = 0;
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if ((a || b) && tx + a >= 0 && tx + a < l.w && !rock(l.at(tx + a, ty + b))) air.push([a * T, b * T, a, b]);
      const U = !rock(l.at(tx, ty - 1)), U2 = !U && !rock(l.at(tx, ty - 2)), D = !rock(l.at(tx, ty + 1)), L = tx > 0 && !rock(l.at(tx - 1, ty)), R = tx < l.w - 1 && !rock(l.at(tx + 1, ty)), plain = kind !== Cell.Ice && kind !== Cell.Honey;
      for (let py = 0; py < T; py++) for (let px = 0; px < T; px++) {
        const cx = px + 0.5, cy = py + 0.5;
        // Round off the corners that stick out.
        const ex = L && px < 4 ? 4 - cx : R && px > 11 ? cx - 12 : 0, ey = U && py < 4 ? 4 - cy : D && py > 11 ? cy - 12 : 0;
        if (ex > 0 && ey > 0 && ex * ex + ey * ey > 16.5) continue;
        let d = 40, nx = 0, ny = 0;
        for (const [ax, ay] of air) { const dx = cx < ax ? ax - cx : cx > ax + T ? cx - ax - T : 0, dy = cy < ay ? ay - cy : cy > ay + T ? cy - ay - T : 0, q = Math.hypot(dx, dy); if (q < d) { d = q; nx = cx < ax ? 1 : cx > ax + T ? -1 : 0; ny = cy < ay ? 1 : cy > ay + T ? -1 : 0; } }
        if (ex > 0 && ey > 0) { d = Math.min(d, 4.1 - Math.hypot(ex, ey)); nx = L && px < 4 ? -1 : 1; ny = U && py < 4 ? -1 : 1; }
        const gx = tx * T + px, gy = ty * T + py, i = (ty * T + py) * W * 4 + ((tx - x0) * T + px) * 4, s = (wrap(gy, SIZE) * SIZE + wrap(gx, SIZE)) * 3;
        const up = U ? cy : U2 ? cy + T : 99, run = this.icing[wrap(gx, SIZE)] + (px < 2 && L ? 2 : 0);
        let c: ArrayLike<number>, glow = 0, face = d < 5 ? 1 : 0;
        if (plain && up < run + 1) {
          c = up < 1 ? cap[0] : up < 2.6 ? cap[2] : up > run - 1.6 ? cap[0] : cap[1];
          if (up > run) c = [this.inside[s] * 0.72, this.inside[s + 1] * 0.66, this.inside[s + 2] * 0.7];
          glow = look.capGlow; if (up < 3) { nx = 0; ny = -1; face = 1; } else face = 0;
          if (d < 1 && up >= 1) c = line;
        } else if (!plain) {
          const r = kind === Cell.Ice ? ice : honey, q = wrap(gx * 0.9 + gy * 1.1, 37);
          c = d < 1 ? r[0] : up < 3 || q < 4 ? r[3] : q < 6 || d < 4 ? r[2] : noise(gx, gy, 16, 4) > 0.55 && kind === Cell.Honey ? r[2] : r[1];
          if (kind === Cell.Honey && up >= 3 && Math.hypot(wrap(gx, 13) - 6, wrap(gy, 17) - 8) < 2) c = r[3];
          glow = kind === Cell.Honey ? 0.35 : 0.2;
        } else if (d < 1) c = line;
        else {
          const k = Math.min(1, Math.max(0, (d - 9 + (BAYER[(px & 3) + (py & 3) * 4] / 16 - 0.5) * 6) / 24)), q = Math.round(k * 5) / 5, lit = d < 3 && (nx < 0 || ny < 0) ? 1.1 : d < 3 ? 0.84 : 1;
          c = [0, 1, 2].map((z) => (this.inside[s + z] * (1 - q * 0.7) + deep[z] * q * 0.7) * (1 - q * 0.14) * lit);
        }
        cd[i] = c[0]; cd[i + 1] = c[1]; cd[i + 2] = c[2]; cd[i + 3] = 255;
        const m = Math.hypot(nx, ny) || 1, f = face * Math.max(0.2, 1 - d / 6);
        nd[i] = 127 + (nx / m) * f * 110; nd[i + 1] = 127 - (ny / m) * f * 110; nd[i + 2] = glow * 255; nd[i + 3] = 255;
      }
    }
    return { color, normal };
  }
}

/** Dithered sky, as high as the screen. */
export function paintSky(world: keyof typeof LOOKS, h: number): ImageData {
  const img = new ImageData(32, h), c = LOOKS[world].sky.map(hex), steps = 22;
  for (let y = 0; y < h; y++) for (let x = 0; x < 32; x++) {
    const v = Math.min(0.9999, Math.max(0, Math.floor((y / h) * 1.18 * steps + (BAYER[(x & 3) + (y & 3) * 4] / 16 - 0.5)) / steps)) * (c.length - 1), i = Math.min(c.length - 2, Math.floor(v)), f = v - i, o = (y * 32 + x) * 4;
    for (let k = 0; k < 3; k++) img.data[o + k] = c[i][k] + (c[i + 1][k] - c[i][k]) * f;
    img.data[o + 3] = 255;
  }
  return img;
}

/** Gingham cloth for the panel under the thumbs. */
export function paintCloth(a: string, b: string, h: number): ImageData {
  const img = new ImageData(64, h), p = hex(a), q = hex(b);
  for (let y = 0; y < h; y++) for (let x = 0; x < 64; x++) {
    const n = Number(x % 32 < 16) + Number(y % 32 < 16), o = (y * 64 + x) * 4, k = n === 0 ? 0 : n === 1 ? ((x + y) % 2 ? 0.75 : 0.3) : 1, hem = y < 3 ? 0.72 : y === 5 && x % 6 < 4 ? 1.25 : 1;
    for (let z = 0; z < 3; z++) img.data[o + z] = (p[z] + (q[z] - p[z]) * k) * hem;
    img.data[o + 3] = 255;
  }
  return img;
}
