import { describe, expect, it } from 'vitest';
import { pick, steer } from './bot';
import { NIGHT, type HeroId, type StageId } from './data';
import { World, type RunSetup } from './world';

const setup = (o: Partial<RunSetup> = {}): RunSetup => ({ hero: 'fox', stage: 'garten', endless: false, perms: {}, seed: 5, ...o });
function night(w: World, until: number) {
  let m = { x: 0, y: 0 }, n = 0;
  while ((w.phase === 'play' || w.phase === 'choose') && w.time < until) {
    if (w.phase === 'choose') { w.choose(pick(w, w.offers())); continue; }
    if (n++ % 6 === 0) m = steer(w);
    w.step(1 / 60, m.x, m.y); w.events.length = 0;
  }
  return w;
}

describe('balance, played by a mediocre bot', () => {
  const heroes: HeroId[] = ['fox', 'rabbit', 'hedgehog', 'frog'];
  const wins = (stage: StageId, perms: RunSetup['perms']) => heroes.filter((hero, i) => night(new World(setup({ hero, stage, perms, seed: 40 + i })), NIGHT + 200).phase === 'won').length;
  it('the first garden night can be won without upgrades', () => expect(wins('garten', {})).toBeGreaterThanOrEqual(2), 30000);
});
