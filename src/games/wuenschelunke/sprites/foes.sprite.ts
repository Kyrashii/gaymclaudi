import { S, THREE, sheet, type Kit, type Pose, type SheetDef } from '@sprites';
import { blob, cheeks, eyes } from './parts';

const { sin, cos, PI, abs, max } = Math;
type Build = (k: Kit) => { root: THREE.Object3D; pose: (p: Pose) => void };
const foe = (name: string, build: Build, clips: SheetDef['clips'] = { geh: { frames: 6, fps: 8 } }, o: Partial<SheetDef> = {}) => sheet({ name, scale: 17, canvas: 64, pitch: 8, centerY: 0.6, dirs: [40], contrast: 0.9, clips, build, ...o });
/** Foes are sour wishes: every one has a little sigh on its lips. */
const pout = (k: Kit, y: number, z: number, w = 0.05) => { const m = k.mat('#5a2f4a', { flat: true, weight: 3, soft: true }), g = k.group(); for (let i = -2; i <= 2; i++) g.add(k.ball(0.032, m, [i * w, y - i * i * 0.013, z])); return g; };

const tropf = foe('tropf', (k) => {
  const c = k.mat(['#2f6fa8', '#4797cc', '#6fc0e8', '#a5e2f7', '#ecfbff'], { glow: 0.15 }), b = k.group([0, 0, 0], k.sdf(S.melt(0.25, S.egg(0, 0.34, 0, 0.42, 0.34, 0.38), S.limb([0, 0.55, 0], [-0.04, 0.98, -0.08], 0.2, 0.03)), c, [[-0.6, -0.1, -0.55], [0.6, 1.15, 0.55]], 0.04), eyes(k, 0.16, 0.42, 0.34, 0.08), cheeks(k, 0.29, 0.28, 0.27), pout(k, 0.25, 0.37));
  return { root: k.group([0, 0, 0], b), pose: ({ clip, a }) => { const s = clip === 'luft' ? 1.2 : 1 + sin(a) * 0.09; b.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s)); } };
}, { geh: { frames: 6, fps: 8 }, luft: { frames: 1, fps: 1 } });

const assel = foe('assel', (k) => {
  const c = k.mat(['#4a4468', '#686290', '#8d88b4', '#b4b0d2', '#dcdaec']), d = k.mat('#6f6996'), skin = k.mat('#e5c7b4'), g = k.group([0, 0.32, 0]);
  g.add(k.sdf(S.egg(0, 0, 0, 0.38, 0.34, 0.54), (_x, y, z) => (y < -0.14 ? skin : ((z * 5.5) % 1 + 1) % 1 < 0.2 ? d : c), [[-0.5, -0.45, -0.65], [0.5, 0.45, 0.65]], 0.035));
  const face = k.group([0, -0.05, 0.47], k.ball(0.24, skin, [0, 0, 0], [1, 0.85, 0.7]), eyes(k, 0.12, 0.05, 0.16, 0.062)); g.add(face); const an = k.mat('#4a4468'); for (const s of [-1, 1]) face.add(k.tube(0.025, 0.02, 0.26, an, [0.1 * s, 0.14, 0.06]));
  const feet = Array.from({ length: 6 }, (_, i) => k.ball(0.075, skin, [(i % 2 ? 1 : -1) * 0.24, 0.06, -0.26 + Math.floor(i / 2) * 0.25])), ball = k.sdf(S.ball(0, 0, 0, 0.37), (_x, y, z) => ((Math.atan2(y, z) * 1.6) % 1 + 1) % 1 < 0.2 ? d : c, [[-0.45, -0.45, -0.45], [0.45, 0.45, 0.45]], 0.035, [0, 0.36, 0]);
  return { root: k.group([0, 0, 0], g, ball, ...feet), pose: ({ clip, a }) => { const r = clip === 'roll'; g.visible = !r; ball.visible = r; feet.forEach((f, i) => { f.visible = !r; f.position.y = 0.07 + max(0, sin(a + i * 1.9)) * 0.09; }); g.position.y = 0.33 + sin(a * 2) * 0.015; ball.rotation.x = a / 1.25 * 1.0; } };
}, { geh: { frames: 6, fps: 10 }, roll: { frames: 5, fps: 16 } });

const motte = foe('motte', (k) => {
  const c = k.mat('#efe0c8'), w = k.mat(['#8a5a86', '#b37fa6', '#d9a9c4', '#efcfdc', '#fff0f2'], { glow: 0.1 }), dot = k.mat('#6f4676', { weight: 1.5 }), g = k.group([0, 0.55, 0], blob(k, c, 0.27, 0.27, 0.26, 0), eyes(k, 0.12, 0.06, 0.22, 0.07), cheeks(k, 0.2, -0.05, 0.17, 0.05), pout(k, -0.07, 0.25, 0.03));
  for (let i = 0; i < 9; i++) g.add(k.ball(0.09, c, [cos(i * 0.7) * 0.2, 0.16 + (i % 3) * 0.03, sin(i * 0.7) * 0.15]));
  for (const s of [-1, 1]) { const a = k.tube(0.024, 0.018, 0.3, dot, [0.07 * s, 0.22, 0.06]); a.rotation.z = -s * 0.5; g.add(a, k.ball(0.05, dot, [0.21 * s, 0.48, 0.06])); }
  const wings = [-1, 1].map((s) => k.group([0.14 * s, 0.05, -0.12], k.sdf(S.melt(0.06, S.egg(0.32 * s, 0.13, 0, 0.32, 0.25, 0.05), S.egg(0.24 * s, -0.17, 0, 0.22, 0.18, 0.05)), (x, y) => (Math.hypot(abs(x) - 0.36, y - 0.13) < 0.1 ? dot : w), [[-0.75, -0.5, -0.12], [0.75, 0.5, 0.12]], 0.035)));
  g.add(...wings); return { root: k.group([0, 0, 0], g), pose: ({ a }) => { wings.forEach((m, i) => { m.rotation.y = (i ? 1 : -1) * (-0.2 + sin(a) * 0.95); }); g.position.y = 0.55 - sin(a) * 0.05; } };
}, { geh: { frames: 6, fps: 18 } });

const wicht = foe('wicht', (k) => {
  const c = k.mat(['#a8434e', '#cf5b5d', '#ec8478', '#f8b09a', '#ffdcc4']), ring = k.mat('#c4545c'), leaf = k.mat('#6fb35c'), leaf2 = k.mat('#9ed675'), soil = k.mat('#6d4a40'), g = k.group();
  g.add(k.sdf(S.melt(0.1, S.egg(0, 0.5, 0, 0.36, 0.42, 0.34), S.egg(0, 0.2, 0, 0.24, 0.3, 0.22)), (_x, y) => (abs(y - 0.24) < 0.025 || abs(y - 0.72) < 0.022 ? ring : c), [[-0.5, -0.2, -0.5], [0.5, 1.05, 0.5]], 0.035), eyes(k, 0.15, 0.6, 0.3, 0.075), cheeks(k, 0.26, 0.46, 0.24)); const m = k.ball(0.1, k.mat('#5a2f4a', { flat: true, weight: 2.5 }), [0, 0.42, 0.33], [1, 0.9, 0.5]); g.add(m);
  const top = k.group([0, 0.88, 0]); for (const [r, h] of [[0.75, 0.42], [0, 0.55], [-0.75, 0.42], [0.35, 0.5], [-0.35, 0.5]]) { const l = k.group([0, 0, 0], k.ball(0.11, r ? leaf : leaf2, [0, h * 0.6, 0], [0.8, h * 4.6, 0.5])); l.rotation.z = r; top.add(l); } g.add(top);
  const dirt = k.group([0, 0, 0]); for (let i = 0; i < 7; i++) dirt.add(k.ball(0.1 + (i % 3) * 0.03, soil, [cos(i * 0.9) * 0.34, 0.04, sin(i * 0.9) * 0.24]));
  return { root: k.group([0, 0, 0], g, dirt), pose: ({ clip, a, t }) => { const y = clip === 'unten' ? -0.92 : clip === 'hoch' ? -0.92 + 0.92 * Math.min(1, t * 1.8) : 0; g.position.y = y; top.rotation.z = sin(a) * 0.14; m.scale.setScalar(clip === 'spuck' ? 0.14 : 0.06); g.scale.y = clip === 'spuck' ? 1 + sin(a) * 0.05 : 1; dirt.visible = true; for (const o of g.children) o.visible = true; if (clip === 'unten') { g.children.forEach((o) => { o.visible = o === top; }); } } };
}, { unten: { frames: 4, fps: 4 }, hoch: { frames: 5, fps: 10, loop: false }, spuck: { frames: 6, fps: 8 } });

const pilz = foe('pilz', (k) => {
  const cap = k.mat(['#8d3a3f', '#c04f45', '#e8745a', '#f8a27c', '#ffd2ae']), dot = k.mat('#fff2d8', { weight: 1.3 }), stem = k.mat('#ffe9cc'), g = k.group();
  g.add(k.sdf(S.melt(0.08, S.egg(0, 0.32, 0, 0.3, 0.32, 0.28), S.egg(-0.14, 0.05, 0.05, 0.13, 0.09, 0.17), S.egg(0.14, 0.05, 0.05, 0.13, 0.09, 0.17)), stem, [[-0.5, -0.1, -0.5], [0.5, 0.75, 0.5]], 0.035), eyes(k, 0.13, 0.38, 0.26, 0.075), cheeks(k, 0.22, 0.26, 0.2, 0.06), pout(k, 0.24, 0.28, 0.035));
  const hat = k.group([0, 0.52, 0], k.sdf(S.cut(S.egg(0, 0, 0, 0.62, 0.56, 0.58), S.box(0, -0.62, 0, 1, 0.55, 1)), (x, y, z) => ([[0, 0.5, 0.2, 0.17], [0.38, 0.22, 0.38, 0.15], [-0.35, 0.28, 0.35, 0.13], [-0.05, 0.16, 0.56, 0.1], [0.5, 0.25, -0.1, 0.14], [-0.52, 0.16, -0.1, 0.13]].some(([a, b, c, r]) => Math.hypot(x - a, y - b, z - c) < r) ? dot : y < -0.02 ? stem : cap), [[-0.75, -0.2, -0.7], [0.75, 0.7, 0.7]], 0.04)); g.add(hat);
  return { root: g, pose: ({ clip, a }) => { const air = clip === 'luft', s = air ? 1.12 : 1 + sin(a) * 0.05; g.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s)); hat.position.y = air ? 0.6 : 0.52 - sin(a) * 0.02; hat.rotation.z = sin(a) * 0.05; } };
}, { geh: { frames: 6, fps: 7 }, luft: { frames: 1, fps: 1 } });

const kaefer = foe('kaefer', (k) => {
  const c = k.mat('#2f8a93'), face = k.mat('#9fe6da'), gem = k.mat(['#5b2f9c', '#8a4fd0', '#bb83f0', '#dfbcff', '#ffffff'], { glow: 0.4 }), butt = k.mat('#ffc2cf'), g = k.group([0, 0.28, 0]);
  g.add(blob(k, (_x, _y, z) => (z < -0.34 ? butt : c), 0.38, 0.28, 0.5, 0), k.ball(0.27, face, [0, -0.02, 0.46]), eyes(k, 0.13, 0.05, 0.66, 0.07, { white: true })); const horn = k.tube(0.07, 0.015, 0.34, gem, [0, 0.14, 0.62], 6); horn.rotation.x = 0.5; g.add(horn);
  for (const [x, z, h, r, t] of [[0, 0.05, 0.5, 0.18, 0], [0.2, 0.2, 0.32, 0.13, -0.5], [-0.2, 0.18, 0.34, 0.13, 0.5], [0.16, -0.14, 0.3, 0.12, -0.4], [-0.15, -0.12, 0.32, 0.12, 0.4]]) { const m = k.group([x, 0.14, z], k.tube(r, r * 1.1, h * 0.6, gem, [0, 0, 0], 6), k.tube(r * 1.1, 0.01, h * 0.55, gem, [0, h * 0.6, 0], 6)); m.rotation.z = t; g.add(m); }
  const feet = Array.from({ length: 6 }, (_, i) => k.ball(0.07, c, [(i % 2 ? 1 : -1) * 0.3, 0.06, -0.24 + Math.floor(i / 2) * 0.26]));
  return { root: k.group([0, 0, 0], g, ...feet), pose: ({ clip, a }) => { const o = clip === 'wirr'; feet.forEach((f, i) => { f.position.y = o ? 0.72 + sin(a + i) * 0.08 : 0.06 + max(0, sin(a + i * 1.9)) * 0.09; }); g.rotation.z = o ? PI : 0; g.position.y = o ? 0.5 : 0.28 + sin(a * 2) * 0.012; } };
}, { geh: { frames: 6, fps: 10 }, wirr: { frames: 4, fps: 10 } });

const fleder = foe('fleder', (k) => {
  const c = k.mat(['#4f3f7a', '#6a58a0', '#8f7cc4', '#b7a6e2', '#dfd6f7']), w = k.mat('#ff9fb5'), ear = k.mat('#ffb9c6'), tooth = k.mat('#ffffff', { flat: true, weight: 3 }), g = k.group([0, 0.5, 0], blob(k, c, 0.3, 0.29, 0.27, 0), eyes(k, 0.13, 0.05, 0.24, 0.085), cheeks(k, 0.22, -0.07, 0.17, 0.05), k.ball(0.035, tooth, [0.05, -0.1, 0.26], [0.7, 1.2, 0.6]), k.ball(0.035, tooth, [-0.05, -0.1, 0.26], [0.7, 1.2, 0.6]));
  for (const s of [-1, 1]) { const e = k.tube(0.14, 0.02, 0.3, (_x, _y, z) => (z > 0.05 ? ear : c), [0.17 * s, 0.17, 0]); e.rotation.z = -0.35 * s; g.add(e); }
  const wings = [-1, 1].map((s) => k.group([0.2 * s, 0.05, -0.05], k.sdf(S.cut(S.egg(0.34 * s, 0, 0, 0.4, 0.27, 0.045), S.melt(0.02, S.ball(0.18 * s, -0.32, 0, 0.17), S.ball(0.48 * s, -0.3, 0, 0.17))), (x, y) => (y > 0.13 || abs(abs(x) - 0.33) < 0.03 ? c : w), [[-0.85, -0.35, -0.1], [0.85, 0.35, 0.1]], 0.035)));
  g.add(...wings); return { root: k.group([0, 0, 0], g), pose: ({ clip, a }) => { const h = clip === 'hang'; g.rotation.z = h ? PI : 0; g.position.y = h ? 0.42 + sin(a) * 0.01 : 0.5; wings.forEach((m, i) => { const s = i ? 1 : -1; m.rotation.y = h ? s * 1.9 : 0; m.rotation.z = h ? 0 : s * sin(a) * 0.75; m.scale.x = h ? 0.6 : 1; }); } };
}, { hang: { frames: 4, fps: 3 }, sturz: { frames: 6, fps: 16 } });

const schwamm = foe('schwamm', (k) => {
  const c = k.mat(['#b8862e', '#dda83f', '#f8cf5c', '#ffe58e', '#fff6cc']), hole = k.mat('#c08e35'), foam = k.mat('#f4fbff'), g = k.group();
  g.add(k.sdf(S.box(0, 0.44, 0, 0.42, 0.38, 0.28, 0.14), (x, y, z) => (sin(x * 15 + 1) * sin(y * 14) * sin(z * 13 + 1) > 0.42 ? hole : c), [[-0.55, -0.05, -0.4], [0.55, 0.95, 0.4]], 0.035), eyes(k, 0.16, 0.54, 0.28, 0.08), cheeks(k, 0.29, 0.38, 0.26), k.sdf(S.melt(0.05, S.ball(-0.24, 0.84, 0, 0.17), S.ball(0, 0.9, 0.02, 0.2), S.ball(0.24, 0.84, 0, 0.16)), foam, [[-0.55, 0.55, -0.3], [0.55, 1.2, 0.35]], 0.04)); const o = k.ball(0.08, k.mat('#5a2f4a', { flat: true, weight: 2.6 }), [0, 0.34, 0.29], [1, 1, 0.4]); g.add(o);
  return { root: g, pose: ({ clip, a, t }) => { const b = clip === 'blas', s = b ? 0.9 + t * 0.2 : 1 + sin(a) * 0.05; g.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s)); o.scale.setScalar(b ? 0.12 : 0.055); } };
}, { geh: { frames: 6, fps: 7 }, blas: { frames: 4, fps: 8 } });

export const duck = (k: Kit, hat = false) => {
  const c = k.mat(['#d99a1c', '#f5bd2e', '#ffdc4e', '#ffee8f', '#fffbd2']), bill = k.mat('#ff8a3c'), g = k.group();
  g.add(k.sdf(S.melt(0.12, S.egg(0, 0.28, -0.05, 0.4, 0.3, 0.52), S.limb([0, 0.34, -0.4], [0, 0.6, -0.68], 0.17, 0.05), S.ball(0, 0.76, 0.24, 0.33)), c, [[-0.6, -0.1, -0.9], [0.6, 1.2, 0.7]], 0.04), k.sdf(S.melt(0.03, S.egg(0, 0.72, 0.6, 0.17, 0.05, 0.16), S.egg(0, 0.65, 0.56, 0.13, 0.04, 0.12)), bill, [[-0.3, 0.5, 0.3], [0.3, 0.9, 0.85]], 0.03), eyes(k, 0.16, 0.86, 0.5, 0.078));
  for (const s of [-1, 1]) { const w = k.ball(0.25, c, [0.37 * s, 0.34, -0.1], [0.35, 0.7, 1.1]); w.rotation.x = 0.3; g.add(w); }
  if (hat) { const n = k.mat('#2f4a8f'), gold = k.mat('#ffd45a', { weight: 1.6 }); g.add(k.sdf(S.egg(0, 1.08, 0.2, 0.42, 0.13, 0.2), n, [[-0.55, 0.85, -0.1], [0.55, 1.3, 0.5]], 0.035), k.ball(0.09, gold, [0, 1.1, 0.4], [1, 1, 0.5]), k.ball(0.07, gold, [0.38, 1.04, 0.24]), k.ball(0.07, gold, [-0.38, 1.04, 0.24])); }
  return g;
};
const ente = foe('ente', (k) => { const g = duck(k), brow = k.mat('#8a5414', { flat: true, weight: 3 }), b = k.group(); for (const s of [-1, 1]) { const m = k.box(0.15, 0.045, 0.05, brow, [0.16 * s, 1.0, 0.5]); m.rotation.z = 0.45 * s; b.add(m); } g.add(b); g.scale.setScalar(0.86); return { root: g, pose: ({ clip, a }) => { g.rotation.z = sin(a) * 0.08; b.visible = clip === 'zisch'; g.rotation.x = clip === 'zisch' ? -0.12 : 0; } }; }, { geh: { frames: 6, fps: 6 }, zisch: { frames: 4, fps: 14 } });

const ventil = foe('ventil', (k) => {
  const cu = k.mat(['#7a3a2c', '#a9583b', '#d98a56', '#f3b683', '#ffe0ba']), red = k.mat('#e24b4b'), dark = k.mat('#3a2a3a'), g = k.group();
  g.add(k.lathe([[0.36, 0], [0.38, 0.06], [0.3, 0.1], [0.27, 0.2], [0.27, 0.62], [0.36, 0.68], [0.36, 0.78], [0.2, 0.86], [0.02, 0.88]], cu)); const noz = k.group([0, 0.46, 0.24], k.tube(0.13, 0.19, 0.3, cu), k.tube(0.13, 0.13, 0.02, dark, [0, 0.29, 0])); noz.rotation.x = PI / 2; g.add(noz, eyes(k, 0.16, 0.62, 0.3, 0.07, { white: true }));
  const wheel = k.group([0, 0.98, 0], k.torus(0.24, 0.055, red), k.box(0.46, 0.05, 0.05, red), k.box(0.05, 0.46, 0.05, red)); wheel.rotation.x = PI / 2; g.add(wheel, k.tube(0.05, 0.05, 0.16, cu, [0, 0.86, 0]));
  return { root: g, pose: ({ clip, a, t }) => { wheel.rotation.z = clip === 'druck' ? a : sin(a) * 0.1; const s = clip === 'druck' ? 1.02 + t * 0.1 : 1; g.scale.set(s, 2 - s, s); } };
}, { geh: { frames: 6, fps: 6 }, druck: { frames: 4, fps: 14 } });

const zahnrad = foe('zahnrad', (k) => {
  const m = k.mat(['#6a4a1e', '#9a702a', '#cf9f42', '#efcb72', '#fff0b8']), hub = k.mat('#8b93ad'), g = k.group([0, 0.55, 0]), w = k.group(), pts: [number, number][] = [];
  for (let i = 0; i < 9; i++) for (const [q, r] of [[0.05, 0.42], [0.2, 0.55], [0.5, 0.55], [0.65, 0.42]]) { const a = ((i + q) / 9) * PI * 2; pts.push([cos(a) * r, sin(a) * r]); }
  w.add(k.cookie(pts, 0.2, m)); g.add(w, k.ball(0.3, hub, [0, 0, 0.1], [1, 1, 0.4]), eyes(k, 0.11, 0.05, 0.24, 0.07), pout(k, -0.09, 0.22, 0.035)); g.rotation.y = -0.5;
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { w.rotation.z = -a / 9 * 3; } };
}, { geh: { frames: 6, fps: 14 } });

const irrlicht = foe('irrlicht', (k) => {
  const f = k.mat(['#1f8f9f', '#35bfc0', '#6fe8d4', '#b8fbe6', '#ffffff'], { glow: 1, soft: true }), g = k.group([0, 0.42, 0]), core = k.group([0, 0, 0], k.sdf(S.melt(0.2, S.ball(0, 0, 0, 0.32), S.limb([0, 0.15, 0], [0.05, 0.62, -0.1], 0.18, 0.03), S.limb([0.14, 0.1, 0], [0.26, 0.42, 0], 0.1, 0.02), S.limb([-0.14, 0.1, 0], [-0.24, 0.38, 0], 0.1, 0.02)), f, [[-0.5, -0.45, -0.45], [0.5, 0.8, 0.45]], 0.035));
  g.add(core, eyes(k, 0.12, 0.02, 0.3, 0.075, { iris: '#14525c' }), pout(k, -0.12, 0.3, 0.03)); return { root: k.group([0, 0, 0], g), pose: ({ a }) => { core.scale.set(1 + sin(a + 1) * 0.06, 1 + sin(a) * 0.14, 1); core.rotation.z = sin(a) * 0.08; } };
}, { geh: { frames: 8, fps: 11 } }, { outline: 'none' });

export const anglerfish = (k: Kit, big = false) => {
  const c = big ? k.mat(['#2b2a5e', '#40408a', '#5e62b8', '#8b93dc', '#c4cdf7']) : k.mat(['#22566b', '#2f7c8b', '#48a8aa', '#82d2c6', '#c8f3e2']), fin = k.mat(big ? '#e07fc0' : '#ff9f7a'), light = k.mat(['#e8a23c', '#ffc94f', '#ffe58a', '#fff6cc', '#ffffff'], { glow: 1, soft: true }), dark = k.mat('#2a1838', { flat: true }), tooth = k.mat('#fffbe8', { weight: 2.2 }), g = k.group([0, 0.5, 0]);
  g.add(k.sdf(S.egg(0, 0, 0, 0.4, 0.42, 0.5), c, [[-0.55, -0.55, -0.65], [0.55, 0.55, 0.65]], 0.04), k.ball(0.22, dark, [0, -0.17, 0.4], [1.25, 0.62, 0.5])); const jaw = k.group([0, -0.2, 0.3], k.ball(0.27, c, [0, -0.08, 0.1], [1.15, 0.4, 0.75])); for (let i = -2; i <= 2; i++) jaw.add(k.tube(0.04, 0.008, 0.12, tooth, [i * 0.1, 0, 0.27 - abs(i) * 0.03], 9)); g.add(jaw, eyes(k, 0.21, 0.15, 0.38, 0.085, { white: true }));
  const tail = k.group([0, 0, -0.45], k.sdf(S.melt(0.05, S.egg(0, 0.17, -0.2, 0.05, 0.24, 0.16), S.egg(0, -0.17, -0.2, 0.05, 0.22, 0.16)), fin, [[-0.15, -0.5, -0.45], [0.15, 0.5, 0.05]], 0.035)); g.add(tail); const fins = [-1, 1].map((s) => k.group([0.36 * s, -0.08, 0], k.ball(0.18, fin, [0.1 * s, 0, -0.08], [0.9, 0.35, 0.8]))); g.add(...fins, k.ball(0.2, fin, [0, 0.42, -0.12], [0.25, 0.7, 1]));
  const rod = k.group([0, 0.38, 0.1], k.sdf(S.melt(0.02, S.limb([0, 0, 0], [0, 0.34, 0.12], 0.032), S.limb([0, 0.34, 0.12], [0, 0.34, 0.44], 0.03)), c, [[-0.1, -0.1, -0.1], [0.1, 0.5, 0.6]], 0.025), k.ball(0.115, light, [0, 0.27, 0.5])); g.add(rod);
  return { g, pose: ({ clip, a }: { clip: string; a: number }) => { const b = clip === 'beiss' || clip === 'auf'; jaw.rotation.x = b ? 0.75 : 0.1 + sin(a) * 0.08; tail.rotation.y = sin(a) * 0.6; fins.forEach((f, i) => { f.rotation.z = (i ? 1 : -1) * (0.2 + sin(a) * 0.4); }); rod.rotation.x = sin(a) * 0.12; } };
};
const angler = foe('angler', (k) => { const { g, pose } = anglerfish(k); return { root: k.group([0, 0, 0], g), pose }; }, { geh: { frames: 6, fps: 7 }, beiss: { frames: 3, fps: 14 } });

const feder = foe('feder', (k) => {
  const c = k.mat(['#7f8fb8', '#a5b3d6', '#cfd9ee', '#eef3fc', '#ffffff']), wing = k.mat('#5b6796'), bill = k.mat('#ff7a4a'), g = k.group([0, 0.46, 0], blob(k, c, 0.31, 0.32, 0.31, 0), eyes(k, 0.14, 0.09, 0.27, 0.075)); const beak = k.tube(0.085, 0.01, 0.4, bill, [0, -0.02, 0.27]); beak.rotation.x = PI / 2 + 0.12; g.add(beak); for (const r of [-0.4, 0, 0.4]) { const t = k.tube(0.035, 0.01, 0.2, c, [0, 0.28, 0]); t.rotation.z = r; g.add(t); }
  const wings = [-1, 1].map((s) => k.group([0.25 * s, 0.05, -0.03], k.sdf(S.melt(0.04, S.egg(0.26 * s, 0, 0, 0.3, 0.07, 0.2), S.egg(0.45 * s, 0, -0.09, 0.16, 0.05, 0.14)), (x) => (abs(x) > 0.34 ? wing : c), [[-0.7, -0.15, -0.35], [0.7, 0.15, 0.3]], 0.035))); g.add(...wings, k.ball(0.14, wing, [0, -0.08, -0.34], [0.8, 0.4, 1.3])); const legs = [-1, 1].map((s) => k.tube(0.028, 0.028, 0.2, bill, [0.1 * s, -0.46, 0])); g.add(...legs);
  return { root: k.group([0, 0, 0], g), pose: ({ clip, a }) => { const d = clip === 'sturz'; g.rotation.x = d ? 0.6 : 0; wings.forEach((m, i) => { m.rotation.z = (i ? 1 : -1) * (d ? 1.1 : sin(a) * 0.8); }); } };
}, { geh: { frames: 6, fps: 16 }, sturz: { frames: 2, fps: 14 } });

export default [tropf, assel, motte, wicht, pilz, kaefer, fleder, schwamm, ente, ventil, zahnrad, irrlicht, angler, feder];
