import { S, THREE, type Kit, type Mat, type Pose } from '@sprites';

/* All toys and dust creatures as models. The sheets next door decide how they are rendered. */

const { sin, cos, PI, abs, max } = Math;
type V = [number, number, number];
export interface Rig { root: THREE.Group; pose(p: Pose): void }
export type Build = (k: Kit) => Rig;

const eyeOf = (k: Kit) => ({ eye: k.mat('#2b1d33', { flat: true, weight: 4, soft: true }), shine: k.mat('#ffffff', { flat: true, weight: 9, glow: 0.35, soft: true }), blush: k.mat('#f58f96', { weight: 1.5, soft: true }) });
/** Eyes, a glint and rosy cheeks. */
function eyes(k: Kit, head: THREE.Object3D, o: { x: number; y: number; z: number; r?: number; blush?: boolean; mean?: Mat }) {
  const m = eyeOf(k), r = o.r ?? 0.115;
  for (const s of [-1, 1]) {
    head.add(k.ball(r, m.eye, [o.x * s, o.y, o.z], [0.88, 1.35, 0.45]), k.ball(r * 0.24, m.shine, [o.x * s - r * 0.3, o.y + r * 0.75, o.z + r * 0.4]));
    if (o.blush !== false) head.add(k.ball(r * 0.72, m.blush, [o.x * s * 1.62, o.y - r * 1.6, o.z - 0.09], [1, 0.62, 0.5]));
    if (o.mean) { const lid = k.box(r * 2.5, r * 0.8, r, o.mean, [o.x * s, o.y + r * 1.2, o.z + r * 0.15]); lid.rotation.z = s * 0.38; head.add(lid); }
  }
}
export const squash = (o: THREE.Object3D, y: number) => o.scale.set(1 / Math.sqrt(y), y, 1 / Math.sqrt(y));

/** How far into the blow, -1 (wind up) to 1 (hit). */
const blow = (t: number) => (t < 0.3 ? -t / 0.3 : t < 0.55 ? -1 + ((t - 0.3) / 0.25) * 2 : 1 - (t - 0.55) / 0.45);

interface Parts { body: THREE.Object3D; head: THREE.Object3D; arms?: THREE.Object3D[]; feet?: THREE.Object3D[]; footY?: number; tail?: THREE.Object3D; extra?(p: Pose, hit: number): void; hover?: number; bounce?: number; lean?: number }
/** Movement that all of them share: breathing, a bouncing walk, a lunge forward. */
function rig(root: THREE.Group, q: Parts): Rig {
  const y0 = q.body.position.y, h0 = q.head.position.y, feet = (q.feet ?? []).map((f) => f.position.clone());
  const inner = new THREE.Group(); inner.add(...root.children); root.add(inner);
  return {
    root,
    pose(p) {
      const { a, t, clip } = p, walk = clip === 'walk', hit = clip === 'hit' ? blow(t) : 0, s = sin(a);
      const hop = walk ? abs(s) * (q.bounce ?? 0.14) : 0, breathe = walk || hit ? 0 : s * 0.022, hover = q.hover ? q.hover + sin(a) * 0.07 : 0;
      inner.position.set(0, hop + hover + max(0, hit) * 0.08, hit * 0.28);
      inner.rotation.set((walk ? 0.12 : 0) + hit * (q.lean ?? 0.38), 0, walk ? s * 0.07 : 0);
      q.body.scale.set(1 - breathe, 1 + breathe, 1 - breathe); q.body.position.y = y0;
      q.head.position.y = h0 + breathe * 2 - (walk ? abs(cos(a)) * 0.05 : 0);
      q.head.rotation.set(walk ? -0.06 : -hit * 0.2, 0, walk ? -s * 0.06 : cos(a) * 0.025);
      q.feet?.forEach((f, i) => { const b = a + i * PI, o = feet[i]; f.position.set(o.x, o.y + (walk ? max(0, cos(b)) * 0.18 - hop : 0), o.z + (walk ? sin(b) * 0.24 : 0) - hit * 0.12); f.rotation.x = walk ? -cos(b) * 0.4 : -hit * 0.2; });
      q.arms?.forEach((m, i) => { const e = i ? 1 : -1; m.rotation.set(walk ? e * s * 0.8 : hit ? (i ? -0.4 - (hit + 1) * 1.05 : 0.5 * hit) : -0.1 + breathe * 3, 0, e * (0.12 + breathe * 2)); });
      if (q.tail) q.tail.rotation.y = s * (walk ? 0.4 : 0.2);
      q.extra?.(p, hit);
    },
  };
}
const foot = (k: Kit, m: Mat, x: number, r = 0.17, z = 0.05) => k.group([x, r, 0], k.ball(r, m, [0, 0, z], [0.95, 0.9, 1.3]));

/* --------------------------------------------------------------- heroes */

const oskar: Build = (k) => {
  const fur = k.mat('#c48a52'), belly = k.mat('#ecc791'), dark = k.mat('#7d4a33', { weight: 1.6 }), patch = k.mat('#5b8fc7', { weight: 1.8 }), stitch = k.mat('#fff1cf', { flat: true, weight: 2.4 }), bow = k.mat('#d9483f', { weight: 1.5 });
  const body = k.group([0, 0.58, 0], k.sdf(S.melt(0.2, S.egg(0, 0, 0, 0.5, 0.5, 0.42), S.ball(0, -0.13, 0.05, 0.45)), (x, y, z) => (x > 0.1 && x < 0.38 && y > -0.14 && y < 0.14 && z > 0.2 ? patch : z > 0.24 && x * x + (y + 0.06) ** 2 < 0.1 ? belly : fur), [[-0.7, -0.7, -0.65], [0.7, 0.65, 0.65]]));
  for (const s of [-1, 1]) body.add(k.ball(0.13, bow, [0.15 * s, 0.42, 0.37], [1.2, 0.95, 0.6])); body.add(k.ball(0.07, bow, [0, 0.42, 0.44]));
  const head = k.group([0, 1.3, 0.03], k.sdf(S.melt(0.12, S.egg(0, 0, 0, 0.62, 0.55, 0.52), S.egg(0, -0.13, 0.36, 0.27, 0.2, 0.24)), (_x, y, z) => (z > 0.44 && y < 0.06 ? belly : fur), [[-0.8, -0.7, -0.7], [0.8, 0.7, 0.75]]));
  for (const s of [-1, 1]) head.add(k.ball(0.24, (_x, _y, z) => (z > 0.6 ? dark : fur), [0.46 * s, 0.42, 0], [1, 1, 0.6]), k.ball(0.14, belly, [0.46 * s, 0.42, 0.11], [1, 1, 0.5]));
  eyes(k, head, { x: 0.25, y: 0.06, z: 0.47, r: 0.105 });
  head.add(k.ball(0.085, dark, [0, -0.04, 0.6], [1.3, 0.85, 0.7]));
  const st = k.box(0.3, 0.05, 0.05, stitch, [0.3, 0.36, 0.42]); st.rotation.z = -0.4; head.add(st);
  const arm = (s: number) => k.group([0.44 * s, 0.86, 0.04], k.sdf(S.limb([0, 0, 0], [0.13 * s, -0.33, 0.06], 0.15, 0.17), fur, [[-0.5, -0.65, -0.35], [0.5, 0.3, 0.45]]), k.ball(0.1, belly, [0.14 * s, -0.42, 0.15], [1, 0.8, 0.8]));
  // A pot lid for a shield.
  const lid = k.mat('#c9d3e2'), knob = k.mat('#e0554f'), arms = [arm(-1), arm(1)], disc = k.group([-0.2, -0.3, 0.26], k.ball(0.36, lid, [0, 0, 0], [1, 1, 0.24]), k.ball(0.27, k.mat('#aab6cc'), [0, 0, 0.055], [1, 1, 0.2]), k.ball(0.085, knob, [0, 0, 0.13])); disc.rotation.y = -0.25; arms[0].add(disc);
  const feet = [foot(k, dark, -0.24, 0.2), foot(k, dark, 0.24, 0.2)];
  return rig(k.group([0, 0, 0], body, head, ...arms, ...feet), { body, head, arms, feet });
};

const lotte: Build = (k) => {
  const skin = k.mat('#ffe0c2'), dress = k.mat('#e0506d'), dot = k.mat('#ffd3dc', { weight: 1.5 }), hair = k.mat('#e8923a'), hair2 = k.mat('#c96e2b'), shoe = k.mat('#5a3a63'), band = k.mat('#4aa9a0', { weight: 1.6 }), steel = k.mat('#dfe8f5', { weight: 2.4 }), thread = k.mat('#ff5f7f', { weight: 1.5 });
  const body = k.group([0, 0.55, 0], k.lathe([[0, -0.3], [0.5, -0.3], [0.5, -0.24], [0.34, 0.08], [0.21, 0.35], [0, 0.4]], (x, y, z) => ((Math.round(Math.atan2(x, z) * 3.2) + Math.round(y * 7)) % 3 === 0 && y > -0.2 && y < 0.25 ? dot : dress)));
  body.add(k.ball(0.16, k.mat('#fff7e8'), [0, -0.02, 0.27], [1.25, 1.3, 0.5]));
  const head = k.group([0, 1.24, 0.02], k.ball(0.5, skin, [0, 0, 0], [1.08, 0.98, 0.95]), k.ball(0.55, (x, y, z) => (z > 0.2 && x * x * 1.05 + (y + 0.28) ** 2 < 0.52 ? skin : abs(sin(x * 9)) < 0.22 ? hair2 : hair), [0, 0.09, -0.07], [1.05, 0.96, 0.95]));
  for (const s of [-1, 1]) {
    const tail = k.group([0.5 * s, 0.05, -0.05]); for (let i = 0; i < 4; i++) tail.add(k.ball(0.17 - i * 0.017, i % 2 ? hair2 : hair, [0.09 * s + i * 0.035 * s, -i * 0.17, 0.02], [1, 0.85, 1])); tail.add(k.ball(0.09, band, [0.13 * s, -0.55, 0.02])); head.add(tail);
    head.add(k.ball(0.17, hair, [0.17 * s, 0.32, 0.4], [1.2, 0.6, 0.5]));
  }
  head.add(k.ball(0.14, band, [0.3, 0.47, 0.2], [1.2, 0.7, 0.7]), k.ball(0.14, band, [0.06, 0.53, 0.22], [1.2, 0.7, 0.7]), k.ball(0.07, dress, [0.18, 0.51, 0.27]));
  eyes(k, head, { x: 0.2, y: -0.04, z: 0.46 });
  const arm = (s: number) => k.group([0.27 * s, 0.84, 0.03], k.sdf(S.limb([0, 0, 0], [0.15 * s, -0.27, 0.07], 0.1, 0.11), (_x, y) => (y > -0.13 ? dress : skin), [[-0.4, -0.5, -0.25], [0.4, 0.2, 0.35]]));
  const arms = [arm(-1), arm(1)], needle = k.group([0.16, -0.29, 0.1], k.tube(0.045, 0.015, 0.85, steel, [0, 0, 0], 8), k.torus(0.07, 0.025, steel, [0, -0.06, 0]), k.sdf(S.limb([0, -0.06, 0], [0.14, -0.3, -0.12], 0.03), thread, [[-0.1, -0.45, -0.25], [0.3, 0.1, 0.1]], 0.03)); needle.rotation.x = 0.7; arms[1].add(needle);
  const feet = [foot(k, shoe, -0.17, 0.14), foot(k, shoe, 0.17, 0.14)];
  return rig(k.group([0, 0, 0], body, head, ...arms, ...feet), { body, head, arms, feet });
};

const rums: Build = (k) => {
  const skin = k.mat('#63b868'), belly = k.mat('#e8f3b4'), spike = k.mat('#ff9d4a', { weight: 1.3 }), claw = k.mat('#fff6df', { weight: 1.7 }), spot = k.mat('#3f9560');
  const body = k.group([0, 0.62, 0], k.sdf(S.melt(0.22, S.egg(0, 0, 0, 0.45, 0.48, 0.42), S.limb([0, -0.18, -0.25], [0, -0.3, -0.72], 0.32, 0.17)), (x, y, z) => (z > 0.18 && abs(x) < 0.27 ? belly : sin(x * 11) * sin(y * 12 + 1) * sin(z * 9) > 0.45 ? spot : skin), [[-0.7, -0.75, -1.1], [0.7, 0.7, 0.7]]));
  const tail = k.group([0, -0.29, -0.7], k.sdf(S.limb([0, 0, 0], [0, 0.2, -0.45], 0.18, 0.06), skin, [[-0.3, -0.3, -0.7], [0.3, 0.45, 0.3]])); body.add(tail);
  for (let i = 0; i < 3; i++) { const c = k.tube(0.13, 0.01, 0.25, spike, [0, 0.3 - i * 0.26, -0.33 - i * 0.12], 6); c.rotation.x = -1.1; body.add(c); }
  const head = k.group([0, 1.32, 0.12], k.sdf(S.melt(0.14, S.egg(0, 0.04, -0.04, 0.53, 0.5, 0.48), S.egg(0, -0.15, 0.3, 0.42, 0.24, 0.36)), (_x, y, z) => (y < -0.17 && z > 0.05 ? belly : skin), [[-0.75, -0.65, -0.75], [0.75, 0.75, 0.95]]));
  for (let i = 0; i < 3; i++) { const c = k.tube(0.15, 0.01, 0.29, spike, [0, 0.5 - i * i * 0.075, 0.12 - i * 0.26], 6); c.rotation.x = -0.25 - i * 0.5; head.add(c); }
  eyes(k, head, { x: 0.27, y: 0.14, z: 0.4 });
  for (const s of [-1, 1]) { head.add(k.ball(0.035, spot, [0.1 * s, -0.03, 0.65])); const t = k.tube(0.055, 0.005, 0.11, claw, [0.17 * s, -0.24, 0.56], 5); t.rotation.x = PI; head.add(t); }
  const arm = (s: number) => k.group([0.36 * s, 0.84, 0.18], k.sdf(S.limb([0, 0, 0], [0.1 * s, -0.15, 0.17], 0.1, 0.1), skin, [[-0.35, -0.4, -0.2], [0.35, 0.2, 0.4]]), k.ball(0.05, claw, [0.11 * s, -0.17, 0.28]));
  const arms = [arm(-1), arm(1)], feet = [-1, 1].map((s) => { const f = foot(k, skin, 0.25 * s, 0.21); for (const x of [-0.1, 0, 0.1]) f.add(k.ball(0.05, claw, [x, -0.09, 0.3])); return f; });
  return rig(k.group([0, 0, 0], body, head, ...arms, ...feet), { body, head, arms, feet, tail, lean: 0.45 });
};

const bolle: Build = (k) => {
  const tin = k.mat('#7fa3cc'), tin2 = k.mat('#5b7cab'), pale = k.mat('#e4edf7'), red = k.mat('#e2574c', { weight: 1.3 }), gold = k.mat('#f0bd4b', { weight: 1.4 }), screen = k.mat('#23324f', { flat: true }), led = k.mat(['#4fe0c0', '#7ff0d0', '#a8ffe6', '#d8fff4', '#ffffff'], { glow: 1, flat: true, weight: 4, soft: true }), blush = k.mat('#f58f96', { weight: 1.5, soft: true });
  const body = k.group([0, 0.6, 0], k.sdf(S.box(0, 0, 0, 0.43, 0.36, 0.34, 0.1), (_x, y) => (y < -0.23 ? tin2 : tin), [[-0.6, -0.5, -0.5], [0.6, 0.5, 0.5]]), k.box(0.42, 0.28, 0.05, pale, [0, 0.03, 0.34]), k.ball(0.075, red, [-0.1, 0.05, 0.38]), k.ball(0.075, gold, [0.11, 0.05, 0.38]));
  const key = k.group([0, 0.05, -0.36], k.tube(0.05, 0.05, 0.18, gold, [0, 0, 0], 8)); key.children[0].rotation.x = -PI / 2; for (const s of [-1, 1]) key.add(k.torus(0.12, 0.05, gold, [0.13 * s, 0, -0.2])); body.add(key);
  const head = k.group([0, 1.26, 0.02], k.sdf(S.box(0, 0, 0, 0.5, 0.36, 0.4, 0.13), tin, [[-0.65, -0.5, -0.55], [0.65, 0.5, 0.55]]), k.box(0.78, 0.46, 0.06, screen, [0, -0.01, 0.39]));
  for (const s of [-1, 1]) { head.add(k.ball(0.105, led, [0.19 * s, 0.03, 0.43], [0.85, 1.3, 0.3]), k.ball(0.065, blush, [0.31 * s, -0.13, 0.43], [1, 0.6, 0.3])); const ear = k.tube(0.13, 0.13, 0.1, red, [0.5 * s, 0, 0], 12); ear.rotation.z = -s * PI / 2; head.add(ear); }
  head.add(k.box(0.13, 0.035, 0.04, led, [0, -0.12, 0.42]));
  const bulb = k.ball(0.1, led, [0, 0.66, 0]); head.add(k.tube(0.035, 0.035, 0.28, tin2, [0, 0.34, 0], 8), bulb);
  const arm = (s: number) => k.group([0.5 * s, 0.8, 0], k.ball(0.12, tin2), k.sdf(S.limb([0, 0, 0], [0.07 * s, -0.3, 0.05], 0.075), pale, [[-0.3, -0.45, -0.2], [0.3, 0.2, 0.3]]), k.ball(0.13, red, [0.08 * s, -0.36, 0.07]));
  const arms = [arm(-1), arm(1)], feet = [-1, 1].map((s) => k.group([0.22 * s, 0.13, 0.02], k.sdf(S.box(0, 0, 0.04, 0.17, 0.12, 0.23, 0.07), red, [[-0.3, -0.25, -0.3], [0.3, 0.25, 0.4]])));
  return rig(k.group([0, 0, 0], body, head, ...arms, ...feet), { body, head, arms, feet, bounce: 0.09, extra: ({ a }, hit) => { key.rotation.z = a / 2; bulb.scale.setScalar(0.1 * (1 + max(0, hit) * 0.7 + sin(a) * 0.12)); } });
};

const luna: Build = (k) => {
  const moon = k.mat(['#d99a3a', '#edb84e', '#f9d870', '#ffeb9e', '#fff8d4'], { glow: 0.45 }), crater = k.mat('#e3ac48', { glow: 0.35, soft: true }), cap = k.mat('#6d6bd0'), cap2 = k.mat('#a9a4f0', { weight: 1.4 }), fluff = k.mat('#ffffff', { weight: 1.3 }), cloud = k.mat('#dfe6ff');
  const body = k.group([0, 0.42, 0], k.sdf(S.melt(0.12, S.ball(0, 0, 0, 0.27), S.ball(0.3, -0.05, 0, 0.21), S.ball(-0.3, -0.05, 0, 0.21), S.ball(0.1, 0.02, 0.18, 0.2), S.ball(-0.12, -0.02, -0.16, 0.2)), cloud, [[-0.65, -0.45, -0.55], [0.65, 0.45, 0.55]]));
  const head = k.group([0, 1.05, 0], k.ball(0.55, (x, y, z) => (Math.hypot(x - 0.5, y + 0.5) < 0.24 || Math.hypot(x + 0.62, y - 0.02) < 0.18 || (z < -0.4 && sin(x * 7) * sin(y * 7) > 0.6) ? crater : moon), [0, 0, 0], [1, 1, 0.86]));
  eyes(k, head, { x: 0.2, y: 0, z: 0.46 });
  const hat = k.group([0, 0.36, -0.03]); hat.rotation.z = -0.22;
  hat.add(k.sdf(S.melt(0.1, S.limb([0, 0, 0], [0.08, 0.34, -0.06], 0.4, 0.19), S.limb([0.08, 0.34, -0.06], [0.45, 0.44, -0.08], 0.19, 0.08)), (_x, y) => (sin(y * 24) > 0.45 ? cap2 : cap), [[-0.6, -0.15, -0.6], [0.75, 0.75, 0.6]], 0.045));
  const brim = k.torus(0.4, 0.09, fluff, [0, 0, 0]); brim.rotation.x = PI / 2; const pom = k.ball(0.13, fluff, [0.56, 0.4, -0.08]); hat.add(brim, pom); head.add(hat);
  return rig(k.group([0, 0, 0], body, head), { body, head, hover: 0.14, bounce: 0.08, extra: ({ a }) => { pom.position.y = 0.38 + sin(a - 1) * 0.05; } });
};

const quietsch: Build = (k) => {
  const duck = k.mat('#ffc93c'), beak = k.mat('#ff8a3c', { weight: 1.4 }), hat = k.mat('#2f4f8f'), white = k.mat('#fdfdf8'), gold = k.mat('#ffe08a', { weight: 2, glow: 0.2 }), glass = k.mat('#3b2b45', { flat: true, weight: 2.5 });
  const body = k.group([0, 0.45, 0], k.sdf(S.melt(0.16, S.egg(0, 0, 0, 0.56, 0.4, 0.62), S.limb([0, 0.05, -0.4], [0, 0.32, -0.8], 0.24, 0.07)), duck, [[-0.75, -0.55, -1.1], [0.75, 0.6, 0.8]]));
  const wings = [-1, 1].map((s) => { const w = k.group([0.5 * s, 0.1, 0], k.ball(0.28, duck, [0.05 * s, -0.05, -0.08], [0.42, 0.75, 1.2])); body.add(w); return w; });
  body.add(k.ball(0.3, k.mat('#e9574d', { weight: 1.3 }), [0, 0.25, 0.32], [1.1, 0.35, 0.8]));
  const head = k.group([0, 1.12, 0.14], k.ball(0.49, duck), k.sdf(S.melt(0.05, S.egg(0, 0.02, 0.1, 0.23, 0.07, 0.22), S.egg(0, -0.07, 0.06, 0.17, 0.05, 0.17)), beak, [[-0.35, -0.25, -0.25], [0.35, 0.25, 0.45]], 0.035, [0, -0.08, 0.42]));
  eyes(k, head, { x: 0.22, y: 0.1, z: 0.41, r: 0.105 });
  const patch = k.ball(0.15, glass, [0.22, 0.1, 0.43], [1, 1, 0.4]); void patch;
  const cap = k.group([0, 0.36, -0.02], k.sdf(S.melt(0.05, S.egg(0, 0.18, -0.02, 0.5, 0.2, 0.46), S.egg(0, 0.02, 0, 0.42, 0.14, 0.42)), (_x, y) => (y > 0.1 ? white : hat), [[-0.65, -0.2, -0.65], [0.65, 0.5, 0.65]]), k.ball(0.3, hat, [0, -0.02, 0.3], [1.1, 0.2, 0.75]), k.ball(0.09, gold, [0, 0.07, 0.44])); cap.rotation.set(-0.08, 0, -0.12); head.add(cap);
  const feet = [foot(k, beak, -0.2, 0.11, 0.12), foot(k, beak, 0.2, 0.11, 0.12)];
  return rig(k.group([0, 0, 0], body, head, ...feet), { body, head, feet, bounce: 0.18, extra: ({ a, clip }, hit) => wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (clip === 'walk' ? 0.5 + sin(a * 2) * 0.4 : 0.1 + max(0, hit) * 0.9 + sin(a) * 0.05); }) });
};

const kiri: Build = (k) => {
  const paper = k.mat(['#c45f93', '#e283ae', '#f9b6cf', '#ffd6e3', '#fff2f6']), back = k.mat(['#8c7fc9', '#a99be0', '#d7cff7', '#ece8ff', '#ffffff']), ink = k.mat('#7d8fd6', { flat: true, weight: 1.6 }), red = k.mat('#e24f63', { weight: 1.8 });
  const m = eyeOf(k);
  const fold = (pts: V[], faces: V[], paint: Mat | ((x: number, y: number, z: number) => Mat), at: V = [0, 0, 0]) => { const g = new THREE.BufferGeometry(), v: number[] = []; for (const f of faces) for (const flip of [0, 1]) for (const i of flip ? [f[0], f[2], f[1]] : f) v.push(...pts[i].map((x, j) => x + (flip && j === 1 ? -0.012 : 0))); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return k.geo(g, paint, at); };
  const body = k.group([0, 0.72, 0], fold([[0, 0.16, 0.5], [0.36, 0.08, 0], [-0.36, 0.08, 0], [0, 0.2, -0.5], [0, -0.42, 0.05]], [[0, 1, 4], [0, 4, 2], [3, 4, 1], [3, 2, 4], [0, 2, 3], [0, 3, 1]], paper));
  const tail = k.group([0, 0.05, -0.36], fold([[0.1, 0, 0], [-0.1, 0, 0], [0, 0.62, -0.5], [0, -0.1, -0.05]], [[0, 2, 1], [0, 3, 2], [1, 2, 3]], back)); body.add(tail);
  const wings = [-1, 1].map((s) => { const w = k.group([0.16 * s, 0.1, 0], fold([[0, 0, 0.46], [0, 0, -0.44], [1.0 * s, 0.62, -0.2], [0.45 * s, 0.36, 0.16]], [[0, 1, 3], [1, 2, 3], [0, 3, 2]], (x, _y, z) => (abs(x) > 0.3 && sin(z * 42) > 0.8 ? ink : abs(x) > 0.72 ? back : paper))); body.add(w); return w; });
  const head = k.group([0, 1.08, 0.36], k.sdf(S.limb([0, -0.36, -0.1], [0, 0.08, 0.04], 0.11, 0.17), paper, [[-0.35, -0.6, -0.35], [0.35, 0.4, 0.4]], 0.04), k.sdf(S.egg(0, 0.19, 0.06, 0.4, 0.36, 0.36), (_x, y) => (y > 0.42 ? red : paper), [[-0.55, -0.3, -0.45], [0.55, 0.7, 0.55]], 0.045));
  const beak = k.tube(0.1, 0.005, 0.34, back, [0, 0.1, 0.34], 4); beak.rotation.x = PI / 2 + 0.15; head.add(beak);
  for (const s of [-1, 1]) head.add(k.ball(0.105, m.eye, [0.2 * s, 0.21, 0.34], [0.9, 1.35, 0.5]), k.ball(0.022, m.shine, [0.2 * s - 0.03, 0.29, 0.4]), k.ball(0.06, m.blush, [0.26 * s, 0.07, 0.27], [1, 0.6, 0.5]));
  return rig(k.group([0, 0, 0], body, head), { body, head, tail, hover: 0.22, bounce: 0.05, lean: 0.5, extra: ({ a, clip }, hit) => wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (sin(clip === 'walk' ? a * 2 : a) * (clip === 'walk' ? 0.65 : 0.4) + 0.2 - hit * 0.5); }) });
};

const hotte: Build = (k) => {
  const wood = k.mat('#c67a45'), wood2 = k.mat('#8d4c33'), mane = k.mat('#f6e3bd'), saddle = k.mat('#3f8fa0', { weight: 1.3 }), trim = k.mat('#ffd266', { weight: 1.8 }), cream = k.mat('#f3d3a4');
  const body = k.group([0, 0.86, -0.05], k.sdf(S.melt(0.16, S.egg(0, 0, 0, 0.37, 0.34, 0.56), S.limb([0, 0.1, 0.36], [0, 0.42, 0.5], 0.24, 0.2)), wood, [[-0.55, -0.5, -0.8], [0.55, 0.8, 0.85]]), k.ball(0.38, saddle, [0, 0.1, -0.08], [1.06, 0.8, 0.72]), k.ball(0.39, trim, [0, 0.02, -0.08], [1.05, 0.62, 0.62]));
  const tail = k.group([0, 0.12, -0.56], k.sdf(S.melt(0.1, S.limb([0, 0, 0], [0, -0.1, -0.22], 0.1, 0.16), S.limb([0, -0.1, -0.22], [0, -0.42, -0.26], 0.16, 0.05)), mane, [[-0.3, -0.6, -0.55], [0.3, 0.25, 0.25]])); body.add(tail);
  for (const x of [-1, 1]) for (const z of [-1, 1]) body.add(k.sdf(S.limb([0.24 * x, -0.15, 0.32 * z], [0.28 * x, -0.62, 0.42 * z], 0.13, 0.1), (_x, y) => (y < -0.5 ? cream : wood), [[-0.55, -0.85, -0.7], [0.55, 0.1, 0.7]], 0.06));
  const head = k.group([0, 1.5, 0.42], k.sdf(S.melt(0.14, S.egg(0, 0.03, 0, 0.36, 0.36, 0.36), S.egg(0, -0.1, 0.3, 0.26, 0.23, 0.28)), (_x, _y, z) => (z > 0.36 ? cream : wood), [[-0.55, -0.55, -0.55], [0.55, 0.6, 0.75]]));
  for (let i = 0; i < 5; i++) head.add(k.ball(0.17 - i * 0.008, mane, [0.03 * (i % 2 ? 1 : -1), 0.38 - i * i * 0.05, 0.16 - i * 0.16], [0.9, 1, 1]));
  for (const s of [-1, 1]) head.add(k.sdf(S.limb([0.2 * s, 0.32, -0.05], [0.26 * s, 0.55, -0.06], 0.1, 0.03), wood, [[-0.45, 0.1, -0.3], [0.45, 0.7, 0.2]], 0.04), k.ball(0.035, wood2, [0.09 * s, -0.08, 0.56]));
  const strap = k.torus(0.28, 0.035, trim, [0, -0.06, 0.2]); head.add(strap);
  eyes(k, head, { x: 0.23, y: 0.1, z: 0.3, r: 0.1 });
  const rockers = [-1, 1].map((s) => k.sdf((x, y, z) => { const r = Math.hypot(y - 2.05, z) - 1.95; return Math.hypot(max(abs(x - 0.3 * s) - 0.05, 0), max(abs(r) - 0.05, 0)) - 0.045 + max(0, abs(z) - 0.92) * 2; }, wood2, [[0.3 * s - 0.25, -0.1, -1.1], [0.3 * s + 0.25, 0.65, 1.1]], 0.05));
  const root = k.group([0, 0, 0], body, head, ...rockers);
  const r = rig(root, { body, head, tail, bounce: 0.05, lean: 0.3 });
  return { root, pose(p) { r.pose(p); const w = root.children[0]; w.rotation.x += p.clip === 'walk' ? sin(p.a) * 0.24 - 0.1 : p.clip === 'idle' ? sin(p.a) * 0.06 : 0; w.position.y += abs(w.rotation.x) * 0.15; } };
};

/* ---------------------------------------------------------------- foes */

const fluffy = (k: Kit, hex: string) => { const a = k.mat(hex), b = k.mat(hex, { soft: true }); return { a, b }; };
/** A ball of dust with wisps sticking out. */
function dust(k: Kit, r: number, paint: Mat, n = 26, len = 0.24, seed = 1) {
  const g = k.group([0, 0, 0], k.ball(r, paint));
  for (let i = 0; i < n; i++) { const y = 1 - ((i + 0.5) / n) * 1.8, a = i * 2.39996 + seed, q = Math.sqrt(max(0, 1 - y * y)), d = new THREE.Vector3(cos(a) * q, y, sin(a) * q); if (d.z > 0.62 && abs(d.x) < 0.7 && d.y < 0.6) continue; if (i % 3) { g.add(k.ball(r * (0.26 + ((i * 7) % 5) * 0.035), paint, [d.x * r * 0.88, d.y * r * 0.88, d.z * r * 0.88])); continue; } const c = k.tube(r * 0.26, 0.03, r * 0.42 + len * (0.35 + ((i * 7) % 5) * 0.13), paint, [d.x * r * 0.72, d.y * r * 0.72, d.z * r * 0.72], 9); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.add(new THREE.Vector3(0.3 * sin(i), 0.35, 0)).normalize()); g.add(c); }
  return g;
}

const wollmaus: Build = (k) => {
  const { a: fur } = fluffy(k, '#9a93ad'), ear = k.mat('#e2a5b5', { weight: 1.3 }), dark = k.mat('#6b6482');
  const body = k.group([0, 0.46, 0], dust(k, 0.42, fur)), head = k.group([0, 0.5, 0.3]);
  for (const s of [-1, 1]) head.add(k.ball(0.2, fur, [0.29 * s, 0.33, -0.2], [1, 1, 0.5]), k.ball(0.12, ear, [0.29 * s, 0.33, -0.1], [1, 1, 0.4]));
  eyes(k, head, { x: 0.16, y: 0.04, z: 0.11, r: 0.1, mean: dark }); head.add(k.ball(0.055, ear, [0, -0.08, 0.17]));
  const tail = k.group([0, 0.32, -0.4], k.sdf(S.melt(0.05, S.limb([0, 0, 0], [0.12, 0.06, -0.3], 0.05), S.limb([0.12, 0.06, -0.3], [-0.05, 0.25, -0.5], 0.05, 0.03)), ear, [[-0.25, -0.15, -0.65], [0.3, 0.4, 0.15]], 0.035));
  return rig(k.group([0, 0, 0], body, head, tail), { body, head, tail, bounce: 0.26, lean: 0.3 });
};
const socke: Build = (k) => {
  const knit = k.mat('#5fa8c4'), stripe = k.mat('#f4f0dc'), toe = k.mat('#e8794e'), mouth = k.mat('#8c3246', { flat: true });
  const paint = (_x: number, y: number) => (sin(y * 15) > 0.35 ? stripe : knit);
  const body = k.group([0, 0.02, 0], k.sdf(S.melt(0.14, S.limb([0, 0.18, -0.42], [0, 0.24, 0.05], 0.2, 0.25), S.limb([0, 0.24, 0.05], [0, 0.85, -0.12], 0.25, 0.24)), paint, [[-0.45, -0.15, -0.8], [0.45, 1.2, 0.45]]));
  const top = k.group([0, 1.12, 0], k.sdf(S.limb([0, 0.04, -0.12], [0, -0.02, 0.32], 0.36, 0.36), (_x, y, z) => (y < -0.1 && y > -0.2 && z > 0.18 ? mouth : y < -0.1 && z > 0.2 ? toe : paint(0, y)), [[-0.55, -0.5, -0.6], [0.55, 0.55, 0.85]]));
  const button = k.mat('#ffd35c', { weight: 2 }), m = eyeOf(k);
  top.add(k.ball(0.17, button, [-0.17, 0.12, 0.6], [1, 1, 0.5]), k.ball(0.17, k.mat('#ffffff'), [0.17, 0.12, 0.6], [1, 1, 0.5]), k.ball(0.1, m.eye, [0.16, 0.12, 0.68], [0.9, 1.2, 0.5]), k.ball(0.08, m.eye, [-0.16, 0.12, 0.68], [1, 1, 0.5]));
  const cuff = k.torus(0.2, 0.08, toe, [0, 0.18, -0.55]); body.add(cuff);
  return rig(k.group([0, 0, 0], body, top), { body, head: top, bounce: 0.1, lean: 0.5, extra: ({ a, clip }, hit) => { top.position.x = sin(a) * (clip === 'walk' ? 0.12 : 0.05); top.rotation.x -= max(0, hit) * 0.3; } });
};
const stift: Build = (k) => {
  const paint = k.mat('#f0b93a'), paint2 = k.mat('#d7932f'), wood = k.mat('#f3d6a6'), lead = k.mat('#3c3550'), metal = k.mat('#c5cede'), rubber = k.mat('#f08a9b'), glove = k.mat('#fff4e2', { weight: 1.4 });
  const body = k.group([0, 0.2, 0], k.tube(0.27, 0.27, 0.82, (x, _y, z) => (abs(((Math.atan2(x, z) / PI) * 3 + 6) % 2) < 1 ? paint : paint2), [0, 0.12, 0], 6), k.tube(0.29, 0.29, 0.14, metal, [0, 0, 0], 14), k.ball(0.26, rubber, [0, 0, 0], [1, 0.75, 1]));
  const head = k.group([0, 1.14, 0], k.tube(0.28, 0.09, 0.36, wood, [0, 0, 0], 12), k.tube(0.1, 0.01, 0.16, lead, [0, 0.34, 0], 10));
  const face = k.group([0, -0.26, 0.22]); eyes(k, face, { x: 0.12, y: 0, z: 0.04, r: 0.085, mean: paint2 }); head.add(face);
  const arm = (s: number) => k.group([0.28 * s, 0.68, 0], k.sdf(S.limb([0, 0, 0], [0.14 * s, -0.14, 0.05], 0.045), lead, [[-0.3, -0.3, -0.15], [0.3, 0.15, 0.2]], 0.035), k.ball(0.095, glove, [0.17 * s, -0.18, 0.07]));
  const arms = [arm(-1), arm(1)], dart = k.group([0.17, -0.18, 0.12], k.tube(0.035, 0.035, 0.4, lead, [0, -0.1, 0], 6)); arms[1].add(dart);
  const feet = [foot(k, lead, -0.14, 0.1), foot(k, lead, 0.14, 0.1)];
  return rig(k.group([0, 0, 0], body, head, ...arms, ...feet), { body, head, arms, feet, bounce: 0.18, extra: ({ t, clip }) => { dart.visible = !(clip === 'hit' && t > 0.45); } });
};
const motte: Build = (k) => {
  const fur = k.mat('#d8c3a2'), wing = k.mat('#a88466'), wing2 = k.mat('#f0dcb4'), spot = k.mat('#7a4f56', { weight: 1.4 }), dark = k.mat('#6b4a4c');
  const body = k.group([0, 0.62, -0.05], k.sdf(S.melt(0.1, S.egg(0, 0, -0.05, 0.25, 0.27, 0.36), S.ball(0, 0.08, 0.17, 0.24)), (_x, _y, z) => (sin(z * 22) > 0.5 && z < 0 ? wing : fur), [[-0.4, -0.45, -0.6], [0.4, 0.5, 0.55]]));
  const head = k.group([0, 0.85, 0.24], k.ball(0.32, fur)); eyes(k, head, { x: 0.15, y: 0.02, z: 0.27, r: 0.1, mean: dark });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) head.add(k.ball(0.055 - i * 0.008, wing, [(0.13 + i * 0.07) * s, 0.31 + i * 0.09, 0.05]));
  const wings = [-1, 1].map((s) => { const g = k.group([0.15 * s, 0.12, 0]); for (const [x, z, r] of [[0.42, 0.12, 0.36], [0.32, -0.28, 0.27]]) g.add(k.ball(r, (px, _py, pz) => { const d = Math.hypot(px, pz); return d < 0.32 ? spot : d < 0.55 ? wing2 : wing; }, [x * s, 0, z], [1.1, 0.1, 0.9])); body.add(g); return g; });
  return rig(k.group([0, 0, 0], body, head), { body, head, hover: 0.42, bounce: 0.05, extra: ({ a }) => wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.35 + sin(a * 2) * 0.62); }) });
};
const klammer: Build = (k) => {
  const shell = k.mat('#e2694f'), shell2 = k.mat('#b8453f'), wood = k.mat('#ecc58a'), spring = k.mat('#c9d1de', { weight: 1.4 });
  const body = k.group([0, 0.42, 0], k.sdf(S.melt(0.1, S.egg(0, 0, 0, 0.55, 0.33, 0.42), S.egg(0, 0.13, -0.05, 0.4, 0.26, 0.32)), (x, y, z) => (sin(x * 9) * sin(z * 9 + 1) > 0.55 && y > 0.1 ? shell2 : shell), [[-0.7, -0.5, -0.6], [0.7, 0.55, 0.6]]));
  const head = k.group([0, 0.72, 0.28]); for (const s of [-1, 1]) head.add(k.tube(0.045, 0.045, 0.2, shell2, [0.17 * s, -0.12, 0], 8)); eyes(k, head, { x: 0.17, y: 0.14, z: 0.05, r: 0.115, blush: false, mean: shell2 }); for (const s of [-1, 1]) head.add(k.ball(0.14, shell, [0.17 * s, 0.13, -0.05]));
  const claw = (s: number) => { const g = k.group([0.56 * s, 0.55, 0.16]); for (const e of [-1, 1]) { const b = k.box(0.12, 0.13, 0.62, wood, [0.09 * e, 0, 0.26]); b.rotation.y = e * 0.16; g.add(b); } const r = k.torus(0.12, 0.045, spring, [0, 0.03, 0.18]); r.rotation.x = PI / 2; g.add(r); return g; };
  const claws = [claw(-1), claw(1)], legs = [-1, 1].flatMap((s) => [-0.2, 0.05, 0.28].map((z) => k.group([0.42 * s, 0.24, z - 0.05], k.sdf(S.limb([0, 0, 0], [0.2 * s, -0.17, 0], 0.07, 0.05), shell2, [[-0.35, -0.3, -0.15], [0.35, 0.15, 0.15]], 0.04))));
  return rig(k.group([0, 0, 0], body, head, ...claws, ...legs), { body, head, bounce: 0.05, lean: 0.12, extra: ({ a, clip }, hit) => { claws.forEach((c, i) => { c.rotation.set(-0.35 - sin(a + i) * 0.1 - max(0, hit) * 0.2, (i ? -1 : 1) * (0.25 - max(0, hit) * 0.3), 0); c.position.z = 0.16 + max(0, hit) * 0.25; }); legs.forEach((l, i) => { l.rotation.z = clip === 'walk' ? sin(a * 2 + i * 1.3) * 0.35 : 0; }); } });
};
const spinne: Build = (k) => {
  const but = k.mat('#8d6bc9'), but2 = k.mat('#6a4aa6'), hole = k.mat('#33244f', { flat: true, weight: 1.6 }), leg = k.mat('#4a3a6e');
  const shape = S.cut(S.cut(S.egg(0, 0, 0, 0.52, 0.5, 0.2), S.egg(0, 0, 0.24, 0.36, 0.34, 0.13)), S.ball(0, 0, 5, 0.1));
  const body = k.group([0, 0.62, -0.12], k.sdf(shape, (x, y) => (Math.hypot(x, y) > 0.38 ? but : but2), [[-0.7, -0.7, -0.4], [0.7, 0.7, 0.4]], 0.045)); body.rotation.x = -0.35;
  for (const x of [-1, 1]) for (const y of [-1, 1]) body.add(k.ball(0.07, hole, [0.13 * x, 0.13 * y + 0.08, 0.14], [1, 1, 0.5]));
  const head = k.group([0, 0.42, 0.26], k.ball(0.27, leg)); eyes(k, head, { x: 0.12, y: 0.04, z: 0.23, r: 0.095, mean: but2 });
  const legs = [-1, 1].flatMap((s) => [0, 1, 2].map((i) => { const z = 0.2 - i * 0.26; return k.group([0.22 * s, 0.42, z], k.sdf(S.melt(0.04, S.limb([0, 0, 0], [0.32 * s, 0.24, (i - 1) * -0.08], 0.055), S.limb([0.32 * s, 0.24, (i - 1) * -0.08], [0.52 * s, -0.36, (i - 1) * -0.2], 0.055, 0.04)), leg, [[-0.7, -0.5, -0.4], [0.7, 0.45, 0.4]], 0.045)); }));
  return rig(k.group([0, 0, 0], body, head, ...legs), { body, head, bounce: 0.06, extra: ({ a, clip }) => legs.forEach((l, i) => { l.rotation.y = clip === 'walk' ? sin(a * 2 + i * 2) * 0.3 : 0; l.rotation.z = sin(a + i) * 0.03; }) });
};
const geist: Build = (k) => {
  const veil = k.mat(['#7f86b8', '#a1a9d4', '#ccd3f0', '#e8ecff', '#ffffff'], { glow: 0.15 }), dark = k.mat('#6d6f9c');
  const body = k.group([0, 0.5, 0], k.sdf((x, y, z) => { const r = Math.hypot(x, z), a = Math.atan2(z, x), w = 0.36 + max(0, -y) * 0.22; return max(r - w - sin(a * 5) * 0.06 * max(0, -y + 0.1), -y - 0.42 - sin(a * 5) * 0.09, y - 0.3) * 0.7; }, veil, [[-0.75, -0.7, -0.75], [0.75, 0.5, 0.75]], 0.05));
  const head = k.group([0, 0.98, 0.02], k.ball(0.45, veil, [0, 0, 0], [1, 1.02, 0.95])); eyes(k, head, { x: 0.17, y: 0, z: 0.4 }); head.add(k.ball(0.07, dark, [0, -0.15, 0.42], [0.9, 1.3, 0.5]));
  head.add(k.sdf(S.limb([0, 0.38, -0.05], [0.14, 0.68, -0.12], 0.16, 0.03), veil, [[-0.3, 0.1, -0.4], [0.4, 0.85, 0.3]], 0.045));
  const arms = [-1, 1].map((s) => k.group([0.36 * s, 0.75, 0.08], k.ball(0.14, veil, [0.08 * s, -0.04, 0.08], [1.2, 0.85, 0.9])));
  return rig(k.group([0, 0, 0], body, head, ...arms), { body, head, arms, hover: 0.18, bounce: 0.04 });
};
const kreisel: Build = (k) => {
  const c = ['#e4574f', '#f6c445', '#3f9fb0'].map((x) => k.mat(x)), metal = k.mat('#d8dfec', { weight: 1.3 }), dark = k.mat('#9c3440');
  const spin = k.group([0, 0, 0], k.lathe([[0, 0.02], [0.05, 0.05], [0.12, 0.2], [0.55, 0.52], [0.6, 0.62], [0.5, 0.76], [0.2, 0.88], [0, 0.9]], (x, y, z) => (y < 0.2 ? metal : c[Math.floor(((Math.atan2(x, z) / PI + 1) * 4.5 + y * 1.5) % 3)])));
  const head = k.group([0, 0.98, 0.0], k.tube(0.07, 0.07, 0.24, metal, [0, -0.05, 0], 10), k.ball(0.15, c[0], [0, 0.26, 0])), face = k.group([0, 0.62, 0.5]); eyes(k, face, { x: 0.18, y: 0, z: 0.1, r: 0.105, mean: dark });
  const body = k.group([0, 0, 0], spin, face), r = rig(k.group([0, 0, 0], body, head), { body, head, bounce: 0.03, lean: 0.35 });
  return { root: r.root, pose(p) { r.pose(p); spin.rotation.y = -(p.t * PI * 2) / 1.5; body.rotation.z = sin(p.a) * 0.09; head.position.x = -sin(p.a) * 0.08; } };
};
const brocken: Build = (k) => {
  const fur = k.mat('#7f7894'), dark = k.mat('#544d6b'), bit = [k.mat('#ffd35c', { weight: 2 }), k.mat('#f08a9b', { weight: 1.8 }), k.mat('#8fd0e0', { weight: 1.8 })];
  const body = k.group([0, 0.78, 0], dust(k, 0.68, fur, 44, 0.3, 3)), head = k.group([0, 0.85, 0.56]); eyes(k, head, { x: 0.23, y: 0.05, z: 0.13, r: 0.13, mean: dark, blush: false }); const m = k.box(0.34, 0.07, 0.06, dark, [0, -0.2, 0.15]); head.add(m);
  body.add(k.ball(0.13, bit[0], [-0.42, 0.42, 0.4], [1, 1, 0.5]), k.ball(0.11, bit[1], [0.5, 0.1, 0.45]), k.box(0.3, 0.08, 0.08, bit[2], [0.3, 0.55, 0.3]));
  const arm = (s: number) => k.group([0.62 * s, 0.75, 0.15], dust(k, 0.2, fur, 12, 0.1, s)), arms = [arm(-1), arm(1)], feet = [foot(k, dark, -0.3, 0.2), foot(k, dark, 0.3, 0.2)];
  return rig(k.group([0, 0, 0], body, head, ...arms, ...feet), { body, head, arms, feet, bounce: 0.1 });
};

/* -------------------------------------------------------------- bosses */

const wecker: Build = (k) => {
  const red = k.mat('#e4534d'), dial = k.mat('#fff6df'), brass = k.mat('#f0b94a'), dark = k.mat('#3a2a44', { flat: true, weight: 2 }), brow = k.mat('#a5323c');
  const drum = k.tube(0.78, 0.78, 0.5, red, [0, 0, 0], 40); drum.rotation.x = PI / 2; drum.position.z = -0.25;
  const plate = k.tube(0.66, 0.66, 0.05, dial, [0, 0, 0], 40); plate.rotation.x = PI / 2; plate.position.z = 0.24;
  const body = k.group([0, 1.02, 0], drum, plate); for (let i = 0; i < 12; i++) body.add(k.ball(0.04, dark, [sin((i / 6) * PI) * 0.56, cos((i / 6) * PI) * 0.56, 0.3]));
  const hand = k.group([0, -0.05, 0.31], k.box(0.06, 0.36, 0.03, dark, [0, 0.18, 0])); body.add(hand);
  const head = k.group([0, 1.05, 0.3]); eyes(k, head, { x: 0.25, y: 0.1, z: 0.02, r: 0.14, mean: brow }); head.add(k.ball(0.13, dark, [0, -0.28, 0.02], [1.6, 0.9, 0.4]));
  const bells = [-1, 1].map((s) => { const b = k.group([0.46 * s, 1.78, 0], k.ball(0.32, brass, [0, 0, 0], [1, 0.75, 1]), k.ball(0.07, red, [0, 0.27, 0])); b.rotation.z = -s * 0.5; return b; }), hammer = k.group([0, 1.75, 0], k.tube(0.04, 0.04, 0.3, brow, [0, 0, 0], 8), k.ball(0.11, brass, [0, 0.34, 0]));
  const feet = [foot(k, brass, -0.42, 0.18), foot(k, brass, 0.42, 0.18)], arms = [-1, 1].map((s) => k.group([0.78 * s, 1.0, 0.05], k.sdf(S.limb([0, 0, 0], [0.2 * s, -0.25, 0.1], 0.07), brow, [[-0.4, -0.45, -0.2], [0.4, 0.2, 0.35]]), k.ball(0.15, dial, [0.22 * s, -0.3, 0.14])));
  return rig(k.group([0, 0, 0], body, head, ...bells, hammer, ...feet, ...arms), { body, head, feet, arms, bounce: 0.12, lean: 0.3, extra: ({ a }, hit) => { hammer.rotation.z = sin(a * 2) * (0.1 + abs(hit) * 0.7); hand.rotation.z = -a; bells.forEach((b, i) => { b.position.y = 1.78 + abs(hit) * abs(sin(a * 3 + i)) * 0.1; }); } });
};
const fussel: Build = (k) => {
  const fur = k.mat('#a79bc4'), fur2 = k.mat('#7e7299'), gold = k.mat('#ffcf4d', { weight: 1.5 }), gem = [k.mat('#ff7a94', { weight: 2 }), k.mat('#6fd3e0', { weight: 2 }), k.mat('#9be37a', { weight: 2 })], collar = k.mat('#e9e2f7'), dark = k.mat('#5b4f78');
  const body = k.group([0, 0.95, 0], dust(k, 1.02, fur, 70, 0.34, 5), k.ball(1.0, fur2, [0, -0.35, -0.05], [1.18, 0.6, 1.1]));
  const ruff = k.group([0, 1.62, 0.1]); for (let i = 0; i < 13; i++) ruff.add(k.ball(0.2, collar, [cos((i / 13) * 2 * PI) * 0.62, 0, sin((i / 13) * 2 * PI) * 0.55], [1, 0.6, 1]));
  const head = k.group([0, 2.02, 0.16], k.ball(0.58, fur, [0, 0, 0], [1.08, 0.92, 0.9])); eyes(k, head, { x: 0.22, y: 0.02, z: 0.49, r: 0.13, mean: dark }); head.add(k.ball(0.075, gem[0], [0, -0.13, 0.55]));
  for (const s of [-1, 1]) head.add(k.ball(0.24, fur, [0.5 * s, 0.32, -0.08], [1, 1, 0.5]), k.ball(0.14, gem[0], [0.5 * s, 0.32, 0.04], [1, 1, 0.4]));
  const crown = k.group([0, 0.46, 0], k.tube(0.32, 0.36, 0.17, gold, [0, 0, 0], 18)); for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI + 0.52; crown.add(k.tube(0.09, 0.01, 0.24, gold, [cos(a) * 0.32, 0.15, sin(a) * 0.32], 5), k.ball(0.06, gem[i % 3], [cos(a) * 0.38, 0.08, sin(a) * 0.38])); } head.add(crown);
  const arms = [-1, 1].map((s) => k.group([0.95 * s, 1.15, 0.35], dust(k, 0.24, fur, 14, 0.12, s)));
  for (const [i, [x, y, z]] of ([[-0.6, 0.1, 0.85], [0.7, -0.15, 0.8], [0.15, -0.35, 1.05], [-0.25, 0.4, 0.92]] as V[]).entries()) body.add(k.ball(0.1, i % 2 ? gold : gem[i % 3], [x, y, z], [1, 1, 0.5]));
  return rig(k.group([0, 0, 0], body, ruff, head, ...arms), { body, head, arms, bounce: 0.05, lean: 0.14 });
};
const krake: Build = (k) => {
  const skin = k.mat('#c86ab0'), skin2 = k.mat('#9a4590'), sucker = k.mat('#ffd0e4', { weight: 1.3 }), plug = k.mat('#4a5672'), chain = k.mat('#dde4ee', { weight: 1.5 });
  const body = k.group([0, 0.6, 0], k.sdf(S.melt(0.3, S.egg(0, 0.1, 0, 0.75, 0.6, 0.65), S.egg(0, 0.85, -0.1, 0.85, 0.85, 0.75)), (x, y, z) => (sin(x * 6 + 1) * sin(y * 6) * sin(z * 6 + 2) > 0.4 ? skin2 : skin), [[-1.2, -0.7, -1.1], [1.2, 2, 1]], 0.07));
  const head = k.group([0, 1.15, 0.58]); eyes(k, head, { x: 0.32, y: 0.08, z: 0.08, r: 0.16, mean: skin2 }); head.add(k.torus(0.1, 0.05, skin2, [0, -0.25, 0.1]));
  const hat = k.group([0.1, 2.2, -0.08], k.tube(0.36, 0.3, 0.26, plug, [0, 0, 0], 20), k.torus(0.1, 0.035, chain, [0, 0.36, 0])); hat.rotation.z = -0.15;
  const legs = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 2 * PI + 0.39, g = k.group([cos(a) * 0.5, 0.3, sin(a) * 0.45]); g.rotation.y = -a; g.add(k.sdf(S.melt(0.12, S.limb([0, 0, 0], [0.5, -0.1, 0], 0.24, 0.18), S.limb([0.5, -0.1, 0], [0.92, 0.18, 0.1], 0.18, 0.08)), (_x, y) => (y < -0.14 ? sucker : skin), [[-0.35, -0.45, -0.35], [1.15, 0.45, 0.4]], 0.06)); return g; });
  return rig(k.group([0, 0, 0], body, head, hat, ...legs), { body, head, bounce: 0.04, lean: 0.12, extra: ({ a }, hit) => legs.forEach((l, i) => { l.rotation.z = sin(a + i * 1.7) * 0.13 + (i === 1 || i === 2 ? max(0, hit) * 0.9 : 0); }) });
};
const tacker: Build = (k) => {
  const steel = k.mat('#5d6f94'), steel2 = k.mat('#42507a'), red = k.mat('#d9443f'), gold = k.mat('#ffcc55', { weight: 1.8 }), shine = k.mat('#e3eaf5', { weight: 1.4 });
  const base = k.sdf(S.box(0, 0.2, 0.05, 0.42, 0.16, 0.95, 0.12), steel2, [[-0.6, -0.05, -1.1], [0.6, 0.5, 1.2]]), tray = k.box(0.5, 0.12, 1.5, shine, [0, 0.42, 0.1]);
  const jaw = k.group([0, 0.55, -0.7], k.sdf(S.box(0, 0.24, 0.85, 0.46, 0.3, 0.98, 0.2), (_x, y) => (y < 0.12 ? red : steel), [[-0.6, -0.1, -0.3], [0.6, 0.7, 2]]));
  const head = k.group([0, 0.28, 1.52]); eyes(k, head, { x: 0.23, y: 0.02, z: 0.31, r: 0.14, mean: steel2, blush: false }); jaw.add(head);
  const cap = k.group([0, 0.52, 0.95], k.tube(0.4, 0.46, 0.22, red, [0, 0, 0], 20), k.ball(0.46, red, [0, 0.22, 0], [1, 0.3, 1]), k.ball(0.42, steel2, [0, 0.0, 0.3], [1, 0.14, 0.7]), k.ball(0.1, gold, [0, 0.14, 0.44])); jaw.add(cap);
  for (const s of [-1, 1]) { jaw.add(k.box(0.1, 0.09, 0.45, gold, [0.45 * s, 0.4, 0.45])); for (let i = 0; i < 3; i++) jaw.add(k.ball(0.06, gold, [0.46 * s, 0.24, 0.3 + i * 0.18])); }
  const feet = [-1, 1].flatMap((s) => [foot(k, red, 0.32 * s, 0.13)]); const root = k.group([0, 0, -0.1], base, tray, jaw, ...feet);
  const r = rig(k.group([0, 0, 0], root, k.group()), { body: root, head: k.group(), bounce: 0.12, lean: 0.12 });
  return { root: r.root, pose(p) { r.pose(p); const h = p.clip === 'hit' ? blow(p.t) : 0; jaw.rotation.x = -0.09 - sin(p.a) * 0.05 + (h < 0 ? h * 0.45 : h * 0.16); } };
};
const sauger: Build = (k) => {
  const red = k.mat('#cf4a5a'), grey = k.mat('#4b4a66'), grey2 = k.mat('#32304a'), pale = k.mat('#e8ecf7'), glass = k.mat(['#5a7fae', '#7fa6cf', '#a9cdea', '#d3ebfa', '#ffffff']), lamp = k.mat(['#ffb23d', '#ffd05c', '#ffe58a', '#fff4c4', '#ffffff'], { glow: 1, weight: 2, soft: true });
  const body = k.group([0, 0.85, -0.15], k.sdf(S.melt(0.12, S.egg(0, 0, 0, 1.02, 0.72, 1.05), S.egg(0, 0.3, -0.2, 0.8, 0.66, 0.75)), (_x, y) => (y < -0.16 ? grey : y < -0.04 ? pale : red), [[-1.3, -0.9, -1.35], [1.3, 1.2, 1.35]], 0.07));
  for (const s of [-1, 1]) { const w = k.tube(0.42, 0.42, 0.2, grey2, [0, 0, 0], 24); w.rotation.z = PI / 2; w.position.set(1.02 * s + 0.1, -0.42, -0.35); body.add(w, k.ball(0.17, pale, [1.06 * s, -0.42, -0.35], [0.5, 1, 1])); }
  body.add(k.ball(0.46, glass, [0, 0.72, -0.35], [1, 0.75, 1]));
  const head = k.group([0, 1.12, 0.72]); eyes(k, head, { x: 0.36, y: 0.02, z: 0.12, r: 0.18, mean: grey2 }); head.add(k.ball(0.12, lamp, [0, 0.36, 0.0]));
  const hose = Array.from({ length: 13 }, (_, i) => k.ball(0.23, i % 2 ? grey : grey2)), nozzle = k.group([0, 0, 0], k.sdf(S.box(0, 0, 0, 0.5, 0.17, 0.28, 0.1), grey, [[-0.7, -0.35, -0.5], [0.7, 0.35, 0.5]]), k.box(0.86, 0.1, 0.1, pale, [0, -0.08, 0.27]));
  const r = rig(k.group([0, 0, 0], body, head, ...hose, nozzle), { body, head, bounce: 0.03, lean: 0.1 });
  return { root: r.root, pose(p) { r.pose(p); const h = p.clip === 'hit' ? max(0, blow(p.t)) : 0; hose.forEach((b, i) => { const u = i / 12; b.position.set(0.62 + sin(u * PI) * (0.75 + sin(p.a + u * 4) * 0.1), 0.95 + sin(u * PI * 0.95) * (1.15 - h * 0.6) - u * 0.55, 0.45 + u * (0.75 + h * 0.4)); }); const e = hose[12].position; nozzle.position.set(e.x - 0.05, e.y - 0.12, e.z + 0.2); nozzle.rotation.x = 0.25 - h * 0.8; } };
};
const stecker: Build = (k) => {
  const plug = k.mat('#ffffff'), grey = k.mat('#b9bfd2'), pin = k.mat('#ffd35c', { weight: 1.8 }), cord = k.mat('#4b4a66'), glow = k.mat(['#ff7a3d', '#ff9d4a', '#ffc95c', '#ffe79a', '#ffffff'], { glow: 1, weight: 2, soft: true });
  const wall = k.sdf(S.box(0, 0.62, -0.2, 0.55, 0.6, 0.12, 0.12), grey, [[-0.7, -0.1, -0.5], [0.7, 1.4, 0.1]]), body = k.group([0, 0.62, 0.1], k.sdf(S.melt(0.08, S.egg(0, 0, 0, 0.42, 0.42, 0.24), S.egg(0, 0, 0.16, 0.26, 0.3, 0.26)), plug, [[-0.6, -0.6, -0.4], [0.6, 0.6, 0.6]]), k.box(0.08, 0.08, 0.2, pin, [-0.16, 0.34, -0.1]));
  const head = k.group([0, 0.68, 0.45]); eyes(k, head, { x: 0.12, y: 0, z: 0, r: 0.08 });
  const wire = k.sdf(S.melt(0.05, S.limb([0, 0.45, 0.35], [0.25, 0.08, 0.5], 0.09), S.limb([0.25, 0.08, 0.5], [0.7, 0.08, 0.1], 0.09)), cord, [[-0.2, -0.05, -0.05], [0.85, 0.65, 0.7]], 0.045), bulbs = [-1, 1].map((s) => k.ball(0.07, glow, [0.4 * s, 1.08, -0.05]));
  return rig(k.group([0, 0, 0], wall, body, head, wire, ...bulbs), { body, head, bounce: 0, lean: 0, extra: ({ a }) => bulbs.forEach((b, i) => b.scale.setScalar(0.07 * (1 + 0.35 * sin(a + i * PI)))) });
};
export const FOES: Record<string, Build> = { wollmaus, socke, stift, motte, klammer, spinne, geist, kreisel, brocken };
export { stecker };
export const BOSSES: Record<string, Build> = { wecker, tacker };
export const GIANTS: Record<string, Build> = { fussel, krake, sauger };

/* -------------------------------------------------------------- others */

const spieluhr: Build = (k) => {
  const wood = k.mat('#a05a6c'), trim = k.mat('#ffd266', { weight: 1.5 }), pink = k.mat('#f7b6c8'), dancer = k.mat('#ffffff'), glow = k.mat(['#ffc65c', '#ffdb7a', '#ffeba4', '#fff7d4', '#ffffff'], { glow: 1, weight: 1.6, soft: true });
  const body = k.group([0, 0, 0], k.sdf(S.box(0, 0.32, 0, 0.6, 0.3, 0.46, 0.08), (_x, y) => (y > 0.53 || y < 0.09 ? trim : wood), [[-0.75, -0.1, -0.6], [0.75, 0.75, 0.6]]), k.ball(0.11, trim, [0, 0.34, 0.48], [1, 1, 0.5]));
  const crank = k.group([0.62, 0.34, 0], k.box(0.12, 0.06, 0.06, trim), k.box(0.05, 0.28, 0.05, trim, [0.08, 0.12, 0]), k.ball(0.07, pink, [0.12, 0.27, 0])); body.add(crank);
  const lid = k.sdf(S.box(0, 0.36, 0, 0.6, 0.36, 0.05, 0.05), (x, y) => (Math.hypot(x, y - 0.38) < 0.22 ? glow : pink), [[-0.75, -0.1, -0.2], [0.75, 0.85, 0.2]], 0.05, [0, 0.6, -0.46]);
  const head = k.group([0, 0.66, 0.02], k.tube(0.25, 0.06, 0.24, pink, [0, 0.02, 0], 14), k.tube(0.08, 0.07, 0.24, pink, [0, 0.22, 0], 10), k.ball(0.14, dancer, [0, 0.55, 0]), k.ball(0.07, wood, [0, 0.69, -0.02]));
  for (const s of [-1, 1]) { const a = k.tube(0.04, 0.03, 0.3, dancer, [0.05 * s, 0.4, 0], 6); a.rotation.z = -s * 0.7; head.add(a); }
  return { root: k.group([0, 0, 0], body, lid, head), pose({ a }) { head.rotation.y = a; head.position.y = 0.66 + abs(sin(a)) * 0.03; crank.rotation.x = a; } };
};
const zug: Build = (k) => {
  const red = k.mat('#e0554f'), blue = k.mat('#4a86c8'), wood = k.mat('#edc78d'), wheel = k.mat('#f2b844'), dark = k.mat('#4a3a52'), smoke = k.mat('#ffffff');
  const tank = k.tube(0.34, 0.34, 0.85, red, [0, 0, 0], 20); tank.rotation.x = PI / 2; tank.position.set(0, 0.55, -0.15);
  const body = k.group([0, 0, 0], k.box(0.74, 0.16, 1.45, wood, [0, 0.26, 0]), tank, k.box(0.72, 0.72, 0.5, blue, [0, 0.66, -0.45]), k.box(0.86, 0.1, 0.64, red, [0, 1.06, -0.45]), k.box(0.5, 0.28, 0.02, wood, [0, 0.78, -0.18]), k.tube(0.1, 0.16, 0.3, dark, [0, 0.85, 0.42], 12));
  const wheels = [-1, 1].flatMap((s) => [-0.45, 0.05, 0.5].map((z) => { const w = k.tube(0.2, 0.2, 0.1, (x, _y, zz) => (abs(x * zz) < 0.006 ? dark : wheel), [0, 0, 0], 14), g = k.group([0.36 * s + 0.05, 0.2, z], w); w.rotation.z = PI / 2; return g; }));
  const head = k.group([0, 0.55, 0.72]); eyes(k, head, { x: 0.14, y: 0.03, z: 0, r: 0.095 });
  const puffs = [0, 1, 2].map(() => k.ball(0.12, smoke));
  return { root: k.group([0, 0, 0], body, head, ...wheels, ...puffs), pose({ a, t, clip }) { wheels.forEach((w) => { w.rotation.x = clip === 'walk' ? a : 0; }); body.position.y = abs(sin(a)) * (clip === 'walk' ? 0.04 : 0.012); puffs.forEach((p, i) => { const u = (t + i / 3) % 1; p.position.set(sin(u * 5) * 0.08, 1.25 + u * 0.55, 0.42 - u * 0.3); p.scale.setScalar(0.05 + sin(u * PI) * 0.13); }); } };
};
export const ALLIES: Record<string, Build> = { spieluhr, zug };

/** The one they are all looking for. */
const schnuffel: Build = (k) => {
  const fur = k.mat('#cfd9ee'), belly = k.mat('#ffffff'), pink = k.mat('#f7b0bf'), scarf = k.mat('#7a6fd0');
  const body = k.group([0, 0.5, 0], k.sdf(S.egg(0, 0, 0, 0.38, 0.42, 0.34), (_x, y, z) => (z > 0.16 && y < 0.2 ? belly : fur), [[-0.55, -0.55, -0.5], [0.55, 0.55, 0.5]])), collar = k.torus(0.28, 0.1, scarf, [0, 0.33, 0]); collar.rotation.x = PI / 2; body.add(collar);
  const head = k.group([0, 1.16, 0.03], k.sdf(S.melt(0.1, S.egg(0, 0, 0, 0.52, 0.46, 0.44), S.egg(0, -0.12, 0.3, 0.2, 0.13, 0.17)), (_x, y, z) => (z > 0.34 && y < 0 ? belly : fur), [[-0.7, -0.6, -0.6], [0.7, 0.6, 0.65]])); eyes(k, head, { x: 0.21, y: 0.05, z: 0.4 }); head.add(k.ball(0.055, pink, [0, -0.05, 0.48]));
  const ears = [-1, 1].map((s) => { const e = k.group([0.27 * s, 0.38, -0.05], k.sdf(S.melt(0.1, S.limb([0, 0, 0], [0.13 * s, 0.3, 0], 0.12, 0.16), S.limb([0.13 * s, 0.3, 0], [0.42 * s, 0.02, 0.04], 0.16, 0.15)), (_x, y, z) => (z > 0.09 && y < 0.35 ? pink : fur), [[-0.75, -0.3, -0.3], [0.75, 0.6, 0.35]], 0.045)); head.add(e); return e; });
  const feet = [foot(k, belly, -0.18), foot(k, belly, 0.18)], arms = [-1, 1].map((s) => k.group([0.32 * s, 0.76, 0.05], k.ball(0.13, fur, [0.07 * s, -0.17, 0.06], [0.9, 1.4, 0.9])));
  return rig(k.group([0, 0, 0], body, head, ...feet, ...arms), { body, head, feet, arms, extra: ({ a }) => ears.forEach((e, i) => { e.rotation.z = (i ? -1 : 1) * sin(a) * 0.05; }) });
};
export const HEROES: Record<string, Build> = { oskar, lotte, rums, bolle, luna, quietsch, kiri, hotte, schnuffel };
