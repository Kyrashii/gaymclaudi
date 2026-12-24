import { S, THREE, seeded, sheet } from '@sprites';
import { curled, trinket } from '../models/purzel';
import * as M from '../models/things';

const { sin, cos, PI } = Math;
/** The compartment on the home page: Purzel hops from the mushroom while a frog waits for him. */
export default sheet({
  name: 'cover', standalone: true, scale: 22, canvas: 128, pitch: 14, centerY: 2.7, clips: { idle: { frames: 6, fps: 7 } }, outline: 'none', light: [-0.45, 0.72, 0.52],
  build(k) {
    const root = k.group(), rnd = seeded(3), sky = ['#a8e0ea', '#bfeae6', '#d8f3dc'].map((c) => k.mat(c, { flat: true, soft: true })), white = k.mat('#ffffff', { flat: true, soft: true }), sun = k.mat('#ffe58a', { flat: true, soft: true }), hill = k.mat('#a4d68c', { flat: true, soft: true }), hill2 = k.mat('#8cc878', { flat: true, soft: true }), grass = k.mat('#7cc25a', { soft: true });
    root.add(k.geo(new THREE.PlaneGeometry(20, 20, 60, 60), (_x, y) => sky[y > 2.6 ? 0 : y > 0.6 ? 1 : 2], [0, 2, -9]), k.ball(1.05, sun, [1.7, 5.6, -8], [1, 1, 0.1]));
    for (const [x, y, s] of [[-1.9, 5.4, 1], [2.6, 3.6, 0.7]]) for (const [a, b, r] of [[0, 0, 0.6], [0.6, -0.12, 0.42], [-0.6, -0.12, 0.42], [0.2, 0.3, 0.4]]) root.add(k.ball(r * s, white, [x + a * s, y + b * s, -7.5], [1, 1, 0.1]));
    root.add(k.ball(4, hill, [-2.6, -0.5, -7], [1, 0.75, 0.1]), k.ball(4, hill2, [3, -1.4, -6.5], [1, 0.7, 0.1]), k.sdf(S.box(0, -1, 0, 6, 1, 2, 0.3), grass, [[-6.2, -2.2, -2.3], [6.2, 0.3, 2.3]], 0.14));
    const petals = ['#ff9dbd', '#ffe08a', '#ffffff'].map((c) => k.mat(c, { weight: 2 })); for (let i = 0; i < 16; i++) root.add(k.ball(0.1, petals[i % 3], [rnd() * 5.6 - 2.8, 0.1, rnd() * 1.6 + 0.3]));
    const shroom = M.mushroom(k), shroomBox = k.group([-1.35, 1.62, 0.2], shroom.root); shroomBox.scale.setScalar(1.45); shroom.root.rotation.z = -0.12; root.add(shroomBox);
    const plank = k.group([1.55, 3.1, -0.4], M.plank(k, 3)); plank.rotation.z = 0.26; root.add(plank);
    const frog = M.frog(k), frogBox = k.group([1.5, 1.5, 0.3], frog.root); frogBox.rotation.z = 0.3; frogBox.scale.setScalar(1.15); root.add(frogBox);
    const hog = k.group([0, 0, 0], curled(k)), hat = trinket(k, 'gans'); hat.position.set(0.1, 0.48, 0.3); hat.scale.setScalar(1.3); hog.add(hat); const hogBox = k.group([-0.5, 4.1, 0.9], hog); hogBox.scale.setScalar(1.75); root.add(hogBox);
    const berries = [[-2.2, 3.3], [0.6, 5.5], [2.3, 4.5]].map(([x, y]) => { const b = M.berry(k), g = k.group([x, y, 0.4], b); g.scale.setScalar(1.35); root.add(g); return g; });
    return { root, pose({ a, t }) { hogBox.position.y = 4 + sin(a) * 0.22; hog.rotation.z = sin(a + 0.6) * 0.28; const s = 1 - Math.max(0, -sin(a)) * 0.14; shroom.head.scale.set(1 / s, s, 1 / s); frog.jaw.scale.set(1 + sin(a) * 0.03, 1 - sin(a) * 0.03, 1); berries.forEach((b, i) => { b.rotation.y = sin(a + i * 2) * 0.6; }); void cos(t * PI); } };
  },
});
