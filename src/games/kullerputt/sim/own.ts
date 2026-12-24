import { build, hill, ramp, sum, type Course, type DeckDef, type HoleDef, type Thing, type WorldId } from './course';
import { WORLDS } from './holes';
import { disc, rect, type P, type Shape } from './shape';

/** Courses that players put together from square tiles. Pieces are stored by position: only append. */
export const PIECES = ['leer', 'bahn', 'start', 'loch', 'knopf', 'sand', 'eis', 'wasser', 'turbo', 'band', 'huegel', 'mulde', 'rampe', 'blume', 'poller', 'mauer', 'schieber', 'dreher', 'muehle', 'maulwurf', 'pendel', 'looping', 'sprung', 'portal', 'schalter', 'glocke', 'gatter', 'kanone', 'kreis', 'wind', 'flipper'] as const;
export type Piece = (typeof PIECES)[number];
/** `dir` counts quarter turns clockwise from "up the screen". `high` lifts the tile onto a platform. */
export interface Tile { piece: Piece; dir: number; high: boolean }
export interface Own { name: string; world: WorldId; /** Strokes its builder needed, 0 while nobody has got round. */ record: number; tiles: Tile[] }
export const COLS = 5, ROWS = 8, SIZE = 2.2, HIGH = 0.7;
/** Pieces that look different when turned, and how many of one kind fit on a board. */
export const TURNS = new Set<Piece>(['turbo', 'band', 'rampe', 'mauer', 'schieber', 'muehle', 'pendel', 'looping', 'gatter', 'kanone', 'wind', 'flipper']);
export const LIMIT: Partial<Record<Piece, number>> = { start: 1, loch: 1, knopf: 3, portal: 6, schalter: 4, glocke: 4, wind: 4 };

export const blank = (): Tile => ({ piece: 'leer', dir: 0, high: false });
export const middle = (i: number, cols = COLS): P => [((i % cols) - (cols - 1) / 2) * SIZE, Math.floor(i / cols) * SIZE];
/** The tile `n` steps further in a direction, or -1 beyond the board. */
export const next = (i: number, dir: number, n = 1, cols = COLS, rows = ROWS) => { const x = (i % cols) + [0, 1, 0, -1][dir] * n, y = Math.floor(i / cols) + [1, 0, -1, 0][dir] * n; return x < 0 || y < 0 || x >= cols || y >= rows ? -1 : y * cols + x; };

/** A tile whose corners are round where no other tile touches. */
function slab(x: number, y: number, round: [ne: boolean, se: boolean, sw: boolean, nw: boolean]): Shape {
  const h = SIZE / 2 + 0.01;
  return { box: [x - h, y - h, x + h, y + h], d(px, py) {
    const u = px - x, v = py - y, r = round[u >= 0 ? (v >= 0 ? 0 : 1) : v >= 0 ? 3 : 2] ? 0.6 : 0, a = Math.abs(u) - h + r, b = Math.abs(v) - h + r;
    return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r;
  } };
}

/** `sheet` lays out plain square tiles without curbs, for pictures. */
export function toHole(o: Own, cols = COLS, sheet = false): HoleDef {
  const { tiles: T } = o, centre = (i: number): P => middle(i, cols), step = (i: number, dir: number, n = 1) => next(i, dir, n, cols, T.length / cols), bare = sheet || undefined, on = (i: number) => i >= 0 && T[i].piece !== 'leer', tile = (i: number) => { const n = [0, 1, 2, 3].map((d) => sheet || on(step(i, d))), c = centre(i); return slab(...c, [!n[0] && !n[1], !n[1] && !n[2], !n[2] && !n[3], !n[3] && !n[0]]); };
  const all = T.map((_, i) => i).filter(on), low: number[] = [], up: number[] = [], decks: DeckDef[] = [], things: Thing[] = [], patches: NonNullable<HoleDef['patches']> = [], coins: P[] = [], doors: P[] = [];
  for (const i of all) {
    if (T[i].piece !== 'rampe') { (T[i].high ? up : low).push(i); continue; }
    // Rising in its direction: from the ground to platform height.
    const c = centre(i), a = Math.PI / 2 - (T[i].dir * Math.PI) / 2, dx = (Math.cos(a) * SIZE) / 2, dy = (Math.sin(a) * SIZE) / 2;
    decks.push({ bare, shape: tile(i), h: ramp([c[0] - dx * 0.86, c[1] - dy * 0.86], [c[0] + dx * 0.86, c[1] + dy * 0.86], 0, HIGH) });
  }
  const area = (list: number[]): Shape => { const s = list.map(tile), b = s.map((x) => x.box); return { d: (x, y) => { let d = Infinity; for (const k of s) d = Math.min(d, k.d(x, y)); return d; }, box: [Math.min(...b.map((q) => q[0])), Math.min(...b.map((q) => q[1])), Math.max(...b.map((q) => q[2])), Math.max(...b.map((q) => q[3]))] }; };
  for (const [list, base] of [[low, 0], [up, HIGH]] as const) if (list.length) decks.push({ bare, shape: area(list), h: sum(() => base, ...list.flatMap((i) => (T[i].piece === 'huegel' ? [hill(...centre(i), 1.05, 0.32)] : T[i].piece === 'mulde' ? [hill(...centre(i), 1.05, -0.3)] : []))) });
  const knobs = all.flatMap((i) => (T[i].piece === 'schalter' || T[i].piece === 'glocke' ? [i] : []));
  for (const i of all) {
    const { piece, dir } = T[i], [x, y] = centre(i), at: P = [x, y], deg = 90 - dir * 90, flat = dir % 2 === 0, box = (w: number) => rect(x - w, y - w, x + w, y + w, 0), phase = sheet ? 0 : ((i * 7) % 10) / 10;
    switch (piece) {
      case 'knopf': if (coins.length < 3) coins.push(at); break;
      case 'sand': case 'eis': patches.push({ kind: piece === 'sand' ? 'sand' : 'ice', shape: piece === 'eis' ? box(SIZE / 2) : disc(x, y, 0.95) }); break;
      case 'wasser': patches.push({ kind: 'water', shape: disc(x, y, 0.62) }); break;
      case 'turbo': patches.push({ kind: 'boost', shape: box(0.62), dir: deg }); break;
      case 'band': patches.push({ kind: 'belt', shape: box(0.95), dir: deg, speed: 2.2 }); break;
      case 'blume': things.push({ kind: 'bumper', at }); break;
      case 'poller': things.push({ kind: 'post', at }); break;
      // Turned by eighths, so that it can also stand across a corner.
      case 'mauer': things.push({ kind: 'block', at, size: [dir % 2 ? 1.9 : 1.5, 0.42], turn: [0, 45, 90, 135][dir] }); break;
      case 'schieber': things.push({ kind: 'slider', a: flat ? [x - 0.68, y] : [x, y - 0.68], b: flat ? [x + 0.68, y] : [x, y + 0.68], period: 2.6, phase, r: 0.32 }); break;
      case 'dreher': things.push({ kind: 'spinner', at, len: 0.95, arms: 2, speed: 1.7, phase }); break;
      case 'muehle': things.push({ kind: 'windmill', at, dir: deg, period: 1.5, phase }); break;
      case 'maulwurf': things.push({ kind: 'popper', at, period: 2.4, phase }); break;
      case 'pendel': things.push({ kind: 'pendulum', at, dir: flat ? 0 : 90, swing: 0.85, period: 2.6, phase }); break;
      case 'looping': things.push({ kind: 'loop', at, r: 0.95, dir: deg }); break;
      case 'sprung': things.push({ kind: 'jump', at, r: 0.55, up: 6.2 }); break;
      case 'portal': doors.push(at); if (doors.length % 2 === 0) things.push({ kind: 'portal', a: doors[doors.length - 2], b: at }); break;
      case 'schalter': things.push({ kind: 'switch', at, r: 0.55 }); break;
      case 'glocke': things.push({ kind: 'bell', at }); break;
      case 'gatter': if (knobs.length) things.push({ kind: 'gate', at, size: [SIZE, 0.36], turn: flat ? 0 : 90, by: knobs.map((_, k) => k) }); break;
      case 'kreis': things.push({ kind: 'orbit', at, radius: 0.68, r: 0.26, period: 3.2, phase }); break;
      case 'wind': patches.push({ kind: 'wind', shape: box(SIZE / 2), dir: deg, power: 7, period: 3.2, phase }); break;
      case 'flipper': { const a = deg - 90; things.push({ kind: 'flipper', at: [x + Math.cos(((a + 180) * Math.PI) / 180) * 0.7, y + Math.sin(((a + 180) * Math.PI) / 180) * 0.7], len: 1, turn: a - 25, swing: 60, period: 1.6, phase }); break; }
      // Fires at the first tile at least two steps ahead.
      case 'kanone': { const to = [2, 3, 4, 5, 6, 7].map((n) => step(i, dir, n)).find(on); if (to === undefined) things.push({ kind: 'post', at }); else things.push({ kind: 'cannon', at, to: centre(to), peak: 1.8 }); break; }
    }
  }
  const find = (p: Piece, or: number) => { const i = T.findIndex((t) => t.piece === p); return centre(i < 0 ? or : i); };
  return { name: o.name, par: o.record || 3, tee: find('start', all[0] ?? 0), cup: find('loch', all[all.length - 1] ?? 0), decks, patches, things, coins };
}
export const courseOfOwn = (o: Own): Course => build(toHole(o), o.world === 'lagune');

/** What keeps a hole from being played, in words for its builder. */
export function flaws(o: Own): string | null {
  const count = (p: Piece) => o.tiles.filter((t) => t.piece === p).length;
  if (!count('start')) return 'Es fehlt noch ein Abschlag';
  if (!count('loch')) return 'Es fehlt noch ein Loch';
  if (count('portal') % 2) return 'Ein Portal hat noch keinen Partner';
  if (count('gatter') && !count('schalter') && !count('glocke')) return 'Das Gatter braucht einen Schalter oder eine Glocke';
  return null;
}

/* ------------------------------------------------ as text, for saving and for links */

export const NAME_MAX = 20;
const VERSION = 1;
export const tidyName = (s: string) => s.replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
export function encode(o: Own): string {
  const bytes = [VERSION, WORLDS.indexOf(o.world), Math.min(99, o.record), ...o.tiles.map((t) => (PIECES.indexOf(t.piece) << 3) | (t.dir << 1) | Number(t.high))];
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '') + '.' + encodeURIComponent(tidyName(o.name));
}
/** Anything may arrive through a link, so whatever does not fit is refused. */
export function decode(text: string): Own | null {
  try {
    const [code, name = ''] = text.split('.'), raw = atob(code.replaceAll('-', '+').replaceAll('_', '/')), b = [...raw].map((c) => c.charCodeAt(0)), tiles = b.slice(3).map((v): Tile => ({ piece: PIECES[v >> 3], dir: (v >> 1) & 3, high: (v & 1) === 1 }));
    if (b[0] !== VERSION || !WORLDS[b[1]] || tiles.length !== COLS * ROWS || tiles.some((t) => !t.piece)) return null;
    const count = (p: Piece) => tiles.filter((t) => t.piece === p).length;
    if (Object.entries(LIMIT).some(([p, n]) => count(p as Piece) > n)) return null;
    return { name: tidyName(decodeURIComponent(name)) || 'Ohne Namen', world: WORLDS[b[1]], record: b[2], tiles };
  } catch { return null; }
}

/* ------------------------------------------------ something to start from */

const NAMES = [['Wilde', 'Schiefe', 'Krumme', 'Flotte', 'Süße', 'Freche', 'Lange', 'Kecke'], ['Kurve', 'Rutsche', 'Schnecke', 'Gasse', 'Nudel', 'Schleife', 'Brezel', 'Bude']];
export function invent(rnd: () => number, world: WorldId): Own {
  const pick = <T>(l: readonly T[]) => l[Math.floor(rnd() * l.length)], tiles = Array.from({ length: COLS * ROWS }, blank);
  let i = Math.floor(rnd() * COLS), way = [i], dir = 0;
  for (let n = 0; n < 60 && (way.length < 7 || rnd() < 0.55) && way.length < 14; n++) {
    const d = rnd() < 0.55 ? 0 : pick([1, 3]), q = next(i, d);
    if (d === (dir + 2) % 4 || q < 0 || way.includes(q)) continue;
    // No tile may touch the way sideways, otherwise there is a short cut.
    if ([0, 1, 2, 3].some((k) => { const s = next(q, k); return s >= 0 && s !== i && way.includes(s); })) continue;
    way.push((i = q)); dir = d;
  }
  if (way.length < 4) way = [2, 7, 12, 17, 22];
  way.forEach((q, k) => {
    const from = k ? (way[k] - way[k - 1] === COLS ? 0 : way[k] > way[k - 1] ? 1 : 3) : 0, to = k + 1 < way.length ? (way[k + 1] - q === COLS ? 0 : way[k + 1] > q ? 1 : 3) : from, bend = from !== to, t = tiles[q];
    t.dir = to; t.piece = k === 0 ? 'start' : k === way.length - 1 ? 'loch' : bend ? (rnd() < 0.3 ? 'knopf' : 'bahn') : rnd() < 0.3 ? 'bahn' : pick(['knopf', 'huegel', 'turbo', 'schieber', 'maulwurf', 'poller', 'blume', 'eis', 'sand', 'pendel', 'muehle', 'dreher'] as const);
    if (t.piece === 'knopf' && tiles.filter((s) => s.piece === 'knopf').length > 3) t.piece = 'bahn';
  });
  return { name: `${pick(NAMES[0])} ${pick(NAMES[1])}`, world, record: 0, tiles };
}
