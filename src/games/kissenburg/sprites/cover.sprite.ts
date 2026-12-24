import { S, THREE, sheet, star, type Pose } from '@sprites';
import { FOES, HEROES } from './toys';

const { sin, cos, PI, abs } = Math;
/** The compartment on the home page: the squad on a pile of books, dust bunnies all around, moonlight. */
export default sheet({
  name: 'cover', standalone: true, scale: 19, canvas: 128, pitch: 24, centerY: 1.55, clips: { idle: { frames: 8, fps: 6 } }, outline: 'none', light: [-0.5, 0.75, 0.5],
  build(k) {
    const root = k.group(), wall = k.mat('#4a4f96', { flat: true, soft: true }), wall2 = k.mat('#434889', { flat: true, soft: true }), dot = k.mat('#8088cf', { flat: true, soft: true });
    root.add(k.geo(new THREE.PlaneGeometry(26, 26, 150, 150), (x, y) => { const c = Math.floor(x / 1.2), u = x - c * 1.2 - 0.6, v = (((y + (c % 2) * 0.6) % 1.2) + 1.2) % 1.2 - 0.6; return abs(u) + abs(v) < 0.13 ? dot : c % 2 ? wall : wall2; }, [0, 0, -7]));
    const pane = k.mat('#27346f', { flat: true, soft: true, glow: 0.3 }), frame = k.mat('#f4e6cf', { soft: true }), moon = k.mat('#fff2b8', { flat: true, soft: true, glow: 1 }), spark = k.mat('#ffffff', { flat: true, soft: true, glow: 1 });
    root.add(k.group([1.7, 4.1, -6.6], k.box(2.7, 2.7, 0.1, pane), k.box(2.95, 0.2, 0.25, frame, [0, 1.4, 0.1]), k.box(2.95, 0.2, 0.3, frame, [0, -1.4, 0.1]), k.box(0.2, 2.9, 0.25, frame, [1.4, 0, 0.1]), k.box(0.2, 2.9, 0.25, frame, [-1.4, 0, 0.1]), k.box(0.12, 2.8, 0.2, frame, [0, 0, 0.1]), k.ball(0.45, moon, [0.68, 0.5, 0.12], [1, 1, 0.1]), k.cookie(star(4, 0.14, 0.05), 0.03, spark, [-0.7, 0.8, 0.1], 0.01), k.cookie(star(4, 0.1, 0.04), 0.03, spark, [-0.95, -0.3, 0.1], 0.01), k.cookie(star(4, 0.1, 0.04), 0.03, spark, [0.5, -0.7, 0.1], 0.01)));
    const rug = k.mat('#4aa5a0', { soft: true }), rug2 = k.mat('#8fd3c4', { soft: true }), rug3 = k.mat('#fff0d2', { soft: true });
    root.add(k.sdf(S.box(0, -0.6, 0, 9, 0.6, 7, 0.1), (x, _y, z) => { const d = Math.hypot(x, z * 1.15); return d % 1.9 < 0.95 ? rug : d % 1.9 < 1.1 ? rug3 : rug2; }, [[-9.2, -1.4, -7.2], [9.2, 0.2, 7.2]], 0.16));
    // Books to stand on.
    const page = k.mat('#f6e9cd', { soft: true });
    ([['#d9596a', 3.5, 2.3, 0.05], ['#4f8fc4', 3.1, 2.1, -0.09], ['#e3a13a', 2.7, 1.9, 0.07]] as const).forEach(([c, w, d, turn], i) => { const m = k.mat(c), g = k.group([0, 0.02 + i * 0.36, 0], k.box(w, 0.07, d, m, [0, 0.03, 0]), k.box(w - 0.14, 0.24, d - 0.12, page, [0.04, 0.17, 0]), k.box(w, 0.07, d, m, [0, 0.31, 0]), k.box(0.09, 0.34, d, m, [-w / 2, 0.17, 0])); g.rotation.y = turn; root.add(g); });
    const cast = ([['oskar', 0, 1.08, 0, 0.05, 1.24], ['rums', 1.45, 0.02, 1.35, 0.35, 1.08], ['lotte', -1.5, 0.02, 1.3, -0.3, 1.05], ['quietsch', 2.45, 0, -0.1, 0.3, 0.92], ['luna', -2.45, 0, -0.3, -0.25, 0.95]] as const).map(([id, x, y, z, yaw, s]) => { const m = HEROES[id](k), g = k.group([x, y, z], m.root); g.scale.setScalar(s); g.rotation.y = yaw; root.add(g); return m; });
    const mice = ([[-0.72, 2.55, 0.1], [0.62, 2.75, -0.2]] as const).map(([x, z, yaw]) => { const m = FOES.wollmaus(k), g = k.group([x, 0, z], m.root); g.rotation.y = PI + yaw; root.add(g); return m; });
    const flag = k.mat('#ff8f7a'), pole = k.mat('#c98f62'), white = k.mat('#ffffff', { weight: 1.4 }), cloth = k.sdf(S.box(0.55, 0, 0, 0.55, 0.36, 0.03, 0.03), flag, [[-0.1, -0.5, -0.15], [1.2, 0.5, 0.15]], 0.045), banner = k.group([0.86, 3.35, -0.35], cloth, k.cookie(star(5, 0.2, 0.09), 0.03, white, [0.55, 0, 0.06], 0.01)); root.add(k.tube(0.05, 0.05, 2.9, pole, [0.84, 2.3, -0.35]), banner);
    return { root, pose(p: Pose) {
      cast.forEach((m, i) => m.pose({ ...p, clip: 'idle', a: p.a + i * 1.3 } as Pose)); mice.forEach((m, i) => { m.pose({ ...p, clip: 'idle', a: p.a * 2 + i * 2 } as Pose); });
      banner.rotation.y = sin(p.a) * 0.25 - 0.15; banner.scale.y = 1 + cos(p.a * 2) * 0.04;
    } };
  },
});
