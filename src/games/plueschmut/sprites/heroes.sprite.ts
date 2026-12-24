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
const DOLLS = { bruno, okka, wolke };
export function doll(k: Kit, name: keyof typeof DOLLS): Doll { mats(k); k1 = k.mat('#5b6cc4', { weight: 1.3 }); return DOLLS[name](k); }

const pose = (d: Doll) => (p: Pose) => d.act(p, p.clip === 'hit' ? HIT[p.frame] : p.clip === 'ouch' ? OUCH[p.frame] : 0);
const sheets: SheetDef[] = (Object.keys(DOLLS) as (keyof typeof DOLLS)[]).flatMap((n) => [
  sheet({ name: n, scale: 27, canvas: 100, pitch: 16, centerY: 1.0, dirs: [38], clips, contrast: 0.92, build(k) { const d = doll(k, n); return { root: k.group([0, 0, 0], d.root), pose: pose(d) }; } }),
  sheet({ name: `held-${n}`, standalone: true, scale: n === 'wolke' ? 37 : 40, canvas: 104, pitch: 10, centerY: n === 'wolke' ? 1.32 : 1.12, dirs: [12], clips: { idle: { frames: 8, fps: 8 } }, build(k) { const d = doll(k, n); return { root: k.group([0, 0, 0], d.root), pose: pose(d) }; } }),
]);
export default sheets;
