import type { LevelDef } from '../sim/level';

/** The restaurant behind the skirting board. Nobody sneaks here; it is the picture behind the menus. */
export const STUBE: LevelDef = {
  id: 'stube', name: 'Nachtisch', floor: 0, guards: [], order: [],
  map: `
#############
#@.TT.T.TT..#
#...........#
#..LLLL.....#
#...........#
#.......,,,.#
#.L.....,,,.#
#...,,,,,,,.#
#...,,,,....#
#...,,,,..L.#
#.L.,,,,....#
#...........#
#....L......#
#.........L.#
#.L.........#
#############`,
};
