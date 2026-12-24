/** Size of the playing field in game pixels. It is the same on every phone, so patterns and scores are too. */
export const W = 212, H = 372;
/** Above this line every star flies to the ship by itself. */
export const SKY_LINE = 104;
export const MAX_POWER = 5, MAX_SHINE = 9.9, GAUGE = 100;

export type ShipId = 'wanda' | 'frieda' | 'igor' | 'okta' | 'fritz';
export interface ShipDef {
  name: string; animal: string; line: string;
  shot: string; special: string; specialText: string;
  /** Pixels per second the ship can follow the thumb with. */
  speed: number;
  /** For the bars in the menu, 1..5. */
  bars: [power: number, reach: number, pace: number];
  /** Star pieces needed. */
  needs: number;
}
export const SHIPS: Record<ShipId, ShipDef> = {
  wanda: { name: 'Wanda', animal: 'Waschbär', line: 'Chefin. Hat immer Seife dabei.', shot: 'Seifenstrahl: gerade, stark, verlässlich', special: 'Großer Guss', specialText: 'Ein Eimer Wasser über den ganzen Himmel', speed: 430, bars: [3, 4, 4], needs: 0 },
  frieda: { name: 'Frieda', animal: 'Quietscheente', line: 'Geht nicht unter. Nie.', shot: 'Blasenfächer: breit, dafür sanfter', special: 'Schaumbad', specialText: 'Vier Sekunden Schaumkuppel, die mitfliegt', speed: 390, bars: [2, 5, 3], needs: 8 },
  igor: { name: 'Igor', animal: 'Igel', line: 'Schrubbt am liebsten von ganz nah.', shot: 'Borsten: riesige Kraft, kurze Reichweite', special: 'Stachelwirbel', specialText: 'Unverwundbar mitten durch den Dreck', speed: 520, bars: [5, 1, 5], needs: 20 },
  okta: { name: 'Okta', animal: 'Krake', line: 'Acht Arme, acht Lappen, null Stress.', shot: 'Lappen: suchen sich ihr Ziel allein', special: 'Lappenschwarm', specialText: 'Acht Lappen wischen den Himmel frei', speed: 400, bars: [2, 5, 3], needs: 34 },
  fritz: { name: 'Fritz', animal: 'Frosch', line: 'Fensterputzer mit Fernweh.', shot: 'Wasserlanze: schmal, geht durch alles durch', special: 'Abzieher', specialText: 'Ein Wischer von ganz unten bis ganz oben', speed: 360, bars: [4, 3, 2], needs: 50 },
};
export const SHIP_IDS = Object.keys(SHIPS) as ShipId[];

export type FoeId =
  | 'wollmaus' | 'socke' | 'kruemel' | 'keks' | 'milch' | 'baerchen' | 'schraube' | 'dose' | 'satellit'
  | 'klecks' | 'flieger' | 'qualle' | 'flocke' | 'zapfen' | 'eule' | 'motte' | 'schatten' | 'loechlein'
  | 'wollmausXL' | 'baerchenXL' | 'doseXL' | 'klecksXL' | 'euleXL' | 'schattenXL';
export type BossId = 'mama' | 'wal' | 'krabbe' | 'tinto' | 'yeti' | 'schmuddel';
export interface FoeDef { name: string; hp: number; r: number; points: number; stars: number }
export const FOES: Record<FoeId, FoeDef> = {
  wollmaus: { name: 'Wollmaus', hp: 21, r: 9, points: 100, stars: 1 },
  socke: { name: 'Einzelsocke', hp: 33, r: 9, points: 150, stars: 1 },
  kruemel: { name: 'Krümelbrocken', hp: 90, r: 11, points: 250, stars: 3 },
  keks: { name: 'Kreiselkeks', hp: 69, r: 11, points: 220, stars: 2 },
  milch: { name: 'Milchtropfen', hp: 24, r: 8, points: 110, stars: 1 },
  baerchen: { name: 'Klebebärchen', hp: 120, r: 11, points: 320, stars: 3 },
  schraube: { name: 'Flitzschraube', hp: 30, r: 7, points: 130, stars: 1 },
  dose: { name: 'Blechdose', hp: 142, r: 11, points: 360, stars: 3 },
  satellit: { name: 'Altsatellit', hp: 255, r: 13, points: 600, stars: 5 },
  klecks: { name: 'Tintenklecks', hp: 45, r: 9, points: 160, stars: 1 },
  flieger: { name: 'Papierflieger', hp: 27, r: 8, points: 140, stars: 1 },
  qualle: { name: 'Tintenqualle', hp: 195, r: 12, points: 480, stars: 4 },
  flocke: { name: 'Kalkflocke', hp: 51, r: 9, points: 170, stars: 1 },
  zapfen: { name: 'Eiszapfen', hp: 39, r: 7, points: 150, stars: 1 },
  eule: { name: 'Schneeeule', hp: 210, r: 12, points: 520, stars: 4 },
  motte: { name: 'Kellermotte', hp: 42, r: 9, points: 170, stars: 1 },
  schatten: { name: 'Schattenwicht', hp: 105, r: 10, points: 300, stars: 2 },
  loechlein: { name: 'Löchlein', hp: 285, r: 12, points: 700, stars: 6 },
  wollmausXL: { name: 'Dicke Wollmaus', hp: 567, r: 19, points: 2000, stars: 14 },
  baerchenXL: { name: 'Bärchen am Stück', hp: 837, r: 21, points: 2600, stars: 16 },
  doseXL: { name: 'Familiendose', hp: 1053, r: 21, points: 3200, stars: 18 },
  klecksXL: { name: 'Riesenklecks', hp: 1161, r: 20, points: 3600, stars: 18 },
  euleXL: { name: 'Eulenoma', hp: 1323, r: 22, points: 4000, stars: 20 },
  schattenXL: { name: 'Schattenwucht', hp: 1418, r: 20, points: 4400, stars: 22 },
};

export type ShelfId = 'herz' | 'magnet' | 'seife' | 'schaum' | 'nachglanz' | 'politur';
export const SHELF: Record<ShelfId, { name: string; text: string; cost: number[] }> = {
  herz: { name: 'Dickere Wanne', text: 'Ein Herz mehr', cost: [150, 600, 1600] },
  magnet: { name: 'Sternmagnet', text: 'Sterne fliegen von weiter her zu dir', cost: [80, 240, 600] },
  seife: { name: 'Seifenvorrat', text: 'Du startest mit stärkerem Strahl', cost: [200, 800] },
  schaum: { name: 'Schaumkanister', text: 'Dein Schaum füllt sich schneller', cost: [120, 400, 1000] },
  nachglanz: { name: 'Nachglanz', text: 'Nach einem Treffer länger geschützt', cost: [100, 350] },
  politur: { name: 'Politur', text: 'Ein Treffer kostet weniger Glanz', cost: [180, 500, 1200] },
};

export type ScentId = 'keiner' | 'zitrone' | 'lavendel' | 'minze' | 'meersalz' | 'kernseife';
/** Scents bend one rule each. One can be worn at a time. */
export const SCENTS: Record<ScentId, { name: string; text: string; how: string }> = {
  keiner: { name: 'Ohne Duft', text: 'Einfach Wasser', how: '' },
  zitrone: { name: 'Zitrone', text: 'Knapp vorbei bringt doppelt Schaum, der Magnet ist schwächer', how: 'Streife 100 Kleckse in einem Flug' },
  lavendel: { name: 'Lavendel', text: 'Dreck fliegt langsamer, Punkte zählen nur 80 %', how: 'Putz den ersten Boss blank' },
  minze: { name: 'Minze', text: 'Ein Treffer löst vollen Schaum von selbst aus', how: 'Verwandle 60 Kleckse mit einem Schaum' },
  meersalz: { name: 'Meersalz', text: 'Nur ein Herz, aber Punkte zählen 140 %', how: 'Schaff einen Bossflug ohne Treffer' },
  kernseife: { name: 'Kernseife', text: 'Stärkerer Strahl, dafür kein Schaum', how: 'Hol dir fünf Goldmedaillen' },
};

export type WorldId = 'staub' | 'milch' | 'rost' | 'tinte' | 'kalk' | 'loch';
export const WORLDS: Record<WorldId, { name: string; line: string; figure: string }> = {
  staub: { name: 'Staubgürtel', line: 'Hier wurde seit dem Urknall nicht gesaugt.', figure: 'Der große Besen' },
  milch: { name: 'Milchstraße', line: 'Irgendwer hat gekleckert. Und zwar galaktisch.', figure: 'Die Teekanne' },
  rost: { name: 'Rostringe', line: 'Lauter Zeug, das noch gut war.', figure: 'Der Schraubenschlüssel' },
  tinte: { name: 'Tintennebel', line: 'Bitte nichts anfassen, noch feucht.', figure: 'Die Schreibfeder' },
  kalk: { name: 'Kalkkomet', line: 'Kalt, weiß und furchtbar hartnäckig.', figure: 'Der Schneestiefel' },
  loch: { name: 'Das schwarze Loch', line: 'Da verschwinden also die Socken.', figure: 'Der kleine Stern' },
};
export const WORLD_IDS = Object.keys(WORLDS) as WorldId[];
/** Extra difficulty of each world, on the scale of `Setup.rank`. */
export const WORLD_RANK: Record<WorldId, number> = { staub: 0, milch: 0.15, rost: 0.3, tinte: 0.42, kalk: 0.55, loch: 0.7 };

/** Star pictures: every piece is a point (0..100 across, 0..80 down), pieces of a flight lie next to each other. */
export const FIGURES: Record<WorldId, { points: [number, number][]; lines: [number, number][] }> = {
  staub: { points: [[20, 74], [32, 77], [44, 74], [50, 62], [36, 56], [24, 60], [44, 50], [54, 40], [63, 30], [72, 21], [80, 12], [87, 5]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [4, 1], [4, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11]] },
  milch: { points: [[34, 72], [52, 75], [68, 70], [76, 54], [74, 38], [62, 28], [50, 16], [40, 28], [28, 40], [27, 58], [12, 32], [90, 42]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 0], [8, 10], [10, 9], [4, 11], [11, 3], [7, 5]] },
  rost: { points: [[16, 74], [26, 77], [32, 68], [42, 56], [52, 46], [62, 36], [66, 24], [78, 26], [88, 18], [86, 6], [70, 4], [60, 14]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [10, 11], [11, 6], [0, 2]] },
  tinte: { points: [[14, 76], [22, 66], [30, 57], [38, 46], [44, 34], [54, 23], [66, 13], [82, 6], [80, 22], [72, 35], [60, 46], [46, 54]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 2], [3, 9]] },
  kalk: { points: [[34, 6], [48, 5], [62, 7], [61, 22], [60, 37], [70, 47], [84, 54], [87, 68], [70, 73], [50, 72], [34, 70], [35, 38]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 0], [11, 4]] },
  loch: { points: [[50, 4], [58, 26], [82, 28], [64, 42], [71, 66], [50, 52], [29, 66], [36, 42], [18, 28], [42, 26], [43, 37], [57, 37], [50, 44]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 0], [10, 12], [12, 11]] },
};
