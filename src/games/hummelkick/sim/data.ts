export const W = 264, H = 520, CX = W / 2, GOAL = 40, BAR = 27;

export type Stat = 'tempo' | 'schuss' | 'gefuehl' | 'abwehr';
export const STATS: Record<Stat, { name: string; text: string }> = {
  tempo: { name: 'Tempo', text: 'So schnell flitzt es' }, schuss: { name: 'Schuss', text: 'So hart fliegt Hilde' },
  gefuehl: { name: 'Gefühl', text: 'Hält Hilde am Fuß, zielt genauer' }, abwehr: { name: 'Abwehr', text: 'Klaut Bälle und hält im Tor' },
};
export const STAT_IDS = Object.keys(STATS) as Stat[];
export type Stats = Record<Stat, number>;

export type Super = 'komet' | 'kringel' | 'hopser' | 'tunnel' | 'drilling' | 'zickzack' | 'blase' | 'frost';
export const SUPERS: Record<Super, { name: string; text: string }> = {
  komet: { name: 'Hummelkomet', text: 'Schnurgerade und so schnell, dass alles umfällt.' },
  kringel: { name: 'Kringelkracher', text: 'Hilde dreht Schleifen, keiner kommt dran.' },
  hopser: { name: 'Hüpfhammer', text: 'Hopst in hohen Bögen über alle hinweg.' },
  tunnel: { name: 'Tunnelschuss', text: 'Taucht unter und kommt vor dem Tor wieder raus.' },
  drilling: { name: 'Drillingsschuss', text: 'Drei Hilden, aber nur eine ist echt.' },
  zickzack: { name: 'Zickzackblitz', text: 'Links, rechts, links, drin.' },
  blase: { name: 'Blubberblase', text: 'Schwebt gemütlich übers Feld und platzt am Tor.' },
  frost: { name: 'Frostschuss', text: 'Wer zu nah steht, friert kurz fest.' },
};

export type Talent = 'backen' | 'stachel' | 'haken' | 'punkte' | 'wasser' | 'graben' | 'sprung' | 'schleim' | 'schere' | 'feder' | 'augen' | 'vorrat' | 'eis' | 'anlauf' | 'wucht' | 'star';
export interface Figur { name: string; tier: string; line: string; stats: Stats; super: Super; talent: Talent; gabe: [name: string, text: string] }
const f = (name: string, tier: string, line: string, [tempo, schuss, gefuehl, abwehr]: number[], sup: Super, talent: Talent, ...gabe: [string, string]): Figur => ({ name, tier, line, stats: { tempo, schuss, gefuehl, abwehr }, super: sup, talent, gabe });
export const FIGUREN = {
  moppel: f('Moppel', 'Hamster', 'Passt genau ins Tor. Also wirklich genau.', [3, 3, 3, 5], 'drilling', 'backen', 'Dicke Backen', 'Hält im Tor auch harte Schüsse fest.'),
  pieks: f('Pieks', 'Igel', 'Hat noch nie eine Kopfballflanke behalten.', [3, 5, 3, 3], 'komet', 'stachel', 'Stachelig', 'Wer ihn umgrätscht, fällt selbst hin.'),
  flitzi: f('Flitzi', 'Maus', 'Ist schon da. Und schon wieder weg.', [6, 2, 4, 2], 'zickzack', 'haken', 'Haken schlagen', 'Mit Hilde am Fuß genauso schnell wie ohne.'),
  lotti: f('Lotti', 'Marienkäfer', 'Sieben Punkte, und am liebsten drei pro Spiel.', [4, 3, 5, 3], 'kringel', 'punkte', 'Glückspunkte', 'Jeder zweite Pass gibt eine Blüte extra.'),
  erwin: f('Erwin', 'Ente', 'Watschelt beim Laufen, segelt beim Schießen.', [4, 4, 3, 4], 'blase', 'wasser', 'Wasserfest', 'Pfützen und Wellen bremsen ihn nicht.'),
  buddel: f('Buddel', 'Maulwurf', 'Sieht das Tor nicht, riecht es aber.', [3, 4, 3, 5], 'tunnel', 'graben', 'Langer Rutscher', 'Seine Grätsche reicht viel weiter.'),
  hopsi: f('Hopsi', 'Frosch', 'Springt vor Freude. Und vor Ärger. Und so.', [4, 4, 4, 3], 'hopser', 'sprung', 'Sprungkraft', 'Pflückt hohe Bälle aus der Luft.'),
  gisela: f('Gisela', 'Schnecke', 'Kommt nie zu spät, nur selten früh.', [2, 3, 5, 6], 'blase', 'schleim', 'Schleimspur', 'Gegner neben ihr werden langsam.'),
  zwick: f('Zwick', 'Krabbe', 'Läuft seitwärts, denkt geradeaus.', [3, 4, 3, 6], 'kringel', 'schere', 'Klammergriff', 'Hilde ist ihm kaum abzunehmen.'),
  pilzi: f('Pilzi', 'Pilz', 'Steht gern im Wald und noch lieber frei.', [3, 4, 4, 4], 'hopser', 'feder', 'Gummihut', 'Fällt nie um, sondern federt zurück.'),
  huberta: f('Huberta', 'Eule', 'Hat alles gesehen. Auch deinen Trick.', [3, 3, 5, 6], 'komet', 'augen', 'Eulenaugen', 'Lässt sich im Tor von Kurven nicht täuschen.'),
  nussi: f('Nussi', 'Eichhörnchen', 'Vergräbt Tore, findet sie aber wieder.', [5, 5, 4, 3], 'zickzack', 'vorrat', 'Vorrat', 'Dein Team startet mit einer Blüte.'),
  frack: f('Frack', 'Pinguin', 'Immer im Anzug, selten im Stand.', [5, 5, 4, 4], 'frost', 'eis', 'Eisläufer', 'Rutscht auf Eis nie weg.'),
  puder: f('Puder', 'Schneehase', 'Nur im Schnee zu übersehen.', [7, 4, 5, 2], 'frost', 'anlauf', 'Raketenstart', 'Sprintet los, sobald er Hilde bekommt.'),
  wolke: f('Wolke', 'Schaf', 'Weich außen, Wumms innen.', [3, 6, 4, 5], 'drilling', 'wucht', 'Wollwumms', 'Schüsse aus der Ferne kommen viel härter.'),
  rosso: f('Rosso', 'Fuchs', 'Unterschreibt Autogramme mitten im Dribbling.', [5, 6, 6, 4], 'komet', 'star', 'Starallüren', 'Dein Team braucht eine Blüte weniger.'),
};
export type FigurId = keyof typeof FIGUREN;
export const FIGUR_IDS = Object.keys(FIGUREN) as FigurId[];
export const figur = (id: FigurId): Figur => FIGUREN[id];

export type PlatzId = 'wiese' | 'beet' | 'teich' | 'strand' | 'pilz' | 'laub' | 'winter' | 'mond';
export interface Platz { name: string; hinweis: string; verein: string; farben: [string, string]; team: [FigurId, FigurId, FigurId, FigurId]; kapitaen: FigurId }
export const PLAETZE: Record<PlatzId, Platz> = {
  wiese: { name: 'Gänseblümchenwiese', hinweis: 'Ein Platz wie aus dem Bilderbuch.', verein: 'FC Gießkanne', farben: ['#4f8fe0', '#fff4e0'], team: ['gisela', 'erwin', 'wolke', 'hopsi'], kapitaen: 'erwin' },
  beet: { name: 'Gemüsebeet', hinweis: 'Rollt Hilde langsam in ein Loch, kommt sie woanders raus.', verein: 'Radieschen 04', farben: ['#e8487a', '#c8f0a0'], team: ['gisela', 'buddel', 'nussi', 'pilzi'], kapitaen: 'buddel' },
  teich: { name: 'Froschteich', hinweis: 'In Pfützen bleibt Hilde fast stecken. Heb sie drüber!', verein: 'Tümpel United', farben: ['#2f9d74', '#ffe066'], team: ['erwin', 'hopsi', 'gisela', 'puder'], kapitaen: 'hopsi' },
  strand: { name: 'Muschelstrand', hinweis: 'Wenn die Welle kommt, treibt alles zur Seite.', verein: 'Sandburg Kickers', farben: ['#ff8a3c', '#fff4e0'], team: ['zwick', 'erwin', 'hopsi', 'frack'], kapitaen: 'zwick' },
  pilz: { name: 'Leuchtpilzwald', hinweis: 'Rosa Pilze schleudern Hilde zurück. Spiel über Bande!', verein: 'Fortuna Fliegenpilz', farben: ['#8f5fd6', '#ffd35c'], team: ['huberta', 'pilzi', 'buddel', 'gisela'], kapitaen: 'pilzi' },
  laub: { name: 'Laubhügel', hinweis: 'Der Wind trägt Hilde mit. Achte auf die Blätter.', verein: 'Atlético Apfelbaum', farben: ['#c9443a', '#ffd35c'], team: ['huberta', 'nussi', 'pilzi', 'wolke'], kapitaen: 'nussi' },
  winter: { name: 'Wintergarten', hinweis: 'Auf blankem Eis bremst niemand.', verein: 'Eintracht Eiszapfen', farben: ['#5fd0ea', '#3d4d7f'], team: ['zwick', 'frack', 'puder', 'wolke'], kapitaen: 'frack' },
  mond: { name: 'Mondwiese', hinweis: 'Hier oben fliegt alles höher und weiter.', verein: 'Real Mondschein', farben: ['#fff6e0', '#d9a83a'], team: ['huberta', 'rosso', 'puder', 'wolke'], kapitaen: 'rosso' },
};
export const PLATZ_IDS = Object.keys(PLAETZE) as PlatzId[];

/* what lies on the pitch */
export interface Kreis { x: number; y: number; r: number }
export interface Oval { x: number; y: number; rx: number; ry: number }
export interface Gelaende { loecher: Kreis[]; pfuetzen: Oval[]; eis: Oval[]; pilze: Kreis[]; laub: Oval[]; welle: boolean; wind: number; schwer: number }
const twice = <T extends { x: number; y: number }>(list: T[]): T[] => [...list, ...list.map((o) => ({ ...o, x: W - o.x, y: H - o.y }))];
const flach: Gelaende = { loecher: [], pfuetzen: [], eis: [], pilze: [], laub: [], welle: false, wind: 0, schwer: 430 };
export const GELAENDE: Record<PlatzId, Gelaende> = {
  wiese: flach,
  beet: { ...flach, loecher: twice([{ x: 52, y: 150, r: 11 }, { x: 196, y: 205, r: 11 }]) },
  teich: { ...flach, pfuetzen: twice([{ x: 70, y: 180, rx: 38, ry: 22 }, { x: 214, y: 112, rx: 27, ry: 16 }]) },
  strand: { ...flach, welle: true },
  pilz: { ...flach, pilze: [...twice([{ x: 62, y: 158, r: 14 }, { x: 206, y: 196, r: 14 }]), { x: CX, y: H / 2, r: 14 }] },
  laub: { ...flach, wind: 60, laub: twice([{ x: 60, y: 196, rx: 23, ry: 15 }]) },
  winter: { ...flach, eis: [...twice([{ x: 76, y: 150, rx: 52, ry: 34 }]), { x: CX, y: H / 2, rx: 66, ry: 40 }] },
  mond: { ...flach, schwer: 190 },
};

/* matches */
export interface Regeln {
  zeit: number;
  /** First side to reach this many goals wins at once. */
  bis: number;
  start: [number, number];
  /** Half the width of the goal: [the one we shoot at, ours]. */
  tor: [number, number];
  /** Players in the field besides the keeper. */
  feld: [number, number];
  /** Two flowers are enough for a special shot. */
  brumm: boolean;
  /** These goals count twice. */
  doppelt: '' | 'brumm' | 'kurve';
}
export const REGELN: Regeln = { zeit: 90, bis: 0, start: [0, 0], tor: [GOAL, GOAL], feld: [3, 3], brumm: false, doppelt: '' };

export type Bonus = 'zunull' | 'drei' | 'brumm' | 'paesse' | 'kurve' | 'frueh' | 'fern' | 'klau' | 'zwei' | 'kopf';
export const BONUS: Record<Bonus, string> = {
  zunull: 'Kein Gegentor', drei: 'Mit drei Toren Vorsprung', brumm: 'Ein Tor mit Brummschuss', paesse: 'Acht Pässe kommen an', kurve: 'Ein Tor mit Kurvenschuss', frueh: 'Ein Tor in den ersten 20 Sekunden',
  fern: 'Ein Tor aus der eigenen Hälfte oder Ferne', klau: 'Fünfmal Hilde zurückgeholt', zwei: 'Zwei verschiedene Torschützen', kopf: 'Vier Tore in einem Spiel',
};
export interface Spiel { id: string; platz: PlatzId; nr: number; name: string; art: string; text: string; regeln: Regeln; bonus: [Bonus, Bonus]; staerke: number; pokal: boolean }
const r = (o: Partial<Regeln> = {}): Regeln => ({ ...REGELN, ...o });
type Kurz = [name: string, art: string, text: string, regeln: Regeln, bonus: [Bonus, Bonus]];
const PLAN: Record<PlatzId, [Kurz, Kurz, Kurz, Kurz]> = {
  wiese: [
    ['Anpfiff', 'Freundschaftsspiel', 'Eine Minute zum Warmwerden.', r({ zeit: 60 }), ['zwei', 'zunull']],
    ['Wer trifft zuerst?', 'Erstes Tor gewinnt', 'Ein Tor, und Schluss.', r({ bis: 1 }), ['frueh', 'kurve']],
    ['Scheunentor', 'Riesentor', 'Ihr Tor ist heute besonders breit.', r({ tor: [62, GOAL] }), ['kopf', 'paesse']],
    ['Das Gießkannenfinale', 'Pokalspiel', 'Erwin will es wissen.', r(), ['brumm', 'drei']],
  ],
  beet: [
    ['Loch an Loch', 'Ligaspiel', 'Die Löcher gehören dazu. Sagt Buddel.', r(), ['zwei', 'paesse']],
    ['Aufholjagd im Beet', 'Aufholjagd', 'Ihr liegt schon ein Tor hinten.', r({ start: [0, 1] }), ['brumm', 'klau']],
    ['Brummstunde', 'Zwei Blüten reichen', 'Hilde ist heute besonders brummig.', r({ brumm: true }), ['kopf', 'drei']],
    ['Rübenfinale', 'Pokalspiel', 'Buddel gräbt, du triffst.', r(), ['kurve', 'zunull']],
  ],
  teich: [
    ['Platsch', 'Ligaspiel', 'Hohe Bälle bleiben trocken.', r(), ['fern', 'zwei']],
    ['Kurvenkunde', 'Kurventore doppelt', 'Tore mit Kurvenschuss zählen zwei.', r({ doppelt: 'kurve' }), ['kurve', 'kopf']],
    ['Kleine Runde', 'Zwei gegen zwei', 'Weniger Beine, mehr Platz.', r({ feld: [2, 2] }), ['paesse', 'klau']],
    ['Tümpelfinale', 'Pokalspiel', 'Ganz Tümpel United hüpft.', r(), ['brumm', 'drei']],
  ],
  strand: [
    ['Ebbe und Flut', 'Ligaspiel', 'Die Welle fragt nicht, wer gerade führt.', r(), ['zwei', 'frueh']],
    ['Sandkastenduell', 'Erste zwei Tore', 'Wer zuerst zwei hat, gewinnt.', r({ bis: 2 }), ['zunull', 'kurve']],
    ['Einer im Eis', 'Unterzahl', 'Einer von euch steht beim Eiswagen an.', r({ feld: [2, 3] }), ['klau', 'brumm']],
    ['Burgfinale', 'Pokalspiel', 'Zwick macht hinten dicht.', r(), ['paesse', 'drei']],
  ],
  pilz: [
    ['Flipperwald', 'Ligaspiel', 'Mit den Pilzen um die Ecke denken.', r(), ['kurve', 'zwei']],
    ['Nachtbrummen', 'Brummtore doppelt', 'Ein Brummschuss zählt zwei.', r({ doppelt: 'brumm' }), ['brumm', 'kopf']],
    ['Kurz und gut', 'Eine Dreiviertelminute', '45 Sekunden. Los, los, los!', r({ zeit: 45 }), ['frueh', 'zunull']],
    ['Pilzfinale', 'Pokalspiel', 'Pilzi steht wie eine Eins. Mit Hut.', r(), ['klau', 'drei']],
  ],
  laub: [
    ['Gegenwind', 'Ligaspiel', 'Mal hilft er, mal nicht.', r(), ['fern', 'paesse']],
    ['Zwei Tore Rückstand', 'Aufholjagd', 'Die anderen haben ohne euch angefangen.', r({ start: [0, 2], zeit: 100 }), ['brumm', 'zwei']],
    ['Mauseloch', 'Winziges Tor', 'Ihr Tor ist heute eng wie ein Mauseloch.', r({ tor: [28, GOAL] }), ['kurve', 'zunull']],
    ['Apfelfinale', 'Pokalspiel', 'Nussi hat für den Pokal schon ein Versteck.', r(), ['kopf', 'klau']],
  ],
  winter: [
    ['Glatteis', 'Ligaspiel', 'Bremsen ist hier eher ein Wunsch.', r(), ['zwei', 'klau']],
    ['Schneegestöber', 'Zwei Blüten reichen', 'Gilt für euch. Und für die anderen.', r({ brumm: true }), ['drei', 'kopf']],
    ['Kalte Füße', 'Unterzahl', 'Einer von euch taut noch auf.', r({ feld: [2, 3] }), ['paesse', 'brumm']],
    ['Eisfinale', 'Pokalspiel', 'Frack hat sich extra schick gemacht.', r(), ['kurve', 'zunull']],
  ],
  mond: [
    ['Schwerelos', 'Ligaspiel', 'Alles fliegt ein bisschen länger.', r(), ['fern', 'brumm']],
    ['Sternstunde', 'Erste drei Tore', 'Wer zuerst drei hat, gewinnt.', r({ bis: 3, zeit: 120 }), ['zunull', 'zwei']],
    ['Mission unmöglich', 'Aufholjagd in Unterzahl', 'Ein Tor zurück und einer zu wenig.', r({ start: [0, 1], feld: [2, 3], zeit: 100 }), ['klau', 'paesse']],
    ['Das große Finale', 'Pokalspiel', 'Rosso gegen dich. Und Hilde schaut zum Mond.', r({ zeit: 120 }), ['kurve', 'drei']],
  ],
};
export const SPIELE: Spiel[] = PLATZ_IDS.flatMap((platz, i) => PLAN[platz].map(([name, art, text, regeln, bonus], n) => ({ id: `${platz}-${n + 1}`, platz, nr: n + 1, name, art, text, regeln, bonus, staerke: Math.min(1, 0.04 + i * 0.115 + n * 0.035), pokal: n === 3 })));
export const spiel = (id: string) => SPIELE.find((s) => s.id === id)!;

/** Who joins when: captains after their final, the others for stars. */
export const STERNE_FUER: [FigurId, number][] = [['gisela', 9], ['huberta', 26], ['wolke', 44], ['puder', 62]];
