import { Rng } from '@kit/math';
import { Board, inside, key, mid, type Way } from './board';
import {
  COLS, COMBO, GUESTS, HATES, LIKES, PUDDINGS, ROWS, SELL, SLICES, SPELLS, SPELL_ORDER, TILE, TOWERS, TOWER_ORDER, TWISTS, modsOf, starsFor,
  type Aim, type BookId, type GuestDef, type GuestId, type Level, type Mods, type Recipes, type SpellId, type Taste, type TowerId, type TwistId,
} from './data';
import { COOKS, COOK_GROW, COOK_XP, NAP, RUSH, SCARE, type Cook, type CookId } from './koch';
import { ELITE_ORDER, PERKS, PERK_EVERY, PERK_ORDER, type EliteId, type PerkId } from './zutaten';
import { LETTERS, mapById, type MapDef } from './maps';
import type { FindId } from './funde';
import type { Feast } from './tour';

export type Mode = 'normal' | 'hart' | 'endlos' | 'tag' | 'tour';
export interface Setup { map: string; mode: Mode; recipes: Recipes; /** Kitchen things the player has. */ kitchen: TowerId[]; seed?: number; /** House rules of the dish of the day. */ twists?: TwistId[]; day?: string; cook?: CookId; /** One stop of a cake tour. */ tour?: Feast }

export interface Tower {
  id: number; kind: TowerId; c: number; r: number; x: number; y: number;
  /** 1 to 3, then 4 and 5 on one of the two master paths. */
  level: number; path: 0 | 1 | null;
  aim: Aim; spent: number;
  cool: number; served: number;
  /** Stream: who it is on and how hot it runs, 0..1. */
  target: number; heat: number;
  /** Seconds without power, thanks to a raccoon. */
  off: number;
  /** Seconds since the last serving, for the picture. */
  since: number;
  face: number;
  /** Pudding: bites left. Zero means it is setting again and `cool` counts down. */
  bites?: number;
  /** Guests it made full, and when it was put up. */
  sated?: number; built?: number;
  /** Seconds of an express order. */
  quick?: number;
}
export interface Guest {
  id: number; kind: GuestId; route: number; d: number; dir: 1 | -1; side: number;
  x: number; y: number; px: number; py: number; heading: number; z: number;
  hunger: number; max: number; shell: number;
  slow: number; sticky: boolean;
  chill: number; chillFor: number; cold: number; frozen: number; held: number;
  burn: number; burnFor: number; cream: number; creamFor: number;
  carry: number; hurt: number; age: number;
  /** What the special trick is up to. */
  timer: number; mode: number; pace: number;
  hidden: boolean; out: boolean; coins: number;
  /** Seconds popcorn caramel still sticks, seconds of running, and the pudding it is eating. */
  glue?: number; rush?: number; eats?: number; ghost?: boolean;
  /** Seconds it runs the other way, and what makes it a gourmet. */
  scare?: number; elite?: EliteId;
  /** How often it was pushed back already. Nobody falls for it forever. */
  shoved?: number;
  /** Seconds it was frozen or held so far. The longer, the sooner it wriggles free. */
  numb?: number;
}
export interface Shot {
  id: number; kind: 'toast' | 'waffel' | 'muffin' | 'kirsche' | 'eis' | 'zapfen' | 'nuss' | 'watte' | 'popcorn' | 'radieschen';
  /** Place on the ground, and how high above it. */
  x: number; y: number; px: number; py: number; z: number; pz: number;
  target: number; tx: number; ty: number; tz: number; sx: number; sy: number; sz: number; t: number; time: number;
  dmg: number; level: Level; path: 0 | 1 | null; from: number; crit: boolean; hit: number[];
}
interface Task { kind: GuestId; route: number; in: number; elite?: EliteId }
interface Slice { x: number; y: number; t: number }

export type SimEvent =
  | { t: 'serve'; tower: Tower; x: number; y: number }
  | { t: 'hit'; x: number; y: number; up: number; dmg: number; loved: boolean; crit: boolean; taste: Taste; combo: boolean }
  | { t: 'blocked'; x: number; y: number; up: number }
  | { t: 'splash'; kind: 'muffin' | 'kirsche' | 'sahne' | 'pfannkuchen'; x: number; y: number; r: number; /** Guests a pancake landed on. */ n?: number }
  | { t: 'puff'; tower: Tower; r: number; sneeze: boolean } | { t: 'storm'; tower: Tower; r: number }
  | { t: 'full'; guest: Guest; x: number; y: number; coins: number }
  | { t: 'freeze'; x: number; y: number } | { t: 'wrap'; x: number; y: number }
  | { t: 'steal'; x: number; y: number; n: number } | { t: 'lost'; x: number; y: number; n: number } | { t: 'back'; n: number }
  | { t: 'built'; tower: Tower } | { t: 'upgraded'; tower: Tower } | { t: 'sold'; x: number; y: number; coins: number } | { t: 'cleared'; x: number; y: number; coins: number }
  | { t: 'wave'; n: number; boss: GuestId | null; early: number } | { t: 'income'; x: number; y: number; coins: number } | { t: 'waveDone'; n: number }
  | { t: 'spell'; id: SpellId; x: number; y: number } | { t: 'unplug'; tower: Tower } | { t: 'dig'; x: number; y: number; up: boolean } | { t: 'roar'; x: number; y: number } | { t: 'smoke'; x: number; y: number; r: number } | { t: 'curl'; x: number; y: number } | { t: 'guard'; x: number; y: number }
  | { t: 'boing'; tower: Tower } | { t: 'gone'; tower: Tower } | { t: 'set'; tower: Tower } | { t: 'show'; tower: Tower; r: number } | { t: 'lever' } | { t: 'rally'; x: number; y: number; r: number } | { t: 'fade'; x: number; y: number }
  | { t: 'cookHit'; cook: Cook; x: number; y: number } | { t: 'cookSkill'; cook: Cook; r: number } | { t: 'cookNap'; cook: Cook } | { t: 'cookBack'; cook: Cook } | { t: 'cookUp'; cook: Cook } | { t: 'cookFed'; cook: Cook }
  | { t: 'offer' } | { t: 'perk'; id: PerkId } | { t: 'bang'; x: number; y: number; r: number } | { t: 'caught'; x: number; y: number } | { t: 'lucky'; x: number; y: number; coins: number } | { t: 'interest'; coins: number } | { t: 'elite'; id: EliteId; kind: GuestId }
  | { t: 'won' } | { t: 'over' };

export const FIRST_WAIT = -1, BREAK = 16, ROCK_COINS = 25, LEVER = { time: 5, wait: 24 }, BELT = 15, REVERSE = 44, DUCKS = 46;
/** Seconds after building in which a thing can be handed back for the full price. */
const REGRET = 6;
const STATE = ['seed', 'coins', 'slices', 'cakeSize', 'wave', 'countdown', 'time', 'towers', 'guests', 'tasks', 'flying', 'cleared', 'spells', 'coffee', 'dome', 'phase', 'nextId', 'served', 'thieves', 'pays', 'lever', 'backwards', 'cook', 'perks', 'offer', 'owed', 'dealt', 'watched', 'again', 'spots'] as const;
export interface Snapshot { setup: Setup; state: Record<string, unknown> }

export class World {
  readonly map: MapDef; readonly board: Board;
  seed: number; coins: number; slices: number; cakeSize: number;
  /** Waves that have started. */
  wave = 0;
  /** Seconds to the next one; below zero it waits for the player. */
  countdown = FIRST_WAIT;
  time = 0;
  phase: 'play' | 'won' | 'over' = 'play';
  towers: Tower[] = []; guests: Guest[] = []; shots: Shot[] = []; tasks: Task[] = [];
  /** Slices on their way back to the plate. */
  flying: Slice[] = [];
  cleared: number[] = [];
  spells: Record<SpellId, number> = { pfannkuchen: 0, kaffee: 0, glocke: 0 };
  coffee = 0; dome = 0;
  pancake: { x: number; y: number; t: number } | null = null;
  served = 0; thieves = 0;
  /** Seconds until the lever can be pulled, and seconds the belts still run backwards. */
  lever = 0; backwards = 0;
  cook: Cook | null = null;
  /** Secret ingredients in the pot, the three on offer, how many choices are still to come and were dealt. */
  perks: Partial<Record<PerkId, number>> = {}; offer: PerkId[] | null = null; owed = 0; dealt = 0;
  /** Wave in which grandma has already stared somebody down. */
  watched = 0;
  /** Seconds until the second pancake follows, and doilies that were laid out for this feast. */
  again: { x: number; y: number; in: number } | null = null; spots: number[] = [];
  /** Guests the cook holds up right now. */
  private queue = new Set<number>(); private bangs: { x: number; y: number; dmg: number }[] = []; private byCook = false; private banging = false;
  /** Waves that still have to pay their jam jars. */
  pays: number[] = [];
  nextId = 1;
  events: SimEvent[] = [];
  readonly mods: Record<BookId, Required<Mods>>;
  private levels = new Map<number, Level>();
  /** Puddings on each road: how far along they stand. */
  private walls: { t: Tower; d: number }[][] = [];
  private source: Tower | null = null;
  private rng: Rng;

  constructor(readonly setup: Setup, from?: Snapshot) {
    const { tour } = setup;
    this.map = tour ? { ...mapById(setup.map), waves: tour.waves, hunger: tour.hunger, coins: tour.coins } : mapById(setup.map);
    this.board = new Board(this.map);
    this.mods = Object.fromEntries((['kueche', 'koch', ...TOWER_ORDER] as BookId[]).map((id) => [id, modsOf(id, setup.recipes)])) as World['mods'];
    this.seed = setup.seed ?? (Math.random() * 2 ** 31) | 0;
    const house = this.twist;
    this.coins = Math.round((this.map.coins + this.mods.kueche.start) * house.start); this.cakeSize = this.slices = house.cake || SLICES + this.mods.kueche.cake;
    if (tour && !from) { this.cakeSize = tour.size; this.slices = tour.slices; this.perks = { ...tour.perks }; if (this.has('sparstrumpf')) this.coins += 80; }
    if (setup.cook && !from) { const w = this.board.ways[0], d = w.length - 62; this.cook = { kind: setup.cook, x: w.px(d), y: w.py(d), px: w.px(d), py: w.py(d), heading: Math.PI / 2, path: [], stamina: 1, nap: 0, cool: 0, skill: 0, level: 1, xp: 0, sated: 0, since: 9 }; if (this.has('kissen')) { this.cook.level = 3; this.cook.xp = COOK_XP[2]; } }
    if (setup.mode === 'endlos' && !from) this.owed = 1;
    if (from) {
      const s = structuredClone(from.state);
      for (const k of STATE) if (s[k] !== undefined) (this as any)[k] = s[k];
      // Slices that were in the air land right away.
      this.slices += this.flying.length; this.flying = [];
    }
    this.rng = new Rng(this.seed + this.wave * 7919);
    if (this.has('decken') && !from) { const near = this.board.spots.flatMap((s, i) => (s === 'frei' && this.board.ways.some((w) => w.x.some((x, j) => (x - mid(i % COLS)) ** 2 + (w.y[j] - mid(Math.floor(i / COLS))) ** 2 < 28 ** 2)) ? [i] : [])); this.spots = new Rng(this.seed + 11).shuffle(near).slice(0, 4); }
    for (const k of this.cleared) this.board.spots[k] = 'frei';
    for (const k of this.spots) this.board.spots[k] = 'deckchen';
    this.refresh();
    if (this.owed && !this.offer) this.deal();
  }
  snapshot(): Snapshot { return structuredClone({ setup: { ...this.setup, seed: this.seed }, state: Object.fromEntries(STATE.map((k) => [k, this[k]])) }); }

  /* ------------------------------------------------ waves */
  /** All house rules rolled into one. */
  get twist() {
    const t = { hunger: 1, speed: 1, many: 1, coins: 1, start: 1, cake: 0, spells: 1, taste: { suess: 1, salzig: 1, scharf: 1 } as Record<Taste, number>, swap: {} as Partial<Record<GuestId, GuestId>> };
    for (const id of this.setup.twists ?? []) { const w = TWISTS[id]; for (const k of ['hunger', 'speed', 'many', 'coins', 'start', 'spells'] as const) t[k] *= w[k] ?? 1; t.cake = w.cake ?? t.cake; Object.assign(t.swap, w.swap); for (const [k, v] of Object.entries(w.taste ?? {})) t.taste[k as Taste] *= v; }
    Object.defineProperty(this, 'twist', { value: t });
    return t;
  }
  get endless() { return this.setup.mode === 'endlos'; }
  get waves() { return this.endless ? Infinity : this.map.waves.length; }
  /** Endless orders get steeper and steeper. */
  get late() { return this.endless ? 1.115 ** Math.max(0, this.wave - 7) * 1.12 ** Math.max(0, this.wave - 18) : 1; }
  get factor() {
    const { mode } = this.setup;
    return (1 + 0.12 * this.perk('risiko')) * this.twist.hunger * this.map.hunger * (1 + this.wave * 0.035) * (mode === 'hart' ? 1.28 : mode === 'tag' ? 1.15 : 1) * this.late;
  }
  /** Groups of a wave, 0 is the first. */
  plan(n: number): { kind: GuestId; n: number; route: number | null; join: boolean }[] {
    const text = this.endless ? endlessWave(this.map, this.seed, n) : this.map.waves[n];
    return (text ?? '').split(' ').filter(Boolean).map((g) => {
      const m = /^(\+?)([a-zA-Z])(\d+)(?:@(\d))?$/.exec(g);
      if (!m) throw new Error(`Bad group "${g}" in ${this.map.id}`);
      const kind = LETTERS[m[2]], boss = GUESTS[kind].boss;
      return { kind: this.twist.swap[kind] ?? kind, n: boss ? Number(m[3]) : Math.max(1, Math.round(Number(m[3]) * this.twist.many)), route: m[4] === undefined ? null : Number(m[4]), join: !!m[1] };
    });
  }
  get canCall() { return this.phase === 'play' && this.wave < this.waves && this.tasks.length === 0; }
  /** Coins for not waiting any longer. */
  get earlyPay() { return Math.ceil(Math.max(0, this.countdown) * (1 + this.wave * 0.06)) * (this.has('megafon') ? 3 : 1); }
  callWave() {
    if (!this.canCall) return false;
    const early = this.countdown > 0 && this.wave > 0 ? this.earlyPay : 0;
    this.coins += early;
    let start = 0.2, before = 0, boss: GuestId | null = null;
    for (const g of this.plan(this.wave)) {
      const def = GUESTS[g.kind], length = (g.n * def.gap) / Math.max(1, this.twist.many);
      if (def.boss) boss = g.kind;
      if (!g.join) start += before;
      for (let i = 0; i < g.n; i++) this.tasks.push({ kind: g.kind, route: g.route ?? i % this.map.routes.length, in: start + (i * def.gap / Math.max(1, this.twist.many)) * (g.route === null && this.map.routes.length > 1 ? 0.75 : 1) });
      before = g.join ? Math.max(before, length * 0.7 + 1) : length * 0.7 + 1;
    }
    this.tasks.sort((a, b) => a.in - b.in);
    if (this.endless || this.setup.tour?.gourmets) this.spice();
    if (this.has('thermoskanne') && this.wave % 2) { this.coffee = SPELLS.kaffee.time; this.events.push({ t: 'spell', id: 'kaffee', x: 0, y: 0 }); }
    this.wave++; this.pays.push(this.wave);
    this.countdown = this.wave < this.waves ? BREAK : FIRST_WAIT;
    this.events.push({ t: 'wave', n: this.wave, boss, early });
    const interest = this.wave > 1 ? Math.min(60, Math.floor(this.coins * 0.08)) * this.perk('zinsen') : 0;
    if (interest) { this.coins += interest; this.events.push({ t: 'interest', coins: interest }); }
    if (this.endless && this.wave > 1 && this.wave % PERK_EVERY === 1) { this.owed++; if (!this.offer) this.deal(); }
    return true;
  }
  /** From the fourth wave on some guests turn up as gourmets. */
  private spice() {
    const rng = new Rng(this.seed * 17 + this.wave * 331), plain = this.tasks.filter((t) => !GUESTS[t.kind].boss && t.kind !== 'ente');
    const n = this.setup.tour ? this.setup.tour.gourmets : this.wave >= 3 ? 1 + Math.floor(this.wave / 7) : 0;
    for (let i = 0; i < n && plain.length; i++) rng.pick(plain).elite = rng.pick(ELITE_ORDER);
  }
  /** Whether this souvenir is in the van. */
  has(id: FindId) { return !!this.setup.tour?.finds.includes(id); }
  perk(id: PerkId) { return this.perks[id] ?? 0; }
  /** Three different ingredients that still do something here. */
  private deal() {
    const rng = new Rng(this.seed * 13 + this.dealt++ * 977), can = PERK_ORDER.filter((id) => this.perk(id) < PERKS[id].max && (PERKS[id].needs !== 'koch' || this.cook) && (PERKS[id].needs !== 'pudding' || this.allowed('pudding')));
    this.offer = rng.shuffle([...can]).slice(0, 3); this.events.push({ t: 'offer' });
  }
  take(id: PerkId) {
    if (!this.offer?.includes(id)) return false;
    this.perks[id] = this.perk(id) + 1; this.offer = null; this.owed--;
    if (id === 'nachbacken') { this.cakeSize++; this.slices = Math.min(this.cakeSize, this.slices + 3); }
    this.refresh(); this.events.push({ t: 'perk', id });
    if (this.owed > 0) this.deal();
    return true;
  }
  spawn(kind: GuestId, route: number, d = 0, elite?: EliteId): Guest {
    const def = GUESTS[kind], way = (def.air ? this.board.air : this.board.ways)[route], max = Math.round(def.hunger * this.factor * (elite ? 2.4 : 1) * (def.boss ? this.setup.tour?.boss ?? 1 : 1)), pay = this.twist.coins * (1 + 0.25 * this.perk('trinkgeld')) * (1 + 0.6 * this.perk('risiko')) * (elite ? 4 : 1);
    const g: Guest = {
      id: this.nextId++, kind, route, d, dir: 1, side: def.boss || kind === 'elch' ? 0 : this.rng.range(-5, 5), x: way.px(d), y: way.py(d), px: way.px(d), py: way.py(d), heading: way.heading(d), z: 0,
      hunger: max, max, shell: def.shell ?? 0, slow: 0, sticky: false, chill: 0, chillFor: 0, cold: 0, frozen: 0, held: 0, burn: 0, burnFor: 0, cream: 0, creamFor: 0,
      carry: 0, hurt: 0, age: this.rng.next() * 3, timer: def.boss ? 7 : this.rng.range(0.2, 1), mode: 0, pace: 1, hidden: false, out: false, coins: Math.round(def.coins * pay),
    };
    if (def.boss) g.coins = def.coins; else if (this.has('handschuh')) g.coins += 2;
    if (this.has('kaugummi') && !def.boss && g.id % 4 === 0) g.hunger = max / 2;
    if (elite) { g.elite = elite; if (elite === 'panzer') g.shell += 6 + this.wave * 0.8; this.events.push({ t: 'elite', id: elite, kind }); }
    this.guests.push(g);
    if (kind === 'ente') for (let i = 0; i < 4; i++) { const c = this.spawn('kueken', route, d); c.d -= 13 + i * 9; c.side = i % 2 ? 2 : -2; }
    return g;
  }
  wayOf(g: Guest): Way { return (GUESTS[g.kind].air ? this.board.air : this.board.ways)[g.route]; }

  /* ------------------------------------------------ building */
  towerAt(c: number, r: number) { return this.towers.find((t) => t.c === c && t.r === r) ?? null; }
  /** Whether something of this kind can go there; without a kind, anything from beside the road. */
  canStand(c: number, r: number, kind?: TowerId) { return inside(c, r) && !this.towerAt(c, r) && (kind && TOWERS[kind].road ? this.roadSpot(c, r) : this.board.free(c, r)); }
  /** Road tiles a pudding can stand on: above ground, and not right in front of the gate or the cake. */
  roadSpot(c: number, r: number) {
    if (this.board.at(c, r) !== 'weg') return false;
    const x = mid(c), y = mid(r);
    return this.board.ways.every((w) => { const d = this.along(w, x, y); return d === null || (d > 30 && d < w.length - 34 && !w.hidden(d) && !w.rolling(d)); });
  }
  private along(w: Way, x: number, y: number) { let best = 81, d: number | null = null; for (let i = 0; i < w.x.length; i++) { const q = (w.x[i] - x) ** 2 + (w.y[i] - y) ** 2; if (q < best) { best = q; d = i * 3; } } return d; }
  get puddings() { return this.towers.filter((t) => t.kind === 'pudding').length; }
  get mostPuddings() { return PUDDINGS + this.perk('vorrat'); }
  price(kind: TowerId, base: number) { return Math.round((base * (1 + this.mods[kind].cost) * (1 - 0.1 * this.perk('rabatt'))) / 5) * 5; }
  buildPrice(kind: TowerId) { return this.price(kind, TOWERS[kind].levels[0].cost); }
  allowed(kind: TowerId) { return this.setup.kitchen.includes(kind) && !(this.setup.mode === 'hart' && this.map.without.includes(kind)); }
  build(kind: TowerId, c: number, r: number): Tower | null {
    const cost = this.buildPrice(kind);
    if (this.phase !== 'play' || !this.allowed(kind) || !this.canStand(c, r, kind) || cost > this.coins || (kind === 'pudding' && this.puddings >= this.mostPuddings)) return null;
    this.coins -= cost;
    const t: Tower = { id: this.nextId++, kind, c, r, x: mid(c), y: mid(r), level: 1, path: null, aim: kind === 'nuss' ? 'stark' : 'vorn', spent: cost, cool: 0.3, served: 0, target: 0, heat: 0, off: 0, since: 9, face: 1, sated: 0, built: this.time };
    if (this.has('klappstuhl') && !this.towers.length) t.level = 3;
    this.towers.push(t); this.refresh();
    if (kind === 'pudding') t.bites = this.level(t).bites;
    this.events.push({ t: 'built', tower: t });
    return t;
  }
  /** What the next step offers: one level, two master paths, or nothing. */
  upgrades(t: Tower): { path: 0 | 1 | null; level: Level; cost: number }[] {
    const def = TOWERS[t.kind], step = (path: 0 | 1 | null, level: Level) => ({ path, level, cost: this.price(t.kind, level.cost * (t.level < 3 && this.has('gewuerze') ? 0.5 : 1)) });
    if (t.level < 3) return [step(null, def.levels[t.level])];
    if (t.level === 3) return [step(0, def.paths[0].levels[0]), step(1, def.paths[1].levels[0])];
    if (t.level === 4) return [step(t.path, def.paths[t.path!].levels[1])];
    return [];
  }
  upgrade(t: Tower, path: 0 | 1 | null = null) {
    const u = this.upgrades(t).find((x) => t.level !== 3 || x.path === path);
    if (!u || u.cost > this.coins || this.phase !== 'play') return false;
    this.coins -= u.cost; t.spent += u.cost; t.level++;
    if (t.level === 4) t.path = path;
    t.cool = Math.min(t.cool, 0.4); this.refresh();
    if (t.kind === 'pudding') t.bites = this.level(t).bites;
    this.events.push({ t: 'upgraded', tower: t });
    return true;
  }
  /** Before the first wave, or right after building, everything goes back for the full price. */
  fresh(t: Tower) { return this.wave === 0 || this.has('koffer') || (t.level === 1 && this.time - (t.built ?? -99) < REGRET); }
  sellPrice(t: Tower) { return this.fresh(t) ? t.spent : Math.floor(t.spent * SELL); }
  sell(t: Tower) {
    const coins = this.sellPrice(t);
    this.coins += coins; this.towers = this.towers.filter((x) => x !== t); this.refresh();
    this.events.push({ t: 'sold', x: t.x, y: t.y, coins });
  }
  clearRock(c: number, r: number) {
    if (this.board.at(c, r) !== 'stein') return false;
    this.board.spots[key(c, r)] = 'frei'; this.cleared.push(key(c, r)); const coins = this.has('schaufel') ? 120 : ROCK_COINS; this.coins += coins;
    this.events.push({ t: 'cleared', x: mid(c), y: mid(r), coins });
    return true;
  }

  static raw(kind: TowerId, level: number, path: 0 | 1 | null): Level { const d = TOWERS[kind]; return level <= 3 ? d.levels[level - 1] : d.paths[path!].levels[level - 4]; }
  /** Level numbers with recipes, doilies and neighbours worked in. */
  level(t: Tower) { return this.levels.get(t.id)!; }
  figures(kind: TowerId, level: number, path: 0 | 1 | null, c: number, r: number): Level {
    const m = this.mods[kind], l = { ...World.raw(kind, level, path) };
    let boost = 0, haste = 0;
    if (kind !== 'dose') for (const o of this.towers) if (o.kind === 'dose' && !(o.c === c && o.r === r)) {
      const n = World.raw('dose', o.level, o.path);
      if (Math.max(Math.abs(o.c - c), Math.abs(o.r - r)) * TILE <= n.range) { boost = Math.max(boost, n.boost! + this.mods.dose.boost); haste = Math.max(haste, n.haste ?? 0); }
    }
    const more = (this.has('krone') ? 1.25 : 1) * (1 + 0.12 * this.perk('butter')) * (level > 4 ? 1 + 0.3 * this.perk('meister') : 1), yeast = 1 + 0.1 * this.perk('hefe');
    l.dmg *= (1 + m.dmg) * (1 + boost) * more; l.range *= (1 + m.range) * (this.board.at(c, r) === 'deckchen' ? 1.2 : 1) * (kind === 'dose' || kind === 'pudding' ? 1 : (1 + 0.08 * this.perk('loeffel')) * (this.has('fernrohr') ? 1.15 : 1)); l.cd /= (1 + m.speed) * (1 + haste) * yeast;
    if (l.burn) l.burn *= (1 + m.dmg) * (1 + boost) * more;
    if (!l.cd) l.dmg *= (1 + haste) * yeast;
    if (l.splash) l.splash *= 1 + m.splash;
    if (l.slow) l.slow += m.slow;
    if (l.bites) l.bites = Math.round(l.bites * (1 + m.bites));
    if (l.again) l.again /= 1 + m.again;
    if (l.coins) l.coins = Math.round(l.coins * (1 + m.coins));
    return l;
  }
  pullLever() {
    if (!this.map.lever || this.lever > 0 || this.phase !== 'play') return false;
    this.lever = LEVER.wait; this.backwards = LEVER.time; this.events.push({ t: 'lever' });
    return true;
  }
  private refresh() {
    const soft = this.towers.filter((t) => t.kind === 'pudding');
    this.walls = this.board.ways.map((w) => soft.flatMap((t) => { const d = this.along(w, t.x, t.y); return d === null ? [] : [{ t, d }]; }));
    this.levels.clear(); for (const t of this.towers) this.levels.set(t.id, this.figures(t.kind, t.level, t.path, t.c, t.r));
  }

  /* ------------------------------------------------ helpers */
  spellTime(id: SpellId) { return this.twist.spells * SPELLS[id].cd * (1 - this.mods.kueche.spells) * 0.8 ** this.perk('puste'); }
  cast(id: SpellId, x = 0, y = 0) {
    if (this.phase !== 'play' || this.spells[id] > 0) return false;
    this.spells[id] = this.spellTime(id);
    if (id === 'pfannkuchen') this.pancake = { x, y, t: 0 };
    if (id === 'kaffee') this.coffee = SPELLS.kaffee.time;
    if (id === 'glocke') this.dome = SPELLS.glocke.time * (this.has('kuckuck') ? 2 : 1);
    this.events.push({ t: 'spell', id, x, y });
    return true;
  }

  /* ------------------------------------------------ the cook */
  get cookPower() { const c = this.cook!; return (1 + COOK_GROW * (c.level - 1)) * (1 + 0.5 * this.perk('muetze')); }
  get cookStamina() { return COOKS[this.cook!.kind].stamina * this.cookPower * (1 + this.mods.koch.bites); }
  skillTime(id: CookId) { return COOKS[id].skill.cd * (1 - this.mods.koch.spells) * 0.8 ** this.perk('puste'); }
  /** Sends the cook somewhere. Close to a road that means onto it. */
  send(x: number, y: number) {
    const c = this.cook; if (!c || c.nap > 0 || this.phase !== 'play') return false;
    let best = 15 ** 2, to: [number, number] = [x, y];
    for (const w of this.board.ways) for (let i = 0; i < w.x.length; i++) { const q = (w.x[i] - x) ** 2 + (w.y[i] - y) ** 2; if (q < best && !w.hidden(i * 3)) { best = q; to = [w.x[i], w.y[i]]; } }
    to = [Math.max(8, Math.min(COLS * TILE - 8, to[0])), Math.max(10, Math.min(ROWS * TILE - 6, to[1]))];
    c.path = this.trail(c.x, c.y, ...to);
    return true;
  }
  /** Cheapest way over the tiles: roads first, around ponds and trees where possible. */
  private trail(x: number, y: number, tx: number, ty: number): [number, number][] {
    const tile = (v: number, n: number) => Math.max(0, Math.min(n - 1, Math.floor(v / TILE))), from = key(tile(x, COLS), tile(y, ROWS)), goal = key(tile(tx, COLS), tile(ty, ROWS));
    const cost = this.board.spots.map((s, i) => (s === 'weg' ? 1 : s === 'frei' || s === 'deckchen' ? (this.towerAt(i % COLS, Math.floor(i / COLS)) ? 5 : 1.25) : s === 'wasser' ? 14 : 6)), far = cost.map(() => Infinity), back = cost.map(() => -1), open = new Set([from]);
    far[from] = 0;
    while (open.size) {
      let at = -1; for (const i of open) if (at < 0 || far[i] < far[at]) at = i;
      if (at === goal) break; open.delete(at);
      const c = at % COLS, r = Math.floor(at / COLS);
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (inside(c + dc, r + dr)) { const n = key(c + dc, r + dr), d = far[at] + cost[n]; if (d < far[n]) { far[n] = d; back[n] = at; open.add(n); } }
    }
    const out: [number, number][] = [[tx, ty]];
    for (let i = back[goal]; i >= 0 && i !== from; i = back[i]) out.unshift([mid(i % COLS), mid(Math.floor(i / COLS))]);
    return out;
  }
  cookSkill() {
    const c = this.cook; if (!c || c.nap > 0 || c.skill > 0 || this.phase !== 'play') return false;
    const { skill, taste } = COOKS[c.kind], near = this.reach(c, skill.r, true, true, 0, true);
    c.skill = this.skillTime(c.kind); c.since = 0; this.byCook = true;
    this.events.push({ t: 'cookSkill', cook: c, r: skill.r });
    if (c.kind === 'flora') { for (const t of this.towers) if ((t.x - c.x) ** 2 + (t.y - c.y) ** 2 < (skill.r + 8) ** 2) t.quick = RUSH; }
    else for (const g of near) {
      const heavy = GUESTS[g.kind].boss ? 0.25 : g.kind === 'elch' ? 0.5 : 1;
      if (c.kind === 'bruno') { g.scare = SCARE * heavy; g.held = 0; }
      else this.shove(g, 34);
      this.feed(g, this.cookDmg() * (c.kind === 'bruno' ? 1.5 : 5), taste, { pure: true });
    }
    this.byCook = false;
    return true;
  }
  private cookDmg() { return COOKS[this.cook!.kind].dmg * this.cookPower * this.factor / Math.sqrt(this.late) * (1 + this.mods.koch.dmg); }
  private cooking(dt: number) {
    const c = this.cook; this.queue.clear(); if (!c) return;
    const def = COOKS[c.kind], quick = 1 + this.mods.koch.speed;
    c.px = c.x; c.py = c.y; c.since += dt; c.skill = Math.max(0, c.skill - dt);
    if (c.nap > 0) { if ((c.nap -= dt) <= 0) { c.nap = 0; c.stamina = 1; this.events.push({ t: 'cookBack', cook: c }); } return; }
    let step = def.speed * quick * dt;
    while (c.path.length && step > 0) {
      const [x, y] = c.path[0], d = Math.hypot(x - c.x, y - c.y);
      if (d > 0.5) c.heading = Math.atan2(y - c.y, x - c.x);
      if (d <= step) { c.x = x; c.y = y; c.path.shift(); step -= d; } else { c.x += ((x - c.x) / d) * step; c.y += ((y - c.y) / d) * step; step = 0; }
    }
    const list = this.reach(c, def.range, !!def.air, true);
    let room = c.path.length ? 0 : def.block, load = 0;
    if (def.block) for (const g of this.guests) {
      if (GUESTS[g.kind].air || g.out || g.hidden || g.z > 2 || (g.scare ?? 0) > 0 || (g.x - c.x) ** 2 + (g.y - c.y) ** 2 > 15 ** 2) continue;
      if (GUESTS[g.kind].boss) { if (room > 0) { this.queue.add(g.id); load += 26; } continue; }
      const size = g.kind === 'elch' ? 2 : 1; if (room < size) continue;
      room -= size; load += (g.elite ? 12 : 6) * size; this.queue.add(g.id);
    }
    c.stamina = Math.min(1, c.stamina + (load ? -load : def.stamina * 0.07) * dt / this.cookStamina);
    if (c.stamina <= 0) { c.stamina = 0; c.nap = NAP * (1 - this.mods.koch.again) * (this.has('kissen') ? 0.5 : 1); c.path = []; this.queue.clear(); this.events.push({ t: 'cookNap', cook: c }); return; }
    c.cool -= dt * quick; if (c.cool > 0 || !list.length) { c.cool = Math.max(c.cool, 0); return; }
    const first = (g: Guest) => (this.queue.has(g.id) ? 10 : 0) + this.urgency(g), g = list.reduce((a, b) => (first(b) > first(a) ? b : a));
    c.cool = def.cd; c.since = 0; if (!c.path.length) c.heading = Math.atan2(g.y - c.y, g.x - c.x);
    this.events.push({ t: 'cookHit', cook: c, x: g.x, y: g.y });
    if (def.air) this.shots.push({ id: this.nextId++, kind: 'radieschen', x: c.x, y: c.y, px: c.x, py: c.y, z: 12, pz: 12, target: g.id, tx: g.x, ty: g.y, tz: 0, sx: c.x, sy: c.y, sz: 12, t: 0, time: 0.2, dmg: this.cookDmg(), level: { cost: 0, range: 0, dmg: 0, cd: 0 }, path: null, from: -1, crit: false, hit: [] });
    else { this.byCook = true; for (const o of def.all ? list : [g]) this.feed(o, this.cookDmg(), def.taste); this.byCook = false; }
  }
  private learn(n: number, done: boolean) {
    const c = this.cook!; c.xp += n / this.factor; if (done) { c.sated++; this.events.push({ t: 'cookFed', cook: c }); }
    if (c.level < COOK_XP.length && c.xp >= COOK_XP[c.level]) { c.level++; c.stamina = 1; this.events.push({ t: 'cookUp', cook: c }); }
  }
  private fast(t: Tower) { return 1 + Number(this.coffee > 0) + Number((t.quick ?? 0) > 0); }

  /* ------------------------------------------------ feeding */
  private feed(g: Guest, dmg: number, taste: Taste, o: { pure?: boolean; quiet?: boolean; crit?: boolean } = {}) {
    if (g.out) return;
    const def = GUESTS[g.kind], loved = def.likes === taste;
    let n = dmg * this.twist.taste[taste] * (1 + 0.3 * this.perk(taste === 'suess' ? 'zucker' : taste === 'salzig' ? 'salz' : 'chili')) * (loved ? LIKES : def.hates === taste ? HATES : 1);
    const combo = (taste === 'scharf' && g.sticky) || (taste === 'salzig' && g.frozen > 0);
    if (combo) n *= 1 + (COMBO - 1) * (1 + this.perk('kombi'));
    if (g.kind === 'kueken' && this.guests.some((o) => o.kind === 'ente' && !o.out && o.route === g.route && (o.x - g.x) ** 2 + (o.y - g.y) ** 2 < DUCKS ** 2)) n *= 0.3;
    if (g.creamFor > 0) n *= 1 + g.cream;
    if (def.air && this.has('fliegengitter')) n *= 1.4;
    if (g.mode === 2 && (g.kind === 'igel' || g.kind === 'krebsbaron')) n *= 0.18;
    if (!o.pure) { const s = this.shellOf(g) * 0.5 ** this.perk('nuss'); if (s) { const m = Math.max(n * 0.2, n - s); if (m < n * 0.5 && !o.quiet) this.events.push({ t: 'blocked', x: g.x, y: g.y, up: g.z + def.h * 0.6 }); n = m; } }
    if (this.byCook) this.learn(Math.min(n, g.hunger), n >= g.hunger);
    g.hunger -= n; g.hurt = 0.12;
    if (!o.quiet) this.events.push({ t: 'hit', x: g.x, y: g.y, up: g.z + def.h * 0.6, dmg: Math.max(1, Math.round(n)), loved, crit: !!o.crit, taste, combo });
    if (g.hunger <= 0) { if (this.source) this.source.sated = (this.source.sated ?? 0) + 1; this.full(g); }
  }
  private shellOf(g: Guest) {
    let s = g.shell;
    if (g.kind !== 'krebs' && !GUESTS[g.kind].air) for (const o of this.guests) if (o.kind === 'krebs' && !o.out && (o.x - g.x) ** 2 + (o.y - g.y) ** 2 < 900) { s += Math.min(6, o.shell); break; }
    return s;
  }
  private full(g: Guest) {
    g.out = true; this.served++;
    const coins = g.coins; this.coins += coins;
    if (this.perk('keks') && this.served % 10 === 0) { const n = 30 * this.perk('keks'); this.coins += n; this.events.push({ t: 'lucky', x: g.x, y: g.y, coins: n }); }
    if (this.perk('knall') && !this.banging) this.bangs.push({ x: g.x, y: g.y, dmg: Math.min(g.max, 260 * this.factor) * 0.16 * this.perk('knall') });
    this.events.push({ t: 'full', guest: g, x: g.x, y: g.y, coins });
    if (g.carry) { this.thieves++; for (let i = 0; i < g.carry; i++) this.flying.push({ x: g.x, y: g.y, t: -i * 0.12 }); g.carry = 0; }
    if (g.kind === 'ente') for (const o of this.guests) if (o.kind === 'kueken' && !o.out && o.route === g.route && Math.abs(o.d - g.d) < 80) o.rush = 6;
    if (g.kind === 'raupe') {
      // The butterfly takes the straight way from here on.
      const air = this.board.air[g.route]; let best = 0, near = Infinity;
      for (let d = 0; d < air.length; d += 6) { const q = (air.px(d) - g.x) ** 2 + (air.py(d) - g.y) ** 2; if (q < near) { near = q; best = d; } }
      const f = this.spawn('falter', g.route, best); f.x = f.px = g.x; f.y = f.py = g.y; f.mode = 1; f.timer = 0;
    }
  }
  /** Back where it came from. Works a little less each time on the same guest. */
  private shove(g: Guest, n: number) {
    const k = 0.85 ** (g.shoved ?? 0) * (GUESTS[g.kind].boss ? 0.22 : g.kind === 'elch' ? 0.5 : 1); g.shoved = (g.shoved ?? 0) + 1;
    g.d = Math.max(0, Math.min(this.wayOf(g).length, g.d - n * g.dir * k));
  }
  private chill(g: Guest, slow: number, time: number, stack = 1) {
    if (GUESTS[g.kind].warm) return;
    g.chill = Math.max(g.chillFor > 0 ? g.chill : 0, slow); g.chillFor = Math.max(g.chillFor, time);
    g.cold += stack;
    if (g.cold >= 5) { g.cold = 0; this.freeze(g, 0.9); }
  }
  private freeze(g: Guest, time: number) { if (GUESTS[g.kind].warm) return; g.frozen = Math.max(g.frozen, GUESTS[g.kind].boss ? time * 0.35 : time); this.events.push({ t: 'freeze', x: g.x, y: g.y }); }

  /** The bigger, the closer this guest is to getting away with something. */
  private urgency(g: Guest) { const l = this.wayOf(g).length; return g.dir < 0 ? 4 - g.d / l : g.d / l; }
  /** Guests in range. Whoever aims can not see a ghost that has faded; whatever bursts hits it all the same. */
  reach(t: { x: number; y: number }, range: number, air: boolean, ground: boolean, near = 0, blind = false) {
    return this.guests.filter((g) => { const d = GUESTS[g.kind]; if (g.out || g.hidden || (g.ghost && !blind) || (d.air ? !air : !ground)) return false; const q = (g.x - t.x) ** 2 + (g.y - t.y) ** 2; return q <= (range + 4) ** 2 && q >= near * near; });
  }
  private choose(t: Tower, list: Guest[]) {
    if (!list.length) return null;
    const v = t.aim === 'stark' ? (g: Guest) => g.hunger : t.aim === 'hinten' ? (g: Guest) => -this.urgency(g) : (g: Guest) => this.urgency(g);
    return list.reduce((a, b) => (v(b) > v(a) ? b : a));
  }
  private toss(kind: Shot['kind'], t: Tower, g: { x: number; y: number; id: number } | null, l: Level, time: number, more: Partial<Shot> = {}) {
    const x = t.x, y = t.y;
    this.shots.push({ id: this.nextId++, kind, x, y, px: x, py: y, z: 18, pz: 18, target: g?.id ?? 0, tx: g?.x ?? x, ty: g?.y ?? y, tz: 0, sx: x, sy: y, sz: 18, t: 0, time, dmg: l.dmg, level: l, path: t.path, from: t.id, crit: false, hit: [], ...more });
  }

  /* ------------------------------------------------ one step */
  step(dt: number) {
    if (this.phase !== 'play') return;
    this.time += dt;
    for (const id of SPELL_ORDER) this.spells[id] = Math.max(0, this.spells[id] - dt);
    this.lever = Math.max(0, this.lever - dt); this.backwards = Math.max(0, this.backwards - dt);
    this.coffee = Math.max(0, this.coffee - dt); this.dome = Math.max(0, this.dome - dt);

    for (const k of this.tasks) k.in -= dt;
    while (this.tasks[0]?.in <= 0) { const k = this.tasks.shift()!; this.spawn(k.kind, k.route, 0, k.elite); }
    if (this.wave > 0 && this.countdown >= 0 && !this.tasks.length) {
      this.countdown -= dt * (this.guests.length ? 1 : 1.6);
      if (this.countdown <= 0) { this.countdown = 0; this.callWave(); }
    }

    this.banging = true;
    for (const b of this.bangs.splice(0)) { const near = this.reach(b, 30, true, true, 0, true); this.events.push({ t: 'bang', x: b.x, y: b.y, r: 30 }); for (const g of near) this.feed(g, b.dmg, 'suess', { pure: true, quiet: true }); }
    this.banging = false;
    this.cooking(dt);
    this.honey(dt);
    for (const g of this.guests) if (!g.out) this.walk(g, dt);
    for (const t of this.towers) { this.source = t; this.work(t, dt); }
    this.source = null;
    this.fly(dt);

    if (this.again && !this.pancake && (this.again.in -= dt) <= 0) this.pancake = { x: this.again.x, y: this.again.y, t: 0 };
    if (this.pancake && (this.pancake.t += dt) >= SPELLS.pfannkuchen.time) {
      const { x, y } = this.pancake, r = SPELLS.pfannkuchen.r; this.pancake = null; if (this.has('pfanne') && !this.again) this.again = { x, y, in: 0.35 }; else this.again = null;
      const hit = this.reach({ x, y }, r, true, true, 0, true);
      this.events.push({ t: 'splash', kind: 'pfannkuchen', x, y, r, n: hit.length });
      for (const g of hit) { g.held = Math.max(g.held, GUESTS[g.kind].boss ? 0.6 : 1.5); this.feed(g, 45 * this.factor * (1 + this.mods.kueche.pancake), 'suess', { pure: true }); }
    }
    for (const s of this.flying) s.t += dt / 0.8;
    const home = this.flying.filter((s) => s.t >= 1).length;
    if (home) { this.flying = this.flying.filter((s) => s.t < 1); this.slices = Math.min(this.cakeSize, this.slices + home); this.events.push({ t: 'back', n: home }); }
    this.guests = this.guests.filter((g) => !g.out);

    if (this.pays.length && !this.tasks.length && !this.guests.length) {
      for (const n of this.pays) {
        for (const t of this.towers) if (t.kind === 'dose') { const c = this.level(t).coins!; this.coins += c; this.events.push({ t: 'income', x: t.x, y: t.y, coins: c }); }
        this.events.push({ t: 'waveDone', n });
      }
      this.pays = [];
    }
    const held = this.guests.reduce((s, g) => s + g.carry, 0);
    if (this.slices + held + this.flying.length <= 0) { this.phase = 'over'; this.events.push({ t: 'over' }); }
    else if (this.wave >= this.waves && !this.tasks.length && !this.guests.length && !this.flying.length) { this.phase = 'won'; this.events.push({ t: 'won' }); }
  }
  get stars() { return this.phase === 'won' ? starsFor(this.slices, this.cakeSize) : 0; }

  /** Honey works on whoever stands in it, so it comes before walking. */
  private honey(dt: number) {
    for (const g of this.guests) { g.slow = 0; g.sticky = (g.glue ?? 0) > 0; }
    for (const t of this.towers) if (t.kind === 'honig' && t.off <= 0) {
      this.source = t;
      const l = this.level(t);
      let any = false;
      for (const g of this.reach(t, l.range, false, true)) {
        if (GUESTS[g.kind].slick || g.z > 2) continue;
        any = true; g.sticky = true; g.slow = Math.max(g.slow, l.slow! * (GUESTS[g.kind].boss && g.kind !== 'brummbaer' ? 0.6 : 1));
        this.feed(g, l.dmg * dt * this.fast(t), 'suess', { pure: true, quiet: true });
      }
      t.heat = any ? 1 : 0;
    }
    this.source = null;
  }

  private walk(g: Guest, dt: number) {
    const def = GUESTS[g.kind], way = this.wayOf(g);
    g.px = g.x; g.py = g.y; g.age += dt; g.hurt = Math.max(0, g.hurt - dt);
    g.chillFor = Math.max(0, g.chillFor - dt); g.creamFor = Math.max(0, g.creamFor - dt); if (!g.chillFor) { g.chill = 0; g.cold = Math.max(0, g.cold - dt); }
    if (g.burnFor > 0) { g.burnFor -= dt; this.feed(g, g.burn * dt, 'scharf', { pure: true, quiet: true }); if (g.out) return; }
    const stuck = g.frozen > 0 || g.held > 0;
    if (stuck) g.numb = (g.numb ?? 0) + dt;
    const free = dt * (1 + 0.012 * (g.numb ?? 0) ** 2);
    g.frozen = Math.max(0, g.frozen - free); g.held = Math.max(0, g.held - free);
    g.glue = Math.max(0, (g.glue ?? 0) - dt); g.rush = Math.max(0, (g.rush ?? 0) - dt);
    if (!stuck) this.trick(g, def, dt);
    if (g.elite === 'zaeh' && g.hurt <= 0) g.hunger = Math.min(g.max, g.hunger + g.max * 0.035 * dt);
    const held = this.queue.has(g.id), scare = (g.scare ?? 0) > 0; g.scare = Math.max(0, (g.scare ?? 0) - dt);
    const wall = stuck || def.air || scare ? null : this.wallFor(g);
    if (wall) this.nibble(g, wall, dt); else g.eats = 0;
    if (g.out) return;
    let v = stuck || wall || (held && !def.boss) ? 0 : (held ? 0.35 : 1) * (g.elite === 'eilig' ? 1.45 : 1) * (1 - 0.07 * this.perk('kuehl')) * this.twist.speed * def.speed * g.pace * (g.rush > 0 ? 1.7 : 1) * (g.kind === 'hamster' && g.carry ? 0.5 : 1) * (1 - Math.min(0.75, 1 - (1 - g.slow) * (1 - g.chill)));
    if (g.dir < 0) v *= 0.85;
    if (g.carry && this.has('rucksack')) v *= 0.65;
    if (way.icy(g.d)) v *= g.kind === 'pinguin' ? 2 : 1.6;
    // Whoever got a fright runs the other way, but never out of the garden with a slice or into the cake.
    if (scare) g.d = Math.max(4, Math.min(way.length - 14, g.d - v * 1.5 * g.dir * dt)); else g.d += v * g.dir * dt;
    if (scare && g.carry && g.dir < 0 && g.d >= way.length - 15) { this.thieves++; for (let i = 0; i < g.carry; i++) this.flying.push({ x: g.x, y: g.y, t: -i * 0.12 }); g.carry = 0; }
    if (!def.air && !wall && !held && way.rolling(g.d)) g.d = Math.max(0, g.d + (this.backwards > 0 ? -REVERSE : BELT) * (def.boss ? 0.45 : 1) * dt);
    g.hidden = g.d < -4 || way.hidden(g.d) || (g.kind === 'dachs' && g.mode === 1);
    if (g.dir > 0 && g.d >= way.length - 13) {
      g.d = way.length - 13;
      if (this.dome > 0) { /* noses against the glass */ }
      else if (this.slices > 0) {
        const n = this.perk('blick') && this.watched !== this.wave ? 0 : Math.min(def.carries + (g.elite === 'gierig' ? 3 : 0), this.slices);
        if (!n) { this.watched = this.wave; g.dir = -1; this.events.push({ t: 'caught', x: g.x, y: g.y }); } else {
        this.slices -= n; g.carry = n; g.dir = -1; this.events.push({ t: 'steal', x: this.board.cake.x, y: this.board.cake.y, n }); if (this.has('schneekugel')) { g.frozen = 3; this.events.push({ t: 'freeze', x: g.x, y: g.y }); } }
      } else g.dir = -1;
    } else if (g.dir < 0 && g.d <= 0) {
      g.out = true;
      if (g.carry) this.events.push({ t: 'lost', x: g.x, y: g.y, n: g.carry });
      return;
    }
    // Air guests glide onto their line after hatching.
    const h = way.heading(g.d), tx = way.px(g.d) - Math.sin(h) * g.side, ty = way.py(g.d) + Math.cos(h) * g.side;
    if (g.kind === 'falter' && g.mode === 1) { g.timer += dt; const k = Math.min(1, dt * 2.5 + g.timer * 0.08); g.x += (tx - g.x) * k; g.y += (ty - g.y) * k; if (g.timer > 1.6) g.mode = 0; } else { g.x = tx; g.y = ty; }
    g.heading = g.dir > 0 ? h : h + Math.PI;
  }

  /** The pudding right in front of this guest, if it has any left. */
  private wallFor(g: Guest) {
    if (g.z > 2 || (g.kind === 'dachs' && g.mode === 1)) return null;
    for (const w of this.walls[g.route] ?? []) if ((w.t.bites ?? 0) > 0 && (w.d - g.d) * g.dir > -2 && (w.d - g.d) * g.dir < 13 + GUESTS[g.kind].r * 0.3) return w.t;
    return null;
  }
  private nibble(g: Guest, t: Tower, dt: number) {
    const l = this.level(t); this.source = t; g.eats = t.id;
    if (l.cream) { g.cream = l.cream; g.creamFor = 1; }
    this.feed(g, l.dmg * dt * this.fast(t), 'suess', { pure: true, quiet: true });
    this.source = null;
    t.bites = Math.max(0, t.bites! - dt * (GUESTS[g.kind].boss ? 14 : g.kind === 'elch' ? 6 : g.kind === 'hamster' ? 3 : g.kind === 'kueken' ? 0.5 : 1.6));
    if (!t.bites) { t.cool = l.again!; this.events.push({ t: 'gone', tower: t }); }
  }

  private trick(g: Guest, def: GuestDef, dt: number) {
    g.timer -= dt;
    switch (g.kind) {
      case 'maus': g.pace = Math.sin(g.age * 2.2) > 0.75 ? 0.35 : 1.12; break;
      case 'frosch': {
        // A leap lasts 0.45 s, then it sits for a moment.
        const c = g.age % 1.1; g.pace = c < 0.45 ? 2.2 : 0.12; g.z = c < 0.45 ? Math.sin((c / 0.45) * Math.PI) * 14 : 0; if (g.z > 2) { g.slow = 0; g.sticky = false; }
        break;
      }
      case 'igel':
        if (g.mode === 0 && g.hunger < g.max * 0.55) { g.mode = 2; g.timer = 3; g.pace = 1.7; this.events.push({ t: 'curl', x: g.x, y: g.y }); }
        else if (g.mode === 2 && g.timer <= 0) { g.mode = 3; g.pace = 1; }
        break;
      case 'gespenst': if (g.timer <= 0) { g.ghost = !g.ghost; g.timer = g.ghost ? 2.2 : 3.4; this.events.push({ t: 'fade', x: g.x, y: g.y }); } break;
      case 'koenigin': {
        if (g.timer <= 0) { g.timer = 6.5; this.events.push({ t: 'rally', x: g.x, y: g.y, r: 40 }); for (let i = 0; i < 3; i++) { const a = this.spawn('ameise', g.route, Math.max(0, g.d - 10 - i * 9)); a.shell = 6; a.coins = 1; } const k = this.spawn('kaefer', g.route, g.d + 16); k.coins = 2; }
        const stage = g.hunger < g.max * 0.33 ? 2 : g.hunger < g.max * 0.66 ? 1 : 0;
        if (stage > g.mode) { g.mode = stage; this.events.push({ t: 'roar', x: g.x, y: g.y }); for (const o of this.guests) if (o !== g) o.rush = 5; }
        break;
      }
      case 'pinguin': {
        const way = this.wayOf(g), a = way.heading(g.d), b = way.heading(g.d + 14 * g.dir), turn = Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
        g.pace = turn > 0.3 ? 1 : Math.min(2.2, g.pace + dt * 0.5);
        break;
      }
      case 'waschbaer':
        if (g.timer <= 0) { const t = this.towers.find((o) => o.off <= 0 && (o.x - g.x) ** 2 + (o.y - g.y) ** 2 < 34 ** 2); if (t) { t.off = 3; g.timer = 7; this.events.push({ t: 'unplug', tower: t }); } }
        break;
      case 'dachs':
        if (g.timer <= 0) { g.mode = g.mode ? 0 : 1; g.timer = g.mode ? 2.6 : 7; g.pace = g.mode ? 2.4 : 1; this.events.push({ t: 'dig', x: g.x, y: g.y, up: !g.mode }); }
        break;
      case 'krebsbaron':
        if (g.timer <= 0) { g.mode = g.mode ? 0 : 2; g.timer = g.mode ? 3 : 7; g.pace = g.mode ? 0.45 : 1; if (g.mode) this.events.push({ t: 'guard', x: g.x, y: g.y }); }
        break;
      case 'langfinger':
        if (g.timer <= 0) {
          g.timer = 10; this.events.push({ t: 'smoke', x: g.x, y: g.y, r: 64 });
          for (const t of this.towers) if ((t.x - g.x) ** 2 + (t.y - g.y) ** 2 < 64 ** 2) t.off = 3.2;
          for (let i = 0; i < 4; i++) { const m = this.spawn('maus', g.route, Math.max(0, g.d - 6 - i * 9)); m.coins = 2; }
        }
        break;
      case 'brummbaer': {
        const stage = g.hunger < g.max * 0.33 ? 2 : g.hunger < g.max * 0.66 ? 1 : 0;
        if (stage > g.mode) { g.mode = stage; g.pace = 1 + stage * 0.3; g.held = 1; this.events.push({ t: 'roar', x: g.x, y: g.y }); for (const t of this.towers) if ((t.x - g.x) ** 2 + (t.y - g.y) ** 2 < 90 ** 2) t.off = 2.5; }
        break;
      }
    }
    void def;
  }

  private work(t: Tower, dt: number) {
    t.since += dt; t.quick = Math.max(0, (t.quick ?? 0) - dt);
    if (t.kind === 'dose') return;
    if (t.kind === 'pudding') {
      const l = this.level(t);
      if (!t.bites) { if ((t.cool -= dt * this.fast(t)) <= 0) { t.bites = l.bites; t.cool = l.cd; this.events.push({ t: 'set', tower: t }); } return; }
      const eaters = this.guests.filter((g) => g.eats === t.id && !g.out);
      t.heat = eaters.length ? 1 : 0;
      if (eaters.length) t.since = 0; else t.bites = Math.min(l.bites!, t.bites! + dt * l.bites! * 0.03);
      if (l.push && eaters.length && (t.cool -= dt) <= 0) {
        t.cool = l.cd; t.served++; this.events.push({ t: 'boing', tower: t });
        for (const g of eaters) { this.feed(g, l.dmg * 1.5, 'suess', { pure: true }); this.shove(g, l.push); g.eats = 0; }
      }
      return;
    }
    if (t.off > 0) { t.off -= dt; t.heat = 0; t.target = 0; return; }
    const def = TOWERS[t.kind], l = this.level(t), fast = this.fast(t);
    if (t.kind === 'tee') { this.pour(t, l, dt * fast); return; }
    if (t.kind === 'honig' && !l.hold) return;
    t.cool -= dt * fast;
    if (t.cool > 0) return;
    const list = this.reach(t, l.range, def.air || t.kind === 'honig', true, def.near);
    if (!list.length) { t.cool = 0.05; return; }
    const g = this.choose(t, list)!;
    t.cool = t.kind === 'popcorn' ? l.cd / (1 + 0.14 * Math.min(8, list.length - 1)) : l.cd; t.served++; t.since = 0; t.face = g.x < t.x ? -1 : 1;
    this.events.push({ t: 'serve', tower: t, x: g.x, y: g.y });
    switch (t.kind) {
      case 'toaster':
        if (l.pierce) { const a = Math.atan2(g.y - t.y, g.x - t.x), far = l.range * 1.35; this.toss('waffel', t, null, l, far / 230, { tx: t.x + Math.cos(a) * far, ty: t.y + Math.sin(a) * far, tz: 8 }); }
        else this.toss('toast', t, g, l, 0.22);
        break;
      case 'eis':
        if (l.hold) { this.events.push({ t: 'storm', tower: t, r: l.range }); for (const o of list) { this.chill(o, l.slow!, 2.4, 0); this.freeze(o, l.hold); this.feed(o, l.dmg, 'suess'); } }
        else this.toss(l.brittle ? 'zapfen' : 'eis', t, g, l, 0.26);
        break;
      case 'muffin': {
        const time = 0.8, way = this.wayOf(g), v = def.near ? GUESTS[g.kind].speed * g.pace * (1 - g.slow) * (1 - g.chill) * (g.frozen > 0 || g.held > 0 ? 0.3 : 1) : 0, d = g.d + v * time * g.dir;
        this.toss('muffin', t, { id: 0, x: way.px(d), y: way.py(d) }, l, time);
        break;
      }
      case 'pfeffer': {
        const sneeze = !!l.push && t.served % 3 === 0;
        this.events.push({ t: 'puff', tower: t, r: l.range, sneeze });
        for (const o of list) {
          if (l.burn) { o.burn = Math.max(o.burnFor > 0 ? o.burn : 0, l.burn); o.burnFor = 3; }
          if (sneeze) this.shove(o, l.push!);
          this.feed(o, l.dmg, 'scharf', { pure: true });
        }
        break;
      }
      case 'popcorn': {
        this.toss('popcorn', t, this.rng.pick(list), l, 0.3);
        if (l.show && t.served % l.show === 0) { this.events.push({ t: 'show', tower: t, r: l.range }); for (const o of list) { o.held = Math.max(o.held, l.hold! * (GUESTS[o.kind].boss ? 0.35 : 1)); this.feed(o, l.dmg * 1.5, 'salzig'); } }
        break;
      }
      case 'nuss': { const crit = !!l.crit && t.served % 3 === 0; this.toss('nuss', t, g, l, 0.2, { crit, dmg: l.dmg * (crit ? l.crit! : 1) }); break; }
      case 'honig': {
        const best = list.reduce((a, b) => (b.hunger > a.hunger && b.held <= 0 ? b : a));
        this.toss('watte', t, best, l, 0.35);
        break;
      }
    }
  }

  private pour(t: Tower, l: Level, dt: number) {
    const list = this.reach(t, l.range, true, true);
    let g = list.find((o) => o.id === t.target) ?? null;
    if (!g) { g = this.choose(t, list); t.heat = g ? t.heat * 0.35 : Math.max(0, t.heat - dt); t.target = g?.id ?? 0; if (g) this.events.push({ t: 'serve', tower: t, x: g.x, y: g.y }); }
    if (!g) return;
    t.since = 0; t.face = g.x < t.x ? -1 : 1; t.heat = Math.min(1, t.heat + dt / 3);
    const n = l.dmg * dt * (1 + (l.ramp! - 1) * t.heat);
    this.feed(g, n, 'scharf', { pure: true, quiet: true });
    if (l.chain) for (const o of this.chained(g, l.chain)) this.feed(o, n * 0.7, 'scharf', { pure: true, quiet: true });
  }
  /** Who a stream jumps to from its first guest. */
  chained(g: Guest, n: number) {
    const out: Guest[] = []; let from = g;
    for (let i = 0; i < n; i++) {
      let best: Guest | null = null, near = 42 ** 2;
      for (const o of this.guests) if (!o.out && !o.hidden && !o.ghost && o !== g && !out.includes(o)) { const q = (o.x - from.x) ** 2 + (o.y - from.y) ** 2; if (q < near) { near = q; best = o; } }
      if (!best) break;
      out.push(best); from = best;
    }
    return out;
  }

  private fly(dt: number) {
    const fresh: Shot[] = [];
    for (const s of this.shots) {
      s.px = s.x; s.py = s.y; s.pz = s.z; s.t += dt / s.time;
      const k = Math.min(1, s.t), g = s.target ? this.guests.find((o) => o.id === s.target && !o.out) : null;
      if (g) { s.tx = g.x; s.ty = g.y; s.tz = g.z + GUESTS[g.kind].h * 0.5; }
      s.x = s.sx + (s.tx - s.sx) * k; s.y = s.sy + (s.ty - s.sy) * k;
      s.z = s.sz + (s.tz - s.sz) * k + (s.kind === 'muffin' ? Math.sin(k * Math.PI) * 40 : s.kind === 'kirsche' ? Math.sin(k * Math.PI) * 14 : s.kind === 'popcorn' ? Math.sin(k * Math.PI) * 26 : 0);
      this.source = this.towers.find((t) => t.id === s.from) ?? null;
      if (s.kind === 'waffel') {
        for (const o of this.guests) if (!o.out && !o.hidden && !s.hit.includes(o.id) && (o.x - s.x) ** 2 + (o.y - s.y) ** 2 < 13 ** 2) { s.hit.push(o.id); this.feed(o, s.dmg, 'salzig'); }
        continue;
      }
      if (k < 1) continue;
      if (s.kind === 'muffin' || s.kind === 'kirsche') {
        const l = s.level, r = s.kind === 'kirsche' ? 15 : l.splash!;
        this.events.push({ t: 'splash', kind: s.kind === 'kirsche' ? 'kirsche' : l.cream ? 'sahne' : 'muffin', x: s.tx, y: s.ty, r });
        for (const o of this.reach({ x: s.tx, y: s.ty }, r, false, true, 0, true)) {
          if (l.cream && s.kind === 'muffin') { o.cream = l.cream; o.creamFor = 4; o.chill = Math.max(o.chill, l.slow!); o.chillFor = Math.max(o.chillFor, 2); }
          this.feed(o, s.dmg, 'suess');
        }
        if (l.cherries && s.kind === 'muffin') for (let i = 0; i < l.cherries; i++) { const a = (i / l.cherries) * Math.PI * 2 + s.id, d = 22 + (i % 2) * 8; fresh.push({ ...s, id: this.nextId++, kind: 'kirsche', sx: s.tx, sy: s.ty, x: s.tx, y: s.ty, px: s.tx, py: s.ty, z: 0, pz: 0, sz: 0, tz: 0, tx: s.tx + Math.cos(a) * d, ty: s.ty + Math.sin(a) * d, t: 0, time: 0.35, dmg: s.dmg * 0.4, hit: [] }); }
      } else if (g) {
        if (g.kind === 'fledermaus' && ++g.mode % 4 === 0) { this.events.push({ t: 'blocked', x: g.x, y: g.y, up: 24 }); continue; }
        if (s.kind === 'watte') { g.held = Math.max(g.held, s.level.hold! * (GUESTS[g.kind].boss ? 0.35 : 1)); g.sticky = true; this.events.push({ t: 'wrap', x: g.x, y: g.y }); continue; }
        if (s.level.glue) { g.glue = s.level.glue; g.chill = Math.max(g.chillFor > 0 ? g.chill : 0, s.level.slow!); g.chillFor = Math.max(g.chillFor, s.level.glue); }
        if (s.level.crack) g.shell = Math.max(0, g.shell - s.level.crack);
        const brittle = s.level.brittle && (g.chillFor > 0 || g.frozen > 0 || g.sticky);
        const cold = s.kind === 'eis' || s.kind === 'zapfen';
        this.byCook = s.from < 0;
        this.feed(g, s.dmg * (brittle ? s.level.brittle! : 1), cold ? 'suess' : s.kind === 'radieschen' ? 'scharf' : 'salzig', { crit: s.crit || !!brittle });
        this.byCook = false;
        if (cold && !g.out) this.chill(g, s.level.slow!, 1.8);
      }
    }
    this.source = null;
    this.shots = this.shots.filter((s) => s.t < 1).concat(fresh);
  }
}

/** Endless orders grow from a budget; every fifth brings something big. */
export function endlessWave(map: MapDef, seed: number, n: number): string {
  const rng = new Rng(seed * 31 + n * 1009), worth: Record<string, number> = { a: 1, k: 2, s: 3.5, w: 1.7, m: 1.6, r: 3.4, c: 4, v: 4.6, f: 3, i: 6, b: 8, l: 2.8, p: 5, e: 20, h: 6, q: 13, g: 6.5 };
  const local = [...new Set(map.waves.join(' ').replace(/[^a-z]/g, ''))], letters = local.filter((l) => worth[l] <= 3 + n * 1.6);
  let budget = 8 + n * 4.5; const out: string[] = [];
  const pick = rng.shuffle([...letters]).slice(0, 1 + (n > 2 ? 1 : 0) + (n % 4 === 3 ? 1 : 0));
  if (n % 5 === 4) { const b = map.world === 'wiese' ? 'D' : map.world === 'strand' ? 'K' : map.world === 'fest' ? 'L' : map.world === 'winter' ? 'B' : 'Q'; out.push(`${b}1`); budget *= 0.7; }
  pick.forEach((l, i) => out.push(`${i && rng.chance(0.5) ? '+' : ''}${l}${Math.max(2, Math.min(40, Math.round(budget / pick.length / worth[l])))}`));
  return out.join(' ');
}
