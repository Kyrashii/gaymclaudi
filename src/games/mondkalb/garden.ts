/**
 * The calf's own island on the moon. Stars from thrifty solutions unlock furniture,
 * the player puts it anywhere, and the calf makes use of it by itself.
 */
export const GW = 7, GH = 7;
export interface Item { id: string; name: string; /** Stars it takes. */ at: number; /** Height for the shadow. */ high: number; /** What the calf does there. */ use: 'sleep' | 'joy' | 'look' }
export const ITEMS = [
  { id: 'laterne', name: 'Sternlaterne', at: 1, high: 2, use: 'look' },
  { id: 'beet', name: 'Mondblumen', at: 4, high: 1, use: 'look' },
  { id: 'bett', name: 'Wolkenbett', at: 8, high: 0, use: 'sleep' },
  { id: 'tisch', name: 'Kakaotisch', at: 13, high: 1, use: 'joy' },
  { id: 'teich', name: 'Fischteich', at: 18, high: 0, use: 'look' },
  { id: 'kaese', name: 'Mondkäse', at: 24, high: 1, use: 'joy' },
  { id: 'zelt', name: 'Sternenzelt', at: 30, high: 2, use: 'look' },
  { id: 'korb', name: 'Krümels Korb', at: 37, high: 1, use: 'joy' },
  { id: 'teleskop', name: 'Fernrohr', at: 44, high: 2, use: 'look' },
  { id: 'musik', name: 'Grammofon', at: 52, high: 1, use: 'joy' },
  { id: 'schnee', name: 'Schneekalb', at: 60, high: 2, use: 'joy' },
  { id: 'brunnen', name: 'Brunnen', at: 69, high: 2, use: 'look' },
  { id: 'schaukel', name: 'Schaukel', at: 78, high: 2, use: 'joy' },
  { id: 'ballon', name: 'Ballon', at: 88, high: 3, use: 'look' },
  { id: 'baum', name: 'Sternenbaum', at: 98, high: 3, use: 'joy' },
  { id: 'karussell', name: 'Karussell', at: 110, high: 3, use: 'joy' },
] as const satisfies readonly Item[];
export type ItemId = (typeof ITEMS)[number]['id'];
export const itemOf = (id: string): Item | undefined => ITEMS.find((i) => i.id === id);
/** Where everything stands: item to cell. */
export type Plan = Partial<Record<string, number>>;

export const MAMA = 'mama';
/** Cells next to a cell on the garden board. */
export const beside = (c: number) => [[0, 1], [-1, 0], [1, 0], [0, -1]].map(([x, y]) => [(c % GW) + x, Math.floor(c / GW) + y]).filter(([x, y]) => x >= 0 && y >= 0 && x < GW && y < GH).map(([x, y]) => y * GW + x);

/** True when every free cell can still be walked to and every piece be visited. */
function airy(used: ReadonlySet<number>) {
  const free = Array.from({ length: GW * GH }, (_, c) => c).filter((c) => !used.has(c)), seen = new Set(free.slice(0, 1));
  for (const c of seen) for (const n of beside(c)) if (!used.has(n)) seen.add(n);
  return seen.size === free.length && [...used].every((c) => beside(c).some((n) => !used.has(n)));
}
/** Free cell near the middle with some air around it, or -1 when the island is full. */
export function spot(taken: Iterable<number>) {
  const used = new Set(taken), far = (c: number) => Math.hypot((c % GW) - (GW - 1) / 2, Math.floor(c / GW) - (GH - 1) / 2) + beside(c).filter((n) => used.has(n)).length * 3;
  const free = Array.from({ length: GW * GH }, (_, c) => c).filter((c) => !used.has(c)).sort((a, b) => far(a) - far(b));
  return free.find((c) => airy(new Set([...used, c]))) ?? free[0] ?? -1;
}
/** Shortest walk around furniture, as cells after the start. `null` when there is no way. */
export function way(from: number, to: number, solid: ReadonlySet<number>): number[] | null {
  const back = new Map([[from, -1]]), queue = [from];
  for (const c of queue) {
    if (c === to) { const out: number[] = []; for (let p = c; p !== from; p = back.get(p)!) out.unshift(p); return out; }
    for (const n of beside(c)) if (!back.has(n) && (n === to || !solid.has(n))) { back.set(n, c); queue.push(n); }
  }
  return null;
}
