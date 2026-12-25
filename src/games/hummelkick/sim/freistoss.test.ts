import { expect, test } from 'vitest';
import { FREISTOESSE, freistossAufbau } from './freistoss';
import { World } from './world';

/** Tries aims, bends and powers until one scores through every flower. */
function loesbar(i: number) {
  const s = FREISTOESSE[i], w = new World(freistossAufbau(s, 'pieks'));
  for (const bogen of [0, -0.7, 0.7, -0.4, 0.4, -1, 1]) for (const kraft of [0.5, 0.9, 0.1]) for (let hx = 90; hx <= 174; hx += 7) {
    w.aufstellen(); w.rng.state = 7; w.wisch(hx - w.ball.x, -w.ball.y, kraft, bogen);
    for (let n = 0; n < 400 && !w.ausgang; n++) { w.step(1 / 60); w.events = []; }
    if (w.ausgang === 'tor' && w.gepflueckt.size === s.blumen.length) return true;
  }
  return false;
}
test.each(FREISTOESSE.map((s, i) => [s.id, i] as const))('free kick %s can be won with every flower', (_, i) => expect(loesbar(i)).toBe(true), 20000);
