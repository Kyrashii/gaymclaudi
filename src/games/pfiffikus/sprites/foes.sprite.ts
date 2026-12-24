import { S, THREE, seeded, sheet, type Kit, type Mat, type Rig, type SheetDef } from '@sprites';

const { sin, cos, PI, abs, max } = Math;
type Clips = NonNullable<SheetDef['clips']>;
export const foe = (name: string, clips: Clips, build: (k: Kit) => Rig, o: Partial<SheetDef> = {}) => sheet({ name, scale: 15, canvas: 56, pitch: 8, centerY: 0.7, dirs: [40], clips, build, ...o });
const move = (frames = 6, fps = 9): Clips => ({ move: { frames, fps } });

export const inks = (k: Kit) => ({ eye: k.mat('#2b1d33', { flat: true, weight: 4, soft: true }), shine: k.mat('#ffffff', { flat: true, weight: 9, soft: true, glow: 0.3 }), white: k.mat('#ffffff', { weight: 1.5, soft: true }) });
/** Two dark eyes with a highlight; `lid` makes them grumpy. */
export function eyes(k: Kit, m: ReturnType<typeof inks>, x: number, y: number, z: number, r = 0.1, lid?: Mat, tilt = 0.35) {
  const g = k.group();
  for (const s of [-1, 1]) {
    g.add(k.ball(r, m.eye, [x * s, y, z], [0.85, 1.4, 0.5]), k.ball(r * 0.26, m.shine, [x * s - r * 0.2, y + r * 0.7, z + r * 0.55]));
    if (lid) { const l = k.box(r * 2.6, r * 0.8, r, lid, [x * s, y + r * 1.35, z + r * 0.2]); l.rotation.z = s * tilt; g.add(l); }
  }
  return g;
}
const feet = (k: Kit, m: Mat, x: number, r = 0.12) => [-1, 1].map((s) => k.group([x * s, r * 0.8, 0], k.ball(r, m, [0, 0, 0.03], [1, 0.8, 1.3])));
const walk = (f: THREE.Object3D[], a: number, reach = 0.18, y = 0.1) => f.forEach((o, i) => { const q = a + i * PI; o.position.z = sin(q) * reach; o.position.y = y + max(0, cos(q)) * 0.12; });

/** A crumb of bread with a bite taken out. */
const kruemel = foe('kruemel', move(6, 9), (k) => {
  const m = inks(k), crust = k.mat('#c98645'), crumb = k.mat('#f4d49b'), dark = k.mat('#8d5436'), rnd = seeded(3);
  const bits = Array.from({ length: 9 }, () => { const a = rnd() * 6.3, y = rnd() * 1.4 - 0.5; return S.ball(cos(a) * 0.33, y * 0.32, sin(a) * 0.33, 0.16 + rnd() * 0.08); });
  const body = k.group([0, 0.5, 0], k.sdf(S.melt(0.1, S.ball(0, 0, 0, 0.36), ...bits), (x, y, z) => (y > 0.24 ? crust : z < -0.15 || sin(x * 9 + 2) * sin(y * 8) > 0.75 && x < -0.2 ? crust : crumb), [[-0.7, -0.65, -0.7], [0.7, 0.7, 0.7]]), eyes(k, m, 0.17, 0.05, 0.46, 0.12));
  const f = feet(k, dark, 0.2);
  return { root: k.group([0, 0, 0], body, ...f), pose: ({ a }) => { walk(f, a); body.position.y = 0.5 + abs(sin(a)) * 0.06; body.rotation.z = sin(a) * 0.12; } };
}, { dirs: [28] });

const wespe = foe('wespe', move(4, 20), (k) => {
  const m = inks(k), y = k.mat('#ffc93c'), b = k.mat('#4a3150'), wing = k.mat('#dff3ff', { glow: 0.3 }), blush = k.mat('#ff9d7a', { weight: 1.4 });
  const body = k.group([0, 0.55, 0], k.sdf(S.melt(0.1, S.egg(0, 0, 0.12, 0.32, 0.32, 0.32), S.egg(0, -0.03, -0.35, 0.27, 0.27, 0.36)), (_x, _y, z) => (z < -0.1 && Math.floor((z + 2) * 6.4) % 2 === 0 ? b : y), [[-0.5, -0.5, -0.9], [0.5, 0.5, 0.6]], 0.04), eyes(k, m, 0.15, 0.05, 0.38, 0.09), k.ball(0.06, blush, [-0.24, -0.08, 0.33]));
  const sting = k.tube(0.07, 0.005, 0.26, b, [0, -0.03, -0.66], 9); sting.rotation.x = -PI / 2; body.add(sting);
  for (const s of [-1, 1]) { body.add(k.sdf(S.limb([0.09 * s, 0.28, 0.2], [0.16 * s, 0.5, 0.36], 0.028), b, [[-0.3, 0.2, 0.1], [0.3, 0.6, 0.5]], 0.025), k.ball(0.055, b, [0.16 * s, 0.52, 0.38])); }
  const wings = [-1, 1].map((s) => { const g = k.group([0.1 * s, 0.24, -0.12], k.ball(0.26, wing, [0.18 * s, 0.17, -0.05], [0.85, 0.3, 0.6])); body.add(g); return g; });
  return { root: k.group([0, 0, 0], body), pose: ({ a }) => { wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.45 + sin(a) * 0.65); }); body.position.y = 0.55 + cos(a) * 0.03; } };
}, { dirs: [55] });

const toast = foe('toast', { move: { frames: 4, fps: 6 }, air: { frames: 2, fps: 8 } }, (k) => {
  const m = inks(k), crust = k.mat('#b9713a'), soft = k.mat('#f3cf8e'), dark = k.mat('#8d5436'), butter = k.mat('#ffe45c', { glow: 0.2 });
  const shape: [number, number][] = [[-0.36, -0.42], [0.36, -0.42], [0.37, 0.1], [0.46, 0.22], [0.42, 0.42], [0.22, 0.5], [-0.22, 0.5], [-0.42, 0.42], [-0.46, 0.22], [-0.37, 0.1]];
  const body = k.group([0, 0.66, 0], k.cookie(shape, 0.2, crust, [0, 0, 0], 0.05), k.cookie(shape.map(([x, y]) => [x * 0.82, y * 0.82]), 0.24, soft, [0, 0, 0.03], 0.02), eyes(k, m, 0.16, 0.06, 0.19, 0.095, dark), k.box(0.2, 0.13, 0.08, butter, [0.02, 0.32, 0.19]));
  const f = feet(k, dark, 0.2);
  return { root: k.group([0, 0, 0], body, ...f), pose: ({ clip, a, frame }) => { const air = clip === 'air', q = air ? 1.12 : 1 + sin(a) * 0.05; body.scale.set(1 / q, q, 1); body.position.y = 0.66 + (q - 1) * 0.4; body.rotation.z = air ? (frame ? 0.12 : -0.12) : 0; f.forEach((o, i) => { o.position.y = air ? 0.05 - i * 0.03 : 0.1; o.rotation.x = air ? 0.6 : 0; }); } };
}, { dirs: [30] });

const pfeffer = foe('pfeffer', { move: { frames: 4, fps: 6 }, cast: { frames: 2, fps: 14 } }, (k) => {
  const m = inks(k), wood = k.mat('#a4583f'), light = k.mat('#c97a50'), steel = k.mat('#d8dcec'), hole = k.mat('#3b2a45', { flat: true, weight: 2 });
  const body = k.group([0, 0, 0], k.lathe([[0.36, 0], [0.38, 0.08], [0.3, 0.2], [0.24, 0.42], [0.3, 0.62], [0.34, 0.74], [0.34, 0.8]], (_x, y) => (y < 0.12 || (y > 0.36 && y < 0.46) ? light : wood)), k.tube(0.35, 0.35, 0.08, steel, [0, 0.8, 0]));
  const head = k.group([0, 0.88, 0], k.sdf(S.egg(0, 0.18, 0, 0.35, 0.3, 0.35), light, [[-0.5, -0.2, -0.5], [0.5, 0.6, 0.5]]), k.ball(0.1, steel, [0, 0.52, 0]), eyes(k, m, 0.15, 0.22, 0.29, 0.085, wood));
  const nose = k.tube(0.1, 0.13, 0.2, steel, [0, 0.05, 0.3], 12); nose.rotation.x = PI / 2; const h = k.ball(0.07, hole, [0, 0.05, 0.51]); head.add(nose, h);
  return { root: k.group([0, 0, 0], body, head), pose: ({ clip, a, frame }) => { const c = clip === 'cast'; head.rotation.set(c ? -0.12 : 0, c ? (frame ? 0.25 : -0.25) : sin(a) * 0.12, 0); head.position.y = 0.88 + (c ? 0.05 : sin(a) * 0.02); } };
}, { centerY: 0.9, dirs: [62] });

/** Olive on a cocktail stick: stay away from the points. */
const olive = foe('olive', move(8, 10), (k) => {
  const m = inks(k), green = k.mat('#8da53c'), red = k.mat('#e4553f', { weight: 1.4 }), stick = k.mat('#ecd3a2', { weight: 1.5 }), dark = k.mat('#55682f'), lid = k.mat('#5d7030');
  const spikes = k.group([0, 0.52, 0]);
  for (let i = 0; i < 12; i++) { const y = 1 - ((i + 0.5) / 12) * 2, a = i * 2.4, q = Math.sqrt(1 - y * y), d = new THREE.Vector3(cos(a) * q, y, sin(a) * q); if (d.z > 0.55 || d.y < -0.6) continue; const c = k.tube(0.055, 0.008, 0.36, stick, [d.x * 0.36, d.y * 0.36, d.z * 0.36], 9); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); spikes.add(c); }
  const body = k.group([0, 0.52, 0], k.ball(0.42, green, [0, 0, 0], [1, 0.95, 1]), k.ball(0.13, red, [0, 0.36, 0.05], [1, 0.7, 1]), eyes(k, m, 0.17, 0.02, 0.37, 0.1, lid, 0.5));
  const f = feet(k, dark, 0.18);
  return { root: k.group([0, 0, 0], spikes, body, ...f), pose: ({ a }) => { walk(f, a); const b = abs(sin(a)) * 0.05; body.position.y = spikes.position.y = 0.52 + b; body.rotation.z = spikes.rotation.z = sin(a) * 0.14; } };
});

const zitrone = foe('zitrone', { move: { frames: 4, fps: 5 }, cast: { frames: 2, fps: 16 }, roll: { frames: 8, fps: 22 }, dizzy: { frames: 4, fps: 8 } }, (k) => {
  const m = inks(k), peel = k.mat('#ffd53d'), pith = k.mat('#fff6c8'), pulp = k.mat('#ffe873', { glow: 0.15 }), lid = k.mat('#c98a20'), leaf = k.mat('#69a94c');
  const wheel = k.group([0, 0.5, 0]);
  const disc = k.geo(new THREE.CylinderGeometry(0.5, 0.5, 0.34, 32, 1), peel); disc.rotation.x = PI / 2; wheel.add(disc);
  for (const z of [-0.18, 0.18]) wheel.add(k.geo(new THREE.CircleGeometry(0.44, 32), pith, [0, 0, z * 1.01]));
  for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2; wheel.add(k.cookie([[0.07, -0.02], [0.36, -0.14], [0.39, 0], [0.36, 0.14], [0.07, 0.02]].map(([x, y]) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)] as [number, number]), 0.02, pulp, [0, 0, 0.19], 0)); }
  const face = eyes(k, m, 0.16, 0.05, 0.22, 0.105, lid, 0.45), l = k.ball(0.12, leaf, [0.08, 0.53, 0], [1.4, 0.5, 0.8]); wheel.add(face, l);
  return { root: k.group([0, 0, 0], wheel), pose: ({ clip, a, frame }) => { wheel.rotation.z = clip === 'roll' ? -a : clip === 'cast' ? (frame ? 0.16 : -0.1) : clip === 'dizzy' ? sin(a) * 0.3 : sin(a) * 0.07; wheel.position.y = 0.52 + (clip === 'cast' ? 0.05 : 0); } };
}, { dirs: [20] });

const mello = foe('mello', { move: { frames: 6, fps: 6 }, flat: { frames: 2, fps: 8 } }, (k) => {
  const m = inks(k), w = k.mat('#fff4f1'), p = k.mat('#ffc2d1'), blush = k.mat('#ff9bb5', { weight: 1.6 }), foot = k.mat('#e59ab0');
  const body = k.group([0, 0.1, 0], k.sdf(S.box(0, 0.42, 0, 0.5, 0.36, 0.5, 0.24), (_x, y) => (y > 0.6 ? p : w), [[-0.7, -0.1, -0.7], [0.7, 1, 0.7]]), eyes(k, m, 0.17, 0.42, 0.5, 0.085), k.ball(0.08, blush, [-0.32, 0.28, 0.44], [1.2, 0.7, 0.5]), k.ball(0.08, blush, [0.32, 0.28, 0.44], [1.2, 0.7, 0.5]));
  const f = feet(k, foot, 0.24);
  return { root: k.group([0, 0, 0], body, ...f), pose: ({ clip, a, frame }) => { walk(f, a, 0.12); const q = clip === 'flat' ? (frame ? 0.62 : 0.5) : 1 + sin(a * 2) * 0.07; body.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q)); } };
});

/** A shy ghost made from a tea bag. */
const geist = foe('geist', { move: { frames: 6, fps: 8 }, shy: { frames: 4, fps: 6 } }, (k) => {
  const m = inks(k), bag = k.mat('#f3ead6', { glow: 0.25 }), tea = k.mat('#c79a62', { glow: 0.15 }), cord = k.mat('#ffffff', { weight: 1.4, glow: 0.3 }), tag = k.mat('#7fc48a', { glow: 0.2 }), blush = k.mat('#ff9d9d', { weight: 1.6 });
  const shape: [number, number][] = [[-0.42, -0.5], [-0.22, -0.4], [0, -0.52], [0.22, -0.4], [0.42, -0.5], [0.4, 0.28], [0.22, 0.5], [-0.22, 0.5], [-0.4, 0.28]];
  const body = k.group([0, 0.72, 0], k.cookie(shape, 0.24, bag, [0, 0, 0], 0.07), k.cookie([[-0.36, -0.42], [-0.2, -0.34], [0, -0.44], [0.2, -0.34], [0.36, -0.42], [0.36, -0.12], [-0.36, -0.12]], 0.3, tea, [0, 0, 0.03], 0.05));
  const face = eyes(k, m, 0.16, 0.12, 0.2, 0.09), hands = k.group([0, 0, 0], k.ball(0.13, bag, [-0.17, 0.12, 0.27]), k.ball(0.13, bag, [0.17, 0.12, 0.27])), cheeks = k.group([0, 0, 0], k.ball(0.07, blush, [-0.3, -0.03, 0.18]), k.ball(0.07, blush, [0.3, -0.03, 0.18]));
  body.add(face, hands, cheeks);
  const string = k.group([0, 0.5, 0], k.sdf(S.melt(0.03, S.limb([0, 0, 0], [-0.12, 0.26, -0.05], 0.028), S.limb([-0.12, 0.26, -0.05], [-0.36, 0.2, -0.1], 0.028)), cord, [[-0.5, -0.1, -0.2], [0.2, 0.4, 0.1]], 0.025), k.box(0.2, 0.22, 0.05, tag, [-0.42, 0.08, -0.1])); body.add(string);
  return { root: k.group([0, 0, 0], body), pose: ({ clip, a }) => { const shy = clip === 'shy'; hands.visible = shy; face.visible = !shy; body.position.y = 0.72 + sin(a) * 0.06; body.rotation.z = shy ? sin(a) * 0.05 : sin(a) * 0.1; body.scale.set(shy ? 0.92 : 1, (shy ? 0.92 : 1) + cos(a) * 0.04, 1); string.rotation.z = sin(a + 1) * 0.25; } };
}, { dirs: [25] });

/** A macaron with a big mouth. */
const makrone = foe('makrone', { move: { frames: 6, fps: 9 }, auf: { frames: 4, fps: 14 } }, (k) => {
  const m = inks(k), shell = k.mat('#9fdcbc'), cream = k.mat('#fff4e4'), mouth = k.mat('#8c2f55', { flat: true }), foot = k.mat('#5fa58c'), tongue = k.mat('#ff8fa8', { weight: 1.4 }), tooth = k.mat('#ffffff', { weight: 1.5 });
  const low = k.group([0, 0.3, 0], k.ball(0.5, shell, [0, 0, 0], [1, 0.46, 1]), k.tube(0.45, 0.45, 0.09, cream, [0, 0.1, 0]), k.tube(0.4, 0.4, 0.03, mouth, [0, 0.19, 0]), k.ball(0.18, tongue, [0, 0.2, 0.2], [1, 0.4, 1.2]));
  const up = k.group([0, 0.5, -0.4], k.ball(0.5, shell, [0, 0.12, 0.4], [1, 0.56, 1]), k.tube(0.45, 0.45, 0.09, cream, [0, 0, 0.4]), k.tube(0.4, 0.4, 0.02, mouth, [0, -0.02, 0.4]), eyes(k, m, 0.18, 0.2, 0.83, 0.095));
  for (const x of [-0.2, 0.2]) up.add(k.ball(0.08, tooth, [x, -0.05, 0.78], [0.9, 1, 0.6]));
  const f = feet(k, foot, 0.22);
  return { root: k.group([0, 0, 0], low, up, ...f), pose: ({ clip, a }) => { const o = clip === 'auf'; if (o) f.forEach((q) => { q.position.set(q.position.x, 0.1, 0); }); else walk(f, a, 0.14); up.rotation.x = o ? -1.0 - sin(a) * 0.14 : 0; low.position.y = 0.3 + (o ? 0 : abs(sin(a)) * 0.04); up.position.y = low.position.y + (o ? 0.26 : 0.2); } };
}, { dirs: [35], centerY: 0.8 });

/** A small cloud in a bad mood. */
const wolke = foe('wolke', { move: { frames: 6, fps: 6 }, cast: { frames: 2, fps: 16 } }, (k) => {
  const m = inks(k), c = k.mat('#c5b4e8'), d = k.mat('#9f8bd0'), lid = k.mat('#7f6cb8'), blush = k.mat('#ff9bb5', { weight: 1.5 });
  const body = k.group([0, 0.6, 0], k.sdf(S.melt(0.14, S.ball(0, 0.08, 0, 0.42), S.ball(-0.42, -0.06, 0, 0.29), S.ball(0.42, -0.06, 0, 0.29), S.ball(-0.18, 0.34, -0.05, 0.27), S.ball(0.2, 0.28, 0, 0.27)), (_x, y) => (y < -0.17 ? d : c), [[-0.9, -0.6, -0.6], [0.9, 0.8, 0.6]], 0.05), eyes(k, m, 0.16, 0.05, 0.4, 0.09, lid, 0.5), k.ball(0.07, blush, [-0.32, -0.08, 0.32]), k.ball(0.07, blush, [0.32, -0.08, 0.32]));
  return { root: k.group([0, 0, 0], body), pose: ({ clip, a, frame }) => { const z = clip === 'cast'; body.scale.set(z ? 1.1 : 1 + sin(a) * 0.03, z ? 0.86 : 1 - sin(a) * 0.03, 1); body.position.x = z ? (frame ? 0.05 : -0.05) : 0; } };
}, { dirs: [20] });

const drop = (name: string, make: (k: Kit) => THREE.Object3D) => sheet({ name, scale: 15, canvas: 28, pitch: 4, centerY: 0.4, clips: { idle: { frames: 1, fps: 1 } }, build: (k) => ({ root: make(k) }) });
const blob = (k: Kit, m: Mat) => k.sdf(S.melt(0.1, S.ball(0, 0.26, 0, 0.23), S.limb([0, 0.3, 0], [0, 0.68, 0], 0.17, 0.02)), m, [[-0.4, -0.1, -0.4], [0.4, 0.9, 0.4]], 0.035);
const drops = [
  drop('tropfen-sahne', (k) => blob(k, k.mat('#ff8fb4', { glow: 0.3 }))), drop('tropfen-wiese', (k) => blob(k, k.mat('#d8395a', { glow: 0.2 }))), drop('tropfen-honig', (k) => blob(k, k.mat('#ffb02e', { glow: 0.35 }))), drop('tropfen-kakao', (k) => blob(k, k.mat(['#7a2f1c', '#a8482a', '#e0703a', '#ffa858', '#ffe0a0'], { glow: 0.6 }))),
  drop('tropfen-eis', (k) => { const c = k.tube(0.01, 0.2, 0.75, k.mat(['#5f8fd0', '#8fc0ee', '#bfe4fb', '#e8f8ff', '#ffffff'], { glow: 0.3 }), [0, 0.02, 0], 7); return k.group([0, 0, 0], c); }),
];
export default [kruemel, wespe, toast, pfeffer, olive, zitrone, mello, geist, makrone, wolke, ...drops];
