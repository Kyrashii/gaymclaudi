/** Everything that can lie around, be looked at or be written down. The order is the order in art/dinge.png. */
export const DINGE = [
  'torte', 'muetze', 'riegel', 'spuren', 'plan', 'netz', 'schild', 'waschkarte', 'ventilator', 'erde', 'thermometer', 'kanne', 'noten', 'klappe', 'rohr', 'tee', 'fahrplan', 'serviette', 'haken', 'buch', 'mantel',
  'lampe', 'tuch', 'feder', 'plakat', 'brief', 'pfote', 'sonne', 'stoepsel', 'spieldose', 'schluessel', 'zeitung', 'leihkarte', 'kranich', 'fahrkarte', 'faden', 'socke', 'setzling', 'mass', 'flasche', 'kette', 'pfuetze',
  'lok', 'turm', 'teekanne', 'globus', 'grammophon', 'fischglas', 'kaktus', 'schach', 'radio', 'pokal', 'vase', 'wecker', 'laterne', 'schere', 'oel', 'keks', 'hut', 'koffer', 'plane', 'saum', 'marke',
  'schneemann', 'schal', 'schlitten', 'moehre', 'rille', 'wachs', 'knopf', 'paket', 'etikett', 'leim', 'splitter', 'stern', 'rakete', 'wolle', 'nadeln', 'flicken', 'decke', 'stecker',
] as const;
export type Ding = (typeof DINGE)[number];
/** These can be turned round with a thumb; each has a picture strip of its own. */
export const DREHBAR = ['torte', 'muetze', 'schild', 'waschkarte', 'kanne', 'serviette', 'tuch', 'brief', 'sonne', 'spieldose', 'kranich', 'fahrkarte', 'schal', 'paket', 'rakete'] as const;
export type Drehding = (typeof DREHBAR)[number];
export const RICHTUNGEN = 16;
