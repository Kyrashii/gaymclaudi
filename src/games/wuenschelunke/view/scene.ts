import type { Look } from './look';

type Col = [number, number, number];
const { abs, floor, hypot, max, min, round, sin, PI } = Math;
const hex = (h: string): Col => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

/**
 * Who lives in the walls: small lit windows, doors, lanterns and shelves on the nearer row of the
 * backdrop. `put` wraps around, `base` is the colour of the row, everything is mixed towards it so that
 * it stays behind the room. The last argument of `put` is the own light, 0..1.
 */
export function furnish(shape: Look['shape'], base: Col, put: (x: number, y: number, c: Col, glow: number) => void) {
  const mix = (a: Col, k: number): Col => [a[0] * k + base[0] * (1 - k), a[1] * k + base[1] * (1 - k), a[2] * k + base[2] * (1 - k)];
  const dot = (x: number, y: number, h: string, k = 0.6, glow = 0) => put(floor(x), floor(y), mix(hex(h), k), glow);
  const rect = (x: number, y: number, w: number, h: number, c: string, k = 0.6, glow = 0) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dot(x + i, y + j, c, k, glow); };
  const disc = (x: number, y: number, r: number, c: string, k = 0.6, glow = 0, flat = 1) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (hypot(i, j / flat) < r + 0.3) dot(x + i, y + j, c, k, glow); };
  /** An arch: `w` wide, its foot at y. */
  const arch = (x: number, y: number, w: number, h: number, f: (i: number, j: number, edge: boolean) => void) => { const r = w / 2; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = i + 0.5 - r, v = h - j - r, d = v > 0 ? hypot(u, v) : abs(u); if (d <= r) f(x - floor(r) + i, y - 1 - j, d > r - 1.3); } };
  const window_ = (x: number, y: number, w = 9, h = 13, warm = '#ffc866') => {
    arch(x, y + 1, w + 4, h + 3, (i, j) => dot(i, j, '#c9a58a', 0.3)); arch(x, y, w, h, (i, j) => { const bar = i === x || j === y - floor(h * 0.45); dot(i, j, bar ? '#6d4a48' : j > y - h * 0.3 ? '#ffe3a0' : warm, bar ? 0.6 : 0.85, bar ? 0.1 : 0.75); });
    rect(x - floor(w / 2) - 2, y, w + 4, 2, '#d8b090', 0.45);
  };
  const flowers = (x: number, y: number, w: number) => { for (let i = 0; i < w; i++) { dot(x + i, y, '#6fbf6a', 0.7); if (i % 2) dot(x + i, y - 1, '#6fbf6a', 0.6); if (i % 3 === 1) { dot(x + i, y - 2, i % 2 ? '#ff9cb8' : '#ffe07a', 0.85, 0.2); dot(x + i + 1, y - 2, i % 2 ? '#ff9cb8' : '#ffe07a', 0.7, 0.2); } } rect(x, y + 1, w, 3, '#a8674a', 0.6); };
  const door = (x: number, y: number, c = '#c8604f', w = 13, h = 20) => {
    arch(x, y, w + 4, h + 2, (i, j) => dot(i, j, '#d8b090', 0.42)); arch(x, y, w, h, (i, j, e) => dot(i, j, e ? '#3a2430' : c, (i - x) % 4 === 0 ? 0.45 : 0.68)); disc(x, y - h + 7, 2, '#ffd884', 0.9, 0.8); dot(x + 4, y - 8, '#ffe07a', 0.95, 0.5); dot(x + 4, y - 7, '#ffe07a', 0.8, 0.3); rect(x - 9, y, 19, 2, '#d8b090', 0.5); rect(x - 11, y + 2, 23, 2, '#d8b090', 0.35);
  };
  const lamp = (x: number, y: number, c = '#ffd27a') => { rect(x, y, 1, 2, '#3a3448', 0.8); rect(x - 1, y + 2, 3, 1, '#3a3448', 0.9); rect(x - 1, y + 3, 3, 3, c, 0.95, 0.95); dot(x, y + 6, c, 0.8, 0.7); for (const [i, j] of [[-2, 4], [2, 4], [-2, 3], [2, 3], [-2, 5], [2, 5]]) dot(x + i, y + j, c, 0.35, 0.3); };
  /** A sagging string with little lamps. */
  const string = (x0: number, y0: number, x1: number, y1: number, sag: number, colors = ['#ffd27a', '#ff9cb8', '#9ee8d0']) => { const n = x1 - x0; for (let i = 0; i <= n; i++) { const u = i / n, y = round(y0 + (y1 - y0) * u + sin(u * PI) * sag); dot(x0 + i, y, '#6f6480', 0.55); if (i % 13 === 7) { const c = colors[floor(i / 13) % colors.length]; rect(x0 + i - 1, y + 1, 2, 3, c, 0.9, 0.85); dot(x0 + i - 2, y + 2, c, 0.3, 0.3); dot(x0 + i + 1, y + 2, c, 0.3, 0.3); } } };
  const shelf = (x: number, y: number, w: number, c = '#b98a68') => { rect(x, y, w, 2, c, 0.55); rect(x, y + 2, w, 1, '#2a2030', 0.4); for (const q of [x + 3, x + w - 5]) for (let i = 0; i < 4; i++) rect(q, y + 3 + i, 3 - floor(i / 2), 1, c, 0.35); };
  const cap = (x: number, y: number, r: number, c: string, glow = 0.1) => { rect(x - 1, y, 3, 5, '#f3dcc0', 0.55, glow); for (let j = 0; j <= r * 0.7; j++) { const w = round(r * Math.sqrt(max(0, 1 - (j / (r * 0.75)) ** 2))); for (let i = -w; i <= w; i++) dot(x + i, y - j, j > r * 0.45 ? '#ffffff' : c, j > r * 0.45 ? 0.45 : 0.65, glow); } dot(x - floor(r / 2), y - 2, '#fff4e0', 0.8, glow); dot(x + 1, y - 3, '#fff4e0', 0.8, glow); };
  const gem = (x: number, y: number, h: number, lean: number, c: string, light: string, up = -1) => { for (let j = 0; j < h; j++) { const w = j < 3 ? 2 : min(3, floor((h - j) / 2)); for (let i = -w; i <= w; i++) dot(x + i + round(j * lean), y + up * j, i < 0 ? light : c, 0.75, i < 0 ? 0.5 : 0.3); } };
  switch (shape) {
    case 'saeulen':
      window_(64, 112); flowers(58, 113, 13); door(64, 240); window_(192, 176, 11, 15); flowers(185, 177, 15); window_(192, 58, 7, 10, '#ffb45e'); window_(64, 30, 7, 10);
      string(80, 88, 176, 96, 20); string(208, 190, 304, 186, 17); shelf(210, 150, 20); rect(214, 144, 5, 6, '#c8604f', 0.55); rect(221, 146, 4, 4, '#6fa8d8', 0.55); disc(217, 142, 2, '#6fbf6a', 0.6);
      break;
    case 'wurzeln': {
      const mid = (c: number, f: number, s: number, y: number) => round(c + sin((y / 256) * PI * 2 * f + c) * s);
      const a = mid(196, 1, 26, 96), b = mid(196, 1, 26, 200), c = mid(40, 1, 22, 150), e = mid(40, 1, 22, 40); disc(a, 90, 8, '#d8b080', 0.35); disc(a, 90, 6, '#ffc866', 0.9, 0.75); rect(a - 6, 90, 13, 1, '#6d4a38', 0.7); rect(a, 84, 1, 13, '#6d4a38', 0.7);
      door(b, 214, '#6f9f4f', 13, 19); lamp(b + 13, 192); disc(c, 146, 7, '#d8b080', 0.35); disc(c, 146, 5, '#ffc866', 0.9, 0.75); rect(c - 5, 146, 11, 1, '#6d4a38', 0.7); rect(c, 141, 1, 11, '#6d4a38', 0.7); disc(e, 40, 4, '#ffb45e', 0.8, 0.7);
      for (const [x, y, r, k] of [[c - 14, 176, 7, '#f0a04a'], [c + 15, 168, 5, '#f0a04a'], [a + 18, 122, 8, '#e8776a'], [a - 17, 132, 5, '#e8776a'], [e + 15, 66, 6, '#e8776a']] as const) cap(x, y, r, k);
      string(c + 12, 118, a - 14, 108, 24, ['#ffd27a', '#c3e873']); for (const [x, l] of [[90, 50], [140, 84], [246, 60]]) { rect(x, 0, 1, l, '#8a7a5a', 0.4); lamp(x, l); }
      break;
    }
    case 'spitzen':
      // An old mine: planks on posts, a rail and lamps.
      for (let x = 0; x < 256; x++) { rect(x, 176, 1, 3, x % 16 ? '#a9764a' : '#5a3a40', 0.5); dot(x, 173, '#c9d2e8', 0.4); if (x % 8 < 2) rect(x, 174, 1, 2, '#c9d2e8', 0.3); } for (const x of [18, 82, 146, 210]) { rect(x, 179, 4, 77, '#a9764a', 0.36); for (let i = 0; i < 12; i++) { rect(x + 4 + i, 190 - i, 2, 1, '#a9764a', 0.4); rect(x - 2 - i, 190 - i, 2, 1, '#a9764a', 0.4); } }
      rect(104, 160, 22, 10, '#8a94b8', 0.55); rect(102, 158, 26, 2, '#c9d2e8', 0.5); disc(109, 171, 2, '#3a3448', 0.9); disc(121, 171, 2, '#3a3448', 0.9); for (const [x, q] of [[108, '#ff9ccc'], [114, '#8ad4fa'], [120, '#ffe07a']] as const) gem(x, 158, 8, 0, q, '#ffffff');
      for (const [x, y, h, l, k] of [[42, 60, 16, 0.3, 0], [50, 62, 11, 0.6, 0], [138, 90, 18, -0.3, 1], [130, 92, 12, -0.6, 1], [226, 52, 15, 0.35, 0], [160, 100, 12, 0.4, 1], [78, 175, 14, -0.2, 0], [86, 175, 9, 0.3, 0], [196, 175, 12, 0.2, 1]] as const) gem(x, y, h, l, k ? '#d060b0' : '#7a6fe0', k ? '#ffb0e0' : '#b8d8ff'); for (const [x, l] of [[60, 130], [186, 124], [244, 140]]) { rect(x, l - 26, 1, 26, '#a9764a', 0.4); lamp(x, l, '#ffc06a'); }
      break;
    case 'kacheln':
      // Portholes: somebody swims behind them.
      for (const [x, s] of [[0, 1], [128, -1]]) { disc(x, 125, 27, '#d9b06a', 0.6); disc(x, 125, 24, '#8a6a3a', 0.4); disc(x, 125, 22, '#4fb0dc', 0.75, 0.3); for (let j = 0; j < 9; j++) for (let i = -20; i <= 20; i++) if (hypot(i, j + 12) < 22) dot(x + i, 137 + j, '#2f86c4', 0.7, 0.2); for (let i = 0; i < 6; i++) { const q = (i * PI) / 3 + 0.5; disc(x + Math.cos(q) * 25.5, 125 + sin(q) * 25.5, 1, '#fff0c0', 0.8); }
        const f = (X: number, Y: number, r: number, c: string) => { disc(X, Y, r, c, 0.9, 0.3, 0.7); for (let i = 0; i < 5; i++) rect(X - s * (r + 1 + i), Y - floor(i / 1.5), 1, 1 + 2 * floor(i / 1.5), c, 0.85, 0.3); dot(X + s * 2, Y - 1, '#1f2a4a', 1); }; f(x - 4, 119, 6, s > 0 ? '#ff9a5a' : '#ff9cb8'); f(x + 8, 134, 4, '#ffe07a'); for (const [i, j] of [[12, 112], [14, 108], [-12, 130]]) disc(x + i, j, 1, '#ffffff', 0.6, 0.3); for (let i = 0; i < 7; i++) rect(x - 14 + i, 116 - i, 2, 1, '#ffffff', 0.7, 0.4); }
      for (const x of [22, 166]) { shelf(x + 2, 214, 52, '#e8f4f0'); rect(x + 7, 199, 8, 15, '#ff9cb8', 0.65); rect(x + 9, 195, 4, 4, '#fff4f8', 0.7); rect(x + 7, 204, 8, 4, '#ffffff', 0.6); rect(x + 18, 203, 9, 11, '#ffd45a', 0.65); rect(x + 20, 200, 5, 3, '#fff4f8', 0.7); rect(x + 34, 206, 12, 8, '#b98ae0', 0.5); rect(x + 36, 204, 8, 2, '#b98ae0', 0.5); disc(x + 40, 210, 2, '#fff4f8', 0.6); }
      for (const [x, c] of [[64, '#ff9cb8'], [192, '#ffd45a']] as const) { rect(x - 12, 40, 24, 2, '#d9b06a', 0.7); for (let j = 0; j < 30; j++) rect(x - 9, 42 + j, 18, 1, j % 10 < 3 ? c : '#ffffff', 0.55); for (let i = 0; i < 18; i += 2) rect(x - 9 + i, 72, 1, 2, '#ffffff', 0.5); }
      break;
    case 'rohre':
      for (const [x, y, r, n] of [[36, 118, 9, 0.6], [170, 40, 11, -0.7], [170, 160, 8, 0.2]]) { disc(x, y, r + 2, '#e0a05a', 0.6); disc(x, y, r, '#fff0d0', 0.62, 0.3); for (let i = 0; i < 7; i++) { const q = PI * (0.8 + i * 0.233); dot(x + Math.cos(q) * (r - 2), y + sin(q) * (r - 2), i > 4 ? '#e2574c' : '#4a3a4c', 0.95); } for (let i = 0; i < r - 2; i++) dot(x + sin(n) * i, y - Math.cos(n) * i, '#e2574c', 1, 0.3); }
      for (const [x, y] of [[214, 176], [112, 214]]) { arch(x, y + 26, 30, 30, (i, j) => dot(i, j, '#c98a5a', 0.4)); arch(x, y + 24, 24, 25, (i, j) => { const bar = (i - x + 12) % 6 === 0; dot(i, j, bar ? '#2a2036' : j > y + 14 ? '#ffd45a' : '#ff8a3a', bar ? 0.9 : 0.85, bar ? 0 : 0.8); }); }
      for (const [x, y] of [[70, 170], [36, 226]]) { disc(x, y, 7, '#e2574c', 0.65); disc(x, y, 4, '#3a2c42', 0.9); rect(x - 6, y, 13, 1, '#e2574c', 0.7); rect(x, y - 6, 1, 13, '#e2574c', 0.7); disc(x, y, 1, '#ffd8a0', 0.8); } string(84, 74, 156, 78, 14, ['#ffb060', '#ffe0a0']); string(186, 84, 290, 78, 18, ['#ffb060', '#ffe0a0']);
      break;
    case 'pilze':
      for (const [c, h, r] of [[46, 150, 40], [130, 90, 28], [205, 190, 46]]) {
        const top = 256 - h; for (let i = -r + 2; i < r - 1; i++) { dot(c + i, top + 3, '#6ff0dc', 0.6, 0.6); if (abs(i) % 5 < 1) rect(c + i, top + 4, 1, 2 + (abs(i) % 3), '#6ff0dc', 0.4, 0.4); }
        const s = r / 40; window_(round(c - 12 * s), top - round(3 * s), round(7 * s) | 1, round(11 * s)); window_(round(c + 10 * s), top - round(3 * s), round(7 * s) | 1, round(11 * s)); for (const [i, j, q] of [[-24, -9, 2], [0, -19, 3], [23, -8, 2], [14, -19, 1], [-13, -18, 1]]) disc(c + i * s, top + j * s, q, '#8ff8e4', 0.75, 0.6);
        door(c, 254, '#5a7ad0', 11, 17); lamp(c + 12, 226, '#8ff8e4');
      }
      string(70, 128, 184, 98, 26, ['#8ff8e4', '#c79bff']); for (const [x, y, r] of [[84, 254, 6], [96, 254, 4], [164, 254, 7], [246, 254, 5]]) cap(x, y - 5, r, '#7a6fe0', 0.35);
      break;
    case 'nacht':
      for (const [c, r, ph] of [[34, 4, 0], [118, 6, 2], [206, 3, 4]]) { const mid = (v: number) => round(c + sin((v / 256) * PI * 2 + ph) * 13); for (const y of [38, 110, 196]) { const x = mid(y) + (y % 4 ? r + 5 : -r - 5); for (const [i, j] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) disc(x + i, y + j, 1, '#ffb0d0', 0.85, 0.35); dot(x, y, '#ffe07a', 1, 0.5); } if (c !== 118) { const x = mid(150) + (c < 100 ? 18 : -18), y = 150; rect(x, y - 14, 1, 8, '#8a7a9a', 0.7); for (let j = 0; j < 7; j++) rect(x - j - 1, y - 7 + j, j * 2 + 3, 1, '#e2705a', 0.75); rect(x - 5, y, 11, 13, '#e8c49a', 0.7); disc(x, y + 5, 2, '#ffd27a', 0.95, 0.8); rect(x - 1, y + 10, 3, 1, '#8a5f48', 0.9); } }
      string(48, 74, 104, 60, 16); string(130, 176, 198, 188, 18);
  }
}
