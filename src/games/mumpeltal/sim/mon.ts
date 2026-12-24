import type { Rng } from '@kit/math';
import { MOVES, type MoveId, type Stat, type Status } from '../data/moves';
import { SPECIES, type SpeciesId } from '../data/species';
import type { ItemId } from '../data/items';

export const NATURES = [
  { name: 'ausgeglichen', up: null, down: null }, { name: 'mutig', up: 'kraft', down: 'schutz' }, { name: 'stur', up: 'kraft', down: 'tempo' }, { name: 'gemütlich', up: 'schutz', down: 'tempo' },
  { name: 'vorsichtig', up: 'schutz', down: 'kraft' }, { name: 'flink', up: 'tempo', down: 'kraft' }, { name: 'zappelig', up: 'tempo', down: 'schutz' },
] as const satisfies readonly { name: string; up: Stat | null; down: Stat | null }[];

export const TOP = 60;
/** One creature as it is stored in the save. */
export interface Mon {
  uid: number;
  id: SpeciesId;
  nick?: string;
  lvl: number;
  xp: number;
  hp: number;
  /** Talent stars 0..3 for each of the four values. */
  gifts: [number, number, number, number];
  nature: number;
  moves: MoveId[];
  status?: Status;
  charm?: ItemId;
  /** Golden ones are rare. */
  gold?: boolean;
  /** 0..100, grows with fights, petting and food. */
  heart: number;
  from: string;
}

export const xpFor = (lvl: number) => Math.floor(0.8 * lvl ** 3);
export const maxHp = (m: Mon) => Math.floor(((2 * SPECIES[m.id].base[0] + m.gifts[0] * 7) * m.lvl) / 100) + m.lvl + 12;
export function stat(m: Mon, s: Stat) {
  const i = s === 'kraft' ? 1 : s === 'schutz' ? 2 : 3, n = NATURES[m.nature], charm = (s === 'kraft' && m.charm === 'chili') || (s === 'schutz' && m.charm === 'kiesel') ? 1.14 : s === 'tempo' && m.charm === 'feder' ? 1.2 : 1;
  return Math.floor((((2 * SPECIES[m.id].base[i] + m.gifts[i] * 7) * m.lvl) / 100 + 5) * (n.up === s ? 1.1 : n.down === s ? 0.9 : 1) * charm);
}
export const nameOf = (m: Mon) => m.nick || SPECIES[m.id].name;
export const alive = (m: Mon) => m.hp > 0;
/** Everything the species knows by this level, latest last. */
export const known = (id: SpeciesId, lvl: number): MoveId[] => [...new Set(SPECIES[id].learn.filter(([l]) => l <= lvl).map(([, x]) => x))];

/** The set a creature brings along: a free move, the strongest of its own element, something useful, something new. */
export function pickMoves(id: SpeciesId, lvl: number): MoveId[] {
  const all = known(id, lvl), out: MoveId[] = [], take = (x?: MoveId) => { if (x && !out.includes(x) && out.length < 4) out.push(x); };
  const free = all.filter((x) => MOVES[x].cost === 0), rest = all.filter((x) => MOVES[x].cost > 0);
  take(free.find((x) => MOVES[x].type === SPECIES[id].types[0]) ?? free[0]);
  for (const x of [...rest].reverse()) take(x);
  for (const x of free) take(x);
  return out;
}

export function makeMon(rng: Rng, id: SpeciesId, lvl: number, from = '', o: Partial<Mon> = {}): Mon {
  const g = () => (rng.chance(0.12) ? 3 : rng.chance(0.3) ? 2 : rng.chance(0.55) ? 1 : 0);
  const m: Mon = { uid: Math.floor(rng.next() * 2 ** 48), id, lvl, xp: xpFor(lvl), hp: 0, gifts: [g(), g(), g(), g()], nature: rng.int(0, NATURES.length - 1), moves: pickMoves(id, lvl), heart: 10, from, gold: rng.chance(1 / 128) || undefined, ...o };
  m.hp = maxHp(m);
  return m;
}

/** Adds experience. Returns the levels gained and moves that became available. */
export function gainXp(m: Mon, xp: number): { levels: number; learned: MoveId[] } {
  const from = m.lvl, before = maxHp(m), learned: MoveId[] = [];
  if (m.lvl >= TOP) return { levels: 0, learned };
  m.xp += xp;
  while (m.lvl < TOP && m.xp >= xpFor(m.lvl + 1)) {
    m.lvl++;
    for (const [l, x] of SPECIES[m.id].learn) if (l === m.lvl && !m.moves.includes(x)) { learned.push(x); if (m.moves.length < 4) m.moves.push(x); }
  }
  if (m.hp > 0) m.hp += maxHp(m) - before;
  return { levels: m.lvl - from, learned };
}

export const canEvolve = (m: Mon) => { const e = SPECIES[m.id].evo; return e && m.lvl >= e.at ? e.to : null; };
export function evolve(m: Mon): MoveId[] {
  const to = canEvolve(m);
  if (!to) return [];
  const before = maxHp(m), old = new Set(m.moves);
  m.id = to;
  if (m.hp > 0) m.hp += maxHp(m) - before;
  // Attacks of the new shape that were not possible before.
  const fresh = SPECIES[to].learn.filter(([l, x]) => l === m.lvl && !old.has(x)).map(([, x]) => x);
  for (const x of fresh) if (m.moves.length < 4) m.moves.push(x);
  return fresh;
}
export const heal = (m: Mon) => { m.hp = maxHp(m); m.status = undefined; };
