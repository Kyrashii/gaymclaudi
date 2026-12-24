import { Rng } from '@kit/math';
import { BOOK, GUESTS, type BookId, type GuestId, type Recipes, type TowerId } from './data';
import { FINDS, FIND_ORDER, type FindId } from './funde';
import type { CookId } from './koch';
import { LETTERS, MAPS, mapById, type WorldId } from './maps';
import type { Setup, Snapshot, World } from './world';
import { PERKS, PERK_ORDER, type PerkId } from './zutaten';

/** The cake tour: three legs through different lands, a cake that has to last, and a kitchen put together on the way. */
export type StopKind = 'fest' | 'fein' | 'markt' | 'rast' | 'frage' | 'boss';
export interface Stop { kind: StopKind; /** Lanes of the next row that can be reached. */ to: number[] }
export interface Leg { world: WorldId; /** Rows from the start upwards, three lanes each. The last row is the boss in the middle. */ rows: (Stop | null)[][] }
export const LANES = 3, ROWS_PER_LEG = 6, LEGS = 3, CAKE = 14, GRADES = 5;
export const STOPS: Record<StopKind, { name: string; text: string }> = {
  fest: { name: 'Gartenfest', text: 'Fünf Wellen Gäste. Danach suchst du dir eine Belohnung aus.' },
  fein: { name: 'Feinschmecker', text: 'Schwerer als sonst, dafür gibt es ein Mitbringsel.' },
  markt: { name: 'Markt', text: 'Geräte, Zutaten und Torte gegen Trinkgeld.' },
  rast: { name: 'Rastplatz', text: 'Torte nachbacken oder ein Rezept üben.' },
  frage: { name: 'Begegnung', text: 'Da vorn steht jemand am Wegrand.' },
  boss: { name: 'Großer Hunger', text: 'Hier wartet der größte Appetit der Gegend.' },
};
/** What each grade adds on top of the ones before. */
export const GRADE_TEXT = ['Zum Kennenlernen.', 'Alle Gäste sind 12 % hungriger.', 'Auf Festen sind immer Feinschmecker dabei.', 'Die Torte hat vier Stücke weniger.', 'Eine Rast backt nur halb so viel nach, der Markt ist teurer.', 'Bosse haben 40 % mehr Hunger und bringen Freunde mit.'];

export type Card = { t: 'geraet'; id: TowerId } | { t: 'zutat'; id: PerkId } | { t: 'rezept'; id: BookId } | { t: 'fund'; id: FindId } | { t: 'torte'; n: number };
export interface Ware { card: Card; price: number; sold: boolean }
export type Phase =
  | { t: 'weg' } | { t: 'kampf' } | { t: 'beute'; cards: Card[]; left: number; tips: number; back: number } | { t: 'funde'; cards: Card[] }
  | { t: 'markt'; wares: Ware[] } | { t: 'rast'; cards: Card[] | null } | { t: 'frage'; id: string; said: string | null } | { t: 'ende'; won: boolean };

export interface Run {
  seed: number; grade: number; cook: CookId; legs: Leg[]; leg: number;
  /** Where the van stands; row -1 is the start of a leg. */
  row: number; lane: number; trail: number[];
  slices: number; size: number; tips: number;
  kitchen: TowerId[]; /** Everything that can turn up on this tour. */ pool: TowerId[];
  recipes: Recipes; perks: Partial<Record<PerkId, number>>; finds: FindId[]; met: string[];
  phase: Phase; /** Finds that still have to be chosen after the loot. */ owed: number;
  game: Snapshot | null; tally: { stops: number; feasts: number; served: number; thieves: number };
}
/** What a tour hands to the rules of a single map. */
export interface Feast { waves: string[]; hunger: number; coins: number; slices: number; size: number; perks: Partial<Record<PerkId, number>>; finds: FindId[]; gourmets: number; boss: number; stop: string }

export const CRATES: { name: string; things: TowerId[] }[] = [
  { name: 'Klebrig und scharf', things: ['toaster', 'honig', 'pfeffer'] },
  { name: 'Eisig und knusprig', things: ['toaster', 'eis', 'muffin'] },
  { name: 'Heiß und fein', things: ['toaster', 'tee', 'honig'] },
  { name: 'Kino und Pudding', things: ['popcorn', 'pudding', 'pfeffer'] },
  { name: 'Schweres Geschütz', things: ['nuss', 'muffin', 'eis'] },
];
/** Three crates to start with, all of them made of things the player knows. */
export function crates(pool: TowerId[], seed: number) {
  const can = CRATES.filter((c) => c.things.every((t) => pool.includes(t)));
  return new Rng(seed * 7 + 5).shuffle([...can]).slice(0, 3);
}

/* ------------------------------------------------ the road */
/** Three walkers wander upwards; wherever they pass there is a stop. Their ways never cross. */
function makeLeg(rng: Rng, world: WorldId): Leg {
  const rows: (Stop | null)[][] = Array.from({ length: ROWS_PER_LEG }, () => Array.from({ length: LANES }, () => null)), top = ROWS_PER_LEG - 2;
  const at = (r: number, l: number) => (rows[r][l] ??= { kind: 'fest', to: [] });
  for (let w = 0; w < 4; w++) {
    let l = w < LANES ? w : rng.int(0, LANES - 1);
    for (let r = 0; r < top; r++) {
      const s = at(r, l), free = [l - 1, l, l + 1].filter((n) => n >= 0 && n < LANES && !(n !== l && rows[r][n]?.to.includes(l)));
      const n = rng.pick(free); if (!s.to.includes(n)) s.to.push(n); at(r + 1, n); l = n;
    }
    at(top, l).to = [1];
  }
  rows[ROWS_PER_LEG - 1][1] = { kind: 'boss', to: [] };
  const deal = (r: number, bag: StopKind[]) => { const pack = rng.shuffle([...bag]); let i = 0; for (const s of rows[r]) if (s) s.kind = pack[i++ % pack.length]; };
  deal(1, ['frage', 'fest', rng.chance(0.5) ? 'frage' : 'fest']); deal(2, ['fein', 'markt', rng.chance(0.5) ? 'fest' : 'frage']); deal(3, ['fest', 'fest', rng.chance(0.5) ? 'fein' : 'frage']); deal(4, ['rast', 'markt', 'rast']);
  if (!rows[4].some((s) => s?.kind === 'rast')) rows[4].find((s) => s)!.kind = 'rast';
  for (const row of rows) for (const s of row) s?.to.sort();
  return { world, rows };
}

export function newRun(o: { seed: number; grade: number; cook: CookId; crate: TowerId[]; pool: TowerId[]; worlds: WorldId[] }): Run {
  const rng = new Rng(o.seed), worlds = [...o.worlds];
  // The lands come in their usual order.
  while (worlds.length > LEGS) worlds.splice(rng.int(0, worlds.length - 1), 1);
  while (worlds.length < LEGS) worlds.splice(rng.int(0, worlds.length - 1), 0, worlds[rng.int(0, worlds.length - 1)]);
  const size = CAKE - (o.grade >= 3 ? 4 : 0);
  return {
    seed: o.seed, grade: o.grade, cook: o.cook, legs: worlds.map((w) => makeLeg(rng, w)), leg: 0, row: -1, lane: 1, trail: [], slices: size, size, tips: 20,
    kitchen: [...o.crate], pool: [...o.pool], recipes: {}, perks: {}, finds: [], met: [], phase: { t: 'weg' }, owed: 0, game: null, tally: { stops: 0, feasts: 0, served: 0, thieves: 0 },
  };
}
export const stopAt = (r: Run) => (r.row < 0 ? null : r.legs[r.leg].rows[r.row][r.lane]);
export const ways = (r: Run): number[] => (r.phase.t !== 'weg' ? [] : r.row < 0 ? r.legs[r.leg].rows[0].flatMap((s, i) => (s ? [i] : [])) : stopAt(r)!.to);
/** A dice of its own for every stop, so that coming back later changes nothing. */
export const dice = (r: Run, salt: number) => new Rng(r.seed * 31 + r.leg * 1009 + (r.row + 1) * 131 + r.lane * 17 + salt * 7919);

/* ------------------------------------------------ feasts */
/** Guests each land sends, from easy to hard. */
const COST: Record<string, number> = { a: 1, k: 2, s: 3.4, w: 1.7, m: 1.6, r: 3.2, c: 4, v: 4.6, f: 3, i: 6, b: 8, l: 2.8, p: 5, e: 20, h: 6, q: 13, g: 6.5 };
const BOSS: Record<WorldId, string> = { wiese: 'D', strand: 'K', fest: 'L', winter: 'B', stube: 'Q' };
/** How far along the whole tour is, 0 to 1. */
export const far = (r: Run) => (r.leg * ROWS_PER_LEG + Math.max(0, r.row)) / (LEGS * ROWS_PER_LEG - 1);

/** The feast at a stop of the next row, before anybody goes there. */
export const ahead = (r: Run, lane: number) => feastOf({ ...r, row: r.row + 1, lane });
export function feastOf(r: Run): Setup {
  const rng = dice(r, 1), leg = r.legs[r.leg], kind = stopAt(r)!.kind, boss = kind === 'boss', fein = kind === 'fein', k = far(r);
  const maps = MAPS.filter((m) => m.world === leg.world), map = boss ? maps[4] : rng.pick(maps.slice(0, r.leg ? 5 : 4)), id = `${map.id}${rng.chance(0.5) ? '~' : ''}`;
  const letters = [...new Set(maps.slice(0, r.leg ? 5 : 3).flatMap((m) => [...m.waves.join('').replace(/[^a-z]/g, '')]))].filter((l) => COST[l] <= 5 + k * 26);
  const n = 5, waves: string[] = [];
  for (let i = 0; i < n; i++) {
    const pick = rng.shuffle([...letters]).slice(0, i === 0 ? 1 : i === n - 1 ? 3 : 2), budget = (11 + i * 7) * (1 + k * 0.9) * (fein ? 1.12 : 1) * (boss && i === n - 1 ? 0.55 : 1);
    waves.push([...(boss && i === n - 1 ? [`${BOSS[leg.world]}1`] : []), ...pick.map((l, j) => `${j && rng.chance(0.5) ? '+' : ''}${l}${Math.max(l === 'e' || l === 'q' ? 1 : 2, Math.min(34, Math.round(budget / pick.length / COST[l])))}`)].join(' '));
  }
  // Every boss was made for the end of its own land; on a tour it comes earlier or later.
  const want = [5000, 20000, 48000][r.leg] * (r.grade >= 5 ? 1.4 : 1);
  if (boss && r.grade >= 5) waves[n - 1] += ` +${rng.pick(letters.filter((l) => COST[l] < 5))}8`;
  const hunger = (1.8 + 15 * k ** 1.7) * (r.grade >= 1 ? 1.12 : 1) * (fein ? 1.08 : 1);
  return {
    map: id, mode: 'tour', recipes: { ...r.recipes }, kitchen: [...r.kitchen], seed: rng.int(1, 1e6), cook: r.cook,
    tour: { waves, hunger, coins: Math.round((230 + 470 * k) / 10) * 10, slices: r.slices, size: r.size, perks: { ...r.perks }, finds: [...r.finds], gourmets: fein ? 2 : r.grade >= 2 ? 1 : 0, boss: want / (GUESTS[LETTERS[BOSS[leg.world]]].hunger * hunger), stop: boss ? mapById(map.id).name : STOPS[kind].name },
  };
}

/* ------------------------------------------------ what there is to gain */
const shown = (c: Card) => ('id' in c ? `${c.t}${c.id}` : c.t);
const newThing = (r: Run, rng: Rng): Card | null => { const can = r.pool.filter((t) => !r.kitchen.includes(t)); return can.length ? { t: 'geraet', id: rng.pick(can) } : null; };
const newPerk = (r: Run, rng: Rng): Card => ({ t: 'zutat', id: rng.pick(PERK_ORDER.filter((id) => id !== 'nachbacken' && (r.perks[id] ?? 0) < PERKS[id].max && (PERKS[id].needs !== 'pudding' || r.kitchen.includes('pudding')))) });
const newRecipe = (r: Run, rng: Rng): Card | null => { const can = (['kueche', 'koch', ...r.kitchen] as BookId[]).filter((id) => (r.recipes[id] ?? 0) < BOOK[id].length); return can.length ? { t: 'rezept', id: rng.pick(can) } : null; };
const newFind = (r: Run, rng: Rng, boss: boolean): Card | null => { const can = FIND_ORDER.filter((id) => !!FINDS[id].boss === boss && !r.finds.includes(id)); return can.length ? { t: 'fund', id: rng.pick(can) } : null; };
function draw(n: number, make: (i: number) => Card | null) {
  const out: Card[] = [];
  for (let i = 0; i < 60 && out.length < n; i++) { const c = make(out.length); if (c && !out.some((o) => shown(o) === shown(c))) out.push(c); }
  return out;
}
const loot = (r: Run) => { const rng = dice(r, 2); return draw(3 + Number(r.finds.includes('kleeblatt')), (i) => (i === 0 && r.kitchen.length < 7 ? newThing(r, rng) ?? newPerk(r, rng) : i === 1 ? newPerk(r, rng) : rng.chance(0.55) ? newRecipe(r, rng) : rng.chance(0.4) ? newThing(r, rng) : newPerk(r, rng))); };
const finds = (r: Run, boss: boolean) => { const rng = dice(r, 3); return draw(boss ? 3 : 2, () => newFind(r, rng, boss) ?? newFind(r, rng, false) ?? newPerk(r, rng)); };

/** Puts a card into the van. */
export function gain(r: Run, c: Card) {
  if (c.t === 'geraet') { if (!r.kitchen.includes(c.id)) r.kitchen.push(c.id); }
  else if (c.t === 'zutat') r.perks[c.id] = (r.perks[c.id] ?? 0) + 1;
  else if (c.t === 'rezept') { const mods = BOOK[c.id][r.recipes[c.id] ?? 0].mods; r.recipes[c.id] = (r.recipes[c.id] ?? 0) + 1; if (mods.cake) { r.size += mods.cake; r.slices += mods.cake; } }
  else if (c.t === 'torte') heal(r, c.n);
  else { r.finds.push(c.id); if (c.id === 'pranke') { r.size += 5; r.slices += 5; } }
}
export function heal(r: Run, n: number) { const was = r.slices; r.slices = Math.max(1, Math.min(r.size, r.slices + n)); return r.slices - was; }
export const restHeal = (r: Run) => Math.max(1, Math.round(r.size * (r.grade >= 4 ? 0.2 : 0.4)));

/* ------------------------------------------------ from stop to stop */
/** Drives to a lane of the next row. */
export function drive(r: Run, lane: number, encounters: string[]) {
  if (!ways(r).includes(lane)) return false;
  r.row++; r.lane = lane; r.trail.push(lane); r.tally.stops++;
  const kind = stopAt(r)!.kind, rng = dice(r, 4);
  if (kind === 'markt') r.phase = { t: 'markt', wares: market(r) };
  else if (kind === 'rast') r.phase = { t: 'rast', cards: null };
  else if (kind === 'frage') { let can = encounters.filter((id) => !r.met.includes(id)); if (!can.length) can = encounters; const id = rng.pick(can); r.met.push(id); r.phase = { t: 'frage', id, said: null }; }
  else { r.phase = { t: 'kampf' }; r.game = null; }
  return true;
}
function market(r: Run): Ware[] {
  const rng = dice(r, 5), rate = (r.grade >= 4 ? 1.25 : 1) * (r.finds.includes('rabattheft') ? 0.5 : 1), base = { geraet: 42, zutat: 34, rezept: 28, fund: 75, torte: 26 };
  const cards = draw(6, (i) => (i === 0 ? newThing(r, rng) ?? newRecipe(r, rng) : i === 1 || i === 2 ? newPerk(r, rng) : i === 3 ? newRecipe(r, rng) ?? newPerk(r, rng) : i === 4 ? newFind(r, rng, false) ?? newPerk(r, rng) : { t: 'torte', n: 3 }));
  return cards.map((card) => ({ card, price: Math.round(base[card.t] * rate * rng.range(0.88, 1.12)), sold: false }));
}
export function buy(r: Run, i: number) {
  const w = r.phase.t === 'markt' ? r.phase.wares[i] : null;
  if (!w || w.sold || w.price > r.tips || (w.card.t === 'torte' && r.slices >= r.size)) return false;
  r.tips -= w.price; w.sold = true; gain(r, w.card); return true;
}
/** Practising: three recipes to choose from. */
export function practise(r: Run) { const rng = dice(r, 6); if (r.phase.t === 'rast') r.phase.cards = draw(3, () => newRecipe(r, rng)); }
/** Bakes some of the cake again. */
export function bake(r: Run) { if (r.phase.t !== 'rast') return 0; const n = heal(r, restHeal(r)); leave(r); return n; }
/** Back on the road, or on to the next land after a boss. */
export function leave(r: Run) {
  if (r.owed > 0) { r.owed--; const cards = finds(r, stopAt(r)?.kind === 'boss'); if (cards.length) { r.phase = { t: 'funde', cards }; return; } }
  if (stopAt(r)?.kind === 'boss') {
    if (r.leg >= LEGS - 1) { r.phase = { t: 'ende', won: true }; return; }
    r.leg++; r.row = -1; r.lane = 1; r.trail = []; heal(r, Math.ceil(r.size * 0.3));
  }
  r.phase = { t: 'weg' };
}
/** Books a finished feast. */
export function feasted(r: Run, w: World) {
  const kind = stopAt(r)!.kind; r.game = null; r.tally.served += w.served; r.tally.thieves += w.thieves;
  if (w.phase !== 'won') { r.slices = 0; r.phase = { t: 'ende', won: false }; return; }
  const lost = r.slices - Math.min(r.slices, w.slices); r.tally.feasts++;
  r.size = w.cakeSize; r.slices = Math.min(r.size, w.slices);
  const back = r.finds.includes('postkarte') ? heal(r, 1) : 0, tips = Math.round((kind === 'boss' ? 46 : kind === 'fein' ? 32 : 22) + 12 * far(r) + (lost ? 0 : 8));
  r.tips += tips; r.owed = kind === 'boss' && r.leg >= LEGS - 1 ? 0 : kind === 'fest' ? 0 : 1;
  if (kind === 'boss' && r.leg >= LEGS - 1) { r.phase = { t: 'ende', won: true }; return; }
  r.phase = { t: 'beute', cards: loot(r), left: r.finds.includes('gabel') ? 2 : 1, tips, back };
}
/** Takes a card from the loot or a find; null drives on without. */
export function pick(r: Run, i: number | null) {
  const p = r.phase;
  if (p.t === 'rast' && p.cards) { if (i === null) { p.cards = null; return; } gain(r, p.cards[i]); leave(r); return; }
  if (p.t !== 'beute' && p.t !== 'funde') return;
  if (i === null) { if (p.t === 'beute') r.tips += 10; leave(r); return; }
  gain(r, p.cards[i]); p.cards.splice(i, 1);
  if (p.t === 'beute' && --p.left > 0 && p.cards.length) return;
  leave(r);
}
/** Guests of the feast at a stop, for the preview. */
export const guestsOf = (s: Setup): GuestId[] => [...new Set((s.tour?.waves ?? []).join('').replace(/[^a-zA-Z]/g, ''))].map((l) => LETTERS[l]);
