import { Rng } from '@kit/math';
import { Cell, Level, T, type FoeKind, type LevelDef, type Spot } from './level';
import { BASIC, HALF, TALL, bounce, inDanger, newHero, stepHero, type Hero, type HeroEvent, type Pad, type Skills } from './hero';
import { Terrain } from './terrain';
import { makeBoss, type Boss } from './bosses';
import type { TeaId } from './teas';

export interface Foe { kind: FoeKind; x: number; y: number; vx: number; vy: number; face: 1 | -1; mode: number; t: number; age: number; hx: number; hy: number; up: boolean; gone: boolean; squash: number }
export type ShotKind = 'pfeffer' | 'welle' | 'toast' | 'honig' | 'stachel' | 'schnee' | 'zapfen' | 'bohne' | 'tasse' | 'hitze' | 'blitz' | 'makro' | 'wirbel' | 'kirsche';
export interface Shot { kind: ShotKind; x: number; y: number; vx: number; vy: number; g: number; r: number; age: number; life: number; /** Still hanging in the air as a warning. */ wait: number; mine?: boolean }
/** A steam column that rises from the arena floor. */
export interface Jet { x: number; w: number; t: number; warn: number; blow: number }
export interface Puddle { x: number; y: number; w: number; life: number }

export type Ev =
  | { t: HeroEvent; x: number; y: number; tiles?: number[] }
  | { t: 'sugar' | 'lamp' | 'spoon' | 'pop' | 'squish' | 'shoot' | 'splat' | 'charge' | 'drip' | 'clank' | 'bosswake' | 'bosshit' | 'bossdown' | 'bosscast' | 'bossland' | 'beat' | 'won' | 'ouch' | 'poof' | 'back' | 'dead' | 'jet' | 'chain' | 'gast'; x: number; y: number; n?: number; kind?: string };

export interface Snapshot { level: string; lamp: number; sugar: number[]; spoons: number[]; keys: number[]; time: number; hits: number; bonus?: number }
export interface Options { /** Where a lost guest sleeps. */ guest?: Spot | null; teas?: TeaId[]; easy?: boolean; seed?: number; from?: Snapshot | null; /** Spoons from earlier visits; they are not in the level any more. */ owned?: number[]; /** Dashes in the air, instead of what the teas say. */ dashes?: number; tower?: Tower }
/** The steam tower: `boil` is how fast the flood rises, `shield` how many hits do nothing. */
export interface Tower { boil: number; hp: number; maxHp: number; shield: number }
/** The flood waits a moment, and never falls further behind than this. */
const HEAD_START = 2.5, LAG = 260;
type Phase = 'play' | 'poof' | 'dead' | 'won';

export const FLOATS: FoeKind[] = ['wespe', 'geist', 'tropfen', 'wolke'];
/** Half width and height of the foes. */
export const SIZE: Record<FoeKind, [number, number]> = { kruemel: [7, 11], wespe: [7, 11], toast: [7, 15], pfeffer: [6, 20], olive: [7, 13], zitrone: [8, 15], tropfen: [5, 10], mello: [9, 13], geist: [8, 15], makrone: [8, 15], wolke: [10, 14] };

export class World {
  readonly level: Level;
  terrain: Terrain;
  hero: Hero;
  skills: Skills;
  phase: Phase = 'play';
  /** Seconds in the current phase. */
  since = 0;
  hp: number; maxHp: number;
  safe = 0;
  time = 0; hits = 0; falls = 0;
  lamp = -1;
  gotSugar = new Set<number>(); gotSpoons = new Set<number>();
  /** Foes popped since the kettle last stood on something, and the sugar that brought. */
  chain = 0; bonus = 0;
  gotGuest = false;
  /** Sugar on its way to the hero. */
  pulled = new Map<number, { x: number; y: number; v: number }>();
  foes: Foe[] = []; shots: Shot[] = []; jets: Jet[] = []; puddles: Puddle[] = [];
  boss: Boss | null = null;
  events: Ev[] = [];
  rng: Rng;
  /** Last firm ground, for falls. */
  home = { x: 0, y: 0 };
  private homeFor = 0;
  /** Hits that the oven cloths still soak up. */
  shield = 0;
  /** Storm of the last boss, in pixels per second. */
  gust = 0;
  private hot = 0;
  private beatWas = 0;

  constructor(readonly def: LevelDef, readonly o: Options = {}) {
    this.level = new Level(def);
    this.rng = new Rng(o.seed ?? 7);
    this.terrain = new Terrain(this.level);
    this.maxHp = this.hp = 3 + (o.easy ? 3 : 0) + (this.has('hagebutte') ? 1 : 0);
    this.skills = { ...BASIC, dashes: o.dashes ?? (this.has('minze') ? 2 : 1), glide: this.has('lavendel') };
    const f = o.from;
    o.owned?.forEach((i) => this.gotSpoons.add(i));
    if (f && f.level === def.id) {
      this.lamp = f.lamp < this.level.lamps.length ? f.lamp : -1; this.time = f.time; this.hits = f.hits; this.bonus = f.bonus ?? 0;
      f.sugar.forEach((i) => this.gotSugar.add(i)); f.spoons.forEach((i) => this.gotSpoons.add(i));
      for (const i of f.keys) if (i < this.terrain.keys.length) { this.terrain.keys[i] = true; this.terrain.held++; }
    }
    this.hero = newHero(0, 0);
    this.respawn();
    if (o.tower) { this.maxHp = o.tower.maxHp; this.hp = o.tower.hp; this.shield = o.tower.shield; this.terrain.flood = (this.level.h - 2) * T + 22; }
  }
  has(t: TeaId) { return !!this.o.teas?.includes(t); }

  snapshot(): Snapshot { return { level: this.def.id, lamp: this.lamp, sugar: [...this.gotSugar], spoons: [...this.gotSpoons], keys: this.terrain.keys.flatMap((k, i) => (k ? [i] : [])), time: this.time, hits: this.hits, bonus: this.bonus }; }
  get sugar() { return this.gotSugar.size + this.bonus; }

  private say(t: Extract<Ev, { n?: number }>['t'], x: number, y: number, n?: number, kind?: string) { this.events.push({ t, x, y, n, kind } as Ev); }

  /** Back to the last tea light, with everything but the treasures as it was. */
  respawn() {
    const spot = this.lamp >= 0 ? this.level.lamps[this.lamp] : this.level.start, keys = [...this.terrain.keys];
    this.terrain = new Terrain(this.level);
    this.terrain.keys = keys; this.terrain.held = keys.filter(Boolean).length;
    this.hero = newHero(spot.x, spot.y);
    this.home = { ...spot }; this.homeFor = 0;
    this.hp = this.maxHp; this.safe = 0.8; this.phase = 'play'; this.since = 0;
    this.shots = []; this.jets = []; this.puddles = []; this.pulled.clear(); this.gust = 0;
    this.chain = 0;
    this.foes = this.level.foes.map((f) => ({ kind: f.kind, x: f.x, y: f.y, vx: 0, vy: 0, face: -1, mode: 0, t: (f.x % 7) * 0.2, age: f.x * 0.13, hx: f.x, hy: f.y, up: f.up, gone: false, squash: 0 }));
    this.boss = this.def.boss && this.level.boss ? makeBoss(this.def.boss, this.level.boss.x, this.level.boss.y, { x0: this.level.last * T + 8, x1: this.level.w * T - 8, floor: this.level.boss.y }) : null;
  }

  step(dt: number, pad: Pad) {
    this.since += dt;
    if (this.phase === 'won') { this.terrain.step(dt); return; }
    if (this.phase === 'poof') { if (this.since > 0.42) { const h = (this.hero = newHero(this.home.x, this.home.y)); h.jumpWas = pad.jump; h.dashWas = pad.dash; this.phase = 'play'; this.since = 0; this.safe = 1.4; this.say('back', h.x, h.y); } this.terrain.step(dt); this.stepFoes(dt); this.stepShots(dt); return; }
    if (this.phase === 'dead') { if (this.since > 1.1 && !this.o.tower) { this.respawn(); this.say('back', this.hero.x, this.hero.y); } return; }
    this.time += dt; this.safe -= dt;
    this.terrain.step(dt);
    const tower = this.o.tower;
    if (tower && this.time > HEAD_START) this.terrain.flood = Math.min(this.terrain.flood - tower.boil * dt, this.hero.y + LAG);
    const beat = Math.floor(this.terrain.time / 1.5);
    if (beat !== this.beatWas) { this.beatWas = beat; this.say('beat', this.hero.x, this.hero.y, beat % 2); }

    const h = this.hero, thud = h.pound;
    stepHero(h, pad, this.terrain, this.skills, dt, (t, x, y, tiles) => this.events.push({ t, x: x ?? h.x, y: y ?? h.y, tiles }));
    if (this.gust && h.gun < 0 && h.fly <= 0) { const to = h.x + this.gust * (h.ground ? 0.6 : 1) * dt; if (!this.terrain.hits(to - HALF, h.y - TALL, to + HALF, h.y - 0.01)) h.x = to; }
    if (thud && h.ground && this.has('ingwer')) for (const d of [-1, 1]) this.shots.push({ kind: 'hitze', x: h.x + d * 8, y: h.y, vx: d * 170, vy: 0, g: 0, r: 8, age: 0, life: 0.42, wait: 0, mine: true });
    if (this.boss && this.boss.awake) { const a = this.boss.arena; if (h.x < a.x0) { h.x = a.x0; h.vx = Math.max(0, h.vx); } if (h.x > a.x1) { h.x = a.x1; h.vx = Math.min(0, h.vx); } }
    for (const p of this.puddles) if (h.ground && Math.abs(h.x - p.x) < p.w && Math.abs(h.y - p.y) < 3) h.vx *= Math.exp(-14 * dt);
    this.hot = h.dash > 0 || h.pound || h.fly > 0 ? 0.07 : this.hot - dt;

    /* firm ground to come back to */
    const row = Math.floor((h.y + 1) / T), firm = (x: number) => { const c = this.level.at(Math.floor(x / T), row); return c === Cell.Solid || c === Cell.Ice || c === Cell.Honey || c === Cell.Plank; };
    const near = (x: number) => { for (let y = row - 1; y <= row; y++) { const c = this.level.at(Math.floor(x / T), y); if (c === Cell.Spike || c === Cell.Liquid) return true; } return false; };
    if (h.ground && h.rides < 0 && firm(h.x - 9) && firm(h.x + 9) && !near(h.x - 14) && !near(h.x + 14) && this.terrain.flood === Infinity) { if ((this.homeFor += dt) > 0.06 && !this.level.fans.some((f) => f.hot && Math.abs(f.x - h.x) < 22)) this.home = { x: h.x, y: h.y }; } else this.homeFor = 0;

    if (h.ground) this.chain = 0;
    this.collect(dt);
    this.stepFoes(dt);
    this.stepShots(dt);
    if (this.boss) this.boss.step(this, dt);
    this.stepJets(dt);
    if (this.phase !== 'play') return;
    const d = inDanger(h, this.terrain);
    if (d) this.fall(d);
    const e = this.level.exit;
    if (e && Math.abs(h.x - e.x) < 11 && h.y > e.y - 22 && h.y <= e.y + 2 && this.phase === 'play') this.win();
  }

  win() { this.phase = 'won'; this.since = 0; this.say('won', this.hero.x, this.hero.y); }

  private collect(dt: number) {
    const h = this.hero, l = this.level, cy = h.y - 7, reach = this.has('honigbusch') ? 58 : 15;
    l.sugar.forEach((s, i) => {
      if (this.gotSugar.has(i)) return;
      const p = this.pulled.get(i);
      if (p) { p.v += 700 * dt; const dx = h.x - p.x, dy = cy - p.y, d = Math.hypot(dx, dy); if (d < 9 + p.v * dt) { this.pulled.delete(i); this.gotSugar.add(i); this.say('sugar', h.x, cy); } else { p.x += (dx / d) * p.v * dt; p.y += (dy / d) * p.v * dt; } return; }
      if (Math.abs(s.x - h.x) < reach && Math.abs(s.y - 8 - cy) < reach) { if (reach > 20) this.pulled.set(i, { x: s.x, y: s.y - 8, v: 60 }); else { this.gotSugar.add(i); this.say('sugar', s.x, s.y - 8); } }
    });
    l.spoons.forEach((s, i) => { if (!this.gotSpoons.has(i) && Math.abs(s.x - h.x) < 14 && Math.abs(s.y - 8 - cy) < 16) { this.gotSpoons.add(i); this.say('spoon', s.x, s.y - 8, i); } });
    const g = this.o.guest;
    if (g && !this.gotGuest && Math.abs(g.x - h.x) < 15 && Math.abs(g.y - h.y) < 20) { this.gotGuest = true; this.say('gast', g.x, g.y - 12); }
    l.lamps.forEach((s, i) => { if (i > this.lamp && Math.abs(s.x - h.x) < 14 && Math.abs(s.y - h.y) < 26) { this.lamp = i; this.hp = this.maxHp; this.say('lamp', s.x, s.y); } });
  }

  /** Touched something that bites. */
  hurt(from: number) {
    // Nobody gets bitten inside a piping bag.
    if (this.safe > 0 || this.phase !== 'play' || this.hero.gun >= 0) return false;
    const h = this.hero;
    if (this.shield > 0) { this.shield--; this.say('clank', h.x, h.y - 8); } else this.hp--;
    this.hits++; this.safe = 1.5;
    this.say('ouch', h.x, h.y);
    if (this.hp <= 0) { this.phase = 'dead'; this.since = 0; this.say('dead', h.x, h.y); return true; }
    h.vx = (h.x < from ? -1 : 1) * 130; h.vy = -190; h.lock = 0.2; h.dash = 0; h.pound = false; h.ground = false; h.rising = false; h.rides = -1;
    return true;
  }
  private fall(kind: string) {
    const h = this.hero;
    // A jet only stings, the rest swallows the kettle.
    if (kind === 'jet') { this.hurt(h.x + h.face * 4); return; }
    // Rising cocoa throws it back up; there is no dry floor to return to.
    if (this.o.tower || (kind === 'liquid' && h.y > this.terrain.flood)) { this.hurt(h.x); if (this.phase === 'play') bounce(h, 400, this.skills); return; }
    if (!this.has('salbei')) { this.hp--; this.hits++; }
    this.falls++;
    if (this.hp <= 0) { this.phase = 'dead'; this.since = 0; this.say('ouch', h.x, h.y); this.say('dead', h.x, h.y); return; }
    this.phase = 'poof'; this.since = 0;
    this.say('poof', h.x, h.y, 0, kind);
  }

  private pop(f: Foe) { f.gone = true; this.say('pop', f.x, f.y - 8, 0, f.kind); if (++this.chain > 1) { const n = Math.min(5, this.chain); this.bonus += n; this.say('chain', f.x, f.y - 20, n); } }

  /** What happens when hero and foe meet. */
  private meet(f: Foe, w: number, tall: number) {
    const h = this.hero, x = Math.abs(h.x - f.x), top = f.y - tall;
    if (x > w + HALF + 1 || h.y < top || h.y - TALL > f.y || this.phase !== 'play') return;
    if (this.hot > 0 && f.kind !== 'tropfen') { this.pop(f); h.dashes = Math.max(h.dashes, this.skills.dashes); if (h.pound) bounce(h, 230, this.skills); return; }
    if (h.vy > 30 && h.y < top + 10 && f.kind !== 'olive' && f.kind !== 'tropfen' && !(f.kind === 'makrone' && f.mode)) {
      if (f.kind === 'mello') { f.squash = 0.35; h.y = top; bounce(h, 420, this.skills); this.say('squish', f.x, top); } else { this.pop(f); bounce(h, h.jumpWas ? 330 : 235, this.skills); if (h.jumpWas) h.rising = true; }
      return;
    }
    this.hurt(f.x);
  }

  private stepFoes(dt: number) {
    const h = this.hero, t = this.terrain;
    const wall = (f: Foe, d: number, w: number) => t.solid(Math.floor((f.x + d * (w + 1)) / T), Math.floor((f.y - 6) / T)) || f.x + d * w < 2 || f.x + d * w > this.level.w * T - 2;
    const edge = (f: Foe, d: number, w: number) => { const c = t.at(Math.floor((f.x + d * w) / T), Math.floor((f.y + 2) / T)); return c === Cell.Air || c === Cell.Spike || c === Cell.Liquid || c === Cell.Fake || c === Cell.WindRight || c === Cell.WindLeft; };
    for (const f of this.foes) {
      if (f.gone) continue;
      const dx = h.x - f.x, dy = h.y - f.y, [w, tall] = SIZE[f.kind];
      if (Math.abs(dx) > 330 || Math.abs(dy) > 330) continue;
      f.t += dt; f.age += dt; f.squash -= dt;
      switch (f.kind) {
        case 'kruemel': case 'mello': case 'olive': {
          const v = { kruemel: 27, mello: 16, olive: 38 }[f.kind];
          if (wall(f, f.face, w) || edge(f, f.face, w)) f.face = -f.face as 1 | -1;
          if (f.squash <= 0) f.x += f.face * v * dt;
          break;
        }
        case 'makrone': {
          // Strolls with its mouth shut, then opens wide: only a dash helps against that.
          if (f.mode === 0) { if (wall(f, f.face, w) || edge(f, f.face, w)) f.face = -f.face as 1 | -1; f.x += f.face * 22 * dt; if (f.t > 1.9) { f.mode = 1; f.t = 0; } } else if (f.t > 1) { f.mode = 0; f.t = 0; }
          break;
        }
        case 'wolke': {
          // Follows along its own bit of sky and drops a spark.
          f.face = dx < 0 ? -1 : 1; f.y = f.hy + Math.sin(f.age * 2) * 3;
          if (f.mode === 0) { const to = Math.abs(dx) < 150 ? Math.max(f.hx - 56, Math.min(f.hx + 56, h.x)) : f.hx; f.x += Math.max(-34, Math.min(34, (to - f.x) * 3)) * dt; if (f.t > 1.8 && Math.abs(dx) < 90 && dy > 0) { f.mode = 1; f.t = 0; this.say('charge', f.x, f.y); } }
          else if (f.t > 0.5) { f.mode = 0; f.t = 0; this.say('shoot', f.x, f.y, 0, 'blitz'); this.shots.push({ kind: 'blitz', x: f.x, y: f.y + 3, vx: 0, vy: 120, g: 260, r: 4, age: 0, life: 2, wait: 0 }); }
          break;
        }
        case 'wespe': {
          const s = Math.sin(f.age * 1.7), was = f.x;
          if (f.up) { f.y = f.hy + s * 40; f.x = f.hx + Math.sin(f.age * 3.4) * 5; f.face = dx < 0 ? -1 : 1; } else { f.x = f.hx + s * 46; f.y = f.hy + Math.sin(f.age * 5) * 5; f.face = f.x < was ? -1 : 1; }
          break;
        }
        case 'toast': {
          if (f.mode === 0) { if (Math.abs(dx) < 130) f.face = dx < 0 ? -1 : 1; if (f.t > 1.15 && Math.abs(dx) < 150) { f.mode = 1; f.vy = -245; f.vx = edge(f, f.face, 30) ? 0 : f.face * 46; } }
          else {
            f.vy += 780 * dt; f.y += f.vy * dt;
            if (!wall(f, Math.sign(f.vx), w)) f.x += f.vx * dt;
            const row = Math.floor(f.y / T);
            if (f.vy > 0 && !edge({ ...f, y: row * T }, 0, 0) && f.y - row * T < 8) { f.y = row * T; f.mode = 0; f.t = 0; f.vy = 0; f.squash = 0.15; }
            if (f.y > this.level.h * T + 60) f.gone = true;
          }
          break;
        }
        case 'pfeffer': {
          if (f.mode === 0) { f.face = dx < 0 ? -1 : 1; if (f.t > 1.7 && Math.abs(dx) < 175 && Math.abs(dy) < 80) { f.mode = 1; f.t = 0; } }
          else if (f.t > 0.45) { f.mode = 0; f.t = 0; this.say('shoot', f.x, f.y); this.shots.push({ kind: 'pfeffer', x: f.x + f.face * 9, y: f.y - 11, vx: f.face * 92, vy: Math.max(-24, Math.min(24, dy * 0.25)), g: 0, r: 4, age: 0, life: 2.6, wait: 0 }); }
          break;
        }
        case 'zitrone': {
          if (f.mode === 0) { if (Math.abs(dx) < 125 && Math.abs(dy) < 26 && f.t > 0.5) { f.mode = 1; f.t = 0; f.face = dx < 0 ? -1 : 1; this.say('charge', f.x, f.y); } }
          else if (f.mode === 1) { if (f.t > 0.45) { f.mode = 2; f.t = 0; } }
          else if (f.mode === 2) { f.x += f.face * 150 * dt; if (wall(f, f.face, w) || edge(f, f.face, w + 2) || f.t > 2.2) { f.mode = 3; f.t = 0; } }
          else if (f.t > 1.1) { f.mode = 0; f.t = 0; }
          break;
        }
        case 'tropfen': {
          if (f.mode === 0) { if (Math.abs(dx) < 20 && dy > 0 && dy < 190 && f.t > 0.4) { f.mode = 1; f.t = 0; this.say('drip', f.x, f.y); } }
          else if (f.mode === 1) { if (f.t > 0.38) { f.mode = 2; f.vy = 0; } }
          else if (f.mode === 2) { f.vy = Math.min(300, f.vy + 620 * dt); f.y += f.vy * dt; const c = t.at(Math.floor(f.x / T), Math.floor(f.y / T)); if (c !== Cell.Air && c !== Cell.Fake) { this.say('splat', f.x, f.y, 0, this.def.world); f.mode = 3; f.t = 0; } }
          else if (f.t > 1.8) { f.mode = 0; f.t = 0; f.y = f.hy; f.squash = 0.3; }
          if (f.mode === 2) this.meet(f, w, tall);
          continue;
        }
        case 'geist': {
          const seen = h.face === (dx > 0 ? -1 : 1);
          f.mode = seen ? 1 : 0; f.face = dx < 0 ? -1 : 1;
          const d = Math.hypot(dx, dy - 2) || 1, v = seen ? 0 : d < 170 ? 40 : 0;
          f.vx += ((dx / d) * v - f.vx) * Math.min(1, 4 * dt); f.vy += (((dy - 1) / d) * v - f.vy) * Math.min(1, 4 * dt);
          f.x += f.vx * dt; f.y += f.vy * dt + Math.sin(f.age * 3) * 0.12;
          break;
        }
      }
      this.meet(f, w, tall);
    }
  }

  private stepShots(dt: number) {
    const h = this.hero, t = this.terrain;
    for (const s of this.shots) {
      if (s.wait > 0) { s.wait -= dt; continue; }
      s.age += dt; s.vy += s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.mine) { for (const f of this.foes) if (!f.gone && Math.abs(f.x - s.x) < 14 && Math.abs(f.y - s.y) < 18) this.pop(f); continue; }
      const cy = s.y - (s.kind === 'welle' ? 6 : s.kind === 'wirbel' ? 10 : 0);
      if (this.phase === 'play' && Math.abs(h.x - s.x) < s.r + HALF - 1 && Math.abs(h.y - TALL / 2 - cy) < s.r + TALL / 2 - 2) {
        if (h.dash > 0 && s.kind !== 'welle' && s.kind !== 'wirbel' && s.kind !== 'zapfen') { s.life = 0; this.say('splat', s.x, s.y, 0, s.kind); continue; }
        if (this.hurt(s.x)) s.life = s.kind === 'welle' || s.kind === 'wirbel' ? s.life : 0;
      }
      if (s.kind === 'welle' || s.kind === 'wirbel') { if (t.solid(Math.floor((s.x + Math.sign(s.vx) * 5) / T), Math.floor((s.y - 4) / T))) s.life = 0; continue; }
      const c = t.at(Math.floor(s.x / T), Math.floor((s.y + s.r * 0.5) / T));
      if (s.age > 0.06 && (t.solid(Math.floor(s.x / T), Math.floor((s.y + s.r * 0.5) / T)) || (c === Cell.Plank && s.vy > 40 && s.g > 0 && s.kind !== 'zapfen') || s.y > t.flood)) {
        s.life = 0; this.say('splat', s.x, s.y, 0, s.kind);
        if (s.kind === 'honig' && this.boss) this.puddles.push({ x: s.x, y: Math.floor((s.y + s.r * 0.5) / T) * T, w: 17, life: 4 });
      }
    }
    this.shots = this.shots.filter((s) => s.age < s.life);
    for (const p of this.puddles) p.life -= dt;
    this.puddles = this.puddles.filter((p) => p.life > 0);
  }

  private stepJets(dt: number) {
    const h = this.hero;
    for (const j of this.jets) { const was = j.t; j.t += dt; if (was < j.warn && j.t >= j.warn) this.say('jet', j.x, h.y); if (j.t > j.warn && j.t < j.warn + j.blow && Math.abs(h.x - j.x) < j.w / 2 + 2) this.hurt(j.x); }
    this.jets = this.jets.filter((j) => j.t < j.warn + j.blow);
  }

  /** Boss code uses these. */
  shoot(kind: ShotKind, x: number, y: number, vx: number, vy: number, o: Partial<Shot> = {}) { this.shots.push({ kind, x, y, vx, vy, g: 0, r: 6, age: 0, life: 6, wait: 0, ...o }); }
  tell(t: Extract<Ev, { n?: number }>['t'], x: number, y: number, n?: number, kind?: string) { this.say(t, x, y, n, kind); }
  /** The hero hits a boss: dash, pound or a jump on the head. Returns true when they touched at all. */
  strike(b: { x: number; y: number; w: number; tall: number }, open: boolean, bites: boolean): boolean {
    const h = this.hero, top = b.y - b.tall;
    if (this.phase !== 'play' || Math.abs(h.x - b.x) > b.w + HALF || h.y < top || h.y - TALL > b.y) return false;
    const above = h.vy > 30 && h.y < top + 14;
    if (open && (above || this.hot > 0)) { bounce(h, 300, this.skills); h.vx = (h.x < b.x ? -1 : 1) * 120; h.lock = 0.15; this.safe = Math.max(this.safe, 0.6); return true; }
    if (above) { h.y = top; bounce(h, 280, this.skills); this.say('clank', h.x, top); return false; }
    if (bites) this.hurt(b.x); else if (this.hot > 0) { h.dash = 0; h.vx = (h.x < b.x ? -1 : 1) * 120; h.lock = 0.12; this.say('clank', h.x, h.y - 8); }
    return false;
  }
}
