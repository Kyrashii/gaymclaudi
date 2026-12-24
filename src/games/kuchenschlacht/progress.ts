import type { Save } from '@kit/save';
import { CAKES, MEDALS, earned, type CakeId, type Count } from './orden';
import { BOOK, BOOK_ORDER, RECIPE_COSTS, type BookId, type GuestId, type Recipes, type TowerId } from './sim/data';
import { dayOf, dishOf, follows, type Dish } from './sim/daily';
import { COOKS, COOK_ORDER, type CookId } from './sim/koch';
import { MAPS, mapIndex } from './sim/maps';
import type { World } from './sim/world';

export interface ProgressData {
  stars: Record<string, number>; hard: Record<string, number>; endless: Record<string, number>;
  recipes: Recipes; met: GuestId[]; map: string; speed: number; tour: number; served: number; rescued: number;
  /** Kitchen things whose card has been shown. */
  known: TowerId[];
  /** Cook who comes along, cooks whose card has been shown, and whether one was ever sent somewhere. */
  cook: CookId; cooks: CookId[]; sent: boolean;
  counts: Partial<Record<Count, number>>; medals: string[]; /** Medals the player has looked at. */ seen: number; cake: CakeId;
  dish: Dish | null; stamps: number; stamped: string; streak: number;
}
export const FRESH: ProgressData = { stars: {}, hard: {}, endless: {}, recipes: {}, met: [], map: 'w1', speed: 1, tour: 0, served: 0, rescued: 0, known: [], cook: 'minka', cooks: [], sent: false, counts: {}, medals: [], seen: 0, cake: 'klassisch', dish: null, stamps: 0, stamped: '', streak: 0 };
/** Every third dish of the day pays a star. */
export const STAMPS = 3;

/** Everything that outlives a map. */
export class Progress {
  constructor(private save: Save<ProgressData>) {
    const d = this.data;
    // Saves from before the card list: whoever got past the toaster has seen the first eight things.
    if (!d.known.length && this.won('w1')) d.known = this.kitchen.filter((t) => t !== 'pudding' && t !== 'popcorn');
  }
  get data() { return this.save.data; }
  write() { this.save.write(); }

  open(id: string) { const i = mapIndex(id); return i === 0 || (this.data.stars[MAPS[i - 1].id] ?? 0) > 0; }
  won(id: string) { return (this.data.stars[id] ?? 0) > 0; }
  get furthest() { let i = 0; while (i < MAPS.length - 1 && this.won(MAPS[i].id)) i++; return i; }
  /** Kitchen things come with the maps. */
  get kitchen(): TowerId[] { return MAPS.slice(0, this.furthest + 1).flatMap((m) => (m.gift ? [m.gift] : [])); }

  /** Up to three stars per map, and three more for the hard order. */
  get earned() { const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0); return sum(this.data.stars) + sum(this.data.hard) + Math.floor(this.data.stamps / STAMPS); }
  get spent() { return BOOK_ORDER.reduce((s, id) => s + RECIPE_COSTS.slice(0, this.data.recipes[id] ?? 0).reduce((a, b) => a + b, 0), 0); }
  get free() { return this.earned - this.spent; }
  cost(id: BookId) { const n = this.data.recipes[id] ?? 0; return n < BOOK[id].length ? RECIPE_COSTS[n] : null; }
  canLearn(id: BookId) { const c = this.cost(id); return c !== null && c <= this.free && this.has(id); }
  /** Whether this chapter of the recipe book is of any use yet. */
  has(id: BookId) { return id === 'kueche' || (id === 'koch' ? this.team.length > 0 : this.kitchen.includes(id)); }
  learn(id: BookId) { if (!this.canLearn(id)) return false; this.data.recipes[id] = (this.data.recipes[id] ?? 0) + 1; this.write(); return true; }
  forget() { this.data.recipes = {}; this.write(); }

  /** Cooks that have joined so far, and the one who comes along. */
  get team(): CookId[] { return COOK_ORDER.filter((id) => this.won(COOKS[id].after)); }
  get cook(): CookId | undefined { const t = this.team; return t.includes(this.data.cook) ? this.data.cook : t[0]; }
  get newCook(): CookId | null { return this.team.find((id) => !this.data.cooks.includes(id)) ?? null; }

  /** Next kitchen thing the player owns but has not been shown. */
  get unseen(): TowerId | null { return this.kitchen.find((t) => !this.data.known.includes(t)) ?? null; }

  /* the dish of the day opens with the fourth map, when there is something to choose from */
  get dailyOpen() { return this.won('w3'); }
  dish(now = new Date()): Dish {
    const day = dayOf(now), d = this.data;
    // Kept, so that winning a map in the meantime does not change today's dish.
    if (d.dish?.day !== day) { d.dish = dishOf(day, MAPS.filter((m) => this.won(m.id)).map((m) => m.id), this.kitchen); this.write(); }
    return d.dish!;
  }
  get eaten() { return this.data.stamped === dayOf(new Date()); }

  count(id: Count, n = 1) { this.data.counts[id] = (this.data.counts[id] ?? 0) + n; }
  /** Medals earned since the last look. */
  award() { const all = earned(this.data), fresh = all.filter((id) => !this.data.medals.includes(id)); if (fresh.length) { this.data.medals.push(...fresh); this.write(); } return MEDALS.filter((m) => fresh.includes(m.id)); }
  hasCake(id: CakeId) { return id === CAKES[0] || MEDALS.some((m) => m.cake === id && this.data.medals.includes(m.id)); }

  /** Books a finished map. Returns what is new. */
  finish(w: World) {
    const d = this.data, id = w.map.id, before = this.furthest, { mode } = w.setup, waves = w.phase === 'won' ? w.wave : Math.max(0, w.wave - 1);
    let fresh = 0, record = false, stamp = false;
    d.served += w.served; d.rescued += w.thieves;
    if (mode !== 'endlos' && w.phase === 'won' && w.slices >= w.cakeSize) this.count('perfect');
    if (mode === 'tag') {
      const day = w.setup.day!;
      if (w.phase === 'won' && d.stamped !== day) { stamp = true; d.streak = d.stamped && follows(d.stamped, day) ? d.streak + 1 : 1; d.stamps++; d.stamped = day; if (d.stamps % STAMPS === 0) fresh = 1; }
    } else if (mode === 'endlos') { record = waves > (d.endless[id] ?? 0); if (record) d.endless[id] = waves; }
    else { const book = mode === 'hart' ? d.hard : d.stars, old = book[id] ?? 0; fresh = Math.max(0, w.stars - old); if (w.stars > old) book[id] = w.stars; }
    const next = this.furthest > before ? MAPS[this.furthest] : null;
    if (next) d.map = next.id;
    this.write();
    return { stars: w.stars, fresh, record, stamp, waves, next, medals: this.award(), gift: next?.gift ?? null };
  }
}
