import { S, THREE, sheet, type Pose } from '@sprites';
import { hilde } from './hilde';
import { tier } from './tiere';

const { sin, cos, abs } = Math;
/** The compartment on the home page: Hilde in full flight, the team behind her, a sunny pitch. */
export default sheet({
  name: 'cover', standalone: true, scale: 20, canvas: 128, pitch: 22, centerY: 1.7, clips: { idle: { frames: 8, fps: 9 } }, outline: 'none', light: [-0.5, 0.8, 0.5],
  build(k) {
    const root = k.group(), g1 = k.mat('#7ccb5c', { soft: true }), g2 = k.mat('#94db6e', { soft: true }), chalk = k.mat('#ffffff', { soft: true, flat: true }), sky = k.mat('#9fdcf7', { flat: true, soft: true }), sky2 = k.mat('#bfeafb', { flat: true, soft: true }), cloud = k.mat('#ffffff', { soft: true });
    root.add(k.geo(new THREE.PlaneGeometry(30, 20, 60, 60), (_x, y) => (y > 0.8 ? sky : sky2), [0, 4, -9]));
    root.add(k.sdf(S.box(0, -0.5, 0, 8, 0.5, 8, 0.05), (x, _y, z) => (abs(Math.hypot(x, z + 0.4) - 3.1) < 0.09 ? chalk : Math.floor((z + 20) / 1.5) % 2 ? g1 : g2), [[-8.2, -1.2, -8.2], [8.2, 0.2, 8.2]], 0.16));
    for (const [x, y, s] of [[-2.6, 5.4, 0.55], [2.5, 6.1, 0.45]] as const) root.add(k.group([x, y, -8], k.ball(s, cloud), k.ball(s * 0.75, cloud, [s, -0.08, 0]), k.ball(s * 0.7, cloud, [-s, -0.08, 0])));
    const post = k.mat('#fffdf6'), net = k.mat('#d3e4f0', { flat: true, soft: true }); root.add(k.tube(0.09, 0.09, 2.7, post, [-2.3, 0, -3.4]), k.tube(0.09, 0.09, 2.7, post, [2.3, 0, -3.4]), k.box(4.75, 0.18, 0.18, post, [0, 2.7, -3.4])); for (let i = 1; i < 11; i++) root.add(k.box(0.045, 2.6, 0.03, net, [-2.3 + i * 0.418, 1.3, -3.8])); for (let j = 1; j < 6; j++) root.add(k.box(4.6, 0.045, 0.03, net, [0, j * 0.45, -3.8]));
    // The box has no colours to dye, so the cover paints its own shirts.
    const farbig = (id: string, a: string, b: string) => { const vorher = k.mats.length, r = tier(k, id), A = k.mat(a), B = k.mat(b); k.mats.slice(vorher).forEach((m) => { if (m.ramp[4] === '#ff00ff') m.ramp = A.ramp; else if (m.ramp[4] === '#00ffff') m.ramp = B.ramp; }); return r; };
    const cast = ([['pieks', -1.55, 1.15, 0.35, 1.18], ['flitzi', 1.6, 1.05, -0.4, 1.12], ['hopsi', 2.55, -1.2, -0.45, 1], ['lotti', -2.5, -1.2, 0.4, 1]] as const).map(([id, x, z, yaw, s]) => { const r = farbig(id, id === 'hopsi' ? '#4f8fe0' : '#e8505a', '#fff4e0'), g = k.group([x, 0, z], r.root); g.scale.setScalar(s); g.rotation.y = yaw; root.add(g); return r; });
    const bee = hilde(k), fly = k.group([0, 2.35, 1.6], bee.root); fly.scale.setScalar(1.75); fly.rotation.y = -0.25; root.add(fly);
    return { root, pose(p: Pose) { cast.forEach((r, i) => r.pose({ ...p, clip: 'jubel', a: p.a + i * 1.7, t: ((p.t + i * 0.27) % 1) } as Pose)); bee.pose({ ...p, clip: 'flug', a: p.a * 4 }); fly.position.y = 2.3 + sin(p.a) * 0.16; fly.rotation.z = cos(p.a) * 0.08; } };
  },
});
