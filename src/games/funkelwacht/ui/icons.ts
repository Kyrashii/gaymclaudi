/** Order of the frames in art/icons.png. */
export const ICONS = ['funke', 'ruebe', 'stachel', 'blase', 'gluehwurm', 'stern', 'schein', 'pilz', 'wolke', 'wind', 'kakao', 'socken', 'magnet', 'brille', 'zucker', 'klee', 'schal', 'honig', 'kristall', 'muschel', 'herz', 'staub', 'truhe', 'schloss', 'wuerfel', 'wolle', 'melodie', 'flieger', 'keks', 'glocke', 'feder', 'mond', 'buch'] as const;
export type Icon = (typeof ICONS)[number];
