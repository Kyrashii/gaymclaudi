/* Numbers and texts. No drawing, no rules. */

export type HeroId = 'oskar' | 'lotte' | 'rums' | 'bolle' | 'luna' | 'quietsch' | 'kiri' | 'hotte' | 'schnuffel';
export type FoeId = 'wollmaus' | 'socke' | 'stift' | 'motte' | 'klammer' | 'spinne' | 'geist' | 'kreisel' | 'brocken' | 'wecker' | 'fussel' | 'krake' | 'tacker' | 'sauger' | 'stecker';
export type AllyId = 'spieluhr' | 'zug';
export type Kind = HeroId | FoeId | AllyId;
export type SkillId = string;

/** Effects that last. The number on the unit counts phases of its own side. */
export type Fx = 'wurzel' | 'schlaf' | 'nass' | 'mut' | 'schwach' | 'flink' | 'spott';
export const FX: Record<Fx, { name: string; text: string; good?: boolean }> = {
  wurzel: { name: 'Klebt fest', text: 'Kann nicht laufen' },
  schlaf: { name: 'Schläft', text: 'Setzt aus. Wacht auf, wenn es wehtut' },
  nass: { name: 'Nass', text: 'Strom tut 50 % mehr weh' },
  mut: { name: 'Mutig', text: '30 % mehr Schaden', good: true },
  schwach: { name: 'Eingeschüchtert', text: '30 % weniger Schaden' },
  flink: { name: 'Flink', text: '2 Schritte mehr', good: true },
  spott: { name: 'Genervt', text: 'Muss den Störenfried angreifen' },
};

export interface Skill {
  id: SkillId; name: string; text: string;
  /** Row in the icon strip. */
  icon: string;
  /** Distance in tiles, counted along the grid. [0, 0] means around oneself. */
  range: [number, number];
  /**
   * one: the tile itself. cross: plus its four neighbours. square: 3 by 3. ring: everything within `radius` of the user.
   * line: straight ahead for `range[1]` tiles. wave: the same, three tiles wide.
   */
  shape: 'one' | 'cross' | 'square' | 'ring' | 'line' | 'wave';
  radius?: number;
  /** Who has to stand on the chosen tile. */
  on: 'foe' | 'friend' | 'any' | 'tile' | 'self';
  mult?: number; heal?: number; shield?: number;
  push?: number; pull?: number;
  fx?: Partial<Record<Fx, number>>; selfFx?: Partial<Record<Fx, number>>;
  /** dash: runs in a straight line to the target. through: runs along the whole line. leap: jumps onto the tile. again: the friend may act once more. */
  extra?: 'dash' | 'through' | 'leap' | 'again' | 'cure' | 'puddle' | 'lull';
  kind?: 'strom' | 'magie' | 'spitz';
  /** Usable again after this many rounds. 0 = always. */
  cd: number;
  /** Hero level that brings it. */
  level?: number;
  /** How the picture shows it. */
  look?: 'hieb' | 'wurf' | 'strahl' | 'stern' | 'blase' | 'faden' | 'papier' | 'ring' | 'netz' | 'staub';
}
const skill = (s: Partial<Skill> & Pick<Skill, 'id' | 'name' | 'text' | 'icon'>): Skill => ({ range: [1, 1], shape: 'one', on: 'foe', cd: 0, look: 'hieb', ...s });

const LIST: Skill[] = [
  skill({ id: 'tatze', name: 'Tatze', text: 'Ein kräftiger Klaps.', icon: 'tatze', mult: 1 }),
  skill({ id: 'schubser', name: 'Bärenschubser', text: 'Schiebt 2 Felder weit. Wer irgendwo dagegenknallt, bekommt extra Schaden.', icon: 'schubsen', mult: 0.8, push: 2, cd: 2, level: 1 }),
  skill({ id: 'dickesfell', name: 'Dickes Fell', text: 'Schutzpolster für Oskar. Alle Gegner in 3 Feldern müssen ihn angreifen.', icon: 'schild', range: [0, 0], shape: 'ring', radius: 3, on: 'self', shield: 1.3, fx: { spott: 1 }, cd: 3, level: 3, look: 'ring' }),
  skill({ id: 'plumps', name: 'Plumps', text: 'Oskar lässt sich fallen. Trifft und schiebt alle ringsum.', icon: 'plumps', range: [0, 0], shape: 'ring', radius: 1, on: 'self', mult: 1.15, push: 1, cd: 3, level: 6, look: 'ring' }),

  skill({ id: 'nadel', name: 'Nadelstich', text: 'Piekst auch über ein Feld hinweg.', icon: 'nadel', range: [1, 2], mult: 1, look: 'faden' }),
  skill({ id: 'flicken', name: 'Flicken', text: 'Näht eine Freundin oder einen Freund wieder zusammen, auch Lotte selbst.', icon: 'herz', range: [0, 3], on: 'friend', heal: 1.7, cd: 2, level: 1, look: 'faden' }),
  skill({ id: 'faden', name: 'Fadenzug', text: 'Zieht jemanden aus einer geraden Linie zu Lotte heran. Freunde tut es nicht weh.', icon: 'faden', range: [2, 5], on: 'any', mult: 0.7, pull: 4, cd: 2, level: 3, look: 'faden' }),
  skill({ id: 'naht', name: 'Große Naht', text: 'Flickt alle Freunde in 2 Feldern und nimmt ihnen alles Schlechte ab.', icon: 'naht', range: [0, 0], shape: 'ring', radius: 2, on: 'self', heal: 1.6, extra: 'cure', cd: 4, level: 6, look: 'ring' }),

  skill({ id: 'biss', name: 'Biss', text: 'Plüschzähne sind auch Zähne.', icon: 'biss', mult: 1 }),
  skill({ id: 'schwanz', name: 'Schwanzfeger', text: 'Einmal rundherum. Trifft alle, die danebenstehen.', icon: 'wirbel', range: [0, 0], shape: 'ring', radius: 1, on: 'self', mult: 0.9, cd: 2, level: 1, look: 'ring' }),
  skill({ id: 'hopser', name: 'Riesenhopser', text: 'Springt bis zu 4 Felder weit, auch auf Büchertürme. Die Landung trifft und schiebt alle daneben.', icon: 'sprung', range: [1, 4], shape: 'cross', on: 'tile', mult: 0.8, push: 1, extra: 'leap', cd: 3, level: 3, look: 'ring' }),
  skill({ id: 'gebruell', name: 'Urgebrüll', text: 'Schüchtert alle Gegner in 2 Feldern ein, und Rums wird mutig.', icon: 'gebruell', range: [0, 0], shape: 'ring', radius: 2, on: 'self', mult: 0.4, push: 1, fx: { schwach: 1 }, selfFx: { mut: 2 }, cd: 4, level: 6, look: 'ring' }),

  skill({ id: 'funke', name: 'Funke', text: 'Fliegt 2 bis 3 Felder weit.', icon: 'funke', range: [2, 3], mult: 1, kind: 'strom', look: 'strahl' }),
  skill({ id: 'stromstoss', name: 'Stromstoß', text: 'Geht 4 Felder weit durch alle hindurch. Wer nass ist oder in einer Pfütze steht, setzt danach aus.', icon: 'strom', range: [1, 4], shape: 'line', on: 'tile', mult: 0.95, kind: 'strom', cd: 2, level: 1, look: 'strahl' }),
  skill({ id: 'aufziehen', name: 'Aufziehen', text: 'Dreht am Schlüssel: Wer danebensteht, ist noch einmal dran.', icon: 'schluessel', on: 'friend', extra: 'again', cd: 4, level: 3, look: 'ring' }),
  skill({ id: 'magnet', name: 'Magnet', text: 'Zieht alle Gegner in 3 Feldern zu Bolle heran.', icon: 'magnet', range: [0, 0], shape: 'ring', radius: 3, on: 'self', mult: 0.7, pull: 2, kind: 'strom', cd: 3, level: 6, look: 'ring' }),

  skill({ id: 'mondstrahl', name: 'Mondstrahl', text: 'Fliegt 2 bis 3 Felder weit. Rüstung zählt nur halb.', icon: 'mond', range: [2, 3], mult: 0.95, kind: 'magie', look: 'stern' }),
  skill({ id: 'schlummer', name: 'Schlummer', text: 'Der Gegner schläft ein und setzt aus, bis ihn jemand weckt.', icon: 'schlaf', range: [1, 4], fx: { schlaf: 2 }, cd: 3, level: 1, look: 'stern' }),
  skill({ id: 'sternregen', name: 'Sternregen', text: 'Sterne fallen auf ein Feld und seine vier Nachbarn.', icon: 'stern', range: [2, 4], shape: 'cross', on: 'tile', mult: 0.95, kind: 'magie', cd: 2, level: 3, look: 'stern' }),
  skill({ id: 'gutenacht', name: 'Gute Nacht', text: 'Alle Gegner in 2 Feldern schlafen ein, Freunde werden geflickt.', icon: 'nacht', range: [0, 0], shape: 'ring', radius: 2, on: 'self', heal: 0.9, fx: { schlaf: 1 }, extra: 'lull', cd: 5, level: 6, look: 'ring' }),

  skill({ id: 'spritzer', name: 'Wasserpistole', text: 'Trifft bis zu 3 Felder weit und macht nass.', icon: 'tropfen', range: [1, 3], mult: 0.9, fx: { nass: 2 }, look: 'blase' }),
  skill({ id: 'blase', name: 'Seifenblase', text: 'Eine Blase um eine Freundin oder einen Freund fängt Schaden ab.', icon: 'blase', range: [0, 4], on: 'friend', shield: 1.5, cd: 2, level: 1, look: 'blase' }),
  skill({ id: 'platsch', name: 'Platsch', text: 'Wasserbombe auf ein Feld und seine Nachbarn. Es bleiben Pfützen.', icon: 'platsch', range: [2, 4], shape: 'cross', on: 'tile', mult: 0.9, fx: { nass: 2 }, extra: 'puddle', cd: 3, level: 3, look: 'blase' }),
  skill({ id: 'flut', name: 'Flutwelle', text: 'Drei Felder breit, drei Felder weit. Spült alles 2 Felder fort.', icon: 'welle', range: [1, 3], shape: 'wave', on: 'tile', mult: 0.8, push: 2, fx: { nass: 2 }, cd: 4, level: 6, look: 'blase' }),

  skill({ id: 'schnitt', name: 'Papierschnitt', text: 'Klein, aber gemein.', icon: 'papier', mult: 1, look: 'papier' }),
  skill({ id: 'rueckenwind', name: 'Rückenwind', text: 'Macht flink und mutig. Hilft am meisten, wenn die andere Figur noch dran ist.', icon: 'wind', range: [1, 4], on: 'friend', fx: { flink: 1, mut: 1 }, cd: 2, level: 1, look: 'papier' }),
  skill({ id: 'boe', name: 'Windstoß', text: 'Pustet einen Gegner 3 Felder weit weg.', icon: 'boe', range: [1, 3], mult: 0.6, push: 3, cd: 2, level: 3, look: 'papier' }),
  skill({ id: 'schwarm', name: 'Tausend Kraniche', text: 'Ein Schwarm stürzt sich auf ein Quadrat aus 9 Feldern.', icon: 'schwarm', range: [2, 5], shape: 'square', on: 'tile', mult: 1, kind: 'magie', cd: 4, level: 6, look: 'papier' }),

  skill({ id: 'huf', name: 'Huftritt', text: 'Schiebt 1 Feld weit.', icon: 'huf', mult: 0.95, push: 1 }),
  skill({ id: 'anlauf', name: 'Anlauf', text: 'Galoppiert geradeaus auf einen Gegner zu. Jedes Feld Anlauf macht den Stoß stärker.', icon: 'galopp', range: [2, 6], mult: 0.75, push: 1, extra: 'dash', cd: 2, level: 1 }),
  skill({ id: 'hinterhuf', name: 'Hinterhuf', text: 'Schlägt aus und befördert einen Gegner 3 Felder weit weg.', icon: 'hufeisen', mult: 1.25, push: 3, cd: 3, level: 3 }),
  skill({ id: 'ritt', name: 'Wilder Ritt', text: 'Mitten hindurch: trifft alle auf einer Linie und landet am Ende.', icon: 'ritt', range: [2, 6], shape: 'line', on: 'tile', mult: 1.2, extra: 'through', cd: 4, level: 6 }),

  skill({ id: 'stupser', name: 'Nasenstupser', text: 'Ganz sanft, aber mit Anlauf aus den Ohren.', icon: 'tatze', mult: 1 }),
  skill({ id: 'umarmung', name: 'Umarmung', text: 'Flickt ein bisschen und macht mutig. Wer mag das nicht?', icon: 'herz', range: [1, 3], on: 'friend', heal: 0.9, fx: { mut: 2 }, cd: 2, level: 1, look: 'stern' }),
  skill({ id: 'haken', name: 'Hakenschlag', text: 'Hüpft bis zu 5 Felder weit, auch über Gegner. Die Landung trifft alle daneben.', icon: 'sprung', range: [1, 5], shape: 'cross', on: 'tile', mult: 0.75, extra: 'leap', cd: 2, level: 3, look: 'ring' }),
  skill({ id: 'schlacht', name: 'Kissenschlacht', text: 'Kissen auf ein Quadrat aus 9 Feldern. Schiebt alle 1 Feld weit und schüchtert sie ein.', icon: 'watte', range: [2, 4], shape: 'square', on: 'tile', mult: 0.9, push: 1, fx: { schwach: 1 }, cd: 4, level: 6, look: 'papier' }),

  /* the other side */
  skill({ id: 'knabbern', name: 'Knabbern', text: '', icon: 'biss', mult: 1 }),
  skill({ id: 'zwicken', name: 'Zwicken', text: 'Hält das Opfer fest.', icon: 'klammer', mult: 0.9, fx: { wurzel: 1 } }),
  skill({ id: 'schnapp', name: 'Schnapp', text: 'Zieht jemanden heran.', icon: 'faden', range: [2, 4], mult: 0.7, pull: 3, cd: 3, look: 'faden' }),
  skill({ id: 'spitze', name: 'Spitzer Wurf', text: '', icon: 'nadel', range: [2, 3], mult: 1, look: 'wurf' }),
  skill({ id: 'loch', name: 'Löcher fressen', text: 'Fell schützt nicht.', icon: 'motte', mult: 1, kind: 'spitz' }),
  skill({ id: 'netz', name: 'Klebfaden', text: 'Klebt fest.', icon: 'netz', range: [1, 3], mult: 0.7, fx: { wurzel: 1 }, look: 'netz' }),
  skill({ id: 'huellen', name: 'Einstauben', text: 'Heilt andere Staubwesen.', icon: 'staub', range: [1, 3], on: 'friend', heal: 1.5, cd: 2, look: 'staub' }),
  skill({ id: 'pusten', name: 'Kalter Hauch', text: 'Schüchtert ein.', icon: 'staub', range: [1, 2], mult: 0.8, fx: { schwach: 1 }, look: 'staub' }),
  skill({ id: 'rempeln', name: 'Rempler', text: 'Schiebt 2 Felder weit.', icon: 'schubsen', mult: 0.9, push: 2 }),
  skill({ id: 'wumms', name: 'Wumms', text: 'Schiebt 1 Feld weit.', icon: 'schubsen', mult: 1, push: 1 }),
  skill({ id: 'zeiger', name: 'Zeigerhieb', text: '', icon: 'uhr', mult: 1 }),
  skill({ id: 'haarballen', name: 'Fusselwurf', text: '', icon: 'staub', range: [1, 4], mult: 0.9, look: 'staub' }),
  skill({ id: 'tentakel', name: 'Tentakel', text: 'Zieht jemanden heran.', icon: 'faden', range: [1, 4], mult: 0.9, pull: 2, look: 'blase' }),
  skill({ id: 'klammern', name: 'Klammern', text: 'Tackert jemanden fest.', icon: 'klammer', range: [1, 3], mult: 0.95, fx: { wurzel: 1 }, look: 'wurf' }),
  skill({ id: 'duese', name: 'Düse', text: '', icon: 'wirbel', range: [1, 3], mult: 1, look: 'staub' }),
];
export const SKILLS: Record<SkillId, Skill> = Object.fromEntries(LIST.map((s) => [s.id, s]));

/** Things a unit can always do. Most come from talents and patches. */
export type Passive = 'regen' | 'dornen' | 'zange' | 'hoch' | 'weiter' | 'mampf' | 'aura' | 'stark' | 'noppen' | 'trocken' | 'wut' | 'polster' | 'konter' | 'klug' | 'kissen' | 'gleiter' | 'wach' | 'verarzten';
export interface Mod { hp?: number; atk?: number; def?: number; move?: number; jump?: number; p?: Passive[]; tune?: Record<SkillId, { mult?: number; cd?: number; push?: number; pull?: number; max?: number; heal?: number; shield?: number; radius?: number; fx?: number }> }
export interface Talent { name: string; text: string; mod: Mod }
const T = (name: string, text: string, mod: Mod): Talent => ({ name, text, mod });

/** Talents are picked at these levels and can be swapped at any time in the fort. */
export const TALENT_LEVELS = [2, 5, 8];
export const MAX_LEVEL = 15;

export interface HeroDef {
  name: string; what: string; role: string; about: string; color: string;
  hp: number; atk: number; def: number; move: number; jump?: number; fly?: boolean; swim?: boolean;
  grow: { hp: number; atk: number; def: number };
  skills: [SkillId, SkillId, SkillId, SkillId];
  talents: [Talent, Talent][];
}
export const HEROES: Record<HeroId, HeroDef> = {
  oskar: {
    name: 'Oskar', what: 'Teddybär', role: 'Beschützer', about: 'Der Älteste im Regal. Dreimal geflickt, viermal geliebt.', color: '#c98a4e',
    hp: 36, atk: 10, def: 4, move: 3, grow: { hp: 5, atk: 1.5, def: 0.7 }, skills: ['tatze', 'schubser', 'dickesfell', 'plumps'],
    talents: [
      [T('Gut gestopft', 'Erholt sich jede Runde ein wenig', { p: ['regen'] }), T('Schwere Pranke', '2 Kraft mehr', { atk: 2 })],
      [T('Langer Schubser', 'Der Bärenschubser schiebt 2 Felder weiter', { tune: { schubser: { push: 2 } } }), T('Nicht mit mir', 'Kontert mit voller Kraft', { p: ['konter'] })],
      [T('Großer Bruder', 'Freunde direkt daneben bekommen 20 % weniger Schaden', { p: ['aura'] }), T('Arschbombe', 'Plumps reicht 2 Felder weit', { tune: { plumps: { radius: 1 } } })],
    ],
  },
  lotte: {
    name: 'Lotte', what: 'Stoffpuppe', role: 'Heilerin', about: 'Hat Nadel und Faden immer dabei und eine Meinung zu allem.', color: '#e0637a',
    hp: 25, atk: 8, def: 2, move: 4, grow: { hp: 3.6, atk: 1.4, def: 0.4 }, skills: ['nadel', 'flicken', 'faden', 'naht'],
    talents: [
      [T('Doppelt genäht', 'Flicken gibt auch ein kleines Schutzpolster', { p: ['verarzten'] }), T('Spitze Nadel', '2 Kraft mehr', { atk: 2 })],
      [T('Langes Garn', 'Flicken und Fadenzug reichen 1 Feld weiter', { tune: { flicken: { max: 1 }, faden: { max: 1, pull: 1 } } }), T('Leichte Schuhe', '1 Schritt mehr', { move: 1 })],
      [T('Flinke Finger', 'Flicken geht jede Runde', { tune: { flicken: { cd: -1 } } }), T('Bunte Decke', 'Die Große Naht flickt mehr und reicht weiter', { tune: { naht: { heal: 0.5, radius: 1 } } })],
    ],
  },
  rums: {
    name: 'Rums', what: 'Plüschdino', role: 'Draufgänger', about: 'Offiziell der gefährlichste Fleischfresser im Zimmer. Isst am liebsten Kekse.', color: '#6fbf73',
    hp: 31, atk: 12, def: 2, move: 4, grow: { hp: 4.2, atk: 1.9, def: 0.4 }, skills: ['biss', 'schwanz', 'hopser', 'gebruell'],
    talents: [
      [T('Mampf', 'Wer einen Gegner erledigt, erholt sich', { p: ['mampf'] }), T('Urkraft', '2 Kraft mehr', { atk: 2 })],
      [T('Im Rausch', 'Darf nach einem Treffer, der einen Gegner erledigt, noch einmal laufen', { p: ['weiter'] }), T('Dickschädel', '7 Watte und 1 Fell mehr', { hp: 7, def: 1 })],
      [T('Wüterich', '30 % mehr Schaden, wenn weniger als die Hälfte der Watte übrig ist', { p: ['wut'] }), T('Mehr Schwung', 'Der Schwanzfeger ist stärker und geht jede Runde', { tune: { schwanz: { cd: -1, mult: 0.1 } } })],
    ],
  },
  bolle: {
    name: 'Bolle', what: 'Blechroboter', role: 'Techniker', about: 'Redet in Zahlen, denkt in Zahnrädern und mag heimlich Schlaflieder.', color: '#7fa6c9',
    hp: 27, atk: 10, def: 3, move: 3, grow: { hp: 3.8, atk: 1.7, def: 0.6 }, skills: ['funke', 'stromstoss', 'aufziehen', 'magnet'],
    talents: [
      [T('Frisch geölt', '1 Schritt mehr', { move: 1 }), T('Volle Ladung', '2 Kraft mehr', { atk: 2 })],
      [T('Langes Kabel', 'Funke reicht 1 Feld weiter, Stromstoß 2', { tune: { funke: { max: 1 }, stromstoss: { max: 2 } } }), T('Hochstapler', 'Von oben gibt es doppelten Bonus', { p: ['hoch'] })],
      [T('Ersatzschlüssel', 'Aufziehen geht 2 Runden früher wieder', { tune: { aufziehen: { cd: -2 } } }), T('Starkstrom', 'Stromstoß trifft viel härter', { tune: { stromstoss: { mult: 0.3 } } })],
    ],
  },
  luna: {
    name: 'Luna', what: 'Nachtlicht', role: 'Traumzauberin', about: 'Leuchtet seit vier Jahren jede Nacht. Nie eine Beschwerde, nie ein Dankeschön.', color: '#f4cf6a',
    hp: 23, atk: 10, def: 2, move: 3, grow: { hp: 3.4, atk: 1.8, def: 0.3 }, skills: ['mondstrahl', 'schlummer', 'sternregen', 'gutenacht'],
    talents: [
      [T('Schwebend', '1 Schritt mehr, und Pfützen und Kissen bremsen nicht', { move: 1, p: ['gleiter'] }), T('Vollmond', '2 Kraft mehr', { atk: 2 })],
      [T('Tiefschlaf', 'Schlummer geht 1 Runde früher wieder', { tune: { schlummer: { cd: -1 } } }), T('Fernlicht', 'Mondstrahl und Sternregen reichen 1 Feld weiter', { tune: { mondstrahl: { max: 1 }, sternregen: { max: 1 } } })],
      [T('Sternschnuppen', 'Sternregen trifft viel härter', { tune: { sternregen: { mult: 0.3 } } }), T('Wiegenlied', 'Gute Nacht reicht 1 Feld weiter und geht früher wieder', { tune: { gutenacht: { radius: 1, cd: -1 } } })],
    ],
  },
  quietsch: {
    name: 'Käpt’n Quietsch', what: 'Badeente', role: 'Seefahrer', about: 'Kapitän der Badewanne. Hat jede Welle überlebt, sogar den Stöpselstrudel.', color: '#ffc93c',
    hp: 28, atk: 10, def: 2, move: 4, swim: true, grow: { hp: 3.9, atk: 1.7, def: 0.5 }, skills: ['spritzer', 'blase', 'platsch', 'flut'],
    talents: [
      [T('Gummihaut', 'Erholt sich jede Runde ein wenig', { p: ['regen'] }), T('Hoher Druck', '2 Kraft mehr', { atk: 2 })],
      [T('Dicke Blasen', 'Seifenblasen halten deutlich mehr aus', { tune: { blase: { shield: 0.7 } } }), T('Wasserbombe', 'Platsch trifft viel härter', { tune: { platsch: { mult: 0.3 } } })],
      [T('Dauerblubbern', 'Seifenblase geht jede Runde', { tune: { blase: { cd: -1 } } }), T('Sturmflut', 'Die Flutwelle geht 1 Runde früher wieder und schiebt weiter', { tune: { flut: { cd: -1, push: 1 } } })],
    ],
  },
  kiri: {
    name: 'Kiri', what: 'Papierkranich', role: 'Fliegerin', about: 'Aus einem Mathezettel gefaltet. Rechnet deshalb mit allem.', color: '#f7a8c4',
    hp: 22, atk: 11, def: 1, move: 5, fly: true, grow: { hp: 3.2, atk: 1.8, def: 0.3 }, skills: ['schnitt', 'rueckenwind', 'boe', 'schwarm'],
    talents: [
      [T('Scharfe Kante', 'Die Zange gibt doppelten Bonus', { p: ['zange'] }), T('Festes Papier', '6 Watte und 1 Fell mehr', { hp: 6, def: 1 })],
      [T('Aufwind', 'Darf nach einem Treffer, der einen Gegner erledigt, noch einmal fliegen', { p: ['weiter'] }), T('Steife Brise', 'Windstoß schiebt 2 Felder weiter und trifft härter', { tune: { boe: { push: 2, mult: 0.2 } } })],
      [T('Zugvogel', 'Rückenwind geht jede Runde', { tune: { rueckenwind: { cd: -1 } } }), T('Origamischwarm', 'Tausend Kraniche geht 1 Runde früher wieder und trifft härter', { tune: { schwarm: { cd: -1, mult: 0.15 } } })],
    ],
  },
  hotte: {
    name: 'Hotte', what: 'Schaukelpferd', role: 'Reiter ohne Reiter', about: 'Ist zwanzig Jahre lang galoppiert, ohne vom Fleck zu kommen. Jetzt holt er alles nach.', color: '#b5653f',
    hp: 32, atk: 11, def: 3, move: 5, grow: { hp: 4.4, atk: 1.7, def: 0.6 }, skills: ['huf', 'anlauf', 'hinterhuf', 'ritt'],
    talents: [
      [T('Eichenholz', '2 Fell mehr', { def: 2 }), T('Neue Hufeisen', '2 Kraft mehr', { atk: 2 })],
      [T('Ausbrecher', 'Anlauf geht jede Runde', { tune: { anlauf: { cd: -1 } } }), T('Sprungpferd', 'Kommt 2 Stufen auf einmal hoch', { jump: 2, hp: 4 })],
      [T('Holzkopf', 'Kann nicht geschoben werden und kontert mit voller Kraft', { p: ['stark', 'konter'] }), T('Stampede', 'Der Wilde Ritt geht 1 Runde früher wieder und trifft härter', { tune: { ritt: { cd: -1, mult: 0.2 } } })],
    ],
  },
  schnuffel: {
    name: 'Schnuffel', what: 'Hase', role: 'Glücksbringer', about: 'Der, um den sich alles drehte. Möchte beim nächsten Mal bitte selbst mitretten.', color: '#b7c4e6',
    hp: 26, atk: 11, def: 2, move: 5, jump: 2, grow: { hp: 3.7, atk: 1.7, def: 0.4 }, skills: ['stupser', 'umarmung', 'haken', 'schlacht'],
    talents: [
      [T('Hasenfuß', '1 Schritt mehr', { move: 1 }), T('Lange Löffel', '2 Kraft mehr', { atk: 2 })],
      [T('Kuschelprofi', 'Umarmung geht jede Runde', { tune: { umarmung: { cd: -1 } } }), T('Doppelhaken', 'Hakenschlag trifft viel härter', { tune: { haken: { mult: 0.3 } } })],
      [T('Nie mehr allein', 'Freunde direkt daneben bekommen 20 % weniger Schaden', { p: ['aura'] }), T('Daunensturm', 'Kissenschlacht geht 1 Runde früher wieder und trifft härter', { tune: { schlacht: { cd: -1, mult: 0.2 } } })],
    ],
  },
};
export const HERO_ORDER = Object.keys(HEROES) as HeroId[];

/* ---------------------------------------------------------------- patches */

export interface Patch { name: string; text: string; cost: number; mod: Mod; color: string; /** Mission that puts it on the shelf. */ from: number }
export const PATCHES: Record<string, Patch> = {
  herz: { name: 'Herzflicken', text: '8 Watte mehr', cost: 3, mod: { hp: 8 }, color: '#e8566f', from: 1 },
  leder: { name: 'Lederflicken', text: '2 Fell mehr', cost: 4, mod: { def: 2 }, color: '#a9703f', from: 1 },
  cord: { name: 'Cordflicken', text: '2 Kraft mehr', cost: 4, mod: { atk: 2 }, color: '#d08a2e', from: 2 },
  polster: { name: 'Kissenflicken', text: 'Beginnt jeden Kampf mit einem Schutzpolster', cost: 3, mod: { p: ['polster'] }, color: '#8fb6e8', from: 3 },
  klee: { name: 'Kleeflicken', text: 'Lernt 30 % schneller', cost: 3, mod: { p: ['klug'] }, color: '#69b45e', from: 3 },
  gummi: { name: 'Gummiflicken', text: 'Pfützen bremsen nicht, und nichts macht nass', cost: 3, mod: { p: ['trocken'] }, color: '#4fb7b0', from: 5 },
  noppen: { name: 'Noppenflicken', text: 'Spitze Bausteine tun nicht weh, und niemand schiebt dich', cost: 4, mod: { p: ['noppen', 'stark'] }, color: '#7a6fd0', from: 6 },
  feder: { name: 'Federflicken', text: '1 Schritt mehr', cost: 6, mod: { move: 1 }, color: '#f3e3c0', from: 7 },
  kaktus: { name: 'Kaktusflicken', text: 'Wer von nah angreift, piekst sich', cost: 5, mod: { p: ['dornen'] }, color: '#4f9a5a', from: 8 },
  frosch: { name: 'Froschflicken', text: 'Klettert 2 Stufen auf einmal, 4 Watte mehr', cost: 4, mod: { jump: 2, hp: 4 }, color: '#8fce4e', from: 9 },
  zange: { name: 'Karoflicken', text: 'Die Zange gibt doppelten Bonus', cost: 5, mod: { p: ['zange'] }, color: '#d9534f', from: 11 },
  mond: { name: 'Mondflicken', text: 'Erholt sich jede Runde ein wenig', cost: 6, mod: { p: ['regen'] }, color: '#f2cb5c', from: 12 },
  wach: { name: 'Kaffeeflicken', text: 'Klebt nie fest, schläft nie ein, 4 Watte mehr', cost: 5, mod: { p: ['wach'], hp: 4 }, color: '#6d4a3a', from: 14 },
  gold: { name: 'Goldflicken', text: '2 Kraft, 1 Fell und 6 Watte mehr', cost: 10, mod: { atk: 2, def: 1, hp: 6 }, color: '#ffcf3f', from: 16 },
};
export const PATCH_ORDER = Object.keys(PATCHES);
/** The second patch fits from this level on. */
export const SECOND_PATCH = 6;

/* ------------------------------------------------------------------ foes */

export interface FoeDef {
  name: string; about: string;
  hp: number; atk: number; def: number; move: number; jump?: number; fly?: boolean; size?: 2;
  grow: { hp: number; atk: number; def: number };
  skills: SkillId[]; boss?: boolean; p?: Passive[]; xp?: number;
}
export const FOES: Record<FoeId, FoeDef> = {
  wollmaus: { name: 'Wollmaus', about: 'Klein, grau, überall. Kommt selten allein.', hp: 18, atk: 9, def: 0, move: 4, grow: { hp: 3.2, atk: 1.53, def: 0.25 }, skills: ['knabbern'] },
  socke: { name: 'Einzelsocke', about: 'Sucht seit Jahren ihre zweite Hälfte und zieht dabei alles zu sich.', hp: 22, atk: 10, def: 1, move: 4, grow: { hp: 3.7, atk: 1.58, def: 0.35 }, skills: ['knabbern', 'schnapp'] },
  stift: { name: 'Stiftling', about: 'Wirft Minen aus sicherer Entfernung. Von nah ist er wehrlos.', hp: 15, atk: 10, def: 0, move: 3, grow: { hp: 2.8, atk: 1.69, def: 0.2 }, skills: ['spitze'] },
  motte: { name: 'Kleidermotte', about: 'Fliegt über alles hinweg und frisst Löcher. Fell hilft dagegen nicht.', hp: 15, atk: 8, def: 0, move: 5, fly: true, grow: { hp: 2.8, atk: 1.24, def: 0.2 }, skills: ['loch'] },
  klammer: { name: 'Klammerkrebs', about: 'Harte Schale. Was er zwickt, das hält er fest. Magie und Bausteine helfen.', hp: 24, atk: 11, def: 5, move: 3, grow: { hp: 3.6, atk: 1.64, def: 0.65 }, skills: ['zwicken'] },
  spinne: { name: 'Knopfspinne', about: 'Klettert überall hin und klebt dich fest.', hp: 20, atk: 10, def: 1, move: 4, jump: 2, grow: { hp: 3.2, atk: 1.53, def: 0.35 }, skills: ['netz'] },
  geist: { name: 'Staubgeist', about: 'Flickt andere Staubwesen. Am besten zuerst wegpusten.', hp: 20, atk: 9, def: 1, move: 3, fly: true, grow: { hp: 3.2, atk: 1.47, def: 0.3 }, skills: ['pusten', 'huellen'] },
  kreisel: { name: 'Brummkreisel', about: 'Dreht sich, rempelt und schiebt. Am Rand sehr unangenehm.', hp: 21, atk: 10, def: 2, move: 5, grow: { hp: 3.4, atk: 1.58, def: 0.4 }, skills: ['rempeln'] },
  brocken: { name: 'Staubbrocken', about: 'Zerfällt in zwei Wollmäuse, wenn man ihn besiegt.', hp: 40, atk: 13, def: 2, move: 2, grow: { hp: 5.5, atk: 1.81, def: 0.4 }, skills: ['wumms'], p: ['stark'], xp: 1.5 },
  wecker: { name: 'Rappel, der Wecker', about: 'Klingelt jede dritte Runde. Dann besser nicht danebenstehen.', hp: 110, atk: 13, def: 2, move: 2, grow: { hp: 16.8, atk: 1.81, def: 0.4 }, skills: ['zeiger'], boss: true, p: ['stark'], xp: 4 },
  fussel: { name: 'Königin Fussel', about: 'Macht aus Staub neue Wollmäuse und frisst sie wieder auf, um sich zu erholen.', hp: 150, atk: 12, def: 2, move: 0, size: 2, grow: { hp: 19.2, atk: 1.64, def: 0.4 }, skills: ['haarballen'], boss: true, p: ['stark'], xp: 4 },
  krake: { name: 'Stöpsel, der Krake', about: 'Haut mit den Armen ganze Reihen platt. Das Wasser leitet Strom.', hp: 165, atk: 12, def: 2, move: 0, size: 2, grow: { hp: 21.6, atk: 1.64, def: 0.4 }, skills: ['tentakel'], boss: true, p: ['stark'], xp: 4 },
  tacker: { name: 'General Tacker', about: 'Stürmt geradeaus. Rammt er ins Leere, klemmt er und ist kurz hilflos.', hp: 130, atk: 13, def: 6, move: 3, grow: { hp: 18, atk: 1.64, def: 0.5 }, skills: ['klammern'], boss: true, p: ['stark'], xp: 4 },
  sauger: { name: 'Der Staubsauger', about: 'Saugt alles an. Solange der Stecker steckt, prallt fast alles an ihm ab.', hp: 170, atk: 13, def: 2, move: 0, size: 2, grow: { hp: 24, atk: 1.58, def: 0.4 }, skills: ['duese'], boss: true, p: ['stark'], xp: 5 },
  stecker: { name: 'Stecker', about: 'Zieh ihn raus, dann ist erst mal Ruhe.', hp: 20, atk: 0, def: 0, move: 0, grow: { hp: 3.6, atk: 0, def: 0.2 }, skills: [], p: ['stark'] },
};
export const FOE_ORDER = Object.keys(FOES) as FoeId[];
export const ALLIES: Record<AllyId, { name: string; hp: number; def: number; grow: { hp: number; def: number } }> = {
  spieluhr: { name: 'Spieluhr', hp: 48, def: 3, grow: { hp: 11, def: 0.7 } },
  zug: { name: 'Holzeisenbahn', hp: 40, def: 3, grow: { hp: 6, def: 0.5 } },
};
export const isHero = (k: Kind): k is HeroId => k in HEROES;
export const isFoe = (k: Kind): k is FoeId => k in FOES;
export const nameOf = (k: Kind) => (isHero(k) ? HEROES[k].name : isFoe(k) ? FOES[k].name : ALLIES[k].name);

/* --------------------------------------------------------------- terrain */

export type Tile = 'boden' | 'kissen' | 'pfuetze' | 'spitz' | 'wand' | 'turm' | 'leer' | 'ziel' | 'schalter' | 'gleis';
export type Item = 'keks' | 'knopf' | 'batterie' | 'puzzle';
export const TILES: Record<Tile, { name: string; text: string }> = {
  boden: { name: 'Boden', text: 'Nichts Besonderes' },
  kissen: { name: 'Kissen', text: 'Bremst, aber fängt 30 % Schaden ab' },
  pfuetze: { name: 'Pfütze', text: 'Bremst und macht nass. Strom tut hier 50 % mehr weh' },
  spitz: { name: 'Spitze Bausteine', text: 'Autsch! Kosten Watte beim Drauftreten' },
  wand: { name: 'Hindernis', text: 'Hier geht es nicht durch' },
  turm: { name: 'Klötzchenturm', text: 'Greif ihn an, dann kippt er von dir weg und trifft 2 Felder' },
  leer: { name: 'Abgrund', text: 'Wer hier hinunterfällt, ist weg. Freunde klettern verletzt zurück' },
  ziel: { name: 'Ausgang', text: 'Hier geht es weiter' },
  schalter: { name: 'Stöpsel', text: 'Hier muss jemand stehen bleiben' },
  gleis: { name: 'Gleis', text: 'Hier fährt die Eisenbahn' },
};
export const HEIGHTS = ['', 'Bücherstapel', 'Hoher Bücherstapel'];
export const ITEMS: Record<Item, string> = { keks: 'Keks', knopf: 'Knopf', batterie: 'Batterie', puzzle: 'Puzzleteil' };
