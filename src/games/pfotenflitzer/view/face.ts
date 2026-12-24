import type { Clay } from './clay';

export const INK = '#33203a', CREAM = '#fff6e6';
export const pick = <T,>(r: () => number, l: readonly T[]) => l[Math.floor(r() * l.length)];
/** Two eyes, rosy cheeks and a small smile, looking along +z. */
export const faceOn = (c: Clay, y: number, z: number, s = 1) => {
  c.both((k) => { c.ball([0.09 * s, 0.13 * s, 0.05 * s], INK, [0.24 * s * k, y, z]); c.ball([0.1 * s, 0.06 * s, 0.03 * s], '#ff9aa2', [0.42 * s * k, y - 0.13 * s, z - 0.03 * s]); });
  c.ring(0.07 * s, 0.02 * s, INK, [0, y - 0.08 * s, z + 0.02 * s], [Math.PI / 2, 0, 0], 0.5, 8);
};
