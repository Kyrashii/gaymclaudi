import { S, THREE, sheet, star, type Kit, type Paint, type Pose, type SheetDef } from '@sprites';
import { eyes } from './animals.sprite';

const { sin, cos, PI, abs } = Math;
/** Painted eggs: stripes, dots, zigzag, waves, and the golden one. They sit in a tuft of grass. */
export const PAINT: ((k: Kit) => Paint)[] = [
  (k) => { const a = k.mat('#ff8fae'), b = k.mat('#fff6e6'), c = k.mat('#ffd24a'); return (_x, y) => (abs(y) < 0.07 ? c : abs(abs(y) - 0.2) < 0.06 ? b : a); },
  (k) => { const a = k.mat('#6cc4f0'), b = k.mat('#ffffff'); return (x, y, z) => { const q = Math.atan2(x, z) * 2.2, r = y * 6; return sin(q * 2 + (Math.round(r / PI) % 2) * PI / 2) * cos(r) > 0.55 ? b : a; }; },
  (k) => { const a = k.mat('#8fd86a'), b = k.mat('#fff3b0'), c = k.mat('#4f9f55'); return (x, y, z) => { const v = y - (abs(((Math.atan2(x, z) * 2.5 + 20) % 2) - 1) - 0.5) * 0.18; return abs(v) < 0.06 ? b : abs(v + 0.2) < 0.05 ? c : a; }; },
  (k) => { const a = k.mat('#b98af0'), b = k.mat('#ffe27a'), c = k.mat('#ffb0d0'); return (x, y, z) => { const v = y + sin(Math.atan2(x, z) * 5) * 0.05; return abs(v - 0.1) < 0.05 ? b : v < -0.12 ? c : a; }; },
  (k) => { const a = k.mat(['#c97a1e', '#f0a92e', '#ffd24a', '#fff08a', '#ffffff'], { glow: 0.35 }), b = k.mat(['#ffd24a', '#fff08a', '#fffbd9', '#ffffff', '#ffffff'], { glow: 0.4 }); return (_x, y) => (abs(y - 0.02) < 0.06 ? b : a); },
];
export const egg = (k: Kit, i: number, s = 1) => { const o = k.sdf(S.melt(0.25, S.ball(0, -0.1, 0, 0.27), S.ball(0, 0.14, 0, 0.17)), PAINT[i](k), [[-0.4, -0.5, -0.4], [0.4, 0.45, 0.4]], 0.03); o.scale.setScalar(s); return o; };
/** A star with a face, seen on the sky and on the ground. */
export const starling = (k: Kit, s = 1) => { const m = k.mat(['#e0902a', '#f8bc36', '#ffd95a', '#ffee9a', '#ffffff'], { glow: 0.4 }), g = k.group([0, 0, 0], k.cookie(star(5, 0.5, 0.3), 0.2, m, [0, 0, 0], 0.09), eyes(k, 0.13, 0, 0.17, 0.065)); g.scale.setScalar(s); return g; };
/** Round little firefly with a lamp behind. */
export const firefly = (k: Kit) => {
  const b = k.mat('#7a5a86'), f = k.mat('#ffe0c0'), l = k.mat(['#a8c83e', '#d8f05a', '#f0ff9a', '#ffffff', '#ffffff'], { glow: 1 }), w = k.mat('#dff2ff', { glow: 0.25 }), y = k.mat('#ffcf4a', { weight: 1.5 });
  const body = k.group([0, 0, 0], k.ball(0.2, b, [0, 0, 0.02], [1, 0.95, 1]), k.ball(0.24, l, [0, -0.08, -0.28], [0.95, 0.9, 1.15]), k.ball(0.22, f, [0, 0.06, 0.2], [1.05, 0.95, 0.8]), eyes(k, 0.1, 0.07, 0.36, 0.05));
  for (const s of [-1, 1]) body.add(k.sdf(S.limb([0.07 * s, 0.22, 0.2], [0.17 * s, 0.42, 0.24], 0.022, 0.022), b, [[-0.3, 0.1, 0], [0.3, 0.55, 0.4]], 0.025), k.ball(0.05, y, [0.18 * s, 0.45, 0.24]));
  const wings = [-1, 1].map((s) => { const g = k.group([0.1 * s, 0.16, -0.04], k.ball(0.22, w, [0.2 * s, 0.05, -0.04], [1.15, 0.16, 0.7])); body.add(g); return g; });
  return { body, wings };
};
export const eggs = { osterei: (k: Kit) => { const e = egg(k, 0, 1.75); e.rotation.z = 0.18; return e; } };

export default [
  sheet({ name: 'osterei', scale: 16, canvas: 36, pitch: 30, centerY: 0.3, contrast: 0.9, clips: { idle: { frames: 5, fps: 1 } }, build: (k) => {
    const all = PAINT.map((_, i) => { const e = egg(k, i); e.position.y = 0.36; e.rotation.z = (i % 2 ? 1 : -1) * 0.14; return e; }), g = k.mat('#6fb552'), d = k.mat('#4f9145'), root = k.group([0, 0, 0], ...all);
    for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.13, b = k.lathe([[0.05, 0], [0.045, 0.1], [0.005, 0.2 + (i % 3) * 0.05]], i % 2 ? g : d, [x, 0, 0.3 - abs(x) * 0.4]); b.rotation.z = -x * 0.9; root.add(b); }
    return { root, pose: ({ frame }: Pose) => all.forEach((e, i) => (e.visible = i === frame)) };
  } }),
  sheet({ name: 'gluehwurm', scale: 15, canvas: 44, pitch: 32, centerY: 0.3, dirs: [0, 45, 90, 135, 180], contrast: 0.9, clips: { fly: { frames: 4, fps: 20 } }, build: (k) => {
    const { body, wings } = firefly(k), root: THREE.Group = k.group([0, 0.3, 0], body);
    return { root, pose: ({ a }: Pose) => { wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (0.35 + sin(a) * 0.55))); body.position.y = -sin(a) * 0.02; } };
  } }),
  sheet({ name: 'sternchen', scale: 17, canvas: 40, pitch: 16, centerY: 0.45, contrast: 0.9, clips: { idle: { frames: 4, fps: 5 }, fall: { frames: 6, fps: 14 } }, build: (k) => {
    const s = starling(k), root = k.group([0, 0.48, 0], s);
    return { root, pose: ({ clip, a }: Pose) => { s.rotation.z = clip === 'fall' ? (a * 2) / 5 : sin(a) * 0.12; const q = clip === 'fall' ? 1 : 1 + sin(a) * 0.05; s.scale.set(q, 2 - q, 1); } };
  } }),
] as SheetDef[];
