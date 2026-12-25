import { Rng } from '@kit/math';
import { sheet } from './art';

type G = CanvasRenderingContext2D;
/** A sheet of paper that folds up from `foot`. */
export interface Layer { img: HTMLCanvasElement; foot: number }
export interface Theme { name: string; mote: 'blatt' | 'dampf' | 'gischt' | 'glimm' | 'konfetti' | 'staub' | 'schnee' | 'stern'; motes: string[]; edge: string }
export const THEMES: Theme[] = [
  { name: 'Wiese', mote: 'blatt', motes: ['#ffffff', '#ffc2d6'], edge: '#5d9a4c' }, { name: 'Küche', mote: 'dampf', motes: ['#ffffff', '#fff0dc'], edge: '#c9705c' },
  { name: 'Hafen', mote: 'gischt', motes: ['#ffffff', '#d6f3ff'], edge: '#a5703f' }, { name: 'Nachtwald', mote: 'glimm', motes: ['#ffe98a', '#c9ff9a'], edge: '#28505c' },
  { name: 'Jahrmarkt', mote: 'konfetti', motes: ['#ff8fa8', '#ffe066', '#8fd9e8', '#c9a5f0'], edge: '#b5604a' }, { name: 'Burg', mote: 'staub', motes: ['#ffffff', '#fff0c0'], edge: '#7f7596' },
  { name: 'Schnee', mote: 'schnee', motes: ['#ffffff'], edge: '#8fb5d9' }, { name: 'Traum', mote: 'stern', motes: ['#fff3b0', '#ffffff', '#ffd0ea'], edge: '#b58fd9' }, { name: 'Anhang', mote: 'staub', motes: ['#c9a873', '#e0c492'], edge: '#a07a4c' },
];

const { sin, cos, PI, round, floor, abs, max, min } = Math;
const box = (g: G, x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(round(x), round(y), round(w), round(h)); };
/** Filled per column, so everything stays in whole pixels. */
const disc = (g: G, x: number, y: number, r: number, c: string, ry = r) => { g.fillStyle = c; for (let i = -floor(r); i <= r; i++) { const h = round(ry * Math.sqrt(max(0, 1 - (i / (r + 0.4)) ** 2))); if (h) g.fillRect(round(x + i), round(y - h), 1, h * 2); } };
const poly = (g: G, pts: [number, number][], c: string) => {
  g.fillStyle = c; const ys = pts.map((p) => p[1]);
  for (let y = floor(min(...ys)); y <= max(...ys); y++) { const xs: number[] = []; pts.forEach(([x0, y0], i) => { const [x1, y1] = pts[(i + 1) % pts.length], Y = y + 0.5; if ((y0 <= Y) !== (y1 <= Y)) xs.push(x0 + ((Y - y0) / (y1 - y0)) * (x1 - x0)); }); xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) g.fillRect(round(xs[i]), y, round(xs[i + 1]) - round(xs[i]), 1); }
};
const sky = (g: G, w: number, h: number, a: string[]) => { const n = a.length, b = h / n; for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const v = y / b + (((x / 2) % 2) * 0.5 + ((y / 2) % 2) * 0.25 - 0.4) * 0.55; box(g, x, y, 2, 2, a[max(0, min(n - 1, floor(v)))]); } };
const cloud = (g: G, x: number, y: number, s: number, c = '#ffffff', d = '#dcebf5') => { for (const [q, o] of [[d, 2], [c, 0]] as const) { disc(g, x, y + o, 9 * s, q); disc(g, x - 11 * s, y + 3 * s + o, 6 * s, q); disc(g, x + 11 * s, y + 2 * s + o, 7 * s, q); box(g, x - 15 * s, y + 4 * s + o, 31 * s, 5 * s, q); } };
/** Land up to the edge `f`, with a light rim, a dark foot and some grain. */
function land(g: G, w: number, h: number, f: (x: number) => number, c: string, light: string, dark: string, rng: Rng, grain = 0.02) {
  for (let x = 0; x < w; x++) { const y = round(f(x)); box(g, x, y - 1, 1, 1, '#fffaf0'); box(g, x, y, 1, h - y, c); box(g, x, y, 1, 2, light); }
  for (let i = 0; i < w * h * grain; i++) { const x = rng.int(0, w), y = rng.int(0, h); if (y > f(x) + 5) box(g, x, y, rng.int(1, 3), 1, rng.chance(0.5) ? light : dark); }
}
const tree = (g: G, x: number, y: number, s: number, c: string, l: string, t = '#8a5a44') => { box(g, x - 2 * s, y - 12 * s, 4 * s, 12 * s, t); for (const [a, b, r] of [[0, -21, 11], [-8, -15, 7], [8, -15, 7]]) disc(g, x + a * s, y + b * s, r * s, c); disc(g, x - 3 * s, y - 25 * s, 5 * s, l); };
const pine = (g: G, x: number, y: number, s: number, c: string, l: string, snow = false) => { box(g, x - 1, y - 5 * s, 3, 5 * s, '#6b4a44'); for (let i = 0; i < 3; i++) { const b = y - 4 * s - i * 8 * s, r = (11 - i * 2.6) * s; poly(g, [[x - r, b], [x + r, b], [x, b - 13 * s]], c); poly(g, [[x - r, b], [x - r * 0.2, b], [x, b - 13 * s]], l); if (snow) poly(g, [[x - r * 0.5, b - 6 * s], [x + r * 0.5, b - 6 * s], [x, b - 13 * s]], '#ffffff'); } };
const flower = (g: G, x: number, y: number, c: string) => { box(g, x, y - 5, 1, 5, '#4f9a4a'); box(g, x - 1, y - 7, 3, 3, c); box(g, x, y - 6, 1, 1, '#ffd24d'); };
const starry = (g: G, x: number, y: number, r: number, c: string) => { box(g, x - r, y, r * 2 + 1, 1, c); box(g, x, y - r, 1, r * 2 + 1, c); if (r > 1) box(g, x - 1, y - 1, 3, 3, c); };

/**
 * Backdrop for one page. `far` is where the wishers stand, `rows` are the feet of the things.
 * The first layer is the paper at the back, it never folds.
 */
export function scenery(theme: number, w: number, h: number, far: number, rows: number[]): Layer[] {
  const rng = new Rng(theme * 97 + 5), out: Layer[] = [];
  const layer = (foot: number, draw: (g: G) => void, shadow = true) => {
    const [c, g] = sheet(w, h), [o, q] = sheet(w, h); draw(g);
    // Every sheet throws a soft shadow on the one behind it.
    if (shadow) { q.drawImage(c, 0, -3); q.globalCompositeOperation = 'source-in'; q.fillStyle = 'rgba(58,32,70,0.17)'; q.fillRect(0, 0, w, h); q.globalCompositeOperation = 'source-over'; }
    q.drawImage(c, 0, 0); out.push({ img: o, foot });
  };
  const wave = (y: number, a: number, k: number, p: number) => (x: number) => y + sin(x * k + p) * a + sin(x * k * 2.3 + p * 2) * a * 0.4;
  const g1 = rows[0] - 14, g2 = rows.length > 1 ? rows[1] - 14 : rows[0] + 6, mid = far - 9, S = max(1, min(1.6, w / 240));
  const grounds = (c: [string, string, string], d: [string, string, string], deco?: (g: G, y: (x: number) => number, front: boolean) => void, amp = 2.5) => [[g1, c, 0], [g2, d, 2]].forEach(([y, k, p]) => { const f = wave(y as number, amp, 0.03, p as number), [a, b, e] = k as string[]; layer(h, (g) => { land(g, w, h, f, a, b, e, rng); deco?.(g, f, p === 2); }); });
  const spread = (n: number, f: (x: number, i: number) => void) => { for (let i = 0; i < n; i++) f(((i + 0.5 + rng.range(-0.3, 0.3)) * w) / n, i); };

  switch (theme) {
    case 0: {
      layer(0, (g) => { sky(g, w, h, ['#a5def0', '#b5e4f0', '#c9ecee', '#e0f3e6', '#f7f6d9']); disc(g, w * 0.82, far * 0.34, 13 * S, '#fff0b0'); disc(g, w * 0.82, far * 0.34, 10 * S, '#ffe070'); cloud(g, w * 0.2, far * 0.25, S); cloud(g, w * 0.55, far * 0.5, S * 0.7); }, false);
      const a = wave(mid - 16, 7, 0.022, 1), b = wave(mid, 3, 0.03, 4);
      layer(h, (g) => { land(g, w, h, a, '#b5dfa5', '#cdebba', '#a0d08f', rng); spread(5, (x) => tree(g, x, a(x) + 2, 0.6 * S, '#8fc983', '#a9d99a', '#a98a74')); });
      layer(h, (g) => { tree(g, w * 0.06, b(w * 0.06) + 3, S * 1.15, '#6fb562', '#8fcb7a'); tree(g, w * 0.96, b(w * 0.96) + 3, S, '#6fb562', '#8fcb7a'); land(g, w, h, b, '#9ad586', '#b5e39c', '#82c274', rng); });
      grounds(['#8bcb6f', '#a8dc85', '#74b85c'], ['#78bd5e', '#97d077', '#64a84f'], (g, y) => spread(9, (x, i) => flower(g, x, y(x) + rng.int(3, 26), ['#ffffff', '#ff9fb8', '#ffd766', '#c9a5f0'][i % 4]))); break;
    }
    case 1: {
      layer(0, (g) => { box(g, 0, 0, w, h, '#ffe4c4'); for (let x = 0; x < w; x += 22) { box(g, x, 0, 11, h, '#ffdab0'); for (let y = 8 + ((x / 22) % 2) * 10; y < h; y += 20) { disc(g, x + 5, y, 2, '#f7b98f'); box(g, x + 5, y + 2, 1, 4, '#9ac78a'); } } box(g, w * 0.36, 8, w * 0.28, far * 0.5, '#fffaf0'); box(g, w * 0.36 + 3, 11, w * 0.28 - 6, far * 0.5 - 6, '#a9e0f2'); cloud(g, w * 0.5, far * 0.26, 0.6); box(g, w * 0.5 - 1, 8, 3, far * 0.5, '#fffaf0'); }, false);
      layer(h, (g) => { const y = round(far * 0.36); for (const x0 of [-6, w * 0.7]) { box(g, x0, y - 1, w * 0.32, 1, '#fffaf0'); box(g, x0, y, w * 0.32, 4, '#b5764f'); box(g, x0, y + 4, w * 0.32, 2, '#8f5640'); for (let i = 0; i < 4; i++) { const x = x0 + 10 + i * w * 0.072; box(g, x, y - 12 - (i % 2) * 4, 9, 12 + (i % 2) * 4, ['#e8586a', '#6fb3b8', '#ffcb4d', '#8f7fc0'][i]); box(g, x, y - 12 - (i % 2) * 4, 3, 12 + (i % 2) * 4, 'rgba(255,255,255,.3)'); box(g, x - 1, y - 14 - (i % 2) * 4, 11, 2, '#fffaf0'); } } });
      layer(h, (g) => { box(g, 0, mid - 1, w, 1, '#fffaf0'); box(g, 0, mid, w, 5, '#d98f62'); box(g, 0, mid + 5, w, h, '#f7cba0'); for (let y = mid + 8, r = 0; y < h; y += 11, r++) for (let x = (r % 2) * -8; x < w; x += 16) { box(g, x, y, 15, 10, r % 2 ? '#fbe3c4' : '#f9d9b5'); box(g, x, y, 15, 1, '#fff4e0'); } });
      [g1, g2].forEach((y, i) => layer(h, (g) => { const f = (x: number) => y + abs(((x + i * 9) % 18) - 9) * 0.5; for (let x = 0; x < w; x++) { const t = round(f(x)); box(g, x, t - 1, 1, 1, '#fffaf0'); box(g, x, t, 1, h, floor((x + i * 6) / 12) % 2 ? '#f59a9a' : '#fff4ea'); for (let k = 0; k * 12 < h; k += 2) { box(g, x, max(t, y + 6 + k * 12), 1, 12, floor((x + i * 6) / 12) % 2 ? '#e87a80' : '#f7b3b0'); } } })); break;
    }
    case 2: {
      layer(0, (g) => { sky(g, w, h, ['#8fd3ec', '#a2dcef', '#b9e6f0', '#d3eff0', '#fbf0d5']); cloud(g, w * 0.25, far * 0.25, S); cloud(g, w * 0.7, far * 0.4, S * 0.7); for (const [x, y] of [[0.45, 0.2], [0.52, 0.28]]) { box(g, w * x, far * y, 4, 1, '#ffffff'); box(g, w * x + 5, far * y, 4, 1, '#ffffff'); box(g, w * x + 4, far * y + 1, 1, 1, '#ffffff'); } }, false);
      layer(h, (g) => { const y = mid - 14; poly(g, [[w * 0.86, y], [w * 0.98, y], [w * 0.955, y - 44 * S], [w * 0.885, y - 44 * S]], '#fffaf0'); for (let i = 0; i < 3; i++) poly(g, [[w * (0.862 + i * 0.006), y - 6 - i * 15 * S], [w * (0.978 - i * 0.006), y - 6 - i * 15 * S], [w * (0.975 - i * 0.006), y - 13 * S - i * 15 * S], [w * (0.865 + i * 0.006), y - 13 * S - i * 15 * S]], '#ee7480'); box(g, w * 0.89, y - 53 * S, w * 0.06, 9 * S, '#ffe58a'); poly(g, [[w * 0.875, y - 53 * S], [w * 0.965, y - 53 * S], [w * 0.92, y - 62 * S]], '#e8586a'); const b = wave(y, 1.5, 0.12, 0); land(g, w, h, b, '#6fc0e4', '#a9def2', '#5fb0d8', rng, 0.03); for (const [x, s] of [[0.15, 1], [0.5, 0.7]]) { poly(g, [[w * x - 12 * s, y - 2], [w * x + 12 * s, y - 2], [w * x + 8 * s, y + 5 * s], [w * x - 8 * s, y + 5 * s]], '#b5603f'); poly(g, [[w * x, y - 4], [w * x, y - 24 * s], [w * x + 11 * s, y - 4]], '#fffaf0'); poly(g, [[w * x - 2, y - 4], [w * x - 2, y - 19 * s], [w * x - 9 * s, y - 4]], '#ffd9a0'); } });
      layer(h, (g) => land(g, w, h, wave(mid, 2.5, 0.16, 2), '#4fa8d6', '#8fd4ee', '#4398c6', rng, 0.03));
      [g1, g2].forEach((y, i) => layer(h, (g) => { box(g, 0, y - 1, w, 1, '#fffaf0'); box(g, 0, y, w, h, i ? '#cf9c66' : '#c08c5a'); for (let k = 0; y + k * 9 < h; k++) { box(g, 0, y + k * 9, w, 1, i ? '#e5bb86' : '#d9aa74'); box(g, 0, y + k * 9 + 8, w, 1, '#94643f'); for (let x = (k * 37 + i * 20) % 60; x < w; x += 60) { box(g, x, y + k * 9 + 1, 1, 7, '#94643f'); box(g, x + 3, y + k * 9 + 4, 1, 1, '#7a4f38'); } } if (!i) for (const x of [0.03, 0.97]) { box(g, w * x - 4, y - 14, 8, 16, '#94643f'); box(g, w * x - 4, y - 16, 8, 3, '#e5bb86'); box(g, w * x - 5, y - 9, 10, 3, '#fff0d0'); } })); break;
    }
    case 3: {
      layer(0, (g) => { sky(g, w, h, ['#2f2d63', '#38366f', '#45437f', '#575591', '#6f6aa5']); for (let i = 0; i < 34; i++) starry(g, rng.int(0, w), rng.int(0, far), rng.chance(0.15) ? 2 : 0, rng.chance(0.5) ? '#ffeeb0' : '#d9d6ff'); disc(g, w * 0.2, far * 0.32, 15 * S, '#5a5894'); disc(g, w * 0.2, far * 0.32, 12 * S, '#fff0c0'); disc(g, w * 0.2 + 5, far * 0.29, 10 * S, '#4a4885'); }, false);
      const a = wave(mid - 14, 4, 0.03, 1), b = wave(mid, 3, 0.03, 4);
      layer(h, (g) => { spread(9, (x) => pine(g, x, a(x) + 4, S * rng.range(0.8, 1.15), '#4a4f8a', '#565c9a')); land(g, w, h, a, '#4a4f8a', '#5d63a0', '#424680', rng); });
      layer(h, (g) => { spread(5, (x, i) => i !== 2 && pine(g, x, b(x) + 3, S * 1.2, '#37587c', '#42688c')); land(g, w, h, b, '#3f6a86', '#5486a0', '#365c78', rng); });
      grounds(['#3f7a78', '#5a9c8f', '#356a6c'], ['#36696c', '#4f8c84', '#2d5a60'], (g, y) => spread(5, (x) => { const v = y(x) + rng.int(6, 24); box(g, x, v - 4, 2, 4, '#e6dcff'); box(g, x - 2, v - 7, 6, 3, '#8fe0d0'); box(g, x - 1, v - 8, 4, 1, '#c9fff0'); })); break;
    }
    case 4: {
      layer(0, (g) => { sky(g, w, h, ['#f79fb0', '#fbb2b0', '#fdc6ae', '#fedbb0', '#fff0c4']); cloud(g, w * 0.7, far * 0.3, S * 0.8, '#ffe3dc', '#f7bdbb'); }, false);
      layer(h, (g) => { const x = w * 0.27, y = mid - 40 * S, r = 30 * S; poly(g, [[x - 18 * S, mid + 4], [x - 14 * S, mid + 4], [x + 1, y], [x - 1, y]], '#a55a72'); poly(g, [[x + 18 * S, mid + 4], [x + 14 * S, mid + 4], [x - 1, y], [x + 1, y]], '#a55a72'); for (let i = 0; i < 90; i++) { const t = (i / 90) * PI * 2; box(g, x + cos(t) * r, y + sin(t) * r, 2, 2, '#c9708a'); } for (let i = 0; i < 8; i++) { const t = (i / 8) * PI * 2; for (let q = 2; q < r; q += 1) box(g, x + cos(t) * q, y + sin(t) * q, 1, 1, '#d98a9c'); disc(g, x + cos(t) * r, y + sin(t) * r + 3, 5 * S, ['#ffe066', '#8fd9e8', '#c9a5f0', '#fffaf0'][i % 4]); } disc(g, x, y, 4 * S, '#ffe066'); });
      layer(h, (g) => { const tent = (x: number, s: number, c: string) => { const t = mid + 3; for (let i = 0; i < 6; i++) { poly(g, [[x + (i / 6 - 0.5) * 50 * s, t - 16 * s], [x + ((i + 1) / 6 - 0.5) * 50 * s, t - 16 * s], [x, t - 42 * s]], i % 2 ? '#fffaf0' : c); box(g, x + (i / 6 - 0.45) * 44 * s, t - 16 * s, 7.4 * s, 18 * s, i % 2 ? '#fff0e0' : c); } box(g, x, t - 52 * s, 1, 10 * s, '#8a4a5c'); poly(g, [[x + 1, t - 52 * s], [x + 9 * s, t - 49 * s], [x + 1, t - 46 * s]], '#ffe066'); }; tent(w * 0.62, S, '#ee6f80'); tent(w * 0.9, S * 0.85, '#6fb8c9'); land(g, w, h, wave(mid, 2, 0.03, 3), '#f2b07c', '#fbc896', '#e39c68', rng); });
      layer(0, (g) => { for (let x = 0; x < w; x++) { const y = 9 + sin((x / w) * PI * 3) ** 2 * 9; box(g, x, y, 1, 1, '#a55a72'); if (x % 13 === 6) { box(g, x - 1, y + 1, 3, 4, ['#ffe066', '#fffaf0', '#8fd9e8', '#ff8fa8'][floor(x / 13) % 4]); } } }, false);
      grounds(['#e89f6c', '#f7bd8c', '#d68b5a'], ['#dc8f60', '#f0ae7e', '#c97c4f'], (g, y) => spread(10, (x, i) => box(g, x, y(x) + rng.int(4, 30), 3, 2, ['#ff8fa8', '#ffe066', '#8fd9e8', '#fffaf0'][i % 4]))); break;
    }
    case 5: {
      layer(0, (g) => { sky(g, w, h, ['#b5c9f0', '#c5d3f3', '#d6ddf5', '#e8e6f2', '#fbeedd']); cloud(g, w * 0.5, far * 0.2, S * 0.8, '#ffffff', '#d3dbf0'); }, false);
      layer(h, (g) => { const b = mid - 8, t = (x: number, W: number, H: number, c: string, roof: string) => { box(g, x - W / 2, b - H, W, H + 20, c); box(g, x - W / 2, b - H, 2, H + 20, '#d6cce6'); poly(g, [[x - W / 2 - 3, b - H], [x + W / 2 + 3, b - H], [x, b - H - W * 1.1]], roof); box(g, x - 1, b - H + 6, 3, 6, '#7f7596'); }; box(g, w * 0.2, b - 20 * S, w * 0.6, 50, '#bdb2d3'); for (let x = w * 0.2; x < w * 0.8; x += 10) box(g, x, b - 20 * S - 5, 6, 5, '#bdb2d3'); t(w * 0.2, 18 * S, 34 * S, '#b2a6cb', '#8f7fc9'); t(w * 0.8, 18 * S, 34 * S, '#b2a6cb', '#8f7fc9'); t(w * 0.5, 22 * S, 42 * S, '#c4badb', '#e07f92'); });
      layer(h, (g) => { for (let x = 0; x < w; x += 18) { box(g, x, mid - 7, 11, 8, '#a89cbf'); box(g, x, mid - 8, 11, 1, '#fffaf0'); } box(g, 0, mid, w, h, '#a89cbf'); for (let y = mid + 2, r = 0; y < h; y += 9, r++) for (let x = (r % 2) * -9; x < w; x += 18) { box(g, x, y, 17, 8, (x * 7 + r * 13) % 5 ? '#b2a6c9' : '#beb3d3'); box(g, x, y, 17, 1, '#cbc1de'); } for (const x of [0.04, 0.96]) { box(g, w * x - 7, mid - 34, 14, 30, '#e8586a'); poly(g, [[w * x - 7, mid - 4], [w * x + 7, mid - 4], [w * x + 7, mid + 4], [w * x, mid - 2], [w * x - 7, mid + 4]], '#e8586a'); box(g, w * x - 3, mid - 24, 7, 7, '#ffd766'); box(g, w * x - 9, mid - 36, 18, 3, '#ffd766'); } });
      [g1, g2].forEach((y, i) => layer(h, (g) => { box(g, 0, y - 1, w, 1, '#fffaf0'); box(g, 0, y, w, h, '#8a7fa3'); for (let k = 0, v = y; v < h; k++, v += 12) for (let x = -((k * 17 + i * 9) % 34); x < w; x += 34) { box(g, x + 1, v + 1, 32, 10, (k + floor(x / 34)) % 3 ? '#9a8fb3' : '#a599bd'); box(g, x + 1, v + 1, 32, 1, '#b8add0'); } if (!i) { box(g, w * 0.3, y, w * 0.4, h, '#d95f72'); box(g, w * 0.3 + 3, y, 2, h, '#ffd766'); box(g, w * 0.7 - 5, y, 2, h, '#ffd766'); } else { box(g, w * 0.3, y, w * 0.4, h, '#d95f72'); box(g, w * 0.3 + 3, y, 2, h, '#ffd766'); box(g, w * 0.7 - 5, y, 2, h, '#ffd766'); box(g, w * 0.3, y, w * 0.4, 2, '#ee8291'); } })); break;
    }
    case 6: {
      layer(0, (g) => { sky(g, w, h, ['#a9d3f5', '#bcdef7', '#cfe8f9', '#e0f1fa', '#f5f4fb']); disc(g, w * 0.78, far * 0.28, 10 * S, '#fff5d0'); }, false);
      layer(h, (g) => { for (const [x, H, W, c, d] of [[0.2, 62, 60, '#a9b8dd', '#98a8d1'], [0.78, 50, 56, '#b3c1e3', '#a2b1d8'], [0.5, 78, 70, '#9eaed8', '#8d9dcb']] as const) { const b = mid + 8, t = b - H * S; poly(g, [[w * x - W * S, b], [w * x + W * S, b], [w * x, t]], c); poly(g, [[w * x, t], [w * x + W * S, b], [w * x + 8 * S, b]], d); poly(g, [[w * x, t], [w * x + W * S * 0.32, t + H * S * 0.32], [w * x + 8 * S, t + H * S * 0.26], [w * x, t + H * S * 0.36], [w * x - 8 * S, t + H * S * 0.26], [w * x - W * S * 0.32, t + H * S * 0.32]], '#ffffff'); } });
      const b = wave(mid, 4, 0.028, 4); layer(h, (g) => { spread(5, (x, i) => i !== 2 && pine(g, x, b(x) + 4, S * 1.1, '#6a9aa5', '#7fb0b5', true)); land(g, w, h, b, '#e3effb', '#ffffff', '#cfe0f3', rng); });
      grounds(['#d3e4f7', '#f7fbff', '#bdd4ee'], ['#c5daf2', '#eef6ff', '#adc8e6'], undefined, 3.5); break;
    }
    case 7: {
      layer(0, (g) => { sky(g, w, h, ['#b59ae6', '#c6a8ea', '#d9b8ee', '#ecc9ee', '#ffdfe8']); for (let i = 0; i < 26; i++) starry(g, rng.int(0, w), rng.int(0, far), rng.int(0, 3), '#fff6d0'); disc(g, w * 0.8, far * 0.3, 14 * S, '#fff0c0'); disc(g, w * 0.8 - 5, far * 0.27, 12 * S, '#c6a8ea'); }, false);
      const puff = (y: number, c: string, l: string, r: number, p: number) => layer(h, (g) => { for (let pass = 0; pass < 2; pass++) for (let x = -r + p, i = 0; x < w + r; x += r * 1.3, i++) disc(g, x, y + r * 0.7 + (i % 3) * 3 + pass * 2, r * (1 + (i % 2) * 0.2) - pass, pass ? c : '#fffaff'); box(g, 0, y + r, w, h, c); for (let i = 0; i < 26; i++) box(g, rng.int(0, w), rng.int(y + r, h), 4, 1, l); });
      layer(h, (g) => { for (const [x, y, c] of [[0.12, 0.55, '#ff9fc4'], [0.34, 0.3, '#8fd9e8'], [0.6, 0.55, '#ffe08a']] as const) { const X = w * x, Y = far * y; box(g, X - 7, Y - 7, 14, 14, '#fffaf0'); box(g, X - 6, Y - 6, 12, 12, c); box(g, X - 3, Y - 4, 2, 8, '#fffaf0'); box(g, X + 1, Y - 4, 2, 8, '#fffaf0'); box(g, X - 3, Y - 1, 6, 2, '#fffaf0'); } });
      puff(mid - 14, '#e2c5f2', '#efd8f8', 15 * S, 4); puff(mid - 2, '#d6b3ee', '#e6caf6', 13 * S, 9); puff(g1 - 3, '#f2d3ee', '#fbe6f6', 14 * S, 0); puff(g2 - 3, '#e6c0ea', '#f3d6f3', 14 * S, 11); break;
    }
    default: {
      layer(0, (g) => { box(g, 0, 0, w, h, '#f5e4bd'); for (let i = 0; i < w * h * 0.012; i++) box(g, rng.int(0, w), rng.int(0, h), rng.int(1, 4), 1, rng.chance(0.5) ? '#ecd5a5' : '#faeccc'); for (let y = 12; y < far; y += 8) for (let x = 10; x < w - 14; ) { const l = rng.int(5, 22); if (rng.chance(0.86)) box(g, x, y, min(l, w - 12 - x), 2, '#dcc08c'); x += l + 4; } }, false);
      layer(h, (g) => { let x = -4; while (x < w) { const W = rng.int(8, 16), H = rng.int(26, 46) * S; const c = rng.pick(['#c9705c', '#7f9fb8', '#d9a34f', '#8f7aa8', '#7fa57a']); box(g, x, mid - H, W, H + 30, c); box(g, x, mid - H, 2, H + 30, 'rgba(255,255,255,.25)'); box(g, x + 2, mid - H + 5, W - 4, 2, '#fff0d0'); box(g, x + 2, mid - 8, W - 4, 1, '#fff0d0'); box(g, x, mid - H - 1, W, 1, '#fffaf0'); x += W + (rng.chance(0.15) ? 8 : 0); } });
      [mid, g1, g2].forEach((y, i) => layer(h, (g) => { const c = ['#c08c5a', '#fbeccb', '#f0dbab'][i]; box(g, 0, y - 1, w, 1, '#fffaf0'); box(g, 0, y, w, h, c); if (!i) { box(g, 0, y, w, 2, '#d9aa74'); box(g, 0, y + 6, w, 1, '#94643f'); } else for (let v = y + 6; v < h; v += 8) box(g, 0, v, w, 1, i === 1 ? '#bcd0dc' : '#b3c4cc'); if (i) box(g, w * 0.09, y, 1, h, '#eba0a0'); }));
    }
  }
  return out;
}
