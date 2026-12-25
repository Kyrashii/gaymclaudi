import type { Kit, Pose } from '@sprites';
import { GLOW, S, THREE, abs, berry, bloom, box, button, chimney, cos, door, flag, floor, leaf, mod, pane, PI, seeded, sin, star, turn, type V } from './parts';

export interface Model { build(k: Kit): THREE.Object3D | { root: THREE.Object3D; pose(p: Pose): void }; frames?: number; fps?: number; canvas?: [number, number]; cy?: number }
const M: Record<string, Model> = {};

/* ------------------------------------------------ homes */
M.stiefel = { canvas: [96, 104], cy: 1.3, build(k) {
  const l = k.mat('#b5683c'), d = k.mat('#7d4029'), sole = k.mat('#5a3640'), cuff = k.mat('#ecc48e'), lace = k.mat('#fff0d8', { weight: 1.6 });
  const g = k.group([0, 0, -0.75]);
  g.add(k.sdf(S.melt(0.35, S.limb([-0.55, 0.55, 0], [-0.62, 2.15, -0.05], 0.62, 0.66), S.egg(0.55, 0.52, 0.08, 0.98, 0.55, 0.66), S.ball(-0.6, 0.45, 0, 0.62)), (x, y, z) => (y < 0.2 ? sole : y > 2.12 ? cuff : (x > 1.05 && y < 0.75) || (x < -0.95 && y < 0.95) ? d : abs(x - 0.02 + (y - 1) * 0.12) < 0.05 && z > 0 && y < 1 ? d : l), [[-1.5, -0.1, -0.9], [1.7, 2.6, 0.95]], 0.06));
  g.add(k.lathe([[0.62, 0], [0.76, 0.05], [0.78, 0.26], [0.66, 0.34], [0.55, 0.3], [0.5, 0.05]], cuff, [-0.62, 2.0, -0.05]), k.tube(0.56, 0.56, 0.04, sole, [-0.62, 2.16, -0.05]));
  g.add(k.sdf(S.box(0.35, 0.1, 0.05, 1.28, 0.13, 0.72, 0.12), sole, [[-1.2, -0.1, -0.9], [1.8, 0.35, 0.95]], 0.06), k.sdf(S.box(-0.72, 0.1, 0, 0.55, 0.16, 0.62, 0.1), sole, [[-1.4, -0.1, -0.8], [0, 0.35, 0.8]], 0.06));
  for (let i = 0; i < 4; i++) { const y = 0.98 + i * 0.27; g.add(turn(k.tube(0.045, 0.045, 0.5, lace, [0.02 - i * 0.03, y, 0.42 - i * 0.01], 9), 0.3, 0, 0.9), k.ball(0.05, k.mat('#ffd76e', { weight: 1.5 }), [0.02 - i * 0.03, y, 0.5])); }
  g.add(door(k, -0.66, 0.62, 0.56, 0.95, '#5f9ed6'), pane(k, -0.72, 1.58, 0.62, 0.2), pane(k, 0.72, 0.68, 0.7, 0.19), chimney(k, -0.95, 2.2, -0.25), turn(button(k, 0.2, '#ff8fae'), -0.4, 0, 0));
  (g.children.at(-1) as THREE.Object3D).position.set(1.2, 0.95, 0.42);
  return g;
} };
M['haus-1'] = { build(k) {
  const n = k.mat('#e0a35c'), n2 = k.mat('#cb8743'), cap = k.mat('#9a6240'), c2 = k.mat('#774530'), g = k.group([0, 0, -0.8]);
  g.add(k.sdf(S.melt(0.1, S.egg(0, 0.72, 0, 0.82, 0.86, 0.78)), (x) => (abs(mod(x * 3.2) - 0.5) > 0.42 ? n2 : n), [[-1, -0.05, -1], [1, 1.7, 1]], 0.05));
  g.add(k.sdf(S.cut(S.egg(0, 1.08, 0, 0.98, 0.72, 0.94), S.box(0, 0.45, 0, 2, 0.62, 2, 0.02)), (x, y, z) => { const r = floor(y * 6), u = mod(Math.atan2(z, x) * 3 + (r % 2) * 0.5); return mod(y * 6) < 0.3 || u < 0.16 ? c2 : cap; }, [[-1.1, 0.95, -1.1], [1.1, 1.95, 1.1]], 0.05), turn(k.tube(0.11, 0.08, 0.36, c2, [0, 1.74, 0], 10), 0, 0, -0.25));
  g.add(door(k, -0.22, 0.72, 0.5, 0.82, '#5fa86a'), pane(k, 0.42, 0.66, 0.66, 0.17));
  const lf = leaf(k, k.mat('#7cc452'), 0.6, 0.18); lf.position.set(0.12, 1.85, 0); lf.rotation.set(0.3, 0, -1.1); g.add(lf);
  return g;
} };
M['haus-2'] = { build(k) {
  const st = k.mat('#fff0d8'), s2 = k.mat('#e8cfae'), red = k.mat('#ea5353'), dot = k.mat('#fff8ee'), g = k.group([0, 0, -0.85]);
  g.add(k.sdf(S.melt(0.15, S.limb([0, 0.3, 0], [0, 1.25, 0], 0.7, 0.55), S.egg(0, 0.18, 0, 0.8, 0.25, 0.76)), (x) => (abs(mod(x * 2.6 + 0.5) - 0.5) > 0.45 ? s2 : st), [[-1, -0.1, -1], [1, 1.8, 1]], 0.05));
  const spots: [number, number, number, number][] = [[0, 1.95, 0.72, 0.24], [-0.68, 1.72, 0.5, 0.2], [0.72, 1.7, 0.45, 0.22], [0.32, 2.26, 0.2, 0.17], [-0.4, 2.22, 0.12, 0.2], [-0.98, 1.5, -0.1, 0.18], [1, 1.5, -0.12, 0.17]];
  g.add(k.sdf(S.cut(S.egg(0, 1.32, 0, 1.16, 1.08, 1.08), S.box(0, 0.7, 0, 2, 0.62, 2, 0.02)), (x, y, z) => (y < 1.36 ? s2 : spots.some(([a, b, c, r]) => Math.hypot(x - a, y - b, z - c) < r * 1.15) ? dot : red), [[-1.3, 1.2, -1.2], [1.3, 2.5, 1.2]], 0.05));
  g.add(door(k, 0, 0.62, 0.52, 0.86, '#e8a03c'), pane(k, -0.47, 0.92, 0.5, 0.15), pane(k, 0.47, 0.92, 0.5, 0.15), chimney(k, 0.62, 1.98, -0.3));
  const f = k.mat('#ff9dbd', { weight: 1.5 }), h = k.mat('#ffd84a', { weight: 1.6 }); for (const x of [-0.74, 0.72]) { const b = bloom(k, f, h, 0.15, 5); b.position.set(x, 0.18, 0.62); b.rotation.x = -0.5; g.add(b); }
  return g;
}, canvas: [84, 90], cy: 1.3 };
M['haus-3'] = { build(k) {
  const w = k.mat('#f4f7ff'), b = k.mat('#5b8fd8'), b2 = k.mat('#8fb8ee'), gold = k.mat('#ffcf5a', { weight: 1.3 }), g = k.group([0, 0, -0.95]);
  const dots = (x: number, y: number, z: number) => { const a = mod(Math.atan2(x, z) * 2.4 + 0.5) - 0.5, v = y - 0.98; return Math.hypot(a * 0.42, v) < 0.12 ? gold : Math.hypot(a * 0.42, v) < 0.25 ? b2 : null; };
  g.add(k.sdf(S.melt(0.12, S.egg(0, 0.95, 0, 1.02, 0.9, 0.96), S.box(0, 0.1, 0, 0.55, 0.1, 0.5, 0.05)), (x, y, z) => (y > 1.6 || y < 0.2 ? b : abs(y - 1.45) < 0.06 ? b : dots(x, y, z) ?? w), [[-1.2, -0.05, -1.1], [1.2, 1.95, 1.1]], 0.05));
  g.add(k.sdf(S.melt(0.05, S.egg(0, 1.72, 0, 0.62, 0.26, 0.6), S.ball(0, 2.08, 0, 0.16)), (_x, y) => (y > 1.96 ? gold : y < 1.72 ? b : w), [[-0.8, 1.5, -0.8], [0.8, 2.4, 0.8]], 0.04));
  g.add(k.sdf(S.melt(0.1, S.limb([0.78, 0.75, 0], [1.22, 1.02, 0], 0.2, 0.14), S.limb([1.22, 1.02, 0], [1.42, 1.55, 0], 0.14, 0.12)), (_x, y) => (y > 1.46 ? b : w), [[0.6, 0.4, -0.35], [1.75, 1.85, 0.35]], 0.045));
  const hd = k.torus(0.42, 0.1, b, [-1.02, 1.0, 0]); hd.scale.set(0.8, 1.15, 1); g.add(hd, door(k, 0, 0.9, 0.56, 0.92, '#e8799f', '#8a6a9a'), pane(k, -0.56, 1.05, 0.79, 0.17), pane(k, 0.56, 1.05, 0.79, 0.17));
  return g;
}, canvas: [90, 90], cy: 1.2 };
M['haus-4'] = { build(k) {
  const w = k.mat('#b5703f'), w2 = k.mat('#8a4f34'), r = k.mat('#7a4a8f'), r2 = k.mat('#5f3778'), lf = k.mat('#6fb552'), face = k.mat('#fff6e0'), ink = k.mat('#4a2c34', { weight: 2.4 }), gold = k.mat('#ffcf5a', { weight: 1.5 }), g = k.group([0, 0, -0.8]);
  g.add(box(k, 1.65, 1.75, 1.2, (x, y) => (abs(mod(y * 4) - 0.5) > 0.42 || abs(x) > 0.75 ? w2 : w), [0, 0.88, 0]), k.cookie([[-0.82, 0], [0.82, 0], [0, 0.95]], 1.1, w, [0, 1.74, 0], 0));
  for (const s of [-1, 1]) { const t = box(k, 1.5, 0.14, 1.55, (x, _y, z) => (mod(x * 4 + (floor(z * 4) % 2) * 0.5) < 0.18 || mod(z * 4) < 0.16 ? r2 : r), [0.5 * s, 2.22, 0.02]); t.rotation.z = -0.86 * s; g.add(t); }
  g.add(k.ball(0.4, face, [0, 1.42, 0.62], [1, 1, 0.16]), k.torus(0.4, 0.06, gold, [0, 1.42, 0.63]), turn(k.box(0.05, 0.26, 0.05, ink, [0.06, 1.5, 0.7]), 0, 0, -0.4), k.box(0.2, 0.05, 0.05, ink, [-0.07, 1.42, 0.7]));
  g.add(k.box(0.36, 0.34, 0.06, ink, [0, 2.18, 0.58]), k.sdf(S.melt(0.05, S.ball(0, 2.18, 0.72, 0.13), S.ball(0, 2.1, 0.64, 0.12)), k.mat('#ffd84a', { weight: 1.5 }), [[-0.3, 1.9, 0.4], [0.3, 2.4, 0.95]], 0.035), k.ball(0.045, k.mat('#f08a3c', { weight: 3 }), [0, 2.16, 0.87]));
  g.add(door(k, 0, 0.62, 0.5, 0.8, '#d95f5f', '#5f3a2f'), pane(k, -0.55, 0.62, 0.62, 0.16), pane(k, 0.55, 0.62, 0.62, 0.16)); for (const x of [-0.72, 0.72]) for (let i = 0; i < 4; i++) g.add(k.ball(0.13, lf, [x + sin(i * 2) * 0.06, 1.15 + i * 0.2, 0.6], [1, 0.8, 0.6]));
  for (const s of [-1, 1]) g.add(k.ball(0.14, lf, [0.36 * s, 2.86, 0.72], [1.4, 0.7, 0.6])); g.add(k.ball(0.14, gold, [0, 2.92, 0.74]));
  const wt = k.group([0, 0, 0]); for (const s of [-1, 1]) wt.add(k.tube(0.02, 0.02, 0.4, gold, [0.98 * s, 0.75, 0.3], 8), k.ball(0.14, w2, [0.98 * s, 0.68, 0.3], [0.8, 1.35, 0.8])); g.add(wt);
  return g;
}, canvas: [84, 100], cy: 1.4 };
M.lager = { build(k) {
  const blue = k.mat('#4f8fd0'), side = k.mat('#8a5a4a'), in2 = k.mat('#ecd2a4'), lab = k.mat('#ffe9b0'), red = k.mat('#e4573f', { weight: 1.3 }), wood = k.mat('#f2d39a'), g = k.group([0, 0, -0.85]);
  g.add(box(k, 1.8, 0.95, 1.35, (x, y, z) => (z > 0.66 && abs(x) < 0.62 && abs(y) < 0.32 ? lab : abs(y) > 0.4 ? blue : z > 0.66 ? blue : side), [0, 0.5, 0]));
  g.add(k.box(1.7, 0.1, 1.2, in2, [0.05, 1.02, 0.05])); for (let i = 0; i < 6; i++) g.add(turn(k.tube(0.055, 0.055, 1.35, wood, [-0.72, 1.1 + (i % 2) * 0.08, -0.4 + i * 0.17], 9), 0, 0, -PI / 2), k.ball(0.11, red, [0.68, 1.1 + (i % 2) * 0.08, -0.4 + i * 0.17], [1.3, 1, 1]));
  g.add(k.cookie(star(5, 0.24, 0.11), 0.05, red, [-0.32, 0.52, 0.7], 0.01), door(k, 0.36, 0.7, 0.5, 0.72, '#fff0d8', '#2f5f98'));
  for (const [x, z, c] of [[-0.95, 0.72, '#ecc48e'], [-0.68, 0.86, '#d9a566']] as const) g.add(k.box(0.3, 0.28, 0.28, k.mat(c), [x, 0.14, z]));
  return g;
} };

/* ------------------------------------------------ gathering */
M.zweigler = { build(k) {
  const tw = k.mat('#a8704a'), t2 = k.mat('#c98f5a'), lf = k.mat('#6cb84f'), l2 = k.mat('#a3dc6a'), dark = k.mat('#5a3638'), g = k.group([0, 0, -0.85]), n = 7;
  for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2 + 0.2, l = 1.95; const p = k.sdf(S.limb([cos(a) * 0.82, 0, sin(a) * 0.72], [cos(a + PI) * 0.16, l, sin(a + PI) * 0.14], 0.08, 0.06), i % 2 ? tw : t2, [[-1.1, -0.1, -1], [1.1, 2.2, 1]], 0.05); g.add(p); }
  g.add(k.lathe([[0.86, 0.05], [0.62, 0.62], [0.36, 1.2], [0.08, 1.72]], (x, y, z) => { const a = Math.atan2(x, z); return abs(a) < 0.5 - y * 0.35 && z > 0 && y < 0.95 ? dark : abs(mod(a * 1.6 + 0.5) - 0.5) < 0.05 || abs(mod(y * 2.2 + abs(mod(a * 1.6 + 0.5) - 0.5)) - 0.5) < 0.05 ? l2 : lf; }, [0, 0.02, 0], 40));
  for (let i = 0; i < 5; i++) g.add(turn(k.tube(0.07, 0.06, 0.7, i % 2 ? tw : t2, [0.62 + (i % 3) * 0.13, 0.08 + floor(i / 3) * 0.13, 0.55], 9), PI / 2 - 0.1, 0.2)); g.add(k.torus(0.2, 0.04, k.mat('#ff9dbd'), [0.75, 0.16, 0.85]));
  return g;
} };
M.beerler = { build(k) {
  const w = k.mat('#dba765'), w2 = k.mat('#b57f45'), g = k.group([0, 0, -0.85]);
  g.add(k.lathe([[0.62, 0], [0.7, 0.08], [0.9, 0.86], [0.98, 0.94], [0.94, 1.06], [0.8, 1.02], [0.75, 0.8]], (x, y, z) => { const r = floor(y * 6), u = mod(Math.atan2(z, x) * 3.2 + (r % 2) * 0.5); return y > 0.9 ? w2 : mod(y * 6) < 0.22 || u < 0.14 ? w2 : w; }, [0, 0, 0], 48));
  for (const [x, y, z, r] of [[0, 1.12, 0.35, 0.36], [-0.5, 1.12, 0.1, 0.32], [0.52, 1.1, 0.12, 0.33], [-0.2, 1.3, -0.25, 0.33], [0.3, 1.28, -0.3, 0.31]] as const) g.add(berry(k, r, [x, y, z]));
  const h = k.torus(0.86, 0.075, (x, y) => (mod(Math.atan2(y, x) * 5) < 0.3 ? w2 : w), [0, 1.0, -0.12]); h.scale.set(1, 1.15, 1); g.add(h, door(k, 0, 0.78, 0.52, 0.78, '#e8565f'));
  return g;
}, canvas: [80, 90], cy: 1.1 };
M.brunnen = { build(k) {
  const s = k.mat('#c3cbdc'), s2 = k.mat('#97a2ba'), gold = k.mat('#ffcf5a'), wat = k.mat(['#2f7fc0', '#4fa8e0', '#86d4f7', '#d9f6ff', '#ffffff'], { glow: 0.25 }), lf = k.mat('#7cc452'), g = k.group([0, 0, -0.85]);
  g.add(k.lathe([[0.62, 0], [0.64, 0.05], [0.82, 1.02], [0.88, 1.08], [0.86, 1.2], [0.72, 1.18], [0.68, 0.85]], (x, y, z) => { const r = floor(y * 6), u = mod(Math.atan2(z, x) * 3.4 + (r % 2) * 0.5); return y > 1.02 || (y > 0.1 && y < 0.2) ? gold : Math.hypot(u - 0.5, mod(y * 6) - 0.5) < 0.24 && y < 0.95 && y > 0.2 ? s2 : s; }, [0, 0, 0], 48), k.tube(0.72, 0.72, 0.04, wat, [0, 1.04, 0]));
  const st = k.mat('#a8704a'); g.add(k.sdf(S.limb([0.8, 0, -0.35], [0.62, 2.0, -0.25], 0.07, 0.05), st, [[0.3, -0.1, -0.6], [1.1, 2.2, 0]], 0.05)); const l = leaf(k, lf, 1.25, 0.42); l.position.set(0.7, 2.02, -0.25); l.rotation.set(-0.95, 0, 1.2); g.add(l);
  g.add(k.ball(0.1, wat, [-0.12, 1.62, 0.2], [0.8, 1.3, 0.8])); const b = k.mat('#b5763f'); g.add(k.tube(0.17, 0.2, 0.3, b, [-0.86, 0, 0.62], 14), k.tube(0.17, 0.17, 0.03, wat, [-0.86, 0.29, 0.62], 14));
  return g;
}, canvas: [80, 90], cy: 1.1 };
M.kiesler = { build(k) {
  const r = k.mat('#ea5a4f'), y = k.mat('#ffcf4a'), w = k.mat('#fff2df'), st = k.mat('#a9a3b8'), s2 = k.mat('#c8c2d4'), rnd = seeded(4), g = k.group([-0.12, 0, -0.85]);
  g.add(k.lathe([[0.6, 0], [0.64, 0.06], [0.84, 1.12], [0.92, 1.16], [0.92, 1.28], [0.78, 1.28], [0.76, 1.05]], (x, q, z) => (q > 1.14 ? y : q < 0.8 && q > 0.42 && star5(Math.atan2(x, z), q) ? w : r), [0, 0, 0], 48), k.tube(0.78, 0.78, 0.05, st, [0, 1.12, 0]));
  for (let i = 0; i < 9; i++) { const a = rnd() * 6.3, d = rnd() * 0.55, q = 0.17 + rnd() * 0.12; g.add(k.ball(q, i % 2 ? st : s2, [cos(a) * d, 1.2 + (0.5 - d) * 0.4, sin(a) * d], [1.2, 0.8, 1])); }
  const h = k.torus(0.86, 0.055, w, [0, 1.18, -0.05]); h.scale.set(1, 0.75, 1); h.rotation.x = -0.5; g.add(h, door(k, 0, 0.72, 0.5, 0.74, '#5f9ed6', '#fff2df'));
  const sh = k.group([0.98, 0, 0.35], k.tube(0.055, 0.055, 1.05, y, [0, 0.42, 0], 10), k.sdf(S.box(0, 0.28, 0, 0.2, 0.3, 0.05, 0.05), y, [[-0.3, -0.1, -0.15], [0.3, 0.7, 0.15]], 0.04), k.box(0.34, 0.08, 0.1, y, [0, 1.48, 0])); sh.rotation.z = -0.16; g.add(sh);
  return g;
}, canvas: [84, 88], cy: 1.1 };
const star5 = (a: number, y: number) => { const u = (mod(a * 1.15 + 0.5) - 0.5) * 0.9, v = y - 0.62, r = Math.hypot(u, v), t = Math.atan2(u, v); return r < 0.13 + 0.07 * cos(t * 5); };
M.angler = { build(k) {
  const tin = k.mat('#b9c6d9'), t2 = k.mat('#8b9ab5'), bl = k.mat('#3f8fc8'), y = k.mat('#ffd45a', { weight: 1.2 }), fish = k.mat('#7fa8c9'), wood = k.mat('#a8683f'), g = k.group([0, 0, -0.85]);
  g.add(k.sdf(S.box(0, 0.42, 0, 0.98, 0.4, 0.68, 0.3), (x, q) => (q > 0.74 || q < 0.1 ? tin : abs(q - 0.42) < 0.16 && mod(x * 1.1 + 0.25) < 0.72 ? y : bl), [[-1.1, -0.05, -0.8], [1.1, 0.95, 0.8]], 0.045), k.sdf(S.box(0, 0.84, 0, 0.82, 0.05, 0.52, 0.05), t2, [[-1, 0.7, -0.7], [1, 1, 0.7]], 0.05));
  for (const [x, z] of [[-0.45, 0.12], [0, 0.18], [0.45, 0.1]] as const) g.add(k.sdf(S.melt(0.05, S.egg(x, 0.92, z, 0.14, 0.1, 0.32), S.egg(x, 0.94, z - 0.36, 0.15, 0.05, 0.1)), fish, [[x - 0.3, 0.75, z - 0.6], [x + 0.3, 1.1, z + 0.45]], 0.04));
  const lid = k.group([0, 0.92, -0.6]); lid.add(k.sdf(S.box(0, 0.42, -0.04, 0.8, 0.44, 0.035, 0.03), t2, [[-1, -0.1, -0.2], [1, 0.95, 0.2]], 0.05), turn(k.tube(0.16, 0.16, 1.5, tin, [0.75, 0.9, 0.06], 16), 0, 0, PI / 2)); lid.rotation.x = -0.25; g.add(lid);
  g.add(door(k, 0, 0.68, 0.46, 0.66, '#ffcf4a', '#2f5f88'), k.sdf(S.limb([0.95, 0, 0.5], [1.05, 1.75, 0.75], 0.045, 0.03), wood, [[0.7, -0.1, 0.3], [1.3, 1.9, 1]], 0.04), flag(k, -0.86, 0.8, -0.3, '#e4573f', 0.85));
  return g;
}, canvas: [84, 88], cy: 1.1 };
M.puster = { build(k) {
  const a = k.mat('#ff9dbd'), b = k.mat('#ffd76e'), c = k.mat('#fff2e4'), rim = k.mat('#e2577f'), st = k.mat('#c98f5a', { weight: 1.4 }), fl = k.mat('#ffffff'), w = k.mat('#dba765'), w2 = k.mat('#b57f45'), g = k.group([0, 0, -0.85]);
  g.add(k.tube(0.06, 0.06, 2.35, st, [0, 0, 0], 10), k.ball(0.11, rim, [0, 2.36, 0]));
  const u = k.lathe([[1.2, 0], [1.16, 0.06], [0.6, 0.5], [0.03, 0.78]], (x, y, z) => { const t = mod((Math.atan2(z, x) / PI) * 5, 2); return y < 0.09 ? rim : abs(mod(t) - 0.5) > 0.46 ? rim : t < 1 ? a : mod(y * 5) < 0.4 && y < 0.45 ? b : c; }, [0, 1.5, 0], 60); g.add(u);
  g.add(k.lathe([[0.55, 0], [0.7, 0.5], [0.74, 0.56], [0.6, 0.54]], (x, y, z) => (mod(y * 6) < 0.25 || mod(Math.atan2(z, x) * 3 + floor(y * 6) * 0.5) < 0.16 ? w2 : w), [0, 0, 0.05], 40)); for (const [x, y, z, r] of [[0, 0.62, 0.15, 0.36], [-0.38, 0.6, -0.05, 0.28], [0.38, 0.6, 0, 0.3], [0, 0.78, -0.12, 0.3]] as const) g.add(k.ball(r, fl, [x, y, z], [1, 0.85, 1]));
  return g;
}, canvas: [84, 90], cy: 1.2 };
M.hummeln = { build(k) {
  const a = k.mat('#ffd05a'), b = k.mat('#d9953a'), d = k.mat('#4a2f2f'), wood = k.mat('#b5763f'), g = k.group([0, 0, -0.85]);
  g.add(k.box(1.6, 0.14, 1.2, wood, [0, 0.24, 0])); for (const x of [-0.6, 0.6]) for (const z of [-0.4, 0.4]) g.add(k.tube(0.07, 0.07, 0.24, wood, [x, 0, z], 9));
  g.add(k.lathe([[0.7, 0], [0.8, 0.12], [0.83, 0.4], [0.75, 0.8], [0.55, 1.15], [0.28, 1.38], [0.02, 1.44]], (x, y, z) => (mod(y * 5) < 0.28 || (mod(Math.atan2(z, x) * 4 + floor(y * 5) * 0.4) < 0.1) ? b : a), [0, 0.3, 0], 48), k.torus(0.12, 0.05, b, [0, 1.8, 0]));
  g.add(k.ball(0.22, d, [0, 0.72, 0.76], [1, 1, 0.35]), k.torus(0.22, 0.05, wood, [0, 0.72, 0.8]));
  const p = k.mat('#ffffff', { weight: 1.5 }), h = k.mat('#ff9d3c', { weight: 1.6 }); for (const [x, y, z, r] of [[-0.55, 1.12, 0.5, 0.2], [0.62, 0.95, 0.5, 0.18], [0.2, 1.55, 0.42, 0.17]] as const) { const f = bloom(k, p, h, r, 6); f.position.set(x, y, z); f.rotation.set(-0.5, x * 0.8, 0); g.add(f); }
  return g;
}, canvas: [80, 88], cy: 1.1 };
M.gaertner = { build(k) {
  const t = k.mat('#d97f52'), t2 = k.mat('#b55f3f'), so = k.mat('#6b4436'), gr = k.mat('#5fae4a'), g2 = k.mat('#97d861'), g = k.group([0, 0, -0.85]);
  g.add(k.lathe([[0.55, 0], [0.6, 0.04], [0.78, 0.92], [0.92, 0.94], [0.95, 1.24], [0.8, 1.26], [0.76, 1.1]], (_x, y) => (y > 0.92 ? (y < 0.98 ? t2 : t) : abs(y - 0.6) < 0.03 ? t2 : t), [0, 0, 0], 48), k.tube(0.78, 0.78, 0.05, so, [0, 1.12, 0]));
  for (const [x, z, h, r, l] of [[0, 0, 0.95, 0, 0.34], [-0.4, 0.15, 0.6, 0.55, 0.28], [0.42, 0.1, 0.65, -0.55, 0.3], [0.1, -0.35, 0.8, 0.15, 0.3]] as const) { const lf = leaf(k, r ? gr : g2, h, l); lf.position.set(x, 1.12, z); lf.rotation.set(0.15, 0, r); g.add(lf); }
  const f = bloom(k, k.mat('#ff8fae', { weight: 1.3 }), k.mat('#ffe27a', { weight: 1.6 }), 0.3, 6); f.position.set(0, 2.05, 0.15); f.rotation.x = -0.35; g.add(f, door(k, 0, 0.72, 0.5, 0.74, '#7cc452', '#8a4a36'));
  const can = k.mat('#6db0c9'); g.add(k.tube(0.19, 0.17, 0.28, can, [0.95, 0, 0.5], 14), turn(k.tube(0.045, 0.045, 0.34, can, [1.08, 0.1, 0.52], 8), 0, 0, -0.9));
  return g;
}, canvas: [80, 100], cy: 1.2 };
M.vogelscheuche = { canvas: [56, 64], cy: 0.8, build(k) { const w = k.mat('#a8683f'), s = k.mat('#ffd76e'), c = k.mat('#5b8fd8'), h = k.mat('#e4573f'), e = k.mat('#2b1d33', { flat: true, weight: 4 }); return k.group([0, 0, 0], k.tube(0.05, 0.05, 1.1, w, [0, 0, 0], 9), turn(k.tube(0.045, 0.045, 1.1, w, [0.55, 0.78, 0], 9), 0, 0, PI / 2), k.sdf(S.melt(0.08, S.box(0, 0.68, 0, 0.2, 0.22, 0.13, 0.08), S.limb([-0.38, 0.78, 0], [0.38, 0.78, 0], 0.1)), c, [[-0.6, 0.3, -0.3], [0.6, 1, 0.3]], 0.04), k.ball(0.24, s, [0, 1.16, 0]), k.lathe([[0.4, 0], [0.38, 0.05], [0.2, 0.08], [0.16, 0.3], [0.02, 0.34]], h, [0, 1.3, 0]), k.ball(0.045, e, [-0.09, 1.16, 0.22]), k.ball(0.045, e, [0.09, 1.16, 0.22])); } };

/* ------------------------------------------------ workshops */
M.spitzer = { build(k) {
  const m = k.mat('#6cc0a4'), m2 = k.mat('#4a967f'), bl = k.mat('#dfe6f2'), sc = k.mat('#8b93ad', { weight: 1.6 }), y = k.mat('#ffc83c'), y2 = k.mat('#e8a02c'), cu = k.mat('#ecc48e'), cr = k.mat('#e8705f'), g = k.group([0, 0, -0.85]);
  g.add(k.sdf(S.cut(S.cut(S.box(-0.15, 0.52, 0, 0.72, 0.52, 0.62, 0.08), S.egg(-0.95, 0.5, 0.7, 0.28, 0.34, 0.4)), S.box(0.75, 1.15, 0, 0.4, 0.4, 1, 0.05)), (x, _y, z) => (abs(mod(x * 5) - 0.5) > 0.36 && z > 0.5 ? m2 : m), [[-1, -0.05, -0.8], [0.7, 1.15, 0.8]], 0.05));
  g.add(turn(k.box(0.95, 0.05, 0.42, bl, [-0.18, 1.07, 0.08]), 0, 0.25, 0), k.ball(0.09, sc, [-0.18, 1.12, 0.08], [1, 0.5, 1]));
  const pen = k.group([0.5, 0.62, -0.12]); const body = turn(k.tube(0.24, 0.24, 1.1, (_x, _y, z) => (z > 0.08 ? y : y2), [0.0, 0, 0], 6), 0, 0, -PI / 2); pen.add(body, turn(k.tube(0.24, 0.24, 0.16, bl, [1.08, 0, 0], 14), 0, 0, -PI / 2), turn(k.tube(0.23, 0.2, 0.22, cr, [1.24, 0, 0], 14), 0, 0, -PI / 2)); pen.rotation.z = 0.32; pen.scale.setScalar(0.82); g.add(pen);
  for (const [x, z, r] of [[-0.95, 0.62, 0.22], [-0.65, 0.84, 0.17]] as const) { const c = k.torus(r, 0.06, (a, b) => (Math.hypot(a, b) > r ? cr : cu), [x, r, z]); c.rotation.set(0.2, 0.5, 0); g.add(c); }
  g.add(door(k, 0.1, 0.62, 0.46, 0.7, '#fff0d8', '#3a7a6a'), pane(k, -0.45, 0.62, 0.62, 0.14));
  return g;
}, canvas: [90, 84], cy: 1 };
M.muehle = { frames: 8, fps: 10, canvas: [84, 104], cy: 1.5, build(k) {
  const co = k.mat('#dba574'), c2 = k.mat('#bd8255'), st = k.mat('#fff2e4', { weight: 1.3 }), cols = ['#ff7f9d', '#ffd45a', '#6fc3e8', '#8fd062'].map((c) => k.mat(c)), back = ['#d9587a', '#dda53a', '#4a9cc4', '#6aae45'].map((c) => k.mat(c)), g = k.group([0, 0, -0.85]);
  g.add(k.lathe([[0.72, 0], [0.75, 0.05], [0.68, 1.2], [0.62, 1.26], [0.02, 1.28]], (x, y, z) => (sin(x * 9 + z * 4) * sin(y * 11 + z * 7) > 0.6 ? c2 : co), [0, 0, 0], 40), k.tube(0.06, 0.06, 1.35, st, [0, 1.2, 0.2], 10), door(k, 0, 0.68, 0.5, 0.8, '#5f9ed6'), pane(k, 0.42, 0.88, 0.56, 0.13));
  const sack = k.mat('#fff6e4'); g.add(k.sdf(S.melt(0.08, S.egg(-0.82, 0.22, 0.5, 0.24, 0.26, 0.2), S.ball(-0.82, 0.5, 0.5, 0.08)), sack, [[-1.2, -0.05, 0.2], [-0.5, 0.65, 0.8]], 0.04));
  const hub = k.group([0, 2.38, 0.36]); for (let i = 0; i < 4; i++) { const w = k.group([0, 0, 0], k.cookie([[0, 0], [0.12, 0.92], [0.78, 0.55]], 0.03, cols[i], [0, 0, 0], 0.01), k.cookie([[0, 0], [0.12, 0.92], [-0.06, 0.5]], 0.05, back[i], [0, 0, 0.05], 0.01)); w.rotation.z = (i * PI) / 2; hub.add(w); } hub.add(k.ball(0.13, k.mat('#fff2e4', { weight: 1.5 }), [0, 0, 0.1])); g.add(hub);
  return { root: g, pose: ({ t }) => { hub.rotation.z = -t * (PI / 2); } };
} };
M.toaster = { frames: 8, fps: 8, canvas: [84, 96], cy: 1.2, build(k) {
  const m = k.mat('#7fd0c0'), m2 = k.mat('#54a897'), ch = k.mat('#e6ecf6'), sl = k.mat('#4a3a4c'), tb = k.mat('#e8a860'), tc = k.mat('#b06f3a'), red = k.mat('#ea5a4f', { weight: 1.4 }), glow = k.mat(['#d95f2a', '#ff8a3a', '#ffb45a', '#ffd98a', '#fff0c0'], { glow: 1 }), g = k.group([0, 0, -0.85]);
  g.add(k.sdf(S.box(0, 0.62, 0, 0.95, 0.52, 0.56, 0.26), (_x, y) => (y < 0.22 ? ch : y > 1.08 ? ch : y < 0.28 ? m2 : m), [[-1.1, 0, -0.7], [1.1, 1.3, 0.7]], 0.045), k.box(1.7, 0.12, 0.9, sl, [0, 0.07, 0])); for (const z of [-0.2, 0.2]) g.add(k.box(1.3, 0.05, 0.2, glow, [0, 1.13, z]));
  const toast = (z: number) => k.group([0, 0.85, z], k.sdf(S.melt(0.06, S.box(0, 0.18, 0, 0.42, 0.3, 0.06, 0.05), S.egg(-0.18, 0.5, 0, 0.27, 0.16, 0.07), S.egg(0.18, 0.5, 0, 0.27, 0.16, 0.07)), (x, y) => (abs(x) > 0.36 || y > 0.56 || y < -0.06 ? tc : tb), [[-0.6, -0.25, -0.2], [0.6, 0.8, 0.2]], 0.04)), a = toast(-0.2), b = toast(0.2), lever = k.box(0.12, 0.14, 0.24, red, [1.0, 0.8, 0]); g.add(a, b, lever, door(k, -0.28, 0.56, 0.46, 0.74, '#ffcf4a', '#3f8a7c'), pane(k, 0.42, 0.68, 0.56, 0.17));
  return { root: g, pose: ({ frame }) => { const y = [-0.42, -0.42, -0.4, -0.42, 0.75, 1.0, 0.55, 0.05][frame]; a.position.y = 0.85 + y; b.position.y = 0.85 + (frame === 5 ? 0.8 : y); lever.position.y = frame < 4 ? 0.5 : 0.86; } };
} };
M.spule = { build(k) {
  const w = k.mat('#e8bd80'), w2 = k.mat('#c08f54'), y1 = k.mat('#a87fd8'), y2 = k.mat('#8560b8'), nd = k.mat('#dfe6f2', { weight: 1.5 }), g = k.group([0, 0, -0.85]);
  g.add(k.lathe([[0.82, 0], [0.86, 0.06], [0.84, 0.24], [0.62, 0.32]], (_x, y) => (y < 0.06 ? w2 : w)), k.lathe([[0.66, 0.24], [0.74, 0.34], [0.74, 1.18], [0.66, 1.28]], (x, y, z) => (mod(y * 9 + Math.atan2(z, x) * 0.3) < 0.34 ? y2 : y1), [0, 0, 0], 40), k.lathe([[0.62, 1.24], [0.84, 1.32], [0.86, 1.48], [0.8, 1.54], [0.2, 1.54], [0.17, 1.44], [0.01, 1.44]], (_x, y) => (y < 1.34 ? w2 : w), [0, 0, 0], 40));
  g.add(k.sdf(S.limb([-0.95, 0.35, 0.35], [0.85, 1.95, -0.2], 0.03, 0.055), nd, [[-1.1, 0.2, -0.4], [1.1, 2.1, 0.5]], 0.04), k.sdf(S.limb([0.62, 0.36, 0.42], [0.95, 0.04, 0.75], 0.045), y1, [[0.4, -0.05, 0.2], [1.15, 0.5, 0.95]], 0.04), door(k, 0, 0.72, 0.5, 0.82, '#ffd76e'), pane(k, 0.42, 0.95, 0.58, 0.14));
  g.add(k.ball(0.2, k.mat('#ff9dbd'), [-0.78, 0.2, 0.68]));
  return g;
}, canvas: [84, 90], cy: 1.1 };
M.strick = { build(k) {
  const a = k.mat('#f0718f'), b = k.mat('#d14f74'), w = k.mat('#fff2e4'), w2 = k.mat('#ffd9c4'), g = k.group([0, 0, -0.85]);
  const knit = (x: number, y: number, z: number) => { const u = mod(Math.atan2(z, x) * 3.6), v = mod(y * 6 + abs(u - 0.5)); return v < 0.24 ? b : abs(mod(y * 1.45) - 0.45) < 0.09 ? w : a; };
  g.add(k.lathe([[0.92, 0.42], [0.95, 0.7], [0.86, 1.15], [0.6, 1.55], [0.2, 1.78], [0.01, 1.8]], knit, [0, 0, 0], 60), k.lathe([[0.86, 0], [0.98, 0.06], [1.02, 0.28], [0.98, 0.5], [0.9, 0.52]], (x, _y, z) => (mod(Math.atan2(z, x) * 5) < 0.3 ? w2 : w), [0, 0, 0], 60));
  const r = seeded(3); for (let i = 0; i < 14; i++) { const t = r() * 6.3, u = r() * 3; g.add(k.ball(0.17, i % 3 ? w : w2, [cos(t) * sin(u) * 0.2, 1.98 + cos(u) * 0.17, sin(t) * sin(u) * 0.2])); }
  g.add(door(k, 0, 0.95, 0.52, 0.86, '#5f9ed6', '#8a4a5a'), pane(k, 0.5, 0.92, 0.74, 0.15), pane(k, -0.5, 0.92, 0.74, 0.15));
  return g;
}, canvas: [84, 94], cy: 1.2 };
M.teestube = { build(k) {
  const w = k.mat('#fff6ec'), p = k.mat('#f59ab4'), gold = k.mat('#ffcf5a'), tea = k.mat('#c9843c', { glow: 0.1 }), lab = k.mat('#8fd062'), g = k.group([-0.08, 0, -0.85]);
  g.add(k.lathe([[0.02, 0], [0.7, 0.02], [1.02, 0.14], [1.04, 0.2], [0.7, 0.12], [0.02, 0.1]], (x, y, z) => (Math.hypot(x, z) > 0.94 ? gold : y > 0 && mod(Math.atan2(z, x) * 1.6) < 0.4 && Math.hypot(x, z) > 0.75 ? p : w), [0, 0, 0], 48));
  g.add(k.lathe([[0.42, 0.1], [0.5, 0.16], [0.78, 0.6], [0.88, 1.22], [0.92, 1.3], [0.82, 1.3], [0.78, 1.1]], (x, y, z) => { const a = mod(Math.atan2(x, z) * 1.9 + 0.5) - 0.5, v = y - 0.88; return y > 1.22 ? gold : Math.hypot(a * 0.5, v) < 0.07 ? gold : Math.hypot(a * 0.5, v) < 0.19 ? p : w; }, [0, 0, 0], 48), k.tube(0.78, 0.78, 0.04, tea, [0, 1.17, 0]));
  const h = k.torus(0.3, 0.075, w, [0.98, 0.75, 0]); h.scale.y = 1.15; g.add(h, door(k, 0, 0.72, 0.5, 0.86, '#8fd062', '#a8683f'));
  g.add(k.sdf(S.limb([-0.4, 1.25, 0.6], [-0.66, 0.62, 0.72], 0.025), k.mat('#fffaf0', { weight: 2 }), [[-0.9, 0.5, 0.4], [-0.2, 1.4, 0.9]], 0.03), k.box(0.26, 0.28, 0.04, lab, [-0.66, 0.52, 0.76]));
  return g;
}, canvas: [90, 84], cy: 1 };
M.glas = { build(k) {
  const jam = k.mat(['#8a1f3f', '#c02f4f', '#e44a5f', '#ff8a8f', '#ffd0cc'], { glow: 0.12 }), rim = k.mat('#d9eef6'), lid = k.mat('#ffffff'), l2 = k.mat('#ea5a5a'), lab = k.mat('#fff2d4'), g = k.group([0, 0, -0.85]);
  g.add(k.sdf(S.melt(0.12, S.box(0, 0.62, 0, 0.8, 0.6, 0.66, 0.24), S.box(0, 1.24, 0, 0.6, 0.12, 0.52, 0.1)), (x, y, z) => (y < 0.1 || y > 1.16 ? rim : x < -0.52 && x > -0.62 && z > 0.3 && y > 0.4 ? rim : jam), [[-1, -0.05, -0.8], [1, 1.45, 0.8]], 0.05));
  g.add(k.lathe([[0.95, 0], [0.86, 0.16], [0.72, 0.2], [0.7, 0.36], [0.02, 0.44]], (x, _y, z) => (mod(x * 2.4) < 0.5 !== mod(z * 2.4) < 0.5 ? l2 : lid), [0, 1.22, 0], 60), k.torus(0.72, 0.045, k.mat('#ffcf5a'), [0, 1.42, 0]));
  (g.children.at(-1) as THREE.Object3D).rotation.x = PI / 2;
  g.add(k.box(0.6, 0.5, 0.05, lab, [0.42, 0.72, 0.65]), berry(k, 0.17, [0.42, 0.74, 0.72]), door(k, -0.32, 0.66, 0.46, 0.78, '#ffd76e'));
  return g;
}, canvas: [84, 88], cy: 1.1 };
M.kerzler = { frames: 4, fps: 6, canvas: [84, 100], cy: 1.3, build(k) {
  const wax = k.mat('#fff0c8'), w2 = k.mat('#ecd094'), ho = k.mat('#c98a4a'), h2 = k.mat('#9a5f38'), wick = k.mat('#4a3a3c', { weight: 1.5 }), fl = k.mat(GLOW, { glow: 1, soft: true }), fo = k.mat(['#f07a2a', '#ff9a3a', '#ffb84a', '#ffd070', '#ffe9a0'], { glow: 1, soft: true }), g = k.group([0, 0, -0.85]);
  g.add(k.lathe([[0.02, 0], [0.9, 0.02], [1.02, 0.18], [0.96, 0.24], [0.7, 0.14], [0.02, 0.14]], (_x, y) => (y < 0.06 ? h2 : ho), [0, 0, 0], 48)); const hd = k.torus(0.22, 0.06, ho, [1.08, 0.22, 0]); g.add(hd);
  g.add(k.sdf(S.melt(0.1, S.limb([0, 0.2, 0], [0, 1.12, 0], 0.62, 0.6), S.limb([-0.5, 1.4, 0.3], [-0.54, 0.75, 0.36], 0.13, 0.15), S.limb([0.44, 1.4, 0.38], [0.48, 1.0, 0.44], 0.12, 0.14), S.limb([0.55, 1.4, -0.1], [0.66, 0.6, -0.1], 0.12, 0.14)), (_x, y) => (y > 1.5 ? w2 : wax), [[-0.95, 0.05, -0.8], [0.95, 1.85, 0.8]], 0.05), k.tube(0.04, 0.04, 0.24, wick, [0, 1.68, 0], 8));
  const flame = k.group([0, 1.95, 0], k.sdf(S.melt(0.1, S.ball(0, 0.12, 0, 0.19), S.limb([0, 0.15, 0], [0, 0.52, 0], 0.12, 0.02)), fo, [[-0.3, -0.15, -0.3], [0.3, 0.65, 0.3]], 0.03), k.ball(0.12, fl, [0, 0.1, 0.12], [0.9, 1.3, 0.7])); g.add(flame, door(k, 0, 0.58, 0.48, 0.8, '#e8799f'), pane(k, 0.36, 0.72, 0.5, 0.12));
  return { root: g, pose: ({ a }) => { flame.scale.set(1 + sin(a) * 0.08, 1 + cos(a) * 0.12, 1); flame.rotation.z = sin(a + 1) * 0.1; } };
} };
M.papierer = { build(k) {
  const a = k.mat('#ffffff'), b = k.mat('#dfe8f5'), ink = k.mat('#a9b8d4'), g = k.group([0, 0, -0.85]);
  const fold = (pts: V[], m: Parameters<Kit['geo']>[1]) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); return k.geo(q, m); };
  const line = (_x: number, y: number) => (mod(y * 9) < 0.22 ? ink : a); const strip = (p: V, q: V, r: V, s: V, m: Parameters<Kit['geo']>[1]) => { const o = k.group(), n = 14; for (let i = 0; i < n; i++) { const L = (u: V, v: V, t: number): V => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t, u[2] + (v[2] - u[2]) * t], c = L(p, s, i / n), d = L(q, r, i / n), e = L(q, r, (i + 1) / n), f = L(p, s, (i + 1) / n); o.add(fold([c, d, e, c, e, f], m)); } return o; };
  g.add(strip([-0.62, 0, 0.35], [0.62, 0, 0.35], [1.12, 0.72, 0.62], [-1.12, 0.72, 0.62], line), strip([-0.62, 0, -0.35], [0.62, 0, -0.35], [1.12, 0.72, -0.62], [-1.12, 0.72, -0.62], b), strip([-0.62, 0, -0.35], [-0.62, 0, 0.35], [-1.12, 0.72, 0.62], [-1.12, 0.72, -0.62], b), strip([0.62, 0, 0.35], [0.62, 0, -0.35], [1.12, 0.72, -0.62], [1.12, 0.72, 0.62], a), k.box(1.9, 0.05, 1.05, b, [0, 0.5, 0]));
  for (const s of [1, -1]) g.add(fold([[-0.62, 0.45, 0.32 * s], [0.62, 0.45, 0.32 * s], [0, 1.75, 0]], s > 0 ? a : b)); g.add(fold([[0.62, 0.45, 0.32], [0.62, 0.45, -0.32], [0, 1.75, 0]], b), fold([[-0.62, 0.45, 0.32], [-0.62, 0.45, -0.32], [0, 1.75, 0]], b));
  g.add(flag(k, 0, 1.68, 0, '#ea5a4f', 0.55)); const d = door(k, 0, 0.42, 0.44, 0.72, '#5f9ed6'); d.position.y = 0.0; d.position.z = 0.56; g.add(d, pane(k, 0.62, 0.42, 0.55, 0.13), pane(k, -0.62, 0.42, 0.55, 0.13));
  return g;
}, canvas: [84, 88], cy: 1.1 };
M.tinte = { build(k) {
  const gl = k.mat(['#1f2f6a', '#2f4a9a', '#4468c4', '#7f9fe8', '#dbe6ff']), cap = k.mat('#ffcf5a'), lab = k.mat('#fff2d4'), ink = k.mat('#3a2f5a', { weight: 1.6 }), fe = k.mat('#ffffff'), f2 = k.mat('#c4d8f0'), g = k.group([0, 0, -0.85]);
  g.add(k.sdf(S.melt(0.1, S.box(0, 0.52, 0, 0.85, 0.52, 0.66, 0.16), S.box(0, 1.1, 0, 0.36, 0.2, 0.36, 0.08)), gl, [[-1, -0.05, -0.8], [1, 1.4, 0.8]], 0.05), k.lathe([[0.42, 0], [0.45, 0.1], [0.3, 0.14]], cap, [0, 1.22, 0], 30));
  g.add(k.box(0.56, 0.42, 0.05, lab, [0.4, 0.6, 0.65]), k.box(0.36, 0.05, 0.04, ink, [0.4, 0.68, 0.69]), k.box(0.26, 0.05, 0.04, ink, [0.36, 0.54, 0.69]));
  const q = k.group([0.02, 1.25, 0], k.tube(0.04, 0.03, 1.2, fe, [0, 0, 0], 8), k.cookie([[0, 0.3], [0.26, 0.6], [0.3, 1.0], [0.1, 1.45], [-0.08, 1.2], [-0.2, 0.75]], 0.04, (x, y) => (mod((y + abs(x)) * 6) < 0.2 ? f2 : fe), [0, 0, 0], 0.02)); q.rotation.set(0, 0, -0.42); g.add(q, door(k, -0.34, 0.66, 0.46, 0.78, '#e8565f', '#26356f'));
  return g;
}, canvas: [84, 100], cy: 1.2 };

/* ------------------------------------------------ joy */
M.spieluhr = { frames: 8, fps: 8, canvas: [84, 100], cy: 1.3, build(k) {
  const w = k.mat('#a5527a'), w2 = k.mat('#7d3a62'), gold = k.mat('#ffcf5a', { weight: 1.2 }), vel = k.mat('#ffd0dc'), mir = k.mat('#d9f0fa'), fur = k.mat('#fff2e0'), tu = k.mat('#ff8fae'), e = k.mat('#2b1d33', { flat: true, weight: 4 }), g = k.group([0, 0, -0.85]);
  g.add(box(k, 1.8, 0.75, 1.25, (x, y, z) => (abs(abs(x) - 0.86) < 0.07 || abs(abs(y) - 0.34) < 0.05 ? gold : z > 0.6 && Math.hypot(mod(x * 1.7 + 0.5) - 0.5, y * 1.6) < 0.2 ? gold : w), [0, 0.4, 0]), k.box(1.6, 0.06, 1.05, vel, [0, 0.78, 0]));
  const lid = k.group([0, 0.78, -0.62], box(k, 1.8, 1.05, 0.14, (x, y, z) => (z > 0 && abs(x) < 0.7 && abs(y) < 0.38 ? mir : abs(abs(x) - 0.86) < 0.07 || abs(abs(y) - 0.48) < 0.06 ? gold : w2), [0, 0.52, 0])); lid.rotation.x = -0.22; g.add(lid);
  const d = k.group([0, 0.8, 0], k.tube(0.28, 0.24, 0.08, gold), k.lathe([[0.4, 0], [0.38, 0.05], [0.12, 0.2]], tu, [0, 0.22, 0]), k.sdf(S.melt(0.1, S.egg(0, 0.52, 0, 0.24, 0.28, 0.22), S.ball(-0.15, 0.78, 0, 0.08), S.ball(0.15, 0.78, 0, 0.08), S.limb([0.18, 0.55, 0], [0.12, 0.98, 0], 0.05)), fur, [[-0.4, 0.15, -0.35], [0.4, 1.15, 0.35]], 0.04), k.ball(0.05, e, [-0.09, 0.56, 0.21]), k.ball(0.05, e, [0.09, 0.56, 0.21])); g.add(d);
  const cr = k.group([0.95, 0.42, 0.1], turn(k.tube(0.05, 0.05, 0.2, gold, [0.2, 0, 0], 8), 0, 0, PI / 2), k.box(0.07, 0.36, 0.07, gold, [0.2, 0.16, 0]), k.ball(0.1, k.mat('#ea5a4f'), [0.26, 0.34, 0])); g.add(cr);
  return { root: g, pose: ({ a }) => { d.rotation.y = a; cr.rotation.x = -a; d.position.y = 0.8 + abs(sin(a)) * 0.03; } };
} };
M.badetasse = { build(k) {
  const w = k.mat('#8fd0ec'), w2 = k.mat('#ffffff'), gold = k.mat('#ffcf5a'), fo = k.mat(['#b8cdea', '#dbe8f8', '#f4faff', '#ffffff', '#ffffff']), du = k.mat('#ffd84a'), or = k.mat('#f58a3c', { weight: 2 }), e = k.mat('#2b1d33', { flat: true, weight: 4 }), g = k.group([-0.05, 0, -0.85]);
  g.add(k.lathe([[0.55, 0], [0.62, 0.05], [0.78, 0.28], [0.96, 0.8], [1.0, 0.88], [0.88, 0.9], [0.84, 0.7]], (x, y, z) => (y > 0.82 ? gold : mod(Math.atan2(z, x) * 1.6 + 0.2) < 0.5 && y > 0.3 && y < 0.72 ? w2 : w), [0, 0, 0], 48)); const h = k.torus(0.24, 0.07, w, [1.04, 0.5, 0]); g.add(h);
  const r = seeded(8); for (let i = 0; i < 22; i++) { const a = r() * 6.3, d = Math.sqrt(r()) * 0.72; g.add(k.ball(0.17 + r() * 0.13, fo, [cos(a) * d, 0.88 + (0.75 - d) * 0.35 * r(), sin(a) * d])); }
  g.add(k.sdf(S.melt(0.05, S.egg(0.42, 1.1, 0.35, 0.18, 0.12, 0.14), S.ball(0.34, 1.28, 0.38, 0.11)), du, [[0.1, 0.9, 0.1], [0.75, 1.5, 0.65]], 0.035), k.ball(0.05, or, [0.24, 1.27, 0.44], [1.4, 0.7, 0.8]), k.ball(0.03, e, [0.33, 1.32, 0.48]));
  const wd = k.mat('#b5763f'); for (let i = 0; i < 3; i++) g.add(k.box(0.42, 0.07, 0.18, wd, [-0.5, 0.12 + i * 0.22, 0.92 - i * 0.12])); g.add(k.box(0.06, 0.62, 0.06, wd, [-0.7, 0.3, 0.86]), k.box(0.06, 0.62, 0.06, wd, [-0.3, 0.3, 0.86]));
  return g;
}, canvas: [84, 80], cy: 0.9 };
M.buecherei = { canvas: [104, 100], cy: 1.3, build(k) {
  const co = k.mat('#c0504f'), c2 = k.mat('#963a42'), pg = k.mat('#fff4dc'), p2 = k.mat('#e0cba4'), gold = k.mat('#ffcf5a', { weight: 1.2 }), g = k.group([0, 0, -0.9]);
  // An open book, spine up, makes the best roof.
  for (const s of [-1, 1]) { const c = box(k, 1.72, 0.12, 1.75, (x, _y, z) => (abs(abs(z) - 0.74) < 0.05 && abs(x) < 0.76 ? gold : abs(abs(x) - 0.72) < 0.05 && abs(z) < 0.76 ? gold : co), [0.62 * s, 1.62, 0]); c.rotation.z = -0.92 * s; const i = box(k, 1.5, 0.2, 1.55, (_x, y) => (mod(y * 16) < 0.4 ? p2 : pg), [0.52 * s, 1.52, 0]); i.rotation.z = -0.92 * s; g.add(c, i); }
  g.add(turn(k.tube(0.12, 0.12, 1.75, c2, [0, 2.28, -0.87], 12), PI / 2), k.cookie([[-1.05, 0], [1.05, 0], [1.05, 0.9], [0, 2.15], [-1.05, 0.9]], 1.35, pg, [0, 0, 0], 0));
  g.add(door(k, 0, 0.7, 0.6, 1.0, '#5b8fd8'), pane(k, -0.62, 0.68, 0.7, 0.19), pane(k, 0.62, 0.68, 0.7, 0.19), pane(k, 0, 1.48, 0.7, 0.2), k.cookie([[-0.1, 0], [0.1, 0], [0.1, -0.7], [0, -0.58], [-0.1, -0.7]], 0.03, gold, [0.18, 2.24, 0.93], 0.01));
  for (const [x, w, c, y] of [[-1.2, 0.5, '#6fb552', 0.08], [-1.17, 0.44, '#5b8fd8', 0.23], [1.24, 0.46, '#e8a03c', 0.08]] as const) g.add(k.box(w, 0.14, 0.34, k.mat(c), [x, y, 0.75]), k.box(w - 0.06, 0.08, 0.3, pg, [x + 0.02, y, 0.79]));
  return g;
} };
M.post = { canvas: [84, 104], cy: 1.4, build(k) {
  const w = k.mat('#a8704a'), w2 = k.mat('#7d4f38'), y = k.mat('#ffc83c'), ink = k.mat('#4a3a4c', { weight: 1.5 }), pa = k.mat('#ecc48e'), st = k.mat('#ea5a4f', { weight: 1.3 }), roof = k.mat('#4f6fa8'), g = k.group([0, 0, -0.85]);
  g.add(k.sdf(S.melt(0.05, S.limb([-0.5, 0, -0.2], [-0.5, 2.1, -0.2], 0.1, 0.08), S.limb([-0.95, 2.05, -0.2], [0.3, 2.05, -0.2], 0.075)), (_x, q) => (mod(q * 3) < 0.12 ? w2 : w), [[-1.2, -0.1, -0.5], [0.5, 2.3, 0.1]], 0.05));
  g.add(k.sdf(S.melt(0.03, S.box(0.42, 0.62, 0, 0.48, 0.42, 0.42, 0.06), S.egg(0.42, 1.0, 0, 0.48, 0.34, 0.42)), (_x, q) => (q > 1.06 ? roof : y), [[-0.2, 0.1, -0.6], [1.05, 1.5, 0.6]], 0.045), k.box(0.5, 0.09, 0.05, ink, [0.42, 0.88, 0.43]), k.cookie([[-0.2, 0], [0.2, 0], [0.2, 0.26], [-0.2, 0.26]], 0.04, pa, [0.42, 0.42, 0.44], 0.01), k.cookie([[-0.17, 0.24], [0.17, 0.24], [0, 0.1]], 0.05, st, [0.42, 0.42, 0.47], 0));
  for (const x of [0.12, 0.72]) g.add(k.tube(0.07, 0.07, 0.25, w2, [x, 0, 0], 9)); for (const [x, yy, z, s, c] of [[-0.75, 0.2, 0.5, 0.4, '#ecc48e'], [-0.32, 0.15, 0.62, 0.3, '#d9a566'], [-0.7, 0.54, 0.46, 0.28, '#f4d9a8']] as const) g.add(k.box(s, s * 0.95, s, k.mat(c), [x, yy, z]), k.box(0.07, s, s + 0.02, st, [x, yy, z]));
  return g;
} };

/* ------------------------------------------------ wonders: frame 0 to 3 are the steps of building */
const steps = (parts: THREE.Object3D[][]) => ({ frame }: Pose) => parts.forEach((l, i) => l.forEach((o) => { o.visible = i <= frame; }));
M.leuchtturm = { frames: 4, fps: 1, canvas: [110, 190], cy: 2.9, build(k) {
  const y = k.mat('#ffc83c'), y2 = k.mat('#e09a2a'), bl = k.mat('#4a5a8a'), ch = k.mat('#dfe6f2'), lens = k.mat(GLOW, { glow: 1, soft: true }), red = k.mat('#ea5a4f', { weight: 1.3 }), g = k.group([0, 0, -1.4]);
  const a = [k.lathe([[1.3, 0], [1.3, 0.2], [1.05, 0.34]], k.mat('#b9b2c8')), k.lathe([[0.95, 0.2], [0.95, 0.5], [0.84, 0.6], [0.82, 1.9]], (_x, q) => (q < 0.52 ? bl : mod(q * 4) < 0.3 ? y2 : y), [0, 0, 0], 40), door(k, 0, 0.84, 0.62, 1.05, '#5f9ed6')], b = [k.lathe([[0.82, 1.9], [0.8, 3.3], [0.86, 3.4]], (_x, q) => (mod(q * 4) < 0.3 ? y2 : y), [0, 0, 0], 40), pane(k, 0, 2.05, 0.8, 0.2), pane(k, 0.3, 2.85, 0.75, 0.18), k.box(0.26, 0.5, 0.14, red, [-0.32, 2.55, 0.75])], c = [k.lathe([[0.86, 3.4], [0.9, 3.55], [1.25, 4.2], [1.28, 4.5], [1.12, 4.52]], (_x, q) => (q > 4.2 || q < 3.56 ? ch : bl), [0, 0, 0], 40)], d = [k.lathe([[1.14, 4.46], [0.7, 4.68], [0.02, 4.74]], lens, [0, 0, 0], 40), flag(k, 0, 4.7, 0, '#ea5a4f', 0.6)];
  g.add(...a, ...b, ...c, ...d); return { root: g, pose: steps([a, b, c, d]) };
} };
M.ballon = { frames: 4, fps: 1, canvas: [120, 180], cy: 2.7, build(k) {
  const r = k.mat(['#a82440', '#d63a50', '#f05a64', '#ff9a96', '#ffe0da']), ro = k.mat('#fff0d8', { weight: 1.8 }), s = k.mat('#c3cbdc'), s2 = k.mat('#97a2ba'), gold = k.mat('#ffcf5a'), wd = k.mat('#b5763f'), g = k.group([0, 0, -1.4]);
  const a = [k.box(2.3, 0.14, 1.7, wd, [0, 0.07, 0]), k.lathe([[0.5, 0.14], [0.68, 1.0], [0.74, 1.05], [0.72, 1.16], [0.6, 1.14]], (x, q, z) => (q > 1 ? gold : Math.hypot(mod(Math.atan2(z, x) * 3.4 + (floor(q * 6) % 2) * 0.5) - 0.5, mod(q * 6) - 0.5) < 0.25 ? s2 : s), [0, 0, 0], 40)], b = [-1, 1].flatMap((x) => [-1, 1].map((z) => k.sdf(S.limb([0.58 * x, 1.1, 0.4 * z], [0.3 * x, 2.3, 0.2 * z], 0.035), ro, [[-0.8, 0.9, -0.6], [0.8, 2.5, 0.6]], 0.04))), c = [k.sdf(S.melt(0.1, S.egg(0, 2.75, 0, 0.75, 0.65, 0.7), S.ball(0, 2.15, 0, 0.14)), r, [[-1, 1.9, -0.9], [1, 3.6, 0.9]], 0.06)], d = [k.sdf(S.melt(0.2, S.egg(0, 3.65, 0, 1.38, 1.55, 1.3), S.ball(0, 2.12, 0, 0.16)), (x, q, z) => (x < -0.6 && x > -0.86 && q > 3.8 && q < 4.6 && z > 0.3 ? ro : r), [[-1.6, 1.9, -1.5], [1.6, 5.4, 1.5]], 0.07), k.cookie(star(5, 0.42, 0.2), 0.08, gold, [0.2, 3.5, 1.28], 0.01)];
  g.add(...a, ...b, ...c, ...d); const st = steps([a, b, c, d]); return { root: g, pose: (p) => { st(p); for (const o of c) o.visible = p.frame === 2; } };
} };
M.lichterbaum = { frames: 4, fps: 1, canvas: [120, 170], cy: 2.4, build(k) {
  const gr = k.mat('#3f8f5a'), g2 = k.mat('#6fbf6a'), wd = k.mat('#8a5434'), pot = k.mat('#ea5a4f'), p2 = k.mat('#fff2e4'), fl = k.mat(GLOW, { glow: 1, weight: 2 }), wax = k.mat('#fff6e4'), gold = k.mat('#ffcf5a', { glow: 0.5, weight: 1.4 }), g = k.group([0, 0, -1.4]);
  const tier = (y: number, r: number, h: number) => k.lathe([[r * 0.35, 0.12], [r, 0], [r * 0.95, 0.1], [r * 0.45, h * 0.62], [r * 0.16, h]], (x, q, z) => (mod(Math.atan2(z, x) * 4 + q * 3) < 0.4 && q < h * 0.7 ? g2 : gr), [0, y, 0], 48);
  const a = [k.lathe([[0.6, 0], [0.78, 0.7], [0.82, 0.78], [0.6, 0.78]], (x, q, z) => (mod(Math.atan2(z, x) * 2.5 + q * 1.5) < 0.4 ? p2 : pot), [0, 0, 0], 40), k.tube(0.16, 0.13, 0.7, wd, [0, 0.6, 0]), tier(0.95, 1.5, 1.4)], b = [tier(1.85, 1.18, 1.25)], c = [tier(2.65, 0.85, 1.15)], d: THREE.Object3D[] = [k.cookie(star(5, 0.42, 0.18), 0.12, gold, [0, 4.1, 0.05], 0.03)];
  for (const [y, r, n, o] of [[1.02, 1.42, 9, 0], [1.92, 1.1, 7, 0.4], [2.72, 0.78, 5, 0.1]] as const) for (let i = 0; i < n; i++) { const t = (i / n) * PI * 2 + o, x = cos(t) * r, z = sin(t) * r; if (i % 2) d.push(k.tube(0.05, 0.05, 0.2, wax, [x, y + 0.05, z], 8), k.ball(0.075, fl, [x, y + 0.34, z], [0.9, 1.4, 0.9])); else { const bt = i % 4 ? k.ball(0.14, p2, [x, y - 0.08, z]) : button(k, 0.16, ['#ff8fae', '#6fc3e8', '#ffcf5a'][i % 3]); if (i % 4 === 0) { bt.position.set(x, y - 0.08, z); bt.rotation.y = PI / 2 - t; } d.push(bt); } }
  g.add(...a, ...b, ...c, ...d); return { root: g, pose: steps([a, b, c, d]) };
} };

/* ------------------------------------------------ pretty things */
const S1: [number, number] = [48, 56];
M.blumen = { canvas: S1, cy: 0.6, build(k) { const w = k.mat('#fff6ec'), b = k.mat('#6fc3e8'), gr = k.mat('#5fae4a'), hs = k.mat('#ffd84a', { weight: 1.6 }), g = k.group([0, 0, -0.4], k.lathe([[0.26, 0], [0.24, 0.05], [0.1, 0.16], [0.12, 0.24], [0.32, 0.42], [0.34, 0.6], [0.28, 0.6]], (_x, y) => (abs(y - 0.48) < 0.05 ? b : w)), k.ball(0.3, gr, [0, 0.62, 0], [1, 0.6, 1])); for (const [x, y, z, c, r] of [[-0.2, 0.84, 0.1, '#ff8fae', 0.18], [0.2, 0.8, 0.14, '#ffffff', 0.17], [0.02, 1.0, -0.08, '#ffb35a', 0.19]] as const) { const f = bloom(k, k.mat(c, { weight: 1.3 }), hs, r, 5); f.position.set(x, y, z); f.rotation.x = -0.45; g.add(f); } return g; } };
M.laterne = { canvas: S1, cy: 0.7, build(k) { const gl = k.mat(['#8a9a3a', '#c8d85a', '#eaf58a', '#fbffd0', '#ffffff'], { glow: 1, soft: true }), li = k.mat('#c98a52'), rim = k.mat('#dff0f6'), wd = k.mat('#a8683f'), c = k.mat('#ffd0a0'); return k.group([0, 0, -0.4], k.tube(0.24, 0.2, 0.42, wd, [0, 0, 0], 12), k.sdf(S.melt(0.05, S.box(0, 0.7, 0, 0.26, 0.28, 0.26, 0.14)), (x, y) => (y < 0.48 || y > 0.92 || x < -0.18 ? rim : gl), [[-0.4, 0.35, -0.4], [0.4, 1.05, 0.4]], 0.035), k.tube(0.22, 0.24, 0.12, li, [0, 0.96, 0], 16), k.torus(0.16, 0.03, c, [0, 1.12, 0])); } };
M.domino = { canvas: S1, cy: 0.4, build(k) { const w = k.mat('#fffaf0'), d = k.mat('#4a3a4c', { weight: 2.6 }), l = k.mat('#d9705a'), g = k.group([0, 0, -0.4], k.sdf(S.box(0, 0.36, 0, 0.46, 0.08, 0.24, 0.05), w, [[-0.6, 0.2, -0.4], [0.6, 0.5, 0.4]], 0.035), k.tube(0.08, 0.08, 0.3, l, [-0.32, 0, 0], 10), k.tube(0.08, 0.08, 0.3, l, [0.32, 0, 0], 10), k.box(0.03, 0.03, 0.36, d, [0, 0.45, 0])); for (const [x, z] of [[-0.32, -0.1], [-0.14, 0.1], [0.23, 0], [0.34, -0.12], [0.12, 0.12]]) g.add(k.ball(0.045, d, [x, 0.45, z], [1, 0.4, 1])); return g; } };
M.zwerg = { canvas: S1, cy: 0.7, build(k) { const w = k.mat('#f4e6cc'), w2 = k.mat('#cbb08a'), e = k.mat('#3a2546', { weight: 4, flat: true }); return k.group([0, 0, -0.4], k.lathe([[0.36, 0], [0.36, 0.1], [0.27, 0.16], [0.29, 0.22], [0.2, 0.32], [0.17, 0.42]], w), k.sdf(S.melt(0.1, S.limb([0, 0.4, -0.05], [-0.06, 0.95, -0.02], 0.2, 0.17), S.limb([-0.05, 1.0, 0], [0.24, 0.8, 0.02], 0.17, 0.12), S.limb([-0.1, 1.1, 0.06], [-0.12, 1.28, 0.06], 0.06, 0.03)), (x, y) => (x < -0.13 && y > 0.5 && mod(y * 6) < 0.45 ? w2 : w), [[-0.45, 0.2, -0.35], [0.5, 1.4, 0.35]], 0.035), k.ball(0.04, e, [0.02, 1.02, 0.17])); } };
M.kreisel = { frames: 6, fps: 10, canvas: S1, cy: 0.6, build(k) { const c = ['#ea5a5f', '#ffcf5a', '#6fc3e8'].map((q) => k.mat(q)), w = k.mat('#fff6ec'), st = k.mat('#dfe6f2'), t = k.group([0, 0.08, 0], k.lathe([[0.02, 0], [0.12, 0.08], [0.42, 0.38], [0.44, 0.48], [0.24, 0.66], [0.06, 0.72]], (x, y, z) => (abs(y - 0.45) < 0.05 ? w : c[floor(mod((Math.atan2(z, x) / PI) * 3 + y * 2, 3))]), [0, 0, 0], 48), k.tube(0.04, 0.04, 0.32, st, [0, 0.7, 0], 9), k.ball(0.09, c[0], [0, 1.04, 0])), g = k.group([0, 0, -0.4], t); return { root: g, pose: ({ a }) => { t.rotation.set(sin(a) * 0.12, a / 3 * 1, cos(a) * 0.12); } }; } };
M.murmeln = { canvas: [84, 84], cy: 0.9, build(k) { const s = k.mat('#c8c2d4'), s2 = k.mat('#a29bb5'), wa = k.mat(['#2f7fc0', '#4fa8e0', '#86d4f7', '#d9f6ff', '#ffffff'], { glow: 0.25 }), g = k.group([0, 0, -0.95], k.lathe([[0.95, 0], [1.0, 0.3], [0.9, 0.36], [0.78, 0.3]], (x, y, z) => (mod(Math.atan2(z, x) * 2.4) < 0.1 ? s2 : s), [0, 0, 0], 48), k.tube(0.82, 0.82, 0.04, wa, [0, 0.22, 0]), k.tube(0.16, 0.12, 0.6, s, [0, 0.2, 0]), k.lathe([[0.12, 0.7], [0.5, 0.86], [0.52, 0.94], [0.4, 0.9]], s, [0, 0, 0], 40), k.tube(0.42, 0.42, 0.03, wa, [0, 0.86, 0])); const ball = (r: number, c: string, d: string, at: V) => { const a = k.mat(c), b = k.mat(d), w = k.mat('#ffffff', { weight: 1.5 }); return k.group(at, k.ball(r, (x, y, z) => (abs(sin(x * 5 / r * 0.5 + y * 3 / r) * 0.4 - z / r + 0.3) < 0.22 ? b : a)), k.ball(r * 0.2, w, [-r * 0.45, r * 0.5, r * 0.68])); }; g.add(ball(0.3, '#8f6fe0', '#ffcf5a', [0, 1.16, 0]), ball(0.17, '#5fc3a0', '#ffffff', [-0.5, 0.34, 0.45]), ball(0.15, '#ff8a5a', '#ffe27a', [0.55, 0.34, 0.35])); return g; } };
M.ente = { canvas: [84, 84], cy: 1, build(k) { const y = k.mat('#ffd23c'), y2 = k.mat('#f5ae2a'), o = k.mat('#f5803a', { weight: 1.4 }), e = k.mat('#2b1d33', { flat: true, weight: 2 }), w = k.mat('#ffffff', { flat: true, weight: 4 }), g = k.group([0, 0, -0.9]); g.add(k.sdf(S.melt(0.2, S.egg(0, 0.55, 0, 0.98, 0.55, 0.72), S.limb([0.7, 0.7, 0], [1.02, 1.0, 0], 0.22, 0.08), S.ball(-0.42, 1.35, 0.08, 0.52)), y, [[-1.2, -0.1, -0.9], [1.3, 2, 0.9]], 0.055), k.sdf(S.melt(0.1, S.egg(0.2, 0.66, 0.66, 0.46, 0.26, 0.14), S.egg(0.5, 0.78, 0.62, 0.2, 0.14, 0.1)), y2, [[-0.4, 0.2, 0.4], [0.85, 1.1, 0.95]], 0.045), k.sdf(S.melt(0.05, S.egg(-0.72, 1.28, 0.44, 0.22, 0.07, 0.16), S.egg(-0.7, 1.2, 0.42, 0.17, 0.06, 0.13)), o, [[-1.05, 1, 0.15], [-0.4, 1.45, 0.75]], 0.035), k.ball(0.1, e, [-0.6, 1.5, 0.5], [0.8, 1.2, 0.5]), k.ball(0.035, w, [-0.63, 1.55, 0.56]), k.ball(0.1, e, [-0.16, 1.5, 0.55], [0.8, 1.2, 0.5]), k.ball(0.035, w, [-0.19, 1.55, 0.61]), k.ball(0.1, k.mat('#ff9d7a'), [-0.02, 1.32, 0.5], [1, 0.6, 0.4])); return g; } };

M.soldat = { canvas: S1, cy: 0.85, build(k) {
  const r = k.mat('#e2574f'), b = k.mat('#4a5a9a'), w = k.mat('#fff6ec'), sk = k.mat('#ffd9b5'), y = k.mat('#ffcf5a', { weight: 1.5 }), e = k.mat('#3a2546', { weight: 4, flat: true });
  return k.group([0, 0, -0.4], k.box(0.62, 0.1, 0.5, k.mat('#6fb552'), [0, 0.05, 0]), k.tube(0.1, 0.1, 0.3, w, [-0.12, 0.1, 0], 10), k.tube(0.1, 0.1, 0.3, w, [0.12, 0.1, 0], 10), k.lathe([[0.24, 0.34], [0.27, 0.42], [0.25, 0.8]], (_x, q) => (abs(q - 0.46) < 0.05 ? w : r)), k.ball(0.04, y, [0, 0.58, 0.26]), k.ball(0.04, y, [0, 0.7, 0.26]), k.tube(0.07, 0.07, 0.4, r, [-0.33, 0.4, 0], 9), k.tube(0.07, 0.07, 0.4, r, [0.33, 0.4, 0], 9), k.tube(0.21, 0.21, 0.26, sk, [0, 0.8, 0], 16), k.ball(0.045, e, [-0.09, 0.96, 0.2]), k.ball(0.045, e, [0.09, 0.96, 0.2]), k.box(0.2, 0.07, 0.05, w, [0, 0.85, 0.2]), k.tube(0.23, 0.25, 0.3, b, [0, 1.05, 0], 16), k.torus(0.23, 0.035, y, [0, 1.08, 0]), k.ball(0.07, r, [0, 1.38, 0.05]));
} };
M.drache = { frames: 4, fps: 4, canvas: [60, 92], cy: 1.35, build(k) {
  const a = ['#ea5a5f', '#ffcf5a', '#6fc3e8', '#8fd062'].map((q) => k.mat(q)), wd = k.mat('#a8683f', { weight: 1.5 }), li = k.mat('#fff6ec', { weight: 1.5 }), e = k.mat('#3a2546', { weight: 4, flat: true });
  const kite = k.group([0.1, 1.95, 0]), tri = (p: [number, number][], m: (typeof a)[number]) => k.cookie(p, 0.05, m, [0, 0, 0], 0.01); kite.add(tri([[0, 0], [0, 0.62], [-0.5, 0]], a[0]), tri([[0, 0], [0.5, 0], [0, 0.62]], a[1]), tri([[0, 0], [-0.5, 0], [0, -0.72]], a[2]), tri([[0, 0], [0, -0.72], [0.5, 0]], a[3]), k.ball(0.055, e, [-0.15, 0.1, 0.06]), k.ball(0.055, e, [0.15, 0.1, 0.06]));
  const tail = Array.from({ length: 4 }, (_, i) => k.ball(0.08, a[(i + 1) % 4], [0, 0, 0], [1.5, 0.7, 0.6])), string = k.sdf(S.limb([-0.22, 0.75, 0], [0.05, 1.35, 0], 0.03), li, [[-0.4, 0.6, -0.1], [0.3, 1.6, 0.1]], 0.03);
  const g = k.group([0, 0, -0.4], k.tube(0.05, 0.05, 0.75, wd, [-0.24, 0, 0], 8), k.lathe([[0.2, 0], [0.24, 0.08], [0.08, 0.16]], k.mat('#c8c2d4'), [-0.24, 0, 0]), string, kite, ...tail);
  return { root: g, pose: ({ a: q }) => { kite.rotation.z = -0.25 + sin(q) * 0.12; kite.position.y = 1.95 + sin(q + 1) * 0.06; tail.forEach((o, i) => o.position.set(0.02 + sin(q + i) * 0.1 + i * 0.13, 1.18 - i * 0.16, 0.02)); } };
} };
M.karussell = { frames: 8, fps: 7, canvas: [90, 104], cy: 1.35, build(k) {
  const r = k.mat('#ff8fae'), w = k.mat('#fff6ec'), gold = k.mat('#ffcf5a'), sil = k.mat('#c3cbdc'), s2 = k.mat('#97a2ba'), ba = k.mat('#8f6fe0'), fu = ['#ffb07a', '#8fd3c4', '#b98be0', '#f6e2c4'].map((q) => k.mat(q)), e = k.mat('#2b1d33', { flat: true, weight: 4 }), n = 4;
  const top = k.group([0, 1.75, 0], k.lathe([[0.02, 0.62], [0.35, 0.45], [1.08, 0.08], [1.1, -0.08], [1, -0.06]], (x, _y, z) => (floor(mod((Math.atan2(z, x) / PI) * 5, 2)) ? r : w), [0, 0, 0], 60), k.ball(0.13, gold, [0, 0.68, 0])), cups = Array.from({ length: n }, (_, i) => k.group([0, 0, 0], k.lathe([[0.2, 0], [0.24, 0.3], [0.27, 0.36], [0.2, 0.34]], (x, q, z) => (q > 0.29 ? gold : mod(Math.atan2(z, x) * 2 + q * 8) < 0.35 ? s2 : sil), [0, 0, 0], 24), k.ball(0.19, fu[i], [0, 0.42, 0]), k.ball(0.07, fu[i], [-0.12, 0.6, 0]), k.ball(0.07, fu[i], [0.12, 0.6, 0]), k.ball(0.035, e, [-0.07, 0.46, 0.17]), k.ball(0.035, e, [0.07, 0.46, 0.17]), k.tube(0.025, 0.025, 1.15, gold, [0, 0.35, -0.12], 7)));
  const g = k.group([0, 0, -0.9], k.lathe([[1.02, 0], [1.05, 0.14], [0.9, 0.2], [0.02, 0.2]], (_x, q) => (q > 0.16 ? w : ba), [0, 0, 0], 48), k.tube(0.13, 0.13, 1.6, gold, [0, 0.2, 0], 14), top, ...cups);
  return { root: g, pose: ({ a }) => { top.rotation.y = a / n; cups.forEach((c, i) => { const t = a / n + (i / n) * PI * 2; c.position.set(cos(t) * 0.72, 0.32 + sin(a + i * 2) * 0.08, sin(t) * 0.72); }); } };
} };
M.schneekugel = { frames: 6, fps: 5, canvas: [84, 90], cy: 1.05, build(k) {
  const ba = k.mat('#a5527a'), gold = k.mat('#ffcf5a'), sky = k.mat(['#4f86c0', '#74b0e0', '#a6d6f4', '#d6f0fc', '#ffffff'], { glow: 0.35 }), sn = k.mat('#ffffff'), win = k.mat(GLOW, { glow: 1, flat: true }), ro = k.mat('#e2574f'), wall = k.mat('#f2d3a4'), gr = k.mat('#3f8f5a'), fl = k.mat('#ffffff', { weight: 3, flat: true });
  const flakes = Array.from({ length: 9 }, () => k.ball(0.05, fl)), g = k.group([0, 0, -0.9], k.lathe([[0.86, 0], [0.88, 0.16], [0.72, 0.36], [0.66, 0.42], [0.02, 0.42]], (_x, q) => (abs(q - 0.12) < 0.05 ? gold : ba), [0, 0, 0], 48), k.sdf((x, y, z) => Math.max(Math.hypot(x, y - 1.12, z) - 0.84, z - 0.12), sky, [[-1, 0.2, -1], [1, 2.1, 0.3]], 0.05), k.torus(0.84, 0.035, k.mat('#eaf8ff'), [0, 1.12, 0.12]), k.ball(0.62, sn, [0, 0.42, 0.24], [1.05, 0.35, 0.7]));
  const house = (x: number, y: number, z: number, s: number) => k.group([x, y, z], k.box(0.36 * s, 0.3 * s, 0.3 * s, wall, [0, 0.15 * s, 0]), k.cookie([[-0.28 * s, 0.28 * s], [0.28 * s, 0.28 * s], [0, 0.58 * s]], 0.32 * s, ro, [0, 0, -0.02], 0.01), k.box(0.1 * s, 0.13 * s, 0.05, win, [0, 0.15 * s, 0.16 * s])); g.add(house(-0.22, 0.6, 0.35, 1.05), house(0.24, 0.62, 0.26, 0.85), k.lathe([[0.2, 0], [0.02, 0.5]], gr, [0.5, 0.58, 0.24], 12), k.lathe([[0.15, 0], [0.02, 0.4]], gr, [-0.56, 0.58, 0.22], 12), ...flakes);
  return { root: g, pose: ({ a }) => flakes.forEach((o, i) => { const u = mod(i * 0.37 - a / (PI * 2)), x = sin(i * 4.1) * 0.55; o.position.set(x, 0.75 + u * 0.95, 0.55); o.visible = Math.hypot(x, o.position.y - 1.12) < 0.72; }) };
} };
M.feuer = { frames: 6, fps: 9, canvas: [84, 84], cy: 0.8, build(k) {
  const st = k.mat('#b9b2c8'), s2 = k.mat('#958da8'), wd = k.mat('#e8c088'), rd = k.mat('#d9574f'), f = k.mat(['#d9402a', '#f0662a', '#ff943a', '#ffc05a', '#ffe08a'], { glow: 0.9, soft: true }), h = k.mat('#fff0a8', { flat: true, glow: 1 }), lo = k.mat('#a8704a'), l2 = k.mat('#ecc48e'), g = k.group([0, 0, -0.9]);
  for (let i = 0; i < 11; i++) { const t = (i / 11) * PI * 2; g.add(k.ball(0.17, i % 3 ? st : s2, [cos(t) * 0.68, 0.09, sin(t) * 0.62], [1.1, 0.8, 0.9])); }
  for (let i = 0; i < 6; i++) { const t = (i / 6) * PI * 2 + 0.3, x = cos(t), z = sin(t); g.add(k.sdf(S.limb([x * 0.45, 0.05, z * 0.42], [x * 0.06, 0.62, z * 0.06], 0.075), wd, [[Math.min(0, x * 0.45) - 0.15, -0.1, Math.min(0, z * 0.42) - 0.15], [Math.max(0, x * 0.45) + 0.15, 0.8, Math.max(0, z * 0.42) + 0.15]], 0.045), k.ball(0.11, rd, [x * 0.05, 0.66, z * 0.05])); }
  for (const [x, z] of [[-1.02, 0.35], [1.02, 0.35]]) { const o = turn(k.tube(0.14, 0.14, 0.5, (_a, q) => (q < 0.03 || q > 0.46 ? l2 : lo), [x, 0.14, z - 0.25], 12), PI / 2); g.add(o); }
  const flames = [[0, 0, 0.36, 1.15], [-0.22, 0.1, 0.25, 0.75], [0.23, 0.08, 0.26, 0.82]].map(([x, z, r, q]) => { const o = k.group([x, 0.28, z], k.sdf(S.melt(0.15, S.ball(0, 0.2, 0, r), S.limb([0, 0.3, 0], [0.04, q, 0], r * 0.7, 0.02)), f, [[-0.6, -0.3, -0.6], [0.6, q + 0.15, 0.6]], 0.05)); g.add(o); return o; }), hot = k.sdf(S.melt(0.1, S.ball(0, 0.2, 0, 0.17), S.limb([0, 0.25, 0], [0, 0.55, 0], 0.11, 0.02)), h, [[-0.3, -0.1, -0.3], [0.3, 0.7, 0.3]], 0.04, [0, 0.3, 0.32]); g.add(hot);
  return { root: g, pose: ({ a }) => { flames.forEach((o, i) => { o.scale.set(1 + sin(a * 2 + i) * 0.08, 1 + sin(a + i * 2.1) * 0.22, 1); o.rotation.z = sin(a + i * 1.7) * 0.14; }); hot.scale.y = 1 + sin(a * 2) * 0.2; } };
} };

export const MODELS = M;
/** Scaffold made of matchsticks: `w` tiles wide. */
export const site = (w: number) => (k: Kit) => {
  const a = k.mat('#f2d39a'), b = k.mat('#cf9f62'), r = k.mat('#ea5a4f', { weight: 1.4 }), pl = k.mat('#d9a566'), g = k.group([0, 0, -w * 0.42]), h = w === 1 ? 0.7 : 0.95 + w * 0.16, q = w / 2 - 0.16, d = w * 0.36;
  const stick = (p: V, e: V) => { g.add(k.sdf(S.limb(p, e, 0.055), a, [[Math.min(p[0], e[0]) - 0.15, Math.min(p[1], e[1]) - 0.15, Math.min(p[2], e[2]) - 0.15], [Math.max(p[0], e[0]) + 0.15, Math.max(p[1], e[1]) + 0.15, Math.max(p[2], e[2]) + 0.15]], 0.05), k.ball(0.1, r, e, [1, 1.2, 1])); };
  for (const x of [-q, q]) for (const z of [-d, d]) stick([x, 0, z], [x, h, z]); if (w > 1) { stick([-q, h * 0.6, d], [q, h * 0.72, d]); stick([-q, h * 0.72, -d], [q, h * 0.6, -d]); stick([-q * 0.9, 0.05, d], [q * 0.4, h * 0.85, d]); }
  g.add(k.box(w * 0.7, 0.08, w * 0.4, pl, [0, h * 0.42, 0]), k.box(w * 0.85, 0.06, w * 0.7, b, [0, 0.03, 0])); if (w > 1) g.add(k.box(0.36, 0.3, 0.32, pl, [0.3, 0.2, d * 0.5]), k.box(0.4, 0.1, 0.1, b, [-0.3, 0.12, d * 0.7]), k.box(0.4, 0.1, 0.1, b, [-0.26, 0.2, d * 0.66]));
  return g;
};
