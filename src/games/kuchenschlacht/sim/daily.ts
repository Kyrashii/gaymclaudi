import { Rng } from '@kit/math';
import { TOWERS, TWISTS, type TowerId, type TwistId } from './data';
import { MAPS } from './maps';

export interface Dish { day: string; map: string; kitchen: TowerId[]; twists: TwistId[]; seed: number }

/** Calendar day where the player is, like 2026-12-24. */
export const dayOf = (t: Date) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
/** Whether `b` is the day right after `a`. */
export const follows = (a: string, b: string) => { const d = new Date(`${a}T12:00`); d.setDate(d.getDate() + 1); return dayOf(d) === b; };

/** Twists that would cancel each other out or be cruel together. */
const CLASH: [TwistId, TwistId][] = [['gross', 'schwarm'], ['scharf', 'suess'], ['eilig', 'klein'], ['luft', 'gross'], ['luft', 'eilig'], ['reich', 'schwarm'], ['klein', 'luft']];
/** Damage that reaches fliers, and damage that works on armour. */
const AIR: TowerId[] = ['toaster', 'eis', 'nuss', 'popcorn', 'tee', 'pfeffer'], SOLID: TowerId[] = ['muffin', 'tee', 'pfeffer', 'nuss'];
const TASTY: Partial<Record<TwistId, string>> = { scharf: 'scharf', suess: 'suess' };

/** One map, a small kitchen and one or two house rules. The same day always serves the same dish. */
export function dishOf(day: string, maps: string[], things: TowerId[]): Dish {
  const seed = [...day].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7), rng = new Rng(seed);
  const pool = MAPS.filter((m) => maps.includes(m.id)), map = rng.pick(pool.length ? pool : MAPS.slice(0, 1));
  const twists: TwistId[] = [], want = rng.next() < 0.45 ? 2 : 1, fits = (t: TwistId) => !TASTY[t] || things.filter((x) => TOWERS[x].taste === TASTY[t]).length > 1;
  for (const t of rng.shuffle(Object.keys(TWISTS) as TwistId[])) if (twists.length < want && fits(t) && !twists.some((o) => CLASH.some(([a, b]) => (a === t && b === o) || (a === o && b === t)))) twists.push(t);
  const kitchen = new Set<TowerId>(), take = (list: TowerId[], n: number) => { for (const t of rng.shuffle([...list])) if (n > 0 && things.includes(t) && !kitchen.has(t)) { kitchen.add(t); n--; } };
  for (const t of twists) if (TASTY[t]) take(things.filter((x) => TOWERS[x].taste === TASTY[t] && x !== 'pudding'), 2);
  take(AIR, 2); take(SOLID, 1); take(things, Math.max(0, 5 - kitchen.size));
  return { day, map: map.id, kitchen: things.filter((t) => kitchen.has(t)), twists, seed };
}
