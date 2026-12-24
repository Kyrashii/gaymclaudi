import { S, THREE, sheet, type SheetDef } from '@sprites';
import { puppe } from './tiere';
import { cos, hypot, sin } from './teile';

/** The little duck looks back at you through the big magnifying glass. */
const cover: SheetDef = sheet({
  name: 'cover', standalone: true, scale: 34, canvas: 128, pitch: 6, centerY: 0, contrast: 0.95, clips: { idle: { frames: 6, fps: 5 } },
  build(k) {
    const nacht = k.mat('#33264f', { flat: true, soft: true }), nacht2 = k.mat('#41305f', { flat: true, soft: true }), schein = k.mat('#5b4274', { flat: true, soft: true }), mond = k.mat('#ffe7a3', { flat: true });
    const root = k.group([0, 0, 0], k.geo(new THREE.PlaneGeometry(6, 6, 80, 80), (x, y) => (hypot(x + 1.0, y - 1.05) < 0.95 ? schein : Math.floor((x * 0.8 + y + 20) * 1.4) % 2 ? nacht : nacht2), [0, 0, -4]), k.ball(0.55, mond, [-1.02, 1.1, -3.4], [1, 1, 0.2]));
    const daune = puppe(k, 'daune'), dachs = puppe(k, 'dachs'), D = k.group([-0.32, -2.12, 0.2], daune.root), B = k.group([1.02, -1.86, -1.5], dachs.root); D.scale.setScalar(1.5); B.scale.setScalar(0.98); D.rotation.y = 0.12; B.rotation.y = -0.35; root.add(D, B);
    const gold = k.mat('#f3c14f', { weight: 2 }), griff = k.mat('#7f4a3a'), glas = k.mat('#d8f3ff', { flat: true, weight: 2 }), weiss = k.mat('#ffffff', { flat: true, weight: 3 }), dunkel = k.mat('#2e1f33', { flat: true, weight: 4 }), braun = k.mat('#8a4f2f', { flat: true, weight: 3 });
    const iris = k.group([0, 0, 0.1], k.ball(0.3, braun, [0, 0, 0], [1, 1, 0.1]), k.ball(0.22, dunkel, [0, 0, 0.04], [1, 1, 0.1]), k.ball(0.09, weiss, [-0.1, 0.12, 0.09], [1, 1, 0.1]), k.ball(0.045, weiss, [0.1, -0.09, 0.09], [1, 1, 0.1]));
    const lid = k.sdf(S.cut(S.egg(0, 0, 0, 0.52, 0.52, 0.12), S.box(0, -0.6, 0, 1, 0.6, 1)), k.mat('#ffd95c'), [[-0.6, -0.1, -0.2], [0.6, 0.6, 0.2]], 0.03, [0, 0.05, 0.12]);
    const lupe = k.group([0.2, -0.2, 1.5], k.ball(0.55, glas, [0, 0, -0.05], [1, 1, 0.08]), k.ball(0.45, weiss, [0, 0, 0], [1, 1, 0.1]), iris, lid, k.torus(0.57, 0.085, gold, [0, 0, 0.12]), k.tube(0.085, 0.1, 0.75, griff, [0, -1.38, 0.1], 12), k.tube(0.1, 0.1, 0.1, gold, [0, -0.72, 0.1], 12)); lupe.rotation.z = 0.42; root.add(lupe);
    const blaetter = ['#e8843a', '#d9563a', '#f0b43c', '#e8843a'].map((c, i) => { const b = k.ball(0.11, k.mat(c, { flat: true }), [0, 0, 0], [1.3, 0.75, 0.2]); root.add(b); return [b, i] as const; });
    return { root, pose({ a, frame }) {
      daune.akt({ clip: 'ruhe', a, t: 0, frame: 0, yaw: 0 }); dachs.akt({ clip: 'ruhe', a: a + 1.5, t: 0, frame: 0, yaw: 0 }); daune.gesicht.zeig('froh', false, false); dachs.gesicht.zeig('denkt', false, frame === 3);
      iris.position.set(sin(a) * 0.08, cos(a) * 0.03, 0.1); lid.position.y = frame === 4 ? -0.12 : 0.2; lid.scale.y = frame === 4 ? 1.1 : 0.7; lupe.position.y = -0.2 + sin(a) * 0.03;
      for (const [b, i] of blaetter) { b.position.set([-1.55, 1.5, -0.1, 0.75][i] + sin(a + i) * 0.12, [0.1, 1.45, 1.62, 1.2][i] + cos(a + i * 2) * 0.1, i % 2 ? 1 : -1.2); b.rotation.z = sin(a + i * 1.7) * 0.8; }
    } };
  },
});
export default cover;
