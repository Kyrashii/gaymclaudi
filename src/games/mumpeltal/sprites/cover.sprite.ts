import { S, THREE, seeded, sheet, star } from '@sprites';
import a from './mons-a.sprite';
import b from './mons-b.sprite';
import c from './mons-c.sprite';

const { sin, cos, PI } = Math;
const by = (id: string) => [...a, ...b, ...c].find((d) => d.name === `m-${id}`)!;

/** The compartment on the home page: the three first friends listen to the whale who sings the valley to sleep. */
export default sheet({
  name: 'cover', standalone: true, scale: 17.5, canvas: 128, pitch: 20, centerY: 2.1, clips: { idle: { frames: 6, fps: 6 } }, outline: 'none', light: [0.4, 0.75, 0.53],
  build(k) {
    const root = k.group(), rnd = seeded(8);
    const sky = ['#2a2a6e', '#3c3a8a', '#5a4aa0', '#8a5fae', '#d98aae'].map((x) => k.mat(x, { flat: true, soft: true }));
    sky.forEach((m, i) => root.add(k.geo(new THREE.PlaneGeometry(24, 12), m, [0, [9.2, 2.9, 1.5, 0.3, -0.7][i] - (i ? 6 : 0), -9 + i * 0.1])));
    const starM = k.mat('#fff0b0', { flat: true, glow: 1, soft: true }), moonM = k.mat('#ffe9b0', { flat: true, soft: true });
    root.add(k.ball(0.72, moonM, [2.35, 3.1, -7], [1, 1, 0.2]));
    const stars = Array.from({ length: 18 }, () => { const m = k.ball(0.07, starM, [rnd() * 7.4 - 3.7, 1.3 + rnd() * 3.2, -7.5]); root.add(m); return m; });
    const grass = k.mat(['#2f6f62', '#418a68', '#5aa66c', '#7cc474', '#a5dd86'], { soft: true }), far = k.mat(['#3f4f8c', '#4a5f98', '#5a74a4'], { soft: true });
    root.add(k.sdf(S.melt(0.6, S.egg(-3, -1.5, -5, 3.4, 2.5, 1.5), S.egg(2.8, -1.7, -5, 3.6, 2.4, 1.5)), far, [[-7, -4.5, -7], [7, 1.6, -3]], 0.14));
    root.add(k.sdf(S.egg(0, -2.1, 0, 6.4, 2.1, 4.4), grass, [[-6.8, -4.5, -4.8], [6.8, 0.4, 4.8]], 0.12));
    const bloom = ['#ff9dbd', '#ffe08a', '#fff4f0', '#b9a8ff'].map((x) => k.mat(x, { weight: 2 }));
    for (let i = 0; i < 30; i++) { const x = rnd() * 7 - 3.5, z = rnd() * 3.4 - 0.6; root.add(k.ball(0.09, bloom[i % 4], [x, 0.1 - x * x * 0.028 - z * z * 0.055, z])); }
    const put = (id: string, x: number, y: number, z: number, yaw: number, size: number) => { const m = by(id).build(k), box = k.group([x, y, z], m.root); box.rotation.y = yaw; box.scale.setScalar(size); root.add(box); return { m, box, y }; };
    const friends = [put('tulpino', -1.95, -0.05, 0.6, 0.35, 1.12), put('gluehmster', 0.05, 0, 1.25, 0, 1.2), put('pfuetzli', 2, -0.05, 0.6, -0.35, 1.12)], whale = put('walzer', -0.25, 2.25, -3.4, 0.5, 0.95);
    const notes = Array.from({ length: 6 }, (_, i) => { const m = k.cookie(star(4, 0.17, 0.065), 0.05, starM); root.add(m); return { m, i }; });
    return {
      root,
      pose(p) {
        friends.forEach(({ m, box, y }, i) => { m.pose?.({ ...p, clip: 'idle' }); box.position.y = y + Math.max(0, sin(p.a + i * 2.1)) * 0.09; });
        whale.m.pose?.({ ...p, clip: 'idle' }); whale.box.position.y = whale.y + sin(p.a) * 0.1;
        stars.forEach((s, i) => s.scale.setScalar((i + p.frame) % 6 === 0 ? 0.13 : 0.07));
        notes.forEach(({ m, i }) => { const u = (p.t + i / 6) % 1; m.position.set(-2.4 + i * 0.95 + cos(u * PI * 2) * 0.1, 1.25 + u * 1.1 + (i % 2) * 0.3, 0); m.scale.setScalar(sin(u * PI) * 1.1 + 0.01); });
      },
    };
  },
});
