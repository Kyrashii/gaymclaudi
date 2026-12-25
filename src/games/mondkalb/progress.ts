import type { Save } from '@kit/save';
import type { State } from './sim/rules';
import { ITEMS, type Item, type Plan } from './garden';
import { HATS, type Hat } from './hats';
import { FIRST } from './levels/daily';
import { MAIN, OWN, PER_WORLD, SISTER, WORLDS, levelId, type LevelRef } from './levels/index';

/** What can be earned in a level, as bits. */
export const HOME = 1, CLOVER = 2, PAR = 4;
export interface ProgressData { got: Record<string, number>; best: Record<string, number>; at: LevelRef; told: boolean; ended: boolean; hat: Hat | null; /** Hats the player has been shown. */ hatsSeen: number; garden: Plan; itemsSeen: number; /** Bit per world whose letter was opened. */ letters: number }
export const FRESH: ProgressData = { got: {}, best: {}, at: { world: 0, n: 0 }, told: false, ended: false, hat: null, hatsSeen: 0, garden: {}, itemsSeen: 0, letters: 0 };
/** Levels to finish before the next world opens; four may stay unsolved. */
export const TO_OPEN = 8;
/** Flocke's world lies beside the way and opens after this many levels, wherever they were solved. */
export const TO_SISTER = 20;

/** The level in progress. `map` guards against a level that was changed since. */
export interface RunData { ref: LevelRef | null; map: string; history: State[]; turns: number[] }

export class Progress {
  constructor(private save: Save<ProgressData>) {}
  get data() { return this.save.data; }
  write() { this.save.write(); }
  got(r: LevelRef) { return this.data.got[levelId(r)] ?? 0; }
  best(r: LevelRef): number | undefined { return this.data.best[levelId(r)]; }
  homes(world: number) { let n = 0; for (let i = 0; i < PER_WORLD; i++) if (this.got({ world, n: i }) & HOME) n++; return n; }
  /** Earned marks of one world, or of all. */
  marks(world?: number) { let n = 0; for (let w = world ?? 0; w <= (world ?? WORLDS.length - 1); w++) for (let i = 0; i < PER_WORLD; i++) { const g = this.got({ world: w, n: i }); n += (g & 1) + ((g >> 1) & 1) + ((g >> 2) & 1); } return n; }
  /** Every clover counts, those from the puzzles of the day too. */
  clovers() { return Object.values(this.data.got).filter((g) => g & CLOVER).length; }
  hats() { const n = this.clovers(); return HATS.filter((h) => h.at <= n).length; }
  stars() { return Object.values(this.data.got).filter((g) => g & PAR).length; }
  items() { const n = this.stars(); return ITEMS.filter((i) => i.at <= n).length; }
  /** Days in a row up to today; today may still be open. Days solved later count as well. */
  streak(today: number) { const has = (n: number) => !!(this.got({ world: -1, n }) & HOME); let n = 0; for (let d = has(today) ? today : today - 1; d >= FIRST && has(d); d--) n++; return n; }
  solved() { return WORLDS.reduce((n, _, w) => n + this.homes(w), 0); }
  open(world: number) { return world === 0 || world === SISTER ? world === 0 || this.solved() >= TO_SISTER : this.homes(world - 1) >= TO_OPEN; }
  /** Inside a world the next two unsolved levels are open, so one hard nut never blocks the way. */
  playable(r: LevelRef) { if (!this.open(r.world)) return false; let gaps = 0; for (let i = 0; i < r.n; i++) if (!(this.got({ world: r.world, n: i }) & HOME)) gaps++; return gaps < 2; }
  /** Where to go on from the title. */
  onward(): LevelRef { const { at } = this.data; return this.got(at) & HOME ? this.after(at) ?? at : at; }
  /** Flocke has found her way home and lives in the garden. */
  sister() { return this.homes(SISTER) >= TO_OPEN; }
  /** Finished worlds, which is how full the moon is. */
  moon() { return WORLDS.slice(0, MAIN).filter((_, w) => this.homes(w) === PER_WORLD).length; }
  finish(r: LevelRef, turns: number, par: number, clover: boolean) {
    const now = HOME | (clover ? CLOVER : 0) | (turns <= par ? PAR : 0);
    if (r.world === OWN) return { now, fresh: 0, all: now, opened: [] as number[], moon: 0, full: false, hat: null, item: null as Item | null };
    const id = levelId(r), before = this.data.got[id] ?? 0, moonBefore = this.moon(), hatsBefore = this.hats(), itemsBefore = this.items(), openBefore = WORLDS.map((_, w) => this.open(w));
    this.data.got[id] = before | now; this.data.best[id] = Math.min(this.data.best[id] ?? 999, turns);
    const opened = WORLDS.flatMap((_, w) => (this.open(w) && !openBefore[w] ? [w] : [])), next = r.world < 0 ? null : this.after(r); if (next) this.data.at = next;
    const full = this.moon() === MAIN && !this.data.ended; if (full) this.data.ended = true;
    this.write();
    return { now, fresh: now & ~before, all: before | now, opened, moon: this.moon() > moonBefore ? this.moon() : 0, full, hat: this.hats() > hatsBefore ? HATS[hatsBefore] : null, item: this.items() > itemsBefore ? (ITEMS[itemsBefore] as Item) : null };
  }
  /** Next level worth playing: the following one, else the first unsolved. */
  after(r: LevelRef): LevelRef | null {
    const flat = (i: number): LevelRef => ({ world: Math.floor(i / PER_WORLD), n: i % PER_WORLD }), all = WORLDS.length * PER_WORLD, here = r.world * PER_WORLD + r.n;
    if (here + 1 < all && this.playable(flat(here + 1))) return flat(here + 1);
    for (let i = 1; i < all; i++) { const c = flat((here + i) % all); if (this.playable(c) && !(this.got(c) & HOME)) return c; }
    return null;
  }
}
