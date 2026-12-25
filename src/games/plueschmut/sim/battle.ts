import { Rng } from '@kit/math';
import { CARDS } from './cards';
import { EFFECTS, SPRING } from './effects';
import { FOES, type Move } from './foes';
import { RELICS } from './relics';
import type { BattleState, CardDef, CardInst, Ev, Face, Fighter, Foe, Hooks, Party, Pick, Pile, RelicInst, SheepKind, Vals, Who } from './types';
import { WONDERS } from './wonders';

export const HAND_MAX = 10;
export const PEN_MAX = 6;
/** Debuffs that lose one stack per round. */
const FADING = ['naht', 'muede', 'knautsch', 'getarnt'];
const BAD = new Set(['naht', 'muede', 'knautsch', 'kitzel', 'mummweg', 'schlapp']);

export const pickOf = <T>(v: T | [T, T] | undefined, up: boolean) => (Array.isArray(v) ? v[up ? 1 : 0] : v) as T;
export const valsOf = (d: CardDef, up: boolean): Vals => Object.fromEntries(Object.entries(d.v ?? {}).map(([k, v]) => [k, pickOf(v, up)]));
export const isOnce = (c: CardInst) => !!pickOf(CARDS[c.id].once, c.up);
export const canSew = (c: CardInst) => !c.up && CARDS[c.id].type !== 'plunder';

/** What a sheep gives every round, and what it gives when it jumps. A black one jumps with all it has gathered. */
export const SHEEP = { woll: [4, 7], bock: [5, 10], schwarz: [6, 6] } as const;

/** One fight. All state lives in `party.battle` as plain JSON, so a fight can be saved and resumed at any moment. */
export class Battle {
  readonly s: BattleState;
  /** Filled by every action; whoever shows the fight empties it. */
  ev: Ev[] = [];
  readonly rng: Rng;
  /** The card whose effect is running. */
  private card: CardInst | null = null;

  constructor(readonly party: Party) {
    this.s = party.battle!;
    this.rng = new Rng(this.s.rng);
  }

  static begin(party: Party, foes: string[], kind: BattleState['kind'], seed: number) {
    const hero: Fighter = { hp: party.hp, max: party.max, block: 0, st: {}, fresh: [] };
    party.battle = {
      hero, foes: [], puste: 0, turn: 0, phase: 'play', draw: party.deck.map((c) => ({ u: c.u, id: c.id, up: c.up })), hand: [], discard: [], gone: [],
      sheep: [], slots: party.hero === 'wolke' ? 3 : WONDERS[party.wonder!]?.mixed ? 2 : 0, picks: [], rng: seed >>> 0, uid: 100000, played: 0, hiebe: 0, kniffe: 0, shuffles: 0, kind,
    };
    const b = new Battle(party), { s } = b;
    foes.forEach((id) => b.spawn(id));
    b.rng.shuffle(s.draw);
    // Cards that want to be first go on top (the end of the list is the top).
    const first = (c: CardInst) => Number(!!pickOf(CARDS[c.id].first, c.up));
    s.draw.sort((x, y) => first(x) - first(y));
    b.fire('start');
    b.odd?.fight?.(b);
    b.turnStart();
    b.keep();
    return b;
  }

  private keep() { this.s.rng = this.rng.state; }
  /** The odd rules of this dream, if it has any. */
  get odd() { return this.party.wonder ? WONDERS[this.party.wonder] : undefined; }
  get hero() { return this.s.hero; }
  get over() { return this.s.phase !== 'play'; }
  get alive() { return this.s.foes.filter((f) => !f.gone); }
  foe(key: number) { return this.s.foes.find((f) => f.key === key); }
  has(relic: string) { return this.party.relics.some((r) => r.id === relic); }
  st(f: Fighter, id: string) { return f.st[id] ?? 0; }
  who(f: Fighter): Who { return f === this.s.hero ? 'hero' : (f as Foe).key; }
  face(f: Fighter): Face { return { hp: f.hp, max: f.max, block: f.block, st: { ...f.st } }; }

  /* ------------------------------------------------ hooks */
  private fire<K extends keyof Hooks<unknown>>(hook: K, ...args: any[]) {
    for (const r of [...this.party.relics]) {
      const f = RELICS[r.id]?.[hook] as ((b: Battle, me: RelicInst, ...a: any[]) => void) | undefined;
      if (f) f(this, r, ...args);
    }
    // Round hooks belong to the hero; foes have `afterMove`.
    for (const f of hook === 'turnStart' || hook === 'turnEnd' ? [this.s.hero] : [this.s.hero, ...this.alive]) this.fireFor(f, hook, ...args);
  }
  private fireFor<K extends keyof Hooks<unknown>>(f: Fighter, hook: K, ...args: any[]) {
    for (const id of Object.keys(f.st)) {
      const h = EFFECTS[id]?.[hook] as ((b: Battle, me: Fighter, ...a: any[]) => void) | undefined;
      if (h && f.st[id]) h(this, f, ...args);
    }
  }
  relic(r: RelicInst) { this.ev.push({ t: 'relic', id: r.id }); }

  /* ------------------------------------------------ numbers */
  /** What a blow of `base` really does. Leave `to` out for the number on a card without a target. */
  power(base: number, from: Fighter, to?: Fighter | null, mumm = 1) {
    let d = base + this.st(from, 'mumm') * mumm + (this.st(from, 'schwung') ? SPRING.push + this.st(from, 'feinmechanik') : 0);
    if (this.st(from, 'muede')) d *= 0.75;
    if (to && this.st(to, 'naht')) d *= from === this.s.hero && this.has('lupe') ? 1.75 : 1.5;
    if (from === this.s.hero && this.party.relics.some((r) => r.id === 'stimmgabel' && r.n >= 9)) d *= 2;
    d = Math.max(0, Math.floor(d + 1e-6));
    if (to && d > 1) d = Math.max(1, d - this.st(to, 'kalk'));
    return to && this.st(to, 'getarnt') ? Math.min(1, d) : d;
  }
  /** Kissen a card gives. */
  soft(base: number) {
    const n = base + this.st(this.s.hero, 'flausch');
    return Math.max(0, Math.floor(this.st(this.s.hero, 'knautsch') ? n * 0.75 : n));
  }
  foeHit(f: Foe, m: Move) { return m.hit === undefined ? 0 : this.power(Math.round((m.hit + (m.grow ?? 0) * f.turns) * this.might()), f, this.s.hero); }
  private might() { const l = this.party.level; return (1 + (l >= 2 ? 0.1 : 0) + (l >= 8 ? 0.1 : 0)) * (this.odd?.foeHit ?? 1); }
  move(f: Foe): Move { return FOES[f.id].moves[f.move]; }

  /** Numbers for a card's text right now. */
  vals(c: CardInst): Vals {
    const d = CARDS[c.id], v = valsOf(d, c.up);
    if (c.plus && 'd' in v) v.d += c.plus;
    return d.live ? { ...v, ...d.live(this, v, c) } : v;
  }
  cost(c: CardInst): number {
    const base = pickOf(CARDS[c.id].cost, c.up);
    return base < 0 ? base : (c.now ?? base);
  }
  playable(c: CardInst) {
    const k = this.cost(c);
    return this.s.phase === 'play' && !this.s.picks.length && k !== -2 && k <= this.s.puste;
  }

  /* ------------------------------------------------ player actions */
  play(u: number, target?: number) {
    const { s } = this, i = s.hand.findIndex((c) => c.u === u), c = s.hand[i];
    if (!c || !this.playable(c)) return false;
    const d = CARDS[c.id];
    let t = target === undefined ? undefined : this.foe(target);
    if (t?.gone) t = undefined;
    if (d.aim && !t) { if (this.alive.length !== 1) return false; t = this.alive[0]; }
    const cost = this.cost(c), x = cost === -1 ? s.puste : cost;
    s.puste -= x; s.hand.splice(i, 1);
    const v = this.vals(c);
    if (cost === -1) v.x = x;
    s.played++; if (d.type === 'hieb') s.hiebe++; if (d.type === 'kniff') s.kniffe++;
    this.ev.push({ t: 'play', c: { ...c }, at: d.aim ? t!.key : null });
    let times = 1;
    if (this.st(s.hero, 'nochmal') >= s.played) times++;
    if (d.type === 'kniff' && this.st(s.hero, 'doppelkniff')) { times++; this.add(s.hero, 'doppelkniff', -1); }
    this.card = c;
    for (let k = 0; k < times && !this.over; k++) {
      const wound = d.type === 'hieb' && !d.smooth && this.st(s.hero, 'schwung') > 0 && !this.st(s.hero, 'perpetuum');
      d.play?.(this, v, t as Foe, c);
      if (wound && !this.over && this.st(s.hero, 'schwung')) this.add(s.hero, 'schwung', -1);
    }
    this.card = null;
    delete c.now;
    if (d.type !== 'traum') { if (isOnce(c)) this.use(c); else s.discard.push(c); }
    if (!this.over) this.fire('played', c, d);
    this.settle();
    return true;
  }

  endTurn() {
    const { s } = this;
    if (this.over || s.picks.length) return;
    s.hero.fresh = [];
    this.fire('turnEnd');
    for (let i = 0; i < s.sheep.length; i++) this.baa(i);
    for (const c of [...s.hand]) if (!this.over) CARDS[c.id].linger?.(this);
    if (this.over) return this.settle();
    const keep = this.st(s.hero, 'behalten');
    let kept = 0;
    for (const c of [...s.hand]) {
      delete c.now;
      const d = CARDS[c.id];
      if (d.fleeting) { s.hand.splice(s.hand.indexOf(c), 1); this.use(c); }
      else if (!d.keep && !(keep > kept && d.type !== 'plunder' && ++kept)) { s.hand.splice(s.hand.indexOf(c), 1); s.discard.push(c); }
    }
    this.ev.push({ t: 'discard' }, { t: 'foeRound' });
    for (const f of [...s.foes]) if (!f.gone && !this.over) this.foeTurn(f);
    if (!this.over) {
      for (const f of [s.hero, ...this.alive]) for (const id of FADING) if (f.st[id] && !f.fresh.includes(id)) this.tick(f, id);
      for (const f of this.alive) this.plan(f);
      this.turnStart();
    }
    this.settle();
  }

  private turnStart() {
    const { s } = this, h = s.hero;
    s.turn++; s.played = s.hiebe = s.kniffe = 0;
    if (h.block && s.turn > 1 && !this.st(h, 'deckenburg')) { h.block = this.has('zinnsoldat') ? Math.max(0, h.block - 15) : 0; this.ev.push({ t: 'sync', who: 'hero', face: this.face(h) }); }
    s.puste = (this.has('eiswuerfel') ? s.puste : 0) + this.pusteMax();
    this.ev.push({ t: 'turn', n: s.turn });
    for (const o of s.sheep) if (o.k === 'traum') s.puste++;
    if (this.st(h, 'kitzel')) this.tickle(h);
    if (this.over) return;
    this.fire('turnStart');
    this.draw(5 + (this.odd?.draw ?? 0) + this.party.relics.filter((r) => r.id === 'dritterarm').length + this.st(h, 'vorlesen') - this.st(h, 'schlapp'));
    if (h.st.schlapp) this.add(h, 'schlapp', -h.st.schlapp);
  }
  pusteMax() { return 3 + (this.odd?.puste ?? 0) + this.party.relics.reduce((n, r) => n + (RELICS[r.id]?.puste ?? 0), 0); }

  private foeTurn(f: Foe) {
    if (f.block) { f.block = 0; this.ev.push({ t: 'sync', who: f.key, face: this.face(f) }); }
    f.fresh = [];
    if (this.st(f, 'kitzel')) this.tickle(f);
    if (f.gone) return;
    const m = this.move(f);
    this.ev.push({ t: 'act', who: f.key, move: f.move });
    if (m.hit !== undefined) for (let i = 0; i < (m.times ?? 1) && !this.over && !f.gone; i++) this.blow(f, this.s.hero, this.foeHit(f, m), 'hieb');
    if (this.over || f.gone) return;
    if (m.block) this.shield(f, m.block);
    if (m.blockAll) for (const g of this.alive) this.shield(g, m.blockAll);
    if (m.heal) this.heal(m.heal, f);
    for (const [id, n] of Object.entries(m.self ?? {})) this.give(f, id, n);
    for (const [id, n] of Object.entries(m.all ?? {})) for (const g of this.alive) this.give(g, id, n);
    for (const [id, n] of Object.entries(m.you ?? {})) this.give(this.s.hero, id, n, f);
    if (m.add) for (let i = 0; i < m.add[1]; i++) this.make(m.add[0], m.add[2] ?? 'discard');
    m.run?.(this, f);
    f.last.unshift(f.move); f.last.length = Math.min(f.last.length, 4); f.turns++;
    for (const id of Object.keys(f.st)) if (f.st[id]) (EFFECTS[id]?.afterMove as any)?.(this, f);
  }

  /** Chooses what a foe does next. */
  plan(f: Foe) {
    const d = FOES[f.id];
    const forced = d.force?.(this, f);
    if (forced) f.move = forced;
    else if (d.loop) f.move = f.turns < (d.first?.length ?? 0) ? d.first![f.turns] : d.loop[(f.turns - (d.first?.length ?? 0)) % d.loop.length];
    else if (d.first && f.turns < d.first.length) f.move = d.first[f.turns];
    else {
      const list = Object.entries(d.odds!).filter(([id, [, max]]) => !(f.last.length >= max && f.last.slice(0, max).every((x) => x === id)) && !(d.moves[id].summon && this.alive.length >= 4));
      f.move = this.rng.weighted(list, ([, [w]]) => w)[0];
    }
    this.ev.push({ t: 'intent', who: f.key });
  }

  spawn(id: string, at?: number) {
    const d = FOES[id], { s } = this, l = this.party.level;
    let hp = this.rng.int(d.hp[0], d.hp[1]) * (1 + (l >= 3 ? 0.08 : 0) + (l >= 9 ? 0.08 : 0));
    if (s.kind === 'boss' && l >= 4) hp *= 1.1;
    if (s.kind === 'elite' && this.has('steckenpferd')) hp *= 0.75;
    hp = Math.round(hp * (this.odd?.foeHp ?? 1));
    const f: Foe = { key: s.uid++, id, hp, max: hp, block: 0, st: {}, fresh: [], move: '', turns: 0, last: [], gone: false, mem: {} };
    if (at === undefined) s.foes.push(f); else s.foes.splice(at, 0, f);
    for (const [k, n] of Object.entries(d.st ?? {})) f.st[k] = n;
    if (this.has('aufziehschluessel')) f.st.mumm = (f.st.mumm ?? 0) + 1;
    d.born?.(this, f);
    this.plan(f);
    if (s.turn) this.ev.push({ t: 'join', who: f.key });
    return f;
  }

  /** Answers the oldest open question about cards. */
  resolve(us: number[]) {
    const { s } = this, p = s.picks.shift();
    if (!p) return;
    for (const u of us.slice(0, p.n)) {
      const list = s[p.from], i = list.findIndex((c) => c.u === u), c = list[i];
      if (!c) continue;
      if (p.kind === 'naehen') { c.up = true; continue; }
      if (p.kind === 'kopieren') { this.make(c.id, 'hand', c.up); continue; }
      list.splice(i, 1);
      if (p.kind === 'verbrauchen') this.use(c);
      else if (p.kind === 'ablegen') s.discard.push(c);
      else if (s.hand.length < HAND_MAX) { s.hand.push(c); this.ev.push({ t: 'draw', c }); } else s.discard.push(c);
    }
    this.settle();
  }
  /** Cards a pick may choose from. */
  options(p: Pick) { return this.s[p.from].filter((c) => p.kind !== 'naehen' || canSew(c)); }

  /** Call after acting on the fight from outside, for example with a sweet. */
  after() { this.settle(); }

  private settle() {
    const { s } = this;
    // A question nobody can answer goes away on its own.
    while (s.picks.length && !this.options(s.picks[0]).length) s.picks.shift();
    if (s.phase === 'play' && s.hero.hp <= 0) this.lose();
    if (s.phase === 'won') s.picks = [];
    this.keep();
  }

  /* ------------------------------------------------ verbs for cards, relics and foes */
  /** A card's blow. Returns the Watte it took. */
  hit(t: Foe | undefined, base: number, times = 1, mumm = 1) {
    let sum = 0;
    for (let i = 0; i < times; i++) if (t && !t.gone && !this.over) sum += this.blow(this.s.hero, t, this.power(base, this.s.hero, t, mumm), 'hieb');
    return sum;
  }
  hitAll(base: number, times = 1) {
    let sum = 0;
    for (let i = 0; i < times; i++) for (const f of this.alive) sum += this.hit(f, base);
    return sum;
  }
  hitRandom(base: number, times: number) { for (let i = 0; i < times && this.alive.length; i++) this.hit(this.rng.pick(this.alive), base); }
  /** Damage that ignores Mumm: relics, sheep and lasting effects. */
  bump(f: Fighter, n: number, kind: 'effekt' | 'bock' | 'nadeln' = 'effekt') { if (!(f as Foe).gone && !this.over) this.strike(f, this.st(f, 'getarnt') ? Math.min(1, n) : n, null, kind); }
  bumpAll(n: number) { for (const f of this.alive) this.bump(f, n); }

  private blow(from: Fighter, to: Fighter, n: number, kind: 'hieb') {
    const lost = this.strike(to, n, from, kind);
    const spikes = this.st(to, 'nadeln') + this.st(to, 'trotz');
    if (spikes && !this.over) this.bump(from, spikes, 'nadeln');
    return lost;
  }

  private strike(to: Fighter, n: number, by: Fighter | null, kind: 'hieb' | 'nadeln' | 'bock' | 'effekt') {
    const soft = Math.min(to.block, n);
    to.block -= soft;
    return this.wound(to, n - soft, n, by, kind);
  }
  private wound(to: Fighter, lost: number, n: number, by: Fighter | null, kind: 'hieb' | 'kitzel' | 'nadeln' | 'bock' | 'effekt') {
    const hero = to === this.s.hero;
    if (hero && lost > 0 && this.has('blechdose')) lost--;
    lost = Math.min(lost, Math.max(0, to.hp));
    to.hp -= lost;
    this.ev.push({ t: 'hit', who: this.who(to), by: by && this.who(by), n, lost, face: this.face(to), kind });
    if (hero) {
      if (lost > 0) this.fire('hurt', lost, by);
      if (to.hp <= 0) this.lose();
    } else {
      const f = to as Foe;
      if (to.hp <= 0) this.down(f);
      else { if (by) for (const id of Object.keys(f.st)) if (f.st[id]) (EFFECTS[id]?.struck as any)?.(this, f, lost); if (lost > 0) FOES[f.id].hurt?.(this, f, lost); }
    }
    return lost;
  }

  private down(f: Foe) {
    if (f.gone) return;
    if (FOES[f.id].fall?.(this, f)) return;
    f.gone = true;
    this.ev.push({ t: 'down', who: f.key });
    const others = this.alive;
    // Helpers give up when their boss does.
    if (others.length && others.every((o) => FOES[o.id].minion)) for (const o of others) { o.gone = true; o.hp = 0; this.ev.push({ t: 'down', who: o.key }); }
    if (!this.alive.length) { this.s.phase = 'won'; this.fire('won'); this.ev.push({ t: 'won' }); }
    this.fire('foeDown', f);
  }

  private lose() {
    if (this.over) return;
    const { hero } = this.s, angel = this.party.relics.find((r) => r.id === 'schutzengel' && !r.n), bar = this.party.candy.indexOf('notkeks');
    if (angel) { angel.n = 1; this.relic(angel); hero.hp = 0; this.heal(Math.ceil(hero.max * 0.4)); return; }
    if (bar >= 0) { this.party.candy[bar] = null; this.ev.push({ t: 'candy', id: 'notkeks' }); hero.hp = 0; this.heal(Math.ceil(hero.max * 0.3)); return; }
    hero.hp = 0; this.s.phase = 'lost'; this.ev.push({ t: 'lost' });
  }

  private tickle(f: Fighter) {
    const n = f.st.kitzel;
    this.wound(f, n, n, null, 'kitzel');
    if (!(f as Foe).gone) this.add(f, 'kitzel', -1);
  }

  /** Kissen from a card: Flausch helps, Knautsch hurts. */
  kissen(n: number) { this.shield(this.s.hero, this.soft(n)); }
  shield(f: Fighter, n: number) {
    if (n <= 0 || this.over) return;
    f.block = Math.min(999, f.block + n);
    this.ev.push({ t: 'block', who: this.who(f), n, face: this.face(f) });
    if (f === this.s.hero) this.fire('block', n);
  }
  heal(n: number, f: Fighter = this.s.hero) {
    const got = Math.min(n, f.max - f.hp);
    if (got <= 0) return;
    f.hp += got; this.ev.push({ t: 'heal', who: this.who(f), n: got, face: this.face(f) });
  }
  /** Loses Watte directly, past any Kissen. */
  pay(n: number) { this.wound(this.s.hero, n, n, null, 'effekt'); }
  grow(n: number) { this.s.hero.max += n; this.party.max += n; this.heal(n); }

  /** Gives a lasting effect. Bad ones can be fended off. */
  give(f: Fighter, id: string, n: number, by?: Fighter) {
    if (!n || this.over || (f as Foe).gone) return;
    const bad = BAD.has(id) || ((id === 'mumm' || id === 'flausch') && n < 0);
    if (bad && this.st(f, 'impraegniert')) { this.add(f, 'impraegniert', -1); this.ev.push({ t: 'st', who: this.who(f), id, n: 0, face: this.face(f), resisted: true }); return; }
    if (id === 'kitzel' && f !== this.s.hero && this.has('feder')) n++;
    if (id === 'naehteweg') { for (const k of BAD) delete f.st[k]; return; }
    if (by && f === this.s.hero && !f.st[id]) f.fresh.push(id);
    this.add(f, id, n);
  }
  giveAll(id: string, n: number) { for (const f of this.alive) this.give(f, id, n); }
  private tick(f: Fighter, id: string) { this.add(f, id, -1); }
  /** Changes a counter without asking for resistance. */
  add(f: Fighter, id: string, n: number) {
    const v = (f.st[id] ?? 0) + n;
    if (v === 0 || (v < 0 && id !== 'mumm' && id !== 'flausch' && id !== 'zaehlkunst')) delete f.st[id]; else f.st[id] = v;
    this.ev.push({ t: 'st', who: this.who(f), id, n, face: this.face(f) });
    if (id === 'schwung' && n > 0 && v >= this.brink) { this.unwind(); this.boing(); }
  }
  /** How much Schwung the spring takes before it goes off. */
  get brink() { return this.has('schneekugel') ? SPRING.snow : SPRING.full; }
  /** All Schwung is gone. Returns how much it was. */
  unwind() { const n = this.st(this.s.hero, 'schwung'); if (n) this.add(this.s.hero, 'schwung', -n); return n; }
  boing() {
    if (this.over) return;
    this.ev.push({ t: 'boing' });
    this.bumpAll(SPRING.burst + this.st(this.s.hero, 'federkraft') + (this.has('schneekugel') ? SPRING.extra : 0));
    if (!this.over) this.fire('sprung');
  }

  puste(n: number) { this.s.puste = Math.max(0, this.s.puste + n); this.ev.push({ t: 'puste', n }); }

  draw(n: number) {
    const { s } = this;
    for (let i = 0; i < n && !this.over; i++) {
      if (s.hand.length >= HAND_MAX) return;
      if (!s.draw.length) {
        if (!s.discard.length) return;
        s.draw = this.rng.shuffle(s.discard); s.discard = []; s.shuffles++;
        this.ev.push({ t: 'shuffle' }); this.fire('shuffled');
      }
      const c = s.draw.pop()!;
      s.hand.push(c); this.ev.push({ t: 'draw', c });
      CARDS[c.id].onDraw?.(this);
    }
  }
  /** Puts a card away for the rest of the fight. */
  use(c: CardInst) { this.s.gone.push(c); this.ev.push({ t: 'used', c }); if (!this.over) this.fire('used', c); }
  useFromHand(c: CardInst) { const i = this.s.hand.indexOf(c); if (i >= 0) { this.s.hand.splice(i, 1); this.use(c); } }
  drop(c: CardInst) { const i = this.s.hand.indexOf(c); if (i >= 0) { this.s.hand.splice(i, 1); this.s.discard.push(c); } }

  make(id: string, to: Pile, up = false, o: Partial<CardInst> = {}) {
    const { s } = this, c: CardInst = { u: s.uid++, id, up, ...o };
    if (to === 'hand' && s.hand.length >= HAND_MAX) to = 'discard';
    if (to === 'draw') s.draw.splice(this.rng.int(0, s.draw.length), 0, c); else s[to].push(c);
    this.ev.push({ t: 'made', c, to });
    return c;
  }
  ask(p: Pick) { if (!this.over) this.s.picks.push(p); }
  random(test: (d: CardDef) => boolean) { return this.rng.pick(Object.entries(CARDS).filter(([, d]) => test(d)).map(([id]) => id)); }
  say(f: Foe, text: string) { this.ev.push({ t: 'phase', who: f.key, say: text }); }

  /* ------------------------------------------------ Schäfchen */
  count(k: SheepKind, jump: boolean) {
    const z = this.st(this.s.hero, 'zaehlkunst');
    if (k === 'traum') return jump ? 2 : 1;
    return Math.max(0, SHEEP[k][Number(jump)] + z);
  }
  call(k: SheepKind) {
    const { s } = this;
    if (this.over || !s.slots) return;
    if (s.sheep.length >= s.slots) this.jump();
    s.sheep.push({ k, n: k === 'schwarz' ? 6 : 0 }); this.ev.push({ t: 'sheep', k });
  }
  /** The first sheep leaps over the fence. `stay` keeps it in the pen. */
  jump(times = 1, stay = false) {
    const { s } = this, o = s.sheep[0];
    if (!o || this.over) return null;
    if (!stay) s.sheep.shift();
    for (let i = 0; i < times && !this.over; i++) {
      this.ev.push({ t: 'jump', k: o.k, again: i > 0 });
      if (o.k === 'woll') this.shield(s.hero, this.count('woll', true));
      else if (o.k === 'bock') this.ram(this.count('bock', true));
      else if (o.k === 'traum') this.puste(2);
      else { const t = [...this.alive].sort((a, b) => a.hp - b.hp)[0]; if (t) this.bump(t, o.n, 'bock'); }
    }
    return o.k;
  }
  private ram(n: number) { if (this.st(this.s.hero, 'blitzherde')) for (const f of this.alive) this.bump(f, n, 'bock'); else if (this.alive.length) this.bump(this.rng.pick(this.alive), n, 'bock'); }
  /** What a sheep does at the end of a turn. */
  baa(i: number) {
    const o = this.s.sheep[i];
    if (!o || this.over) return;
    if (o.k === 'traum') return;
    this.ev.push({ t: 'baa', i, k: o.k });
    if (o.k === 'woll') this.shield(this.s.hero, this.count('woll', false));
    else if (o.k === 'bock') this.ram(this.count('bock', false));
    else o.n += this.count('schwarz', false);
  }
}
