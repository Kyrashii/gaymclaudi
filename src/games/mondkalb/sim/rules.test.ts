import { describe, expect, it } from 'vitest';
import { parse, type Sketch } from './parse';
import { look, move, won, type Level, type Move, type State } from './rules';

const board = (map: string, sun: Sketch['sun'], o: Partial<Sketch> = {}) => parse({ name: 'test', map, sun, par: 0, ...o });
const cell = (l: Level, x: number, y: number) => y * l.w + x;
const shade = (l: Level, s: State) => Array.from({ length: l.h }, (_, y) => Array.from(look(l, s).shade.slice(y * l.w, (y + 1) * l.w)).join(''));
const go = (l: Level, s: State, m: Move) => { const to = move(l, s, m); if (typeof to === 'string') throw new Error(to); return to; };

describe('light', () => {
  it('casts a shadow as long as the thing is high, away from the sun', () => {
    const map = '.....\n.....\n@.2..\n.....\n..1..';
    expect(shade(board(map, 'e', { low: true }), board(map, 'e', { low: true }).start)).toEqual(['00000', '00000', '11000', '00000', '11000']);
    const l = board('.....\n..@..\n..2..\n.....\n..1..', 's');
    expect(shade(l, l.start)).toEqual(['00100', '00100', '00000', '00100', '00000']);
  });
  it('lets a raised sunflower shade the next one, which then ducks and shades nothing', () => {
    const l = board('f.f.f@', 'w'), f = look(l, l.start);
    expect([...f.high]).toEqual([2, 0, 0, 0, 2, 0]);
  });
});

describe('moves', () => {
  it('keeps the calf out of the sun when it walks and when the sun turns', () => {
    const l = board('...\n1@.\n...', 'w');
    expect(move(l, l.start, { t: 'step', dir: 1 })).toBe('bright');
    expect(move(l, l.start, { t: 'turn', by: 1 })).toBe('bright');
    expect(move(l, l.start, { t: 'step', dir: 3 })).toBe('blocked');
  });
  it('lets the calf push its own shade towards the sun, but not away from it', () => {
    const l = board('..a@', 'w'), s = go(l, l.start, { t: 'step', dir: 3 });
    expect(s.crates).toEqual([cell(l, 1, 0) * 4 + 1]);
    const back = board('1@a..', 'w');
    expect(move(back, back.start, { t: 'step', dir: 1 })).toBe('bright');
  });
  it('turns a crate in the water into a bridge that casts no shadow', () => {
    const l = board('2....\n~a@.3', 'e'), s = go(l, l.start, { t: 'step', dir: 3 });
    expect(s.crates).toHaveLength(0);
    expect(look(l, s).block[cell(l, 0, 1)]).toBe(0);
    expect(look(l, s).high[cell(l, 0, 1)]).toBe(0);
  });
  it('opens a gate only while every rune is content', () => {
    const l = board('1@m=\n.s..', 'w');
    expect(look(l, l.start).open).toBe(false);
    const both = board('2@m=\n.s..', 'w');
    expect(look(both, both.start).open).toBe(true);
  });
});

describe('time passes when the sun moves', () => {
  it('sends a shaded cat towards the sun until something is in its way', () => {
    const l = board('..2..\n.3...\n..c..\n1@...', 'w'), s = go(l, l.start, { t: 'turn', by: 1 });
    expect(s.cats).toEqual([cell(l, 2, 1)]);
  });
  it('drifts clouds away from the sun and stops them at the edge', () => {
    const l = board('....\n@1..\n....', 'e', { clouds: [[3, 0], [0, 1]] });
    const s = go(l, { ...l.start, sun: 0 }, { t: 'turn', by: 1 });
    expect(s.clouds).toEqual([cell(l, 2, 0), cell(l, 0, 1)]);
  });
  it('grows beans one step at a time, only in the light and only up to three', () => {
    const l = board('o....\n.....\n.1@1.\n..1..', 'e');
    let s = l.start;
    for (const by of [1, -1, 1, -1] as const) s = go(l, s, { t: 'turn', by });
    expect(s.beans).toEqual([3]);
  });
});

describe('crystals and moon holes', () => {
  it('throws a beam to the side that lights shade until something stops it', () => {
    // The sun is in the west: light travels east, hits the crystal and goes up.
    const l = board('1@...\n2....\n..Z..', 'w');
    expect(shade(l, l.start)).toEqual(['01000', '01000', '00010']);
    const blocked = board('1@...\n.21..\n..Z..', 'w');
    expect(look(blocked, blocked.start).beam.some(Boolean)).toBe(false);
  });
  it('bends a beam at the next crystal, and a crystal in the shade throws none', () => {
    const l = board('..N..\n1@...\n..Z..', 'w'), f = look(l, l.start);
    expect([...f.beam].flatMap((b, c) => (b ? [c] : []))).toEqual([0, 1, 7, 10, 11]);
    const dark = board('.....\n2@Z..', 'w');
    expect(look(dark, dark.start).beam.some(Boolean)).toBe(false);
  });
  it('comes out of the other hole, but only into shade', () => {
    const l = board('1@h.\n....\n...h', 'w', {});
    expect(move(l, l.start, { t: 'step', dir: 1 })).toBe('bright');
    const ok = board('3@h.\n....\n..1h', 'w'), to = go(ok, ok.start, { t: 'step', dir: 1 });
    expect(to.hero).toBe(cell(ok, 3, 2));
  });
});

describe('Flocke, the little sister', () => {
  const pair = (l: Level, s: State) => [s.hero, s.pal].map((c) => [c! % l.w, Math.floor(c! / l.w)]), step = (dir: 0 | 1 | 2 | 3): Move => ({ t: 'step', dir });
  it('copies every step, and stays behind at things and at the edge of the shade', () => {
    const l = board('3...\n3@..\n2g..\nx.x.', 'w'); let s = go(l, l.start, step(1));
    expect(pair(l, s)).toEqual([[2, 1], [2, 2]]);
    s = go(l, s, step(1)); expect(pair(l, s)).toEqual([[3, 1], [2, 2]]);
    s = go(l, s, step(3)); expect(pair(l, s)).toEqual([[2, 1], [1, 2]]);
  });
  it('is in the way when she cannot move on, for the calf and for crates', () => {
    const l = board('3@g3', 'w'); expect(move(l, l.start, step(1))).toBe('blocked');
    const k = board('....\n3@ag\n....', 'w', { clouds: [[3, 1]] }); expect(move(k, k.start, step(1))).toBe('heavy');
  });
  it('keeps the sun from turning while she would stand in the light, and both have to get home', () => {
    const l = board('.1.\n3@.\n.g.\n...', 'n', { clouds: [[1, 2]] }), t = move(l, l.start, { t: 'turn', by: 1 }); expect(t).toBe('bright');
    const h = board('3x@\n3gx', 'w'), end = go(h, h.start, step(3)); expect(won(h, end)).toBe(false);
    const k = board('3x@\n3xg', 'w'); expect(won(k, go(k, k.start, step(3)))).toBe(true);
  });
});
