import { Rng } from '@kit/math';
import { BAU, DAY, GLAD_UP, GOODS, GOOD_IDS, NAMES, NEEDS, NODES, SEASONS, SEASON_DAYS, TIERS, WAYS, bau, isWay, type BauId, type Bundle, type Good, type Need, type NodeKind, type Plan, type Plant, type Season, type WayId } from './data';
import { drop, festTick, guestTick, type Guest } from './besuch';
import { T, makeLand, type Land } from './maps';
import type { Chapter, Goal, Scene } from './scenes';
import { Paths } from './path';

export const TICK = 0.1;
const LOAD = 4, OUT_FULL = 6;
const N8 = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]] as const;
const keys = <K extends string>(o: Partial<Record<K, unknown>>) => Object.keys(o) as K[];
const sum = (o: Bundle) => { let n = 0; for (const k in o) n += o[k as Good]!; return n; };

export type Step =
  | { o: 'go'; x: number; y: number }
  | { o: 'take' }
  | { o: 'store' }
  | { o: 'site'; b: number }
  | { o: 'feed'; b: number }
  | { o: 'home'; b: number; k: Need; worth: number }
  | { o: 'pick'; b: number; tile: number; s: number }
  | { o: 'drop'; b: number }
  | { o: 'make'; b: number; s: number }
  | { o: 'field'; b: number; s: number }
  | { o: 'plant'; b: number; tile: number; s: number }
  | { o: 'hammer'; b: number; s: number }
  | { o: 'visit'; b: number; k: Need; s: number }
  | { o: 'rest'; s: number; how: 'sit' | 'dance' | 'look' };

export interface Wusel {
  id: number; name: string; fur: number; x: number; y: number; px: number; py: number; face: number;
  home: number; job: number;
  steps: Step[]; way: number[]; t: number;
  /** Goods in the paws. `paid` counts goods that are reserved but not picked up yet. */
  hold: { g: Good; n: number; paid?: boolean } | null;
  /** A promise that has to be withdrawn if the errand is called off. */
  due: { b: number; g: Good; n: number } | null; errand: { b: number; k: Need } | null; node: number;
  moving: boolean; bag?: boolean;
}
export interface Works { need: Bundle; got: Bundle; done: number; time: number; up?: boolean }
export interface House {
  id: number; k: BauId; x: number; y: number; tier: number; ok: boolean; works: Works | null;
  in: Bundle; out: Bundle; due: Bundle; crew: number; off: boolean; lack: string;
  larder: Partial<Record<Need, number>>; mood: Partial<Record<Need, number>>; glad: number; charm: number; sad: number;
  grow: number; sown: boolean; plant: Plant; hum: number; seen: number;
}
export interface Node { k: NodeKind; n: number; r: number; c: number }
export interface Deal { give: Good | 'knopf'; giveN: number; get: Good | 'knopf'; getN: number; done: boolean }
/** A small favour one of the Wusel asks for. */
export interface Wish { who: number; name: string; give?: Good; build?: BauId; n: number; from: number; pay: number; text: string }
export type Weather = 'sonne' | 'regen' | 'wind';
export interface State {
  t: number; rng: number; next: number; knopf: number; stock: Bundle; houses: House[]; folk: Wusel[]; nodes: [number, NodeKind, number, number][]; ways: [number, number][]; wear: [number, number][];
  crow: { here: boolean; t: number; deals: Deal[]; visits: number }; coming: number; weather: Weather; weatherT: number;
  made: Bundle; stats: Record<string, number>; peak: number;
  /** Chapter of the story, bonus goals reached, whether the last chapter is done. */ step: number; bonus: boolean[]; won: boolean; wish: Wish | null; wishT: number;
  /* Since the second round; older saves do not have these. */
  /** Visitor from the big world, how many came, seconds to the next. */ guest?: Guest | null; visits?: number; guestT?: number;
  /** Running feast, when the next may start, seconds of good mood left. */ fest?: { b: number; t: number } | null; festT?: number; cheer?: number; fundT?: number;
}
export type Ev =
  | { t: 'built' | 'up' | 'placed' | 'gone' | 'removed' | 'lack'; b: House } | { t: 'made'; b: House; g: Good; n: number } | { t: 'stored'; x: number; y: number; g: Good; n: number }
  | { t: 'pick'; x: number; y: number; k: NodeKind } | { t: 'hammer'; x: number; y: number } | { t: 'born' | 'left'; w: Wusel; b: House } | { t: 'season'; s: Season } | { t: 'weather'; w: Weather }
  | { t: 'crow'; here: boolean } | { t: 'dance'; w: Wusel } | { t: 'fund'; x: number; y: number; n: number; by?: 'schnecke' } | { t: 'guest'; g: Guest; what: 'kommt' | 'da' | 'hand' | 'froh' | 'geht' } | { t: 'fest'; on: boolean; b: House } | { t: 'stage'; b: House; n: number }
  | { t: 'chapter'; n: number } | { t: 'won' } | { t: 'bonus'; g: Goal } | { t: 'wish'; done: boolean; wish: Wish };

const WAY_NO: Record<WayId, number> = { weg: 1, knopfweg: 2, steg: 3 };
export const WAY_AT: (WayId | null)[] = [null, 'weg', 'knopfweg', 'steg'];

export class World {
  readonly land: Land; readonly size: number; readonly scene: Scene;
  readonly nodes = new Map<number, Node>();
  /** House id per tile, 0 = none. */
  readonly occ: Int32Array; readonly ways: Uint8Array; readonly wear: Float32Array; readonly cost: Float32Array; readonly comp: Int16Array;
  s: State; events: Ev[] = []; allow: Plan[] = [];
  /** Counts up whenever roads, houses or trails changed the look of the ground. */
  version = 0; dirt = new Set<number>();
  /** Made and used per minute, a sliding average. */
  readonly plus: Bundle = {}; readonly minus: Bundle = {};
  readonly rng: Rng; private paths: Paths; private lost = 0; private low = new Set<number>(); private sec = 0; private index = new Map<number, House>(); private wake = 0;

  constructor(scene: Scene, saved?: State | null) {
    this.scene = scene; this.land = makeLand(scene.place); const n = (this.size = this.land.size);
    this.occ = new Int32Array(n * n); this.ways = new Uint8Array(n * n); this.wear = new Float32Array(n * n); this.cost = new Float32Array(n * n); this.comp = new Int16Array(n * n);
    this.paths = new Paths(n);
    if (saved) {
      this.s = structuredClone(saved); this.rng = new Rng(saved.rng);
      for (const [t, k, a, r] of saved.nodes) { this.nodes.set(t, { k, n: a, r, c: 0 }); if (a <= 0) this.low.add(t); }
      for (const [t, k] of saved.ways) this.ways[t] = k; for (const [t, k] of saved.wear) this.wear[t] = k;
      for (const h of this.s.houses) { this.index.set(h.id, h); const b = bau(h.k); for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) { const t = (h.y + j) * n + h.x + i; this.occ[t] = h.id; this.ways[t] = 0; this.nodes.delete(t); this.low.delete(t); } }
      this.remap();
    } else {
      this.rng = new Rng(scene.place.seed * 31 + 5);
      this.s = { t: 0, rng: 0, next: 1, knopf: scene.knopf, stock: { ...scene.stock }, houses: [], folk: [], nodes: [], ways: [], wear: [], crow: { here: false, t: 25, deals: [], visits: 0 }, coming: 0, weather: 'sonne', weatherT: 70, made: {}, stats: {}, peak: 0, step: 0, bonus: scene.bonus.map(() => false), won: false, wish: null, wishT: 60 };
      for (const [t, k] of this.land.nodes) this.nodes.set(t, { k, n: NODES[k].n, r: 0, c: 0 });
      const [x, y] = this.land.start, boot = this.put('stiefel', x, y); boot.ok = true; boot.works = null; boot.tier = 0; this.remap();
      for (let i = 0; i < 6; i++) this.born(boot, true);
      this.events = [];
    }
    this.open();
    for (const h of this.s.houses) this.charmOf(h);
  }

  /** Plain data to save. Errands are called off first, on a copy, so nothing gets lost. */
  snapshot(): State {
    const nodes = [...this.nodes].map(([t, d]) => [t, d.k, d.n, Math.round(d.r)] as [number, NodeKind, number, number]);
    const s: State = structuredClone({ ...this.s, rng: this.rng.state, nodes, ways: [], wear: [] });
    this.ways.forEach((k, t) => { if (k) s.ways.push([t, k]); }); this.wear.forEach((k, t) => { if (k > 1) s.wear.push([t, Math.round(k)]); });
    for (const w of s.folk) { if (w.hold) s.stock[w.hold.g] = (s.stock[w.hold.g] ?? 0) + w.hold.n; w.hold = null; w.due = null; w.errand = null; w.steps = []; w.way = []; w.node = -1; w.t = 0; w.moving = false; }
    for (const h of s.houses) h.due = {};
    return s;
  }

  /* ------------------------------------------------ reading */
  get season(): Season { return this.scene.calm ? this.scene.season : SEASONS[(SEASONS.indexOf(this.scene.season) + Math.floor(this.s.t / DAY / SEASON_DAYS)) % 4]; }
  /** 0..1 through the day; 0 is morning, night begins at about 0.72. */
  get hour() { return (this.s.t / DAY) % 1; }
  get seasonLeft() { const l = DAY * SEASON_DAYS; return l - (this.s.t % l); }
  get winter() { return this.season === 'winter'; }
  get boot() { return this.s.houses[0]; }
  get pop() { return this.s.folk.length; }
  get beds() { let n = 0; for (const h of this.s.houses) if (h.ok) n += this.bedsOf(h); return n; }
  get free() { let n = 0; for (const w of this.s.folk) if (!w.job) n++; return n; }
  bedsOf(h: House) { return h.k === 'stiefel' || h.k === 'haus' ? TIERS[h.tier].beds : 0; }
  house(id: number) { return this.index.get(id); }
  at(x: number, y: number) { return Math.floor(y) * this.size + Math.floor(x); }
  inside(x: number, y: number) { return x >= 0 && y >= 0 && x < this.size && y < this.size; }
  stock(g: Good) { return this.s.stock[g] ?? 0; }
  cap() { let n = 40; for (const h of this.s.houses) if (h.k === 'lager' && h.ok) n += 25; return n; }
  count(k: BauId, ready = true) { let n = 0; for (const h of this.s.houses) if (h.k === k && (h.ok || !ready)) n++; return n; }
  homes(tier: number) { let n = 0; for (const h of this.s.houses) if (h.k === 'haus' && h.ok && h.tier >= tier) n++; return n; }
  live(h: House) { return this.s.folk.filter((w) => w.home === h.id); }
  staff(h: House) { return this.s.folk.filter((w) => w.job === h.id); }
  name(h: House) { return h.k === 'haus' ? TIERS[h.tier].name : BAU[h.k].name; }
  needsOf(h: House): Need[] { const t = TIERS[h.tier]; return this.winter && h.k === 'haus' ? [...t.needs, 'waerme'] : t.needs; }
  /** How content everybody is, 0..1. */
  get glad() { let a = 0, n = 0; for (const w of this.s.folk) { const h = this.house(w.home); if (h) { a += h.glad; n++; } } return n ? a / n : 0; }
  affordable(p: Plan) { return isWay(p) ? keys(WAYS[p].cost).every((g) => this.stock(g) >= WAYS[p].cost[g]!) && this.s.knopf >= WAYS[p].knopf : this.s.knopf >= (bau(p).knopf ?? 0); }
  /** Goods of a plan that are not in stock yet. */
  missing(cost: Bundle) { return keys(cost).filter((g) => this.stock(g) < cost[g]!); }
  /** Every lamp as x, y and reach. */
  lamps: [number, number, number][] = [];
  private lampsNow() { this.lamps = this.s.houses.flatMap((h) => { const b = bau(h.k), r = h.k === 'stiefel' ? 8.5 : h.ok ? b.lamp ?? 0 : 0; return r ? [[h.x + b.w / 2, h.y + b.h / 2, r] as [number, number, number]] : []; }); }
  lit(x: number, y: number) { for (const [a, b, r] of this.lamps) if ((a - x) ** 2 + (b - y) ** 2 < r * r) return true; return false; }
  door(h: House): [number, number] { const b = bau(h.k); return h.k === 'hafer' || h.k === 'minze' ? [h.x + 1.5, h.y + 2.6] : [h.x + b.w / 2, h.y + b.h - 0.12]; }
  nodesNear(k: NodeKind, x: number, y: number, r: number) { const out: number[] = [], { size } = this; for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) if (this.inside(i, j) && Math.hypot(i + 0.5 - x, j + 0.5 - y) <= r && this.nodes.get(j * size + i)?.k === k) out.push(j * size + i); return out; }
  private around = new Map<number, number[]>();
  /** Plants a hut works on. Remembered until something is built or planted. */
  plantsOf(h: House) { let l = this.around.get(h.id); if (!l) { const b = bau(h.k); this.around.set(h.id, (l = this.nodesNear(b.node ?? h.plant, h.x + b.w / 2, h.y + b.h / 2, b.radius!))); } return l; }
  soilOf(x: number, y: number) { let n = 0; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) if (this.inside(x + i, y + j) && this.land.ground[(y + j) * this.size + x + i] === T.Erde) n++; return n / 9; }

  /** Why a plan does not fit here, or null when it does. */
  blocked(p: Plan, x: number, y: number, moving = 0): string | null {
    const { size } = this, g = this.land.ground;
    if (isWay(p)) {
      if (!this.inside(x, y)) return 'Hier ist die Welt zu Ende.';
      const t = y * size + x, water = g[t] === T.Wasser;
      if (g[t] === T.Dickicht) return 'Zu dichtes Gestrüpp.';
      if (this.occ[t]) return 'Hier steht schon etwas.';
      if (p === 'steg' ? !water : water) return p === 'steg' ? 'Stege gehören aufs Wasser.' : 'Hier braucht es einen Steg.';
      if (this.nodes.get(t)?.k === 'fels') return 'Hier liegen Kiesel.';
      return this.ways[t] === WAY_NO[p] ? 'Hier liegt schon ein Weg.' : null;
    }
    const b = bau(p); let shore = false;
    for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) {
      const a = x + i, c = y + j, t = c * size + a;
      if (!this.inside(a, c) || g[t] === T.Dickicht) return 'Zu dichtes Gestrüpp.';
      if (g[t] === T.Wasser) return 'Hier ist Wasser.';
      if (this.occ[t] && this.occ[t] !== moving) return 'Hier steht schon etwas.';
      if (this.nodes.get(t)?.k === 'fels') return 'Kieselhaufen kann man nicht überbauen.';
      if (b.kind === 'feld' && g[t] === T.Sand) return 'Auf Sand wächst nichts.';
      for (const [dx, dy] of N8) if (this.inside(a + dx, c + dy) && g[(c + dy) * size + a + dx] === T.Wasser) shore = true;
    }
    if (b.shore && !shore) return 'Muss direkt am Wasser stehen.';
    if (b.node && !this.nodesNear(b.node, x + b.w / 2, y + b.h / 2, b.radius!).length) return `In der Nähe fehlt: ${NODES[b.node].name}.`;
    if (this.scene.dark && !this.lit(x + b.w / 2, y + b.h / 2)) return 'Zu dunkel. Stell erst ein Glühwürmchenglas in die Nähe.';
    if (b.kind === 'wunder' && !moving && this.count(p, false)) return 'Davon gibt es nur eins.';
    return null;
  }

  /* ------------------------------------------------ building */
  private put(k: BauId, x: number, y: number): House {
    const b = bau(k), h: House = { id: this.s.next++, k, x, y, tier: 1, ok: false, works: { need: { ...b.cost }, got: {}, done: 0, time: b.build }, in: {}, out: {}, due: {}, crew: b.jobs ?? 0, off: false, lack: '', larder: {}, mood: {}, glad: 0.6, charm: 0, sad: 0, grow: 0, sown: false, plant: 'busch', hum: 0, seen: 0 };
    this.s.houses.push(h); this.index.set(h.id, h); this.stamp(h, h.id);
    return h;
  }
  private stamp(h: House, id: number) {
    const b = bau(h.k);
    for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) { const t = (h.y + j) * this.size + h.x + i; this.occ[t] = id; if (id) { this.nodes.delete(t); this.low.delete(t); this.ways[t] = 0; } this.wear[t] = 0; }
    this.version++;
  }
  place(p: Plan, x: number, y: number): House | null {
    if (this.blocked(p, x, y) || !this.affordable(p)) return null;
    if (isWay(p)) { this.paint(p, x, y); return null; }
    const h = this.put(p, x, y); this.s.knopf -= bau(p).knopf ?? 0; this.remap();
    if (h.k === 'gaertner') h.plant = (['busch', 'beere', 'puste', 'blume'] as const).find((k) => this.allow.includes(({ busch: 'zweigler', beere: 'beerler', puste: 'puster', blume: 'hummeln' } as const)[k])) ?? 'busch';
    this.events.push({ t: 'placed', b: h });
    return h;
  }
  /** Lays one tile of road or bridge. */
  paint(p: WayId, x: number, y: number) {
    if (this.blocked(p, x, y) || !this.affordable(p)) return false;
    const t = y * this.size + x, w = WAYS[p];
    this.erase(x, y); this.pay(w.cost); this.s.knopf -= w.knopf; this.ways[t] = WAY_NO[p]; this.wear[t] = 0; this.nodes.delete(t); this.low.delete(t); this.around.clear(); this.version++;
    if (p === 'steg') this.remap(); else this.recost(t);
    if (p === 'knopfweg') for (const h of this.s.houses) this.charmOf(h);
    return true;
  }
  erase(x: number, y: number) {
    const t = y * this.size + x, old = WAY_AT[this.ways[t]]; if (!old) return false;
    if (old === 'steg' && this.s.folk.some((w) => this.at(w.x, w.y) === t)) return false;
    this.ways[t] = 0; this.refund(WAYS[old].cost); this.s.knopf += WAYS[old].knopf; this.version++;
    if (old === 'steg') { this.remap(); for (const w of this.s.folk) if (w.way.includes(t)) this.cancel(w); } else this.recost(t);
    return true;
  }
  private pay(c: Bundle) { for (const g of keys(c)) this.s.stock[g] = this.stock(g) - c[g]!; }
  private refund(c: Bundle) { for (const g of keys(c)) this.s.stock[g] = this.stock(g) + c[g]!; }
  /** Everything comes back: the village never punishes a change of mind. */
  remove(h: House) {
    if (h.k === 'stiefel') return;
    this.detach(h);
    this.refund(h.works ? h.works.got : bau(h.k).cost); if (h.ok) { this.refund(h.in); this.refund(h.out); if (h.works?.up || h.tier > 1) for (let i = 2; i <= h.tier; i++) this.refund(TIERS[i].up!); }
    this.s.knopf += bau(h.k).knopf ?? 0;
    this.stamp(h, 0); this.s.houses.splice(this.s.houses.indexOf(h), 1); this.index.delete(h.id); this.remap();
    for (const w of this.s.folk) { if (w.job === h.id) w.job = 0; if (w.home === h.id) this.rehome(w); }
    for (const o of this.s.houses) this.charmOf(o);
    this.events.push({ t: 'removed', b: h });
  }
  private rehome(w: Wusel) {
    const spare = this.s.houses.find((h) => h.ok && this.live(h).length < this.bedsOf(h));
    // Without a bed they squeeze into the boot until there is room.
    w.home = (spare ?? this.boot).id;
  }
  /** Calls off every errand that has to do with this house. */
  private detach(h: House) { for (const w of this.s.folk) if (w.due?.b === h.id || w.errand?.b === h.id || w.steps.some((s) => 'b' in s && s.b === h.id)) this.cancel(w); h.due = {}; }
  move(h: House, x: number, y: number) {
    if (this.blocked(h.k, x, y, h.id)) return false;
    this.detach(h); this.stamp(h, 0); h.x = x; h.y = y; this.stamp(h, h.id); this.remap();
    for (const o of this.s.houses) this.charmOf(o);
    this.events.push({ t: 'placed', b: h });
    return true;
  }
  /** Why a home cannot grow right now, or null. */
  upBlocked(h: House): string | null {
    const next = TIERS[h.tier + 1];
    if (h.k !== 'haus' || !next || !h.ok || h.works) return h.works ? 'Hier wird schon gebaut.' : 'Mehr geht nicht.';
    if (!this.mayTier(h.tier + 1)) return 'Das können die Wusel noch nicht.';
    if (!this.live(h).length) return 'Hier wohnt noch niemand.';
    if (h.glad < GLAD_UP) return 'Die Bewohner müssen erst zufriedener sein.';
    if (this.s.knopf < (next.knopf ?? 0)) return 'Es fehlen Knöpfe.';
    return null;
  }
  /** A tier is open when everything its homes ask for can be built. */
  mayTier(n: number) { const a = this.allow; return n <= 1 || (n === 2 ? a.includes('toaster') && a.includes('spieluhr') : n === 3 ? a.includes('strick') && a.includes('teestube') && a.includes('badetasse') : a.includes('glas') && a.includes('kerzler') && a.includes('buecherei')); }
  upgrade(h: House) {
    if (this.upBlocked(h)) return false;
    const next = TIERS[h.tier + 1]; this.s.knopf -= next.knopf ?? 0;
    h.works = { need: { ...next.up }, got: {}, done: 0, time: 9 + h.tier * 3, up: true };
    return true;
  }
  /** Things somebody lost in the grass. */
  collect(tile: number) {
    const d = this.nodes.get(tile); if (d?.k !== 'fund') return 0;
    this.nodes.delete(tile); this.version++; const n = 12 + Math.floor(this.rng.next() * 9); this.s.knopf += n; this.stat('fund');
    this.events.push({ t: 'fund', x: (tile % this.size) + 0.5, y: Math.floor(tile / this.size) + 0.5, n });
    return n;
  }
  deal(i: number) {
    const d = this.s.crow.deals[i]; if (!this.s.crow.here || !d || d.done) return false;
    if (d.give === 'knopf' ? this.s.knopf < d.giveN : this.stock(d.give) < d.giveN) return false;
    if (d.give === 'knopf') this.s.knopf -= d.giveN; else this.pay({ [d.give]: d.giveN });
    if (d.get === 'knopf') { this.s.knopf += d.getN; this.stat('verdient', d.getN); } else this.refund({ [d.get]: d.getN });
    d.done = true; this.stat('handel'); return true;
  }
  stat(k: string, n = 1) { this.s.stats[k] = (this.s.stats[k] ?? 0) + n; }

  /** Flowers, lamps and music make the homes around them nicer. Different things count more than many equal ones. */
  private charmOf(h: House) {
    if (h.k !== 'haus' && h.k !== 'stiefel') return;
    const seen: Record<string, number> = {}; let c = 0;
    for (const o of this.s.houses) {
      const b = bau(o.k); if (!b.charm || !o.ok) continue;
      const d = Math.hypot(o.x + b.w / 2 - h.x - 1, o.y + b.h / 2 - h.y - 1); if (d > 5.5 + b.charm * 0.4) continue;
      seen[o.k] = (seen[o.k] ?? 0) + 1; c += b.charm / seen[o.k];
    }
    let p = 0; for (let y = h.y - 2; y < h.y + 4; y++) for (let x = h.x - 2; x < h.x + 4; x++) if (this.inside(x, y) && this.ways[y * this.size + x] === 2) p++;
    h.charm = Math.min(1, (c + Math.min(1.5, p * 0.15)) / 6);
  }

  /* ------------------------------------------------ the lie of the land */
  private recost(t: number) {
    const g = this.land.ground[t], w = this.ways[t], o = this.occ[t] ? this.index.get(this.occ[t]) : undefined, d = this.nodes.get(t);
    this.cost[t] = w ? 0.56 : g === T.Wasser || g === T.Dickicht ? 0 : o ? (bau(o.k).kind === 'feld' ? 1.5 : bau(o.k).w === 1 ? 2.4 : 7) : d ? (d.k === 'fels' ? 4 : 1.35) : 1 - 0.26 * Math.min(1, this.wear[t] / 40);
  }
  private remap() {
    this.lampsNow(); this.around.clear();
    const { size, comp, cost } = this; for (let t = 0; t < size * size; t++) this.recost(t);
    comp.fill(-1); let c = 0;
    for (let t = 0; t < size * size; t++) {
      if (comp[t] >= 0 || !cost[t]) continue;
      const todo = [t]; comp[t] = c;
      while (todo.length) { const i = todo.pop()!, x = i % size, y = Math.floor(i / size); for (let k = 0; k < 4; k++) { const a = x + N8[k][0], b = y + N8[k][1], j = b * size + a; if (this.inside(a, b) && comp[j] < 0 && cost[j]) { comp[j] = c; todo.push(j); } } }
      c++;
    }
  }
  private reach(w: Wusel, h: House) { return this.comp[this.at(w.x, w.y)] === this.comp[h.y * this.size + h.x]; }
  private near(w: { x: number; y: number }, ok: (h: House) => boolean): House | null {
    let best: House | null = null, d = Infinity; const c = this.comp[this.at(w.x, w.y)];
    for (const h of this.s.houses) { if (!ok(h) || this.comp[h.y * this.size + h.x] !== c) continue; const [x, y] = this.door(h), q = (x - w.x) ** 2 + (y - w.y) ** 2; if (q < d) { d = q; best = h; } }
    return best;
  }
  storeNear(w: { x: number; y: number }) { return this.near(w, (h) => h.ok && (h.k === 'lager' || h.k === 'stiefel')); }

  /* ------------------------------------------------ time */
  step(dt: number) { this.lost += dt; while (this.lost >= TICK) { this.lost -= TICK; this.tick(); } }
  /** Part of the next tick that has passed, for smooth drawing. */
  get alpha() { return this.lost / TICK; }

  private tick() {
    const s = this.s, before = this.season; s.t += TICK;
    if (this.season !== before) { this.version++; this.events.push({ t: 'season', s: this.season }); if (before === 'winter') this.stat('winter'); }
    this.sec += TICK; if (this.sec >= 1) { this.sec -= 1; this.second(); }
    for (const w of s.folk) { w.px = w.x; w.py = w.y; this.act(w); }
    for (const h of s.houses) if (h.hum > 0) h.hum -= TICK;
    guestTick(this, TICK); festTick(this, TICK);
  }

  private second() {
    const s = this.s, winter = this.winter;
    for (const t of this.low) {
      const d = this.nodes.get(t); if (!d) { this.low.delete(t); continue; }
      if (winter && d.k !== 'busch') continue;
      d.r -= winter ? 0.6 : s.weather === 'regen' ? 1.4 : s.weather === 'wind' && d.k === 'puste' ? 1.8 : 1;
      if (d.r <= 0) { d.n = NODES[d.k].n; d.r = 0; this.low.delete(t); }
    }
    for (const g of GOOD_IDS) { if (this.plus[g]) this.plus[g]! *= 59 / 60; if (this.minus[g]) this.minus[g]! *= 59 / 60; }
    if (Math.floor(s.t) % 10 === 0) this.wear.forEach((v, t) => { if (v > 0) { const l = this.trail(t); this.wear[t] = Math.max(0, v - 0.7); if (this.trail(t) !== l) { this.dirt.add(t); this.recost(t); } } });
    if (this.scene.weather !== false && (s.weatherT -= 1) <= 0) { const next = s.weather === 'sonne' ? (this.rng.chance(0.55) ? 'regen' : 'wind') : 'sonne'; s.weather = next; s.weatherT = next === 'sonne' ? 60 + this.rng.next() * 80 : 28 + this.rng.next() * 25; this.events.push({ t: 'weather', w: next }); }
    this.homesSecond(); this.crowSecond(); this.story();
    if (++this.wake % 2 === 0) this.hire();
    for (const h of s.houses) {
      if (!h.ok) continue; const b = bau(h.k);
      if (b.kind === 'feld' && h.sown && h.grow < 1 && !winter) h.grow = Math.min(1, h.grow + ((1 + this.soilOf(h.x, h.y)) * (s.weather === 'regen' ? 1.4 : 1)) / b.time!);
      if ((this.wake + h.id) % 2) continue; const l = this.lackOf(h); if (l !== h.lack) { h.lack = l; h.seen = s.t; }
    }
  }
  /** Ground that somebody heavy has flattened. */
  tread(t: number) { if (this.ways[t] || this.occ[t] || !this.cost[t]) return; const o = this.trail(t); this.wear[t] = 58; if (this.trail(t) !== o) { this.dirt.add(t); this.recost(t); } }
  /** New plants came from somewhere else than a gardener. */
  replant() { this.around.clear(); this.remap(); this.version++; }
  /** 0 grass, 1 a few prints, 2 trampled path. */
  trail(t: number) { const w = this.wear[t]; return w > 34 ? 2 : w > 12 ? 1 : 0; }

  /* ------------------------------------------------ the story */
  get chapter(): Chapter { return this.scene.chapters[Math.min(this.s.step, this.scene.chapters.length - 1)]; }
  /** Plans from the collection, open in every village. */
  private extra: Plan[] = [];
  unlock(l: Plan[]) { this.extra = l; this.open(); }
  private open() { this.allow = [...new Set([...this.extra, ...this.scene.allow, ...this.scene.chapters.slice(0, this.s.step + 1).flatMap((c) => c.open ?? [])])]; }
  private story() {
    const s = this.s;
    this.scene.bonus.forEach((g, i) => { if (!s.bonus[i] && g.read(this) >= g.n) { s.bonus[i] = true; this.events.push({ t: 'bonus', g }); } });
    if (!s.won && this.chapter.goals.every((g) => g.read(this) >= g.n)) {
      if (s.step >= this.scene.chapters.length - 1) { s.won = true; this.events.push({ t: 'won' }); }
      else { s.step++; this.open(); const g = this.chapter.gift; if (g) { s.knopf += g.knopf ?? 0; if (g.stock) this.refund(g.stock); } this.events.push({ t: 'chapter', n: s.step }); }
    }
    // The wind keeps bringing lost things.
    if ((s.fundT = (s.fundT ?? 90) - 1) <= 0) { s.fundT = 95; let n = 0; for (const d of this.nodes.values()) if (d.k === 'fund') n++; if (n < 4) drop(this, this.boot.x, this.boot.y, 15); }
    if (!s.wish) { if ((s.wishT -= 1) <= 0 && s.folk.length >= 10) this.wishFor(); return; }
    if (s.wish.build && this.count(s.wish.build) >= s.wish.from + s.wish.n) this.grant();
  }
  private wishFor() {
    const r = this.rng, w = r.pick(this.s.folk), goods = GOOD_IDS.filter((g) => this.knows(g) && !['zweige', 'bretter', 'kiesel', 'hafer', 'mehl', 'minze', 'flausch', 'papier', 'garn'].includes(g) && ((this.s.made[g] ?? 0) > 5)), deco = this.allow.filter((p): p is BauId => !isWay(p) && bau(p).kind === 'schmuck');
    if (deco.length && (!goods.length || r.chance(0.35))) { const b = r.pick(deco), n = bau(b).w > 1 ? 1 : 2; this.s.wish = { who: w.id, name: w.name, build: b, n, from: this.count(b), pay: Math.round((bau(b).knopf ?? 0) * n * 2 + 15), text: r.pick(['Hier fehlt noch etwas Hübsches!', 'Davon habe ich heute Nacht geträumt.', 'Das würde so gut zu meinem Fenster passen.']) }; }
    else if (goods.length) { const g = r.pick(goods), n = GOODS[g].price > 6 ? r.int(3, 6) : r.int(6, 14); this.s.wish = { who: w.id, name: w.name, give: g, n, from: 0, pay: Math.round(n * GOODS[g].price * 2.2 + 8), text: r.pick(['Ich mache heute ein Picknick!', 'Meine Oma hat Geburtstag.', 'Ich übe für den Wettbewerb im Vielessen.', 'Bitte, bitte, bitte!', 'Das ist für eine Überraschung. Pssst!']) }; }
    if (this.s.wish) this.events.push({ t: 'wish', done: false, wish: this.s.wish }); else this.s.wishT = 30;
  }
  private grant() { const w = this.s.wish!; this.s.knopf += w.pay; this.s.wish = null; this.s.wishT = 75; this.stat('wunsch'); const h = this.house(this.s.folk.find((q) => q.id === w.who)?.home ?? 0); if (h) for (const k in h.mood) h.mood[k as Need] = 1; this.events.push({ t: 'wish', done: true, wish: w }); }
  /** Hands over the goods somebody wished for. */
  giveWish() { const w = this.s.wish; if (!w?.give || this.stock(w.give) < w.n) return false; this.pay({ [w.give]: w.n }); this.grant(); return true; }
  dropWish() { this.s.wish = null; this.s.wishT = 75; }

  private homesSecond() {
    const s = this.s, live = new Map<number, number>(); for (const w of s.folk) live.set(w.home, (live.get(w.home) ?? 0) + 1);
    let beds = 0, best: House | null = null; const fed = this.stock('beeren') + this.stock('fisch') + this.stock('brot');
    for (const h of s.houses) {
      const cap = h.ok ? this.bedsOf(h) : 0; if (!cap) continue;
      const n = live.get(h.id) ?? 0, needs = this.needsOf(h); let a = 0, all = 0;
      for (const k of needs) { const l = (h.larder[k] = Math.max(0, (h.larder[k] ?? 0) - n)); const m = (h.mood[k] ??= 0.65); h.mood[k] = m + ((l > 0 ? 1 : 0) - m) * (l > 0 ? 0.07 : 0.028); a += h.mood[k]! * NEEDS[k].weight; all += NEEDS[k].weight; }
      let g = (a / all) * 0.88 + h.charm * 0.22; if (h.mood.essen! < 0.2) g *= 0.55; if (this.winter && h.k === 'haus' && (h.mood.waerme ?? 0) < 0.2) g *= 0.75;
      if ((s.cheer ?? 0) > 0) g += 0.1;
      h.glad = n ? Math.min(1, g) : 0.6;
      if (!n) { for (const k of needs) { h.larder[k] = Math.max(h.larder[k] ?? 0, h.tier * 30); h.mood[k] = 0.7; } }
      s.knopf += (TIERS[h.tier].rent * h.glad * n) / 60; if (n) this.stat('miete', (TIERS[h.tier].rent * h.glad * n) / 60);
      if (n < cap && h.glad >= 0.45 && !h.works) { beds += cap - n; if (!best || h.glad - n * 0.03 > best.glad) best = h; }
      if (n && h.glad < 0.22 && s.folk.length > 6) { if ((h.sad += 1) > 75) { h.sad = 20; const w = s.folk.find((q) => q.home === h.id)!; this.cancel(w); s.folk.splice(s.folk.indexOf(w), 1); this.events.push({ t: 'left', w, b: h }); } } else h.sad = Math.max(0, h.sad - 2);
    }
    // Word gets around: content villages grow faster.
    if (best && beds > 0 && s.folk.length < 170 && fed >= Math.min(20, s.folk.length * 0.25) && this.glad > 0.4) { s.coming += (0.5 + this.glad) * ((s.cheer ?? 0) > 0 ? 1.3 : 1); if (s.coming > 11) { s.coming = 0; this.born(best, false); } }
    s.peak = Math.max(s.peak, s.folk.length);
  }
  private born(h: House, first: boolean) {
    const used = new Set(this.s.folk.map((w) => w.name)), free = NAMES.filter((n) => !used.has(n)), [dx, dy] = this.door(h);
    let x = dx + (first ? this.rng.range(-1.6, 1.6) : 0), y = dy + (first ? this.rng.range(0.4, 1.8) : 0);
    if (!first) { const c = this.comp[h.y * this.size + h.x]; let far = 0; for (let i = 0; i < 40; i++) { const t = Math.floor(this.rng.next() * this.cost.length); if (this.comp[t] !== c || this.occ[t] || this.ways[t] === 3) continue; const d = Math.hypot((t % this.size) - dx, Math.floor(t / this.size) - dy), q = d > 16 ? 32 - d : d; if (q > far) { far = q; x = (t % this.size) + 0.5; y = Math.floor(t / this.size) + 0.5; } } }
    if (!this.cost[this.at(x, y)]) { x = dx; y = dy; }
    const w: Wusel = { id: this.s.next++, name: free.length ? this.rng.pick(free) : `${this.rng.pick(NAMES)} ${this.s.next}`, fur: Math.floor(this.rng.next() * 6), x, y, px: x, py: y, face: Math.PI / 2, home: h.id, job: 0, steps: [], way: [], t: 0, hold: null, due: null, errand: null, node: -1, moving: false };
    if (!first) { w.bag = true; w.steps = [{ o: 'go', x: dx, y: dy }, { o: 'rest', s: 0.6, how: 'look' }]; }
    this.s.folk.push(w); this.events.push({ t: 'born', w, b: h });
  }
  private crowSecond() {
    const c = this.s.crow, post = this.s.houses.some((h) => h.k === 'post' && h.ok); if (!post) { if (c.here) { c.here = false; c.t = 25; } return; }
    if ((c.t -= 1) > 0) return;
    c.here = !c.here; c.t = c.here ? 85 : 80; if (c.here) { c.visits++; c.deals = this.offers(); } this.events.push({ t: 'crow', here: c.here });
  }
  private offers(): Deal[] {
    const known = GOOD_IDS.filter((g) => this.knows(g)), raw: Good[] = ['zweige', 'bretter', 'kiesel', 'tau', 'beeren'], out: Deal[] = [], r = this.rng, wants = known.filter((g) => this.stock(g) >= 6);
    // She buys what is plenty and brings what is short.
    for (let i = 0; i < 3; i++) {
      const list = wants.filter((g) => !out.some((d) => d.give === g)); if (!list.length) break;
      const g = r.weighted(list, (q) => this.stock(q) * Math.sqrt(GOODS[q].price)), n = Math.max(3, Math.min(30, Math.round((this.stock(g) * r.range(0.3, 0.6)) / 1)));
      out.push({ give: g, giveN: n, get: 'knopf', getN: Math.max(2, Math.round(n * GOODS[g].price * r.range(0.8, 1.2))), done: false });
    }
    const brings = [...new Set([...known, ...raw])].sort((a, b) => this.stock(a) - this.stock(b)).slice(0, 7);
    for (const g of r.shuffle(brings).slice(0, 3)) { const n = GOODS[g].price > 6 ? r.int(3, 6) : r.int(8, 16); out.push({ give: 'knopf', giveN: Math.max(4, Math.round(n * GOODS[g].price * r.range(1.1, 1.6))), get: g, getN: n, done: false }); }
    return out;
  }
  known() { return GOOD_IDS.filter((g) => this.knows(g)); }
  /** Goods this village can make or has ever had. */
  knows(g: Good) { return this.allow.some((p) => !isWay(p) && bau(p).makes === g) || this.stock(g) > 0; }

  /** Free Wusel take up work: the emptiest workshop first, whoever lives closest. */
  private hire() {
    const s = this.s, crew = new Map<number, number>(); for (const w of s.folk) if (w.job) crew.set(w.job, (crew.get(w.job) ?? 0) + 1);
    for (const w of s.folk) if (w.job) { const h = this.house(w.job); if (!h || h.off || !h.ok || crew.get(h.id)! > h.crew) { crew.set(w.job, crew.get(w.job)! - 1); w.job = 0; this.cancel(w); } }
    // Whoever works for a full store moves to a workshop that stands empty.
    if (this.wake % 8 === 0) {
      const idle = (h: House) => { const m = bau(h.k).makes; return h.lack === 'voll' || h.lack === 'winter' || h.lack === 'leer' || (!!m && this.stock(m) > this.cap() * 0.7); };
      const open = s.houses.find((h) => h.ok && !h.off && h.crew && !crew.get(h.id) && !idle(h)), w = open && s.folk.find((q) => { const h = q.job ? this.house(q.job) : undefined; return !!h && idle(h) && this.reach(q, open); });
      if (open && w) { crew.set(w.job, crew.get(w.job)! - 1); this.cancel(w); w.job = open.id; crew.set(open.id, 1); }
    }
    const keep = Math.max(1, Math.min(8, Math.floor(s.folk.length * 0.17))); let free = s.folk.filter((w) => !w.job);
    while (free.length > keep) {
      let best: House | null = null, q = Infinity;
      for (const h of s.houses) { if (!h.ok || h.off || !h.crew) continue; const n = crew.get(h.id) ?? 0; if (n >= h.crew) continue; const b = bau(h.k), v = n * 3 + (b.makes === 'beeren' || b.makes === 'fisch' || b.makes === 'tau' || b.makes === 'zweige' ? 0 : 1) + (b.makes ? Math.min(4, (this.stock(b.makes) / this.cap()) * 5) : 0) + (h.lack && h.lack !== 'niemand' ? 2 : 0); if (v < q) { q = v; best = h; } }
      if (!best) return;
      const h = best, able = free.filter((w) => this.reach(w, h)); if (!able.length) { crew.set(h.id, 99); continue; }
      const w = able.reduce((a, b) => (Math.hypot(a.x - h.x, a.y - h.y) <= Math.hypot(b.x - h.x, b.y - h.y) ? a : b));
      w.job = h.id; crew.set(h.id, (crew.get(h.id) ?? 0) + 1); free = free.filter((v) => v !== w);
    }
  }

  /** Short word for what holds a workshop up, shown as a bubble. */
  private lackOf(h: House): string {
    const b = bau(h.k); if (!b.jobs || h.off) return '';
    if (!this.s.folk.some((w) => w.job === h.id)) return 'niemand';
    if (b.makes && (h.out[b.makes] ?? 0) >= OUT_FULL && this.stock(b.makes) >= this.cap()) return 'voll';
    if (this.winter && (b.kind === 'feld' || b.node === 'blume')) return 'winter';
    for (const g of keys(b.takes ?? {})) if ((h.in[g] ?? 0) < b.takes![g]! && !h.due[g] && h.hum <= 0 && this.stock(g) < 1 + this.kept(g)) return g;
    if (b.uses && (h.in[b.uses] ?? 0) < 0.2 && this.stock(b.uses) < 1 && !h.due[b.uses]) return b.uses;
    if (b.node && !this.plantsOf(h).some((t) => b.node === 'fels' || (this.nodes.get(t)?.n ?? 0) > 0)) return 'leer';
    return '';
  }

  /* ------------------------------------------------ one Wusel */
  cancel(w: Wusel) {
    if (w.hold) { this.s.stock[w.hold.g] = this.stock(w.hold.g) + w.hold.n; w.hold = null; }
    if (w.due) { const h = this.house(w.due.b); if (h) h.due[w.due.g] = Math.max(0, (h.due[w.due.g] ?? 0) - w.due.n); w.due = null; }
    if (w.node >= 0) { const d = this.nodes.get(w.node); if (d?.c === w.id) d.c = 0; w.node = -1; }
    w.errand = null; w.steps = []; w.way = []; w.t = 0; w.moving = false; w.bag = false;
  }
  private next(w: Wusel) { w.steps.shift(); w.t = 0; w.way = []; w.moving = false; }

  private act(w: Wusel) {
    const st = w.steps[0]; w.moving = false;
    if (!st) { w.bag = false; if (w.t > 0) { w.t -= TICK; return; } w.t = 0; this.think(w); return; }
    const h = 'b' in st ? this.house(st.b) : undefined; if ('b' in st && !h) { this.cancel(w); return; }
    switch (st.o) {
      case 'go': this.walk(w, st.x, st.y); return;
      case 'take': if (w.hold) w.hold.paid = false; this.next(w); return;
      case 'store': if (w.hold) { this.s.stock[w.hold.g] = this.stock(w.hold.g) + w.hold.n; this.events.push({ t: 'stored', x: w.x, y: w.y, ...w.hold }); w.hold = null; } this.next(w); return;
      case 'drop': if (w.hold) { h!.out[w.hold.g] = (h!.out[w.hold.g] ?? 0) + w.hold.n; w.hold = null; } this.next(w); return;
      case 'site': case 'feed': {
        const { hold, due } = w; w.hold = null; w.due = null;
        if (hold) { const box = st.o === 'site' ? h!.works?.got : h!.in; if (due) h!.due[hold.g] = Math.max(0, (h!.due[hold.g] ?? 0) - hold.n); if (box) box[hold.g] = (box[hold.g] ?? 0) + hold.n; else this.s.stock[hold.g] = this.stock(hold.g) + hold.n; if (st.o === 'feed') this.minus[hold.g] = (this.minus[hold.g] ?? 0) + hold.n; if (st.o === 'site' && h!.works) this.stage(h!); }
        this.next(w); return;
      }
      case 'home': if (w.hold) { h!.larder[st.k] = (h!.larder[st.k] ?? 0) + w.hold.n * st.worth; this.minus[w.hold.g] = (this.minus[w.hold.g] ?? 0) + w.hold.n; w.hold = null; } w.errand = null; this.next(w); return;
    }
    // From here on something takes time.
    const slow = st.o === 'rest' || st.o === 'visit' ? 1 : 0.76 + 0.34 * (this.house(w.home)?.glad ?? 0.5), was = w.t; w.t += TICK * slow;
    const beat = Math.floor(was / 0.55) !== Math.floor(w.t / 0.55);
    if (st.o === 'make' || st.o === 'visit') h!.hum = 0.6;
    if (st.o === 'hammer') { if (!h!.works) { this.next(w); return; } h!.works.done += TICK * slow; if (beat) this.events.push({ t: 'hammer', x: w.x, y: w.y }); if (h!.works.done >= h!.works.time) { this.finish(h!); this.next(w); return; } if (bau(h!.k).stages) this.stage(h!); }
    if (st.o === 'pick' && beat) this.events.push({ t: 'pick', x: (st.tile % this.size) + 0.5, y: Math.floor(st.tile / this.size) + 0.6, k: this.nodes.get(st.tile)?.k ?? 'busch' });
    if (w.t < st.s) return;
    switch (st.o) {
      case 'pick': {
        const d = this.nodes.get(st.tile), g = d && NODES[d.k].good; if (d && g) { d.c = 0; if (NODES[d.k].n) { d.n--; if (d.n <= 0) { d.r = NODES[d.k].back; this.low.add(st.tile); } } w.hold = { g, n: 1 }; this.note(g, 1); this.events.push({ t: 'made', b: h!, g, n: 1 }); }
        w.node = -1; break;
      }
      case 'make': { const b = bau(h!.k), g = b.makes!; h!.out[g] = (h!.out[g] ?? 0) + b.n!; this.note(g, b.n!); this.events.push({ t: 'made', b: h!, g, n: b.n! }); break; }
      case 'field': if (h!.sown) { const b = bau(h!.k), g = b.makes!; h!.sown = false; h!.grow = 0; h!.out[g] = (h!.out[g] ?? 0) + b.n!; this.note(g, b.n!); this.events.push({ t: 'made', b: h!, g, n: b.n! }); } else { h!.sown = true; h!.grow = 0; } break;
      case 'plant': { const t = st.tile; if (!this.occ[t] && !this.ways[t] && !this.nodes.has(t)) { this.nodes.set(t, { k: h!.plant, n: 0, r: 26, c: 0 }); this.low.add(t); this.recost(t); this.around.clear(); this.stat('gepflanzt'); } w.node = -1; break; }
      case 'visit': { const home = w.errand && this.house(w.errand.b), b = bau(h!.k); if (b.uses) { h!.in[b.uses] = Math.max(0, (h!.in[b.uses] ?? 0) - (b.uses === 'buecher' ? 0.12 : 0.34)); } if (home) home.larder[st.k] = (home.larder[st.k] ?? 0) + st.s / 6 * NEEDS[st.k].worth; w.errand = null; this.stat(h!.k); break; }
    }
    this.next(w);
  }
  private note(g: Good, n: number) { this.plus[g] = (this.plus[g] ?? 0) + n; this.s.made[g] = (this.s.made[g] ?? 0) + n; }
  /** Wonders grow in steps. The tier remembers which step stands. */
  private stage(h: House) { const n = bau(h.k).stages; if (!n || !h.works) return; const p = (sum(h.works.got) / sum(h.works.need)) * 0.7 + (h.works.done / h.works.time) * 0.3, t = 1 + Math.floor(p * n * 0.999); if (t > h.tier) { h.tier = t; this.events.push({ t: 'stage', b: h, n: t }); } }
  private finish(h: House) {
    const up = h.works!.up; h.works = null; h.due = {};
    if (up) { h.tier++; for (const k of TIERS[h.tier].needs) if (h.mood[k] === undefined) { h.mood[k] = 0.5; h.larder[k] = 45 * TIERS[h.tier].beds; } this.events.push({ t: 'up', b: h }); }
    else { h.ok = true; if (bau(h.k).stages) h.tier = bau(h.k).stages! + 1; this.stat('gebaut'); this.events.push({ t: 'built', b: h }); }
    this.lampsNow(); for (const o of this.s.houses) this.charmOf(o);
  }

  private walk(w: Wusel, x: number, y: number) {
    const here = this.at(w.x, w.y), goal = this.at(x, y);
    if (!w.way.length && here !== goal) {
      if (!this.cost[here]) { [w.x, w.y] = this.door(this.boot); w.px = w.x; w.py = w.y; }
      const p = this.paths.find(this.at(w.x, w.y), goal, this.cost); if (!p) { this.cancel(w); w.t = 1.5; return; }
      w.way = p;
    }
    const last = w.way.length <= 1, t = w.way[0], wob = ((w.id * 37) % 10) / 10 - 0.45, tx = last ? x : (t % this.size) + 0.5 + wob * 0.42, ty = last ? y : Math.floor(t / this.size) + 0.5 + wob * 0.36;
    const c = this.cost[here] || 1, v = (2.3 / Math.min(2.2, c)) * TICK * (w.hold && !w.hold.paid ? 0.92 : 1), dx = tx - w.x, dy = ty - w.y, l = Math.hypot(dx, dy);
    w.moving = true; if (l > 0.02) w.face = Math.atan2(dy, dx);
    if (l > v) { w.x += (dx / l) * v; w.y += (dy / l) * v; } else { w.x = tx; w.y = ty; if (last) { this.next(w); return; } w.way.shift(); }
    const now = this.at(w.x, w.y);
    if (now !== here && !this.ways[now] && !this.occ[now]) { const o = this.trail(now); this.wear[now] = Math.min(60, this.wear[now] + 1); if (this.trail(now) !== o) { this.dirt.add(now); this.recost(now); } }
  }

  private think(w: Wusel) {
    if (w.hold) { this.toStore(w); return; }
    if (this.s.fest && this.party(w)) return;
    if (this.errand(w)) return;
    const j = w.job ? this.house(w.job) : undefined;
    if (j?.ok && !j.off && this.reach(w, j) && this.work(w, j)) return;
    if (this.help(w)) return;
    this.idle(w);
  }
  private go(w: Wusel, h: House): Step { const [x, y] = this.door(h), o = ((w.id * 53) % 9) / 9 - 0.5; return { o: 'go', x: x + o * 0.7, y: y + 0.03 }; }
  private toStore(w: Wusel) { const s = this.storeNear(w); if (!s) { this.cancel(w); w.t = 2; return; } w.steps.push(this.go(w, s), { o: 'store' }); }
  private reserve(w: Wusel, g: Good, n: number) { this.s.stock[g] = this.stock(g) - n; w.hold = { g, n, paid: true }; }

  private errand(w: Wusel): boolean {
    const h = this.house(w.home); if (!h?.ok || !this.reach(w, h)) return false;
    const n = this.s.folk.reduce((a, q) => a + (q.home === h.id ? 1 : 0), 0);
    for (const k of this.needsOf(h)) {
      const need = NEEDS[k] as { goods?: readonly Good[]; at?: BauId; worth: number }, l = h.larder[k] ?? 0;
      if (l > n * 38 || this.s.folk.some((q) => q.errand?.b === h.id && q.errand.k === k)) continue;
      if (need.goods) {
        let g: Good | null = null, q = 0;
        // What the story or a wonder is waiting for is only eaten when there is nothing else.
        for (const c of need.goods) { const have = this.stock(c); if (have < 1) continue; const v = this.wanted(c) ? 0.5 : k === 'essen' && c !== 'brot' ? 10 + have : 5; if (v > q) { q = v; g = c; } }
        if (g && q < 1 && k !== 'essen' && k !== 'tau' && k !== 'waerme') continue;
        if (!g) continue;
        const s = this.storeNear(w); if (!s) return false;
        const m = Math.min(3, Math.floor(this.stock(g)), Math.max(1, Math.ceil((n * 150 - l) / need.worth)));
        this.reserve(w, g, m); w.errand = { b: h.id, k }; w.steps = [this.go(w, s), { o: 'take' }, this.go(w, h), { o: 'home', b: h.id, k, worth: need.worth }];
        return true;
      }
      const at = this.near(w, (q) => q.k === need.at && q.ok && !q.off && (!bau(q.k).uses || (q.in[bau(q.k).uses!] ?? 0) >= 0.2) && this.s.folk.reduce((a, p) => a + (p.steps.some((z) => z.o === 'visit' && z.b === q.id) ? 1 : 0), 0) < bau(q.k).seats!);
      if (!at) continue;
      const a = this.rng.next() * 6.28, b = bau(at.k); let x = at.x + b.w / 2 + Math.cos(a) * 1.5, y = at.y + b.h + 0.35 + this.rng.next() * 0.8;
      if (k === 'bad') { x = at.x + 0.6 + this.rng.next() * 0.8; y = at.y + 1.9; } if (!this.inside(x, y) || !this.cost[this.at(x, y)]) [x, y] = this.door(at);
      w.errand = { b: h.id, k }; w.steps = [{ o: 'go', x, y }, { o: 'visit', b: at.id, k, s: 6 }];
      return true;
    }
    return false;
  }

  /** Goods that are being saved up right now. */
  private wanted(g: Good) { return (!this.s.won && this.chapter.goals.some((q) => q.save === g && this.stock(g) < q.n)) || this.s.houses.some((h) => h.works && bau(h.k).stages && (h.works.got[g] ?? 0) < (h.works.need[g] ?? 0)); }
  private haul(w: Wusel, h: House, least: number): boolean {
    for (const g of keys(h.out)) {
      const n = Math.min(LOAD, h.out[g]!); if (n < least || n <= 0 || this.stock(g) >= this.cap()) continue;
      const s = this.storeNear(w); if (!s) return false;
      h.out[g]! -= n; w.hold = { g, n, paid: true }; w.steps = [this.go(w, h), { o: 'take' }, this.go(w, s), { o: 'store' }];
      return true;
    }
    return false;
  }
  /** Workshops leave a few twigs for ovens and building sites, and whatever the story asks us to save up. */
  private kept(g: Good) { const goal = this.s.won ? undefined : this.chapter.goals.find((q) => q.save === g); return Math.max(goal?.n ?? 0, g === 'zweige' ? (this.winter ? 16 : 6) : 0); }
  private supply(w: Wusel, h: House): boolean {
    const b = bau(h.k), takes: Bundle = b.uses ? { [b.uses]: 1 } : b.takes ?? {}; let g: Good | null = null, low = Infinity;
    for (const q of keys(takes)) { const have = ((h.in[q] ?? 0) + (h.due[q] ?? 0)) / takes[q]!; if (have < (b.uses ? 2 : 3) && this.stock(q) >= 1 + this.kept(q) && have < low) { low = have; g = q; } }
    if (!g) return false;
    const s = this.storeNear(w); if (!s) return false;
    const n = Math.min(LOAD, Math.floor(this.stock(g)), b.uses === 'buecher' ? 1 : LOAD); this.reserve(w, g, n); h.due[g] = (h.due[g] ?? 0) + n; w.due = { b: h.id, g, n };
    w.steps = [this.go(w, s), { o: 'take' }, this.go(w, h), { o: 'feed', b: h.id }];
    return true;
  }

  private work(w: Wusel, h: House): boolean {
    const b = bau(h.k), out = sum(h.out), [dx, dy] = this.door(h);
    if (b.kind === 'feld') {
      if (out > 0 && this.haul(w, h, 1)) return true;
      if (this.winter || out >= OUT_FULL * 2 || (h.sown && h.grow < 1) || this.s.folk.some((q) => q !== w && q.steps.some((z) => z.o === 'field' && z.b === h.id))) return false;
      w.steps = [{ o: 'go', x: h.x + 0.6 + this.rng.next() * 1.8, y: h.y + 0.8 + this.rng.next() * 1.8 }, { o: 'field', b: h.id, s: h.sown ? 5 : 4 }];
      return true;
    }
    if (out >= 4 && this.haul(w, h, 1)) return true;
    if (b.kind === 'gaertner') {
      const cx = h.x + 1, cy = h.y + 1, list = this.nodesNear(h.plant, cx, cy, b.radius!); if (list.length >= 14 || this.winter) return false;
      for (let i = 0; i < 24; i++) {
        const x = Math.floor(cx + this.rng.range(-b.radius!, b.radius!)), y = Math.floor(cy + this.rng.range(-b.radius!, b.radius!)), t = y * this.size + x;
        if (!this.inside(x, y) || Math.hypot(x + 0.5 - cx, y + 0.5 - cy) > b.radius! || this.occ[t] || this.ways[t] || this.nodes.has(t) || this.trail(t) || this.land.ground[t] !== T.Wiese || this.comp[t] !== this.comp[this.at(w.x, w.y)]) continue;
        // Not right in front of a door.
        if (y > 0 && this.occ[t - this.size]) continue;
        w.steps = [{ o: 'go', x: x + 0.5, y: y + 0.7 }, { o: 'plant', b: h.id, tile: t, s: 4 }, this.go(w, h), { o: 'rest', s: 4, how: 'look' }];
        return true;
      }
      return false;
    }
    if (b.kind === 'dienst') return this.supply(w, h);
    if (out >= OUT_FULL) return false;
    if (b.node) {
      if (this.winter && b.node === 'blume') return false;
      let best = -1, d = Infinity;
      for (const t of this.plantsOf(h)) { const q = this.nodes.get(t); if (!q || q.c || (NODES[q.k].n && q.n <= 0) || !this.canStand(t, w)) continue; const e = Math.hypot((t % this.size) + 0.5 - dx, Math.floor(t / this.size) + 0.5 - dy) + ((t * 7 + w.id) % 5) * 0.3; if (e < d) { d = e; best = t; } }
      if (best < 0) return out > 0 && this.haul(w, h, 1);
      this.nodes.get(best)!.c = w.id; w.node = best; const x = (best % this.size) + 0.5, y = Math.floor(best / this.size) + 0.5;
      w.steps = [{ o: 'go', x: x + (x < dx ? 0.42 : -0.42), y: y + 0.3 }, { o: 'pick', b: h.id, tile: best, s: NODES[b.node].work }, { o: 'go', x: dx, y: dy }, { o: 'drop', b: h.id }];
      return true;
    }
    const takes = b.takes ?? {};
    if (keys(takes).every((g) => (h.in[g] ?? 0) >= takes[g]!)) {
      for (const g of keys(takes)) h.in[g]! -= takes[g]!;
      const k = this.season === 'winter' && h.k === 'brunnen' ? 1.6 : this.season === 'winter' && h.k === 'angler' ? 1.35 : this.s.weather === 'regen' && h.k === 'brunnen' ? 0.6 : this.s.weather === 'wind' && h.k === 'muehle' ? 0.55 : 1;
      w.steps = [this.go(w, h), { o: 'make', b: h.id, s: b.time! * k }];
      return true;
    }
    return this.supply(w, h) || (out > 0 && this.haul(w, h, 1));
  }
  private canStand(t: number, w: Wusel) { return this.comp[t] === this.comp[this.at(w.x, w.y)]; }

  private help(w: Wusel): boolean {
    const s = this.s, here = this.comp[this.at(w.x, w.y)];
    for (const h of s.houses) {
      const k = h.works; if (!k || this.comp[h.y * this.size + h.x] !== here) continue;
      for (const g of keys(k.need)) {
        const open = k.need[g]! - (k.got[g] ?? 0) - (h.due[g] ?? 0); if (open <= 0 || this.stock(g) < 1) continue;
        const st = this.storeNear(w); if (!st) return false;
        const n = Math.min(LOAD, open, Math.floor(this.stock(g))); this.reserve(w, g, n); h.due[g] = (h.due[g] ?? 0) + n; w.due = { b: h.id, g, n };
        w.steps = [this.go(w, st), { o: 'take' }, this.go(w, h), { o: 'site', b: h.id }];
        return true;
      }
      if (keys(k.need).every((g) => (k.got[g] ?? 0) >= k.need[g]!)) {
        const n = s.folk.reduce((a, q) => a + (q.steps.some((z) => z.o === 'hammer' && z.b === h.id) ? 1 : 0), 0), b = bau(h.k); if (n >= (b.stages ? 6 : 3)) continue;
        const side = n % 3; let x = side === 0 ? h.x + b.w / 2 : side === 1 ? h.x - 0.2 : h.x + b.w + 0.2, y = side ? h.y + b.h * 0.7 : h.y + b.h + 0.15; if (!this.inside(x, y) || this.comp[this.at(x, y)] !== here) [x, y] = this.door(h);
        w.steps = [{ o: 'go', x, y }, { o: 'hammer', b: h.id, s: k.time }];
        return true;
      }
    }
    let best: House | null = null, much = 2.9;
    for (const h of s.houses) { const o = sum(h.out); if (h.ok && o > much && this.comp[h.y * this.size + h.x] === here && !s.folk.some((q) => q !== w && q.hold?.paid && q.steps.length > 3 && q.job !== h.id && Math.hypot(q.x - h.x, q.y - h.y) < 0)) { much = o; best = h; } }
    if (best && this.haul(w, best, 1)) return true;
    for (const h of s.houses) if (h.ok && !h.off && (bau(h.k).takes || bau(h.k).uses) && this.comp[h.y * this.size + h.x] === here && s.folk.some((q) => q.job === h.id) && this.supply(w, h)) return true;
    // Nobody gets stuck without wood: idle paws gather some.
    if (this.stock('zweige') < 10 && !w.job) {
      const [x, y] = this.door(this.boot); let t = -1, d = 14;
      for (const [i, q] of this.nodes) { if (q.k !== 'busch' || q.c || q.n <= 0 || !this.canStand(i, w)) continue; const e = Math.hypot((i % this.size) - x, Math.floor(i / this.size) - y); if (e < d) { d = e; t = i; } }
      if (t >= 0) { const q = this.nodes.get(t)!; q.c = w.id; w.node = t; w.steps = [{ o: 'go', x: (t % this.size) + 0.9, y: Math.floor(t / this.size) + 0.8 }, { o: 'pick', b: this.boot.id, tile: t, s: 5 }]; return true; }
    }
    return false;
  }

  /** Everybody finds a place around the fire and dances. */
  private party(w: Wusel): boolean {
    const f = this.s.fest!, h = this.house(f.b); if (!h || f.t < 4) return false; const here = this.comp[this.at(w.x, w.y)];
    for (let i = 0; i < 5; i++) { const a = w.id * 2.4 + i * 1.3, d = 1.7 + ((w.id * 7 + i * 3) % 10) * (0.12 + this.pop * 0.0022), x = h.x + 1 + Math.cos(a) * d * 1.15, y = h.y + 1.2 + Math.sin(a) * d; if (!this.inside(x, y) || this.occ[this.at(x, y)] || this.comp[this.at(x, y)] !== here) continue; w.steps = [{ o: 'go', x, y }, { o: 'rest', s: 5 + (w.id % 3), how: 'dance' }]; return true; }
    return false;
  }
  /** Strolling, sitting on dominoes, looking at things. */
  private idle(w: Wusel) {
    const big = this.s.guest; if (big?.k === 'kater' && big.phase === 'da' && Math.hypot(big.x - w.x, big.y - w.y) < 22 && this.rng.chance(0.75)) {
      const x = big.x + this.rng.range(-3.2, 3), y = big.y + this.rng.range(0.15, 0.75); if (this.inside(x, y) && this.cost[this.at(x, y)] && !this.occ[this.at(x, y)] && this.comp[this.at(x, y)] === this.comp[this.at(w.x, w.y)]) { w.steps = [{ o: 'go', x, y }, { o: 'rest', s: this.rng.range(6, 12), how: 'sit' }]; return; }
    }
    const r = this.rng, nice = this.s.houses.filter((h) => h.ok && (bau(h.k).kind === 'schmuck' || h.k === 'spieluhr') && Math.hypot(h.x - w.x, h.y - w.y) < 12), spot = nice.length && r.chance(0.55) ? r.pick(nice) : null;
    if (spot) { const b = bau(spot.k), x = spot.x + b.w / 2 + r.range(-0.9, 0.9), y = spot.y + b.h + r.range(0.1, 0.5); if (this.inside(x, y) && this.comp[this.at(x, y)] === this.comp[this.at(w.x, w.y)]) { w.steps = [{ o: 'go', x, y }, { o: 'rest', s: r.range(3, 6), how: spot.k === 'spieluhr' ? 'dance' : spot.k === 'domino' ? 'sit' : 'look' }]; return; } }
    const home = this.house(w.home) ?? this.boot, [hx, hy] = this.door(home), a = r.next() * 6.28, d = 1 + r.next() * 3.5, x = hx + Math.cos(a) * d, y = hy + Math.sin(a) * d;
    if (this.inside(x, y) && this.cost[this.at(x, y)] && !this.occ[this.at(x, y)] && this.comp[this.at(x, y)] === this.comp[this.at(w.x, w.y)]) w.steps = [{ o: 'go', x, y }, { o: 'rest', s: r.range(2, 5), how: r.chance(0.3) ? 'sit' : 'look' }];
    else w.t = 1;
  }
}
