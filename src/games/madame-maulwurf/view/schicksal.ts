import { ORTE, teilVon } from '../sim/orte';
import { GROSS } from '../sim/grosse';
import { kontext, leinwand, type Bild } from './bild';
import { maleLand } from './gelaende';

const lager = new Map<string, HTMLCanvasElement>();
const merk = (id: string, f: () => HTMLCanvasElement) => { let c = lager.get(id); if (!c) lager.set(id, (c = f())); return c; };
const schatten = (g: CanvasRenderingContext2D, x: number, y: number, r: number) => { g.fillStyle = '#2a1a4a40'; for (let j = -3; j <= 3; j++) { const u = Math.sqrt(1 - (j / 3.6) ** 2) * r; g.fillRect(Math.round(x - u), Math.round(y - 2 + j * 0.8), Math.round(u * 2), 1); } };

/** What Mathilde saw: the guest, happy, with the thing it came to. */
export const schicksalsBild = (b: Bild, n: number) => merk(`s${n}`, () => {
  const { ort, gast, teil } = teilVon(n), o = ORTE[ort], w = 104, h = 82, c = maleLand(b, o.id, w, h, true), g = kontext(c), links = (gast + teil) % 2 === 0, x = links ? 36 : 68, d = links ? 73 : 31, ding = `d-${o.gaeste[gast].teile[teil].ding}`;
  schatten(g, x, h - 9, 14); schatten(g, d, h - 11, 13);
  b.auf(g, ding, 'idle', 0, d, h - 9); b.auf(g, `g-${o.gaeste[gast].id}`, 'froh', 0.02, x, h - 7, { flip: !links }); return c;
});
export const meisterBild = (b: Bild, ort: number) => merk(`m${ort}`, () => { const w = 104, h = 82, c = maleLand(b, ORTE[ort].id, w, h, true), g = kontext(c); schatten(g, 30, h - 9, 26); b.auf(g, 'wagen', 'idle', 0, 32, h - 7); schatten(g, 74, h - 7, 18); b.auf(g, 'mathilde', 'froh', 0, 74, h - 4); return c; });
/** Everybody around one table. */
export const festBild = (b: Bild) => merk('fest', () => {
  const w = 190, h = 176, c = maleLand(b, 'warte', w, h, true), g = kontext(c), alle = ORTE.flatMap((o) => o.gaeste.map((x) => x.id)), reihen = [9, 8, 8, 7]; let i = 0;
  reihen.forEach((n, r) => { const y = 92 + r * 26; for (let k = 0; k < n; k++, i++) { if (r === 3 && k === 3) { schatten(g, w / 2, y + 2, 22); b.auf(g, 'mathilde', 'froh', 0, w / 2, y + 2); i--; continue; } if (i >= alle.length) break; const x = (w * (k + 0.5)) / n; schatten(g, x, y, 11); b.auf(g, `g-${alle[(i * 13) % 32]}`, (i + r) % 3 ? 'froh' : 'idle', (i % 4) * 0.1, x, y); } });
  return c;
});

const FIGUR: Record<string, string> = { kruemel: 'd-keks', topf: 'd-suppe', schnecke: 'd-schnecke', brille: 'd-sonnenbrille', wolke: 'd-wolke', mond: 'd-vollmond', huepfer: 'd-huepfer', faden: 'd-faden', wurm: 'd-regenwurm', zwillinge: 'd-zwillinge', regenbogen: 'd-regenbogen', maulwurf: 'd-stern' };
const GRUND = ['#5a56b0', '#b0567a', '#3f8a8a', '#a8643c', '#4f7ab8', '#3f3580', '#4f8a4a', '#8a4a6a', '#7a5a8a', '#b84a60', '#5f8fd0', '#4a3f88'];
/** Face of a big card, in the old style: a frame of gold, stars above, a figure on a little hill. */
export const grosseBild = (b: Bild, id: string) => merk(`g${id}`, () => {
  const w = 42, h = 60, c = leinwand(w, h), g = kontext(c), i = Object.keys(GROSS).indexOf(id), r = (f: string, x: number, y: number, a: number, q: number) => { g.fillStyle = f; g.fillRect(x, y, a, q); };
  r('#5a4468', 2, 0, w - 4, h); r('#5a4468', 0, 2, w, h - 4); r('#5a4468', 1, 1, w - 2, h - 2); r('#fffaf0', 2, 1, w - 4, h - 3); r('#fffaf0', 1, 2, w - 2, h - 5); r('#d89a3a', 3, 3, w - 6, h - 7); r('#ffd86a', 3, 3, w - 6, 1); r(GRUND[i], 4, 4, w - 8, h - 9);
  g.save(); g.beginPath(); g.rect(4, 4, w - 8, h - 9); g.clip(); g.globalAlpha = 0.16; g.fillStyle = '#fff'; for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.283; g.beginPath(); g.moveTo(w / 2, 30); g.lineTo(w / 2 + Math.cos(a) * 60, 30 + Math.sin(a) * 60); g.lineTo(w / 2 + Math.cos(a + 0.26) * 60, 30 + Math.sin(a + 0.26) * 60); g.fill(); } g.restore();
  for (const [x, y] of [[9, 9], [w - 10, 9], [w >> 1, 7]]) { r('#ffe99a', x - 1, y, 3, 1); r('#ffe99a', x, y - 1, 1, 3); }
  for (let x = 4; x < w - 4; x++) { const y = 46 + Math.round(((x - w / 2) / 9) ** 2 * 0.9); if (y < h - 5) r('#00000038', x, y, 1, h - 5 - y); }
  const f = FIGUR[id], m = id === 'maulwurf' ? { h: 0 } : b.mass(f); if (id === 'maulwurf') { g.save(); g.beginPath(); g.rect(4, 4, w - 8, h - 9); g.clip(); b.auf(g, 'mathilde', 'idle', 0, w / 2, 82); g.restore(); } else b.auf(g, f, 'idle', 0, w / 2, Math.min(50, 32 + m.h / 2 + 3)); return c;
});
