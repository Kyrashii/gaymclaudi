import { Rng } from '@kit/math';
import { COMPOUNDS, PICTURES } from './lists';
import { PICTURE, COMPOUND, edges, granted, keyOf, moves, play, solve, sortLetters, type Rules, type Skills, type State } from './rules';

/** Rolls pages: explores everything one can reach from a random start and picks wishes at the right distance. */
export interface Recipe { skills: Skills; things: [number, number]; belly: [number, number]; wishes: [number, number]; par: [number, number];
  /** Odd tiles that always lie in the belly. */
  gift?: string }
export interface Rolled { words: string[]; belly: string; wants: string[]; secret: string | null; par: number; score: number }

const LETTERS = 'EEEENNNRRSSTTAALLHHKKMMBBGFDWZOUIIP';
const drawn = (w: string) => PICTURE.has(w) || COMPOUND.has(w);
/** Words that lead somewhere, more often the better connected they are. */
const lively = (skills: Skills) => PICTURES.filter((w) => edges(w).some((e) => e.kind === 'swap' || (e.kind === 'shake' ? skills.shake : skills.grow)));
const parts = [...new Set(COMPOUNDS.flatMap((c) => c.split('+')))];

/** All sets of up to three new things with their distance from the start. */
function explore(start: State, r: Rules, wishes: [number, number], limit: number) {
  const seen = new Set([keyOf(start, r)]), queue = [{ s: start, d: 0 }], sets = new Map<string, number>(), single = new Map<string, number>();
  for (let i = 0; i < queue.length && queue.length < limit; i++) {
    const { s, d } = queue[i], there = [...new Set(s.words.filter((w) => w && drawn(w)))].sort();
    for (const w of there) if (!single.has(w)) single.set(w, d);
    const take = (from: number, set: string[]) => {
      if (set.length >= wishes[0]) { const k = set.join(' '); if (!sets.has(k)) sets.set(k, d); }
      if (set.length < wishes[1]) for (let j = from; j < there.length; j++) take(j + 1, [...set, there[j]]);
    };
    take(0, []);
    for (const m of moves(s, r)) { const next = play(s, r, m)!, k = keyOf(next, r); if (!seen.has(k)) { seen.add(k); queue.push({ s: next, d: d + 1 }); } }
  }
  return { sets, single, size: queue.length };
}

export function tryRoll(rng: Rng, o: Recipe, pool = lively(o.skills)): Rolled | null {
  const n = rng.int(...o.things), words: string[] = [];
  while (words.length < n) { const w = o.skills.glue && rng.chance(0.45) ? rng.pick(parts) : rng.pick(pool); if (!words.includes(w)) words.push(w); }
  // Mostly letters that something on the page can use right away.
  const useful = words.flatMap((w) => edges(w).filter((e) => e.kind === 'swap' || (e.kind === 'add' && o.skills.grow)).map((e) => e.take));
  const belly = sortLetters(Array.from({ length: rng.int(...o.belly) }, () => (useful.length && rng.chance(0.7) ? rng.pick(useful) : LETTERS[rng.int(0, LETTERS.length - 1)])).join('') + (o.gift ?? ''));
  const start = { words, belly }, { sets, single, size } = explore(start, o.skills, o.wishes, o.gift ? 9000 : 2500);
  if (size < 6 || (size >= 2500 && !o.gift)) return null;
  let best: Rolled | null = null;
  for (const [k, par] of sets) {
    if (par < o.par[0] || par > o.par[1]) continue;
    const wants = k.split(' '), old = wants.filter((w) => words.includes(w)).length;
    if (old > (wants.length > 2 ? 1 : 0)) continue;
    const sum = wants.reduce((s, w) => s + single.get(w)!, 0);
    // Wishes that get in each other's way make a page worth thinking about.
    const score = par + Math.abs(par - sum) * 1.5 + wants.length * 1.5 + wants.filter((w) => w.includes('+')).length * 2.5 - old * 2 + rng.next() * 2;
    if (!best || score > best.score) best = { words, belly, wants: rng.shuffle(wants), secret: null, par, score };
  }
  if (best) {
    const extra = [...single].filter(([w, d]) => d >= 2 && !best!.wants.includes(w) && !words.includes(w)).sort((a, b) => b[1] - a[1]);
    best.secret = extra.length ? extra[Math.floor(extra.length / 3)][0] : null;
  }
  return best;
}

/** Best of a few successful rolls. The same seed gives the same page on every phone. */
export function roll(seed: number, o: Recipe, tries = 6): Rolled {
  const rng = new Rng(seed), pool = lively(o.skills);
  let best: Rolled | null = null;
  for (let hits = 0, i = 0; i < 4000 && (hits < tries || !best); i++) { const p = tryRoll(rng, o, pool); if (p) { hits++; if (!best || p.score > best.score) best = p; } }
  return best!;
}

export const LEVELS: { name: string; recipe: Recipe }[] = [
  { name: 'Lauwarm', recipe: { skills: { grow: true }, things: [3, 4], belly: [2, 3], wishes: [2, 2], par: [2, 4] } },
  { name: 'Knifflig', recipe: { skills: { grow: true, shake: true }, things: [4, 5], belly: [2, 3], wishes: [2, 3], par: [5, 7] } },
  { name: 'Verzwickt', recipe: { skills: { grow: true, shake: true, glue: true }, things: [4, 6], belly: [2, 3], wishes: [3, 3], par: [8, 11] } },
  { name: 'Wortgewaltig', recipe: { skills: { grow: true, shake: true, glue: true }, things: [5, 6], belly: [2, 4], wishes: [3, 3], par: [12, 17] } },
  { name: 'Verhext', recipe: { skills: { grow: true }, things: [4, 5], belly: [0, 1], wishes: [2, 3], par: [5, 7], gift: '?*' } },
];
export { granted, solve };
