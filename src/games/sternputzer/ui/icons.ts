/** Order of the pictures in art/icons.png, see sprites/dinge.sprite.ts. */
export const ICONS = ['herz', 'magnet', 'seife', 'schaum', 'nachglanz', 'keiner', 'zitrone', 'lavendel', 'minze', 'meersalz', 'kernseife', 'tag', 'parade', 'dauer', 'schrank', 'schloss', 'buch', 'zuber', 'stueck', 'bronze', 'silber', 'gold', 'politur', 'stern', 'schwamm', 'flamme', 'flocke', 'blase'] as const;
export type Icon = (typeof ICONS)[number];
