import { expect, it } from 'vitest';
import { openSave } from '@kit/save';
import { parseNotes } from '@kit/audio';
import { GIANT } from './sim/levels';
import { FRESH, HOME, Progress, TO_OPEN } from './progress';
import { INFO, KINDS } from './sim/kinds';
import { decode, encode, toLevel, type Board } from './sim/share';
import { SONGS } from './sound';

const fresh = () => new Progress(openSave('x', FRESH, {}, null));

it('three puzzles are open, and solving one opens the next', () => {
  const p = fresh(), open = () => [0, 1, 2, 3, 4].filter((n) => p.playable({ world: 0, n }));
  expect(open()).toEqual([0, 1, 2]); p.finish({ world: 0, n: 2 }, 0); expect(open()).toEqual([0, 1, 2, 3]); expect(p.onward()).toEqual({ world: 0, n: 0 });
});
it('the next world opens once, and berries from several runs add up', () => {
  const p = fresh(); let opened = 0; for (let n = 0; n < TO_OPEN + 1; n++) opened += p.finish({ world: 0, n }, 1).world; expect(opened).toBe(1); expect(p.open(1)).toBe(true); expect(p.open(2)).toBe(false);
  expect(p.finish({ world: 0, n: 0 }, 6)).toMatchObject({ fresh: 6, all: 7, first: false }); expect(p.berries()).toBe(TO_OPEN + 3); expect(p.dresses()).toBe(2);
});
it('giants open with their world, and lead on to the next one that waits', () => {
  const p = fresh(); expect(p.waiting()).toEqual([]); p.finish({ world: 0, n: 0 }, 0); p.finish({ world: 0, n: 1 }, 0); expect(p.finish({ world: 0, n: 2 }, 0).giant).toBe(true); expect(p.waiting()).toEqual([0]);
  for (let n = 3; n < TO_OPEN; n++) p.finish({ world: 0, n }, 0); expect(p.waiting()).toEqual([0, 1]); expect(p.finish({ world: GIANT, n: 1 }, 7)).toMatchObject({ fresh: 7, giant: false, world: 0 }); expect(p.after({ world: GIANT, n: 1 })).toEqual({ world: GIANT, n: 0 }); expect(p.berries()).toBe(3);
});
it('days in a row survive until the evening', () => { const p = fresh(); for (const n of [98, 99]) p.data.got[`-1-${n}`] = HOME; expect(p.streak(100)).toBe(2); expect(p.streak(101)).toBe(0); });

it('a shared machine arrives as it was sent, and broken links do not', () => {
  const b: Board = { world: 4, start: { x: 2.5, y: 13, dir: -1 }, nest: { x: 9.5, y: 0.25 }, berries: [[3, 4.5], [11, 15]], done: true, items: KINDS.map((k, n) => ({ k, x: n % 12, y: n / 2 + (n % 2 ? 0.25 : 0), a: INFO[k].flip ? 1 : INFO[k].turn ? -6 : 0, ...(n % 2 ? { own: true } : {}), ...(k === 'tor' ? { g: 3, h: 3 } : {}), ...(k === 'mauer' ? { w: 3, h: 0.5 } : {}) })) };
  const code = encode(b); expect(decode(code)).toEqual(b); expect(encodeURIComponent(code)).toBe(code); expect(toLevel(b, '').tray).toMatchObject({ brett: 1 });
  const tall: Board = { ...b, tall: true, start: { x: 2, y: 30, dir: 1 }, items: [{ k: 'rad', x: 5, y: 25, a: 1 }] }; expect(decode(encode(tall))).toEqual(tall); expect(toLevel(tall, '').h).toBe(32); expect(decode(encode({ ...tall, tall: false }))).toBeNull();
  for (const bad of ['', '1', 'abc', code.slice(0, -1), `${code}A`, code.replace('1', '2'), code.slice(0, 30) + '%' + code.slice(31), '1'.repeat(5000)]) expect(decode(bad)).toBeNull();
});
it('every tune fills its bars', () => { for (const [name, s] of Object.entries(SONGS)) for (const t of s.tracks) { const beats = parseNotes(t.notes).length / (t.steps ?? 4); expect([name, t.voice, beats % 4]).toEqual([name, t.voice, 0]); if (t.notes.length > 60) expect([name, beats]).toEqual([name, 32]); } });
