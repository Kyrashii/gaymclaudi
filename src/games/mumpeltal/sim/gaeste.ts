import type { Rng } from '@kit/math';
import { FAMILIES } from '../data/gaeste';
import type { ItemId } from '../data/items';
import { PIECES, piece, type Placed } from '../data/moebel';
import { SPECIES, SPECIES_IDS, STARTERS, type SpeciesId } from '../data/species';

/** Leckereien on the blanket: how many guests they feed and how much the big and golden ones like them. */
export const TREATS = { beere: { feeds: 1, big: 1, gold: 1 }, keks: { feeds: 2, big: 1.5, gold: 1 }, kuchen: { feeds: 4, big: 4, gold: 2 }, torte: { feeds: 8, big: 8, gold: 4 } } as const satisfies Partial<Record<ItemId, { feeds: number; big: number; gold: number }>>;
export type Treat = keyof typeof TREATS;
export interface Gift { item: ItemId | 'knoepfe'; n: number }
export interface Guest { nr: number; id: SpeciesId; gold: boolean; gift: Gift; /** Said hello already. */ met?: boolean }
/** What one guest left, on the spot or in the letter box. */
export interface Letter { id: SpeciesId; gold: boolean; gift: Gift; first: boolean; keepsake: boolean }
export interface Visits {
  food: { id: Treat; n: number } | null;
  /** Second of play and wall clock (ms) up to which guests were counted. */
  play: number; clock: number;
  /** What is left over until the next one comes, 0..1. */
  part: number;
  here: Guest[];
  post: Letter[];
  /** Visits by family. */
  book: Partial<Record<SpeciesId, number>>;
  /** How many of a family have moved in. */
  stayed: Partial<Record<SpeciesId, number>>;
  nr: number;
}
export const NO_VISITS: Visits = { food: null, play: 0, clock: 0, part: 0, here: [], post: [], book: {}, stayed: {}, nr: 0 };
/** One guest every so many seconds of play, or minutes with the game closed. */
export const EVERY = { play: 110, away: 20 * 60 };
/** Nobody misses anything after a long weekend, and the box never overflows. */
export const LONGEST = 8, ROOM = 3, KEEPSAKE = 3, HOME = 4;

export const familyOf = (id: SpeciesId): SpeciesId => { const from = SPECIES_IDS.find((x) => SPECIES[x].evo?.to === id); return from ? familyOf(from) : id; };
export interface Place { pieces: readonly Placed[]; /** Weight of every wild one in the places one has been to. */ wild: Partial<Record<SpeciesId, number>>; level: number }

/** Everyone who might drop by, with a weight. */
export function callers(v: Visits, p: Place): [SpeciesId, number][] {
  const known = Object.keys(v.book).length, treat = v.food ? TREATS[v.food.id] : null, out: [SpeciesId, number][] = [];
  for (const base of FAMILIES) {
    const starter = STARTERS.includes(base), near = p.wild[base] ?? 0; if (starter ? known < 8 : !near) continue;
    const news = v.book[base] ? 1 : 1.8;
    for (let id: SpeciesId | undefined = base, step = 0; id; id = SPECIES[id].evo?.to, step++) {
      if (step && p.level < SPECIES_IDS.reduce((lvl, x) => (SPECIES[x].evo?.to === id ? SPECIES[x].evo!.at : lvl), 0) - 3) break;
      const fun = Math.min(4, p.pieces.filter(([q]) => piece(q).likes.some((t) => SPECIES[id!].types.includes(t))).length);
      out.push([id, (starter ? 5 : 6 + Math.min(20, near)) * (step ? 0.05 * (treat?.big ?? 0.4) : 1) * (1 + fun * 0.75) * news]);
    }
  }
  return out;
}
function present(rng: Rng, id: SpeciesId, gold: boolean, food: Treat | null): Gift {
  const big = !SPECIES[id].evo || familyOf(id) !== id, r = rng.next(), rich = (food === 'torte' ? 2 : food === 'kuchen' ? 1.5 : 1) * (big ? 1.8 : 1) * (gold ? 4 : 1);
  if (gold && r < 0.4) return { item: 'goldschleife', n: 1 };
  if (r < 0.03 * rich) return { item: 'zucker', n: 1 };
  if (r < 0.2) return { item: big ? 'seidenschleife' : 'schleife', n: big ? 1 : 2 };
  if (r < 0.34) return { item: 'beere', n: rng.int(2, 4) };
  return { item: 'knoepfe', n: Math.round((rng.range(18, 40) * rich) / 5) * 5 };
}
/** Writes a guest into the book. What it brought is for whoever reads the result. */
export function claim(v: Visits, g: Guest): Letter {
  const f = familyOf(g.id), n = (v.book[f] = (v.book[f] ?? 0) + 1); g.met = true;
  return { id: g.id, gold: g.gold, gift: g.gift, first: n === 1, keepsake: n === KEEPSAKE };
}
/** Feels so much at home that it would like to stay. */
export const settled = (v: Visits, g: Guest) => { const f = familyOf(g.id); return (v.book[f] ?? 0) >= HOME * ((v.stayed[f] ?? 0) + 1); };

/** Lets time pass. Whoever had to leave without a hello puts a letter into the box. */
export function pass(v: Visits, p: Place, play: number, clock: number, rng: Rng): { came: Guest[]; left: Guest[] } {
  const came: Guest[] = [], left: Guest[] = [];
  const played = Math.max(0, play - v.play), away = v.clock ? Math.max(0, (clock - v.clock) / 1000 - played) : 0; v.play = play; v.clock = clock;
  if (!p.pieces.some(([id]) => PIECES[id] && piece(id).seats)) return { came, left };
  v.part = Math.min(LONGEST, v.part + played / EVERY.play + away / EVERY.away);
  for (; v.part >= 1; v.part--) {
    // Without anything to eat only the odd one looks in.
    if (!v.food && !rng.chance(0.35)) continue;
    const list = callers(v, p).filter(([id]) => !v.here.some((g) => g.id === id)); if (!list.length) continue;
    const id = rng.weighted(list, (x) => x[1])[0], food = v.food?.id ?? null, gold = rng.chance((food ? TREATS[food].gold : 1) / 90), g: Guest = { nr: ++v.nr, id, gold, gift: present(rng, id, gold, food) };
    if (v.food && --v.food.n <= 0) v.food = null;
    while (v.here.length >= ROOM) { const old = v.here.shift()!; if (!old.met) v.post.push(claim(v, old)); const i = came.indexOf(old); if (i >= 0) came.splice(i, 1); else left.push(old); }
    v.here.push(g); came.push(g);
  }
  return { came, left };
}
