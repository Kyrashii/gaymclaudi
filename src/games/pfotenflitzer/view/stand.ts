import { Clay, mixHex } from './clay';
import { CREAM, faceOn } from './face';

type Rnd = () => number;
const { sin, PI, floor } = Math;
export const STAND = { long: 11, deep: 5.4 }, ROWS = 3, SEATS = 6;
const FUR = ['#f2a65a', '#c98a5e', '#fff3e2', '#b9a7e8', '#8fd08a', '#ffc3d4', '#9aa4b8', '#ffe07a'], FLAGS = ['#ff7f8e', '#ffd35c', '#6fce9a', '#6fb8e8', '#c79cf0'];

/** Three benches under a striped roof. The front faces -z, `drop` is how far down the ground is. */
export function buildStand(c: Clay, a: string, b: string, wood: [string, string], drop: number, dark: boolean) {
  const { long: L } = STAND;
  for (let r = 0; r < ROWS; r++) { const y = 0.7 + r * 0.85; c.box(L, 0.22, 1.5, wood[0], [0, y, r * 1.5 + 0.8], undefined, 0.07); c.box(L, 0.85, 0.16, r % 2 ? b : a, [0, y - 0.45, r * 1.5 + 0.08], undefined, 0.05); }
  c.both((s) => { c.box(0.3, 2.4, 4.6, wood[1], [s * (L / 2), 1.1, 2.5], [-0.42, 0, 0], 0.1); for (const [z, h] of [[0.4, 5.1], [4.8, 6.2]]) c.tube(0.16, 0.13, h + drop, wood[1], [s * (L / 2 - 0.1), -drop, z], undefined, 6); });
  for (let i = 0; i < 8; i++) c.box(L / 8 + 0.08, 0.16, 5.6, i % 2 ? CREAM : a, [(i - 3.5) * (L / 8), 5.7, 2.6], [-0.24, 0, 0], 0.06);
  for (let i = 0; i < 9; i++) c.ball([0.5, 0.42, 0.12], i % 2 ? a : CREAM, [(i - 4) * (L / 8.6), 4.95, -0.18], undefined, 0.6);
  c.both((s) => { c.tube(0.06, 0.05, 1.7, wood[1], [s * (L / 2 - 0.1), 6.3, 4.8], undefined, 5); c.box(1.1, 0.6, 0.06, s > 0 ? b : '#ffd35c', [s * (L / 2 - 0.1) + 0.55, 7.7, 4.8], undefined, 0.03); });
  if (dark) for (let i = 0; i < 5; i++) { c.glow = 1; c.ball(0.2, i % 2 ? '#ffd27a' : '#ff9f8a', [(i - 2) * 2.4, 4.45, 0.1], undefined, 0.6); c.glow = 0; }
}
/** Where somebody sits. */
export const seat = (row: number, n: number): [number, number, number] => [(n - (SEATS - 1) / 2) * 1.72 + (row % 2 ? 0.4 : -0.4), 0.8 + row * 0.85, row * 1.5 + 0.8];

/** Somebody who came to watch, looking towards -z. */
export function buildFan(c: Clay, r: Rnd) {
  const fur = FUR[floor(r() * FUR.length)], light = mixHex(fur, '#ffffff', 0.55), flag = FLAGS[floor(r() * FLAGS.length)], kind = floor(r() * 4), wave = floor(r() * 3), s = 0.9 + r() * 0.2;
  c.at([0, 0, 0], () => {
    c.ball([0.44, 0.52, 0.4], (_x, y) => (y > 0.18 ? fur : flag), [0, 0.42, 0]); c.ball([0.54, 0.48, 0.48], fur, [0, 1.22, 0]); c.ball([0.24, 0.17, 0.12], light, [0, 1.08, 0.42], undefined, 0.7);
    if (kind === 0) c.both((q) => c.ball([0.12, 0.42, 0.1], fur, [0.2 * q, 1.86, 0], [0, 0, -0.18 * q], 0.8));
    else if (kind === 1) c.both((q) => c.ball(0.18, fur, [0.38 * q, 1.6, 0], undefined, 0.7));
    else if (kind === 2) c.both((q) => c.tube(0.19, 0.02, 0.36, fur, [0.3 * q, 1.52, 0], [0, 0, -0.25 * q], 5));
    else c.ball([0.1, 0.16, 0.1], '#ff9f4a', [0, 1.72, 0], undefined, 0.6);
    faceOn(c, 1.26, 0.46);
    // Paws up, some with a flag or a pompom.
    c.both((q) => c.ball([0.13, 0.32, 0.13], fur, [0.5 * q, 0.92, 0.1], [0, 0, -0.55 * q], 0.7));
    if (wave === 0) { c.tube(0.035, 0.035, 0.9, '#a8744f', [0.68, 1.1, 0.12], [0, 0, -0.15], 4); c.sway = 0.5; c.box(0.6, 0.38, 0.05, flag, [1.08, 1.85, 0.12], undefined, 0.02); c.sway = 0; }
    else if (wave === 1) for (let i = 0; i < 4; i++) c.ball(0.17, i % 2 ? flag : CREAM, [0.7 + sin(i * 1.6) * 0.13, 1.28 + sin(i * 1.6 + 1.5) * 0.13, 0.12], undefined, 0.5);
  }, [0, PI, 0], s);
}
