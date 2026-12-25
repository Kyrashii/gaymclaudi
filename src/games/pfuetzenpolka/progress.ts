import type { Save } from '@kit/save';
import { HATS, PLACES, TRACKS, WISHES, type CharmId, type HatId, type MemberId, type PlaceId, type Totals } from './data';
import type { SongId } from './music/songs';
import { TUNING, type Tuning } from './music/player';
import type { Level } from './play/chart';
import type { Run } from './play/endless';

export interface Best { stars: number; accuracy: number; score: number; crown: boolean }
export interface Own { seed: number; style: number; pace: number; title: string; best: number }
export interface ProgressData {
  /** Best results by song, one entry per level. */
  songs: Partial<Record<SongId, (Best | null)[]>>;
  /** Songs kept in the workshop. */
  own: Own[];
  rain: { rounds: number; score: number; run: Run | null };
  days: Record<string, number>;
  pearls: number; hats: HatId[]; worn: Partial<Record<MemberId, HatId | null>>; charms: CharmId[]; charm: CharmId | null;
  totals: Totals; wishes: string[]; seen: string[];
  tuning: Tuning; tuned: boolean; speed: number; tick: 'auto' | 'an' | 'aus';
  level: Level; place: PlaceId; song: SongId;
}
export const FRESH: ProgressData = {
  songs: {}, own: [], rain: { rounds: 0, score: 0, run: null }, days: {}, pearls: 0, hats: [], worn: {}, charms: [], charm: null, wishes: [], seen: [],
  totals: { songs: 0, perfect: 0, streak: 0, stars: 0, crowns: 0, rainbows: 0, days: 0, rolls: 0, hard: 0, places: 1, rounds: 0, own: 0 },
  tuning: TUNING, tuned: false, speed: 1, tick: 'auto', level: 0, place: 'tonne', song: 'tropfen',
};
export interface Outcome { accuracy: number; stars: number; score: number; crown: boolean; perfect: number; streak: number; rainbows: number; level: Level; pay: number }
export interface Gain { pearls: number; better: boolean; wishes: string[]; opened: { song?: SongId; place?: PlaceId }; stars: number }

export const ownId = (o: { seed: number; style: number; pace: number }) => `${o.seed.toString(36)}.${o.style}.${o.pace}`;

/** Everything that stays after the last note. */
export class Progress {
  constructor(private save: Save<ProgressData>) {}
  get data() { return this.save.data; }
  write() { this.save.write(); }
  best(song: SongId, level: Level) { return this.data.songs[song]?.[level] ?? null; }
  /** Most stars on any level. */
  stars(song: SongId) { return Math.max(0, ...(this.data.songs[song] ?? []).map((b) => b?.stars ?? 0)); }
  has(song: SongId) { const i = TRACKS.findIndex((t) => t.song === song); return i <= 0 || this.stars(TRACKS[i - 1].song) > 0; }
  hasPlace(id: PlaceId) { return this.has(PLACES.find((p) => p.id === id)!.tracks[0].song); }
  /** The first song without a star, or null at the very end. */
  next(): SongId | null { return TRACKS.find((t) => !this.stars(t.song))?.song ?? null; }
  sum() { return TRACKS.reduce((s, t) => s + this.stars(t.song), 0); }

  private book(o: Outcome, before: () => void) {
    const d = this.data, t = d.totals;
    before();
    t.songs++; t.perfect += o.perfect; t.streak = Math.max(t.streak, o.streak); t.rainbows += o.rainbows; t.stars = this.sum();
    t.hard = TRACKS.filter((x) => Math.max(this.best(x.song, 2)?.stars ?? 0, this.best(x.song, 3)?.stars ?? 0) >= 3).length;
    t.crowns = TRACKS.filter((x) => d.songs[x.song]?.some((b) => b?.crown)).length; t.places = PLACES.filter((p) => this.hasPlace(p.id)).length;
    return this.grant();
  }
  private grant() {
    const d = this.data, t = d.totals, wishes: string[] = [];
    for (const [id, w] of Object.entries(WISHES)) if (!d.wishes.includes(id) && w.read(t) >= w.goal) { d.wishes.push(id); d.pearls += w.pearls; wishes.push(id); if (w.hat && !d.hats.includes(w.hat)) d.hats.push(w.hat); }
    this.write();
    return wishes;
  }

  finish(song: SongId, o: Outcome): Gain {
    const d = this.data, old = this.best(song, o.level), had = PLACES.filter((p) => this.hasPlace(p.id)).length, i = TRACKS.findIndex((t) => t.song === song), after = TRACKS[i + 1]?.song, open = after ? this.has(after) : true;
    const fresh = Math.max(0, o.stars - (old?.stars ?? 0)), pearls = Math.round((o.accuracy * 12 * (1 + o.level * 0.5) + fresh * 10 + (o.crown && !old?.crown ? 15 : 0)) * o.pay), better = o.score > (old?.score ?? 0);
    const wishes = this.book(o, () => { const list = (d.songs[song] ??= [null, null, null, null]); list[o.level] = { stars: Math.max(o.stars, old?.stars ?? 0), accuracy: Math.max(o.accuracy, old?.accuracy ?? 0), score: Math.max(o.score, old?.score ?? 0), crown: o.crown || !!old?.crown }; d.pearls += pearls; });
    const places = PLACES.filter((p) => this.hasPlace(p.id));
    return { pearls, better, wishes, stars: fresh, opened: { song: after && !open && this.has(after) ? after : undefined, place: places.length > had ? places[places.length - 1].id : undefined } };
  }
  /** A song of the day counts once per day, its best result stays for a month. */
  finishDay(day: string | null, o: Outcome): Gain {
    const d = this.data, old = day ? d.days[day] : undefined, pearls = Math.round((o.accuracy * 12 * (1 + o.level * 0.5) + (day && old === undefined ? 25 : 0)) * o.pay);
    const wishes = this.book(o, () => { d.pearls += pearls; if (day) { if (old === undefined) d.totals.days++; d.days[day] = Math.max(old ?? 0, o.score); for (const k of Object.keys(d.days).sort().slice(0, -30)) delete d.days[k]; } });
    return { pearls, better: o.score > (old ?? 0), wishes, stars: 0, opened: {} };
  }

  /** The umbrellas are gone. */
  finishRain(r: Run): Gain {
    const d = this.data, better = r.carry.score > d.rain.score, pearls = Math.round(r.round * 9 + r.round * r.start * 3);
    d.rain = { rounds: Math.max(d.rain.rounds, r.round), score: Math.max(d.rain.score, r.carry.score), run: null }; d.pearls += pearls;
    d.totals.rounds = d.rain.rounds; d.totals.perfect += r.perfect; d.totals.rainbows += r.rainbows; d.totals.streak = Math.max(d.totals.streak, r.carry.best);
    return { pearls, better, wishes: this.grant(), stars: 0, opened: {} };
  }
  keep(o: Omit<Own, 'best'>) { const d = this.data; if (d.own.length >= 30) return null; d.own.unshift({ ...o, best: 0 }); d.totals.own = Math.max(d.totals.own, d.own.length); return this.grant(); }
  drop(o: Own) { this.data.own = this.data.own.filter((x) => x !== o); this.write(); }
  ownBest(id: string, score: number) { const o = this.data.own.find((x) => ownId(x) === id); if (o && score > o.best) { o.best = score; this.write(); } }

  buyHat(id: HatId) { const h = HATS[id], d = this.data; if (h.wish || d.hats.includes(id) || d.pearls < h.price) return false; d.pearls -= h.price; d.hats.push(id); this.write(); return true; }
  buyCharm(id: CharmId, price: number) { const d = this.data; if (d.charms.includes(id) || d.pearls < price) return false; d.pearls -= price; d.charms.push(id); d.charm = id; this.write(); return true; }
  see(what: string) { if (this.data.seen.includes(what)) return false; this.data.seen.push(what); this.write(); return true; }
}
