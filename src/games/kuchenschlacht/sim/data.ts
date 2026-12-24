/** Every number of the game. Sizes are game pixels, times are seconds. */
export const TILE = 24, COLS = 9, ROWS = 13;
export const SLICES = 10;

export type Taste = 'suess' | 'salzig' | 'scharf';
export const TASTES: Record<Taste, { name: string; color: string }> = {
  suess: { name: 'Süß', color: '#ff8fb3' },
  salzig: { name: 'Salzig', color: '#ffd27a' },
  scharf: { name: 'Scharf', color: '#ff7a4d' },
};
/** A favourite dish fills guests faster, a disliked one slower. */
export const LIKES = 1.5, HATES = 0.5;
/** Hot food sticks to honeyed guests, salty food cracks on frozen ones. */
export const COMBO = 1.35;

/* ------------------------------------------------ kitchen */
export type TowerId = 'toaster' | 'honig' | 'muffin' | 'pfeffer' | 'eis' | 'tee' | 'nuss' | 'dose' | 'popcorn' | 'pudding';
export interface Level {
  cost: number; range: number;
  /** Per hit, or per second for honey and tea. */
  dmg: number;
  /** Seconds between two servings. 0 means all the time. */
  cd: number;
  splash?: number;
  /** Fraction of speed taken away. */
  slow?: number;
  /** How many times the damage a steady stream grows to. */
  ramp?: number;
  /** Extra guests a stream jumps to. */
  chain?: number;
  /** Burning per second, for three seconds. */
  burn?: number;
  /** Pixels a sneeze pushes guests back. */
  push?: number;
  /** Seconds a guest is stuck. */
  hold?: number;
  /** Cherries that fly out of a burst. */
  cherries?: number;
  /** Extra damage guests with cream on them take. */
  cream?: number;
  /** Multiplier against slowed or frozen guests. */
  brittle?: number;
  crit?: number;
  /** Bites a pudding on the road can take, and seconds until it has set again. */
  bites?: number; again?: number;
  /** Seconds its food keeps guests sticky. */
  glue?: number;
  /** Servings until a show starts that everybody stops to watch. */
  show?: number;
  /** Armour a hit removes for good. */
  crack?: number;
  pierce?: boolean;
  /** Coins after every wave. */
  coins?: number;
  /** Damage and speed for neighbours. */
  boost?: number; haste?: number;
}
export interface Branch { name: string; text: string; levels: [Level, Level] }
export interface TowerDef {
  name: string; text: string; taste: Taste | null; air: boolean; ground: boolean;
  /** Shell does not help against it. */
  pure?: boolean;
  near?: number;
  /** Stands on the road instead of beside it. */
  road?: boolean;
  levels: [Level, Level, Level]; paths: [Branch, Branch];
}
export const TOWERS: Record<TowerId, TowerDef> = {
  toaster: {
    name: 'Toaster', text: 'Wirft flott Toast auf einzelne Gäste, auch in der Luft.', taste: 'salzig', air: true, ground: true,
    levels: [{ cost: 60, range: 62, dmg: 10, cd: 0.8 }, { cost: 50, range: 66, dmg: 17, cd: 0.75 }, { cost: 85, range: 70, dmg: 28, cd: 0.7 }],
    paths: [
      { name: 'Toastgewitter', text: 'Vier Schlitze, Dauerfeuer. Stark gegen Schwärme.', levels: [{ cost: 170, range: 74, dmg: 21, cd: 0.24 }, { cost: 210, range: 78, dmg: 33, cd: 0.21 }] },
      { name: 'Waffelschleuder', text: 'Waffeln fliegen weit und durch alle hindurch.', levels: [{ cost: 180, range: 104, dmg: 78, cd: 1.15, pierce: true }, { cost: 220, range: 112, dmg: 130, cd: 1.05, pierce: true }] },
    ],
  },
  honig: {
    name: 'Honigtopf', text: 'Bekleckert den Weg. Wer durchläuft, klebt fest und wird langsam.', taste: 'suess', air: false, ground: true, pure: true,
    levels: [{ cost: 70, range: 42, dmg: 3, cd: 0, slow: 0.36 }, { cost: 55, range: 46, dmg: 6, cd: 0, slow: 0.44 }, { cost: 80, range: 50, dmg: 10, cd: 0, slow: 0.5 }],
    paths: [
      { name: 'Karamellkessel', text: 'Blubbernd heißes Karamell sättigt alle, die drinstehen.', levels: [{ cost: 160, range: 54, dmg: 27, cd: 0, slow: 0.52 }, { cost: 200, range: 58, dmg: 46, cd: 0, slow: 0.55 }] },
      { name: 'Zuckerwatte', text: 'Wickelt den stärksten Gast komplett ein, auch Flieger.', levels: [{ cost: 150, range: 60, dmg: 10, cd: 3.6, slow: 0.52, hold: 1.7 }, { cost: 190, range: 66, dmg: 14, cd: 3, slow: 0.56, hold: 2.2 }] },
    ],
  },
  muffin: {
    name: 'Muffinmörser', text: 'Schießt Muffins im hohen Bogen. Trifft ganze Gruppen am Boden.', taste: 'suess', air: false, ground: true, near: 26,
    levels: [{ cost: 100, range: 92, dmg: 24, cd: 2.3, splash: 22 }, { cost: 85, range: 98, dmg: 42, cd: 2.2, splash: 24 }, { cost: 130, range: 104, dmg: 72, cd: 2.1, splash: 26 }],
    paths: [
      { name: 'Kirschbombe', text: 'Beim Platzen fliegen Kirschen in alle Richtungen.', levels: [{ cost: 230, range: 108, dmg: 100, cd: 2, splash: 28, cherries: 4 }, { cost: 270, range: 112, dmg: 150, cd: 1.9, splash: 30, cherries: 6 }] },
      { name: 'Sahnetorte', text: 'Eingesahnte Gäste werden von allem schneller satt.', levels: [{ cost: 220, range: 112, dmg: 92, cd: 2.2, splash: 32, cream: 0.3, slow: 0.25 }, { cost: 260, range: 118, dmg: 140, cd: 2.1, splash: 36, cream: 0.45, slow: 0.3 }] },
    ],
  },
  pfeffer: {
    name: 'Pfeffermühle', text: 'Pustet Pfeffer rundherum. Trifft alles in der Nähe, Panzer egal.', taste: 'scharf', air: true, ground: true, pure: true,
    levels: [{ cost: 85, range: 40, dmg: 10, cd: 1.05 }, { cost: 75, range: 43, dmg: 18, cd: 1 }, { cost: 115, range: 46, dmg: 30, cd: 0.95 }],
    paths: [
      { name: 'Chilimühle', text: 'Setzt Zungen in Brand. Das brennt noch lange nach.', levels: [{ cost: 200, range: 50, dmg: 36, cd: 0.95, burn: 20 }, { cost: 240, range: 54, dmg: 52, cd: 0.9, burn: 36 }] },
      { name: 'Niespulver', text: 'Hatschi! Jede dritte Wolke niest alle ein Stück zurück.', levels: [{ cost: 190, range: 50, dmg: 40, cd: 0.95, push: 26 }, { cost: 230, range: 54, dmg: 62, cd: 0.9, push: 36 }] },
    ],
  },
  eis: {
    name: 'Eismaschine', text: 'Kühlt einzelne Gäste ab. Nach fünf Kugeln frieren sie ein.', taste: 'suess', air: true, ground: true,
    levels: [{ cost: 90, range: 62, dmg: 8, cd: 0.85, slow: 0.3 }, { cost: 70, range: 66, dmg: 14, cd: 0.8, slow: 0.35 }, { cost: 105, range: 70, dmg: 24, cd: 0.75, slow: 0.4 }],
    paths: [
      { name: 'Eissturm', text: 'Friert mit einem Schlag alle in der Nähe ein.', levels: [{ cost: 200, range: 58, dmg: 55, cd: 3.6, slow: 0.45, hold: 1.1 }, { cost: 240, range: 64, dmg: 90, cd: 3.2, slow: 0.5, hold: 1.4 }] },
      { name: 'Zapfenwerfer', text: 'Eiszapfen treffen gekühlte und klebrige Gäste dreifach.', levels: [{ cost: 190, range: 84, dmg: 38, cd: 0.95, slow: 0.35, brittle: 3 }, { cost: 230, range: 90, dmg: 62, cd: 0.9, slow: 0.4, brittle: 3 }] },
    ],
  },
  tee: {
    name: 'Teekanne', text: 'Ein heißer Strahl, der auf demselben Gast immer stärker wird.', taste: 'scharf', air: true, ground: true, pure: true,
    levels: [{ cost: 120, range: 56, dmg: 15, cd: 0, ramp: 2.5 }, { cost: 100, range: 60, dmg: 26, cd: 0, ramp: 2.5 }, { cost: 150, range: 64, dmg: 42, cd: 0, ramp: 2.5 }],
    paths: [
      { name: 'Samowar', text: 'Der Strahl wird bis zu sechsmal so stark. Bossschreck.', levels: [{ cost: 260, range: 68, dmg: 50, cd: 0, ramp: 5 }, { cost: 300, range: 72, dmg: 74, cd: 0, ramp: 6 }] },
      { name: 'Kakaokanne', text: 'Der Strahl hüpft auf weitere Gäste über.', levels: [{ cost: 240, range: 66, dmg: 48, cd: 0, ramp: 2.5, chain: 3 }, { cost: 280, range: 70, dmg: 72, cd: 0, ramp: 2.5, chain: 5 }] },
    ],
  },
  nuss: {
    name: 'Nussknacker', text: 'Selten, aber wuchtig und weit. Nimmt sich den Stärksten vor.', taste: 'salzig', air: true, ground: true,
    levels: [{ cost: 140, range: 116, dmg: 85, cd: 3 }, { cost: 115, range: 124, dmg: 150, cd: 2.9 }, { cost: 170, range: 132, dmg: 250, cd: 2.8 }],
    paths: [
      { name: 'Walnusskracher', text: 'Jeder dritte Schuss trifft mit dreifacher Wucht.', levels: [{ cost: 280, range: 142, dmg: 330, cd: 2.7, crit: 3 }, { cost: 330, range: 152, dmg: 500, cd: 2.6, crit: 3 }] },
      { name: 'Schalenbrecher', text: 'Schießt doppelt so oft und zerbricht Panzer für immer.', levels: [{ cost: 260, range: 134, dmg: 210, cd: 1.35, crack: 12 }, { cost: 310, range: 142, dmg: 320, cd: 1.25, crack: 24 }] },
    ],
  },
  dose: {
    name: 'Keksdose', text: 'Wirft nichts. Macht Nachbarn stärker und bringt Taler pro Welle.', taste: null, air: false, ground: false,
    levels: [{ cost: 90, range: 38, dmg: 0, cd: 0, coins: 12, boost: 0.1 }, { cost: 80, range: 38, dmg: 0, cd: 0, coins: 20, boost: 0.15 }, { cost: 110, range: 40, dmg: 0, cd: 0, coins: 30, boost: 0.2 }],
    paths: [
      { name: 'Sparschwein', text: 'Sammelt richtig viele Taler.', levels: [{ cost: 160, range: 40, dmg: 0, cd: 0, coins: 75, boost: 0.2 }, { cost: 200, range: 40, dmg: 0, cd: 0, coins: 130, boost: 0.2 }] },
      { name: 'Omas Kochbuch', text: 'Nachbarn servieren stärker und schneller.', levels: [{ cost: 200, range: 44, dmg: 0, cd: 0, coins: 30, boost: 0.32, haste: 0.12 }, { cost: 250, range: 52, dmg: 0, cd: 0, coins: 30, boost: 0.45, haste: 0.2 }] },
    ],
  },
  pudding: {
    name: 'Wackelpudding', text: 'Steht mitten auf dem Weg. Alle bleiben stehen und naschen, bis er leer ist.', taste: 'suess', air: false, ground: true, pure: true, road: true,
    levels: [{ cost: 80, range: 15, dmg: 12, cd: 0, bites: 20, again: 12 }, { cost: 70, range: 15, dmg: 22, cd: 0, bites: 32, again: 11.5 }, { cost: 110, range: 15, dmg: 35, cd: 0, bites: 48, again: 11 }],
    paths: [
      { name: 'Trampolinpudding', text: 'Boing! Wirft alle Nascher regelmäßig ein gutes Stück zurück.', levels: [{ cost: 200, range: 18, dmg: 44, cd: 3.2, bites: 60, again: 10, push: 44 }, { cost: 240, range: 20, dmg: 66, cd: 2.7, bites: 84, again: 10, push: 58 }] },
      { name: 'Puddingburg', text: 'Riesig und mit Sahne. Wer nascht, wird von allem schneller satt.', levels: [{ cost: 190, range: 18, dmg: 52, cd: 0, bites: 110, again: 13, cream: 0.25 }, { cost: 230, range: 20, dmg: 80, cd: 0, bites: 180, again: 12, cream: 0.4 }] },
    ],
  },
  popcorn: {
    name: 'Popcornmaschine', text: 'Ploppt wild auf alle in der Nähe. Je mehr Gäste, desto schneller.', taste: 'salzig', air: true, ground: true,
    levels: [{ cost: 110, range: 54, dmg: 10, cd: 0.62 }, { cost: 90, range: 58, dmg: 17, cd: 0.58 }, { cost: 135, range: 62, dmg: 27, cd: 0.54 }],
    paths: [
      { name: 'Karamellpopcorn', text: 'Klebt fest. Macht langsam und bereitet Scharfes vor, auch bei Fliegern.', levels: [{ cost: 220, range: 66, dmg: 33, cd: 0.46, slow: 0.3, glue: 1.8 }, { cost: 260, range: 70, dmg: 50, cd: 0.42, slow: 0.4, glue: 2.2 }] },
      { name: 'Kinosaal', text: 'Nach vielen Tüten beginnt der Film. Alle bleiben stehen und schauen zu.', levels: [{ cost: 230, range: 66, dmg: 36, cd: 0.48, show: 16, hold: 1.3 }, { cost: 270, range: 72, dmg: 56, cd: 0.44, show: 14, hold: 1.7 }] },
    ],
  },
};
export const TOWER_ORDER: TowerId[] = ['toaster', 'honig', 'muffin', 'pfeffer', 'eis', 'dose', 'tee', 'nuss', 'pudding', 'popcorn'];
/** More puddings than this would simply close the road. */
export const PUDDINGS = 3;
export const SELL = 0.75;
export type Aim = 'vorn' | 'stark' | 'hinten';
export const AIMS: Record<Aim, string> = { vorn: 'Vorderste', stark: 'Stärkste', hinten: 'Hinterste' };

/* ------------------------------------------------ guests */
export type GuestId =
  | 'ameise' | 'kaefer' | 'schnecke' | 'wespe' | 'maus' | 'raupe' | 'falter' | 'krebs' | 'moewe' | 'frosch'
  | 'igel' | 'waschbaer' | 'fledermaus' | 'pinguin' | 'elch' | 'dachs' | 'krebsbaron' | 'langfinger' | 'brummbaer'
  | 'hamster' | 'ente' | 'kueken' | 'gespenst' | 'koenigin';
export interface GuestDef {
  name: string; line: string;
  hunger: number; speed: number; coins: number;
  shell?: number; air?: boolean; boss?: boolean;
  /** Slices of cake it can carry. */
  carries: number;
  likes?: Taste; hates?: Taste;
  /** Seconds between two of them in a group. */
  gap: number;
  /** Body radius; also places the bar. */
  r: number; h: number;
  /** Ignores honey or cold. */
  slick?: boolean; warm?: boolean;
  trick?: string;
}
export const GUESTS: Record<GuestId, GuestDef> = {
  ameise: { name: 'Ameise', line: 'Kommt nie allein. Nimmt auch Krümel.', hunger: 24, speed: 27, coins: 4, carries: 1, gap: 0.85, r: 7, h: 15 },
  kaefer: { name: 'Marienkäfer', line: 'Sein Panzer hält kleine Happen ab.', hunger: 52, speed: 22, coins: 7, shell: 6, carries: 1, likes: 'scharf', gap: 1.3, r: 8, h: 16, trick: 'Panzer schwächt jeden Treffer ab. Schweres oder Scharfes hilft.' },
  schnecke: { name: 'Schnecke', line: 'Hat Zeit. Und großen Hunger.', hunger: 150, speed: 13, coins: 11, carries: 1, likes: 'salzig', hates: 'suess', gap: 2.4, r: 9, h: 18, slick: true, trick: 'Rutscht über Honig einfach drüber.' },
  wespe: { name: 'Wespe', line: 'Riecht Kuchen aus drei Gärten Entfernung.', hunger: 36, speed: 32, coins: 6, air: true, carries: 1, likes: 'suess', gap: 1.1, r: 7, h: 26, trick: 'Fliegt geradewegs zur Torte.' },
  maus: { name: 'Maus', line: 'Husch, und weg ist das Stück.', hunger: 44, speed: 48, coins: 6, carries: 1, likes: 'salzig', gap: 0.9, r: 7, h: 15 },
  raupe: { name: 'Raupe', line: 'Ist sie satt, hat sie noch eine Überraschung.', hunger: 88, speed: 18, coins: 6, carries: 1, likes: 'suess', hates: 'scharf', gap: 1.9, r: 8, h: 14, trick: 'Wird satt zum Falter und fliegt weiter.' },
  falter: { name: 'Falter', line: 'Eben noch Raupe, jetzt schon wieder hungrig.', hunger: 46, speed: 30, coins: 5, air: true, carries: 1, likes: 'suess', gap: 1, r: 7, h: 26 },
  krebs: { name: 'Krebs', line: 'Läuft seitwärts, aber zielstrebig.', hunger: 105, speed: 21, coins: 10, shell: 12, carries: 1, likes: 'scharf', hates: 'suess', gap: 1.8, r: 10, h: 15, trick: 'Hält seine Scheren auch über Nachbarn: Panzer für alle.' },
  moewe: { name: 'Möwe', line: 'Meins! Meins! Meins!', hunger: 135, speed: 27, coins: 13, air: true, carries: 2, likes: 'salzig', gap: 2, r: 10, h: 30, trick: 'Fliegt und schleppt zwei Stücke.' },
  frosch: { name: 'Frosch', line: 'Ein Satz, und schon halb am Buffet.', hunger: 92, speed: 27, coins: 9, carries: 1, likes: 'scharf', gap: 1.5, r: 8, h: 16, trick: 'Springt in großen Sätzen über Honig hinweg.' },
  igel: { name: 'Igel', line: 'Rollt sich ein, wenn es ungemütlich wird.', hunger: 170, speed: 21, coins: 13, shell: 5, carries: 1, likes: 'suess', hates: 'salzig', gap: 2, r: 9, h: 16, trick: 'Halb satt rollt er sich ein: fast unverwundbar und schnell.' },
  waschbaer: { name: 'Waschbär', line: 'Trägt die Maske nicht zum Spaß.', hunger: 230, speed: 25, coins: 17, carries: 2, likes: 'suess', gap: 2.4, r: 10, h: 22, trick: 'Zieht im Vorbeigehen Stecker: Das Gerät steht kurz still.' },
  fledermaus: { name: 'Fledermaus', line: 'Hängt gern ab. Am liebsten am Kuchen.', hunger: 75, speed: 38, coins: 8, air: true, carries: 1, likes: 'suess', hates: 'scharf', gap: 1, r: 8, h: 28, trick: 'Weicht jedem vierten Wurf aus.' },
  pinguin: { name: 'Pinguin', line: 'Bauch voraus Richtung Dessert.', hunger: 145, speed: 24, coins: 11, carries: 1, likes: 'salzig', gap: 1.6, r: 8, h: 19, warm: true, trick: 'Rutscht auf geraden Strecken immer schneller. Frieren kennt er nicht.' },
  elch: { name: 'Elch', line: 'Passt kaum auf den Weg.', hunger: 620, speed: 16, coins: 34, shell: 8, carries: 3, likes: 'scharf', gap: 4, r: 13, h: 32, trick: 'Riesig, gepanzert, trägt drei Stücke.' },
  dachs: { name: 'Dachs Dieter', line: 'Dieter gräbt sich zum Buffet.', hunger: 1500, speed: 13, coins: 120, shell: 4, boss: true, carries: 4, likes: 'suess', gap: 6, r: 14, h: 30, trick: 'Gräbt sich ein und taucht weiter vorn wieder auf.' },
  krebsbaron: { name: 'Baron von Zwack', line: 'Von altem Schalenadel.', hunger: 3000, speed: 12, coins: 160, shell: 16, boss: true, carries: 4, likes: 'scharf', gap: 6, r: 15, h: 28, trick: 'Geht hinter seinen Scheren in Deckung. Dann hilft nur dranbleiben.' },
  langfinger: { name: 'Graf Langfinger', line: 'Ein Gentleman. Mit Ihrem Kuchen.', hunger: 4600, speed: 15, coins: 200, boss: true, carries: 5, likes: 'suess', gap: 6, r: 14, h: 32, trick: 'Legt mit Rauch ganze Küchenecken lahm und ruft Mäuse.' },
  brummbaer: { name: 'Brummbär', line: 'Eigentlich wollte er nur Winterschlaf halten.', hunger: 8200, speed: 12, coins: 300, shell: 10, boss: true, warm: true, carries: 6, gap: 6, r: 17, h: 38, trick: 'Brüllt, wenn er wütend wird, und wird immer schneller. Honig liebt er sehr.' },
  hamster: { name: 'Hamster', line: 'Nur ein Stück. Pro Backe. Und eins für später.', hunger: 185, speed: 30, coins: 14, carries: 3, likes: 'salzig', gap: 1.8, r: 9, h: 17, trick: 'Stopft drei Stücke in die Backen. Damit läuft er nur noch halb so schnell.' },
  ente: { name: 'Mama Ente', line: 'Der Nachwuchs muss ja auch was essen.', hunger: 340, speed: 19, coins: 16, carries: 1, likes: 'scharf', gap: 5, r: 10, h: 21, slick: true, trick: 'Hat vier Küken dabei. Solange sie da ist, naschen die Küken kaum. Honig perlt an ihr ab.' },
  kueken: { name: 'Küken', line: 'Piep.', hunger: 38, speed: 20, coins: 3, carries: 1, likes: 'suess', gap: 0.5, r: 5, h: 11, trick: 'Ist Mama satt, rennt es vor Schreck los.' },
  gespenst: { name: 'Tischtuchgespenst', line: 'Unter dem Tuch ist bestimmt nur jemand Hungriges.', hunger: 210, speed: 20, coins: 15, carries: 1, likes: 'scharf', hates: 'salzig', gap: 2.2, r: 9, h: 20, slick: true, trick: 'Wird immer wieder unsichtbar. Dann findet es kein Gerät, nur Explosionen und Pudding treffen.' },
  koenigin: { name: 'Königin Krümela', line: 'Man reiche Ihrer Majestät den Kuchen. Den ganzen.', hunger: 9800, speed: 11, coins: 400, shell: 8, boss: true, carries: 8, likes: 'salzig', gap: 6, r: 17, h: 36, trick: 'Ruft Leibwachen herbei. Bei jedem Drittel Hunger lässt sie ihr ganzes Volk rennen.' },
};

/* ------------------------------------------------ helpers with a cooldown */
export type SpellId = 'pfannkuchen' | 'kaffee' | 'glocke';
export const SPELLS: Record<SpellId, { name: string; text: string; cd: number; time: number; r: number }> = {
  pfannkuchen: { name: 'Riesenpfannkuchen', text: 'Tippe auf den Weg: Platsch!', cd: 32, time: 0.55, r: 36 },
  kaffee: { name: 'Kaffeepause', text: 'Alle Geräte arbeiten 8 Sekunden doppelt so schnell.', cd: 60, time: 8, r: 0 },
  glocke: { name: 'Kuchenglocke', text: '9 Sekunden lang kommt niemand an die Torte.', cd: 75, time: 9, r: 0 },
};
export const SPELL_ORDER: SpellId[] = ['pfannkuchen', 'kaffee', 'glocke'];

/* ------------------------------------------------ recipe book: lasting upgrades for stars */
export interface Mods { dmg?: number; speed?: number; range?: number; cost?: number; splash?: number; slow?: number; coins?: number; boost?: number; start?: number; spells?: number; sell?: number; cake?: number; pancake?: number; bites?: number; again?: number }
export type BookId = TowerId | 'kueche' | 'koch';
export const RECIPE_COSTS = [1, 2, 2, 3];
export const BOOK: Record<BookId, { text: string; mods: Mods }[]> = {
  toaster: [{ text: 'Toast sättigt 12 % mehr', mods: { dmg: 0.12 } }, { text: 'Toaster und Ausbau 10 % billiger', mods: { cost: -0.1 } }, { text: '10 % mehr Reichweite', mods: { range: 0.1 } }, { text: '15 % schneller', mods: { speed: 0.15 } }],
  honig: [{ text: '10 % mehr Reichweite', mods: { range: 0.1 } }, { text: 'Honig klebt stärker', mods: { slow: 0.05 } }, { text: 'Honigtopf und Ausbau 15 % billiger', mods: { cost: -0.15 } }, { text: 'Honig sättigt 40 % mehr', mods: { dmg: 0.4 } }],
  muffin: [{ text: 'Muffins platzen 12 % weiter', mods: { splash: 0.12 } }, { text: 'Muffins sättigen 12 % mehr', mods: { dmg: 0.12 } }, { text: 'Mörser und Ausbau 10 % billiger', mods: { cost: -0.1 } }, { text: '15 % schneller', mods: { speed: 0.15 } }],
  pfeffer: [{ text: 'Pfeffer sättigt 12 % mehr', mods: { dmg: 0.12 } }, { text: '8 % mehr Reichweite', mods: { range: 0.08 } }, { text: 'Mühle und Ausbau 10 % billiger', mods: { cost: -0.1 } }, { text: '15 % schneller', mods: { speed: 0.15 } }],
  eis: [{ text: '10 % mehr Reichweite', mods: { range: 0.1 } }, { text: 'Eis kühlt stärker', mods: { slow: 0.06 } }, { text: 'Eis sättigt 20 % mehr', mods: { dmg: 0.2 } }, { text: '15 % schneller', mods: { speed: 0.15 } }],
  dose: [{ text: 'Dose und Ausbau 10 % billiger', mods: { cost: -0.1 } }, { text: '20 % mehr Taler', mods: { coins: 0.2 } }, { text: 'Nachbarn nochmal 4 % stärker', mods: { boost: 0.04 } }, { text: '25 % mehr Taler', mods: { coins: 0.25 } }],
  tee: [{ text: 'Tee sättigt 10 % mehr', mods: { dmg: 0.1 } }, { text: '10 % mehr Reichweite', mods: { range: 0.1 } }, { text: 'Kanne und Ausbau 10 % billiger', mods: { cost: -0.1 } }, { text: 'Tee sättigt 15 % mehr', mods: { dmg: 0.15 } }],
  nuss: [{ text: 'Nüsse sättigen 12 % mehr', mods: { dmg: 0.12 } }, { text: 'Knacker und Ausbau 10 % billiger', mods: { cost: -0.1 } }, { text: '12 % schneller', mods: { speed: 0.12 } }, { text: 'Nüsse sättigen 15 % mehr', mods: { dmg: 0.15 } }],
  pudding: [{ text: 'Pudding hält 25 % mehr Bissen aus', mods: { bites: 0.25 } }, { text: 'Pudding und Ausbau 10 % billiger', mods: { cost: -0.1 } }, { text: 'Pudding sättigt 25 % mehr', mods: { dmg: 0.25 } }, { text: 'Steht 30 % schneller wieder', mods: { again: 0.3 } }],
  popcorn: [{ text: 'Popcorn sättigt 12 % mehr', mods: { dmg: 0.12 } }, { text: '10 % mehr Reichweite', mods: { range: 0.1 } }, { text: 'Maschine und Ausbau 10 % billiger', mods: { cost: -0.1 } }, { text: '15 % schneller', mods: { speed: 0.15 } }],
  koch: [{ text: 'Köche sättigen 20 % mehr', mods: { dmg: 0.2 } }, { text: 'Köche halten 30 % länger durch', mods: { bites: 0.3 } }, { text: 'Köche laufen und arbeiten 15 % schneller', mods: { speed: 0.15 } }, { text: 'Spezialitäten 25 % schneller bereit', mods: { spells: 0.25 } }],
  kueche: [{ text: '30 Taler mehr zum Start', mods: { start: 30 } }, { text: 'Helfer 15 % schneller bereit', mods: { spells: 0.15 } }, { text: 'Pfannkuchen sättigt 50 % mehr', mods: { pancake: 0.5 } }, { text: 'Die Torte bekommt 2 Stücke mehr', mods: { cake: 2 } }],
};
export const BOOK_ORDER: BookId[] = ['kueche', 'koch', ...TOWER_ORDER];
export type Recipes = Partial<Record<BookId, number>>;
export function modsOf(id: BookId, ranks: Recipes): Required<Mods> {
  const m: Required<Mods> = { dmg: 0, speed: 0, range: 0, cost: 0, splash: 0, slow: 0, coins: 0, boost: 0, start: 0, spells: 0, sell: 0, cake: 0, pancake: 0, bites: 0, again: 0 };
  for (const r of BOOK[id].slice(0, ranks[id] ?? 0)) for (const [k, v] of Object.entries(r.mods)) m[k as keyof Mods] += v;
  return m;
}
export const starsFor = (left: number, of: number) => (left >= of ? 3 : left >= of * 0.6 ? 2 : left > 0 ? 1 : 0);

/* ------------------------------------------------ house rules for the dish of the day */
export type TwistId = 'eilig' | 'gross' | 'schwarm' | 'reich' | 'klein' | 'luft' | 'scharf' | 'suess' | 'kalt';
export interface Twist { name: string; text: string; hunger?: number; speed?: number; many?: number; coins?: number; start?: number; cake?: number; taste?: Partial<Record<Taste, number>>; swap?: Partial<Record<GuestId, GuestId>>; spells?: number }
export const TWISTS: Record<TwistId, Twist> = {
  eilig: { name: 'Eilige Gäste', text: 'Alle laufen 35 % schneller, sind aber schneller satt.', speed: 1.35, hunger: 0.8 },
  gross: { name: 'Große Portionen', text: 'Halb so viele Gäste, aber fast doppelt so hungrig.', many: 0.5, hunger: 1.75, coins: 2 },
  schwarm: { name: 'Volles Haus', text: 'Doppelt so viele Gäste mit halbem Hunger.', many: 2, hunger: 0.52, coins: 0.5 },
  reich: { name: 'Vorkasse', text: 'Viel Geld am Anfang, dafür zahlt später kaum jemand.', start: 3.2, coins: 0.35 },
  klein: { name: 'Törtchen', text: 'Die Torte hat nur vier Stücke.', cake: 4, hunger: 0.9 },
  luft: { name: 'Alles fliegt', text: 'Ameisen und Mäuse haben sich Flügel besorgt.', swap: { ameise: 'wespe', maus: 'fledermaus' }, hunger: 0.9 },
  scharf: { name: 'Feuertag', text: 'Scharfes sättigt doppelt, Süßes nur halb.', taste: { scharf: 2, suess: 0.5 } },
  suess: { name: 'Naschtag', text: 'Süßes sättigt doppelt, Salziges ein Drittel weniger.', taste: { suess: 2, salzig: 0.67 } },
  kalt: { name: 'Schnelle Helfer', text: 'Pfannkuchen, Kaffee und Glocke sind dreimal so schnell bereit. Alle sind hungriger.', spells: 1 / 3, hunger: 1.25 },
};
