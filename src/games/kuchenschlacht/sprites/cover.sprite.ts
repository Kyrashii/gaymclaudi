import { S, THREE, seeded, sheet, type Pose } from '@sprites';
import type { GuestId, TowerId } from '../sim/data';
import { makers as kitchen } from './geraete.sprite';
import { makers as guests } from './gaeste.sprite';
import { PI, cos, sin, wedge } from './parts';

/** The compartment on the home page: a birthday cake, its guards, and somebody getting away with a slice. */
export default sheet({
  name: 'cover', standalone: true, scale: 18.5, canvas: 128, pitch: 26, centerY: 1.1, clips: { idle: { frames: 6, fps: 7 } }, outline: 'none', light: [-0.5, 0.75, 0.5],
  build(k) {
    k.mat('#5b3a48');
    const root = k.group();
    const sky = k.mat('#a9e0f2', { flat: true, soft: true }), sky2 = k.mat('#c9eef4', { flat: true, soft: true }), sky3 = k.mat('#fff0d8', { flat: true, soft: true }), cloud = k.mat('#ffffff', { flat: true, soft: true });
    root.add(k.geo(new THREE.PlaneGeometry(24, 24, 60, 60), (_x, y) => (y > -0.5 ? sky : y > -1.5 ? sky2 : sky3), [0, 0, -9]));
    for (const [x, y, s] of [[-1.2, 0.35, 1], [1.5, 0.5, 0.85], [0.3, -0.7, 0.55]]) root.add(k.sdf(S.melt(0.1, S.ball(0, 0, 0, 0.42 * s), S.ball(0.5 * s, -0.08, 0, 0.32 * s), S.ball(-0.5 * s, -0.08, 0, 0.3 * s)), cloud, [[-1, -0.6, -0.6], [1, 0.6, 0.6]], 0.08, [x, y, -8]));
    const lawn = k.mat(['#4d9a58', '#66b45c', '#84c866', '#a3da78', '#c4ec92'], { soft: true }), dark = k.mat(['#3f8a55', '#56a55a', '#6fbb60', '#90ce72', '#b2e28c'], { soft: true }), red = k.mat('#ee6f7f', { soft: true }), white = k.mat('#fff8ee', { soft: true });
    root.add(k.sdf(S.melt(0.8, S.egg(0, -2.2, -1, 8, 2.2, 5), S.egg(3.4, -1.6, -4, 3, 2.4, 2), S.egg(-3.2, -1.6, -4, 3, 2.2, 2)), (x, y, z) => (Math.abs(x) < 2.75 && z > -1.7 && z < 2.1 && y > -1 ? ((Math.floor(x * 1.7 + 50) + Math.floor(z * 1.7 + 50)) % 2 ? red : white) : (Math.floor(x * 0.9 + 50) + Math.floor(z * 0.9 + 50)) % 2 ? lawn : dark), [[-6.5, -4.6, -6.5], [6.5, 1.4, 3.8]], 0.12));
    const bark = k.mat('#7d5648'), leaf = k.mat('#58a85a'), light = k.mat('#8fd06a');
    for (const [x, z, s, seed] of [[-3.3, -3.2, 1.3, 3], [3.5, -3.3, 1.2, 9]]) {
      const r = seeded(seed), balls = Array.from({ length: 8 }, () => S.ball((r() - 0.5) * 1.6, 1.9 + r() * 0.9, (r() - 0.5) * 1.1, 0.44 + r() * 0.2));
      const t = k.group([x, -0.2, z], k.sdf(S.limb([0, 0, 0], [0, 1.6, 0], 0.24, 0.16), bark, [[-0.5, -0.3, -0.5], [0.5, 1.9, 0.5]], 0.07), k.sdf(S.melt(0.12, ...balls), (a, b, c) => (sin(a * 8) * sin(b * 9) * sin(c * 8) > 0.38 ? light : leaf), [[-1.7, 0.9, -1.5], [1.7, 3.6, 1.5]], 0.08)); t.scale.setScalar(s); root.add(t);
    }
    // The cake.
    const m = { cream: k.mat('#fff1ea'), sponge: k.mat('#f0c07a'), jam: k.mat('#e4405f'), drip: k.mat('#ffb0c8') }, plate = k.mat('#8fd0c8'), pure = k.mat('#ffffff'), cherry = k.mat('#dd2f4c', { weight: 1.3 }), flame = k.mat(['#f08a3a', '#ffb347', '#ffd76e', '#fff0a8', '#ffffff'], { glow: 1, soft: true });
    const cake = k.group([0.05, 0, -0.35], k.lathe([[0.01, 0], [0.5, 0], [0.2, 0.2], [0.2, 0.4], [1.2, 0.46], [1.24, 0.54], [0.01, 0.54]], plate)); root.add(cake);
    for (let i = 1; i < 10; i++) { const st = PI / 5, a = -PI / 2 + 0.75 + i * st; const p = k.group([0, 0.54, 0], wedge(k, 1.04, 0.66, a - st / 2, a + st / 2, m), k.ball(0.14, pure, [cos(a) * 0.82, 0.72, -sin(a) * 0.82]), k.ball(0.12, cherry, [cos(a) * 0.82, 0.88, -sin(a) * 0.82])); cake.add(p); }
    const top = k.group([0, 1.2, 0], k.lathe([[0.01, 0], [0.56, 0], [0.58, 0.42], [0.5, 0.48], [0.01, 0.48]], (_x, y) => (y > 0.32 ? m.drip : m.cream))); cake.add(top);
    const lights: THREE.Object3D[] = []; for (const [x, z] of [[-0.28, 0.1], [0.28, 0.1], [0, -0.2]]) { const f = k.ball(0.1, flame, [x, 0.98, z]); lights.push(f); top.add(k.tube(0.06, 0.06, 0.4, (_x, y) => (Math.floor(y * 11) % 2 ? pure : cherry), [x, 0.46, z], 10), f); }
    // Guards.
    const guards = ([['toaster', 2, -1.55, 0.95, 1.12], ['tee', 0, 1.75, 0.75, 1.1], ['nuss', 0, 2.45, -0.75, 1.1], ['honig', 0, -2.35, -0.6, 1.05]] as [TowerId, 0 | 2, number, number, number][]).map(([id, s, x, z, by]) => { const g = kitchen[id](k, s), box = k.group([x, -0.12, z], g.body); box.scale.setScalar(by); root.add(box); return g; });
    // Guests: an ant with a slice, a wasp, a mouse watching.
    const cast = ([['ameise', 0.55, 1.75, 0.9, 1.15], ['wespe', -1.35, -0.6, 0.6, 1.05], ['maus', -0.4, 2.05, -0.35, 0.95]] as [GuestId, number, number, number, number][]).map(([id, x, z, yaw, by], i) => { const g = guests[id](k), box = k.group([x, id === 'wespe' ? 1.45 : -0.18, z], g.root); box.rotation.y = yaw; box.scale.setScalar(by); root.add(box); return { g, i }; });
    const loot = k.group([0.5, 0.95, 1.7], wedge(k, 0.66, 0.36, -0.42, 0.42, m), k.ball(0.09, cherry, [0.42, 0.42, 0])); loot.rotation.y = -0.7; root.add(loot);
    return { root, pose(p: Pose) {
      guards.forEach((g, i) => (i === 0 ? g.serve?.(p.t) : g.idle?.({ ...p, a: p.a + i })));
      for (const { g, i } of cast) { g.face.happy(false); g.pose({ ...p, clip: 'lauf', t: (p.t + i * 0.3) % 1, a: p.a + i * 1.7 }); }
      loot.position.y = 0.95 + Math.abs(sin(p.a)) * 0.07; lights.forEach((f, i) => f.scale.set(0.08, 0.13 + sin(p.a * 2 + i * 2) * 0.03, 0.08));
    } };
  },
});
