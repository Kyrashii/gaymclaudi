import { S, sheet, type Kit, type SheetDef } from '@sprites';
import { PI, abs, eyes, flat, limb, pair, sin } from './parts';

type P = { a: number; clip: string };
/** Grandma Webel, a hundred years old and all legs. */
export function webel(k: Kit) {
  const body = k.mat('#6f5a8f'), light = k.mat('#a58fc4'), wool = k.mat('#ff9fb8'), pink = k.mat('#ffb0b8', { weight: 1.5 }), hair = k.mat('#f2ecff'), brass = k.mat('#ffcf5a', { weight: 2.4 });
  const g = k.group([0, 0.55, 0], k.sdf(S.melt(0.1, S.egg(0, 0.05, -0.18, 0.5, 0.48, 0.46), S.egg(0, 0.42, 0.14, 0.42, 0.38, 0.36)), (x, y, z) => (z < 0 && sin(x * 10) * sin(y * 10) > 0.4 ? light : body), [[-0.7, -0.6, -0.8], [0.7, 1, 0.7]], 0.045));
  g.add(eyes(k, 0.16, 0.44, 0.46, 0.1), k.ball(0.05, flat(k, '#2b1d33', 4), [0.32, 0.62, 0.36]), k.ball(0.05, flat(k, '#2b1d33', 4), [-0.32, 0.62, 0.36]), pair(k, pink, 0.07, [0.29, 0.3, 0.4], [1, 0.6, 0.5]));
  for (const s of [-1, 1]) { const r = k.torus(0.145, 0.022, brass, [0.16 * s, 0.44, 0.52]); g.add(r); }
  g.add(k.ball(0.26, hair, [0, 0.86, 0.02], [1.2, 0.7, 1]), k.ball(0.17, hair, [0, 1.05, -0.04])); const scarf = k.torus(0.36, 0.1, wool, [0, 0.17, 0.08]); scarf.rotation.x = PI / 2 - 0.2; g.add(scarf);
  const legs = [-1, 1].flatMap((s) => [0, 1, 2, 3].map((i) => { const up = [0.42, 0.2, -0.05, -0.3][i], l = k.group([0.36 * s, 0.05, 0.05 - i * 0.05], limb(k, body, [0, 0, 0], [0.36 * s, up + 0.3, 0], 0.055, 0.05), limb(k, light, [0.36 * s, up + 0.3, 0], [(0.72 - i * 0.05) * s, up - 0.22, 0.12], 0.05, 0.04)); g.add(l); return l; }));
  return { root: k.group([0, 0, 0], g), pose: ({ a }: P) => { g.position.y = 0.55 + sin(a) * 0.03; legs.forEach((l, i) => { l.rotation.z = i === 0 || i === 4 ? sin(a + i) * 0.12 : 0; }); } };
}
/** Flusi, a dust bunny. Literally. */
export function flusi(k: Kit) {
  const f = k.mat('#b9b3c9'), d = k.mat('#938ca8'), pink = k.mat('#ffb0c0', { weight: 1.5 }), crumb = k.mat('#ffcf5a', { weight: 2 });
  const b = k.group([0, 0.42, 0], k.sdf((x, y, z) => S.egg(0, 0, 0, 0.5, 0.44, 0.46)(x, y, z) + sin(x * 17) * sin(y * 15) * sin(z * 16) * 0.045, (x, y, z) => (sin(x * 11 + 1) * sin(y * 12) * sin(z * 12) > 0.35 ? d : f), [[-0.7, -0.65, -0.7], [0.7, 0.65, 0.7]], 0.04), eyes(k, 0.17, 0.06, 0.42, 0.095), k.ball(0.05, flat(k, '#d9566b'), [0, -0.04, 0.48]), pair(k, pink, 0.07, [0.31, -0.05, 0.38], [1, 0.6, 0.5]), k.ball(0.08, crumb, [-0.28, 0.32, 0.22]));
  const ears = [-1, 1].map((s) => { const e = k.group([0.17 * s, 0.34, -0.02], k.sdf(S.egg(0.04 * s, 0.28, 0, 0.11, 0.34, 0.09), f, [[-0.3, -0.2, -0.2], [0.3, 0.75, 0.2]], 0.04), k.ball(0.07, pink, [0.04 * s, 0.28, 0.07], [0.8, 2.6, 0.4])); b.add(e); return e; });
  return { root: k.group([0, 0, 0], b), pose: ({ a }: P) => { const h = abs(sin(a)); b.position.y = 0.42 + h * 0.12; b.scale.set(1.04 - h * 0.05, 0.96 + h * 0.07, 1.04 - h * 0.05); ears.forEach((e, i) => { e.rotation.z = (i ? -1 : 1) * (0.12 + sin(a) * 0.14); }); } };
}
/** Ohrwin the earwig sings, and then you have it in your head all day. */
export function ohrwin(k: Kit) {
  const b = k.mat('#c96a3f'), l = k.mat('#f0a565'), pink = k.mat('#ffa9a0', { weight: 1.5 }), bow = k.mat('#3fb3a5'), dark = k.mat('#7a3a2a'), mouth = flat(k, '#6b2338', 2.6);
  const g = k.group([0, 0.2, 0]), seg = [0, 1, 2, 3].map((i) => { const s = k.ball(0.33 - i * 0.02, i % 2 ? l : b, [0, i * 0.24, -i * i * 0.01], [1, 0.75, 0.9]); g.add(s); return s; });
  const head = k.group([0, 1.12, 0], k.ball(0.38, b, [0, 0, 0], [1.05, 0.95, 0.95]), eyes(k, 0.16, 0.05, 0.33, 0.09), k.ball(0.11, mouth, [0, -0.14, 0.33], [1, 1.1, 0.5]), pair(k, pink, 0.07, [0.29, -0.07, 0.28], [1, 0.6, 0.5]), limb(k, dark, [0.12, 0.3, 0], [0.32, 0.66, 0.05], 0.04, 0.035), limb(k, dark, [-0.12, 0.3, 0], [-0.32, 0.66, 0.05], 0.04, 0.035), k.ball(0.07, l, [0.33, 0.68, 0.05]), k.ball(0.07, l, [-0.33, 0.68, 0.05]));
  g.add(head, k.ball(0.13, bow, [0.14, 0.82, 0.3], [1.2, 0.8, 0.6]), k.ball(0.13, bow, [-0.14, 0.82, 0.3], [1.2, 0.8, 0.6]), k.ball(0.07, bow, [0, 0.82, 0.35]));
  const arms = [-1, 1].map((s) => { const m = k.group([0.3 * s, 0.66, 0.05], limb(k, dark, [0, 0, 0], [0.26 * s, 0.12, 0.12], 0.05, 0.045), k.ball(0.075, l, [0.28 * s, 0.13, 0.13])); g.add(m); return m; });
  return { root: k.group([0, 0, 0], g), pose: ({ a }: P) => { const s = sin(a); seg.forEach((q, i) => { q.position.x = s * i * 0.03; }); head.position.x = s * 0.13; head.rotation.z = -s * 0.12; arms.forEach((m, i) => { m.rotation.z = (i ? 1 : -1) * (0.3 + s * (i ? 1 : -1) * 0.4); }); } };
}
/** Lumi the moth looks after the light, because she cannot help it. */
export function lumi(k: Kit) {
  const w = k.mat('#f5e3c0'), w2 = k.mat('#e0b58a'), b = k.mat('#fff4e0'), pink = k.mat('#ffb0a8', { weight: 1.5 }), spot = k.mat('#ff9f6a', { weight: 1.6 }), dark = k.mat('#8a5f4a');
  const g = k.group([0, 0.62, 0], k.sdf(S.melt(0.1, S.egg(0, -0.12, 0, 0.25, 0.4, 0.24), S.egg(0, 0.3, 0.05, 0.33, 0.3, 0.3)), (x, y) => (y < -0.05 && sin(y * 22) > 0.2 ? w2 : b), [[-0.5, -0.65, -0.4], [0.5, 0.75, 0.5]], 0.045), eyes(k, 0.14, 0.3, 0.32, 0.09), pair(k, pink, 0.06, [0.25, 0.2, 0.27], [1, 0.6, 0.5]));
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.add(k.ball(0.055 - i * 0.004, dark, [(0.1 + i * 0.07) * s, 0.58 + i * 0.09, 0.05], [1.5, 0.8, 0.6]));
  const wings = [-1, 1].map((s) => { const q = k.group([0.14 * s, 0.05, -0.1], k.sdf(S.melt(0.12, S.egg(0.42 * s, 0.22, 0, 0.42, 0.36, 0.06), S.egg(0.32 * s, -0.22, 0, 0.3, 0.3, 0.05)), (x, y) => (Math.hypot(abs(x) - 0.45, y - 0.24) < 0.13 ? spot : Math.hypot(abs(x) - 0.4, y - 0.1) > 0.42 ? w2 : w), [[-1, -0.65, -0.15], [1, 0.7, 0.15]], 0.045)); g.add(q); return q; });
  return { root: k.group([0, 0, 0], g), pose: ({ a }: P) => { g.position.y = 0.66 + sin(a) * 0.08; wings.forEach((q, i) => { q.rotation.y = (i ? -1 : 1) * (0.25 + 0.35 * sin(a * 2)); }); } };
}
const clips = { idle: { frames: 6, fps: 6 } };
const two = (name: string, build: (k: Kit) => any, s: number, big: number, cy: number): SheetDef[] => [
  sheet({ name, scale: s, canvas: 56, pitch: 24, centerY: cy, dirs: [12], clips, build }), sheet({ name: `kopf-${name}`, scale: big, canvas: 64, pitch: 12, centerY: cy + 0.05, dirs: [14], clips: { idle: { frames: 1, fps: 1 } }, build }),
];
export default [...two('webel', webel, 15, 28, 0.85), ...two('flusi', flusi, 14.5, 34, 0.6), ...two('ohrwin', ohrwin, 14.5, 26, 0.95), ...two('lumi', lumi, 14.5, 28, 0.75)];
