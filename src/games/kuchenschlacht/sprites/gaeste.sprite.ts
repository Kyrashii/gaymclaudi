import { S, THREE, sheet, type Clip, type Kit, type Mat, type Pose, type SheetDef } from '@sprites';
import type { GuestId } from '../sim/data';
import { AROUND5, DOWN_SIDE_UP, PI, abs, cos, face, limb, max, sin, squash, type Face, type V } from './parts';

interface Model { root: THREE.Object3D; face: Face; pose(p: Pose): void }
type Make = (k: Kit) => Model;
type Box = [V, V];
const cube = (r: number, y0 = -r, y1 = r): Box => [[-r, y0, -r], [r, y1, r]];

/** Everybody came for dinner, so everybody wears a bib. */
const bib = (k: Kit, color: string, r: number, at: V) => {
  const c = k.mat(color, { weight: 1.3 }), w = k.mat('#fffaf0', { weight: 1.2 });
  const g = k.group(at, k.ball(r, (x, y) => (Math.floor(x * 9 + 50) + Math.floor(y * 9 + 50)) % 2 ? c : w, [0, 0, 0], [1, 0.9, 0.3]));
  g.rotation.x = -0.35; return g;
};
/** Two feet that step in turn. */
const walker = (feet: THREE.Object3D[], a: number, stride: number, lift: number, y: number, z = 0) => feet.forEach((f, i) => { const q = a + i * PI; f.position.z = z + sin(q) * stride; f.position.y = y + max(0, cos(q)) * lift; });

export interface Fur { fur: string; belly: string; paws?: string; bib?: string; r?: number; ears(k: Kit, m: { fur: Mat; belly: Mat; dark: Mat }, head: THREE.Group): void; mask?(x: number, y: number, z: number, m: { fur: Mat; belly: Mat; dark: Mat }): Mat; tail?(k: Kit, m: { fur: Mat; belly: Mat; dark: Mat }): THREE.Object3D; snout?: number; nose?: string; extra?(k: Kit, parts: { head: THREE.Group; body: THREE.Group; arms: THREE.Group[] }): ((p: Pose) => void) | void; eyes?: { x: number; y: number; r: number; color?: string }; fat?: number }
/** Round little animals on two legs. */
export const animal = (o: Fur): Make => (k) => {
  const m = { fur: k.mat(o.fur), belly: k.mat(o.belly), dark: k.mat(o.paws ?? '#5b3a48') }, f = o.fat ?? 1;
  const body = k.group([0, 0.42, 0], k.sdf(S.egg(0, 0, 0, 0.42 * f, 0.4, 0.38 * f), (_x, y, z) => (z > 0.18 && y < 0.24 ? m.belly : m.fur), cube(0.6 * f)));
  const head = k.group([0, 0.98, 0.06], k.sdf(S.melt(0.14, S.egg(0, 0, 0, 0.54, 0.46, 0.48), S.egg(0, -0.12, 0.34, 0.22, 0.15, (o.snout ?? 0.2) + 0.02)), (x, y, z) => o.mask?.(x, y, z, m) ?? (y < -0.06 && z > 0.18 ? m.belly : m.fur), cube(0.8)));
  o.ears(k, m, head);
  const e = o.eyes ?? { x: 0.23, y: 0.03, r: 0.1 }, fc = face(k, { x: e.x, y: e.y, z: 0.44, r: e.r, eye: e.color }); head.add(fc.root, k.ball(0.075, k.mat(o.nose ?? '#4a2f3f', { flat: true, weight: 3, soft: true }), [0, -0.06, 0.36 + (o.snout ?? 0.2)], [1.1, 0.8, 0.7]));
  if (o.bib) body.add(bib(k, o.bib, 0.27 * f, [0, 0.12, 0.33 * f]));
  const feet = [-1, 1].map((s) => k.group([0.2 * s * f, 0.12, 0], k.ball(0.15, m.dark, [0, 0, 0.05], [1, 0.75, 1.3])));
  const arms = [-1, 1].map((s) => k.group([0.38 * s * f, 0.58, 0.08], k.ball(0.13, m.dark, [0.06 * s, -0.04, 0.12], [0.9, 0.9, 1.2])));
  const tail = o.tail?.(k, m); if (tail) body.add(tail);
  const inner = k.group([0, 0, 0], body, head, ...arms), root = k.group([0, 0, 0], inner, ...feet), more = o.extra?.(k, { head, body, arms });
  return { root, face: fc, pose(p) {
    const { a, clip } = p, s = sin(a);
    if (clip === 'satt') { squash(inner, 0.94); body.scale.set(1.28, 1.05, 1.28); head.position.y = 0.98; head.rotation.set(-0.12, 0, 0); inner.position.y = 0; inner.rotation.set(0, 0, 0); arms.forEach((x, i) => x.position.set(0.4 * (i ? 1 : -1) * f, 0.46, 0.24)); walker(feet, 0, 0, 0, 0.12, 0.14); return; }
    body.scale.set(1, 1, 1); inner.scale.set(1, 1, 1); inner.position.y = abs(s) * 0.07; inner.rotation.set(0.1, 0, s * 0.07);
    head.rotation.set(0, 0, -s * 0.05); head.position.y = 0.98 - abs(cos(a)) * 0.03;
    walker(feet, a, 0.2, 0.14, 0.12); arms.forEach((x, i) => { x.position.set(0.38 * (i ? 1 : -1) * f, 0.58, 0.08 - sin(a + i * PI) * 0.14); });
    if (tail) tail.rotation.y = s * 0.35; more?.(p);
  } };
};
export const ears = (r: number, x: number, y: number, inner = true, squash: V = [1, 1, 0.5]) => (k: Kit, m: { fur: Mat; belly: Mat }, head: THREE.Group) => { const pink = k.mat('#ffb3bd'); for (const s of [-1, 1]) { head.add(k.ball(r, m.fur, [x * s, y, -0.02], squash)); if (inner) head.add(k.ball(r * 0.62, pink, [x * s, y, r * 0.32], [1, 1, 0.5])); } };
const bugLegs = (k: Kit, m: Mat, zs: number[], x: number) => zs.flatMap((z, i) => [-1, 1].map((s) => { const l = k.group([x * s, 0.2, z], limb(k, [0, 0, 0], [0.16 * s, -0.17, 0], 0.045, 0.05, m)); l.userData = { q: i * 2.1 + (s > 0 ? PI : 0), z }; return l; }));
const bugWalk = (legs: THREE.Object3D[], a: number) => legs.forEach((l) => { l.position.z = l.userData.z + sin(a + l.userData.q) * 0.09; l.position.y = 0.2 + max(0, cos(a + l.userData.q)) * 0.07; });

const crab = (color: string, light: string, baron = false): Make => (k) => {
  const shell = k.mat(color), pale = k.mat(light), leg = k.mat(color), g = k.group([0, 0.4, 0]), body = k.group(); g.add(body);
  body.add(k.sdf(S.egg(0, 0, 0, 0.62, 0.36, 0.44), (_x, y, z) => (y < -0.1 && z > 0 ? pale : shell), cube(0.8)));
  const legs = [-1, 1].flatMap((s) => [0.22, 0, -0.2].map((z, i) => { const l = k.group([0.5 * s, 0.22, z], limb(k, [0, 0, 0], [0.24 * s, -0.2, 0], 0.06, 0.04, leg)); l.userData = { q: i * 2 + (s > 0 ? PI : 0), y: 0.22 }; return l; }));
  const claws = [-1, 1].map((s) => { const c = k.group([0.56 * s, 0.12, 0.26], limb(k, [0, 0, 0], [0.16 * s, 0.14, 0.08], 0.08, 0.08, shell), k.sdf(S.cut(S.egg(0.2 * s, 0.32, 0.1, 0.22, 0.27, 0.16), S.box(0.2 * s, 0.56, 0.1, 0.055, 0.2, 0.3, 0.02), 0.02), (_x, y) => (y > 0.42 ? pale : shell), [[-0.55, -0.1, -0.2], [0.55, 0.75, 0.4]], 0.04)); body.add(c); return c; });
  const eyeWhite = k.mat('#ffffff');
  for (const s of [-1, 1]) body.add(limb(k, [0.18 * s, 0.24, 0.16], [0.2 * s, 0.46, 0.2], 0.05, 0.05, shell), k.ball(0.13, eyeWhite, [0.2 * s, 0.52, 0.2]));
  const f = face(k, { x: 0.2, y: 0.52, z: 0.31, r: 0.075, blush: null }); body.add(f.root, k.ball(0.07, k.mat('#ff9fa8', { flat: true, weight: 1.6 }), [0.32, 0.06, 0.38], [1.2, 0.7, 0.5]), k.ball(0.07, k.mat('#ff9fa8', { flat: true, weight: 1.6 }), [-0.32, 0.06, 0.38], [1.2, 0.7, 0.5]));
  if (baron) {
    const hat = k.mat('#4b3a6e'), band = k.mat('#ffc94f'), gold = k.mat('#ffd76e', { weight: 2 });
    body.add(k.tube(0.32, 0.32, 0.05, hat, [0, 0.62, 0.05], 20), k.tube(0.21, 0.24, 0.36, (_x, y) => (y < 0.1 ? band : hat), [0, 0.65, 0.05], 20), k.torus(0.15, 0.03, gold, [0.2, 0.52, 0.34]), bib(k, '#7a5fc0', 0.22, [0, -0.02, 0.4]));
    for (const s of [-1, 1]) body.add(limb(k, [0.03 * s, 0.14, 0.44], [0.26 * s, 0.2, 0.4], 0.05, 0.02, k.mat('#6b3a30', { weight: 1.6 })));
  } else body.add(bib(k, '#5fb0d8', 0.2, [0, -0.04, 0.38]));
  return { root: k.group([0, 0, 0], g, ...legs), face: f, pose({ a, clip }) {
    const up = clip === 'schild', full = clip === 'satt';
    g.position.y = 0.4 + (up ? -0.12 : abs(sin(a)) * 0.05); body.scale.set(full ? 1.14 : 1, full ? 1.15 : 1, full ? 1.14 : 1); g.rotation.z = up || full ? 0 : sin(a) * 0.06;
    claws.forEach((c, i) => { const s = i ? 1 : -1; c.position.set((up ? 0.2 : 0.56) * s, up ? 0.12 : 0.12 + (full ? -0.15 : sin(a + i * PI) * 0.05), up ? 0.52 : 0.26); c.rotation.z = up ? -0.1 * s : full ? -0.9 * s : 0; });
    legs.forEach((l) => { l.position.y = 0.22 + (full ? 0 : max(0, sin(a * 1 + l.userData.q)) * 0.1); });
  } };
};

const duck = (color: string, light: string, mother: boolean): Make => (k) => {
  const m = k.mat(color), l = k.mat(light), beak = k.mat('#ff9f3d'), g = k.group(), inner = k.group(); g.add(inner);
  const body = k.group([0, 0.42, -0.06], k.sdf(S.melt(0.12, S.egg(0, 0, 0, 0.42, 0.34, 0.5), S.limb([0, 0.08, -0.4], [0, 0.32, -0.62], 0.16, 0.05)), (_x, y, z) => (y < -0.02 && z > 0 ? l : m), [[-0.6, -0.5, -0.85], [0.6, 0.6, 0.7]])); inner.add(body);
  const s = mother ? 1 : 1.2, head = k.group([0, mother ? 0.98 : 0.86, 0.2], k.ball(0.36 * s, m)); inner.add(head);
  head.add(k.sdf(S.melt(0.05, S.egg(0, -0.06, 0.38 * s, 0.17, 0.055, 0.15), S.egg(0, -0.11, 0.35 * s, 0.13, 0.04, 0.12)), beak, [[-0.3, -0.3, 0.1], [0.3, 0.15, 0.8]], 0.035));
  const f = face(k, { x: 0.18 * s, y: 0.08, z: 0.29 * s, r: 0.09 }); head.add(f.root);
  if (mother) {
    const cloth = k.mat('#6fa8e8'), dot = k.mat('#ffffff', { weight: 1.4 });
    head.add(k.sdf(S.cut(S.egg(0, 0.06, -0.06, 0.42, 0.4, 0.4), S.box(0, -0.1, 0.42, 0.6, 0.5, 0.36, 0.05), 0.03), (x, y, z) => (sin(x * 15) * sin(y * 15 + 1) * cos(z * 13) > 0.4 ? dot : cloth), cube(0.6), 0.04), k.ball(0.09, cloth, [0.1, -0.32, 0.22], [1.4, 0.8, 0.8]), k.ball(0.09, cloth, [-0.1, -0.32, 0.22], [1.4, 0.8, 0.8]));
    inner.add(bib(k, '#ef6f86', 0.24, [0, 0.52, 0.36]));
  } else head.add(limb(k, [0, 0.38, 0], [0.06, 0.56, -0.05], 0.04, 0.03, m));
  const wings = [-1, 1].map((q) => { const w = k.group([0.4 * q, 0.5, -0.04], k.ball(0.24, m, [0, -0.04, -0.08], [0.35, 0.8, 1.25])); inner.add(w); return w; });
  const feet = [-1, 1].map((q) => k.group([0.17 * q, 0.06, 0.06], k.ball(0.13, beak, [0, 0, 0.06], [1, 0.4, 1.3]))); g.add(...feet);
  return { root: g, face: f, pose({ a, clip }) {
    const full = clip === 'satt'; inner.rotation.z = full ? 0 : sin(a) * 0.14; inner.position.y = full ? 0 : abs(cos(a)) * 0.05; body.scale.setScalar(full ? 1.16 : 1);
    wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (full ? 0.15 : 0.2 + max(0, sin(a * 2)) * (mother ? 0.25 : 0.8)))); walker(feet, full ? 0 : a, full ? 0 : 0.15, full ? 0 : 0.12, 0.06, 0.06);
  } };
};

const makers: Record<GuestId, Make> = {
  ameise(k) {
    const skin = k.mat('#b5593f'), dark = k.mat('#7a3436'), g = k.group();
    g.add(k.ball(0.3, skin, [0, 0.36, -0.5], [1, 0.95, 1.15]), k.ball(0.2, skin, [0, 0.33, -0.08]));
    const head = k.group([0, 0.52, 0.26], k.ball(0.38, skin, [0, 0, 0], [1.05, 0.95, 0.95])); g.add(head);
    const f = face(k, { x: 0.17, y: 0.02, z: 0.33, r: 0.095, mouth: true }); head.add(f.root);
    const feel = [-1, 1].map((s) => { const q = k.group([0.14 * s, 0.3, 0.05], limb(k, [0, 0, 0], [0.12 * s, 0.26, 0.06], 0.035, 0.03, dark), k.ball(0.065, dark, [0.13 * s, 0.3, 0.07])); head.add(q); return q; });
    const legs = bugLegs(k, dark, [0.05, -0.15, -0.4], 0.2); g.add(...legs);
    return { root: g, face: f, pose({ a, clip }) { const full = clip === 'satt'; bugWalk(legs, full ? 0 : a); head.position.y = 0.52 + (full ? 0 : sin(a * 2) * 0.03); feel.forEach((q, i) => (q.rotation.z = sin(a + i) * 0.2)); (g.children[0] as THREE.Mesh).scale.set(...(full ? [0.46, 0.44, 0.46] : [0.3, 0.285, 0.345]) as V); } };
  },
  kaefer(k) {
    const red = k.mat('#e8483f'), black = k.mat('#4a3348'), spot = k.mat('#40283e', { weight: 1.6 }), g = k.group();
    const dots = [[0.5, 0.75, 0.35], [-0.5, 0.75, 0.35], [0.75, 0.45, -0.4], [-0.75, 0.45, -0.4], [0.35, 0.75, -0.6], [-0.35, 0.75, -0.6]].map((v) => new THREE.Vector3(...(v as V)).normalize());
    const dome = k.group([0, 0.22, -0.1], k.sdf(S.cut(S.egg(0, 0, 0, 0.52, 0.5, 0.54), S.box(0, -0.5, 0, 1, 0.45, 1, 0.02), 0.06), (x, y, z) => { const p = new THREE.Vector3(x, y, z).normalize(); return abs(x) < 0.035 || dots.some((d) => d.dot(p) > 0.945) ? spot : red; }, cube(0.7))); g.add(dome, k.ball(0.46, black, [0, 0.2, -0.08], [1, 0.35, 1]));
    const head = k.group([0, 0.36, 0.38], k.ball(0.32, black, [0, 0, 0], [1.08, 0.95, 0.85])); g.add(head);
    const pale = k.mat('#fff4e6'); for (const s of [-1, 1]) head.add(k.ball(0.12, pale, [0.14 * s, 0.05, 0.2], [1, 1.2, 0.6]), limb(k, [0.12 * s, 0.24, 0.05], [0.22 * s, 0.44, 0.1], 0.03, 0.045, black));
    const f = face(k, { x: 0.14, y: 0.05, z: 0.29, r: 0.075 }); head.add(f.root);
    const legs = bugLegs(k, black, [0.2, -0.1, -0.38], 0.38); g.add(...legs);
    return { root: g, face: f, pose({ a, clip }) { const full = clip === 'satt'; bugWalk(legs, full ? 0 : a); dome.rotation.z = full ? 0 : sin(a) * 0.06; dome.scale.setScalar(full ? 1.16 : 1); head.position.y = 0.36 + (full ? 0 : abs(sin(a)) * 0.03); } };
  },
  schnecke(k) {
    const skin = k.mat('#f0c9a0'), a1 = k.mat('#e8845f'), a2 = k.mat('#ffd08a'), g = k.group();
    const foot = k.sdf(S.melt(0.14, S.limb([0, 0.12, -0.62], [0, 0.14, 0.3], 0.12, 0.2), S.limb([0, 0.16, 0.36], [0, 0.56, 0.52], 0.18, 0.24)), skin, [[-0.5, -0.12, -0.9], [0.5, 1, 0.95]]); g.add(foot);
    const shell = k.group([0, 0.58, -0.16], k.geo(new THREE.SphereGeometry(0.46, 32, 24), (x, y, z) => { const q = Math.hypot(y, z), t = Math.atan2(y, z) / (PI * 2); return ((q / 0.2 - t + 10) % 1) > 0.55 && abs(x) > 0.05 ? a2 : a1; })); shell.scale.set(0.78, 1, 1); g.add(shell);
    const head = k.group([0, 0.56, 0.52]); g.add(head);
    const stalks = [-1, 1].map((s) => { const q = k.group([0.12 * s, 0.14, 0.02], limb(k, [0, 0, 0], [0.06 * s, 0.26, 0.05], 0.05, 0.045, skin), k.ball(0.09, skin, [0.07 * s, 0.32, 0.06])); head.add(q); return q; });
    const f = face(k, { x: 0.12, y: 0.0, z: 0.21, r: 0.075, mouth: true }); head.add(f.root);
    return { root: g, face: f, pose({ a, clip }) { const s = clip === 'satt' ? 0 : sin(a); foot.scale.set(1 - s * 0.04, 1 + s * 0.03, 1 + s * 0.09); shell.position.z = -0.16 + s * 0.04; shell.rotation.x = s * 0.06; const b = clip === 'satt' ? 1.14 : 1; shell.scale.set(0.78 * b, b, b); stalks.forEach((q, i) => (q.rotation.z = sin(a + i * 2) * 0.14)); } };
  },
  wespe(k) {
    const y = k.mat('#ffc53d'), b = k.mat('#523548'), wing = k.mat('#e6f6ff'), g = k.group([0, 0.95, 0]);
    g.add(k.sdf(S.melt(0.1, S.egg(0, -0.05, -0.34, 0.28, 0.27, 0.4), S.limb([0, -0.08, -0.6], [0, -0.12, -0.86], 0.09, 0.02)), (_x, _y, z) => (z < -0.7 || abs(((z * 4.2 + 50) % 1) - 0.5) > 0.27 ? b : y), [[-0.45, -0.45, -1], [0.45, 0.4, 0.2]], 0.04));
    const head = k.group([0, 0.06, 0.16], k.ball(0.33, y, [0, 0, 0], [1.05, 0.95, 0.9])); g.add(head);
    for (const s of [-1, 1]) head.add(limb(k, [0.12 * s, 0.25, 0.08], [0.2 * s, 0.46, 0.16], 0.03, 0.05, b));
    const f = face(k, { x: 0.15, y: 0.02, z: 0.28, r: 0.09, mouth: true }); head.add(f.root);
    const wings = [-1, 1].map((s) => { const w = k.group([0.1 * s, 0.2, -0.2], k.ball(0.26, wing, [0.26 * s, 0.1, -0.06], [1.25, 0.16, 0.75])); g.add(w); return w; });
    return { root: k.group([0, 0, 0], g), face: f, pose({ a, clip, frame }) { wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (frame % 2 ? 0.75 : -0.05))); g.position.y = 0.95 + (clip === 'satt' ? 0 : sin(a) * 0.06); g.rotation.x = 0.12; } };
  },
  maus: animal({ fur: '#b9b3c9', belly: '#f7eef2', paws: '#ffb3bd', bib: '#ef6f86', snout: 0.24, nose: '#e8607c', fat: 0.86, ears: ears(0.3, 0.42, 0.42), tail: (k) => { const t = k.group([0, -0.2, -0.3], k.sdf(S.melt(0.05, S.limb([0, 0, 0], [0.1, 0.02, -0.34], 0.05, 0.045), S.limb([0.1, 0.02, -0.34], [0.02, 0.24, -0.56], 0.045, 0.03)), k.mat('#ffb3bd'), [[-0.2, -0.15, -0.7], [0.3, 0.4, 0.15]], 0.035)); return t; } }),
  raupe(k) {
    const a1 = k.mat('#8ed05a'), a2 = k.mat('#c9ea6e'), foot = k.mat('#ff8a5c'), g = k.group(), head = k.group([0, 0.44, 0.42], k.ball(0.36, a1)); g.add(head);
    const f = face(k, { x: 0.16, y: 0.03, z: 0.31, r: 0.09, mouth: true }); head.add(f.root);
    for (const s of [-1, 1]) head.add(limb(k, [0.12 * s, 0.3, 0], [0.18 * s, 0.5, 0.02], 0.035, 0.035, a1), k.ball(0.08, foot, [0.19 * s, 0.54, 0.02]));
    const seg = [0, 1, 2, 3].map((i) => { const r = 0.31 - i * 0.03, q = k.group([0, 0.32, 0.06 - i * 0.32], k.ball(r, i % 2 ? a1 : a2), k.ball(0.09, foot, [0.16, -0.24, 0]), k.ball(0.09, foot, [-0.16, -0.24, 0])); g.add(q); return q; });
    return { root: g, face: f, pose({ a, clip }) { const n = clip === 'satt' ? 0 : 1; seg.forEach((q, i) => { q.position.y = 0.32 + n * max(0, sin(a - i * 1.4)) * 0.2; q.position.x = n * cos(a - i * 1.1) * 0.05; q.scale.setScalar(n ? 1 : 1.2); }); head.position.y = 0.44 + n * max(0, sin(a + 1.2)) * 0.12; } };
  },
  falter(k) {
    const fuzz = k.mat('#6f5a8e'), w1 = k.mat('#ff9fc6'), w2 = k.mat('#ffe08a', { weight: 1.3 }), w3 = k.mat('#a58bf0'), g = k.group([0, 0.95, 0], k.ball(0.17, fuzz, [0, -0.06, -0.24], [0.9, 0.9, 1.8])), head = k.group([0, 0.06, 0.1], k.ball(0.27, fuzz)); g.add(head);
    const pale = k.mat('#ffe9dc'); head.add(k.ball(0.2, pale, [0, -0.01, 0.11], [1.05, 0.9, 0.8])); const f = face(k, { x: 0.1, y: 0.01, z: 0.26, r: 0.07 }); head.add(f.root);
    for (const s of [-1, 1]) head.add(limb(k, [0.08 * s, 0.22, 0.02], [0.2 * s, 0.46, 0.08], 0.025, 0.05, fuzz));
    const wings = [-1, 1].map((s) => { const w = k.group([0.08 * s, 0.02, -0.12], k.ball(0.38, (x, _y, z) => (Math.hypot(x - 0.3 * s, z) < 0.35 ? w2 : w1), [0.4 * s, 0.03, 0.1], [1, 0.12, 0.85]), k.ball(0.27, w3, [0.3 * s, 0, -0.32], [1, 0.14, 0.9])); g.add(w); return w; });
    return { root: k.group([0, 0, 0], g), face: f, pose({ a, clip }) { wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (0.35 + sin(a) * 0.75))); g.position.y = 0.95 - (clip === 'satt' ? 0 : sin(a) * 0.09); g.rotation.x = 0.25; } };
  },
  krebs: crab('#ef6a4a', '#ffc89a'),
  moewe(k) {
    const white = k.mat('#fbfaff'), grey = k.mat('#9aa6c8'), beak = k.mat('#ffab3d'), tip = k.mat('#4f4b6b'), g = k.group([0, 1.05, 0]);
    g.add(k.sdf(S.melt(0.14, S.egg(0, 0, -0.08, 0.36, 0.33, 0.5), S.limb([0, 0.02, -0.4], [0, 0.08, -0.72], 0.18, 0.08)), white, [[-0.6, -0.5, -1], [0.6, 0.5, 0.6]]));
    const head = k.group([0, 0.24, 0.36], k.ball(0.32, white)), b = k.tube(0.11, 0.02, 0.32, (_x, y) => (y > 0.24 ? tip : beak), [0, -0.05, 0.26], 10); b.rotation.x = PI / 2; head.add(b); g.add(head, bib(k, '#5f8fe0', 0.24, [0, -0.08, 0.36]));
    const f = face(k, { x: 0.17, y: 0.05, z: 0.26, r: 0.08 }); head.add(f.root);
    for (const s of [-1, 1]) g.add(k.ball(0.08, beak, [0.14 * s, -0.33, -0.05], [1, 0.6, 1.4]));
    const wings = [-1, 1].map((s) => { const w = k.group([0.26 * s, 0.1, -0.08], k.ball(0.42, (x) => (abs(x) > 0.62 ? tip : grey), [0.4 * s, 0, 0], [1.2, 0.14, 0.6])); g.add(w); return w; });
    return { root: k.group([0, 0, 0], g), face: f, pose({ a, clip }) { wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (0.15 + sin(a) * 0.6))); g.position.y = 1.05 - (clip === 'satt' ? 0 : sin(a) * 0.08); g.rotation.x = 0.1; } };
  },
  frosch(k) {
    const skin = k.mat('#6cc15f'), pale = k.mat('#eaf5b4'), dark = k.mat('#4a9a58'), g = k.group(), body = k.group([0, 0.38, 0], k.sdf(S.melt(0.14, S.egg(0, 0, 0, 0.5, 0.36, 0.44), S.ball(0.24, 0.3, 0.12, 0.17), S.ball(-0.24, 0.3, 0.12, 0.17)), (_x, y, z) => (y < 0 && z > 0.12 ? pale : skin), cube(0.75))); g.add(body);
    const white = k.mat('#ffffff'); for (const s of [-1, 1]) body.add(k.ball(0.13, white, [0.24 * s, 0.33, 0.19]));
    const f = face(k, { x: 0.24, y: 0.33, z: 0.3, r: 0.075, blush: null }); body.add(f.root, k.box(0.34, 0.05, 0.05, k.mat('#3f6b45', { flat: true, weight: 2 }), [0, 0.04, 0.44]), bib(k, '#ffb54a', 0.2, [0, -0.16, 0.38]));
    const legs = [-1, 1].map((s) => { const l = k.group([0.42 * s, 0.2, -0.12], k.ball(0.2, dark, [0, 0, 0], [0.8, 0.9, 1.3]), k.ball(0.13, dark, [0.06 * s, -0.12, 0.2], [1.1, 0.5, 1.5])); g.add(l); return l; });
    return { root: g, face: f, pose({ t, clip }) {
      // Same beat as the leap in the rules: 0.45 of 1.1 seconds in the air.
      const u = t / 0.41, air = clip !== 'satt' && u < 1, w = air ? sin(u * PI) : 0;
      squash(body, clip === 'satt' ? 0.92 : air ? 1 + w * 0.18 : 0.9); body.rotation.x = air ? -0.35 + u * 0.6 : 0; if (clip === 'satt') body.scale.set(1.2, 1.05, 1.2);
      legs.forEach((l) => { l.rotation.x = air ? w * 1.1 : 0; l.position.z = -0.12 - w * 0.26; });
    } };
  },
  igel: (k) => {
    const base = animal({ fur: '#f0c79a', belly: '#fff0d6', paws: '#a8694f', bib: '#6fb86a', snout: 0.27, fat: 0.95, ears: (kk, m, head) => { for (const s of [-1, 1]) head.add(kk.ball(0.11, m.fur, [0.4 * s, 0.26, 0.16], [1, 1, 0.6])); } })(k);
    const quill = k.mat('#8a5648'), tip = k.mat('#d8a878');
    const spikes = (r: number, n: number, keep: (d: THREE.Vector3) => boolean) => { const g = k.group([0, 0, 0], k.ball(r * 0.98, quill)); for (let i = 0; i < n; i++) { const y = 1 - ((i + 0.5) / n) * 2, a = i * 2.39996, q = Math.sqrt(1 - y * y), d = new THREE.Vector3(cos(a) * q, y, sin(a) * q); if (!keep(d)) continue; const c = k.tube(0.12, 0.02, 0.26, (_x, h) => (h > 0.15 ? tip : quill), [d.x * r * 0.93, d.y * r * 0.93, d.z * r * 0.93], 9); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); g.add(c); } return g; };
    const back = spikes(0.56, 80, (d) => d.z < 0.25 && d.y > -0.75); back.position.set(0, 0.8, -0.14); back.scale.set(1.02, 1.08, 0.9);
    const ball = spikes(0.46, 90, () => true); ball.position.y = 0.5; const walk = k.group([0, 0, 0], base.root, back);
    return { root: k.group([0, 0, 0], walk, ball), face: base.face, pose(p) { const roll = p.clip === 'kugel'; walk.visible = !roll; ball.visible = roll; if (roll) { ball.rotation.x = p.t * PI * 2; ball.position.y = 0.5 + abs(sin(p.a)) * 0.05; } else { base.pose(p); back.position.y = 0.8 + (p.clip === 'satt' ? 0 : abs(sin(p.a)) * 0.07); } } };
  },
  waschbaer: animal({ fur: '#8f93a8', belly: '#eceaf2', paws: '#4a4258', bib: '#5fb8a8', fat: 1.08, ears: (k, m, head) => { const w = k.mat('#eceaf2'); for (const s of [-1, 1]) { head.add(k.ball(0.18, m.dark, [0.38 * s, 0.36, -0.04], [1, 1, 0.5]), k.ball(0.11, w, [0.38 * s, 0.35, 0.04], [1, 1, 0.4])); } }, mask: (x, y, z, m) => (z > 0.1 && y > -0.1 && y < 0.16 && abs(x) > 0.06 ? m.dark : z > 0.16 && y < 0.28 ? m.belly : m.fur), eyes: { x: 0.22, y: 0.03, r: 0.085, color: '#fff2c0' }, tail: (k, m) => { const t = k.group([0, -0.1, -0.3], k.sdf(S.melt(0.1, S.limb([0, 0, 0], [0, 0.1, -0.34], 0.14, 0.2), S.limb([0, 0.1, -0.34], [0, 0.46, -0.52], 0.2, 0.12)), (_x, y, z) => (abs((((y - z) * 3.4 + 20) % 1) - 0.5) > 0.25 ? m.dark : m.fur), [[-0.4, -0.3, -0.85], [0.4, 0.75, 0.25]])); return t; } }),
  fledermaus(k) {
    const fur = k.mat('#7d62b8'), pale = k.mat('#d9c6f5'), wing = k.mat('#5a4590'), pink = k.mat('#ff9fbf'), g = k.group([0, 1, 0], k.ball(0.36, (_x, y, z) => (z > 0.42 && y < 0.2 ? pale : fur), [0, 0, 0], [1, 0.98, 0.9]));
    for (const s of [-1, 1]) { const e = k.tube(0.16, 0.02, 0.34, fur, [0.22 * s, 0.24, 0], 10), i = k.tube(0.1, 0.01, 0.24, pink, [0.22 * s, 0.26, 0.09], 10); e.rotation.z = i.rotation.z = -0.3 * s; g.add(e, i, k.ball(0.04, k.mat('#ffffff', { flat: true, weight: 4 }), [0.06 * s, -0.13, 0.33], [0.8, 1.4, 0.6])); }
    const f = face(k, { x: 0.15, y: 0.04, z: 0.31, r: 0.09 }); g.add(f.root);
    const shape: [number, number][] = [[0, 0.14], [0.36, 0.34], [0.86, 0.22], [0.78, -0.02], [0.62, -0.1], [0.5, -0.02], [0.36, -0.18], [0.2, -0.06], [0, -0.16]];
    const wings = [-1, 1].map((s) => { const w = k.group([0.24 * s, 0, -0.06], k.cookie(shape.map(([x, y]) => [x * s, y]), 0.05, wing, [0, 0, 0], 0.02)); g.add(w); return w; });
    return { root: k.group([0, 0, 0], g), face: f, pose({ a, clip }) { wings.forEach((w, i) => { const s = i ? 1 : -1; w.rotation.set(0, sin(a) * 0.55 * s, (0.15 + cos(a) * 0.35) * s); }); g.position.y = 1 + (clip === 'satt' ? 0 : sin(a) * 0.08); } };
  },
  pinguin(k) {
    const coat = k.mat('#4c5a8e'), white = k.mat('#fdfcff'), beak = k.mat('#ffac42'), scarf = k.mat('#e8506c'), g = k.group(), inner = k.group(); g.add(inner);
    inner.add(k.sdf(S.melt(0.16, S.egg(0, 0.46, 0, 0.42, 0.44, 0.38), S.egg(0, 0.98, 0.02, 0.38, 0.35, 0.34)), (x, y, z) => ((z > 0.12 && y < 0.72 && abs(x) < 0.3) || (z > 0.14 && y > 0.78 && y < 1.12 && Math.min(abs(x - 0.14), abs(x + 0.14)) < 0.17) ? white : coat), [[-0.6, -0.1, -0.6], [0.6, 1.5, 0.6]]));
    const b = k.tube(0.1, 0.02, 0.2, beak, [0, 0.9, 0.3], 9); b.rotation.x = PI / 2; const s1 = k.torus(0.32, 0.09, scarf, [0, 0.72, 0.02]); s1.rotation.x = PI / 2; inner.add(b, s1, limb(k, [0.16, 0.7, 0.32], [0.2, 0.44, 0.42], 0.09, 0.08, scarf));
    const f = face(k, { x: 0.16, y: 1.0, z: 0.32, r: 0.085 }); inner.add(f.root);
    const wings = [-1, 1].map((s) => { const w = k.group([0.38 * s, 0.64, 0], limb(k, [0, 0, 0], [0.14 * s, -0.32, 0.02], 0.09, 0.06, coat)); inner.add(w); return w; });
    const feet = [-1, 1].map((s) => k.group([0.17 * s, 0.05, 0.08], k.ball(0.14, beak, [0, 0, 0.06], [1, 0.45, 1.3]))); g.add(...feet);
    return { root: g, face: f, pose({ a, clip }) {
      const slide = clip === 'rutsch', full = clip === 'satt';
      inner.rotation.set(slide ? 1.25 : 0, 0, slide || full ? 0 : sin(a) * 0.2); inner.position.set(0, slide ? 0.34 : full ? 0 : abs(cos(a)) * 0.05, slide ? -0.5 : 0); f.root.rotation.x = 0;
      inner.scale.set(full ? 1.18 : 1, 1, full ? 1.18 : 1); wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (slide ? 1.1 + sin(a) * 0.2 : 0.35 + sin(a * 2) * 0.2)));
      if (slide) feet.forEach((x, i) => x.position.set(0.17 * (i ? 1 : -1), 0.34, -0.55)); else { feet.forEach((x, i) => (x.position.x = 0.17 * (i ? 1 : -1))); walker(feet, full ? 0 : a, full ? 0 : 0.14, full ? 0 : 0.12, 0.05, 0.08); }
    } };
  },
  elch: animal({ fur: '#a8704e', belly: '#ecd0a8', paws: '#5b3a3c', bib: '#d9453f', snout: 0.32, nose: '#6b3f3a', fat: 1.12, ears: (k, m, head) => {
    const horn = k.mat('#f2dcae');
    for (const s of [-1, 1]) { head.add(k.ball(0.14, m.fur, [0.5 * s, 0.2, 0], [1.4, 0.8, 0.5]), k.sdf(S.melt(0.07, S.limb([0.26 * s, 0.34, 0], [0.56 * s, 0.62, 0], 0.07, 0.09), S.limb([0.5 * s, 0.6, 0], [0.92 * s, 0.7, 0], 0.13, 0.12), S.limb([0.56 * s, 0.64, 0], [0.52 * s, 0.98, 0], 0.07, 0.05), S.limb([0.74 * s, 0.68, 0], [0.76 * s, 1.02, 0], 0.07, 0.05), S.limb([0.92 * s, 0.7, 0], [1.02 * s, 0.98, 0], 0.07, 0.05)), horn, [[-1.25, 0.15, -0.3], [1.25, 1.2, 0.3]])); }
  } }),
  dachs: animal({ fur: '#6d6a7e', belly: '#e9e4ec', paws: '#40384c', bib: '#e8506c', snout: 0.3, fat: 1.22, ears: (k, _m, head) => { const w = k.mat('#f6f2f8'); for (const s of [-1, 1]) head.add(k.ball(0.15, w, [0.42 * s, 0.32, -0.02], [1, 1, 0.6])); }, mask: (x, _y, z, m) => (z < -0.12 ? m.fur : abs(x) > 0.13 && abs(x) < 0.34 ? m.dark : m.belly), eyes: { x: 0.23, y: 0.05, r: 0.085, color: '#ffffff' }, extra: (k, { arms, head }) => {
    const metal = k.mat('#dfe6f4'), hat = k.mat('#ffd05a'); const fork = k.group([0.1, 0, 0.2], k.tube(0.045, 0.045, 0.9, metal, [0, -0.3, 0], 8)); for (const x of [-0.12, 0, 0.12]) fork.add(k.tube(0.04, 0.03, 0.3, metal, [x, 0.62, 0], 8)); fork.add(k.box(0.32, 0.08, 0.08, metal, [0, 0.6, 0])); arms[1].add(fork);
    head.add(k.tube(0.4, 0.38, 0.05, hat, [0, 0.4, -0.02], 24), k.ball(0.26, hat, [0, 0.43, -0.02], [1, 0.9, 1])); // miner's helmet
    head.add(k.ball(0.09, k.mat('#fffbe0', { glow: 0.8 }), [0, 0.54, 0.22]));
  } }),
  krebsbaron: crab('#c43f63', '#ffb8a8', true),
  langfinger: animal({ fur: '#7f84a0', belly: '#efedf6', paws: '#3c3450', fat: 1.12, ears: (k, m, head) => { const w = k.mat('#efedf6'); for (const s of [-1, 1]) head.add(k.ball(0.18, m.dark, [0.44 * s, 0.28, -0.04], [1, 1, 0.5]), k.ball(0.1, w, [0.44 * s, 0.27, 0.05], [1, 1, 0.4])); }, mask: (x, y, z, m) => (z > 0.1 && y > -0.1 && y < 0.17 && abs(x) > 0.05 ? m.dark : z > 0.16 && y < 0.28 ? m.belly : m.fur), eyes: { x: 0.22, y: 0.04, r: 0.085, color: '#ffe27a' }, tail: (k, m) => k.group([0, -0.1, -0.36], k.sdf(S.melt(0.1, S.limb([0, 0, 0], [0, 0.1, -0.34], 0.14, 0.2), S.limb([0, 0.1, -0.34], [0, 0.5, -0.5], 0.2, 0.12)), (_x, y, z) => (abs((((y - z) * 3.4 + 20) % 1) - 0.5) > 0.25 ? m.dark : m.fur), [[-0.4, -0.3, -0.85], [0.4, 0.8, 0.25]])), extra: (k, { head, body }) => {
    const hat = k.mat('#3a2f58'), band = k.mat('#e8506c'), cape = k.mat('#7a2f5c'), lining = k.mat('#e8506c');
    const h = k.group([0.04, 0.38, 0], k.tube(0.44, 0.44, 0.05, hat, [0, 0, 0], 24), k.tube(0.28, 0.32, 0.48, (_x, y) => (y < 0.13 ? band : hat), [0, 0.03, 0], 24)); h.rotation.z = -0.12; head.add(h);
    const c = k.geo(new THREE.CylinderGeometry(0.3, 0.62, 0.72, 20, 4, true, PI * 0.62, PI * 0.76 + PI * 0.0), (_x, _y, z) => (z > 0 ? lining : cape), [0, -0.02, -0.02]); body.add(c, k.ball(0.12, k.mat('#ffc94f'), [0, 0.26, 0.36]), k.sdf(S.melt(0.04, S.ball(-0.15, 0.2, 0.36, 0.11), S.ball(0.15, 0.2, 0.36, 0.11)), band, [[-0.4, 0, 0.1], [0.4, 0.4, 0.6]], 0.04));
    return (p) => { c.rotation.y = sin(p.a) * 0.12; };
  } }),
  brummbaer: animal({ fur: '#8a5a44', belly: '#e8c69a', paws: '#4f3238', bib: '#ffffff', snout: 0.24, fat: 1.3, ears: ears(0.2, 0.4, 0.38), extra: (k, { head, body, arms }) => {
    const scarf = k.mat('#4f9fd0'), w = k.mat('#f4fbff'), s = k.torus(0.42, 0.13, (x, z) => (Math.floor((Math.atan2(z, x) / PI) * 6 + 12) % 2 ? scarf : w), [0, 0.32, 0.04]); s.rotation.x = PI / 2; body.add(s);
    const cap = k.group([0, 0.34, -0.06], k.sdf(S.melt(0.1, S.egg(0, 0.04, 0, 0.42, 0.24, 0.4), S.limb([0, 0.2, 0], [0.42, 0.34, -0.1], 0.18, 0.06)), scarf, [[-0.6, -0.25, -0.6], [0.8, 0.6, 0.6]]), k.ball(0.12, w, [0.5, 0.32, -0.12])); head.add(cap);
    const mouth = k.ball(0.15, k.mat('#a8324a', { flat: true, weight: 2 }), [0, -0.2, 0.52], [1.1, 0.01, 0.6]); head.add(mouth);
    return (p) => { const roar = p.clip === 'bruell'; mouth.scale.y = roar ? 0.17 : 0.001; mouth.visible = roar; if (roar) { head.rotation.x = -0.25 + sin(p.a * 2) * 0.05; arms.forEach((a, i) => a.position.set(0.62 * (i ? 1 : -1), 0.95, 0.1)); } };
  } }),
  hamster: animal({ fur: '#f0a860', belly: '#fff4e2', paws: '#ffb3a8', bib: '#6fb8dc', fat: 1.12, snout: 0.12, nose: '#e8607c', ears: ears(0.17, 0.38, 0.38), mask: (x, y, z, m) => (y < 0.02 && z > 0.05 ? m.belly : abs(x) < 0.09 && z > 0.1 ? m.belly : m.fur), extra: (k, { head }) => {
    const c = k.mat('#fff4e2'), tooth = k.mat('#ffffff', { flat: true, weight: 2 }), cheeks = [-1, 1].map((s) => { const b = k.ball(0.25, c, [0.36 * s, -0.16, 0.2]); head.add(b); return b; }); head.add(k.box(0.13, 0.11, 0.05, tooth, [0, -0.22, 0.44]));
    return (p) => cheeks.forEach((b, i) => b.scale.setScalar(0.25 + sin(p.a * 2 + i * 2) * 0.03));
  }, tail: (k, m) => k.group([0, -0.2, -0.36], k.ball(0.1, m.belly)) }),
  ente: duck('#fbf6ec', '#ffffff', true),
  kueken: duck('#ffd34a', '#ffe88f', false),
  gespenst(k) {
    // A tablecloth with somebody hungry below.
    const w = k.mat(['#9a8fc8', '#cfc6ec', '#f2ecff', '#ffffff', '#ffffff'], { glow: 0.18 }), r = k.mat('#ff8fa8'), g = k.group([0, 0.1, 0]);
    const cloth = k.sdf((x, y, z) => { const a = Math.atan2(z, x), q = Math.hypot(x, z), hem = max(0, 0.75 - y), R = 0.42 + hem * 0.16 + cos(a * 7) * 0.07 * hem, top = Math.hypot(x, (y - 0.72) * 0.95, z) - 0.44, side = max(q - R, 0.1 + 0.05 * cos(a * 7) - y, y - 0.72); return Math.min(top, side) * 0.75; }, (x, y, z) => { const a = Math.atan2(z, x); return y < 0.42 && (y < 0.18 || (Math.floor((a / PI) * 9 + 18) + Math.floor(y * 11)) % 2) ? r : w; }, [[-0.75, -0.05, -0.75], [0.75, 1.25, 0.75]], 0.05); g.add(cloth);
    const f = face(k, { x: 0.17, y: 0.78, z: 0.39, r: 0.12, shine: true }); g.add(f.root, k.ball(0.09, k.mat('#3b2233', { flat: true, weight: 3 }), [0, 0.57, 0.44], [1, 1.2, 0.5]));
    const fork = k.group([0.56, 0.5, 0.2], k.tube(0.035, 0.035, 0.5, k.mat('#e9eef7'), [0, -0.1, 0], 8), k.box(0.2, 0.05, 0.05, k.mats[2], [0, 0.42, 0])); for (const x of [-0.08, 0, 0.08]) fork.add(k.tube(0.026, 0.02, 0.18, k.mats[2], [x, 0.43, 0], 6)); g.add(fork, k.ball(0.13, w, [0.5, 0.42, 0.18]), k.ball(0.13, w, [-0.5, 0.42, 0.2]));
    return { root: k.group([0, 0, 0], g), face: f, pose({ a, clip }) { const n = clip === 'satt' ? 0 : 1; g.position.y = 0.1 + n * (0.08 + sin(a) * 0.07); g.rotation.z = n * sin(a) * 0.08; cloth.scale.set(n ? 1 + sin(a) * 0.03 : 1.18, n ? 1 - sin(a) * 0.03 : 1, n ? 1 : 1.18); fork.rotation.z = n * sin(a + 1) * 0.2; } };
  },
  koenigin(k) {
    const skin = k.mat('#e8907c', { weight: 1.2 }), dark = k.mat('#8a3f58'), pale = k.mat('#ffc4a8'), gold = k.mat('#ffc94f'), gem = k.mat('#6fd0f0', { weight: 1.6 }), cape = k.mat('#7a4fc0'), fur = k.mat('#fff8f0'), spot = k.mat('#4a3348', { weight: 1.6 }), g = k.group();
    const back = k.group([0, 0.46, -0.5], k.sdf(S.egg(0, 0, 0, 0.44, 0.42, 0.58), (_x, _y, z) => (abs((((z + 5) * 3.4) % 1) - 0.5) > 0.32 ? pale : skin), cube(0.72))); g.add(back);
    const body = k.group([0, 0.62, 0.08], k.sdf(S.egg(0, 0, 0, 0.32, 0.4, 0.3), skin, cube(0.55)), bib(k, '#ffc94f', 0.2, [0, 0.02, 0.27])); g.add(body);
    const mantle = k.sdf(S.cut(S.egg(0, 0.62, -0.18, 0.56, 0.56, 0.62), S.box(0, 0.6, 0.62, 0.8, 0.9, 0.5, 0.05), 0.04), (x, y, z) => (y < 0.24 || z > 0.02 ? (sin(x * 17) * sin(y * 17 + z * 9) > 0.62 ? spot : fur) : cape), [[-0.75, -0.05, -0.95], [0.75, 1.3, 0.6]], 0.05); g.add(mantle);
    const head = k.group([0, 1.2, 0.18], k.ball(0.46, skin, [0, 0, 0], [1.08, 0.94, 0.94])); g.add(head);
    const f = face(k, { x: 0.2, y: 0, z: 0.41, r: 0.105, mouth: true, blush: '#ff7f9c' }); head.add(f.root);
    for (const s of [-1, 1]) for (const q of [0, 1]) head.add(limb(k, [0.26 * s, 0.12 + q * 0.03, 0.4], [(0.34 + q * 0.05) * s, 0.2 - q * 0.1, 0.36], 0.022, 0.015, k.mat('#3b2233', { flat: true, weight: 2 })));
    const feel = [-1, 1].map((s) => { const q = k.group([0.26 * s, 0.32, 0], limb(k, [0, 0, 0], [0.2 * s, 0.32, 0.04], 0.04, 0.035, dark), k.ball(0.085, gold, [0.21 * s, 0.36, 0.04])); head.add(q); return q; });
    const crown = k.group([0, 0.38, -0.02], k.lathe([[0.27, 0], [0.31, 0.14], [0.26, 0.14]], gold)); for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2 + PI / 2, x = cos(a) * 0.3, z = sin(a) * 0.3; crown.add(k.tube(0.07, 0.015, 0.2, gold, [x, 0.12, z], 7), k.ball(0.045, i % 2 ? gem : pale, [x, 0.34, z])); } head.add(crown);
    const legs = bugLegs(k, dark, [0.22, 0, -0.3], 0.3); g.add(...legs);
    const arms = [-1, 1].map((s) => { const q = k.group([0.34 * s, 0.7, 0.2], limb(k, [0, 0, 0], [0.14 * s, -0.14, 0.18], 0.06, 0.06, dark)); g.add(q); return q; });
    arms[1].add(k.tube(0.03, 0.03, 0.72, gold, [0.15, -0.4, 0.2], 8), k.ball(0.1, gem, [0.15, 0.38, 0.2]));
    return { root: g, face: f, pose({ a, clip }) { const full = clip === 'satt', call = clip === 'ruf'; bugWalk(legs, full || call ? 0 : a); back.scale.setScalar(full ? 1.2 : 1 + sin(a) * 0.03); head.position.y = 1.2 + (full ? 0 : abs(sin(a)) * 0.04); head.rotation.z = full ? 0 : sin(a) * 0.05; head.rotation.x = call ? -0.2 : 0; arms.forEach((q, i) => (q.rotation.x = call ? -1.1 - sin(a * 2) * 0.2 : i ? -0.2 : sin(a) * 0.15)); feel.forEach((q, i) => (q.rotation.z = sin(a + i) * 0.14)); } };
  },
};

const FLY = new Set<GuestId>(['wespe', 'falter', 'moewe', 'fledermaus']);
const SIZE: Partial<Record<GuestId, number>> = { ameise: 12.5, kaefer: 12.5, schnecke: 14, maus: 12, raupe: 12, wespe: 12.5, falter: 13, krebs: 13, moewe: 14, frosch: 13.5, igel: 13, waschbaer: 14.5, fledermaus: 13.5, pinguin: 13, elch: 19, dachs: 21, krebsbaron: 23, langfinger: 21, brummbaer: 25, hamster: 13.5, ente: 15, kueken: 9.5, gespenst: 14.5, koenigin: 25 };
const FPS: Partial<Record<GuestId, number>> = { ameise: 12, maus: 15, wespe: 20, fledermaus: 14, falter: 11, schnecke: 5, raupe: 7, frosch: 8 / 1.1, elch: 7, brummbaer: 6, dachs: 7, moewe: 9, ente: 8, kueken: 14, gespenst: 6, koenigin: 7 };
const extra: Partial<Record<GuestId, Record<string, Clip>>> = { igel: { kugel: { frames: 6, fps: 14 } }, pinguin: { rutsch: { frames: 4, fps: 10 } }, krebsbaron: { schild: { frames: 2, fps: 3 } }, brummbaer: { bruell: { frames: 4, fps: 12 } }, koenigin: { ruf: { frames: 4, fps: 10 } } };
const IDS = Object.keys(makers) as GuestId[];
const pose = (m: Model, p: Pose) => { m.face.happy(p.clip === 'satt'); m.pose(p); };

const guest = (id: GuestId): SheetDef => {
  const scale = SIZE[id]!, big = scale > 18;
  return sheet({
    name: id, scale, canvas: big ? 84 : 48, pitch: 30, centerY: FLY.has(id) ? 1 : 0.75, dirs: FLY.has(id) ? AROUND5 : DOWN_SIDE_UP, contrast: 0.95,
    clips: { lauf: { frames: id === 'frosch' ? 8 : 6, fps: FPS[id] ?? 10 }, satt: { frames: 1, fps: 1 }, ...extra[id] },
    build(k) {
      const m = makers[id](k), crabby = id === 'krebs' || id === 'krebsbaron', turn = k.group([0, 0, 0], m.root);
      // Crabs walk sideways, so they look at us while they go left or right.
      return { root: turn, pose: (p) => { turn.rotation.y = crabby ? (p.yaw === 90 ? -PI / 2 : p.yaw === 0 ? 0.5 : 0.5) : 0; if (p.clip === 'satt') turn.rotation.y = crabby && p.yaw === 90 ? -PI / 2 : 0; pose(m, p); } };
    },
  });
};
const book = sheet({
  name: 'gaeste', standalone: true, scale: 17, canvas: 40, pitch: 14, centerY: 0.85, clips: { idle: { frames: IDS.length, fps: 1 } },
  build(k) {
    const all = IDS.map((id) => { const m = makers[id](k), g = k.group([0, 0, 0], m.root), s = id === 'elch' || id === 'dachs' || id === 'langfinger' || id === 'brummbaer' ? 0.86 : id === 'krebsbaron' ? 0.95 : id === 'koenigin' ? 0.82 : id === 'gespenst' || id === 'ente' ? 1 : FLY.has(id) ? 1.05 : 1.12; pose(m, { clip: 'lauf', t: 0.1, a: 0.6, frame: 0, yaw: 0 }); g.scale.setScalar(s); g.rotation.y = 0.35; if (FLY.has(id)) g.position.y = -0.15; return g; });
    return { root: k.group([0, 0, 0], ...all), pose: ({ frame }) => all.forEach((o, i) => (o.visible = i === frame)) };
  },
});
export { makers };
export default [...IDS.map(guest), book];
