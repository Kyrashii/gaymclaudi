import { S, star, type Kit, type Pose, type Rig, type THREE } from '@sprites';
import { calf, cat, moonShape } from './calf';

const { sin, cos, PI, abs, hypot } = Math;
type P3 = [number, number, number];
const box = (r: number, h: number, low = -0.12): [P3, P3] => [[-r, low, -r], [r, h, r]];

const gold = (k: Kit, glow = 0.4) => k.mat(['#d98a2b', '#f3b23f', '#ffd566', '#ffeaa0', '#ffffff'], { glow, weight: 1.5 });

/** Furniture of the moon garden. Every piece moves a little. */
export const FURNITURE: Record<string, (k: Kit) => Rig> = {
  laterne(k) {
    const wood = k.mat('#7a5fa0'), foot = k.mat('#a79dc9'), glow = k.mat('#ffe27a', { glow: 1, flat: true, weight: 1.6 }), pane = gold(k, 0.7), lamp = k.group([0.24, 1.13, 0]);
    lamp.add(k.cookie(star(5, 0.27, 0.14), 0.14, pane), k.cookie(star(5, 0.15, 0.08), 0.2, glow));
    return { root: k.group([0, 0, 0], k.sdf(S.egg(0, 0.02, 0, 0.24, 0.11, 0.22), foot, box(0.35, 0.25)), k.sdf(S.melt(0.03, S.limb([0, 0, 0], [0, 1.35, 0], 0.06), S.limb([0, 1.35, 0], [0.12, 1.52, 0], 0.055), S.limb([0.12, 1.52, 0], [0.24, 1.42, 0], 0.05)), wood, box(0.4, 1.7), 0.035), lamp), pose({ a }) { lamp.rotation.z = sin(a) * 0.14; } };
  },
  beet(k) {
    const soil = k.mat('#6d5f94'), rim = k.mat('#cfc6e8'), stem = k.mat('#6cb98f'), mid = gold(k), g = k.group([0, 0, 0], k.sdf(S.box(0, 0.08, 0, 0.42, 0.1, 0.36, 0.08), (x, y, z) => (y > 0.12 && abs(x) < 0.34 && abs(z) < 0.28 ? soil : rim), box(0.55, 0.3)));
    const tint = ['#8fd8ff', '#ffb0d6', '#ffffff', '#c3a8ff', '#ffb0d6'].map((c) => k.mat(c, { glow: 0.35 })), heads = ([[-0.27, 0.5, 0.14], [0.02, 0.62, -0.06], [0.28, 0.48, 0.12], [-0.17, 0.44, -0.18], [0.24, 0.55, -0.2]] as P3[]).map((p, i) => { const f = k.group(p); for (let j = 0; j < 5; j++) { const q = (j / 5) * PI * 2; f.add(k.ball(0.075, tint[i], [cos(q) * 0.085, sin(q) * 0.085, 0], [1, 1, 0.5])); } f.add(k.ball(0.055, mid, [0, 0, 0.04])); g.add(k.tube(0.022, 0.022, p[1] - 0.1, stem, [p[0], 0.1, p[2]], 6), f); return f; });
    return { root: g, pose({ a }) { heads.forEach((f, i) => { f.rotation.z = sin(a + i) * 0.22; f.rotation.x = -0.35; }); } };
  },
  bett(k) {
    const w = k.mat(['#b9bdea', '#dcdcf8', '#ffffff', '#ffffff', '#ffffff']), b = k.mat('#7f8fe0'), s = gold(k), pil = k.mat('#ffc4dc'), g = k.group([0, 0, 0], k.sdf(S.melt(0.07, S.egg(0, 0.1, 0, 0.4, 0.14, 0.36), ...Array.from({ length: 10 }, (_, i) => S.ball(cos((i / 10) * PI * 2) * 0.36, 0.11, sin((i / 10) * PI * 2) * 0.31, 0.13))), w, box(0.6, 0.4), 0.035), k.sdf(S.box(0, 0.235, 0.12, 0.29, 0.035, 0.24, 0.03), b, box(0.45, 0.35)), k.sdf(S.egg(0, 0.28, -0.24, 0.2, 0.08, 0.1), pil, box(0.45, 0.45)));
    for (const [x, z] of [[-0.15, 0.05], [0.13, 0.18]]) { const q = k.cookie(star(5, 0.075, 0.04), 0.03, s, [x, 0.285, z]); q.rotation.x = -PI / 2; g.add(q); }
    return { root: g, pose({ a }) { g.scale.set(1 + sin(a) * 0.015, 1 - sin(a) * 0.04, 1 + sin(a) * 0.015); } };
  },
  tisch(k) {
    const t = k.mat('#f0a5bd'), leg = k.mat('#b9729a'), cup = k.mat('#ffffff'), co = k.mat('#8a5540', { flat: true, weight: 2 }), st = k.mat('#ffffff', { flat: true, glow: 0.5 }), pot = k.mat('#7fc8f0'), g = k.group([0, 0, 0], k.tube(0.07, 0.07, 0.32, leg), k.tube(0.2, 0.09, 0.06, leg), k.tube(0.4, 0.4, 0.07, t, [0, 0.31, 0], 28));
    const mug = (x: number, z: number) => k.group([x, 0.38, z], k.tube(0.085, 0.095, 0.13, cup, [0, 0, 0], 14), k.tube(0.07, 0.07, 0.015, co, [0, 0.13, 0], 12)); g.add(mug(-0.2, 0.12), mug(0.18, 0.17), k.sdf(S.melt(0.03, S.egg(0.03, 0.51, -0.14, 0.15, 0.13, 0.14), S.limb([0.15, 0.5, -0.14], [0.27, 0.6, -0.12], 0.035, 0.025)), pot, [[-0.2, 0.35, -0.35], [0.35, 0.7, 0.1]], 0.025), k.ball(0.04, t, [0.03, 0.67, -0.14]));
    const steam = [-0.2, 0.18].map((x) => { const q = k.group([x, 0.6, 0.14], k.ball(0.04, st)); g.add(q); return q; });
    return { root: g, pose({ t: u }) { steam.forEach((q, i) => { const v = (u + i * 0.5) % 1; q.position.y = 0.56 + v * 0.3; q.scale.setScalar(sin(v * PI) + 0.01); }); } };
  },
  teich(k) {
    const w = k.mat(['#4a78cc', '#5a98e0', '#74bdf0', '#a4def8', '#ffffff'], { flat: true }), stone = k.mat('#c9c2e2'), dark = k.mat('#a79dc9'), koi = k.mat('#ff9d5c', { weight: 2, flat: true }), pad = k.mat('#7fd08a', { weight: 1.5 }), pink = k.mat('#ffb0d6', { weight: 2 }), g = k.group([0, 0, 0], k.tube(0.4, 0.4, 0.05, w, [0, 0.01, 0], 26));
    for (let i = 0; i < 11; i++) { const q = (i / 11) * PI * 2; g.add(k.ball(0.105 + (i % 3) * 0.012, i % 2 ? stone : dark, [cos(q) * 0.42, 0.04, sin(q) * 0.4], [1, 0.75, 1])); }
    g.add(k.tube(0.1, 0.1, 0.015, pad, [0.17, 0.07, -0.14], 12), k.ball(0.055, pink, [0.18, 0.12, -0.14]));
    const fish = [0, PI].map(() => { const f = k.group([0, 0, 0], k.ball(0.07, koi, [0.22, 0.07, 0], [0.6, 0.3, 1.4]), k.cookie([[-0.05, -0.05], [0.05, -0.05], [0, 0.07]], 0.02, koi, [0.22, 0.075, -0.11])); g.add(f); return f; });
    return { root: g, pose({ a }) { fish.forEach((f, i) => (f.rotation.y = -a + i * PI)); } };
  },
  kaese(k) {
    const c = k.mat(['#d9913a', '#f2b84a', '#ffd873', '#ffeaa6', '#ffffff']), h = k.mat('#e09c3f'), g = k.sdf(S.cut(S.cut(S.cut(S.cut((x, y, z) => Math.max(hypot(x, z) - 0.41, abs(y - 0.24) - 0.24), S.box(0.35, 0.3, 0.36, 0.3, 0.6, 0.32, 0.01)), S.ball(-0.2, 0.34, 0.38, 0.1), 0.02), S.ball(0.02, 0.14, 0.42, 0.07), 0.02), S.ball(-0.12, 0.5, -0.06, 0.11), 0.02), (x, y, z) => (hypot(x + 0.2, y - 0.34, z - 0.38) < 0.125 || hypot(x - 0.02, y - 0.14, z - 0.42) < 0.09 || hypot(x + 0.12, y - 0.5, z + 0.06) < 0.13 ? h : c), box(0.5, 0.6), 0.03);
    const m = k.mat('#b9b3cf'), pk = k.mat('#ffaac0', { weight: 2 }), e = k.mat('#2a1f4a', { flat: true, weight: 3 }), mouse = k.group([0.22, 0, 0.26], k.ball(0.1, m, [0, 0.09, 0], [0.9, 0.9, 1.2]), k.ball(0.055, m, [-0.07, 0.19, 0]), k.ball(0.055, m, [0.07, 0.19, 0]), k.ball(0.022, pk, [0, 0.08, 0.13]), k.ball(0.02, e, [-0.045, 0.12, 0.1]), k.ball(0.02, e, [0.045, 0.12, 0.1]));
    return { root: k.group([0, 0, 0], g, mouse), pose({ a }) { mouse.position.y = Math.max(0, sin(a)) * 0.06; mouse.rotation.y = -0.3 + sin(a) * 0.2; } };
  },
  zelt(k) {
    const a1 = k.mat('#6f7fe0'), a2 = k.mat('#f4e9ff'), dark = k.mat('#2f2c66', { flat: true }), y = gold(k, 0.7), flag = k.group([0, 1.28, 0], k.tube(0.02, 0.02, 0.25, y, [0, 0, 0], 6)), pen = k.cookie([[0, -0.07], [0, 0.07], [0.22, 0]], 0.03, k.mat('#ff8fb8'), [0.01, 0.18, 0], 0.01); flag.add(pen);
    const g = k.group([0, 0, 0], k.lathe([[0.45, 0], [0.4, 0.42], [0.42, 0.46], [0.03, 1.28], [0.01, 1.3]], (x, yy, z) => (z > 0.1 && abs(x) < 0.13 * (1 - yy / 0.62) + 0.03 && yy < 0.55 ? dark : Math.floor(((Math.atan2(z, x) + PI) / (PI * 2)) * 12) % 2 ? a1 : a2), [0, 0, 0], 48), flag);
    const lamp = k.ball(0.05, y, [0, 0.42, 0.43]); g.add(lamp);
    return { root: g, pose({ a }) { pen.scale.x = 1 + sin(a) * 0.2; pen.rotation.y = sin(a) * 0.5; } };
  },
  korb(k) {
    const w = k.mat('#c98b52'), d = k.mat('#a06a42'), p = k.mat('#ff9dbd'), c = cat(k), kb = k.group([0, 0.02, 0.02], c.root), g = k.group([0, 0, 0], k.lathe([[0.34, 0], [0.44, 0.17], [0.4, 0.22], [0.34, 0.15], [0.01, 0.1]], (x, y, z) => (sin(Math.atan2(z, x) * 14) * sin(y * 46) > 0 ? w : d), [0, 0, 0], 36), k.sdf(S.egg(0, 0.12, 0, 0.33, 0.07, 0.32), p, box(0.45, 0.3)), kb); kb.scale.setScalar(0.86); kb.rotation.y = -0.4;
    return { root: g, pose: (q: Pose) => c.pose?.({ ...q, clip: 'nap' }) };
  },
  teleskop(k) {
    const leg = k.mat('#8a6bb0'), t = k.mat('#f4f1ff'), r = gold(k), l = k.mat('#7fd0ff', { glow: 0.7, weight: 2 }), g = k.group(), tube = k.group([0, 0.78, 0], k.tube(0.13, 0.16, 0.7, t, [0, -0.25, 0], 18), k.tube(0.18, 0.18, 0.08, r, [0, 0.42, 0], 18), k.tube(0.145, 0.145, 0.03, l, [0, 0.49, 0], 16), k.tube(0.08, 0.1, 0.14, r, [0, -0.37, 0], 14)); tube.rotation.set(0.55, 0, -0.55);
    for (let i = 0; i < 3; i++) { const q = (i / 3) * PI * 2 + 0.5; g.add(k.sdf(S.limb([0, 0.74, 0], [cos(q) * 0.32, 0.03, sin(q) * 0.3], 0.045, 0.035), leg, box(0.4, 0.85), 0.03)); } g.add(k.ball(0.09, r, [0, 0.74, 0]), tube);
    return { root: g, pose({ a }) { tube.rotation.z = -0.55 + sin(a) * 0.07; } };
  },
  musik(k) {
    const w = k.mat('#a86a4a'), d = k.mat('#2f2c55'), r = gold(k), pk = k.mat('#ff8fb8'), disc = k.group([0, 0.31, 0.03], k.tube(0.26, 0.26, 0.03, d, [0, 0, 0], 24), k.tube(0.09, 0.09, 0.04, pk, [0, 0, 0], 12), k.box(0.04, 0.045, 0.3, k.mat('#6a67a8'), [0.05, 0.01, 0.0]));
    const horn = k.group([0.16, 0.36, -0.2], k.lathe([[0.03, 0], [0.05, 0.25], [0.12, 0.42], [0.31, 0.56], [0.3, 0.58], [0.1, 0.46], [0.01, 0.42]], r, [0, 0, 0], 24)); horn.rotation.set(0.62, 0, 0.3);
    return { root: k.group([0, 0, 0], k.sdf(S.box(0, 0.15, 0, 0.35, 0.14, 0.33, 0.05), w, box(0.5, 0.4)), k.box(0.7, 0.03, 0.03, r, [0, 0.05, 0.33]), disc, horn), pose({ a }) { disc.rotation.y = -a; const s = 1 + sin(a * 2) * 0.05; horn.scale.set(s, 1, s); } };
  },
  schnee(k) {
    const w = k.mat(['#a9b9ea', '#d5dffa', '#ffffff', '#ffffff', '#ffffff']), e = k.mat('#2a1f4a', { flat: true, weight: 3.5 }), pk = k.mat('#ffb6c8', { weight: 1.5 }), g = gold(k), s = k.mat('#e8566a', { weight: 1.3 }), t = k.mat('#8a5f4c'), head = k.group([0, 0.86, 0.02], k.sdf(S.melt(0.05, S.ball(0, 0, 0, 0.27), S.egg(0, -0.08, 0.2, 0.15, 0.1, 0.1)), (_x, y, z) => (z > 0.2 && y < 0 ? pk : w), box(0.4, 0.4, -0.4), 0.03));
    for (const q of [-1, 1]) head.add(k.ball(0.04, e, [0.11 * q, 0.06, 0.24]), k.sdf(S.limb([0.14 * q, 0.2, 0], [0.2 * q, 0.38, 0], 0.045, 0.02), g, box(0.35, 0.5, 0), 0.025), k.sdf(S.egg(0.3 * q, 0.06, 0, 0.12, 0.06, 0.05), w, [[-0.45, -0.1, -0.1], [0.45, 0.2, 0.1]], 0.025));
    const col = k.torus(0.2, 0.06, s, [0, 0.62, 0]); col.rotation.x = PI / 2;
    return { root: k.group([0, 0, 0], k.ball(0.38, w, [0, 0.3, 0], [1, 0.95, 0.95]), col, k.box(0.09, 0.26, 0.06, s, [0.12, 0.5, 0.3]), k.sdf(S.melt(0.01, S.limb([-0.33, 0.4, 0], [-0.55, 0.6, 0], 0.025), S.limb([0.33, 0.4, 0], [0.55, 0.62, 0], 0.025)), t, box(0.65, 0.8), 0.02), k.ball(0.035, e, [0, 0.35, 0.36]), k.ball(0.035, e, [0, 0.22, 0.37]), head), pose({ a }) { head.rotation.z = sin(a) * 0.07; } };
  },
  brunnen(k) {
    const st = k.mat('#d8d1ee'), dk = k.mat('#aaa1cc'), w = k.mat(['#5a98e0', '#74bdf0', '#9ad8f8', '#d4f3ff', '#ffffff'], { flat: true, glow: 0.2 }), drops: THREE.Object3D[] = [], g = k.group([0, 0, 0], k.lathe([[0.45, 0], [0.45, 0.24], [0.38, 0.24], [0.36, 0.14], [0.01, 0.14]], (_x, y) => (y > 0.2 ? st : dk), [0, 0, 0], 28), k.tube(0.37, 0.37, 0.03, w, [0, 0.16, 0], 24), k.tube(0.07, 0.1, 0.6, st, [0, 0.14, 0], 14), k.lathe([[0.05, 0], [0.24, 0.09], [0.22, 0.12], [0.01, 0.1]], st, [0, 0.72, 0], 22), k.ball(0.09, gold(k), [0, 0.92, 0]));
    for (let i = 0; i < 16; i++) { const d = k.ball(0.045, w); drops.push(d); g.add(d); }
    return { root: g, pose({ t }) { drops.forEach((d, i) => { const q = ((i % 8) / 8) * PI * 2, v = (t + (i < 8 ? 0 : 0.5) + (i % 2) * 0.25) % 1; d.position.set(cos(q) * (0.1 + v * 0.22), 0.95 + 0.7 * v - 1.45 * v * v, sin(q) * (0.1 + v * 0.22)); }); } };
  },
  schaukel(k) {
    const w = k.mat('#8a6bb0'), r = k.mat('#ffe09a'), s = k.mat('#ff9dbd'), sw = k.group([0, 1.13, 0], k.box(0.03, 0.75, 0.03, r, [-0.17, -0.38, 0]), k.box(0.03, 0.75, 0.03, r, [0.17, -0.38, 0]), k.sdf(S.box(0, -0.78, 0, 0.24, 0.04, 0.14, 0.03), s, [[-0.35, -0.9, -0.25], [0.35, -0.65, 0.25]], 0.03)), g = k.group([0, 0, 0], sw, k.sdf(S.limb([-0.4, 1.13, 0], [0.4, 1.13, 0], 0.045), w, box(0.55, 1.3), 0.03));
    for (const x of [-0.4, 0.4]) for (const z of [-0.26, 0.26]) g.add(k.sdf(S.limb([x, 1.13, 0], [x * 1.08, 0.02, z], 0.045), w, box(0.55, 1.3), 0.03)); for (const x of [-0.4, 0.4]) g.add(k.cookie(star(5, 0.12, 0.06), 0.06, gold(k), [x, 1.18, 0.05]));
    return { root: g, pose({ a }) { sw.rotation.x = sin(a) * 0.42; } };
  },
  ballon(k) {
    const c = ['#ff8fb8', '#fff3d6', '#7fb4f0', '#fff3d6'].map((q) => k.mat(q)), b = k.mat('#b87a4c'), rope = k.mat('#7a5fa0'), up = k.group([0, 0, 0], k.sdf(S.box(0, 0.34, 0, 0.16, 0.13, 0.15, 0.04), b, box(0.25, 0.55)), k.sdf(S.melt(0.12, S.ball(0, 1.42, 0, 0.45), S.ball(0, 0.98, 0, 0.13)), (x, _y, z) => c[Math.floor(((Math.atan2(z, x) + PI) / (PI * 2)) * 8) % 4], [[-0.55, 0.8, -0.55], [0.55, 2, 0.55]], 0.04), k.ball(0.06, k.mat('#ffd566', { glow: 1, weight: 2 }), [0, 0.7, 0])); for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) up.add(k.sdf(S.limb([0.14 * x, 0.45, 0.12 * z], [0.2 * x, 1.05, 0.18 * z], 0.014), rope, [[-0.3, 0.4, -0.3], [0.3, 1.1, 0.3]], 0.02));
    return { root: k.group([0, 0, 0], up, k.sdf(S.egg(0.3, 0.05, 0.15, 0.11, 0.08, 0.1), k.mat('#a79dc9'), box(0.45, 0.2))), pose({ a }) { up.position.y = 0.06 + sin(a) * 0.06; up.rotation.z = sin(a) * 0.03; } };
  },
  baum(k) {
    const l = k.mat('#4f9e8a'), n = k.mat('#7fcfae'), t = k.mat('#7a5a78'), g = k.group([0, 0, 0], k.tube(0.09, 0.08, 0.3, t)), bulbs = ['#ffd566', '#ff8fb8', '#8fd8ff', '#ffffff'].map((q) => k.mat(q, { glow: 1, flat: true, weight: 2 })), lamps: THREE.Object3D[] = [];
    for (let i = 0; i < 3; i++) g.add(k.lathe([[0.46 - i * 0.1, 0], [0.42 - i * 0.1, 0.06], [0.05, 0.6 - i * 0.04], [0.01, 0.6 - i * 0.04]], (_x, y) => (y < 0.09 ? n : l), [0, 0.24 + i * 0.4, 0], 26));
    for (let i = 0; i < 15; i++) { const q = i * 2.4, v = i / 15, r = 0.45 - v * 0.33, o = k.group([cos(q) * r, 0.32 + v * 1.1, sin(q) * r], k.ball(0.05, bulbs[i % 4])); lamps.push(o); g.add(o); } const top = k.cookie(star(5, 0.21, 0.1), 0.09, gold(k, 1), [0, 1.78, 0]); g.add(top);
    return { root: g, pose({ frame }) { lamps.forEach((o, i) => o.scale.setScalar((i + frame) % 3 ? 1 : 0.55)); top.scale.setScalar(1 + (frame % 3) * 0.07); } };
  },
  karussell(k) {
    const a1 = k.mat('#ff9dbd'), a2 = k.mat('#fff3d6'), f = k.mat('#8a7fd0'), r = gold(k), turn = k.group(), moons = [0, 1, 2, 3].map((i) => { const q = (i / 4) * PI * 2, m = k.group([cos(q) * 0.31, 0.62, sin(q) * 0.31], k.cookie(moonShape(0.17), 0.08, r)), p = k.group([0, 0, 0], k.tube(0.018, 0.018, 1, a2, [cos(q) * 0.31, 0.15, sin(q) * 0.31], 6), m); turn.add(p); return m; });
    return { root: k.group([0, 0, 0], k.tube(0.45, 0.45, 0.13, (_x, y) => (y > 0.1 ? a2 : f), [0, 0, 0], 28), k.tube(0.09, 0.09, 1.1, f, [0, 0.1, 0], 14), turn, k.lathe([[0.46, 0], [0.47, 0.09], [0.06, 0.45], [0.01, 0.46]], (x, y, z) => (y < 0.08 ? r : Math.floor(((Math.atan2(z, x) + PI) / (PI * 2)) * 12) % 2 ? a1 : a2), [0, 1.15, 0], 48), k.ball(0.08, r, [0, 1.66, 0])), pose({ a, t }) { turn.rotation.y = -t * (PI / 2); moons.forEach((m, i) => { m.position.y = 0.6 + sin(a + (i % 2) * PI) * 0.1; m.rotation.y = t * (PI / 2); }); } };
  },
};

/** Mama is the same calf, grown up, with a flower behind her ear. */
export function mama(k: Kit): Rig {
  const c = calf(k), g = k.group([0, 0, 0], c.root), pk = k.mat('#ff8fb8', { weight: 1.4 }), y = k.mat('#ffe27a', { weight: 2 }), f = k.group([0.25, 0.3, 0.16]); g.scale.setScalar(1.42);
  for (let i = 0; i < 5; i++) { const q = (i / 5) * PI * 2; f.add(k.ball(0.06, pk, [cos(q) * 0.075, sin(q) * 0.075, 0], [1, 1, 0.5])); } f.add(k.ball(0.05, y, [0, 0, 0.04])); c.head.add(f);
  return { root: k.group([0, 0, 0], g), pose: (p) => c.pose?.(p) };
}

