import type { Save } from '@kit/save';
import { BOOK, BOOK_ORDER, RECIPE_COSTS, type BookId, type GuestId, type Recipes, type TowerId } from './sim/data';
import { MAPS, mapIndex } from './sim/maps';
import type { World } from './sim/world';

export interface ProgressData {
  stars: Record<string, number>; hard: Record<string, number>; endless: Record<string, number>;
  recipes: Recipes; met: GuestId[]; map: string; speed: number; tour: number; served: number; rescued: number;
}
export const FRESH: ProgressData = { stars: {}, hard: {}, endless: {}, recipes: {}, met: [], map: 'w1', speed: 1, tour: 0, served: 0, rescued: 0 };

/** Everything that outlives a map. */
export class Progress {
  constructor(private save: Save<ProgressData>) {}
  get data() { return this.save.data; }
  write() { this.save.write(); }

  open(id: string) { const i = mapIndex(id); return i === 0 || (this.data.stars[MAPS[i - 1].id] ?? 0) > 0; }
  won(id: string) { return (this.data.stars[id] ?? 0) > 0; }
  get furthest() { let i = 0; while (i < MAPS.length - 1 && this.won(MAPS[i].id)) i++; return i; }
  /** Kitchen things come with the maps. */
  get kitchen(): TowerId[] { return MAPS.slice(0, this.furthest + 1).flatMap((m) => (m.gift ? [m.gift] : [])); }

  /** Up to three stars per map, and three more for the hard order. */
  get earned() { const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0); return sum(this.data.stars) + sum(this.data.hard); }
  get spent() { return BOOK_ORDER.reduce((s, id) => s + RECIPE_COSTS.slice(0, this.data.recipes[id] ?? 0).reduce((a, b) => a + b, 0), 0); }
  get free() { return this.earned - this.spent; }
  cost(id: BookId) { const n = this.data.recipes[id] ?? 0; return n < BOOK[id].length ? RECIPE_COSTS[n] : null; }
  canLearn(id: BookId) { const c = this.cost(id); return c !== null && c <= this.free && (id === 'kueche' || this.kitchen.includes(id)); }
  learn(id: BookId) { if (!this.canLearn(id)) return false; this.data.recipes[id] = (this.data.recipes[id] ?? 0) + 1; this.write(); return true; }
  forget() { this.data.recipes = {}; this.write(); }

  /** Books a finished map. Returns what is new. */
  finish(w: World) {
    const d = this.data, id = w.map.id, before = this.furthest, { mode } = w.setup, waves = w.phase === 'won' ? w.wave : Math.max(0, w.wave - 1);
    let fresh = 0, record = false;
    d.served += w.served; d.rescued += w.thieves;
    if (mode === 'endlos') { record = waves > (d.endless[id] ?? 0); if (record) d.endless[id] = waves; }
    else { const book = mode === 'hart' ? d.hard : d.stars, old = book[id] ?? 0; fresh = Math.max(0, w.stars - old); if (w.stars > old) book[id] = w.stars; }
    const next = this.furthest > before ? MAPS[this.furthest] : null;
    if (next) d.map = next.id;
    this.write();
    return { stars: w.stars, fresh, record, waves, next, gift: next?.gift ?? null };
  }
}
