import type { Level } from './sim/regeln';
import reise from './sim/reise.json';
import tage from './sim/tage.json';
import { ANFANG, LOEHNE, STUFE, offen, type Lohn } from './sim/lohn';
import { FREUNDE, SEITEN, schwelle } from './sim/freunde';
import { isAnimal, kindOf } from './sim/regeln';
import { SCHICHTEN } from './sim/stellwerk';

export const REISE = reise as Level[], TAGE = tage as Level[];
export const PRO = 15, WELT = 9;
/** Stations that work off the delay. The stretch after them is a present: whoever rides it arrives too early. */
export const HEIM = 120;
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
  /** Wishes granted per passenger, pages of the friends' book already read, and the wish that is open in the valley. */
  lieb: number[]; gelesen: number[]; wunsch: { kind: number; id: string } | null; wunschAb: number;
}
export const frisch = (): Stand => ({ sterne: Array(WELT * PRO).fill(0), letzte: 0, tage: {}, schicht: Array(SCHICHTEN.length).fill(0), endlos: Array(SCHICHTEN.length).fill(0), lack: 'himbeer', hut: '', rauch: 'wolke', pfiff: 'tuut', gehoert: [], gesehen: 0, tal: leeresTal(), offen: null, fahrten: 0, heim: 0, lieb: Array(7).fill(0), gelesen: Array(7).fill(0), wunsch: null, wunschAb: 0 });
/** Saves from before the ninth stretch have fewer stations. */
export const nachtragen = (s: Stand) => { while (s.sterne.length < WELT * PRO) s.sterne.push(0); };
export const bits = (b: number) => (b & 1) + ((b >> 1) & 1) + ((b >> 2) & 1);
export const stempel = (s: Stand) => s.sterne.reduce((n, b) => n + bits(b), 0) + s.schicht.reduce((n, b) => n + bits(b), 0) + Object.keys(s.tage).length;
export const geschafft = (s: Stand, w: number) => s.sterne.slice(w * PRO, (w + 1) * PRO).filter(Boolean).length;
export const weltOffen = (s: Stand, w: number) => w === 0 || (w < WELT && geschafft(s, w - 1) >= TOR);
/** Three stations ahead stay open, so one hard nut never stops the journey. */
export const levelOffen = (s: Stand, n: number) => { const w = Math.floor(n / PRO); return weltOffen(s, w) && n - w * PRO < geschafft(s, w) + 3; };
export const naechstes = (s: Stand) => { for (let n = 0; n < WELT * PRO; n++) if (!s.sterne[n] && levelOffen(s, n)) return n; return 0; };
export const hat = (s: Stand, art: Lohn['art'], id: string) => (art === 'deko' && ANFANG.includes(id)) || (art === 'lack' && id === 'himbeer') || (art === 'rauch' && id === 'wolke') || (art === 'pfiff' && id === 'tuut') || (art === 'hut' && !id) || offen(stempel(s)).some((l) => l.art === art && l.id === id);
export const naechsterLohn = (s: Stand) => { const n = stempel(s), i = Math.floor(n / STUFE); return i < LOEHNE.length ? { lohn: LOEHNE[i], rest: (i + 1) * STUFE - n, teil: (n % STUFE) / STUFE } : null; };
export const schichtOffen = (s: Stand, n: number) => s.sterne.filter(Boolean).length >= 5 && (n === 0 || (s.schicht[n - 1] & 1) === 1);
const dauer = (left: number) => { const y = Math.floor(left / 365), d = left % 365; return [y ? `${y} ${y === 1 ? 'Jahr' : 'Jahre'}` : '', d ? `${d} ${d === 1 ? 'Tag' : 'Tage'}` : ''].filter(Boolean).join(', '); };
/** Seven years, worked off station by station. After that the train comes a day earlier with every ride through the clouds. */
export function verspaetung(s: Stand) {
  const left = Math.round(2555 * (1 - s.sterne.slice(0, HEIM).filter(Boolean).length / HEIM)), extra = s.sterne.slice(HEIM).filter(Boolean).length;
  return left ? dauer(left) : extra ? `${extra} ${extra === 1 ? 'Tag' : 'Tage'} zu früh` : 'keine';
}
export const heute = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
/** Day 0 is 2026-12-25; the list must keep its order. */
export const TAG0 = 20812;
export const tagLevel = (day: number) => TAGE[(((day - TAG0) % TAGE.length) + TAGE.length) % TAGE.length];
export function serie(s: Stand, day = heute()) { let n = 0, d = s.tage[day] ? day : day - 1; while (s.tage[d]) { n++; d--; } return n; }

/* ------------------------------------------------------------- friends */
const zaehle = (l: Level) => { const n = Array(7).fill(0) as number[]; for (const ch of l.map) if (isAnimal(ch)) n[kindOf(ch)]++; return n; };
const JE = REISE.map(zaehle), ALLE = FREUNDE.map((_, k) => JE.reduce((n, l) => n + l[k], 0));
/** How often everybody got home. It follows from the rides, so the same ride never counts twice. */
export const gebracht = (s: Stand) => { const n = [...s.lieb].map((x) => x * 2); s.sterne.forEach((b, i) => { if (b) JE[i].forEach((x, k) => { n[k] += x; }); }); for (const d of Object.keys(s.tage)) zaehle(tagLevel(Number(d))).forEach((x, k) => { n[k] += x; }); return n; };
/** Open pages in the friends' book, 0 to 5 each. */
export const seiten = (s: Stand) => gebracht(s).map((n, k) => { let i = 0; while (i < SEITEN && n >= schwelle(ALLE[k], i)) i++; return i; });
export const bisSeite = (s: Stand, k: number) => { const n = gebracht(s)[k], i = seiten(s)[k]; return i < SEITEN ? { fehlt: schwelle(ALLE[k], i) - n, teil: n / schwelle(ALLE[k], i) } : null; };
