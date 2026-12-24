import { S, THREE, sheet } from '@sprites';
import { boat } from './boot.sprite';
import { LOOKS, folk } from './leute.sprite';

const { sin, cos, PI, abs } = Math;
/** Evening at sea: Pelle in the Walnuss, a shadow below that is far bigger than the boat. */
const cover = sheet({
  name: 'cover', standalone: true, scale: 19, canvas: 128, pitch: 8, centerY: 1.5, clips: { idle: { frames: 6, fps: 6 } }, outline: 'none', light: [-0.4, 0.75, 0.55],
  build(k) {
    const root = k.group(), flat = (c: string, glow = 0) => k.mat(c, { flat: true, soft: true, glow }), sky = ['#ffe2a8', '#ffc79a', '#ff9f98', '#c98ac0', '#7a7ac8', '#4f5fb0'].map((c) => flat(c));
    root.add(k.geo(new THREE.PlaneGeometry(22, 22, 80, 160), (x, y) => sky[Math.max(0, Math.min(5, Math.floor((y - 0.6 + sin(x * 1.3) * 0.12) / 0.62)))], [0, 1, -11]));
    const sun = flat('#fff6c8', 1), halo = flat('#ffeab0', 1); root.add(k.ball(1.25, halo, [1.7, 1.75, -10.6], [1, 1, 0.05]), k.ball(1, sun, [1.7, 1.75, -10.4], [1, 1, 0.05]));
    const far = k.mat('#8a6ab0', { soft: true }), tower = k.mat('#fff0e0', { soft: true }), red = k.mat('#e8605a', { soft: true }), lamp = k.mat('#fff0a8', { glow: 1, flat: true, soft: true });
    root.add(k.ball(1.1, far, [-2.35, 0.55, -7], [1.35, 0.6, 0.5]), k.ball(0.7, far, [-3.2, 0.6, -7.2], [1.2, 0.9, 0.5]), k.tube(0.24, 0.17, 1.15, (_x, y) => (y % 0.46 < 0.23 ? red : tower), [-2.3, 1.1, -7]), k.ball(0.17, lamp, [-2.3, 2.36, -7]), k.tube(0.24, 0.02, 0.26, red, [-2.3, 2.45, -7]));
    const seaA = ['#3f8fc0', '#4fa8d0', '#ffc890'].map((c) => k.mat(c, { soft: true })), waves = [0, 1, 2, 3].map((i) => { const m = k.sdf((x, y, z) => Math.max(y - sin(x * (1.6 - i * 0.12) + i * 2) * 0.1 - 0.02, -y - 3, abs(z) - 0.32), (x, y) => (y > sin(x * (1.6 - i * 0.12) + i * 2) * 0.1 - 0.1 ? (i < 2 ? seaA[2] : seaA[1]) : seaA[0]), [[-7.4, -3, -0.36], [7.4, 0.2, 0.36]], 0.1, [0, 0.62 - i * 0.24, -4.6 + i * 1.9]); root.add(m); return m; });
    // The deep, seen through the front pane of the water.
    const pane = ['#2f86b8', '#2a6ca4', '#28558c', '#263f74'].map((c) => flat(c)), giant = flat('#1f3868'), eye = flat('#ffe9a0', 1), ray = flat('#4a9cc8');
    root.add(k.geo(new THREE.PlaneGeometry(12, 5, 120, 60), (x, y) => (abs(((x + y * 0.6 + 9) % 2.3) - 0.35) < 0.22 && y > -0.6 ? ray : pane[Math.max(0, Math.min(3, Math.floor((0.9 - y + sin(x * 2) * 0.05) / 0.52)))]), [0, -2.25, 2]));
    const whale = k.group([0.1, -1.05, 2.3], k.sdf(S.melt(0.3, S.egg(0.3, 0, 0, 1.75, 0.62, 0.1), S.egg(-1.7, 0.12, 0, 0.8, 0.2, 0.08), S.egg(-2.45, 0.35, 0, 0.35, 0.4, 0.06), S.egg(0.5, -0.5, 0, 0.5, 0.2, 0.06)), giant, [[-3, -1, -0.2], [2.4, 1, 0.2]], 0.06), k.ball(0.1, eye, [1.45, 0.1, 0.12], [1, 1, 0.3])); root.add(whale);
    const b = boat(k, 1), hull = k.group([0, 0, 0], b.g); hull.rotation.y = PI / 2 - 0.25;
    const p = folk(k, LOOKS.pelle), seat = k.group([0.36, 0.16, 0.14], p.root); p.root.scale.setScalar(0.98); p.root.rotation.y = 0.42;
    const cane = k.mat('#c98a4f', { soft: true }), rod = k.group([0.72, 0.9, 0.62], k.sdf(S.limb([-0.2, -0.12, 0], [1.05, 0.95, 0], 0.05, 0.022), cane, [[-0.4, -0.3, -0.1], [1.2, 1.1, 0.1]], 0.03));
    const ship = k.group([-0.55, 0.18, 0.4], hull, seat, rod); ship.scale.setScalar(1.36); root.add(ship);
    const line = flat('#fff6e0'), bob = k.ball(0.11, k.mat('#ff5a4a', { soft: true })), string = k.tube(0.03, 0.03, 2.05, line, [0, 0, 0], 4); root.add(bob, string);
    const spark = Array.from({ length: 7 }, (_, i) => { const m = k.group([-3 + i * 0.95, -0.35 - (i % 3) * 0.5, 2.4], k.ball(0.055, sun)); root.add(m); return m; });
    return { root, pose(q) {
      p.pose({ ...q, clip: 'idle' }); p.arms.forEach((a, i) => a.rotation.set(-1.25, 0, i ? 0.15 : 0.5)); const s = sin(q.a);
      ship.rotation.z = s * 0.045; ship.position.y = 0.18 + s * 0.06; rod.rotation.z = s * 0.05; whale.position.x = 0.1 + cos(q.a) * 0.1; whale.position.y = -1.05 + s * 0.04;
      waves.forEach((w, i) => { w.position.x = sin(q.a + i * 1.2) * 0.2; }); bob.position.set(1.86, 0.42 + s * 0.05, 1.6); string.position.set(1.86, 0.48 + s * 0.05, 1.6);
      spark.forEach((m, i) => m.scale.setScalar(0.4 + 0.6 * abs(sin(q.a / 2 + i)))); b.cloth.scale.x = 1 + cos(q.a) * 0.15;
    } };
  },
});
export default [cover];
