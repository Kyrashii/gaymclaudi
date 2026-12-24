import type { Save } from '@kit/save';
import { BY_ID, LEVELS } from './levels';
import type { WorldId } from './sim/level';
import { TEAS, type TeaId } from './sim/teas';
import type { World } from './sim/world';
import { SKINS, type SkinId } from './ui/skins';

export interface Mark { done: boolean; spoons: number[]; clock: boolean; best: number }
export interface ProgressData { sugar: number; levels: Record<string, Mark>; teas: TeaId[]; cup: TeaId[]; skin: SkinId; easy: boolean; at: string; told: string[] }
export const FRESH: ProgressData = { sugar: 0, levels: {}, teas: [], cup: [], skin: 'rot', easy: false, at: 'wiese-1', told: [] };

export const WORLDS: { id: WorldId; name: string }[] = [{ id: 'wiese', name: 'Krümelwiese' }, { id: 'honig', name: 'Honigwald' }, { id: 'eis', name: 'Zuckergletscher' }, { id: 'kakao', name: 'Kakaovulkan' }];
/** Spoons of a world that open its bonus level. */
export const BONUS_AT = 10;
/** What the three spoons of a boss stand for. */
export const BOSS_GOALS = ['Gewonnen', 'Ohne Treffer', 'Unter der Zeit'];

export interface Result { spoons: number[]; fresh: number[]; clock: boolean; freshClock: boolean; record: boolean; sugar: number; news: string[]; first: boolean }

/** Everything that survives a level. */
export class Progress {
  constructor(private save: Save<ProgressData>) {}
  get data() { return this.save.data; }
  write() { this.save.write(); }

  mark(id: string): Mark { return this.data.levels[id] ?? { done: false, spoons: [], clock: false, best: 0 }; }
  private edit(id: string) { return (this.data.levels[id] ??= { done: false, spoons: [], clock: false, best: 0 }); }

  spoons(world?: WorldId) { return LEVELS.reduce((n, l) => n + (!world || l.world === world ? this.mark(l.id).spoons.length : 0), 0); }
  clocks() { return LEVELS.filter((l) => this.mark(l.id).clock).length; }

  /** Null when the level is open, otherwise what is missing. */
  shut(id: string): string | null {
    const [world, n] = id.split('-') as [WorldId, string], i = WORLDS.findIndex((w) => w.id === world);
    if (i > 0 && !this.mark(`${WORLDS[i - 1].id}-5`).done) return `Besiege zuerst den Boss: ${WORLDS[i - 1].name}`;
    if (n === '6') { const have = this.spoons(world); return have >= BONUS_AT ? null : `Dir fehlen noch ${BONUS_AT - have} Löffel aus dieser Welt`; }
    return n === '1' || this.mark(`${world}-${Number(n) - 1}`).done ? null : 'Schaff zuerst das Level davor';
  }
  worldOpen(w: WorldId) { return this.shut(`${w}-1`) === null; }
  /** Where the kettle goes after a level. */
  after(id: string) { const i = LEVELS.findIndex((l) => l.id === id), list = [...LEVELS.slice(i + 1), ...LEVELS.slice(0, i)]; return list.find((l) => !this.mark(l.id).done && !this.shut(l.id))?.id ?? null; }

  spoon(id: string, i: number) { const m = this.edit(id); if (!m.spoons.includes(i)) { m.spoons.push(i); this.write(); } }
  skinOpen(id: SkinId) { return this.spoons() >= SKINS.find((s) => s.id === id)!.spoons; }

  /** Buys a tea, or puts one in the kettle or takes it out. False: not enough sugar, or the kettle is full. */
  tea(id: TeaId): 'gekauft' | 'drin' | 'raus' | 'arm' | 'voll' {
    const d = this.data;
    if (!d.teas.includes(id)) {
      if (d.sugar < TEAS[id].price) return 'arm';
      d.sugar -= TEAS[id].price; d.teas.push(id);
      if (d.cup.length < 2) d.cup.push(id);
      this.write(); return 'gekauft';
    }
    if (d.cup.includes(id)) { d.cup = d.cup.filter((t) => t !== id); this.write(); return 'raus'; }
    if (d.cup.length >= 2) return 'voll';
    d.cup.push(id); this.write(); return 'drin';
  }

  /** Sugar counts even when a level is left early. */
  bank(sugar: number) { if (sugar > 0) { this.data.sugar += sugar; this.write(); } }

  /** Books a finished level and says what is new since the visit began. */
  finish(w: World, sugar: number, had: number[]): Result {
    const d = this.data, { id, par, boss, world } = w.def, m = this.edit(id), first = !m.done, fast = w.time <= par;
    m.done = true;
    if (boss) { const got = [0]; if (!w.hits) got.push(1); if (fast) got.push(2); for (const i of got) if (!m.spoons.includes(i)) m.spoons.push(i); } else w.gotSpoons.forEach((i) => { if (!m.spoons.includes(i)) m.spoons.push(i); });
    const record = !m.best || w.time < m.best, freshClock = !boss && fast && !m.clock;
    if (record) m.best = w.time;
    if (freshClock) m.clock = true;
    d.sugar += sugar;
    const now = this.spoons(), news: string[] = [], i = WORLDS.findIndex((x) => x.id === world);
    if (first && boss && WORLDS[i + 1]) news.push(`Neue Welt: ${WORLDS[i + 1].name}`);
    const bonus = `${world}-6`;
    if (!d.told.includes(bonus) && this.shut(bonus) === null) { d.told.push(bonus); if (id !== bonus) news.push(`Bonuslevel offen: ${BY_ID[bonus].name}`); }
    for (const s of SKINS) if (s.spoons <= now && s.spoons > 0 && !d.told.includes(`kanne-${s.id}`)) { d.told.push(`kanne-${s.id}`); news.push(`Neue Kanne: ${s.name}`); }
    this.write();
    return { spoons: [...m.spoons], fresh: m.spoons.filter((s) => !had.includes(s)), clock: m.clock, freshClock, record, sugar, news, first };
  }
}
