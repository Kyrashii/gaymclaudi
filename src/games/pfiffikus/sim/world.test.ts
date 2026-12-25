import { describe, expect, it } from 'vitest';
import type { LevelDef } from './level';
import { World } from './world';

const def: LevelDef = { id: 'probe-1', world: 'wiese', name: 'Probe', par: 1, maps: [`
......................
......................
......................
S...a.................
#####.................
#####################.
#####################E`] };
const still = { x: 0, y: 0, jump: false, dash: false };
const run = (w: World, frames: number) => { for (let i = 0; i < frames; i++) w.step(1 / 60, still); };

describe('chains', () => {
  /** Drops the kettle on foes, one after the other; `rest` lets it land in between. */
  const stomp = (n: number, rest: boolean) => {
    const w = new World(def); w.safe = 99; if (!rest) w.hero.y = 24;
    for (let i = 0; i < n; i++) {
      const f = { ...w.foes[0], gone: false, x: w.hero.x, y: rest ? w.level.start.y : w.hero.y + 16 };
      w.foes = [f]; if (rest) w.hero.y = f.y - 20; w.hero.vy = 120; w.hero.ground = false;
      run(w, 6); expect(f.gone).toBe(true);
      if (rest) run(w, 90);
    }
    return w;
  };
  it('pay more sugar with every foe while the kettle stays in the air', () => expect(stomp(3, false).sugar).toBe(2 + 3));
  it('end on the ground', () => expect(stomp(3, true).sugar).toBe(0));
  it('survive a killed tab', () => { const w = stomp(3, false); expect(new World(def, { from: w.snapshot() }).sugar).toBe(5); });
});
