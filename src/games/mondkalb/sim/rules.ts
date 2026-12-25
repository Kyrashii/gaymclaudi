/**
 * The rules of Mondkalb, without any drawing.
 *
 * The board is a grid. The sun stands on one of four sides and every thing casts a shadow
 * exactly as many cells long as it is high (twice that when the sun is low). The calf may
 * only stand in the shade. Crystals throw beams that light what they cross. On some boards the calf's little sister copies every step it takes. Moving the sun lets time pass: clouds drift, beans grow, cats stroll.
 */
export const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
/** Sides of the board; for the sun this is where it stands. */
export type Dir = 0 | 1 | 2 | 3;

export const enum T { Void, Ground, Water, Gate, Goal, MoonRune, SunRune, Hole }

export interface Level {
  w: number; h: number;
  terrain: Uint8Array;
  /** Height of the things that never move. */
  rock: Uint8Array;
  flower: Uint8Array;
  /** Cell of every bean, in the order of State.beans. */
  beans: number[];
  /** Cell of the star clover, or -1. */
  star: number;
  runes: number[];
  /** Crystals that turn a sunbeam by a quarter: 1 leans like `/`, 2 like `\`. */
  mirror: Uint8Array;
  /** The other end of a moon hole, or -1. */
  twin: Int16Array;
  /** The player can also lower the sun. */
  dusk: boolean;
  start: State;
}

export interface State {
  hero: number;
  /** Cell of the little sister Flocke, on boards where she comes along. */
  pal?: number;
  sun: Dir;
  low: boolean;
  star: boolean;
  /** cell * 4 + height */
  crates: number[];
  beans: number[];
  cats: number[];
  clouds: number[];
  /** Crates that float in the water, written like `crates`. */
  filled: number[];
}

const afloat = (s: State, c: number) => s.filled.some((k) => k >> 2 === c);

export interface Field {
  shade: Uint8Array;
  /** Current height of whatever stands on each cell, for shadows. */
  high: Uint8Array;
  /** Cells nobody can enter. Crates count, because entering one means pushing it. */
  block: Uint8Array;
  open: boolean;
  /** Cells crossed by a beam that a crystal throws: 1 sideways, 2 up or down, 3 both. They are lit whatever else shades them. */
  beam: Uint8Array;
}

export const CAT = 1, FLOWER = 2, BEAN_MAX = 3;

/** Where a beam travelling towards `d` goes after a crystal. */
export const bounce = (kind: number, d: number) => (kind === 1 ? [1, 0, 3, 2] : [3, 2, 1, 0])[d];

/** Neighbour of a cell, or -1 beyond the board. */
export function next(l: Level, c: number, d: number) {
  const x = (c % l.w) + DX[d], y = Math.floor(c / l.w) + DY[d];
  return x < 0 || y < 0 || x >= l.w || y >= l.h ? -1 : y * l.w + x;
}

/** Light, heights and obstacles that follow from a state. */
export function look(l: Level, s: State): Field {
  const n = l.w * l.h, shade = new Uint8Array(n), high = Uint8Array.from(l.rock), block = new Uint8Array(n);
  for (const c of s.crates) high[c >> 2] = c & 3;
  l.beans.forEach((c, i) => { high[c] = s.beans[i]; });
  for (const c of s.cats) high[c] = CAT;
  for (const c of s.clouds) shade[c] = 1;
  // Walk away from the sun, line by line. A sunflower only stands up when the light reaches it.
  const along = s.sun % 2 ? l.w : l.h, lines = s.sun % 2 ? l.h : l.w, k = s.low ? 2 : 1;
  for (let i = 0; i < lines; i++) {
    let reach = 0;
    for (let j = 0; j < along; j++) {
      const c = s.sun === 0 ? j * l.w + i : s.sun === 2 ? (along - 1 - j) * l.w + i : s.sun === 3 ? i * l.w + j : i * l.w + along - 1 - j;
      if (reach > 0) { shade[c] = 1; reach--; }
      if (l.flower[c]) high[c] = shade[c] ? 0 : FLOWER;
      reach = Math.max(reach, high[c] * k);
    }
  }
  const beam = new Uint8Array(n);
  l.mirror.forEach((kind, from) => {
    if (!kind || shade[from]) return;
    // Beams run until something stands in the way. The step limit ends beams that go in circles.
    let d = bounce(kind, (s.sun + 2) % 4), c = next(l, from, d);
    for (let i = 0; c >= 0 && i < n * 2; i++, c = next(l, c, d)) { if (l.mirror[c]) d = bounce(l.mirror[c], d); else if (high[c]) break; else beam[c] |= d % 2 ? 1 : 2; }
  });
  for (let c = 0; c < n; c++) if (beam[c]) shade[c] = 0;
  const open = l.runes.every((c) => (l.terrain[c] === T.MoonRune) === (shade[c] === 1));
  for (let c = 0; c < n; c++) {
    const t = l.terrain[c];
    block[c] = high[c] > 0 || t === T.Void || (t === T.Water && !afloat(s, c)) || (t === T.Gate && !open) ? 1 : 0;
  }
  return { shade, high, block, open, beam };
}

/** Where a step from `c` ends: moon holes lead to their twin. -1 when the calf cannot go there on foot. */
export function land(l: Level, f: Field, c: number, d: number) {
  const n = next(l, c, d), to = n >= 0 && l.twin[n] >= 0 ? l.twin[n] : n;
  return to >= 0 && f.shade[n] && f.shade[to] && !f.block[n] && !f.block[to] ? to : -1;
}

/** Cats that lie in the shade stroll towards the sun until it shines on them or something is in the way. */
function stroll(l: Level, s: State) {
  if (!s.cats.length) return;
  const rank = (c: number) => { const x = c % l.w, y = Math.floor(c / l.w); return x * DX[s.sun] + y * DY[s.sun]; };
  for (const i of s.cats.map((_, i) => i).sort((a, b) => rank(s.cats[b]) - rank(s.cats[a]))) {
    const f = look(l, s);
    let c = s.cats[i];
    while (f.shade[c]) {
      const to = next(l, c, s.sun);
      if (to < 0 || to === s.hero || to === s.pal || f.block[to] || l.terrain[to] === T.Goal || l.flower[to] || l.beans.includes(to)) break;
      c = to;
    }
    s.cats[i] = c;
  }
}

const copy = (s: State): State => ({ ...s, crates: [...s.crates], beans: [...s.beans], cats: [...s.cats], clouds: [...s.clouds], filled: [...s.filled] });

/** What the world looks like after the sun moved, whether or not the calf likes it. `turn`: 1 clockwise, -1 back, 0 raises or lowers it. */
export function shine(l: Level, from: State, turn: 1 | -1 | 0): State {
  const s = copy(from);
  if (turn) s.sun = ((s.sun + turn + 4) % 4) as Dir; else s.low = !s.low;
  // The sun blows clouds ahead of it. The front one goes first so a row moves as one.
  const wind = (s.sun + 2) % 4, rank = (c: number) => (c % l.w) * DX[wind] + Math.floor(c / l.w) * DY[wind];
  for (const i of s.clouds.map((_, i) => i).sort((a, b) => rank(s.clouds[b]) - rank(s.clouds[a]))) { const to = next(l, s.clouds[i], wind); if (to >= 0 && !s.clouds.includes(to)) s.clouds[i] = to; }
  if (l.beans.length) { const f = look(l, s); l.beans.forEach((c, i) => { if (!f.shade[c] && s.beans[i] < BEAN_MAX) s.beans[i]++; }); }
  stroll(l, s);
  return s;
}

export type Move = { t: 'step'; dir: Dir } | { t: 'turn'; by: 1 | -1 | 0 };
export type Refusal = 'bright' | 'blocked' | 'heavy';

/** Applies a move. A string says why it is not possible. */
export function move(l: Level, s: State, m: Move, f = look(l, s)): State | Refusal {
  if (m.t === 'turn') {
    if (m.by === 0 && !l.dusk) return 'blocked';
    const to = shine(l, s, m.by);
    const { shade } = look(l, to);
    return shade[s.hero] && (s.pal === undefined || shade[s.pal]) ? to : 'bright';
  }
  const to = next(l, s.hero, m.dir);
  if (to < 0) return 'blocked';
  if (s.pal !== undefined) return together(l, s, m.dir, f);
  const i = s.crates.findIndex((c) => c >> 2 === to);
  if (i < 0) {
    if (f.block[to]) return 'blocked';
    const end = land(l, f, s.hero, m.dir);
    return end < 0 ? 'bright' : { ...s, hero: end, star: s.star || end === l.star };
  }
  const goes = next(l, to, m.dir);
  if (goes < 0 || !crateFits(l, s, f, goes)) return 'heavy';
  const after = copy(s);
  if (l.terrain[goes] === T.Water && !afloat(s, goes)) { after.crates.splice(i, 1); after.filled.push(goes * 4 + (s.crates[i] & 3)); }
  else after.crates[i] = goes * 4 + (s.crates[i] & 3);
  after.hero = to; after.star = s.star || to === l.star;
  stroll(l, after);
  return look(l, after).shade[to] ? after : 'bright';
}

/**
 * One step of both. Flocke copies the calf, but stays where she is when something is in her way or the sun shines there.
 * She never pushes, and the calf cannot walk through her.
 */
function together(l: Level, s: State, dir: Dir, f: Field): State | Refusal {
  const alone = move(l, { ...s, pal: undefined }, { t: 'step', dir }, f);
  if (typeof alone === 'string') return alone;
  const pushed = alone.crates.some((c, i) => c !== s.crates[i]) || alone.crates.length !== s.crates.length, g = pushed ? look(l, alone) : f, pal = s.pal!;
  if (pushed && g.high[pal]) return 'heavy';
  const to = land(l, g, pal, dir), end = to < 0 || to === alone.hero ? pal : to;
  if (alone.hero === end) return 'blocked';
  return g.shade[end] ? { ...alone, pal: end, star: alone.star || end === l.star } : 'bright';
}

function crateFits(l: Level, s: State, f: Field, c: number) {
  const t = l.terrain[c];
  if (t === T.Water && !afloat(s, c)) return true;
  return !f.block[c] && (t === T.Ground || t === T.MoonRune || t === T.SunRune || t === T.Water) && c !== l.star && !l.flower[c] && !l.beans.includes(c);
}

export const won = (l: Level, s: State) => l.terrain[s.hero] === T.Goal && (s.pal === undefined || l.terrain[s.pal] === T.Goal);

/** Shortest walk without pushing, as directions. `null` when there is none. */
export function path(l: Level, s: State, to: number, f = look(l, s)): Dir[] | null {
  if (s.pal !== undefined) return pathTogether(l, s, to, f);
  const from = new Map<number, [number, Dir] | null>([[s.hero, null]]), queue = [s.hero];
  for (const c of queue) {
    if (c === to) { const out: Dir[] = []; for (let p = from.get(c); p; p = from.get(p[0])) out.unshift(p[1]); return out; }
    for (const d of [0, 1, 2, 3] as Dir[]) { const n = land(l, f, c, d); if (n >= 0 && !from.has(n)) { from.set(n, [c, d]); queue.push(n); } }
  }
  return null;
}

/** The same with Flocke at the calf's heels: where she ends up decides which cells are free. */
function pathTogether(l: Level, s: State, to: number, f: Field): Dir[] | null {
  const n = l.w * l.h, id = (q: State) => q.hero * n + q.pal!, from = new Map<number, [number, Dir] | null>([[id(s), null]]), queue = [s];
  for (const q of queue) {
    if (q.hero === to) { const out: Dir[] = []; for (let p = from.get(id(q)); p; p = from.get(p[0])) out.unshift(p[1]); return out; }
    for (const dir of [0, 1, 2, 3] as Dir[]) { const a = next(l, q.hero, dir); if (a < 0 || f.block[a]) continue; const b = move(l, q, { t: 'step', dir }, f); if (typeof b !== 'string' && !from.has(id(b))) { from.set(id(b), [id(q), dir]); queue.push(b); } }
  }
  return null;
}
