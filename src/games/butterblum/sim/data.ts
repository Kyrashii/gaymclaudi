import { FURNITURE, goodOf, type Furniture, type FurnitureId } from './furniture';
/** Everything the valley knows: goods, crops, animals, buildings, recipes, wishes. Only data, no rules. */
export const SEASONS = ['fruehling', 'sommer', 'herbst', 'winter'] as const;
export type Season = (typeof SEASONS)[number];
export const SEASON_NAME: Record<Season, string> = { fruehling: 'Frühling', sommer: 'Sommer', herbst: 'Herbst', winter: 'Winter' };
export const SEASON_DAYS = 12;
/** Day of the season (1-based) on which the village celebrates. */
export const FEAST_DAY = 10;
export type Weather = 'sonne' | 'regen' | 'wind' | 'schnee';

/* ------------------------------------------------ crops */
export interface Crop { name: string; season: Season; days: number; again?: number; seed: number; sell: number; jam?: string; more?: number }
export const CROPS = {
  radieschen: { name: 'Radieschen', season: 'fruehling', days: 2, seed: 12, sell: 24 },
  kartoffel: { name: 'Kartoffel', season: 'fruehling', days: 4, seed: 22, sell: 32, more: 0.6 },
  tulpe: { name: 'Tulpe', season: 'fruehling', days: 3, seed: 16, sell: 36 },
  erdbeere: { name: 'Erdbeere', season: 'fruehling', days: 5, again: 2, seed: 60, sell: 42, jam: 'Erdbeermarmelade' },
  spargel: { name: 'Spargel', season: 'fruehling', days: 4, again: 2, seed: 50, sell: 32 },
  tomate: { name: 'Tomate', season: 'sommer', days: 4, again: 2, seed: 55, sell: 36, jam: 'Tomatensoße' },
  mais: { name: 'Mais', season: 'sommer', days: 5, seed: 40, sell: 92 },
  sonnenblume: { name: 'Sonnenblume', season: 'sommer', days: 4, seed: 30, sell: 66 },
  melone: { name: 'Melone', season: 'sommer', days: 7, seed: 80, sell: 215, jam: 'Melonengelee' },
  lavendel: { name: 'Lavendel', season: 'sommer', days: 3, seed: 26, sell: 50 },
  paprika: { name: 'Paprika', season: 'sommer', days: 5, again: 2, seed: 75, sell: 48, jam: 'Paprikamus' },
  karotte: { name: 'Karotte', season: 'herbst', days: 3, seed: 26, sell: 54 },
  aubergine: { name: 'Aubergine', season: 'herbst', days: 4, again: 2, seed: 65, sell: 44, jam: 'Auberginenmus' },
  traube: { name: 'Traube', season: 'herbst', days: 5, again: 2, seed: 85, sell: 58, jam: 'Traubengelee' },
  kuerbis: { name: 'Kürbis', season: 'herbst', days: 7, seed: 95, sell: 250, jam: 'Kürbiskompott' },
  rotebete: { name: 'Rote Bete', season: 'herbst', days: 4, seed: 36, sell: 78 },
  gruenkohl: { name: 'Grünkohl', season: 'winter', days: 3, seed: 28, sell: 58 },
  schneerose: { name: 'Schneerose', season: 'winter', days: 4, seed: 42, sell: 92 },
  frostbeere: { name: 'Frostbeere', season: 'winter', days: 5, again: 2, seed: 95, sell: 64, jam: 'Frostbeermarmelade' },
  lauch: { name: 'Lauch', season: 'winter', days: 4, seed: 36, sell: 76 },
  sternruebe: { name: 'Sternrübe', season: 'winter', days: 7, seed: 110, sell: 285 },
} as const satisfies Record<string, Crop>;
export type CropId = keyof typeof CROPS;
export const CROP_IDS = Object.keys(CROPS) as CropId[];
export const crop = (id: CropId): Crop => CROPS[id];
/** Nine of these in a square sometimes grow together overnight. */
export const GIANTS: CropId[] = ['radieschen', 'melone', 'kuerbis', 'gruenkohl', 'sternruebe'];
export const BLOSSOMS: CropId[] = ['tulpe', 'sonnenblume', 'schneerose', 'lavendel'];

/* ------------------------------------------------ fruit trees */
export interface Fruit { name: string; season: Season; sell: number; jam: string; tree: string; cost: number }
export const FRUITS = {
  kirsche: { name: 'Kirsche', season: 'fruehling', sell: 34, jam: 'Kirschmarmelade', tree: 'Kirschbaum', cost: 480 },
  pfirsich: { name: 'Pfirsich', season: 'sommer', sell: 42, jam: 'Pfirsichmarmelade', tree: 'Pfirsichbaum', cost: 560 },
  apfel: { name: 'Apfel', season: 'herbst', sell: 38, jam: 'Apfelmus', tree: 'Apfelbaum', cost: 520 },
  mandarine: { name: 'Mandarine', season: 'winter', sell: 50, jam: 'Mandarinengelee', tree: 'Mandarinenbaum', cost: 680 },
} as const satisfies Record<string, Fruit>;
export type FruitId = keyof typeof FRUITS;
export const FRUIT_IDS = Object.keys(FRUITS) as FruitId[];
/** Nights until a young tree is grown. */
export const TREE_GROWN = 8;

/* ------------------------------------------------ fish */
export interface Fish { name: string; sell: number; where: ('fluss' | 'teich' | 'meer')[]; seasons?: Season[]; night?: boolean; day?: boolean; rain?: boolean; hard: number; rare?: number }
export const FISH = {
  rotauge: { name: 'Rotauge', sell: 24, where: ['fluss', 'teich'], hard: 0.1 },
  barsch: { name: 'Barsch', sell: 34, where: ['fluss', 'teich'], hard: 0.22 },
  forelle: { name: 'Forelle', sell: 52, where: ['fluss'], seasons: ['fruehling', 'sommer'], hard: 0.35 },
  karpfen: { name: 'Karpfen', sell: 44, where: ['teich'], hard: 0.25 },
  goldfisch: { name: 'Goldfisch', sell: 110, where: ['teich'], seasons: ['fruehling', 'sommer', 'herbst'], day: true, hard: 0.5, rare: 0.35 },
  hecht: { name: 'Hecht', sell: 88, where: ['fluss'], seasons: ['herbst', 'winter'], hard: 0.6, rare: 0.6 },
  lachs: { name: 'Lachs', sell: 78, where: ['fluss'], seasons: ['herbst'], hard: 0.5 },
  wels: { name: 'Wels', sell: 130, where: ['fluss', 'teich'], rain: true, hard: 0.7, rare: 0.7 },
  aal: { name: 'Aal', sell: 96, where: ['fluss'], night: true, hard: 0.62, rare: 0.8 },
  eisfisch: { name: 'Eisfisch', sell: 84, where: ['fluss', 'teich'], seasons: ['winter'], hard: 0.45 },
  scholle: { name: 'Scholle', sell: 62, where: ['meer'], hard: 0.3 },
  tintenfisch: { name: 'Tintenfisch', sell: 120, where: ['meer'], night: true, hard: 0.6 },
  seepferdchen: { name: 'Seepferdchen', sell: 105, where: ['meer'], seasons: ['sommer', 'herbst'], hard: 0.45, rare: 0.6 },
  mondfisch: { name: 'Mondfisch', sell: 420, where: ['meer', 'teich'], night: true, hard: 0.95, rare: 0.12 },
} as const satisfies Record<string, Fish>;
export type FishId = keyof typeof FISH;
export const FISH_IDS = Object.keys(FISH) as FishId[];

/* ------------------------------------------------ foraging */
export const WILD = {
  baerlauch: { name: 'Bärlauch', sell: 18, seasons: ['fruehling'], where: 'wald' },
  veilchen: { name: 'Veilchen', sell: 22, seasons: ['fruehling'], where: 'wald' },
  himbeere: { name: 'Himbeere', sell: 24, seasons: ['sommer'], where: 'wald' },
  kleeblatt: { name: 'Glücksklee', sell: 90, seasons: ['fruehling', 'sommer'], where: 'wald', rare: 0.12 },
  steinpilz: { name: 'Steinpilz', sell: 38, seasons: ['herbst'], where: 'wald' },
  haselnuss: { name: 'Haselnuss', sell: 26, seasons: ['herbst'], where: 'wald' },
  kastanie: { name: 'Kastanie', sell: 22, seasons: ['herbst'], where: 'wald' },
  tannenzapfen: { name: 'Tannenzapfen', sell: 24, seasons: ['winter'], where: 'wald' },
  eisblume: { name: 'Eisblume', sell: 62, seasons: ['winter'], where: 'wald', rare: 0.45 },
  muschel: { name: 'Muschel', sell: 40, seasons: ['fruehling', 'sommer', 'herbst', 'winter'], where: 'strand' },
  bernstein: { name: 'Bernstein', sell: 180, seasons: ['fruehling', 'sommer', 'herbst', 'winter'], where: 'strand', rare: 0.12 },
} as const satisfies Record<string, { name: string; sell: number; seasons: Season[]; where: 'wald' | 'strand'; rare?: number }>;
export type WildId = keyof typeof WILD;

/* ------------------------------------------------ below the hill */
/** Ores and gems. `from` is the first floor where they turn up. */
export const ORES = {
  kupfererz: { name: 'Kupfererz', sell: 16, from: 1, often: 10 }, amethyst: { name: 'Amethyst', sell: 45, from: 4, often: 4 }, silbererz: { name: 'Silbererz', sell: 34, from: 8, often: 8 },
  rubin: { name: 'Rubin', sell: 90, from: 14, often: 3 }, sonnengold: { name: 'Sonnengold', sell: 70, from: 18, often: 6 }, mondstein: { name: 'Mondstein', sell: 150, from: 23, often: 1.6 },
} as const satisfies Record<string, { name: string; sell: number; from: number; often: number }>;
export type OreId = keyof typeof ORES;
export const ORE_IDS = Object.keys(ORES) as OreId[];
/** Old things in old chests, four for each of the three layers. */
export const TREASURES = {
  schneckenstein: { name: 'Schneckenstein', sell: 110, layer: 0, text: 'Vor sehr langer Zeit war hier Meer.' }, wichtelmuenze: { name: 'Wichtelmünze', sell: 130, layer: 0, text: 'Auf der einen Seite lacht jemand, auf der anderen auch.' },
  goldknopf: { name: 'Goldener Knopf', sell: 150, layer: 0, text: 'Irgendwo rutscht seit hundert Jahren eine Hose.' }, blattstein: { name: 'Blatt im Stein', sell: 120, layer: 0, text: 'Der älteste Herbst des Tals.' },
  milchzahn: { name: 'Drachenmilchzahn', sell: 210, layer: 1, text: 'Er wackelt noch ein bisschen.' }, spieluhr: { name: 'Spieluhr', sell: 250, layer: 1, text: 'Sie kennt nur ein Lied. Es ist deins.' },
  maeusekrone: { name: 'Mäusekrone', sell: 320, layer: 1, text: 'Sie passt. Das ist jetzt etwas unheimlich.' }, eisfeder: { name: 'Eisfeder', sell: 230, layer: 1, text: 'Schmilzt nicht, auch nicht in der warmen Pfote.' },
  steinei: { name: 'Steinernes Ei', sell: 380, layer: 2, text: 'Manchmal klopft es von innen. Bestimmt nur Einbildung.' }, zwergenkanne: { name: 'Zwergenkanne', sell: 340, layer: 2, text: 'Der Tee darin ist noch lauwarm.' },
  sternsplitter: { name: 'Sternsplitter', sell: 450, layer: 2, text: 'Eulalia wird weinen vor Glück.' }, kerze: { name: 'Ewige Kerze', sell: 360, layer: 2, text: 'Niemand hat sie je ausgepustet bekommen.' },
} as const satisfies Record<string, { name: string; sell: number; layer: number; text: string }>;
export type TreasureId = keyof typeof TREASURES;
export const TREASURE_IDS = Object.keys(TREASURES) as TreasureId[];
export const LAYERS = ['Wurzelgang', 'Kristallhallen', 'Glutgrund'];
/** Every so many floors there is a camp with a lift. */
export const CAMP = 5, HEART_FLOOR = 30;
/** Things Grabo makes once and Pip wears for good. */
export interface Gear { name: string; text: string; cost: number; needs: Record<string, number> }
export const GEAR = {
  lampe: { name: 'Grubenlampe', text: 'Macht den Stollen doppelt so hell.', cost: 200, needs: { kupfererz: 6 } },
  schal: { name: 'Kuschelschal', text: '30 Puste mehr, jeden Tag.', cost: 800, needs: { amethyst: 3, kupfererz: 10 } },
  stiefel: { name: 'Federstiefel', text: 'Du läufst überall ein Fünftel schneller.', cost: 1400, needs: { silbererz: 10 } },
  amulett: { name: 'Glücksamulett', text: 'Viel öfter doppelte Funde, im Wald und im Berg.', cost: 2200, needs: { rubin: 3, silbererz: 5 } },
  glocke: { name: 'Hirtenglocke', text: 'Einmal läuten, und alle Tiere sind gestreichelt und besucht. Sie hängt dann am Stall.', cost: 3200, needs: { sonnengold: 8, mondstein: 1 } },
} as const satisfies Record<string, Gear>;
export type GearId = keyof typeof GEAR;

/* ------------------------------------------------ animals */
export interface AnimalKind { name: string; cost: number; home: 'huehnerstall' | 'stall'; gives: string; every: number; names: string[]; text: string }
export const ANIMALS = {
  huhn: { name: 'Huhn', cost: 220, home: 'huehnerstall', gives: 'ei', every: 1, names: ['Pünktchen', 'Frieda', 'Dotti', 'Berta', 'Klecks', 'Henni', 'Mops', 'Lotta'], text: 'Legt jeden Tag ein Ei.' },
  ente: { name: 'Ente', cost: 380, home: 'huehnerstall', gives: 'entenei', every: 1, names: ['Paddel', 'Quinn', 'Tümpel', 'Schnatti', 'Wanda', 'Pfütze'], text: 'Legt jeden Tag ein Entenei und watschelt sehr wichtig.' },
  schaf: { name: 'Schaf', cost: 750, home: 'stall', gives: 'wolle', every: 2, names: ['Wölkchen', 'Flausch', 'Mähdy', 'Knäuel', 'Locke', 'Watte'], text: 'Gibt alle zwei Tage Wolle.' },
  kuh: { name: 'Kuh', cost: 1100, home: 'stall', gives: 'milch', every: 1, names: ['Butterfleck', 'Rosalie', 'Milka-Marie', 'Emma', 'Flecki', 'Hilde'], text: 'Gibt jeden Tag Milch.' },
  schwein: { name: 'Schwein', cost: 1700, home: 'stall', gives: 'trueffel', every: 2, names: ['Rosine', 'Schnuffel', 'Trudi', 'Eberhard', 'Speckuline', 'Matsch'], text: 'Schnüffelt alle zwei Tage einen Trüffel aus.' },
} as const satisfies Record<string, AnimalKind>;
export type AnimalId = keyof typeof ANIMALS;
export const animal = (id: AnimalId): AnimalKind => ANIMALS[id];

/* ------------------------------------------------ meals */
export interface Meal { name: string; needs: Record<string, number>; energy: number; sell: number; /** Neighbour who teaches it. */ from?: string; /** Good that gives Pip the idea. */ idea?: string }
/** A need such as `#fisch` takes any good of that kind. */
export const MEALS = {
  radieschenbrot: { name: 'Radieschenbrot', needs: { radieschen: 1, mehl: 1 }, energy: 30, sell: 62 },
  kartoffelsuppe: { name: 'Kartoffelsuppe', needs: { kartoffel: 2, baerlauch: 1 }, energy: 45, sell: 125 },
  erdbeerkuchen: { name: 'Erdbeerkuchen', needs: { erdbeere: 2, mehl: 1, ei: 1 }, energy: 60, sell: 215, from: 'Bruno' },
  fischspiess: { name: 'Fischspieß', needs: { '#fisch': 2 }, energy: 50, sell: 118, from: 'Ottilie' },
  popcorn: { name: 'Popcorn', needs: { mais: 1 }, energy: 30, sell: 128, from: 'Gerlinde' },
  pizza: { name: 'Pizza', needs: { tomate: 2, mehl: 1, kaese: 1 }, energy: 85, sell: 345, from: 'Bruno' },
  melonenbowle: { name: 'Melonenbowle', needs: { melone: 1, zucker: 1 }, energy: 70, sell: 320, from: 'Wilma' },
  karottenkuchen: { name: 'Karottenkuchen', needs: { karotte: 2, mehl: 1, ei: 1 }, energy: 65, sell: 235, from: 'Balduin' },
  pilzpfanne: { name: 'Pilzpfanne', needs: { steinpilz: 2, ei: 1 }, energy: 55, sell: 165, from: 'Grabo' },
  kuerbissuppe: { name: 'Kürbissuppe', needs: { kuerbis: 1, milch: 1 }, energy: 90, sell: 420, from: 'Bruno' },
  eintopf: { name: 'Grünkohleintopf', needs: { gruenkohl: 2, kartoffel: 1 }, energy: 60, sell: 200, from: 'Balduin' },
  sternkekse: { name: 'Sternkekse', needs: { sternruebe: 1, mehl: 1, zucker: 1 }, energy: 75, sell: 420, from: 'Eulalia' },
  honigmilch: { name: 'Honigmilch', needs: { honig: 1, milch: 1 }, energy: 60, sell: 235, from: 'Gerlinde' },
  spargelteller: { name: 'Spargelteller', needs: { spargel: 3, kartoffel: 1 }, energy: 60, sell: 175, idea: 'spargel' },
  kirschkuchen: { name: 'Kirschkuchen', needs: { kirsche: 3, mehl: 1, ei: 1 }, energy: 65, sell: 235, idea: 'kirsche' },
  lavendeltee: { name: 'Lavendeltee', needs: { lavendel: 2, honig: 1 }, energy: 75, sell: 250, idea: 'lavendel' },
  pfirsicheis: { name: 'Pfirsicheis', needs: { pfirsich: 2, milch: 1, zucker: 1 }, energy: 80, sell: 270, idea: 'pfirsich' },
  paprikaschiffchen: { name: 'Paprikaschiffchen', needs: { paprika: 2, kaese: 1 }, energy: 90, sell: 370, idea: 'paprika' },
  rotebetesalat: { name: 'Rote-Bete-Salat', needs: { rotebete: 1, apfel: 1 }, energy: 55, sell: 165, idea: 'rotebete' },
  apfelstrudel: { name: 'Apfelstrudel', needs: { apfel: 3, mehl: 1, zucker: 1 }, energy: 75, sell: 215, idea: 'apfel' },
  lauchkuchen: { name: 'Lauchkuchen', needs: { lauch: 2, mehl: 1, ei: 1 }, energy: 80, sell: 290, idea: 'lauch' },
  funkelsuppe: { name: 'Funkelsuppe', needs: { leuchtpilz: 3, milch: 1 }, energy: 110, sell: 230, idea: 'leuchtpilz' },
} as const satisfies Record<string, Meal>;
export type MealId = keyof typeof MEALS;
export const meal = (id: MealId): Meal => MEALS[id];

/* ------------------------------------------------ decor for the farm */
export interface Decor { name: string; cost?: number; solid?: boolean; text: string; /** It is a sapling that bears this. */ fruit?: FruitId }
export const DECOR = {
  regner: { name: 'Wichtelregner', cost: 260, solid: true, text: 'Gießt jeden Morgen die acht Beete ringsum.' },
  zaun: { name: 'Zaun', cost: 8, solid: true, text: 'Hält niemanden auf, sieht aber ordentlich aus.' },
  trittstein: { name: 'Trittstein', cost: 6, text: 'Für schöne Wege.' },
  gartenlampe: { name: 'Gartenlampe', cost: 60, solid: true, text: 'Leuchtet, sobald es dämmert.' },
  blumenkuebel: { name: 'Blumenkübel', cost: 45, solid: true, text: 'Blüht das ganze Jahr.' },
  bank: { name: 'Gartenbank', cost: 90, solid: true, text: 'Zum Füße hochlegen.' },
  vogelhaus: { name: 'Vogelhaus', cost: 120, solid: true, text: 'Morgens wird gezwitschert.' },
  zwerg: { name: 'Gartenzwerg', cost: 150, solid: true, text: 'Er zwinkert, wenn keiner hinsieht.' },
  bluetenbogen: { name: 'Blütenbogen', text: 'Preis vom Blütenfest.' },
  sonnensegel: { name: 'Sonnenschirm', solid: true, text: 'Preis vom Seefest.' },
  vogelscheuche: { name: 'Vogelscheuche', solid: true, text: 'Preis vom Erntefest. Hat noch nie jemanden erschreckt.' },
  schneemann: { name: 'Schneemann', solid: true, text: 'Preis vom Lichterfest. Schmilzt nie.' },
  pokal: { name: 'Festpokal', solid: true, text: 'Gold bei einem Festspiel. Man kann sich darin spiegeln.' },
  bergherz: { name: 'Herz des Berges', solid: true, text: 'Es schlägt ganz langsam und leuchtet dabei.' },
  kirschbaum: { name: 'Kirschbaum', cost: FRUITS.kirsche.cost, solid: true, fruit: 'kirsche', text: 'Nach acht Nächten groß. Trägt dann jeden Frühling Kirschen.' },
  pfirsichbaum: { name: 'Pfirsichbaum', cost: FRUITS.pfirsich.cost, solid: true, fruit: 'pfirsich', text: 'Nach acht Nächten groß. Trägt dann jeden Sommer Pfirsiche.' },
  apfelbaum: { name: 'Apfelbaum', cost: FRUITS.apfel.cost, solid: true, fruit: 'apfel', text: 'Nach acht Nächten groß. Trägt dann jeden Herbst Äpfel.' },
  mandarinenbaum: { name: 'Mandarinenbaum', cost: FRUITS.mandarine.cost, solid: true, fruit: 'mandarine', text: 'Nach acht Nächten groß. Trägt dann sogar im Schnee.' },
} as const satisfies Record<string, Decor>;
export type DecorId = keyof typeof DECOR;
export const decor = (id: DecorId): Decor => DECOR[id];

/* ------------------------------------------------ all goods */
export type Kind = 'ernte' | 'obst' | 'saat' | 'fisch' | 'wild' | 'hof' | 'glas' | 'gericht' | 'stoff' | 'deko' | 'berg' | 'schatz' | 'moebel';
export interface Item { name: string; kind: Kind; sell: number; energy?: number; /** Second icon drawn small on top. */ of?: string; icon: string; text?: string }
const items: Record<string, Item> = {};
for (const [id, c] of Object.entries(CROPS) as [CropId, Crop][]) items[id] = { name: c.name, kind: 'ernte', sell: c.sell, energy: BLOSSOMS.includes(id) ? undefined : Math.round(6 + c.sell / 12), icon: id };
for (const [id, c] of Object.entries(CROPS) as [CropId, Crop][]) items[`saat-${id}`] = { name: id === 'rotebete' ? 'Rote-Bete-Samen' : c.name.endsWith('beere') ? `${c.name.slice(0, -1)}samen` : `${c.name}${c.name.endsWith('e') ? 'n' : ''}samen`, kind: 'saat', sell: Math.floor(c.seed / 3), icon: 'tuete', of: id };
for (const [id, f] of Object.entries(FRUITS) as [FruitId, Fruit][]) { items[id] = { name: f.name, kind: 'obst', sell: f.sell, energy: 12, icon: id }; items[`glas-${id}`] = { name: f.jam, kind: 'glas', sell: Math.round(f.sell * 1.9 + 45), energy: 25, icon: 'glas', of: id }; }
for (const [id, f] of Object.entries(FISH)) items[id] = { name: f.name, kind: 'fisch', sell: f.sell, icon: id };
for (const [id, o] of Object.entries(ORES)) items[id] = { name: o.name, kind: 'berg', sell: o.sell, icon: id };
items.leuchtpilz = { name: 'Leuchtpilz', kind: 'berg', sell: 22, energy: 14, icon: 'leuchtpilz' };
for (const [id, t] of Object.entries(TREASURES)) items[id] = { name: t.name, kind: 'schatz', sell: t.sell, icon: id, text: t.text };
for (const [id, w] of Object.entries(WILD)) items[id] = { name: w.name, kind: 'wild', sell: w.sell, energy: ['himbeere', 'haselnuss', 'baerlauch'].includes(id) ? 10 : undefined, icon: id };
Object.assign(items, {
  ei: { name: 'Ei', kind: 'hof', sell: 42, icon: 'ei' }, entenei: { name: 'Entenei', kind: 'hof', sell: 64, icon: 'entenei' }, wolle: { name: 'Wolle', kind: 'hof', sell: 150, icon: 'wolle' },
  milch: { name: 'Milch', kind: 'hof', sell: 95, energy: 20, icon: 'milch' }, trueffel: { name: 'Trüffel', kind: 'hof', sell: 290, icon: 'trueffel' }, honig: { name: 'Honig', kind: 'hof', sell: 90, energy: 15, icon: 'honig' },
  kaese: { name: 'Käse', kind: 'hof', sell: 190, energy: 35, icon: 'kaese' }, mayo: { name: 'Mayonnaise', kind: 'hof', sell: 105, icon: 'mayo' }, stoffballen: { name: 'Stoffballen', kind: 'hof', sell: 310, icon: 'stoffballen' }, trueffeloel: { name: 'Trüffelöl', kind: 'hof', sell: 520, icon: 'trueffeloel' },
  holz: { name: 'Holz', kind: 'stoff', sell: 5, icon: 'holz' }, stein: { name: 'Stein', kind: 'stoff', sell: 5, icon: 'stein' }, kristall: { name: 'Kristall', kind: 'stoff', sell: 120, icon: 'kristall' },
  heu: { name: 'Heu', kind: 'stoff', sell: 3, icon: 'heu', text: 'Futter. Landet von allein in der Krippe.' }, kompost: { name: 'Kompost', kind: 'stoff', sell: 6, icon: 'kompost', text: 'Kommt beim Säen von allein in die Erde und verdoppelt oft die Ernte.' },
  mehl: { name: 'Mehl', kind: 'stoff', sell: 10, icon: 'mehl' }, zucker: { name: 'Zucker', kind: 'stoff', sell: 12, icon: 'zucker' },
} satisfies Record<string, Item>);
for (const [id, m] of Object.entries(MEALS) as [MealId, Meal][]) items[id] = { name: m.name, kind: 'gericht', sell: m.sell, energy: m.energy, icon: id };
for (const [id, c] of Object.entries(CROPS) as [CropId, Crop][]) if (c.jam) items[`glas-${id}`] = { name: c.jam, kind: 'glas', sell: Math.round(c.sell * 1.9 + 45), energy: 25, icon: 'glas', of: id };
for (const [id, d] of Object.entries(DECOR) as [DecorId, Decor][]) items[id] = { name: d.name, kind: 'deko', sell: Math.floor((d.cost ?? 0) / 3), icon: id, text: d.text };
for (const [id, f] of Object.entries(FURNITURE) as [FurnitureId, Furniture][]) if (goodOf(id) !== id) items[goodOf(id)] = { name: f.name, kind: 'moebel', sell: 0, icon: goodOf(id), text: f.text };
export const ITEMS: Readonly<Record<string, Item>> = items;
export const KIND_NAME: Record<Kind, string> = { ernte: 'Ernte', obst: 'Obst', saat: 'Saatgut', fisch: 'Fische', wild: 'Gesammeltes', hof: 'Vom Hof', glas: 'Eingemachtes', gericht: 'Gerichte', stoff: 'Material', deko: 'Deko', berg: 'Aus dem Berg', schatz: 'Schätze', moebel: 'Möbel' };
/** Goods that count for the album. */
export const ALBUM: Kind[] = ['ernte', 'obst', 'fisch', 'wild', 'hof', 'glas', 'gericht', 'berg', 'schatz'];

/* ------------------------------------------------ what Balduin builds */
export interface Build { name: string; text: string; cost: number; needs: Record<string, number>; after?: string }
export const BUILDS = {
  huehnerstall: { name: 'Hühnerstall', text: 'Platz für vier Hühner und Enten.', cost: 450, needs: { holz: 15 } },
  bienenstock: { name: 'Bienenstöcke', text: 'Alle zwei Tage Honig, außer im Winter.', cost: 420, needs: { holz: 10 } },
  einmachkueche: { name: 'Einmachküche', text: 'Aus Früchten wird Marmelade.', cost: 500, needs: { holz: 12, stein: 8 } },
  feld2: { name: 'Zweites Feld', text: '40 Beete mehr, östlich vom ersten.', cost: 650, needs: { holz: 10 } },
  stall: { name: 'Weidestall', text: 'Platz für vier Schafe, Kühe und Schweine.', cost: 1400, needs: { holz: 30, stein: 15 }, after: 'huehnerstall' },
  kaeserei: { name: 'Hofküche', text: 'Milch wird Käse, Eier werden Mayonnaise, Trüffel werden Öl.', cost: 900, needs: { holz: 15, stein: 15 }, after: 'huehnerstall' },
  webstuhl: { name: 'Webstuhl', text: 'Wolle wird Stoff.', cost: 850, needs: { holz: 20 }, after: 'stall' },
  haus2: { name: 'Gemütliches Haus', text: 'Viel mehr Platz im Zimmer und 40 mehr Puste am Tag.', cost: 2800, needs: { holz: 40, stein: 20 } },
  huehnerstall2: { name: 'Hühnerstall-Anbau', text: 'Platz für vier Tiere mehr.', cost: 1500, needs: { holz: 25, stein: 10 }, after: 'huehnerstall' },
  feld3: { name: 'Drittes Feld', text: 'Noch einmal 40 Beete, südlich vom ersten.', cost: 2400, needs: { holz: 15, stein: 15 }, after: 'feld2' },
  stall2: { name: 'Weidestall-Anbau', text: 'Platz für vier Tiere mehr.', cost: 4500, needs: { holz: 40, stein: 25 }, after: 'stall' },
  glasgarten: { name: 'Glasgarten', text: '24 Beete unter Glas. Hier wächst alles, das ganze Jahr.', cost: 9000, needs: { holz: 30, stein: 30, kristall: 3 }, after: 'feld2' },
} as const satisfies Record<string, Build>;
export type BuildId = keyof typeof BUILDS;
export const build = (id: BuildId): Build => BUILDS[id];

/* ------------------------------------------------ machines */
export const MACHINES = {
  einmachkueche: { name: 'Einmachküche', hours: 5, slots: 4, takes: Object.fromEntries([...(Object.entries(CROPS) as [CropId, Crop][]).filter(([, c]) => c.jam).map(([id]) => id), ...FRUIT_IDS].map((id) => [id, `glas-${id}`])) as Record<string, string> },
  kaeserei: { name: 'Hofküche', hours: 4, slots: 4, takes: { milch: 'kaese', ei: 'mayo', entenei: 'mayo', trueffel: 'trueffeloel' } as Record<string, string> },
  webstuhl: { name: 'Webstuhl', hours: 6, slots: 3, takes: { wolle: 'stoffballen' } as Record<string, string> },
} as const;
export type MachineId = keyof typeof MACHINES;

/* ------------------------------------------------ tools */
export interface Tool { name: string; levels: { name: string; text: string; cost: number; needs: Record<string, number> }[] }
export const TOOLS = {
  kanne: { name: 'Gießkanne', levels: [
    { name: 'Blechkanne', text: 'Gießt ein Beet.', cost: 0, needs: {} },
    { name: 'Kupferkanne', text: 'Gießt drei Beete nebeneinander.', cost: 450, needs: { stein: 12 } },
    { name: 'Wolkenkanne', text: 'Gießt neun Beete auf einmal.', cost: 3000, needs: { stein: 25, kristall: 2 } }] },
  hacke: { name: 'Hacke', levels: [
    { name: 'Alte Hacke', text: 'Lockert ein Beet.', cost: 0, needs: {} },
    { name: 'Kupferhacke', text: 'Lockert, sät und erntet drei Beete nebeneinander.', cost: 550, needs: { holz: 15, stein: 10 } },
    { name: 'Maulwurfshacke', text: 'Lockert, sät und erntet neun Beete auf einmal.', cost: 3800, needs: { stein: 25, kristall: 3 } }] },
  axt: { name: 'Axt und Pickel', levels: [
    { name: 'Rostige Axt', text: 'Drei Schläge für einen Baum.', cost: 0, needs: {} },
    { name: 'Kupferaxt', text: 'Zwei Schläge, mehr Holz und Stein.', cost: 500, needs: { holz: 20, stein: 10 } },
    { name: 'Funkenaxt', text: 'Ein Schlag genügt.', cost: 2800, needs: { holz: 30, kristall: 2 } }] },
  angel: { name: 'Angel', levels: [
    { name: 'Weidenrute', text: 'Fängt, was gerade vorbeischwimmt.', cost: 0, needs: {} },
    { name: 'Haselrute', text: 'Größerer Kescher, schnellere Bisse.', cost: 480, needs: { holz: 15 } },
    { name: 'Mondrute', text: 'Noch größerer Kescher. Lockt seltene Fische.', cost: 3000, needs: { holz: 20, kristall: 3 } }] },
} as const satisfies Record<string, Tool>;
export type ToolId = keyof typeof TOOLS;

/* ------------------------------------------------ skills */
export const SKILLS = {
  garten: { name: 'Grüner Daumen', perk: 'mehr doppelte Ernten' },
  tiere: { name: 'Tierfreund', perk: 'Tiere fassen schneller Vertrauen' },
  natur: { name: 'Waldläufer', perk: 'öfter doppelte Funde' },
  angeln: { name: 'Wassernase', perk: 'größerer Kescher' },
} as const;
export type SkillId = keyof typeof SKILLS;
/** Total practice needed for level 1, 2, 3 … */
export const SKILL_STEPS = [40, 110, 220, 380, 600, 880, 1250, 1700, 2300, 3000];

/* ------------------------------------------------ wishes of the great tree */
export interface Wish { name: string; ask: string; done: string; needs: Record<string, number>; gift: Record<string, number>; money: number }
export const WISHES = {
  bruecke: { name: 'Die Brücke ans Meer', ask: 'Früher roch der Wind hier nach Salz. Seit dem Sturm fehlt die Brücke im Süden.', needs: { holz: 25, stein: 10 }, done: 'Die Brücke steht. Am Strand gibt es Muscheln und neue Fische.', gift: { bank: 1 }, money: 150 },
  garten: { name: 'Der Dorfgarten', ask: 'Rund um meine Wurzeln war einmal alles bunt.', needs: { radieschen: 5, kartoffel: 5, tulpe: 5, erdbeere: 3 }, done: 'Der Platz blüht, und zwei Wichtel ziehen auf deinen Hof.', gift: { regner: 2 }, money: 200 },
  muehle: { name: 'Die alte Windmühle', ask: 'Ich vermisse das Knarren der Flügel. Man braucht Holz, Stoff und etwas zum Mahlen.', needs: { holz: 40, mais: 6, stoffballen: 2 }, done: 'Die Mühle dreht sich. Hol dir dort jeden Tag frisches Mehl.', gift: { mehl: 10 }, money: 400 },
  steinbruch: { name: 'Der verschüttete Steinbruch', ask: 'Unter dem Geröll im Nordosten funkelt etwas. Die Gräber brauchen Kraft und gutes Essen.', needs: { stein: 30, '#gericht': 4 }, done: 'Der Steinbruch ist frei. Dort wachsen Kristalle.', gift: { kristall: 3 }, money: 300 },
  brunnen: { name: 'Der Wunschbrunnen', ask: 'Ein Brunnen ohne Wasser hört keine Wünsche.', needs: { stein: 40, kristall: 3, '#fisch': 6 }, done: 'Der Brunnen plätschert. Wirf jeden Tag einen Taler hinein und sieh, was passiert.', gift: { kleeblatt: 2 }, money: 400 },
  laternen: { name: 'Die Laternenwege', ask: 'Nachts sehe ich euch kaum. Honigwachs und Kürbisse geben das wärmste Licht.', needs: { honig: 4, kuerbis: 4, kristall: 2 }, done: 'Überall leuchten Laternen. Mit Licht vor den Füßen läufst du schneller.', gift: { gartenlampe: 4 }, money: 500 },
  sterne: { name: 'Die Sternwarte', ask: 'Eulalia hat mir von den Sternen erzählt. Ich möchte sie einmal aus der Nähe hören.', needs: { sternruebe: 3, frostbeere: 5, eisblume: 2, trueffeloel: 1 }, done: 'Eulalias Fernrohr ist fertig. Abends verrät sie dir das Wetter der ganzen Woche.', gift: { 'saat-sternruebe': 6 }, money: 800 },
} as const satisfies Record<string, Wish>;
export type WishId = keyof typeof WISHES;
export const WISH_IDS = Object.keys(WISHES) as WishId[];
export const wish = (id: WishId): Wish => WISHES[id];

/* ------------------------------------------------ feasts */
export const FEASTS: Record<Season, { name: string; prize: DecorId; text: string }> = {
  fruehling: { name: 'Blütenfest', prize: 'bluetenbogen', text: 'Drei Schätze vom Hof kommen auf die lange Tafel. Bunt gemischt schmeckt es am besten.' },
  sommer: { name: 'Seefest', prize: 'sonnensegel', text: 'Bring drei Köstlichkeiten für das Picknick. Je bunter gemischt, desto besser.' },
  herbst: { name: 'Erntefest', prize: 'vogelscheuche', text: 'Zeig deine drei schönsten Stücke. Die Jury mag Abwechslung.' },
  winter: { name: 'Lichterfest', prize: 'schneemann', text: 'Drei Gaben für die lange Nacht. Verschiedenes wärmt am meisten.' },
};
