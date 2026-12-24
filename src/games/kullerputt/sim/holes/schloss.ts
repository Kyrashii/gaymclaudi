import { hill, rise, sum, type Height, type HoleDef } from '../course';
import { cut, disc, join, poly, rect, ring } from '../shape';

/** Way up round a tower: the height follows the angle, counted anticlockwise from the south. Flat again well before the cup. */
const stairs = (x0: number, y0: number, top: number): Height => (x, y) => {
  const a = ((Math.atan2(y - y0, x - x0) * 180) / Math.PI + 450) % 360, up = (from: number, to: number) => { const t = Math.min(1, Math.max(0, (a - from) / (to - from))); return t * t * (3 - 2 * t); };
  return a > 312 ? 0 : up(40, 150) * top;
};

export const schloss: HoleDef[] = [
  {
    name: 'Zugbrücke', par: 3, tee: [0, 0], cup: [0, 10],
    decks: [
      { shape: join(rect(-1.3, -1.1, 1.3, 4.4), rect(-1.3, 1.6, 4.2, 4.2)), open: [rect(-1, 4.1, 1, 4.7, 0)] },
      { shape: rect(-1.05, 4.3, 1.05, 6.95, 0), h: 0.01, floor: 'wood', bridge: true, on: () => true, by: [0], open: [rect(-1, 4, 1, 4.6, 0), rect(-1, 6.7, 1, 7.2, 0)] },
      { shape: rect(-2.4, 6.8, 2.4, 11.4, 0.7), open: [rect(-1, 6.5, 1, 7.1, 0)] },
    ],
    things: [{ kind: 'switch', at: [3.3, 2.9], r: 0.6 }, { kind: 'slider', a: [-1.5, 8.6], b: [1.5, 8.6], period: 3.8 }],
    ponds: [rect(-9, 4.6, 9, 6.6)],
    coins: [[2, 2.9], [0, 5.6, 0.3], [1.7, 10.4]],
  },
  {
    name: 'Glockenspiel', par: 3, tee: [0, 0], cup: [0, 10.4],
    decks: [{ shape: join(rect(-1.1, -1.1, 1.1, 3), rect(-3, 2, 3, 7, 0.7), rect(-1.1, 6, 1.1, 11.6)) }],
    things: [{ kind: 'bell', at: [-2, 4.8] }, { kind: 'bell', at: [2, 4.8] }, { kind: 'gate', at: [0, 7.8], size: [2.2, 0.4], by: [0, 1] }],
    coins: [[-2.4, 3], [2.4, 3], [0, 9.1]],
  },
  {
    name: 'Drachenatem', par: 3, tee: [0, 0], cup: [0, 11.6],
    decks: [{ shape: join(rect(-1.25, -1.1, 1.25, 12.8), rect(-1.25, 5.3, 1.25, 7)), open: [rect(1, 2.6, 1.6, 4.8, 0), rect(-1.6, 7.2, -1, 9.4, 0)] }],
    patches: [{ kind: 'wind', shape: rect(-1.25, 2.4, 1.25, 5, 0), dir: 0, power: 8, period: 3.6 }, { kind: 'wind', shape: rect(-1.25, 7, 1.25, 9.6, 0), dir: 180, power: 8, period: 3.6, phase: 0.5 }],
    coins: [[0.8, 3.6], [-0.8, 8.3], [0, 6]],
  },
  {
    name: 'Wendeltreppe', par: 4, tee: [0, 0], cup: [-2.7, 5.9],
    decks: [{ shape: cut(join(rect(-1.1, -1.1, 1.1, 2.9), ring(0, 5.6, 1.55, 3.85)), poly([[0, 5.6], [-7, 2.4], [-3.6, 0.4]])), h: stairs(0, 5.6, 0.85) }],
    coins: [[2.7, 5.6], [0, 8.3], [-1.9, 7.6]],
  },
  {
    name: 'Riesenlöffel', par: 2, tee: [0, 0], cup: [0, 14.2],
    decks: [{ shape: join(rect(-1.2, -1.1, 1.2, 3), rect(-2.4, 2.2, 2.4, 6.8, 0.7)) }, { shape: disc(0, 13.4, 2.9), h: sum(() => 1.1, hill(0, 14.2, 2.9, -0.35)) }],
    things: [{ kind: 'slider', a: [-1.6, 3.7], b: [1.6, 3.7], period: 3.4 }, { kind: 'cannon', at: [0, 5.6], to: [0, 11.8], peak: 2.6 }, { kind: 'bumper', at: [-1.5, 13], r: 0.4 }, { kind: 'bumper', at: [1.5, 13], r: 0.4 }],
    coins: [[-1.8, 5.8], [1.8, 5.8], [0, 15.6]],
  },
  {
    name: 'Turmaufzug', par: 3, tee: [0, 0], cup: [0, 10.8],
    decks: [
      { shape: rect(-1.3, -1.1, 1.3, 3), open: [rect(-1, 2.7, 1, 3.3, 0)] },
      { shape: rect(-1.15, 2.95, 1.15, 5.55, 0.1), h: 0.01, floor: 'wood', move: (t) => ({ h: 1.4 * rise(t, 6, 0.1, 0.5, 1.1) }), open: [rect(-1, 2.6, 1, 3.2, 0), rect(-1, 5.3, 1, 5.9, 0)] },
      { shape: rect(-2.3, 5.5, 2.3, 12, 0.6), h: 1.4, open: [rect(-1, 5.2, 1, 5.8, 0)] },
    ],
    things: [{ kind: 'popper', at: [-0.8, 8.2], period: 2.6 }, { kind: 'popper', at: [0.8, 8.2], period: 2.6, phase: 0.5 }],
    links: [[[0, 4.2], [0, 6.2]]],
    coins: [[0, 4.4, 1], [-1.7, 9.8], [1.7, 9.8]],
  },
  {
    name: 'Ritterturnier', par: 3, tee: [0, 0], cup: [0, 12.2],
    decks: [{ shape: join(rect(-1.2, -1.1, 1.2, 3), rect(-2.6, 2, 2.6, 10.4, 0.7), rect(-1.4, 9.8, 1.4, 13.4)) }],
    things: [{ kind: 'slider', a: [-2.1, 3.6], b: [2.1, 3.6], period: 3 }, { kind: 'block', at: [0, 5], size: [2.4, 0.5] }, { kind: 'slider', a: [2.1, 6.4], b: [-2.1, 6.4], period: 2.6 }, { kind: 'block', at: [-1.5, 7.8], size: [1.7, 0.5] }, { kind: 'block', at: [1.5, 7.8], size: [1.7, 0.5] }, { kind: 'slider', a: [-2.1, 9.2], b: [2.1, 9.2], period: 3.4 }],
    coins: [[-2.1, 5], [2.1, 5], [0, 7.8]],
  },
  {
    name: 'Spiegelsaal', par: 3, tee: [0, 0], cup: [0, 14.6],
    decks: [{ shape: join(rect(-1.3, -1.1, 1.3, 1.6), rect(-2.9, 1, 2.9, 4, 0.6)) }, { shape: rect(-4.5, 5.8, -1.5, 10, 0.5), h: 0.3 }, { shape: rect(1.5, 5.8, 4.5, 10, 0.5), h: 0.3 }, { shape: rect(-1.8, 11.4, 1.8, 15.8, 0.6), h: 0.6 }],
    things: [
      { kind: 'portal', a: [-2, 3.2], b: [-3, 6.6], out: 90 }, { kind: 'portal', a: [2, 3.2], b: [3, 6.6], out: 90 }, { kind: 'portal', a: [-3, 9.2], b: [0, 12.2], out: 90 },
      { kind: 'spinner', at: [3, 8.4], len: 1.1, arms: 2, speed: 1.4 }, { kind: 'post', at: [0, 3], r: 0.36 },
    ],
    coins: [[3, 9.6], [-2, 8], [1.3, 14.6]],
  },
  {
    name: 'Im Thronsaal', par: 4, tee: [0, 0], cup: [0, 13.2],
    decks: [
      { shape: join(rect(-1.2, -1.1, 1.2, 3), rect(-3.2, 2, 3.2, 6, 0.7)), open: [rect(-1, 5.7, 1, 6.3, 0)] },
      { shape: rect(-1.05, 5.95, 1.05, 8.95, 0), h: 0.01, floor: 'wood', bridge: true, on: () => true, by: [0, 1], open: [rect(-1, 5.6, 1, 6.2, 0), rect(-1, 8.7, 1, 9.3, 0)] },
      { shape: join(rect(-1.6, 8.8, 1.6, 11), disc(0, 12.8, 3.4)), h: hill(0, 13.2, 2, 0.4), open: [rect(-1, 8.5, 1, 9.1, 0)] },
    ],
    things: [{ kind: 'bell', at: [-2.2, 4.2] }, { kind: 'bell', at: [2.2, 4.2] }, { kind: 'orbit', at: [0, 13.2], radius: 1.9, r: 0.32, period: 6.5, n: 3 }],
    ponds: [rect(-9, 6.2, 9, 8.6)],
    coins: [[0, 4.6], [-2.8, 13.2], [2.8, 13.2]],
  },
];
