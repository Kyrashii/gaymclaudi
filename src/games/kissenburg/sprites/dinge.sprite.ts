import { S, THREE, seeded, sheet, star, type Kit, type SheetDef } from '@sprites';

const { sin, cos, PI, abs } = Math;
type Make = (k: Kit) => THREE.Object3D | { root: THREE.Object3D; pose(p: { a: number; t: number }): void };
/** One tile is about 1.86 units wide at this scale. */
const thing = (name: string, make: Make, o: Partial<SheetDef> = {}) => sheet({
  name, scale: 14, canvas: 64, pitch: 34, centerY: 0.8, contrast: 0.95, ...o,
  build(k) { const m = make(k), r = 'root' in m ? m : { root: m, pose: undefined }, root = k.group([0, 0, 0], r.root); return { root, pose: r.pose }; },
});
const turn = <T extends THREE.Object3D>(o: T, y: number, z = 0, x = 0) => { o.rotation.set(x, y, z); return o; };


/* In the way: two or three things per place. */
const block = (k: Kit, hex: string, hex2: string, s: number, y: number, ry: number, shape: 'star' | 'ring' | 'heart') => {
  const a = k.mat(hex), b = k.mat(hex2), w = k.mat('#fff6e0', { weight: 1.4 });
  const g = k.group([0, y, 0], k.sdf(S.box(0, s, 0, s, s, s, 0.09), (x, yy, z) => (Math.max(abs(x), abs(yy - s), abs(z)) > 0 && [abs(x), abs(yy - s), abs(z)].filter((v) => v > s * 0.74).length > 1 ? b : a), [[-s - 0.15, -0.15, -s - 0.15], [s + 0.15, s * 2 + 0.15, s + 0.15]], 0.045));
  const mark = shape === 'star' ? k.cookie(star(5, s * 0.5, s * 0.24), 0.04, w, [0, s, s + 0.02], 0.02) : shape === 'ring' ? k.torus(s * 0.32, s * 0.12, w, [0, s, s + 0.01]) : k.group([0, s, s], k.ball(s * 0.24, w, [-s * 0.18, s * 0.12, 0], [1, 1, 0.3]), k.ball(s * 0.24, w, [s * 0.18, s * 0.12, 0], [1, 1, 0.3]), turn(k.box(s * 0.42, s * 0.42, 0.08, w, [0, -s * 0.06, 0.01]), 0, PI / 4));
  g.add(mark); g.rotation.y = ry; return g;
};
const walls: Record<string, Make> = {
  'zimmer-1': (k) => k.group([0, 0, 0], block(k, '#f2c14b', '#d99a2f', 0.62, 0, 0.18, 'star'), block(k, '#5fa8d8', '#3c7fb5', 0.4, 1.24, -0.35, 'ring')),
  'zimmer-2': (k) => { const a = ['#e8606b', '#f7f1e3', '#4f9fc9', '#f7c948'].map((c) => k.mat(c)); return k.group([0, 0, 0], k.ball(0.75, (x, y, z) => (y > 0.93 ? a[3] : a[Math.floor(((Math.atan2(x, z) / PI) * 3 + 6.3) % 3)]), [0, 0.74, 0])); },
  'zimmer-3': (k) => k.group([0, 0, 0], block(k, '#e8788f', '#c95374', 0.64, 0, -0.2, 'heart')),
  'bett-1': (k) => { const f = k.mat('#7a6fb8'), d = k.mat('#5a5096'), w = k.mat('#f3e7d6'); return turn(k.group([0, 0, 0], k.sdf(S.cut(S.melt(0.15, S.egg(0, 0.3, 0.25, 0.52, 0.42, 0.7), S.egg(0, 0.3, -0.45, 0.45, 0.38, 0.5)), S.egg(0, 0.75, -0.45, 0.33, 0.55, 0.45)), (_x, y) => (y < 0.12 ? d : f), [[-0.75, -0.25, -1.15], [0.75, 0.95, 1.15]], 0.055), k.ball(0.2, w, [0, 0.72, 0.35], [1, 0.8, 1])), 0.7); },
  'bett-2': (k) => { const g = k.mat(['#6d8fc0', '#8bb0dc', '#b4d2f2', '#e2f2ff', '#ffffff']), l = k.mat('#d8804a'), m = ['#e8606b', '#ffd35c', '#6fd3a0', '#a98ef0'].map((c) => k.mat(c, { weight: 1.6 })), o = k.group([0, 0, 0], k.tube(0.6, 0.6, 1.05, g, [0, 0, 0]), k.tube(0.64, 0.64, 0.26, l, [0, 1.05, 0])); for (let i = 0; i < 9; i++) o.add(k.ball(0.15, m[i % 4], [cos(i * 1.2) * 0.5, 0.2 + (i % 4) * 0.19, abs(sin(i * 1.2)) * 0.5 + 0.03])); return o; },
  'bett-3': (k) => { const c = k.mat('#a7845f'), d = k.mat('#7f6048'), t = k.mat('#e8c98e'); return turn(k.group([0, 0, 0], k.box(1.35, 0.8, 1.05, c, [0, 0.4, 0]), k.box(1.45, 0.24, 1.15, d, [0, 0.86, 0]), k.box(0.3, 0.26, 1.17, t, [0, 0.86, 0])), 0.22); },
  'bad-1': (k) => { const b = k.mat('#6fc7b7'), w = k.mat('#ffffff'), p = k.mat('#f7a8bf'); return k.group([0, 0, 0], k.lathe([[0, 0], [0.5, 0], [0.55, 0.1], [0.55, 1.05], [0.3, 1.3], [0.2, 1.32], [0.2, 1.5], [0, 1.5]], (_x, y) => (y > 1.3 ? w : y > 0.32 && y < 0.85 ? w : b)), k.ball(0.2, p, [0, 0.58, 0.5], [1, 1, 0.3]), k.box(0.4, 0.12, 0.18, w, [0.12, 1.52, 0.05])); },
  'bad-2': (k) => { const w = k.mat('#f4f1fb'), d = k.mat('#c9c1dc'), r = k.tube(0.55, 0.55, 0.85, (x, y, z) => (y > 0.4 && Math.hypot(x, z) < 0.21 ? d : w)); return k.group([0, 0, 0], r, k.tube(0.2, 0.2, 0.03, k.mat('#a58c74'), [0, 0.84, 0]), k.box(0.5, 0.75, 0.05, w, [0.3, 0.38, 0.5])); },
  'bad-3': (k) => { const y = k.mat('#ffd35c'), d = k.mat('#e0a438'), g = k.mat('#6fbf73'), rnd = seeded(5); return k.group([0, 0, 0], k.sdf(S.box(0, 0.4, 0, 0.68, 0.36, 0.5, 0.13), (x, yy, z) => (sin(x * 13 + 1) * sin(yy * 14) * sin(z * 13 + rnd() * 0.2) > 0.42 ? d : y), [[-0.85, -0.1, -0.65], [0.85, 0.95, 0.65]], 0.05), k.box(1.3, 0.16, 0.94, g, [0, 0.8, 0])); },
  'tisch-1': (k) => { const m = k.mat('#e4685f'), w = k.mat('#fff4e2'), g = k.group([0, 0, 0], k.tube(0.56, 0.56, 1.0, (_x, y) => (y > -0.1 && y < 0.2 ? w : m), [0, 0, 0]), k.tube(0.47, 0.47, 0.03, k.mat('#4a3048'), [0, 1.0, 0])); for (const [x, z, c, h, r] of [[-0.2, 0.05, '#5fa8d8', 0.75, 0.15], [0.18, -0.12, '#f2c14b', 0.95, -0.12], [0.12, 0.2, '#6fbf73', 0.6, -0.3]] as const) g.add(turn(k.group([x, 0.9, z], k.tube(0.09, 0.09, h, k.mat(c), [0, 0, 0], 6), k.tube(0.09, 0.01, 0.2, k.mat('#f3d6a6'), [0, h, 0], 8)), 0, r)); return g; },
  'tisch-2': (k) => { const a = k.mat('#f08a9b'), b = k.mat('#5d8fd0'); return turn(k.sdf(S.box(0, 0.42, 0, 0.75, 0.38, 0.45, 0.13), (x) => (x > 0.12 ? b : a), [[-0.9, -0.1, -0.6], [0.9, 0.95, 0.6]], 0.05), 0.35); },
  'tisch-3': (k) => { const t = k.mat(['#c9a24a', '#e0bd62', '#f4d98a', '#fff0b8', '#ffffff']), d = k.mat('#4b5a86'); return k.group([0, 0, 0], turn(k.torus(0.45, 0.24, t, [0, 0.68, 0]), 0.5), k.sdf(S.box(0, 0.15, 0, 0.8, 0.15, 0.42, 0.1), d, [[-0.95, -0.1, -0.55], [0.95, 0.45, 0.55]], 0.05)); },
  'dach-1': (k) => { const c = k.mat('#c99a62'), d = k.mat('#a3754a'), t = k.mat('#efd9a8'); const g = k.group([0, 0, 0], k.box(1.3, 0.95, 1.05, (x) => (abs(x) < 0.14 ? t : c), [0, 0.48, 0])); for (const s of [-1, 1]) g.add(turn(k.box(0.62, 0.05, 1.05, d, [0.85 * s, 1.06, 0]), 0, s * 0.5)); return turn(g, 0.14); },
  'dach-2': (k) => { const w = k.mat('#8a5a4a'), b = k.mat('#e0b45a', { weight: 1.3 }), d = k.mat('#6b4040'); return turn(k.group([0, 0, 0], k.sdf(S.melt(0.03, S.box(0, 0.36, 0, 0.72, 0.36, 0.48, 0.07), S.egg(0, 0.72, 0, 0.72, 0.36, 0.48)), (x, y) => (abs(abs(x) - 0.45) < 0.09 ? b : y > 0.68 && y < 0.76 ? d : w), [[-0.9, -0.1, -0.65], [0.9, 1.25, 0.65]], 0.05), k.box(0.2, 0.26, 0.08, b, [0, 0.68, 0.5])), -0.16); },
  'dach-3': (k) => { const s = k.mat(['#d98a5a', '#eaa870', '#f8cf98', '#ffe9c2', '#fff8e4'], { glow: 0.25 }), m = k.mat('#7a5a8f'); return k.group([0, 0, 0], k.tube(0.42, 0.36, 0.12, m), k.tube(0.06, 0.06, 0.7, m, [0, 0.1, 0], 10), k.tube(0.62, 0.34, 0.7, s, [0, 0.72, 0], 18)); },
};
const cushion = (a: string, b: string): Make => (k) => { const m = k.mat(a), n = k.mat(b, { weight: 1.2 }); const g = k.group([0, 0, 0], k.sdf((x, y, z) => { const e = Math.max(abs(x), abs(z)), h = 0.2 * Math.sqrt(Math.max(0.02, 1 - (e / 0.9) ** 4)); return Math.max(abs(y - 0.18) - h, e - 0.84 + 0.1 * (1 - Math.min(abs(x), abs(z)) / 0.9)) * 0.6; }, (x, _y, z) => (abs(((x + z) * 2.1 + 20) % 2 - 1) < 0.22 ? n : m), [[-1, -0.1, -1], [1, 0.5, 1]], 0.05)); for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(k.ball(0.1, n, [0.82 * x, 0.18, 0.82 * z])); return g; };
const brick = (k: Kit, hex: string, x: number, z: number, y: number, ry: number, n = 2) => { const m = k.mat(hex), g = k.group([x, y, z], k.box(0.24 * n, 0.24, 0.44, m, [0, 0.12, 0])); for (let i = 0; i < n; i++) for (const e of [-1, 1]) g.add(k.tube(0.07, 0.07, 0.09, m, [(i - (n - 1) / 2) * 0.24, 0.23, e * 0.11], 10)); g.rotation.y = ry; return g; };
const tower: Make = (k) => k.group([0, 0, 0], block(k, '#ef7f6a', '#c95a50', 0.4, 0, 0.1, 'ring'), block(k, '#7cc06a', '#549a50', 0.34, 0.8, -0.3, 'star'), block(k, '#6f9fe0', '#4a78bd', 0.29, 1.48, 0.25, 'heart'));
const crate: Make = (k) => { const w = k.mat('#b9774a'), d = k.mat('#8a5238'), i = k.mat('#3a2440', { flat: true }), g = k.group([0, 0, 0], k.box(1.3, 0.12, 1.05, d, [0, 0.06, 0]), k.box(1.1, 0.9, 0.85, i, [0, 0.55, 0])); for (let n = 0; n < 5; n++) g.add(k.box(0.14, 0.95, 0.1, w, [-0.56 + n * 0.28, 0.56, 0.5])); g.add(k.box(1.36, 0.2, 1.1, w, [0, 1.12, 0]), k.box(0.26, 0.24, 0.1, k.mat('#f2c14b', { weight: 1.5 }), [0, 0.98, 0.56])); const eye = k.mat('#ffffff', { flat: true, weight: 4, glow: 0.6 }); const e = [-1, 1].map((s) => k.ball(0.07, eye, [0.14 * s, 0.6, 0.6], [0.9, 1.3, 0.3])); g.add(...e); return { root: g, pose: ({ a, t }) => { g.rotation.z = sin(a * 2) * 0.05; e.forEach((x) => x.scale.set(0.063, t > 0.8 ? 0.015 : 0.09, 0.02)); } }; };

/* Things to pick up, floating a little. */
const float = (o: (k: Kit) => THREE.Object3D): Make => (k) => { const x = o(k), g = k.group([0, 0, 0], k.group([0, 0.62, 0], x)); return { root: g, pose: ({ a }) => { g.children[0].position.y = 0.62 + sin(a) * 0.09; x.rotation.y = sin(a) * 0.5; } }; };
export const knopf = (k: Kit) => { const m = k.mat('#ff7f95'), n = k.mat('#d9506f'), h = k.mat('#7a2444', { flat: true, weight: 2 }), t = k.tube(0.46, 0.46, 0.16, (x, _y, z) => (Math.hypot(x, z) > 0.35 ? m : n), [0, 0, 0], 28), g = k.group([0, 0, 0], turn(t, 0, 0, PI / 2)); for (const x of [-1, 1]) for (const y of [-1, 1]) g.add(k.ball(0.075, h, [0.13 * x, -0.0 + 0.13 * y, 0.17], [1, 1, 0.4])); return g; };
const items: Record<string, Make> = {
  keks: float((k) => { const c = k.mat('#dfa058'), d = k.mat('#6b3f34', { weight: 1.8 }), g = k.group([0, 0, 0], k.ball(0.47, c, [0, 0, 0], [1, 1, 0.35])); for (const [x, y] of [[-0.2, 0.18], [0.17, 0.2], [0.02, -0.05], [-0.22, -0.18], [0.24, -0.16]]) g.add(k.ball(0.085, d, [x, y, 0.13])); return g; }),
  knopf: float(knopf),
  batterie: float((k) => { const g = k.mat('#ffcf4a'), b = k.mat('#4a4668'), l = k.mat('#ffffff', { flat: true, weight: 2 }); return turn(k.group([0, -0.42, 0], k.tube(0.26, 0.26, 0.78, (_x, y) => (y > 0.12 ? g : b), [0, 0, 0], 18), k.tube(0.1, 0.1, 0.1, k.mat('#dfe6f0'), [0, 0.78, 0], 12), k.box(0.2, 0.07, 0.05, l, [0, 0.3, 0.26]), k.box(0.07, 0.2, 0.05, l, [0, 0.3, 0.26])), 0, -0.2); }),
  puzzle: float((k) => { const m = k.mat('#8f7fe6'); return turn(k.sdf(S.cut(S.melt(0.04, S.box(0, 0, 0, 0.36, 0.36, 0.12, 0.05), S.ball(0.47, 0, 0, 0.15), S.ball(0, 0.47, 0, 0.15)), S.ball(-0.32, 0, 0, 0.16)), m, [[-0.55, -0.55, -0.3], [0.75, 0.75, 0.3]], 0.035), 0, 0.2); }),
};
const plug: Make = (k) => { const r = k.mat('#4d5878'), c = k.mat('#dfe6f2', { weight: 1.3 }), g = k.group([0, 0, 0], k.tube(0.62, 0.55, 0.14, r), k.torus(0.13, 0.05, c, [0, 0.24, 0])); for (let i = 0; i < 4; i++) g.add(k.ball(0.055, c, [0.2 + i * 0.14, 0.17, 0.12 + i * i * 0.05])); return g; };

/* The pillow fort itself, and what glitters around it. */
const fort: Make = (k) => {
  const quilt = ['#5fb0a8', '#f2a65f', '#e8748c', '#8f86d8', '#f7d071', '#7fb8e8'].map((c) => k.mat(c)), seam = k.mat('#fff3dc', { weight: 1.3 }), dark = k.mat('#3b2a5a', { flat: true }), warm = k.mat(['#e88a3a', '#f7ab4a', '#ffc96b', '#ffe3a0', '#fff6d8'], { glow: 0.8, soft: true }), pole = k.mat('#a8683f'), glow = k.mat(['#ffb23d', '#ffd05c', '#ffe58a', '#fff4c4', '#ffffff'], { glow: 1, weight: 2, soft: true });
  // A blanket over a rope: two slopes with a sag.
  const top = (x: number, z: number) => 2.55 - abs(x) * 1.02 - 0.18 * cos(z * 1.6) + 0.1 * sin(z * 3 + x) - (abs(x) > 1.75 ? 0.16 * sin(z * 5) : 0);
  const geo = new THREE.PlaneGeometry(4.5, 2.9, 60, 40); geo.rotateX(-PI / 2); const p = geo.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setY(i, Math.max(0.05, top(p.getX(i), p.getZ(i)))); geo.computeVertexNormals();
  const paint = (x: number, _y: number, z: number) => { const u = x * 1.35 + 10, v = z * 1.35 + 10; return abs(u - Math.round(u)) < 0.06 || abs(v - Math.round(v)) < 0.06 ? seam : quilt[(Math.floor(u) * 5 + Math.floor(v) * 3 + ((Math.floor(u) * Math.floor(v)) % 3)) % 6]; };
  const root = k.group([0, 0, 0], k.geo(geo, paint), k.box(3.1, 0.05, 2.5, dark, [0, 0.03, -0.1]));
  root.add(k.cookie([[-1.55, 0], [1.55, 0], [0.1, 2.2], [-0.1, 2.2]], 0.05, warm, [0, 0.02, -0.7], 0));
  for (const s of [-1, 1]) for (const z of [-1.35, 1.35]) root.add(turn(k.tube(0.07, 0.06, 2.75, pole, [0.16 * s, 0, z], 8), 0, s * 0.04));
  const cu = [['#f7b6c8', '#ffffff', -1.75, 0.35, 1.3, 0.3], ['#8fc4e8', '#ffffff', 1.8, 0.35, 1.25, -0.35], ['#f7d071', '#e89a4a', -2.2, 0.32, 0.55, 0.8], ['#a99be8', '#ffffff', 2.25, 0.32, 0.4, 1.2]] as const;
  for (const [a, b, x, y, z, r] of cu) { const m = k.mat(a), n = k.mat(b); root.add(turn(k.sdf(S.melt(0.1, S.egg(0, 0, 0, 0.62, 0.4, 0.34)), (px, py) => (abs(((px + py) * 3 + 9) % 2 - 1) < 0.2 ? n : m), [[-0.8, -0.55, -0.5], [0.8, 0.55, 0.5]], 0.05, [x, y, z]), r)); }
  const bulbs = Array.from({ length: 9 }, (_, i) => { const x = -1.9 + i * 0.475, b = k.ball(0.085, glow, [x, top(x, 1.4) - 0.05 - 0.1 * abs(sin(i * 1.57)), 1.52]); root.add(b); return b; });
  const flag = k.cookie([[0, 0], [0.7, 0.18], [0, 0.42]], 0.03, quilt[2], [0.05, 2.75, 1.35], 0.02); root.add(flag);
  return { root, pose: ({ a }) => { bulbs.forEach((b, i) => b.scale.setScalar(0.085 * (0.85 + 0.35 * Math.max(0, sin(a + i * 2.1))))); flag.rotation.y = sin(a) * 0.35 - 0.1; } };
};
/** Krümel's paw, straight from above. */
const paw: Make = (k) => { const f = k.mat('#f7e3c8'), o = k.mat('#d98a4f'), g = k.group([0, 0, 0], k.sdf(S.melt(0.25, S.egg(0, 0.5, 0, 1.15, 0.5, 0.95), S.limb([0, 0.7, -0.6], [0, 2.6, -2.4], 0.85, 0.8), ...[-0.75, -0.26, 0.26, 0.75].map((x) => S.ball(x, 0.42, 0.75 - abs(x) * 0.3, 0.34))), (_x, y) => (y > 1.3 ? o : f), [[-1.7, -0.2, -3.6], [1.7, 3.8, 1.4]], 0.09)); return g; };

/* Little things that fly about. */
const bit = (name: string, make: Make, o: Partial<SheetDef> = {}) => thing(name, make, { scale: 9, canvas: 24, pitch: 0, centerY: 0, outline: 'none', ...o });
const line = (k: Kit, m: ReturnType<Kit['mat']>, a: [number, number, number], b: [number, number, number], r = 0.09) => k.sdf(S.limb(a, b, r), m, [[-1.1, -1.1, -0.3], [1.1, 1.1, 0.3]], 0.07);
const bits = [
  bit('watte', (k) => k.sdf(S.melt(0.1, S.ball(0, 0, 0, 0.32), S.ball(0.28, 0.08, 0, 0.22), S.ball(-0.26, -0.06, 0, 0.24)), k.mat('#ffffff'), [[-0.6, -0.5, -0.45], [0.6, 0.5, 0.45]])),
  bit('funkel', (k) => k.cookie(star(4, 0.6, 0.16), 0.1, k.mat('#fff0a8', { glow: 1, flat: true }))),
  bit('sternchen', (k) => k.cookie(star(5, 0.55, 0.26), 0.12, k.mat(['#e89a3a', '#ffb84a', '#ffd76e', '#fff0a8', '#ffffff'], { glow: 0.9 })), { outline: 'auto' }),
  bit('herzchen', (k) => { const m = k.mat('#ff6b88', { glow: 0.5 }); return k.group([0, 0, 0], k.ball(0.27, m, [-0.19, 0.14, 0]), k.ball(0.27, m, [0.19, 0.14, 0]), turn(k.box(0.42, 0.42, 0.3, m, [0, -0.06, 0]), 0, PI / 4)); }, { outline: 'auto' }),
  bit('tropfen', (k) => k.sdf(S.limb([0, -0.12, 0], [0, 0.38, 0], 0.26, 0.03), k.mat(['#3f8fd0', '#5fb4ea', '#8fd6f7', '#c9f0ff', '#ffffff'], { glow: 0.3 }), [[-0.4, -0.5, -0.4], [0.4, 0.55, 0.4]])),
  bit('staub', (k) => k.sdf(S.melt(0.1, S.ball(0, 0, 0, 0.3), S.ball(0.24, -0.1, 0, 0.2), S.ball(-0.24, 0.1, 0, 0.18)), k.mat('#a79bc4'), [[-0.6, -0.5, -0.45], [0.6, 0.5, 0.45]])),
  bit('nadel', (k) => k.group([0, 0, 0], line(k, k.mat('#e8eef8'), [-0.8, 0, 0], [0.8, 0, 0], 0.07), line(k, k.mat('#ff5f7f'), [-1, 0.12, 0], [-0.75, 0, 0], 0.07)), { outline: 'auto' }),
  bit('mine', (k) => k.group([0, 0, 0], line(k, k.mat('#4a3f63'), [-0.6, 0, 0], [0.5, 0, 0], 0.11)), { outline: 'auto' }),
  bit('heftklammer', (k) => { const m = k.mat('#e8eef8'); return k.group([0, 0, 0], line(k, m, [-0.4, 0.3, 0], [0.4, 0.3, 0]), line(k, m, [-0.4, 0.3, 0], [-0.4, -0.35, 0]), line(k, m, [0.4, 0.3, 0], [0.4, -0.35, 0])); }, { outline: 'auto' }),
  bit('flieger', (k) => { const m = k.mat('#ffd6e3'), n = k.mat('#e283ae'); return k.group([0, 0, 0], k.cookie([[-0.6, 0.35], [0.7, 0], [-0.3, 0.02]], 0.05, m, [0, 0, 0], 0.02), k.cookie([[-0.6, -0.2], [0.7, 0], [-0.3, 0.02]], 0.05, n, [0, 0, 0], 0.02)); }, { outline: 'auto' }),
  bit('zzz', (k) => { const m = k.mat('#d9d4ff', { flat: true, glow: 0.8 }); return k.group([0, 0, 0], line(k, m, [-0.35, 0.35, 0], [0.35, 0.35, 0]), line(k, m, [0.35, 0.35, 0], [-0.35, -0.35, 0]), line(k, m, [-0.35, -0.35, 0], [0.35, -0.35, 0])); }, { outline: '#3b2a5a' }),
  bit('note', (k) => { const m = k.mat('#ffe9a8', { flat: true, glow: 0.8 }); return k.group([0, 0, 0], k.ball(0.2, m, [-0.12, -0.35, 0], [1.2, 0.9, 1]), line(k, m, [0.08, -0.3, 0], [0.08, 0.45, 0], 0.07), line(k, m, [0.08, 0.45, 0], [0.38, 0.22, 0], 0.08)); }, { outline: '#3b2a5a' }),
  bit('blase', (k) => k.torus(0.95, 0.07, k.mat('#c9f0ff', { flat: true, glow: 0.6 })), { scale: 12, canvas: 32 }),
  bit('netz', (k) => { const m = k.mat('#f1ecff', { flat: true }), g = k.group(); for (let i = 0; i < 3; i++) g.add(line(k, m, [cos(i * 1.05) * 0.95, sin(i * 1.05) * 0.95, 0], [-cos(i * 1.05) * 0.95, -sin(i * 1.05) * 0.95, 0], 0.045)); g.add(k.torus(0.45, 0.045, m), k.torus(0.82, 0.045, m)); return g; }, { scale: 12, canvas: 32, pitch: 38 }),
];


export default [
  ...Object.entries(walls).map(([n, m]) => thing(n, m)),
  thing('kissen-1', cushion('#f0a0b6', '#fff0f3')), thing('kissen-2', cushion('#7fb8e0', '#e9f6ff')), thing('kissen-3', cushion('#f2cc6a', '#fff6dc')),
  thing('spitz', (k) => k.group([0, 0, 0], brick(k, '#e8574f', -0.42, 0.3, 0, 0.5), brick(k, '#4f8fd8', 0.4, 0.38, 0, -0.4), brick(k, '#f5c542', 0.06, -0.3, 0, 1.2), brick(k, '#5fb86a', -0.5, -0.42, 0, -0.9, 1), brick(k, '#f08fb0', 0.58, -0.35, 0, 0.2, 1), brick(k, '#f5c542', 0.02, 0.12, 0.24, 0.1, 1))),
  thing('turm', tower), thing('kiste', crate, { clips: { idle: { frames: 8, fps: 8 } } }), thing('stoepsel', plug),
  ...Object.entries(items).map(([n, m]) => thing(n, m, { clips: { idle: { frames: 8, fps: 8 } }, pitch: 18, scale: 13 })),
  thing('burg', fort, { scale: 21, canvas: [128, 112], pitch: 20, centerY: 1.35, clips: { idle: { frames: 6, fps: 5 } } }),
  thing('pfote', paw, { scale: 17, canvas: [96, 112], pitch: 38, centerY: 1.1 }),
  ...bits,
];
