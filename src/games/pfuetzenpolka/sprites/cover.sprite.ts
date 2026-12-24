import { S, THREE, seeded, sheet } from '@sprites';
import { member } from './parts';

const { sin, cos, PI, abs } = Math;

/** The compartment on the home page: the band plays in a puddle while drops land on the drum. */
export default sheet({
  name: 'cover', standalone: true, scale: 19, canvas: 128, pitch: 16, centerY: 1.5, clips: { idle: { frames: 8, fps: 8 } }, outline: 'none', light: [0.4, 0.75, 0.5],
  build(k) {
    const root = k.group(), rnd = seeded(3), s1 = k.mat('#3f6fb0', { flat: true, soft: true }), s2 = k.mat('#5b94c9', { flat: true, soft: true }), s3 = k.mat('#86bfe0', { flat: true, soft: true });
    root.add(k.geo(new THREE.PlaneGeometry(16, 16, 80, 80), (x, y) => { const h = y + sin(x * 1.3) * 0.16; return h > 2 ? s1 : h > 0.6 ? s2 : s3; }, [0, 1, -8]));
    ['#ff8f9f', '#ffc27a', '#ffe88a', '#9fe0a8', '#8fd0f5', '#c0a8f0'].forEach((c, i) => root.add(k.torus(2.75 - i * 0.18, 0.1, k.mat(c, { flat: true, soft: true }), [0, 0.9, -7])));
    const cl = k.mat(['#9cc0dc', '#c4dcee', '#e2f0fa', '#ffffff', '#ffffff'], { soft: true }), cloud = (x: number, y: number, s: number) => { const g = k.sdf(S.melt(0.15, S.ball(0, 0.2, 0, 0.6), S.ball(-0.7, 0, 0, 0.45), S.ball(0.7, 0.02, 0, 0.48), S.egg(0, -0.15, 0, 1.2, 0.25, 0.4)), cl, [[-1.6, -0.6, -0.8], [1.6, 1, 0.8]], 0.08, [x, y, -6]); g.scale.setScalar(s); return g; };
    const clouds = [cloud(-2.5, 3.7, 1.1), cloud(2.3, 4, 1.25)]; root.add(...clouds);
    const grass = k.mat('#6dbf74', { soft: true }), water = k.mat(['#2f7fb0', '#45a0cc', '#6cc4e4', '#a5e3f2', '#ffffff'], { soft: true }); root.add(k.ball(5, grass, [0, -1.35, -2.6], [1.3, 0.3, 0.5]), k.ball(4.2, water, [0, -0.5, 1.2], [1.1, 0.1, 0.62]));
    const ripples = [0, 1, 2].map((i) => { const t = k.torus(0.6, 0.05, k.mat('#d8f5fc', { flat: true, soft: true }), [[-2.3, 0, 2.9], [2.1, 0, 3], [0.2, 0, 3.6]][i] as [number, number, number]); t.rotation.x = PI / 2; root.add(t); return t; });
    const place = (id: Parameters<typeof member>[1], x: number, z: number, yaw: number, s: number) => { const m = member(k, id), g = k.group([x, -0.05, z], m.root); g.rotation.y = yaw; g.scale.setScalar(s); root.add(g); return { m, g }; };
    const band = [place('frosch', -1.95, 0.6, 0.3, 1.12), place('ente', 2, 0.6, 0.35, 1.12), place('otter', 0.62, -1.5, -0.05, 1.2), place('axolotl', -0.1, 1.9, 0.05, 1.18)];
    const blue = k.mat(['#2f7fd0', '#55aaf0', '#8fd0ff', '#d0f0ff', '#ffffff'], { soft: true }), gold = k.mat('#ffd23f'), drop = (m: typeof blue, s: number) => { const g = k.sdf(S.melt(0.12, S.ball(0, 0, 0, 0.3), S.limb([0, 0.1, 0], [0, 0.6, 0], 0.2, 0.02)), m, [[-0.5, -0.45, -0.5], [0.5, 0.8, 0.5]], 0.05); g.scale.setScalar(s); root.add(g); return g; };
    const drops = Array.from({ length: 9 }, (_, i) => ({ g: drop(i % 4 === 1 ? gold : blue, 0.7 + rnd() * 0.45), x: -3 + (i * 6) / 8, o: (i * 5) / 8 % 1, z: i % 2 ? 2.4 : -3 }));
    const note = k.mat('#fff3d6', { flat: true, soft: true }), tunes = [0, 1].map((i) => { const g = k.group([0, 0, 0], k.ball(0.17, note, [0, 0, 0], [1.2, 0.9, 0.5]), k.box(0.08, 0.7, 0.08, note, [0.15, 0.35, 0]), k.box(0.26, 0.13, 0.08, note, [0.26, 0.64, 0])); root.add(g); return { g, i }; });
    return { root, pose(p) {
      band.forEach(({ m, g }, i) => { const a = p.a + i * 1.6; m.pose?.({ ...p, clip: i === 1 ? 'long' : 'idle', a, frame: i === 3 ? p.frame % 3 : p.frame % 4 }); g.position.y = -0.05 + abs(sin(p.a + i * 0.8)) * 0.13; });
      drops.forEach(({ g, x, o, z }) => { const u = (p.t + o) % 1; g.position.set(x, 5.3 - u * 6, z); });
      ripples.forEach((r, i) => { const u = (p.t + i / 3) % 1; r.scale.set(0.4 + u * 1.1, 0.4 + u * 1.1, 0.15); r.visible = u < 0.8; });
      tunes.forEach(({ g, i }) => { const u = (p.t + i * 0.5) % 1; g.position.set((i ? 2.7 : -1.1) + sin(u * 6) * 0.2, 2.7 + u * 1, 1); g.scale.setScalar(sin(u * PI) * 1.2 + 0.01); });
      clouds.forEach((c, i) => { c.position.x = (i ? 2.3 : -2.5) + cos(p.a) * 0.1; });
    } };
  },
});
