import { hash2 } from '@kit';
import { kontext, leinwand, type G } from './bild';

/** Tablecloths: ground, two tones of pattern, seam. `p` is an 16 x 16 pattern in code. */
export const TUECHER: Record<string, { name: string; a: string; b: string; c: string; saum: string; p: (x: number, y: number) => 0 | 1 | 2 }> = {
  samt: { name: 'Omas Samt', a: '#574a94', b: '#514489', c: '#6a5cae', saum: '#ffcf5a', p: (x, y) => { const u = Math.abs((x % 32) - 16) + Math.abs((y % 32) - 16); return u === 15 || u === 16 ? 1 : u < 2 ? 2 : 0; } },
  wolle: { name: 'Wollas Wolle', a: '#7fb8a0', b: '#74ae96', c: '#94c8b0', saum: '#fff6e2', p: (x, y) => (((x % 8) + (y % 8 < 4 ? y % 4 : 7 - (y % 4) - 4)) % 8 < 2 ? 1 : (x % 8 === 4 && y % 8 === 2 ? 2 : 0)) },
  teich: { name: 'Quaks Vorhang', a: '#3f8a94', b: '#387e88', c: '#58a4ac', saum: '#c8f08a', p: (x, y) => { const v = (y + Math.round(Math.sin((x / 32) * Math.PI * 2) * 3)) % 12; return v === 0 ? 2 : v < 3 ? 1 : 0; } },
  strick: { name: 'Yvonnes Socke', a: '#c4566e', b: '#b84c64', c: '#f0d8dc', saum: '#ffffff', p: (x, y) => { const r = y % 32; if (r < 4) return (x + r) % 4 < 2 ? 2 : 0; if (r > 12 && r < 22) { const u = Math.abs((x % 16) - 8) + Math.abs(r - 17); return u === 4 || u === 0 ? 2 : 0; } return (x + (y % 2)) % 4 === 0 ? 1 : 0; } },
  zirkus: { name: 'Jojos Zelt', a: '#b84a60', b: '#a84058', c: '#d06a78', saum: '#ffd86a', p: (x, y) => (x % 32 < 16 ? 1 : (x % 32 === 24 || x % 32 === 23) && y % 16 > 6 && y % 16 < 9 ? 2 : 0) },
  stadt: { name: 'Zwei Weber', a: '#5f7cba', b: '#5571ae', c: '#7a96d0', saum: '#ffb09a', p: (x, y) => { const a = x % 16 < 5, b = y % 16 < 5; return a && b ? 2 : a || b ? 1 : 0; } },
  nacht: { name: 'Ein Stück Himmel', a: '#262250', b: '#2f2a62', c: '#fff0b0', saum: '#a8a0f0', p: (x, y) => (hash2(x % 64, y % 64, 3) > 0.985 ? 2 : (Math.sin(x * 0.098) + Math.sin(y * 0.098 + 1)) > 0.9 ? 1 : 0) },
};
export function maleTuch(id: string, w0: number, h0: number): HTMLCanvasElement {
  const w = Math.ceil(w0), h = Math.ceil(h0), t = TUECHER[id] ?? TUECHER.samt, c = leinwand(w, h), g = kontext(c), k = leinwand(64, 64), q = kontext(k);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { q.fillStyle = [t.a, t.b, t.c][t.p(x, y)]; q.fillRect(x, y, 1, 1); }
  g.fillStyle = g.createPattern(k, 'repeat')!; g.fillRect(0, 0, w, h);
  // Darker towards the rim, in steps.
  for (let i = 0; i < 4; i++) { g.globalAlpha = 0.09; g.fillStyle = '#1c1238'; const d = 26 - i * 7; g.fillRect(0, 0, w, d); g.fillRect(0, h - d, w, d); g.fillRect(0, d, Math.max(1, 9 - i * 3), h - d * 2); g.fillRect(w - Math.max(1, 9 - i * 3), d, Math.max(1, 9 - i * 3), h - d * 2); } g.globalAlpha = 1;
  return c;
}
export function tuchMuster(id: string) { const c = leinwand(40, 40); kontext(c).drawImage(maleTuch(id, 200, 200), 64, 64, 40, 40, 0, 0, 40, 40); const g = kontext(c), t = TUECHER[id]; g.fillStyle = t.saum; g.fillRect(0, 34, 40, 2); for (let x = 1; x < 40; x += 4) g.fillRect(x, 36, 2, 4); return c; }
/** The far edge of the table with its fringe. */
export function tuchKante(g: G, f: string, y: number, w: number) { g.fillStyle = '#1c123840'; g.fillRect(0, y - 2, w, 2); g.fillStyle = f; g.fillRect(0, y, w, 2); for (let x = 2; x < w; x += 6) g.fillRect(x, y + 2, 3, 2); }
