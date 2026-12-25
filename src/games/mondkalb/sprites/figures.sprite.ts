import { S, THREE, sheet, star, type Kit, type Rig } from '@sprites';
import { HATS } from '../hats';
import { CALF_CLIPS, calf, cat, flocke, moonShape } from './calf';
import { ITEMS } from '../garden';
import { WEAR } from './hats';
import { FURNITURE, mama } from './moebel';

const { sin, cos, PI, max } = Math;
/** Light from straight above, weakly baked: the live sun adds the rest. */
export const SOFT = { contrast: 0.45, light: [0, 0.85, 0.5] as [number, number, number] };
export const flat = (name: string, clips: Record<string, { frames: number; fps: number; loop?: boolean }>, build: (k: Kit) => Rig) => sheet({ name, scale: 28, canvas: 40, pitch: 59, centerY: 0, clips, build, contrast: 0.3, light: [0, 0.9, 0.4], outline: 'none' });

const sunflower = sheet({
  name: 'sonnenblume', scale: 28, canvas: [56, 84], pitch: 46, centerY: 0.7, ...SOFT,
  clips: { up: { frames: 6, fps: 6 }, down: { frames: 6, fps: 4 }, rise: { frames: 7, fps: 22, loop: false } },
  build(k) {
    const petal = k.mat(['#d9791f', '#f3a22c', '#ffca3a', '#ffe06b', '#fff3b0']), seed = k.mat('#8a5236'), stem = k.mat('#4f9a55'), leaf = k.mat('#6cba5c'), eye = k.mat('#3a2030', { flat: true, weight: 4, soft: true }), blush = k.mat('#ff8d7a', { weight: 2, soft: true }), earth = k.mat('#8a5f4c');
    const root = k.group([0, 0, 0], k.sdf(S.egg(0, 0, 0, 0.36, 0.1, 0.33), earth, [[-0.45, -0.15, -0.45], [0.45, 0.2, 0.45]]));
    const stalk = k.tube(0.07, 0.06, 1, stem, [0, 0, 0], 10), leaves = [-1, 1].map((s) => { const g = k.group([0, 0.3, 0], k.ball(0.2, leaf, [0.2 * s, 0.05, 0.02], [1, 0.35, 0.6])); return g; });
    const head = k.group(), face = k.group([0, 0, 0]), petals: THREE.Object3D[] = [];
    for (let i = 0; i < 12; i++) { const p = k.group([0, 0, i % 2 ? -0.03 : 0], k.ball(0.15, petal, [0.33, 0, 0], [1.05, 0.6, 0.3])); p.rotation.z = (i / 12) * PI * 2; petals.push(p); head.add(p); }
    face.add(k.ball(0.26, seed, [0, 0, 0.02], [1, 1, 0.4]));
    const open = k.group(), shut = k.group();
    for (const s of [-1, 1]) { open.add(k.ball(0.042, eye, [0.09 * s, 0.03, 0.12], [1, 1.35, 0.6])); shut.add(k.box(0.085, 0.028, 0.03, eye, [0.09 * s, 0.01, 0.12])); face.add(k.ball(0.036, blush, [0.15 * s, -0.06, 0.1], [1, 0.7, 0.5])); }
    open.add(k.box(0.07, 0.025, 0.03, eye, [0, -0.07, 0.12])); face.add(open, shut); head.add(face); root.add(stalk, ...leaves, head);
    return { root, pose({ clip, a, t }) {
      const u = clip === 'up' ? 1 : clip === 'down' ? 0 : t, over = clip === 'rise' ? sin(t * PI) * 0.16 : 0, h = 0.1 + u * 1.02 + over;
      stalk.scale.y = h; leaves.forEach((l, i) => { l.position.y = h * 0.34; l.scale.setScalar(0.55 + u * 0.45); l.rotation.z = (i ? 1 : -1) * (0.1 + 0.25 * u) + (clip === 'up' ? sin(a) * 0.08 : 0); });
      head.position.set(clip === 'up' ? sin(a) * 0.03 : 0, h + 0.1 * u, 0.06 + (1 - u) * 0.1); head.rotation.set(-0.15 - (1 - u) * 0.75, 0, clip === 'up' ? sin(a) * 0.1 : 0); head.scale.setScalar(0.62 + 0.42 * u + (clip === 'down' ? sin(a) * 0.015 : 0));
      petals.forEach((p) => (p.scale.x = 0.62 + 0.38 * u)); open.visible = u > 0.5; shut.visible = u <= 0.5;
    } };
  },
});

const bean = sheet({
  name: 'bohne', scale: 28, canvas: [56, 100], pitch: 50, centerY: 0.9, ...SOFT,
  clips: { h0: { frames: 4, fps: 5 }, h1: { frames: 4, fps: 5 }, h2: { frames: 4, fps: 5 }, h3: { frames: 4, fps: 5 }, g1: { frames: 5, fps: 15, loop: false }, g2: { frames: 5, fps: 15, loop: false }, g3: { frames: 5, fps: 15, loop: false } },
  build(k) {
    const vine = k.mat('#5aa84e'), leaf = k.mat('#8fd45f'), tip = k.mat('#c9f07c'), pod = k.mat('#ff8fb0', { weight: 1.3 }), earth = k.mat('#7f5648'), pot = k.group([0, 0, 0], k.sdf(S.egg(0, 0, 0, 0.35, 0.11, 0.32), earth, [[-0.45, -0.15, -0.45], [0.45, 0.2, 0.45]]));
    const root = k.group([0, 0, 0], pot), stage: THREE.Object3D[] = [];
    // Three storeys of twisting vine; each one unrolls when the plant grows.
    for (let i = 0; i < 3; i++) {
      const g = k.group(), limbs = Array.from({ length: 7 }, (_, j) => { const p = (q: number): [number, number, number] => [cos(q * 5.2 + i * 2) * 0.15, q * 0.75, sin(q * 5.2 + i * 2) * 0.15]; return S.limb(p(j / 7), p((j + 1) / 7), 0.105 - i * 0.012, 0.1 - i * 0.012); });
      g.add(k.sdf(S.melt(0.04, ...limbs), vine, [[-0.35, -0.12, -0.35], [0.35, 0.95, 0.35]], 0.04));
      for (let j = 0; j < 5; j++) { const q = j * 2.4 + i, l = k.group([0, 0.14 + j * 0.135, 0], k.ball(0.17, j % 2 ? leaf : tip, [0.27, 0, 0], [1, 0.32, 0.72])); l.rotation.set(0, q, 0.25); g.add(l); }
      if (i) g.add(k.ball(0.085, pod, [0.2, 0.42, 0.24]), k.ball(0.075, pod, [-0.24, 0.2, 0.18]));
      root.add(g); stage.push(g);
    }
    const sprout = k.group([0, 0, 0], k.tube(0.05, 0.04, 0.2, vine, [0, 0.05, 0], 8), k.ball(0.13, tip, [0.12, 0.27, 0.02], [1, 0.45, 0.7]), k.ball(0.13, leaf, [-0.12, 0.25, 0.02], [1, 0.45, 0.7])); root.add(sprout);
    return { root, pose({ clip, a, t }) {
      const n = Number(clip[1]), grow = clip[0] === 'g', u = grow ? n - 1 + t + sin(t * PI) * 0.18 : n;
      stage.forEach((g, i) => { const k = Math.min(1.12, max(0, u - i)); g.visible = k > 0.02; g.position.y = 0.05 + i * 0.75 * Math.min(1, max(0.2, u / (i + 1))); g.scale.set(0.6 + 0.4 * k, max(0.02, k), 0.6 + 0.4 * k); g.rotation.set(0, (1 - Math.min(1, k)) * 2, sin(a + i) * 0.03); });
      sprout.position.y = u * 0.75; sprout.rotation.z = sin(a) * 0.12; sprout.scale.setScalar(1);
    } };
  },
});

const wood = (k: Kit) => ({ w: k.mat('#c98b52'), d: k.mat('#9a6141'), m: k.mat('#ffe08a', { weight: 1.6, glow: 0.3 }) });
const crate = sheet({
  name: 'kiste', scale: 28, canvas: 60, pitch: 50, centerY: 0.35, ...SOFT, clips: { idle: { frames: 1, fps: 1 }, wet: { frames: 1, fps: 1 } },
  build(k) {
    const { w, d, m } = wood(k), g = k.group([0, 0.37, 0]);
    g.add(k.sdf(S.box(0, 0, 0, 0.41, 0.37, 0.38, 0.06), (x, y, z) => ((Math.abs(x) > 0.3 ? 1 : 0) + (Math.abs(y) > 0.26 ? 1 : 0) + (Math.abs(z) > 0.27 ? 1 : 0) > 1 ? d : w), [[-0.5, -0.45, -0.5], [0.5, 0.45, 0.5]], 0.035));
    const moon = k.cookie(moonShape(0.2), 0.04, m, [0, 0, 0], 0.01); moon.position.set(0, 0, 0.39); g.add(moon);
    const top = moon.clone(); top.rotation.x = -PI / 2; top.position.set(0, 0.38, 0.02); g.add(top);
    return { root: k.group([0, 0, 0], g), pose({ clip }) { g.position.y = clip === 'wet' ? -0.12 : 0.37; g.rotation.set(clip === 'wet' ? 0.03 : 0, 0, clip === 'wet' ? 0.05 : 0); } };
  },
});
const churn = sheet({
  name: 'kanne', scale: 28, canvas: [60, 84], pitch: 50, centerY: 0.7, ...SOFT, clips: { idle: { frames: 1, fps: 1 }, wet: { frames: 1, fps: 1 } },
  build(k) {
    const tin = k.mat(['#5f6ea6', '#8595c8', '#b9c8ea', '#e2ecff', '#ffffff']), band = k.mat('#6f7fc0'), m = k.mat('#ffd76e', { weight: 1.5, glow: 0.3 }), g = k.group();
    g.add(k.lathe([[0.01, 0], [0.38, 0.02], [0.4, 0.1], [0.4, 0.85], [0.22, 1.12], [0.22, 1.25], [0.3, 1.3], [0.3, 1.4], [0.12, 1.47], [0.01, 1.5]], (_x, y) => ((y > 0.12 && y < 0.2) || (y > 0.75 && y < 0.84) || (y > 1.24 && y < 1.32) ? band : tin), [0, 0, 0], 32));
    const moon = k.cookie(moonShape(0.2), 0.04, m, [0, 0, 0], 0.01); moon.position.set(0, 0.48, 0.4); g.add(moon);
    for (const s of [-1, 1]) g.add(k.torus(0.1, 0.035, band, [0.36 * s, 0.98, 0]));
    return { root: k.group([0, 0, 0], g), pose({ clip }) { const wet = clip === 'wet'; g.rotation.set(0, 0, wet ? PI / 2 : 0); g.position.set(wet ? 0.62 : 0, wet ? 0.04 : 0, 0); g.scale.setScalar(wet ? 0.82 : 1); } };
  },
});

const gate = sheet({
  name: 'tor', scale: 28, canvas: 56, pitch: 52, centerY: 0.2, ...SOFT, clips: { shut: { frames: 1, fps: 1 }, sink: { frames: 6, fps: 18, loop: false }, open: { frames: 1, fps: 1 } },
  build(k) {
    const stone = k.mat('#8f86b8'), top = k.mat('#cfc6ee'), glow = k.mat('#ffd76e', { glow: 0.7, weight: 1.6 }), base = k.mat('#a89fd0'), rim = k.mat('#6d6596'), hole = k.mat('#5b5286');
    const spots = [[-0.24, -0.24], [0.24, -0.24], [0, 0], [-0.24, 0.24], [0.24, 0.24]];
    const root = k.group([0, 0, 0], k.sdf(S.box(0, -0.02, 0, 0.44, 0.05, 0.44, 0.04), (x, _y, z) => (max(Math.abs(x), Math.abs(z)) > 0.38 ? rim : spots.some(([a, b]) => Math.hypot(x - a, z - b) < 0.115) ? hole : base), [[-0.5, -0.12, -0.5], [0.5, 0.1, 0.5]]));
    const pegs = spots.map(([x, z]) => { const p = k.group([x, 0, z], k.sdf(S.limb([0, 0, 0], [0, 0.34, 0], 0.13, 0.1), (_x, y) => (y > 0.31 ? top : y > 0.17 && y < 0.24 ? glow : stone), [[-0.2, -0.2, -0.2], [0.2, 0.5, 0.2]], 0.03)); root.add(p); return p; });
    return { root, pose({ clip, t }) { const u = clip === 'shut' ? 0 : clip === 'open' ? 1 : t; pegs.forEach((p, i) => { const q = Math.min(1, max(0, u * 1.5 - i * 0.1)); p.visible = q < 0.97; p.scale.y = 1 - q; }); } };
  },
});

const crescent = (k: Kit, m: ReturnType<Kit['mat']>, r: number) => { const c = k.cookie(moonShape(r), 0.05, m, [0, 0, 0], 0.01); c.rotation.x = -PI / 2; return k.group([0, 0, 0], c); };
const rune = (name: string, moon: boolean) => flat(name, { off: { frames: 1, fps: 1 }, on: { frames: 6, fps: 8 } }, (k) => {
  const slab = k.mat(moon ? '#7f86c4' : '#d9a878'), rim = k.mat(moon ? '#5c63a3' : '#b07a5c'), dim = k.mat(moon ? '#4d5390' : '#a0653f'), lit = k.mat(moon ? ['#58c4e8', '#86e4f7', '#b9f6ff', '#ffffff', '#ffffff'] : ['#ff9d2e', '#ffc23f', '#ffe06b', '#fff6c0', '#ffffff'], { glow: 1 });
  const root = k.group([0, 0, 0], k.sdf(S.box(0, 0, 0, 0.43, 0.06, 0.43, 0.05), (x, _y, z) => (max(Math.abs(x), Math.abs(z)) > 0.35 ? rim : slab), [[-0.5, -0.1, -0.5], [0.5, 0.12, 0.5]]));
  const make = (m: ReturnType<Kit['mat']>) => { const g = k.group([0, 0.07, 0]); if (moon) g.add(crescent(k, m, 0.25)); else { g.add(k.ball(0.15, m, [0, 0, 0], [1, 0.25, 1])); for (let i = 0; i < 8; i++) { const r = k.box(0.12, 0.05, 0.055, m, [0.25, 0, 0]), q = k.group([0, 0, 0], r); q.rotation.y = (i / 8) * PI * 2; g.add(q); } } return g; };
  const off = make(dim), on = make(lit); root.add(off, on);
  return { root, pose({ clip, a }) { off.visible = clip === 'off'; on.visible = clip === 'on'; on.scale.setScalar(1 + sin(a) * 0.08); } };
});

const puddle = flat('pfuetze', { asleep: { frames: 1, fps: 1 }, awake: { frames: 8, fps: 8 } }, (k) => {
  const edge = k.mat('#8b7fae'), deep = k.mat('#4a4f9c', { glow: 0.5, soft: true }), mid = k.mat('#7fa8ee', { glow: 0.85, soft: true }), core = k.mat('#e6fbff', { glow: 1, soft: true }), dull = k.mat('#9a93b8'), dull2 = k.mat('#b9b2d0');
  const shape = S.melt(0.12, S.egg(0, 0, 0, 0.4, 0.05, 0.36), S.egg(0.16, 0, 0.12, 0.27, 0.05, 0.24), S.egg(-0.15, 0, -0.08, 0.28, 0.05, 0.26));
  const rim = k.sdf(shape, edge, [[-0.55, -0.1, -0.55], [0.55, 0.12, 0.55]], 0.03);
  const disc = (m: ReturnType<Kit['mat']>, r: number, y: number) => k.ball(r, m, [0, y, 0], [1.05, 0.05, 0.95]);
  const off = k.group([0, 0, 0], disc(dull, 0.32, 0.05), disc(dull2, 0.12, 0.07)), on = k.group([0, 0, 0], disc(deep, 0.35, 0.05)), rings = [0, 1, 2].map((i) => { const g = k.group([0, 0.07 + i * 0.01, 0], disc(i % 2 ? core : mid, 0.3, 0)); on.add(g); return g; });
  const moon = crescent(k, core, 0.17); moon.position.set(0, 0.12, 0); on.add(moon);
  return { root: k.group([0, 0, 0], rim, off, on), pose({ clip, t, a }) { off.visible = clip === 'asleep'; on.visible = clip === 'awake'; rings[0].scale.setScalar(0.9 + sin(a) * 0.08); rings[1].scale.setScalar(0.02); rings[2].scale.setScalar(0.02); moon.rotation.y = t * PI * 2; } };
});

const clover = sheet({ name: 'klee', scale: 28, canvas: 40, pitch: 35, centerY: 0.35, ...SOFT, clips: { idle: { frames: 8, fps: 8 } }, build(k) {
  const m = k.mat(['#2f9a72', '#4fcf86', '#8ff29a', '#d6ffc8', '#ffffff'], { glow: 0.8 }), y = k.mat('#ffe27a', { glow: 1, weight: 2 }), g = k.group([0, 0.42, 0]);
  for (let i = 0; i < 4; i++) { const p = k.group([0, 0, 0], k.sdf(S.melt(0.03, S.limb([0, 0.05, 0], [0.09, 0.22, 0], 0.03, 0.105), S.limb([0, 0.05, 0], [-0.09, 0.22, 0], 0.03, 0.105)), m, [[-0.24, -0.03, -0.14], [0.24, 0.36, 0.14]], 0.03)); p.scale.z = 0.7; p.rotation.z = (i * PI) / 2 + PI / 4; g.add(p); }
  g.add(k.cookie(star(5, 0.09, 0.05), 0.12, y)); return { root: k.group([0, 0, 0], g), pose({ a, t }) { g.position.y = 0.42 + sin(a) * 0.05; g.rotation.y = sin(t * PI * 2) * 0.7; } };
} });

const cloudShape = (k: Kit, m: ReturnType<Kit['mat']>) => k.sdf(S.melt(0.1, S.ball(0, 0, 0, 0.3), S.ball(0.3, -0.05, 0.02, 0.22), S.ball(-0.3, -0.05, 0.02, 0.23), S.ball(0.12, 0.15, -0.04, 0.23), S.ball(-0.15, 0.1, 0.06, 0.2)), m, [[-0.65, -0.4, -0.45], [0.65, 0.5, 0.45]], 0.04);
const cloud = sheet({ name: 'wolke', scale: 28, canvas: 56, pitch: 30, centerY: 0, contrast: 0.7, light: [0, 0.9, 0.4], clips: { idle: { frames: 6, fps: 5 }, puff: { frames: 4, fps: 10 } }, build(k) {
  const m = k.mat(['#a5b4e4', '#c9d6f7', '#eef3ff', '#ffffff', '#ffffff'], { soft: true, glow: 0.5 }), e = k.mat('#4a4478', { flat: true, weight: 4, soft: true }), b = k.mat('#ffb0c4', { weight: 2, soft: true }), g = k.group([0, 0, 0], cloudShape(k, m)), o = k.group(), c = k.group();
  for (const s of [-1, 1]) { o.add(k.ball(0.036, e, [0.1 * s, 0, 0.3], [1, 1.3, 0.5])); c.add(k.box(0.09, 0.028, 0.03, e, [0.1 * s, 0, 0.31])); g.add(k.ball(0.036, b, [0.19 * s, -0.07, 0.27], [1.2, 0.7, 0.5])); }
  g.add(o, c); return { root: g, pose({ clip, a }) { const p = clip === 'puff'; o.visible = !p; c.visible = p; g.scale.set(1 + sin(a) * 0.04 + (p ? 0.06 : 0), 1 - sin(a) * 0.04, 1); } };
} });
const far = (name: string, s: number, seed: number) => sheet({ name, scale: 28 * s, canvas: [Math.round(80 * s + 40), 60], pitch: 20, centerY: 0, contrast: 0.8, outline: 'none', build(k) { const m = k.mat(['#b9c4ee', '#d4dcfa', '#f3f5ff', '#ffffff', '#ffffff'], { soft: true }); return { root: k.sdf(S.melt(0.15, ...Array.from({ length: 6 }, (_, i) => S.ball((i - 2.5) * 0.32, sin(i * 2.1 + seed) * 0.1, 0, 0.22 + 0.16 * sin((i / 5) * PI)))), m, [[-1.4, -0.6, -0.6], [1.4, 0.7, 0.6]], 0.06) }; } });

/** Stands diagonally like the stroke of `/` or `\\`, so its lean shows where the beam goes. */
const crystal = (name: string, turn: number) => sheet({ name, scale: 28, canvas: [56, 64], pitch: 50, centerY: 0.4, ...SOFT, clips: { dim: { frames: 1, fps: 1 }, lit: { frames: 6, fps: 7 } }, build(k) {
  const gold = k.mat('#e9b14c', { weight: 1.4 }), base = k.mat('#8d84b8'), glass = k.mat(['#4f7fc4', '#74aee6', '#a5dcf6', '#d4f6ff', '#ffffff'], { weight: 1.2 }), hot = k.mat(['#ffb84a', '#ffd766', '#fff0a6', '#ffffff', '#ffffff'], { glow: 1, weight: 1.2 });
  const g = k.group([0, 0, 0], k.sdf(S.box(0, 0.07, 0, 0.5, 0.08, 0.17, 0.05), base, [[-0.65, -0.1, -0.3], [0.65, 0.25, 0.3]], 0.03));
  const pane = (m: ReturnType<Kit['mat']>) => k.cookie([[-0.42, 0.12], [0.42, 0.12], [0.42, 0.55], [0.24, 0.78], [-0.24, 0.78], [-0.42, 0.55]], 0.09, m, [0, 0, 0], 0.02), off = pane(glass), on = pane(hot);
  g.add(off, on); for (const s of [-1, 1]) g.add(k.ball(0.09, gold, [0.45 * s, 0.17, 0]), k.box(0.07, 0.42, 0.13, gold, [0.43 * s, 0.35, 0])); g.rotation.y = turn;
  const spark = k.cookie(star(4, 0.17, 0.05), 0.04, k.mat('#ffffff', { glow: 1, flat: true, weight: 3 }), [0.1, 0.62, 0.3]);
  return { root: k.group([0, 0, 0], g, spark), pose({ clip, a }) { const lit = clip === 'lit'; on.visible = spark.visible = lit; off.visible = !lit; spark.scale.setScalar(0.7 + sin(a) * 0.4); } };
} });
const hole = (name: string, colors: string[], dull: string) => flat(name, { shut: { frames: 1, fps: 1 }, open: { frames: 8, fps: 10 } }, (k) => {
  const rim = k.mat('#c9c2e2'), pit = k.mat('#2a2558', { flat: true }), grey = k.mat(dull, { flat: true }), hot = k.mat(colors[0], { glow: 1, flat: true, weight: 1.6 }), core = k.mat(colors[1], { glow: 1, flat: true, weight: 1.6 }), wall = k.torus(0.36, 0.075, rim, [0, 0.02, 0]); wall.rotation.x = PI / 2;
  const arms = (a: ReturnType<Kit['mat']>, b: ReturnType<Kit['mat']>) => { const g = k.group([0, 0.05, 0]); for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) { const q = (i / 3) * PI * 2 + j * 0.34, r = 0.05 + j * 0.036; g.add(k.ball(0.052, j < 3 ? b : a, [cos(q) * r, 0, sin(q) * r], [1, 0.3, 1])); } return g; }, off = arms(grey, grey), on = arms(hot, core);
  return { root: k.group([0, 0, 0], k.ball(0.35, pit, [0, 0, 0], [1, 0.06, 1]), wall, off, on), pose({ clip, t }) { off.visible = clip === 'shut'; on.visible = clip === 'open'; on.rotation.y = -t * ((PI * 2) / 3); } };
});
/** White, so the scene can tint it. */
const butterfly = sheet({ name: 'falter', scale: 28, canvas: 24, pitch: 40, centerY: 0, outline: 'none', contrast: 0.4, clips: { idle: { frames: 4, fps: 12 } }, build(k) {
  const w = k.mat('#ffffff', { flat: true }), b = k.mat('#5b4a72', { flat: true, weight: 2 }), wings = [-1, 1].map((s) => { const g = k.group([0, 0, 0], k.ball(0.13, w, [0.13 * s, 0, -0.05], [1, 0.2, 1]), k.ball(0.09, w, [0.1 * s, 0, 0.1], [1, 0.2, 1])); return g; });
  return { root: k.group([0, 0, 0], ...wings, k.ball(0.05, b, [0, 0, 0], [0.7, 0.7, 2.6])), pose({ a }) { wings.forEach((g, i) => (g.rotation.z = (i ? 1 : -1) * (0.35 + sin(a) * 0.75))); } };
} });

/** Leaves no colour but still covers what lies behind it. */
const hidden = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
/** The same calf with an unseen body, so every hat follows each frame of the head. */
const hats = HATS.map((h) => sheet({ name: `hut-${h.id}`, scale: 27, canvas: 72, pitch: 34, centerY: 0.5, dirs: [0, 62, 180], clips: CALF_CLIPS, ...SOFT, build(k) {
  const rig = calf(k); rig.root.traverse((o) => { if (o instanceof THREE.Mesh) { o.material = hidden; o.renderOrder = -1; } }); rig.head.add(WEAR[h.id](k)); return rig;
} }));

const furniture = ITEMS.map((i) => sheet({ name: `m-${i.id}`, scale: 28, canvas: [72, 116], pitch: 50, centerY: 1, ...SOFT, clips: { idle: { frames: i.id === 'ballon' || i.id === 'zelt' ? 4 : 6, fps: i.id === 'schaukel' || i.id === 'bett' ? 4 : i.id === 'korb' ? 3 : 6 } }, build: FURNITURE[i.id] }));
const mother = sheet({ name: 'mama', scale: 27, canvas: 96, pitch: 34, centerY: 0.7, ...SOFT, clips: { idle: CALF_CLIPS.idle, sleep: CALF_CLIPS.sleep, joy: CALF_CLIPS.joy }, build: mama });

export default [
  ...furniture, mother,
  crystal('kristall-1', PI / 4), crystal('kristall-2', -PI / 4), hole('loch-1', ['#7fd0ff', '#ffffff'], '#4f7fc9'), hole('loch-2', ['#ff9fd0', '#fff2c0'], '#c0588f'), butterfly, ...hats,
  sheet({ name: 'kalb', scale: 27, canvas: 64, pitch: 34, centerY: 0.5, dirs: [0, 62, 180], clips: CALF_CLIPS, ...SOFT, build: (k) => calf(k) }),
  sheet({ name: 'flocke', scale: 27, canvas: 60, pitch: 34, centerY: 0.42, dirs: [0, 62, 180], clips: CALF_CLIPS, ...SOFT, build: flocke }),
  sheet({ name: 'katze', scale: 28, canvas: 52, pitch: 30, centerY: 0.35, dirs: [0, 62, 180], clips: { nap: { frames: 6, fps: 4 }, sit: { frames: 6, fps: 5 }, walk: { frames: 6, fps: 13 } }, ...SOFT, build: cat }),
  sunflower, bean, crate, churn, gate, rune('mondrune', true), rune('sonnenrune', false), puddle, clover, cloud, far('fern-a', 1.1, 1), far('fern-b', 0.8, 4),
];
