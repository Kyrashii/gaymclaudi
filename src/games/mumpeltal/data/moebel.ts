import type { Type } from './types';

/** Things for the meadow. `w` and `h` are the tiles they stand on, one unit of the model is one tile. */
export interface Piece {
  name: string; text: string; price: number; w: number; h: number;
  /** How many different guests must have been here before the catalogue offers it. */
  need: number;
  /** Who can play on it at once; nothing means it is only there to look nice. */
  seats?: number;
  /** What the button says when one stands next to it. */
  verb?: string;
  /** Elements that come running for it. */
  likes: Type[];
  /** One walks over it or through it. */
  open?: boolean;
  light?: [number, string];
  sheet: string;
}
export const PIECES = {
  decke: { name: 'Picknickdecke', text: 'Hier legst du Leckereien für Gäste aus.', price: 120, w: 2, h: 1, need: 0, seats: 3, verb: 'Decken', likes: [], open: true, sheet: 'mb-decke' },
  schaukel: { name: 'Schaukel', text: 'Hin und her und hin und her und hin …', price: 180, w: 2, h: 1, need: 0, seats: 1, verb: 'Schaukeln', likes: ['wind'], sheet: 'mb-schaukel' },
  sandkasten: { name: 'Sandkasten', text: 'Mit Eimer, Burg und sehr viel Ehrgeiz.', price: 200, w: 2, h: 1, need: 0, seats: 2, verb: 'Buddeln', likes: ['stein'], sheet: 'mb-sandkasten' },
  becken: { name: 'Planschbecken', text: 'Knietief. Für Mumpel also: das Meer.', price: 260, w: 2, h: 1, need: 0, seats: 2, verb: 'Planschen', likes: ['welle'], sheet: 'mb-becken' },
  beet: { name: 'Blumenbeet', text: 'Riecht nach Sommer.', price: 90, w: 2, h: 1, need: 0, likes: ['bluete'], sheet: 'mb-beet' },
  hecke: { name: 'Rosenhecke', text: 'Piekst nur ein kleines bisschen.', price: 50, w: 1, h: 1, need: 0, likes: ['bluete'], sheet: 'mb-hecke' },
  zaun: { name: 'Zaun', text: 'Hält niemanden auf. Sieht aber ordentlich aus.', price: 30, w: 1, h: 1, need: 0, likes: [], sheet: 'zaun' },
  bank: { name: 'Bank', text: 'Für alle, die lieber zuschauen.', price: 80, w: 2, h: 1, need: 0, likes: [], sheet: 'bank' },
  feuer: { name: 'Lagerfeuer', text: 'Nachts rücken hier alle zusammen.', price: 320, w: 1, h: 1, need: 3, seats: 3, verb: 'Aufwärmen', likes: ['glut'], light: [84, '#ff9a4a'], sheet: 'mb-feuer' },
  trampolin: { name: 'Trampolin', text: 'Boing. Jeder dritte Sprung ist ein Salto.', price: 380, w: 2, h: 1, need: 3, seats: 1, verb: 'Hüpfen', likes: ['wind', 'glut'], sheet: 'mb-trampolin' },
  windrad: { name: 'Windrad', text: 'Dreht sich auch, wenn gar kein Wind weht.', price: 90, w: 1, h: 1, need: 3, likes: ['wind'], sheet: 'mb-windrad' },
  laterne: { name: 'Laterne', text: 'Damit nachts niemand über Zehen stolpert.', price: 120, w: 1, h: 1, need: 3, likes: ['glanz'], light: [74, '#ffc46a'], sheet: 'laterne' },
  klangspiel: { name: 'Klangspiel', text: 'Sieben Töne. Wer darüberhüpft, macht Musik.', price: 460, w: 2, h: 1, need: 5, seats: 1, verb: 'Musizieren', likes: ['klang'], sheet: 'mb-klangspiel' },
  rutsche: { name: 'Rutsche', text: 'Rauf geht es langsam, runter mit „Huiii!“.', price: 520, w: 3, h: 1, need: 5, seats: 2, verb: 'Rutschen', likes: ['stein', 'welle'], sheet: 'mb-rutsche' },
  pilz: { name: 'Glückspilz', text: 'Wer ihn ansieht, muss lächeln.', price: 110, w: 1, h: 1, need: 5, likes: ['bluete', 'nacht'], sheet: 'mb-pilz' },
  haengematte: { name: 'Hängematte', text: 'Es ist noch niemand wach wieder aufgestanden.', price: 480, w: 3, h: 1, need: 7, seats: 1, verb: 'Schlummern', likes: ['nacht'], sheet: 'mb-haengematte' },
  bogen: { name: 'Blumenbogen', text: 'Man geht hindurch und fühlt sich feierlich.', price: 340, w: 2, h: 1, need: 7, likes: ['bluete'], open: true, sheet: 'mb-bogen' },
  wippe: { name: 'Wippe', text: 'Allein ist sie ein Sitzplatz. Zu zweit ist sie das Beste.', price: 420, w: 3, h: 1, need: 9, seats: 2, verb: 'Wippen', likes: ['stein', 'bluete'], sheet: 'mb-wippe' },
  lampions: { name: 'Lampions', text: 'Fünf bunte Monde an einer Schnur.', price: 560, w: 3, h: 1, need: 9, likes: ['glanz', 'klang'], open: true, light: [96, '#ffb98a'], sheet: 'mb-lampions' },
  zelt: { name: 'Schlafzelt', text: 'Innen ist es viel größer. Behaupten alle.', price: 640, w: 2, h: 1, need: 11, seats: 1, verb: 'Kuscheln', likes: ['nacht'], sheet: 'mb-zelt' },
  brunnen: { name: 'Springbrunnen', text: 'Plätschert Tag und Nacht dasselbe Lied.', price: 900, w: 2, h: 2, need: 13, likes: ['welle', 'glanz'], light: [40, '#8fd0ff'], sheet: 'brunnen' },
  kugel: { name: 'Glitzerkugel', text: 'Wo sie steht, wird getanzt. Immer.', price: 1200, w: 1, h: 1, need: 14, seats: 3, verb: 'Tanzen', likes: ['glanz', 'klang'], light: [92, '#c9b6ff'], sheet: 'mb-kugel' },
  baumhaus: { name: 'Baumhaus', text: 'Geheimversteck. Nicht weitersagen!', price: 1800, w: 3, h: 1, need: 16, seats: 2, verb: 'Hinaufklettern', likes: ['bluete', 'wind', 'nacht'], sheet: 'mb-baumhaus' },
  karussell: { name: 'Karussell', text: 'Drei Plätze, eine Runde, noch eine Runde, noch eine.', price: 2600, w: 3, h: 2, need: 18, seats: 3, verb: 'Mitfahren', likes: ['klang', 'glanz', 'glut'], light: [80, '#ffd98a'], sheet: 'mb-karussell' },
} as const satisfies Record<string, Piece>;
export type PieceId = keyof typeof PIECES;
export const PIECE_IDS = Object.keys(PIECES) as PieceId[];
export const piece = (id: PieceId): Piece => PIECES[id];
/** As it is stored: what, and its upper left tile. */
export type Placed = [id: PieceId, x: number, y: number];
