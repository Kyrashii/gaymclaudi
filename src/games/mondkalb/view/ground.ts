import { hash2 } from '@kit/math';
import { T, type Level } from '../sim/rules';
import { CH, CW } from './gl';
import type { Look } from './worlds';

export const MARGIN: [number, number] = [16, 12];
const SKIRT = 40;
/** Alpha tells the shader what a pixel is: cliffs, water, meadow, and meadow where a star comes out at night. */
const A = { cliff: 200, water: 225, glint: 253, star: 254, land: 255 };
const rgb = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

/** Paints a level as a little island. */
export function paint(l: Level, look: Look, seed: number): ImageData {
  const [mx, my] = MARGIN, W = l.w * CW + mx * 2, H = l.h * CH + my + SKIRT, img = new ImageData(W, H), d = img.data;
  const kind = (x: number, y: number) => (x < 0 || y < 0 || x >= l.w || y >= l.h ? T.Void : l.terrain[y * l.w + x]);
  const set = (x: number, y: number, c: number[], a: number, k = 1) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; for (let q = 0; q < 3; q++) d[i + q] = Math.min(255, Math.max(0, Math.round(c[q] * k))); d[i + 3] = a; };
  /** Distance to the nearest cell that passes, each shrunk by `inset`; gives round corners for free. */
  const near = (px: number, py: number, inset: number, ok: (t: T) => boolean) => {
    const cx = Math.floor(px / CW), cy = Math.floor(py / CH);
    let best = 99;
    for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) if (ok(kind(x, y))) best = Math.min(best, Math.hypot(Math.max(x * CW + inset - px, 0, px - (x + 1) * CW + inset), Math.max(y * CH + inset - py, 0, py - (y + 1) * CH + inset)));
    return best;
  };
  const land = new Uint8Array(W * H), solid = (t: T) => t !== T.Void, wet = (t: T) => t === T.Water;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (near(x - mx + 0.5, y - my + 0.5, 3, solid) <= 6.2) land[y * W + x] = 1;
  const isLand = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && land[y * W + x] === 1;
  const g = look.ground.map(rgb), cl = look.cliff.map(rgb), w = look.water.map(rgb);

  for (let x = 0; x < W; x++) {
    let depth = 99;
    const drop = 15 + Math.round(hash2(x >> 2, 3, seed) * 6 + Math.sin(x * 0.23 + seed) * 4);
    for (let y = 0; y < H; y++) {
      if (!isLand(x, y)) {
        depth++;
        if (depth <= drop) { const s = depth < 2 ? 0 : (depth + Math.round(Math.sin(x * 0.4) * 1.4) + Math.floor(hash2(x >> 1, y >> 1, seed) * 2)) % 7 < 2 ? 0 : 1; set(x, y, cl[depth > drop - 4 || !isLand(x - 1, y - depth) || !isLand(x + 1, y - depth) ? 2 : s], A.cliff); }
        continue;
      }
      depth = 0;
      const px = x - mx, py = y - my, cx = Math.floor(px / CW), cy = Math.floor(py / CH), odd = (cx + cy) & 1;
      if (kind(cx, cy) === T.Water || near(px + 0.5, py + 0.5, 6, wet) <= 5) {
        const e = near(px + 0.5, py + 0.5, 6, wet), up = near(px + 0.5, py - 3.5, 6, wet);
        if (e <= 4) { set(x, y, up > 4 ? cl[1] : e > 2.8 ? w[1] : w[0], up > 4 ? A.land : A.water, up > 4 ? 0.95 : 1); continue; }
        if (e <= 5) { set(x, y, g[2], A.land); continue; }
      }
      let c = g[odd];
      const rim = !isLand(x, y + 1) || !isLand(x, y + 2);
      if (!isLand(x, y - 1) || !isLand(x - 1, y) || !isLand(x + 1, y)) c = g[2]; else if (rim) c = g[3];
      else if (look.pattern === 'pflaster') {
        // Round cobbles in offset rows.
        const row = Math.floor((py + 240) / 6), off = row % 2 ? 4 : 0, u = (px + 280 + off) % 8, v = (py + 240) % 6, id = hash2(Math.floor((px + 280 + off) / 8), row, seed);
        if (v === 5 || u === 7 || ((v === 0 || v === 4) && (u === 0 || u === 6))) c = c.map((q, i) => (q * 2 + g[3][i]) / 3); else if (v === 0 || (v === 1 && u < 3)) c = id > 0.3 ? g[2] : c; else if (id > 0.82) c = g[1 - odd];
      }
      else if (look.pattern === 'sand') { if (Math.sin(py * 0.85 + Math.sin(px * 0.16 + py * 0.05) * 2.4) > 0.93) c = g[2]; else if (hash2(px, py, seed) > 0.985) c = g[3]; }
      else if (hash2(px >> 1, py, seed + 5) > 0.975) c = g[2];
      set(x, y, c, A.land);
    }
  }
  /* small growth and hidden stars, a few per cell */
  const ink = (x: number, y: number, c: number[]) => { if (isLand(x, y) && d[(y * W + x) * 4 + 3] === A.land) set(x, y, c, A.land); };
  const bloom = [rgb('#ffffff'), rgb('#ffdf6e'), rgb('#ffb0cb')];
  for (let cy = 0; cy < l.h; cy++) for (let cx = 0; cx < l.w; cx++) {
    if (kind(cx, cy) === T.Void || kind(cx, cy) === T.Water) continue;
    const at = (n: number): [number, number] => [mx + cx * CW + 3 + Math.floor(hash2(cx * 7 + n, cy, seed) * (CW - 6)), my + cy * CH + 3 + Math.floor(hash2(cx, cy * 7 + n, seed + 2) * (CH - 6))];
    if (look.pattern === 'gras') { for (let i = 0; i < 2; i++) { const [x, y] = at(i); ink(x, y, g[3]); ink(x, y - 1, g[3]); ink(x + 2, y, g[3]); ink(x + 2, y - 1, g[2]); ink(x + 1, y + 1, g[3]); } if (hash2(cx, cy, seed + 9) > 0.62) { const [x, y] = at(5), b = bloom[Math.floor(hash2(cx, cy, seed + 4) * 3)]; ink(x, y - 1, b); ink(x - 1, y, b); ink(x + 1, y, b); ink(x, y + 1, b); ink(x, y, rgb('#ffbe4a')); } }
    if (look.pattern === 'stroh') for (let i = 0; i < 4; i++) { const [x, y] = at(i), s = hash2(cx + i, cy, seed) > 0.5 ? 1 : -1; for (let q = 0; q < 4; q++) ink(x + q, y + s * (q >> 1), g[i % 2 ? 2 : 3]); }
    if (look.pattern === 'schnee') for (let i = 0; i < 2; i++) { const [x, y] = at(i); for (let q = 0; q < 4; q++) ink(x + q, y, g[3]); ink(x + 1, y - 1, g[2]); ink(x + 2, y - 1, g[2]); }
    if (look.pattern === 'mond') for (let i = 0; i < 2; i++) {
      // Small craters: a dark hollow with a bright far rim.
      const [x, y] = at(i), r = 1.6 + hash2(cx, cy + i, seed) * 1.8;
      for (let v = -4; v <= 4; v++) for (let u = -5; u <= 5; u++) { const q = Math.hypot(u, v * 1.35); if (q <= r) ink(x + u, y + v, g[3]); else if (q <= r + 1 && v > 0) ink(x + u, y + v, g[2]); }
    }
    for (let i = 0; i < 3; i++) {
      const [x, y] = at(i + 10), star = (px: number, py: number, a: number) => { if (isLand(px, py)) { const o = (py * W + px) * 4; if (d[o + 3] === A.land) d[o + 3] = a; } };
      star(x, y, A.star); if (!i) { star(x - 1, y, A.glint); star(x + 1, y, A.glint); star(x, y - 1, A.glint); star(x, y + 1, A.glint); }
    }
  }
  return img;
}
