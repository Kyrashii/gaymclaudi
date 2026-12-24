import { S, THREE, sheet, type Kit, type Mat, type Pose, type SheetDef } from '@sprites';
import { INK, PI, abs, cos, face, max, sin, thread, type V } from './parts';

/** Moods a hero can show. `u` runs through a one-shot clip. */
type Act = (p: Pose, u: number) => void;
export interface Doll { root: THREE.Group; act: Act }

const clips = { idle: { frames: 8, fps: 8 }, hit: { frames: 6, fps: 16, loop: false }, ouch: { frames: 4, fps: 12, loop: false }, win: { frames: 8, fps: 10 }, down: { frames: 1, fps: 1 } };
const HIT = [-0.35, -0.6, 0.9, 1, 0.55, 0.15], OUCH = [1, 0.85, 0.5, 0.15];

/** A button with two holes, facing +z. */
function button(k: Kit, r: number, mat: Mat, at: V) {
  const hole = k.mat(INK, { flat: true, weight: 2 }), g = k.group(at), d = k.tube(r, r, r * 0.4, mat, [0, 0, 0], 20);
  d.rotation.x = PI / 2; g.add(d);
  for (const s of [-1, 1]) g.add(k.ball(r * 0.2, hole, [s * r * 0.34, 0, r * 0.42]));
  return g;
}

export function bruno(k: Kit): Doll {
  const fur = k.mat('#c98a54'), belly = k.mat('#f6dcae'), seam = k.mat('#8a5236', { weight: 2.2, flat: true }), dark = k.mat('#7d4a35'), red = k.mat('#e0475f', { weight: 1.5 }), patch = k.mat('#6fb3c8', { weight: 1.4 }), pad = k.mat('#f0b48a');
  const body = k.group([0, 0.56, 0], k.sdf(S.melt(0.2, S.egg(0, 0, 0, 0.5, 0.52, 0.43), S.ball(0, -0.16, 0.04, 0.46)), (x, y, z) => (z > 0.2 && Math.hypot(x, (y + 0.06) * 0.9) < 0.33 ? belly : fur), [[-0.7, -0.75, -0.65], [0.7, 0.7, 0.65]]));
  body.add(thread(k, [[0, 0.26, 0.45], [0, 0.05, 0.5], [0, -0.25, 0.5]], seam, 0.022));
  const head = k.group([0, 1.36, 0.02]);
  head.add(k.sdf(S.melt(0.14, S.egg(0, 0, 0, 0.66, 0.57, 0.55), S.egg(0, -0.14, 0.4, 0.29, 0.21, 0.24)), (x, y, z) => (Math.hypot(x, y + 0.14) < 0.27 && z > 0.36 ? belly : x > 0.24 && y > 0.12 && y < 0.42 && x < 0.56 && z > 0.05 ? patch : fur), [[-0.85, -0.75, -0.7], [0.85, 0.75, 0.8]], 0.04));
  for (const s of [-1, 1]) head.add(k.sdf(S.egg(0, 0, 0, 0.23, 0.23, 0.14), (x, y, z) => (z > 0.05 && Math.hypot(x, y) < 0.14 ? pad : fur), [[-0.35, -0.35, -0.3], [0.35, 0.35, 0.3]], 0.04, [0.46 * s, 0.46, -0.02]));
  head.add(face(k, { x: 0.26, y: 0.06, z: 0.49, r: 0.105, blush: '#ef8f86' }));
  head.add(k.ball(0.1, k.mat(INK, { weight: 2 }), [0, -0.05, 0.64], [1.2, 0.85, 0.7]), thread(k, [[0, -0.14, 0.66], [0, -0.26, 0.62]], seam, 0.022, 0.14), thread(k, [[0.24, 0.42, 0.34], [0.4, 0.4, 0.32], [0.52, 0.3, 0.26]], seam, 0.022, 0.07, 0.07));
  // The bow from the start relic.
  const bow = k.group([0, 0.96, 0.42], button(k, 0.1, k.mat('#ffd166', { weight: 1.6 }), [0, 0, 0.06]));
  for (const s of [-1, 1]) { const w = k.sdf(S.melt(0.05, S.limb([0, 0, 0], [0.24 * s, 0.05, 0], 0.06, 0.13), S.limb([0, 0, 0], [0.15 * s, -0.2, 0], 0.05, 0.07)), red, [[-0.45, -0.35, -0.2], [0.45, 0.3, 0.2]], 0.04); bow.add(w); }
  const arm = (s: number) => k.group([0.46 * s, 0.86, 0.04], k.sdf(S.limb([0, 0, 0], [0.2 * s, -0.36, 0.08], 0.16, 0.18), (_x, y, z) => (y < -0.36 && z > 0.06 ? pad : fur), [[-0.5, -0.65, -0.3], [0.5, 0.3, 0.4]]));
  const arms = [arm(-1), arm(1)];
  const leg = (s: number) => k.group([0.27 * s, 0.2, 0.08], k.sdf(S.melt(0.08, S.limb([0, 0.05, 0], [0.02 * s, -0.04, 0.16], 0.19, 0.19), S.ball(0.02 * s, 0, 0.24, 0.18)), (_x, _y, z) => (z > 0.36 ? pad : fur), [[-0.35, -0.35, -0.3], [0.35, 0.35, 0.5]]));
  const legs = [leg(-1), leg(1)];
  body.add(k.ball(0.13, dark, [0, -0.15, -0.46]));
  const pillow = k.group([0.1, -0.42, 0.24], k.sdf(S.egg(0, 0, 0, 0.42, 0.3, 0.17), (x, y) => (abs(sin(x * 9)) < 0.35 || abs(sin(y * 9)) < 0.3 ? k0 : white), [[-0.55, -0.45, -0.3], [0.55, 0.45, 0.3]], 0.04)); arms[1].add(pillow);
  const upper = k.group([0, 0, 0], body, head, bow, ...arms), root = k.group([0, 0, 0], upper, ...legs);
  function act({ clip, a, frame }: Pose, u: number) {
    const s = sin(a), c = cos(a);
    root.rotation.set(0, 0, 0); root.position.set(0, 0, 0); upper.rotation.set(0, 0, 0); head.rotation.set(0, 0, c * 0.025); arms[0].rotation.set(0, 0, 0); arms[1].rotation.set(-0.35, 0, 0.1); body.scale.set(1, 1, 1); head.position.y = 1.36; legs.forEach((l) => l.rotation.set(0, 0, 0));
    if (clip === 'idle') { body.scale.set(1 + s * 0.015, 1 - s * 0.022, 1 + s * 0.015); head.position.y = 1.36 - s * 0.028; arms[0].rotation.z = -s * 0.05; arms[1].rotation.x = -0.35 + s * 0.06; }
    if (clip === 'hit') { upper.rotation.set(u * 0.28, -u * 0.5, 0); arms[1].rotation.set(u < 0 ? -2.6 : -1.5 + (1 - u) * 1.1, 0, -0.2); arms[0].rotation.set(u * 0.6, 0, -0.3); root.position.z = u * 0.3; root.position.y = u > 0.5 ? 0.06 : 0; }
    if (clip === 'ouch') { upper.rotation.x = -u * 0.38; head.rotation.x = -u * 0.2; arms.forEach((m, i) => m.rotation.set(-u * 1.1, 0, (i ? 1 : -1) * u * 0.6)); root.position.z = -u * 0.2; }
    if (clip === 'win') { root.position.y = max(0, s) * 0.3; arms.forEach((m, i) => m.rotation.set(-0.2, 0, (i ? 1 : -1) * (2.3 + c * 0.25))); head.rotation.z = c * 0.09; }
    if (clip === 'down') { root.rotation.x = -1.25; root.position.set(0, 0.32, 0.4); arms.forEach((m, i) => m.rotation.set(-0.3, 0, (i ? 1 : -1) * 0.9)); }
    void frame;
  }
  return { root, act };
}
// Pillow fabric; filled in by `mats` because every kit numbers its own materials.
let k0: Mat, white: Mat;
const mats = (k: Kit) => { white = k.mat('#fff6ea', { weight: 1.2 }); k0 = k.mat('#8fc7d8', { weight: 1.2 }); };

export function okka(k: Kit): Doll {
  const skin = k.mat('#e88bb0'), pale = k.mat('#ffd9e2'), dot = k.mat('#c9608f', { weight: 1.5 }), seam = k.mat('#a8447a', { weight: 2, flat: true }), cap = k.mat('#4d6fb8'), band = k.mat('#fff3df', { weight: 1.4 });
  const spots: V[] = [[0.36, 0.38, 0.28], [0.48, 0.12, 0.2], [-0.42, 0.42, 0.12], [0.15, 0.6, 0.2]];
  const head = k.group([0, 1.12, 0]);
  head.add(k.sdf(S.melt(0.2, S.egg(0, 0.14, 0, 0.66, 0.66, 0.6), S.egg(0, -0.28, 0, 0.5, 0.3, 0.46)), (x, y, z) => (spots.some((p) => Math.hypot(x - p[0] * 1.1, y - p[1] - 0.1, z - p[2] * 1.3) < 0.12) ? dot : skin), [[-0.85, -0.75, -0.8], [0.85, 1, 0.8]], 0.045));
  head.add(face(k, { x: 0.25, y: -0.02, z: 0.52, r: 0.12, blush: '#ff6f98', mouth: 'smile', mouthY: 0.17 }));
  head.add(thread(k, [[-0.05, 0.8, 0.12], [-0.08, 0.62, 0.42], [-0.1, 0.36, 0.55]], seam, 0.022));
  // Sailor hat, a size too small.
  const hat = k.group([0.2, 0.72, 0.02], k.lathe([[0.3, 0], [0.37, 0.03], [0.36, 0.16], [0.28, 0.17]], band, [0, 0, 0], 28), k.ball(0.3, k.mat('#ffffff'), [0, 0.13, 0], [1, 0.62, 1]), k.ball(0.07, cap, [0, 0.33, 0])); hat.rotation.z = -0.3; head.add(hat);
  hat.add(k.geo(new THREE.TorusGeometry(0.375, 0.035, 8, 30), cap, [0, 0.09, 0])); hat.children.at(-1)!.rotation.x = PI / 2;
  const arms: { g: THREE.Group; i: number; ang: number }[] = [], root = k.group([0, 0, 0], head);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * PI * 2 + PI / 8, g = k.group([0, 0.72, 0]);
    g.add(k.sdf(S.melt(0.08, S.limb([0.2, 0, 0], [0.52, -0.42, 0], 0.17, 0.14), S.limb([0.52, -0.42, 0], [0.8, -0.56, 0], 0.14, 0.11), S.limb([0.8, -0.56, 0], [0.98, -0.4, 0], 0.11, 0.075)), (x, y) => (x > 0.68 && y < -0.56 + (x - 0.68) * 0.6 ? pale : y < -0.16 && x < 0.45 && y < -x * 0.95 ? pale : skin), [[-0.05, -0.75, -0.25], [1.15, 0.25, 0.25]], 0.045));
    g.rotation.y = -ang; root.add(g); arms.push({ g, i, ang });
  }
  // The brush she never lets go of.
  const brush = k.group([1.0, -0.32, 0], k.tube(0.035, 0.03, 0.75, k.mat('#d9a05b'), [0, -0.25, 0], 9), k.tube(0.06, 0.06, 0.1, k.mat('#c9ccd8'), [0, 0.48, 0], 10), k.lathe([[0.055, 0], [0.09, 0.09], [0.01, 0.27]], k.mat('#4a5fd0', { weight: 1.5 }), [0, 0.57, 0], 12));
  arms[1].g.add(brush);
  function act({ clip, a }: Pose, u: number) {
    const s = sin(a);
    root.rotation.set(0, 0, 0); root.position.set(0, 0, 0); head.rotation.set(0, 0, 0); head.scale.set(1, 1, 1); head.position.y = 1.12;
    arms.forEach(({ g, i, ang }) => { g.rotation.set(0, -ang, sin(a + i * 1.7) * 0.07); });
    brush.rotation.set(0, 0, -0.55);
    if (clip === 'idle') { head.scale.set(1 + s * 0.018, 1 - s * 0.03, 1 + s * 0.018); head.position.y = 1.12 - s * 0.03; head.rotation.z = cos(a) * 0.03; }
    if (clip === 'hit') { root.rotation.x = u * 0.22; root.position.z = u * 0.32; [0, 1, 2].forEach((i) => { arms[i].g.rotation.z = u < 0 ? 0.9 : 0.35 + u * 0.35; arms[i].g.rotation.y = -arms[i].ang + (i - 1.5) * u * 0.3; }); brush.rotation.z = u < 0 ? 0.6 : -1.1 * u; }
    if (clip === 'ouch') { root.rotation.x = -u * 0.32; root.position.z = -u * 0.2; arms.forEach(({ g }) => (g.rotation.z = u * 0.5)); head.scale.set(1 + u * 0.1, 1 - u * 0.14, 1 + u * 0.1); }
    if (clip === 'win') { root.position.y = max(0, s) * 0.25; arms.forEach(({ g, i }) => (g.rotation.z = i < 4 ? 0.95 + cos(a + i) * 0.22 : sin(a + i) * 0.15)); head.rotation.z = cos(a) * 0.1; }
    if (clip === 'down') { root.position.y = -0.18; head.scale.set(1.18, 0.68, 1.18); head.position.y = 0.82; head.rotation.z = 0.25; arms.forEach(({ g }) => (g.rotation.z = 0.28)); }
  }
  return { root, act };
}

export function wolke(k: Kit): Doll {
  const wool = k.mat('#fff4e6'), skin = k.mat('#6b5a78'), ear = k.mat('#8a7696'), hoof = k.mat('#4a3b58'), night = k.mat('#7d8fe0', { weight: 1.3 }), star = k.mat('#ffe08a', { weight: 1.6 }), pink = k.mat('#f7a8b8');
  const puffs = (n: number, r: V, size: number, seed: number) => Array.from({ length: n }, (_, i) => { const y = 1 - ((i + 0.5) / n) * 2, a = i * 2.39996 + seed, q = Math.sqrt(1 - y * y); return S.ball(cos(a) * q * r[0], y * r[1], sin(a) * q * r[2], size); });
  const body = k.group([0, 0.72, -0.04], k.sdf(S.melt(0.08, S.egg(0, 0, 0, 0.5, 0.44, 0.48), ...puffs(26, [0.48, 0.42, 0.46], 0.17, 0.4)), wool, [[-0.8, -0.75, -0.8], [0.8, 0.75, 0.8]], 0.05));
  const head = k.group([0, 1.34, 0.26]);
  head.add(k.sdf(S.melt(0.12, S.egg(0, 0, 0, 0.4, 0.44, 0.36), S.egg(0, -0.18, 0.14, 0.27, 0.22, 0.27)), skin, [[-0.6, -0.65, -0.55], [0.6, 0.6, 0.6]], 0.04));
  head.add(face(k, { x: 0.2, y: 0.03, z: 0.35, r: 0.11, kind: 'white', blush: '#e58aa5', lid: skin, tilt: -0.12 }), k.ball(0.07, pink, [0, -0.13, 0.42], [1.3, 0.8, 0.6]));
  head.add(k.sdf(S.melt(0.07, ...puffs(14, [0.36, 0.16, 0.3], 0.17, 1)), wool, [[-0.7, -0.45, -0.65], [0.7, 0.5, 0.65]], 0.045, [0, 0.4, -0.08]));
  const ears = [-1, 1].map((s) => { const g = k.group([0.36 * s, 0.12, -0.04], k.sdf(S.egg(0.2 * s, -0.05, 0, 0.24, 0.12, 0.09), (_x, _y, z) => (z > 0.03 ? pink : ear), [[-0.5, -0.25, -0.2], [0.5, 0.2, 0.2]], 0.035)); head.add(g); return g; });
  // Nightcap with a star on its tip.
  const hat = k.group([0.02, 0.58, -0.08], k.lathe([[0.34, 0], [0.35, 0.1], [0.32, 0.12]], k.mat('#fff0c9', { weight: 1.3 }), [0, 0, 0], 28), k.sdf(S.melt(0.1, S.limb([0, 0.1, 0], [-0.06, 0.4, -0.05], 0.3, 0.19), S.limb([-0.06, 0.4, -0.05], [-0.4, 0.5, -0.1], 0.19, 0.1), S.limb([-0.4, 0.5, -0.1], [-0.62, 0.26, -0.08], 0.1, 0.06)), (x, y) => (Math.floor((y - x * 0.5) * 7) % 2 ? night : k1), [[-0.85, 0, -0.45], [0.45, 0.8, 0.4]], 0.04));
  const pom = k.ball(0.12, star, [-0.66, 0.2, -0.08]); hat.add(pom); hat.rotation.z = -0.06; head.add(hat);
  const leg = (x: number, z: number) => k.group([x, 0.36, z], k.tube(0.11, 0.1, 0.32, skin, [0, -0.28, 0], 12), k.tube(0.13, 0.12, 0.12, hoof, [0, -0.36, 0.01], 12));
  const legs = [leg(-0.24, 0.2), leg(0.24, 0.2), leg(-0.24, -0.26), leg(0.24, -0.26)];
  const bell = k.group([0, 1.0, 0.52], k.ball(0.1, k.mat('#ffc83d', { weight: 1.8 }), [0, 0, 0], [1, 1.1, 1]), k.ball(0.035, hoof, [0, -0.08, 0.05])); 
  body.add(k.ball(0.17, wool, [0, 0.12, -0.6]));
  const upper = k.group([0, 0, 0], body, head, bell), root = k.group([0, 0, 0], upper, ...legs);
  function act({ clip, a }: Pose, u: number) {
    const s = sin(a), c = cos(a);
    root.rotation.set(0, 0, 0); root.position.set(0, 0, 0); upper.rotation.set(0, 0, 0); upper.position.set(0, 0, 0); head.rotation.set(0, 0, 0); head.position.set(0, 1.34, 0.26); body.scale.set(1, 1, 1); legs.forEach((l) => l.rotation.set(0, 0, 0)); ears.forEach((e, i) => e.rotation.set(0, 0, (i ? -1 : 1) * 0.12));
    if (clip === 'idle') { body.scale.set(1 + s * 0.02, 1 - s * 0.03, 1 + s * 0.02); head.position.y = 1.34 - s * 0.035; head.rotation.z = c * 0.05; ears.forEach((e, i) => (e.rotation.z = (i ? -1 : 1) * (0.12 + s * 0.12))); }
    if (clip === 'hit') { upper.rotation.x = u * 0.4; upper.position.z = u * 0.2; head.rotation.x = u * 0.35; head.position.y = 1.34 - max(0, u) * 0.22; root.position.z = u * 0.35; legs.forEach((l, i) => (l.rotation.x = (i < 2 ? -1 : 1) * u * 0.4)); }
    if (clip === 'ouch') { upper.rotation.x = -u * 0.3; root.position.z = -u * 0.2; head.rotation.x = -u * 0.25; ears.forEach((e, i) => (e.rotation.z = (i ? -1 : 1) * -u * 0.7)); }
    if (clip === 'win') { root.position.y = max(0, s) * 0.34; legs.forEach((l, i) => (l.rotation.x = (i < 2 ? -1 : 1) * max(0, s) * 0.7)); head.rotation.z = c * 0.1; ears.forEach((e, i) => (e.rotation.z = (i ? -1 : 1) * (0.1 + s * 0.6))); }
    if (clip === 'down') { root.position.y = -0.3; head.position.set(0.05, 0.98, 0.42); head.rotation.set(0.2, 0, 0.3); body.scale.set(1.08, 0.86, 1.08); legs.forEach((l, i) => (l.rotation.x = i < 2 ? -1.3 : 1.3)); }
    pom.position.y = 0.2 + (clip === 'idle' ? c * 0.03 : 0);
  }
  return { root, act };
}
let k1: Mat;

export function pim(k: Kit): Doll {
  const tin = k.mat('#4a63a8'), deep = k.mat('#34467f'), white = k.mat('#fff8ec'), gold = k.mat('#ffc83d', { weight: 1.5 }), beak = k.mat('#ff9a3d', { weight: 1.6 }), foot = k.mat('#f28a35'), red = k.mat('#e8566a', { weight: 1.4 }), pale = k.mat('#ffd7dc', { weight: 1.3 }), rivet = k.mat('#ffe08a', { flat: true, weight: 1.6 });
  const body = k.group([0, 0.62, 0]);
  body.add(k.sdf(S.melt(0.16, S.egg(0, -0.06, 0, 0.54, 0.54, 0.47), S.egg(0, 0.28, 0, 0.42, 0.36, 0.38)), (x, y, z) => (z > 0.1 && Math.hypot(x * 1.02, (y + 0.08) * 0.82) < 0.38 ? white : y < -0.42 ? deep : tin), [[-0.75, -0.8, -0.7], [0.75, 0.85, 0.7]], 0.04));
  // Tin toy: a seam of rivets down both sides and a painted heart on the belly.
  for (const s of [-1, 1]) for (const [y, z, x] of [[0.2, 0.22, 0.41], [0, 0.24, 0.47], [-0.2, 0.24, 0.48]]) body.add(k.ball(0.036, rivet, [x * s, y, z]));
  body.add(k.ball(0.075, red, [-0.055, -0.12, 0.475], [1, 1, 0.4]), k.ball(0.075, red, [0.055, -0.12, 0.475], [1, 1, 0.4]), k.ball(0.075, red, [0, -0.185, 0.475], [1.05, 1.1, 0.4]));
  const tail = k.sdf(S.limb([0, -0.3, -0.38], [0, -0.38, -0.62], 0.16, 0.07), deep, [[-0.3, -0.6, -0.8], [0.3, 0, -0.1]], 0.04); body.add(tail);
  const head = k.group([0, 1.4, 0.03]);
  head.add(k.sdf(S.egg(0, 0, 0, 0.58, 0.52, 0.51), (x, y, z) => (z > 0.12 && (Math.hypot(abs(x) - 0.2, y + 0.02) < 0.26 || Math.hypot(x, y + 0.2) < 0.27) ? white : tin), [[-0.75, -0.7, -0.7], [0.75, 0.7, 0.7]], 0.035));
  head.add(face(k, { x: 0.23, y: 0.0, z: 0.46, r: 0.105, blush: '#ff9aa8' }));
  const beaks = k.group([0, -0.12, 0.47], k.sdf(S.melt(0.05, S.limb([0, 0, 0], [0, -0.03, 0.2], 0.12, 0.05), S.egg(0, -0.02, 0.03, 0.16, 0.08, 0.1)), beak, [[-0.3, -0.25, -0.2], [0.3, 0.25, 0.4]], 0.03)); head.add(beaks);
  // Three stiff tin feathers on top.
  for (const [x, r] of [[-0.07, 0.5], [0, 0], [0.07, -0.5]]) { const f = k.sdf(S.limb([0, 0, 0], [0, 0.22, -0.03], 0.055, 0.03), deep, [[-0.15, -0.12, -0.15], [0.15, 0.35, 0.15]], 0.025, [x, 0.48, 0]); f.rotation.z = r; head.add(f); }
  const scarf = k.group([0, 1.02, 0.02], k.geo(new THREE.TorusGeometry(0.37, 0.105, 10, 34), (x, y) => (Math.floor(Math.atan2(y, x) * 3.2 + 20) % 2 ? red : pale), [0, 0, 0])); scarf.children[0].rotation.x = PI / 2;
  const end = k.group([-0.24, -0.04, 0.35], k.sdf(S.box(0, -0.2, 0.03, 0.09, 0.2, 0.035, 0.03), (_x, y) => (Math.floor((y + 1) * 8) % 2 ? red : pale), [[-0.2, -0.5, -0.12], [0.2, 0.1, 0.18]], 0.03)); end.rotation.set(-0.2, 0, -0.15); scarf.add(end);
  const wing = (s: number) => k.group([0.47 * s, 0.92, 0], k.sdf(S.melt(0.06, S.limb([0, 0, 0], [0.13 * s, -0.42, 0.02], 0.12, 0.13), S.ball(0.13 * s, -0.5, 0.03, 0.09)), (x) => (x * s < 0.04 ? white : tin), [[-0.42, -0.75, -0.25], [0.42, 0.25, 0.25]], 0.035));
  const wings = [wing(-1), wing(1)]; wings.forEach((w) => w.scale.set(1, 1, 0.7));
  const legs = [-1, 1].map((s) => k.group([0.22 * s, 0.1, 0.12], k.sdf(S.melt(0.05, S.limb([0, 0, -0.04], [0, -0.02, 0.2], 0.1, 0.09), S.ball(-0.1, -0.02, 0.22, 0.075), S.ball(0.1, -0.02, 0.22, 0.075)), foot, [[-0.3, -0.2, -0.25], [0.3, 0.2, 0.42]], 0.03)));
  // The key: big enough to show past his shoulder from the front.
  const key = k.group([0, 0.82, -0.42]), shaft = k.tube(0.07, 0.07, 0.42, gold, [0, 0, 0], 12); shaft.rotation.x = -PI / 2; key.add(shaft);
  const bow = k.group([0, 0, -0.46], k.ball(0.13, gold, [0, 0, 0]));
  for (const s of [-1, 1]) bow.add(k.geo(new THREE.TorusGeometry(0.31, 0.105, 10, 26), gold, [0.42 * s, 0, 0]));
  key.add(bow);
  const upper = k.group([0, 0, 0], body, head, scarf, key, ...wings), root = k.group([0, 0, 0], upper, ...legs);
  function act({ clip, a }: Pose, u: number) {
    const s = sin(a), c = cos(a);
    root.rotation.set(0, 0, 0); root.position.set(0, 0, 0); upper.rotation.set(0, 0, 0); upper.position.set(0, 0, 0); head.rotation.set(0, 0, 0); head.position.set(0, 1.4, 0.03); body.scale.set(1, 1, 1); end.rotation.x = -0.2;
    wings.forEach((w, i) => w.rotation.set(0, 0, (i ? 1 : -1) * 0.2)); legs.forEach((l) => l.rotation.set(0, 0, 0)); bow.rotation.z = 0.5;
    if (clip === 'idle') { bow.rotation.z = 0.5 + a / 2; upper.rotation.z = s * 0.045; head.rotation.z = -s * 0.06; head.position.y = 1.4 - abs(c) * 0.02; wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (0.24 + c * 0.1))); legs.forEach((l, i) => (l.rotation.x = -max(0, i ? s : -s) * 0.3)); }
    if (clip === 'hit') { upper.rotation.x = u * 0.34; head.rotation.x = u < 0 ? u * 0.5 : u * 0.06; head.position.z = 0.03 + max(0, u) * 0.12; root.position.z = u * 0.42; wings.forEach((w, i) => w.rotation.set(u * 1.1, 0, (i ? 1 : -1) * (0.3 + max(0, u) * 0.7))); bow.rotation.z = 0.5 + u * 1.6; }
    if (clip === 'ouch') { upper.rotation.x = -u * 0.42; root.position.z = -u * 0.2; head.rotation.set(-u * 0.15, 0, u * 0.25); wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (0.2 + u * 1.4))); legs.forEach((l) => (l.rotation.x = -u * 0.7)); }
    if (clip === 'win') { root.position.y = max(0, s) * 0.3; root.rotation.z = c * 0.08; wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (1.9 + c * 0.5))); head.rotation.z = -c * 0.1; bow.rotation.z = 0.5 + a; }
    if (clip === 'down') { root.rotation.x = 1.3; root.position.set(0, 0.42, -0.6); head.rotation.x = -0.75; head.position.set(0, 1.42, 0.02); wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * 1.3)); }
  }
  return { root, act };
}
const DOLLS = { bruno, okka, wolke, pim };
export function doll(k: Kit, name: keyof typeof DOLLS): Doll { mats(k); k1 = k.mat('#5b6cc4', { weight: 1.3 }); return DOLLS[name](k); }

const pose = (d: Doll) => (p: Pose) => d.act(p, p.clip === 'hit' ? HIT[p.frame] : p.clip === 'ouch' ? OUCH[p.frame] : 0);
const sheets: SheetDef[] = (Object.keys(DOLLS) as (keyof typeof DOLLS)[]).flatMap((n) => [
  sheet({ name: n, scale: 27, canvas: 100, pitch: 16, centerY: 1.0, dirs: [38], clips, contrast: 0.92, build(k) { const d = doll(k, n); return { root: k.group([0, 0, 0], d.root), pose: pose(d) }; } }),
  sheet({ name: `held-${n}`, standalone: true, scale: n === 'wolke' ? 37 : 40, canvas: 104, pitch: 10, centerY: n === 'wolke' ? 1.32 : 1.12, dirs: [n === 'pim' ? 30 : 12], clips: { idle: { frames: 8, fps: 8 } }, build(k) { const d = doll(k, n); return { root: k.group([0, 0, 0], d.root), pose: pose(d) }; } }),
]);
export default sheets;
