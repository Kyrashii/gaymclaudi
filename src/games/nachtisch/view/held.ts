import { type Atlas, type Renderer } from '@kit';
import type { Look } from '@kit/gl/atlas';
import { CAPS } from '../data/laden';

/** Cap colours as they are in the model, see sprites/bommel.sprite.ts. */
const CAP = ['#26306b', '#34489e', '#4a68d8', '#6f8df0', '#a5baff'];
const num = (h: string) => parseInt(h.slice(1), 16);

/** Bommel's pictures on a sheet of their own, so that another cap only means other colours. */
export class Held {
  private at = new Map<number, [x: number, y: number, w: number, h: number, ox: number, oy: number]>();
  private color: ImageData; private normal: ImageData; private plain: Uint8ClampedArray;
  cap = '';

  constructor(private r: Renderer, atlas: Atlas) {
    const frames = new Set([0, 1, 2, 3].flatMap((n) => Object.values(atlas.json.sheets[`bommel${n}`].clips).flatMap((c) => c.frames.flat()))), f = atlas.json.frames, W = 512;
    let x = 0, y = 0, row = 0;
    for (const i of frames) { const [, , w, h, ox, oy] = f.slice(i * 6, i * 6 + 6); if (x + w + 1 > W) { x = 0; y += row + 1; row = 0; } this.at.set(i, [x, y, w, h, ox, oy]); x += w + 1; row = Math.max(row, h); }
    const read = (src: ImageBitmap) => { const c = document.createElement('canvas'); c.width = W; c.height = y + row; const g = c.getContext('2d', { willReadFrequently: true })!; for (const [i, [a, b, w, h]] of this.at) g.drawImage(src, f[i * 6], f[i * 6 + 1], w, h, a, b, w, h); return g.getImageData(0, 0, W, y + row); };
    this.color = read(atlas.color); this.normal = read(atlas.normal); this.plain = this.color.data.slice();
    this.wear('blau');
  }
  wear(id: string) {
    if (this.cap === id) return;
    this.cap = id; this.color.data.set(this.plain); recolor(this.color.data, id); this.r.setImage('held', this.color, this.normal);
  }
  /** The feet land on x, y in the world. */
  draw(l: Look, x: number, y: number, o: { sx?: number; sy?: number; alpha?: number; flash?: number; glow?: number } = {}) {
    const [u, v, w, h, ox, oy] = this.at.get(l.frame)!, sx = o.sx ?? 1, sy = o.sy ?? 1;
    this.r.image('held', u, v, w, h, Math.round(x) + (l.flip ? ox * sx : -ox * sx), Math.round(y) - oy * sy, { ...o, sx: l.flip ? -sx : sx, sy });
  }
}

/** Swaps the five cap tones and their outline. Works on any picture of Bommel. */
export function recolor(d: Uint8ClampedArray, id: string) {
  const to = CAPS.find((c) => c.id === id)?.ramp;
  if (!to || id === 'blau') return;
  const map = new Map<number, number>(CAP.map((c, i) => [num(c), num(to[i])])), dark = num(to[0]), ink = (((dark >> 16) * 0.42) << 16) | ((((dark >> 8) & 255) * 0.42) << 8) | ((dark & 255) * 0.52);
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const c = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2], q = map.get(c) ?? (d[i + 2] > 40 && d[i + 2] < 90 && d[i + 2] > d[i] * 1.8 && d[i + 2] > d[i + 1] * 1.8 ? ink : undefined);
    if (q === undefined) continue;
    d[i] = q >> 16; d[i + 1] = (q >> 8) & 255; d[i + 2] = q & 255;
  }
}
