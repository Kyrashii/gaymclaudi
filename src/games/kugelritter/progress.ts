import type { Save } from '@kit';
import { ARMORS, TABLE_ORDER, UPS, crests, dailyFor, type Daily, type ArmorId, type Crest, type UpId } from './sim/data';
import type { TableId } from './sim/table';
import type { Setup, Snapshot } from './sim/world';

export interface TableLog { done: string[]; crests: string[]; best: number; beaten: boolean; games: number }
export const EMPTY: TableLog = { done: [], crests: [], best: 0, beaten: false, games: 0 };
export const FRESH = {
  coins: 0, armor: 'eisen' as ArmorId, owned: ['eisen'] as ArmorId[], ups: {} as Partial<Record<UpId, number>>, table: 'wald' as TableId,
  tables: {} as Partial<Record<TableId, TableLog>>, hints: true, /** Any touch moves both flippers. */ oneThumb: false,
  /** The roll of the day: best score today, days in a row with the goal reached. */
  daily: { day: '', best: 0, won: false, streak: 0, last: '' },
};
const stamp = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const NO_RUN = { run: null as Snapshot | null };
export interface Result { crests: Crest[]; record: boolean; coins: number; /** Coins for reaching the goal of the day, the first time only. */ prize?: number }

/** Everything that outlives a game. */
export class Progress {
  constructor(private save: Save<typeof FRESH>) {}
  get data() { return this.save.data; }
  write() { this.save.write(); }
  log(t: TableId): TableLog { return { ...EMPTY, ...this.data.tables[t] }; }
  open(t: TableId) { const i = TABLE_ORDER.indexOf(t); return i === 0 || this.log(TABLE_ORDER[i - 1]).beaten; }
  get crests() { return TABLE_ORDER.reduce((n, t) => n + this.log(t).crests.length, 0); }
  get crowns() { return TABLE_ORDER.filter((t) => this.log(t).beaten).length; }

  setup(table: TableId, hard: boolean): Setup { const d = this.data; return { table, armor: d.armor, ups: { ...d.ups }, hard: hard && this.log(table).beaten, done: [...this.log(table).done] }; }
  /** Today's roll with the player's own result. */
  today(now = new Date()): Daily & { best: number; won: boolean; streak: number } {
    const day = stamp(now), d = this.data.daily, before = new Date(now); before.setDate(now.getDate() - 1);
    const mine = d.day === day, alive = d.last === day || d.last === stamp(before);
    return { ...dailyFor(day), best: mine ? d.best : 0, won: mine && d.won, streak: alive ? d.streak : 0 };
  }
  dailySetup(now = new Date()): Setup { const t = this.today(now), d = this.data; return { table: t.table, armor: d.armor, ups: { ...d.ups }, hard: false, done: [], seed: t.seed, twists: t.twists, day: t.day }; }
  /** The next table opens the moment the boss falls, not only after the last ball. */
  beat(t: TableId) { if (this.log(t).beaten) return false; this.data.tables[t] = { ...this.log(t), beaten: true }; this.write(); return true; }

  /** Books a finished or abandoned game. */
  finish(run: Snapshot, now = new Date()): Result {
    if (run.setup.day) return this.finishDaily(run, now);
    const { table } = run.setup, old = this.log(table), done = [...new Set([...old.done, ...run.setup.done, ...run.runDone])], stats = { ...run.stats, score: run.score };
    const news = crests(table).filter((c) => !old.crests.includes(c.id) && c.ok(stats, done.length)), coins = Math.round(run.coins) + news.length * 20;
    this.data.tables[table] = { done, crests: [...old.crests, ...news.map((c) => c.id)], best: Math.max(old.best, run.score), beaten: old.beaten || stats.bossWon, games: old.games + 1 };
    this.data.coins += coins; this.data.table = table;
    this.write();
    return { crests: news, record: run.score > old.best && old.games > 0, coins };
  }

  /** A roll of the day pays coins, but leaves errands and crests of the table alone. */
  private finishDaily(run: Snapshot, now: Date): Result {
    const t = this.today(now), d = this.data.daily; let coins = Math.round(run.coins), prize = 0;
    if (run.setup.day !== t.day) { this.data.coins += coins; this.write(); return { crests: [], record: false, coins }; }
    const record = run.score > t.best && t.best > 0, won = run.score >= t.goal && !t.won;
    if (won) { d.streak = t.streak + 1; d.last = t.day; prize = 60 + 10 * Math.min(7, d.streak); coins += prize; }
    d.day = t.day; d.best = Math.max(t.best, run.score); d.won = t.won || won;
    this.data.coins += coins; this.write();
    return { crests: [], record, coins, prize };
  }

  cost(id: UpId): number | null { return UPS[id].costs[this.data.ups[id] ?? 0] ?? null; }
  buyUp(id: UpId) { const c = this.cost(id); if (c === null || c > this.data.coins) return false; this.data.coins -= c; this.data.ups[id] = (this.data.ups[id] ?? 0) + 1; this.write(); return true; }
  /** Puts armour on, and pays for it the first time. */
  wear(id: ArmorId) {
    const d = this.data, a = ARMORS[id];
    if (!d.owned.includes(id)) { if (this.crests < a.crests || d.coins < a.cost) return false; d.coins -= a.cost; d.owned.push(id); }
    d.armor = id; this.write(); return true;
  }
  /** Something in the smithy can be paid for right now. */
  get shopping() { const d = this.data; return (Object.keys(UPS) as UpId[]).some((u) => { const c = this.cost(u); return c !== null && c <= d.coins; }) || (Object.keys(ARMORS) as ArmorId[]).some((a) => !d.owned.includes(a) && ARMORS[a].crests <= this.crests && ARMORS[a].cost <= d.coins); }
}
