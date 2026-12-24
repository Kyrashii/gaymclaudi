import { S, THREE, type Kit, type Mat } from '@sprites';

export const DIRS = [0, 45, 90, 135, 180];
export const { sin, cos, abs, max, min, PI } = Math;
export type V = [number, number, number];

/** Squash and stretch that keeps the volume. */
export const squash = (o: THREE.Object3D, y: number) => o.scale.set(1 / Math.sqrt(y), y, 1 / Math.sqrt(y));
/** A bent stroke through points, thick to thin. */
export function stroke(k: Kit, m: Mat, pts: V[], r0: number, r1 = r0, melt = 0.05) {
  const lo: V = [0, 1, 2].map((i) => Math.min(...pts.map((p) => p[i])) - max(r0, r1) - 0.1) as V, hi: V = [0, 1, 2].map((i) => Math.max(...pts.map((p) => p[i])) + max(r0, r1) + 0.1) as V;
  const n = pts.length - 1, r = (i: number) => r0 + ((r1 - r0) * i) / n;
  return k.sdf(S.melt(melt, ...pts.slice(1).map((p, i) => S.limb(pts[i], p, r(i), r(i + 1)))), m, [lo, hi], 0.045);
}
export function eyes(k: Kit, o: { x: number; y: number; z: number; r?: number; color?: string; shine?: boolean; lid?: Mat; tilt?: number; tall?: number; glow?: number; weight?: number }) {
  const g = k.group(), r = o.r ?? 0.12, e = k.mat(o.color ?? '#2b1d33', { flat: true, weight: o.weight ?? 3.5, soft: true, glow: o.glow ?? 0 }), w = k.mat('#ffffff', { flat: true, weight: 9, soft: true });
  for (const s of [-1, 1]) {
    g.add(k.ball(r, e, [o.x * s, o.y, o.z], [0.85, o.tall ?? 1.35, 0.45]));
    if (o.shine) g.add(k.ball(r * 0.24, w, [o.x * s - r * 0.32, o.y + r * 0.65, o.z + r * 0.42]));
    if (o.lid) { const l = k.box(r * 2.5, r * 0.9, r, o.lid, [o.x * s, o.y + r * 1.15, o.z + r * 0.12]); l.rotation.z = s * (o.tilt ?? 0.3); g.add(l); }
  }
  return g;
}
export const heartShape = (k: Kit, m: Mat, size: number, depth = 0.3) => {
  const pts: [number, number][] = Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * PI * 2; return [(16 * sin(a) ** 3) / 17 * 0.5 * size, ((13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) / 17) * 0.5 * size]; });
  return k.cookie(pts, depth * size, m, [0, 0, 0], 0.06 * size);
};
/** Grandma's sewing needle: handle at the origin, tip along +y. */
export function needle(k: Kit, len = 1.05) {
  const steel = k.mat(['#6f7fa8', '#a3b4d6', '#d5e2f5', '#f4faff', '#ffffff'], { weight: 1.8, soft: true }), thread = k.mat('#e0556d', { weight: 2 });
  const eye = k.torus(0.09, 0.035, steel, [0, -0.1, 0]);
  return k.group([0, 0, 0], k.tube(0.055, 0.045, len * 0.7, steel, [0, 0, 0], 9), k.tube(0.045, 0.008, len * 0.3, steel, [0, len * 0.7, 0], 9), eye, k.ball(0.075, thread, [0, 0.06, 0], [1.2, 1.3, 1.2]));
}
export const leafShape = (l: number, w: number): [number, number][] => Array.from({ length: 16 }, (_, i) => { const t = i / 16, a = t * PI * 2; return [sin(a) * w * (0.75 + 0.25 * cos(a)), -cos(a) * l]; });
