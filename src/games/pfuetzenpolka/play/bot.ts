import { laneAt, type Note } from './chart';
import type { Stage } from './stage';

/** Plays along with two thumbs. `error` is how many seconds it is off at most, `miss` how often it sleeps. */
export class Bot {
  private i = 0; private plan: { at: number; run(): void }[] = [];
  private holds: { n: Note; id: number }[] = [];
  private id = 100; private s = 1;
  constructor(private stage: Stage, private error = 0, private miss = 0, seed = 1) { this.s = seed; }
  private rnd() { this.s = (Math.imul(this.s, 48271) >>> 0) % 2147483647; return this.s / 2147483647; }
  step(t: number) {
    const { notes } = this.stage.chart, st = this.stage;
    for (; this.i < notes.length && notes[this.i].at < t + 0.3; this.i++) {
      const n = notes[this.i]; if (this.rnd() < this.miss) continue;
      const at = n.at + (this.rnd() * 2 - 1) * this.error, id = this.id++;
      if (n.kind === 'roll') { const k = n.hits! + 1; for (let j = 0; j < k; j++) { const a = n.at + ((n.end - n.at) * j) / k; this.plan.push({ at: a, run: () => { st.down(id + j / 100, j % 2 ? 1 : 2, a); st.up(id + j / 100); } }); } continue; }
      this.plan.push({ at, run: () => { st.down(id, n.lane, at); if (n.kind === 'tap') st.up(id); else if (n.kind === 'flick') { st.flick(id); st.up(id); } else this.holds.push({ n, id }); } });
    }
    this.plan = this.plan.filter((p) => { if (p.at > t) return true; p.run(); return false; });
    this.holds = this.holds.filter(({ n, id }) => { if (t > n.end + 0.02) { st.up(id); return false; } st.move(id, laneAt(n, t)); return true; });
  }
}
