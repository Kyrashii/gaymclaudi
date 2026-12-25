import { CLOUDS, COMPOUNDS, PICTURES } from './lists';

/** What Silbe may do on a page. Swapping letters is always allowed. */
export interface Skills {
  /** Put a letter between others, or nibble one out. */
  grow?: boolean;
  /** Shake a word until its letters land in another order. */
  shake?: boolean;
  /** Glue two things into one, or cut them apart. */
  glue?: boolean;
}
export interface State {
  /** One word per place on the page, '' for an empty place, 'SEE+HUND' for a glued one. */
  words: string[];
  /** Letters in Silbe's belly, sorted. */
  belly: string;
}
export interface Rules extends Skills {
  /** Nailed letters per place. Only for pages where nothing but swapping is allowed. */
  nails?: Record<number, number[]>;
}
export type Move =
  /** `letter` may be ANY, then `as` says what it turns into. */
  | { kind: 'swap' | 'add'; slot: number; at: number; letter: string; as?: string }
  /** Copies a letter into the belly and uses up a QUOTE. */
  | { kind: 'quote'; slot: number; at: number }
  | { kind: 'eat'; slot: number; at: number }
  | { kind: 'shake'; slot: number; to: string }
  | { kind: 'glue'; from: number; to: number }
  | { kind: 'cut'; slot: number };

/** Two odd tiles that only ever lie in the belly: a question mark that becomes any letter once, and quotation marks that copy one. */
export const ANY = '?', QUOTE = '*';

/** More letters do not fit into the little belly. */
export const BELLY = 7;

export const PICTURE = new Set(PICTURES), COMPOUND = new Set(COMPOUNDS), CLOUD = new Set(CLOUDS);
export const known = (w: string) => PICTURE.has(w) || CLOUD.has(w) || COMPOUND.has(w);
export const plain = (w: string) => w.replace('+', '');
export const sortLetters = (s: string) => [...s].sort().join('');
const without = (belly: string, letter: string) => { const i = belly.indexOf(letter); return belly.slice(0, i) + belly.slice(i + 1); };

export interface Edge { to: string; kind: 'swap' | 'add' | 'eat' | 'shake'; at: number; take: string; give: string }
const EDGES = new Map<string, Edge[]>();
{
  const all = [...PICTURES, ...CLOUDS], set = new Set(all), holes = new Map<string, string[]>(), sorted = new Map<string, string[]>();
  const push = (m: Map<string, string[]>, k: string, v: string) => void (m.get(k)?.push(v) ?? m.set(k, [v]));
  for (const w of all) { EDGES.set(w, []); push(sorted, sortLetters(w), w); for (let i = 0; i < w.length; i++) push(holes, `${w.slice(0, i)}_${w.slice(i + 1)}`, w); }
  for (const w of all) {
    const e = EDGES.get(w)!;
    for (let i = 0; i < w.length; i++) {
      for (const to of holes.get(`${w.slice(0, i)}_${w.slice(i + 1)}`)!) if (to !== w) e.push({ to, kind: 'swap', at: i, take: to[i], give: w[i] });
      const less = w.slice(0, i) + w.slice(i + 1);
      if (set.has(less) && w[i] !== w[i - 1]) { e.push({ to: less, kind: 'eat', at: i, take: '', give: w[i] }); EDGES.get(less)!.push({ to: w, kind: 'add', at: i, take: w[i], give: '' }); }
    }
    for (const to of sorted.get(sortLetters(w))!) if (to !== w) e.push({ to, kind: 'shake', at: 0, take: '', give: '' });
  }
}
export const edges = (w: string): readonly Edge[] => EDGES.get(w) ?? [];

export const nailed = (r: Rules, slot: number, at?: number) => { const n = r.nails?.[slot]; return !!n && (at === undefined || n.includes(at)); };

/** The word a move would write, or null where the move itself is not allowed. The word may still be nonsense. */
export function spell(s: State, r: Rules, m: Move): string | null {
  if (m.kind === 'glue') {
    if (!r.glue || m.from === m.to) return null;
    const a = s.words[m.from], b = s.words[m.to];
    if (!a || !b) return null;
    return COMPOUND.has(`${b}+${a}`) && !COMPOUND.has(`${a}+${b}`) ? `${b}+${a}` : `${a}+${b}`;
  }
  const w = s.words[m.slot];
  if (!w) return null;
  if (m.kind === 'cut') return r.glue && w.includes('+') && s.words.includes('') ? w : null;
  if (w.includes('+')) return null;
  if (m.kind === 'quote') return s.belly.includes(QUOTE) && w[m.at] ? w : null;
  if (m.kind === 'swap' || m.kind === 'add') {
    const c = m.letter === ANY ? m.as : m.letter;
    if (!c || c === QUOTE || !s.belly.includes(m.letter)) return null;
    if (m.kind === 'swap') return nailed(r, m.slot, m.at) || w[m.at] === c ? null : w.slice(0, m.at) + c + w.slice(m.at + 1);
    return !r.grow || nailed(r, m.slot) ? null : w.slice(0, m.at) + c + w.slice(m.at);
  }
  switch (m.kind) {
    case 'eat': return !r.grow || s.belly.length >= BELLY || w.length < 2 || nailed(r, m.slot) ? null : w.slice(0, m.at) + w.slice(m.at + 1);
    case 'shake': return !r.shake || nailed(r, m.slot) || m.to === w || sortLetters(m.to) !== sortLetters(w) ? null : m.to;
  }
}

/** Plays a move. null if it is not allowed or makes no word. */
export function play(s: State, r: Rules, m: Move): State | null {
  const word = spell(s, r, m);
  if (word === null || !known(word)) return null;
  const words = [...s.words];
  if (m.kind === 'glue') { words[m.to] = word; words[m.from] = ''; return { words, belly: s.belly }; }
  if (m.kind === 'cut') { const [a, b] = word.split('+'); words[words.indexOf('')] = a; words[m.slot] = b; return { words, belly: s.belly }; }
  const old = words[m.slot];
  words[m.slot] = word;
  let belly = s.belly;
  if (m.kind === 'swap') belly = sortLetters(without(belly, m.letter) + old[m.at]);
  else if (m.kind === 'add') belly = without(belly, m.letter);
  else if (m.kind === 'quote') belly = sortLetters(without(belly, QUOTE) + old[m.at]);
  else if (m.kind === 'eat') belly = sortLetters(belly + old[m.at]);
  return { words, belly };
}

/** Every move that makes a word. */
export function* moves(s: State, r: Rules): Generator<Move> {
  for (let slot = 0; slot < s.words.length; slot++) {
    const w = s.words[slot];
    if (!w) continue;
    if (r.glue) {
      if (w.includes('+')) { yield { kind: 'cut', slot }; continue; }
      for (let to = 0; to < s.words.length; to++) if (to !== slot && COMPOUND.has(`${w}+${s.words[to]}`)) yield { kind: 'glue', from: slot, to };
    }
    if (s.belly.includes(QUOTE)) for (let at = 0; at < w.length; at++) if (w.indexOf(w[at]) === at) yield { kind: 'quote', slot, at };
    const any = s.belly.includes(ANY);
    for (const e of edges(w)) {
      if (any && e.take && (e.kind === 'swap' ? !nailed(r, slot, e.at) : r.grow && !nailed(r, slot))) yield { kind: e.kind as 'swap' | 'add', slot, at: e.at, letter: ANY, as: e.take };
      if (e.take && !s.belly.includes(e.take)) continue;
      if (e.kind === 'swap') { if (!nailed(r, slot, e.at)) yield { kind: 'swap', slot, at: e.at, letter: e.take }; }
      else if (nailed(r, slot)) continue;
      else if (e.kind === 'shake') { if (r.shake) yield { kind: 'shake', slot, to: e.to }; }
      else if (!r.grow) continue;
      else if (e.kind === 'add') yield { kind: 'add', slot, at: e.at, letter: e.take };
      else if (s.belly.length < BELLY) yield { kind: 'eat', slot, at: e.at };
    }
  }
}

/** Each wish is a list of words that would do. Every wish needs a thing of its own. Returns the place per wish, -1 for open ones. */
export function granted(words: readonly string[], wants: readonly (readonly string[])[]): number[] {
  const slotOf = wants.map(() => -1), wishOf = words.map(() => -1);
  const seat = (w: number, seen: Set<number>): boolean => {
    for (let s = 0; s < words.length; s++) {
      if (seen.has(s) || !wants[w].includes(words[s])) continue;
      seen.add(s);
      if (wishOf[s] < 0 || seat(wishOf[s], seen)) { wishOf[s] = w; slotOf[w] = s; return true; }
    }
    return false;
  };
  wants.forEach((_, w) => seat(w, new Set()));
  return slotOf;
}
export const solved = (words: readonly string[], wants: readonly (readonly string[])[]) => granted(words, wants).every((s) => s >= 0);

/** Same page, whatever the places. Nails belong to places, so there the order counts. */
export const keyOf = (s: State, r: Rules) => `${(r.nails ? s.words : [...s.words].sort()).join()}|${s.belly}`;

/** Shortest way to a state that fulfils `done`. null when none is found within `limit` states. */
export function solve(start: State, r: Rules, done: (s: State) => boolean, limit = 150000): Move[] | null {
  if (done(start)) return [];
  const seen = new Set([keyOf(start, r)]), from: { s: State; prev: number; move: Move | null }[] = [{ s: start, prev: -1, move: null }];
  for (let i = 0; i < from.length && from.length < limit; i++) for (const m of moves(from[i].s, r)) {
    const s = play(from[i].s, r, m)!, k = keyOf(s, r);
    if (seen.has(k)) continue;
    seen.add(k); from.push({ s, prev: i, move: m });
    if (!done(s)) continue;
    const way: Move[] = [];
    for (let j = from.length - 1; j > 0; j = from[j].prev) way.unshift(from[j].move!);
    return way;
  }
  return null;
}
