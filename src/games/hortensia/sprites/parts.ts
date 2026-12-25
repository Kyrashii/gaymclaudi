import { S, THREE, type Kit, type Mat, type Pose } from '@sprites';

export type V = [number, number, number];
export type O = THREE.Object3D;
export const { sin, cos, PI, abs, max, min, floor, hypot, atan2 } = Math;

/** Tube through points. */
export function rope(k: Kit, pts: V[], r: number, paint: Mat, n = 40) { return k.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 8), paint); }
export const turn = <T extends O>(o: T, x = 0, y = 0, z = 0): T => { o.rotation.set(x, y, z); return o; };
export const at = <T extends O>(o: T, x: number, y: number, z: number): T => { o.position.set(x, y, z); return o; };
export const big = <T extends O>(o: T, s: number, y = s, z = s): T => { o.scale.set(s, y, z); return o; };
export const heart = (s = 1, n = 36): [number, number][] => Array.from({ length: n }, (_, i) => { const t = (i / n) * PI * 2; return [sin(t) ** 3 * 0.5 * s, (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) * 0.032 * s]; });
export const circle = (r: number, n = 32): [number, number][] => Array.from({ length: n }, (_, i) => [cos((i / n) * PI * 2) * r, sin((i / n) * PI * 2) * r]);
export const gearShape = (r: number, teeth: number, d = 0.16): [number, number][] => Array.from({ length: teeth * 4 }, (_, i) => { const a = ((i + 0.5) / (teeth * 4)) * PI * 2, q = i % 4 < 2 ? r : r * (1 - d); return [cos(a) * q, sin(a) * q]; });
export const rbox = (k: Kit, w: number, h: number, d: number, m: Mat | ((x: number, y: number, z: number) => Mat), p: V = [0, 0, 0], r = 0.06, cell = 0.045) => k.sdf(S.box(0, 0, 0, w / 2, h / 2, d / 2, r), m, [[-w / 2 - 0.1, -h / 2 - 0.1, -d / 2 - 0.1], [w / 2 + 0.1, h / 2 + 0.1, d / 2 + 0.1]], cell, [p[0], p[1] + h / 2, p[2]]);
export const flower = (k: Kit, petal: Mat, eye: Mat, r: number, n = 5) => { const g = k.group(); for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2 + PI / 2; g.add(k.ball(r * 0.52, petal, [cos(a) * r * 0.62, sin(a) * r * 0.62, 0], [1, 1, 0.45])); } g.add(k.ball(r * 0.36, eye, [0, 0, r * 0.22])); return g; };
export const eyeMats = (k: Kit) => ({ eye: k.mat('#2b1d33', { flat: true, weight: 4, soft: true }), shine: k.mat('#ffffff', { flat: true, weight: 7, soft: true }) });

/* ------------------------------------------------ dragons */
export interface DrakeLook { skin: string; belly: string; wing: string; horn?: string; spots?: string; horns?: 'knob' | 'long' | 'ram' | 'leaf' | 'none'; crest?: 'flowers' | 'fin' | 'spikes' | 'fluff' | 'beard' | 'none'; tail?: 'heart' | 'leaf' | 'puff' | 'flame' | 'fish'; bloom?: string[] }

/** A small round dragon. Hortensia and all the little ones share these bones. */
export function drake(k: Kit, look: DrakeLook) {
  const skin = k.mat(look.skin), belly = k.mat(look.belly), wing = k.mat(look.wing, { weight: 1.3 }), horn = k.mat(look.horn ?? '#fff0d0', { weight: 1.5 }), { eye, shine } = eyeMats(k), pink = k.mat('#ff9fae', { weight: 1.6, soft: true }), mouthIn = k.mat('#8a2f4a', { flat: true, weight: 2 }), spot = look.spots ? k.mat(look.spots) : skin;
  const dots = (x: number, y: number, z: number) => look.spots && sin(x * 9 + 1) * sin(y * 8 + 2) * cos(z * 7) > 0.5;
  const body = k.group([0, 0.55, 0], k.sdf(S.melt(0.25, S.egg(0, 0, 0, 0.47, 0.5, 0.43), S.ball(0, -0.18, 0.04, 0.46)), (x, y, z) => (z > 0.22 && abs(x) < 0.3 && y < 0.35 ? (abs(((y * 5.2 + 9) % 1) - 0.5) < 0.09 ? wing : belly) : dots(x, y, z) ? spot : skin), [[-0.75, -0.75, -0.7], [0.75, 0.7, 0.75]]));
  const head = k.group([0, 1.3, 0.08]);
  head.add(k.sdf(S.melt(0.22, S.egg(0, 0.1, 0, 0.62, 0.53, 0.54), S.egg(0, -0.1, 0.42, 0.4, 0.25, 0.3)), (x, y, z) => (y < -0.13 && z > 0.1 ? belly : y > 0.25 && dots(x, y, z) ? spot : skin), [[-0.85, -0.6, -0.75], [0.85, 0.85, 0.95]]));
  const eyes: O[] = [], shines: O[] = [], ears: O[] = [];
  for (const s of [-1, 1]) {
    const e = k.ball(0.135, eye, [0.29 * s, 0.17, 0.48], [0.85, 1.35, 0.5]), sh = k.ball(0.055, shine, [0.29 * s - 0.045, 0.26, 0.58]); eyes.push(e); shines.push(sh);
    head.add(e, sh, k.ball(0.1, pink, [0.45 * s, -0.05, 0.4], [1, 0.6, 0.5]), k.ball(0.035, eye, [0.12 * s, 0.02, 0.71]));
    const ear = k.group([0.56 * s, 0.22, -0.08], turn(k.sdf(S.limb([0, 0, 0], [0.3 * s, 0.08, -0.03], 0.13, 0.03), (_x, _y, z) => (z > 0.03 ? pink : skin), [[-0.5, -0.2, -0.2], [0.5, 0.3, 0.2]], 0.04), 0, 0, 0.35 * s)); ears.push(ear); head.add(ear);
    const h = look.horns ?? 'knob';
    if (h === 'knob') head.add(turn(k.tube(0.1, 0.05, 0.24, horn, [0.27 * s, 0.52, -0.05], 12), -0.2, 0, -0.35 * s), k.ball(0.06, horn, [0.36 * s, 0.76, -0.09]));
    if (h === 'long') head.add(k.sdf(S.melt(0.05, S.limb([0.26 * s, 0.5, -0.05], [0.4 * s, 0.74, -0.2], 0.1, 0.07), S.limb([0.4 * s, 0.74, -0.2], [0.36 * s, 0.98, -0.3], 0.07, 0.02)), horn, [[-0.6, 0.3, -0.5], [0.6, 1.1, 0.2]], 0.04));
    if (h === 'ram') head.add(turn(k.geo(new THREE.TorusGeometry(0.17, 0.075, 10, 24, 4.6), horn, [0.52 * s, 0.42, -0.02]), 0, 1.2 * s, 0));
    if (h === 'leaf') head.add(turn(k.ball(0.17, k.mat('#8fd06a'), [0.3 * s, 0.68, -0.05], [0.55, 1.3, 0.3]), 0, 0, -0.6 * s));
  }
  const mouth = k.ball(0.17, mouthIn, [0, -0.2, 0.6], [1.25, 0.2, 0.6]); head.add(mouth);
  const smile = k.ball(0.05, mouthIn, [0, -0.13, 0.7], [1.6, 0.5, 0.5]); head.add(smile);
  if (look.crest === 'flowers') { const cols = (look.bloom ?? ['#7fa6f2', '#c79af0', '#ff9fcb']).map((c) => k.mat(c, { weight: 1.3 })), yolk = k.mat('#fff3b0', { weight: 1.6 }); [[-0.42, 0.42, 0.14, 0], [-0.24, 0.6, 0.12, 1], [0, 0.67, 0.14, 2], [0.24, 0.6, 0.12, 0], [0.42, 0.42, 0.14, 1], [-0.12, 0.66, -0.12, 0], [0.13, 0.66, -0.12, 1], [-0.36, 0.52, -0.12, 2], [0.36, 0.52, -0.12, 2]].forEach(([x, y, z, c]) => { const f = flower(k, cols[c], yolk, 0.2, 4); f.position.set(x, y, z); f.lookAt(new THREE.Vector3(x * 2.6, y * 2.1, z + 1.2)); head.add(f); }); }
  if (look.crest === 'fin') head.add(k.sdf((x, y, z) => max(abs(x) - 0.045, hypot(y - 0.45, z + 0.05) - 0.38 - 0.05 * sin(atan2(y - 0.45, z + 0.05) * 9)), wing, [[-0.15, 0.2, -0.6], [0.15, 1, 0.5]], 0.035));
  if (look.crest === 'spikes') for (let i = 0; i < 4; i++) head.add(turn(k.tube(0.11, 0.01, 0.26, wing, [0, 0.62 - i * i * 0.05, 0.18 - i * 0.22], 8), -i * 0.42 + 0.2));
  if (look.crest === 'fluff') head.add(k.ball(0.17, belly, [0, 0.66, 0.06]), k.ball(0.14, belly, [-0.16, 0.62, 0]), k.ball(0.14, belly, [0.16, 0.62, 0]), k.ball(0.13, belly, [0, 0.8, 0]));
  if (look.crest === 'beard') head.add(k.ball(0.19, wing, [0, -0.34, 0.46], [1.2, 1, 0.6]), k.ball(0.13, wing, [0.2, -0.25, 0.44]), k.ball(0.13, wing, [-0.2, -0.25, 0.44]), k.ball(0.14, wing, [0, 0.64, 0], [1.6, 0.6, 1]));
  const wings = [-1, 1].map((s) => k.group([0.36 * s, 0.78, -0.26], k.cookie(([[0, 0], [0.2, 0.34], [0.52, 0.46], [0.5, 0.24], [0.6, 0.06], [0.4, 0.04], [0.36, -0.14], [0.2, -0.04]] as [number, number][]).map(([x, y]) => [x * s, y]), 0.05, (x, y) => (abs(y - abs(x) * 0.9) < 0.05 ? skin : wing), [0, 0, 0], 0.03)));
  const tip = { heart: () => k.cookie(heart(0.42), 0.1, wing), leaf: () => k.ball(0.2, k.mat('#8fd06a'), [0, 0.12, 0], [0.7, 1.2, 0.4]), puff: () => k.ball(0.18, belly), flame: () => k.sdf(S.melt(0.08, S.ball(0, 0, 0, 0.13), S.limb([0, 0, 0], [0.02, 0.3, 0], 0.1, 0.02)), (_x, y) => (y < 0.06 ? k.mats[3] : wing), [[-0.3, -0.2, -0.2], [0.3, 0.45, 0.2]], 0.04), fish: () => k.cookie([[0, -0.1], [0.24, 0.22], [0, 0.1], [-0.24, 0.22]], 0.06, wing) }[look.tail ?? 'heart']();
  const tail = k.group([0.1, 0.25, -0.3], k.sdf(S.melt(0.12, S.limb([0, 0, 0], [0.45, -0.1, -0.12], 0.2, 0.13), S.limb([0.45, -0.1, -0.12], [0.78, 0.12, 0.02], 0.13, 0.06)), skin, [[-0.4, -0.4, -0.5], [1, 0.4, 0.4]], 0.045), at(tip, 0.84, 0.26, 0.04));
  const feet = [-1, 1].map((s) => k.group([0.25 * s, 0.14, 0.12], k.ball(0.19, skin, [0, 0, 0.05], [1, 0.75, 1.25]), k.ball(0.05, horn, [-0.07, -0.03, 0.27]), k.ball(0.05, horn, [0.07, -0.03, 0.27])));
  const arms = [-1, 1].map((s) => k.group([0.38 * s, 0.76, 0.16], k.sdf(S.limb([0, 0, 0], [0.06 * s, -0.22, 0.14], 0.11, 0.1), skin, [[-0.3, -0.45, -0.25], [0.3, 0.25, 0.35]], 0.045)));
  const inner = k.group([0, 0, 0], body, head, tail, ...wings, ...feet, ...arms), root = k.group([0, 0, 0], inner);
  const pose = ({ a, clip, frame }: Pose) => {
    const s = sin(a), c = cos(a), lid = (v: number) => { eyes.forEach((e) => { e.scale.y = 0.135 * v; e.scale.x = 0.135 * (v < 0.4 ? 1.25 : 0.85); }); shines.forEach((x) => { x.visible = v > 0.6; }); };
    inner.position.set(0, 0, 0); inner.rotation.set(0, 0, 0); inner.scale.set(1, 1, 1); head.position.set(0, 1.3, 0.08); head.rotation.set(0, 0, 0); body.scale.set(1, 1, 1);
    mouth.visible = false; smile.visible = true; lid(1.35); tail.rotation.set(0, s * 0.18, 0); tail.position.set(0.1, 0.25, -0.3);
    wings.forEach((w, i) => { w.rotation.set(0, (i ? -1 : 1) * 0.25, (i ? 1 : -1) * s * 0.08); w.position.y = 0.78; }); arms.forEach((x) => x.rotation.set(0, 0, 0)); ears.forEach((e, i) => { e.rotation.z = (i ? 1 : -1) * s * 0.08; });
    feet.forEach((f, i) => { f.position.set(0.25 * (i ? 1 : -1), 0.14, 0.12); f.rotation.x = 0; });
    if (clip === 'idle') { body.scale.set(1 - s * 0.02, 1 + s * 0.025, 1 - s * 0.02); head.position.y = 1.3 + s * 0.035; head.rotation.z = c * 0.035; if (frame === 3) lid(0.25); }
    if (clip === 'happy') { const h = abs(s); inner.position.y = h * 0.22; inner.scale.set(1 - h * 0.05, 1 + h * 0.07, 1); lid(0.25); mouth.visible = true; smile.visible = false; mouth.scale.set(0.2, 0.13, 0.1); arms.forEach((x, i) => x.rotation.set(-0.6, 0, (i ? 1 : -1) * (1.7 + s * 0.4))); wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.2 + s * 0.6); }); tail.rotation.y = s * 0.5; head.rotation.z = s * 0.1; }
    if (clip === 'eat') { mouth.visible = true; smile.visible = false; const o = [0.3, 1, 0.45, 0.8][frame % 4]; mouth.scale.set(0.22, 0.03 + o * 0.17, 0.12); head.rotation.x = -0.12 + o * 0.1; if (frame % 2 === 0) lid(0.5); arms.forEach((x) => { x.rotation.x = -1; }); }
    if (clip === 'blow') { mouth.visible = true; smile.visible = false; mouth.scale.set(0.13, 0.13, 0.12); lid(0.5); head.rotation.x = 0.1; inner.rotation.x = 0.06 + s * 0.03; wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * 0.7; }); }
    if (clip === 'sleep') { lid(0.18); inner.scale.set(1.05 + s * 0.02, 0.9 - s * 0.02, 1.05); head.position.set(0, 1.02 + s * 0.02, 0.22); head.rotation.set(0.25, 0, 0.12); arms.forEach((x) => { x.rotation.x = -0.6; }); wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * 0.5; w.position.y = 0.68; }); }
    if (clip === 'walk') { const h = abs(s); inner.position.y = h * 0.1; inner.rotation.z = s * 0.08; head.rotation.z = -s * 0.08; feet.forEach((f, i) => { const q = a + i * PI; f.position.z = 0.12 + sin(q) * 0.2; f.position.y = 0.14 + max(0, cos(q)) * 0.14; }); wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * s * 0.4; }); arms.forEach((x, i) => { x.rotation.x = sin(a + i * PI) * 0.6; }); }
  };
  return { root, inner, pose, head, body, eyes, mats: { skin, belly, wing, horn, eye, shine, pink } };
}
export const HORTENSIA: DrakeLook = { skin: '#8f95ea', belly: '#ffe3e6', wing: '#f59ac4', horns: 'knob', crest: 'flowers', tail: 'heart' };
export const LITTLE: Record<string, DrakeLook> = {
  krumel: { skin: '#f28a5a', belly: '#ffe0a8', wing: '#ffc24a', crest: 'spikes', tail: 'flame' },
  minze: { skin: '#7fdcc0', belly: '#f0fff4', wing: '#4fb89a', horns: 'leaf', tail: 'leaf' },
  pflaume: { skin: '#9a62b8', belly: '#f0cdf5', wing: '#d98ae8', horns: 'ram', tail: 'heart' },
  butter: { skin: '#ffd95e', belly: '#fff8dc', wing: '#ffab4a', horns: 'none', crest: 'flowers', bloom: ['#fff6e0', '#ffffff', '#ffe9b0'], tail: 'puff' },
  russ: { skin: '#5d5a72', belly: '#b9b4cc', wing: '#e5735f', horns: 'long', crest: 'spikes', tail: 'flame', horn: '#d8cfe0' },
  wolke: { skin: '#dfeaf8', belly: '#ffffff', wing: '#9fc4f0', horns: 'none', crest: 'fluff', tail: 'puff' },
  pfutze: { skin: '#5aaee8', belly: '#d9f5ff', wing: '#3f7fd0', horns: 'none', crest: 'fin', tail: 'fish' },
  moos: { skin: '#86a850', belly: '#e8efb8', wing: '#c0d870', horns: 'long', crest: 'beard', tail: 'leaf', spots: '#688a3c' },
  himbeer: { skin: '#f0668f', belly: '#ffd9e2', wing: '#c93f74', horns: 'knob', tail: 'heart', spots: '#d94a78' },
  nacht: { skin: '#3f4a9a', belly: '#aeb8f0', wing: '#7a6be0', horns: 'long', tail: 'puff', spots: '#ffe58a', horn: '#ffe58a' },
  kupfer: { skin: '#c97a45', belly: '#f5d3a0', wing: '#5fb0a0', horns: 'ram', crest: 'spikes', tail: 'fish', horn: '#8a93a8' },
  glanz: { skin: '#f3e6f7', belly: '#ffffff', wing: '#ffb8dc', horns: 'long', crest: 'fin', tail: 'heart', horn: '#ffd98a', spots: '#cfe4ff' },
};
export const HAT: Record<string, (k: Kit, head: THREE.Group) => void> = {
  lampe: (k, h) => { const y = k.mat('#ffc23d'), d = k.mat('#d98f2a'), l = k.mat('#fffbe0', { glow: 1, weight: 2 }), m = k.mat('#7a7290'); h.add(k.sdf((x, q, z) => max(S.egg(0, 0.46, 0, 0.58, 0.5, 0.54)(x, q, z), 0.44 - q), (x, q) => (q < 0.52 || abs(x) < 0.07 ? d : y), [[-0.7, 0.36, -0.7], [0.7, 1.1, 0.7]], 0.045), k.sdf((x, q, z) => max(hypot(x, z * 1.05) - 0.68, abs(q - 0.44) - 0.035), d, [[-0.8, 0.36, -0.8], [0.8, 0.52, 0.8]], 0.045), turn(k.tube(0.16, 0.19, 0.14, m, [0, 0.72, 0.44], 18), PI / 2, 0, 0), k.ball(0.15, l, [0, 0.72, 0.6], [1, 1, 0.5])); },
  schleife: (k, h) => { const m = k.mat('#f0566e', { weight: 1.8 }); h.add(k.group([0, 0.86, 0.16], k.ball(0.2, m, [-0.2, 0, 0], [1.1, 0.9, 0.5]), k.ball(0.2, m, [0.2, 0, 0], [1.1, 0.9, 0.5]), k.ball(0.1, k.mat('#ff8a9a', { weight: 2 }), [0, 0, 0.06]))); },
  muetze: (k, h) => { const w = k.mat('#fff6ea'), r = k.mat('#4aa88c'), q = k.mat('#ffd98a', { weight: 1.4 }); h.add(k.sdf(S.egg(0, 0.55, 0, 0.56, 0.5, 0.52), (x, y, z) => (y < 0.5 ? w : abs(((atan2(z, x) * 2.6 + 20) % 1) - 0.5) < 0.16 ? q : r), [[-0.7, 0.34, -0.7], [0.7, 1.15, 0.7]], 0.045), k.ball(0.17, w, [0, 1.12, 0])); },
  blumen: (k, h) => { const c = ['#ffffff', '#ffd35e', '#ff8f7a'].map((x) => k.mat(x, { weight: 1.5 })), y = k.mat('#f5a13d', { weight: 2 }); for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2, f = flower(k, c[i % 3], y, 0.19); f.position.set(cos(a) * 0.5, 0.62, sin(a) * 0.46); f.lookAt(new THREE.Vector3(cos(a) * 3, 1.6, sin(a) * 3)); h.add(f); } },
  zylinder: (k, h) => { const b = k.mat('#40385e'), r = k.mat('#f0a93c', { weight: 1.6 }); h.add(turn(k.group([0.08, 0.66, 0.02], k.tube(0.5, 0.5, 0.06, b, [0, 0, 0]), k.tube(0.31, 0.35, 0.5, (_x, y) => (y < 0.16 ? r : b), [0, 0.05, 0])), 0, 0, -0.14)); },
  krone: (k, h) => { const g = k.mat('#ffcf4a', { weight: 1.5 }), r = k.mat('#f0566e', { weight: 2.5 }), b = k.mat('#6fd0f0', { weight: 2.5 }); const c = k.group([0, 0.62, 0.02], k.tube(0.36, 0.4, 0.2, g)); for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2 + PI / 2; c.add(k.tube(0.12, 0.01, 0.26, g, [cos(a) * 0.37, 0.16, sin(a) * 0.37], 8), k.ball(0.055, i % 2 ? r : b, [cos(a) * 0.4, 0.11, sin(a) * 0.4])); } h.add(c); },
};
