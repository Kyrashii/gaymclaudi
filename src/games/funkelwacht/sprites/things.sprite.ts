import { S, THREE, seeded, sheet, star, type Kit, type Mat, type Rig } from '@sprites';
import { ICONS } from '../ui/icons';

const { sin, cos, abs, PI } = Math;
export const still = (name: string, build: (k: Kit) => THREE.Object3D, o: { scale?: number; canvas?: number | [number, number]; centerY?: number; dirs?: number[] } = {}) =>
  sheet({ name, scale: o.scale ?? 16, canvas: o.canvas ?? 80, pitch: 34, centerY: o.centerY ?? 1, dirs: o.dirs, build: (k) => ({ root: build(k) }) });
export const moving = (name: string, frames: number, fps: number, build: (k: Kit) => Rig, o: { scale?: number; canvas?: number; centerY?: number; dirs?: number[]; pitch?: number } = {}) =>
  sheet({ name, scale: o.scale ?? 14, canvas: o.canvas ?? 48, pitch: o.pitch ?? 34, centerY: o.centerY ?? 0, dirs: o.dirs, clips: { idle: { frames, fps } }, build });
const AROUND = Array.from({ length: 16 }, (_, i) => i * 22.5);

/* ------------------------------------------------ light and scenery */
const lantern = (lit: boolean) => sheet({
  name: lit ? 'laterne-an' : 'laterne-aus', scale: 17, canvas: 96, pitch: 32, centerY: 1.5, clips: { idle: { frames: lit ? 6 : 1, fps: 8 } },
  build(k) {
    const wood = k.mat('#7b5a55'), iron = k.mat('#5a5277'), stone = k.mat('#8d8aa8'), moss = k.mat('#6ea05e');
    const glass = lit ? k.mat(['#f08a3a', '#ffb347', '#ffd76e', '#fff0a8', '#ffffff'], { glow: 1, soft: true }) : k.mat('#6d7396', { glow: 0 });
    const g = k.group();
    g.add(k.sdf(S.melt(0.12, S.egg(0, 0.1, 0, 0.46, 0.2, 0.42), S.ball(0.3, 0.1, 0.2, 0.17), S.ball(-0.3, 0.08, 0.15, 0.18)), (x, y, z) => (y > 0.18 && x + z < 0.2 ? moss : stone), [[-0.7, -0.2, -0.6], [0.7, 0.5, 0.6]]), k.tube(0.12, 0.09, 2.2, wood, [0, 0.1, 0], 10));
    const arm = k.tube(0.06, 0.05, 0.62, wood, [0, 2.15, 0], 8); arm.rotation.z = -PI / 2; g.add(arm);
    const lamp = k.group([0.55, 2.1, 0]);
    lamp.add(k.ball(0.27, glass, [0, -0.42, 0], [1, 1.1, 1]), k.tube(0.3, 0.06, 0.2, iron, [0, -0.2, 0], 12), k.tube(0.16, 0.2, 0.08, iron, [0, -0.76, 0], 12));
    for (let i = 0; i < 4; i++) lamp.add(k.sdf(S.limb([cos(i * PI / 2 + 0.6) * 0.26, -0.7, sin(i * PI / 2 + 0.6) * 0.26], [cos(i * PI / 2 + 0.6) * 0.26, -0.2, sin(i * PI / 2 + 0.6) * 0.26], 0.035), iron, [[-0.4, -0.85, -0.4], [0.4, 0, 0.4]], 0.04));
    g.add(lamp);
    return { root: g, pose: ({ a }) => { lamp.rotation.z = lit ? sin(a) * 0.12 : 0; } };
  },
});

const leafBall = (k: Kit, n: number, seed: number, leaf: Mat, light: Mat, spread: [number, number, number], r: [number, number]) => {
  const rnd = seeded(seed), g = k.group();
  const parts = Array.from({ length: n }, () => { const a = rnd() * PI * 2, y = rnd() * 2 - 1, q = Math.sqrt(1 - y * y); return S.ball(cos(a) * q * spread[0], y * spread[1], sin(a) * q * spread[2], r[0] + rnd() * (r[1] - r[0])); });
  const R = Math.max(...spread) + r[1] + 0.15;
  g.add(k.sdf(S.melt(0.1, S.egg(0, 0, 0, spread[0], spread[1], spread[2]), ...parts), (x, y, z) => (sin(x * 9 + seed) * sin(y * 11) * sin(z * 9 + 1) > 0.42 ? light : leaf), [[-R, -R, -R], [R, R, R]], 0.07));
  return g;
};
const tree = (name: string, seed: number, leaf: string, light: string, bark: string, size = 1) => still(name, (k) => {
  const b = k.mat(bark), l = k.mat(leaf), h = k.mat(light);
  const crown = leafBall(k, 9, seed, l, h, [0.75 * size, 0.6 * size, 0.7 * size], [0.38, 0.55]); crown.position.y = 1.85 * size;
  return k.group([0, 0, 0], k.sdf(S.melt(0.15, S.limb([0, 0, 0], [0.05, 1.5 * size, 0], 0.26, 0.16), S.limb([0, 0.05, 0], [0.36, -0.02, 0.2], 0.14, 0.07), S.limb([0, 0.05, 0], [-0.38, -0.02, 0.1], 0.14, 0.07)), b, [[-0.7, -0.2, -0.5], [0.7, 1.8, 0.5]], 0.06), crown);
}, { canvas: 110, centerY: 1.5 });
export const pine = (name: string, leaf: string, snow: string | null, h = 1) => still(name, (k) => {
  const l = k.mat(leaf), s = snow ? k.mat(snow) : l, g = k.group([0, 0, 0], k.tube(0.17, 0.14, 0.6, k.mat('#6b4b52'), [0, 0, 0], 10));
  for (let i = 0; i < 4; i++) {
    const r = (0.92 - i * 0.2) * h, y = (0.42 + i * 0.52) * h;
    g.add(k.lathe([[r * 0.7, 0], [r, 0.04], [r * 0.93, 0.13], [r * 0.45, 0.5 * h], [0.02, 0.86 * h]], (x, yy, z) => (yy > 0.26 * h + sin(Math.atan2(z, x) * 5 + i) * 0.1 ? s : l), [0, y, 0], 40));
  }
  return g;
}, { canvas: 110, centerY: 1.4 });
export const bush = (name: string, leaf: string, light: string, berry?: string) => still(name, (k) => {
  const l = k.mat(leaf), h = k.mat(light), g = leafBall(k, 7, 5, l, h, [0.5, 0.28, 0.36], [0.2, 0.3]); g.position.y = 0.36;
  if (berry) { const b = k.mat(berry, { weight: 2 }); for (const [x, y, z] of [[0.34, 0.36, 0.2], [-0.12, 0.46, 0.22], [-0.44, 0.26, 0.18], [0.1, 0.18, 0.55]]) g.add(k.ball(0.075, b, [x, y, z])); }
  return g;
}, { canvas: 48, centerY: 0.3 });
export const rock = (name: string, color: string, top: string) => still(name, (k) => {
  const c = k.mat(color), t = k.mat(top);
  return k.sdf(S.melt(0.08, S.box(0, 0.2, 0, 0.42, 0.3, 0.32, 0.16), S.box(0.36, 0.1, 0.12, 0.22, 0.18, 0.2, 0.1), S.box(-0.3, 0.12, 0.18, 0.2, 0.15, 0.16, 0.08)), (_x, y) => (y > 0.42 ? t : c), [[-0.8, -0.2, -0.6], [0.8, 0.75, 0.6]]);
}, { canvas: 48, centerY: 0.3 });
export const tuft = (name: string, color: string, tip: string, bloom?: string) => still(name, (k) => {
  const c = k.mat(color), t = k.mat(tip), g = k.group();
  for (const [x, z, h, r] of [[-0.16, 0, 0.34, 0.4], [0, 0.05, 0.5, 0], [0.16, 0, 0.36, -0.4], [0.07, -0.1, 0.42, -0.15]]) { const b = k.tube(0.07, 0.01, h, (_x, y) => (y > h * 0.6 ? t : c), [x, 0, z], 9); b.rotation.z = r; g.add(b); }
  if (bloom) { const p = k.mat(bloom, { weight: 2 }), y = k.mat('#ffe08a', { weight: 3 }), f = k.group([0.02, 0.55, 0.08]); for (let i = 0; i < 5; i++) f.add(k.ball(0.09, p, [cos(i * 1.257) * 0.12, sin(i * 1.257) * 0.12, 0])); f.add(k.ball(0.07, y, [0, 0, 0.06])); g.add(f); }
  return g;
}, { canvas: 32, centerY: 0.3 });
const shrooms = still('leuchtpilz', (k) => {
  const cap = k.mat(['#2b7f95', '#3fb3b5', '#6fe3cf', '#b5fbe4', '#ffffff'], { glow: 0.75 }), stem = k.mat('#d9ecd9', { glow: 0.2 }), g = k.group();
  for (const [x, z, h, r] of [[0, 0, 0.5, 0.3], [0.32, 0.14, 0.28, 0.2], [-0.28, 0.12, 0.22, 0.17]]) g.add(k.tube(r * 0.35, r * 0.28, h, stem, [x, 0, z], 10), k.lathe([[r * 0.8, 0], [r, 0.03], [r * 0.8, r * 0.6], [0.01, r * 0.95]], cap, [x, h, z]));
  return g;
}, { canvas: 48, centerY: 0.35 });
const stump = still('stumpf', (k) => {
  const bark = k.mat('#6f5058'), ring = k.mat('#d3a877'), inner = k.mat('#b58658');
  return k.group([0, 0, 0], k.sdf(S.melt(0.12, S.limb([0, 0, 0], [0, 0.3, 0], 0.4, 0.36), S.ball(0.4, 0, 0.15, 0.16), S.ball(-0.38, 0, 0.2, 0.15)), bark, [[-0.7, -0.2, -0.6], [0.7, 0.72, 0.6]]), k.tube(0.36, 0.36, 0.08, (x, _y, z) => (Math.abs(Math.hypot(x, z) - 0.2) < 0.05 ? inner : ring), [0, 0.6, 0], 24));
}, { canvas: 48, centerY: 0.35 });
const reeds = still('schilf', (k) => {
  const c = k.mat('#5f8f6b'), head = k.mat('#a9694c'), g = k.group();
  for (const [x, z, h, r] of [[-0.2, 0, 1.0, 0.12], [0.02, 0.1, 1.3, -0.03], [0.22, 0, 0.9, -0.14], [0.1, -0.15, 1.1, 0.05]]) { const s = k.group([x, 0, z], k.tube(0.05, 0.03, h, c), k.sdf(S.limb([0, h - 0.18, 0], [0, h + 0.1, 0], 0.09), head, [[-0.15, h - 0.4, -0.15], [0.15, h + 0.3, 0.15]], 0.04)); s.rotation.z = r; g.add(s); }
  return g;
}, { canvas: 56, centerY: 0.6 });
const crystal = still('kristall', (k) => {
  const c = k.mat(['#4a62b8', '#6f97e2', '#9fd0f7', '#d6f4ff', '#ffffff'], { glow: 0.45 }), g = k.group();
  for (const [x, z, h, r, t] of [[0, 0, 0.75, 0.22, 0.05], [0.28, 0.08, 0.5, 0.16, -0.45], [-0.25, 0.1, 0.42, 0.15, 0.45]]) { const m = k.group([x, 0, z], k.tube(r * 0.8, r, h, c, [0, 0, 0], 6), k.tube(r, 0.01, r * 1.4, c, [0, h, 0], 6)); m.rotation.z = t; g.add(m); }
  return g;
}, { canvas: 56, centerY: 0.5 });
const snowman = still('schneemann', (k) => {
  const s = k.mat('#e4f0fb'), coal = k.mat('#39325a', { weight: 3 }), nose = k.mat('#ef8a4a', { weight: 2 }), hat = k.mat('#584a7a'), band = k.mat('#e0556d', { weight: 1.5 }), g = k.group([0, 0, 0], k.ball(0.5, s, [0, 0.42, 0]), k.ball(0.38, s, [0, 1.05, 0]), k.ball(0.28, s, [0, 1.55, 0]));
  const n = k.tube(0.06, 0.01, 0.3, nose, [0, 1.55, 0.25], 9); n.rotation.x = PI / 2;
  g.add(n, k.ball(0.05, coal, [0.1, 1.65, 0.25]), k.ball(0.05, coal, [-0.1, 1.65, 0.25]), k.ball(0.05, coal, [0, 1.12, 0.38]), k.ball(0.05, coal, [0, 0.95, 0.38]), k.tube(0.34, 0.34, 0.05, hat, [0, 1.76, 0], 16), k.tube(0.22, 0.24, 0.32, (_x, y) => (y < 0.1 ? band : hat), [0, 1.78, 0], 16));
  return g;
}, { canvas: 72, centerY: 0.9 });
const chest = (open: boolean) => still(open ? 'truhe-offen' : 'truhe', (k) => {
  const wood = k.mat('#b9713f'), gold = k.mat('#ffd05a', { glow: 0.3, weight: 1.3 }), inside = k.mat('#fff0a8', { glow: 1, flat: true });
  const g = k.group([0, 0, 0], k.box(1, 0.5, 0.66, (x) => (Math.abs(x) > 0.4 ? gold : wood), [0, 0.25, 0]), k.ball(0.11, gold, [0, 0.46, 0.34]));
  const lid = k.group([0, 0.5, -0.33]), c = k.geo(new THREE.CylinderGeometry(0.33, 0.33, 1, 20, 8, false, 0, PI), (_x, y) => (Math.abs(y) > 0.4 ? gold : wood), [0, 0, 0.33]); c.rotation.z = PI / 2; lid.add(c); if (open) { lid.rotation.x = -1.2; g.add(k.box(0.8, 0.04, 0.5, inside, [0, 0.5, 0])); } g.add(lid);
  g.rotation.y = -0.25;
  return g;
}, { canvas: 48, centerY: 0.4, scale: 17 });

/* ------------------------------------------------ pickups */
const gem = (name: string, ramp: string[], r: number) => moving(name, 6, 9, (k) => {
  const m = k.mat(ramp, { glow: 0.8, soft: true }), g = k.group([0, 0.35, 0], k.cookie(star(4, r, r * 0.42), 0.12, m));
  return { root: k.group([0, 0, 0], g), pose: ({ t, a }) => { g.rotation.y = t * PI; g.position.y = 0.35 + sin(a) * 0.08; } };
}, { canvas: 32, centerY: 0.3 });
const heart = (k: Kit, m: Mat, s: number) => { const g = k.group([0, 0, 0], k.sdf(S.melt(0.08, S.limb([0, -0.42, 0], [0.24, 0.12, 0], 0.09, 0.27), S.limb([0, -0.42, 0], [-0.24, 0.12, 0], 0.09, 0.27)), m, [[-0.7, -0.65, -0.4], [0.7, 0.6, 0.4]])); g.scale.setScalar(s); return g; };
const pickupHeart = moving('herz', 4, 6, (k) => { const h = heart(k, k.mat('#ff6b81', { glow: 0.5 }), 0.8), g = k.group([0, 0.4, 0], h); return { root: g, pose: ({ a }) => { h.scale.setScalar(0.8 + sin(a) * 0.08); } }; }, { canvas: 32, centerY: 0.4 });
const magnetShape = (k: Kit) => {
  const red = k.mat('#ef5d6c', { glow: 0.3 }), tip = k.mat('#f2f4ff', { glow: 0.4, weight: 1.4 }), g = k.group();
  const c = k.geo(new THREE.TorusGeometry(0.32, 0.13, 10, 24, PI), red); g.add(c);
  for (const s of [-1, 1]) { const leg = k.tube(0.13, 0.13, 0.4, (_x, y) => (y < 0.18 ? tip : red), [0.32 * s, -0.4, 0], 12); g.add(leg); }
  return g;
};
const pickupMagnet = moving('magnet', 4, 6, (k) => { const m = magnetShape(k), g = k.group([0, 0.5, 0], m); return { root: g, pose: ({ a }) => { m.rotation.z = sin(a) * 0.25; } }; }, { canvas: 32, centerY: 0.5 });
const dust = moving('staub', 6, 10, (k) => { const g = k.group([0, 0.35, 0], k.cookie(star(5, 0.36, 0.18), 0.12, k.mat('#ffc83d', { glow: 0.7, soft: true }))); return { root: k.group([0, 0, 0], g), pose: ({ t }) => { g.rotation.y = t * PI * 2; } }; }, { canvas: 32, centerY: 0.35 });

/* ------------------------------------------------ projectiles */
const flameRamp = ['#ff8a3d', '#ffb648', '#ffdc72', '#fff2b8', '#ffffff'];
const carrotShape = (k: Kit) => {
  const o = k.mat('#ff8d3f', { glow: 0.35 }), l = k.mat('#76c35c', { weight: 1.4, glow: 0.2 }), g = k.group();
  const body = k.lathe([[0.01, -0.6], [0.1, -0.4], [0.2, 0.05], [0.2, 0.2], [0.02, 0.28]], o, [0, 0, 0], 16); g.add(body);
  for (const r of [-0.45, 0, 0.45]) { const t = k.tube(0.07, 0.03, 0.34, l, [0, 0.22, 0], 9); t.rotation.z = r; g.add(t); }
  return g;
};
const shots = [
  moving('funke', 4, 14, (k) => { const m = k.mat(flameRamp, { glow: 1, soft: true }), g = k.group([0, 0, 0], k.cookie(star(4, 0.42, 0.15), 0.1, m), k.ball(0.17, m)); return { root: g, pose: ({ t }) => { g.rotation.z = t * PI / 2; } }; }, { canvas: 24 }),
  moving('ruebe', 8, 20, (k) => { const c = carrotShape(k), g = k.group([0, 0, 0], c); return { root: g, pose: ({ a }) => { c.rotation.z = -a; } }; }, { canvas: 36, pitch: 20 }),
  moving('stachel', 1, 1, (k) => { const m = k.mat('#ffe9b0', { glow: 0.6 }), d = k.mat('#c98f5c', { glow: 0.4 }); const c = k.tube(0.09, 0.02, 0.8, (_x, y) => (y < 0.25 ? d : m), [0, 0, -0.4], 9); c.rotation.x = PI / 2; return { root: k.group([0, 0, 0], c) }; }, { canvas: 32, dirs: AROUND, pitch: 55 }),
  moving('gluehwurm', 4, 16, (k) => {
    const b = k.mat('#5c4a6e'), glow = k.mat(['#9fd43a', '#c8ef55', '#eaff8f', '#fbffd6', '#ffffff'], { glow: 1 }), w = k.mat('#e8f4ff', { glow: 0.5 }), g = k.group([0, 0, 0], k.ball(0.17, b, [0.12, 0.05, 0]), k.ball(0.22, glow, [-0.14, -0.05, 0]));
    const wings = [-1, 1].map((s) => { const m = k.ball(0.17, w, [0.05, 0.24, 0.08 * s], [0.6, 1.2, 0.3]); g.add(m); return m; });
    return { root: g, pose: ({ a }) => wings.forEach((m, i) => (m.rotation.z = (i ? -1 : 1) * (0.5 + sin(a) * 0.5))) };
  }, { canvas: 28, pitch: 15 }),
  moving('stern', 6, 16, (k) => { const g = k.group([0, 0, 0], k.cookie(star(5, 0.5, 0.24), 0.18, k.mat(flameRamp, { glow: 1 }))); return { root: g, pose: ({ t }) => { g.rotation.z = (t * PI * 2) / 5; } }; }, { canvas: 32, pitch: 10 }),
  moving('sporenpilz', 4, 7, (k) => { const cap = k.mat('#b46be0', { glow: 0.45 }), d = k.mat('#fbe0ff', { weight: 1.6, glow: 0.7 }), st = k.mat('#f3e4d0'), g = k.group([0, 0, 0], k.tube(0.13, 0.11, 0.25, st), k.lathe([[0.25, 0], [0.34, 0.04], [0.26, 0.22], [0.01, 0.34]], cap, [0, 0.2, 0]), k.ball(0.08, d, [0.02, 0.43, 0.2]), k.ball(0.06, d, [0.2, 0.36, 0.12]), k.ball(0.06, d, [-0.19, 0.38, 0.14])); return { root: g, pose: ({ a }) => { g.scale.set(1 - sin(a) * 0.08, 1 + sin(a) * 0.1, 1 - sin(a) * 0.08); } }; }, { canvas: 32, centerY: 0.3 }),
  moving('wolke', 4, 6, (k) => {
    const c = k.mat('#dfe6ff', { glow: 0.35 }), e = k.mat('#2b1d33', { flat: true, weight: 5 }), g = k.group([0, 0, 0], k.sdf(S.melt(0.12, S.ball(0, 0, 0, 0.36), S.ball(0.4, -0.08, 0, 0.26), S.ball(-0.4, -0.08, 0, 0.27), S.ball(0.15, 0.2, -0.05, 0.27)), c, [[-0.8, -0.5, -0.5], [0.8, 0.6, 0.5]]), k.ball(0.055, e, [0.13, 0, 0.36]), k.ball(0.055, e, [-0.13, 0, 0.36]));
    return { root: g, pose: ({ a }) => { g.scale.set(1 + sin(a) * 0.05, 1 - sin(a) * 0.05, 1); } };
  }, { canvas: 40, pitch: 15 }),
  moving('wolle', 6, 14, (k) => { const m = k.mat('#ff8fa8', { glow: 0.25 }), l = k.mat('#ffd0da', { glow: 0.35 }), b = k.ball(1, (x, y, z) => ((((x * 0.6 + y + Math.sin(z * 2) * 0.4) * 3) % 1 + 1) % 1 < 0.38 ? l : m)), g = k.group([0, 0, 0], b); b.scale.setScalar(0.42); return { root: g, pose: ({ a }) => { b.rotation.set(a, a * 0.3, 0); } }; }, { canvas: 28, pitch: 10 }),
  moving('flieger', 1, 1, (k) => { const m = k.mat('#ffffff', { glow: 0.45 }), d = k.mat('#a9c4f2', { glow: 0.35 }), g = k.group(); for (const s of [-1, 1]) { const w = k.cookie([[0, 0.5], [0.42, -0.36], [0.04, -0.26]], 0.03, s > 0 ? m : d, [0, 0, 0], 0.01); w.rotation.set(PI / 2, 0, 0); w.scale.x = s; const p = k.group([0, 0, 0], w); p.rotation.z = s * 0.35; g.add(p); } g.scale.setScalar(1.05); return { root: k.group([0, 0, 0], g) }; }, { canvas: 32, dirs: AROUND, pitch: 55 }),
  moving('feindkugel', 4, 12, (k) => { const m = k.mat(['#a82f7a', '#d9478f', '#ff7eb0', '#ffc3dc', '#ffffff'], { glow: 1 }), g = k.ball(0.24, m); return { root: k.group([0, 0, 0], g), pose: ({ a }) => { g.scale.setScalar(0.24 + sin(a) * 0.03); } }; }, { canvas: 20 }),
];

/* ------------------------------------------------ icons for cards and menus */
const icons: Record<string, (k: Kit) => THREE.Object3D> = {
  funke: (k) => { const m = k.mat(flameRamp), g = k.group([0, 0, 0], k.cookie(star(4, 0.85, 0.27), 0.2, m)); g.rotation.z = 0.2; return g; },
  ruebe: (k) => { const g = carrotShape(k); g.rotation.z = -0.7; g.scale.setScalar(1.45); return g; },
  stachel: (k) => { const q = k.mat('#7a4a48'), t = k.mat('#ffe9b0'), g = k.group([0, 0, 0], k.ball(0.32, q)); for (let i = 0; i < 9; i++) { const s = k.tube(0.13, 0.01, 0.85, (_x, y) => (y > 0.5 ? t : q), [0, 0, 0], 9); s.rotation.z = (i / 9) * PI * 2; g.add(s); } return g; },
  blase: (k) => k.group([0, 0, 0], k.ball(0.6, k.mat(['#5a86d8', '#79b6ee', '#a6dcf8', '#dff6ff', '#ffffff']), [-0.12, -0.12, 0]), k.ball(0.13, k.mat('#ffffff', { flat: true, weight: 2 }), [-0.32, 0.12, 0.55]), k.ball(0.26, k.mat(['#a45fc4', '#cf8be0', '#f0b7f2', '#ffe0fb', '#ffffff']), [0.52, 0.52, 0])),
  gluehwurm: (k) => { const b = k.mat('#5c4a6e'), w = k.mat('#e8f4ff'), g = k.group([0, 0, 0], k.ball(0.3, b, [0.3, 0.2, 0]), k.ball(0.42, k.mat(['#7fb32e', '#b5e04a', '#e2fa7e', '#fbffd6', '#ffffff']), [-0.18, -0.18, 0]), k.ball(0.06, k.mat('#ffffff', { flat: true, weight: 4 }), [0.42, 0.25, 0.27])); for (const r of [0.25, 0.95]) { const m = k.ball(0.32, w, [-0.05 - r * 0.3, 0.5, -0.1], [0.5, 1.2, 0.3]); m.rotation.z = r; g.add(m); } return g; },
  stern: (k) => { const m = k.mat(['#e07a2e', '#ffae3d', '#ffd661', '#fff0a8', '#ffffff']), t = k.mat('#8f7be0'), g = k.group([0, 0, 0], k.cookie(star(5, 0.6, 0.3), 0.25, m, [-0.18, -0.2, 0.2])); for (const [x, y] of [[0.1, 0.35], [0.35, 0.1], [-0.12, 0.45]]) { g.add(k.sdf(S.limb([x, y, 0], [x + 0.4, y + 0.4, 0], 0.1, 0.02), t, [[x - 0.2, y - 0.2, -0.2], [x + 0.6, y + 0.6, 0.2]], 0.04)); } return g; },
  schein: (k) => { const iron = k.mat('#5a5277'), g = k.group([0, 0, 0], k.ball(0.45, k.mat(flameRamp), [0, -0.1, 0]), k.tube(0.52, 0.1, 0.3, iron, [0, 0.28, 0], 16), k.tube(0.4, 0.44, 0.15, iron, [0, -0.68, 0], 16)); const r = k.torus(0.16, 0.05, iron, [0, 0.68, 0]); g.add(r); return g; },
  pilz: (k) => { const g = k.group([0, -0.6, 0], k.tube(0.24, 0.2, 0.6, k.mat('#f3e4d0')), k.lathe([[0.55, 0], [0.72, 0.08], [0.56, 0.46], [0.01, 0.72]], k.mat('#b46be0'), [0, 0.45, 0])); const d = k.mat('#fbe0ff', { weight: 1.5 }); g.add(k.ball(0.15, d, [0, 0.92, 0.44]), k.ball(0.11, d, [0.42, 0.72, 0.36]), k.ball(0.11, d, [-0.42, 0.74, 0.34])); return g; },
  wolke: (k) => { const b = k.mat(['#e58a2c', '#ffb93d', '#ffdf5e', '#fff3a8', '#ffffff']); return k.group([0, 0, 0], k.sdf(S.melt(0.12, S.ball(0, 0.25, 0, 0.42), S.ball(0.46, 0.14, 0, 0.3), S.ball(-0.46, 0.14, 0, 0.31), S.ball(0.17, 0.46, -0.05, 0.3)), k.mat('#c9d3f7'), [[-0.95, -0.4, -0.6], [0.95, 0.95, 0.6]]), k.cookie([[0.12, -0.05], [-0.22, -0.48], [0, -0.48], [-0.12, -0.9], [0.32, -0.36], [0.08, -0.36], [0.28, -0.05]], 0.14, b, [0, 0, 0.35], 0.03)); },
  wind: (k) => { const m = k.mat('#9fe3d0'), l = k.mat('#e4fff4'), g = k.group(); [[0.35, 0.3, m], [0, 0.42, l], [-0.38, 0.24, m]].forEach(([y, r, c]) => { const R = r as number, t = k.geo(new THREE.TorusGeometry(R * 0.6, 0.09, 8, 20, PI * 1.4), c as Mat, [0.35, (y as number) + R * 0.6, 0]); t.rotation.z = -PI / 2; const s = k.sdf(S.limb([-0.75, y as number, 0], [0.35, y as number, 0], 0.04, 0.1), c as Mat, [[-0.95, (y as number) - 0.2, -0.2], [0.6, (y as number) + 0.2, 0.2]], 0.045); g.add(t, s); }); return g; },
  kakao: (k) => { const c = k.mat('#e0637a'), w = k.mat('#fff3e4'), g = k.group([-0.1, -0.5, 0], k.tube(0.42, 0.5, 0.85, (_x, y) => (y > 0.3 && y < 0.52 ? w : c), [0, 0, 0], 20), k.tube(0.43, 0.43, 0.04, k.mat('#7a4336'), [0, 0.84, 0], 20), k.ball(0.14, w, [0.1, 0.92, 0.1]), k.ball(0.12, w, [-0.15, 0.92, -0.05])); const h = k.torus(0.24, 0.08, c, [0.55, 0.45, 0]); g.add(h); g.rotation.x = 0.35; return g; },
  socken: (k) => { const c = k.mat('#6fb6e8'), w = k.mat('#ffffff'), r = k.mat('#f27f93'); return k.sdf(S.melt(0.12, S.limb([-0.2, 0.6, 0], [-0.15, -0.3, 0], 0.27, 0.27), S.limb([-0.15, -0.35, 0], [0.42, -0.45, 0], 0.27, 0.25)), (x, y) => (y > 0.5 ? w : x > 0.4 ? r : y > 0.12 && y < 0.3 ? r : c), [[-0.7, -0.9, -0.4], [0.9, 1.05, 0.4]]); },
  magnet: (k) => { const g = magnetShape(k); g.scale.setScalar(1.5); g.rotation.z = 0.5; return g; },
  brille: (k) => { const f = k.mat('#8a5a3c'), l = k.mat(['#4a7fc4', '#73b3ea', '#a8dcfa', '#e8fbff', '#ffffff']), g = k.group(); for (const s of [-1, 1]) g.add(k.torus(0.36, 0.09, f, [0.44 * s, 0, 0]), k.ball(0.33, l, [0.44 * s, 0, 0], [1, 1, 0.3])); g.add(k.box(0.2, 0.1, 0.1, f, [0, 0.08, 0])); g.rotation.z = 0.12; return g; },
  zucker: (k) => { const g = k.group([0, 0, 0], k.sdf(S.box(-0.2, -0.15, 0, 0.42, 0.42, 0.42, 0.1), k.mat('#ffffff'), [[-0.8, -0.7, -0.6], [0.4, 0.4, 0.6]]), k.sdf(S.box(0.4, 0.35, -0.3, 0.32, 0.32, 0.32, 0.08), k.mat('#ffc2d4'), [[-0.05, -0.1, -0.8], [0.85, 0.8, 0.2]])); g.rotation.set(0.4, 0.6, 0); return g; },
  klee: (k) => { const l = k.mat('#5fbf5a'), h = k.mat('#b6e87a'), g = k.group(); for (let i = 0; i < 4; i++) { const m = heart(k, i % 2 ? l : h, 0.62); const p = k.group([0, 0.08, 0], m); m.position.y = 0.42; p.rotation.z = i * PI / 2 + PI / 4; g.add(p); } g.add(k.sdf(S.limb([0, 0, -0.1], [0.25, -0.85, -0.1], 0.06), l, [[-0.2, -1, -0.3], [0.45, 0.2, 0.1]], 0.04)); return g; },
  schal: (k) => { const r = k.mat('#e0556d'), w = k.mat('#fff0dc'), t = k.torus(0.48, 0.2, (x, y) => (Math.floor((Math.atan2(y, x) / PI) * 5 + 10) % 2 ? r : w), [0, 0.2, 0]); t.scale.set(1, 0.72, 1); const e = k.sdf(S.box(0.28, -0.42, 0.15, 0.18, 0.42, 0.09, 0.08), (_x, y) => (y < -0.66 ? w : r), [[0, -1, -0.1], [0.6, 0.1, 0.4]]); e.rotation.z = 0.1; return k.group([0, 0.1, 0], t, e); },
  honig: (k) => { const h = k.mat('#ffb52e'), l = k.mat('#e8685e'), g = k.group([0, -0.62, 0], k.lathe([[0.4, 0], [0.52, 0.1], [0.54, 0.6], [0.38, 0.82], [0.38, 0.9]], h), k.tube(0.46, 0.46, 0.24, l, [0, 0.86, 0], 20), k.sdf(S.box(0, 0.4, 0.5, 0.26, 0.2, 0.07, 0.06), k.mat('#fff0d0'), [[-0.4, 0.1, 0.3], [0.4, 0.7, 0.7]])); return g; },
  kristall: (k) => { const c = k.mat(['#a23a8c', '#dc5fa9', '#ff97c6', '#ffd3e8', '#ffffff']), g = k.group([0, -0.1, 0], k.tube(0.5, 0.01, 0.6, c, [0, 0.12, 0], 6)); const b = k.tube(0.5, 0.01, 0.95, c, [0, 0.12, 0], 6); b.rotation.x = PI; g.add(b); g.rotation.set(0.2, 0.3, 0.15); return g; },
  muschel: (k) => { const c = k.mat('#ffb59c'), r = k.mat('#e8788a'); return k.sdf(S.melt(0.06, ...[-0.9, -0.45, 0, 0.45, 0.9].map((a) => S.limb([0, -0.5, 0], [sin(a) * 0.72, -0.5 + cos(a) * 1.05, 0.05], 0.1, 0.22))), (x, y) => (Math.floor(Math.hypot(x, y + 0.5) * 5) % 2 ? c : r), [[-1.05, -0.75, -0.4], [1.05, 0.95, 0.4]]); },
  herz: (k) => heart(k, k.mat('#ff6b81'), 1.35),
  staub: (k) => { const g = k.group([0, 0, 0], k.cookie(star(5, 0.8, 0.42), 0.25, k.mat('#ffc83d'))); g.rotation.z = 0.12; return g; },
  truhe: (k) => { const g = chest(false).build(k).root; g.position.y = -0.45; g.scale.setScalar(1.25); return g; },
  schloss: (k) => { const m = k.mat('#b9b7d6'), s = k.geo(new THREE.TorusGeometry(0.32, 0.1, 10, 20, PI), m, [0, 0.18, 0]); return k.group([0, 0, 0], s, k.sdf(S.box(0, -0.25, 0, 0.55, 0.42, 0.25, 0.12), k.mat('#8a86b4'), [[-0.8, -0.9, -0.5], [0.8, 0.4, 0.5]]), k.ball(0.11, k.mat('#2b1d33', { flat: true, weight: 2 }), [0, -0.22, 0.26])); },
  wuerfel: (k) => { const g = k.group([0, 0, 0], k.sdf(S.box(0, 0, 0, 0.55, 0.55, 0.55, 0.14), k.mat('#f7f3ff'), [[-0.8, -0.8, -0.8], [0.8, 0.8, 0.8]])), d = k.mat('#e0556d', { flat: true, weight: 1.5 }); for (const [x, y] of [[-0.25, 0.25], [0, 0], [0.25, -0.25]]) g.add(k.ball(0.11, d, [x, y, 0.53], [1, 1, 0.3])); g.add(k.ball(0.13, d, [0, 0.55, 0], [1, 0.3, 1]), k.ball(0.11, d, [0.55, 0.2, 0.2], [0.3, 1, 1]), k.ball(0.11, d, [0.55, -0.2, -0.2], [0.3, 1, 1])); g.rotation.set(0.45, -0.55, 0); return g; },
  wolle: (k) => { const m = k.mat('#ff8fa8'), l = k.mat('#ffd0da'), b = k.ball(0.62, (x, y, z) => ((((x * 0.6 + y + Math.sin(z * 2) * 0.4) * 2.6) % 1 + 1) % 1 < 0.36 ? l : m), [0, 0.1, 0]); return k.group([0, 0, 0], b, k.sdf(S.melt(0.05, S.limb([0.3, -0.4, 0.2], [0.75, -0.62, 0.1], 0.07), S.limb([0.75, -0.62, 0.1], [0.9, -0.35, 0], 0.07, 0.05)), m, [[0, -0.9, -0.2], [1.1, 0, 0.5]], 0.04)); },
  melodie: (k) => { const box = k.mat('#7f6fd0'), gold = k.mat('#ffd05a'), n = k.mat('#ff9bdc'), g = k.group([0, -0.1, 0], k.sdf(S.box(-0.08, -0.35, 0, 0.6, 0.36, 0.42, 0.08), (_x, y) => (y > -0.12 ? gold : box), [[-0.9, -0.9, -0.6], [0.7, 0.2, 0.6]]), k.tube(0.05, 0.05, 0.35, gold, [0.5, -0.38, 0.1], 8), k.ball(0.11, gold, [0.86, -0.36, 0.1])); const h = k.tube(0.06, 0.06, 0.4, gold, [0.5, -0.36, 0.1], 8); h.rotation.z = -PI / 2; g.add(h, k.ball(0.17, n, [-0.2, 0.28, 0.2], [1.2, 0.9, 0.6]), k.ball(0.17, n, [0.3, 0.38, 0.2], [1.2, 0.9, 0.6]), k.box(0.07, 0.6, 0.08, n, [-0.04, 0.56, 0.2]), k.box(0.07, 0.6, 0.08, n, [0.46, 0.66, 0.2])); const bar = k.box(0.56, 0.14, 0.08, n, [0.21, 0.9, 0.2]); bar.rotation.z = 0.2; g.add(bar); return g; },
  flieger: (k) => { const m = k.mat('#ffffff'), d = k.mat('#8fb2ee'), g = k.group([0, 0, 0], k.cookie([[-0.85, 0.05], [0.9, 0.62], [0.1, -0.12]], 0.06, m, [0, 0, 0.1], 0.02), k.cookie([[0.9, 0.62], [0.1, -0.12], [0.3, -0.72]], 0.06, d, [0, 0, 0.05], 0.02), k.cookie([[0.1, -0.12], [-0.12, -0.6], [0.24, -0.4]], 0.06, k.mat('#5f86cc'), [0, 0, 0], 0.02)); return g; },
  keks: (k) => { const c = k.mat('#d99a55'), d = k.mat('#5d3636', { weight: 1.8 }), g = k.group([0, 0, 0], k.sdf(S.cut(S.egg(0, 0, 0, 0.72, 0.72, 0.22), S.ball(0.66, 0.56, 0, 0.32), 0.03), c, [[-0.85, -0.85, -0.35], [0.85, 0.85, 0.35]])); for (const [x, y] of [[-0.3, 0.3], [0.12, 0.12], [-0.35, -0.2], [0.3, -0.3], [-0.02, -0.48], [0.05, 0.5]]) g.add(k.ball(0.11, d, [x, y, 0.19], [1, 1, 0.5])); return g; },
  glocke: (k) => { const b = k.mat('#ffc83d'), r = k.mat('#e0556d', { weight: 1.3 }), g = k.group([0, -0.45, 0], k.lathe([[0.01, 0], [0.62, 0], [0.62, 0.1], [0.46, 0.3], [0.4, 0.7], [0.2, 0.92], [0.01, 0.95]], b), k.ball(0.17, k.mat('#a8713a'), [0, -0.06, 0.1])); for (const s of [-1, 1]) g.add(k.ball(0.24, r, [0.24 * s, 1.02, 0], [1.1, 0.7, 0.5])); g.add(k.ball(0.11, r, [0, 1.02, 0.1])); g.rotation.z = 0.2; return g; },
  feder: (k) => { const f = k.mat('#8fd6e8'), l = k.mat('#e8fbff'), q = k.mat('#fff0d0'), g = k.group([0, 0, 0], k.sdf(S.egg(0, 0.18, 0, 0.32, 0.68, 0.1), (x, y) => (abs(x) < 0.06 ? q : ((y * 5 + abs(x) * 4) % 1 + 1) % 1 < 0.35 ? l : f), [[-0.5, -0.7, -0.25], [0.5, 1, 0.25]]), k.tube(0.05, 0.05, 0.7, q, [0, -0.95, 0], 8)); g.rotation.z = -0.55; return g; },
  mond: (k) => k.group([0, 0, 0], k.sdf(S.cut(S.egg(0, 0, 0, 0.78, 0.78, 0.3), S.egg(0.4, 0.2, 0, 0.62, 0.62, 2), 0.04), k.mat('#ffe08a'), [[-0.85, -0.85, -0.85], [0.85, 0.85, 0.85]]), k.cookie(star(5, 0.22, 0.1), 0.1, k.mat('#ffffff'), [0.45, 0.35, 0.3])),
  buch: (k) => { const c = k.mat('#d8627c'), p = k.mat('#fff3dc'), g = k.group([0, 0, 0], k.sdf(S.box(0, 0, 0, 0.56, 0.7, 0.2, 0.06), (x, _y, z) => (abs(z) > 0.13 || x < -0.46 ? c : p), [[-0.7, -0.85, -0.35], [0.7, 0.85, 0.35]], 0.045), k.cookie(star(5, 0.3, 0.14), 0.06, k.mat('#ffd76e', { weight: 1.3 }), [0.04, 0.05, 0.24])); g.rotation.set(0.12, 0.5, -0.12); return g; },
};
if (Object.keys(icons).join() !== ICONS.join()) throw new Error('ui/icons.ts lists the icons in another order');
const iconSheet = sheet({
  name: 'icons', standalone: true, scale: 12.4, canvas: 28, pitch: 0, centerY: 0, clips: { idle: { frames: ICONS.length, fps: 1 } },
  build(k) { const all = ICONS.map((n) => icons[n](k)); return { root: k.group([0, 0, 0], ...all), pose: ({ frame }) => all.forEach((o, i) => (o.visible = i === frame)) }; },
});

export default [
  lantern(true), lantern(false), chest(false), chest(true), shrooms, stump, reeds, crystal, snowman,
  tree('baum-a', 3, '#3f7f6a', '#5da678', '#6b4b52'), tree('baum-b', 11, '#4c6fa0', '#7da4c9', '#5c4660', 0.85), tree('baum-c', 21, '#5d6b4f', '#8b8f5a', '#574a50', 1.05),
  pine('tanne', '#3c6f73', null), pine('schneetanne', '#4a7a94', '#e9f3fd'), pine('schneetanne-klein', '#4a7a94', '#e9f3fd', 0.7),
  bush('busch', '#46896a', '#6db57c', '#ffc1d3'), bush('moorbusch', '#5b6d58', '#8c9566'), bush('schneebusch', '#c9dcef', '#ffffff'),
  rock('stein', '#7c7a9c', '#6ea05e'), rock('moorstein', '#6c7280', '#6b8a60'), rock('schneestein', '#7d8cb8', '#eef6ff'),
  tuft('gras', '#4a9a6c', '#7fcb80'), tuft('blume-a', '#4a9a6c', '#7fcb80', '#ffa3c0'), tuft('blume-b', '#4a9a6c', '#7fcb80', '#b7b0ff'), tuft('moorgras', '#6f8a55', '#a9b56c'), tuft('frostgras', '#7ea6cc', '#d6ecfb'),
  gem('funkel-1', ['#2f6fd0', '#4fa0f0', '#86d0ff', '#d2f2ff', '#ffffff'], 0.34), gem('funkel-2', ['#2f9a5c', '#4fd07a', '#92f59b', '#dcffcf', '#ffffff'], 0.42), gem('funkel-3', ['#b03a9a', '#e85fc0', '#ff9bdc', '#ffd9f3', '#ffffff'], 0.52),
  pickupHeart, pickupMagnet, dust, ...shots, iconSheet,
];
