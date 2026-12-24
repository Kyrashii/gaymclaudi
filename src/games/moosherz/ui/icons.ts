/** Order of the frames in art/icons.png. */
export const ICONS = ['herz', 'herz-halb', 'herz-leer', 'nadel', 'ahorn', 'nuss', 'ranke', 'glut', 'key', 'big', 'map', 'herzblatt', 'taler', 'honig', 'moos', 'kreisel', 'hut', 'tasche', 'reden', 'lesen', 'oeffnen', 'wirbel', 'loch'] as const;
export type Icon = (typeof ICONS)[number];
