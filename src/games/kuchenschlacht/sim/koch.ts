import type { Taste } from './data';

/** Cooks walk about on the map. Where they stand, guests queue up. */
export type CookId = 'minka' | 'bruno' | 'flora';
export interface CookDef {
  name: string; text: string; taste: Taste; speed: number; range: number; dmg: number; cd: number;
  /** Guests it holds up at once. */
  block: number;
  /** What that costs before it needs a nap. */
  stamina: number;
  /** Everybody in reach is served at once. */
  all?: boolean; air?: boolean;
  /** Map that has to be won first. */
  after: string;
  skill: { name: string; text: string; cd: number; r: number };
}
export const COOKS: Record<CookId, CookDef> = {
  minka: {
    name: 'Minka', text: 'Hält zwei Gäste auf und verteilt Bratkartoffeln aus der Pfanne.', taste: 'salzig', speed: 66, range: 27, dmg: 17, cd: 0.7, block: 2, stamina: 130, after: 'w2',
    skill: { name: 'Pfannenwirbel', text: 'Trifft alle rundherum und schubst sie zurück.', cd: 20, r: 48 },
  },
  bruno: {
    name: 'Bruno', text: 'Hält vier Gäste auf und ist kaum müde zu kriegen. Dafür gemütlich zu Fuß.', taste: 'suess', speed: 44, range: 27, dmg: 19, cd: 1.15, block: 4, stamina: 330, all: true, after: 'w5',
    skill: { name: 'Wuff!', text: 'Alle in der Nähe drehen um. Diebe tragen ihre Beute zurück zur Torte.', cd: 26, r: 74 },
  },
  flora: {
    name: 'Flora', text: 'Flitzt über die Karte und wirft Radieschen, auch auf Flieger. Hält niemanden auf.', taste: 'scharf', speed: 112, range: 66, dmg: 9, cd: 0.5, block: 0, stamina: 1, air: true, after: 's5',
    skill: { name: 'Eilbestellung', text: 'Geräte in der Nähe arbeiten 7 Sekunden doppelt so schnell.', cd: 24, r: 76 },
  },
};
export const COOK_ORDER: CookId[] = ['minka', 'bruno', 'flora'];
/** Portions served until the next level of a round, and what each level adds. */
export const COOK_XP = [0, 450, 1300, 2800, 5200], COOK_GROW = 0.3, NAP = 13, RUSH = 7, SCARE = 2.6;

export interface Cook {
  kind: CookId; x: number; y: number; px: number; py: number; heading: number;
  /** Corners still ahead. */
  path: [number, number][];
  stamina: number; nap: number; cool: number; skill: number; level: number; xp: number; sated: number;
  /** Seconds since the last serving, for the picture. */
  since: number;
}
