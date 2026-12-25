/**
 * Small surprises in the middle of a normal day. Each wants one quick answer from the thumb, pays a
 * little, and never ruins anything when it is missed.
 */
import type { Rng } from '@kit/math';
import type { PlaceId } from './data';

export type FunId = 'hickser' | 'elster' | 'kueken' | 'falter' | 'ballon' | 'schnuppe';
export interface FunInfo {
  name: string; text: string;
  /** Seconds until it is over. */
  time: number;
  /** How many taps it takes. */
  taps: number;
  done: string; missed: string; pic: string;
}
export const FUN: Record<FunId, FunInfo> = {
  hickser: { name: 'Schluckauf', text: 'Zimta hat Schluckauf! Streicheln!', time: 17, taps: 3, done: 'Aaah. Viel besser!', missed: 'Der Schluckauf ist von allein weg', pic: 'z-wald' },
  elster: { name: 'Glitzerdieb', text: 'Eine Elster! Rette die Taler', time: 26, taps: 1, done: 'Ertappt!', missed: 'Die Elster ist mit den Talern weg', pic: 'elster' },
  kueken: { name: 'Kükenalarm', text: 'Vier Küken ausgebüxt! Fang sie', time: 20, taps: 4, done: 'Alle wieder bei Mama!', missed: 'Mama Ente hat den Rest geholt', pic: 'kueken' },
  falter: { name: 'Goldfalter', text: 'Ein Goldfalter! Fang ihn', time: 13, taps: 1, done: 'Goldstaub für Nelke!', missed: 'Der Falter tanzt davon', pic: 'goldfalter' },
  ballon: { name: 'Ausreißer', text: 'Der Ballon fliegt weg! Festhalten', time: 10, taps: 1, done: 'Gerettet!', missed: 'Tschüss, Ballon', pic: 'ballon-0' },
  schnuppe: { name: 'Sternschnuppe', text: 'Sternschnuppe! Schnell antippen', time: 5.5, taps: 1, done: 'Wünsch dir was!', missed: 'Verglüht. Bald kommt die nächste', pic: 'stern' },
};
export const FUN_IDS = Object.keys(FUN) as FunId[];

export interface FunBit { x: number; y: number; tx: number; ty: number; heading: number; got: boolean }
export interface Fun {
  id: FunId; t: number; hits: number; bits: FunBit[];
  /** Way of the magpie, the table it is after, and what it carries. */
  path?: [number, number][]; at?: number; seat?: number; loot?: number; back?: boolean;
  /** Whose balloon it is. */
  guest?: number;
}

/** From day 3 on something happens once a day, later twice. */
export function funTimes(rng: Rng, o: { day: number; level: number; length: number }): number[] {
  if (o.day < 3) return [];
  return (o.level < 8 ? [rng.range(0.3, 0.66)] : [rng.range(0.16, 0.36), rng.range(0.58, 0.84)]).map((t) => t * o.length);
}
/** `can` leaves out what would make no sense right now. Something new comes before a repetition. */
export function pickFun(rng: Rng, place: PlaceId, late: boolean, known: FunId[], can: (id: FunId) => boolean): FunId {
  const open = FUN_IDS.filter((id) => can(id) && (id !== 'schnuppe' || late || place === 'sterne'));
  const fresh = open.filter((id) => !known.includes(id));
  return rng.weighted(fresh.length ? fresh : open, (id) => (id === 'kueken' && place === 'bucht') || (id === 'falter' && place === 'blueten') || (id === 'schnuppe' && place === 'sterne') || (id === 'elster' && place === 'stadt') ? 2 : 1);
}
/** Pocket money, worth a plate or two at every level. */
export const funPay = (level: number) => Math.round(5 + level ** 1.6);
