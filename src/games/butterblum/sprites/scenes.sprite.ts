import { S, THREE, star, type Kit, type Pose } from '@sprites';
import { eyes } from './animals.sprite';
import { box, place, planks } from './houses.sprite';

/** Things that only turn up in the scenes the neighbours invite Pip to. */
const { sin, cos, PI, abs } = Math;
const plain = { plain: true };
const basket = (k: Kit) => { const a = k.mat('#d9a05e'), b = k.mat('#b0743c'), weave = (x: number, y: number, z: number) => ((Math.floor(Math.atan2(x, z) * 5) + Math.floor(y * 12)) % 2 ? a : b), g = k.group([0, 0, -0.45], k.geo(new THREE.CylinderGeometry(0.72, 0.58, 0.42, 40, 10, true), weave, [0, 0.22, 0]), k.tube(0.6, 0.6, 0.06, b, [0, 0, 0], 30)), rim = k.torus(0.72, 0.075, a, [0, 0.44, 0]); rim.rotation.x = PI / 2; g.add(rim); return g; };
const loaf = (k: Kit, x: number, y: number, z: number, r: number) => { const c = k.mat('#d9904a'), d = k.mat('#ffe3b0'), g = k.group([x, y, z], k.ball(0.26, c, [0, 0, 0], [1.25, 0.8, 0.8])); for (const q of [-0.14, 0, 0.14]) g.add(k.box(0.05, 0.05, 0.26, d, [q, 0.19, 0.02])); g.rotation.set(0.1, r, 0.1); return g; };

export default [
  /* "Wilkommen, Pip": one L short. The letters are bars, because real ones would drown in the pixels. */
  ...place('schild', (k) => {
    const w = k.mat('#c98a52'), d = k.mat('#98603a'), ink = k.mat('#fff3df', { weight: 2.2, flat: true }), red = k.mat('#ec5a6e', { weight: 1.6 }), y = k.mat('#ffd23e', { weight: 1.6 }), g = k.group();
    for (const x of [-0.95, 0.95]) g.add(k.tube(0.07, 0.07, 1.15, d, [x, 0, 0], 10)); g.add(box(k, 2.5, 0.86, 0.12, planks(w, d, 3), [0, 1.2, 0.02]));
    const bar = (x: number, y0: number, w0: number, h: number, t = 0) => { const b = k.box(w0, h, 0.05, ink, [x, y0, 0.11]); b.rotation.z = t; g.add(b); };
    const L: Record<string, [number, number, number, number, number?][]> = { W: [[-0.07, 0, 0.05, 0.3, 0.2], [0.07, 0, 0.05, 0.3, -0.2], [0, -0.05, 0.05, 0.16]], I: [[0, 0, 0.055, 0.3]], L: [[-0.05, 0, 0.055, 0.3], [0.02, -0.13, 0.17, 0.055]], K: [[-0.06, 0, 0.055, 0.3], [0.03, 0.07, 0.05, 0.2, -0.7], [0.03, -0.07, 0.05, 0.2, 0.7]], O: [[-0.07, 0, 0.05, 0.26], [0.07, 0, 0.05, 0.26], [0, 0.13, 0.12, 0.05], [0, -0.13, 0.12, 0.05]], M: [[-0.09, 0, 0.05, 0.3], [0.09, 0, 0.05, 0.3], [-0.03, 0.05, 0.05, 0.2, 0.4], [0.03, 0.05, 0.05, 0.2, -0.4]], E: [[-0.06, 0, 0.055, 0.3], [0.01, 0.13, 0.15, 0.05], [0, 0, 0.12, 0.05], [0.01, -0.13, 0.15, 0.05]], N: [[-0.07, 0, 0.05, 0.3], [0.07, 0, 0.05, 0.3], [0, 0, 0.05, 0.3, 0.45]] };
    [...'WILKOMMEN'].forEach((c, i) => { for (const [x, y0, a, b, t] of L[c]) bar(-1 + i * 0.25 + x, 1.22 + y0 + (i % 2 ? 0.02 : -0.02), a, b, t); });
    g.add(k.ball(0.13, red, [-1.2, 1.62, 0.1]), k.ball(0.13, y, [-1.02, 1.7, 0.1]), k.ball(0.13, red, [1.02, 1.7, 0.1]), k.ball(0.13, y, [1.2, 1.62, 0.1])); return g;
  }, { ...plain, canvas: [70, 56], centerY: 0.95 }),
  ...place('torte', (k) => {
    const s = k.mat('#ffd9a0'), c = k.mat('#fff6ec'), p = k.mat('#ff9db4'), b = k.mat('#ec4b5e', { weight: 1.6 }), w = k.mat('#c98a52'), d = k.mat('#98603a'), g = k.group([0, 0, -0.4]);
    for (const x of [-0.42, 0.42]) for (const z of [-0.2, 0.2]) g.add(k.tube(0.05, 0.05, 0.42, d, [x, 0, z], 8)); g.add(k.tube(0.66, 0.66, 0.08, w, [0, 0.42, 0], 28), k.tube(0.5, 0.5, 0.3, (_x, y) => (abs(y - 0.15) < 0.04 ? p : s), [0, 0.5, 0], 30), k.tube(0.53, 0.52, 0.1, c, [0, 0.78, 0], 30));
    for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; g.add(k.ball(0.1, c, [cos(a) * 0.4, 0.93, sin(a) * 0.4]), i % 2 ? k.ball(0.075, b, [cos(a) * 0.4, 1.03, sin(a) * 0.4]) : k.ball(0.09, c, [cos(a) * 0.51, 0.74 - (i % 4) * 0.02, sin(a) * 0.51])); }
    // The missing L, in shortcrust pastry.
    g.add(k.box(0.09, 0.4, 0.07, d, [-0.06, 1.12, 0]), k.box(0.27, 0.09, 0.07, d, [0.04, 0.96, 0])); return g;
  }, { ...plain, canvas: [40, 60], centerY: 0.85 }),
  ...place('wespe', (k) => {
    const y = k.mat('#ffd23e', { weight: 1.3 }), b = k.mat('#4a2f3f', { weight: 1.5 }), w = k.mat('#e8f8ff', { glow: 0.4 }), body = k.group([0, 0.3, 0], k.sdf(S.melt(0.05, S.egg(0.1, 0, 0, 0.3, 0.22, 0.22), S.limb([0.25, -0.02, 0], [0.5, -0.08, 0], 0.12, 0.02)), (x) => (((x * 6 + 9) % 1) > 0.52 ? b : y), [[-0.35, -0.35, -0.35], [0.7, 0.35, 0.35]], 0.035), k.ball(0.2, y, [-0.26, 0.04, 0.03])), e = eyes(k, 0.09, 0.05, 0.17, 0.06); e.position.x = -0.28; body.add(e);
    const wings = [-1, 1].map((s) => { const q = k.group([0.05, 0.18, 0.04 * s], k.ball(0.2, w, [0.03, 0.17, 0.05 * s], [0.65, 1.1, 0.3])); body.add(q); return q; });
    return { root: k.group([0, 0, 0], body) as THREE.Group, pose: ({ a }: Pose) => wings.forEach((q, i) => (q.rotation.x = (i ? 1 : -1) * (0.2 + sin(a) * 0.6))) };
  }, { ...plain, canvas: 32, centerY: 0.35, frames: 4, fps: 24 }),
  ...place('korb-leer', (k) => { const g = basket(k); g.add(loaf(k, -0.34, 0.5, 0.12, 0.6), loaf(k, 0.32, 0.5, -0.1, -0.5), loaf(k, 0.1, 0.5, 0.3, 0.1)); return g; }, { ...plain, canvas: [44, 40], centerY: 0.45 }),
  ...place('brotkorb', (k) => {
    // Krümel lies between the loaves, back and ears up, as if she had been baked there.
    const g = basket(k), fur = k.mat('#fff0da', { weight: 1.3 }), patch = k.mat('#c9814f'), dark = k.mat('#7a4b46'), pink = k.mat('#f2929b', { weight: 1.5 }), line = k.mat('#5b3440', { flat: true, weight: 4, soft: true });
    const cat = k.group([0, 0.68, -0.05], k.sdf(S.egg(0, 0, 0, 0.44, 0.27, 0.32), (x, y, z) => (sin(x * 5 + 1) + cos(y * 6) + sin(z * 5) > 0.95 ? patch : fur), [[-0.6, -0.4, -0.5], [0.6, 0.4, 0.5]], 0.04)), head = k.group([-0.16, 0.22, 0.24], k.sdf(S.melt(0.07, S.egg(0, 0, 0, 0.28, 0.22, 0.22), S.limb([-0.16, 0.14, 0], [-0.2, 0.33, 0], 0.09, 0.02), S.limb([0.16, 0.14, 0], [0.2, 0.33, 0], 0.09, 0.02)), (x, y) => (y > 0.26 ? dark : x > 0.05 && y > 0.02 ? patch : fur), [[-0.45, -0.35, -0.35], [0.45, 0.5, 0.35]], 0.035), k.ball(0.035, pink, [0, -0.03, 0.23]));
    for (const s of [-1, 1]) { const a = k.geo(new THREE.TorusGeometry(0.065, 0.026, 6, 12, PI), line, [0.12 * s, 0.03, 0.21]); a.rotation.z = PI; head.add(a); }
    head.rotation.z = 0.12; head.scale.setScalar(1.35); const tail = k.sdf(S.melt(0.05, S.limb([0.38, 0, 0.05], [0.3, 0.02, 0.33], 0.075), S.limb([0.3, 0.02, 0.33], [0.05, 0, 0.38], 0.07)), dark, [[-0.2, -0.2, -0.1], [0.6, 0.2, 0.6]], 0.035); cat.add(head, tail); g.add(loaf(k, -0.44, 0.44, -0.1, 0.9), loaf(k, 0.46, 0.44, -0.14, -0.7), cat);
    return { root: k.group([0, 0, 0], g) as THREE.Group, pose: ({ a }: Pose) => { cat.scale.set(1, 1 + sin(a) * 0.05, 1); } };
  }, { ...plain, canvas: [44, 48], centerY: 0.5, frames: 4, fps: 3 }),
  ...place('hecht', (k) => {
    const a = k.mat('#7aa06a'), b = k.mat('#4a7050'), belly = k.mat('#e4efc4'), y = k.mat('#ffcf4a'), t = k.mat('#3f8f8a'), foam = k.mat('#e8fbff', { glow: 0.3 }), fish = k.group([0, 0.05, 0]);
    fish.add(k.sdf(S.melt(0.1, S.limb([0, -0.5, 0], [0, 0.55, 0], 0.27, 0.26), S.egg(0.28, 0.6, 0.12, 0.34, 0.12, 0.17)), (x, q, z) => (x > 0.02 && q < 0.6 && z > -0.1 ? belly : sin(x * 13) * sin(q * 11) > 0.5 ? b : a), [[-0.45, -0.85, -0.45], [0.8, 0.95, 0.45]], 0.04), eyes(k, 0.13, 0.72, 0.24, 0.075));
    const hat = k.group([-0.02, 0.86, 0], k.lathe([[0.5, -0.06], [0.52, -0.02], [0.33, 0.06], [0.3, 0.2], [0.17, 0.3], [0.01, 0.33]], y), k.torus(0.32, 0.035, t, [0, 0.09, 0])); (hat.children[1] as THREE.Mesh).rotation.x = PI / 2; hat.rotation.z = -0.14; fish.add(hat);
    const fins = [-1, 1].map((s) => { const f = k.ball(0.16, b, [0.24 * s, 0.22, 0.12], [1.3, 0.6, 0.35]); fish.add(f); return f; }), ring = k.torus(0.42, 0.05, foam, [0, 0.03, 0]); ring.rotation.x = PI / 2;
    return { root: k.group([0, 0, 0], fish, ring) as THREE.Group, pose: ({ a: q }: Pose) => { fish.position.y = 0.05 + sin(q) * 0.05; fish.rotation.z = sin(q) * 0.05; fins.forEach((f, i) => (f.rotation.z = (i ? -1 : 1) * (0.4 + sin(q) * 0.4))); ring.scale.setScalar(1 + sin(q) * 0.08); } };
  }, { ...plain, canvas: [44, 48], centerY: 0.65, frames: 6, fps: 6 }),
  ...place('boot', (k) => {
    const w = k.mat('#fff3df'), r = k.mat('#ec6a5e'), i = k.mat('#c98a52'), d = k.mat('#98603a'), sail = k.mat('#fffaf0'), s2 = k.mat('#7fb8dc'), y = k.mat('#ffd23e', { weight: 1.6 }), foam = k.mat('#e8fbff', { glow: 0.3 });
    const hull = k.sdf(S.cut(S.melt(0.12, S.egg(0, 0.35, 0, 1.45, 0.62, 0.6)), S.egg(0, 0.75, 0, 1.28, 0.62, 0.46)), (_x, q) => (q > 0.3 ? w : q > 0.18 ? s2 : r), [[-1.7, -0.4, -0.8], [1.7, 0.62, 0.8]], 0.05), g = k.group([0, 0.05, 0], hull, box(k, 0.3, 0.07, 0.8, i, [0.55, 0.42, 0]), box(k, 0.3, 0.07, 0.8, i, [-0.4, 0.42, 0]));
    g.add(k.tube(0.05, 0.04, 2.5, d, [0.15, 0.3, -0.1], 10), k.cookie([[0.06, 0], [1, 0.02], [0.06, 1.65]], 0.05, (x, q) => (abs(((q * 1.9 + x * 0.2 + 9) % 1) - 0.5) < 0.17 ? s2 : sail), [0.17, 0.85, -0.1], 0.02), k.cookie([[-0.04, 0.15], [-0.72, 0.15], [-0.04, 1.4]], 0.05, sail, [0.13, 0.85, -0.1], 0.02), k.cookie([[0, 0], [0.34, 0.1], [0, 0.2]], 0.04, r, [0.17, 2.6, -0.1], 0.01), k.cookie(star(5, 0.13, 0.06), 0.05, y, [0.45, 1.25, -0.04], 0.01));
    const waves = [-1.1, -0.4, 0.35, 1.05].map((x) => k.ball(0.2, foam, [x, 0.02, 0.5], [1.6, 0.35, 0.5]));
    const root = k.group([0, 0, 0], g, ...waves) as THREE.Group; return { root, pose: ({ a }: Pose) => { g.rotation.z = sin(a) * 0.035; g.position.y = 0.05 + cos(a) * 0.035; waves.forEach((q, n) => (q.position.y = 0.02 + sin(a + n * 1.7) * 0.05)); } };
  }, { ...plain, canvas: [80, 84], centerY: 1.35, frames: 6, fps: 5 }),
  ...place('kamera', (k) => {
    const w = k.mat('#98603a'), b = k.mat('#c98a52'), c = k.mat('#7a5fc0'), y = k.mat('#ffcf4a', { weight: 1.6 }), g = k.mat(['#2f5a80', '#4a90c0', '#8fd0ec', '#f2fdff', '#ffffff'], { weight: 1.5 }), o = k.group();
    for (const [x, z] of [[-0.3, 0.2], [0.3, 0.2], [0, -0.3]]) o.add(k.sdf(S.limb([x, 0, z], [0, 0.85, 0], 0.045), w, [[-0.5, -0.1, -0.5], [0.5, 1, 0.5]], 0.04));
    // It looks at the group, so from the front one sees its back and the cloth.
    const box2 = k.group([0, 1.1, 0], box(k, 0.62, 0.5, 0.42, b), box(k, 0.66, 0.06, 0.46, w, [0, 0.27, 0]), k.sdf(S.melt(0.1, S.egg(0, 0.02, 0.2, 0.36, 0.32, 0.2), S.egg(0, -0.3, 0.26, 0.24, 0.26, 0.12)), c, [[-0.6, -0.8, -0.1], [0.6, 0.5, 0.6]], 0.045), k.cookie(star(5, 0.1, 0.05), 0.04, y, [0.02, 0.06, 0.42], 0.01), k.ball(0.09, y, [0.38, 0.2, 0]), k.ball(0.17, g, [0, 0, -0.28])); o.add(box2); return o;
  }, { ...plain, canvas: [32, 44], centerY: 0.75 }),
];
