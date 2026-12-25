import { S, type Kit, type Mat } from '@sprites';

/** Two big eyes that look towards +z. */
export function eyes(k: Kit, x: number, y: number, z: number, r: number, o: { white?: boolean; sleepy?: number; iris?: string } = {}) {
  const g = k.group(), white = k.mat('#fffaf0', { flat: true, weight: 1.6, soft: true }), dark = k.mat(o.iris ?? '#2b1d33', { flat: true, weight: 4, soft: true }), shine = k.mat('#ffffff', { flat: true, weight: 9, soft: true, glow: 0.4 });
  for (const s of [-1, 1]) { if (o.white) g.add(k.ball(r * 1.55, white, [x * s, y, z - r * 0.55], [1, 1.1, 0.8])); g.add(k.ball(r, dark, [x * s, y, z + (o.white ? r * 0.45 : 0)], [0.85, 1.3, 0.5]), k.ball(r * 0.32, shine, [x * s - r * 0.25, y + r * 0.55, z + r * (o.white ? 0.95 : 0.5)])); }
  return g;
}
export const cheeks = (k: Kit, x: number, y: number, z: number, r = 0.08, c = '#ff9d9d') => { const m = k.mat(c, { weight: 1.6, soft: true }); return k.group([0, 0, 0], k.ball(r, m, [x, y, z], [1, 0.65, 0.5]), k.ball(r, m, [-x, y, z], [1, 0.65, 0.5])); };
export const blob = (k: Kit, m: Mat | ((x: number, y: number, z: number) => Mat), rx: number, ry: number, rz: number, y: number) => k.sdf(S.egg(0, y, 0, rx, ry, rz), m, [[-rx - 0.1, y - ry - 0.1, -rz - 0.1], [rx + 0.1, y + ry + 0.1, rz + 0.1]], 0.04);
