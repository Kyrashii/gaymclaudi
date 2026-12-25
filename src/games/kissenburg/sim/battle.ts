import { Rng, clamp } from '@kit/math';
import { ALLIES, FOES, HEROES, MAX_LEVEL, PATCHES, SKILLS, isFoe, isHero, type AllyId, type FoeId, type Fx, type HeroId, type Item, type Kind, type Mod, type Passive, type Skill, type SkillId, type Tile } from './data';

/* The rules of one battle. Everything that matters lives in `State`, plain data that can be copied and saved. */

export type Side = 'hero' | 'foe' | 'ally';
export type Mode = 'jagd' | 'wache' | 'fest' | 'dieb' | 'ziel';
export interface Unit {
  id: number; kind: Kind; side: Side; c: number; r: number; size: 1 | 2;
  hp: number; max: number; atk: number; def: number; move: number; jump: number; level: number; xp: number;
  fly?: boolean; swim?: boolean; boss?: boolean;
  shield: number; moved: boolean; acted: boolean;
  /** Rounds until a skill is ready. */
  cd: Record<SkillId, number>;
  fx: Partial<Record<Fx, number>>; taunt?: number;
  skills: SkillId[]; p: Passive[]; tune: NonNullable<Mod['tune']>;
  mode: Mode; /** Own round counter of bosses. */ n: number; /** Heading: 0 right, 1 down, 2 left, 3 up. */ face: number;
  talents: number[]; patches: string[]; loot?: Item;
}
export type Goal =
  | { t: 'alle' } | { t: 'boss'; kind: FoeId } | { t: 'ausgang'; n: number } | { t: 'halten'; rounds: number }
  | { t: 'sammeln'; item: Item; n: number } | { t: 'schalter' } | { t: 'zug' };
export interface Omen { cells: number[]; mult: number; atk: number; push: number; from: number; by: number; kind: 'klingel' | 'staub' | 'arm' | 'sturm' | 'sog' | 'pfote'; dir?: number }
export type Placement = [kind: FoeId, mode?: Mode, plus?: number];
export interface Mission {
  id: string; name: string; level: number; goal: Goal; squad: number; par: number;
  /** One line per row, see `maps.ts`. */
  map: string[]; who?: Record<string, Placement>;
  waves?: { round: number; every?: number; until?: number; foes: Placement[]; at: [number, number][] }[];
  captive?: HeroId; ally?: AllyId; track?: [number, number][]; cat?: boolean; cast?: HeroId[];
}
export interface Recruit { id: HeroId; level: number; xp: number; talents: number[]; patches: string[] }
export interface State {
  round: number; phase: 'hero' | 'foe' | 'won' | 'lost'; cols: number; rows: number; h: number[]; t: Tile[]; item: (Item | null)[];
  units: Unit[]; nextId: number; omens: Omen[]; got: Record<Item, number>; downs: HeroId[]; home: number[]; captive: { at: number; id: HeroId; level: number } | null;
  seed: number; bonus: number; step: number; ko: number;
  /** What friends did for each other, by pair. */ near: Record<string, number>;
}
export type Ev =
  | { t: 'walk'; id: number; path: number[]; sled?: boolean } | { t: 'act'; id: number; skill: SkillId; at: number; cells: number[] } | { t: 'hurt'; id: number; n: number; hp: number; how: 'hit' | 'bump' | 'fall' | 'spike' | 'block'; by?: number; soft?: boolean }
  | { t: 'heal'; id: number; n: number; hp: number } | { t: 'shield'; id: number; n: number } | { t: 'slide'; id: number; from: number; to: number; stop: 'free' | 'bump' | 'fall' } | { t: 'leap'; id: number; to: number }
  | { t: 'ko'; id: number } | { t: 'spawn'; unit: Unit } | { t: 'fx'; id: number; fx: Fx; on: boolean } | { t: 'omen'; list: Omen[] } | { t: 'strike'; omen: Omen } | { t: 'topple'; at: number; cells: number[] } | { t: 'tile'; at: number; tile: Tile }
  | { t: 'pick'; id: number; item: Item; at: number } | { t: 'drop'; item: Item; at: number } | { t: 'round'; n: number; phase: 'hero' | 'foe' } | { t: 'level'; id: number; level: number } | { t: 'xp'; id: number; n: number } | { t: 'free'; id: number } | { t: 'again'; id: number }
  | { t: 'duo'; id: number; by: number }
  | { t: 'back'; id: number; at: number } | { t: 'jam'; id: number } | { t: 'plug'; id: number } | { t: 'eat'; id: number; prey: number } | { t: 'steal'; id: number; at: number } | { t: 'gone'; id: number } | { t: 'end'; won: boolean };

export const DIRS: readonly [number, number][] = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export const xpFor = (_level: number) => 100;

const FLOOR: Record<string, [Tile, number]> = { '.': ['boden', 0], '1': ['boden', 1], '2': ['boden', 2], k: ['kissen', 0], K: ['kissen', 1], '~': ['pfuetze', 0], '^': ['spitz', 0], '#': ['wand', 0], T: ['turm', 0], _: ['leer', 0], X: ['ziel', 0], x: ['ziel', 1], S: ['schalter', 0], '=': ['gleis', 0] };
const THING: Record<string, Item> = { o: 'keks', '*': 'knopf', b: 'batterie', p: 'puzzle' };

/** Splits a line of a map into cells: ground, then who or what is on it. */
function cells(line: string): [ground: string, thing: string][] {
  return [...line.matchAll(/([.12kK~^#T_XxS=])([@?+*obpA-JL-RU-WYZ])?|([@?+*obpA-JL-RU-WYZ])/g)].map((m) => [m[1] ?? '.', m[2] ?? m[3] ?? '']);
}

/* ------------------------------------------------------------- who joins */

const mods = (id: HeroId, talents: number[], patches: string[]): Mod[] => [
  ...HEROES[id].talents.flatMap((pair, i) => (talents[i] === 0 || talents[i] === 1 ? [pair[talents[i]].mod] : [])),
  ...patches.flatMap((p) => (PATCHES[p] ? [PATCHES[p].mod] : [])),
];
export interface Figures { max: number; atk: number; def: number; move: number; jump: number; skills: SkillId[]; p: Passive[]; tune: NonNullable<Mod['tune']> }
export function figures(id: HeroId, level: number, talents: number[] = [], patches: string[] = [], gifts: Mod[] = []): Figures {
  const d = HEROES[id], l = level - 1, f: Figures = { max: d.hp + d.grow.hp * l, atk: d.atk + d.grow.atk * l, def: d.def + d.grow.def * l, move: d.move, jump: d.jump ?? 1, skills: d.skills.filter((s) => (SKILLS[s].level ?? 0) <= level), p: [], tune: {} };
  for (const m of [...mods(id, talents, patches), ...gifts]) {
    f.max += m.hp ?? 0; f.atk += m.atk ?? 0; f.def += m.def ?? 0; f.move += m.move ?? 0; f.jump = Math.max(f.jump, m.jump ?? 0); f.p.push(...(m.p ?? []));
    for (const [s, t] of Object.entries(m.tune ?? {})) { const into = (f.tune[s] = { ...f.tune[s] }) as Record<string, number>; for (const [k, v] of Object.entries(t)) into[k] = (into[k] ?? 0) + v; }
  }
  f.max = Math.round(f.max); f.atk = Math.round(f.atk); f.def = Math.round(f.def);
  return f;
}
/** Name of a pair, the same from both sides. */
export const pairOf = (a: string, b: string) => (a < b ? `${a}+${b}` : `${b}+${a}`);
/** How hard a friend joins in, by how good the friendship is. */
export const DUO = [0, 0.35, 0.5, 0.65];
/** One battle cannot make best friends. */
const MOST = 8;
const blank = { shield: 0, moved: false, acted: false, n: 0, face: 1, xp: 0 };
export function heroUnit(who: Recruit, id: number, c: number, r: number, gifts: Mod[] = []): Unit {
  const f = figures(who.id, who.level, who.talents, who.patches, gifts), d = HEROES[who.id];
  return { ...blank, id, kind: who.id, side: 'hero', c, r, size: 1, hp: f.max, ...f, fly: d.fly, swim: d.swim, level: who.level, xp: who.xp, cd: {}, fx: {}, mode: 'jagd', talents: [...who.talents], patches: [...who.patches], shield: f.p.includes('polster') ? 6 + who.level : 0, face: 3 };
}
export function foeUnit(kind: FoeId, level: number, hard: boolean, id: number, c: number, r: number, mode: Mode = 'jagd'): Unit {
  const d = FOES[kind], l = Math.max(0, level - 1), max = Math.round((d.hp + d.grow.hp * l) * (hard ? 1.15 : 1));
  return { ...blank, id, kind, side: 'foe', c, r, size: d.size ?? 1, hp: max, max, atk: Math.round((d.atk + d.grow.atk * l) * (hard ? 1.1 : 1)), def: Math.round(d.def + d.grow.def * l), move: d.move, jump: d.jump ?? 1, fly: d.fly, boss: d.boss, level, cd: {}, fx: {}, skills: [...d.skills], p: [...(d.p ?? [])], tune: {}, mode, talents: [], patches: [] };
}

const spotOf = (b: Battle, u: Unit) => b.i(u.c, u.r);
const copyUnit = (u: Unit): Unit => ({ ...u, cd: { ...u.cd }, fx: { ...u.fx } });
export const copyState = (s: State): State => ({ ...s, h: s.h, t: [...s.t], item: [...s.item], units: s.units.map(copyUnit), omens: [...s.omens], got: { ...s.got }, downs: [...s.downs], near: { ...s.near }, captive: s.captive && { ...s.captive } });

export interface Reach { cost: Map<number, number>; from: Map<number, number> }
export interface Setup { mission: Mission; squad: Recruit[]; hard?: boolean; seed?: number; /** How good friends are, 0 to 3, by pair. */ bonds?: Record<string, number>; /** Fixed numbers for a riddle: watte of foes by letter, tricks of friends. Nobody learns there. */ riddle?: { hp: Record<string, number>; skills: Partial<Record<HeroId, SkillId[]>> }; /** Presents of the dream tower, and how much watte is left there, 0..1. */ gifts?: Mod[]; left?: Partial<Record<HeroId, number>> }

export class Battle {
  s: State;
  events: Ev[] = [];
  readonly m: Mission; readonly hard: boolean;
  private quiet = false;

  constructor(readonly setup: Setup, from?: State) {
    this.m = setup.mission; this.hard = !!setup.hard;
    this.s = from ? copyState(from) : this.fresh();
    this.s.near ??= {};
  }

  private fresh(): State {
    const { m, setup } = this, plan = m.map.map(cells), rows = plan.length, cols = plan[0].length, n = rows * cols;
    const s: State = { round: 1, phase: 'hero', cols, rows, h: Array(n).fill(0), t: Array(n).fill('boden'), item: Array(n).fill(null), units: [], nextId: 1, omens: [], got: { keks: 0, knopf: 0, batterie: 0, puzzle: 0 }, downs: [], home: [], captive: null, seed: setup.seed ?? (Math.random() * 2 ** 32) >>> 0, bonus: 0, step: 0, ko: 0, near: {} };
    this.s = s;
    plan.forEach((row, r) => {
      if (row.length !== cols) throw new Error(`${m.id}: row ${r} has ${row.length} tiles instead of ${cols}`);
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c, [g, w] = row[c];
        [s.t[i], s.h[i]] = FLOOR[g];
        if (w === '@') s.home.push(i);
        else if (w === '?') { if (m.captive) { s.captive = { at: i, id: m.captive, level: m.level }; s.t[i] = 'wand'; } }
        else if (w === '+') { const a = ALLIES[m.ally!]; const max = Math.round(a.hp + a.grow.hp * (m.level - 1)); s.units.push({ ...blank, id: s.nextId++, kind: m.ally!, side: 'ally', c, r, size: 1, hp: max, max, atk: 0, def: Math.round(a.def + a.grow.def * (m.level - 1)), move: 0, jump: 0, level: m.level, cd: {}, fx: {}, skills: [], p: ['stark'], tune: {}, mode: 'fest', talents: [], patches: [] }); }
        else if (THING[w]) s.item[i] = THING[w];
        else if (w) { const p = m.who?.[w]; if (!p) throw new Error(`${m.id}: nobody is called "${w}"`); const u = this.enter(p, i), hp = setup.riddle?.hp[w]; if (hp) u.hp = u.max = hp; }
      }
    });
    if (s.home.length < setup.squad.length) throw new Error(`${m.id}: room for ${s.home.length} only`);
    setup.squad.forEach((h, k) => s.units.push(heroUnit(h, s.nextId++, s.home[k] % cols, Math.floor(s.home[k] / cols), setup.gifts)));
    if (setup.riddle) for (const u of s.units) u.skills = setup.riddle.skills[u.kind as HeroId] ?? u.skills;
    for (const u of s.units) { const part = setup.left?.[u.kind as HeroId]; if (part !== undefined) u.hp = Math.max(1, Math.round(u.max * part)); }
    return s;
  }
  private enter([kind, mode, plus]: Placement, i: number) {
    const { s } = this, u = foeUnit(kind, this.m.level + (plus ?? 0) + (this.hard ? 2 : 0), this.hard, s.nextId++, i % s.cols, Math.floor(i / s.cols), mode);
    s.units.push(u);
    return u;
  }

  /* ---------------------------------------------------------- questions */
  i(c: number, r: number) { return r * this.s.cols + c; }
  inside(c: number, r: number) { return c >= 0 && r >= 0 && c < this.s.cols && r < this.s.rows; }
  unit(id: number) { return this.s.units.find((u) => u.id === id); }
  cellsOf(u: Pick<Unit, 'c' | 'r' | 'size'>) { const i = this.i(u.c, u.r); return u.size === 2 ? [i, i + 1, i + this.s.cols, i + this.s.cols + 1] : [i]; }
  unitAt(i: number) { for (const u of this.s.units) if (u.size === 1 ? u.r * this.s.cols + u.c === i : this.cellsOf(u).includes(i)) return u; return undefined; }
  dist(a: number, b: number) { const { cols } = this.s; return Math.abs((a % cols) - (b % cols)) + Math.abs(Math.floor(a / cols) - Math.floor(b / cols)); }
  /** Nearest tile of a unit seen from `i`. */
  nearest(i: number, u: Unit) { return this.cellsOf(u).reduce((a, b) => (this.dist(i, b) < this.dist(i, a) ? b : a)); }
  get heroes() { return this.s.units.filter((u) => u.side === 'hero'); }
  get foes() { return this.s.units.filter((u) => u.side === 'foe'); }
  hostile(a: Unit, b: Unit) { return (a.side === 'foe') !== (b.side === 'foe'); }
  solid(i: number) { const t = this.s.t[i]; return t === 'wand' || t === 'turm'; }
  neighbours(i: number) { const { cols } = this.s, c = i % cols, r = Math.floor(i / cols); return DIRS.filter(([x, y]) => this.inside(c + x, r + y)).map(([x, y]) => this.i(c + x, r + y)); }

  enterCost(u: Unit, i: number) {
    const t = this.s.t[i];
    if (u.fly || u.p.includes('gleiter')) return 1;
    if (t === 'pfuetze') return u.swim || u.p.includes('trocken') ? 1 : 2;
    return t === 'kissen' ? 2 : 1;
  }
  canStep(u: Unit, a: number, b: number) {
    if (u.fly) return true;
    return !this.solid(b) && this.s.t[b] !== 'leer' && this.s.h[b] - this.s.h[a] <= u.jump;
  }
  canStand(u: Unit, i: number) { return !this.solid(i) && this.s.t[i] !== 'leer' && !this.unitAt(i) && u.size === 1; }
  steps(u: Unit) { return u.fx.wurzel || u.fx.schlaf ? 0 : u.loot ? 2 : u.move + (u.fx.flink ? 2 : 0); }
  /** Every tile a unit can walk to, its own included. */
  reach(u: Unit, steps = this.steps(u)): Reach {
    const start = this.i(u.c, u.r), cost = new Map([[start, 0]]), from = new Map<number, number>(), open = [start], done = new Set<number>();
    while (open.length) {
      let k = 0;
      for (let j = 1; j < open.length; j++) if (cost.get(open[j])! < cost.get(open[k])!) k = j;
      const at = open.splice(k, 1)[0], here = cost.get(at)!;
      if (done.has(at)) continue;
      done.add(at);
      for (const next of this.neighbours(at)) {
        if (!this.canStep(u, at, next)) continue;
        const w = this.unitAt(next);
        if (w && w !== u && (this.hostile(u, w) || w.side === 'ally') && !u.fly) continue;
        // Spitze Steine are walkable, but nobody takes them by accident.
        const spike = this.s.t[next] === 'spitz' && !u.fly && !u.p.includes('noppen') ? 0.01 : 0, g = here + this.enterCost(u, next) + spike;
        if (g > steps + 0.5 || g >= (cost.get(next) ?? Infinity)) continue;
        cost.set(next, g); from.set(next, at); open.push(next);
      }
    }
    for (const i of [...cost.keys()]) if (i !== start && !this.canStand(u, i)) { /* passing through only */ cost.delete(i); }
    return { cost, from };
  }
  path(reach: Reach, to: number) { const p = [to]; for (let i = to; reach.from.has(i); ) p.unshift((i = reach.from.get(i)!)); return p; }

  /** Skill with talents applied. */
  skill(u: Pick<Unit, 'tune'>, id: SkillId): Skill {
    const s = SKILLS[id], t = u.tune[id];
    if (!t) return s;
    const add = (a: number | undefined, b: number | undefined) => (a === undefined && b === undefined ? undefined : (a ?? 0) + (b ?? 0));
    return { ...s, mult: add(s.mult, t.mult), cd: Math.max(1, s.cd + (t.cd ?? 0)), push: add(s.push, t.push), pull: add(s.pull, t.pull), heal: add(s.heal, t.heal), shield: add(s.shield, t.shield), radius: add(s.radius, t.radius), range: [s.range[0], s.range[1] + (t.max ?? 0)] };
  }
  ready(u: Unit, id: SkillId) { return !(u.cd[id] > 0); }

  /** Tiles a skill may be aimed at from `at`. */
  targets(u: Unit, id: SkillId, at = this.i(u.c, u.r)): number[] {
    const k = this.skill(u, id), { s } = this, out: number[] = [];
    if (k.range[1] === 0) return [at];
    const c0 = at % s.cols, r0 = Math.floor(at / s.cols);
    if (k.shape === 'line' || k.shape === 'wave' || k.extra === 'dash') {
      for (const [x, y] of DIRS) {
        const far = k.range[1];
        for (let n = 1; n <= far; n++) {
          const c = c0 + x * n, r = r0 + y * n;
          if (!this.inside(c, r)) break;
          const i = this.i(c, r), w = this.unitAt(i), blocked = this.solid(i) && k.shape !== 'wave';
          if (k.extra === 'dash') {
            const prev = this.i(c - x, r - y);
            if (blocked || (s.t[i] === 'leer') || s.h[i] - s.h[prev] > 1) break;
            if (w && w !== u) { if (n >= k.range[0] && this.hostile(u, w)) out.push(i); break; }
          } else {
            if (blocked) break;
            if (k.extra === 'through') { if (n >= k.range[0] && s.t[i] !== 'leer' && (!w || w === u)) out.push(i); if (s.h[i] - s.h[this.i(c - x, r - y)] > 1 || w?.size === 2) break; } else out.push(i);
          }
        }
      }
      return out;
    }
    const high = k.range[1] > 1 ? s.h[at] : 0, max = k.range[1] + (high > 0 && k.range[0] > 0 && k.on !== 'friend' && !k.extra ? 1 : 0);
    for (let i = 0; i < s.t.length; i++) {
      const w = this.unitAt(i), here = w === u ? at : null, d = here === null ? this.dist(at, i) : 0;
      if (d > max || d < k.range[0]) continue;
      if (k.pull && k.range[0] > 1 && d > 0 && i % s.cols !== c0 && Math.floor(i / s.cols) !== r0) continue;
      const melee = k.range[1] === 1 && Math.abs(s.h[i] - s.h[at]) > Math.max(1, u.jump) && !u.fly;
      if (melee) continue;
      if (k.on === 'tile') { if (k.extra === 'leap' ? i !== at && !this.solid(i) && s.t[i] !== 'leer' && (!w || w === u) : true) out.push(i); continue; }
      if (s.t[i] === 'turm' && k.mult && u.side === 'hero') { out.push(i); continue; }
      if (!w) continue;
      if (w === u) { if (k.on === 'friend') out.push(at); continue; }
      if (k.on === 'foe' ? this.hostile(u, w) : k.on === 'friend' ? !this.hostile(u, w) && w.side !== 'ally' : w.side !== 'ally') { if (k.extra === 'again' && !w.acted) continue; out.push(i); }
    }
    return out;
  }

  private heading(from: number, to: number): [number, number] {
    const { cols } = this.s, dc = (to % cols) - (from % cols), dr = Math.floor(to / cols) - Math.floor(from / cols);
    if (!dc && !dr) return [0, 1];
    return Math.abs(dc) > Math.abs(dr) ? [Math.sign(dc), 0] : [0, Math.sign(dr)];
  }
  /** Tiles that a skill touches when aimed at `to`. */
  area(u: Unit, id: SkillId, to: number, at = this.i(u.c, u.r)): number[] {
    const k = this.skill(u, id), { s } = this, c = to % s.cols, r = Math.floor(to / s.cols), out: number[] = [];
    const put = (x: number, y: number) => { if (this.inside(x, y)) out.push(this.i(x, y)); };
    if (k.shape === 'one') return [to];
    if (k.shape === 'cross') { put(c, r); for (const [x, y] of DIRS) put(c + x, r + y); return out; }
    if (k.shape === 'square') { for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) put(c + x, r + y); return out; }
    if (k.shape === 'ring') { for (let i = 0; i < s.t.length; i++) if (i !== at && this.dist(i, at) <= k.radius! + (k.radius === 1 && Math.abs((i % s.cols) - (at % s.cols)) === 1 && Math.abs(Math.floor(i / s.cols) - Math.floor(at / s.cols)) === 1 ? 1 : 0)) out.push(i); return out; }
    const [x, y] = this.heading(at, to), c0 = at % s.cols, r0 = Math.floor(at / s.cols), far = k.extra === 'through' ? this.dist(at, to) : k.range[1];
    for (let n = 1; n <= far; n++) {
      const cc = c0 + x * n, rr = r0 + y * n;
      if (!this.inside(cc, rr) || (k.shape === 'line' && this.solid(this.i(cc, rr)))) break;
      put(cc, rr);
      if (k.shape === 'wave') { put(cc + y, rr + x); put(cc - y, rr - x); }
    }
    return out;
  }

  /** Where the attacker stands counts, so the preview can ask for tiles it has not walked to yet. */
  damage(a: Unit, b: Unit, k: Skill, at = this.i(a.c, a.r), scale = 1): number {
    const { s } = this, i = this.nearest(at, b), magic = k.kind === 'magie', pierce = k.kind === 'spitz';
    let bonus = 0;
    const dh = s.h[at] - s.h[i];
    if (dh > 0) bonus += a.p.includes('hoch') ? 0.5 : 0.25; else if (dh < 0) bonus -= 0.25;
    if (this.pincer(a, b, at)) bonus += a.p.includes('zange') ? 0.5 : 0.25;
    if (s.t[i] === 'kissen') bonus -= 0.3;
    if (a.fx.mut) bonus += 0.3;
    if (a.fx.schwach) bonus -= 0.3;
    if (k.kind === 'strom' && this.wet(b)) bonus += 0.5;
    if (b.fx.schlaf) bonus += 0.25;
    if (a.p.includes('wut') && a.hp * 2 < a.max) bonus += 0.3;
    if (b.side === 'hero' && this.neighbours(i).some((n) => { const f = this.unitAt(n); return f && f !== b && f.side === 'hero' && f.p.includes('aura'); })) bonus -= 0.2;
    let raw = Math.max(1, (a.atk * (k.mult ?? 0) - (pierce ? 0 : this.armour(b) * (magic ? 0.5 : 1))) * Math.max(0.25, 1 + bonus)) * scale;
    if (this.plugged(b)) raw *= 0.25;
    return Math.max(1, Math.round(raw));
  }
  armour(b: Unit) { return b.kind === 'tacker' && b.n < 0 ? 0 : b.def; }
  plugged(b: Unit) { return b.kind === 'sauger' && this.s.units.some((u) => u.kind === 'stecker'); }
  wet(b: Unit) { return !!b.fx.nass || this.cellsOf(b).some((i) => this.s.t[i] === 'pfuetze'); }
  /** The friend who stands right on the other side. */
  pincer(a: Unit, b: Unit, at: number): Unit | null {
    const i = this.nearest(at, b), { cols } = this.s;
    if (this.dist(at, i) !== 1) return null;
    const [x, y] = this.heading(at, i), c = (i % cols) + x * b.size, r = Math.floor(i / cols) + y * b.size;
    if (!this.inside(c, r)) return null;
    const f = this.unitAt(this.i(c, r));
    return f && f !== a && f !== b && !this.hostile(a, f) && f.side !== 'ally' && !f.fx.schlaf ? f : null;
  }

  /* ------------------------------------------------------------ actions */
  private emit(e: Ev) { if (!this.quiet) this.events.push(e); }
  /** A copy to try things on. */
  clone() { const b = Object.create(Battle.prototype) as Battle; Object.assign(b, { setup: this.setup, m: this.m, hard: this.hard, s: copyState(this.s), events: [], quiet: false }); return b; }

  move(u: Unit, to: number, reach = this.reach(u)): boolean {
    if (u.moved || !reach.cost.has(to)) return false;
    const path = this.path(reach, to);
    u.moved = true;
    this.walk(u, path);
    return true;
  }
  private walk(u: Unit, path: number[]) {
    const { s } = this;
    if (path.length < 2) return;
    this.emit({ t: 'walk', id: u.id, path });
    const last = path[path.length - 1], [x, y] = this.heading(path[path.length - 2], last);
    u.face = DIRS.findIndex((d) => d[0] === x && d[1] === y);
    u.c = last % s.cols; u.r = Math.floor(last / s.cols);
    for (const i of path.slice(1)) if (!u.fly && s.t[i] === 'spitz' && !u.p.includes('noppen') && u.hp > 0) this.spike(u);
    if (u.hp > 0) this.arrive(u, path);
  }
  private spike(u: Unit) { this.lose(u, this.rough, 'spike'); }
  /** Damage of bumps, bricks and falling things. It grows with the mission. */
  get rough() { return 3 + Math.round(this.m.level * 0.7); }
  private arrive(u: Unit, path: number[] = [this.i(u.c, u.r)]) {
    const { s } = this, at = this.i(u.c, u.r);
    if (s.t[at] === 'pfuetze' && !u.fly && !u.swim && !u.p.includes('trocken')) this.setFx(u, 'nass', 2);
    for (const i of path) {
      const it = s.item[i];
      if (!it || (u.side !== 'hero' && !(u.mode === 'dieb' && it !== 'keks' && it !== 'knopf' && !u.loot))) continue;
      s.item[i] = null;
      if (u.side === 'foe') { u.loot = it; this.emit({ t: 'steal', id: u.id, at: i }); continue; }
      s.got[it]++;
      this.emit({ t: 'pick', id: u.id, item: it, at: i });
      if (it === 'keks') this.mend(u, Math.round(u.max * 0.35));
    }
    if (u.side === 'hero' && s.captive && this.dist(at, s.captive.at) === 1) this.release();
    this.judge();
  }
  private release() {
    const { s } = this, { at, id, level } = s.captive!, mine = this.setup.squad.find((x) => x.id === id);
    s.captive = null; s.t[at] = 'boden';
    const h = heroUnit(mine ?? { id, level, xp: 0, talents: [], patches: [] }, s.nextId++, at % s.cols, Math.floor(at / s.cols));
    s.units.push(h);
    this.emit({ t: 'free', id: h.id }); this.emit({ t: 'spawn', unit: copyUnit(h) }); this.emit({ t: 'tile', at, tile: 'boden' });
  }

  private setFx(u: Unit, fx: Fx, n: number) {
    if (u.hp <= 0) return;
    if (u.p.includes('wach') && (fx === 'wurzel' || fx === 'schlaf')) return;
    if (fx === 'nass' && u.p.includes('trocken')) return;
    // Bosses only blink.
    if (u.boss && fx === 'schlaf') { fx = 'schwach'; n = 1; }
    if (u.kind === 'stecker' || u.side === 'ally') return;
    if ((u.fx[fx] ?? 0) >= n) return;
    u.fx[fx] = n; this.emit({ t: 'fx', id: u.id, fx, on: true });
  }
  private mend(u: Unit, n: number) { const add = Math.min(n, u.max - u.hp); if (add <= 0) return 0; u.hp += add; this.emit({ t: 'heal', id: u.id, n: add, hp: u.hp }); return add; }

  /** Takes watte away. Returns true when that was the last of it. */
  private lose(u: Unit, n: number, how: 'hit' | 'bump' | 'fall' | 'spike', by?: Unit): boolean {
    if (u.hp <= 0) return false;
    if (u.shield > 0) { const k = Math.min(u.shield, n); u.shield -= k; n -= k; if (!n) { this.emit({ t: 'hurt', id: u.id, n: 0, hp: u.hp, how: 'block', by: by?.id }); return false; } }
    const taken = Math.min(n, u.hp);
    u.hp -= taken;
    this.emit({ t: 'hurt', id: u.id, n, hp: u.hp, how, by: by?.id });
    if (u.fx.schlaf) { delete u.fx.schlaf; this.emit({ t: 'fx', id: u.id, fx: 'schlaf', on: false }); }
    if (u.mode === 'wache') u.mode = 'jagd';
    if (u.hp > 0) return false;
    this.out(u, by);
    return true;
  }
  private out(u: Unit, by?: Unit) {
    const { s } = this, at = this.i(u.c, u.r);
    s.units = s.units.filter((x) => x !== u);
    this.emit({ t: 'ko', id: u.id });
    if (u.loot) { const free = s.item[at] || s.t[at] === 'leer' ? this.spot(at) : at; if (free !== null) { s.item[free] = u.loot; this.emit({ t: 'drop', item: u.loot, at: free }); } }
    if (u.side === 'hero') { s.downs.push(u.kind as HeroId); return this.judge(); }
    if (u.side === 'foe') {
      s.ko++;
      if (by?.side === 'hero') {
        const d = FOES[u.kind as FoeId];
        if (u.kind !== 'stecker') this.learn(by, 15 * (d.xp ?? 1) * clamp(1 + (u.level - by.level) * 0.3, 0.1, 2));
        if (by.p.includes('mampf')) this.mend(by, Math.round(by.max * 0.2));
      }
      if (u.kind === 'brocken') for (let k = 0; k < 2; k++) { const i = this.spot(at); if (i !== null) this.spawn(['wollmaus', 'jagd', u.level - this.m.level - (this.hard ? 2 : 0)], i); }
      if (u.kind === 'stecker') { const v = s.units.find((x) => x.kind === 'sauger'); if (v) { v.n = -2; s.omens = s.omens.filter((o) => o.by !== v.id); this.emit({ t: 'omen', list: s.omens }); this.emit({ t: 'plug', id: v.id }); } }
    }
    this.judge();
  }
  private spawn(p: Placement, i: number) { const u = this.enter(p, i); this.emit({ t: 'spawn', unit: copyUnit(u) }); return u; }
  /** Nearest free tile. */
  spot(at: number, ok: (i: number) => boolean = () => true): number | null {
    let best: number | null = null, d = Infinity;
    for (let i = 0; i < this.s.t.length; i++) if (!this.solid(i) && this.s.t[i] !== 'leer' && !this.unitAt(i) && ok(i)) { const e = this.dist(at, i) + this.s.h[i] * 0.4 + (this.s.t[i] === 'spitz' ? 1.5 : 0); if (e < d) { d = e; best = i; } }
    return best;
  }

  private learn(u: Unit, n: number) {
    if (u.side !== 'hero' || u.level >= MAX_LEVEL || u.hp <= 0 || this.setup.riddle) return;
    n = Math.round(n * (u.p.includes('klug') ? 1.3 : 1));
    if (n <= 0) return;
    u.xp += n; this.emit({ t: 'xp', id: u.id, n });
    while (u.xp >= xpFor(u.level) && u.level < MAX_LEVEL) {
      u.xp -= xpFor(u.level); u.level++;
      const f = figures(u.kind as HeroId, u.level, u.talents, u.patches, this.setup.gifts), more = f.max - u.max;
      Object.assign(u, { max: f.max, atk: f.atk, def: f.def, skills: f.skills, hp: Math.min(f.max, u.hp + more + Math.round(f.max * 0.15)) });
      this.emit({ t: 'level', id: u.id, level: u.level });
    }
  }

  /** Slides a unit up to `n` tiles. It stops at walls, edges and others, and that hurts. */
  private shove(u: Unit, x: number, y: number, n: number, by?: Unit, bump = true) {
    if (u.p.includes('stark') || u.size === 2 || u.side === 'ally' || u.hp <= 0 || (!x && !y)) return;
    const { s } = this, start = this.i(u.c, u.r);
    let at = start, stop: 'free' | 'bump' | 'fall' = 'free', other: Unit | undefined, wall = false, drop = 0;
    for (let k = 0; k < n; k++) {
      const c = (at % s.cols) + x, r = Math.floor(at / s.cols) + y;
      if (!this.inside(c, r)) { stop = 'bump'; wall = true; break; }
      const next = this.i(c, r); other = this.unitAt(next);
      if (other || this.solid(next) || s.h[next] > s.h[at]) { stop = 'bump'; wall = !other; break; }
      drop += s.h[at] - s.h[next];
      at = next;
      if (s.t[at] === 'leer' && !u.fly) { stop = 'fall'; break; }
      if (s.t[at] === 'spitz' && !u.fly) break;
    }
    if (s.t[at] === 'leer' && u.fly) { while (s.t[at] === 'leer') at = this.i((at % s.cols) - x, Math.floor(at / s.cols) - y); }
    if (at !== start || stop === 'bump') this.emit({ t: 'slide', id: u.id, from: start, to: at, stop });
    u.c = at % s.cols; u.r = Math.floor(at / s.cols);
    if (stop === 'fall') {
      if (u.side === 'foe') { this.lose(u, 999, 'fall', by); return; }
      const back = this.spot(start) ?? start;
      u.c = back % s.cols; u.r = Math.floor(back / s.cols);
      this.emit({ t: 'back', id: u.id, at: back });
      this.lose(u, Math.round(this.rough * 1.6), 'fall', by);
      return;
    }
    if (stop === 'bump' && bump) { this.lose(u, this.rough, 'bump', by); if (other && !wall && by && this.hostile(by, other)) this.lose(other, this.rough, 'bump', by); else if (other && !by) this.lose(other, this.rough, 'bump'); }
    if (u.hp > 0 && drop) this.lose(u, Math.round(this.rough * 0.7) * drop, 'fall', by);
    if (u.hp > 0 && at !== start && s.t[at] === 'spitz' && !u.fly && !u.p.includes('noppen')) this.lose(u, this.rough, 'spike', by);
    if (u.hp > 0 && at !== start) this.arrive(u);
  }

  /** Uses a skill. Everything it causes is worked out at once; the picture catches up through `events`. */
  act(u: Unit, id: SkillId, to: number): boolean {
    const { s } = this;
    if (u.acted || !this.ready(u, id) || !u.skills.includes(id) || !this.targets(u, id).includes(to)) return false;
    const k = this.skill(u, id), at = this.i(u.c, u.r), cells = this.area(u, id, to), ko = s.ko, basic = id === u.skills[0];
    const [fx, fy] = this.heading(at, to);
    if (to !== at) u.face = DIRS.findIndex((d) => d[0] === fx && d[1] === fy);
    u.acted = true; u.moved = true;
    if (k.cd) u.cd[id] = k.cd;
    const count = this.dist(at, to);
    this.emit({ t: 'act', id: u.id, skill: id, at: to, cells });
    let scale = 1;
    if (k.extra === 'dash') { const stop = this.i((to % s.cols) - fx, Math.floor(to / s.cols) - fy); scale = 1 + (count - 1) * 0.2; if (stop !== at) { u.c = stop % s.cols; u.r = Math.floor(stop / s.cols); this.emit({ t: 'walk', id: u.id, path: this.straight(at, stop), sled: true }); } }
    if (k.extra === 'leap') { u.c = to % s.cols; u.r = Math.floor(to / s.cols); this.emit({ t: 'leap', id: u.id, to }); }

    const hit = new Set<Unit>();
    for (const i of cells) { const w = this.unitAt(i); if (w && (w !== u || k.on === 'friend')) hit.add(w); }
    const self = k.on === 'self' || k.extra === 'cure';
    if (self && (k.heal || k.shield)) hit.add(u);
    // Far ones first when pushing, near ones first when pulling, so nobody blocks the way.
    const list = [...hit].sort((a, b) => (this.dist(at, this.i(a.c, a.r)) - this.dist(at, this.i(b.c, b.r))) * (k.push ? -1 : 1));
    if (k.mult && u.side === 'hero') for (const i of cells) if (s.t[i] === 'turm') this.topple(i, ...this.heading(at, i), u);
    if (k.extra === 'puddle') for (const i of cells) if (s.t[i] === 'boden' && !s.h[i]) { s.t[i] = 'pfuetze'; this.emit({ t: 'tile', at: i, tile: 'pfuetze' }); }
    let useful = false, struck = false;
    const here = this.i(u.c, u.r);
    for (const w of list) {
      if (w.hp <= 0 || !s.units.includes(w)) continue;
      const enemy = this.hostile(u, w), mate = enemy && k.mult && u.side === 'hero' ? this.pincer(u, w, here) : null;
      if (mate) this.warm(u, mate, 2); else if (!enemy && w !== u && w.side === 'hero' && u.side === 'hero' && (k.shield || k.extra === 'again' || (k.heal && w.hp < w.max) || (k.fx && k.on === 'friend'))) this.warm(u, w, 2);
      if (enemy && k.mult) {
        const wet = k.kind === 'strom' && k.shape === 'line' && this.wet(w);
        this.learn(u, 5 * clamp(1 + (w.level - u.level) * 0.3, 0.1, 1.6)); struck = true;
        const gone = this.lose(w, this.damage(u, w, k, k.extra === 'through' ? at : here, scale), 'hit', u);
        if (!gone && wet) this.setFx(w, 'schlaf', 1);
        const bond = mate && basic ? this.bond(u, mate) : 0;
        if (!gone && mate && bond) { this.emit({ t: 'duo', id: mate.id, by: u.id }); this.emit({ t: 'act', id: mate.id, skill: mate.skills[0], at: spotOf(this, w), cells: [spotOf(this, w)] }); this.lose(w, this.damage(mate, w, SKILLS.tatze, this.i(mate.c, mate.r), DUO[bond]), 'hit', mate); }
      }
      if (!enemy && w.side !== 'ally') {
        if (k.heal) { const n = this.mend(w, Math.round(u.atk * k.heal)); if (n) useful = true; if (u.p.includes('verarzten') && id === 'flicken') this.guard(w, Math.round(u.atk * 0.6)); }
        if (k.shield) { this.guard(w, Math.round(u.atk * k.shield)); useful = true; }
        if (k.extra === 'cure') for (const f of ['wurzel', 'schlaf', 'nass', 'schwach'] as Fx[]) if (w.fx[f]) { delete w.fx[f]; this.emit({ t: 'fx', id: w.id, fx: f, on: false }); }
        if (k.extra === 'again' && w !== u) { w.acted = false; w.moved = false; useful = true; this.emit({ t: 'again', id: w.id }); }
      }
      if (w.hp > 0 && k.fx && (enemy ? true : k.on === 'friend' || k.on === 'any')) for (const [f, n] of Object.entries(k.fx) as [Fx, number][]) { this.setFx(w, f, n); if (f === 'spott') w.taunt = u.id; if (!k.mult) useful = true; }
      if (w.hp > 0 && (enemy || k.on === 'any')) {
        const src = k.shape === 'cross' && k.extra !== 'leap' ? to : here, i = this.i(w.c, w.r);
        if (k.push) this.shove(w, ...(k.shape === 'wave' ? [fx, fy] as [number, number] : this.heading(src, i)), k.push, u);
        if (k.pull) { const [x, y] = this.heading(i, here), n = Math.min(k.pull, (x ? Math.abs((i % s.cols) - (here % s.cols)) : Math.abs(Math.floor(i / s.cols) - Math.floor(here / s.cols))) - 1); if (n > 0) this.shove(w, x, y, n, u, false); }
      }
    }
    if (k.extra === 'through') { u.c = to % s.cols; u.r = Math.floor(to / s.cols); this.emit({ t: 'walk', id: u.id, path: this.straight(at, to), sled: true }); }
    if (u.hp > 0 && (k.extra === 'through' || k.extra === 'leap' || k.extra === 'dash')) { if (s.t[this.i(u.c, u.r)] === 'spitz' && !u.p.includes('noppen')) this.spike(u); if (u.hp > 0) this.arrive(u); }
    if (k.selfFx) for (const [f, n] of Object.entries(k.selfFx) as [Fx, number][]) this.setFx(u, f, n);
    if (useful && !struck) this.learn(u, 8 * clamp(1 + (this.m.level - u.level) * 0.3, 0.1, 1.6));
    if (basic) for (const w of list) this.counter(w, u);
    if (u.p.includes('weiter') && s.ko > ko && u.hp > 0) { u.moved = false; this.emit({ t: 'again', id: u.id }); }
    this.judge();
    return true;
  }
  bond(a: Unit, b: Unit) { return this.setup.bonds?.[pairOf(a.kind, b.kind)] ?? 0; }
  private warm(a: Unit, b: Unit, n: number) { const p = pairOf(a.kind, b.kind); this.s.near[p] = Math.min(MOST, (this.s.near[p] ?? 0) + n); }
  private guard(u: Unit, n: number) { if (n <= u.shield) return; u.shield = n; this.emit({ t: 'shield', id: u.id, n }); }
  private straight(a: number, b: number) { const [x, y] = this.heading(a, b), { cols } = this.s, out = [a]; for (let i = a, k = 0; i !== b && k < 20; k++) out.push((i += x + y * cols)); return out; }
  /** Only plain attacks are answered, never skills. */
  private counter(w: Unit, u: Unit) {
    if (w.hp <= 0 || u.hp <= 0 || w.fx.schlaf || !this.hostile(w, u) || !w.skills.length || w.boss) return;
    const id = w.skills[0], k = this.skill(w, id), at = this.i(w.c, w.r);
    if (w.side === 'ally' || !this.targets(w, id).includes(this.i(u.c, u.r))) return;
    const near = this.dist(at, this.i(u.c, u.r)) === 1;
    this.emit({ t: 'act', id: w.id, skill: id, at: this.i(u.c, u.r), cells: [this.i(u.c, u.r)] });
    this.lose(u, this.damage(w, u, k, at, w.p.includes('konter') ? 1 : 0.5), 'hit', w);
    if (near && w.p.includes('dornen') && u.hp > 0) this.lose(u, this.rough, 'spike', w);
  }
  private topple(i: number, x: number, y: number, by?: Unit) {
    const { s } = this, cells: number[] = [];
    s.t[i] = 'boden';
    for (let n = 1; n <= 2; n++) { const c = (i % s.cols) + x * n, r = Math.floor(i / s.cols) + y * n; if (!this.inside(c, r) || s.t[this.i(c, r)] === 'wand') break; cells.push(this.i(c, r)); }
    this.emit({ t: 'topple', at: i, cells });
    for (const j of cells) {
      const w = this.unitAt(j);
      if (w) this.lose(w, 10 + Math.round(this.m.level * 2.4), 'hit', by);
      if (s.t[j] === 'turm') this.topple(j, x, y, by);
      else if (s.t[j] === 'boden' && !s.h[j] && !s.item[j]) { s.t[j] = 'spitz'; this.emit({ t: 'tile', at: j, tile: 'spitz' }); }
    }
  }
  /** A hero is done for this round. */
  rest(u: Unit) { u.moved = true; u.acted = true; }
  get idle() { return this.heroes.filter((u) => !u.acted && !(u.fx.schlaf)); }

  /* ------------------------------------------------------ whole rounds */
  /** Everything between two hero phases. `think` decides for each foe. */
  endPhase(think: (b: Battle, u: Unit) => void) {
    const { s } = this;
    if (s.phase !== 'hero') return;
    this.fade('hero');
    if (this.ended) return;
    this.roll();
    if (this.ended) return;
    s.phase = 'foe'; this.emit({ t: 'round', n: s.round, phase: 'foe' });
    this.open('foe');
    for (const o of s.omens.filter((q) => q.kind === 'pfote')) this.strike(o);
    for (const u of this.foes) {
      if (this.ended) return;
      if (u.hp <= 0 || !s.units.includes(u)) continue;
      if (u.fx.schlaf) continue;
      think(this, u);
    }
    if (this.ended) return;
    this.fade('foe');
    this.waves();
    if (this.m.cat && s.round % 2 === 1) this.paw();
    if (this.m.goal.t === 'halten' && s.round >= this.m.goal.rounds) { this.finish(true); return; }
    s.round++; s.phase = 'hero';
    this.emit({ t: 'round', n: s.round, phase: 'hero' });
    this.open('hero'); this.judge();
  }
  private open(side: Side) {
    for (const u of this.s.units.filter((x) => x.side === side)) {
      u.moved = u.acted = false;
      for (const k of Object.keys(u.cd)) if (--u.cd[k] <= 0) delete u.cd[k];
      if (u.p.includes('regen')) this.mend(u, 2 + Math.round(u.level * 0.6));
      if (u.fx.schlaf && side === 'hero') u.acted = u.moved = true;
    }
  }
  private fade(side: Side) {
    for (const u of this.s.units.filter((x) => x.side === side)) for (const f of Object.keys(u.fx) as Fx[]) if (--u.fx[f]! <= 0) { delete u.fx[f]; this.emit({ t: 'fx', id: u.id, fx: f, on: false }); }
  }
  /** What arrives at the end of round `n`. */
  arrivals(n: number): { foe: Placement; at: number }[] {
    return (this.m.waves ?? []).flatMap((w) => (n === w.round || (w.every && n > w.round && n <= (w.until ?? 99) && (n - w.round) % w.every === 0) ? w.foes.map((foe, k) => ({ foe, at: this.i(...w.at[k % w.at.length]) })) : []));
  }
  private waves() {
    if (this.foes.length > 9) return;
    for (const { foe, at } of this.arrivals(this.s.round)) { const i = this.canLand(at) ? at : this.spot(at); if (i !== null) this.spawn(foe, i); }
  }
  private canLand(i: number) { return !this.solid(i) && this.s.t[i] !== 'leer' && !this.unitAt(i); }
  /** The train rolls two tiles unless something is in the way. */
  private roll() {
    const { track } = this.m, z = this.s.units.find((u) => u.kind === 'zug'), { s } = this;
    if (!track || !z) return;
    const path = [this.i(z.c, z.r)];
    for (let k = 0; k < 2 && s.step < track.length - 1; k++) {
      const [c, r] = track[s.step + 1], i = this.i(c, r);
      if (this.unitAt(i) || this.solid(i)) break;
      s.step++; path.push(i);
    }
    if (path.length < 2) return;
    this.emit({ t: 'walk', id: z.id, path, sled: true });
    const last = path[path.length - 1], [x, y] = this.heading(path[path.length - 2], last);
    z.face = DIRS.findIndex((d) => d[0] === x && d[1] === y); z.c = last % s.cols; z.r = Math.floor(last / s.cols);
    if (s.step >= track.length - 1) this.finish(true);
  }

  /* -------------------------------------------------- announced attacks */
  announce(o: Omen) { this.s.omens.push(o); this.emit({ t: 'omen', list: [...this.s.omens] }); }
  /** An announced attack comes down on whoever is still there. */
  strike(o: Omen) {
    const { s } = this, by = this.unit(o.by);
    s.omens = s.omens.filter((x) => x !== o);
    this.emit({ t: 'omen', list: [...s.omens] });
    this.emit({ t: 'strike', omen: o });
    const cat = o.kind === 'pfote', fake = { atk: o.atk, p: [], fx: {}, side: cat ? 'foe' : 'foe', size: 1 } as unknown as Unit;
    if (o.kind === 'sog' && by) for (const h of [...this.heroes].sort((a, b) => this.dist(o.from, this.i(a.c, a.r)) - this.dist(o.from, this.i(b.c, b.r)))) {
      const i = this.i(h.c, h.r), near = this.nearest(i, by);
      this.shove(h, ...this.heading(i, near), Math.max(0, Math.min(3, this.dist(i, near) - 1)), undefined, false);
    }
    const hit = new Set(o.cells.map((i) => this.unitAt(i)).filter((u): u is Unit => !!u));
    let any = 0;
    for (const w of hit) {
      if (w.hp <= 0 || (!cat && w.side === 'foe')) continue;
      any++;
      const i = this.nearest(o.from, w), dmg = Math.max(2, Math.round((o.atk * o.mult - w.def * 0.7) * (s.t[i] === 'kissen' ? 0.7 : 1) * (w.boss ? 0.5 : 1)));
      this.lose(w, dmg, 'hit', by ?? fake);
      if (o.push && w.hp > 0) this.shove(w, ...(o.dir !== undefined ? DIRS[o.dir] : this.heading(o.from, i)), o.push);
    }
    if (o.kind === 'arm') for (const i of o.cells) if (s.t[i] === 'boden' && !s.h[i] && this.rand(i) < 0.18) { s.t[i] = 'pfuetze'; this.emit({ t: 'tile', at: i, tile: 'pfuetze' }); }
    return any;
  }
  rand(n: number) { const r = new Rng((this.s.seed + this.s.round * 7919 + n * 104729) >>> 0); r.next(); return r.next(); }
  private paw() {
    const { s } = this, h = this.heroes;
    if (!h.length) return;
    const t = h[Math.floor(this.rand(1) * h.length)], foe = this.foes[Math.floor(this.rand(2) * this.foes.length)];
    for (const u of [t, foe]) if (u) {
      const c = clamp(u.c, 1, s.cols - 2), r = clamp(u.r, 1, s.rows - 2), cells: number[] = [];
      for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) if (s.t[this.i(c + x, r + y)] !== 'leer') cells.push(this.i(c + x, r + y));
      this.announce({ cells, mult: 1.5, atk: 8 + this.m.level * 1.5, push: 1, from: this.i(c, r), by: 0, kind: 'pfote' });
    }
  }
  /** Used by the minds of the bosses. */
  summon(kind: FoeId, near: number, n: number, most: number) { for (let k = 0; k < n && this.foes.length < most; k++) { const i = this.spot(near); if (i !== null) this.spawn([kind, 'jagd', -1], i); } }
  plugIn(near: number) {
    const heroes = this.heroes, far = this.spot(near, (i) => this.dist(near, i) >= 5 && heroes.every((h) => this.dist(i, this.i(h.c, h.r)) >= 3)) ?? this.spot(near, (i) => this.dist(near, i) >= 4);
    if (far !== null) this.spawn(['stecker', 'fest'], far);
  }
  devour(u: Unit, prey: Unit) { this.s.units = this.s.units.filter((x) => x !== prey); this.emit({ t: 'eat', id: u.id, prey: prey.id }); this.mend(u, Math.round(u.max * 0.09)); }
  /** Straight charge of the stapler. */
  charge(u: Unit, o: Omen) {
    const { s } = this, at = this.i(u.c, u.r), hits = this.strike(o);
    let to = at;
    for (const i of o.cells) if (!this.unitAt(i)) to = i;
    if (to !== at && u.hp > 0) { u.c = to % s.cols; u.r = Math.floor(to / s.cols); this.emit({ t: 'walk', id: u.id, path: this.straight(at, to), sled: true }); }
    if (!hits) { u.n = -1; this.emit({ t: 'jam', id: u.id }); }
  }
  /** A thief with loot leaves the map. */
  slip(u: Unit) { this.s.units = this.s.units.filter((x) => x !== u); this.emit({ t: 'gone', id: u.id }); this.judge(); }

  /* ------------------------------------------------------- won or lost */
  get ended() { return this.s.phase === 'won' || this.s.phase === 'lost'; }
  private finish(won: boolean) { if (this.ended) return; this.s.phase = won ? 'won' : 'lost'; this.s.omens = []; this.emit({ t: 'end', won }); }
  /** Progress towards the goal: done, needed. */
  tally(): [number, number] {
    const { s, m } = this, g = m.goal;
    switch (g.t) {
      case 'alle': { const later = (m.waves ?? []).reduce((n, w) => n + (w.every ? 0 : w.round >= s.round ? w.foes.length : 0), 0); return [s.ko, s.ko + this.foes.length + later]; }
      case 'boss': { const b = s.units.find((u) => u.kind === g.kind); return [b ? 0 : 1, 1]; }
      case 'ausgang': return [this.heroes.filter((u) => s.t[this.i(u.c, u.r)] === 'ziel').length, Math.min(g.n, Math.max(1, this.heroes.length))];
      case 'halten': return [s.round - 1, g.rounds];
      case 'sammeln': return [s.got[g.item], g.n];
      case 'schalter': { const all = s.t.flatMap((t, i) => (t === 'schalter' ? [i] : [])); return [all.filter((i) => this.unitAt(i)?.side === 'hero').length, all.length]; }
      case 'zug': return [s.step, m.track!.length - 1];
    }
  }
  private judge() {
    const { s, m } = this, g = m.goal;
    if (this.ended) return;
    if (!this.heroes.length) return this.finish(false);
    if (m.ally && !s.units.some((u) => u.side === 'ally')) return this.finish(false);
    const [a, b] = this.tally();
    if (g.t === 'alle' ? !this.foes.length && a >= b && !s.captive : g.t === 'halten' ? false : a >= b) return this.finish(true);
    if (g.t === 'sammeln' && s.got[g.item] + s.item.filter((x) => x === g.item).length + this.foes.filter((u) => u.loot === g.item).length < g.n) this.finish(false);
  }

  /** What an action would do, worked out on a copy. */
  preview(u: Unit, id: SkillId, to: number, from = this.i(u.c, u.r)) {
    const b = this.clone(), v = b.unit(u.id)!;
    v.c = from % b.s.cols; v.r = Math.floor(from / b.s.cols);
    b.act(v, id, to);
    return { after: b, events: b.events };
  }
}

/** Stars for a finished battle: won, nobody out, in time. */
export const stars = (b: Battle): [boolean, boolean, boolean] => { const won = b.s.phase === 'won'; return [won, won && !b.s.downs.length, won && b.s.round <= b.m.par]; };
export const recruit = (id: HeroId, level = 1): Recruit => ({ id, level, xp: 0, talents: [], patches: [] });
export { isFoe, isHero };
