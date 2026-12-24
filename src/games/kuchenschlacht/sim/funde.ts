/** Souvenirs from the road. Each one bends a rule for the rest of a tour. */
export const FIND_ORDER = [
  'klappstuhl', 'sparstrumpf', 'thermoskanne', 'fliegengitter', 'megafon', 'pfanne', 'rucksack', 'postkarte', 'kissen', 'kaugummi', 'decken', 'kleeblatt', 'kuckuck', 'koffer', 'rabattheft', 'gewuerze', 'schneekugel',
  'schaufel', 'krone', 'handschuh', 'pranke', 'fernrohr', 'gabel',
] as const;
export type FindId = (typeof FIND_ORDER)[number];
export interface Find { name: string; text: string; /** Only bosses hand these out. */ boss?: boolean }
export const FINDS: Record<FindId, Find> = {
  klappstuhl: { name: 'Klappstuhl', text: 'Das erste Gerät auf jeder Karte steht gleich auf Stufe 3.' },
  sparstrumpf: { name: 'Sparstrumpf', text: 'Auf jeder Karte 80 Taler mehr zum Start.' },
  thermoskanne: { name: 'Thermoskanne', text: 'Jede zweite Welle beginnt mit einer Kaffeepause.' },
  fliegengitter: { name: 'Fliegengitter', text: 'Flieger werden 40 % schneller satt.' },
  megafon: { name: 'Megafon', text: 'Früh gerufene Wellen bringen dreimal so viele Taler.' },
  pfanne: { name: 'Zweite Pfanne', text: 'Der Riesenpfannkuchen fällt gleich zweimal.' },
  rucksack: { name: 'Schwerer Rucksack', text: 'Wer Torte trägt, läuft 35 % langsamer.' },
  postkarte: { name: 'Postkarte von Oma', text: 'Nach jedem Fest kommt ein Stück Torte zurück.' },
  kissen: { name: 'Reisekissen', text: 'Dein Koch startet auf Stufe 3 und schläft nur halb so lang.' },
  kaugummi: { name: 'Kaugummiautomat', text: 'Jeder vierte Gast kommt schon halb satt.' },
  decken: { name: 'Omas Spitzen', text: 'Auf jeder Karte liegen vier Spitzendeckchen mehr.' },
  kleeblatt: { name: 'Vierblättriges Kleeblatt', text: 'Belohnungen haben eine Karte mehr zur Auswahl.' },
  kuckuck: { name: 'Kuckucksuhr', text: 'Die Kuchenglocke hält doppelt so lang.' },
  koffer: { name: 'Werkzeugkoffer', text: 'Geräte gehen immer zum vollen Preis zurück.' },
  rabattheft: { name: 'Rabattheft', text: 'Auf dem Markt kostet alles nur die Hälfte.' },
  gewuerze: { name: 'Gewürzregal', text: 'Der Ausbau auf Stufe 2 und 3 kostet nur die Hälfte.' },
  schneekugel: { name: 'Schneekugel', text: 'Wer nach der Torte greift, friert drei Sekunden fest.' },
  schaufel: { name: 'Dieters Schaufel', text: 'Jeder weggeräumte Hügel bringt 120 Taler.', boss: true },
  krone: { name: 'Kleine Krone', text: 'Alle Geräte sättigen 25 % mehr.', boss: true },
  handschuh: { name: 'Weißer Handschuh', text: 'Jeder satte Gast zahlt zwei Taler mehr.', boss: true },
  pranke: { name: 'Bärenhunger', text: 'Die Torte wächst sofort um fünf Stücke.', boss: true },
  fernrohr: { name: 'Fernrohr', text: 'Alle Geräte reichen 15 % weiter.', boss: true },
  gabel: { name: 'Goldene Gabel', text: 'Von jeder Belohnung darfst du zwei Karten nehmen.', boss: true },
};
