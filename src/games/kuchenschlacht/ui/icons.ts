/** Order of the frames in art/icons.png. */
export const ICONS = ['taler', 'stueck', 'stern', 'sternleer', 'schloss', 'pfannkuchen', 'kaffee', 'glocke', 'buch', 'gaestebuch', 'welle', 'suess', 'salzig', 'scharf', 'panzer', 'verkaufen', 'ziel', 'haken', 'flug', 'chili', 'endlos', 'schaden', 'tempo', 'weite', 'klebrig'] as const;
export type Icon = (typeof ICONS)[number];
