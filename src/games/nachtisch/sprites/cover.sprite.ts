import { THREE, seeded, sheet, star } from '@sprites';
import bommel from './bommel.sprite';
import guards from './waechter.sprite';
import { soft } from './parts';

const { sin, PI } = Math, by = (l: any[], name: string) => l.flat().find((d) => d.name === name)!;
/** The compartment on the home page: Bommel tiptoes past with full cheeks, Mikado dreams on. */
export default sheet({
  name: 'cover', standalone: true, scale: 23.5, canvas: 128, pitch: 21, centerY: 1.62, clips: { idle: { frames: 6, fps: 6 } }, outline: 'none', light: [-0.5, 0.75, 0.5],
  build(k) {
    const root = k.group(), rnd = seeded(5), wall = k.mat('#4f4a8f', { flat: true, soft: true }), wall2 = k.mat('#5a55a0', { flat: true, soft: true }), base = k.mat('#8f7fc0', { soft: true }), a = k.mat('#c98a6a', { soft: true }), b = k.mat('#b87a60', { soft: true }), rug = k.mat('#d9596a', { soft: true }), rug2 = k.mat('#ffb09a', { soft: true });
    root.add(k.geo(new THREE.PlaneGeometry(14, 8, 90, 40), (x) => (Math.floor((x + 20) * 1.6) % 2 ? wall : wall2), [0, 3, -3.2]), soft(k, 12, 0.5, 0.3, base, [0, 0, -3], 0.05));
    root.add(k.geo(new THREE.PlaneGeometry(14, 9, 120, 90).rotateX(-PI / 2) as any, (x, _y, z) => { const r = Math.hypot(x * 0.62, z - 1); return r < 1.55 ? (r > 1.3 ? rug2 : rug) : Math.floor((z + 20) * 1.4) % 2 ? a : b; }, [0, 0, 0]));
    // The hole in the skirting board, warm and waiting.
    const glow = k.mat('#ffcf6e', { glow: 1, flat: true, soft: true }), rim = k.mat('#8a5040', { soft: true }), dark = k.mat('#ff9f4a', { glow: 1, flat: true, soft: true });
    root.add(k.ball(0.75, rim, [-1.75, 0.35, -2.85], [1, 1.25, 0.1]), k.ball(0.6, glow, [-1.75, 0.32, -2.78], [1, 1.25, 0.1]), k.ball(0.38, dark, [-1.75, 0.2, -2.72], [1, 1.2, 0.1]));
    // Night outside.
    const frame = k.mat('#fff0dc', { soft: true }), sky = k.mat('#2f3a80', { flat: true, soft: true }), moon = k.mat('#fff2b8', { glow: 1, flat: true, soft: true });
    root.add(soft(k, 2.1, 1.75, 0.12, frame, [1.2, 2.15, -3.15], 0.05), soft(k, 1.8, 1.45, 0.12, sky, [1.2, 2.3, -3.08], 0.03), k.ball(0.38, moon, [1.6, 3.3, -3], [1, 1, 0.1]), soft(k, 0.1, 1.5, 0.12, frame, [1.2, 2.3, -3], 0.02));
    const cat = by(guards as any[], 'katze').build(k), cb = k.group([1.15, 0, -1.1], cat.root); cb.scale.setScalar(1.5); cb.rotation.y = -0.5; root.add(cb);
    const hero = by(bommel as any[], 'bommel3').build(k), hb = k.group([-0.45, 0, 1.15], hero.root); hb.scale.setScalar(1.62); hb.rotation.y = -0.42; root.add(hb);
    const cookie = k.mat('#e0a55a'), chip = k.mat('#6b3f30', { weight: 2 }), crumb = k.group([1.5, 0.12, 1.75], k.tube(0.42, 0.42, 0.16, cookie)); for (let i = 0; i < 5; i++) crumb.add(k.ball(0.08, chip, [sin(i * 2.3) * 0.26, 0.17, sin(i * 1.6 + 1) * 0.24])); crumb.rotation.z = 0.15; root.add(crumb);
    const s = k.mat('#fff0b0', { flat: true, glow: 1, soft: true }), sparks = Array.from({ length: 6 }, (_, i) => { const m = k.cookie(star(4, 0.15, 0.05), 0.05, s); root.add(m); return { m, x: (i % 2 ? 2.2 : -2.1) + rnd() * 0.5 - 0.25, y: 0.5 + rnd() * 0.8, z: 1.4, i }; });
    return { root, pose(p) { hero.pose?.({ ...p, clip: 'sneak' }); cat.pose?.({ ...p, clip: 'sleep' }); sparks.forEach((q) => { const u = (p.t + q.i / 6) % 1; q.m.position.set(q.x, q.y + u * 0.7, q.z); q.m.scale.setScalar(sin(u * PI) + 0.01); }); } };
  },
});
