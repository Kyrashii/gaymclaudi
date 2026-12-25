import { S, THREE, seeded, sheet, star, type Kit, type Mat, type Rig, type SheetDef } from '@sprites';
import { ICONS } from '../ui/icons';
import { SKINS } from '../ui/skins';
import { kettle } from './pfiffikus.sprite';

const { sin, cos, PI, abs, max } = Math;
const FIRE = ['#e8622c', '#ff8f3a', '#ffb84f', '#ffe08a', '#fff6cf'];
const thing = (name: string, frames: number, fps: number, build: (k: Kit) => Rig, o: Partial<SheetDef> = {}) => sheet({ name, scale: 16, canvas: 64, pitch: 8, centerY: 0.6, clips: { idle: { frames, fps } }, build, ...o });
/** Exactly one tile: the outline adds the last pixel on each side. */
const tile = (name: string, build: (k: Kit) => THREE.Object3D, o: Partial<SheetDef> = {}) => sheet({ name, scale: 16, canvas: 28, pitch: 0, centerY: 0, contrast: 0.9, build: (k) => ({ root: build(k) }), ...o });

/** Tea-light stove: the save point. */
const lamp = (on: boolean) => thing(on ? 'stoevchen-an' : 'stoevchen-aus', on ? 6 : 1, 9, (k) => {
  const brass = k.mat('#d79a4a'), clay = k.mat('#5d8f9e'), light = k.mat('#8cc0c4'), wax = k.mat('#fff1dc'), wick = k.mat('#4a3150'), fire = k.mat(FIRE, { glow: 1, weight: 1.6, soft: true });
  const g = k.group([0, 0, 0], k.tube(0.42, 0.46, 0.12, clay, [0, 0, 0]), k.torus(0.42, 0.055, brass, [0, 0.98, 0]), k.tube(0.2, 0.2, 0.18, wax, [0, 0.12, 0]), k.tube(0.02, 0.02, 0.1, wick, [0, 0.3, 0], 9));
  (g.children[1] as THREE.Object3D).rotation.x = PI / 2;
  for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2 + 0.6; g.add(k.sdf(S.limb([cos(a) * 0.42, 0.1, sin(a) * 0.42], [cos(a) * 0.42, 0.96, sin(a) * 0.42], 0.07), light, [[-0.6, 0, -0.6], [0.6, 1.1, 0.6]], 0.045)); }
  const f = k.sdf(S.melt(0.05, S.ball(0, 0.1, 0, 0.13), S.limb([0, 0.12, 0], [0, 0.4, 0], 0.1, 0.01)), fire, [[-0.3, -0.1, -0.3], [0.3, 0.5, 0.3]], 0.03, [0, 0.36, 0]); if (on) g.add(f);
  return { root: g, pose: ({ a }) => { f.scale.set(1 + sin(a * 2) * 0.12, 1 + sin(a) * 0.2, 1); f.rotation.z = sin(a + 1) * 0.2; } };
});

/** The big cup at the end of a level. */
const cup = thing('tasse-ziel', 6, 8, (k) => {
  const china = k.mat('#fff4e6'), blue = k.mat('#5b8fd8', { weight: 1.3 }), gold = k.mat('#ffc95a', { weight: 1.3 }), tea = k.mat(['#a4472a', '#c9683a', '#e88f4c', '#ffb86b', '#ffe0a0'], { glow: 0.6 });
  const g = k.group([0, 0, 0], k.lathe([[0.3, 0], [0.75, 0.05], [1.02, 0.16], [1.04, 0.2]], (x, _y, z) => (Math.hypot(x, z) > 0.94 ? gold : china)));
  g.add(k.lathe([[0.36, 0.12], [0.42, 0.18], [0.7, 0.42], [0.82, 0.8], [0.84, 1.12], [0.8, 1.13], [0.76, 0.98]], (x, y, z) => { const a = Math.atan2(x, z), q = ((a / (PI / 4)) % 1 + 1) % 1 - 0.5; return y > 1.06 ? gold : Math.hypot(q * 0.55, y - 0.72) < 0.17 && Math.hypot(q * 0.55, y - 0.72) > 0.06 ? blue : china; }), k.tube(0.76, 0.76, 0.03, tea, [0, 0.98, 0]));
  const h = k.torus(0.25, 0.07, china, [0.95, 0.68, 0]); g.add(h);
  return { root: g, pose: ({ a }) => { g.rotation.z = sin(a) * 0.012; } };
}, { scale: 17, pitch: 14, canvas: 72 });

const sugar = thing('zucker', 8, 9, (k) => { const m = k.mat(['#b9a8d8', '#dcd0f2', '#fff7f2', '#ffffff', '#ffffff'], { glow: 0.35 }), g = k.group([0, 0.3, 0], k.sdf(S.box(0, 0, 0, 0.23, 0.23, 0.23, 0.05), m, [[-0.35, -0.35, -0.35], [0.35, 0.35, 0.35]], 0.03)); g.rotation.x = 0.35; return { root: k.group([0, 0, 0], g), pose: ({ t }) => { g.rotation.y = (t * PI) / 2; } }; }, { canvas: 28, pitch: 22, centerY: 0.3 });
const spoonShape = (k: Kit, m: Mat) => k.group([0, 0, 0], k.ball(0.24, m, [0, 0.42, 0], [0.85, 1.15, 0.35]), k.ball(0.15, m, [0, 0.44, 0.07], [0.8, 1.1, 0.2]), k.sdf(S.limb([0, 0.2, 0], [0, -0.44, 0], 0.05, 0.075), m, [[-0.2, -0.6, -0.2], [0.2, 0.3, 0.2]], 0.03), k.ball(0.11, m, [0, -0.5, 0], [1.2, 0.9, 0.7]));
const spoon = thing('loeffel', 10, 11, (k) => { const m = k.mat(['#b8632b', '#e79a35', '#ffc83d', '#ffe787', '#fffbe0'], { glow: 0.5 }), g = k.group([0, 0.62, 0], spoonShape(k, m)); g.rotation.z = 0.35; const r = k.group([0, 0, 0], g); return { root: r, pose: ({ t, a }) => { r.rotation.y = t * PI * 2; g.position.y = 0.62 + sin(a) * 0.03; } }; }, { canvas: 36, scale: 17, dirs: [0] });
const key = thing('zange', 6, 8, (k) => { const m = k.mat(['#6d7fae', '#a3b6dc', '#dfe9fb', '#ffffff', '#ffffff'], { glow: 0.4 }), h = k.mat('#ff8fb0', { glow: 0.3, weight: 1.4 }), g = k.group([0, 0.5, 0], k.torus(0.17, 0.06, h, [0, 0.28, 0]), k.sdf(S.melt(0.03, S.limb([0, 0.12, 0], [0, -0.4, 0], 0.06), S.limb([0, -0.38, 0], [0.2, -0.38, 0], 0.055), S.limb([0, -0.2, 0], [0.15, -0.2, 0], 0.055)), m, [[-0.2, -0.6, -0.2], [0.4, 0.3, 0.2]], 0.03)); return { root: k.group([0, 0, 0], g), pose: ({ a }) => { g.rotation.z = sin(a) * 0.2 + 0.2; g.position.y = 0.5 + cos(a) * 0.04; } }; }, { canvas: 32 });

const spring = sheet({ name: 'feder', scale: 16, canvas: 40, pitch: 14, centerY: 0.4, clips: { idle: { frames: 1, fps: 1 }, boing: { frames: 5, fps: 18, loop: false } }, build(k) {
  const cap = k.mat('#ef5d78'), spot = k.mat('#fff1e6', { weight: 1.4 }), stem = k.mat('#ffe9cf'), jam = k.mat('#ffd05a');
  const g = k.group([0, 0, 0], k.tube(0.26, 0.2, 0.32, stem, [0, 0, 0]), k.torus(0.3, 0.07, jam, [0, 0.3, 0])); g.children[1].rotation.x = PI / 2;
  const c = k.group([0, 0.28, 0], k.lathe([[0.46, 0], [0.62, 0.06], [0.58, 0.24], [0.34, 0.42], [0.01, 0.48]], (x, y, z) => { for (const [a, h] of [[0.1, 0.22], [-1, 0.2], [1.2, 0.18], [0.5, 0.4], [-0.5, 0.38]]) if (Math.hypot((Math.atan2(x, z) - a) * 0.42, y - h) < 0.095) return spot; return cap; })); g.add(c);
  return { root: g, pose: ({ clip, frame }) => { const q = clip === 'boing' ? [0.5, 1.35, 0.8, 1.12, 1][frame] : 1; g.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q)); } };
} });

const sign = thing('schild', 1, 1, (k) => { const w = k.mat('#b9774a'), l = k.mat('#ffe3b0'), d = k.mat('#7b4a3f', { weight: 1.6 }); return { root: k.group([0, 0, 0], k.tube(0.08, 0.07, 0.6, w, [0, 0, -0.05], 10), k.sdf(S.box(0, 0.86, 0, 0.48, 0.34, 0.08, 0.1), (x, y) => (abs(x) > 0.38 || abs(y - 0.86) > 0.25 ? w : l), [[-0.6, 0.4, -0.2], [0.6, 1.3, 0.2]], 0.035), k.box(0.44, 0.06, 0.05, d, [0, 0.95, 0.09]), k.box(0.32, 0.06, 0.05, d, [-0.06, 0.8, 0.09])) }; }, { canvas: 36, centerY: 0.6 });

const slab = (k: Kit, m: Mat, dot: Mat, w: number, h: number) => { const g = k.group([0, 0, 0], k.sdf(S.box(0, 0, 0, w / 2, h / 2, 0.35, 0.12), m, [[-w / 2 - 0.1, -h / 2 - 0.1, -0.45], [w / 2 + 0.1, h / 2 + 0.1, 0.45]], 0.04)); for (let x = -w / 2 + 0.22; x < w / 2 - 0.1; x += 0.3) g.add(k.ball(0.045, dot, [x, 0, 0.35])); return g; };
/** Biscuit that carries the hero: 40 x 10 pixels, y = 0 is where feet stand. */
const mover = sheet({ name: 'keksflug', scale: 16, canvas: [56, 32], pitch: 0, centerY: 0, build(k) { const g = slab(k, k.mat('#eab567'), k.mat('#a9683b', { weight: 2 }), 2.38, 0.55), icing = k.mat('#ff9fbd'); g.add(k.sdf(S.melt(0.08, S.box(0, 0.2, 0, 1.12, 0.11, 0.37, 0.1), ...[-0.9, -0.55, -0.15, 0.3, 0.7, 0.95].map((x, i) => S.ball(x, 0.08 - (i % 2) * 0.05, 0.3, 0.12))), icing, [[-1.3, -0.2, -0.5], [1.3, 0.4, 0.5]], 0.04)); g.position.y = -0.3; return { root: k.group([0, 0, 0], g) }; } });

const biscuit = tile('keks', (k) => { const m = k.mat('#dfa45a'), d = k.mat('#96582f', { weight: 1.8 }), g = k.group([0, 0, 0], k.sdf(S.box(0, 0, 0, 0.44, 0.44, 0.3, 0.1), m, [[-0.55, -0.55, -0.4], [0.55, 0.55, 0.4]], 0.035)); for (const [x, y] of [[-0.2, 0.2], [0.2, 0.2], [0, 0], [-0.2, -0.2], [0.2, -0.2]]) g.add(k.ball(0.06, d, [x, y, 0.29])); return g; });
const wafer = tile('waffel', (k) => { const m = k.mat('#f0c47e'), d = k.mat('#c98645', { weight: 1.2 }), g = k.group([0, 0.17, 0], k.box(0.88, 0.5, 0.4, m)); for (const x of [-0.3, 0, 0.3]) g.add(k.box(0.06, 0.52, 0.05, d, [x, 0, 0.2])); for (const y of [-0.1, 0.12]) g.add(k.box(0.88, 0.05, 0.05, d, [0, y, 0.2])); return g; });
const lock = tile('schloss', (k) => { const m = k.mat('#6d8fd0'), l = k.mat('#ffd05a', { weight: 1.5 }), d = k.mat('#2b1d33', { flat: true, weight: 2 }); return k.group([0, 0, 0], k.sdf(S.box(0, 0, 0, 0.44, 0.44, 0.3, 0.06), (x, y) => (abs(x) > 0.34 || abs(y) > 0.34 ? l : m), [[-0.55, -0.55, -0.4], [0.55, 0.55, 0.4]], 0.035), k.ball(0.13, l, [0, 0.02, 0.3]), k.ball(0.06, d, [0, 0.04, 0.42]), k.box(0.05, 0.14, 0.05, d, [0, -0.04, 0.42])); });
const beats = ([['salz', '#6fb6e8', '#eaf7ff'], ['pfeffer-block', '#ef7f9a', '#ffe9ef']] as const).flatMap(([n, c, d]) => [
  tile(n, (k) => { const m = k.mat(c, { glow: 0.2 }), w = k.mat(d, { weight: 1.5 }), g = k.group([0, 0, 0], k.sdf(S.box(0, 0, 0, 0.44, 0.44, 0.3, 0.12), m, [[-0.55, -0.55, -0.4], [0.55, 0.55, 0.4]], 0.035)); if (n === 'salz') g.add(k.cookie(star(4, 0.24, 0.1), 0.05, w, [0, 0, 0.3])); else g.add(k.ball(0.17, w, [0, 0, 0.27], [1, 1, 0.4])); return g; }),
  tile(`${n}-aus`, (k) => { const m = k.mat(c, { flat: true, weight: 1.5 }), g = k.group(); for (const [x, y] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) g.add(k.box(0.22, 0.07, 0.05, m, [x * 0.82, y * 1.02, 0]), k.box(0.07, 0.22, 0.05, m, [x * 1.02, y * 0.82, 0])); return g; }, { outline: 'none' }),
]);
const planks = ([['wiese', '#d99a58', '#fff1dc'], ['honig', '#b8703c', '#ffbf3f'], ['eis', '#a9c8ea', '#ffffff'], ['kakao', '#8a4f3f', '#ffd9a8'], ['sahne', '#e59ab8', '#fff8f2']] as const).map(([n, c, t]) => tile(`steg-${n}`, (k) => { const m = k.mat(c), w = k.mat(t); return k.group([0, 0.29, 0], k.box(1.1, 0.2, 0.4, m, [0, 0, 0]), k.box(1.1, 0.1, 0.44, w, [0, 0.12, 0])); }));
/** Spikes point up; the game turns them. */
const spikes = ([['wiese', '#e9eef8', '#a8b3cf'], ['honig', '#8a5a3c', '#c98a4a'], ['eis', '#cfeaff', '#7fb4e4'], ['kakao', '#ffcf9a', '#b0563c'], ['sahne', '#ffffff', '#ff6f96']] as const).map(([n, c, d], i) => tile(`stachel-${n}`, (k) => {
  const m = k.mat(c), b = k.mat(d), g = k.group([0, -0.5, 0]);
  if (i === 0) { for (const x of [-0.3, -0.1, 0.1, 0.3]) g.add(k.tube(0.07, 0.03, 0.66, m, [x, 0.12, 0], 9)); g.add(k.box(0.84, 0.16, 0.2, b, [0, 0.12, 0])); }
  else for (const [x, h, r] of [[-0.29, 0.62, 0.1], [0, 0.82, 0], [0.29, 0.58, -0.1]]) { const s = k.tube(0.19, 0.01, h, (_x, y) => (y < h * 0.3 ? b : m), [x, 0, 0], i === 1 ? 12 : 6); s.rotation.z = r; g.add(s); }
  return g;
}));
/** Piping bag that shoots the kettle; points up, the game turns it. */
const bag = sheet({ name: 'spritztuete', scale: 16, canvas: 52, pitch: 0, centerY: 0, clips: { idle: { frames: 1, fps: 1 }, voll: { frames: 2, fps: 12 } }, build(k) {
  const a = k.mat('#ff9dbb'), b = k.mat('#fff3ee'), gold = k.mat('#ffc95a', { weight: 1.3 }), tie = k.mat('#e8506f', { weight: 1.4 }), dark = k.mat('#7a3f5a', { flat: true });
  const g = k.group([0, 0, 0], k.lathe([[0.12, -0.95], [0.5, -0.8], [0.62, -0.45], [0.58, -0.1], [0.36, 0.42]], (x, _y, z) => (sin(Math.atan2(z, x) * 6) > 0 ? a : b), [0, 0, 0], 48), k.torus(0.2, 0.08, tie, [0, -0.92, 0]), k.lathe([[0.4, 0.36], [0.4, 0.48], [0.3, 0.56], [0.26, 0.86], [0.3, 0.92], [0.22, 0.92]], gold), k.tube(0.2, 0.2, 0.02, dark, [0, 0.9, 0]));
  g.children[1].rotation.x = PI / 2;
  return { root: g, pose: ({ clip, frame }) => { const q = clip === 'voll' ? (frame ? 1.16 : 1.08) : 1; g.scale.set(q, clip === 'voll' ? 0.9 : 1, q); } };
} });
const belt = sheet({ name: 'band', scale: 16, canvas: 28, pitch: 0, centerY: 0, outline: 'none', clips: { idle: { frames: 4, fps: 12 } }, build(k) { const m = k.mat('#5a4a6a'), y = k.mat('#ffc95a', { flat: true, weight: 1.5 }), d = k.mat('#3b2f4a'), g = k.group([0, 0, 0], k.box(1, 1, 0.3, (_x, yy) => (yy > 0.28 ? m : d), [0, 0, 0])); const a = [0, 1, 2].map(() => { const c = k.group([0, 0.33, 0.2]); for (const s of [-1, 1]) { const b = k.box(0.18, 0.06, 0.05, y, [-0.03, s * 0.05, 0]); b.rotation.z = -s * 0.7; c.add(b); } g.add(c); return c; }); return { root: g, pose: ({ t }) => a.forEach((c, i) => { c.position.x = -0.62 + i * 0.5 + t * 0.5; c.visible = abs(c.position.x) < 0.42; }) }; } });
const vent = thing('duese', 1, 1, (k) => { const s = k.mat('#b9c3dc'), d = k.mat('#6d7596'); return { root: k.group([0, 0, 0], k.lathe([[0.44, 0], [0.46, 0.08], [0.34, 0.14], [0.32, 0.24], [0.38, 0.28], [0.26, 0.3]], (_x, y) => (y > 0.22 ? d : s))) }; }, { canvas: 28, centerY: 0.2 });

const shot = (name: string, build: (k: Kit) => THREE.Object3D, spin = true, o: Partial<SheetDef> = {}) => sheet({ name, scale: 15, canvas: 36, pitch: 0, centerY: 0, clips: { idle: { frames: spin ? 6 : 1, fps: 12 } }, build: (k) => { const g = build(k); return { root: k.group([0, 0, 0], g), pose: ({ a }) => { if (spin) g.rotation.z = -a; } }; }, ...o });
const shots = [
  shot('s-pfeffer', (k) => k.ball(0.24, k.mat('#55405e'), [0, 0, 0], [1, 0.85, 1])),
  shot('s-toast', (k) => { const c = k.mat('#a5602f'), s = k.mat('#eebf78'), p: [number, number][] = [[-0.4, -0.45], [0.4, -0.45], [0.42, 0.2], [0.3, 0.45], [-0.3, 0.45], [-0.42, 0.2]]; return k.group([0, 0, 0], k.cookie(p, 0.16, c), k.cookie(p.map(([x, y]) => [x * 0.75, y * 0.75]), 0.22, s, [0, 0, 0], 0.01)); }),
  shot('s-honig', (k) => k.ball(0.36, k.mat('#ffb02e', { glow: 0.4 }), [0, 0, 0], [1, 1.1, 1]), false),
  shot('s-stachel', (k) => { const c = k.tube(0.13, 0.01, 0.8, k.mat('#5b3a5a', { glow: 0.2 }), [0, -0.4, 0], 9); return c; }, false, { clips: { idle: { frames: 1, fps: 1 } } }),
  shot('s-schnee', (k) => k.sdf(S.melt(0.05, S.ball(0, 0, 0, 0.38), S.ball(0.25, 0.2, 0.1, 0.18), S.ball(-0.2, -0.25, 0.1, 0.18)), k.mat('#eef7ff', { glow: 0.2 }), [[-0.6, -0.6, -0.6], [0.6, 0.6, 0.6]])),
  shot('s-bohne', (k) => { const b = k.mat('#7b4630'), d = k.mat('#3f2228', { weight: 1.6 }); return k.group([0, 0, 0], k.ball(0.32, b, [0, 0, 0], [0.8, 1.1, 0.8]), k.box(0.06, 0.62, 0.05, d, [0, 0, 0.25])); }),
  shot('s-blitz', (k) => k.cookie([[-0.05, 0.5], [0.22, 0.5], [0.08, 0.12], [0.26, 0.12], [-0.1, -0.52], [0, -0.05], [-0.2, -0.05]], 0.12, k.mat(['#e8a020', '#ffc83d', '#ffe27a', '#fff3b8', '#ffffff'], { glow: 1 })), false, { clips: { idle: { frames: 1, fps: 1 } } }),
  shot('s-makro', (k) => { const m = k.mat('#c9a8f0'), c = k.mat('#fff4e4'); return k.group([0, 0, 0], k.ball(0.4, m, [0, 0.14, 0], [1, 0.5, 1]), k.tube(0.35, 0.35, 0.12, c, [0, -0.06, 0]), k.ball(0.4, m, [0, -0.14, 0], [1, 0.5, 1])); }),
  shot('s-kirsche', (k) => { const s = k.tube(0.03, 0.03, 0.4, k.mat('#6f9f55'), [0, 0.3, 0], 8); s.rotation.z = -0.4; return k.group([0, 0, 0], k.ball(0.36, k.mat('#e8304f')), k.ball(0.08, k.mat('#ffd2da', { flat: true }), [-0.13, 0.14, 0.3]), s); }, false),
  shot('s-tasse', (k) => { const c = k.mat('#fff4e6'), b = k.mat('#7b4630'); return k.group([0, 0, 0], k.lathe([[0.18, -0.3], [0.3, -0.1], [0.36, 0.25], [0.32, 0.25]], c), k.tube(0.32, 0.32, 0.03, b, [0, 0.18, 0]), k.torus(0.14, 0.05, c, [0.4, 0, 0])); }),
];
const wave = sheet({ name: 's-welle', scale: 15, canvas: 32, pitch: 6, centerY: 0.4, clips: { idle: { frames: 4, fps: 14 } }, build(k) { const m = k.mat('#f0cf96', { glow: 0.2 }), c = k.mat('#c98645'), g = k.group(), b = [0, 1, 2, 3, 4].map((i) => { const o = k.ball(0.2 - i * 0.015, i % 2 ? c : m); g.add(o); return o; }); return { root: g, pose: ({ a }) => b.forEach((o, i) => o.position.set(-0.36 + i * 0.18, 0.18 + max(0, sin(a + i * 1.3)) * 0.55, 0.1 * (i % 2))) }; } });

const twister = sheet({ name: 's-wirbel', scale: 16, canvas: 48, pitch: 4, centerY: 0.7, clips: { idle: { frames: 6, fps: 16 } }, build(k) { const a = k.mat('#fff8f4', { glow: 0.25 }), b = k.mat('#ffc2d6', { glow: 0.2 }), g = k.group(), rings = [0, 1, 2, 3, 4, 5].map((i) => { const o = k.torus(0.13 + i * 0.09, 0.085, i % 2 ? b : a, [0, 0.12 + i * 0.25, 0]); o.rotation.x = PI / 2; g.add(o); return o; }); return { root: g, pose: ({ a: t }) => rings.forEach((o, i) => { o.position.x = sin(t + i * 0.9) * 0.05 * (i + 1); o.rotation.y = sin(t + i) * 0.2; }) }; } });

const heart = (k: Kit, m: Mat, s: number) => { const g = k.group([0, 0, 0], k.sdf(S.melt(0.08, S.limb([0, -0.42, 0], [0.24, 0.12, 0], 0.09, 0.27), S.limb([0, -0.42, 0], [-0.24, 0.12, 0], 0.09, 0.27)), m, [[-0.7, -0.65, -0.4], [0.7, 0.6, 0.4]])); g.scale.setScalar(s); return g; };
const hud = [
  tile('h-herz', (k) => heart(k, k.mat('#ff5f78', { glow: 0.5 }), 0.75)), tile('h-herz-leer', (k) => heart(k, k.mat('#5a4a72'), 0.75)),
  tile('h-lappen', (k) => { const g = potholder(k); g.scale.setScalar(0.95); return g; }), tile('h-loeffel', (k) => { const g = spoonShape(k, k.mat(['#b8632b', '#e79a35', '#ffc83d', '#ffe787', '#fffbe0'])); g.rotation.z = -0.7; g.scale.setScalar(0.85); return g; }), tile('h-loeffel-leer', (k) => { const g = spoonShape(k, k.mat('#5a4a72')); g.rotation.z = -0.7; g.scale.setScalar(0.85); return g; }),
];

function potholder(k: Kit) { const a = k.mat('#e8504f'), b = k.mat('#fff1dc'); const g = k.group([0, 0, 0], k.sdf(S.box(0, 0, 0, 0.42, 0.42, 0.08, 0.1), (x, y) => ((Math.floor(x * 4.8 + 9) + Math.floor(y * 4.8 + 9)) % 2 ? a : b), [[-0.6, -0.6, -0.3], [0.6, 0.6, 0.3]]), k.torus(0.1, 0.035, a, [0.42, 0.42, 0])); g.rotation.z = 0.12; return g; }

/* one strip of icons for the menus */
const leafy = (k: Kit, c: string, make: (g: THREE.Group, m: Mat) => void) => { const g = k.group(), paper = k.mat('#fff1dc'), cord = k.mat('#e0cdb4', { weight: 1.5 }), m = k.mat(c, { weight: 1.3 }); g.add(k.sdf(S.box(0, -0.18, 0, 0.62, 0.62, 0.14, 0.12), paper, [[-0.8, -1, -0.3], [0.8, 0.6, 0.3]]), k.sdf(S.limb([0, 0.42, 0], [0.2, 0.86, 0], 0.035), cord, [[-0.2, 0.2, -0.2], [0.4, 1, 0.2]], 0.03), k.box(0.28, 0.24, 0.05, m, [0.24, 0.86, 0])); const art = k.group([0, -0.2, 0.2]); make(art, m); g.add(art); return g; };
const icons = sheet({
  name: 'icons', standalone: true, scale: 14, canvas: 32, pitch: 6, centerY: 0, clips: { idle: { frames: ICONS.length, fps: 1 } },
  build(k) {
    const gold = k.mat(['#b8632b', '#e79a35', '#ffc83d', '#ffe787', '#fffbe0']), grey = k.mat('#7a6a96'), white = k.mat('#fff7f2'), pink = k.mat('#ff7f9e'), green = k.mat('#6fb35c'), dark = k.mat('#4a3150', { weight: 1.4 });
    const make: Record<(typeof ICONS)[number], () => THREE.Object3D> = {
      zucker: () => { const g = k.group([0, 0, 0], k.sdf(S.box(0, 0, 0, 0.55, 0.55, 0.55, 0.1), white, [[-0.8, -0.8, -0.8], [0.8, 0.8, 0.8]])); g.rotation.set(0.5, 0.7, 0); return g; },
      loeffel: () => { const g = spoonShape(k, gold); g.rotation.z = -0.6; g.scale.setScalar(1.5); return g; },
      'loeffel-leer': () => { const g = spoonShape(k, grey); g.rotation.z = -0.6; g.scale.setScalar(1.5); return g; },
      gast: () => { const g = k.group([0, 0, 0], k.sdf(S.egg(0, 0, 0, 0.62, 0.74, 0.5), white, [[-0.9, -1, -0.8], [0.9, 1, 0.8]]), k.ball(0.11, dark, [-0.22, 0.06, 0.48], [0.9, 1.4, 0.5]), k.ball(0.11, dark, [0.22, 0.06, 0.48], [0.9, 1.4, 0.5]), k.ball(0.1, pink, [-0.4, -0.14, 0.4], [1.2, 0.8, 0.5]), k.ball(0.1, pink, [0.4, -0.14, 0.4], [1.2, 0.8, 0.5])); g.rotation.z = -0.1; return g; },
      'gast-leer': () => { const g = k.group([0, 0, 0], k.sdf(S.egg(0, 0, 0, 0.62, 0.74, 0.5), grey, [[-0.9, -1, -0.8], [0.9, 1, 0.8]]), k.box(0.2, 0.07, 0.06, dark, [-0.22, 0.04, 0.5]), k.box(0.2, 0.07, 0.06, dark, [0.22, 0.04, 0.5])); g.rotation.z = -0.1; return g; },
      uhr: () => { const g = k.group([0, 0, 0], k.sdf(S.box(0, 0, 0, 0.7, 0.7, 0.2, 0.2), pink, [[-1, -1, -0.4], [1, 1, 0.4]]), k.tube(0.55, 0.55, 0.05, white)); g.children[1].rotation.x = PI / 2; g.children[1].position.z = 0.18; g.add(k.box(0.09, 0.42, 0.06, dark, [0, 0.15, 0.27]), k.box(0.3, 0.09, 0.06, dark, [0.12, 0, 0.27])); return g; },
      'uhr-leer': () => { const g = k.group([0, 0, 0], k.sdf(S.box(0, 0, 0, 0.7, 0.7, 0.2, 0.2), grey, [[-1, -1, -0.4], [1, 1, 0.4]])); g.add(k.box(0.09, 0.42, 0.06, dark, [0, 0.15, 0.27]), k.box(0.3, 0.09, 0.06, dark, [0.12, 0, 0.27])); return g; },
      schloss: () => k.group([0, -0.1, 0], k.sdf(S.box(0, -0.2, 0, 0.58, 0.46, 0.25, 0.15), gold, [[-0.8, -0.9, -0.5], [0.8, 0.5, 0.5]]), k.torus(0.34, 0.1, grey, [0, 0.3, 0]), k.ball(0.13, dark, [0, -0.15, 0.26])),
      herz: () => heart(k, k.mat('#ff5f78'), 1.35),
      dampf: () => k.sdf(S.melt(0.15, S.ball(-0.35, -0.2, 0, 0.38), S.ball(0.35, -0.2, 0, 0.36), S.ball(0, 0.2, 0, 0.46), S.ball(0.6, 0.1, 0, 0.22)), white, [[-1, -1, -0.8], [1.1, 1, 0.8]]),
      hagebutte: () => leafy(k, '#e8504f', (g) => g.add(heart(k, k.mat('#e8504f'), 0.72))),
      honigbusch: () => leafy(k, '#ffb02e', (g) => { const m = k.mat('#ffb02e'); g.add(k.tube(0.36, 0.36, 0.12, m, [0, 0, 0], 6)); g.children[0].rotation.x = PI / 2; }),
      lavendel: () => leafy(k, '#a87fe0', (g) => { const m = k.mat('#a87fe0', { weight: 1.4 }); g.add(k.tube(0.03, 0.03, 0.8, green, [0, -0.42, 0], 9)); for (let i = 0; i < 7; i++) g.add(k.ball(0.11, m, [(i % 2 ? 1 : -1) * 0.1, -0.08 + i * 0.08, 0.05])); }),
      salbei: () => leafy(k, '#7fae7f', (g) => { for (const [x, r] of [[-0.18, 0.5], [0.18, -0.5]]) { const l = k.ball(0.32, green, [x, 0.02, 0], [0.55, 1.1, 0.2]); l.rotation.z = r; g.add(l); } }),
      ingwer: () => leafy(k, '#e0a050', (g) => g.add(k.sdf(S.melt(0.08, S.limb([-0.3, -0.1, 0], [0.3, 0.05, 0], 0.17), S.limb([0, 0, 0], [0.1, 0.32, 0], 0.13), S.limb([-0.15, -0.05, 0], [-0.25, -0.33, 0], 0.12)), k.mat('#e0a864'), [[-0.6, -0.6, -0.3], [0.6, 0.6, 0.3]]))),
      minze: () => leafy(k, '#4fc09a', (g) => { const m = k.mat('#4fc09a'); for (let i = 0; i < 4; i++) { const l = k.ball(0.26, m, [cos(i * PI / 2 + 0.8) * 0.2, sin(i * PI / 2 + 0.8) * 0.2, 0], [0.5, 1, 0.25]); l.rotation.z = i * PI / 2 - 0.77; g.add(l); } }),
      turm: () => { const g = k.group([0, -0.05, 0]), m = k.mat('#e0a864'), dark2 = k.mat('#8a4f3f', { weight: 1.3 }); g.add(k.sdf(S.box(0, -0.2, 0, 0.42, 0.72, 0.42, 0.1), (_x, y) => (abs(y - 0.02) < 0.05 || abs(y + 0.46) < 0.05 ? dark2 : m), [[-0.7, -1.1, -0.7], [0.7, 0.7, 0.7]]), k.sdf(S.box(0, 0.5, 0, 0.56, 0.14, 0.5, 0.08), pink, [[-0.8, 0.2, -0.8], [0.8, 0.8, 0.8]]), k.ball(0.15, dark, [0, -0.72, 0.4], [1, 1.5, 0.5]), k.ball(0.17, white, [0.12, 0.8, 0]), k.ball(0.12, white, [-0.1, 0.92, 0])); return g; },
      torte: () => { const g = k.group([0, -0.55, 0], k.tube(0.74, 0.74, 0.5, (_x, y) => (y > 0.3 ? white : pink)), k.tube(0.48, 0.48, 0.42, (_x, y) => (y > 0.26 ? white : k.mat('#e0a864')), [0, 0.5, 0]), k.ball(0.17, k.mat('#e8304f'), [0, 1.04, 0])); g.rotation.x = 0.25; return g; },
      zwieback: () => { const g = k.group([0, 0, 0], k.sdf(S.melt(0.1, S.box(0, -0.15, 0, 0.5, 0.55, 0.16, 0.14), S.box(0, 0.32, 0, 0.62, 0.24, 0.16, 0.16)), (_x, _y, z) => (z > 0.1 ? k.mat('#f5cf8a') : k.mat('#b96f3a')), [[-0.9, -1, -0.4], [0.9, 0.8, 0.4]]), heart(k, k.mat('#ff5f78'), 0.42)); g.children[1].position.z = 0.3; g.rotation.z = -0.15; return g; },
      eiswuerfel: () => { const g = k.group([0, 0, 0], k.sdf(S.box(0, 0, 0, 0.52, 0.52, 0.52, 0.12), k.mat(['#4f8fe0', '#7fc0f5', '#b5e6ff', '#e6f9ff', '#ffffff'], { glow: 0.3 }), [[-0.8, -0.8, -0.8], [0.8, 0.8, 0.8]])); g.rotation.set(0.5, 0.7, 0); return g; },
      topflappen: () => { const g = potholder(k); g.scale.setScalar(1.5); return g; },
      zuckerdose: () => k.group([0, -0.1, 0], k.sdf(S.egg(0, -0.15, 0, 0.62, 0.52, 0.55), (_x, y) => (abs(y + 0.15) < 0.1 ? pink : white), [[-0.9, -0.9, -0.8], [0.9, 0.6, 0.8]]), k.sdf(S.box(0, 0.36, 0, 0.42, 0.07, 0.42, 0.06), pink, [[-0.6, 0.2, -0.6], [0.6, 0.5, 0.6]]), k.box(0.26, 0.26, 0.26, white, [0.14, 0.58, 0]), k.box(0.24, 0.24, 0.24, white, [-0.16, 0.54, 0.1])),
    };
    const list = ICONS.map((n) => make[n]()), root = k.group([0, 0, 0], ...list);
    return { root, pose: ({ frame }) => list.forEach((o, i) => { o.visible = i === frame; }) };
  },
});

/** Compartment on the home page. */
const cover = sheet({
  name: 'cover', standalone: true, scale: 19, canvas: 128, pitch: 12, centerY: 2.0, clips: { idle: { frames: 8, fps: 8 } }, outline: 'none', light: [-0.45, 0.72, 0.52],
  build(k) {
    const root = k.group(), rnd = seeded(8), sky = ['#ffd9a8', '#ffc9b0', '#f7b6c0', '#a9cfe8', '#8fc4e8'].map((c) => k.mat(c, { flat: true, soft: true }));
    root.add(k.geo(new THREE.PlaneGeometry(20, 20, 60, 90), (_x, y) => sky[y < 1.2 ? 0 : y < 2 ? 1 : y < 2.8 ? 2 : y < 4 ? 3 : 4], [0, 1, -9]));
    const sun = k.mat('#fff3b8', { flat: true, soft: true, glow: 1 }), white = k.mat('#fff7ee', { soft: true }), bread = k.mat('#d9984f', { soft: true }), crust = k.mat('#a8653a', { soft: true });
    root.add(k.ball(0.75, sun, [-2.1, 2.6, -8], [1, 1, 0.2]));
    const clouds = [[1.9, 2.75, 1.1], [-0.5, 3.2, 0.7]].map(([x, y, s]) => { const c = k.sdf(S.melt(0.2, S.ball(-0.5, 0, 0, 0.35), S.ball(0, 0.18, 0, 0.45), S.ball(0.55, 0, 0, 0.36)), white, [[-1.1, -0.6, -0.7], [1.1, 0.9, 0.7]], 0.08, [x, y, -7]); c.scale.setScalar(s); root.add(c); return c; });
    for (const [x, r] of [[-2.6, 1.7], [2.9, 1.9], [0.3, 1.2]]) root.add(k.ball(r, (a, b) => (sin(a * 7 + b * 3) > 0.86 ? crust : bread), [x, 0.4, -5], [1.35, 0.95, 0.6]));
    const icing = k.mat('#8fd07f', { soft: true }), cake = k.mat('#e3b06a', { soft: true }), dark = k.mat('#c08546', { soft: true });
    root.add(k.sdf(S.melt(0.15, S.box(0, -1.3, 0, 5, 1.3, 1.4, 0.3)), (_x, y, z) => (y > -0.45 + sin(_x * 5) * 0.12 && z > -9 ? icing : sin(_x * 6) * sin(y * 7) > 0.7 ? dark : cake), [[-5.2, -2.8, -1.7], [5.2, 0.2, 1.7]], 0.1));
    const hero = kettle(k, SKINS[0]), box = k.group([-0.35, 0.02, 0.6], hero.root); box.scale.setScalar(2.1); box.rotation.y = 0.55; root.add(box);
    const c = cup.build(k); c.root.position.set(2.15, 0.0, -0.4); c.root.scale.setScalar(0.95); root.add(c.root);
    const egg = k.mat('#fffaf0'), yolk = k.mat('#ffc22e'), stem = k.mat('#5fa65a');
    for (const [x, z, h] of [[-2.5, 0.2, 0.9], [-1.95, -0.5, 1.3], [1.15, 1.0, 0.5]]) { root.add(k.tube(0.06, 0.05, h, stem, [x, 0, z], 9)); for (let i = 0; i < 6; i++) root.add(k.ball(0.17, egg, [x + cos(i * 1.05) * 0.24, h + sin(i * 1.05) * 0.24, z + 0.05], [1, 1, 0.4])); root.add(k.ball(0.17, yolk, [x, h, z + 0.12])); }
    const steamM = k.mat('#ffffff', { flat: true, soft: true }), steam = Array.from({ length: 6 }, () => { const m = k.ball(0.2, steamM); root.add(m); return m; });
    const cubes = Array.from({ length: 3 }, (_, i) => { const m = k.group([-1.15 + i * 0.75, 3.7 + sin(i * 1.6) * 0.3, 0.2], k.sdf(S.box(0, 0, 0, 0.17, 0.17, 0.17, 0.04), white, [[-0.3, -0.3, -0.3], [0.3, 0.3, 0.3]], 0.035)); m.rotation.x = 0.4; root.add(m); return m; });
    void rnd;
    return { root, pose: (p) => { hero.pose({ ...p, clip: 'idle' }); box.position.y = 0.02 + max(0, sin(p.a)) * 0.22; clouds.forEach((q, i) => { q.position.x = [1.9, -0.5][i] + sin(p.a) * 0.08; }); cubes.forEach((m, i) => { m.rotation.y = (p.t * PI) / 2 + i; m.position.y = 3.7 + sin(i * 1.6) * 0.3 + sin(p.a + i) * 0.07; }); steam.forEach((m, i) => { const u = (p.t + i / 6) % 1; m.position.set(1.25 + u * 0.7 + sin(u * 5 + i) * 0.1, 2.3 + u * 1.7, 0.7); m.scale.setScalar(max(0.01, sin(u * PI) * 0.2)); }); } };
  },
});

export default [lamp(true), lamp(false), cup, sugar, spoon, key, spring, sign, mover, biscuit, wafer, lock, ...beats, ...planks, ...spikes, belt, vent, ...shots, wave, twister, bag, ...hud, icons, cover];
