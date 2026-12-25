import { Rng } from '@kit/math';
import { Board, type Item, type Merge } from './board';
import { Dig, OIL, dig, type DigState } from './dig';
import { CHAIN, CHAINS, CHESTS, CHEST_COST, DRAGONS, DROPS, EXTRA, HEARTS, KEEPSAKES, MINE_FROM, PIECES, REST_TIME, ROOMS, TALER, VISITORS, chestRest, isChain, topOf, type Chain, type Extra, type HatId, type Kind, type Perk } from './data';
import { MEDALS } from './medals';

export const SIZE = 7;
export interface Wish { who: string; need: { k: Chain; l: number }[]; taler: number; gift: { k: Extra; l: number } | null; say: number; /** Something was asked for that the visitor loves. */ fan: boolean; /** Wants to see a glow with this many links instead of a thing. */ glow?: number; /** That glow has been shown. */ lit?: boolean }
export interface State {
  rng: number;
  cells: (Item | null)[]; rubble: number[]; hidden: (Item | null)[];
  taler: number; earned: number;
  /** Piece id to the colour it stands in, and all colours that were paid. */
  placed: Record<string, number>; styles: Record<string, number[]>;
  chests: { lv: number; rest: number; pick: 0 | 1 | 2; tick: number }[];
  wishes: (Wish | null)[]; wait: number[]; lastWho: string[];
  hearts: Record<string, number>; seen: Partial<Record<Kind, number>>; dragons: Record<string, number>;
  sack: { k: Kind; l: number }[];
  basket: number; basketFinds: number;
  medals: string[]; hat: HatId;
  puzzles: Record<string, number>; daily: string[]; post: string;
  spot: number;
  stats: { merges: number; chain: number; chains: number; wishes: number; finds: number; seconds: number; shows: number };
  /** Grandmother's mine: the dig that is next, the deepest one done, and the one that is under way. */
  mine: { depth: number; dig: DigState | null; blasts: number };
}
export type Event =
  | { t: 'new'; k: Kind; l: number }
  | { t: 'land'; at: number; item: Item }
  | { t: 'sack'; k: Kind; l: number }
  | { t: 'taler'; n: number; at?: number }
  | { t: 'story'; who: string; part: number }
  | { t: 'medal'; id: string }
  | { t: 'room'; id: string }
  | { t: 'chain'; k: Chain };

const START = [
  '2221222',
  '2111112',
  '1.....1',
  '1.....1',
  '1.....1',
  '2111112',
  '2221222',
].join('');

export function fresh(seed: number): State {
  const rng = new Rng(seed), rubble = [...START].map((c) => (c === '.' ? 0 : Number(c)));
  const cells: (Item | null)[] = rubble.map(() => null), hidden: (Item | null)[] = rubble.map(() => null);
  // The first minute explains itself: a pair lies ready, and what it makes finds its match right away.
  cells[2 * 7 + 2] = { k: 'wolle', l: 1 }; cells[2 * 7 + 4] = { k: 'wolle', l: 1 };
  cells[4 * 7 + 3] = { k: 'wolle', l: 2 };
  const finds: Item[] = [{ k: 'ei', l: 1 }, { k: 'ei', l: 1 }, { k: 'ei', l: 2 }, { k: 'taler', l: 1 }, { k: 'taler', l: 2 }, { k: 'taler', l: 2 }, { k: 'funke', l: 1 }, { k: 'funke', l: 1 }, { k: 'schere', l: 1 }, { k: 'kissen', l: 1 }, { k: 'wolle', l: 3, web: true }, { k: 'wolle', l: 4, web: true }, { k: 'wolle', l: 5, web: true }, { k: 'tee', l: 3, web: true }, { k: 'tee', l: 4, web: true }, { k: 'tee', l: 5, web: true }, { k: 'gruen', l: 4, web: true }];
  const spots = rng.shuffle(rubble.map((_, i) => i).filter((i) => rubble[i]));
  finds.forEach((f, i) => { hidden[spots[i]] = f; });
  return {
    rng: rng.state, cells, rubble, hidden, taler: 0, earned: 0, placed: {}, styles: {},
    chests: CHESTS.map(() => ({ lv: 0, rest: 6, pick: 0, tick: 0 })),
    wishes: [{ who: 'ritter', need: [{ k: 'wolle', l: 3 }], taler: 12, gift: null, say: 0, fan: true }, null, null], wait: [0, 4, 30], lastWho: ['ritter'],
    hearts: {}, seen: { wolle: 2 }, dragons: {}, sack: [], basket: 0, basketFinds: 0, medals: [], hat: '', puzzles: {}, daily: [], post: '', spot: 24,
    stats: { merges: 0, chain: 0, chains: 0, wishes: 0, finds: 0, seconds: 0, shows: 0 },
    mine: { depth: 1, dig: null, blasts: 0 },
  };
}

/** All rules of the cave. The screen calls the actions and plays back `events`. */
export class Game {
  readonly board: Board;
  readonly rng: Rng;
  events: Event[] = [];
  private lastSold: { item: Item; at: number; taler: number } | null = null;

  constructor(readonly s: State) {
    this.board = new Board(SIZE, SIZE, s.cells, s.rubble);
    this.rng = new Rng(s.rng);
  }
  /** The state as plain data, ready to be written. */
  get data() { this.s.rng = this.rng.state; return this.s; }
  take() { const e = this.events; this.events = []; return e; }

  /* what is open */
  get count() { return Object.keys(this.s.placed).length; }
  open(k: Chain) { return this.count >= CHAIN[k].from; }
  chestOpen(i: number) { return CHESTS[i].chains.some((c) => this.open(c)); }
  chainsOf(i: number) { return CHESTS[i].chains.filter((c) => this.open(c)); }
  get chains() { return CHAINS.filter((c) => this.open(c)); }
  roomOpen(i: number) { return i === 0 || ROOMS[i - 1].pieces.every((p) => p.id in this.s.placed); }
  get room() { let i = 0; while (i < ROOMS.length - 1 && this.roomOpen(i + 1)) i++; return i; }
  perk(p: Perk) { return DRAGONS.filter((d) => d.perk === p && this.s.dragons[d.id]).length; }
  get full() { return this.board.cells.every((c, i) => c || this.board.rubble[i]); }

  /* chests */
  /** Takes a find out of a chest. `at` is a free cell, otherwise it lands near the last spot. */
  draw(i: number, at?: number): { at: number; item: Item; lucky: boolean } | null {
    const c = this.s.chests[i], spot = at !== undefined && this.board.free(at) ? at : this.board.nearest(this.s.spot);
    if (!this.chestOpen(i) || spot < 0) return null;
    const list = this.chainsOf(i), wanted = list.filter((k) => this.s.wishes.some((w) => w?.need.some((n) => n.k === k)));
    let k: Chain = c.pick && list[c.pick - 1] ? list[c.pick - 1] : wanted.length === 1 && this.rng.chance(0.4) ? wanted[0] : this.rng.pick(list);
    let r = this.rng.next(), l = 1;
    for (const p of DROPS[c.lv]) { if ((r -= p) < 0) break; l++; }
    l = Math.min(l, DROPS[c.lv].length);
    const lucky = c.rest > 0;
    if (lucky) { c.rest--; l++; }
    let item: Item = { k, l };
    if (this.s.stats.finds > 25 && this.rng.chance(0.009 + 0.004 * this.perk('ei'))) item = { k: 'ei', l: 1 };
    this.s.stats.finds++;
    this.put(spot, item);
    this.s.spot = spot;
    return { at: spot, item, lucky };
  }
  chestCost(i: number) { return CHEST_COST[this.s.chests[i].lv] ?? null; }
  upgrade(i: number) {
    const cost = this.chestCost(i);
    if (cost === null || cost > this.s.taler || !this.chestOpen(i)) return false;
    this.s.taler -= cost; this.s.chests[i].lv++; this.s.chests[i].rest = chestRest(this.s.chests[i].lv);
    this.check();
    return true;
  }

  /* the board */
  private put(at: number, item: Item) { this.board.cells[at] = item; if (!item.web) this.see(item.k, item.l); }
  private see(k: Kind, l: number) { if ((this.s.seen[k] ?? 0) < l) { this.s.seen[k] = l; this.events.push({ t: 'new', k, l }); } }
  /** Lays a thing on another cell. Says what happened, or null if nothing did. */
  move(from: number, to: number): { did: 'move' | 'swap' | 'merge' | 'funke' | 'schere'; merge?: Merge } | null {
    const b = this.board, a = b.cells[from], t = b.cells[to];
    if (from === to || !b.movable(from) || b.rubble[to]) return null;
    this.s.spot = to;
    if (!t) { b.cells[to] = a; b.cells[from] = null; return { did: 'move' }; }
    if (b.canMerge(from, to)) return { did: 'merge', merge: this.after(b.merge(from, to)) };
    if (a!.k === 'funke' && t.k !== 'funke' && t.l < topOf(t.k)) { b.cells[from] = null; return { did: 'funke', merge: this.after(b.raise(to, t.l + 1)) }; }
    if (a!.k === 'schere' && isChain(t.k) && t.l > 1) { b.cells[to] = { k: t.k, l: t.l - 1 }; b.cells[from] = { k: t.k, l: t.l - 1 }; return { did: 'schere' }; }
    if (t.web) return null;
    b.cells[to] = a; b.cells[from] = t;
    return { did: 'swap' };
  }
  private after(m: Merge): Merge {
    const { s } = this, item = this.board.cells[m.at]!, n = m.steps.length;
    s.stats.merges += 1 + n;
    for (const w of s.wishes) if (w?.glow && n + 1 >= w.glow) w.lit = true;
    for (let l = item.l - n; l <= item.l; l++) this.see(item.k, l);
    if (n) {
      s.stats.chains++; s.stats.chain = Math.max(s.stats.chain, n + 1);
      this.earn(Math.round(n * n * (1 + item.l) * (1 + 0.2 * this.perk('kette'))), m.at);
      if (n === 2) this.gift('taler', Math.min(3, 1 + Math.floor(item.l / 3)), m.at);
      if (n === 3) this.gift('funke', 1, m.at);
      if (n >= 4) this.gift('ei', Math.min(3, n - 3), m.at);
    }
    // What was under the rubble comes to light.
    for (const h of m.hits) if (!h.left && s.hidden[h.i]) { this.put(h.i, s.hidden[h.i]!); this.events.push({ t: 'land', at: h.i, item: s.hidden[h.i]! }); s.hidden[h.i] = null; }
    this.check();
    return m;
  }
  /** Puts a present on the board, or into the sack when there is no room. */
  gift(k: Kind, l: number, near = this.s.spot) {
    const at = this.board.nearest(near);
    if (at < 0) { this.s.sack.push({ k, l }); this.events.push({ t: 'sack', k, l }); return; }
    this.put(at, { k, l }); this.events.push({ t: 'land', at, item: { k, l } });
  }
  unpack() {
    const at = this.board.nearest(this.s.spot), g = this.s.sack[0];
    if (!g || at < 0) return null;
    this.s.sack.shift(); this.put(at, { k: g.k, l: g.l });
    return at;
  }
  /** Taps a thing that does something by itself. */
  use(i: number): { did: 'taler'; n: number } | { did: 'ei'; dragon: string; first: boolean } | { did: 'kissen' } | null {
    const it = this.board.cells[i];
    if (!it || it.web) return null;
    if (it.k === 'taler') { this.board.cells[i] = null; this.earn(TALER[it.l], i); return { did: 'taler', n: TALER[it.l] }; }
    if (it.k === 'kissen') { this.board.cells[i] = null; this.s.chests.forEach((c) => { c.rest = Math.max(c.rest, chestRest(c.lv)); }); return { did: 'kissen' }; }
    if (it.k === 'ei' && it.l === EXTRA.ei.top) {
      this.board.cells[i] = null;
      const missing = DRAGONS.filter((d) => !this.s.dragons[d.id]), d = this.rng.pick(missing.length ? missing : DRAGONS), first = !this.s.dragons[d.id];
      this.s.dragons[d.id] = (this.s.dragons[d.id] ?? 0) + 1;
      if (!first) { this.gift('taler', 4, i); this.gift('funke', 1, i); }
      this.check();
      return { did: 'ei', dragon: d.id, first };
    }
    return null;
  }
  worth(it: Item) { return it.k === 'taler' ? TALER[it.l] : isChain(it.k) ? Math.floor(2 ** (it.l - 1) * 0.6) : 5 * it.l; }
  /** Hortensia adds a thing to her own hoard. */
  hoard(i: number) {
    const it = this.board.cells[i];
    if (!it || it.web) return null;
    const n = this.worth(it);
    this.board.cells[i] = null; this.lastSold = { item: it, at: i, taler: n }; if (n) this.earn(n);
    return n;
  }
  get canUndo() { return !!this.lastSold && this.s.taler >= this.lastSold.taler && this.board.nearest(this.lastSold.at) >= 0; }
  undo() {
    const u = this.lastSold;
    if (!u || !this.canUndo) return -1;
    const at = this.board.nearest(u.at);
    this.s.taler -= u.taler; this.s.earned -= u.taler; this.board.cells[at] = u.item; this.lastSold = null;
    return at;
  }
  private earn(n: number, at?: number) { this.s.taler += n; this.s.earned += n; this.events.push({ t: 'taler', n, at }); }

  /* wishes */
  /** Cells that would fulfil the wish, one per thing asked for, or null where something is missing. */
  match(w: Wish): (number | null)[] {
    const used = new Set<number>();
    return w.need.map((n) => { const i = this.board.cells.findIndex((c, j) => !!c && !c.web && c.k === n.k && c.l === n.l && !used.has(j)); if (i < 0) return null; used.add(i); return i; });
  }
  ready(i: number) { const w = this.s.wishes[i]; return !!w && (w.glow ? !!w.lit : this.match(w).every((x) => x !== null)); }
  fulfil(i: number): { wish: Wish; from: number[]; hearts: number } | null {
    const w = this.s.wishes[i];
    if (!w || !this.ready(i)) return null;
    const from = this.match(w) as number[], { s } = this;
    from.forEach((c) => { this.board.cells[c] = null; });
    if (w.glow) s.stats.shows++; else s.spot = from[0];
    s.wishes[i] = null; s.wait[i] = 1.6; s.stats.wishes++;
    this.earn(w.taler);
    const before = s.hearts[w.who] ?? 0, hearts = (s.hearts[w.who] = before + (w.fan ? 2 : 1));
    if (w.gift) this.gift(w.gift.k, w.gift.l);
    HEARTS.forEach((h, part) => { if (before < h && hearts >= h) { this.events.push({ t: 'story', who: w.who, part }); this.gift('ei', [1, 2, 2, 3][part]); } });
    this.check();
    return { wish: w, from, hearts };
  }
  /** Nobody is cross. Somebody else comes a little later. */
  later(i: number) { if (this.s.wishes[i]) { this.s.wishes[i] = null; this.s.wait[i] = 6; } }

  private levelCap(k: Chain) { const n = this.count; return Math.min(8, 3 + Math.floor(n / 7), 3 + Math.floor((n - CHAIN[k].from) / 4)); }
  makeWish(): Wish {
    const { s, rng } = this, here = new Set(s.wishes.map((w) => w?.who)), around = VISITORS.filter((v) => v.from <= this.count && !here.has(v.id)), others = around.filter((v) => !s.lastWho.slice(-2).includes(v.id));
    const who = rng.weighted(others.length ? others : around, (v) => ((s.hearts[v.id] ?? 0) < 12 ? 3 : (s.hearts[v.id] ?? 0) < 55 ? 1.6 : 1));
    s.lastWho = [...s.lastWho, who.id].slice(-3);
    if (this.count > 1 && s.stats.chains && !s.wishes.some((w) => w?.glow) && rng.chance(0.12)) {
      const glow = this.count < 12 ? 2 : this.count < 35 ? rng.int(2, 3) : rng.int(3, 4);
      return { who: who.id, need: [], taler: Math.round((8 + 2 ** (this.levelCap('wolle') - 2) * 3) * (glow - 0.8) * (1 + 0.04 * this.perk('taler'))), gift: glow > 2 ? { k: 'ei', l: glow - 1 } : { k: 'funke', l: 1 }, say: rng.int(0, 2), fan: true, glow };
    }
    const taken = new Set(s.wishes.flatMap((w) => w?.need.map((n) => n.k + n.l) ?? [])), liked = who.likes.filter((k) => this.open(k));
    // What has been begun is asked for more often, or ten sorts would clog the board.
    const begun = new Map<Kind, number>(); for (const c of this.board.cells) if (c && !c.web) begun.set(c.k, (begun.get(c.k) ?? 0) + c.l * 0.35);
    const need: Wish['need'] = [], many = 1 + (this.count > 3 && rng.chance(0.25 + this.count * 0.007) ? 1 : 0);
    for (let tries = 0; need.length < many && tries < 30; tries++) {
      const k = liked.length && rng.chance(0.4) ? rng.pick(liked) : rng.weighted(this.chains, (c) => 1 + (begun.get(c) ?? 0)), cap = this.levelCap(k) - need.length;
      const l = Math.max(2, cap - rng.weighted([0, 1, 2], (d) => [3, 4, 2][d]));
      if (taken.has(k + l)) continue;
      taken.add(k + l); need.push({ k, l });
    }
    if (!need.length) need.push({ k: 'wolle', l: 2 });
    const fan = need.some((n) => who.likes.includes(n.k));
    const taler = Math.round(need.reduce((t, n) => t + 2 ** (n.l - 1) * 3 + n.l, 0) * (need.length > 1 ? 1.15 : 1) * (1 + 0.04 * this.perk('taler')));
    const gift = rng.chance(0.16 + 0.05 * this.perk('wunsch')) ? rng.weighted([{ k: 'ei', l: 1 }, { k: 'funke', l: 1 }, { k: 'schere', l: 1 }, { k: 'kissen', l: 1 }] as const, (g) => ({ ei: 5, funke: 3, schere: 1.4, kissen: 1.6 })[g.k]) : null;
    return { who: who.id, need, taler, gift: gift && { ...gift }, say: rng.int(0, 1), fan };
  }

  /* time */
  tick(dt: number) {
    this.s.stats.seconds += dt;
    this.rest(dt); this.gather(dt);
    for (let i = 0; i < 3; i++) if (!this.s.wishes[i] && (this.s.wait[i] -= dt) <= 0) this.s.wishes[i] = this.makeWish();
  }
  private rest(dt: number) {
    const pace = REST_TIME / (1 + 0.1 * this.perk('rest'));
    this.s.chests.forEach((c, i) => {
      const most = chestRest(c.lv);
      if (!this.chestOpen(i) || c.rest >= most) { c.tick = 0; return; }
      c.tick += dt; const n = Math.floor(c.tick / pace);
      if (n) { c.tick -= n * pace; c.rest = Math.min(most, c.rest + n); }
    });
  }
  /** Taler per hour that the little dragons find. */
  get pace() { return (Object.keys(this.s.dragons).length + this.perk('sammeln')) * (4 + this.count * 0.8); }
  get basketMax() { return Math.round(this.pace * 10); }
  private gather(dt: number) {
    const most = this.basketMax;
    if (this.s.basket < most) this.s.basket = Math.min(most, this.s.basket + (this.pace * dt) / 3600);
    if (most) this.s.basketFinds = Math.min(4, this.s.basketFinds + dt / 9000);
  }
  /** The player comes back after a while. */
  away(seconds: number) { const t = Math.max(0, Math.min(seconds, 72 * 3600)); this.rest(t); this.gather(t); }
  empty() {
    const n = Math.floor(this.s.basket), finds = Math.floor(this.s.basketFinds);
    if (!n && !finds) return null;
    this.s.basket -= n; this.s.basketFinds -= finds;
    if (n) this.earn(n);
    const things = Array.from({ length: finds }, () => this.rng.weighted([{ k: 'ei', l: 1 }, { k: 'funke', l: 1 }, { k: 'taler', l: 2 }, { k: 'kissen', l: 1 }] as { k: Extra; l: number }[], (g) => (g.k === 'ei' ? 3 : 1)));
    things.forEach((g) => { this.s.sack.push({ ...g }); });
    return { taler: n, things };
  }
  /** A parcel on every new day. `day` like 2026-12-24. */
  parcel(day: string) {
    if (this.s.post === day) return null;
    const first = !this.s.post; this.s.post = day;
    if (first) return null;
    const things: { k: Extra; l: number }[] = [{ k: 'ei', l: 2 }, { k: (['funke', 'schere', 'kissen', 'funke'] as const)[this.rng.int(0, 3)], l: 1 }, { k: 'taler', l: 2 + Math.min(2, Math.floor(this.count / 14)) }];
    this.s.sack.push(...things);
    return things;
  }

  /* furniture */
  place(id: string, style: number) {
    const i = PIECES.findIndex((p) => p.id === id), p = PIECES[i], r = Math.floor(i / 7);
    if (!p || id in this.s.placed || !this.roomOpen(r) || p.price > this.s.taler) return false;
    const before = this.chains;
    this.s.taler -= p.price; this.s.placed[id] = style; this.s.styles[id] = [style];
    for (const c of this.chains) if (!before.includes(c)) { this.events.push({ t: 'chain', k: c }); const j = CHESTS.findIndex((x) => x.chains.includes(c)); this.s.chests[j].rest = chestRest(this.s.chests[j].lv); }
    if (ROOMS[r].pieces.every((q) => q.id in this.s.placed)) { this.events.push({ t: 'room', id: ROOMS[r].id }); this.gift('ei', 3); }
    this.check();
    return true;
  }
  styleCost(id: string) { return Math.max(10, Math.round((PIECES.find((p) => p.id === id)!.price * 0.3) / 5) * 5); }
  /** Another colour for a piece that already stands. Paid once, then free to change. */
  restyle(id: string, style: number) {
    if (!(id in this.s.placed)) return false;
    const own = this.s.styles[id];
    if (!own.includes(style)) { const c = this.styleCost(id); if (this.s.taler < c) return false; this.s.taler -= c; own.push(style); }
    this.s.placed[id] = style; this.check();
    return true;
  }

  solved(id: string, stars: number) {
    const old = this.s.puzzles[id] ?? 0;
    if (stars > old) this.s.puzzles[id] = stars;
    let gift: { k: Extra; l: number } | null = null;
    if (!old) gift = Object.keys(this.s.puzzles).length % 3 === 0 ? { k: 'ei', l: 2 } : { k: 'taler', l: 2 };
    if (gift) this.s.sack.push(gift);
    this.check();
    return gift;
  }
  solvedDaily(day: string) {
    if (this.s.daily.includes(day)) return null;
    this.s.daily.push(day);
    const gift = { k: 'ei', l: 3 } as const; this.s.sack.push({ ...gift });
    this.check();
    return gift;
  }

  /* Grandmother's mine */
  get mineOpen() { return this.count >= MINE_FROM; }
  private at: Dig | null = null;
  /** The dig that is under way, or null. */
  get dig() { const { dig: d } = this.s.mine; if (!d) return (this.at = null); if (this.at?.s !== d) this.at = new Dig(d); return this.at; }
  /** Starts the next dig, or the same one from the beginning. Light that was paid for stays. */
  enter(again = false) {
    const m = this.s.mine;
    if (!m.dig || again) { const oil = m.dig?.oil ?? 0; m.dig = dig(m.depth, this.chains); m.dig.oil = oil; m.dig.left += oil * OIL; }
    return this.dig!;
  }
  /** More light costs more the deeper it has to be carried. */
  get oilCost() { const { depth, dig: d } = this.s.mine; return Math.round((20 + depth * 8) * (1 + (d?.oil ?? 0)) / 5) * 5; }
  light() {
    const d = this.s.mine.dig, c = this.oilCost;
    if (!d || c > this.s.taler) return false;
    this.s.taler -= c; d.oil++; d.left += OIL;
    return true;
  }
  /** Everything has been dug up: brings it home and opens the way down. */
  raiseTreasure(): { depth: number; id: string; taler: number; gift: { k: Extra; l: number } } | null {
    const m = this.s.mine, d = this.dig;
    if (!d?.solved) return null;
    const { depth } = m, taler = d.s.loot + Math.round(40 + 14 * depth + 1.1 * Math.min(depth, 40) ** 2) + d.s.left * (2 + depth), gift: { k: Extra; l: number } = depth % 5 === 0 ? { k: 'ei', l: 3 } : depth % 5 === 2 ? { k: 'funke', l: 1 } : depth % 5 === 4 ? { k: 'kissen', l: 1 } : { k: 'ei', l: 2 };
    m.blasts += d.s.blasts; m.depth++; m.dig = null; this.at = null;
    this.earn(taler); this.s.sack.push({ ...gift }); this.check();
    return { depth, id: d.s.goals[0].id, taler, gift };
  }
  get keepsakes() { return Math.min(KEEPSAKES.length, this.s.mine.depth - 1); }

  private check() {
    for (const m of MEDALS) if (!this.s.medals.includes(m.id) && m.now(this.s) >= m.goal) { this.s.medals.push(m.id); this.s.sack.push({ k: m.gift[0], l: m.gift[1] }); this.events.push({ t: 'medal', id: m.id }); }
  }
}
