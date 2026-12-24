/** Order of the frames in art/icons.png. */
export const ICONS = ['zurueck', 'neu', 'tipp', 'links', 'rechts', 'klee', 'stern', 'schloss', 'karte', 'hoch', 'tief', 'mond', 'vor', 'hut', 'tag'] as const;
export type Icon = (typeof ICONS)[number];
