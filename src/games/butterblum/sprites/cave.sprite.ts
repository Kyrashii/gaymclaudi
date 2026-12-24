import { S, THREE, seeded, sheet, type Kit, type Mat, type Paint, type Pose, type SheetDef } from '@sprites';
import { eyes } from './animals.sprite';
import { GLOW, box, place, planks, snowOf } from './houses.sprite';

const { sin, cos, PI, abs, max } = Math;
type V = [number, number, number];
const ALL: SheetDef[][] = [];
/** Several looks of one thing, one per frame. */
const looks = (name: string, n: number, build: (k: Kit, i: number) => THREE.Object3D, o: { canvas?: number; centerY?: number } = {}) => ALL.push(place(name, (k) => { const all = Array.from({ length: n }, (_, i) => build(k, i)), root = k.group([0, 0, 0], ...all); return { root, pose: ({ frame }: Pose) => all.forEach((q, i) => (q.visible = i === frame)) }; }, { plain: true, frames: n, canvas: o.canvas ?? 48, centerY: o.centerY ?? 0.4 }));
const gem = (k: Kit, m: Mat, x: number, y: number, z: number, h: number, r: number, t: number, sides = 6) => { const g = k.group([x, y, z], k.tube(r * 0.8, r, h, m, [0, 0, 0], sides), k.tube(r, 0.01, r * 1.4, m, [0, h, 0], sides)); g.rotation.z = t; return g; };

/* ------------------------------------------------ the entrance */
ALL.push(place('stollen', (k, sn) => {
  const rock = k.mat('#a19cb4'), r2 = k.mat('#847e9a'), grass = k.mat(sn ? '#ffffff' : '#7fbf58'), wood = k.mat('#b5763f'), dark = k.mat('#8a5434'), hole = k.mat('#2a2036', { flat: true }), lamp = k.mat(GLOW, { glow: 1 }), iron = k.mat('#6f6b8f'), g = k.group();
  g.add(k.sdf(S.melt(0.35, S.egg(-0.2, 0.45, -1.1, 1.2, 1.4, 0.95), S.egg(0.65, 0.4, -1.05, 0.85, 1.05, 0.85), S.egg(-1.05, 0.1, -0.85, 0.6, 0.85, 0.7), S.egg(1.2, 0.05, -0.8, 0.5, 0.7, 0.6)), (x, y, z) => (y > 1.35 + sin(x * 6) * 0.13 + z * 0.2 ? grass : sin(x * 5 + y * 3) * sin(y * 6) * sin(z * 5) > 0.35 ? r2 : rock), [[-2, -0.2, -2.4], [2, 2.4, 0.3]], 0.07));
  g.add(k.sdf(S.melt(0.03, S.box(0, 0.45, 0, 0.55, 0.5, 0.12, 0.03), S.egg(0, 0.92, 0, 0.55, 0.36, 0.12)), hole, [[-0.8, -0.1, -0.3], [0.8, 1.5, 0.3]], 0.05, [0, 0, -0.02]));
  for (const s of [-1, 1]) { const p = k.tube(0.11, 0.13, 1.25, (_x, y) => (abs(((y * 3.3) % 1) - 0.5) > 0.42 ? dark : wood), [0.66 * s, 0, 0.12], 10); p.rotation.z = 0.05 * s; g.add(p); }
  const beam = k.tube(0.13, 0.13, 1.75, wood, [0.88, 1.3, 0.12], 12); beam.rotation.z = PI / 2; g.add(beam, k.tube(0.02, 0.02, 0.24, iron, [0, 1.04, 0.2], 6), k.ball(0.13, lamp, [0, 0.98, 0.2], [0.9, 1.1, 0.9]));
  /* rails and a small cart */
  for (const x of [-0.22, 0.22]) g.add(box(k, 0.05, 0.04, 0.7, iron, [x, 0.03, 0.32])); for (const z of [0.12, 0.34, 0.56]) g.add(box(k, 0.62, 0.04, 0.09, dark, [0, 0.015, z]));
  const kart = k.group([1.12, 0, 0.18], box(k, 0.62, 0.34, 0.42, planks(iron, dark, 3), [0, 0.32, 0])); for (const [x, c, y] of [[-0.16, '#ff9d5c', 0.54], [0.05, '#c58bff', 0.6], [0.19, '#ffd84a', 0.53]] as const) kart.add(k.ball(0.12, k.mat(c, { weight: 1.5 }), [x, y, 0.02])); for (const x of [-0.2, 0.2]) { const w = k.tube(0.1, 0.1, 0.06, dark, [x, 0.1, 0.2], 12); w.rotation.x = PI / 2; kart.add(w); } g.add(kart);
  const sn2 = snowOf(k, sn); if (sn2) g.add(k.ball(0.3, sn2, [0, 1.46, 0.1], [2.6, 0.3, 0.6]));
  return g;
}, { canvas: 110, centerY: 1.1 }));

/* ------------------------------------------------ rocks and ores */
const lump = (k: Kit, a: Mat, b: Mat, i: number, low = 1) => { const r = seeded(i * 7 + 3), x = (r() - 0.5) * 0.12, w = 0.3 + r() * 0.07; return k.sdf(S.melt(0.06, S.box(x, 0.22 * low, 0, w, 0.28 * low, 0.27, 0.12), S.box(0.27 - r() * 0.1, 0.13 * low, 0.13, 0.17, 0.17 * low, 0.16, 0.08), S.box(-0.27 + r() * 0.08, 0.1 * low, 0.1, 0.16, 0.15 * low, 0.17, 0.08)), (p, q, z) => (sin(p * 8 + i) * sin(q * 9 + i * 2) * sin(z * 8) > 0.32 ? b : a), [[-0.7, -0.2, -0.5], [0.7, 0.7, 0.5]], 0.045); };
const cracks = (k: Kit, m: Mat) => k.group([0, 0, 0], ...([[-0.02, 0.36, 0.28, 0.5, 0.2], [0.08, 0.22, 0.31, -0.7, 0.16], [-0.12, 0.2, 0.3, -0.5, 0.15]] as const).map(([x, y, z, r, h]) => { const b = box(k, 0.035, h, 0.03, m, [x, y, z]); b.rotation.z = r; return b; }));
for (const [i, [a, b, c]] of ([['#a5846c', '#8a6b58', '#4f3a3c'], ['#8f94bd', '#757aa6', '#3d3f66'], ['#a86f6a', '#8a5659', '#4f2b38']] as const).entries()) looks(`brocken-${i}`, 6, (k, j) => k.group([0, 0, 0], lump(k, k.mat(a), k.mat(b), (j % 3) + i * 3), ...(j > 2 ? [cracks(k, k.mat(c, { flat: true, weight: 2 }))] : [])), { canvas: 44, centerY: 0.3 });
const ORES: Record<string, [string | string[], number, boolean]> = {
  kupfererz: ['#ff9a55', 0, false], silbererz: ['#e6f0ff', 0, false], sonnengold: ['#ffd23e', 0.25, false],
  amethyst: [['#6a3fb0', '#9a62e0', '#c594ff', '#e8d0ff', '#ffffff'], 0.35, true], rubin: [['#9a1f45', '#d93558', '#ff6680', '#ffb3bd', '#ffffff'], 0.35, true], mondstein: [['#3f8fb5', '#6cc8e4', '#a8efff', '#e0fcff', '#ffffff'], 0.55, true],
};
for (const [id, [color, glow, sharp]] of Object.entries(ORES)) looks(`erz-${id}`, 6, (k, j) => {
  const m = k.mat(color, { glow, weight: 1.6 }), g = k.group([0, 0, 0], lump(k, k.mat('#8d86a2'), k.mat('#746d8c'), (j % 3) + 11, sharp ? 0.65 : 1));
  if (sharp) for (const [x, z, h, r, t] of [[0, 0.02, 0.3, 0.13, 0.06], [0.2, 0.1, 0.17, 0.1, -0.5], [-0.2, 0.1, 0.17, 0.1, 0.5]] as const) g.add(gem(k, m, x * (j % 3 === 1 ? -1 : 1), 0.22, z, h, r, t));
  else for (const [x, y, z, r] of [[-0.14, 0.4, 0.2, 0.1], [0.13, 0.3, 0.26, 0.11], [-0.06, 0.18, 0.29, 0.085], [0.05, 0.5, 0.08, 0.09], [0.3, 0.2, 0.26, 0.07]] as const) g.add(k.ball(r, m, [x * (j % 3 === 1 ? -1 : 1), y, z], [1.15, 0.9, 0.7]));
  if (j > 2) g.add(cracks(k, k.mat('#3d3550', { flat: true, weight: 2 })));
  return g;
}, { canvas: 44, centerY: 0.35 });

/* ------------------------------------------------ furniture of the deep */
const ladder = (k: Kit, h: number) => { const w = k.mat('#d99a5c'), d = k.mat('#a86b3f'), g = k.group(); for (const x of [-0.26, 0.26]) g.add(box(k, 0.1, h, 0.09, w, [x, h / 2, 0])); for (let y = 0.2; y < h; y += 0.3) g.add(box(k, 0.5, 0.085, 0.07, d, [0, y, 0.02])); return g; };
ALL.push(place('leiter', (k) => { const l = ladder(k, 1.75), light = k.mat(['#e8d9a8', '#fff0c4', '#fffbe6', '#ffffff', '#ffffff'], { glow: 0.8 }); l.rotation.x = -0.12; return k.group([0, 0, 0], k.ball(0.42, light, [0, 1.75, -0.25], [1, 0.4, 0.4]), l); }, { plain: true, canvas: 64, centerY: 0.9 }));
ALL.push(place('loch', (k) => { const s = k.mat('#8f7d80'), s2 = k.mat('#75656c'), hole = k.mat('#1d1528', { flat: true }), g = k.group([0, 0, -0.28], k.ball(0.36, hole, [0, 0.02, 0], [1.05, 0.05, 0.9])); for (let i = 0; i < 11; i++) { const a = (i / 11) * PI * 2; g.add(k.ball(0.11, i % 2 ? s : s2, [cos(a) * 0.4, 0.03, sin(a) * 0.36], [1.1, 0.7, 1])); } const l = ladder(k, 0.62); l.position.set(0, 0, -0.2); l.rotation.x = -0.2; g.add(l); return g; }, { plain: true, canvas: 48, centerY: 0.3 }));
const chest = (open: boolean) => place(open ? 'truhe-auf' : 'truhe', (k) => {
  const w = k.mat('#c9703f'), d = k.mat('#98502f'), y = k.mat('#ffcf4a', { weight: 1.5 }), g = k.group([0, 0, -0.2], box(k, 0.78, 0.36, 0.5, planks(w, d, 5), [0, 0.18, 0])), lid = k.group([0, 0.36, -0.25], k.group([0.41, 0, 0.25], (() => { const t = k.geo(new THREE.CylinderGeometry(0.27, 0.27, 0.82, 24, 24, false, PI / 2, PI), (_x, q) => (abs(abs(q) - 0.28) < 0.06 ? y : w), [-0.41, 0, 0]); t.rotation.z = PI / 2; return t; })()));
  for (const x of [-0.28, 0.28]) g.add(box(k, 0.1, 0.37, 0.52, y, [x, 0.18, 0.005]));
  if (open) { lid.rotation.x = -1.25; g.add(box(k, 0.68, 0.05, 0.42, k.mat('#4a2c34'), [0, 0.35, 0])); } else g.add(k.ball(0.09, y, [0, 0.34, 0.27], [1, 1.15, 0.5]));
  g.add(lid); return g;
}, { plain: true, canvas: 52, centerY: 0.4 });
ALL.push(chest(false), chest(true));
ALL.push(place('lagerfeuer', (k) => {
  const s = k.mat('#8d88a8'), w = k.mat('#a86b3f'), e = k.mat('#ecc48e'), a = k.mat(['#e0502a', '#ff7a2e', '#ff9d3e', '#ffc04a', '#ffe08a'], { glow: 1 }), b = k.mat(['#ffb52e', '#ffd04a', '#ffe67a', '#fff6c4', '#ffffff'], { glow: 1 }), g = k.group([0, 0, -0.25]);
  for (let i = 0; i < 9; i++) { const q = (i / 9) * PI * 2; g.add(k.ball(0.11, s, [cos(q) * 0.4, 0.06, sin(q) * 0.36])); }
  for (const r of [0.5, -0.5]) { const l = k.tube(0.07, 0.07, 0.62, (_x, y) => (y > 0.56 || y < 0.05 ? e : w), [0, 0.1, 0], 9); l.position.set(sin(r) * 0.5, 0.05, 0.05); l.rotation.z = r > 0 ? 1.2 : -1.2; g.add(l); }
  const f = [k.lathe([[0.2, 0], [0.24, 0.12], [0.14, 0.36], [0.01, 0.66]], a, [0, 0.1, 0]), k.lathe([[0.12, 0], [0.14, 0.08], [0.08, 0.22], [0.01, 0.4]], b, [0, 0.1, 0.12]), k.lathe([[0.1, 0], [0.12, 0.08], [0.01, 0.34]], a, [-0.17, 0.1, 0.03]), k.lathe([[0.1, 0], [0.12, 0.08], [0.01, 0.3]], a, [0.17, 0.1, 0.03])]; g.add(...f);
  return { root: g, pose: ({ a: t }: Pose) => f.forEach((q, i) => { q.scale.set(1 + sin(t + i * 2) * 0.12, 1 + sin(t * 2 + i * 1.7) * 0.2, 1); q.rotation.z = sin(t + i) * 0.14; }) };
}, { plain: true, canvas: 48, centerY: 0.4, frames: 4 }));
const shroom = (k: Kit, x: number, z: number, h: number, r: number, cap: Mat, stem: Mat) => k.group([x, 0, z], k.tube(r * 0.3, r * 0.36, h, stem, [0, 0, 0], 9), k.ball(r, cap, [0, h, 0], [1, 0.75, 1]), k.ball(r * 0.22, stem, [r * 0.35, h + r * 0.5, r * 0.6]), k.ball(r * 0.17, stem, [-r * 0.45, h + r * 0.35, r * 0.7]));
looks('leuchtpilze', 3, (k, i) => { const c = k.mat(['#1f8f8a', '#39c4b0', '#6ff0cf', '#c4fff0', '#ffffff'], { glow: 0.65 }), s = k.mat('#e8fff4', { glow: 0.3 }), g = k.group([0, 0, -0.1]); for (const [x, z, h, r] of [[[0, 0, 0.3, 0.2], [0.2, 0.12, 0.16, 0.13], [-0.19, 0.1, 0.14, 0.12]], [[-0.1, 0, 0.36, 0.18], [0.14, 0.05, 0.2, 0.17]], [[0.04, 0, 0.24, 0.22], [-0.21, 0.06, 0.24, 0.13], [0.25, 0.1, 0.12, 0.1]]][i]) g.add(shroom(k, x, z, h, r, c, s)); return g; }, { canvas: 36, centerY: 0.3 });
/* what grows on the walls: roots with buds, crystals, glowing cracks */
looks('wuchs-0', 3, (k, i) => { const r = k.mat('#7a5a48'), b = k.mat(['#2f9a62', '#5fd08a', '#a0f5b8', '#e0ffe8', '#ffffff'], { glow: 0.8, weight: 1.6 }), q = seeded(i + 4), g = k.group(); for (let n = 0; n < 4; n++) { const x = (n - 1.5) * 0.2, e: V = [x + (q() - 0.5) * 0.3, 0.12 + q() * 0.35, 0.08]; g.add(k.sdf(S.limb([x, 1.05, 0], e, 0.07, 0.025), r, [[-0.8, -0.1, -0.2], [0.8, 1.3, 0.3]], 0.04)); if (n % 2 === i % 2) g.add(k.ball(0.075, b, [e[0], e[1], 0.12])); } return g; }, { canvas: 44, centerY: 0.5 });
looks('wuchs-1', 3, (k, i) => { const c = k.mat(['#4a4fc0', '#7a80f0', '#aab4ff', '#dfe5ff', '#ffffff'], { glow: 0.65 }), q = seeded(i + 9), g = k.group(); for (let n = 0; n < 4; n++) g.add(gem(k, c, (n - 1.5) * 0.17, 0.02, 0, 0.18 + q() * 0.34, 0.08 + q() * 0.04, (1.5 - n) * 0.28)); return g; }, { canvas: 44, centerY: 0.4 });
looks('wuchs-2', 3, (k, i) => { const r = k.mat('#5a3444'), c = k.mat(['#e0502a', '#ff7a2e', '#ffa53e', '#ffd36a', '#fff3c4'], { glow: 1 }), q = seeded(i + 2), g = k.group(); for (let n = 0; n < 4; n++) { const x = (n - 1.5) * 0.19, h = 0.2 + q() * 0.38; g.add(k.lathe([[0.12, 0], [0.1, h * 0.4], [0.01, h]], (_x, y, z) => (y > h * 0.55 || (z > 0.02 && sin(y * 26 + n) > 0.5) ? c : r), [x, 0, q() * 0.08])); } return g; }, { canvas: 44, centerY: 0.4 });

/* ------------------------------------------------ who lives down there */
const beast = (name: string, clips: SheetDef['clips'], build: (k: Kit) => { root: THREE.Object3D; pose(p: Pose): void }, scale = 16) => ALL.push([sheet({ name, scale, canvas: 60, pitch: 32, centerY: 0.5, dirs: [0, 45, 90, 135, 180], contrast: 0.9, clips, build })]);
beast('assel', { idle: { frames: 4, fps: 3 }, walk: { frames: 6, fps: 10 }, curl: { frames: 2, fps: 8 }, roll: { frames: 6, fps: 16 }, dizzy: { frames: 6, fps: 8 }, happy: { frames: 6, fps: 10 } }, (k) => {
  const a = k.mat('#7f8fd0'), b = k.mat('#a7b7ec'), skin = k.mat('#ffd9c0'), leg = k.mat('#e8a48f'), star = k.mat('#ffd84a', { weight: 2, flat: true }), root = k.group(), walk = k.group(), ball = k.group([0, 0.4, 0]);
  const stripes: Paint = (_x, _y, z) => (abs((((z + 5) * 4.2) % 1) - 0.5) > 0.33 ? a : b);
  walk.add(k.sdf(S.cut(S.egg(0, 0.16, -0.05, 0.42, 0.44, 0.56), S.box(0, -0.25, 0, 1, 0.33, 1, 0.02)), stripes, [[-0.6, 0, -0.75], [0.6, 0.75, 0.6]], 0.045));
  const head = k.group([0, 0.33, 0.52], k.ball(0.3, skin, [0, 0, 0], [1.08, 0.95, 0.8]), eyes(k, 0.14, 0.05, 0.22, 0.08)); for (const s of [-1, 1]) head.add(k.sdf(S.limb([0.1 * s, 0.2, 0], [0.3 * s, 0.56, -0.02], 0.035, 0.035), a, [[-0.5, 0, -0.2], [0.5, 0.75, 0.3]], 0.03), k.ball(0.075, k.mat('#ffcf4a', { weight: 1.6 }), [0.31 * s, 0.6, -0.02])); walk.add(head);
  const legs = Array.from({ length: 6 }, (_, i) => { const g = k.group([(i % 2 ? 1 : -1) * 0.34, 0.1, -0.28 + Math.floor(i / 2) * 0.28], k.ball(0.09, leg, [0, -0.03, 0], [1, 0.8, 1.1])); walk.add(g); return g; });
  ball.add(k.sdf(S.ball(0, 0, 0, 0.4), (_x, y, z) => (abs((((Math.atan2(y, z) / PI) * 3 + 9) % 1) - 0.5) > 0.3 ? a : b), [[-0.5, -0.5, -0.5], [0.5, 0.5, 0.5]], 0.04));
  const stars = k.group([0, 0.95, 0.35], ...[0, 1, 2].map((i) => k.ball(0.07, star, [cos(i * 2.09) * 0.3, 0, sin(i * 2.09) * 0.3]))); root.add(walk, ball, stars);
  return { root, pose({ clip, a: t }: Pose) {
    const round = clip === 'curl' || clip === 'roll', dz = clip === 'dizzy', joy = clip === 'happy'; walk.visible = !round; ball.visible = round; stars.visible = dz; stars.rotation.y = t;
    ball.rotation.x = clip === 'roll' ? t : 0; walk.rotation.set(0, 0, dz ? sin(t) * 0.16 : joy ? sin(t) * 0.2 : 0); walk.position.y = joy ? abs(sin(t)) * 0.24 : 0;
    legs.forEach((l, i) => { l.position.y = 0.1 + (clip === 'walk' || joy ? max(0, sin(t + i * 2.1)) * 0.09 : 0); }); head.rotation.z = joy ? sin(t * 2) * 0.2 : 0;
  } };
});
beast('flatterohr', { fly: { frames: 6, fps: 13 }, happy: { frames: 6, fps: 15 } }, (k) => {
  const f = k.mat('#b98ad8'), w = k.mat('#8a5fb8'), i = k.mat('#ffb3c8'), belly = k.mat('#e9cdf7'), root = k.group([0, 0.35, 0]), body = k.group([0, 0, 0], k.ball(0.33, (_x, y, z) => (z > 0.16 && y < 0.06 ? belly : f), [0, 0, 0], [1, 0.95, 0.9]), eyes(k, 0.13, 0.06, 0.25, 0.065));
  for (const s of [-1, 1]) { const e = k.group([0.17 * s, 0.2, 0], k.ball(0.2, f, [0, 0.2, 0], [0.75, 1.45, 0.45]), k.ball(0.14, i, [0, 0.19, 0.06], [0.65, 1.35, 0.35])); e.rotation.z = -0.35 * s; body.add(e); body.add(k.ball(0.05, k.mat('#8a5fb8'), [0.09 * s, -0.31, 0.08], [1, 0.8, 1.3])); }
  body.add(k.ball(0.03, k.mat('#ffffff', { weight: 3, flat: true }), [0.045, -0.06, 0.29]));
  const wings = [-1, 1].map((s) => { const p = k.group([0.26 * s, 0.04, -0.06], k.cookie(([[0, 0.1], [0.24, 0.28], [0.56, 0.16], [0.46, 0.02], [0.4, -0.12], [0.26, -0.04], [0.14, -0.16], [0, -0.1]] as [number, number][]).map(([x, y]) => [x * s, y]), 0.05, w, [0, 0, 0], 0.02)); body.add(p); return p; }); root.add(body);
  return { root, pose({ clip, a: t }: Pose) { wings.forEach((q, n) => (q.rotation.z = (n ? 1 : -1) * (sin(t) * 0.75 + 0.1))); body.position.y = -sin(t) * 0.05; body.rotation.z = clip === 'happy' ? sin(t) * 0.35 : 0; } };
}, 17);
beast('krebs', { idle: { frames: 4, fps: 4 }, walk: { frames: 6, fps: 14 }, happy: { frames: 6, fps: 11 } }, (k) => {
  const r = k.mat('#8d86a2'), r2 = k.mat('#746d8c'), c = k.mat('#ff8f6a'), g1 = k.mat('#ffd23e', { glow: 0.25, weight: 1.6 }), root = k.group(), body = k.group([0, 0.12, 0], k.sdf(S.melt(0.06, S.box(0, 0.3, -0.05, 0.33, 0.24, 0.28, 0.13), S.box(0.2, 0.2, 0.12, 0.17, 0.15, 0.15, 0.07)), (x, y, z) => (sin(x * 8) * sin(y * 9) * sin(z * 8) > 0.3 ? r2 : r), [[-0.6, -0.1, -0.6], [0.6, 0.75, 0.5]], 0.045), k.ball(0.24, c, [0, 0.07, 0.2], [1.25, 0.7, 0.8]));
  for (const [x, y, z] of [[-0.15, 0.47, 0.12], [0.14, 0.4, 0.2], [0.02, 0.55, -0.05]]) body.add(k.ball(0.1, g1, [x, y, z], [1.1, 0.9, 0.7]));
  const white = k.mat('#ffffff', { weight: 2 }), e = k.mat('#2b1d33', { flat: true, weight: 4, soft: true }); for (const s of [-1, 1]) body.add(k.tube(0.03, 0.03, 0.16, c, [0.11 * s, 0.12, 0.34], 8), k.ball(0.09, white, [0.11 * s, 0.31, 0.35]), k.ball(0.055, e, [0.11 * s, 0.31, 0.42]));
  const claws = [-1, 1].map((s) => { const p = k.group([0.38 * s, 0.08, 0.3], k.ball(0.15, c, [0, 0.02, 0.05], [1, 0.9, 1.1]), k.cookie([[-0.08, 0], [0.08, 0], [0.1 * s, 0.2]], 0.09, c, [0.04 * s, 0.1, 0.08], 0.03)); body.add(p); return p; }), legs = Array.from({ length: 4 }, (_, i) => { const q = k.group([(i % 2 ? 1 : -1) * 0.34, 0.08, -0.05 - Math.floor(i / 2) * 0.2], k.ball(0.085, c, [0, 0, 0], [1.3, 0.9, 0.8])); root.add(q); return q; }); root.add(body);
  return { root, pose({ clip, a: t }: Pose) { const joy = clip === 'happy', go = clip === 'walk'; claws.forEach((q, n) => { q.position.y = 0.08 + (joy ? 0.2 + sin(t * 2 + n * PI) * 0.1 : sin(t + n) * 0.02); q.rotation.z = joy ? sin(t * 2) * 0.4 : 0; }); body.position.y = 0.12 + (go ? abs(sin(t)) * 0.05 : joy ? abs(sin(t)) * 0.2 : 0); body.rotation.z = go ? sin(t) * 0.08 : 0; legs.forEach((l, n) => (l.position.y = 0.08 + (go || joy ? max(0, sin(t + n * 1.6)) * 0.1 : 0))); } };
});
export default ALL.flat();
