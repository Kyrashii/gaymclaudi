import type { Kind } from '../sim/kinds';
/** Order of the pictures in art/icons.png. */
export const ICONS = ['beere', 'schloss', 'tipp', 'links', 'rechts', 'weg', 'vor', 'zurueck', 'karte', 'schmuck', 'bauen', 'tag', 'teilen', 'schnell', 'lade', 'ok', 'purzel', 'riese'] as const;
export type Icon = (typeof ICONS)[number];
/** Order of the pictures in art/teile.png: everything a drawer can hold, then what only the workshop has. */
export const TRAY = ['brett', 'leiste', 'pilz', 'kiste', 'wippe', 'kekse', 'raupe', 'frosch', 'blase', 'puste', 'loch', 'nuss', 'eis', 'honig', 'rad', 'kuckuck', 'mauer', 'knopf', 'tor', 'pfuetze', 'haenger', 'schwebe', 'start', 'nest', 'beere'] as const satisfies readonly (Kind | 'start' | 'nest' | 'beere')[];
export type Ware = (typeof TRAY)[number];
