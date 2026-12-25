import { S, THREE, seeded, star, type Kit, type Paint } from '@sprites';

type O = THREE.Object3D;
const { PI, sin, cos, abs } = Math;
const turnZ = <T extends O>(o: T, a: number) => { o.rotation.z = a; return o; };
/** A disc that looks at the camera. */
export const coin = (k: Kit, r: number, h: number, paint: Paint, at: [number, number, number], sides = 20) => { const t = k.tube(r, r, h, paint, [0, -h / 2, 0], sides); t.rotation.x = PI / 2; return k.group(at, t); };
export const GROUP = ['#ffc83d', '#ff6f91', '#5fc8f0', '#8fdc6a'];

export function eyes(k: Kit, x: number, y: number, z: number, r = 0.07, shut = false) {
  const ink = k.mat('#2f1b33', { flat: true, weight: 4 }), shine = k.mat('#ffffff', { flat: true, weight: 4 }), g = k.group([0, y, z]);
  for (const s of [-1, 1]) if (shut) { const a = k.geo(new THREE.TorusGeometry(r, r * 0.38, 6, 10, PI), ink, [x * s, 0, 0]); g.add(a); } else g.add(k.ball(r, ink, [x * s, 0, 0], [0.9, 1.2, 0.5]), k.ball(r * 0.36, shine, [x * s - r * 0.3, r * 0.5, r * 0.5]));
  return g;
}
const cheeks = (k: Kit, x: number, y: number, z: number, r = 0.07) => { const m = k.mat('#ff9aa8', { flat: true, weight: 2 }); return k.group([0, y, z], k.ball(r, m, [x, 0, 0], [1.2, 0.8, 0.4]), k.ball(r, m, [-x, 0, 0], [1.2, 0.8, 0.4])); };

const wood = (k: Kit, base: string, dark: string, seed = 0): Paint => { const a = k.mat(base), b = k.mat(dark); return (x, y, z) => (sin(x * 2.1 + seed + sin(z * 7 + seed) * 0.8) * sin(z * 11 + seed * 3 + sin(x * 1.3) * 1.2) > 0.72 ? b : a); };

export function plank(k: Kit, long: number, kind: 'brett' | 'eis' | 'honig' = 'brett') {
  const g = k.group(), h = long / 2;
  if (kind === 'eis') {
    const ice = k.mat(['#6f9fd6', '#93c4ec', '#b9e2fa', '#ddf4ff', '#ffffff']), shine = k.mat('#ffffff', { flat: true }), snow = k.mat('#f4f8ff');
    g.add(k.sdf(S.box(0, 0, 0, h, 0.16, 0.55, 0.07), (x, _y, z) => (abs(((x + z * 0.8 + 9) % 0.9) - 0.3) < 0.05 ? shine : ice), [[-h - 0.1, -0.25, -0.65], [h + 0.1, 0.25, 0.65]], 0.07));
    for (const x of [-h * 0.72, -h * 0.2, h * 0.35, h * 0.8]) { const c = k.tube(0.02, 0.085, 0.3 + abs(sin(x * 5)) * 0.18, ice, [x, 0, 0.42], 8); c.position.y = -0.46; g.add(c); }
    g.add(k.ball(0.13, snow, [-h + 0.06, 0.1, 0.2], [1.2, 1, 1.8]), k.ball(0.13, snow, [h - 0.06, 0.1, -0.1], [1.2, 1, 2.4]));
    return g;
  }
  g.add(k.sdf(S.box(0, 0, 0, h, 0.16, 0.55, 0.05), wood(k, '#d99a5b', '#b87541', long), [[-h - 0.1, -0.25, -0.65], [h + 0.1, 0.25, 0.65]], 0.07));
  if (kind === 'honig') {
    const honey = k.mat(['#c46a12', '#e08a1c', '#f7b02c', '#ffd35e', '#fff1b0']), drop = [-0.8, -0.35, 0.2, 0.66].map((x, i) => S.limb([x * h, 0.12, 0.5], [x * h, -0.1 - (i % 3) * 0.13, 0.56], 0.13, 0.1));
    g.add(k.sdf(S.melt(0.12, S.box(0, 0.16, 0, h - 0.06, 0.09, 0.54, 0.08), ...drop), honey, [[-h - 0.05, -0.6, -0.7], [h + 0.05, 0.35, 0.8]], 0.06)); return g;
  }
  const nail = k.mat('#8f8aa8'), end = k.mat('#f0c48a');
  for (const x of [-h + 0.22, h - 0.22]) g.add(coin(k, 0.075, 0.06, nail, [x, 0, 0.56], 10));
  g.add(k.box(0.05, 0.24, 0.98, end, [-h + 0.005, 0, 0]), k.box(0.05, 0.24, 0.98, end, [h - 0.005, 0, 0]));
  return g;
}

/** A fixed beam. `look` is the world. */
export function beam(k: Kit, w: number, h: number, look: number) {
  const base = ['#8f9a7a', '#e8dcc8', '#8a6a8f', '#7fa39a', '#c9a878', '#8a6248', '#9fb4d8'][look], gap = ['#6f7a60', '#c4ae98', '#6a4d72', '#5f8580', '#a5835a', '#694634', '#7f94bd'][look], a = k.mat(base), b = k.mat(gap), top = k.mat(['#7cc25a', '#f7a8b8', '#c9a0d8', '#8fd0a0', '#a8d468', '#c08a5c', '#f6faff'][look]);
  const long = w >= h, f = S.box(0, 0, 0, w / 2, h / 2, 0.62, 0.08), g = k.group();
  g.add(k.sdf(f, (x, y, z) => { const u = long ? x : y, v = long ? y : x, row = Math.floor((v + 9) / 0.5), m = (((u + (row % 2) * 0.4 + 20) % 0.8) + 0.8) % 0.8; return y > h / 2 - 0.09 ? top : m < 0.07 && z > 0.4 ? b : a; }, [[-w / 2 - 0.12, -h / 2 - 0.12, -0.75], [w / 2 + 0.12, h / 2 + 0.12, 0.75]], 0.09));
  const rnd = seeded(Math.round(w * 10 + h));
  // Grass, icing, dust, reeds, snow: something soft hangs over the edge.
  for (let x = -w / 2 + 0.2; x < w / 2 - 0.1; x += 0.3) g.add(k.ball(0.11 + rnd() * 0.06, top, [x, h / 2 - 0.07, 0.6], [1.3, 1 + rnd() * 0.7, 0.6]));
  return g;
}

export function mushroom(k: Kit) {
  const stem = k.mat('#fbe9cf'), cap = k.mat('#e8483f'), dot = k.mat('#fff3e0'), gill = k.mat('#f3c9a2'), head = k.group([0, -0.14, 0]);
  const dots: [number, number, number][] = [[0, 0.34, 0.2], [-0.5, 0.2, 0.28], [0.48, 0.22, 0.32], [0.12, 0.13, 0.62], [-0.28, 0.25, -0.2], [0.35, 0.28, -0.2], [-0.72, 0.08, 0.1], [0.74, 0.08, 0]];
  head.add(k.sdf(S.cut(S.egg(0, -0.02, 0, 0.92, 0.42, 0.72), S.box(0, -0.42, 0, 2, 0.4, 2, 0.02)), (_x, y) => (y < 0.015 ? gill : cap), [[-1, -0.1, -0.8], [1, 0.5, 0.8]], 0.05));
  for (const [x, y, z] of dots) head.add(k.ball(0.12, dot, [x, y, z], [1.15, 0.7, 1]));
  const foot = k.group([0, 0, 0], k.sdf(S.melt(0.1, S.limb([0, -0.62, 0], [0, -0.1, 0], 0.25, 0.2)), stem, [[-0.4, -0.95, -0.4], [0.4, 0.15, 0.4]], 0.05), eyes(k, 0.1, -0.36, 0.23, 0.05), cheeks(k, 0.18, -0.46, 0.19, 0.045));
  return { root: k.group([0, 0, 0], foot, head), head };
}

export function crate(k: Kit) {
  const g = k.group(), light = k.mat('#e9b566'), dark = k.mat('#c48540'), edge = k.mat('#a9682f');
  g.add(k.sdf(S.box(0, 0, 0, 0.47, 0.47, 0.47, 0.03), (_x, y) => (abs(((y + 5) % 0.32) - 0.16) < 0.028 ? edge : light), [[-0.55, -0.55, -0.55], [0.55, 0.55, 0.55]], 0.05));
  for (const s of [-1, 1]) { g.add(k.box(0.13, 1, 0.1, dark, [s * 0.435, 0, 0.47]), k.box(1, 0.13, 0.12, dark, [0, s * 0.435, 0.47]), k.box(0.13, 0.13, 1, dark, [s * 0.44, 0.44, 0])); }
  const slat = turnZ(k.box(1.05, 0.12, 0.07, dark, [0, 0, 0.47]), PI / 4); g.add(slat, k.cookie(star(5, 0.15, 0.07), 0.05, k.mat('#fff0c8', { weight: 2 }), [0, 0, 0.55]));
  return g;
}

export function seesaw(k: Kit) {
  const a = k.mat('#6fc7b5'), b = k.mat('#fff1d6'), steel = k.mat('#f0a04a'), dark = k.mat('#8a5a8f'), board = k.group();
  board.add(k.sdf(S.box(0, 0, 0, 2, 0.13, 0.55, 0.06), (x) => (Math.floor((x + 10) / 0.5) % 2 ? a : b), [[-2.1, -0.2, -0.65], [2.1, 0.2, 0.65]], 0.07), coin(k, 0.17, 0.14, steel, [0, 0, 0.58], 14));
  const post = k.group([0, 0, 0], k.cookie([[-0.42, -0.85], [0.42, -0.85], [0.08, 0], [-0.08, 0]], 0.5, dark, [0, 0, -0.15], 0.05));
  return { board, post };
}

export function biscuit(k: Kit) {
  const dough = k.mat('#e8a95a'), hole = k.mat('#a8672c', { weight: 2 }), icing = k.mat(['#d9698a', '#f088a4', '#ffa9bd', '#ffc9d5', '#fff0f3']), bumps = [];
  for (let y = -0.66; y < 0.7; y += 0.22) for (const z of [-0.4, 0.4]) bumps.push(S.limb([-0.05, y, z], [0.05, y, z], 0.11));
  const g = k.group([0, 0, 0], k.sdf(S.melt(0.04, S.box(0, 0, 0, 0.13, 0.7, 0.4, 0.05), ...bumps), dough, [[-0.25, -0.85, -0.6], [0.25, 0.85, 0.6]], 0.05));
  for (let i = 0; i < 3; i++) g.add(k.ball(0.05, hole, [0, -0.4 + i * 0.4, 0.5]));
  g.add(k.box(0.3, 0.2, 0.86, icing, [0, 0.66, 0])); return g;
}

export function caterpillar(k: Kit) {
  const a = k.mat('#8ed04b'), b = k.mat('#5fb04a'), foot = k.mat('#f7a03c'), face = k.mat('#ffd95e'), nose = k.mat('#e85a5a', { weight: 3 }), horn = k.mat('#4a7a3a'), root = k.group(), rings: O[] = [];
  for (let i = 0; i < 6; i++) { const r = k.group([-1.24 + i * 0.44, 0, 0], k.ball(0.34, i % 2 ? a : b, [0, 0, 0], [0.92, 0.95, 1.6]), k.ball(0.1, foot, [0, -0.33, 0.32], [1, 0.9, 1.1])); rings.push(r); root.add(r); }
  const head = k.group([1.22, 0.02, 0.22], k.ball(0.38, face, [0, 0, 0], [1, 1, 0.95]), k.ball(0.08, nose, [0.2, -0.04, 0.34]), eyes(k, 0.13, 0.08, 0.34, 0.06), cheeks(k, 0.24, -0.1, 0.27, 0.05));
  for (const s of [-1, 1]) head.add(k.geo(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 6), horn, [s * 0.14, 0.42, 0]), k.ball(0.075, nose, [s * 0.14, 0.57, 0]));
  root.add(head); return { root, rings, head };
}

export function frog(k: Kit) {
  const skin = k.mat('#4fb86a'), belly = k.mat('#d9efa0'), mouth = k.mat('#a8324f', { flat: true }), tongue = k.mat('#ff8fa3'), white = k.mat('#ffffff'), ink = k.mat('#2f1b33', { flat: true, weight: 3 }), lily = k.mat('#2f8f63'), root = k.group();
  const body = k.sdf(S.cut(S.melt(0.14, S.egg(0, -0.05, 0, 0.66, 0.6, 0.6), S.ball(-0.4, 0.34, 0.12, 0.2), S.ball(0.4, 0.34, 0.12, 0.2)), S.egg(0, 0.62, 0.1, 0.36, 0.44, 0.44)), (x, y, z) => (Math.hypot(x, (y - 0.62) * 0.8, z - 0.1) < 0.39 ? mouth : y < 0.05 && z > 0.25 && abs(x) < 0.36 ? belly : skin), [[-0.8, -0.75, -0.75], [0.8, 0.8, 0.8]], 0.05);
  const jaw = k.group([0, 0, 0], body); root.add(jaw, k.ball(0.2, tongue, [0, 0.22, 0.12], [1.1, 0.5, 1.1]));
  for (const s of [-1, 1]) root.add(k.ball(0.14, white, [s * 0.42, 0.42, 0.26]), k.ball(0.075, ink, [s * 0.42, 0.42, 0.38]), k.sdf(S.melt(0.05, S.limb([s * 0.5, -0.42, 0.2], [s * 0.72, -0.56, 0.3], 0.13, 0.09), S.ball(s * 0.82, -0.6, 0.32, 0.07), S.ball(s * 0.68, -0.64, 0.38, 0.07)), skin, [[-1, -0.8, 0], [1, -0.2, 0.55]], 0.05));
  root.add(cheeks(k, 0.42, 0.12, 0.5, 0.08), k.group([0, -0.62, 0], k.tube(0.78, 0.82, 0.07, lily, [0, -0.05, 0], 18)));
  return { root, jaw };
}

export function bubble(k: Kit) {
  const rim = k.mat(['#8fd6f5', '#a8e2fb', '#c4eeff', '#e2f8ff', '#ffffff'], { flat: true }), pink = k.mat('#ffc4e6', { flat: true }), shine = k.mat('#ffffff', { flat: true }), g = k.group();
  g.add(k.geo(new THREE.TorusGeometry(0.47, 0.035, 8, 40), (x, y) => (x - y > 0.3 ? pink : rim)), k.geo(new THREE.TorusGeometry(0.32, 0.045, 8, 12, PI * 0.42), shine, [0, 0, 0.2]), k.ball(0.06, shine, [-0.28, -0.12, 0.2]));
  (g.children[1] as O).rotation.z = PI * 0.52; return g;
}

export function puffer(k: Kit) {
  const skin = k.mat('#ffa63f'), pale = k.mat('#fff0cf'), fin = k.mat('#f0703c'), lip = k.mat('#ff8a9a'), hole = k.mat('#7a2a48', { flat: true }), root = k.group(), body = k.group();
  body.add(k.sdf(S.egg(0, 0, 0, 0.58, 0.54, 0.55), (_x, y) => (y < -0.1 ? pale : skin), [[-0.7, -0.65, -0.65], [0.7, 0.65, 0.65]], 0.06));
  for (let i = 0; i < 14; i++) { const a = i * 2.4, y = -0.75 + (i / 13) * 1.5, r = Math.sqrt(Math.max(0, 1 - y * y)), v = new THREE.Vector3(cos(a) * r, y, sin(a) * r); if (v.x > 0.72 || v.z < -0.4) continue; const c = k.tube(0.06, 0.005, 0.17, fin, [0, 0, 0], 6); c.position.copy(v).multiplyScalar(0.53); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); body.add(c); }
  const mouth = k.geo(new THREE.TorusGeometry(0.13, 0.07, 8, 16), lip, [0.6, 0, 0.05]); mouth.rotation.y = PI / 2 - 0.35; body.add(mouth, k.ball(0.11, hole, [0.6, 0, 0.05]));
  const white = k.mat('#ffffff'), ink = k.mat('#2f1b33', { flat: true, weight: 3 }); body.add(k.ball(0.15, white, [0.22, 0.2, 0.44]), k.ball(0.08, ink, [0.27, 0.2, 0.57]), k.ball(0.08, k.mat('#ff8a7a', { flat: true }), [0.2, -0.03, 0.53], [1.3, 0.8, 0.4]));
  const tail = k.group([-0.52, 0, 0], k.cookie([[0, 0], [-0.34, 0.3], [-0.26, 0], [-0.34, -0.3]], 0.1, fin)), side = k.group([-0.06, -0.12, 0.52], k.cookie([[0, 0.1], [-0.28, 0.16], [-0.3, -0.12], [0, -0.1]], 0.05, fin)); root.add(body, tail, side);
  return { root, body, tail, side };
}

export function molehill(k: Kit) {
  const earth = k.mat('#8a5a3c'), dark = k.mat('#2e1a26', { flat: true }), clod = k.mat('#a8734a'), rnd = seeded(5), root = k.group();
  root.add(k.sdf(S.cut(S.egg(0, -0.36, 0, 0.88, 0.5, 0.78), S.egg(0, 0.24, 0, 0.6, 0.34, 0.52)), (x, y, z) => ((x / 0.6) ** 2 + ((y - 0.24) / 0.34) ** 2 + (z / 0.52) ** 2 < 1.12 ? dark : earth), [[-1, -0.45, -0.9], [1, 0.3, 0.9]], 0.05));
  for (let i = 0; i < 13; i++) { const a = i * 0.483 * 1.0 + rnd() * 0.2; root.add(k.ball(0.09 + rnd() * 0.06, clod, [cos(a * 1.0) * 0.72, -0.12 + rnd() * 0.08, sin(a) * 0.62])); }
  const fur = k.mat('#5b4a66'), pink = k.mat('#ff9fae'), mole = k.group([0, -0.55, 0], k.sdf(S.egg(0, 0, 0, 0.36, 0.42, 0.33), fur, [[-0.5, -0.5, -0.45], [0.5, 0.5, 0.45]], 0.05), k.ball(0.11, pink, [0, 0.08, 0.36], [1.1, 0.85, 1]), eyes(k, 0.15, 0.2, 0.28, 0.045), k.ball(0.11, pink, [-0.34, -0.02, 0.28], [1, 0.7, 0.7]), k.ball(0.11, pink, [0.34, -0.02, 0.28], [1, 0.7, 0.7]));
  const lamp = k.mat('#ffd95e', { flat: true }); mole.add(k.ball(0.3, k.mat('#e8584a'), [0, 0.24, 0], [1.05, 0.75, 1.05]), k.ball(0.09, lamp, [0, 0.4, 0.24])); root.add(mole); return { root, mole };
}

export function walnut(k: Kit) {
  const a = k.mat('#b9824f'), b = k.mat('#8f5c36');
  return k.group([0, 0, 0], k.sdf((x, y, z) => Math.hypot(x, y, z) - 0.43 - sin(Math.atan2(y, x) * 7 + z * 6) * 0.018, (x, y, z) => (abs(x * 0.9 + sin(y * 9) * 0.03) < 0.04 || sin(Math.atan2(y, x) * 7 + z * 7 + sin(z * 12)) > 0.78 ? b : a), [[-0.55, -0.55, -0.55], [0.55, 0.55, 0.55]], 0.045), k.ball(0.07, b, [0, 0.45, 0]));
}

export function button(k: Kit, g: number) {
  const base = k.mat('#6a5a7a'), col = k.mat(GROUP[g]), cap = k.group([0, 0.08, 0], k.sdf(S.egg(0, 0, 0, 0.38, 0.17, 0.42), col, [[-0.5, -0.25, -0.5], [0.5, 0.25, 0.5]], 0.04));
  return { root: k.group([0, 0, 0], k.sdf(S.box(0, -0.06, 0, 0.5, 0.08, 0.55, 0.05), base, [[-0.6, -0.2, -0.65], [0.6, 0.1, 0.65]], 0.05), cap), cap };
}
export function gate(k: Kit, h: number, g: number) {
  const col = k.mat(GROUP[g]), pale = k.mat('#fff4e0'), knob = k.mat(GROUP[g]);
  return k.group([0, 0, 0], k.sdf(S.box(0, 0, 0, 0.18, h / 2, 0.5, 0.08), (_x, y, z) => ((((y + z * 0.4 + 20) % 0.8) + 0.8) % 0.8 < 0.4 ? col : pale), [[-0.3, -h / 2 - 0.1, -0.6], [0.3, h / 2 + 0.1, 0.6]], 0.07), k.ball(0.22, knob, [0, h / 2, 0.15]), k.ball(0.22, knob, [0, -h / 2, 0.15]));
}
/** A mill wheel with four paddles and little buckets; `post` holds it. */
export function wheel(k: Kit) {
  const paint = wood(k, '#e0a860', '#bd7f45', 3), rim = k.mat('#c98d4f'), tip = k.mat('#ff8fa8'), wheel = k.group(), post = k.group();
  for (const a of [0, PI / 2]) wheel.add(turnZ(k.group([0, 0, 0], k.sdf(S.box(0, 0, 0, 1.5, 0.12, 0.5, 0.05), paint, [[-1.6, -0.2, -0.6], [1.6, 0.2, 0.6]], 0.07), ...[-1, 1].map((s) => k.box(0.16, 0.3, 1.04, tip, [s * 1.42, 0, 0]))), a));
  wheel.add(k.geo(new THREE.TorusGeometry(0.92, 0.055, 6, 28), rim, [0, 0, 0.3]), k.geo(new THREE.TorusGeometry(0.92, 0.055, 6, 28), rim, [0, 0, -0.3]), coin(k, 0.4, 0.16, k.mat('#b87541'), [0, 0, 0.5]), coin(k, 0.26, 0.1, k.mat('#ffd84f'), [0, 0, 0.6]));
  const face = eyes(k, 0.1, 0.03, 0.68, 0.05); wheel.add(face); post.add(k.box(0.3, 0.3, 0.9, k.mat('#8f8aa8'), [0, 0, -0.95]));
  return { wheel, post };
}
/** A cuckoo clock. The bird sits inside and shoots out sideways. */
export function cuckoo(k: Kit) {
  const wall = wood(k, '#c98a58', '#a86c40', 5), roof = k.mat('#e8584a'), leaf = k.mat('#7cc25a'), house = k.group(), bird = k.group(), swing = k.group([0, -0.5, 0.2]);
  house.add(k.sdf(S.box(0, -0.06, 0, 0.44, 0.48, 0.42, 0.06), wall, [[-0.6, -0.7, -0.6], [0.6, 0.6, 0.6]], 0.06), coin(k, 0.29, 0.06, k.mat('#fff3df'), [0, 0, 0.43], 18), k.box(0.05, 0.2, 0.04, k.mat('#3a2546', { flat: true, weight: 3 }), [0, 0.08, 0.5]), k.box(0.15, 0.05, 0.04, k.mat('#3a2546', { flat: true, weight: 3 }), [0.06, 0, 0.5]));
  for (const s of [-1, 1]) { const r = k.sdf(S.box(0, 0, 0, 0.42, 0.075, 0.52, 0.04), roof, [[-0.5, -0.14, -0.6], [0.5, 0.14, 0.6]], 0.06); r.position.set(s * 0.27, 0.5, 0); r.rotation.z = -s * 0.62; house.add(r, k.ball(0.1, leaf, [s * 0.4, 0.3, 0.46], [1.3, 0.8, 0.5])); }
  const blue = k.mat('#5fb8f0'), pale = k.mat('#e8f7ff'); bird.add(k.ball(0.3, blue, [0.12, 0, 0], [1.1, 1, 1]), k.ball(0.17, pale, [0.2, -0.09, 0.17]), k.tube(0.09, 0.01, 0.24, k.mat('#ffb03a'), [0, 0, 0], 8), k.ball(0.1, blue, [0.06, 0.3, 0], [0.7, 1.4, 0.7]), k.box(0.5, 0.09, 0.12, k.mat('#8f8aa8'), [-0.36, -0.06, 0]));
  const beak = bird.children[2]; beak.rotation.z = -PI / 2; beak.position.set(0.4, 0, 0.06); bird.add(k.ball(0.055, k.mat('#2f1b33', { flat: true, weight: 4 }), [0.24, 0.08, 0.27], [0.9, 1.2, 0.5]));
  swing.add(k.box(0.05, 0.4, 0.05, k.mat('#ffd84f'), [0, -0.2, 0]), k.ball(0.11, k.mat('#ffd84f'), [0, -0.42, 0]));
  return { house, bird, swing };
}

export function puddle(k: Kit, w: number) {
  const a = k.mat(['#3a7fc4', '#4f9ddb', '#66b8ec', '#9adcf8', '#e8fbff']), foam = k.mat('#dff7ff', { flat: true }), pad = k.mat('#4fae62'), bloom = k.mat('#ff9ec4'), core = k.mat('#ffe27a');
  const g = k.group([0, 0, 0], k.sdf(S.box(0, -0.06, 0.1, w / 2, 0.13, 1.35, 0.12), (x, _y, z) => (sin(x * 3 + z * 5) * sin(z * 7 - x) > 0.82 ? foam : a), [[-w / 2 - 0.1, -0.3, -1.4], [w / 2 + 0.1, 0.2, 1.6]], 0.09));
  for (let x = -w / 2 + 0.7, i = 0; x < w / 2 - 0.3; x += 1.5, i++) { g.add(k.tube(0.38, 0.38, 0.05, pad, [x, 0.06, i % 2 ? 0.7 : -0.5], 14)); if (i % 2 === 0) { for (let j = 0; j < 5; j++) g.add(k.ball(0.1, bloom, [x + cos(j * 1.257) * 0.13, 0.18, -0.5 + sin(j * 1.257) * 0.13], [1, 1.2, 1])); g.add(k.ball(0.07, core, [x, 0.26, -0.5])); } }
  return g;
}
export function balloon(k: Kit) { const a = k.mat(['#c43a6a', '#e8547f', '#ff7a9c', '#ffb0c2', '#ffffff']); return k.group([0, 0, 0], k.sdf(S.melt(0.12, S.egg(0, 0.03, 0, 0.47, 0.54, 0.47), S.ball(0, -0.52, 0, 0.07)), a, [[-0.6, -0.7, -0.6], [0.6, 0.7, 0.6]], 0.05)); }
export const hook = (k: Kit) => { const m = k.mat('#8f8aa8'), r = k.geo(new THREE.TorusGeometry(0.13, 0.045, 8, 16), m, [0, 0.05, 0.1]); return k.group([0, 0, 0], r, coin(k, 0.16, 0.1, k.mat('#d99a5b'), [0, 0.2, 0], 12)); };

export function ledge(k: Kit, dir: number) {
  const bark = k.mat('#9a6a48'), moss = k.mat('#7cc25a'), ring = k.mat('#f0c48a'), sign = k.mat('#ffe9b0'), red = k.mat('#e8584a', { weight: 2 }), g = k.group();
  const log = k.geo(new THREE.CylinderGeometry(0.2, 0.2, 1.4, 16), bark, [0, -0.2, 0]); log.rotation.z = PI / 2; log.scale.z = 2.6; g.add(log, k.sdf(S.box(0, -0.03, 0, 0.66, 0.05, 0.52, 0.05), moss, [[-0.8, -0.15, -0.65], [0.8, 0.1, 0.65]], 0.06));
  for (const s of [-1, 1]) { const e = k.geo(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 14), ring, [s * 0.71, -0.2, 0]); e.rotation.z = PI / 2; e.scale.z = 2.6; g.add(e); }
  g.add(k.box(0.07, 0.95, 0.07, bark, [-dir * 0.5, 0.42, -0.5]), k.cookie([[-0.3 * dir, 0.14], [0.14 * dir, 0.14], [0.36 * dir, 0], [0.14 * dir, -0.14], [-0.3 * dir, -0.14]], 0.07, sign, [-dir * 0.5, 0.95, -0.46]), k.ball(0.06, red, [-dir * 0.5, 0.95, -0.38]));
  return g;
}
export function nest(k: Kit) {
  const reed = k.mat('#c98d4f'), reed2 = k.mat('#a86a38'), cols = ['#e8602c', '#f59a2c', '#ffc83d', '#c9402f', '#f5b52c'].map((c) => k.mat(c)), rnd = seeded(9), root = k.group(), heap = k.group([0, 0.2, 0]);
  root.add(k.sdf(S.cut(S.egg(0, 0.18, 0, 0.98, 0.44, 0.82), S.box(0, 0.62, 0, 2, 0.4, 2, 0.02)), (x, y, z) => ((Math.floor(Math.atan2(z, x) * 5 + 40) + Math.floor((y + 5) / 0.12)) % 2 ? reed : reed2), [[-1.05, -0.35, -0.9], [1.05, 0.3, 0.9]], 0.055));
  heap.add(k.ball(0.72, cols[1], [0, 0.02, 0], [1.1, 0.62, 0.95]));
  for (let i = 0; i < 34; i++) { const a = i * 2.4, r = Math.sqrt(i / 34), x = cos(a) * r * 0.8, z = sin(a) * r * 0.66, leaf = k.cookie([[0, -0.17], [0.13, 0], [0, 0.19], [-0.13, 0]], 0.03, cols[i % 5], [x, 0.44 * Math.sqrt(1 - r * r * 0.9) + 0.03, z], 0.01); leaf.rotation.set(-1.1 + rnd(), rnd() * 2 - 1, rnd() * 6); heap.add(leaf); }
  root.add(heap); return { root, heap };
}
export function berry(k: Kit) {
  const red = k.mat(['#a81f45', '#cf2f50', '#f0476a', '#ff8a9a', '#ffe0e0']), seed = k.mat('#ffe27a', { flat: true, weight: 2 }), leaf = k.mat('#5fb04a'), g = k.group([0, 0, 0], k.sdf(S.melt(0.12, S.ball(0, 0.03, 0, 0.21), S.ball(0, -0.18, 0, 0.09)), red, [[-0.3, -0.35, -0.3], [0.3, 0.3, 0.3]], 0.035));
  for (const [x, y] of [[-0.09, 0.02], [0.08, 0.05], [0, -0.12]]) g.add(k.ball(0.028, seed, [x, y, 0.2])); for (let i = 0; i < 5; i++) g.add(k.ball(0.08, leaf, [cos(i * 1.257) * 0.11, 0.2, sin(i * 1.257) * 0.11], [1.2, 0.4, 1])); return g;
}
