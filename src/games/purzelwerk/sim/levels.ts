import type { Level } from './kinds';
import worlds from './worlds.json';
import days from './days.json';
import giants from './giants.json';

/** World -1 holds the machine of the day, `n` is then the day; world -2 is home-made, world -3 are the giants. */
export interface Ref { world: number; n: number }
export const PER_WORLD = 12, DAILY = -1, OWN = -2, GIANT = -3, LEVELS = worlds as unknown as Level[][], WORLD_COUNT = LEVELS.length;
/** Puzzles for the calendar with the world they look like. Only append: the date picks the place. */
export const DAYS = days as unknown as { world: number; level: Level }[];
/** Machines of double height, two for each world and in that order. */
export const GIANTS = giants as unknown as Level[];
/** So many puzzles of its world must be solved before a giant opens. */
export const giantAt = (n: number) => ({ world: n >> 1, need: n % 2 ? 8 : 3 });
export const id = (r: Ref) => `${r.world}-${r.n}`;

/** Days since 1970 on the player's own calendar. */
export const today = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
/** 24 December 2026. */
export const FIRST = 20811;
export const dayOf = (n: number) => DAYS[(((n - FIRST) % DAYS.length) + DAYS.length) % DAYS.length];
