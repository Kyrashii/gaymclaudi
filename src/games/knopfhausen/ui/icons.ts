import { BAU_IDS, GOOD_IDS, WAY_IDS } from '../sim/data';

/** Pictures that are no goods. */
export const SIGNS = ['wusel', 'herz', 'knopf', 'kraehe', 'fund', 'schnee', 'stern', 'note', 'blase', 'feuer', 'hammer', 'haken', 'kreuz', 'buch', 'kiste', 'schloss', 'hoch', 'sonne', 'regen', 'wind', 'bluete', 'blatt', 'schlaf', 'frage', 'umzug', 'radierer', 'bett', 'wunsch', 'hand', 'lampe', 'kater', 'igel', 'schnecke', 'fest', 'foto'] as const;
/** Order of the frames in art/icons.png and in the sheet `ware`. */
export const ICONS: string[] = [...GOOD_IDS, ...SIGNS];
/** Order of the frames in art/bau.png. */
export const PICTURES: string[] = [...BAU_IDS, 'haus-2', 'haus-3', 'haus-4', ...WAY_IDS];
/** Order of the frames in art/funde.png. */
export { FUND_IDS } from '../sim/funde';
