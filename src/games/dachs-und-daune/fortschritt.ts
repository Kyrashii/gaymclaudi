import type { Save } from '@kit/save';
import type { Stand } from './sim/akte';
import type { Ding } from './sim/dinge';
import type { Punkt } from './sim/typen';

/** Office furniture earned with crumbs from the small puzzles, and where it goes. */
export const EINRICHTUNG: { ab: number; ding: Ding; name: string; at: Punkt }[] = [
  { ab: 3, ding: 'teekanne', name: 'Große Teekanne', at: [1.4, 2.15, -1.9] }, { ab: 8, ding: 'kaktus', name: 'Kaktus Kuno', at: [-4.6, 0, -2.4] }, { ab: 15, ding: 'fischglas', name: 'Goldfisch Watson', at: [-1.6, 2.15, -2.1] }, { ab: 24, ding: 'globus', name: 'Globus', at: [-3.0, 0, -2.6] },
  { ab: 35, ding: 'schach', name: 'Schachspiel', at: [-1.9, 0, 1.0] }, { ab: 48, ding: 'radio', name: 'Radio', at: [7.6, 0, -1.8] }, { ab: 63, ding: 'grammophon', name: 'Grammophon', at: [-8.7, 0, 1.6] }, { ab: 80, ding: 'pokal', name: 'Pokal „Beste Spürnasen“', at: [2.9, 0, 2.2] },
];
export const RAENGE: [number, string][] = [[0, 'Lehrling'], [8, 'Spürnase'], [24, 'Spurenleserin'], [48, 'Kombiniererin'], [80, 'Meisterdetektivin']];
export const FRISCH = {
  stand: null as Stand | null, geloest: {} as Record<string, { pfoten: number; kranich: boolean }>,
  krumen: 0, raetsel: 0, tag: { datum: '', fertig: [] as string[], serie: 0, letzter: '' }, gesehen: [] as string[],
};
export const heute = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const saat = (text: string) => { let n = 2166136261; for (const c of text) n = Math.imul(n ^ c.charCodeAt(0), 16777619); return n >>> 0; };

export class Fortschritt {
  constructor(private save: Save<typeof FRISCH>) {}
  get d() { return this.save.data; }
  write() { this.save.write(); }
  /** True the first time only. */
  neu(id: string) { if (this.d.gesehen.includes(id)) return false; this.d.gesehen.push(id); this.write(); return true; }
  loese(id: string, pfoten: number, kranich: boolean) { const a = this.d.geloest[id]; this.d.geloest[id] = { pfoten: Math.max(pfoten, a?.pfoten ?? 0), kranich: kranich || !!a?.kranich }; this.d.stand = null; this.write(); return !a; }
  get rang() { return RAENGE.filter(([n]) => this.d.krumen >= n).at(-1)![1]; }
  krumel(n: number) { const vor = this.d.krumen; this.d.krumen += n; this.d.raetsel++; this.write(); return EINRICHTUNG.filter((e) => e.ab > vor && e.ab <= this.d.krumen); }
  /** Puzzles of the day that are done; a new day starts empty. */
  tag(datum = heute()) { const t = this.d.tag; if (t.datum !== datum) { t.datum = datum; t.fertig = []; } return t; }
  /** Returns true when this finished the third puzzle of the day. */
  tagFertig(art: string, datum = heute()) {
    const t = this.tag(datum); if (t.fertig.includes(art)) return false; t.fertig.push(art);
    const voll = t.fertig.length === 3; if (voll) { const g = new Date(`${datum}T12:00`); g.setDate(g.getDate() - 1); t.serie = t.letzter === heute(g) ? t.serie + 1 : 1; t.letzter = datum; }
    this.write(); return voll;
  }
}
