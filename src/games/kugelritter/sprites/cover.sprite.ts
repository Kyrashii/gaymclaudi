import { S, THREE, seeded, sheet, star } from '@sprites';
import { ARMORS } from '../sim/data';
import { BOSSES } from './bosse.sprite';
import things from './dinge.sprite';
import { rollo } from './rollo.sprite';

const { sin, PI, abs } = Math;
const by = (name: string) => things.find((d) => d.name === name)!;

/** The compartment on the home page: Rollo hops off a flipper right in front of the dragon. */
export default sheet({
  name: 'cover', standalone: true, scale: 17.5, canvas: 128, pitch: 10, centerY: 1.6, clips: { idle: { frames: 6, fps: 7 } }, outline: 'none', light: [0.4, 0.7, 0.55],
  build(k) {
    const root = k.group(), rnd = seeded(5), a = k.mat('#4a3a86', { flat: true, soft: true }), b = k.mat('#574699', { flat: true, soft: true }), rim = k.mat('#ffd45e', { flat: true, soft: true, glow: 0.4 }), wall = k.mat('#2f6a5a', { soft: true }), wall2 = k.mat('#458660', { soft: true });
    const table = (x: number, y: number) => abs(x) - (2.75 + sin(y * 1.1) * 0.2);
    root.add(k.geo(new THREE.PlaneGeometry(12, 12, 170, 170), (x, y) => { const d = table(x, y), r = Math.hypot(x - 0.1, y - 1.3); return d > 0.12 ? (sin(x * 9) * sin(y * 8) > 0.2 ? wall2 : wall) : d > 0 ? rim : ((Math.atan2(y - 1.3, x - 0.1) / PI) * 8 + 16) % 2 < 1 && r > 0.4 ? b : a; }, [0, 1.6, -5]));
    const spark = k.mat('#fff0b0', { flat: true, glow: 1, soft: true, weight: 2 }), stars = Array.from({ length: 9 }, () => { const m = k.cookie(star(4, 0.2, 0.06), 0.04, spark, [(rnd() - 0.5) * 5, rnd() * 4.6 - 0.4, -4.4]); root.add(m); return m; });
    const hero = rollo(k, ARMORS.eisen.colors), stand = k.group([0.05, 0.7, 1.4], hero.root); stand.scale.setScalar(1.42); stand.rotation.set(0, 0.25, 0.12); root.add(stand);
    const pad = k.mat('#e0637a', { soft: true }), cream = k.mat('#fff0d8', { soft: true });
    const flippers = [-1, 1].map((s) => { const g = k.group([1.95 * s, -0.55, 1]); g.add(k.sdf(S.limb([0, 0, 0], [-1.7 * s, -0.42, 0], 0.4, 0.24), pad, [[-2.2, -0.9, -0.5], [2.2, 0.6, 0.5]], 0.05), k.sdf(S.limb([0, 0.03, 0.22], [-1.62 * s, -0.37, 0.22], 0.27, 0.13), cream, [[-2.2, -0.9, -0.2], [2.2, 0.6, 0.6]], 0.05)); root.add(g); return g; });
    const dragon = BOSSES.drache(k), lair = k.group([1.15, 3.15, -1.6], dragon.root); lair.scale.setScalar(0.92); root.add(lair);
    const guests = ([['stups-wald', -1.85, 2.75, 1.05], ['stups-wald', -2.0, 1.15, 0.8], ['muenze', 1.95, 1.75, 0.95], ['muenze', -0.75, 4.15, 0.95], ['stups-spuk', 2.15, 0.35, 0.75]] as const).map(([n, x, y, s], i) => { const g = by(n).build(k), h = k.group([x, y, -0.6], g.root); h.scale.setScalar(s); h.rotation.x = 0.25; root.add(h); return { g, i }; });
    return {
      root,
      pose(p) {
        hero.pose(p.a); const hop = abs(sin(p.a / 2)); stand.position.y = 0.05 + hop * 0.5; hero.arms.forEach((m, i) => { m.rotation.z = (i ? 0.5 : -0.75); m.rotation.x = 0; });
        flippers.forEach((f, i) => (f.rotation.z = (i ? 1 : -1) * -(0.35 * (1 - hop))));
        dragon.pose({ ...p, clip: 'idle' }); guests.forEach(({ g, i }) => g.pose?.({ ...p, clip: 'idle', a: p.a + i, t: (p.t + i * 0.2) % 1 }));
        stars.forEach((s, i) => s.scale.setScalar((i * 5 + p.frame) % 6 < 2 ? 1.5 : 0.8));
      },
    };
  },
});
