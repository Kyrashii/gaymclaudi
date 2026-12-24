import { Rng } from '@kit/math';
import { describe, expect, it, vi } from 'vitest';
import { COLS, PIECES, ROWS, blank, courseOfOwn, decode, encode, flaws, invent, type Own } from './own';
import { compass, putt } from './solve';
import { World } from './world';

// Real physics takes its time when other suites run beside it.
vi.setConfig({ testTimeout: 60_000 });

const board = (seed: number): Own => { const r = new Rng(seed); return invent(() => r.next(), 'wiese'); };
/** Plays like a patient person: tries many putts from where the ball lies and takes the best. */
function round(o: Own, most: number, looks: number, seed = 3) {
  const c = courseOfOwn(o), far = compass(c), r = new Rng(seed); let w = new World(c);
  for (let k = 0; k < most && w.s.mode !== 'cup'; k++) { let best: World | null = null, score = Infinity; for (let i = 0; i < looks; i++) { const v = new World(c, structuredClone(w.s)), end = putt(v, [r.int(0, 80), r.range(0, 6.283), r.range(0.15, 1)]), s = end === 'cup' ? -1 : far(v.s) + (end === 'lost' ? 5 : 0); if (s < score) { score = s; best = v; } } w = best!; }
  return w.s;
}

describe('links', () => {
  it('carry a hole with its name, look and record unharmed', () => {
    for (let i = 1; i < 30; i++) { const o = { ...board(i), record: i, name: 'Größer & „schöner“ #1.5' }; expect(decode(encode(o))).toEqual({ ...o, name: o.name.slice(0, 20).trim() }); }
  });
  it('are refused when somebody has tampered with them', () => {
    const good = encode(board(1)), at = (i: number, v: number) => { const b = [...atob(good.split('.')[0].replaceAll('-', '+').replaceAll('_', '/'))]; b[i] = String.fromCharCode(v); return btoa(b.join('')).replaceAll('+', '-').replaceAll('/', '_'); };
    for (const bad of ['', 'x', good.slice(4), good.slice(0, 20), '%%%.%%%', at(0, 9), at(1, 77), at(9, 255)]) expect(decode(bad), bad).toBeNull();
    expect(decode(good.split('.')[0] + '.%3Cb%3EHallo%3C%2Fb%3E')!.name).not.toMatch(/[<>]/);
  });
});

it('invents holes that can be finished', () => {
  for (let i = 1; i <= 14; i++) { const o = board(i * 31); expect(flaws(o)).toBeNull(); expect(round(o, 12, 26).mode, encode(o)).toBe('cup'); }
});

it('a ramp leads up to a platform and a gate opens for its switch', () => {
  const o: Own = { name: 'x', world: 'wiese', record: 0, tiles: Array.from({ length: COLS * ROWS }, blank) }, put = (row: number, piece: (typeof PIECES)[number], high = false) => { o.tiles[row * COLS + 2] = { piece, dir: 0, high }; };
  put(0, 'start'); put(1, 'schalter'); put(2, 'gatter'); put(3, 'rampe'); put(4, 'bahn', true); put(5, 'loch', true);
  expect(round(o, 6, 60).mode).toBe('cup');
});

it('any jumble of pieces keeps the ball in play', () => {
  const r = new Rng(12);
  for (let n = 0; n < 25; n++) {
    const o = board(n + 500); o.tiles = o.tiles.map((t) => (t.piece === 'start' || t.piece === 'loch' ? t : { piece: r.chance(0.3) ? 'leer' : r.pick(PIECES.filter((p) => p !== 'start' && p !== 'loch')), dir: r.int(0, 3), high: r.chance(0.3) }));
    const w = new World(courseOfOwn(o));
    for (let i = 0; i < 8 && w.s.mode !== 'cup'; i++) { const end = putt(w, [r.int(0, 60), r.range(0, 6.283), r.range(0.3, 1)]); expect(end === 'cup' || w.ready, `${encode(o)} putt ${i}`).toBe(true); expect(Number.isFinite(w.ball.x + w.ball.h)).toBe(true); }
  }
});
