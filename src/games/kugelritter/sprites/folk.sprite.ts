import { S, sheet, type Kit } from '@sprites';
import { face } from './parts';

const { sin, cos, PI } = Math;
type Live = { root: ReturnType<Kit['group']>; pose(a: number): void };

/** The five hosts. Busts for the errand cards. */
export const HOSTS: Record<string, (k: Kit) => Live> = {
  eule(k) {
    const f = k.mat('#a8755a'), pale = k.mat('#f3dcb4'), wing = k.mat('#7d5350'), beak = k.mat('#f3a94a', { weight: 2 }), glass = k.mat('#ffe08a', { weight: 2 }), scarf = k.mat('#6f9c5c');
    const g = k.group();
    g.add(k.sdf(S.melt(0.2, S.egg(0, 0.5, 0, 0.62, 0.62, 0.5), S.egg(0, 1.2, 0.04, 0.6, 0.5, 0.5), S.limb([-0.38, 1.5, 0], [-0.52, 1.85, 0], 0.14, 0.03), S.limb([0.38, 1.5, 0], [0.52, 1.85, 0], 0.14, 0.03)), (x, y, z) => (z > 0.2 && y < 0.72 ? (sin(y * 22) * cos(x * 16) > 0.5 ? f : pale) : f), [[-0.95, -0.2, -0.75], [0.95, 2, 0.75]]));
    for (const s of [-1, 1]) { g.add(k.ball(0.29, pale, [0.24 * s, 1.25, 0.36], [1, 1, 0.5])); const r = k.torus(0.26, 0.035, glass, [0.24 * s, 1.24, 0.53]); g.add(r); }
    g.add(face(k, { x: 0.23, y: 1.24, z: 0.52, r: 0.13, blush: null }), k.tube(0.09, 0.01, 0.22, beak, [0, 1.14, 0.55], 8));
    (g.children[g.children.length - 1] as { rotation: { x: number } }).rotation.x = 2.4;
    const c = k.torus(0.44, 0.13, scarf, [0, 0.82, 0.04]); c.rotation.x = PI / 2; g.add(c);
    const wings = [-1, 1].map((s) => { const w = k.group([0.58 * s, 0.72, 0], k.ball(0.36, wing, [0.04 * s, -0.24, 0.02], [0.45, 1.2, 0.9])); g.add(w); return w; });
    return { root: g, pose: (a) => { g.rotation.z = sin(a) * 0.04; wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (0.1 + Math.max(0, sin(a)) * 0.35))); } };
  },
  ente(k) {
    const f = k.mat('#f6f1e4'), bill = k.mat('#f3a03f', { weight: 1.6 }), hat = k.mat('#37567f'), gold = k.mat('#f4c04a', { weight: 2 }), coat = k.mat('#3f6b98');
    const g = k.group(), head = k.group([0, 1.22, 0.08]);
    g.add(k.sdf(S.melt(0.2, S.egg(0, 0.42, 0, 0.6, 0.55, 0.52), S.limb([0, 0.7, 0], [0, 1, 0.05], 0.28, 0.26)), (x, y, z) => (y < 0.84 && (Math.abs(x) > 0.13 || z < 0) ? coat : f), [[-0.8, -0.25, -0.7], [0.8, 1.35, 0.7]]));
    for (let i = 0; i < 3; i++) g.add(k.ball(0.06, gold, [0.24, 0.66 - i * 0.2, 0.47], [1, 1, 0.5]));
    head.add(k.ball(0.47, f), face(k, { x: 0.22, y: 0.06, z: 0.4, r: 0.115 }), k.sdf(S.melt(0.06, S.egg(0, -0.08, 0.52, 0.2, 0.07, 0.24), S.egg(0, -0.16, 0.48, 0.15, 0.05, 0.18)), bill, [[-0.35, -0.3, 0.2], [0.35, 0.1, 0.9]], 0.035));
    head.add(k.lathe([[0.5, 0.26], [0.5, 0.36], [0.56, 0.5], [0.5, 0.62], [0.02, 0.66]], (_x, y) => (y < 0.37 ? gold : hat), [0, 0, -0.03]), k.sdf(S.egg(0, 0.28, 0.36, 0.4, 0.05, 0.3), k.mat('#2b3c5f'), [[-0.5, 0.15, 0], [0.5, 0.42, 0.8]], 0.04), k.ball(0.09, gold, [0, 0.48, 0.52]));
    g.add(head);
    return { root: g, pose: (a) => { head.rotation.z = sin(a) * 0.09; head.position.y = 1.22 + cos(a) * 0.02; } };
  },
  maus(k) {
    const f = k.mat('#a9a2b8'), pale = k.mat('#e9dfe4'), ear = k.mat('#f0a7ae'), vest = k.mat('#7f5342'), brass = k.mat('#e8b04a', { weight: 1.8 }), glow = k.mat('#9ff0ff', { glow: 0.6, weight: 2 });
    const g = k.group(), head = k.group([0, 1.12, 0.06]);
    g.add(k.sdf(S.egg(0, 0.42, 0, 0.5, 0.52, 0.44), (x, y, z) => (z > 0.2 && Math.abs(x) < 0.16 ? pale : vest), [[-0.7, -0.2, -0.6], [0.7, 1.1, 0.6]]), k.ball(0.08, brass, [0.2, 0.42, 0.43]), k.ball(0.08, brass, [0.2, 0.62, 0.4]));
    head.add(k.sdf(S.melt(0.14, S.egg(0, 0, 0, 0.46, 0.42, 0.42), S.limb([0, -0.08, 0.3], [0, -0.1, 0.55], 0.2, 0.1)), (_x, y, z) => (z > 0.3 && y < 0 ? pale : f), [[-0.6, -0.55, -0.55], [0.6, 0.55, 0.8]]), k.ball(0.075, k.mat('#e0637a', { weight: 3 }), [0, -0.06, 0.66]), face(k, { x: 0.21, y: 0.05, z: 0.37, r: 0.105 }));
    for (const s of [-1, 1]) { head.add(k.ball(0.28, f, [0.42 * s, 0.4, -0.05], [1, 1, 0.35]), k.ball(0.19, ear, [0.42 * s, 0.4, 0.05], [1, 1, 0.2])); }
    for (const s of [-1, 1]) { const r = k.torus(0.15, 0.045, brass, [0.17 * s, 0.36, 0.33]); r.rotation.x = -0.5; head.add(r, k.ball(0.12, glow, [0.17 * s, 0.36, 0.33], [1, 1, 0.3])); }
    g.add(head);
    const hand = k.group([0.5, 0.6, 0.25], k.torus(0.14, 0.06, brass, [0.08, 0.25, 0]), k.tube(0.045, 0.045, 0.36, brass, [0.08, -0.2, 0], 8), k.ball(0.11, pale, [0.08, -0.05, 0.03])); g.add(hand);
    return { root: g, pose: (a) => { head.rotation.z = -sin(a) * 0.08; hand.rotation.z = sin(a) * 0.35; } };
  },
  geist(k) {
    const m = k.mat('#e8f4ff', { glow: 0.3 }), bow = k.mat('#e079b4', { weight: 1.6 }), g = k.group([0, 0.3, 0]);
    const hem = [0, 1, 2, 3, 4, 5, 6].map((i) => (i / 7) * PI * 2);
    g.add(k.sdf(S.melt(0.16, S.egg(0, 0.78, 0, 0.6, 0.62, 0.52), S.limb([0, 0.7, 0], [0, 0.2, 0], 0.55, 0.5), ...hem.map((h) => S.ball(cos(h) * 0.4, -0.06, sin(h) * 0.35, 0.17))), m, [[-0.85, -0.4, -0.75], [0.85, 1.55, 0.75]]));
    g.add(face(k, { x: 0.22, y: 0.88, z: 0.48, r: 0.13, mouth: 'smile', color: '#4a3f78', blush: '#f2a6cf' }));
    const b = k.group([0.34, 1.3, 0.2], k.ball(0.15, bow, [-0.15, 0, 0], [1, 0.8, 0.5]), k.ball(0.15, bow, [0.15, 0, 0], [1, 0.8, 0.5]), k.ball(0.07, bow, [0, 0, 0.06])); b.rotation.z = -0.4; g.add(b);
    const arms = [-1, 1].map((s) => { const q = k.group([0.55 * s, 0.6, 0.2], k.ball(0.17, m, [0.1 * s, 0, 0.05], [1.2, 0.8, 1])); g.add(q); return q; });
    return { root: k.group([0, 0, 0], g), pose: (a) => { g.position.y = 0.3 + sin(a) * 0.07; g.rotation.z = cos(a) * 0.05; arms.forEach((q, i) => (q.position.y = 0.6 + sin(a + i * 2) * 0.12)); } };
  },
  mond(k) {
    const m = k.mat('#ffe08a', { glow: 0.25 }), crater = k.mat('#f4c266'), cap = k.mat('#6a78d0'), stripe = k.mat('#aebcff'), pom = k.mat('#fff6ea'), puff = k.mat('#fff4f8'), low = k.mat('#e0bce4');
    const g = k.group([0, 0.92, 0]), pits = [[-0.62, 0.42, 0.45], [0.55, -0.45, 0.55], [0.72, 0.2, 0.35], [-0.45, -0.62, 0.45]];
    g.add(k.sdf(S.egg(0, 0, 0, 0.82, 0.8, 0.7), (x, y, z) => (pits.some(([a, b, c]) => Math.hypot(x - a, y - b, z - c) < 0.2) ? crater : m), [[-1, -1, -0.9], [1, 1, 0.9]]), face(k, { x: 0.29, y: 0.02, z: 0.64, r: 0.14, sleepy: m, blush: '#ff9d86', mouth: 'smile' }), k.ball(0.12, crater, [0, -0.1, 0.72], [1.1, 0.9, 0.8]));
    const hat = k.group([0.05, 0.5, -0.02], k.lathe([[0.68, 0], [0.7, 0.13], [0.55, 0.32], [0.36, 0.52], [0.2, 0.68]], (_x, y) => (y < 0.14 ? pom : ((y * 5) % 1) < 0.45 ? stripe : cap)), k.sdf(S.melt(0.06, S.limb([0, 0.6, 0], [0.42, 0.72, 0.05], 0.22, 0.15), S.limb([0.42, 0.72, 0.05], [0.72, 0.36, 0.12], 0.15, 0.08)), (x) => (((x * 5 + 9) % 1) < 0.45 ? stripe : cap), [[-0.35, 0.05, -0.35], [0.95, 1, 0.4]], 0.04), k.ball(0.15, pom, [0.76, 0.24, 0.14])); hat.rotation.z = -0.12; hat.scale.set(1, 0.88, 1); g.add(hat);
    const bed = k.sdf(S.melt(0.12, S.ball(-0.62, 0.1, 0.15, 0.36), S.ball(0, 0.05, 0.3, 0.42), S.ball(0.64, 0.1, 0.12, 0.36), S.ball(-0.3, 0, 0.35, 0.35), S.ball(0.34, 0, 0.35, 0.35)), (_x, y) => (y < 0.02 ? low : puff), [[-1.1, -0.5, -0.4], [1.1, 0.6, 0.9]]);
    return { root: k.group([0, 0, 0], g, bed), pose: (a) => { g.rotation.z = sin(a) * 0.07; g.position.y = 0.92 + cos(a) * 0.03; } };
  },
  zwerg(k) {
    const skin = k.mat('#f0b894'), beard = k.mat('#d9683f'), helm = k.mat('#8b93a8'), rimM = k.mat('#e8b04a', { weight: 1.6 }), apron = k.mat('#6a4a58'), lamp = k.mat('#fff0a8', { glow: 1, weight: 3 });
    const g = k.group(), head = k.group([0, 1.16, 0.06]);
    g.add(k.sdf(S.egg(0, 0.42, 0, 0.62, 0.55, 0.5), apron, [[-0.8, -0.25, -0.65], [0.8, 1.1, 0.65]]));
    head.add(k.ball(0.46, skin), face(k, { x: 0.19, y: 0.06, z: 0.42, r: 0.105 }), k.ball(0.12, k.mat('#ee9a80', { weight: 1.6 }), [0, -0.06, 0.48]));
    head.add(k.sdf(S.cut(S.melt(0.14, S.egg(0, -0.4, 0.2, 0.46, 0.46, 0.34), S.limb([-0.26, -0.5, 0.25], [-0.3, -1, 0.3], 0.18, 0.07), S.limb([0.26, -0.5, 0.25], [0.3, -1, 0.3], 0.18, 0.07)), S.ball(0, 0.08, 0.45, 0.3), 0.08), beard, [[-0.7, -1.2, -0.3], [0.7, 0.25, 0.75]]), k.sdf(S.mirror(S.limb([0.05, -0.17, 0.5], [0.28, -0.22, 0.42], 0.09, 0.05)), beard, [[-0.45, -0.4, 0.2], [0.45, 0, 0.7]], 0.04));
    for (const s of [-1, 1]) head.add(k.ball(0.09, rimM, [0.3 * s, -1.02, 0.36]));
    head.add(k.lathe([[0.54, 0.22], [0.55, 0.32], [0.48, 0.5], [0.3, 0.64], [0.02, 0.7]], (_x, y) => (y < 0.33 ? rimM : helm), [0, 0, -0.02]), k.ball(0.13, lamp, [0, 0.44, 0.46]));
    g.add(head);
    const hammer = k.group([0.62, 0.5, 0.25], k.tube(0.05, 0.05, 0.7, k.mat('#9a6a4a'), [0, -0.2, 0], 8), k.box(0.42, 0.26, 0.26, helm, [0, 0.55, 0]), k.ball(0.13, skin, [0, 0, 0.03])); g.add(hammer);
    return { root: g, pose: (a) => { head.rotation.z = sin(a) * 0.06; hammer.rotation.z = -0.15 + sin(a) * 0.18; hammer.position.y = 0.5 + cos(a) * 0.03; } };
  },
};
export default Object.entries(HOSTS).map(([name, make]) => sheet({ name: `gast-${name}`, standalone: true, scale: 26, canvas: 64, pitch: 12, centerY: 1.02, clips: { idle: { frames: 6, fps: 6 } }, build(k) { const h = make(k), r = k.group([0, 0, 0], h.root); r.rotation.y = 0.28; return { root: r, pose: ({ a }) => h.pose(a) }; } }));
