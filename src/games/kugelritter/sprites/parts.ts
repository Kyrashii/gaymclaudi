import { S, type Kit, type Mat, type THREE } from '@sprites';

type V = [number, number, number];
/** Big shiny eyes, cheeks and a mouth; `z` is where the face starts. */
export function face(k: Kit, o: { x: number; y: number; z: number; r?: number; blush?: string | null; mouth?: 'smile' | 'o' | 'flat' | null; color?: string; sleepy?: Mat; shine?: boolean; tall?: number }) {
  const g = k.group(), r = o.r ?? 0.12, eye = k.mat(o.color ?? '#2b1d33', { flat: true, weight: 4, soft: true }), shine = k.mat('#ffffff', { flat: true, weight: 9, glow: 0.3, soft: true });
  for (const s of [-1, 1]) {
    g.add(k.ball(r, eye, [o.x * s, o.y, o.z], [0.85, o.tall ?? 1.3, 0.45]));
    if (o.shine !== false && r > 0.09) g.add(k.ball(r * 0.27, shine, [o.x * s - r * 0.3, o.y + r * 0.6, o.z + r * 0.42]));
    if (o.sleepy) { const lid = k.box(r * 2.3, r * 1.2, r, o.sleepy, [o.x * s, o.y + r * 0.85, o.z + r * 0.12]); lid.rotation.z = -s * 0.18; g.add(lid); }
    if (o.blush !== null) g.add(k.ball(r * 0.75, k.mat(o.blush ?? '#f59a98', { weight: 1.6, soft: true }), [o.x * s * 1.75, o.y - r * 1.5, o.z - r * 0.8], [1, 0.6, 0.4]));
  }
  if (o.mouth) g.add(k.ball(r * 0.5, eye, [0, o.y - r * 1.5, o.z + 0.02], o.mouth === 'o' ? [0.9, 1.2, 0.5] : o.mouth === 'flat' ? [1.6, 0.35, 0.5] : [1.3, 0.55, 0.5]));
  return g;
}
export const squash = (o: THREE.Object3D, y: number) => o.scale.set(1 / Math.sqrt(y), y, 1 / Math.sqrt(y));
/** Crown with five points; every boss wears one that is a bit too small. */
export function crown(k: Kit, gem: string, r = 0.26) {
  const gold = k.mat('#f4c04a', { weight: 1.6 }), stone = k.mat(gem, { weight: 3, glow: 0.4 }), g = k.group();
  g.add(k.lathe([[r * 0.92, 0], [r, 0.02], [r * 1.06, r * 0.55], [r * 0.96, r * 0.55], [r * 0.86, 0.02]], gold));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, x = Math.sin(a) * r, z = Math.cos(a) * r; g.add(k.tube(r * 0.3, 0.01, r * 0.75, gold, [x, r * 0.45, z], 9), k.ball(r * 0.14, gold, [x, r * 1.25, z])); }
  g.add(k.ball(r * 0.3, stone, [0, r * 0.3, r * 1.02], [1, 1.1, 0.5]));
  return g;
}
export const wide = (x: number): V => [x, x, x];
export { S };
