import type { PropKind, PropWave } from './world';

export const PROPS: Record<PropKind, { name: string; text: string; r: number; hp: number; v: number }> = {
  fluse: { name: 'Fangfluse', text: 'Flusen fangen Dreck. Spritz sie auf!', r: 14, hp: 62, v: 24 },
  pfuetze: { name: 'Milchpfütze', text: 'In Milch schwimmt Dreck nur langsam', r: 42, hp: 0, v: 30 },
  schrott: { name: 'Schrottklumpen', text: 'Schrott schützt dich. Schieb ihn in die Gegner', r: 13, hp: 0, v: 26 },
  tropfen: { name: 'Glastropfen', text: 'Schieß durch den Tropfen, er teilt deinen Strahl', r: 12, hp: 0, v: 24 },
  eis: { name: 'Eisblock', text: 'Eis versperrt den Weg. Brich dir eine Lücke', r: 14, hp: 60, v: 32 },
  sog: { name: 'Sogtrichter', text: 'Der Sog verschluckt Dreck und zieht an dir', r: 9, hp: 0, v: 14 },
};
/** How far the pull of a whirl reaches. */
export const PULL = 88;

const row = (kind: PropKind) => (at: number, ...xs: number[]): PropWave => ({ at, kind, xs });
const fluse = row('fluse'), milk = row('pfuetze'), scrap = row('schrott'), drop = row('tropfen'), sog = row('sog');
/** A row of ice, seven blocks wide; every other character is a gap. */
const ice = (at: number, line: string): PropWave => ({ at, kind: 'eis', xs: [...line].flatMap((c, i) => (c === '#' ? [15 + i * 30.3] : [])) });

/** Things that float through a flight: stage, then section (from 0). Each world starts with one alone and builds on it. */
export const GROUND: Record<string, Record<number, PropWave[]>> = {
  'staub-1': { 1: [fluse(5.6, 106)], 3: [fluse(1.2, 60, 152)], 4: [fluse(2, 40), fluse(6.5, 160)], 5: [fluse(3, 106), fluse(8, 50, 162)] },
  'staub-2': { 1: [fluse(1, 106)], 2: [fluse(1, 72, 140)], 4: [fluse(1, 50, 162), fluse(7, 106)], 5: [fluse(2, 106, 150), fluse(8, 60)] },
  'staub-3': { 0: [fluse(3, 106)], 2: [fluse(1, 60, 152), fluse(5, 106)], 3: [fluse(2, 40, 172), fluse(9, 106)], 5: [fluse(4, 80, 106, 132), fluse(12, 50, 162)] },
  'staub-4': { 1: [fluse(1, 60, 152)] },
  'milch-1': { 1: [milk(1.5, 106)], 2: [milk(0, 56)], 3: [milk(1, 156), milk(5, 60)], 5: [milk(1, 60, 152), milk(8, 106)] },
  'milch-2': { 0: [milk(1, 60)], 1: [milk(1, 106), fluse(4, 40)], 2: [milk(1.5, 50, 162)], 4: [milk(1, 106), milk(6, 50)], 5: [milk(2, 60, 152), milk(9, 106)] },
  'milch-3': { 0: [milk(1, 106)], 1: [milk(1, 56, 156)], 3: [milk(3, 60), fluse(5, 160), milk(9, 150)], 4: [milk(1, 106), milk(6, 40, 172)], 5: [milk(3, 106), fluse(6, 50, 162)] },
  'milch-4': { 0: [milk(1, 106)] },
  'rost-1': { 1: [scrap(0.6, 106)], 2: [scrap(1, 56, 156)], 4: [scrap(2, 40, 106, 172)], 5: [scrap(1, 72, 140), scrap(8, 106)] },
  'rost-2': { 1: [scrap(1, 60, 152)], 2: [scrap(1, 106)], 3: [scrap(1, 80, 132), scrap(7, 106)], 5: [scrap(2, 50, 162), scrap(9, 106)] },
  'rost-3': { 0: [scrap(1, 40, 172)], 2: [scrap(1, 80, 132), scrap(6, 106)], 3: [scrap(2, 106)], 4: [scrap(1, 50, 162), scrap(8, 106)], 5: [scrap(3, 70, 142), scrap(11, 40, 172)] },
  'rost-4': { 1: [scrap(1, 60, 152)] },
  'tinte-1': { 0: [drop(1, 106)], 1: [drop(2, 60, 152)], 3: [drop(1, 106), drop(6, 50, 162)], 5: [drop(1, 80, 132), drop(8, 106)] },
  'tinte-2': { 1: [drop(1, 106)], 2: [drop(1, 60, 152)], 3: [drop(1, 106), scrap(4, 40, 172)], 4: [drop(2, 70, 142)], 5: [drop(2, 106), drop(8, 50, 162)] },
  'tinte-3': { 0: [drop(1, 60, 152)], 1: [drop(1, 106)], 3: [drop(2, 80, 132), scrap(6, 106)], 4: [drop(1, 50, 162), drop(7, 106)], 5: [drop(3, 60, 152), drop(12, 106)] },
  'tinte-4': { 1: [drop(1, 80, 132)] },
  'kalk-1': { 1: [ice(1, '##...##')], 2: [ice(1, '#.#.#.#')], 3: [ice(5, '###.###')], 5: [ice(2, '##.#.##'), ice(5, '.##.##.')] },
  'kalk-2': { 0: [ice(4, '#..#..#')], 1: [ice(1, '###.###')], 2: [ice(4, '.#####.')], 4: [ice(2, '##.#.##'), ice(6, '#.###.#')], 5: [ice(3, '.##.##.'), ice(10, '###.###')] },
  'kalk-3': { 0: [ice(1, '#.#.#.#')], 1: [drop(3, 60, 152)], 2: [ice(2, '###.###')], 4: [ice(5, '.#####.')], 5: [ice(3, '##.#.##'), ice(6, '#.###.#'), ice(9, '##.#.##')] },
  'kalk-4': { 1: [ice(2, '#.#.#.#')] },
  'loch-1': { 0: [sog(2, 106)], 1: [sog(1, 60)], 3: [sog(1, 150)], 4: [sog(3, 60), fluse(7, 150)], 5: [sog(2, 106)] },
  'loch-2': { 1: [sog(3, 50)], 2: [ice(1, '##...##')], 3: [sog(2, 106), drop(5, 60, 152)], 4: [sog(2, 160)], 5: [sog(5, 60), fluse(9, 150)] },
  'loch-3': { 0: [sog(2, 106)], 1: [scrap(2, 60, 152)], 2: [milk(1, 60, 152)], 3: [sog(6, 106)], 4: [ice(3, '#.#.#.#'), sog(8, 60)], 5: [sog(3, 50), sog(13, 160)] },
  'loch-4': { 0: [sog(2, 106)] },
};
