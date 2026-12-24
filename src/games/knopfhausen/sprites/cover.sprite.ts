import { S, THREE, seeded, sheet } from '@sprites';
import { MODELS } from './haeuser';
import { bloom, leaf, PI, sin } from './parts';
import { FURS, HATS, hat, wusel } from './wusel';

/** The compartment on the home page: the boot, its neighbours and a parade of Wusel with a big button. */
export default sheet({
  name: 'cover', standalone: true, scale: 18.5, canvas: 128, pitch: 24, centerY: 1.7, clips: { idle: { frames: 6, fps: 7 } }, outline: 'none', light: [0.45, 0.72, 0.52],
  build(k) {
    const root = k.group(), rnd = seeded(5), flat = (c: string) => k.mat(c, { flat: true, soft: true });
    const [s1, s2, s3, cloud] = ['#7fc9ec', '#a5dcf2', '#d6f1f2', '#ffffff'].map(flat), grass = k.mat(['#4f9a46', '#6bb552', '#86ca60', '#a4dc72', '#c6ee90'], { soft: true }), way = k.mat('#e2bd88', { soft: true }), blade = k.mat(['#3f8f5a', '#4fa866', '#6bbf74', '#86d084', '#a8e09a'], { soft: true });
    root.add(k.geo(new THREE.PlaneGeometry(20, 20, 60, 60), (_x, y) => (y > 2.1 ? s1 : y > 1 ? s2 : s3), [0, 1, -9]));
    for (const [x, y, s] of [[-2.3, 2.9, 0.36], [2.5, 2.6, 0.3]]) root.add(k.ball(s, cloud, [x, y, -6.5], [1.5, 0.9, 0.2]), k.ball(s * 0.8, cloud, [x + s, y - 0.06, -6.5], [1.1, 0.8, 0.2]), k.ball(s * 0.7, cloud, [x - s, y - 0.08, -6.5], [1.1, 0.75, 0.2]));
    root.add(k.sdf(S.egg(0, -2.05, 0, 7, 2.05, 4.6), (x, _y, z) => (Math.abs(z - 1.55 - sin(x * 0.8) * 0.15) < 0.62 ? way : grass), [[-7.4, -4.4, -4.9], [7.4, 0.3, 4.9]], 0.09));
    // Blades of grass as tall as trees show how small everybody is.
    for (let i = 0; i < 15; i++) { const x = -4.4 + i * 0.63 + rnd() * 0.3; if (Math.abs(x) < 1.1) continue; const l = leaf(k, blade, 2.5 + rnd() * 1.6, 0.17); l.position.set(x, -0.6, -4); l.rotation.z = (rnd() - 0.5) * 0.5; root.add(l); }
    const ground = (x: number, z: number) => -0.04 - x * x * 0.021 - z * z * 0.05;
    const put = (n: string, x: number, z: number, s: number, yaw = 0) => { const m = MODELS[n].build(k), r = m instanceof THREE.Object3D ? { root: m, pose: undefined } : m, g = k.group([x, ground(x, z), z], r.root); g.scale.setScalar(s); g.rotation.y = yaw; root.add(g); return r; };
    put('stiefel', -0.05, -0.9, 1.22, 0.12); put('haus-2', -2.6, -1.3, 0.95, 0.25); put('haus-3', 2.95, -1.5, 0.86, -0.2);
    const mill = put('muehle', 2.15, -3, 0.95, -0.1);
    const w = k.mat('#ffffff', { weight: 1.5 }), y = k.mat('#ffd84a', { weight: 2 }), p = k.mat('#ff9dbd', { weight: 1.5 });
    for (let i = 0; i < 13; i++) { const x = rnd() * 6.6 - 3.3, z = i % 2 ? 0.45 + rnd() * 0.2 : 2.5 + rnd() * 0.5, f = bloom(k, i % 3 ? w : p, y, 0.15, 5); f.position.set(x, ground(x, z) + 0.12, z); f.rotation.x = -0.6; root.add(f); }
    const crew = [0, 1, 2, 3].map((i) => { const b = wusel(k, FURS[[0, 2, 3, 4][i]], i === 1), h = hat(k, HATS[[7, 4, 1, 6][i]]), g = k.group([-2.45 + i * 1.62, 0, 1.65], b.root); h.position.y -= 0.52; h.scale.multiplyScalar(0.9); b.body.add(h); g.rotation.y = 0.55; g.scale.setScalar(1.32); root.add(g); return { b, g }; });
    return { root, pose(q) { crew.forEach(({ b, g }, i) => { b.pose({ ...q, clip: i === 1 ? 'dance' : 'walk', a: q.a + i * PI * 0.5 }); g.position.y = ground(g.position.x, 1.65); }); mill.pose?.({ ...q, t: q.t }); } };
  },
});
