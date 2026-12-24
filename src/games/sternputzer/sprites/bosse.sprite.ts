import { S, THREE, star } from '@sprites';
import { PI, abs, atan2, boss, cos, face, fluff, hypot, max, push, sin, squash } from './parts';

const mama = boss('mama', (k) => {
  const fuzz = k.mat('#a39ac4'), belly = k.mat('#cfc6e6'), ear = k.mat('#ffb3c4'), shawl = k.mat('#e8586f'), shawl2 = k.mat('#ffd2a8'), wire = k.mat('#ffcf5c', { weight: 2 }), wool = k.mat('#6fd0d8'), wool2 = k.mat('#b8f2ee'), steel = k.mat('#dfe7f4'), g = k.group();
  g.add(k.sdf(fluff(1.05, 34, 0.3, -0.1), (x, y, z) => (z > 0.62 && y < -0.2 && abs(x) < 0.62 ? belly : fuzz), [[-1.6, -1.7, -1.6], [1.6, 1.5, 1.6]], 0.07));
  const f = k.group([0, 0.42, 0], face(k, { x: 0.4, y: 0, z: 1.08, r: 0.21 }), ...[-1, 1].map((s) => k.torus(0.33, 0.045, wire, [0.4 * s, 0.0, 1.18])), k.box(0.2, 0.05, 0.05, wire, [0, 0.03, 1.24])); g.add(f);
  g.add(k.sdf(S.cut(S.egg(0, -0.32, 0, 1.42, 0.42, 1.32), S.egg(0, 0.2, 0, 1.2, 0.62, 1.1), 0.05), (x, y, z) => (Math.floor(atan2(z, x) * 5 + 20) % 2 ? shawl : shawl2), [[-1.6, -0.9, -1.5], [1.6, 0.2, 1.5]], 0.06));
  const ears = [-1, 1].map((s) => { const m = k.group([0.86 * s, 1.0, 0], k.ball(0.52, fuzz, [0.08 * s, 0.14, 0], [1, 1, 0.4]), k.ball(0.35, ear, [0.08 * s, 0.14, 0.14], [1, 1, 0.35])); g.add(m); return m; });
  const hands = [-1, 1].map((s) => { const m = k.group([1.08 * s, -0.55, 0.85], k.ball(0.27, fuzz), k.tube(0.05, 0.04, 1.3, steel, [0, -0.2, 0.12], 8), k.ball(0.1, shawl, [0, 1.12, 0.12])); m.rotation.z = -0.75 * s; g.add(m); return m; });
  const ball = k.group([0, -1.05, 1.1], k.ball(0.42, (x, y, z) => (sin(x * 7 + y * 10 + z * 4) > 0.2 ? wool2 : wool))); g.add(ball);
  return { root: k.group([0, 0, 0], g), pose: ({ a, t, clip }) => { const p = push(clip, t); squash(g, 1 + (clip === 'move' ? sin(a) * 0.04 : -p * 0.12)); ears.forEach((e, i) => (e.rotation.z = (i ? -1 : 1) * (0.08 + sin(a) * 0.12 - p * 0.3))); hands.forEach((h, i) => (h.rotation.z = (i ? -1 : 1) * (0.75 + sin(a + i * PI) * 0.18 + p * 0.5))); ball.position.y = -1.05 + p * 0.3; ball.rotation.z = a; } };
});

const wal = boss('wal', (k) => {
  const skin = k.mat('#5f8fd8'), belly = k.mat('#e8f1ff'), choc = k.mat('#8a5138'), choc2 = k.mat('#b9774e'), sprinkle = [k.mat('#ff7d9c', { weight: 1.8 }), k.mat('#ffe07a', { weight: 1.8 }), k.mat('#8ef0d0', { weight: 1.8 })], milk = k.mat(['#aab8ea', '#d5defa', '#ffffff', '#ffffff', '#ffffff']), g = k.group();
  g.add(k.sdf(S.melt(0.3, S.egg(0, 0, 0, 1.55, 1.12, 1.1), S.egg(0, -0.35, 0.3, 1.35, 0.72, 0.95)), (x, y, z) => (y < -0.28 && z > 0.1 ? (Math.floor(x * 5.5 + 30) % 2 ? belly : skin) : skin), [[-1.8, -1.35, -1.35], [1.8, 1.35, 1.5]], 0.065), face(k, { x: 0.78, y: 0.12, z: 1.02, r: 0.2, mouth: null }));
  const m2 = k.mat('#2b1d33', { flat: true, weight: 3 }); for (const s of [-1, 1]) { const b = k.box(0.42, 0.08, 0.1, m2, [0.19 * s, -0.16, 1.24]); b.rotation.z = 0.32 * s; g.add(b); }
  // Chocolate icing with sprinkles as a cap, milk pours out of the blowhole.
  g.add(k.sdf(S.cut(S.melt(0.12, S.egg(0, 0.1, 0, 1.4, 1.14, 1.0), ...[-1, -0.5, 0, 0.5, 1].map((x) => S.ball(x, 0.62 - abs(x) * 0.12, 0.72 - abs(x) * 0.25, 0.24))), S.box(0, -0.55, 0, 3, 1.05, 3), 0.1), (x, y, z) => (y > 1.05 ? choc2 : choc), [[-1.7, 0.2, -1.3], [1.7, 1.45, 1.3]], 0.06));
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.3 + (i % 4) * 0.24, x = cos(a) * r * 1.15, z = 0.15 + abs(sin(a)) * r * 0.7, y = 0.1 + 1.14 * Math.sqrt(max(0, 1 - (x / 1.4) ** 2 - (z / 1.0) ** 2)); if (y > 0.65) g.add(k.ball(0.085, sprinkle[i % 3], [x, y + 0.03, z], [1.5, 0.8, 0.8])); }
  const fins = [-1, 1].map((s) => { const m = k.group([1.35 * s, -0.3, 0.3], k.ball(0.55, skin, [0.4 * s, 0, 0], [1.1, 0.32, 0.65])); g.add(m); return m; });
  const spout = k.group([0, 1.2, 0], k.sdf(S.melt(0.14, S.limb([0, 0, 0], [0, 0.45, 0], 0.13, 0.12), S.limb([0, 0.45, 0], [0.42, 0.42, 0], 0.14, 0.17), S.limb([0, 0.45, 0], [-0.42, 0.42, 0], 0.14, 0.17)), milk, [[-0.75, -0.2, -0.3], [0.75, 0.8, 0.3]], 0.05)); g.add(spout);
  return { root: k.group([0, -0.1, 0], g), pose: ({ a, t, clip }) => { const p = push(clip, t); g.scale.set(1 + p * 0.08, 1 - p * 0.13 + (clip === 'move' ? sin(a) * 0.025 : 0), 1); g.rotation.z = clip === 'move' ? sin(a) * 0.035 : 0; fins.forEach((f, i) => (f.rotation.z = (i ? 1 : -1) * (-0.35 + sin(a) * 0.4 + p * 0.7))); spout.scale.set(1 + p * 0.5, 0.85 + sin(a * 2) * 0.12 + p * 0.7, 1); } };
}, {}, 25);

const krabbe = boss('krabbe', (k) => {
  const tin = k.mat('#b9c4d8'), red = k.mat('#e5533d'), cream = k.mat('#ffe9c4'), rust = k.mat('#c46a38'), claw = k.mat('#f07a4a'), dark = k.mat('#4a4060'), bolt = k.mat('#ffd35c', { weight: 1.6 }), g = k.group();
  const tube = new THREE.CylinderGeometry(0.92, 0.92, 2.1, 72, 60); tube.translate(0, 1.05, 0);
  const can = k.geo(tube, (x, y, z) => (y < 0.16 || y > 1.94 ? tin : hypot((y - 1.05) * 0.9, z - 0.62) < 0.55 && x > 0 ? cream : sin(y * 11 + z * 8) > 0.82 ? rust : red));
  const drum = k.group([0, 0.12, -0.1], can); can.rotation.z = PI / 2; can.position.x = 1.05; g.add(drum);
  g.add(k.sdf(S.egg(0, -0.42, 0.42, 1.18, 0.55, 0.72), claw, [[-1.35, -1.1, -0.45], [1.35, 0.25, 1.3]], 0.06), ...[-1, 1].flatMap((s) => { const b = k.box(0.2, 0.07, 0.1, k.mat('#4a1f2a', { flat: true, weight: 3 }), [0.09 * s, -0.42, 1.14]); b.rotation.z = -0.5 * s; return [b, k.ball(0.13, k.mat('#ffb7a0', { soft: true }), [0.62 * s, -0.36, 0.98], [1.2, 0.7, 0.4])]; }));
  const stalks = [-1, 1].map((s) => { const m = k.group([0.36 * s, -0.05, 0.95], k.tube(0.07, 0.06, 0.62, claw, [0, 0, 0], 8), k.ball(0.27, k.mat('#ffffff', { flat: true, weight: 1.6 }), [0, 0.78, 0]), k.ball(0.15, k.mat('#2b1d33', { flat: true, weight: 4 }), [0.02 * s, 0.76, 0.2]), k.ball(0.055, k.mat('#ffffff', { flat: true, weight: 6 }), [-0.05, 0.84, 0.33])); g.add(m); return m; });
  const arms = [-1, 1].map((s) => { const m = k.group([1.1 * s, -0.3, 0.45], k.sdf(S.limb([0, 0, 0], [0.55 * s, 0.35, 0.1], 0.15, 0.13), claw, [[-0.8, -0.25, -0.2], [0.8, 0.6, 0.35]], 0.05)); const h = k.group([0.68 * s, 0.58, 0.15], k.sdf(S.cut(S.egg(0, 0.22, 0, 0.46, 0.56, 0.27), S.limb([0.08 * s, 0.35, 0], [0.12 * s, 1, 0], 0.07, 0.22), 0.05), (_x, y) => (y > 0.5 ? cream : claw), [[-0.6, -0.45, -0.35], [0.6, 0.95, 0.35]], 0.045), k.ball(0.09, bolt, [0, 0, 0.26])); m.add(h); g.add(m); return { m, h }; });
  const legs = [0, 1, 2, 3].map((i) => { const s = i % 2 ? 1 : -1, m = k.group([(0.6 + Math.floor(i / 2) * 0.35) * s, -0.75, 0.3], k.sdf(S.melt(0.05, S.limb([0, 0, 0], [0.35 * s, -0.05, 0], 0.11, 0.1), S.limb([0.35 * s, -0.05, 0], [0.5 * s, -0.45, 0], 0.1, 0.04)), i > 1 ? claw : dark, [[-0.7, -0.6, -0.2], [0.7, 0.2, 0.2]], 0.045)); g.add(m); return m; });
  return { root: k.group([0, 0, 0], g), pose: ({ a, t, clip }) => { const p = push(clip, t); g.position.y = clip === 'move' ? abs(sin(a)) * 0.06 : p * 0.1; arms.forEach(({ m, h }, i) => { const s = i ? 1 : -1; m.rotation.z = s * (sin(a + i * 1.5) * 0.13 + p * 0.45); h.rotation.z = -s * (0.15 + sin(a * 2) * 0.1 + p * 0.5); h.scale.setScalar(1 + p * 0.2); }); stalks.forEach((m, i) => (m.rotation.z = (i ? -1 : 1) * (0.1 + sin(a + i) * 0.1))); legs.forEach((m, i) => (m.rotation.z = sin(a * 2 + i * 1.6) * 0.22)); } };
}, {}, 25);

const tinto = boss('tinto', (k) => {
  const skin = k.mat('#e8608f'), light = k.mat('#ffb0c8'), beret = k.mat('#3f3a8c'), wood = k.mat('#e0a860'), g = k.group();
  const paints = ['#ffd23f', '#4fd6c8', '#8a6cf5', '#ff8a3d', '#6fd06a', '#5aa8ff'].map((c) => k.mat(c, { weight: 1.5 }));
  g.add(k.sdf(S.melt(0.28, S.egg(0, 0.35, -0.05, 1.0, 0.98, 0.88), S.egg(0, -0.28, 0.1, 0.78, 0.5, 0.72)), (x, y, z) => (z > 0.45 && y < -0.2 ? light : sin(x * 6 + 1) * sin(y * 6) * cos(z * 5) > 0.62 ? light : skin), [[-1.25, -1, -1.15], [1.25, 1.55, 1.15]], 0.06), face(k, { x: 0.38, y: 0.22, z: 0.84, r: 0.2, mouth: 'o' }));
  for (const s of [-1, 1]) { const m = k.sdf(S.limb([0.04 * s, -0.08, 0.95], [0.34 * s, 0.0, 0.9], 0.06, 0.02), beret, [[-0.5, -0.25, 0.7], [0.5, 0.2, 1.15]], 0.035); g.add(m); }
  const hat = k.group([0.18, 1.2, 0], k.ball(0.78, beret, [0, 0, 0], [1.1, 0.32, 1]), k.ball(0.1, beret, [0, 0.28, 0], [0.7, 1.4, 0.7])); hat.rotation.z = -0.22; g.add(hat);
  const arms = [0, 1, 2, 3, 4, 5].map((i) => {
    const s = i % 2 ? 1 : -1, r = Math.floor(i / 2), m = k.group([(0.62 - r * 0.12) * s, -0.45 - r * 0.12, 0.35 + r * 0.12], k.sdf(S.melt(0.1, S.limb([0, 0, 0], [0.5 * s, -0.22, 0], 0.22, 0.17), S.limb([0.5 * s, -0.22, 0], [0.92 * s, 0.12, 0], 0.17, 0.12), S.limb([0.92 * s, 0.12, 0], [0.86 * s, 0.38, 0], 0.12, 0.08)), skin, [[-1.2, -0.5, -0.3], [1.2, 0.6, 0.3]], 0.05));
    const b = k.group([0.86 * s, 0.36, 0.08], k.tube(0.05, 0.05, 0.62, wood, [0, -0.15, 0], 8), k.sdf(S.limb([0, 0, 0], [0, 0.24, 0], 0.12, 0.02), paints[i], [[-0.2, -0.15, -0.2], [0.2, 0.35, 0.2]], 0.035, [0, 0.52, 0])); b.rotation.z = -s * (0.2 + r * 0.25); m.add(b); m.rotation.z = -s * (0.05 + r * 0.42); g.add(m); return { m, z: m.rotation.z, s };
  });
  return { root: k.group([0, -0.1, 0], g), pose: ({ a, t, clip }) => { const p = push(clip, t); g.position.y = sin(a) * 0.05; hat.position.y = 1.2 + p * 0.2; g.scale.set(1 + p * 0.05, 1 - p * 0.08, 1); arms.forEach((q, i) => (q.m.rotation.z = q.z + q.s * (sin(a + i * 1.05) * 0.16 + p * 0.55))); } };
}, {}, 25);

const yeti = boss('yeti', (k) => {
  const fur = k.mat('#e9f2ff'), skin = k.mat('#7fa8e8'), horn = k.mat('#ffd9a0'), scarf = k.mat('#ff7a59'), scarf2 = k.mat('#ffd35c'), ice = k.mat(['#4f8ad4', '#7fbcf2', '#b9e4ff', '#e6f8ff', '#ffffff'], { glow: 0.15 }), brow = k.mat('#c5d6f2'), g = k.group();
  const tufts = Array.from({ length: 26 }, (_, i) => { const h = 1 - ((i + 0.5) / 26) * 2, a = i * 2.39996, q = Math.sqrt(1 - h * h); return S.ball(cos(a) * q * 1.12, h * 1.12 - 0.05, sin(a) * q * 0.9, 0.24); });
  g.add(k.sdf(S.melt(0.18, S.egg(0, 0, 0, 1.18, 1.22, 0.95), ...tufts), (x, y, z) => (z > 0.55 && hypot(x * 0.82, (y - 0.42) * 1.15) < 0.55 ? skin : fur), [[-1.6, -1.6, -1.4], [1.6, 1.6, 1.4]], 0.065), face(k, { x: 0.33, y: 0.5, z: 1.03, r: 0.18, lid: brow, tilt: 0.3, blush: '#ffb0c8', mouth: null }));
  const mouth = k.mat('#2f3f78', { flat: true, weight: 2.5 }), tooth = k.mat('#ffffff', { flat: true, weight: 4 }), jaw = k.group([0, 0.17, 1.1], k.ball(0.2, mouth, [0, 0, 0], [1.4, 0.8, 0.4]), k.box(0.09, 0.13, 0.08, tooth, [-0.12, 0.06, 0.08]), k.box(0.09, 0.13, 0.08, tooth, [0.12, 0.06, 0.08])); g.add(jaw);
  const band = k.geo(new THREE.TorusGeometry(1.02, 0.2, 10, 40), (x, y) => (Math.floor(atan2(y, x) * 4 + 20) % 2 ? scarf : scarf2), [0, -0.34, 0.05]); band.rotation.x = PI / 2 + 0.12; band.scale.set(1.08, 1, 1); g.add(band);
  for (const s of [-1, 1]) g.add(k.sdf(S.melt(0.06, S.limb([0.55 * s, 1.0, 0], [0.98 * s, 1.18, 0], 0.17, 0.13), S.limb([0.98 * s, 1.18, 0], [1.08 * s, 1.55, 0], 0.13, 0.03)), horn, [[-1.3, 0.7, -0.3], [1.3, 1.7, 0.3]], 0.05));
  const arms = [-1, 1].map((s) => { const m = k.group([1.1 * s, 0.1, 0.25], k.sdf(S.melt(0.16, S.limb([0, 0, 0], [0.42 * s, -0.5, 0.2], 0.33, 0.35), S.ball(0.5 * s, -0.72, 0.28, 0.34)), (_x, y) => (y < -0.85 ? skin : fur), [[-1, -1.2, -0.45], [1, 0.45, 0.8]], 0.06)); for (let i = 0; i < 3; i++) { const c = k.tube(0.11, 0.01, 0.46, ice, [(0.28 + i * 0.2) * s, -0.62, 0.55 - abs(i - 1) * 0.08], 7); c.rotation.z = PI; m.add(c); } g.add(m); return m; });
  return { root: k.group([0, 0, 0], g), pose: ({ a, t, clip }) => { const p = push(clip, t); squash(g, 1 + (clip === 'move' ? sin(a) * 0.035 : p * 0.07)); arms.forEach((m, i) => (m.rotation.z = (i ? 1 : -1) * (0.08 + sin(a + i * PI) * 0.12 + p * 1.5))); jaw.scale.set(1 + p * 0.3, 0.7 + p * 1.1, 1); } };
}, {}, 24);

const schmuddel = boss('schmuddel', (k) => {
  const hole = k.mat(['#0b0719', '#120c29', '#1b1240', '#2b1d61', '#45309a']), hot = k.mat(['#b83a7c', '#ff6b7f', '#ffab5a', '#ffe48a', '#ffffff'], { glow: 0.9 }), cool = k.mat(['#5535c0', '#8555f0', '#bd86ff', '#ecc8ff', '#ffffff'], { glow: 0.7 }), sock = [k.mat('#ff7d8c'), k.mat('#6fd0d8'), k.mat('#ffd35c')], cream = k.mat('#fff0dd'), core = k.mat('#fff2a8', { flat: true, glow: 1, weight: 2 }), g = k.group();
  const disks = ([[1.42, 0.13, hot, 0], [1.7, 0.1, cool, 1], [1.95, 0.06, hot, 2]] as const).map(([r, w, m, i]) => { const d = k.group([0, 0, 0], k.geo(new THREE.TorusGeometry(r, w, 10, 60), (x, y) => (sin(atan2(y, x) * (3 + i) + r * 5) > -0.45 ? m : hole))), t = k.group([0, 0, 0], d); t.rotation.x = 1.8; t.rotation.y = 0.1; g.add(t); return d; });
  g.add(k.ball(1.12, hole), face(k, { x: 0.42, y: 0.25, z: 0.98, r: 0.23, color: '#fff3c0', shine: '#ffffff', glow: 1, blush: '#ff7ab0', mouth: null }));
  // Pupils make the big glowing eyes friendly.
  const pupil = k.mat('#2b1240', { flat: true, weight: 5 }); const pupils = [-1, 1].map((s) => { const m = k.ball(0.11, pupil, [0.42 * s, 0.24, 1.12]); g.add(m); return m; });
  const mouth = k.group([0, -0.22, 1.02], k.ball(0.3, k.mat('#ff5f8f', { flat: true, weight: 2, glow: 0.6 }), [0, 0, 0], [1.2, 0.62, 0.3]), k.cookie(star(5, 0.17, 0.08), 0.05, core, [0, 0, 0.12])); g.add(mouth);
  const crown = [0, 1, 2, 3, 4].map((i) => { const m = k.group([(i - 2) * 0.36, 1.02 - abs(i - 2) * 0.12, 0.25], k.sdf(S.melt(0.1, S.limb([0, 0, 0], [0, 0.42, 0], 0.13, 0.13), S.limb([0, 0.46, 0], [0.2, 0.52, 0], 0.13, 0.11)), (x, y) => (y > 0.44 ? cream : Math.floor(y * 9 + 5) % 2 ? cream : sock[i % 3]), [[-0.25, -0.2, -0.25], [0.45, 0.75, 0.25]], 0.04)); m.rotation.z = -(i - 2) * 0.28; g.add(m); return m; });
  return { root: k.group([0, 0, 0], g), pose: ({ a, t, clip, frame }) => { const p = push(clip, t); disks.forEach((d, i) => (d.rotation.z = (clip === 'move' ? t : 0) * ((PI * 2) / (3 + i)) * (i % 2 ? -1 : 1))); g.scale.setScalar(1 + p * 0.09 + (clip === 'move' ? sin(a) * 0.02 : 0)); crown.forEach((c, i) => (c.rotation.z = -(i - 2) * 0.28 + sin(a + i) * 0.16)); mouth.scale.set(0.9 + p * 0.5, 0.55 + p * 1.1, 1); pupils.forEach((m, i) => (m.position.x = 0.42 * (i ? 1 : -1) + sin(a) * 0.05)); void frame; } };
}, {}, 25);

export default [mama, wal, krabbe, tinto, yeti, schmuddel];
