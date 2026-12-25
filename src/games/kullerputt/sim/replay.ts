import type { Shot } from './solve';
import type { World } from './world';

/** Plays recorded putts tick by tick. They only hit if every wait is counted just as it was when they were found. */
export class Replay {
  /** Putts made so far. */
  i = 0;
  private waited = -1; private uses: number[] = []; private since = 0;
  constructor(readonly world: World, readonly shots: Shot[]) {}
  /** One tick. True when it has just putted. */
  step() {
    const { world: w, shots } = this, shot = shots[this.i]; let hit = false;
    if (shot) {
      if (this.waited < 0 && w.ready) this.waited = 0;
      // Something may push the ball while it waits. The clock runs on then.
      if (this.waited >= shot[0] && w.ready) { w.shoot(shot[1], shot[2]); this.uses = shot.slice(3); this.since = 0; this.i++; this.waited = -1; hit = true; } else if (this.waited >= 0) this.waited++;
    }
    if (!w.ready && this.uses.includes(this.since++)) w.use();
    w.step();
    return hit;
  }
}
