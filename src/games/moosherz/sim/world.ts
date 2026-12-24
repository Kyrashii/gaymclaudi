import { RUNS, type RunId } from '../data/races';
import { DAY, flight, night } from './day';
import { Rng, clamp } from '@kit/math';
import { Area, T, type Gift, type ItemId, type Room, type Spec, type Thing } from './area';
import { BOSSES } from './bosses';
import { BRAINS, FOES, blocks, bump, gap, type BossId, type Foe, type FoeId, type How } from './foes';
import { DREAMS, endless, type Dream, type DreamId } from './dreams';
import type { PinId } from './pins';
import { flag, receive, type State } from './state';

export type Act = 'free' | 'roll' | 'slash' | 'spin' | 'use' | 'hook' | 'fly' | 'glide' | 'fall' | 'hold' | 'walk' | 'dead';
export interface Hero {
  x: number; y: number; px: number; py: number;
  /** Walking speed including ice and wind, plus the push from hits. */
  vx: number; vy: number; kx: number; ky: number;
  aim: number; moving: boolean;
  act: Act; t: number;
  /** Seconds nothing can hurt. */
  safe: number; hurt: number;
  /** Seconds the needle button has been held. */
  charge: number;
  pushing: number;
  /** Which strike of the three this is, the third hits hardest. */
  combo: number;
}
export type ShotKind = 'samen' | 'eis' | 'stein' | 'blase' | 'dorn' | 'glut' | 'spiegel' | 'funke' | 'feder';
export interface Shot { kind: ShotKind; x: number; y: number; px: number; py: number; vx: number; vy: number; age: number; life: number; foe: boolean; room: number }
export interface Drop { kind: 'herz' | 'taler' | 'taler5'; x: number; y: number; px: number; py: number; z: number; vx: number; vy: number; vz: number; age: number }
export interface Zone { kind: 'zapfen' | 'wurzel' | 'blitz'; x: number; y: number; r: number; age: number; life: number }
export interface Bomb { x: number; y: number; px: number; py: number; vx: number; vy: number; z: number; vz: number; age: number }
export interface Wing { x: number; y: number; px: number; py: number; a: number; age: number; back: boolean; carry: Drop[]; hit: Set<unknown> }
export interface Hook { x: number; y: number; px: number; py: number; a: number; len: number; back: boolean; post: { x: number; y: number } | null }
export interface Roller { x: number; y: number; px: number; py: number; dx: number; dy: number; room: number }

export type SimEvent =
  | { t: 'slash' | 'spin' | 'throw' | 'hookshot' | 'glut' | 'charge' | 'fall' | 'dead' | 'solved' | 'honey' | 'pushed' | 'full' | 'roll' | 'smite' | 'comb' | 'glide' }
  | { t: 'hit' | 'clink' | 'stun' | 'dash' | 'thud' | 'rumble' | 'land' | 'blub' | 'lid' | 'melt' | 'freeze' | 'boom' | 'cut' | 'smash' | 'burn' | 'fire' | 'target' | 'switch' | 'plate' | 'hooked' | 'plop' | 'gust' | 'flap' | 'zap' | 'crumble' | 'sprout' | 'splash'; x: number; y: number; look?: string }
  | { t: 'sleep'; x: number; y: number; foe: Foe } | { t: 'ouch'; dmg: number } | { t: 'pick'; kind: Drop['kind'] }
  | { t: 'gift'; gift: Gift; from: string } | { t: 'moos'; x: number; y: number } | { t: 'door'; x: number; y: number; how: string } | { t: 'nokey'; big: boolean }
  | { t: 'room'; room: number } | { t: 'area'; id: string } | { t: 'leave'; link: string } | { t: 'talk'; who: string } | { t: 'read'; text: string } | { t: 'hole'; name: string } | { t: 'bell'; opens: string }
  | { t: 'shield' | 'chime'; x: number; y: number } | { t: 'wave'; n: number; of: number } | { t: 'dreamwon'; id: DreamId }
  | { t: 'glow'; x: number; y: number } | { t: 'start'; run: RunId } | { t: 'count'; n: number } | { t: 'gate'; x: number; y: number; left: number } | { t: 'finish'; run: RunId; time: number } | { t: 'lost'; run: RunId } | { t: 'boss'; name: string } | { t: 'bossdown'; x: number; y: number; id: string };

export interface Race { id: RunId; /** Next gate. */ n: number; /** Below zero while the start is counted down. */ time: number }
export interface Move { x: number; y: number; held?: boolean }
const HW = 5, HH = 4, SPEED = 84, REACH = 25;
/** Seconds a roll takes and how long the next one has to wait. */
const ROLL = 0.3, ROLL_REST = 0.42;
/** Seconds the dandelion carries Mirle after a roll, and how long a crumbling cloud holds and stays away. */
const GLIDE = 0.4, HOLD = 0.7, AWAY = 2.2;
export const BOSS_OF: Record<string, BossId> = { d1: 'knurz', d2: 'klapp', d3: 'widder', d4: 'dornling', d5: 'gans' };
/** Seconds until an item is ready again. */
export const REST: Record<ItemId, number> = { nadel: 0, ahorn: 0.1, nuss: 2.2, ranke: 0.25, glut: 0.45 };
/** Things a flying wing or hook passes. */
const LOW: ReadonlySet<string> = new Set(['bush', 'grass', 'pot', 'plate', 'peg', 'npc', 'sign', 'chest', 'leaf', 'moos', 'hole', 'portal', 'block', 'torch', 'boulder', 'thorn', 'post', 'deco']);

/** The rules of the game. No drawing, no sound: those listen to `events`. */
export class World {
  area!: Area;
  hero: Hero = { x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, kx: 0, ky: 0, aim: Math.PI / 2, moving: false, act: 'free', t: 0, safe: 0, hurt: 0, charge: 0, pushing: 0, combo: 0 };
  foes: Foe[] = []; shots: Shot[] = []; drops: Drop[] = []; zones: Zone[] = []; bombs: Bomb[] = []; rollers: Roller[] = [];
  wing: Wing | null = null; hook: Hook | null = null;
  events: SimEvent[] = [];
  rest: Record<ItemId, number> = { nadel: 0, ahorn: 0, nuss: 0, ranke: 0, glut: 0 };
  room = -1;
  /** Orange pegs are up while false. */
  flipped = false;
  gift: Gift | null = null;
  boss: Foe | null = null;
  time = 0;
  /** Set while the picture slides to the next room. */
  slide: { from: number; t: number; dx: number; dy: number } | null = null;
  rng: Rng;
  private ids = 0;
  private cleared = new Set<number>();
  private entry = { x: 0, y: 0 };
  private hadFoes = false;
  /** Fights that only happen while Mirle sleeps. */
  dream: Dream | null = null;
  race: Race | null = null;
  /** Seconds of quick feet after a roll, and when each firefly of the moon badge may pinch again. */
  private quick = 0; private pinch = [0, 0, 0];
  /** The shell badge is up. */
  shell = false;
  rollRest = 0;
  /** A storm in the whole room, for the picture. */
  wind: { x: number; y: number } | null = null;
  private rolling = { x: 0, y: 1 };
  /** The tile a roll began on. */
  private left = { x: -1, y: -1 };
  /** Where the thumb points right now, so a roll out of a swing goes there and not at the foe. */
  private wish = { x: 0, y: 0 };
  private struck = -9;
  private heavy = false;

  constructor(readonly state: State, private make: (id: string) => Area, seed = 7) { this.rng = new Rng(seed); }

  emit(e: SimEvent) { this.events.push(e); }
  wears(p: PinId) { return this.state.pins.includes(p); }
  /** Seconds the button has to be held for the whirl. */
  get full() { return this.wears('krone') ? 0.28 : 0.55; }

  /* ------------------------------------------------ places */
  /** Loads a map and puts the hero at a portal, or at x, y in pixels. */
  enter(id: string, at: { link: string } | { x: number; y: number }) {
    const a = (this.area = this.make(id));
    this.foes = []; this.shots = []; this.drops = []; this.zones = []; this.bombs = []; this.rollers = []; this.wing = this.hook = this.boss = null; this.slide = null;
    this.race = null; this.cleared.clear(); this.flipped = false; this.room = -1; this.gift = null;
    for (const t of a.things) this.restore(t);
    for (const b of a.bridges) if (flag(this.state, `solved:${a.id}:${a.rooms[b.room].key}`)) a.ground[b.y][b.x] = '=';
    let x: number, y: number;
    if ('link' in at) {
      const p = a.things.find((t) => t.k === 'portal' && (t.s as { link: string }).link === at.link);
      if (!p) throw new Error(`${id}: no portal "${at.link}"`);
      x = p.x; y = p.y + (id === 'welt' ? 15 : -17);
      this.hero.aim = id === 'welt' ? Math.PI / 2 : -Math.PI / 2;
    } else ({ x, y } = at);
    const h = this.hero;
    h.x = h.px = x; h.y = h.py = y; h.vx = h.vy = h.kx = h.ky = 0; h.act = 'free'; h.t = 0; h.safe = 0.8; h.pushing = 0;
    this.emit({ t: 'area', id });
    this.enterRoom(this.roomOf(x, y));
  }

  /** Puts a thing into the state the save remembers. */
  private restore(t: Thing) {
    const st = this.state, s = t.s, done = flag(st, t.id) > 0;
    if ((t.k === 'boulder' || t.k === 'thorn' || t.k === 'ice' || t.k === 'leaf' || t.k === 'moos') && done) t.gone = true;
    if (t.k === 'thorn' && flag(st, 'ende')) t.gone = true;
    if (s.k === 'chest') { if (done) t.on = 1; if (s.hidden && !this.solved(t.room)) { t.gone = true; } }
    if (s.k === 'door' && (done || (s.lock === 'shut' && this.solved(t.room)))) { t.gone = true; }
    if (s.k === 'torch' && !s.lit && this.solved(t.room)) t.on = 1;
    if (s.k === 'target' && this.solved(t.room)) t.on = 1;
    if (s.k === 'bell' && done) { t.on = 1; this.lower(s.opens); }
    if (s.k === 'hole' && done) t.on = 1;
    if (s.k === 'npc' && s.who === 'dornkind' && !flag(st, 'ende')) t.gone = true;
    if (s.k === 'npc' && s.who === 'gossel' && (!flag(st, 'boss:d5') || flag(st, 'gossel'))) t.gone = true;
    if (s.k === 'glow' && done) t.gone = true;
    if (s.k === 'portal' && s.link === 'd5' && !flag(st, 'ranke')) t.gone = true;
  }
  /** Turns the water in front of a bell into a bridge. `opens` is x0,y0,x1,y1 in tiles. */
  private lower(opens: string) { const [x0, y0, x1, y1] = opens.split(',').map(Number); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.area.ground[y][x] = '='; }

  solved(room: number) { const r = this.area.rooms[room]; return !!r && flag(this.state, `solved:${this.area.id}:${r.key}`) > 0; }
  roomOf(x: number, y: number) { return this.area.room(Math.floor(x / T), Math.floor(y / T)); }
  get roomDef() { return this.area.rooms[this.room]?.def ?? null; }
  /** Current room in pixels. */
  roomRect() { const r: Room = this.area.rooms[this.room]; return { x0: r.x0 * T, y0: r.y0 * T, x1: r.x1 * T, y1: r.y1 * T }; }
  get outdoors() { return this.area.id === 'welt'; }

  /** Dornling's vine shoots up while Mirle watches. */
  /** Once greeted, the gosling stops waiting and follows Mirle. The view keeps it at her heels. */
  adopt() { if (flag(this.state, 'gossel')) for (const o of this.area.things) if (o.s.k === 'npc' && o.s.who === 'gossel') o.gone = true; }
  sprout() { const t = this.area.things.find((o) => o.gone && o.s.k === 'portal' && o.s.link === 'd5'); if (t && flag(this.state, 'ranke')) { t.gone = false; t.t = 0; this.emit({ t: 'sprout', x: t.x, y: t.y }); } }

  private enterRoom(i: number) {
    const from = this.room, st = this.state, h = this.hero;
    this.room = i; this.foes = []; this.shots = []; this.zones = []; this.bombs = []; this.rollers = []; this.wing = this.hook = null; this.boss = null;
    this.entry = { x: h.x, y: h.y }; this.shell = this.wears('muschel');
    for (const t of this.area.things) {
      if (t.room !== i) continue;
      const s = t.s;
      if (s.k === 'foe' && !this.cleared.has(i)) this.spawn(s.foe, t.x, t.y, !!s.big);
      if (s.k === 'boss' && !flag(st, `boss:${this.area.id}`)) this.wakeBoss(t);
      if (s.k === 'roller') this.rollers.push({ x: t.x, y: t.y, px: t.x, py: t.y, dx: s.dx, dy: s.dy, room: i });
      if (s.k === 'pot' && !this.outdoors) t.gone = false;
      if (s.k === 'block' && from !== i) this.area.move(t, Number(t.id.split(':')[1].split(',')[0]), Number(t.id.split(',')[1])), t.x = t.tx * T + 8, t.y = t.ty * T + 8;
      if (s.k === 'plate' || s.k === 'puff') t.on = 0;
      if (s.k === 'target' && !this.solved(i)) t.on = 0;
      if (s.k === 'torch' && !s.lit && !this.solved(i)) t.on = 0;
    }
    this.hadFoes = this.foes.length > 0;
    if (this.dream) { this.emit({ t: 'room', room: i }); return; }
    if (!this.outdoors) st.flags[`seen:${this.area.id}:${this.area.rooms[i].key}`] = 1;
    Object.assign(st, { area: this.area.id, x: h.x, y: h.y });
    this.emit({ t: 'room', room: i });
  }

  private spawn(kind: FoeId | BossId, x: number, y: number, big = false): Foe {
    const def = FOES[kind], boss = kind in BOSSES, hp = big ? def.hp * 3 : def.hp;
    const f: Foe = { id: ++this.ids, kind, def, x, y, px: x, py: y, z: 0, vx: 0, vy: 0, kvx: 0, kvy: 0, heading: Math.PI / 2, hp, max: hp, mode: 0, t: 0, age: this.rng.range(0, 1), hurt: 0, stun: 0, big, boss, room: this.room, n: boss ? -1 : 0, guard: kind === 'widder' ? 2 : -1 };
    this.foes.push(f);
    return f;
  }
  private wakeBoss(t: Thing) {
    this.boss = this.spawn(BOSS_OF[this.area.id], t.x, t.y);
    this.boss.t = -1.6;
    // Every way out closes until one of the two sleeps.
    const r = this.area.rooms[this.room];
    for (let y = r.y0; y < r.y1; y++) for (let x = r.x0; x < r.x1; x++) {
      const rim = x === r.x0 || y === r.y0 || x === r.x1 - 1 || y === r.y1 - 1;
      if (!rim || this.area.wall(x, y) || this.area.at(x, y)) continue;
      const side = x === r.x0 || x === r.x1 - 1, d = this.area.add(x, y, { k: 'door', lock: 'cage', side });
      d.t = 0;
    }
    this.emit({ t: 'boss', name: this.boss.def.name });
  }
  private uncage() { for (const t of this.area.things) if (t.s.k === 'door' && t.s.lock === 'cage' && !t.gone) { t.gone = true; this.emit({ t: 'door', x: t.x, y: t.y, how: 'cage' }); } }

  /* ------------------------------------------------ collision */
  pegUp(t: Thing) { return t.s.k === 'peg' && t.s.blue === this.flipped; }
  private blocked(tx: number, ty: number) {
    const a = this.area;
    if (a.wall(tx, ty) || (a.water(tx, ty) && !this.aloft)) return true;
    const t = a.at(tx, ty);
    if (!t) return false;
    if (t.k === 'peg') return this.pegUp(t) && !(Math.abs(t.x - this.hero.x) < T / 2 + 3 && Math.abs(t.y - this.hero.y) < T / 2 + 3);
    return t.solid;
  }
  /** The dandelion holds her: neither pits nor water matter. */
  get aloft() { const { act } = this.hero; return act === 'glide' || (act === 'roll' && flag(this.state, 'schirm') > 0); }
  /** Nothing to stand on. A crumbling cloud counts as ground while it lasts. */
  gap(tx: number, ty: number) { const a = this.area; if (a.water(tx, ty)) return true; if (!a.pit(tx, ty)) return false; const t = a.at(tx, ty); return !(t?.k === 'puff' && t.on < 2); }
  /** The thing or wall a walking box runs into, or null. */
  private touch(x: number, y: number, hw = HW, hh = HH): { tx: number; ty: number } | null {
    for (const cy of [y - hh, y + hh - 0.01]) for (const cx of [x - hw, x + hw - 0.01]) { const tx = Math.floor(cx / T), ty = Math.floor(cy / T); if (this.blocked(tx, ty)) return { tx, ty }; }
    return null;
  }
  /** Straight line for wings, hooks and shots: true while nothing tall is in the way. */
  private open(x: number, y: number) {
    const tx = Math.floor(x / T), ty = Math.floor(y / T), a = this.area;
    if (a.wall(tx, ty)) return false;
    const t = a.at(tx, ty);
    return !t?.solid || LOW.has(t.k);
  }

  private walk(dx: number, dy: number) {
    const h = this.hero;
    const axis = (ax: number, ay: number) => {
      if (!ax && !ay) return true;
      if (!this.touch(h.x + ax, h.y + ay)) { h.x += ax; h.y += ay; return true; }
      // Slip around corners, so a thumb does not have to hit doors exactly.
      for (const n of [3, 6, 8]) for (const s of [-1, 1]) {
        const sx = ax ? 0 : s * n, sy = ax ? s * n : 0;
        if (!this.touch(h.x + ax + sx, h.y + ay + sy) && !this.touch(h.x + sx, h.y + sy)) { const v = Math.min(Math.abs(ax + ay), 1.3); h.x += Math.sign(sx) * v; h.y += Math.sign(sy) * v; return false; }
      }
      return false;
    };
    const a = axis(dx, 0), b = axis(0, dy);
    return a && b;
  }

  /* ------------------------------------------------ actions */
  /** The thing in front that wants to be used, for the label on the button. */
  focus(): Thing | null {
    const h = this.hero;
    if (h.act !== 'free') return null;
    let best: Thing | null = null, bd = 26;
    for (const t of this.around(h.x, h.y, 2)) {
      if (!(t.k === 'npc' || t.k === 'sign' || (t.k === 'chest' && !t.on) || t.k === 'hole' || (t.k === 'start' && !this.race))) continue;
      const dy = t.y - h.y, dx = t.x - h.x, d = Math.hypot(dx, dy);
      if (d < bd && (d < 13 || gap(h.aim, Math.atan2(dy, dx)) < 1.15)) { bd = d; best = t; }
    }
    return best;
  }
  around(x: number, y: number, n: number) {
    const cx = Math.floor(x / T), cy = Math.floor(y / T), out: Thing[] = [];
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const t = this.area.at(cx + i, cy + j); if (t && !out.includes(t)) out.push(t); }
    return out;
  }

  /** Main button: talks, reads and opens, or swings the needle. */
  attack() {
    const h = this.hero, t = this.focus();
    if (h.act !== 'free' || this.slide) return;
    if (t && !this.foes.some((f) => Math.hypot(f.x - h.x, f.y - h.y) < 40)) { h.aim = Math.atan2(t.y - h.y, t.x - h.x); this.use(t); return; }
    if (!this.state.items.nadel) return;
    this.lock(46, 1.7);
    // Three in a row: the last one is wide and strong.
    h.combo = this.time - this.struck < 0.5 ? (h.combo % 3) + 1 : 1; this.struck = this.time; this.heavy = h.combo === 3;
    h.act = 'slash'; h.t = 0; this.emit({ t: this.heavy ? 'smite' : 'slash' });
    const long = this.wears('tatze') ? 8 : 0;
    this.strike(REACH + long + (this.heavy ? 6 : 0), this.heavy ? 1.9 : 1.35, 'nadel', this.power + (this.heavy ? 1 : 0));
    this.heavy = false;
    if (h.combo === 3 && this.wears('donner')) for (const f of this.foes.filter((o) => o.hurt <= 0 && Math.hypot(o.x - h.x, o.y - h.y) < 96).slice(0, 3)) if (this.hit(f, 2, 'blitz', h.x, h.y)) this.emit({ t: 'zap', x: f.x, y: f.y - f.z });
    if (this.wears('funke') && this.state.hp >= this.state.max) this.shots.push({ kind: 'funke', x: h.x + Math.cos(h.aim) * 14, y: h.y - 4 + Math.sin(h.aim) * 12, px: h.x, py: h.y, vx: Math.cos(h.aim) * 230, vy: Math.sin(h.aim) * 230, age: 0, life: 0.5, foe: false, room: this.room });
    // Swinging at a seed sends it back.
    for (const s of this.shots) if (s.foe && Math.hypot(s.x - h.x, s.y - h.y) < REACH + 6 && s.kind !== 'eis') { const v = Math.hypot(s.vx, s.vy) * 1.5; s.foe = false; s.kind = s.kind === 'samen' ? 'spiegel' : s.kind; s.vx = Math.cos(h.aim) * v; s.vy = Math.sin(h.aim) * v; s.age = 0; this.emit({ t: 'clink', x: s.x, y: s.y }); }
  }
  /** What one strike takes off. */
  private get power() { return this.state.needle + (this.wears('beere') && this.state.hp <= 4 ? 1 : 0); }
  /** Tumbles out of the way. Nothing hurts on the way, but pits stay pits, unless the dandelion opens. */
  roll() {
    const h = this.hero;
    // A press just past the edge still opens the dandelion: thumbs are late, not wrong.
    if (h.act === 'fall' && h.t < 0.18 && this.state.items.nadel && flag(this.state, 'schirm')) { const a = Math.hypot(this.wish.x, this.wish.y) > 0.2 ? Math.atan2(this.wish.y, this.wish.x) : h.aim; h.aim = a; h.vx = Math.cos(a) * 190; h.vy = Math.sin(a) * 190; h.safe = Math.max(h.safe, 0.2); this.float(); return true; }
    if (!this.state.items.nadel || this.rollRest > 0 || this.slide || !['free', 'slash', 'use', 'glide'].includes(h.act)) return false;
    // In the air only a wind gives her something to push off from.
    if (h.act === 'glide' && !this.area.stream(Math.floor(h.x / T), Math.floor((h.y + 2) / T))) return false;
    if (Math.hypot(this.wish.x, this.wish.y) > 0.2) h.aim = Math.atan2(this.wish.y, this.wish.x);
    this.rolling = { x: Math.cos(h.aim), y: Math.sin(h.aim) };
    // Whoever misses the other side wakes up where she jumped off.
    if (h.act !== 'glide' && flag(this.state, 'schirm') && !this.area.pit(Math.floor(h.x / T), Math.floor((h.y + 2) / T))) this.entry = { x: h.x, y: h.y };
    this.left = { x: Math.floor(h.x / T), y: Math.floor((h.y + 2) / T) };
    h.act = 'roll'; h.t = 0; h.charge = 0; h.safe = Math.max(h.safe, ROLL + 0.06); this.rollRest = ROLL + (this.wears('feder') ? 0.04 : ROLL_REST);
    this.emit({ t: 'roll' });
    return true;
  }
  /** Letting go after holding the button. */
  release() {
    const h = this.hero;
    if (h.charge > this.full && this.state.spin && (h.act === 'free' || h.act === 'slash')) { h.act = 'spin'; h.t = 0; this.emit({ t: 'spin' }); this.strike(this.wears('krone') ? 42 : 33, 7, 'wirbel', this.power * 2); }
    h.charge = 0;
  }
  /** Turns the hero towards the closest foe, so thumbs need no precision. */
  private lock(range: number, cone: number) {
    const h = this.hero; let best = range;
    for (const f of this.foes) { const d = Math.hypot(f.x - h.x, f.y - h.y) - f.def.r, a = Math.atan2(f.y - h.y, f.x - h.x); if (d < best && gap(a, h.aim) < cone && !(f.boss && f.kind === 'knurz' && f.mode < 2)) { best = d; h.aim = a; } }
  }
  private strike(range: number, cone: number, how: How, dmg: number) {
    const h = this.hero;
    for (const f of [...this.foes]) { const d = Math.hypot(f.x - h.x, f.y - f.z * 0.4 - h.y), a = Math.atan2(f.y - h.y, f.x - h.x); if (d < range + f.def.r * (f.big ? 1.4 : 1) && (gap(a, h.aim) < cone || d < 11)) this.hit(f, dmg, how, h.x, h.y); }
    for (const t of this.around(h.x, h.y, 3)) { const d = Math.hypot(t.x - h.x, t.y - h.y), a = Math.atan2(t.y - h.y, t.x - h.x); if (d < range + 4 && (gap(a, h.aim) < cone || d < 9)) this.knock(t, how); }
  }

  /** An item button. Returns false when it is not ready. */
  item(id: ItemId) {
    const h = this.hero;
    if (!this.state.items[id] || this.rest[id] > 0 || h.act !== 'free' || this.slide) return false;
    if (id === 'ahorn') {
      if (this.wing) return false;
      const a = this.aimAt(140, 0.75, (t) => (t.k === 'target' && !t.on) || t.k === 'switch' || (t.k === 'bell' && !t.on), true);
      this.wing = { x: h.x, y: h.y - 6, px: h.x, py: h.y - 6, a, age: 0, back: false, carry: [], hit: new Set() };
      this.emit({ t: 'throw' });
    } else if (id === 'nuss') {
      if (this.bombs.length >= (this.wears('zwilling') ? 2 : 1)) return false;
      const v = h.moving ? 74 : 26;
      this.bombs.push({ x: h.x + Math.cos(h.aim) * 8, y: h.y + Math.sin(h.aim) * 6, px: h.x, py: h.y, vx: Math.cos(h.aim) * v, vy: Math.sin(h.aim) * v, z: 8, vz: 60, age: 0 });
      this.emit({ t: 'throw' });
    } else if (id === 'ranke') {
      const a = this.aimAt(150, 0.7, (t) => t.k === 'post' && Math.hypot(t.x - h.x, t.y - h.y) > 30, true);
      this.hook = { x: h.x, y: h.y - 5, px: h.x, py: h.y - 5, a, len: 0, back: false, post: null };
      h.act = 'hook'; h.t = 0; this.emit({ t: 'hookshot' }); this.rest.ranke = REST.ranke; h.aim = a;
      return true;
    } else if (id === 'glut') {
      const a = this.aimAt(50, 1.0, (t) => (t.k === 'torch' && !t.on) || t.k === 'thorn' || t.k === 'ice', true);
      this.shots.push({ kind: 'glut', x: h.x + Math.cos(a) * 7, y: h.y - 3 + Math.sin(a) * 6, px: h.x, py: h.y, vx: Math.cos(a) * 135, vy: Math.sin(a) * 135, age: 0, life: 0.34, foe: false, room: this.room });
      h.aim = a; this.emit({ t: 'glut' });
    }
    h.aim = this.wing?.age === 0 ? this.wing.a : h.aim;
    h.act = 'use'; h.t = 0; this.rest[id] = id === 'nuss' && this.wears('zwilling') ? 0.5 : REST[id];
    return true;
  }
  private aimAt(range: number, cone: number, want: (t: Thing) => boolean, foesToo: boolean) {
    const h = this.hero; let best = Infinity, a = h.aim;
    const look = (x: number, y: number, bias: number) => {
      const d = Math.hypot(x - h.x, y - h.y), b = Math.atan2(y - h.y, x - h.x), g = gap(b, h.aim), score = d * 0.6 + g * 150 + bias;
      if (d > range || (g > cone && d > 18) || score >= best) return;
      for (let s = 10; s < d - 12; s += 6) if (!this.open(h.x + Math.cos(b) * s, h.y - 2 + Math.sin(b) * s)) return;
      best = score; a = b;
    };
    for (const t of this.around(h.x, h.y, 10)) if (want(t)) look(t.x, t.y, 0);
    if (foesToo) for (const f of this.foes) look(f.x, f.y - f.z * 0.5, 14);
    return a;
  }

  private use(t: Thing) {
    const s = t.s;
    if (s.k === 'npc') this.emit({ t: 'talk', who: s.who });
    else if (s.k === 'sign') this.emit({ t: 'read', text: s.text });
    else if (s.k === 'start') this.emit({ t: 'start', run: s.run });
    else if (s.k === 'hole') { if (!t.on) { t.on = 1; t.t = 0; this.state.flags[t.id] = 1; } this.emit({ t: 'hole', name: s.name }); }
    else if (s.k === 'chest' && !t.on) { t.on = 1; t.t = 0; this.state.flags[t.id] = 1; this.give(s.gives, 'chest'); }
  }
  /** Holds something up and puts it in the bag. */
  give(g: Gift, from: string) { const h = this.hero; receive(this.state, g, this.area.id); this.gift = g; h.act = 'hold'; h.t = 0; h.aim = Math.PI / 2; h.moving = false; this.emit({ t: 'gift', gift: g, from }); }

  /** Something hits a thing on the map. */
  private knock(t: Thing, how: How) {
    const s = t.s, st = this.state, melee = how === 'nadel' || how === 'wirbel';
    const mossy = () => { if ('moos' in s && s.moos && !flag(st, t.id)) { st.flags[t.id] = 1; this.foundMoos(t.x, t.y); return true; } return false; };
    switch (s.k) {
      case 'bush': case 'grass': case 'pot':
        if (how === 'ranke') return;
        t.gone = true; this.emit({ t: s.k === 'pot' ? 'smash' : 'cut', x: t.x, y: t.y, look: s.k });
        if (!mossy()) this.loot(t.x, t.y, s.k === 'grass' ? 0.12 : 0.34);
        break;
      case 'boulder': if (how === 'nuss') { t.gone = true; st.flags[t.id] = 1; this.emit({ t: 'smash', x: t.x, y: t.y, look: 'boulder' }); if (s.moos) this.foundMoos(t.x, t.y); } else if (melee) this.emit({ t: 'clink', x: t.x, y: t.y }); break;
      case 'door': if (s.lock === 'crack' && how === 'nuss') this.openDoor(t, 'crack'); break;
      case 'target': if (!t.on && how !== 'glut') { t.on = 1; t.t = 0; this.emit({ t: 'target', x: t.x, y: t.y }); } break;
      case 'switch': if (how !== 'glut' && t.t > 0.4) { t.t = 0; this.flipped = !this.flipped; for (const p of this.area.things) if (p.k === 'peg') p.t = 0; this.emit({ t: 'switch', x: t.x, y: t.y }); } break;
      case 'bell': if (!t.on) { t.on = 1; t.t = 0; st.flags[t.id] = 1; this.lower(s.opens); this.emit({ t: 'bell', opens: s.opens }); } break;
      case 'torch': if (how === 'glut' && !t.on) { t.on = 1; t.t = 0; this.emit({ t: 'fire', x: t.x, y: t.y }); } break;
      case 'thorn': if ((how === 'glut' || how === 'nuss') && !t.on) { t.on = 1; t.t = 0; this.emit({ t: 'burn', x: t.x, y: t.y }); } else if (melee) this.emit({ t: 'clink', x: t.x, y: t.y }); break;
      case 'ice': if (how === 'glut') { t.gone = true; st.flags[t.id] = 1; this.emit({ t: 'melt', x: t.x, y: t.y }); } else if (melee) this.emit({ t: 'clink', x: t.x, y: t.y }); break;
    }
  }
  private foundMoos(x: number, y: number) { this.state.moos++; this.emit({ t: 'moos', x, y }); }
  private openDoor(t: Thing, how: string) { t.gone = true; this.state.flags[t.id] = 1; this.emit({ t: 'door', x: t.x, y: t.y, how }); }

  private loot(x: number, y: number, p: number) {
    if (!this.rng.chance(this.wears('klee') ? p * 1.8 : p)) return;
    const low = this.state.hp <= this.state.max * 0.4, kind = this.rng.chance(low ? 0.6 : 0.25) && this.state.hp < this.state.max ? 'herz' : this.rng.chance(0.08) ? 'taler5' : 'taler';
    this.drop(kind, x, y);
  }
  private drop(kind: Drop['kind'], x: number, y: number) { const a = this.rng.range(0, 6.28); this.drops.push({ kind, x, y, px: x, py: y, z: 2, vx: Math.cos(a) * 22, vy: Math.sin(a) * 22, vz: 90, age: 0 }); }

  hit(f: Foe, dmg: number, how: How, fromX: number, fromY: number): boolean {
    if (f.hurt > 0 || f.hp <= 0) return false;
    const a = Math.atan2(f.y - fromY, f.x - fromX), h = this.hero;
    if (f.boss) {
      if (f.t < 0 && f.mode === 0 && f.age < 1.6) return false;
      const got = BOSSES[f.kind as BossId].hit(f, this, how, dmg);
      if (got <= 0) { if (how === 'nadel' || how === 'wirbel') { this.emit({ t: 'clink', x: (f.x + fromX) / 2, y: (f.y + fromY) / 2 }); if (f.kind !== 'gans') { h.kx -= Math.cos(a) * 110; h.ky -= Math.sin(a) * 110; } } f.hurt = Math.max(f.hurt, 0.12); return false; }
      f.hp -= got; f.hurt = 0.22; this.emit({ t: 'hit', x: f.x, y: f.y - f.z });
      if (f.hp <= 0) this.bossDown(f);
      return true;
    }
    if (blocks(f, how, fromX, fromY)) { this.emit({ t: 'clink', x: (f.x + fromX) / 2, y: (f.y + fromY) / 2 - 4 }); f.hurt = 0.1; shove(f, a, 60); if (how === 'nadel' || how === 'wirbel') { h.kx -= Math.cos(a) * 90; h.ky -= Math.sin(a) * 90; } return false; }
    if (how === 'ahorn') { f.stun = f.big ? 1.2 : 1.9; f.z = Math.min(f.z, 4); dmg = f.kind === 'fledder' ? 1 : this.state.wing ? 1 : 0; this.emit({ t: 'stun', x: f.x, y: f.y - 12 }); }
    if (how === 'ranke') { f.stun = 0.7; dmg = 0; if (!f.big && f.def.light > 0) shove(f, a + Math.PI, 250); }
    f.hp -= dmg;
    if (dmg || how === 'ahorn') { f.hurt = 0.2; if (how !== 'ahorn') shove(f, a, how === 'nuss' || this.heavy ? 270 : 190); if (dmg) this.emit({ t: 'hit', x: f.x, y: f.y - 6 - f.z }); }
    if (f.hp <= 0) this.sleep(f);
    return true;
  }
  private sleep(f: Foe) {
    const st = this.state, key = `foe:${f.kind}`; st.flags[key] = flag(st, key) + 1;
    if (this.wears('wabe') && (st.flags.wabe = flag(st, 'wabe') + 1) >= 8) { st.flags.wabe = 0; if (st.hp < st.max) { st.hp++; this.emit({ t: 'comb' }); } }
    this.lull(f);
    if (f.kind === 'nebel') for (const s of [-1, 1]) { const k = this.spawn(f.big ? 'nebel' : 'nebelkind', f.x + s * 6, f.y); k.kvx = s * 130; k.hurt = 0.3; k.stun = 0.25; }
  }
  private lull(f: Foe) { this.foes.splice(this.foes.indexOf(f), 1); this.emit({ t: 'sleep', x: f.x, y: f.y, foe: f }); if (f.big) for (let i = 0; i < 4; i++) this.drop(i ? 'taler' : 'herz', f.x, f.y); else this.loot(f.x, f.y, 0.42); }
  private bossDown(f: Foe) {
    this.foes = []; this.shots = []; this.zones = []; this.boss = null;
    if (this.dream) { this.emit({ t: 'bossdown', x: f.x, y: f.y, id: 'traum' }); return; }
    this.state.flags[`boss:${this.area.id}`] = 1;
    this.uncage(); this.cleared.add(this.room);
    this.emit({ t: 'bossdown', x: f.x, y: f.y, id: this.area.id });
  }

  hurt(dmg: number, fromX: number, fromY: number) {
    const h = this.hero, st = this.state;
    if (h.safe > 0 || h.act === 'dead' || h.act === 'hold' || h.act === 'fall' || h.act === 'fly' || this.slide) return;
    const a = Math.atan2(h.y - fromY, h.x - fromX);
    if (this.shell) { this.shell = false; h.safe = 1; h.kx = Math.cos(a) * 120; h.ky = Math.sin(a) * 120; this.emit({ t: 'shield', x: h.x, y: h.y }); return; }
    h.kx = Math.cos(a) * 210; h.ky = Math.sin(a) * 210; h.safe = 1.15; h.hurt = 0.22; h.charge = 0;
    if (h.act === 'hook') { this.hook = null; h.act = 'free'; }
    this.pain(dmg); if (st.hp > 0) this.emit({ t: 'ouch', dmg });
  }
  private pain(dmg: number) {
    const st = this.state, h = this.hero;
    st.hp = Math.max(0, st.hp - dmg);
    if (st.hp > 0) return;
    if (st.honey > 0 && !this.dream) { st.honey--; st.hp = Math.min(st.max, 10); h.safe = 2.2; this.emit({ t: 'honey' }); return; }
    h.act = 'dead'; h.t = 0; this.race = null; h.moving = false; this.wing = this.hook = null; this.emit({ t: 'dead' });
  }

  /* ------------------------------------------------ for foes */
  /** Wind pushes whoever stands in it, a little slower than Mirle runs. */
  blow(x: number, y: number, dt: number) { const h = this.hero; if (['roll', 'fall', 'fly', 'hold', 'dead'].includes(h.act)) return; h.kx += x * 540 * dt; h.ky += y * 540 * dt; }
  shoot(kind: ShotKind, x: number, y: number, a: number, v: number) { this.shots.push({ kind, x, y, px: x, py: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: 3.2, foe: true, room: this.room }); if (kind === 'samen' || kind === 'eis') this.emit({ t: 'plop', x, y }); }
  blast(x: number, y: number, r: number, dmg: number) { if (Math.hypot(this.hero.x - x, this.hero.y - y) < r + 4) this.hurt(dmg, x, y); }
  /** A boss closes up again and blows Mirle back, so that her last strike is never punished. */
  puff(f: Foe, r: number) { const h = this.hero, a = Math.atan2(h.y - f.y, h.x - f.x); if (Math.hypot(h.x - f.x, h.y - f.y) > r) return; h.kx = Math.cos(a) * 260; h.ky = Math.sin(a) * 260; h.safe = Math.max(h.safe, 0.7); }
  warn(x: number, y: number, r: number, life: number, kind: Zone['kind']) { const q = this.roomRect(); if (x > q.x0 + 14 && x < q.x1 - 14 && y > q.y0 + 14 && y < q.y1 - 14) this.zones.push({ kind, x, y, r, age: 0, life }); }

  /* ------------------------------------------------ time */
  step(dt: number, m: Move) {
    const h = this.hero, st = this.state;
    this.wish = { x: m.x, y: m.y }; this.wind = null;
    this.time += dt; st.seconds += dt; this.rollRest = Math.max(0, this.rollRest - dt);
    if (flag(st, 'waldkind') && st.hp > 0 && st.hp < st.max && Math.floor(this.time / 6) !== Math.floor((this.time - dt) / 6)) st.hp++;
    for (const b of [h, ...this.foes, ...this.shots, ...this.drops, ...this.bombs, ...this.rollers, ...(this.wing ? [this.wing] : []), ...(this.hook ? [this.hook] : [])]) { b.px = b.x; b.py = b.y; }
    h.t += dt; h.safe = Math.max(0, h.safe - dt); h.hurt = Math.max(0, h.hurt - dt);
    for (const k of Object.keys(this.rest) as ItemId[]) this.rest[k] = Math.max(0, this.rest[k] - dt);
    if (this.slide) { const s = this.slide; s.t += dt; h.x += s.dx * dt; h.y += s.dy * dt; h.moving = true; if (s.t >= 0.5) { this.slide = null; this.entry = { x: h.x, y: h.y }; Object.assign(st, { x: h.x, y: h.y }); } return; }
    if (this.outdoors) this.outside(dt); this.quick = Math.max(0, this.quick - dt);
    if (this.race && this.race.time < 0) { m = { x: 0, y: 0 }; h.safe = Math.max(h.safe, 1); }
    this.moveHero(dt, m);
    if (this.wears('mond') && h.act !== 'dead' && h.act !== 'hold') this.orbit(dt);
    if (h.act === 'dead' || h.act === 'hold') { this.moveDrops(dt); this.tickThings(dt); return; }
    this.moveFoes(dt); this.moveShots(dt); this.moveTools(dt); this.moveDrops(dt); this.tickThings(dt);
    if (this.outdoors && !this.shell && this.wears('muschel') && Math.floor(this.time / 20) !== Math.floor((this.time - dt) / 20)) this.shell = true;
    if (this.dream) this.dreaming(dt); else if (!this.outdoors) this.checkRoom();
    if (this.wears('glocke') && Math.floor(this.time / 1.6) !== Math.floor((this.time - dt) / 1.6)) this.chime();
  }

  /** Day and night, fireflies and races. */
  private outside(dt: number) {
    const st = this.state, h = this.hero, r = this.race;
    if (!r) st.tod = (st.tod + dt / DAY) % 1;
    if (night(st.tod)) for (const t of this.around(h.x, h.y, 2)) if (t.k === 'glow') { const p = flight(t.x, t.y, this.time); if (Math.hypot(p.x - h.x, p.y - h.y) < 15) { t.gone = true; st.flags[t.id] = 1; st.glow++; this.emit({ t: 'glow', x: p.x, y: p.y }); } }
    if (!r) return;
    const was = r.time; r.time += dt;
    if (r.time < 0) { if (Math.floor(was) !== Math.floor(r.time) || was === -3) this.emit({ t: 'count', n: -Math.floor(r.time) }); return; }
    if (was < 0) this.emit({ t: 'count', n: 0 });
    const c = RUNS[r.id], [x, y] = c.gates[r.n], gx = x * T + 8, gy = y * T + 8;
    if (Math.hypot(gx - h.x, gy - h.y) < 21) { r.n++; this.emit({ t: 'gate', x: gx, y: gy, left: c.gates.length - r.n }); if (r.n === c.gates.length) { this.race = null; this.emit({ t: 'finish', run: r.id, time: r.time }); return; } }
    if (r.time > c.par[2] + 6) { this.race = null; this.emit({ t: 'lost', run: r.id }); }
  }
  startRace(id: RunId) { const h = this.hero, [x, y] = RUNS[id].start, g = RUNS[id].gates[0]; h.x = h.px = x * T + 8; h.y = h.py = y * T + 8; h.vx = h.vy = h.kx = h.ky = 0; h.act = 'free'; h.charge = 0; h.aim = Math.atan2(g[1] - y, g[0] - x); this.entry = { x: h.x, y: h.y }; this.race = { id, n: 0, time: -3 }; }

  /** Where the three fireflies of the moon badge are. */
  orbiters() { const h = this.hero; return [0, 1, 2].map((i) => { const a = this.time * 2.7 + (i * Math.PI * 2) / 3; return { x: h.x + Math.cos(a) * 25, y: h.y - 4 + Math.sin(a) * 19 }; }); }
  private orbit(dt: number) {
    this.orbiters().forEach((p, i) => {
      if ((this.pinch[i] -= dt) > 0) return;
      const f = this.foes.find((o) => !o.boss && o.hurt <= 0 && Math.hypot(o.x - p.x, o.y - o.z * 0.4 - p.y) < o.def.r + 5);
      if (f && this.hit(f, 1, 'rolle', p.x, p.y)) this.pinch[i] = 1.1;
    });
  }

  /** The bell badge: rings towards the closest moss child that is still out. */
  private chime() {
    const h = this.hero; let best: Thing | null = null, bd = 130;
    for (const t of this.around(h.x, h.y, 8)) if ((t.k === 'moos' || ('moos' in t.s && t.s.moos)) && !flag(this.state, t.id)) { const d = Math.hypot(t.x - h.x, t.y - h.y); if (d < bd) { bd = d; best = t; } }
    if (best) this.emit({ t: 'chime', x: best.x, y: best.y });
  }

  /* ------------------------------------------------ dreams */
  sleepIn(id: DreamId) { this.dream = { id, n: 0, wait: 1.4, done: false }; this.enter('traum', { x: 6.5 * T, y: 9 * T }); }
  private dreaming(dt: number) {
    const d = this.dream!, def = DREAMS[d.id], h = this.hero;
    if (d.done || this.foes.length) return;
    if (d.wait <= 0) {
      // The last one just fell asleep.
      if (def.waves && d.n >= def.waves.length) { d.done = true; this.emit({ t: 'dreamwon', id: d.id }); return; }
      d.wait = 1.5; const r = this.roomRect(); if (this.state.hp < this.state.max) for (let i = def.waves?.[0] === 'knurz' ? -1 : 0; i < 1; i++) this.drop('herz', (r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2);
      return;
    }
    if ((d.wait -= dt) > 0) return;
    d.wait = 0; d.n++;
    const wave = def.waves ? def.waves[d.n - 1] : endless(d.n, this.rng, flag(this.state, 'boss:d5') > 0), r = this.roomRect();
    this.emit({ t: 'wave', n: d.n, of: def.waves?.length ?? 0 });
    if (typeof wave === 'string') { this.boss = this.spawn(wave, (r.x0 + r.x1) / 2, r.y0 + 74); this.boss.t = -1.6; this.emit({ t: 'boss', name: this.boss.def.name }); return; }
    for (const [who, many] of wave) for (let i = 0; i < many; i++) {
      const big = who.endsWith('B'); let x = 0, y = 0;
      for (let k = 0; k < 20; k++) { x = this.rng.range(r.x0 + 30, r.x1 - 30); y = this.rng.range(r.y0 + 42, r.y1 - 34); if (Math.hypot(x - h.x, y - h.y) > 62) break; }
      const f = this.spawn((big ? who.slice(0, -1) : who) as FoeId, x, y, big); f.stun = 0.7; this.emit({ t: 'plop', x, y });
    }
  }

  private moveHero(dt: number, m: Move) {
    const h = this.hero, a = this.area, st = this.state;
    if (m.held && st.items.nadel) { const was = h.charge; h.charge += dt; if (st.spin && was < this.full && h.charge >= this.full) this.emit({ t: 'charge' }); }
    if (h.act === 'slash' && h.t > (h.combo === 3 ? 0.32 : 0.24)) h.act = 'free';
    if (h.act === 'roll' && h.t > ROLL) { if (this.wears('pfote')) this.quick = 1.1; if (this.aloft && this.gap(Math.floor(h.x / T), Math.floor((h.y + 2) / T))) this.float(); else { this.alight(); h.vx *= 0.4; h.vy *= 0.4; } }
    if (h.act === 'spin' && h.t > 0.42) h.act = 'free';
    if (h.act === 'use' && h.t > 0.2) h.act = 'free';
    if (h.act === 'dead' || h.act === 'hold' || h.act === 'hook') { h.moving = false; h.vx = h.vy = 0; return; }
    if (h.act === 'fly') {
      const p = this.hook?.post, d = p ? Math.hypot(p.x - h.x, p.y - h.y) : 0, v = 290 * dt;
      if (!p || d <= v) { if (p) { h.x = p.x; h.y = p.y; } this.hook = null; h.act = 'free'; h.safe = Math.max(h.safe, 0.3); this.entry = { x: h.x, y: h.y }; }
      else { h.x += ((p.x - h.x) / d) * v; h.y += ((p.y - h.y) / d) * v; }
      return;
    }
    if (h.act === 'fall') { if (h.t > 0.7) { h.act = 'free'; h.x = h.px = this.entry.x; h.y = h.py = this.entry.y; h.vx = h.vy = h.kx = h.ky = 0; h.safe = 1.2; if (!this.wears('watte')) { this.pain(1); if (st.hp > 0) this.emit({ t: 'ouch', dmg: 1 }); } } return; }
    if (h.act === 'glide') { this.glide(dt, m); return; }
    const tx = Math.floor(h.x / T), ty = Math.floor((h.y + 1) / T), g = a.g(tx, ty), len = Math.hypot(m.x, m.y);
    h.moving = len > 0.08;
    // Turning is locked during a swing, walking only slows down.
    const slow = h.act === 'slash' ? 0.45 : h.act === 'spin' ? 0.3 : h.act === 'use' ? 0.4 : h.charge > this.full && st.spin ? 0.6 : 1, speed = SPEED * (this.wears('zucker') ? 1.14 : 1) * (this.quick > 0 ? 1.28 : 1), grip = g === 'e' ? 2.1 : 16;
    if (h.moving && h.act === 'free') h.aim = Math.atan2(m.y, m.x);
    if (h.act === 'roll') {
      const v = (this.wears('feder') ? 250 : 205) * (1 - (h.t / ROLL) ** 2 * 0.55); h.vx = this.rolling.x * v; h.vy = this.rolling.y * v; h.moving = true;
      if (this.wears('stachel')) for (const f of [...this.foes]) if (Math.hypot(f.x - h.x, f.y - h.y) < f.def.r + 10) this.hit(f, this.power, 'rolle', h.x, h.y);
    }
    const k = h.act === 'roll' ? 0 : 1 - Math.exp(-grip * dt); h.vx += (m.x * speed * slow - h.vx) * k; h.vy += (m.y * speed * slow - h.vy) * k;
    const belt = { '^': [0, -1], v: [0, 1], '<': [-1, 0], '>': [1, 0] }[g] ?? [0, 0], fade = Math.exp(-9 * dt);
    h.kx *= fade; h.ky *= fade;
    this.walk((h.vx + h.kx + belt[0] * 46) * dt, (h.vy + h.ky + belt[1] * 46) * dt);
    this.pushAt(dt, m);
    const px = Math.floor(h.x / T), py = Math.floor((h.y + 2) / T);
    if (!this.aloft && this.gap(px, py)) { if (a.stream(px, py) && flag(st, 'schirm')) this.float(); else this.fall(); return; }
    // A wind catches whoever tumbles into it, except the one she just left.
    if (h.act === 'roll' && this.aloft && a.stream(px, py) && (px !== this.left.x || py !== this.left.y)) { this.float(); return; }
    const cloud = a.at(px, py); if (cloud?.k === 'puff' && !cloud.on && !this.aloft) { cloud.on = 1; cloud.t = 0; this.emit({ t: 'crumble', x: cloud.x, y: cloud.y }); }
    // Doors, portals, leaves and moss people work by walking into them.
    for (const t of this.around(h.x, h.y, 1)) {
      const s = t.s, dx = Math.abs(t.x - h.x), dy = Math.abs(t.y - h.y);
      if (s.k === 'portal' && dx < 9 && dy < 9) { this.emit({ t: 'leave', link: s.link }); return; }
      if (s.k === 'leaf' && dx < 12 && dy < 12) { t.gone = true; st.flags[t.id] = 1; this.give('herzblatt', 'leaf'); return; }
      if (s.k === 'moos' && dx < 14 && dy < 14) { t.gone = true; st.flags[t.id] = 1; this.foundMoos(t.x, t.y); }
      if (s.k === 'door' && dx + dy < 21 && h.moving && Math.min(dx, dy) < 7 && Math.cos(h.aim) * (t.x - h.x) + Math.sin(h.aim) * (t.y - h.y) > 8) {
        if (s.lock === 'key') { if ((st.keys[a.id] ?? 0) > 0) { st.keys[a.id]--; this.openDoor(t, 'key'); } else this.nokey(false); }
        if (s.lock === 'big') { if (st.big[a.id]) this.openDoor(t, 'big'); else this.nokey(true); }
      }
    }
    if (!this.outdoors) {
      const r = this.roomOf(h.x, h.y);
      if (r >= 0 && r !== this.room) {
        const q = a.rooms[r], cx = Math.floor(h.x / T), cy = Math.floor(h.y / T), dx = cx === q.x0 ? 1 : cx === q.x1 - 1 ? -1 : 0, dy = dx ? 0 : cy === q.y0 ? 1 : cy === q.y1 - 1 ? -1 : 0;
        const from = this.room; h.charge = 0; h.kx = h.ky = 0;
        this.enterRoom(r);
        this.slide = { from, t: 0, dx: dx * 46, dy: dy * 46 };
      }
    }
  }
  private fall() { const h = this.hero; if (this.area.water(Math.floor(h.x / T), Math.floor((h.y + 2) / T))) this.emit({ t: 'splash', x: h.x, y: h.y }); h.act = 'fall'; h.t = 0; h.moving = false; this.emit({ t: 'fall' }); }
  private float() { const h = this.hero; h.act = 'glide'; h.t = 0; h.charge = 0; this.emit({ t: 'glide' }); }
  /** Feet down. Whoever lands on a rim is moved off it, so she does not stick to the water behind her. */
  private alight() {
    const h = this.hero, tx = Math.floor(h.x / T), ty = Math.floor((h.y + 2) / T); h.act = 'free';
    if (this.touch(h.x, h.y)) { h.x = clamp(h.x, tx * T + HW, (tx + 1) * T - HW); h.y = clamp(h.y, ty * T + HH, (ty + 1) * T - HH); }
  }
  /** Under the dandelion: a little steering in still air, a free ride wherever a wind blows. */
  private glide(dt: number, m: Move) {
    const h = this.hero, tx = Math.floor(h.x / T), ty = Math.floor((h.y + 2) / T), s = this.area.stream(tx, ty), fade = Math.exp(-9 * dt);
    h.moving = true; h.kx *= fade; h.ky *= fade;
    if (!this.gap(tx, ty)) { this.alight(); h.vx *= 0.5; h.vy *= 0.5; return; }
    if (s) {
      // The middle of the wind pulls her in, so a corner never throws her out.
      h.t = 0; const k = 1 - Math.exp(-9 * dt), cx = tx * T + 8, cy = ty * T + 6;
      h.vx += ((s[0] * 104 || (cx - h.x) * 9) - h.vx) * k; h.vy += ((s[1] * 104 || (cy - h.y) * 9) - h.vy) * k; h.aim = Math.atan2(s[1], s[0]);
    } else {
      if (h.t > GLIDE + (this.wears('watte') ? 0.3 : 0)) { this.fall(); return; }
      const v = Math.max(96, Math.hypot(h.vx, h.vy) - 160 * dt), a = Math.atan2(h.vy + m.y * 520 * dt, h.vx + m.x * 520 * dt); h.vx = Math.cos(a) * v; h.vy = Math.sin(a) * v; h.aim = a;
    }
    this.walk((h.vx + h.kx) * dt, (h.vy + h.ky) * dt);
  }
  private lastNo = -9;
  private nokey(big: boolean) { if (this.time - this.lastNo < 2.2) return; this.lastNo = this.time; this.emit({ t: 'nokey', big }); }

  private pushAt(dt: number, m: Move) {
    const h = this.hero, horizontal = Math.abs(m.x) > Math.abs(m.y), dx = horizontal ? Math.sign(m.x) : 0, dy = horizontal ? 0 : Math.sign(m.y);
    const t = h.act === 'free' && Math.hypot(m.x, m.y) > 0.5 ? this.area.at(Math.floor((h.x + dx * 10) / T), Math.floor((h.y + dy * 9) / T)) : undefined;
    if (t?.k !== 'block' || t.t < 0.25 || (horizontal ? Math.abs(t.y - h.y) : Math.abs(t.x - h.x)) > 9) { h.pushing = 0; return; }
    h.pushing += dt;
    if (h.pushing < 0.28) return;
    h.pushing = 0;
    const nx = t.tx + dx, ny = t.ty + dy, o = this.area.at(nx, ny), g = this.area.g(nx, ny), q = this.area.rooms[t.room];
    if (nx <= q.x0 || ny <= q.y0 || nx >= q.x1 - 1 || ny >= q.y1 - 1 || (o && o.k !== 'plate') || !'.:=e'.includes(g)) return;
    this.area.move(t, nx, ny); t.t = 0; this.emit({ t: 'pushed' });
  }

  private moveFoes(dt: number) {
    const h = this.hero, out = this.outdoors;
    for (const f of [...this.foes]) {
      if (out && Math.hypot(f.x - h.x, f.y - h.y) > 280) continue;
      f.age += dt; f.hurt = Math.max(0, f.hurt - dt);
      f.kvx *= Math.exp(-8 * dt); f.kvy *= Math.exp(-8 * dt);
      if (f.stun > 0) { f.stun -= dt; f.vx = f.vy = 0; } else { f.t += dt; if (f.boss) { if (f.t < 0) { f.vx = f.vy = 0; } else BOSSES[f.kind as BossId].step(f, this, dt); } else BRAINS[f.kind as FoeId](f, this, dt); }
      const r = f.def.r * 0.8, fly = f.def.fly, mx = (f.vx + f.kvx) * dt, my = (f.vy + f.kvy) * dt;
      const hit = (x: number, y: number) => {
        for (const cy of [y - r * 0.7, y + r * 0.6]) for (const cx of [x - r, x + r]) {
          const tx = Math.floor(cx / T), ty = Math.floor(cy / T), t = this.area.at(tx, ty);
          if (this.area.wall(tx, ty) || (!fly && (this.area.water(tx, ty) || this.area.pit(tx, ty)))) return true;
          if (t && (t.k === 'portal' || (t.k === 'peg' ? this.pegUp(t) && !fly : t.solid && (!fly || t.k === 'door' || t.k === 'tree' || t.k === 'house')))) return true;
          const q = this.area.rooms[this.room];
          if (!out && (tx <= q.x0 || ty <= q.y0 || tx >= q.x1 - 1 || ty >= q.y1 - 1)) return true;
        }
        return false;
      };
      let ran = false;
      if (mx) { if (!hit(f.x + mx, f.y)) f.x += mx; else ran = true; }
      if (my) { if (!hit(f.x, f.y + my)) f.y += my; else ran = true; }
      if (ran) { if (f.boss) BOSSES[f.kind as BossId].bump?.(f, this); else bump(f, this); }
      const reach = f.def.r * (f.big ? 1.4 : 1) + 4, dug = f.kind === 'knurz' && f.mode < 2;
      if (!dug && f.stun <= 0 && f.t >= 0 && f.z < 20 && Math.hypot(f.x - h.x, (f.y - h.y) * 1.1) < reach && !(f.boss && harmless(f))) this.hurt(f.def.dmg, f.x, f.y);
    }
    // Foes keep a little apart, so none hides behind another.
    for (let i = 0; i < this.foes.length; i++) for (let j = i + 1; j < this.foes.length; j++) { const p = this.foes[i], q = this.foes[j], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, min = p.def.r + q.def.r; if (d < min) { const v = 40; p.kvx -= (dx / d) * v * dt * 8; q.kvx += (dx / d) * v * dt * 8; p.kvy -= (dy / d) * v * dt * 8; q.kvy += (dy / d) * v * dt * 8; } }
    for (const r of this.rollers) {
      const v = 62 * dt; r.x += r.dx * v; r.y += r.dy * v;
      const tx = Math.floor((r.x + r.dx * 8) / T), ty = Math.floor((r.y + r.dy * 8) / T), t = this.area.at(tx, ty), q = this.area.rooms[r.room];
      if (this.area.wall(tx, ty) || this.area.pit(tx, ty) || this.area.water(tx, ty) || (t?.solid ?? false) || tx <= q.x0 || ty <= q.y0 || tx >= q.x1 - 1 || ty >= q.y1 - 1) { r.dx *= -1; r.dy *= -1; }
      if (Math.abs(r.x - h.x) < 11 && Math.abs(r.y - h.y) < 10) this.hurt(1, r.x, r.y);
    }
    for (const z of this.zones) { z.age += dt; if (z.age >= z.life) { this.emit({ t: 'thud', x: z.x, y: z.y }); this.blast(z.x, z.y, z.r, 1); } }
    this.zones = this.zones.filter((z) => z.age < z.life);
  }

  private moveShots(dt: number) {
    const h = this.hero, st = this.state;
    this.shots = this.shots.filter((s) => {
      s.age += dt; s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.kind === 'blase') { s.vx += Math.cos(s.age * 5) * 40 * dt; }
      if (s.age > s.life) return false;
      const tx = Math.floor(s.x / T), ty = Math.floor((s.y + 4) / T), t = this.area.at(tx, ty);
      if (s.kind === 'glut') {
        for (const o of this.around(s.x, s.y + 3, 1)) if (Math.abs(o.x - s.x) < 13 && Math.abs(o.y - s.y - 3) < 13) this.knock(o, 'glut');
        for (const f of [...this.foes]) if (Math.hypot(f.x - s.x, f.y - f.z * 0.5 - s.y) < f.def.r + 9) { this.hit(f, 2, 'glut', h.x, h.y); }
        return !this.area.wall(tx, ty);
      }
      if (this.area.wall(tx, ty) || (t?.solid && !LOW.has(t.k))) return false;
      if (s.foe) { if (Math.hypot(s.x - h.x, s.y + 3 - h.y) < 9) { this.hurt(1, s.x, s.y); return false; } }
      else for (const f of [...this.foes]) if (Math.hypot(f.x - s.x, f.y - f.z * 0.5 - s.y) < f.def.r + 5) { this.hit(f, s.kind === 'funke' ? Math.max(1, st.needle - 1) : 2, 'spiegel', s.x - s.vx, s.y - s.vy); return false; }
      return true;
    });
  }

  private moveTools(dt: number) {
    const h = this.hero, w = this.wing;
    if (w) {
      w.age += dt;
      const far = this.state.wing ? 0.85 : 0.6, v = w.back ? 165 + (w.age - far) * 220 : 215 * (1 - Math.max(0, w.age - far * 0.5) * 0.8);
      if (!w.back && w.age > far) w.back = true;
      if (w.back) w.a = Math.atan2(h.y - 6 - w.y, h.x - w.x);
      w.x += Math.cos(w.a) * v * dt; w.y += Math.sin(w.a) * v * dt;
      for (const t of this.around(w.x, w.y + 4, 1)) if (!w.hit.has(t) && Math.abs(t.x - w.x) < 13 && Math.abs(t.y - w.y - 4) < 14 && t.k !== 'thorn' && t.k !== 'boulder') { const n = this.events.length; this.knock(t, 'ahorn'); if (this.events.length > n) w.hit.add(t); if (t.k === 'target' || t.k === 'switch' || t.k === 'bell') w.back = true; }
      for (const f of [...this.foes]) if (!w.hit.has(f) && Math.hypot(f.x - w.x, f.y - f.z * 0.5 - 4 - w.y) < f.def.r + 9) { w.hit.add(f); this.hit(f, 1, 'ahorn', h.x, h.y); if (f.boss || blocks(f, 'ahorn', h.x, h.y)) w.back = true; }
      for (const d of this.drops) if (!w.carry.includes(d) && Math.hypot(d.x - w.x, d.y - w.y - 4) < 14) w.carry.push(d);
      for (const d of w.carry) { d.x = w.x; d.y = w.y + 4; d.z = 0; }
      if (!w.back && !this.open(w.x, w.y + 5)) { w.back = true; this.emit({ t: 'clink', x: w.x, y: w.y }); }
      if (w.back && Math.hypot(h.x - w.x, h.y - 6 - w.y) < 10) this.wing = null;
    }
    const k = this.hook;
    if (k && h.act === 'hook') {
      const v = 330 * dt; k.len += k.back ? -v * 1.5 : v;
      k.x = h.x + Math.cos(k.a) * k.len; k.y = h.y - 5 + Math.sin(k.a) * k.len;
      if (k.back) { if (k.len <= 4) { this.hook = null; h.act = 'free'; } return; }
      const t = this.area.at(Math.floor(k.x / T), Math.floor((k.y + 5) / T));
      if (t?.k === 'post' && k.len > 26) { k.post = this.landing(t); this.emit({ t: 'hooked', x: t.x, y: t.y }); h.act = 'fly'; h.t = 0; h.vx = h.vy = 0; return; }
      for (const f of [...this.foes]) if (Math.hypot(f.x - k.x, f.y - f.z * 0.5 - k.y - 3) < f.def.r + 5) { this.hit(f, 0, 'ranke', h.x, h.y); k.back = true; return; }
      for (const d of this.drops) if (Math.hypot(d.x - k.x, d.y - k.y - 5) < 10) { d.x = h.x; d.y = h.y; }
      if (k.len > 150 || !this.open(k.x, k.y + 5)) k.back = true;
    }
    for (const b of this.bombs) {
      b.age += dt; b.vz -= 420 * dt; b.z += b.vz * dt; if (b.z < 0) { b.z = 0; b.vz = b.vz < -60 ? -b.vz * 0.4 : 0; b.vx *= 0.5; b.vy *= 0.5; }
      const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt; if (this.open(nx, ny)) { b.x = nx; b.y = ny; } else { b.vx *= -0.4; b.vy *= -0.4; }
      if (b.z === 0) { b.vx *= Math.exp(-6 * dt); b.vy *= Math.exp(-6 * dt); }
      if (b.age > 1.25) this.explode(b);
    }
    this.bombs = this.bombs.filter((b) => b.age <= 1.25);
  }
  private explode(b: Bomb) {
    this.emit({ t: 'boom', x: b.x, y: b.y });
    for (const f of [...this.foes]) if (Math.hypot(f.x - b.x, f.y - b.y) < 36 + f.def.r) this.hit(f, 4, 'nuss', b.x, b.y);
    for (const t of this.around(b.x, b.y, 3)) if (Math.hypot(t.x - b.x, t.y - b.y) < 37) this.knock(t, 'nuss');
    this.blast(b.x, b.y, 24, 1);
  }
  /** Free tile next to a post, on the side the hero comes from if possible. */
  private landing(t: Thing) {
    const h = this.hero; let best = { x: h.x, y: h.y }, bd = Infinity;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const tx = t.tx + i, ty = t.ty + j, x = tx * T + 8, y = ty * T + 8;
      if ((!i && !j) || this.blocked(tx, ty) || this.area.pit(tx, ty)) continue;
      const d = Math.hypot(x - h.x, y - h.y) + (i && j ? 14 : 0);
      if (d < bd) { bd = d; best = { x, y }; }
    }
    return best;
  }

  private moveDrops(dt: number) {
    const h = this.hero, st = this.state;
    this.drops = this.drops.filter((d) => {
      d.age += dt; d.vz -= 380 * dt; d.z += d.vz * dt; if (d.z < 0) { d.z = 0; d.vz = d.vz < -50 ? -d.vz * 0.45 : 0; }
      const f = Math.exp(-3 * dt); d.vx *= f; d.vy *= f;
      const dist = Math.hypot(d.x - h.x, d.y - h.y);
      if (d.age > 0.35 && dist < 44 && h.act !== 'dead') { d.x += ((h.x - d.x) / (dist || 1)) * 130 * dt; d.y += ((h.y - d.y) / (dist || 1)) * 130 * dt; }
      else { const nx = d.x + d.vx * dt, ny = d.y + d.vy * dt; if (!this.area.wall(Math.floor(nx / T), Math.floor(ny / T))) { d.x = nx; d.y = ny; } }
      if (d.age > 0.3 && dist < 10 && h.act !== 'dead') { if (d.kind === 'herz') st.hp = Math.min(st.max, st.hp + 2); else st.coins = Math.min(999, st.coins + (d.kind === 'taler5' ? 5 : 1)); this.emit({ t: 'pick', kind: d.kind }); return false; }
      return d.age < 14;
    });
  }

  private tickThings(dt: number) {
    for (const t of this.area.things) {
      if (t.t < 9) t.t += dt;
      if (t.k === 'block') { t.x += clamp(t.tx * T + 8 - t.x, -60 * dt, 60 * dt); t.y += clamp(t.ty * T + 8 - t.y, -60 * dt, 60 * dt); }
      else if (t.k === 'puff' && t.on) { if (t.t > (t.on === 1 ? HOLD : AWAY)) { t.on = t.on === 1 ? 2 : 0; t.t = 0; } }
      else if (t.k === 'thorn' && t.on && !t.gone) {
        if (t.t > 0.22) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const o = this.area.at(t.tx + dx, t.ty + dy); if (o?.k === 'thorn' && !o.on) { o.on = 1; o.t = 0; this.emit({ t: 'burn', x: o.x, y: o.y }); } }
        if (t.t > 0.7) { t.gone = true; this.state.flags[t.id] = 1; }
      }
    }
  }

  private checkRoom() {
    const def = this.roomDef, a = this.area, i = this.room, st = this.state, h = this.hero;
    if (!def) return;
    if (this.hadFoes && !this.foes.length) this.cleared.add(i);
    const mine = a.things.filter((t) => t.room === i);
    for (const p of mine) if (p.k === 'plate') {
      const on = mine.some((b) => b.k === 'block' && b.tx === p.tx && b.ty === p.ty) || (Math.abs(h.x - p.x) < 9 && Math.abs(h.y - p.y) < 9) ? 1 : 0;
      if (on !== p.on) { p.on = on; p.t = 0; if (on) this.emit({ t: 'plate', x: p.x, y: p.y }); }
    }
    if (!def.solve || this.solved(i)) return;
    const all = (k: string) => { const l = mine.filter((t) => t.k === k); return l.length > 0 && l.every((t) => t.on); };
    const ok = def.solve === 'clear' ? this.hadFoes && !this.foes.length : def.solve === 'plates' ? all('plate') : def.solve === 'targets' ? all('target') : all('torch');
    if (!ok) return;
    st.flags[`solved:${a.id}:${a.rooms[i].key}`] = 1;
    for (const t of mine) {
      if (t.s.k === 'door' && t.s.lock === 'shut') this.openDoor(t, 'shut');
      if (t.s.k === 'chest' && t.s.hidden) { t.gone = false; t.t = 0; }
    }
    for (const b of a.bridges) if (b.room === i) a.ground[b.y][b.x] = '=';
    this.emit({ t: 'solved' });
  }

  /** After a nap: back to where this map was entered, with full hearts. */
  wakeUp() { this.state.hp = Math.max(6, this.state.max); this.state.naps++; }
}

const shove = (f: Foe, a: number, v: number) => { f.kvx = Math.cos(a) * v * f.def.light; f.kvy = Math.sin(a) * v * f.def.light; };
/** Bosses that lie open can be walked up to. */
const harmless = (f: Foe) => (f.kind === 'knurz' && f.mode === 4) || (f.kind === 'klapp' && f.mode === 4) || (f.kind === 'widder' && (f.mode === 2 || f.mode === 3)) || (f.kind === 'dornling' && (f.mode === 1 || f.mode === 3 || f.mode === 5)) || (f.kind === 'gans' && f.mode >= 4);
export type { Spec };
