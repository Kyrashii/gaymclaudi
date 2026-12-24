import { S, THREE, sheet, type Kit, type Mat, type Pose, type SheetDef } from '@sprites';

const { sin, cos, PI, max, abs } = Math;
type V = [number, number, number];
interface Beast { name: string; scale: number; small?: number; build(k: Kit, baby: boolean): { root: THREE.Group; pose(p: Pose): void } }

export const eyes = (k: Kit, x: number, y: number, z: number, r = 0.08) => { const e = k.mat('#2b1d33', { flat: true, weight: 4, soft: true }), b = k.mat('#f59aa4', { weight: 1.5, soft: true }), g = k.group(); for (const s of [-1, 1]) g.add(k.ball(r, e, [x * s, y, z], [0.8, 1.25, 0.6]), k.ball(r * 0.9, b, [x * 1.25 * s, y - r * 1.7, z - r * 0.4], [0.7, 0.6, 0.7])); return g; };

/** Round bird on two feet. */
const bird = (o: { body: string; wing: string; beak: string; comb?: string; duck?: boolean; baby: string }) => (k: Kit, baby: boolean) => {
  const f = k.mat(baby ? o.baby : o.body), w = k.mat(baby ? o.baby : o.wing), b = k.mat(o.beak, { weight: 1.8 }), leg = k.mat(o.beak, { weight: 1.3 }), root = k.group();
  const body = k.group([0, 0.42, 0]);
  if (baby) body.add(k.ball(0.36, f, [0, 0, 0], [1, 0.95, 1.05]));
  else body.add(k.sdf(S.melt(0.18, S.egg(0, 0, 0, 0.36, 0.33, 0.44), S.limb([0, 0.1, -0.25], [0, o.duck ? 0.2 : 0.38, -0.6], 0.22, 0.07)), f, [[-0.55, -0.5, -0.85], [0.55, 0.7, 0.6]], 0.045));
  const wings = [-1, 1].map((s) => { const q = k.ball(0.22, w, [0.33 * s, 0.03, -0.05], [0.4, 0.8, 1.25]); body.add(q); return q; });
  const head = k.group([0, 0.34, 0.26], k.ball(baby ? 0.33 : 0.25, f, [0, 0.12, 0]), eyes(k, baby ? 0.17 : 0.13, 0.17, baby ? 0.27 : 0.2, 0.065));
  if (o.duck) head.add(k.ball(0.13, b, [0, 0.08, 0.3], [1.1, 0.4, 1.1])); else { const c = k.tube(0.08, 0.01, 0.18, b, [0, 0.09, 0.22], 9); c.rotation.x = PI / 2; head.add(c); }
  if (o.comb && !baby) { const r = k.mat(o.comb, { weight: 1.7 }); for (const [y, z, q] of [[0.38, 0.09, 0.08], [0.42, -0.02, 0.09], [0.37, -0.13, 0.08]]) head.add(k.ball(q, r, [0, y, z], [0.6, 1.1, 1])); head.add(k.ball(0.07, r, [0, -0.05, 0.25], [0.7, 1.2, 0.7])); }
  body.add(head);
  const feet = [-1, 1].map((s) => { const g = k.group([0.14 * s, 0.1, 0.02], k.tube(0.03, 0.03, 0.2, leg, [0, -0.05, 0], 9), k.ball(0.09, leg, [0, -0.06, 0.06], [1, 0.4, 1.4])); root.add(g); return g; });
  root.add(body);
  return { root, pose({ clip, a, t }: Pose) {
    const go = clip === 'walk', peck = clip === 'idle' ? max(0, sin(a * 2)) * (t < 0.5 ? 1 : 0) : 0;
    body.rotation.set(peck * 0.75, 0, go ? sin(a) * 0.13 : 0); body.position.y = 0.42 + (go ? abs(cos(a)) * 0.05 : 0); head.rotation.x = peck * 0.5; head.position.z = 0.26 + (go ? sin(a * 2) * 0.05 : 0);
    feet.forEach((q, i) => { q.position.z = 0.02 + (go ? sin(a + i * PI) * 0.16 : 0); q.position.y = 0.1 + (go ? max(0, cos(a + i * PI)) * 0.12 : 0); });
    wings.forEach((q, i) => (q.rotation.z = (i ? 1 : -1) * (clip === 'happy' ? 0.9 + sin(a * 2) * 0.6 : 0))); if (clip === 'happy') body.position.y += abs(sin(a)) * 0.22;
  } };
};

/** Four legs, big head. */
const quad = (o: { len: number; r: number; leg: number; head: V; headAt: V; body(k: Kit): (g: THREE.Group) => void; face(k: Kit, h: THREE.Group, baby: boolean): void; hoof: string; shin: string; tail?(k: Kit): THREE.Object3D; graze?: number }) => (k: Kit, baby: boolean) => {
  const root = k.group(), body = k.group([0, o.leg + o.r * 0.75, 0]), shin = k.mat(o.shin), hoof = k.mat(o.hoof); o.body(k)(body);
  const head = k.group(o.headAt); o.face(k, head, baby); if (baby) head.scale.setScalar(1.22); body.add(head);
  const tail = o.tail?.(k); if (tail) { tail.position.z = -o.len; body.add(tail); }
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => { const g = k.group([x * o.r * 0.58, o.leg, z * o.len * 0.58], k.tube(0.11, 0.12, o.leg, (_x, y) => (y < 0.12 ? hoof : shin), [0, -o.leg, 0], 10)); root.add(g); return g; });
  root.add(body);
  return { root, pose({ clip, a, t }: Pose) {
    const go = clip === 'walk', eat = clip === 'idle' ? (o.graze ?? 0) * max(0, sin(t * PI * 2 - 0.4)) : 0, joy = clip === 'happy';
    legs.forEach((l, i) => (l.rotation.x = go ? sin(a + (i === 0 || i === 3 ? 0 : PI)) * 0.5 : 0));
    root.position.y = joy ? abs(sin(a)) * 0.25 : go ? abs(sin(a * 2)) * 0.03 : 0;
    head.position.set(o.headAt[0], o.headAt[1] - eat * 0.3 + (go ? sin(a * 2) * 0.03 : 0), o.headAt[2] + eat * 0.08); head.rotation.set(eat * 0.65, 0, joy ? sin(a * 2) * 0.2 : sin(a) * 0.03);
    body.rotation.z = go ? sin(a) * 0.03 : 0; if (tail) tail.rotation.y = sin(a * (joy ? 3 : 1)) * 0.5;
  } };
};

const beasts: Beast[] = [
  { name: 'huhn', scale: 15, small: 12, build: bird({ body: '#fff4e2', wing: '#f1cfa0', beak: '#f59a3c', comb: '#e4574f', baby: '#ffd95a' }) },
  { name: 'ente', scale: 15, small: 12, build: bird({ body: '#f7f3e6', wing: '#d9e2ea', beak: '#f59a3c', duck: true, baby: '#e8c14a' }) },
  { name: 'schaf', scale: 16, build: quad({
    len: 0.55, r: 0.5, leg: 0.36, head: [0.3, 0.3, 0.3], headAt: [0, 0.32, 0.68], hoof: '#4a3a44', shin: '#6b5560', graze: 1,
    body: (k) => (g) => { const w = k.mat('#fff8ee'), b = [S.egg(0, 0.05, 0, 0.48, 0.42, 0.6)]; for (let i = 0; i < 14; i++) { const y = 1 - ((i + 0.5) / 14) * 1.7, a = i * 2.4, q = Math.sqrt(max(0, 1 - y * y)); b.push(S.ball(cos(a) * q * 0.42, 0.05 + y * 0.36, sin(a) * q * 0.55, 0.19)); } g.add(k.sdf(S.melt(0.07, ...b), w, [[-0.8, -0.6, -0.95], [0.8, 0.8, 0.95]], 0.05)); },
    face: (k, h) => { const f = k.mat('#f0cdb8'), w = k.mat('#fff8ee'); h.add(k.ball(0.33, f, [0, 0, 0.05], [0.92, 0.98, 0.9]), k.ball(0.27, w, [0, 0.27, -0.04], [1.15, 0.8, 1]), eyes(k, 0.16, 0.04, 0.32, 0.075), k.ball(0.04, k.mat('#8a5a5a', { weight: 2 }), [0, -0.1, 0.36], [1.2, 0.8, 0.6])); for (const s of [-1, 1]) { const r = k.ball(0.15, f, [0.37 * s, 0.08, 0], [1.25, 0.5, 0.6]); r.rotation.z = -0.4 * s; h.add(r); } },
    tail: (k) => k.group([0, 0, 0], k.ball(0.13, k.mat('#fff8ee'), [0, 0.1, -0.08])) }) },
  { name: 'kuh', scale: 17, build: quad({
    len: 0.72, r: 0.48, leg: 0.42, head: [0.34, 0.34, 0.4], headAt: [0, 0.34, 0.8], hoof: '#6b4a4a', shin: '#fff6ec', graze: 0.9,
    body: (k) => (g) => { const w = k.mat('#fff6ec'), s = k.mat('#c98a4f'), u = k.mat('#f7b3b0'); g.add(k.sdf(S.melt(0.1, S.egg(0, 0, 0, 0.48, 0.44, 0.78), S.ball(0, -0.32, -0.3, 0.2)), (x, y, z) => (y < -0.36 ? u : sin(x * 4.6 + 1) + sin(y * 5 + 0.6) + sin(z * 4.2 + 2) > 0.75 ? s : w), [[-0.7, -0.75, -1], [0.7, 0.65, 1]], 0.05)); },
    face: (k, h, baby) => { const w = k.mat('#fff6ec'), s = k.mat('#c98a4f'), n = k.mat('#f7b3b0'), horn = k.mat('#e8d6b8'), d = k.mat('#a3606a', { weight: 2.5 }); h.add(k.sdf(S.melt(0.1, S.egg(0, 0.06, 0, 0.32, 0.32, 0.32), S.egg(0, -0.1, 0.26, 0.24, 0.17, 0.18)), (x, y, z) => (z > 0.24 && y < 0.05 ? n : x > 0.07 && y > -0.02 ? s : w), [[-0.5, -0.45, -0.5], [0.5, 0.55, 0.6]], 0.04), eyes(k, 0.18, 0.12, 0.3, 0.075), k.ball(0.035, d, [0.09, -0.08, 0.45]), k.ball(0.035, d, [-0.09, -0.08, 0.45])); for (const q of [-1, 1]) { const e = k.ball(0.15, q > 0 ? s : w, [0.38 * q, 0.16, -0.04], [1.2, 0.55, 0.6]); e.rotation.z = -0.25 * q; h.add(e); if (!baby) h.add(k.sdf(S.limb([0.16 * q, 0.32, -0.03], [0.27 * q, 0.5, 0], 0.07, 0.03), horn, [[-0.4, 0.2, -0.2], [0.4, 0.62, 0.2]], 0.035)); } const bell = k.mat('#ffcf4a', { weight: 1.5 }); if (!baby) h.add(k.ball(0.11, bell, [0, -0.38, 0.1])); },
    tail: (k) => k.group([0, 0.1, 0], k.sdf(S.limb([0, 0, 0], [0, -0.42, -0.14], 0.045), k.mat('#fff6ec'), [[-0.12, -0.6, -0.3], [0.12, 0.12, 0.1]], 0.035), k.ball(0.09, k.mat('#8a5a3a'), [0, -0.46, -0.15])) }) },
  { name: 'schwein', scale: 16, build: quad({
    len: 0.58, r: 0.5, leg: 0.28, head: [0.34, 0.32, 0.3], headAt: [0, 0.14, 0.62], hoof: '#c96f7c', shin: '#f7a8ae', graze: 1,
    body: (k) => (g) => { const p = k.mat('#f9b4b8'); g.add(k.ball(1, p, [0, 0.02, 0], [0.5, 0.46, 0.66])); },
    face: (k, h) => { const p = k.mat('#f9b4b8'), n = k.mat('#ee8591', { weight: 1.3 }), d = k.mat('#a84a5e', { weight: 3 }); const sn = k.tube(0.16, 0.15, 0.16, n, [0, -0.05, 0.28], 16); sn.rotation.x = PI / 2; h.add(k.ball(0.35, p, [0, 0.02, 0], [1.05, 0.95, 0.95]), sn, eyes(k, 0.19, 0.12, 0.29, 0.07), k.ball(0.035, d, [0.06, -0.05, 0.45]), k.ball(0.035, d, [-0.06, -0.05, 0.45])); for (const s of [-1, 1]) { const e = k.cookie([[-0.11, 0], [0.11, 0], [0.03 * s, 0.24]], 0.05, n, [0.22 * s, 0.27, 0.06], 0.03); e.rotation.set(0.4, 0, -0.3 * s); h.add(e); } },
    tail: (k) => { const t = k.torus(0.09, 0.035, k.mat('#ee8591', { weight: 1.5 }), [0, 0.14, -0.12]); t.rotation.y = PI / 2; return k.group([0, 0, 0], t); } }) },
];
/** Krümel, the cat from the shelf, small enough to follow a mouse. */
const kruemel = (held: boolean) => sheet({ ...(held ? { name: 'held-katze', scale: 48, canvas: 84, pitch: 10, centerY: 0.72, clips: { idle: { frames: 4, fps: 4 } }, standalone: true } : { name: 'katze', scale: 15, canvas: 64, pitch: 32, centerY: 0.6, dirs: [0, 45, 90, 135, 180], contrast: 0.9, clips: { idle: { frames: 6, fps: 4 }, walk: { frames: 6, fps: 12 }, nap: { frames: 4, fps: 2 }, dig: { frames: 4, fps: 11 }, happy: { frames: 6, fps: 9 } } }), build(k) {
  const fur = k.mat('#f0d9bd'), patch = k.mat('#c9814f'), dark = k.mat('#7a4b46'), pink = k.mat('#f2929b', { weight: 1.5 }), line = k.mat('#5b3440', { flat: true, weight: 4, soft: true }), red = k.mat('#d9536f'), bell = k.mat('#ffcf4a', { weight: 2 });
  const spot = (x: number, y: number, z: number) => (sin(x * 4 + 1) + cos(y * 5) + sin(z * 4.6 + x) > 0.95 ? patch : fur);
  const root = k.group(), body = k.group([0, 0.42, 0], k.sdf(S.egg(0, 0, 0, 0.3, 0.29, 0.44), spot, [[-0.5, -0.5, -0.65], [0.5, 0.5, 0.65]], 0.045));
  const head = k.group([0, 0.3, 0.4], k.sdf(S.melt(0.08, S.egg(0, 0.06, 0, 0.42, 0.34, 0.34), S.limb([-0.25, 0.26, 0], [-0.33, 0.52, 0], 0.13, 0.03), S.limb([0.25, 0.26, 0], [0.33, 0.52, 0], 0.13, 0.03)), (x, y) => (y > 0.42 ? dark : x > 0.08 && y > 0.05 ? patch : fur), [[-0.65, -0.45, -0.5], [0.65, 0.7, 0.5]], 0.04), k.ball(0.045, pink, [0, 0, 0.35]));
  const open = k.group([0, 0, 0], ...[-1, 1].map((s) => k.ball(0.095, k.mat('#2b1d33', { flat: true, weight: 5, soft: true }), [0.17 * s, 0.13, 0.3], [0.85, 1.35, 0.5]))), shut = k.group([0, 0, 0], ...[-1, 1].map((s) => { const a = k.geo(new THREE.TorusGeometry(0.095, 0.036, 6, 12, PI), line, [0.18 * s, 0.1, 0.32]); a.rotation.z = PI; return a; }));
  if (held) { const w = k.mat('#ffffff', { flat: true, weight: 9, soft: true }), m = k.mat('#7a4b46', { flat: true, weight: 3, soft: true }); for (const s of [-1, 1]) { open.add(k.ball(0.03, w, [0.17 * s - 0.03, 0.19, 0.345])); const a = k.geo(new THREE.TorusGeometry(0.045, 0.014, 6, 10, PI), m, [0.045 * s, -0.05, 0.345]); a.rotation.z = PI; head.add(a); } }
  head.add(open, shut, ...[-1, 1].map((s) => k.ball(0.06, pink, [0.29 * s, -0.04, 0.26], [1.1, 0.6, 0.5])));
  const band = k.torus(0.24, 0.05, red, [0, 0.12, 0.3]); band.rotation.x = PI / 2 - 0.5; body.add(band, k.ball(0.065, bell, [0, -0.02, 0.5]), head);
  const tail = Array.from({ length: 6 }, (_, i) => k.ball(0.1 - i * 0.006, i > 3 ? dark : i % 2 ? patch : fur)); for (const q of tail) body.add(q);
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => { const g = k.group([x * 0.17, 0.26, z * 0.24], k.tube(0.08, 0.085, 0.24, fur, [0, -0.24, 0], 10), k.ball(0.095, fur, [0, -0.2, 0.04], [1, 0.7, 1.3])); root.add(g); return g; });
  root.add(body);
  return { root, pose({ clip, a, frame }: Pose) {
    const go = clip === 'walk', nap = clip === 'nap', dig = clip === 'dig', joy = clip === 'happy', sit = clip === 'idle' || joy, s = sin(a);
    const blink = held && frame === 3; open.visible = !nap && !joy && !blink; shut.visible = nap || joy || blink;
    body.position.y = nap ? 0.24 + s * 0.012 : sit ? 0.38 : dig ? 0.36 : 0.42 + (go ? abs(s) * 0.05 : 0); body.rotation.set(sit ? -0.5 : dig ? 0.42 : 0, 0, go ? s * 0.05 : 0); body.scale.set(1, nap ? 0.86 + s * 0.03 : 1, 1);
    head.position.set(nap ? 0.12 : 0, nap ? 0.06 : 0.3, sit ? 0.3 : 0.4); head.rotation.set(sit ? 0.18 : nap ? 0.1 : dig ? -0.3 : -0.28, nap ? 0.5 : 0, joy ? s * 0.22 : nap ? -0.25 : sit ? s * 0.05 : 0);
    legs.forEach((l, i) => { const front = i < 2; l.visible = !nap; l.position.z = front ? (sit ? 0.2 : 0.24) : sit ? -0.06 : -0.24; l.position.x = (i % 2 ? 1 : -1) * (sit && !front ? 0.26 : 0.17); l.position.y = 0.26; l.rotation.x = go ? sin(a + (i === 0 || i === 3 ? 0 : PI)) * 0.7 : dig && front ? -0.7 + sin(a + i * PI) * 0.6 : 0; });
    tail.forEach((m, i) => { const u = i / 5; if (nap) m.position.set(-0.28 - sin(u * 2.6) * 0.14, -0.12, -0.34 + u * 0.75); else m.position.set(sin(a * (go ? 1 : 0.5) + u * 2) * 0.16 * u, (sit ? -0.2 : 0.05) + (sit ? u * u * 0.5 : u * 0.55), -0.42 - sin(u * 2.2) * 0.2); });
  } };
} });
const make = (b: Beast, baby: boolean): SheetDef => sheet({ name: baby ? `${b.name}-klein` : b.name, scale: baby ? (b.small ?? b.scale * 0.68) : b.scale, canvas: 64, pitch: 32, centerY: 0.6, dirs: [0, 45, 90, 135, 180], contrast: 0.9, clips: { idle: { frames: 6, fps: 3 }, walk: { frames: 6, fps: 9 }, happy: { frames: 6, fps: 11 } }, build: (k) => b.build(k, baby) });
export { beasts };
export default [kruemel(false), kruemel(true), ...beasts.flatMap((b) => [make(b, false), make(b, true)])];
