import { READY, type World } from './world';
import { R } from './physics';

/**
 * Plays like a person who watches the ball: flips when it reaches a chosen spot on the flipper.
 * `skill` 0..1 is how close to that spot it gets.
 */
export class Bot {
  private off = [0, 0]; private aim = [18, 18]; private wind = 0;
  constructor(private skill = 0.7, private rnd: () => number = Math.random) {}
  step(w: World, dt: number) {
    if (w.phase === 'choose') { if (w.gifts) { w.pick(w.gifts[0]); return; } w.choose(w.offers()[0]); return; }
    if (w.waiting && w.waiting.y > READY.y - 5) { if (!w.charging) { w.charge(true); this.wind = 0.15 + this.rnd() * 0.9; } else if ((this.wind -= dt) <= 0) w.charge(false); }
    for (const [i, side] of ([1, -1] as const).entries()) {
      if (this.off[i] > 0) { if ((this.off[i] -= dt) <= 0) w.press(side, false); continue; }
      for (const f of w.ph.flippers) if (f.side === side) for (const b of w.ph.balls) {
        if (b.held || b.rail) continue;
        const u = (b.x + b.vx * 0.03 - f.x) * side, top = f.y + Math.max(0, u) * 0.5 - R - 5, near = b.y + b.vy * 0.03 > top - 5 && b.y < f.y + 24;
        if (near && u > this.aim[i] && u < 36) { w.press(side, true); this.off[i] = 0.14; this.aim[i] = 9 + this.rnd() * 17 + (1 - this.skill) * (this.rnd() - 0.5) * 24; }
      }
    }
    if (this.rnd() < 0.3 * dt && w.held.length) { w.press(1, true); this.off[0] = 0.1; }
  }
}
