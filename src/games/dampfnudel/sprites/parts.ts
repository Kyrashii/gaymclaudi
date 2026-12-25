import { S, THREE, type Kit, type Mat } from '@sprites';

export type V = [number, number, number];
export type O = THREE.Object3D;
export const { sin, cos, PI, abs, max, min, floor, hypot, atan2 } = Math;
export const turn = <T extends O>(o: T, x = 0, y = 0, z = 0): T => { o.rotation.set(x, y, z); return o; };
export const at = <T extends O>(o: T, x: number, y: number, z: number): T => { o.position.set(x, y, z); return o; };
export const big = <T extends O>(o: T, s: number, y = s, z = s): T => { o.scale.set(s, y, z); return o; };
export const rope = (k: Kit, pts: V[], r: number, m: Mat, n = 40) => k.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 8), m);
export const heart = (s = 1, n = 36): [number, number][] => Array.from({ length: n }, (_, i) => { const t = (i / n) * PI * 2; return [sin(t) ** 3 * 0.5 * s, (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) * 0.032 * s]; });
/** Rounded box standing on `p`. */
export const rbox = (k: Kit, w: number, h: number, d: number, m: Mat | ((x: number, y: number, z: number) => Mat), p: V = [0, 0, 0], r = 0.08, cell = 0.05) => k.sdf(S.box(0, 0, 0, w / 2, h / 2, d / 2, r), m, [[-w / 2 - 0.1, -h / 2 - 0.1, -d / 2 - 0.1], [w / 2 + 0.1, h / 2 + 0.1, d / 2 + 0.1]], cell, [p[0], p[1] + h / 2, p[2]]);
export const eyes = (k: Kit) => ({ eye: k.mat('#2b1d33', { flat: true, weight: 4, soft: true }), shine: k.mat('#ffffff', { flat: true, weight: 7, soft: true }) });
export const flower = (k: Kit, petal: Mat, mid: Mat, r: number, n = 5) => { const g = k.group(); for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2 + PI / 2; g.add(k.ball(r * 0.52, petal, [cos(a) * r * 0.62, sin(a) * r * 0.62, 0], [1, 1, 0.45])); } g.add(k.ball(r * 0.36, mid, [0, 0, r * 0.22])); return g; };
/** The train is painted anew at runtime: these three colours are swapped, so nothing else may use them. */
export const KEY = { body: '#e8607a', trim: '#ffd27a', wagon: '#4fa3dc' };
export const HEADINGS = Array.from({ length: 17 }, (_, i) => i * 11.25);
/** One cell is two units wide. */
export const SCALE = 15;
