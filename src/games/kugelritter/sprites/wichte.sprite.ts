import { S, sheet, type Kit, type Pose } from '@sprites';
import { face, squash } from './parts';

const { sin, cos, PI, abs } = Math;
type Live = { root: ReturnType<Kit['group']>; pose(p: Pose): void };
/** Little visitors that wander about. One kind per table. */
const FOLK: Record<string, (k: Kit) => Live> = {
  wald(k) {
    const m = k.mat('#a6d65c'), d = k.mat('#6fa04a'), g = k.group();
    g.add(k.sdf(S.melt(0.15, S.egg(0, 0.4, -0.12, 0.48, 0.42, 0.52), S.ball(0, 0.42, 0.38, 0.3)), (_x, _y, z) => (abs(((z * 4 + 9) % 1) - 0.5) < 0.12 && z < 0.2 ? d : m), [[-0.65, -0.15, -0.8], [0.65, 1, 0.8]]), face(k, { x: 0.15, y: 0.5, z: 0.63, r: 0.1 }));
    for (const s of [-1, 1]) g.add(k.sdf(S.limb([0.1 * s, 0.65, 0.42], [0.25 * s, 0.98, 0.5], 0.035, 0.06), d, [[-0.4, 0.5, 0.2], [0.4, 1.1, 0.7]], 0.035));
    return { root: g, pose: ({ a }) => { squash(g, 1 + sin(a) * 0.13); g.rotation.z = cos(a) * 0.1; } };
  },
  teich(k) {
    const m = k.mat('#4a6a9a'), p = k.mat('#a8d0f0'), leg = k.mat('#2f4470'), g = k.group();
    g.add(k.sdf(S.melt(0.1, S.limb([0, 0.42, -0.45], [0, 0.45, 0.25], 0.16, 0.22), S.ball(0, 0.52, 0.38, 0.27)), (_x, y) => (y < 0.4 ? p : m), [[-0.5, 0.05, -0.8], [0.5, 0.95, 0.8]]), face(k, { x: 0.14, y: 0.58, z: 0.58, r: 0.095 }));
    const legs = [-1, 1].flatMap((s) => [-0.3, 0.05].map((z) => { const l = k.group([0.15 * s, 0.42, z], k.sdf(S.melt(0.02, S.limb([0, 0, 0], [0.38 * s, 0.16, z * 0.5], 0.04, 0.035), S.limb([0.38 * s, 0.16, z * 0.5], [0.68 * s, -0.36, z], 0.035, 0.05)), leg, [[-0.85, -0.5, -0.45], [0.85, 0.3, 0.3]], 0.04)); g.add(l); return l; }));
    return { root: g, pose: ({ a }) => { g.position.y = abs(sin(a)) * 0.1; legs.forEach((l, i) => (l.rotation.y = sin(a + (i % 2) * PI) * 0.35)); } };
  },
  uhr(k) {
    const m = k.mat('#d9a04c'), d = k.mat('#8a5a40'), key = k.mat('#a9b4cc', { weight: 1.5 }), g = k.group();
    g.add(k.sdf(S.cut(S.egg(0, 0.32, 0, 0.5, 0.48, 0.58), S.box(0, -0.35, 0, 1, 0.4, 1), 0.03), (x, y, z) => (abs(x) < 0.05 || y < 0.14 ? d : z > 0.36 ? d : m), [[-0.65, -0.1, -0.75], [0.65, 0.95, 0.75]]), face(k, { x: 0.17, y: 0.36, z: 0.5, r: 0.095, color: '#fff2b0', blush: null }));
    const w = k.group([0, 0.78, -0.1], k.tube(0.05, 0.05, 0.2, key), k.torus(0.13, 0.05, key, [-0.13, 0.28, 0]), k.torus(0.13, 0.05, key, [0.13, 0.28, 0])); g.add(w);
    return { root: g, pose: ({ a }) => { w.rotation.y = a / 2; g.rotation.z = sin(a) * 0.08; g.position.y = abs(cos(a)) * 0.05; } };
  },
  spuk(k) {
    const m = k.mat('#f2f0ff', { glow: 0.3 }), s2 = k.mat('#8fb4e8'), g = k.group([0, 0.4, 0]);
    g.add(k.sdf(S.melt(0.1, S.ball(0, 0.15, 0, 0.4), ...[0, 1, 2, 3, 4, 5].map((i) => S.ball(cos((i * PI) / 3) * 0.3, -0.24, sin((i * PI) / 3) * 0.28, 0.13))), (_x, y) => (abs(((y * 5 + 9) % 1) - 0.5) < 0.1 && y < 0 ? s2 : m), [[-0.6, -0.5, -0.6], [0.6, 0.7, 0.6]]), face(k, { x: 0.15, y: 0.2, z: 0.36, r: 0.105, mouth: 'o', color: '#4a3f78' }));
    return { root: k.group([0, 0, 0], g), pose: ({ a }) => { g.position.y = 0.42 + sin(a) * 0.1; g.rotation.z = cos(a) * 0.12; } };
  },
  himmel(k) {
    const wool = k.mat('#fffaf6'), low = k.mat('#d9c2ea'), skin = k.mat('#8a6a9c'), g = k.group([0, 0.1, 0]);
    g.add(k.sdf(S.melt(0.07, S.egg(0, 0.4, -0.05, 0.36, 0.32, 0.42), ...[[-0.28, 0.5, 0.1], [0.28, 0.5, 0.1], [-0.28, 0.42, -0.3], [0.28, 0.42, -0.3], [0, 0.66, -0.1], [0, 0.62, 0.22], [-0.3, 0.25, 0], [0.3, 0.25, 0]].map(([x, y, z]) => S.ball(x, y, z, 0.2))), (_x, y) => (y < 0.22 ? low : wool), [[-0.65, -0.1, -0.7], [0.65, 1, 0.6]], 0.05));
    const head = k.group([0, 0.46, 0.62], k.ball(0.29, skin, [0, 0, 0], [1, 0.95, 0.9]), k.ball(0.17, wool, [0, 0.24, -0.02], [1.2, 0.7, 1]), face(k, { x: 0.12, y: 0.03, z: 0.26, r: 0.09, color: '#fff8ec', blush: '#f2a6cf', shine: false })); head.rotation.x = -0.4;
    for (const s of [-1, 1]) head.add(k.ball(0.1, skin, [0.31 * s, 0.06, -0.05], [1.3, 0.6, 0.6]));
    g.add(head); const legs = [-1, 1].flatMap((s) => [-0.25, 0.15].map((z) => { const l = k.group([0.17 * s, 0.15, z], k.tube(0.06, 0.07, 0.22, skin, [0, -0.2, 0], 8)); g.add(l); return l; }));
    return { root: k.group([0, 0, 0], g), pose: ({ a }) => { g.position.y = 0.1 + abs(sin(a)) * 0.16; g.rotation.x = sin(a * 2) * 0.05; legs.forEach((l, i) => (l.rotation.x = sin(a + (i % 2) * PI) * 0.5)); } };
  },
  drache(k) {
    const m = k.mat(['#d9482f', '#f0693a', '#ff9d3d', '#ffc95a', '#fff0a8'], { glow: 0.65 }), horn = k.mat('#6a2f44'), g = k.group();
    const fl = k.group([0, 0.72, -0.05], k.sdf(S.melt(0.1, S.limb([0, 0, 0], [0, 0.5, -0.05], 0.22, 0.03), S.limb([0.12, 0, 0], [0.26, 0.3, 0], 0.14, 0.02), S.limb([-0.12, 0, 0], [-0.26, 0.3, 0], 0.14, 0.02)), m, [[-0.45, -0.25, -0.35], [0.45, 0.6, 0.3]], 0.04));
    g.add(k.ball(0.42, m, [0, 0.42, 0], [1, 1, 0.95]), face(k, { x: 0.16, y: 0.46, z: 0.36, r: 0.105, color: '#5a1f38', blush: null, mouth: 'smile' }), fl);
    for (const s of [-1, 1]) { const h = k.tube(0.08, 0.01, 0.24, horn, [0.27 * s, 0.72, 0.1], 8); h.rotation.z = -s * 0.5; g.add(h); }
    return { root: g, pose: ({ a }) => { squash(g, 1 + sin(a) * 0.1); fl.scale.y = 1 + sin(a * 2) * 0.25; g.position.y = Math.max(0, sin(a)) * 0.14; } };
  },
};
export default Object.entries(FOLK).map(([n, build]) => sheet({ name: `wicht-${n}`, scale: 13.5, canvas: 48, pitch: 38, centerY: 0.5, dirs: [0, 45, 90, 135, 180], contrast: 0.9, clips: { move: { frames: 6, fps: 9 } }, build }));
