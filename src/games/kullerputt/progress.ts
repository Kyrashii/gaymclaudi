import { Rng } from '@kit/math';
import type { Save } from '@kit/save';
import { ALL, HOLES, WORLDS, parse, type HoleId } from './sim/holes';
import type { WorldId } from './sim/course';
import type { SkinId } from './view/balls';

/** A hole, or its mirror image. */
export type Key = HoleId | `m:${HoleId}`;
export type TrailId = 'keine' | 'blueten' | 'blasen' | 'regenbogen' | 'sternenstaub' | 'glut' | 'schnee' | 'konfetti';
export interface Totals { strokes: number; aces: number; holes: number; lost: number; bumps: number; daily: number }
export interface Data {
  best: Partial<Record<Key, number>>; coins: Partial<Record<Key, number>>;
  buttons: number; skins: SkinId[]; skin: SkinId; trails: TrailId[]; trail: TrailId;
  totals: Totals; run: number; daily: { day: string; strokes: number; paid: boolean }; seen: boolean; last: Key;
}
export const FRESH: Data = {
  best: {}, coins: {}, buttons: 0, skins: ['kuller'], skin: 'kuller', trails: ['keine'], trail: 'keine',
  totals: { strokes: 0, aces: 0, holes: 0, lost: 0, bumps: 0, daily: 0 }, run: 0, daily: { day: '', strokes: 0, paid: false }, seen: false, last: 'wiese/0',
};

export const WORLD_NAMES: Record<WorldId, string> = { wiese: 'Kleewiese', zucker: 'Zuckerstadt', lagune: 'Kokosbucht', spuk: 'Spukwinkel', frost: 'Frostgipfel', sterne: 'Sternenhafen', spiel: 'Spielzimmer' };
export const NEED: Record<WorldId, number> = { wiese: 0, zucker: 9, lagune: 21, spuk: 35, frost: 50, sterne: 66, spiel: 84 };
export const TRAILS: Record<TrailId, { name: string; colors: string[] }> = {
  keine: { name: 'Nur Staub', colors: [] }, blueten: { name: 'Blüten', colors: ['#ffb0cf', '#ffffff', '#ff8fb3'] }, blasen: { name: 'Seifenblasen', colors: ['#bff0ff', '#ffffff', '#8fd8ff'] },
  regenbogen: { name: 'Regenbogen', colors: ['#ff6f7f', '#ffb04c', '#ffe45c', '#7fdc7a', '#6fb8ff', '#b68bff'] }, sternenstaub: { name: 'Sternenstaub', colors: ['#ffe27a', '#fff6c4', '#ffc14f'] },
  glut: { name: 'Glut', colors: ['#ffdc5c', '#ff8f35', '#ff5a3c'] }, schnee: { name: 'Schnee', colors: ['#ffffff', '#d5ecff'] }, konfetti: { name: 'Konfetti', colors: ['#ff7fa5', '#7fd8c4', '#ffd45e', '#a98bff'] },
};
export const TRAIL_PRICE = 15;

export const keyOf = (id: HoleId, mirror: boolean): Key => (mirror ? `m:${id}` : id);
export const unkey = (k: Key) => { const mirror = k.startsWith('m:'), id = (mirror ? k.slice(2) : k) as HoleId; return { id, mirror, ...parse(id) }; };
export const starsFor = (par: number, strokes: number) => (strokes <= par ? 3 : strokes === par + 1 ? 2 : 1);
export function verdict(par: number, strokes: number) {
  const d = strokes - par;
  return strokes === 1 ? 'Ein Ass!' : d <= -2 ? 'Adlerauge!' : d === -1 ? 'Birdie!' : d === 0 ? 'Par, prima!' : d === 1 ? 'Knapp drüber' : d <= 3 ? 'Geschafft!' : 'Endlich drin!';
}

interface Goal { skin: SkinId; text: string; goal: number; read(p: Progress): number }
const world = (w: WorldId): Pick<Goal, 'text' | 'goal' | 'read'> => ({ text: `Alle Bahnen: ${WORLD_NAMES[w]}`, goal: 9, read: (p) => p.finished(w, false) });
export const GOALS: Goal[] = [
  { skin: 'hase', ...world('wiese') }, { skin: 'donut', ...world('zucker') }, { skin: 'kokos', ...world('lagune') }, { skin: 'geist', ...world('spuk') }, { skin: 'pinguin', ...world('frost') }, { skin: 'saturn', ...world('sterne') },
  { skin: 'frosch', text: '10-mal danebenfallen', goal: 10, read: (p) => p.data.totals.lost },
  { skin: 'biene', text: '5 Asse schlagen', goal: 5, read: (p) => p.data.totals.aces },
  { skin: 'roboter', text: '30 Asse schlagen', goal: 30, read: (p) => p.data.totals.aces },
  { skin: 'einhorn', text: '5 Tagesrunden spielen', goal: 5, read: (p) => p.data.totals.daily },
  { skin: 'drache', text: '12 Bahnen im Dauerlauf', goal: 12, read: (p) => p.data.run },
  { skin: 'gold', text: '150 Sterne sammeln', goal: 150, read: (p) => p.stars() },
];
/** Come out of the gumball machine. */
export const MACHINE: SkinId[] = ['kueken', 'ferkel', 'katze', 'panda', 'fuchs', 'igel', 'koala', 'erdbeere', 'orange', 'kuerbis', 'keks', 'schnee', 'mond'];

export interface Gain { key: Key; strokes: number; par: number; stars: number; first: boolean; record: boolean; buttons: number; skins: SkinId[]; world: WorldId | null; mirror: WorldId | null }

export class Progress {
  constructor(private save: Save<Data>) {}
  get data() { return this.save.data; }
  write() { this.save.write(); }

  starsOf(k: Key) { const n = this.data.best[k]; return n === undefined ? 0 : starsFor(unkey(k).def.par, n); }
  stars(mirror = false) { return ALL.reduce((s, id) => s + this.starsOf(keyOf(id, mirror)), 0); }
  worldStars(w: WorldId, mirror: boolean) { return HOLES[w].reduce((s, _, i) => s + this.starsOf(keyOf(`${w}/${i}`, mirror)), 0); }
  finished(w: WorldId, mirror: boolean) { return HOLES[w].filter((_, i) => this.data.best[keyOf(`${w}/${i}`, mirror)] !== undefined).length; }
  open(w: WorldId, mirror = false) { return mirror ? this.finished(w, false) === HOLES[w].length : this.stars() >= NEED[w]; }
  /** Within a world the next hole opens once the one before is done. */
  playable(k: Key) { const { world: w, index, mirror } = unkey(k); return this.open(w, mirror) && (index === 0 || this.data.best[keyOf(`${w}/${index - 1}`, mirror)] !== undefined); }
  /** The hole that comes after this one, if it may be played. */
  after(k: Key): Key | null {
    const { world: w, index, mirror } = unkey(k), all = WORLDS.indexOf(w);
    const n = index + 1 < HOLES[w].length ? keyOf(`${w}/${index + 1}`, mirror) : all + 1 < WORLDS.length ? keyOf(`${WORLDS[all + 1]}/0`, mirror) : null;
    return n && this.playable(n) ? n : null;
  }
  /** Where the big button on the title leads. */
  next(): Key {
    const todo = ALL.find((id) => this.data.best[id] === undefined && this.playable(id));
    if (todo) return todo;
    return ALL.map((id) => keyOf(id, true)).find((k) => this.data.best[k] === undefined && this.playable(k)) ?? ALL.find((id) => this.starsOf(id) < 3) ?? 'wiese/0';
  }

  /** Books a finished hole. */
  finish(k: Key, strokes: number, coins: number): Gain {
    const d = this.data, { def } = unkey(k), old = d.best[k], before = WORLDS.filter((w) => this.open(w)), mirrors = WORLDS.filter((w) => this.open(w, true)), stars = starsFor(def.par, strokes), had = this.starsOf(k);
    const fresh = coins & ~(d.coins[k] ?? 0), picked = [1, 2, 4].filter((b) => fresh & b).length;
    const buttons = picked + Math.max(0, stars - had) + (strokes === 1 && old !== 1 ? 3 : 0);
    d.coins[k] = (d.coins[k] ?? 0) | coins; d.buttons += buttons; d.totals.holes++; d.totals.strokes += strokes; if (strokes === 1) d.totals.aces++;
    if (old === undefined || strokes < old) d.best[k] = strokes;
    d.last = k;
    const skins = this.goals();
    this.write();
    return { key: k, strokes, par: def.par, stars, first: old === undefined, record: old !== undefined && strokes < old, buttons, skins, world: WORLDS.find((w) => this.open(w) && !before.includes(w)) ?? null, mirror: WORLDS.find((w) => this.open(w, true) && !mirrors.includes(w)) ?? null };
  }
  /** Hands out figures whose goal is reached. */
  goals(): SkinId[] { const got = GOALS.filter((g) => !this.data.skins.includes(g.skin) && g.read(this) >= g.goal).map((g) => g.skin); this.data.skins.push(...got); return got; }

  left() { return MACHINE.filter((s) => !this.data.skins.includes(s)); }
  get price() { return 12 + (MACHINE.length - this.left().length); }
  pull(rng = new Rng()): SkinId | null {
    const left = this.left();
    if (!left.length || this.data.buttons < this.price) return null;
    this.data.buttons -= this.price;
    const s = rng.pick(left); this.data.skins.push(s); this.write();
    return s;
  }
  buyTrail(t: TrailId) { if (this.data.trails.includes(t) || this.data.buttons < TRAIL_PRICE) return false; this.data.buttons -= TRAIL_PRICE; this.data.trails.push(t); this.data.trail = t; this.write(); return true; }
}

/* ------------------------------------------------ rounds over several holes */

export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const pool = (p: Progress) => WORLDS.filter((w) => p.open(w)).flatMap((w) => HOLES[w].map((_, i): HoleId => `${w}/${i}`));
export const DAILY = 5;
export function dailyHoles(day: string, p: Progress): Key[] {
  const rng = new Rng([...day].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0), 7) >>> 0), list = rng.shuffle(pool(p)).slice(0, DAILY);
  return list.sort((a, b) => ALL.indexOf(a) - ALL.indexOf(b)).map((id) => keyOf(id, rng.chance(0.5)));
}

export const HEARTS = 5, MOST_HEARTS = 7, TIGHT = 8;
/** The endless run: hearts pay for every stroke over par, good holes give one back. */
export interface Run { seed: number; n: number; hearts: number; key: Key }
export function startRun(p: Progress, seed = new Rng().state): Run { return { seed, n: 0, hearts: HEARTS, key: runHole(p, seed, 0) }; }
function runHole(p: Progress, seed: number, n: number): Key {
  // Every hole of the pool comes up once before any repeats.
  const list = pool(p), lap = Math.floor(n / list.length), rng = new Rng((seed + lap * 7919) >>> 0), order = rng.shuffle([...list]);
  return keyOf(order[n % list.length], new Rng((seed + n * 31) >>> 0).chance(0.5));
}
export const runPar = (r: Run) => { const { par } = unkey(r.key).def; return r.n >= TIGHT && par > 2 ? par - 1 : par; };
/** Hearts left with this many strokes. Zero ends the run. */
export const runHearts = (r: Run, strokes: number) => r.hearts - Math.max(0, strokes - runPar(r));
export function advance(p: Progress, r: Run, strokes: number): Run {
  const over = strokes - runPar(r), hearts = Math.min(Math.max(MOST_HEARTS, r.hearts), r.hearts - Math.max(0, over) + (over < 0 ? 1 : 0) + (strokes === 1 && over < -1 ? 1 : 0)), n = r.n + 1;
  return { ...r, n, hearts, key: runHole(p, r.seed, n) };
}
