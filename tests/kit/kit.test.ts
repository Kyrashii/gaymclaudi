import { describe, expect, it, vi } from 'vitest';
import { pickDir } from '@kit/gl/atlas';
import { noteToHz, parseNotes } from '@kit/audio';
import { Stepper } from '@kit/loop';
import { openSave } from '@kit/save';
import { fitScale } from '@kit/viewport';

const store = (init: Record<string, string> = {}) => { const m = new Map(Object.entries(init)); return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; };

describe('saves survive updates of a game', () => {
  const defaults = { gold: 0, tools: { rake: 1, hoe: 0 }, done: [] as string[] };
  it('keeps old progress and fills in fields added later', () => {
    const s = store({ k: JSON.stringify({ v: 1, d: { gold: 7, tools: { rake: 3 }, done: ['a'] } }) });
    expect(openSave('k', defaults, {}, s).data).toEqual({ gold: 7, tools: { rake: 3, hoe: 0 }, done: ['a'] });
  });
  it('migrates from an older version', () => {
    const s = store({ k: JSON.stringify({ v: 1, d: { coins: 12 } }) });
    expect(openSave('k', defaults, { version: 2, migrate: (o) => ({ gold: o.coins }) }, s).data.gold).toBe(12);
  });
  it('starts fresh on a damaged save but keeps a copy of it', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const s = store({ k: '{oops' });
    expect(openSave('k', defaults, {}, s).data).toEqual(defaults);
    expect(s.m.get('k:broken')).toBe('{oops');
  });
  it('never hands out the shared defaults', () => {
    openSave('a', defaults, {}, store()).data.tools.rake = 99;
    expect(openSave('b', defaults, {}, store()).data.tools.rake).toBe(1);
  });
});

describe('fixed time step', () => {
  it('runs the same number of steps at 30, 60 and 120 Hz', () => {
    const count = (hz: number) => { let n = 0; const s = new Stepper(() => n++); for (let i = 0; i < hz * 2; i++) s.advance(1 / hz); return n; };
    for (const hz of [30, 60, 120]) expect(Math.abs(count(hz) - 120)).toBeLessThanOrEqual(1);
  });
  it('does not spiral after a long stall', () => { let n = 0; new Stepper(() => n++).advance(30); expect(n).toBeLessThanOrEqual(5); });
});

it('mirrors the headings the atlas does not contain', () => {
  const dirs = [0, 45, 90, 135, 180], deg = (d: number) => (d * Math.PI) / 180;
  expect(pickDir(dirs, deg(90))).toEqual({ row: 0, flip: false }); // down
  expect(pickDir(dirs, deg(0))).toEqual({ row: 2, flip: false }); // right
  expect(pickDir(dirs, deg(180))).toEqual({ row: 2, flip: true }); // left
  expect(pickDir(dirs, deg(-135))).toEqual({ row: 3, flip: true }); // up left
});

it('covers every phone with whole device pixels', () => {
  for (const [css, dpr] of [[320, 2], [360, 3], [390, 3], [412, 2.625], [430, 3]]) {
    const k = fitScale(css * dpr, 216);
    expect(Number.isInteger(k)).toBe(true);
    expect((css * dpr) / k).toBeGreaterThanOrEqual(215);
    expect((css * dpr) / k).toBeLessThan(330);
  }
});

it('reads tunes: holds lengthen notes, chords stack, rests stay silent', () => {
  expect(noteToHz('A4')).toBeCloseTo(440);
  const [a, b, c, d] = parseNotes('A4 - | . C4+E4');
  expect(a).toEqual({ hz: [440], len: 2 }); expect(b).toBeNull(); expect(c).toBeNull(); expect(d!.hz).toHaveLength(2);
});
