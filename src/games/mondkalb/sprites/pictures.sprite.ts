import { S, THREE, seeded, sheet, star, type Kit, type Mat } from '@sprites';
import { ICONS } from '../ui/icons';
import { HATS } from '../hats';
import { CALF_CLIPS, calf, cat, moonShape } from './calf';
import { ITEMS } from '../garden';
import { BRICKS } from '../ui/bricks';
import { WEAR } from './hats';
import { FURNITURE, mama } from './moebel';
import { distant, islands } from './inseln';
import figures from './figures.sprite';
import things from './things.sprite';

const { sin, cos, PI } = Math;
const by = (n: string) => [...figures, ...things].find((d) => d.name === n)!;

/* ------------------------------------------------ icons */
const curl = (k: Kit, m: Mat, dir: 1 | -1) => { const g = k.group(), a = k.geo(new THREE.TorusGeometry(0.55, 0.15, 10, 28, PI * 1.35), m); a.rotation.z = -0.35; g.add(a, k.cookie([[-0.34, 0], [0.34, 0], [0, -0.55]], 0.2, m, [0.52, -0.12, 0], 0.03)); g.scale.x = dir; return g; };
const arrow = (k: Kit, m: Mat, turn: number) => { const g = k.group([0, 0, 0], k.cookie([[-0.62, 0], [0.62, 0], [0, 0.66]], 0.2, m, [0, 0.05, 0], 0.03), k.box(0.42, 0.6, 0.26, m, [0, -0.3, 0])); g.rotation.z = turn; return g; };
const icons: Record<(typeof ICONS)[number], (k: Kit) => THREE.Object3D> = {
  zurueck: (k) => { const m = k.mat('#fff3df'), g = k.group([0, 0, 0], k.geo(new THREE.TorusGeometry(0.42, 0.14, 10, 24, PI), m, [0.18, -0.12, 0]), k.box(0.45, 0.28, 0.26, m, [-0.02, 0.3, 0]), k.cookie([[0, 0.5], [0, -0.5], [-0.6, 0]], 0.2, m, [-0.2, 0.3, 0], 0.03)); g.children[0].rotation.z = -PI / 2; return g; },
  neu: (k) => curl(k, k.mat('#fff3df'), 1),
  tipp: (k) => { const g = k.group([0, 0.12, 0], k.ball(0.55, k.mat(['#e58a2c', '#ffb93d', '#ffdf5e', '#fff3a8', '#ffffff']), [0, 0.1, 0]), k.tube(0.24, 0.28, 0.34, k.mat('#a9a3d8'), [0, -0.78, 0], 16)); return g; },
  links: (k) => curl(k, k.mat('#ffd566'), -1), rechts: (k) => curl(k, k.mat('#ffd566'), 1),
  klee: (k) => { const m = k.mat(['#2f9a72', '#4fcf86', '#8ff29a', '#d6ffc8', '#ffffff']), g = k.group(); for (let i = 0; i < 4; i++) { const p = k.group([0, 0, 0], k.sdf(S.melt(0.05, S.limb([0, 0.1, 0], [0.19, 0.5, 0], 0.06, 0.23), S.limb([0, 0.1, 0], [-0.19, 0.5, 0], 0.06, 0.23)), m, [[-0.55, -0.05, -0.3], [0.55, 0.85, 0.3]])); p.rotation.z = (i * PI) / 2 + PI / 4; g.add(p); } g.add(k.cookie(star(5, 0.2, 0.1), 0.5, k.mat('#ffe27a'))); return g; },
  stern: (k) => k.cookie(star(5, 0.85, 0.44), 0.25, k.mat('#ffc83d')),
  schloss: (k) => { const m = k.mat('#b9b7d6'), s = k.geo(new THREE.TorusGeometry(0.32, 0.1, 10, 20, PI), m, [0, 0.18, 0]); return k.group([0, 0, 0], s, k.sdf(S.box(0, -0.25, 0, 0.55, 0.42, 0.25, 0.12), k.mat('#8a86b4'), [[-0.8, -0.9, -0.5], [0.8, 0.4, 0.5]]), k.ball(0.11, k.mat('#2b1d33', { flat: true, weight: 2 }), [0, -0.22, 0.26])); },
  karte: (k) => { const g = k.group(), m = k.mat('#fff3df'); for (const x of [-0.42, 0.42]) for (const y of [-0.42, 0.42]) g.add(k.sdf(S.box(x, y, 0, 0.31, 0.31, 0.18, 0.09), m, [[x - 0.4, y - 0.4, -0.3], [x + 0.4, y + 0.4, 0.3]])); return g; },
  hoch: (k) => arrow(k, k.mat('#ffd566'), 0), tief: (k) => arrow(k, k.mat('#ffd566'), PI),
  mond: (k) => { const g = k.group([0.12, 0, 0], k.cookie(moonShape(0.8), 0.22, k.mat(['#d98a2b', '#f3b23f', '#ffd566', '#ffeaa0', '#ffffff']))); g.rotation.z = 0.35; return g; },
  hut: (k) => { const m = k.mat('#ffe09a'), r = k.mat('#ff7f9c'), g = k.group([0, -0.35, 0], k.lathe([[0.01, 0.95], [0.38, 0.92], [0.42, 0.5], [0.44, 0.4], [0.45, 0.3], [0.46, 0.2], [0.9, 0.1], [0.9, 0], [0.01, 0]], (_x, y) => (y > 0.18 && y < 0.48 ? r : m), [0, 0, 0], 28)); g.rotation.x = 0.3; return g; },
  tag: (k) => { const w = k.mat('#fff3df'), r = k.mat('#ff7f7a'), d = k.mat('#5b4a72', { flat: true, weight: 2 }), g = k.group([0, 0, 0], k.sdf(S.box(0, 0, 0, 0.72, 0.7, 0.16, 0.12), (_x, y) => (y > 0.3 ? r : w), [[-0.95, -0.95, -0.4], [0.95, 0.95, 0.4]])); for (const x of [-0.36, 0.36]) g.add(k.box(0.13, 0.32, 0.2, d, [x, 0.72, 0.05])); g.add(k.cookie(star(5, 0.34, 0.16), 0.12, k.mat('#ffc83d'), [0, -0.2, 0.2])); return g; },
  garten: (k) => { const m = k.mat(['#c98f4a', '#eabf62', '#ffe395', '#fff2c4', '#ffffff']), h = k.mat('#ff9dbd'), w = k.mat('#fff3df'), d = k.mat('#5b4a72', { flat: true, weight: 2 }); return k.group([0, 0, 0], k.ball(0.85, m, [0, -0.72, -0.1], [1.05, 0.7, 0.5]), k.box(0.8, 0.62, 0.3, w, [0, 0.05, 0.1]), k.cookie([[-0.62, 0], [0.62, 0], [0, 0.55]], 0.4, h, [0, 0.36, 0.1], 0.04), k.box(0.22, 0.36, 0.1, d, [0, -0.08, 0.28])); },
  bauen: (k) => { const s = k.mat('#b9c3e8'), h = k.mat('#c98b52'), g = k.group([0, 0, 0], k.box(0.2, 1.35, 0.2, h, [0, -0.2, 0]), k.sdf(S.box(0, 0.55, 0, 0.52, 0.24, 0.2, 0.06), s, [[-0.7, 0.2, -0.35], [0.7, 0.9, 0.35]])); g.rotation.z = -0.6; return g; },
  brief: (k) => { const p = k.mat('#fff3df'), l = k.mat('#c9a98a', { flat: true, weight: 1.6 }), g = k.group([0, 0, 0], k.sdf(S.box(0, 0, 0, 0.82, 0.56, 0.12, 0.08), p, [[-1, -0.8, -0.3], [1, 0.8, 0.3]])); for (const q of [-1, 1]) { const b = k.box(0.95, 0.1, 0.06, l, [0.38 * q, 0.2, 0.15]); b.rotation.z = 0.6 * q; g.add(b); } g.add(k.ball(0.19, k.mat('#ff7f9c', { weight: 1.5 }), [0, -0.1, 0.16], [1, 1, 0.4])); return g; },
  teilen: (k) => { const m = k.mat('#3a2546'), g = k.group([0, 0, 0], k.box(0.24, 0.85, 0.2, m, [0, 0.1, 0]), k.cookie([[-0.42, 0], [0.42, 0], [0, 0.48]], 0.2, m, [0, 0.38, 0], 0.03)); g.add(k.box(1.3, 0.2, 0.2, m, [0, -0.72, 0]), k.box(0.2, 0.6, 0.2, m, [-0.55, -0.5, 0]), k.box(0.2, 0.6, 0.2, m, [0.55, -0.5, 0])); return g; },
  vor: (k) => arrow(k, k.mat('#3a2546'), -PI / 2),
};
const iconSheet = sheet({ name: 'icons', standalone: true, scale: 12.6, canvas: 24, pitch: 0, centerY: 0, clips: { idle: { frames: ICONS.length, fps: 1 } }, build(k) { const all = ICONS.map((n) => icons[n](k)); return { root: k.group([0, 0, 0], ...all), pose: ({ frame }) => all.forEach((o, i) => (o.visible = i === frame)) }; } });

/** The moon from new to full, one step for every finished world. */
const phases = sheet({ name: 'monde', standalone: true, scale: 17, canvas: 40, pitch: 0, centerY: 0, outline: 'none', clips: { idle: { frames: 9, fps: 1 } }, build(k) {
  const lit = k.mat('#ffe9a8', { flat: true }), crater = k.mat('#f3cf7c', { flat: true }), dark = k.mat('#4b4a86', { flat: true }), dark2 = k.mat('#434178', { flat: true });
  const all = Array.from({ length: 9 }, (_, i) => k.geo(new THREE.SphereGeometry(1, 96, 64), (x, y, z) => {
    const spot = Math.hypot(x + 0.35, y - 0.3) < 0.24 || Math.hypot(x - 0.35, y + 0.35) < 0.2 || Math.hypot(x - 0.4, y - 0.4) < 0.13 || Math.hypot(x + 0.3, y + 0.5) < 0.12, on = z > 0 && x > cos((i === 1 ? 0.21 : i / 8) * PI) * Math.sqrt(Math.max(0, 1 - y * y)) - 0.001;
    return on && i ? (spot ? crater : lit) : spot ? dark2 : dark;
  }));
  return { root: k.group([0, 0, 0], ...all), pose: ({ frame }) => all.forEach((o, i) => (o.visible = i === frame)) };
} });

/** The sun of the dial: 0-3 content, 4-5 low and sleepy. */
const sun = sheet({ name: 'sonne', standalone: true, scale: 15, canvas: 40, pitch: 0, centerY: 0, clips: { idle: { frames: 6, fps: 6 } }, build(k) {
  const m = k.mat(['#f08a2c', '#ffb03a', '#ffd34f', '#ffec94', '#ffffff']), low = k.mat(['#d9503f', '#f2764a', '#ff9d5c', '#ffc48a', '#ffe6c4']), eye = k.mat('#5b2d3a', { flat: true, weight: 4, soft: true }), blush = k.mat('#ff8a6b', { weight: 2, soft: true });
  const make = (c: Mat, sleepy: boolean) => { const g = k.group(), rays = k.group(); for (let i = 0; i < 10; i++) { const r = k.group([0, 0, -0.1], k.cookie([[-0.17, 0.72], [0.17, 0.72], [0, 1.15]], 0.1, c)); r.rotation.z = (i / 10) * PI * 2; rays.add(r); } g.add(rays, k.ball(0.74, c, [0, 0, 0], [1, 1, 0.6])); for (const s of [-1, 1]) g.add(sleepy ? k.box(0.24, 0.08, 0.06, eye, [0.27 * s, 0.03, 0.46]) : k.ball(0.095, eye, [0.26 * s, 0.07, 0.42], [1, 1.5, 0.5]), k.ball(0.11, blush, [0.44 * s, -0.15, 0.36], [1.1, 0.65, 0.4])); g.add(k.box(0.16, 0.07, 0.06, eye, [0, -0.2, 0.45]), k.box(0.07, 0.07, 0.06, eye, [-0.11, -0.13, 0.45]), k.box(0.07, 0.07, 0.06, eye, [0.11, -0.13, 0.45])); return { g, rays }; };
  const a = make(m, false), b = make(low, true);
  return { root: k.group([0, 0, 0], a.g, b.g), pose({ frame }) { a.g.visible = frame < 4; b.g.visible = frame >= 4; a.rays.rotation.z = (frame / 4) * (PI / 5); b.rays.rotation.z = (frame / 2) * (PI / 5); a.rays.scale.setScalar(1 + (frame % 2) * 0.05); } };
} });

/* ------------------------------------------------ cover and ending */
const cover = sheet({ name: 'cover', standalone: true, scale: 31, canvas: 128, pitch: 27, centerY: 0.98, clips: { idle: { frames: 6, fps: 6 } }, outline: 'none', light: [0.62, 0.62, 0.42], build(k) {
  const root = k.group(), rnd = seeded(9), sky = ['#8fd3f2', '#a9e0f3', '#c6ecf2', '#e6f5ea'].map((c) => k.mat(c, { flat: true, soft: true }));
  const grass = k.mat(['#4c4f9e', '#4f7fa8', '#7cc46c', '#a6dc76', '#d2f08c'], { soft: true }), white = k.mat(['#c4d4f5', '#dfe9fc', '#ffffff', '#ffffff', '#ffffff'], { soft: true });
  root.add(k.geo(new THREE.PlaneGeometry(9, 9, 60, 60), (_x, y) => sky[y > -0.35 ? 0 : y > -0.75 ? 1 : y > -1.1 ? 2 : 3], [0, 1, -5]));
  root.add(k.sdf(S.melt(0.6, S.egg(0, -1.45, -0.2, 4, 1.45, 2.9), S.egg(-2.2, -0.9, -2.6, 2, 1.5, 1.2), S.egg(2.3, -1.1, -2.7, 2, 1.7, 1.2)), grass, [[-4.4, -3, -4.2], [4.4, 1, 3]], 0.09));
  const s = by('weide-3').build(k), tree = k.group([0.98, -0.05, -0.5], s.root); tree.scale.setScalar(1.12); tree.rotation.y = 0.6; root.add(tree);
  const c = calf(k), box = k.group([-0.32, 0, 0.55], c.root); box.scale.setScalar(1.62); box.rotation.y = 0.12; root.add(box);
  const kitty = cat(k), kb = k.group([1.22, -0.1, 0.75], kitty.root); kb.scale.setScalar(1.05); kb.rotation.y = -0.5; root.add(kb);
  const f = by('sonnenblume').build(k), fb = k.group([-1.5, -0.12, -0.4], f.root); fb.scale.setScalar(1.05); root.add(fb);
  const sm = k.mat(['#f79a2e', '#ffb93d', '#ffdb57', '#fff0a0', '#ffffff'], { flat: true, soft: true }), se = k.mat('#7a3f3a', { flat: true, weight: 4, soft: true }), sb = k.mat('#ff9f73', { flat: true, weight: 2, soft: true }), so = k.group([-0.05, 0.62, -4], k.ball(0.42, sm, [0, 0, 0], [1, 1, 0.3])), rays = k.group(); for (let i = 0; i < 10; i++) { const r = k.group([0, 0, -0.1], k.cookie([[-0.1, 0.6], [0.1, 0.6], [0, 0.88]], 0.05, sm)); r.rotation.z = (i / 10) * PI * 2; rays.add(r); }
  for (const q of [-1, 1]) so.add(k.ball(0.06, se, [0.17 * q, 0.04, 0.3], [1, 1.5, 0.5]), k.ball(0.07, sb, [0.3 * q, -0.1, 0.3], [1.1, 0.7, 0.5])); so.add(rays); root.add(so);
  const clouds = [[-1.25, 0.72, -4.2, 0.6], [1.75, 0.5, -4.4, 0.5]].map(([x, y, z, q]) => { const g = k.group([x, y, z], k.sdf(S.melt(0.1, S.ball(0, 0, 0, 0.3), S.ball(0.36, -0.06, 0, 0.23), S.ball(-0.36, -0.06, 0, 0.24), S.ball(0.12, 0.16, 0, 0.23)), white, [[-0.75, -0.4, -0.4], [0.75, 0.5, 0.4]], 0.05)); g.scale.setScalar(q * 1.4); root.add(g); return { g, x }; });
  const bloom = ['#ffffff', '#ffd35c', '#ff9dbd'].map((q) => k.mat(q, { weight: 2 }));
  for (let i = 0; i < 20; i++) { const x = rnd() * 5 - 2.5, z = rnd() * 2.2 - 0.6; if (Math.hypot(x + 0.05, z - 0.75) < 0.75) continue; root.add(k.ball(0.055, bloom[i % 3], [x, 0.03 - x * x * 0.045 - z * z * 0.08, z])); }
  return { root, pose(p) { c.pose?.({ ...p, clip: 'idle', a: p.a, frame: p.frame === 5 ? 6 : p.frame }); kitty.pose?.({ ...p, clip: 'nap' }); f.pose?.({ ...p, clip: 'up' }); rays.rotation.z = p.t * (PI / 5); clouds.forEach(({ g, x }, i) => (g.position.x = x + sin(p.a + i) * 0.06)); } };
} });

const home = sheet({ name: 'zuhause', standalone: true, scale: 24, canvas: 112, pitch: 16, centerY: 1.1, clips: { idle: { frames: 6, fps: 4 } }, outline: 'none', light: [-0.4, 0.75, 0.55], build(k) {
  const root = k.group(), m = k.mat(['#c98f4a', '#eabf62', '#ffe395', '#fff2c4', '#ffffff']), cr = k.mat('#e9bd68'), st = k.mat('#fff0b0', { flat: true, glow: 1, soft: true }), rnd = seeded(12);
  root.add(k.sdf(S.cut(S.cut(S.ball(0, -2.6, 0, 2.62), S.ball(-1.15, -0.25, 1.1, 0.42), 0.08), S.ball(1.3, -0.45, 1.0, 0.33), 0.08), (x, y, z) => (Math.hypot(x + 1.15, y + 0.25, z - 1.1) < 0.47 || Math.hypot(x - 1.3, y + 0.45, z - 1) < 0.38 ? cr : m), [[-2.75, -5.3, -2.75], [2.75, 0.15, 2.75]], 0.09));
  const c = calf(k), b = k.group([0, 0.12, 0.3], c.root); b.scale.setScalar(1.35); b.position.x = 0.62; root.add(b); const mm = mama(k), mb = k.group([-0.62, 0.1, -0.15], mm.root); mb.scale.setScalar(1.3); mb.rotation.y = 0.25; root.add(mb);
  const stars = Array.from({ length: 14 }, (_, i) => { const s = k.cookie(star(4, 0.13, 0.045), 0.04, st, [rnd() * 4.4 - 2.2, 0.7 + rnd() * 2.3, -3]); if (Math.hypot(s.position.x, s.position.y - 1) < 0.95) s.position.x += s.position.x > 0 ? 1 : -1; root.add(s); return { s, i }; });
  return { root, pose(p) { c.pose?.({ ...p, clip: 'sleep' }); mm.pose?.({ ...p, clip: 'sleep' }); stars.forEach(({ s, i }) => s.scale.setScalar(0.65 + 0.45 * sin(p.a + i * 1.7))); } };
} });

/** The calf in the wardrobe, bare first, then with every hat. */
const wardrobe = sheet({ name: 'garderobe', standalone: true, scale: 33, canvas: [56, 60], pitch: 20, centerY: 0.62, clips: { idle: { frames: HATS.length + 1, fps: 1 } }, build(k) {
  const c = calf(k), all = HATS.map((h) => WEAR[h.id](k)); c.head.add(...all);
  return { root: c.root, pose({ frame }) { c.pose?.({ clip: 'idle', a: 0, t: 0, frame: 0 } as Parameters<NonNullable<typeof c.pose>>[0]); all.forEach((o, i) => (o.visible = i === frame - 1)); } };
} });

/** Pictures for the shelf of the moon garden. */
const shelf = sheet({ name: 'moebel', standalone: true, scale: 30, canvas: 60, pitch: 32, centerY: 0.85, clips: { idle: { frames: ITEMS.length, fps: 1 } }, build(k) {
  const all = ITEMS.map((i) => { const r = FURNITURE[i.id](k); r.pose?.({ clip: 'idle', a: 0.6, t: 0.1, frame: 0, yaw: 0 }); return k.group([0, 0, 0], r.root); }); all[ITEMS.findIndex((i) => i.id === 'ballon')].scale.setScalar(0.9);
  return { root: k.group([0, 0, 0], ...all), pose: ({ frame }) => all.forEach((o, i) => (o.visible = i === frame)) };
} });
/** Mama's portrait on her letters. */
const portrait = sheet({ name: 'mama-bild', standalone: true, scale: 40, canvas: 80, pitch: 14, centerY: 0.92, clips: { idle: CALF_CLIPS.idle }, build: mama });

/** Pictures for the workshop, one for each brick. */
const bricks = sheet({ name: 'bausteine', standalone: true, scale: 22, canvas: 40, pitch: 45, centerY: 0.55, clips: { idle: { frames: BRICKS.length, fps: 1 } }, build(k) {
  const tile = (c: string, d: string) => k.sdf(S.box(0, 0.4, 0, 0.62, 0.1, 0.62, 0.06), (_x, y) => (y > 0.46 ? k.mat(c) : k.mat(d)), [[-0.8, 0.2, -0.8], [0.8, 0.7, 0.8]]);
  const all = BRICKS.map((b) => {
    if (b.ch === '.') return tile('#8fd06a', '#9c6650'); if (b.ch === '~') return tile('#62bfe6', '#3f86b8');
    if (b.ch === ' ') { const m = k.mat('#ff8f8f', { flat: true }), g = k.group([0, 0.55, 0], k.box(1.1, 0.2, 0.2, m), k.box(0.2, 0.2, 1.1, m)); g.rotation.y = PI / 4; return g; }
    const [name, clip] = b.look, r = by(name).build(k); r.pose?.({ clip, a: 0, t: 0, frame: 0, yaw: 0 }); const g = k.group([0, 0, 0], r.root); if (b.big) g.scale.setScalar(b.big); return g;
  });
  return { root: k.group([0, 0, 0], ...all), pose: ({ frame }) => all.forEach((o, i) => (o.visible = i === frame)) };
} });

/** Clouds for the map. */
const puffs = sheet({ name: 'wolken', standalone: true, scale: 24, canvas: [84, 48], pitch: 20, centerY: 0, contrast: 0.7, outline: 'none', clips: { idle: { frames: 2, fps: 1 } }, build(k) {
  const m = k.mat(['#c3cdf2', '#dbe2fb', '#f6f8ff', '#ffffff', '#ffffff'], { soft: true }), all = [1, 4].map((q) => k.sdf(S.melt(0.15, ...Array.from({ length: 6 }, (_, i) => S.ball((i - 2.5) * (q > 1 ? 0.36 : 0.44), sin(i * 2.1 + q) * 0.12, 0, 0.24 + 0.18 * sin((i / 5) * PI)))), m, [[-1.7, -0.7, -0.7], [1.7, 0.8, 0.7]], 0.06));
  return { root: k.group([0, 0, 0], ...all), pose: ({ frame }) => all.forEach((o, i) => (o.visible = i === frame)) };
} });

export default [puffs, islands, distant, shelf, portrait, bricks, wardrobe, iconSheet, phases, sun, cover, home];
