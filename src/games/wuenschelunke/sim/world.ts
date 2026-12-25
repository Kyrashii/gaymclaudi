import { world } from '../data/rooms';
import { newBoss, sharp, shut, stepBoss, BOSSES, type Boss } from './bosses';
import { CHARGE, HALF, QUAK_R, REACH, newHero, pricked, stepHero, tall, Terrain, type Hero, type HeroEvent, type Pad, type Skills } from './hero';
import { guarded, hidden, KINDS, spawn, stepFoe, touches, type Foe } from './foes';
import { CH, CW, Cell, T, type Item, type Room } from './room';
import { outside } from './solver';
import { lostIn, type LostSpot } from './lost';
import { folkOf, maxHp, need, skillsOf, type State, type Tad } from './state';
import { WORLD_W } from '../data/rooms';

export interface Shot { kind: string; x: number; y: number; vx: number; vy: number; r: number; life: number; age: number; g?: number; /** A tongue pops it. */ soft?: boolean; wave?: boolean; /** Flies through walls. */ ghost?: boolean; bounce?: boolean; wait?: number }
export interface Coin { x: number; y: number; vx: number; vy: number; n: number; age: number; rest: boolean; heart?: boolean }
export interface Jet { x: number; y: number; wait: number; age: number }
export type EvName = HeroEvent | 'hop' | 'spore' | 'pop' | 'spit' | 'flap' | 'blow' | 'quiek' | 'steam' | 'snap' | 'dive' | 'dig' | 'bossjump' | 'bossland' | 'bosscast' | 'splashbig' | 'dizzy' | 'orb' | 'dark' | 'glint' | 'suck' | 'peck' | 'clack' | 'wings' | 'gust'
  | 'hit' | 'clank' | 'gulp' | 'burst' | 'ouch' | 'thorn' | 'dead' | 'back' | 'coin' | 'heal' | 'funke' | 'pot' | 'item' | 'room' | 'rest' | 'bosswake' | 'bosshit' | 'bossdown' | 'bossend' | 'jet' | 'bucket' | 'popped' | 'lost';
export interface Ev { t: EvName; x: number; y: number; n?: number; kind?: string; item?: Item; tiles?: number[] }
export type Near = { t: 'lily' | 'bucket' | 'folk' | 'sign'; n: number; x: number; y: number };

export class World {
  room!: Room; /** Who is here today. */ folk: Room['folk'] = []; /** Something big from above that lies in this room. */ lost: LostSpot | null = null; terrain!: Terrain; hero: Hero; skills: Skills;
  foes: Foe[] = []; shots: Shot[] = []; coins: Coin[] = []; jets: Jet[] = []; boss: Boss | null = null; pots: { x: number; y: number; id: string }[] = [];
  events: Ev[] = []; time = 0; inv = 0; lashId = 0; dead = 0; quakT = 9; freeze = 0;
  /** Foes and pots that are gone until the next rest. */
  gone = new Set<string>(); private hitstun = 0; private safe = { x: 0, y: 0 }; private safeT = 0; private seed = 1; thornT = 0;
  constructor(public s: State, seed = 1) {
    this.seed = seed; this.skills = skillsOf(s); this.hero = newHero(0, 0);
    const rooms = world(s.mirror).rooms, at = s.here && rooms.get(s.here.room);
    if (at) this.enter(at, newHero(s.here!.x, s.here!.y)); else if (!s.seen.length) { const r = rooms.get('g1')!; this.enter(r, newHero(r.start!.x, r.start!.y)); } else this.wake();
    s.hp = Math.min(Math.max(1, s.hp), maxHp(s));
  }
  get tough() { return this.s.mirror ? 1.5 : 1; }
  rnd() { this.seed = (this.seed * 48271) % 2147483647; return this.seed / 2147483647; }
  say(t: EvName, x = this.hero.x, y = this.hero.y, more: Partial<Ev> = {}) { this.events.push({ t, x, y, ...more }); }
  shoot(s: Omit<Shot, 'age'>) { if (this.shots.length < 90) this.shots.push({ ...s, age: 0 }); }
  jet(x: number, y: number, wait: number) { this.jets.push({ x, y, wait, age: 0 }); }
  strike(x: number, y: number, r: number) { if (Math.hypot(this.hero.x - x, this.hero.y - 9 - y) < r + 6) this.hurt(BOSSES[this.boss?.kind ?? 'storch'].hurts, x); }
  has(t: Tad) { return this.s.wear.includes(t); }

  /* ------------------------------------------------------------ rooms */
  enter(r: Room, h: Hero) {
    const s = this.s, broken = s.broken[r.id];
    this.room = r; this.folk = folkOf(r, s); this.lost = lostIn(r, s.mirror); this.hero = h; this.shots = []; this.coins = []; this.jets = [];
    let cells = r.cells;
    if (broken?.length) { cells = cells.slice(); const wet = (i: number) => [i - 1, i + 1, i - r.w].some((j) => r.cells[j] === Cell.Water); for (const i of broken) cells[i] = wet(i) ? Cell.Water : Cell.Air; }
    this.terrain = new Terrain(r, cells, this.skills.glow);
    const dead = (id: string) => this.gone.has(id);
    this.foes = r.foes.map((f, i) => spawn(f.kind, f.x, f.y, `${r.id}/f${i}`, this.tough)).filter((f) => !dead(f.id));
    this.pots = r.pots.map((p, i) => ({ ...p, id: `${r.id}/p${i}` })).filter((p) => !dead(p.id));
    this.boss = r.boss && !s.bosses.includes(r.boss.kind) ? newBoss(r.boss.kind, r.boss.x, r.boss.kind === 'quietsch' ? 11 * T + 6 : r.boss.y, this.tough) : null;
    this.safe = { x: h.x, y: h.y }; this.safeT = 0; this.thornT = 0;
    if (r.buckets.length && !s.buckets.includes(r.id)) s.buckets.push(r.id);
    this.look(); this.say('room');
  }
  private look() { const r = this.room, cx = r.cx + Math.max(0, Math.min(r.cw - 1, Math.floor(this.hero.x / (CW * T)))), cy = r.cy + Math.max(0, Math.min(r.ch - 1, Math.floor((this.hero.y - 4) / (CH * T)))), i = cy * WORLD_W + cx; if (!this.s.seen.includes(i)) this.s.seen.push(i); }
  private leave(side: 'l' | 'r' | 'u' | 'd') {
    const { room: r, hero: h } = this, wx = r.cx * CW * T + h.x, wy = r.cy * CH * T + h.y, cx = side === 'l' ? r.cx - 1 : side === 'r' ? r.cx + r.cw : Math.floor(wx / (CW * T)), cy = side === 'u' ? r.cy - 1 : side === 'd' ? r.cy + r.ch : Math.floor((wy - 9) / (CH * T)), n = cx < 0 || cy < 0 || cx >= WORLD_W ? null : world(this.s.mirror).map[cy * WORLD_W + cx];
    if (!n) { h.x = Math.max(2, Math.min(r.w * T - 2, h.x)); h.y = Math.max(20, Math.min(r.h * T, h.y)); return; }
    h.x = wx - n.cx * CW * T; h.y = wy - n.cy * CH * T; h.left = -1; h.zip = -1;
    if (side === 'l') h.x -= 7; else if (side === 'r') h.x += 7; else if (side === 'u') { h.vy = -330; h.rising = false; h.y = n.h * T + 4; h.fling = 0.3; } else { h.y = 20; h.vy = Math.min(h.vy, 200); h.pound = false; }
    this.enter(n, h);
  }
  /** Wakes up on the last lily. */
  wake() {
    const s = this.s, r = world(s.mirror).rooms.get(s.lily.room) ?? world(s.mirror).rooms.get('g3')!, l = r.lilies[s.lily.n] ?? r.lilies[0];
    this.gone.clear(); s.hp = maxHp(s); this.dead = 0; this.inv = 1.2; this.enter(r, newHero(l.x, l.y));
  }
  rest(n: number) { const s = this.s; s.lily = { room: this.room.id, n }; s.hp = maxHp(s); this.gone.clear(); this.say('rest', this.room.lilies[n].x, this.room.lilies[n].y); }
  ride(id: string) { const r = world(this.s.mirror).rooms.get(id)!, b = r.buckets[0]; this.gone.clear(); this.enter(r, newHero(b.x, b.y)); this.say('bucket', b.x, b.y); }
  get near(): Near | null {
    const h = this.hero, r = this.room; if (!h.ground || this.dead || this.boss?.awake) return null;
    let best: Near | null = null, q = 24;
    const look = (t: Near['t'], list: { x: number; y: number }[], reach = 24) => list.forEach((p, n) => { const d = Math.abs(p.x - h.x); if (d < Math.min(q, reach) && Math.abs(p.y - h.y) < 20) { q = d; best = { t, n, x: p.x, y: p.y }; } });
    look('folk', this.folk); look('lily', r.lilies, 16); look('bucket', r.buckets, 18); look('sign', r.signs, 18);
    return best;
  }

  /* ------------------------------------------------------------ hearts */
  hurt(n: number, from: number, thorn = false) {
    const s = this.s, h = this.hero;
    if ((this.inv > 0 && !thorn) || this.dead) return false;
    s.hp -= n + (s.mirror ? 1 : 0); this.inv = 1.25; this.say(thorn ? 'thorn' : 'ouch');
    if (h.zip >= 0) { h.zip = -1; h.left = -1; }
    if (s.hp <= 0) { s.hp = 0; this.dead = 0.001; s.falls++; this.say('dead'); return true; }
    if (!thorn) { h.vx = (h.x < from ? -1 : 1) * 150; h.vy = -170; h.lock = 0.2; h.pound = false; h.ground = false; h.rising = false; h.charge = 0; }
    return true;
  }
  private funke() {
    const s = this.s; s.funken = Math.min(need(s), s.funken + 1);
    if (s.funken >= need(s) && s.hp < maxHp(s)) { s.funken = 0; s.hp++; this.say('heal'); } else this.say('funke');
  }
  pay(x: number, y: number, n: number) {
    if (this.has('kuller')) n = Math.ceil(n * 1.6);
    while (n > 0) { const v = n >= 10 ? 5 : 1; n -= v; this.coins.push({ x, y, vx: (this.rnd() - 0.5) * 130, vy: -90 - this.rnd() * 110, n: v, age: 0, rest: false }); }
  }
  /** Tongue, croak or stone belly meet a foe. */
  private strikeFoe(f: Foe, dmg: number, from: number, way: 'zunge' | 'quak' | 'bauch') {
    const k = KINDS[f.kind];
    if (way === 'zunge' && guarded(f, from)) { this.say('clank', f.x, f.y - k.h / 2); f.hurt = 0.05; return false; }
    f.hp -= dmg; f.hurt = 0.16; if (way === 'quak') f.stun = 1.6;
    if (!k.heavy) { f.vx = Math.sign(f.x - from || 1) * (k.air ? 95 : 70); if (!k.air) f.vy = -70; }
    if (f.hp > 0) { this.say('hit', f.x, f.y - k.h / 2, { kind: f.kind }); return true; }
    this.gone.add(f.id); this.foes = this.foes.filter((q) => q !== f); this.s.licked++;
    this.say(way === 'zunge' && !k.heavy ? 'gulp' : 'burst', f.x, f.y - k.h / 2, { kind: f.kind });
    this.pay(f.x, f.y - k.h / 2, k.coins + Math.floor(this.rnd() * 2)); this.funke();
    return true;
  }
  private strikeBoss(dmg: number, way: 'zunge' | 'quak' | 'bauch') {
    const b = this.boss!;
    if (b.dead) return false;
    if (shut(b)) {
      // A croak rolls shells onto their backs.
      if (way === 'quak' && (b.kind === 'krabbe' || b.kind === 'schnecke') && b.awake) { b.mood = 'pause'; b.t = 0; b.vx = 0; b.stun = 2.4; this.say('dizzy', b.x, b.y - BOSSES[b.kind].h); }
      else { if (b.awake) this.say('clank', b.x, b.y - 16); return b.kind !== 'maulwurf'; }
    }
    b.hp -= dmg; b.hurt = 0.14; this.say('bosshit', b.x, b.y - BOSSES[b.kind].h / 2);
    if (b.hp <= 0) { b.hp = 0; b.dead = 0.001; this.shots = []; this.jets = []; this.s.bosses.push(b.kind); this.say('bossdown', b.x, b.y - BOSSES[b.kind].h / 2, { kind: b.kind }); }
    return true;
  }
  private box(b: Boss) { const k = BOSSES[b.kind]; return { x0: b.x - k.w, x1: b.x + k.w, y0: b.y - k.h, y1: b.y }; }

  private break(tiles: number[]) { if (tiles.length) (this.s.broken[this.room.id] ??= []).push(...tiles); }

  /* ------------------------------------------------------------ one step */
  step(dt: number, pad: Pad) {
    const { s, hero: h, terrain: t, room: r } = this;
    if (this.freeze > 0) { this.freeze -= dt; return; }
    this.time += dt; s.time += dt; this.inv -= dt; this.quakT += dt;
    if (this.dead) { this.dead += dt; if (this.dead > 1.5) { this.wake(); this.say('back'); } return; }
    if (this.thornT > 0) { this.thornT -= dt; if (this.thornT <= 0) { Object.assign(h, newHero(this.safe.x, this.safe.y), { face: h.face, jumpWas: true, tongueWas: true }); this.say('back'); } return; }

    const reach = REACH * (this.has('schlacks') ? 1.4 : 1), mouth = h.y - 10;
    const zone = (lx: number, ly: number) => lx ? { x0: lx > 0 ? h.x - 4 : h.x - reach, x1: lx > 0 ? h.x + reach : h.x + 4, y0: h.y - 20, y1: h.y - 1 } : ly < 0 ? { x0: h.x - 11, x1: h.x + 11, y0: h.y - 16 - reach, y1: h.y - 8 } : { x0: h.x - 11, x1: h.x + 11, y0: h.y - 8, y1: h.y + reach * 0.62 };
    const meets = (z: { x0: number; x1: number; y0: number; y1: number }, x0: number, x1: number, y0: number, y1: number) => x0 < z.x1 && x1 > z.x0 && y0 < z.y1 && y1 > z.y0;
    // Whatever could be licked goes before a lantern.
    const z0 = zone(pad.y < -0.5 || (pad.y > 0.5 && !h.ground) ? 0 : h.face, pad.y < -0.5 ? -1 : 1), prey = this.foes.some((f) => !hidden(f) && meets(z0, f.x - KINDS[f.kind].w, f.x + KINDS[f.kind].w, f.y - KINDS[f.kind].h, f.y)) || (!!this.boss?.awake && (() => { const b = this.box(this.boss!); return meets(z0, b.x0, b.x1, b.y0, b.y1); })());
    const pounding = h.pound;
    stepHero(h, pad, t, this.skills, dt, (e, x = h.x, y = h.y, tiles) => {
      if (e === 'quak') { this.croak(x, y); this.break(tiles ?? []); }
      if (e === 'crack') this.break(tiles ?? []);
      if (e === 'lash') { this.lashId++; if (this.has('zack')) h.rest = 0.2; }
      if (e === 'thud') { for (const f of [...this.foes]) if (Math.abs(f.x - h.x) < 34 && Math.abs(f.y - h.y) < 22 && !hidden(f)) this.strikeFoe(f, 2 + s.pepper, h.x, 'bauch'); for (const p of [...this.pots]) if (Math.abs(p.x - h.x) < 26 && Math.abs(p.y - h.y) < 14) this.smash(p); if (this.boss && Math.abs(this.boss.x - h.x) < BOSSES[this.boss.kind].w + 14 && Math.abs(this.boss.y - h.y) < 30) this.strikeBoss(2 + s.pepper, 'bauch'); }
      this.say(e, x, y, { tiles });
      if (tiles?.length) this.say('shatter', x, y, { tiles, kind: e === 'quak' ? 'C' : 'X' });
    }, { prey, speed: this.has('flitz') ? 1.18 : 1, charge: this.has('echo') ? 0.34 : CHARGE });

    const side = outside(h, r);
    if (side) { if (this.boss?.awake && !this.boss.dead) { h.x = Math.max(8, Math.min(r.w * T - 8, h.x)); h.y = Math.min(h.y, r.h * T - 32); } else { this.leave(side); return; } }
    if (this.boss?.awake && !this.boss.dead) h.x = Math.max(12, Math.min(r.w * T - 12, h.x));

    /* tongue */
    if (h.lash > 0.05) {
      const z = zone(h.lashX, h.lashY), dmg = 1 + s.pepper;
      let bounced = false;
      for (const f of [...this.foes]) { const k = KINDS[f.kind]; if (f.lashed === this.lashId || hidden(f) || !meets(z, f.x - k.w, f.x + k.w, f.y - k.h, f.y)) continue; f.lashed = this.lashId; this.strikeFoe(f, dmg, h.x, 'zunge'); bounced = true; }
      if (this.boss?.awake && this.boss.lashed !== this.lashId) { const b = this.box(this.boss); if (meets(z, b.x0, b.x1, b.y0, b.y1)) { this.boss.lashed = this.lashId; if (this.strikeBoss(dmg, 'zunge')) bounced = true; } }
      for (const p of [...this.pots]) if (meets(z, p.x - 7, p.x + 7, p.y - 14, p.y)) this.smash(p);
      this.shots = this.shots.filter((q) => { if (q.soft && meets(z, q.x - q.r, q.x + q.r, q.y - q.r, q.y + q.r)) { this.say('popped', q.x, q.y, { kind: q.kind }); if (h.lashY > 0) bounced = true; return false; } return true; });
      if (bounced) { if (h.lashY > 0) { h.vy = -272; h.rising = false; h.bubbles = 1; h.pound = false; h.lash = 0.05; } else if (h.lashX && !h.ground) h.vx -= h.face * 40; }
    }
    if (pounding && h.pound) for (const f of [...this.foes]) if (!hidden(f) && touches(f, h.x, h.y + 6, tall(h))) this.strikeFoe(f, 3 + s.pepper, h.x, 'bauch');

    /* thorns and safe ground */
    if (pricked(h, t)) { this.hurt(1, h.x, true); if (!this.dead) this.thornT = 0.42; return; }
    if (h.ground && !h.water && (this.safeT -= dt) < 0) { const tx = Math.floor(h.x / T), ty = Math.floor((h.y - 4) / T), below = [t.at(tx - 1, ty + 1), t.at(tx, ty + 1), t.at(tx + 1, ty + 1)]; if (below.every((c) => c === Cell.Solid || c === Cell.Plank) && ![-1, 0, 1].some((q) => t.at(tx + q, ty) === Cell.Spike)) { this.safe = { x: tx * T + 8, y: h.y }; this.safeT = 0.2; } }

    /* foes */
    for (const f of [...this.foes]) {
      stepFoe(f, this, dt);
      if (f.y > r.h * T + 20) { this.foes = this.foes.filter((q) => q !== f); continue; }
      if (!hidden(f) && f.stun <= 0 && !h.pound && touches(f, h.x, h.y, tall(h)) && this.hurt(KINDS[f.kind].hurts, f.x) && this.has('igel')) this.strikeFoe(f, 2, h.x, 'quak');
    }
    this.fight(dt);
    this.fly(dt);
    this.collect(dt);
    const q = this.lost; if (q && h.ground && !s.lost.includes(q.what) && Math.abs(q.x - h.x) < 24 && Math.abs(q.y - h.y) < 20) { s.lost.push(q.what); this.say('lost', q.x, q.y - 26); this.pay(q.x, q.y - 30, 12); }
    this.look();
    s.here = { room: this.room.id, x: this.safe.x, y: this.safe.y };
  }

  private croak(x: number, y: number) {
    const dmg = (2 + this.s.pepper) * (this.has('echo') ? 2 : 1), near = (a: number, b: number, more = 0) => Math.hypot(a - x, b - y) < QUAK_R + more;
    this.quakT = 0;
    for (const f of [...this.foes]) if (near(f.x, f.y - 8, 6) && !hidden(f)) this.strikeFoe(f, dmg, x, 'quak');
    if (this.boss?.awake && near(this.boss.x, this.boss.y - BOSSES[this.boss.kind].h / 2, BOSSES[this.boss.kind].w)) this.strikeBoss(dmg, 'quak');
    for (const p of [...this.pots]) if (near(p.x, p.y - 8)) this.smash(p);
    this.shots = this.shots.filter((q) => { if (near(q.x, q.y) && q.kind !== 'welle') { this.say('popped', q.x, q.y, { kind: q.kind }); return false; } return true; });
  }
  private smash(p: { x: number; y: number; id: string }) { this.pots = this.pots.filter((q) => q !== p); this.gone.add(p.id); this.say('pot', p.x, p.y - 7); this.pay(p.x, p.y - 8, 3 + Math.floor(this.rnd() * 4)); }

  private fight(dt: number) {
    const b = this.boss, h = this.hero; if (!b) return;
    if (!b.awake) { if (Math.abs(h.x - b.x) < 118 && h.x > 24 && h.x < this.room.w * T - 24) { b.awake = true; b.mood = 'pause'; b.t = -1.1; this.say('bosswake', b.x, b.y, { kind: b.kind }); } return; }
    stepBoss(b, this, dt);
    if (b.dead) { if (b.dead > 1.8) { this.boss = null; this.pay(b.x, b.y - 20, 40); this.s.hp = maxHp(this.s); this.say('bossend', b.x, b.y, { kind: b.kind }); } return; }
    if (sharp(b)) { const q = this.box(b), fast = /kreisel|rolle|welle|dunkel/.test(b.mood), in_ = fast ? 11 : 6, low = fast ? 14 : 6; /* What charges is smaller than it looks, so that a jump clears it. */ if (h.x + HALF > q.x0 + in_ && h.x - HALF < q.x1 - in_ && h.y > q.y0 + low && h.y - tall(h) < q.y1 - 3) this.hurt(BOSSES[b.kind].hurts, b.x); }
  }

  private fly(dt: number) {
    const h = this.hero, t = this.terrain, W = this.room.w * T;
    this.shots = this.shots.filter((q) => {
      if (q.wait && (q.wait -= dt) > 0) return true;
      q.age += dt; q.vy += (q.g ?? 0) * dt; q.x += q.vx * dt; q.y += q.vy * dt + (q.wave ? Math.sin(q.age * 6) * 14 * dt : 0);
      if (q.age > q.life || q.x < -20 || q.x > W + 20 || q.y > this.room.h * T + 20) return false;
      if (q.bounce && (q.x < 24 || q.x > W - 24)) { q.x = Math.max(24, Math.min(W - 24, q.x)); q.vx *= -1; }
      if (!q.ghost && q.age > 0.05 && t.hits(q.x - 2, q.y - 2, q.x + 2, q.y + 2) && !(q.g && q.vy < 0 && q.y < 40)) { this.say('popped', q.x, q.y, { kind: q.kind }); return false; }
      if (Math.abs(q.x - h.x) < q.r + HALF - 2 && q.y + q.r > h.y - tall(h) + 2 && q.y - q.r < h.y - 1 && this.hurt(this.room.zone === 'himmel' ? 2 : 1, q.x)) { if (q.kind !== 'welle') { this.say('popped', q.x, q.y, { kind: q.kind }); return false; } }
      return true;
    });
    // Steam pipes breathe on their own; the ones of a boss blow once.
    this.room.jets.forEach((j) => { const p = this.time % 2.6; if (p > 1.6 && p < 2.3 && Math.abs(h.x - j.x) < 11 && h.y > j.y - 62 && h.y <= j.y + 2) this.hurt(1, j.x); if (p >= 1.6 && p - dt < 1.6) this.say('jet', j.x, j.y); });
    this.jets = this.jets.filter((j) => { j.age += dt; if (j.age >= j.wait && j.age - dt < j.wait) this.say('jet', j.x, j.y); if (j.age > j.wait && j.age < j.wait + 0.5 && Math.abs(h.x - j.x) < 12 && h.y > j.y - 120) this.hurt(1, j.x); return j.age < j.wait + 0.65; });
  }

  private collect(dt: number) {
    const h = this.hero, s = this.s, t = this.terrain, pull = this.has('muck') ? 110 : 38;
    this.coins = this.coins.filter((c) => {
      c.age += dt; const dx = h.x - c.x, dy = h.y - 9 - c.y, d = Math.hypot(dx, dy);
      if (c.age > 0.35 && d < 13) { s.coins += c.n; this.say('coin', c.x, c.y, { n: c.n }); return false; }
      if (c.age > 0.4 && d < pull) { c.rest = false; c.vx = (dx / d) * 190; c.vy = (dy / d) * 190; c.x += c.vx * dt; c.y += c.vy * dt; return true; }
      if (!c.rest) { c.vy = Math.min(260, c.vy + 620 * dt); const nx = c.x + c.vx * dt, ny = c.y + c.vy * dt; if (t.hits(nx - 3, c.y - 6, nx + 3, c.y)) c.vx *= -0.6; else c.x = nx; if (t.hits(c.x - 3, ny - 6, c.x + 3, ny) || (c.vy > 0 && t.at(Math.floor(c.x / T), Math.floor(ny / T)) === Cell.Plank && Math.floor(ny / T) * T >= c.y - 0.5)) { if (c.vy > 70) { c.vy *= -0.42; c.vx *= 0.7; } else if (c.vy >= 0) { c.y = Math.floor(ny / T) * T; c.rest = true; } else c.vy = 0; } else c.y = ny; if (t.at(Math.floor(c.x / T), Math.floor(c.y / T)) === Cell.Spike && c.age > 1.4) { s.coins += c.n; this.say('coin', c.x, c.y, { n: c.n }); return false; } }
      return c.age < 40;
    });
    for (const i of this.room.items) if (!s.items.includes(i.id) && Math.abs(i.x - h.x) < 15 && h.y > i.y - 24 && h.y - tall(h) < i.y) this.take(i);
  }
  take(i: Item) {
    const s = this.s; s.items.push(i.id);
    if (i.kind === 'heart') this.heart(); else if (i.kind === 'pepper') s.pepper++;
    else if (i.kind === 'tad') this.tad(i.what as Tad); else if (i.kind === 'quest') s.quests.push(i.what);
    else if (i.kind === 'skill') { s.skills.push(i.what as never); this.skills = skillsOf(s); if (i.what === 'glow') this.terrain = new Terrain(this.room, this.terrain.cells, true); }
    this.say('item', i.x, i.y, { item: i });
  }
  heart() { this.s.hearts++; this.s.hp = maxHp(this.s); }
  tad(t: Tad) { const s = this.s; if (s.tads.includes(t)) return; s.tads.push(t); if (s.wear.length < s.slots) s.wear.push(t); }
}
