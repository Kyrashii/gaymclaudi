import { sheet, type Pose, type SheetDef } from '@sprites';
import { isWay } from '../sim/data';
import { PICTURES } from '../ui/icons';
import { MODELS, site, type Model } from './haeuser';
import { S, THREE, cos, sin, snowOn } from './parts';

const make = (name: string, m: Model, snow: boolean): SheetDef => sheet({
  name: snow ? `${name}-winter` : name, scale: 20, canvas: m.canvas ?? 80, pitch: 34, centerY: m.cy ?? 1, contrast: 0.92, clips: { idle: { frames: m.frames ?? 1, fps: m.fps ?? 6 } },
  build(k) { const r = m.build(k), rig = r instanceof THREE.Object3D ? { root: r } : r; if (snow) snowOn(k, rig.root); return rig; },
});
const small = [1, 2, 3].map((w): [string, Model] => [`baustelle-${w}`, { build: site(w), canvas: [w * 30 + 20, w * 24 + 40], cy: 0.6 }]);
export default [
  ...[...Object.entries(MODELS), ...small].flatMap(([n, m]) => [make(n, m, false), make(n, m, true)]),
  /** The balloon on its evening round, without the platform. */
  sheet({ name: 'ballonfahrt', scale: 20, canvas: [120, 180], pitch: 34, centerY: 2.7, contrast: 0.92, build(k) { const r = MODELS.ballon.build(k) as { root: THREE.Group; pose(p: Pose): void }; r.pose({ clip: 'idle', frame: 3, t: 0, a: 0, yaw: 0 }); r.root.children[0].visible = false; return { root: r.root }; } }),
  /** Pictures for the building menu. */
  sheet({ name: 'bau', standalone: true, scale: 17, canvas: 48, pitch: 28, centerY: 1, contrast: 0.95, clips: { idle: { frames: PICTURES.length, fps: 1 } }, build(k) {
    const list = PICTURES, root = k.group(), rigs = list.map((n) => {
      const g = k.group();
      if (isWay(n)) g.add(way(n)); else { const m = MODELS[n === 'haus' ? 'haus-1' : n === 'hafer' || n === 'minze' ? 'vogelscheuche' : n].build(k), r = m instanceof THREE.Object3D ? { root: m, pose: undefined } : m; g.add(r.root); r.pose?.({ clip: 'idle', t: 0, a: 0, frame: n === 'toaster' ? 6 : 3, yaw: 0 }); if (n === 'hafer' || n === 'minze') field(g, n); }
      const b = new THREE.Box3().setFromObject(g), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), f = Math.min(2.5 / Math.max(s.x, 0.1), 2.35 / (s.y * 0.88 + s.z * 0.47)); g.scale.setScalar(f); g.position.set(-c.x * f, 1 - c.y * f, -c.z * f); root.add(g); return g;
    });
    function way(n: string) { const g = k.group(), a = k.mat(n === 'steg' ? '#f2cf94' : '#c8c2d4'), b = k.mat('#ff8fae'), c = k.mat('#6fc3e8'), y = k.mat('#ffcf5a'), w = k.mat('#4fa8e0'); if (n === 'steg') { g.add(k.box(2.4, 0.1, 1.6, w, [0, 0, 0])); for (let i = 0; i < 6; i++) g.add(k.sdf(S.box(0, 0, 0, 0.17, 0.06, 0.75, 0.05), a, [[-0.3, -0.2, -0.9], [0.3, 0.2, 0.9]], 0.05, [-1 + i * 0.4, 0.2, 0])); } else for (let i = 0; i < 9; i++) { const x = (i % 3) - 1, z = Math.floor(i / 3) - 1; g.add(n === 'weg' ? k.ball(0.42, a, [x * 0.82 + sin(i * 5) * 0.08, 0, z * 0.7], [1, 0.35, 0.8]) : k.tube(0.36, 0.36, 0.14, [a, b, c, y][i % 4], [x * 0.82, 0, z * 0.7], 20)); if (n !== 'weg') for (const [p, q] of [[-1, -1], [1, 1], [1, -1], [-1, 1]]) g.add(k.ball(0.06, k.mats[0], [x * 0.82 + p * 0.1, 0.14, z * 0.7 + q * 0.1])); } return g; }
    function field(g: THREE.Object3D, n: string) { const so = k.mat('#8a5a42'), gr = k.mat(n === 'hafer' ? '#f0c04a' : '#5fbf7a'), st = k.mat('#a8b04a'); g.add(k.box(2.3, 0.12, 1.5, so, [0, -0.06, 0.1])); for (let i = 0; i < 14; i++) { const x = -1 + (i % 7) * 0.33, z = i < 7 ? 0.65 : -0.35; if (Math.abs(x) < 0.3 && i >= 7) continue; if (n === 'hafer') g.add(k.tube(0.03, 0.03, 0.5, st, [x, 0, z], 8), k.ball(0.11, gr, [x, 0.6, z], [0.9, 1.7, 0.9])); else for (let j = 0; j < 3; j++) g.add(k.ball(0.14, gr, [x + cos(j * 2.1) * 0.09, 0.15 + j * 0.14, z + sin(j * 2.1) * 0.09], [1, 0.6, 1])); } }
    return { root, pose: ({ frame }) => rigs.forEach((g, i) => { g.visible = i === frame; }) };
  } }),
];
