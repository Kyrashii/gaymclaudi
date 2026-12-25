import { ITEMS } from '../sim/data';

/** Pictures that are no goods. */
export const SIGNS = ['taler', 'herz', 'herz-leer', 'puste', 'sonne', 'regen', 'wind', 'schnee', 'nacht', 'hacke', 'kanne', 'axt', 'angel', 'rucksack', 'buch', 'haus', 'hand', 'sprechen', 'geschenk', 'stern', 'schloss', 'haken', 'butterblume', 'topf', 'hammer', 'karte', 'pfote', 'schere', 'zettel', 'frage', 'leiter', 'lampe', 'schal', 'stiefel', 'amulett', 'glocke', 'osterei', 'gluehwurm', 'ferkel', 'sternchen', 'einladung'] as const;
export type Sign = (typeof SIGNS)[number];
/** Order of the frames in art/icons.png. */
export const ICONS: string[] = [...new Set(Object.values(ITEMS).map((i) => i.icon)), ...SIGNS];
