import { S, THREE, sheet, star } from '@sprites';
import { boss, face, foe, squash } from './parts';
import { cotton } from './himmel.sprite';
import { moving, rock, still, tuft } from './things.sprite';

const { sin, cos, abs, max, PI } = Math;

/* ------------------------------------------------ Hinterm Mond: dreams that nobody dreamt */
/** A star that is up far too late. */
const sternling = foe('sternling', (k) => {
  const m = k.mat(['#e08a3e', '#ffb93f', '#ffd86a', '#fff0a8', '#ffffff'], { glow: 0.45 }), cap = k.mat('#6a7fe0'), pom = k.mat('#fff3df', { weight: 1.6 });
  const g = k.group([0, 0.72, 0], k.cookie(star(5, 0.56, 0.33), 0.44, m, [0, 0, 0], 0.13), face(k, { x: 0.14, y: 0.02, z: 0.35, r: 0.08, blush: '#ff8f7a' }));
  const hat = k.group([0, 0.4, 0], k.sdf(S.melt(0.05, S.limb([0, 0, 0], [0.12, 0.26, 0], 0.2, 0.12), S.limb([0.12, 0.26, 0], [0.38, 0.2, 0], 0.12, 0.05)), cap, [[-0.35, -0.3, -0.35], [0.6, 0.5, 0.35]], 0.04), k.ball(0.1, pom, [0.44, 0.14, 0])); g.add(hat);
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { g.rotation.z = sin(a) * 0.25; g.position.y = 0.72 + abs(cos(a)) * 0.16; hat.rotation.z = -sin(a) * 0.2; } };
}, { fps: 10 });

/** Only dares to come closer while nobody looks. */
const schuechterling = foe('schuechterling', (k) => {
  const body = k.mat(['#4a3f86', '#6a5cb5', '#9384de', '#c0b4fa', '#efe9ff']), blanket = k.mat('#f29ab5'), dot = k.mat('#fff0f5', { weight: 1.3 });
  const g = k.group([0, 0, 0], k.sdf(S.melt(0.16, S.egg(0, 0.62, 0, 0.4, 0.46, 0.38), S.egg(0, 0.22, 0, 0.46, 0.22, 0.42)), body, [[-0.7, -0.1, -0.65], [0.7, 1.25, 0.65]], 0.05));
  const e = face(k, { x: 0.15, y: 0.74, z: 0.34, r: 0.1, color: '#fff2b0', glow: 0.6, blush: '#f29ab5' }); g.add(e);
  // Holds its blanket up to the nose.
  const cloth = k.group([0, 0.36, 0.02], k.sdf(S.melt(0.08, S.egg(0, 0, 0.06, 0.5, 0.2, 0.45), S.egg(0.2, -0.16, 0.24, 0.24, 0.18, 0.2), S.egg(-0.22, -0.16, 0.2, 0.24, 0.18, 0.2)), (x, y, z) => (sin(x * 15 + 1) * sin(z * 13) * cos(y * 12) > 0.4 ? dot : blanket), [[-0.75, -0.5, -0.6], [0.75, 0.35, 0.75]], 0.045)); g.add(cloth);
  const hands = [-1, 1].map((s) => { const m = k.ball(0.11, body, [0.2 * s, 0.5, 0.46]); g.add(m); return m; });
  return { root: g, pose: ({ a }) => { squash(g, 1 + sin(a) * 0.07); g.rotation.z = cos(a) * 0.05; cloth.position.y = 0.36 + max(0, sin(a)) * 0.05; hands.forEach((m) => (m.position.y = 0.5 + max(0, sin(a)) * 0.05)); } };
});

/** Rings, and everybody around it is wide awake. */
const weckerling = foe('weckerling', (k) => {
  const red = k.mat('#e8685e'), gold = k.mat('#ffd05a'), white = k.mat('#fff6e6'), ink = k.mat('#3a2546', { flat: true, weight: 3, soft: true });
  const g = k.group([0, 0.68, 0]), disc = k.geo(new THREE.CylinderGeometry(0.46, 0.46, 0.32, 28), red), dial = k.geo(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 24), white, [0, 0, 0.17]);
  disc.rotation.x = dial.rotation.x = PI / 2; g.add(disc, dial, face(k, { x: 0.14, y: 0.06, z: 0.2, r: 0.075, tilt: 0 }), k.ball(0.05, ink, [0, -0.1, 0.21], [1.6, 0.8, 0.4]));
  const bells = [-1, 1].map((s) => { const m = k.group([0.27 * s, 0.46, 0], k.ball(0.18, gold, [0, 0, 0], [1, 0.8, 1])); m.rotation.z = -0.5 * s; g.add(m); return m; }), clap = k.ball(0.08, gold, [0, 0.58, 0]); g.add(clap);
  const feet = [-1, 1].map((s) => { const m = k.ball(0.12, gold, [0.22 * s, 0.13, 0.02], [0.9, 1, 1.2]); return m; });
  return { root: k.group([0, 0, 0], g, ...feet), pose: ({ a }) => { g.rotation.z = sin(a * 2) * 0.12; g.position.y = 0.68 + abs(sin(a)) * 0.07; clap.position.x = sin(a * 2) * 0.14; bells.forEach((m, i) => (m.position.y = 0.46 + max(0, sin(a * 2 + i * PI)) * 0.05)); feet.forEach((m, i) => (m.position.y = 0.13 + max(0, sin(a + i * PI)) * 0.13)); } };
}, { fps: 12 });

/** What the moon is made of. Rolls. */
const kaeserad = foe('kaeserad', (k) => {
  const rind = k.mat('#e8963f'), cheese = k.mat('#ffd96a'), hole = k.mat('#d9973c', { weight: 1.5 });
  const g = k.group([0, 0.64, 0]), w = k.sdf(S.egg(0, 0, 0, 0.62, 0.62, 0.32), (x, y, z) => (Math.hypot(x, y) > 0.55 ? rind : z > 0.1 && [[0.26, 0.34], [-0.3, 0.3], [0.06, -0.34], [-0.36, -0.14]].some(([u, v]) => Math.hypot(x - u, y - v) < 0.1) ? hole : cheese), [[-0.75, -0.75, -0.45], [0.75, 0.75, 0.45]], 0.04);
  g.add(w, face(k, { x: 0.16, y: 0.04, z: 0.31, r: 0.095, blush: '#f2805a' }));
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { g.rotation.z = sin(a) * 0.22; g.position.y = 0.64 + abs(sin(a)) * 0.05; g.position.x = -sin(a) * 0.08; } };
}, { scale: 16 });

/** The Long Night herself. She has never slept, and now nobody else does either. */
const langenacht = boss('langenacht', (k) => {
  const robe = k.mat(['#231c52', '#352b74', '#51449f', '#7a6bcb', '#b4a6f2']), deep = k.mat('#2c2460'), spark = k.mat('#ffe89a', { glow: 1, weight: 2.4 }), skin = k.mat(['#6f66b8', '#9a92dc', '#c5bff5', '#e8e4ff', '#ffffff']), hair = k.mat(['#1b1644', '#2a2364', '#44398c', '#6a5cba', '#9d90e6']), moon = k.mat(['#e8a24a', '#ffcf6a', '#ffe89a', '#fff8d0', '#ffffff'], { glow: 0.9 }), bear = k.mat('#c98f5c'), ear = k.mat('#f3dcb9'), ink = k.mat('#2b1d33', { flat: true, weight: 3 });
  const g = k.group(), dots = [0.3, 0.58, 0.86, 1.16].flatMap((y, row) => Array.from({ length: 9 - row }, (_, i) => { const h = ((i + (row % 2) / 2) / (9 - row)) * PI * 2 + sin(i * 5 + row) * 0.13; return new THREE.Vector3(sin(h), y + cos(i * 7 + row * 2) * 0.07, cos(h)); }));
  // A bell of a nightgown with the whole sky on it.
  g.add(k.sdf(S.melt(0.3, S.egg(0, 0.45, 0, 1.12, 0.52, 0.95), S.egg(0, 1.0, 0, 0.72, 0.66, 0.6)), (x, y, z) => { const l = Math.hypot(x, z) || 1; return dots.some((d) => Math.hypot(x / l - d.x, z / l - d.z) < 0.062 / l && abs(y - d.y) < 0.062) ? spark : y < 0.12 ? deep : robe; }, [[-1.45, -0.2, -1.3], [1.45, 1.9, 1.3]], 0.05));
  const head = k.group([0, 1.92, 0.12]); g.add(head);
  head.add(k.sdf(S.egg(0, 0, 0.06, 0.6, 0.54, 0.52), skin, [[-0.8, -0.7, -0.6], [0.8, 0.7, 0.75]], 0.05));
  head.add(k.sdf(S.melt(0.16, S.egg(0, 0.2, -0.16, 0.74, 0.6, 0.56), S.egg(0.62, -0.32, -0.1, 0.27, 0.5, 0.3), S.egg(-0.62, -0.32, -0.1, 0.27, 0.5, 0.3), S.egg(0, -0.3, -0.42, 0.6, 0.6, 0.3), S.egg(0.26, 0.44, 0.3, 0.32, 0.14, 0.2), S.egg(-0.26, 0.44, 0.3, 0.32, 0.14, 0.2)), (x, y, z) => (sin(x * 9 + 2) * sin(y * 8 + z * 5) * cos(z * 7) > 0.72 ? spark : hair), [[-1.1, -1.1, -1], [1.1, 1, 0.75]], 0.05));
  const eyes = face(k, { x: 0.25, y: -0.02, z: 0.53, r: 0.13, color: '#ffe89a', glow: 0.7, blush: '#e88fc0' }); head.add(eyes);
  for (const s of [-1, 1]) head.add(k.ball(0.055, ink, [0.25 * s, -0.05, 0.6], [1, 1.3, 0.5]), k.ball(0.17, skin, [0.26 * s, 0.13, 0.5], [1.15, 0.5, 0.75]));
  const mouth = k.ball(0.07, ink, [0, -0.27, 0.56], [1, 0.7, 0.5]); head.add(mouth);
  const crescent = k.group([0.2, 0.86, 0], k.sdf(S.cut(S.egg(0, 0, 0, 0.36, 0.36, 0.13), S.ball(0.18, 0.09, 0, 0.28), 0.03), moon, [[-0.5, -0.5, -0.25], [0.5, 0.5, 0.25]], 0.035)); crescent.rotation.z = -0.3; head.add(crescent);
  const arms = [-1, 1].map((s) => { const m = k.group([0.62 * s, 1.32, 0.12], k.sdf(S.melt(0.08, S.limb([0, 0, 0], [0.34 * s, -0.42, 0.24], 0.2, 0.3), S.ball(0.36 * s, -0.52, 0.32, 0.15)), (_x, y, z) => (y < -0.5 && z > 0.3 ? skin : robe), [[-0.85, -1, -0.4], [0.85, 0.4, 0.8]], 0.05)); g.add(m); return m; });
  // Her teddy goes wherever she goes.
  const teddy = k.group([0.38, -0.78, 0.36], k.ball(0.2, bear, [0, -0.1, 0], [1, 1.1, 0.8]), k.ball(0.19, bear, [0, 0.18, 0.02]), k.ball(0.08, ear, [0.15, 0.34, 0]), k.ball(0.08, ear, [-0.15, 0.34, 0]), k.ball(0.035, ink, [0.07, 0.2, 0.19]), k.ball(0.035, ink, [-0.07, 0.2, 0.19]), k.ball(0.09, ear, [0, 0.12, 0.16], [1, 0.7, 0.6])); arms[1].add(teddy);
  return { root: k.group([0, 0, 0], g), pose: ({ a, clip }) => {
    const c = clip === 'cast'; g.position.y = 0.12 + sin(a) * 0.08; squash(g, 1 + cos(a) * 0.025); head.rotation.z = c ? sin(a) * 0.05 : sin(a) * 0.09; head.rotation.x = c ? -0.15 : 0.06; crescent.rotation.z = -0.3 + sin(a) * 0.08;
    arms.forEach((m, i) => { m.rotation.z = (i ? 1 : -1) * (c ? 1.7 + sin(a) * 0.15 : 0.08 + sin(a + i) * 0.1); }); teddy.rotation.z = c ? -1.2 : sin(a) * 0.15; mouth.scale.y = c ? 0.13 : 0.05;
  } };
}, 8, 7);

/** Reaches up where the ground gets dark. */
const schattenhand = sheet({
  name: 'schattenhand', scale: 20, canvas: 84, pitch: 28, centerY: 0.9, clips: { idle: { frames: 6, fps: 12 } },
  build(k) {
    const m = k.mat(['#2a2364', '#44398c', '#6a5cba', '#9d90e6', '#d5ccff'], { glow: 0.2 }), tip = k.mat('#ffd1ea', { weight: 1.4 }), g = k.group();
    g.add(k.sdf(S.melt(0.1, S.limb([0, -0.1, 0], [0, 0.95, 0], 0.24, 0.2), S.egg(0, 1.15, 0, 0.36, 0.34, 0.2), ...[-0.5, -0.17, 0.17, 0.5].map((r) => S.limb([r * 0.55, 1.3, 0], [r * 1.05, 1.76 - abs(r) * 0.4, 0.05], 0.11, 0.09)), S.limb([0.28, 1.08, 0], [0.62, 1.16, 0.08], 0.11, 0.08)), (x, y) => (y > 1.6 - abs(x) * 0.35 ? tip : m), [[-0.85, -0.3, -0.45], [0.85, 2.05, 0.45]], 0.05));
    return { root: g, pose: ({ a }) => { g.rotation.z = sin(a) * 0.12; g.scale.y = 1 + cos(a) * 0.05; } };
  },
});

/* ------------------------------------------------ what lies around there */
const pillow = (name: string, a: string, b: string) => still(name, (k) => {
  const m = k.mat(a), n = k.mat(b), g = k.group();
  const one = (w: number, y: number, r: number, c: typeof m) => { const p = k.group([0, y, 0], k.sdf(S.melt(0.12, S.box(0, 0, 0, w, 0.13, w * 0.72, 0.12), S.egg(0, 0.05, 0, w * 0.9, 0.24, w * 0.62)), (x, _y, z) => (abs(((x * 4 + z * 1.5) % 1 + 1) % 1 - 0.5) < 0.13 ? n : c), [[-0.95, -0.4, -0.8], [0.95, 0.5, 0.8]], 0.05)); p.rotation.y = r; g.add(p); };
  one(0.55, 0.2, 0.2, m); one(0.42, 0.58, -0.35, n === m ? m : k.mat('#fff3df'));
  return g;
}, { canvas: 56, centerY: 0.4 });
const dreamflower = still('traumblume', (k) => {
  const stem = k.mat('#7f8fd8'), cup = k.mat(['#d467b8', '#ff94d2', '#ffc2e6', '#ffe8f6', '#ffffff'], { glow: 0.75 }), mid = k.mat('#fff2b0', { glow: 1, weight: 2 });
  const g = k.group([0, 0, 0], k.sdf(S.melt(0.03, S.limb([0, 0, 0], [0.1, 0.5, 0], 0.05, 0.04), S.limb([0.1, 0.5, 0], [0.3, 0.62, 0.05], 0.04, 0.035)), stem, [[-0.15, -0.1, -0.15], [0.45, 0.8, 0.2]], 0.035), k.ball(0.13, stem, [-0.14, 0.14, 0], [1.2, 0.4, 0.7]));
  const bell = k.group([0.36, 0.5, 0.08], k.lathe([[0.02, 0.16], [0.14, 0.1], [0.19, -0.08], [0.27, -0.2]], cup), k.ball(0.07, mid, [0, -0.2, 0])); bell.rotation.z = 0.35; g.add(bell);
  return g;
}, { canvas: 40, centerY: 0.35 });
const cheeseRock = still('kaesestein', (k) => {
  const c = k.mat('#ffd96a'), r = k.mat('#e8a64a'), h = k.mat('#c98a3a', { weight: 1.4 });
  return k.group([0, 0, 0], k.sdf(S.cut(S.melt(0.08, S.box(0, 0.28, 0, 0.5, 0.36, 0.36, 0.1), S.box(0.42, 0.14, 0.14, 0.22, 0.2, 0.22, 0.08)), S.ball(-0.24, 0.42, 0.42, 0.14), 0.03), (x, y, z) => (y < 0.06 ? r : [[0.12, 0.2], [0.3, 0.48], [-0.38, 0.14], [-0.02, 0.52]].some(([u, v]) => z > 0.2 && Math.hypot(x - u, y - v) < 0.09) ? h : c), [[-0.8, -0.2, -0.6], [0.85, 0.85, 0.65]], 0.045));
}, { canvas: 56, centerY: 0.35 });
const bed = still('bett', (k) => {
  const wood = k.mat('#a8694f'), top = k.mat('#c98a63'), sheetM = k.mat('#fff6e6'), quilt = ['#e8798f', '#6fa8d8', '#ffd05a', '#8fcf9a'].map((c) => k.mat(c)), gold = k.mat('#ffd05a');
  const g = k.group([0, 0, 0], k.box(1.3, 0.3, 1.9, wood, [0, 0.3, 0]), k.sdf(S.box(0, 0.52, 0, 0.62, 0.14, 0.92, 0.1), sheetM, [[-0.8, 0.2, -1.1], [0.8, 0.8, 1.1]]), k.sdf(S.box(0, 0.58, 0.28, 0.68, 0.16, 0.66, 0.1), (x, _y, z) => quilt[(Math.floor(x * 3 + 9) + Math.floor(z * 3 + 9) * 3) % 4], [[-0.85, 0.2, -0.55], [0.85, 0.95, 1.15]], 0.045), k.sdf(S.egg(0, 0.72, -0.62, 0.42, 0.16, 0.24), sheetM, [[-0.6, 0.4, -1], [0.6, 1, -0.3]]));
  for (const [z, h] of [[-0.98, 1.25], [0.98, 0.7]]) { g.add(k.box(1.4, h * 0.6, 0.1, top, [0, h * 0.55, z])); for (const s of [-1, 1]) g.add(k.tube(0.08, 0.08, h, wood, [0.7 * s, 0, z], 10), k.ball(0.12, gold, [0.7 * s, h + 0.05, z])); }
  g.rotation.y = 0.5; return g;
}, { canvas: 90, centerY: 0.6 });
const clockTower = still('standuhr', (k) => {
  const wood = k.mat('#8a5a6a'), top = k.mat('#b07a84'), dial = k.mat('#fff2c8', { glow: 0.6 }), ink = k.mat('#3a2546', { flat: true, weight: 3 }), gold = k.mat('#ffd05a', { glow: 0.4 }), dark = k.mat('#4a3352');
  const face0 = k.geo(new THREE.CylinderGeometry(0.33, 0.33, 0.06, 24), dial, [0, 1.62, 0.31]); face0.rotation.x = PI / 2;
  const hand = (l: number, r: number) => { const h = k.group([0, 1.62, 0.36], k.box(0.05, l, 0.03, ink, [0, l / 2, 0])); h.rotation.z = r; return h; };
  return k.group([0, 0, 0], k.box(0.95, 0.28, 0.6, wood, [0, 0.14, 0]), k.box(0.68, 1.1, 0.46, wood, [0, 0.8, 0]), k.box(0.42, 0.72, 0.04, dark, [0, 0.8, 0.25]), k.tube(0.02, 0.02, 0.4, gold, [0.05, 0.7, 0.28], 6), k.ball(0.11, gold, [0.05, 0.66, 0.29], [1, 1, 0.4]), k.box(0.9, 0.8, 0.56, wood, [0, 1.62, 0]), k.cookie([[-0.56, 0], [0.56, 0], [0, 0.4]], 0.56, top, [0, 2.02, 0]), face0, hand(0.24, 0.5), hand(0.17, -1.2));
}, { canvas: 90, centerY: 1.15 });
const rocket = still('rakete', (k) => {
  const hull = k.mat('#f4eefc'), red = k.mat('#e8685e'), win = k.mat('#8fe0f0', { glow: 0.7, weight: 1.6 }), rim = k.mat('#ffd05a'), leg = k.mat('#7a6fa8');
  const g = k.group([0, 0, 0], k.lathe([[0.26, 0], [0.46, 0.3], [0.52, 0.8], [0.42, 1.3], [0.2, 1.72], [0.01, 1.95]], (_x, y) => (y > 1.32 || y < 0.14 ? red : hull), [0, 0.35, 0], 24), k.torus(0.18, 0.05, rim, [0, 1.25, 0.47]), k.ball(0.17, win, [0, 1.25, 0.43], [1, 1, 0.5]));
  for (let i = 0; i < 3; i++) { const h = i * 2.094 + 0.5, m = k.group([cos(h) * 0.36, 0.62, sin(h) * 0.36], k.sdf(S.limb([0, 0, 0], [0.34, -0.5, 0], 0.13, 0.08), i === 1 ? leg : red, [[-0.2, -0.7, -0.2], [0.55, 0.2, 0.2]], 0.045)); m.rotation.y = -h; g.add(m); }
  g.rotation.z = -0.1; return g;
}, { canvas: 100, centerY: 1.1 });

/* ------------------------------------------------ the camp */
const fire = moving('lagerfeuer', 6, 9, (k) => {
  const log = k.mat('#8a5a4a'), cut = k.mat('#e0b080'), stone = k.mat('#8d8aa8'), hot = k.mat(['#ff7a3d', '#ff9b3d', '#ffc14f', '#ffe27a', '#fff3b8'], { glow: 1, soft: true }), core = k.mat('#fff3b8', { glow: 1, flat: true, soft: true });
  const g = k.group();
  for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2; g.add(k.ball(0.17, stone, [cos(a) * 0.72, 0.08, sin(a) * 0.72], [1.1, 0.8, 1])); }
  for (let i = 0; i < 4; i++) { const m = k.group([0, 0.16, 0], k.sdf(S.limb([-0.5, 0, 0], [0.5, 0.12, 0], 0.11), (x) => (abs(x) > 0.52 ? cut : log), [[-0.7, -0.2, -0.2], [0.7, 0.35, 0.2]], 0.045)); m.rotation.y = i * 0.8 + 0.3; g.add(m); }
  const flames = [[0, 0, 0.34, 1.1], [0.2, 0.08, 0.22, 0.7], [-0.2, 0.1, 0.23, 0.78], [0.04, 0.2, 0.2, 0.6]].map(([x, z, r, h], i) => { const m = k.group([x, 0.2, z], k.lathe([[r * 0.6, 0], [r, h * 0.22], [r * 0.7, h * 0.55], [0.02, h]], i === 3 ? core : hot, [0, 0, 0], 14)); g.add(m); return m; });
  return { root: g, pose: ({ a }) => flames.forEach((m, i) => { m.scale.set(1 + sin(a + i * 2) * 0.12, 1 + sin(a * 2 + i * 1.7) * 0.2, 1); m.rotation.z = sin(a + i * 1.3) * 0.13; }) };
}, { scale: 16, canvas: 72, centerY: 0.5 });
const log = still('baumstamm', (k) => {
  const bark = k.mat('#7b5560'), ring = k.mat('#dcae7e'), moss = k.mat('#6ea05e');
  return k.sdf(S.limb([-0.6, 0.2, 0], [0.6, 0.2, 0], 0.24), (x, y, z) => (abs(x) > 0.66 ? ring : y > 0.36 && sin(x * 7 + z * 3) > 0.3 ? moss : bark), [[-0.95, -0.15, -0.35], [0.95, 0.55, 0.35]], 0.05);
}, { canvas: 56, centerY: 0.25 });

export default [
  sternling, schuechterling, weckerling, kaeserad, langenacht, schattenhand,
  cotton('mondbaum', ['#3f6f9c', '#5fa3c4', '#8fd4e0', '#c4f2ee', '#ffffff'], '#f4fffb', 1), cotton('mondbaum-b', ['#7a4a96', '#a86cc4', '#cf9ae6', '#edc8fa', '#ffffff'], '#ffc2e6', 0.82),
  pillow('kissen', '#f29ab5', '#ffd1df'), pillow('kissen-b', '#86a8ea', '#c2d6ff'), dreamflower, cheeseRock, rock('mondbrocken', '#7a78b4', '#c9c6f0'), tuft('mondgras', '#7f86d0', '#d5dbff'), bed, clockTower, rocket, fire, log,
];
