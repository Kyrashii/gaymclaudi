import { S, THREE, sheet, type Kit, type Mat, type Pose, type SheetDef } from '@sprites';
import type { PersonId } from '../sim/data';
import type { V3 } from './parts';

const { sin, cos, PI, abs, hypot, max } = Math;
const mod = (a: number, n: number) => ((a % n) + n) % n;

interface Folk {
  fur: string; belly: string; dark?: string;
  kind: 'otter' | 'cat' | 'walrus' | 'pelican' | 'crab' | 'tortoise' | 'parrot' | 'monkey' | 'frog' | 'moth' | 'penguin' | 'bear' | 'salamander' | 'golem';
  size?: number; lashes?: boolean;
  wear?(k: Kit, body: THREE.Group, head: THREE.Group, arms: THREE.Group[]): void;
}
const scarf = (k: Kit, b: THREE.Group, c: string) => b.add(k.torus(0.34, 0.12, k.mat(c, { weight: 1.6 }), [0, 0.3, 0.03]).rotateX(PI / 2), k.ball(0.1, k.mat(c), [0.2, 0.08, 0.37], [0.8, 1.7, 0.5]));
const glasses = (k: Kit, h: THREE.Group, c: string, y = 0.09, z = 0.57) => { const m = k.mat(c, { flat: true, weight: 2 }); for (const s of [-1, 1]) h.add(k.torus(0.18, 0.034, m, [0.27 * s, y, z])); h.add(k.box(0.18, 0.04, 0.04, m, [0, y + 0.02, z + 0.03])); };

/** Round body, big head, tiny limbs: everybody around the six seas is built from this. */
export function folk(k: Kit, o: Folk) {
  const fur = k.mat(o.fur), belly = k.mat(o.belly), dark = k.mat(o.dark ?? '#5b3a3f'), pink = k.mat('#ff9a9a', { weight: 1.5, soft: true }), eye = k.mat('#2b1d33', { flat: true, weight: 4, soft: true }), shine = k.mat('#ffffff', { flat: true, weight: 9, soft: true }), beak = k.mat('#ffb04a', { weight: 1.5 });
  const { kind } = o, bird = kind === 'pelican' || kind === 'parrot' || kind === 'penguin', fat = kind === 'walrus' || kind === 'golem' || kind === 'bear' ? 1.18 : 1;
  const body = k.group([0, 0.48, 0], k.sdf(S.melt(0.2, S.egg(0, 0, 0, 0.42 * fat, 0.42, 0.37 * fat), S.ball(0, -0.13, 0.03, 0.38 * fat)), (_x, y, z) => (z > 0.2 && y < 0.26 && abs(_x) < 0.32 ? belly : fur), [[-0.75, -0.65, -0.7], [0.75, 0.65, 0.7]], 0.045)), head = k.group([0, 1.08, 0.03]);
  const muzzle: Record<string, ReturnType<typeof S.egg>> = { otter: S.egg(0, -0.12, 0.38, 0.27, 0.17, 0.18), cat: S.egg(0, -0.12, 0.38, 0.2, 0.13, 0.17), walrus: S.egg(0, -0.16, 0.42, 0.34, 0.2, 0.2), tortoise: S.egg(0, -0.08, 0.36, 0.26, 0.2, 0.24), monkey: S.egg(0, -0.14, 0.38, 0.32, 0.2, 0.18), frog: S.egg(0, -0.14, 0.3, 0.46, 0.2, 0.26), bear: S.egg(0, -0.12, 0.42, 0.22, 0.17, 0.22), salamander: S.egg(0, -0.13, 0.36, 0.34, 0.18, 0.24), golem: S.egg(0, -0.16, 0.2, 0.5, 0.3, 0.3) };
  const mask = (x: number, y: number, z: number): Mat => {
    if (z < 0.12) return fur;
    if (kind === 'penguin') return hypot((abs(x) - 0.22) / 0.27, (y - 0.02) / 0.36) < 1 ? belly : fur;
    if (kind === 'monkey') return hypot((abs(x) - 0.18) / 0.27, (y - 0.08) / 0.3) < 1 || y < -0.02 ? belly : fur;
    if (kind === 'moth' || kind === 'golem') return fur;
    return y < 0 && abs(x) < 0.44 ? belly : fur;
  };
  head.add(k.sdf(muzzle[kind] ? S.melt(0.14, S.egg(0, 0.08, 0, kind === 'tortoise' ? 0.52 : 0.64, 0.52, 0.54), muzzle[kind]) : S.egg(0, 0.08, 0, 0.6, 0.54, 0.54), mask, [[-0.85, -0.6, -0.75], [0.85, 0.85, 0.95]], 0.045));
  const top = kind === 'frog', ex = top ? 0.32 : 0.27, ey = top ? 0.52 : 0.09, ez = top ? 0.36 : 0.5, lids: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    if (top) head.add(k.ball(0.23, fur, [ex * s, 0.48, 0.12]), k.ball(0.16, k.mat('#fff2c0', { flat: true, soft: true }), [ex * s, 0.51, 0.24]));
    const e = k.ball(0.11, eye, [ex * s, ey, ez], [0.92, 1.35, 0.45]); head.add(e, k.ball(0.034, shine, [ex * s + 0.035, ey + 0.07, ez + 0.05]), k.ball(0.1, pink, [0.44 * s, -0.09, 0.4], [1, 0.62, 0.5])); lids.push(e);
    if (o.lashes) head.add(k.box(0.13, 0.035, 0.03, eye, [ex * s + 0.09 * s, ey + 0.13, ez]));
    const ear = (r: number, x: number, y: number) => head.add(k.group([x * s, y, -0.02], k.ball(r, fur, [0, 0, 0], [1, 1, 0.55]), k.ball(r * 0.55, pink, [0, 0, r * 0.42], [1, 1, 0.4])));
    if (kind === 'otter') ear(0.13, 0.52, 0.38);
    if (kind === 'bear') ear(0.19, 0.44, 0.5);
    if (kind === 'monkey') ear(0.22, 0.66, 0.1);
    if (kind === 'cat') head.add(k.group([0.36 * s, 0.46, 0], k.sdf(S.limb([0, 0, 0], [0.09 * s, 0.32, 0], 0.19, 0.03), (_x, y, z) => (z > 0.06 && y > -0.02 ? pink : fur), [[-0.4, -0.25, -0.3], [0.4, 0.5, 0.3]], 0.04)));
    if (kind === 'walrus') { const t = k.tube(0.065, 0.02, 0.36, k.mat('#fff8ea', { weight: 1.6 }), [0.15 * s, -0.22, 0.56], 10); t.rotation.x = PI - 0.1; head.add(t, k.ball(0.19, belly, [0.13 * s, -0.16, 0.54], [1, 0.8, 0.6])); }
    if (kind === 'otter' || kind === 'cat') for (const j of [0, 1]) head.add(k.sdf(S.limb([0.2 * s, -0.12 - j * 0.06, 0.52], [0.46 * s, -0.08 - j * 0.12, 0.5], 0.014, 0.01), dark, [[-0.6, -0.4, 0.4], [0.6, 0.1, 0.62]], 0.022));
    if (kind === 'moth') head.add(k.sdf(S.melt(0.03, S.limb([0.14 * s, 0.5, 0.1], [0.32 * s, 0.86, 0.12], 0.035), S.egg(0.4 * s, 0.94, 0.12, 0.15, 0.09, 0.05)), dark, [[-0.7, 0.35, -0.05], [0.7, 1.1, 0.3]], 0.03));
    if (kind === 'golem') head.add(k.ball(0.05, k.mat('#ff8a3a', { glow: 1 }), [0.52 * s, 0.32, 0.25], [1, 2.6, 1]));
  }
  if (kind === 'pelican') { const y = k.mat('#ffc35a'), p = k.mat('#ff9a5a'); head.add(k.sdf(S.limb([0, -0.02, 0.45], [0, -0.14, 1.02], 0.16, 0.07), y, [[-0.3, -0.4, 0.3], [0.3, 0.25, 1.2]], 0.035), k.ball(0.24, p, [0, -0.24, 0.62], [0.85, 0.75, 1.1]), k.ball(0.13, fur, [0, 0.62, -0.1], [0.5, 1, 1.4])); }
  else if (kind === 'parrot') { head.add(k.sdf(S.limb([0, 0, 0.46], [0, -0.17, 0.64], 0.17, 0.05), k.mat('#ffd24a'), [[-0.3, -0.35, 0.3], [0.3, 0.25, 0.8]], 0.035)); [['#ffd84f', -0.18], ['#4fb0e0', 0], ['#ff6f61', 0.18]].forEach(([c, x]) => { const f = k.tube(0.08, 0.015, 0.42, k.mat(c as string), [x as number * 0.6, 0.55, -0.02], 8); f.rotation.set(-0.35, 0, -(x as number) * 1.6); head.add(f); }); }
  else if (kind === 'penguin') { const b = k.tube(0.11, 0.015, 0.24, beak, [0, -0.05, 0.5], 12); b.rotation.x = PI / 2 + 0.1; head.add(b); }
  else if (kind !== 'frog' && kind !== 'moth' && kind !== 'golem' && kind !== 'tortoise' && kind !== 'salamander') head.add(k.ball(kind === 'cat' ? 0.05 : 0.085, kind === 'cat' ? pink : eye, [0, -0.02, kind === 'walrus' ? 0.62 : kind === 'bear' ? 0.63 : 0.56], [1.25, 0.8, 0.6]));
  else head.add(k.geo(new THREE.TorusGeometry(kind === 'frog' ? 0.17 : 0.08, 0.026, 6, 14, PI).rotateZ(PI), eye, [0, kind === 'frog' ? -0.08 : -0.1, kind === 'moth' ? 0.53 : kind === 'golem' ? 0.52 : 0.6]));
  let tail: THREE.Group | null = null;
  const thick = (c: Mat, r: number, to: V3) => k.group([0, -0.26, -0.28], k.sdf(S.limb([0, 0, 0], to, r, r * 0.45), c, [[-0.6, -0.4, -0.8], [0.7, 0.8, 0.3]], 0.045));
  if (kind === 'otter') tail = thick(dark, 0.17, [0.38, 0.02, -0.4]); if (kind === 'cat') tail = thick(fur, 0.09, [0.4, 0.5, -0.2]); if (kind === 'monkey') tail = thick(fur, 0.07, [0.5, 0.42, -0.2]); if (kind === 'salamander') tail = thick(fur, 0.17, [0.5, 0.05, -0.35]);
  if (tail) body.add(tail);
  if (kind === 'tortoise') { const sh = k.mat('#7a6a4a'), sl = k.mat('#a5935f'); body.add(k.ball(0.58, (x, y, z) => (mod(x * 2.6 + (Math.round(y * 2.6) % 2) * 0.5, 1) < 0.16 || mod(y * 2.6, 1) < 0.14 ? sl : z > 5 ? fur : sh), [0, 0.05, -0.24], [1, 1, 0.7])); }
  if (kind === 'moth') { const w1 = k.mat('#c8a88a'), w2 = k.mat('#f2dcc0'), w3 = k.mat('#8a6a7a'); for (const s of [-1, 1]) { const w = k.cookie([[0, 0.2], [0.55 * s, 0.62], [0.78 * s, 0.35], [0.6 * s, 0], [0.66 * s, -0.32], [0.3 * s, -0.42], [0, -0.1]], 0.04, (x, y) => (hypot(abs(x) - 0.54, y - 0.3) < 0.11 ? w3 : hypot(abs(x) - 0.54, y - 0.3) < 0.18 ? w2 : w1), [0, 0.05, -0.26], 0.03); body.add(w); } body.add(k.torus(0.3, 0.13, k.mat('#fff2dc'), [0, 0.3, 0.02]).rotateX(PI / 2)); }
  const foot = (s: number) => k.ball(bird ? 0.15 : 0.16, bird ? beak : dark, [0.19 * s, 0.1, 0.07], [0.95, bird ? 0.45 : 0.75, 1.25]);
  const arm = (s: number) => k.group([0.36 * s * fat, 0.66, 0.05], bird ? k.ball(0.17, fur, [0.06 * s, -0.17, 0], [0.5, 1.5, 0.95]) : k.sdf(S.limb([0, 0, 0], [0.09 * s, -0.24, 0.1], 0.11, 0.12), (_x, y) => (y < -0.2 ? dark : fur), [[-0.4, -0.5, -0.3], [0.4, 0.3, 0.4]], 0.045));
  const arms = [arm(-1), arm(1)], feet = [foot(-1), foot(1)];
  o.wear?.(k, body, head, arms);
  const inner = k.group([0, 0, 0], body, head, ...arms, ...feet), root = k.group([0, 0, 0], inner);
  root.scale.setScalar(o.size ?? 1);
  const pose = (p: Pose) => {
    const s = sin(p.a), c = cos(p.a);
    body.scale.set(1 - s * 0.02, 1 + s * 0.025, 1 - s * 0.02); head.position.set(0, 1.08 + s * 0.03, 0.03); head.rotation.z = c * 0.035; inner.position.y = 0;
    arms.forEach((a, i) => a.rotation.set(0, 0, (i ? 1 : -1) * (0.05 + s * 0.05))); lids.forEach((l) => { l.scale.y = p.frame === 3 ? 0.022 : 0.11 * 1.35; });
    if (tail) tail.rotation.y = s * 0.3;
    if (p.clip === 'joy') { inner.position.y = abs(s) * 0.2; arms.forEach((a, i) => a.rotation.set(-0.2, 0, (i ? 1 : -1) * (2.3 + s * 0.35))); lids.forEach((l) => { l.scale.y = 0.03; }); }
  };
  return { root, pose, body, head, arms, inner };
}

export const LOOKS: Record<Exclude<PersonId, 'flint'>, Folk> = {
  pelle: { kind: 'otter', fur: '#a86a45', belly: '#f7dcb4', dark: '#6b3f35', wear: (k, b, h) => { scarf(k, b, '#e8504a'); const y = k.mat('#ffc83f'), d = k.mat('#e09a2f'); const c = k.group([0, 0.42, -0.02], k.ball(0.47, y, [0, 0, 0], [1, 0.72, 1]), k.tube(0.66, 0.5, 0.07, y, [0, -0.03, -0.04], 26), k.ball(0.06, d, [0, 0.34, 0])); c.rotation.x = -0.2; h.add(c); } },
  ottilie: { kind: 'otter', fur: '#b8a59a', belly: '#fbeedd', dark: '#7a6468', size: 0.96, wear: (k, b, h) => { const w = k.mat('#e8e0e4'), l = k.mat('#8a6fc8'); b.add(k.sdf(S.cut(S.egg(0, 0.02, 0, 0.5, 0.46, 0.45), S.box(0, -0.5, 0, 1, 0.42, 1), 0.04), (x, y) => (mod(x * 4 + y * 4, 1) < 0.2 ? w : l), [[-0.6, -0.3, -0.6], [0.6, 0.6, 0.6]], 0.04)); h.add(k.ball(0.24, w, [0, 0.66, -0.12]), k.ball(0.5, w, [0, 0.3, -0.14], [1.08, 0.72, 0.86]), k.ball(0.07, k.mat('#ffd84f'), [0.2, 0.62, 0.05])); glasses(k, h, '#ffd84f'); } },
  walburga: { kind: 'walrus', fur: '#a5766a', belly: '#e2bfa5', dark: '#7a5050', size: 1.08, lashes: true, wear: (k, b, h) => { const n = k.mat('#2f4a78'), w = k.mat('#fff8ea'), g = k.mat('#ffd04a'); h.add(k.tube(0.4, 0.44, 0.2, (_x, y) => (y < 0.07 ? g : w), [0, 0.46, -0.04], 24), k.ball(0.44, w, [0, 0.66, -0.04], [1.05, 0.34, 1.05]), k.ball(0.34, n, [0, 0.46, 0.32], [1, 0.14, 0.72]), k.ball(0.07, g, [0, 0.6, 0.4])); b.add(k.sdf(S.cut(S.egg(0, 0.02, 0, 0.56, 0.46, 0.5), S.box(0, -0.62, 0, 1, 0.42, 1), 0.04), (x, _y, z) => (z > 0.25 && abs(x) < 0.05 ? g : n), [[-0.7, -0.4, -0.6], [0.7, 0.6, 0.6]], 0.045)); } },
  kropf: { kind: 'pelican', fur: '#fffaf0', belly: '#ffffff', wear: (k, b, h) => { const r = k.mat('#c0405a'), g = k.mat('#ffd04a'); b.add(k.ball(0.12, r, [-0.13, 0.3, 0.36], [1.1, 0.8, 0.5]), k.ball(0.12, r, [0.13, 0.3, 0.36], [1.1, 0.8, 0.5]), k.ball(0.06, g, [0, 0.3, 0.42])); h.add(k.tube(0.34, 0.34, 0.26, (_x, y) => (y < 0.08 ? g : r), [0, 0.48, -0.06], 22)); } },
  miez: { kind: 'cat', fur: '#f2b98a', belly: '#fff4e4', dark: '#c9825a', lashes: true, wear: (k, b, h) => { const w = k.mat('#fffaf0'), bl = k.mat('#7fb0d8'); b.add(k.sdf(S.cut(S.egg(0, -0.07, 0.03, 0.47, 0.45, 0.43), S.box(0, 0, -0.42, 1, 1, 0.52)), w, [[-0.6, -0.6, -0.1], [0.6, 0.6, 0.6]], 0.04)); h.add(k.ball(0.52, bl, [0, 0.28, -0.12], [1.12, 0.78, 0.9]), k.ball(0.09, w, [0.24, 0.6, 0.2])); } },
  methusa: { kind: 'tortoise', fur: '#8fae7a', belly: '#dfe8b8', dark: '#64805a', wear: (k, b, h) => { const w = k.mat('#f4f0ea'); h.add(k.ball(0.17, w, [-0.12, -0.32, 0.46], [0.9, 1.5, 0.6]), k.ball(0.17, w, [0.12, -0.32, 0.46], [0.9, 1.5, 0.6]), k.ball(0.1, w, [-0.27, 0.27, 0.46], [1.4, 0.5, 0.5]), k.ball(0.1, w, [0.27, 0.27, 0.46], [1.4, 0.5, 0.5])); void b; } },
  kiki: { kind: 'parrot', fur: '#3fc09a', belly: '#ffe07a', wear: (k, _b, h) => { const d = k.mat('#4a4a78'), p = k.mat('#ff6f8f'); h.add(k.geo(new THREE.TorusGeometry(0.62, 0.05, 8, 30, PI), d, [0, 0.12, 0])); for (const s of [-1, 1]) h.add(k.ball(0.18, p, [0.62 * s, 0.08, 0.02], [0.6, 1.1, 1])); h.add(k.sdf(S.limb([0.62, -0.02, 0.1], [0.3, -0.24, 0.62], 0.028), d, [[0.1, -0.4, 0], [0.8, 0.1, 0.8]], 0.028), k.ball(0.07, d, [0.27, -0.25, 0.66])); } },
  mango: { kind: 'monkey', fur: '#8a5a48', belly: '#f6cfa0', dark: '#6b4038', wear: (k, b, h) => { const w = k.mat('#fffaf0'), o = k.mat('#ff9a3c'); h.add(k.tube(0.32, 0.36, 0.22, w, [0, 0.46, 0], 20), k.ball(0.25, w, [-0.2, 0.78, 0.02]), k.ball(0.25, w, [0.2, 0.78, 0.02]), k.ball(0.27, w, [0, 0.85, 0])); b.add(k.torus(0.33, 0.1, o, [0, 0.28, 0.04]).rotateX(PI / 2)); } },
  unke: { kind: 'frog', fur: '#6f8f6a', belly: '#e2dca0', dark: '#4f6a52', wear: (k, b, h) => { const c = k.mat('#5a4a78'), l = k.mat(['#e88a2a', '#ffb347', '#ffd76e', '#fff0a8', '#ffffff'], { glow: 1 }); b.add(k.sdf(S.cut(S.egg(0, 0.04, -0.02, 0.52, 0.48, 0.48), S.box(0, -0.66, 0.1, 1, 0.42, 1), 0.04), c, [[-0.7, -0.5, -0.6], [0.7, 0.6, 0.6]], 0.045), k.ball(0.07, l, [0, 0.3, 0.46])); void h; } },
  motte: { kind: 'moth', fur: '#d8b89a', belly: '#f6e6d0', dark: '#7a5a5a', wear: (k, b, h) => { glasses(k, h, '#5a4a78', 0.09, 0.56); b.add(k.box(0.42, 0.3, 0.14, k.mat('#c0405a'), [0, -0.05, 0.42]), k.box(0.36, 0.24, 0.17, k.mat('#fff8ea'), [0.03, -0.05, 0.42])); } },
  frosta: { kind: 'penguin', fur: '#3f4a72', belly: '#ffffff', lashes: true, wear: (k, b, h) => { scarf(k, b, '#ff8fb0'); const w = k.mat('#ffe0ea'), c = k.mat('#e8a86a'); h.add(k.group([0.1, 0.52, 0], k.tube(0.02, 0.17, 0.3, c, [0, 0, 0], 12), k.ball(0.2, w, [0, 0.36, 0]), k.ball(0.06, k.mat('#e8435a'), [0.02, 0.56, 0]))); } },
  knut: { kind: 'bear', fur: '#f2f4fa', belly: '#ffffff', dark: '#c8d0e4', size: 1.06, wear: (k, b, h) => { const g = k.mat('#4f8a72'), d = k.mat('#3a3f66'); b.add(k.sdf(S.cut(S.egg(0, 0, 0, 0.57, 0.5, 0.5), S.box(0, -0.66, 0, 1, 0.4, 1), 0.04), (_x, y) => (mod(y * 5, 1) < 0.3 ? k.mats[2] : g), [[-0.7, -0.4, -0.6], [0.7, 0.6, 0.6]], 0.045)); h.add(k.geo(new THREE.TorusGeometry(0.62, 0.05, 8, 30, PI), d, [0, 0.12, 0]), k.ball(0.18, d, [0.63, 0.06, 0.02], [0.6, 1.1, 1]), k.ball(0.18, d, [-0.63, 0.06, 0.02], [0.6, 1.1, 1])); } },
  funk: { kind: 'salamander', fur: '#e8583a', belly: '#ffd98a', dark: '#a8342f', wear: (k, b, h) => { const l = k.mat('#7a5a4a'), g = k.mat('#ffd04a'), gl = k.mat('#7fd0e8', { flat: true }); b.add(k.sdf(S.cut(S.egg(0, -0.07, 0.03, 0.47, 0.45, 0.43), S.box(0, 0, -0.42, 1, 1, 0.52)), l, [[-0.6, -0.6, -0.1], [0.6, 0.6, 0.6]], 0.04)); for (const s of [-1, 1]) h.add(k.ball(0.17, gl, [0.21 * s, 0.42, 0.32], [1, 1, 0.5]), k.torus(0.17, 0.05, g, [0.21 * s, 0.42, 0.37])); h.add(k.geo(new THREE.TorusGeometry(0.55, 0.05, 8, 30).rotateX(PI / 2), l, [0, 0.38, -0.02])); for (const [x, y] of [[-0.4, 0.2], [0.44, 0.24], [0.02, 0.6]]) h.add(k.ball(0.09, g, [x, y, 0.3 - y * 0.4], [1, 1, 0.5])); } },
  basalt: { kind: 'golem', fur: '#6f6474', belly: '#857888', dark: '#524858', size: 1.12, wear: (k, b, h) => { const c = k.mat('#ff7a8f'), w = k.mat('#ffffff'), wh = k.mat('#ffd04a'); h.add(k.ball(0.6, (x) => (abs(x) < 0.12 ? w : c), [0, 0.22, -0.03], [1.06, 0.76, 1])); b.add(k.torus(0.3, 0.035, c, [0, 0.3, 0.08]).rotateX(PI / 2 - 0.3), k.ball(0.09, wh, [0, 0.12, 0.44])); for (let i = 0; i < 6; i++) h.add(k.ball(0.07, k.mat('#6fa05a'), [-0.5 + i * 0.05, -0.2 - i * 0.03, 0.2 + i * 0.02])); } },
};
/** A hermit crab in a teacup, which is why he is no `folk`. */
function flint(k: Kit) {
  const c = k.mat('#e87a5a'), w = k.mat('#fffaf0'), bl = k.mat('#5a8fd0'), g = k.mat('#ffd04a'), eye = k.mat('#2b1d33', { flat: true, weight: 4, soft: true }), shine = k.mat('#ffffff', { flat: true, weight: 9, soft: true }), pink = k.mat('#ff9a9a', { weight: 1.5, soft: true }), st = k.mat('#a8b4c8'), root = k.group();
  const cup = k.group([0, 0.86, -0.12], k.lathe([[0.3, 0], [0.62, 0.18], [0.7, 0.62], [0.66, 0.64]], (_x, y) => (y > 0.36 && y < 0.5 ? bl : y > 0.6 ? g : w)), k.geo(new THREE.TorusGeometry(0.22, 0.06, 8, 18), w, [0.78, 0.36, 0])); cup.rotation.z = 0.16;
  root.add(cup, k.sdf(S.egg(0, 0.52, 0.12, 0.52, 0.42, 0.44), c, [[-0.7, 0, -0.5], [0.7, 1.1, 0.7]], 0.045));
  const eyes = [-1, 1].map((s) => { const e = k.group([0.2 * s, 0.86, 0.44], k.tube(0.05, 0.045, 0.2, c, [0, -0.1, 0], 10), k.ball(0.13, k.mat('#fffaf0', { flat: true, soft: true }), [0, 0.16, 0]), k.ball(0.08, eye, [0, 0.16, 0.1], [0.95, 1.25, 0.5]), k.ball(0.03, shine, [0.03, 0.22, 0.14])); root.add(e, k.ball(0.09, pink, [0.32 * s, 0.52, 0.5], [1, 0.6, 0.5])); return e; });
  root.add(k.geo(new THREE.TorusGeometry(0.09, 0.028, 6, 14, PI).rotateZ(PI), eye, [0, 0.52, 0.57]));
  for (const s of [-1, 1]) for (const i of [0, 1]) root.add(k.sdf(S.melt(0.03, S.limb([0.36 * s, 0.36, 0.2 - i * 0.3], [0.62 * s, 0.4, 0.24 - i * 0.3], 0.08), S.limb([0.62 * s, 0.4, 0.24 - i * 0.3], [0.7 * s, 0.05, 0.26 - i * 0.3], 0.08, 0.04)), c, [[-0.9, -0.05, -0.4], [0.9, 0.6, 0.5]], 0.045));
  const claws = [-1, 1].map((s) => { const q = k.group([0.46 * s, 0.6, 0.36], k.sdf(S.cut(S.melt(0.05, S.limb([0, 0, 0], [0.16 * s, 0.16, 0.05], 0.09), S.egg(0.24 * s, 0.34, 0.06, 0.18, 0.22, 0.13)), S.limb([0.24 * s, 0.42, 0.06], [0.27 * s, 0.75, 0.06], 0.02, 0.1), 0.02), c, [[-0.55, -0.15, -0.2], [0.55, 0.7, 0.3]], 0.04)); root.add(q); return q; });
  claws[1].add(k.group([0.26, 0.66, 0.08], k.box(0.08, 0.36, 0.07, st, [0, 0, 0]), k.torus(0.11, 0.05, st, [0, 0.22, 0])));
  return { root, pose(p: Pose) { const s = sin(p.a); claws.forEach((c2, i) => { c2.rotation.z = (i ? -1 : 1) * s * 0.12; }); eyes.forEach((e, i) => { e.rotation.z = sin(p.a + i) * 0.1; }); cup.rotation.z = 0.16 + s * 0.03; root.position.y = p.clip === 'joy' ? abs(s) * 0.2 : 0; } };
}

const out: SheetDef[] = [];
for (const id of [...Object.keys(LOOKS), 'flint'] as PersonId[]) {
  const build = (k: Kit) => (id === 'flint' ? flint(k) : folk(k, LOOKS[id]));
  out.push(sheet({ name: `p-${id}`, scale: 12.5, canvas: 48, pitch: 24, centerY: 0.9, clips: { idle: { frames: 4, fps: 3 } }, build }));
  out.push(sheet({ name: `b-${id}`, scale: 34, canvas: [84, 92], pitch: 10, centerY: 0.98, dirs: [18], clips: { idle: { frames: 4, fps: 3 } }, build }));
}
export default out;
