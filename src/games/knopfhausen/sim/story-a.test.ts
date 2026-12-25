import { expect, test } from 'vitest';
import { play } from './bot';
import { SCENES } from './scenes';
import { World } from './world';

// Two files, so the long villages run side by side. The limits are about half again what the bot needs.
test.each([['stiefel', 10], ['toast', 22], ['inseln', 34], ['tee', 50], ['buch', 62], ['kater', 45], ['fest', 72]] as const)('%s can be won by building sensibly', (id, minutes) => {
  const w = new World(SCENES.find((s) => s.id === id)!); play(w, minutes);
  expect(w.s.won, `chapter ${w.s.step}, ${w.pop} Wusel`).toBe(true);
}, 60000);
