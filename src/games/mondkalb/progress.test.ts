import { expect, it } from 'vitest';
import { openSave } from '@kit/save';
import { FRESH, PAR, Progress, TO_OPEN } from './progress';

const fresh = () => new Progress(openSave('t', FRESH, {}, null));
it('keeps marks from different tries and never takes one away', () => {
  const p = fresh(), r = { world: 0, n: 0 };
  p.finish(r, 9, 4, true); const b = p.finish(r, 4, 4, false);
  expect(b.fresh).toBe(PAR); expect(p.got(r)).toBe(7); expect(p.best(r)).toBe(4);
});
it('opens the next world after enough levels, and one unsolved level never blocks the way', () => {
  const p = fresh();
  expect(p.playable({ world: 0, n: 1 })).toBe(true); expect(p.playable({ world: 0, n: 2 })).toBe(false);
  let news = -1;
  for (let n = 1; n <= TO_OPEN; n++) news = p.finish({ world: 0, n }, 5, 5, false).opened;
  expect(news).toBe(1); expect(p.playable({ world: 1, n: 0 })).toBe(true); expect(p.after({ world: 0, n: 8 })).toEqual({ world: 0, n: 9 });
});
