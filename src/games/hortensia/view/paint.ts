import { clamp, hash2 } from '@kit';

type C = readonly [number, number, number];
const hex = (s: string): C => { const n = parseInt(s.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const WALL = ['#2b2042', '#31254b', '#382b55'].map(hex), GROUT = hex('#231a37');
/** The same stones in the colours of the picture of the gate. */
const NEAR = ['#62528a', '#66568a', '#705f94'].map(hex), GAP = hex('#54467a');
const WOOD = ['#5a3a3e', '#7a4e48', '#96644f', '#b57f5c'].map(hex);
const PAD = [['#6d5c96', '#7867a3', '#5d4d84'], ['#8a6a9c', '#9777a8', '#775a8b']].map((l) => l.map(hex)), THREAD = hex('#cdb6dc');

/** Colours of a part of the mountain. */
export interface Stone { wall: string[]; gap: string; soil: string[][] }
export interface Tray { x: number; y: number; w: number; h: number; c: number; /** Shelf under the chests. */ shelf?: { x: number; y: number; w: number; h: number }; rock?(i: number): boolean }

/** The ground of a screen: cave wall, a wooden tray lined with stitched patches, and a shelf. */
export function paint(W: number, H: number, t: Tray, near = false, stone?: Stone): ImageData {
  const img = new ImageData(W, H), d = img.data, walls = stone ? stone.wall.map(hex) : near ? NEAR : WALL, gap = stone ? hex(stone.gap) : near ? GAP : GROUT, pads = stone ? stone.soil.map((l) => l.map(hex)) : PAD;
  const set = (x: number, y: number, c: C) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; };
  // Rough stones, the same way as the wall around the gate.
  const S = 26, at = (cx: number, cy: number): [number, number] => [(cx + 0.2 + hash2(cx, cy, 5) * 0.6) * S, (cy + 0.2 + hash2(cx, cy, 6) * 0.6) * S];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const gx = Math.floor(x / S), gy = Math.floor(y / S); let a = 1e9, b = 1e9, id = 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const [px, py] = at(gx + i, gy + j), q = Math.hypot(px - x, py - y); if (q < a) { b = a; a = q; id = (gx + i) * 31 + gy + j; } else if (q < b) b = q; }
    set(x, y, b - a < 1.8 ? gap : walls[clamp(Math.floor(hash2(id, 3) * 2.2) + (b - a > 13 ? 1 : 0), 0, 2)]);
  }
  const plank = (x0: number, y0: number, w: number, h: number) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if ((x === 0 || x === w - 1) && (y === 0 || y === h - 1)) continue;
      const grain = hash2(Math.floor((x + x0) / 7), y + y0, 9) > 0.72;
      set(x0 + x, y0 + y, y === 0 ? WOOD[3] : y === h - 1 || x === 0 || x === w - 1 ? WOOD[0] : grain ? WOOD[1] : WOOD[2]);
    }
  };
  if (t.w) {
    const bw = t.w * t.c, bh = t.h * t.c, m = Math.min(3, Math.floor((W - bw) / 2));
    for (let x = t.x - m - 1; x < t.x + bw + m + 1; x++) for (let y = t.y + bh + m; y < t.y + bh + m + 2; y++) set(x, y, GROUT);
    plank(t.x - m, t.y - m, bw + m * 2, bh + m * 2);
    for (let j = 0; j < t.h; j++) for (let i = 0; i < t.w; i++) {
      const p = pads[(i + j) % 2], c = t.c, ox = t.x + i * c, oy = t.y + j * c, flower = hash2(i, j, 21) < 0.16;
      for (let y = 0; y < c; y++) for (let x = 0; x < c; x++) {
        const edge = Math.min(x, y, c - 1 - x, c - 1 - y), low = x === c - 1 || y === c - 1;
        let q = low ? p[2] : edge === 0 ? p[1] : hash2(ox + x, oy + y, 4) < 0.045 ? p[1] : p[0];
        if (!stone && edge === 2 && (y === 2 || y === c - 3 ? x : y) % 4 < 2) q = p[1];
        if (stone && hash2(Math.floor((ox + x) / 2), Math.floor((oy + y) / 2), 8) < 0.05) q = p[2];
        if (!stone && flower && edge > 4) { const fx = Math.abs(x - c / 2 + 0.5), fy = Math.abs(y - c / 2 + 0.5); if ((fx < 1.2 && fy < 3.2) || (fy < 1.2 && fx < 3.2)) q = p[1]; }
        set(ox + x, oy + y, q);
      }
    }
    // Threads where four patches meet.
    if (!stone) for (let j = 1; j < t.h; j++) for (let i = 1; i < t.w; i++) { const x = t.x + i * t.c - 1, y = t.y + j * t.c - 1; set(x, y, THREAD); set(x + 1, y, THREAD); set(x, y + 1, THREAD); set(x + 1, y + 1, THREAD); }
  }
  if (t.shelf) { const s = t.shelf; plank(s.x, s.y, s.w, s.h); for (let x = s.x + 2; x < s.x + s.w - 2; x++) { set(x, s.y + s.h, GROUT); set(x, s.y + s.h + 1, GROUT); } }
  return img;
}

/** A picture from the art folder as pixels for the renderer. */
export async function pixels(url: string): Promise<ImageData> {
  const b = await createImageBitmap(await (await fetch(url)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const c = document.createElement('canvas'); c.width = b.width; c.height = b.height;
  const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(b, 0, 0);
  return g.getImageData(0, 0, b.width, b.height);
}
