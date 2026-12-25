import { S, THREE, sheet, type Kit, type Mat, type Pose } from '@sprites';
import { PI, SCALE, abs, at, big, cos, eyes, hypot, rbox, sin, turn, type O } from './parts';

export interface Look { eye?: string; skin: string; belly: string; coat: string; head?: [number, number, number]; paint?(x: number, y: number, z: number, m: Mat[]): Mat | null; dress(k: Kit, head: THREE.Group, body: THREE.Group, m: Mat[]): void }
/** Same bones for everybody, so they all fit into the wagons. */
export function folk(k: Kit, o: Look) {
  const m = [k.mat(o.skin), k.mat(o.belly), k.mat(o.coat)], { eye, shine } = eyes(k), pink = k.mat('#ff94a4', { weight: 1.6, soft: true }), hd = o.head ?? [0.56, 0.5, 0.48];
  const body = k.group([0, 0.42, 0], k.sdf(S.egg(0, 0, 0, 0.36, 0.38, 0.32), (x, y, z) => (z > 0.14 && abs(x) < 0.2 && y < 0.18 ? m[1] : m[2]), [[-0.5, -0.5, -0.45], [0.5, 0.5, 0.45]], 0.05));
  const head = k.group([0, 1.12, 0.03], k.sdf(S.egg(0, 0, 0, ...hd), (x, y, z) => o.paint?.(x, y, z, m) ?? m[0], [[-0.75, -0.65, -0.65], [0.75, 0.65, 0.65]], 0.045));
  const ee: O[] = [], ss: O[] = [];
  for (const s of [-1, 1]) { const e = k.ball(0.12, o.eye ? k.mat(o.eye, { flat: true, weight: 4, soft: true }) : eye, [0.25 * s, 0.03, hd[2] * 0.87], [0.85, 1.3, 0.5]), h = k.ball(0.05, shine, [0.25 * s - 0.04, 0.12, hd[2] * 0.87 + 0.08]); ee.push(e); ss.push(h); head.add(e, h, k.ball(0.09, pink, [0.4 * s, -0.14, hd[2] * 0.76], [1, 0.65, 0.5])); }
  o.dress(k, head, body, m);
  const arms = [-1, 1].map((s) => k.group([0.32 * s, 0.6, 0.06], k.sdf(S.limb([0, 0, 0], [0.12 * s, -0.2, 0.08], 0.1, 0.1), m[0], [[-0.35, -0.4, -0.2], [0.35, 0.2, 0.3]], 0.05)));
  const feet = [-1, 1].map((s) => k.ball(0.14, m[0], [0.18 * s, 0.08, 0.14], [1, 0.7, 1.3]));
  const inner = k.group([0, 0, 0], body, head, ...arms, ...feet), root = k.group([0, 0, 0], inner);
  const pose = ({ a, clip, frame }: Pose) => {
    const s = sin(a), lid = (v: number) => { ee.forEach((e) => { e.scale.y = 0.12 * v; e.scale.x = 0.12 * (v < 0.4 ? 1.25 : 0.85); }); ss.forEach((x) => { x.visible = v > 0.6; }); };
    const sit = clip === 'sitz'; [body, ...feet].forEach((x) => { x.visible = !sit; });
    lid(1.3); inner.position.set(0, sit ? -0.72 : 0, 0); inner.scale.set(1, 1, 1); head.position.y = 1.12; head.rotation.set(0, 0, 0); arms.forEach((x) => x.rotation.set(0, 0, 0));
    if (clip === 'idle') { head.position.y += s * 0.035; head.rotation.z = cos(a) * 0.05; if (frame === 3) lid(0.25); }
    if (clip === 'winkt') { head.rotation.z = s * 0.07; arms[1].rotation.set(-0.3, 0, 2.3 + s * 0.5); if (frame === 2) lid(0.25); }
    if (clip === 'froh') { const h = abs(s); inner.position.y = h * 0.28; inner.scale.set(1 - h * 0.05, 1 + h * 0.07, 1); lid(0.25); arms.forEach((x, i) => x.rotation.set(-0.3, 0, (i ? 1 : -1) * (2.1 + s * 0.4))); }
    if (clip === 'schlaf') { lid(0.2); head.rotation.set(0.12, 0, 0.2 + s * 0.03); head.position.y = 1.06 + s * 0.03; }
    if (clip === 'redet') { head.position.y += abs(s) * 0.05; head.rotation.z = cos(a) * 0.06; arms[0].rotation.set(-0.6, 0, -0.7 + s * 0.3); }
    if (sit) { head.position.y += s * 0.03; head.rotation.z = s * 0.06; arms.forEach((x, i) => { x.rotation.set(-0.8, 0, (i ? 1 : -1) * 0.3); }); }
  };
  return { root, pose };
}
const ear = (k: Kit, x: number, y: number, w: number, h: number, tilt: number, out: Mat, inn: Mat) => turn(k.sdf(S.egg(0, h, 0, w, h * 1.1, 0.1), (_x, q, z) => (z > 0.045 && q > h * 0.3 && q < h * 1.7 ? inn : out), [[-w - 0.1, -0.2, -0.2], [w + 0.1, h * 2.3, 0.2]], 0.04, [x, y, 0]), 0, 0, tilt);

export const LOOKS: Look[] = [
  { skin: '#ffd9df', belly: '#ffffff', coat: '#ff7f9f', dress(k, h, _b, m) { const p = k.mat('#ff9fb8', { weight: 1.4 }); h.add(ear(k, -0.24, 0.32, 0.14, 0.34, 0.16, m[0], p), ear(k, 0.24, 0.32, 0.14, 0.34, -0.3, m[0], p), k.ball(0.06, p, [0, -0.08, 0.49], [1.2, 0.8, 0.6])); } },
  { skin: '#86cc62', belly: '#eaf7c8', coat: '#4f9f55', head: [0.62, 0.44, 0.48], paint: (_x, y, z, m) => (y < -0.14 && z > 0 ? m[1] : null), dress(k, h, _b, m) { const { eye, shine } = eyes(k), w = k.mat('#fbffe8'); for (const s of [-1, 1]) h.add(k.ball(0.22, m[0], [0.3 * s, 0.38, 0.1]), k.ball(0.16, w, [0.3 * s, 0.42, 0.2]), k.ball(0.1, eye, [0.3 * s, 0.43, 0.32], [0.9, 1.1, 0.5]), k.ball(0.045, shine, [0.3 * s - 0.03, 0.5, 0.38])); for (const i of [1, 2, 4, 5]) h.children[i].scale.set(0.001, 0.001, 0.001), h.children[i].position.set(0, 0, 0); h.add(k.box(0.44, 0.035, 0.05, eye, [0, -0.14, 0.46])); } },
  { skin: '#ffdc5e', belly: '#fff3b8', coat: '#ffc23d', head: [0.54, 0.52, 0.5], dress(k, h, b) { const o = k.mat('#ff9234', { weight: 1.6 }), r = k.mat('#f0566e', { weight: 1.5 }); h.add(turn(k.tube(0.13, 0.02, 0.22, o, [0, -0.06, 0.44], 12), PI / 2, 0, 0), k.ball(0.11, r, [0, 0.54, 0.06]), k.ball(0.09, r, [0, 0.5, -0.12]), k.ball(0.08, r, [0, 0.5, 0.2])); void b; } },
  { skin: '#4f74c4', belly: '#ffffff', coat: '#4f74c4', paint: (x, y, z, m) => (z > 0.08 && hypot((abs(x) - 0.2) * 1.05, (y + 0.05) * 0.85) < 0.29 ? m[1] : null), dress(k, h, b) { const o = k.mat('#ffab3c', { weight: 1.8 }), r = k.mat('#f05f6e'), w = k.mat('#ffffff'); h.add(turn(k.tube(0.1, 0.02, 0.18, o, [0, -0.07, 0.44], 12), PI / 2, 0, 0)); b.add(turn(k.torus(0.27, 0.085, r, [0, 0.27, 0.02]), PI / 2, 0, 0), k.box(0.13, 0.26, 0.07, r, [0.16, 0.1, 0.32])); void w; } },
  { skin: '#f28a3c', belly: '#fff2e0', coat: '#5a8a74', paint: (x, y, z, m) => (z > 0.05 && y < 0.04 - abs(abs(x) - 0.24) * 0.6 ? m[1] : null), dress(k, h, _b, m) { const d = k.mat('#6a3f3a'), n = eyes(k).eye; for (const s of [-1, 1]) h.add(turn(k.sdf((x, y, z) => Math.max(abs(z) - 0.08, abs(x) + y * 0.52 - 0.23, -y) * 0.8, (_x, y, z) => (y > 0.26 ? d : z > 0.05 && y < 0.2 ? m[1] : m[0]), [[-0.35, -0.1, -0.2], [0.35, 0.55, 0.2]], 0.035, [0.34 * s, 0.3, 0]), 0, 0, -0.22 * s)); h.add(k.ball(0.065, n, [0, -0.08, 0.49], [1.2, 0.8, 0.6])); } },
  { skin: '#9a78d0', belly: '#e6d6ff', coat: '#6f52a8', dress(k, h, _b, m) { const p = k.mat('#ffb3d4', { weight: 1.3 }), w = k.mat('#ffffff', { weight: 2.5, flat: true }), d = k.mat('#5a4090'); h.add(ear(k, -0.36, 0.2, 0.2, 0.27, 0.35, m[0], p), ear(k, 0.36, 0.2, 0.2, 0.27, -0.35, m[0], p), k.box(0.06, 0.1, 0.05, w, [-0.09, -0.24, 0.42]), k.box(0.06, 0.1, 0.05, w, [0.09, -0.24, 0.42])); for (const s of [-1, 1]) _b.add(k.cookie(([[0, 0.12], [0.34, 0.34], [0.42, 0.04], [0.3, 0.02], [0.24, -0.18], [0.12, -0.08], [0, -0.2]] as [number, number][]).map(([x, y]) => [(x + 0.22) * s, y]), 0.05, d, [0, 0.08, -0.16], 0.02)); } },
  { skin: '#4a4560', belly: '#ffffff', coat: '#4a4560', paint: (x, y, z, m) => (abs(x) < 0.12 && y > 0.12 ? m[1] : z > 0.1 && hypot((abs(x) - 0.22) * 0.9, y + 0.02) < 0.27 ? m[1] : null), dress(k, h, b, m) { const g = k.mat('#b8e05a', { weight: 1.5 }); for (const s of [-1, 1]) h.add(k.ball(0.15, m[0], [0.38 * s, 0.36, 0], [1, 1, 0.6])); h.add(k.ball(0.07, k.mat('#ff9fb0', { weight: 2 }), [0, -0.07, 0.48], [1.2, 0.8, 0.6])); b.add(k.sdf(S.melt(0.2, S.limb([0, -0.1, -0.25], [0, 0.5, -0.62], 0.16, 0.3), S.ball(0, 0.92, -0.5, 0.36)), (x) => (abs(x) < 0.13 ? m[1] : m[0]), [[-0.55, -0.4, -1.1], [0.55, 1.4, 0]], 0.055)); b.add(at(k.group([0, 0, 0], k.ball(0.09, g, [-0.08, 0, 0], [1.1, 0.8, 0.5]), k.ball(0.09, g, [0.08, 0, 0], [1.1, 0.8, 0.5])), 0, 0.26, 0.32)); } },
];

/* Homes look like the head of whoever lives there: windows for eyes, the door is the mouth. */
interface Home { wall: string; roof: string; top(k: Kit, roof: Mat, wall: Mat, g: THREE.Group): void; shape?: 'dom' | 'ei' | 'turm' }
const HOMES: Home[] = [
  { wall: '#ffe6ea', roof: '#ff7f9f', top(k, _r, w, g) { const p = k.mat('#ff9fb8'); g.add(ear(k, -0.36, 1.72, 0.2, 0.46, 0.14, w, p), ear(k, 0.36, 1.72, 0.2, 0.46, -0.14, w, p)); } },
  { wall: '#a4db7c', roof: '#5fae55', shape: 'dom', top(k, r, _w, g) { const { eye, shine } = eyes(k), e = k.mat('#fbffe8'); for (const s of [-1, 1]) g.add(k.ball(0.32, r, [0.42 * s, 1.52, 0.1]), k.ball(0.24, e, [0.42 * s, 1.58, 0.24]), k.ball(0.14, eye, [0.42 * s, 1.6, 0.42], [1, 1.1, 0.5]), k.ball(0.06, shine, [0.42 * s - 0.05, 1.68, 0.5])); } },
  { wall: '#ffe88a', roof: '#ffc12e', shape: 'ei', top(k, _r, _w, g) { const o = k.mat('#ff9234'), r = k.mat('#f0566e'); g.add(k.ball(0.2, r, [0, 2.02, 0.15]), k.ball(0.17, r, [0, 1.96, -0.14]), k.ball(0.14, r, [0, 1.92, 0.38]), turn(k.tube(0.2, 0.02, 0.34, o, [0, 0.78, 0.8], 12), PI / 2 + 0.2, 0, 0)); } },
  { wall: '#f2f7ff', roof: '#4f74c4', shape: 'dom', top(k, _r, _w, g) { const o = k.mat('#ffab3c'), r = k.mat('#f05f6e'); g.add(turn(k.tube(0.17, 0.02, 0.3, o, [0, 0.98, 0.82], 12), PI / 2 + 0.2, 0, 0), k.ball(0.2, r, [0, 1.76, 0])); } },
  { wall: '#ffeeda', roof: '#ef8436', top(k, r, w, g) { const d = k.mat('#6a3f3a'); for (const s of [-1, 1]) g.add(turn(k.sdf((x, y, z) => Math.max(abs(z) - 0.11, abs(x) + y * 0.52 - 0.34, -y) * 0.8, (_x, y, z) => (y > 0.38 ? d : z > 0.07 && y < 0.3 && abs(_x) < 0.17 ? w : r), [[-0.45, -0.1, -0.2], [0.45, 0.8, 0.2]], 0.045, [0.5 * s, 1.6, 0.2]), 0, 0, -0.2 * s)); } },
  { wall: '#cdb6f0', roof: '#7a59b8', shape: 'turm', top(k, _r, _w, g) { const d = k.mat('#5a4090'), p = k.mat('#ffb3d4'); g.add(ear(k, -0.42, 1.78, 0.24, 0.32, 0.35, d, p), ear(k, 0.42, 1.78, 0.24, 0.32, -0.35, d, p)); for (const s of [-1, 1]) g.add(k.cookie(([[0, 0.2], [0.44, 0.44], [0.56, 0.06], [0.42, 0.08], [0.32, -0.16], [0.18, -0.02], [0, -0.2]] as [number, number][]).map(([x, y]) => [(x + 0.55) * s, y]), 0.07, d, [0, 0.95, -0.1], 0.02)); } },
  { wall: '#5b5574', roof: '#f7f3ff', top(k, r, w, g) { g.add(k.sdf(S.melt(0.2, S.limb([0.55, 0.3, -0.5], [0.75, 1.3, -0.6], 0.2, 0.32), S.ball(0.5, 1.86, -0.5, 0.36)), (x, y) => (abs(x - 0.45 - y * 0.12) < 0.12 ? r : w), [[0, -0.1, -1.1], [1.3, 2.4, 0]], 0.06)); const c = k.mat('#b8e05a'); g.add(k.ball(0.13, c, [-0.4, 1.5, 0.5]), k.ball(0.1, c, [-0.55, 1.72, 0.3])); } },
];
function home(k: Kit, o: Home) {
  const w = k.mat(o.wall), r = k.mat(o.roof), glow = k.mat('#fff0a0', { glow: 1, weight: 2.2, flat: true }), frame = k.mat('#6a4a6a', { weight: 1.4 }), door = k.mat('#8d5a5b', { weight: 1.2 }), stone = k.mat('#b9a9b8'), g = k.group();
  g.add(k.tube(0.98, 0.92, 0.1, stone, [0, 0, 0], 28));
  if (o.shape === 'ei') g.add(k.sdf(S.egg(0, 0.98, 0, 0.84, 1.0, 0.8), (x, y, z) => (y < 0.72 + sin(atan2q(z, x) * 7) * 0.1 ? k.mats[5] : y > 1.5 ? r : w), [[-1, 0, -1], [1, 2.1, 1]], 0.055));
  else if (o.shape === 'dom') g.add(k.sdf(S.cut(S.egg(0, 0.5, 0, 0.94, 1.12, 0.88), S.box(0, -1, 0, 2, 1.06, 2, 0.02)), (x, y, z) => (z > 0.2 && hypot(x * 0.95, y - 0.72) < 0.72 && y < 1.32 ? w : r), [[-1.05, 0, -1], [1.05, 1.75, 1]], 0.055));
  else if (o.shape === 'turm') g.add(k.sdf(S.box(0, 0.86, 0, 0.7, 0.82, 0.66, 0.26), w, [[-0.85, 0, -0.8], [0.85, 1.8, 0.8]], 0.055), k.lathe([[0.001, 0.62], [0.2, 0.42], [0.62, 0.16], [0.9, 0]], r, [0, 1.5, 0], 28));
  else g.add(k.sdf(S.box(0, 0.74, 0, 0.8, 0.74, 0.7, 0.24), w, [[-0.95, 0, -0.85], [0.95, 1.6, 0.85]], 0.055), k.sdf(S.cut(S.egg(0, 1.3, -0.05, 0.98, 0.62, 0.86), S.box(0, 0.56, 0, 2, 0.72, 2, 0.02)), r, [[-1.15, 1.15, -1.05], [1.15, 2.05, 1.05]], 0.055));
  const fz = o.shape === 'ei' ? 0.74 : o.shape === 'dom' ? 0.8 : o.shape === 'turm' ? 0.67 : 0.71;
  for (const s of [-1, 1]) g.add(k.ball(0.2, frame, [0.39 * s, 0.9, fz - 0.04], [1, 1.15, 0.4]), k.ball(0.145, glow, [0.39 * s, 0.9, fz + 0.03], [1, 1.15, 0.4]));
  g.add(k.sdf((x, y, z) => Math.max(abs(z) - 0.06, y < 0.3 ? abs(x) - 0.2 : hypot(x, y - 0.3) - 0.2, -y), door, [[-0.3, -0.1, -0.15], [0.3, 0.6, 0.15]], 0.04, [0, 0.08, fz + 0.06]));
  o.top(k, r, w, g);
  return g;
}
const atan2q = (z: number, x: number) => Math.atan2(z, x);

export default [
  ...LOOKS.map((l, i) => sheet({ name: `f-${i}`, scale: SCALE, canvas: 56, pitch: 32, centerY: 0.9, clips: { idle: { frames: 4, fps: 4 }, winkt: { frames: 4, fps: 6 }, froh: { frames: 6, fps: 11 }, sitz: { frames: 2, fps: 2 } }, build: (k) => folk(k, l) })),
  ...HOMES.map((h, i) => sheet({ name: `h-${i}`, contrast: 0.8, scale: 13.5, canvas: 64, pitch: 36, centerY: 1, build: (k) => ({ root: home(k, h) }) })),
  ...LOOKS.map((l, i) => sheet({ name: `p-${i}`, scale: 34, canvas: 90, pitch: 14, centerY: 1.1, clips: { idle: { frames: 4, fps: 4 } }, build: (k) => folk(k, l) })),
];
void big; void rbox;
