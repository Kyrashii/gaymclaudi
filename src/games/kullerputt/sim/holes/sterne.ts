import { hill, ramp, sum, sway, type HoleDef } from '../course';
import { cut, disc, join, path, rect, ring } from '../shape';

const G = 7;
export const sterne: HoleDef[] = [
  {
    name: 'Erste Umlaufbahn', par: 2, tee: [0, 0], cup: [4.6, 5.6], gravity: G,
    decks: [{ shape: join(rect(-1.4, -1.1, 1.4, 4), cut(disc(1.6, 4.4, 3), rect(-4, -2, 6, 2.6, 0)), rect(2, 4.2, 5.9, 7)) }],
    things: [{ kind: 'well', at: [1.9, 3.7], r: 3, power: 13, core: 0.7 }],
    coins: [[-0.6, 4.4], [0.8, 6.4], [3, 6.2]],
  },
  {
    name: 'Kraterfeld', par: 2, tee: [0, 0], cup: [0.9, 9.8], gravity: G,
    decks: [{ shape: join(rect(-1.3, -1.1, 1.3, 3), rect(-2.5, 1.8, 2.5, 11.2, 1)), h: sum(hill(-1.1, 4, 1.2, -0.45), hill(1.1, 5.4, 1.2, -0.45), hill(-0.9, 7.4, 1.3, -0.45), hill(0.9, 9.8, 1.2, -0.3), hill(1.6, 7.9, 0.8, 0.4)) }],
    coins: [[-1.1, 4], [1.1, 5.4], [-0.9, 7.4]],
  },
  {
    name: 'Warpröhren', par: 2, tee: [0, 0], cup: [0, 13.4], gravity: G,
    decks: [{ shape: join(rect(-1.3, -1.1, 1.3, 2.6), rect(-2.6, 1.6, 2.6, 5, 0.6)) }, { shape: rect(-2.6, 9.6, 2.6, 14.8, 0.8), h: hill(0, 12, 1.1, 0.3) }],
    things: [
      { kind: 'pipe', pts: [[-1.8, 4.2, 0.2], [-3.2, 6, 1.6], [2.4, 8, 1.8], [1.9, 10.2, 0.2], [1.9, 10.7, 0.2]], push: 6, glass: true },
      { kind: 'pipe', pts: [[0, 4.2, 0.2], [0, 6, 2.6], [0, 8.4, 2.6], [0, 10, 0.2], [0, 10.4, 0.2]], push: 6, glass: true },
      { kind: 'pipe', pts: [[1.8, 4.2, 0.2], [3.2, 6, 1.4], [-2.4, 8, 1], [-1.9, 10.2, 0.2], [-1.9, 10.7, 0.2]], push: 4, glass: true },
      { kind: 'orbit', at: [0, 13.4], radius: 1.15, r: 0.26, period: 3 },
    ],
    coins: [[1.9, 12.6], [-1.9, 12.6], [-2, 2.4]],
  },
  {
    name: 'Laserschranken', par: 3, tee: [0, 0], cup: [0, 13], gravity: G,
    decks: [{ shape: join(rect(-1.1, -1.1, 1.1, 14.2), rect(-2.4, 4.6, 2.4, 8.2, 0.7)) }],
    patches: [{ kind: 'boost', shape: rect(-0.6, 1.4, 0.6, 2.6, 0), dir: 90 }, { kind: 'boost', shape: rect(-0.6, 8.8, 0.6, 9.8, 0), dir: 90 }],
    things: [{ kind: 'press', at: [0, 3.8], size: [2.2, 0.5], period: 2.4, up: 0.5 }, { kind: 'press', at: [0, 10.6], size: [2.2, 0.5], period: 2.4, up: 0.5, phase: 0.5 }, { kind: 'spinner', at: [0, 6.4], len: 1.7, arms: 3, speed: 1.1 }],
    coins: [[-1.9, 6.4], [1.9, 6.4], [0, 12]],
  },
  {
    name: 'Meteoritengürtel', par: 3, tee: [0, 0], cup: [0, 7.4], gravity: G,
    decks: [{ shape: join(rect(-1.2, -1.1, 1.2, 4), disc(0, 7.4, 3.6)), h: hill(0, 7.4, 1.5, 0.28) }],
    things: [{ kind: 'orbit', at: [0, 7.4], radius: 2.7, r: 0.36, period: 8, n: 4 }, { kind: 'orbit', at: [0, 7.4], radius: 1.5, r: 0.28, period: -5, n: 2 }],
    coins: [[-3, 7.4], [3, 7.4], [0, 10.3]],
  },
  {
    name: 'Schwebeplatten', par: 3, tee: [0, 0], cup: [0.9, 13.2], gravity: G,
    decks: [
      { shape: rect(-1.4, -1.1, 1.4, 2.8), open: [rect(-1.2, 2.5, 1.2, 3.1, 0)] },
      { shape: rect(-1.2, 2.7, 1.2, 5.5, 0.3), h: 0.02, floor: 'wood', move: (t) => ({ x: 1.9 - 3.8 * sway(t, 5.5) }), open: [rect(-1, 2.4, 1, 3, 0), rect(-1, 5.2, 1, 5.8, 0)] },
      { shape: rect(-1.7, 5.4, 1.7, 7.4, 0.3), open: [rect(-1.5, 5.1, 1.5, 5.7, 0), rect(-1.5, 7.1, 1.5, 7.7, 0)] },
      { shape: rect(-1.2, 7.3, 1.2, 10.1, 0.3), h: 0.02, floor: 'wood', move: (t) => ({ x: 1.9 - 3.8 * sway(t, 4.5, 0.5) }), open: [rect(-1, 7, 1, 7.6, 0), rect(-1, 9.8, 1, 10.4, 0)] },
      { shape: rect(-2.1, 10, 2.1, 14.6, 0.7), open: [rect(-1.5, 9.7, 1.5, 10.3, 0)] },
    ],
    coins: [[0, 4.1, 0.3], [1.1, 6.4], [-1.2, 13.2]],
  },
  {
    name: 'Mondsprünge', par: 2, tee: [0, 0], cup: [0, 15.4], gravity: G,
    decks: [
      { shape: rect(-1.3, -1.1, 1.3, 4), open: [rect(-1, 3.7, 1, 4.3, 0)] },
      { shape: disc(0, 7.8, 1.6), h: 0.2, bare: true },
      { shape: disc(0, 14.4, 2.8), h: sum(() => 0.5, hill(0, 15, 3, -0.4)) },
    ],
    things: [{ kind: 'jump', at: [0, 3.2], r: 0.6, up: 4.4 }, { kind: 'jump', at: [0, 7.9], r: 0.75, up: 5 }],
    links: [[[0, 3.2], [0, 7.4]], [[0, 7.9], [0, 13]]],
    coins: [[0, 5.4, 1.5], [0, 10.4, 1.9], [-1.8, 14.4]],
  },
  {
    name: 'Schwarzes Loch', par: 3, tee: [0, 0], cup: [0, 11.6], gravity: G,
    decks: [{ shape: join(rect(-1.1, -1.1, 1.1, 3), ring(0, 5.8, 0.95, 3.7), rect(-1.1, 9, 1.1, 12.8)), h: hill(0, 5.8, 3.6, -0.4), open: [ring(0, 5.8, 0.7, 1.2)] }],
    things: [{ kind: 'well', at: [0, 5.8], r: 3.6, power: 11 }],
    coins: [[-2.5, 5.8], [2.5, 5.8], [0, 8.2]],
  },
  {
    name: 'Sternenfinale', par: 3, tee: [0, 0], cup: [0, 19.4], gravity: G,
    decks: [
      { shape: join(rect(-1.2, -1.1, 1.2, 3.4), rect(-0.95, 2, 0.95, 7), rect(-1.8, 6, 1.8, 10, 0.7)) },
      { shape: disc(0, 17.6, 3.1), h: sum(() => 0.8, hill(0, 18.4, 3.2, -0.5)) },
    ],
    patches: [{ kind: 'boost', shape: rect(-0.6, 1, 0.6, 2.4, 0), dir: 90, power: 18 }],
    things: [{ kind: 'loop', at: [0, 4.4], r: 1.15 }, { kind: 'orbit', at: [0, 9], radius: 1.1, r: 0.28, period: 3.4, n: 2 }, { kind: 'cannon', at: [0, 9], to: [0, 15.6], peak: 3 }, { kind: 'orbit', at: [0, 17.6], radius: 2.1, r: 0.34, period: 6, n: 3 }],
    coins: [[0, 4.4, 2.5], [-1.4, 7], [1.4, 7]],
  },
];
