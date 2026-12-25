/** What lasts: gear, logbook, hotel, story. */
import type { Save } from '@kit/save';
import { CREATURES, GEAR, GUARDIANS, ISLANDS, LURES, REGIONS, REGION_IDS, creature, harborOf, ofRegion, price, type GateId, type GearId, type LureId, type PersonId, type RegionId } from './sim/data';
import { isTrophy, type Catch, type Kit } from './sim/deep';
import { QUESTS, STORY, goalCount, quest, type Goal, type Quest } from './sim/quests';
import { EMPTY, SLOTS, THINGS, comfort, things, type Floor, type ThingId } from './sim/moebel';
import { prize, type Medal } from './sim/pokal';
import type { SeaState } from './sim/sea';

export interface Entry { n: number; best: number; perfect: boolean; shiny: boolean }
export interface Data {
  sea: SeaState; pearls: number; bucket: Catch[]; log: Record<string, Entry>; guests: Record<string, number>;
  gear: Record<GearId, number>; lures: LureId[]; lure: LureId; gates: GateId[];
  islands: string[]; chests: number; perfects: number;
  /** Quests whose opening talk has been heard, and finished ones. */
  open: string[]; done: string[]; seen: string[];
  /** When the hotel tips were last picked up, in game days. */
  tips: number; stars: number; map: string; earned: number;
  /** Guardians that got away. */
  tries: Record<string, number>;
  /** Furniture bought so far, and where it stands. A piece can stand on every floor at once. */
  things: ThingId[]; rooms: Partial<Record<RegionId, Floor>>;
  cups: Partial<Record<RegionId, { best: number; medal: Medal }>>;
}
export const FRESH: Data = {
  sea: { x: 14, y: 146, heading: 0.7, clock: 0.08, empty: {} }, pearls: 0, bucket: [], log: {}, guests: {},
  gear: { schnur: 0, rute: 0, spule: 0, segel: 0, eimer: 0, laterne: 0, anhaenger: 0 }, lures: ['krume'], lure: 'krume', gates: [],
  islands: [], chests: 0, perfects: 0, open: [], done: [], seen: [], tips: 0, stars: 0, map: '', earned: 0, tries: {}, things: ['ananas', 'wimpel'], rooms: {}, cups: {},
};
/** Logbook stars and what the harbour master gives for them. */
export const STAR_GIFTS: [stars: number, pearls: number][] = [[10, 150], [25, 400], [45, 1000], [70, 2400], [100, 5000], [135, 9000], [170, 15000], [216, 40000]];

export class Progress {
  constructor(private save: Save<Data>) {}
  get data() { return this.save.data; }
  write() { this.save.write(); }
  reset() { this.save.reset(); }

  gear(id: GearId) { return GEAR[id].steps[this.data.gear[id]]; }
  get kit(): Kit { return { line: this.gear('schnur'), rod: this.gear('rute'), reel: this.gear('spule'), light: this.gear('laterne'), luck: this.gear('anhaenger'), lure: this.data.lure }; }
  cost(id: GearId) { return GEAR[id].cost[this.data.gear[id]] ?? null; }
  private pay(n: number) { if (this.data.pearls < n) return false; this.data.pearls -= n; return true; }
  earn(n: number) { this.data.pearls += n; this.data.earned += n; }
  upgrade(id: GearId) { const c = this.cost(id); if (c === null || !this.pay(c)) return false; this.data.gear[id]++; this.write(); return true; }
  lureOpen(id: LureId) { return this.reached(LURES[id].region); }
  buyLure(id: LureId) { if (this.data.lures.includes(id) || !this.lureOpen(id) || !this.pay(LURES[id].cost)) return false; this.data.lures.push(id); this.data.lure = id; this.write(); return true; }
  reached(r: RegionId) { const { gate } = REGIONS[r]; return !gate || this.data.gates.includes(gate.item); }

  /* logbook */
  get full() { return this.data.bucket.length >= this.gear('eimer'); }
  /** Writes a catch down. The guest itself still needs a place in the tub. */
  note(c: Catch) {
    const { log } = this.data, old = log[c.id], k = creature(c.id), e: Entry = old ?? { n: 0, best: 0, perfect: false, shiny: false }, before = this.starsOf(c.id);
    const fresh = !old, record = c.cm > e.best && !fresh;
    log[c.id] = { n: e.n + 1, best: Math.max(e.best, c.cm), perfect: e.perfect || c.perfect || c.id === 'luma', shiny: e.shiny || c.shiny };
    if (c.perfect) this.data.perfects++;
    if (k.rarity < 4 && !this.full) this.data.bucket.push(c);
    return { fresh, record, stars: this.starsOf(c.id), before };
  }
  /** Caught in a cup and let go again: that counts for the page, not for the hotel. */
  see(c: Catch) { const full = this.data.bucket; this.data.bucket = []; this.note(c); this.data.bucket = full; }
  /** Found, a big one, a perfect catch. */
  starsOf(id: string) { const e = this.data.log[id]; return e ? 1 + Number(isTrophy(creature(id), e.best)) + Number(e.perfect) : 0; }
  get stars() { return CREATURES.reduce((n, c) => n + this.starsOf(c.id), 0); }
  species(r?: RegionId) { return (r ? ofRegion(r) : CREATURES).filter((c) => this.data.log[c.id]).length; }
  get starGift() { return STAR_GIFTS[this.data.stars] ?? null; }
  takeStarGift() { const g = this.starGift; if (!g || this.stars < g[0]) return 0; this.data.stars++; this.earn(g[1]); this.write(); return g[1]; }

  /* hotel */
  worth(c: Catch) { return Math.round(price(creature(c.id), c.cm, c.shiny) * (c.perfect ? 1.25 : 1)); }
  checkIn() {
    const { bucket, guests } = this.data, sum = bucket.reduce((n, c) => n + this.worth(c), 0), fresh = new Set<string>(), n = bucket.length;
    for (const c of bucket) { if (!guests[c.id]) fresh.add(c.id); guests[c.id] = (guests[c.id] ?? 0) + 1; }
    this.data.bucket = []; this.earn(sum); this.write();
    return { sum, n, fresh: [...fresh] };
  }
  get guestCount() { return Object.values(this.data.guests).reduce((a, b) => a + b, 0); }
  /** Every species in the house tips once a day, for at most three days. */
  get tipsPerDay() { return Math.round(REGION_IDS.reduce((n, r) => { const here = this.residents(r); return n + here.reduce((m, id) => m + REGIONS[r].worth * [0, 3, 6, 15, 0][creature(id).rarity], 0) * comfort(this.floor(r), here); }, 0)); }
  residents(r: RegionId) { return ofRegion(r).filter((c) => c.rarity < 4 && this.data.guests[c.id]).map((c) => c.id); }
  floor(r: RegionId): Floor { return this.data.rooms[r] ?? EMPTY; }
  /** Puts a piece into a place, buying it first if need be. A piece that already stands on this floor moves over. */
  furnish(r: RegionId, slot: number, id: ThingId | null) {
    const d = this.data;
    if (id) { if (!!THINGS[id].hangs !== SLOTS[slot].hangs) return false; if (!d.things.includes(id)) { if (!this.reached(THINGS[id].region) || !this.pay(THINGS[id].cost)) return false; d.things.push(id); } }
    d.rooms[r] = this.floor(r).map((t, i) => (i === slot ? id : t === id ? null : t)); this.write(); return true;
  }

  /* cups */
  /** Cups are held in every sea one can sail to, as soon as Moosbart has been met. */
  cupOpen(r: RegionId) { return this.data.done.includes('h5') && this.reached(r); }
  /** Writes a result down and returns the pearls for new medals. */
  noteCup(r: RegionId, points: number, medal: Medal) {
    const old = this.data.cups[r] ?? { best: 0, medal: 0 as Medal }; let won = 0;
    for (let m = old.medal + 1; m <= medal; m++) won += prize(r, m as Medal);
    this.data.cups[r] = { best: Math.max(old.best, points), medal: Math.max(old.medal, medal) as Medal }; this.earn(won); this.write(); return { won, record: points > old.best && old.best > 0 };
  }
  get medals() { return Object.values(this.data.cups).reduce((n, c) => n + c.medal, 0); }
  get tips() { return Math.floor(this.tipsPerDay * Math.min(3, Math.max(0, this.data.sea.clock - this.data.tips))); }
  takeTips() { const n = this.tips; if (n > 0) { this.data.tips = this.data.sea.clock; this.earn(n); this.write(); } return n; }

  /* islands */
  land(id: string) { if (this.data.islands.includes(id)) return false; this.data.islands.push(id); this.write(); return true; }
  noteGift(id: string) { return Math.round(18 * REGIONS[ISLANDS.find((i) => i.id === id)!.region].worth); }

  /* quests */
  get story(): Quest | null { const id = STORY.find((q) => !this.data.done.includes(q)); return id ? quest(id) : null; }
  have(g: Goal): number {
    const d = this.data;
    switch (g.t) {
      case 'caught': return d.log[g.id]?.n ?? 0;
      case 'catches': return Object.values(d.log).reduce((n, e) => n + e.n, 0);
      case 'species': return this.species(g.r);
      case 'guests': return this.guestCount;
      case 'islands': return ISLANDS.filter((i) => i.region === g.r && d.islands.includes(i.id)).length;
      case 'land': return Number(d.islands.includes(g.id));
      case 'chests': return d.chests;
      case 'perfect': return d.perfects;
      case 'gear': return Number(d.gear[g.id] >= g.level);
      case 'trophy': return Number((d.log[g.id]?.best ?? 0) >= g.cm);
      case 'things': return things(d.rooms);
      case 'medals': return this.medals;
      case 'guardian': return Number(!!d.log[GUARDIANS[g.r]]);
    }
  }
  ready(q: Quest) { return this.have(q.goal) >= goalCount(q.goal); }
  /** What somebody has to say: hand in first, then the story, then a favour. */
  talk(who: PersonId, region: RegionId): { quest: Quest; part: 'start' | 'end' } | null {
    const { open, done } = this.data, s = this.story, here = (q: Quest) => q.who === who;
    const end = QUESTS.find((q) => here(q) && open.includes(q.id) && !done.includes(q.id) && this.ready(q)); if (end) return { quest: end, part: 'end' };
    if (s && here(s) && !open.includes(s.id)) return { quest: s, part: 'start' };
    const side = QUESTS.find((q) => !q.main && here(q) && !open.includes(q.id) && (!q.after || done.includes(q.after)) && (q.who !== 'flint' || q.region === region || this.reached(q.region)) && done.includes('h1'));
    return side ? { quest: side, part: 'start' } : null;
  }
  accept(q: Quest) { if (!this.data.open.includes(q.id)) this.data.open.push(q.id); this.write(); }
  finish(q: Quest) {
    const d = this.data;
    if (d.done.includes(q.id)) return;
    d.done.push(q.id); this.earn(q.pearls);
    if (q.gate && !d.gates.includes(q.gate)) d.gates.push(q.gate);
    if (q.lure && !d.lures.includes(q.lure)) d.lures.push(q.lure);
    // The next chapter is known at once, so the compass never goes quiet.
    const next = this.story; if (next && next.goal.t === 'land') d.open.push(next.id);
    this.write();
  }
  get active() { const { open, done } = this.data; return QUESTS.filter((q) => open.includes(q.id) && !done.includes(q.id)).sort((a, b) => Number(!!b.main) - Number(!!a.main)); }
  /** Creatures somebody has asked for turn up more often. */
  get wanted() { return this.active.flatMap((q) => (q.goal.t === 'caught' || q.goal.t === 'trophy') && !this.ready(q) ? [q.goal.id] : []); }
  /** The guardian that shows itself because the story has got there. */
  get lair(): RegionId | null { const q = this.active.find((a) => a.goal.t === 'guardian'); return q && !this.ready(q) ? (q.goal as { r: RegionId }).r : null; }
  /** Tamed guardians drop by again until their page has all three stars. */
  get lairs(): RegionId[] { const { lair } = this; return REGION_IDS.filter((r) => r === lair || (this.data.log[GUARDIANS[r]] && !this.data.log[GUARDIANS[r]].perfect)); }
  /** Harbours with a lit tower, for the gull post. */
  get harbors() { return REGION_IDS.filter((r) => this.data.islands.includes(harborOf(r).id)); }
  get ended() { return this.data.done.includes('s3'); }
}
