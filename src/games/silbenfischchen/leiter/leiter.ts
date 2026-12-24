import { Rng } from '@kit/math';
import { CLOUDS, PICTURES } from '../sim/lists';
import { edges } from '../sim/rules';

/** A word ladder: from one thing to another, one letter per rung, always a word. */
export interface Ladder { from: string; to: string; par: number }

const starts = PICTURES.filter((w) => w.length >= 3 && w.length <= 6 && edges(w).some((e) => e.kind === 'swap')), pictures = new Set(PICTURES);
/** Distances through well-known words; the player may use rarer ones and beat them. */
function reach(from: string) {
  const d = new Map([[from, 0]]), q = [from];
  for (const w of q) for (const e of edges(w)) if (e.kind === 'swap' && !d.has(e.to)) { d.set(e.to, d.get(w)! + 1); q.push(e.to); }
  return d;
}
export function rollLadder(seed: number, par: number): Ladder {
  const rng = new Rng(seed);
  for (;;) {
    const from = rng.pick(starts), ends = [...reach(from)].filter(([w, d]) => d === par && pictures.has(w));
    if (ends.length) return { from, to: rng.pick(ends)[0], par };
  }
}
/** Rungs get longer slowly: 2 at the start, up to 8. */
export const ladderAt = (n: number) => rollLadder(7919 * (n + 1), Math.min(8, 2 + Math.floor(Math.sqrt(n * 0.8))));
/** A way through known words, for the hint. */
export function wayTo(from: string, to: string): string[] | null {
  const prev = new Map<string, string>([[from, '']]), q = [from];
  for (const w of q) { if (w === to) { const way = [w]; while (prev.get(way[0])) way.unshift(prev.get(way[0])!); return way; } for (const e of edges(w)) if (e.kind === 'swap' && !prev.has(e.to)) { prev.set(e.to, w); q.push(e.to); } }
  return null;
}
export const apart = (a: string, b: string) => [...a].filter((c, i) => c !== b[i]).length;

let words: Set<string> | null = null;
/** Every German word of three to six letters, fetched when it is first needed. */
export async function loadWords(url: string) { if (!words) words = new Set([...PICTURES, ...CLOUDS, ...(await (await fetch(url)).text()).split('\n')]); return words; }
export const isWord = (w: string) => words?.has(w) ?? (pictures.has(w) || CLOUDS.includes(w));
