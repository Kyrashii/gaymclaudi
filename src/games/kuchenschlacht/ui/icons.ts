/** Order of the frames in art/icons.png. */
export const ICONS = ['taler', 'stueck', 'stern', 'sternleer', 'schloss', 'pfannkuchen', 'kaffee', 'glocke', 'buch', 'gaestebuch', 'welle', 'suess', 'salzig', 'scharf', 'panzer', 'verkaufen', 'ziel', 'haken', 'flug', 'chili', 'endlos', 'schaden', 'tempo', 'weite', 'klebrig', 'orden', 'teller', 'eisig', 'wirbel', 'wuff', 'eilig', 'fahne', 'wagen', 'trinkgeld', 'koffer'] as const;
export type Icon = (typeof ICONS)[number];
