import { S, THREE, sheet, star, type Kit, type Mat } from '@sprites';
import { ICONS, type Icon } from '../ui/icons';
import { hilde } from './hilde';

const { PI, sin, cos } = Math;
type P = [number, number];
const C = { red: '#ee5a5a', gold: '#ffc83c', blue: '#5aa6e8', green: '#6fc26a', paper: '#fff4e0', wood: '#b9774a', grey: '#a79bc4', steel: '#dfe7f3', violet: '#8f7fe6', dark: '#4a3560', pink: '#ff9fb5' };
const L = (k: Kit, m: Mat, a: P, b: P, r = 0.13, r2 = r) => k.sdf(S.limb([a[0], a[1], 0], [b[0], b[1], 0], r, r2), m, [[-1.15, -1.15, -0.4], [1.15, 1.15, 0.4]], 0.06);
const G = (k: Kit, ...o: THREE.Object3D[]) => k.group([0, 0, 0], ...o);
const rot = <T extends THREE.Object3D>(o: T, z: number) => { o.rotation.z = z; return o; };
const small = <T extends THREE.Object3D>(o: T, s: number, x = 0, y = 0) => { o.scale.setScalar(s); o.position.set(x, y, 0); return o; };
const arc = (k: Kit, m: Mat, r: number, from: number, to: number, w = 0.12, x = 0, y = 0) => rot(k.geo(new THREE.TorusGeometry(r, w, 10, 24, to - from), m, [x, y, 0]), from);
const flower = (k: Kit) => { const p = k.mat('#fffaf2'), c = k.mat(C.gold), g = G(k, k.ball(0.34, c, [0, 0, 0.12], [1, 1, 0.6])); for (let i = 0; i < 8; i++) { const t = (i * PI) / 4; g.add(rot(k.ball(0.3, p, [cos(t) * 0.6, sin(t) * 0.6, 0], [1.15, 0.62, 0.4]), t)); } return g; };
const bee = (k: Kit, s: number, x = 0, y = 0) => { const g = G(k, hilde(k).root); g.children[0].position.y = -0.55; return small(g, s, x, y); };
const heart = (k: Kit, m: Mat) => G(k, k.ball(0.45, m, [-0.32, 0.24, 0]), k.ball(0.45, m, [0.32, 0.24, 0]), rot(k.box(0.7, 0.7, 0.5, m, [0, -0.1, 0]), PI / 4));

const make: Record<Icon, (k: Kit) => THREE.Object3D> = {
  stern: (k) => k.cookie(star(5, 0.98, 0.5), 0.22, k.mat(C.gold), [0, -0.04, 0], 0.07), sternleer: (k) => k.cookie(star(5, 0.98, 0.5), 0.22, k.mat('#5f7f6c'), [0, -0.04, 0], 0.07),
  nektar: (k) => { const pot = k.mat('#e8a03c'), honey = k.mat('#ffd35c'), rim = k.mat('#fff0c8'); return G(k, k.lathe([[0, -0.85], [0.55, -0.85], [0.82, -0.4], [0.8, 0.1], [0.55, 0.42], [0, 0.42]], pot), k.tube(0.66, 0.66, 0.2, rim, [0, 0.38, 0]), k.ball(0.5, honey, [0, 0.6, 0], [1, 0.45, 1]), k.ball(0.16, honey, [0.35, 0.25, 0.66], [0.9, 1.7, 0.5]), k.cookie(star(6, 0.28, 0.24), 0.05, honey, [-0.12, -0.3, 0.8], 0.02)); },
  schloss: (k) => G(k, arc(k, k.mat(C.steel), 0.42, 0, PI, 0.14, 0, 0.2), k.sdf(S.box(0, -0.32, 0, 0.72, 0.55, 0.3, 0.14), k.mat(C.gold), [[-0.9, -1, -0.5], [0.9, 0.4, 0.5]]), k.ball(0.17, k.mat(C.dark, { flat: true }), [0, -0.28, 0.3])),
  pokal: (k) => { const m = k.mat(C.gold); return G(k, k.lathe([[0, -0.9], [0.5, -0.9], [0.46, -0.7], [0.14, -0.55], [0.14, -0.2], [0.5, 0.05], [0.66, 0.8], [0.56, 0.8], [0, 0.4]], m), arc(k, m, 0.32, PI / 2, PI * 1.5, 0.1, -0.6, 0.4), arc(k, m, 0.32, -PI / 2, PI / 2, 0.1, 0.6, 0.4), k.cookie(star(5, 0.26, 0.13), 0.05, k.mat('#fffbe6'), [0, 0.42, 0.62], 0.02)); },
  ball: (k) => bee(k, 1.5),
  trikot: (k) => { const m = k.mat(C.red), w = k.mat(C.paper); return G(k, k.cookie([[-0.35, 0.75], [-0.95, 0.4], [-0.72, -0.02], [-0.5, 0.1], [-0.5, -0.85], [0.5, -0.85], [0.5, 0.1], [0.72, -0.02], [0.95, 0.4], [0.35, 0.75], [0, 0.55]], 0.25, m), k.box(0.26, 1.2, 0.06, w, [0, -0.22, 0.2])); },
  team: (k) => { const h = (x: number, y: number, z: number, c: string, s: string) => G(k, k.ball(0.33, k.mat(c), [x, y + 0.42, z]), k.sdf(S.egg(x, y - 0.25, z, 0.42, 0.4, 0.3), k.mat(s), [[-1.2, -1.1, -0.8], [1.2, 0.6, 0.8]])); return G(k, h(-0.52, 0.12, -0.3, '#a8b6d8', C.blue), h(0.52, 0.12, -0.3, '#6cc05a', C.blue), h(0, -0.18, 0.2, '#e9a549', C.red)); },
  karte: (k) => { const p = k.mat('#ffe9bd'), g = k.mat(C.green), r = k.mat(C.red); return G(k, k.cookie([[-0.95, 0.62], [-0.32, 0.8], [0.32, 0.62], [0.95, 0.8], [0.95, -0.62], [0.32, -0.8], [-0.32, -0.62], [-0.95, -0.8]], 0.1, p), k.ball(0.28, g, [-0.5, 0.2, 0.1], [1, 0.8, 0.3]), rot(k.box(0.44, 0.12, 0.1, r, [0.45, -0.25, 0.15]), 0.8), rot(k.box(0.44, 0.12, 0.1, r, [0.45, -0.25, 0.15]), -0.8)); },
  freistoss: (k) => { const m = k.mat('#fffaf0'); return G(k, L(k, m, [-0.9, -0.5], [-0.9, 0.75], 0.09), L(k, m, [0.9, -0.5], [0.9, 0.75], 0.09), L(k, m, [-0.9, 0.75], [0.9, 0.75], 0.09), ...[-0.45, 0, 0.45].map((x) => k.box(0.05, 1.2, 0.04, k.mat('#cfd8ea'), [x, 0.12, -0.1])), ...[0.35, -0.1].map((y) => k.box(1.7, 0.05, 0.04, k.mat('#cfd8ea'), [0, y, -0.1])), bee(k, 0.75, 0.2, -0.5)); },
  tag: (k) => { const p = k.mat(C.paper), r = k.mat(C.red); return G(k, k.box(1.6, 1.45, 0.25, p, [0, -0.12, 0]), k.box(1.6, 0.42, 0.3, r, [0, 0.55, 0]), L(k, k.mat(C.dark), [-0.42, 0.65], [-0.42, 0.95], 0.08), L(k, k.mat(C.dark), [0.42, 0.65], [0.42, 0.95], 0.08), k.cookie(star(5, 0.45, 0.22), 0.06, k.mat(C.gold), [0, -0.28, 0.18], 0.03)); },
  blume: flower,
  tempo: (k) => { const b = k.mat(C.red), s = k.mat(C.paper), w = k.mat('#cfe8ff'); return G(k, k.sdf(S.melt(0.15, S.egg(-0.15, -0.35, 0, 0.6, 0.3, 0.3), S.limb([-0.45, -0.3, 0], [-0.45, 0.35, 0], 0.27)), b, [[-1, -0.8, -0.5], [0.8, 0.8, 0.5]]), k.box(1.2, 0.16, 0.5, s, [-0.15, -0.66, 0]), ...[0, 1, 2].map((i) => rot(k.ball(0.36 - i * 0.06, w, [0.28 - i * 0.04, 0.58 - i * 0.24, 0.1 + i * 0.05], [1.5, 0.42, 0.4]), 0.5 - i * 0.25))); },
  schuss: (k) => G(k, bee(k, 1, 0.35, 0.3), ...[0, 1, 2].map((i) => L(k, k.mat(C.gold), [-0.25 + i * 0.28, -0.05 - i * 0.24], [-0.8 + i * 0.28, -0.6 - i * 0.18], 0.1, 0.03))),
  gefuehl: (k) => G(k, arc(k, k.mat(C.blue), 0.72, 0.6, 5.2, 0.14), bee(k, 0.9), rot(k.cookie([[-0.32, 0], [0.32, 0], [0, 0.42]], 0.2, k.mat(C.blue), [0.6, 0.5, 0], 0.03), 0.3)),
  abwehr: (k) => { const m = k.mat(C.green), c = k.mat(C.paper); return G(k, k.sdf(S.melt(0.1, S.box(0, -0.1, 0, 0.5, 0.42, 0.22, 0.18), ...[-0.42, -0.14, 0.14, 0.42].map((x) => S.limb([x, 0.1, 0], [x * 1.1, 0.68 - Math.abs(x) * 0.3, 0], 0.15)), S.limb([-0.4, -0.2, 0], [-0.78, 0.12, 0], 0.16)), m, [[-1.1, -0.8, -0.5], [1.1, 1, 0.5]], 0.05), k.box(0.95, 0.32, 0.5, c, [0, -0.66, 0])); },
  komet: (k) => { const o = k.mat('#ff8a3c'), g = k.mat(C.gold); return G(k, L(k, o, [0.35, 0.35], [-0.95, -0.95], 0.5, 0.05), L(k, g, [0.35, 0.35], [-0.5, -0.5], 0.42, 0.05), bee(k, 1, 0.38, 0.38)); },
  kringel: (k) => { const m = k.mat(C.pink), g = G(k); let q: P = [0.1, 0]; for (let i = 1; i < 22; i++) { const t = i * 0.55, r = 0.1 + i * 0.038, p: P = [cos(t) * r, sin(t) * r]; g.add(L(k, m, q, p, 0.12)); q = p; } return g; },
  hopser: (k) => { const m = k.mat(C.green); return G(k, arc(k, m, 0.3, 0, PI, 0.11, -0.62, -0.6), arc(k, m, 0.42, 0, PI, 0.11, 0.1, -0.6), bee(k, 0.85, 0.5, 0.45)); },
  tunnel: (k) => { const e = k.mat('#a8714a'), d = k.mat('#5a3a3a', { flat: true }); return G(k, k.sdf(S.egg(0, -0.75, 0, 1, 0.62, 0.5), e, [[-1.15, -0.8, -0.6], [1.15, 0.1, 0.6]]), k.ball(0.42, d, [0, -0.3, 0.4], [1.2, 0.5, 0.3]), bee(k, 0.95, 0, 0.3)); },
  drilling: (k) => G(k, bee(k, 0.8, -0.5, -0.35), bee(k, 0.8, 0.5, -0.35), bee(k, 0.95, 0, 0.45)),
  zickzack: (k) => k.cookie([[0.2, 1], [-0.6, -0.1], [-0.05, -0.1], [-0.25, -1], [0.62, 0.22], [0.08, 0.22]], 0.25, k.mat(C.gold), [0, 0, 0], 0.05),
  blase: (k) => G(k, k.ball(0.88, k.mat(['#7fb8e8', '#a0d2f4', '#c4e8fc', '#e6f8ff', '#ffffff']), [0, 0, -0.3], [1, 1, 0.2]), bee(k, 0.85), k.ball(0.15, k.mat('#ffffff', { flat: true, weight: 3 }), [-0.45, 0.5, 0.4])),
  frost: (k) => { const m = k.mat('#a8e0ff'), g = G(k); for (let i = 0; i < 6; i++) { const t = (i * PI) / 3 + PI / 2, d = (r: number, o: number): P => [cos(t + o) * r, sin(t + o) * r]; g.add(L(k, m, [0, 0], d(0.92, 0), 0.1), L(k, m, d(0.5, 0), d(0.8, 0.38), 0.075), L(k, m, d(0.5, 0), d(0.8, -0.38), 0.075)); } return g; },
  herz: (k) => heart(k, k.mat(C.red)),
  haken: (k) => { const m = k.mat('#8fe07a'); return G(k, L(k, m, [-0.75, 0], [-0.2, -0.6], 0.19), L(k, m, [-0.2, -0.6], [0.8, 0.65], 0.19)); },
  endlos: (k) => { const m = k.mat(C.violet); return G(k, arc(k, m, 0.42, 0, PI * 2, 0.15, -0.46), arc(k, m, 0.42, 0, PI * 2, 0.15, 0.46)); },
};
export default sheet({ name: 'icons', standalone: true, scale: 12.5, canvas: 28, pitch: 6, centerY: 0, clips: { idle: { frames: ICONS.length, fps: 1 } }, build(k) { const all = ICONS.map((n) => k.group([0, 0, 0], make[n](k))), root = k.group([0, 0, 0], ...all); return { root, pose({ frame }) { all.forEach((o, i) => { o.visible = i === frame; }); } }; } });
