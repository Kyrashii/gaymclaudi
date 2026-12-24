/**
 * The midnight café: an endless night in rounds. Three lost guests end it. Between two rounds
 * the player takes one of three charms, so every night turns into a different kitchen.
 */
import type { Rng } from '@kit/math';
import type { FurnitureId } from './data';

export interface Charm { name: string; text: string; pic: string; /** How often it can be taken in one night. */ max: number }
const charm = (name: string, text: string, pic: string, max = 1): Charm => ({ name, text, pic, max });
export const CHARMS = {
  kissen: charm('Kuschelkissen', 'Alle warten ein Fünftel länger', 'i-kruemelkissen', 3),
  kohlen: charm('Heiße Kohlen', 'Ofen und Eisen backen ein Drittel schneller', 'd-schnecke', 2),
  glut: charm('Ruhige Glut', 'Der goldene Moment dauert doppelt so lang', 'i-pilzlampe'),
  kanne: charm('Flinke Kanne', 'Getränke laufen schneller, der grüne Strich ist breiter', 'd-kaffee', 2),
  theke: charm('Lange Theke', 'Ein Teller mehr hat Platz', 'hand', 2),
  loeffel: charm('Zauberlöffel', 'Rühren geht doppelt so schnell', 'd-pudding'),
  zimt: charm('Zimtregen', 'Der Zimtzauber lädt um die Hälfte schneller', 'nelke', 2),
  mond: charm('Mondminute', 'Der Zimtzauber hält 4 Sekunden länger', 'i-mondlampe', 2),
  herz: charm('Neues Herz', 'Ein Leben dazu', 'herz', 9),
  schwung: charm('Schneller Schwung', 'Mehr Zeit für Kombos, und sie zählen doppelt', 'hase-s'),
  streusel: charm('Streuselregen', 'Alles obendrauf bringt 15 Punkte extra', 'jar-sterne'),
  gold: charm('Goldrausch', 'Ab fünf perfekten in Folge zählt Perfektes doppelt', 'stern'),
  engel: charm('Schutzengel', 'Nichts brennt mehr an', 'eule-s'),
  muetze: charm('Schlafmütze', 'In jeder Runde wird ein Fehler verschlafen', 'schaf-s'),
  schnuppe: charm('Sternschnuppe', 'Sofort 250 Punkte', 'd-schnuppe', 99),
  worte: charm('Warme Worte', 'Begrüßen schenkt die halbe Geduld zurück', 'maus-s'),
} satisfies Record<string, Charm>;
export type CharmId = keyof typeof CHARMS;

/** Every third round has a guest of honour with a rule. */
export interface Twist { name: string; text: string; crowd: number; patience: number; eat: number; wave: number; same?: boolean; dark?: boolean }
export const TWISTS: Twist[] = [
  { name: 'Mitternachtsbus', text: 'Alle kommen in Gruppen', crowd: 1.1, patience: 1, eat: 0.8, wave: 4 },
  { name: 'Stromausfall', text: 'Bestellungen verblassen. Zettel antippen macht Licht', crowd: 0.9, patience: 1, eat: 1, wave: 0, dark: true },
  { name: 'Schlafwandler', text: 'Jede Gruppe will genau das Gleiche', crowd: 1.15, patience: 0.95, eat: 0.8, wave: 4, same: true },
  { name: 'Geisterstunde', text: 'Alle haben es eilig', crowd: 1.15, patience: 0.72, eat: 0.5, wave: 0 },
];
export const twistOf = (round: number): Twist | null => (round % 3 ? null : TWISTS[(round / 3 - 1) % TWISTS.length]);

export interface NightState {
  round: number; lives: number; score: number;
  charms: Partial<Record<CharmId, number>>;
  /** Three charms to pick from while the café takes a breath. */
  offer: CharmId[] | null;
  /** The nightcap has already forgiven a guest this round. */
  dozed: boolean;
  lost: number; plates: number;
}
export const NIGHT_LEVEL = 8, LIVES = 3;
export const freshNight = (): NightState => ({ round: 1, lives: LIVES, score: 0, charms: {}, offer: null, dozed: false, lost: 0, plates: 0 });

/** How a round is filled: guests, seconds they arrive in, and how long they wait compared with the day. */
export function roundPlan(round: number, seats: number) {
  const t = twistOf(round);
  return {
    guests: Math.round(Math.min(5 + round * 1.45, 6 + seats * 3.4) * (t?.crowd ?? 1)),
    span: 21 + Math.min(round, 10) * 0.7,
    patience: 1.14 * 0.925 ** (round - 1) * (t?.patience ?? 1),
  };
}
export function offerCharms(rng: Rng, n: NightState, can: { bowl: boolean; tops: boolean; tray: number }): CharmId[] {
  const pool = (Object.keys(CHARMS) as CharmId[]).filter((id) => (n.charms[id] ?? 0) < CHARMS[id].max && !(id === 'herz' && n.lives >= 5) && !(id === 'loeffel' && !can.bowl) && !(id === 'streusel' && !can.tops) && !(id === 'theke' && can.tray >= 6));
  return rng.shuffle(pool).slice(0, 3);
}
/** Points for one plate. */
export function platePoints(n: NightState, o: { q: number; quick: boolean; combo: number; tops: number; streak: number }) {
  const { charms } = n, swing = Math.min(5, o.combo - 1) * 0.2 * (charms.schwung ? 2 : 1), rush = charms.gold && o.q === 3 && o.streak >= 5 ? 2 : 1;
  return Math.round(((o.q * 10 + (o.quick ? 10 : 0)) * rush + (charms.streusel ? o.tops * 15 : 0)) * (1 + swing));
}
/** Presents for getting this far for the first time. */
export const NIGHT_GIFTS: { round: number; gift?: FurnitureId; coins?: number }[] = [
  { round: 4, coins: 400 }, { round: 6, gift: 'nachtlaterne' }, { round: 9, gift: 'eulenuhr' }, { round: 12, coins: 6000 }, { round: 15, gift: 'mondsofa' }, { round: 20, gift: 'mondzimta' },
];
