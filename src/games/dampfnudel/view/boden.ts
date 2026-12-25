import { hash2 } from '@kit';
import type { Welt } from '../sim/welten';
import { TH, TW, type Lage } from './bahn';

const rgb = (h: string) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
/** Smooth noise, 0..1. */
export const wolke = (x: number, y: number, seed: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash2(i, j, seed) * (1 - a) + hash2(i + 1, j, seed) * a) * (1 - b) + (hash2(i, j + 1, seed) * (1 - a) + hash2(i + 1, j + 1, seed) * a) * b; };
/** Country with a clearing for the board. `special` says what lies on a cell: `~` ice, `o` water for a raft, `h` a hole with the sky below. */
export function maleBoden(W: number, H: number, l: Lage | null, w: Welt, seed: number, special?: (sx: number, sy: number) => string): ImageData {
  const img = new ImageData(W, H), d = img.data, A = rgb(w.a), B = rgb(w.b), D = rgb(w.dark), L = rgb(w.light), O = rgb(w.out), P = rgb(w.out2), E = rgb(w.edge), ice = [rgb('#b9e8fa'), rgb('#a5dcf5'), rgb('#e9fbff'), rgb('#86c4e6')], sea = [rgb('#4fb4d6'), rgb('#5cc0de'), rgb('#a8ecf4'), rgb('#3a94bc')];
  const luft = [rgb('#8fcaf2'), rgb('#9fd3f6'), rgb('#d9c3e6'), rgb('#74b4e4')];
  const put = (x: number, y: number, c: number[]) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; };
  const sky = w.kind === 'himmel', wet = w.kind === 'wasser', bw = l ? l.w * TW : 0, bh = l ? l.h * TH : 0;
  /** How far inside the clearing a point is, in pixels; negative is outside. */
  const inside = (x: number, y: number) => { if (!l) return -99; const r = 9, m = 3, hx = bw / 2 + m, hy = bh / 2 + m, u = Math.abs(x + 0.5 - l.x - bw / 2) - hx + r, v = Math.abs(y + 0.5 - l.y - bh / 2) - hy + r; return -(Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0) - r) + (wolke(x / 7, y / 7, seed + 5) - 0.5) * 4; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const q = inside(x, y), dith = (x + y) & 1;
    if (q > 0) {
      const cx = Math.floor((x - l!.x) / TW), cy = Math.floor((y - l!.y) / TH), n = wolke(x / 11, y / 8, seed) + (dith ? 0.05 : -0.05);
      let c = (cx + cy) & 1 ? A : B;
      if (n > 0.74) c = L; else if (n < 0.2) c = c.map((v, i) => (v * 2 + D[i]) / 3);
      if (w.kind === 'sand' && Math.sin(y * 0.8 + Math.sin(x * 0.12) * 2.2 + wolke(x / 20, y / 20, 3) * 5) > 0.93) c = L;
      if (q < 2) c = L; put(x, y, c);
    } else {
      const n = wolke(x / 17, y / 12, seed + 1) + (dith ? 0.06 : -0.06); let c = n > 0.55 ? O : P;
      if (w.kind === 'nacht') { const h = hash2(x, y, 9); if (h > 0.997) c = rgb('#fff3c0'); else if (h > 0.99) c = rgb('#8f9ae0'); }
      if (wet) { const s = Math.sin(y * 0.55 + Math.sin(x * 0.16 + y * 0.05) * 1.8 + wolke(x / 25, y / 9, 4) * 6); if (s > 0.965) c = rgb('#b8f0f6'); if (q > -7 && l) c = q > -3 ? rgb('#e6fbf4') : rgb('#98e2ea'); }
      // Banks of cloud drift by, and the clearing itself lies on one.
      if (sky && !l) c = n > 0.62 ? rgb('#ffffff') : n > 0.55 ? L : c;
      else if (sky) { const v = wolke(x / 34, y / 13, seed + 8) + (dith ? 0.03 : -0.03); c = v > 0.72 ? rgb('#ffffff') : v > 0.64 ? rgb('#d3ecfd') : n > 0.55 ? O : P; const u = q + (wolke(x / 9, y / 9, seed + 6) - 0.5) * 9; if (u > -9) c = u > -7 ? rgb('#ffffff') : rgb('#cfe4fa'); }
      if (l && !wet && !sky && q > -5) c = q > -3 ? E : E.map((v, i) => (v + P[i]) / 2);
      put(x, y, c);
    }
  }
  if (l && special) for (let j = 0; j < l.h; j++) for (let i = 0; i < l.w; i++) {
    const s = special(i, j); if (!s) continue; const pal = s === '~' ? ice : s === 'h' ? luft : sea, same = (a: number, b: number) => a >= 0 && b >= 0 && a < l.w && b < l.h && special(a, b) === s;
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
      const e = (k: boolean, v: number) => (k ? 99 : v), g = Math.min(e(same(i - 1, j), x), e(same(i + 1, j), TW - 1 - x), e(same(i, j - 1), y), e(same(i, j + 1), TH - 1 - y)), X = l.x + i * TW + x, Y = l.y + j * TH + y;
      const corner = g < 6 && !same(i - 1, j) && !same(i, j - 1) && x + y < 5 || !same(i + 1, j) && !same(i, j - 1) && TW - 1 - x + y < 5 || !same(i - 1, j) && !same(i, j + 1) && x + TH - 1 - y < 5 || !same(i + 1, j) && !same(i, j + 1) && TW + TH - 2 - x - y < 5;
      if (g < 1 || corner) continue;
      let c = wolke(X / 9, Y / 7, 8) > 0.5 ? pal[0] : pal[1];
      if (g < 3) c = pal[3]; if (g < 2) c = pal[2];
      if (s === '~' && ((x + y * 2 + i * 13) % 29 < 2 && y > 4 && y < 15 || (x + y * 2 + i * 13) % 29 === 5 && y > 7 && y < 13)) c = pal[2];
      put(X, Y, c);
    }
  }
  // Tufts, flowers and stones.
  const stamp = (x: number, y: number, rows: string[], pal: Record<string, number[]>) => rows.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) put(x + i, y + j, pal[ch]); }));
  for (let gy = 0; gy < H; gy += 9) for (let gx = 0; gx < W; gx += 10) {
    const h = hash2(gx, gy, seed + 2), x = gx + Math.floor(hash2(gx, gy, 3) * 7), y = gy + Math.floor(hash2(gx, gy, 4) * 6), q = inside(x, y); if (h > 0.42 || (q > -8 && q < 6)) continue;
    if (q < 0 && (wet || (sky && l))) continue;
    if (l && special && q > 0 && special(Math.floor((x - l.x) / TW), Math.floor((y - l.y) / TH))) continue;
    const dk = q > 0 ? D : E, lt = q > 0 ? L : O, f = hash2(gx, gy, 6);
    if (w.kind === 'schnee' || w.kind === 'sand' || wet || sky) stamp(x, y, h < 0.12 ? ['.dd.', 'dlld', '.dd.'] : ['d..', '..d'], { d: dk, l: lt });
    else if (w.kind === 'nacht') stamp(x, y, h < 0.1 ? ['.s.', 'sss', '.s.'] : ['d.d', '.d.'], { d: dk, s: rgb('#b9c4ff') });
    else if (h < 0.15 && w.kind === 'gras') stamp(x, y, ['.f.', 'fyf', '.f.', '.d.'], { f: rgb(f < 0.4 ? '#ffffff' : f < 0.7 ? '#ffb3cf' : '#ffe07a'), y: rgb('#ffc23d'), d: dk });
    else stamp(x, y, ['d..d', '.dd.', '.d..'], { d: dk });
  }
  return img;
}
