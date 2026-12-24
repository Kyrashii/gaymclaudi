import type { Icon } from '../ui/icons';

export interface Item {
  name: string; text: string; icon: Icon; price: number;
  kind: 'schleife' | 'heilung' | 'charme' | 'freund' | 'wichtig';
  /** Ribbons: factor. */
  hold?: number;
  heal?: number; revive?: number; cure?: boolean; trust?: number; level?: boolean;
}
export const ITEMS = {
  schleife: { name: 'Leinenschleife', text: 'Damit bindest du neue Freundschaften.', icon: 'schleife', price: 40, kind: 'schleife', hold: 1 },
  samtschleife: { name: 'Samtschleife', text: 'Sitzt fester als Leinen.', icon: 'samtschleife', price: 110, kind: 'schleife', hold: 1.6 },
  seidenschleife: { name: 'Seidenschleife', text: 'So weich, dass kaum jemand Nein sagt.', icon: 'seidenschleife', price: 260, kind: 'schleife', hold: 2.4 },
  goldschleife: { name: 'Goldschleife', text: 'Hält immer. Es gibt nur ganz wenige.', icon: 'goldschleife', price: 0, kind: 'schleife', hold: 999 },
  keks: { name: 'Haferkeks', text: 'Heilt 35 Kraftpunkte.', icon: 'keks', price: 30, kind: 'heilung', heal: 35 },
  kuchen: { name: 'Muffin', text: 'Heilt 90 Kraftpunkte.', icon: 'kuchen', price: 90, kind: 'heilung', heal: 90 },
  torte: { name: 'Sahnetorte', text: 'Heilt alle Kraftpunkte.', icon: 'torte', price: 240, kind: 'heilung', heal: 9999 },
  tee: { name: 'Kräutertee', text: 'Heilt jeden Zustand.', icon: 'tee', price: 45, kind: 'heilung', cure: true },
  honig: { name: 'Honigtopf', text: 'Weckt ein erschöpftes Mumpel mit halber Kraft.', icon: 'honig', price: 150, kind: 'heilung', revive: 0.5 },
  beere: { name: 'Waldbeere', text: 'Heilt 15. Wilden Mumpel zugeworfen macht sie zutraulich.', icon: 'beere', price: 15, kind: 'freund', heal: 15, trust: 0.35 },
  kranz: { name: 'Blumenkranz', text: 'Macht ein wildes Mumpel sehr zutraulich.', icon: 'kranz', price: 90, kind: 'freund', trust: 0.9 },
  zucker: { name: 'Zuckerperle', text: 'Eine Stufe mehr, sofort.', icon: 'zucker', price: 0, kind: 'heilung', level: true },
  klee: { name: 'Vierblatt', text: 'Zum Tragen: mehr Volltreffer.', icon: 'klee', price: 420, kind: 'charme' },
  muschel: { name: 'Rauschmuschel', text: 'Zum Tragen: heilt jede Runde ein wenig.', icon: 'muschel', price: 480, kind: 'charme' },
  feder: { name: 'Windfeder', text: 'Zum Tragen: ein Fünftel mehr Tempo.', icon: 'feder', price: 380, kind: 'charme' },
  kiesel: { name: 'Glückskiesel', text: 'Zum Tragen: ein Siebtel mehr Schutz.', icon: 'kiesel', price: 400, kind: 'charme' },
  chili: { name: 'Zwergenchili', text: 'Zum Tragen: ein Siebtel mehr Kraft.', icon: 'chili', price: 460, kind: 'charme' },
  gloeckchen: { name: 'Silberglöckchen', text: 'Zum Tragen: eine Puste mehr zu Beginn.', icon: 'gloeckchen', price: 440, kind: 'charme' },
  lupe: { name: 'Leselupe', text: 'Zum Tragen: die Hälfte mehr Erfahrung.', icon: 'lupe', price: 0, kind: 'charme' },
  schere: { name: 'Gartenschere', text: 'Schneidet Dornenranken durch.', icon: 'schere', price: 0, kind: 'wichtig' },
  lampe: { name: 'Sturmlaterne', text: 'Macht dunkle Höhlen hell.', icon: 'lampe', price: 0, kind: 'wichtig' },
  hammer: { name: 'Esses Hammer', text: 'Zerschlägt rissige Felsen.', icon: 'hammer', price: 0, kind: 'wichtig' },
} as const satisfies Record<string, Item>;
export type ItemId = keyof typeof ITEMS;
export const item = (id: ItemId): Item => ITEMS[id];
export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];
export type Bag = Partial<Record<ItemId, number>>;
