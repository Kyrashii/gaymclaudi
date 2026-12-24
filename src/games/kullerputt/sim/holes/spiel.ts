import { hill, ramp, sum, type HoleDef } from '../course';
import { cut, disc, join, path, poly, rect } from '../shape';

export const spiel: HoleDef[] = [
  {
    name: 'Bauklotzgasse', par: 2, tee: [0, 0], cup: [0, 10.4],
    decks: [{ shape: join(rect(-1.4, -1.1, 1.4, 3), rect(-2.3, 2, 2.3, 11.8, 0.6)) }],
    things: [{ kind: 'block', at: [-1, 3.6], size: [1.6, 0.5], turn: -28 }, { kind: 'block', at: [1.1, 5.6], size: [1.6, 0.5], turn: 28 }, { kind: 'block', at: [-1, 7.6], size: [1.6, 0.5], turn: -28 }, { kind: 'post', at: [1.5, 9.4], r: 0.36 }],
    coins: [[0.9, 3.8], [-0.9, 5.8], [1.6, 8]],
  },
  {
    name: 'Klavierstunde', par: 3, tee: [0, 0], cup: [3.4, 1.4],
    decks: [{ shape: join(rect(-1.1, -1.1, 1.1, 7.6), rect(-1.1, 5.4, 4.5, 7.6), rect(2.3, 0, 4.5, 7.6)) }],
    patches: [{ kind: 'keys', shape: rect(-1.1, 1.6, 1.1, 5, 0), dir: 90, n: 8 }, { kind: 'keys', shape: rect(2.3, 2.6, 4.5, 5, 0), dir: 270, n: 6 }],
    things: [{ kind: 'slider', a: [1.7, 5.8], b: [1.7, 7.2], period: 3 }],
    coins: [[0, 3.4], [-0.6, 7], [3.4, 3.8]],
  },
  {
    name: 'Bimmelbahn', par: 2, tee: [0, 0], cup: [0, 7.2],
    decks: [{ shape: join(rect(-1.2, -1.1, 1.2, 4.4), disc(0, 7.2, 3.5)), h: hill(0, 7.2, 1.4, 0.26) }],
    things: [{ kind: 'train', pts: [[2.3, 7.2], [0, 9.5], [-2.3, 7.2], [0, 4.9]], period: 6.4, cars: 5 }],
    coins: [[-2.9, 6.4], [2.9, 8.2], [0, 10.1]],
  },
  {
    name: 'Drück mich!', par: 3, tee: [0, 0], cup: [0, 10.8],
    decks: [{ shape: join(rect(-1.2, -1.1, 1.2, 12), rect(-1.2, 3.2, 4.6, 5.8)) }],
    things: [{ kind: 'switch', at: [3.6, 4.5], r: 0.55 }, { kind: 'gate', at: [0, 7.4], size: [2.4, 0.4], by: [0] }],
    coins: [[2.2, 4.5], [0, 6.4], [0.6, 9.2]],
  },
  {
    name: 'Flipperkasten', par: 3, tee: [0, 0], cup: [0, 10.6],
    decks: [{ shape: join(rect(-1, -1.1, 1, 3), poly([[-1, 1.6], [1, 1.6], [2.9, 4], [2.9, 12], [-2.9, 12], [-2.9, 4]], 0.4)), h: ramp([0, 4.2], [0, 9.4], 0, 0.75) }],
    things: [{ kind: 'flipper', at: [-1.95, 4.2], len: 1.15, turn: -22, swing: 55, period: 1.7 }, { kind: 'flipper', at: [1.95, 4.2], len: 1.15, turn: 202, swing: -55, period: 1.7, phase: 0.5 }, { kind: 'bumper', at: [-1.2, 7] }, { kind: 'bumper', at: [1.2, 7] }, { kind: 'bumper', at: [0, 8.7] }],
    coins: [[0, 6], [-2.2, 9.6], [2.2, 9.6]],
  },
  {
    name: 'Bücherstapel', par: 3, tee: [0, 0], cup: [-0.9, 14.2],
    decks: [
      { shape: rect(-1.4, -1.1, 1.4, 3.8), open: [rect(-1.2, 3.5, 1.2, 4.2, 0)] },
      { shape: rect(-1.8, 3.8, 1.8, 8.4, 0.3), h: 0.7, open: [rect(-1.4, 8, 1.4, 8.8, 0), rect(-1.4, 3.5, 1.4, 4.1, 0)] },
      { shape: rect(-2.2, 8.4, 2.2, 15.6, 0.6), h: sum(() => 1.4, hill(1, 12.8, 1.5, 0.35)), open: [rect(-1.4, 8, 1.4, 8.8, 0)] },
    ],
    things: [{ kind: 'jump', at: [0, 2.8], r: 0.7, up: 6.6 }, { kind: 'jump', at: [0, 7.2], r: 0.7, up: 6.6 }, { kind: 'post', at: [1.3, 10.4], r: 0.34 }],
    links: [[[0, 2.8], [0, 5.4]], [[0, 7.2], [0, 10]]],
    coins: [[0, 4.1, 2], [0, 8.6, 2.7], [1, 12.8]],
  },
  {
    name: 'Zwei Knöpfe', par: 4, tee: [0, 0], cup: [0, 11.8],
    decks: [{ shape: join(rect(-1.2, -1.1, 1.2, 13), rect(-4, 3.4, 4, 6.4, 0.6)) }],
    things: [{ kind: 'switch', at: [-3.2, 4.9], r: 0.6 }, { kind: 'switch', at: [3.2, 4.9], r: 0.6 }, { kind: 'gate', at: [0, 8], size: [2.4, 0.4], by: [0] }, { kind: 'gate', at: [0, 9], size: [2.4, 0.4], by: [1] }, { kind: 'slider', a: [-1.9, 5.8], b: [1.9, 5.8], period: 4.6, r: 0.3 }],
    coins: [[-2.2, 4], [2.2, 4], [0, 10.2]],
  },
  {
    name: 'Rennbahn', par: 3, tee: [0, 0], cup: [4.6, 1.6],
    decks: [{ shape: join(rect(-1.05, -1.1, 1.05, 8), cut(disc(2.3, 8, 3.35), disc(2.3, 8, 1.2), rect(-2, 2, 7, 8, 0)), rect(3.55, 0.4, 5.65, 8)) }],
    patches: [{ kind: 'boost', shape: rect(-0.6, 1.2, 0.6, 2.4, 0), dir: 90, power: 16 }, { kind: 'keys', shape: rect(3.55, 3.2, 5.65, 4.6, 0), dir: 270, n: 4 }],
    things: [{ kind: 'loop', at: [0, 4.6], r: 1.1 }, { kind: 'slider', a: [3.95, 6.6], b: [5.25, 6.6], period: 3.2, r: 0.3 }],
    coins: [[0, 4.6, 2.4], [2.3, 10.2], [5.1, 5.4]],
  },
  {
    name: 'Großes Aufräumen', par: 4, tee: [0, 0], cup: [0, 21.2],
    decks: [
      { shape: join(rect(-1.2, -1.1, 1.2, 3.4), disc(0, 5.6, 3.2), path([[0, 6], [0, 12]], 2.4)) },
      { shape: disc(0, 19.6, 3.2), h: sum(() => 0.8, hill(0, 20.4, 3.2, -0.45)) },
    ],
    things: [
      { kind: 'train', pts: [[1.9, 5.6], [0, 7.4], [-1.9, 5.6], [0, 3.8]], period: 5.6, cars: 3 }, { kind: 'switch', at: [-2.4, 6.6], r: 0.6 }, { kind: 'gate', at: [0, 9.6], size: [2.4, 0.4], by: [0] },
      { kind: 'cannon', at: [0, 11], to: [0, 17.8], peak: 2.8 }, { kind: 'bumper', at: [-1.7, 19.4], r: 0.4 }, { kind: 'bumper', at: [1.7, 19.4], r: 0.4 },
    ],
    coins: [[2.5, 5.6], [0, 5.6], [0, 18.4]],
  },
];
