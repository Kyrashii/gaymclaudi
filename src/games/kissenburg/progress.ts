import type { Save } from '@kit/save';
import { HERO_ORDER, MAX_LEVEL, PATCHES, SECOND_PATCH, TALENT_LEVELS, type FoeId, type HeroId } from './sim/data';
import type { Recruit, State } from './sim/battle';
import { MISSIONS, missionIndex, missionOf, type Chapter } from './sim/maps';
import { towerLevel } from './sim/tower';
import { HEARTS, PAIRS, heartsFor, type Pair } from './sim/friends';

export interface Grown { level: number; xp: number; talents: number[]; patches: string[] }
/** Stars as bits: 1 won, 2 nobody out, 4 in time. */
export interface ProgressData {
  heroes: Partial<Record<HeroId, Grown>>; stars: Record<string, number>; hard: Record<string, number>;
  /** Buttons already collected, as tile numbers per mission. */ found: Record<string, number[]>;
  buttons: number; owned: string[]; squad: HeroId[]; tower: { best: number; paid: number }; met: FoeId[]; tips: string[]; told: string[]; speed: number; threat: boolean; ended: boolean;
  /** Friendship points by pair, talks already heard, riddles solved. */ bonds: Record<string, number>; heard: string[]; nuts: string[];
}
export const FRESH: ProgressData = { heroes: {}, stars: {}, hard: {}, found: {}, buttons: 0, owned: [], squad: ['oskar', 'lotte'], tower: { best: 0, paid: 0 }, met: [], tips: [], told: [], speed: 1, threat: false, ended: false, bonds: {}, heard: [], nuts: [] };
/** A battle that was left. Undo steps are not kept. */
export type Saved =
  | { kind: 'karte'; id: string; hard: boolean; squad: Recruit[]; seed: number; state: State; picked: number[] }
  | { kind: 'turm'; seed: number; floor: number; gifts: string[]; squad: Recruit[]; left: Partial<Record<HeroId, number>>; state: State; picked: number[] };
/** What everybody in the squad learns from a finished mission. */
const LESSON = 25;
const count = (bits: number) => (bits & 1) + ((bits >> 1) & 1) + ((bits >> 2) & 1);

/** Everything that outlives a battle. */
export class Progress {
  constructor(private save: Save<ProgressData>) { for (const h of ['oskar', 'lotte'] as const) this.data.heroes[h] ??= { level: 1, xp: 0, talents: [], patches: [] };
    // Older saves know neither friendship nor riddles, and Schnuffel only as a guest.
    this.data.bonds ??= {}; this.data.heard ??= []; this.data.nuts ??= [];
    if (this.finished) this.data.heroes.schnuffel ??= { level: 11, xp: 0, talents: [], patches: [] };
  }
  get data() { return this.save.data; }
  write() { this.save.write(); }

  get team() { return HERO_ORDER.filter((h) => this.data.heroes[h]); }
  hero(id: HeroId) { return this.data.heroes[id]!; }
  recruit(id: HeroId): Recruit { const g = this.hero(id); return { id, level: g.level, xp: g.xp, talents: [...g.talents], patches: [...g.patches] }; }

  won(id: string) { return ((this.data.stars[id] ?? 0) & 1) > 0; }
  open(id: string) { const i = missionIndex(id); return i === 0 || this.won(MISSIONS[i - 1].id); }
  get next(): Chapter { return MISSIONS.find((m) => !this.won(m.id)) ?? MISSIONS[MISSIONS.length - 1]; }
  get finished() { return this.won(MISSIONS[MISSIONS.length - 1].id); }
  get done() { return MISSIONS.filter((m) => this.won(m.id)).length; }
  get stars() { return [...Object.values(this.data.stars), ...Object.values(this.data.hard)].reduce((n, b) => n + count(b), 0); }
  get towerOpen() { return this.won('z4'); }

  /** Who may come along, best guess first. */
  choice(m: Chapter): HeroId[] { return this.team.filter((h) => h !== m.captive); }
  squadFor(m: Chapter): HeroId[] {
    if (m.cast && !this.won(m.id)) return [...m.cast];
    const all = this.choice(m), last = this.data.squad.filter((h) => all.includes(h));
    // Whoever joined last wants to play, so new friends fill the free places.
    return [...last, ...all.filter((h) => !last.includes(h)).reverse()].slice(0, Math.min(m.squad, all.length));
  }

  /* patches */
  shelf() { return Object.entries(PATCHES).map(([id, p]) => ({ id, ...p, open: this.done >= p.from, mine: this.data.owned.includes(id), on: this.team.find((h) => this.hero(h).patches.includes(id)) ?? null })); }
  buy(id: string) { const p = PATCHES[id]; if (this.data.owned.includes(id) || this.done < p.from || this.data.buttons < p.cost) return false; this.data.buttons -= p.cost; this.data.owned.push(id); this.write(); return true; }
  slots(h: HeroId) { return this.hero(h).level >= SECOND_PATCH ? 2 : 1; }
  /** Every patch exists once. Putting it on someone takes it off the last wearer. */
  sew(h: HeroId, slot: number, id: string | null) {
    if (id) for (const x of this.team) this.hero(x).patches = this.hero(x).patches.filter((p) => p !== id);
    const mine = [...this.hero(h).patches]; if (id) mine.splice(slot, slot < mine.length ? 1 : 0, id); else mine.splice(slot, 1);
    this.hero(h).patches = mine.slice(0, this.slots(h)); this.write();
  }
  /** Index of a talent that waits to be chosen, or -1. */
  pending(h: HeroId) { const g = this.hero(h); return TALENT_LEVELS.findIndex((l, i) => g.level >= l && !(g.talents[i] === 0 || g.talents[i] === 1)); }
  talent(h: HeroId, i: number, pick: number) { const g = this.hero(h); while (g.talents.length <= i) g.talents.push(-1); g.talents[i] = pick; this.write(); }

  /** Experience stays, even after a lost battle. */
  learn(list: { id: HeroId; level: number; xp: number }[], lesson = false) {
    for (const u of list) {
      const g = this.data.heroes[u.id]; if (!g) continue;
      let level = u.level, xp = u.xp + (lesson ? LESSON : 0); while (xp >= 100 && level < MAX_LEVEL) { xp -= 100; level++; }
      if (level > g.level || (level === g.level && xp > g.xp)) Object.assign(g, { level, xp: level >= MAX_LEVEL ? 0 : xp });
    }
  }
  /* friends */
  hearts(id: string) { return heartsFor(this.data.bonds[id]); }
  get bondLevels() { return Object.fromEntries(Object.entries(this.data.bonds).map(([id, n]) => [id, heartsFor(n)])); }
  /** Everybody who came along got closer, and those who helped each other most of all. Returns pairs with a new heart. */
  befriend(team: string[], near: Record<string, number>) {
    const up: { pair: Pair; hearts: number }[] = [];
    for (const pair of PAIRS) {
      if (!team.includes(pair.a) || !team.includes(pair.b)) continue;
      const old = this.data.bonds[pair.id] ?? 0, now = Math.min(HEARTS[2], old + 2 + (near[pair.id] ?? 0)); this.data.bonds[pair.id] = now;
      if (heartsFor(now) > heartsFor(old)) up.push({ pair, hearts: heartsFor(now) });
    }
    return up;
  }
  /** Talks that wait to be heard. */
  get talks() { return PAIRS.filter((p) => this.hearts(p.id) > 0 && !this.data.heard.includes(p.id) && this.data.heroes[p.a] && this.data.heroes[p.b]); }
  heard(id: string) { if (!this.data.heard.includes(id)) { this.data.heard.push(id); this.write(); } }
  crack(id: string) { if (this.data.nuts.includes(id)) return false; this.data.nuts.push(id); this.data.buttons++; this.write(); return true; }

  /** Books a won mission. Returns what is new. */
  finish(m: Chapter, hard: boolean, bits: number, picked: number[]) {
    const book = hard ? this.data.hard : this.data.stars, before = book[m.id] ?? 0, fresh = count(before | bits) - count(before), first = !(before & 1);
    book[m.id] = before | bits;
    const found = (this.data.found[m.id] ??= []), more = picked.filter((i) => !found.includes(i)); found.push(...more);
    this.data.buttons += fresh + more.length;
    let joined: HeroId | null = null;
    if (m.joins && !this.data.heroes[m.joins]) { joined = m.joins; this.data.heroes[m.joins] = { level: Math.max(1, m.level), xp: 0, talents: [], patches: [] }; }
    // Nobody falls behind on the bench.
    for (const h of this.team) { const g = this.hero(h); if (g.level < m.level) Object.assign(g, { level: m.level, xp: 0 }); }
    this.write();
    return { stars: fresh, buttons: fresh + more.length, joined, first };
  }

  /** In the dream everybody is as old as the floor needs them to be. */
  dreamer(h: HeroId, floor: number, now?: Recruit): Recruit { const l = Math.min(MAX_LEVEL, Math.max(3, towerLevel(floor) + 1)), g = this.hero(h); return { id: h, level: Math.max(l, now?.level ?? 0), xp: now && now.level >= l ? now.xp : 0, talents: g.talents.length ? [...g.talents] : [], patches: [...g.patches] }; }
  /** Books a finished floor: a button for every floor nobody has seen before. */
  climbed(floor: number) { const t = this.data.tower, pay = floor > t.paid ? 1 : 0; t.paid = Math.max(t.paid, floor); const record = floor > t.best; t.best = Math.max(t.best, floor); this.data.buttons += pay; this.write(); return { pay, record }; }
  meet(list: FoeId[]) { const fresh = list.filter((f) => !this.data.met.includes(f)); if (fresh.length) this.data.met.push(...new Set(fresh)); }
}
export const starsOf = (bits = 0) => [1, 2, 4].map((b) => (bits & b) > 0);
export { missionOf };
