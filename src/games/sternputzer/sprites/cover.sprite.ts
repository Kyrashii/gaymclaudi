import { THREE, seeded, sheet, star } from '@sprites';
import foes from './dreck.sprite';
import { PUTZER } from './putzer.sprite';

const { sin, cos } = Math;
const by = (name: string) => foes.find((d) => d.name === name)!;

/** The compartment on the home page: Wanda scrubs a clean arc into a dusty sky. */
export default sheet({
  name: 'cover', standalone: true, scale: 17.5, canvas: 128, pitch: 10, centerY: 1.6, clips: { idle: { frames: 6, fps: 7 } }, outline: 'none', light: [0.4, 0.7, 0.55],
  build(k) {
    const root = k.group(), rnd = seeded(8);
    const dusty = k.mat('#6c648f', { flat: true, soft: true }), dusty2 = k.mat('#7d749e', { flat: true, soft: true }), clean = k.mat('#1f2560', { flat: true, soft: true }), clean2 = k.mat('#2c3580', { flat: true, soft: true }), edge = k.mat('#7fe3e0', { flat: true, soft: true, glow: 0.5 });
    const starM = k.mat('#fff0b0', { flat: true, glow: 1, soft: true, weight: 2 }), foam = k.mat(['#9fc4ea', '#c5def5', '#eaf6ff', '#ffffff', '#ffffff'], { soft: true });
    const wipe = (x: number, y: number) => Math.hypot(x + 4.6, y + 2.6) - 6.1;
    root.add(k.geo(new THREE.PlaneGeometry(12, 12, 150, 150), (x, y) => { const d = wipe(x, y), w = sin(x * 5 + y * 4) * 0.07; return Math.abs(d) < 1.45 + w ? (sin(x * 1.7 + y * 2.3) > 0.45 ? clean2 : clean) : Math.abs(d) < 1.57 + w ? edge : sin(x * 2.1) * sin(y * 2.6 + 1) + 0.4 * sin(x * 5 + y * 3) > 0.35 ? dusty2 : dusty; }, [0, 1.6, -5]));
    const stars = Array.from({ length: 13 }, (_, i) => { const a = -0.1 + (i / 12) * 1.35, r = 6.1 + (rnd() - 0.5) * 2.3, m = k.cookie(star(4, 0.22, 0.07), 0.04, starM, [-4.6 + cos(a) * r, -1.0 + sin(a) * r, -4.6]); root.add(m); return m; });
    const w = PUTZER.wanda(k), hero = k.group([0.35, 1.0, 1.2], w.root); hero.scale.setScalar(1.55); hero.rotation.set(0, -0.35, -0.2); root.add(hero);
    const trail = Array.from({ length: 12 }, (_, i) => { const m = k.ball(0.2, foam); root.add(m); return { m, i }; });
    const guests = ([['wollmaus', -2.45, 3.6, 1.25], ['wollmaus', 2.65, 0.35, 0.95], ['socke', -2.75, 1.45, 1.05], ['kruemel', 2.75, 3.95, 0.9]] as const).map(([n, x, y, s], i) => { const g = by(n).build(k), b = k.group([x, y, -0.5], g.root); b.scale.setScalar(s); root.add(b); return { g, b, i, y }; });
    return {
      root,
      pose(p) {
        w.pose(p.a, -0.4); hero.position.y = 1.0 + sin(p.a) * 0.1;
        guests.forEach(({ g, b, i, y }) => { g.pose?.({ ...p, clip: 'move', a: p.a + i * 1.7, t: (p.t + i * 0.27) % 1 }); b.position.y = y + sin(p.a + i) * 0.08; });
        stars.forEach((s, i) => s.scale.setScalar((i * 5 + p.frame) % 6 < 2 ? 1.5 : 0.85));
        trail.forEach(({ m, i }) => { const u = ((i + p.t * 2) % 12) / 12; m.position.set(0.3 - u * 2.4 + sin(i * 9) * 0.2, 0.2 - u * 1.5 + cos(i * 7) * 0.2, 0.8); m.scale.setScalar((0.36 - u * 0.26) * (0.8 + (i % 3) * 0.2)); });
      },
    };
  },
});
