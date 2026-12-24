import { hash2 } from '@kit/math';

export interface World { name: string; line: string; floor: string; earth: string; post: string; color: string; dust: number }
export const WORLDS: World[] = [
  { name: 'Im Garten', line: 'Bretter und Hüpfpilze', floor: '#7cc25a', earth: '#9a6b4a', post: '#b98a5e', color: '#7cc25a', dust: 0xd9f0a8 },
  { name: 'In der Küche', line: 'Kekse, Kisten und eine Wippe', floor: '#f0c79a', earth: '#c98f72', post: '#e8a0a8', color: '#f59ab0', dust: 0xfff0d8 },
  { name: 'Auf dem Dachboden', line: 'Raupen und dünne Fäden', floor: '#b98a78', earth: '#7a546a', post: '#9a6f86', color: '#b79ae8', dust: 0xe8d8f0 },
  { name: 'Am Teich', line: 'Frösche und Seifenblasen', floor: '#6fc08a', earth: '#5a8a80', post: '#8fae84', color: '#5fc4b0', dust: 0xd8fff0 },
  { name: 'Auf der Windwiese', line: 'Pustefische und Ballons', floor: '#a8d860', earth: '#c0905a', post: '#d8a868', color: '#6fbdf0', dust: 0xffffff },
  { name: 'Im Maulwurfsbau', line: 'Ein Loch führt ins andere', floor: '#b07a50', earth: '#6a4438', post: '#8a5c44', color: '#e8a060', dust: 0xf0d0a8 },
  { name: 'Im ersten Schnee', line: 'Eis, Eis und warme Blätter', floor: '#f2f8ff', earth: '#8fa8d0', post: '#a8b8dc', color: '#a9c8ff', dust: 0xffffff },
];

type G = CanvasRenderingContext2D;
/** Paints the wall as layers of cut paper. Units are those of the box, y up; the canvas ends up with nothing but the given colours. */
export function paintWall(world: number, w: number, h: number, u: number, ox: number, oy: number, lift: number): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true })!;
  const colors: string[] = []; const ink = (s: string) => { if (!colors.includes(s)) colors.push(s); return s; };
  const L = ox - 0.5, R = ox + w / u + 0.5, T = oy + h / u, B = -lift;
  g.setTransform(u, 0, 0, -u, -ox * u, h + oy * u); // The wall stands further back, so it starts a little higher on the screen.
  const sky = (...s: string[]) => s.forEach((col, i) => { g.fillStyle = ink(col); const y1 = i === 0 ? T + 1 : 16.5 - (i * 17) / s.length; g.beginPath(); g.moveTo(L, B - 1); for (let x = L; x <= R; x += 0.4) g.lineTo(x, y1 + Math.sin(x * 0.7 + i * 2) * 0.35); g.lineTo(R, B - 1); g.fill(); });
  const cut = (col: string, edge: string, path: () => void) => { g.save(); g.translate(0.1, -0.13); g.globalAlpha = 1; g.fillStyle = ink(edge); g.beginPath(); path(); g.fill(); g.restore(); g.fillStyle = ink(col); g.beginPath(); path(); g.fill(); };
  const hill = (col: string, edge: string, y: number, a: number, f: number, p: number) => { g.fillStyle = ink(edge); for (const [d, fill] of [[0.13, edge], [0, col]] as const) { g.fillStyle = ink(fill); g.beginPath(); g.moveTo(L, B - 1); for (let x = L; x <= R; x += 0.25) g.lineTo(x, y + d + Math.sin(x * f + p) * a + Math.sin(x * f * 2.3 + p * 2) * a * 0.3); g.lineTo(R, B - 1); g.fill(); } };
  const blob = (x: number, y: number, r: number) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); };
  const cloud = (x: number, y: number, s: number, col = '#ffffff', edge = '#cfe3ea') => cut(col, edge, () => { blob(x, y, s * 0.6); blob(x + s * 0.7, y - s * 0.1, s * 0.45); blob(x - s * 0.7, y - s * 0.12, s * 0.42); blob(x + s * 0.25, y + s * 0.35, s * 0.42); g.rect(x - s * 0.9, y - s * 0.52, s * 1.9, s * 0.4); });
  const line = (col: string, wide: number, pts: [number, number][]) => { g.strokeStyle = ink(col); g.lineWidth = wide; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  const disc = (col: string, x: number, y: number, r: number) => { g.fillStyle = ink(col); g.beginPath(); blob(x, y, r); g.fill(); };
  const rect = (col: string, x: number, y: number, ww: number, hh: number) => { g.fillStyle = ink(col); g.fillRect(x, y, ww, hh); };
  const round = (x: number, y: number, ww: number, hh: number, r: number) => g.roundRect(x, y, ww, hh, r);
  const many = (n: number, f: (x: number, r: number, i: number) => void) => { for (let i = Math.floor(L / n); i <= R / n; i++) f(i * n, hash2(i, world, 7), i); };

  if (world === 0) {
    sky('#c8ecdf', '#d6f1dc', '#e6f5d8', '#f4f6d4'); disc('#fff3b8', 9.4, 13.2, 1.9); disc('#ffe58a', 9.4, 13.2, 1.45);
    cloud(2.6, 14, 1.3, '#ffffff', '#bfe0d6'); cloud(6.4, 11.4, 0.9, '#ffffff', '#bfe0d6'); cloud(-3, 12, 1.4, '#ffffff', '#bfe0d6'); cloud(15.5, 14, 1.5, '#ffffff', '#bfe0d6');
    hill('#bfe0b0', '#d4ecc0', 6.2, 0.9, 0.45, 1); hill('#a9d498', '#c2e4ac', 4.2, 0.7, 0.6, 3.4);
    many(3.4, (x, r) => { if (r < 0.4) return; cut('#94c78c', '#a9d498', () => { blob(x, 5.1 + r, 0.8); blob(x + 0.6, 4.7 + r, 0.6); blob(x - 0.6, 4.6 + r, 0.6); }); rect('#b99a78', x - 0.1, 3.4, 0.22, 1.2 + r * 0.4); });
    many(0.95, (x) => { cut('#fbf3e0', '#d8cfae', () => { g.moveTo(x, B - 1); g.lineTo(x, 1.9); g.lineTo(x + 0.3, 2.3); g.lineTo(x + 0.6, 1.9); g.lineTo(x + 0.6, B - 1); }); }); rect('#e9dfc2', L, 0.9, R - L, 0.26);
    many(2.3, (x, r) => { const y = 2.6 + r * 1.3; line('#8fbf7a', 0.13, [[x, 0], [x + 0.1, y]]); for (let i = 0; i < 9; i++) disc('#ffd76a', x + 0.1 + Math.cos(i * 0.7) * 0.4, y + Math.sin(i * 0.7) * 0.4, 0.19); disc('#c79a62', x + 0.1, y, 0.3); });
  } else if (world === 1) {
    rect('#fdeede', L, B - 1, R - L, 40); for (let x = Math.floor(L); x < R; x += 2) rect('#fbe3d2', x, B - 1, 1, 40); for (let y = 4; y < T; y += 2) many(2, (x) => { disc('#f7cfc4', x + (y % 4 ? 0.5 : 1.5), y + 0.5, 0.14); });
    cut('#ffffff', '#e8c4b4', () => round(6.6, 8.6, 4.2, 5, 0.3)); rect('#c8ecf4', 6.95, 8.95, 3.5, 4.3); disc('#ffffff', 7.8, 11.6, 0.5); disc('#ffffff', 8.5, 11.8, 0.65); disc('#b8dca0', 7.6, 8.6, 1.2); disc('#a8d08e', 9.6, 8.3, 1.4); rect('#fdeede', 6.6, 6.5, 4.4, 2.1); rect('#ffffff', 8.6, 8.95, 0.2, 4.3); rect('#ffffff', 6.95, 11, 3.5, 0.2); cut('#ffffff', '#e8c4b4', () => round(6.3, 8.35, 4.8, 0.4, 0.1));
    cut('#f4a8b0', '#dd8a98', () => { g.moveTo(6.2, 14); g.lineTo(11.2, 14); g.lineTo(11.2, 12.6); for (let i = 0; i < 5; i++) g.arc(10.7 - i, 12.6, 0.5, 0, Math.PI, true); g.lineTo(6.2, 12.6); });
    cut('#d9a077', '#c08660', () => g.rect(0.6, 9, 4.6, 0.3)); cut('#d9a077', '#c08660', () => g.rect(0.6, 12, 4.6, 0.3));
    [[1.2, '#a8d8c8'], [2.5, '#f7c878'], [3.8, '#c4b4e4']].forEach(([x, col], i) => { cut(col as string, '#e0b8a0', () => round((x as number) - 0.4, 9.3, 0.9, 0.9 + i * 0.25, 0.15)); }); [[1.1, 1], [2.4, 1.2], [3.9, 0.8]].forEach(([x, s]) => { cut('#fff6ea', '#e0b8a0', () => { g.arc(x, 12.3 + s * 0.6, s * 0.55, 0, 7); }); disc('#f4b8b8', x, 12.3 + s * 0.6, s * 0.3); });
    for (let y = B - 1; y < 3; y++) many(1, (x, _r, i) => { rect((i + Math.floor(y)) % 2 ? '#d8eee4' : '#c4e2d8', x, y - 0.0, 0.96, 0.96); }); rect('#f4a8b0', L, 3, R - L, 0.3);
  } else if (world === 2) {
    rect('#c8b0d8', L, B - 1, R - L, 40); many(1.4, (x) => rect('#bfa5d0', x, B - 1, 0.12, 40)); disc('#a88cc0', 6, 11, 2.75); disc('#6a62a8', 6, 11, 2.4); disc('#fff0b8', 6.7, 11.5, 0.95); disc('#6a62a8', 7.1, 11.8, 0.8); [[5, 12.3], [4.6, 10.6], [5.6, 9.6], [7.6, 9.9], [5.6, 11.4]].forEach(([x, y]) => disc('#fff0b8', x, y, 0.09)); rect('#a88cc0', 5.9, 8.5, 0.2, 5); rect('#a88cc0', 3.5, 10.9, 5, 0.2);
    cut('#a98ac0', '#9678b0', () => { g.moveTo(L, 9); g.lineTo(6, 17.5); g.lineTo(R, 9 + (12 - R) * 0); g.lineTo(R, 10); g.lineTo(6, 18.7); g.lineTo(L, 10); }); line('#e8dcf0', 0.05, [[0, 13], [1, 12.4], [2, 13.6]]); line('#e8dcf0', 0.05, [[0, 11.8], [1.4, 11.6], [2.6, 13.9]]); line('#e8dcf0', 0.05, [[0, 14], [2.6, 11.2]]);
    const box = (x: number, y: number, ww: number, hh: number, col: string) => { cut(col, '#9a7cb0', () => round(x, y, ww, hh, 0.1)); rect('#e0c8d8', x + ww / 2 - 0.15, y, 0.3, hh); }; box(-3, B, 3.4, 3, '#cba0b8'); box(0.6, B, 2.6, 2.6, '#d4a8a8'); box(1, 2.6 + 0, 1.8, 1.6, '#b8a0d0'); box(8.6, B, 3, 3.3, '#c8a8c4'); box(12, B, 3, 4.6, '#d4a8a8'); cut('#dcb0b4', '#9a7cb0', () => { g.moveTo(5, B); g.lineTo(5.6, 3.2); g.lineTo(6.4, 3.2); g.lineTo(7, B); }); cut('#f0dca8', '#c8a878', () => { g.moveTo(5.1, 3.2); g.lineTo(6.9, 3.2); g.lineTo(6.4, 4.7); g.lineTo(5.6, 4.7); });
  } else if (world === 3) {
    sky('#b8e8e4', '#c6eee2', '#d8f4e0', '#e8f8dc'); disc('#fff8d0', 3, 12.6, 1.5); cloud(8.6, 13.8, 1.1, '#ffffff', '#b0dcd8'); cloud(-3, 14, 1.2, '#ffffff', '#b0dcd8'); cloud(16, 11, 1.4, '#ffffff', '#b0dcd8'); hill('#a4d8c0', '#bce6cc', 7.6, 0.7, 0.5, 2); hill('#8fcab4', '#a8dcc4', 6.4, 0.4, 0.9, 0);
    rect('#8cd0d8', L, B - 1, R - L, 6.9 - B); for (let y = 0.4; y < 5.6; y += 0.62) many(2.7, (x, r) => { const dx = hash2(Math.round(y * 10), Math.round(x * 10), 3) * 2.4; rect('#a8e0e2', x + dx, y, 0.7 + r * 0.9, 0.1); }); many(3.1, (x, r) => { cut('#7cc09a', '#68aa90', () => g.ellipse(x + r, 3.2 + r * 1.6, 0.7, 0.2, 0, 0, 7)); });
    many(1.15, (x, r) => { if (x > 3.4 && x < 8.6 && r < 0.75) return; const y = 3.4 + r * 3; line('#74b48c', 0.13, [[x, B - 1], [x + 0.2, y]]); line('#b08a68', 0.32, [[x + 0.2, y], [x + 0.23, y + 0.8]]); line('#84c49a', 0.12, [[x + 0.3, B - 1], [x + 0.8, y - 0.9]]); });
  } else if (world === 4) {
    sky('#a8d8f4', '#b8e2f8', '#cbecfa', '#def5fa'); for (const [x, y, s] of [[2.2, 13.6, 1.5], [9.6, 12.2, 1.7], [5.6, 9.4, 1.1], [0.5, 8, 1], [11.4, 8, 0.9], [-4, 11, 1.8], [16, 14, 1.6], [6.2, 15, 0.8], [18, 9, 1.4], [-7, 14, 1.3]]) cloud(x, y, s, '#ffffff', '#98c8e8');
    hill('#c0e4a0', '#d4f0b4', 4.6, 0.8, 0.5, 0.6); const sail = (a: number) => { g.save(); g.translate(8.4, 7.6); g.rotate(a); cut('#fff8e8', '#d8b898', () => g.rect(0.2, -0.05, 2.1, 0.55)); g.restore(); }; cut('#f4d8b0', '#d8b48c', () => { g.moveTo(7.5, 3.6); g.lineTo(7.9, 7.6); g.lineTo(8.9, 7.6); g.lineTo(9.3, 3.6); }); cut('#e88a78', '#c87060', () => { g.moveTo(7.7, 7.6); g.lineTo(8.4, 8.6); g.lineTo(9.1, 7.6); }); for (let i = 0; i < 4; i++) sail(0.4 + (i * Math.PI) / 2); disc('#c87060', 8.4, 7.6, 0.2);
    hill('#acd98a', '#c2e89c', 2.9, 0.5, 0.7, 2.2); many(1.7, (x, r) => { const y = 1.7 + r * 1.5; line('#92c878', 0.09, [[x, 0], [x + 0.25, y]]); for (let i = 0; i < 8; i++) line('#ffffff', 0.05, [[x + 0.25, y], [x + 0.25 + Math.cos(i * 0.785) * 0.42, y + Math.sin(i * 0.785) * 0.42]]); disc('#fff2c0', x + 0.25, y, 0.12); });
    cut('#ff9aa8', '#e07a90', () => { g.moveTo(3, 11.9); g.lineTo(3.8, 11.1); g.lineTo(3.2, 9.9); g.lineTo(2.3, 10.9); }); line('#ffffff', 0.06, [[3.2, 9.9], [3.6, 9.2], [3, 8.6], [3.5, 7.8]]);
  } else if (world === 5) {
    sky('#a87a5c', '#9c6f54', '#8f644e', '#835a48'); many(1.9, (x, r, i) => { for (let j = 0; j < 9; j++) { const a = hash2(i, j, 4), b = hash2(i, j, 9); if (a > 0.45) continue; cut(a < 0.2 ? '#b89478' : '#a5836c', '#74503f', () => g.ellipse(x + b * 1.5, j * 2 + r * 1.4, 0.25 + a * 0.8, 0.2 + a * 0.5, a * 5, 0, 7)); } });
    cut('#5e4038', '#74503f', () => { g.moveTo(L, 4.2); g.bezierCurveTo(3, 5.4, 6, 3, R, 4.8); g.lineTo(R, 6.6); g.bezierCurveTo(7, 5, 4, 7.4, L, 6.2); }); cut('#5e4038', '#74503f', () => { g.ellipse(9, 11.4, 2.1, 1.35, 0, 0, 7); }); disc('#f8c878', 9, 11.7, 0.55); disc('#fff0b8', 9, 11.7, 0.32); rect('#b08a68', 7.6, 10.3, 0.9, 0.6); rect('#c8a080', 9.5, 10.25, 1.1, 0.35);
    for (const x of [1.4, 4.6, 10.8, -3, 14.6]) { line('#c8a888', 0.17, [[x, T + 1], [x + 0.2, 14.8], [x - 0.35, 13.4], [x, 12.2]]); line('#c8a888', 0.1, [[x + 0.1, 14.4], [x + 0.9, 13.4], [x + 0.8, 12.8]]); } for (const [x, y] of [[2.2, 5.6], [6.3, 4.9], [10.6, 5.8], [-3, 5.6], [15, 5.8]]) { disc('#f8c878', x, y, 0.42); disc('#fff0b8', x, y, 0.24); }
    many(3.7, (x, r) => cut('#e8a878', '#74503f', () => { g.moveTo(x, 9.8); g.bezierCurveTo(x + 0.5, 9.4 + r, x + 0.8, 10.6, x + 1.4, 9.9 + r * 0.3); g.lineTo(x + 1.4, 9.7 + r * 0.3); g.bezierCurveTo(x + 0.8, 10.3, x + 0.5, 9.1 + r, x, 9.6); }));
  } else {
    sky('#5a68ac', '#6a7abc', '#7c8ecb', '#94a6da'); many(1.3, (x, r, i) => { for (let j = 0; j < 6; j++) { const a = hash2(i, j, 2); if (a > 0.4) disc(a > 0.8 ? '#fff4c4' : '#c8d4f8', x + a, 7 + j * 1.9 + r, a > 0.8 ? 0.1 : 0.06); } }); disc('#7c8ecb', 9, 13, 1.9); disc('#fff4c4', 9, 13, 1.35); disc('#f4e0a0', 8.6, 13.3, 0.25); disc('#f4e0a0', 9.5, 12.6, 0.32);
    hill('#a8b8e4', '#c4d2f2', 6, 0.8, 0.5, 1.2); const tree = (x: number, y: number, s: number) => { for (let i = 0; i < 3; i++) { const yy = y + i * s * 0.75, ww = s * (1.05 - i * 0.24); cut('#6f8fb4', '#5a78a0', () => { g.moveTo(x - ww, yy); g.lineTo(x, yy + s * 1.2); g.lineTo(x + ww, yy); }); cut('#eef4ff', '#c4d2f2', () => { g.moveTo(x - ww * 0.42, yy + s * 0.7); g.lineTo(x, yy + s * 1.2); g.lineTo(x + ww * 0.42, yy + s * 0.7); }); } }; many(2.9, (x, r) => tree(x + r, 4.6 + r * 0.6, 1.2 + r * 0.5)); hill('#c4d2f2', '#dfe9fc', 3.9, 0.5, 0.7, 3); many(4.3, (x, r) => { tree(x + 1 + r, 2.6, 1.7 + r * 0.5); });
    cut('#d89a84', '#b07a70', () => g.rect(5.2, 2.6, 2.6, 1.9)); cut('#f4f8ff', '#c4d2f2', () => { g.moveTo(4.7, 4.4); g.lineTo(6.5, 6.1); g.lineTo(8.3, 4.4); }); rect('#ffe28a', 5.6, 3.2, 0.6, 0.7); rect('#ffe28a', 6.8, 3.2, 0.6, 0.7); hill('#dfe9fc', '#f4f8ff', 2.4, 0.35, 0.9, 1);
  }
  // Curves come out smoothed; snap every pixel back to the nearest paper colour.
  const img = g.getImageData(0, 0, w, h), d = img.data, pal = colors.map((s) => { const n = parseInt(s.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }), seen = new Map<number, number[]>();
  for (let i = 0; i < d.length; i += 4) { const key = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; let best = seen.get(key); if (!best) { let m = 1e9; for (const p of pal) { const e = (p[0] - d[i]) ** 2 + (p[1] - d[i + 1]) ** 2 + (p[2] - d[i + 2]) ** 2; if (e < m) { m = e; best = p; } } seen.set(key, best!); } d[i] = best![0]; d[i + 1] = best![1]; d[i + 2] = best![2]; d[i + 3] = 255; }
  g.putImageData(img, 0, 0); return c;
}
