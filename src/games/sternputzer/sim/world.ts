import { Rng, TAU, clamp } from '@kit/math';
import { BOSSES } from './bosses';
import { FOES, GAUGE, H, MAX_POWER, MAX_SHINE, SHIPS, SKY_LINE, W, type BossId, type FoeId, type ScentId, type ShelfId, type ShipId, type WorldId } from './data';
import { PROPS, PULL } from './ground';
import type { PathOf } from './paths';
import { PERKS, PERK_EVERY, PERK_IDS, type PerkId } from './perks';

export type Script = (w: World, f: Foe) => Generator<number, void>;
export interface Wave { at: number; foe: FoeId; n: number; gap: number; path: PathOf; fire?: Script; drop?: 'seife' | 'herz' | 'schaum'; /** Carries a star piece. */ gold?: number }
export type PropKind = 'fluse' | 'pfuetze' | 'schrott' | 'tropfen' | 'eis' | 'sog';
/** Things that float down in one row, at the given places. */
export interface PropWave { at: number; kind: PropKind; xs: number[] }
export interface Prop { id: number; kind: PropKind; x: number; y: number; px: number; py: number; vx: number; vy: number; r: number; hp: number; age: number; flash: number; /** Bullets it has swallowed. */ ate: number; dead: boolean }
export interface Section { waves: Wave[]; props?: PropWave[]; boss?: BossId; /** Pieces the boss gives, one per clean phase. */ gold?: boolean }
export interface Stage { theme: WorldId; /** Endless flights move on to another sky. */ themeAt?(section: number): WorldId; sections: Section[]; /** Endless flights add to the list as they go. */ more?(n: number): Section }

export interface Setup {
  ship: ShipId; scent: ScentId; shelf: Partial<Record<ShelfId, number>>;
  /** 0 normal, 1 hard. Endless flights raise it as they go. */
  rank: number; seed: number;
}
/** What a killed tab needs: the flight continues at the start of the section. */
export interface Snapshot { section: number; hp: number; power: number; gauge: number; score: number; shine: number; dust: number; gold: number[]; hits: number; graze: number; best: number; time: number; rank: number; groups: number; perks: Partial<Record<PerkId, number>>; /** The section the last find was offered in. */ asked: number }

export type BulletKind = 'punkt' | 'gross' | 'nadel' | 'ring';
export interface Bullet {
  x: number; y: number; a: number; sp: number; kind: BulletKind; c: number; age: number;
  acc: number; lo: number; hi: number; turn: number; turnFor: number;
  /** Bursts into a ring of n after `split` seconds. */
  split: number; n: number;
  /** Turns towards the ship once, at this age. */
  look: number;
  grazed: boolean; dead: boolean;
}
export type BulletOptions = Partial<Pick<Bullet, 'kind' | 'c' | 'acc' | 'lo' | 'hi' | 'turn' | 'turnFor' | 'split' | 'n' | 'look'>>;
export const RADIUS: Record<BulletKind, number> = { punkt: 2.2, gross: 5, nadel: 1.8, ring: 3.4 };

export interface Foe {
  id: number; kind: FoeId | BossId; x: number; y: number; px: number; py: number; hp: number; max: number; r: number; age: number; flash: number;
  path: ((t: number) => [number, number] | null) | null; script: Generator<number, void> | null; wait: number;
  wave: Group | null; gold: number; dead: boolean;
  boss: BossState | null;
}
interface BossState { id: BossId; phase: number; phases: number; time: number; clean: boolean; tween: { x0: number; y0: number; x1: number; y1: number; t: number; d: number } | null; rest: number; act: number; gold: boolean }
interface Group { left: number; lost: boolean; n: number; drop?: Wave['drop'] }
export interface Shot { x: number; y: number; vx: number; vy: number; dmg: number; r: number; kind: 'seife' | 'blase' | 'borste' | 'lappen' | 'lanze'; life: number; pierce: number; home: boolean; age: number; hit: number; /** Colour of a cloth. */ hue: number; /** Turns bullets into stars. */ clean: boolean; /** Has been through a glass drop. */ split: boolean }
export interface Item { x: number; y: number; vx: number; vy: number; kind: 'stern' | 'seife' | 'herz' | 'schaum' | 'gold'; age: number; pull: boolean; n: number }
/** Areas that turn dirt into stars. */
export interface Zone { kind: 'guss' | 'kuppel' | 'wirbel' | 'lappen' | 'abzieher'; x: number; y: number; r: number; age: number; life: number; dps: number; a: number; target: Foe | null; hue: number }

export type SimEvent =
  | { t: 'shoot' } | { t: 'hit'; x: number; y: number } | { t: 'pop'; x: number; y: number; kind: string; big: boolean; points: number }
  | { t: 'group'; x: number; y: number; points: number } | { t: 'graze'; x: number; y: number; n: number } | { t: 'pick'; kind: Item['kind']; x: number; y: number }
  | { t: 'ouch'; x: number; y: number } | { t: 'dead' } | { t: 'special'; ship: ShipId; x: number; y: number } | { t: 'swap'; n: number; x: number; y: number }
  | { t: 'ready' } | { t: 'power'; n: number } | { t: 'boss'; id: BossId } | { t: 'phase'; n: number; clean: boolean; x: number; y: number } | { t: 'bossdown'; id: BossId; x: number; y: number }
  | { t: 'section'; n: number } | { t: 'choose' } | { t: 'perk'; id: PerkId } | { t: 'burst'; kind: PropKind; x: number; y: number; n: number } | { t: 'prop'; kind: PropKind } | { t: 'split'; x: number; y: number } | { t: 'cast' } | { t: 'won' };

export class World {
  rng: Rng;
  time = 0; x = W / 2; y = H - 70; tx = W / 2; ty = H - 70; tilt = 0;
  hp: number; maxHp: number; power: number; gauge = GAUGE; safe = 1.5; spin = 0;
  score = 0; shine = 1; topShine = 1; dust = 0; hits = 0; graze = 0; groups = 0; swapped = 0;
  /** Numbers of the star pieces found in this flight. */
  gold: number[] = [];
  foes: Foe[] = []; shots: Shot[] = []; bullets: Bullet[] = []; items: Item[] = []; zones: Zone[] = []; props: Prop[] = []; events: SimEvent[] = [];
  phase: 'play' | 'dead' | 'won' = 'play';
  section = -1; private queue: { at: number; make: () => void }[] = []; private clock = 0; private gap = 1.2;
  boss: Foe | null = null;
  rank: number;
  /** Finds of an endless flight, and the three to pick from while the flight waits. */
  perks: Partial<Record<PerkId, number>> = {}; choice: PerkId[] | null = null; private asked = 0;
  /** Where the sponges are; `wait` until one can swallow again. */
  sponges: { x: number; y: number; wait: number }[] = []; private chill = 0; private volley = 0;
  private ids = 1; private fire = 0; private beat = 0; private grazeRun = 0; private chainSwap = 0;

  constructor(readonly stage: Stage, readonly setup: Setup, from?: Snapshot) {
    const { shelf, scent } = setup;
    this.rng = new Rng(setup.seed);
    this.rank = setup.rank;
    this.maxHp = scent === 'meersalz' ? 1 : 3 + (shelf.herz ?? 0);
    this.hp = this.maxHp;
    this.power = 1 + (shelf.seife ?? 0);
    if (from) {
      const { section, gold, best, time, rank, perks, ...rest } = from;
      Object.assign(this, rest); this.perks = { ...perks }; this.maxHp += this.perk('flicken'); this.gold = [...gold]; this.topShine = best; this.time = time; this.rank = rank;
      this.hp = Math.min(this.maxHp, Math.max(1, from.hp));
      this.section = section - 1;
    }
  }

  /** State at the start of the current section; null when there is nothing to go on with. */
  checkpoint: Snapshot | null = null;
  private remember() {
    this.checkpoint = { section: this.section, hp: this.hp, power: this.power, gauge: this.gauge, score: this.score, shine: this.shine, dust: this.dust, gold: [...this.gold], hits: this.hits, graze: this.graze, best: this.topShine, time: this.time, rank: this.rank, groups: this.groups, perks: { ...this.perks }, asked: this.asked };
  }

  get progress() { const n = this.stage.sections.length; return this.stage.more ? (Math.max(0, this.section) % 7) / 7 : clamp((this.section + (this.phase === 'won' ? 1 : 0)) / Math.max(1, n)); }
  get theme() { return this.stage.themeAt?.(Math.max(0, this.section)) ?? this.stage.theme; }
  perk(id: PerkId) { return this.perks[id] ?? 0; }
  get special() { return this.setup.scent === 'kernseife' ? 0 : Math.floor(this.gauge / GAUGE); }

  /* ------------------------------------------------------------ for scripts */

  /** Count that grows with the difficulty. */
  many(n: number) { return Math.max(1, Math.round(n * (1 + this.rank * 0.34))); }
  aim(x: number, y: number) { return Math.atan2(this.y - y, this.x - x); }
  bullet(x: number, y: number, a: number, sp: number, o: BulletOptions = {}) {
    if (this.bullets.length > 620) return;
    const k = (1 + this.rank * 0.17) * (this.setup.scent === 'lavendel' ? 0.82 : 1);
    this.bullets.push({ x, y, a, sp: sp * k, kind: 'punkt', c: 0, age: 0, acc: 0, turn: 0, turnFor: 99, split: 0, n: 0, look: 0, grazed: false, dead: false, ...o, lo: (o.lo ?? 0) * k, hi: (o.hi ?? 999) * k });
  }
  ring(f: { x: number; y: number }, n: number, sp: number, off = 0, o?: BulletOptions) { for (let i = 0; i < n; i++) this.bullet(f.x, f.y, off + (i / n) * TAU, sp, o); }
  /** Fan around the direction `a`, `spread` radians from edge to edge. */
  fan(f: { x: number; y: number }, n: number, spread: number, sp: number, a = this.aim(f.x, f.y), o?: BulletOptions) { for (let i = 0; i < n; i++) this.bullet(f.x, f.y, a + (n > 1 ? (i / (n - 1) - 0.5) * spread : 0), sp, o); }
  /** Lets a boss glide somewhere. */
  go(f: Foe, x: number, y: number, d: number) { if (f.boss) f.boss.tween = { x0: f.x, y0: f.y, x1: x, y1: y, t: 0, d }; }
  cast(f: Foe) { if (f.boss) f.boss.act = 0.45; this.events.push({ t: 'cast' }); }

  spawn(kind: FoeId, path: Foe['path'], fire?: Script, wave: Group | null = null, gold = -1) {
    const d = FOES[kind], p = path?.(0) ?? [W / 2, -20], hp = d.hp * (1 + this.rank * 0.18);
    const f: Foe = { id: this.ids++, kind, x: p[0], y: p[1], px: p[0], py: p[1], hp, max: hp, r: d.r, age: 0, flash: 0, path, script: null, wait: 0, wave, gold, dead: false, boss: null };
    if (gold >= 0) { f.hp *= 1.6; f.max = f.hp; }
    f.script = fire?.(this, f) ?? null;
    this.foes.push(f);
    return f;
  }

  prop(kind: PropKind, x: number, y?: number) {
    const d = PROPS[kind], hp = d.hp * (1 + this.rank * 0.18), y0 = y ?? -d.r - 2;
    this.props.push({ id: this.ids++, kind, x, y: y0, px: x, py: y0, vx: 0, vy: d.v, r: d.r, hp, age: 0, flash: 0, ate: 0, dead: false });
    this.events.push({ t: 'prop', kind });
  }

  /* ------------------------------------------------------------ stage */

  /** Three different finds that still help. */
  private offer() {
    const pool = PERK_IDS.filter((id) => this.perk(id) < PERKS[id].most && !(this.setup.scent === 'kernseife' && (id === 'frost' || id === 'rest')) && !(this.setup.scent === 'meersalz' && (id === 'flicken' || id === 'anker'))), out: PerkId[] = [];
    while (out.length < 3 && pool.length) out.push(...pool.splice(this.rng.int(0, pool.length - 1), 1));
    return out;
  }
  choose(id: PerkId) {
    if (!this.choice?.includes(id)) return;
    this.choice = null; this.perks[id] = this.perk(id) + 1;
    if (id === 'flicken') { this.maxHp++; this.hp++; }
    this.shine = Math.max(this.shine, this.least);
    this.events.push({ t: 'perk', id });
    this.nextSection();
  }


  private nextSection() {
    const s = this.stage, next = this.section + 1;
    if (s.more && next && next % PERK_EVERY === 0 && this.asked !== next) {
      this.asked = next; const list = this.offer();
      if (list.length) { this.choice = list; this.events.push({ t: 'choose' }); return; }
    }
    this.section++;
    if (s.more && this.section >= s.sections.length) { s.sections.push(s.more(this.section)); this.rank = Math.min(4.5, this.setup.rank + Math.min(this.section, 25) * 0.1 + Math.max(0, this.section - 25) * 0.05); }
    const sec = s.sections[this.section];
    if (!sec) { this.win(); return; }
    this.clock = 0; this.remember(); this.events.push({ t: 'section', n: this.section });
    this.queue = sec.waves.flatMap((w) => {
      const group: Group = { left: w.n, lost: false, n: w.n, drop: w.drop };
      return Array.from({ length: w.n }, (_, i) => ({ at: w.at + i * w.gap, make: () => void this.spawn(w.foe, w.path(i, w.n), w.fire, group, i === Math.floor(w.n / 2) ? w.gold ?? -1 : -1) }));
    });
    for (const p of sec.props ?? []) this.queue.push({ at: p.at, make: () => p.xs.forEach((x) => this.prop(p.kind, x)) });
    if (sec.boss) { const id = sec.boss, gold = !!sec.gold; this.queue.push({ at: this.queue.length ? 1 + Math.max(...this.queue.map((q) => q.at)) : 0.8, make: () => this.callBoss(id, gold) }); }
    this.queue.sort((a, b) => a.at - b.at);
  }

  private callBoss(id: BossId, gold: boolean) {
    const d = BOSSES[id], hp = this.bossHp(d.phases[0].hp);
    const f: Foe = { id: this.ids++, kind: id, x: W / 2, y: -60, px: W / 2, py: -60, hp, max: hp, r: d.r, age: 0, flash: 0, path: null, script: null, wait: 0, wave: null, gold: -1, dead: false, boss: { id, phase: 0, phases: d.phases.length, time: 0, clean: true, tween: null, rest: 2.4, act: 0, gold } };
    this.boss = f; this.foes.push(f);
    this.go(f, W / 2, 78, 2);
    this.events.push({ t: 'boss', id });
  }
  private bossHp(hp: number) { return hp * (1 + this.rank * 0.16); }

  private endPhase(f: Foe, byTime = false) {
    const b = f.boss!, d = BOSSES[b.id];
    const clean = b.clean && !byTime;
    if (clean && b.gold) this.drop('gold', f.x, f.y, b.phase);
    if (!byTime) this.addScore(4000 * (b.phase + 1) + Math.max(0, d.phases[b.phase].time - b.time) * 150);
    this.sweep(f.x, f.y);
    for (let i = 0; i < 14; i++) this.drop('stern', f.x, f.y);
    this.foes.forEach((x) => { if (x !== f) this.pop(x, true); });
    b.phase++;
    if (b.phase >= b.phases) {
      f.dead = true; this.boss = null;
      for (let i = 0; i < 26; i++) this.drop('stern', f.x, f.y);
      this.events.push({ t: 'bossdown', id: b.id, x: f.x, y: f.y });
      if (this.perk('anker')) for (const s of [-1, 1]) this.drop('herz', f.x + s * 20, f.y);
      this.gap = 2.6; this.safe = Math.max(this.safe, 4);
      return;
    }
    this.events.push({ t: 'phase', n: b.phase, clean, x: f.x, y: f.y });
    if (b.phase === b.phases - 1) this.drop(this.hp < this.maxHp ? 'herz' : 'seife', f.x, f.y);
    f.hp = f.max = this.bossHp(d.phases[b.phase].hp); f.script = null; f.wait = 0;
    Object.assign(b, { time: 0, clean: true, rest: 1.7 });
    this.go(f, W / 2, 78, 1.2);
  }

  /** Every bullet becomes a star. */
  private sweep(x: number, y: number) { for (const b of this.bullets) if (!b.dead && Math.hypot(b.x - x, b.y - y) < 700) { b.dead = true; this.drop('stern', b.x, b.y, 1, true); } }

  private win() {
    this.phase = 'won'; this.checkpoint = null;
    // Nothing that was earned stays behind.
    for (const i of this.items) if (i.kind !== 'stern') { this.take(i); i.age = 99; }
    this.events.push({ t: 'won' });
  }

  /* ------------------------------------------------------------ scoring */

  private addScore(n: number) { const s = this.setup.scent; this.score += Math.round(n * (s === 'lavendel' ? 0.8 : s === 'meersalz' ? 1.4 : 1) * (1 + this.rank * 0.5)); }
  /** Shine never drops below this. */
  private get least() { return 1 + this.perk('glanz'); }
  private addShine(n: number) { this.shine = clamp(this.shine + n, this.least, MAX_SHINE); this.topShine = Math.max(this.topShine, this.shine); }
  private addGauge(n: number) {
    if (this.setup.scent === 'kernseife') return;
    const had = this.special;
    this.gauge = Math.min(GAUGE * 2, this.gauge + n * (1 + 0.15 * (this.setup.shelf.schaum ?? 0)));
    if (this.special > had) this.events.push({ t: 'ready' });
  }

  drop(kind: Item['kind'], x: number, y: number, n = 1, pull = false) {
    if (this.items.length > 500) { if (kind === 'stern') return; }
    const a = this.rng.range(0, TAU), v = pull ? 20 : this.rng.range(20, 70);
    this.items.push({ x: clamp(x, 6, W - 6), y, vx: kind === 'stern' ? Math.cos(a) * v : 0, vy: kind === 'stern' ? Math.sin(a) * v - 30 : -50, kind, age: 0, pull, n });
  }

  private pop(f: Foe, quiet = false) {
    if (f.dead) return;
    f.dead = true;
    const d = FOES[f.kind as FoeId], big = d.hp > 300;
    const points = Math.round(d.points * this.shine);
    this.addScore(points); this.addGauge(big ? 20 : 0.9);
    this.events.push({ t: 'pop', x: f.x, y: f.y, kind: f.kind, big, points });
    for (let i = 0; i < d.stars; i++) this.drop('stern', f.x, f.y);
    if (f.gold >= 0) this.drop('gold', f.x, f.y, f.gold);
    if (big) this.sweep(f.x, f.y);
    const k = quiet ? 0 : this.perk('kette') && 3 + this.perk('kette') * 2;
    for (let i = 0; i < k; i++) { const a = (i / k) * TAU + f.id; this.shots.push({ x: f.x, y: f.y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, dmg: 9, r: 4, kind: 'blase', life: 0.35, pierce: 0, home: false, age: 0, hit: f.id, hue: 0, clean: false, split: true }); }
    // On the hard round the dirt fights back, but never from close by.
    if (this.rank >= 1 && !quiet && !big && Math.hypot(f.x - this.x, f.y - this.y) > 110) this.bullet(f.x, f.y, this.aim(f.x, f.y), 95, { c: 3 });
    const g = f.wave;
    if (!g) return;
    if (--g.left === 0) {
      if (g.drop) this.drop(g.drop, f.x, f.y);
      if (!g.lost && g.n > 2) {
        const p = Math.round(150 * g.n * this.shine);
        this.groups++; this.addScore(p); this.addShine(0.1); this.addGauge(4);
        this.events.push({ t: 'group', x: f.x, y: f.y, points: p });
      }
    }
  }

  /* ------------------------------------------------------------ ship */

  releaseSpecial() {
    if (this.phase !== 'play' || !this.special || this.zones.some((z) => z.kind !== 'lappen')) return false;
    this.gauge -= GAUGE * (1 - 0.25 * this.perk('rest')); this.chainSwap = 0; this.chill = 3 * this.perk('frost');
    const { ship } = this.setup, z = (o: Partial<Zone> & Pick<Zone, 'kind'>) => this.zones.push({ x: this.x, y: this.y, r: 10, age: 0, life: 1, dps: 100, a: 0, target: null, hue: 0, ...o });
    this.events.push({ t: 'special', ship, x: this.x, y: this.y });
    this.safe = Math.max(this.safe, 1.1);
    if (ship === 'wanda') z({ kind: 'guss', life: 0.9, dps: 330 });
    else if (ship === 'frieda') { z({ kind: 'kuppel', r: 46, life: 4, dps: 90 }); this.safe = 1.4; }
    else if (ship === 'igor') { z({ kind: 'wirbel', r: 30, life: 2.6, dps: 330 }); this.safe = 3; }
    else if (ship === 'okta') for (let i = 0; i < 8; i++) z({ kind: 'lappen', r: 20, life: 2.6, dps: 75, a: (i / 8) * TAU, hue: i % 4 });
    else z({ kind: 'abzieher', x: W / 2, y: H + 10, r: 16, life: 1.5, dps: 900 });
    return true;
  }

  private shoot() {
    const p = Math.min(MAX_POWER, this.power), k = (this.setup.scent === 'kernseife' ? 1.35 : 1) * (1 + 0.2 * this.perk('heiss')), { x, y } = this;
    const s = (dx: number, vx: number, vy: number, dmg: number, kind: Shot['kind'], o: Partial<Shot> = {}) => this.shots.push({ x: x + dx, y: y - 12, vx, vy, dmg: dmg * k, r: 4, kind, life: 2, pierce: 0, home: false, age: 0, hit: 0, hue: 0, clean: false, split: false, ...o });
    this.beat++;
    if (this.perk('seiten') && this.beat % 4 === 0) for (const d of [-1, 1]) s(d * 12, d * 160, -120, 7 * this.perk('seiten'), 'blase', { home: true, r: 5, life: 1.6 });
    switch (this.setup.ship) {
      case 'wanda': {
        const lanes = [[-3, 3], [-4, 4], [-7, 0, 7], [-7, 0, 7], [-9, -3, 3, 9]][p - 1], dmg = [4, 5.4, 4.6, 5.6, 5.2][p - 1];
        for (const l of lanes) s(l, l * 1.4, -520, dmg, 'seife');
        if (p >= 4 && this.beat % 2) for (const d of [-1, 1]) s(d * 9, d * 120, -480, 3.4, 'seife');
        return 0.09;
      }
      case 'frieda': {
        const n = [3, 5, 5, 7, 7][p - 1], dmg = [5.6, 5, 6, 5.6, 6.6][p - 1];
        for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * (0.5 + p * 0.09); s(a * 14, Math.sin(a) * 330, -Math.cos(a) * 330, dmg, 'blase', { r: 5.5, pierce: p >= 3 ? 1 : 0 }); }
        return 0.13;
      }
      case 'igor': {
        const n = [3, 4, 5, 5, 7][p - 1], dmg = [5.6, 5.6, 5.6, 6.7, 6][p - 1];
        for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 0.7; s(a * 20, Math.sin(a) * 430, -Math.cos(a) * 430, dmg, 'borste', { r: 6, life: 0.21 + p * 0.012, pierce: 1 }); }
        return 0.075;
      }
      case 'okta': {
        const n = [2, 3, 4, 4, 6][p - 1], dmg = [6.2, 5.6, 5.2, 6.4, 5.4][p - 1];
        for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 2; s(a * 10, Math.sin(a) * 260, -Math.cos(a) * 260, dmg, 'lappen', { r: 6, home: true, life: 1.8, hue: (i + this.beat) % 4 }); }
        return 0.15;
      }
      case 'fritz': {
        const dmg = [4, 5, 6, 7, 8.2][p - 1];
        s(0, 0, -640, dmg, 'lanze', { r: 3 + p * 0.7, pierce: 9 });
        if (p >= 3 && this.beat % 3 === 0) for (const d of [-1, 1]) s(d * 8, d * 90, -460, 4, 'seife');
        return 0.06;
      }
    }
  }

  private hurt() {
    if (this.safe > 0 || this.phase !== 'play') return;
    if (this.zones.some((z) => z.kind === 'kuppel' || z.kind === 'wirbel')) return;
    this.hp--; this.hits++;
    if (this.boss?.boss) this.boss.boss.clean = false;
    this.events.push({ t: 'ouch', x: this.x, y: this.y });
    this.safe = 2.2 + 0.7 * (this.setup.shelf.nachglanz ?? 0);
    this.shine = Math.max(this.least, 1 + (this.shine - 1) * (0.4 + 0.15 * (this.setup.shelf.politur ?? 0)));
    for (const b of this.bullets) if (Math.hypot(b.x - this.x, b.y - this.y) < 90) b.dead = true;
    if (this.hp <= 0) { this.phase = 'dead'; this.events.push({ t: 'dead' }); return; }
    // What the ship loses can be caught again.
    if (this.power > 1) { this.power--; this.drop('seife', this.x + (this.x < W / 2 ? 1 : -1) * this.rng.range(35, 70), Math.max(50, this.y - 110)); }
    if (this.setup.scent === 'minze') this.releaseSpecial();
  }

  /** After a lost flight: the section starts over with full hearts, but the score starts from zero. */
  retry() {
    const c = this.checkpoint;
    return c && { ...c, hp: this.maxHp, score: 0, shine: 1, gauge: GAUGE, power: Math.max(c.power, 2) } satisfies Snapshot;
  }

  /* ------------------------------------------------------------ one step */

  /** `mx`, `my`: how far the thumb asks the ship to move, in pixels. */
  step(dt: number, mx: number, my: number) {
    if (this.phase === 'dead' || this.choice) return;
    this.time += dt; this.chill = Math.max(0, this.chill - dt);
    this.moveShip(dt, mx, my);
    if (this.phase === 'play') this.runStage(dt);
    this.moveFoes(dt);
    this.moveProps(dt);
    this.moveShots(dt);
    this.moveZones(dt);
    this.moveSponges(dt);
    this.moveBullets(dt);
    this.moveItems(dt);
    this.foes = this.foes.filter((f) => !f.dead); this.bullets = this.bullets.filter((b) => !b.dead); this.props = this.props.filter((p) => !p.dead);
  }

  private moveShip(dt: number, mx: number, my: number) {
    if (this.phase === 'won') { this.ty -= 260 * dt; this.y = this.ty; this.tilt *= 0.9; return; }
    const v = SHIPS[this.setup.ship].speed * dt;
    this.tx = clamp(this.tx + mx, 8, W - 8); this.ty = clamp(this.ty + my, 24, H - 12);
    const dx = this.tx - this.x, dy = this.ty - this.y, l = Math.hypot(dx, dy), k = l > v ? v / l : 1;
    this.x += dx * k; this.y += dy * k;
    this.tilt += (clamp((dx * k) / dt / 170, -1, 1) - this.tilt) * Math.min(1, dt * 12);
    this.safe = Math.max(0, this.safe - dt); this.grazeRun = Math.max(0, this.grazeRun - dt);
    const giant = this.perk('riese');
    if (giant && (this.volley += dt) > (giant > 1 ? 1.8 : 3)) { this.volley = 0; this.shots.push({ x: this.x, y: this.y - 18, vx: 0, vy: -130, dmg: 14, r: 15, kind: 'blase', life: 3, pierce: 99, home: false, age: 0, hit: 0, hue: 0, clean: true, split: true }); }
    if ((this.fire -= dt) <= 0) { this.fire += this.shoot(); if (this.fire < 0) this.fire = 0;
      this.events.push({ t: 'shoot' }); }
  }

  private runStage(dt: number) {
    if (this.queue.length) { this.clock += dt; while (this.queue.length && this.queue[0].at <= this.clock) this.queue.shift()!.make(); }
    else if (!this.foes.length) {
      if ((this.gap -= dt) > 0) return;
      this.gap = 0.7;
      this.nextSection();
    }
  }

  private moveFoes(dt: number) {
    for (const f of this.foes) {
      f.age += dt; f.flash = Math.max(0, f.flash - dt * 7); f.px = f.x; f.py = f.y;
      const b = f.boss;
      if (b) {
        b.act = Math.max(0, b.act - dt);
        if (b.tween) { const w = b.tween; w.t = Math.min(1, w.t + dt / w.d); const e = w.t < 0.5 ? 2 * w.t * w.t : 1 - (-2 * w.t + 2) ** 2 / 2; f.x = w.x0 + (w.x1 - w.x0) * e; f.y = w.y0 + (w.y1 - w.y0) * e; if (w.t >= 1) b.tween = null; }
        if (b.rest > 0) { if ((b.rest -= dt) <= 0) f.script = BOSSES[b.id].phases[b.phase].script(this, f); }
        else {
          // One at a time, from side to side.
          const g = BOSSES[b.id].phases[b.phase].props, n = g ? Math.floor((b.time + g.at - 2) / g.at) : 0;
          if (g && Math.floor((b.time + dt + g.at - 2) / g.at) > n) this.prop(g.kind, g.xs[n % g.xs.length]);
        }
        if (b.rest <= 0 && f.script && (b.time += dt) > BOSSES[b.id].phases[b.phase].time) { this.endPhase(f, true); continue; }
      } else if (f.path) {
        const p = f.path(f.age);
        if (!p) { f.dead = true; if (f.wave) { f.wave.left--; f.wave.lost = true; } continue; }
        [f.x, f.y] = p;
      }
      if (f.script && this.phase === 'play' && (b || (f.y > -4 && f.y < H * 0.78))) {
        f.wait -= dt;
        for (let i = 0; f.wait <= 0 && i < 40; i++) { const r = f.script.next(); if (r.done) { f.script = null; break; } f.wait += r.value; }
      }
      if (this.phase === 'play' && Math.hypot(f.x - this.x, f.y - this.y) < f.r * 0.72 + 2) this.hurt();
    }
  }

  private damage(f: Foe, n: number) {
    if (f.dead || (f.boss && f.boss.rest > 0)) return;
    f.hp -= n; f.flash = Math.min(1, f.flash + 0.5);
    if (f.hp > 0) return;
    if (f.boss) this.endPhase(f); else this.pop(f);
  }

  private moveShots(dt: number) {
    const extra: Shot[] = [];
    for (const s of this.shots) {
      s.age += dt; s.life -= dt;
      if (s.home && s.age > 0.12) {
        let best: Foe | null = null, d = 1e9;
        for (const f of this.foes) { const q = Math.hypot(f.x - s.x, (f.y - s.y) * 0.8); if (f.y > 0 && q < d) { d = q; best = f; } }
        const a = best ? Math.atan2(best.y - s.y, best.x - s.x) : -Math.PI / 2, cur = Math.atan2(s.vy, s.vx), turn = Math.atan2(Math.sin(a - cur), Math.cos(a - cur)), n = cur + clamp(turn, -9 * dt, 9 * dt), v = Math.min(380, 250 + s.age * 260);
        s.vx = Math.cos(n) * v; s.vy = Math.sin(n) * v;
      }
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.clean) for (const b of this.bullets) if (!b.dead && Math.hypot(b.x - s.x, b.y - s.y) < s.r + 3) { b.dead = true; this.drop('stern', b.x, b.y, 1, true); }
      if (this.props.length && this.meetProps(s, dt, extra)) continue;
      if (s.life <= 0 || s.y < -14 || s.x < -14 || s.x > W + 14 || s.y > H + 20) { s.life = 0; continue; }
      for (const f of this.foes) {
        if (f.dead || f.id === s.hit || f.y < 2 || Math.abs(f.x - s.x) > f.r + s.r) continue;
        // Fast shots must not jump over a small foe.
        const tall = Math.max(s.r, Math.abs(s.vy) * dt * 0.5);
        if (Math.abs(f.y - s.y) > f.r + tall) continue;
        s.hit = f.id; this.damage(f, s.dmg); this.events.push({ t: 'hit', x: s.x, y: f.y + f.r * 0.6 });
        if (s.pierce-- <= 0) { s.life = 0; break; }
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0); this.shots.push(...extra);
  }

  /* ------------------------------------------------------------ things that float by */

  /** What a shot does to the thing it meets; true when that is the end of it. */
  private meetProps(s: Shot, dt: number, extra: Shot[]) {
    for (const p of this.props) {
      if (p.dead || p.kind === 'pfuetze' || p.kind === 'sog') continue;
      const tall = p.r + Math.max(s.r, Math.abs(s.vy) * dt * 0.5);
      if (Math.abs(p.x - s.x) > p.r + s.r * 0.6 || Math.abs(p.y - s.y) > tall) continue;
      if (p.kind === 'tropfen') {
        if (s.split || s.clean) continue;
        s.split = true; s.life += 0.25; p.flash = 1;
        const a = Math.atan2(s.vy, s.vx), v = Math.hypot(s.vx, s.vy);
        for (const d of [-0.32, 0.32]) extra.push({ ...s, vx: Math.cos(a + d) * v, vy: Math.sin(a + d) * v, x: p.x + Math.sign(d) * 6, y: p.y, hue: (s.hue + 1) % 4 });
        this.events.push({ t: 'split', x: p.x, y: p.y });
        continue;
      }
      if (p.kind === 'schrott') { p.vy = Math.max(-150, p.vy - s.dmg * 2.4); p.vx = clamp(p.vx + (p.x - s.x) * 0.5, -60, 60); }
      else this.crack(p, s.dmg);
      p.flash = Math.min(1, p.flash + 0.4); this.events.push({ t: 'hit', x: s.x, y: p.y + p.r * 0.7 });
      if (!s.clean) s.life = 0;
      return !s.clean;
    }
    return false;
  }
  private crack(p: Prop, dmg: number) {
    if (p.dead || (p.hp -= dmg) > 0) return;
    p.dead = true;
    const stars = p.kind === 'fluse' ? 3 + p.ate * 2 : p.kind === 'sog' ? Math.min(24, p.ate) : 2;
    this.addScore((60 + p.ate * (p.kind === 'sog' ? 15 : 50)) * this.shine); this.addGauge(p.kind === 'fluse' ? 3 + p.ate * 0.6 : 1);
    this.events.push({ t: 'burst', kind: p.kind, x: p.x, y: p.y, n: p.ate });
    for (let i = 0; i < Math.min(70, stars); i++) this.drop('stern', p.x + this.rng.range(-p.r, p.r), p.y + this.rng.range(-p.r, p.r));
    if (p.kind !== 'fluse') return;
    // A bursting ball of fluff takes the dirt around it along, and its neighbours too.
    for (const b of this.bullets) if (!b.dead && Math.hypot(b.x - p.x, b.y - p.y) < 58) { b.dead = true; this.drop('stern', b.x, b.y, 1, true); }
    for (const q of this.props) if (q !== p && q.kind === 'fluse' && Math.hypot(q.x - p.x, q.y - p.y) < 66) this.crack(q, 999);
  }

  private moveProps(dt: number) {
    for (const p of this.props) {
      const d = PROPS[p.kind];
      p.age += dt; p.flash = Math.max(0, p.flash - dt * 6); p.px = p.x; p.py = p.y;
      p.vy += (d.v - p.vy) * Math.min(1, dt * (p.kind === 'schrott' ? 0.9 : 3)); p.vx *= Math.exp(-dt * 0.8);
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === 'fluse') { p.x += Math.sin(p.age * 1.3 + p.id) * 7 * dt; p.r += (Math.min(27, d.r + p.ate * 0.45) - p.r) * Math.min(1, dt * 8); }
      if (p.kind === 'schrott') { if (p.y < 16 && p.vy < 0) { p.y = 16; p.vy = 0; } if (p.x < p.r || p.x > W - p.r) { p.x = clamp(p.x, p.r, W - p.r); p.vx *= -0.6; } }
      if (p.y > H + p.r + 4) { p.dead = true; continue; }
      if (p.kind === 'schrott') for (const f of this.foes) {
        if (f.dead || Math.hypot(f.x - p.x, f.y - p.y) > f.r + p.r) continue;
        this.damage(f, (f.boss ? 110 : 320) * dt); if (f.boss) p.vy = Math.max(p.vy, 40);
      }
      if (p.kind === 'sog') {
        const x = this.x - p.x, y = this.y - p.y, l = Math.hypot(x, y);
        if (l < PULL && l > 4 && this.phase === 'play') { const k = (34 * (1 - l / PULL) * dt) / l; this.tx -= x * k; this.ty -= y * k; }
        if (p.age > 13) this.crack(p, 1);
      }
      if ((p.kind === 'schrott' || p.kind === 'eis' || p.kind === 'sog') && this.phase === 'play' && Math.hypot(clamp(this.x, p.x - (p.kind === 'eis' ? 6 : 0), p.x + (p.kind === 'eis' ? 6 : 0)) - this.x, p.y - this.y) < p.r * 0.7 + 2) this.hurt();
    }
  }
  /** Lets things act on a bullet; returns how fast it may go. */
  private inGround(b: Bullet, dt: number) {
    let slow = 1;
    for (const p of this.props) {
      const x = p.x - b.x, y = p.y - b.y, d = Math.hypot(x, y);
      if (p.kind === 'pfuetze') { if (d < p.r) slow = 0.42; }
      else if (p.kind === 'sog') {
        if (d < p.r) { b.dead = true; p.ate++; p.flash = 1; }
        else if (d < PULL) { const to = Math.atan2(y, x) - b.a, k = 4.4 * (1 - d / PULL) * dt; b.a += clamp(Math.atan2(Math.sin(to), Math.cos(to)), -k, k); }
      } else if (p.kind !== 'tropfen' && d < p.r + 1) { b.dead = true; if (p.kind === 'fluse') { p.ate++; p.flash = 0.6; } }
    }
    return slow;
  }
  private moveSponges(dt: number) {
    const n = this.perk('schwamm');
    while (this.sponges.length < n) this.sponges.push({ x: this.x, y: this.y, wait: 0 });
    this.sponges.forEach((s, i) => {
      const a = this.time * 2.6 + (i / n) * TAU; s.x = this.x + Math.cos(a) * 25; s.y = this.y + Math.sin(a) * 25; s.wait -= dt;
      if (s.wait > 0) return;
      const b = this.bullets.find((q) => !q.dead && Math.hypot(q.x - s.x, q.y - s.y) < 8);
      if (b) { b.dead = true; s.wait = 0.45; this.drop('stern', b.x, b.y, 1, true); }
    });
  }

  private moveZones(dt: number) {
    let n = 0, sx = 0, sy = 0;
    for (const z of this.zones) {
      z.age += dt;
      if (z.kind === 'guss') z.r = 20 + z.age * 480;
      else if (z.kind === 'kuppel' || z.kind === 'wirbel') { z.x = this.x; z.y = this.y; z.a += dt * 14; }
      else if (z.kind === 'abzieher') z.y -= dt * 300;
      else {
        if (!z.target || z.target.dead) z.target = this.foes.length ? this.foes[Math.floor(this.rng.next() * this.foes.length)] : null;
        const aim = z.target ? Math.atan2(z.target.y - z.y, z.target.x - z.x) : z.a, d = Math.atan2(Math.sin(aim - z.a), Math.cos(aim - z.a));
        z.a += clamp(d, -5 * dt, 5 * dt) + Math.sin(z.age * 9) * dt * 3;
        z.x = clamp(z.x + Math.cos(z.a) * 250 * dt, 4, W - 4); z.y = clamp(z.y + Math.sin(z.a) * 250 * dt, 4, H - 4);
      }
      const inside = (x: number, y: number, r: number) => z.kind === 'abzieher' ? Math.abs(y - z.y) < z.r + r : Math.hypot(x - z.x, y - z.y) < z.r + r;
      for (const b of this.bullets) if (!b.dead && inside(b.x, b.y, 2)) { b.dead = true; n++; sx = b.x; sy = b.y; this.drop('stern', b.x, b.y, 2, true); }
      for (const f of this.foes) if (inside(f.x, f.y, f.r)) this.damage(f, z.dps * dt);
      for (const p of this.props) if (inside(p.x, p.y, p.r)) { if (p.kind === 'schrott') p.vy = Math.max(-150, p.vy - 500 * dt); else if (p.kind === 'fluse' || p.kind === 'eis') this.crack(p, z.dps * dt); else if (p.kind === 'sog') this.crack(p, 1); }
    }
    this.zones = this.zones.filter((z) => z.age < z.life);
    if (n) { this.chainSwap += n; this.swapped = Math.max(this.swapped, this.chainSwap); this.addScore(n * 40 * this.shine); this.addShine(n * 0.015); this.events.push({ t: 'swap', n: this.chainSwap, x: sx, y: sy }); }
  }

  private moveBullets(dt: number) {
    const reach = 15 + 6 * this.perk('mut'), chill = this.chill > 0 ? 0.4 : 1;
    const add: Bullet[] = [];
    for (const b of this.bullets) {
      if (b.dead) continue;
      const slow = chill * (this.props.length ? this.inGround(b, dt) : 1), step = dt * slow;
      if (b.dead) continue;
      b.age += dt;
      if (b.acc) b.sp = clamp(b.sp + b.acc * dt, b.lo, b.hi);
      if (b.turn && b.age < b.turnFor) b.a += b.turn * dt;
      if (b.look && b.age >= b.look) { b.a = this.aim(b.x, b.y); b.look = 0; }
      b.x += Math.cos(b.a) * b.sp * step; b.y += Math.sin(b.a) * b.sp * step;
      if (b.split && b.age >= b.split) {
        b.dead = true;
        for (let i = 0; i < b.n; i++) add.push({ ...b, dead: false, grazed: false, age: 0, split: 0, n: 0, acc: 0, turn: 0, kind: 'punkt', sp: 70 * (1 + this.rank * 0.17), a: b.a + (i / b.n) * TAU });
        continue;
      }
      if (b.x < -24 || b.x > W + 24 || b.y < -40 || b.y > H + 24) { b.dead = true; continue; }
      if (this.phase !== 'play') continue;
      const d = Math.hypot(b.x - this.x, b.y - this.y) - RADIUS[b.kind];
      if (d < 2) { if (this.safe <= 0) { b.dead = true; this.hurt(); } }
      else if (d < reach && !b.grazed && this.safe <= 0) {
        b.grazed = true; this.graze++; this.grazeRun = Math.min(1, this.grazeRun + 0.12);
        this.addShine(0.04); this.addScore(20 * this.shine);
        this.addGauge(1.6 * (1 + 0.4 * this.perk('mut')) * (this.setup.scent === 'zitrone' ? 2 : 1));
        this.events.push({ t: 'graze', x: (b.x + this.x) / 2, y: (b.y + this.y) / 2, n: this.graze });
      }
    }
    for (const b of add) this.bullets.push(b);
  }

  private moveItems(dt: number) {
    const reach = (30 + 14 * (this.setup.shelf.magnet ?? 0) + 24 * this.perk('sauger')) * (this.setup.scent === 'zitrone' ? 0.6 : 1), all = this.y < SKY_LINE || this.phase === 'won';
    for (const i of this.items) {
      i.age += dt;
      const dx = this.x - i.x, dy = this.y - i.y, d = Math.hypot(dx, dy) || 1;
      if (!i.pull && (all || d < (i.kind === 'stern' ? reach : reach + 14))) i.pull = true;
      if (i.pull && i.age > 0.25) { const v = 170 + i.age * 260; i.x += (dx / d) * Math.min(d, v * dt); i.y += (dy / d) * Math.min(d, v * dt); }
      else {
        const slow = Math.exp(-dt * 2.6);
        i.vx *= slow; i.vy += ((i.kind === 'stern' ? 62 : 34) - i.vy) * (1 - slow);
        i.x = clamp(i.x + i.vx * dt, 5, W - 5); i.y += i.vy * dt;
      }
      if (d < 9) { i.age = 99; this.take(i); }
      else if (i.y > H + 14) i.age = 99;
    }
    this.items = this.items.filter((i) => i.age < 90);
  }

  private take(i: Item) {
    this.events.push({ t: 'pick', kind: i.kind, x: i.x, y: i.y });
    switch (i.kind) {
      case 'stern': this.dust++; this.addScore(30 * this.shine); this.addShine(0.012 * (1 + 0.6 * this.perk('sauger'))); this.addGauge(0.12); break;
      case 'seife': if (this.power < MAX_POWER) { this.power++; this.events.push({ t: 'power', n: this.power }); } else this.addScore(1500 * this.shine); break;
      case 'herz': if (this.hp < this.maxHp) this.hp++; else this.addScore(3000 * this.shine); break;
      case 'schaum': this.addGauge(50); break;
      case 'gold': if (!this.gold.includes(i.n)) this.gold.push(i.n); this.addScore(2000); break;
    }
  }

  /** While the thumb is off the screen the world crawls and the shine fades. */
  dull(dt: number) { this.shine = Math.max(this.least, this.shine - 0.35 * dt); }
}
