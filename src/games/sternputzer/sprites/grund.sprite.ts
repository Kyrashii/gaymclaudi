import { S, sheet, type Kit, type Rig } from '@sprites';
import { abs, fluff, hypot, sin, squash } from './parts';

/** Things that float by. They are half asleep, so nobody takes them for a foe. */
const thing = (name: string, scale: number, build: (k: Kit) => Rig, fps = 5) => sheet({ name, scale, canvas: Math.round(scale * 3.4), pitch: 14, centerY: 0, dirs: [0], contrast: 0.9, clips: { move: { frames: 6, fps } }, build });
const asleep = (k: Kit, x: number, y: number, z: number, r = 0.13) => { const m = k.mat('#3a2a4a', { flat: true, weight: 4 }), g = k.group(); for (const s of [-1, 1]) for (const e of [-1, 1]) { const b = k.box(r, r * 0.42, 0.08, m, [x * s + e * r * 0.42, y, z]); b.rotation.z = e * 0.5; g.add(b); } g.add(k.ball(r * 0.4, m, [0, y - r * 1.5, z], [1, 1.1, 0.4])); return g; };

export default [
  thing('g-fluse', 17, (k) => {
    const wool = k.mat(['#3a7488', '#5aa6b4', '#93d6d4', '#d0f4ec', '#ffffff']), pink = k.mat('#ff9fb4'), g = k.group();
    g.add(k.sdf(fluff(0.62, 22, 0.25), wool, [[-1.05, -1.05, -1.05], [1.05, 1.05, 1.05]], 0.05), asleep(k, 0.26, 0.02, 0.86, 0.17));
    const thread = k.torus(0.34, 0.06, pink, [0.3, 0.72, 0.2]); thread.rotation.x = 1; g.add(thread);
    return { root: k.group([0, 0, 0], g), pose: ({ a }) => { squash(g, 1 + sin(a) * 0.05); g.rotation.z = sin(a) * 0.08; } };
  }),
  thing('g-schrott', 16, (k) => {
    const steel = k.mat('#7f8cab'), rust = k.mat('#a8603f'), dark = k.mat('#3d3a5c'), brass = k.mat('#c9a052'), g = k.group();
    g.add(k.sdf(S.melt(0.03, S.box(-0.2, 0.12, 0, 0.5, 0.42, 0.4, 0.1), S.box(0.3, -0.25, 0.1, 0.45, 0.42, 0.42, 0.1), S.ball(0.4, 0.42, 0, 0.36), S.ball(-0.42, -0.42, 0.05, 0.4)), (x, y, z) => (sin(x * 7 + z * 3) * sin(y * 8 + 1) > 0.3 ? rust : steel), [[-1, -1, -0.8], [1, 1, 0.8]], 0.045));
    const nut = k.torus(0.2, 0.09, brass, [-0.32, 0.25, 0.42]), pipe = k.tube(0.13, 0.13, 0.7, dark, [0.45, 0.35, 0.2], 12); pipe.rotation.z = -0.5; g.add(nut, pipe, ...[[0.1, -0.45], [0.55, -0.1], [-0.6, -0.4]].map(([x, y]) => k.ball(0.09, brass, [x, y, 0.5])));
    return { root: k.group([0, 0, 0], g), pose: ({ a }) => { g.rotation.z = sin(a) * 0.1; } };
  }),
  thing('g-tropfen', 15, (k) => {
    const rim = k.mat(['#2f8fae', '#56c6d8', '#a5f2ee', '#eaffff', '#ffffff'], { glow: 0.3 }), warm = k.mat(['#e87fb0', '#ff9fc8', '#ffc4dc', '#ffe6f0', '#ffffff'], { glow: 0.3 }), gold = k.mat(['#e0a040', '#ffcf5c', '#ffe490', '#fff5cc', '#ffffff'], { glow: 0.3 }), g = k.group();
    // Three colours for the three rays that come out.
    g.add(k.sdf(S.melt(0.22, S.ball(0, -0.14, 0, 0.62), S.limb([0, 0.2, 0], [0, 0.95, 0], 0.32, 0.04)), (x) => (x < -0.2 ? warm : x > 0.2 ? gold : rim), [[-0.85, -0.95, -0.8], [0.85, 1.1, 0.8]], 0.05), k.ball(0.13, k.mat('#ffffff', { flat: true, weight: 4 }), [-0.26, 0.12, 0.55], [0.8, 1.3, 0.5]));
    return { root: k.group([0, 0, 0], g), pose: ({ a }) => { squash(g, 1 + sin(a) * 0.05); } };
  }),
  thing('g-eis', 15, (k) => {
    const ice = k.mat(['#4a86c8', '#76b2ea', '#a9dbfa', '#dcf5ff', '#ffffff']), snow = k.mat(['#b9d4ee', '#dcecfa', '#ffffff', '#ffffff', '#ffffff']), g = k.group();
    g.add(k.sdf(S.box(0, -0.05, 0, 0.88, 0.8, 0.5, 0.16), (x, y, z) => (y > 0.5 + sin(x * 7) * 0.12 ? snow : z > 0.4 && abs(hypot(x + 0.4, y - 0.1) - 0.2) < 0.05 ? snow : ice), [[-1, -1, -0.65], [1, 1, 0.65]], 0.05), asleep(k, 0.24, -0.16, 0.56, 0.15));
    return { root: k.group([0, 0, 0], g), pose: () => {} };
  }, 1),
];
