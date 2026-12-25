import { expect, test } from 'vitest';
import { play } from './bot';
import { SCENES } from './scenes';
import { World } from './world';

// The other half, see story-a.test.ts.
test.each([['schnee', 34], ['sand', 28], ['hummel', 56], ['rhabarber', 66], ['lichter', 66], ['igel', 60]] as const)('%s can be won by building sensibly', (id, minutes) => {
  const w = new World(SCENES.find((s) => s.id === id)!); play(w, minutes);
  expect(w.s.won, `chapter ${w.s.step}, ${w.pop} Wusel`).toBe(true);
}, 60000);
