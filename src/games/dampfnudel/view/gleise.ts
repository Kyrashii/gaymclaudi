import type { Renderer } from '@kit';
import { TH, TW } from './bahn';

/** Rails are painted by code, in cells: every piece joins two edges of a cell (r d l u as bits), or ends in the middle. */
export type Stil = 'gleis' | 'alt' | 'hell' | 'matt';
const rgb = (h: string) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const LOOK: Record<Stil, { hi: number[]; rail: number[]; low: number[]; tie: number[]; tie2: number[]; bed: boolean; a: number }> = {
  gleis: { hi: rgb('#f4f6ff'), rail: rgb('#a9b0cc'), low: rgb('#5c5878'), tie: rgb('#a06a4a'), tie2: rgb('#7d4e3e'), bed: true, a: 255 },
  // Old crossings that were there before.
  alt: { hi: rgb('#e6c8a8'), rail: rgb('#b0846c'), low: rgb('#6a4a50'), tie: rgb('#8f6a58'), tie2: rgb('#70504c'), bed: true, a: 255 },
  hell: { hi: rgb('#ffffff'), rail: rgb('#fff2b0'), low: rgb('#c8641e'), tie: rgb('#ff9d3c'), tie2: rgb('#ee7f2c'), bed: false, a: 255 },
  matt: { hi: rgb('#b9bad0'), rail: rgb('#8a8ca8'), low: rgb('#55526e'), tie: rgb('#86665a'), tie2: rgb('#68504c'), bed: true, a: 255 },
};
const X = [1, 0, -1, 0], Y = [0, 1, 0, -1], GAUGE = 0.2;
/** Distance from the middle line and way along it, for a point in the cell (-0.5..0.5). */
function along(x: number, y: number, a: number, b: number): [number, number] | null {
  if (b < 0) { const t = x * X[a] + y * Y[a]; return t < -0.02 ? null : [Math.abs(x * Y[a] - y * X[a]), t]; }
  if ((a + 2) % 4 === b) return [Math.abs(x * Y[a] - y * X[a]), x * X[a] + y * Y[a] + 0.5];
  const ox = (X[a] + X[b]) / 2, oy = (Y[a] + Y[b]) / 2, dx = x - ox, dy = y - oy;
  return [Math.abs(Math.hypot(dx, dy) - 0.5), (Math.atan2(Math.abs(dy), Math.abs(dx)) * 0.5)];
}
const M = 2, PW = TW + M * 2, PH = TH + M * 2;
export const paare = (mask: number): [number, number][] => { const d = [0, 1, 2, 3].filter((i) => mask >> i & 1); return d.length === 1 ? [[d[0], -1]] : d.length === 2 ? [[d[0], d[1]]] : d.length === 4 ? [[0, 2], [1, 3]] : d.length === 3 ? (() => { const s = d.includes(0) && d.includes(2) ? [0, 2] : [1, 3], q = d.find((x) => !s.includes(x))!; return [[s[0], s[1]], [q, s[0]], [q, s[1]]] as [number, number][]; })() : []; };
export function maleGleis(out: Uint8ClampedArray, W: number, x0: number, y0: number, pairs: [number, number][], stil: Stil, bed: number[]) {
  const L = LOOK[stil], SS = 3;
  for (let j = -M; j < TH + M; j++) for (let i = -M; i < TW + M; i++) {
    let rail = 0, hi = 0, low = 0, tie = 0, tie2 = 0, grit = 0;
    for (let v = 0; v < SS; v++) for (let u = 0; u < SS; u++) {
      const x = (i + (u + 0.5) / SS) / TW - 0.5, y = (j + (v + 0.5) / SS) / TH - 0.5;
      let r = false, h = false, t = false, g = false, sh = false, t2 = false;
      for (const [a, b] of pairs) {
        const q = along(x, y, a, b), s = along(x, y - 2 / TH, a, b), k = along(x, y - 1 / TH, a, b);
        if (q) { const e = Math.abs(q[0] - GAUGE); if (e < 0.05) r = true; if (q[0] < 0.4) g = true; if (q[0] < 0.33 && Math.abs((((q[1] + 0.0833) % 0.1667) + 0.1667) % 0.1667 - 0.0833) < 0.036) t = true; }
        if (k) { if (Math.abs(k[0] - GAUGE) < 0.05) h = true; if (k[0] < 0.33 && Math.abs((((k[1] + 0.0833) % 0.1667) + 0.1667) % 0.1667 - 0.0833) < 0.036) t2 = true; }
        if (s && Math.abs(s[0] - GAUGE) < 0.05) sh = true;
      }
      if (r) rail++; if (r && !h) hi++; if (!r && (sh || h)) low++; if (t) tie++; if (t2) tie2++; if (g) grit++;
    }
    const at = ((y0 + j) * W + x0 + i) * 4, set = (c: number[], a = L.a) => { out[at] = c[0]; out[at + 1] = c[1]; out[at + 2] = c[2]; out[at + 3] = a; };
    if (rail > 3) set(hi > 1 ? L.hi : L.rail); else if (low > 4) set(L.low); else if (tie > 4) set(L.tie); else if (tie2 > 4) set(L.tie2);
    else if (L.bed && grit > 4) { const n = ((i * 7 + j * 13 + ((i * j) % 5)) % 6 + 6) % 6; if (grit === 9 || (i + j) % 2) set(bed.map((c) => c + (n === 0 ? -26 : n === 1 ? 16 : 0))); }
  }
}
/** Strip of ready pieces: masks 1 to 15 for every style. */
export class Gleise {
  constructor(private r: Renderer) {}
  setBed(hex: string) {
    const styles = Object.keys(LOOK) as Stil[], W = PW * 16, img = new ImageData(W, PH * styles.length);
    styles.forEach((s, row) => { for (let m = 1; m < 16; m++) maleGleis(img.data, W, m * PW + M, row * PH + M, paare(m), s, rgb(hex)); });
    this.r.setImage('gleise', img);
  }
  /** `x, y` is the middle of the cell. */
  draw(mask: number, x: number, y: number, stil: Stil = 'gleis', o: { alpha?: number; pop?: number; flash?: number } = {}) {
    if (!mask) return;
    const row = (['gleis', 'alt', 'hell', 'matt'] as Stil[]).indexOf(stil), s = o.pop ?? 1;
    this.r.image('gleise', mask * PW, row * PH, PW, PH, Math.round(x - (PW / 2) * s), Math.round(y - (PH / 2) * s), { sx: s, sy: s, alpha: o.alpha ?? 1, flash: o.flash ?? 0 });
  }
}
