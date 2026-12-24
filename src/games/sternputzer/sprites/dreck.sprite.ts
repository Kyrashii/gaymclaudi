import { S, THREE, star } from '@sprites';
import { PI, abs, atan2, cos, face, fluff, foe, hypot, max, sin, squash } from './parts';

/* ------------------------------------------------ Staubgürtel */
const wollmaus = foe('wollmaus', (k) => {
  const fuzz = k.mat('#a79fc0'), ear = k.mat('#ffb3c4'), g = k.group();
  g.add(k.sdf(fluff(0.56, 16, 0.2), fuzz, [[-0.95, -0.95, -0.95], [0.95, 0.95, 0.95]], 0.055), face(k, { x: 0.22, y: 0.06, z: 0.62, r: 0.15 }));
  const ears = [-1, 1].map((s) => { const m = k.group([0.46 * s, 0.54, 0], k.ball(0.3, fuzz, [0.05 * s, 0.1, 0], [1, 1, 0.45]), k.ball(0.19, ear, [0.05 * s, 0.1, 0.1], [1, 1, 0.4])); g.add(m); return m; });
  const tail = k.group([0, -0.4, -0.4], k.sdf(S.melt(0.05, S.limb([0, 0, 0], [0.5, 0.2, -0.2], 0.07, 0.06), S.limb([0.5, 0.2, -0.2], [0.75, 0.6, -0.2], 0.06, 0.05)), ear, [[-0.2, -0.2, -0.4], [1, 0.8, 0.2]], 0.045)); g.add(tail);
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { squash(g, 1 + sin(a) * 0.09); ears.forEach((e, i) => (e.rotation.z = (i ? -1 : 1) * (0.1 + sin(a) * 0.18))); tail.rotation.z = sin(a) * 0.4; } };
}, { xl: 25 });

const socke = foe('socke', (k) => {
  const a1 = k.mat('#ff7d8c'), a2 = k.mat('#fff0dd'), heel = k.mat('#58c7c2'), g = k.group();
  const paint = (x: number, y: number, z: number) => (z > 0.12 && y > -0.12 && y < 0.5 ? a2 : y > 0.42 || x > 0.42 || hypot(x + 0.18, y + 0.42) < 0.24 ? heel : Math.floor((y - x * 0.9 + 3) * 4.4) % 2 ? a1 : a2);
  g.add(k.sdf(S.melt(0.2, S.limb([-0.08, 0.62, 0], [-0.08, -0.22, 0], 0.33, 0.31), S.limb([-0.08, -0.28, 0], [0.46, -0.38, 0], 0.32, 0.29)), paint, [[-0.65, -0.95, -0.6], [1, 1.1, 0.6]], 0.045), k.torus(0.33, 0.1, heel, [-0.08, 0.66, 0])); g.children[1].rotation.x = PI / 2;
  const f = k.group([-0.08, 0.22, 0], face(k, { x: 0.15, y: 0, z: 0.32, r: 0.115, mouth: 'o' })); g.add(f);
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { g.rotation.z = sin(a) * 0.22; squash(g, 1 + cos(a * 2) * 0.05); } };
});

const kruemel = foe('kruemel', (k) => {
  const crust = k.mat('#d79a55'), choc = k.mat('#7a4636'), crumb = k.mat('#f0c078'), g = k.group();
  const f = S.melt(0.1, S.box(0, 0, 0, 0.6, 0.52, 0.48, 0.2), S.ball(0.38, 0.4, 0, 0.3), S.ball(-0.45, -0.3, 0.1, 0.32), S.ball(-0.3, 0.45, -0.1, 0.26));
  const chips: [number, number, number][] = [[0.42, 0.44, 0.3], [-0.5, 0.2, 0.42], [0.55, -0.3, 0.4], [-0.1, 0.62, 0.2], [-0.52, -0.42, 0.42]];
  g.add(k.sdf(f, (x, y, z) => (chips.some(([a, b, c]) => hypot(x - a, y - b, (z - c) * 0.6) < 0.16) ? choc : sin(x * 9) * sin(y * 8 + 1) > 0.6 ? crumb : crust), [[-1, -0.9, -0.8], [1, 0.95, 0.8]]), face(k, { x: 0.2, y: 0.02, z: 0.5, r: 0.13, mouth: 'grump', lid: crust, tilt: 0.3 }));
  const bits = [0, 1, 2].map((i) => { const m = k.ball(0.09, i % 2 ? choc : crumb); g.add(m); return m; });
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { g.rotation.z = sin(a) * 0.14; bits.forEach((b, i) => { const q = a + i * 2.1; b.position.set(cos(q) * 0.98, sin(q) * 0.8, 0.1); }); } };
}, { scale: 14.5 });

/* ------------------------------------------------ Milchstraße */
const keks = foe('keks', (k) => {
  const dough = k.mat('#c98549'), cream = k.mat('#fff0d6'), jam = k.mat('#ff5f7a'), g = k.group(), wheel = k.group();
  wheel.add(k.cookie(star(12, 0.86, 0.74), 0.24, dough), k.cookie(star(12, 0.68, 0.6), 0.32, cream), k.ball(0.42, jam, [0, 0, 0.12], [1, 1, 0.45]));
  g.add(wheel, face(k, { x: 0.15, y: 0.03, z: 0.33, r: 0.1, blush: null }));
  return { root: k.group([0, 0, 0], g), pose: ({ t, a }) => { wheel.rotation.z = (t * PI) / 6; g.rotation.y = sin(a) * 0.2; } };
}, { scale: 14, pitch: 12 });

const milch = foe('milch', (k) => {
  const milk = k.mat(['#8d9bd8', '#b9c4ef', '#e4eafc', '#ffffff', '#ffffff']), g = k.group();
  g.add(k.sdf(S.melt(0.25, S.ball(0, -0.18, 0, 0.55), S.limb([0, 0.1, 0], [0, 0.82, 0], 0.32, 0.05)), milk, [[-0.75, -0.9, -0.75], [0.75, 1, 0.75]]), face(k, { x: 0.2, y: -0.12, z: 0.47, r: 0.13 }));
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { squash(g, 1 + sin(a) * 0.14); g.rotation.z = sin(a) * 0.08; } };
}, { scale: 12.5 });

const baerchen = foe('baerchen', (k) => {
  const gum = k.mat(['#b03a2c', '#dc5540', '#f97f55', '#ffb27d', '#ffe3b8']), g = k.group();
  g.add(k.sdf(S.melt(0.12, S.egg(0, -0.28, 0, 0.5, 0.52, 0.42), S.ball(0, 0.42, 0.04, 0.44), S.ball(0.34, 0.78, 0, 0.17), S.ball(-0.34, 0.78, 0, 0.17), S.ball(0, 0.32, 0.36, 0.18), S.ball(0.3, -0.72, 0.2, 0.22), S.ball(-0.3, -0.72, 0.2, 0.22)), gum, [[-0.85, -1.1, -0.65], [0.85, 1.1, 0.75]]), face(k, { x: 0.19, y: 0.5, z: 0.42, r: 0.1, blush: null, mouth: null }), k.ball(0.07, k.mat('#5a1f22', { flat: true, weight: 3 }), [0, 0.38, 0.55]));
  const arms = [-1, 1].map((s) => { const m = k.group([0.42 * s, -0.08, 0.1], k.ball(0.18, gum, [0.14 * s, 0.03, 0.12], [1.2, 0.9, 1])); g.add(m); return m; });
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { squash(g, 1 + sin(a) * 0.07); arms.forEach((m, i) => (m.rotation.z = (i ? 1 : -1) * sin(a + i * PI) * 0.6)); } };
}, { xl: 25 });

/* ------------------------------------------------ Rostringe */
const schraube = foe('schraube', (k) => {
  const steel = k.mat('#a8b4cc'), rust = k.mat('#d9783f'), slot = k.mat('#4a4a66', { weight: 2 }), g = k.group(), spin = k.group();
  spin.add(k.tube(0.05, 0.24, 1.15, (x, y, z) => ((y * 5.2 + atan2(z, x) / (PI * 2) + 5) % 1 < 0.45 ? rust : steel), [0, -1, 0], 20)); g.add(spin, k.ball(0.55, steel, [0, 0.32, 0], [1, 0.68, 1]), k.box(0.72, 0.12, 0.12, slot, [0, 0.66, 0.05]), face(k, { x: 0.18, y: 0.28, z: 0.48, r: 0.105, lid: rust, tilt: 0.5 }));
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { spin.rotation.y = a; g.rotation.z = sin(a) * 0.12; } };
}, { scale: 12, fps: 14 });

const dose = foe('dose', (k) => {
  const tin = k.mat('#b4bfd4'), label = k.mat('#e8584f'), cream = k.mat('#ffe9c4'), lidM = k.mat('#dfe7f4'), rust = k.mat('#c9713e'), g = k.group();
  g.add(k.tube(0.56, 0.56, 1.25, (x, y, z) => (y < 0.1 || y > 1.14 ? tin : y > 0.24 && y < 0.98 ? (z > 0.42 && abs(x) < 0.4 ? cream : label) : sin(x * 9 + y * 7) > 0.75 ? rust : tin), [0, -0.68, 0], 28), face(k, { x: 0.17, y: 0, z: 0.55, r: 0.12, mouth: 'grump' }));
  const lid = k.group([0, 0.58, -0.5], k.tube(0.57, 0.57, 0.07, lidM, [0, 0, 0.5], 24), k.torus(0.13, 0.04, tin, [0, 0.12, 0.7])); g.add(lid);
  const arms = [-1, 1].map((s) => { const m = k.group([0.56 * s, -0.05, 0], k.tube(0.07, 0.07, 0.36, tin, [0.1 * s, -0.1, 0], 8), k.torus(0.15, 0.06, rust, [0.12 * s, 0.38, 0])); g.add(m); return m; });
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { lid.rotation.x = -0.25 - max(0, sin(a)) * 0.45; arms.forEach((m, i) => (m.rotation.z = (i ? -1 : 1) * (0.5 + sin(a + i * 2) * 0.3))); g.rotation.z = sin(a) * 0.06; } };
}, { xl: 25, scale: 14 });

const satellit = foe('satellit', (k) => {
  const gold = k.mat('#f0b84a'), hull = k.mat('#d6dcec'), panel = k.mat('#4a72c9'), grid = k.mat('#9cc2ff', { weight: 1.3 }), red = k.mat('#ff5d5d', { flat: true, glow: 1, weight: 2 }), g = k.group();
  g.add(k.ball(0.5, (_x, y) => (abs(y) < 0.12 ? gold : hull)), face(k, { x: 0.18, y: 0.02, z: 0.45, r: 0.115, lid: hull, tilt: -0.25, mouth: null }));
  const wings = [-1, 1].map((s) => { const m = k.group([0.48 * s, 0, 0], k.tube(0.05, 0.05, 0.3, hull, [0, 0, 0], 8), k.geo(new THREE.BoxGeometry(0.92, 0.72, 0.07, 18, 14, 1), (x, y) => ((x + 0.46) % 0.3 < 0.055 || abs(y) < 0.04 ? grid : panel), [0.72 * s, 0, 0])); m.children[0].rotation.z = -s * PI / 2; g.add(m); return m; });
  const dish = k.group([0, 0.46, 0], k.tube(0.05, 0.05, 0.2, hull, [0, 0, 0], 8), k.lathe([[0.02, 0.2], [0.24, 0.28], [0.36, 0.44]], gold), k.ball(0.09, red, [0, 0.48, 0])); g.add(dish);
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { wings.forEach((w) => (w.rotation.x = 0.35 + sin(a) * 0.35)); dish.rotation.z = sin(a) * 0.35; } };
}, { scale: 14 });

/* ------------------------------------------------ Tintennebel */
const klecks = foe('klecks', (k) => {
  const ink = k.mat(['#231a56', '#36298a', '#5340c4', '#8b78f0', '#d2c8ff']), g = k.group();
  g.add(k.sdf(S.melt(0.22, S.egg(0, 0, 0, 0.6, 0.52, 0.5), ...[0, 1, 2, 3, 4, 5, 6].map((i) => { const a = (i / 7) * PI * 2 + 0.3, r = 0.66 + (i % 3) * 0.1; return S.ball(cos(a) * r, sin(a) * r * 0.9, 0, 0.17 - (i % 2) * 0.04); })), ink, [[-1.1, -1.05, -0.7], [1.1, 1.05, 0.7]]), face(k, { x: 0.21, y: 0.05, z: 0.46, r: 0.15, color: '#ffffff', shine: '#231a56', blush: '#ff8fd0' }));
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { g.scale.set(1 + sin(a) * 0.1, 1 - sin(a) * 0.1, 1); g.rotation.z = sin(a) * 0.12; } };
}, { xl: 24 });

const flieger = foe('flieger', (k) => {
  const paper = k.mat('#f4f1fb'), line = k.mat('#7fb4ff', { weight: 1.3 }), fold = k.mat('#c3bfe0'), g = k.group();
  const tri = (pts: number[]) => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute([...pts, ...pts.slice(0, 3), ...pts.slice(6, 9), ...pts.slice(3, 6)], 3)); b.computeVertexNormals(); return b; };
  for (const s of [-1, 1]) g.add(k.geo(tri([0, -0.95, 0.1, 0.9 * s, 0.75, 0.25, 0.08 * s, 0.6, 0.02]), paper), k.geo(tri([0, -0.95, 0.1, 0.1 * s, 0.6, 0, 0, 0.55, 0.5]), fold), k.box(0.05, 0.7, 0.04, line, [0.42 * s, 0.22, 0.2]));
  g.children.filter((_, i) => i % 3 === 2).forEach((b, i) => (b.rotation.z = (i ? 1 : -1) * 0.46));
  g.add(face(k, { x: 0.18, y: 0.12, z: 0.4, r: 0.12, mouth: null }));
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { g.rotation.y = sin(a) * 0.35; } };
}, { scale: 13, pitch: 10 });

const qualle = foe('qualle', (k) => {
  const bell = k.mat(['#4a2a8c', '#7a45c4', '#b673ee', '#e2aeff', '#fff0ff'], { glow: 0.25 }), spot = k.mat('#ffd0f4', { weight: 1.5, glow: 0.5 }), g = k.group([0, 0.2, 0]);
  const dome = k.group([0, 0, 0], k.sdf(S.cut(S.egg(0, 0, 0, 0.74, 0.66, 0.66), S.box(0, -0.72, 0, 1, 0.55, 1), 0.12), (x, y, z) => (y > 0.15 && hypot((x * 3.1) % 1 - 0.5 * Math.sign(x), (y * 3) % 1 - 0.5) < 0.24 && z > 0 ? spot : bell), [[-0.95, -0.4, -0.85], [0.95, 0.85, 0.85]])); g.add(dome, face(k, { x: 0.23, y: 0.06, z: 0.62, r: 0.13 }));
  const arms = [0, 1, 2, 3, 4].map((i) => { const m = k.group([(i - 2) * 0.26, -0.18, 0.1 - abs(i - 2) * 0.05], k.sdf(S.melt(0.05, S.limb([0, 0, 0], [0.08, -0.42, 0], 0.1, 0.08), S.limb([0.08, -0.42, 0], [-0.05, -0.84, 0], 0.08, 0.05)), i % 2 ? bell : spot, [[-0.3, -1, -0.2], [0.3, 0.15, 0.2]], 0.045)); g.add(m); return m; });
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { dome.scale.set(1 + sin(a) * 0.08, 1 - sin(a) * 0.1, 1); arms.forEach((m, i) => (m.rotation.z = sin(a + i * 0.9) * 0.3)); g.position.y = 0.2 + cos(a) * 0.05; } };
}, { scale: 14.5, fps: 7 });

/* ------------------------------------------------ Kalkkomet */
const flocke = foe('flocke', (k) => {
  const ice = k.mat(['#4f86d0', '#7fb6ee', '#b8e0ff', '#e8f7ff', '#ffffff']), g = k.group(), wheel = k.group();
  for (let i = 0; i < 6; i++) { const m = k.group([0, 0, 0], k.box(0.17, 0.95, 0.17, ice, [0, 0.5, 0])); for (const s of [-1, 1]) { const b = k.box(0.12, 0.36, 0.14, ice, [0.13 * s, 0.74, 0]); b.rotation.z = -s * 0.8; m.add(b); } m.rotation.z = (i * PI) / 3; wheel.add(m); }
  g.add(wheel, k.ball(0.45, ice, [0, 0, 0.06], [1, 1, 0.6]), face(k, { x: 0.17, y: 0.03, z: 0.3, r: 0.11 }));
  return { root: k.group([0, 0, 0], g), pose: ({ t, a }) => { wheel.rotation.z = (t * PI) / 3; g.position.y = sin(a) * 0.04; } };
}, { scale: 12.5, pitch: 10 });

const zapfen = foe('zapfen', (k) => {
  const ice = k.mat(['#3f78c4', '#6aa8e8', '#a5d8fb', '#def4ff', '#ffffff']), snow = k.mat('#f6fbff'), g = k.group();
  g.add(k.sdf(S.melt(0.1, S.limb([0, 0.4, 0], [0, -1.1, 0], 0.42, 0.03), S.limb([0.3, 0.45, 0], [0.34, -0.3, 0], 0.17, 0.03), S.limb([-0.3, 0.45, 0], [-0.36, -0.1, 0], 0.17, 0.03)), ice, [[-0.7, -1.2, -0.55], [0.7, 0.95, 0.55]]), k.sdf(S.melt(0.12, S.ball(0, 0.68, 0, 0.36), S.ball(0.34, 0.56, 0, 0.24), S.ball(-0.34, 0.56, 0, 0.24)), snow, [[-0.75, 0.2, -0.5], [0.75, 1.15, 0.5]]), face(k, { x: 0.16, y: 0.16, z: 0.37, r: 0.1, lid: snow, tilt: 0.5 }));
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { g.rotation.z = sin(a) * 0.1; } };
}, { scale: 12.5, fps: 12 });

const eule = foe('eule', (k) => {
  const down = k.mat('#e6eefa'), speck = k.mat('#92a4cc'), belly = k.mat('#ffffff'), beak = k.mat('#ffb03f', { weight: 2 }), iris = k.mat('#ffd04a', { flat: true, weight: 1.6 }), g = k.group();
  g.add(k.sdf(S.melt(0.14, S.egg(0, -0.15, 0, 0.62, 0.68, 0.52), S.ball(0, 0.4, 0.04, 0.54), S.ball(0.38, 0.84, 0, 0.1), S.ball(-0.38, 0.84, 0, 0.1)), (x, y, z) => (z > 0.28 && y < 0.1 && abs(x) < 0.4 ? (sin(x * 13) * sin(y * 12) > 0.55 ? speck : belly) : sin(x * 10 + 1) * sin(y * 10) * cos(z * 8) > 0.45 ? speck : down), [[-0.95, -1, -0.75], [0.95, 1.1, 0.8]]));
  for (const s of [-1, 1]) g.add(k.ball(0.23, iris, [0.22 * s, 0.45, 0.45], [1, 1, 0.4]));
  g.add(face(k, { x: 0.22, y: 0.45, z: 0.54, r: 0.125, mouth: null, blush: null }), k.ball(0.1, beak, [0, 0.3, 0.6], [0.8, 1.3, 1]));
  const wings = [-1, 1].map((s) => { const m = k.group([0.5 * s, 0.1, 0], k.ball(0.5, (x, y) => (sin(x * 20) * sin(y * 11) > 0.4 ? speck : down), [0.4 * s, 0, -0.05], [1.05, 0.5, 0.25])); g.add(m); return m; });
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (0.15 + sin(a) * 0.55))); g.position.y = -sin(a) * 0.07; } };
}, { xl: 24, scale: 14 });

/* ------------------------------------------------ Das schwarze Loch */
const motte = foe('motte', (k) => {
  const fuzz = k.mat('#c9a4d8'), wing = k.mat('#8a5aa8'), ring = k.mat('#ffcf7a', { weight: 1.6 }), g = k.group();
  g.add(k.sdf(fluff(0.36, 9, 0.13), fuzz, [[-0.6, -0.6, -0.6], [0.6, 0.6, 0.6]], 0.05), face(k, { x: 0.15, y: 0.06, z: 0.42, r: 0.115, mouth: null }));
  for (const s of [-1, 1]) g.add(k.sdf(S.limb([0.1 * s, 0.3, 0.1], [0.34 * s, 0.72, 0.12], 0.045, 0.09), fuzz, [[-0.55, 0.15, -0.1], [0.55, 0.9, 0.3]], 0.04));
  const wings = [-1, 1].map((s) => { const m = k.group([0.2 * s, 0.05, -0.1], k.ball(0.52, (x, y) => { const d = hypot(x - 0.1 * s, y - 0.1); return d < 0.42 && d > 0.2 ? ring : wing; }, [0.52 * s, 0.16, 0], [1, 0.8, 0.16]), k.ball(0.32, wing, [0.36 * s, -0.36, 0], [1, 0.9, 0.2])); g.add(m); return m; });
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { wings.forEach((w, i) => (w.rotation.y = (i ? -1 : 1) * (0.15 + (sin(a) + 1) * 0.5))); g.position.y = sin(a) * 0.07; } };
}, { fps: 15, pitch: 12 });

const schatten = foe('schatten', (k) => {
  const dark = k.mat(['#160f2c', '#271b4a', '#3d2b6e', '#5b4498', '#8a70c8']), g = k.group();
  g.add(k.sdf(S.melt(0.16, S.egg(0, 0.05, 0, 0.56, 0.6, 0.46), S.limb([0.3, 0.4, 0], [0.48, 0.92, 0], 0.16, 0.04), S.limb([-0.3, 0.4, 0], [-0.48, 0.92, 0], 0.16, 0.04), S.limb([0, -0.4, 0], [0.12, -0.95, 0], 0.3, 0.04), S.limb([0.34, -0.3, 0], [0.5, -0.72, 0], 0.18, 0.03), S.limb([-0.34, -0.3, 0], [-0.46, -0.76, 0], 0.18, 0.03)), dark, [[-0.85, -1.1, -0.65], [0.85, 1.1, 0.65]]), face(k, { x: 0.22, y: 0.12, z: 0.42, r: 0.16, color: '#ffe66b', shine: '#fff9d8', glow: 1, blush: null, lid: dark, tilt: 0.35, mouth: null }));
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { g.scale.set(1 - sin(a) * 0.05, 1 + sin(a) * 0.09, 1); g.rotation.z = cos(a) * 0.08; } };
}, { xl: 25, fps: 7 });

const loechlein = foe('loechlein', (k) => {
  const hole = k.mat(['#0d0820', '#150e30', '#20164a', '#33246e', '#4f3a9c']), hot = k.mat(['#c2417a', '#ff7a7a', '#ffb45c', '#ffe48a', '#ffffff'], { glow: 0.9 }), cool = k.mat(['#5a3ac0', '#8a5cf0', '#c08aff', '#ecc8ff', '#ffffff'], { glow: 0.7 }), g = k.group(), disk = k.group();
  for (const [r, m, w] of [[0.86, hot, 0.1], [1.06, cool, 0.08]] as const) disk.add(k.geo(new THREE.TorusGeometry(r, w, 10, 40), (x, y) => (sin(atan2(y, x) * 3 + r * 6) > -0.35 ? m : hole)));
  const tilt = k.group([0, 0, 0], disk); tilt.rotation.x = 1.85; g.add(k.ball(0.62, hole), tilt, face(k, { x: 0.22, y: 0.1, z: 0.54, r: 0.14, color: '#fff3c0', shine: '#ffffff', glow: 1, mouth: 'o', blush: '#ff7ab0' }));
  return { root: k.group([0, 0, 0], g), pose: ({ t, a }) => { disk.rotation.z = (t * PI * 2) / 3; squash(g, 1 + sin(a) * 0.05); } };
}, { scale: 14, pitch: 14 });

export default [wollmaus, socke, kruemel, keks, milch, baerchen, schraube, dose, satellit, klecks, flieger, qualle, flocke, zapfen, eule, motte, schatten, loechlein].flat();
