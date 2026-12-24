import { hill, ramp, sum, type HoleDef } from '../course';
import { disc, join, path, poly, rect } from '../shape';

export const zucker: HoleDef[] = [
  {
    name: 'Fließbandfrühstück', par: 2, tee: [0, 0], cup: [0, 9.6],
    decks: [{ shape: join(rect(-1.3, -1.1, 1.3, 3), rect(-2.2, 1.6, 2.2, 10.9, 0.6)) }],
    patches: [{ kind: 'belt', shape: rect(-2.2, 3.2, 2.2, 4.6, 0), dir: 0, speed: 2.6 }, { kind: 'belt', shape: rect(-2.2, 6, 2.2, 7.4, 0), dir: 180, speed: 2.6 }],
    coins: [[-1.4, 5.3], [1.5, 3.9], [-1.5, 8.6]],
  },
  {
    name: 'Wackelpudding', par: 3, tee: [0, 0], cup: [-1.5, 10.4],
    decks: [{ shape: rect(-2.5, -1.1, 2.5, 11.7, 0.7) }],
    things: [
      { kind: 'block', at: [-1.2, 3], size: [2.6, 0.5] }, { kind: 'block', at: [1.2, 7.2], size: [2.6, 0.5] },
      { kind: 'bumper', at: [1.7, 4.9], r: 0.5 }, { kind: 'bumper', at: [-1.7, 5.4], r: 0.5 }, { kind: 'bumper', at: [0.9, 9.4], r: 0.5 },
    ],
    coins: [[0, 5], [-1.2, 7.4], [1.8, 10.8]],
  },
  {
    name: 'Schneebesen', par: 3, tee: [0, 0], cup: [0, 12],
    decks: [{ shape: join(rect(-1.2, -1.1, 1.2, 5), disc(0, 6.4, 3), rect(-1.2, 8, 1.2, 13.2)) }],
    things: [{ kind: 'spinner', at: [0, 6.4], len: 2.35, arms: 2, speed: 1.5 }],
    coins: [[-2.2, 6.4], [2.2, 6.4], [0, 10]],
  },
  {
    name: 'Drei Etagen Torte', par: 3, tee: [0, 0], cup: [0, 7.6],
    decks: [
      { shape: rect(-1.2, -1.1, 1.2, 4), h: ramp([0, 1.2], [0, 3.6], 0, 0.8) },
      { shape: disc(0, 7, 3.2), h: 0.8 },
      { shape: disc(0, 7.4, 1.5), h: 1.45, open: [rect(-0.75, 5.5, 0.75, 6.3, 0)] },
      { shape: rect(-0.75, 4.6, 0.75, 6.12, 0), h: ramp([0, 4.75], [0, 5.95], 0.8, 1.45) },
    ],
    coins: [[-2.4, 7], [2.4, 7], [0, 9.6]],
  },
  {
    name: 'Lakritzband', par: 3, tee: [0, 0], cup: [0, 11.4],
    decks: [{ shape: join(rect(-1.1, -1.1, 1.1, 12.7), rect(-1.1, 0.2, 4, 2.5), rect(2, 0.2, 4, 10.4), rect(-1.1, 8.3, 4, 10.4)) }],
    patches: [{ kind: 'belt', shape: rect(-1.1, 2.8, 1.1, 8, 0), dir: 270, speed: 3.4 }],
    things: [{ kind: 'press', at: [3, 5.4], size: [2, 1], period: 2.6, up: 0.45 }],
    coins: [[0, 5.4], [3, 3.4], [3, 7.6]],
  },
  {
    name: 'Keksstanze', par: 3, tee: [0, 0], cup: [0, 12.2],
    decks: [{ shape: rect(-1.1, -1.1, 1.1, 13.4) }],
    things: [{ kind: 'press', at: [0, 3], size: [2.2, 1], period: 2.8, up: 0.45 }, { kind: 'press', at: [0, 6], size: [2.2, 1], period: 2.8, up: 0.45, phase: 0.7 }, { kind: 'press', at: [0, 9], size: [2.2, 1], period: 2.8, up: 0.45, phase: 0.4 }],
    coins: [[0, 4.5], [0, 7.5], [0.7, 10.6]],
  },
  {
    name: 'Strohhalme', par: 2, tee: [0, 0], cup: [-0.9, 13],
    decks: [
      { shape: rect(-1.9, -1.1, 1.9, 5, 0.5) },
      { shape: join(rect(-2.1, 9.2, 1.4, 14.4, 0.6), rect(0.4, 11, 4.3, 13, 0.6)), h: ramp([1.4, 0], [3.4, 0], 0, 0.35) },
    ],
    things: [
      { kind: 'pipe', pts: [[-1, 4, 0.2], [-2.6, 5.6, 1.4], [-1.2, 7.4, 2], [-0.9, 9.9, 0.2], [-0.9, 10.3, 0.2]], glass: true },
      { kind: 'pipe', pts: [[1, 4, 0.2], [3, 5.4, 1.2], [3.8, 8.4, 1.3], [3.6, 11.2, 0.56], [3.55, 11.6, 0.55]], glass: true },
      { kind: 'block', at: [0, 3.9], size: [0.5, 1.8] }, { kind: 'slider', a: [-1.4, 2.4], b: [1.4, 2.4], period: 3.4 },
    ],
    coins: [[0, 1.5], [3.6, 12.3], [0.6, 13.6]],
  },
  {
    name: 'Karussell', par: 3, tee: [0, 0], cup: [0, 13],
    decks: [
      { shape: join(rect(-1.2, -1.1, 1.2, 4.6), disc(0, 6.6, 2.2), rect(-1.2, 8.6, 1.2, 14.3)) },
      { shape: disc(0, 6.6, 2.45), h: 0.03, floor: 'wood', pivot: [0, 6.6], move: (t) => ({ turn: t * 0.75 }), open: [rect(-0.95, 3.5, 0.95, 5.4, 0), rect(-0.95, 7.8, 0.95, 9.6, 0)] },
    ],
    things: [{ kind: 'post', at: [0, 11], r: 0.35 }],
    coins: [[0, 6.6], [-0.8, 11], [0.8, 11]],
  },
  {
    name: 'Bonbonkanone', par: 2, tee: [0, 0], cup: [0, 15],
    decks: [
      { shape: join(rect(-1.3, -1.1, 1.3, 3), rect(-2.2, 1.8, 2.2, 5.6, 0.8)) },
      { shape: disc(0, 14, 2.9), h: sum(hill(0, 14.6, 3.1, -0.55), () => 0.6) },
    ],
    things: [{ kind: 'cannon', at: [0, 4.6], to: [0, 12.7], peak: 2.6 }, { kind: 'orbit', at: [0, 4.6], radius: 1.15, r: 0.3, period: 3.4, n: 2 }],
    coins: [[-1.5, 2.8], [1.5, 2.8], [0, 13.4]],
  },
];
