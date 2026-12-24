/** The sea chart. What nobody has sailed past yet stays blank paper. */
import { hash2 } from '@kit';
import { ISLANDS, WORLD } from '../sim/data';
import { regionAt, shore } from '../sim/sea';
import { BAYER, LOOK, bytes } from '../view/palette';

const CELL = 100, COLS = Math.ceil((WORLD.x1 - WORLD.x0) / CELL), ROWS = Math.ceil((WORLD.y1 - WORLD.y0) / CELL);
/** World pixels per chart pixel. */
export const SCALE = 14;
export const CHART = { w: Math.ceil((WORLD.x1 - WORLD.x0) / SCALE), h: Math.ceil((WORLD.y1 - WORLD.y0) / SCALE) };
export class Fog {
  private seen = new Uint8Array(COLS * ROWS);
  constructor(text: string) { [...text].forEach((c, i) => { const n = parseInt(c, 16) || 0; for (let b = 0; b < 4; b++) if (n & (1 << b)) this.seen[i * 4 + b] = 1; }); }
  text() { let out = ''; for (let i = 0; i < this.seen.length; i += 4) { let n = 0; for (let b = 0; b < 4; b++) if (this.seen[i + b]) n |= 1 << b; out += n.toString(16); } return out; }
  /** Returns true when there was something new to see. */
  mark(x: number, y: number) {
    const cx = Math.floor((x - WORLD.x0) / CELL), cy = Math.floor((y - WORLD.y0) / CELL); let news = false;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const a = cx + i, b = cy + j; if (i * i + j * j > 5 || a < 0 || b < 0 || a >= COLS || b >= ROWS || this.seen[b * COLS + a]) continue; this.seen[b * COLS + a] = 1; news = true; }
    return news;
  }
  at(x: number, y: number) { const cx = Math.floor((x - WORLD.x0) / CELL), cy = Math.floor((y - WORLD.y0) / CELL); return cx >= 0 && cy >= 0 && cx < COLS && cy < ROWS && this.seen[cy * COLS + cx] === 1; }
  get share() { return this.seen.reduce((a, b) => a + b, 0) / this.seen.length; }
}
export function chart(fog: Fog) {
  const c = document.createElement('canvas'), { w, h } = CHART; c.width = w; c.height = h; const g = c.getContext('2d')!, img = g.createImageData(w, h), d = img.data, paper = bytes('#f3deb4'), line = bytes('#e4c894');
  const seas = Object.fromEntries(Object.entries(LOOK).map(([k, l]) => [k, { sea: bytes(l.sea), shoal: bytes(l.shoal[0]), sand: bytes(l.sand[0]), top: bytes(l.top[0]) }]));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = WORLD.x0 + (x + 0.5) * SCALE, Y = WORLD.y0 + (y + 0.5) * SCALE, b = BAYER[(x & 3) + (y & 3) * 4], o = (y * w + x) * 4; let k: readonly [number, number, number];
    // Jitter along the border of the known world, so it frays like old paper.
    if (!fog.at(X + (b - 0.5) * 70, Y + (hash2(x, y, 4) - 0.5) * 70)) k = (x + y) % 16 === 0 || hash2(x, y, 9) > 0.985 ? line : paper;
    else { const s = seas[regionAt(X, Y)]; k = s.sea; for (const i of ISLANDS) { if (Math.abs(i.x - X) > 190 || Math.abs(i.y - Y) > 170) continue; const n = shore(i, X, Y); if (n < -16) k = s.top; else if (n < 0) k = s.sand; else if (n < 22) k = s.shoal; } }
    d[o] = k[0]; d[o + 1] = k[1]; d[o + 2] = k[2]; d[o + 3] = 255;
  }
  g.putImageData(img, 0, 0); return c;
}
