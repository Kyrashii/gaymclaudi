import type { Save } from '@kit/save';
import { MOONS, PERMS, QUESTS, STAGE_ORDER, TOP_LEVEL, type Best, type FoeId, type HeroId, type PermId, type StageId, type Totals, type WeaponId } from './sim/data';
import type { World } from './sim/world';

export interface ProgressData { dust: number; perms: Partial<Record<PermId, number>>; heroes: HeroId[]; totals: Totals; best: Best; done: string[]; hero: HeroId; stage: StageId; hints: boolean; /** Asleep per kind. */ book: Partial<Record<FoeId, number>>; /** Gifts that have been seen shining. */ shone: WeaponId[]; /** Highest moon phase won per place. */ moons: Partial<Record<StageId, number>> }
export const FRESH: ProgressData = {
  dust: 0, perms: {}, heroes: ['fox'], done: [], hero: 'fox', stage: 'garten', hints: true, book: {}, shone: [], moons: {},
  totals: { sleep: 0, lanterns: 0, dust: 0, bosses: 0, nights: 0, chests: 0, guests: 0, thieves: 0 },
  best: { minutes: 0, level: 0, sleep: 0, lanterns: 0, evos: 0, won: [], endless: 0, moon: 0, met: 0 },
};

/** Everything that survives a night. */
export class Progress {
  constructor(private save: Save<ProgressData>) {
    // Heroes joined quests that older saves had already finished.
    for (const id of this.data.done) { const hero = QUESTS[id]?.hero; if (hero && !this.hasHero(hero)) this.data.heroes.push(hero); }
  }
  get data() { return this.save.data; }
  write() { this.save.write(); }
  hasHero(h: HeroId) { return this.data.heroes.includes(h); }
  hasStage(s: StageId) { const i = STAGE_ORDER.indexOf(s); return i === 0 || this.data.best.won.includes(STAGE_ORDER[i - 1]); }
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
    const d = this.data, t = d.totals, b = d.best, won = w.phase === 'won', dust = Math.round((w.dust + Math.floor(w.time / 12)) * (1 + w.moon * 0.3)), stagesBefore = STAGE_ORDER.filter((s) => this.hasStage(s)).length;
    d.dust += dust; t.dust += dust; t.sleep += w.sleep; t.lanterns += w.lit; t.bosses += w.bosses; t.chests += w.chests; t.nights++; t.guests += w.guests; t.thieves += w.thieves;
    for (const [id, n] of Object.entries(w.tally) as [FoeId, number][]) d.book[id] = (d.book[id] ?? 0) + n;
    for (const x of w.weapons) if (x.level > TOP_LEVEL && !d.shone.includes(x.id)) d.shone.push(x.id);
    b.met = Object.keys(d.book).length;
    b.minutes = Math.max(b.minutes, w.time / 60); b.level = Math.max(b.level, w.level); b.sleep = Math.max(b.sleep, w.sleep); b.lanterns = Math.max(b.lanterns, w.lit); b.evos = Math.max(b.evos, w.evos);
    if (w.setup.endless) b.endless = Math.max(b.endless, w.time / 60);
    if (won && !b.won.includes(w.setup.stage)) b.won.push(w.setup.stage);
    const moonsBefore = this.topMoon(w.setup.stage);
    if (won) { d.moons[w.setup.stage] = Math.max(d.moons[w.setup.stage] ?? 0, w.moon); b.moon = Math.max(b.moon, w.moon); }
    const quests: string[] = [];
    for (const [id, q] of Object.entries(QUESTS)) if (!d.done.includes(id) && q.read(t, b) >= q.goal) { d.done.push(id); d.dust += q.dust; quests.push(id); if (q.hero && !this.hasHero(q.hero)) d.heroes.push(q.hero); }
    const stage = STAGE_ORDER.filter((s) => this.hasStage(s)).length > stagesBefore ? STAGE_ORDER[stagesBefore] : null;
    if (stage) d.stage = stage;
    this.write();
    return { won, dust, quests, stage, moon: this.topMoon(w.setup.stage) > moonsBefore ? this.topMoon(w.setup.stage) : null };
  }
}
