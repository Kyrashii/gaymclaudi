import { S, THREE, type Kit, type Mat } from '@sprites';

export const { sin, cos, abs, max, min, PI } = Math;
export type V = [number, number, number];

export interface Face { root: THREE.Group; /** Closed, smiling eyes. */ happy(on: boolean): void; blink(on: boolean): void }
/** Dot eyes, rosy cheeks and a small mouth, looking along +z. */
export function face(k: Kit, o: { x: number; y: number; z: number; r?: number; eye?: string; blush?: string | null; mouth?: boolean; shine?: boolean; turn?: number }): Face {
  const root = k.group(), r = o.r ?? 0.09, dark = k.mat(o.eye ?? '#3b2233', { flat: true, weight: 4, soft: true }), open = k.group(), shut = k.group(), line = k.group();
  for (const s of [-1, 1]) {
    const side = k.group([o.x * s, o.y, o.z]); side.rotation.y = s * (o.turn ?? 0.35);
    const e = k.ball(r, dark, [0, 0, 0], [0.9, 1.35, 0.5]); open.add(k.group([o.x * s, o.y, o.z], e));
    if (o.shine !== false) open.add(k.ball(r * 0.36, k.mat('#ffffff', { flat: true, weight: 8, soft: true }), [o.x * s - r * 0.3, o.y + r * 0.6, o.z + r * 0.45]));
    const arc = k.geo(new THREE.TorusGeometry(r * 1.15, r * 0.42, 6, 10, PI), dark, [o.x * s, o.y - r * 0.4, o.z]); shut.add(arc);
    line.add(k.box(r * 2.4, r * 0.7, r * 0.6, dark, [o.x * s, o.y, o.z]));
    if (o.blush !== null) root.add(k.ball(r * 0.95, k.mat(o.blush ?? '#ff8f9d', { weight: 1.7, soft: true, flat: true }), [o.x * s * 1.65, o.y - r * 1.7, o.z - r * 0.9], [1.1, 0.65, 0.5]));
  }
  if (o.mouth) root.add(k.ball(r * 0.6, dark, [0, o.y - r * 1.5, o.z + r * 0.4], [1.1, 0.8, 0.5]));
  root.add(open, shut, line);
  const set = (n: 0 | 1 | 2) => { open.visible = n === 0; shut.visible = n === 1; line.visible = n === 2; };
  set(0);
  return { root, happy: (on) => set(on ? 1 : 0), blink: (on) => set(on ? 2 : 0) };
}
/** Squash and stretch that keeps the volume. */
export const squash = (o: THREE.Object3D, y: number) => o.scale.set(1 / Math.sqrt(y), y, 1 / Math.sqrt(y));
export const limb = (k: Kit, p: V, q: V, r0: number, r1: number, m: Mat | ((x: number, y: number, z: number) => Mat), cell = 0.045) => {
  const R = max(r0, r1) + 0.08;
  return k.sdf(S.limb(p, q, r0, r1), m, [[min(p[0], q[0]) - R, min(p[1], q[1]) - R, min(p[2], q[2]) - R], [max(p[0], q[0]) + R, max(p[1], q[1]) + R, max(p[2], q[2]) + R]], cell);
};
/** Coin shape facing +z, fine enough to paint patterns on. */
export const disc = (k: Kit, r: number, h: number, paint: Parameters<Kit['geo']>[1], cell = 0.035) => k.sdf((x, y, z) => { const a = Math.hypot(x, y) - r + 0.03, b = abs(z) - h + 0.03; return Math.hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0) - 0.03; }, paint, [[-r - 0.1, -r - 0.1, -h - 0.1], [r + 0.1, r + 0.1, h + 0.1]], cell);
/** A piece of cake between two angles: layers inside, cream outside. */
export function wedge(k: Kit, r: number, h: number, a0: number, a1: number, m: { cream: Mat; sponge: Mat; jam: Mat; drip: Mat }) {
  const s = new THREE.Shape(); s.moveTo(0, 0);
  for (let i = 0; i <= 5; i++) { const a = a0 + ((a1 - a0) * i) / 5; s.lineTo(cos(a) * r, sin(a) * r); }
  s.lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, steps: 10, curveSegments: 6 });
  g.rotateX(-PI / 2);
  return k.geo(g, (x, y, z) => {
    const q = Math.hypot(x, z), a = Math.atan2(z, x);
    if (y > h * 0.97 || (q > r * 0.97 && y > h * (0.72 + 0.1 * sin(a * 9)))) return m.drip;
    if (q > r * 0.96) return m.cream;
    return y > h * 0.86 ? m.drip : (y > h * 0.36 && y < h * 0.52) ? m.jam : m.sponge;
  });
}
export const DOWN_SIDE_UP = [0, 90, 180], AROUND5 = [0, 45, 90, 135, 180];
