import type { GuestId, TowerId } from './data';

export type WorldId = 'wiese' | 'strand' | 'fest' | 'winter';
export const WORLDS: Record<WorldId, { name: string; tab: string; line: string }> = {
  wiese: { name: 'Picknickwiese', tab: 'Wiese', line: 'Decke raus, Torte drauf. Was soll schon passieren?' },
  strand: { name: 'Muschelbucht', tab: 'Strand', line: 'Sand im Kuchen ist das kleinste Problem.' },
  fest: { name: 'Lampionfest', tab: 'Fest', line: 'Wenn es dunkel wird, kommen die mit den Masken.' },
  winter: { name: 'Plätzchenwinter', tab: 'Winter', line: 'Es schneit Puderzucker. Alle haben Hunger.' },
};
export const WORLD_ORDER: WorldId[] = ['wiese', 'strand', 'fest', 'winter'];

type P = [number, number];
type Rect = [c: number, r: number, w: number, h: number];
export interface Route {
  /** Corner tiles from outside the map to the cake. */
  at: P[];
  /** Index of the corner where guests go below ground; they come up at the next one. */
  tunnel?: number;
  /** Where fliers come from, if the road's start is too close to the cake. */
  sky?: P;
  /** Index of the corner where an ice slide starts. */
  ice?: number[];
}
export interface MapDef {
  id: string; world: WorldId; name: string;
  routes: Route[];
  /** Lace doilies: a tower on one reaches 20 % further. */
  doilies?: P[];
  /** Can be cleared for coins. */
  rocks?: P[];
  /** Nothing can stand here. */
  water?: Rect[];
  coins: number;
  /** Multiplies the hunger of every guest. */
  hunger: number;
  /** One line per wave: letter and number, see LETTERS. `@1` sends a group down the second route, `+` starts it together with the one before. */
  waves: string[];
  /** New in the kitchen when this map starts. */
  gift?: TowerId;
  /** The harder order: which kitchen things are missing. */
  without: TowerId[];
  hint?: string;
}
export const LETTERS: Record<string, GuestId> = {
  a: 'ameise', k: 'kaefer', s: 'schnecke', w: 'wespe', m: 'maus', r: 'raupe', c: 'krebs', v: 'moewe', f: 'frosch', i: 'igel', b: 'waschbaer', l: 'fledermaus', p: 'pinguin', e: 'elch',
  D: 'dachs', K: 'krebsbaron', L: 'langfinger', B: 'brummbaer',
};

export const MAPS: MapDef[] = [
  /* ---------------------------------------------- Picknickwiese */
  {
    id: 'w1', world: 'wiese', name: 'Krümelpfad', coins: 150, hunger: 0.9, gift: 'toaster',
    routes: [{ at: [[4, -1], [4, 2], [1, 2], [1, 5], [7, 5], [7, 9], [4, 9], [4, 11]] }],
    doilies: [[4, 7]], rocks: [[2, 3]],
    waves: ['a5', 'a8', 'a6 a6', 'k3 a6', 'a10 k3', 'm5', 'k5 a10 m4'],
    without: ['muffin', 'eis', 'nuss'],
  },
  {
    id: 'w2', world: 'wiese', name: 'Schneckenhaus', coins: 170, hunger: 1, gift: 'honig',
    routes: [{ at: [[-1, 1], [7, 1], [7, 10], [1, 10], [1, 4], [5, 4], [5, 7], [3, 7]] }],
    doilies: [[3, 5]], rocks: [[6, 3], [2, 8]],
    waves: ['a8', 'k4 a5', 's2 a8', 'm8', 's3 k4', 'a16 +s2', 'm8 k6', 's5 a12 m6'],
    without: ['toaster', 'pfeffer'],
  },
  {
    id: 'w3', world: 'wiese', name: 'Zwei Gartentore', coins: 220, hunger: 1.05, gift: 'muffin',
    routes: [{ at: [[-1, 1], [3, 1], [3, 4], [1, 4], [1, 8], [4, 8], [4, 11]] }, { at: [[9, 1], [5, 1], [5, 4], [7, 4], [7, 8], [4, 8], [4, 11]] }],
    doilies: [[4, 6]], rocks: [[2, 9], [6, 9]],
    waves: ['a10', 'a6@0 +k4@1', 'w4 a8', 's4 a8', 'm10 +w3', 'k8 w5', 'a20', 's6 +m8', 'w8 k8 a12'],
    without: ['toaster', 'eis', 'tee'],
  },
  {
    id: 'w4', world: 'wiese', name: 'Brezelkreuzung', coins: 220, hunger: 1.2, gift: 'pfeffer',
    routes: [{ at: [[4, -1], [4, 7], [7, 7], [7, 3], [1, 3], [1, 10], [6, 10]] }],
    doilies: [[5, 4], [3, 4]], rocks: [[2, 5], [6, 5]],
    waves: ['a12', 'r3 a6', 'k6 +a8', 'w8', 'r6', 's4 m10', 'k10 w4', 'r6 +a16', 'w8 +m10', 's6 r6 k10'],
    without: ['muffin', 'honig', 'nuss'],
  },
  {
    id: 'w5', world: 'wiese', name: 'Dieters Dachsbau', coins: 240, hunger: 1.45, gift: 'eis',
    routes: [{ at: [[1, -1], [1, 3], [7, 3], [7, 6], [1, 6], [1, 9], [7, 9], [7, 11], [4, 11]] }],
    doilies: [[4, 4], [4, 8]], rocks: [[2, 2], [6, 7], [2, 7]],
    waves: ['a14', 'k8', 'w6 r4', 'm14', 's6 +a10', 'k8 +w6', 'r8 m8', 'a26', 's6 k8 w8', 'D1 +a14 m10'],
    without: ['eis', 'dose', 'nuss'],
  },
  /* ---------------------------------------------- Muschelbucht */
  {
    id: 's1', world: 'strand', name: 'Am Strandkorb', coins: 240, hunger: 1.6, gift: 'dose',
    routes: [{ at: [[9, 2], [2, 2], [2, 5], [6, 5], [6, 8], [2, 8], [2, 11], [5, 11]] }],
    doilies: [[4, 6]], rocks: [[3, 3], [7, 6]], water: [[7, 9, 2, 4], [0, 0, 1, 3]],
    waves: ['a14', 'c3 a8', 'm12', 'c4 +s3', 'w8 a10', 'f6', 'c6 +a12', 'f8 m8', 'v3 w6', 'c8 s6 f8'],
    without: ['pfeffer', 'tee', 'nuss'],
  },
  {
    id: 's2', world: 'strand', name: 'Sandburg', coins: 250, hunger: 1.65, gift: 'tee',
    routes: [{ at: [[4, -1], [4, 1], [1, 1], [1, 10], [7, 10], [7, 4], [4, 4], [4, 7]] }],
    doilies: [[5, 5], [3, 8]], rocks: [[2, 3], [5, 9]], water: [[0, 11, 9, 2], [8, 0, 1, 3]],
    waves: ['f6 a8', 'c5 k6', 'v3 a10', 'm18', 'c6 +f6', 's8 w8', 'v5', 'r10 +a12', 'c8 +v3', 'f14', 'v6 c8 m12'],
    without: ['muffin', 'toaster'],
  },
  {
    id: 's3', world: 'strand', name: 'Lagune', coins: 270, hunger: 1.8,
    routes: [{ at: [[4, -1], [4, 2], [1, 2], [1, 9], [4, 9], [4, 11]] }, { at: [[4, -1], [4, 2], [7, 2], [7, 9], [4, 9], [4, 11]] }],
    doilies: [[4, 5]], rocks: [[2, 10], [6, 10], [4, 4]], water: [[3, 3, 1, 5], [5, 3, 1, 5]],
    waves: ['c6', 'a24', 'f8 +w6', 'k12', 'v6', 'c8 m12', 's10 +f6', 'w14 a14', 'c8 +k8', 'v6 +f8', 'r12 m14', 'c12 v8'],
    without: ['nuss', 'eis', 'dose'],
  },
  {
    id: 's4', world: 'strand', name: 'Ebbe und Flut', coins: 290, hunger: 1.95, gift: 'nuss',
    routes: [{ sky: [-1, -1], at: [[-1, 11], [7, 11], [7, 8], [2, 8], [2, 6], [4, 6]] }, { sky: [9, 13], at: [[9, 1], [1, 1], [1, 3], [6, 3], [6, 6], [4, 6]] }],
    doilies: [[4, 4], [5, 9]], rocks: [[3, 2], [4, 10]], water: [[8, 3, 1, 5], [0, 5, 1, 4]],
    waves: ['a20', 'c8', 'f12', 'v4 +m10', 'k14', 's8 +c6', 'w18', 'r12 +f8', 'v8', 'c12 +a20', 'm26', 'f14 +v6 c10'],
    without: ['toaster', 'honig', 'tee'],
  },
  {
    id: 's5', world: 'strand', name: 'Hof des Barons', coins: 310, hunger: 2.2,
    routes: [{ at: [[7, -1], [7, 2], [1, 2], [1, 5], [7, 5], [7, 8], [1, 8], [1, 11], [6, 11]] }],
    doilies: [[4, 3], [4, 7]], rocks: [[2, 3], [6, 6], [2, 9]], water: [[0, 0, 5, 1], [4, 9, 5, 1], [8, 10, 1, 3]],
    waves: ['f10', 'c8 +a14', 'v5 k8', 'm24', 's10 +w8', 'c12', 'r14', 'v8 +f10', 'k16 +m12', 'c10 v6 s8', 'K1 c6 +f12 v6'],
    without: ['muffin', 'nuss', 'eis'],
  },
  /* ---------------------------------------------- Lampionfest */
  {
    id: 'f1', world: 'fest', name: 'Hinterm Schuppen', coins: 340, hunger: 1.95,
    routes: [{ at: [[1, -1], [1, 3], [6, 3], [6, 8], [1, 8], [1, 11], [5, 11]], tunnel: 2 }],
    doilies: [[4, 9], [3, 4]], rocks: [[2, 5], [7, 5], [3, 10]],
    waves: ['m16', 'i4 a14', 'l8', 'i6 +m8', 'b3 a14', 's10 l6', 'k16', 'b5 +m10', 'l14 r8', 'i10', 'b6 +l8 m16'],
    without: ['toaster', 'tee', 'dose'],
  },
  {
    id: 'f2', world: 'fest', name: 'Wimpelgasse', coins: 330, hunger: 2.2,
    routes: [{ at: [[-1, 3], [4, 3], [4, 1], [7, 1], [7, 6], [1, 6], [1, 10], [6, 10]] }],
    doilies: [[5, 4], [3, 8]], rocks: [[2, 4], [6, 7], [5, 8]],
    waves: ['l10', 'i6 +a12', 'b5', 'm26', 'k12 +w10', 'i8 l8', 'r16', 'b6 +s8', 'l18', 'i10 +m16', 'f16 +k10', 'b10 l12'],
    without: ['muffin', 'pfeffer'],
  },
  {
    id: 'f3', world: 'fest', name: 'Hintereingang', coins: 400, hunger: 2.2,
    routes: [{ at: [[-1, 2], [6, 2], [6, 5], [2, 5], [2, 8], [6, 8], [6, 11], [4, 11]] }, { sky: [8, -1], at: [[9, 5], [6, 5], [2, 5], [2, 8], [6, 8], [6, 11], [4, 11]] }],
    doilies: [[4, 6], [4, 9]], rocks: [[3, 3], [7, 7], [1, 6]],
    waves: ['i8@0', 'm14@1 +a14@0', 'l12', 'b6@0', 'k14@0 +m10@1', 's12@0 l6', 'r12@1', 'b6@1 +i6@0', 'l20', 'a40', 'i10@1 +b5@0', 'm20@1 +b8@0 l12'],
    without: ['honig', 'nuss', 'toaster'],
  },
  {
    id: 'f4', world: 'fest', name: 'Laternenspirale', coins: 430, hunger: 2.3,
    routes: [{ sky: [-1, -1], at: [[7, -1], [7, 10], [1, 10], [1, 2], [5, 2], [5, 6]] }],
    doilies: [[3, 4], [3, 8]], rocks: [[6, 5], [2, 7], [5, 8]],
    waves: ['b5', 'l14', 'i12', 'm20 +k12', 's16', 'b8 +w12', 'r20', 'l16 +v4', 'i12 +a24', 'b10', 'm36', 'k18 +l14', 'b12 i12 l12'],
    without: ['eis', 'dose', 'muffin'],
  },
  {
    id: 'f5', world: 'fest', name: 'Der große Coup', coins: 460, hunger: 2.4,
    routes: [{ at: [[-1, 1], [7, 1], [7, 4], [1, 4], [1, 7], [4, 7], [4, 10], [7, 10]] }, { at: [[-1, 10], [1, 10], [1, 7], [4, 7], [4, 10], [7, 10]] }],
    doilies: [[4, 5], [5, 8]], rocks: [[2, 5], [6, 5], [2, 9]],
    waves: ['m24@0', 'i10@0', 'l12 +b4@0', 'k18@0', 'b8@0 +a14@1', 's14@0', 'l20', 'r14@0 +m10@1', 'i14@0', 'b12@0 +l8', 'm24@0 +k10@1', 'L1@0 b6@0 +l12 m12@1'],
    without: ['tee', 'pfeffer', 'honig'],
  },
  /* ---------------------------------------------- Plätzchenwinter */
  {
    id: 'p1', world: 'winter', name: 'Rutschpartie', coins: 500, hunger: 2.75,
    routes: [{ at: [[4, -1], [4, 3], [7, 3], [7, 6], [1, 6], [1, 9], [4, 9], [4, 11]], ice: [3] }],
    doilies: [[4, 7], [5, 4]], rocks: [[2, 7], [6, 8], [3, 4]],
    waves: ['p6', 'a30', 'p8 +m12', 'k18', 'e1 p6', 'l16', 'i12 +p6', 's16', 'e2 +w12', 'p18', 'b10 +m18', 'e3 p12 l10'],
    without: ['eis', 'nuss', 'muffin'],
  },
  {
    id: 'p2', world: 'winter', name: 'Lebkuchenschleife', coins: 560, hunger: 2.6,
    routes: [{ sky: [-1, -1], at: [[-1, 2], [6, 2], [6, 10], [2, 10], [2, 5], [4, 5], [4, 7]] }],
    doilies: [[4, 3], [4, 9]], rocks: [[3, 3], [7, 8], [3, 8]],
    waves: ['p8', 'k16', 'a30 +w8', 'e1 l8', 'm30', 'i12 +p8', 'e2 +a24', 'r16', 'b10 +v5', 'p16 +k12', 'e3', 'l18 +s10', 'e4 p14 b8'],
    without: ['tee', 'toaster', 'dose'],
  },
  {
    id: 'p3', world: 'winter', name: 'Eiskreuz', coins: 560, hunger: 2.7,
    routes: [{ at: [[1, -1], [1, 4], [7, 4], [7, 11], [4, 11]], ice: [1] }, { at: [[7, -1], [7, 1], [4, 1], [4, 7], [1, 7], [1, 11], [4, 11]] }],
    doilies: [[5, 5], [3, 5]], rocks: [[2, 2], [5, 9], [3, 9]],
    waves: ['a36', 'p12', 'i12', 'l18', 'e2 +m16', 'k24', 'b12', 'p14 +w14', 's18', 'e4 +a20', 'v10', 'i14 +m24', 'e4 p14 b10'],
    without: ['honig', 'pfeffer', 'nuss'],
  },
  {
    id: 'p4', world: 'winter', name: 'Lange Rodelbahn', coins: 620, hunger: 2.7,
    routes: [{ sky: [0, 13], at: [[9, 1], [1, 1], [1, 4], [4, 4], [4, 7], [1, 7], [1, 11], [7, 11], [7, 4]], ice: [0, 6] }],
    doilies: [[2, 9], [5, 5]], rocks: [[3, 3], [5, 9], [2, 5]],
    waves: ['p10', 'k14 a14', 'l14', 'e2 +m14', 'i14', 'p14 +w10', 'r18 +a20', 'b10', 'e3 +l10', 's16 +v6', 'm40 +p10', 'e4 +k14', 'i16 +b8', 'e5 p18 l14'],
    without: ['muffin', 'eis', 'toaster'],
  },
  {
    id: 'p5', world: 'winter', name: 'Der Brummbär', coins: 680, hunger: 2.8,
    routes: [{ at: [[1, -1], [1, 2], [7, 2], [7, 5], [1, 5], [1, 8], [7, 8], [7, 11], [4, 11]], ice: [3] }, { sky: [-1, 1], at: [[-1, 8], [1, 8], [7, 8], [7, 11], [4, 11]] }],
    doilies: [[4, 3], [4, 6], [5, 10]], rocks: [[2, 3], [6, 6], [2, 9]],
    waves: ['p12@0', 'k18@0', 'l16', 'm20@0 +a14@1', 'e2@0', 'b10@0', 'i14@0 +p6@1', 's18@0', 'v9 +w12', 'e4@0', 'r18@0 +m14@1', 'p20@0 +l12 i8@1', 'e4@0 b8@0', 'B1@0 e3@0 +l14 p14@0 m16@1'],
    without: ['tee', 'dose', 'pfeffer'],
  },
];
export const mapById = (id: string) => MAPS.find((m) => m.id === id)!;
export const mapIndex = (id: string) => MAPS.findIndex((m) => m.id === id);
