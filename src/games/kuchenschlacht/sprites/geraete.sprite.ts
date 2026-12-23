import { S, THREE, sheet, star, type Kit, type Pose, type SheetDef } from '@sprites';
import type { TowerId } from '../sim/data';
import { PI, abs, cos, disc, face, limb, max, sin, squash, wedge, type Face, type V } from './parts';

/** 0 to 2 are the first three levels, 3 and 4 the two master paths. */
type Stage = 0 | 1 | 2 | 3 | 4;
interface Model { body: THREE.Object3D; face?: Face; /** `u` runs 0..1 through one serving. */ serve?(u: number): void; idle?(p: Pose): void }
type Make = (k: Kit, s: Stage) => Model;

const TRIM = ['#c98d5a', '#8fd0c0', '#ffc94f', '#ff7f9c', '#a58bf0'];
const pop = (u: number) => sin(Math.min(1, u * 1.6) * PI);

const toastShape: [number, number][] = [[-0.3, -0.34], [0.3, -0.34], [0.31, 0.08], [0.38, 0.18], [0.34, 0.33], [0.2, 0.39], [-0.2, 0.39], [-0.34, 0.33], [-0.38, 0.18], [-0.31, 0.08]];
export const toast = (k: Kit, size = 1) => {
  const crust = k.mat('#b8713c'), crumb = k.mat('#ffd894', { weight: 1.2 }), g = k.group([0, 0, 0], k.cookie(toastShape, 0.12, crust, [0, 0, 0], 0.04), k.cookie(toastShape.map(([x, y]) => [x * 0.74, y * 0.76]), 0.28, crumb, [0, 0, 0], 0.02));
  g.scale.setScalar(size); return g;
};
export const waffle = (k: Kit, r = 0.5) => {
  const a = k.mat('#f0b75e'), b = k.mat('#c47d34');
  return k.group([0, 0, 0], disc(k, r, 0.09, (x, y) => (abs(((x * 4.6 + 50) % 1) - 0.5) > 0.3 || abs(((y * 4.6 + 50) % 1) - 0.5) > 0.3 ? a : b)));
};
export const cherry = (k: Kit, r = 0.16) => k.group([0, 0, 0], k.ball(r, k.mat('#d92f4b', { weight: 1.3 })), limb(k, [0, r * 0.7, 0], [r * 0.7, r * 2.2, 0], 0.025, 0.02, k.mat('#6b8f3c'), 0.02));
export const muffin = (k: Kit, top: string, spots: string) => {
  const c = k.mat(top), d = k.mat(spots, { weight: 1.6 }), p = k.mat('#ffffff'), q = k.mat('#ff9fb7'), g = k.group();
  g.add(k.lathe([[0.01, 0], [0.24, 0], [0.33, 0.3]], (x, _y, z) => (Math.floor(((Math.atan2(z, x) + PI) / PI) * 6) % 2 ? p : q), [0, -0.3, 0]), k.sdf(S.melt(0.1, S.egg(0, 0.08, 0, 0.42, 0.28, 0.42), S.ball(0, 0.22, 0, 0.18)), c, [[-0.6, -0.3, -0.6], [0.6, 0.6, 0.6]], 0.045));
  for (const [x, y, z] of [[0.18, 0.28, 0.2], [-0.2, 0.26, 0.16], [0, 0.18, 0.38], [0.02, 0.4, 0.02]]) g.add(k.ball(0.06, d, [x, y, z]));
  return g;
};

const makers: Record<TowerId, Make> = {
  toaster(k, s) {
    const b = k.group(), wide = s === 3 ? 0.78 : 0.62 + min3(s) * 0.03, shell = k.mat(['#7ed0c1', '#62b8d8', '#f27f86', '#e8505f', '#f3c060'][s]), metal = k.mat('#e9eef7'), slot = k.mat('#4a3348', { flat: true }), knob = k.mat('#ffd05a');
    if (s === 4) {
      const lid = k.group([0, 0.62, -0.42]), w = waffle(k, 0.42); w.rotation.x = -PI / 2; w.position.set(0, 0.1, 0.42);
      b.add(k.sdf(S.box(0, 0.32, 0, 0.62, 0.3, 0.5, 0.2), shell, [[-0.8, -0.1, -0.7], [0.8, 0.8, 0.7]]), k.tube(0.5, 0.5, 0.08, metal, [0, 0.6, 0]));
      const loose = k.group([0, 0.62, 0], waffle(k, 0.42)); loose.children[0].rotation.x = -0.75; loose.children[0].position.set(0, 0.2, 0.12); b.add(loose);
      lid.add(k.lathe([[0.02, 0.26], [0.36, 0.2], [0.52, 0.04], [0.52, -0.02], [0.01, -0.02]], shell, [0, 0, 0.42]), k.ball(0.1, knob, [0, 0.02, 0.98])); b.add(lid);
      const f = face(k, { x: 0.2, y: 0.32, z: 0.5, mouth: true }); b.add(f.root);
      return { body: b, face: f, serve: (u) => { lid.rotation.x = -0.75 - pop(u) * 0.7; loose.visible = u > 0.5; }, idle: () => { lid.rotation.x = -0.75; loose.visible = true; } };
    }
    b.add(k.sdf(S.box(0, 0.42, 0, wide, 0.4, 0.42, 0.24), (_x, y) => (y < 0.12 || (s >= 1 && y > 0.6 && y < 0.7) ? metal : shell), [[-1, -0.1, -0.6], [1, 1, 0.6]]));
    const toasts = (s === 3 ? [[-0.38, 0.12], [0.38, 0.12], [-0.38, -0.14], [0.38, -0.14]] : s === 0 ? [[0, 0]] : [[0, 0.14], [0, -0.14]]).map(([x, z]) => { b.add(k.box(s === 3 ? 0.56 : 0.78, 0.04, 0.13, slot, [x, 0.82, z])); const t = toast(k, s === 3 ? 0.72 : 0.92); t.position.set(x, 0.86, z); b.add(t); return t; });
    const lever = k.group([wide, 0.5, 0], k.box(0.16, 0.1, 0.18, knob)); b.add(lever);
    if (s === 3) b.add(k.cookie([[0.06, 0.2], [-0.16, -0.04], [0, -0.04], [-0.06, -0.24], [0.16, 0.04], [0.02, 0.04]], 0.05, knob, [0.55, 0.3, 0.42], 0.01));
    const f = face(k, { x: 0.2, y: 0.42, z: 0.42, mouth: true }); b.add(f.root);
    return { body: b, face: f, serve: (u) => { toasts.forEach((t, i) => { const q = (u + i * 0.25) % 1; t.position.y = 0.86 + pop(q) * 0.5; t.visible = q < 0.45 || q > 0.8; }); lever.position.y = 0.5 - (1 - u) * 0.2; }, idle: () => { toasts.forEach((t) => { t.position.y = 0.86; t.visible = true; }); lever.position.y = 0.3; } };
  },
  honig(k, s) {
    const b = k.group(), clay = k.mat(['#e39b56', '#dd8748', '#c9704a', '#b8653f', '#f7a8cf'][s]), honey = k.mat(s === 3 ? ['#a63f14', '#d8681c', '#f79a2e', '#ffc45e', '#fff0b4'] : ['#d9861c', '#f2a51f', '#ffc338', '#ffe07a', '#fff7cf'], { glow: s === 3 ? 0.6 : 0.15 });
    if (s === 4) {
      const drum = k.mat('#8fd6ea'), cloud = k.mat('#ffb3dc'), light = k.mat('#ffd9ef'), stick = k.mat('#fff4e0');
      b.add(k.lathe([[0.01, 0], [0.5, 0], [0.68, 0.42], [0.72, 0.5], [0.6, 0.52]], (x, y, z) => (y > 0.42 ? stick : Math.floor(((Math.atan2(z, x) + PI) / PI) * 5) % 2 ? stick : drum)));
      const puff = k.group([0, 0.86, -0.02], k.sdf(S.melt(0.12, S.egg(0, 0.02, 0, 0.52, 0.4, 0.48), S.ball(0.26, 0.24, 0.08, 0.28), S.ball(-0.24, 0.28, 0, 0.3), S.ball(0, 0.46, -0.04, 0.26)), (x, y, z) => (sin(x * 9 + y * 7) * cos(z * 8 + y * 6) > 0.35 ? light : cloud), [[-0.9, -0.5, -0.8], [0.9, 0.95, 0.8]])); b.add(puff);
      const f = face(k, { x: 0.2, y: 0.84, z: 0.5, mouth: true, blush: '#ff6f9c' }); b.add(f.root);
      return { body: b, face: f, serve: (u) => puff.scale.setScalar(1 + pop(u) * 0.22), idle: ({ a }) => { puff.scale.set(1 + sin(a) * 0.03, 1 - sin(a) * 0.03, 1); puff.rotation.y = 0; } };
    }
    b.add(k.lathe([[0.01, 0], [0.42, 0], [0.62, 0.22], [0.64, 0.5], [0.5, 0.74], [0.5, 0.82], [0.58, 0.86], [0.56, 0.9]], (_x, y) => (s === 1 && abs(y - 0.62) < 0.07 ? k.mats[0] : clay)));
    const drips = [[0.5, 0.34, 0.2], [-0.42, 0.44, 0.38], [0.12, 0.56, 0.55], [-0.6, 0.5, 0], [0.6, 0.6, -0.1]] as V[];
    b.add(k.sdf(S.melt(0.12, S.egg(0, 0.88, 0, 0.56, 0.12, 0.56), ...drips.slice(0, 3 + s).map(([x, y, z]) => S.limb([x * 0.98, 0.84, z * 0.98], [x * 1.12, y, z * 1.12], 0.09, 0.1))), honey, [[-0.95, 0.1, -0.8], [0.95, 1.1, 0.9]], 0.045));
    const wood = k.mat('#a8693f'), stick = k.group([0.12, 0.92, -0.05], k.tube(0.05, 0.05, 0.62, wood, [0, 0.1, 0], 10), k.ball(0.17, honey, [0, 0.02, 0], [1, 0.8, 1])); if (s < 3) b.add(stick);
    const bubbles: THREE.Object3D[] = [];
    if (s === 3) { for (const [x, z, r] of [[0.2, 0.1, 0.17], [-0.2, 0.2, 0.13], [-0.05, -0.2, 0.2], [0.3, -0.18, 0.11]]) { const m = k.ball(r, honey, [x, 0.96, z]); m.userData.r = r; bubbles.push(m); b.add(m); } for (const q of [-1, 1]) { const h = k.torus(0.14, 0.05, k.mat('#6d4350'), [0.68 * q, 0.62, 0]); b.add(h); } }
    const f = face(k, { x: 0.19, y: 0.42, z: 0.6, mouth: true }); b.add(f.root);
    return { body: b, face: f, idle: ({ a }) => { stick.rotation.set(sin(a) * 0.12, 0, -0.35 + cos(a) * 0.12); bubbles.forEach((m, i) => m.scale.setScalar(m.userData.r * (0.7 + 0.45 * (0.5 + 0.5 * sin(a + i * 1.7))))); } };
  },
  muffin(k, s) {
    const b = k.group(), base = k.mat(['#9a7bd0', '#7f8fe0', '#5fa8dc', '#e0566e', '#f2b2c6'][s]), white = k.mat('#fff6ea'), gold = k.mat('#ffc94f');
    if (s === 4) {
      const m = { cream: k.mat('#fff3ea'), sponge: k.mat('#f0c07a'), jam: k.mat('#e8506c'), drip: k.mat('#ffd3e2') }, lift = k.group([0, 0.5, 0]);
      b.add(k.tube(0.6, 0.5, 0.14, base), k.tube(0.16, 0.12, 0.4, gold, [0, 0.12, 0]));
      const cake = k.group([0, 0.08, 0], wedge(k, 0.6, 0.36, 0, PI * 2, m)); lift.add(k.tube(0.68, 0.7, 0.07, white), cake);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + 0.5; cake.add(k.ball(0.11, white, [cos(a) * 0.42, 0.4, sin(a) * 0.42])); } const c = cherry(k, 0.15); c.position.set(0, 0.5, 0); cake.add(c); b.add(lift);
      const f = face(k, { x: 0.2, y: 0.74, z: 0.6, mouth: true }); b.add(f.root);
      return { body: b, face: f, serve: (u) => { cake.position.y = 0.08 + pop(u) * 0.5; cake.rotation.z = pop(u) * 0.3; f.root.position.y = pop(u) * 0.5; }, idle: () => { cake.position.y = 0.08; cake.rotation.z = 0; f.root.position.y = 0; } };
    }
    b.add(k.sdf(S.box(0, 0.2, 0, 0.58, 0.2, 0.5, 0.14), base, [[-0.8, -0.1, -0.7], [0.8, 0.6, 0.7]]));
    for (const q of [-1, 1]) { const w = k.geo(new THREE.CylinderGeometry(0.27, 0.27, 0.14, 18, 2), (_x, y) => (abs(y) > 0.2 ? gold : k.mats[0]), [0.6 * q, 0.27, 0.1]); w.rotation.z = PI / 2; b.add(w, k.ball(0.09, gold, [0.7 * q, 0.27, 0.1])); }
    const barrel = k.group([0, 0.36, 0]); barrel.rotation.x = 0.22;
    barrel.add(k.lathe([[0.01, 0], [0.38, 0], [0.42, 0.1], [0.56, 0.66], [0.5, 0.68], [0.44, 0.5]], (x, y, z) => (y > 0.6 ? gold : Math.floor(((Math.atan2(z, x) + PI) / PI) * 8) % 2 ? white : base)));
    const load = k.group([0, 0.74, 0], muffin(k, s === 3 ? '#8a4a34' : ['#e8a85a', '#d98f48', '#9a5a3c'][s], s === 3 ? '#e23a52' : s === 2 ? '#fff0c8' : '#5a7fd6')); load.scale.setScalar(1.05); barrel.add(load); b.add(barrel);
    if (s === 3) { const c = cherry(k, 0.2); c.position.set(0, 0.5, 0); load.add(c); }
    const f = face(k, { x: 0.19, y: 0.36, z: 0.52, mouth: true }); barrel.add(f.root);
    return { body: b, face: f, serve: (u) => { barrel.scale.set(1 + pop(u) * 0.14, 1 - pop(u) * 0.28, 1 + pop(u) * 0.14); load.visible = u > 0.6; load.position.y = 0.74 - (1 - u) * 0.5; }, idle: () => { barrel.scale.set(1, 1, 1); load.visible = true; load.position.y = 0.74; } };
  },
  pfeffer(k, s) {
    const b = k.group(), wood = k.mat(['#b8744a', '#a35c48', '#8a4658', '#e2453a', '#cbb6f2'][s]), dark = k.mat(['#7d4a3a', '#6b3a3c', '#5a2f45', '#8f2430', '#8f76cc'][s]), gold = k.mat('#ffc94f'), h = 1 + min3(s) * 0.07;
    b.add(k.lathe([[0.01, 0], [0.48, 0], [0.5, 0.12], [0.36, 0.26], [0.42, 0.62 * h], [0.3, 0.8 * h], [0.01, 0.82 * h]], (_x, y) => (y < 0.13 || (s >= 1 && abs(y - 0.7 * h) < 0.05) ? (s >= 2 ? gold : dark) : wood)));
    const head = k.group([0, 0.84 * h, 0], k.tube(0.2, 0.2, 0.06, gold), k.sdf(S.melt(0.08, S.egg(0, 0.26, 0, 0.4, 0.27, 0.4), S.ball(0, 0.54, 0, 0.12)), (_x, y) => (y > 0.47 ? gold : wood), [[-0.6, -0.1, -0.6], [0.6, 0.8, 0.6]]));
    const crank = k.group([0, 0.58, 0]); head.add(crank);
    if (s < 3) crank.add(limb(k, [0, 0, 0], [0.42, 0.06, 0], 0.045, 0.045, dark), k.ball(0.1, dark, [0.44, 0.15, 0]));
    if (s === 3) { const chili = k.mat('#ff5a3c'), green = k.mat('#6fae45'); for (const q of [-1, 0, 1]) { const c = k.group([0.16 * q, 0.42, 0], limb(k, [0, 0, 0], [0.12 * q, 0.42 - abs(q) * 0.1, 0], 0.12, 0.03, chili), k.ball(0.09, green, [0, 0.02, 0.02])); head.add(c); } }
    if (s === 4) { const nose = k.ball(0.13, k.mat('#ff9fb7'), [0, 0.16, 0.42]); head.add(nose); for (const [x, y, z] of [[0.34, 0.62, 0], [-0.32, 0.6, 0.1], [0.02, 0.78, -0.1]]) head.add(k.ball(0.13, k.mat('#f3ecff', { soft: true }), [x, y, z])); }
    b.add(head);
    const f = face(k, { x: 0.16, y: 0.46, z: 0.4, r: 0.085, mouth: s !== 4 }); b.add(f.root);
    return { body: b, face: f, serve: (u) => { head.rotation.y = u * PI * 2; head.position.y = 0.84 * h - pop(u) * 0.1; squash(b, 1 - pop(u) * 0.1); }, idle: ({ a }) => { head.rotation.y = 0.5; head.position.y = 0.84 * h + sin(a) * 0.015; } };
  },
  eis(k, s) {
    const b = k.group(), cone = k.mat('#e9ab5c'), line = k.mat('#c07a3a'), mint = k.mat(['#bff0e2', '#a9dcf7', '#c9b8ff', '#9fd8ff', '#d5f3ff'][s]), pink = k.mat('#ffb0c8'), choc = k.mat('#7a4636'), ice = k.mat(['#5a8fd8', '#86bdf0', '#b9e2fc', '#e6f8ff', '#ffffff'], { glow: 0.25 });
    b.add(k.lathe([[0.01, 0], [0.38, 0], [0.44, 0.08], [0.56, 0.52], [0.6, 0.56], [0.58, 0.62], [0.5, 0.62]], (x, y, z) => { const q = Math.atan2(z, x) * 3.2; return y > 0.51 ? cone : abs(((q + y * 6 + 50) % 1) - 0.5) > 0.38 || abs(((q - y * 6 + 50) % 1) - 0.5) > 0.38 ? line : cone; }));
    const top = k.group([0, 0.62, 0]);
    if (s === 0) top.add(k.ball(0.5, mint, [0, 0.26, 0], [1, 0.92, 1]));
    else if (s < 3) { top.add(k.ball(0.42, mint, [0.2, 0.2, 0]), k.ball(0.42, pink, [-0.24, 0.22, 0.04])); if (s === 2) top.add(k.ball(0.38, k.mat('#fff2d8'), [0, 0.6, 0])); }
    else {
      const swirl = Array.from({ length: 22 }, (_, i) => { const q = i / 21, a = q * PI * 5, r = 0.4 * (1 - q) + 0.02; return S.ball(cos(a) * r, 0.1 + q * 0.78, sin(a) * r, 0.24 * (1 - q) + 0.07); });
      top.add(k.sdf(S.melt(0.05, ...swirl), s === 3 ? mint : k.mat('#f4fbff'), [[-0.8, -0.2, -0.8], [0.8, 1.15, 0.8]], 0.05));
      const spikes: [number, number, number][] = s === 3 ? [[0.56, 0.1, -0.7], [-0.56, 0.1, 0.7]] : [[0.5, 0.16, -0.9], [-0.5, 0.16, 0.9], [0.32, 0.4, -0.45], [-0.32, 0.4, 0.45]];
      for (const [x, y, z] of spikes) { const c = k.tube(0.12, 0.01, s === 3 ? 0.42 : 0.62, ice, [x, y, 0], 6); c.rotation.z = z; top.add(c); }
      if (s === 3) { const f = k.cookie(star(6, 0.26, 0.09), 0.06, ice, [0, 1.05, 0], 0.02); top.add(f); }
    }
    if (s === 1 || s === 2) { const w = limb(k, [0.26, 0.4, -0.1], [0.46, 0.9, -0.14], 0.07, 0.07, choc); top.add(w); }
    if (s === 0) { const c = cherry(k, 0.13); c.position.set(0, 0.8, 0); top.add(c); }
    b.add(top);
    const f = face(k, { x: 0.18, y: 0.34, z: 0.52, mouth: true }); b.add(f.root);
    return { body: b, face: f, serve: (u) => { squash(top, 1 - pop(u) * 0.22); }, idle: ({ a }) => { squash(top, 1 + sin(a) * 0.03); } };
  },
  tee(k, s) {
    const b = k.group(), pot = k.mat(['#7fa8ea', '#f29bb2', '#f6f0e6', '#e8b13e', '#9a5f4a'][s]), trim = k.mat(['#f4f8ff', '#fff4e6', '#5f8fd8', '#fff2c0', '#ffe9cf'][s]), dot = k.mat(['#ffe08a', '#ffffff', '#ef6f86', '#c9493f', '#d99a6a'][s], { weight: 1.3 }), steam = k.mat('#ffffff', { flat: true, soft: true });
    const tall = s === 3, body = k.group([0, tall ? 0.3 : 0.06, 0]);
    if (tall) { b.add(k.lathe([[0.01, 0], [0.46, 0], [0.42, 0.1], [0.2, 0.18], [0.2, 0.34]], pot)); body.add(k.lathe([[0.01, 0], [0.32, 0], [0.56, 0.24], [0.54, 0.62], [0.36, 0.84], [0.01, 0.9]], (_x, y) => (abs(y - 0.24) < 0.05 || y > 0.78 ? trim : pot))); }
    else body.add(k.sdf(S.egg(0, 0.46, 0, 0.6, 0.48, 0.56), (x, y, z) => (y < 0.08 ? trim : s < 3 && (Math.floor((Math.atan2(z, x) / PI) * 5 + 10) % 2 === 0) && abs(y - 0.7) < 0.07 ? dot : s === 4 && y > 0.68 + 0.06 * sin(Math.atan2(z, x) * 5) ? trim : pot), [[-0.8, -0.15, -0.75], [0.8, 1.1, 0.75]]));
    const spout = k.group([0.5, tall ? 0.42 : 0.44, 0], k.sdf(S.melt(0.1, S.limb([0, 0, 0], [0.26, 0.12, 0], 0.15, 0.1), S.limb([0.26, 0.12, 0], [0.36, 0.38, 0], 0.1, 0.075)), (_x, y) => (y > 0.36 ? trim : pot), [[-0.25, -0.25, -0.25], [0.6, 0.6, 0.25]], 0.04)); body.add(spout);
    const h = k.geo(new THREE.TorusGeometry(0.24, 0.065, 8, 16, PI * 1.25), tall ? trim : pot, [-0.52, 0.48, 0]); h.rotation.z = PI * 0.4; body.add(h);
    const lid = k.group([0, tall ? 0.9 : 0.86, 0], k.lathe([[0.34, 0], [0.3, 0.08], [0.01, 0.16]], trim), k.ball(0.09, dot, [0, 0.2, 0])); body.add(lid);
    if (s === 4) for (const [x, z] of [[0.14, 0.12], [-0.16, 0.06], [0, -0.12]]) lid.add(k.sdf(S.box(x, 0.2, z, 0.1, 0.1, 0.1, 0.04), k.mat('#fff8f0'), [[x - 0.2, 0, z - 0.2], [x + 0.2, 0.4, z + 0.2]], 0.04));
    if (tall) { lid.add(k.lathe([[0.01, 0.14], [0.16, 0.18], [0.2, 0.34], [0.01, 0.4]], k.mat('#f4f8ff'))); }
    const wisps = [0, 1].map((i) => { const w = k.ball(0.07, steam, [0, 0, 0]); b.add(w); return { w, i }; }); b.add(body);
    const f = face(k, { x: 0.19, y: tall ? 0.42 : 0.44, z: 0.54, mouth: true }); body.add(f.root);
    const puff = (t: number) => wisps.forEach(({ w, i }) => { const q = (t + i * 0.5) % 1; w.position.set(0.86 + sin(q * 6) * 0.05, (tall ? 1.14 : 0.92) + q * 0.5, 0); w.scale.setScalar(0.09 * sin(q * PI) + 0.001); });
    return { body: b, face: f, serve: (u) => { body.rotation.z = -0.22 - sin(u * PI * 2) * 0.05; lid.position.y = (tall ? 0.9 : 0.86) + abs(sin(u * PI * 2)) * 0.09; puff(u); }, idle: (p) => { body.rotation.z = 0; lid.position.y = (tall ? 0.9 : 0.86) + max(0, sin(p.a)) * 0.03; puff(p.t); } };
  },
  nuss(k, s) {
    const b = k.group(), coat = k.mat(['#d9453f', '#3f7fcf', '#7a4fc0', '#c22f4a', '#4f8f5a'][s]), white = k.mat('#fffaf0'), black = k.mat('#4a3550'), gold = k.mat('#ffc94f'), skin = k.mat('#ffd2ad'), boots = k.mat('#4a3040');
    for (const q of [-1, 1]) b.add(k.tube(0.16, 0.15, 0.34, (_x, y) => (y < 0.2 ? boots : white), [0.18 * q, 0, 0], 12));
    b.add(k.sdf(S.box(0, 0.52, 0, 0.36, 0.26, 0.28, 0.14), (x, y, z) => (abs(y - 0.4) < 0.05 ? gold : z > 0.2 && abs(x) < 0.07 ? white : coat), [[-0.6, 0.1, -0.5], [0.6, 0.95, 0.5]]));
    const arms = [-1, 1].map((q) => { const a = k.group([0.4 * q, 0.68, 0], limb(k, [0, 0, 0], [0.06 * q, -0.3, 0.06], 0.1, 0.09, (_x, y) => (y < -0.24 ? white : coat)), k.ball(0.12, gold, [0, 0.03, 0], [1.1, 0.6, 1.1])); b.add(a); return a; });
    const head = k.group([0, 0.82, 0.02]), jaw = k.group([0, 0.12, 0.3]), hat = k.mat(['#4a3550', '#2f3f74', '#4a2f74', '#ffc94f', '#8fa3b8'][s]);
    head.add(k.sdf(S.box(0, 0.24, 0, 0.36, 0.26, 0.32, 0.14), skin, [[-0.6, -0.2, -0.5], [0.6, 0.65, 0.5]]), k.tube(0.38, 0.34, 0.1, hat, [0, 0.44, 0], 20), k.tube(0.31, 0.35, s === 3 ? 0.5 : 0.42, (_x, y) => (y < 0.1 ? gold : hat), [0, 0.5, 0], 20), k.box(0.44, 0.09, 0.1, white, [0, 0.13, 0.33]));
    for (const q of [-1, 1]) head.add(k.ball(0.13, white, [0.37 * q, 0.2, 0]));
    jaw.add(k.sdf(S.melt(0.06, S.box(0, -0.1, 0, 0.17, 0.1, 0.08, 0.05), S.ball(0, -0.26, 0.02, 0.1)), white, [[-0.35, -0.45, -0.2], [0.35, 0.1, 0.25]], 0.04)); head.add(jaw);
    if (s >= 2) { const plume = limb(k, [0, 0.9, 0], [0, 1.18, -0.06], 0.08, 0.11, s === 4 ? k.mat('#c5f06a') : s === 3 ? k.mat('#ff5a6e') : white); head.add(plume); }
    if (s === 3) head.add(k.cookie(star(5, 0.14, 0.07), 0.05, white, [0, 0.76, 0.34], 0.01));
    if (s === 4) { const m = k.group([0.5, 0.42, 0.2], k.tube(0.05, 0.05, 0.6, k.mat('#a8693f'), [0, -0.1, 0], 8), k.sdf(S.box(0, 0.52, 0, 0.24, 0.13, 0.13, 0.05), k.mat('#aebccb'), [[-0.35, 0.3, -0.25], [0.35, 0.75, 0.25]])); arms[1].add(m); m.position.set(0.1, -0.3, 0.12); }
    else arms[0].add(k.ball(0.14, k.mat('#c98a52'), [-0.06, -0.36, 0.12]));
    b.add(head);
    const f = face(k, { x: 0.15, y: 0.31, z: 0.33, r: 0.075, blush: '#ff9a94' }); head.add(f.root);
    return { body: b, face: f, serve: (u) => { jaw.position.y = 0.12 - pop(u) * 0.16; head.rotation.x = -pop(u) * 0.2; arms[0].rotation.x = -pop(u) * 2; arms[1].rotation.x = -pop(u) * (s === 4 ? 2.2 : 0.5); }, idle: ({ a }) => { jaw.position.y = 0.12; head.rotation.x = 0; arms[0].rotation.x = -0.1 + sin(a) * 0.06; arms[1].rotation.x = -0.1 - sin(a) * 0.06; } };
  },
  dose(k, s) {
    const b = k.group(), white = k.mat('#fff6ea'), cookie = k.mat('#e2a65c'), chip = k.mat('#6d3d34', { weight: 1.4 });
    const biscuit = (r: number) => { const g = k.group([0, 0, 0], k.ball(r, cookie, [0, 0, 0], [1, 0.32, 1])); for (const [x, z] of [[0.3, 0.3], [-0.4, 0.1], [0, -0.4], [-0.1, 0.55]]) g.add(k.ball(r * 0.19, chip, [x * r, r * 0.28, z * r])); return g; };
    if (s === 3) {
      const pig = k.mat('#ff9fb7'), dark = k.mat('#e8688c'), gold = k.mat('#ffc94f');
      b.add(k.sdf(S.egg(0, 0.52, 0, 0.62, 0.48, 0.52), pig, [[-0.8, -0.1, -0.7], [0.8, 1.15, 0.7]]), k.sdf(S.egg(0, 0.44, 0.52, 0.19, 0.15, 0.12), dark, [[-0.3, 0.2, 0.3], [0.3, 0.7, 0.75]], 0.04), k.box(0.36, 0.05, 0.09, k.mat('#7a3050', { flat: true }), [0, 1, 0]));
      for (const q of [-1, 1]) { b.add(k.tube(0.13, 0.12, 0.2, dark, [0.32 * q, 0, 0.2], 10), k.tube(0.13, 0.12, 0.2, dark, [0.32 * q, 0, -0.2], 10)); const e = k.tube(0.16, 0.02, 0.26, dark, [0.32 * q, 0.86, 0.14], 9); e.rotation.z = -0.4 * q; b.add(e, k.ball(0.035, k.mat('#8f2f55', { flat: true, weight: 3 }), [0.07 * q, 0.45, 0.65])); }
      const coin = k.geo(new THREE.CylinderGeometry(0.2, 0.2, 0.07, 18), gold); coin.rotation.x = PI / 2; const c = k.group([0, 1.2, 0], coin); b.add(c);
      const f = face(k, { x: 0.24, y: 0.66, z: 0.47 }); b.add(f.root);
      return { body: b, face: f, idle: ({ a, t }) => { c.position.y = 1.24 + sin(a) * 0.07; c.rotation.y = t * PI; }, serve: (u) => { c.position.y = 1.5 - u * 0.6; } };
    }
    if (s === 4) {
      const cover = k.mat('#4f9f8f'), page = k.mat('#fff4dc'), ink = k.mat('#d98a7a', { weight: 1.3 }), red = k.mat('#ef5f78');
      b.add(k.tube(0.6, 0.55, 0.12, k.mat('#a8693f')));
      for (const q of [-1, 1]) { const w = k.group([0, 0.6, 0.02], k.sdf(S.box(0.37 * q, 0, 0, 0.38, 0.46, 0.09, 0.05), (_x, _y, z) => (z > 0.04 ? page : cover), [[-0.9, -0.6, -0.2], [0.9, 0.6, 0.2]])); for (const y of [0.28, -0.26]) w.add(k.box(0.44, 0.06, 0.03, ink, [0.37 * q, y, 0.1])); w.rotation.set(-0.18, -0.28 * q, 0); b.add(w); }
      b.add(k.box(0.1, 0.8, 0.05, red, [0, 0.62, 0.02])); const spoon = k.group([0.72, 0.1, 0.1], k.tube(0.045, 0.045, 0.8, k.mat('#c98a52'), [0, 0, 0], 8), k.ball(0.14, k.mat('#c98a52'), [0, 0.88, 0], [1, 1.3, 0.5])); spoon.rotation.z = -0.12; b.add(spoon);
      const f = face(k, { x: 0.32, y: 0.62, z: 0.2, r: 0.1 }); b.add(f.root);
      return { body: b, face: f, idle: ({ a }) => { spoon.rotation.z = -0.12 + sin(a) * 0.08; } };
    }
    const jar = k.mat(['#8fb8f2', '#ef8f9f', '#9ad0a0'][s]), dots = k.mat('#ffffff', { weight: 1.3 });
    b.add(k.lathe([[0.01, 0], [0.46, 0], [0.58, 0.14], [0.58, 0.56], [0.46, 0.7], [0.48, 0.76]], (x, y, z) => { const q = (Math.atan2(z, x) / PI) * 6; return y > 0.66 ? dots : y < 0.16 && s > 0 ? dots : jar; }));
    const heap = k.group([0, 0.74, 0]); const at: [number, number, number, number][] = [[0.18, 0, 0.12, 0.3], [-0.2, 0.03, 0.06, 0.32], [0, 0.14, -0.1, 0.32], [0.04, 0.24, 0.1, 0.28]]; for (const [x, y, z, r] of at.slice(0, 2 + s)) { const c = biscuit(r * 1.15); c.position.set(x, y, z); c.rotation.set(0.45, x * 3, -x * 1.6); heap.add(c); } b.add(heap);
    if (s === 2) { const h = k.cookie([[0, -0.16], [0.17, 0.03], [0.1, 0.14], [0, 0.07], [-0.1, 0.14], [-0.17, 0.03]], 0.06, k.mat('#ef5f78'), [0, 0.18, 0.6], 0.02); b.add(h); }
    const f = face(k, { x: 0.2, y: 0.42, z: 0.55, mouth: true }); b.add(f.root);
    return { body: b, face: f, idle: ({ a }) => { heap.position.y = 0.74 + max(0, sin(a)) * 0.05; } };
  },
};
function min3(s: number) { return Math.min(s, 2); }

const clips = { idle: { frames: 6, fps: 6 }, serve: { frames: 5, fps: 16, loop: false } };
const IDS = Object.keys(makers) as TowerId[];
const one = (id: TowerId, s: Stage): SheetDef => sheet({
  name: `${id}-${s}`, scale: 14, canvas: [44, 52], pitch: 33, centerY: 0.85, clips: id === 'dose' || id === 'honig' && s < 4 ? { idle: clips.idle } : clips,
  build(k) {
    const trim = k.mat('#fff'); trim.ramp = k.mat(TRIM[s]).ramp;
    const m = makers[id](k, s), stand = k.group([0, 0.09, 0], m.body), dark = k.mat('#6b4452');
    const root = k.group([0, 0, 0], stand, k.lathe([[0.01, 0], [0.7, 0], [0.76, 0.05], [0.72, 0.1], [0.01, 0.1]], (_x, y) => (y > 0.03 ? trim : dark)));
    return { root, pose(p) {
      m.face?.blink(p.clip === 'idle' && p.frame === 4);
      if (p.clip === 'idle') { m.idle?.(p); squash(stand, 1 + sin(p.a) * 0.022); }
      else { m.serve?.(p.t); squash(stand, 1 - pop(p.t) * 0.08); }
    } };
  },
});

/** Menu pictures: first level and both master paths of every thing. */
const menu = sheet({
  name: 'geraete', standalone: true, scale: 17, canvas: 40, pitch: 22, centerY: 0.82, clips: { idle: { frames: IDS.length * 3, fps: 1 } },
  build(k) {
    k.mat('#5b3a48');
    const all = IDS.flatMap((id) => ([0, 3, 4] as Stage[]).map((s) => { const m = makers[id](k, s); m.idle?.({ clip: 'idle', t: 0.2, a: 1, frame: 0, yaw: 0 }); return m.body; }));
    return { root: k.group([0, 0, 0], ...all), pose: ({ frame }) => all.forEach((o, i) => (o.visible = i === frame)) };
  },
});
export { makers };
export default [...IDS.flatMap((id) => ([0, 1, 2, 3, 4] as Stage[]).map((s) => one(id, s))), menu];
