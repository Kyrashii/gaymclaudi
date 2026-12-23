import type { Save } from '@kit/save';
import { PERMS, QUESTS, STAGE_ORDER, type Best, type HeroId, type PermId, type StageId, type Totals } from './sim/data';
import type { World } from './sim/world';

export interface ProgressData { dust: number; perms: Partial<Record<PermId, number>>; heroes: HeroId[]; totals: Totals; best: Best; done: string[]; hero: HeroId; stage: StageId; hints: boolean }
export const FRESH: ProgressData = {
  dust: 0, perms: {}, heroes: ['fox'], done: [], hero: 'fox', stage: 'garten', hints: true,
  totals: { sleep: 0, lanterns: 0, dust: 0, bosses: 0, nights: 0, chests: 0 },
  best: { minutes: 0, level: 0, sleep: 0, lanterns: 0, evos: 0, won: [], endless: 0 },
};

/** Everything that survives a night. */
export class Progress {
  constructor(private save: Save<ProgressData>) {}
  get data() { return this.save.data; }
  write() { this.save.write(); }
  hasHero(h: HeroId) { return this.data.heroes.includes(h); }
  hasStage(s: StageId) { const i = STAGE_ORDER.indexOf(s); return i === 0 || this.data.best.won.includes(STAGE_ORDER[i - 1]); }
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
    const d = this.data, t = d.totals, b = d.best, won = w.phase === 'won', dust = w.dust + Math.floor(w.time / 12), stagesBefore = STAGE_ORDER.filter((s) => this.hasStage(s)).length;
    d.dust += dust; t.dust += dust; t.sleep += w.sleep; t.lanterns += w.lit; t.bosses += w.bosses; t.chests += w.chests; t.nights++;
    b.minutes = Math.max(b.minutes, w.time / 60); b.level = Math.max(b.level, w.level); b.sleep = Math.max(b.sleep, w.sleep); b.lanterns = Math.max(b.lanterns, w.lit); b.evos = Math.max(b.evos, w.evos);
    if (w.setup.endless) b.endless = Math.max(b.endless, w.time / 60);
    if (won && !b.won.includes(w.setup.stage)) b.won.push(w.setup.stage);
    const quests: string[] = [];
    for (const [id, q] of Object.entries(QUESTS)) if (!d.done.includes(id) && q.read(t, b) >= q.goal) { d.done.push(id); d.dust += q.dust; quests.push(id); if (q.hero && !this.hasHero(q.hero)) d.heroes.push(q.hero); }
    const stage = STAGE_ORDER.filter((s) => this.hasStage(s)).length > stagesBefore ? STAGE_ORDER[stagesBefore] : null;
    if (stage) d.stage = stage;
    this.write();
    return { won, dust, quests, stage };
  }
}
