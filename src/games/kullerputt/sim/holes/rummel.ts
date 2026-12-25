import { hill, type DeckDef, type HoleDef } from '../course';
import { cut, disc, join, rect } from '../shape';

const { cos, sin, PI } = Math;
/** One cabin of the big wheel, seen from the side: up at the front, over the top, down at the back. */
const cabin = (y0: number, r: number, h: number, k: number): DeckDef => ({
  shape: rect(-1.15, y0 - 0.72, 1.15, y0 + 0.72, 0.1), h, floor: 'wood', open: [rect(-1, y0 - 1, 1, y0 - 0.5, 0), rect(-1, y0 + 0.5, 1, y0 + 1, 0)],
  move: (t) => { const a = (t / 11 + k / 3) * 2 * PI; return { y: -cos(a) * r, h: sin(a) * r }; },
});

export const rummel: HoleDef[] = [
  {
    name: 'Erster Hüpfer', par: 2, tee: [0, 0], cup: [0, 10.6],
    decks: [{ shape: rect(-1.3, -1.1, 1.3, 12) }],
    things: [{ kind: 'bag', at: [0, 2.6], give: 'hopp' }, { kind: 'block', at: [0, 6.4], size: [2.5, 0.5], tall: 0.5 }],
    coins: [[0, 6.4, 1.05], [-0.7, 8.8], [0.7, 4.2]],
  },
  {
    name: 'Kurve kriegen', par: 2, tee: [0, 0], cup: [4.6, 8],
    decks: [{ shape: join(rect(-1.2, -1.1, 1.2, 9.3), rect(-1.2, 6.7, 5.9, 9.3)) }],
    things: [{ kind: 'bag', at: [0, 2.8], give: 'kurs' }, { kind: 'slider', a: [2.3, 7.2], b: [2.3, 8.8], period: 3.2, r: 0.34 }],
    coins: [[0, 8.4], [3.4, 8], [-0.6, 5]],
  },
  {
    name: 'Klebt!', par: 3, tee: [0, 0], cup: [-4.4, 7.4],
    decks: [
      { shape: rect(-1.2, -1.1, 1.2, 3.1) },
      { shape: rect(-2.4, 3, 2.4, 9), floor: 'ice', open: [rect(-2.2, 8.7, 2.2, 9.3, 0)] },
      { shape: rect(-5.6, 6.2, -2.35, 8.6) },
    ],
    things: [{ kind: 'bag', at: [0, 1.8], give: 'halt' }, { kind: 'bag', at: [1.7, 4], give: 'halt' }],
    coins: [[0, 7.4], [1.7, 7.8], [-3.2, 8]],
  },
  {
    name: 'Riesenrad', par: 4, tee: [0, 0], cup: [0, 11.6], ground: -0.75,
    decks: [
      { shape: rect(-1.6, -1.1, 1.6, 3.2), h: 1.4, open: [rect(-1.1, 3, 1.1, 3.5, 0)] },
      ...[0, 1, 2].map((k) => cabin(5.62, 1.7, 1.4, k)),
      { shape: join(rect(-1.5, 8.04, 1.5, 10), disc(0, 11.4, 2.4)), h: 1.4, open: [rect(-1.1, 7.7, 1.1, 8.2, 0)] },
    ],
    things: [{ kind: 'wheel', at: [0, 5.62], r: 1.7, h: 1.4, period: 11 }],
    links: [[[0, 3], [0, 3.8]], [[0, 7.2], [0, 8.4]], [[0, 3], [0, 8.4]]],
    coins: [[0, 5.62, 3.4], [-1.7, 11.4], [1.7, 11.4]],
  },
  {
    name: 'Pferdchen, lauf!', par: 3, tee: [0, 0], cup: [0, 11.8],
    decks: [
      { shape: rect(-1.2, -1.1, 1.2, 3), open: [rect(-1.1, 2.8, 1.1, 3.3, 0)] },
      { shape: disc(0, 5.7, 2.65), h: 0.01, floor: 'wood', bare: true, pivot: [0, 5.7], move: (t) => ({ turn: (t / 9) * 2 * PI }) },
      { shape: rect(-1.6, 8.4, 1.6, 13.2, 0.7), open: [rect(-1.3, 8.1, 1.3, 8.6, 0)] },
    ],
    things: [{ kind: 'orbit', at: [0, 5.7], radius: 1.75, r: 0.32, period: 9, n: 3 }, { kind: 'bag', at: [0, 1.6], give: 'halt' }, { kind: 'post', at: [0, 5.7], r: 0.4 }],
    coins: [[0, 4.7], [-1.1, 9.4], [1.1, 9.4]],
  },
  {
    name: 'Autoscooter', par: 3, tee: [0, 0], cup: [0, 11],
    decks: [{ shape: join(rect(-1.2, -1.1, 1.2, 3), rect(-3.4, 2, 3.4, 8.6, 0.7), rect(-1.2, 8, 1.2, 12.4)) }],
    things: [{ kind: 'orbit', at: [0, 5.3], radius: 2.1, r: 0.4, period: 5.4, n: 3 }, { kind: 'bumper', at: [0, 5.3], r: 0.5 }, { kind: 'bag', at: [-2.6, 7.7], give: 'kurs' }, { kind: 'bag', at: [2.6, 2.9], give: 'hopp' }],
    coins: [[-2.7, 2.8], [2.7, 7.8], [0, 9.2]],
  },
  {
    name: 'Achterbahn', par: 3, tee: [0, 0], cup: [-2.7, 16.4],
    decks: [{ shape: rect(-1.5, -1.1, 1.5, 4) }, { shape: rect(-4, 12.8, 2.8, 17.8, 0.8), open: [rect(-4.3, 13.4, -3.8, 15.2, 0)] }],
    things: [
      { kind: 'pipe', pts: [[0, 3.3, 0.2], [0, 5.2, 1.5], [-2, 6.9, 2.7], [-3.3, 8.8, 2.2], [-1.4, 10, 1.2], [1.3, 8.8, 1.9], [3.2, 10.2, 2.1], [3.1, 12.2, 0.9], [1.4, 13.8, 0.2]], push: 5.5 },
      { kind: 'bag', at: [0.2, 14.2], give: 'kurs' }, { kind: 'slider', a: [-1.2, 15.4], b: [-1.2, 17.2], period: 3 },
    ],
    links: [[[0, 3.2], [1.2, 13.9]]],
    coins: [[0.9, 2.4], [1.9, 16.8], [-3.2, 14]],
  },
  {
    name: 'Ballonhüpfer', par: 3, tee: [0, 0], cup: [0, 14],
    decks: [
      { shape: rect(-1.3, -1.1, 1.3, 3.4), open: [rect(-1.1, 3.1, 1.1, 3.7, 0)] },
      { shape: rect(-1.6, 5.4, 1.6, 8.8, 0.3), open: [rect(-1.2, 5.1, 1.2, 5.7, 0), rect(-1.2, 8.5, 1.2, 9.1, 0)] },
      { shape: rect(-2.2, 10.8, 2.2, 15.6, 0.7), open: [rect(-1.5, 10.5, 1.5, 11.1, 0)] },
    ],
    things: [{ kind: 'bag', at: [0, 1.7], give: 'hopp' }, { kind: 'bag', at: [0, 6.9], give: 'hopp' }, { kind: 'slider', a: [-1.6, 12.4], b: [1.6, 12.4], period: 3.4 }],
    ponds: [rect(-9, 3.7, 9, 5.1, 0), rect(-9, 9.1, 9, 10.5, 0)],
    links: [[[0, 3.2], [0, 5.7]], [[0, 8.5], [0, 11.1]]],
    coins: [[0, 4.4, 1], [0, 9.8, 1], [1.6, 14.6]],
  },
  {
    name: 'Großes Feuerwerk', par: 4, tee: [0, 0], cup: [0, 19],
    decks: [
      { shape: join(rect(-1.3, -1.1, 1.3, 7), rect(-3, 5.4, 3, 9.2, 0.7)) },
      { shape: cut(disc(0, 13.2, 2.5), rect(-9, 15.2, 9, 20, 0)), h: 1.1, open: [rect(-1.3, 14.9, 1.3, 15.5, 0)] },
      { shape: disc(0, 19, 2.4), h: hill(0, 19, 2.4, -0.25), open: [rect(-1.6, 16.2, 1.6, 17.4, 0)] },
    ],
    things: [
      { kind: 'bag', at: [0, 1.6], give: 'hopp' }, { kind: 'block', at: [0, 4], size: [2.5, 0.5], tall: 0.5 }, { kind: 'slider', a: [-1.4, 6.8], b: [1.4, 6.8], period: 3 },
      { kind: 'cannon', at: [0, 8.1], to: [0, 12.2], peak: 2.6 }, { kind: 'bag', at: [0, 13.6], give: 'hopp' }, { kind: 'bag', at: [-1.7, 13], give: 'halt' },
    ],
    links: [[[0, 14.8], [0, 17.2]]],
    coins: [[2.4, 6.2], [0, 15.9, 2], [-1.6, 19]],
  },
];
