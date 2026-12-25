import { Rng } from '@kit/math';
import { describe, expect, it, vi } from 'vitest';
import { ALL, WORLDS, courseOf, parse } from './holes';
import solutions from './solutions.json';
import { putt, settle, type Shot } from './solve';
import { TRICKS, courseOfTrick, judge } from './tricks';
import { World } from './world';

// Real physics takes its time when other suites run beside it.
vi.setConfig({ testTimeout: 60_000 });

const known = solutions as unknown as Record<string, Shot[]>;

describe.each(WORLDS)('%s', (name) => {
  const ids = ALL.filter((id) => id.startsWith(`${name}/`));

  // Also what the tip button and the title screen play, so it has to hold after every change to the physics.
  it.each(ids)('%s can be holed within par', (id) => {
    const w = new World(courseOf(id)), shots = known[id];
    for (const s of shots) if (putt(w, s) === 'cup') break;
    expect(w.s.mode).toBe('cup');
    expect(w.s.strokes).toBeLessThanOrEqual(parse(id).def.par);
  });

  it('never loses or traps the ball, whatever is played', () => {
    const rng = new Rng(name.length * 97);
    for (const id of ids) {
      let w = new World(courseOf(id));
      for (let i = 0; i < 24; i++) {
        if (w.s.mode === 'cup') w = new World(w.c);
        const what = `${id} putt ${i}`, end = putt(w, [rng.int(0, 90), rng.range(0, Math.PI * 2), rng.range(0.3, 1)]), { x, y, h } = w.ball;
        expect(end === 'cup' || w.ready, `${what} does not come to rest`).toBe(true);
        expect([x, y, h].every(Number.isFinite), what).toBe(true);
        const deck = w.deckAt(x, y, h, w.time); // A lift may well be up.
        if (end !== 'cup') expect(deck ? Math.abs(h - w.heightOn(deck, x, y, w.time) - 0.2) : Infinity, `${what} rests off the floor`).toBeLessThan(0.25);
      }
    }
  });
});

it.each(TRICKS.map((t, i) => [t.name, i] as const))('challenge "%s" can be done', (_name, i) => {
  const t = TRICKS[i], w = new World(courseOfTrick(t));
  for (const s of known[`trick/${i}`]) { expect(judge(t, w.s)).toBe('open'); if (putt(w, s) === 'cup') break; }
  expect(judge(t, w.s)).toBe('won');
});

it('goes on exactly the same from a saved state', () => {
  for (const id of ['zucker/3', 'lagune/5', 'sterne/4'] as const) {
    const a = new World(courseOf(id));
    a.shoot(1.4, 0.7);
    for (let i = 0; i < 50; i++) a.step();
    const b = new World(courseOf(id), JSON.parse(JSON.stringify(a.s)));
    settle(a); settle(b);
    expect(b.s).toEqual(a.s);
  }
});

it('keeps a treat in hand over a closed tab, and gives the bag back for the next putt', () => {
  const a = new World(courseOf('rummel/0'));
  a.shoot(Math.PI / 2, 0.6);
  for (let i = 0; i < 600 && !a.armed; i++) a.step();
  const b = new World(courseOf('rummel/0'), JSON.parse(JSON.stringify(a.s)));
  for (const w of [a, b]) { w.use(); settle(w); }
  expect(b.s).toEqual(a.s);
  expect(a.s.treat).toBeUndefined();
  const [x, y] = a.c.def.things!.find((t) => t.kind === 'bag')!.at;
  Object.assign(a.ball, { x, y: y - 1.5, h: 0.2 });
  a.shoot(Math.PI / 2, 0.3);
  for (let i = 0; i < 200 && !a.armed; i++) a.step();
  expect(a.armed).toBe(true);
});
