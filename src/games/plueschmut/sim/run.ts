import { Rng } from '@kit/math';
import { Battle, canSew } from './battle';
import { CANDY } from './candy';
import { BAD_DREAMS, CARDS, POOL } from './cards';
import { EVENTS } from './events';
import { ACTS, SIDE, floorOf } from './foes';
import { makeMap, type MapNode, type NodeKind } from './map';
import { RELICS } from './relics';
import type { CardInst, HeroId, Party } from './types';
import { WONDERS } from './wonders';

export const HEROES: Record<HeroId, { name: string; kind: string; line: string; way: string; hp: number; relic: string; deck: string[] }> = {
  bruno: { name: 'Bruno', kind: 'Teddybär', line: 'Innen weich, außen stur.', way: 'Haut kräftig zu und baut Burgen aus Kissen.', hp: 76, relic: 'schleife', deck: [...Array(4).fill('kissenhieb'), ...Array(4).fill('kuschelwall'), 'baerentatze', 'purzelbaum'] },
  okka: { name: 'Okka', kind: 'Krake', line: 'Acht Arme und keine Geduld.', way: 'Kitzelt Gegner müde und spielt viele kleine Karten.', hp: 69, relic: 'muschelkamm', deck: [...Array(4).fill('tentakelpatsch'), ...Array(4).fill('einrollen'), 'kitzelarm', 'tintenwolke'] },
  wolke: { name: 'Wolke', kind: 'Schaf', line: 'Zählt sich selbst zum Einschlafen.', way: 'Ruft Schäfchen, die jede Runde mithelfen.', hp: 74, relic: 'gloeckchen', deck: [...Array(4).fill('wollknuff'), ...Array(4).fill('wolldecke'), 'bockrufen', 'hopp'] },
  pim: { name: 'Pim', kind: 'Aufzieh-Pinguin', line: 'Tickt nicht ganz richtig, aber pünktlich.', way: 'Zieht sich auf, haut mit Schwung und lässt die Feder springen.', hp: 72, relic: 'schluesselchen', deck: [...Array(4).fill('schnabelpick'), ...Array(4).fill('frackschoss'), 'aufziehen', 'anwatscheln'] },
};

export interface Goods { cards: { c: CardInst; price: number; sold: boolean; sale?: boolean }[]; relics: { id: string; price: number; sold: boolean }[]; candy: { id: string; price: number; sold: boolean }[]; out: { price: number; sold: boolean } }
export interface Reward { knoepfe: number; cards: CardInst[] | null; relics: string[]; candy: string | null; boss: boolean }
/** A way up. Its boss is already known. */
export interface Door { side: boolean; boss: string[] }
export type Screen =
  | { k: 'map' } | { k: 'battle' } | ({ k: 'reward' } & Reward) | { k: 'chest'; relic: string; knoepfe: number; open: boolean }
  | { k: 'shop'; goods: Goods } | { k: 'rest'; done: string | null } | { k: 'event'; id: string; result: string | null } | { k: 'treasure'; relics: string[] } | { k: 'doors'; doors: Door[] } | { k: 'over'; won: boolean };
/** A card choice on the way: sew, throw out, double or swap. */
export interface Ask { kind: 'naehen' | 'raus' | 'doppelt' | 'tauschen'; n: number; price?: number }

export interface RunState extends Party {
  seed: number; rng: number; uid: number;
  map: MapNode[]; at: number; path: number[];
  screen: Screen; ask: Ask | null;
  /** Rare cards get likelier the longer none shows up. */
  luck: number; candyLuck: number; outs: number; easy: number;
  /** Took the other door on this floor. */
  side?: boolean;
  boss: string[]; past: string[]; seenRelics: string[]; seenEvents: string[];
  /** Things the player has not unlocked yet. */
  locked: string[];
  daily: string | null;
  tally: { floors: number; fights: number; elites: number; bosses: number; turns: number; seconds: number; best: number };
}

/** The way through three acts. Plain JSON in `s`, so every step can be saved. */
export class Run {
  battle: Battle | null = null;
  private rng: Rng;
  constructor(readonly s: RunState) {
    this.rng = new Rng(s.rng);
    if (s.battle) this.battle = new Battle(s);
  }

  static start(o: { hero: HeroId; level?: number; seed?: number; locked?: string[]; daily?: string | null; wonder?: string }) {
    const h = HEROES[o.hero], seed = (o.seed ?? Math.random() * 2 ** 32) >>> 0;
    const s: RunState = {
      hero: o.hero, hp: h.hp, max: h.hp, knoepfe: 80, level: o.level ?? 0, act: 0, deck: [], relics: [], candy: [null, null, null], battle: null,
      seed, rng: seed, uid: 1, map: [], at: -1, path: [], screen: { k: 'map' }, ask: null, luck: 0, candyLuck: 0, outs: 0, easy: 0, boss: [], past: [], seenRelics: [], seenEvents: [], locked: o.locked ?? [], daily: o.daily ?? null, wonder: o.wonder ?? null,
      tally: { floors: 0, fights: 0, elites: 0, bosses: 0, turns: 0, seconds: 0, best: 0 },
    };
    const r = new Run(s);
    for (const id of h.deck) r.add(id);
    if (s.level >= 6) r.add('heimweh');
    if (s.level >= 10) r.add('loch');
    r.gain(h.relic); r.odd?.start?.(r); r.enter(0); r.keep();
    return r;
  }

  get odd() { return this.s.wonder ? WONDERS[this.s.wonder] : undefined; }
  keep() { this.s.rng = this.rng.state; }
  get node(): MapNode | undefined { return this.s.map[this.s.at]; }
  has(id: string) { return this.s.relics.some((r) => r.id === id); }
  private enter(act: number, door: Door = { side: false, boss: this.rng.pick(ACTS[act].bosses) }) {
    const { s } = this;
    s.act = act; s.side = door.side; s.at = -1; s.path = []; s.easy = 0; s.map = makeMap(this.rng); for (const n of s.map) n.kind = this.odd?.node?.(n.kind) ?? n.kind; s.boss = door.boss; s.screen = { k: 'map' };
  }

  /* ------------------------------------------------ belongings */
  card(id: string, up = false): CardInst { return { u: this.s.uid++, id, up }; }
  add(id: string, up = false) {
    const t = CARDS[id].type, c = this.card(id, up || (t === 'hieb' && this.has('goldfingerhut')) || (t === 'kniff' && this.has('silberfingerhut')));
    this.s.deck.push(c);
    return c;
  }
  take(c: CardInst) { this.add(c.id, c.up); }
  /** Puts a card away for good. */
  toss(u: number) { const i = this.s.deck.findIndex((c) => c.u === u); if (i >= 0) this.s.deck.splice(i, 1); }
  gain(id: string) {
    const { s } = this;
    s.relics.push({ id, n: 0 }); if (!s.seenRelics.includes(id)) s.seenRelics.push(id);
    RELICS[id].got?.(this);
  }
  grow(n: number) { this.s.max += n; this.s.hp += n; }
  heal(n: number) { const got = Math.min(n, this.s.max - this.s.hp); this.s.hp += got; return got; }
  /** Loses Watte on the way; never the last bit. */
  hurt(n: number) { this.s.hp = Math.max(1, this.s.hp - n); }
  earn(n: number) { const got = Math.round(n * (this.has('sparschwein') ? 1.25 : 1)); this.s.knoepfe += got; return got; }
  sweet(id = this.anyCandy()) { const i = this.s.candy.indexOf(null); if (i < 0) return false; this.s.candy[i] = id; return true; }
  anyCandy() { return this.rng.pick(Object.keys(CANDY).filter((id) => !this.s.locked.includes(id))); }
  private isStarter = (c: CardInst) => CARDS[c.id].rarity === 0;
  sewStarters() { for (const c of this.s.deck) if (this.isStarter(c)) c.up = true; }
  dropStarters(n: number) { for (let i = 0; i < n; i++) { const l = this.s.deck.filter(this.isStarter); if (l.length) this.toss(this.rng.pick(l).u); } }
  sewRandom(n: number) { const l = this.rng.shuffle(this.s.deck.filter(canSew)).slice(0, n); for (const c of l) c.up = true; return l; }
  get luckRng() { return this.rng; }

  /** A relic nobody has seen yet in this run. */
  relic(tier?: number): string {
    const { s } = this, roll = tier ?? this.rng.weighted([1, 2, 3], (t) => [0, 50, 33, 17][t]);
    const free = (t: number) => Object.keys(RELICS).filter((id) => RELICS[id].rarity === t && (!RELICS[id].hero || RELICS[id].hero === s.hero) && !s.seenRelics.includes(id) && !s.locked.includes(id));
    let list = free(roll);
    for (const t of [1, 2, 3, 4]) if (!list.length) list = free(t);
    const id = list.length ? this.rng.pick(list) : 'ersatzwatte';
    if (!s.seenRelics.includes(id)) s.seenRelics.push(id);
    return id;
  }

  cards(n: number, kind: 'fight' | 'elite' | 'boss' = 'fight', test: (id: string) => boolean = () => true): CardInst[] {
    const { s } = this, out: CardInst[] = [];
    for (let i = 0; i < n; i++) {
      const rare = kind === 'boss' ? 1 : (kind === 'elite' ? 0.1 : 0.03) + s.luck, r = this.rng.next();
      let tier = r < rare ? 3 : r < rare + (kind === 'elite' ? 0.42 : 0.36) ? 2 : 1;
      const pool = this.rng.chance(0.08) ? POOL('alle') : this.odd?.mixed ? POOL(this.rng.pick(Object.keys(HEROES) as HeroId[])) : POOL(s.hero);
      let list: string[] = [];
      for (; tier > 0 && !list.length; tier--) list = pool.filter((id) => CARDS[id].rarity === tier && !out.some((c) => c.id === id) && !s.locked.includes(id) && test(id));
      if (!list.length) list = POOL(s.hero).filter((id) => !out.some((c) => c.id === id) && !s.locked.includes(id) && test(id));
      if (!list.length) break;
      const id = this.rng.pick(list), rarity = CARDS[id].rarity;
      s.luck = rarity === 3 ? 0 : Math.min(0.3, s.luck + (rarity === 1 ? 0.01 : 0));
      const sewn = rarity < 3 && this.rng.chance([0, 0.22, 0.42][s.act]), t = CARDS[id].type;
      out.push(this.card(id, sewn || !!this.odd?.sewn || (t === 'hieb' && this.has('goldfingerhut')) || (t === 'kniff' && this.has('silberfingerhut'))));
    }
    return out;
  }

  /* ------------------------------------------------ the way */
  /** Node indices the player may walk to now. */
  open(): number[] {
    const { s } = this;
    if (s.screen.k !== 'map') return [];
    return s.at < 0 ? s.map.flatMap((n, i) => (n.row === 0 ? [i] : [])) : s.map[s.at].to;
  }
  go(i: number) {
    if (!this.open().includes(i)) return false;
    const { s } = this;
    s.at = i; s.path.push(i); s.tally.floors++;
    this.visit(s.map[i].kind);
    this.keep();
    return true;
  }
  private visit(kind: NodeKind) {
    const { s } = this, act = floorOf(s);
    if (kind === 'fight') { const list = (s.easy++ < 2 ? act.easy : act.hard).filter((f) => !s.past.slice(0, 3).includes(f.join())); this.fight(this.rng.pick(list), 'fight'); }
    else if (kind === 'elite') this.fight(this.rng.pick(act.elites.filter((f) => s.past.filter((p) => act.elites.some((e) => e.join() === p))[0] !== f.join())), 'elite');
    else if (kind === 'boss') this.fight(s.boss, 'boss');
    else if (kind === 'shop') s.screen = { k: 'shop', goods: this.stock() };
    else if (kind === 'rest') { s.screen = { k: 'rest', done: null }; const t = s.relics.find((r) => r.id === 'teeservice'); if (t) t.n = 1; }
    else if (kind === 'chest') s.screen = { k: 'chest', relic: this.relic(), knoepfe: this.rng.int(18, 32), open: false };
    else {
      const free = (all: boolean) => Object.keys(EVENTS).filter((id) => (all || !s.seenEvents.includes(id)) && (!EVENTS[id].acts || EVENTS[id].acts!.includes(s.act)) && (!EVENTS[id].room || EVENTS[id].room === floorOf(s).room) && (EVENTS[id].when?.(this) ?? true));
      const id = this.rng.pick(free(false).length ? free(false) : free(true));
      s.seenEvents.push(id); s.screen = { k: 'event', id, result: null };
    }
  }

  fight(foes: string[], kind: 'fight' | 'elite' | 'boss') {
    const { s } = this;
    s.past.unshift(foes.join());
    s.screen = { k: 'battle' };
    this.battle = Battle.begin(s, foes, kind, this.rng.int(0, 2 ** 31));
  }

  /** Call when the fight is decided and its last pictures are over. */
  endFight() {
    const { s } = this, b = this.battle;
    if (!b || !b.over) return;
    s.hp = Math.max(0, b.hero.hp); s.tally.turns += b.s.turn;
    const { kind, phase } = b.s;
    s.battle = null; this.battle = null;
    if (phase === 'lost') { s.screen = { k: 'over', won: false }; return this.keep(); }
    s.tally[kind === 'fight' ? 'fights' : kind === 'elite' ? 'elites' : 'bosses']++;
    if (kind === 'boss' && s.act === ACTS.length - 1) { s.screen = { k: 'over', won: true }; return this.keep(); }
    const coins = this.odd?.poor ? 0 : this.earn((kind === 'fight' ? this.rng.int(12, 20) : kind === 'elite' ? this.rng.int(28, 38) : this.rng.int(85, 105)) * (kind !== 'fight' && s.level >= 1 ? 0.7 : 1));
    let candy: string | null = null;
    if (!this.has('naschverbot')) { if (this.rng.chance(0.4 + s.candyLuck)) { candy = this.anyCandy(); s.candyLuck -= 0.1; } else s.candyLuck += 0.1; }
    s.screen = { k: 'reward', knoepfe: coins, cards: this.cards(this.has('kleingedrucktes') ? 2 : 3, kind), relics: kind === 'elite' ? [this.relic()] : [], candy, boss: kind === 'boss' };
    this.keep();
  }

  /** Leaves a reward, shop, event or resting place. */
  leave() {
    const { s } = this, k = s.screen;
    if (s.ask) return;
    if (k.k === 'reward' && k.boss) s.screen = { k: 'treasure', relics: [this.relic(4), this.relic(4), this.relic(4)] };
    else if (k.k === 'reward' || k.k === 'shop' || k.k === 'rest' || k.k === 'chest' || k.k === 'event') s.screen = { k: 'map' };
    this.keep();
  }
  /** Takes one of three big keepsakes (or none) and falls into the next act. */
  onward(id: string | null) {
    const { s } = this;
    if (s.screen.k !== 'treasure') return;
    if (id) this.gain(id);
    this.heal(Math.ceil((s.max - s.hp) * (s.level >= 5 ? 0.6 : 0.8)));
    const up = s.act + 1;
    if (SIDE[up]) s.screen = { k: 'doors', doors: [ACTS[up], SIDE[up]].map((a, i) => ({ side: i > 0, boss: this.rng.pick(a.bosses) })) }; else this.enter(up);
    this.keep();
  }
  climb(i: number) {
    const { s } = this;
    if (s.screen.k !== 'doors' || !s.screen.doors[i]) return;
    this.enter(s.act + 1, s.screen.doors[i]); this.keep();
  }

  /* ------------------------------------------------ places */
  private stock(): Goods {
    const { s } = this, k = (this.has('treuekarte') ? 0.6 : 1) * (s.level >= 7 ? 1.15 : 1), p = (n: number) => Math.round(n * this.rng.range(0.92, 1.08) * k);
    const of = (t: string, have: CardInst[]) => this.cards(1, 'elite', (id) => CARDS[id].type === t && !have.some((c) => c.id === id));
    const list: CardInst[] = [];
    for (const t of ['hieb', 'hieb', 'kniff', 'kniff', 'traum']) list.push(...of(t, list));
    const spare = POOL('alle').filter((id) => !s.locked.includes(id) && !list.some((c) => c.id === id));
    list.push(this.card(this.rng.pick(spare)));
    const cards = list.map((c) => ({ c, price: p([0, 48, 72, 140][CARDS[c.id].rarity]), sold: false, sale: false })), sale = this.rng.pick(cards);
    sale.sale = true; sale.price = Math.round(sale.price / 2);
    const relics = [this.relic(), this.relic(), this.relic(1)].map((id) => ({ id, price: p([0, 140, 190, 240][Math.min(3, RELICS[id].rarity)] ?? 140), sold: false }));
    const sweets = this.has('naschverbot') ? [] : [0, 1, 2].map(() => ({ id: this.anyCandy(), price: p(45), sold: false }));
    return { cards, relics, candy: sweets, out: { price: Math.round((70 + 25 * s.outs) * k), sold: false } };
  }
  buy(kind: 'cards' | 'relics' | 'candy' | 'out', i = 0): boolean {
    const { s } = this;
    if (s.screen.k !== 'shop') return false;
    const g = s.screen.goods, item = kind === 'out' ? g.out : g[kind][i];
    if (!item || item.sold || item.price > s.knoepfe) return false;
    if (kind === 'out') { s.ask = { kind: 'raus', n: 1, price: item.price }; return true; }
    if (kind === 'candy' && !this.sweet(g.candy[i].id)) return false;
    if (kind === 'cards') this.take(g.cards[i].c);
    if (kind === 'relics') this.gain(g.relics[i].id);
    s.knoepfe -= item.price; item.sold = true; this.keep();
    return true;
  }
  get sleepHeal() { return Math.ceil(this.s.max * 0.3) + (this.has('naehkaestchen') ? 14 : 0); }
  rest(what: 'schlafen' | 'naehen') {
    const { s } = this;
    if (s.screen.k !== 'rest' || s.screen.done) return;
    if (what === 'schlafen') { if (this.has('schlafmaske')) return; s.screen.done = `Du heilst ${this.heal(this.sleepHeal)} Watte.`; } else s.ask = { kind: 'naehen', n: 1 };
    this.keep();
  }
  candidates(a: Ask) { return this.s.deck.filter((c) => (a.kind === 'naehen' ? canSew(c) : a.kind === 'doppelt' ? CARDS[c.id].type !== 'plunder' : true)); }
  /** Answers `ask`; an empty list backs out where nothing has been paid. */
  answer(us: number[]) {
    const { s } = this, a = s.ask;
    if (!a) return;
    s.ask = null;
    for (const u of us.slice(0, a.n)) {
      const c = s.deck.find((x) => x.u === u);
      if (!c) continue;
      if (a.kind === 'naehen') c.up = true;
      if (a.kind === 'raus') this.toss(u);
      if (a.kind === 'doppelt') this.add(c.id, c.up);
      if (a.kind === 'tauschen') { this.toss(u); const n = this.cards(1, 'elite', (id) => id !== c.id)[0]; this.add(n.id, c.up || n.up); }
    }
    if (us.length && a.price !== undefined && s.screen.k === 'shop') { s.knoepfe -= a.price; s.outs++; s.screen.goods.out.sold = true; }
    if (us.length && s.screen.k === 'rest') s.screen.done = 'Frisch genäht hält besser.';
    this.keep();
  }
  choose(i: number) {
    const { s } = this;
    if (s.screen.k !== 'event' || s.screen.result !== null) return;
    const o = EVENTS[s.screen.id].options(this)[i];
    if (!o || o.shut) return;
    const text = o.run(this);
    // The option may have led straight into a fight.
    if (s.screen.k === 'event') s.screen.result = text;
    this.keep();
  }
  badDream() { return this.rng.pick(BAD_DREAMS); }
  /** Eats a sweet outside a fight. */
  snack(i: number) { if (this.s.candy[i] !== 'lolli' || this.battle) return false; this.s.candy[i] = null; this.heal(Math.ceil(this.s.max * 0.2)); return true; }

  get score() { const t = this.s.tally, won = this.s.screen.k === 'over' && this.s.screen.won; return Math.round((t.floors * 4 + t.fights * 3 + t.elites * 12 + t.bosses * 40 + (won ? 80 : 0)) * (1 + this.s.level * 0.1)); }
}
