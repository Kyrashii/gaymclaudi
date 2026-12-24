/** Order of the frames in art/icons.png. */
export const ICONS = ['zucker', 'loeffel', 'loeffel-leer', 'uhr', 'uhr-leer', 'schloss', 'herz', 'dampf', 'hagebutte', 'honigbusch', 'lavendel', 'salbei', 'ingwer', 'minze', 'turm', 'zwieback', 'eiswuerfel', 'topflappen', 'zuckerdose', 'torte'] as const;
export type Icon = (typeof ICONS)[number];
