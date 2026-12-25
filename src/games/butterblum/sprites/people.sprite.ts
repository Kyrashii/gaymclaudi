import { S, THREE, sheet, star, type Kit, type Mat, type Pose, type SheetDef } from '@sprites';

type V = [number, number, number];
const { sin, cos, PI, max, abs } = Math;
const DIRS = [0, 45, 90, 135, 180];
const still = { idle: { frames: 4, fps: 4 } }, walk = { frames: 6, fps: 10 };

interface Mats { fur: Mat; belly: Mat; dark: Mat; pink: Mat; a: Mat; b: Mat; c: Mat; eye: Mat; shine: Mat }
interface Look {
  name: string; fur: string; belly: string; dark: string; /** Clothes: main, second, trim. */ a: string; b: string; c: string;
  size?: number; head?: V; muzzle?: V | null; eyes?: { x: number; y: number; z: number; r?: number } | null; nose?: string | null; blush?: boolean;
  body?(x: number, y: number, z: number, m: Mats): Mat; mask?(x: number, y: number, z: number, m: Mats): Mat; sleeve?: 'a' | 'b' | 'fur'; feet?: string;
  dress(k: Kit, m: Mats, head: THREE.Group, body: THREE.Group, arms: THREE.Group[]): ((p: Pose) => void) | void;
}

function figure(look: Look, mode: 'npc' | 'pip' | 'held'): SheetDef {
  const size = look.size ?? 1;
  return sheet({
    ...(mode === 'held'
      ? { name: `held-${look.name}`, scale: 27, canvas: 84, pitch: 10, centerY: 1.2, clips: { idle: { frames: 4, fps: 4 } }, standalone: true }
      : { name: look.name, scale: 14.5, canvas: 80, pitch: 28, centerY: 0.95, dirs: DIRS, contrast: 0.9, clips: mode === 'npc' ? { ...still, walk } : { ...still, walk: { frames: 8, fps: 15 }, hoe: { frames: 6, fps: 14, loop: false }, water: { frames: 5, fps: 11, loop: false }, pick: { frames: 4, fps: 12, loop: false }, chop: { frames: 6, fps: 13, loop: false }, cast: { frames: 5, fps: 10, loop: false }, fish: { frames: 4, fps: 4 }, cheer: { frames: 6, fps: 9 } } }),
    build(k) {
      const m: Mats = { fur: k.mat(look.fur), belly: k.mat(look.belly), dark: k.mat(look.dark), pink: k.mat('#f29aa4', { weight: 1.4 }), a: k.mat(look.a), b: k.mat(look.b, { weight: 1.2 }), c: k.mat(look.c, { weight: 1.5 }), eye: k.mat('#2b1d33', { flat: true, weight: 3, soft: true }), shine: k.mat('#ffffff', { flat: true, weight: 9, soft: true }) };
      const H = look.head ?? [0.62, 0.54, 0.54], E = look.eyes === undefined ? { x: 0.25, y: 0.06, z: 0.47 } : look.eyes, M = look.muzzle === undefined ? [0.24, 0.16, 0.22] as V : look.muzzle;
      const body = k.group([0, 0.52, 0]);
      body.add(k.sdf(S.melt(0.2, S.egg(0, 0.02, 0, 0.37, 0.42, 0.33), S.ball(0, -0.14, 0.02, 0.37)), (x, y, z) => look.body?.(x, y, z, m) ?? m.a, [[-0.6, -0.65, -0.6], [0.6, 0.6, 0.6]], 0.04));
      const head = k.group([0, 1.08, 0.03]), parts = [S.egg(0, 0.1, 0, ...H)];
      if (M) parts.push(S.egg(0, -0.1, 0.36, ...M));
      head.add(k.sdf(S.melt(0.15, ...parts), (x, y, z) => look.mask?.(x, y, z, m) ?? (M && y < 0.02 && z > 0.2 ? m.belly : m.fur), [[-0.95, -0.7, -0.8], [0.95, 0.95, 0.9]], 0.045));
      const lids: THREE.Object3D[] = [];
      if (E) for (const s of [-1, 1]) {
        const r = E.r ?? 0.12, e = k.group([E.x * s, E.y, E.z], k.ball(r, m.eye, [0, 0, 0], [0.85, 1.35, 0.4]), k.ball(0.028, m.shine, [-0.04, r * 0.75, 0.05])); head.add(e); lids.push(e);
        if (look.blush !== false) head.add(k.ball(0.085, m.pink, [(E.x + 0.17) * s, E.y - 0.17, E.z - 0.1], [1, 0.6, 0.5]));
      }
      if (look.nose !== null) head.add(k.ball(0.06, look.nose ? k.mat(look.nose, { weight: 2, soft: true }) : m.eye, [0, -0.02, 0.58], [1.1, 0.8, 0.6]));
      const footM = look.feet ? k.mat(look.feet) : m.dark, foot = (s: number) => k.group([0.18 * s, 0.15, 0.02], k.ball(0.17, footM, [0, -0.02, 0.05], [0.95, 0.8, 1.25])), feet = [foot(-1), foot(1)];
      const sl = look.sleeve === 'fur' ? m.fur : look.sleeve === 'b' ? m.b : m.a;
      const arm = (s: number) => k.group([0.34 * s, 0.7, 0.06], k.sdf(S.limb([0, 0, 0], [0.11 * s, -0.24, 0.08], 0.12, 0.12), (_x, y) => (y < -0.17 ? m.fur : sl), [[-0.4, -0.5, -0.3], [0.4, 0.3, 0.4]], 0.04)), arms = [arm(-1), arm(1)];
      const root = k.group([0, 0, 0], body, head, ...feet, ...arms); root.scale.setScalar(size);
      const outer = k.group([0, 0, 0], root), extra = look.dress(k, m, head, body, arms), kit = mode === 'pip' ? tools(k, arms[1]) : null;
      return {
        root: outer,
        pose(p) {
          const { a, clip, t, frame } = p, go = clip === 'walk', s = sin(a), hop = go ? abs(sin(a)) * 0.11 : clip === 'cheer' ? max(0, sin(a)) * 0.4 : 0, br = go ? 0 : s * 0.018;
          root.position.y = hop * size; root.rotation.set(go ? 0.1 : 0, 0, go ? s * 0.05 : 0); root.position.z = 0;
          body.scale.set(1 - br, 1 + br, 1 - br); body.rotation.set(0, 0, 0);
          head.position.y = 1.08 + (go ? abs(cos(a)) * -0.04 : br * 2.2); head.rotation.set(go ? -0.05 : 0, 0, go ? -s * 0.06 : cos(a) * 0.02);
          feet.forEach((f, i) => { const q = a + i * PI; f.position.set((i ? 1 : -1) * 0.18, 0.15 + (go ? max(0, cos(q)) * 0.17 - hop : 0), go ? sin(q) * 0.24 : 0.02); f.rotation.x = go ? -cos(q) * 0.4 : 0; });
          arms[0].rotation.set(go ? -s * 0.75 : 0, 0, go ? -0.15 : br * 2); arms[1].rotation.set(go ? s * 0.75 : 0, 0, go ? 0.15 : -br * 2);
          for (const l of lids) l.scale.set(1, 1, 1);
          if (clip === 'idle' && frame === 3 && mode === 'held') for (const l of lids) l.scale.set(1.1, 0.25, 1);
          kit?.(p, { root, body, head, arms, lids });
          extra?.(p);
        },
      };
    },
  });
}

/** Everything Pip can hold. It hangs from the right paw and only shows in its clip. */
function tools(k: Kit, arm: THREE.Group) {
  const wood = k.mat('#a8703f', { weight: 1.5 }), iron = k.mat('#a9b4c9', { weight: 1.6 }), tin = k.mat('#6db0c9', { weight: 1.2 }), line = k.mat('#e8eef5', { weight: 2, flat: true });
  const hoe = k.group([0.1, -0.26, 0.1], k.tube(0.05, 0.05, 1.25, wood, [0, -0.3, 0], 9), k.box(0.34, 0.09, 0.12, iron, [0, 0.93, 0.1]), k.box(0.34, 0.26, 0.06, iron, [0, 0.84, 0.2]));
  const axe = k.group([0.1, -0.26, 0.1], k.tube(0.05, 0.05, 1.05, wood, [0, -0.3, 0], 9), k.sdf(S.melt(0.05, S.box(0, 0.62, 0.12, 0.05, 0.12, 0.14, 0.03), S.box(0, 0.62, 0.28, 0.04, 0.2, 0.06, 0.03)), iron, [[-0.2, 0.3, -0.1], [0.2, 0.95, 0.5]], 0.04));
  const spout = k.tube(0.05, 0.05, 0.42, tin, [0, 0.02, 0.2], 9); spout.rotation.x = 0.9;
  const can = k.group([0.08, -0.46, 0.22], k.tube(0.22, 0.19, 0.32, tin, [0, -0.12, 0], 16), spout, k.ball(0.09, iron, [0, 0.3, 0.55], [1, 1, 0.6])); const grip = k.torus(0.15, 0.035, iron, [0, 0.22, 0]); grip.rotation.y = PI / 2; can.add(grip);
  const pole = k.tube(0.045, 0.02, 1.9, wood, [0, -0.3, 0], 9), rod = k.group([0.1, -0.26, 0.1], pole, k.ball(0.07, iron, [0.06, -0.05, 0])); void line;
  const all = { hoe, axe, can, rod };
  for (const o of Object.values(all)) arm.add(o);
  return (p: Pose, b: { root: THREE.Group; body: THREE.Group; head: THREE.Group; arms: THREE.Group[]; lids: THREE.Object3D[] }) => {
    const { clip, t, a } = p, show: Record<string, keyof typeof all> = { hoe: 'hoe', chop: 'axe', water: 'can', cast: 'rod', fish: 'rod' };
    for (const [n, o] of Object.entries(all)) o.visible = show[clip] === n;
    if (clip === 'hoe' || clip === 'chop') {
      const u = t < 0.4 ? t / 0.4 : 1 - (t - 0.4) / 0.25, up = Math.max(-0.12, Math.min(1, u));
      b.arms[1].rotation.set(-0.7 - up * 1.75, 0, -0.15); b.arms[0].rotation.set(-0.8 - up * 1.4, 0, 0.35);
      if (clip === 'chop') { b.arms[1].rotation.z = -0.5 + up * 0.3; }
      all.hoe.rotation.set(1.75 - up * 0.5, 0, 0); all.axe.rotation.set(1.6 - up * 0.6, 0, 0);
      b.root.rotation.x = 0.22 - up * 0.32; b.root.position.y += up > 0.8 ? 0.06 : 0; b.head.rotation.x = up * 0.12;
      for (const l of b.lids) if (t > 0.6) l.scale.set(1.1, 0.4, 1);
    } else if (clip === 'water') { const u = sin(Math.min(1, t * 1.15) * PI); b.arms[1].rotation.set(-0.95 - u * 0.25, 0, -0.35); b.arms[0].rotation.set(-0.7, 0, 0.5); all.can.rotation.set(0.75 + u * 0.65, 0, 0); b.root.rotation.x = 0.12 + u * 0.08; }
    else if (clip === 'pick') { const u = sin(t * PI); b.root.rotation.x = u * 0.5; b.body.rotation.x = u * 0.15; b.head.rotation.x = -u * 0.25; for (const q of b.arms) q.rotation.x = -0.4 - u * 1.0; b.root.position.y = -u * 0.04; }
    else if (clip === 'cast') { const u = t < 0.45 ? t / 0.45 : 1 - (t - 0.45) / 0.2, up = Math.max(0, Math.min(1, u)); b.arms[1].rotation.set(-1.1 - up * 1.3, 0, -0.1); b.arms[0].rotation.x = -0.6; all.rod.rotation.set(0.95 - up * 1.1, 0, 0); b.root.rotation.x = 0.12 - up * 0.25; }
    else if (clip === 'fish') { b.arms[1].rotation.set(-1.1 + sin(a) * 0.03, 0, -0.25); b.arms[0].rotation.set(-1.0, 0, 0.45); all.rod.rotation.set(0.95, 0, 0); }
    else if (clip === 'cheer') { b.arms[0].rotation.set(-2.6, 0, -0.5 + sin(a * 2) * 0.15); b.arms[1].rotation.set(-2.6, 0, 0.5 - sin(a * 2) * 0.15); for (const l of b.lids) l.scale.set(1.15, 0.35, 1); }
  };
}

const flower = (k: Kit, r: number, petal: Mat, heart: Mat, n = 5) => { const g = k.group(); for (let i = 0; i < n; i++) g.add(k.ball(r * 0.62, petal, [cos((i / n) * 6.283) * r * 0.75, sin((i / n) * 6.283) * r * 0.75, 0], [1, 1, 0.5])); g.add(k.ball(r * 0.45, heart, [0, 0, r * 0.3])); return g; };
const apron = (x: number, y: number, z: number, m: Mats) => (z > 0.08 && abs(x) < 0.27 && y < 0.2 ? m.b : m.a);

const pip: Look = {
  name: 'pip', fur: '#d9b79a', belly: '#fff1de', dark: '#8a5a4a', a: '#4f8fc4', b: '#fff1de', c: '#ffcf4a', size: 0.93, head: [0.6, 0.53, 0.53], feet: '#b5543f', sleeve: 'b',
  body: (x, y, z, m) => (y > 0.13 && !(z > 0 && abs(x) < 0.2 && y < 0.27) && !(abs(abs(x) - 0.17) < 0.055 && y > 0.1) ? m.b : m.a),
  dress(k, m, head, body) {
    const inner = k.mat('#f7aeb0'), petal = k.mat('#ffd23e', { weight: 1.6 }), mid = k.mat('#f08a2e', { weight: 2 });
    const ears = [-1, 1].map((s) => { const e = k.group([0.43 * s, 0.5, -0.05], k.ball(0.31, m.fur, [0.04 * s, 0.1, 0], [1, 1, 0.38]), k.ball(0.21, inner, [0.04 * s, 0.09, 0.08], [1, 1, 0.35])); e.rotation.y = -0.18 * s; head.add(e); return e; });
    const f = flower(k, 0.17, petal, mid); f.position.set(0.34, 0.42, 0.36); f.rotation.set(-0.35, 0.5, 0); head.add(f);
    const kerchief = k.torus(0.3, 0.1, m.c, [0, 0.27, 0.03]); kerchief.rotation.x = PI / 2; body.add(kerchief, k.cookie([[-0.17, 0.05], [0.17, 0.05], [0, -0.2]], 0.05, m.c, [0, 0.22, 0.35], 0.03));
    const tail = k.group([0, -0.22, -0.3], k.sdf(S.melt(0.08, S.limb([0, 0, 0], [0.05, -0.05, -0.35], 0.055), S.limb([0.05, -0.05, -0.35], [0.12, 0.22, -0.6], 0.055, 0.035)), m.pink, [[-0.2, -0.2, -0.8], [0.3, 0.4, 0.15]], 0.035)); body.add(tail);
    return ({ a, clip }) => { ears.forEach((e, i) => (e.rotation.z = (i ? -1 : 1) * (clip === 'walk' ? 0.1 + sin(a * 2) * 0.09 : sin(a + i) * 0.04))); tail.rotation.y = sin(a) * (clip === 'walk' ? 0.5 : 0.25); };
  },
};

/** Marks what a neighbour wears on the head, so that a knitted cap can take its place. */
const hat = <O extends THREE.Object3D>(o: O) => { o.name = 'hat'; return o; };
const looks: Look[] = [
  {
    name: 'wilma', fur: '#f2d3bf', belly: '#f9e4d4', dark: '#6b4a52', a: '#e8799f', b: '#fff6ec', c: '#fff6ec', size: 1.04, head: [0.5, 0.48, 0.5], feet: '#6b4a52', eyes: { x: 0.21, y: 0.0, z: 0.46 }, sleeve: 'b',
    mask: (_x, y, z, m) => (y < -0.06 && z > 0.2 ? m.belly : m.fur), body: (x, y, z, m) => (abs(((y * 7) % 1 + 1) % 1 - 0.5) < 0.13 && z > -2 ? m.b : m.a),
    dress(k, m, head, body) {
      const wool = k.mat('#fff6ec'), bow = k.mat('#e8799f', { weight: 1.5 });
      head.add(k.sdf(S.melt(0.1, S.egg(0, 0.32, -0.12, 0.56, 0.42, 0.5), ...Array.from({ length: 9 }, (_, i) => S.ball(cos(i * 0.785) * 0.45 * (i < 8 ? 1 : 0), 0.45 + (i % 2) * 0.12 + (i > 7 ? 0.2 : 0), sin(i * 0.785) * 0.36 - 0.1, 0.2)), S.ball(-0.47, 0.1, -0.2, 0.22), S.ball(0.47, 0.1, -0.2, 0.22)), wool, [[-0.95, -0.3, -0.95], [0.95, 1.1, 0.7]], 0.05));
      for (const s of [-1, 1]) { const e = k.ball(0.2, m.fur, [0.6 * s, 0.1, 0.05], [1.2, 0.5, 0.5]); e.rotation.z = -0.35 * s; head.add(e); }
      head.add(hat(k.group([0, 0, 0], k.ball(0.11, bow, [0.2, 0.72, 0.3], [1.2, 0.9, 0.7]), k.ball(0.11, bow, [0.42, 0.66, 0.26], [1.2, 0.9, 0.7]), k.ball(0.07, m.b, [0.31, 0.7, 0.36]))));
      const sh = k.torus(0.32, 0.14, wool, [0, 0.24, 0]); sh.rotation.x = PI / 2; body.add(sh, k.ball(0.14, wool, [0, -0.1, -0.38]));
    },
  },
  {
    name: 'bruno', fur: '#a8683f', belly: '#e9c79b', dark: '#6b3f2c', a: '#d95f4f', b: '#fff8ee', c: '#fff8ee', size: 1.22, head: [0.62, 0.53, 0.54], muzzle: [0.27, 0.19, 0.24], body: apron,
    dress(k, m, head) {
      for (const s of [-1, 1]) head.add(k.ball(0.2, m.fur, [0.45 * s, 0.5, -0.02], [1, 1, 0.6]), k.ball(0.12, m.belly, [0.45 * s, 0.5, 0.09], [1, 1, 0.5]));
      const chef = k.group([0.04, 0.58, -0.02], k.tube(0.32, 0.34, 0.2, m.b, [0, 0, 0], 20), k.sdf(S.melt(0.1, S.ball(0, 0.36, 0, 0.3), S.ball(0.24, 0.32, 0.08, 0.2), S.ball(-0.24, 0.32, 0.06, 0.2), S.ball(0, 0.34, 0.22, 0.2), S.ball(0.05, 0.34, -0.22, 0.2)), m.b, [[-0.6, 0, -0.6], [0.6, 0.85, 0.6]], 0.05)); chef.rotation.z = -0.1; head.add(hat(chef));
    },
  },
  {
    name: 'balduin', fur: '#8a5638', belly: '#d9ad7c', dark: '#5a3a34', a: '#c9503f', b: '#4a6a9a', c: '#ffc53d', size: 1.06, feet: '#5a4636', nose: '#3a2430',
    body: (x, y, z, m) => (y < -0.02 || (abs(abs(x) - 0.17) < 0.055 && y < 0.4) || (z > 0 && abs(x) < 0.2 && y < 0.14) ? m.b : m.a),
    dress(k, m, head, body) {
      const tooth = k.mat('#ffffff', { weight: 3 }), pencil = k.mat('#ffd76e', { weight: 2 });
      head.add(k.box(0.13, 0.1, 0.06, tooth, [0, -0.2, 0.56]));
      for (const s of [-1, 1]) head.add(k.ball(0.13, m.fur, [0.52 * s, 0.33, -0.05], [1, 1, 0.6]));
      const helmet = k.group([0, 0.36, -0.02], k.lathe([[0.62, 0], [0.63, 0.05], [0.53, 0.09], [0.5, 0.22], [0.34, 0.38], [0.01, 0.44]], m.c), k.box(0.12, 0.1, 0.9, m.c, [0, 0.36, 0]), k.box(0.5, 0.05, 0.3, m.c, [0, 0.04, 0.6])); helmet.rotation.x = -0.12; head.add(hat(helmet));
      const p = k.tube(0.035, 0.035, 0.36, pencil, [0.58, 0.18, -0.15], 9); p.rotation.x = 1.1; head.add(p);
      const tail = k.group([0, -0.25, -0.32], k.sdf(S.egg(0, 0.02, -0.34, 0.26, 0.07, 0.4), (x, _y, z) => (abs(((x * 9 + z * 9) % 1 + 1) % 1 - 0.5) < 0.16 ? m.fur : m.dark), [[-0.4, -0.2, -0.85], [0.4, 0.2, 0.2]], 0.035)); body.add(tail);
      return ({ a, clip }) => { tail.rotation.x = 0.35 + sin(a * (clip === 'walk' ? 2 : 1)) * 0.12; };
    },
  },
  {
    name: 'grabo', fur: '#6f6a8f', belly: '#a9a2c4', dark: '#e9b3a6', a: '#4a4568', b: '#b5743f', c: '#ffd76e', size: 0.98, head: [0.6, 0.5, 0.56], muzzle: [0.24, 0.17, 0.34], nose: '#ff8f9a', body: apron, eyes: null, sleeve: 'fur', feet: '#e9b3a6',
    dress(k, m, head, _body, arms) {
      const rim = k.mat('#ffd76e', { weight: 2 }), glass = k.mat(['#5a9ac0', '#8fd0ec', '#c4f0ff', '#f2fdff', '#ffffff'], { weight: 1.4 });
      for (const s of [-1, 1]) { head.add(k.torus(0.18, 0.045, rim, [0.23 * s, 0.13, 0.5]), k.ball(0.165, glass, [0.23 * s, 0.13, 0.48], [1, 1, 0.4]), k.ball(0.055, m.eye, [0.2 * s, 0.11, 0.56], [1, 1.2, 0.5]), k.ball(0.08, m.pink, [0.45 * s, -0.08, 0.36], [1, 0.6, 0.5])); }
      head.add(k.box(0.12, 0.05, 0.05, rim, [0, 0.14, 0.54]), k.ball(0.1, k.mat('#ff8f9a', { weight: 1.6 }), [0, -0.03, 0.72], [1.1, 0.9, 0.8]));
      const lamp = k.mat(['#e8a030', '#ffd76e', '#fff0a8', '#ffffff', '#ffffff'], { glow: 1, weight: 1.5 }), band = k.torus(0.52, 0.06, m.b, [0, 0.35, -0.02]); band.rotation.x = PI / 2 - 0.15; head.add(hat(k.group([0, 0, 0], band, k.ball(0.12, lamp, [0, 0.46, 0.48], [1, 1, 0.7]))));
      for (const [i, a] of arms.entries()) for (const x of [-0.08, 0, 0.08]) { const c = k.tube(0.035, 0.005, 0.16, m.dark, [(i ? 0.11 : -0.11) + x, -0.32, 0.14], 9); c.rotation.x = 2.6; a.add(c); }
    },
  },
  {
    name: 'gerlinde', fur: '#ffffff', belly: '#ffffff', dark: '#f0923a', a: '#5f9ed6', b: '#fff6e4', c: '#5f9ed6', size: 1.08, head: [0.46, 0.44, 0.45], muzzle: null, nose: null, eyes: { x: 0.21, y: 0.14, z: 0.37, r: 0.1 }, body: apron, sleeve: 'fur', feet: '#f0923a',
    dress(k, m, head, body) {
      const beak = k.mat('#f59a3c', { weight: 1.4 });
      head.position.y = 1.2; body.add(k.sdf(S.limb([0, 0.2, 0], [0, 0.55, 0.02], 0.24, 0.24), m.fur, [[-0.4, 0, -0.4], [0.4, 0.9, 0.4]], 0.05));
      head.add(k.sdf(S.melt(0.08, S.egg(0, 0.0, 0.5, 0.19, 0.09, 0.24), S.egg(0, -0.05, 0.44, 0.15, 0.07, 0.18)), beak, [[-0.3, -0.25, 0.1], [0.3, 0.2, 0.9]], 0.035));
      // Headscarf with a knot under the chin.
      head.add(hat(k.sdf(S.cut(S.egg(0, 0.14, -0.05, 0.53, 0.51, 0.5), S.egg(0, 0.02, 0.45, 0.43, 0.42, 0.5)), (x, y, z) => (sin(x * 17) * sin(y * 17) * sin(z * 17) > 0.35 ? m.b : m.c), [[-0.7, -0.6, -0.7], [0.7, 0.8, 0.6]], 0.04)), k.ball(0.1, m.c, [0.08, -0.34, 0.32], [1.3, 0.7, 0.7]), k.ball(0.1, m.c, [-0.08, -0.34, 0.32], [1.3, 0.7, 0.7]));
      const tail = k.sdf(S.limb([0, -0.15, -0.25], [0, 0.08, -0.55], 0.2, 0.05), m.fur, [[-0.3, -0.45, -0.75], [0.3, 0.3, 0.05]], 0.05); body.add(tail);
      return ({ a, clip }) => { head.position.y += 0.13; body.rotation.z = clip === 'walk' ? sin(a) * 0.09 : 0; tail.rotation.y = sin(a * 2) * 0.12; };
    },
  },
  {
    name: 'ottilie', fur: '#7a5a4c', belly: '#ecd7bd', dark: '#4f7a8a', a: '#ffcf4a', b: '#e8a72e', c: '#3f8f8a', size: 1.02, head: [0.59, 0.5, 0.52], muzzle: [0.29, 0.18, 0.22], feet: '#3f7f8a', nose: '#3a2430',
    mask: (_x, y, z, m) => (y < 0.0 && z > 0.05 ? m.belly : m.fur), body: (x, y, z, m) => (z > 0.2 && abs(x) < 0.035 ? m.b : y < -0.38 ? m.b : m.a),
    dress(k, m, head, body) {
      for (const s of [-1, 1]) head.add(k.ball(0.12, m.fur, [0.52 * s, 0.24, -0.02], [1, 1, 0.6]));
      const rain = k.group([0, 0.32, -0.04], k.lathe([[0.72, -0.1], [0.74, -0.06], [0.5, 0.08], [0.46, 0.26], [0.28, 0.4], [0.01, 0.44]], m.a), k.torus(0.48, 0.045, m.c, [0, 0.11, 0])); (rain.children[1] as THREE.Mesh).rotation.x = PI / 2; rain.rotation.x = -0.16; head.add(hat(rain));
      const collar = k.torus(0.3, 0.1, m.c, [0, 0.27, 0.02]); collar.rotation.x = PI / 2; body.add(collar);
      const tail = k.group([0, -0.25, -0.28], k.sdf(S.melt(0.1, S.limb([0, 0, 0], [0, -0.1, -0.4], 0.15, 0.1), S.limb([0, -0.1, -0.4], [0, 0.05, -0.72], 0.1, 0.05)), m.fur, [[-0.25, -0.3, -0.9], [0.25, 0.25, 0.2]], 0.045)); body.add(tail);
      return ({ a, clip }) => { tail.rotation.y = sin(a) * (clip === 'walk' ? 0.4 : 0.2); };
    },
  },
  {
    name: 'eulalia', fur: '#a58bcb', belly: '#efe4f7', dark: '#e8a04a', a: '#8a70b8', b: '#efe4f7', c: '#3f3a72', size: 1.02, head: [0.64, 0.54, 0.52], muzzle: null, nose: null, eyes: null, feet: '#e8a04a',
    body: (_x, y, z, m) => (z > 0.1 && y < 0.24 ? (abs(((y * 6) % 1 + 1) % 1 - 0.5) < 0.17 ? m.a : m.b) : m.a), mask: (x, y, z, m) => (z > 0.2 && Math.hypot(abs(x) - 0.25, y - 0.1) < 0.29 ? m.belly : m.fur),
    dress(k, m, head, body) {
      const ring = k.mat('#ffc84a', { weight: 1.5 }), beak = k.mat('#f0a03c', { weight: 2 }), gold = k.mat('#ffdf7a', { weight: 2.5 });
      const eyes = [-1, 1].map((s) => { const e = k.group([0.25 * s, 0.11, 0.44], k.ball(0.19, ring, [0, 0, 0], [1, 1, 0.45]), k.ball(0.135, m.eye, [0, 0, 0.05], [1, 1.1, 0.45]), k.ball(0.035, m.shine, [-0.05, 0.07, 0.12])); head.add(e); return e; });
      const b = k.tube(0.08, 0.01, 0.2, beak, [0, 0.02, 0.52], 9); b.rotation.x = 2.5; head.add(b);
      for (const s of [-1, 1]) head.add(k.sdf(S.limb([0.36 * s, 0.4, 0.05], [0.56 * s, 0.76, 0.08], 0.17, 0.03), m.fur, [[-0.8, 0.1, -0.3], [0.8, 1, 0.4]], 0.045));
      const cap = k.group([0, 0.58, -0.05], k.tube(0.28, 0.28, 0.13, m.c, [0, 0, 0], 16), k.box(0.78, 0.06, 0.78, m.c, [0, 0.16, 0])); (cap.children[1] as THREE.Mesh).rotation.y = PI / 4; const tassel = k.group([0.1, 0.2, 0.1], k.sdf(S.limb([0, 0, 0], [0.38, -0.24, 0.2], 0.03, 0.06), gold, [[-0.1, -0.4, -0.1], [0.55, 0.1, 0.35]], 0.035)); cap.add(tassel); cap.rotation.z = 0.08; head.add(hat(cap));
      const shawl = k.torus(0.33, 0.13, m.c, [0, 0.24, 0]); shawl.rotation.x = PI / 2; body.add(shawl, k.cookie(star(5, 0.09, 0.045), 0.03, gold, [0.12, 0.2, 0.44], 0.01), k.cookie(star(5, 0.07, 0.035), 0.03, gold, [-0.18, 0.24, 0.42], 0.01));
      return ({ a, frame, clip }) => { tassel.rotation.y = sin(a) * 0.3; if (clip === 'idle' && frame === 3) for (const e of eyes) e.scale.set(1, 0.3, 1); else for (const e of eyes) e.scale.set(1, 1, 1); };
    },
  },
];
const WOOL: Record<string, [string, string]> = { wilma: ['#e8799f', '#fff6ec'], bruno: ['#d95f4f', '#ffe08a'], balduin: ['#4f8fc4', '#fff6ec'], grabo: ['#e0a030', '#fff0c0'], gerlinde: ['#5f9ed6', '#ffffff'], ottilie: ['#3f9f8a', '#ffe27a'], eulalia: ['#7a5fc0', '#ffcfe0'] };
/** Wilma's collection: a knitted cap cut to Pip's head, with two holes for ears nobody else has. */
const capped = (l: Look): Look => ({ ...l, name: `${l.name}-muetze`, dress(k, m, head, body, arms) {
  const pose = l.dress(k, m, head, body, arms); for (const o of [...head.children]) if (o.name === 'hat') head.remove(o);
  const [x, y, z] = l.head ?? [0.62, 0.54, 0.54], fluffy = l.name === 'wilma' ? 0.12 : 0, r = x + 0.01 + fluffy, a = k.mat(WOOL[l.name][0], { weight: 1.3 }), b = k.mat(WOOL[l.name][1], { weight: 1.3 }), inner = k.mat('#f7aeb0', { weight: 1.5 });
  const cap = k.group([0, 0.31 + fluffy, -0.03], k.lathe([[r, 0], [r * 1.01, 0.1], [r * 0.93, y * 0.45], [r * 0.7, y * 0.75], [r * 0.36, y * 0.95], [0.01, y]], (_x, q) => (abs(((q * 5.2) % 1) - 0.5) < 0.2 ? b : a))), brim = k.torus(r, 0.075, b, [0, 0.03, 0]); brim.rotation.x = PI / 2; cap.add(brim);
  for (const s of [-1, 1]) cap.add(k.torus(0.25, 0.075, b, [0.45 * s, y * 1.0, 0]), k.ball(0.22, inner, [0.45 * s, y * 1.0, -0.02], [1, 1, 0.3]));
  cap.scale.z = (z + 0.08) / x; cap.rotation.x = -0.14; head.add(cap); return pose;
} });
/** Ottilie's brother: the same family, salt in the fur and a captain's cap. */
const otto: Look = {
  name: 'otto', fur: '#8a7468', belly: '#f3e6d2', dark: '#33506e', a: '#f7f3ea', b: '#3f6f9f', c: '#c9503f', size: 1.14, head: [0.6, 0.5, 0.52], muzzle: [0.3, 0.19, 0.23], feet: '#33506e', nose: '#3a2430',
  mask: (_x, y, z, m) => (y < 0.0 && z > 0.05 ? m.belly : m.fur), body: (_x, y, _z, m) => (y < -0.26 || abs(((y * 5.5 + 9) % 1) - 0.5) < 0.2 ? m.b : m.a),
  dress(k, m, head, body) {
    const white = k.mat('#ffffff', { weight: 1.3 }), gold = k.mat('#ffcf4a', { weight: 2 }), navy = k.mat('#2f4a6e');
    for (const s of [-1, 1]) head.add(k.ball(0.12, m.fur, [0.53 * s, 0.24, -0.02], [1, 1, 0.6]));
    const cap = k.group([0.05, 0.46, -0.02], k.tube(0.43, 0.45, 0.14, navy, [0, 0, 0], 20), k.lathe([[0.43, 0.12], [0.58, 0.24], [0.5, 0.34], [0.01, 0.36]], white), k.box(0.52, 0.05, 0.3, navy, [0, 0.03, 0.46]), k.cookie(star(5, 0.12, 0.06), 0.05, gold, [0, 0.13, 0.46], 0.01)); cap.rotation.set(-0.1, 0, -0.1); head.add(cap);
    head.add(k.sdf(S.melt(0.08, S.egg(-0.2, -0.27, 0.36, 0.17, 0.1, 0.13), S.egg(0.2, -0.27, 0.36, 0.17, 0.1, 0.13), S.egg(0, -0.36, 0.33, 0.2, 0.12, 0.14)), white, [[-0.5, -0.6, 0.05], [0.5, 0, 0.65]], 0.04));
    const scarf = k.torus(0.31, 0.1, m.c, [0, 0.27, 0.02]); scarf.rotation.x = PI / 2; body.add(scarf, k.cookie([[-0.1, 0.06], [0.1, 0.06], [0.04, -0.24], [-0.12, -0.2]], 0.06, m.c, [0.14, 0.2, 0.36], 0.03));
    const tail = k.group([0, -0.25, -0.28], k.sdf(S.melt(0.1, S.limb([0, 0, 0], [0, -0.1, -0.4], 0.15, 0.1), S.limb([0, -0.1, -0.4], [0, 0.05, -0.72], 0.1, 0.05)), m.fur, [[-0.25, -0.3, -0.9], [0.25, 0.25, 0.2]], 0.045)); body.add(tail);
    return ({ a, clip }) => { tail.rotation.y = sin(a) * (clip === 'walk' ? 0.4 : 0.2); };
  },
};
export { pip, figure, looks };
export default [figure(pip, 'pip'), figure(pip, 'held'), ...looks.flatMap((l) => [figure(l, 'npc'), figure(l, 'held')]), ...looks.map((l) => figure(capped(l), 'npc')), figure(otto, 'npc'), figure(otto, 'held')];
