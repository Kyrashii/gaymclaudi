import { clamp, lerp, Rng } from '@kit/math';
import { think } from './bot';
import { BODY_IDS, CLASSES, ITEMS, ITEM_IDS, mixStats, RACER_IDS, type BodyId, type ClassId, type ItemId, type RacerId, type Sky } from './data';
import { GATE, Job, missionOf, puddles, starsFor } from './missions';
import { drive, ground, lap, toMain, turbo, type Bump, type Drive, type Kart } from './kart';
import { buildTrack, GAP, OPEN, wrap, type Track } from './track';
import { TRACKS } from './tracks';

export interface Setup { track: string; cls: ClassId; racer: RacerId; body: BodyId; mode: 'race' | 'time' | 'knock' | 'exam'; mission?: string; sky?: Sky; seed?: number; assist?: boolean; /** Second player on the same phone. */ second?: { racer: RacerId; body: BodyId }; /** 0..2, rivals go easier on somebody who lost a few times. */ ease?: number; /** Rivals of a running cup, so they stay the same. */ rivals?: { racer: RacerId; body: BodyId; skill: number }[]; /** Starting places by kart id. */ grid?: number[] }
export interface Ent { id: number; kind: 'knaeuel' | 'biene' | 'marmelade'; x: number; y: number; z: number; a: number; v: number; vy: number; path: number; s: number; lat: number; own: number; age: number; hits: number; target: number }
export type RaceEvent =
  | { t: Bump; k: number; n?: number }
  | { t: 'count'; n: number } | { t: 'go' } | { t: 'rocketstart'; k: number }
  | { t: 'box'; k: number; i: number } | { t: 'got'; k: number; item: ItemId } | { t: 'coin'; k: number; i: number }
  | { t: 'use'; k: number; item: ItemId; x: number; y: number; z: number }
  | { t: 'hit'; k: number; by: number; what: string } | { t: 'pop'; k: number } | { t: 'knock'; k: number; o: number; n: number }
  | { t: 'poof'; x: number; y: number; z: number; what: string } | { t: 'draft'; k: number } | { t: 'pad'; k: number }
  | { t: 'lap'; k: number; n: number; time: number } | { t: 'finish'; k: number; place: number } | { t: 'out'; k: number; left: number }
  | { t: 'gate'; k: number; ok: boolean; x: number; y: number; z: number } | { t: 'bank'; k: number; n: number };

export const COUNTDOWN = 3.6, BOX_BACK = 4, COIN_BACK = 14, MAX_COINS = 10;
/** Knockout: seconds until the first one flies, and between two flights after that. */
export const FUSE_FIRST = 26, FUSE = 13;
const IDLE: Drive = { steer: 0, drift: false, use: false, back: false, brake: false };
const near = { s: 0, lat: 0 };

export interface Snapshot { setup: Setup; time: number; rng: number; karts: Kart[]; ents: Ent[]; boxes: number[]; coins: number[]; critters: number[]; next: number; started: boolean; fuse?: number }

export class Race {
  readonly track: Track;
  readonly laps: number;
  readonly base: number;
  readonly rng: Rng;
  /** Seconds since the start signal; negative during the countdown. */
  time = -COUNTDOWN;
  karts: Kart[] = [];
  /** Karts by place. */
  order: Kart[] = [];
  ents: Ent[] = [];
  /** Seconds until each box or coin is back; 0 means it is there. */
  boxes: number[]; coins: number[];
  /** Seconds each walker stays away after it was sent flying. */
  critters: number[];
  events: RaceEvent[] = [];
  /** What each player wants. */
  inputs: Drive[] = [{ ...IDLE }, { ...IDLE }];
  get input() { return this.inputs[0]; }
  set input(d: Drive) { this.inputs[0] = d; }
  /** The players hold the road from the start, for the flying start. */
  holds = [false, false];
  get held() { return this.holds[0]; }
  set held(on: boolean) { this.holds[0] = on; }
  /** Knockout: seconds until the last one is taken away. */
  fuse = FUSE_FIRST;
  /** The exam under way. */
  readonly job: Job | null = null;
  private heldAt = [-9, -9]; private fresh = 0;
  private started = false;
  private next = 1;

  constructor(readonly setup: Setup, from?: Snapshot) {
    const cls = CLASSES[setup.cls];
    this.track = buildTrack(TRACKS.find((t) => t.id === setup.track)!, !!cls.mirror);
    this.track.wet = setup.sky === 'regen';
    const exam = setup.mission ? missionOf(setup.mission) : null, own = this.track.def.laps ?? 3;
    this.laps = setup.mode === 'knock' || exam?.limit || exam?.kind === 'tore' ? 99 : exam ? (exam.kind === 'duell' ? Math.min(2, own) : 1) : own;
    this.base = cls.speed;
    this.rng = new Rng(setup.seed);
    if (exam) this.job = new Job(exam, this.track, this.rng);
    this.boxes = this.track.boxes.map(() => 0); this.coins = this.track.coins.map(() => 0); this.critters = this.track.critters.map(() => 0);
    if (from) {
      const f = structuredClone(from);
      this.time = f.time; this.rng.state = f.rng; this.karts = f.karts; this.ents = f.ents; this.next = f.next; this.started = f.started; this.fuse = f.fuse ?? FUSE_FIRST;
      if (f.boxes.length === this.boxes.length) this.boxes = f.boxes; if (f.coins.length === this.coins.length) this.coins = f.coins; if (f.critters.length === this.critters.length) this.critters = f.critters;
    } else {
      const crew = this.solo ? [] : exam ? [exam.boss!] : setup.second ? [{ ...setup.second, skill: 1 }, ...rivals(setup.racer, setup.cls, this.rng, setup.second.racer).filter((_, i) => i % 2 === 0)] : (setup.rivals ?? rivals(setup.racer, setup.cls, this.rng));
      const all = [{ racer: setup.racer, body: setup.body, skill: 1 }, ...crew], grid = setup.grid ?? all.map((_, i) => (i === 0 ? all.length - 1 : setup.second ? (i === 1 ? all.length - 2 : i - 2) : i - 1));
      all.forEach((c, i) => this.karts.push(this.place(i, c, grid[i])));
      if (setup.second) this.karts[1].human = true;
      if (setup.ease) for (const k of this.karts) if (!k.human) k.skill = Math.max(0, k.skill - setup.ease * 0.12);
      if (exam?.boss) this.karts[1].big = true;
      if (exam?.kind === 'marmelade') for (const q of puddles(this.track, this.rng)) { const at = this.track.main.place(q.s, q.lat); this.ents.push({ id: this.next++, kind: 'marmelade', ...at, v: 0, vy: 0, path: 0, s: q.s, lat: q.lat, own: -1, age: -1e6, hits: 0, target: -1 }); }
      if (setup.mode === 'time') { this.karts[0].item = 'keks'; this.karts[0].count = 3; }
    }
    this.rank();
  }

  get me() { return this.karts[0]; }
  /** Everybody with a thumb on this phone. */
  get players() { return this.setup.second ? this.karts.slice(0, 2) : this.karts.slice(0, 1); }
  get knock() { return this.setup.mode === 'knock'; }
  /** How many are still driving. */
  get left() { return this.karts.filter((k) => !k.gone).length; }
  get solo() { return this.setup.mode === 'time' || (!!this.job && this.job.mission.kind !== 'duell'); }

  private place(id: number, c: { racer: RacerId; body: BodyId; skill: number }, slot: number): Kart {
    const m = this.track.main, back = 5 + slot * 3.1, s = m.wrapS(-back), lat = (slot % 2 ? 1 : -1) * 2.6, p = m.place(s, lat);
    return {
      id, racer: c.racer, body: c.body, human: id === 0, skill: c.skill, x: p.x, y: p.y, z: p.z, a: p.a, vy: 0, v: 0, w: 0, kx: 0, kz: 0, path: 0, s, lat, prog: -back, place: slot + 1, finish: 0, laps: [],
      air: 0, trick: false, rough: 0, drift: 0, charge: 0, slip: 0, boost: 0, push: 1, draft: 0, spin: 0, safe: 0, small: 0, star: 0, shield: 0, rocket: 0, rescue: 0, back: 0, item: null, count: 0, roll: 0, coins: 0, lost: 0,
      bot: { lat: 0, think: 0, use: 2, branch: 0 },
    };
  }

  /** A race can only be stored while it still matters. */
  snapshot(): Snapshot { return structuredClone({ setup: this.setup, time: this.time, rng: this.rng.state, karts: this.karts, ents: this.ents, boxes: this.boxes, coins: this.coins, critters: this.critters, next: this.next, started: this.started, fuse: this.fuse }); }

  step(dt: number) {
    const before = this.time; this.fresh = this.events.length;
    this.time += dt;
    if (this.time < 0) {
      for (const n of [3, 2, 1]) if (before < -n && this.time >= -n) this.events.push({ t: 'count', n });
      this.holds.forEach((on, i) => { if (on && this.heldAt[i] < -8) this.heldAt[i] = this.time; else if (!on) this.heldAt[i] = -9; });
      return;
    }
    if (!this.started) {
      this.started = true; this.events.push({ t: 'go' });
      for (const k of this.karts) if (k.human ? this.heldAt[k.id] > -1.15 : this.rng.chance(k.skill * 0.45)) { k.v = this.base * 0.5; turbo(k, k.human ? 1.1 : 0.7, 1.28); if (k.human) this.events.push({ t: 'rocketstart', k: k.id }); }
    }
    for (const k of this.karts) {
      if (k.gone) { k.gone += dt; if (k.gone < 4) k.y += (1.5 + k.gone * 2.2) * dt; continue; }
      const auto = !k.human || k.finish > 0 || k.rocket > 0, d = auto ? think(this, k, dt) : this.inputs[k.id];
      if (k.finish > 0) d.use = false;
      const say = (t: Bump, n?: number) => this.events.push({ t, k: k.id, n });
      drive(k, k.rocket > 0 ? { ...d, drift: false, use: false } : d, this.track, this.pace(k), this.setup.assist ?? true, dt, say);
      if (k.rescue <= 0) this.pickUp(k, d, dt);
      this.count(k);
    }
    if (this.karts.length > 1) { this.bumpKarts(); this.drafts(dt); }
    this.moveEnts(dt);
    this.walkers(dt);
    for (const list of [this.boxes, this.coins, this.critters]) for (let i = 0; i < list.length; i++) if (list[i] > 0) list[i] = Math.max(0, list[i] - dt);
    this.rank();
    if (this.job && !this.me.finish) this.examine(this.job, dt);
    if (this.knock && this.left > 1 && (this.fuse -= dt) <= 0) { this.fuse = FUSE; this.takeOff(); }
  }

  private examine(j: Job, dt: number) {
    const k = this.me, main = this.track.main; let turbo = false, wall = false;
    for (let i = this.fresh; i < this.events.length; i++) { const e = this.events[i]; if (!('k' in e) || e.k !== 0) continue; if (e.t === 'coin') j.coins++; else if (e.t === 'hit' && e.what === 'marmelade') j.hits++; else if (e.t === 'turbo') turbo = true; else if (e.t === 'wall') wall = true; }
    if (j.mission.kind === 'drift') { const n = j.drift(k, dt, turbo, wall); if (n) this.events.push({ t: 'bank', k: 0, n }); }
    const g = j.gates[j.next];
    if (g && k.prog >= g.s) {
      const at = main.place(g.s, g.lat), ok = k.path === 0 && Math.abs(k.lat - g.lat) < GATE + 0.5;
      g.state = ok ? 1 : 2; if (!ok) j.missed++; j.next++; this.events.push({ t: 'gate', k: 0, ok, ...at });
    }
    if (j.gates.length ? j.next >= j.gates.length : j.left(this.time) === 0) { k.finish = this.time; k.item = null; this.events.push({ t: 'finish', k: 0, place: 1 }); }
  }
  /** What the exam came to, and the stars for it. */
  grade() { const j = this.job!, r = this.results(), other = r.find((x) => x.k.id !== 0), score = j.score(this.me.finish, other ? other.time - this.me.finish : 0); return { score, stars: starsFor(j.mission, score) }; }

  /** A balloon fetches whoever is last. The one who is left has won. */
  private takeOff() {
    const left = this.left, k = this.order[left - 1], end = (o: Kart, place: number) => { o.finish = this.time; if (o.id === 0) this.events.push({ t: 'finish', k: o.id, place }); };
    Object.assign(k, { gone: 0.001, rescue: 1.2, back: k.s, v: 0, spin: 0, boost: 0, star: 0, shield: 0, rocket: 0, drift: 0, charge: 0, item: null, count: 0, roll: 0 });
    this.events.push({ t: 'out', k: k.id, left: left - 1 }); end(k, left);
    if (left === 2) end(this.order[0], 1);
    this.rank();
  }

  /** Rivals drive at their own level and quietly wait for the field to stay together. */
  private pace(k: Kart) {
    if (k.human) return this.base;
    const lead = this.setup.second && this.karts[1].prog > this.me.prog ? this.karts[1] : this.me, gap = k.prog - lead.prog, own = lerp(0.885, 1.005, k.skill);
    if (this.job) return this.base * own * (this.me.finish > 0 ? 1 : 1 - clamp((gap - 12) / 110) * 0.16);
    return this.base * own * (lead.finish > 0 ? 1 : gap > 0 ? 1 - clamp((gap - 25) / 160) * (CLASSES[this.setup.cls].wait + (this.setup.ease ?? 0) * 0.03) : 1 + clamp((-gap - 30) / 160) * 0.06);
  }

  private count(k: Kart) {
    const n = Math.floor(k.prog / this.track.main.len);
    if (k.finish > 0 || n <= k.laps.length || n < 1) return;
    const done = k.laps.reduce((a, b) => a + b, 0);
    k.laps.push(this.time - done);
    if (k.laps.length >= this.laps) {
      k.finish = this.time;
      const place = this.karts.filter((o) => o.finish > 0).length;
      k.place = place; k.item = null; k.roll = 0;
      this.events.push({ t: 'finish', k: k.id, place });
    } else this.events.push({ t: 'lap', k: k.id, n: k.laps.length, time: k.laps.at(-1)! });
  }

  private rank() {
    this.order = [...this.karts].sort((a, b) => (this.knock ? Number(!!a.gone) - Number(!!b.gone) || (a.gone ? b.finish - a.finish : b.prog - a.prog) : a.finish || b.finish ? (a.finish || 1e9) - (b.finish || 1e9) : b.prog - a.prog));
    this.order.forEach((k, i) => { k.place = i + 1; });
  }

  /** Final order and times. Whoever is still on the road gets an honest estimate. */
  results() {
    if (this.knock) return this.order.map((k) => ({ k, time: k.finish }));
    const total = this.laps * this.track.main.len;
    return [...this.karts].map((k) => ({ k, time: k.finish || this.time + Math.max(0.1, (total - k.prog) / (this.base * 0.93)) })).sort((a, b) => a.time - b.time);
  }

  /* ------------------------------------------------ things on the road */
  private pickUp(k: Kart, d: Drive, dt: number) {
    const t = this.track, onMain = k.path === 0, far = (s: number) => Math.abs(lap(t.main, s - k.s));
    if (k.y - t.paths[k.path].height(k.s, k.lat) < 1.6) {
      if (!this.solo && onMain) t.boxes.forEach((b, i) => {
        if (this.boxes[i] > 0 || far(b.s) > 1.7 || Math.abs(b.lat - k.lat) > 1.7) return;
        this.boxes[i] = BOX_BACK; this.events.push({ t: 'box', k: k.id, i });
        if (!k.item && k.roll <= 0 && k.finish === 0) k.roll = k.human ? 1.1 : 1.4;
      });
      const reach = k.star > 0 ? 2.6 : 1.75;
      t.coins.forEach((c, i) => {
        if (this.coins[i] > 0 || c.path !== k.path || (onMain ? far(c.s) : Math.abs(c.s - k.s)) > reach || Math.abs(c.lat - k.lat) > reach) return;
        this.coins[i] = COIN_BACK; if (k.coins < MAX_COINS) k.coins++;
        this.events.push({ t: 'coin', k: k.id, i });
      });
      if (k.air === 0) for (const p of t.pads) if (p.path === k.path && far(p.s) < 2.6 && Math.abs(p.lat - k.lat) < 2.6) { if (k.boost < 0.6) this.events.push({ t: 'pad', k: k.id }); turbo(k, 0.8, 1.32); }
    }
    if (k.roll > 0 && (k.roll -= dt) <= 0) { k.roll = 0; this.give(k); }
    if (d.use) { d.use = false; if (k.item && k.roll <= 0 && k.spin <= 0 && k.rocket <= 0) this.use(k, d.back); }
  }

  give(k: Kart, item?: ItemId) {
    const lead = this.order[0].prog - k.prog, n = this.karts.length, r = n > 1 ? clamp((k.place - 1) / (n - 1) * 0.65 + clamp(lead / 220) * 0.35) : 0;
    const pick = item ?? this.rng.weighted(ITEM_IDS, (i) => { const [a, b, c] = ITEMS[i].odds; return r < 0.5 ? lerp(a, b, r * 2) : lerp(b, c, r * 2 - 1); });
    k.item = pick; k.count = (ITEMS[pick].most ?? 1) > 1 && this.rng.chance(r * 0.75) ? 3 : 1;
    this.events.push({ t: 'got', k: k.id, item: pick });
  }

  private use(k: Kart, back: boolean) {
    const item = k.item!;
    if (--k.count <= 0) { k.item = null; k.count = 0; }
    this.events.push({ t: 'use', k: k.id, item, x: k.x, y: k.y, z: k.z });
    switch (item) {
      case 'keks': turbo(k, 1.25, 1.42); break;
      case 'knaeuel': this.launch(k, 'knaeuel', back ? -1 : 1); break;
      case 'biene': this.launch(k, 'biene', 1); break;
      case 'marmelade': this.launch(k, 'marmelade', back ? 1 : -1); break;
      case 'blase': k.shield = 14; break;
      case 'stern': k.star = 6.5; k.spin = 0; k.small = 0; break;
      case 'karotte': k.rocket = 2.4 + clamp((this.order[0].prog - k.prog) / 200) * 2.2; k.spin = 0; k.small = 0; k.drift = 0; break;
      case 'wolke': for (const o of this.karts) if (o.prog > k.prog && o !== k && o.finish === 0 && this.hurt(o, k.id, 'wolke')) { o.small = 3 + 2 * clamp((o.prog - k.prog) / 200); } break;
      case 'troete':
        for (const o of this.karts) if (o !== k && Math.hypot(o.x - k.x, o.z - k.z) < 9 && Math.abs(o.y - k.y) < 4 && this.hurt(o, k.id, 'troete')) { const d = Math.hypot(o.x - k.x, o.z - k.z) || 1; o.kx += ((o.x - k.x) / d) * 16; o.kz += ((o.z - k.z) / d) * 16; }
        this.ents = this.ents.filter((e) => { const gone = e.own !== k.id && Math.hypot(e.x - k.x, e.z - k.z) < 14; if (gone) this.poof(e); return !gone; });
        break;
    }
  }

  private launch(k: Kart, kind: Ent['kind'], way: 1 | -1) {
    const a = wrap(k.a + (way < 0 ? Math.PI : 0)), f = 2.4, ahead = this.order[k.place - 2];
    const lob = kind === 'marmelade' && way > 0;
    this.ents.push({ id: this.next++, kind, a, v: kind === 'marmelade' ? (lob ? k.v + 15 : 0) : kind === 'biene' ? this.base * 1.55 : this.base * 1.6, vy: lob ? 11 : 0, x: k.x + Math.sin(a) * f, z: k.z + Math.cos(a) * f, y: k.y + (lob ? 1 : 0), path: k.path, s: k.s, lat: k.lat, own: k.id, age: 0, hits: 0, target: kind === 'biene' && ahead ? ahead.id : -1 });
    // Old puddles dry up before they pave the road.
    const glue = this.ents.filter((e) => e.kind === 'marmelade'); if (glue.length > 14) this.ents.splice(this.ents.indexOf(glue[0]), 1);
  }

  /** Returns whether it did any harm. */
  hurt(k: Kart, by: number, what: string) {
    if (k.star > 0 || k.rocket > 0 || k.safe > 0 || k.rescue > 0) return false;
    if (k.shield > 0) { k.shield = 0; k.safe = 0.8; this.events.push({ t: 'pop', k: k.id }); return false; }
    k.spin = what === 'wolke' ? 0.55 : what === 'walker' ? 0.7 : 1.05; k.safe = k.spin + 1.6; k.boost = 0; k.drift = 0; k.charge = 0; k.trick = false;
    k.v *= 0.45; k.coins = Math.max(0, k.coins - (what === 'wolke' ? 1 : 3));
    this.events.push({ t: 'hit', k: k.id, by, what });
    return true;
  }
  private poof(e: { x: number; y: number; z: number; kind: string }) { this.events.push({ t: 'poof', x: e.x, y: e.y + 0.5, z: e.z, what: e.kind }); }

  private moveEnts(dt: number) {
    const t = this.track, main = t.main;
    this.ents = this.ents.filter((e) => {
      e.age += dt;
      if (e.kind === 'biene') {
        const o = this.karts[e.target], gap = o ? o.prog - this.progOf(e) : 0;
        if (!o || o.finish > 0 || e.age > 9) { this.poof(e); return false; }
        const dx = o.x - e.x, dz = o.z - e.z, d = Math.hypot(dx, dz);
        let tx = o.x, tz = o.z;
        if (d > 16 || Math.abs(gap) > 40) { const q = main.place(main.wrapS(toMain(t, e.path, e.s) + 9), main.sample(main.line, e.s) * 0.6); tx = q.x; tz = q.z; }
        const turn = wrap(Math.atan2(tx - e.x, tz - e.z) - e.a); e.a = wrap(e.a + clamp(turn, -5.5 * dt, 5.5 * dt));
        e.v = Math.max(this.base * 1.45, d < 16 ? o.v * 1.22 : 0);
        this.follow(e, dt); e.y = lerp(e.y, Math.max(ground(t.paths[e.path], e.s, 0), main.sample(main.y, toMain(t, e.path, e.s))) + 1.3, 0.2);
      } else if (e.kind === 'knaeuel') {
        this.follow(e, dt);
        const p = t.paths[e.path], edge = p.sample(p.half, e.s) + p.sample(p.shoulder, e.s) - 0.6;
        if (Math.abs(e.lat) > edge && !(p.flag(e.s) & OPEN)) { e.a = wrap(2 * p.heading(e.s) - e.a); const q = p.place(e.s, Math.sign(e.lat) * edge); e.x = q.x; e.z = q.z; if (++e.hits > 4) { this.poof(e); return false; } this.events.push({ t: 'poof', x: e.x, y: e.y + 0.4, z: e.z, what: 'bounce' }); }
        const g = ground(p, e.s, e.lat); e.vy -= 28 * dt; e.y += e.vy * dt; if (e.y < g && g - e.y < 4) { e.y = g; e.vy = 0; }
        if (e.y < p.sample(p.y, e.s) - 8 || e.age > 7) { this.poof(e); return false; }
      } else if (e.v > 0) {
        this.follow(e, dt); e.vy -= 26 * dt; e.y += e.vy * dt;
        const g = ground(t.paths[e.path], e.s, e.lat);
        if (e.y <= g) { e.y = g; e.v = 0; this.poof(e); }
        if (e.y < -60) return false;
      } else if (e.age > 45 || t.paths[e.path].flag(e.s) & GAP) return false;
      for (const k of this.karts) {
        if (k.id === e.own && e.age < 0.6) continue;
        if (k.rescue > 0 || (k.x - e.x) ** 2 + (k.z - e.z) ** 2 > (k.star > 0 || k.rocket > 0 ? 5 : 2.9) || Math.abs(k.y - e.y) > 2.2) continue;
        this.hurt(k, e.own, e.kind); this.poof(e);
        return false;
      }
      return true;
    });
  }
  private progOf(e: Ent) { const o = this.karts[e.target], s = toMain(this.track, e.path, e.s), os = toMain(this.track, o.path, o.s); return o.prog + lap(this.track.main, s - os); }
  private follow(e: Ent, dt: number) {
    const t = this.track;
    e.x += Math.sin(e.a) * e.v * dt; e.z += Math.cos(e.a) * e.v * dt;
    const main = t.main;
    main.project(e.x, e.z, toMain(t, e.path, e.s), near);
    let path = 0, s = near.s, lat = near.lat;
    if (Math.abs(lat) > main.sample(main.half, s)) for (let i = 1; i < t.paths.length; i++) {
      const p = t.paths[i], u = s < p.from - 40 ? s + main.len : s;
      if (u < p.from - 10 || u > p.to + 10) continue;
      p.project(e.x, e.z, clamp((u - p.from) / (p.to - p.from)) * p.len, near);
      if (Math.abs(near.lat) < p.sample(p.half, near.s) + 1) { path = i; s = near.s; lat = near.lat; }
    }
    e.path = path; e.s = s; e.lat = lat;
  }

  /** Where a walker is right now, sideways, and where it looks. */
  walker(i: number, time = this.time) { const c = this.track.critters[i], a = time * c.speed + i * 1.7; return { lat: Math.sin(a) * c.reach, dir: Math.sign(Math.cos(a)) }; }
  private walkers(_dt: number) {
    this.track.critters.forEach((c, i) => {
      if (this.critters[i] > 0) return;
      const { lat } = this.walker(i);
      for (const k of this.karts) if (k.path === 0 && k.air < 0.12 && k.rescue <= 0 && Math.abs(lap(this.track.main, c.s - k.s)) < 1.7 && Math.abs(lat - k.lat) < 1.7) {
        if (k.safe > 0 && k.star <= 0) continue;
        this.critters[i] = 5;
        this.hurt(k, -1, 'walker');
        const p = this.track.main.place(c.s, lat); this.poof({ ...p, kind: 'walker' });
      }
    });
  }

  private bumpKarts() {
    const list = this.karts;
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      if (a.rescue > 0 || b.rescue > 0) continue;
      const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz;
      if (d2 > 4 || d2 < 1e-6 || Math.abs(a.y - b.y) > 1.8) continue;
      const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, over = 2 - d;
      const heavy = (k: Kart) => (k.star > 0 || k.rocket > 0 ? 20 : k.small > 0 ? 0.5 : (k.big ? 4 : 2) + mixStats(k.racer, k.body).wucht), wa = heavy(a), wb = heavy(b), fa = wb / (wa + wb), fb = 1 - fa;
      a.x -= nx * over * fa; a.z -= nz * over * fa; b.x += nx * over * fb; b.z += nz * over * fb;
      const closing = (Math.sin(a.a) * a.v - Math.sin(b.a) * b.v) * nx + (Math.cos(a.a) * a.v - Math.cos(b.a) * b.v) * nz, push = 3 + Math.max(0, closing) * 0.55;
      a.kx -= nx * push * fa; a.kz -= nz * push * fa; b.kx += nx * push * fb; b.kz += nz * push * fb;
      if (push > 4) this.events.push({ t: 'knock', k: a.id, o: b.id, n: push });
      const wild = (k: Kart) => k.star > 0 || k.rocket > 0;
      if (wild(a) && !wild(b)) this.hurt(b, a.id, 'stern'); else if (wild(b) && !wild(a)) this.hurt(a, b.id, 'stern');
    }
  }

  /** Right behind somebody the air is calm. A second of it gives a push. */
  private drafts(dt: number) {
    for (const k of this.karts) {
      const f = this.karts.some((o) => { if (o === k || k.v < this.base * 0.7) return false; const dx = o.x - k.x, dz = o.z - k.z, along = dx * Math.sin(k.a) + dz * Math.cos(k.a), side = Math.abs(dx * Math.cos(k.a) - dz * Math.sin(k.a)); return along > 2 && along < 13 && side < 1.3 && Math.abs(o.y - k.y) < 2; });
      k.draft = f && k.boost <= 0 ? k.draft + dt : Math.max(0, k.draft - dt * 2);
      if (k.draft > 1.1) { k.draft = 0; turbo(k, 0.8, 1.2); this.events.push({ t: 'draft', k: k.id }); }
    }
  }
}

/** Seven rivals out of everybody the player did not take, spread from slow to fast. */
export function rivals(racer: RacerId, cls: ClassId, rng: Rng, other?: RacerId) {
  const [lo, hi] = CLASSES[cls].skill, crew = rng.shuffle(RACER_IDS.filter((r) => r !== racer && r !== other)).slice(0, 7);
  return crew.map((r, i) => ({ racer: r, body: rng.pick(BODY_IDS), skill: lerp(hi, lo, i / (crew.length - 1)) }));
}
