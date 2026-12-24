import { S, THREE, star } from '@sprites';
import { face } from './parts';
import { bush, moving, rock, still, tuft } from './things.sprite';

const { sin, cos, abs, PI } = Math;

/* Small places around the lanterns. */
const bench = (name: string, wood: string, snow?: string) => still(name, (k) => {
  const w = k.mat(wood), d = k.mat('#5a4652'), t = snow ? k.mat(snow) : w, g = k.group();
  for (const s of [-1, 1]) g.add(k.box(0.12, 0.42, 0.5, d, [0.62 * s, 0.21, 0]), k.box(0.12, 0.62, 0.12, d, [0.62 * s, 0.66, -0.22]));
  for (const z of [-0.14, 0.06, 0.24]) g.add(k.box(1.6, 0.09, 0.16, z > 0 ? t : w, [0, 0.45, z]));
  for (const y of [0.7, 0.92]) g.add(k.box(1.6, 0.16, 0.08, y > 0.8 ? t : w, [0, y, -0.24]));
  return g;
}, { canvas: 56, centerY: 0.4 });
const fence = (name: string, wood: string, tip: string) => still(name, (k) => {
  const w = k.mat(wood), t = k.mat(tip), g = k.group();
  for (const [x, h, r] of [[-0.62, 0.72, 0.06], [-0.2, 0.8, -0.04], [0.22, 0.74, 0.03], [0.64, 0.7, -0.09]]) { const p = k.tube(0.1, 0.08, h, (_x, y) => (y > h * 0.78 ? t : w), [x, 0, 0], 8); p.rotation.z = r; g.add(p); }
  for (const [y, r] of [[0.26, 0.03], [0.52, -0.04]]) { const b = k.box(1.6, 0.1, 0.07, w, [0, y, 0.08]); b.rotation.z = r; g.add(b); }
  return g;
}, { canvas: 56, centerY: 0.4 });
const signpost = still('wegweiser', (k) => {
  const w = k.mat('#9a6a4c'), l = k.mat('#e0b178'), g = k.group([0, 0, 0], k.tube(0.09, 0.07, 1.35, w, [0, 0, 0], 8));
  const a = k.cookie([[-0.12, -0.13], [0.52, -0.13], [0.72, 0], [0.52, 0.13], [-0.12, 0.13]], 0.08, l, [0.02, 1.08, 0.08]), b = k.cookie([[0.12, -0.12], [-0.46, -0.12], [-0.64, 0], [-0.46, 0.12], [0.12, 0.12]], 0.08, l, [0, 0.74, 0.08]);
  a.rotation.z = 0.08; b.rotation.z = -0.06; g.add(a, b, k.ball(0.1, k.mat('#6ea05e'), [0, 1.36, 0], [1, 0.6, 1]));
  return g;
}, { canvas: 56, centerY: 0.7 });
const well = still('brunnen', (k) => {
  const st = k.mat('#8d8aa8'), dark = k.mat('#6d6990'), w = k.mat('#8a5a4a'), roof = k.mat('#d8627c'), roof2 = k.mat('#f28a94'), water = k.mat('#6fc7ea', { glow: 0.5 }), g = k.group();
  g.add(k.geo(new THREE.CylinderGeometry(0.56, 0.6, 0.5, 20, 4, true), (x, y, z) => ((Math.floor((Math.atan2(z, x) / PI) * 6 + (y > 0 ? 0.5 : 0)) % 2) ? st : dark), [0, 0.25, 0]), k.torus(0.55, 0.1, st, [0, 0.5, 0]), k.tube(0.48, 0.48, 0.02, water, [0, 0.4, 0]));
  (g.children[1] as THREE.Object3D).rotation.x = PI / 2;
  for (const s of [-1, 1]) g.add(k.tube(0.07, 0.07, 1.1, w, [0.52 * s, 0.4, 0], 8));
  for (const s of [-1, 1]) { const r = k.box(1.5, 0.08, 0.62, (x) => (abs(((x * 4) % 1 + 1) % 1 - 0.5) < 0.25 ? roof : roof2), [0, 1.62, 0.24 * s]); r.rotation.x = s * 0.72; g.add(r); }
  g.add(k.tube(0.13, 0.1, 0.2, w, [0.08, 0.92, 0], 10), k.tube(0.02, 0.02, 0.5, dark, [0.08, 1.1, 0], 6));
  return g;
}, { canvas: 72, centerY: 0.9 });
const tent = (name: string, a: string, b: string) => still(name, (k) => {
  const c = k.mat(a), d = k.mat(b), dark = k.mat('#33264a', { flat: true }), glow = k.mat('#ffcf6e', { glow: 0.9 }), g = k.group();
  g.add(k.geo(new THREE.ConeGeometry(0.98, 1.4, 6, 8), (x, _y, z) => (Math.floor(((Math.atan2(z, x) + PI) / PI) * 3 + 0.001) % 2 ? c : d), [0, 0.7, 0]));
  g.add(k.cookie([[-0.3, 0], [0.3, 0], [0.02, 0.78]], 0.04, dark, [0, 0.02, 0.86], 0.01), k.ball(0.1, glow, [0, 0.3, 0.92]));
  (g.children[1] as THREE.Object3D).rotation.x = -0.52;
  const flag = k.cookie([[0, 0], [0.4, 0.1], [0, 0.24]], 0.04, k.mat('#ffd76e'), [0.03, 1.62, 0], 0.01); g.add(k.tube(0.03, 0.03, 0.55, k.mat('#8a5a4a'), [0, 1.35, 0], 6), flag);
  return g;
}, { canvas: 80, centerY: 0.9 });
const igloo = still('iglu', (k) => {
  const s = k.mat('#eaf4ff'), e = k.mat('#b9d2f0'), dark = k.mat('#4a5a9c', { flat: true }), glow = k.mat('#ffcf6e', { glow: 0.9 });
  const brick = (x: number, y: number, z: number) => { const row = Math.floor(y * 4.4), h = Math.atan2(z, x) * 3 + (row % 2) * 0.5; return abs(((y * 4.4) % 1 + 1) % 1 - 0.5) > 0.4 || abs(((h % 1) + 1) % 1 - 0.5) > 0.42 ? e : s; };
  return k.group([0, 0, 0], k.sdf(S.melt(0.06, S.cut(S.egg(0, 0, 0, 0.92, 0.88, 0.86), S.box(0, -0.5, 0, 2, 0.5, 2)), S.cut(S.limb([0, 0.06, 0.6], [0, 0.06, 1.05], 0.42), S.box(0, -0.5, 0, 2, 0.5, 2))), brick, [[-1.1, -0.1, -1.1], [1.1, 1.05, 1.6]], 0.05), k.ball(0.28, dark, [0, 0.16, 1.42], [1, 1.05, 0.25]), k.ball(0.09, glow, [0.06, 0.14, 1.48]));
}, { canvas: 80, centerY: 0.5 });
const boat = still('boot', (k) => {
  const h = k.mat('#4f8fc4'), w = k.mat('#fff0d6'), i = k.mat('#9a6a4c'), g = k.group();
  g.add(k.sdf(S.cut(S.egg(0, 0.42, 0, 1.05, 0.48, 0.48), S.melt(0.05, S.box(0, 0.95, 0, 2, 0.45, 2), S.egg(0, 0.62, 0, 0.88, 0.4, 0.34)), 0.03), (x, y, z) => (Math.hypot(x / 0.92, z / 0.38) < 0.97 && y > 0.25 && abs(z) < 0.33 ? i : y > 0.36 ? w : h), [[-1.2, -0.2, -0.65], [1.2, 0.75, 0.65]], 0.045), k.box(0.16, 0.06, 0.62, i, [0.2, 0.42, 0]));
  const o = k.sdf(S.melt(0.04, S.limb([0, 0, 0], [0.1, 1.05, 0], 0.045), S.egg(0.12, 1.16, 0, 0.13, 0.24, 0.05)), w, [[-0.2, -0.15, -0.15], [0.4, 1.5, 0.15]], 0.035); o.position.set(-0.35, 0.3, 0.1); o.rotation.z = 0.5; g.add(o); g.rotation.y = 0.35; g.rotation.z = 0.08;
  return g;
}, { canvas: 72, centerY: 0.5 });
const castle = still('sandburg', (k) => {
  const s = k.mat('#e8c48a'), d = k.mat('#c79a68'), f = k.mat('#e0556d', { weight: 1.5 }), g = k.group([0, 0, 0], k.sdf(S.melt(0.1, S.egg(0, 0, 0, 0.85, 0.2, 0.62), S.box(0, 0.22, 0, 0.48, 0.24, 0.3, 0.05)), s, [[-1, -0.2, -0.8], [1, 0.6, 0.8]]));
  for (const [x, z, h] of [[-0.48, 0.12, 0.62], [0.48, 0.12, 0.62], [0, -0.18, 0.92]]) { g.add(k.tube(0.21, 0.18, h, s, [x, 0, z], 14)); for (let i = 0; i < 5; i++) g.add(k.box(0.1, 0.12, 0.1, d, [x + cos(i * 1.257) * 0.15, h + 0.05, z + sin(i * 1.257) * 0.15])); }
  g.add(k.tube(0.025, 0.025, 0.42, d, [0, 0.9, -0.18], 6), k.cookie([[0, 0], [0.3, 0.09], [0, 0.18]], 0.04, f, [0.02, 1.14, -0.18], 0.01), k.ball(0.13, k.mat('#8d5f52', { flat: true }), [0, 0.18, 0.31], [1, 1.3, 0.3]));
  return g;
}, { canvas: 64, centerY: 0.5 });
const palm = still('palme', (k) => {
  const b = k.mat('#a06a5c'), r = k.mat('#7d4f55'), l = k.mat('#3f9a86'), h = k.mat('#76cf9a'), c = k.mat('#7a4a3f'), g = k.group();
  g.add(k.sdf(S.melt(0.1, S.limb([0, 0, 0], [0.14, 0.8, 0], 0.18, 0.14), S.limb([0.14, 0.8, 0], [0.46, 1.75, 0], 0.14, 0.11)), (_x, y) => (((y * 5) % 1 + 1) % 1 < 0.3 ? r : b), [[-0.35, -0.25, -0.3], [0.75, 1.95, 0.3]], 0.045));
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2 + 0.2, f = k.group([0.46, 1.78, 0], k.sdf(S.melt(0.1, S.egg(0.42, 0.13, 0, 0.42, 0.09, 0.2), S.egg(0.86, -0.12, 0, 0.32, 0.08, 0.15)), (_x, y, z) => (abs(z) < 0.05 || y > 0.16 ? h : l), [[-0.1, -0.4, -0.35], [1.35, 0.4, 0.35]], 0.05)); f.rotation.y = a; g.add(f); }
  for (const [x, z] of [[0.36, 0.14], [0.56, 0.12], [0.46, -0.12]]) g.add(k.ball(0.12, c, [x, 1.66, z]));
  return g;
}, { canvas: 110, centerY: 1.3 });
const shell = still('muschel-boden', (k) => { const c = k.mat('#ffc9b0'), r = k.mat('#ee8b8f'); const g = k.group([0, 0.05, 0], k.sdf(S.melt(0.04, ...[-0.9, -0.45, 0, 0.45, 0.9].map((a) => S.limb([0, 0, 0], [sin(a) * 0.34, cos(a) * 0.46, 0.04], 0.05, 0.1))), (x, y) => (Math.floor(Math.hypot(x, y) * 9) % 2 ? c : r), [[-0.55, -0.15, -0.2], [0.55, 0.65, 0.25]], 0.03)); g.rotation.x = -0.5; return g; }, { canvas: 28, centerY: 0.2 });
const coral = still('koralle', (k) => { const c = k.mat(['#a83f7a', '#e0609a', '#ff97b8', '#ffd0dc', '#ffffff'], { glow: 0.45 }); const g = k.group(); for (const [x, z, h, t] of [[0, 0, 0.85, 0], [0.22, 0.1, 0.55, -0.4], [-0.24, 0.06, 0.62, 0.38], [0.12, -0.12, 0.7, -0.18]]) { const m = k.group([x, 0, z], k.sdf(S.melt(0.05, S.limb([0, 0, 0], [0, h, 0], 0.08, 0.07), S.limb([0, h * 0.45, 0], [0.17, h * 0.72, 0], 0.055), S.limb([0, h * 0.62, 0], [-0.15, h * 0.9, 0], 0.05), S.ball(0, h, 0, 0.1), S.ball(0.18, h * 0.76, 0, 0.08), S.ball(-0.16, h * 0.94, 0, 0.075)), c, [[-0.35, -0.12, -0.18], [0.35, 1.05, 0.18]], 0.035)); m.rotation.z = t; g.add(m); } return g; }, { canvas: 48, centerY: 0.4 });

/* Things that happen at night. */
const jar = moving('glas', 4, 6, (k) => {
  const glass = k.mat(['#4f8fb8', '#86c8e8', '#bfeaf8', '#eafcff', '#ffffff'], { glow: 0.45 }), glow = k.mat(['#ffb347', '#ffd76e', '#fff0a8', '#ffffff', '#ffffff'], { glow: 1, weight: 1.5 }), lid = k.mat('#d8627c'), g = k.group();
  const spark = k.ball(0.15, glow, [0, 0.3, 0.26]);
  g.add(k.lathe([[0.01, 0], [0.3, 0.02], [0.36, 0.14], [0.36, 0.46], [0.24, 0.6], [0.24, 0.66]], glass), k.tube(0.28, 0.26, 0.14, lid, [0, 0.64, 0], 16), spark);
  return { root: g, pose: ({ a }) => { spark.position.set(sin(a) * 0.12, 0.3 + cos(a) * 0.08, 0.28); g.rotation.z = sin(a) * 0.07; } };
}, { canvas: 32, centerY: 0.35 });
const sprite = moving('lichtlein', 6, 9, (k) => {
  const m = k.mat(['#ffb347', '#ffd76e', '#fff0a8', '#fffbe0', '#ffffff'], { glow: 1, soft: true }), g = k.group();
  g.add(k.sdf(S.melt(0.1, S.ball(0, 0, 0, 0.27), S.limb([0, 0.1, 0], [0.05, 0.46, 0], 0.14, 0.03)), m, [[-0.4, -0.35, -0.35], [0.4, 0.6, 0.35]], 0.035), face(k, { x: 0.1, y: 0, z: 0.23, r: 0.06, color: '#8a4a3a', blush: '#ff9b8a' }));
  return { root: g, pose: ({ a }) => { g.scale.set(1 - sin(a) * 0.08, 1 + sin(a) * 0.1, 1); g.rotation.z = cos(a) * 0.14; } };
}, { canvas: 32, pitch: 10 });
const mound = moving('erdhuegel', 4, 10, (k) => { const e = k.mat('#7a5a5c'), t = k.mat('#a58068'), g = k.group([0, 0, 0], k.sdf(S.melt(0.05, S.egg(0, 0, 0, 0.5, 0.2, 0.38), S.ball(0.2, 0.14, 0.12, 0.16), S.ball(-0.22, 0.14, 0.05, 0.15), S.ball(0, 0.24, -0.05, 0.17), S.ball(-0.04, 0.06, 0.3, 0.13), S.ball(0.42, 0.04, 0, 0.1), S.ball(-0.44, 0.03, 0.1, 0.1)), (x, y, z) => (y > 0.18 && sin(x * 14 + z * 9) > 0 ? t : e), [[-0.7, -0.1, -0.6], [0.7, 0.5, 0.6]])); return { root: g, pose: ({ a }) => { g.scale.set(1 + sin(a) * 0.08, 1 - sin(a) * 0.18, 1); } }; }, { canvas: 36, centerY: 0.1 });
const comet = moving('schnuppe', 6, 12, (k) => { const m = k.mat(['#6f7be0', '#9fb4ff', '#d8e6ff', '#ffffff', '#ffffff'], { glow: 1 }), g = k.group([0, 0, 0], k.cookie(star(5, 0.62, 0.3), 0.24, m), face(k, { x: 0.13, y: 0.02, z: 0.2, r: 0.07, color: '#46408a', blush: '#ff9bdc' })); return { root: g, pose: ({ a }) => { g.rotation.z = sin(a) * 0.2; g.position.y = sin(a) * 0.04; } }; }, { canvas: 40, pitch: 10 });

export default [
  bench('bank', '#b07a52'), bench('bank-schnee', '#8a6a78', '#eef6ff'), fence('zaun', '#a8795a', '#c99a6c'), fence('zaun-schnee', '#7d6a86', '#eef6ff'), signpost, well, tent('zelt', '#e8806a', '#ffe3b0'), tent('zelt-moor', '#5f9a86', '#d8e0a0'), igloo, boat, castle,
  palm, shell, coral, bush('strandbusch', '#4f9a7a', '#9ed694'), rock('strandstein', '#8a7ea6', '#c9b6c4'), tuft('strandgras', '#8fae6a', '#d6e09a'),
  jar, sprite, mound, comet,
];
