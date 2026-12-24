/** Order of the frames in art/icons.png. */
export const ICONS = ['herz', 'herz-halb', 'herz-leer', 'nadel', 'ahorn', 'nuss', 'ranke', 'glut', 'key', 'big', 'map', 'herzblatt', 'taler', 'honig', 'moos', 'kreisel', 'hut', 'tasche', 'reden', 'lesen', 'oeffnen', 'wirbel', 'loch', 'rolle', 'pin:klee', 'pin:zucker', 'pin:tatze', 'pin:beere', 'pin:stachel', 'pin:muschel', 'pin:zwilling', 'pin:glocke', 'pin:wabe', 'pin:funke', 'pin:krone', 'schirm', 'pin:watte', 'pin:donner', 'pin:feder'] as const;
export type Icon = (typeof ICONS)[number];
