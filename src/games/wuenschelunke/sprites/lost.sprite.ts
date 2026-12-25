import { S, THREE, seeded, sheet, type Kit } from '@sprites';
import { cheeks, eyes } from './parts';

/** Big things that fell into the well long ago. They stand far back, half sunk, and only tell stories. */
const { sin, cos, PI, abs, hypot, atan2 } = Math;
const lost = (name: string, build: (k: Kit) => THREE.Object3D, canvas: [number, number], tilt = 0) => sheet({ name: `alt-${name}`, scale: 17, canvas, pitch: 10, centerY: canvas[1] / 34 - 0.35, dirs: [16], contrast: 0.85, clips: { idle: { frames: 1, fps: 1 } }, build: (k) => { const g = k.group([0, 0, 0], build(k)); g.rotation.z = tilt; return { root: g }; } });
const GOLD = ['#8a5a2c', '#c48a3a', '#eab84e', '#ffdf88', '#fff6cf'];
const moss = (k: Kit, spots: [number, number, number, number][]) => { const m = k.mat('#6fae5c'), g = k.group(); for (const [x, y, z, r] of spots) g.add(k.ball(r, m, [x, y, z], [1.5, 0.45, 1])); return g; };

const teapot = lost('kanne', (k) => {
  const w = k.mat(['#6f8fb0', '#a4bdd2', '#d6e3ea', '#f4f6f0', '#ffffff']), b = k.mat('#5f8fd0'), r = k.mat('#e88aa0'), g = k.group();
  g.add(k.sdf(S.egg(0, 1.35, 0, 1.5, 1.25, 1.2), (x, y, z) => { if (abs(y - 2.05) < 0.07 || abs(y - 0.62) < 0.07) return b; const a = atan2(x, z) * 3.2, u = ((a % 1) + 1) % 1 - 0.5, v = y - 1.35; return hypot(u, v * 1.1) < 0.24 ? (hypot(u, v * 1.1) < 0.09 ? k.mat(GOLD) : r) : w; }, [[-1.7, -0.1, -1.4], [1.7, 2.8, 1.4]], 0.07));
  g.add(k.sdf(S.limb([1.2, 1, 0], [2.35, 2.25, 0], 0.34, 0.17), w, [[0.7, 0.5, -0.5], [2.7, 2.6, 0.5]], 0.06), k.lathe([[0.9, 2.38], [0.86, 2.5], [0.4, 2.75], [0.01, 2.8]], w), k.ball(0.2, b, [0, 2.95, 0]));
  const h = k.geo(new THREE.TorusGeometry(0.7, 0.14, 10, 20, PI * 1.15), w, [-1.35, 1.45, 0]); h.rotation.z = PI * 0.42; g.add(h, moss(k, [[-0.6, 2.45, 0.6, 0.3], [0.9, 0.3, 1, 0.35]])); return g;
}, [96, 66], 0.16);
const key = lost('schluessel', (k) => {
  const m = k.mat(GOLD), g = k.group([0, 0, 0], k.tube(0.17, 0.17, 3.2, m, [0, 0.2, 0]), k.torus(0.24, 0.09, m, [0, 3.35, 0]));
  for (const a of [0.9, PI / 2, PI - 0.9]) g.add(k.torus(0.44, 0.15, m, [cos(a) * 0.62, 3.85 + sin(a) * 0.55, 0])); g.add(k.box(0.75, 0.24, 0.2, m, [0.45, 0.95, 0]), k.box(0.55, 0.24, 0.2, m, [0.35, 0.5, 0]), k.ball(0.2, k.mat('#ff7f9c'), [0, 4.0, 0.1]), moss(k, [[0.1, 1.9, 0.15, 0.22], [0.5, 4.75, 0.1, 0.2]])); return g;
}, [96, 104], -0.3);
const watch = lost('uhr', (k) => {
  const m = k.mat(GOLD), f = k.mat('#fff6e0'), d = k.mat('#4a3a4c', { flat: true, weight: 2 }), g = k.group([0, 1.5, 0], k.torus(1.42, 0.2, m, [0, 0, 0]), k.tube(1.36, 1.36, 0.2, f, [0, 0, 0]), k.tube(0.16, 0.2, 0.4, m, [0, 1.5, 0]), k.torus(0.32, 0.09, m, [0, 2.1, 0]));
  const face = g.children[1]; face.rotation.x = PI / 2; face.position.z = -0.1;
  for (let i = 0; i < 12; i++) { const a = (i * PI) / 6, q = k.box(i % 3 ? 0.09 : 0.13, i % 3 ? 0.16 : 0.3, 0.05, d, [sin(a) * 1.08, cos(a) * 1.08, 0.13]); q.rotation.z = -a; g.add(q); }
  for (const [l, a, w] of [[0.62, 0.9, 0.13], [0.92, -0.75, 0.1]]) { const q = k.box(w, l, 0.05, d, [(sin(a) * l) / 2, (cos(a) * l) / 2, 0.16]); q.rotation.z = -a; g.add(q); } g.add(k.ball(0.13, m, [0, 0, 0.16]), eyes(k, 0.42, -0.28, 0.16, 0.09), moss(k, [[-0.9, 1.2, 0.2, 0.28]])); return g;
}, [66, 76], 0.2);
const boot = lost('stiefel', (k) => {
  const l = k.mat('#a8583f'), d = k.mat('#6f3a36'), s = k.mat('#4a2c34'), c = k.mat('#ffe0a8'), cap = k.mat('#ff8a70'), dot = k.mat('#fff6dc', { weight: 1.4 }), g = k.group();
  g.add(k.sdf(S.melt(0.25, S.limb([-0.4, 0.8, 0], [-0.45, 2.7, 0], 0.68, 0.72), S.egg(0.55, 0.65, 0, 1.05, 0.6, 0.62)), (x, y) => (y > 2.5 ? d : abs(y - 0.55) < 0.05 && x > 0.6 ? d : l), [[-1.4, 0, -0.95], [1.8, 3.6, 0.95]], 0.07), k.sdf(S.box(0.25, 0.12, 0, 1.45, 0.14, 0.66, 0.1), s, [[-1.4, -0.1, -0.9], [1.9, 0.4, 0.9]], 0.07));
  for (let i = 0; i < 4; i++) { const q = k.box(0.5, 0.09, 0.07, c, [0.2 - i * 0.03, 1.35 + i * 0.32, 0.6]); q.rotation.z = i % 2 ? 0.45 : -0.45; g.add(q); }
  for (const [x, y, r] of [[-0.7, 3.35, 0.42], [-0.05, 3.6, 0.55]]) g.add(k.tube(0.12, 0.1, 0.8, c, [x, y - 0.7, 0]), k.lathe([[r * 0.4, 0], [r, 0.02], [r * 0.8, r * 0.5], [0.01, r * 0.8]], (a, b, e) => (sin(atan2(e, a) * 5) * sin(b * 14) > 0.4 ? dot : cap), [x, y, 0])); return g;
}, [70, 84], -0.08);
const can = lost('giesskanne', (k) => {
  const m = k.mat(['#2f6a6a', '#4a9a8a', '#7cc8a8', '#b8ead0', '#eefff4']), d = k.mat('#2f6a6a'), f = k.mat('#ff9cb8'), y = k.mat('#ffd45a'), gr = k.mat('#6fae5c'), g = k.group();
  g.add(k.lathe([[1, 0], [1.05, 0.1], [0.98, 1.9], [1.03, 2], [0.9, 2], [0.88, 1.8]], (_x, q) => (abs(q - 0.3) < 0.06 || abs(q - 1.7) < 0.06 ? d : m)), k.sdf(S.limb([0.9, 0.5, 0], [2.3, 2.1, 0], 0.2, 0.13), m, [[0.5, 0.1, -0.4], [2.6, 2.4, 0.4]], 0.05)); const rose = k.tube(0.14, 0.42, 0.35, m, [2.25, 2.05, 0]); rose.rotation.z = -0.8; g.add(rose); const h = k.geo(new THREE.TorusGeometry(0.85, 0.11, 10, 20, PI), m, [-0.3, 1.9, 0]); h.rotation.z = 0.35; g.add(h);
  for (const [x, q, s] of [[-0.45, 2.6, 0.3], [0.2, 2.9, 0.36], [0.62, 2.35, 0.26]]) { g.add(k.tube(0.05, 0.05, q - 1.7, gr, [x, 1.7, 0.2])); for (let i = 0; i < 5; i++) g.add(k.ball(s * 0.55, f, [x + cos(i * 1.257) * s, q + sin(i * 1.257) * s, 0.25], [1, 1, 0.5])); g.add(k.ball(s * 0.5, y, [x, q, 0.32])); } return g;
}, [92, 74], 0.12);
const ring = lost('ring', (k) => {
  const m = k.mat(GOLD), a = k.mat(['#2f6fc0', '#4aa4e8', '#8ad4fa', '#d0f4ff', '#ffffff'], { glow: 0.3 }), g = k.group([0, 1.5, 0], k.torus(1.35, 0.2, m, [0, 0, 0]));
  g.add(k.tube(0.45, 0.62, 0.34, m, [0, 1.3, 0]), k.tube(0.12, 0.85, 0.55, a, [0, 1.45, 0], 8), k.tube(0.85, 0.5, 0.36, a, [0, 2, 0], 8)); for (let i = 0; i < 4; i++) g.add(k.ball(0.13, m, [cos(i * 1.57 + 0.78) * 0.72, 1.98, sin(i * 1.57 + 0.78) * 0.72])); return g;
}, [64, 80], -0.24);
const marbles = lost('murmeln', (k) => {
  const g = k.group(), M: [number, number, number, number, string, string][] = [[-0.95, 0.95, 0, 0.95, '#6fc0f0', '#ffffff'], [0.85, 0.75, 0.3, 0.75, '#ff9cc4', '#ffe58a'], [0.1, 0.42, 1.0, 0.42, '#9ae08a', '#ffffff'], [2.0, 0.5, -0.1, 0.5, '#c79bff', '#7ae8e0']];
  for (const [x, y, z, r, a, b] of M) { const p = k.mat(a, { glow: 0.25 }), q = k.mat(b, { glow: 0.35 }); g.add(k.sdf(S.ball(0, 0, 0, r), (u, v, w) => (abs(sin((v / r) * 2.6 + atan2(w, u) * 1.5)) < 0.32 ? q : p), [[-r - 0.1, -r - 0.1, -r - 0.1], [r + 0.1, r + 0.1, r + 0.1]], 0.06, [x, y, z])); } return g;
}, [82, 46]);
const boat = lost('schiffchen', (k) => {
  const h = k.mat('#e2574c'), w = k.mat('#fff6e6'), b = k.mat('#4a7fc0'), wood = k.mat('#a9764a'), g = k.group();
  g.add(k.sdf(S.cut(S.egg(0, 0.95, 0, 1.75, 0.95, 0.75), S.box(0, 1.75, 0, 2.2, 0.8, 1)), (_x, y) => (y > 0.74 ? w : h), [[-2, -0.1, -0.9], [2, 1.1, 0.9]], 0.06), k.tube(0.09, 0.08, 3.1, wood, [0.1, 0.8, 0]));
  const sail = (p: [number, number][], m: ReturnType<Kit['mat']>) => { const s = new THREE.Shape(); p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return k.geo(new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false }), m, [0, 0, 0]); };
  g.add(sail([[0.25, 1.15], [1.6, 1.15], [0.25, 3.7]], w), sail([[-0.05, 1.3], [-1.2, 1.3], [-0.05, 3.3]], b), sail([[0.1, 3.9], [0.75, 4.1], [0.1, 4.35]], h)); return g;
}, [72, 88], 0.17);
const glass = lost('zahnputzbecher', (k) => {
  const c = k.mat(['#6f7fc8', '#94a8e8', '#c0d0fa', '#e6f0ff', '#ffffff']), s = k.mat('#ffd45a'), a = k.mat('#ff8fa8'), b = k.mat('#7ad0b0'), w = k.mat('#ffffff'), g = k.group();
  g.add(k.lathe([[0.85, 0], [1, 0.1], [1.12, 2], [1, 2], [0.95, 1.8]], (x, y, z) => { const u = atan2(x, z) * 2.4, v = ((u % 1) + 1) % 1 - 0.5; return hypot(v * 1.1, y - 1.05) < 0.26 ? s : c; }));
  for (const [x, r, m] of [[-0.35, 0.22, a], [0.4, -0.26, b]] as const) { const t = k.group([x, 0.6, 0], k.sdf(S.box(0, 1.7, 0, 0.15, 1.7, 0.1, 0.1), m, [[-0.3, -0.1, -0.25], [0.3, 3.55, 0.25]], 0.05), k.box(0.4, 0.75, 0.26, w, [0.24, 2.95, 0])); t.rotation.z = r; g.add(t); } g.add(eyes(k, 0.3, 0.6, 0.98, 0.08), cheeks(k, 0.5, 0.45, 0.88, 0.1)); return g;
}, [70, 88], -0.1);
const horn = lost('grammophon', (k) => {
  const w = k.mat('#9a5f42'), d = k.mat('#6d3f34'), m = k.mat(GOLD), v = k.mat('#33304a'), r = k.mat('#e2574c'), g = k.group([0, 0, 0], k.box(2.4, 0.9, 1.6, (_x, y) => (abs(y) > 0.33 ? d : w), [0, 0.45, 0]), k.tube(0.85, 0.85, 0.1, v, [-0.1, 0.92, 0]), k.tube(0.28, 0.28, 0.12, r, [-0.1, 0.93, 0]));
  g.add(k.sdf(S.limb([-1.0, 0.9, -0.3], [-0.9, 2.1, -0.2], 0.12, 0.16), m, [[-1.4, 0.7, -0.6], [-0.6, 2.4, 0.1]], 0.04)); const h = k.lathe([[0.16, 0], [0.24, 0.6], [0.5, 1.2], [1.15, 1.75], [1.2, 1.7], [0.5, 1.1], [0.12, 0.5]], (x, y, z) => (y > 1.2 && sin(atan2(z, x) * 8) > 0.2 ? r : m), [-0.95, 2.0, -0.2]); h.rotation.z = -0.95; h.rotation.y = -0.5; g.add(h); return g;
}, [80, 84], 0.06);
const alarm = lost('wecker', (k) => {
  const c = k.mat('#e06a5a'), m = k.mat('#c9d2e8'), f = k.mat('#fff6e0', { glow: 0.2 }), d = k.mat('#3a3050', { flat: true, weight: 2 }), g = k.group([0, 1.65, 0]), body = k.tube(1.35, 1.35, 0.9, c, [0, 0, -0.45]), face = k.tube(1.12, 1.12, 0.1, f, [0, 0, 0.42]); body.rotation.x = face.rotation.x = PI / 2; g.add(body, face);
  for (const s of [-1, 1]) { const b = k.ball(0.55, m, [s * 0.85, 1.35, 0], [1, 0.75, 1]); b.rotation.z = -s * 0.6; g.add(b, k.sdf(S.limb([s * 0.7, -1.05, 0], [s * 1.05, -1.6, 0], 0.17, 0.12), m, [[-1.4, -1.9, -0.4], [1.4, -0.7, 0.4]], 0.06)); } g.add(k.tube(0.07, 0.07, 0.5, m, [0, 1.25, 0]), k.ball(0.17, m, [0, 1.8, 0]));
  for (let i = 0; i < 12; i++) { const a = (i * PI) / 6; g.add(k.ball(i % 3 ? 0.05 : 0.09, d, [sin(a) * 0.9, cos(a) * 0.9, 0.55])); } for (const [l, a] of [[0.5, -1.1], [0.72, 0.6]]) { const q = k.box(0.11, l, 0.05, d, [(sin(a) * l) / 2, (cos(a) * l) / 2, 0.56]); q.rotation.z = -a; g.add(q); } g.add(eyes(k, 0.34, -0.3, 0.55, 0.09)); return g;
}, [66, 80], -0.15);
const teddy = lost('teddy', (k) => {
  const c = k.mat(['#6d4a48', '#a0705a', '#c99a74', '#e8c49a', '#fbe8c8']), l = k.mat('#f0d2a8'), n = k.mat('#4a2c38', { flat: true, weight: 3 }), b = k.mat('#6fa8e8'), g = k.group();
  g.add(k.sdf(S.melt(0.12, S.egg(0, 1, 0, 0.95, 1.0, 0.8), S.egg(0, 2.5, 0.05, 0.92, 0.8, 0.78), S.ball(-0.72, 3.15, 0, 0.36), S.ball(0.72, 3.15, 0, 0.36), S.limb([-0.7, 1.45, 0.1], [-1.25, 0.75, 0.45], 0.34, 0.3), S.limb([0.7, 1.45, 0.1], [1.25, 0.75, 0.45], 0.34, 0.3), S.limb([-0.5, 0.35, 0.3], [-0.85, 0.28, 1.15], 0.4, 0.38), S.limb([0.5, 0.35, 0.3], [0.85, 0.28, 1.15], 0.4, 0.38)), (x, y, z) => (z > 0.55 && y > 0.7 && y < 1.6 && abs(x) < 0.55 ? l : z > 1.35 ? l : c), [[-1.7, -0.2, -1], [1.7, 3.6, 1.7]], 0.08));
  g.add(k.ball(0.36, l, [0, 2.3, 0.72], [1.1, 0.85, 0.7]), k.ball(0.12, n, [0, 2.44, 0.98], [1.3, 0.9, 0.6]), eyes(k, 0.36, 2.66, 0.76, 0.1), cheeks(k, 0.6, 2.36, 0.62, 0.13)); for (const s of [-1, 1]) g.add(k.ball(0.3, b, [s * 0.32, 1.72, 0.72], [1.2, 0.8, 0.5])); g.add(k.ball(0.13, b, [0, 1.72, 0.84])); return g;
}, [74, 78], 0.1);
const lamp = lost('laterne', (k) => {
  const i = k.mat(['#3a3a68', '#565a92', '#8088bc', '#b4bce0', '#e8ecff']), l = k.mat(['#2fa8a0', '#5fe0c8', '#a0f8e0', '#e0fff4', '#ffffff'], { glow: 0.9, soft: true }), g = k.group([0, 0, 0], k.lathe([[0.95, 0], [1, 0.2], [0.8, 0.35], [0.01, 0.35]], i), k.ball(0.62, l, [0, 1.35, 0], [0.9, 1.2, 0.9]), k.lathe([[1.0, 2.3], [1.05, 2.42], [0.5, 2.95], [0.2, 3.05], [0.01, 3.1]], i), k.torus(0.36, 0.09, i, [0, 3.45, 0])), r = seeded(4);
  for (let q = 0; q < 6; q++) { const a = q * 1.047 + 0.2; g.add(k.tube(0.07, 0.07, 2.1, i, [cos(a) * 0.86, 0.3, sin(a) * 0.86])); } for (let q = 0; q < 5; q++) { const x = (r() - 0.5) * 2.2, s = 0.18 + r() * 0.16; g.add(k.tube(0.05, 0.05, 0.35, i, [x, 0, 0.9]), k.ball(s, l, [x, 0.42, 0.9], [1, 0.6, 1])); } return g;
}, [56, 76], -0.2);
const umbrella = lost('schirm', (k) => {
  const a = k.mat('#ff8fa8'), b = k.mat('#fff0dc'), w = k.mat('#a9764a'), g = k.group([0, 0, 0], k.tube(0.08, 0.08, 3.4, w, [0, 0.3, 0])); const h = k.geo(new THREE.TorusGeometry(0.32, 0.09, 8, 16, PI), w, [0.32, 0.32, 0]); h.rotation.z = PI; g.add(h, k.lathe([[1.85, 2.3], [1.7, 2.75], [1.2, 3.3], [0.6, 3.6], [0.01, 3.7], [0.01, 3.6], [1.1, 3.15], [1.75, 2.3]], (x, _y, z) => (sin(atan2(z, x) * 4) > 0 ? a : b)), k.tube(0.05, 0.03, 0.4, w, [0, 3.65, 0])); return g;
}, [124, 96], 0.5);
const kite = lost('drachen', (k) => {
  const a = k.mat('#ffc64a'), b = k.mat('#6fc0f0'), c = k.mat('#ff8fa8'), g = k.group(), s = new THREE.Shape(); s.moveTo(0, 0.6); s.lineTo(1.35, 2.5); s.lineTo(0, 3.7); s.lineTo(-1.35, 2.5); s.closePath();
  g.add(k.geo(new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false }), (x, y) => (x * (y - 2.5) > 0 ? a : b), [0, 0, 0]), eyes(k, 0.36, 2.6, 0.14, 0.12), cheeks(k, 0.62, 2.32, 0.1, 0.12)); for (let i = 0; i < 4; i++) { const x = sin(i * 1.3) * 0.35, y = 0.35 - i * 0.42; for (const q of [-1, 1]) g.add(k.ball(0.17, i % 2 ? b : c, [x + q * 0.2, y, 0], [1.2, 0.7, 0.4])); } return g;
}, [104, 100], -0.4);
export default [teapot, key, watch, boot, can, ring, marbles, boat, glass, horn, alarm, teddy, lamp, umbrella, kite];
