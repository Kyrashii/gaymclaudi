/** Secret ingredients: in endless orders one of three goes into the pot every few waves. */
export const PERK_ORDER = ['butter', 'hefe', 'loeffel', 'zucker', 'salz', 'chili', 'rabatt', 'trinkgeld', 'nachbacken', 'zinsen', 'kombi', 'knall', 'puste', 'vorrat', 'kuehl', 'muetze', 'risiko', 'keks', 'nuss', 'blick', 'meister'] as const;
export type PerkId = (typeof PERK_ORDER)[number];
export interface Perk { name: string; text: string; max: number; /** Only useful with this around. */ needs?: 'pudding' | 'koch' }
export const PERKS: Record<PerkId, Perk> = {
  butter: { name: 'Gute Butter', text: 'Alle Geräte sättigen 12 % mehr.', max: 9 },
  hefe: { name: 'Frische Hefe', text: 'Alle Geräte arbeiten 10 % schneller.', max: 6 },
  loeffel: { name: 'Lange Löffel', text: 'Alle Geräte reichen 8 % weiter.', max: 3 },
  zucker: { name: 'Vanillezucker', text: 'Süßes sättigt 30 % mehr.', max: 5 },
  salz: { name: 'Meersalz', text: 'Salziges sättigt 30 % mehr.', max: 5 },
  chili: { name: 'Teufelschili', text: 'Scharfes sättigt 30 % mehr.', max: 5 },
  rabatt: { name: 'Großeinkauf', text: 'Bauen und Ausbauen kostet 10 % weniger.', max: 3 },
  trinkgeld: { name: 'Trinkgeld', text: 'Gäste zahlen 25 % mehr.', max: 4 },
  nachbacken: { name: 'Nachbacken', text: 'Die Torte wächst um ein Stück, und drei kommen zurück.', max: 99 },
  zinsen: { name: 'Sparbuch', text: 'Jede neue Welle bringt 8 % Zinsen auf deine Taler, höchstens 60.', max: 3 },
  kombi: { name: 'Feine Abstimmung', text: 'Kombis wirken doppelt so stark.', max: 2 },
  knall: { name: 'Knallbonbons', text: 'Wer satt ist, platzt vor Glück und füttert die Nachbarn mit.', max: 3 },
  puste: { name: 'Zweite Tasse', text: 'Helfer und Köche sind 20 % schneller wieder bereit.', max: 3 },
  vorrat: { name: 'Vorratskammer', text: 'Ein Wackelpudding mehr darf auf den Weg.', max: 2, needs: 'pudding' },
  kuehl: { name: 'Müde Füße', text: 'Alle Gäste laufen 7 % langsamer.', max: 3 },
  muetze: { name: 'Hohe Mütze', text: 'Dein Koch wird 50 % stärker und ausdauernder.', max: 3, needs: 'koch' },
  risiko: { name: 'Riesenappetit', text: 'Gäste sind 12 % hungriger, zahlen aber 60 % mehr.', max: 2 },
  keks: { name: 'Glückskekse', text: 'Jeder zehnte satte Gast lässt 30 Taler liegen.', max: 3 },
  nuss: { name: 'Harte Nuss', text: 'Panzer halten nur noch halb so viel ab.', max: 2 },
  blick: { name: 'Omas Blick', text: 'Wer in einer Welle zuerst nach der Torte greift, geht leer aus.', max: 1 },
  meister: { name: 'Meisterhand', text: 'Voll ausgebaute Geräte sättigen 30 % mehr.', max: 3 },
};
/** Waves between two choices. */
export const PERK_EVERY = 3;

/** Regulars with a refined palate: more of everything, and one special habit. */
export type EliteId = 'eilig' | 'panzer' | 'zaeh' | 'gierig';
export const ELITES: Record<EliteId, { name: string; text: string }> = {
  eilig: { name: 'Eiliger Feinschmecker', text: 'Läuft viel schneller als seine Freunde.' },
  panzer: { name: 'Steifer Feinschmecker', text: 'Sein gestärkter Kragen hält kleine Happen ab.' },
  zaeh: { name: 'Zäher Feinschmecker', text: 'Wird schnell wieder hungrig. Nicht zu lange warten!' },
  gierig: { name: 'Gieriger Feinschmecker', text: 'Nimmt gleich drei Stücke mehr mit.' },
};
export const ELITE_ORDER = Object.keys(ELITES) as EliteId[];
