/**
 * One opening day. No drawing in here: the view reads `s`, plays `events`, and calls the
 * hand functions (press, release, tapOven, stir, ...) when a thumb does something.
 * `s` is plain data, so a day survives a killed tab as JSON.
 */
import { Rng, clamp } from '@kit/math';
import {
  DISHES, FRIENDS, HELPERS, KINDS, SPECIES, STATION_ORDER, TOPPINGS, UPGRADES, dish, priceOf,
  type DishId, type EventId, type HelperId, type Kind, type PlaceId, type StationId, type ToppingId, type UpgradeId,
} from './data';
import { FEASTS, FEAST_LENGTH } from './feste';
import { perkOf, type Pupils } from './lehrlinge';
import { freshNight, offerCharms, platePoints, roundPlan, twistOf, type CharmId, type NightState } from './nacht';
import { FUN, funPay, funTimes, pickFun, type Fun, type FunId } from './trubel';
import { blockedTiles, cosiness, doorX, findPath, seatsOf, type Room, type SeatSpot } from './room';

export interface DaySetup {
  seed: number; day: number; level: number; place: PlaceId; event: EventId;
  /** The dish everybody craves on a `heimlich` day. */
  craving?: DishId;
  /** The feast of this place instead of a normal day. */
  feast?: boolean;
  /** The endless midnight café: rounds, lives and charms instead of a day and money. */
  night?: boolean;
  menu: DishId[]; toppings: ToppingId[];
  served: Partial<Record<DishId, number>>;
  room: Room; up: Record<UpgradeId, number>; team: [HelperId, number][];
  /** Friendship points so far; regulars with all four hearts come less often. */
  friends: Partial<Record<Kind, number>>;
  /** Cafés of the young snails, and the surprises already known. */
  pupils?: Pupils; known?: FunId[];
}
export type Quality = 1 | 2 | 3;
export type Phase = 'queue' | 'in' | 'think' | 'wait' | 'served' | 'eat' | 'out' | 'gone';
export interface Guest {
  id: number; kind: Kind; friend: boolean; critic: boolean; seat: number;
  phase: Phase; t: number;
  /** Tile coordinates; y below 0 is outside. */
  x: number; y: number; step: number; heading: number;
  dish: DishId; tops: ToppingId[];
  left: number; max: number; rounds: number;
  mood: 0 | 1 | 2 | 3; q: Quality | 0;
  /** What lies on the table when the guest gets up. */
  pays: number;
  /** Already got a friendly word today. */
  greeted?: boolean;
  /** Seconds until a faded order shows again as a question mark (lantern night). */
  lit?: number;
  /** How many plates this one was in a quick row. */
  combo?: number;
}
/** The pigeon waits at the window until every plain dish on the list is in the box. */
export interface Parcel { items: { dish: DishId; q: Quality | 0 }[]; left: number; max: number }
export interface Plate { id: number; dish: DishId; tops: ToppingId[]; q: Quality }
interface Slot { dish: DishId; t: number; side: 0 | 1; q: Quality }
interface Waiter { x: number; y: number; path: [number, number][]; i: number; job: { kind: 'clear' | 'bring'; seat: number; plate: Plate | null } | null; rest: number; heading: number }
export interface DayStats { served: number; perfect: number; angry: number; tops: number; magic: number; best: number; tags: Record<string, number>; dishes: Partial<Record<DishId, number>>; friends: Partial<Record<Kind, number>>; sales: number; tips: number; goods: number; rep: number; parcels?: number; greeted?: number; combo?: number; points?: number; due?: number; fun?: number; met?: FunId[] }

export interface DayState {
  time: number; length: number; over: boolean; nextId: number; rng: number;
  plan: { t: number; kind: Kind; friend?: boolean; critic?: boolean; dish?: DishId; like?: number }[];
  guests: Guest[];
  /** Coins waiting on each table. The chair stays taken until somebody picks them up. */
  coins: number[];
  cup: { dish: DishId; fill: number; held: boolean } | null;
  oven: (Slot | null)[]; iron: (Slot | null)[];
  bowl: { dish: DishId; turns: number; need: number; since: number } | null;
  tray: (Plate | null)[];
  streak: number; flow: number; magic: number;
  waiter: Waiter | null; timers: Partial<Record<HelperId, number>>;
  stats: DayStats;
  /** Missing in days that were saved before the post came. */
  parcel?: Parcel | null; post?: number[]; combo?: { n: number; left: number }; last?: { wave: number; dish: DishId; tops: ToppingId[] };
  night?: NightState;
  /** The surprise going on right now, and when the next ones start. */
  fun?: Fun | null; funs?: number[];
}

export type DayEvent =
  | { t: 'door'; guest: number } | { t: 'order'; guest: number } | { t: 'start'; st: StationId; slot: number; dish: DishId }
  | { t: 'done'; st: StationId; slot: number; plate: Plate; tray: number; by?: HelperId } | { t: 'golden' | 'burnt'; st: StationId; slot: number } | { t: 'flip'; slot: number; q: Quality }
  | { t: 'spill' } | { t: 'nope'; why: 'tray' | 'raw' | 'match' | 'top' | 'busy' | 'magic'; st?: StationId; tray?: number }
  | { t: 'top'; top: ToppingId; tray: number; by?: HelperId } | { t: 'serve'; guest: number; tray: number; plate: Plate; by?: HelperId } | { t: 'served'; guest: number; pay: number; q: Quality; mood: number }
  | { t: 'pay'; seat: number; coins: number } | { t: 'collect'; seat: number; coins: number; by?: HelperId } | { t: 'angry'; guest: number } | { t: 'turned'; guest: number }
  | { t: 'magic' | 'magicReady' | 'magicEnd' | 'closing' | 'over' } | { t: 'toss'; tray: number }
  | { t: 'parcel' | 'parcelLost' } | { t: 'pack'; tray: number; item: number; plate: Plate } | { t: 'packed'; pay: number; q: Quality } | { t: 'streak'; n: number } | { t: 'greet' | 'lit'; guest: number } | { t: 'combo'; n: number; guest: number }
  | { t: 'fun'; id: FunId } | { t: 'funTap'; id: FunId; bit: number; left: number } | { t: 'funDone' | 'funMissed'; id: FunId; pay: number; x: number; y: number } | { t: 'hick' }
  | { t: 'round' | 'breath' } | { t: 'life'; left: number; guest: number } | { t: 'dozed'; guest: number };

/** Seconds in which the next plate still counts as the same swing. */
export const COMBO = 1.6;
const WALK = 2.7, FLY = 0.42;
const same = (a: ToppingId[], b: ToppingId[]) => a.length === b.length && a.every((t) => b.includes(t));
const within = (a: ToppingId[], b: ToppingId[]) => a.every((t) => b.includes(t));

/** Where the numbers for the current kitchen come from; menus show the same ones. */
export function kitchen(up: Record<UpgradeId, number>) {
  const glow = 1 + up.glut * 0.25;
  return {
    menu: 2 + up.karte, ovens: 2 + up.ofen, irons: up.eisen ? 1 + up.platte : 0, bowl: up.schuessel > 0, tray: 3 + up.tablett,
    band: 0.17 * [1, 1.3, 1.6][up.kanne], turnsOff: up.besen, team: 1 + up.team, magic: [6, 9, 12][up.zauber],
    oven: { perfect: 2.8 * glow, good: 5.6 * glow, burnt: 7.5 * glow }, iron: { perfect: 1.9 * glow, good: 3.9 * glow, burnt: 5.4 * glow },
  };
}
export const CUP_LINE = 0.78;
export const stationOpen = (up: Record<UpgradeId, number>, st: StationId) => st === 'tasse' || st === 'ofen' || (st === 'eisen' ? up.eisen > 0 : up.schuessel > 0);

export class Day {
  readonly seats: SeatSpot[]; k: ReturnType<typeof kitchen>; readonly cosy: number;
  readonly door: number;
  events: DayEvent[] = [];
  s: DayState;
  private rng: Rng; private blocked: Uint8Array;
  /** Rules of the feast, or null on a normal day. */
  readonly feast;
  private helper: Partial<Record<HelperId, number>>;
  /** What the young snails add at home. */
  private readonly bonus;
  private luck: Rng;

  constructor(readonly setup: DaySetup, from?: DayState) {
    this.feast = setup.feast ? FEASTS[setup.place] : null;
    this.seats = seatsOf(setup.room).filter((s) => s.path.length);
    this.k = kitchen(setup.up); const { pupils } = setup, glow = 1 + perkOf(pupils, 'glow');
    this.bonus = { flow: 1 + perkOf(pupils, 'flow'), patience: 1 + perkOf(pupils, 'patience'), tips: 1 + perkOf(pupils, 'tips'), post: 1 + perkOf(pupils, 'post') };
    this.k.magic += perkOf(pupils, 'magic'); for (const w of [this.k.oven, this.k.iron]) { w.perfect *= glow; w.good *= glow; w.burnt *= glow; }
    // Surprises roll their own dice, so they never change who comes to eat.
    this.luck = new Rng(setup.seed ^ 0x5eed);
    this.cosy = cosiness(setup.room).total; this.door = doorX(setup.room);
    this.blocked = blockedTiles(setup.room);
    this.helper = Object.fromEntries(setup.team);
    this.rng = new Rng(setup.seed);
    if (from) { this.s = structuredClone(from); this.rng.state = from.rng; if (this.s.cup) this.s.cup.held = false; this.tune(); return; }
    const length = setup.night ? 1e9 : this.feast ? FEAST_LENGTH : setup.day === 1 ? 75 : Math.min(165, 105 + setup.level * 3);
    this.s = {
      time: 0, length, over: false, nextId: 1, rng: 0, plan: setup.night ? this.crowd(freshNight(), 0) : this.plan(length), guests: [], coins: this.seats.map(() => 0),
      cup: null, oven: Array(this.k.ovens).fill(null), iron: Array(this.k.irons).fill(null), bowl: null, tray: Array(this.k.tray).fill(null),
      streak: 0, flow: 0, magic: 0, parcel: null, post: this.post(length), fun: null, funs: this.feast || setup.night ? [] : funTimes(this.luck, { day: setup.day, level: setup.level, length }), waiter: null, timers: {},
      stats: { served: 0, perfect: 0, angry: 0, tops: 0, magic: 0, best: 0, tags: {}, dishes: {}, friends: {}, sales: 0, tips: 0, goods: 0, rep: 0 },
      ...(setup.night ? { night: freshNight() } : {}),
    };
    if (this.helper.kellner) { const h = this.home(); this.s.waiter = { x: h[0], y: h[1], path: [], i: 0, job: null, rest: 1, heading: Math.PI / 2 }; }
  }
  snapshot(): DayState { return structuredClone({ ...this.s, rng: this.rng.state }); }

  /* ------------------------------------------------ midnight */
  /** What holds right now: the rule of the feast, or of this round of the night. */
  get rule(): { patience: number; eat: number; dark?: boolean; flow?: number } | null { const { night } = this.s; return this.feast ?? (night ? twistOf(night.round) : null); }
  private has(id: CharmId) { return this.s.night?.charms[id] ?? 0; }
  /** The kitchen with all charms of this night. */
  private tune() {
    if (!this.setup.night) return;
    const k = kitchen(this.setup.up), wide = this.has('glut') ? 2 : 1, spread = (w: typeof k.oven) => ({ perfect: w.perfect * wide, good: w.good * wide, burnt: this.has('engel') ? 1e9 : w.burnt * wide });
    this.k = { ...k, tray: k.tray + this.has('theke'), band: k.band * (1 + this.has('kanne') * 0.3), magic: k.magic + this.has('mond') * 4, oven: spread(k.oven), iron: spread(k.iron) };
    while (this.s.tray.length < this.k.tray) this.s.tray.push(null);
  }
  private crowd(n: NightState, from: number): DayState['plan'] {
    const { rng } = this, { guests, span } = roundPlan(n.round, this.seats.length), t = twistOf(n.round), size = Math.min(t?.wave ?? 0, this.seats.length), kinds = KINDS.filter((k) => k !== 'schnecki');
    if (!size) return Array.from({ length: guests }, (_, i) => ({ t: from + 1.2 + ((i + rng.range(0, 0.8)) / guests) * span, kind: rng.pick(kinds) }));
    const waves = Math.max(1, Math.ceil(guests / size));
    return Array.from({ length: waves }, (_, w) => { const kind = rng.pick(kinds); return Array.from({ length: size }, (_, i) => ({ t: from + 1.2 + (w / waves) * span + i * 0.5, kind, like: t?.same ? n.round * 100 + w : undefined })); }).flat();
  }
  /** A guest left without eating. */
  private lose(g: Guest) {
    const n = this.s.night;
    if (!n || n.lives <= 0) return;
    if (this.has('muetze') && !n.dozed) { n.dozed = true; this.events.push({ t: 'dozed', guest: g.id }); return; }
    n.lives--; n.lost++; this.events.push({ t: 'life', left: n.lives, guest: g.id });
    if (!n.lives) { this.s.over = true; this.events.push({ t: 'over' }); }
  }
  /** Takes one of the offered charms and opens the door again. */
  pick(id: CharmId): boolean {
    const { s } = this, n = s.night;
    if (!n?.offer?.includes(id)) return false;
    n.charms[id] = (n.charms[id] ?? 0) + 1; if (id === 'herz') n.lives++; if (id === 'schnuppe') n.score += 250;
    n.offer = null; n.round++; n.dozed = false; this.tune();
    s.plan = this.crowd(n, s.time); this.events.push({ t: 'round' });
    return true;
  }

  /* ------------------------------------------------ who comes */

  private plan(length: number): DayState['plan'] {
    const { setup: u, rng } = this;
    if (u.day === 1) return [{ t: 0.8, kind: 'maus', dish: 'kaffee' }, { t: 13, kind: 'igel', dish: 'schnecke' }, { t: 27, kind: 'hase', dish: 'kaffee' }, { t: 36, kind: 'baer', dish: 'schnecke' }, { t: 50, kind: 'maus', dish: 'schnecke' }, { t: 58, kind: 'igel', dish: 'kaffee' }];
    if (this.feast) {
      const f = this.feast, n = Math.max(6, Math.round(Math.min((5 + u.level * 0.85) * f.crowd, (this.seats.length * length * f.crowd) / 18))), local = f.kids ? ['schnecki' as Kind] : KINDS.filter((k) => SPECIES[k].places.includes(u.place) && k !== 'schnecki'), span = length * (f.kids ? 0.42 : 0.82), size = Math.min(f.wave, this.seats.length);
      if (!size) return Array.from({ length: n }, (_, i) => ({ t: 1 + ((i + rng.range(0.1, 0.9)) / n) * span, kind: rng.pick(local) })).sort((a, b) => a.t - b.t);
      const waves = Math.ceil(n / size);
      return Array.from({ length: waves }, (_, w) => { const kind = rng.pick(local); return Array.from({ length: size }, (_, i) => ({ t: 1 + (w / waves) * length * 0.9 + i * 0.6, kind, like: f.same ? w : undefined })); }).flat();
    }
    const crowd = (6.5 + u.level * 1.3 + this.cosy * 0.05) * (u.event === 'markt' ? 1.35 : u.event === 'regen' ? 0.95 : 1);
    const n = Math.round(Math.min(crowd, (this.seats.length * length) / 15)), local = KINDS.filter((k) => SPECIES[k].places.includes(u.place)), out: DayState['plan'] = [];
    for (let i = 0; i < n; i++) {
      // Two waves: a gentle one before noon and a taller one in the afternoon.
      const v = (i + rng.range(0.1, 0.9)) / n, t = v + Math.sin(v * Math.PI * 4) * 0.045;
      out.push({ t: 1 + clamp(t) * (length - 12), kind: rng.pick(local) });
    }
    if (u.event === 'gruppe') { const kind = rng.pick(local); for (let i = 0; i < Math.min(4, this.seats.length); i++) out.push({ t: length * 0.45 + i * 0.7, kind }); }
    if (u.event === 'kritik') out.push({ t: length * rng.range(0.35, 0.7), kind: 'dachs', critic: true });
    const pals = rng.shuffle(local.filter((k) => !(u.event === 'kritik' && k === 'dachs'))).sort((a, b) => Number((u.friends[a] ?? 0) >= 20) - Number((u.friends[b] ?? 0) >= 20));
    for (const kind of pals.slice(0, u.level < 3 ? 1 : u.level < 9 ? 2 : 3)) out.push({ t: length * rng.range(0.08, 0.85), kind, friend: true });
    return out.sort((a, b) => a.t - b.t);
  }

  /** When the pigeon comes. */
  private post(length: number): number[] {
    const { day, level } = this.setup;
    if (day < 4 || level < 3 || this.setup.feast || this.setup.night) return [];
    return level < 11 ? [length * 0.42] : [length * 0.24, length * 0.66];
  }
  private newParcel(): Parcel {
    const { setup: u, rng } = this, n = Math.min(4, 2 + Number(u.level >= 7) + Number(u.level >= 15));
    // Two of a kind at most, or a small oven becomes the whole story.
    const pool = rng.shuffle([...u.menu, ...u.menu]), items = pool.slice(0, n).map((id) => ({ dish: id, q: 0 as const })), max = 22 + items.reduce((t, i) => t + 5 + (dish(i.dish).station === 'ofen' ? 4 : 2), 0);
    return { items, left: max, max };
  }

  private choose(kind: Kind, friend: boolean): DishId {
    const { setup: u, rng } = this, loves = FRIENDS[kind].loves, sp = SPECIES[kind];
    if (friend && u.menu.includes(loves) && rng.chance(0.75)) return loves;
    return rng.weighted(u.menu, (id) => {
      const { tags } = dish(id), has = (t: string) => (tags as string[]).includes(t);
      return (has(sp.likes) ? 2.2 : 1) * (id === 'haus' ? 1.4 : 1) * (has(PLACE_DEMAND[u.place]) ? 1.6 : 1) * (u.event === 'regen' && has('warm') ? 3 : 1) * (u.event === 'hitze' && has('kalt') ? 3 : 1) * (u.craving === id && u.event === 'heimlich' ? 3 : 1);
    });
  }
  private order(g: Guest, fixed?: DishId, wave?: number) {
    const f = this.rule, st = this.s.stats;
    st.due = (st.due ?? 0) + 1; g.lit = 5;
    const { setup: u, rng } = this, sp = SPECIES[g.kind];
    g.dish = fixed ?? this.choose(g.kind, g.friend);
    const can = dish(g.dish).tops.filter((t) => u.toppings.includes(t));
    const n = sp.sweet ? 2 : u.day === 1 ? 0 : (rng.chance(Math.min(0.8, 0.35 + u.level * 0.03)) ? 1 : 0) + (u.level > 5 && rng.chance(Math.min(0.5, u.level * 0.02)) ? 1 : 0);
    g.tops = rng.shuffle([...can]).slice(0, n);
    if (wave !== undefined) { const l = this.s.last; if (l?.wave === wave) { g.dish = l.dish; g.tops = [...l.tops]; } else this.s.last = { wave, dish: g.dish, tops: [...g.tops] }; }
    const base = u.day === 1 ? 90 : Math.max(29, 44 - u.level * 0.55);
    g.max = g.left = base * sp.patience * (1 + Math.min(0.3, this.cosy * 0.002)) * (u.event === 'regen' ? 1.25 : 1) * (g.friend ? 1.2 : 1) * this.bonus.patience * (this.s.night ? roundPlan(this.s.night.round, this.seats.length).patience * (1 + this.has('kissen') * 0.2) : f?.patience ?? 1) + (g.tops.length + (DISHES[g.dish].station === 'tasse' ? 0 : 2)) * 2;
  }

  private home(): [number, number] {
    const { w, d } = this.setup.room;
    let best: [number, number] = [this.door, 0], far = 1e9;
    for (let y = 0; y < d; y++) for (let x = 0; x < w; x++) if (!this.blocked[y * w + x] && findPath(this.setup.room, this.blocked, [this.door, 0], [x, y]).length) {
      const f = (d - 1 - y) * 3 + Math.abs(x - w / 2);
      if (f < far) { far = f; best = [x, y]; }
    }
    return best;
  }

  /* ------------------------------------------------ orders and plates */

  waiting() { return this.s.guests.filter((g) => g.phase === 'wait').sort((a, b) => a.left - b.left); }

  /** Which guest each plate is meant for. Decorated plates choose first. */
  assignment(): Map<number, Guest> {
    const open = this.waiting(), out = new Map<number, Guest>();
    const plates = this.s.tray.map((p, i) => ({ p, i })).filter((x) => x.p).sort((a, b) => b.p!.tops.length - a.p!.tops.length);
    for (const exact of [true, false]) for (const { p, i } of plates) {
      if (out.has(i)) continue;
      const k = open.findIndex((g) => g.dish === p!.dish && (exact ? same(p!.tops, g.tops) : within(p!.tops, g.tops)));
      if (k >= 0) out.set(i, open.splice(k, 1)[0]);
    }
    return out;
  }
  /** Orders for a dish that nothing on the counter or in a machine covers yet. */
  missing(id: DishId) {
    const { s } = this, made = [...s.tray, ...s.oven, ...s.iron, s.cup, s.bowl].filter((x) => x?.dish === id).length;
    return Math.max(0, s.guests.filter((g) => g.phase === 'wait' && g.dish === id).length + (s.parcel?.items.filter((i) => !i.q && i.dish === id).length ?? 0) - made);
  }

  private space() { return this.s.tray.indexOf(null); }
  private plate(st: StationId, slot: number, id: DishId, q: Quality, by?: HelperId): boolean {
    const i = this.space();
    if (i < 0) { if (!by) this.events.push({ t: 'nope', why: 'tray', st }); return false; }
    const plate: Plate = { id: this.s.nextId++, dish: id, tops: [], q: this.s.magic > 0 ? 3 : q };
    this.s.tray[i] = plate;
    this.events.push({ t: 'done', st, slot, plate, tray: i, by });
    return true;
  }
  private begin(st: StationId, slot: number, id: DishId) { this.s.stats.goods += Math.round(dish(id).price * 0.2); this.events.push({ t: 'start', st, slot, dish: id }); }

  /* ------------------------------------------------ hands */

  /** Thumb down on a dish button. Drinks fill as long as it stays down. */
  press(id: DishId): boolean {
    const { s } = this, st = dish(id).station;
    if (s.over || !this.setup.menu.includes(id)) return false;
    if (st === 'tasse') {
      if (s.cup && s.cup.fill >= CUP_LINE) { this.finishCup(); return !!s.cup; }
      if (!s.cup) { if (this.space() < 0) { this.events.push({ t: 'nope', why: 'tray', st }); return false; } s.cup = { dish: id, fill: 0, held: true }; this.begin(st, 0, id); }
      else if (s.cup.dish !== id && s.cup.fill < 0.12) s.cup.dish = id;
      s.cup.held = true;
      return true;
    }
    if (st === 'schuessel') {
      if (s.bowl) { this.events.push({ t: 'nope', why: 'busy', st }); return false; }
      s.bowl = { dish: id, turns: 0, need: (dish(id).time - (this.k.turnsOff ? 1 : 0)) / (this.has('loeffel') ? 2 : 1), since: 0 };
      this.begin(st, 0, id);
      return true;
    }
    const row = st === 'ofen' ? s.oven : s.iron, i = row.indexOf(null);
    if (i < 0) { this.events.push({ t: 'nope', why: 'busy', st }); return false; }
    row[i] = { dish: id, t: 0, side: 0, q: 3 };
    this.begin(st, i, id);
    return true;
  }
  hold() { if (this.s.cup) { if (this.s.cup.fill >= CUP_LINE) this.finishCup(); else this.s.cup.held = true; } }
  release() {
    const c = this.s.cup;
    if (!c?.held) return;
    c.held = false;
    if (c.fill >= CUP_LINE) this.finishCup();
  }
  private finishCup() {
    const c = this.s.cup!, over = c.fill - CUP_LINE - this.k.band;
    if (this.plate('tasse', 0, c.dish, over <= 0 ? 3 : over < 0.12 ? 2 : 1)) this.s.cup = null;
  }

  tapOven(i: number) {
    const o = this.s.oven[i];
    if (!o) return;
    const q = this.done(o, 'ofen');
    if (q === null) return void this.events.push({ t: 'nope', why: 'raw', st: 'ofen' });
    if (q === 0) { this.s.oven[i] = null; return void this.events.push({ t: 'toss', tray: -1 }); }
    if (this.plate('ofen', i, o.dish, q)) this.s.oven[i] = null;
  }
  tapIron(i: number) {
    const o = this.s.iron[i];
    if (!o) return;
    const q = this.done(o, 'eisen');
    if (q === null) return void this.events.push({ t: 'nope', why: 'raw', st: 'eisen' });
    if (q === 0) { this.s.iron[i] = null; return void this.events.push({ t: 'toss', tray: -1 }); }
    if (!o.side) { o.side = 1; o.t = 0; o.q = q; this.events.push({ t: 'flip', slot: i, q }); return; }
    if (this.plate('eisen', i, o.dish, Math.min(q, o.q) as Quality)) this.s.iron[i] = null;
  }
  /** null: raw, 0: burnt. */
  done(o: Slot, st: 'ofen' | 'eisen'): Quality | 0 | null {
    const w = st === 'ofen' ? this.k.oven : this.k.iron, over = o.t - dish(o.dish).time;
    return over < 0 ? null : over <= w.perfect ? 3 : over <= w.good ? 2 : over <= w.burnt ? 1 : 0;
  }
  /** `turn` is the angle the thumb travelled, in full turns. */
  stir(turn: number) {
    const b = this.s.bowl;
    if (!b || b.turns >= b.need) return;
    b.turns += Math.min(Math.abs(turn), 0.12) * (this.s.magic > 0 ? 2 : 1);
    if (b.turns >= b.need) this.finishBowl();
  }
  finishBowl() {
    const b = this.s.bowl;
    if (b && b.turns >= b.need && this.plate('schuessel', 0, b.dish, b.since < b.need * 0.8 + 3 ? 3 : b.since < b.need + 8 ? 2 : 1)) this.s.bowl = null;
  }

  top(id: ToppingId, by?: HelperId): boolean {
    const { s } = this, a = this.assignment();
    let at = -1;
    for (const [i, g] of a) if (g.tops.includes(id) && !s.tray[i]!.tops.includes(id)) { at = i; break; }
    if (at < 0) {
      const taken = new Set([...a.entries()].filter(([i]) => s.tray[i]!.tops.length).map(([, g]) => g.id));
      at = s.tray.findIndex((p) => p && !p.tops.includes(id) && this.waiting().some((g) => !taken.has(g.id) && g.dish === p.dish && within([...p.tops, id], g.tops)));
    }
    if (at < 0) { if (!by) this.events.push({ t: 'nope', why: 'top' }); return false; }
    s.tray[at]!.tops.push(id); s.stats.tops++; s.stats.goods += 1;
    this.events.push({ t: 'top', top: id, tray: at, by });
    return true;
  }

  /** Sends a plate to whoever ordered exactly this and has waited longest. */
  serve(i: number, only?: Guest): boolean {
    const p = this.s.tray[i];
    if (!p) return false;
    const g = this.waiting().find((x) => (!only || x === only) && x.dish === p.dish && same(p.tops, x.tops));
    if (!g) { if (!only && this.pack(i)) return true; this.events.push({ t: 'nope', why: 'match', tray: i }); return false; }
    this.s.tray[i] = null;
    // Plates that leave right after each other earn a little extra.
    const c = this.s.combo, n = c && c.left > 0 ? c.n + 1 : 1;
    this.s.combo = { n, left: COMBO + (this.has('schwung') ? 1.2 : 0) }; g.combo = n;
    this.s.stats.combo = Math.max(this.s.stats.combo ?? 0, n);
    if (n > 1) this.events.push({ t: 'combo', n, guest: g.id });
    this.hand(g, p, i);
    return true;
  }
  /** Does this plate fit into the box? */
  packs(i: number) { const p = this.s.tray[i]; return p && !p.tops.length ? this.s.parcel?.items.findIndex((x) => !x.q && x.dish === p.dish) ?? -1 : -1; }
  pack(i: number): boolean {
    const { s } = this, at = this.packs(i), box = s.parcel;
    if (at < 0 || !box) return false;
    const plate = s.tray[i]!;
    box.items[at].q = plate.q; s.tray[i] = null;
    this.events.push({ t: 'pack', tray: i, item: at, plate });
    if (box.items.every((x) => x.q)) this.sendParcel(box);
    return true;
  }
  /** A thumb on the box packs everything that fits. */
  packAll(): boolean {
    let any = false;
    for (let i = 0; i < this.s.tray.length; i++) any = this.pack(i) || any;
    if (!any) this.events.push({ t: 'nope', why: 'match' });
    return any;
  }
  private sendParcel(box: Parcel) {
    const { s, setup: u } = this, st = s.stats, q = Math.min(...box.items.map((x) => x.q)) as Quality;
    const price = box.items.reduce((n, x) => n + priceOf(x.dish, u.served[x.dish]), 0), tip = Math.round(price * (1 + [0, 0.15, 0.35, 0.6][q]) * this.bonus.post - price);
    st.sales += price; st.tips += tip; st.rep += 1 + q; st.parcels = (st.parcels ?? 0) + 1;
    for (const x of box.items) { st.dishes[x.dish] = (st.dishes[x.dish] ?? 0) + 1; for (const t of dish(x.dish).tags) st.tags[t] = (st.tags[t] ?? 0) + 1; }
    s.parcel = null; this.addFlow(0.2);
    this.events.push({ t: 'packed', pay: price + tip, q });
  }
  /** A kind word: once per guest, and the waiting feels shorter. */
  greet(id: number): boolean {
    const g = this.s.guests.find((x) => x.id === id && (x.phase === 'wait' || x.phase === 'eat' || x.phase === 'think'));
    if (!g || g.greeted) return false;
    g.greeted = true; g.left = Math.min(g.max, g.left + g.max * (this.has('worte') ? 0.5 : 0.12)); this.s.stats.greeted = (this.s.stats.greeted ?? 0) + 1;
    this.events.push({ t: 'greet', guest: id });
    return true;
  }
  /** Is this order still readable? Only the lantern night hides them. */
  readable(g: Guest) { return !this.rule?.dark || (g.lit ?? 0) > 0 || this.s.magic > 0; }
  light(id: number): boolean {
    const g = this.s.guests.find((x) => x.id === id && x.phase === 'wait');
    if (!g || this.readable(g)) return false;
    g.lit = 3.5; this.events.push({ t: 'lit', guest: id });
    return true;
  }
  serveGuest(id: number): boolean {
    const g = this.s.guests.find((x) => x.id === id && x.phase === 'wait');
    if (!g) return false;
    const i = this.s.tray.findIndex((p) => p && p.dish === g.dish && same(p.tops, g.tops));
    if (i < 0) { this.events.push({ t: 'nope', why: 'match' }); return false; }
    return this.serve(i, g);
  }
  toss(i: number) { if (this.s.tray[i]) { this.s.tray[i] = null; this.events.push({ t: 'toss', tray: i }); } }

  collect(seat: number, by?: HelperId): boolean {
    const n = this.s.coins[seat];
    if (!n) return false;
    this.s.coins[seat] = 0;
    this.events.push({ t: 'collect', seat, coins: n, by });
    return true;
  }
  castMagic(): boolean {
    const { s } = this;
    if (s.flow < 1 || s.over) { this.events.push({ t: 'nope', why: 'magic' }); return false; }
    s.flow = 0; s.magic = this.k.magic; s.stats.magic++;
    // Rescue what is already in the machines.
    for (const [row, st] of [[s.oven, 'ofen'], [s.iron, 'eisen']] as const) for (const o of row) if (o && this.done(o, st) !== null) { o.t = dish(o.dish).time; o.q = 3; }
    this.events.push({ t: 'magic' });
    return true;
  }

  private hand(g: Guest, plate: Plate, tray: number, by?: HelperId) {
    g.phase = 'served'; g.t = by ? 0.05 : FLY; g.q = plate.q;
    this.events.push({ t: 'serve', guest: g.id, tray, plate, by });
  }

  private enjoy(g: Guest) {
    const { s, setup: u } = this, q = g.q as Quality, sp = SPECIES[g.kind], share = g.left / g.max, st = s.stats;
    const loved = g.friend && FRIENDS[g.kind].loves === g.dish;
    g.mood = clamp(q - (share < 0.2 ? 1 : 0) + (share > 0.55 ? 1 : 0) + (loved ? 1 : 0) - (sp.picky && q < 3 ? 1 : 0), 1, 3) as Guest['mood'];
    const price = priceOf(g.dish, u.served[g.dish]) + g.tops.reduce((n, t) => n + TOPPINGS[t].price, 0);
    s.streak = q === 3 ? s.streak + 1 : q === 2 ? s.streak : 0; st.best = Math.max(st.best, s.streak);
    if (q === 3 && s.streak % 10 === 0) { this.addFlow(0.2); this.events.push({ t: 'streak', n: s.streak }); }
    const share2 = sp.picky ? (q === 3 ? 0.5 : 0) : [0, 0, 0.14, 0.36][q];
    const tip = Math.round(price * share2 * sp.tip * (0.55 + 0.75 * share) * (1 + Math.min(0.8, this.cosy * 0.004)) * (1 + Math.min(0.5, s.streak * 0.025)) * this.bonus.tips * (u.event === 'hitze' ? 1.35 : 1) + price * Math.min(0.4, ((g.combo ?? 1) - 1) * 0.08));
    // At midnight nobody pays. Points count instead.
    const n = s.night, points = n ? platePoints(n, { q, quick: share > 0.5, combo: g.combo ?? 1, tops: g.tops.length, streak: s.streak }) : 0;
    if (n) { n.score += points; n.plates++; } else { g.pays += price + tip; st.sales += price; st.tips += tip; }
    st.points = (st.points ?? 0) + q + Number(share > 0.5);
    st.served++; if (q === 3) st.perfect++;
    st.dishes[g.dish] = (st.dishes[g.dish] ?? 0) + 1;
    for (const t of dish(g.dish).tags) st.tags[t] = (st.tags[t] ?? 0) + 1;
    st.rep += g.mood + (g.critic ? (q === 3 ? 12 : -4) : 0);
    if (g.friend && g.mood > 1) st.friends[g.kind] = (st.friends[g.kind] ?? 0) + (loved && q === 3 ? 2 : 1) * (u.event === 'geburtstag' ? 2 : 1);
    this.addFlow(q === 3 ? 0.085 : q === 2 ? 0.04 : 0);
    g.phase = 'eat'; g.t = 4.6 * sp.eat * (this.rule?.eat ?? 1);
    this.events.push({ t: 'served', guest: g.id, pay: n ? points : price + tip, q, mood: g.mood });
  }
  private addFlow(n: number) {
    const { s } = this;
    if (s.magic > 0) return;
    const was = s.flow;
    s.flow = clamp(s.flow + n * (n > 0 ? (this.feast?.flow ?? 1) * (1 + this.has('zimt') * 0.5) * this.bonus.flow : 1));
    if (was < 1 && s.flow >= 1) this.events.push({ t: 'magicReady' });
  }

  /* ------------------------------------------------ time */

  step(dt: number) {
    const { s } = this;
    if (s.over || s.night?.offer) return;
    const before = s.time;
    s.time += dt;
    if (before < s.length && s.time >= s.length) this.events.push({ t: 'closing' });
    while (s.plan.length && s.plan[0].t <= s.time) this.arrive(s.plan.shift()!);
    if (s.combo && s.combo.left > 0) s.combo.left -= dt;
    this.courier(dt); this.surprise(dt);
    this.cook(dt);
    for (const g of s.guests) this.live(g, dt);
    s.guests = s.guests.filter((g) => g.phase !== 'gone');
    this.help(dt);
    if (s.over) return;
    // Everybody is fed: time for a breath and a charm.
    if (s.night && !s.plan.length && !s.guests.length) { s.night.score += s.night.round * 20; s.night.offer = offerCharms(this.rng, s.night, { bowl: this.k.bowl, tops: this.setup.toppings.length > 0, tray: this.k.tray }); this.release(); this.events.push({ t: 'breath' }); return; }
    // Nobody left and nothing to pick up: lock the door.
    if (!s.plan.length && !s.guests.length && !s.parcel && !s.fun && (s.time > s.length || this.setup.day === 1) && s.coins.every((c) => !c)) { s.over = true; this.events.push({ t: 'over' }); }
    // Forgotten coins must not keep the café open all night.
    else if (s.time > s.length && !s.plan.length && !s.guests.length && s.time > s.length + 6) s.coins.forEach((_, i) => this.collect(i));
  }

  private courier(dt: number) {
    const { s } = this;
    if (s.parcel) { if (s.magic <= 0 && (s.parcel.left -= dt) <= 0) { s.stats.sales += Math.round(s.parcel.items.reduce((n, x) => n + (x.q ? priceOf(x.dish, this.setup.served[x.dish]) / 2 : 0), 0)); s.parcel = null; this.events.push({ t: 'parcelLost' }); } }
    else if (s.post?.length && s.time >= s.post[0] && s.time < s.length) { s.post.shift(); s.parcel = this.newParcel(); this.events.push({ t: 'parcel' }); }
  }

  /* ------------------------------------------------ surprises */
  private begins(id: FunId) {
    const { s, luck } = this, { w, d } = this.setup.room, bit = (x: number, y: number, tx = x, ty = y) => ({ x, y, tx, ty, heading: 0, got: false }), fun: Fun = { id, t: 0, hits: 0, bits: [] };
    if (id === 'hickser') fun.bits = [bit(w - 1.5, -4.4)];
    if (id === 'falter') fun.bits = [bit(-1.4, -1.5)];
    if (id === 'schnuppe') fun.bits = [bit(-1.5, -5.4)];
    if (id === 'ballon') { const g = luck.pick(s.guests.filter((q) => q.seat >= 0 && q.phase !== 'in' && q.phase !== 'out')), seat = this.seats[g.seat]; fun.guest = g.id; fun.bits = [bit(seat.x, seat.y - 1)]; }
    if (id === 'kueken') { const free = luck.shuffle(this.floor()); fun.bits = [0, 1, 2, 3].map((i) => { const [tx, ty] = free[i % free.length]; return bit(this.door, -0.4 - i * 0.35, tx, ty); }); }
    if (id === 'elster') { const seat = this.shiny(); fun.seat = seat; fun.path = this.seats[seat].path; fun.at = 0; fun.loot = 0; fun.bits = [bit(this.door, -0.6)]; }
    s.fun = fun; s.stats.met = [...new Set([...(s.stats.met ?? []), id])]; this.events.push({ t: 'fun', id });
  }
  /** Tiles where something small can walk about. */
  private floor(): [number, number][] { const { w, d } = this.setup.room, out: [number, number][] = []; for (let y = 0; y < d; y++) for (let x = 0; x < w; x++) if (!this.blocked[y * w + x]) out.push([x, y]); return out; }
  private shiny() { const rich = this.s.coins.map((n, i) => ({ n, i })).filter((c) => c.n > 0).sort((a, b) => b.n - a.n); return rich[0]?.i ?? this.s.guests.find((g) => g.phase === 'eat')?.seat ?? -1; }
  private surprise(dt: number) {
    const { s, luck } = this, f = s.fun;
    if (!f) {
      if (!s.funs?.length || s.time < s.funs[0] || s.magic > 0) return;
      if (s.time > s.length - 8) { s.funs = []; return; }
      const table = s.guests.some((g) => g.phase === 'wait' || g.phase === 'eat');
      s.funs.shift(); this.begins(pickFun(luck, this.setup.place, s.time > s.length * 0.55, [...(this.setup.known ?? []), ...(s.stats.met ?? [])], (id) => (id === 'ballon' ? table : id === 'elster' ? this.shiny() >= 0 : id === 'kueken' ? this.floor().length > 3 : true)));
      return;
    }
    const was = f.t, [b] = f.bits, { time } = FUN[f.id], { w } = this.setup.room; f.t += dt;
    if (f.id === 'hickser' && Math.floor(f.t / 2.3) > Math.floor(was / 2.3)) { this.events.push({ t: 'hick' }); for (const g of s.guests) if (g.phase === 'wait') g.left = Math.max(g.left - g.max * 0.02, 1); }
    if (f.id === 'falter') { const k = f.t / time; b.x = -1 + k * (w + 1.4) + Math.sin(f.t * 1.5) * 1.1; b.y = -0.4 + Math.sin(f.t * 2.1) * 1.5 + Math.sin(f.t * 5) * 0.25; }
    if (f.id === 'schnuppe') { b.x += dt * (w + 3) / time; b.y += dt * 0.32; }
    if (f.id === 'ballon') { b.y -= dt * (0.2 + f.t * 0.085); b.x += Math.sin(f.t * 1.7) * dt * 0.35; }
    if (f.id === 'kueken') {
      const all = this.floor();
      for (const c of f.bits) if (this.walk(c, [c.tx, c.ty], c.got ? 3.4 : 1.15, dt)) { if (c.got) { c.ty = -1.2; c.tx = this.door; } else if (luck.chance(dt * 1.4)) { const near = all.filter(([x, y]) => Math.abs(x - c.x) + Math.abs(y - c.y) < 2.2); if (near.length) [c.tx, c.ty] = luck.pick(near); } }
      if (f.hits >= FUN.kueken.taps && f.bits.every((c) => c.y < -0.6)) return this.ends(true);
    }
    if (f.id === 'elster') {
      const path = f.path!, goal = f.back ? (f.at! >= 0 ? path[f.at!] : ([this.door, -0.9] as const)) : path[f.at!];
      if (this.walk(b, goal, f.back ? 1.9 : 1.35, dt)) {
        if (!f.back) { if (++f.at! >= path.length) { f.at = path.length - 1; if (s.coins[f.seat!] || f.t > 13) { f.loot = s.coins[f.seat!]; s.coins[f.seat!] = 0; f.back = true; } } }
        else if (f.at!-- < 0) return this.ends(false);
      }
      return;
    }
    if (f.t >= time) this.ends(false);
  }
  /** A thumb on one of the things that move. */
  tapFun(i: number): boolean {
    const f = this.s.fun, b = f?.bits[i];
    if (!f || !b || b.got) return false;
    f.hits++; const { taps } = FUN[f.id];
    if (f.id === 'kueken') { b.got = true; b.tx = this.door; b.ty = 0; }
    this.events.push({ t: 'funTap', id: f.id, bit: i, left: taps - f.hits });
    if (f.hits >= taps && f.id !== 'kueken') this.ends(true);
    return true;
  }
  private ends(won: boolean) {
    const { s } = this, f = s.fun!, b = f.bits[0], st = s.stats, pay = won ? funPay(this.setup.level) : 0;
    s.fun = null;
    if (won) {
      st.fun = (st.fun ?? 0) + 1; st.tips += pay; this.addFlow(f.id === 'schnuppe' ? 1 : f.id === 'falter' ? 0.5 : 0.2);
      const g = s.guests.find((q) => q.id === f.guest); if (g) { g.left = g.max; g.greeted = true; }
    } else if (f.loot) { const tip = Math.min(st.tips, f.loot); st.tips -= tip; st.sales -= f.loot - tip; }
    this.events.push({ t: won ? 'funDone' : 'funMissed', id: f.id, pay: pay + (won ? f.loot ?? 0 : 0), x: b.x, y: b.y });
  }

  private arrive(p: DayState['plan'][number]) {
    const { s } = this;
    if (s.guests.filter((g) => g.phase === 'queue').length >= (s.night ? 9 : 4)) return;
    const g: Guest = { id: s.nextId++, kind: p.kind, friend: !!p.friend, critic: !!p.critic, seat: -1, phase: 'queue', t: 26 * SPECIES[p.kind].patience, x: this.door, y: -0.75, step: 0, heading: Math.PI / 2, dish: this.setup.menu[0], tops: [], left: 1, max: 1, rounds: this.feast?.kids ? 3 : SPECIES[p.kind].rounds && this.setup.day > 1 && !s.night ? 2 : 1, mood: 0, q: 0, pays: 0 };
    this.order(g, p.dish, p.like);
    s.guests.push(g);
    this.events.push({ t: 'door', guest: g.id });
  }

  private freeSeat() {
    const taken = new Set(this.s.guests.filter((g) => g.seat >= 0 && g.phase !== 'out').map((g) => g.seat));
    const free = this.seats.map((_, i) => i).filter((i) => !taken.has(i) && !this.s.coins[i]);
    return free.length ? this.rng.pick(free) : -1;
  }

  private walk(g: { x: number; y: number; heading: number }, to: readonly [number, number], speed: number, dt: number) {
    const dx = to[0] - g.x, dy = to[1] - g.y, l = Math.hypot(dx, dy), m = speed * dt;
    if (l > 0.01) g.heading = Math.atan2(dy, dx);
    if (l <= m) { g.x = to[0]; g.y = to[1]; return true; }
    g.x += (dx / l) * m; g.y += (dy / l) * m;
    return false;
  }

  private live(g: Guest, dt: number) {
    const { s } = this;
    const speed = WALK * (g.kind === 'hase' ? 1.35 : g.kind === 'schaf' ? 0.85 : 1);
    switch (g.phase) {
      case 'queue': {
        const first = s.guests.find((x) => x.phase === 'queue') === g;
        if (first) this.walk(g, [this.door, -0.3], speed, dt);
        const seat = first ? this.freeSeat() : -1;
        if (seat >= 0) { g.seat = seat; g.phase = 'in'; g.step = 0; }
        else if ((g.t -= dt) <= 0) { g.phase = 'gone'; this.events.push({ t: 'turned', guest: g.id }); this.lose(g); }
        break;
      }
      case 'in': {
        const { path } = this.seats[g.seat];
        if (this.walk(g, path[g.step], speed, dt) && ++g.step >= path.length) { g.phase = 'think'; g.t = 0.9; }
        break;
      }
      case 'think': if ((g.t -= dt) <= 0) { g.phase = 'wait'; this.events.push({ t: 'order', guest: g.id }); } break;
      case 'wait':
        if (g.lit) g.lit = Math.max(0, g.lit - dt);
        if (s.magic <= 0) g.left -= dt * (1 - (this.helper.musik ? HELPERS.musik.pace[this.helper.musik - 1] : 0));
        if (g.left <= 0) { g.mood = 0; g.phase = 'out'; g.step = this.seats[g.seat].path.length - 1; s.stats.angry++; s.stats.rep -= g.critic ? 6 : 2; s.streak = 0; this.addFlow(-0.25); this.leaveCoins(g); this.events.push({ t: 'angry', guest: g.id }); this.lose(g); }
        break;
      case 'served': if ((g.t -= dt) <= 0) this.enjoy(g); break;
      case 'eat':
        if ((g.t -= dt) <= 0) {
          if (--g.rounds > 0 && s.time < s.length) { this.order(g); g.phase = 'think'; g.t = 0.8; }
          else { g.phase = 'out'; g.step = this.seats[g.seat].path.length - 1; this.leaveCoins(g); }
        }
        break;
      case 'out': {
        const { path } = this.seats[g.seat];
        if (g.step >= 0) { if (this.walk(g, path[g.step], speed * 1.1, dt)) g.step--; }
        else if (this.walk(g, [this.door, -0.9], speed, dt)) g.phase = 'gone';
        break;
      }
    }
  }
  private leaveCoins(g: Guest) { if (g.pays) { this.s.coins[g.seat] = g.pays; this.events.push({ t: 'pay', seat: g.seat, coins: g.pays }); g.pays = 0; } }

  private cook(dt: number) {
    const { s, k } = this, magic = s.magic > 0;
    if (magic && (s.magic -= dt) <= 0) { s.magic = 0; this.events.push({ t: 'magicEnd' }); }
    if (s.cup?.held) {
      const c = s.cup, was = c.fill;
      c.fill += (dt / dish(c.dish).time) * (1 + this.has('kanne') * 0.25);
      if (magic && c.fill > CUP_LINE + k.band * 0.5) c.fill = CUP_LINE + k.band * 0.5;
      if (was < 1.12 && c.fill >= 1.12) this.events.push({ t: 'spill' });
      if (c.fill >= 1.2) { c.fill = 1.2; c.held = false; this.finishCup(); }
    }
    for (const [row, st] of [[s.oven, 'ofen'], [s.iron, 'eisen']] as const) row.forEach((o, i) => {
      if (!o) return;
      const { time } = dish(o.dish), was = o.t;
      o.t += dt * (magic && o.t < time ? 3 : o.t < time ? 1 + this.has('kohlen') * 0.35 : 1);
      if (magic) o.t = Math.min(o.t, time + 0.05);
      const burnt = time + (st === 'ofen' ? k.oven : k.iron).burnt;
      if (was < time && o.t >= time) this.events.push({ t: 'golden', st, slot: i });
      if (was <= burnt && o.t > burnt) { s.streak = 0; this.addFlow(-0.1); this.events.push({ t: 'burnt', st, slot: i }); }
    });
    if (s.bowl && s.bowl.turns > 0 && s.bowl.turns < s.bowl.need) s.bowl.since += dt;
  }

  /* ------------------------------------------------ helpers */

  private help(dt: number) {
    const { s, helper } = this;
    const due = (id: HelperId) => { s.timers[id] = (s.timers[id] ?? 2) - dt; return s.timers[id]! <= 0; };
    const again = (id: HelperId) => { s.timers[id] = HELPERS[id].pace[helper[id]! - 1]; };
    if (helper.baecker && due('baecker') && this.space() >= 0) {
      const o = s.oven.findIndex((x) => x && this.done(x, 'ofen') !== null && x.t > dish(x.dish).time + 0.5), i = s.iron.findIndex((x) => x && this.done(x, 'eisen') !== null && x.t > dish(x.dish).time + 0.4);
      if (o >= 0) { this.tapOven(o); again('baecker'); } else if (i >= 0) { this.tapIron(i); again('baecker'); }
    }
    if (helper.barista && due('barista')) {
      const g = this.waiting().find((x) => dish(x.dish).station === 'tasse' && this.missing(x.dish) > 0);
      if (g && this.plate('tasse', 0, g.dish, helper.barista > 3 ? 3 : 2, 'barista')) { s.stats.goods += Math.round(dish(g.dish).price * 0.2); again('barista'); }
    }
    if (helper.konditor && due('konditor')) {
      for (const [i, g] of this.assignment()) { const t = g.tops.find((x) => !s.tray[i]!.tops.includes(x)); if (t && this.top(t, 'konditor')) { again('konditor'); break; } }
    }
    if (s.waiter) this.wait(s.waiter, dt);
  }

  private wait(w: Waiter, dt: number) {
    const { s } = this, pace = HELPERS.kellner.pace[this.helper.kellner! - 1], speed = 11 / pace;
    if (!w.job) {
      if ((w.rest -= dt) > 0) return;
      const busy = (path: [number, number][]) => { w.path = path.slice(0, -1); w.i = 0; };
      const way = (seat: number) => findPath(this.setup.room, this.blocked, [Math.round(w.x), Math.round(w.y)], [this.seats[seat].x, this.seats[seat].y]);
      let i = -1, guest: Guest | undefined;
      for (const [t, g] of this.assignment()) if (same(s.tray[t]!.tops, g.tops)) { i = t; guest = g; break; }
      const c = s.coins.findIndex((n) => n > 0);
      if (guest && (c < 0 || guest.left < guest.max * 0.6)) { w.job = { kind: 'bring', seat: guest.seat, plate: s.tray[i] }; s.tray[i] = null; busy(way(guest.seat)); }
      else if (c >= 0) { w.job = { kind: 'clear', seat: c, plate: null }; busy(way(c)); }
      else if (w.i < w.path.length) { if (this.walk(w, w.path[w.i], speed, dt)) w.i++; }
      return;
    }
    if (w.i < w.path.length) { if (this.walk(w, w.path[w.i], speed, dt)) w.i++; return; }
    const { kind, seat, plate } = w.job, goal = this.seats[seat];
    w.heading = Math.atan2(goal.y - w.y, goal.x - w.x);
    if (kind === 'clear') this.collect(seat, 'kellner');
    else {
      const g = s.guests.find((x) => x.seat === seat && x.phase === 'wait' && x.dish === plate!.dish && same(plate!.tops, x.tops));
      if (g) this.hand(g, plate!, -1, 'kellner');
      else { const back = this.space(); if (back >= 0) s.tray[back] = plate; }
    }
    w.job = null; w.rest = pace * 0.12;
    const h = this.home();
    w.path = findPath(this.setup.room, this.blocked, [Math.round(w.x), Math.round(w.y)], h); w.i = 0;
  }
}

const PLACE_DEMAND: Record<PlaceId, string> = { wald: 'warm', bucht: 'kalt', stadt: 'creme', berg: 'warm', sterne: 'zauber', blueten: 'frucht' };
export const stationDishes = (menu: DishId[], st: StationId) => menu.filter((d) => dish(d).station === st);
export { STATION_ORDER, UPGRADES };
