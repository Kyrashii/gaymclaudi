import { S, THREE, star } from '@sprites';
import { boss, face, foe, squash } from './parts';
import { bush, rock, still, tuft } from './things.sprite';

const { sin, cos, abs, max, PI } = Math;

/* ------------------------------------------------ Wolkenreich: who lives there */
/** A sheep that is mostly cloud. */
const schaefchen = foe('schaefchen', (k) => {
  const wool = k.mat(['#8f8fd0', '#c3c4f2', '#eceaff', '#ffffff', '#ffffff']), skin = k.mat('#6d5a96');
  const g = k.group(), head = k.group([0, 0.7, 0.54]);
  g.add(k.sdf(S.melt(0.09, S.egg(0, 0.56, -0.06, 0.42, 0.34, 0.42), ...[[0.34, 0.6, 0.06], [-0.34, 0.6, 0.06], [0.24, 0.82, -0.12], [-0.24, 0.82, -0.12], [0, 0.88, 0.1], [0.3, 0.42, -0.26], [-0.3, 0.42, -0.26], [0, 0.6, -0.44], [0.3, 0.38, 0.14], [-0.3, 0.38, 0.14]].map(([x, y, z]) => S.ball(x, y, z, 0.2))), wool, [[-0.75, 0, -0.8], [0.75, 1.25, 0.6]], 0.05));
  head.add(k.ball(0.31, skin, [0, 0, 0], [0.95, 1, 0.8]), k.ball(0.17, wool, [0, 0.35, -0.08], [1.2, 0.6, 1]), face(k, { x: 0.13, y: 0.13, z: 0.24, r: 0.075, color: '#fff2b0', glow: 0.6, blush: '#f29ac0' }));
  for (const s of [-1, 1]) head.add(k.ball(0.13, skin, [0.36 * s, 0.08, -0.02], [1.4, 0.6, 0.7]));
  g.add(head);
  const legs = [[-0.2, 0.18], [0.2, 0.18], [-0.2, -0.24], [0.2, -0.24]].map(([x, z]) => { const m = k.ball(0.1, skin, [x, 0.1, z], [0.8, 1.3, 0.8]); g.add(m); return m; });
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { g.position.y = abs(sin(a)) * 0.14; g.rotation.z = sin(a) * 0.06; head.rotation.x = cos(a) * 0.14; legs.forEach((m, i) => (m.position.y = 0.1 + max(0, sin(a + (i % 3 ? PI : 0))) * 0.1)); } };
});

/** A paper kite that slipped its string. */
const drachling = foe('drachling', (k) => {
  const a = k.mat('#ff8f7a'), b = k.mat('#ffd76e'), c = k.mat('#7fd6c8'), bow = [k.mat('#ff9bdc', { weight: 1.5 }), k.mat('#8fd0ff', { weight: 1.5 }), k.mat('#ffe08a', { weight: 1.5 })];
  const g = k.group([0, 1.05, 0]), body = k.group([0, 0, 0], ...([[0.62, 1, a], [0.62, -1, b], [-0.62, 1, b], [-0.62, -1, c]] as const).map(([h, s, m]) => k.cookie(h * s > 0 ? [[0, 0.1], [0.5 * s, 0.1], [0, h]] : [[0, 0.1], [0, h], [0.5 * s, 0.1]], 0.1, m, [0, 0, 0], 0.02)));
  g.add(body, face(k, { x: 0.14, y: 0.1, z: 0.1, r: 0.09, blush: '#e0506d' }));
  const tail = [0, 1, 2].map((i) => { const m = k.group([0, -0.72 - i * 0.2, -0.08 - i * 0.12]); for (const s of [-1, 1]) m.add(k.ball(0.11, bow[i], [0.11 * s, 0, 0], [1, 0.7, 0.4])); g.add(m); return m; });
  return { root: k.group([0, 0, 0], g), pose: ({ a: p }) => { g.rotation.z = sin(p) * 0.22; g.rotation.x = -0.12; g.position.y = 1.05 + cos(p) * 0.08; tail.forEach((m, i) => { m.position.x = sin(p - 0.8 - i * 0.7) * 0.16; m.rotation.z = sin(p + i) * 0.4; }); } };
}, { fps: 10, centerY: 0.7 });

/** A thundercloud with hiccups. */
const blitzling = foe('blitzling', (k) => {
  const c = k.mat(['#34305f', '#4f4a8c', '#7a73bd', '#aba4e6', '#e4dcff']), bolt = k.mat(['#ffb347', '#ffd76e', '#fff0a8', '#ffffff', '#ffffff'], { glow: 1, weight: 1.6 });
  const g = k.group([0, 0.85, 0]), feet = k.group([0, -0.34, 0.05]);
  g.add(k.sdf(S.melt(0.12, S.egg(0, 0, 0, 0.44, 0.28, 0.34), S.ball(0.28, 0.14, -0.02, 0.24), S.ball(-0.28, 0.12, -0.02, 0.22), S.ball(0.02, 0.28, -0.04, 0.27)), c, [[-0.7, -0.4, -0.5], [0.7, 0.65, 0.5]], 0.045));
  g.add(face(k, { x: 0.17, y: 0.12, z: 0.36, r: 0.095, color: '#fff2b0', lid: c, glow: 0.8, tilt: 0.45, blush: '#ff9bdc' }));
  for (const s of [-1, 1]) feet.add(k.cookie([[-0.06, 0.12], [0.1, 0.12], [0.03, -0.04], [0.11, -0.04], [-0.07, -0.32], [-0.01, -0.1], [-0.1, -0.1]], 0.08, bolt, [0.17 * s, 0, 0], 0.01));
  g.add(feet);
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { g.position.y = 0.85 + sin(a) * 0.09; squash(g, 1 + cos(a) * 0.08); feet.rotation.z = sin(a) * 0.25; feet.scale.y = 1 + sin(a * 2) * 0.2; } };
}, { fps: 9 });

/** Small for a whale. */
const wolkenwal = foe('wolkenwal', (k) => {
  const skin = k.mat('#6f9be0'), belly = k.mat('#f3f0ff'), spot = k.mat('#a5c8f7', { weight: 1.3 }), puff = k.mat('#ffffff', { glow: 0.2 });
  const g = k.group([0, 0.8, 0]), tail = k.group([0, 0.1, -0.62]);
  g.add(k.sdf(S.melt(0.16, S.egg(0, 0, 0.05, 0.62, 0.5, 0.64), S.limb([0, 0.02, -0.4], [0, 0.12, -0.72], 0.3, 0.13)), (x, y, z) => (y < -0.1 && z > -0.45 ? (abs(((x * 7) % 1 + 1) % 1 - 0.5) < 0.12 && y < -0.2 ? spot : belly) : sin(x * 8 + 1) * sin(z * 7) > 0.72 ? spot : skin), [[-0.85, -0.7, -1], [0.85, 0.7, 0.9]], 0.05));
  g.add(face(k, { x: 0.33, y: 0.06, z: 0.52, r: 0.085, blush: '#ff9bdc' }));
  for (const s of [-1, 1]) tail.add(k.ball(0.22, skin, [0.2 * s, 0.06, -0.16], [1.1, 0.35, 0.75]));
  const fins = [-1, 1].map((s) => { const m = k.group([0.55 * s, -0.12, 0.1], k.ball(0.22, skin, [0.16 * s, 0, 0], [1.2, 0.35, 0.7])); g.add(m); return m; });
  const spout = k.group([0, 0.56, 0.05], k.ball(0.09, puff, [0, 0, 0]), k.ball(0.12, puff, [0.1, 0.15, 0]), k.ball(0.12, puff, [-0.1, 0.15, 0]), k.ball(0.1, puff, [0, 0.25, 0]));
  g.add(tail, spout);
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { g.position.y = 0.8 + sin(a) * 0.08; g.rotation.x = cos(a) * 0.08; tail.rotation.x = sin(a) * 0.4; fins.forEach((m, i) => (m.rotation.z = (i ? 1 : -1) * sin(a) * 0.4)); spout.scale.setScalar(0.6 + max(0, sin(a)) * 0.5); } };
}, { fps: 7, scale: 16, canvas: 72 });

/** The sleepiest dragon there is. Long like a scarf, with cloud paws. */
const drache = boss('wolkendrache', (k) => {
  const skin = k.mat('#4fb7b0'), belly = k.mat('#fff0c4'), mane = k.mat(['#b05a94', '#f083b4', '#ffb3d1', '#ffe0ec', '#ffffff']), horn = k.mat('#ffd76e', { glow: 0.3, weight: 1.3 }), nose = k.mat('#2f7f84'), cap = k.mat('#7a6ad0'), dots = k.mat('#ffe08a', { glow: 0.4, weight: 1.5 }), cloud = k.mat(['#a9b0ea', '#d5d8ff', '#ffffff', '#ffffff', '#ffffff']);
  const g = k.group([0, 0.1, 0]), head = k.group([0, 1.72, 0.5]), segs: THREE.Group[] = [];
  // Body: a chain of balls that waves behind the head.
  const line = [[0, 1.2, 0.15, 0.52], [0.18, 0.86, -0.25, 0.54], [0.1, 0.72, -0.72, 0.48], [-0.24, 0.78, -1.08, 0.4], [-0.5, 1, -1.32, 0.3], [-0.6, 1.3, -1.45, 0.2]];
  line.forEach(([x, y, z, r], i) => { const m = k.group([x, y, z], k.ball(r, (_x, v, w) => (v < -0.25 || (i === 0 && w > 0.5) ? belly : skin)), k.ball(r * 0.42, mane, [0, r * 0.95, -r * 0.15], [0.7, 1, 1.2])); g.add(m); segs.push(m); });
  segs[5].add(k.ball(0.26, mane, [0, 0.2, -0.12], [0.8, 1.3, 0.8]));
  head.add(k.sdf(S.melt(0.2, S.egg(0, 0.1, -0.05, 0.62, 0.52, 0.54), S.egg(0, -0.1, 0.45, 0.42, 0.28, 0.36), S.ball(0.17, 0.06, 0.72, 0.1), S.ball(-0.17, 0.06, 0.72, 0.1)), (_x, y, z) => (y < -0.16 && z > 0.1 ? belly : skin), [[-0.95, -0.65, -0.85], [0.95, 0.9, 1.1]], 0.06));
  head.add(face(k, { x: 0.33, y: 0.2, z: 0.46, r: 0.13, color: '#fff6d8', lid: skin, glow: 0.4, tilt: 0.1, blush: '#ff9bb0' }));
  for (const s of [-1, 1]) {
    head.add(k.ball(0.05, nose, [0.15 * s, 0.1, 0.8]), k.ball(0.06, k.mat('#2b1d33', { flat: true, weight: 3 }), [0.33 * s, 0.17, 0.56], [1, 1.3, 0.5]));
    head.add(k.sdf(S.melt(0.05, S.limb([0.34 * s, 0.5, -0.1], [0.52 * s, 0.86, -0.22], 0.1, 0.07), S.limb([0.5 * s, 0.76, -0.2], [0.74 * s, 0.86, -0.12], 0.06, 0.04)), horn, [[-0.95, 0.35, -0.45], [0.95, 1.1, 0.15]], 0.045));
    head.add(k.ball(0.26, mane, [0.6 * s, 0, -0.2], [0.8, 1.2, 0.9]), k.ball(0.2, mane, [0.52 * s, -0.3, -0.1], [0.8, 1.1, 0.8]));
    head.add(k.sdf(S.limb([0.3 * s, -0.06, 0.66], [0.72 * s, 0.1, 0.82], 0.035, 0.025), horn, [[-0.85, -0.2, 0.5], [0.85, 0.25, 0.95]], 0.035));
  }
  const hat = k.group([0, 0.52, -0.08], k.sdf(S.melt(0.1, S.limb([0, 0, 0], [-0.16, 0.4, -0.06], 0.36, 0.2), S.limb([-0.16, 0.4, -0.06], [-0.6, 0.42, -0.04], 0.2, 0.07)), (x, y, z) => (sin(x * 11) * sin(y * 11 + 1) * cos(z * 9) > 0.45 ? dots : cap), [[-0.8, -0.35, -0.5], [0.5, 0.8, 0.5]], 0.05), k.ball(0.14, dots, [-0.66, 0.34, -0.04]));
  head.add(hat); g.add(head);
  const paws = [-1, 1].map((s) => { const m = k.group([0.56 * s, 0.7, 0.42], k.sdf(S.limb([0, 0.1, 0], [0.1 * s, -0.24, 0.16], 0.18, 0.15), skin, [[-0.4, -0.5, -0.3], [0.4, 0.4, 0.45]], 0.05), k.ball(0.24, cloud, [0.1 * s, -0.36, 0.16], [1.2, 0.8, 1.1])); g.add(m); return m; });
  for (const [x, z, r] of [[0.2, -0.3, 0.36], [-0.3, -0.75, 0.32], [0.45, -0.75, 0.28], [-0.4, 0.0, 0.26], [0.1, 0.25, 0.3]]) g.add(k.ball(r, cloud, [x, 0.22, z], [1.3, 0.75, 1.1]));
  return { root: k.group([0, 0, 0], g), pose: ({ a, clip }) => {
    const c = clip === 'cast';
    segs.forEach((m, i) => { const [x, y] = line[i]; m.position.x = x + sin(a - i * 0.8) * 0.07 * i; m.position.y = y + cos(a - i * 0.7) * 0.08; });
    head.position.y = 1.72 + sin(a) * 0.07 + (c ? 0.12 : 0); head.rotation.x = c ? 0.2 + sin(a) * 0.08 : sin(a) * 0.05; head.rotation.z = c ? 0 : cos(a) * 0.06; hat.rotation.z = sin(a) * 0.08;
    paws.forEach((m, i) => { m.rotation.x = c ? -1.1 : sin(a + i * PI) * 0.4; });
  } };
}, 8, 7);

/* ------------------------------------------------ and what grows there */
const puffBall = (k: Parameters<Parameters<typeof still>[1]>[0], m: ReturnType<typeof k.mat>, h: ReturnType<typeof k.mat>, r: number, y: number, n: number) => {
  const balls = Array.from({ length: n }, (_, i) => { const u = i * 2.39996, q = Math.sqrt((i + 0.4) / n) * r * 0.75; return S.ball(cos(u) * q, y + sin(i * 1.7) * r * 0.28 + (1 - q / r) * r * 0.35, sin(u) * q * 0.8, r * (0.46 - (q / r) * 0.12)); });
  balls.push(S.egg(0, y + r * 0.2, 0, r * 0.62, r * 0.6, r * 0.55));
  return k.sdf(S.melt(0.08, ...balls), (_x, v) => (v > y + r * 0.35 ? h : m), [[-r * 1.4, y - r, -r * 1.3], [r * 1.4, y + r * 1.4, r * 1.3]], 0.06);
};
export const cotton = (name: string, a: string[], b: string, size: number) => still(name, (k) => {
  const bark = k.mat('#c9a0c8'), ring = k.mat('#fff0f7'), m = k.mat(a), h = k.mat(b);
  return k.group([0, 0, 0], k.sdf(S.limb([0, -0.05, 0], [0.04, 1.4 * size, 0], 0.17, 0.12), (x, y) => ((((y * 3 + x * 1.5) % 1) + 1) % 1 < 0.4 ? ring : bark), [[-0.35, -0.25, -0.3], [0.35, 1.7, 0.3]], 0.05), puffBall(k, m, h, 0.85 * size, 1.75 * size, 10));
}, { canvas: 96, centerY: 1.1 });
const starflower = still('sternblume', (k) => {
  const stem = k.mat('#6fb8a8'), petal = k.mat(['#ffb347', '#ffd76e', '#fff0a8', '#ffffff', '#ffffff'], { glow: 0.8, weight: 1.6 }), g = k.group([0, 0, 0], k.sdf(S.limb([0, 0, 0], [0.08, 0.62, 0], 0.05, 0.04), stem, [[-0.15, -0.1, -0.12], [0.25, 0.75, 0.12]], 0.035));
  for (const s of [-1, 1]) g.add(k.ball(0.13, stem, [0.14 * s, 0.16, 0], [1.2, 0.4, 0.7]));
  g.add(k.cookie(star(5, 0.27, 0.13), 0.1, petal, [0.08, 0.78, 0.04]));
  return g;
}, { canvas: 40, centerY: 0.4 });
const pinwheel = still('windrad', (k) => {
  const pole = k.mat('#fff0f7'), a = k.mat('#ff9bdc'), b = k.mat('#8fd0ff'), mid = k.mat('#ffd76e', { weight: 2 }), g = k.group([0, 0, 0], k.tube(0.05, 0.04, 1.15, pole, [0, 0, 0], 8)), w = k.group([0, 1.18, 0.08]);
  for (let i = 0; i < 6; i++) { const m = k.cookie([[0, 0], [0.16, 0.18], [0.1, 0.52], [0, 0.4]], 0.05, i % 2 ? a : b, [0, 0, 0], 0.01); m.rotation.z = (i / 6) * PI * 2; w.add(m); }
  w.rotation.z = 0.2; w.add(k.ball(0.09, mid, [0, 0, 0.06])); g.add(w);
  return g;
}, { canvas: 56, centerY: 0.7 });
const crescent = still('mondstein', (k) => {
  const m = k.mat(['#b98a5e', '#f0c878', '#ffeaa8', '#fffbe0', '#ffffff'], { glow: 0.5 }), c = k.mat(['#8f8fd0', '#c3c4f2', '#eceaff', '#ffffff', '#ffffff']), g = k.group();
  g.add(k.sdf(S.cut(S.egg(0, 0.72, 0, 0.6, 0.6, 0.17), S.ball(0.3, 0.86, 0, 0.47), 0.04), m, [[-0.75, 0, -0.3], [0.75, 1.45, 0.3]], 0.04), face(k, { x: 0.07, y: 0.62, z: 0.15, r: 0.045 }), k.ball(0.3, c, [-0.15, 0.1, 0.05], [1.4, 0.6, 1]), k.ball(0.22, c, [0.24, 0.08, 0.1], [1.4, 0.6, 1]));
  (g.children[1] as THREE.Object3D).position.x = -0.32;
  return g;
}, { canvas: 56, centerY: 0.6 });
const balloon = still('ballon', (k) => {
  const a = k.mat('#ff8f9c'), b = k.mat('#fff0d6'), basket = k.mat('#b07a52'), rope = k.mat('#7a5562'), glow = k.mat('#ffcf6e', { glow: 0.9 }), g = k.group();
  g.add(k.geo(new THREE.SphereGeometry(0.85, 28, 20), (x, _y, z) => (Math.floor(((Math.atan2(z, x) + PI) / PI) * 5 + 0.001) % 2 ? a : b), [0, 2.05, 0]), k.tube(0.26, 0.5, 0.4, a, [0, 1.05, 0], 16), k.box(0.5, 0.36, 0.42, (_x, y) => (y > 0.08 ? rope : basket), [0, 0.24, 0]), k.ball(0.1, glow, [0, 0.88, 0.1]));
  for (const [x, z] of [[-0.22, 0.18], [0.22, 0.18], [-0.22, -0.18], [0.22, -0.18]]) g.add(k.tube(0.02, 0.02, 0.72, rope, [x, 0.4, z], 5));
  return g;
}, { canvas: 100, centerY: 1.4 });
const tower = still('wolkenschloss', (k) => {
  const wall = k.mat('#f3e6ff'), dark = k.mat('#c9b3e6'), roof = k.mat('#7a6ad0'), roof2 = k.mat('#a695f0'), cloud = k.mat(['#8f8fd0', '#c3c4f2', '#eceaff', '#ffffff', '#ffffff']), glow = k.mat('#ffcf6e', { glow: 0.9 }), flag = k.mat('#ff8f9c', { weight: 1.5 }), g = k.group();
  for (const [x, z, h, r] of [[0, -0.1, 1.3, 0.36], [-0.58, 0.1, 0.8, 0.25], [0.58, 0.12, 0.95, 0.25]]) {
    g.add(k.tube(r, r * 0.95, h, (u, y, w) => (abs((((y * 4) % 1) + 1) % 1 - 0.5) > 0.42 && abs(sin(Math.atan2(w, u) * 4)) > 0.4 ? dark : wall), [x, 0.1, z], 18), k.tube(r * 1.25, 0.02, r * 2.1, (_u, y) => (Math.floor(y * 9) % 2 ? roof : roof2), [x, h + 0.1, z], 18), k.ball(0.08, glow, [x, h * 0.72, z + r], [0.9, 1.4, 0.4]));
    g.add(k.cookie([[0, 0], [0.24, 0.07], [0, 0.15]], 0.03, flag, [x, h + 0.1 + r * 2, z], 0.01));
  }
  for (const [x, z, r] of [[-0.7, 0.3, 0.3], [-0.25, 0.42, 0.34], [0.25, 0.42, 0.32], [0.72, 0.32, 0.3], [0, 0.3, 0.3]]) g.add(k.ball(r, cloud, [x, 0.12, z], [1.3, 0.75, 1]));
  return g;
}, { canvas: 100, centerY: 1.1 });

export default [
  schaefchen, drachling, blitzling, wolkenwal, drache,
  cotton('wolkenbaum', ['#a85f9c', '#e48ac0', '#ffb6d9', '#ffdcec', '#ffffff'], '#ffdcec', 1), cotton('wolkenbaum-b', ['#5f78bf', '#8fb0ec', '#b9d6ff', '#e2f0ff', '#ffffff'], '#e2f0ff', 0.82),
  starflower, pinwheel, crescent, balloon, tower, bush('wolkenbusch', '#c9c6f2', '#ffffff', '#ff9bdc'), rock('wolkenstein', '#9a94cf', '#f0ecff'), tuft('wolkengras', '#a9b8ea', '#f0f4ff'),
];
