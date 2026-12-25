import { S, THREE, sheet, type Kit, type SheetDef } from '@sprites';
import type { PlaceId } from '../sim/data';
import { critter, wear, type Look } from './parts';
import { HATS, PLACES, shell, zimtaHead } from './world.sprite';

const { sin, cos, PI, abs, floor } = Math;
const mod = (a: number, n: number) => ((a % n) + n) % n;

/* ------------------------------------------------ the young snails and their cafés */
interface Tint { skin: string; shell: [string, string, string]; cloth: string; wall: string; roof: string }
const TINT: Record<PlaceId, Tint> = {
  wald: { skin: '#e3efb4', shell: ['#8fc76a', '#4f8a4a', '#eef8cf'], cloth: '#d9573f', wall: '#fff0d4', roof: '#5f9d58' },
  bucht: { skin: '#ffe0cc', shell: ['#ffab8f', '#d4604f', '#fff4ea'], cloth: '#3f9fc0', wall: '#fdf6e6', roof: '#3f8fb0' },
  stadt: { skin: '#f9d6b0', shell: ['#ff9c50', '#b0472f', '#ffe3a0'], cloth: '#8a3a68', wall: '#ffd9a0', roof: '#6b3a78' },
  berg: { skin: '#e6eefb', shell: ['#9cc0f0', '#4f76b8', '#ffffff'], cloth: '#d9573f', wall: '#c98a5c', roof: '#f4faff' },
  sterne: { skin: '#e4dafc', shell: ['#a98cf0', '#5a45a8', '#fff0a8'], cloth: '#3f3a86', wall: '#d8d0ff', roof: '#4a4596' },
  blueten: { skin: '#ffe6e0', shell: ['#ff9dbd', '#c94f80', '#fff3f8'], cloth: '#7cc48a', wall: '#fff6fa', roof: '#e8638f' },
};
function pupil(k: Kit, place: PlaceId, stage: number) {
  const T = TINT[place], skin = k.mat(T.skin), belly = k.mat('#fff3df');
  const body = k.sdf(S.melt(0.35, S.limb([-1.5, 0.1, 0], [0.8, 0.22, 0], 0.12, 0.34), S.limb([0.8, 0.28, 0], [1.05, 0.8, 0.06], 0.34, 0.3)), (_x, y) => (y < 0.1 ? belly : skin), [[-1.8, -0.4, -0.7], [1.7, 1.4, 0.7]], 0.055);
  const h = zimtaHead(k, HATS[place], T.skin); h.g.rotation.y = 0.42;
  const back = k.group([-0.3, 0, 0], shell(k, 0.86, 0.5, [0, 0.98, 0], T.shell)), top = k.group([0, 1.74, 0]); back.add(top);
  const cloth = k.mat(T.cloth), cream = k.mat('#fff6e6'), wall = k.mat(T.wall), roof = k.mat(T.roof), wood = k.mat('#a5673f'), glow = k.mat(['#ffb347', '#ffc861', '#ffe08a', '#fff3b8', '#ffffff'], { glow: 0.9, flat: true });
  if (stage === 1) {
    top.add(k.tube(0.72, 0.03, 1.02, (x, _y, z) => (mod(Math.atan2(z, x) * 1.9 + 0.25, 1) < 0.5 ? cloth : cream), [0, -0.04, 0], 28), k.box(0.05, 0.36, 0.05, wood, [0, 1.06, 0]), k.cookie([[0, 0], [0.36, 0.1], [0, 0.22]], 0.03, cloth, [0.02, 1.2, 0]));
    top.add(k.cookie([[-0.2, 0], [0.2, 0], [0, 0.52]], 0.06, k.mat('#4a3245', { flat: true }), [0.06, 0, 0.62]));
  }
  if (stage === 2) {
    top.add(k.box(1.24, 0.1, 0.86, wood, [0, 0, 0]), k.box(1.14, 0.38, 0.76, (x) => (mod(x * 5, 1) < 0.12 ? wood : wall), [0, 0.22, 0]), k.box(1.3, 0.08, 0.94, wood, [0, 0.44, 0.03]));
    for (const x of [-0.54, 0.54]) top.add(k.box(0.08, 0.62, 0.08, wood, [x, 0.76, 0.36]), k.box(0.08, 0.62, 0.08, wood, [x, 0.76, -0.34]));
    const awn = k.sdf(S.box(0, 0, 0, 0.8, 0.07, 0.56, 0.04), (x) => (mod(x * 3.2 + 0.5, 1) < 0.5 ? cloth : cream), [[-0.95, -0.2, -0.7], [0.95, 0.2, 0.7]], 0.04, [0, 1.14, 0.04]); awn.rotation.x = 0.3; top.add(awn);
    top.add(k.ball(0.12, k.mat('#e8a863'), [-0.3, 0.56, 0.3], [1, 0.7, 1]), k.ball(0.12, k.mat('#ff9dbd'), [0.02, 0.56, 0.3], [1, 0.8, 1]), k.tube(0.1, 0.12, 0.2, cream, [0.34, 0.48, 0.3], 12));
  }
  if (stage === 3) {
    top.add(k.box(1.4, 0.1, 1, wood, [0, 0, 0]), k.box(1.24, 0.72, 0.82, wall, [0, 0.38, 0]));
    for (const s of [-1, 1]) { const m = k.sdf(S.box(0, 0, 0, 0.52, 0.065, 0.58, 0.04), (x) => (mod(x * 5, 1) < 0.2 ? k.mats[roof.id - 1] : roof), [[-0.62, -0.2, -0.7], [0.62, 0.2, 0.7]], 0.04, [0.37 * s, 0.99, 0]); m.rotation.z = -s * 0.68; top.add(m); }
    top.add(k.cookie([[-0.62, 0], [0.62, 0], [0, 0.5]], 0.76, wall, [0, 0.72, 0], 0), k.box(0.28, 0.46, 0.05, roof, [0.36, 0.26, 0.42]), k.box(0.42, 0.34, 0.05, glow, [-0.24, 0.42, 0.42]), k.ball(0.12, glow, [0, 0.94, 0.4], [1, 1, 0.3]), k.box(0.2, 0.44, 0.2, k.mat('#a5523f'), [-0.44, 1.2, -0.16]), k.box(0.26, 0.08, 0.26, cream, [-0.44, 1.42, -0.16]));
    top.add(k.sdf(S.box(0, 0, 0, 0.62, 0.045, 0.18, 0.03), (x) => (mod(x * 4 + 0.5, 1) < 0.5 ? cloth : cream), [[-0.75, -0.15, -0.3], [0.75, 0.15, 0.3]], 0.03, [0, 0.68, 0.54]));
  }
  const root = k.group([0, 0, 0], body, back, h.g); h.g.scale.setScalar(0.86);
  return { root, pose: ({ a, frame }: { a: number; frame: number }) => { body.scale.set(1 + sin(a) * 0.05, 1 - sin(a) * 0.06, 1); back.position.set(-0.3 + sin(a) * 0.03, sin(a + 0.6) * 0.04, 0); back.rotation.z = sin(a) * 0.03; h.g.position.set(1.12 + sin(a) * 0.09, 1.2 + sin(a + 1.2) * 0.05, 0.1); h.g.rotation.z = sin(a) * 0.05; h.pose(a, frame, 4); } };
}
const pupils = PLACES.flatMap((p) => [0, 1, 2, 3].map((n) => sheet({ name: `kl-${p}-${n}`, scale: 14, canvas: [72, 72], pitch: 8, centerY: 1.4, clips: { idle: { frames: 6, fps: 6 } }, build: (k) => pupil(k, p, n) })));

/* ------------------------------------------------ who drops in */
const base = { scale: 11.6, canvas: 56, pitch: 24, centerY: 1, contrast: 0.9 } as const;
const ELSTER: Look = { fur: '#343a5c', belly: '#ffffff', dark: '#e0953c', ears: 'none', snout: 'beak', eyes: 'big', tail: 'none', size: 0.84, round: 1.02, mask: (_x, y, z, m) => (y < -0.12 && z > 0 ? m.belly : null),
  wear: (k, b, h) => { const tail = k.mat('#3f7f9a'), m = k.sdf(S.limb([0, 0, 0], [0, 0.34, -0.78], 0.15, 0.09), tail, [[-0.3, -0.3, -1], [0.3, 0.6, 0.3]], 0.045, [0, -0.12, -0.3]); b.add(m); const black = k.mat('#2b2438'); h.add(k.torus(0.5, 0.075, black, [0, 0.12, 0.08]).rotateX(PI / 2.15)); wear.scarf(k, b, '#d8485a'); } };
const chick = (k: Kit) => {
  const y = k.mat('#ffd84f'), l = k.mat('#ffeb9a'), o = k.mat('#f5893d', { weight: 2 }), eye = k.mat('#2b1d33', { flat: true, weight: 6, soft: true }), pink = k.mat('#ff9d8a', { weight: 1.5 });
  const body = k.group([0, 0.42, 0], k.sdf(S.melt(0.2, S.egg(0, 0, -0.05, 0.4, 0.36, 0.44), S.ball(0, 0.42, 0.1, 0.36), S.limb([0, 0.05, -0.4], [0, 0.24, -0.6], 0.14, 0.05)), (_x, q, z) => (z > 0.2 && q < 0.15 ? l : y), [[-0.6, -0.5, -0.85], [0.6, 0.95, 0.7]], 0.045));
  for (const s of [-1, 1]) body.add(k.ball(0.075, eye, [0.17 * s, 0.5, 0.41], [0.9, 1.3, 0.5]), k.ball(0.07, pink, [0.27 * s, 0.38, 0.34], [1, 0.7, 0.5]));
  const bill = k.ball(0.12, o, [0, 0.4, 0.5], [1.1, 0.55, 1]), tuft = k.ball(0.08, y, [0, 0.82, 0.06], [0.6, 1.5, 0.6]); body.add(bill, tuft);
  const wings = [-1, 1].map((s) => { const g = k.group([0.36 * s, 0.1, -0.05], k.ball(0.18, y, [0.02 * s, -0.08, -0.04], [0.5, 0.9, 1.2])); body.add(g); return g; }), feet = [-1, 1].map((s) => k.ball(0.11, o, [0.15 * s, 0.07, 0.05], [1, 0.5, 1.4]));
  return { root: k.group([0, 0, 0], body, ...feet), pose: ({ a }: { a: number }) => { const s = sin(a); body.position.y = 0.42 + abs(s) * 0.1; body.rotation.z = s * 0.14; feet.forEach((f, i) => { f.position.z = 0.05 + sin(a + i * PI) * 0.17; f.position.y = 0.07 + Math.max(0, cos(a + i * PI)) * 0.1; }); wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.2 + abs(s) * 0.7); }); } };
};

/* ------------------------------------------------ on the rail above the counter */
const hang = (name: string, build: (k: Kit) => THREE.Object3D[]): SheetDef => sheet({ name: `rg-${name}`, scale: 16, canvas: [32, 44], pitch: 0, centerY: -0.9, build: (k) => ({ root: k.group([0, 0, 0], k.torus(0.07, 0.025, k.mat('#8a8fa6'), [0, -0.05, 0]), ...build(k)) }) });
const steel = (k: Kit) => k.mat('#c9d3e2'), wood = (k: Kit) => k.mat('#a5673f');
const rail = [
  hang('pfanne', (k) => [k.box(0.1, 0.7, 0.08, wood(k), [0, -0.45, 0]), k.geo(new THREE.CylinderGeometry(0.46, 0.4, 0.14, 28).rotateX(PI / 2), (x, y) => (Math.hypot(x, y) < 0.34 ? k.mat('#b5603f') : k.mat('#d98a5c')), [0, -1.2, 0])]),
  hang('topf', (k) => [k.box(0.09, 0.44, 0.08, steel(k), [0, -0.32, 0]), k.geo(new THREE.CylinderGeometry(0.34, 0.3, 0.16, 26).rotateX(PI / 2), (x, y) => (Math.hypot(x, y) < 0.23 ? k.mat('#4f8f8a') : k.mat('#7fc0b4')), [0, -0.82, 0])]),
  hang('kelle', (k) => [k.box(0.07, 0.94, 0.06, steel(k), [0, -0.56, 0]), k.ball(0.22, steel(k), [0, -1.14, 0.04], [1, 1, 0.5])]),
  hang('heber', (k) => [k.box(0.07, 0.78, 0.06, k.mat('#e5735f'), [0, -0.48, 0]), k.box(0.34, 0.42, 0.05, steel(k), [0, -1.04, 0]), ...[-0.08, 0, 0.08].map((x) => k.box(0.035, 0.26, 0.03, k.mat('#8a8fa6', { flat: true }), [x, -1.04, 0.03]))]),
  hang('kraut', (k) => [0, 1, 2, 3, 4, 5, 6].map((i) => { const a = (i - 3) * 0.17, m = k.sdf(S.limb([0, -0.1, 0], [sin(a) * 0.9, -0.1 - cos(a) * 0.92, 0], 0.045, 0.13), k.mat(i % 2 ? '#7fb56a' : '#5f9d58'), [[-0.8, -1.3, -0.2], [0.8, 0.1, 0.2]], 0.05); return m; }).concat(k.box(0.2, 0.1, 0.16, k.mat('#e2604f'), [0, -0.24, 0]) as never)),
  hang('zwiebel', (k) => [0, 1, 2, 3, 4].map((i) => k.ball(0.19, k.mat(i % 2 ? '#f2e0c4' : '#e8b07a'), [(i % 2 ? 0.13 : -0.13), -0.3 - i * 0.2, 0.05 * (i % 2)], [1, 0.95, 0.9]))),
  hang('tuch', (k) => [k.sdf(S.box(0, -0.62, 0, 0.36, 0.52, 0.05, 0.04), (x, y) => (floor((x + 9) * 5) % 2 === floor((y + 9) * 5) % 2 ? k.mat('#e5735f') : k.mat('#fff6e6')), [[-0.5, -1.3, -0.2], [0.5, 0.05, 0.2]], 0.04)]),
];

export default [
  ...pupils,
  sheet({ ...base, name: 'elster', dirs: [0, 60, 180], clips: { walk: { frames: 6, fps: 12 } }, build: (k) => critter(k, ELSTER) }),
  sheet({ ...base, name: 'kueken', scale: 12.5, canvas: 32, centerY: 0.6, dirs: [0, 60, 180], clips: { walk: { frames: 6, fps: 13 } }, build: chick }),
  sheet({ name: 'goldfalter', scale: 17, canvas: 32, pitch: 26, centerY: 0, clips: { idle: { frames: 6, fps: 14 } }, build(k) {
    const g = k.mat(['#e8973c', '#f7b52c', '#ffd84f', '#fff0a0', '#ffffff'], { glow: 0.7 }), w = k.mat('#fff6d0', { glow: 0.9 }), wing = [-1, 1].map((s) => k.group([0, 0, 0], k.ball(0.38, g, [0.36 * s, 0.2, 0], [1, 0.95, 0.18]), k.ball(0.14, w, [0.42 * s, 0.24, 0.06], [1, 1, 0.2]), k.ball(0.26, g, [0.28 * s, -0.24, 0], [1, 1, 0.18])));
    return { root: k.group([0, 0, 0], ...wing, k.ball(0.1, k.mat('#6b3f2c'), [0, 0, 0.04], [0.8, 3.6, 0.8])), pose: ({ a }) => wing.forEach((m, j) => { m.rotation.y = (j ? 1 : -1) * (0.4 + sin(a) * 0.75); }) };
  } }),
  ...rail,
];
