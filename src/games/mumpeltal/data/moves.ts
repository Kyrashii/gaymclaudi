import type { Type } from './types';

export type Stat = 'kraft' | 'schutz' | 'tempo';
export type Status = 'schlaf' | 'brand' | 'klebrig' | 'wirr';
export type Fx = 'hieb' | 'wurf' | 'regen' | 'strahl' | 'woge' | 'wirbel' | 'beben' | 'noten' | 'sternfall' | 'aura' | 'heilung' | 'staub' | 'sprung';

export interface Move {
  name: string;
  type: Type;
  /** 0 for moves that do not hit. */
  power: number;
  /** Breath it takes. A move without cost gives one breath back. */
  cost: number;
  acc?: number;
  /** Repeats, from and to. */
  hits?: [number, number];
  prio?: number;
  status?: { id: Status; chance: number };
  stat?: { who: 'self' | 'foe'; list: [Stat, number][]; chance?: number };
  heal?: number;
  drain?: number;
  recoil?: number;
  /** Takes breath from the other side. */
  steal?: number;
  shield?: boolean;
  cure?: boolean;
  /** Grows with every use in a row. */
  grows?: number;
  random?: boolean;
  fx: Fx;
  text: string;
}
const m = (name: string, type: Type, power: number, cost: number, fx: Fx, text: string, o: Partial<Move> = {}): Move => ({ name, type, power, cost, fx, text, ...o });

export const MOVES = {
  rankenklaps: m('Rankenklaps', 'bluete', 40, 0, 'hieb', 'Ein Klaps mit grüner Ranke.'),
  samenregen: m('Samenregen', 'bluete', 19, 1, 'regen', 'Trifft zwei- bis viermal.', { hits: [2, 4] }),
  pollenpuder: m('Pollenpuder', 'bluete', 0, 2, 'staub', 'Lässt den Gegner einschlafen.', { acc: 80, status: { id: 'schlaf', chance: 1 } }),
  honigseim: m('Honigseim', 'bluete', 25, 1, 'staub', 'Klebt: halbes Tempo und leichter zu fangen.', { status: { id: 'klebrig', chance: 1 } }),
  wurzelsog: m('Wurzelsog', 'bluete', 58, 2, 'strahl', 'Heilt um die Hälfte des Schadens.', { drain: 0.5 }),
  sonnenbad: m('Sonnenbad', 'bluete', 0, 2, 'heilung', 'Heilt die Hälfte der eigenen Kraftpunkte.', { heal: 0.5 }),
  bluetensturm: m('Blütensturm', 'bluete', 92, 3, 'wirbel', 'Kann den Schutz des Gegners senken.', { stat: { who: 'foe', list: [['schutz', -1]], chance: 0.3 } }),
  dornroeschen: m('Dornröschen', 'bluete', 120, 4, 'regen', 'Hundert Jahre Dornen auf einmal.', { acc: 90 }),

  funkenflug: m('Funkenflug', 'glut', 40, 0, 'wurf', 'Ein paar freche Funken.'),
  glutbiss: m('Glutbiss', 'glut', 60, 1, 'hieb', 'Kann den Gegner versengen.', { status: { id: 'brand', chance: 0.25 } }),
  schmorblick: m('Schmorblick', 'glut', 0, 1, 'aura', 'Versengt den Gegner.', { acc: 90, status: { id: 'brand', chance: 1 } }),
  anfeuern: m('Anfeuern', 'glut', 0, 1, 'aura', 'Die eigene Kraft steigt stark.', { stat: { who: 'self', list: [['kraft', 2]] } }),
  feuerwalze: m('Feuerwalze', 'glut', 94, 3, 'woge', 'Kann den Gegner versengen.', { status: { id: 'brand', chance: 0.15 } }),
  hitzkopf: m('Hitzkopf', 'glut', 128, 4, 'sprung', 'Tut auch ein wenig selbst weh.', { recoil: 0.2 }),

  spritzer: m('Spritzer', 'welle', 40, 0, 'wurf', 'Nass, aber nett.'),
  sprudelschub: m('Sprudelschub', 'welle', 46, 1, 'sprung', 'Kommt immer zuerst.', { prio: 1 }),
  blubberblasen: m('Blubberblasen', 'welle', 56, 1, 'regen', 'Kann das Tempo des Gegners senken.', { stat: { who: 'foe', list: [['tempo', -1]], chance: 0.4 } }),
  schaumbad: m('Schaumbad', 'welle', 0, 2, 'heilung', 'Heilt und wäscht jeden Zustand ab.', { heal: 0.4, cure: true }),
  wasserfall: m('Wasserfall', 'welle', 94, 3, 'regen', 'Viel Wasser von sehr weit oben.'),
  flutwelle: m('Flutwelle', 'welle', 122, 4, 'woge', 'Reißt alles mit und macht selbst langsamer.', { stat: { who: 'self', list: [['tempo', -1]] } }),

  boee: m('Böe', 'wind', 40, 0, 'wirbel', 'Zerzaust das Fell.'),
  federstich: m('Federstich', 'wind', 48, 1, 'wurf', 'Kommt immer zuerst.', { prio: 1 }),
  rueckenwind: m('Rückenwind', 'wind', 0, 1, 'aura', 'Das eigene Tempo steigt stark.', { stat: { who: 'self', list: [['tempo', 2]] } }),
  daunendecke: m('Daunendecke', 'wind', 0, 1, 'staub', 'Senkt die Kraft des Gegners stark.', { stat: { who: 'foe', list: [['kraft', -2]] } }),
  wirbelwind: m('Wirbelwind', 'wind', 72, 2, 'wirbel', 'Kann den Gegner verwirren.', { status: { id: 'wirr', chance: 0.3 } }),
  schneegestoeber: m('Schneegestöber', 'wind', 88, 3, 'regen', 'Kann das Tempo des Gegners senken.', { stat: { who: 'foe', list: [['tempo', -1]], chance: 0.5 } }),
  orkan: m('Orkan', 'wind', 124, 4, 'wirbel', 'Gewaltig, geht aber manchmal daneben.', { acc: 85 }),

  kieselwurf: m('Kieselwurf', 'stein', 40, 0, 'wurf', 'Klein, rund, trifft.'),
  steinhagel: m('Steinhagel', 'stein', 26, 1, 'regen', 'Trifft zwei- oder dreimal.', { hits: [2, 3] }),
  einigeln: m('Einigeln', 'stein', 0, 1, 'aura', 'Der eigene Schutz steigt stark.', { stat: { who: 'self', list: [['schutz', 2]] } }),
  wuerfelwurf: m('Würfelwurf', 'stein', 75, 2, 'wurf', 'Reine Glückssache: schwach bis gewaltig.', { random: true }),
  lawine: m('Lawine', 'stein', 98, 3, 'regen', 'Es kommt einiges herunter.', { acc: 92 }),
  erdstoss: m('Erdstoß', 'stein', 120, 4, 'beben', 'Lässt das ganze Tal wackeln.'),

  schattenpfote: m('Schattenpfote', 'nacht', 40, 0, 'hieb', 'Kommt aus der dunklen Ecke.'),
  langfinger: m('Langfinger', 'nacht', 45, 1, 'hieb', 'Klaut dem Gegner eine Puste.', { steal: 1 }),
  gruselblick: m('Gruselblick', 'nacht', 0, 1, 'aura', 'Senkt Kraft und Schutz des Gegners.', { stat: { who: 'foe', list: [['kraft', -1], ['schutz', -1]] } }),
  munkelei: m('Munkelei', 'nacht', 0, 1, 'staub', 'Verwirrt den Gegner.', { acc: 90, status: { id: 'wirr', chance: 1 } }),
  traumsaft: m('Traumsaft', 'nacht', 60, 2, 'strahl', 'Heilt um die Hälfte des Schadens.', { drain: 0.5 }),
  mondschatten: m('Mondschatten', 'nacht', 92, 3, 'woge', 'Kann den Schutz des Gegners senken.', { stat: { who: 'foe', list: [['schutz', -1]], chance: 0.3 } }),
  mitternacht: m('Mitternacht', 'nacht', 122, 4, 'sternfall', 'Zwölf Schläge, ein großes Dunkel.'),

  blinzler: m('Blinzler', 'glanz', 40, 0, 'strahl', 'Ein freundliches Blitzen.'),
  blendwerk: m('Blendwerk', 'glanz', 52, 1, 'strahl', 'Kann den Gegner verwirren.', { status: { id: 'wirr', chance: 0.3 } }),
  funkelschild: m('Funkelschild', 'glanz', 0, 1, 'aura', 'Halbiert die nächsten zwei Treffer.', { shield: true }),
  morgenlicht: m('Morgenlicht', 'glanz', 0, 2, 'heilung', 'Heilt die Hälfte der eigenen Kraftpunkte.', { heal: 0.5 }),
  sternschnuppe: m('Sternschnuppe', 'glanz', 74, 2, 'sternfall', 'Kommt immer zuerst. Wünsch dir was!', { prio: 1 }),
  prismenstrahl: m('Prismenstrahl', 'glanz', 95, 3, 'strahl', 'Alle Farben auf einmal.'),
  supernova: m('Supernova', 'glanz', 132, 4, 'sternfall', 'Blendet auch ein wenig selbst.', { recoil: 0.2 }),

  pieps: m('Pieps', 'klang', 40, 0, 'noten', 'Ein Ton, der sitzt.'),
  missklang: m('Missklang', 'klang', 55, 1, 'noten', 'Kann den Schutz des Gegners senken.', { stat: { who: 'foe', list: [['schutz', -1]], chance: 0.4 } }),
  schlaflied: m('Schlaflied', 'klang', 0, 2, 'noten', 'Lässt den Gegner einschlafen.', { acc: 90, status: { id: 'schlaf', chance: 1 } }),
  mutmacher: m('Mutmacher', 'klang', 0, 2, 'aura', 'Kraft und Tempo steigen.', { stat: { who: 'self', list: [['kraft', 1], ['tempo', 1]] } }),
  crescendo: m('Crescendo', 'klang', 38, 1, 'noten', 'Wird stärker, solange du es wiederholst.', { grows: 28 }),
  dreiklang: m('Dreiklang', 'klang', 30, 2, 'noten', 'Trifft dreimal.', { hits: [3, 3] }),
  paukenschlag: m('Paukenschlag', 'klang', 122, 4, 'beben', 'Danach pfeift es in den Ohren.'),
} satisfies Record<string, Move>;
export type MoveId = keyof typeof MOVES;
export const move = (id: MoveId): Move => MOVES[id];

export const STATUS_INFO: Record<Status, { name: string; got: string; text: string }> = {
  schlaf: { name: 'Schläft', got: 'ist eingeschlafen', text: 'Setzt aus, bis es aufwacht. Leichter zu fangen.' },
  brand: { name: 'Versengt', got: 'ist versengt', text: 'Verliert jede Runde etwas und hat weniger Kraft.' },
  klebrig: { name: 'Klebrig', got: 'klebt fest', text: 'Halbes Tempo. Leichter zu fangen.' },
  wirr: { name: 'Verwirrt', got: 'ist verwirrt', text: 'Stolpert manchmal über sich selbst.' },
};
