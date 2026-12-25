import { KEKS, WOLKE, Wuerfel, deck, farbe, wert } from './karten.ts';
import { GROSS } from './grosse.ts';
import { MUSTER, deckel, type Platz } from './muster.ts';

/** What a table is made of. The same description always gives the same table. */
export interface Legung {
  muster: string; seed: number; zieh: number;
  /** Cards that fit on everything. */ wolken?: number;
  /** A frog sits on a card and hops on with every draw. */ frosch?: boolean;
  /** Locked cards; one other card carries the key. */ schloss?: number;
  /** Fireflies: taken within so many draws they leave a cookie. */ licht?: number;
  /** Frozen cards: only the fourth card of a chain or a later one. */ eis?: number;
  /** Pairs that only leave together. */ paare?: number;
  /** Two hands instead of one. */ pfoten?: 2;
  /** Moon cards grow by one with every draw. */ mond?: number;
  /** 0..1, how often a covered card fits the one above it. Makes long chains likelier. */ gunst?: number;
}
export type Zug = { t: 'karte'; i: number; p?: number } | { t: 'zieh' } | { t: 'keks' } | { t: 'pfote'; p: number } | { t: 'gross'; id: string; i?: number };
export interface Tisch {
  l: Legung; platz: Platz[]; auf: number[][]; schloss: number; schluessel: number; eis: number; mond: number;
  /** Last draw with which the firefly still shines, -1 for none. */ licht: number[]; paar: number[]; gross: string[];
}
export interface Stand {
  /** Bit per card still on the table. */ da: number;
  karten: number[]; stapel: number[]; pos: number; gezogen: number;
  hand: number[]; pfote: number; kette: number; farben: number; kekse: number; beste: number; frosch: number;
  mal: Record<string, number>; gleich: boolean; sprung: boolean; faden: boolean;
}
export type Ereignis =
  | { e: 'nimm'; i: number; p: number; k: number; kette: number; mit?: boolean } | { e: 'zieh'; k: number; p: number; riss: number } | { e: 'keksgegessen'; p: number }
  | { e: 'keks'; warum: 'farben' | 'licht'; i: number } | { e: 'schloss' } | { e: 'frosch'; von: number; nach: number } | { e: 'weg'; i: number } | { e: 'tausch'; i: number; p: number } | { e: 'gross'; id: string } | { e: 'fertig' };

export const KEKSE_MAX = 5;
const LICHTER = [2, 3, 4, 5, 6, 7];
const bit = (i: number) => 1 << i;
export const hatBit = (m: number, i: number) => (m & (1 << i)) !== 0;

export function gib(l: Legung, gross: string[] = [], start?: { zieh?: number; kekse?: number }): { tisch: Tisch; stand: Stand } {
  const platz = MUSTER[l.muster], n = platz.length, w = new Wuerfel(l.seed), zieh = start?.zieh ?? l.zieh, auf = deckel(platz);
  const karten = w.misch(deck(n + zieh + 8 > 52 ? 2 : 1));
  for (let i = n - 1; i >= 0; i--) if (auf[i].length && w.next() < (l.gunst ?? 0)) {
    const v = wert(karten[auf[i][w.int(auf[i].length)]]), m = karten.findIndex((k, j) => (j < i || j >= n) && [1, 12].includes(Math.abs(wert(k) - v)));
    if (m >= 0) [karten[i], karten[m]] = [karten[m], karten[i]];
  }
  const brett = karten.slice(0, n), stapel = karten.slice(n, n + 1 + zieh), extra = karten.slice(n + 1 + zieh, n + 4 + zieh);
  if (gross.includes('topf')) stapel.push(...extra);
  const frei = w.misch(Array.from({ length: n }, (_, i) => i)), nimm = (k: number, ok: (i: number) => boolean = () => true) => { const r: number[] = []; for (let j = 0; j < frei.length && r.length < k; ) if (ok(frei[j])) r.push(...frei.splice(j, 1)); else j++; return r; };
  for (const i of nimm(l.wolken ?? 0, (j) => auf[j].length > 0)) brett[i] = WOLKE;
  const paar = Array(n).fill(-1) as number[], licht = Array(n).fill(-1) as number[];
  for (let q = 0; q < (l.paare ?? 0); q++) { const [a] = nimm(1), [b] = nimm(1, (j) => !auf[a].includes(j) && !auf[j].includes(a)); if (b === undefined) break; paar[a] = b; paar[b] = a; }
  let schloss = 0, schluessel = -1;
  if (l.schloss) { [schluessel] = nimm(1, (j) => auf[j].length > 0); for (const i of nimm(l.schloss, (j) => !tief(auf, schluessel).has(j))) schloss |= bit(i); }
  let eis = 0; for (const i of nimm(l.eis ?? 0)) eis |= bit(i);
  let mond = 0; for (const i of nimm(l.mond ?? 0)) mond |= bit(i);
  nimm(l.licht ?? 0).forEach((i) => { licht[i] = Math.min(LICHTER[LICHTER.length - 1], LICHTER[0] + Math.floor(tief(auf, i).size / 3) + w.int(2)); });
  const offen = platz.flatMap((_, i) => (auf[i].length ? [] : [i])), hand = l.pfoten ? [stapel.shift()!, stapel.shift()!] : [stapel.shift()!];
  const tisch: Tisch = { l, platz, auf, schloss, schluessel, eis, mond, licht, paar, gross };
  const mal: Record<string, number> = {}; for (const g of gross) if (GROSS[g]?.mal) mal[g] = GROSS[g].mal;
  return { tisch, stand: { da: n >= 31 ? 0x7fffffff : bit(n) - 1, karten: brett, stapel, pos: 0, gezogen: 0, hand, pfote: 0, kette: 0, farben: 0, kekse: Math.min(KEKSE_MAX, (start?.kekse ?? 0) + (gross.includes('kruemel') ? 1 : 0)), beste: 0, frosch: l.frosch ? offen[w.int(offen.length)] : -1, mal, gleich: false, sprung: false, faden: false } };
}
/** Everything that has to go before card i is free. */
function tief(auf: number[][], i: number, r = new Set<number>()) { for (const j of auf[i]) if (!r.has(j)) { r.add(j); tief(auf, j, r); } return r; }

export const wertJetzt = (t: Tisch, s: Stand, i: number) => { const v = wert(s.karten[i]); return v && hatBit(t.mond, i) ? ((v - 1 + s.gezogen) % 13) + 1 : v; };
/** The card as it counts right now, moon cards grown. */
export const karteJetzt = (t: Tisch, s: Stand, i: number) => { const k = s.karten[i]; return k < 52 && hatBit(t.mond, i) ? farbe(k) * 13 + wertJetzt(t, s, i) - 1 : k; };
export const frei = (t: Tisch, s: Stand, i: number) => { if (!hatBit(s.da, i)) return false; for (const j of t.auf[i]) if (hatBit(s.da, j)) return false; return true; };
export const zu = (t: Tisch, s: Stand, i: number) => hatBit(t.schloss, i) && hatBit(s.da, t.schluessel);
export const gefroren = (t: Tisch, s: Stand, i: number) => hatBit(t.eis, i) && s.kette < 3;
export const leuchtet = (t: Tisch, s: Stand, i: number) => t.licht[i] >= s.gezogen;
export function passtWert(s: Stand, a: number, b: number) {
  if (!a || !b) return true; const d = Math.abs(a - b);
  return d === 1 || d === 12 || (s.gleich && d === 0) || (s.sprung && (d === 2 || d === 11));
}
export type Grund = 'verdeckt' | 'frosch' | 'schloss' | 'eis' | 'paar' | 'wert';
/** Why a card cannot leave, or null if it can. */
export function warum(t: Tisch, s: Stand, i: number, p?: number): Grund | null {
  if (!frei(t, s, i)) return 'verdeckt';
  if (s.frosch === i) return 'frosch';
  if (zu(t, s, i)) return 'schloss';
  const q = t.paar[i]; if (q >= 0 && hatBit(s.da, q) && (!frei(t, s, q) || s.frosch === q)) return 'paar';
  if (gefroren(t, s, i)) return 'eis';
  return pfoteFuer(t, s, i, p) < 0 ? 'wert' : null;
}
export function pfoteFuer(t: Tisch, s: Stand, i: number, p?: number) {
  const v = wertJetzt(t, s, i), ok = (q: number) => q < s.hand.length && passtWert(s, v, wert(s.hand[q]));
  if (p !== undefined) return ok(p) ? p : -1;
  return ok(s.pfote) ? s.pfote : ok(1 - s.pfote) ? 1 - s.pfote : -1;
}
export const rest = (s: Stand) => s.stapel.length - s.pos + s.kekse;
export const gewonnen = (s: Stand) => s.da === 0;
export const spielbar = (t: Tisch, s: Stand) => { const r: number[] = []; for (let i = 0; i < t.platz.length; i++) if (hatBit(s.da, i) && !warum(t, s, i)) r.push(i); return r; };
export const zahl = (m: number) => { let n = 0; for (let x = m; x; x &= x - 1) n++; return n; };
/** Nothing is left to do except taking something back. */
export const still = (t: Tisch, s: Stand) => !gewonnen(s) && s.pos >= s.stapel.length && !s.kekse && !spielbar(t, s).length && !Object.entries(s.mal).some(([g, n]) => n > 0 && darfGross(t, s, g) && g !== 'faden');

export function darfGross(t: Tisch, s: Stand, id: string, i?: number): boolean {
  if (!(s.mal[id] > 0) || gewonnen(s)) return false;
  const jede = (f: (i: number) => boolean) => (i !== undefined ? f(i) : t.platz.some((_, j) => f(j)));
  if (id === 'schnecke') return s.stapel.length - s.pos > 1;
  if (id === 'huepfer') return !s.sprung;
  if (id === 'zwillinge') return !s.gleich;
  if (id === 'faden') return !s.faden;
  if (id === 'wolke') return jede((j) => frei(t, s, j) && s.frosch !== j);
  if (id === 'wurm') return s.hand[s.pfote] < 52 && jede((j) => frei(t, s, j) && s.frosch !== j && s.karten[j] < 52 && !zu(t, s, j) && t.paar[j] < 0 && !hatBit(t.mond, j));
  return false;
}

/** Plays a move. Null if it is not allowed; the old state stays as it was. */
export function tu(t: Tisch, alt: Stand, z: Zug): { s: Stand; ev: Ereignis[] } | null {
  const s: Stand = { ...alt, hand: alt.hand.slice(), mal: alt.mal }, ev: Ereignis[] = [], schlossWar = t.schloss && hatBit(alt.da, t.schluessel);
  const gibKeks = (warum: 'farben' | 'licht', i: number) => { for (let n = t.gross.includes('maulwurf') ? 2 : 1; n--; ) if (s.kekse < KEKSE_MAX) { s.kekse++; ev.push({ e: 'keks', warum, i }); } };
  const weg = (i: number, p: number, mit: boolean) => {
    const k = karteJetzt(t, s, i); s.da &= ~bit(i); s.hand[p] = k; s.kette++; s.beste = Math.max(s.beste, s.kette); ev.push({ e: 'nimm', i, p, k, kette: s.kette, mit });
    if (leuchtet(t, s, i)) gibKeks('licht', i);
    const f = farbe(k); if (f >= 0) { s.farben |= 1 << f; if (zahl(s.farben) >= (t.gross.includes('regenbogen') ? 3 : 4)) { s.farben = 0; gibKeks('farben', i); } }
  };
  if (z.t === 'karte') {
    if (warum(t, alt, z.i, z.p)) return null;
    const p = pfoteFuer(t, alt, z.i, z.p); s.pfote = p; weg(z.i, p, false); s.sprung = false;
    const q = t.paar[z.i]; if (q >= 0 && hatBit(s.da, q)) weg(q, p, true);
  } else if (z.t === 'zieh') {
    if (s.pos >= s.stapel.length || gewonnen(s)) return null;
    const riss = s.faden ? 0 : s.kette; s.hand[s.pfote] = s.stapel[s.pos++]; s.gezogen++; if (!s.faden) { s.kette = 0; s.farben = 0; } s.faden = false; s.gleich = false;
    ev.push({ e: 'zieh', k: s.hand[s.pfote], p: s.pfote, riss });
    if (s.frosch >= 0) for (let n = t.platz.length, d = 1; d < n; d++) { const j = (s.frosch + d) % n; if (frei(t, s, j)) { ev.push({ e: 'frosch', von: s.frosch, nach: j }); s.frosch = j; break; } }
  } else if (z.t === 'keks') {
    if (!s.kekse || s.hand[s.pfote] === KEKS || gewonnen(s)) return null;
    s.kekse--; s.hand[s.pfote] = KEKS; ev.push({ e: 'keksgegessen', p: s.pfote });
  } else if (z.t === 'pfote') {
    if (z.p === s.pfote || z.p >= s.hand.length || z.p < 0) return null; s.pfote = z.p;
  } else {
    if (!darfGross(t, alt, z.id, z.i) || (GROSS[z.id].ziel && z.i === undefined)) return null;
    s.mal = { ...s.mal, [z.id]: s.mal[z.id] - 1 }; ev.push({ e: 'gross', id: z.id });
    if (z.id === 'schnecke') { const r = s.stapel.slice(), k = r.splice(s.pos, 1)[0]; r.push(k); s.stapel = r; }
    if (z.id === 'huepfer') s.sprung = true; if (z.id === 'zwillinge') s.gleich = true; if (z.id === 'faden') s.faden = true;
    if (z.id === 'wolke') { const q = t.paar[z.i!]; s.da &= ~bit(z.i!); ev.push({ e: 'weg', i: z.i! }); if (q >= 0 && hatBit(s.da, q)) { s.da &= ~bit(q); ev.push({ e: 'weg', i: q }); } }
    if (z.id === 'wurm') { const r = s.karten.slice(), k = r[z.i!]; r[z.i!] = s.hand[s.pfote]; s.hand[s.pfote] = k; s.karten = r; ev.push({ e: 'tausch', i: z.i!, p: s.pfote }); }
  }
  if (schlossWar && !hatBit(s.da, t.schluessel)) ev.push({ e: 'schloss' });
  // A frog alone on the only free card gets bored and leaves.
  if (s.frosch >= 0) { let andere = false; for (let i = 0; i < t.platz.length && !andere; i++) andere = i !== s.frosch && frei(t, s, i); if (!andere || !hatBit(s.da, s.frosch) || s.pos >= s.stapel.length) { ev.push({ e: 'frosch', von: s.frosch, nach: -1 }); s.frosch = -1; } }
  if (gewonnen(s)) ev.push({ e: 'fertig' });
  return { s, ev };
}
/** Where the frog goes with the next draw. */
export function froschNaechstes(t: Tisch, s: Stand) { if (s.frosch < 0) return -1; for (let n = t.platz.length, d = 1; d < n; d++) { const j = (s.frosch + d) % n; if (frei(t, s, j)) return j; } return -1; }
/** Moves as short text, for saves. */
export const alsText = (z: Zug) => (z.t === 'karte' ? `${z.i}${z.p === undefined ? '' : `/${z.p}`}` : z.t === 'zieh' ? 'z' : z.t === 'keks' ? 'k' : z.t === 'pfote' ? `p${z.p}` : `g${z.id}${z.i === undefined ? '' : `/${z.i}`}`);
export function ausText(s: string): Zug {
  if (s === 'z') return { t: 'zieh' }; if (s === 'k') return { t: 'keks' }; if (s[0] === 'p') return { t: 'pfote', p: Number(s.slice(1)) };
  if (s[0] === 'g') { const [id, i] = s.slice(1).split('/'); return { t: 'gross', id, i: i === undefined ? undefined : Number(i) }; }
  const [i, p] = s.split('/'); return { t: 'karte', i: Number(i), p: p === undefined ? undefined : Number(p) };
}
