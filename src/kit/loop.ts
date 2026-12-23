export const STEP = 1 / 60;

/** Turns uneven frame times into fixed steps. Returns how far we are into the next one, 0..1. */
export class Stepper {
  private rest = 0;
  constructor(private step: (dt: number) => void, private most = 5) {}
  advance(seconds: number) {
    this.rest += Math.min(seconds, this.most * STEP);
    let n = 0;
    while (this.rest >= STEP - 1e-6 && n++ < this.most) { this.rest = Math.max(0, this.rest - STEP); this.step(STEP); }
    return this.rest / STEP;
  }
  reset() { this.rest = 0; }
}
