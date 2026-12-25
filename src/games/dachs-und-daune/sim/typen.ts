import type { Ding, Drehding } from './dinge';

export const TIERE = ['daune', 'dachs', 'pauline', 'fridolin', 'estella', 'pips', 'kasimir', 'ottilie', 'wendelin', 'finja', 'hanno', 'schorsch', 'rocco', 'olga', 'schneemann'] as const;
export type Tier = (typeof TIERE)[number];
/** Moods in the order of the portrait strips. */
export const LAUNEN = ['ruhig', 'froh', 'schreck', 'traurig', 'denkt', 'verlegen'] as const;
export type Laune = (typeof LAUNEN)[number];
export type Ort = 'buero' | 'baeckerei' | 'marktplatz' | 'waschsalon' | 'garten' | 'theater' | 'unterbuehne' | 'speisewagen' | 'schlafwagen' | 'hafen' | 'leuchtturm' | 'werkstatt' | 'troedel' | 'bibliothek' | 'wintermarkt' | 'eissee' | 'postamt';
export type Zeit = 'morgen' | 'tag' | 'abend' | 'nacht';
/** Place in a room: x to the right, y up, z towards the viewer. */
export type Punkt = [x: number, y: number, z: number];

/** Talk is written as `wer laune: text`, one line each. A line that starts with `-` belongs to nobody. */
export type Gespraech = string;
export interface Satz { wer: Tier | null; laune: Laune; text: string }

export interface Spur {
  name: string; ding: Ding; text: string;
  /** Nice to have; the case can be solved without it. */
  extra?: boolean;
  /** At most one of these: a secret that takes a thumb. What it gives is known as `<id>!` */
  dreh?: Geheim & { ding: Drehding; seite: number };
  /** Covered; rub it clean. `ding` is what comes to light. */
  wisch?: Geheim & { decke: 'schnee' | 'staub' | 'eis' | 'russ'; ding: Ding };
  /** Torn to pieces; put it together again. */
  riss?: Geheim & { zeilen: string[]; bild?: Ding };
}
export interface Geheim { tipp: string; fund: string; gibt?: string[] }
export const geheim = (s: Spur): Geheim | undefined => s.dreh ?? s.wisch ?? s.riss;
export interface Stelle {
  ort: Ort; at: Punkt; mass?: [w: number, h: number];
  /** Drawn at this place. Without it the thing is part of the room. */
  ding?: Ding;
  spur?: string; text?: Gespraech; gibt?: string[];
  wenn?: string[];
  /** The thing is gone once its clue is in the pocket. */
  weg?: boolean;
}
export interface Person { wer: Tier; ort: Ort; x: number; z: number; links?: boolean; gruss: Gespraech; wieder: string; wenn?: string[] }
export interface Frage { id: string; wer: Tier; frage: string; text: Gespraech; wenn?: string[]; gibt?: string[] }
export interface Aussage { wer: Tier; text: string }
export interface Widerspruch {
  aussage: string; spur: string;
  /** Clues that point the right way but prove nothing. They cost no biscuit. */
  nah?: Record<string, Gespraech>;
  text: Gespraech; gibt?: string[];
}
/** Pick the odd one out among things. */
export interface Auswahl { id: string; ort: Ort; at: Punkt; mass: [number, number]; wenn?: string[]; frage: string; dinge: [Ding, string][]; loesung: Ding; falsch: string; text: Gespraech; gibt: string[] }
/** What happened first? The cards are listed in the right order. */
export interface Reihe { wenn: string[]; frage: string; karten: [Ding, string][]; falsch: string; text: Gespraech; gibt: string[] }
export type Wortart = 'wer' | 'leute' | 'was' | 'wo' | 'wie' | 'warum' | 'beweis';
export interface Wort { art: Wortart; text: string }
export interface Fall {
  id: string;
  /** The second volume, in winter. */
  winter?: boolean;
  titel: string; zeile: string; zeit: Zeit; orte: Ort[]; start: Ort;
  /** Where the partner waits in each place. */
  dachs: Partial<Record<Ort, [x: number, z: number]>>;
  /** Helps instead of Herr Dachs. */
  partner?: Tier;
  /** Where Pips stands when the three of them are out together. */
  pips?: Partial<Record<Ort, [x: number, z: number]>>;
  /** Pitch dark until this is known; a lantern follows the finger. */
  dunkel?: Partial<Record<Ort, string>>;
  auftakt: Gespraech;
  personen: Person[]; stellen: Stelle[]; spuren: Record<string, Spur>; fragen: Frage[]; aussagen: Record<string, Aussage>; widersprueche: Widerspruch[]; auswahl?: Auswahl; reihe?: Reihe;
  woerter: Record<string, Wort>;
  /** Gaps are written as {name}. Names of animals are always available for `wer`. */
  bericht: { text: string; luecken: Record<string, { art: Wortart; loesung: string }>; wenn: string[] };
  szene: string; ende: Gespraech; andenken: { ding: Ding; name: string };
  /** Plays after the last word, like `szene`. */
  nachspiel?: string;
  /** Hidden in every case, belongs to the story around them: a paper crane, in winter a knitted patch. */
  kranich?: { ort: Ort; at: Punkt; wort: string; papier: string };
}
export const NAMEN: Record<Tier, string> = { daune: 'Daune', dachs: 'Herr Dachs', pauline: 'Pauline Stachel', fridolin: 'Fridolin Platsch', estella: 'Estella Glanz', pips: 'Pips', kasimir: 'Kasimir von Samt', ottilie: 'Ottilie Uhu', wendelin: 'Wendelin Walross', finja: 'Finja Funk', hanno: 'Hanno Löffel', schorsch: 'Schorsch Panzer', rocco: 'Rocco Ringel', olga: 'Olga Otter', schneemann: 'Der Schneemann' };
export const BERUF: Record<Tier, string> = { daune: 'Detektivin in Ausbildung', dachs: 'Detektiv mit Teekanne', pauline: 'Bäckerin', fridolin: 'Postbote', estella: 'Trödlerin', pips: 'Schulkind', kasimir: 'Theaterdirektor', ottilie: 'Bibliothekarin', wendelin: 'Bürgermeister', finja: 'Erfinderin', hanno: 'Gärtner', schorsch: 'Schaffner', rocco: 'Waschsalon', olga: 'Kakao und Kufen', schneemann: 'Zeuge, sehr still' };
