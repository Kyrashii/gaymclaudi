import { S, THREE, sheet, star, type Kit } from '@sprites';

const { sin, PI } = Math;
/** Signs for the shelves, in the order of `SHELVES` in src/shell/games.ts. */
const signs: ((k: Kit) => THREE.Object3D)[] = [
  // A compass for journeys.
  (k) => { const g = k.group([0, 0, 0], k.cookie(Array.from({ length: 20 }, (_, i) => [Math.cos((i / 10) * PI) * 0.82, sin((i / 10) * PI) * 0.82]), 0.2, k.mat('#e9a94c'), [0, 0, 0]), k.cookie(Array.from({ length: 20 }, (_, i) => [Math.cos((i / 10) * PI) * 0.6, sin((i / 10) * PI) * 0.6]), 0.2, k.mat('#fff3df', { flat: true }), [0, 0, 0.1])); const n = k.group([0, 0, 0.35], k.cookie([[-0.17, 0], [0.17, 0], [0, 0.56]], 0.06, k.mat('#e2556b', { weight: 2 }), [0, 0, 0], 0), k.cookie([[-0.17, 0], [0, -0.56], [0.17, 0]], 0.06, k.mat('#4f7fb8', { weight: 2 }), [0, 0, 0], 0)); n.rotation.z = -0.6; g.add(n); return g; },
  // A jigsaw piece.
  (k) => k.sdf(S.cut(S.melt(0.03, S.box(-0.08, -0.12, 0, 0.55, 0.55, 0.14, 0.06), S.ball(-0.08, 0.56, 0, 0.23), S.ball(0.6, -0.12, 0, 0.23)), S.ball(-0.62, -0.12, 0, 0.23), 0.02), k.mat('#79c08b'), [[-0.95, -0.95, -0.4], [0.95, 0.95, 0.4]], 0.04),
  // A teapot.
  (k) => k.group([0, -0.1, 0], k.sdf(S.melt(0.06, S.egg(0, -0.1, 0, 0.56, 0.5, 0.5), S.limb([0.45, -0.2, 0], [0.86, 0.24, 0], 0.15, 0.08)), k.mat('#e8798f'), [[-0.8, -0.8, -0.7], [1.05, 0.6, 0.7]], 0.045), k.torus(0.24, 0.07, k.mat('#e8798f'), [-0.62, -0.05, 0]), k.tube(0.32, 0.26, 0.1, k.mat('#fff3df'), [0, 0.36, 0]), k.ball(0.12, k.mat('#ffd35c'), [0, 0.56, 0])),
  // Lightning for quick thumbs.
  (k) => k.cookie([[0.1, 0.95], [-0.55, -0.12], [-0.08, -0.12], [-0.22, -0.95], [0.56, 0.2], [0.08, 0.2], [0.36, 0.95]], 0.3, k.mat(['#e08a2e', '#ffb93a', '#ffd35c', '#ffe98c', '#fff7c8']), [0, 0, 0]),
  // A crown for clever plans.
  (k) => { const y = k.mat('#ffc83d'), g = k.group([0, -0.05, 0], k.cookie([[-0.72, -0.5], [0.72, -0.5], [0.86, 0.42], [0.36, 0.02], [0, 0.66], [-0.36, 0.02], [-0.86, 0.42]], 0.26, y, [0, 0, 0])); for (const [x, v, c] of [[-0.86, 0.48, '#e2556b'], [0, 0.74, '#5aa7d6'], [0.86, 0.48, '#e2556b']] as const) g.add(k.ball(0.15, k.mat(c, { weight: 2 }), [x, v, 0.05])); g.add(k.box(1.2, 0.14, 0.1, k.mat('#c46a4a', { weight: 1.5 }), [0, -0.32, 0.3])); return g; },
  // A parcel for whatever has no shelf yet.
  (k) => k.group([0, -0.1, 0], k.box(1.3, 1.05, 0.9, k.mat('#c98f5c')), k.box(0.26, 1.07, 0.94, k.mat('#e2556b', { weight: 1.5 })), k.cookie(star(5, 0.3, 0.14), 0.1, k.mat('#ffd35c', { weight: 2 }), [0, 0.7, 0.2])),
];
const strip = sheet({
  name: 'zeichen', standalone: true, scale: 12.5, canvas: 28, pitch: 0, centerY: 0, clips: { idle: { frames: signs.length, fps: 1 } }, light: [-0.45, 0.75, 0.5],
  build(k) { const all = signs.map((f) => f(k)); return { root: k.group([0, 0, 0], ...all), pose: ({ frame }) => all.forEach((o, i) => (o.visible = i === frame)) }; },
});

/** Shaken by whoever cannot decide. Hops, turns and lands on its smiling side. */
const dice = sheet({
  name: 'wuerfel', standalone: true, scale: 24, canvas: 56, pitch: 22, centerY: 0.85, clips: { idle: { frames: 6, fps: 6 } }, light: [-0.55, 0.8, 0.6],
  build(k) {
    const body = k.mat('#fff3df'), dot = k.mat('#d9576b', { flat: true, weight: 3 }), eye = k.mat('#3a2546', { flat: true, weight: 4, soft: true }), pink = k.mat('#f58f9c', { weight: 1.6, soft: true });
    const near = (u: number, v: number, spots: number[][]) => spots.some(([x, y]) => Math.hypot(u - x, v - y) < 0.125);
    const five = [[-0.3, -0.3], [0.3, 0.3], [0, 0], [0.3, -0.3], [-0.3, 0.3]], two = [[0.28, 0.28], [-0.28, -0.28]];
    const g = k.group([0, 0.72, 0], k.sdf(S.box(0, 0, 0, 0.52, 0.52, 0.52, 0.14), (x, y, z) => ((y > 0.44 && near(x, z, five)) || (Math.abs(x) > 0.44 && near(y, z, two)) ? dot : body), [[-0.8, -0.8, -0.8], [0.8, 0.8, 0.8]], 0.035));
    for (const s of [-1, 1]) g.add(k.ball(0.085, eye, [0.2 * s, 0.06, 0.51], [0.85, 1.25, 0.4]), k.ball(0.08, pink, [0.38 * s, -0.12, 0.5], [1.1, 0.6, 0.4]));
    const smile = k.geo(new THREE.TorusGeometry(0.08, 0.028, 6, 12, PI), eye, [0, -0.06, 0.51]); smile.rotation.z = PI; g.add(smile);
    return { root: k.group([0, 0, 0], g), pose: ({ a }) => { const up = Math.max(0, sin(a)); g.position.y = 0.72 + up * 0.26; g.rotation.y = 0.5 + sin(a) * 0.25; g.rotation.z = sin(a + 0.6) * 0.16; g.scale.y = 1 - Math.max(0, -sin(a)) * 0.08; } };
  },
});

export default [strip, dice];
