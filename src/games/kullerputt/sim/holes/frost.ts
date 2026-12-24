import { gutter, hill, ramp, sum, waves, type HoleDef } from '../course';
import { disc, join, path, poly, rect } from '../shape';

export const frost: HoleDef[] = [
  {
    name: 'Glatteis', par: 2, tee: [0, 0], cup: [-3.4, 8.4],
    decks: [
      { shape: rect(-1.3, -1.1, 1.3, 2.2) },
      { shape: poly([[-1.05, 2.3], [1.05, 2.3], [1.05, 7.4], [-0.9, 9.35], [-2.2, 9.35], [-2.2, 7.4], [-1.05, 7.3]], 0.25), floor: 'ice' },
      { shape: rect(-4.7, 7.15, -2.1, 9.6) },
    ],
    coins: [[0, 4], [0, 7.6], [-1.6, 8.4]],
  },
  {
    name: 'Schneeinseln', par: 2, tee: [0, 0], cup: [0, 11],
    decks: [{ shape: join(rect(-1.3, -1.1, 1.3, 3), rect(-2.4, 1.8, 2.4, 12.3, 0.9)), floor: 'ice' }],
    patches: [{ kind: 'sand', shape: disc(-1.3, 5, 0.8) }, { kind: 'sand', shape: disc(1.2, 7.6, 0.8) }, { kind: 'sand', shape: disc(0, 11, 0.75) }],
    things: [{ kind: 'post', at: [0.6, 4.4] }, { kind: 'post', at: [-0.9, 7.4] }, { kind: 'post', at: [0.2, 9.2] }],
    coins: [[-1.3, 5], [1.2, 7.6], [-1.8, 10]],
  },
  {
    name: 'Sprungschanze', par: 2, tee: [0, 0], cup: [0, 14.6],
    decks: [
      { shape: rect(-1.2, -1.1, 1.2, 6, 0.3), h: sum(ramp([0, 1], [0, 4], 2.4, 0.9), ramp([0, 4.5], [0, 6], 0, 0.45)), open: [rect(-1, 5.7, 1, 6.4, 0)], floor: 'ice' },
      { shape: rect(-2.2, 8.6, 2.2, 16, 0.8), h: ramp([0, 9], [0, 12.6], 0.7, 0) },
    ],
    links: [[[0, 5.8], [0, 9.6]]],
    things: [{ kind: 'post', at: [-1.2, 13.2] }, { kind: 'post', at: [1.2, 13.2] }],
    coins: [[0, 3], [0, 7.4, 1.8], [1.6, 14.6]],
  },
  {
    name: 'Halfpipe', par: 2, tee: [0, 0], cup: [1.2, 13],
    decks: [{ shape: join(rect(-1.3, -1.1, 1.3, 2), rect(-2.2, 1, 2.2, 14.2, 0.6)), h: gutter(0, 2.2, 1, 2.2, 11.4), floor: 'ice' }],
    things: [{ kind: 'block', at: [0, 4.4], size: [1, 0.5] }, { kind: 'block', at: [0, 7], size: [1, 0.5] }, { kind: 'block', at: [0, 9.6], size: [1, 0.5] }],
    patches: [{ kind: 'sand', shape: disc(1.2, 13, 0.7) }],
    coins: [[-1.5, 4.4], [1.5, 7], [-1.5, 9.6]],
  },
  {
    name: 'Windkanal', par: 3, tee: [0, 0], cup: [0, 12],
    decks: [
      { shape: rect(-1.4, -1.1, 1.4, 3) },
      { shape: rect(-1.3, 2.9, 1.3, 9, 0), floor: 'ice', bare: true, bridge: true },
      { shape: rect(-2, 8.9, 2, 13.3, 0.7) },
    ],
    patches: [{ kind: 'wind', shape: rect(-1.5, 3.4, 1.5, 5.6, 0), dir: 0, power: 5, period: 4 }, { kind: 'wind', shape: rect(-1.5, 6.2, 1.5, 8.4, 0), dir: 180, power: 5, period: 4, phase: 0.5 }],
    coins: [[0.6, 4.5], [-0.6, 7.3], [1.3, 12]],
  },
  {
    name: 'Eiszapfengrotte', par: 3, tee: [0, 0], cup: [-2.9, 11.2],
    decks: [{ shape: path([[0, 0], [0, 6.4], [-2.9, 8.6], [-2.9, 11.2]], 2.3) }],
    patches: [{ kind: 'ice', shape: rect(-1.2, 1.5, 1.2, 6.2, 0) }],
    things: [{ kind: 'press', at: [0, 2.8], size: [2.2, 0.8], period: 2.4, up: 0.45 }, { kind: 'press', at: [0, 5], size: [2.2, 0.8], period: 2.4, up: 0.45, phase: 0.6 }, { kind: 'press', at: [-2.9, 9.4], size: [2.2, 0.7], period: 2.4, up: 0.45, phase: 0.3 }],
    coins: [[0, 3.9], [-1.5, 7.5], [-3.6, 8.4]],
  },
  {
    name: 'Lawinengefahr', par: 3, tee: [0, 0], cup: [0, 12.6],
    decks: [{ shape: join(rect(-1.3, -1.1, 1.3, 2.6), rect(-2.3, 1.4, 2.3, 10, 0.6), rect(-1.3, 9, 1.3, 13.9)), h: ramp([0, 2.6], [0, 9.6], 0, 1.5) }],
    things: [{ kind: 'slider', a: [-1.5, 9], b: [-1.5, 3], period: 4.2, r: 0.55 }, { kind: 'slider', a: [0, 9], b: [0, 3], period: 4.2, phase: 0.35, r: 0.55 }, { kind: 'slider', a: [1.5, 9], b: [1.5, 3], period: 4.2, phase: 0.7, r: 0.55 }],
    coins: [[-0.75, 5], [0.75, 7], [0, 11]],
  },
  {
    name: 'Bobbahn', par: 2, tee: [0, 0], cup: [0.6, 16.4],
    decks: [
      { shape: path([[0, 0], [0, 3], [2.2, 5.4], [2.2, 7.4], [-1.4, 10.2], [-1.4, 12.2], [0.6, 14]], 2), h: ramp([0, 1.4], [0, 13.6], 2.8, 0), floor: 'ice' },
      { shape: rect(-1.4, 13.6, 2.6, 17.8, 0.8) },
    ],
    patches: [{ kind: 'sand', shape: disc(0.6, 16.4, 0.7) }],
    things: [{ kind: 'post', at: [-0.5, 15.3], r: 0.3 }, { kind: 'post', at: [1.7, 15.3], r: 0.3 }],
    coins: [[2.6, 6.4], [-1.8, 11.2], [0.6, 14.6]],
  },
  {
    name: 'Gipfelsturm', par: 4, tee: [0, 0], cup: [0, 14.4],
    decks: [
      { shape: join(rect(-1.3, -1.1, 1.3, 2.6), rect(-2.3, 1.4, 2.3, 5)), h: ramp([0, 2.4], [0, 4.4], 0, 0.8) },
      { shape: rect(-2.3, 5, 2.3, 9.4), h: ramp([0, 6.8], [0, 8.8], 0.8, 1.6) },
      { shape: rect(-2.3, 9.4, 2.3, 15.8, 0.8), h: sum(ramp([0, 11.2], [0, 12.6], 1.6, 2.2), hill(0, 14.4, 1.5, -0.12)) },
    ],
    things: [{ kind: 'popper', at: [-0.8, 5.8], period: 3 }, { kind: 'popper', at: [0.8, 5.8], period: 3, phase: 0.5 }, { kind: 'spinner', at: [0, 10.2], len: 1.7, arms: 2, speed: 1.2 }],
    coins: [[-1.8, 5.8], [1.8, 9.4], [-1.6, 14.4]],
  },
];
