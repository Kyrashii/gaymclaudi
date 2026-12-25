import { expect, test } from 'vitest';
import type { Input, Touch } from '@kit/input';
import type { Viewport } from '@kit/viewport';
import { Race } from './sim/race';
import { DRIFT_AT, FULL, LET_GO, REACH, Controls, Thumb } from './control';

test('one thumb steers softly, drifts far out and lets go in the middle', () => {
  const t = new Thumb();
  t.move(3, true); expect(t.steer).toBe(0);
  t.move(FULL * 0.6, true); expect(t.steer).toBeGreaterThan(0.2); expect(t.steer).toBeLessThan(0.7); expect(t.drift).toBe(0);
  t.move(DRIFT_AT + 1, true); expect(t.drift).toBe(1);
  // Easing off opens the drift up without ending it.
  t.move(REACH, true); expect(t.steer).toBe(1);
  t.move(LET_GO + 5, true); expect(t.drift).toBe(1); expect(t.steer).toBeLessThan(-0.7);
  t.move(LET_GO - 2, true); expect(t.drift).toBe(0);
});
test('swinging right over to the other side ends one drift and starts the next', () => {
  const t = new Thumb(); t.move(REACH, true); t.move(-20, true); expect(t.drift).toBe(0); t.move(5, true); t.move(-REACH, true); expect(t.drift).toBe(-1);
});
test('with buttons a long pull only steers', () => { const t = new Thumb(); t.move(-REACH, false); expect(t.drift).toBe(0); expect(t.steer).toBe(-1); });

test('two players across the table: each half moves only its own kart, and right is right for both', () => {
  const heard: Record<string, ((t: unknown) => void)[]> = {}, tell = (name: string, t: Partial<Touch>) => heard[name].forEach((f) => f(t));
  const input = { on: (n: string, f: (t: unknown) => void) => ((heard[n] ??= []).push(f), () => {}), keys: new Set<string>(), axis: () => ({ x: 0, y: 0 }) } as unknown as Input, view = { width: 400, height: 800, css: 1 } as Viewport;
  const both = [0, 1].map((i) => Object.assign(new Controls(input, view, i), { on: true, shared: true })), look = { racer: 'mochi', body: 'teetasse' } as const;
  const race = new Race({ track: 'butterblume', cls: 'ruhig', racer: 'kruemel', body: 'seifenkiste', mode: 'race', second: look, seed: 1 }), feed = () => both.forEach((c) => c.feed(race, 1 / 60));
  // The upper player looks from the other side, so their right is the screen's left.
  const t = { id: 1, x: 200, y: 200, startX: 200, startY: 200, age: 0, time: 0 } as Touch; tell('down', t); t.x = 150; t.time = 500; tell('move', t); feed();
  expect(race.inputs[1].steer).toBeGreaterThan(0.5); expect(race.inputs[0].steer).toBe(0); expect(race.holds).toEqual([false, true]);
  // The thumb may slide over the middle without changing hands.
  t.y = 600; tell('move', t); feed(); expect(race.inputs[1].steer).toBeGreaterThan(0.5); expect(race.inputs[0].steer).toBe(0);
  tell('up', t); race.time = 5; race.karts.forEach((k) => { k.item = 'keks'; });
  const tap = { id: 2, x: 100, y: 700, startX: 100, startY: 700, age: 0, time: 1000 } as Touch; tell('down', tap); tap.time = 1080; tell('up', tap); feed();
  expect(race.inputs.map((d) => d.use)).toEqual([true, false]);
  // Alone, the whole screen is the first player's and the second one stays out of it.
  both.forEach((c) => { c.shared = false; }); both[1].on = false; const solo = { ...t, id: 3, x: 200, y: 200, owner: undefined } as Touch; tell('down', solo); solo.x = 260; tell('move', solo); feed(); expect(race.inputs[0].steer).toBeGreaterThan(0.5); expect(() => tell('up', solo)).not.toThrow();
});
