import { S, THREE, seeded, type Kit } from '@sprites';
import { INK, PI, abs, cos, face, foe, max, rope, sin, squash, type V } from './parts';

const flameRamp = ['#e0482e', '#ff7a35', '#ffb03d', '#ffe07a', '#ffffff'];
const steamRamp = (k: Kit) => k.mat('#eef2ff', { soft: true });
/** Little clouds that rise from a point. */
function steam(k: Kit, parent: THREE.Group, at: V, n = 3, r = 0.16, up = 0.55) {
  const m = steamRamp(k), list = Array.from({ length: n }, (_, i) => { const b = k.ball(r, m); parent.add(b); return { b, i }; });
  return (t: number) => list.forEach(({ b, i }) => { const q = (t + i / n) % 1; b.position.set(at[0] + sin(q * 5 + i) * 0.07, at[1] + q * up, at[2]); b.scale.setScalar(r * sin(q * PI) + 0.01); });
}
const gloves = (k: Kit, g: THREE.Group, x: number, y: number, z: number, arm: ReturnType<Kit['mat']>, hand: ReturnType<Kit['mat']>, len = 0.3) => [-1, 1].map((s) => { const m = k.group([x * s, y, z], rope(k, [[0, 0, 0], [len * 0.8 * s, -len * 0.2, 0.04], [len * s, -len, 0.12]], 0.05, arm, 14), k.ball(0.115, hand, [len * s, -len * 1.15, 0.14])); g.add(m); return m; });

const toaster = foe('toaster', { scale: 33, canvas: 120, centerY: 0.65 }, (k) => {
  const chrome = k.mat(['#4d6a8a', '#6f93ae', '#9fc3d2', '#d3ebee', '#ffffff']), red = k.mat('#e8584f'), dark = k.mat('#4a3b58'), toast = k.mat('#d9954f'), crust = k.mat('#9c5a34'), glow = k.mat(flameRamp, { glow: 1, soft: true });
  const g = k.group([0, 0.48, 0], k.sdf(S.box(0, 0, 0, 0.68, 0.42, 0.42, 0.2), (x, y) => (abs(x) > 0.5 || y < -0.28 ? red : chrome), [[-0.85, -0.6, -0.6], [0.85, 0.6, 0.6]], 0.045));
  for (const z of [-0.13, 0.13]) g.add(k.box(0.86, 0.05, 0.13, glow, [0, 0.41, z]));
  const slices = [-0.13, 0.13].map((z) => { const s = k.sdf(S.melt(0.06, S.box(0, 0, 0, 0.3, 0.26, 0.05, 0.04), S.ball(-0.19, 0.2, 0, 0.14), S.ball(0.19, 0.2, 0, 0.14)), (x, y) => (abs(x) > 0.24 || y > 0.24 || y < -0.2 ? crust : toast), [[-0.45, -0.4, -0.2], [0.45, 0.45, 0.2]], 0.04); s.scale.z = 0.7; const p = k.group([0, 0.4, z], s); g.add(p); return p; });
  g.add(face(k, { x: 0.24, y: 0.08, z: 0.41, r: 0.13, kind: 'white', lid: dark, tilt: 0.5, mouth: 'fang', mouthY: 0.27, blush: '#ff8fa0' }));
  const lever = k.box(0.1, 0.09, 0.16, dark, [0.74, 0.1, 0.1]); g.add(lever);
  for (const s of [-1, 1]) g.add(k.ball(0.13, dark, [0.42 * s, -0.43, 0.15], [1.1, 0.6, 1.3]));
  return { root: g, pose: ({ a, u }) => { squash(g, 1 + sin(a) * 0.04); slices.forEach((s, i) => (s.position.y = 0.36 + max(0, sin(a + i)) * 0.06 + (u > 0.5 ? 0.55 : -u * 0.4))); lever.position.y = 0.1 - (u && u < 0.5 ? 0.25 : 0); } };
});

const cutlery = (name: string, build: (k: Kit, steel: ReturnType<Kit['mat']>) => THREE.Object3D, tie: string, tilt: number) => foe(name, { scale: 30, canvas: 120, centerY: 0.95, fps: 8 }, (k) => {
  const steel = k.mat(['#4f5f8a', '#7f90b8', '#b3c0dc', '#e2eaf6', '#ffffff']), cloth = k.mat(tie, { weight: 1.5 }), hand = k.mat('#fff6ea');
  const g = k.group([0, 0.12, 0], k.sdf(S.melt(0.1, S.limb([0, 0.1, 0], [0, 1.1, 0], 0.12, 0.085), S.egg(0, 0.14, 0, 0.2, 0.2, 0.12)), steel, [[-0.35, -0.2, -0.3], [0.35, 1.25, 0.3]], 0.04), build(k, steel));
  g.add(k.torus(0.13, 0.06, cloth, [0, 0.92, 0]), face(k, { x: 0.15, y: 1.3, z: 0.13, r: 0.115, kind: 'white', lid: k.mat('#7f90b8'), tilt, mouth: tilt > 0.2 ? 'fang' : 'smile', mouthY: 0.21 })); g.children.at(-2)!.rotation.x = PI / 2;
  const scarf = k.group([0.06, 0.88, 0.12], k.sdf(S.limb([0, 0, 0], [0.1, -0.3, 0.02], 0.055, 0.085), cloth, [[-0.15, -0.45, -0.15], [0.25, 0.12, 0.15]], 0.03)); g.add(scarf);
  const arms = gloves(k, g, 0.1, 0.72, 0.03, steel, hand, 0.27);
  for (const s of [-1, 1]) g.add(k.ball(0.1, hand, [0.12 * s, -0.04, 0.06], [1, 0.7, 1.4]));
  return { root: g, pose: ({ a, u }) => { g.position.y = 0.12 + abs(sin(a)) * 0.07 + u * 0.1; g.rotation.z = sin(a) * 0.07; scarf.rotation.z = cos(a) * 0.25; arms.forEach((m, i) => m.rotation.set(-u * 1.4, 0, (i ? 1 : -1) * (0.3 + sin(a) * 0.25))); } };
});
const gabel = cutlery('gabel', (k, st) => k.sdf(S.melt(0.05, S.egg(0, 1.3, 0, 0.34, 0.26, 0.12), ...[-0.25, -0.085, 0.085, 0.25].map((x) => S.limb([x, 1.38, 0], [x * 1.08, 1.86, 0.02], 0.062, 0.035))), st, [[-0.5, 0.95, -0.25], [0.5, 2, 0.25]], 0.035), '#e8584f', 0.5);
const loeffel = cutlery('loeffel', (k, st) => k.sdf(S.cut(S.egg(0, 1.42, 0, 0.4, 0.5, 0.17), S.egg(0, 1.45, 0.26, 0.32, 0.42, 0.17), 0.05), st, [[-0.55, 0.85, -0.3], [0.55, 2.05, 0.3]], 0.035), '#4f8fd0', 0.05);

const kanne = foe('kanne', { scale: 31, canvas: 130, centerY: 0.75 }, (k) => {
  const china = k.mat('#fdf3ee'), rose = k.mat('#f08aa5', { weight: 1.3 }), leaf = k.mat('#6fae7a', { weight: 1.3 }), gold = k.mat('#e8b04a', { weight: 1.4 });
  const flower = (x: number, y: number) => { for (const [fx, fy] of [[0.42, -0.12], [-0.42, -0.2], [0.05, -0.36]]) { const d = Math.hypot(x - fx, y - fy); if (d < 0.1) return rose; if (d < 0.15 && x > fx) return leaf; } return china; };
  const g = k.group([0, 0.6, 0], k.sdf(S.melt(0.1, S.egg(0, 0, 0, 0.62, 0.52, 0.55), S.egg(0, -0.46, 0, 0.36, 0.09, 0.33)), (x, y, z) => (z > 0 ? flower(x, y) : china), [[-0.8, -0.65, -0.7], [0.8, 0.65, 0.7]], 0.045));
  const lid = k.group([0, 0.44, 0], k.lathe([[0.38, 0], [0.36, 0.06], [0.2, 0.17], [0.01, 0.2]], rose), k.ball(0.09, gold, [0, 0.27, 0])); g.add(lid);
  const spout = k.sdf(S.melt(0.1, S.limb([-0.5, -0.12, 0.1], [-0.82, 0.12, 0.14], 0.15, 0.1), S.limb([-0.82, 0.12, 0.14], [-0.95, 0.4, 0.16], 0.1, 0.085)), (_x, y) => (y > 0.38 ? gold : china), [[-1.15, -0.35, -0.2], [-0.3, 0.6, 0.4]], 0.04); g.add(spout);
  const h = k.torus(0.27, 0.07, gold, [0.68, 0.05, -0.1]); h.rotation.y = 0.35; g.add(h);
  g.add(face(k, { x: 0.22, y: 0.1, z: 0.5, r: 0.11, lid: k.mat('#e5c9c9'), tilt: -0.1, mouth: 'smile', mouthY: 0.2 }));
  // Reading glasses.
  for (const s of [-1, 1]) g.add(k.torus(0.155, 0.025, gold, [0.22 * s, 0.09, 0.56])); g.add(k.box(0.13, 0.03, 0.03, gold, [0, 0.12, 0.58]));
  const puff = steam(k, g, [-0.98, 0.5, 0.16], 3, 0.13);
  return { root: g, pose: ({ a, t, u }) => { g.rotation.z = sin(a) * 0.04 + u * 0.35; g.position.y = 0.6 + u * 0.15; lid.position.y = 0.44 + max(0, sin(a * 2)) * 0.05 + u * 0.12; puff(t); } };
});

const kaese = foe('kaese', { scale: 33, canvas: 120, centerY: 0.65 }, (k) => {
  const c = k.mat('#ffc94a'), hole = k.mat('#d9922e'), rind = k.mat('#e0803a'), mould = k.mat('#7fb58a', { weight: 1.2 }), mould2 = k.mat('#a9d6ae');
  const wedge: [number, number][] = [[-0.75, -0.42], [0.75, -0.42], [0.75, 0.42], [-0.05, 0.42]];
  const holes: V[] = [[0.5, 0.2, 0.13], [0.55, -0.22, 0.09], [-0.42, -0.3, 0.08], [0.2, 0.33, 0.07]];
  const body = k.cookie(wedge, 0.66, (x, y, z) => (x > 0.7 ? rind : z > 0.33 && holes.some((h) => Math.hypot(x - h[0], y - h[1]) < h[2]) ? hole : c), [0, 0, 0], 0.07);
  const g = k.group([0, 0.52, 0]); // The flat extrusion has few triangles, so holes are little dents of their own.
  g.add(body); for (const [x, y, r] of holes) { const d = k.ball(r, hole, [x, y, 0.38], [1, 1, 0.3]); g.add(d); }
  g.add(k.sdf(S.melt(0.08, S.ball(0.5, 0.47, 0.05, 0.2), S.ball(0.26, 0.5, -0.1, 0.16), S.ball(0.66, 0.4, -0.18, 0.17), S.ball(0.68, 0.24, 0.2, 0.13)), (x, y, z) => (sin(x * 20) * sin(z * 20) > 0.3 ? mould2 : mould), [[0, 0, -0.5], [1, 0.8, 0.5]], 0.04));
  g.add(face(k, { x: 0.2, y: -0.04, z: 0.42, r: 0.125, kind: 'white', lid: k.mat('#e0a030'), tilt: 0.4, mouth: 'open', mouthY: 0.24, blush: '#ff9a6a' }));
  const flies = [0, 1].map((i) => { const m = k.ball(0.04, k.mat(INK, { weight: 3 })); g.add(m); return { m, i }; });
  for (const s of [-1, 1]) g.add(k.ball(0.12, rind, [0.34 * s, -0.48, 0.2], [1.1, 0.6, 1.2]));
  return { root: g, pose: ({ a, u }) => { squash(g, 1 + sin(a) * 0.035); g.rotation.z = -u * 0.2; flies.forEach(({ m, i }) => m.position.set(0.4 + cos(a + i * 3) * 0.4, 0.85 + sin(a * 2 + i) * 0.1, 0.1 + sin(a + i * 3) * 0.3)); } };
});

const zwiebel = foe('zwiebel', { scale: 32, canvas: 120, centerY: 0.7 }, (k) => {
  const skin = k.mat('#c78ac9'), pale = k.mat('#ecc7ea'), root = k.mat('#e9dcb8'), green = k.mat('#7dbf6a'), tear = k.mat(['#4f9fd8', '#7cc3f0', '#a8e0ff', '#e0f7ff', '#ffffff'], { weight: 1.6 });
  const stripe = (x: number, _y: number, z: number) => (sin(Math.atan2(x, z) * 9) > 0.55 ? pale : skin);
  const g = k.group([0, 0.54, 0], k.sdf(S.melt(0.16, S.egg(0, 0, 0, 0.6, 0.5, 0.56), S.limb([0, 0.4, 0], [0, 0.72, 0], 0.17, 0.08)), stripe, [[-0.8, -0.65, -0.75], [0.8, 0.95, 0.75]], 0.045));
  const top = k.group([0, 0.68, 0]); for (const [x, r] of [[-0.06, 0.45], [0.02, -0.05], [0.07, -0.55]]) { const l = k.sdf(S.limb([0, 0, 0], [0, 0.42, 0], 0.07, 0.025), green, [[-0.15, -0.12, -0.12], [0.15, 0.52, 0.12]], 0.03); l.position.x = x; l.rotation.z = r; top.add(l); } g.add(top);
  for (let i = 0; i < 7; i++) g.add(k.sdf(S.limb([0, 0, 0], [cos(i * 0.9) * 0.16, -0.14, sin(i * 0.9) * 0.16], 0.035, 0.015), root, [[-0.25, -0.22, -0.25], [0.25, 0.08, 0.25]], 0.03, [cos(i * 0.9) * 0.1, -0.46, sin(i * 0.9) * 0.1]));
  g.add(face(k, { x: 0.22, y: 0.02, z: 0.5, r: 0.14, kind: 'white', lid: k.mat('#a567a8'), tilt: -0.45, mouth: 'open', mouthY: 0.28, blush: '#ff7f9f' }));
  const tears = [-1, 1].map((s) => { const m = k.ball(0.06, tear); g.add(m); return { m, s }; });
  return { root: g, pose: ({ a, t, u }) => { squash(g, 1 + sin(a * 2) * 0.03 + (u > 0.5 ? 0.08 : 0)); top.rotation.z = sin(a) * 0.12; tears.forEach(({ m, s }) => { const q = (t * 2 + (s > 0 ? 0.5 : 0)) % 1; m.position.set((0.32 + q * 0.12) * s, -0.02 - q * 0.42 + q * (1 - q) * 0.3, 0.52); m.scale.set(0.06, 0.085, 0.05).multiplyScalar(1 - q * 0.4 + u * 0.6); }); } };
});

const pfeffer = foe('pfeffer', { scale: 32, canvas: 120, centerY: 0.8, fps: 8 }, (k) => {
  const wood = k.mat('#9c5a3c'), light = k.mat('#c9814f', { weight: 1.2 }), steel = k.mat('#c3cce0'), corn = k.mat('#3a2f46');
  const g = k.group([0, 0.05, 0], k.lathe([[0.02, 0], [0.42, 0], [0.45, 0.12], [0.36, 0.22], [0.33, 0.5], [0.4, 0.76], [0.36, 0.86], [0.02, 0.88]], (_x, y) => (abs(y - 0.17) < 0.05 || abs(y - 0.8) < 0.04 ? light : wood), [0, 0, 0], 36));
  const head = k.group([0, 0.93, 0], k.lathe([[0.02, -0.02], [0.35, 0], [0.42, 0.18], [0.36, 0.4], [0.15, 0.52], [0.02, 0.53]], wood, [0, 0, 0], 36), k.ball(0.1, steel, [0, 0.6, 0])); g.add(head);
  const crank = k.group([0, 0.62, 0], rope(k, [[0, 0, 0], [0.2, 0.1, 0], [0.42, 0.06, 0], [0.46, 0.2, 0]], 0.04, steel, 16), k.ball(0.08, k.mat('#e8584f', { weight: 1.4 }), [0.46, 0.26, 0])); head.add(crank);
  head.add(face(k, { x: 0.18, y: 0.2, z: 0.36, r: 0.115, kind: 'white', lid: light, tilt: 0.35, mouth: 'frown', mouthY: 0.2 }));
  const corns = Array.from({ length: 5 }, (_, i) => { const m = k.ball(0.055, corn); g.add(m); return { m, i }; });
  const arms = gloves(k, g, 0.34, 0.62, 0.05, wood, light, 0.28);
  return { root: g, pose: ({ a, t, u }) => { crank.rotation.y = t * PI * 2 + u * 4; head.rotation.y = sin(a) * 0.25 + (u > 0.5 ? 0.9 : -u); g.rotation.z = cos(a) * 0.04; arms.forEach((m, i) => (m.rotation.x = -u * 1.2 + sin(a + i * PI) * 0.15)); corns.forEach(({ m, i }) => { const q = (t + i / 5) % 1, d = i * 1.3; m.position.set(cos(d) * (0.35 + q * 0.4), 0.05 + sin(q * PI) * 0.28, 0.2 + sin(d) * 0.25 + q * 0.2); }); } };
});

const topf = foe('topf', { scale: 33, canvas: 130, centerY: 0.7 }, (k) => {
  const pot = k.mat('#4f9f94'), inside = k.mat('#e9f2e2'), dark = k.mat('#35706e'), soup = k.mat('#f0953f', { soft: true }), knob = k.mat('#ffd166', { weight: 1.4 });
  const g = k.group([0, 0.05, 0], k.lathe([[0.02, 0], [0.55, 0], [0.64, 0.1], [0.66, 0.68], [0.72, 0.72], [0.7, 0.77], [0.6, 0.77]], (_x, y) => (y > 0.7 ? inside : y < 0.14 ? dark : pot), [0, 0, 0], 40), k.tube(0.62, 0.62, 0.05, soup, [0, 0.7, 0], 30));
  for (const s of [-1, 1]) { const h = k.torus(0.15, 0.06, dark, [0.74 * s, 0.52, 0]); h.scale.set(0.8, 1, 1); g.add(h); }
  const bubbles = [0, 1, 2].map((i) => { const m = k.ball(0.12, soup); g.add(m); return { m, i }; });
  const lid = k.group([0, 0.8, 0], k.lathe([[0.72, 0], [0.68, 0.06], [0.4, 0.2], [0.02, 0.26]], pot, [0, 0, 0], 40), k.ball(0.11, knob, [0, 0.34, 0], [1, 0.8, 1]), k.tube(0.05, 0.05, 0.12, knob, [0, 0.22, 0], 9)); g.add(lid);
  g.add(face(k, { x: 0.25, y: 0.44, z: 0.6, r: 0.135, kind: 'white', lid: dark, tilt: 0.42, mouth: 'frown', mouthY: 0.24, blush: '#f0a080' }));
  const puff = steam(k, g, [0.35, 0.95, 0.2], 3, 0.14);
  return { root: g, pose: ({ a, t, u }) => { lid.position.y = 0.8 + max(0, sin(a * 2)) * 0.07 + (u > 0.5 ? 0.35 : 0); lid.rotation.z = sin(a) * 0.09 + (u > 0.5 ? 0.3 : 0); g.rotation.z = cos(a) * 0.03; bubbles.forEach(({ m, i }) => { const q = (t + i / 3) % 1; m.position.set((i - 1) * 0.36, 0.7 + q * 0.09, 0.42); m.scale.setScalar(0.13 * sin(q * PI) + 0.01); }); puff(t); } };
});

const kuehlschrank = foe('kuehlschrank', { scale: 39, canvas: [140, 150], centerY: 1.15, yaw: -34, fps: 6 }, (k) => {
  const mint = k.mat('#a5dccb'), pale = k.mat('#d5f2e6'), seam = k.mat('#6fae9f'), chrome = k.mat('#dfe5f2', { weight: 1.3 }), ice = k.mat(['#5fa8dc', '#8fd0f2', '#c2ecff', '#eefaff', '#ffffff']);
  const g = k.group([0, 1.12, 0], k.sdf(S.box(0, 0, 0, 0.66, 1.05, 0.55, 0.2), (_x, y, z) => (z > 0.42 && abs(y - 0.28) < 0.035 ? seam : z < 0.36 ? mint : pale), [[-0.85, -1.2, -0.75], [0.85, 1.2, 0.75]], 0.05));
  g.add(k.box(0.07, 0.42, 0.1, chrome, [0.46, -0.08, 0.6]), k.box(0.07, 0.24, 0.1, chrome, [0.46, 0.52, 0.6]));
  g.add(face(k, { x: 0.23, y: 0.66, z: 0.54, r: 0.13, kind: 'white', lid: seam, tilt: 0.25, blush: '#8fb8f0' }));
  // Letter magnets and a drawing on the door.
  const mag = ['#e8584f', '#ffc83d', '#5b8fe0', '#ef8fb0'].map((c) => k.mat(c, { weight: 1.6, flat: true })), rnd = seeded(5);
  for (let i = 0; i < 7; i++) { const m = k.box(0.1, 0.12, 0.05, mag[i % 4], [-0.42 + (i % 4) * 0.2, 0.05 - Math.floor(i / 4) * 0.2, 0.57]); m.rotation.z = rnd() - 0.5; g.add(m); }
  g.add(k.box(0.36, 0.3, 0.03, k.mat('#fffaf0', { flat: true }), [-0.12, -0.5, 0.57]), k.ball(0.07, mag[1], [-0.03, -0.42, 0.6], [1, 1, 0.3]), k.box(0.12, 0.12, 0.03, mag[0], [-0.18, -0.54, 0.6]));
  for (const [x, l] of [[-0.45, 0.28], [-0.25, 0.4], [-0.05, 0.22], [0.15, 0.36], [0.33, 0.25]]) { const c = k.tube(0.06, 0.005, l, ice, [x, 0.27, 0.56], 9); c.rotation.x = PI; g.add(c); }
  g.add(k.sdf(S.melt(0.06, ...[-0.5, -0.22, 0.08, 0.36, 0.55].map((x, i) => S.ball(x, 1.03, (i % 2) * 0.24 - 0.1, 0.17))), k.mat('#ffffff'), [[-0.8, 0.8, -0.4], [0.8, 1.3, 0.5]], 0.045));
  const arms = gloves(k, g, 0.66, 0.15, 0.1, seam, chrome, 0.36), door = k.group([0, 0, 0]); g.add(door);
  for (const s of [-1, 1]) g.add(k.ball(0.15, seam, [0.36 * s, -1.06, 0.3], [1.1, 0.6, 1.2]));
  return { root: g, pose: ({ a, u, frame }) => { g.position.x = sin(a * 3) * 0.02; g.position.y = 1.12 + (u > 0.5 ? 0.12 : 0); g.rotation.z = u ? (frame % 2 ? 0.05 : -0.05) : cos(a) * 0.015; arms.forEach((m, i) => (m.rotation.x = -u * 1.6 + sin(a + i * PI) * 0.12)); } };
});

const mixer = foe('mixer', { scale: 38, canvas: [150, 140], centerY: 0.95, yaw: -58, fps: 12 }, (k) => {
  const red = k.mat('#e8607a'), cream = k.mat('#fff0e0'), steel = k.mat(['#4f5f8a', '#7f90b8', '#b3c0dc', '#e2eaf6', '#ffffff']), dark = k.mat('#4a3b58'), dough = k.mat('#fbe3b0');
  const g = k.group([0, 0.05, 0], k.sdf(S.melt(0.15, S.box(0, 0.12, 0, 0.5, 0.12, 0.85, 0.1), S.limb([0, 0.15, -0.6], [0, 1.1, -0.6], 0.3, 0.25)), red, [[-0.65, -0.05, -1.05], [0.65, 1.45, 1]], 0.055));
  const head = k.group([0, 1.22, -0.55], k.sdf(S.melt(0.1, S.limb([0, 0.05, -0.12], [0, 0.05, 1.05], 0.38, 0.33)), (_x, y, z) => (abs(y - 0.02) < 0.05 ? cream : z > 1.22 ? cream : red), [[-0.55, -0.5, -0.65], [0.55, 0.6, 1.55]], 0.05));
  head.add(face(k, { x: 0.18, y: 0.16, z: 1.3, r: 0.13, kind: 'white', lid: dark, tilt: 0.5, blush: null, mouth: 'fang', mouthY: 0.24 })); g.add(head);
  const whisk = k.group([0, -0.3, 0.92]); head.add(whisk); whisk.add(k.tube(0.05, 0.05, 0.2, steel, [0, -0.1, 0], 9));
  for (let i = 0; i < 4; i++) { const w = rope(k, [[0, -0.05, 0], [0.18, -0.3, 0], [0.14, -0.52, 0], [0, -0.6, 0], [-0.14, -0.52, 0], [-0.18, -0.3, 0], [0, -0.05, 0]], 0.028, steel, 24); w.rotation.y = (i / 4) * PI; whisk.add(w); }
  g.add(k.lathe([[0.02, 0], [0.24, 0], [0.4, 0.2], [0.47, 0.5], [0.5, 0.52]], steel, [0, 0.24, 0.38], 32), k.tube(0.42, 0.42, 0.05, dough, [0, 0.62, 0.38], 24));
  const drops = Array.from({ length: 4 }, (_, i) => { const m = k.ball(0.07, dough); g.add(m); return { m, i }; });
  const eye = k.ball(0.09, k.mat('#ffd166', { weight: 1.5 }), [0.38, 0.05, 0.35], [0.5, 1, 1]); head.add(eye);
  return { root: g, pose: ({ a, t, u }) => { whisk.rotation.y = t * PI * 2 + u * 5; head.rotation.x = sin(a * 2) * 0.02 + (u > 0.5 ? 0.12 : -u * 1.2); g.position.x = sin(a * 3) * 0.02; drops.forEach(({ m, i }) => { const q = (t + i / 4) % 1, d = i * 1.7; m.position.set(cos(d) * q * 0.75, 0.75 + sin(q * PI) * 0.4, 0.38 + sin(d) * q * 0.7); m.scale.setScalar(0.07 * (1 - q * 0.5)); }); } };
});

const sauger = foe('sauger', { scale: 41, canvas: [180, 150], centerY: 0.8, yaw: -48, fps: 9 }, (k) => {
  const body = k.mat('#6a5fc0'), light = k.mat('#9a90e8'), dark = k.mat('#3a3564'), yel = k.mat('#ffc83d', { weight: 1.3 }), hose = k.mat('#565080'), rib = k.mat('#7d76b0'), lamp = k.mat(['#ff9b3d', '#ffc14f', '#ffe27a', '#fff3b8', '#ffffff'], { glow: 1 }), dust = k.mat('#c3bdd6', { soft: true }), pink = k.mat('#b03a5a');
  const g = k.group([0, 0.62, -0.2], k.sdf(S.melt(0.18, S.egg(0, 0, 0, 0.72, 0.56, 0.92), S.egg(0, 0.25, -0.35, 0.55, 0.5, 0.5)), (x, y, z) => (abs(y + 0.12) < 0.06 ? yel : y < -0.18 ? dark : abs(x) < 0.12 && z < 0.1 ? light : body), [[-0.95, -0.8, -1.2], [0.95, 1, 1.15]], 0.06));
  g.add(face(k, { x: 0.27, y: 0.26, z: 0.72, r: 0.17, kind: 'white', lid: dark, tilt: 0.55, blush: null }));
  for (const s of [-1, 1]) { const w = k.tube(0.3, 0.3, 0.16, (x, _y, z) => (Math.hypot(x, z) < 0.14 ? yel : dark), [0.62 * s, -0.36, -0.4], 24); w.rotation.z = PI / 2; w.position.x = 0.62 * s + 0.08; g.add(w); }
  // The hose rises like a snake and ends in a mouth.
  const neck = k.group([0, 0.05, 0.75]); g.add(neck);
  const pts: V[] = [[0, 0, 0], [0.12, 0.3, 0.32], [0.25, 0.8, 0.3], [0.2, 1.02, 0.05], [0.05, 0.98, 0.3], [0, 0.72, 0.62]];
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  neck.add(k.geo(new THREE.TubeGeometry(curve, 60, 0.12, 12), hose)); for (let i = 1; i < 14; i++) { const p = curve.getPointAt(i / 14), t = curve.getTangentAt(i / 14), r = k.torus(0.13, 0.03, rib, [p.x, p.y, p.z]); r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), t); neck.add(r); }
  const mouth = k.group([0, 0.62, 0.74], k.sdf(S.cut(S.melt(0.1, S.box(0, 0, 0.08, 0.46, 0.15, 0.2, 0.08), S.ball(0, 0.08, -0.05, 0.17)), S.box(0, -0.06, 0.24, 0.36, 0.08, 0.2, 0.03), 0.04), (_x, y, z) => (y < 0.02 && z > 0.02 && y > -0.13 ? pink : y > 0.1 ? light : body), [[-0.6, -0.3, -0.35], [0.6, 0.35, 0.45]], 0.04), k.ball(0.07, lamp, [0.25, 0.12, 0.27]), k.ball(0.07, lamp, [-0.25, 0.12, 0.27])); neck.add(mouth);
  for (let i = -3; i <= 3; i++) { const t = k.tube(0.045, 0.008, 0.11, k.mat('#fff8ee', { weight: 1.5 }), [i * 0.11, 0.0, 0.3], 9); t.rotation.x = PI; mouth.add(t); }
  const bits = Array.from({ length: 6 }, (_, i) => { const m = k.ball(0.06, dust); g.add(m); return { m, i }; });
  return { root: g, pose: ({ a, t, u }) => { squash(g, 1 + sin(a * 2) * 0.025); neck.rotation.set(sin(a) * 0.06 + (u > 0.5 ? 0.45 : -u * 0.9), sin(a) * 0.14, 0); mouth.rotation.x = 0.3 + cos(a) * 0.1 - (u > 0.5 ? 0.5 : 0); bits.forEach(({ m, i }) => { const q = 1 - ((t + i / 6) % 1), d = i * 2.1; m.position.set(cos(d) * q * 0.7, 0.5 + sin(d) * q * 0.5, 1.55 + q * 0.6); m.scale.setScalar(0.065 * q + 0.01); }); } };
});

const flame = (k: Kit, r = 1) => { const f = k.mat(flameRamp, { glow: 1, soft: true }), core = k.mat('#fff6c8', { glow: 1, flat: true }); return k.group([0, 0, 0], k.sdf(S.melt(0.05, S.ball(0, 0.1 * r, 0, 0.12 * r), S.limb([0, 0.1 * r, 0], [0.02 * r, 0.42 * r, 0], 0.1 * r, 0.015)), f, [[-0.2 * r, -0.08, -0.2 * r], [0.2 * r, 0.5 * r, 0.2 * r]], 0.03), k.ball(0.055 * r, core, [0, 0.09 * r, 0.09 * r])); };
const torte = foe('torte', { scale: 40, canvas: [160, 160], centerY: 1.1, yaw: -28 }, (k) => {
  const cream = k.mat('#fff3e6'), pink = k.mat('#f7a3bd'), sponge = k.mat('#e5a868'), berry = k.mat('#e0405a', { weight: 1.4 }), gold = k.mat('#ffc83d', { weight: 1.3 }), choc = k.mat('#8a4b3c'), plate = k.mat('#a9c3e8');
  const g = k.group([0, 0.05, 0], k.lathe([[0.02, 0], [1.05, 0.02], [1.12, 0.08], [0.6, 0.1]], plate, [0, -0.02, 0], 40));
  const tier = (r: number, h: number, y: number, top: typeof cream, side: typeof cream) => {
    const t = k.group([0, y, 0], k.lathe([[0.02, 0], [r, 0], [r, h - 0.05], [r - 0.05, h], [0.02, h]], (_x, yy) => (abs(yy - h * 0.42) < 0.05 ? choc : yy < h * 0.3 ? sponge : side), [0, 0, 0], 48));
    t.add(k.sdf(S.melt(0.05, ...Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * PI * 2, l = 0.1 + ((i * 7) % 5) * 0.045; return S.limb([cos(a) * r, h - 0.03, sin(a) * r], [cos(a) * r * 1.02, h - l, sin(a) * r * 1.02], 0.085, 0.07); })), top, [[-r - 0.2, h - 0.45, -r - 0.2], [r + 0.2, h + 0.15, r + 0.2]], 0.05)); g.add(t); return t;
  };
  const one = tier(0.92, 0.6, 0.08, pink, cream), two = tier(0.66, 0.62, 0.68, cream, pink), three = tier(0.4, 0.34, 1.3, pink, cream);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2 + 0.2; one.add(k.ball(0.09, berry, [cos(a) * 0.78, 0.64, sin(a) * 0.78])); }
  two.add(face(k, { x: 0.24, y: 0.3, z: 0.64, r: 0.14, kind: 'white', lid: k.mat('#d9789a'), tilt: 0.35, mouth: 'fang', mouthY: 0.24, blush: '#ff6f90' }));
  const crown = k.group([0, 0.36, 0], k.tube(0.26, 0.3, 0.14, gold, [0, 0, 0], 20)); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + 0.52; crown.add(k.tube(0.09, 0.01, 0.22, gold, [cos(a) * 0.26, 0.12, sin(a) * 0.26], 9), k.ball(0.05, berry, [cos(a) * 0.26, 0.36, sin(a) * 0.26])); } three.add(crown);
  const arms = [-1, 1].map((s) => { const m = k.group([0.64 * s, 1.0, 0.1], k.sdf(S.melt(0.04, S.ball(0.1 * s, 0, 0, 0.12), S.ball(0.24 * s, -0.08, 0.05, 0.12), S.ball(0.36 * s, -0.02, 0.1, 0.14)), cream, [[-0.65, -0.35, -0.25], [0.65, 0.3, 0.4]], 0.045)); g.add(m); return m; });
  return { root: g, pose: ({ a, u }) => { one.scale.set(1 + sin(a) * 0.015, 1 - sin(a) * 0.02, 1 + sin(a) * 0.015); two.position.set(sin(a) * 0.03, 0.68 - sin(a) * 0.015, 0); three.position.set(sin(a - 0.6) * 0.06, 1.3 - sin(a) * 0.03, 0); three.rotation.z = -sin(a - 0.6) * 0.05; arms.forEach((m, i) => { m.rotation.z = (i ? 1 : -1) * (0.3 + sin(a) * 0.25 + u * 0.9); m.rotation.x = -u * 0.8; }); } };
});
const kerze = foe('kerze', { scale: 29, canvas: 90, centerY: 0.65, fps: 9 }, (k) => {
  const w = k.mat('#fff0dc'), s1 = k.mat('#7fb5f0', { weight: 1.2 });
  const g = k.group([0, 0.04, 0], k.sdf(S.melt(0.06, S.limb([0, 0.16, 0], [0, 0.72, 0], 0.22, 0.2), S.egg(0, 0.05, 0, 0.32, 0.09, 0.3), S.limb([0.16, 0.8, 0.08], [0.2, 0.58, 0.1], 0.06, 0.05)), (x, y, z) => (Math.floor((y * 5 + Math.atan2(x, z) / PI) + 20) % 2 ? w : s1), [[-0.45, -0.08, -0.45], [0.45, 1, 0.45]], 0.035), k.tube(0.025, 0.025, 0.14, k.mat(INK, { weight: 2 }), [0, 0.9, 0], 9));
  const f = k.group([0, 1.0, 0], flame(k)); g.add(f, face(k, { x: 0.1, y: 0.5, z: 0.2, r: 0.09, blush: '#ff9ab0', mouth: 'smile' }));
  return { root: g, pose: ({ a, u }) => { f.scale.set(1 - sin(a * 2) * 0.1, 1 + sin(a * 2) * 0.18 + u * 0.7, 1); f.rotation.z = sin(a) * 0.15; g.rotation.z = -sin(a) * 0.08; g.position.y = 0.04 + abs(sin(a)) * 0.05 + u * 0.15; } };
});
export default [toaster, gabel, loeffel, kanne, kaese, zwiebel, pfeffer, topf, kuehlschrank, mixer, sauger, torte, kerze];
