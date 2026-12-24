import { hill, ramp, sum, type HoleDef } from '../course';
import { disc, join, path, rect } from '../shape';

const tile = (x: number, y: number, phase: number) => ({ shape: rect(x - 0.95, y - 0.95, x + 0.95, y + 0.95, 0.12), bare: true, bridge: true, floor: 'wood' as const, on: (t: number) => (t + phase) % 4.2 < 2.9 });

export const spuk: HoleDef[] = [
  {
    name: 'Spiegeltor', par: 2, tee: [0, 0], cup: [2.4, 5.4],
    decks: [{ shape: rect(-1.4, -1.1, 1.4, 6) }, { shape: rect(2, 1.2, 4.6, 11, 0.5) }],
    things: [{ kind: 'portal', a: [0, 5], b: [3.3, 10], out: 270 }, { kind: 'post', at: [-0.6, 2.6], r: 0.3 }, { kind: 'bumper', at: [3.8, 6.6], r: 0.4 }],
    coins: [[0.7, 3], [3.3, 8.4], [3.6, 2.4]],
  },
  {
    name: 'Geisterstunde', par: 2, tee: [0, 0], cup: [0, 10.8],
    decks: [{ shape: join(rect(-1.3, -1.1, 1.3, 3), rect(-2.3, 1.8, 2.3, 9.6, 0.7), rect(-1, 8.6, 1, 12)) }],
    things: [{ kind: 'slider', a: [-1.8, 3.4], b: [1.8, 3.4], period: 4.2 }, { kind: 'slider', a: [1.8, 5.4], b: [-1.8, 5.4], period: 3.4 }, { kind: 'slider', a: [0, 6.6], b: [0, 9], period: 3 }],
    coins: [[-1.7, 4.4], [1.7, 7.6], [-1.7, 8.6]],
  },
  {
    name: 'Flackerdielen', par: 3, tee: [0, 0], cup: [0, 11.6],
    decks: [{ shape: rect(-1.4, -1.1, 1.4, 2.6), open: [rect(-1.1, 2.3, 1.1, 3, 0)] }, tile(0, 3.5, 0), tile(0, 5.35, 3.4), tile(0, 7.2, 2.6), { shape: rect(-1.9, 8.1, 1.9, 12.9, 0.7), open: [rect(-1.1, 7.8, 1.1, 8.4, 0)] }],
    coins: [[0, 3.5, 0.25], [0, 7.2, 0.25], [1.2, 11.6]],
  },
  {
    name: 'Pendeluhr', par: 2, tee: [0, 0], cup: [0, 12],
    decks: [{ shape: join(rect(-1.1, -1.1, 1.1, 13.3)) }],
    things: [{ kind: 'pendulum', at: [0, 3], swing: 2.2, period: 2.4 }, { kind: 'pendulum', at: [0, 5.8], swing: 2.2, period: 2.4, phase: 0.2 }, { kind: 'pendulum', at: [0, 8.6], swing: 2.2, period: 2.4, phase: 0.4 }],
    coins: [[-0.7, 4.4], [0.7, 7.2], [-0.7, 10]],
  },
  {
    name: 'Drei Türen', par: 3, tee: [0, 0], cup: [2.6, 12.6],
    decks: [
      { shape: join(rect(-1.3, -1.1, 1.3, 3), rect(-3.2, 2, 3.2, 5, 0.6)) },
      { shape: rect(-3.4, 6.2, -1.2, 9.6, 0.5) },
      { shape: join(rect(-3.4, 10.6, 3.6, 13.8, 0.6), rect(1.4, 7, 3.6, 12)) },
    ],
    things: [
      { kind: 'portal', a: [-2.4, 4.2], b: [2.5, 7.8], out: 90 }, { kind: 'portal', a: [2.4, 4.2], b: [-2.3, 6.9], out: 90 }, { kind: 'portal', a: [-2.3, 9], b: [-2.6, 12.2], out: 0 },
      { kind: 'block', at: [0.6, 12.6], size: [0.5, 1.6] }, { kind: 'slider', a: [1.8, 9.8], b: [3.2, 9.8], period: 2.6 },
    ],
    coins: [[0, 4.2], [-2.3, 8], [-1, 11.5]],
  },
  {
    name: 'Friedhofsgasse', par: 3, tee: [0, 0], cup: [0, 11.8],
    decks: [{ shape: rect(-2, -1.1, 2, 13, 0.6), h: hill(0, 6.6, 2, 0.35) }],
    things: [
      ...[[-1.2, 3], [0, 3], [1.2, 3], [-0.6, 5.2], [0.6, 5.2], [-1.2, 8], [0, 8], [1.2, 8], [-0.6, 10], [0.6, 10]].map(([x, y], i) => ({ kind: 'popper' as const, at: [x, y] as [number, number], r: 0.36, period: 3.6, phase: (i * 0.37) % 1, up: 0.55 })),
    ],
    coins: [[-1.6, 5.2], [1.6, 6.6], [1.5, 10.6]],
  },
  {
    name: 'Hexenkessel', par: 3, tee: [0, 0], cup: [0, 7],
    decks: [{ shape: join(rect(-1.1, -1.1, 1.1, 5), disc(0, 7, 3.3)), h: sum(ramp([0, 0.8], [0, 2.8], 0, 0.7), hill(0, 7, 3.2, -0.7), hill(0, 7, 1.2, 0.42)) }],
    things: [{ kind: 'orbit', at: [0, 7], radius: 2, r: 0.34, period: 4.6, n: 2 }],
    coins: [[-2.6, 7], [2.6, 7], [0, 9.6]],
  },
  {
    name: 'Drehtüren', par: 3, tee: [0, 0], cup: [0, 13],
    decks: [{ shape: join(rect(-1.45, -1.1, 1.45, 14.3)) }],
    things: [{ kind: 'spinner', at: [0, 3.4], len: 1.3, arms: 4, speed: 1.3 }, { kind: 'spinner', at: [0, 6.6], len: 1.3, arms: 4, speed: -1.3 }, { kind: 'spinner', at: [0, 9.8], len: 1.3, arms: 3, speed: 1.8 }],
    coins: [[0.9, 5], [-0.9, 8.2], [0.9, 11.4]],
  },
  {
    name: 'Spukschloss', par: 4, tee: [0, 0], cup: [-3.3, 13.6],
    decks: [
      { shape: rect(-1.2, -1.1, 1.2, 8.4), h: ramp([0, 1.4], [0, 4], 0, 1.2) },
      { shape: path([[0, 11.6], [0, 13.6], [-3.3, 13.6]], 2.4), h: sum(() => 0.2, hill(-1.6, 13.6, 1, 0.3)) },
      { shape: rect(-4.4, 5, -2.2, 10.6, 0.5), h: 0.2 },
    ],
    things: [
      { kind: 'pendulum', at: [0, 5.2], swing: 2.2, period: 2.6 }, { kind: 'portal', a: [0, 7.6], b: [-3.3, 6], out: 90 }, { kind: 'portal', a: [-3.3, 9.8], b: [0, 11.6], out: 90 },
      { kind: 'slider', a: [-4, 8.2], b: [-2.6, 8.2], period: 2.6 }, { kind: 'popper', at: [-1.7, 13.6], period: 2.6, r: 0.42 },
    ],
    coins: [[0.6, 6.6], [-3.3, 7.2], [0.5, 13.8]],
  },
];
