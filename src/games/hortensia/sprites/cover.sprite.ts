import { S, THREE, sheet, star } from '@sprites';
import { THINGS } from './sachen';
import { HORTENSIA, PI, abs, big, cos, drake, floor, hypot, sin, turn } from './parts';

/** The compartment on the home page: Hortensia on her hoard, juggling what others lost. */
export default sheet({
  name: 'cover', standalone: true, scale: 24, canvas: 128, pitch: 14, centerY: 1.75, clips: { idle: { frames: 6, fps: 6 } }, outline: 'none', light: [-0.4, 0.75, 0.52],
  build(k) {
    const root = k.group(), flat = (c: string, glow = 0) => k.mat(c, { flat: true, soft: true, glow }), wall = ['#4a3d6e', '#584a80', '#6a5a96'].map((c) => flat(c)), warm = ['#8a6aa8', '#c98aa8', '#ffc98a'].map((c) => flat(c)), s = flat('#fff0b8');
    // Warm glow behind her, in steps.
    root.add(k.geo(new THREE.PlaneGeometry(8, 8, 200, 200), (x, y) => { const d = hypot(x, (y - 0.4) * 0.95) + 0.05 * sin(x * 9) * sin(y * 9); return d < 1.35 ? warm[2] : d < 1.8 ? warm[1] : d < 2.25 ? warm[0] : (floor(x * 1.1 + 9) + floor(y * 1.3 + 9)) % 3 ? wall[1] : hypot(((x * 1.1 + 9) % 1) - 0.5, ((y * 1.3 + 9) % 1) - 0.5) < 0.12 ? wall[2] : wall[0]; }, [0, 1.9, -4]));
    for (const [x, y, r] of [[-2.1, 3.7, 0.13], [2.15, 3.9, 0.16], [-1.3, 4.25, 0.1], [1.2, 4.3, 0.09]]) root.add(k.cookie(star(4, r, r * 0.35), 0.02, s, [x, y, -3], 0));
    const cols = ['#e8688a', '#7a8fe0', '#ffcf6a', '#6fc4a8', '#f09a5a', '#b48ae8'].map((c) => k.mat(c));
    root.add(k.sdf(S.egg(0, -0.55, 0, 3.1, 1.25, 1.6), (x, y, z) => cols[abs(floor(x * 1.9 + 50 + sin(z * 3) * 0.4) * 5 + floor(z * 1.9 + 50) * 3 + floor(y * 2)) % 6], [[-3.3, -1, -1.8], [3.3, 0.9, 1.8]], 0.08));
    const d = drake(k, HORTENSIA), h = k.group([0, 0.58, 0.2], d.root); h.rotation.y = 0.28; big(h, 1.12); root.add(h);
    const put = (kind: keyof typeof THINGS, l: number, x: number, y: number, z: number, q: number, yaw = 0) => root.add(turn(big(k.group([x, y, z], ...THINGS[kind]![l - 1](k)), q), 0, yaw, 0));
    put('spiel', 5, -1.95, 0.05, 0.5, 1.05, 0.3); put('tee', 6, 1.85, 0.1, 0.6, 1.05, -0.2); put('licht', 5, 1.55, 0.5, -0.6, 1, 0.3); put('buch', 6, -1.45, 0.5, -0.6, 1);
    const ring = ([['wolle', 4], ['uhr', 5], ['zauber', 8], ['gruen', 4], ['wolle', 3], ['licht', 4]] as const).map(([kind, l]) => { const g = k.group([0, 0, 0], ...THINGS[kind]![l - 1](k)); root.add(big(g, 0.72)); return g; });
    return { root, pose(p) { d.pose({ ...p, clip: 'happy', a: p.a }); d.inner.position.y *= 0.5; ring.forEach((g, i) => { const q = PI * (1.0 - (i + p.t) / 5); g.position.set(cos(q) * 2, 2 + sin(q) * 1.85, -0.9); g.rotation.z = -q * 0.5 + 0.8; g.visible = q > -0.12; }); } };
  },
});
