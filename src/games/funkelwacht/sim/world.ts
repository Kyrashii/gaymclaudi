import { Rng, TAU, clamp, dist2 } from '@kit/math';
import {
  BOSS_NAMES, DREAMS, FOES, FRIENDS, GUESTS, HEROES, LIGHTS, NIGHT, PASSIVES, PASSIVE_SLOTS, PASSIVE_TOP, PERMS, STAGES, TOP_LEVEL, TRICKS, WEAPONS, WEAPON_SLOTS,
  type DreamId, type FoeDef, type FoeId, type GuestKind, type HeroId, type LightId, type PassiveId, type PermId, type StageId, type StatKey, type TrickId, type WeaponId, type WeaponStats,
} from './data';
import { CELL, Land } from './terrain';

export interface Body { x: number; y: number; px: number; py: number }
export interface Foe extends Body {
  id: number; kind: FoeId; def: FoeDef; hp: number; maxHp: number; dmg: number; elite: boolean;
  vx: number; vy: number; kx: number; ky: number; heading: number; /** Seconds of being wide awake, after an alarm. */ rush: number;
  age: number; mode: number; timer: number; hurt: number; stun: number; ghost: number; seed: number;
  /** Straight flight for flocks. */
  dir: { x: number; y: number } | null;
  hitBy: Map<number, number> | null;
  /** Height above ground, for a leaping boss. */
  z: number; tx: number; ty: number; count: number; attack: number;
  /** Leaders only: their trick, its clock, and for a bubble the hits it still takes. */
  trick: { id: TrickId; t: number; mode: number; x: number; y: number; shell: number } | null;
}
/** A Grummel who has become a friend and helps. */
export interface Pal extends Body { kind: FoeId; timer: number; mode: number; age: number; heading: number; z: number; tx: number; ty: number; foe: Foe | null }
export interface Shot extends Body {
  kind: 'funke' | 'ruebe' | 'stachel' | 'blase' | 'wind' | 'wolle' | 'flieger' | 'schnee'; vx: number; vy: number; dmg: number; r: number; pierce: number; life: number; age: number; id: number; evo: boolean; hits: Set<number>; back: boolean; push: number; mini?: boolean; turn?: number; /** Springs back from the rim of the screen. */ bounce?: boolean; /** Who gets the credit when it is not the gift itself. */ by?: Source;
}
export interface FoeShot extends Body { vx: number; vy: number; dmg: number; life: number; r: number }
/** 'glas' is a jar that opens on touch. */
export type DropKind = 'funkel' | 'herz' | 'magnet' | 'staub' | 'truhe' | 'glas';
export interface Drop extends Body { kind: DropKind; value: number; tier: 1 | 2 | 3; pulled: boolean; v: number; age: number }
export interface Zone {
  kind: 'stern' | 'sporen' | 'glut' | 'warnung' | 'pilz' | 'strich' | 'klang' | 'arm' | 'blitz' | 'fang'; x: number; y: number; r: number; age: number; life: number; dmg: number; tick: number; evo: boolean; foe: boolean;
  /** Second end for line warnings. */
  x2?: number; y2?: number;
  /** Sound waves touch everyone once. */
  hits?: Set<number>;
  by?: Source;
}
export interface Lantern { x: number; y: number; lit: boolean; progress: number; light: LightId }
/** Whatever visits the night right now. */
export interface Guest { kind: GuestKind; x: number; y: number; age: number; left: number; /** Seconds in the circle or lights found. */ n: number; lights: (Body & { found: boolean })[]; foe: Foe | null }
export interface Cloud extends Body { timer: number }

export type SimEvent =
  | { t: 'hit'; id: number; x: number; y: number; dmg: number; crit: boolean; big: boolean }
  | { t: 'sleep'; x: number; y: number; foe: FoeId; elite: boolean }
  | { t: 'shoot'; kind: WeaponId; x: number; y: number }
  | { t: 'boom'; x: number; y: number; r: number; kind: 'stern' | 'blase' | 'pilz' | 'warnung' | 'licht' | 'laterne' | 'kissen' | 'fang' }
  | { t: 'bolt'; pts: number[] }
  | { t: 'ouch'; dmg: number }
  | { t: 'pick'; kind: DropKind; tier: number }
  | { t: 'level'; dream: boolean } | { t: 'leader'; trick: TrickId; x: number; y: number } | { t: 'shell'; x: number; y: number; gone: boolean } | { t: 'skin' } | { t: 'gust'; a: number } | { t: 'pal'; work: string; x: number; y: number } | { t: 'inhale' } | { t: 'ring'; x: number; y: number } | { t: 'dark' }
  | { t: 'lantern'; x: number; y: number; n: number; light: LightId } | { t: 'alllanterns' }
  | { t: 'boss'; name: string; foe: Foe } | { t: 'angry'; x: number; y: number } | { t: 'bosscast' } | { t: 'land'; x: number; y: number } | { t: 'bossdown'; x: number; y: number }
  | { t: 'chest'; gifts: Offer[] } | { t: 'revive' } | { t: 'dead' } | { t: 'won' } | { t: 'beat'; kind: 'ring' | 'flock' } | { t: 'nova' }
  | { t: 'guest'; kind: GuestKind } | { t: 'guestdone'; kind: GuestKind; x: number; y: number } | { t: 'guestgone'; kind: GuestKind } | { t: 'light'; x: number; y: number; n: number } | { t: 'jar'; x: number; y: number; bang: boolean } | { t: 'dodge' } | { t: 'pop'; x: number; y: number };

export type Offer =
  | { kind: 'weapon'; id: WeaponId; level: number }
  | { kind: 'evo'; id: WeaponId }
  | { kind: 'passive'; id: PassiveId; level: number }
  | { kind: 'heal' } | { kind: 'dust' }
  | { kind: 'dream'; id: DreamId };

export interface RunSetup { hero: HeroId; stage: StageId; endless: boolean; /** Moon phase, 0 to 5. */ moon?: number; perms: Partial<Record<PermId, number>>; seed?: number; /** The friend who comes along. */ pal?: FoeId | null; /** How close the hero is, 0 to 5. */ bond?: number; /** Night of the day: its date and what it starts with. */ daily?: { day: string; dream: DreamId; gift: WeaponId } }
export interface Snapshot {
  setup: RunSetup; seed: number; rng: number; time: number; hp: number; x: number; y: number; level: number; xp: number; dust: number; sleep: number; chests: number; evos: number; rerolls: number; revives: number; pending: number; nova: number; bosses: number; eliteAt: number; beatAt: number; bossDone: number;
  weapons: { id: WeaponId; level: number }[]; passives: { id: PassiveId; level: number }[]; lanterns: (Omit<Lantern, 'light'> & { light?: LightId })[];
  /** Missing in nights stored before the night had guests. */
  guestAt?: number; guests?: number; thieves?: number; tally?: Partial<Record<FoeId, number>>; dealt?: Partial<Record<Source, number>>;
  /** Missing in nights stored before there were dreams. */
  dreams?: DreamId[]; dreamsDue?: number;
}
export type Source = WeaponId | 'nova' | 'licht' | 'freund' | 'traum';

const GRID = 26, REACH = 14;
export const NOVA_COST = 45;
const GUEST_FIRST = 48, GUEST_EVERY = 58, LIGHT_IDS = Object.keys(LIGHTS) as LightId[], TRICK_IDS = Object.keys(TRICKS) as TrickId[];

export class World {
  readonly rng: Rng;
  readonly seed: number;
  readonly stage;
  time = 0;
  phase: 'play' | 'choose' | 'dead' | 'won' = 'play';
  hero = { x: 0, y: 0, px: 0, py: 0, hp: 100, maxHp: 100, aim: 0, moving: false, safe: 0, hurt: 0, /** Seconds without and with movement. */ still: 0, run: 0, /** Until the soap skin is back. */ skin: 0 };
  level = 1; xp = 0; pending = 0; rerolls = 1; revives = 0;
  nova = 0;
  dust = 0; sleep = 0; chests = 0; evos = 0; bosses = 0; guests = 0; thieves = 0;
  /** Asleep per kind, and damage per gift, for the dream book and the result. */
  tally: Partial<Record<FoeId, number>> = {}; dealt: Partial<Record<Source, number>> = {};
  guest: Guest | null = null;
  dreams: DreamId[] = []; dreamsDue = 0;
  pal: Pal | null = null;
  /** A light burst that lasts: Fips dashes, Igor rolls. */
  power: { kind: 'fox' | 'hedgehog'; left: number; tick: number; hits: Map<number, number> } | null = null;
  /** Seconds in which everybody sleeps to Olga's song. */
  slumber = 0;
  gust: { a: number; left: number } | null = null;
  /** Seconds in which the lamp burns low, because the Long Night blew on it. */
  dark = 0;
  weapons: { id: WeaponId; level: number; timer: number; spin: number; count?: number }[] = [];
  passives: { id: PassiveId; level: number }[] = [];
  foes: Foe[] = []; shots: Shot[] = []; foeShots: FoeShot[] = []; drops: Drop[] = []; zones: Zone[] = []; lanterns: Lantern[] = []; clouds: Cloud[] = [];
  boss: Foe | null = null;
  events: SimEvent[] = [];
  stats: Record<StatKey, number> = { might: 1, area: 1, haste: 1, speed: 1, armor: 0, regen: 0, magnet: 1, luck: 0, lasting: 1, maxHp: 100, xp: 1, nova: 1, dodge: 0 };
  /** What the player sees, so foes appear just outside. */
  view = { w: 234, h: 500 };
  readonly land: Land;
  readonly moon: number;
  private grid = new Map<number, Foe[]>();
  private nextId = 1; private spawnTimer = 0; private eliteAt = 0; private beatAt = 0; private bossDone = 0; private regenPool = 0; private killHeal = 0; private guestAt = 0; private jarIn = 6; private source: Source = 'licht'; private feathers: { x: number; y: number }[] = []; private trailIn = 0; private wishes = 0; private gustIn = 22;

  constructor(readonly setup: RunSetup, from?: Snapshot) {
    this.seed = from?.seed ?? setup.seed ?? (Math.random() * 1e9) | 0;
    this.rng = new Rng(from?.rng ?? this.seed);
    this.stage = STAGES[setup.stage];
    this.moon = setup.moon ?? 0;
    if (from) {
      this.weapons = from.weapons.map((w) => ({ ...w, timer: 0.3, spin: 0 })); this.passives = structuredClone(from.passives); this.lanterns = from.lanterns.map((l, i) => ({ ...l, light: l.light ?? LIGHT_IDS[i % LIGHT_IDS.length] }));
      const { time, level, xp, dust, sleep, chests, evos, rerolls, revives, pending, nova, bosses, eliteAt, beatAt, bossDone } = from;
      Object.assign(this, { time, level, xp, dust, sleep, chests, evos, rerolls, revives, pending, nova, bosses, eliteAt, beatAt, bossDone });
      this.guests = from.guests ?? 0; this.thieves = from.thieves ?? 0; this.tally = { ...from.tally }; this.dealt = { ...from.dealt };
      this.guestAt = from.guestAt ?? Math.max(0, Math.ceil((time - GUEST_FIRST) / GUEST_EVERY));
      Object.assign(this.hero, { x: from.x, y: from.y, px: from.x, py: from.y, safe: 2.5 });
      this.dreams = [...from.dreams ?? []]; this.dreamsDue = from.dreamsDue ?? 0;
      this.refresh(); this.hero.hp = Math.min(from.hp, this.hero.maxHp);
      if (this.pending || this.dreamsDue) this.phase = 'choose';
    } else {
      this.rerolls = 1 + (setup.perms.wuerfel ?? 0); this.revives = setup.perms.nochmal ?? 0;
      this.weapons.push({ id: HEROES[setup.hero].weapon, level: 1, timer: 0.4, spin: 0 });
      const { daily } = setup;
      if (daily) { this.gain({ kind: 'dream', id: daily.dream }); this.weapons.push({ id: daily.gift, level: 3, timer: 0.6, spin: 0 }); }
      const bond = setup.bond ?? 0;
      if (bond >= 2) this.weapons[0].level = 2;
      if (bond >= 3) this.pending = 1;
      if (bond >= 4) this.nova = NOVA_COST;
      if (bond >= 5) this.dreamsDue = 1;
      if (this.pending || this.dreamsDue) this.phase = 'choose';
      this.refresh(); this.hero.hp = this.hero.maxHp;
      const turn = this.rng.range(0, TAU), lights = this.rng.shuffle([...LIGHT_IDS]);
      for (let i = 0; i < 6; i++) {
        const a = turn + (i / 6) * TAU * 2 + this.rng.range(-0.25, 0.25), d = 230 + i * 105;
        this.lanterns.push({ x: Math.round(Math.cos(a) * d), y: Math.round(Math.sin(a) * d), lit: false, progress: 0, light: lights[i] });
      }
    }
    if (setup.pal && FRIENDS[setup.pal]) { const { x, y } = this.hero; this.pal = { kind: setup.pal, x: x - 20, y: y + 8, px: x - 20, py: y + 8, timer: 2, mode: 0, age: 0, heading: 1.57, z: 0, tx: 0, ty: 0, foe: null }; }
    this.land = new Land(setup.stage, this.seed, this.lanterns);
  }

  snapshot(): Snapshot {
    const { setup, seed, time, level, xp, dust, sleep, chests, evos, rerolls, revives, pending, nova, bosses, eliteAt, beatAt, bossDone, guestAt, guests, thieves, tally, dealt, dreams, dreamsDue } = this;
    // A boss that was awake comes back at full strength.
    return structuredClone({
      setup, seed, rng: this.rng.state, time: this.boss ? Math.min(time, this.bossTime() - 1) : time, hp: this.hero.hp, x: this.hero.x, y: this.hero.y, level, xp, dust, sleep, chests, evos, rerolls, revives, pending, nova, bosses, eliteAt, beatAt, bossDone, guestAt, guests, thieves, tally, dealt, dreams, dreamsDue,
      weapons: this.weapons.map(({ id, level }) => ({ id, level })), passives: this.passives, lanterns: this.lanterns,
    });
  }

  /* ------------------------------------------------ numbers */
  refresh() {
    const s: Record<StatKey, number> = { might: 1, area: 1, haste: 1, speed: 1, armor: 0, regen: 0, magnet: 1, luck: 0, lasting: 1, maxHp: 100, xp: 1, nova: 1, dodge: 0 };
    for (const [k, v] of Object.entries(HEROES[this.setup.hero].bonus)) s[k as StatKey] += v;
    for (const [id, n] of Object.entries(this.setup.perms)) { const p = PERMS[id as PermId]; if (p.stat) s[p.stat] += p.per! * n; }
    for (const p of this.passives) s[PASSIVES[p.id].stat] += PASSIVES[p.id].per * p.level;
    for (const l of this.lanterns) if (l.lit) s[LIGHTS[l.light].stat] += LIGHTS[l.light].per;
    if (this.setup.bond) s.might += 0.05;
    if (this.has('riese')) { s.area += 0.4; s.speed -= 0.08; }
    if (this.has('kerze')) { s.might += 0.6; s.maxHp = Math.round(s.maxHp / 2); }
    const old = this.hero.maxHp;
    this.stats = s; this.hero.maxHp = s.maxHp; this.hero.hp = Math.min(this.hero.hp, s.maxHp);
    if (s.maxHp > old) this.hero.hp += s.maxHp - old;
  }
  has(d: DreamId) { return this.dreams.includes(d); }
  need(level = this.level) { return Math.round(4 + (level - 1) * 4 + Math.max(0, level - 9) ** 1.95); }
  weaponStats(w: { id: WeaponId; level: number }): WeaponStats {
    const b = WEAPONS[w.id].levels[w.level - 1], s = this.stats, h = this.hero, calm = h.still > 0.4 && this.has('ruhe') ? 1.7 : 1, rush = this.has('rausch') ? 1 + Math.min(0.45, h.run * 0.06) : 1;
    return { ...b, dmg: b.dmg * s.might * calm, cd: b.cd / s.haste / rush, area: b.area * s.area, lasting: b.lasting * s.lasting };
  }
  bossTime() { return NIGHT + this.bossDone * 300; }
  /** Points for the night of the day. */
  get score() { return Math.round(this.time * 2 + this.sleep + this.level * 10 + this.lit * 50 + this.guests * 40 + this.bosses * 800); }
  get lit() { return this.lanterns.filter((l) => l.lit).length; }

  /* ------------------------------------------------ choices */
  offers(n = 3): Offer[] {
    if (!this.dreamsDue) return this.gifts(n);
    return this.rng.shuffle((Object.keys(DREAMS) as DreamId[]).filter((d) => !this.has(d) && (d !== 'freund' || this.pal))).slice(0, n).map((id) => ({ kind: 'dream', id }));
  }
  private gifts(n: number): Offer[] {
    const evo: Offer[] = [], pool: { o: Offer; w: number }[] = [];
    for (const w of this.weapons) {
      if (w.level < TOP_LEVEL) pool.push({ o: { kind: 'weapon', id: w.id, level: w.level + 1 }, w: 3.2 });
      else if (w.level === TOP_LEVEL && this.passives.some((p) => p.id === WEAPONS[w.id].pair)) evo.push({ kind: 'evo', id: w.id });
    }
    for (const p of this.passives) if (p.level < PASSIVE_TOP) pool.push({ o: { kind: 'passive', id: p.id, level: p.level + 1 }, w: 2 });
    if (this.weapons.length < WEAPON_SLOTS) for (const id of Object.keys(WEAPONS) as WeaponId[]) if (!this.weapons.some((w) => w.id === id)) pool.push({ o: { kind: 'weapon', id, level: 1 }, w: this.weapons.length < 3 ? 1.5 : 0.9 });
    if (this.passives.length < PASSIVE_SLOTS) for (const id of Object.keys(PASSIVES) as PassiveId[]) if (!this.passives.some((p) => p.id === id)) pool.push({ o: { kind: 'passive', id, level: 1 }, w: this.weapons.some((w) => WEAPONS[w.id].pair === id) ? 1.9 : 0.7 });
    const out = evo.slice(0, n);
    while (out.length < n && pool.length) { const p = this.rng.weighted(pool, (x) => x.w); pool.splice(pool.indexOf(p), 1); out.push(p.o); }
    for (const o of [{ kind: 'heal' }, { kind: 'dust' }] as Offer[]) if (out.length < Math.min(n, 2)) out.push(o);
    return out;
  }
  /** Applies one offer without leaving the choose phase. */
  gain(o: Offer) {
    if (o.kind === 'weapon') { const w = this.weapons.find((x) => x.id === o.id); if (w) w.level = Math.min(TOP_LEVEL, w.level + 1); else this.weapons.push({ id: o.id, level: 1, timer: 0.3, spin: 0 }); }
    else if (o.kind === 'evo') { const w = this.weapons.find((x) => x.id === o.id)!; w.level = TOP_LEVEL + 1; w.timer = 0.2; this.evos++; }
    else if (o.kind === 'passive') { const p = this.passives.find((x) => x.id === o.id); if (p) p.level++; else this.passives.push({ id: o.id, level: 1 }); }
    else if (o.kind === 'dream') { this.dreams.push(o.id); if (o.id === 'hand') this.rerolls += 4; }
    else if (o.kind === 'heal') this.heal(40);
    else this.dust += 15;
    this.refresh();
  }
  choose(o: Offer) {
    this.gain(o);
    if (o.kind === 'dream') this.dreamsDue--; else this.pending = Math.max(0, this.pending - 1);
    if (!this.pending && !this.dreamsDue) { this.phase = 'play'; this.hero.safe = Math.max(this.hero.safe, 0.9); }
  }
  heal(n: number) { if (this.hero.hp > 0) this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + n); }

  /* ------------------------------------------------ step */
  step(dt: number, mx: number, my: number) {
    if (this.phase !== 'play') return;
    this.time += dt;
    this.moveHero(dt, mx, my);
    this.buildGrid();
    this.spawn(dt);
    this.runGuest(dt);
    this.runWind(dt);
    this.runDreams(dt);
    this.runPal(dt);
    this.fire(dt);
    this.moveShots(dt);
    this.moveFoes(dt);
    this.moveFoeShots(dt);
    this.runZones(dt);
    this.runLanterns(dt);
    this.runDrops(dt);
    this.regenPool += this.stats.regen * dt;
    if (this.regenPool >= 1) { this.regenPool -= 1; this.heal(1); }
    if (this.phase === 'play' && (this.pending || this.dreamsDue)) { this.phase = 'choose'; this.events.push({ t: 'level', dream: this.dreamsDue > 0 }); }
  }

  private moveHero(dt: number, mx: number, my: number) {
    const h = this.hero, l = Math.hypot(mx, my), p = this.power, v = 66 * this.stats.speed * (p?.kind === 'hedgehog' ? 1.7 : 1);
    h.px = h.x; h.py = h.y;
    h.moving = l > 0.05;
    if (h.moving) { h.still = 0; h.run += dt; } else { h.still += dt; h.run = Math.max(0, h.run - dt * 6); }
    h.skin = Math.max(0, h.skin - dt); this.slumber = Math.max(0, this.slumber - dt); this.dark = Math.max(0, this.dark - dt);
    if (h.moving) { h.aim = Math.atan2(my, mx); h.x += mx * v * dt; h.y += my * v * dt; }
    if (p) this.runPower(p, dt);
    h.safe = Math.max(0, h.safe - dt); h.hurt = Math.max(0, h.hurt - dt);
    const cx = Math.floor(h.x / CELL), cy = Math.floor(h.y / CELL);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const p = this.land.prop(cx + i, cy + j); if (p?.solid) this.keepOut(p.x, p.y, p.solid + 4); }
    for (const p of this.land.scenery) if (p.solid) this.keepOut(p.x, p.y, p.solid + 4);
    for (const la of this.lanterns) this.keepOut(la.x, la.y, 10);
  }
  private keepOut(x: number, y: number, r: number) {
    const h = this.hero, dx = h.x - x, dy = (h.y - y) * 1.25, d = Math.hypot(dx, dy);
    if (d < r && d > 0.01) { h.x += (dx / d) * (r - d); h.y += (dy / d) * (r - d); }
  }

  private buildGrid() {
    this.grid.clear();
    for (const f of this.foes) { const k = this.key(f.x, f.y), c = this.grid.get(k); if (c) c.push(f); else this.grid.set(k, [f]); }
  }
  private key(x: number, y: number) { return Math.floor(x / GRID) * 73856 + Math.floor(y / GRID); }
  /** Calls `f` for every foe whose body touches the circle. */
  near(x: number, y: number, r: number, f: (foe: Foe) => void) {
    const R = r + REACH, x0 = Math.floor((x - R) / GRID), x1 = Math.floor((x + R) / GRID), y0 = Math.floor((y - R) / GRID), y1 = Math.floor((y + R) / GRID);
    for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) for (const e of this.grid.get(i * 73856 + j) ?? []) if (e.hp > 0 && e !== this.boss && dist2(e.x, e.y, x, y) < (r + e.def.r) ** 2) f(e);
    const b = this.boss;
    if (b && b.hp > 0 && b.z < 8 && dist2(b.x, b.y - 8, x, y) < (r + b.def.r) ** 2) f(b);
  }
  private nearest(x: number, y: number, n: number, reach: number): Foe[] {
    // Runs many times per step, so it keeps a short sorted list instead of sorting the crowd.
    const out: Foe[] = [], q: number[] = [];
    for (const f of this.foes) {
      if (f.hp <= 0 || f.ghost > 0 || f.z >= 8) continue;
      const d = dist2(f.x, f.y, x, y);
      if (d >= reach * reach || (out.length === n && d >= q[n - 1])) continue;
      let i = out.length;
      while (i > 0 && q[i - 1] > d) i--;
      out.splice(i, 0, f); q.splice(i, 0, d);
      if (out.length > n) { out.pop(); q.pop(); }
    }
    return out;
  }
  private inView(f: Body, pad = 0) { return Math.abs(f.x - this.hero.x) < this.view.w / 2 + pad && Math.abs(f.y - this.hero.y) < this.view.h / 2 + pad; }

  /* ------------------------------------------------ foes */
  addFoe(kind: FoeId, x: number, y: number, elite = false): Foe {
    const def = FOES[kind], boss = def.brain === 'boss', ramp = Math.min(1, this.time / 210), hard = 1 + (this.stage.hard - 1) * (0.5 + ramp * 0.5), late = Math.max(0, this.time - NIGHT) / 60;
    let scale = boss ? 1 + this.bosses * 0.8 : hard * (1 + (this.time / 60) * 0.36 + (this.time / 60) ** 2 * 0.085) * (1 + late * 0.25) * (elite ? 14 : 1);
    if (this.moon) scale *= 1.3 + (this.moon - 1) * 0.09;
    const hp = def.hp * scale;
    const f: Foe = {
      id: this.nextId++, kind, def, hp, maxHp: hp, dmg: def.dmg * (boss ? 1 : 0.88 * hard ** 0.6) * (elite ? 1.5 : 1) * (1 + late * 0.1), elite, x, y, px: x, py: y, vx: 0, vy: 0, kx: 0, ky: 0, heading: 1.57, rush: 0,
      age: this.rng.range(0, 9), mode: 0, timer: this.rng.range(1, 3), hurt: 0, stun: 0, ghost: 0, seed: this.rng.next(), dir: null, hitBy: null, z: 0, tx: 0, ty: 0, count: 0, attack: 0, trick: null,
    };
    if (elite) { const id = this.rng.pick(TRICK_IDS); f.trick = { id, t: 3, mode: 0, x: 0, y: 0, shell: id === 'blase' ? 12 : 0 }; this.events.push({ t: 'leader', trick: id, x, y }); }
    this.foes.push(f);
    return f;
  }
  private edge(a: number, pad = 24) {
    const c = Math.cos(a), s = Math.sin(a), w = this.view.w / 2 + pad, h = this.view.h / 2 + pad, k = Math.min(w / Math.abs(c || 1e-6), h / Math.abs(s || 1e-6));
    return { x: this.hero.x + c * k, y: this.hero.y + s * k };
  }
  private spawn(dt: number) {
    const t = this.time, min = t / 60;
    if (!this.boss && t >= this.bossTime() && (this.setup.endless || this.bossDone === 0)) {
      const p = this.edge(-Math.PI / 2, 40);
      for (const f of this.foes) if (!f.elite) { f.hp = 0; this.events.push({ t: 'sleep', x: f.x, y: f.y, foe: f.kind, elite: false }); }
      this.boss = this.addFoe(this.stage.boss, p.x, p.y); this.boss.timer = 1.6; this.foeShots.length = 0;
      this.guest = null;
      this.events.push({ t: 'boss', name: BOSS_NAMES[this.stage.boss]!, foe: this.boss });
    }
    const cap = this.boss ? 26 : Math.min(230, 28 + min * 27), circle = this.guest?.kind === 'mondkreis' && this.guest.n > 0 ? 1.5 : 1;
    const rate = (this.boss ? 1.1 : Math.min(12, 1.65 + min * 0.95 + min ** 2 * 0.07)) * circle;
    this.spawnTimer += dt * rate;
    while (this.spawnTimer > 1) {
      this.spawnTimer -= 1;
      if (this.foes.length >= cap) continue;
      const wave = this.rng.weighted(this.stage.waves.filter((w) => t >= w.from && t < w.to), (w) => w.weight);
      // Slightly more from ahead, so running in one direction is not a free ride.
      const a = this.hero.moving && this.rng.chance(0.45) ? this.hero.aim + this.rng.range(-0.9, 0.9) : this.rng.range(0, TAU), p = this.edge(a);
      this.addFoe(wave.foe, p.x + this.rng.range(-12, 12), p.y + this.rng.range(-12, 12));
    }
    if (this.boss) return;
    const loop = NIGHT * 1.0, elites = this.stage.elites, beats = this.stage.beats;
    const e = elites[this.eliteAt % elites.length], eAt = e.at + Math.floor(this.eliteAt / elites.length) * loop;
    if (t >= eAt) { this.eliteAt++; const p = this.edge(this.rng.range(0, TAU)); this.addFoe(e.foe, p.x, p.y, true); if (this.moon >= 3) { const q = this.edge(this.rng.range(0, TAU)); this.addFoe(e.foe, q.x, q.y, true); } }
    const b = beats[this.beatAt % beats.length], bAt = b.at + Math.floor(this.beatAt / beats.length) * loop;
    if (t >= bAt) {
      this.beatAt++; this.events.push({ t: 'beat', kind: b.kind });
      if (b.kind === 'ring') for (let i = 0; i < b.n; i++) { const a = (i / b.n) * TAU, r = Math.max(this.view.w, 260) * 0.72; const f = this.addFoe(b.foe, this.hero.x + Math.cos(a) * r, this.hero.y + Math.sin(a) * r); f.hp = f.maxHp *= 0.8; }
      else {
        const a = this.rng.range(0, TAU), p = this.edge(a, 40), dir = { x: -Math.cos(a), y: -Math.sin(a) };
        for (let i = 0; i < b.n; i++) { const u = (i / b.n - 0.5) * 230, v = this.rng.range(0, 90), f = this.addFoe(b.foe, p.x + dir.y * u - dir.x * v, p.y - dir.x * u - dir.y * v); f.dir = dir; f.timer = 7; }
      }
    }
  }

  private moveFoes(dt: number) {
    const h = this.hero;
    for (const f of this.foes) {
      if (f.hp <= 0) continue;
      f.px = f.x; f.py = f.y; f.age += dt; f.hurt = Math.max(0, f.hurt - dt); f.stun = Math.max(0, f.stun - dt); f.ghost = Math.max(0, f.ghost - dt);
      const dx = h.x - f.x, dy = h.y - f.y, d = Math.hypot(dx, dy) || 1;
      if (f.def.brain === 'boss') this.bossBrain(f, dt, dx / d, dy / d, d);
      else {
        let vx = dx / d, vy = dy / d, v = f.def.speed * (f.elite ? 1.15 : 1) * (1 + Math.min(this.time / 60, 12) * 0.022) * (this.moon >= 2 ? 1.12 : 1) * (f.rush > 0 ? 1.75 : 1);
        f.timer -= dt; f.rush = Math.max(0, f.rush - dt);
        if (f.dir) { vx = f.dir.x; vy = f.dir.y; v *= 1.9; if (f.timer < 0) f.dir = null; }
        else if (f.def.brain === 'flutter') { const w = Math.sin(f.age * 4 + f.seed * 6) * 0.9; [vx, vy] = [vx - vy * w, vy + vx * w]; }
        else if (f.def.brain === 'ghost') { if (f.timer < 0) { f.ghost = 1.1; f.timer = 3.5 + f.seed * 2; } if (f.ghost > 0) v *= 1.7; }
        else if (f.def.brain === 'charge') {
          if (f.mode === 0 && d < 92 && f.timer < 0) { f.mode = 1; f.timer = 0.55; f.tx = vx; f.ty = vy; }
          else if (f.mode === 1) { v = 0; if (f.timer < 0) { f.mode = 2; f.timer = 0.7; } }
          else if (f.mode === 2) { vx = f.tx; vy = f.ty; v = 165; if (f.timer < 0) { f.mode = 0; f.timer = 1.6 + f.seed; } }
        } else if (f.def.brain === 'shoot') {
          if (d < 105) v = d < 70 ? -v * 0.6 : 0;
          if (f.timer < 0 && d < 150 && f.stun <= 0) { f.timer = 2.9 + f.seed; this.foeShot(f.x, f.y - 8, Math.atan2(dy + 6, dx), 72, f.dmg); }
        }
        else if (f.def.brain === 'dig') {
          // Tunnels towards the hero, comes up next to them, looks around, dives again.
          if (f.mode === 0) { f.ghost = 0.2; if (d < 34 || f.timer < -4) { f.mode = 1; f.timer = 0.6; this.events.push({ t: 'pop', x: f.x, y: f.y }); } }
          else if (f.mode === 1) { v = 0; f.ghost = 0.2; if (f.timer < 0) { f.mode = 2; f.timer = 2.6; } }
          else { v *= 0.42; if (f.timer < 0) { f.mode = 0; f.timer = 0; } }
        } else if (f.def.brain === 'hop') {
          if (f.mode === 0) { v = 0; if (f.timer < 0) { f.mode = 1; f.timer = 0.55; f.tx = vx; f.ty = vy; } }
          else { vx = f.tx; vy = f.ty; f.z = Math.sin(clamp(1 - f.timer / 0.55) * Math.PI) * 17; if (f.timer < 0) { f.mode = 0; f.z = 0; f.timer = 0.45 + f.seed * 0.5; } }
        } else if (f.def.brain === 'roll') {
          if (f.mode === 0 && d < 130 && f.timer < 0) { f.mode = 1; f.timer = 0.6; f.tx = vx; f.ty = vy; }
          else if (f.mode === 1) { v = 0; if (f.timer < 0) { f.mode = 2; f.timer = 1.7; f.count = 0; } }
          else if (f.mode === 2) { f.count = Math.min(1, f.count + dt * 0.8); v = 60 + f.count * 95; vx = f.tx; vy = f.ty; if (f.timer < 0) { f.mode = 0; f.count = 0; f.timer = 2 + f.seed; } }
        } else if (f.def.brain === 'crab') { const w = Math.sin(f.age * 0.9 + f.seed * 6) > 0 ? 1 : -1; if (d > 40) [vx, vy] = [vx * 0.55 - vy * w * 0.85, vy * 0.55 + vx * w * 0.85]; }
        else if (f.def.brain === 'puff') {
          if (f.mode === 0 && d < 115 && f.timer < 0) { f.mode = 1; f.timer = 0.9; }
          else if (f.mode === 1) { v = 0; if (f.timer < 0) { for (let i = 0; i < 6; i++) this.foeShot(f.x, f.y - 8, f.seed + (i / 6) * TAU, 62, f.dmg, 2.6); f.mode = 0; f.timer = 3.4 + f.seed; } }
        } else if (f.def.brain === 'thief') {
          // Runs in big curves and always stays just within reach of a determined chase.
          const w = Math.sin(f.age * 1.3) * 0.9; [vx, vy] = [-vx + vy * w, -vy - vx * w]; const l = Math.hypot(vx, vy) || 1; vx /= l; vy /= l; v *= d < 60 ? 1.12 : d > 130 ? 0.25 : 0.8;
        }
        else if (f.def.brain === 'zap') {
          if (f.mode === 0 && d < 165 && f.timer < 0) { f.mode = 1; f.timer = 0.5; }
          else if (f.mode === 1) { v = 0; if (f.timer < 0) { this.bolt(h.x + this.rng.range(-10, 10), h.y + this.rng.range(-10, 10), 0.85, f.dmg); f.mode = 0; f.timer = 3.1 + f.seed; } }
          else if (d < 80) v = 0;
        }
        else if (f.def.brain === 'shy') {
          // Freezes while the hero walks towards it, sneaks up quickly behind their back.
          const seen = h.moving && Math.cos(h.aim) * -dx / d + Math.sin(h.aim) * -dy / d > 0.45; f.mode = seen ? 1 : 0; v = seen ? 0 : v * (h.moving ? 1.55 : 0.95);
        } else if (f.def.brain === 'ring') {
          if (f.mode === 0 && d < 125 && f.timer < 0) { f.mode = 1; f.timer = 1; }
          else if (f.mode === 1) { v = 0; if (f.timer < 0) { this.near(f.x, f.y, 95, (o) => { if (o !== this.boss) { o.rush = 2.6; o.stun = 0; } }); this.events.push({ t: 'ring', x: f.x, y: f.y }); f.mode = 0; f.timer = 4 + f.seed; } }
        }
        if (f.trick) { const go = this.runTrick(f, f.trick, dt, d, dx / d, dy / d); if (go) [vx, vy, v] = go; }
        if (f.stun > 0) v = 0;
        // Lit lanterns make foes drowsy.
        for (const l of this.lanterns) if (l.lit && f.def.brain !== 'thief' && dist2(l.x, l.y, f.x, f.y) < 78 * 78) v *= 0.55;
        let sx = 0, sy = 0, c = 0;
        const near = [this.key(f.x, f.y), this.key(f.x + (((f.x / GRID) % 1 + 1) % 1 < 0.5 ? -GRID : GRID), f.y), this.key(f.x, f.y + (((f.y / GRID) % 1 + 1) % 1 < 0.5 ? -GRID : GRID))];
        // Looks across the nearest cell borders too, or crowds would pack into squares.
        for (const k of near) for (const o of this.grid.get(k) ?? []) { if (o === f || c > 7) continue; const ox = f.x - o.x, oy = f.y - o.y, q = ox * ox + oy * oy, m = f.def.r + o.def.r; if (q < m * m * 0.8) { const l = Math.sqrt(q) || 1; sx += (ox || f.seed - 0.5) / l; sy += (oy || o.seed - 0.5) / l; c++; } }
        const decay = Math.exp(-7 * dt);
        f.vx = vx * v; f.vy = vy * v;
        f.x += (f.vx + sx * 22 + f.kx) * dt; f.y += (f.vy + sy * 22 + f.ky) * dt;
        f.kx *= decay; f.ky *= decay;
        if (v > 1) f.heading = Math.atan2(vy, vx); else if (f.mode !== 2) f.heading = Math.atan2(dy, dx);
        // Whoever falls far behind turns up ahead again.
        if (!f.dir && f.def.brain !== 'thief' && d > Math.max(this.view.w, this.view.h) * 0.85 + 60) { const p = this.edge(h.aim + this.rng.range(-1.2, 1.2)); f.x = f.px = p.x; f.y = f.py = p.y; }
      }
      if (f.def.dmg && f.ghost <= 0 && f.stun <= 0 && f.z < 6 && d < f.def.r * (f.elite ? 1.5 : 1) + 5) this.hurtHero(f.dmg);
    }
    this.foes = this.foes.filter((f) => f.hp > 0);
  }
  /** What leaders do. Returns a movement that replaces the normal one. */
  private runTrick(f: Foe, k: NonNullable<Foe['trick']>, dt: number, d: number, ux: number, uy: number): [number, number, number] | null {
    if (f.stun > 0 || (k.t -= dt) > 0) return k.mode === 1 ? [0, 0, 0] : k.mode === 2 ? [k.x, k.y, 205] : null;
    if (k.id === 'blase') { if (!k.shell) { k.shell = 12; this.events.push({ t: 'pop', x: f.x, y: f.y }); } k.t = 1; return null; }
    if (k.id === 'ruf') { k.t = 6.5; const { foe } = this.stage.waves[0]; for (let i = 0; i < 4; i++) { const c = this.addFoe(foe, f.x + Math.cos(i * 1.57) * 30, f.y + Math.sin(i * 1.57) * 24); c.stun = 0.4; this.events.push({ t: 'pop', x: c.x, y: c.y }); } return null; }
    if (k.mode === 0 && d > 170) { k.t = 0.5; return null; }
    if (k.id === 'stampf') {
      if (k.mode === 0) { k.mode = 1; k.t = 0.85; this.warn(f.x, f.y, 50, 0.85, f.dmg); return [0, 0, 0]; }
      k.mode = 0; k.t = 3.6; this.events.push({ t: 'land', x: f.x, y: f.y }); return null;
    }
    if (k.mode === 0) { k.mode = 1; k.t = 0.65; k.x = ux; k.y = uy; this.zones.push({ kind: 'strich', x: f.x, y: f.y, x2: f.x + ux * 190, y2: f.y + uy * 190, r: 14, age: 0, life: 0.65, dmg: 0, tick: 0, evo: false, foe: true }); return [0, 0, 0]; }
    if (k.mode === 1) { k.mode = 2; k.t = 0.95; return [k.x, k.y, 205]; }
    k.mode = 0; k.t = 3.8; return null;
  }
  private foeShot(x: number, y: number, a: number, v: number, dmg: number, life = 5) {
    if (this.foeShots.length < 220) this.foeShots.push({ x, y, px: x, py: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, dmg: dmg * 0.8, life, r: 4 });
  }
  private warn(x: number, y: number, r: number, life: number, dmg: number) { this.zones.push({ kind: 'warnung', x, y, r, age: 0, life, dmg, tick: 0, evo: false, foe: true }); }

  /** Lightning that announces itself with a circle. */
  private bolt(x: number, y: number, life: number, dmg: number) { this.zones.push({ kind: 'blitz', x, y, r: 20, age: 0, life, dmg, tick: 0, evo: false, foe: true }); }
  /** A warning circle that a tentacle bursts out of. */
  private arm(x: number, y: number, life: number, dmg: number) { this.zones.push({ kind: 'arm', x, y, r: 19, age: 0, life, dmg, tick: 0, evo: false, foe: true }); }

  private bossBrain(f: Foe, dt: number, ux: number, uy: number, d: number) {
    const angry = f.hp < f.maxHp * 0.5 || this.moon >= 5, pace = angry ? 0.72 : 1, aim = Math.atan2(uy, ux);
    f.timer -= dt;
    if (f.hp < f.maxHp * 0.5 && !f.stun && f.seed >= 0) { f.seed = -1; f.mode = 0; f.tx = f.ty = 0; f.z = 0; f.timer = 1.3; this.foeShots.length = 0; this.events.push({ t: 'angry', x: f.x, y: f.y }); this.drop('herz', f.x + 14, f.y + 10); }
    let v = f.def.speed * (angry ? 1.25 : 1);
    if (d > 330) v *= 4;
    const cast = (mode: number, time: number) => { f.mode = mode; f.timer = time; f.count = 0; this.events.push({ t: 'bosscast' }); };
    const rest = (time: number) => { f.mode = 0; f.timer = time * pace; };
    const ring = (n: number, speed: number, off = 0) => { for (let i = 0; i < n; i++) this.foeShot(f.x, f.y - 12, off + (i / n) * TAU, speed, f.dmg); };
    if (f.mode === 0) {
      if (f.timer < 0) { f.attack = (f.attack % 3) + 1; cast(f.attack, 0.7 * pace); }
    } else if (f.kind === 'mottenkoenigin') {
      if (f.mode === 1) { v = 0; if (f.timer < 0) { ring(angry ? 18 : 13, 62, f.count * 0.17); f.timer = 0.55; if (++f.count >= (angry ? 4 : 3)) rest(2.4); } }
      else if (f.mode === 2) {
        if (f.count % 2 === 0) { v = 0; if (f.tx === 0 && f.ty === 0) { f.tx = ux; f.ty = uy; this.zones.push({ kind: 'strich', x: f.x, y: f.y, x2: f.x + ux * 230, y2: f.y + uy * 230, r: 18, age: 0, life: 0.7 * pace, dmg: 0, tick: 0, evo: false, foe: true }); } if (f.timer < 0) { f.count++; f.timer = 0.95; } }
        else { v = 0; f.x += f.tx * 240 * dt; f.y += f.ty * 240 * dt; if (f.timer < 0) { f.tx = f.ty = 0; f.timer = 0.5 * pace; if (++f.count >= (angry ? 6 : 4)) rest(1.8); } }
      } else { v = 0; if (f.timer < 0) { for (let i = 0; i < (angry ? 9 : 6); i++) { const a = (i / 7) * TAU; this.addFoe('motte', f.x + Math.cos(a) * 34, f.y + Math.sin(a) * 34); } rest(2.6); } }
    } else if (f.kind === 'moorkoenig') {
      if (f.mode === 1) {
        // Leap: the warning circle shows exactly where the king lands.
        v = 0;
        if (f.count % 2 === 0) { if (f.timer < 0) { f.tx = this.hero.x; f.ty = this.hero.y; f.vx = (f.tx - f.x) / 0.85; f.vy = (f.ty - f.y) / 0.85; this.warn(f.tx, f.ty, 46, 0.85, f.dmg); f.count++; f.timer = 0.85; } }
        else { const t = clamp(1 - f.timer / 0.85); f.z = Math.sin(t * Math.PI) * 74; f.x += f.vx * dt; f.y += f.vy * dt; if (f.timer < 0) { f.z = 0; this.events.push({ t: 'land', x: f.x, y: f.y }); ring(angry ? 14 : 9, 66, f.seed); f.timer = 0.5 * pace; if (++f.count >= (angry ? 8 : 6)) rest(2.2); } }
      } else if (f.mode === 2) { v = 0; if (f.timer < 0) { for (let i = -2; i <= 2; i++) this.foeShot(f.x, f.y - 14, aim + i * 0.2, 96, f.dmg); f.timer = 0.42; if (++f.count >= (angry ? 5 : 3)) rest(2); } }
      else { v = 0; if (f.timer < 0) { for (let i = 0; i < (angry ? 4 : 3); i++) { const p = this.edge(this.rng.range(0, TAU), 10); this.addFoe('irrlicht', p.x, p.y); } for (let i = 0; i < 6; i++) this.warn(this.hero.x + this.rng.range(-80, 80), this.hero.y + this.rng.range(-90, 90), 26, 1.1 + i * 0.14, f.dmg); rest(2.8); } }
    } else if (f.kind === 'flutkrake') {
      if (f.mode === 1) {
        // Arms come up in a line that runs towards the hero.
        v = 0;
        if (f.timer < 0) {
          const n = angry ? 7 : 5, spread = angry ? [-0.42, 0, 0.42] : [0];
          for (const s of spread) for (let i = 0; i < n; i++) this.arm(f.x + Math.cos(aim + s) * (42 + i * 34), f.y + Math.sin(aim + s) * (42 + i * 34), 0.75 + i * 0.13, f.dmg);
          f.timer = 1.25 * pace; if (++f.count >= 3) rest(1.9);
        }
      } else if (f.mode === 2) { v = 0; if (f.timer < 0) { for (let i = 0; i < (angry ? 3 : 2); i++) this.foeShot(f.x, f.y - 16, f.count * 0.37 + (i / (angry ? 3 : 2)) * TAU, 74, f.dmg); f.timer = 0.09; if (++f.count >= (angry ? 52 : 36)) rest(2.2); } }
      else { v = 0; if (f.timer < 0) { const off = this.rng.range(0, TAU), n = angry ? 9 : 7; for (let i = 0; i < n; i++) if (i !== 2) { const a = off + (i / n) * TAU; this.arm(this.hero.x + Math.cos(a) * 58, this.hero.y + Math.sin(a) * 52, 1.05, f.dmg); } this.arm(this.hero.x, this.hero.y, 1.75, f.dmg); f.timer = 1.9 * pace; if (++f.count >= 2) rest(2.2); } }
    } else if (f.kind === 'wolkendrache') {
      if (f.mode === 1) {
        // Breathes a fan of embers that sweeps past the hero, and back again when angry.
        v = 0;
        if (f.count === 0 && f.tx === 0) { f.tx = 1; f.ty = aim; }
        if (f.timer < 0) {
          const n = angry ? 40 : 22, half = angry ? 20 : 22, t = f.count % half / half, back = f.count >= half;
          this.foeShot(f.x + Math.cos(f.ty) * 20, f.y - 14, f.ty + (back ? 1 - t * 2 : t * 2 - 1) * 0.95, 98, f.dmg, 3);
          f.timer = 0.065; if (++f.count >= n) { f.tx = f.ty = 0; rest(2); }
        }
      } else if (f.mode === 2) {
        // Dives across the screen, and lightning follows the path.
        v = 0;
        if (f.count % 2 === 0) {
          if (f.tx === 0 && f.ty === 0) { f.tx = ux; f.ty = uy; this.zones.push({ kind: 'strich', x: f.x, y: f.y, x2: f.x + ux * 290, y2: f.y + uy * 290, r: 22, age: 0, life: 0.7 * pace, dmg: 0, tick: 0, evo: false, foe: true }); }
          if (f.timer < 0) { f.count++; f.timer = 0.95; }
        } else {
          const was = Math.floor(f.timer / 0.16); f.x += f.tx * 300 * dt; f.y += f.ty * 300 * dt;
          if (Math.floor(f.timer / 0.16) !== was && angry) { const o = this.rng.range(-26, 26); this.bolt(f.x - f.ty * o, f.y + f.tx * o, 0.7, f.dmg); }
          if (f.timer < 0) { f.tx = f.ty = 0; f.timer = 0.65 * pace; if (++f.count >= 6) rest(2); }
        }
      } else {
        // Breathes in, which pulls everyone closer, then out.
        v = 0;
        if (f.count === 0) { if (f.timer < 0) { f.count = 1; f.timer = 2.1; this.events.push({ t: 'inhale' }); } }
        else if (f.count === 1) { const h = this.hero, pull = d > 34 ? 44 : 0; h.x -= ux * pull * dt; h.y -= uy * pull * dt; if (f.timer < 0) { f.count = 2; ring(angry ? 22 : 16, 92); f.timer = 0.4; } }
        else if (f.timer < 0) { ring(angry ? 22 : 16, 70, 0.14); if (angry) for (let i = 0; i < 5; i++) this.bolt(this.hero.x + this.rng.range(-70, 70), this.hero.y + this.rng.range(-80, 80), 0.9 + i * 0.12, f.dmg); rest(2.4); }
      }
    } else if (f.kind === 'langenacht') {
      const h = this.hero;
      if (f.mode === 1) {
        // Two arms of stars that turn against each other: the way out keeps moving.
        v = 0;
        if (f.timer < 0) { const n = angry ? 3 : 2; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; this.foeShot(f.x, f.y - 18, a + f.count * 0.24, 72, f.dmg); if (f.count % 2) this.foeShot(f.x, f.y - 18, a - f.count * 0.17, 58, f.dmg); } f.timer = 0.13; if (++f.count >= (angry ? 40 : 28)) rest(2.2); }
      } else if (f.mode === 2) {
        // Hands come up in a wall that sweeps across the hero, with one gap to slip through.
        v = 0;
        if (f.timer < 0) {
          const a = f.count % 2 ? aim + Math.PI / 2 : aim, gap = Math.round(this.rng.range(-1.4, 1.4)), c = Math.cos(a), s = Math.sin(a);
          for (let row = 0; row < (angry ? 3 : 2); row++) for (let i = -4; i <= 4; i++) { if (i === gap || (!angry && i === gap + 1)) continue; const u = (row - 0.5) * 46, w = i * 35; this.arm(h.x + c * u - s * w, h.y + (s * u + c * w) * 0.9, 0.95 + row * 0.42, f.dmg); }
          f.timer = 1.9 * pace; if (++f.count >= 3) rest(2);
        }
      } else {
        // Blows the light low and sends rings with a door in them.
        v = 0;
        if (f.count === 0) { if (f.timer < 0) { f.count = 1; f.timer = 0.9; this.dark = angry ? 6.5 : 5; this.events.push({ t: 'dark' }); for (let i = 0; i < 4; i++) { const p = this.edge(this.rng.range(0, TAU), 10); this.addFoe('schuechterling', p.x, p.y); } } }
        else if (f.timer < 0) { const n = 26, door = aim + this.rng.range(-0.8, 0.8); for (let i = 3; i < n - 2; i++) this.foeShot(f.x, f.y - 14, door + (i / n) * TAU, 66, f.dmg); f.timer = 1.15 * pace; if (++f.count > (angry ? 5 : 3)) rest(2.4); }
      }
    } else {
      if (f.mode === 1) { v = 0; if (f.timer < 0) { this.warn(this.hero.x, this.hero.y, 27, 0.9, f.dmg); this.warn(this.hero.x + this.rng.range(-75, 75), this.hero.y + this.rng.range(-75, 75), 27, 1.05, f.dmg); f.timer = 0.38 * pace; if (++f.count >= (angry ? 11 : 7)) rest(2.2); } }
      else if (f.mode === 2) {
        v = 0;
        if (f.count % 2 === 0) { if (f.tx === 0 && f.ty === 0) { f.tx = ux; f.ty = uy; this.zones.push({ kind: 'strich', x: f.x, y: f.y, x2: f.x + ux * 210, y2: f.y + uy * 210, r: 21, age: 0, life: 0.6 * pace, dmg: 0, tick: 0, evo: false, foe: true }); } if (f.timer < 0) { f.count++; f.timer = 0.8; } }
        else { f.x += f.tx * 260 * dt; f.y += f.ty * 260 * dt; if (f.timer < 0) { f.tx = f.ty = 0; ring(angry ? 12 : 8, 70, aim); f.timer = 0.6 * pace; if (++f.count >= 6) rest(2); } }
      } else { v = 0; if (f.timer < 0) { ring(angry ? 5 : 4, 80, f.count * 0.31); f.timer = 0.13; if (++f.count >= (angry ? 26 : 18)) rest(2.4); } }
    }
    if (f.mode === 0) { f.x += ux * v * dt; f.y += uy * v * dt; }
    f.heading = f.mode === 2 && (f.tx || f.ty) ? Math.atan2(f.ty, f.tx) : aim;
    f.vx = f.mode === 1 && f.kind === 'moorkoenig' ? f.vx : ux * v;
  }

  hit(f: Foe, dmg: number, kx = 0, ky = 0, push = 0) {
    if (f.hp <= 0 || f.ghost > 0) return;
    if (f.trick && f.trick.shell > 0) { const gone = --f.trick.shell === 0; if (gone) { f.trick.t = 7; f.stun = 0.8; } this.events.push({ t: 'shell', x: f.x, y: f.y, gone }); return; }
    const lucky = this.has('volltreffer'), crit = this.rng.chance(0.05 + this.stats.luck * 0.5 + (lucky ? 0.08 : 0));
    if (crit) dmg *= lucky ? 4 : 2;
    if (this.slumber > 0) dmg *= 1.6;
    dmg *= this.rng.range(0.9, 1.1);
    this.dealt[this.source] = (this.dealt[this.source] ?? 0) + Math.min(dmg, f.hp);
    f.hp -= dmg; f.hurt = 0.12;
    if (f !== this.boss) { if (f.hp < f.maxHp * (f.elite ? 0.08 : 0.2) && this.has('augen')) f.hp = 0; if (!f.elite && this.has('gaehnen') && this.rng.chance(0.1)) f.stun = Math.max(f.stun, 1); }
    const p = push * f.def.push * (f.elite ? 0.25 : 1);
    if (p) { const l = Math.hypot(kx, ky) || 1; f.kx += (kx / l) * p; f.ky += (ky / l) * p; }
    this.events.push({ t: 'hit', id: f.id, x: f.x, y: f.y, dmg: Math.max(1, Math.round(dmg)), crit, big: f === this.boss });
    if (f.hp <= 0) this.toSleep(f);
  }
  private toSleep(f: Foe) {
    this.sleep++; this.tally[f.kind] = (this.tally[f.kind] ?? 0) + 1;
    this.events.push({ t: 'sleep', x: f.x, y: f.y, foe: f.kind, elite: f.elite });
    const luck = 1 + this.stats.luck;
    if (this.has('snack') && this.sleep % 40 === 0) this.heal(8);
    if (this.has('kissen') && this.feathers.length < 12 && this.rng.chance(0.35)) this.feathers.push({ x: f.x, y: f.y });
    if (f === this.boss) {
      this.dark = 0; this.boss = null; this.bosses++; this.bossDone++; this.foeShots.length = 0; this.zones = this.zones.filter((z) => !z.foe); this.dust += 40 + 20 * this.bosses;
      this.events.push({ t: 'bossdown', x: f.x, y: f.y });
      if (!this.setup.endless) { this.phase = 'won'; this.events.push({ t: 'won' }); } else { this.drop('truhe', f.x, f.y); if (this.dreams.length < 12) this.dreamsDue++; }
      return;
    }
    if (f.def.brain === 'thief') { this.thieves++; for (let i = 0; i < 7; i++) this.drop('staub', f.x + this.rng.range(-20, 20), f.y + this.rng.range(-16, 16), 2); this.drop('herz', f.x, f.y); if (this.guest?.foe === f) this.guestDone(f.x, f.y); return; }
    if (f.elite) { this.drop('truhe', f.x, f.y); this.drop('staub', f.x + 8, f.y, 5); return; }
    this.drop('funkel', f.x, f.y, f.def.xp === 1 ? 1 : f.def.xp === 2 ? 3 : 8, f.def.xp);
    if (this.rng.chance((this.moon >= 4 ? 0.003 : 0.007) * luck)) this.drop('herz', f.x + 6, f.y);
    if (this.rng.chance(0.022 * luck)) this.drop('staub', f.x - 6, f.y, 1);
    if (this.rng.chance(0.0022 * luck)) this.drop('magnet', f.x, f.y + 6);
    if (f.def.splits) for (const s of [-1, 1]) { const c = this.addFoe(f.def.splits, f.x + s * 5, f.y); c.kx = s * 90; c.stun = 0.25; }
    if (f.def.spores && this.inView(f)) this.zones.push({ kind: 'sporen', x: f.x, y: f.y, r: 24, age: 0, life: 2.4, dmg: f.dmg * 0.4, tick: 0.7, evo: false, foe: true });
  }
  private hurtHero(raw: number) {
    const h = this.hero;
    if (h.safe > 0 || this.phase !== 'play') return;
    if (this.rng.chance(this.stats.dodge)) { h.safe = 0.55; this.events.push({ t: 'dodge' }); return; }
    if (this.has('seifenhaut') && h.skin <= 0) { h.skin = 12; h.safe = 0.8; this.events.push({ t: 'skin' }); return; }
    const dmg = Math.max(1, Math.round(raw - this.stats.armor));
    h.hp -= dmg; h.safe = 0.55; h.hurt = 0.35;
    this.events.push({ t: 'ouch', dmg });
    if (h.hp > 0) { if (this.has('trotz')) { this.source = 'traum'; this.blast(84, (30 + this.time * 0.25) * this.stats.might, 300); this.events.push({ t: 'boom', x: h.x, y: h.y, r: 84, kind: 'licht' }); } return; }
    if (this.revives > 0) { this.revives--; h.hp = Math.round(h.maxHp * 0.6); h.safe = 3; this.source = 'licht'; this.blast(150, 200, 260); this.foeShots.length = 0; this.events.push({ t: 'revive' }); return; }
    h.hp = 0; this.phase = 'dead'; this.events.push({ t: 'dead' });
  }
  private blast(r: number, dmg: number, push: number) {
    const { x, y } = this.hero;
    this.near(x, y, r, (f) => { this.hit(f, dmg, f.x - x, f.y - y, push); f.stun = Math.max(f.stun, f === this.boss ? 0 : 1); });
  }
  /** The big light the player saves up for. */
  releaseNova() {
    if (this.nova < NOVA_COST || this.phase !== 'play') return false;
    const h = this.hero, dmg = (60 + this.time * 0.35) * this.stats.might, { area } = this.stats, { hero } = this.setup;
    this.nova = this.has('nachhall') ? NOVA_COST / 2 : 0; h.safe = Math.max(h.safe, 0.8);
    this.events.push({ t: 'nova' });
    this.foeShots = this.foeShots.filter((s) => dist2(s.x, s.y, h.x, h.y) > 170 ** 2);
    this.source = 'nova'; this.blast(88 * area, dmg * 0.7, 330);
    const stats = (speed: number, k: number, pierce = 9999, lasting = 1): WeaponStats => ({ dmg: dmg * k, cd: 1, n: 1, area: 1, speed, pierce, lasting });
    if (hero === 'fox' || hero === 'hedgehog') this.power = { kind: hero, left: hero === 'fox' ? 0.5 : 3.4, tick: 0, hits: new Map() };
    else if (hero === 'rabbit') for (let i = 0; i < 12; i++) this.shot('ruebe', (i / 12) * TAU, stats(330, 0.6), 13 * area, true, 60).by = 'nova';
    else if (hero === 'frog') {
      const r = 150 * area; this.near(h.x, h.y, r, (f) => { if (f !== this.boss) f.stun = Math.max(f.stun, 1.75); });
      this.zones.push({ kind: 'fang', x: h.x, y: h.y, r, age: 0, life: 1.6, dmg: dmg * 1.4, tick: 0, evo: true, foe: false, by: 'nova' });
    } else if (hero === 'cat') for (let i = 0; i < 3; i++) { const o = this.shot('wolle', h.aim + (i - 1) * 0.8, stats(240, 0.62, 9999, 4.6), 17 * area, true, 130); o.bounce = true; o.by = 'nova'; }
    else {
      this.slumber = 3.8; this.foeShots.length = 0;
      for (const f of this.foes) if (f !== this.boss && this.inView(f, 20)) f.stun = Math.max(f.stun, 3.8);
      for (let i = 0; i < 2; i++) this.zones.push({ kind: 'klang', x: h.x, y: h.y - 4, r: 165 * area, age: -i * 0.5, life: 1.3, dmg: dmg * 0.7, tick: 0, evo: true, foe: false, hits: new Set(), by: 'nova' });
    }
    return true;
  }
  /** Fips races ahead and leaves embers, Igor rolls wherever he is steered. */
  private runPower(p: NonNullable<World['power']>, dt: number) {
    const h = this.hero, fox = p.kind === 'fox', { area } = this.stats, dmg = (60 + this.time * 0.35) * this.stats.might;
    p.left -= dt; h.safe = Math.max(h.safe, 0.15); this.source = 'nova';
    if (fox) { h.x += Math.cos(h.aim) * 330 * dt; h.y += Math.sin(h.aim) * 330 * dt; }
    if ((p.tick -= dt) < 0 && fox) { p.tick = 0.05; this.zones.push({ kind: 'glut', x: h.x, y: h.y, r: 19 * area, age: 0, life: 2.8, dmg: dmg * 0.16, tick: 0.35, evo: false, foe: false, by: 'nova' }); }
    this.near(h.x, h.y, 21 * area, (f) => {
      if ((p.hits.get(f.id) ?? -9) + (fox ? 9 : 0.22) > this.time) return;
      p.hits.set(f.id, this.time); this.hit(f, dmg * (fox ? 1.1 : 0.42), f.x - h.x, f.y - h.y, 260);
    });
    if (p.left > 0) return;
    this.power = null; h.safe = Math.max(h.safe, 0.7);
    this.blast(80 * area, dmg * 0.6, 300); this.events.push({ t: 'boom', x: h.x, y: h.y, r: 80 * area, kind: 'licht' });
  }

  /* ------------------------------------------------ dreams, wind, friends */
  private runDreams(dt: number) {
    const h = this.hero, { might, area } = this.stats;
    // Feathers wait a step, so a pillow fight spreads instead of ending in one flash.
    for (const p of this.feathers.splice(0, 3)) { this.source = 'traum'; this.near(p.x, p.y, 34 * area, (f) => this.hit(f, (14 + this.time * 0.17) * might, f.x - p.x, f.y - p.y, 120)); this.events.push({ t: 'boom', x: p.x, y: p.y, r: 34 * area, kind: 'kissen' }); }
    if (this.has('glutpfoten') && h.moving && (this.trailIn -= dt) < 0) { this.trailIn = 0.24; this.zones.push({ kind: 'glut', x: h.x, y: h.y + 2, r: 14 * area, age: 0, life: 2, dmg: (5 + this.time * 0.055) * might, tick: 0.35, evo: false, foe: false, by: 'traum' }); }
  }
  private wish() {
    if (!this.has('wunsch') || ++this.wishes % 15) return;
    const t = this.rng.shuffle(this.foes.filter((f) => f.hp > 0 && this.inView(f, -6))).slice(0, 3);
    t.forEach((f, i) => this.zones.push({ kind: 'stern', x: f.x, y: f.y, r: 26 * this.stats.area, age: -i * 0.1, life: 0.42, dmg: (34 + this.time * 0.35) * this.stats.might, tick: 0, evo: false, foe: false, by: 'traum' }));
  }
  private runWind(dt: number) {
    if (this.stage.gusts && !this.gust && !this.boss && (this.gustIn -= dt) < 0) { this.gustIn = this.rng.range(20, 30); this.gust = { a: this.rng.range(0, TAU), left: 4.5 }; this.events.push({ t: 'gust', a: this.gust.a }); }
    const g = this.gust;
    if (!g) return;
    if ((g.left -= dt) < 0) { this.gust = null; return; }
    const k = Math.min(1, g.left, 4.5 - g.left) * dt, x = Math.cos(g.a) * k, y = Math.sin(g.a) * k;
    this.hero.x += x * 26; this.hero.y += y * 26;
    for (const f of this.foes) { f.x += x * 34 * f.def.push; f.y += y * 34 * f.def.push; }
    for (const d of this.drops) if (!d.pulled && d.kind !== 'truhe') { d.x += x * 34; d.y += y * 34; }
  }
  private runPal(dt: number) {
    const p = this.pal, h = this.hero;
    if (!p) return;
    const F = FRIENDS[p.kind]!, best = this.has('freund') ? 2 : 1, dmg = (14 + this.time * 0.24) * this.stats.might * best;
    p.px = p.x; p.py = p.y; p.age += dt; p.timer -= dt * best; this.source = 'freund';
    const go = (x: number, y: number, v: number) => { const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d > 1) { const s = Math.min(d, v * dt); p.x += (dx / d) * s; p.y += (dy / d) * s; if (d > 5) p.heading = Math.atan2(dy, dx); } return d; };
    const did = (pause = F.every) => { p.mode = 0; p.z = 0; p.foe = null; p.timer = pause; this.events.push({ t: 'pal', work: F.work, x: p.x, y: p.y }); };
    if (Math.hypot(h.x - p.x, h.y - p.y) > 260) { p.x = p.px = h.x - 16; p.y = p.py = h.y + 6; p.mode = 0; }
    if (p.mode === 0) {
      const bx = h.x - Math.cos(h.aim) * 25, by = h.y - Math.sin(h.aim) * 20 + 4, d = Math.hypot(bx - p.x, by - p.y);
      if (d > 7) go(bx, by, 30 + d * 3.2);
      if (p.timer > 0) return;
      const near = () => this.nearest(h.x, h.y, 1, 118)[0];
      switch (F.work) {
        case 'bump': case 'stomp': { const f = near(); if (f) { p.mode = 1; p.foe = f; p.tx = p.x; p.ty = p.y; p.timer = F.work === 'stomp' ? 0.5 * best : 1.2 * best; } else p.timer = 0.2; break; }
        case 'fetch': { const reach = 40 * this.stats.magnet; let q = Infinity; for (const x of this.drops) { if (x.pulled || x.kind === 'truhe' || x.kind === 'glas' || !this.inView(x, -8)) continue; const e = dist2(x.x, x.y, h.x, h.y) - (x.kind === 'funkel' ? x.value * 400 : 9000); if (dist2(x.x, x.y, h.x, h.y) > reach * reach && e < q) { q = e; p.tx = x.x; p.ty = x.y; p.mode = 1; p.timer = 2 * best; } } if (!p.mode) p.timer = 0.3; break; }
        case 'doze': if (this.nearest(p.x, p.y, 1, 60)[0]) { this.near(p.x, p.y, 70, (f) => { if (f !== this.boss) f.stun = Math.max(f.stun, f.elite ? 0.7 : 1.7); this.hit(f, dmg * 0.6); }); did(); } else p.timer = 0.2; break;
        case 'dig': p.mode = 1; p.timer = 0.9 * best; break;
        case 'scare': if (this.nearest(h.x, h.y, 1, 44)[0]) { this.near(h.x, h.y, 62, (f) => this.hit(f, dmg * 0.7, f.x - h.x, f.y - h.y, 300)); did(); } else p.timer = 0.1; break;
        case 'throw': { const f = this.nearest(p.x, p.y, 1, 150)[0]; if (f) { const o = this.shot('schnee', Math.atan2(f.y - 5 - p.y, f.x - p.x), { dmg, cd: 1, n: 1, area: 1, speed: 210, pierce: 2, lasting: 0.9 }, 5, false, 90, { x: p.x, y: p.y - 5 }); o.by = 'freund'; p.heading = Math.atan2(f.y - p.y, f.x - p.x); did(); } else p.timer = 0.2; break; }
        case 'heal': if (h.hp < h.maxHp) { this.heal(1 + Math.round(h.maxHp * 0.02 * best)); did(); } else p.timer = 0.5; break;
        case 'steal': this.drop('staub', p.x, p.y + 4, best); did(); break;
        case 'zap': {
          const pts = [p.x, p.y - 12], seen = new Set<number>(); let f: Foe | undefined = this.nearest(p.x, p.y, 1, 110)[0];
          if (!f) { p.timer = 0.2; break; }
          for (let i = 0; i < 4 && f; i++) { const at: Foe = f; pts.push(at.x, at.y - 6); seen.add(at.id); this.hit(at, dmg); f = this.nearest(at.x, at.y, 6, 60).find((x) => !seen.has(x.id)); }
          this.events.push({ t: 'bolt', pts }); did();
        }
      }
      return;
    }
    if (F.work === 'dig') { if (p.timer < 0) { const k = this.rng.weighted([['staub', 4], ['funkel', 4], ['herz', 1.6], ['magnet', 0.7]] as const, (x) => x[1])[0]; this.drop(k, p.x, p.y + 6, k === 'staub' ? 3 : k === 'funkel' ? Math.ceil(this.need() * 0.1) : 1, k === 'funkel' ? 3 : 1); did(); } }
    else if (F.work === 'fetch') { if (go(p.tx, p.ty, 250) < 6 || p.timer < 0) { for (const x of this.drops) if (!x.pulled && x.kind !== 'truhe' && x.kind !== 'glas' && dist2(x.x, x.y, p.x, p.y) < 34 * 34) { x.pulled = true; x.v = 120; } did(); } }
    else if (F.work === 'stomp') { const f = p.foe!, k = clamp(1 - p.timer / (0.5 * best)); p.x = p.tx + (f.x - p.tx) * k; p.y = p.ty + (f.y - p.ty) * k; p.z = Math.sin(k * Math.PI) * 30; if (k >= 1) { this.near(p.x, p.y, 36, (x) => { this.hit(x, dmg * 1.3, x.x - p.x, x.y - p.y, 130); if (x !== this.boss) x.stun = Math.max(x.stun, 0.4); }); did(); } }
    else { const f = p.foe!; if (f.hp <= 0 || p.timer < 0) did(0.2); else if (go(f.x, f.y, 270) < f.def.r + 6) { this.hit(f, dmg * 1.5, f.x - h.x, f.y - h.y, 210); did(); } }
  }

  /* ------------------------------------------------ gifts */
  private shot(kind: Shot['kind'], a: number, s: WeaponStats, r: number, evo: boolean, push: number, from: { x: number; y: number } = this.hero, lift = 9) {
    const y = from === this.hero ? from.y - lift : from.y, v = s.speed;
    const o: Shot = { kind, x: from.x, y, px: from.x, py: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, dmg: s.dmg, r, pierce: s.pierce, life: s.lasting, age: 0, id: this.nextId++, evo, hits: new Set(), back: false, push };
    if (this.shots.length < 260) this.shots.push(o);
    return o;
  }
  private fire(dt: number) {
    const h = this.hero;
    for (const w of this.weapons) {
      const s = this.weaponStats(w), evo = w.level > TOP_LEVEL;
      this.source = w.id;
      w.spin += dt * s.speed;
      if (w.id === 'gluehwurm') { this.fireflies(w, s, evo); continue; }
      if (w.id === 'wolke') { this.thunder(w, s, evo, dt); continue; }
      if ((w.timer -= dt) > 0) continue;
      let used = true;
      switch (w.id) {
        case 'funke': {
          const t = this.nearest(h.x, h.y, s.n, 170);
          if (!(used = t.length > 0)) break;
          for (let i = 0; i < s.n; i++) { const f = t[i % t.length], again = Math.floor(i / t.length); this.shot('funke', Math.atan2(f.y - 6 - (h.y - 9), f.x - h.x) + (again ? (again % 2 ? 1 : -1) * 0.16 * Math.ceil(again / 2) : 0), s, 5 * s.area, evo, 45); }
          break;
        }
        case 'ruebe': {
          const [f] = this.nearest(h.x, h.y, 1, 190), a = f ? Math.atan2(f.y - h.y, f.x - h.x) : h.aim;
          for (let i = 0; i < s.n; i++) this.shot('ruebe', a + (i / s.n) * (s.n > 2 ? TAU : 0.6), s, 8 * s.area, evo, 60);
          break;
        }
        case 'stachel':
          if (evo) for (let i = 0; i < s.n; i++) this.shot('stachel', w.spin * 0.02 + (i / s.n) * TAU, s, 5 * s.area, true, 30);
          else for (let i = 0; i < s.n; i++) this.shot('stachel', w.spin * 0.007 + (i / s.n) * TAU, s, 5 * s.area, false, 70);
          break;
        case 'blase': {
          const t = this.nearest(h.x, h.y, s.n, 170);
          for (let i = 0; i < s.n; i++) this.shot('blase', t[i] ? Math.atan2(t[i].y - h.y, t[i].x - h.x) : this.rng.range(0, TAU), s, 8, evo, 0);
          break;
        }
        case 'stern': {
          const t = this.rng.shuffle(this.foes.filter((f) => f.hp > 0 && this.inView(f, -6))).slice(0, s.n);
          if (!(used = t.length > 0)) break;
          t.forEach((f, i) => this.zones.push({ kind: 'stern', x: f.x + f.vx * 0.3, y: f.y + f.vy * 0.3, r: 21 * s.area, age: -i * 0.09, life: 0.42, dmg: s.dmg, tick: 0, evo, foe: false }));
          break;
        }
        case 'schein':
          this.near(h.x, h.y, 38 * s.area, (f) => { if (evo && f.hp > 0) this.killHeal += 0.012; this.hit(f, s.dmg, f.x - h.x, f.y - h.y, 14); });
          if (this.killHeal >= 1) { this.heal(1); this.killHeal -= 1; }
          break;
        case 'pilz':
          for (let i = 0; i < s.n; i++) { const a = this.rng.range(0, TAU), d = i ? this.rng.range(16, 34) : 0; this.plant(h.x + Math.cos(a) * d, h.y + Math.sin(a) * d, s, evo); }
          break;
        case 'wind':
          for (let i = 0; i < s.n; i++) this.shot('wind', h.aim + (s.n === 2 ? i * Math.PI : (i / s.n) * TAU), s, 15 * s.area, evo, 190, this.hero, 4);
          break;
      }
      if (w.id === 'wolle') { const t = this.nearest(h.x, h.y, s.n, 180); if ((used = t.length > 0)) for (let i = 0; i < s.n; i++) { const f = t[i % t.length]; this.shot('wolle', Math.atan2(f.y - h.y + 4, f.x - h.x) + (i >= t.length ? this.rng.range(-0.5, 0.5) : 0), s, 7 * s.area, evo, 70); } }
      else if (w.id === 'melodie') for (let i = 0; i < s.n; i++) this.zones.push({ kind: 'klang', x: h.x, y: h.y - 4, r: 84 * s.area, age: -i * 0.24, life: (84 * s.area) / s.speed, dmg: s.dmg, tick: 0, evo, foe: false, hits: new Set() });
      else if (w.id === 'flieger') for (let i = 0; i < s.n; i++) { const o = this.shot('flieger', w.spin * 0.01 + (i / s.n) * TAU, s, 7 * s.area, evo, 40); o.turn = 1.9 / s.area; }
      w.timer = used ? s.cd : 0.12;
      if (used && w.id !== 'schein' && this.has('echo') && (w.count = (w.count ?? 0) + 1) % 3 === 0) w.timer = Math.min(0.16, s.cd);
      if (used && w.id !== 'schein') this.events.push({ t: 'shoot', kind: w.id, x: h.x, y: h.y });
    }
  }
  private plant(x: number, y: number, s: WeaponStats, evo: boolean) {
    if (this.zones.reduce((n, z) => n + Number(z.kind === 'pilz'), 0) > 28) return;
    this.zones.push({ kind: 'pilz', x, y, r: 26 * s.area, age: 0, life: 9, dmg: s.dmg, tick: s.lasting, evo, foe: false });
  }
  /** Positions of the orbiting fireflies, shared with the renderer. */
  orbit(w: { level: number; id: WeaponId; spin: number }): { x: number; y: number }[] {
    const s = this.weaponStats(w), evo = w.level > TOP_LEVEL, out = [];
    for (let i = 0; i < s.n; i++) {
      const outer = evo && i % 2 === 1, m = evo ? s.n / 2 : s.n, k = evo ? Math.floor(i / 2) : i, a = (outer ? -0.8 : 1) * w.spin + (k / m) * TAU, r = (outer ? 52 : 34) * s.area;
      out.push({ x: this.hero.x + Math.cos(a) * r, y: this.hero.y - 6 + Math.sin(a) * r * 0.85 });
    }
    return out;
  }
  private fireflies(w: World['weapons'][number], s: WeaponStats, evo: boolean) {
    for (const p of this.orbit(w)) this.near(p.x, p.y, evo ? 8 : 6, (f) => {
      const by = (f.hitBy ??= new Map());
      if ((by.get(0) ?? -9) + s.cd > this.time) return;
      by.set(0, this.time); this.hit(f, s.dmg, f.x - this.hero.x, f.y - this.hero.y, 85);
    });
  }
  private thunder(w: World['weapons'][number], s: WeaponStats, evo: boolean, dt: number) {
    const want = evo ? 2 : 1, h = this.hero;
    while (this.clouds.length < want) this.clouds.push({ x: h.x, y: h.y - 30, px: h.x, py: h.y - 30, timer: 0.4 + this.clouds.length * 0.4 });
    this.clouds.forEach((c, i) => {
      c.px = c.x; c.py = c.y;
      const [t] = this.nearest(c.x, c.y + 24, 1, 120), home = { x: h.x + (i ? 34 : -34), y: h.y - 34 }, go = t && this.inView(t) ? { x: t.x, y: t.y - 28 } : home, k = 1 - Math.exp(-3.2 * dt);
      c.x += (go.x - c.x) * k; c.y += (go.y - c.y) * k;
      if ((c.timer -= dt) > 0) return;
      const first = this.nearest(c.x, c.y + 24, 1, 58)[0];
      if (!first) { c.timer = 0.1; return; }
      c.timer = s.cd;
      const pts = [c.x, c.y + 3], seen = new Set<number>();
      let at: Foe | undefined = first;
      for (let n = 0; n <= s.n && at; n++) { pts.push(at.x, at.y - 6); seen.add(at.id); const from: Foe = at; at.stun = Math.max(at.stun, at === this.boss ? 0 : 0.25); this.hit(at, s.dmg); at = this.nearest(from.x, from.y, 8, 62 * s.area).find((f) => !seen.has(f.id)); }
      this.events.push({ t: 'bolt', pts }, { t: 'shoot', kind: 'wolke', x: c.x, y: c.y });
    });
    void w;
  }

  private moveShots(dt: number) {
    const h = this.hero, born: (() => void)[] = [];
    for (const s of this.shots) {
      this.source = s.by ?? (s.kind === 'schnee' ? 'freund' : s.kind);
      s.px = s.x; s.py = s.y; s.age += dt; s.life -= dt;
      if (s.kind === 'ruebe') {
        const out = 0.52 * this.stats.lasting;
        if (!s.back && s.age > out) { s.back = true; s.hits.clear(); if (s.evo) s.dmg *= 2; }
        if (s.back) { const dx = h.x - s.x, dy = h.y - 9 - s.y, d = Math.hypot(dx, dy) || 1, v = 120 + (s.age - out) * 260; s.vx = (dx / d) * v; s.vy = (dy / d) * v; if (d < 10 || s.age > 6) s.life = -1; else s.life = 1; }
        else { const k = Math.exp(-2.1 * dt); s.vx *= k; s.vy *= k; s.life = 1; }
      } else if (s.kind === 'funke' && s.evo) {
        const [t] = this.nearest(s.x, s.y, 3, 90).filter((f) => !s.hits.has(f.id));
        if (t) { const a = Math.atan2(t.y - 6 - s.y, t.x - s.x), v = Math.hypot(s.vx, s.vy), k = Math.min(1, 7 * dt); s.vx += (Math.cos(a) * v - s.vx) * k; s.vy += (Math.sin(a) * v - s.vy) * k; }
      } else if (s.kind === 'flieger') {
        // A curve that opens slowly draws a rosette around the hero.
        const a = s.turn! * dt; [s.vx, s.vy] = [s.vx * Math.cos(a) - s.vy * Math.sin(a), s.vx * Math.sin(a) + s.vy * Math.cos(a)]; s.x += (h.x - h.px) * 0.8; s.y += (h.y - h.py) * 0.8;
      } else if (s.kind === 'blase') { s.vx *= Math.exp(-0.5 * dt); s.vy = s.vy * Math.exp(-0.5 * dt) + Math.sin(s.age * 3 + s.id) * 8 * dt; }
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.bounce) {
        const w = this.view.w / 2 - s.r, t = this.view.h / 2 - s.r;
        if (Math.abs(s.x - h.x) > w && (s.x - h.x) * s.vx > 0) { s.vx = -s.vx; s.hits.clear(); } if (Math.abs(s.y - h.y) > t && (s.y - h.y) * s.vy > 0) { s.vy = -s.vy; s.hits.clear(); }
        s.x += (h.x - h.px) * 0.6; s.y += (h.y - h.py) * 0.6;
      }
      const wind = s.kind === 'wind', r = wind ? s.r * (0.6 + s.age * 1.1) : s.r;
      let popped = false;
      this.near(s.x, s.y + 5, r, (f) => {
        if (s.life <= 0 || popped || s.hits.has(f.id) || f.ghost > 0) return;
        s.hits.add(f.id);
        if (s.kind === 'blase') { popped = true; return; }
        this.hit(f, s.dmg, s.kind === 'stachel' || wind ? s.vx : f.x - h.x, s.kind === 'stachel' || wind ? s.vy : f.y - h.y, s.push);
        if (--s.pierce <= 0) s.life = -1;
        else if (s.kind === 'wolle' && !s.bounce) {
          if (s.evo) s.r = Math.min(14, s.r + 0.6);
          const next = this.nearest(s.x, s.y, 6, 130).find((q) => !s.hits.has(q.id)) ?? null, v = Math.hypot(s.vx, s.vy), a = next ? Math.atan2(next.y - s.y - 5, next.x - s.x) : this.rng.range(0, TAU);
          if (!next) { s.hits.clear(); s.hits.add(f.id); }
          s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; popped = true;
        }
      });
      if (s.kind === 'blase' && (popped || s.life <= 0)) {
        s.life = -1;
        const st = this.weapons.find((w) => w.id === 'blase'), a = st ? this.weaponStats(st).area : 1, R = (s.mini ? 17 : 25) * a;
        this.near(s.x, s.y + 5, R, (f) => { this.hit(f, s.dmg); if (f !== this.boss) f.stun = Math.max(f.stun, f.elite ? 0.3 : 0.9); });
        this.events.push({ t: 'boom', x: s.x, y: s.y, r: R, kind: 'blase' });
        if (s.evo && !s.mini && st) born.push(() => { for (let i = 0; i < 3; i++) { const m = this.shot('blase', (i / 3) * TAU + s.id, { ...this.weaponStats(st), dmg: s.dmg * 0.45, lasting: 0.9 }, 6, true, 0, s); m.mini = true; } });
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
    born.forEach((f) => f());
  }
  private moveFoeShots(dt: number) {
    const h = this.hero;
    for (const s of this.foeShots) {
      s.px = s.x; s.py = s.y; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      if (dist2(s.x, s.y, h.x, h.y - 7) < (s.r + 4) ** 2) { if (h.safe <= 0) { s.life = -1; this.hurtHero(s.dmg); } }
    }
    this.foeShots = this.foeShots.filter((s) => s.life > 0);
  }
  private runZones(dt: number) {
    const h = this.hero, born: Zone[] = [], again: { x: number; y: number }[] = [];
    for (const z of this.zones) {
      const was = z.age;
      this.source = z.by ?? (z.kind === 'klang' ? 'melodie' : z.kind === 'glut' || z.kind === 'stern' ? 'stern' : 'pilz');
      z.age += dt;
      if (z.kind === 'stern' && z.age >= z.life) {
        this.near(z.x, z.y, z.r, (f) => this.hit(f, z.dmg, f.x - z.x, f.y - z.y, 80));
        this.events.push({ t: 'boom', x: z.x, y: z.y, r: z.r, kind: 'stern' });
        if (z.evo) born.push({ ...z, kind: 'glut', r: z.r * 0.8, age: 0, life: 2, dmg: z.dmg * 0.22, tick: 0.4 });
      } else if (z.kind === 'klang' && z.age > 0) {
        const R = z.r * (z.age / z.life);
        this.near(z.x, z.y, R, (f) => { if (z.hits!.has(f.id) || dist2(f.x, f.y, z.x, z.y) < (R - 26) ** 2) return; z.hits!.add(f.id); this.hit(f, z.dmg, f.x - z.x, f.y - z.y, 40); if (f !== this.boss) f.stun = Math.max(f.stun, z.evo ? 0.8 : 0.3); });
      } else if (z.kind === 'arm' && was < z.life - 0.35 && z.age >= z.life - 0.35) {
        if (dist2(h.x, h.y, z.x, z.y) < (z.r + 3) ** 2) this.hurtHero(z.dmg);
        this.events.push({ t: 'pop', x: z.x, y: z.y });
      } else if (z.kind === 'blitz' && z.age >= z.life) {
        if (dist2(h.x, h.y, z.x, z.y) < (z.r + 2) ** 2) this.hurtHero(z.dmg);
        this.events.push({ t: 'bolt', pts: [z.x + 14, z.y - 170, z.x - 8, z.y - 90, z.x, z.y] }, { t: 'boom', x: z.x, y: z.y, r: z.r, kind: 'warnung' }, { t: 'shoot', kind: 'wolke', x: z.x, y: z.y });
      } else if (z.kind === 'fang' && z.age >= z.life) {
        this.near(z.x, z.y, z.r, (f) => this.hit(f, z.dmg, f.x - z.x, f.y - z.y, 60));
        this.events.push({ t: 'boom', x: z.x, y: z.y, r: z.r, kind: 'fang' });
      } else if (z.kind === 'warnung' && z.age >= z.life) {
        if (dist2(h.x, h.y, z.x, z.y) < z.r ** 2) this.hurtHero(z.dmg);
        this.events.push({ t: 'boom', x: z.x, y: z.y, r: z.r, kind: 'warnung' });
      } else if (z.kind === 'pilz' && z.age > 0.45) {
        let touched = false;
        this.near(z.x, z.y, 9, () => { touched = true; });
        if (!touched) continue;
        z.life = 0;
        this.near(z.x, z.y, z.r, (f) => this.hit(f, z.dmg, f.x - z.x, f.y - z.y, 50));
        this.events.push({ t: 'boom', x: z.x, y: z.y, r: z.r, kind: 'pilz' });
        born.push({ ...z, kind: 'sporen', age: 0, life: z.tick, dmg: z.dmg * 0.22, tick: 0.35 });
        if (z.evo && this.rng.chance(0.5)) again.push(z, z);
      } else if ((z.kind === 'sporen' || z.kind === 'glut') && Math.floor(was / z.tick) !== Math.floor(z.age / z.tick)) {
        if (z.foe) { if (dist2(h.x, h.y, z.x, z.y) < z.r ** 2) this.hurtHero(z.dmg); }
        else this.near(z.x, z.y, z.r, (f) => this.hit(f, z.dmg));
      }
    }
    this.zones = this.zones.filter((z) => z.age < z.life);
    this.zones.push(...born);
    const w = this.weapons.find((x) => x.id === 'pilz');
    if (w) for (const p of again) { const a = this.rng.range(0, TAU); this.plant(p.x + Math.cos(a) * 36, p.y + Math.sin(a) * 36, this.weaponStats(w), true); }
  }
  private runLanterns(dt: number) {
    const h = this.hero;
    for (const l of this.lanterns) {
      if (l.lit) continue;
      const close = dist2(h.x, h.y, l.x, l.y) < 36 * 36;
      l.progress = clamp(l.progress + (close ? dt / 1.5 : -dt / 3));
      if (l.progress < 1) continue;
      l.lit = true; this.source = 'licht'; this.refresh(); this.heal(25); this.nova = Math.min(NOVA_COST, this.nova + 20);
      this.near(l.x, l.y, 105, (f) => { this.hit(f, 40 + this.time * 0.3, f.x - l.x, f.y - l.y, 260); if (f !== this.boss) f.stun = 1.2; });
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; this.drop('staub', l.x + Math.cos(a) * 20, l.y + 6 + Math.sin(a) * 16, 2); }
      this.events.push({ t: 'lantern', x: l.x, y: l.y, n: this.lit, light: l.light });
      if (this.lit % 2 === 0) this.dreamsDue++;
      if (this.lanterns.every((x) => x.lit)) { this.drop('truhe', l.x, l.y + 24); this.events.push({ t: 'alllanterns' }); }
    }
  }

  /* ------------------------------------------------ pickups */
  drop(kind: DropKind, x: number, y: number, value = 1, tier: 1 | 2 | 3 = 1) {
    if (kind === 'funkel' && this.drops.length > 240) {
      // Too many to draw: feed an old one that nobody sees.
      const far = this.drops.find((d) => d.kind === 'funkel' && !this.inView(d, 20)) ?? this.drops.find((d) => d.kind === 'funkel');
      if (far) { far.value += value; far.tier = far.value >= 8 ? 3 : 2; return; }
    }
    if (kind === 'funkel') {
      // Neighbours melt together, which keeps the ground readable and collecting quick.
      const near = this.drops.find((d) => d.kind === 'funkel' && !d.pulled && dist2(d.x, d.y, x, y) < (15 + clamp((this.drops.length - 40) / 60) * 19) ** 2);
      if (near) { near.value += value; near.tier = near.value >= 10 ? 3 : near.value >= 3 ? 2 : 1; return; }
    }
    this.drops.push({ kind, x, y, px: x, py: y, value, tier, pulled: false, v: 0, age: 0 });
  }
  private runDrops(dt: number) {
    const h = this.hero, reach = 40 * this.stats.magnet;
    let magnet = false;
    const born: Drop[] = [];
    for (const d of this.drops) {
      d.px = d.x; d.py = d.y; d.age += dt;
      const dx = h.x - d.x, dy = h.y - 4 - d.y, q = Math.hypot(dx, dy) || 1;
      if (!d.pulled && d.age > 0.25 && q < (d.kind === 'truhe' ? 18 : d.kind === 'glas' ? 16 : reach)) { d.pulled = true; d.v = -55; }
      if (!d.pulled) continue;
      d.v = Math.min(340, d.v + 620 * dt);
      const step = d.v * dt;
      if (q < 8 || step > q) {
        d.age = -1;
        this.events.push({ t: 'pick', kind: d.kind, tier: d.tier });
        if (d.kind === 'funkel') { this.nova = Math.min(NOVA_COST, this.nova + Math.min(4, d.value) * this.stats.nova); this.addXp(d.value); this.wish(); }
        else if (d.kind === 'herz') this.heal(25);
        else if (d.kind === 'staub') this.dust += d.value;
        else if (d.kind === 'magnet') magnet = true;
        else if (d.kind === 'glas') born.push(d);
        else this.openChest();
      } else { d.x += (dx / q) * step; d.y += (dy / q) * step; }
    }
    if (magnet) for (const d of this.drops) if (d.kind !== 'truhe' && d.kind !== 'glas' && !d.pulled) { d.pulled = true; d.v = 40; }
    this.drops = this.drops.filter((d) => d.age >= 0 && (d.kind !== 'glas' || this.inView(d, 300)));
    for (const d of born) this.openJar(d.x, d.y);
    if ((this.jarIn -= dt) < 0 && !this.boss) {
      this.jarIn = this.rng.range(7, 13) / (this.has('glaeser') ? 3 : 1);
      if (this.drops.filter((d) => d.kind === 'glas').length < (this.has('glaeser') ? 9 : 4)) { const p = this.edge(this.hero.moving ? this.hero.aim + this.rng.range(-1.1, 1.1) : this.rng.range(0, TAU), 14); if (!this.land.wet(p.x, p.y)) this.drop('glas', p.x, p.y); }
    }
  }
  private openJar(x: number, y: number) {
    const what = this.rng.weighted([{ k: 'staub', w: 4 }, { k: 'herz', w: this.moon >= 4 ? 1 : 2.6 }, { k: 'magnet', w: 1.1 }, { k: 'bang', w: 2 }, { k: 'funkel', w: 2.4 }] as const, (o) => o.w).k;
    if (what === 'bang') { this.source = 'licht'; this.blast(92, 34 + this.time * 0.35, 240); }
    else if (what === 'staub') for (let i = 0; i < 3; i++) this.drop('staub', x + (i - 1) * 13, y - 12, 1);
    else if (what === 'funkel') for (let i = 0; i < 4; i++) this.drop('funkel', x + Math.cos(i * 1.57) * 20, y + Math.sin(i * 1.57) * 18, 3, 2);
    else this.drop(what, x, y - 12);
    this.events.push({ t: 'jar', x, y, bang: what === 'bang' });
  }

  /* ------------------------------------------------ guests of the night */
  /** Something always happens once the first lanterns burn, so the middle of the night has goals too. */
  private runGuest(dt: number) {
    const h = this.hero, g = this.guest;
    if (!g) {
      if (this.boss || this.time < GUEST_FIRST + this.guestAt * GUEST_EVERY || (this.bossTime() - this.time < 30 && this.bossTime() > this.time)) return;
      const order = new Rng(this.seed + Math.floor(this.guestAt / 4)).shuffle(['schnuppe', 'lichtlein', 'mondkreis', 'stibitz'] as GuestKind[]);
      this.invite(order[this.guestAt++ % 4]);
      return;
    }
    g.age += dt; g.left -= dt;
    const close = (p: { x: number; y: number }, r: number) => dist2(p.x, p.y, h.x, h.y) < r * r;
    if (g.kind === 'schnuppe') { if (g.age > 1 && close(g, 20)) { for (let i = 0; i < 9; i++) this.drop('funkel', g.x + Math.cos(i * 0.7) * 26, g.y + Math.sin(i * 0.7) * 24, Math.ceil(this.need() * 0.15), 3); this.drop('staub', g.x, g.y - 10, 5); this.guestDone(g.x, g.y); return; } }
    else if (g.kind === 'mondkreis') { if (close(g, 58)) { g.n += dt; if (g.n >= 11) { this.pending++; this.nova = NOVA_COST; this.heal(30); this.guestDone(g.x, g.y); return; } } }
    else if (g.kind === 'stibitz') { g.x = g.foe!.x; g.y = g.foe!.y; }
    else {
      let last: Body = h;
      for (const l of g.lights) {
        l.px = l.x; l.py = l.y;
        if (!l.found) { if (close(l, 24)) { l.found = true; g.n++; this.events.push({ t: 'light', x: l.x, y: l.y, n: g.n }); } else continue; }
        // Found ones walk behind the hero like ducklings.
        const dx = last.x - l.x, dy = last.y - l.y, d = Math.hypot(dx, dy) || 1, k = Math.max(0, d - 15) * Math.min(1, 7 * dt);
        l.x += (dx / d) * k; l.y += (dy / d) * k; last = l;
      }
      const next = g.lights.filter((l) => !l.found).sort((a, b) => dist2(a.x, a.y, h.x, h.y) - dist2(b.x, b.y, h.x, h.y))[0];
      if (next) { g.x = next.x; g.y = next.y; } else { this.drop('truhe', h.x, h.y - 40); this.guestDone(h.x, h.y); return; }
    }
    if (g.left < 0) { if (g.foe) this.foes = this.foes.filter((f) => f !== g.foe); this.events.push({ t: 'guestgone', kind: g.kind }); this.guest = null; }
  }
  private invite(kind: GuestKind) {
    const h = this.hero, spot = (lo: number, hi: number, a = this.rng.range(0, TAU)) => { const d = this.rng.range(lo, hi); return { x: h.x + Math.cos(a) * d, y: h.y + Math.sin(a) * d }; };
    const p = kind === 'schnuppe' ? spot(290, 370) : kind === 'mondkreis' ? spot(120, 170) : spot(100, 110), g: Guest = { kind, ...p, age: 0, left: GUESTS[kind].time, n: 0, lights: [], foe: null };
    if (kind === 'lichtlein') { const turn = this.rng.range(0, TAU); for (let i = 0; i < 5; i++) { const q = spot(130, 230, turn + (i / 5) * TAU); g.lights.push({ ...q, px: q.x, py: q.y, found: false }); } }
    if (kind === 'stibitz') { g.foe = this.addFoe('stibitz', p.x, p.y); g.foe.hp = g.foe.maxHp *= 1.6; }
    this.guest = g;
    this.events.push({ t: 'guest', kind });
  }
  private guestDone(x: number, y: number) { const { kind } = this.guest!; this.guests++; this.guest = null; this.dust += 5; this.events.push({ t: 'guestdone', kind, x, y }); }
  private addXp(n: number) {
    this.xp += n * this.stats.xp;
    while (this.xp >= this.need()) { this.xp -= this.need(); this.level++; this.pending++; }
  }
  private openChest() {
    this.chests++;
    const n = this.rng.chance((this.has('hand') ? 0.35 : 0.1) + this.stats.luck * 0.3) ? 3 : this.rng.chance(0.25 + this.stats.luck * 0.3) || this.has('hand') ? 2 : 1, gifts: Offer[] = [];
    for (let i = 0; i < n; i++) {
      // Chests improve what you carry before they add something new.
      const all = this.gifts(8), o = all.find((x) => x.kind === 'evo') ?? all.find((x) => (x.kind === 'weapon' || x.kind === 'passive') && x.level > 1) ?? all[0];
      this.gain(o); gifts.push(o);
    }
    this.dust += 8;
    this.events.push({ t: 'chest', gifts });
  }
}
