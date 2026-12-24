import type { PersonId } from './people';

/* ------------------------------------------------ what can stand in the house */
export type Use = 'bett' | 'herd' | 'sitz' | 'kamin' | 'klavier' | 'musik' | 'fische' | 'uhr' | 'malen';
export interface Furniture { name: string; text: string; /** Without a price it is found, won or there from the start. */ cost?: number; needs?: Record<string, number>; on: 'boden' | 'teppich' | 'wand'; w: number; d: number; cozy: number; use?: Use }
export const FURNITURE = {
  bett: { name: 'Altes Bett', text: 'Es knarzt, aber freundlich.', on: 'boden', w: 2, d: 2, cozy: 1, use: 'bett' },
  herd: { name: 'Herd', text: 'Hier wird aus Ernte Abendessen.', on: 'boden', w: 1, d: 1, cozy: 1, use: 'herd' },
  fenster: { name: 'Fenster', text: 'Mit Blick ins Tal.', cost: 90, on: 'wand', w: 1, d: 1, cozy: 1 },
  tisch: { name: 'Esstisch', text: 'Immer ist noch Platz für einen Teller.', cost: 120, needs: { holz: 8 }, on: 'boden', w: 2, d: 1, cozy: 4 },
  stuhl: { name: 'Stuhl', text: 'Zum kurz Hinsetzen.', cost: 45, needs: { holz: 3 }, on: 'boden', w: 1, d: 1, cozy: 2, use: 'sitz' },
  sessel: { name: 'Ohrensessel', text: 'Er umarmt zurück.', cost: 260, on: 'boden', w: 1, d: 1, cozy: 5, use: 'sitz' },
  sofa: { name: 'Knuddelsofa', text: 'Wer hier sitzt, bleibt.', cost: 480, needs: { holz: 10 }, on: 'boden', w: 2, d: 1, cozy: 7, use: 'sitz' },
  himmelbett: { name: 'Himmelbett', text: 'Wie Schlafen in einer Wolke mit Vorhang.', cost: 1600, needs: { holz: 25, stoffballen: 1 }, on: 'boden', w: 2, d: 2, cozy: 11, use: 'bett' },
  regal: { name: 'Bücherregal', text: 'Drei Bücher über Rüben, der Rest sind Abenteuer.', cost: 180, needs: { holz: 10 }, on: 'boden', w: 1, d: 1, cozy: 4 },
  kommode: { name: 'Kommode', text: 'Die unterste Schublade klemmt. Tradition.', cost: 150, needs: { holz: 8 }, on: 'boden', w: 1, d: 1, cozy: 3 },
  kamin: { name: 'Kamin', text: 'Knistert den ganzen Abend. Wärmt einmal am Tag richtig auf.', cost: 900, needs: { stein: 25 }, on: 'boden', w: 2, d: 1, cozy: 10, use: 'kamin' },
  stehlampe: { name: 'Stehlampe', text: 'Macht jede Ecke zur Leseecke.', cost: 140, on: 'boden', w: 1, d: 1, cozy: 4 },
  farn: { name: 'Topffarn', text: 'Bescheiden und grün.', cost: 60, on: 'boden', w: 1, d: 1, cozy: 3 },
  palme: { name: 'Zimmerpalme', text: 'Träumt vom Meer. Ist aber gern hier.', cost: 160, on: 'boden', w: 1, d: 1, cozy: 4 },
  katzenbaum: { name: 'Katzenbaum', text: 'Krümel entscheidet, wann sie herunterkommt.', cost: 320, needs: { holz: 6, wolle: 1 }, on: 'boden', w: 1, d: 1, cozy: 6 },
  klavier: { name: 'Klavier', text: 'Spielt sich fast von allein.', cost: 1800, needs: { holz: 20 }, on: 'boden', w: 2, d: 1, cozy: 10, use: 'klavier' },
  aquarium: { name: 'Aquarium', text: 'Zeigt Fische, die du schon gefangen hast.', cost: 750, needs: { kristall: 1 }, on: 'boden', w: 2, d: 1, cozy: 8, use: 'fische' },
  standuhr: { name: 'Standuhr', text: 'Geht acht Minuten vor. Mindestens.', cost: 380, needs: { holz: 10 }, on: 'boden', w: 1, d: 1, cozy: 5, use: 'uhr' },
  grammofon: { name: 'Grammofon', text: 'Antippen wechselt die Platte.', cost: 640, needs: { kupfererz: 4 }, on: 'boden', w: 1, d: 1, cozy: 6, use: 'musik' },
  staffelei: { name: 'Staffelei', text: 'Jeden Tag ein neues Bild.', cost: 220, needs: { holz: 5 }, on: 'boden', w: 1, d: 1, cozy: 4, use: 'malen' },
  rundteppich: { name: 'Runder Teppich', text: 'Hält Füße warm und Krümel fest.', cost: 140, on: 'teppich', w: 3, d: 2, cozy: 4 },
  laeufer: { name: 'Läufer', text: 'Läuft nicht weg.', cost: 80, on: 'teppich', w: 2, d: 1, cozy: 2 },
  herzteppich: { name: 'Herzteppich', text: 'Ein bisschen kitschig. Genau richtig.', cost: 260, needs: { wolle: 1 }, on: 'teppich', w: 2, d: 2, cozy: 5 },
  bild: { name: 'Bild vom Tal', text: 'Man sieht sogar das eigene Dach.', cost: 80, on: 'wand', w: 1, d: 1, cozy: 3 },
  spiegel: { name: 'Goldspiegel', text: 'Hallo, du!', cost: 130, needs: { sonnengold: 1 }, on: 'wand', w: 1, d: 1, cozy: 4 },
  kranz: { name: 'Trockenkranz', text: 'Riecht nach letztem Sommer.', cost: 70, on: 'wand', w: 1, d: 1, cozy: 3 },
  wandregal: { name: 'Marmeladenbrett', text: 'Nur zum Anschauen. Meistens.', cost: 170, needs: { holz: 4 }, on: 'wand', w: 2, d: 1, cozy: 4 },
  wimpel: { name: 'Wimpelkette', text: 'Ein kleines Fest, jeden Tag.', cost: 90, on: 'wand', w: 2, d: 1, cozy: 3 },
  lichterkette: { name: 'Sternenkette', text: 'Eulalia sagt, zwei davon sind richtig angeordnet.', cost: 240, on: 'wand', w: 3, d: 1, cozy: 5 },
  pokal: { name: 'Festpokal', text: 'Gold bei einem Festspiel.', on: 'boden', w: 1, d: 1, cozy: 5 },
  bergherz: { name: 'Herz des Berges', text: 'Es schlägt ganz langsam.', on: 'boden', w: 1, d: 1, cozy: 9 },
} as const satisfies Record<string, Furniture>;
export type FurnitureId = keyof typeof FURNITURE;
export const furniture = (id: FurnitureId): Furniture => FURNITURE[id];
export const FURNITURE_IDS = Object.keys(FURNITURE) as FurnitureId[];
/** Some prizes can stand on the farm as well, so they are the same good in the bag. */
export const goodOf = (id: FurnitureId) => (id === 'pokal' || id === 'bergherz' ? id : `m-${id}`);
export const furnitureOf = (good: string): FurnitureId | null => { const id = good.startsWith('m-') ? good.slice(2) : good; return id in FURNITURE && goodOf(id as FurnitureId) === good ? (id as FurnitureId) : null; };

export const PAPERS = {
  creme: { name: 'Vanille', cost: 0 }, streifen: { name: 'Bonbonstreifen', cost: 120 }, blumen: { name: 'Blümchen', cost: 160 }, herbst: { name: 'Blätterwald', cost: 160 }, karo: { name: 'Landhaus', cost: 200 }, sterne: { name: 'Sternenhimmel', cost: 320 },
} as const;
export const FLOORS = {
  dielen: { name: 'Alte Dielen', cost: 0 }, hell: { name: 'Birke', cost: 120 }, fliesen: { name: 'Küchenfliesen', cost: 160 }, fisch: { name: 'Fischgrät', cost: 200 }, rosa: { name: 'Zuckerguss', cost: 240 }, moos: { name: 'Moos', cost: 320 },
} as const;
export type PaperId = keyof typeof PAPERS; export type FloorId = keyof typeof FLOORS;

/** What makes a neighbour's eyes shine. */
export const FAVOURITE: Record<PersonId, { id: FurnitureId; say: string; hint: string }> = {
  wilma: { id: 'sofa', say: 'Ist das Sofa weich! Ich setz mich nur kurz. Kurz! Oh nein. Ich komm hier nie wieder hoch.', hint: 'Weißt du, was hier fehlt? Etwas, in dem man zu zweit versinken kann.' },
  bruno: { id: 'tisch', say: 'Ein richtiger Esstisch. Da passt ein Kuchen drauf. Da passen drei Kuchen drauf. Ich hol schnell drei Kuchen.', hint: 'Schön hier. Nur, wo isst du denn? Doch nicht im Stehen?' },
  balduin: { id: 'standuhr', say: 'Hör mal, wie die tickt. Saubere Arbeit. Geht vor, klar. Aber mit Haltung!', hint: 'Solide Wände. Aber so still. Hier müsste etwas ticken.' },
  grabo: { id: 'kamin', say: 'Feuer im Haus. Gut. Sehr gut. Ich steh hier einfach ein bisschen.', hint: 'Kühl hast du es. Ein Feuer wäre gut. Feuer ist immer gut.' },
  gerlinde: { id: 'katzenbaum', say: 'Du hast Krümel ein eigenes Möbel gekauft? Entschuldige, ich hab nur etwas im Auge.', hint: 'Und wo klettert Krümel? Eine Katze braucht einen Ausguck.' },
  ottilie: { id: 'aquarium', say: 'Die kenn ich! Den da links auch! Winkt der mir zu? Der winkt mir zu.', hint: 'Hübsch, hübsch. Aber kein Tropfen Wasser im ganzen Raum. Wie hältst du das aus?' },
  eulalia: { id: 'lichterkette', say: 'Sterne, die man anfassen kann. Und kein Himmel darüber. Das ist der schönste Ort der Welt.', hint: 'Es ist gemütlich. Nur die Decke ist so dunkel. Ein paar Sterne, vielleicht?' },
};
export const GUEST_TALK = ['Danke für die Einladung! Ich hab die Schuhe ausgezogen. Na ja, die Pfoten abgewischt.', 'Hier riecht es nach Zuhause. Wie machst du das?', 'Ich hab gar nicht aufgeräumt bei mir. Du auch nicht? Dann ist ja gut.', 'Noch fünf Minuten. Oder zehn. Es ist gerade so schön.'];

/** Points for each step of cosiness. Every step gives a little more breath a day. */
export const COZY = [12, 28, 48, 75, 105], COZY_NAME = ['Kahl', 'Bewohnt', 'Behaglich', 'Kuschelig', 'Herzenswarm', 'Schönstes Zuhause im Tal'];
