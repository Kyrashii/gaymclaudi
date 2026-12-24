import { clamp, type Rng } from '@kit/math';
import type { FishId } from './data';

/** Hold to lift the net, let go to sink it. Keep the fish inside until it tires. */
export class Catch {
  net = 0.12; speed = 0; fish = 0.3; won = 0.3; time = 0; state: 'on' | 'won' | 'lost' = 'on'; inside = true;
  private aim = 0.5; private wait = 0.9;
  constructor(readonly id: FishId, readonly hard: number, /** Share of the bar the net covers. */ readonly size: number, private rng: Rng) {}

  step(dt: number, hold: boolean) {
    if (this.state !== 'on') return;
    this.time += dt;
    this.speed = (this.speed + (hold ? 2.6 : -2.2) * dt) * Math.exp(-1.6 * dt);
    this.net += this.speed * dt;
    const top = 1 - this.size;
    if (this.net < 0) { this.net = 0; this.speed = Math.max(0, -this.speed * 0.3); }
    if (this.net > top) { this.net = top; this.speed = Math.min(0, -this.speed * 0.3); }
    if ((this.wait -= dt) <= 0) {
      const reach = 0.14 + this.hard * 0.4;
      // It is drawn to open water, so a net that just lies on the ground catches nothing.
      this.aim = clamp(this.fish + this.rng.range(-reach, reach) + (0.62 - this.fish) * 0.45, 0.04, 0.96);
      this.wait = this.rng.range(0.5, 1.5) * (1.25 - this.hard * 0.6);
    }
    const v = 0.18 + this.hard * 0.3, d = this.aim - this.fish;
    this.fish += clamp(d * 3, -v, v) * dt;
    this.inside = this.fish > this.net - 0.02 && this.fish < this.net + this.size + 0.02;
    // The first moments are free, so a slow thumb does not lose at once.
    this.won += (this.inside ? 0.3 - this.hard * 0.08 : this.time < 1.6 ? 0 : -(0.17 + this.hard * 0.05)) * dt;
    if (this.won >= 1) this.state = 'won'; else if (this.won <= 0) this.state = 'lost';
  }
}
