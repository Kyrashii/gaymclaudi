/** The big cards: small powers Mathilde may take to the table. Passive ones simply work, the others are played once or twice. */
export interface Grosse { id: string; name: string; text: string; /** How often it can be played; 0 works on its own. */ mal: number; /** Needs a card on the table to point at. */ ziel?: boolean }
export const GROSSE: Grosse[] = [
  { id: 'kruemel', name: 'Der Krümel', text: 'Du beginnst mit einem Glückskeks.', mal: 0 },
  { id: 'topf', name: 'Der Suppen\u00adtopf', text: 'Drei Karten mehr im Stapel.', mal: 0 },
  { id: 'schnecke', name: 'Die Schnecke', text: 'Die nächste Karte aus der Kugel kriecht ganz nach unten in den Stapel. Zweimal.', mal: 2 },
  { id: 'brille', name: 'Die Brille', text: 'Die Kristallkugel zeigt drei Karten statt einer.', mal: 0 },
  { id: 'wolke', name: 'Die Wolke', text: 'Eine freie Karte schwebt einfach davon. Einmal.', mal: 1, ziel: true },
  { id: 'mond', name: 'Der Vollmond', text: 'Alle verdeckten Karten liegen offen.', mal: 0 },
  { id: 'huepfer', name: 'Der Gras\u00adhüpfer', text: 'Die nächste Karte darf auch zwei Schritte weit weg sein. Zweimal.', mal: 2 },
  { id: 'faden', name: 'Der rote Faden', text: 'Die Kette reißt beim nächsten Ziehen nicht. Zweimal.', mal: 2 },
  { id: 'wurm', name: 'Der Regen\u00adwurm', text: 'Tauscht die Karte in deiner Pfote mit einer freien Karte. Einmal.', mal: 1, ziel: true },
  { id: 'zwillinge', name: 'Die Zwillinge', text: 'Bis du das nächste Mal ziehst, passt auch Gleich auf Gleich. Einmal.', mal: 1 },
  { id: 'regenbogen', name: 'Der Regen\u00adbogen', text: 'Für einen Glückskeks reichen drei Zeichen in einer Kette.', mal: 0 },
  { id: 'maulwurf', name: 'Die Maul\u00adwürfin', text: 'Jeder verdiente Glückskeks kommt doppelt.', mal: 0 },
];
export const GROSS = Object.fromEntries(GROSSE.map((g) => [g.id, g])) as Record<string, Grosse>;
