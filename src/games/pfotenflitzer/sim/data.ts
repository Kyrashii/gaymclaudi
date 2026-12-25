import type { ThemeId } from './track';

export type RacerId = 'kruemel' | 'pips' | 'bruno' | 'mochi' | 'lotte' | 'frack' | 'wanda' | 'woelkchen' | 'quak' | 'hops' | 'stups' | 'fauch';
export type BodyId = 'seifenkiste' | 'teetasse' | 'eichel' | 'pantoffel' | 'wanne' | 'hoernchen' | 'sardine' | 'komet';
/** One to five each: top speed, acceleration, handling, weight. */
export interface Stats { tempo: number; start: number; lenk: number; wucht: number }
export interface Racer { name: string; animal: string; line: string; stats: Stats; cost: number; color: string }
export const RACERS: Record<RacerId, Racer> = {
  kruemel: { name: 'Krümel', animal: 'Katze', line: 'Schläft sonst immer. Außer jetzt.', stats: { tempo: 3, start: 3, lenk: 3, wucht: 3 }, cost: 0, color: '#3fb8a8' },
  pips: { name: 'Pips', animal: 'Küken', line: 'Drei Tage alt und schon Führerschein.', stats: { tempo: 2, start: 5, lenk: 4, wucht: 1 }, cost: 0, color: '#58b4e8' },
  bruno: { name: 'Bruno', animal: 'Bär', line: 'Bremst nur für Honig.', stats: { tempo: 5, start: 1, lenk: 2, wucht: 5 }, cost: 0, color: '#e0564a' },
  mochi: { name: 'Mochi', animal: 'Shiba', line: 'Hält den Kopf aus dem Fenster. Hat kein Fenster.', stats: { tempo: 4, start: 3, lenk: 2, wucht: 3 }, cost: 0, color: '#4a78d8' },
  lotte: { name: 'Lotte', animal: 'Axolotl', line: 'Lächelt auch im Kiesbett.', stats: { tempo: 2, start: 4, lenk: 5, wucht: 2 }, cost: 150, color: '#9a7be0' },
  frack: { name: 'Frack', animal: 'Pinguin', line: 'Zu fein zum Hupen.', stats: { tempo: 4, start: 2, lenk: 4, wucht: 2 }, cost: 250, color: '#f0b83a' },
  wanda: { name: 'Wanda', animal: 'Waschbär', line: 'Die Räder? Gefunden. Ehrlich.', stats: { tempo: 3, start: 5, lenk: 2, wucht: 3 }, cost: 350, color: '#7cc04e' },
  woelkchen: { name: 'Wölkchen', animal: 'Schaf', line: 'Zählt beim Fahren Zäune.', stats: { tempo: 4, start: 2, lenk: 3, wucht: 4 }, cost: 450, color: '#f08fb5' },
  quak: { name: 'Quak', animal: 'Frosch', line: 'Hupt nicht. Quakt.', stats: { tempo: 3, start: 4, lenk: 4, wucht: 2 }, cost: 550, color: '#f2803f' },
  hops: { name: 'Hops', animal: 'Hase', line: 'Hat es eilig, weiß aber nicht wohin.', stats: { tempo: 4, start: 5, lenk: 2, wucht: 1 }, cost: 650, color: '#5a9ee0' },
  stups: { name: 'Stups', animal: 'Igel', line: 'Drängelt niemand zweimal.', stats: { tempo: 3, start: 2, lenk: 4, wucht: 4 }, cost: 750, color: '#c0564f' },
  fauch: { name: 'Fauch', animal: 'Drache', line: 'Eigener Antrieb: Schluckauf.', stats: { tempo: 5, start: 3, lenk: 3, wucht: 3 }, cost: 1200, color: '#8a5ad0' },
};
/** How they race: `shove` leans on whoever is alongside, `cut` loves side roads, `mess` leaves jam everywhere. 0..1 */
export const MANNERS: Record<RacerId, { shove: number; cut: number; mess: number }> = {
  kruemel: { shove: 0.1, cut: 0.4, mess: 0.2 }, pips: { shove: 0, cut: 0.6, mess: 0.2 }, bruno: { shove: 0.8, cut: 0.1, mess: 0.1 }, mochi: { shove: 0.3, cut: 0.7, mess: 0.2 },
  lotte: { shove: 0, cut: 0.4, mess: 0.4 }, frack: { shove: 0.1, cut: 0, mess: 0.1 }, wanda: { shove: 0.4, cut: 1, mess: 0.8 }, woelkchen: { shove: 0.2, cut: 0.3, mess: 0.9 },
  quak: { shove: 0.2, cut: 0.6, mess: 0.6 }, hops: { shove: 0, cut: 0.9, mess: 0 }, stups: { shove: 0.9, cut: 0.2, mess: 0.3 }, fauch: { shove: 0.6, cut: 0.5, mess: 0.2 },
};
export const RACER_IDS = Object.keys(RACERS) as RacerId[];

export interface Body { name: string; line: string; stats: Stats; cost: number }
export const BODIES: Record<BodyId, Body> = {
  seifenkiste: { name: 'Seifenkiste', line: 'Selbst genagelt, hält meistens.', stats: { tempo: 3, start: 3, lenk: 3, wucht: 3 }, cost: 0 },
  teetasse: { name: 'Teetasse', line: 'Schwappt in jeder Kurve.', stats: { tempo: 2, start: 4, lenk: 5, wucht: 1 }, cost: 0 },
  wanne: { name: 'Badewanne', line: 'Schwer, schnell, schaumig.', stats: { tempo: 5, start: 1, lenk: 1, wucht: 5 }, cost: 120 },
  eichel: { name: 'Eichelflitzer', line: 'Klein, leicht, sofort weg.', stats: { tempo: 1, start: 5, lenk: 4, wucht: 2 }, cost: 200 },
  pantoffel: { name: 'Pantoffel', line: 'Der linke. Den rechten sucht noch jemand.', stats: { tempo: 3, start: 4, lenk: 2, wucht: 3 }, cost: 280 },
  hoernchen: { name: 'Hörnchen', line: 'Ofenfrisch und erstaunlich windschnittig.', stats: { tempo: 4, start: 2, lenk: 4, wucht: 2 }, cost: 360 },
  sardine: { name: 'Sardinendose', line: 'Ölig, also schnell.', stats: { tempo: 4, start: 3, lenk: 3, wucht: 2 }, cost: 460 },
  komet: { name: 'Komet', line: 'Fiel vom Himmel, bekam Räder.', stats: { tempo: 5, start: 2, lenk: 3, wucht: 3 }, cost: 600 },
};
export const BODY_IDS = Object.keys(BODIES) as BodyId[];
export const mixStats = (r: RacerId, b: BodyId): Stats => {
  const p = RACERS[r].stats, q = BODIES[b].stats;
  return { tempo: (p.tempo + q.tempo) / 2, start: (p.start + q.start) / 2, lenk: (p.lenk + q.lenk) / 2, wucht: (p.wucht + q.wucht) / 2 };
};

export type HatId = 'party' | 'bommel' | 'blumen' | 'koch' | 'propeller' | 'pirat' | 'zauberer' | 'eis' | 'flieger' | 'heiligen' | 'krone' | 'drachen' | 'schleife' | 'astro' | 'pokal';
/** Just for looks. Either bought or earned with a task. */
export const HATS: Record<HatId, { name: string; line: string; cost?: number; task?: string; /** Stars from the exams. */ stars?: number }> = {
  party: { name: 'Partyhut', line: 'Irgendwer hat immer Geburtstag.', cost: 40 },
  bommel: { name: 'Bommelmütze', line: 'Der Bommel lenkt mit.', cost: 60 },
  blumen: { name: 'Blumenkranz', line: 'Riecht bis zum Ziel nach Wiese.', cost: 90 },
  koch: { name: 'Kochmütze', line: 'Heute gibt es Asphalt mit Soße.', cost: 130 },
  propeller: { name: 'Propellermütze', line: 'Hebt nicht ab. Wurde getestet.', cost: 180 },
  pirat: { name: 'Piratenhut', line: 'Alle Taler an Bord!', cost: 240 },
  zauberer: { name: 'Zauberhut', line: 'Simsalavollgas.', cost: 320 },
  eis: { name: 'Eistüte', line: 'War mal eine Kugel zu viel.', task: 'sammler' },
  flieger: { name: 'Fliegerhaube', line: 'Für alle, die gern abheben.', task: 'trick' },
  heiligen: { name: 'Heiligenschein', line: 'Hat noch nie jemanden angerempelt.', task: 'sauber' },
  krone: { name: 'Krone', line: 'Schwer, aber das muss so.', task: 'pokale' },
  drachen: { name: 'Drachenkappe', line: 'Die Zähne sind aus Filz.', task: 'drachen' },
  schleife: { name: 'Schleife', line: 'Mit Auszeichnung bestanden.', stars: 10 },
  astro: { name: 'Raumhelm', line: 'Atmen geht. Winken auch.', stars: 30 },
  pokal: { name: 'Pokal', line: 'Passt genau, wenn man ihn umdreht.', stars: 60 },
};
export const HAT_IDS = Object.keys(HATS) as HatId[];

/** Light and weather. Drifts charge faster in the rain. */
export type Sky = 'tag' | 'nacht' | 'regen';
export const SKIES: Record<Sky, string> = { tag: 'Tag', nacht: 'Nacht', regen: 'Regen' };
/** What fits a place: no rain indoors or under water, and where it is night anyway it stays night. */
export const SKY_OF: Record<ThemeId, Sky[]> = { wiese: ['tag', 'nacht', 'regen'], wald: ['tag', 'nacht', 'regen'], strand: ['tag', 'nacht', 'regen'], hafen: ['tag', 'nacht', 'regen'], naschi: ['tag', 'nacht', 'regen'], schnee: ['tag', 'nacht'], laternen: ['tag', 'regen'], sterne: ['tag'], zimmer: ['tag', 'nacht'], riff: ['tag', 'nacht'], vulkan: ['tag', 'nacht'] };

export type ClassId = 'ruhig' | 'flott' | 'rasant' | 'spiegel';
/** `skill` runs from the slowest to the fastest rival, `wait` is how much they slow down for somebody far behind. */
export const CLASSES: Record<ClassId, { name: string; line: string; speed: number; skill: [number, number]; pay: number; wait: number; mirror?: boolean }> = {
  ruhig: { name: 'Gemütlich', line: 'Zum Reinkommen', speed: 21, skill: [0.05, 0.5], pay: 1, wait: 0.14 },
  flott: { name: 'Flott', line: 'Genau richtig', speed: 25, skill: [0.15, 0.66], pay: 1.5, wait: 0.12 },
  rasant: { name: 'Rasant', line: 'Ohren anlegen', speed: 29, skill: [0.38, 0.88], pay: 2, wait: 0.1 },
  spiegel: { name: 'Spiegel', line: 'Rasant, aber links ist rechts', speed: 29, skill: [0.55, 0.96], pay: 2.5, wait: 0.085, mirror: true },
};
export const CLASS_IDS = Object.keys(CLASSES) as ClassId[];

export type CupId = 'wiese' | 'kueste' | 'naschi' | 'sterne' | 'drachen';
export const CUPS: Record<CupId, { name: string; tracks: string[]; color: string }> = {
  wiese: { name: 'Klee-Cup', tracks: ['butterblume', 'muehlenbach', 'pilzwald'], color: '#7cc46a' },
  kueste: { name: 'Muschel-Cup', tracks: ['muschelbucht', 'krabbenhafen', 'leuchtturm'], color: '#4fb8d6' },
  naschi: { name: 'Zucker-Cup', tracks: ['zuckerguss', 'schokofluss', 'tortenturm'], color: '#f28bb0' },
  sterne: { name: 'Sternen-Cup', tracks: ['schneekugel', 'laternenberg', 'sternenbahn'], color: '#8f86e8' },
  drachen: { name: 'Drachen-Cup', tracks: ['kinderzimmer', 'korallenriff', 'drachenberg'], color: '#f0884a' },
};
export const CUP_IDS = Object.keys(CUPS) as CupId[];
export const POINTS = [15, 12, 10, 8, 6, 4, 2, 1];

export type ItemId = 'keks' | 'knaeuel' | 'biene' | 'marmelade' | 'blase' | 'troete' | 'stern' | 'wolke' | 'karotte';
/** `odds` for the first, a middle and the last place. */
export const ITEMS: Record<ItemId, { name: string; line: string; odds: [number, number, number]; most?: number }> = {
  keks: { name: 'Turbokeks', line: 'Ein Bissen, ein Satz nach vorn', odds: [10, 30, 34], most: 3 },
  knaeuel: { name: 'Wollknäuel', line: 'Rollt geradeaus und prallt ab', odds: [16, 20, 4], most: 3 },
  biene: { name: 'Brummbiene', line: 'Findet, wer vor dir fährt', odds: [0, 18, 10] },
  marmelade: { name: 'Marmelade', line: 'Klebt hinter dir auf der Straße', odds: [34, 10, 0], most: 3 },
  blase: { name: 'Seifenblase', line: 'Fängt einen Treffer ab', odds: [26, 10, 2] },
  troete: { name: 'Tröte', line: 'Pustet alles um dich herum weg', odds: [14, 8, 3] },
  stern: { name: 'Funkelstern', line: 'Unverwundbar und schneller', odds: [0, 4, 20] },
  wolke: { name: 'Miesepeter', line: 'Regnet auf alle vor dir', odds: [0, 2, 10] },
  karotte: { name: 'Raketenkarotte', line: 'Festhalten, sie lenkt selbst', odds: [0, 1, 22] },
};
export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];

export const THEME_NAMES: Record<ThemeId, string> = { wiese: 'Wiese', wald: 'Abendwald', strand: 'Strand', hafen: 'Hafen', naschi: 'Naschland', schnee: 'Winter', laternen: 'Nacht', sterne: 'Sternenhimmel', zimmer: 'Kinderzimmer', riff: 'Riff', vulkan: 'Vulkan' };
