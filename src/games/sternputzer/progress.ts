import type { Save } from '@kit/save';
import { SCENTS, SHELF, SHIPS, SHIP_IDS, WORLDS, WORLD_IDS, type ScentId, type ShelfId, type ShipId, type WorldId } from './sim/data';
import { medalFor } from './sim/medals';
import { STAGES, daySeed, stageOf, type StageDef } from './sim/stages';
import type { Snapshot, World } from './sim/world';

export type Mode = 'flug' | 'tag' | 'parade' | 'dauer';
/** What is flown; together with a snapshot it brings a killed tab back. */
export interface Trip { mode: Mode; stage: string; hard: boolean; seed: number; ship: ShipId; scent: ScentId; /** Started over from a section, so no points for the list. */ patched: boolean }
export interface StageLog { best: number; hard: number; done: boolean; hardDone: boolean; /** Bit per star piece. */ pieces: number }
export const FRESH = {
  ship: 'wanda' as ShipId, scent: 'keiner' as ScentId, dust: 0, hints: true, world: 'staub' as WorldId,
  shelf: { herz: 0, magnet: 0, seife: 0, schaum: 0, nachglanz: 0, politur: 0 } as Record<ShelfId, number>,
  stages: {} as Record<string, StageLog>, scents: ['keiner'] as ScentId[], met: {} as Record<string, number>, knownShips: ['wanda'] as ShipId[],
  /** Floating things that were explained already. */
  seen: [] as string[],
  day: { seed: 0, best: 0, runs: 0 }, dauer: 0, dauerSection: 0, parade: 0,
  totals: { flights: 0, foes: 0, graze: 0, swapped: 0, stars: 0, groups: 0, time: 0 },
};
export const NO_TRIP = { trip: null as Trip | null, at: null as Snapshot | null };
const BLANK: StageLog = { best: 0, hard: 0, done: false, hardDone: false, pieces: 0 };
const bits = (n: number) => { let c = 0; for (; n; n &= n - 1) c++; return c; };

export interface Outcome { medal: number; best: number; record: boolean; pieces: number[]; fresh: number[]; dust: number; news: string[] }

export class Progress {
  constructor(private save: Save<typeof FRESH>) {}
  get data() { return this.save.data; }
  write() { this.save.write(); }

  log(id: string): StageLog { return this.data.stages[id] ?? BLANK; }
  get pieces() { return STAGES.reduce((n, s) => n + bits(this.log(s.id).pieces), 0); }
  piecesOf(id: WorldId) { return STAGES.filter((s) => s.world === id).reduce((n, s) => n + bits(this.log(s.id).pieces), 0); }
  medal(id: string, hard = false) { const l = this.log(id), s = hard ? l.hard : l.best; return s ? medalFor(id, hard, s) : 0; }
  hasShip(id: ShipId) { return this.pieces >= SHIPS[id].needs; }
  hasWorld(id: WorldId) { const i = WORLD_IDS.indexOf(id); return i === 0 || this.log(`${WORLD_IDS[i - 1]}-4`).done; }
  open(s: StageDef) { if (!this.hasWorld(s.world)) return false; const n = Number(s.id.at(-1)); return n === 1 || this.log(`${s.world}-${n - 1}`).done; }
  /** The next flight that has not been finished. */
  get next() { return STAGES.find((s) => this.open(s) && !this.log(s.id).done) ?? null; }
  extra(m: Mode) { return m === 'flug' || m === 'tag' || (m === 'parade' ? this.log('rost-4').done : this.log('staub-4').done); }

  cost(id: ShelfId) { return SHELF[id].cost[this.data.shelf[id]] ?? null; }
  buy(id: ShelfId) { const c = this.cost(id); if (c === null || this.data.dust < c) return false; this.data.dust -= c; this.data.shelf[id]++; this.write(); return true; }

  /** Books a flight, finished or not. */
  finish(w: World, t: Trip): Outcome {
    const d = this.data, won = w.phase === 'won', out: Outcome = { medal: 0, best: 0, record: false, pieces: [], fresh: [], dust: w.dust, news: [] };
    const shipsBefore = SHIP_IDS.filter((s) => this.hasShip(s));
    d.dust += w.dust; d.totals.flights++; d.totals.graze += w.graze; d.totals.stars += w.dust; d.totals.groups += w.groups; d.totals.time += w.time; d.totals.swapped = Math.max(d.totals.swapped, w.swapped);
    if (t.mode === 'flug') {
      const l = { ...this.log(t.stage) }, s = stageOf(t.stage), at = STAGES.indexOf(s);
      // Pieces count even when the flight is lost.
      for (const p of w.gold) { out.pieces.push(p); if (!(l.pieces & (1 << p))) { l.pieces |= 1 << p; out.fresh.push(p); } }
      if (won) {
        const key = t.hard ? 'hard' : 'best', first = !l.done;
        if (!t.patched) { out.medal = medalFor(t.stage, t.hard, w.score); out.record = w.score > l[key]; l[key] = Math.max(l[key], w.score); }
        if (t.hard) l.hardDone = true; else l.done = true;
        if (first && !t.hard && s.boss && at + 1 < STAGES.length) out.news.push(`Neue Gegend: ${WORLDS[STAGES[at + 1].world].name}`);
        if (first && t.stage === 'staub-4') out.news.push('Neuer Extraflug: Dauerputz');
        if (first && t.stage === 'rost-4') out.news.push('Neuer Extraflug: Bossparade');
      }
      out.best = t.hard ? l.hard : l.best;
      d.stages[t.stage] = l;
      if (s.boss && won && !w.hits && !t.patched) this.scent('meersalz', out);
      if (t.stage === 'staub-4' && won) this.scent('lavendel', out);
    } else if (t.mode === 'tag') {
      if (d.day.seed !== t.seed) d.day = { seed: t.seed, best: 0, runs: 0 };
      d.day.runs++; if (!t.patched) { out.record = w.score > d.day.best; d.day.best = Math.max(d.day.best, w.score); } out.best = d.day.best;
    } else if (t.mode === 'dauer') { out.record = w.score > d.dauer; d.dauer = Math.max(d.dauer, w.score); d.dauerSection = Math.max(d.dauerSection, w.section + 1); out.best = d.dauer; }
    else { if (won && !t.patched) { out.record = w.score > d.parade; d.parade = Math.max(d.parade, w.score); } out.best = d.parade; }
    if (w.graze >= 100) this.scent('zitrone', out);
    if (w.swapped >= 60) this.scent('minze', out);
    if (STAGES.filter((s) => this.medal(s.id) === 3 || this.medal(s.id, true) === 3).length >= 5) this.scent('kernseife', out);
    for (const s of SHIP_IDS) if (this.hasShip(s) && !shipsBefore.includes(s)) out.news.push(`${SHIPS[s].name} fliegt jetzt mit!`);
    this.write();
    return out;
  }
  private scent(id: ScentId, out: Outcome) { if (this.data.scents.includes(id)) return; this.data.scents.push(id); out.news.push(`Neuer Duft: ${SCENTS[id].name}`); }
  meet(kind: string) { this.data.met[kind] = (this.data.met[kind] ?? 0) + 1; this.data.totals.foes++; }
  /** Best of today, or 0 when today was not flown yet. */
  get today() { return this.data.day.seed === daySeed() ? this.data.day.best : 0; }
}
