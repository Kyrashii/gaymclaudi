import { hash2 } from '@kit/math';
import type { Atlas } from '@kit';

type Rgb = [number, number, number];
const hex = (h: string): Rgb => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const CHART = { w: 200, h: 270 };

/** Lands as [x, y in percent, size, two colours]. The nearest one wins, the bigger the size the farther it reaches. */
const LANDS: [number, number, number, string, string][] = [
  [34, 90, 24, '#94d67c', '#86ca74'], [8, 96, 12, '#94d67c', '#86ca74'], [32, 68, 14, '#a3dc80', '#94d078'], [56, 74, 12, '#b9dc82', '#abd078'],
  [8, 62, 20, '#5fa472', '#549868'], [16, 44, 12, '#5fa472', '#549868'],
  [92, 88, 40, '#5cb4e6', '#6cc0ec'], [100, 60, 10, '#5cb4e6', '#6cc0ec'], [72, 62, 12, '#f0dca4', '#e8d098'],
  [64, 38, 16, '#d9a37c', '#cd9672'], [90, 38, 16, '#c78f72', '#bb8468'],
  [36, 24, 20, '#edf5ff', '#dfeafa'], [10, 24, 14, '#edf5ff', '#dfeafa'], [60, 8, 12, '#9aa0b8', '#8d93ac'], [28, 3, 14, '#9aa0b8', '#8d93ac'], [92, 10, 18, '#8f8fd8', '#8384cc'],
];
/** Little landmarks: sheet, x and y of its foot in percent, scale. */
const MARKS: [string, number, number, number][] = [
  ['haus-rot', 45, 85, 0.55], ['brunnen', 22, 87, 0.6], ['baum-rosa', 12, 95, 0.7], ['baum-a', 54, 94, 0.7], ['baum-b', 5, 88, 0.7], ['birke', 48, 97, 0.7],
  ['muehle', 43, 68, 0.6], ['baum-a', 57, 78, 0.7], ['busch', 50, 74, 0.8], ['baum-wald', 5, 58, 0.75], ['baum-wald', 14, 63, 0.75], ['tanne', 9, 70, 0.75], ['baum-wald', 5, 78, 0.75], ['tanne', 18, 53, 0.75], ['baum-wald', 8, 47, 0.75], ['riesenpilz', 17, 74, 0.7],
  ['leuchtturm', 86, 61, 0.62], ['boot', 88, 78, 0.8], ['palme', 60, 63, 0.75], ['boot', 66, 95, 0.7],
  ['fels-glut', 80, 44, 0.8], ['hoehle', 80, 37, 0.6], ['baum-herbst', 49, 41, 0.75], ['fels-glut', 93, 47, 0.8], ['kristall', 93, 36, 0.8],
  ['tanne-schnee', 8, 25, 0.75], ['tanne-schnee', 20, 21, 0.75], ['haus-schnee', 23, 31, 0.55], ['tanne-schnee', 52, 28, 0.75], ['tanne-schnee', 10, 35, 0.75],
  ['kahlbaum', 16, 10, 0.75], ['kahlbaum', 72, 12, 0.7], ['spielturm', 56, 12, 0.62], ['sternwarte', 91, 24, 0.5],
];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Paints the valley as a toy map; towns and names go on top as buttons. `way` holds the stops of the road in percent. */
export function paintChart(c: HTMLCanvasElement, atlas: Atlas, way: number[][]) {
  const { w: W, h: H } = CHART, g = c.getContext('2d')!, img = g.createImageData(W, H), colors = LANDS.map((l) => [hex(l[3]), hex(l[4])]);
  c.width = W; c.height = H;
  const own = (x: number, y: number) => { const wx = x + Math.sin(y / 9) * 3 + Math.sin(y / 4 + x / 11) * 1.6, wy = y + Math.sin(x / 11 + 2) * 3 + Math.sin(x / 5) * 1.4; let best = 0, near = 1e9; LANDS.forEach(([lx, ly, r], i) => { const d = Math.hypot(wx - (lx / 100) * W, wy - (ly / 100) * H) / r; if (d < near) { near = d; best = i; } }); return best; };
  const land = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) land[y * W + x] = own(x, y);
  const look = (x: number, y: number) => LANDS[land[Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))]][3];
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
    const a = land[y * W + x], me = LANDS[a][3], edge = me !== look(x, y + 2) || me !== look(x + 1, y), sea = me === '#5cb4e6', patch = Math.sin(x / 13 + y / 21) + Math.sin(y / 9 - x / 17) > 0.5 + BAYER[(x & 3) + (y & 3) * 4] / 24;
    let p = colors[a][patch ? 1 : 0], k = edge ? (sea ? 1.12 : 0.9) : 1; if (sea && (x + (y >> 3) * 7) % 23 < 5 && y % 8 === 0) p = [214, 240, 252]; else if (!sea && hash2(x, y, 6) > 0.985) k = 0.93;
    img.data[i] = p[0] * k; img.data[i + 1] = p[1] * k; img.data[i + 2] = p[2] * k; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // The road: soft bends from town to town, drawn dot by dot to stay in the pixel grid.
  for (const [dy, color, size] of [[1, '#4a2c4a55', 4], [0, '#fff0c8', 3]] as const) {
    g.fillStyle = color;
    for (let i = 0; i + 1 < way.length; i++) { const [ax, ay] = way[i], [bx, by] = way[i + 1], n = Math.hypot(bx - ax, (by - ay) * 1.35) * 1.1; for (let j = 0; j < n; j++) { const k = j / n, bend = Math.sin(k * Math.PI) * 5 * (i % 2 ? 1 : -1); if (j % 4 < 3) g.fillRect(Math.round(((ax + (bx - ax) * k + bend) / 100) * W - size / 2), Math.round(((ay + (by - ay) * k) / 100) * H - size / 2 + dy), size, size); } }
  }
  const j = atlas.json.frames; g.imageSmoothingEnabled = true;
  for (const [name, x, y, z] of [...MARKS].sort((a, b) => a[2] - b[2])) {
    const f = atlas.look(name, 'idle', 0).frame, s = atlas.size(f), w = Math.round(s.w * z), h = Math.round(s.h * z), px = Math.round((x / 100) * W), py = Math.round((y / 100) * H);
    g.fillStyle = '#2b1d3330'; g.beginPath(); g.ellipse(px, py - 1, w * 0.45, 3, 0, 0, 7); g.fill();
    g.drawImage(atlas.color, j[f * 6], j[f * 6 + 1], s.w, s.h, px - (w >> 1), py - h, w, h);
  }
}
