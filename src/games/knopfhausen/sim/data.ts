/** Everything that can be tuned: goods, buildings, needs, seasons. */
export const GOODS = {
  zweige: { name: 'Zweige', price: 1 }, bretter: { name: 'Bretter', price: 3 }, kiesel: { name: 'Kiesel', price: 3 },
  tau: { name: 'Tautropfen', price: 1 }, beeren: { name: 'Beeren', price: 1.5 }, fisch: { name: 'Fische', price: 2 },
  hafer: { name: 'Hafer', price: 1.5 }, mehl: { name: 'Mehl', price: 3 }, brot: { name: 'Toast', price: 4 },
  flausch: { name: 'Flausch', price: 1.5 }, garn: { name: 'Garn', price: 4 }, muetzen: { name: 'Mützen', price: 9 },
  minze: { name: 'Minze', price: 1.5 }, tee: { name: 'Tee', price: 4 }, honig: { name: 'Honig', price: 4 },
  marmelade: { name: 'Marmelade', price: 9 }, kerzen: { name: 'Kerzen', price: 10 }, papier: { name: 'Papier', price: 4 }, buecher: { name: 'Bücher', price: 13 },
} as const;
export type Good = keyof typeof GOODS;
export const GOOD_IDS = Object.keys(GOODS) as Good[];
export type Bundle = Partial<Record<Good, number>>;

/** What grows or lies on the map. `n` harvests, then `back` seconds until it is full again (0 = never runs out). */
export const NODES = {
  busch: { good: 'zweige', n: 5, back: 110, work: 3.2, name: 'Farn' },
  beere: { good: 'beeren', n: 5, back: 62, work: 2.4, name: 'Erdbeerpflanze' },
  puste: { good: 'flausch', n: 4, back: 60, work: 2.6, name: 'Pusteblume' },
  fels: { good: 'kiesel', n: 0, back: 0, work: 5, name: 'Kieselhaufen' },
  blume: { good: 'honig', n: 5, back: 42, work: 3, name: 'Gänseblümchen' },
  fund: { good: null, n: 1, back: 0, work: 0, name: 'Fundstück' },
} as const;
export type NodeKind = keyof typeof NODES;

/** One unit of a good keeps one Wusel happy for `worth` seconds. */
export const NEEDS = {
  essen: { name: 'Essen', goods: ['beeren', 'fisch', 'brot'], worth: 95, weight: 3, sign: 'beeren', want: 'etwas zu essen' },
  tau: { name: 'Trinken', goods: ['tau'], worth: 120, weight: 2, sign: 'tau', want: 'frischen Tau' },
  brot: { name: 'Knuspriges', goods: ['brot'], worth: 170, weight: 1.4, sign: 'brot', want: 'warmen Toast' },
  musik: { name: 'Musik', at: 'spieluhr', worth: 260, weight: 1.2, sign: 'note', want: 'Musik zum Tanzen' },
  muetze: { name: 'Mützen', goods: ['muetzen'], worth: 520, weight: 1.2, sign: 'muetzen', want: 'eine warme Mütze' },
  tee: { name: 'Teestunde', goods: ['tee'], worth: 230, weight: 1.1, sign: 'tee', want: 'eine Tasse Tee' },
  bad: { name: 'Baden', at: 'badetasse', worth: 300, weight: 1.1, sign: 'blase', want: 'ein heißes Bad' },
  marmelade: { name: 'Süßes', goods: ['marmelade'], worth: 420, weight: 1, sign: 'marmelade', want: 'etwas Süßes' },
  kerzen: { name: 'Kerzenlicht', goods: ['kerzen'], worth: 460, weight: 1, sign: 'kerzen', want: 'Kerzenschein' },
  lesen: { name: 'Geschichten', at: 'buecherei', worth: 420, weight: 1, sign: 'buecher', want: 'eine Gutenachtgeschichte' },
  waerme: { name: 'Feuerholz', goods: ['zweige'], worth: 85, weight: 2.4, sign: 'feuer', want: 'Holz für den Ofen' },
} as const satisfies Record<string, { name: string; goods?: readonly Good[]; at?: string; worth: number; weight: number; sign: string; want: string }>;
export type Need = keyof typeof NEEDS;

export interface Tier { name: string; many: string; beds: number; needs: Need[]; rent: number; up?: Bundle; knopf?: number }
/** Homes grow in place, from an acorn to a cuckoo clock. */
export const TIERS: Tier[] = [
  { name: 'Der alte Stiefel', many: 'Stiefel', beds: 6, needs: ['essen', 'tau'], rent: 0.4 },
  { name: 'Eichelhaus', many: 'Eichelhäuser', beds: 3, needs: ['essen', 'tau'], rent: 0.6 },
  { name: 'Pilzhaus', many: 'Pilzhäuser', beds: 4, needs: ['essen', 'tau', 'brot', 'musik'], rent: 1, up: { bretter: 4, kiesel: 2 }, knopf: 10 },
  { name: 'Teekannenhaus', many: 'Teekannenhäuser', beds: 6, needs: ['essen', 'tau', 'brot', 'musik', 'muetze', 'tee', 'bad'], rent: 1.6, up: { bretter: 6, kiesel: 6 }, knopf: 35 },
  { name: 'Kuckucksuhr', many: 'Kuckucksuhren', beds: 8, needs: ['essen', 'tau', 'brot', 'musik', 'muetze', 'tee', 'bad', 'marmelade', 'kerzen', 'lesen'], rent: 2.5, up: { bretter: 12, kiesel: 10 }, knopf: 90 },
];
/** How content a home must be before it may grow. */
export const GLAD_UP = 0.72;

export type Kind = 'stiefel' | 'haus' | 'lager' | 'sammeln' | 'feld' | 'werk' | 'dienst' | 'post' | 'gaertner' | 'schmuck' | 'wunder' | 'fest';
export type Tab = 'wohnen' | 'sammeln' | 'handwerk' | 'freude' | 'schmuck' | 'wege';
export interface Bau {
  name: string; tab: Tab; kind: Kind; w: number; h: number; cost: Bundle; knopf?: number; text: string;
  /** Seconds of hammering. */ build: number;
  jobs?: number; node?: NodeKind; radius?: number;
  makes?: Good; n?: number; takes?: Bundle; time?: number;
  need?: Need; seats?: number; uses?: Good;
  charm?: number; shore?: boolean; lamp?: number; stages?: number;
}
export const BAU = {
  stiefel: { name: 'Der alte Stiefel', tab: 'wohnen', kind: 'stiefel', w: 3, h: 2, cost: {}, build: 1, text: 'Hier fing alles an. Lager und erste Schlafstube zugleich.' },
  haus: { name: 'Eichelhaus', tab: 'wohnen', kind: 'haus', w: 2, h: 2, cost: { zweige: 6 }, build: 7, text: 'Platz für 3 Wusel. Wächst später zum Pilzhaus, zur Teekanne und zur Kuckucksuhr.' },
  lager: { name: 'Streichholzschachtel', tab: 'wohnen', kind: 'lager', w: 2, h: 2, cost: { zweige: 8, bretter: 2 }, build: 9, text: 'Ein Lager. Kurze Wege für alle in der Nähe und Platz für 25 mehr von jeder Ware.' },

  zweigler: { name: 'Zweigsammler', tab: 'sammeln', kind: 'sammeln', w: 2, h: 2, cost: { zweige: 4 }, build: 6, jobs: 2, node: 'busch', radius: 5.5, makes: 'zweige', text: 'Schneidet Zweige von den Farnen ringsum.' },
  beerler: { name: 'Beerenkörbchen', tab: 'sammeln', kind: 'sammeln', w: 2, h: 2, cost: { zweige: 5 }, build: 6, jobs: 2, node: 'beere', radius: 5.5, makes: 'beeren', text: 'Pflückt Erdbeeren von den Pflanzen ringsum.' },
  brunnen: { name: 'Fingerhutbrunnen', tab: 'sammeln', kind: 'werk', w: 2, h: 2, cost: { zweige: 6 }, build: 7, jobs: 1, makes: 'tau', n: 2, time: 8.5, text: 'Sammelt Tautropfen. Geht überall.' },
  kiesler: { name: 'Sandeimerchen', tab: 'sammeln', kind: 'sammeln', w: 2, h: 2, cost: { zweige: 8, bretter: 2 }, build: 8, jobs: 2, node: 'fels', radius: 5.5, makes: 'kiesel', text: 'Schaufelt Kiesel. Muss nah an einem Kieselhaufen stehen.' },
  angler: { name: 'Sardinenbüchse', tab: 'sammeln', kind: 'werk', w: 2, h: 2, cost: { bretter: 6 }, build: 8, jobs: 2, makes: 'fisch', n: 1, time: 9, shore: true, text: 'Angelt Fische. Muss am Wasser stehen.' },
  puster: { name: 'Cocktailschirmchen', tab: 'sammeln', kind: 'sammeln', w: 2, h: 2, cost: { bretter: 5 }, build: 8, jobs: 2, node: 'puste', radius: 5.5, makes: 'flausch', text: 'Zupft Flausch von den Pusteblumen ringsum.' },
  hummeln: { name: 'Hummelkorb', tab: 'sammeln', kind: 'sammeln', w: 2, h: 2, cost: { bretter: 8, kiesel: 2 }, build: 9, jobs: 2, node: 'blume', radius: 5.5, makes: 'honig', text: 'Hummeln machen Honig aus den Gänseblümchen ringsum.' },
  hafer: { name: 'Haferfeld', tab: 'sammeln', kind: 'feld', w: 3, h: 3, cost: { zweige: 5 }, build: 7, jobs: 1, makes: 'hafer', n: 10, time: 48, text: 'Wächst doppelt so gut auf dunkler Erde. Im Winter ruht es.' },
  minze: { name: 'Minzbeet', tab: 'sammeln', kind: 'feld', w: 3, h: 3, cost: { zweige: 6 }, build: 7, jobs: 1, makes: 'minze', n: 10, time: 48, text: 'Minze für den Tee. Wächst doppelt so gut auf dunkler Erde.' },
  gaertner: { name: 'Blumentopf', tab: 'sammeln', kind: 'gaertner', w: 2, h: 2, cost: { bretter: 5, tau: 5 }, build: 8, jobs: 1, radius: 5.5, time: 11, text: 'Pflanzt in der Umgebung nach, was du aussuchst.' },

  spitzer: { name: 'Bleistiftspitzer', tab: 'handwerk', kind: 'werk', w: 2, h: 2, cost: { zweige: 10 }, build: 9, jobs: 2, makes: 'bretter', n: 1, takes: { zweige: 2 }, time: 7, text: 'Spitzt Zweige zu Brettern.' },
  muehle: { name: 'Windradmühle', tab: 'handwerk', kind: 'werk', w: 2, h: 2, cost: { bretter: 8, kiesel: 4 }, build: 12, jobs: 1, makes: 'mehl', n: 1, takes: { hafer: 1 }, time: 4.4, text: 'Mahlt Hafer zu Mehl.' },
  toaster: { name: 'Toasterbäckerei', tab: 'handwerk', kind: 'werk', w: 2, h: 2, cost: { bretter: 6, kiesel: 8 }, build: 13, jobs: 2, makes: 'brot', n: 2, takes: { mehl: 1, tau: 1 }, time: 9, text: 'Backt aus Mehl und Tau knusprigen Toast.' },
  spule: { name: 'Garnrolle', tab: 'handwerk', kind: 'werk', w: 2, h: 2, cost: { bretter: 8, kiesel: 3 }, build: 11, jobs: 2, makes: 'garn', n: 2, takes: { flausch: 2 }, time: 8, text: 'Spinnt Flausch zu Garn.' },
  strick: { name: 'Bommelstube', tab: 'handwerk', kind: 'werk', w: 2, h: 2, cost: { bretter: 10, garn: 3 }, build: 13, jobs: 2, makes: 'muetzen', n: 1, takes: { garn: 1 }, time: 11, text: 'Strickt aus Garn die wärmsten Mützen.' },
  teestube: { name: 'Teestube', tab: 'handwerk', kind: 'werk', w: 2, h: 2, cost: { bretter: 8, kiesel: 8 }, build: 13, jobs: 2, makes: 'tee', n: 2, takes: { minze: 2, tau: 1 }, time: 9, text: 'Kocht aus Minze und Tau duftenden Tee.' },
  glas: { name: 'Marmeladenglas', tab: 'handwerk', kind: 'werk', w: 2, h: 2, cost: { bretter: 10, kiesel: 10 }, build: 15, jobs: 2, makes: 'marmelade', n: 2, takes: { beeren: 2, honig: 1 }, time: 12, text: 'Kocht Beeren und Honig zu Marmelade.' },
  kerzler: { name: 'Kerzenstummel', tab: 'handwerk', kind: 'werk', w: 2, h: 2, cost: { bretter: 10, kiesel: 10 }, build: 15, jobs: 2, makes: 'kerzen', n: 2, takes: { honig: 1, garn: 1 }, time: 13, text: 'Zieht Kerzen aus Wachs und Garn.' },
  papierer: { name: 'Papierschiffchen', tab: 'handwerk', kind: 'werk', w: 2, h: 2, cost: { bretter: 10, kiesel: 4 }, build: 13, jobs: 2, makes: 'papier', n: 2, takes: { zweige: 2, tau: 1 }, time: 9, text: 'Schöpft aus Zweigen und Tau Papier.' },
  tinte: { name: 'Tintenfass', tab: 'handwerk', kind: 'werk', w: 2, h: 2, cost: { bretter: 12, kiesel: 12 }, build: 16, jobs: 2, makes: 'buecher', n: 1, takes: { papier: 2, garn: 1 }, time: 15, text: 'Hier entstehen aus Papier und Garn Bücher.' },

  spieluhr: { name: 'Spieluhr', tab: 'freude', kind: 'dienst', w: 2, h: 2, cost: { bretter: 6, kiesel: 4 }, knopf: 20, build: 12, need: 'musik', seats: 8, charm: 1, text: 'Musik! Wer vorbeikommt, tanzt eine Runde.' },
  badetasse: { name: 'Badetasse', tab: 'freude', kind: 'dienst', w: 2, h: 2, cost: { bretter: 8, kiesel: 12 }, knopf: 40, build: 14, jobs: 1, need: 'bad', seats: 5, uses: 'tau', text: 'Heißer Schaum in einer Kaffeetasse. Braucht Tau.' },
  buecherei: { name: 'Bücherei', tab: 'freude', kind: 'dienst', w: 3, h: 2, cost: { bretter: 16, kiesel: 12 }, knopf: 80, build: 18, jobs: 1, need: 'lesen', seats: 8, uses: 'buecher', text: 'Ein aufgeklapptes Buch voller Geschichten. Braucht ab und zu ein neues Buch.' },
  post: { name: 'Krähenpost', tab: 'freude', kind: 'post', w: 2, h: 2, cost: { bretter: 8, kiesel: 4 }, knopf: 10, build: 12, text: 'Krähe Kora landet hier regelmäßig und handelt mit Knöpfen.' },
  leuchtturm: { name: 'Taschenlampenturm', tab: 'freude', kind: 'wunder', w: 3, h: 3, cost: { bretter: 60, kiesel: 80, kerzen: 12 }, knopf: 200, build: 90, stages: 3, charm: 6, lamp: 12, text: 'Ein Leuchtturm aus einer Taschenlampe. Man sieht ihn bis hinter die Pfütze.' },
  ballon: { name: 'Luftballonreise', tab: 'freude', kind: 'wunder', w: 3, h: 3, cost: { bretter: 50, garn: 50, papier: 40 }, knopf: 250, build: 90, stages: 3, charm: 6, text: 'Ein roter Luftballon mit Fingerhutkorb. Fliegt jeden Abend eine Runde.' },
  lichterbaum: { name: 'Lichterbaum', tab: 'freude', kind: 'wunder', w: 3, h: 3, cost: { zweige: 80, muetzen: 16, kerzen: 32 }, knopf: 300, build: 90, stages: 3, charm: 8, lamp: 8, text: 'Ein Tannenzweig voller Kerzen, Knöpfe und Bommeln. Der schönste Platz im Dorf.' },

  blumen: { name: 'Eierbecherblumen', tab: 'schmuck', kind: 'schmuck', w: 1, h: 1, cost: { zweige: 1 }, knopf: 3, build: 2, charm: 1, text: 'Ein Eierbecher voller Blumen.' },
  laterne: { name: 'Glühwürmchenglas', tab: 'schmuck', kind: 'schmuck', w: 1, h: 1, cost: { zweige: 2 }, knopf: 6, build: 2, charm: 1, lamp: 5.5, text: 'Leuchtet nachts ganz von allein.' },
  domino: { name: 'Dominobank', tab: 'schmuck', kind: 'schmuck', w: 1, h: 1, cost: { bretter: 1 }, knopf: 5, build: 2, charm: 1, text: 'Zum Ausruhen für müde Wuselbeine.' },
  zwerg: { name: 'Schachpferd', tab: 'schmuck', kind: 'schmuck', w: 1, h: 1, cost: { kiesel: 2 }, knopf: 12, build: 3, charm: 1.6, text: 'Ein edles Ross. Niemand weiß, wo der Rest ist.' },
  kreisel: { name: 'Brummkreisel', tab: 'schmuck', kind: 'schmuck', w: 1, h: 1, cost: { bretter: 2 }, knopf: 14, build: 3, charm: 1.6, text: 'Dreht sich und dreht sich und dreht sich.' },
  murmeln: { name: 'Murmelbrunnen', tab: 'schmuck', kind: 'schmuck', w: 2, h: 2, cost: { kiesel: 10 }, knopf: 40, build: 6, charm: 3, text: 'Es plätschert so schön.' },
  ente: { name: 'Quietscheente', tab: 'schmuck', kind: 'schmuck', w: 2, h: 2, cost: { bretter: 4 }, knopf: 60, build: 6, charm: 3.4, text: 'Tipp sie an. Du weißt, was dann passiert.' },

  feuer: { name: 'Lagerfeuer', tab: 'freude', kind: 'fest', w: 2, h: 2, cost: { zweige: 12, kiesel: 6 }, knopf: 25, build: 10, charm: 2, lamp: 6.5, text: 'Hier feiert das Dorf Feste, mit Tanz und Feuerwerk. Danach sind alle eine Weile glücklicher.' },
  soldat: { name: 'Nussknacker', tab: 'schmuck', kind: 'schmuck', w: 1, h: 1, cost: { bretter: 2 }, knopf: 16, build: 3, charm: 1.8, text: 'Passt auf, dass niemand traurig ist. Aus dem Fundbuch.' },
  drache: { name: 'Papierdrachen', tab: 'schmuck', kind: 'schmuck', w: 1, h: 1, cost: { zweige: 3 }, knopf: 18, build: 3, charm: 1.8, text: 'Zieht an der Schnur und will nach oben. Aus dem Fundbuch.' },
  karussell: { name: 'Fingerhutkarussell', tab: 'schmuck', kind: 'schmuck', w: 2, h: 2, cost: { bretter: 10, kiesel: 4 }, knopf: 70, build: 8, charm: 3.8, text: 'Einmal rundherum kostet nichts. Aus dem Fundbuch.' },
  schneekugel: { name: 'Schneekugel', tab: 'schmuck', kind: 'schmuck', w: 2, h: 2, cost: { kiesel: 12, tau: 6 }, knopf: 90, build: 8, charm: 4.2, lamp: 5, text: 'Darin wohnt noch ein Dorf. Und darin noch eins? Aus dem Fundbuch.' },
} as const satisfies Record<string, Bau>;
export type BauId = keyof typeof BAU;
export const BAU_IDS = Object.keys(BAU) as BauId[];
export const bau = (id: BauId): Bau => BAU[id];

/** Things painted onto tiles instead of built. */
export const WAYS = {
  weg: { name: 'Kieselweg', cost: { kiesel: 1 } as Bundle, knopf: 0, text: 'Zieh mit dem Finger. Hier wuselt es sich fast doppelt so schnell.' },
  knopfweg: { name: 'Knopfpflaster', cost: { kiesel: 1 } as Bundle, knopf: 2, text: 'So schnell wie Kiesel und viel hübscher. Macht die Häuser ringsum schöner.' },
  steg: { name: 'Eisstielsteg', cost: { bretter: 1 } as Bundle, knopf: 0, text: 'Führt über Wasser. Zieh mit dem Finger ans andere Ufer.' },
} as const;
export type WayId = keyof typeof WAYS;
export const WAY_IDS: WayId[] = ['weg', 'knopfweg', 'steg'];
export type Plan = BauId | WayId;
export const isWay = (p: string): p is WayId => p in WAYS;

export const PLANTS = ['busch', 'beere', 'puste', 'blume'] as const;
export type Plant = (typeof PLANTS)[number];

export type Season = 'fruehling' | 'sommer' | 'herbst' | 'winter';
export const SEASONS: Season[] = ['fruehling', 'sommer', 'herbst', 'winter'];
export const SEASON_NAME: Record<Season, string> = { fruehling: 'Frühling', sommer: 'Sommer', herbst: 'Herbst', winter: 'Winter' };
/** Seconds of a day and days of a season. */
export const DAY = 110, SEASON_DAYS = 2;

export const NAMES = 'Mimi Tüte Pompom Fusel Wido Krümli Lotti Zwirn Hansi Bommel Pauli Flocke Nuppi Tilda Schnurz Kiki Murkel Bibo Fips Lumpi Romy Knirps Trudel Olli Zuppel Wanda Muckel Pelle Socke Ida Schnipsel Teddy Bruno Fluse Greta Hoppel Juli Kasimir Lulu Möhrle Nele Ole Paulinchen Quirli Rübe Sepp Tinka Ulla Vroni Wichtel Yuki Zottel Anton Berta Clara Dötz Emil Frida Gustl Hilde Ivo Jette Kuno Lina Momo Nico Oskar Pia Rosa Suse Theo Urmel Vera Willi Zora'.split(' ');
