import { S, THREE, seeded, sheet, star } from '@sprites';
import heroes from './mirle.sprite';
import foes from './foes.sprite';
import folk from './folk.sprite';
import { heartShape } from './parts';

const { sin, cos, PI } = Math;
const by = (name: string) => [...heroes, ...foes, ...folk].flat().find((d) => d.name === name)!;

/** The compartment on the home page: Mirle holds the needle up, the valley watches. */
export default sheet({
  name: 'cover', standalone: true, scale: 17.5, canvas: 128, pitch: 24, centerY: 1.75, clips: { idle: { frames: 6, fps: 6 } }, outline: 'none', light: [0.45, 0.72, 0.52],
  build(k) {
    const root = k.group(), rnd = seeded(9);
    const sky = k.mat('#8fd3ea', { flat: true, soft: true }), sky2 = k.mat('#b5e4ea', { flat: true, soft: true }), sky3 = k.mat('#dcf3dc', { flat: true, soft: true }), cloud = k.mat('#ffffff', { flat: true, soft: true });
    const grass = k.mat(['#3f8a55', '#57a452', '#78bd58', '#9bd46a', '#c4ea87'], { soft: true }), far = k.mat(['#4f9c86', '#63b08f', '#7dc49a', '#98d6a8', '#b5e6b8'], { soft: true }), path = k.mat('#e2bd86', { soft: true });
    root.add(k.geo(new THREE.PlaneGeometry(20, 20, 80, 80), (_x, y) => (y > 1.5 ? sky : y > 0.6 ? sky2 : sky3), [0, 1, -8]));
    const clouds = [[-2.3, 2.6, 0.5], [2.4, 2.1, 0.42]].map(([x, y, s]) => { const c = k.group([x, y, -7], k.ball(s, cloud, [0, 0, 0], [1.3, 0.8, 0.2]), k.ball(s * 0.8, cloud, [s, -0.08, 0], [1.2, 0.7, 0.2]), k.ball(s * 0.7, cloud, [-s, -0.1, 0], [1.2, 0.7, 0.2])); root.add(c); return c; });
    root.add(k.sdf(S.melt(0.6, S.egg(-2.4, -0.7, -5.4, 2.6, 2.1, 1), S.egg(2.6, -0.9, -5.4, 2.8, 2.5, 1)), far, [[-6, -3, -6.6], [6, 2.4, -4.2]], 0.12));
    root.add(k.sdf(S.melt(0.8, S.egg(0, -2.05, -0.4, 6, 2.05, 4), S.egg(2.8, -1.4, -3, 2.6, 2, 2), S.egg(-3, -1.4, -3, 2.4, 1.9, 2)), (x, y, z) => (Math.abs(x - 0.1 - sin(z * 0.9) * 0.6) < 0.5 && z > -2 && y > -0.8 ? path : grass), [[-6.6, -4.4, -5.4], [6.6, 1.4, 4]], 0.12));
    // The Old Linden with the heart in her crown.
    const bark = k.mat('#7a5240'), leaf = k.mat('#58ad52'), leaf2 = k.mat('#a4dc6c'), heart = k.mat(['#e05a78', '#ff86a0', '#ffb0bd', '#ffd9dc', '#ffffff'], { glow: 0.8, soft: true });
    const tree = k.group([-1.75, 0, -2.4], k.sdf(S.melt(0.2, S.limb([0, -0.2, 0], [0.05, 1.6, 0], 0.42, 0.3), S.limb([0, 0, 0], [-0.7, -0.2, 0.2], 0.25, 0.1), S.limb([0, 0, 0], [0.7, -0.2, 0.2], 0.25, 0.1)), bark, [[-1.1, -0.5, -0.6], [1.1, 2, 0.6]], 0.07));
    const parts = Array.from({ length: 11 }, () => S.ball((rnd() - 0.5) * 2.7, 2.3 + rnd() * 0.95, (rnd() - 0.5) * 1.1, 0.55 + rnd() * 0.24));
    tree.add(k.sdf(S.melt(0.14, ...parts), (a, b, c) => (sin(a * 7) * sin(b * 8) * sin(c * 7) > 0.3 ? leaf2 : leaf), [[-2.4, 1.2, -1.6], [2.4, 4.4, 1.6]], 0.08));
    const core = heartShape(k, heart, 0.95, 0.4); core.position.set(0.15, 2.5, 1.25); tree.add(core); root.add(tree);
    const bloom = [k.mat('#ff9dbd', { weight: 2 }), k.mat('#ffffff', { weight: 2 }), k.mat('#ffe08a', { weight: 2 })];
    for (let i = 0; i < 30; i++) { const x = rnd() * 6.4 - 3.2, z = rnd() * 3 - 0.8, y = -0.02 - x * x * 0.034 - z * z * 0.05; if (Math.abs(x - 0.2) < 0.9) continue; root.add(k.ball(0.09, bloom[i % 3], [x, y + 0.14, z])); }

    const hero = by('mirle').build(k); hero.root.rotation.y = 0.28; const box = k.group([0.35, 0, 1], hero.root); box.scale.setScalar(1.42); root.add(box);
    const guests = ([['tropf', 2.5, 0.35, -0.6, 1.15], ['moos', -1.55, 1.25, 0.5, 1.5], ['distel', 2.2, -1.7, -0.5, 1.1]] as const).map(([n, x, z, yaw, s], i) => { const g = by(n).build(k), b = k.group([x, -0.12, z], g.root); b.rotation.y = yaw; b.scale.setScalar(s); root.add(b); return { g, i, n }; });
    const spark = k.mat('#fff0b0', { flat: true, glow: 1, soft: true }), sparks = Array.from({ length: 7 }, (_, i) => { const m = k.cookie(star(4, 0.17, 0.06), 0.05, spark); root.add(m); return { m, x: -1.6 + cos(i * 2.4) * (0.9 + (i % 3) * 0.35), y: 2.5 + sin(i * 2.4) * 0.8, z: -0.4 }; });
    return {
      root,
      pose(p) {
        hero.pose?.({ ...p, clip: 'idle' });
        for (const { g, i, n } of guests) g.pose?.({ ...p, clip: n === 'moos' ? 'idle' : 'move', t: (p.t + i * 0.3) % 1, a: p.a + i * 1.9 });
        core.scale.setScalar(1 + sin(p.a) * 0.09); clouds.forEach((c, i) => { c.position.x += sin(p.a + i) * 0.02; });
        sparks.forEach((s, i) => { const u = (p.t + i / 7) % 1; s.m.position.set(s.x + sin(u * 6 + i) * 0.12, s.y - 0.5 + u * 1.3, s.z); s.m.scale.setScalar(sin(u * PI) * 1.1 + 0.01); });
      },
    };
  },
});
