import { S, THREE, type Kit, type Mat, type Pose } from '@sprites';

/* The sixteen players. All share one little body in key colours; the game dyes shirt and trim per team. */
const { sin, cos, PI, abs, max } = Math;
type G = THREE.Object3D;
export interface Rig { root: THREE.Group; pose(p: Pose): void }

/** Must match KIT_KEYS in view/faerben.ts. */
export const shirtOf = (k: Kit) => ({ shirt: k.mat(['#800080', '#a000a0', '#c800c8', '#e600e6', '#ff00ff']), trim: k.mat(['#008080', '#00a0a0', '#00c8c8', '#00e6e6', '#00ffff'], { weight: 1.4 }) });

export const eyesOn = (k: Kit, head: G, o: { x: number; y: number; z: number; r?: number; blush?: boolean; tall?: number }) => {
  const eye = k.mat('#2b1d33', { flat: true, weight: 4, soft: true }), shine = k.mat('#ffffff', { flat: true, weight: 9, soft: true }), pink = k.mat('#f58f96', { weight: 1.6, soft: true }), r = o.r ?? 0.12;
  for (const s of [-1, 1]) {
    head.add(k.ball(r, eye, [o.x * s, o.y, o.z], [0.9, o.tall ?? 1.4, 0.5]), k.ball(r * 0.27, shine, [o.x * s - r * 0.3, o.y + r * 0.75, o.z + r * 0.45]));
    if (o.blush !== false) head.add(k.ball(r * 0.75, pink, [o.x * s * 1.62, o.y - r * 1.55, o.z - 0.09], [1, 0.62, 0.5]));
  }
};
const skull = (k: Kit, fur: Mat, muzzle: Mat | null, o: { w?: number; h?: number; snout?: number } = {}) =>
  k.sdf(S.melt(0.12, S.egg(0, 0, 0, o.w ?? 0.58, o.h ?? 0.52, 0.5), S.egg(0, -0.15, 0.32, 0.27, 0.2, o.snout ?? 0.24)), (_x, y, z) => (muzzle && z > 0.37 && y < 0.02 ? muzzle : fur), [[-0.8, -0.7, -0.7], [0.8, 0.7, 0.95]], 0.055);
const ears = (k: Kit, head: G, fur: Mat, inner: Mat, x: number, y: number, r: number, squash: [number, number, number] = [1, 1, 0.5]) => {
  for (const s of [-1, 1]) head.add(k.ball(r, fur, [x * s, y, 0], squash), k.ball(r * 0.62, inner, [x * s, y, r * squash[2] * 0.75], [squash[0], squash[1], squash[2] * 0.7]));
};
const cone = (k: Kit, m: Mat, r: number, h: number, at: [number, number, number], rx = 0, rz = 0, sides = 9) => { const c = k.tube(r, 0.015, h, m, at, sides); c.rotation.set(rx, 0, rz); return c; };

interface Animal { fur: string; paw?: string; scale?: number; build(k: Kit, a: { head: G; body: G; fur: Mat; hands: G[] }): void | ((p: Pose) => void) }

export const TIERE: Record<string, Animal> = {
  moppel: { fur: '#e9a549', paw: '#ffe2b8', build(k, { head, fur }) {
    const cream = k.mat('#fff0d0'), pink = k.mat('#f5a0a0', { weight: 1.4 }), dark = k.mat('#c4783a', { weight: 1.3 });
    head.add(k.sdf(S.melt(0.14, S.egg(0, 0, 0, 0.58, 0.5, 0.5), S.ball(-0.33, -0.17, 0.2, 0.3), S.ball(0.33, -0.17, 0.2, 0.3)), (x, y, z) => (y < -0.02 && z > 0.12 ? cream : abs(x) < 0.1 && y > 0.22 ? dark : fur), [[-0.85, -0.7, -0.7], [0.85, 0.7, 0.75]], 0.055));
    ears(k, head, fur, pink, 0.38, 0.46, 0.17); eyesOn(k, head, { x: 0.23, y: 0.08, z: 0.46 }); head.add(k.ball(0.07, pink, [0, -0.06, 0.54], [1.2, 0.8, 0.7]));
    const tooth = k.mat('#ffffff', { flat: true, weight: 1.6 }); head.add(k.box(0.13, 0.11, 0.06, tooth, [0, -0.21, 0.5]));
  } },
  pieks: { fur: '#f3cfa0', build(k, { head, body, fur }) {
    const a = k.mat('#7a5240'), b = k.mat('#a97953'), nose = k.mat('#3c2838', { flat: true, weight: 2.5 });
    head.add(skull(k, fur, null, { snout: 0.32 }), k.ball(0.095, nose, [0, -0.12, 0.66]));
    const spikes = (g: G, n: number, r: number, keep: (v: THREE.Vector3) => boolean) => { for (let i = 0; i < n; i++) { const y = 1 - ((i + 0.5) / n) * 2, t = i * 2.4, q = Math.sqrt(1 - y * y), d = new THREE.Vector3(cos(t) * q, y, sin(t) * q); if (!keep(d)) continue; const c = k.tube(0.17, 0.01, 0.3, i % 3 ? a : b, [d.x * r, d.y * r, d.z * r - 0.05], 6); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.add(new THREE.Vector3(0, 0.1, -0.5)).normalize()); g.add(c); } };
    head.add(k.ball(0.56, a, [0, 0.09, -0.12], [1.02, 0.95, 0.9])); spikes(head, 60, 0.52, (d) => d.z < 0.35 && (d.y > -0.3 || d.z < -0.2) && !(d.z > 0.1 && d.y < 0.35));
    ears(k, head, fur, k.mat('#e8a58c'), 0.44, 0.24, 0.13); eyesOn(k, head, { x: 0.22, y: 0.03, z: 0.45 }); void body;
  } },
  flitzi: { fur: '#a8b6d8', paw: '#f7c0c4', build(k, { head, body, fur }) {
    const pink = k.mat('#f7b0bb', { weight: 1.2 }), pale = k.mat('#e8eefb'), nose = k.mat('#ef6f86', { weight: 2 });
    head.add(skull(k, fur, pale, { w: 0.52, h: 0.48, snout: 0.3 }), k.ball(0.075, nose, [0, -0.1, 0.63])); ears(k, head, fur, pink, 0.46, 0.44, 0.31, [1, 1, 0.35]); eyesOn(k, head, { x: 0.21, y: 0.05, z: 0.43 });
    const tail = k.group([0, -0.15, -0.36], k.sdf(S.melt(0.05, S.limb([0, 0, 0], [0.1, 0.02, -0.35], 0.05), S.limb([0.1, 0.02, -0.35], [-0.05, 0.3, -0.52], 0.05, 0.035)), pink, [[-0.25, -0.15, -0.7], [0.3, 0.45, 0.15]], 0.035)); body.add(tail);
    return ({ a, clip }) => { tail.rotation.y = sin(a) * (clip === 'run' ? 0.5 : 0.25); };
  } },
  lotti: { fur: '#4a3f5c', paw: '#4a3f5c', build(k, { head, body, fur }) {
    const face = k.mat('#ffe3c8'), red = k.mat('#e8433f'), dot = k.mat('#3b2b45', { weight: 1.4 }), tip = k.mat('#ffd35c', { weight: 2 });
    head.add(k.ball(0.55, (x, y, z) => (z > 0.2 && Math.hypot(x * 0.95, y * 1.1 + 0.1) < 0.7 ? face : fur), [0, 0, 0], [1.02, 0.94, 0.94])); eyesOn(k, head, { x: 0.2, y: -0.02, z: 0.45 });
    const feelers = [-1, 1].map((s) => { const f = k.group([0.2 * s, 0.42, 0.1], k.sdf(S.limb([0, 0, 0], [0.12 * s, 0.32, 0.05], 0.045), fur, [[-0.3, -0.1, -0.15], [0.3, 0.5, 0.2]], 0.04), k.ball(0.09, tip, [0.12 * s, 0.36, 0.05])); head.add(f); return f; });
    const wings = [-1, 1].map((s) => { const w = k.group([0.05 * s, 0.22, -0.26], k.ball(0.36, (x, y, z) => (Math.hypot(x * s - 0.45, y - 0.3) < 0.28 || Math.hypot(x * s - 0.25, y + 0.45) < 0.28 || z < -2 ? dot : red), [0.15 * s, -0.24, -0.04], [0.72, 1.05, 0.5])); body.add(w); return w; });
    return ({ a, clip }) => { feelers.forEach((f, i) => { f.rotation.z = sin(a + i) * 0.15; }); wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (clip === 'run' ? 0.35 + sin(a * 2) * 0.2 : clip === 'jubel' ? 0.7 + sin(a * 2) * 0.3 : 0.1); }); };
  } },
  erwin: { fur: '#2f9d74', paw: '#c9d3da', build(k, { head, body, fur }) {
    const beak = k.mat('#ffb03a', { weight: 1.4 }), white = k.mat('#ffffff', { weight: 1.3 }), tailM = k.mat('#8d9aa8');
    head.add(k.ball(0.52, fur, [0, 0.02, 0], [1, 1, 0.95]), k.sdf(S.melt(0.05, S.egg(0, 0.02, 0.1, 0.25, 0.075, 0.27), S.egg(0, -0.07, 0.06, 0.18, 0.05, 0.2)), beak, [[-0.35, -0.25, -0.25], [0.35, 0.25, 0.5]], 0.035, [0, -0.1, 0.44]));
    const ring = k.torus(0.33, 0.075, white, [0, -0.45, 0]); ring.rotation.x = PI / 2; head.add(ring); eyesOn(k, head, { x: 0.23, y: 0.1, z: 0.42 });
    for (const s of [-1, 0, 1]) head.add(cone(k, fur, 0.08, 0.26, [0.05 * s, 0.48, -0.1], -0.5, -0.4 * s, 7)); body.add(cone(k, tailM, 0.17, 0.4, [0, -0.12, -0.3], -1.9));
  } },
  buddel: { fur: '#75698f', paw: '#f3a5a0', build(k, { head, fur, hands }) {
    const nose = k.mat('#ff8f98', { weight: 1.5 }), rim = k.mat('#ffd35c', { weight: 1.6 }), pale = k.mat('#a79bc4');
    head.add(skull(k, fur, pale, { snout: 0.4, w: 0.55 }), k.ball(0.15, nose, [0, -0.08, 0.72])); eyesOn(k, head, { x: 0.22, y: 0.09, z: 0.43, r: 0.1 });
    for (const s of [-1, 1]) head.add(k.torus(0.17, 0.035, rim, [0.23 * s, 0.1, 0.48])); head.add(k.box(0.14, 0.05, 0.05, rim, [0, 0.12, 0.53]));
    for (const h of hands) h.scale.setScalar(1.55);
  } },
  hopsi: { fur: '#6cc05a', build(k, { head, fur }) {
    const belly = k.mat('#dff2a8'), mouth = k.mat('#3f8a45', { soft: true }), white = k.mat('#ffffff'), pupil = k.mat('#2b1d33', { flat: true, weight: 3.5 }), pink = k.mat('#f58f96', { soft: true, weight: 1.5 });
    head.add(k.sdf(S.melt(0.1, S.egg(0, -0.05, 0, 0.62, 0.42, 0.5), S.ball(-0.31, 0.33, 0.08, 0.23), S.ball(0.31, 0.33, 0.08, 0.23)), (x, y, z) => (z > 0.2 && abs(y + 0.13 - x * x * 0.35) < 0.03 ? mouth : y < -0.16 && z > 0 ? belly : fur), [[-0.8, -0.6, -0.65], [0.8, 0.7, 0.65]], 0.05));
    for (const s of [-1, 1]) head.add(k.ball(0.17, white, [0.31 * s, 0.36, 0.22], [1, 1, 0.5]), k.ball(0.11, pupil, [0.29 * s, 0.36, 0.3], [0.9, 1.2, 0.5]), k.ball(0.09, pink, [0.44 * s, -0.04, 0.38], [1, 0.6, 0.5]));
  } },
  gisela: { fur: '#f0c79a', build(k, { head, body, fur }) {
    const s1 = k.mat('#d8694a'), s2 = k.mat('#ffb26b'), shell = k.group([0, 0.06, -0.38], k.ball(0.5, (_x, y, z) => ((Math.hypot(y, z) * 3.1 + Math.atan2(y, z) / (2 * PI) + 4) % 1 < 0.45 ? s1 : s2), [0, 0, 0], [0.62, 1, 1])); body.add(shell);
    head.add(k.ball(0.48, fur, [0, -0.05, 0], [1.02, 0.95, 0.95])); const pupil = k.mat('#2b1d33', { flat: true, weight: 4 }), pink = k.mat('#f58f96', { weight: 1.5, soft: true }), smile = k.mat('#b8755a', { flat: true, weight: 1.6 }), white = k.mat('#ffffff', { weight: 1.2 });
    const stalks = [-1, 1].map((s) => { const g = k.group([0.2 * s, 0.32, 0.12], k.sdf(S.limb([0, 0, 0], [0.1 * s, 0.32, 0.04], 0.08), fur, [[-0.3, -0.15, -0.2], [0.3, 0.5, 0.25]], 0.045), k.ball(0.18, white, [0.1 * s, 0.42, 0.06]), k.ball(0.11, pupil, [0.09 * s, 0.42, 0.2], [0.9, 1.2, 0.5])); head.add(g); head.add(k.ball(0.1, pink, [0.29 * s, -0.08, 0.38], [1, 0.62, 0.5])); return g; });
    head.add(k.ball(0.1, smile, [0, -0.12, 0.45], [1.3, 0.4, 0.4])); return ({ a }) => stalks.forEach((g, i) => { g.rotation.z = sin(a + i * 2) * 0.12; g.rotation.x = cos(a) * 0.08; });
  } },
  zwick: { fur: '#f0684a', build(k, { head, fur, hands }) {
    const pale = k.mat('#ffc7a0'), white = k.mat('#ffffff'), pupil = k.mat('#2b1d33', { flat: true, weight: 4 }), pink = k.mat('#ffb0a0', { soft: true, weight: 1.4 }), claw = k.mat('#ff8a5c');
    head.add(k.sdf(S.egg(0, -0.05, 0, 0.68, 0.4, 0.48), (_x, y, z) => (y < -0.17 && z > 0 ? pale : fur), [[-0.8, -0.6, -0.6], [0.8, 0.5, 0.6]], 0.05));
    for (const s of [-1, 1]) { head.add(k.tube(0.06, 0.06, 0.3, fur, [0.24 * s, 0.22, 0.15]), k.ball(0.18, white, [0.24 * s, 0.55, 0.17]), k.ball(0.11, pupil, [0.23 * s, 0.55, 0.31], [0.9, 1.2, 0.5]), k.ball(0.1, pink, [0.42 * s, -0.02, 0.37], [1, 0.6, 0.5]), cone(k, claw, 0.07, 0.2, [0.56 * s, 0.14, 0], 0, -0.8 * s, 6)); }
    hands.forEach((h) => { h.add(k.sdf(S.cut(S.egg(0, -0.1, 0.12, 0.23, 0.25, 0.27), S.box(0, -0.1, 0.36, 0.3, 0.06, 0.24, 0.02)), claw, [[-0.3, -0.45, -0.25], [0.3, 0.25, 0.5]], 0.045)); });
  } },
  pilzi: { fur: '#ffe9cf', build(k, { head, fur }) {
    const red = k.mat('#e4503f'), dot = k.mat('#fffaf0', { weight: 1.3 }), gill = k.mat('#e8c29a'), V = (x: number, y: number, z: number, r: number) => [x, y, z, r], dots = [V(0, 0.62, 0.52, 0.17), V(-0.5, 0.5, 0.35, 0.14), V(0.52, 0.48, 0.3, 0.15), V(0.2, 0.86, 0.05, 0.14), V(-0.3, 0.8, -0.2, 0.15), V(0.3, 0.6, -0.5, 0.17), V(-0.45, 0.5, -0.45, 0.13), V(0.75, 0.36, -0.1, 0.12), V(-0.76, 0.36, 0, 0.13)];
    head.add(k.ball(0.45, fur, [0, -0.08, 0.02], [1.02, 0.95, 0.95])); eyesOn(k, head, { x: 0.19, y: -0.06, z: 0.42 });
    head.add(k.sdf(S.cut(S.egg(0, 0.2, 0, 0.84, 0.72, 0.8), S.box(0, -0.42, 0, 1.2, 0.6, 1.2, 0.03)), (x, y, z) => (y < 0.2 && Math.hypot(x, z) < 0.74 ? gill : dots.some(([a, b, c, r]) => Math.hypot(x - a, y - b, z - c) < r + 0.04) ? dot : red), [[-1, 0, -1], [1, 1.05, 1]], 0.05));
  } },
  huberta: { fur: '#a9764c', paw: '#8a5a3c', build(k, { head, fur }) {
    const cream = k.mat('#ffeccc'), beak = k.mat('#ffb03a', { weight: 1.8 }), dark = k.mat('#7d4f38'), iris = k.mat('#ffcf4a', { weight: 1.3 }), pupil = k.mat('#2b1d33', { flat: true, weight: 3 }), shine = k.mat('#ffffff', { flat: true, weight: 9 });
    head.add(k.ball(0.57, (x, y) => (sin(x * 9) * sin(y * 9) > 0.55 && y > -0.1 ? dark : fur), [0, 0, 0], [1.04, 0.95, 0.9]));
    for (const s of [-1, 1]) { head.add(k.ball(0.31, cream, [0.23 * s, 0.03, 0.3], [1, 1.05, 0.75]), k.ball(0.19, iris, [0.22 * s, 0.05, 0.47], [1, 1, 0.4]), k.ball(0.12, pupil, [0.21 * s, 0.05, 0.54], [1, 1.1, 0.4]), k.ball(0.035, shine, [0.17 * s + (s > 0 ? 0 : -0.03), 0.12, 0.6]), cone(k, dark, 0.15, 0.36, [0.36 * s, 0.36, 0], 0, -0.45 * s, 7)); }
    head.add(cone(k, beak, 0.09, 0.2, [0, -0.02, 0.55], 2.7, 0, 6));
  } },
  nussi: { fur: '#d9683a', paw: '#d9683a', build(k, { head, body, fur }) {
    const cream = k.mat('#ffe6c8'), dark = k.mat('#a94a30'), nose = k.mat('#4a2b38', { flat: true, weight: 2.4 });
    head.add(skull(k, fur, cream, { w: 0.53, h: 0.5, snout: 0.27 }), k.ball(0.07, nose, [0, -0.08, 0.6])); eyesOn(k, head, { x: 0.21, y: 0.05, z: 0.44 });
    for (const s of [-1, 1]) head.add(cone(k, fur, 0.19, 0.42, [0.32 * s, 0.32, 0], 0, -0.2 * s), cone(k, dark, 0.07, 0.24, [0.4 * s, 0.68, 0], 0, -0.15 * s, 6));
    const tail = k.group([0, -0.15, -0.34], k.sdf(S.melt(0.18, S.limb([0, 0, 0], [0, 0.15, -0.42], 0.14, 0.27), S.limb([0, 0.15, -0.42], [0, 0.8, -0.45], 0.27, 0.32), S.ball(0, 0.95, -0.65, 0.2)), (_x, y, z) => (y > 0.55 && z > -0.5 ? cream : y > 0.9 ? dark : fur), [[-0.45, -0.3, -1], [0.45, 1.35, 0.25]], 0.06)); body.add(tail);
    return ({ a, clip }) => { tail.rotation.x = sin(a) * (clip === 'run' ? 0.16 : 0.06); };
  } },
  frack: { fur: '#3d4d7f', paw: '#3d4d7f', build(k, { head, fur }) {
    const white = k.mat('#ffffff'), beak = k.mat('#ff9f3a', { weight: 1.6 });
    head.add(k.ball(0.55, (x, y, z) => (z > 0.3 && Math.hypot((abs(x) - 0.33) * 1.05, y + 0.08) < 0.5 ? white : fur), [0, 0, 0], [1, 0.97, 0.93])); eyesOn(k, head, { x: 0.21, y: 0.03, z: 0.46 }); head.add(cone(k, beak, 0.13, 0.3, [0, -0.1, 0.46], PI / 2 + 0.1, 0, 7));
    head.add(cone(k, fur, 0.07, 0.26, [0.02, 0.48, 0], -0.6, 0.1, 6), cone(k, fur, 0.06, 0.2, [-0.06, 0.48, 0.02], -0.3, 0.6, 6));
  } },
  puder: { fur: '#f6f7ff', build(k, { head, body, fur }) {
    const pink = k.mat('#ffb3c4', { weight: 1.2 }), nose = k.mat('#ef6f86', { weight: 2 });
    head.add(skull(k, fur, null, { w: 0.53, h: 0.48 }), k.ball(0.065, nose, [0, -0.07, 0.55])); eyesOn(k, head, { x: 0.22, y: 0.05, z: 0.44 });
    const es = [-1, 1].map((s) => { const e = k.group([0.2 * s, 0.36, -0.04], k.ball(0.16, fur, [0.04 * s, 0.38, 0], [0.95, 2.6, 0.6]), k.ball(0.09, pink, [0.04 * s, 0.38, 0.07], [0.9, 2.9, 0.5])); head.add(e); return e; }); body.add(k.ball(0.19, fur, [0, -0.15, -0.42]));
    return ({ a, clip }) => es.forEach((e, i) => { const s = i ? 1 : -1; e.rotation.set(clip === 'run' ? -0.55 + sin(a * 2) * 0.2 : sin(a) * 0.06, 0, -s * (0.12 + (i && clip !== 'run' ? 0.12 : 0))); });
  } },
  wolke: { fur: '#8d7a86', paw: '#8d7a86', build(k, { head, body, fur }) {
    const wool = k.mat(['#a9a0c8', '#cbc6e2', '#f4f0ff', '#ffffff', '#ffffff'], { soft: true }), pink = k.mat('#f0a5ad', { weight: 1.3 });
    head.add(k.sdf(S.melt(0.12, S.egg(0, -0.02, 0.04, 0.45, 0.46, 0.44), S.egg(0, -0.17, 0.3, 0.25, 0.19, 0.22)), fur, [[-0.7, -0.6, -0.6], [0.7, 0.6, 0.75]], 0.055)); eyesOn(k, head, { x: 0.2, y: 0.02, z: 0.42 });
    for (const s of [-1, 1]) { const e = k.group([0.44 * s, 0.08, 0], k.ball(0.17, fur, [0.12 * s, -0.03, 0], [1.4, 0.7, 0.6]), k.ball(0.1, pink, [0.13 * s, -0.03, 0.07], [1.4, 0.6, 0.5])); e.rotation.z = -0.35 * s; head.add(e); head.add(k.ball(0.035, pink, [0.07 * s, -0.12, 0.53])); }
    for (let i = 0; i < 13; i++) { const t = i * 2.4, r = i < 1 ? 0 : i < 6 ? 0.28 : 0.46; head.add(k.ball(0.24, wool, [cos(t) * r, 0.5 - r * 0.42, sin(t) * r * 0.9 - 0.08])); } body.add(k.ball(0.19, wool, [0, -0.1, -0.4]));
  } },
  rosso: { fur: '#f0833a', paw: '#5a3a4a', build(k, { head, body, fur }) {
    const white = k.mat('#fff6ea'), dark = k.mat('#5a3a4a'), nose = k.mat('#3b2438', { flat: true, weight: 2.6 });
    head.add(k.sdf(S.melt(0.12, S.egg(0, 0, 0, 0.58, 0.48, 0.48), S.limb([0, -0.12, 0.3], [0, -0.17, 0.6], 0.24, 0.1)), (x, y, z) => (y < -0.06 + abs(x) * 0.25 && z > 0.05 ? white : fur), [[-0.75, -0.65, -0.65], [0.75, 0.65, 0.85]], 0.05), k.ball(0.085, nose, [0, -0.1, 0.7])); eyesOn(k, head, { x: 0.23, y: 0.07, z: 0.43, blush: false });
    for (const s of [-1, 1]) head.add(cone(k, fur, 0.23, 0.46, [0.35 * s, 0.28, 0], 0, -0.25 * s), cone(k, dark, 0.11, 0.24, [0.42 * s, 0.53, 0.02], 0, -0.25 * s, 7));
    const tail = k.group([0, -0.18, -0.3], k.sdf(S.melt(0.1, S.limb([0, 0, 0], [0, 0.12, -0.4], 0.1, 0.24), S.limb([0, 0.12, -0.4], [0, 0.42, -0.72], 0.24, 0.05)), (_x, y, z) => (z < -0.52 || y > 0.42 ? white : fur), [[-0.35, -0.25, -0.95], [0.35, 0.6, 0.2]], 0.05)); body.add(tail);
    return ({ a, clip }) => { tail.rotation.y = sin(a) * (clip === 'run' ? 0.45 : 0.25); };
  } },
};

export function tier(k: Kit, id: string): Rig {
  const t = TIERE[id], { shirt, trim } = shirtOf(k), fur = k.mat(t.fur), paw = t.paw && t.paw !== t.fur ? k.mat(t.paw) : fur, boot = k.mat('#3f3557'), sock = k.mat('#fdf8ee');
  const body = k.group([0, 0.55, 0], k.sdf(S.melt(0.1, S.egg(0, 0.02, 0, 0.38, 0.4, 0.33), S.egg(0, -0.18, 0, 0.39, 0.2, 0.34)), (x, y) => (y < -0.13 ? trim : abs(x) < 0.09 ? trim : shirt), [[-0.55, -0.55, -0.5], [0.55, 0.55, 0.5]], 0.05));
  const head = k.group([0, 1.18, 0.03]), hands = [-1, 1].map((s) => k.group([0.12 * s, -0.31, 0.04], k.ball(0.115, paw)));
  const arms = [-1, 1].map((s, i) => k.group([0.33 * s, 0.76, 0], k.sdf(S.limb([0, 0, 0], [0.11 * s, -0.24, 0.02], 0.12, 0.105), (_x, y) => (y < -0.21 ? trim : shirt), [[-0.35, -0.45, -0.25], [0.35, 0.2, 0.25]], 0.045), hands[i]));
  const legs = [-1, 1].map((s) => k.group([0.19 * s, 0.38, 0], k.tube(0.1, 0.11, 0.2, sock, [0, -0.26, 0], 12), k.ball(0.155, boot, [0, -0.24, 0.07], [0.95, 0.85, 1.4])));
  const more = t.build(k, { head, body, fur, hands });
  const inner = k.group([0, 0, 0], body, head, ...arms, ...legs), root = k.group([0, 0, 0], inner);
  return { root, pose(p) {
    const { a, t: u, clip } = p, s = sin(a);
    inner.position.set(0, 0, 0); inner.rotation.set(0, 0, 0); inner.scale.set(1, 1, 1); head.rotation.set(0, 0, 0); head.position.set(0, 1.18, 0.03); body.scale.set(1, 1, 1);
    legs.forEach((l) => { l.rotation.set(0, 0, 0); l.position.y = 0.38; }); arms.forEach((m, i) => m.rotation.set(0, 0, (i ? 1 : -1) * 0.15));
    if (clip === 'run') {
      inner.position.y = abs(s) * 0.13; inner.rotation.x = 0.2; inner.rotation.z = s * 0.06; head.rotation.x = -0.12;
      legs.forEach((l, i) => { l.rotation.x = -sin(a + i * PI) * 0.95; l.position.y = 0.38 + max(0, cos(a + i * PI)) * 0.08; }); arms.forEach((m, i) => { m.rotation.x = sin(a + i * PI) * 1.0; m.rotation.z = (i ? 1 : -1) * 0.35; });
    } else if (clip === 'kick') {
      const w = [-0.9, 0.5, 1.5, 0.7][p.frame]; legs[1].rotation.x = -w; legs[1].position.z = 0; inner.rotation.x = [0.16, 0, -0.2, -0.08][p.frame]; inner.position.y = [0, 0.05, 0.1, 0.02][p.frame];
      arms[0].rotation.set(-w * 0.8, 0, -0.7); arms[1].rotation.set(w * 0.7, 0, 0.7);
    } else if (clip === 'dive') {
      const d = p.frame ? 1.42 : 0.95; inner.rotation.x = d; inner.position.set(0, p.frame ? 0.34 : 0.4, -0.45); head.rotation.x = -d * 0.72; arms.forEach((m, i) => m.rotation.set(-2.7, 0, (i ? 1 : -1) * 0.25)); legs.forEach((l, i) => { l.rotation.x = 0.25 + (i ? 0.35 : 0) * (p.frame ? 1 : -1); });
    } else if (clip === 'jubel') {
      const h = max(0, s); inner.position.y = h * 0.42; const q = h > 0 ? 1.06 : 0.9 + cos(a) * 0.04; inner.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q)); arms.forEach((m, i) => m.rotation.set(0, 0, (i ? 1 : -1) * (2.5 + cos(a * 2) * 0.25))); legs.forEach((l, i) => { l.rotation.z = (i ? 1 : -1) * h * 0.5; }); head.rotation.z = cos(a) * 0.12;
    } else if (clip === 'sturz') {
      inner.position.y = -0.18; legs.forEach((l, i) => { l.rotation.x = -1.35; l.rotation.z = (i ? 1 : -1) * 0.3; }); inner.rotation.x = -0.14; head.rotation.set(0.1, 0, s * 0.25); arms.forEach((m, i) => m.rotation.set(0.4, 0, (i ? 1 : -1) * 0.6));
    } else {
      const b = s * 0.03; body.scale.set(1 - b, 1 + b, 1 - b); head.position.y = 1.18 + b * 1.3; head.rotation.z = clip === 'traurig' ? 0 : cos(a) * 0.03; arms.forEach((m, i) => { m.rotation.z = (i ? 1 : -1) * (0.15 + b * 2); });
      if (clip === 'traurig') { head.rotation.x = 0.45; head.position.z = 0.12; arms.forEach((m) => { m.rotation.x = -0.2; }); inner.rotation.x = 0.08; }
    }
    more?.(p); void u;
  } };
}
