/** Everything that can hang on the wall of the box. Order matters: shared machines store the place in this list, so only append. */
export const KINDS = ['mauer', 'brett', 'leiste', 'pilz', 'kiste', 'wippe', 'kekse', 'raupe', 'frosch', 'blase', 'puste', 'loch', 'nuss', 'knopf', 'tor', 'pfuetze', 'haenger', 'schwebe', 'eis', 'honig', 'rad', 'kuckuck'] as const;
export type Kind = (typeof KINDS)[number];

/**
 * One piece. `a` counts notches of 15 degrees; pieces that only flip use 0 and 1.
 * `w` and `h` belong to walls, gates and puddles, `g` ties buttons to gates, `h` is also the thread length of hanging things.
 */
export interface Item { k: Kind; x: number; y: number; a?: number; w?: number; h?: number; g?: number }
export interface Level {
  name: string;
  /** Height of the box; giants are twice as tall. */
  h?: number;
  /** Said once by Oma Distel. */
  tip?: string;
  start: { x: number; y: number; dir: 1 | -1 };
  nest: { x: number; y: number };
  items: Item[];
  /** What lies in the drawer. */
  tray: Partial<Record<Kind, number>>;
  berries: [number, number][];
  /** One machine that works and catches every berry. */
  way?: Item[];
}
export const W = 12, H = 16, TALL = 32;

export interface Info { name: string; text: string; /** Notches per tap on the arrows; 0 cannot turn. */ turn: number; flip?: boolean; tray: boolean }
export const INFO: Record<Kind, Info> = {
  mauer: { name: 'Balken', text: 'Steht fest und bleibt es.', turn: 1, tray: false },
  brett: { name: 'Brett', text: 'Da rollt Purzel lang.', turn: 1, tray: true },
  leiste: { name: 'Brettchen', text: 'Ein kurzes Brett für enge Stellen.', turn: 1, tray: true },
  pilz: { name: 'Hüpfpilz', text: 'Wirft alles hoch, was auf dem Hut landet.', turn: 1, tray: true },
  kiste: { name: 'Kiste', text: 'Fällt, rutscht und drückt.', turn: 0, tray: true },
  wippe: { name: 'Wippe', text: 'Landet links was, fliegt rechts was.', turn: 0, flip: true, tray: true },
  kekse: { name: 'Keksreihe', text: 'Einer kippt, alle kippen.', turn: 0, tray: true },
  raupe: { name: 'Raupe', text: 'Trägt alles auf dem Rücken weiter.', turn: 0, flip: true, tray: true },
  frosch: { name: 'Frosch', text: 'Schluckt Purzel und spuckt ihn weit aus.', turn: 1, tray: true },
  blase: { name: 'Seifenblase', text: 'Trägt Purzel nach oben, bis sie anstößt.', turn: 0, tray: true },
  puste: { name: 'Pustefisch', text: 'Pustet immerzu in eine Richtung.', turn: 3, tray: true },
  loch: { name: 'Maulwurfsloch', text: 'Rein ins eine, raus aus dem anderen.', turn: 1, tray: true },
  nuss: { name: 'Walnuss', text: 'Rund und sehr schwer.', turn: 0, tray: true },
  knopf: { name: 'Knopf', text: 'Öffnet das Tor in seiner Farbe.', turn: 6, tray: false },
  tor: { name: 'Tor', text: 'Wartet auf den Knopf in seiner Farbe.', turn: 6, tray: false },
  pfuetze: { name: 'Pfütze', text: 'Platsch. Igel mögen das nicht.', turn: 0, tray: false },
  haenger: { name: 'Hängekiste', text: 'Purzels Stacheln schneiden den Faden durch.', turn: 0, tray: false },
  schwebe: { name: 'Ballonkiste', text: 'Fällt, wenn der Ballon platzt.', turn: 0, tray: false },
  eis: { name: 'Eisbrett', text: 'Spiegelglatt.', turn: 1, tray: true },
  honig: { name: 'Honigbrett', text: 'Klebt. Purzel wird ganz langsam.', turn: 1, tray: true },
  rad: { name: 'Mühlrad', text: 'Dreht sich immerzu und nimmt alles mit.', turn: 0, flip: true, tray: true },
  kuckuck: { name: 'Kuckucksuhr', text: 'Schubst jeden weg, der vor die Tür kommt.', turn: 0, flip: true, tray: true },
};
export const angles = (k: Kind) => { const i = INFO[k]; return i.flip ? [0, 1] : i.turn ? Array.from({ length: 24 / i.turn }, (_, n) => (n * i.turn > 12 ? n * i.turn - 24 : n * i.turn)) : [0]; };
/** The next angle for a turn to the right (1) or left (-1). */
export const turned = (k: Kind, a: number, by: 1 | -1) => { const l = angles(k); return l[(l.indexOf(a) - (INFO[k].flip ? 1 : by) + l.length * 2) % l.length]; };
