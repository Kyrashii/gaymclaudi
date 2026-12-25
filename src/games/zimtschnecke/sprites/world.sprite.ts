import { S, THREE, seeded, sheet, type Kit, type SheetDef } from '@sprites';
import type { PlaceId } from '../sim/data';
import { critter, type V3 } from './parts';
import { LOOKS, NELKE } from './guests.sprite';

const { sin, cos, PI, abs, hypot, atan2 } = Math;
const mod = (a: number, n: number) => ((a % n) + n) % n;

/* ------------------------------------------------ Zimta */
/** The shell is a giant cinnamon roll with icing on top. */
export function shell(k: Kit, r: number, depth: number, at: V3, colors = ['#e8a863', '#a3532f', '#fff4e2']) {
  const dough = k.mat(colors[0]), line = k.mat(colors[1], { soft: true }), ice = k.mat(colors[2]);
  const drip = (x: number, y: number) => { const a = atan2(y, x); return hypot(x, y) > r * (0.7 + 0.13 * sin(a * 7) + 0.05 * sin(a * 3 + 1)) && y > r * (0.12 + sin(x * 5) * 0.12); };
  return k.sdf(
    (x, y, z) => { const d = hypot(x, y), q = atan2(y, x) / (PI * 2), ring = abs(mod((d / r) * 2.7 - q, 1) - 0.5), dome = depth * Math.sqrt(Math.max(0, 1 - (d / r) ** 2 * 0.72)); return Math.max(d - r, (abs(z) - dome + (ring < 0.12 ? 0.07 * r : 0) - (drip(x, y) ? 0.035 : 0)) * 0.8); },
    (x, y) => { const d = hypot(x, y), q = atan2(y, x) / (PI * 2); return drip(x, y) ? ice : abs(mod((d / r) * 2.7 - q, 1) - 0.5) < 0.13 ? line : dough; },
    [[-r - 0.15, -r - 0.15, -depth - 0.15], [r + 0.15, r + 0.15, depth + 0.15]], 0.05, at);
}
export type Hat = 'kranz' | 'blume' | 'sonne' | 'laterne' | 'muetze' | 'stern';
/** Head and neck, looking to the right and a little towards the viewer. */
export function zimtaHead(k: Kit, hat: Hat | null, fur = '#f7d9ae') {
  const skin = k.mat(fur), belly = k.mat('#fff0d6'), eye = k.mat('#3a2030', { flat: true, weight: 3, soft: true }), shine = k.mat('#ffffff', { flat: true, weight: 9, soft: true }), pink = k.mat('#f58f98', { weight: 1.4, soft: true });
  const g = k.group([0, 0, 0]);
  g.add(k.sdf(S.melt(0.3, S.egg(0, 0.1, 0.05, 0.66, 0.54, 0.58), S.egg(0.05, -0.12, 0.34, 0.42, 0.28, 0.36)), (_x, y, z) => (y < -0.12 && z > 0.1 ? belly : skin), [[-0.9, -0.8, -0.8], [0.9, 0.9, 0.95]], 0.05));
  const stalks = [-1, 1].map((s) => { const e = k.group([0.27 * s, 0.5, 0.1], k.sdf(S.limb([0, -0.05, 0], [0.1 * s, 0.52, 0], 0.09, 0.075), skin, [[-0.4, -0.3, -0.3], [0.4, 0.8, 0.3]], 0.04), k.ball(0.15, skin, [0.11 * s, 0.6, 0])); g.add(e); return e; });
  const lids = [-1, 1].map((s) => { const e = k.ball(0.12, eye, [0.29 * s, 0.14, 0.56], [0.95, 1.4, 0.5]); g.add(e, k.ball(0.035, shine, [0.29 * s - 0.04, 0.23, 0.63]), k.ball(0.12, pink, [0.47 * s, -0.07, 0.5], [1.1, 0.65, 0.5])); return e; });
  g.add(k.geo(new THREE.TorusGeometry(0.11, 0.028, 8, 20, PI).rotateZ(PI), eye, [0.03, -0.05, 0.71]));
  if (hat === 'blume') { const p = k.mat('#ff9dbd'), y = k.mat('#ffd84f'); const f = k.group([-0.4, 0.5, 0.35], ...[0, 1, 2, 3, 4].map((i) => k.ball(0.12, p, [cos(i * 1.257) * 0.14, sin(i * 1.257) * 0.14, 0], [1, 1, 0.5])), k.ball(0.09, y, [0, 0, 0.06])); g.add(f); }
  if (hat === 'sonne') { const c = k.mat('#f2d38a'), b = k.mat('#e2604f'); g.add(k.tube(0.86, 0.84, 0.07, c, [0, 0.46, 0], 30), k.tube(0.46, 0.4, 0.34, (_x, y) => (y < 0.13 ? b : c), [0, 0.51, 0], 24)); }
  if (hat === 'laterne') { const l = k.mat(['#e2532f', '#ff8a4a', '#ffb347', '#ffd98a', '#fff6d0'], { glow: 0.9 }), c = k.mat('#6b3a2a'); g.add(k.group([0.62, 0.55, 0.35], k.ball(0.2, l, [0, -0.1, 0], [1, 1.15, 1]), k.tube(0.1, 0.1, 0.06, c, [0, 0.1, 0], 12), k.tube(0.1, 0.1, 0.06, c, [0, -0.36, 0], 12)), k.ball(0.3, k.mat('#b83a42'), [-0.02, 0.6, -0.1], [1.5, 0.45, 1.2])); }
  if (hat === 'muetze') { const c = k.mat('#4f7fc4'), t = k.mat('#fff8ec'); g.add(k.ball(0.62, c, [0, 0.44, -0.06], [1, 0.66, 1]), k.ball(0.18, t, [0, 0.92, -0.06]), k.torus(0.56, 0.12, t, [0, 0.38, -0.02]).rotateX(PI / 2)); }
  if (hat === 'stern') { const s = k.mat('#ffe27a', { glow: 0.7 }), c = k.mat('#4a4596'); g.add(k.tube(0.42, 0.05, 0.86, (x, y, z) => (sin(atan2(z, x) * 3 + y * 9) > 0.8 ? s : c), [-0.02, 0.46, -0.06], 20), k.ball(0.1, s, [-0.02, 1.34, -0.06]), k.tube(0.62, 0.6, 0.06, c, [-0.02, 0.45, -0.06], 26)); }
  if (hat === 'kranz') { const c = ['#ff9dbd', '#fff3f8', '#ffd35e', '#c9a0ff'].map((x) => k.mat(x, { weight: 1.5 })), l = k.mat('#6fb05f'); for (let i = 0; i < 11; i++) { const a = (i / 11) * PI * 2; g.add(k.ball(0.14, c[i % 4], [cos(a) * 0.52, 0.42 + sin(a) * -0.07, sin(a) * 0.48], [1, 0.9, 1]), k.ball(0.1, l, [cos(a + 0.28) * 0.55, 0.36, sin(a + 0.28) * 0.5], [1.3, 0.6, 1])); } }
  return { g, stalks, pose: (a: number, frame: number, blinkAt: number) => { stalks.forEach((e, i) => e.rotation.set(sin(a + i) * 0.1, 0, (i ? -1 : 1) * (0.05 + sin(a + i * 1.2) * 0.12))); lids.forEach((l) => { l.scale.y = frame === blinkAt ? 0.02 : 0.12 * 1.4; }); } };
}
export function zimta(k: Kit, hat: Hat | null, house: boolean) {
  const skin = k.mat('#f7d9ae'), belly = k.mat('#e9bd8c');
  const body = k.sdf(S.melt(0.5, S.limb([-2.6, 0.12, 0], [1.4, 0.32, 0], 0.16, 0.5), S.limb([1.4, 0.4, 0], [2.0, 1.35, 0.1], 0.5, 0.42), S.egg(0, 0.2, 0, 1.9, 0.36, 0.75)), (_x, y) => (y < 0.16 ? belly : skin), [[-3.1, -0.4, -1.1], [2.8, 2.2, 1.1]], 0.08);
  const h = zimtaHead(k, hat); h.g.position.set(2.1, 1.75, 0.2); h.g.rotation.y = 0.42;
  const root = k.group([0, 0, 0], body, h.g), back = k.group([-0.45, 0, 0]);
  const sh = shell(k, 1.62, 0.8, [0, 1.75, 0]); back.add(sh);
  if (house) {
    const w = k.mat('#fff0d4'), wood = k.mat('#a5673f'), red = k.mat('#d9573f'), cr = k.mat('#fff6e6'), glow = k.mat(['#ffb347', '#ffc861', '#ffe08a', '#fff3b8', '#ffffff'], { glow: 0.9, flat: true }), d = k.mat('#5fa394');
    const c = k.group([0, 3.2, 0.05]);
    c.add(k.box(1.75, 0.95, 1.1, w, [0, 0.42, 0]), k.box(1.95, 0.12, 1.3, wood, [0, -0.04, 0]));
    const roof = (s: number) => { const m = k.sdf(S.box(0, 0, 0, 0.68, 0.075, 0.78, 0.05), (x) => (mod(x * 4.4, 1) < 0.18 ? k.mats[red.id - 1] : red), [[-0.8, -0.2, -0.9], [0.8, 0.2, 0.9]], 0.04, [0.5 * s, 1.2, 0]); m.rotation.z = -s * 0.68; return m; };
    c.add(roof(-1), roof(1), k.cookie([[-0.86, 0], [0.86, 0], [0, 0.66]], 1, w, [0, 0.88, 0], 0));
    c.add(k.box(0.36, 0.62, 0.06, d, [0.48, 0.32, 0.57]), k.box(0.52, 0.42, 0.06, glow, [-0.34, 0.5, 0.56]), k.box(0.6, 0.07, 0.12, wood, [-0.34, 0.26, 0.6]), k.box(0.05, 0.42, 0.08, wood, [-0.34, 0.5, 0.58]), k.ball(0.16, glow, [0, 1.12, 0.52], [1, 1, 0.3]));
    c.add(k.sdf(S.box(0, 0, 0, 0.86, 0.05, 0.26, 0.04), (x) => (mod(x * 3 + 0.5, 1) < 0.5 ? red : cr), [[-1, -0.2, -0.4], [1, 0.2, 0.4]], 0.035, [0, 0.82, 0.74]));
    c.add(k.box(0.26, 0.6, 0.26, k.mat('#a5523f'), [-0.6, 1.55, -0.2]), k.box(0.34, 0.1, 0.34, cr, [-0.6, 1.86, -0.2]));
    back.add(c);
    // A little ladder and flower boxes, so somebody clearly lives here.
    for (const x of [-0.13, 0.13]) { const l = k.box(0.05, 1.5, 0.05, wood, [0.5 + x, 2.5, 0.72]); l.rotation.x = -0.16; back.add(l); }
    for (let i = 0; i < 5; i++) back.add(k.box(0.28, 0.05, 0.05, wood, [0.5, 1.95 + i * 0.27, 0.8 - i * 0.043]));
    [-0.56, -0.34, -0.12].forEach((x, i) => c.add(k.ball(0.09, k.mat(['#ff9dbd', '#ffe08a', '#c9bfff'][i]), [x, 0.33, 0.68])));
  }
  root.add(back);
  return { root, body, back, head: h, pose: (a: number, frame: number, blinkAt: number) => { body.scale.set(1 + sin(a) * 0.035, 1 - sin(a) * 0.05, 1); back.position.y = sin(a + 0.6) * 0.05; back.rotation.z = sin(a) * 0.02; h.g.position.set(2.1 + sin(a) * 0.1, 1.75 + sin(a + 1.2) * 0.07, 0.2); h.g.rotation.z = sin(a) * 0.04; h.pose(a, frame, blinkAt); } };
}
export const HATS: Record<PlaceId, Hat> = { wald: 'blume', bucht: 'sonne', stadt: 'laterne', berg: 'muetze', sterne: 'stern', blueten: 'kranz' };
export const PLACES = Object.keys(HATS) as PlaceId[];
const heads = PLACES.map((p) => sheet({ name: `z-${p}`, scale: 27, canvas: [72, 96], pitch: 10, centerY: 0.3, clips: { idle: { frames: 6, fps: 5 } }, build(k) {
  const h = zimtaHead(k, HATS[p]), skin = k.mat('#f7d9ae'); h.g.rotation.y = -0.4;
  const neck = k.sdf(S.limb([0.35, -1.6, -0.3], [0, -0.1, 0], 0.5, 0.4), skin, [[-0.7, -2.1, -1], [1.1, 0.5, 0.7]], 0.07), root = k.group([0, 0, 0], neck, h.g);
  return { root, pose: ({ a, frame }) => { h.pose(a, frame, 4); h.g.position.set(sin(a) * 0.04, sin(a) * 0.05, 0); h.g.rotation.z = sin(a) * 0.05; } };
} }));
const dome = sheet({ name: 'haus', scale: 27, canvas: [200, 200], pitch: 4, centerY: 0, build: (k) => ({ root: k.group([0, 0, 0], shell(k, 3.4, 1.4, [0, 0, 0])) }) });

/* ------------------------------------------------ landscapes behind the café */
const W = 272, H = 120, SC = 20;
type Scene = (k: Kit, add: (...o: THREE.Object3D[]) => void, r: () => number) => void;
const hill = (k: Kit, x: number, z: number, w: number, h: number, m: ReturnType<Kit['mat']> | ((x: number, y: number, z: number) => ReturnType<Kit['mat']>)) => k.geo(new THREE.SphereGeometry(1, 48, 32).scale(w, h, 1.4), m, [x, 0, z]);
const SCENES: Record<PlaceId, Scene> = {
  wald(k, add, r) {
    const f = k.mat('#8fcfa0', { soft: true }), g = k.mat('#7cc474'), tr = [k.mat('#5fb06a'), k.mat('#7fc463'), k.mat('#a3cf5f')], bark = k.mat('#8a5a48'), far = [k.mat('#9fd6b8', { soft: true }), k.mat('#8ccaa9', { soft: true })];
    add(hill(k, -4, -7, 5, 2.6, far[0]), hill(k, 4, -7.5, 5.4, 3, far[1]), hill(k, 0, -6, 7, 1.6, f), hill(k, -5, -2, 5, 1, g), hill(k, 5, -2, 5, 1.2, g));
    for (let i = 0; i < 15; i++) { const x = -6.6 + i * 0.95 + r() * 0.4, z = -1.5 - r() * 3, s = 0.7 + r() * 0.6, b = 0.6 + r() * 0.3; if (i % 4 === 1) { for (let j = 0; j < 3; j++) add(k.tube((0.62 - j * 0.15) * s, 0.04, 0.8 * s, tr[0], [x, b + (0.3 + j * 0.5) * s, z], 14)); } else add(k.sdf(S.melt(0.15, S.ball(0, 1.3, 0, 0.55), S.ball(-0.4, 1.0, 0.1, 0.4), S.ball(0.42, 1.05, 0.05, 0.42)), tr[i % 3], [[-1, 0.4, -0.8], [1, 2, 0.8]], 0.08, [x, b - 0.2, z])); add(k.tube(0.09, 0.08, 1, bark, [x, b - 0.2, z], 8)); }
    for (let i = 0; i < 16; i++) add(k.ball(0.075, k.mat(['#ff9dbd', '#fff3b8', '#ffffff'][i % 3], { weight: 2 }), [-6.5 + r() * 13, 0.55 + r() * 0.35, 0.9]));
  },
  bucht(k, add, r) {
    const sea = k.mat(['#2f8fae', '#3fa6c0', '#5cc0d2', '#8fdce2', '#d8f6f2'], { soft: true }), foam = k.mat('#eafcf8', { flat: true }), sand = k.mat('#f6dfa8'), rock = k.mat('#c9a58c'), green = k.mat('#7cc474');
    add(k.geo(new THREE.PlaneGeometry(15, 1.7, 220, 34), (x, y) => (sin(x * 2.4 + y * 9) * sin(y * 17) > 0.72 ? foam : sea), [0, 0.95, -7]));
    add(k.sdf(S.melt(0.4, S.egg(4.6, 0.7, 0, 1.6, 1.0, 0.8), S.egg(5.8, 1.0, 0, 1.2, 1.4, 0.8)), (_x, y) => (y > 1.35 ? green : rock), [[2.6, -0.5, -1.2], [7.4, 2.8, 1.2]], 0.09, [0, 0, -5]));
    const w = k.mat('#fffaf0'), red = k.mat('#e2604f'), lamp = k.mat('#ffe27a', { glow: 1 });
    add(k.tube(0.3, 0.2, 1.7, (_x, y) => (Math.floor(y * 2.4) % 2 ? red : w), [5.5, 1.9, -5], 16), k.tube(0.17, 0.17, 0.26, lamp, [5.5, 3.6, -5], 12), k.tube(0.28, 0.02, 0.26, red, [5.5, 3.86, -5], 14));
    for (const [x, y, s] of [[-3.6, 1.35, 1], [1.2, 1.6, 0.6]]) { const g = k.group([x, y, -5.5], k.sdf(S.cut(S.egg(0, 0, 0, 0.6, 0.3, 0.3), S.box(0, 0.3, 0, 1, 0.28, 1)), k.mat('#d9573f'), [[-0.8, -0.4, -0.4], [0.8, 0.3, 0.4]], 0.05), k.cookie([[0.04, 0.08], [0.04, 1.2], [0.62, 0.12]], 0.03, w), k.cookie([[-0.04, 0.08], [-0.04, 1], [-0.42, 0.12]], 0.03, k.mat('#ffd98a'))); g.scale.setScalar(s); add(g); }
    add(k.sdf(S.melt(0.4, S.egg(-4, 0, 0, 5, 0.75, 1), S.egg(4, 0, 0, 5, 0.6, 1)), sand, [[-9, -1, -1.4], [9, 1.2, 1.4]], 0.12, [0, 0, -1]));
    for (const [x, s, l] of [[-5.6, 1.15, 1], [-4.5, 0.85, -1], [5.9, 1, -1]]) { const g = k.group([x, 0.4, -0.6], k.sdf(S.melt(0.05, S.limb([0, 0, 0], [0.18 * l, 0.9, 0], 0.11, 0.09), S.limb([0.18 * l, 0.9, 0], [0.55 * l, 1.8, 0], 0.09, 0.07)), k.mat('#b5814f'), [[-0.8, -0.2, -0.3], [0.8, 2, 0.3]], 0.06)); for (let i = 0; i < 8; i++) { const m = k.sdf(S.melt(0.08, S.limb([0, 0, 0], [0.45, 0.16, 0], 0.05, 0.12), S.limb([0.45, 0.16, 0], [0.95, -0.25, 0], 0.12, 0.03)), k.mat(i % 2 ? '#54b373' : '#7fd07a'), [[-0.2, -0.5, -0.3], [1.1, 0.5, 0.3]], 0.06, [0.55 * l, 1.8, 0]); m.rotation.y = i * 0.785; g.add(m); } g.scale.setScalar(s); add(g); }
    for (let i = 0; i < 7; i++) add(k.ball(0.09, k.mat(['#ffb0c4', '#fff6e6'][i % 2], { weight: 2 }), [-3 + i * 1.1 + r() * 0.5, 0.66, 0.2]));
  },
  stadt(k, add, r) {
    const walls = ['#e59a72', '#d9738a', '#8f7fc8', '#6fa6b8', '#e8b86a'].map((c) => k.mat(c)), roofs = ['#6b3a5a', '#4a3a78', '#8a3a48'].map((c) => k.mat(c)), win = k.mat(['#ff9b3d', '#ffc14f', '#ffe27a', '#fff3b8', '#ffffff'], { glow: 1, flat: true }), dark = k.mat('#4a3a68', { flat: true }), back = k.mat('#7a68a8', { soft: true }), back2 = k.mat('#8f7bb8', { soft: true });
    for (let i = 0; i < 12; i++) { const h = 2.2 + r() * 1.6, x = -6.6 + i * 1.2; add(k.box(1.1, h, 0.5, i % 2 ? back : back2, [x, h / 2, -8]), k.tube(0.8, 0.02, 0.8, i % 2 ? back : back2, [x, h, -8], 4)); }
    for (let i = 0; i < 9; i++) { const w = 1.25 + r() * 0.3, h = 1.5 + r() * 1.3, x = -6.3 + i * 1.58, z = -4 + (i % 2) * 0.5, roof = roofs[i % 3]; add(k.box(w, h, 0.8, walls[i % 5], [x, h / 2, z])); const c = k.cookie([[-w * 0.72, 0], [-w * 0.42, 0.24], [0, 0.72], [w * 0.42, 0.24], [w * 0.72, 0]], 1, roof, [x, h, z], 0.02); add(c); for (let yy = 0; yy < 3; yy++) for (const s of [-1, 1]) { const y = 0.75 + yy * 0.62; if (y < h - 0.15) add(k.box(0.27, 0.34, 0.05, r() > 0.25 ? win : dark, [x + s * w * 0.24, y, z + 0.42])); } }
    const l = ['#ff6a4a', '#ffb03a', '#ff8ab0'].map((c) => k.mat(c, { glow: 0.9 })), cord = k.mat('#3a2f58', { flat: true });
    for (let i = 0; i <= 90; i++) { const x = -6.8 + i * 0.151, y = 2.2 + abs(sin(x * 0.72)) * 0.9; add(k.box(0.16, 0.03, 0.03, cord, [x, y, -1.5])); if (i % 6 === 3) add(k.ball(0.19, l[(i / 3) % 3 | 0], [x, y - 0.22, -1.5], [1, 1.12, 1])); }
    add(k.box(15, 0.7, 1, k.mat('#6a5a86'), [0, 0.2, -1]));
  },
  berg(k, add, r) {
    const st = k.mat('#8fa6cc', { soft: true }), st2 = k.mat('#7690c0', { soft: true }), snow = k.mat('#f4faff'), sn2 = k.mat('#dcebfa'), tr = k.mat('#4f8f8a'), cap = k.mat('#ffffff');
    const peak = (x: number, z: number, w: number, h: number, m: typeof st) => k.geo(new THREE.ConeGeometry(w, h, 7, 14).toNonIndexed(), (px, py, pz) => (py > h * 0.12 + sin(atan2(pz, px) * 5) * h * 0.08 ? snow : m), [x, h / 2, z]);
    add(peak(-4.4, -9, 3.4, 4.8, st), peak(0.4, -10, 3.8, 5.4, st2), peak(5, -9, 3.4, 4.4, st), peak(-1.8, -8, 2.2, 3, st), peak(3, -8, 2.2, 3.1, st2));
    add(hill(k, -4.5, -3.5, 5, 1.3, sn2), hill(k, 4, -3, 5.5, 1.1, sn2), hill(k, 0, -1, 9, 0.7, snow));
    for (let i = 0; i < 13; i++) { const x = -6.6 + i * 1.1 + r() * 0.4, z = -1.6 - r() * 1.6, s = 0.7 + r() * 0.5; for (let j = 0; j < 3; j++) add(k.tube((0.6 - j * 0.15) * s, 0.04, 0.72 * s, (_x, y) => (y > 0.36 * s ? cap : tr), [x, 0.6 + (0.2 + j * 0.45) * s, z], 14)); }
    const h = k.group([4.7, 0.95, -1.6], k.box(1.2, 0.7, 0.8, k.mat('#a5673f'), [0, 0.35, 0]), k.box(0.3, 0.3, 0.05, k.mat('#ffd76e', { glow: 1, flat: true }), [-0.25, 0.4, 0.42]), k.box(0.26, 0.5, 0.05, k.mat('#5b3a3f'), [0.28, 0.25, 0.42]), k.cookie([[-0.82, 0], [0, 0.7], [0.82, 0]], 0.95, snow, [0, 0.7, 0], 0.05)); add(h);
  },
  sterne(k, add, r) {
    const c1 = k.mat('#b9b0f2', { soft: true }), c2 = k.mat('#d8d0ff', { soft: true }), c3 = k.mat('#f2ecff', { soft: true }), rock = k.mat('#8a7fc8'), gr = k.mat('#a6e0d0'), st = k.mat('#ffe9a0', { glow: 1, flat: true, weight: 3 }), cr = ['#ff9fe0', '#9fd0ff', '#c9a0ff'].map((c) => k.mat(c, { glow: 0.5 }));
    const cloud = (x: number, y: number, z: number, s: number, m: typeof c1) => { const p = Array.from({ length: 6 }, (_, i) => S.ball((i - 2.5) * 0.55, sin(i * 1.9) * 0.16 + (i === 2 || i === 3 ? 0.25 : 0), 0, 0.42 + (i % 3) * 0.09)); const g = k.sdf(S.melt(0.15, ...p), m, [[-2.4, -0.8, -0.8], [2.4, 1.2, 0.8]], 0.09, [x, y, z]); g.scale.setScalar(s); return g; };
    for (const [x, y, s] of [[3.6, 2.6, 0.9], [-0.6, 3.1, 0.55]]) { const g = k.group([x, y, -5], k.sdf(S.melt(0.2, S.egg(0, 0, 0, 1, 0.24, 0.6), S.limb([0, -0.1, 0], [0.1, -0.95, 0], 0.5, 0.06)), (_x, yy) => (yy > 0.04 ? gr : rock), [[-1.2, -1.2, -0.8], [1.2, 0.5, 0.8]], 0.07), k.tube(0.16, 0.02, 0.6, cr[0], [-0.3, 0.15, 0], 6), k.tube(0.13, 0.02, 0.44, cr[1], [0.05, 0.15, 0.1], 6), k.ball(0.26, k.mat('#ffb0d8'), [0.5, 0.6, 0]), k.tube(0.05, 0.05, 0.5, k.mat('#8a6a8f'), [0.5, 0.1, 0], 8)); g.scale.setScalar(s); add(g); }
    for (let i = 0; i < 26; i++) add(k.ball(i % 4 ? 0.05 : 0.08, st, [-6.7 + r() * 13.4, 1.6 + r() * 4, -9.5]));
    for (let i = 0; i < 6; i++) add(cloud(-6.5 + i * 2.6, 1.15 + (i % 2) * 0.3, -4, 1.1, c1)); for (let i = 0; i < 6; i++) add(cloud(-6 + i * 2.5, 0.65 + (i % 2) * 0.15, -2.5, 1.05, c2)); for (let i = 0; i < 7; i++) add(cloud(-6.6 + i * 2.2, 0.2, -1, 1, c3));
  },
  blueten(k, add, r) {
    const far = [k.mat('#bfe3c4', { soft: true }), k.mat('#a9d8b0', { soft: true })], g = k.mat('#8fd07f'), g2 = k.mat('#7cc474'), bark = k.mat('#7a5048'), pink = ['#ffb3cb', '#ff9dbd', '#ffd3e0'].map((c) => k.mat(c)), dots = ['#ff7fa6', '#ffe08a', '#ffffff', '#c9a0ff'].map((c) => k.mat(c, { weight: 2 }));
    add(hill(k, -4.6, -8, 4.6, 3.3, far[0]), hill(k, 3.6, -8.5, 5.6, 3.8, far[1]), hill(k, 0, -6, 8, 1.7, far[0]));
    // Families of giant snails asleep on the far hills.
    for (const [x, y, s, c] of [[-4.3, 3.1, 0.72, '#d98f5a'], [3.4, 3.5, 0.9, '#c98aa8'], [5.2, 2.7, 0.5, '#8fa8d0']] as const) { const m = k.group([x, y, -7]), sh = k.mat(c), li = k.mat('#7a4a48', { soft: true }), sk = k.mat('#f3dcb8'); m.add(k.sdf(S.egg(0, 0.6, 0, 0.72, 0.68, 0.4), (px, py) => { const d = hypot(px, py - 0.6), q = atan2(py - 0.6, px) / (PI * 2); return abs(mod(d * 3 - q, 1) - 0.5) < 0.12 ? li : sh; }, [[-0.9, -0.2, -0.6], [0.9, 1.4, 0.6]], 0.05), k.sdf(S.melt(0.15, S.limb([-0.9, 0.06, 0], [0.8, 0.08, 0], 0.1, 0.16), S.limb([0.8, 0.1, 0], [1.1, 0.55, 0], 0.16, 0.2)), sk, [[-1.2, -0.2, -0.4], [1.5, 0.95, 0.4]], 0.05), k.ball(0.05, li, [1.06, 0.95, 0]), k.ball(0.05, li, [1.25, 0.92, 0])); m.scale.setScalar(s); add(m); }
    add(hill(k, -5, -2, 5, 1, g), hill(k, 5, -2, 5, 1.2, g), hill(k, 0, -1.4, 7, 0.7, g2));
    for (let i = 0; i < 9; i++) { const x = -6.4 + i * 1.6 + r() * 0.4, z = -1.8 - r() * 2.4, s = 0.85 + r() * 0.5, p = pink[i % 3]; add(k.sdf(S.melt(0.04, S.limb([0, 0, 0], [0.1, 0.8, 0], 0.11, 0.08), S.limb([0.1, 0.7, 0], [-0.3, 1.2, 0], 0.07, 0.04), S.limb([0.1, 0.7, 0], [0.42, 1.2, 0], 0.07, 0.04)), bark, [[-0.6, -0.1, -0.3], [0.7, 1.4, 0.3]], 0.06, [x, 0.6, z])); const c = k.sdf(S.melt(0.16, S.ball(0, 1.5, 0, 0.52), S.ball(-0.45, 1.2, 0.1, 0.4), S.ball(0.52, 1.24, 0.05, 0.42), S.ball(0.1, 1.15, 0.2, 0.36)), (px, py, pz) => (sin(px * 9 + i) * sin(py * 10) * sin(pz * 8 + 1) > 0.42 ? pink[(i + 1) % 3] : p), [[-1.1, 0.6, -0.8], [1.2, 2.2, 0.8]], 0.075, [x, 0.6, z]); c.scale.setScalar(s); add(c); }
    for (let i = 0; i < 34; i++) add(k.ball(0.07 + r() * 0.03, dots[i % 4], [-6.6 + r() * 13.2, 0.55 + r() * 0.5, 0.7]));
  },
};
const scenes = PLACES.map((p, i): SheetDef => sheet({ name: `sz-${p}`, scale: SC, canvas: [W, H], pitch: 4, centerY: H / 2 / SC, outline: 'none', light: [-0.45, 0.7, 0.55], build(k) {
  const moon = [k.mat('#fff3c4', { flat: true, glow: 1 }), k.mat('#ecd890', { flat: true, glow: 1 })], root = k.group();
  if (p === 'sterne') root.add(k.ball(1.4, (x, y) => (hypot(x + 0.35, y - 0.3) < 0.22 || hypot(x - 0.3, y + 0.2) < 0.28 || hypot(x - 0.45, y - 0.5) < 0.14 ? moon[1] : moon[0]), [-3.8, 3.6, -8.8], [1, 1, 0.2]));
  SCENES[p](k, (...o) => root.add(...o), seeded(i * 7 + 3));
  return { root };
} }));

/* ------------------------------------------------ title and cover */
const title = sheet({ name: 'titel', standalone: true, scale: 25, canvas: [176, 168], pitch: 8, centerY: 2.75, clips: { idle: { frames: 8, fps: 7 } }, build(k) {
  const z = zimta(k, 'blume', true), n = critter(k, NELKE); n.root.scale.setScalar(0.42); n.root.position.set(-0.95, 2.9, 1.02); z.back.add(n.root);
  const puffs = [0, 1, 2].map(() => { const m = k.ball(0.14, k.mat('#ffffff', { soft: true })); z.back.add(m); return m; });
  return { root: k.group([0, 0, 0], z.root), pose(p) { z.pose(p.a, p.frame, 5); n.pose({ ...p, clip: 'joy' }); puffs.forEach((m, i) => { const t = (p.t + i / 3) % 1; m.position.set(-0.6 - t * 0.35, 5.15 + t * 0.7, -0.15); m.scale.setScalar(0.06 + sin(t * PI) * 0.13); }); } };
} });
const cover = sheet({ name: 'cover', standalone: true, scale: 18.4, canvas: 128, pitch: 10, centerY: 2.2, clips: { idle: { frames: 6, fps: 6 } }, outline: 'none', light: [-0.35, 0.72, 0.6], build(k) {
  const sky = ['#ffd9b0', '#ffc6a8', '#ffb3a6', '#f7a3ab'].map((c) => k.mat(c, { flat: true, soft: true })), sun = k.mat('#fff3c4', { flat: true, soft: true }), h1 = k.mat('#c98aa8', { soft: true }), h2 = k.mat('#8fae8a', { soft: true }), g = k.mat('#7fb56a'), path = k.mat('#e8c08a');
  const root = k.group([0, 0, 0], k.geo(new THREE.PlaneGeometry(12, 12, 100, 100), (x, y) => (hypot(x - 1.9, y - 1.3) < 0.95 ? sun : sky[Math.max(0, Math.min(3, Math.floor(1.8 + y * 0.75 + sin(x * 2) * 0.12)))]), [0, 3, -9]));
  root.add(hill(k, -3, -7, 4, 2.6, h1), hill(k, 3.4, -7, 4, 2.1, h1), hill(k, 0, -5, 6, 1.4, h2), k.sdf(S.egg(0, -1.6, 0, 7, 1.62, 3.4), (x, _y, z) => (abs(z - 0.3 - sin(x) * 0.15) < 0.55 ? path : g), [[-7, -3.4, -3.6], [7, 0.3, 3.6]], 0.14));
  const z = zimta(k, 'blume', true); z.root.scale.setScalar(0.88); z.root.position.set(-0.25, 0.02, 0); root.add(z.root);
  const n = critter(k, NELKE); n.root.scale.setScalar(0.66); n.root.position.set(-2.55, 0.02, 1.7); n.root.rotation.y = 0.5; root.add(n.root);
  const m = critter(k, LOOKS.maus); m.root.scale.setScalar(0.52); m.root.position.set(1.9, 0.0, 1.9); m.root.rotation.y = -0.5; root.add(m.root);
  const fl = ['#ff9dbd', '#ffe08a', '#ffffff'].map((c) => k.mat(c, { weight: 2 })), rnd = seeded(5); for (let i = 0; i < 18; i++) { const x = rnd() * 6.6 - 3.3; root.add(k.ball(0.085, fl[i % 3], [x, 0.0 - x * x * 0.017, 1.4 + rnd() * 1.2 - (i % 2) * 2.4])); }
  const puffs = [0, 1, 2].map(() => { const p = k.ball(0.14, k.mat('#ffffff', { soft: true })); z.back.add(p); return p; });
  return { root, pose(p) { z.pose(p.a, p.frame, 4); n.pose({ ...p, clip: 'joy' }); m.pose({ ...p, clip: 'joy', a: p.a + 1.5 }); puffs.forEach((q, i) => { const t = (p.t + i / 3) % 1; q.position.set(-0.6 - t * 0.4, 5.15 + t * 0.6, -0.15); q.scale.setScalar(0.06 + sin(t * PI) * 0.14); }); } };
} });
export default [...heads, dome, ...scenes, title, cover];
