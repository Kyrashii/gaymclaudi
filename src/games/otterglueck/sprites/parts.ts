import { S, THREE, star, type Kit, type Mat, type Paint, type Pose, type Rig } from '@sprites';

export type V3 = [number, number, number];
export type Skin = (x: number, y: number, z: number) => Mat;
const { sin, cos, PI, abs, hypot, sqrt, max } = Math;

/** Shared small stuff: eyes that survive 20 pixels, cheeks and a mouth. */
export function face(k: Kit, x: number, y: number, z: number, r: number, o: { cheek?: string | null; mouth?: boolean; sleepy?: boolean; white?: boolean } = {}) {
  const eye = k.mat('#2b1d33', { flat: true, weight: 4, soft: true }), shine = k.mat('#ffffff', { flat: true, weight: 9, soft: true }), g = k.group([x, y, z]);
  if (o.white) g.add(k.ball(r * 1.55, k.mat('#fffaf0', { flat: true, soft: true, weight: 1.6 }), [0, 0, -0.03], [1, 1, 0.5]));
  const lid = k.ball(r, eye, [0, 0, 0.02], [0.92, o.sleepy ? 0.45 : 1.2, 0.5]);
  g.add(lid, k.ball(r * 0.38, shine, [r * 0.28, r * 0.45, r * 0.55], [1, 1, 0.4]));
  if (o.cheek !== null) g.add(k.ball(r * 0.85, k.mat(o.cheek ?? '#ff9a9a', { flat: true, weight: 1.6, soft: true }), [r * 0.5, -r * 1.75, 0], [1.1, 0.6, 0.4]));
  if (o.mouth !== false) { const m = k.geo(new THREE.TorusGeometry(r * 0.7, r * 0.17, 6, 14, PI * 0.8).rotateZ(PI * 1.1), eye, [r * 2.1, -r * 0.9, 0]); g.add(m); }
  return g;
}

type TailKind = 'gabel' | 'faecher' | 'rund' | 'sichel' | 'schleier' | 'keiner';
type FinKind = 'segel' | 'spitz' | 'welle' | 'stachel' | 'rund' | 'keine';
export interface FishLook {
  /** Half length, half height, half thickness. */
  body?: V3;
  c: string; belly?: string; fin?: string; mark?: string; mark2?: string;
  /** 1 and 2 use the marking colours, 0 leaves the skin alone. */
  pat?(x: number, y: number, z: number): number | boolean;
  tail?: TailKind; top?: FinKind; eye?: number; cheek?: string | null; white?: boolean; glow?: number; sleepy?: boolean; snout?: number;
  extra?(k: Kit, body: THREE.Group, m: { skin: Mat; belly: Mat; fin: Mat; mark: Mat; mark2: Mat }): ((p: Pose) => void) | void;
}
const wing = (pts: [number, number][], k: Kit, m: Paint, d = 0.05) => k.cookie(pts, d, m, [0, 0, 0], 0.025);
export function tailFin(k: Kit, kind: TailKind, m: Paint, h: number) {
  const s = h * 1.25;
  const pts: Record<TailKind, [number, number][]> = {
    gabel: [[0.1, 0], [-0.2 * 1, 0.2], [-0.62, s], [-0.42, 0.02], [-0.62, -s], [-0.2, -0.2]], faecher: [[0.1, 0.05], [-0.4, s], [-0.62, s * 0.55], [-0.52, 0], [-0.62, -s * 0.55], [-0.4, -s], [0.1, -0.05]],
    rund: [[0.1, 0.08], [-0.25, s * 0.72], [-0.52, s * 0.6], [-0.64, 0], [-0.52, -s * 0.6], [-0.25, -s * 0.72], [0.1, -0.08]], sichel: [[0.1, 0.04], [-0.12, 0.14], [-0.6, s * 1.25], [-0.3, 0], [-0.6, -s * 1.25], [-0.12, -0.14], [0.1, -0.04]],
    schleier: [[0.1, 0.05], [-0.3, s * 0.95], [-0.85, s * 1.2], [-0.72, s * 0.5], [-1, s * 0.1], [-0.72, -s * 0.35], [-0.9, -s * 1.1], [-0.3, -s * 0.85], [0.1, -0.05]], keiner: [[0, 0], [0.02, 0.02], [0.02, 0]],
  };
  return wing(pts[kind], k, m);
}
export function fish(k: Kit, l: FishLook): Rig {
  const [a, b, c] = l.body ?? [0.78, 0.44, 0.3], g = l.glow ?? 0;
  const m = { skin: k.mat(l.c, { glow: g }), belly: k.mat(l.belly ?? '#fff4dc', { glow: g }), fin: k.mat(l.fin ?? l.c, { glow: g }), mark: k.mat(l.mark ?? l.c, { glow: g, weight: 1.3 }), mark2: k.mat(l.mark2 ?? l.mark ?? l.c, { glow: g, weight: 1.3 }) };
  const shape = S.melt(0.14, S.egg(0.1, 0, 0, a, b, c), S.egg(-a * 0.62, 0, 0, a * 0.42, b * 0.42, c * 0.5), ...(l.snout ? [S.egg(a * 0.85, -b * 0.12, 0, l.snout, b * 0.36, c * 0.55)] : []));
  const body = k.group();
  body.add(k.sdf(shape, (x, y, z) => { const p = Number(l.pat?.(x, y, z) ?? 0); return p === 1 ? m.mark : p === 2 ? m.mark2 : y < -b * 0.34 + (x - 0.1) * 0.1 ? m.belly : m.skin; }, [[-a - 0.5, -b - 0.25, -c - 0.2], [a + (l.snout ?? 0) + 0.35, b + 0.25, c + 0.2]], 0.04));
  const tail = k.group([-a * 0.92, 0, 0], tailFin(k, l.tail ?? 'faecher', m.fin, b)); body.add(tail);
  const top: Record<FinKind, [number, number][]> = {
    segel: [[0.35, 0], [0.16, 0.42], [-0.3, 0.3], [-0.42, 0]], spitz: [[0.22, 0], [-0.16, 0.42], [-0.2, 0]], welle: [[0.45, 0], [0.32, 0.2], [0.14, 0.15], [0, 0.27], [-0.18, 0.18], [-0.34, 0.25], [-0.48, 0]],
    stachel: [[0.42, 0], [0.36, 0.28], [0.22, 0.1], [0.12, 0.36], [0, 0.1], [-0.12, 0.32], [-0.22, 0.06], [-0.36, 0.2], [-0.42, 0]], rund: [[0.3, 0], [0.2, 0.2], [0, 0.26], [-0.2, 0.2], [-0.32, 0]], keine: [[0, 0], [0.02, 0.02], [0.02, 0]],
  };
  if (l.top !== 'keine') { const f = wing(top[l.top ?? 'rund'], k, m.fin); f.position.set(0.05, b * 0.82, 0); body.add(f); const u = wing([[0.14, 0], [-0.18, -0.24], [-0.16, 0]], k, m.fin); u.position.set(-0.22, -b * 0.8, 0); body.add(u); }
  const side = k.group([0.08, -b * 0.28, c * 0.92], k.ball(0.17, m.fin, [-0.1, -0.03, 0], [1.25, 0.72, 0.25])); body.add(side);
  const e = l.eye ?? 0.115; body.add(face(k, 0.1 + a * 0.58, b * 0.2, c * 0.8 + 0.02, e, { cheek: l.cheek, white: l.white, sleepy: l.sleepy }));
  const more = l.extra?.(k, body, m), root = k.group([0, 0, 0], body);
  return { root, pose(p) { tail.rotation.y = sin(p.a) * 0.75; body.rotation.y = -sin(p.a) * 0.12; body.position.y = cos(p.a) * 0.02; side.rotation.z = 0.35 + sin(p.a + 1) * 0.35; more?.(p); } };
}

/** Long and winding: a string of beads that a wave runs through. */
export function eel(k: Kit, o: { c: string; belly?: string; mark?: string; pat?(i: number, n: number): boolean; r?: number; fin?: string; n?: number; amp?: number; glow?: number; eye?: number; extra?(k: Kit, head: THREE.Group): void; cheek?: string | null }): Rig {
  const n = o.n ?? 17, r = o.r ?? 0.15, skin = k.mat(o.c, { glow: o.glow ?? 0 }), belly = k.mat(o.belly ?? o.c, { glow: o.glow ?? 0 }), mark = k.mat(o.mark ?? o.c, { glow: o.glow ?? 0 }), fin = k.mat(o.fin ?? o.c, { glow: o.glow ?? 0 }), root = k.group(), parts: THREE.Object3D[] = [];
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), q = r * (i === 0 ? 1.25 : 1.08 - u * 0.72), m = o.pat?.(i, n) ? mark : skin;
    const g = k.group([0, 0, 0], k.ball(q, (_x, y) => (y < -0.45 ? belly : m), [0, 0, 0], [1.25, 1, 0.9]));
    if (i > 1 && i < n - 1) g.add(k.ball(q * 0.5, fin, [0, q * 0.95, 0], [1.5, 0.9, 0.3]));
    parts.push(g); root.add(g);
  }
  const head = parts[0] as THREE.Group; head.add(k.ball(r * 0.8, skin, [r * 0.85, -r * 0.12, 0], [1.1, 0.75, 0.85]), face(k, r * 0.62, r * 0.35, r * 0.85, o.eye ?? 0.085, { cheek: o.cheek }));
  o.extra?.(k, head);
  return { root, pose(p) { parts.forEach((g, i) => { const u = i / (n - 1); g.position.set(0.86 - u * 1.86, sin(u * 7.2 + p.a) * (o.amp ?? 0.19) * (0.25 + u), 0); g.rotation.z = -cos(u * 7.2 + p.a) * 0.7 * (0.25 + u); }); } };
}

/** Seen from the side, wings beating towards the viewer. */
export function ray(k: Kit, o: { c: string; belly?: string; mark?: string; mark2?: string; pat?(x: number, z: number): number | boolean; tail?: string; round?: boolean; glow?: number; extra?(k: Kit, g: THREE.Group): void }): Rig {
  const w = { glow: o.glow ?? 0 }, skin = k.mat(o.c, w), belly = k.mat(o.belly ?? '#fff4dc', w), mark = k.mat(o.mark ?? o.c, w), mark2 = k.mat(o.mark2 ?? o.mark ?? o.c, w), tail = k.mat(o.tail ?? o.c, w), g = k.group(), wings: THREE.Object3D[] = [];
  const paint: Skin = (x, y, z) => { const p = Number(o.pat?.(x, z) ?? 0); return y < -0.03 ? belly : p === 1 ? mark : p === 2 ? mark2 : skin; };
  const f = o.round ? S.egg(0, 0, 0, 0.72, 0.13, 0.62) : S.melt(0.2, S.egg(0.12, 0, 0, 0.62, 0.17, 0.4), S.limb([0.15, 0, 0.1], [-0.18, 0.02, 0.86], 0.14, 0.03), S.limb([0.15, 0, -0.1], [-0.18, 0.02, -0.86], 0.14, 0.03), S.limb([-0.12, 0, 0.1], [-0.18, 0.02, 0.8], 0.12, 0.03), S.limb([-0.12, 0, -0.1], [-0.18, 0.02, -0.8], 0.12, 0.03));
  const body = k.sdf(f, paint, [[-0.95, -0.35, -1.05], [0.95, 0.35, 1.05]], 0.04); g.add(body); wings.push(body);
  if (!o.round) g.add(k.sdf(S.limb([-0.4, 0, 0], [-1.15, 0.08, 0], 0.07, 0.025), tail, [[-1.3, -0.2, -0.2], [-0.2, 0.3, 0.2]], 0.035));
  else g.add(k.ball(0.2, skin, [-0.76, 0, 0], [0.9, 0.35, 1.1]));
  for (const z of [0.2, -0.13]) g.add(k.ball(0.12, skin, [0.42, 0.13, z]), face(k, 0.46, 0.18, z + 0.07, 0.085, { mouth: z > 0, cheek: z > 0 ? undefined : null }));
  o.extra?.(k, g);
  const root = k.group([0, 0, 0], g); g.rotation.x = 0.72;
  return { root, pose(p) { g.scale.z = 1 + sin(p.a) * (o.round ? 0.04 : 0.16); g.rotation.z = sin(p.a) * 0.08; g.position.y = sin(p.a) * 0.05; } };
}

export function jelly(k: Kit, o: { cap: string; mark?: string; pat?(x: number, y: number, z: number): boolean; arms: string; glow?: number; tall?: number; arm?: number; extra?(k: Kit, g: THREE.Group): void; cheek?: string }): Rig {
  const w = { glow: o.glow ?? 0.12 }, cap = k.mat(o.cap, w), mark = k.mat(o.mark ?? o.cap, w), arms = k.mat(o.arms, w), t = o.tall ?? 0.62, g = k.group();
  g.add(k.sdf(S.cut(S.egg(0, 0.1, 0, 0.72, t, 0.6), S.box(0, -0.62, 0, 1, 0.55, 1), 0.12), (x, y, z) => (o.pat?.(x, y, z) ? mark : cap), [[-0.9, -0.3, -0.8], [0.9, 0.95, 0.8]], 0.045));
  const n = o.arm ?? 5, list = Array.from({ length: n }, (_, i) => { const a = k.group([(i - (n - 1) / 2) * (1.05 / n), -0.05, i % 2 ? 0.2 : -0.05]); const beads = Array.from({ length: 9 }, (_b, j) => { const b = k.ball(0.085 - j * 0.004, arms, [0, -0.1 - j * 0.075, 0]); a.add(b); return b; }); g.add(a); return beads; });
  for (const s of [-1, 1]) g.add(face(k, 0.14 + 0.24 * s, 0.14, 0.58, 0.1, { mouth: false, cheek: s > 0 ? o.cheek : null }));
  const eye = k.mat('#2b1d33', { flat: true, weight: 3, soft: true }); g.add(k.geo(new THREE.TorusGeometry(0.07, 0.022, 6, 12, PI).rotateZ(PI), eye, [0.14, 0.08, 0.62]));
  o.extra?.(k, g);
  return { root: k.group([0, 0, 0], g), pose(p) { const s = sin(p.a); g.scale.set(1 + s * 0.09, 1 - s * 0.1, 1 + s * 0.09); g.position.y = s * 0.07; list.forEach((b, i) => b.forEach((q, j) => { q.position.x = sin(p.a + j * 0.6 + i) * 0.03 * (j + 0.6); q.position.y = -0.1 - j * 0.075 * (1 - s * 0.1); })); } };
}

export function crab(k: Kit, o: { c: string; belly?: string; mark?: string; pat?(x: number, y: number, z: number): boolean; legs?: string; glow?: number; extra?(k: Kit, g: THREE.Group): void; wide?: number }): Rig {
  const w = { glow: o.glow ?? 0 }, skin = k.mat(o.c), belly = k.mat(o.belly ?? '#ffe3c4'), mark = k.mat(o.mark ?? o.c, w), legs = k.mat(o.legs ?? o.c), g = k.group([0, 0.05, 0]), W = o.wide ?? 0.6;
  g.add(k.sdf(S.egg(0, 0, 0, W, 0.4, 0.42), (x, y, z) => (o.pat?.(x, y, z) ? mark : y < -0.12 ? belly : skin), [[-0.8, -0.5, -0.6], [0.8, 0.5, 0.6]], 0.04));
  for (const s of [-1, 1]) { g.add(k.tube(0.05, 0.045, 0.24, skin, [0.2 * s, 0.3, 0.18], 10), k.ball(0.12, skin, [0.2 * s, 0.56, 0.18]), face(k, 0.2 * s + 0.02, 0.57, 0.27, 0.095, { mouth: false, cheek: null }), k.ball(0.08, k.mat('#ff9a9a', { flat: true, weight: 1.4, soft: true }), [0.32 * s, 0.08, 0.36], [1.1, 0.6, 0.4])); }
  g.add(k.geo(new THREE.TorusGeometry(0.08, 0.025, 6, 12, PI).rotateZ(PI), k.mat('#2b1d33', { flat: true, weight: 3, soft: true }), [0, 0.08, 0.42]));
  const feet = [-1, 1].flatMap((s) => [0, 1, 2].map((i) => { const q = k.group([s * (W * 0.62 + i * 0.06), -0.16, 0.2 - i * 0.2], k.sdf(S.melt(0.03, S.limb([0, 0, 0], [0.2 * s, 0.06, 0.02], 0.06), S.limb([0.2 * s, 0.06, 0.02], [0.28 * s, -0.26, 0.05], 0.06, 0.03)), legs, [[-0.45, -0.4, -0.15], [0.45, 0.2, 0.2]], 0.035)); g.add(q); return q; }));
  const claws = [-1, 1].map((s) => { const c = k.group([s * W * 0.9, 0.06, 0.24], k.sdf(S.limb([0, 0, 0], [0.18 * s, 0.14, 0.05], 0.08, 0.08), skin, [[-0.4, -0.2, -0.2], [0.4, 0.4, 0.3]], 0.04), k.sdf(S.cut(S.egg(0.27 * s, 0.3, 0.05, 0.2, 0.24, 0.13), S.limb([0.27 * s, 0.34, 0.05], [0.31 * s, 0.7, 0.05], 0.03, 0.12), 0.02), skin, [[-0.6, -0.1, -0.2], [0.6, 0.7, 0.3]], 0.035)); g.add(c); return c; });
  o.extra?.(k, g);
  return { root: k.group([0, 0, 0], g), pose(p) { g.position.y = 0.05 + abs(sin(p.a)) * 0.05; feet.forEach((f, i) => { f.rotation.z = sin(p.a + i * 2.1) * 0.25; }); claws.forEach((c, i) => { c.rotation.z = (i ? 1 : -1) * (0.05 + sin(p.a + i) * 0.22); }); } };
}

/** Octopus or, with a pointed cap, squid. */
export function kraken(k: Kit, o: { c: string; belly?: string; mark?: string; pat?(x: number, y: number, z: number): boolean; squid?: boolean; glow?: number; extra?(k: Kit, g: THREE.Group): void; arm?: (i: number, j: number) => boolean; cheek?: string }): Rig {
  const w = { glow: o.glow ?? 0 }, skin = k.mat(o.c, w), mark = k.mat(o.mark ?? o.c, w), belly = k.mat(o.belly ?? o.c, w), g = k.group([0, 0.2, 0]);
  const head = o.squid ? S.melt(0.12, S.limb([0, -0.05, 0], [0, 0.72, 0], 0.32, 0.06), S.egg(0, 0.5, 0, 0.42, 0.16, 0.07)) : S.melt(0.15, S.egg(0, 0.28, -0.02, 0.5, 0.48, 0.42), S.egg(0, -0.05, 0, 0.36, 0.24, 0.32));
  g.add(k.sdf(head, (x, y, z) => (o.pat?.(x, y, z) ? mark : skin), [[-0.7, -0.5, -0.6], [0.7, 0.95, 0.6]], 0.04));
  const arms = Array.from({ length: 6 }, (_, i) => { const beads = Array.from({ length: 8 }, (_b, j) => { const b = k.ball(0.125 - j * 0.011, o.arm?.(i, j) ? mark : j > 3 && i % 2 ? belly : skin); g.add(b); return b; }); return beads; });
  for (const s of [-1, 1]) g.add(face(k, 0.08 + 0.2 * s, o.squid ? 0.02 : 0.1, o.squid ? 0.31 : 0.4, 0.1, { mouth: false, cheek: s > 0 ? o.cheek : null }));
  g.add(k.geo(new THREE.TorusGeometry(0.07, 0.024, 6, 12, PI).rotateZ(PI), k.mat('#2b1d33', { flat: true, weight: 3, soft: true }), [0.08, o.squid ? -0.08 : 0, o.squid ? 0.33 : 0.42]));
  o.extra?.(k, g);
  return { root: k.group([0, 0, 0], g), pose(p) { g.position.y = 0.2 + sin(p.a) * 0.06; g.scale.set(1 - sin(p.a) * 0.04, 1 + sin(p.a) * 0.05, 1); arms.forEach((bs, i) => { const s = i - 2.5; bs.forEach((b, j) => { const u = j / 7; b.position.set(s * 0.13 + s * u * (o.squid ? 0.08 : 0.2 + sin(p.a) * 0.06) + sin(p.a + u * 4 + i * 1.3) * 0.09 * u, -0.2 - u * (o.squid ? 0.72 : 0.56) + (o.squid ? 0 : u * u * abs(s) * 0.12), (i % 2 ? 0.15 : -0.05)); }); }); } };
}

export function snail(k: Kit, o: { c: string; shell: string; mark?: string; extra?(k: Kit, g: THREE.Group, shell: THREE.Group): void; bare?: boolean }): Rig {
  const skin = k.mat(o.c), sh = k.mat(o.shell), mk = k.mat(o.mark ?? o.shell), g = k.group([0, -0.35, 0]);
  g.add(k.sdf(S.melt(0.16, S.limb([-0.75, -0.08, 0], [0.5, -0.04, 0], 0.08, 0.16), S.limb([0.5, 0, 0], [0.68, 0.34, 0.02], 0.17, 0.21)), skin, [[-1, -0.35, -0.4], [1.1, 0.75, 0.4]], 0.04));
  const stalks = [-1, 1].map((s) => { const e = k.group([0.72, 0.5, 0.1 * s], k.tube(0.035, 0.03, 0.2, skin, [0, 0, 0], 8), k.ball(0.06, skin, [0, 0.22, 0])); e.rotation.x = 0.3 * s; g.add(e); return e; });
  g.add(face(k, 0.76, 0.34, 0.19, 0.09));
  const shell = k.group([-0.12, 0.42, 0]);
  if (!o.bare) shell.add(k.sdf((x, y, z) => { const d = hypot(x, y), q = Math.atan2(y, x) / (PI * 2), ring = abs((((d / 0.52) * 2.1 - q) % 1 + 1) % 1 - 0.5); return max(d - 0.52, abs(z) - 0.32 * sqrt(max(0, 1 - (d / 0.52) ** 2 * 0.8)) + (ring < 0.13 ? 0.04 : 0)) * 0.8; }, (x, y) => { const d = hypot(x, y), q = Math.atan2(y, x) / (PI * 2); return abs((((d / 0.52) * 2.1 - q) % 1 + 1) % 1 - 0.5) < 0.14 ? mk : sh; }, [[-0.65, -0.65, -0.5], [0.65, 0.65, 0.5]], 0.04));
  g.add(shell); o.extra?.(k, g, shell);
  return { root: k.group([0, 0, 0], g), pose(p) { g.scale.set(1 + sin(p.a) * 0.045, 1 - sin(p.a) * 0.03, 1); stalks.forEach((s, i) => { s.rotation.z = sin(p.a + i) * 0.2; }); shell.rotation.z = sin(p.a) * 0.05; } };
}

export function starfish(k: Kit, o: { c: string; mark?: string; arms?: number; inner?: number; glow?: number; dots?: boolean; extra?(k: Kit, g: THREE.Group): void; sleepy?: boolean }): Rig {
  const skin = k.mat(o.c, { glow: o.glow ?? 0 }), mark = k.mat(o.mark ?? '#fff4dc', { glow: o.glow ?? 0, weight: 1.4 }), n = o.arms ?? 5, g = k.group();
  g.add(k.sdf(S.melt(0.16, S.egg(0, 0, 0, 0.34, 0.34, 0.2), ...Array.from({ length: n }, (_, i) => { const a = PI / 2 + (i / n) * PI * 2; return S.limb([0, 0, 0], [cos(a) * 0.72, sin(a) * 0.72, 0], o.inner ?? 0.2, 0.11); })), skin, [[-0.95, -0.95, -0.4], [0.95, 0.95, 0.4]], 0.045));
  if (o.dots !== false) for (let i = 0; i < n; i++) { const a = PI / 2 + (i / n) * PI * 2; for (const r of [0.42, 0.62]) g.add(k.ball(0.055, mark, [cos(a) * r, sin(a) * r, 0.15], [1, 1, 0.5])); }
  for (const s of [-1, 1]) g.add(face(k, 0.14 * s, 0.05, 0.2, 0.085, { mouth: false, sleepy: o.sleepy, cheek: null }), k.ball(0.06, k.mat('#ff8f8f', { flat: true, weight: 1.5, soft: true }), [0.24 * s, -0.08, 0.2], [1.1, 0.6, 0.4]));
  g.add(k.geo(new THREE.TorusGeometry(0.06, 0.022, 6, 12, PI).rotateZ(PI), k.mat('#2b1d33', { flat: true, weight: 3, soft: true }), [0, -0.05, 0.22]));
  o.extra?.(k, g);
  return { root: k.group([0, 0, 0], g), pose(p) { g.rotation.z = sin(p.a) * 0.12; g.scale.set(1 + cos(p.a) * 0.03, 1 - cos(p.a) * 0.03, 1); } };
}

export function seahorse(k: Kit, o: { c: string; belly: string; fin: string; glow?: number; extra?(k: Kit, g: THREE.Group): void }): Rig {
  const w = { glow: o.glow ?? 0 }, skin = k.mat(o.c, w), belly = k.mat(o.belly, w), fin = k.mat(o.fin, w), g = k.group();
  const tail = Array.from({ length: 9 }, (_, i) => { const u = i / 8, a = -0.6 - u * 4.3, r = 0.27 * (1 - u * 0.72); return S.ball(-0.02 + cos(a) * r - 0.08, -0.62 + sin(a) * r, 0, 0.115 - u * 0.06); });
  g.add(k.sdf(S.melt(0.1, S.egg(-0.02, -0.08, 0, 0.27, 0.4, 0.22), S.limb([0, 0.2, 0], [0.1, 0.52, 0], 0.16, 0.2), S.limb([0.16, 0.54, 0], [0.5, 0.42, 0], 0.15, 0.08), ...tail), (x, y) => (x > 0.06 && y < 0.25 && y > -0.5 && sin(y * 34) > -0.4 ? belly : skin), [[-0.6, -1.1, -0.45], [0.8, 0.95, 0.45]], 0.035));
  g.add(wing([[0, 0], [0.12, 0.2], [0, 0.18], [-0.06, 0.34], [-0.14, 0.12]], k, fin)); g.children[1].position.set(0.02, 0.66, 0);
  const back = k.group([-0.24, 0, 0], wing([[0.05, 0.16], [-0.24, 0.18], [-0.3, 0], [-0.22, -0.16], [0.05, -0.14]], k, fin)); g.add(back, face(k, 0.19, 0.57, 0.15, 0.09, { mouth: false }));
  o.extra?.(k, g);
  return { root: k.group([0, 0, 0], g), pose(p) { g.rotation.z = sin(p.a) * 0.16; g.position.y = cos(p.a) * 0.04; back.rotation.y = sin(p.a * 2) * 0.7; } };
}

export function shrimp(k: Kit, o: { c: string; mark?: string; glow?: number; legs?: string; extra?(k: Kit, g: THREE.Group): void }): Rig {
  const w = { glow: o.glow ?? 0 }, skin = k.mat(o.c, w), mark = k.mat(o.mark ?? o.c, w), legs = k.mat(o.legs ?? o.mark ?? o.c, w), g = k.group([0, 0.05, 0]);
  const at = (u: number): V3 => [0.5 - u * 1.05, 0.24 - 1.0 * (u - 0.35) ** 2 * 1.5, 0];
  const seg = Array.from({ length: 8 }, (_, i) => { const u = i / 7, [x, y] = at(u), b = k.ball(0.26 - u * 0.13, i % 2 ? mark : skin, [x, y, 0], [0.85, 1, 0.85]); g.add(b); return b; });
  const tail = k.group([-0.62, -0.5, 0], ...[-0.5, 0, 0.5].map((a) => { const f = k.ball(0.15, mark, [-cos(a) * 0.12, sin(a) * 0.14 - 0.05, 0], [1.3, 0.55, 0.4]); f.rotation.z = -a; return f; })); g.add(tail);
  g.add(face(k, 0.62, 0.2, 0.2, 0.095, { mouth: true }));
  const feel = [0, 1].map((i) => { const f = k.group([0.72, 0.3, 0.05 - i * 0.1], k.sdf(S.melt(0.03, S.limb([0, 0, 0], [0.24, 0.3, 0], 0.03, 0.025), S.limb([0.24, 0.3, 0], [0.12, 0.58, 0], 0.025, 0.018)), mark, [[-0.15, -0.1, -0.1], [0.4, 0.7, 0.1]], 0.03)); g.add(f); return f; });
  const feet = Array.from({ length: 5 }, (_, i) => { const f = k.group([0.42 - i * 0.17, -0.02, 0.1], k.sdf(S.limb([0, 0, 0], [0.05, -0.27, 0], 0.04, 0.025), legs, [[-0.1, -0.35, -0.1], [0.15, 0.1, 0.1]], 0.03)); g.add(f); return f; });
  o.extra?.(k, g);
  return { root: k.group([0, 0, 0], g), pose(p) { feet.forEach((f, i) => { f.rotation.z = sin(p.a + i) * 0.5; }); feel.forEach((f, i) => { f.rotation.z = sin(p.a + i * 0.6) * 0.18; }); tail.rotation.z = sin(p.a) * 0.3; g.position.y = 0.05 + sin(p.a) * 0.04; void seg; } };
}

export { star, S, THREE };
