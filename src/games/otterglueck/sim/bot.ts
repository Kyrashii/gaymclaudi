/** A player made of rules. Tests use it to see whether the numbers add up, the debug mode to watch the game play. */
import { Rng, clamp } from '@kit/math';
import { FRESH, Progress, type Data } from '../progress';
import { GUARDIANS, ISLANDS, REGIONS, bodyPx, creature, harborOf, island, type Creature, type GearId, type PersonId, type RegionId } from './data';
import { Deep, pool, type Spot, type SpotKind } from './deep';
import { goalSpot, homeOf, type Quest } from './quests';
import { DAY, hourOf, isDusk, isNight, rainAt } from './sea';

export interface Skill { react: number; lean: number; careful: number }
export const SKILLS = { neu: { react: 0.55, lean: 0.45, careful: 0.97 }, geuebt: { react: 0.32, lean: 0.85, careful: 0.9 } } satisfies Record<string, Skill>;

/** One thumb on one bait. */
export class Angler {
  stick = { x: 0, y: 0 }; held = false; private wait = 0; private seen = ''; private leans = true; private t = 0; private stuck = 0; private last = -1; private easing = false; private hot = 0;
  constructor(private skill: Skill, private rng = new Rng(), private want: (id: string) => number = () => 1) {}
  step(d: Deep, dt: number) {
    const { stick, skill } = this; this.t += dt; stick.x = stick.y = 0; this.held = false;
    if (d.phase === 'sink') {
      if (d.biting) { if ((this.wait += dt) > skill.react) { d.strike(); this.wait = 0; } return; } this.wait = 0;
      const can = d.fish.filter((f) => f.mood !== 'flee' && f.mood !== 'gone' && f.cool <= 0 && f.y < d.reach + 8);
      if (d.chest && !d.chest.taken && d.chest.y <= d.reach + 12) return void this.go(d, d.chest.x, d.chest.y - 4, 1);
      const f = can.sort((a, b) => this.cost(a, d) - this.cost(b, d))[0]; if (!f) return void (this.stuck += dt);
      if (f.id !== this.last) { this.last = f.id; this.stuck = 0; } this.stuck += dt; if (this.stuck > 14) f.cool = 6;
      if (f.mood === 'curious' || f.mood === 'nibble') return;
      const x = f.x + f.dir * bodyPx(f.c) * 0.425, n = Math.hypot(x - d.hook.x, f.y - d.hook.y);
      if (f.c.temper === 'scheu' && n < 50) return; if (f.c.temper === 'verspielt' && n < 50) { stick.x = Math.sin(this.t * 7); return; }
      this.go(d, x, f.c.ground ? f.y - 5 : f.y, f.c.temper === 'scheu' && n < 90 ? 0.4 : 1); return;
    }
    const f = d.phase === 'fight' ? d.fight : null; if (!f) return;
    const now = `${f.phase === 'rush' ? 'warn' : f.phase}${f.dir}`; if (now !== this.seen) { this.seen = now; this.wait = 0; this.leans = this.rng.chance(skill.lean); } this.wait += dt;
    const awake = this.wait > skill.react * 0.7, danger = f.phase === 'warn' || f.phase === 'rush';
    if (danger && awake && this.leans) stick.x = -f.dir;
    // Lets go above the line and only pulls again once it has calmed down.
    this.hot = f.tension > skill.careful ? this.hot + dt : 0; if (this.hot > skill.react) this.easing = true; if (f.tension < 0.62) this.easing = false; this.held = !this.easing && !(danger && awake && f.dir === 0 && f.tension > 0.6);
  }
  private cost(f: Deep['fish'][number], d: Deep) { return Math.hypot(f.x - d.hook.x, f.y - d.hook.y) / this.want(f.c.id) - (f.id === this.last ? 30 : 0); }
  private go(d: Deep, x: number, y: number, v: number) { const dx = x - d.hook.x, dy = y - d.hook.y, l = Math.hypot(dx, dy) || 1, k = clamp(l / 14) * v; this.stick.x = (dx / l) * k; this.stick.y = (dy / l) * k; }
}

/** Plays the whole story on paper water: real fishing and real prices, sailing as distance over speed. */
export class Captain {
  readonly p: Progress; seconds = 0; caught = 0; lost = 0; log: { quest: string; at: number; pearls: number }[] = []; private at = { x: 0, y: 0 }; private region: RegionId = 'heimat'; private n = 0; readonly fails: Record<string, number> = {}; readonly fights: Record<string, { n: number; s: number; perfect: number }> = {};
  constructor(private skill: Skill, seed = 1) { const data = structuredClone(FRESH) as Data; this.rng = new Rng(seed); this.p = new Progress({ data, write() {}, reset() {} }); }
  private rng: Rng;
  private pass(s: number) { this.seconds += s; this.p.data.sea.clock += s / DAY; }
  private sail(to: { x: number; y: number }) { const d = Math.hypot(to.x - this.at.x, to.y - this.at.y); this.pass((d * 1.15) / (this.p.gear('segel') * 0.95) + 2); this.at = { x: to.x, y: to.y }; }
  private talkAll(ids: PersonId[]) { for (let again = true; again; ) { again = false; for (const who of ids) { const t = this.p.talk(who, this.region); if (!t) continue; this.pass(9); again = true; if (t.part === 'start') this.p.accept(t.quest); else { this.p.finish(t.quest); this.log.push({ quest: t.quest.id, at: this.seconds, pearls: this.p.data.pearls }); } } } }
  private dock(id: string) {
    const i = island(id); this.region = i.region; this.sail(i); this.pass(6); if (this.p.land(id)) this.p.earn(this.p.noteGift(id));
    if (i.harbor && this.p.data.bucket.length) { this.p.checkIn(); this.pass(5); } if (i.harbor) this.p.takeTips();
    this.talkAll([...(i.who ? [i.who] : []), ...(i.harbor ? (['kropf', 'flint'] as PersonId[]) : [])]); if (i.harbor) this.shop();
  }
  private shop() {
    // The line first, then whatever is cheapest: that is how people shop.
    const order: GearId[] = ['schnur', 'rute', 'spule', 'eimer', 'segel', 'laterne', 'anhaenger'], line = this.p.gear('schnur'), { deep } = REGIONS[this.region];
    for (;;) { const c = order.map((id) => ({ id, c: this.p.cost(id) ?? Infinity })).map((o) => ({ ...o, w: o.c * (o.id === 'schnur' && line < deep ? 0.3 : o.id === 'rute' ? 0.7 : o.id === 'anhaenger' || o.id === 'laterne' ? 1.6 : 1) })).sort((a, b) => a.w - b.w)[0]; if (!c || c.c > this.p.data.pearls || !this.p.upgrade(c.id)) return; this.pass(3); }
  }
  private hour() { const h = hourOf(this.p.data.sea.clock), star = this.region === 'stern'; return { night: star || isNight(h), dusk: !star && isDusk(h), rain: rainAt(this.p.data.sea.clock) }; }
  /** Sleeps in the harbour until the creature is up. */
  private awake(c: Creature) { for (let k = 0; k < 60; k++) { const h = this.hour(); if (c.region === 'stern' || c.when === 'immer' || (c.when === 'tag' && !h.night) || (c.when === 'nacht' && h.night) || (c.when === 'daemmer' && h.dusk) || (c.when === 'regen' && h.rain)) return; this.p.data.sea.clock += 1 / 12; if (k % 6 === 0) this.pass(5); } }
  /** One place, until it is fished out or the tub is full. */
  fish(kind: SpotKind, want: (id: string) => number, stop: () => boolean) {
    const { p, rng, region } = this, R = REGIONS[region], depth = kind === 'waechter' ? { heimat: 29, koralle: 43, nebel: 58, eis: 77, glut: 97, stern: 120 }[region] : Math.round(rng.range(R.shallow, R.deep)), spot: Spot = { key: String(this.n++), region, kind, depth, seed: rng.int(1, 1e9), charge: 5 };
    if (kind !== 'waechter') this.sail({ x: this.at.x + rng.range(-1, 1) * 170, y: this.at.y + rng.range(-1, 1) * 170 });
    if (!pool(spot, this.hour(), p.kit).length) return;
    const boss = GUARDIANS[region], d = new Deep(spot, { ...p.kit, tries: p.data.tries[boss] }, this.hour(), p.wanted), a = new Angler(this.skill, rng, want), dt = 1 / 30; let t = 0;
    for (; t < 260; t += dt) {
      a.step(d, dt); d.step(dt, a.stick, a.held);
      for (const e of d.events) { if (e.t === 'pearl') p.earn(e.worth); if (e.t === 'lost') { this.lost++; const id = this.lastHook; this.fails[id] = (this.fails[id] ?? 0) + 1; } if (e.t === 'hook') this.lastHook = e.fish.c.id; if (e.t === 'landed' && e.catch) { const c = creature(e.catch.id), f = (this.fights[`${c.region}${c.rarity}`] ??= { n: 0, s: 0, perfect: 0 }); f.n++; f.s += d.fight!.time; f.perfect += Number(e.catch.perfect); } } const ended = d.events.some((e) => e.t === 'end'); d.events = [];
      if (d.phase === 'leap' && d.t > 1.3) { t += 2.5; if (d.result) { this.caught++; p.note(d.result); } else { p.data.chests++; p.earn(Math.round(R.worth * 55)); break; } if (stop() || p.full || spot.charge <= 0) break; d.again(); }
      else if (ended) { if (kind === 'waechter') { if (this.lastHook === boss) p.data.tries[boss] = (p.data.tries[boss] ?? 0) + 1; break; } d.again(); }
    }
    this.pass(t);
  }
  private lastHook = '';
  private toward(q: Quest) {
    const { p } = this, g = q.goal, r = 'r' in g ? g.r : g.t === 'caught' || g.t === 'trophy' ? creature(g.id).region : this.region;
    if (r !== this.region && p.reached(r)) this.dock(harborOf(r).id);
    if (g.t === 'land') return this.dock(g.id);
    if (g.t === 'islands') { const i = ISLANDS.find((o) => o.region === g.r && !p.data.islands.includes(o.id)); if (i) this.dock(i.id); return; }
    const before = p.have(g), ready = () => p.ready(q);
    if (g.t === 'guardian') { const s = goalSpot(g)!; this.sail(s); this.fish('waechter', (id) => (id === GUARDIANS[g.r] ? 9 : 0.01), ready); }
    else if (g.t === 'chests') this.fish('glitzer', () => 1, ready);
    else if (g.t === 'caught' || g.t === 'trophy') { this.awake(creature(g.id)); this.fish('schwarm', (id) => (id === g.id ? 5 : 1), ready); }
    else if (g.t === 'species') { if (this.rng.chance(0.3)) this.p.data.sea.clock += 0.4; this.fish(this.rng.chance(0.3) ? 'blasen' : 'schwarm', (id) => (p.data.log[id] ? 1 : 4), ready); }
    else this.fish(this.rng.chance(0.2) ? 'glitzer' : 'schwarm', () => 1, ready);
    if (p.full || p.have(g) > before || this.rng.chance(0.25)) this.dock(harborOf(this.region).id);
  }
  /** Returns true when the story is over. */
  play(hours: number) {
    this.talkAll(['walburga']);
    for (let turns = 0; !this.p.ended && this.seconds < hours * 3600 && turns < 4000; turns++) {
      const q = this.p.story!; if (!this.p.data.open.includes(q.id) || this.p.ready(q)) this.dock(homeOf(q).id); else this.toward(q);
    }
    return this.p.ended;
  }
}
