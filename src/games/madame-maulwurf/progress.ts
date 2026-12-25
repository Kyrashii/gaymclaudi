import { GROSSE } from './sim/grosse';
import { ORTE, teilVon, type Geschenk } from './sim/orte';
import plan from './sim/plan.json';
import type { Plan, Wurf } from './sim/plan';
import type { Art } from './sim/salon';
import seeds from './sim/salon.json';

export const PLAN = plan as unknown as Plan;
export const SEEDS = seeds as Record<Art, number[]>;
export type Wo = { art: 'reise' | 'meister' | 'tag' | 'nacht'; n: number };
/** A table that is not finished. Cards and moves are enough to lay it again. */
export interface Lauf { wo: Wo; wurf: number; zuege: string[]; gross: string[]; geholfen: boolean }
export interface Nacht { seed: number; runde: number; /** Chosen deal, -1 as long as nobody has looked for one. */ wurf: number; zieh: number; kekse: number; zurueck: number; gross: string[]; wahl: boolean }
export interface Salonstand { gespielt: number; gewonnen: number; beste: number; /** Next deal. */ naechste: number; lauf: { seed: number; zuege: number[][] } | null }
const salon = (): Salonstand => ({ gespielt: 0, gewonnen: 0, beste: 0, naechste: 0, lauf: null });
export const frisch = () => ({
  kerzen: Array(96).fill(0) as number[], meister: Array(8).fill(0) as number[], ort: 0, gehoert: [] as string[], tage: {} as Record<string, number>,
  /** Which of the three deals of a table comes up. */ wurf: {} as Record<string, number>,
  gross: [] as string[], ruecken: 'sterne', tuch: 'samt', hut: 'omas', lauf: null as Lauf | null,
  nacht: { beste: 0, lauf: null as Nacht | null },
  salon: { klondike: salon(), klondike3: salon(), freecell: salon(), spider1: salon(), spider2: salon(), pyramide: salon() } as Record<Art, Salonstand>,
  zahlen: { karten: 0, kekse: 0, kette: 0, tische: 0 },
});
export type Stand = ReturnType<typeof frisch>;

export const FREI = 8, MEISTER = 24;
export const gelegt = (s: Stand, ort: number) => s.kerzen.slice(ort * 12, ort * 12 + 12).filter(Boolean).length;
export const kerzen = (s: Stand, ort: number) => s.kerzen.slice(ort * 12, ort * 12 + 12).reduce((a, b) => a + b, 0);
export const alleKerzen = (s: Stand) => [...s.kerzen, ...s.meister].reduce((a, b) => a + b, 0);
export const ortOffen = (s: Stand, ort: number): boolean => ort === 0 || (ort > 0 && ort < 8 && ortOffen(s, ort - 1) && gelegt(s, ort - 1) >= FREI);
export const meisterOffen = (s: Stand, ort: number) => kerzen(s, ort) >= MEISTER;
export const teilKerzen = (s: Stand, ort: number, gast: number, teil: number) => s.kerzen[ort * 12 + teil * 4 + gast];
/** The question a guest brings next, 3 when all are answered. */
export const naechsterTeil = (s: Stand, ort: number, gast: number) => { for (let t = 0; t < 3; t++) if (!teilKerzen(s, ort, gast, t)) return t; return 3; };
const GEBER = ORTE.flatMap((o, ort) => o.gaeste.map((g, gast) => ({ ...g.geschenk, ort, gast, von: g.name })));
export const geber = (art: Geschenk['art'], id: string) => GEBER.find((g) => g.art === art && g.id === id);
export const hat = (s: Stand, art: Geschenk['art'], id: string) => { if (id === 'sterne' && art === 'ruecken') return true; if (id === 'samt' || id === 'omas') return true; if (id === 'gold') return s.meister.every(Boolean); const g = geber(art, id); return !!g && teilKerzen(s, g.ort, g.gast, 2) > 0; };
export const besitz = (s: Stand) => GROSSE.filter((g) => hat(s, 'gross', g.id));
/** How many big cards may come to the table. */
export const plaetze = (s: Stand) => (ortOffen(s, 5) ? 3 : ortOffen(s, 2) ? 2 : 1);
export const wurfVon = (s: Stand, w: Wo): Wurf => (w.art === 'tag' ? PLAN.tage[((w.n % 400) + 400) % 400] : PLAN[w.art === 'meister' ? 'meister' : 'reise'][w.n][s.wurf[w.art + w.n] ?? 0]);
export const kerzenFuer = (rest: number, w: Wurf, geholfen: boolean) => (rest >= w[3] && !geholfen ? 3 : rest >= w[2] ? 2 : 1);
export const heute = (d = new Date()) => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 11, 25)) / 864e5);
export const datum = (tag: number) => new Date(Date.UTC(2026, 11, 25 + tag)).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', timeZone: 'UTC' });
/** Saves come from outside; a lengthened list must not cut an old one. */
export const gastVon = (n: number) => { const t = teilVon(n); return ORTE[t.ort].gaeste[t.gast]; };
