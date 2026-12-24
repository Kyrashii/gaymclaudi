import { S, THREE, sheet } from '@sprites';
import { boss, face, foe, squash } from './parts';

const { sin, cos, abs, max, PI } = Math;

const krabbe = foe('krabbe', (k) => {
  const shell = k.mat('#e8684f'), pale = k.mat('#ffc9a0'), dark = k.mat('#a83f4a'), white = k.mat('#fff6e6', { weight: 1.5 }), pupil = k.mat('#2b1d33', { flat: true, weight: 4 });
  const g = k.group([0, 0.4, 0]);
  g.add(k.sdf(S.melt(0.1, S.egg(0, 0, 0, 0.56, 0.3, 0.4), S.egg(0, 0.1, 0.05, 0.42, 0.26, 0.32)), (x, y, z) => (z > 0.2 && y < 0 ? pale : sin(x * 12) * sin(z * 10) > 0.6 ? pale : shell), [[-0.8, -0.5, -0.6], [0.8, 0.6, 0.6]]));
  for (const s of [-1, 1]) g.add(k.tube(0.05, 0.05, 0.28, shell, [0.18 * s, 0.24, 0.2], 8), k.ball(0.14, white, [0.21 * s, 0.56, 0.22]), k.ball(0.07, pupil, [0.2 * s, 0.56, 0.34], [1, 1.3, 0.5]));
  const claws = [-1, 1].map((s) => { const m = k.group([0.56 * s, 0.05, 0.22], k.sdf(S.cut(S.melt(0.08, S.limb([0, 0, 0], [0.12 * s, 0.24, 0.05], 0.09, 0.12), S.ball(0.16 * s, 0.42, 0.06, 0.23)), S.box(0.16 * s, 0.7, 0.06, 0.05, 0.24, 0.4), 0.02), shell, [[-0.6, -0.2, -0.3], [0.6, 0.8, 0.4]], 0.04)); g.add(m); return m; });
  const legs = [-1, 1].flatMap((s) => [-0.18, 0.02, 0.2].map((z) => { const m = k.group([0.42 * s, -0.06, z], k.sdf(S.limb([0, 0, 0], [0.3 * s, -0.28, 0], 0.07, 0.04), dark, [[-0.5, -0.45, -0.15], [0.5, 0.2, 0.15]], 0.04)); g.add(m); return m; }));
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { legs.forEach((m, i) => { m.rotation.z = sin(a + i * 2) * 0.35; }); claws.forEach((m, i) => { m.rotation.z = (i ? -1 : 1) * (0.1 + sin(a + i) * 0.25); }); g.position.y = 0.4 + abs(sin(a)) * 0.05; g.rotation.z = sin(a) * 0.08; } };
}, { fps: 12 });

const qualle = foe('qualle', (k) => {
  const bell = k.mat(['#7a4fb0', '#a878dd', '#d3a4f5', '#f1d2ff', '#ffffff'], { glow: 0.5 }), rim = k.mat('#ff9bdc', { glow: 0.5, weight: 1.3 }), arm = k.mat('#e6b5ff', { glow: 0.4 });
  const g = k.group([0, 1, 0]), top = k.group();
  top.add(k.sdf(S.cut(S.egg(0, 0, 0, 0.46, 0.44, 0.44), S.box(0, -0.55, 0, 0.8, 0.4, 0.8), 0.06), (_x, y) => (y < -0.05 ? rim : bell), [[-0.65, -0.3, -0.65], [0.65, 0.6, 0.65]]), face(k, { x: 0.16, y: 0.1, z: 0.38, r: 0.09, color: '#46316e', blush: '#ff9bdc' })); g.add(top);
  const arms = [0, 1, 2, 3, 4].map((i) => { const h = (i / 5) * PI * 2, m = k.group([cos(h) * 0.24, -0.12, sin(h) * 0.24], k.sdf(S.melt(0.05, S.limb([0, 0, 0], [0.06, -0.24, 0], 0.07, 0.06), S.limb([0.06, -0.24, 0], [-0.02, -0.52, 0], 0.06, 0.03)), i % 2 ? rim : arm, [[-0.2, -0.65, -0.15], [0.25, 0.15, 0.15]], 0.035)); g.add(m); return m; });
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { top.scale.set(1 + sin(a) * 0.12, 1 - sin(a) * 0.16, 1 + sin(a) * 0.12); arms.forEach((m, i) => { m.rotation.z = sin(a - 0.8 + i) * 0.35; m.scale.y = 1 + sin(a - 0.6) * 0.2; }); g.position.y = 1 + cos(a) * 0.12; } };
}, { fps: 7 });

const seestern = foe('seestern', (k) => {
  const skin = k.mat('#f5a04a'), pale = k.mat('#ffe0a0', { weight: 1.3 });
  const g = k.group([0, 0.55, 0]), spin = k.group();
  spin.add(k.sdf(S.melt(0.16, S.ball(0, 0, 0, 0.26), ...[0, 1, 2, 3, 4].map((i) => S.limb([0, 0, 0], [sin(i * 1.2566) * 0.52, cos(i * 1.2566) * 0.52, -0.02], 0.22, 0.1))), (x, y, z) => (z > 0.1 && abs((Math.hypot(x, y) * 6) % 1 - 0.5) < 0.14 ? pale : skin), [[-0.75, -0.7, -0.35], [0.75, 0.75, 0.4]])); g.add(spin, face(k, { x: 0.12, y: 0.04, z: 0.24, r: 0.085, blush: '#f2718a' }));
  return { root: k.group([0, 0, 0], g), pose: ({ a, t }) => { spin.rotation.z = -t * PI * 2 / 5; g.position.y = 0.55 + abs(sin(a)) * 0.1; g.rotation.z = sin(a) * 0.12; } };
}, { fps: 12 });

const kugelfisch = foe('kugelfisch', (k) => {
  const skin = k.mat('#4fb0c4'), belly = k.mat('#fff0cf'), spike = k.mat('#ffd76e', { weight: 1.3 }), fin = k.mat('#f0875a');
  const g = k.group([0, 0.75, 0]), body = k.group();
  body.add(k.ball(0.46, (_x, y, z) => (y < -0.1 || (z > 0.45 && y < 0.55) ? belly : skin)));
  for (let i = 0; i < 34; i++) { const y = 1 - ((i + 0.5) / 34) * 2, h = i * 2.39996, q = Math.sqrt(1 - y * y), d = new THREE.Vector3(cos(h) * q, y, sin(h) * q); if (d.z > 0.6) continue; const c = k.tube(0.07, 0.01, 0.2, spike, [d.x * 0.44, d.y * 0.44, d.z * 0.44], 7); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); body.add(c); }
  g.add(body, face(k, { x: 0.2, y: 0.08, z: 0.4, r: 0.115 }), k.ball(0.075, k.mat('#c4566a', { flat: true, weight: 2 }), [0, -0.08, 0.46], [1.2, 0.8, 0.5]));
  const fins = [-1, 1].map((s) => { const m = k.group([0.46 * s, 0, 0.05], k.ball(0.17, fin, [0.1 * s, 0, 0], [1, 0.8, 0.3])); g.add(m); return m; });
  const tail = k.group([0, 0, -0.46], k.ball(0.2, fin, [0, 0, -0.12], [0.25, 1, 0.9])); g.add(tail);
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { body.scale.setScalar(1 + sin(a) * 0.09); fins.forEach((m, i) => (m.rotation.z = (i ? 1 : -1) * sin(a * 2) * 0.5)); tail.rotation.y = sin(a) * 0.6; g.position.y = 0.75 + cos(a) * 0.08; } };
}, { fps: 9 });

const krake = boss('flutkrake', (k) => {
  const skin = k.mat('#c4508c'), pale = k.mat('#ffc0c8'), spot = k.mat('#8d3a86', { weight: 1.2 }), hat = k.mat('#33406f'), band = k.mat('#ffd76e', { glow: 0.3, weight: 1.6 }), patch = k.mat('#2b1d33', { flat: true, weight: 2 });
  const g = k.group();
  g.add(k.sdf(S.melt(0.3, S.egg(0, 1.55, -0.08, 0.92, 0.85, 0.8), S.egg(0, 0.75, 0.05, 0.72, 0.5, 0.64)), (x, y, z) => (z < 0.25 && sin(x * 6 + 1) * sin(y * 5) * cos(z * 5) > 0.45 ? spot : skin), [[-1.3, 0, -1.2], [1.3, 2.7, 1.1]], 0.07));
  g.add(face(k, { x: 0.32, y: 1.18, z: 0.72, r: 0.15, color: '#fff6d8', lid: skin, glow: 0.3, tilt: 0.28, blush: '#ff9bb0' }), k.ball(0.09, patch, [0, 0.86, 0.72], [1.7, 0.7, 0.5]));
  for (const s of [-1, 1]) g.add(k.ball(0.06, patch, [0.32 * s, 1.16, 0.83], [1, 1.4, 0.5]));
  const cap = k.group([0.08, 2.28, -0.02], k.lathe([[0.82, 0], [0.86, 0.06], [0.6, 0.16], [0.58, 0.42], [0.36, 0.54], [0.01, 0.56]], (_x, y) => (y > 0.14 && y < 0.26 ? band : hat)), k.ball(0.13, band, [0, 0.38, 0.55], [1, 1, 0.5])); cap.rotation.z = -0.14; g.add(cap);
  const arms = [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const h = (i / 7) * PI * 2 + 0.45, m = k.group([cos(h) * 0.5, 0.42, sin(h) * 0.46]);
    m.rotation.y = -h;
    m.add(k.sdf(S.melt(0.12, S.limb([0, 0, 0], [0.5, -0.26, 0], 0.26, 0.2), S.limb([0.5, -0.26, 0], [0.86, -0.2, 0.08], 0.2, 0.15), S.limb([0.86, -0.2, 0.08], [1.02, 0.12, 0.12], 0.14, 0.08)), (x, y) => (x > 0.6 && y > -0.18 && x < 0.95 ? pale : skin), [[-0.4, -0.55, -0.45], [1.25, 0.4, 0.5]], 0.06)); g.add(m); return m;
  });
  return { root: k.group([0, 0, 0], g), pose: ({ a, clip }) => { const c = clip === 'cast'; squash(g, c ? 1.05 + sin(a) * 0.05 : 1 + sin(a) * 0.05); arms.forEach((m, i) => { m.rotation.z = c ? 0.55 + sin(a + i) * 0.3 : max(-0.05, sin(a + i * 1.8) * 0.3); }); cap.position.y = 2.28 + (c ? abs(sin(a)) * 0.14 : 0); } };
}, 8, 8);

/** One arm of the kraken, coming out of the sand. */
const tentakel = sheet({
  name: 'tentakel', scale: 20, canvas: 84, pitch: 28, centerY: 1, clips: { idle: { frames: 6, fps: 12 } },
  build(k) {
    const skin = k.mat('#c4508c'), pale = k.mat('#ffc0c8'), g = k.group();
    g.add(k.sdf(S.melt(0.14, S.limb([0, -0.1, 0], [0.12, 0.8, 0], 0.32, 0.25), S.limb([0.12, 0.8, 0], [-0.08, 1.5, 0], 0.25, 0.17), S.limb([-0.08, 1.5, 0], [-0.5, 1.75, 0.05], 0.16, 0.08)), (x, y, z) => (z > 0.1 && ((y * 4) % 1) < 0.55 && abs(x - 0.05) < 0.13 ? pale : skin), [[-0.85, -0.3, -0.5], [0.6, 2.1, 0.5]], 0.05));
    return { root: g, pose: ({ a }) => { g.rotation.z = sin(a) * 0.13; g.scale.y = 1 + cos(a) * 0.05; } };
  },
});

export default [krabbe, qualle, seestern, kugelfisch, krake, tentakel];
