import type { Atlas, Rgb } from '@kit';
import { LACKE, type Lack } from '../sim/lohn';

type Lch = [number, number, number];
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), gam = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
function toLch(hex: string): Lch {
  const n = parseInt(hex.slice(1), 16), r = lin((n >> 16) / 255), g = lin(((n >> 8) & 255) / 255), b = lin((n & 255) / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), (Math.atan2(B, A) * 180) / Math.PI];
}
function fromLch([L, C, h]: Lch): string {
  const rgb = (c: number) => { const a = c * Math.cos((h * Math.PI) / 180), b = c * Math.sin((h * Math.PI) / 180), l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]; };
  let c = C, v = rgb(c);
  while (c > 0.002 && v.some((x) => x < -0.002 || x > 1.002)) v = rgb((c *= 0.93));
  return '#' + v.map((x) => Math.round(255 * gam(Math.min(1, Math.max(0, x)))).toString(16).padStart(2, '0')).join('');
}
const turn = (h: number, to: number, by: number) => { const d = ((to - h + 540) % 360) - 180; return h + Math.sign(d) * Math.min(Math.abs(d), by); };
/** The same five tones as tools/sprites/api.ts, plus the outline. Has to stay in step with it, or the paint shop misses pixels. */
export function ramp(hex: string): string[] {
  const five = (x: string) => { const [L, C, h] = toLch(x), tone = (dL: number, kC: number, to: number, by: number) => { const grey = C < 0.03; return fromLch([Math.min(0.985, Math.max(0.12, L + dL)), grey && dL < 0 ? Math.max(C, 0.028) : C * kC, grey && dL < 0 ? 290 : turn(h, to, by)]); }, up = Math.min(1, (1 - L) / 0.3); return [tone(-0.25, 0.95, 290, 34), tone(-0.13, 1.03, 290, 18), x, tone(0.075 * up, 0.96, 95, 9), tone(0.15 * up, 0.75, 95, 16)]; };
  const r = five(hex); return [...r, five(r[0])[0]];
}
const num = (hex: string) => parseInt(hex.slice(1), 16);
export const hexRgb = (hex: string): Rgb => { const n = num(hex); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };

const pixels = (b: ImageBitmap) => { const c = new OffscreenCanvas(b.width, b.height), g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(b, 0, 0); return g.getImageData(0, 0, b.width, b.height); };
let sheets: { color: ImageData; normal: ImageData } | null = null;
export interface Baked { color: ImageData; normal: ImageData; /** x, y, w, h, pivot x, pivot y by atlas frame and flip. */ spot: Map<number, number[]> }
/** Loco and wagon in another paint, both ways round, as one picture. */
export function bake(atlas: Atlas, lack: Lack): Baked {
  sheets ??= { color: pixels(atlas.color), normal: pixels(atlas.normal) };
  const from = LACKE.himbeer, map = new Map<number, number>(), src = sheets;
  for (const k of ['body', 'trim', 'wagon'] as const) { const a = ramp(from[k]), b = ramp(lack[k]); a.forEach((c, i) => map.set(num(c), num(b[i]))); }
  const f = atlas.json.frames, list = [...new Set(['lok', 'wagen'].flatMap((s) => Object.values(atlas.json.sheets[s].clips).flatMap((c) => c.frames.flat())))], W = 1024, spot: Baked['spot'] = new Map();
  let x = 0, y = 0, row = 0;
  for (const i of list) for (const flip of [0, 1]) { const w = f[i * 6 + 2], h = f[i * 6 + 3]; if (x + w > W) { x = 0; y += row + 1; row = 0; } spot.set(i * 2 + flip, [x, y, w, h, flip ? w - f[i * 6 + 4] : f[i * 6 + 4], f[i * 6 + 5]]); x += w + 1; row = Math.max(row, h); }
  const color = new ImageData(W, y + row), normal = new ImageData(W, y + row), aw = atlas.json.w;
  for (const [key, [dx, dy, w, h]] of spot) {
    const i = key >> 1, flip = key & 1, sx = f[i * 6], sy = f[i * 6 + 1];
    for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) {
      const s = ((sy + v) * aw + sx + (flip ? w - 1 - u : u)) * 4, d = ((dy + v) * W + dx + u) * 4;
      if (!src.color.data[s + 3]) continue;
      const c = (src.color.data[s] << 16) | (src.color.data[s + 1] << 8) | src.color.data[s + 2], n = map.get(c) ?? c;
      color.data[d] = n >> 16; color.data[d + 1] = (n >> 8) & 255; color.data[d + 2] = n & 255; color.data[d + 3] = 255;
      normal.data[d] = flip ? 255 - src.normal.data[s] : src.normal.data[s]; normal.data[d + 1] = src.normal.data[s + 1]; normal.data[d + 2] = src.normal.data[s + 2]; normal.data[d + 3] = 255;
    }
  }
  return { color, normal, spot };
}
