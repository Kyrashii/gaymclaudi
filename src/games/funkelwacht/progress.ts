import type { Save } from '@kit/save';
import { Rng } from '@kit/math';
import { BONDS, DREAMS, FRIENDS, HEROES, MOONS, PERMS, QUESTS, STAGE_ORDER, TOP_LEVEL, WEAPONS, type Best, type DreamId, type FoeId, type HeroId, type PermId, type StageId, type Totals, type WeaponId } from './sim/data';
import type { RunSetup, World } from './sim/world';
import { CHAPTERS } from './story';

export interface ProgressData { dust: number; perms: Partial<Record<PermId, number>>; heroes: HeroId[]; totals: Totals; best: Best; done: string[]; hero: HeroId; stage: StageId; hints: boolean; /** Asleep per kind. */ book: Partial<Record<FoeId, number>>; /** Gifts that have been seen shining. */ shone: WeaponId[]; /** Highest moon phase won per place. */ moons: Partial<Record<StageId, number>>; /** The friend who comes along. */ pal: FoeId | null; /** Best result of the last night of the day that was played. */ daily: { day: string; best: number; row: number }; /** How close each hero is, in points. */ bond: Partial<Record<HeroId, number>>; /** Chapters of the story that were shown. */ told: string[] }
export const FRESH: ProgressData = {
  dust: 0, perms: {}, heroes: ['fox'], done: [], hero: 'fox', stage: 'garten', hints: true, book: {}, shone: [], moons: {}, pal: null, daily: { day: '', best: 0, row: 0 }, bond: {}, told: [],
  totals: { sleep: 0, lanterns: 0, dust: 0, bosses: 0, nights: 0, chests: 0, guests: 0, thieves: 0, dailies: 0 },
  best: { minutes: 0, level: 0, sleep: 0, lanterns: 0, evos: 0, won: [], endless: 0, moon: 0, met: 0, friends: 0, dreams: 0, bond: 0 },
};

export const DAILY_DUST = 60;
const DAY = 24 * 3600e3;
const dayBefore = (day: string) => new Date(Date.parse(`${day}T12:00Z`) - DAY).toISOString().slice(0, 10);
/** The calendar day where the player is. */
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** One night per calendar day, the same for everyone who has the same places open. Heroes are lent, so it is also a way to try them. */
export function nightOfTheDay(day: string, open: StageId[]): RunSetup {
  const rng = new Rng(Math.floor(Date.parse(`${day}T12:00Z`) / DAY) * 7919), hero = rng.pick(Object.keys(HEROES) as HeroId[]), dream = rng.pick((Object.keys(DREAMS) as DreamId[]).filter((d) => d !== 'freund' && d !== 'hand')), gift = rng.pick((Object.keys(WEAPONS) as WeaponId[]).filter((w) => w !== HEROES[hero].weapon));
  return { hero, stage: rng.pick(open), endless: false, perms: { kraft: 3, herz: 3, fell: 1, pfoten: 2, weite: 2, eile: 2 }, seed: Math.floor(rng.next() * 1e9), daily: { day, dream, gift } };
}

/** Everything that survives a night. */
export class Progress {
  constructor(private save: Save<ProgressData>) {
    this.data.pal ??= null;
    // Whoever played before there was a story has the chapters of their places in the book.
    if (this.data.totals.nights && !this.data.told.length) this.data.told = ['start', ...STAGE_ORDER.filter((s) => this.data.best.won.includes(s)).flatMap((s) => [s, `${s}!`])].filter((c) => CHAPTERS[c]);
    // Heroes joined quests that older saves had already finished.
    for (const id of this.data.done) { const hero = QUESTS[id]?.hero; if (hero && !this.hasHero(hero)) this.data.heroes.push(hero); }
  }
  get data() { return this.save.data; }
  write() { this.save.write(); }
  hasHero(h: HeroId) { return this.data.heroes.includes(h); }
  hasStage(s: StageId) { const i = STAGE_ORDER.indexOf(s); return i === 0 || this.data.best.won.includes(STAGE_ORDER[i - 1]); }
  isFriend(f: FoeId) { return !!FRIENDS[f] && (this.data.book[f] ?? 0) >= FRIENDS[f]!.need; }
  friends() { return (Object.keys(FRIENDS) as FoeId[]).filter((f) => this.isFriend(f)); }
  /** Hearts of a hero, 0 to 5. */
  rank(h: HeroId) { return BONDS.filter((b) => (this.data.bond[h] ?? 0) >= b.need).length; }
  /** Which of these chapters are still new. They count as told from now on. */
  fresh(...ids: string[]) { const list = ids.filter((id) => CHAPTERS[id] && !this.data.told.includes(id)); if (list.length) { this.data.told.push(...list); this.write(); } return list; }
  /** Phases open one after the other: win one to try the next. */
  topMoon(s: StageId) { return this.data.best.won.includes(s) ? Math.min(MOONS.length - 1, (this.data.moons[s] ?? 0) + 1) : 0; }
  canBuy(id: PermId) { const cost = PERMS[id].costs[this.data.perms[id] ?? 0]; return cost !== undefined && cost <= this.data.dust; }
  buy(id: PermId) {
    if (!this.canBuy(id)) return false;
    const n = this.data.perms[id] ?? 0;
    this.data.dust -= PERMS[id].costs[n]; this.data.perms[id] = n + 1;
    this.write();
    return true;
  }

  /** Books a finished night. Returns what is new. */
  finish(w: World) {
    const d = this.data, t = d.totals, b = d.best, won = w.phase === 'won', dust = Math.round((w.dust + Math.floor(w.time / 12)) * (1 + w.moon * 0.3)), stagesBefore = STAGE_ORDER.filter((s) => this.hasStage(s)).length, friendsBefore = this.friends(), { daily } = w.setup;
    d.dust += dust; t.dust += dust; t.sleep += w.sleep; t.lanterns += w.lit; t.bosses += w.bosses; t.chests += w.chests; t.nights++; t.guests += w.guests; t.thieves += w.thieves;
    for (const [id, n] of Object.entries(w.tally) as [FoeId, number][]) d.book[id] = (d.book[id] ?? 0) + n;
    for (const x of w.weapons) if (x.level > TOP_LEVEL && !d.shone.includes(x.id)) d.shone.push(x.id);
    const friends = this.friends().filter((f) => !friendsBefore.includes(f)), first = !!daily && d.daily.day !== daily.day, record = !!daily && (first || w.score > d.daily.best);
    if (friends.length && !d.pal) d.pal = friends[0];
    if (first) { d.daily = { day: daily.day, best: 0, row: d.daily.day === dayBefore(daily.day) ? d.daily.row + 1 : 1 }; t.dailies++; d.dust += DAILY_DUST; }
    if (daily && record) d.daily.best = w.score;
    b.friends = this.friends().length; b.dreams = Math.max(b.dreams, w.dreams.length);
    b.met = Object.keys(d.book).length;
    b.minutes = Math.max(b.minutes, w.time / 60); b.level = Math.max(b.level, w.level); b.sleep = Math.max(b.sleep, w.sleep); b.lanterns = Math.max(b.lanterns, w.lit); b.evos = Math.max(b.evos, w.evos);
    if (w.setup.endless) b.endless = Math.max(b.endless, w.time / 60);
    if (won && !b.won.includes(w.setup.stage)) b.won.push(w.setup.stage);
    // Only heroes of your own grow closer. The night of the day may lend one.
    const { hero } = w.setup, was = this.rank(hero), gained = this.hasHero(hero) ? Math.round(w.time / 60 + w.lit * 0.5 + (won ? 4 : 0)) : 0;
    if (gained) d.bond[hero] = (d.bond[hero] ?? 0) + gained;
    b.bond = Math.max(b.bond, this.rank(hero));
    const moonsBefore = this.topMoon(w.setup.stage);
    if (won) { d.moons[w.setup.stage] = Math.max(d.moons[w.setup.stage] ?? 0, w.moon); b.moon = Math.max(b.moon, w.moon); }
    const quests: string[] = [];
    for (const [id, q] of Object.entries(QUESTS)) if (!d.done.includes(id) && q.read(t, b) >= q.goal) { d.done.push(id); d.dust += q.dust; quests.push(id); if (q.hero && !this.hasHero(q.hero)) d.heroes.push(q.hero); }
    const stage = STAGE_ORDER.filter((s) => this.hasStage(s)).length > stagesBefore ? STAGE_ORDER[stagesBefore] : null;
    if (stage) d.stage = stage;
    this.write();
    return { bond: gained ? { gained, up: this.rank(hero) > was } : null, won, dust: dust + (first ? DAILY_DUST : 0), quests, stage, friends, daily: daily ? { score: w.score, best: d.daily.best, record, row: d.daily.row } : null, moon: this.topMoon(w.setup.stage) > moonsBefore ? this.topMoon(w.setup.stage) : null };
  }
}
