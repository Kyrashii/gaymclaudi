import { farbe, KEKS, WERTE, wert, WOLKE } from '../sim/karten.ts';
import { ATLAS, kontext, leinwand, type Bild, type G } from './bild';

/** Bold little letters, 8 high. */
const Z: Record<string, string[]> = {
  A: ['.xxxx.', 'xxxxxx', 'xx..xx', 'xx..xx', 'xxxxxx', 'xxxxxx', 'xx..xx', 'xx..xx'], 2: ['.xxxx.', 'xxxxxx', 'xx..xx', '...xxx', '..xxx.', '.xxx..', 'xxxxxx', 'xxxxxx'], 3: ['xxxxx.', 'xxxxxx', '....xx', '.xxxx.', '.xxxx.', '....xx', 'xxxxxx', 'xxxxx.'],
  4: ['...xx.', '..xxx.', '.xxxx.', 'xx.xx.', 'xxxxxx', 'xxxxxx', '...xx.', '...xx.'], 5: ['xxxxxx', 'xxxxxx', 'xx....', 'xxxxx.', 'xxxxxx', '....xx', 'xxxxxx', 'xxxxx.'], 6: ['.xxxx.', 'xxxxx.', 'xx....', 'xxxxx.', 'xxxxxx', 'xx..xx', 'xxxxxx', '.xxxx.'],
  7: ['xxxxxx', 'xxxxxx', '....xx', '...xxx', '..xxx.', '..xx..', '.xxx..', '.xxx..'], 8: ['.xxxx.', 'xxxxxx', 'xx..xx', '.xxxx.', 'xxxxxx', 'xx..xx', 'xxxxxx', '.xxxx.'], 9: ['.xxxx.', 'xxxxxx', 'xx..xx', 'xxxxxx', '.xxxxx', '....xx', '.xxxxx', '.xxxx.'],
  10: ['xx..xxx.', 'xx.xxxxx', 'xx.xx.xx', 'xx.xx.xx', 'xx.xx.xx', 'xx.xx.xx', 'xx.xxxxx', 'xx..xxx.'], B: ['xxxxx.', 'xxxxxx', 'xx..xx', 'xxxxx.', 'xxxxxx', 'xx..xx', 'xxxxxx', 'xxxxx.'], D: ['xxxxx.', 'xxxxxx', 'xx..xx', 'xx..xx', 'xx..xx', 'xx..xx', 'xxxxxx', 'xxxxx.'], K: ['xx..xx', 'xx.xxx', 'xxxxx.', 'xxxx..', 'xxxx..', 'xxxxx.', 'xx.xxx', 'xx..xx'],
};
/** A narrow ten for the small cards. */
const ZEHN = ['x..xxxx.', 'x.xxxxx.', 'x.xx.xx.', 'x.xx.xx.', 'x.xx.xx.', 'x.xx.xx.', 'x.xxxxx.', 'x..xxxx.'];
const KLEIN = [
  ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'], ['...x...', '..xxx..', '.xxxxx.', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'],
  ['..xxx..', '..xxx..', 'xxxxxxx', 'xxxxxxx', 'xx.x.xx', '...x...', '..xxx..'], ['...x...', '..xxx..', '.xxxxx.', 'xxxxxxx', 'xxxxxxx', '.x.x.x.', '..xxx..'],
];
const GROSS = [
  ['..xxxx...xxxx..', '.xxxxxx.xxxxxx.', 'xxxxxxxxxxxxxxx', 'xxxxxxxxxxxxxxx', 'xxxxxxxxxxxxxxx', 'xxxxxxxxxxxxxxx', 'xxxxxxxxxxxxxxx', '.xxxxxxxxxxxxx.', '..xxxxxxxxxxx..', '...xxxxxxxxx...', '....xxxxxxx....', '.....xxxxx.....', '......xxx......', '.......x.......'],
  ['.......x.......', '......xxx......', '.....xxxxx.....', '....xxxxxxx....', '...xxxxxxxxx...', '..xxxxxxxxxxx..', '.xxxxxxxxxxxxx.', 'xxxxxxxxxxxxxxx', '.xxxxxxxxxxxxx.', '..xxxxxxxxxxx..', '...xxxxxxxxx...', '....xxxxxxx....', '.....xxxxx.....', '......xxx......', '.......x.......'],
  ['.....xxxxx.....', '....xxxxxxx....', '....xxxxxxx....', '....xxxxxxx....', '.xxxxxxxxxxxxx.', 'xxxxxxxxxxxxxxx', 'xxxxxxxxxxxxxxx', 'xxxxxxxxxxxxxxx', 'xxxxxxxxxxxxxxx', '.xxxxxxxxxxxxx.', '..xxxx.x.xxxx..', '.......x.......', '......xxx......', '.....xxxxx.....'],
  ['.......x.......', '......xxx......', '.....xxxxx.....', '....xxxxxxx....', '...xxxxxxxxx...', '..xxxxxxxxxxx..', '.xxxxxxxxxxxxx.', 'xxxxxxxxxxxxxxx', 'xxxxxxxxxxxxxxx', 'xxxxxxxxxxxxxxx', '.xxxxx.x.xxxxx.', '..xxx..x..xxx..', '......xxx......', '.....xxxxx.....'],
];
/** Strong, light and dark tone of every suit. Four colours, so no two suits look alike. */
export const TON = [['#f0456c', '#ff8fa6', '#b02a58'], ['#f2801f', '#ffb866', '#b8541c'], ['#2f9a58', '#7fd08a', '#1f6a50'], ['#4a5ac8', '#8f9cf2', '#343c90']];
const mal = (g: G, m: string[], x: number, y: number, f: string) => { g.fillStyle = f; m.forEach((r, j) => { for (let i = 0, a = 0; i <= r.length; i++) if (r[i] !== 'x') { if (i > a) g.fillRect(x + a, y + j, i - a, 1); a = i + 1; } }); };
export const kleinesZeichen = (g: G, f: number, x: number, y: number, ton?: string) => mal(g, KLEIN[f], x, y, ton ?? TON[f][0]);

export interface Mass { w: number; h: number; art: 'l' | 'm' | 's' }
export const L: Mass = { w: 34, h: 46, art: 'l' }, M: Mass = { w: 29, h: 42, art: 'm' }, XS: Mass = { w: 20, h: 32, art: 's' }, S8: Mass = { w: 25, h: 38, art: 'm' };

function rahmen(g: G, w: number, h: number, rand: string, innen: string, licht: string) {
  g.fillStyle = rand; g.fillRect(2, 0, w - 4, h); g.fillRect(0, 2, w, h - 4); g.fillRect(1, 1, w - 2, h - 2);
  g.fillStyle = innen; g.fillRect(2, 1, w - 4, h - 3); g.fillRect(1, 2, w - 2, h - 5);
  g.fillStyle = licht; g.fillRect(2, h - 3, w - 4, 1);
}
/** A suit with a face. `blick` 0 looks, 1 blinks, 2 is delighted. */
function gesicht(g: G, f: number, x: number, y: number, blick: number, v: number) {
  const m = GROSS[f], [a, hell, dunkel] = TON[f], auge = '#2b1d33', ay = y + (f === 1 ? 6 : f === 0 ? 5 : 7), mx = x + 7;
  mal(g, m, x, y + 1, dunkel); mal(g, m, x, y, a);
  g.fillStyle = hell; if (f === 0) { g.fillRect(x + 2, y + 2, 3, 1); g.fillRect(x + 1, y + 3, 2, 2); } if (f === 1) { g.fillRect(x + 6, y + 3, 1, 1); g.fillRect(x + 5, y + 4, 1, 1); g.fillRect(x + 4, y + 5, 1, 1); } if (f === 2) { g.fillRect(x + 6, y + 1, 2, 1); g.fillRect(x + 5, y + 2, 1, 1); g.fillRect(x + 2, y + 5, 2, 1); } if (f === 3) { g.fillRect(x + 6, y + 3, 1, 1); g.fillRect(x + 5, y + 4, 1, 1); g.fillRect(x + 2, y + 7, 1, 2); }
  for (const s of [-1, 1]) { const ex = mx + s * 3 - (s > 0 ? 1 : 0); if (blick === 0) { g.fillStyle = auge; g.fillRect(ex, ay, 2, 3); g.fillStyle = '#fff'; g.fillRect(ex, ay, 1, 1); } else { g.fillStyle = auge; if (blick === 1) g.fillRect(ex, ay + 1, 2, 1); else { g.fillRect(ex, ay, 1, 1); g.fillRect(ex + 1, ay, 1, 1); g.fillRect(ex - 1, ay + 1, 1, 1); g.fillRect(ex + 2, ay + 1, 1, 1); } } g.fillStyle = hell; g.fillRect(mx + s * 5, ay + 3, 1, 1); }
  g.fillStyle = auge; if (v % 3 === 0) g.fillRect(mx, ay + 3, 1, 1); else if (v % 3 === 1) { g.fillRect(mx - 1, ay + 3, 1, 1); g.fillRect(mx, ay + 4, 1, 1); g.fillRect(mx + 1, ay + 3, 1, 1); } else { g.fillRect(mx - 1, ay + 3, 3, 1); g.fillStyle = '#ff9fb0'; g.fillRect(mx, ay + 4, 1, 1); }
}

/** Backs of the cards. Two colours and a little pattern each. */
export const RUECKEN: Record<string, { name: string; a: string; b: string; c: string; p: string[] }> = {
  sterne: { name: 'Omas Sterne', a: '#5a56b0', b: '#4a4696', c: '#ffd86a', p: ['...x....', '..xxx...', '...x....', '........', '.......y', '........'] },
  eier: { name: 'Frau Gacks Eier', a: '#ffcf7a', b: '#ffbe5a', c: '#fff8e6', p: ['..xx....', '.xxxx...', '.xxxx...', '..xx....', '......y.', '........'] },
  panzer: { name: 'Herrn Schilds Panzer', a: '#7fa85a', b: '#6a924c', c: '#c8dc8a', p: ['..xxxx..', '.x....x.', 'x......x', 'x......x', '.x....x.', '..xxxx..'] },
  wappen: { name: 'Ritter Käse', a: '#a9b3d0', b: '#97a2c4', c: '#ffcf4a', p: ['...x....', '..xxx...', '.xx.xx..', 'xxxxxxx.', '........', '........'] },
  fuchs: { name: 'Füchslein', a: '#f2873a', b: '#e07428', c: '#fff4e4', p: ['x....x..', 'xx..xx..', 'xyxxyx..', '.xxxx...', '..xx....', '........'] },
  schnee: { name: 'Murmels Uhren', a: '#8fc8ea', b: '#7cb8de', c: '#ffffff', p: ['...x....', '.x.x.x..', '..xxx...', '.x.x.x..', '...x....', '........'] },
  schleifen: { name: 'Spitzen\u00adschuhe', a: '#ff9fc0', b: '#f58ab0', c: '#fff0f6', p: ['xx...xx.', 'xxx.xxx.', '..xxx...', 'xxx.xxx.', 'xx...xx.', '........'] },
  katzen: { name: 'Mina, Mona, Mina', a: '#ff9f7a', b: '#f08a66', c: '#fff6ee', p: ['..x.x...', '........', '.x.xx.x.', '..xxxx..', '..xxx...', '........'] },
  gold: { name: 'Omas Gold\u00adstück', a: '#e8a83a', b: '#d89428', c: '#fff0b0', p: ['..x..x..', '.xxxxxx.', '.xxxxxx.', '..xxxx..', '...xx...', '........'] },
  galaxie: { name: 'Blips Küchen\u00adfenster', a: '#3f3580', b: '#5a4aa8', c: '#a8f0d0', p: ['.x......', '....xx..', '...x..x.', '....xx..', 'y.......', '..y.....'] },
};
export function rueckenBild(id: string, m: Mass) {
  const c = leinwand(m.w, m.h), g = kontext(c), r = RUECKEN[id] ?? RUECKEN.sterne; rahmen(g, m.w, m.h, '#5a4468', '#fffaf0', '#e4d4d8');
  const x0 = 3, y0 = 3, w = m.w - 6, h = m.h - 7; g.fillStyle = r.a; g.fillRect(x0, y0, w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const reihe = Math.floor(y / 6), q = r.p[y % 6][(x + (reihe % 2) * 4) % 8]; if (q === 'x' || q === 'y') { g.fillStyle = r.c; g.fillRect(x0 + x, y0 + y, 1, 1); } else if ((Math.floor(x / 4) + Math.floor(y / 6)) % 2) { g.fillStyle = r.b; g.fillRect(x0 + x, y0 + y, 1, 1); } }
  g.fillStyle = r.b; g.fillRect(x0, y0, 1, 1); g.fillRect(x0 + w - 1, y0, 1, 1); g.fillRect(x0, y0 + h - 1, 1, 1); g.fillRect(x0 + w - 1, y0 + h - 1, 1, 1); return c;
}

const lager = new Map<string, HTMLCanvasElement>();
/** The face of a card. Pictures are painted once and kept. */
export function karteBild(b: Bild, k: number, m: Mass = L, blick = 0): HTMLCanvasElement {
  const id = `${k},${m.w},${blick}`; let c = lager.get(id); if (c) return c;
  c = leinwand(m.w, m.h); const g = kontext(c), { w, h } = m; lager.set(id, c);
  if (k === WOLKE || k === KEKS) {
    rahmen(g, w, h, k === WOLKE ? '#7a6ac0' : '#a8642c', k === WOLKE ? '#cfe6ff' : '#fff0c8', k === WOLKE ? '#a9c8f0' : '#f0cf8a');
    if (k === WOLKE) { const rb = ['#ff8f9f', '#ffc46a', '#fff08a', '#9fe89a', '#8fd0ff', '#c8a8ff']; rb.forEach((f, i) => { g.fillStyle = f; for (let x = 0; x < w - 6; x++) { const u = (x - (w - 7) / 2) / (w / 2 - 1), y = Math.round(5 + i * 2 + u * u * 9); g.fillRect(3 + x, y, 1, 2); } }); }
    const s = k === WOLKE ? 'd-wolke' : 'd-keks', f = b.atlas.look(s, 'idle', 0).frame * 6, [x, y, fw, fh] = ATLAS.frames.slice(f, f + 4); g.drawImage(b.atlas.color, x, y, fw, fh, Math.round((w - fw) / 2), h - fh - (k === WOLKE ? 10 : 12), fw, fh); return c;
  }
  const f = farbe(k), v = wert(k), z = Z[WERTE[v]], bild = v > 10;
  rahmen(g, w, h, '#5a4468', '#fffaf0', '#e4d4d8');
  if (bild) { g.fillStyle = ['#ffe3ea', '#ffeed6', '#e4f6e0', '#e6e8fd'][f]; g.fillRect(2, m.art === 's' ? 13 : 14, w - 4, h - (m.art === 's' ? 17 : 18)); }
  if (m.art === 's') { mal(g, v === 10 ? ZEHN : z, 2, 3, TON[f][0]); mal(g, KLEIN[f], 11, 4, TON[f][0]); }
  else { mal(g, z, v === 10 ? 2 : 3, 4, TON[f][0]); mal(g, KLEIN[f], w - 11, 5, TON[f][0]); }
  if (bild) { const s = `hof-${f}${'bdk'[v - 11]}`, q = b.atlas.look(s, 'idle', 0).frame * 6, [x, y, fw, fh] = ATLAS.frames.slice(q, q + 4), k1 = Math.min(fw, w - 4), kh = Math.min(fh, h - 17); g.drawImage(b.atlas.color, x + Math.floor((fw - k1) / 2), m.art === 's' ? y + fh - kh - 2 : y, k1, kh, Math.round((w - k1) / 2), h - kh - 3, k1, kh); }
  else if (m.art === 's') gesicht(g, f, 3, h - 18, blick, v); else gesicht(g, f, Math.floor((w - 15) / 2), h - (m.art === 'l' ? 25 : 22), blick, v);
  if (v === 1 && m.art === 'l') { g.fillStyle = '#ffcf4a'; const x = Math.floor(w / 2); g.fillRect(x - 4, 17, 8, 2); g.fillRect(x - 4, 15, 1, 2); g.fillRect(x - 1, 14, 2, 3); g.fillRect(x + 3, 15, 1, 2); }
  return c;
}
/** A ribbon, a lock, ice and the moon, drawn over a card of the large kind. */
export function zubehoer(art: 'schloss' | 'eis' | 'schleife' | 'mond' | 'schluessel', ton = 0): HTMLCanvasElement {
  const id = `${art}${ton}`; let c = lager.get(id); if (c) return c; c = leinwand(L.w, L.h); const g = kontext(c), { w, h } = L; lager.set(id, c);
  const r = (f: string, x: number, y: number, a: number, b = 1) => { g.fillStyle = f; g.fillRect(x, y, a, b); };
  if (art === 'schloss') { for (let i = 0; i < w; i += 3) { const y1 = 14 + Math.round(i * 0.55), y2 = 14 + Math.round((w - i) * 0.55); for (const y of [y1, y2]) { r('#6a6480', i, y, 3, 3); r('#b9b6cf', i + (i % 2), y, 2, 1); } } r('#8a5a20', 10, 21, 14, 13); r('#ffc83e', 11, 22, 12, 11); r('#ffe68a', 12, 23, 10, 1); r('#7a7490', 12, 14, 10, 8); r('#d4d2e4', 13, 15, 8, 7); g.clearRect(15, 17, 4, 4); r('#5a3a30', 15, 25, 4, 3); r('#5a3a30', 16, 24, 2, 7); }
  if (art === 'eis') { g.globalAlpha = 0.5; r('#9fdcff', 1, 1, w - 2, h - 2); g.globalAlpha = 0.75; for (let i = 0; i < 9; i++) { r('#e8fbff', 4 + i, 14 - i, 2, 1); r('#e8fbff', 14 + i, 38 - i, 2, 1); } g.globalAlpha = 1; for (let x = 1; x < w - 1; x += 2) { const l = 3 + ((x * 7) % 5); r('#ffffff', x, 0, 2, l - 1); r('#c4ecff', x, l - 1, 1, 2); } for (let x = 2; x < w - 2; x += 3) r('#ffffff', x, h - 4 - ((x * 5) % 3), 3, 4); }
  if (art === 'schleife') { const [a, hell, d] = [['#ff5f8f', '#ffb0c8', '#b83468'], ['#8f5fe0', '#d0b4ff', '#5f3aa8'], ['#1fa8b8', '#8fe8e8', '#14707f'], ['#e89a1f', '#ffe08a', '#a8641c']][ton % 4]; r(d, 0, 39, w, 4); r(a, 0, 39, w, 3); r(hell, 0, 39, w, 1); const x = 17; for (const s of [-1, 1]) { const q = s < 0 ? x - 8 : x + 1; r(d, q, 36, 7, 10); r(a, q + 1, 36, 5, 8); r(hell, q + 2, 37, 2, 2); } r(d, x - 2, 37, 4, 7); r(hell, x - 1, 38, 2, 4); }
  if (art === 'mond') { r('#3f3580', 2, h - 14, w - 4, 11); for (const [x, y] of [[5, 36], [27, 34], [22, 40], [9, 41]]) r('#fff0a0', x, y, 1, 1); r('#ffe58a', 14, 34, 5, 8); r('#ffe58a', 13, 35, 2, 6); r('#3f3580', 17, 34, 4, 6); r('#a8f0d0', 24, 36, 1, 5); r('#a8f0d0', 23, 37, 3, 1); }
  if (art === 'schluessel') { r('#8a5a20', 5, 32, 24, 10); r('#5a3a7a', 6, 33, 22, 8); r('#ffd25a', 8, 34, 6, 6); r('#5a3a7a', 10, 36, 2, 2); r('#ffd25a', 14, 36, 11, 2); r('#ffd25a', 20, 38, 2, 2); r('#ffd25a', 23, 38, 2, 2); }
  return c;
}
