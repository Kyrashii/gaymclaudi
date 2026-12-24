import { S, THREE, sheet, type Kit, type Pose, type SheetDef } from '@sprites';
import { LOOKS, folk } from './leute.sprite';
import type { V3 } from './parts';

const { sin, cos, PI, abs } = Math;
const mod = (a: number, n: number) => ((a % n) + n) % n;

/** The Walnuss: half a nutshell with a mast. +z is the bow. Better sails arrive in three looks. */
export function boat(k: Kit, tier: number, sail = true) {
  const nut = k.mat(['#c98a54', '#c98a54', '#b87848'][tier]), ridge = k.mat(['#9a5f3c', '#9a5f3c', '#8a5038'][tier]), rim = k.mat(['#f0c890', '#ffe0a8', '#ffd04a'][tier]), inside = k.mat('#7a4a38'), wood = k.mat('#8a5a44'), g = k.group();
  const hull = S.cut(S.egg(0, 0.46, 0, 0.72, 0.62, 1.12), S.melt(0.05, S.box(0, 1.1, 0, 2, 0.64, 2, 0.02), S.egg(0, 0.62, 0, 0.56, 0.5, 0.94)), 0.04);
  g.add(k.sdf(hull, (x, y, z) => { const inn = (x / 0.62) ** 2 + (z / 1) ** 2 < 0.86 && y > 0.12; return y > 0.4 ? rim : inn ? inside : abs(sin(Math.atan2(y - 0.46, x) * 7 + sin(z * 4) * 0.7)) < 0.3 ? ridge : nut; }, [[-0.9, -0.3, -1.3], [0.9, 0.62, 1.3]], 0.045));
  g.add(k.sdf(S.limb([0, 0.3, 1.02], [0, 0.72, 1.24], 0.09, 0.05), ridge, [[-0.2, 0.1, 0.8], [0.2, 0.9, 1.4]], 0.04), k.box(0.9, 0.07, 0.24, wood, [0, 0.34, -0.42]));
  const cloth = k.group([0, 0, 0]);
  if (sail) {
    g.add(k.tube(0.05, 0.035, 2.25, wood, [0, 0.2, 0.42], 8));
    const a = k.mat(['#fff2d8', '#ff8a6a', '#5fb8d8'][tier]), b = k.mat(['#f0d8a8', '#fff2d8', '#fff2d8'][tier]), st = k.mat('#ffd04a', { weight: 1.5 });
    const geo = new THREE.BufferGeometry(), P: number[] = [], N = 9;
    // A gaff sail that bulges; both faces are drawn because the material is double sided.
    const at = (u: number, v: number): V3 => { const w = 1.15 * (1 - v * 0.55), bulge = sin(u * PI) * sin(v * PI * 0.9 + 0.2) * 0.3; return [bulge, 0.95 + v * 1.35 - u * v * 0.18, 0.4 - u * w]; };
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const q = [at(i / N, j / N), at((i + 1) / N, j / N), at((i + 1) / N, (j + 1) / N), at(i / N, (j + 1) / N)]; P.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]); }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    cloth.add(k.geo(geo, (_x, y, z) => (tier === 0 ? (z < -0.12 && z > -0.42 && y > 1.2 && y < 1.5 ? b : a) : mod(y * 1.9, 1) < 0.42 ? b : a)));
    if (tier === 2) cloth.add(k.ball(0.17, st, [0.24, 1.62, 0.02], [0.25, 1, 1]), k.ball(0.17, st, [0.02, 1.62, 0.02], [0.25, 1, 1]));
    const flag = k.cookie([[0, 0], [-0.4, 0.09], [0, 0.2]], 0.03, k.mat('#e8504a'), [0, 2.32, 0.4], 0.01); flag.rotation.y = -PI / 2; cloth.add(flag); g.add(cloth);
  }
  const lamp = k.mat(['#e88a2a', '#ffb347', '#ffd76e', '#fff0a8', '#ffffff'], { glow: 1, soft: true }), iron = k.mat('#4d466b');
  g.add(k.tube(0.035, 0.03, 0.5, wood, [0, 0.6, 1.16], 6), k.ball(0.12, lamp, [0, 1.06, 1.18]), k.tube(0.14, 0.03, 0.1, iron, [0, 1.14, 1.18], 10));
  return { g, cloth };
}
const DIRS = [0, 22.5, 45, 67.5, 90, 112.5, 135, 157.5, 180];
const sailing = [0, 1, 2].map((tier) => sheet({
  name: `boot-${tier}`, scale: 17, canvas: 84, pitch: 42, centerY: 0.9, dirs: DIRS, clips: { fahrt: { frames: 4, fps: 5 } },
  build(k) {
    const b = boat(k, tier), p = folk(k, LOOKS.pelle), seat = k.group([0, 0.18, -0.4], p.root), rock = k.group([0, 0, 0], b.g, seat); p.root.scale.setScalar(0.72);
    return { root: k.group([0, 0, 0], rock), pose(q: Pose) { p.pose({ ...q, clip: 'idle', frame: 0 }); rock.rotation.set(sin(q.a) * 0.045, 0, cos(q.a) * 0.06); rock.position.y = sin(q.a) * 0.05; b.cloth.scale.x = 1 + cos(q.a) * 0.2; } };
  },
}));

/** From the side, for the moment above the water. Pelle holds the rod to the right. */
const fishing = [0, 1, 2].map((tier) => sheet({
  name: `angler-${tier}`, scale: 23, canvas: [140, 110], pitch: 6, centerY: 1.2, clips: { warten: { frames: 4, fps: 3 }, ziehen: { frames: 4, fps: 9 }, werfen: { frames: 5, fps: 9, loop: false }, jubel: { frames: 4, fps: 6 } },
  build(k) {
    const b = boat(k, tier), hull = k.group([0, 0, 0], b.g); hull.rotation.y = PI / 2; b.cloth.rotation.y = 0;
    const p = folk(k, LOOKS.pelle), seat = k.group([0.36, 0.16, 0.12], p.root); p.root.scale.setScalar(0.86); p.root.rotation.y = 0.85;
    const cork = k.mat('#e8504a'), cane = k.mat('#c98a4f'), rod = k.group([0.62, 0.86, 0.42], k.sdf(S.limb([-0.15, -0.1, 0], [1.15, 1, 0], 0.045, 0.018), (x) => (x < 0.12 ? cork : cane), [[-0.3, -0.25, -0.1], [1.3, 1.15, 0.1]], 0.03), k.ball(0.1, k.mat('#8a94b0'), [0.12, 0.02, 0.05]));
    const rock = k.group([0, 0, 0], hull, seat, rod);
    return {
      root: k.group([0, 0, 0], rock), pose(q: Pose) {
        const s = sin(q.a);
        p.pose({ ...q, clip: q.clip === 'jubel' ? 'joy' : 'idle' }); rock.rotation.z = s * 0.03; rock.position.y = s * 0.04; rod.rotation.z = s * 0.03; p.inner.rotation.z = 0; rod.visible = true;
        const hold = () => p.arms.forEach((a, i) => a.rotation.set(-1.25, 0, i ? 0.15 : 0.5));
        if (q.clip !== 'jubel') hold();
        if (q.clip === 'ziehen') { p.inner.rotation.z = 0.2 + s * 0.05; rod.rotation.z = -0.12 + s * 0.07; rock.rotation.z = -0.06 + s * 0.03; }
        if (q.clip === 'werfen') { const v = q.t < 0.45 ? q.t / 0.45 : 1 - (q.t - 0.45) / 0.55; rod.rotation.z = v * 1.15 - (q.t > 0.8 ? 0.25 : 0); p.inner.rotation.z = v * 0.22; }
        if (q.clip === 'jubel') { rod.rotation.z = 0.5; rod.position.y = 0.86; }
      },
    };
  },
}));

/* ------------------------------------------------ on the waves */
const S0 = (name: string, build: SheetDef['build'], o: Partial<SheetDef> = {}) => sheet({ name, scale: 15, canvas: 64, pitch: 42, centerY: 0.5, build, ...o });
const bob = (k: Kit, ...kids: THREE.Object3D[]) => { const g = k.group([0, 0, 0], ...kids); return { root: k.group([0, 0, 0], g), pose(p: Pose) { g.position.y = sin(p.a) * 0.08; g.rotation.z = cos(p.a) * 0.1; } }; };
const FLOAT = { clips: { idle: { frames: 4, fps: 4 } } };
const things: SheetDef[] = [
  S0('kiste', (k) => { const w = k.mat('#c98a54'), d = k.mat('#8a5a44'), i = k.mat('#ffd04a'); const b = k.box(0.9, 0.7, 0.7, (x, y) => (abs(x) > 0.36 || abs(y) > 0.27 ? d : mod(y * 5, 1) < 0.14 ? d : w), [0, 0.25, 0]); b.rotation.y = 0.5; return bob(k, b, k.ball(0.1, i, [0.18, 0.3, 0.4])); }, FLOAT),
  S0('fass', (k) => { const w = k.mat('#b06f48'), r = k.mat('#6f6a88'); const b = k.lathe([[0.02, -0.45], [0.32, -0.45], [0.42, 0], [0.32, 0.45], [0.02, 0.45]], (x, y, z) => (abs(abs(y) - 0.26) < 0.06 ? r : sin(Math.atan2(z, x) * 9) > 0.86 ? r : w), [0, 0.2, 0]); b.rotation.set(0, 0.5, PI / 2 - 0.2); return bob(k, b); }, FLOAT),
  S0('flasche', (k) => { const gl = k.mat('#8fd8b8'), p = k.mat('#fff2d0'), c = k.mat('#c98a54'); const b = k.lathe([[0.02, -0.4], [0.24, -0.38], [0.25, 0.05], [0.1, 0.28], [0.1, 0.46]], (_x, y) => (y < 0.02 && y > -0.28 ? p : gl)); const g = k.group([0, 0.2, 0], b, k.tube(0.1, 0.1, 0.13, c, [0, 0.46, 0], 10)); g.rotation.set(0.2, 0.4, -0.9); return bob(k, g); }, FLOAT),
  S0('boe', (k) => { const w = k.mat('#ffffff', { glow: 0.4 }), b = k.mat('#a8e8ff', { glow: 0.4 }), g = k.group([0, 0.35, 0]), arcs = [0, 1, 2].map((i) => { const t = k.geo(new THREE.TorusGeometry(0.62 - i * 0.18, 0.075, 8, 26, PI * 1.35), i % 2 ? b : w, [0, i * 0.2, 0]); t.rotation.x = PI / 2 - 0.25; const h = k.group([0, 0, 0], t); g.add(h); return h; }); return { root: g, pose(p) { arcs.forEach((a, i) => { a.rotation.y = -p.a + i * 1.3; }); } }; }, { clips: { idle: { frames: 6, fps: 10 } }, outline: 'none' }),
  S0('boje', (k) => { const r = k.mat('#e8504a'), w = k.mat('#fff8ea'), l = k.mat(['#e88a2a', '#ffb347', '#ffd76e', '#fff0a8', '#ffffff'], { glow: 1 }); return bob(k, k.lathe([[0.02, -0.2], [0.4, -0.12], [0.42, 0.1], [0.16, 0.8], [0.02, 0.8]], (_x, y) => (y > 0.24 && y < 0.5 ? w : r)), k.ball(0.13, l, [0, 0.95, 0])); }, FLOAT),
  S0('delfin', (k) => { const c = k.mat('#6f9fd0'), b = k.mat('#eaf4ff'), eye = k.mat('#2b1d33', { flat: true, weight: 4 }), g = k.group([0, 0, 0], k.sdf(S.melt(0.1, S.egg(0.1, 0, 0, 0.6, 0.24, 0.22), S.limb([0.6, -0.03, 0], [0.88, -0.07, 0], 0.09, 0.05), S.limb([-0.4, 0, 0], [-0.86, -0.08, 0], 0.14, 0.05)), (_x, y) => (y < -0.05 ? b : c), [[-1.1, -0.4, -0.4], [1.1, 0.4, 0.4]], 0.04), k.cookie([[0.12, 0], [-0.16, 0.3], [-0.16, 0]], 0.05, c, [0.05, 0.2, 0], 0.02), k.ball(0.15, c, [-0.92, -0.08, 0], [0.8, 0.35, 1.9]), k.ball(0.045, eye, [0.52, 0.04, 0.17])); return { root: k.group([0, 0, 0], g), pose(p) { const u = p.t; g.rotation.z = 1 - u * 2; g.position.y = 0.6 + sin(u * PI) * 0.5; } }; }, { scale: 17, canvas: 60, pitch: 20, clips: { sprung: { frames: 7, fps: 8, loop: false } } }),
  S0('moewe', (k) => { const w = k.mat('#ffffff'), g1 = k.mat('#a8b8cc'), y = k.mat('#ffb04a'), g = k.group([0, 0, 0], k.sdf(S.melt(0.08, S.egg(0, 0, 0, 0.15, 0.14, 0.34), S.ball(0, 0.05, 0.34, 0.13)), w, [[-0.3, -0.25, -0.5], [0.3, 0.3, 0.6]], 0.04), k.tube(0.05, 0.01, 0.16, y, [0, 0.03, 0.44], 6).rotateX(PI / 2)); const wings = [-1, 1].map((s) => { const q = k.group([0.08 * s, 0.05, 0], k.sdf(S.melt(0.04, S.limb([0, 0, 0.04], [0.42 * s, 0.05, 0.08], 0.075, 0.06), S.limb([0.42 * s, 0.05, 0.08], [0.85 * s, 0, -0.12], 0.06, 0.02)), (x) => (abs(x) > 0.66 ? k.mats[3] ?? g1 : g1), [[-1, -0.15, -0.3], [1, 0.2, 0.3]], 0.04)); g.add(q); return q; }); return { root: g, pose(p) { wings.forEach((q, i) => { q.rotation.z = (i ? 1 : -1) * sin(p.a) * 0.55; }); } }; }, { scale: 12, canvas: 36, dirs: [0, 45, 90, 135, 180], centerY: 0, clips: { flug: { frames: 4, fps: 7 } } }),
];
export default [...sailing, ...fishing, ...things];
