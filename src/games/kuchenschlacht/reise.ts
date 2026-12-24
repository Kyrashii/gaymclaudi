import type { Audio } from '@kit/audio';
import type { Save } from '@kit/save';
import type { Medal } from './orden';
import type { Progress } from './progress';
import { answer, ENCOUNTER_IDS } from './sim/begegnungen';
import type { FindId } from './sim/funde';
import { MAPS, WORLD_ORDER } from './sim/maps';
import { GRADES, bake, buy, drive, feasted, feastOf, leave, newRun, pick, practise, ways, type Run } from './sim/tour';
import type { Setup, Snapshot, World } from './sim/world';
import { play } from './sound';
import { TourUi } from './ui/tour';
import type { Ui } from './ui/ui';

/** Kept apart from the rest of the progress, so that saves from before the tour stay as they are. */
export interface TourData { run: Run | null; /** Hardest grade that may be driven. */ top: number; best: number; tried: boolean; found: FindId[] }
export const FRESH_TOUR: TourData = { run: null, top: 0, best: 0, tried: false, found: [] };

export interface Road { /** The travel map comes on. */ enter(): void; battle(s: Setup, from: Snapshot | null): void; home(): void; pausable(on: boolean): void; drive(lane: number, done: () => void): void; audio: Audio; haptic: (k: 'tick' | 'bump' | 'thud' | 'cheer') => void }

/** Leads a cake tour from stop to stop. The rules are in sim/tour.ts, this only decides which screen comes next. */
export class Journey {
  run: Run | null = null; lane: number | null = null; driving = false;
  private seed = 1; readonly sheets: TourUi;
  constructor(private save: Save<TourData>, private progress: Progress, ui: Ui, private road: Road) {
    const act = (f: (r: Run) => unknown, sound: Parameters<typeof play>[1] = 'upgrade') => { const r = this.run; if (!r) return; if (f(r) === false) { play(road.audio, 'nope'); return; } play(road.audio, sound); this.keep(); this.show(); };
    this.sheets = new TourUi(ui, {
      begin: (c) => {
        const worlds = WORLD_ORDER.filter((w) => progress.open(MAPS.find((m) => m.world === w)!.id));
        this.run = save.data.run = newRun({ ...c, pool: progress.kitchen, worlds }); save.data.tried = true; progress.data.cook = c.cook; progress.write(); play(road.audio, 'honk'); this.keep(); this.enter();
      },
      resume: () => this.enter(), quit: () => { this.book(); this.run = save.data.run = null; save.write(); this.garage(); }, home: () => road.home(), page: () => this.garage(), pausable: (on) => road.pausable(on),
      choose: (l) => this.choose(l), go: () => this.go(),
      take: (i) => act((r) => pick(r, i), i === null ? 'back' : 'upgrade'), buy: (i) => { const r = this.run!; if (buy(r, i)) { play(road.audio, 'sell'); road.haptic('bump'); this.keep(); this.show(); } else play(road.audio, 'nope'); },
      bake: () => act((r) => { bake(r); }, 'returned'), practise: () => act((r) => practise(r), 'cards'), answer: (i) => act((r) => answer(r, i), 'cards'), leave: () => act((r) => leave(r), 'go'),
    });
    this.run = save.data.run;
  }
  get open() { return this.progress.won('w5') && !!this.progress.cook; }
  get badge() { return this.open ? { on: !!this.save.data.run, fresh: !this.save.data.tried } : null; }

  garage() {
    const { data } = this.save, p = this.progress; this.seed = Math.floor(Math.random() * 1e6) + 1;
    this.sheets.garage({ run: data.run, top: data.top, best: data.best, found: data.found, team: p.team, cook: p.cook!, pool: p.kitchen, seed: this.seed });
  }
  /** Goes on where the tour stands: in the middle of a feast, or on the travel map. */
  enter() {
    const r = this.run; if (!r) return; this.lane = null; this.driving = false;
    if (r.phase.t === 'kampf') { this.road.battle(feastOf(r), r.game); return; }
    this.road.enter(); this.show();
  }
  private show(medals: Medal[] = [], news: string[] = []) {
    const r = this.run!; if (this.sheets.panel(r, medals, news)) return;
    // Where only one road leads on it is already chosen.
    const to = ways(r); this.lane = to.length === 1 ? to[0] : null; this.road.enter(); this.sheets.road(r, this.lane);
  }
  /** The bars once more, after the screen turned. */
  redraw() { if (this.run?.phase.t === 'weg') this.sheets.road(this.run, this.driving ? null : this.lane, this.driving); }
  choose(l: number) { if (this.driving || !this.run || !ways(this.run).includes(l)) return; this.lane = l; play(this.road.audio, 'tap'); this.sheets.road(this.run, l); }
  go() {
    const r = this.run, l = this.lane; if (!r || l === null || this.driving) return;
    this.driving = true; this.lane = null; play(this.road.audio, 'motor'); this.road.haptic('tick'); this.sheets.road(r, null, true);
    this.road.drive(l, () => { if (this.run !== r) return; this.driving = false; drive(r, l, ENCOUNTER_IDS); this.progress.count('stops'); play(this.road.audio, 'honk'); this.keep(); this.enter(); });
  }
  /** Keeps the feast as it stands. */
  store(game: Snapshot) { if (this.run?.phase.t === 'kampf') { this.run.game = game; this.save.write(); } }
  /** The feast is over. */
  done(w: World) {
    const r = this.run!, { data } = this.save; feasted(r, w); this.progress.data.served += w.served; this.progress.data.rescued += w.thieves;
    const news: string[] = [];
    if (r.phase.t === 'ende') {
      if (r.phase.won) { this.progress.count('tours'); this.progress.data.counts.grade = Math.max(this.progress.data.counts.grade ?? 0, r.grade); if (r.grade >= data.top && data.top < GRADES) { data.top = r.grade + 1; news.push(`Schärfegrad ${data.top} ist frei!`); } }
      if (r.tally.stops > data.best) { if (data.best) news.push('Deine weiteste Fahrt!'); }
      this.book(); data.run = null;
    }
    this.keep(); this.road.enter(); this.show(this.progress.award(), news);
  }
  private book() { const { data } = this.save; if (this.run) data.best = Math.max(data.best, this.run.tally.stops); }
  private keep() {
    const { data } = this.save; for (const f of this.run?.finds ?? []) if (!data.found.includes(f)) data.found.push(f);
    this.progress.data.counts.finds = data.found.length; this.save.write(); this.progress.write();
  }
}
