import type { Save } from '@kit/save';
import { DRESS, type Dress } from './models/dress';
import type { Item } from './sim/kinds';
import { GIANT, GIANTS, PER_WORLD, WORLD_COUNT, type Ref, giantAt, id } from './sim/levels';

export const HOME = 8, TO_OPEN = 8;
export interface Data {
  /** Berries as bits 1, 2, 4 and "Purzel came home" as 8, per puzzle. */
  got: Record<string, number>;
  /** What the player last built in each puzzle. */
  built: Record<string, Item[]>;
  at: Ref; dress: Dress | null; seen: number; letters: number; ended: boolean; helped: boolean;
}
export const FRESH: Data = { got: {}, built: {}, at: { world: 0, n: 0 }, dress: null, seen: 0, letters: 0, ended: false, helped: false };
const bits = (n: number) => (n & 1) + ((n >> 1) & 1) + ((n >> 2) & 1);

export class Progress {
  constructor(private save: Save<Data>) {}
  get data() { return this.save.data; }
  write() { this.save.write(); }
  got(r: Ref) { return this.data.got[id(r)] ?? 0; }
  homes(world: number) { let n = 0; for (let i = 0; i < PER_WORLD; i++) if (this.got({ world, n: i }) & HOME) n++; return n; }
  berries(world?: number) { let n = 0; for (const [k, v] of Object.entries(this.data.got)) if (world === undefined || k.startsWith(`${world}-`)) n += bits(v); return n; }
  open(world: number) { return world === 0 || (world < WORLD_COUNT && this.homes(world - 1) >= TO_OPEN); }
  /** Two more than are solved are always open, so nobody hangs on one puzzle. */
  playable(r: Ref) { return r.world < 0 || (this.open(r.world) && r.n < this.homes(r.world) + 3) || (this.got(r) & HOME) > 0; }
  giant(n: number) { const { world, need } = giantAt(n); return this.open(world) && this.homes(world) >= need; }
  /** Giants that wait to be solved. */
  waiting() { return GIANTS.map((_, n) => n).filter((n) => this.giant(n) && !(this.got({ world: GIANT, n }) & HOME)); }
  dresses() { const b = this.berries(); return DRESS.filter((d) => d.at <= b).length; }
  solvedAll() { for (let w = 0; w < WORLD_COUNT; w++) if (this.homes(w) < PER_WORLD) return false; return true; }
  /** The puzzle for the big button. */
  onward(): Ref {
    const { at } = this.data; if (!(this.got(at) & HOME)) return at;
    for (let step = 0; step < WORLD_COUNT * PER_WORLD; step++) { const i = (at.world * PER_WORLD + at.n + step) % (WORLD_COUNT * PER_WORLD), r = { world: Math.floor(i / PER_WORLD), n: i % PER_WORLD }; if (!(this.got(r) & HOME) && this.playable(r)) return r; }
    return at;
  }
  after(r: Ref): Ref | null {
    if (r.world === GIANT) { const all = this.waiting(), n = all.find((q) => q > r.n) ?? all[0]; return n === undefined ? null : { world: GIANT, n }; }
    if (r.world < 0) return null; const next = r.n + 1 < PER_WORLD ? { world: r.world, n: r.n + 1 } : { world: r.world + 1, n: 0 };
    return next.world < WORLD_COUNT && this.playable(next) ? next : null;
  }
  finish(r: Ref, berries: number) {
    const before = this.got(r), had = this.dresses(), open = this.open(r.world + 1), giants = this.waiting(); this.data.got[id(r)] = before | berries | HOME;
    const now = this.dresses(), ending = !this.data.ended && r.world === WORLD_COUNT - 1 && this.homes(r.world) >= TO_OPEN; if (ending) this.data.ended = true; this.write();
    return { fresh: berries & ~before, all: this.got(r) & 7, first: !(before & HOME), dress: now > had ? DRESS[now - 1] : null, giant: r.world >= 0 && this.waiting().some((n) => !giants.includes(n)), world: r.world >= 0 && !open && this.open(r.world + 1) ? r.world + 1 : 0, ending };
  }
  streak(today: number) { let n = 0; for (let d = this.got({ world: -1, n: today }) & HOME ? today : today - 1; this.got({ world: -1, n: d }) & HOME; d--) n++; return n; }
}
