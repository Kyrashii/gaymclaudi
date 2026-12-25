import type { Level } from './sim/regeln';
import reise from './sim/reise.json';
import tage from './sim/tage.json';
import { ANFANG, LOEHNE, STUFE, offen, type Lohn } from './sim/lohn';
import { SCHICHTEN } from './sim/stellwerk';

export const REISE = reise as Level[], TAGE = tage as Level[];
export const PRO = 15, WELT = 8;
/** Stations of a stretch that must be reached before the next one opens. */
export const TOR = 9;
export interface Tal { w: number; h: number; /** Connections of every cell as bits r d l u, 0 for none. */ gleis: number[]; ding: string[]; boden: string; wagen: number }
/** Rails around a rectangle, as connections r d l u. */
export const ring = (w: number, h: number, x: number, y: number, bw: number, bh: number) => Array.from({ length: w * h }, (_, i) => {
  const u = (i % w) - x, v = Math.floor(i / w) - y; if (u < 0 || v < 0 || u >= bw || v >= bh || (u > 0 && v > 0 && u < bw - 1 && v < bh - 1)) return 0;
  const edge = v === 0 || v === bh - 1, side = u === 0 || u === bw - 1; return (edge && u < bw - 1 ? 1 : 0) | (side && v < bh - 1 ? 2 : 0) | (edge && u > 0 ? 4 : 0) | (side && v > 0 ? 8 : 0);
});
/** The valley starts with a small loop and one neighbour, the rest is up to the player. */
export const leeresTal = (): Tal => ({ w: 7, h: 10, gleis: ring(7, 10, 1, 3, 4, 4), ding: Array(70).fill('').map((_, i) => (i === 30 ? 'h-1' : i === 37 ? 'busch' : '')), boden: 'wiese', wagen: 2 });
export interface Stand {
  /** Bits per level: 1 arrived, 2 on par, 4 with the stamp. */
  sterne: number[]; letzte: number; tage: Record<string, number>; schicht: number[]; endlos: number[];
  lack: string; hut: string; rauch: string; pfiff: string; gehoert: string[]; gesehen: number; tal: Tal; offen: { n: number; moves: string } | null; fahrten: number; heim: number;
}
export const frisch = (): Stand => ({ sterne: Array(120).fill(0), letzte: 0, tage: {}, schicht: Array(SCHICHTEN.length).fill(0), endlos: Array(SCHICHTEN.length).fill(0), lack: 'himbeer', hut: '', rauch: 'wolke', pfiff: 'tuut', gehoert: [], gesehen: 0, tal: leeresTal(), offen: null, fahrten: 0, heim: 0 });
export const bits = (b: number) => (b & 1) + ((b >> 1) & 1) + ((b >> 2) & 1);
export const stempel = (s: Stand) => s.sterne.reduce((n, b) => n + bits(b), 0) + s.schicht.reduce((n, b) => n + bits(b), 0) + Object.keys(s.tage).length;
export const geschafft = (s: Stand, w: number) => s.sterne.slice(w * PRO, (w + 1) * PRO).filter(Boolean).length;
export const weltOffen = (s: Stand, w: number) => w === 0 || (w < WELT && geschafft(s, w - 1) >= TOR);
/** Three stations ahead stay open, so one hard nut never stops the journey. */
export const levelOffen = (s: Stand, n: number) => { const w = Math.floor(n / PRO); return weltOffen(s, w) && n - w * PRO < geschafft(s, w) + 3; };
export const naechstes = (s: Stand) => { for (let n = 0; n < 120; n++) if (!s.sterne[n] && levelOffen(s, n)) return n; return 0; };
export const hat = (s: Stand, art: Lohn['art'], id: string) => (art === 'deko' && ANFANG.includes(id)) || (art === 'lack' && id === 'himbeer') || (art === 'rauch' && id === 'wolke') || (art === 'pfiff' && id === 'tuut') || (art === 'hut' && !id) || offen(stempel(s)).some((l) => l.art === art && l.id === id);
export const naechsterLohn = (s: Stand) => { const n = stempel(s), i = Math.floor(n / STUFE); return i < LOEHNE.length ? { lohn: LOEHNE[i], rest: (i + 1) * STUFE - n, teil: (n % STUFE) / STUFE } : null; };
export const schichtOffen = (s: Stand, n: number) => s.sterne.filter(Boolean).length >= 5 && (n === 0 || (s.schicht[n - 1] & 1) === 1);
/** Seven years, worked off station by station. */
export function verspaetung(s: Stand) { const left = Math.round(2555 * (1 - s.sterne.filter(Boolean).length / 120)), y = Math.floor(left / 365), d = left % 365, j = y ? `${y} ${y === 1 ? 'Jahr' : 'Jahre'}` : '', t = d || !y ? `${d} ${d === 1 ? 'Tag' : 'Tage'}` : ''; return left ? [j, t].filter(Boolean).join(', ') : 'keine'; }
export const heute = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
/** Day 0 is 2026-12-25; the list must keep its order. */
export const TAG0 = 20812;
export const tagLevel = (day: number) => TAGE[(((day - TAG0) % TAGE.length) + TAGE.length) % TAGE.length];
export function serie(s: Stand, day = heute()) { let n = 0, d = s.tage[day] ? day : day - 1; while (s.tage[d]) { n++; d--; } return n; }
