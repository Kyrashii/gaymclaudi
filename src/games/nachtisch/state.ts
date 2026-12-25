import { LEVELS } from './data/levels';
import times from './data/zeiten.json';
import type { Help } from './sim/world';

export interface NightRun { seed: number; day: number; n: number; hearts: number; score: number; helps: Help[]; pick: string[] | null }
export interface State {
  /** Per flat: stars as bits (1 everything, 2 unseen, 4 quick), best time. */
  done: Record<string, { s: number; best: number }>;
  crumbs: number; caps: string[]; cap: string; cups: number[]; cup: number; helps: Help[]; help: Help | null;
  book: Record<string, number>; talks: string[]; ended: boolean;
  night: { best: number; far: number; day: number; dayBest: number };
  run: NightRun | null;
  /** The flat that was open when the tab closed. */
  open: { id: string; help: Help | null; world: Record<string, unknown> } | null;
}
export const FRESH: State = { done: {}, crumbs: 0, caps: ['blau'], cap: 'blau', cups: [0], cup: 0, helps: [], help: null, book: {}, talks: [], ended: false, night: { best: 0, far: 0, day: -1, dayBest: 0 }, run: null, open: null };

export const ALL = 1, UNSEEN = 2, QUICK = 4;
/** The solver only sneaks, but it sees everything coming. People run and look around, so they get a good deal more. */
export const goal = (id: string) => Math.ceil(((times as Record<string, number>)[id] * 1.5 + 12) / 5) * 5;
export const stars = (s: State, id: string) => { const b = s.done[id]?.s ?? 0; return (b & 1) + ((b >> 1) & 1) + ((b >> 2) & 1); };
export const total = (s: State) => LEVELS.reduce((n, l) => n + stars(s, l.id), 0);
/** Open are the flats behind a finished one; two may be missing on the way, so nobody gets stuck. */
export function isOpen(s: State, i: number) { const missing = LEVELS.slice(0, i).filter((l) => !s.done[l.id]).length; return missing === 0 || (missing <= 1 && LEVELS[i].floor === LEVELS.find((l) => !s.done[l.id])!.floor); }
export const next = (s: State) => LEVELS.find((l) => !s.done[l.id]) ?? null;
export const nightOpen = (s: State) => LEVELS.slice(0, 5).every((l) => s.done[l.id]);
/** Days since the first night, in local time. */
export const today = () => { const d = new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 11, 25)) / 864e5); };
