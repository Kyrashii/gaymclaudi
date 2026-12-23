import { S, THREE, seeded, sheet, star, type Kit, type Mat, type Rig } from '@sprites';
import { ICONS, type Icon } from '../ui/icons';
import { cherry, muffin, toast, waffle } from './geraete.sprite';
import { PI, abs, cos, disc, face, limb, sin, wedge, type V } from './parts';

const still = (name: string, build: (k: Kit) => THREE.Object3D, o: { scale?: number; canvas?: number; centerY?: number; pitch?: number } = {}) =>
  sheet({ name, scale: o.scale ?? 14, canvas: o.canvas ?? 64, pitch: o.pitch ?? 33, centerY: o.centerY ?? 0.7, build: (k) => ({ root: build(k) }) });
const moving = (name: string, frames: number, fps: number, build: (k: Kit) => Rig, o: { scale?: number; canvas?: number; centerY?: number; pitch?: number; loop?: boolean } = {}) =>
  sheet({ name, scale: o.scale ?? 14, canvas: o.canvas ?? 40, pitch: o.pitch ?? 30, centerY: o.centerY ?? 0, clips: { idle: { frames, fps, loop: o.loop } }, build });

/* ------------------------------------------------ the cake */
const cakeMats = (k: Kit) => ({ cream: k.mat('#fff1ea'), sponge: k.mat('#f0c07a'), jam: k.mat('#e4405f'), drip: k.mat('#ffb0c8') });
/** Frame n has n slices missing; they go from the front to the back. */
const cake = (of: number) => sheet({
  name: `torte-${of}`, scale: 19, canvas: 72, pitch: 36, centerY: 0.8, clips: { idle: { frames: of + 1, fps: 1 } },
  build(k) {
    const m = cakeMats(k), plate = k.mat('#8fd0c8'), rim = k.mat('#e9fbf4'), g = k.group(), white = k.mat('#ffffff');
    g.add(k.lathe([[0.01, 0], [0.42, 0], [0.36, 0.08], [0.16, 0.16], [0.16, 0.34], [0.01, 0.36]], plate), k.lathe([[0.01, 0.34], [0.98, 0.36], [1.04, 0.42], [1, 0.46], [0.01, 0.44]], (x, _y, z) => (Math.hypot(x, z) > 0.94 ? rim : plate)));
    const parts = Array.from({ length: of }, (_, i) => {
      const step = (PI * 2) / of, turn = i % 2 ? Math.ceil(i / 2) : -i / 2, a = -PI / 2 + turn * step, p = k.group([0, 0.45, 0], wedge(k, 0.86, 0.52, a - step / 2, a + step / 2, m));
      const x = cos(a), z = -sin(a); p.add(k.ball(0.115, white, [x * 0.68, 0.57, z * 0.68], [1, 0.9, 1]));
      const c = k.ball(0.1, k.mat('#dd2f4c', { weight: 1.3 }), [x * 0.68, 0.7, z * 0.68]); p.add(c); g.add(p); return p;
    });
    const candle = k.group([0, 0.95, 0], k.tube(0.07, 0.07, 0.34, (_x, y) => (Math.floor(y * 12) % 2 ? white : k.mats[2]), [0, 0, 0], 10), k.ball(0.1, k.mat(['#f08a3a', '#ffb347', '#ffd76e', '#fff0a8', '#ffffff'], { glow: 1 }), [0, 0.46, 0], [0.8, 1.4, 0.8])); g.add(candle);
    return { root: g, pose: ({ frame }) => { parts.forEach((p, i) => (p.visible = i >= frame)); candle.visible = frame < of * 0.75; } };
  },
});
const slice = (k: Kit, r = 0.8) => { const g = k.group([0, 0, 0], wedge(k, r, r * 0.55, -0.42, 0.42, cakeMats(k))); g.children[0].position.set(-r * 0.5, 0, 0); const c = k.ball(r * 0.14, k.mat('#dd2f4c', { weight: 1.5 }), [r * 0.2, r * 0.62, 0]); g.add(c); g.rotation.y = -0.6; return g; };
const dome = sheet({ name: 'haube', scale: 19, canvas: 80, pitch: 36, centerY: 0.8, outline: '#eaffff', build: (k) => {
  // Only the shine and the rim: the glass itself is drawn as light.
  const w = k.mat('#ffffff', { flat: true, glow: 1 }), b = k.mat('#a8e8ff', { flat: true, glow: 0.8 }), r = k.torus(1.12, 0.045, b, [0, 0.42, 0]); r.rotation.x = PI / 2;
  return { root: k.group([0, 0, 0], r, k.ball(0.13, k.mat('#ffd05a', { glow: 0.5 }), [0, 1.86, 0]), limb(k, [-0.72, 0.95, 0.62], [-0.5, 1.38, 0.52], 0.05, 0.03, w), limb(k, [0.86, 0.7, 0.5], [0.84, 0.9, 0.46], 0.04, 0.03, w)) };
} });

/* ------------------------------------------------ what flies */
const coin = (k: Kit) => { const g = k.mat('#ffc62e'), d = k.mat('#e89a1e', { weight: 1.2 }), m = k.geo(new THREE.CylinderGeometry(0.34, 0.34, 0.12, 24, 1), g); m.rotation.x = PI / 2; return k.group([0, 0, 0], m, k.cookie([[0, -0.15], [0.16, 0.03], [0.09, 0.13], [0, 0.06], [-0.09, 0.13], [-0.16, 0.03]], 0.16, d, [0, 0, 0], 0.01)); };
const pancake = (k: Kit) => { const a = k.mat('#f5bf66'), b = k.mat('#d98f3c'), syrup = k.mat('#a8552a', { weight: 1.2 }), butter = k.mat('#fff0a0'), flat = disc(k, 1.18, 0.13, (x, y, z) => (z > 0.02 && Math.hypot(x, y) < 1.02 ? a : b), 0.06); flat.rotation.x = -PI / 2; return k.group([0, 0, 0], flat, k.sdf(S.melt(0.15, S.egg(0, 0.12, 0, 0.55, 0.09, 0.5), S.ball(0.5, 0.1, 0.3, 0.16), S.ball(-0.45, 0.1, 0.35, 0.18), S.ball(-0.2, 0.1, -0.5, 0.18), S.ball(0.45, 0.1, -0.35, 0.2), S.ball(0.05, 0.1, 0.6, 0.2)), syrup, [[-1, -0.1, -1], [1, 0.4, 1]], 0.05), k.box(0.36, 0.16, 0.3, butter, [0.02, 0.26, 0])); };
const flying = [
  moving('toast', 6, 20, (k) => { const t = toast(k, 1), g = k.group([0, 0, 0], t); return { root: g, pose: ({ a }) => { t.rotation.set(0.3, 0.3, -a); } }; }, { scale: 11 }),
  moving('waffel', 4, 20, (k) => { const w = waffle(k, 0.55), g = k.group([0, 0, 0], w); g.rotation.x = -0.9; return { root: k.group([0, 0, 0], g), pose: ({ t }) => { w.rotation.z = (t * PI) / 2; } }; }, { scale: 14 }),
  moving('muffinschuss', 6, 12, (k) => { const m = muffin(k, '#d98f48', '#5a7fd6'), g = k.group([0, 0, 0], m); return { root: g, pose: ({ a }) => { m.rotation.z = -a; } }; }, { scale: 12 }),
  moving('kirsche', 4, 14, (k) => { const m = cherry(k, 0.24), g = k.group([0, 0, 0], m); return { root: g, pose: ({ a }) => { m.rotation.z = -a; } }; }, { scale: 12 }),
  moving('eiskugel', 1, 1, (k) => ({ root: k.group([0, 0, 0], k.ball(0.24, k.mat('#c5f2ea')), k.ball(0.07, k.mat('#ffffff', { flat: true, weight: 2 }), [-0.08, 0.1, 0.2])) }), { scale: 13 }),
  sheet({ name: 'zapfen', scale: 14, canvas: 32, pitch: 60, centerY: 0, dirs: Array.from({ length: 9 }, (_, i) => i * 22.5), build: (k) => { const m = k.tube(0.13, 0.01, 0.85, k.mat(['#5a8fd8', '#86bdf0', '#b9e2fc', '#e6f8ff', '#ffffff'], { glow: 0.5 }), [0, 0, -0.4], 6); m.rotation.x = PI / 2; return { root: k.group([0, 0, 0], m) }; } }),
  moving('nuss', 4, 18, (k) => { const a = k.mat('#c98a52'), b = k.mat('#9a5f38'), m = k.group([0, 0, 0], k.ball(0.26, (x, y) => (abs(sin(x * 16 + sin(y * 9) * 1.5)) > 0.86 ? b : a), [0, 0, 0], [0.9, 1.05, 0.9])); return { root: k.group([0, 0, 0], m), pose: ({ a: q }) => { m.rotation.z = -q; } }; }, { scale: 13 }),
  moving('watte', 2, 8, (k) => { const m = k.sdf(S.melt(0.1, S.ball(0, 0, 0, 0.26), S.ball(0.2, 0.1, 0, 0.18), S.ball(-0.18, 0.12, 0, 0.18)), k.mat('#ffb3dc'), [[-0.5, -0.4, -0.4], [0.5, 0.5, 0.4]]); return { root: k.group([0, 0, 0], m), pose: ({ t }) => { m.rotation.z = t; } }; }, { scale: 14 }),
  moving('taler', 6, 12, (k) => { const c = coin(k), g = k.group([0, 0, 0], c); return { root: g, pose: ({ t }) => { c.rotation.y = t * PI; } }; }, { scale: 11, pitch: 10 }),
  still('stueck', (k) => slice(k), { scale: 15, canvas: 40, centerY: 0.2 }),
  still('pfannkuchen', (k) => pancake(k), { scale: 27, canvas: 96, centerY: 0, pitch: 45 }),
  still('serviette', (k) => { const w = k.mat('#ffffff'), r = k.mat('#ff9fb7'); return k.geo(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 20), (x, _y, z) => (Math.hypot(x, z) > 0.32 ? r : w)); }, { scale: 13, canvas: 32, centerY: 0 }),
];
/* ------------------------------------------------ what sits on a guest */
const wraps = [
  still('eisblock', (k) => { const c = k.mat(['#5a9fe0', '#8cc8f5', '#bfe6fd', '#eefaff', '#ffffff'], { glow: 0.3 }), g = k.group([0, 0, 0], k.sdf(S.melt(0.05, S.box(0, 0.22, 0, 0.55, 0.26, 0.45, 0.08), S.box(0.35, 0.36, 0.1, 0.18, 0.3, 0.2, 0.05), S.box(-0.34, 0.34, 0.14, 0.2, 0.26, 0.2, 0.05)), c, [[-0.8, -0.2, -0.7], [0.8, 0.9, 0.7]])); return g; }, { canvas: 40, centerY: 0.3 }),
  still('wattehuelle', (k) => k.sdf(S.melt(0.1, S.egg(0, 0.35, 0, 0.55, 0.36, 0.42), S.ball(0.4, 0.4, 0.1, 0.25), S.ball(-0.4, 0.36, 0.12, 0.26), S.ball(0.1, 0.2, 0.36, 0.24)), (x, y, z) => (sin(x * 8 + y * 9) * cos(z * 7) > 0.4 ? k.mats[1] ?? k.mat('#ffe0f2') : k.mats[0] ?? k.mat('#ffb3dc')), [[-0.85, -0.2, -0.7], [0.85, 0.9, 0.8]]), { canvas: 40, centerY: 0.35 }),
  moving('sterne', 6, 9, (k) => { const m = k.mat('#ffe27a', { glow: 0.8 }), all = [0, 1, 2].map(() => { const s = k.cookie(star(4, 0.16, 0.06), 0.04, m, [0, 0, 0], 0.01); return s; }), g = k.group([0, 0, 0], ...all); return { root: g, pose: ({ a }) => all.forEach((s, i) => { const q = a / 3 + (i * PI * 2) / 3; s.position.set(cos(q) * 0.5, 0, sin(q) * 0.5); }) }; }),
  moving('schlaf', 4, 7, (k) => { const w = k.mat('#6f86c8', { flat: true }), y = k.mat('#ffe27a', { flat: true, weight: 1.5, glow: 0.8 }), g = k.group([0, 0, 0], k.sdf(S.box(0, 0, 0, 0.2, 0.13, 0.12, 0.05), w, [[-0.35, -0.3, -0.3], [0.35, 0.3, 0.3]], 0.04), k.box(0.05, 0.05, 0.05, y, [0, 0, 0.12])); for (const s of [-1, 1]) g.add(k.box(0.05, 0.05, 0.18, y, [0.09 * s, 0.06, -0.18])); return { root: g, pose: ({ a }) => { g.position.y = sin(a) * 0.05; g.rotation.z = 0.25; } }; }, { scale: 16 }),
];

/* ------------------------------------------------ landscape */
const blob = (k: Kit, n: number, seed: number, leaf: Mat, light: Mat, spread: V, r: [number, number]) => {
  const rnd = seeded(seed), parts = Array.from({ length: n }, () => { const a = rnd() * PI * 2, y = rnd() * 2 - 1, q = Math.sqrt(1 - y * y); return S.ball(cos(a) * q * spread[0], y * spread[1], sin(a) * q * spread[2], r[0] + rnd() * (r[1] - r[0])); }), R = Math.max(...spread) + r[1] + 0.15;
  return k.sdf(S.melt(0.1, S.egg(0, 0, 0, spread[0], spread[1], spread[2]), ...parts), (x, y, z) => (sin(x * 9 + seed) * sin(y * 11) * sin(z * 9 + 1) > 0.42 ? light : leaf), [[-R, -R, -R], [R, R, R]], 0.06);
};
const trunk = (k: Kit, color: string, h: number) => k.sdf(S.melt(0.12, S.limb([0, 0, 0], [0.04, h, 0], 0.17, 0.12), S.ball(0.2, 0, 0.1, 0.1), S.ball(-0.2, 0, 0.08, 0.1)), k.mat(color), [[-0.5, -0.15, -0.4], [0.5, h + 0.2, 0.4]]);
const tree = (name: string, leaf: string, light: string, seed: number, fruit?: string) => still(name, (k) => {
  const c = k.group([0, 1.12, 0], blob(k, 8, seed, k.mat(leaf), k.mat(light), [0.46, 0.4, 0.42], [0.26, 0.36]));
  if (fruit) { const f = k.mat(fruit, { weight: 1.5 }); for (const [x, y, z] of [[0.36, 0.1, 0.52], [-0.3, 0.3, 0.52], [-0.52, -0.12, 0.36], [0.06, -0.16, 0.66], [0.5, 0.4, 0.2]]) c.add(k.ball(0.09, f, [x, y, z])); }
  return k.group([0, 0, 0], trunk(k, '#7d5648', 0.8), c);
}, { canvas: 64, centerY: 0.9 });
const lollipop = (name: string, a: string, b: string) => still(name, (k) => {
  const p = k.mat(a), q = k.mat(b), m = disc(k, 0.46, 0.12, (x, y) => (((Math.hypot(x, y) * 2.6 + Math.atan2(y, x) / PI + 20) % 1) > 0.5 ? p : q));
  return k.group([0, 0, 0], k.tube(0.06, 0.06, 1, k.mat('#fffaf0')), k.group([0, 1.25, 0], m), k.ball(0.3, k.mat('#f2f8ff'), [0, 0, 0], [1.2, 0.4, 1]));
}, { centerY: 0.8 });
const land: ReturnType<typeof still>[] = [
  tree('apfelbaum', '#5aa857', '#8fd069', 3, '#f0564f'), tree('birke', '#7cbf5a', '#b6e07a', 9), tree('fliederbaum', '#b07fd0', '#dcb0ee', 14), tree('laternenbaum', '#3f6f7f', '#5f9a94', 21),
  still('picknickkorb', (k) => { const w = k.mat('#c98a4c'), d = k.mat('#a8683a'), r = k.mat('#ef5f6f'), c = k.mat('#fff4e6'), g = k.group([0, 0, 0], k.sdf(S.box(0, 0.26, 0, 0.56, 0.28, 0.38, 0.1), (x, y) => ((Math.floor(x * 7 + 50) + Math.floor(y * 8 + 50)) % 2 ? w : d), [[-0.75, -0.15, -0.6], [0.75, 0.7, 0.6]]), k.sdf(S.box(0, 0.54, 0.02, 0.6, 0.08, 0.42, 0.06), (x, _y, z) => ((Math.floor(x * 6 + 50) + Math.floor(z * 6 + 50)) % 2 ? r : c), [[-0.8, 0.35, -0.65], [0.8, 0.75, 0.7]])); const h = k.geo(new THREE.TorusGeometry(0.42, 0.05, 8, 18, PI), d, [0, 0.56, -0.05]); g.add(h); g.rotation.y = 0.3; return g; }, { canvas: 48, centerY: 0.4 }),
  still('maulwurfshuegel', (k) => { const e = k.mat('#9a6a4a'), l = k.mat('#b98a5e'), f = k.mat('#5a4a68'), g = k.group([0, 0, 0], k.sdf(S.melt(0.12, S.egg(0, 0.05, 0, 0.56, 0.34, 0.48), S.ball(0.4, 0.05, 0.25, 0.15), S.ball(-0.42, 0.05, 0.2, 0.14), S.ball(-0.1, 0.05, 0.46, 0.14)), (x, y, z) => (sin(x * 13) * sin(z * 12 + y * 9) > 0.45 ? l : e), [[-0.8, -0.1, -0.7], [0.8, 0.6, 0.8]]), k.ball(0.22, f, [0, 0.42, 0.04])); const c = face(k, { x: 0.09, y: 0.45, z: 0.23, r: 0.05, blush: null }); g.add(c.root, k.ball(0.07, k.mat('#ff9fae', { weight: 2 }), [0, 0.37, 0.26])); return g; }, { canvas: 40, centerY: 0.25 }),
  still('palme', (k) => { const l = k.mat('#4fae6a'), h = k.mat('#8fd573'), g = k.group([0, 0, 0], k.sdf(S.melt(0.05, S.limb([0, 0, 0], [0.12, 0.6, 0], 0.15, 0.12), S.limb([0.12, 0.6, 0], [0.02, 1.25, 0], 0.12, 0.1)), (_x, y) => (((y * 5) % 1) > 0.75 ? k.mats[2] ?? k.mat('#8f5f42') : k.mats[3] ?? k.mat('#c08a5a')), [[-0.35, -0.2, -0.3], [0.4, 1.45, 0.3]])); for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2 + 0.3, x = cos(a), z = sin(a); g.add(k.sdf(S.melt(0.05, S.limb([0.02, 1.32, 0], [x * 0.4, 1.46, z * 0.4], 0.08, 0.13), S.limb([x * 0.4, 1.46, z * 0.4], [x * 0.78, 1.14, z * 0.78], 0.13, 0.03)), i % 2 ? l : h, [[-1, 0.9, -1], [1, 1.75, 1]], 0.05)); } for (const [x, z] of [[0.12, 0.14], [-0.1, 0.14]]) g.add(k.ball(0.11, k.mat('#8a5a3c'), [x, 1.2, z])); return g; }, { centerY: 0.9 }),
  still('sonnenschirm', (k) => { const a = k.mat('#ff8f7a'), b = k.mat('#fff6e6'), g = k.group([0, 0, 0], k.tube(0.05, 0.05, 1.3, k.mat('#f4e4c8')), k.lathe([[0.86, 0], [0.88, 0.04], [0.55, 0.32], [0.02, 0.46]], (x, _y, z) => (Math.floor(((Math.atan2(z, x) + PI) / PI) * 4) % 2 ? a : b), [0, 1.05, 0], 32), k.ball(0.07, a, [0, 1.54, 0])); g.rotation.z = -0.14; return g; }, { centerY: 0.8 }),
  still('sandburg', (k) => { const s = k.mat('#f0cf8c'), d = k.mat('#c9995a'), f = k.mat('#ef5f78'), g = k.group([0, 0, 0], k.sdf(S.box(0, 0.16, 0, 0.5, 0.2, 0.36, 0.08), s, [[-0.7, -0.1, -0.5], [0.7, 0.5, 0.5]])); for (const [x, h] of [[-0.42, 0.62], [0.42, 0.62], [0, 0.86]]) g.add(k.tube(0.2, 0.17, h, s, [x, 0, 0.02], 16), k.tube(0.21, 0.02, 0.24, d, [x, h, 0.02], 16)); g.add(k.cookie([[0, 0], [0.24, 0.08], [0, 0.17]], 0.03, f, [0.02, 1.1, 0.02], 0.01), k.ball(0.09, d, [0, 0.12, 0.36], [1, 1.5, 0.4])); return g; }, { canvas: 48, centerY: 0.5 }),
  still('strandeimer', (k) => { const b = k.mat('#5fb8e8'), w = k.mat('#ffffff'), s = k.mat('#f0cf8c'), g = k.group([0, 0, 0], k.lathe([[0.01, 0], [0.26, 0], [0.36, 0.44], [0.32, 0.46]], (_x, y) => (abs(y - 0.3) < 0.06 ? w : b)), k.ball(0.32, s, [0, 0.44, 0], [1, 0.45, 1]), k.ball(0.3, s, [0.42, 0, 0.12], [1.2, 0.5, 1])); const sh = limb(k, [0.05, 0.5, 0], [0.32, 0.92, -0.05], 0.04, 0.05, k.mat('#ff7f8f')); g.add(sh); return g; }, { canvas: 40, centerY: 0.3 }),
  still('lampion', (k) => { const p = k.mat('#6b4a55'), g = k.group([0, 0, 0], k.tube(0.07, 0.055, 1.7, p), k.ball(0.13, p, [0, 0.02, 0], [1.4, 0.6, 1.4])); const arm = k.tube(0.045, 0.04, 0.5, p, [0, 1.62, 0], 8); arm.rotation.z = -PI / 2; const r = k.mat(['#d9482f', '#ff7a3d', '#ffa552', '#ffd98a', '#fff6d8'], { glow: 1 }), c = k.mat('#8f3040'); g.add(arm, k.sdf(S.egg(0.46, 1.24, 0, 0.27, 0.25, 0.27), r, [[0.1, 0.9, -0.35], [0.85, 1.6, 0.35]]), k.tube(0.13, 0.13, 0.06, c, [0.46, 1.46, 0], 14), k.tube(0.13, 0.13, 0.06, c, [0.46, 0.97, 0], 14)); return g; }, { centerY: 0.8 }),
  still('kuerbis', (k) => { const o = k.mat('#ef8f3a'), g = k.group([0, 0, 0], k.sdf(S.melt(0.04, ...Array.from({ length: 8 }, (_, i) => S.egg(cos(i * PI / 4) * 0.2, 0.28, sin(i * PI / 4) * 0.2, 0.24, 0.28, 0.24))), o, [[-0.6, -0.1, -0.6], [0.6, 0.7, 0.6]]), limb(k, [0, 0.5, 0], [0.1, 0.72, 0], 0.07, 0.05, k.mat('#6f9a45'))); const f = face(k, { x: 0.15, y: 0.3, z: 0.43, r: 0.075, mouth: true, eye: '#6b2f2a', blush: null }); g.add(f.root); return g; }, { canvas: 40, centerY: 0.35 }),
  still('zuckertanne', (k) => { const l = k.mat('#4f9a86'), s = k.mat('#f6fbff'), g = k.group([0, 0, 0], k.tube(0.12, 0.1, 0.4, k.mat('#7d5648'), [0, 0, 0], 10)), dots = ['#ff6f7f', '#ffd05a', '#7fb8ff'].map((c) => k.mat(c, { weight: 1.6 })); for (let i = 0; i < 3; i++) { const r = 0.62 - i * 0.17, y = 0.28 + i * 0.4; g.add(k.lathe([[r * 0.7, 0], [r, 0.04], [r * 0.9, 0.12], [r * 0.4, 0.42], [0.02, 0.66]], (x, yy, z) => (yy > 0.24 + sin(Math.atan2(z, x) * 5 + i) * 0.09 ? s : l), [0, y, 0], 40)); for (let j = 0; j < 3; j++) { const a = j * 2.1 + i + 0.5; g.add(k.ball(0.075, dots[(i + j) % 3], [cos(a) * r * 0.95, y + 0.05, sin(a) * r * 0.95])); } } g.add(k.cookie(star(5, 0.16, 0.08), 0.05, k.mat('#ffd05a', { glow: 0.4 }), [0, 1.82, 0], 0.01)); return g; }, { centerY: 0.9 }),
  still('lebkuchenhaus', (k) => { const w = k.mat('#c07a48'), i = k.mat('#fffaf4'), win = k.mat(['#e8932e', '#ffb84a', '#ffd97a', '#fff0b8', '#ffffff'], { glow: 0.9 }), r = k.mat('#ff8f9f'), g = k.group([0, 0, 0], k.box(0.9, 0.62, 0.7, w, [0, 0.31, 0])); const roof = k.cookie([[-0.62, 0], [0.62, 0], [0, 0.56]], 0.84, (_x, y, z) => (abs(z) < 0.4 ? i : y < 0.08 ? i : w), [0, 0.6, 0], 0.03); g.add(roof, k.box(0.2, 0.34, 0.05, k.mat('#8a4f38'), [0, 0.17, 0.36]), k.ball(0.09, win, [-0.29, 0.38, 0.35], [1, 1, 0.4]), k.ball(0.09, win, [0.29, 0.38, 0.35], [1, 1, 0.4]), k.box(0.15, 0.36, 0.15, w, [0.3, 1.02, -0.1]), k.ball(0.1, i, [0.3, 1.22, -0.1])); for (const x of [-0.45, -0.15, 0.15, 0.45]) g.add(k.ball(0.07, r, [x, 0.62, 0.44])); g.rotation.y = 0.35; return g; }, { canvas: 56, centerY: 0.6 }),
  still('schneehaufen', (k) => { const s = k.mat('#eef6ff'), g = k.group([0, 0, 0], k.sdf(S.melt(0.15, S.egg(0, 0.04, 0, 0.56, 0.32, 0.46), S.ball(0.34, 0.1, 0.18, 0.22), S.ball(-0.34, 0.08, 0.16, 0.22)), s, [[-0.8, -0.1, -0.7], [0.8, 0.6, 0.7]])); const c = limb(k, [0.02, 0.2, 0.1], [0.2, 0.72, 0.1], 0.06, 0.06, (_x, y) => (((y * 6) % 1) > 0.5 ? k.mats[0] : k.mat('#ef4f63'))); g.add(c); return g; }, { canvas: 40, centerY: 0.25 }),
  lollipop('lolli-a', '#ff7f9f', '#fff4f0'), lollipop('lolli-b', '#7fc8e8', '#fdf6ff'),
  still('erdloch', (k) => { const e = k.mat('#a5714c'), d = k.mat('#4a3040', { flat: true }), g = k.group([0, 0, 0], k.torus(0.5, 0.17, e)); g.children[0].rotation.x = PI / 2; g.add(k.tube(0.46, 0.46, 0.03, d)); return g; }, { scale: 17, canvas: 48, centerY: 0 }),
  still('gartentor', (k) => { const w = k.mat('#fff4e2'), r = k.mat('#ff8f9f'), g = k.group(); for (const s of [-1, 1]) g.add(k.tube(0.09, 0.08, 1.25, w, [0.78 * s, 0, 0], 10), k.ball(0.13, r, [0.78 * s, 1.32, 0])); for (let i = 0; i < 6; i++) { const x = -0.65 + i * 0.26; g.add(k.cookie([[-0.12, 0], [0.12, 0], [0, -0.24]], 0.03, [r, w, k.mat('#7fc8c0'), k.mat('#ffd05a')][i % 4], [x, 1.2 - sin((i + 0.5) / 6 * PI) * 0.2, 0], 0.01)); } return g; }, { canvas: 56, centerY: 0.7 }),
];

/* ------------------------------------------------ menu icons */
const heartShape: [number, number][] = [[0, -0.6], [0.6, 0.1], [0.5, 0.45], [0.22, 0.52], [0, 0.3], [-0.22, 0.52], [-0.5, 0.45], [-0.6, 0.1]];
const icons: Record<Icon, (k: Kit) => THREE.Object3D> = {
  taler: (k) => { const g = coin(k); g.scale.setScalar(2.2); g.rotation.y = 0.35; return g; },
  stueck: (k) => { const g = slice(k, 1.5); g.position.set(0, -0.45, 0); g.rotation.y = -0.9; return k.group([0, 0, 0], g); },
  stern: (k) => { const g = k.cookie(star(5, 0.82, 0.44), 0.25, k.mat('#ffc83d')); g.rotation.z = 0.1; return g; },
  sternleer: (k) => { const g = k.cookie(star(5, 0.82, 0.44), 0.12, k.mat('#c9a5a0')); g.rotation.z = 0.1; return g; },
  schloss: (k) => k.group([0, 0, 0], k.geo(new THREE.TorusGeometry(0.32, 0.1, 10, 20, PI), k.mat('#f3dcc6'), [0, 0.18, 0]), k.sdf(S.box(0, -0.25, 0, 0.55, 0.42, 0.25, 0.12), k.mat('#d9a58f'), [[-0.8, -0.9, -0.5], [0.8, 0.4, 0.5]]), k.cookie(heartShape.map(([x, y]) => [x * 0.3, y * 0.3 - 0.22]), 0.1, k.mat('#6b3a4a', { flat: true }), [0, 0, 0.25], 0.01)),
  pfannkuchen: (k) => { const g = pancake(k); g.scale.setScalar(0.72); g.rotation.x = 0.75; return g; },
  kaffee: (k) => { const c = k.mat('#ff8f7a'), w = k.mat('#fff6ea'), g = k.group([-0.12, -0.55, 0], k.lathe([[0.01, 0], [0.36, 0], [0.54, 0.7], [0.5, 0.74]], (_x, y) => (y > 0.24 && y < 0.42 ? w : c)), k.tube(0.48, 0.48, 0.05, k.mat('#6b3f34'), [0, 0.66, 0], 20)), h = k.torus(0.2, 0.08, c, [0.6, 0.4, 0]); g.add(h); for (const x of [-0.16, 0.16]) g.add(limb(k, [x, 0.95, 0], [x + 0.1, 1.24, 0], 0.07, 0.03, w)); g.rotation.x = 0.4; return g; },
  glocke: (k) => { const gl = k.mat(['#6fb8dc', '#9fd8f0', '#c8effc', '#ecfcff', '#ffffff']), g = k.group([0, -0.5, 0], k.sdf(S.cut(S.egg(0, 0.1, 0, 0.72, 0.92, 0.72), S.box(0, -1, 0, 2, 1, 2, 0.01)), gl, [[-0.9, -0.1, -0.9], [0.9, 1.2, 0.9]]), k.ball(0.14, k.mat('#ffc94f'), [0, 1.1, 0]), k.tube(0.82, 0.86, 0.1, k.mat('#ff9fb7'), [0, -0.1, 0], 28), k.ball(0.09, k.mat('#ffffff', { flat: true, weight: 2 }), [-0.34, 0.55, 0.52], [0.7, 1.8, 0.5])); return g; },
  buch: (k) => { const g = k.group([0, 0, 0], k.sdf(S.box(0, 0, 0, 0.56, 0.7, 0.16, 0.08), (x, _y, z) => (abs(z) < 0.08 && x > -0.4 ? k.mats[0] : k.mats[1]), [[-0.8, -0.9, -0.4], [0.8, 0.9, 0.4]])); g.add(k.cookie(heartShape.map(([x, y]) => [x * 0.42, y * 0.42]), 0.1, k.mat('#ffe3a8'), [0.05, 0.05, 0.16], 0.02)); g.rotation.set(0.1, 0.35, 0.1); return g; },
  gaestebuch: (k) => { const s = k.mat('#a8705a'), g = k.group([0, 0, 0], k.ball(0.34, s, [0, -0.2, 0], [1.2, 1, 0.6])); for (const [x, y] of [[-0.5, 0.2], [-0.18, 0.48], [0.18, 0.48], [0.5, 0.2]]) g.add(k.ball(0.17, s, [x, y, 0], [0.9, 1.2, 0.6])); return g; },
  welle: (k) => k.cookie([[-0.7, 0.6], [0.05, 0], [-0.7, -0.6], [-0.3, -0.6], [0.6, 0], [-0.3, 0.6]], 0.2, k.mat('#fff6e4'), [0.05, 0, 0]),
  suess: (k) => { const p = k.mat('#ff7fa8'), w = k.mat('#ffe3ec'), g = k.group([0, 0, 0], k.ball(0.42, (x, y) => (Math.floor((x + y) * 5 + 50) % 2 ? p : w))); for (const s of [-1, 1]) { const t = k.tube(0.1, 0.34, 0.4, p, [0.34 * s, 0.34 * s, 0], 12); t.rotation.z = -PI / 4 * 1 + (s < 0 ? PI : 0); g.add(t); } return g; },
  salzig: (k) => { const b = k.mat('#d98a3f'), s = k.mat('#ffffff', { weight: 2.5 }), g = k.group([0, 0.05, 0]); for (const q of [-1, 1]) g.add(k.torus(0.3, 0.12, b, [0.3 * q, 0.18, 0])); g.add(limb(k, [-0.42, -0.02, 0.05], [0.24, -0.58, 0.05], 0.12, 0.12, b), limb(k, [0.42, -0.02, -0.02], [-0.24, -0.58, -0.02], 0.12, 0.12, b)); for (const [x, y] of [[-0.5, 0.34], [0.5, 0.34], [0, -0.38], [0.3, 0.48], [-0.2, 0.46]]) g.add(k.ball(0.055, s, [x, y, 0.14])); return g; },
  scharf: (k) => { const r = k.mat('#ee4438'), g = k.group([0, 0, 0], k.sdf(S.melt(0.14, S.limb([0.34, 0.42, 0], [0.22, -0.05, 0], 0.24, 0.24), S.limb([0.22, -0.05, 0], [-0.5, -0.55, 0], 0.22, 0.04)), r, [[-0.8, -0.85, -0.4], [0.8, 0.85, 0.4]]), k.ball(0.2, k.mat('#6fae45'), [0.36, 0.6, 0], [1.1, 0.6, 1]), limb(k, [0.36, 0.62, 0], [0.5, 0.9, 0], 0.06, 0.05, k.mat('#4f8f45'))); return g; },
  panzer: (k) => { const a = k.mat('#7f9fd0'), b = k.mat('#c8def2'); return k.group([0, 0, 0], k.cookie([[0, -0.75], [0.6, -0.2], [0.6, 0.55], [0, 0.72], [-0.6, 0.55], [-0.6, -0.2]], 0.2, a), k.cookie([[0, -0.52], [-0.4, -0.12], [-0.4, 0.4], [0, 0.52]], 0.3, b)); },
  verkaufen: (k) => { const g = k.group([0, 0, 0]), a = k.mat('#ffc62e'); [[0, -0.5], [0.06, -0.22], [-0.04, 0.06], [0.03, 0.34]].forEach(([x, y]) => g.add(k.tube(0.5, 0.5, 0.2, a, [x, y, 0], 24))); g.rotation.x = 0.5; return g; },
  ziel: (k) => { const r = k.mat('#ef5f6f'), w = k.mat('#fff4ea'), m = disc(k, 0.76, 0.1, (x, y) => (Math.floor(Math.hypot(x, y) / 0.26) % 2 ? w : r)); return k.group([0, 0, 0], m); },
  haken: (k) => k.cookie([[-0.7, 0.02], [-0.44, 0.28], [-0.18, 0], [0.46, 0.6], [0.72, 0.34], [-0.18, -0.52]], 0.2, k.mat('#fff6e4')),
  flug: (k) => { const w = k.mat('#e4f2ff'), b = k.mat('#a9c6ee'), g = k.group(); for (const [y, l, r] of [[0.34, 0.62, 0.3], [0, 0.42, 0.05], [-0.28, 0.22, -0.2]]) g.add(k.sdf(S.limb([-0.45, y - 0.1, 0], [-0.4 + l * 1.5, y + r, 0], 0.18, 0.09), y > 0.2 ? w : b, [[-0.8, -0.8, -0.3], [0.9, 0.95, 0.3]])); return g; },
  chili: (k) => { const o = k.mat(['#d93a22', '#ff6a2e', '#ff9c3d', '#ffd061', '#fff2b0']), i = k.mat('#ffe27a'); return k.group([0, -0.1, 0], k.sdf(S.melt(0.15, S.egg(0, -0.2, 0, 0.5, 0.46, 0.4), S.limb([0.05, 0.1, 0], [-0.08, 0.85, 0], 0.3, 0.03), S.limb([0.3, 0, 0], [0.46, 0.5, 0], 0.18, 0.03), S.limb([-0.3, 0, 0], [-0.46, 0.36, 0], 0.18, 0.03)), o, [[-0.8, -0.85, -0.6], [0.8, 1.05, 0.6]]), k.ball(0.24, i, [0, -0.25, 0.32], [1, 1.2, 0.5])); },
  endlos: (k) => { const m = k.mat('#9fd8f0'), g = k.group(); for (const s of [-1, 1]) g.add(k.torus(0.33, 0.13, m, [0.38 * s, 0, 0])); return g; },
  schaden: (k) => { const h = k.mat('#ff7f9c'); return k.cookie(heartShape.map(([x, y]) => [x * 1.15, y * 1.15]), 0.25, h); },
  tempo: (k) => { const w = k.mat('#fff6ea'), r = k.mat('#7fb8e8'), d = k.mat('#6b3a4a', { flat: true, weight: 2 }), g = k.group([0, -0.06, 0], k.torus(0.55, 0.13, r), k.ball(0.52, w, [0, 0, -0.05], [1, 1, 0.25]), k.box(0.09, 0.4, 0.06, d, [0, 0.16, 0.16]), k.box(0.28, 0.09, 0.06, d, [0.12, 0, 0.16]), k.box(0.2, 0.16, 0.16, r, [0, 0.76, 0])); return g; },
  weite: (k) => { const m = k.mat('#8fd0a0'), g = k.group(); for (const a of [0, 1, 2, 3]) { const t = k.group([0, 0, 0], k.cookie([[-0.26, 0.42], [0.26, 0.42], [0, 0.82]], 0.15, m), k.box(0.16, 0.3, 0.15, m, [0, 0.28, 0])); t.rotation.z = a * PI / 2; g.add(t); } return g; },
  klebrig: (k) => k.sdf(S.melt(0.1, S.ball(0, -0.2, 0, 0.45), S.limb([0, 0, 0], [0, 0.78, 0], 0.3, 0.03)), k.mat(['#d9861c', '#f2a51f', '#ffc338', '#ffe07a', '#fff7cf']), [[-0.6, -0.8, -0.6], [0.6, 0.95, 0.6]]),
};
if (Object.keys(icons).join() !== ICONS.join()) throw new Error('ui/icons.ts lists the icons in another order');
const iconSheet = sheet({
  name: 'icons', standalone: true, scale: 11.6, canvas: 24, pitch: 0, centerY: 0, clips: { idle: { frames: ICONS.length, fps: 1 } },
  build(k) { k.mat('#fff4dc'); k.mat('#e0637a'); const all = ICONS.map((n) => icons[n](k)); return { root: k.group([0, 0, 0], ...all), pose: ({ frame }) => all.forEach((o, i) => (o.visible = i === frame)) }; },
});
export { slice };
export default [cake(10), cake(12), dome, ...flying, ...wraps, ...land, iconSheet];
