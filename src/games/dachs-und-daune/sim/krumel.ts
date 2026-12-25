import type { Ding } from './dinge';
import { TIERE, type Ort, type Punkt, type Tier } from './typen';

/** Small puzzles without end. Each one is searched completely before it is handed out, so there is always exactly one answer. */
export type Zufall = () => number;
export const zufall = (seed: number): Zufall => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const mische = <T>(l: readonly T[], z: Zufall): T[] => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(z() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const nimm = <T>(l: readonly T[], z: Zufall) => l[Math.floor(z() * l.length)];
export const RUF: Record<Tier, string> = { daune: 'Daune', dachs: 'Herr Dachs', pauline: 'Pauline', fridolin: 'Fridolin', estella: 'Estella', pips: 'Pips', kasimir: 'Kasimir', ottilie: 'Ottilie', wendelin: 'Wendelin', finja: 'Finja', hanno: 'Hanno', schorsch: 'Schorsch', rocco: 'Rocco', olga: 'Olga', schneemann: 'Der Schneemann' };
const GAESTE = TIERE.filter((t) => t !== 'daune' && t !== 'dachs' && t !== 'schneemann');

/* ---- Wer sitzt wo? ---- */
export interface Gabe { ding: Ding; wen: string }
export const GABEN: Gabe[] = [{ ding: 'torte', wen: 'die Torte' }, { ding: 'tee', wen: 'den Tee' }, { ding: 'keks', wen: 'den Keks' }, { ding: 'laterne', wen: 'die Laterne' }, { ding: 'radio', wen: 'das Radio' }, { ding: 'kaktus', wen: 'den Kaktus' }, { ding: 'vase', wen: 'die Vase' }, { ding: 'buch', wen: 'das Buch' }];
export interface Hinweis { text: string; gilt(platz: number[], gabe: number[]): boolean }
export interface Sitzfall { art: 'sitz'; stufe: number; gaeste: Tier[]; gaben: Gabe[]; hinweise: Hinweis[]; platz: number[]; gabe: number[] }
const wechsel = (n: number): number[][] => (n === 0 ? [[]] : wechsel(n - 1).flatMap((p) => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)])));

/** `platz[g]` is the seat of guest g, `gabe[g]` what the guest brought. */
export function sitzfall(stufe: number, z: Zufall): Sitzfall {
  const n = [3, 4, 5][stufe], mit = stufe > 0, gaeste = mische(GAESTE, z).slice(0, n), gaben = mit ? mische(GABEN, z).slice(0, n) : [];
  const alleP = wechsel(n), alleG = mit ? alleP : [[]], platz = nimm(alleP, z), gabe = nimm(alleG, z);
  const N = gaeste.map((g) => RUF[g]), h: Hinweis[] = [], sag = (text: string, gilt: Hinweis['gilt']) => { if (gilt(platz, gabe)) h.push({ text, gilt }); };
  const bei = (p: number[], g: number[], d: number) => p[g.indexOf(d)];
  for (let a = 0; a < n; a++) {
    if (stufe < 2) sag(`${N[a]} sitzt ganz links.`, (p) => p[a] === 0), sag(`${N[a]} sitzt ganz rechts.`, (p) => p[a] === n - 1);
    sag(`${N[a]} sitzt nicht am Rand.`, (p) => p[a] > 0 && p[a] < n - 1); if (n > 3) sag(`${N[a]} sitzt am Rand.`, (p) => p[a] === 0 || p[a] === n - 1);
    if (n % 2) sag(`${N[a]} sitzt genau in der Mitte.`, (p) => p[a] === (n - 1) / 2);
    for (let b = 0; b < n; b++) if (a !== b) {
      if (a < b) sag(`${N[a]} und ${N[b]} sitzen nebeneinander.`, (p) => Math.abs(p[a] - p[b]) === 1), sag(`${N[a]} und ${N[b]} sitzen nicht nebeneinander.`, (p) => Math.abs(p[a] - p[b]) !== 1);
      sag(`${N[a]} sitzt weiter links als ${N[b]}.`, (p) => p[a] < p[b]); if (stufe < 2) sag(`${N[a]} sitzt direkt rechts neben ${N[b]}.`, (p) => p[a] === p[b] + 1);
    }
    gaben.forEach((x, d) => {
      if (stufe < 2) sag(`${N[a]} hat ${x.wen} dabei.`, (_, g) => g[a] === d);
      sag(`${N[a]} hat ${x.wen} nicht dabei.`, (_, g) => g[a] !== d);
      sag(`${N[a]} sitzt direkt neben dem Gast, der ${x.wen} hat.`, (p, g) => Math.abs(p[a] - bei(p, g, d)) === 1);
      sag(`Wer ${x.wen} hat, sitzt weiter rechts als ${N[a]}.`, (p, g) => bei(p, g, d) > p[a]);
    });
  }
  gaben.forEach((x, d) => {
    sag(`Wer ${x.wen} hat, sitzt am Rand.`, (p, g) => bei(p, g, d) === 0 || bei(p, g, d) === n - 1);
    gaben.forEach((y, e) => { if (d !== e) sag(`Wer ${x.wen} hat, sitzt direkt links neben dem Gast, der ${y.wen} hat.`, (p, g) => bei(p, g, d) + 1 === bei(p, g, e)); });
  });
  // Take clues only while they rule something out, then drop every one that turned out to be unnecessary.
  type Lage = [number[], number[]]; const lagen: Lage[] = alleP.flatMap((p) => alleG.map((g): Lage => [p, g]));
  const eindeutig = (l: Hinweis[]) => { let c = 0; for (const [p, g] of lagen) if (l.every((x) => x.gilt(p, g)) && ++c > 1) return false; return c === 1; };
  const auswahl = () => {
  let offen = lagen; const wahl: Hinweis[] = [];
  for (const x of mische(h, z)) { if (offen.length === 1) break; const rest = offen.filter(([p, g]) => x.gilt(p, g)); if (rest.length < offen.length) { wahl.push(x); offen = rest; } }
  for (const x of [...wahl]) { const ohne = wahl.filter((y) => y !== x); if (eindeutig(ohne)) wahl.splice(wahl.indexOf(x), 1); }
  return wahl;
  };
  let wahl = auswahl(); for (let i = 0; i < 8; i++) { const w = auswahl(); if (w.length < wahl.length) wahl = w; }
  return { art: 'sitz', stufe, gaeste, gaben, hinweise: wahl, platz, gabe };
}

/* ---- Wer flunkert? ---- */
export interface Behauptung { wer: number; text: string; wahr(taeter: number, luegt: boolean[]): boolean }
export interface Flunkerfall { art: 'flunker'; stufe: number; gaeste: Tier[]; beute: string; ding: Ding; luegner: number; sagen: Behauptung[]; taeter: number; luegt: boolean[] }
const BEUTE: [Ding, string][] = [['keks', 'den letzten Keks gemopst'], ['hut', 'den Hut von Herrn Dachs versteckt'], ['wecker', 'den Wecker auf drei Uhr gestellt'], ['schere', 'die Schere nicht zurückgelegt'], ['fischglas', 'den Goldfisch doppelt gefüttert'], ['torte', 'die Torte angeschnitten'], ['laterne', 'die Laterne brennen lassen'], ['teekanne', 'die Teekanne leer zurückgestellt'], ['schach', 'beim Schach eine Figur verrückt'], ['pokal', 'aus dem Pokal getrunken']];
/** All combinations of culprit and liars that fit; exactly `luegner` of the guests lie. */
export function deutungen(f: Pick<Flunkerfall, 'gaeste' | 'sagen' | 'luegner'>) {
  const n = f.gaeste.length, r: { taeter: number; luegt: boolean[] }[] = [];
  for (let t = 0; t < n; t++) for (let m = 0; m < 1 << n; m++) { const l = Array.from({ length: n }, (_, i) => !!(m & (1 << i))); if (l.filter(Boolean).length === f.luegner && f.sagen.every((s) => s.wahr(t, l) !== l[s.wer])) r.push({ taeter: t, luegt: l }); }
  return r;
}
export function flunkerfall(stufe: number, z: Zufall): Flunkerfall {
  const n = [3, 4, 5][stufe], luegner = [1, 1, 2][stufe], [ding, beute] = nimm(BEUTE, z);
  for (;;) {
    const gaeste = mische(GAESTE, z).slice(0, n), N = gaeste.map((g) => RUF[g]);
    const sagen = gaeste.map((_, wer): Behauptung => {
      const andere = mische(gaeste.map((__, i) => i).filter((i) => i !== wer), z), [a, b] = andere, k = z();
      if (k < 0.2) return { wer, text: 'Ich war es nicht!', wahr: (t) => t !== wer };
      if (k < 0.45) return { wer, text: `${N[a]} war es!`, wahr: (t) => t === a };
      if (k < 0.62) return { wer, text: `${N[a]} war es nicht.`, wahr: (t) => t !== a };
      if (k < 0.8) return { wer, text: `${N[a]} oder ${N[b]}, eins von beiden Tieren war es.`, wahr: (t) => t === a || t === b };
      if (k < 0.92 || n < 4) return { wer, text: `${N[a]} flunkert!`, wahr: (_t, l) => l[a] };
      return { wer, text: `${N[a]} und ${N[b]} sagen beide die Wahrheit.`, wahr: (_t, l) => !l[a] && !l[b] };
    });
    const l = deutungen({ gaeste, sagen, luegner });
    if (l.length === 1 && new Set(sagen.map((s) => s.text)).size === n) return { art: 'flunker', stufe, gaeste, beute, ding, luegner, sagen, ...l[0] };
  }
}

/* ---- Fundbüro ---- */
export interface Fundfall { art: 'fund'; stufe: number; ort: Ort; liegt: { ding: Ding; at: Punkt; links: boolean }[]; gesucht: Ding[] }
export const FUNDSACHEN: Ding[] = ['torte', 'muetze', 'kanne', 'tee', 'buch', 'feder', 'stoepsel', 'spieldose', 'schluessel', 'kranich', 'socke', 'flasche', 'kette', 'lok', 'turm', 'teekanne', 'globus', 'fischglas', 'kaktus', 'radio', 'pokal', 'vase', 'wecker', 'laterne', 'schere', 'oel', 'keks', 'hut', 'koffer', 'marke', 'schlitten', 'moehre', 'wachs', 'paket', 'leim', 'stern', 'rakete', 'wolle', 'stecker'];
const FUNDORTE: Ort[] = ['baeckerei', 'marktplatz', 'waschsalon', 'garten', 'theater', 'unterbuehne', 'speisewagen', 'schlafwagen', 'hafen', 'leuchtturm', 'werkstatt', 'troedel', 'bibliothek', 'buero', 'wintermarkt', 'eissee', 'postamt'];
/** `feste`: places in a room where things can stand, besides the floor. */
export function fundfall(stufe: number, z: Zufall, feste: (ort: Ort) => Punkt[]): Fundfall {
  const ort = nimm(FUNDORTE, z), viele = [9, 13, 17][stufe], n = [4, 5, 6][stufe], dinge = mische(FUNDSACHEN, z).slice(0, viele), orte: Punkt[] = [];
  const frei = (p: Punkt) => orte.every((o) => Math.abs(o[0] - p[0]) > 1.1 || Math.abs(o[1] * 0.94 - o[2] * 0.34 - (p[1] * 0.94 - p[2] * 0.34)) > 0.95);
  for (const p of mische(feste(ort), z)) if (orte.length < viele / 2 && Math.abs(p[0]) < 9 && frei(p)) orte.push(p);
  for (let i = 0; orte.length < viele && i < 4000; i++) { const p: Punkt = [Math.round((z() * 18 - 9) * 10) / 10, 0, Math.round((z() * 5.4 - 1.5) * 10) / 10]; if (frei(p)) orte.push(p); }
  const liegt = orte.map((at, i) => ({ ding: dinge[i], at, links: z() < 0.5 }));
  return { art: 'fund', stufe, ort, liegt, gesucht: mische(liegt.map((l) => l.ding), z).slice(0, n) };
}

export type Krumel = Sitzfall | Flunkerfall | Fundfall;
export const ARTEN = ['sitz', 'flunker', 'fund'] as const;
export type Krumelart = (typeof ARTEN)[number];
export const krumel = (art: Krumelart, stufe: number, seed: number, feste: (ort: Ort) => Punkt[]): Krumel => { const z = zufall(seed); return art === 'sitz' ? sitzfall(stufe, z) : art === 'flunker' ? flunkerfall(stufe, z) : fundfall(stufe, z, feste); };
