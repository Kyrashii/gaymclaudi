import { expect, test } from 'vitest';
import { play } from './bot';
import { Run } from './run';
import type { HeroId } from './types';

/** The bot looks one card ahead and builds no real deck. It should win now and then, and rarely fall in the first fights. */
test.each<HeroId>(['bruno', 'okka', 'wolke'])('%s: a mediocre player gets far, sometimes home, and never for free', (hero) => {
  let wins = 0, early = 0, kitchen = 0; const N = 50;
  for (let seed = 1; seed <= N; seed++) {
    const { s } = play(Run.start({ hero, seed: seed * 7919 })) as unknown as Run;
    if (s.screen.k === 'over' && s.screen.won) wins++;
    if (s.act === 0 && s.path.length <= 4) early++;
    if (s.act > 0) kitchen++;
  }
  console.log(hero, { wins, early, kitchen });
  expect(wins).toBeGreaterThan(0); expect(wins).toBeLessThan(N * 0.45);
  expect(early).toBeLessThan(N * 0.08); expect(kitchen).toBeGreaterThan(N * 0.35);
}, 240_000);
