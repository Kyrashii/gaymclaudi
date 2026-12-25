import { describe, expect, it } from 'vitest';
import { openSave, type Save } from '@kit/save';
import { FIRST } from './levels/daily';
import { SISTER } from './levels/index';
import { CLOVER, FRESH, HOME, PAR, Progress, TO_OPEN, type ProgressData } from './progress';

const fresh = () => new Progress(openSave('t', FRESH, {}, null));
it('keeps marks from different tries and never takes one away', () => {
  const p = fresh(), r = { world: 0, n: 0 };
  p.finish(r, 9, 4, true); const b = p.finish(r, 4, 4, false);
  expect(b.fresh).toBe(PAR); expect(p.got(r)).toBe(7); expect(p.best(r)).toBe(4);
});
it('opens the next world after enough levels, and one unsolved level never blocks the way', () => {
  const p = fresh();
  expect(p.playable({ world: 0, n: 1 })).toBe(true); expect(p.playable({ world: 0, n: 2 })).toBe(false);
  let news: number[] = [];
  for (let n = 1; n <= TO_OPEN; n++) news = p.finish({ world: 0, n }, 5, 5, false).opened;
  expect(news).toEqual([1]); expect(p.playable({ world: 1, n: 0 })).toBe(true); expect(p.after({ world: 0, n: 8 })).toEqual({ world: 0, n: 9 });
});

const load = (data: Partial<ProgressData>) => new Progress({ data: { ...structuredClone(FRESH), ...data }, write() {} } as unknown as Save<ProgressData>);
const solved = (worlds: number, mark = 7) => Object.fromEntries(Array.from({ length: worlds * 12 }, (_, i) => [`${1 + Math.floor(i / 12)}-${1 + (i % 12)}`, mark]));

describe('dailies, hats and old saves', () => {
  it('keeps the full moon of a save from the time of eight worlds and leads on to the ninth', () => {
    const p = load({ got: solved(8), at: { world: 7, n: 11 }, ended: true });
    expect(p.moon()).toBe(8);
    expect(p.onward()).toEqual({ world: 8, n: 0 });
    expect(p.finish({ world: 8, n: 0 }, 3, 3, true)).toMatchObject({ full: false, moon: 0 });
  });
  it('ends once the eight worlds are done, not only after the extra ones', () => {
    const got = solved(8); delete got['8-12'];
    expect(load({ got }).finish({ world: 7, n: 11 }, 9, 5, false)).toMatchObject({ full: true, moon: 8, now: HOME });
  });
  it('hands out a hat with the clover that reaches its price, once', () => {
    const got = { '1-1': 7, '1-2': 7, '1-3': 7 }, p = load({ got }), day = { world: -1, n: FIRST };
    expect(p.finish(day, 9, 4, false).hat).toBeNull();
    expect(p.finish(day, 9, 4, true).hat?.id).toBe('bluete');
    expect(p.finish(day, 4, 4, true)).toMatchObject({ hat: null, fresh: PAR, all: HOME | CLOVER | PAR });
  });
  it('counts days in a row and leaves today open until it is over', () => {
    const now = FIRST + 9, day = (n: number) => ({ [`tag-${n}`]: HOME });
    expect(load({ got: { ...day(now - 1), ...day(now - 2), ...day(now - 4) } }).streak(now)).toBe(2);
    expect(load({ got: { ...day(now), ...day(now - 1), ...day(now - 2) } }).streak(now)).toBe(3);
    expect(load({ got: day(now - 2) }).streak(now)).toBe(0);
  });
  it('never counts a home-made puzzle, however often it is solved', () => {
    const p = load({}); expect(p.finish({ world: -2, n: 0 }, 0, 0, true)).toMatchObject({ now: 7, fresh: 0, hat: null, item: null }); expect(p.data.got).toEqual({}); expect(p.stars()).toBe(0);
  });
  it('opens Flocke’s world after twenty levels, even together with another one, and she moves into the garden later', () => {
    const p = load({ got: Object.fromEntries([...Array.from({ length: 12 }, (_, i) => `1-${i + 1}`), ...Array.from({ length: 7 }, (_, i) => `2-${i + 1}`)].map((k) => [k, 1])) });
    expect(p.open(SISTER)).toBe(false); expect(p.finish({ world: 1, n: 7 }, 9, 1, false).opened).toEqual([2, SISTER]); expect(p.sister()).toBe(false);
    for (let n = 0; n < TO_OPEN; n++) p.finish({ world: SISTER, n }, 9, 1, false); expect(p.sister()).toBe(true); expect(p.moon()).toBe(1);
  });
  it('does not move the place in the worlds when a puzzle of the day is solved', () => {
    const p = load({ got: solved(1), at: { world: 1, n: 3 } }); p.finish({ world: -1, n: FIRST }, 5, 5, true);
    expect(p.data.at).toEqual({ world: 1, n: 3 }); expect(p.marks()).toBe(36);
  });
});
