/** Order of the frames in art/icons.png. */
export const ICONS = [
  'tatze', 'schubsen', 'schild', 'plumps', 'nadel', 'herz', 'faden', 'naht', 'biss', 'wirbel', 'sprung', 'gebruell', 'funke', 'strom', 'schluessel', 'magnet',
  'mond', 'schlaf', 'stern', 'nacht', 'tropfen', 'blase', 'platsch', 'welle', 'papier', 'wind', 'boe', 'schwarm', 'huf', 'galopp', 'hufeisen', 'ritt',
  'klammer', 'motte', 'netz', 'staub', 'uhr', 'watte', 'schritt', 'knopf', 'sternleer', 'schloss', 'haken', 'zurueck', 'gefahr', 'warten', 'turm', 'buch', 'krone', 'nuss',
] as const;
export type Icon = (typeof ICONS)[number];
