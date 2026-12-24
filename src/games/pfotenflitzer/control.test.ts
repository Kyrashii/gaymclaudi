import { expect, test } from 'vitest';
import { DRIFT_AT, FULL, LET_GO, REACH, Thumb } from './control';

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
