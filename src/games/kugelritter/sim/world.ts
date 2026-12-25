import { Rng, TAU, clamp } from '@kit/math';
import { Boss } from './boss';
import { ARMORS, BOONS, INFO, type ArmorId, type BoonId, type TwistId, type Mission, type RunStats, type Step, type UpId } from './data';
import { GRAVITY, MATS, Physics, R, segment, type Ball, type Part } from './physics';
import { extras } from './rig';
import { FLOOR, H, type Build, type Hole, type Portal, type Spinner, type TableId, type Target } from './table';
import { TABLES } from './tables';

export interface Setup { table: TableId; armor: ArmorId; ups: Partial<Record<UpId, number>>; hard: boolean; /** Errands finished in earlier runs. */ done: string[]; seed?: number; /** Special rules, and the day they belong to. */ twists?: TwistId[]; day?: string }
export interface Snapshot { setup: Setup; score: number; coins: number; balls: number; no: number; mult: number; stats: RunStats; runDone: string[]; bossHp: number | null; lost: number; time: number; boons?: BoonId[]; owed?: number }

export type SimEvent =
  | { t: 'bumper' | 'sling' | 'target' | 'drop' | 'bank' | 'lane' | 'spin' | 'crystal' | 'crash' | 'rad' | 'wall'; x: number; y: number; id: string; power: number }
  | { t: 'pts'; x: number; y: number; n: number; big?: boolean }
  | { t: 'say'; text: string; big?: boolean }
  | { t: 'shot'; id: string; x: number; y: number; combo: number }
  | { t: 'rail' | 'hole' | 'portal' | 'kick' | 'launch' | 'fire' | 'magnet'; x: number; y: number; id: string }
  | { t: 'item' | 'coin'; x: number; y: number; item: string; left: number }
  | { t: 'shoo'; x: number; y: number; vx: number; vy: number }
  | { t: 'mission'; what: 'start' | 'step' | 'done' | 'fail'; mission: Mission }
  | { t: 'multi'; n: number } | { t: 'jackpot'; x: number; y: number; n: number }
  | { t: 'drain'; saved: boolean; x: number } | { t: 'lost'; bonus: number; left: number } | { t: 'extra' } | { t: 'over' }
  | { t: 'boss'; what: 'wake' | 'hurt' | 'tock' | 'act' | 'warn' | 'down' | 'pop'; x: number; y: number; act?: string; crit?: boolean }
  | { t: 'gift'; id: BoonId } | { t: 'choose' } | { t: 'flip'; on: boolean } | { t: 'nudge'; x: number };

export interface Item { x: number; y: number; kind: string; age: number; life: number; floor: number; coin: boolean }
export interface Wicht { x: number; y: number; floor: number; s: number; hp: number; dir: 1 | -1; part: Part; age: number; bump: number }
export interface Quest { m: Mission; step: number; left: number; n: number; todo: string[]; bonus: boolean; total: number }
export interface Held { b: Ball; hole: Hole; time: number; angle: number; age: number; extra?: 'free' | 'lift' }

const SHORT = 27, LONG = 29.5;
const CASCADE = ['oben', 'kron', 'gipfel'];
/** Coordinates of a ball that waits for the spring. */
export const READY = { x: 197.5, y: FLOOR * 2 + 267.4 };

/** The rules of one game: score, errands, bosses. Draws nothing, reports through `events`. */
export class World {
  readonly t: Build;
  readonly ph: Physics;
  readonly rng: Rng;
  events: SimEvent[] = [];
  phase: 'play' | 'choose' | 'over' = 'play';
  time = 0;
  score = 0; coins = 0; balls = 3; no = 1; mult = 1; bonus = 0;
  stats: RunStats = { score: 0, missions: 0, combo: 0, jackpots: 0, spins: 0, shoos: 0, siblings: 0, bossWon: false, bossClean: true, hard: false, lanes: 0 };
  runDone: string[] = [];
  lost = 0;
  saver = 0; power = 0; charging = false;
  kicks: [number, number] = [1, 0];
  nudges = 2; private nudgeIn = 0;
  combo = 0; comboLeft = 0;
  multi = false;
  quest: Quest | null = null;
  boss: Boss;
  items: Item[] = []; wichte: Wicht[] = [];
  held: Held[] = [];
  /** State of the furniture by id. */
  lit = new Set<string>(); down = new Map<string, number>(); spin = new Map<string, { a: number; v: number }>(); hot = new Map<string, number>(); broken = new Map<string, number>();
  cage = false;
  magnetOn = new Map<string, number>();
  /** Angle of each moving thing along its path. */
  moverAt: number[] = [];
  skill: string | null = null; private skillLeft = 0;
  private parts = new Map<string, Part>();
  private targets = new Map<string, Target>();
  private moverParts: Part[] = [];
  private shotNumb = new Map<string, number>();
  private wichtIn = 6; private coinIn = 12; private spawnIn: { time: number; x: number; y: number; vx: number; vy: number }[] = [];
  private ghosts = 1;
  /** Gifts of this game, how many the host still owes, and the three on the table right now. */
  boons: BoonId[] = []; owed = 0; gifts: BoonId[] | null = null;
  /** Seconds without an errand. After a while the host calls out at the inner lanes, where the ball is calm. */
  private idle = 0; private multiAt = 0;
  get calling() { return this.idle > 12 && !this.quest && !this.boss.awake; }
  private hops = 0; private tallies = 0; private springIn = 0;
  readonly arm; readonly ups;

  constructor(readonly setup: Setup, from?: Snapshot) {
    this.t = TABLES[setup.table](); this.rng = new Rng(setup.seed); this.arm = ARMORS[setup.armor]; this.ups = setup.ups;
    const t = this.t, own = extras(t);
    this.ph = new Physics([...t.parts, ...own]);
    for (const p of own) this.parts.set(p.tag!, p);
    for (const x of t.targets) this.targets.set(x.id, x);
    this.ph.flippers = t.flippers; this.ph.rails = t.rails.map((r) => r.rail);
    for (const s of t.spinners) this.spin.set(s.id, { a: 0, v: 0 });
    this.moverParts = t.movers.map((m) => { const p = m.path.point(0); return segment([p.x, p.y], [p.x, p.y], m.look === 'pendel' ? MATS.wall : MATS.rubber, m.r, { tag: m.id, vx: 0, vy: 0 }); });
    this.moverAt = t.movers.map(() => 0);
    this.ph.loose.push(...this.moverParts);
    this.ph.onHit = (p, b, speed, nx, ny) => this.touched(p, b, speed, nx, ny);
    this.ph.onRail = (r, b, what) => { if (what === 'in') { this.emit({ t: 'rail', x: b.x, y: b.y, id: r.id }); this.shot(r.id, b); } };
    this.ph.force = (b) => this.pull(b);
    this.stats.hard = setup.hard;
    this.balls = this.twist('einzel') ? 1 : 3 + (setup.ups.herz ?? 0);
    if (this.twist('gaben') && !from) this.owed = 2;
    this.boss = new Boss(this, setup.table);
    if (from) {
      Object.assign(this, { score: from.score, coins: from.coins, balls: from.balls, no: from.no, mult: from.mult, runDone: [...from.runDone], lost: from.lost, time: from.time });
      Object.assign(this.stats, from.stats);
      this.boons = [...(from.boons ?? [])]; this.owed = from.owed ?? 0;
      if (from.stats.bossWon) { this.boss.gone = true; this.boss.part.on = false; }
      else if (from.bossHp !== null) { this.boss.wake(); this.boss.hp = from.bossHp; }
    }
    this.nudges = this.nudgeMax;
    this.kicks = this.freshKicks();
    this.tune();
    this.serve(); this.ask();
  }

  snapshot(): Snapshot { return { setup: this.setup, score: this.score, coins: this.coins, balls: this.balls, no: this.no, mult: this.mult, stats: { ...this.stats, score: this.score }, runDone: [...this.runDone], bossHp: this.boss.awake ? this.boss.hp : null, lost: this.lost, time: this.time, boons: [...this.boons], owed: this.owed + (this.gifts ? 1 : 0) }; }
  has(b: BoonId) { return this.boons.includes(b); }
  twist(t: TwistId) { return !!this.setup.twists?.includes(t); }
  /** Gifts and special rules that change the table itself. */
  private tune() {
    this.ph.gravity = GRAVITY * (this.has('leicht') ? 0.88 : 1) * (this.twist('mond') ? 0.78 : 1);
    for (const f of this.ph.flippers) f.len = this.has('lang') || this.twist('riesen') ? LONG : SHORT;
  }
  /** Takes one of the three gifts; the errands follow. */
  pick(b: BoonId) {
    if (!this.gifts?.includes(b)) return;
    this.gifts = null; this.boons.push(b); this.tune();
    if (b === 'kugel') this.extraBall();
    this.emit({ t: 'gift', id: b });
    if (this.quest || this.multi || this.boss.awake) this.phase = 'play'; else { this.phase = 'choose'; this.offerGifts(); this.emit({ t: 'choose' }); }
  }
  private offerGifts() {
    const free = (Object.keys(BOONS) as BoonId[]).filter((b) => !this.has(b) && !(b === 'lang' && this.twist('riesen')) && !(b === 'schwester' && this.twist('familie')) && !(b === 'wucht' && this.stats.bossWon));
    if (this.owed < 1 || free.length < 3) return;
    this.owed--; this.gifts = this.rng.shuffle(free).slice(0, 3);
  }
  emit(e: SimEvent) { this.events.push(e); }
  get info() { return INFO[this.setup.table]; }
  get nudgeMax() { return 2 + (this.ups.rempler ?? 0); }
  /** All errands ever finished on this table, including this run. */
  get done() { return [...new Set([...this.setup.done, ...this.runDone])]; }
  get bossReady() { return !this.boss.awake && !this.stats.bossWon && this.done.length >= 3; }

  /* ------------------------------------------------ hands */
  press(side: -1 | 1, on: boolean) {
    if (this.phase !== 'play') on = false;
    let news = false;
    for (const f of this.ph.flippers) if (f.side === side) { if (f.press !== on) news = true; f.press = on; }
    if (!news) return;
    this.emit({ t: 'flip', on });
    if (!on) return;
    // Lit lane lights walk with the flippers, so the last one can be steered under the ball.
    for (const g of CASCADE) {
      const l = this.t.lanes.filter((x) => x.group === g), was = l.map((x) => this.lit.has(x.id));
      if (l.length > 1) l.forEach((x, i) => { if (was[(i + side + l.length) % l.length]) this.lit.add(x.id); else this.lit.delete(x.id); });
    }
    for (const h of this.held) if (h.hole.aim && h.age > 0.25) h.time = 0;
  }
  /** The spring: hold to wind it up, let go to fire. */
  charge(on: boolean) {
    const b = this.waiting;
    if (on && b) { if (!this.charging) this.power = 0; this.charging = true; return; }
    if (!on && this.charging) { this.charging = false; if (b) this.launch(b, this.power); }
  }
  get waiting() { return this.follow > 0 ? null : (this.ph.balls.find((b) => b.held === 'feder') ?? null); }
  nudge(dx: number) {
    if (this.nudges < 1 || this.phase !== 'play' || this.waiting) return false;
    this.nudges--;
    for (const b of this.ph.balls) if (!b.held && !b.rail) { b.vx += dx * 95; b.vy -= 75; }
    this.emit({ t: 'nudge', x: dx });
    return true;
  }

  /* ------------------------------------------------ balls */
  private ball(x: number, y: number, vx = 0, vy = 0) { const b = this.ph.add(x, y, vx, vy); b.weight = this.arm.weight ?? 1; return b; }
  /** The spring holds a new ball that has not been fired yet; a sister follows it. */
  private fresh = false; private follow = 0;
  private serve(auto = false) {
    this.fresh = !auto;
    const b = this.ball(READY.x, READY.y); b.held = 'feder';
    if (auto) this.launch(b, 0.55 + this.rng.next() * 0.3);
    else { this.power = 0; this.charging = false; const l = this.t.lanes.filter((x) => x.group === 'oben'); this.skill = this.rng.pick(l).id; }
  }
  private launch(b: Ball, power: number) {
    b.held = null; b.vy = -(395 + power * 330); b.vx = 0;
    this.saver = Math.max(this.saver, 9 + 4 * (this.ups.netz ?? 0)); this.skillLeft = 5;
    this.emit({ t: 'launch', x: b.x, y: b.y, id: '' });
    if (this.fresh && (this.has('schwester') || this.twist('familie')) && !this.boss.awake) { this.multi = true; this.multiAt = this.time; this.emit({ t: 'multi', n: 2 }); const s = this.ball(READY.x, READY.y); s.held = 'feder'; this.follow = 0.7; }
    this.fresh = false;
  }
  private drained(b: Ball) {
    this.ph.balls.splice(this.ph.balls.indexOf(b), 1);
    const x = b.x;
    if (this.saver > 0 && !this.stats.bossWon) { this.emit({ t: 'drain', saved: true, x }); this.serve(true); return; }
    if (this.ph.balls.length || this.spawnIn.length) { if (this.ph.balls.length === 1) { this.multi = false; this.emit({ t: 'say', text: 'Deine Geschwister winken dir zu' }); } this.emit({ t: 'drain', saved: false, x }); return; }
    if (this.arm.ghost && this.ghosts > 0) { this.ghosts--; this.emit({ t: 'drain', saved: true, x }); this.emit({ t: 'say', text: 'Der Geisterpanzer schwebt zurück!' }); this.ball(96, FLOOR * 2 + 250, this.rng.range(-20, 20), -480); return; }
    this.emit({ t: 'drain', saved: false, x });
    this.multi = false; this.combo = 0;
    const bonus = this.bonus * this.mult;
    this.add(bonus, 96, H - 60, true, false);
    this.bonus = 0; this.mult = 1; this.lost++; this.balls--;
    if (this.boss.awake) this.stats.bossClean = false;
    this.emit({ t: 'lost', bonus, left: this.balls });
    if (this.balls <= 0) { this.phase = 'over'; this.stats.score = this.score; this.emit({ t: 'over' }); return; }
    this.no++; this.ghosts = 1; this.kicks = this.freshKicks(); this.nudges = this.nudgeMax;
    this.serve(); this.ask();
  }
  private freshKicks(): [number, number] { const n = 1 + (this.ups.feder ?? 0); return [Math.ceil(n / 2), Math.floor(n / 2)]; }

  /* ------------------------------------------------ points */
  add(n: number, x: number, y: number, show = false, raise = true) {
    const got = Math.round((n * (raise ? this.mult : 1) * (this.arm.score ?? 1) * (this.setup.hard || this.twist('nacht') ? 1.5 : 1) * (this.has('stern') ? 1.3 : 1) * (this.twist('einzel') ? 2 : 1)) / 10) * 10, before = this.score;
    this.score += got; this.stats.score = this.score;
    if (show && got) this.emit({ t: 'pts', x, y, n: got, big: n >= 5000 });
    for (const goal of [250000, 1000000]) if (before < goal && this.score >= goal) this.extraBall();
  }
  coin(n: number) { this.coins += n * (this.arm.coin ?? 1) * (1 + 0.15 * (this.ups.beutel ?? 0)); }
  private extraBall() { this.balls++; this.emit({ t: 'extra' }); this.emit({ t: 'say', text: 'Extrakugel!', big: true }); }

  /** Somebody made one of the named shots. */
  private shot(id: string, b: { x: number; y: number }) {
    if (!this.t.shots.some((s) => s.id === id) || (this.shotNumb.get(id) ?? 0) > this.time) return;
    this.shotNumb.set(id, this.time + 1.6);
    this.combo = this.comboLeft > 0 ? this.combo + 1 : 1; this.comboLeft = (6 + (this.arm.combo ?? 0)) * (this.has('kombo') ? 2 : 1);
    if (this.has('netz')) this.saver = Math.max(this.saver, 3);
    this.stats.combo = Math.max(this.stats.combo, this.combo);
    this.emit({ t: 'shot', id, x: b.x, y: b.y, combo: this.combo });
    this.add(1000 * this.combo, b.x, b.y, true); this.bonus += 250;
    if (this.combo > 1) { this.coin(this.combo - 1); this.emit({ t: 'say', text: `Kombo mal ${this.combo}!` }); }
    if (this.multi && this.jackpots.includes(id)) this.jackpot(b);
    const q = this.quest, s = q && q.m.steps[q.step];
    if (q && s?.do === 'shots' && q.todo.includes(id)) { q.todo.splice(q.todo.indexOf(id), 1); if (!q.todo.length) this.nextStep(); }
  }
  /** Shots that pay a jackpot while siblings roll along. */
  get jackpots() { return this.t.shots.filter((s) => s.id !== 'auftrag' && s.id !== 'boss' && s.id !== 'kaefig' && !this.targets.has(s.id) && ![...this.targets.values()].some((x) => x.group === s.id)).map((s) => s.id); }
  private jackpot(b: { x: number; y: number }) { this.stats.jackpots++; const n = 5000 + 1500 * Math.min(10, this.stats.jackpots); this.add(n, b.x, b.y, false, false); this.coin(5); this.emit({ t: 'jackpot', x: b.x, y: b.y, n }); this.saver = Math.max(this.saver, 3); }
  /** Ids of the shots that should blink now. */
  wanted(): string[] {
    const q = this.quest, s = q?.m.steps[q.step], out: string[] = [];
    if (this.boss.awake) out.push('boss', 'auftrag');
    if (this.multi) out.push(...this.jackpots);
    if (s?.do === 'shots') out.push(...q!.todo);
    else if (s?.do === 'count' && this.t.shots.some((x) => x.id === s.what)) out.push(s.what);
    if (!q && !this.boss.awake) { out.push('auftrag'); if (this.bossReady) out.push('boss'); }
    if (this.cage) out.push('kaefig');
    return out;
  }

  /* ------------------------------------------------ errands */
  /** What the host offers right now; 'boss' stands for the ride to the top. */
  offers(): (Mission | 'boss')[] {
    const open = this.info.missions.filter((m) => !this.done.includes(m.id)), again = this.info.missions.filter((m) => !this.runDone.includes(m.id) && !open.includes(m));
    const list: (Mission | 'boss')[] = [...open, ...again].slice(0, this.bossReady ? 2 : 3);
    if (!list.length) list.push(...this.info.missions.slice(0, 2));
    if (this.bossReady) list.unshift('boss');
    return list;
  }
  choose(o: Mission | 'boss') {
    if (this.phase !== 'choose' || this.gifts) return;
    this.phase = 'play';
    const h = this.held.find((x) => x.hole.id === 'auftrag');
    if (o === 'boss') {
      this.boss.wake();
      const b = this.waiting;
      if (h) { h.extra = 'lift'; h.time = 0.3; } else if (b) { b.held = null; this.saver = 12; this.rise(b); }
      else { const low = this.focus; if (low && !low.held && !low.rail) this.rise(low); }
      return;
    }
    if (h) h.time = 0.5;
    this.quest = { m: o, step: 0, left: 0, n: 0, todo: [], bonus: this.runDone.includes(o.id), total: 0 };
    this.quest.left = this.quest.total = o.time * (1 + 0.15 * (this.ups.sanduhr ?? 0)) * (this.setup.hard || this.twist('nacht') ? 0.8 : 1) * (this.has('zeit') ? 1.33 : 1);
    this.emit({ t: 'mission', what: 'start', mission: o });
    this.beginStep();
  }
  private beginStep() {
    const q = this.quest!, s = q.m.steps[q.step];
    q.n = 0; q.todo = s.do === 'shots' ? [...s.ids] : [];
    this.items = this.items.filter((i) => i.coin);
    if (s.do === 'count') for (const x of this.targets.values()) if (x.group === s.what) this.raise(x);
    if (s.do === 'shoo') this.wichtIn = 0;
  }
  private nextStep() {
    const q = this.quest!;
    q.step++;
    if (q.step < q.m.steps.length) { q.left = Math.min(q.total, q.left + 25); this.beginStep(); this.emit({ t: 'mission', what: 'step', mission: q.m }); this.add(2500, 96, this.focusY, false); return; }
    this.quest = null; this.items = this.items.filter((i) => i.coin);
    const first = !this.done.includes(q.m.id);
    if (!this.runDone.includes(q.m.id)) this.runDone.push(q.m.id);
    this.stats.missions++; this.owed++;
    this.add(first ? 15000 : 8000, 104, this.focusY, true); this.coin(first ? 25 : 10); this.saver = Math.max(this.saver, 4);
    this.emit({ t: 'mission', what: 'done', mission: q.m });
    if (this.stats.missions === 3) this.extraBall();
    if (this.bossReady) this.emit({ t: 'say', text: `${this.info.bossName} ist wach zu kriegen!`, big: true });
  }
  private tally(what: string, n = 1) {
    const q = this.quest, s = q?.m.steps[q.step];
    if (!q || !s || s.do === 'shots') return;
    const fits = s.do === 'count' ? s.what === what : s.do === 'collect' ? what === `item:${s.item}` : what === 'shoo';
    if (!fits) return;
    if (this.has('flink') && ++this.tallies % 3 === 0) n++;
    q.n += n;
    if (q.n >= s.n) this.nextStep();
  }
  stepText(): { say: string; n: number; of: number } | null {
    const q = this.quest, s: Step | undefined = q?.m.steps[q.step];
    if (!q || !s) return null;
    return s.do === 'shots' ? { say: s.say, n: s.ids.length - q.todo.length, of: s.ids.length } : { say: s.say, n: q.n, of: s.n };
  }

  /* ------------------------------------------------ touching things */
  private raise(x: Target) { this.down.delete(x.id); this.parts.get(x.id)!.on = true; }
  private touched(p: Part, b: Ball, speed: number, nx: number, ny: number) {
    const id = p.tag!, x = b.x - nx * R, y = b.y - ny * R, kick = (v: number) => { const vn = b.vx * nx + b.vy * ny; if (vn < v) { b.vx += nx * (v - vn); b.vy += ny * (v - vn); } };
    if (id === 'boss' || id === 'juwel' || id === 'trug' || id === 'fluegel') { this.boss.hit(id, p, b, speed, nx, ny); return; }
    if (id.startsWith('bumper') || (id.startsWith('mover') && !this.isPendulum(id))) {
      if (id.startsWith('mover') && speed < 20) return;
      kick(235); b.vx += this.rng.range(-14, 14);
      this.hot.set(id, this.time); this.add(this.has('puls') ? 600 : 150, x, y); this.bonus += 10; if (this.has('gold') && ++this.hops % 6 === 0) this.drop(x + nx * 16, y + ny * 16); this.emit({ t: 'bumper', x, y, id, power: speed }); this.tally('bumper');
    } else if (id.startsWith('sling')) {
      if (speed < 45) return;
      kick(230); this.hot.set(id, this.time); this.add(50, x, y); this.emit({ t: 'sling', x, y, id, power: speed });
    } else if (id === 'rad') { if (this.hotFor(id, 0.35)) return; this.hot.set(id, this.time); this.add(100, x, y); this.tally('rad'); this.emit({ t: 'rad', x, y, id, power: speed }); }
    else if (id.startsWith('kristall')) {
      if (speed < 40) return;
      p.on = false; this.broken.set(id, this.time + 22); kick(120); this.add(400, x, y, true); this.bonus += 60; this.emit({ t: 'crystal', x: p.ax, y: p.ay, id, power: speed }); this.tally('kristall');
      if (this.rng.chance(0.3)) this.drop(p.ax, p.ay);
    } else if (id === 'klumpen') { this.boss.clod(p, x, y); this.add(300, x, y, true); }
    else if (id === 'wicht') { const w = this.wichte.find((o) => o.part === p); if (w && speed > 35) this.shoo(w, b, nx, ny); }
    else { const g = this.targets.get(id); if (g && speed > 25) this.targetHit(g, b, x, y, speed); }
  }
  private isPendulum(id: string) { return this.t.movers.find((m) => m.id === id)?.look === 'pendel'; }
  private hotFor(id: string, s: number) { return this.time - (this.hot.get(id) ?? -9) < s; }
  private targetHit(g: Target, b: Ball, x: number, y: number, power: number) {
    if (this.hotFor(g.id, 0.3)) return;
    this.hot.set(g.id, this.time);
    this.add(g.drop ? 500 : 300, x, y, true); this.bonus += 50; this.emit({ t: g.drop ? 'drop' : 'target', x, y, id: g.id, power });
    if (g.drop) { this.parts.get(g.id)!.on = false; this.down.set(g.id, this.time); } else this.lit.add(g.id);
    this.shot(g.group, b);
    this.tally(g.group);
    const all = [...this.targets.values()].filter((o) => o.group === g.group);
    if (!all.every((o) => (g.drop ? this.down.has(o.id) : this.lit.has(o.id)))) return;
    this.emit({ t: 'bank', x, y, id: g.group, power }); this.add(2500, x, y, true); this.coin(4);
    if (g.group === 'kaefig') { this.cage = true; this.emit({ t: 'say', text: 'Der Käfig ist offen!', big: true }); return; }
    for (const o of all) if (g.drop) this.down.set(o.id, this.time + 3); else this.lit.delete(o.id);
    if (g.drop) { for (let i = 0; i < 3; i++) this.scatter('muenze', true, Math.round((H - y) / FLOOR - 0.5)); }
    else { this.kicks = [Math.max(1, this.kicks[0]), Math.max(1, this.kicks[1])]; this.emit({ t: 'say', text: 'Beide Außenfedern gespannt' }); }
  }
  private shoo(w: Wicht, b: Ball, nx: number, ny: number) {
    this.wichte.splice(this.wichte.indexOf(w), 1); this.ph.loose.splice(this.ph.loose.indexOf(w.part), 1);
    this.stats.shoos++; this.add(this.twist('gewusel') ? 2400 : 800, w.x, w.y, true); this.coin(2);
    this.emit({ t: 'shoo', x: w.x, y: w.y, vx: -nx * 120 + b.vx * 0.2, vy: -ny * 120 + b.vy * 0.2 });
    this.tally('shoo');
  }

  /* ------------------------------------------------ things that lie around */
  private drop(x: number, y: number) { this.items.push({ x, y, kind: 'muenze', age: 0, life: 14, floor: 2 - Math.floor(y / FLOOR), coin: true }); }
  /** Puts something on a free spot, by default on the floor the ball is on. */
  scatter(kind: string, coin: boolean, floor?: number) {
    const free = this.t.spots.filter(([x, y]) => (floor === undefined || 2 - Math.floor(y / FLOOR) === floor) && !this.items.some((i) => Math.hypot(i.x - x, i.y - y) < 10) && !this.ph.balls.some((b) => Math.hypot(b.x - x, b.y - y) < 26));
    if (!free.length) return;
    const [x, y] = this.rng.pick(free);
    this.items.push({ x, y, kind, age: 0, life: coin ? 16 : 1e9, floor: 2 - Math.floor(y / FLOOR), coin });
  }
  /** Middle of the action, for messages and new things. */
  get focus(): Ball | null { let low: Ball | null = null; for (const b of this.ph.balls) if (!low || b.y > low.y) low = b; return low; }
  get focusY() { return clamp(this.focus?.y ?? H - 150, 60, H - 60); }
  get floor() { return clamp(2 - Math.floor((this.focus?.y ?? H - 1) / FLOOR), 0, 2); }

  private pull(b: Ball): [number, number] | null {
    let fx = 0, fy = 0;
    for (const z of this.t.zones) if (b.x > z.x && b.x < z.x + z.w && b.y > z.y && b.y < z.y + z.h && this.zoneOn(z)) {
      // Water drags towards its own speed, wind simply blows.
      if (z.kind === 'auf') { if (b.vy < -60) { fy += z.fy; fx += (z.x + z.w / 2 - b.x) * 30 - b.vx * 3; } }
      else if (z.kind === 'wasser') { fx += (z.fx - b.vx) * 1.3; fy += (z.fy - b.vy) * 0.25; } else { fx += z.fx; fy += z.fy; }
    }
    for (const m of this.t.magnets) if (this.magnetOn.has(m.id)) { const dx = m.x - b.x, dy = m.y - b.y, d = Math.hypot(dx, dy); if (d < m.r && d > 1) { fx += (dx / d) * 1500 - b.vx * 5; fy += (dy / d) * 1500 - b.vy * 5; } }
    const s = this.boss.pull(b);
    if (s) { fx += s[0]; fy += s[1]; }
    return fx || fy ? [fx, fy] : null;
  }
  zoneOn(z: { beat?: [number, number] }) { return !z.beat || this.time % (z.beat[0] + z.beat[1]) < z.beat[0]; }

  /* ------------------------------------------------ one step */
  step(dt: number) {
    if (this.phase !== 'play') return;
    this.time += dt;
    this.saver = Math.max(0, this.saver - (this.waiting ? 0 : dt)); this.comboLeft = Math.max(0, this.comboLeft - dt); if (!this.comboLeft) this.combo = 0;
    if (this.nudges < this.nudgeMax && (this.nudgeIn += dt) > 5) { this.nudgeIn = 0; this.nudges++; }
    if (this.skill && (this.skillLeft -= this.waiting ? 0 : dt) <= 0 && !this.waiting) this.skill = null;
    if (this.follow > 0 && (this.follow -= dt) <= 0) for (const b of this.ph.balls) if (b.held === 'feder') this.launch(b, 0.6);
    if (this.has('feder') && !this.waiting && (this.springIn += dt) > 30) { this.springIn = 0; this.kicks = [Math.max(1, this.kicks[0]), Math.max(1, this.kicks[1])]; }
    this.idle = this.quest || this.boss.awake || this.waiting || (this.multi && this.time - this.multiAt < 30) ? 0 : this.idle + dt;
    if (this.charging) this.power = this.waiting ? Math.min(1, this.power + dt * 1.1) : 0;

    this.t.movers.forEach((m, i) => { const p = this.moverParts[i], at = (this.moverAt[i] = (this.moverAt[i] + m.speed * dt) % m.path.length), q = m.path.point(at); p.vx = (q.x - p.ax) / dt; p.vy = (q.y - p.ay) / dt; });
    for (const w of this.wichte) this.stroll(w, dt);
    this.boss.step(dt);
    this.ph.step(dt);

    for (const b of [...this.ph.balls]) if (!b.held) this.look(b, dt);
    for (const h of [...this.held]) this.hold(h, dt);
    for (const s of [...this.spawnIn]) if ((s.time -= dt) <= 0) { this.spawnIn.splice(this.spawnIn.indexOf(s), 1); this.ball(s.x, s.y, s.vx, s.vy).numb = 0.4; }
    for (const [id, s] of this.spin) if (Math.abs(s.v) > 0.5) {
      const before = Math.floor(s.a / Math.PI); s.a += s.v * dt; s.v *= Math.exp(-1.15 * dt); if (Math.abs(s.v) < 2) { s.v = 0; s.a = Math.round(s.a / Math.PI) * Math.PI; }
      const n = Math.abs(Math.floor(s.a / Math.PI) - before);
      if (n && s.v) { const q = this.t.spinners.find((x) => x.id === id)!; this.stats.spins += n; this.add(100 * n, q.x, q.y); this.tally('dreh', n); this.emit({ t: 'spin', x: q.x, y: q.y, id, power: Math.abs(s.v) }); }
    }
    for (const [id, at] of this.down) { const x = this.targets.get(id)!; if (x.group === 'kaefig') continue; if (this.time > at + 2 && at > 0 && ([...this.targets.values()].filter((o) => o.group === x.group).every((o) => this.down.has(o.id)) || this.time > at + 25)) this.lift(x); }
    for (const [id, at] of this.broken) if (this.time > at) { const p = this.parts.get(id)!; if (!this.ph.balls.some((b) => Math.hypot(b.x - p.ax, b.y - p.ay) < p.r + R + 2)) { p.on = true; this.broken.delete(id); } }
    for (const [id, until] of this.magnetOn) if (this.time > until) { this.magnetOn.delete(id); const m = this.t.magnets.find((x) => x.id === id)!; for (const b of this.ph.balls) if (Math.hypot(b.x - m.x, b.y - m.y) < 12) { const a = this.rng.range(-2.4, -0.7); b.vx = Math.cos(a) * 330; b.vy = Math.sin(a) * 330; } this.hot.set(id, this.time + 6); }

    this.furnish(dt);
    const q = this.quest;
    if (q && this.ph.balls.some((b) => !b.held) && (q.left -= dt) <= 0) { this.quest = null; this.items = this.items.filter((i) => i.coin); this.emit({ t: 'mission', what: 'fail', mission: q.m }); }
  }
  private lift(x: Target) {
    const p = this.parts.get(x.id)!;
    if (this.ph.balls.some((b) => Math.hypot(b.x - (p.ax + p.bx) / 2, b.y - (p.ay + p.by) / 2) < 14)) return;
    this.raise(x);
  }

  /** Everything a free ball can roll over. */
  private look(b: Ball, dt: number) {
    if (b.y > H + 8 || !Number.isFinite(b.x + b.y)) { this.drained(b); return; }
    if (b.rail) return;
    if (b.y > H - 34 && b.x > 190) { b.x = READY.x; b.y = READY.y; b.vx = b.vy = b.w = 0; b.held = 'feder'; if (this.ph.balls.length > 1 || this.saver > 0) this.launch(b, 0.7); return; }
    for (const [i, [x, y]] of this.t.outlanes.entries()) if (this.kicks[i as 0 | 1] > 0 && b.vy > 0 && Math.abs(b.x - x) < 7 && b.y > y + 22 && b.y < y + 60) { this.kicks[i as 0 | 1]--; b.vy = -560; b.vx = 0; b.x = x; this.emit({ t: 'kick', x, y: y + 30, id: String(i) }); }
    for (const l of this.t.lanes) {
      const on = Math.hypot(b.x - l.x, b.y - l.y) < 8, key = `roll${l.id}${b.id}`;
      if (!on || this.hotFor(key, 0.6)) { if (on) this.hot.set(key, this.time); continue; }
      this.hot.set(key, this.time); this.laneHit(l.id, l.group, l.x, l.y);
    }
    for (const s of this.t.spinners) if (Math.abs(b.x - s.x) < 9 && (b.y - s.y) * (b.y - b.vy * dt - s.y) <= 0) this.whirl(s, b);
    for (const s of this.t.sensors) if (Math.hypot(b.x - s.x, b.y - s.y) < 9) this.shot(s.shot, b);
    for (const m of this.t.magnets) if (!this.magnetOn.has(m.id) && Math.hypot(b.x - m.x, b.y - m.y) < m.r * 0.7 && this.time > (this.hot.get(m.id) ?? 0) + 4) { this.magnetOn.set(m.id, this.time + 0.9); this.emit({ t: 'magnet', x: m.x, y: m.y, id: m.id }); }
    if (!b.numb) for (const p of this.t.portals) if (Math.hypot(b.x - p.x, b.y - p.y) < 7) { this.warp(b, p); return; }
    if (!b.numb) for (const h of this.t.holes) {
      const d = Math.hypot(b.x - h.x, b.y - h.y);
      if (d < (h.id === 'strudel' ? 10 : h.id === 'auftrag' ? 9 : 6.5) && Math.hypot(b.vx, b.vy) < 640 && (h.id !== 'kaefig' || this.cage)) { this.sink(b, h); return; }
    }
    const reach = Math.max(this.arm.magnet ?? 0, this.has('magnet') ? 44 : 0);
    for (const i of [...this.items]) {
      const dx = b.x - i.x, dy = b.y - i.y, d = Math.hypot(dx, dy);
      if (d < reach && i.age > 0.4) { i.x += (dx / d) * 90 * dt; i.y += (dy / d) * 90 * dt; }
      if (d < 13 && i.age > 0.25) this.take(i);
    }
    // A ball that found a place to rest gets a push. Holding it on a raised flipper is fine.
    if (b.still > 2.5 && !this.ph.flippers.some((f) => f.press && Math.hypot(b.x - f.x, b.y - f.y) < 40)) { b.vx = this.rng.range(-160, 160); b.vy = -this.rng.range(140, 260) * (b.still > 5 ? 1.7 : 1); if (b.still > 5) b.still = 0; }
  }
  private laneHit(id: string, group: string, x: number, y: number) {
    this.emit({ t: 'lane', x, y, id, power: 0 }); this.add(250, x, y); this.bonus += 30;
    if (this.skill === id) { this.skill = null; this.add(5000, x, y, true); this.coin(8); this.emit({ t: 'say', text: 'Meisterschuss!', big: true }); }
    this.lit.add(id);
    const all = this.t.lanes.filter((l) => l.group === group);
    if (group === 'innen') { if (this.calling) this.ask(); if (all.every((l) => this.lit.has(l.id))) { all.forEach((l) => this.lit.delete(l.id)); this.saver = Math.max(this.saver, 5); this.emit({ t: 'say', text: 'Das Fangnetz ist gespannt' }); } return; }
    if (!all.every((l) => this.lit.has(l.id))) return;
    all.forEach((l) => this.lit.delete(l.id)); this.stats.lanes++;
    this.mult = Math.min(5, this.mult + 1); this.add(1000, x, y); this.emit({ t: 'bank', x, y, id: group, power: 0 }); this.emit({ t: 'say', text: `Alles zählt mal ${this.mult}!`, big: true });
  }
  private whirl(s: Spinner, b: Ball) { const w = this.spin.get(s.id)!; w.v = Math.sign(-b.vy || 1) * Math.min(46, 6 + Math.abs(b.vy) / 13); }
  private warp(b: Ball, p: Portal) {
    const to = this.t.portals.find((q) => q.id === p.to)!;
    this.emit({ t: 'portal', x: p.x, y: p.y, id: p.id }); this.emit({ t: 'portal', x: to.x, y: to.y, id: to.id });
    b.x = to.x; b.y = to.y; b.vx = to.vx + this.rng.range(-15, 15); b.vy = to.vy; b.numb = 0.7; b.sx = b.x; b.sy = b.y;
    this.add(500, to.x, to.y, true);
  }
  take(i: Item) {
    this.items.splice(this.items.indexOf(i), 1);
    this.emit({ t: i.coin ? 'coin' : 'item', x: i.x, y: i.y, item: i.kind, left: 0 });
    if (i.coin) { this.coin(3); this.add(200, i.x, i.y); } else { this.add(1500, i.x, i.y, true); this.tally(`item:${i.kind}`); }
  }

  private sink(b: Ball, h: Hole) {
    b.held = h.id; b.x = h.x; b.y = h.y; b.vx = b.vy = 0;
    this.emit({ t: 'hole', x: h.x, y: h.y, id: h.id });
    const it: Held = { b, hole: h, time: h.wait, angle: h.aim ? (h.aim[0] + h.aim[1]) / 2 : 0, age: 0 };
    this.held.push(it);
    if (h.id === 'kaefig') {
      this.cage = false; it.extra = 'free'; it.time = 1.1; this.stats.siblings++;
      for (const x of this.targets.values()) if (x.group === 'kaefig') this.down.set(x.id, -1);
      this.add(5000, h.x, h.y, true);
    }
    this.shot(h.id, b);
    if (h.id !== 'auftrag') return;
    if (this.boss.awake) { it.extra = 'lift'; return; }
    this.ask();
  }
  /** The host has work whenever a ball is served or rolls into the den. */
  private ask() { if (!this.quest && (!this.multi || this.time - this.multiAt > 30) && !this.boss.awake) {
    this.idle = 0; this.phase = 'choose'; this.offerGifts(); this.emit({ t: 'choose' }); } }
  private hold(it: Held, dt: number) {
    const { b, hole: h } = it;
    it.age += dt; it.time -= dt;
    if (h.aim) { const mid = (h.aim[0] + h.aim[1]) / 2, half = Math.abs(h.aim[1] - h.aim[0]) / 2; it.angle = mid + Math.sin(it.age * 1.7) * half; }
    if (it.time > 0) return;
    this.held.splice(this.held.indexOf(it), 1);
    b.held = null; b.numb = 0.5; b.sx = b.x; b.sy = b.y; b.still = 0;
    if (it.extra === 'lift') { this.rise(b); return; }
    if (h.aim) { const a = (it.angle * Math.PI) / 180; b.x += Math.cos(a) * 25; b.y += Math.sin(a) * 25; b.vx = Math.cos(a) * 640; b.vy = Math.sin(a) * 640; b.numb = 0.35; this.emit({ t: 'fire', x: b.x, y: b.y, id: h.id }); return; }
    b.vx = h.vx + this.rng.range(-12, 12); b.vy = h.vy;
    this.emit({ t: 'fire', x: b.x, y: b.y, id: h.id });
    if (it.extra === 'free') {
      const n = 1 + (this.ups.bruder ?? 0);
      this.multi = true; this.multiAt = this.time; this.saver = Math.max(this.saver, 14); this.emit({ t: 'multi', n: n + 1 });
      for (let i = 0; i < n; i++) this.spawnIn.push({ time: 0.6 + i * 0.6, x: h.x, y: h.y, vx: h.vx + (i ? -40 : 40), vy: h.vy });
      for (const x of this.targets.values()) if (x.group === 'kaefig') this.down.set(x.id, -2);
    }
  }

  /** Straight up to the top floor. */
  private rise(b: Ball) {
    this.emit({ t: 'portal', x: b.x, y: b.y, id: 'lift' });
    b.x = this.rng.chance(0.5) ? 40 : 168; b.y = 186; b.vx = 0; b.vy = -60; b.numb = 0.5; b.sx = b.x; b.sy = b.y;
    this.emit({ t: 'portal', x: b.x, y: b.y, id: 'lift' });
  }

  private stroll(w: Wicht, dt: number) {
    const path = this.t.walks.find((x) => x.floor === w.floor)!.path;
    w.age += dt; w.s += w.dir * 17 * dt; if (w.s > path.length) w.s -= path.length; if (w.s < 0) w.s += path.length;
    const q = path.point(w.s);
    w.part.vx = (q.x - w.part.ax) / dt; w.part.vy = (q.y - w.part.ay) / dt; w.x = q.x; w.y = q.y;
    if (w.age < 0.7) w.part.on = false; else if (!w.part.on && !this.ph.balls.some((b) => Math.hypot(b.x - w.x, b.y - w.y) < 14)) w.part.on = true;
  }
  /** Keeps the table busy: visitors, coins and whatever an errand needs. */
  private furnish(dt: number) {
    for (const i of [...this.items]) { i.age += dt; if (i.age > i.life) this.items.splice(this.items.indexOf(i), 1); }
    const q = this.quest, s = q?.m.steps[q.step], hunting = s?.do === 'shoo' || this.twist('gewusel'), floors = this.t.walks.map((w) => w.floor);
    if (!this.waiting && (this.wichtIn -= dt) <= 0) {
      this.wichtIn = hunting ? 1.6 : 11;
      const free = floors.filter((f) => this.wichte.filter((w) => w.floor === f).length < (hunting ? 2 : 1));
      if (free.length) {
        const floor = free.includes(this.floor) && (hunting || this.rng.chance(0.6)) ? this.floor : this.rng.pick(free), path = this.t.walks.find((x) => x.floor === floor)!.path, at = this.rng.next() * path.length, p = path.point(at);
        const part = segment([p.x, p.y], [p.x, p.y], MATS.soft, 6, { tag: 'wicht', on: false }); this.ph.loose.push(part);
        this.wichte.push({ x: p.x, y: p.y, floor, s: at, hp: 1, dir: this.rng.chance(0.5) ? 1 : -1, part, age: 0, bump: 0 });
      }
    }
    if ((this.coinIn -= dt) <= 0) { this.coinIn = this.twist('regen') ? 1.6 : 9; if (this.items.filter((i) => i.coin).length < (this.twist('regen') ? 9 : 4)) this.scatter('muenze', true, this.floor); }
    if (s?.do === 'collect') {
      // Always two within reach on the floor the ball is on, and one elsewhere to tempt.
      const here = this.items.filter((i) => i.kind === s.item), f = this.floor;
      if (here.filter((i) => i.floor === f).length < 2) this.scatter(s.item, false, f);
      else if (here.length < 4) this.scatter(s.item, false, (f + 1) % 3);
    }
    // The cage closes again once the siblings are back in the queue.
    if (!this.multi && !this.cage && !this.held.some((h) => h.hole.id === 'kaefig')) for (const x of this.targets.values()) if (x.group === 'kaefig' && (this.down.get(x.id) ?? 0) === -2) this.lift(x);
  }
  /** Spreads coins from a point, for big moments. */
  shower(n: number) { for (let i = 0; i < n; i++) this.scatter('muenze', true, 2 - (i % 3)); }
}
export { TAU };
