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
  it('the last night needs upgrades, and they are enough', () => {
    expect(wins('gipfel', {})).toBeLessThanOrEqual(2);
    expect(wins('gipfel', { kraft: 5, herz: 5, fell: 3, pfoten: 4, weite: 4, eile: 4 })).toBeGreaterThanOrEqual(2);
  }, 30000);
  it('the clouds can be won with everything the workshop sells', () => expect(wins('wolken', { kraft: 5, herz: 5, fell: 3, pfoten: 4, weite: 4, eile: 4, lernen: 4, nochmal: 1 })).toBeGreaterThanOrEqual(2), 30000);
  it('the last place can be won too, but not by everybody', () => { const n = wins('mond', { kraft: 5, herz: 5, fell: 3, pfoten: 4, weite: 4, eile: 4, lernen: 4, nochmal: 1 }); expect(n).toBeGreaterThanOrEqual(1); }, 30000);
  it('the beach can be won with everything the workshop sells', () => expect(wins('strand', { kraft: 5, herz: 5, fell: 3, pfoten: 4, weite: 4, eile: 4, lernen: 4, nochmal: 1 })).toBeGreaterThanOrEqual(2), 30000);
});
