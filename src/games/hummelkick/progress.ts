import type { Save } from '@kit';
import { FIGUREN, FIGUR_IDS, PLATZ_IDS, SPIELE, STAT_IDS, STERNE_FUER, spiel, type FigurId, type PlatzId, type Spiel, type Stat, type Stats } from './sim/data';
import { FREISTOESSE } from './sim/freistoss';
import type { Kader, Stand, World } from './sim/world';

export type Modus = 'saison' | 'tag' | 'endlos';
/** Everything needed to start a match again, also after the tab was killed. */
export interface Partie { modus: Modus; id: string; platz: PlatzId; gast: FigurId[]; plus: number; staerke: number; seed: number; runde: number }
export type Schweif = 'pollen' | 'regenbogen' | 'blasen' | 'herzen' | 'funken' | 'schnee';
export const SCHWEIFE: Record<Schweif, [name: string, preis: number]> = { pollen: ['Blütenstaub', 0], blasen: ['Seifenblasen', 120], herzen: ['Herzchen', 200], schnee: ['Schneeflocken', 280], funken: ['Funkenflug', 380], regenbogen: ['Regenbogen', 600] };
export const FARBEN = ['#e8505a', '#ff8a3c', '#ffc93c', '#6fc26a', '#2f9d74', '#5fd0ea', '#4f8fe0', '#8f6fe0', '#ff8fb8', '#8a5a42', '#4a4570', '#fff4e0'];

export const FRISCH = {
  /** Per match: 1 won, 2 and 4 the two extras. */
  sterne: {} as Record<string, number>, nektar: 0, kader: ['moppel', 'pieks', 'flitzi', 'lotti'] as FigurId[], team: ['moppel', 'pieks', 'flitzi', 'lotti'] as FigurId[],
  training: {} as Partial<Record<FigurId, Partial<Stats>>>, trikot: ['#e8505a', '#fff4e0'], schweif: 'pollen' as Schweif, schweife: ['pollen'] as Schweif[], platz: 'wiese' as PlatzId,
  tag: { datum: 0, runde: 0, pokale: 0 }, endlos: 0, freistoss: {} as Record<string, number>, gelernt: false, erzaehlt: [] as string[], zahlen: { spiele: 0, siege: 0, tore: 0, brumm: 0, paesse: 0 },
};
export type Daten = typeof FRISCH;
export const KEINE = { partie: null as Partie | null, stand: null as Stand | null };
export interface Lohn { neu: number; sterne: number; nektar: number; frei: FigurId[]; platz: PlatzId | null; rekord: boolean }

export const heute = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
const zahl = (n: number) => (n & 1) + ((n >> 1) & 1) + ((n >> 2) & 1);
export const MAX_PLUS = 4, PREIS = [30, 60, 110, 180];

export class Fortschritt {
  constructor(private save: Save<Daten>) {}
  get data() { return this.save.data; }
  write() { this.save.write(); }
  sterneVon(id: string) { return zahl(this.data.sterne[id] ?? 0); }
  hat(id: string) { return ((this.data.sterne[id] ?? 0) & 1) > 0; }
  get sterne() { return SPIELE.reduce((s, m) => s + this.sterneVon(m.id), 0); }
  platzOffen(p: PlatzId) { const i = PLATZ_IDS.indexOf(p); return i === 0 || this.hat(`${PLATZ_IDS[i - 1]}-4`); }
  offen(s: Spiel) { return this.platzOffen(s.platz) && (s.nr === 1 || this.hat(`${s.platz}-${s.nr - 1}`)); }
  get naechstes() { return SPIELE.find((s) => !this.hat(s.id)) ?? null; }
  plus(id: FigurId, s: Stat) { return this.data.training[id]?.[s] ?? 0; }
  werte(id: FigurId): Stats { return Object.fromEntries(STAT_IDS.map((s) => [s, FIGUREN[id].stats[s] + this.plus(id, s)])) as Stats; }
  preis(id: FigurId, s: Stat) { const n = this.plus(id, s); return n < MAX_PLUS ? PREIS[n] : null; }
  trainiere(id: FigurId, s: Stat) { const p = this.preis(id, s); if (p === null || p > this.data.nektar) return false; this.data.nektar -= p; (this.data.training[id] ??= {})[s] = this.plus(id, s) + 1; this.write(); return true; }
  get heim(): Kader[] { return this.data.team.map((id) => ({ id, stats: this.werte(id) })); }
  /** Puts somebody on a place of the team; whoever stood there swaps. */
  stelle(platz: number, id: FigurId) { const t = this.data.team, alt = t.indexOf(id); if (alt >= 0) t[alt] = t[platz]; t[platz] = id; this.write(); }
  get endlosOffen() { return this.hat('beet-4'); }
  freistossOffen(i: number) { return i === 0 || FREISTOESSE.slice(0, i).filter((f) => this.data.freistoss[f.id]).length >= i - 1; }

  private neue(): FigurId[] {
    const d = this.data, frei: FigurId[] = [], n = this.sterne, geben = (id: FigurId) => { if (!d.kader.includes(id)) { d.kader.push(id); frei.push(id); } };
    for (const s of SPIELE) if (s.pokal && this.hat(s.id)) geben(KAPITAENE[s.platz]); for (const [id, soll] of STERNE_FUER) if (n >= soll) geben(id);
    return frei;
  }
  beende(w: World, p: Partie): Lohn {
    const d = this.data, sieg = w.tore[0] > w.tore[1], z = d.zahlen, tore = Math.max(0, w.tore[0] - w.a.regeln.start[0]), lohn: Lohn = { neu: 0, sterne: 0, nektar: tore * 5 + (sieg ? 30 : 10), frei: [], platz: null, rekord: false };
    z.spiele++; z.tore += tore; z.brumm += w.stat.brumm; z.paesse += w.stat.paesse; if (sieg) z.siege++;
    if (p.modus === 'saison') {
      const s = spiel(p.id), alt = d.sterne[p.id] ?? 0, jetzt = sieg ? 1 | (w.erfuellt(s.bonus[0]) ? 2 : 0) | (w.erfuellt(s.bonus[1]) ? 4 : 0) : 0; lohn.sterne = jetzt; lohn.neu = jetzt & ~alt; if (jetzt | alt) d.sterne[p.id] = alt | jetzt;
      const i = PLATZ_IDS.indexOf(s.platz); lohn.nektar += zahl(lohn.neu) * (22 + i * 5) + (sieg ? i * 6 : 0); if (s.pokal && lohn.neu & 1) { lohn.nektar += 50; lohn.platz = PLATZ_IDS[i + 1] ?? null; if (lohn.platz) d.platz = lohn.platz; } lohn.frei = this.neue();
    } else if (p.modus === 'tag') { d.tag.datum = heute(); if (sieg) { d.tag.runde = p.runde + 1; lohn.nektar += 25 + p.runde * 20; if (d.tag.runde === 3) { d.tag.pokale++; lohn.nektar += 80; } } }
    else { const n = p.runde + (sieg ? 1 : 0); lohn.nektar += sieg ? 12 + p.runde * 5 : 0; if (n > d.endlos) { d.endlos = n; lohn.rekord = true; } }
    d.nektar += lohn.nektar; this.write(); return lohn;
  }
  freistoss(id: string, maske: number) { const alt = this.data.freistoss[id] ?? 0, neu = zahl(maske & ~alt) * 12; this.data.freistoss[id] = alt | maske; this.data.nektar += neu; this.write(); return neu; }
}
const KAPITAENE: Record<PlatzId, FigurId> = { wiese: 'erwin', beet: 'buddel', teich: 'hopsi', strand: 'zwick', pilz: 'pilzi', laub: 'nussi', winter: 'frack', mond: 'rosso' };
export { FIGUR_IDS };
