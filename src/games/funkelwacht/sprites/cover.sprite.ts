import { S, THREE, seeded, sheet, star } from '@sprites';
import heroes from './heroes.sprite';
import foes from './grummel.sprite';

const { sin, cos, PI } = Math;
const by = (name: string) => [...heroes, ...foes].find((d) => d.name === name)!;

/** The compartment on the home page: Fips lights a lantern while the Grummel peek in. */
export default sheet({
  name: 'cover', standalone: true, scale: 17.5, canvas: 128, pitch: 24, centerY: 1.75, clips: { idle: { frames: 6, fps: 6 } }, outline: 'none', light: [0.45, 0.72, 0.52],
  build(k) {
    const root = k.group(), rnd = seeded(4);
    const sky = k.mat(['#1b1740', '#241f55', '#2f2a6b', '#3d3784', '#4c469c'], { flat: true, soft: true }), sky2 = k.mat('#3a357c', { flat: true, soft: true }), sky3 = k.mat('#514a9e', { flat: true, soft: true });
    const starM = k.mat('#fff0b0', { flat: true, glow: 1, soft: true }), moonM = k.mat('#ffe9a8', { flat: true, soft: true }), moonD = k.mat('#f3cf7c', { flat: true, soft: true });
    const grass = k.mat(['#1f4a55', '#2b655f', '#3d8566', '#5faa6d', '#8fcf7c'], { soft: true }), path = k.mat('#8d7a86', { soft: true });
    root.add(k.geo(new THREE.PlaneGeometry(20, 20, 80, 80), (_x, y) => (y > 1.35 ? sky : y > 0.35 ? sky2 : sky3), [0, 1, -8]));
    root.add(k.ball(0.95, (x, y) => (Math.hypot(x + 0.35, y - 0.2) < 0.22 || Math.hypot(x - 0.3, y + 0.35) < 0.17 || Math.hypot(x - 0.42, y - 0.42) < 0.12 ? moonD : moonM), [-0.55, 1.95, -6], [1, 1, 0.2]));
    const stars = Array.from({ length: 16 }, () => { const m = k.ball(0.075, starM, [rnd() * 7 - 3.5, 0.2 + rnd() * 2.3, -6.5]); root.add(m); return m; });
    // Rounded hill as a stage.
    root.add(k.sdf(S.melt(0.8, S.egg(0, -2.05, -0.4, 6, 2.05, 4), S.egg(2.6, -1.4, -3, 2.8, 2.2, 2), S.egg(-3, -1.4, -3, 2.4, 1.9, 2)), (x, y, z) => (Math.abs(x - 0.25 - sin(z * 0.9) * 0.5) < 0.5 && z > -2 && y > -0.8 ? path : grass), [[-6.6, -4.4, -5.4], [6.6, 1.4, 4]], 0.12));
    const bark = k.mat('#5b4358'), leaf = k.mat('#34706d'), leaf2 = k.mat('#5b9c78');
    for (const [x, z, s] of [[-3, -2.4, 1.25], [3.35, -2.7, 1.3]]) {
      const t = k.group([x, 0.2, z], k.sdf(S.limb([0, 0, 0], [0.05, 1.7, 0], 0.26, 0.17), bark, [[-0.5, -0.3, -0.5], [0.5, 2, 0.5]], 0.07));
      const parts = Array.from({ length: 8 }, () => S.ball((rnd() - 0.5) * 1.7, 2.3 + rnd() * 0.9, (rnd() - 0.5) * 1.2, 0.45 + rnd() * 0.2));
      t.add(k.sdf(S.melt(0.12, ...parts), (a, b, c) => (sin(a * 8) * sin(b * 9) * sin(c * 8) > 0.38 ? leaf2 : leaf), [[-1.9, 1.2, -1.6], [1.9, 4.2, 1.6]], 0.08));
      t.scale.setScalar(s); root.add(t);
    }
    const bloom = [k.mat('#ff9dbd', { weight: 2 }), k.mat('#c9bfff', { weight: 2 }), k.mat('#ffe08a', { weight: 2 })];
    for (let i = 0; i < 22; i++) { const x = rnd() * 6.4 - 3.2, z = rnd() * 3 - 0.8, y = -0.02 - (x * x) * 0.034 - z * z * 0.05; if (Math.abs(x - 0.2) < 0.75) continue; root.add(k.ball(0.09, bloom[i % 3], [x, y + 0.14, z])); }

    // Lantern post.
    const wood = k.mat('#7b5a55'), iron = k.mat('#4d466b'), glow = k.mat(['#f08a3a', '#ffb347', '#ffd76e', '#fff0a8', '#ffffff'], { glow: 1, soft: true });
    root.add(k.tube(0.13, 0.1, 3.4, wood, [1.55, -0.1, -0.6], 10));
    const arm = k.tube(0.07, 0.06, 0.95, wood, [1.55, 3.05, -0.6], 8); arm.rotation.z = PI / 2; root.add(arm);
    const lamp = k.group([0.8, 2.98, -0.6], k.ball(0.38, glow, [0, -0.6, 0], [1, 1.1, 1]), k.tube(0.42, 0.08, 0.28, iron, [0, -0.3, 0], 14), k.tube(0.24, 0.28, 0.1, iron, [0, -1.08, 0], 14)); root.add(lamp);

    const fox = by('fox').build(k); fox.root.rotation.y = 0.3; const foxBox = k.group([-0.42, 0, 1.1], fox.root); foxBox.scale.setScalar(1.28); root.add(foxBox);
    const guests = ([['grummel', -2.5, 0.9, 0.75, 0.95], ['motte', 2.55, 0.75, -1.15, 1], ['grummel', 2.4, -0.15, -0.55, 0.85], ['schnarchpilz', -1.95, -1.5, 0.4, 0.95]] as const).map(([n, x, z, yaw, s], i) => { const g = by(n).build(k), b = k.group([x, n === 'motte' ? 1.2 : -0.15, z], g.root); b.rotation.y = yaw; b.scale.setScalar(s); root.add(b); return { g, i }; });
    const sparks = Array.from({ length: 7 }, (_, i) => { const m = k.cookie(star(4, 0.16, 0.06), 0.05, starM); root.add(m); return { m, x: 0.8 + cos(i * 2.4) * (0.5 + (i % 3) * 0.35), y: 2.4 + sin(i * 2.4) * 0.7, z: 0.2 }; });
    return {
      root,
      pose(p) {
        fox.pose?.({ ...p, clip: 'idle' });
        for (const { g, i } of guests) g.pose?.({ ...p, clip: 'move', t: (p.t + i * 0.3) % 1, a: p.a + i * 1.9 });
        lamp.rotation.z = sin(p.a) * 0.1;
        stars.forEach((s, i) => s.scale.setScalar((i + p.frame) % 6 === 0 ? 0.13 : 0.075));
        sparks.forEach((s, i) => { const u = (p.t + i / 7) % 1; s.m.position.set(s.x + sin(u * 6 + i) * 0.12, s.y - 0.5 + u * 1.3, s.z); s.m.scale.setScalar(sin(u * PI) * 1.1 + 0.01); });
      },
    };
  },
});

