import { gutter, hill, ramp, sum, type HoleDef } from '../course';
import { cut, disc, join, path, poly, rect } from '../shape';

export const wiese: HoleDef[] = [
  {
    name: 'Erster Kuller', par: 2, tee: [0, 0], cup: [0, 7.6],
    decks: [{ shape: rect(-1.3, -1.1, 1.3, 9), h: hill(0, 4, 1.9, 0.38) }],
    coins: [[0, 2], [0, 4], [0.8, 6]],
  },
  {
    name: 'Um die Ecke', par: 2, tee: [0, 0], cup: [4.7, 5.9],
    decks: [{ shape: poly([[-1.05, -0.85], [1.05, -0.85], [1.05, 4.9], [5.75, 4.9], [5.75, 6.95], [0.75, 6.95], [-1.05, 5.15]], 0.25) }],
    coins: [[0, 3], [0, 5.9], [2.6, 5.9]],
  },
  {
    name: 'Mahlzeit, Mühle!', par: 2, tee: [0, 0], cup: [0, 9.6],
    decks: [{ shape: rect(-1.3, -1.1, 1.3, 11) }],
    things: [{ kind: 'windmill', at: [0, 5], period: 1.7 }],
    coins: [[0, 2.4], [0, 5], [-0.85, 8]],
  },
  {
    name: 'Maulwurfshügel', par: 2, tee: [0, 0], cup: [0, 9.2],
    decks: [{ shape: join(rect(-1.3, -1.1, 1.3, 3), rect(-2.3, 1.6, 2.3, 10.6, 0.8)), h: sum(hill(-1.4, 5.2, 1, 0.3), hill(1.5, 7, 1, 0.3)) }],
    things: [{ kind: 'popper', at: [-0.9, 3.4], period: 3.2 }, { kind: 'popper', at: [0.8, 4.7], period: 3.2, phase: 0.33 }, { kind: 'popper', at: [-0.4, 6.5], period: 3.2, phase: 0.66 }],
    coins: [[0.8, 3.2], [1.5, 7], [-1.4, 5.2]],
  },
  {
    name: 'Bachbrücke', par: 3, tee: [0, 0], cup: [-1, 11],
    decks: [
      { shape: rect(-1.5, -1.1, 1.5, 4), h: ramp([0, 1.4], [0, 3.2], 0, 0.5) },
      { shape: rect(-0.62, 3.9, 0.62, 8.1, 0), h: 0.5, floor: 'wood', bare: true, bridge: true },
      { shape: rect(-2.2, 8, 2.2, 12.3, 0.7), h: ramp([0, 8.6], [0, 10], 0.5, 0) },
    ],
    ponds: [path([[-7, 5.4], [-2, 6.2], [2, 5.8], [7, 6.8]], 2.3)],
    coins: [[0, 2.4], [0, 6], [1.4, 11]],
  },
  {
    name: 'Blumenflipper', par: 2, tee: [0, 0], cup: [0, 9.4],
    decks: [{ shape: join(rect(-1.3, -1.1, 1.3, 3), rect(-2.5, 1.8, 2.5, 10.8, 1.1)) }],
    things: [{ kind: 'bumper', at: [0, 4] }, { kind: 'bumper', at: [-1.4, 5.6] }, { kind: 'bumper', at: [1.4, 5.6] }, { kind: 'bumper', at: [0, 7.2] }],
    coins: [[-1.4, 4], [1.4, 7.2], [0, 5.6]],
  },
  {
    name: 'Terrassengarten', par: 3, tee: [0, 0], cup: [3.1, 12.6],
    decks: [
      { shape: join(rect(-1.25, -1.1, 1.25, 7.6), rect(-1.25, 5.1, 4.4, 7.6)), h: ramp([0, 1.6], [0, 4.4], 0, 1.3), open: [rect(2.1, 7.3, 4, 8, 0)] },
      { shape: rect(1.7, 7.6, 4.5, 14, 0.5), h: ramp([0, 9.6], [0, 11], 0.5, 0) },
    ],
    things: [{ kind: 'post', at: [-0.7, 7], r: 0.3 }],
    coins: [[0, 3], [2.4, 6.3], [2.3, 11]],
  },
  {
    name: 'Schneckentempo', par: 3, tee: [0, 0], cup: [0, 13.2],
    decks: [{ shape: join(path([[0, 0], [0, 3.4], [2.6, 6], [2.6, 8.2], [0, 10.8], [0, 13.2]], 2.5)) }],
    things: [{ kind: 'slider', a: [-0.75, 3], b: [0.75, 3], period: 4.4 }, { kind: 'slider', a: [1.8, 7], b: [3.4, 7], period: 4, phase: 0.3 }, { kind: 'slider', a: [-0.75, 11.4], b: [0.75, 11.4], period: 4.4, phase: 0.5 }],
    coins: [[1.3, 4.7], [3.3, 8.2], [1.3, 9.5]],
  },
  {
    name: 'Der große Looping', par: 2, tee: [0, 0], cup: [0, 13.4],
    decks: [{ shape: join(rect(-1.25, -1.1, 1.25, 3.8), rect(-0.95, 2.6, 0.95, 8), cut(disc(0, 12.2, 3), rect(-4, 8, -3.5, 9)), rect(-0.95, 7, 0.95, 10)), h: sum(ramp([0, 7.4], [0, 9.6], 0, 0.55), hill(0, 13.4, 2.2, -0.3)) }],
    things: [{ kind: 'loop', at: [0, 5], r: 1.05 }, { kind: 'post', at: [-1.7, 11.2] }, { kind: 'post', at: [1.7, 11.2] }],
    coins: [[0, 5, 2.3], [-2, 12.9], [2, 12.9]],
  },
];
