export type PerkId = 'schwamm' | 'heiss' | 'frost' | 'kette' | 'seiten' | 'flicken' | 'sauger' | 'mut' | 'glanz' | 'rest' | 'riese' | 'anker';
/** Finds of an endless flight. One of three can be taken every third section; `most` is how often the same one helps. */
export const PERKS: Record<PerkId, { name: string; text: string; most: number }> = {
  schwamm: { name: 'Begleitschwamm', text: 'Ein Schwamm kreist um dich und schluckt Dreck', most: 3 },
  heiss: { name: 'Heißes Wasser', text: 'Dein Strahl putzt 20 % stärker', most: 4 },
  frost: { name: 'Eisschaum', text: 'Nach dem Schaum kriecht aller Dreck für 3 Sekunden', most: 2 },
  kette: { name: 'Spritzer', text: 'Geputzte Gegner spritzen Seife in alle Richtungen', most: 3 },
  seiten: { name: 'Suchblasen', text: 'Zwei Blasen fliegen mit und suchen sich ihr Ziel', most: 2 },
  flicken: { name: 'Wannenflicken', text: 'Ein Herz mehr, sofort gefüllt', most: 3 },
  sauger: { name: 'Handsauger', text: 'Sterne kommen von weiter her und geben mehr Glanz', most: 2 },
  mut: { name: 'Mutprobe', text: 'Knapp vorbei zählt schon von weiter weg und füllt mehr Schaum', most: 2 },
  glanz: { name: 'Dauerglanz', text: 'Dein Glanz fällt nie mehr ganz ab', most: 3 },
  rest: { name: 'Schaumrest', text: 'Von jedem Schaum bleibt ein Viertel übrig', most: 2 },
  riese: { name: 'Riesenblase', text: 'Ab und zu eine Blase, die Dreck zu Sternen macht', most: 2 },
  anker: { name: 'Verschnaufpause', text: 'Jeder Boss, der blank ist, gibt zwei Herzen', most: 1 },
};
export const PERK_IDS = Object.keys(PERKS) as PerkId[];
/** Sections between two finds. */
export const PERK_EVERY = 3;
