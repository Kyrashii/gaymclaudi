import { seeded, star } from '@sprites';
import { Mo, S, THREE, mon, sin, cos, PI, abs, hypot, max, type Sdf, type V } from './mo';
import { bloom, flame, fluff, leaf, swirl } from './bits';

/** Wool or fur made of many small balls on an egg. */
const wool = (rx: number, ry: number, rz: number, n: number, r: number, seed: number): Sdf => {
  const rnd = seeded(seed), list = Array.from({ length: n }, (_, i) => { const y = 1 - ((i + 0.5) / n) * 2, a = i * 2.39996, q = Math.sqrt(1 - y * y); return S.ball(cos(a) * q * rx, y * ry, sin(a) * q * rz, r * (0.85 + rnd() * 0.3)); });
  return S.melt(0.05, S.egg(0, 0, 0, rx, ry, rz), ...list);
};
const horn = (o: Mo, side: number, r: number, t: number, color: string, turns = 0.85) => {
  const pts: THREE.Vector3[] = []; for (let i = 0; i <= 20; i++) { const q = i / 20, a = -q * PI * 2 * turns + 0.9; pts.push(new THREE.Vector3(side * (q * 0.22), sin(a) * r * (1 - q * 0.45), cos(a) * r * (1 - q * 0.45))); }
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, t, 10); return o.k.geo(g, o.m(color, { weight: 1.3 }));
};

/* ------------------------------------------------ Mooslamm and Wiesenwidder */
const sheep = (o: Mo, s: number, moss: string, light: string, skin: string, look: 'big' | 'sleepy') => {
  const f = wool(0.5 * s, 0.38 * s, 0.6 * s, 30, 0.2 * s, 3), w = o.group([0, 0.72 * s, -0.18]); w.add(o.sdf(f, (x, y, z) => (y > 0.1 * s && sin(x * 9 + 1) * sin(z * 8) > 0.25 ? o.m(light) : o.m(moss)))); o.add(w); o.on(({ a }) => w.scale.set(1, 1 + 0.02 * sin(a), 1));
  const head = o.group([0, 0.94 * s, 0.56 * s]), sk = S.melt(0.12, S.egg(0, 0, 0, 0.38 * s, 0.35 * s, 0.32 * s), S.egg(0, -0.12 * s, 0.18 * s, 0.22 * s, 0.17 * s, 0.2 * s)); head.add(o.sdf(sk, o.m(skin))); o.add(head);
  o.face(head, sk, { x: 0.66, y: 0.1, r: 0.12 * s, iris: '#6fae4a', look, lid: skin, mouthY: -0.55, mouth: 'cat', mouthR: 0.045 * s });
  const cap = o.group([0, 0.26 * s, -0.04], o.sdf(wool(0.26 * s, 0.13 * s, 0.22 * s, 11, 0.12 * s, 5), o.m(light))); head.add(cap);
  for (const q of [-1, 1]) { const e = o.group([0.36 * s * q, 0.08 * s, -0.05], o.sdf(S.limb([0, 0, 0], [0.24 * s * q, -0.08 * s, 0], 0.1 * s, 0.06 * s), o.m(skin))); head.add(e); o.sway(e, [0, 0, 0.16 * q]); }
  for (const z of [0.2, -0.55]) for (const q of [-1, 1]) o.add(o.sdf(S.limb([0.26 * s * q, 0.5 * s, z * s], [0.26 * s * q, 0.2 * s, z * s], 0.12 * s, 0.1 * s), o.m(skin)));
  o.feet(o.m('#6b4f55'), [[0.26 * s, 0.1, 0.22 * s], [0.26 * s, 0.1, -0.53 * s]], 0.12 * s, [1, 0.9, 1.1]);
  return { head, w };
};
const mooslamm = mon({ id: 'mooslamm', build(o) { const { w } = sheep(o, 1, '#79ab58', '#a5cf73', '#f3e2cc', 'big'); const f = bloom(o, 5, '#fff4b8', 0.07, 0.2, 0.8, 0.02); f.position.set(0.12, 0.54, 0.1); w.add(f); } });
const wiesenwidder = mon({ id: 'wiesenwidder', size: 1.05, build(o) {
  const { head, w } = sheep(o, 1.4, '#5c9150', '#8cc065', '#e6cfb4', 'sleepy'); for (const q of [-1, 1]) { const h = horn(o, q, 0.36, 0.13, '#b98d66'); h.position.set(0.44 * q, 0.2, -0.06); head.add(h); }
  const cols = ['#ff9dbd', '#fff4b8', '#c9bfff', '#ffd05a', '#ffffff']; [[0.1, 0.72, 0.2], [-0.4, 0.62, 0], [0.42, 0.6, -0.2], [-0.1, 0.74, -0.35], [0.2, 0.68, -0.62], [-0.38, 0.55, -0.6]].forEach(([x, y, z], i) => { const f = bloom(o, 5, cols[i % 5], 0.09, 0.26, 0.8, 0.02); f.position.set(x, y, z); w.add(f); });
  const t = o.group([0.05, 0.66, -0.1], o.sdf(S.limb([0, 0, 0], [0.05, 0.42, 0], 0.07, 0.05), o.m('#8a6250')), o.sdf(wool(0.22, 0.2, 0.22, 10, 0.12, 8), o.m('#8cc065'), [0.05, 0.6, 0])); w.add(t); o.sway(t, [0.04, 0, 0.06]);
} });

/* ------------------------------------------------ Lawinchen and Frostlampe: snow hares */
const hare = (o: Mo, s: number, c: { a: string; b: string; tip: string; iris: string; look: 'big' | 'brave' }) => {
  const a = o.m(c.a), b = o.m(c.b), body = S.melt(0.2, S.egg(0, 0.44 * s, -0.08, 0.44 * s, 0.42 * s, 0.46 * s), S.mirror(S.ball(0.26 * s, 0.3 * s, -0.16, 0.27 * s))); o.add(o.sdf(body, (_x, _y, z) => (z > 0.24 * s ? b : a)));
  const head = o.group([0, 1.02 * s, 0.14]), sk = S.melt(0.12, S.egg(0, 0, 0, 0.5 * s, 0.42 * s, 0.42 * s), S.mirror(S.ball(0.14 * s, -0.14 * s, 0.3 * s, 0.15 * s))); head.add(o.sdf(sk, (_x, y, z) => (z > 0.3 * s && y < -0.02 ? b : a))); o.add(head);
  o.face(head, sk, { x: 0.62, y: 0.12, r: 0.14 * s, iris: c.iris, look: c.look, lid: c.a, mouth: 'cat', mouthY: -0.5, mouthR: 0.05 * s }); head.add(o.ball(0.05 * s, o.m('#e8879c', { weight: 2 }), [0, -0.05 * s, 0.45 * s]));
  const ears = [-1, 1].map((q) => { const e = o.group([0.2 * s * q, 0.32 * s, -0.04], o.sdf(S.melt(0.08, S.limb([0, 0, 0], [0.06 * q, 0.4 * s, 0], 0.11 * s, 0.14 * s), S.limb([0.06 * q, 0.4 * s, 0], [0.12 * q, 0.76 * s, -0.04], 0.14 * s, 0.05 * s)), (_x, y, z) => (y > 0.56 * s ? o.m(c.tip) : z > 0.07 * s ? o.m('#ffc9d6') : a))); head.add(e); o.sway(e, [0.1, 0, 0.08 * q], q); return e; });
  o.feet(b, [[0.24 * s, 0.09, 0.24 * s]], 0.16 * s, [0.95, 0.7, 1.6]); return { head, ears };
};
const lawinchen = mon({ id: 'lawinchen', build(o) {
  hare(o, 0.96, { a: '#eaf4ff', b: '#ffffff', tip: '#8fc4f2', iris: '#4f9ae0', look: 'big' }); o.add(o.sdf(wool(0.32, 0.2, 0.3, 12, 0.14, 2), o.m('#ffffff'), [0, 0.7, 0.05]), o.ball(0.2, o.m('#ffffff'), [0, 0.35, -0.55]));
  const b = o.group([0, 0.3, 0.55], o.ball(0.17, o.m(['#8fb4e6', '#c3dcf7', '#f1f8ff', '#ffffff', '#ffffff']))); o.add(b); o.on(({ a }) => { b.rotation.x = a; b.position.y = 0.32 + abs(sin(a)) * 0.05; });
} });
const frostlampe = mon({ id: 'frostlampe', size: 1.05, build(o) {
  const { head } = hare(o, 1.32, { a: '#cfe3fb', b: '#ffffff', tip: '#4f8fe0', iris: '#58c8f5', look: 'brave' }); o.add(o.sdf(wool(0.46, 0.27, 0.42, 16, 0.17, 2), o.m('#ffffff'), [0, 0.98, 0.04]), o.ball(0.27, o.m('#ffffff'), [0, 0.45, -0.74]));
  // Icicles and a lantern of blue ice.
  const ice = o.m(['#3f79d0', '#6fb2f2', '#a9dcff', '#e2f7ff', '#ffffff'], { glow: 0.5 }); for (const [x, h] of [[-0.24, 0.34], [0, 0.48], [0.24, 0.34]]) { const c = o.k.tube(0.09, 0.01, h, ice, [x, 0.5, 0.04], 6); c.rotation.z = -x; head.add(c); }
  const arm = o.group([0.5, 0.8, 0.3], o.sdf(S.limb([0, 0, 0], [0.22, 0.02, 0.22], 0.12, 0.1), o.m('#cfe3fb')), o.k.tube(0.13, 0.13, 0.32, ice, [0.28, -0.52, 0.3], 6), o.k.tube(0.18, 0.05, 0.12, o.m('#5a5f94'), [0.28, -0.2, 0.3], 6), o.k.tube(0.17, 0.17, 0.06, o.m('#5a5f94'), [0.28, -0.58, 0.3], 6)); o.add(arm); o.sway(arm, [0.1, 0, 0.08]);
} });

/* ------------------------------------------------ Söckchen and Sockenspuk */
const sock = (s: number, bend: number): Sdf => S.melt(0.25 * s, S.limb([0, 1.35 * s, 0], [bend * 0.4, 0.55 * s, 0], 0.4 * s, 0.38 * s), S.limb([bend * 0.4, 0.42 * s, 0], [0, 0.34 * s, 0.52 * s], 0.36 * s, 0.32 * s));
const soeckchen = mon({ id: 'soeckchen', hover: 0.18, build(o) {
  const f = sock(0.86, 0), stripes = ['#f0647f', '#fff0e0', '#5fb3d9', '#fff0e0'].map((c) => o.m(c)); o.add(o.sdf(f, (_x, y, z) => (z > 0.46 ? o.m('#5fb3d9') : y > 1.28 ? stripes[1] : stripes[Math.floor((y + 1) * 5.4) % 4])));
  o.face(o.root, f, { from: [0, 1.0, 0], x: 0.5, y: 0.02, r: 0.14, iris: '#6a5ac0', mouth: 'o', mouthR: 0.06, mouthY: -0.28 });
  const cuff = o.k.torus(0.32, 0.1, o.m('#fff0e0'), [0, 1.42, 0]); cuff.rotation.x = PI / 2; o.add(cuff, o.ball(0.3, o.m('#3a2f63', { flat: true, soft: true }), [0, 1.46, 0], [1, 0.12, 1]));
  for (const q of [-1, 1]) { const h = o.group([0.4 * q, 0.86, 0.1], o.sdf(S.limb([0, 0, 0], [0.24 * q, 0.06, 0.12], 0.1, 0.12), o.m('#fff0e0'))); o.add(h); o.sway(h, [0, 0, 0.3 * q]); }
} });
const sockenspuk = mon({ id: 'sockenspuk', size: 1.06, hover: 0.25, build(o) {
  const f = S.melt(0.25, sock(1.15, 0), S.limb([0, 0.6, -0.1], [0, 0.2, -0.75], 0.32, 0.06)), c = ['#4b3f86', '#8a76d6', '#d95c8c', '#8a76d6'].map((x) => o.m(x)), patch = o.m('#ffd05a');
  o.add(o.sdf(f, (x, y, z) => (z > 0.66 ? c[2] : hypot(x - 0.28, y - 0.62) < 0.17 && z > 0 ? patch : c[Math.floor((y + 1) * 4.2) % 4]))); o.face(o.root, f, { from: [0, 1.32, 0], x: 0.5, y: 0.02, r: 0.17, iris: '#ffd76e', look: 'brave', lid: '#4b3f86', mouth: 'cat', mouthR: 0.08, mouthY: -0.32 });
  const cuff = o.k.torus(0.43, 0.13, o.m('#d95c8c'), [0, 1.86, 0]); cuff.rotation.x = PI / 2; o.add(cuff, o.ball(0.4, o.m('#201a3d', { flat: true, soft: true }), [0, 1.9, 0], [1, 0.12, 1]));
  for (const q of [-1, 1]) { const h = o.group([0.5 * q, 1.0, 0.1], o.sdf(S.melt(0.08, S.limb([0, 0, 0], [0.42 * q, 0.22, 0.2], 0.12, 0.13), S.limb([0.42 * q, 0.22, 0.2], [0.6 * q, 0.42, 0.24], 0.13, 0.06)), c[1])); o.add(h); o.sway(h, [0, 0, 0.28 * q]);
    // Lost socks orbit their hero.
    const m = o.group([0, 0, 0], o.sdf(S.melt(0.05, S.limb([0, 0.18, 0], [0, 0, 0], 0.09), S.limb([0, 0, 0], [0.14, -0.03, 0], 0.09, 0.08)), (_x, y) => (y > 0.13 ? o.m('#fff0e0') : o.m(q > 0 ? '#6cc0a0' : '#f29a4a')))); o.add(m); o.on(({ a }) => m.position.set(cos(a + (q > 0 ? 0 : PI)) * 0.95, 1.75 + sin(a * 2) * 0.1, sin(a + (q > 0 ? 0 : PI)) * 0.7)); }
} });

/* ------------------------------------------------ Bimmelzick and Glockenbock */
const bell = (o: Mo, r: number, color: string) => { const m = o.m(color, { glow: 0.25, weight: 1.4 }), g = o.group([0, 0, 0], o.k.lathe([[0.02, 0], [r * 0.45, -0.05 * r], [r * 0.62, -r * 0.55], [r * 0.75, -r * 1.15], [r * 1.02, -r * 1.5], [r * 0.98, -r * 1.6], [0.02, -r * 1.45]], m), o.ball(r * 0.27, o.m('#8a5a3a', { weight: 1.5 }), [0, -r * 1.68, 0])); return g; };
const goat = (o: Mo, s: number, fur: string, belly: string, look: 'big' | 'brave') => {
  const a = o.m(fur), b = o.m(belly), body = S.melt(0.2, S.egg(0, 0.72 * s, -0.22 * s, 0.38 * s, 0.36 * s, 0.56 * s), S.limb([0, 0.75 * s, 0.12 * s], [0, 1.05 * s, 0.34 * s], 0.28 * s, 0.22 * s)); o.add(o.sdf(body, (_x, y) => (y < 0.56 * s ? b : a)));
  const head = o.group([0, 1.26 * s, 0.42 * s]), sk = S.melt(0.14, S.egg(0, 0, 0, 0.42 * s, 0.38 * s, 0.36 * s), S.egg(0, -0.14 * s, 0.28 * s, 0.22 * s, 0.18 * s, 0.2 * s)); head.add(o.sdf(sk, (x, y, z) => (z > 0.24 * s && y < 0.02 ? b : abs(x) < 0.09 * s && z > 0 ? b : a))); o.add(head);
  o.face(head, sk, { x: 0.68, y: 0.12, r: 0.125 * s, iris: '#d99a3a', look, lid: fur, mouthY: -0.6, mouth: 'cat', mouthR: 0.045 * s }); head.add(o.ball(0.06 * s, o.m('#7a4b55'), [0, -0.08 * s, 0.47 * s], [1.2, 0.8, 0.7]));
  const beard = o.group([0, -0.28 * s, 0.34 * s], o.sdf(S.limb([0, 0, 0], [0, -0.22 * s, -0.02], 0.09 * s, 0.02), b)); head.add(beard); o.sway(beard, [0.2, 0, 0]);
  for (const q of [-1, 1]) { const e = o.group([0.36 * s * q, 0.1 * s, -0.08], o.sdf(S.limb([0, 0, 0], [0.28 * s * q, -0.02, 0], 0.1 * s, 0.05 * s), a)); head.add(e); o.sway(e, [0, 0, 0.18 * q]); }
  for (const z of [0.12, -0.6]) for (const q of [-1, 1]) o.add(o.sdf(S.limb([0.22 * s * q, 0.6 * s, z * s], [0.22 * s * q, 0.18 * s, z * s], 0.12 * s, 0.09 * s), a));
  o.feet(o.m('#5f4450'), [[0.22 * s, 0.1, 0.14 * s], [0.22 * s, 0.1, -0.58 * s]], 0.12 * s, [1, 1, 1.1]);
  const t = o.group([0, 0.95 * s, -0.75 * s], o.sdf(S.limb([0, 0, 0], [0, 0.2 * s, -0.12 * s], 0.09 * s, 0.05), b)); o.add(t); o.sway(t, [0, 0.5, 0]); return head;
};
const bimmelzick = mon({ id: 'bimmelzick', build(o) {
  const h = goat(o, 0.98, '#fbf2e2', '#e6cdb0', 'big'); for (const q of [-1, 1]) h.add(o.sdf(S.limb([0.16 * q, 0.3, 0], [0.22 * q, 0.52, -0.08], 0.07, 0.03), o.m('#b98d66')));
  const c = o.k.torus(0.26, 0.06, o.m('#d9506a'), [0, 0.98, 0.26]); c.rotation.x = PI / 2 - 0.5; const b = o.group([0, 0.86, 0.52], bell(o, 0.17, '#ffcf4a')); o.add(c, b); o.sway(b, [0.12, 0, 0.4]);
} });
const glockenbock = mon({ id: 'glockenbock', size: 1.05, build(o) {
  const h = goat(o, 1.36, '#a9a3c4', '#ece6f5', 'brave');
  // Horns that carry a peal of bells.
  for (const q of [-1, 1]) { const g = o.group([0.2 * q, 0.42, -0.02], o.sdf(S.melt(0.08, S.limb([0, 0, 0], [0.26 * q, 0.42, -0.1], 0.13, 0.1), S.limb([0.26 * q, 0.42, -0.1], [0.72 * q, 0.5, -0.02], 0.1, 0.04)), (x) => (abs(((abs(x) + 1) * 8) % 1) < 0.3 ? o.m('#7a5a4f') : o.m('#b98d66')))); h.add(g); for (const [x, y, r] of [[0.38, 0.34, 0.13], [0.68, 0.42, 0.1]]) { const b = o.group([x * q, y, -0.04], bell(o, r, '#ffcf4a')); g.add(b); o.sway(b, [0.1, 0, 0.4], x * 5); } }
  const c = o.k.torus(0.36, 0.08, o.m('#4b3f86'), [0, 1.36, 0.36]); c.rotation.x = PI / 2 - 0.5; const b = o.group([0, 1.2, 0.74], bell(o, 0.26, '#ffb52e')); o.add(c, b); o.sway(b, [0.1, 0, 0.3]);
  o.add(o.sdf(S.cut(S.egg(0, 0.98, -0.3, 0.56, 0.56, 0.5), S.box(0, 0.4, -0.3, 2, 0.62, 2, 0.02)), (x, _y, z) => ((Math.floor((x + 3) * 6) + Math.floor((z + 3) * 6)) % 2 ? o.m('#d9506a') : o.m('#fff0dc'))));
} });

/* ------------------------------------------------ Maulwürfel and Quadermull: cube moles */
const cube = (o: Mo, s: number, fur: string, belly: string, look: 'dot' | 'brave') => {
  const a = o.m(fur), f = S.box(0, 0.62 * s, 0, 0.52 * s, 0.5 * s, 0.48 * s, 0.17 * s); o.add(o.sdf(f, (x, y, z) => (z > 0.38 * s && y < 0.5 * s && abs(x) < 0.36 * s ? o.m(belly) : a)));
  o.face(o.root, f, { from: [0, 0.7 * s, 0], x: 0.56, y: 0.26, r: (look === 'dot' ? 0.12 : 0.13) * s, look, lid: fur, iris: '#ffb84a', mouthY: -0.5, mouthR: 0.07 * s });
  // The star nose.
  const n = o.group([0, 0.66 * s, 0.5 * s]); n.scale.setScalar(0.8); for (let i = 0; i < 8; i++) { const p = o.sdf(S.limb([0, 0.06 * s, 0], [0, 0.19 * s, 0.04], 0.05 * s, 0.03 * s), o.m('#ff9db0', { weight: 1.6 })); p.rotation.z = i * 0.785; n.add(p); } n.add(o.ball(0.09 * s, o.m('#ff7a95', { weight: 1.6 }), [0, 0, 0.04])); o.add(n); o.on(({ a: t }, act) => { n.rotation.z = sin(t) * 0.25; n.scale.setScalar(0.8 + act * 0.3); });
  for (const q of [-1, 1]) { const h = o.group([0.5 * s * q, 0.46 * s, 0.3 * s], o.sdf(S.box(0.08 * q, 0, 0.08, 0.15 * s, 0.17 * s, 0.08 * s, 0.06), o.m('#f5b9a5')), ...[-0.09, 0, 0.09].map((x) => o.k.tube(0.04, 0.005, 0.13 * s, o.m('#fff6e6', { weight: 1.6 }), [(0.08 + x * s) * q, 0.14 * s, 0.09], 8))); o.add(h); o.sway(h, [0.22, 0, 0], q > 0 ? 0 : PI); }
  o.feet(o.m('#f5b9a5'), [[0.26 * s, 0.08, 0.16 * s]], 0.14 * s, [1.1, 0.6, 1.4]);
};
const maulwuerfel = mon({ id: 'maulwuerfel', build(o) {
  cube(o, 1, '#7a6a8a', '#a899b8', 'dot'); const w = o.m('#ffffff', { weight: 2 }); for (const [y, z] of [[0.85, 0.2], [0.62, -0.02], [0.4, -0.24]]) for (const q of [-1, 1]) o.add(o.ball(0.085, w, [0.51 * q, y, z], [0.3, 1, 1])); for (const [x, z] of [[-0.2, 0.2], [0.2, -0.2]]) o.add(o.ball(0.085, w, [x, 1.11, z], [1, 0.3, 1]));
  for (const [x, y] of [[-0.24, 0.86], [0.24, 0.86], [-0.24, 0.38], [0.24, 0.38], [0, 0.62]]) o.add(o.ball(0.085, w, [x, y, -0.48], [1, 1, 0.3]));
} });
const quadermull = mon({ id: 'quadermull', size: 1.05, build(o) {
  cube(o, 1.36, '#75688f', '#b0a3c9', 'brave'); const st = o.m('#a8a2b8'), gold = o.m('#ffcf4a', { glow: 0.3, weight: 1.6 });
  // A helmet of dice and a pick on the back.
  o.add(o.sdf(S.box(0, 1.52, -0.02, 0.6, 0.14, 0.56, 0.08), gold), o.ball(0.17, o.m('#fff6b8', { glow: 1 }), [0, 1.56, 0.56], [1, 1, 0.5]));
  ([[-0.36, 1.86, -0.12, 0.24, 0.3], [0.3, 1.86, 0, 0.22, -0.3], [-0.02, 2.2, -0.08, 0.2, 0.7]] as const).forEach(([x, y, z, r, t]) => { const d = o.group([x, y, z], o.sdf(S.box(0, 0, 0, r, r, r, 0.06), st), ...[[0, 0], [0.5, 0.5], [-0.5, -0.5]].map(([u, v]) => o.ball(0.05, o.m('#3f3654', { weight: 3 }), [u * r, v * r, r], [1, 1, 0.4])), ...[[0.45, 0.4], [-0.45, -0.4]].map(([u, v]) => o.ball(0.05, o.m('#3f3654', { weight: 3 }), [r, v * r, u * r], [0.4, 1, 1]))); d.rotation.y = t; o.add(d); o.on(({ a }) => { d.position.y = y + max(0, sin(a + t * 3)) * 0.05; }); });
} });

/* ------------------------------------------------ Kneifchen and Krabbelburg */
const crab = (o: Mo, s: number, shell: string, belly: string, look: 'big' | 'brave') => {
  const a = o.m(shell), f = S.egg(0, 0.5 * s, 0, 0.62 * s, 0.38 * s, 0.46 * s); o.add(o.sdf(f, (_x, y, z) => (z > 0.1 && y < 0.42 * s ? o.m(belly) : a))); o.face(o.root, f, { from: [0, 0.5 * s, 0], x: 0.36, y: 0.16, r: 0.14 * s, iris: '#3f8fb5', look, lid: shell, mouthY: -0.18, mouthR: 0.065 * s });
  for (const q of [-1, 1]) {
    for (let i = 0; i < 3; i++) { const l = o.group([0.46 * s * q, 0.36 * s, (0.18 - i * 0.2) * s], o.sdf(S.melt(0.05, S.limb([0, 0, 0], [0.26 * s * q, 0.06, 0], 0.08 * s, 0.07 * s), S.limb([0.26 * s * q, 0.06, 0], [0.36 * s * q, -0.3 * s, 0.02], 0.07 * s, 0.03)), a)); o.add(l); o.sway(l, [0, 0.06, 0.05], i * 2 + q, 5); }
    const c = o.group([0.56 * s * q, 0.62 * s, 0.26 * s], o.sdf(S.limb([0, 0, 0], [0.2 * s * q, 0.2 * s, 0.08], 0.09 * s, 0.09 * s), a), o.sdf(S.cut(S.egg(0.26 * s * q, 0.5 * s, 0.1, 0.22 * s, 0.28 * s, 0.14 * s), S.limb([0.26 * s * q, 0.62 * s, 0.1], [0.24 * s * q, 1.0 * s, 0.1], 0.05 * s, 0.16 * s)), a)); o.add(c); o.sway(c, [0.05, 0, 0.16 * q], q > 0 ? 0 : PI);
  }
};
const SAND = '#ecd08f', SAND2 = '#cfa968';
const tower = (o: Mo, x: number, z: number, y: number, r: number, h: number, roof?: string) => { const g = o.group([x, y, z], o.k.tube(r, r * 0.9, h, (_x, yy) => (((yy + 1) * 6) % 1 < 0.16 ? o.m(SAND2) : o.m(SAND)), [0, 0, 0], 14)); for (let i = 0; i < 6; i++) g.add(o.k.box(r * 0.45, r * 0.45, r * 0.45, o.m(SAND), [cos(i * 1.047) * r * 0.75, h + r * 0.15, sin(i * 1.047) * r * 0.75])); if (roof) { g.add(o.k.tube(0.02, 0.02, 0.4, o.m('#8a5a4a'), [0, h, 0], 6)); const f = o.k.cookie([[0, 0], [0.3, -0.1], [0, -0.2]], 0.03, o.m(roof, { weight: 1.5 }), [0.01, h + 0.42, 0]); g.add(f); o.sway(f, [0, 0.4, 0]); } return g; };
const kneifchen = mon({ id: 'kneifchen', build(o) { crab(o, 1, '#f27a5e', '#ffd9b8', 'big'); o.add(tower(o, 0, -0.06, 0.74, 0.27, 0.34, '#5fb3d9')); } });
const krabbelburg = mon({ id: 'krabbelburg', size: 1.05, build(o) {
  crab(o, 1.36, '#d9573f', '#ffcf9f', 'brave'); o.add(o.sdf(S.box(0, 1.16, -0.1, 0.56, 0.26, 0.42, 0.06), (_x, y) => (((y + 1) * 5) % 1 < 0.18 ? o.m(SAND2) : o.m(SAND))), tower(o, -0.5, 0.18, 0.92, 0.2, 0.62), tower(o, 0.5, 0.18, 0.92, 0.2, 0.62), tower(o, 0, -0.22, 1.35, 0.28, 0.62, '#5fb3d9'), o.ball(0.15, o.m('#6d4a45'), [0, 1.12, 0.32], [1, 1.3, 0.3])); o.add(tower(o, -0.42, -0.42, 1.0, 0.17, 0.7, '#ffd05a'));
} });

/* ------------------------------------------------ Bastelwurm, Papierdrach, Himmelsdrache: kites that are dragons */
const bow = (o: Mo, r: number, c: string) => { const m = o.m(c, { weight: 1.5 }); return o.group([0, 0, 0], o.sdf(S.limb([0, 0, 0], [r, r * 0.35, 0], r * 0.2, r * 0.42), m), o.sdf(S.limb([0, 0, 0], [-r, r * 0.35, 0], r * 0.2, r * 0.42), m), o.ball(r * 0.3, m, [0, 0, 0.03])); };
const bastelwurm = mon({ id: 'bastelwurm', build(o) {
  const cols = ['#ffcf5a', '#ff8f6b', '#6cc0d9', '#a8d86e']; for (let i = 3; i >= 0; i--) { const s = o.group([0, 0.3, -0.12 - i * 0.3], o.sdf(S.box(0, 0, 0, 0.27 - i * 0.03, 0.26 - i * 0.03, 0.12, 0.09), o.m(cols[i]))); o.add(s); o.on(({ a }) => { s.position.set(sin(a - i) * 0.07, 0.32 + 0.05 * sin(a - i * 1.3), -0.12 - i * 0.3); }); }
  const f = S.box(0, 0.78, 0.24, 0.45, 0.4, 0.36, 0.2); o.add(o.sdf(f, (x, y) => (y > 0.98 ? o.m('#ff8f6b') : hypot(x, y - 0.6) < 0.2 ? o.m('#fff3d8') : o.m('#ffcf5a')))); o.face(o.root, f, { from: [0, 0.78, 0.24], x: 0.52, y: 0.04, r: 0.14, iris: '#3f9ac0', mouthY: -0.3 });
  for (const q of [-1, 1]) { const h = o.group([0.24 * q, 1.12, 0.2], o.k.cookie([[-0.1, 0], [0.1, 0], [0.06 * q, 0.34]], 0.06, o.m('#6cc0d9'))); o.add(h); o.sway(h, [0, 0, 0.1 * q]); const w = o.group([0.42 * q, 0.7, 0.05], o.k.cookie([[0, 0.1], [0.34 * q, 0.26], [0.26 * q, -0.08], [0, -0.1]], 0.04, o.m('#ff8f6b'))); o.add(w); o.sway(w, [0, 0.3 * q, 0.2 * q]); }
  const b = o.group([0, 0.42, -1.12], bow(o, 0.2, '#e0556d')); o.add(b); o.sway(b, [0.2, 0.3, 0.2]);
} });
const kite = (o: Mo, s: number, cols: string[]) => { const pts: [number, number][] = [[0, 0.62 * s], [1.0 * s, 0.24 * s], [0.62 * s, -0.12 * s], [0.4 * s, -0.42 * s], [0, -0.2 * s]]; return o.group([0, 0, 0], o.k.geo((() => { const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false, steps: 1 }); return g; })(), o.m(cols[0])), o.sdf(S.limb([0, 0.56 * s, 0.05], [0.98 * s, 0.24 * s, 0.05], 0.045), o.m('#9a6a4a')), o.sdf(S.limb([0, 0, 0.05], [0.6 * s, -0.1 * s, 0.05], 0.04), o.m('#9a6a4a')), o.ball(0.15 * s, o.m(cols[1]), [0.4 * s, 0.2 * s, 0.05], [1, 1, 0.25])); };
const drake = (o: Mo, s: number, c: { a: string; b: string; belly: string; wing: string[]; iris: string }) => {
  const a = o.m(c.a), body = S.melt(0.2, S.egg(0, 0.7 * s, -0.05, 0.36 * s, 0.42 * s, 0.34 * s), S.limb([0, 0.9 * s, 0], [0, 1.25 * s, 0.14 * s], 0.24 * s, 0.2 * s)); o.add(o.sdf(body, (x, y, z) => (z > 0.14 * s && abs(x) < 0.24 * s ? (((y + 1) * 6) % 1 < 0.2 ? a : o.m(c.belly)) : a)));
  const head = o.group([0, 1.5 * s, 0.2 * s]), sk = S.melt(0.16, S.egg(0, 0, 0, 0.44 * s, 0.37 * s, 0.38 * s), S.egg(0, -0.1 * s, 0.32 * s, 0.27 * s, 0.18 * s, 0.24 * s)); head.add(o.sdf(sk, (_x, y, z) => (z > 0.3 * s && y < -0.1 * s ? o.m(c.belly) : a))); o.add(head);
  o.face(head, sk, { x: 0.72, y: 0.16, r: 0.125 * s, iris: c.iris, look: 'brave', lid: c.a, mouthY: -0.55, mouthR: 0.08 * s }); for (const q of [-1, 1]) { head.add(o.ball(0.03 * s, o.m('#6b3a4a', { weight: 3 }), [0.08 * s * q, -0.02, 0.54 * s])); const h = o.group([0.24 * s * q, 0.28 * s, -0.08], o.k.cookie([[-0.1 * s, 0], [0.1 * s, 0], [0.2 * s * q, 0.4 * s]], 0.08, o.m(c.b))); head.add(h); }
  for (const [z, y] of [[-0.2, 0.33], [-0.36, 0.16]]) { const f = o.k.cookie([[-0.1 * s, 0], [0.1 * s, 0], [0, 0.24 * s]], 0.06, o.m(c.b), [0, y * s, z * s]); head.add(f); }
  o.feet(a, [[0.2 * s, 0.18 * s, 0.06]], 0.16 * s, [1, 1.1, 1.3]);
  for (const q of [-1, 1]) { const w = o.group([0.24 * s * q, 1.0 * s, -0.28 * s], kite(o, s, c.wing)); if (q < 0) w.scale.x = -1; o.add(w); o.on(({ a: t }, act) => { w.rotation.y = q * (0.25 + sin(t) * 0.3 + act * 0.3); w.rotation.z = q * 0.1 * sin(t); }); const h = o.group([0.3 * s * q, 0.86 * s, 0.14 * s], o.sdf(S.limb([0, 0, 0], [0.12 * q * s, -0.16 * s, 0.16 * s], 0.09 * s, 0.07 * s), a)); o.add(h); o.sway(h, [0.14, 0, 0], q); }
  return head;
};
const tail = (o: Mo, s: number, n: number, c: string[]) => { for (let i = 0; i < n; i++) { const b = o.group([0, 0, 0], i % 2 ? bow(o, 0.17 * s, c[(i >> 1) % c.length]) : o.ball(0.07 * s, o.m('#fff3d8'))); o.add(b); o.on(({ a }) => { b.position.set(sin(a - i * 0.7) * 0.16 * (i / 3), 0.42 * s + (i * i) * 0.022 * s, -0.4 * s - i * 0.16 * s); b.rotation.set(0.4, 0.5, sin(a - i) * 0.3); }); } };
const papierdrach = mon({ id: 'papierdrach', size: 1.02, hover: 0.1, build(o) { drake(o, 0.98, { a: '#ff9a6b', b: '#6cc0d9', belly: '#fff3d8', wing: ['#ffcf5a', '#e0556d'], iris: '#3f9ac0' }); tail(o, 1, 6, ['#6cc0d9', '#a8d86e', '#e0556d']); } });
const himmelsdrache = mon({ id: 'himmelsdrache', size: 1.05, hover: 0.18, build(o) {
  const h = drake(o, 1.3, { a: '#d9484f', b: '#ffcf4a', belly: '#ffe9c0', wing: ['#ff9d3f', '#fff3c8'], iris: '#ffcf4a' }); tail(o, 1.3, 7, ['#ffcf4a', '#6cc0d9', '#ffffff']); for (const x of [-0.14, 0.14]) { const f = o.group([x, 0.46, -0.12], flame(o, 0.52, 0.13)); f.rotation.x = -0.4; h.add(f); o.sway(f, [0.1, 0.3, 0.14], x * 9); }
  const s = o.k.cookie(star(5, 0.17, 0.08), 0.06, o.glow('#ffe27a', 0.6), [0, 1.06, 0.46]); o.add(s);
} });

/* ------------------------------------------------ the three old ones */
const walzer = mon({ id: 'walzer', size: 1.14, hover: 0.3, build(o) {
  const top = o.m('#4f5fc0'), deep = o.m('#3a4498'), belly = o.m('#e9ecff'), gold = o.m('#ffd05a', { glow: 0.45, weight: 1.5 }), f = S.melt(0.35, S.egg(0, 1.0, 0.1, 0.86, 0.74, 0.98), S.limb([0, 0.95, -0.6], [0, 1.35, -1.35], 0.42, 0.14));
  o.add(o.sdf(f, (x, y, z) => (y < 0.82 + z * 0.05 && z > -0.8 ? (abs(((x + 3) * 6.5) % 1) < 0.24 ? o.m('#b9c0f0') : belly) : sin(x * 6) * sin(z * 5 + 1) * sin(y * 5) > 0.42 ? deep : top)));
  o.face(o.root, f, { from: [0, 0.98, 0.2], x: 0.82, y: 0.02, r: 0.14, iris: '#ffd76e', look: 'sleepy', lid: '#4f5fc0', mouthY: -0.2, mouthR: 0.16, cheekX: 1.05, cheekY: 0.28 });
  for (const q of [-1, 1]) { const fin = o.group([0.74 * q, 0.75, 0.15], o.sdf(S.melt(0.1, S.limb([0, 0, 0], [0.52 * q, -0.12, -0.14], 0.17, 0.13), S.limb([0.52 * q, -0.12, -0.14], [0.74 * q, 0.02, -0.3], 0.13, 0.05)), top)); o.add(fin); o.sway(fin, [0.1, 0, 0.28 * q]); const fl = o.group([0, 1.38, -1.4], o.sdf(S.limb([0, 0, 0], [0.5 * q, 0.22, -0.22], 0.14, 0.06), deep)); o.add(fl); o.sway(fl, [0.25, 0, 0.1 * q]); }
  // Golden staves run over the back, notes rise from the blowhole.
  for (const x of [-0.32, 0, 0.32]) for (let i = 0; i < 9; i++) { const z = 0.75 - i * 0.18, g = o.stick(f, [x * 0.6, 1.0, z], [x * 0.7, 1, 0]); g.add(o.ball(0.055, gold)); o.add(g); }
  for (let i = 0; i < 3; i++) { const n = o.group([0, 0, 0], o.ball(0.1, gold, [0, 0, 0], [1.2, 0.9, 0.8]), o.k.box(0.035, 0.34, 0.035, gold, [0.1, 0.18, 0]), o.k.box(0.14, 0.05, 0.035, gold, [0.15, 0.34, 0])); o.add(n); o.on(({ t }) => { const q = (t + i / 3) % 1; n.position.set(sin(q * 6 + i) * 0.35 + (i - 1) * 0.5, 1.9 + q * 0.6, 0.15); n.scale.setScalar(0.25 + 1.1 * sin(q * PI)); }); }
} });
const pssst = mon({ id: 'pssst', size: 1.1, hover: 0.15, build(o) {
  const ink = o.m(['#17122e', '#221b42', '#33295c', '#4b3f7c', '#7467a8'], {}), f = wool(0.78, 0.66, 0.7, 42, 0.26, 11), pale = o.m('#d9d0ee'), c = o.group([0, 1.05, 0], o.sdf(f, ink)); o.add(c); o.on(({ a }) => c.scale.set(1 + 0.03 * sin(a), 1 - 0.02 * sin(a), 1));
  const m = S.egg(0, 1.08, 0.66, 0.54, 0.46, 0.42); o.add(o.sdf(m, pale)); o.face(o.root, m, { from: [0, 1.08, 0.66], x: 0.62, y: 0.12, r: 0.16, iris: '#a89aff', look: 'sleepy', lid: '#b3a5d6', blush: '#b99ad6', mouth: 'o', mouthR: 0.06, mouthY: -0.4 });
  // One finger on the lips.
  const arm = o.group([0.42, 0.62, 0.9], o.sdf(S.melt(0.06, S.limb([0, 0, 0], [-0.3, 0.12, 0.26], 0.13, 0.11), S.limb([-0.32, 0.12, 0.27], [-0.38, 0.38, 0.26], 0.075, 0.06)), pale)); o.add(arm); o.sway(arm, [0.04, 0, 0.05]);
  for (const q of [-1, 1]) { const h = horn(o, q, 0.26, 0.1, '#8d83b8'); h.position.set(0.78 * q, 1.5, 0.35); o.add(h); }
  o.feet(pale, [[0.3, 0.2, 0.25], [0.3, 0.2, -0.3]], 0.15, [0.9, 1.3, 1]); const z = o.group([0.65, 1.95, 0.2], swirl(o, '#a99be8', 0.16, 0.04)); o.add(z); o.sway(z, [0, 0.3, 0.4]);
} });
const aurorabe = mon({ id: 'aurorabe', size: 1.12, hover: 0.25, build(o) {
  const dawn = [o.m('#5a3f9c', { glow: 0.15 }), o.m('#b94fa8', { glow: 0.25 }), o.m('#ff7f8a', { glow: 0.35 }), o.m('#ffb562', { glow: 0.5 }), o.m('#ffe79a', { glow: 0.7 })], at = (q: number) => dawn[Math.min(4, Math.max(0, Math.floor(q * 5)))];
  const f = S.melt(0.22, S.egg(0, 0.95, 0, 0.42, 0.52, 0.4), S.egg(0, 1.55, 0.16, 0.4, 0.36, 0.36)); o.add(o.sdf(f, (x, y, z) => at((y - 0.45) / 1.5 * 0.62 + z * 0.35 + sin(x * 8) * 0.03))); o.face(o.root, f, { from: [0, 1.56, 0.16], x: 0.66, y: 0.1, r: 0.12, iris: '#ffe27a', look: 'brave', lid: '#b94fa8', mouth: 'none', blush: '#ffd0a0' });
  const beak = o.k.tube(0.13, 0.015, 0.48, o.m('#43306b', { weight: 1.5 }), [0, 1.5, 0.44], 12); beak.rotation.x = PI / 2 + 0.16; o.add(beak); o.on((_p, act) => beak.scale.set(1 + act * 0.4, 1, 1));
  const fan = (l: number, n: number, spread: number, w: number) => { const g = o.group(); for (let i = 0; i < n; i++) { const p = o.sdf(S.egg(0, l * 0.5, 0, w, l * 0.52, 0.05), (_x, y) => at(y / l * 1.02)); p.rotation.z = -PI / 2 + (i / (n - 1) - 0.35) * spread; p.position.z = -i * 0.02; g.add(p); } return g; };
  o.flap(() => fan(1.25, 6, 1.5, 0.17), [0.26, 1.12, -0.16], 0.35); const t = o.group([0, 0.55, -0.3], (() => { const g = fan(1.05, 5, 1.3, 0.14); g.rotation.set(-0.7, 0, -PI / 2 - 0.2); return g; })()); o.add(t); o.sway(t, [0.12, 0, 0.1]);
  for (const x of [-0.16, 0, 0.16]) { const c = leaf(o, '#ffe79a', 0.46, 0.08); c.position.set(x, 1.84, 0.08); c.rotation.set(-0.5, 0, -x * 2.4); o.add(c); o.sway(c, [0.1, 0, 0.06], x * 8); }
  const sun = o.k.geo(new THREE.TorusGeometry(0.62, 0.05, 8, 40), o.glow('#ffe79a', 1), [0, 1.7, -0.28]); o.add(sun); for (let i = 0; i < 10; i++) { const r = o.ball(0.07, o.glow('#ffe79a', 1), [cos(i * 0.628) * 0.8, 1.7 + sin(i * 0.628) * 0.8, -0.28]); o.add(r); }
} });
void fluff;
export default [mooslamm, wiesenwidder, lawinchen, frostlampe, soeckchen, sockenspuk, bimmelzick, glockenbock, maulwuerfel, quadermull, kneifchen, krabbelburg, bastelwurm, papierdrach, himmelsdrache, walzer, pssst, aurorabe].flat();
