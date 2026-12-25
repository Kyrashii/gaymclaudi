/** Order of the pictures in art/icons.png. */
export const ICONS = [
  'schleife', 'samtschleife', 'seidenschleife', 'goldschleife', 'keks', 'kuchen', 'torte', 'tee', 'honig', 'beere', 'kranz', 'zucker',
  'klee', 'muschel', 'feder', 'kiesel', 'chili', 'gloeckchen', 'lupe',
  'schere', 'lampe', 'hammer', 'ton',
  'bluete', 'glut', 'welle', 'wind', 'stein', 'nacht', 'glanz', 'klang',
  'schlaf', 'brand', 'klebrig', 'wirr',
  'knopf', 'puste', 'buch', 'karte', 'team', 'beutel', 'haken', 'stern', 'schloss', 'herz', 'fuss', 'kraft', 'schutz', 'tempo', 'menue', 'sprechen',
  'knaeuel', 'goldknopf', 'brief', 'teddy', 'ruebe', 'kohle', 'hut', 'schluessel', 'wunsch', 'haus', 'gast',
] as const;
export type Icon = (typeof ICONS)[number];
