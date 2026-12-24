import { S, THREE, seeded, star, type Kit, type Mat, type Paint } from '@sprites';

export type V = [number, number, number];
export const { sin, cos, PI, abs, floor } = Math;
export const mod = (a: number, n = 1) => ((a % n) + n) % n;
export const GLOW = ['#e89a3a', '#ffc75a', '#ffe08a', '#fff3c4', '#ffffff'];
export const box = (k: Kit, w: number, h: number, d: number, paint: Paint, at: V = [0, 0, 0]) => (typeof paint === 'function' ? k.geo(new THREE.BoxGeometry(w, h, d, Math.ceil(w * 24), Math.ceil(h * 24), Math.ceil(d * 12)), paint, at) : k.box(w, h, d, paint, at));
export const turn = <T extends THREE.Object3D>(o: T, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
/** Round-topped door with a step and a knob. */
export const door = (k: Kit, x: number, z: number, w: number, h: number, c: string, frame = '#a8683f') => {
  const m = k.mat(c), f = k.mat(frame), d = k.mat(['#000000', '#5a2f3a', '#7a4650', '#7a4650', '#7a4650'].slice(1)), arch = (g: number, z0: number) => S.melt(0.02, S.box(0, (h - w / 2) / 2, z0, w / 2 + g, (h - w / 2) / 2, 0.05, 0.02), S.egg(0, h - w / 2, z0, w / 2 + g, w / 2 + g, 0.055)); void d;
  return k.group([x, 0, z], k.sdf(arch(0, 0.03), (a) => (mod(a * 7 + 0.5) < 0.14 ? f : m), [[-w, -0.1, -0.15], [w, h + 0.2, 0.2]], 0.035), k.sdf(arch(0.09, -0.02), f, [[-w, -0.1, -0.2], [w, h + 0.25, 0.15]], 0.035), k.ball(0.05, k.mat('#ffd76e', { weight: 2.5 }), [w * 0.25, h * 0.42, 0.1]), k.box(w + 0.26, 0.08, 0.24, k.mat('#b9b2c8'), [0, 0.04, 0.13]));
};
export const pane = (k: Kit, x: number, y: number, z: number, r: number, frame = '#fff6e8') => { const l = k.mat(GLOW, { glow: 1, soft: true, weight: 1.3 }), f = k.mat(frame); return k.group([x, y, z], k.ball(r, l, [0, 0, 0], [1, 1, 0.14]), k.torus(r, 0.055, f), k.box(0.05, r * 2, 0.05, f, [0, 0, 0.06]), k.box(r * 2, 0.05, 0.05, f, [0, 0, 0.06])); };
export const chimney = (k: Kit, x: number, y: number, z: number, c = '#c9705a') => k.group([x, y, z], k.tube(0.13, 0.13, 0.42, k.mat(c), [0, 0, 0], 12), k.tube(0.18, 0.18, 0.09, k.mat('#8a5a5a'), [0, 0.4, 0], 12));
export const flag = (k: Kit, x: number, y: number, z: number, c: string, h = 0.7) => k.group([x, y, z], k.tube(0.03, 0.03, h, k.mat('#a8683f', { weight: 1.6 }), [0, 0, 0], 9), k.cookie([[0, 0], [0.38, -0.13], [0, -0.27]], 0.03, k.mat(c, { weight: 1.4 }), [0.02, h, 0], 0.01));
export const bloom = (k: Kit, petal: Mat, heart: Mat, r: number, n = 6) => { const g = k.group(); for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2; g.add(k.ball(r * 0.52, petal, [cos(a) * r * 0.62, sin(a) * r * 0.62, 0], [1, 1, 0.45])); } g.add(k.ball(r * 0.42, heart, [0, 0, r * 0.22])); return g; };
export const button = (k: Kit, r: number, c: string) => { const m = k.mat(c), d = k.mat('#5a3638', { weight: 2 }), g = k.group([0, 0, 0], turn(k.tube(r, r, 0.08, m), PI / 2), k.torus(r * 0.85, 0.045, m, [0, 0, 0.08])); for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(k.ball(r * 0.16, d, [x * r * 0.27, y * r * 0.27, 0.09])); return g; };
export const leaf = (k: Kit, m: Mat, l: number, w: number) => k.cookie([[0, 0], [w * 0.75, l * 0.3], [w, l * 0.55], [w * 0.6, l * 0.82], [0, l], [-w * 0.6, l * 0.82], [-w, l * 0.55], [-w * 0.75, l * 0.3]], 0.04, m, [0, 0, 0], 0.03);
export const berry = (k: Kit, r: number, at: V) => { const red = k.mat('#ec4055'), dot = k.mat('#ffd98a', { weight: 1.2 }), g = k.group(at, k.sdf(S.melt(r * 0.6, S.ball(0, 0, 0, r * 0.82), S.ball(0, -r * 0.75, 0, r * 0.42)), (x, y, z) => (sin(x * 9 / r) * sin(y * 8 / r) * sin(z * 9 / r + 1) > 0.55 ? dot : red), [[-r * 1.2, -r * 1.6, -r * 1.2], [r * 1.2, r * 1.1, r * 1.2]], r / 6)), lf = k.mat('#5fae4a'); for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; g.add(k.ball(r * 0.36, lf, [cos(a) * r * 0.42, r * 0.72, sin(a) * r * 0.42], [1, 0.35, 1])); } return g; };
export { S, THREE, seeded, star };

const SNOW = ['#a9bfe0', '#cfdff2', '#eef6ff', '#ffffff', '#ffffff'];
/** Lets snow fall on a finished model: whatever looks up turns white. */
export function snowOn(k: Kit, root: THREE.Object3D, least = 0.62) {
  const m = k.mat(SNOW), n = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3(), nm = new THREE.Matrix3();
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const g = o.geometry as THREE.BufferGeometry, pos = g.getAttribute('position'), nor = g.getAttribute('normal'), mid = g.getAttribute('mid'); nm.getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < pos.count; i += 3) {
      if (k.mats[mid.getX(i) - 1]?.glow > 0.3) continue;
      n.set(0, 0, 0); p.set(0, 0, 0); for (let j = 0; j < 3; j++) { n.add(q.fromBufferAttribute(nor as THREE.BufferAttribute, i + j)); p.add(q.fromBufferAttribute(pos as THREE.BufferAttribute, i + j)); }
      n.applyMatrix3(nm).normalize(); p.divideScalar(3).applyMatrix4(o.matrixWorld);
      if (n.y > least + sin(p.x * 7 + p.z * 5) * 0.08 && p.y > 0.16) for (let j = 0; j < 3; j++) mid.setX(i + j, m.id);
    }
  });
}
