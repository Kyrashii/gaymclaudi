import { TH, TW } from './ground';

/** Painted tile markers, one per column of the picture. */
export const MARKS = ['weg', 'ziel', 'flaeche', 'hilfe', 'gefahr', 'pfote', 'droht', 'wahl', 'neu'] as const;
export type Mark = (typeof MARKS)[number];
const LOOK: Record<Mark, { fill: string; line: string; a: number }> = {
  weg: { fill: '#7fe3d6', line: '#e9fffb', a: 0.36 }, ziel: { fill: '#ff7a78', line: '#ffe3d6', a: 0.55 }, flaeche: { fill: '#ffd166', line: '#fff6d6', a: 0.5 }, hilfe: { fill: '#8fe08a', line: '#f0ffe6', a: 0.5 },
  gefahr: { fill: '#f2415e', line: '#ffc2c2', a: 0.44 }, pfote: { fill: '#f08a3c', line: '#ffe3b8', a: 0.4 }, droht: { fill: '#c04a9a', line: '#f0a0d8', a: 0.4 }, wahl: { fill: '#ffffff', line: '#fff3c4', a: 0 }, neu: { fill: '#8a7ad8', line: '#dcd2ff', a: 0.2 },
};
const hex = (s: string) => { const n = parseInt(s.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };

/** Rows 0 and 1 are two steps of an animation, row 2 holds the four stitched edges of the walking area. */
export function paintMarks() {
  const w = TW * MARKS.length, h = TH * 3, color = new ImageData(w, h), normal = new ImageData(w, h);
  const put = (x: number, y: number, c: number[], a: number, glow = 0.8) => { const i = (y * w + x) * 4; color.data.set([c[0], c[1], c[2], a * 255], i); normal.data.set([128, 204, glow * 255, 255], i); };
  MARKS.forEach((m, k) => {
    const l = LOOK[m], fill = hex(l.fill), line = hex(l.line);
    for (let step = 0; step < 2; step++) for (let v = 0; v < TH; v++) for (let u = 0; u < TW; u++) {
      const ex = Math.min(u, TW - 1 - u), ey = Math.min(v, TH - 1 - v), e = Math.min(ex, ey), x = k * TW + u, y = step * TH + v;
      if (m === 'weg') { if (ex > 0 && ey > 0) put(x, y, fill, l.a); continue; }
      if (m === 'wahl') { const d = 1 + step, on = (ex === d && ey >= d && ey < d + 7) || (ey === d && ex >= d && ex < d + 7) || (ex === d + 1 && ey > d && ey < d + 6) || (ey === d + 1 && ex > d && ex < d + 6); if (on) put(x, y, line, 1, 1); continue; }
      if (e < 1 || (ex < 3 && ey < 3 && ex + ey < 4)) continue;
      const rim = e === 1 || (ex + ey === 4 && e < 3), seam = e === 3 && ((ex === 3 ? v : u) + step * 2) % 4 < 2;
      let a = rim ? 0.9 : l.a, c = rim ? line : fill;
      if (m === 'gefahr' && !rim && (u + v + step * 4) % 8 < 4) a = 0.68;
      if (m === 'droht' && !rim) a = (u + v) % 6 < 2 ? 0.55 : 0.22;
      if (m === 'neu' && !rim) a = (u - v + 40 + step * 3) % 6 < 2 ? 0.6 : 0.2;
      if (m === 'pfote') { const px = u - 12.5, py = v - 13; if ((px / 5) ** 2 + ((py - 1) / 4) ** 2 < 1 || [[-6, -4], [-2.2, -7], [2.2, -7], [6, -4]].some(([a2, b]) => (px - a2) ** 2 + (py - b) ** 2 < 4.4)) { c = line; a = 0.85; } }
      if ((m === 'ziel' || m === 'flaeche' || m === 'hilfe') && seam) { c = line; a = 0.85; }
      put(x, y, c, a);
    }
  });
  const line = hex('#eafffb'), dark = hex('#2f8f92');
  for (let v = 0; v < TH; v++) for (let u = 0; u < TW; u++) {
    const seam = (p: number) => p % 6 < 4;
    if (v < 2) put(u, TH * 2 + v, v === 0 ? dark : seam(u + 1) ? line : dark, 0.95);
    if (v > TH - 3) put(TW + u, TH * 2 + v, v === TH - 1 ? dark : seam(u + 1) ? line : dark, 0.95);
    if (u < 2) put(TW * 2 + u, TH * 2 + v, u === 0 ? dark : seam(v) ? line : dark, 0.95);
    if (u > TW - 3) put(TW * 3 + u, TH * 2 + v, u === TW - 1 ? dark : seam(v) ? line : dark, 0.95);
  }
  return { color, normal };
}
