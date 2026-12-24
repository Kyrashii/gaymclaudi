import type { ProgressData } from './progress';
import { GUESTS } from './sim/data';
import { MAPS } from './sim/maps';
import type { Icon } from './ui/icons';

/** Things counted across all games. */
export type Count = 'combos' | 'bosses' | 'masters' | 'perfect' | 'levers' | 'pudding' | 'films' | 'pancake' | 'early' | 'cooked' | 'chef' | 'perks' | 'elites' | 'tours' | 'grade' | 'finds' | 'stops';
/** Looks of the cake. The first one is always there. */
export const CAKES = ['klassisch', 'schoko', 'blaubeer', 'minze', 'regenbogen', 'nacht', 'zitrone', 'karamell', 'gold'] as const;
export type CakeId = (typeof CAKES)[number];
export const CAKE_NAMES: Record<CakeId, string> = { klassisch: 'Erdbeer-Sahne', schoko: 'Dreifach Schoko', blaubeer: 'Blaubeertraum', minze: 'Minzsplitter', regenbogen: 'Regenbogen', nacht: 'Sternennacht', zitrone: 'Zitronentraum', karamell: 'Karamellkrokant', gold: 'Goldstück' };

export interface Medal { id: string; name: string; text: string; icon: Icon; goal: number; value(d: ProgressData): number; cake?: CakeId }
const count = (id: Count) => (d: ProgressData) => d.counts[id] ?? 0;
const maps = (o: Record<string, number>, least = 1) => Object.values(o).filter((n) => n >= least).length;

export const MEDALS: Medal[] = [
  { id: 'satt1', name: 'Guten Appetit', text: '500 Gäste satt machen', icon: 'schaden', goal: 500, value: (d) => d.served },
  { id: 'satt2', name: 'Großküche', text: '5000 Gäste satt machen', icon: 'schaden', goal: 5000, value: (d) => d.served, cake: 'schoko' },
  { id: 'dieb', name: 'Haltet den Dieb', text: '50 Diebe mit ihrer Beute erwischen', icon: 'stueck', goal: 50, value: (d) => d.rescued },
  { id: 'kombi1', name: 'Das passt zusammen', text: '200 Kombis: klebrig und scharf, gefroren und salzig', icon: 'klebrig', goal: 200, value: count('combos') },
  { id: 'kombi2', name: 'Geschmacksexplosion', text: '3000 Kombis', icon: 'chili', goal: 3000, value: count('combos'), cake: 'minze' },
  { id: 'perfekt1', name: 'Kein Krümel fehlt', text: '5 Karten mit ganzer Torte schaffen', icon: 'stern', goal: 5, value: count('perfect') },
  { id: 'perfekt2', name: 'Unberührt', text: 'Auf 15 Karten alle drei Sterne holen', icon: 'stern', goal: 15, value: (d) => maps(d.stars, 3), cake: 'blaubeer' },
  { id: 'chef', name: 'Chefs satt', text: '5 Bosse satt machen', icon: 'panzer', goal: 5, value: count('bosses') },
  { id: 'meister', name: 'Meisterstücke', text: '25 Geräte voll ausbauen', icon: 'haken', goal: 25, value: count('masters') },
  { id: 'pfanne', name: 'Volltreffer', text: 'Mit einem Riesenpfannkuchen 12 Gäste treffen', icon: 'pfannkuchen', goal: 12, value: count('pancake') },
  { id: 'eilig', name: 'Nur herein', text: '50 Wellen früher rufen', icon: 'welle', goal: 50, value: count('early') },
  { id: 'pudding', name: 'Wackelkandidat', text: '20 Puddings restlos aufessen lassen', icon: 'suess', goal: 20, value: count('pudding') },
  { id: 'film', name: 'Bitte Platz nehmen', text: '30 Filme im Kinosaal zeigen', icon: 'salzig', goal: 30, value: count('films') },
  { id: 'hebel', name: 'Rückwärtsgang', text: '25-mal das Fließband umdrehen', icon: 'tempo', goal: 25, value: count('levers') },
  { id: 'buch', name: 'Alle kennen dich', text: `Alle ${Object.keys(GUESTS).length} Gäste treffen`, icon: 'gaestebuch', goal: Object.keys(GUESTS).length, value: (d) => d.met.length },
  { id: 'reise', name: 'Einmal um den Tisch', text: `Alle ${MAPS.length} Karten schaffen`, icon: 'flug', goal: MAPS.length, value: (d) => maps(d.stars), cake: 'regenbogen' },
  { id: 'hart', name: 'Eiserner Magen', text: '10 Karten auf Heißhunger schaffen', icon: 'chili', goal: 10, value: (d) => maps(d.hard) },
  { id: 'endlos', name: 'Ende offen', text: 'Im Endlosmodus Welle 25 schaffen', icon: 'endlos', goal: 25, value: (d) => Math.max(0, ...Object.values(d.endless)) },
  { id: 'koch1', name: 'Eingespieltes Team', text: '300 Gäste von deinen Köchen satt machen lassen', icon: 'fahne', goal: 300, value: count('cooked') },
  { id: 'koch2', name: 'Fünf Sterne', text: 'Köche 10-mal in einer Partie auf Stufe 5 bringen', icon: 'stern', goal: 10, value: count('chef') },
  { id: 'zutat', name: 'Geheimrezept', text: '50 Geheimzutaten in den Topf werfen', icon: 'suess', goal: 50, value: count('perks') },
  { id: 'fein', name: 'Für Kenner', text: '40 Feinschmecker satt machen', icon: 'teller', goal: 40, value: count('elites') },
  { id: 'tour1', name: 'Gute Fahrt', text: 'Eine Tortentour bis zum Ende schaffen', icon: 'wagen', goal: 1, value: count('tours'), cake: 'zitrone' },
  { id: 'tour2', name: 'Kofferraum voll', text: '15 verschiedene Mitbringsel finden', icon: 'koffer', goal: 15, value: count('finds'), cake: 'karamell' },
  { id: 'tour3', name: 'Goldene Route', text: 'Eine Tortentour auf Schärfegrad 3 schaffen', icon: 'chili', goal: 3, value: count('grade'), cake: 'gold' },
  { id: 'tour4', name: 'Immer der Nase nach', text: '100 Halte anfahren', icon: 'fahne', goal: 100, value: count('stops') },
  { id: 'tag1', name: 'Stammgast', text: '3 Tagesgerichte schaffen', icon: 'kaffee', goal: 3, value: (d) => d.stamps },
  { id: 'tag2', name: 'Lieblingstisch', text: '10 Tagesgerichte schaffen', icon: 'kaffee', goal: 10, value: (d) => d.stamps, cake: 'nacht' },
];
export const earned = (d: ProgressData) => MEDALS.filter((m) => m.value(d) >= m.goal).map((m) => m.id);
