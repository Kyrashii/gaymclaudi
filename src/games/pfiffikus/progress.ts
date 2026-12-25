import type { Save } from '@kit/save';
import { BY_ID, LEVELS } from './levels';
import { gastOf } from './levels/gaeste';
import type { WorldId } from './sim/level';
import { TEAS, type TeaId } from './sim/teas';
import type { World } from './sim/world';
import { up, type Climb } from './sim/turm';
import { SKINS, STEAMS, type SkinId, type SteamId } from './ui/skins';

export interface Mark { done: boolean; spoons: number[]; clock: boolean; best: number }
/** The steam tower: best climb ever, best climb of the day, and one that is still going on. */
export interface Turm { best: number; day: number; today: number; tries: number; climb: Climb | null }
/** The feast: all bosses in a row with one set of hearts. `stage` counts the bosses that are done. */
export interface Feast { stage: number; hp: number; time: number; hits: number }
export interface Torte { best: number; wins: number; run: Feast | null }
export interface ProgressData { sugar: number; levels: Record<string, Mark>; teas: TeaId[]; cup: TeaId[]; skin: SkinId; easy: boolean; at: string; told: string[]; steams: SteamId[]; steam: SteamId; turm: Turm; torte: Torte; /** Levels whose lost guest was found. */ guests: string[] }
export const FRESH: ProgressData = { sugar: 0, levels: {}, teas: [], cup: [], skin: 'rot', easy: false, at: 'wiese-1', told: [], steams: ['weiss'], steam: 'weiss', turm: { best: 0, day: 0, today: 0, tries: 0, climb: null }, torte: { best: 0, wins: 0, run: null }, guests: [] };
/** The tower is built anew every day. */
export const today = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();

export const WORLDS: { id: WorldId; name: string }[] = [{ id: 'wiese', name: 'Krümelwiese' }, { id: 'honig', name: 'Honigwald' }, { id: 'eis', name: 'Zuckergletscher' }, { id: 'kakao', name: 'Kakaovulkan' }, { id: 'sahne', name: 'Sahnewolken' }];
/** Spoons of a world that open its bonus level. */
export const BONUS_AT = 10;
/** What the three spoons of a boss stand for. */
export const BOSS_GOALS = ['Gewonnen', 'Ohne Treffer', 'Unter der Zeit'];

/** The levels of the feast, in order. */
export const FEAST = WORLDS.map((w) => `${w.id}-5`);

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
  guest(level: string) { if (!this.data.guests.includes(level)) { this.data.guests.push(level); this.write(); } }
  /** Everybody at the long table: guests that were found and bosses that lost. */
  party() { return this.data.guests.length + FEAST.filter((id) => this.mark(id).done).length; }
  /** How much of what a kettle needs is there. */
  toward(id: SkinId) { const s = SKINS.find((x) => x.id === id)!; return { have: { loeffel: this.spoons(), uhr: this.clocks(), turm: this.data.turm.best, torte: this.data.torte.wins, gast: this.party() }[s.need as 'loeffel' | 'uhr' | 'turm' | 'torte' | 'gast'], need: s.much }; }
  skinOpen(id: SkinId) { const t = this.toward(id); return t.have >= t.need; }
  /** Kettles that opened since the last look, once each. */
  private freshSkins() {
    const news: string[] = [], d = this.data;
    for (const s of SKINS) if (s.much > 0 && this.skinOpen(s.id) && !d.told.includes(`kanne-${s.id}`)) { d.told.push(`kanne-${s.id}`); news.push(`Neue Kanne: ${s.name}`); }
    return news;
  }

  /** Buys a steam or picks one that is there already. */
  pickSteam(id: SteamId): 'gekauft' | 'drin' | 'arm' {
    const d = this.data, own = d.steams.includes(id);
    if (!own) { if (d.sugar < STEAMS[id].price) return 'arm'; d.sugar -= STEAMS[id].price; d.steams.push(id); }
    d.steam = id; this.write();
    return own ? 'drin' : 'gekauft';
  }

  feastOpen() { return FEAST.every((id) => this.mark(id).done); }
  /** Books a won feast. */
  feasted(time: number): { record: boolean; news: string[] } {
    const t = this.data.torte, record = !t.best || time < t.best;
    if (record) t.best = time;
    t.wins++; t.run = null;
    const news = this.freshSkins(); this.write();
    return { record, news };
  }

  turmOpen() { return this.mark('wiese-5').done; }
  /** Starts the day's tower over at midnight. */
  turmDay() { const t = this.data.turm, day = today(); if (t.day !== day) { t.day = day; t.today = 0; t.tries = 0; t.climb = null; this.write(); } return t; }
  /** Metres of a climb, including the stage it is in. */
  height(c: Climb, w: World, y: number) { return c.metres + up(w.def, w.level.h, y); }
  /** Books the end of a climb. */
  fall(metres: number, sugar: number): { record: boolean; day: boolean; news: string[] } {
    const t = this.data.turm, record = metres > t.best, day = metres > t.today;
    t.best = Math.max(t.best, metres); t.today = Math.max(t.today, metres); t.tries++; t.climb = null;
    this.data.sugar += sugar;
    const news = this.freshSkins(); this.write();
    return { record, day, news };
  }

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
    const news: string[] = [], i = WORLDS.findIndex((x) => x.id === world);
    if (first && boss && WORLDS[i + 1]) news.push(`Neue Welt: ${WORLDS[i + 1].name}`);
    const bonus = `${world}-6`;
    if (!d.told.includes(bonus) && this.shut(bonus) === null) { d.told.push(bonus); if (id !== bonus) news.push(`Bonuslevel offen: ${BY_ID[bonus].name}`); }
    if (w.gotGuest) news.push(`${gastOf(id)!.name} kommt zum Frühstück`);
    if (first && id === 'wiese-5') news.push('Neu auf der Karte: der Dampfturm');
    if (first && boss && this.feastOpen()) news.push('Neu beim Turm: das Boss-Büfett');
    news.push(...this.freshSkins());
    this.write();
    return { spoons: [...m.spoons], fresh: m.spoons.filter((s) => !had.includes(s)), clock: m.clock, freshClock, record, sugar, news, first };
  }
}
