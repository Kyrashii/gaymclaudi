import { S, THREE, sheet, star, type Kit, type Mat } from '@sprites';
import { ICONS, type Icon } from '../ui/icons';
import { knopf } from './dinge.sprite';

const { sin, cos, PI, abs } = Math;
type P = [number, number];
/** Models about 1.8 units across, seen from the front. */
const L = (k: Kit, m: Mat, a: P, b: P, r = 0.13, r2 = r) => k.sdf(S.limb([a[0], a[1], 0], [b[0], b[1], 0], r, r2), m, [[-1.15, -1.15, -0.4], [1.15, 1.15, 0.4]], 0.06);
const G = (k: Kit, ...o: THREE.Object3D[]) => k.group([0, 0, 0], ...o);
const rot = <T extends THREE.Object3D>(o: T, z: number) => { o.rotation.z = z; return o; };
const heart = (k: Kit, m: Mat, s = 1, x = 0, y = 0) => { const g = k.group([x, y, 0], k.ball(0.45, m, [-0.32, 0.24, 0]), k.ball(0.45, m, [0.32, 0.24, 0]), rot(k.box(0.7, 0.7, 0.5, m, [0, -0.1, 0]), PI / 4)); g.scale.setScalar(s); return g; };
const arrow = (k: Kit, m: Mat, x = 0, y = 0, s = 1, z = 0) => { const g = k.group([x, y, 0], k.cookie([[-0.7, 0.2], [0, 0.2], [0, 0.55], [0.75, 0], [0, -0.55], [0, -0.2], [-0.7, -0.2]], 0.2, m, [0, 0, 0], 0.05)); g.scale.setScalar(s); g.rotation.z = z; return g; };
const drop = (k: Kit, m: Mat, x: number, y: number, s: number) => k.sdf(S.limb([x, y - 0.12 * s, 0], [x, y + 0.6 * s, 0], 0.4 * s, 0.03), m, [[-1.1, -1.1, -0.6], [1.1, 1.1, 0.6]], 0.06);
const arc = (k: Kit, m: Mat, r: number, from: number, to: number, w = 0.12, x = 0, y = 0) => { const t = k.geo(new THREE.TorusGeometry(r, w, 10, 24, to - from), m, [x, y, 0]); t.rotation.z = from; return t; };
const crane = (k: Kit, x: number, y: number, s: number) => { const a = k.mat('#ffd6e3'), b = k.mat('#e283ae'), g = k.group([x, y, 0], k.cookie([[-0.9, 0.5], [0, 0.1], [0.05, -0.25]], 0.05, a, [0, 0, 0], 0.03), k.cookie([[0.7, 0.75], [0, 0.1], [0.05, -0.25]], 0.05, b, [0, 0, 0], 0.03), k.cookie([[0.85, -0.05], [0, 0.1], [0.05, -0.25]], 0.05, a, [0, 0, 0], 0.03)); g.scale.setScalar(s); return g; };
const C = { red: '#ee5a6a', gold: '#ffc94a', blue: '#5aa6e8', green: '#6fc26a', paper: '#fff4e0', wood: '#b9774a', grey: '#a79bc4', steel: '#dfe7f3', violet: '#8f7fe6', dark: '#4a3560', pink: '#f7a3b8', water: '#5fb8ee' };

const make: Record<Icon, (k: Kit) => THREE.Object3D> = {
  tatze: (k) => { const m = k.mat('#c48a52'), p = k.mat('#7d4a33'); return G(k, k.ball(0.85, m, [0, 0, -0.2], [1, 1, 0.5]), k.ball(0.38, p, [0, -0.25, 0.2], [1.1, 0.9, 0.4]), ...[-0.5, 0, 0.5].map((x) => k.ball(0.19, p, [x, 0.38 - abs(x) * 0.35, 0.2], [1, 1, 0.5]))); },
  schubsen: (k) => G(k, arrow(k, k.mat(C.gold), 0.15, 0, 1), k.box(0.2, 1.4, 0.3, k.mat(C.wood), [-0.85, 0, 0])),
  schild: (k) => { const a = k.mat(C.blue), b = k.mat(C.paper); return G(k, k.cookie([[-0.72, 0.75], [0, 0.95], [0.72, 0.75], [0.68, -0.1], [0, -0.95], [-0.68, -0.1]], 0.2, a), k.cookie(star(5, 0.42, 0.2), 0.1, b, [0, 0.12, 0.2], 0.03)); },
  plumps: (k) => { const m = k.mat('#c48a52'), g = k.mat(C.gold); return G(k, k.ball(0.55, m, [0, 0.35, 0]), k.ball(0.2, m, [-0.4, 0.78, 0]), k.ball(0.2, m, [0.4, 0.78, 0]), L(k, g, [-0.9, -0.1], [-0.6, -0.6]), L(k, g, [0.9, -0.1], [0.6, -0.6]), L(k, g, [-0.35, -0.8], [0.35, -0.8])); },
  nadel: (k) => G(k, L(k, k.mat(C.steel), [-0.6, 0.6], [0.85, -0.85], 0.16, 0.03), arc(k, k.mat(C.red), 0.3, 0.5, 5.2, 0.09, -0.6, 0.6)),
  herz: (k) => heart(k, k.mat(C.red), 1.05), watte: (k) => heart(k, k.mat(C.red), 1.05),
  faden: (k) => { const r = k.mat(C.red), w = k.mat('#e8c58a'), g = G(k, k.tube(0.42, 0.42, 0.85, r, [-0.15, -0.42, 0]), k.tube(0.58, 0.58, 0.2, w, [-0.15, 0.4, 0]), k.tube(0.58, 0.58, 0.2, w, [-0.15, -0.6, 0]), L(k, r, [0.2, 0.1], [0.9, -0.7], 0.08)); return g; },
  naht: (k) => { const g = G(k, heart(k, k.mat('#ff8fa8'), 1)); const w = k.mat(C.paper, { weight: 2 }); for (let i = 0; i < 3; i++) g.add(rot(k.box(0.36, 0.12, 0.1, w, [-0.25 + i * 0.25, 0.25 - i * 0.25, 0.5]), PI / 4)); return g; },
  biss: (k) => { const m = k.mat('#63b868'), w = k.mat('#ffffff'); const t = (x: number, y: number, up: number) => k.cookie([[-0.15, 0], [0.15, 0], [0, 0.42 * up]], 0.14, w, [x, y, 0.1], 0.03); return G(k, k.ball(0.95, m, [0, 0.6, -0.2], [1, 0.5, 0.4]), k.ball(0.95, m, [0, -0.65, -0.2], [1, 0.4, 0.4]), t(-0.5, 0.3, -1), t(0, 0.25, -1), t(0.5, 0.3, -1), t(-0.27, -0.42, 1), t(0.27, -0.42, 1)); },
  wirbel: (k) => G(k, arc(k, k.mat(C.green), 0.68, 0.7, 5.4, 0.17), rot(k.cookie([[-0.4, 0], [0.4, 0], [0, 0.55]], 0.2, k.mat(C.green), [0.55, -0.32, 0], 0.03), 0.4)),
  sprung: (k) => G(k, arc(k, k.mat(C.gold), 0.62, 0.3, PI, 0.14, 0, -0.1), k.cookie([[-0.4, 0], [0.4, 0], [0, -0.55]], 0.2, k.mat(C.gold), [0.62, 0, 0], 0.03), k.box(1.9, 0.18, 0.3, k.mat(C.wood), [0, -0.85, 0])),
  gebruell: (k) => { const m = k.mat('#63b868'), o = k.mat(C.gold); return G(k, k.ball(0.55, m, [-0.45, 0, 0]), k.ball(0.28, k.mat(C.dark, { flat: true }), [-0.2, -0.1, 0.35]), arc(k, o, 0.55, -0.7, 0.7, 0.11, -0.05, 0), arc(k, o, 0.9, -0.7, 0.7, 0.11, -0.05, 0)); },
  funke: (k) => k.cookie(star(6, 0.95, 0.42), 0.2, k.mat('#6fe8d0', { glow: 0.4 })),
  strom: (k) => k.cookie([[0.2, 1], [-0.6, -0.1], [-0.05, -0.1], [-0.25, -1], [0.62, 0.22], [0.08, 0.22]], 0.25, k.mat(C.gold), [0, 0, 0], 0.05),
  schluessel: (k) => { const m = k.mat(C.gold); return G(k, k.torus(0.32, 0.13, m, [-0.42, 0.45, 0]), k.torus(0.32, 0.13, m, [0.42, 0.45, 0]), L(k, m, [0, 0.35], [0, -0.85], 0.14), k.box(0.4, 0.16, 0.2, m, [0.2, -0.75, 0])); },
  magnet: (k) => { const r = k.mat(C.red), w = k.mat(C.steel); return G(k, arc(k, r, 0.55, PI, 2 * PI, 0.23, 0, -0.05), k.box(0.46, 0.5, 0.42, r, [-0.55, 0.15, 0]), k.box(0.46, 0.5, 0.42, r, [0.55, 0.15, 0]), k.box(0.48, 0.32, 0.44, w, [-0.55, 0.55, 0]), k.box(0.48, 0.32, 0.44, w, [0.55, 0.55, 0])); },
  mond: (k) => k.sdf(S.cut(S.egg(0, 0, 0, 0.9, 0.9, 0.35), S.egg(0.45, 0.2, 0, 0.75, 0.75, 0.8)), k.mat('#ffdf7a'), [[-1.1, -1.1, -0.5], [1.1, 1.1, 0.5]]),
  schlaf: (k) => { const m = k.mat('#b9b0ff'), z = (x: number, y: number, s: number) => G(k, L(k, m, [x - s, y + s], [x + s, y + s], 0.11), L(k, m, [x + s, y + s], [x - s, y - s], 0.11), L(k, m, [x - s, y - s], [x + s, y - s], 0.11)); return G(k, z(-0.3, -0.35, 0.45), z(0.55, 0.55, 0.28)); },
  stern: (k) => k.cookie(star(5, 0.98, 0.47), 0.22, k.mat(C.gold), [0, -0.04, 0], 0.07), sternleer: (k) => k.cookie(star(5, 0.98, 0.47), 0.22, k.mat('#8d84a8'), [0, -0.04, 0], 0.07),
  nacht: (k) => G(k, k.ball(0.55, k.mat('#ffdf7a'), [0, -0.15, 0]), k.sdf(S.limb([0, 0.15, 0], [0.6, 0.7, 0], 0.52, 0.12), k.mat(C.violet), [[-0.7, 0.05, -0.7], [0.95, 1.05, 0.7]]), k.ball(0.17, k.mat('#ffffff'), [0.72, 0.68, 0.1]), k.sdf(S.limb([-0.5, 0.1, 0.2], [0.5, 0.1, 0.2], 0.14), k.mat('#ffffff'), [[-0.8, -0.2, -0.1], [0.8, 0.4, 0.5]])),
  tropfen: (k) => drop(k, k.mat(C.water), 0, -0.3, 1.45),
  blase: (k) => G(k, k.ball(0.85, k.mat(['#7fb8e8', '#a0d2f4', '#c4e8fc', '#e6f8ff', '#ffffff']), [0, 0, 0], [1, 1, 0.3]), k.ball(0.17, k.mat('#ffffff', { flat: true, weight: 3 }), [-0.35, 0.38, 0.25]), k.ball(0.22, k.mat('#a0d2f4'), [0.8, -0.72, 0])),
  platsch: (k) => { const w = k.mat(C.water); return G(k, drop(k, w, 0, 0.15, 0.95), drop(k, w, -0.75, -0.25, 0.5), drop(k, w, 0.75, -0.25, 0.5), k.ball(0.85, w, [0, -0.75, 0], [1, 0.25, 0.4])); },
  welle: (k) => { const w = k.mat(C.water), f = k.mat('#ffffff'); return G(k, arc(k, w, 0.55, 0.1, PI, 0.27, -0.2, 0), k.box(1.9, 0.6, 0.4, w, [0, -0.6, 0]), L(k, w, [-0.8, 0], [-0.75, -0.6], 0.28), k.ball(0.17, f, [0.35, 0.05, 0.1]), L(k, f, [-0.6, -0.6], [0.7, -0.6], 0.08)); },
  papier: (k) => crane(k, 0, -0.15, 1.15), schwarm: (k) => G(k, crane(k, -0.4, 0.35, 0.65), crane(k, 0.45, 0.1, 0.6), crane(k, -0.2, -0.6, 0.6)),
  wind: (k) => { const m = k.mat('#8fe0d0'); return G(k, L(k, m, [-0.9, 0.3], [0.35, 0.3], 0.11), arc(k, m, 0.28, -PI / 2, PI * 0.9, 0.11, 0.35, 0.58), L(k, m, [-0.7, -0.15], [0.7, -0.15], 0.11), L(k, m, [-0.9, -0.6], [0.2, -0.6], 0.11)); },
  boe: (k) => { const m = k.mat(C.paper); return G(k, k.ball(0.42, m, [-0.45, 0.1, 0]), k.ball(0.32, m, [-0.8, -0.05, 0]), k.ball(0.32, m, [-0.1, -0.02, 0]), arrow(k, k.mat('#8fe0d0'), 0.4, -0.45, 0.75)); },
  huf: (k) => { const m = k.mat('#c67a45'), h = k.mat('#6b4040'); return G(k, L(k, m, [-0.35, 0.8], [0.05, -0.1], 0.32, 0.26), k.tube(0.5, 0.33, 0.5, h, [0.12, -0.75, 0])); },
  galopp: (k) => { const m = k.mat(C.gold); return G(k, arrow(k, m, 0.35, 0, 0.85), L(k, m, [-0.95, 0.4], [-0.4, 0.4], 0.09), L(k, m, [-0.95, 0], [-0.55, 0], 0.09), L(k, m, [-0.95, -0.4], [-0.4, -0.4], 0.09)); },
  hufeisen: (k) => { const m = k.mat(C.steel), d = k.mat(C.dark, { weight: 2 }); const g = G(k, arc(k, m, 0.62, -0.75, PI + 0.75, 0.22)); for (const a of [0.1, 0.9, 1.57, 2.24, 3.04]) g.add(k.ball(0.08, d, [cos(a) * 0.62, sin(a) * 0.62, 0.22])); return g; },
  ritt: (k) => { const m = k.mat(C.red); return G(k, arrow(k, m, -0.35, 0, 0.75), arrow(k, m, 0.35, 0, 0.75)); },
  klammer: (k) => { const m = k.mat(C.steel); return G(k, L(k, m, [-0.65, 0.5], [0.65, 0.5], 0.15), L(k, m, [-0.65, 0.5], [-0.65, -0.65], 0.15, 0.08), L(k, m, [0.65, 0.5], [0.65, -0.65], 0.15, 0.08)); },
  motte: (k) => { const w = k.mat('#a88466'), b = k.mat('#e8d3b0'); return G(k, k.ball(0.45, w, [-0.5, 0.25, 0], [1, 1, 0.3]), k.ball(0.45, w, [0.5, 0.25, 0], [1, 1, 0.3]), k.ball(0.32, w, [-0.4, -0.4, 0], [1, 1, 0.3]), k.ball(0.32, w, [0.4, -0.4, 0], [1, 1, 0.3]), k.ball(0.55, b, [0, 0, 0.15], [0.38, 1.1, 0.5])); },
  netz: (k) => { const m = k.mat(C.paper), g = G(k, k.torus(0.45, 0.07, m), k.torus(0.85, 0.07, m)); for (let i = 0; i < 3; i++) g.add(L(k, m, [cos(i * 1.05) * 0.95, sin(i * 1.05) * 0.95], [-cos(i * 1.05) * 0.95, -sin(i * 1.05) * 0.95], 0.06)); return g; },
  staub: (k) => k.sdf(S.melt(0.1, S.ball(0, 0, 0, 0.55), S.ball(0.5, -0.2, 0, 0.38), S.ball(-0.5, -0.15, 0, 0.42), S.ball(0.15, 0.4, 0, 0.36)), k.mat(C.grey), [[-1.1, -0.8, -0.8], [1.1, 1, 0.8]]),
  uhr: (k) => { const d = k.mat(C.dark, { weight: 2 }); return G(k, k.ball(0.9, k.mat(C.red), [0, 0, -0.1], [1, 1, 0.3]), k.ball(0.7, k.mat(C.paper), [0, 0, 0.1], [1, 1, 0.3]), k.group([0, 0, 0.5], L(k, d, [0, 0], [0, 0.48], 0.1), L(k, d, [0, 0], [0.36, -0.1], 0.1))); },
  schritt: (k) => { const m = k.mat('#8fce7e'), f = (x: number, y: number) => G(k, k.ball(0.32, m, [x, y, 0], [0.85, 1.2, 0.5]), k.ball(0.22, m, [x, y - 0.55, 0], [0.9, 0.9, 0.5])); return G(k, f(-0.42, 0.05), f(0.42, 0.5)); },
  knopf: (k) => { const g = knopf(k); g.scale.setScalar(1.95); return g; },
  schloss: (k) => G(k, arc(k, k.mat(C.steel), 0.4, 0, PI, 0.12, 0, 0.2), k.sdf(S.box(0, -0.35, 0, 0.68, 0.5, 0.3, 0.12), k.mat('#9a8fb8'), [[-0.85, -1, -0.45], [0.85, 0.3, 0.45]]), k.ball(0.15, k.mat(C.dark, { flat: true, weight: 2 }), [0, -0.3, 0.3])),
  haken: (k) => { const m = k.mat(C.green); return G(k, L(k, m, [-0.75, -0.05], [-0.2, -0.6], 0.2), L(k, m, [-0.2, -0.6], [0.8, 0.6], 0.2)); },
  zurueck: (k) => { const m = k.mat('#f59a55'); return G(k, arc(k, m, 0.58, -1.9, PI * 0.8, 0.16, 0.1, -0.05), rot(k.cookie([[-0.42, 0], [0.42, 0], [0, 0.6]], 0.2, m, [-0.42, 0.35, 0], 0.03), 2.5)); },
  gefahr: (k) => { const d = k.mat(C.dark, { flat: true, weight: 2 }); return G(k, k.sdf(S.egg(0, 0, 0, 0.98, 0.6, 0.3), k.mat(C.paper), [[-1.15, -0.8, -0.5], [1.15, 0.8, 0.5]]), k.ball(0.42, k.mat(C.red), [0, 0, 0.18], [1, 1, 0.4]), k.ball(0.2, d, [0, 0, 0.35], [1, 1, 0.4])); },
  warten: (k) => { const w = k.mat(C.wood), g = k.mat(C.gold); return G(k, k.box(1.3, 0.2, 0.5, w, [0, 0.85, 0]), k.box(1.3, 0.2, 0.5, w, [0, -0.85, 0]), k.cookie([[-0.45, 0.72], [0.45, 0.72], [0, 0]], 0.2, g, [0, 0, 0], 0.04), k.cookie([[-0.45, -0.72], [0.45, -0.72], [0, 0]], 0.2, g, [0, 0, 0], 0.04)); },
  turm: (k) => { const a = k.mat(C.violet), b = k.mat('#ffe08a', { weight: 2 }), g = G(k, k.box(0.95, 1.5, 0.5, a, [0, -0.2, 0])); for (const x of [-0.5, 0, 0.5]) g.add(k.box(0.32, 0.4, 0.5, a, [x, 0.75, 0])); g.add(k.box(0.26, 0.36, 0.1, b, [0, 0.1, 0.27]), k.box(0.36, 0.45, 0.1, k.mat(C.dark), [0, -0.72, 0.27])); return g; },
  buch: (k) => { const c = k.mat('#e0637a'), p = k.mat(C.paper), y = k.mat(C.gold, { weight: 1.5 }); return rot(G(k, k.box(1.3, 1.7, 0.4, c, [0, 0, 0]), k.box(0.12, 1.6, 0.42, p, [0.66, 0, 0]), k.box(0.22, 1.7, 0.44, k.mat('#a83f5c'), [-0.6, 0, 0]), k.cookie(star(5, 0.4, 0.18), 0.05, y, [0.08, 0.15, 0.24], 0.02)), -0.12); },
  krone: (k) => { const g = k.mat(C.gold); return G(k, k.cookie([[-0.9, -0.55], [0.9, -0.55], [0.95, 0.6], [0.42, 0.05], [0, 0.85], [-0.42, 0.05], [-0.95, 0.6]], 0.25, g, [0, 0, 0], 0.05), k.ball(0.15, k.mat(C.red, { weight: 2 }), [0, -0.25, 0.25])); },
  nuss: (k) => { const n = k.mat('#d9964f'), d = k.mat('#a8652f'), h = k.mat('#7d4a33'); return rot(G(k, k.sdf(S.melt(0.1, S.egg(0, -0.25, 0, 0.68, 0.62, 0.5), S.ball(0, -0.85, 0, 0.12)), n, [[-0.85, -1.15, -0.6], [0.85, 0.5, 0.6]]), k.ball(0.8, d, [0, 0.32, 0], [1, 0.5, 0.75]), L(k, h, [0, 0.6], [0.12, 0.95], 0.13), k.ball(0.13, k.mat('#ffe2b0', { flat: true, weight: 2 }), [-0.28, -0.2, 0.5], [0.8, 1.4, 0.4])), -0.2); },
};
export default sheet({
  name: 'icons', standalone: true, scale: 9.2, canvas: 22, pitch: 0, centerY: 0, clips: { idle: { frames: ICONS.length, fps: 1 } },
  build(k) { const all = ICONS.map((n) => make[n](k)); all.forEach((g) => { g.rotation.x += 0.12; g.rotation.y += -0.16; }); return { root: k.group([0, 0, 0], ...all), pose: ({ frame }) => all.forEach((g, i) => (g.visible = i === frame)) }; },
});
