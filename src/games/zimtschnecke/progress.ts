/** What lasts between days: money, recipes, the room, friends, the journey. */
import type { Save } from '@kit/save';
import { Rng } from '@kit/math';
import {
  DISHES, DISH_IDS, EVENTS, FLOORS, FRIENDS, FRIEND_STEPS, FURNITURE_IDS, HELPERS, HELPER_IDS, KINDS, MAX_LEVEL, PLACES, PLACE_ORDER, ROOM_SIZES, SPECIES, TOPPINGS, TOPPING_IDS, TRAINING, UPGRADES, UPGRADE_IDS, WALLS,
  dish, furniture, levelOf, rankOf,
  type DishId, type EventId, type FloorId, type FurnitureId, type Goal, type HelperId, type Kind, type PlaceId, type ToppingId, type UpgradeId, type WallId,
} from './sim/data';
import { STICKERS, TROPHIES, makeWishes, wishHave, type Wish } from './sim/album';
import { FEASTS, FEAST_LEVEL, feastCost, feastShare, medalOf } from './sim/feste';
import { PUPILS, pocketMoney, type Pupils } from './sim/lehrlinge';
import type { FunId } from './sim/trubel';
import { NIGHT_GIFTS, NIGHT_LEVEL, type NightState } from './sim/nacht';
import { FRESH_HOUSE, NAME_MAX, bakeHouse, ownsPart, partOf, type House, type PartKind } from './sim/haus';
import { stationOpen, kitchen, type DaySetup, type DayStats } from './sim/day';
import { FIRST_ROOM, cosiness, type Room } from './sim/room';

export interface Data {
  day: number; coins: number; rep: number; place: PlaceId; far: PlaceId;
  recipes: DishId[]; menu: DishId[]; toppings: ToppingId[]; served: Partial<Record<DishId, number>>;
  room: Room; store: Partial<Record<FurnitureId, number>>; walls: WallId[]; floors: FloorId[];
  up: Record<UpgradeId, number>; helpers: Partial<Record<HelperId, number>>; team: HelperId[];
  friends: Partial<Record<Kind, number>>; gifts: Kind[];
  /** Counters for the goals of the place the café is at. */
  counts: Record<string, number>; reached: string[];
  tomorrow: { event: EventId; craving: DishId | null; seed: number };
  seen: string[]; best: { coins: number; streak: number; combo: number }; totals: { served: number; coins: number; perfect: number; tops: number; magic: number; parcels: number; greeted: number; wishes: number; flawless: number; fun: number }; ended: boolean;
  /** What the guests would like to see on the coming day, and the stickers glued into the album. */
  wishes: Wish[]; stickers: string[]; home: boolean;
  house: House; medals: Partial<Record<PlaceId, number>>;
  /** Best midnight so far. */
  night: { round: number; score: number; plates: number };
  /** Evening stories already told. */
  tales: string[];
  /** How far the cafés of the young snails are, the surprises met so far, and whether the big reunion was. */
  pupils: Pupils; met: FunId[]; reunion: boolean;
}
export const FRESH: Data = {
  day: 1, coins: 40, rep: 0, place: 'wald', far: 'wald',
  recipes: ['kaffee', 'schnecke'], menu: ['kaffee', 'schnecke'], toppings: [], served: {},
  room: FIRST_ROOM, store: {}, walls: ['creme'], floors: ['dielen'],
  up: Object.fromEntries(UPGRADE_IDS.map((u) => [u, 0])) as Data['up'], helpers: {}, team: [],
  friends: {}, gifts: [], counts: {}, reached: [],
  tomorrow: { event: 'normal', craving: null, seed: 7 },
  seen: [], best: { coins: 0, streak: 0, combo: 0 }, totals: { served: 0, coins: 0, perfect: 0, tops: 0, magic: 0, parcels: 0, greeted: 0, wishes: 0, flawless: 0, fun: 0 }, ended: false,
  wishes: [], stickers: [], home: false,
  house: FRESH_HOUSE, medals: {},
  night: { round: 0, score: 0, plates: 0 }, tales: [],
  pupils: {}, met: [], reunion: false,
};

export type Lock = { level: number } | { place: PlaceId } | null;
export interface DayResult {
  sales: number; tips: number; goods: number; wages: number; net: number; rep: number; levelBefore: number; level: number;
  ranks: DishId[]; hearts: { kind: Kind; heart: number; gift: FurnitureId | null }[]; goals: Goal[]; wishes: { wish: Wish; done: boolean }[]; record: boolean; canTravel: boolean;
  /** What the young snails sent home. */
  pocket: number;
  /** Medal of a feast, and what a better one than before brings. */
  feast: { place: PlaceId; share: number; medal: number; best: number; prize: number; gift: FurnitureId | null } | null;
}

export interface NightResult { round: number; score: number; plates: number; best: { round: number; score: number }; won: typeof NIGHT_GIFTS }

export class Progress {
  constructor(private save: Save<Data>) { bakeHouse(this.data.house); this.tidy(); if (!this.data.wishes.length) this.wish(new Rng(this.data.tomorrow.seed)); }
  get data() { return this.save.data; }
  write() { this.save.write(); }
  reset() { this.save.reset(); }

  get level() { return levelOf(this.data.rep); }
  get k() { return kitchen(this.data.up); }
  get cosy() { return cosiness(this.data.room).total; }
  hearts(kind: Kind) { return FRIEND_STEPS.filter((n) => (this.data.friends[kind] ?? 0) >= n).length; }
  get allHearts() { return KINDS.reduce((n, k) => n + this.hearts(k), 0); }

  lock(o: { level: number; place?: PlaceId }): Lock {
    if (o.place && PLACE_ORDER.indexOf(o.place) > PLACE_ORDER.indexOf(this.data.far)) return { place: o.place };
    return o.level > this.level ? { level: o.level } : null;
  }
  private pay(n: number) { if (this.data.coins < n) return false; this.data.coins -= n; return true; }

  /* recipes and menu */
  recipeLock(id: DishId): Lock | 'station' { const d = dish(id); return stationOpen(this.data.up, d.station) ? this.lock(d) : 'station'; }
  learn(id: DishId) {
    const d = dish(id);
    if (this.data.recipes.includes(id) || this.recipeLock(id) || !this.pay(d.cost)) return false;
    this.data.recipes.push(id); if (this.menuRoom(id) === 'ok') this.data.menu.push(id);
    this.write(); return true;
  }
  /** Two dishes per station, so every button stays big enough for a thumb. */
  menuRoom(id: DishId): 'ok' | 'station' | 'full' {
    const { menu } = this.data;
    if (menu.filter((m) => dish(m).station === dish(id).station).length >= 2) return 'station';
    return menu.length >= this.k.menu ? 'full' : 'ok';
  }
  toggleMenu(id: DishId): 'ok' | 'station' | 'full' | 'last' {
    const { menu } = this.data;
    if (menu.includes(id)) { if (menu.length === 1) return 'last'; this.data.menu = menu.filter((m) => m !== id); this.write(); return 'ok'; }
    const r = this.menuRoom(id);
    if (r === 'ok') { menu.push(id); this.write(); }
    return r;
  }
  buyTopping(id: ToppingId) { if (this.data.toppings.includes(id) || this.lock(TOPPINGS[id]) || !this.pay(TOPPINGS[id].cost)) return false; this.data.toppings.push(id); this.write(); return true; }

  /* the house cake */
  /** Picks a part, buying it first when it is new. */
  part(kind: PartKind, id: string): boolean {
    const { house } = this.data;
    if (!ownsPart(house, kind, id)) { if (!this.pay(partOf(kind, id).cost)) return false; house.own.push(`${kind}:${id}`); }
    Object.assign(house, { [kind]: id }); bakeHouse(house); this.write(); return true;
  }
  christen(name: string) { const { house } = this.data; house.name = name.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX) || FRESH_HOUSE.name; bakeHouse(house); this.write(); }

  /* feasts */
  get feastCost() { return feastCost(this.level); }
  get feastLock(): Lock { return this.lock({ level: FEAST_LEVEL }); }
  /** Pays for lanterns and invitations. */
  invite(): DaySetup | null {
    if (this.feastLock || !this.pay(this.feastCost)) return null;
    this.write();
    return { ...this.setup(), event: 'normal', craving: undefined, feast: true };
  }
  /* midnight */
  get nightLock(): Lock { return this.lock({ level: NIGHT_LEVEL }); }
  /** The team sleeps at midnight, so it is only Nelke and the thumb. */
  midnight(): DaySetup { return { ...this.setup(), seed: Math.floor(Math.random() * 1e9), event: 'normal', craving: undefined, night: true, team: [], pupils: undefined }; }
  dawn(n: NightState): NightResult {
    const { data } = this, best = { ...data.night }, won = NIGHT_GIFTS.filter((g) => g.round <= n.round && g.round > best.round);
    data.night = { round: Math.max(best.round, n.round), score: Math.max(best.score, n.score), plates: best.plates + n.plates };
    for (const { gift, coins } of won) { if (gift) data.store[gift] = (data.store[gift] ?? 0) + 1; data.coins += coins ?? 0; }
    this.write(); return { round: n.round, score: n.score, plates: n.plates, best, won };
  }
  medals(place: PlaceId) { return this.data.medals[place] ?? 0; }

  /* the young snails */
  /** They turn up once the journey has moved on. Only the niece is there from the first day at home. */
  pupilOpen(id: PlaceId) { return PLACE_ORDER.indexOf(id) < PLACE_ORDER.indexOf(this.data.far) || id === 'blueten' && this.data.far === id; }
  pupilCost(id: PlaceId): number | null { return PUPILS[id].costs[this.data.pupils[id] ?? 0] ?? null; }
  get canTeach() { return PLACE_ORDER.some((id) => { const c = this.pupilCost(id); return this.pupilOpen(id) && c !== null && c <= this.data.coins; }); }
  /** Pays for the next step of a small café. Returns the new stage. */
  teach(id: PlaceId): number {
    const cost = this.pupilCost(id), { pupils } = this.data;
    if (!this.pupilOpen(id) || cost === null || !this.pay(cost)) return 0;
    pupils[id] = (pupils[id] ?? 0) + 1; this.write(); return pupils[id]!;
  }
  get allTaught() { return PLACE_ORDER.every((id) => this.data.pupils[id] === 3); }
  /** Once, when the sixth café is finished. */
  reunite(): FurnitureId | null { const { data } = this; if (data.reunion || !this.allTaught) return null; data.reunion = true; data.store.familienbild = (data.store.familienbild ?? 0) + 1; this.write(); return 'familienbild'; }

  /* workshop and team */
  nextStep(id: UpgradeId) { return UPGRADES[id].steps[this.data.up[id]] ?? null; }
  upgrade(id: UpgradeId) {
    const s = this.nextStep(id), { data } = this;
    if (!s || this.lock(s) || (id === 'platte' && !data.up.eisen) || (id === 'besen' && !data.up.schuessel) || !this.pay(s.cost)) return false;
    data.up[id]++;
    if (id === 'raum') { const [w, d] = ROOM_SIZES[data.up.raum]; Object.assign(data.room, { w, d }); }
    if (id === 'eisen') this.gain('waffel');
    if (id === 'schuessel') this.gain('pudding');
    this.write(); return true;
  }
  private gain(id: DishId) { if (!this.data.recipes.includes(id)) { this.data.recipes.push(id); if (this.menuRoom(id) === 'ok') this.data.menu.push(id); } }
  helperCost(id: HelperId) { const n = this.data.helpers[id] ?? 0; return n === 0 ? HELPERS[id].cost : n < 5 ? Math.round((HELPERS[id].cost * TRAINING[n - 1]) / 10) * 10 : null; }
  wage(id: HelperId) { return Math.round(HELPERS[id].wage * (1 + ((this.data.helpers[id] ?? 1) - 1) * 0.35)); }
  hire(id: HelperId) {
    const c = this.helperCost(id), { data } = this;
    if (c === null || this.lock(HELPERS[id]) || !this.pay(c)) return false;
    data.helpers[id] = (data.helpers[id] ?? 0) + 1;
    if (!data.team.includes(id) && data.team.length < this.k.team) data.team.push(id);
    this.write(); return true;
  }
  toggleTeam(id: HelperId) {
    const { data } = this;
    if (data.team.includes(id)) data.team = data.team.filter((t) => t !== id);
    else if (data.helpers[id] && data.team.length < this.k.team) data.team.push(id);
    else return false;
    this.write(); return true;
  }

  /* furniture */
  buy(id: FurnitureId) { const f = furniture(id); if (f.gift || this.lock(f) || !this.pay(f.cost)) return false; this.data.store[id] = (this.data.store[id] ?? 0) + 1; this.write(); return true; }
  sell(id: FurnitureId) { const n = this.data.store[id] ?? 0, f = furniture(id); if (!n || f.gift) return false; this.data.store[id] = n - 1; this.data.coins += Math.floor(f.cost / 2); this.write(); return true; }
  surface(kind: 'wall' | 'floor', id: string) {
    const { data } = this, own = (kind === 'wall' ? data.walls : data.floors) as string[], s = kind === 'wall' ? WALLS[id as WallId] : FLOORS[id as FloorId];
    if (!own.includes(id)) { if (this.lock(s) || !this.pay(s.cost)) return false; own.push(id); }
    if (kind === 'wall') data.room.wall = id as WallId; else data.room.floor = id as FloorId;
    this.write(); return true;
  }

  /** Zimta's hat and the awning; null follows the place. */
  dress(kind: 'hat' | 'awning', id: PlaceId | null) { const { room } = this.data; if (id) room[kind] = id; else delete room[kind]; this.write(); }

  /* album */
  private wish(rng: Rng) { const { data } = this; data.wishes = makeWishes(rng, { day: data.day, level: this.level, menu: data.menu, toppings: data.toppings }); }
  sticker(id: string): 'glued' | 'ready' | 'open' { const s = STICKERS.find((x) => x.id === id)!; return this.data.stickers.includes(id) ? 'glued' : s.have(this) >= s.n ? 'ready' : 'open'; }
  /** Friends who like to stay in the evening. */
  get regulars() { return KINDS.filter((k) => this.hearts(k) > 0); }
  get readyStickers() { return STICKERS.filter((s) => this.sticker(s.id) === 'ready').length; }
  /** Glues a sticker in. Returns the present when this one completes a row. */
  glue(id: string): { pay: number; gift: FurnitureId | null } | null {
    if (this.sticker(id) !== 'ready') return null;
    const { data } = this, { pay } = STICKERS.find((x) => x.id === id)!;
    data.stickers.push(id); data.coins += pay;
    const gift = TROPHIES.find(([n]) => n === data.stickers.length)?.[1] ?? null;
    if (gift) data.store[gift] = (data.store[gift] ?? 0) + 1;
    this.write(); return { pay, gift };
  }

  /* journey */
  goals(): { goal: Goal; have: number; done: boolean }[] {
    const { data } = this;
    return PLACES[data.place].goals.map((goal) => {
      const now = goal.key === 'cosy' ? this.cosy : goal.key === 'hearts' ? this.allHearts : goal.key === 'level' ? this.level : (data.counts[goal.key] ?? 0);
      const done = data.reached.includes(this.goalId(goal));
      return { goal, have: done ? goal.n : Math.min(goal.n, now), done: done || now >= goal.n };
    });
  }
  private goalId(g: Goal) { return `${this.data.place}:${g.key}`; }
  /** The next place, once the current one is finished and it is new. */
  get next(): PlaceId | null { const i = PLACE_ORDER.indexOf(this.data.far); return this.data.place === this.data.far && i < PLACE_ORDER.length - 1 && this.goals().every((g) => g.done) ? PLACE_ORDER[i + 1] : null; }
  travel(to: PlaceId, rng = new Rng()) {
    const { data } = this, fresh = PLACE_ORDER.indexOf(to) > PLACE_ORDER.indexOf(data.far);
    if (fresh && to !== this.next) return false;
    if (fresh) { data.far = to; data.counts = {}; }
    data.place = to; this.plan(rng); this.write();
    return true;
  }

  /* days */
  setup(): DaySetup {
    const d = this.data;
    return structuredClone({ seed: d.tomorrow.seed + d.day * 7919, day: d.day, level: this.level, place: d.place, event: d.tomorrow.event, craving: d.tomorrow.craving ?? undefined, menu: d.menu, toppings: d.toppings, served: d.served, room: d.room, up: d.up, team: d.team.map((t) => [t, d.helpers[t] ?? 1] as [HelperId, number]), friends: d.friends, pupils: Object.fromEntries(PLACE_ORDER.filter((id) => this.pupilOpen(id)).map((id) => [id, d.pupils[id] ?? 0])), known: d.met });
  }
  plan(rng = new Rng()) {
    const { data } = this, open = (Object.keys(EVENTS) as EventId[]).filter((e) => EVENTS[e].level <= this.level && e !== data.tomorrow.event && !(e === 'hitze' && data.place === 'berg') && !(e === 'regen' && data.place === 'sterne'));
    const event = open.length ? rng.weighted(open, (e) => EVENTS[e].weight) : 'normal';
    data.tomorrow = { event, craving: event === 'heimlich' ? rng.pick(data.recipes) : null, seed: rng.int(1, 1e9) };
    this.wish(rng);
  }

  private judge(s: DayStats, left: number): DayResult['feast'] {
    const { data } = this, { place } = data, share = feastShare(s, left), medal = medalOf(share), best = this.medals(place);
    const prize = medal > best ? Math.round(this.feastCost * (medal - best) * 0.8 / 5) * 5 : 0, gift = medal === 3 && best < 3 ? FEASTS[place].prize : null;
    data.medals[place] = Math.max(best, medal); data.coins += prize;
    if (gift) data.store[gift] = (data.store[gift] ?? 0) + 1;
    return { place, share, medal, best, prize, gift };
  }
  /** `left` is how many guests never got in when a feast ended, or null after a normal day. */
  finish(s: DayStats, rng = new Rng(), left: number | null = null): DayResult {
    const { data } = this, levelBefore = this.level, wages = data.team.reduce((n, t) => n + this.wage(t), 0);
    const before = new Set(this.goals().filter((g) => g.done).map((g) => g.goal.key)), couldGo = !!this.next;
    const takings = s.sales + s.tips, pocket = pocketMoney(data.pupils), net = takings - s.goods - wages + pocket;
    const feast = left === null ? null : this.judge(s, left);
    const wishes = (feast ? [] : data.wishes).map((wish) => ({ wish, done: wishHave(wish, s) >= wish.n })), granted = wishes.filter((w) => w.done);
    data.coins = Math.max(0, data.coins + net) + granted.reduce((n, w) => n + w.wish.pay, 0); data.rep = Math.max(0, data.rep + s.rep + granted.length * 3);
    const t = data.totals, sums = { served: s.served, coins: Math.max(0, net), perfect: s.perfect, tops: s.tops, magic: s.magic, parcels: s.parcels ?? 0, greeted: s.greeted ?? 0, wishes: granted.length, flawless: Number(!s.angry && s.served > 4), fun: s.fun ?? 0 };
    data.met = [...new Set([...data.met, ...(s.met ?? [])])];
    for (const k of Object.keys(sums) as (keyof typeof sums)[]) t[k] += sums[k];
    const ranks: DishId[] = [];
    for (const [id, n] of Object.entries(s.dishes) as [DishId, number][]) { const was = data.served[id] ?? 0; data.served[id] = was + n; if (rankOf(was + n) > rankOf(was)) ranks.push(id); }
    const hearts: DayResult['hearts'] = [];
    for (const [kind, n] of Object.entries(s.friends) as [Kind, number][]) {
      const was = this.hearts(kind); data.friends[kind] = (data.friends[kind] ?? 0) + n;
      for (let h = was + 1; h <= this.hearts(kind); h++) {
        const gift = h === 4 && !data.gifts.includes(kind) ? FRIENDS[kind].gift : null;
        if (gift) { data.gifts.push(kind); data.store[gift] = (data.store[gift] ?? 0) + 1; }
        hearts.push({ kind, heart: h, gift });
      }
    }
    const c = data.counts, add = (k: string, n: number) => { c[k] = (c[k] ?? 0) + n; };
    if (data.place === data.far) {
      add('served', s.served); add('perfect', s.perfect); add('tops', s.tops); add('magic', s.magic); add('parcels', s.parcels ?? 0);
      for (const t of ['kalt', 'warm', 'zauber', 'frucht']) add(t, s.tags[t] ?? 0);
      if (!s.angry && s.served > 4) add('flawless', 1);
      c.dayCoins = Math.max(c.dayCoins ?? 0, takings);
    }
    const goals = this.goals().filter((g) => g.done && !before.has(g.goal.key)).map((g) => g.goal);
    this.keepGoals();
    const record = data.day > 1 && takings > data.best.coins;
    data.best.coins = Math.max(data.best.coins, takings); data.best.streak = Math.max(data.best.streak, s.best); data.best.combo = Math.max(data.best.combo, s.combo ?? 0);
    data.day++; this.plan(rng); this.write();
    return { sales: s.sales, tips: s.tips, goods: s.goods, wages, pocket, net, rep: s.rep, wishes, levelBefore, level: this.level, ranks, hearts, goals, record, canTravel: !couldGo && !!this.next, feast };
  }
  /** A goal stays reached, even when the plant that made it cosy moves back to the shed. */
  keepGoals() { for (const g of this.goals()) { const id = this.goalId(g.goal); if (g.done && !this.data.reached.includes(id)) this.data.reached.push(id); } }

  /** Things that level `l` put on sale, for the result screen. */
  unlocks(l: number): string[] {
    const here = (o: { level: number; place?: PlaceId }) => o.level === l && !(o.place && PLACE_ORDER.indexOf(o.place) > PLACE_ORDER.indexOf(this.data.far));
    return [
      ...DISH_IDS.filter((d) => here(DISHES[d]) && DISHES[d].cost).map((d) => `Rezept: ${DISHES[d].name}`), ...TOPPING_IDS.filter((t) => here(TOPPINGS[t])).map((t) => `Zutat: ${TOPPINGS[t].name}`),
      ...UPGRADE_IDS.filter((u) => UPGRADES[u].steps.some(here)).map((u) => UPGRADES[u].name), ...HELPER_IDS.filter((h) => here(HELPERS[h])).map((h) => `${HELPERS[h].job} ${HELPERS[h].name}`),
      ...FURNITURE_IDS.filter((f) => here(furniture(f)) && !furniture(f).gift && l > 1).map((f) => furniture(f).name),
    ];
  }

  private tidy() {
    const d = this.data;
    d.menu = d.menu.filter((m) => m in DISHES && d.recipes.includes(m)).slice(0, this.k.menu);
    if (!d.menu.length) d.menu = [...FRESH.menu];
    d.room.items = d.room.items.filter((p) => FURNITURE_IDS.includes(p.id));
  }
}
export { MAX_LEVEL, SPECIES };
