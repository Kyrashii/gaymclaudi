import { LANES, laneAt, type Chart, type Note } from './chart';

/** 3 perfect, 2 good, 1 okay, 0 missed. */
export type Grade = 0 | 1 | 2 | 3;
export const WORTH = [0, 0.4, 0.75, 1] as const;
export interface Rules {
  /** Scales the timing windows. */
  wide: number;
  /** Misses that do not break the streak. */
  umbrella: number;
  /** The first miss ends the song. */
  sudden: boolean;
  /** Misses until the song is over; Infinity where failing is impossible. A rainbow gives one back. */
  lives: number;
  /** Factors for how fast the rainbow fills and what a hit is worth. */
  gold: number; points: number;
}
/** What moves on from one song to the next in an endless run. */
export interface Carry { score: number; streak: number; best: number; rainbow: number }
export const RULES: Rules = { wide: 1, umbrella: 0, sudden: false, lives: Infinity, gold: 1, points: 1 };
export const WINDOW = { perfect: 0.045, good: 0.09, okay: 0.14 };
export type StageEvent =
  | { t: 'hit'; note: Note; lane: number; grade: Grade; late: number }
  | { t: 'end'; note: Note; lane: number; grade: Grade }
  | { t: 'miss'; note: Note; lane: number; saved: boolean }
  | { t: 'rolltap'; note: Note; lane: number; n: number }
  | { t: 'empty'; lane: number }
  | { t: 'rainbow'; on: boolean }
  | { t: 'streak'; n: number }
  | { t: 'over' };

interface State { head: Grade | null; done: boolean; finger: number | null; held: number; lost: number; taps: number; flicked: boolean; late: number }
const FRESH = (): State => ({ head: null, done: false, finger: null, held: 0, lost: 0, taps: 0, flicked: false, late: 0 });

/** The rules of a performance. Knows nothing about sound, screens or real time. */
export class Stage {
  readonly state: State[];
  events: StageEvent[] = [];
  score = 0; streak = 0; best = 0; misses = 0;
  /** Sum and number of judgements, for the accuracy. */
  private got = 0; private asked = 0;
  readonly counts = [0, 0, 0, 0];
  readonly total: number;
  /** 0..1; full starts the rainbow. */
  rainbow = 0; rainbowLeft = 0; rainbows = 0;
  over = false; now = -1;
  /** How late every plain hit was, to suggest a better calibration. */
  readonly lates: number[] = [];
  private first = 0;
  private fingers = new Map<number, number>();
  private umbrella: number;
  lives: number;

  constructor(readonly chart: Chart, private rules: Rules = RULES, private rainbowTime = 9, from?: Carry) {
    this.lives = rules.lives; if (from) Object.assign(this, from);
    this.state = chart.notes.map(FRESH); this.umbrella = rules.umbrella;
    this.total = chart.notes.reduce((s, n) => s + (n.kind === 'hold' || n.kind === 'slide' ? 2 : 1), 0);
  }
  get carry(): Carry { return { score: this.score, streak: this.streak, best: this.best, rainbow: this.rainbowLeft > 0 ? 0 : this.rainbow }; }
  get accuracy() { return this.asked ? this.got / this.asked : 1; }
  /** Accuracy if everything still to come is missed; this is what counts in the end. */
  get secured() { return this.total ? this.got / this.total : 0; }
  get multiplier() { return Math.min(4, 1 + Math.floor(this.streak / 12)) * (this.rainbowLeft > 0 ? 2 : 1); }
  get finished() { return this.state.every((s) => s.done); }
  private reach(n: Note) { return WINDOW.okay * this.rules.wide * (n.kind === 'flick' ? 1.15 : 1); }

  private grade(late: number): Grade { const d = Math.abs(late) / this.rules.wide; return d <= WINDOW.perfect ? 3 : d <= WINDOW.good ? 2 : 1; }
  private count(g: Grade, n: Note) {
    this.asked++; this.got += WORTH[g]; this.counts[g]++;
    if (!g) { this.misses++; const saved = this.umbrella > 0; if (saved) this.umbrella--; else this.streak = 0; this.events.push({ t: 'miss', note: n, lane: n.lane, saved }); if (!saved) this.lives--; if (((this.rules.sudden && !saved) || this.lives <= 0) && !this.over) { this.over = true; this.events.push({ t: 'over' }); } return; }
    this.streak++; this.best = Math.max(this.best, this.streak);
    this.score += Math.round(100 * WORTH[g] * this.multiplier * this.rules.points);
    if (this.streak % 25 === 0) this.events.push({ t: 'streak', n: this.streak });
    if (this.rainbowLeft <= 0) {
      this.rainbow += (n.gold ? 0.07 * WORTH[g] : 0.004) * this.rules.gold;
      if (this.rainbow >= 1) { this.rainbow = 1; this.rainbows++; this.lives = Math.min(Math.max(9, this.lives), this.lives + 1); this.rainbowLeft = this.rainbowTime; this.events.push({ t: 'rainbow', on: true }); }
    }
  }

  /** `x` is the finger as a lane with fractions: 0 is the middle of the left lane. */
  down(finger: number, x: number, t: number) {
    this.fingers.set(finger, x);
    if (this.over) return;
    const lane = Math.max(0, Math.min(LANES - 1, Math.round(x)));
    let best: Note | null = null, cost = Infinity;
    for (let i = this.first; i < this.chart.notes.length; i++) {
      const n = this.chart.notes[i], s = this.state[i];
      if (n.at > t + 0.3) break;
      if (s.done) continue;
      if (n.kind === 'roll') { if (t >= n.at - 0.12 && t <= n.end + 0.05) { s.taps++; this.score += 10 * this.multiplier; this.events.push({ t: 'rolltap', note: n, lane, n: s.taps }); return; } continue; }
      if (s.head !== null) {
        // A finger that slipped off a hold may come back.
        if (s.finger === null && Math.abs(laneAt(n, t) - x) < 0.95) { s.finger = finger; return; }
        continue;
      }
      const off = Math.abs(n.lane - x);
      // Thumbs land between lanes; the neighbour counts when the touch is close to it.
      if (off > 0.82 || Math.abs(t - n.at) > this.reach(n)) continue;
      const c = Math.abs(t - n.at) + (off > 0.5 ? 0.1 : 0) + (t < n.at ? 0.004 : 0);
      if (c < cost) { cost = c; best = n; }
    }
    if (!best) { this.events.push({ t: 'empty', lane }); return; }
    const s = this.state[best.id], late = t - best.at;
    s.late = late; s.head = this.grade(late); s.finger = finger;
    if (best.kind !== 'flick') this.lates.push(late);
    if (best.kind === 'flick') return; // judged once the swipe shows
    this.count(s.head, best);
    this.events.push({ t: 'hit', note: best, lane: best.lane, grade: s.head, late });
    if (best.kind === 'tap') s.done = true;
  }
  /** Where the note under this finger wants it to be, for keys that cannot slide. */
  follow(finger: number, t: number) { const i = this.state.findIndex((s) => s.finger === finger && !s.done); return i < 0 ? null : laneAt(this.chart.notes[i], t); }
  move(finger: number, x: number) { if (this.fingers.has(finger)) this.fingers.set(finger, x); }
  /** The finger swiped far enough, in any direction. */
  flick(finger: number) { this.state.forEach((s, i) => { if (s.finger === finger && !s.done && this.chart.notes[i].kind === 'flick') this.finishFlick(i, true); }); }
  up(finger: number) {
    this.fingers.delete(finger);
    for (let i = this.first; i < this.state.length; i++) { const s = this.state[i]; if (s.finger !== finger || s.done) continue; if (this.chart.notes[i].kind === 'flick') this.finishFlick(i, false); else s.finger = null; }
  }
  private finishFlick(i: number, real: boolean) {
    const s = this.state[i], n = this.chart.notes[i], g = real ? s.head! : (1 as Grade);
    s.done = true; this.count(g, n); this.events.push({ t: 'hit', note: n, lane: n.lane, grade: g, late: s.late });
  }

  /** Moves on to the time `t` in seconds of the recording. */
  step(t: number) {
    const dt = Math.max(0, Math.min(0.1, t - this.now)); this.now = t;
    if (this.over) return;
    if (this.rainbowLeft > 0 && (this.rainbowLeft -= dt) <= 0) { this.rainbow = 0; this.events.push({ t: 'rainbow', on: false }); } else if (this.rainbowLeft > 0) this.rainbow = this.rainbowLeft / this.rainbowTime;
    for (let i = this.first; i < this.chart.notes.length; i++) {
      const n = this.chart.notes[i], s = this.state[i];
      if (n.at > t + 0.05) break;
      if (s.done) { if (i === this.first) this.first++; continue; }
      if (n.kind === 'roll') { if (t > n.end + 0.05) { s.done = true; const r = s.taps / n.hits!; const g: Grade = r >= 1 ? 3 : r >= 0.7 ? 2 : r >= 0.35 ? 1 : 0; this.count(g, n); if (g) this.events.push({ t: 'end', note: n, lane: 1, grade: g }); } continue; }
      if (s.head === null) {
        if (t > n.at + this.reach(n)) { s.done = true; this.count(0, n); if (n.end > n.at) { this.asked++; this.counts[0]++; } if (this.over) return; }
        continue;
      }
      if (n.kind === 'flick') { if (t > n.at + 0.32) this.finishFlick(i, false); continue; }
      const x = s.finger === null ? undefined : this.fingers.get(s.finger), on = x !== undefined && Math.abs(x - laneAt(n, t)) < 1.05;
      if (on) { s.held += dt; s.lost = 0; this.score += Math.round(dt * 120 * this.multiplier); } else { s.lost += dt; if (s.lost < 0.12) s.held += dt * 0.6; }
      if (t >= n.end - 0.02) {
        s.done = true;
        const r = s.held / Math.max(0.05, n.end - Math.max(n.at, n.at + s.late)), g: Grade = r > 0.84 ? 3 : r > 0.6 ? 2 : r > 0.3 ? 1 : 0;
        this.count(g, n); if (g) this.events.push({ t: 'end', note: n, lane: Math.round(laneAt(n, n.end)), grade: g });
      }
    }
  }
  held(n: Note) { const s = this.state[n.id]; return s.head !== null && !s.done && s.finger !== null; }
}

export const STARS = [0.55, 0.75, 0.9] as const;
export const starsFor = (accuracy: number) => STARS.filter((s) => accuracy >= s).length;
