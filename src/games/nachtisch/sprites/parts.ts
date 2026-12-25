import { S, type Kit, type Mat, type Paint } from '@sprites';

export const { sin, cos, PI, abs, max, min } = Math;
export const DIRS = [0, 45, 90, 135, 180];
export type V3 = [number, number, number];

/** Two dark eyes with a shine, looking towards +z. */
export function eyes(k: Kit, x: number, y: number, z: number, r: number, o: { white?: number; color?: string } = {}) {
  const g = k.group(), dark = k.mat(o.color ?? '#2b1d33', { flat: true, weight: 4, soft: true }), shine = k.mat('#ffffff', { flat: true, weight: 9, soft: true, glow: 0.4 }), white = k.mat('#fffaf0', { flat: true, weight: 1.6, soft: true });
  for (const s of [-1, 1]) {
    if (o.white) g.add(k.ball(r * o.white, white, [x * s, y, z - r * 0.5], [1, 1.1, 0.8]));
    g.add(k.ball(r, dark, [x * s, y, z + (o.white ? r * 0.35 : 0)], [0.85, 1.25, 0.55]), k.ball(r * 0.36, shine, [x * s - r * 0.28, y + r * 0.55, z + r * (o.white ? 0.9 : 0.55)]));
  }
  return g;
}
/** Closed, content eyes. */
export function shut(k: Kit, x: number, y: number, z: number, r: number) {
  const g = k.group(), dark = k.mat('#2b1d33', { flat: true, weight: 4, soft: true });
  for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) g.add(k.ball(r * 0.34, dark, [x * s + i * r * 0.42, y - r * 0.3 + (4 - i * i) * -0.06 * r, z - abs(i) * r * 0.1]));
  return g;
}
export const pair = (k: Kit, m: Paint, r: number, at: V3, squash: V3 = [1, 1, 1]) => k.group([0, 0, 0], k.ball(r, m, at, squash), k.ball(r, m, [-at[0], at[1], at[2]], squash));
/** A box with soft edges, standing on y. */
export function soft(k: Kit, w: number, h: number, d: number, m: Paint, at: V3 = [0, 0, 0], r = 0.08) {
  const cell = min(0.12, max(0.05, min(w, h, d) / 4));
  return k.sdf(S.box(0, h / 2, 0, w / 2, h / 2, d / 2, min(r, min(w, h, d) / 2.2)), m, [[-w / 2 - 0.15, -0.15, -d / 2 - 0.15], [w / 2 + 0.15, h + 0.15, d / 2 + 0.15]], cell, at);
}
export const limb = (k: Kit, m: Paint, p: V3, q: V3, r0: number, r1 = r0) => { const lo = [0, 1, 2].map((i) => min(p[i], q[i]) - max(r0, r1) - 0.1) as V3, hi = [0, 1, 2].map((i) => max(p[i], q[i]) + max(r0, r1) + 0.1) as V3; return k.sdf(S.limb(p, q, r0, r1), m, [lo, hi], min(0.05, r0 / 2)); };
export const flat = (k: Kit, c: string, weight = 3): Mat => k.mat(c, { flat: true, weight, soft: true });
