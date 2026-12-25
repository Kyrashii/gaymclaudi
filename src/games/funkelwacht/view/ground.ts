import { hash2 } from '@kit/math';
import type { StageId } from '../sim/data';

const SIZE = 512;
const PALETTE: Record<StageId, { base: string[]; fleck: string[] }> = {
  garten: { base: ['#2c5a5e', '#33695f', '#3f7a63', '#4f8c68'], fleck: ['#6aa674', '#2a5058'] },
  moor: { base: ['#39474f', '#475750', '#586a52', '#6b7a56'], fleck: ['#8a935f', '#313d49'] },
  gipfel: { base: ['#7385b8', '#879cc9', '#9bb0d8', '#aec2e2'], fleck: ['#d3e2f5', '#6a7bae'] },
  wolken: { base: ['#9a96cf', '#aeaade', '#c3bfea', '#d8d3f3'], fleck: ['#f3efff', '#8a86c4'] },
  mond: { base: ['#75718f', '#8b87a6', '#a19dbb', '#b8b4d0'], fleck: ['#e8e4f6', '#625e80'] },
  strand: { base: ['#a08a96', '#b59d9e', '#c8b0a6', '#d6c0ae'], fleck: ['#ecd9c0', '#8d788c'] },
};
const hex = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Value noise that repeats every `px` by `py` cells, so the tile has no seam. */
function noise(x: number, y: number, px: number, py: number, seed: number) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), mx = (n: number) => ((n % px) + px) % px, my = (n: number) => ((n % py) + py) % py;
  const a = hash2(mx(xi), my(yi), seed), b = hash2(mx(xi + 1), my(yi), seed), c = hash2(mx(xi), my(yi + 1), seed), d = hash2(mx(xi + 1), my(yi + 1), seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** Soft patches in four tones with dithered seams, plus tiny strokes of grass or snow. */
export function makeGround(stage: StageId): ImageData {
  const img = new ImageData(SIZE, SIZE), d = img.data, p = PALETTE[stage], base = p.base.map(hex), fleck = p.fleck.map(hex);
  const set = (x: number, y: number, c: number[]) => { const i = (((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; };
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const n = noise(x / 64, (y * 11) / SIZE, 8, 11, 1) * 0.55 + noise(x / 32, (y * 22) / SIZE, 16, 22, 2) * 0.3 + noise(x / 12.8, (y * 55) / SIZE, 40, 55, 3) * 0.15;
    const t = (n - 0.24) / 0.52 * 4, k = Math.floor(t + (BAYER[(x & 3) + (y & 3) * 4] / 16 - 0.5) * 0.34);
    set(x, y, base[Math.max(0, Math.min(3, k))]);
  }
  if (stage === 'mond') for (let i = 0; i < 15; i++) {
    // Craters: a dark bowl with a bright rim on the lower side.
    const cx = hash2(i, 5, 9) * SIZE, cy = hash2(i, 6, 9) * SIZE, r = 7 + hash2(i, 7, 9) * 17;
    for (let y = Math.floor(-r); y <= r; y++) for (let x = Math.floor(-r * 1.3); x <= r * 1.3; x++) { const q = Math.hypot(x / 1.3, y) / r; if (q <= 1) set(Math.round(cx + x), Math.round(cy + y), q > 0.82 ? (y > r * 0.1 ? fleck[0] : fleck[1]) : base[q > 0.55 && y < 0 ? 0 : 1]); }
  }
  for (let i = 0; i < 2600; i++) {
    const x = Math.floor(hash2(i, 1, 9) * SIZE), y = Math.floor(hash2(i, 2, 9) * SIZE), c = fleck[hash2(i, 3, 9) > 0.45 ? 0 : 1], kind = hash2(i, 4, 9);
    if (stage === 'gipfel' || stage === 'strand' || stage === 'wolken' || stage === 'mond') { set(x, y, c); if (kind > 0.7) { set(x + 1, y, c); set(x + 2, y, c); } }
    else { set(x, y, c); set(x, y - 1, c); if (kind > 0.4) set(x + 2, y, c); if (kind > 0.7) { set(x + 1, y + 1, c); set(x + 2, y - 1, c); } }
  }
  return img;
}
