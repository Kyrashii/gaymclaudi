import type { Battle } from './battle';
import type { Foe, Pile } from './types';

export interface Move {
  name: string;
  /** Damage per blow, `times` blows, `grow` more per round fought. */
  hit?: number; times?: number; grow?: number;
  block?: number; blockAll?: number; heal?: number;
  self?: Record<string, number>; all?: Record<string, number>;
  /** Effects on the hero. */
  you?: Record<string, number>;
  /** Junk cards: id, how many, where (discard pile if left out). */
  add?: [string, number, Pile?];
  summon?: boolean;
  /** Shown when the intent has no numbers of its own. */
  hint?: string;
  run?(b: Battle, me: Foe): void;
}
export interface FoeDef {
  name: string;
  hp: [number, number];
  /** Picture size, decides the room it needs on stage. */
  size: 1 | 2 | 3;
  moves: Record<string, Move>;
  /** Fixed opening, then either a loop or weighted odds [weight, most in a row]. */
  first?: string[]; loop?: string[]; odds?: Record<string, [number, number]>;
  st?: Record<string, number>;
  /** Gives up when only helpers are left. */
  minion?: boolean;
  born?(b: Battle, me: Foe): void;
  force?(b: Battle, me: Foe): string | undefined;
  hurt?(b: Battle, me: Foe, lost: number): void;
  /** Returns true to stay on its feet. */
  fall?(b: Battle, me: Foe): boolean;
  /** For the album. */
  line: string;
}

const wake = (b: Battle, me: Foe, to: string) => { if (b.st(me, 'schlaf')) { b.add(me, 'schlaf', -1); me.move = to; b.ev.push({ t: 'intent', who: me.key }); b.say(me, 'Hrmpf?!'); } };

export const FOES: Record<string, FoeDef> = {
  /* ------------------------------------------------ Waschkeller */
  wollmaus: {
    name: 'Wollmaus', hp: [11, 15], size: 1, line: 'Wohnt hinter der Heizung und ist trotzdem immer kalt.',
    moves: { huschen: { name: 'Huschen', hit: 6 }, aufplustern: { name: 'Aufplustern', self: { mumm: 2 }, block: 4 } }, odds: { huschen: [3, 2], aufplustern: [1, 1] },
    born: (b, me) => { me.st.igeln = b.rng.int(3, 5); },
  },
  socke: {
    name: 'Einzelsocke', hp: [26, 31], size: 2, line: 'Sucht seit 2009 ihren Partner. Nimmt es persönlich.',
    moves: { schlag: { name: 'Fersenhieb', hit: 10 }, mief: { name: 'Mief', hit: 5, you: { muede: 2 } }, wickeln: { name: 'Einwickeln', block: 7, you: { knautsch: 1 } } }, odds: { schlag: [4, 2], mief: [3, 1], wickeln: [2, 1] },
  },
  klammer: {
    name: 'Klammerkrabbe', hp: [24, 29], size: 1, line: 'Hält fest, was sie kriegen kann. Am liebsten Ohren.',
    moves: { zwicken: { name: 'Zwicken', hit: 4, times: 2 }, zuschnappen: { name: 'Zuschnappen', hit: 9 }, panzern: { name: 'Holz vor den Kopf', block: 8, self: { mumm: 1 } } }, odds: { zwicken: [3, 2], zuschnappen: [3, 2], panzern: [2, 1] },
  },
  spinne: {
    name: 'Kellerspinne', hp: [30, 36], size: 2, line: 'Strickt sehr feine Schals. Leider aus Fusseln.',
    moves: { spinnen: { name: 'Einspinnen', hit: 4, add: ['fussel', 1] }, biss: { name: 'Kneifen', hit: 9, you: { naht: 1 } }, lauern: { name: 'Lauern', self: { mumm: 2 }, block: 5 } }, first: ['spinnen'], odds: { spinnen: [2, 1], biss: [4, 2], lauern: [2, 1] },
  },
  knolle: {
    name: 'Kellerknolle', hp: [38, 44], size: 2, line: 'Eine Kartoffel mit Ambitionen und elf Trieben.',
    moves: { keimen: { name: 'Keimen', self: { steigert: 2 } }, rollen: { name: 'Rollen', hit: 6 } }, first: ['keimen'], loop: ['rollen'],
  },
  seife: {
    name: 'Glitschseife', hp: [29, 34], size: 1, line: 'War mal ein Stück Rosenseife. Hat Rückgrat entwickelt.',
    moves: { flutschen: { name: 'Flutschen', hit: 7, block: 4 }, schaeumen: { name: 'Schäumen', add: ['kleber', 2], block: 6 }, blase: { name: 'Seifenschuss', hit: 11 } }, first: ['schaeumen'], odds: { flutschen: [4, 2], schaeumen: [1, 1], blase: [3, 1] },
  },
  schlurf: {
    name: 'Flusenschlurf', hp: [56, 62], size: 3, line: 'Alles, was je im Flusensieb hing, auf einmal.', st: { teilt: 1 },
    moves: { walzen: { name: 'Walzen', hit: 13 }, flusen: { name: 'Flusen husten', hit: 6, add: ['fussel', 2] }, lullen: { name: 'Schmusen', you: { muede: 2 }, block: 8 }, teilen: { name: 'Zerfallen', hint: 'Zerfällt in zwei Wollmäuse.', run(b, me) { const hp = me.hp, i = b.s.foes.indexOf(me); me.gone = true; me.hp = 0; b.ev.push({ t: 'down', who: me.key }); for (let k = 0; k < 2; k++) { const f = b.spawn('wollmaus', i + 1 + k); f.max = f.hp = Math.max(8, Math.round(hp * 0.8)); } } } },
    odds: { walzen: [3, 2], flusen: [3, 1], lullen: [2, 1] },
    hurt(b, me) { if (me.hp <= me.max / 2 && me.st.teilt && me.move !== 'teilen') { me.move = 'teilen'; b.ev.push({ t: 'intent', who: me.key }); } },
    force: (_b, me) => (me.hp <= me.max / 2 ? 'teilen' : undefined),
  },
  motte: {
    name: 'Flattermotte', hp: [23, 28], size: 1, line: 'Liest gern Pullover. Seite für Seite.',
    moves: { loch: { name: 'Loch fressen', hit: 6, you: { naht: 1 } }, schwirren: { name: 'Schwirren', hit: 3, times: 3 }, flattern: { name: 'Um die Lampe', self: { getarnt: 2 }, hint: 'Ist kaum zu treffen.' } }, first: ['loch'], odds: { loch: [3, 1], schwirren: [3, 2], flattern: [1, 1] },
  },
  stiefel: {
    name: 'Gummistiefel Gustav', hp: [36, 42], size: 2, line: 'Der linke. Über den rechten spricht er nicht.',
    moves: { stampfen: { name: 'Stampfen', hit: 12 }, pfuetze: { name: 'In die Pfütze', hit: 6, add: ['kleber', 1] }, gummi: { name: 'Zäh wie Gummi', block: 9, self: { mumm: 1 } } }, odds: { stampfen: [3, 1], pfuetze: [3, 2], gummi: [2, 1] },
  },
  werkzeugkiste: {
    name: 'Klapperkiste Klaus', hp: [72, 78], size: 3, line: 'Repariert nichts. Findet aber alles kaputt.',
    moves: { hammer: { name: 'Hammer', hit: 16 }, naegel: { name: 'Nägel spucken', hit: 4, times: 3, you: { naht: 1 } }, zange: { name: 'Zange', hit: 10, you: { knautsch: 2 } }, deckel: { name: 'Klappe zu', block: 14, self: { mumm: 2 } } }, first: ['naegel'], loop: ['hammer', 'deckel', 'zange', 'naegel'],
  },
  buegeleisen: {
    name: 'Bügeleisen Bruzzel', hp: [76, 82], size: 3, line: 'Bügelt alles platt. Auch Meinungen.', st: { wut: 1 },
    moves: { zischen: { name: 'Zischen', hint: 'Lädt Dampf für einen Riesenschlag.', block: 12 }, platt: { name: 'Platt machen', hit: 20 }, brennen: { name: 'Zu heiß eingestellt', hit: 7, add: ['brandfleck', 2] }, dampf: { name: 'Dampfstoß', hit: 5, times: 2, you: { naht: 2 } } }, first: ['brennen', 'dampf'], loop: ['zischen', 'platt', 'brennen', 'dampf'],
  },
  falle: {
    name: 'Schnappfalle', hp: [84, 90], size: 3, line: 'Hat nie eine Maus gefangen, aber viele große Zehen.', st: { schlaf: 1, polster: 6 },
    moves: { doesen: { name: 'Dösen', hint: 'Döst noch. Bis es wehtut.' }, schnappen: { name: 'Zuschnappen', hit: 18 }, zerren: { name: 'Zerren', hit: 9, you: { knautsch: 2, muede: 1 } }, spannen: { name: 'Feder spannen', self: { mumm: 3 }, block: 8 } }, odds: { doesen: [1, 9] },
    force(b, me) { if (b.st(me, 'schlaf')) { if (me.turns < 3) return 'doesen'; b.add(me, 'schlaf', -1); } return ['schnappen', 'zerren', 'schnappen', 'spannen'][(me.mem.i = (me.mem.i ?? -1) + 1) % 4]; },
    hurt(b, me) { if (b.st(me, 'polster')) b.add(me, 'polster', -Math.min(3, b.st(me, 'polster'))); wake(b, me, 'zerren'); },
  },
  schleuder: {
    name: 'Frau Schleuder', hp: [140, 140], size: 3, line: '1400 Umdrehungen und kein einziges freundliches Wort.',
    moves: {
      vorwaesche: { name: 'Vorwäsche', hit: 7, add: ['kleber', 2] }, haupt: { name: 'Hauptwäsche', hit: 7, times: 2 }, weich: { name: 'Einweichen', block: 14, self: { mumm: 2 }, you: { knautsch: 2 } },
      schleudern: { name: 'Schleudergang', hit: 4, times: 4 }, abpumpen: { name: 'Abpumpen', hit: 12, you: { naht: 1 } },
    }, loop: ['vorwaesche', 'haupt', 'weich', 'schleudern', 'abpumpen'],
  },
  baron: {
    name: 'Baron von Motte', hp: [134, 134], size: 3, line: 'Trägt Pelz. Hat ihn auch gegessen.',
    moves: {
      puder: { name: 'Mottenpuder', hit: 7, add: ['fussel', 2] }, loecher: { name: 'Löcher fressen', hit: 6, times: 2, you: { naht: 2 } }, licht: { name: 'Ums Licht tanzen', self: { getarnt: 1, mumm: 2 }, hint: 'Ist kaum zu treffen.' },
      sturm: { name: 'Flügelsturm', hit: 4, times: 3 }, bankett: { name: 'Festbankett', hit: 12, heal: 8 },
    }, loop: ['puder', 'loecher', 'licht', 'sturm', 'bankett'],
  },
  kessel: {
    name: 'Kalle Kessel', hp: [158, 158], size: 3, line: 'Alter Heizkessel, kurze Zündschnur.', st: { druck: 32 },
    moves: {
      heizen: { name: 'Einheizen', hit: 9, add: ['brandfleck', 1] }, rumpeln: { name: 'Rumpeln', hit: 6, times: 2 }, luft: { name: 'Druck aufbauen', self: { mumm: 3 }, hint: 'Gleich knallt es.' }, knall: { name: 'Überdruck', hit: 22 },
      ventil: { name: 'Dampf ablassen', block: 20, you: { muede: 1 }, hint: 'Lässt Dampf ab und erholt sich.' },
    }, loop: ['heizen', 'rumpeln', 'luft', 'knall'],
    hurt(b, me, lost) {
      if (!me.st.druck) return;
      if (me.st.druck > lost) { b.add(me, 'druck', -lost); return; }
      me.mem.next = (me.mem.next ?? 32) + 12; b.add(me, 'druck', me.mem.next - me.st.druck); me.move = 'ventil'; b.say(me, 'Pfffffffft!'); b.ev.push({ t: 'intent', who: me.key });
    },
  },

  /* ------------------------------------------------ Küche */
  toaster: {
    name: 'Toastfeuer', hp: [44, 50], size: 2, line: 'Zwei Schlitze, null Geduld.',
    moves: { toast: { name: 'Toastsalve', hit: 7, times: 2 }, kruemel: { name: 'Krümelregen', hit: 6, add: ['brandfleck', 1] }, glut: { name: 'Vorglühen', self: { mumm: 3 } } }, first: ['toast'], odds: { toast: [3, 2], kruemel: [3, 1], glut: [2, 1] },
  },
  gabel: {
    name: 'Gabi Gabel', hp: [36, 41], size: 1, line: 'Spitze Zunge, spitze alles andere.',
    moves: { piksen: { name: 'Piksen', hit: 3, times: 3 }, stechen: { name: 'Aufspießen', hit: 12, you: { naht: 1 } } }, odds: { piksen: [3, 2], stechen: [3, 1] },
  },
  loeffel: {
    name: 'Lorenz Löffel', hp: [40, 45], size: 1, line: 'Gabis großer Bruder. Steckt für sie ein.',
    moves: { schirm: { name: 'Vorhalten', blockAll: 11 }, kelle: { name: 'Eine mit der Kelle', hit: 11 }, loben: { name: 'Anfeuern', all: { mumm: 1 } } }, first: ['schirm'], odds: { schirm: [2, 1], kelle: [3, 2], loben: [2, 1] },
  },
  kanne: {
    name: 'Tante Tee', hp: [48, 54], size: 2, line: 'Meint es gut. Aber nur mit den anderen.',
    moves: { ausschenken: { name: 'Ausschenken', hint: 'Heilt alle Gegner um 9 Watte.', run: (b) => { for (const f of b.alive) b.heal(9, f); } }, bruehen: { name: 'Überbrühen', hit: 12, you: { knautsch: 1 } }, klatsch: { name: 'Kaffeeklatsch', hit: 6, you: { muede: 2 } } }, first: ['bruehen'], odds: { ausschenken: [2, 1], bruehen: [3, 2], klatsch: [3, 1] },
  },
  kaese: {
    name: 'Schimmelkäse', hp: [58, 64], size: 2, line: 'War ein milder Gouda. War.', st: { zorn: 1 },
    moves: { stinken: { name: 'Stinken', you: { kitzel: 4, muede: 1 }, hint: 'Etwas Pelziges kitzelt dich.' }, rollen: { name: 'Anrollen', hit: 13 }, loechern: { name: 'Löchern', hit: 5, times: 2 } }, first: ['stinken'], odds: { stinken: [2, 1], rollen: [3, 2], loechern: [3, 2] },
  },
  zwiebel: {
    name: 'Heulzwiebel', hp: [46, 52], size: 2, line: 'Unter der Schale ist noch eine Schale.', st: { polster: 4 },
    moves: { heulen: { name: 'Alle heulen', you: { muede: 2, knautsch: 2 } }, wurf: { name: 'Schalenwurf', hit: 6, times: 2 }, ramme: { name: 'Dickkopf', hit: 13 } }, first: ['heulen'], odds: { heulen: [1, 1], wurf: [3, 2], ramme: [3, 2] },
  },
  pfeffer: {
    name: 'Pfeffermühle', hp: [42, 47], size: 2, line: 'Dreht sich nur um sich selbst.',
    moves: { mahlen: { name: 'Mahlen', add: ['nieser', 2, 'draw'], block: 8 }, prise: { name: 'Prise', hit: 10 }, dreh: { name: 'Durchdrehen', hit: 4, times: 4 } }, first: ['mahlen'], odds: { mahlen: [2, 1], prise: [3, 2], dreh: [3, 1] },
  },
  topf: {
    name: 'Deckeltopf', hp: [52, 58], size: 2, line: 'Kocht schnell über und macht dann dicht.',
    moves: { deckeln: { name: 'Deckel drauf', block: 18, self: { nadeln: 1 } }, ueberkochen: { name: 'Überkochen', hit: 17 }, spritzen: { name: 'Spritzen', hit: 8, add: ['kleber', 1] } }, first: ['spritzen'], odds: { deckeln: [2, 1], ueberkochen: [3, 1], spritzen: [3, 2] },
  },
  kuehlschrank: {
    name: 'Kühlschrank Frosti', hp: [142, 150], size: 3, line: 'Brummt nachts. Meistens Schlager.', st: { polster: 7 },
    moves: { eis: { name: 'Eiswürfel', hit: 6, times: 3 }, frost: { name: 'Kalte Schulter', hit: 12, you: { schlapp: 1, knautsch: 1 } }, tuer: { name: 'Tür zuschlagen', hit: 22 }, brummen: { name: 'Lauter brummen', self: { mumm: 3 }, block: 10 } }, first: ['frost'], loop: ['eis', 'tuer', 'brummen', 'frost'],
  },
  mixer: {
    name: 'Mixer Wirbel', hp: [128, 136], size: 3, line: 'Kennt nur Stufe fünf.', st: { zorn: 1 },
    moves: { ruehren: { name: 'Rühren', hit: 3, times: 4 }, schlagen: { name: 'Steif schlagen', hit: 9, times: 2 }, spritzer: { name: 'Teigspritzer', hit: 10, add: ['kleber', 2] }, stecker: { name: 'Kabelsalat', you: { naht: 2, muede: 2 }, block: 12 } }, first: ['stecker'], loop: ['ruehren', 'schlagen', 'spritzer', 'ruehren', 'stecker'],
  },
  sauger: {
    name: 'Der Große Sauger', hp: [245, 245], size: 3, line: 'Er kommt jeden Samstag um neun.',
    moves: {
      ansaugen: { name: 'Ansaugen', hit: 10, hint: 'Schluckt 3 Karten vom Nachziehstapel.', run(b) { for (let i = 0; i < 3; i++) { const c = b.s.draw.pop(); if (c) b.use(c); } } },
      rohr: { name: 'Rohrschlag', hit: 20 }, beutel: { name: 'Beutel platzt', hit: 8, add: ['fussel', 3, 'draw'] }, turbo: { name: 'Turbostufe', self: { mumm: 3 }, block: 18 }, vollgas: { name: 'Vollgas', hit: 6, times: 4 },
    }, loop: ['ansaugen', 'rohr', 'beutel', 'turbo', 'vollgas'],
  },
  torte: {
    name: 'Königin Torte', hp: [205, 205], size: 3, line: 'Drei Stockwerke Sahne und Größenwahn.',
    moves: {
      kerzen: { name: 'Neue Kerzen', summon: true, block: 10, hint: 'Ruft Kerzen herbei.', run(b) { while (b.alive.length < 3) b.spawn('kerze', 0); } },
      sahne: { name: 'Sahne im Gesicht', hit: 11, you: { knautsch: 2, muede: 2 } }, schlacht: { name: 'Tortenschlacht', hit: 7, times: 3 }, guss: { name: 'Zuckerguss', blockAll: 12, all: { mumm: 2 } },
    }, loop: ['sahne', 'schlacht', 'guss', 'kerzen'],
  },
  kerze: {
    name: 'Kerzchen', hp: [24, 28], size: 1, minion: true, line: 'Brennt für seine Königin. Wortwörtlich.',
    moves: { funke: { name: 'Funke', hit: 7 }, wachs: { name: 'Heißes Wachs', hit: 4, add: ['brandfleck', 1] } }, odds: { funke: [3, 2], wachs: [2, 1] },
  },

  /* ------------------------------------------------ Badezimmer */
  ente: {
    name: 'Quietschente Quentin', hp: [44, 50], size: 2, line: 'Quietscht nicht. Er singt.',
    moves: { quietschen: { name: 'Quietschkonzert', hit: 10, you: { muede: 1 } }, picken: { name: 'Picken', hit: 5, times: 3 }, plustern: { name: 'Aufplustern', self: { mumm: 2 }, block: 8 } }, first: ['quietschen'], odds: { quietschen: [2, 1], picken: [3, 2], plustern: [2, 1] },
  },
  zahnbuerste: {
    name: 'Zahnbürste Zack', hp: [37, 42], size: 1, line: 'Drei Minuten! Und zwar gründlich!',
    moves: { schrubben: { name: 'Schrubben', hit: 3, times: 4 }, fegen: { name: 'Borsten stellen', hit: 12 }, drill: { name: 'Zack, zack!', all: { mumm: 2 }, block: 6 } }, odds: { schrubben: [3, 2], fegen: [3, 2], drill: [2, 1] },
  },
  tube: {
    name: 'Tubi Zahnpasta', hp: [43, 48], size: 2, line: 'Wurde in der Mitte gedrückt und nie wieder froh.',
    moves: { druecken: { name: 'Kleckern', hit: 8, add: ['kleber', 1] }, spritzer: { name: 'Minzstrahl', hit: 14 }, aufrollen: { name: 'Aufrollen', self: { mumm: 2 }, block: 9 } }, first: ['druecken'], odds: { druecken: [3, 1], spritzer: [3, 2], aufrollen: [2, 1] },
  },
  schwamm: {
    name: 'Schwamm Bobbel', hp: [56, 62], size: 2, line: 'Saugt alles auf, vor allem fremde Kissen.',
    moves: { saugen: { name: 'Aufsaugen', hit: 9, hint: 'Bekommt so viele Kissen, wie dir danach bleiben.', run: (b, me) => b.shield(me, b.hero.block) }, wringen: { name: 'Auswringen', hit: 16 }, nass: { name: 'Nassmachen', hit: 6, you: { knautsch: 2 } } }, first: ['nass'], odds: { saugen: [3, 1], wringen: [3, 2], nass: [2, 1] },
  },
  foehn: {
    name: 'Föhn Fauch', hp: [46, 52], size: 2, line: 'Viel heiße Luft, aber laut.',
    moves: { pusten: { name: 'Karten wegpusten', hit: 7, you: { schlapp: 1 } }, heiss: { name: 'Stufe drei', hit: 6, times: 2, add: ['brandfleck', 1] }, kalt: { name: 'Kaltstufe', block: 10, you: { muede: 1 } } }, first: ['pusten'], odds: { pusten: [2, 1], heiss: [3, 2], kalt: [2, 1] },
  },
  klobuerste: {
    name: 'Klobert', hp: [52, 58], size: 2, line: 'Kann nichts für seinen Beruf.', st: { nadeln: 2 },
    moves: { wischen: { name: 'Feucht wischen', hit: 16 }, tropfen: { name: 'Abtropfen', hit: 6, you: { kitzel: 3 } }, topf: { name: 'Zurück in den Topf', block: 13 } }, first: ['tropfen'], odds: { wischen: [3, 2], tropfen: [3, 1], topf: [2, 1] },
  },
  blase: {
    name: 'Blubberblase', hp: [28, 32], size: 1, line: 'Lebt schnell, glänzt schön.', st: { tickt: 2 },
    moves: { schweben: { name: 'Näher schweben', hit: 4, run: (b, me) => b.add(me, 'tickt', -1) }, platzen: { name: 'Platzen', hit: 18, hint: 'Danach ist sie weg.', run: (b, me) => b.bump(me, 999) } },
    odds: { schweben: [1, 9] }, force: (_b, me) => (me.st.tickt ? 'schweben' : 'platzen'),
  },
  waage: {
    name: 'Waage Wilma', hp: [60, 66], size: 2, line: 'Sagt immer die Wahrheit. Ungefragt.',
    moves: { wiegen: { name: 'Nachwiegen', hit: 9, grow: 2 }, zeiger: { name: 'Zeiger auf dich', you: { knautsch: 2, muede: 2 }, block: 8 }, kippen: { name: 'Umkippen', hit: 15 } }, first: ['zeiger'], odds: { wiegen: [3, 2], zeiger: [1, 1], kippen: [2, 1] },
  },
  dusche: {
    name: 'Duschkobra Doris', hp: [150, 158], size: 3, line: 'Erst zu heiß, dann zu kalt, dann beides.', st: { polster: 6 },
    moves: { heiss: { name: 'Zu heiß', hit: 6, times: 3, add: ['brandfleck', 1] }, kalt: { name: 'Zu kalt', hit: 12, you: { schlapp: 1, muede: 1 } }, wuergen: { name: 'Schlauch zuziehen', hit: 21 }, zischeln: { name: 'Aufbäumen', self: { mumm: 3 }, block: 10 } }, first: ['kalt'], loop: ['heiss', 'wuergen', 'zischeln', 'kalt'],
  },
  mumie: {
    name: 'Mumie Rolle', hp: [136, 144], size: 3, line: 'Dreilagig, extra weich, sehr alt.', st: { kalk: 2 },
    moves: { fluch: { name: 'Fluch der letzten Rolle', you: { naht: 2, knautsch: 2 }, add: ['fussel', 2] }, schleudern: { name: 'Papierschlange', hit: 9, times: 2 }, umarmen: { name: 'Einwickeln', hit: 16, you: { schlapp: 1 } }, neu: { name: 'Neue Rolle', self: { kalk: 1, mumm: 2 }, block: 10 } }, first: ['fluch'], loop: ['schleudern', 'umarmen', 'neu', 'schleudern', 'fluch'],
  },
  wanne: {
    name: 'Kapitän Wanne', hp: [226, 226], size: 3, line: 'Hat alle sieben Badewannenmeere befahren.',
    moves: {
      mannschaft: { name: 'Alle Mann an Deck', summon: true, block: 12, hint: 'Ruft zwei Matrosen.', run(b) { while (b.alive.length < 3) b.spawn('matrose', 0); } },
      flut: { name: 'Sturmflut', hit: 6, times: 4 }, anker: { name: 'Anker werfen', hit: 20 }, segel: { name: 'Volle Fahrt', blockAll: 11, all: { mumm: 2 } }, schaum: { name: 'Schaum vorm Mund', hit: 9, add: ['kleber', 2], you: { knautsch: 1 } },
    }, loop: ['schaum', 'segel', 'flut', 'anker', 'mannschaft'],
  },
  matrose: {
    name: 'Entchen zur See', hp: [20, 25], size: 1, minion: true, line: 'Seekrank, aber treu.',
    moves: { quak: { name: 'Quak!', hit: 6 }, spritzen: { name: 'Spritzen', hit: 4, you: { muede: 1 } } }, odds: { quak: [3, 2], spritzen: [2, 1] },
  },
  gluckser: {
    name: 'Der Gluckser', hp: [236, 236], size: 3, line: 'Wohnt im Abfluss. Besteht größtenteils aus dir.', st: { kalk: 3 },
    moves: {
      gluckern: { name: 'Gluckern', hit: 11, you: { muede: 2 } }, strudel: { name: 'Strudel', hit: 6, times: 3, hint: 'Zieht 2 Karten vom Nachziehstapel in den Abfluss.', run(b) { for (let i = 0; i < 2; i++) { const c = b.s.draw.pop(); if (c) b.use(c); } } },
      straehne: { name: 'Haarige Umarmung', hit: 21 }, verkalken: { name: 'Verkalken', self: { kalk: 2, mumm: 2 }, block: 12 }, rueckstau: { name: 'Rückstau', hit: 10, add: ['fussel', 2, 'draw'], you: { naht: 1 } },
    }, loop: ['gluckern', 'strudel', 'straehne', 'verkalken', 'rueckstau'],
  },

  /* ------------------------------------------------ Unterm Bett */
  schatten: {
    name: 'Huschschatten', hp: [40, 46], size: 1, line: 'Ist im Hellen nur ein Pulli auf einem Stuhl.',
    moves: { grapschen: { name: 'Grapschen', hit: 7, times: 2 }, tarnen: { name: 'Verschmelzen', self: { getarnt: 2 }, hint: 'Taucht ab.' }, erschrecken: { name: 'Buh!', hit: 12, you: { naht: 1 } } }, odds: { grapschen: [3, 2], tarnen: [1, 1], erschrecken: [3, 1] },
  },
  kasper: {
    name: 'Kastenkasper', hp: [68, 74], size: 2, line: 'Man weiß, dass er kommt. Es hilft nur nicht.', st: { tickt: 3 },
    moves: { kurbeln: { name: 'Kurbeln', hint: 'Tut-tut-tut-tut … gleich springt er raus.', block: 10, run: (b, me) => b.add(me, 'tickt', -1) }, raus: { name: 'Überraschung!', hit: 34, run: (b, me) => b.add(me, 'tickt', 3) } },
    odds: { kurbeln: [1, 9] }, force: (_b, me) => (me.st.tickt ? 'kurbeln' : 'raus'),
  },
  robo: {
    name: 'Blechbert', hp: [72, 78], size: 2, line: 'Sagt „Piep“ und meint es böse.',
    moves: { hauen: { name: 'Blechschaden', hit: 15 }, laser: { name: 'Lichtshow', hit: 5, times: 3 }, aufziehen: { name: 'Aufziehen', self: { mumm: 3, polster: 3 } } }, first: ['aufziehen'], odds: { hauen: [3, 2], laser: [3, 2], aufziehen: [1, 1] },
  },
  klotz: {
    name: 'Bauklotzgolem', hp: [82, 90], size: 3, line: 'Wer hat den denn hier stehen lassen?',
    moves: { stapeln: { name: 'Stapeln', block: 20, self: { mumm: 1 } }, umkippen: { name: 'Umkippen', hit: 21 }, treten: { name: 'Barfuß drauftreten', hit: 12, you: { naht: 2 } } }, odds: { stapeln: [2, 1], umkippen: [3, 1], treten: [3, 2] },
  },
  apfel: {
    name: 'Vergessener Apfel', hp: [60, 66], size: 2, line: 'Der Wurm Egon wohnt hier zur Miete.', st: { nadeln: 2 },
    moves: { wurm: { name: 'Egon kommt raus', hit: 9, you: { kitzel: 4 } }, matsch: { name: 'Matsch', hit: 14, add: ['kleber', 1] }, gaeren: { name: 'Gären', self: { mumm: 2 }, heal: 10 } }, odds: { wurm: [3, 1], matsch: [3, 2], gaeren: [2, 1] },
  },
  wecker: {
    name: 'Wecker Rassel', hp: [56, 62], size: 2, line: 'Fünf Minuten? Kennt er nicht.', st: { tickt: 4 },
    moves: { ticken: { name: 'Tick, tack', hit: 9, run: (b, me) => b.add(me, 'tickt', -1) }, klingeln: { name: 'RIIIING!', hit: 12, times: 2, you: { naht: 2, knautsch: 2 }, run: (b, me) => b.add(me, 'tickt', 4) } },
    odds: { ticken: [1, 9] }, force: (_b, me) => (me.st.tickt ? 'ticken' : 'klingeln'),
  },
  laken: {
    name: 'Lakengespenst', hp: [176, 186], size: 3, line: 'Unter dem Laken ist noch ein Laken.',
    moves: { heulen: { name: 'Huuuuh', hit: 14, add: ['angst', 1] }, schweben: { name: 'Davonschweben', self: { getarnt: 2 }, block: 10 }, wickeln: { name: 'Einwickeln', hit: 8, times: 3 }, gruseln: { name: 'Gruselgeschichte', you: { muede: 2, knautsch: 2, schlapp: 1 }, self: { mumm: 2 } } }, first: ['gruseln'], loop: ['wickeln', 'heulen', 'schweben', 'wickeln', 'gruseln'],
  },
  nussknacker: {
    name: 'General Knack', hp: [190, 200], size: 3, line: 'Steht stramm. Beißt strammer.',
    moves: { knacken: { name: 'Knacken', hit: 28 }, marsch: { name: 'Marschieren', hit: 7, times: 3 }, befehl: { name: 'Haltung!', self: { mumm: 3, polster: 5 }, block: 15 }, saebel: { name: 'Säbel raus', hit: 16, you: { naht: 2 } } }, first: ['saebel'], loop: ['marsch', 'knacken', 'befehl', 'saebel'],
  },
  ding: {
    name: 'Das Ding unterm Bett', hp: [205, 205], size: 3, line: 'Es wollte die ganze Zeit nur jemanden zum Kuscheln.',
    moves: {
      pfoten: { name: 'Viele Pfoten', hit: 4, times: 5 }, grabschen: { name: 'Grabschen', hit: 21, you: { naht: 1 } }, dunkel: { name: 'Dunkelheit', add: ['fussel', 2, 'draw'], you: { muede: 2 }, self: { mumm: 2 }, block: 12 },
      traurig: { name: 'Luft holen', hint: 'Es ist gleich richtig laut.', block: 10 },
      weinen: { name: 'Herzzerreißend heulen', hit: 13, you: { knautsch: 2, muede: 1 } }, stampfen: { name: 'Bett wackelt', hit: 9, times: 3 }, alles: { name: 'ALLE Pfoten', hit: 5, times: 7 }, naeher: { name: 'Näher kommen', self: { mumm: 3 }, block: 20 },
    },
    odds: { pfoten: [1, 1] },
    force(_b, me) { const two = me.mem.zwei, i = (me.mem.i = (me.mem.i ?? -1) + 1); return two ? ['weinen', 'stampfen', 'naeher', 'alles'][i % 4] : ['dunkel', 'pfoten', 'grabschen'][i % 3]; },
    fall(b, me) {
      if (me.mem.zwei) return false;
      me.mem.zwei = 1; me.mem.i = -1; me.st = { mumm: 2 }; me.max = Math.round(me.max * 1.05); me.hp = me.max; me.block = 0; me.move = 'traurig';
      b.say(me, 'NIEMAND spielt mit mir!'); b.ev.push({ t: 'sync', who: me.key, face: b.face(me) }, { t: 'intent', who: me.key });
      return true;
    },
  },
  sandmann: {
    name: 'Sandmann Siggi', hp: [385, 385], size: 3, line: 'Will nur, dass endlich alle schlafen. Sofort.', st: { sandzeit: 12 },
    moves: {
      streuen: { name: 'Sand streuen', hit: 13, add: ['sand', 1, 'draw'] }, gaehnen: { name: 'Ansteckend gähnen', you: { muede: 2, knautsch: 2 }, block: 20 }, sack: { name: 'Sandsack', hit: 25 }, duene: { name: 'Sandsturm', hit: 8, times: 3 }, decke: { name: 'Zudecken', block: 16, heal: 14, self: { mumm: 2 } },
    }, loop: ['streuen', 'duene', 'gaehnen', 'sack', 'decke'],
  },
};

export interface ActDef { name: string; room: 'keller' | 'kueche' | 'bad' | 'unterbett'; line: string; easy: string[][]; hard: string[][]; elites: string[][]; bosses: string[][] }
export const ACTS: ActDef[] = [
  {
    name: 'Der Waschkeller', room: 'keller', line: 'Unten am Wäscheschacht riecht es nach Seife und nassem Hund.',
    easy: [['wollmaus', 'wollmaus'], ['socke'], ['spinne'], ['klammer'], ['seife'], ['motte', 'motte']],
    hard: [['wollmaus', 'wollmaus', 'wollmaus'], ['knolle'], ['schlurf'], ['klammer', 'wollmaus'], ['socke', 'klammer'], ['seife', 'wollmaus'], ['socke', 'spinne'], ['stiefel', 'motte'], ['stiefel', 'wollmaus']],
    elites: [['buegeleisen'], ['falle'], ['werkzeugkiste']], bosses: [['schleuder'], ['kessel'], ['baron']],
  },
  {
    name: 'Die Küche', room: 'kueche', line: 'Es ist kurz nach Mitternacht. Der Kühlschrank summt.',
    easy: [['toaster'], ['kanne', 'gabel'], ['zwiebel'], ['kaese'], ['pfeffer']],
    hard: [['gabel', 'loeffel'], ['toaster', 'kanne'], ['topf', 'gabel'], ['kaese', 'pfeffer'], ['zwiebel', 'zwiebel'], ['gabel', 'loeffel', 'kanne'], ['topf', 'kanne']],
    elites: [['kuehlschrank'], ['mixer']], bosses: [['sauger'], ['kerze', 'kerze', 'torte']],
  },
  {
    name: 'Unterm Bett', room: 'unterbett', line: 'Fast zu Hause. Nur noch an allem vorbei, was hier unten wohnt.',
    easy: [['robo'], ['schatten', 'schatten'], ['apfel'], ['wecker']],
    hard: [['klotz', 'schatten'], ['kasper', 'schatten'], ['robo', 'wecker'], ['apfel', 'kasper'], ['schatten', 'schatten', 'schatten'], ['klotz', 'apfel'], ['robo', 'robo']],
    elites: [['laken'], ['nussknacker']], bosses: [['ding'], ['sandmann']],
  },
];
/** The other door on a floor: same height, other neighbours. */
export const SIDE: Record<number, ActDef> = {
  1: {
    name: 'Das Badezimmer', room: 'bad', line: 'Der Wasserhahn tropft. Oder singt da jemand?',
    easy: [['ente'], ['foehn'], ['tube'], ['blase', 'blase'], ['zahnbuerste', 'blase']],
    hard: [['zahnbuerste', 'tube'], ['schwamm', 'blase'], ['klobuerste'], ['waage'], ['ente', 'zahnbuerste'], ['foehn', 'blase', 'blase'], ['klobuerste', 'blase'], ['schwamm', 'zahnbuerste']],
    elites: [['dusche'], ['mumie']], bosses: [['wanne'], ['gluckser']],
  },
};
export const floorOf = (s: { act: number; side?: boolean }): ActDef => (s.side && SIDE[s.act]) || ACTS[s.act];
