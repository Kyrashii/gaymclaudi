import { FIGUREN, REGELN, type FigurId, type PlatzId } from './data';
import type { Aufbau, Szene } from './world';

export interface Freistoss extends Szene { id: string; platz: PlatzId; name: string; tor?: number }
const f = (id: number, platz: PlatzId, name: string, x: number, y: number, mauer: [number, number, number?][], blumen: [number, number][], torwart = false, tor = 40): Freistoss => ({ id: `f${id}`, platz, name, x, y, mauer: mauer.map(([a, b, c]) => [a, b, c ?? 0]), blumen, torwart, tor });
/** Flowers lie on the path of a shot that a search has found, see freistoss.test.ts. */
export const FREISTOESSE: Freistoss[] = [
  f(1, 'wiese', 'Einfach drauf', 132, 190, [], [[132, 130], [132, 90], [132, 50]]),
  f(2, 'wiese', 'Außen herum', 132, 210, [[132, 130]], [[159, 143], [162, 101], [146, 48]]),
  f(3, 'wiese', 'Die kleine Mauer', 100, 220, [[104, 140], [120, 140]], [[138, 160], [149, 104], [139, 51]]),
  f(4, 'beet', 'Von der Seite', 40, 150, [[80, 90]], [[81, 125], [113, 86], [120, 49]]),
  f(5, 'beet', 'Mit Torwart', 132, 180, [], [[151, 131], [156, 80], [145, 44]], true),
  f(6, 'beet', 'Zwei Posten', 190, 230, [[170, 160], [150, 90]], [[136, 165], [119, 112], [125, 58]]),
  f(7, 'teich', 'Die große Mauer', 132, 230, [[108, 150], [124, 150], [140, 150], [156, 150]], [[166, 167], [175, 111], [161, 59]]),
  f(8, 'teich', 'Mauer und Moppel', 170, 210, [[158, 130], [142, 130]], [[132, 150], [121, 109], [126, 54]], true),
  f(9, 'teich', 'Wachablösung', 132, 220, [[132, 140, 40]], [[101, 155], [96, 99], [114, 47]]),
  f(10, 'strand', 'Spitzer Winkel', 22, 90, [[62, 60]], [[61, 78], [89, 61], [105, 38]]),
  f(11, 'strand', 'Slalom', 132, 260, [[120, 190], [148, 130], [120, 70]], [[174, 159], [180, 89], [162, 41]]),
  f(12, 'strand', 'Mauseloch', 132, 190, [[132, 100]], [[160, 131], [166, 93], [156, 45]], false, 22),
  f(13, 'pilz', 'Im Pilzwald', 90, 240, [[110, 120], [126, 120]], [[33, 159], [34, 101], [82, 50]]),
  f(14, 'pilz', 'Zwei Wachen', 132, 230, [[110, 150, 36], [154, 90, 36]], [[85, 171], [97, 105], [113, 50]]),
  f(15, 'pilz', 'Nachtwächter', 60, 190, [[84, 120], [100, 120]], [[105, 146], [129, 101], [133, 54]], true),
  f(16, 'laub', 'Das Tor in der Ecke', 238, 110, [[200, 70], [186, 70]], [[195, 93], [164, 69], [151, 48]], false, 34),
  f(17, 'laub', 'Doppelmauer', 132, 260, [[116, 180], [132, 180], [148, 180], [124, 90], [140, 90]], [[163, 173], [170, 101], [160, 48]]),
  f(18, 'laub', 'Drängelei', 150, 200, [[128, 130, 22], [160, 130, 22], [144, 80, 30]], [[115, 145], [104, 96], [112, 49]], true),
  f(19, 'winter', 'Weitschuss', 132, 330, [[132, 200], [116, 200], [148, 200]], [[82, 212], [80, 131], [108, 54]]),
  f(20, 'winter', 'Eisloch', 60, 260, [[80, 180], [96, 180], [112, 90]], [[122, 178], [145, 101], [141, 51]], false, 26),
  f(21, 'winter', 'Schichtwechsel', 132, 250, [[90, 160, 44], [174, 160, 44], [132, 90, 50]], [[158, 162], [158, 100], [143, 52]], true),
  f(22, 'mond', 'Mondbogen', 132, 300, [[100, 170], [116, 170], [132, 170], [148, 170], [164, 170]], [[171, 204], [174, 130], [147, 53]]),
  f(23, 'mond', 'Umlaufbahn', 230, 220, [[200, 150], [186, 150], [150, 80, 30]], [[171, 150], [147, 93], [145, 47]], true),
  f(24, 'mond', 'Meisterstück', 132, 320, [[116, 220], [132, 220], [148, 220], [110, 110, 40], [154, 110, 40]], [[187, 218], [194, 133], [169, 58]], true, 32),
];
export function freistossAufbau(s: Freistoss, schuetze: FigurId, stats = FIGUREN[schuetze].stats): Aufbau {
  const m = (id: FigurId) => ({ id, stats: FIGUREN[id].stats });
  return { platz: s.platz, heim: [m('moppel'), { id: schuetze, stats }], gast: [m('gisela'), m('buddel'), m('erwin'), m('hopsi')], regeln: { ...REGELN, tor: [s.tor ?? 40, 40], feld: [1, 3] }, staerke: 0.35, seed: 7, szene: s };
}
