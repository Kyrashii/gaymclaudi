import { S, THREE, type Kit, type Mat, type Pose, type Rig } from '@sprites';
import type { HatId, MemberId } from '../data';

export type V3 = [number, number, number];
const { sin, cos, PI, abs, max } = Math;

export const LANE = ['#7fd96b', '#ffb84d', '#ff8fc0', '#6fc3ff'] as const;

const box = (r: number, y0: number, y1: number): [V3, V3] => [[-r, y0, -r], [r, y1, r]];
const eyes = (k: Kit, x: number, y: number, z: number, r = 0.115) => {
  const dark = k.mat('#2b1d33', { flat: true, weight: 4, soft: true }), white = k.mat('#ffffff', { flat: true, weight: 7, soft: true }), lids: THREE.Mesh[] = [], g = k.group();
  for (const s of [-1, 1]) { const e = k.ball(r, dark, [x * s, y, z], [0.95, 1.4, 0.5]); lids.push(e); g.add(e, k.ball(r * 0.36, white, [x * s - r * 0.3, y + r * 0.62, z + r * 0.5])); }
  return { g, lids, blink(on: boolean) { lids.forEach((l) => { l.scale.y = on ? 0.03 : r * 1.4; }); } };
};
const blush = (k: Kit, x: number, y: number, z: number, color = '#ff8fa3') => { const m = k.mat(color, { weight: 1.6, soft: true }); return k.group([0, 0, 0], ...[-1, 1].map((s) => k.ball(0.1, m, [x * s, y, z], [1.15, 0.65, 0.5]))); };

/* ------------------------------------------------ the band */

interface Body { root: THREE.Group; inner: THREE.Group; body: THREE.Group; head: THREE.Group; arms: THREE.Group[]; feet: THREE.Group[]; blink(on: boolean): void; extra?(p: Pose, power: number): void; hatAt: V3; hatSize: number; hold: number }

function base(k: Kit, coat: string, boots: string, skin: string, o: { round?: number; belt?: string; hands?: string } = {}) {
  const r = o.round ?? 1, c = k.mat(coat), trim = k.mat(o.belt ?? '#fff3d6', { weight: 1.5 }), boot = k.mat(boots), sole = k.mat('#4a3350'), hand = k.mat(o.hands ?? skin), button = k.mat('#4a3350', { flat: true, weight: 3 });
  const body = k.group([0, 0.72, 0], k.sdf(S.melt(0.18, S.egg(0, 0, 0, 0.44 * r, 0.46, 0.38 * r), S.egg(0, -0.26, 0, 0.52 * r, 0.24, 0.45 * r)), (_x, y) => (y < -0.36 ? trim : c), box(0.8, -0.7, 0.7), 0.04), k.ball(0.05, button, [0, 0.12, 0.4]), k.ball(0.05, button, [0, -0.08, 0.44]));
  const feet = [-1, 1].map((s) => k.group([0.21 * s, 0.16, 0.03], k.sdf(S.melt(0.08, S.limb([0, 0.2, -0.02], [0, 0, 0], 0.16, 0.16), S.egg(0, -0.03, 0.12, 0.17, 0.13, 0.22)), (_x, y) => (y < -0.1 ? sole : y > 0.2 ? trim : boot), box(0.45, -0.3, 0.45), 0.04)));
  const arms = [-1, 1].map((s) => k.group([0.4 * s * r, 0.94, 0.02], k.sdf(S.limb([0, 0, 0], [0.12 * s, -0.27, 0.1], 0.13, 0.14), (_x, y) => (y < -0.26 ? hand : c), box(0.5, -0.55, 0.3), 0.04)));
  const head = k.group([0, 1.5, 0.02]), inner = k.group([0, 0, 0], body, head, ...feet, ...arms), root = k.group([0, 0, 0], inner);
  return { root, inner, body, head, arms, feet };
}

const MAKERS: Record<MemberId, (k: Kit) => Body> = {
  frosch(k) {
    const b = base(k, '#f2c53d', '#e2574c', '#7ccb62', { round: 1.05 }), skin = k.mat('#7ccb62'), belly = k.mat('#e9f7b8'), white = k.mat('#ffffff', { weight: 1.4 }), dark = k.mat('#2b1d33', { flat: true, weight: 4, soft: true });
    b.head.add(k.sdf(S.melt(0.16, S.egg(0, 0, 0, 0.68, 0.45, 0.52), S.ball(0.36, 0.36, 0.1, 0.23), S.ball(-0.36, 0.36, 0.1, 0.23)), (_x, y, z) => (y < -0.1 && z > 0.05 ? belly : skin), box(0.95, -0.7, 0.8), 0.04));
    const balls = [-1, 1].map((s) => k.ball(0.17, white, [0.36 * s, 0.4, 0.22])), pupils = [-1, 1].map((s) => k.ball(0.1, dark, [0.35 * s, 0.41, 0.38], [0.95, 1.25, 0.5])), lids = [-1, 1].map((s) => k.ball(0.21, skin, [0.36 * s, 0.41, 0.19]));
    b.head.add(...balls, ...pupils, ...lids, blush(k, 0.48, -0.08, 0.36), k.ball(0.03, dark, [0.07, 0.06, 0.51]), k.ball(0.03, dark, [-0.07, 0.06, 0.51]));
    // Tuba: hugs the frog, bell above its shoulder.
    const brass = k.mat('#f0b93f'), deep = k.mat('#a8683a'), t = k.group([0.1, 0.72, 0.42], k.torus(0.3, 0.1, brass), k.torus(0.16, 0.07, brass, [0, -0.02, 0.06]));
    const bell = k.lathe([[0.09, -0.5], [0.1, 0], [0.13, 0.3], [0.24, 0.52], [0.42, 0.62], [0.36, 0.6], [0.12, 0.35], [0.02, 0.3]], (x, y, z) => (Math.hypot(x, z) < 0.3 && y > 0.4 ? deep : brass), [0.34, 0.5, -0.06]); bell.rotation.set(0.35, 0, -0.42); t.add(bell);
    b.inner.add(t);
    return { ...b, hatAt: [0, 0.42, -0.06], hatSize: 0.86, hold: 0.6, blink: (on) => lids.forEach((l) => { l.visible = on; }), extra: (p, power) => { bell.scale.setScalar(1 + power * 0.16); t.rotation.z = sin(p.a) * 0.05; } };
  },
  otter(k) {
    const b = base(k, '#4f9fd0', '#f0b93f', '#a9785a'), fur = k.mat('#a9785a'), light = k.mat('#f2dcb8'), dark = k.mat('#6d4a3e'), e = eyes(k, 0.27, 0.08, 0.47);
    b.head.add(k.sdf(S.melt(0.14, S.egg(0, 0.05, 0, 0.6, 0.5, 0.52), S.egg(0, -0.13, 0.3, 0.34, 0.2, 0.26)), (_x, y, z) => (y < 0 && z > 0.12 ? light : fur), box(0.9, -0.7, 0.8), 0.04), e.g, k.ball(0.1, k.mat('#3a2440', { flat: true, weight: 3 }), [0, 0, 0.56], [1.25, 0.8, 0.7]), blush(k, 0.42, -0.12, 0.36));
    for (const s of [-1, 1]) b.head.add(k.ball(0.15, fur, [0.45 * s, 0.38, -0.02]), k.ball(0.08, k.mat('#e59a94'), [0.45 * s, 0.38, 0.1]));
    const tail = k.group([0, 0.42, -0.35], k.sdf(S.limb([0, 0, 0], [0.55, 0.12, -0.12], 0.17, 0.08), dark, box(0.9, -0.4, 0.5), 0.05)); b.inner.add(tail);
    const red = k.mat('#e2574c'), cream = k.mat('#fff3d6'), fold = k.mat('#c98a8f'), gold = k.mat('#ffd35e', { weight: 2 });
    const left = k.group([-0.3, 0, 0], k.box(0.24, 0.52, 0.32, red), k.box(0.1, 0.4, 0.05, cream, [-0.02, 0, 0.17]), k.ball(0.04, gold, [0.07, 0.18, 0.17])), right = k.group([0.3, 0, 0], k.box(0.24, 0.52, 0.32, red), ...[0.16, 0.04, -0.08, -0.2].map((y) => k.ball(0.04, cream, [0.02, y, 0.17])));
    const folds = Array.from({ length: 5 }, (_, i) => k.box(0.05, 0.46 - (i % 2) * 0.07, 0.28 - (i % 2) * 0.05, i % 2 ? fold : cream)), acc = k.group([0, 0.72, 0.5], left, right, ...folds);
    b.inner.add(acc);
    return { ...b, hatAt: [0, 0.4, -0.04], hatSize: 0.95, hold: 0.9, blink: e.blink, extra: (p, power) => { const w = 0.3 + power * 0.17 + sin(p.a) * 0.03; left.position.x = -w; right.position.x = w; left.rotation.z = power * 0.25; right.rotation.z = -power * 0.25; folds.forEach((f, i) => { const u = (i - 2) / 2; f.position.set(u * (w - 0.12), power * 0.05 * (1 - u * u), 0); f.rotation.z = -u * power * 0.22; }); b.arms[0].position.x = -0.4 - power * 0.12; b.arms[1].position.x = 0.4 + power * 0.12; } };
  },
  axolotl(k) {
    const b = base(k, '#9b7be0', '#5fb7b0', '#ffb3cc'), skin = k.mat('#ffb3cc'), light = k.mat('#ffe3ea'), gill = k.mat('#f0588f'), e = eyes(k, 0.4, 0.04, 0.38, 0.1);
    b.head.add(k.sdf(S.melt(0.12, S.egg(0, 0, 0, 0.68, 0.46, 0.5), S.egg(0, -0.1, 0.2, 0.5, 0.28, 0.32)), (_x, y, z) => (y < -0.12 && z > 0.1 ? light : skin), box(0.95, -0.7, 0.7), 0.04), e.g, blush(k, 0.46, -0.14, 0.36, '#ff7fa3'));
    const mouth = k.mat('#c24a78', { flat: true, weight: 3 }); for (let i = -2; i <= 2; i++) b.head.add(k.ball(0.032, mouth, [i * 0.055, -0.1 + i * i * 0.012, 0.52]));
    const fans: THREE.Group[] = [];
    for (const s of [-1, 1]) [0.62, 0.12, -0.36].forEach((a, i) => {
      const f = k.group([0.56 * s, 0.16 - i * 0.13, -0.08], k.sdf(S.limb([0, 0, 0], [0.4 * cos(a) * s, 0.4 * sin(a) + 0.06, 0], 0.075, 0.045), gill, box(0.7, -0.5, 0.6), 0.035));
      for (const t of [0.5, 0.75, 1]) f.add(k.ball(0.075, gill, [0.4 * cos(a) * s * t, 0.4 * sin(a) * t + 0.12, 0]), k.ball(0.06, gill, [0.4 * cos(a) * s * t, 0.4 * sin(a) * t - 0.03, 0.02]));
      fans.push(f); b.head.add(f);
    });
    const frame = k.mat('#8a5648'), bars = ['#ff7d7d', '#ffd35e', '#7fd98a', '#6fc3ff'].map((c) => k.mat(c, { weight: 1.6 })), g = k.group([0, 0.72, 0.62]);
    g.add(k.box(1, 0.08, 0.3, frame, [0, -0.06, 0]), ...bars.map((m, i) => k.box(0.17, 0.08, 0.42 - i * 0.05, m, [-0.34 + i * 0.227, 0.02, 0]))); g.rotation.x = 0.55; b.inner.add(g);
    const stick = k.mat('#fff3d6'), knob = k.mat('#f0588f', { weight: 1.5 });
    b.arms.forEach((a, i) => { const s = i ? 1 : -1, m = k.group([0.12 * s, -0.27, 0.12]); const rod = k.tube(0.03, 0.03, 0.42, stick, [0, 0, 0], 9); rod.rotation.x = 1.25; m.add(rod, k.ball(0.085, knob, [0, 0.13, 0.42])); a.add(m); });
    return { ...b, hatAt: [0, 0.38, -0.04], hatSize: 0.95, hold: 0.3, blink: e.blink, extra: (p, power) => { fans.forEach((f, i) => { f.rotation.z = (i < 3 ? 1 : -1) * (sin(p.a + i) * 0.12 - power * 0.35); }); } };
  },
  ente(k) {
    const b = base(k, '#5d72c9', '#7fd96b', '#fff6e6', { round: 1.06, hands: '#fff6e6' }), white = k.mat('#fff6e6'), beak = k.mat('#ff9f3f', { weight: 1.5 }), e = eyes(k, 0.27, 0.12, 0.43);
    b.head.add(k.sdf(S.melt(0.1, S.ball(0, 0.04, 0, 0.52), S.limb([0, 0.5, -0.02], [0.05, 0.72, -0.14], 0.09, 0.03), S.limb([0, 0.5, 0], [-0.08, 0.66, -0.02], 0.08, 0.03)), white, box(0.85, -0.7, 0.95), 0.04), e.g, blush(k, 0.38, -0.08, 0.36));
    const upper = k.ball(0.22, beak, [0, -0.06, 0.52], [1.1, 0.4, 0.9]), lower = k.ball(0.18, beak, [0, -0.12, 0.48], [1, 0.35, 0.85]); b.head.add(upper, lower);
    const brass = k.mat('#ffd35e'), deep = k.mat('#b9743c'), t = k.group([0, 1.32, 0.66]);
    const pipe = k.tube(0.05, 0.05, 0.5, brass, [0, 0, 0], 12); pipe.rotation.x = PI / 2; const loop = k.torus(0.13, 0.045, brass, [0, -0.1, 0.22]); loop.rotation.y = PI / 2;
    const bell = k.lathe([[0.05, 0], [0.08, 0.15], [0.17, 0.28], [0.29, 0.34], [0.25, 0.33], [0.07, 0.2], [0.02, 0.18]], (x, y, z) => (Math.hypot(x, z) < 0.19 && y > 0.17 ? deep : brass), [0, 0, 0.44]); bell.rotation.x = PI / 2; t.add(pipe, loop, bell); b.inner.add(t);
    const tail = k.sdf(S.limb([0, 0, 0], [0, 0.22, -0.24], 0.18, 0.05), white, box(0.5, -0.3, 0.5), 0.05, [0, 0.55, -0.4]); b.inner.add(tail);
    return { ...b, hatAt: [0, 0.46, -0.04], hatSize: 0.86, hold: 1.5, blink: e.blink, extra: (p, power) => { t.position.y = 1.36 + power * 0.1; t.rotation.x = -0.15 - power * 0.32; t.rotation.y = 0.55; bell.scale.setScalar(1 + power * 0.2); lower.position.y = -0.12 - power * 0.05; } };
  },
};

export function member(k: Kit, id: MemberId): Rig & Body {
  const b = MAKERS[id](k), rest = b.arms.map((a) => a.position.clone());
  const pose = (p: Pose) => {
    const { a, clip, frame } = p, s = sin(a), c = cos(a);
    b.inner.position.set(0, 0, 0); b.inner.rotation.set(0, 0, 0); b.inner.scale.set(1, 1, 1); b.body.rotation.set(0, 0, 0); b.head.position.set(0, 1.5, 0.02); b.head.rotation.set(0, 0, 0); b.blink(false);
    b.arms.forEach((x, i) => { x.position.copy(rest[i]); x.rotation.set(-b.hold, 0, (i ? -1 : 1) * 0.15); }); b.feet.forEach((f, i) => { f.position.set(0.21 * (i ? 1 : -1), 0.16, 0.03); f.rotation.x = 0; });
    let power = 0;
    if (clip === 'idle') { b.inner.scale.set(1 - s * 0.015, 1 + s * 0.02, 1); b.head.rotation.z = c * 0.05; b.head.position.y = 1.5 + s * 0.03; b.feet[1].rotation.x = -max(0, s) * 0.5; b.blink(frame === 3); }
    if (clip === 'play') { const u = [1, 0.8, 0.4, 0.1][frame]; power = u; b.inner.position.y = [0.1, 0.16, 0.06, 0][frame]; b.inner.scale.set(1 + (frame === 3 ? 0.03 : -0.03 * u), 1 + (frame === 3 ? -0.03 : 0.05 * u), 1); b.head.rotation.x = -0.18 * u; b.head.position.y = 1.5 + 0.05 * u; b.blink(frame < 3); if (id === 'axolotl') b.arms.forEach((x, i) => { x.rotation.x = (i === 0 ? [-0.1, -0.3, -0.9, -0.6] : [-1, -0.8, -0.2, -0.4])[frame] - 0.2; }); }
    if (clip === 'long') { power = 0.85 + s * 0.15; b.inner.rotation.z = s * 0.07; b.head.rotation.z = -s * 0.1; b.head.rotation.x = -0.12; b.blink(true); if (id === 'axolotl') b.arms.forEach((x, i) => { x.rotation.x = -0.35 + (i ? s : -s) * 0.4; }); }
    if (clip === 'sad') { b.inner.scale.set(1.03, 0.95, 1); b.head.rotation.x = 0.28; b.head.rotation.z = s * 0.1; b.head.position.y = 1.42; }
    if (clip === 'cheer') { b.inner.position.y = abs(s) * 0.3; b.inner.scale.set(1 - abs(s) * 0.05, 1 + abs(s) * 0.07, 1); b.arms.forEach((x, i) => { x.rotation.set(-0.2, 0, (i ? 1 : -1) * (2.3 + s * 0.35)); }); b.head.rotation.z = s * 0.12; b.blink(true); b.feet.forEach((f, i) => { f.rotation.x = (i ? 1 : -1) * s * 0.4; }); }
    b.extra?.(p, power);
  };
  return { ...b, pose };
}

/* ------------------------------------------------ hats, built around the top of a head with radius 0.6 */
export const HAT: Record<HatId, (k: Kit) => THREE.Object3D> = {
  suedwester: (k) => { const y = k.mat('#ffd23f'), d = k.mat('#d99a2b'); return k.group([0, 0, 0], k.sdf(S.melt(0.08, S.egg(0, 0.06, 0, 0.46, 0.34, 0.46), S.egg(0, -0.02, -0.12, 0.72, 0.07, 0.72)), (_x, h) => (h > 0.02 && h < 0.09 ? d : y), box(1, -0.3, 0.6), 0.04)); },
  blume: (k) => { const p = k.mat('#ffd9ea'), q = k.mat('#ff9fc4'), y = k.mat('#ffd35e', { weight: 2 }), leaf = k.mat('#4f9f5b'), g = k.group([0.16, 0.06, 0.08], k.ball(0.42, leaf, [0, -0.06, 0], [1, 0.14, 0.9])); for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2; g.add(k.ball(0.15, i % 2 ? p : q, [cos(a) * 0.2, 0.08, sin(a) * 0.2], [0.8, 0.9, 0.8])); } g.add(k.ball(0.13, y, [0, 0.17, 0.02])); g.rotation.z = -0.25; return g; },
  krone: (k) => { const y = k.mat('#ffd23f'), r = k.mat('#e2574c', { weight: 2 }), b = k.mat('#6fc3ff', { weight: 2 }), g = k.group([0, 0.02, 0], k.tube(0.36, 0.42, 0.22, y, [0, 0, 0], 20)); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + 0.52; g.add(k.tube(0.12, 0.02, 0.26, y, [cos(a) * 0.37, 0.18, sin(a) * 0.37], 9), k.ball(0.07, i % 2 ? r : b, [cos(a) * 0.4, 0.46, sin(a) * 0.4])); } g.add(k.ball(0.08, r, [0, 0.1, 0.42])); return g; },
  zylinder: (k) => { const d = k.mat('#4a3f6b'), r = k.mat('#e2574c', { weight: 1.5 }); const g = k.group([0, 0, 0], k.tube(0.62, 0.6, 0.07, d, [0, 0, 0], 28), k.tube(0.36, 0.42, 0.56, (_x, y) => (y < 0.16 ? r : d), [0, 0.04, 0], 24)); g.rotation.z = -0.12; return g; },
  pilz: (k) => { const r = k.mat('#e2473f'), w = k.mat('#fff6e6', { weight: 1.6 }); const cap = k.sdf(S.cut(S.egg(0, 0, 0, 0.62, 0.46, 0.6), S.box(0, -0.5, 0, 1, 0.5, 1)), (x, y, z) => ([[0.1, 0.2, 0.52], [-0.32, 0.24, 0.32], [0.36, 0.3, 0.2], [-0.02, 0.46, 0.1], [0.5, 0.08, 0.24], [-0.52, 0.1, 0.06]].some(([a, b, c]) => Math.hypot(x - a, y - b, z - c) < 0.13) ? w : y < 0.03 ? w : r), box(0.8, -0.2, 0.65), 0.035); return k.group([0, 0, 0], cap); },
  muetze: (k) => { const a = k.mat('#e2574c'), w = k.mat('#fff6e6'), g = k.group([0, -0.06, 0], k.ball(0.5, (_x, y) => (sin(y * 18) > 0.3 ? w : a), [0, 0.08, 0], [1, 0.8, 1]), k.tube(0.54, 0.52, 0.16, w, [0, 0, 0], 24), k.ball(0.17, w, [0, 0.54, 0])); return g; },
  pirat: (k) => { const d = k.mat('#3f3658'), g2 = k.mat('#ffd35e', { weight: 1.6 }), w = k.mat('#fff6e6', { flat: true, weight: 3 }); const f = (x: number, y: number) => Math.hypot(x * 0.8, (y + 0.32) * 1.05) - 0.6; return k.group([0, 0, 0], k.sdf(S.melt(0.05, S.egg(0, 0.02, 0, 0.44, 0.3, 0.42), (x, y, z) => Math.max(f(x, y), abs(z - 0.3) - 0.06, -y - 0.02)), (x, y, z) => (z > 0.2 && f(x, y) > -0.06 ? g2 : d), box(0.95, -0.2, 0.6), 0.035), k.ball(0.09, w, [0, 0.14, 0.4]), k.ball(0.05, w, [0, 0.05, 0.4])); },
  kochtopf: (k) => { const m = k.mat('#9fb0c4'), d = k.mat('#5d6a86'), b = k.mat('#4a3350'); const h = k.tube(0.05, 0.05, 0.5, b, [0.42, 0.2, 0], 10); h.rotation.z = -PI / 2; const g = k.group([0, -0.04, 0], k.tube(0.46, 0.44, 0.4, (_x, y) => (y < 0.07 ? d : m), [0, 0, 0], 26), k.tube(0.4, 0.38, 0.03, d, [0, 0.4, 0], 24), h); g.rotation.z = 0.14; return g; },
  schleife: (k) => { const r = k.mat('#ff6f91'), d = k.mat('#d8436d', { weight: 1.5 }); return k.group([0.22, 0.08, 0.16], ...[-1, 1].map((s) => { const e = k.ball(0.22, r, [0.21 * s, 0.05, 0], [1.1, 0.85, 0.5]); e.rotation.z = 0.3 * s; return e; }), k.ball(0.11, d, [0, 0.02, 0.06])); },
  stern: (k) => { const y = k.mat(['#e08a2b', '#ffb93f', '#ffd95e', '#fff0a0', '#ffffff'], { glow: 0.7 }), g = k.group([0, 0, 0]); const pts = (r: number): [number, number][] => Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + (i * PI) / 5, q = i % 2 ? r * 0.5 : r; return [cos(a) * q, sin(a) * q]; }); const rod = k.mat('#6d5a8a'); for (const s of [-1, 1]) { const t = k.tube(0.025, 0.025, 0.4, rod, [0.2 * s, 0, 0], 8); t.rotation.z = -0.3 * s; g.add(t, k.cookie(pts(0.19), 0.08, y, [0.34 * s, 0.46, 0])); } return g; },
};
export const heart = (r: number): [number, number][] => Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * PI * 2; return [(r * 16 * sin(a) ** 3) / 16, (r * (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a))) / 16]; });
export { eyes, blush, box };
export type { Mat };
