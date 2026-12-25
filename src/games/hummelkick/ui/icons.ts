/** Order of the pictures in art/icons.png. */
export const ICONS = ['stern', 'sternleer', 'nektar', 'schloss', 'pokal', 'ball', 'trikot', 'team', 'karte', 'freistoss', 'tag', 'blume', 'tempo', 'schuss', 'gefuehl', 'abwehr', 'komet', 'kringel', 'hopser', 'tunnel', 'drilling', 'zickzack', 'blase', 'frost', 'herz', 'haken', 'endlos'] as const;
export type Icon = (typeof ICONS)[number];
