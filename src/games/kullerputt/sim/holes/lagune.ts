import { hill, ramp, sway, waves, type HoleDef } from '../course';
import { cut, disc, join, path, rect, ring } from '../shape';

export const lagune: HoleDef[] = [
  {
    name: 'Sandburgen', par: 2, tee: [0, 0], cup: [2.2, 10],
    decks: [{ shape: path([[0, 0], [0, 4.4], [2.2, 7], [2.2, 10]], 2.7) }],
    patches: [{ kind: 'sand', shape: disc(-0.4, 4.6, 0.95) }, { kind: 'sand', shape: disc(2.9, 7.6, 0.8) }],
    coins: [[0.75, 4], [1.5, 7.2], [1.2, 9.6]],
  },
  {
    name: 'Floßfahrt', par: 3, tee: [0, 0], cup: [0.9, 12.4],
    decks: [
      { shape: rect(-1.4, -1.1, 1.4, 3.6), open: [rect(-1.1, 3.3, 1.1, 4, 0)] },
      { shape: rect(-1.2, 3.5, 1.2, 5.9, 0.2), h: 0.02, floor: 'wood', move: (t) => ({ y: 3.4 * sway(t, 7) }), open: [rect(-1, 3.2, 1, 3.8, 0), rect(-1, 5.6, 1, 6.2, 0)] },
      { shape: rect(-2, 9.2, 2, 13.7, 0.6), open: [rect(-1.1, 8.9, 1.1, 9.5, 0)] },
    ],
    coins: [[0, 2.4], [0, 7.6, 0.3], [-1.2, 12.4]],
  },
  {
    name: 'Krabbenparade', par: 2, tee: [0, 0], cup: [0, 10.4],
    decks: [{ shape: join(rect(-1.3, -1.1, 1.3, 3), rect(-2.3, 2, 2.3, 11.7, 0.5)), floor: 'wood', open: [rect(-3, 3.4, -2, 8.2, 0), rect(2, 3.4, 3, 8.2, 0)] }],
    things: [{ kind: 'slider', a: [-1.8, 4], b: [1.8, 4], period: 3.6 }, { kind: 'slider', a: [1.8, 5.8], b: [-1.8, 5.8], period: 3.1 }, { kind: 'slider', a: [-1.8, 7.6], b: [1.8, 7.6], period: 2.7 }],
    coins: [[-1.9, 4.9], [1.9, 6.7], [-1.6, 10.4]],
  },
  {
    name: 'Walhüpfer', par: 2, tee: [0, 0], cup: [0, 11],
    decks: [
      { shape: rect(-1.3, -1.1, 1.3, 4.4), open: [rect(-1, 4.1, 1, 4.8, 0)] },
      { shape: rect(-2.2, 7.4, 2.2, 12.6, 0.8), h: ramp([0, 8], [0, 9.6], 0.3, 0) },
    ],
    things: [{ kind: 'jump', at: [0, 3.6], r: 0.5, up: 6 }],
    links: [[[0, 3.6], [0, 8.4]]],
    coins: [[0, 5.6, 1.6], [-1.5, 9.4], [1.5, 9.4]],
  },
  {
    name: 'Riesenmuschel', par: 2, tee: [0, 0], cup: [0, 7.6],
    decks: [{ shape: cut(join(rect(-3.1, -1.1, -0.9, 7.6), disc(0, 7.6, 3.1), rect(-1.1, -1.1, 1.1, 1.1)), disc(20, 20, 0.1)), h: hill(0, 7.6, 3.1, -0.75) }],
    patches: [{ kind: 'boost', shape: rect(-3.1, 2.6, -0.9, 3.6, 0), dir: 90, power: 14 }],
    coins: [[-2, 5], [0, 10], [2.2, 7.6]],
  },
  {
    name: 'Taucherplanken', par: 3, tee: [0, 0], cup: [0, 13],
    decks: [
      { shape: rect(-1.4, -1.1, 1.4, 3.2), open: [rect(-1.2, 3, 1.2, 3.5, 0)] },
      { shape: rect(-1.1, 3.15, 1.1, 5.4, 0.1), floor: 'wood', bare: true, bridge: true, on: (t) => t % 4 < 2.7 },
      { shape: rect(-1.1, 5.35, 1.1, 7.2, 0.1), bare: true, open: [] },
      { shape: rect(-1.1, 7.15, 1.1, 9.4, 0.1), floor: 'wood', bare: true, bridge: true, on: (t) => (t + 2) % 4 < 2.7 },
      { shape: rect(-1.9, 9.35, 1.9, 14.3, 0.6), open: [rect(-1.2, 9.1, 1.2, 9.6, 0)] },
    ],
    coins: [[0, 4.2, 0.25], [0, 8.2, 0.25], [1.2, 12]],
  },
  {
    name: 'Ankerpendel', par: 3, tee: [0, 0], cup: [0, 13.2],
    decks: [
      { shape: rect(-1.3, -1.1, 1.3, 3) },
      { shape: rect(-0.8, 2.9, 0.8, 9.6, 0), floor: 'wood', bare: true, bridge: true },
      { shape: rect(-2, 9.5, 2, 14.5, 0.7) },
    ],
    things: [{ kind: 'pendulum', at: [0, 4.6], swing: 2.4, period: 2.8 }, { kind: 'pendulum', at: [0, 7.4], swing: 2.4, period: 2.8, phase: 0.25 }, { kind: 'post', at: [-0.9, 11.5] }, { kind: 'post', at: [0.9, 11.5] }],
    coins: [[0, 4.6], [0, 7.4], [-1.4, 13.2]],
  },
  {
    name: 'Piratenabkürzung', par: 3, tee: [0, 0], cup: [0, 14.2],
    decks: [
      { shape: join(rect(-1.2, -1.1, 1.2, 4), rect(-3.6, 1.6, 3.6, 4, 0.5)) },
      { shape: path([[-2.6, 3.4], [-2.6, 8], [-1.2, 11], [0, 13]], 1.8), h: waves(4.4, 8.6, 2, 0.45) },
      { shape: rect(-2.2, 11.6, 2.2, 15.6, 0.8) },
    ],
    things: [{ kind: 'cannon', at: [2.8, 2.9], to: [1.2, 12.6], peak: 2.4 }, { kind: 'slider', a: [1.2, 1.7], b: [1.2, 3.9], period: 2.2, r: 0.34 }],
    ponds: [],
    coins: [[-2.6, 5.4], [-2.6, 7.6], [2.8, 2]],
  },
  {
    name: 'Krakenwirbel', par: 3, tee: [0, 0], cup: [0, 12.2],
    decks: [{ shape: join(rect(-1.1, -1.1, 1.1, 4), ring(0, 6.4, 1.3, 3.5), rect(-1.1, 9, 1.1, 13.4)), h: hill(0, 6.4, 3.4, -0.35), open: [ring(0, 6.4, 1.1, 1.5)] }],
    things: [{ kind: 'orbit', at: [0, 6.4], radius: 2.35, r: 0.36, period: 7, n: 3 }, { kind: 'well', at: [0, 6.4], r: 3.4, power: 5 }],
    coins: [[-2.5, 6.4], [2.5, 6.4], [0, 10.4]],
  },
];
