/** Furniture for the fish hotel, seen from the side like everything under water, and the cups for its shelf. */
import { S, THREE, sheet, star, type Kit, type Paint, type Pose, type SheetDef } from '@sprites';
import type { V3 } from './parts';

const { sin, cos, PI, abs, atan2 } = Math;
const mod = (a: number, n: number) => ((a % n) + n) % n;
const GLOW = ['#e88a2a', '#ffb347', '#ffd76e', '#fff0a8', '#ffffff'];
type Make = (k: Kit) => THREE.Object3D | { root: THREE.Object3D; pose(p: Pose): void };
const out: SheetDef[] = [];
const limb = (k: Kit, m: Paint, a: V3, b: V3, r0: number, r1 = r0) => { const lo = a.map((v, i) => Math.min(v, b[i]) - r0 - 0.08) as V3, hi = a.map((v, i) => Math.max(v, b[i]) + r0 + 0.08) as V3; return k.sdf(S.limb(a, b, r0, r1), m, [lo, hi], 0.05); };
/** Stands on y = 0. */
const stand = (name: string, w: number, h: number, make: Make, o: Partial<SheetDef> = {}) => out.push(sheet({ name: `h-${name}`, scale: 16, canvas: [w, h], pitch: 14, centerY: h / 32 - 0.2, build: (k) => { const m = make(k); return m instanceof THREE.Object3D ? { root: k.group([0, 0, 0], m) } : { root: k.group([0, 0, 0], m.root), pose: m.pose }; }, ...o }));
/** Hangs down from y = 0. */
const hang = (name: string, w: number, h: number, make: Make, o: Partial<SheetDef> = {}) => stand(name, w, h, make, { pitch: 0, centerY: -h / 32 + 0.15, ...o });
const loop = (frames: number, fps: number) => ({ clips: { idle: { frames, fps } } });
const door = (k: Kit, c: string, x: number, y: number, z: number, r: number) => k.group([x, y, z], k.ball(r, k.mat(c), [0, 0, 0], [1, 1.1, 0.3]), k.ball(r * 0.78, k.mat('#2f2a4a', { flat: true }), [0, -0.02, 0.06], [1, 1.1, 0.3]));
const pane = (k: Kit, x: number, y: number, z: number, r = 0.16) => k.group([x, y, z], k.ball(r * 1.3, k.mat('#fff4dc'), [0, 0, 0], [1, 1, 0.3]), k.ball(r, k.mat(GLOW, { glow: 0.95, flat: true }), [0, 0, 0.05], [1, 1, 0.3]));

/* ------------------------------------------------ on the floor */
stand('ananas', 64, 84, (k) => {
  const a = k.mat('#ffb63c'), b = k.mat('#e8862f'), l = k.mat('#4fae5a'), l2 = k.mat('#86d06a'), g = k.group([0, 0, 0], k.sdf(S.egg(0, 1.25, 0, 1, 1.3, 0.95), (x, y, z) => (abs(mod(atan2(z, x) * 1.6 + y * 1.5, 1) - 0.5) > 0.4 || abs(mod(atan2(z, x) * 1.6 - y * 1.5, 1) - 0.5) > 0.4 ? b : a), [[-1.15, -0.15, -1.1], [1.15, 2.7, 1.1]], 0.06));
  for (let i = 0; i < 9; i++) { const u = (i - 4) * 0.26; g.add(limb(k, i % 2 ? l : l2, [sin(u) * 0.25, 2.4, i % 2 ? 0.12 : -0.1], [sin(u) * 0.95, 2.6 + cos(u) * 0.95, 0], 0.15, 0.03)); }
  g.add(door(k, '#4f8fc0', 0, 0.62, 0.9, 0.42), pane(k, -0.42, 1.62, 0.82), pane(k, 0.46, 1.45, 0.82)); return g;
});
stand('burg', 84, 76, (k) => {
  const s = k.mat('#ffe0a0'), d = k.mat('#e8bd78'), r = k.mat('#ff7a8f'), w = k.mat('#fff4e2'), g = k.group();
  const tower = (x: number, h: number, w0: number) => { g.add(k.tube(w0, w0 * 0.88, h, (_x, y) => (mod(y * 2.6, 1) < 0.13 ? d : s), [x, 0, 0], 16)); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; g.add(k.box(0.2, 0.24, 0.2, s, [x + cos(a) * w0 * 0.8, h + 0.1, sin(a) * w0 * 0.8])); } };
  g.add(k.box(2.7, 1.05, 0.9, (x, y) => (mod(y * 2.6 + 0.4, 1) < 0.12 || abs(mod(x * 1.6, 1) - 0.5) > 0.46 ? d : s), [0, 0.52, 0])); tower(-1.35, 1.7, 0.52); tower(1.35, 1.45, 0.52); tower(0, 2.2, 0.62);
  g.add(k.tube(0.03, 0.03, 0.9, w, [0, 2.3, 0], 5), k.cookie([[0, 0], [0.62, 0.18], [0, 0.4]], 0.04, r, [0.03, 2.75, 0], 0.01), door(k, '#c98a54', 0, 0.55, 0.62, 0.44), pane(k, -1.35, 1.1, 0.5, 0.13), pane(k, 1.35, 0.95, 0.5, 0.13), pane(k, 0, 1.6, 0.58, 0.15)); g.add(k.cookie(star(5, 0.26, 0.12), 0.08, k.mat('#ff9a5a'), [0.72, 0.3, 0.5], 0.02)); return g;
});
stand('stiefel', 72, 72, (k) => {
  const y = k.mat('#ffd23c'), d = k.mat('#e8a52f'), w = k.mat('#fff4e2'), g = k.group([0, 0, 0], k.sdf(S.melt(0.2, S.limb([-0.35, 0.6, 0], [-0.35, 2.1, 0], 0.62, 0.66), S.egg(0.4, 0.45, 0, 1.05, 0.5, 0.6)), (_x, v) => (v < 0.2 ? w : v > 2.2 && v < 2.5 ? d : y), [[-1.2, -0.12, -0.85], [1.6, 2.85, 0.85]], 0.06));
  g.add(k.ball(0.55, k.mat('#5a3a4a'), [-0.35, 2.68, 0], [1, 0.22, 0.95]), door(k, '#e2584f', 0.32, 0.6, 0.5, 0.33), pane(k, -0.4, 1.55, 0.56, 0.17)); return g;
});
stand('teekanne', 84, 64, (k) => {
  const c = k.mat('#8fd0e8'), w = k.mat('#ffffff'), p = k.mat('#ff8fb0'), g = k.group([0, 0, 0], k.sdf(S.egg(0, 0.95, 0, 1.15, 0.95, 1), (x, y, z) => (abs(y - 1.05) < 0.09 ? w : sin(x * 6) * sin(y * 6) * sin(z * 6 + 1) > 0.42 ? p : c), [[-1.3, -0.1, -1.1], [1.3, 2, 1.1]], 0.06));
  g.add(limb(k, c, [0.95, 0.75, 0], [1.75, 1.6, 0], 0.26, 0.15), k.torus(0.48, 0.13, c, [-1.25, 1, 0]), k.ball(0.6, w, [0, 1.82, 0], [1, 0.3, 1]), k.ball(0.17, p, [0, 2.08, 0]), door(k, '#fff4dc', 0, 0.68, 0.9, 0.38)); return g;
});
stand('sofa', 84, 60, (k) => {
  const a = k.mat('#ff9ab4'), b = k.mat('#ff7a9a'), c = k.mat('#fff0dc'), g = k.group();
  for (let i = 0; i < 9; i++) { const u = (i - 4) * 0.33; g.add(limb(k, i % 2 ? a : b, [sin(u) * 0.3, 0.45, -0.35], [sin(u) * 1.5, 0.45 + cos(u) * 1.45, -0.55], 0.12, 0.24)); }
  g.add(k.sdf(S.box(0, 0.42, 0.2, 1.4, 0.28, 0.6, 0.24), c, [[-1.6, 0, -0.55], [1.6, 0.85, 0.95]], 0.06), k.ball(0.33, k.mat('#8fd0c0'), [-0.95, 0.92, 0.2], [1, 0.8, 0.6]), k.ball(0.3, k.mat('#ffd76e'), [0.98, 0.9, 0.2], [1, 0.8, 0.6])); return g;
});
stand('wanne', 84, 56, (k) => {
  const w = k.mat('#ffffff'), p = k.mat('#ffb0c8'), y = k.mat('#ffd04a'), f = k.mat('#f0fbff', { glow: 0.5 }), foam: THREE.Object3D[] = [], g = k.group([0, 0, 0], k.sdf(S.cut(S.egg(0, 0.85, 0, 1.55, 0.8, 0.85), S.box(0, 1.6, 0, 2, 0.6, 1.2), 0.04), (_x, v) => (v > 0.86 ? w : p), [[-1.75, -0.05, -1], [1.75, 1.15, 1]], 0.06));
  for (const x of [-0.95, 0.95]) g.add(k.ball(0.18, y, [x, 0.12, 0.5]));
  for (let i = 0; i < 9; i++) { const b = k.ball(0.27 + (i % 3) * 0.06, f, [(i - 4) * 0.31, 1.08, (i % 2) * 0.24]); foam.push(b); g.add(b); }
  g.add(limb(k, y, [1.45, 1, 0], [1.45, 1.7, 0], 0.08), limb(k, y, [1.45, 1.7, 0], [1.1, 1.7, 0], 0.08)); return { root: g, pose: (q) => foam.forEach((b, i) => { b.position.y = 1.08 + sin(q.t * PI * 2 + i * 1.7) * 0.07; }) };
}, loop(4, 5));
stand('klavier', 84, 72, (k) => {
  const w = k.mat('#8f5fb8'), d = k.mat('#6f4796'), i = k.mat('#fffaf0'), b = k.mat('#2f2a4a'), y = k.mat('#ffd04a'), keys: THREE.Object3D[] = [], g = k.group([0, 0, 0], k.box(2.6, 1.9, 0.6, (_x, v) => (v > 0.8 ? d : w), [0, 0.95, -0.3]), k.box(2.6, 0.2, 0.75, d, [0, 0.95, 0.3]), k.cookie(star(5, 0.3, 0.14), 0.05, y, [-0.8, 1.5, 0.03], 0.01), k.box(0.9, 0.55, 0.05, i, [0.35, 1.52, 0.04]));
  for (let n = 0; n < 10; n++) { const q = k.box(0.2, 0.1, 0.55, i, [(n - 4.5) * 0.24, 1.1, 0.38]); keys.push(q); g.add(q); if (n % 7 !== 2 && n % 7 !== 6) g.add(k.box(0.11, 0.1, 0.3, b, [(n - 4) * 0.24, 1.18, 0.26])); }
  for (const x of [-1.15, 1.15]) g.add(k.box(0.2, 0.9, 0.2, d, [x, 0.45, 0.55])); return { root: g, pose: (q) => keys.forEach((e, n) => { e.position.y = 1.1 - (Math.floor(q.t * 4) === (n * 3) % 4 ? 0.09 : 0); }) };
}, loop(4, 5));
stand('anker', 64, 76, (k) => {
  const m = k.mat('#8a94b8'), r = k.mat('#c98a54'), g = k.group([0, 0.1, 0], limb(k, m, [0, 0.3, 0], [0, 2.4, 0], 0.16), limb(k, m, [-0.65, 1.85, 0], [0.65, 1.85, 0], 0.12), k.torus(0.28, 0.1, m, [0, 2.72, 0]));
  for (let i = 0; i < 13; i++) { const a = PI + (i / 12) * PI; g.add(k.ball(0.2, m, [cos(a) * 1.05, 1.15 + sin(a) * 0.95, 0])); } for (const s of [-1, 1]) g.add(k.cookie([[0, 0.4], [0.34, -0.12], [-0.34, -0.12]], 0.14, m, [s * 1.1, 1.25, 0], 0.03));
  for (let i = 0; i < 16; i++) { const u = i / 15; g.add(k.ball(0.1, r, [sin(u * 9) * 0.32, 0.5 + u * 1.9, cos(u * 9) * 0.26])); } return g;
});
stand('leuchtturm', 60, 88, (k) => {
  const w = k.mat('#fff4e2'), r = k.mat('#e2584f'), i = k.mat('#4d466b'), l = k.mat(GLOW, { glow: 1, soft: true }), g = k.group([0, 0, 0], k.tube(0.95, 0.9, 0.3, k.mat('#a8a0b8'), [0, 0, 0], 16), k.tube(0.72, 0.5, 2.7, (_x, y) => (mod(y * 0.75, 1) < 0.5 ? r : w), [0, 0.25, 0], 24), k.tube(0.66, 0.66, 0.12, i, [0, 2.95, 0], 18), k.ball(0.4, l, [0, 3.35, 0]), k.tube(0.6, 0.05, 0.55, r, [0, 3.62, 0], 18), k.ball(0.1, i, [0, 4.2, 0]));
  g.add(door(k, '#4f8fc0', 0, 0.75, 0.62, 0.28), pane(k, 0, 1.75, 0.56, 0.13)); return g;
});
stand('karussell', 84, 88, (k) => {
  const p = k.mat('#ff8fb0'), w = k.mat('#fff4e2'), y = k.mat('#ffd04a', { glow: 0.5 }), m = k.mat('#6fd0c8'), ring = k.group(), cs = ['#ffb347', '#8fd0f0', '#c89aff', '#9ad07a'].map((c) => k.mat(c)), eye = k.mat('#2b1d33', { flat: true, weight: 3 });
  for (let i = 0; i < 4; i++) { const a = (i / 4) * PI * 2, h = k.group([cos(a) * 1.15, 1.35 + (i % 2) * 0.22, sin(a) * 1.15], k.tube(0.04, 0.04, 2, y, [0, -0.9, 0], 6), k.ball(0.32, cs[i], [0, 0, 0], [1.25, 1, 0.8]), k.cookie([[0, 0], [-0.32, 0.24], [-0.32, -0.24]], 0.1, cs[i], [-0.32, 0, 0], 0.02), k.ball(0.06, eye, [0.2, 0.08, 0.24]), k.ball(0.06, eye, [0.2, 0.08, -0.24])); h.rotation.y = -a - PI / 2; ring.add(h); }
  return { root: k.group([0, 0, 0], k.tube(1.55, 1.5, 0.28, m, [0, 0, 0], 28), k.tube(0.2, 0.2, 2.9, w, [0, 0.2, 0], 12), k.tube(1.65, 0.12, 1, (x, _y, z) => (sin(atan2(z, x) * 8) > 0 ? p : w), [0, 2.85, 0], 32), k.tube(1.68, 1.68, 0.16, y, [0, 2.75, 0], 32), k.ball(0.2, y, [0, 3.95, 0]), ring), pose: (q) => { ring.rotation.y = (q.t * PI) / 2; } };
}, loop(8, 7));
stand('disko', 84, 48, (k) => {
  const cs = ['#ff5f8f', '#ffd04a', '#5fd0ff', '#9a7aff'].map((c) => k.mat(c, { glow: 0.95, flat: true })), d = k.mat('#4a3f78'), tiles: THREE.Mesh[][] = [], g = k.group([0, 0, 0], k.box(3.4, 0.34, 1.9, d, [0, 0.17, 0]));
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) tiles.push(cs.map((c, n) => { const t = k.box(0.48, 0.06, 0.52, c, [(i - 2.5) * 0.54, 0.37, (j - 1) * 0.58]) as THREE.Mesh; t.visible = n === 0; g.add(t); return t; }));
  for (const x of [-1.45, 1.45]) g.add(k.box(0.5, 1.2, 0.5, d, [x, 0.95, -0.7]), k.ball(0.19, cs[2], [x, 1.2, -0.43], [1, 1, 0.3]), k.ball(0.22, cs[0], [x, 0.76, -0.43], [1, 1, 0.3]));
  return { root: g, pose: (q) => tiles.forEach((t, n) => t.forEach((m, c) => { m.visible = c === (n + Math.floor(n / 3) + Math.floor(q.t * 4)) % 4; })) };
}, { pitch: 24, ...loop(4, 3) });
stand('kamin', 76, 72, (k) => {
  const st = k.mat('#9a8aa8'), d = k.mat('#7f7090'), w = k.mat('#b06f48'), dark = k.mat('#2f2a4a'), f = k.mat(['#e2432f', '#ff7a2f', '#ffa03c', '#ffd76e', '#fff2b0'], { glow: 1 }), fl: THREE.Object3D[] = [], g = k.group([0, 0, 0], k.box(2.5, 1.9, 0.8, (x, y) => (mod(y * 2.4, 1) < 0.14 || abs(mod(x * 1.3 + Math.floor(y * 2.4) * 0.5, 1) - 0.5) > 0.45 ? d : st), [0, 0.95, -0.2]), k.box(2.9, 0.2, 1.05, w, [0, 1.98, -0.1]), k.box(1.3, 1.15, 0.1, dark, [0, 0.62, 0.2]), k.box(1.1, 0.16, 0.25, w, [0, 0.14, 0.32]));
  for (let i = 0; i < 4; i++) { const q = k.tube(0.2, 0.02, 0.75 - abs(i - 1.5) * 0.18, f, [(i - 1.5) * 0.26, 0.2, 0.34], 8); fl.push(q); g.add(q); }
  g.add(k.ball(0.2, k.mat('#ffd76e'), [-0.95, 2.28, 0]), k.tube(0.16, 0.2, 0.36, k.mat('#6fb8e0'), [0.9, 2.08, 0], 12), k.ball(0.17, k.mat('#ff8fb0'), [0.9, 2.58, 0])); return { root: g, pose: (q) => fl.forEach((e, i) => { e.scale.y = 1 + sin(q.t * PI * 2 + i * 2) * 0.3; }) };
}, loop(4, 7));

/* ------------------------------------------------ from the ceiling */
hang('kugel', 48, 76, (k) => {
  const a = k.mat('#e8f4ff', { glow: 0.8, flat: true }), b = k.mat('#8fb0e8', { glow: 0.4 }), c = k.mat('#ff9ad0', { glow: 0.8, flat: true }), ball = k.ball(0.95, (x, y, z) => { const n = Math.floor(atan2(z, x) * 3.2) + Math.floor(y * 4.6) * 3; return mod(n, 5) === 0 ? c : mod(n, 2) ? a : b; }), g = k.group([0, -3.1, 0], ball);
  return { root: k.group([0, 0, 0], k.tube(0.04, 0.04, 2.3, k.mat('#cfd8f0'), [0, -2.25, 0], 6), g), pose: (q) => { ball.rotation.y = q.t * PI * 0.6; } };
}, loop(4, 6));
hang('lampions', 96, 52, (k) => {
  const cs = ['#ff7a6a', '#ffd04a', '#7fd0a0', '#8fb8ff', '#ff9ad0'].map((c) => k.mat(c, { glow: 0.9 })), r = k.mat('#4d466b'), g = k.group();
  for (let i = 0; i < 22; i++) { const u = i / 21 - 0.5; g.add(k.ball(0.05, r, [u * 5.2, -0.1 - (0.25 - u * u) * 4, 0])); } for (let i = 0; i < 5; i++) { const u = (i + 0.5) / 5 - 0.5, y = -0.1 - (0.25 - u * u) * 4; g.add(k.ball(0.38, cs[i], [u * 5.2, y - 0.5, 0], [1, 1.12, 1]), k.tube(0.16, 0.16, 0.1, r, [u * 5.2, y - 0.14, 0], 8)); } return g;
});
hang('quallenlampe', 48, 76, (k) => {
  const m = k.mat(['#c86fd8', '#e89af0', '#ffc0f8', '#ffe0ff', '#ffffff'], { glow: 0.9 }), arms: THREE.Object3D[] = [], g = k.group([0, -2, 0], k.sdf(S.cut(S.egg(0, 0, 0, 1, 0.95, 0.9), S.box(0, -0.9, 0, 2, 0.75, 2), 0.1), m, [[-1.15, -0.4, -1], [1.15, 1.05, 1]], 0.06));
  for (let i = 0; i < 5; i++) { const q = k.group([(i - 2) * 0.36, -0.15, 0], ...[0, 1, 2, 3].map((n) => k.ball(0.13 - n * 0.02, m, [sin(n + i) * 0.08, -0.22 - n * 0.3, 0]))); arms.push(q); g.add(q); }
  return { root: k.group([0, 0, 0], k.tube(0.04, 0.04, 1.1, k.mat('#cfd8f0'), [0, -1.1, 0], 6), g), pose: (q) => arms.forEach((a, i) => { a.rotation.z = sin(q.t * PI * 2 + i) * 0.22; }) };
}, loop(4, 4));
hang('wimpel', 96, 40, (k) => {
  const cs = ['#ff7a6a', '#fff4e2', '#5fb8d8', '#ffd04a'].map((c) => k.mat(c)), r = k.mat('#8a5a48'), g = k.group();
  for (let i = 0; i < 24; i++) { const u = i / 23 - 0.5; g.add(k.ball(0.05, r, [u * 5.4, -0.1 - (0.25 - u * u) * 3, 0])); } for (let i = 0; i < 8; i++) { const u = (i + 0.5) / 8 - 0.5, y = -0.12 - (0.25 - u * u) * 3; g.add(k.cookie([[-0.29, 0], [0.29, 0], [0, -0.72]], 0.05, cs[i % 4], [u * 5.4, y, 0], 0.01)); } return g;
});
hang('schaukel', 60, 88, (k) => {
  const v = k.mat('#4f9a62'), l = k.mat('#86c86a'), w = k.mat('#c98a54'), f = k.mat('#ff9ab8'), g = k.group([0, 0, 0], k.sdf(S.box(0, -3.9, 0, 1.15, 0.12, 0.4, 0.08), w, [[-1.35, -4.15, -0.6], [1.35, -3.65, 0.6]], 0.05));
  for (const s of [-1, 1]) { g.add(limb(k, v, [s * 1, 0, 0], [s * 1, -3.85, 0], 0.07)); for (let i = 0; i < 6; i++) g.add(k.ball(0.17, i % 3 === 1 ? f : l, [s * 1 + (i % 2 ? 0.14 : -0.14), -0.5 - i * 0.58, 0.05], [1, 0.6, 0.6])); }
  return { root: g, pose: (q) => { g.rotation.z = sin(q.t * PI * 2) * 0.07; } };
}, loop(6, 4));
hang('papiermond', 52, 80, (k) => {
  const y = k.mat(['#e8a83c', '#ffd76e', '#ffe9a0', '#fff8d8', '#ffffff'], { glow: 0.85 }), s = k.mat('#ffffff', { glow: 0.9 }), arc = (r: number, x: number, from: number, to: number) => Array.from({ length: 14 }, (_, i): [number, number] => { const a = from + ((to - from) * i) / 13; return [x + cos(a) * r, sin(a) * r]; });
  const m = k.cookie([...arc(1.15, 0, PI * 0.38, PI * 1.62), ...arc(0.95, 0.5, PI * 1.5, PI * 0.5)], 0.22, y, [0, -2.7, 0], 0.05), e = k.mat('#8a5a3a', { flat: true, weight: 3 }); return k.group([0, 0, 0], k.tube(0.03, 0.03, 1.6, k.mat('#cfd8f0'), [0, -1.6, 0], 6), m, k.ball(0.09, e, [-0.66, -2.55, 0.2]), k.tube(0.03, 0.03, 2.2, k.mat('#cfd8f0'), [0.75, -2.2, 0], 6), k.cookie(star(5, 0.36, 0.17), 0.1, s, [0.75, -2.5, 0], 0.02));
});

/* ------------------------------------------------ cups */
const cup = (k: Kit, c: string, gem: string) => { const m = k.mat(c, { glow: 0.15 }), b = k.mat('#5a4a78'), d = k.mat(gem, { glow: 0.5 }); return k.group([0, -0.05, 0], k.box(0.8, 0.26, 0.5, b, [0, -0.72, 0]), k.tube(0.12, 0.09, 0.36, m, [0, -0.6, 0], 12), k.lathe([[0.02, -0.28], [0.28, -0.2], [0.5, 0.12], [0.56, 0.62], [0.46, 0.62], [0.02, 0.5]], m), k.torus(0.2, 0.06, m, [-0.6, 0.28, 0]), k.torus(0.2, 0.06, m, [0.6, 0.28, 0]), k.cookie(star(5, 0.26, 0.12), 0.06, d, [0, 0.24, 0.5], 0.01)); };
for (const [n, c, g] of [['bronze', '#d98a54', '#ffe0b8'], ['silber', '#c8d4ec', '#ffffff'], ['gold', '#ffcb3c', '#fff4c0']] as const) out.push(sheet({ name: `pokal-${n}`, scale: 15, canvas: 36, pitch: 0, centerY: 0, build: (k) => ({ root: k.group([0, 0, 0], cup(k, c, g)) }) }));
out.push(sheet({ name: 'note', scale: 13, canvas: 28, pitch: 0, centerY: 0, build: (k) => { const m = k.mat('#fff4dc', { glow: 0.9 }); return { root: k.group([0, 0, 0], k.ball(0.22, m, [-0.12, -0.4, 0], [1.2, 0.85, 0.8]), limb(k, m, [0.1, -0.35, 0], [0.1, 0.5, 0], 0.07), limb(k, m, [0.1, 0.5, 0], [0.42, 0.2, 0], 0.08)) }; } }));
export default out;
