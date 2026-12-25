import { clamp, hash2 } from '@kit';
import { kontext, leinwand, type Bild, type G } from './bild';

export interface Land { himmel: string[]; fern: [string, string]; boden: [string, string, string]; weg: [string, string]; hinten: string[]; vorn: string[]; art: 'gras' | 'wasser' | 'stein' | 'nacht' | 'schnee' | 'fest' | 'platz' | 'sterne'; nacht?: boolean }
export const LAENDER: Record<string, Land> = {
  wiese: { himmel: ['#7fc8f0', '#a5dcf5', '#cdeef5', '#f5f4d8'], fern: ['#a8dba0', '#8fcf88'], boden: ['#86cc6a', '#79c05f', '#a0dc7c'], weg: ['#f0d8a0', '#dcbd80'], hinten: ['s-apfelbaum', 's-bluetenbaum', 's-apfelbaum'], vorn: ['s-kleeblatt', 's-kleeblatt'], art: 'gras' },
  teich: { himmel: ['#8fc4dc', '#b0dcd8', '#d8ecd0', '#fbeec4'], fern: ['#8fc4a0', '#78b48e'], boden: ['#7fbf72', '#70b066', '#98d084'], weg: ['#6cc4e4', '#98dcf0'], hinten: ['s-weide', 's-schilf', 's-weide'], vorn: ['s-seerose', 's-schilf', 's-seerose'], art: 'wasser' },
  burg: { himmel: ['#9fb4dc', '#c4c8e4', '#ecd4d8', '#ffe0c0'], fern: ['#b0b8d0', '#a0a8c4'], boden: ['#9fb878', '#90aa6c', '#b4ca88'], weg: ['#d8cfd8', '#beb4c4'], hinten: ['s-turm', 's-mauer', 's-turm'], vorn: ['s-mauer'], art: 'stein' },
  wald: { himmel: ['#28244f', '#38356c', '#4a4a86', '#5f6fa0'], fern: ['#34456e', '#2d3b62'], boden: ['#3f6a6a', '#375e62', '#4f7f76'], weg: ['#6f7a94', '#5c6684'], hinten: ['s-glutbaum', 's-glutpilz', 's-glutbaum'], vorn: ['s-glutpilz', 's-glutpilz'], art: 'nacht', nacht: true },
  berg: { himmel: ['#7fb0e4', '#a5ccf0', '#cce4f8', '#f4f4fc'], fern: ['#b8d0ec', '#a4c0e4'], boden: ['#eef6fc', '#dceaf6', '#ffffff'], weg: ['#c4dcf0', '#b0cce6'], hinten: ['s-schneetanne', 's-schneetanne', 's-schneehaufen'], vorn: ['s-schneehaufen', 's-schneetanne'], art: 'schnee' },
  jahrmarkt: { himmel: ['#5a4a94', '#8a5ca4', '#d07aa0', '#ffb48c'], fern: ['#8a5a94', '#7a4e88'], boden: ['#e0a878', '#d49a6c', '#ecb98a'], weg: ['#f4cfa0', '#e4b888'], hinten: ['s-zelt', 's-lampion', 's-zelt'], vorn: ['s-lampion', 's-lampion'], art: 'fest' },
  stadt: { himmel: ['#ffb8a0', '#ffd0a8', '#ffe4bc', '#fff4d8'], fern: ['#e8b0b0', '#dca0a8'], boden: ['#d8c4d4', '#ccb6c8', '#e6d6e0'], weg: ['#efe4e8', '#dccfd8'], hinten: ['s-haus1', 's-haus2', 's-haus1', 's-haus2'], vorn: ['s-haus2', 's-haus1'], art: 'platz' },
  warte: { himmel: ['#1c1a40', '#2a265c', '#40387e', '#64549c'], fern: ['#3c3674', '#332e66'], boden: ['#6a62a8', '#5f5799', '#7d76bc'], weg: ['#948cc8', '#8078b4'], hinten: ['s-mondstein', 's-kuppel', 's-mondstein'], vorn: ['s-mondstein', 's-mondstein'], art: 'sterne', nacht: true },
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Bands of colour that melt into each other in a dither pattern. */
function verlauf(g: G, w: number, h: number, f: string[]) {
  const n = f.length - 1; for (let y = 0; y < h; y++) { const u = (y / h) * n, i = Math.min(n - 1, Math.floor(u)), r = clamp((u - i - 0.25) * 2); g.fillStyle = f[i]; g.fillRect(0, y, w, 1); g.fillStyle = f[i + 1]; if (r >= 1) g.fillRect(0, y, w, 1); else if (r > 0) for (let x = 0; x < w; x++) if ((BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16 < r) g.fillRect(x, y, 1, 1); }
}
const wellen = (x: number, s: number) => Math.sin(x * 0.031 + s) * 0.5 + Math.sin(x * 0.073 + s * 2.3) * 0.3 + Math.sin(x * 0.16 + s * 4) * 0.12;
export const horizont = (w: number, h: number) => Math.round(w > h ? h * 0.42 : h * 0.33);
/** Middle of the path at height y. */
export const wegMitte = (w: number, h: number, y: number) => { const u = clamp((y - horizont(w, h)) / (h - horizont(w, h))); return w * (0.5 + Math.sin(u * 4.6 + 0.4) * 0.13 * (1.15 - u)); };

/** A whole place in whole art pixels. The same size gives the same picture. */
export function maleLand(b: Bild, id: string, w0: number, h0: number, klein = false): HTMLCanvasElement {
  const w = Math.ceil(w0), h = Math.ceil(h0), l = LAENDER[id], c = leinwand(w, h), g = kontext(c), H = horizont(w, h), s = id.length * 7 + id.charCodeAt(1), r = (f: string, x: number, y: number, a: number, q = 1) => { g.fillStyle = f; g.fillRect(Math.round(x), Math.round(y), a, q); };
  verlauf(g, w, H + 8, l.himmel);
  const scheibe = (x: number, y: number, q: number, f: string) => { g.fillStyle = f; for (let j = -q; j <= q; j++) { const u = Math.round(Math.sqrt(q * q - j * j)); g.fillRect(Math.round(x - u), Math.round(y + j), u * 2 + 1, 1); } };
  if (l.nacht || l.art === 'fest') for (let i = 0; i < (w * H) / (l.art === 'sterne' ? 130 : 330); i++) { const x = hash2(i, 1, s) * w, y = hash2(i, 2, s) * H * 0.85; r(hash2(i, 3, s) < 0.3 ? '#fff6c8' : '#b8b0e8', x, y, 1); if (hash2(i, 4, s) < 0.09) { r('#fff6c8', x - 1, y, 3); r('#fff6c8', x, y - 1, 1, 3); } }
  if (l.nacht) { const x = w * 0.8, y = H * 0.38, q = klein ? 8 : 13; scheibe(x, y, q, '#fff0b8'); scheibe(x - q * 0.45, y - q * 0.2, Math.round(q * 0.85), l.himmel[1]); } else if (l.art !== 'fest') { const x = w * 0.79, y = H * (l.art === 'platz' ? 0.62 : 0.36), q = klein ? 8 : 12; scheibe(x, y, q + 3, '#fff6d0'); scheibe(x, y, q, '#fffbe8'); }
  if (!l.nacht) for (let i = 0; i < (klein ? 2 : 4); i++) { const x = hash2(i, 5, s) * w * 0.85, y = H * (0.15 + hash2(i, 6, s) * 0.45), f = l.art === 'fest' ? '#ffb0a8' : '#ffffff'; for (const [dx, dy, q] of [[0, 0, 5], [8, -3, 7], [17, 0, 5], [24, 2, 3]]) scheibe(x + dx, y + dy, q, f); r(f, x - 4, y + 2, 32, 4); }
  // Two rows of far away land.
  for (const [i, f] of l.fern.entries()) for (let x = 0; x < w; x++) {
    let y = H - (i ? 5 : 14) + wellen(x + i * 90, s + i) * (i ? 6 : 10);
    if (l.art === 'schnee') y = H - (i ? 3 : 8) - Math.abs(((x + i * 31) % 62) - 31) * (i ? 0.5 : 0.95) + hash2(x, i) * 2;
    if (l.art === 'platz' || l.art === 'fest') { const k = Math.floor((x + i * 9) / 15); y = H - 8 - hash2(k, i, s) * (i ? 14 : 30) - (l.art === 'platz' ? Math.max(0, 6 - Math.abs(((x + i * 9) % 15) - 7)) : 0); }
    if (l.art === 'stein' && !i) y = H - 12 + wellen(x, s) * 6 - (x > w * 0.32 && x < w * 0.68 ? 16 + (Math.floor(x / 4) % 2) * 3 + (Math.abs(x - w * 0.5) < 9 ? 16 : 0) : 0);
    r(f, x, y, 1, H - y + 12);
    if (l.art === 'schnee' && y < H - 24) r('#ffffff', x, y, 1, 5 + hash2(x, 9) * 3);
    if ((l.art === 'platz' || l.art === 'fest') && x % 5 === 2) for (let q = y + 9; q < H - 3; q += 6) if (hash2(x, Math.round(q), s) < 0.5) r(l.art === 'fest' ? '#ffd88a' : '#fff0c8', x, q, 2, 2);
  }
  // The ground: a soft edge, tufts and the path.
  for (let x = 0; x < w; x++) { const y = Math.round(H + wellen(x, s + 7) * 3); r(l.boden[0], x, y, 1, h - y); r(l.boden[2], x, y, 1, 2); }
  for (let y = H + 4; y < h; y++) { const u = (y - H) / (h - H), m = wegMitte(w, h, y), b0 = (l.art === 'wasser' ? 0.17 : 0.09) * w * (0.35 + u * 1.25), z = hash2(y >> 1, 3, s) * 3; r(l.weg[1], m - b0 - z - 1, y, b0 * 2 + z * 2 + 2); r(l.weg[0], m - b0 - z + 1, y, b0 * 2 + z * 2 - 2); }
  const aufWeg = (x: number, y: number) => Math.abs(x - wegMitte(w, h, y)) < (l.art === 'wasser' ? 0.17 : 0.09) * w * (0.35 + ((y - H) / (h - H)) * 1.25) + 4;
  const n = (w * (h - H)) / 90;
  for (let i = 0; i < n; i++) {
    const x = Math.floor(hash2(i, 11, s) * w), y = Math.floor(H + 6 + hash2(i, 12, s) * (h - H - 8)), q = hash2(i, 13, s), weg = aufWeg(x, y);
    if (weg) { if (l.art === 'wasser') { if (q < 0.5) r('#e4f8ff', x, y, 4 + q * 8); } else if (q < 0.5) r(l.weg[1], x, y, 3, 2); continue; }
    if (l.art === 'gras' || l.art === 'wasser' || l.art === 'stein' || l.art === 'nacht') { if (q < 0.55) { r(l.boden[1], x, y, 1, 3); r(l.boden[1], x + 2, y - 1, 1, 4); r(l.boden[1], x + 4, y, 1, 3); } else if (q < 0.8) r(l.boden[2], x, y, 5, 2); else if (q < 0.93) { const f = l.art === 'nacht' ? ['#a8f0d0', '#ffb0e0'][i % 2] : ['#ffffff', '#ffd25a', '#ffa0c0'][i % 3]; r(f, x - 1, y, 3); r(f, x, y - 1, 1, 3); r(l.art === 'nacht' ? '#ffffff' : '#ffb03c', x, y, 1); } }
    else if (l.art === 'schnee') { if (q < 0.6) r(l.boden[1], x, y, 7 + q * 8, 2); else if (q < 0.7) r('#a8cce8', x, y, 2); }
    else if (l.art === 'fest') { r(q < 0.5 ? l.boden[1] : ['#ff7f9f', '#ffe27a', '#8fe0d0', '#b99af0'][i % 4], x, y, q < 0.5 ? 5 : 2, q < 0.5 ? 2 : 1); }
    else if (l.art === 'platz') { r(l.boden[1], x - (x % 10), y - (y % 6), 9, 1); r(l.boden[1], x - (x % 10), y - (y % 6), 1, 5); }
    else { if (q < 0.4) r(l.boden[1], x, y, 7, 2); else if (q < 0.5) { r(l.boden[1], x, y, 9, 4); r(l.boden[2], x + 1, y + 3, 7, 1); } }
  }
  // Scenery, back to front.
  const setz = (sheet: string, x: number, y: number, flip = false) => { g.globalAlpha = 0.18; g.fillStyle = '#2a1a4a'; const m = b.mass(sheet).w * 0.42; for (let j = -3; j <= 3; j++) { const u = Math.sqrt(1 - (j / 3.5) ** 2) * m; g.fillRect(Math.round(x - u), Math.round(y - 1 + j * 0.8), Math.round(u * 2), 1); } g.globalAlpha = 1; b.auf(g, sheet, 'idle', 0, x, y, { flip }); };
  if (klein) { setz(l.hinten[0], w * 0.1, H + 12); setz(l.hinten[1], w * 0.93, H + 10, true); return c; }
  const nah = Math.max(3, Math.round(w / 62));
  for (let i = 0; i < nah; i++) { const x = ((i + 0.5) / nah) * w + (hash2(i, 21, s) - 0.5) * 14; if (Math.abs(x - wegMitte(w, h, H + 8)) < 22) continue; setz(l.hinten[i % l.hinten.length], x, H + 7 + hash2(i, 22, s) * 9, hash2(i, 23, s) < 0.5); }
  return c;
}
/** Things in the foreground, drawn over the guests. */
export function vorn(b: Bild, id: string, w: number, h: number, unten: number) { const l = LAENDER[id]; b.figur(l.vorn[0], 'idle', 0, w * 0.015 + 4, h - unten); b.figur(l.vorn[l.vorn.length - 1], 'idle', 0, w * 0.985 - 4, h - unten + 6, { flip: true }); }
