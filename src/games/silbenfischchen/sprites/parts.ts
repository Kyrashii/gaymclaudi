import { S, THREE, star, type Kit, type Mat, type Paint, type Sdf } from '@sprites';

export const { sin, cos, PI, abs, max, min, hypot, floor } = Math;
export type V = [number, number, number];
type O3 = THREE.Object3D;
export { S, THREE, star };
export const INK = '#33233d';

/** Turned and moved, in one go. */
export const put = <T extends O3>(o: T, at: V, rx = 0, ry = 0, rz = 0): T => { o.position.set(...at); o.rotation.set(rx, ry, rz); return o; };
export const turn = <T extends O3>(o: T, rx = 0, ry = 0, rz = 0): T => { o.rotation.set(rx, ry, rz); return o; };
export const ring = (n: number, f: (i: number, a: number) => O3): O3[] => Array.from({ length: n }, (_, i) => f(i, (i * PI * 2) / n));
export const row = (n: number, f: (i: number) => O3): O3[] => Array.from({ length: n }, (_, i) => f(i));

/** Workbench for small round things with faces. Colours are plain hex strings; a '!' behind one makes it flat. */
export class Bench {
  private mats = new Map<string, Mat>();
  /** Shown while the eyes are open, and while they blink. */
  open: O3[] = []; shut: O3[] = [];
  constructor(readonly k: Kit) {}

  m(c: string): Mat {
    if (!this.mats.has(c)) { const flat = c.endsWith('!'); this.mats.set(c, this.k.mat(flat ? c.slice(0, -1) : c, flat ? { flat: true, soft: true, weight: 1.7 } : {})); }
    return this.mats.get(c)!;
  }
  private p(c: string | Paint): Paint { return typeof c === 'string' ? this.m(c) : c; }
  /** Two colours, picked per point. */
  mix(a: string, b: string, pick: (x: number, y: number, z: number) => boolean): Paint { const A = this.m(a), B = this.m(b); return (x, y, z) => (pick(x, y, z) ? B : A); }

  g(at: V, ...kids: O3[]) { return this.k.group(at, ...kids); }
  ball(x: number, y: number, z: number, r: number, c: string | Paint, sx = 1, sy = 1, sz = 1) { return this.k.ball(r, this.p(c), [x, y, z], [sx, sy, sz]); }
  egg(x: number, y: number, z: number, rx: number, ry: number, rz: number, c: string | Paint) { return this.k.ball(1, this.p(c), [x, y, z], [rx, ry, rz]); }
  /** Box with soft edges, standing on y. */
  box(w: number, h: number, d: number, c: string | Paint, at: V = [0, 0, 0], r = 0.07) {
    const cell = min(0.07, max(0.03, min(w, h, d) / 4)), e = cell * 2;
    return this.k.sdf(S.box(0, 0, 0, w / 2, h / 2, d / 2, min(r, w / 2, h / 2, d / 2)), this.p(c), [[-w / 2 - e, -h / 2 - e, -d / 2 - e], [w / 2 + e, h / 2 + e, d / 2 + e]], cell, [at[0], at[1] + h / 2, at[2]]);
  }
  slab(w: number, h: number, d: number, c: string | Paint, at: V = [0, 0, 0]) { return this.k.box(w, h, d, this.p(c), [at[0], at[1] + h / 2, at[2]]); }
  tube(r0: number, r1: number, h: number, c: string | Paint, at: V = [0, 0, 0], sides = 24) { return this.k.tube(r0, r1, h, this.p(c), at, sides); }
  lathe(profile: [number, number][], c: string | Paint, at: V = [0, 0, 0]) { return this.k.lathe(profile, this.p(c), at, 36); }
  torus(r: number, t: number, c: string | Paint, at: V = [0, 0, 0]) { return this.k.torus(r, t, this.p(c), at); }
  arc(r: number, t: number, a: number, c: string, at: V, rz = 0) { return put(this.k.geo(new THREE.TorusGeometry(r, t, 8, 20, a), this.m(c)), at, 0, 0, rz); }
  cookie(pts: [number, number][], d: number, c: string | Paint, at: V = [0, 0, 0], bevel = 0.04) { return this.k.cookie(pts, d, this.p(c), at, bevel); }
  rope(pts: V[], r: number, c: string, seg = 28) { return this.k.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 10), this.m(c)); }
  limb(p: V, q: V, r0: number, r1: number, c: string | Paint) {
    const R = max(r0, r1) + 0.06, lo = [0, 1, 2].map((i) => min(p[i], q[i]) - R) as V, hi = [0, 1, 2].map((i) => max(p[i], q[i]) + R) as V;
    return this.k.sdf(S.limb(p, q, r0, r1), this.p(c), [lo, hi], max(0.025, min(0.05, min(r0, r1) / 1.6)));
  }
  sdf(f: Sdf, c: string | Paint, lo: V, hi: V, cell = 0.05) { return this.k.sdf(f, this.p(c), [lo, hi], cell); }

  /** Eyes that can blink. */
  eyes(x: number, y: number, z: number, r = 0.075, yaw = 0.2) {
    const ink = this.memo('ink', () => this.k.mat(INK, { flat: true, soft: true, weight: 4 })), shine = this.memo('shine', () => this.k.mat('#ffffff', { flat: true, soft: true, weight: 6 }));
    return this.g([0, 0, 0], ...[-1, 1].map((s) => {
      const e = this.k.group([x * s, y, z]); e.rotation.y = s * yaw;
      const o = this.k.group([0, 0, 0], this.k.ball(r, ink, [0, 0, 0], [0.9, 1.2, 0.5]), this.k.ball(r * 0.38, shine, [-r * 0.28, r * 0.5, r * 0.42]));
      const c = turn(this.k.group([0, 0, r * 0.3], this.k.geo(new THREE.TorusGeometry(r * 0.9, r * 0.27, 8, 14, PI), ink)), 0, 0, PI);
      e.add(o, c); this.open.push(o); this.shut.push(c);
      return e;
    }));
  }
  private extra = new Map<string, Mat>();
  private memo(key: string, make: () => Mat) { if (!this.extra.has(key)) this.extra.set(key, make()); return this.extra.get(key)!; }
  /** Eyes, smile and cheeks. `s` is the size, `w` the distance of the eyes. */
  face(x: number, y: number, z: number, s = 1, w = 0.17, mouth: 'smile' | 'o' | 'flat' | 'none' = 'smile', cheeks: string | null = '#f58fa3') {
    const r = 0.068 * s, ink = this.memo('ink', () => this.k.mat(INK, { flat: true, soft: true, weight: 4 })), g = this.eyes(w * s, 0, 0, r, 0.15);
    g.position.set(x, y, z);
    if (mouth === 'smile') g.add(put(this.k.geo(new THREE.TorusGeometry(0.058 * s, 0.021 * s, 8, 12, PI), ink), [0, -0.045 * s, 0.02], 0, 0, PI));
    if (mouth === 'o') g.add(this.k.ball(0.045 * s, ink, [0, -0.1 * s, 0.02], [1, 1.2, 0.5]));
    if (mouth === 'flat') g.add(this.k.box(0.11 * s, 0.035 * s, 0.03, ink, [0, -0.08 * s, 0.02]));
    if (cheeks) g.add(...[-1, 1].map((q) => this.k.ball(0.055 * s, this.memo(`cheek${cheeks}`, () => this.k.mat(cheeks, { flat: true, soft: true, weight: 1.6 })), [q * (w + 0.07) * s, -0.1 * s, -0.045 * s], [1.15, 0.7, 0.5])));
    return g;
  }
}
export type Make = (b: Bench) => O3[];

/* ------------------------------------------------------------------ creatures */

export interface Beast {
  c: string; belly?: string; c2?: string;
  ears?: 'lang' | 'rund' | 'spitz' | 'schlapp' | 'pinsel' | 'klein' | 'blatt' | 'keine'; earIn?: string;
  /** Muzzle: colour, size and nose colour. */
  snout?: string; snoutR?: number; nose?: string;
  tail?: 'busch' | 'duenn' | 'puschel' | 'quaste' | 'ringel' | 'keiner'; tailTip?: string;
  coat?: (x: number, y: number, z: number) => boolean; mask?: (x: number, y: number, z: number) => boolean;
  /** Head size and height. */
  head?: number; y?: number; fat?: number; mouth?: 'smile' | 'o' | 'flat' | 'none'; legs?: string; eyeY?: number; eyeW?: number;
}
/** Sits and looks at you: big head, small body. */
export function beast(b: Bench, o: Beast): O3[] {
  const R = o.head ?? 0.47, hy = o.y ?? 1.0, belly = o.belly ?? o.c, c2 = o.c2 ?? belly, inn = o.earIn ?? '#f3a7b0', f = o.fat ?? 1, legs = o.legs ?? o.c;
  const coat = o.coat ? b.mix(o.c, c2, o.coat) : o.c, skin = o.mask ? b.mix(o.c, c2, o.mask) : coat;
  const out: O3[] = [
    b.egg(0, 0.36, 0, 0.36 * f, 0.4, 0.32 * f, coat), b.egg(0, 0.34, 0.14, 0.24 * f, 0.29, 0.22, belly),
    b.egg(-0.19 * f, 0.07, 0.22, 0.13, 0.09, 0.17, legs), b.egg(0.19 * f, 0.07, 0.22, 0.13, 0.09, 0.17, legs),
    b.k.group([0, hy, 0.05], b.k.geo(new THREE.SphereGeometry(R, 40, 30), typeof skin === 'string' ? b.m(skin) : skin)),
  ];
  out[4].scale.set(1.08, 0.92, 0.95);
  const e = o.ears ?? 'rund', side = (fn: (s: number) => O3[]) => [-1, 1].flatMap(fn);
  if (e === 'rund') out.push(...side((s) => [b.ball(s * R * 0.78, hy + R * 0.66, 0, R * 0.34, o.c, 1, 1, 0.6), b.ball(s * R * 0.78, hy + R * 0.64, 0.08, R * 0.2, inn, 1, 1, 0.5)]));
  if (e === 'klein') out.push(...side((s) => [b.ball(s * R * 0.8, hy + R * 0.7, 0, R * 0.2, o.c)]));
  if (e === 'spitz' || e === 'pinsel') out.push(...side((s) => [put(b.tube(R * 0.38, 0.02, R * 0.72, o.c), [s * R * 0.62, hy + R * 0.52, 0], 0, 0, -s * 0.28), put(b.tube(R * 0.22, 0.02, R * 0.45, inn), [s * R * 0.62, hy + R * 0.56, R * 0.2], 0, 0, -s * 0.28), ...(e === 'pinsel' ? [b.limb([s * R * 0.83, hy + R * 1.15, 0], [s * R * 0.95, hy + R * 1.5, 0], 0.045, 0.02, INK)] : [])]));
  if (e === 'lang') out.push(...side((s) => [put(b.egg(0, 0.3, 0, 0.105, 0.42, 0.08, o.c), [s * 0.17, hy + R * 0.72, 0], 0, 0, -s * 0.13), put(b.egg(0, 0.32, 0.06, 0.055, 0.3, 0.05, inn), [s * 0.17, hy + R * 0.72, 0], 0, 0, -s * 0.13)]));
  if (e === 'schlapp') out.push(...side((s) => [put(b.egg(0, -0.17, 0, 0.13, 0.27, 0.1, c2), [s * R * 0.98, hy + R * 0.42, 0.06], 0, 0, s * 0.3)]));
  if (e === 'blatt') out.push(...side((s) => [put(b.egg(0.16, 0, 0, 0.2, 0.09, 0.08, o.c), [s * R * 0.85, hy + R * 0.35, 0], 0, s > 0 ? 0 : PI, s > 0 ? -0.15 : 0.15)]));
  const sr = o.snoutR ?? 0.17;
  if (o.snout) out.push(b.egg(0, hy - R * 0.27, R * 0.86, sr * 1.25, sr * 0.8, sr * 0.8, o.snout));
  const nz = R * 0.86 + (o.snout ? sr * 0.75 : R * 0.14);
  if (o.nose) out.push(b.egg(0, hy - R * 0.14, nz, 0.065, 0.045, 0.04, `${o.nose}!`));
  out.push(b.face(0, hy + (o.eyeY ?? 0.05), R * 0.94, 1.05, o.eyeW ?? 0.2, 'none'));
  if ((o.mouth ?? 'smile') !== 'none') out.push(b.arc(0.055, 0.02, PI, `${INK}!`, [0, hy - R * 0.27, nz + 0.02], PI));
  const t = o.tail ?? 'duenn', tip = o.tailTip ?? o.c;
  if (t === 'busch') out.push(b.sdf(S.melt(0.1, S.limb([0.2, 0.15, -0.15], [0.62, 0.35, -0.2], 0.1, 0.2), S.limb([0.62, 0.35, -0.2], [0.68, 0.72, -0.2], 0.2, 0.05)), b.mix(o.c, tip, (_x, y) => y > 0.55), [0, -0.1, -0.5], [1, 0.95, 0.15]));
  if (t === 'duenn') out.push(b.rope([[0.2, 0.15, -0.2], [0.5, 0.12, -0.15], [0.62, 0.35, -0.15], [0.55, 0.6, -0.15]], 0.055, tip));
  if (t === 'puschel') out.push(b.ball(0.33, 0.2, -0.22, 0.15, tip));
  if (t === 'quaste') out.push(b.rope([[0.2, 0.15, -0.2], [0.5, 0.1, -0.15], [0.62, 0.32, -0.15]], 0.04, o.c), b.ball(0.63, 0.42, -0.15, 0.11, tip));
  if (t === 'ringel') out.push(put(b.torus(0.09, 0.035, tip), [0.4, 0.38, -0.12], 0, 0.6));
  return out;
}

export interface Bird { c: string; belly: string; beak: string; wing?: string; crest?: string; ink?: string; legs?: string; r?: number; long?: boolean; eyeRing?: string; cheek?: string | null }
export function bird(b: Bench, o: Bird): O3[] {
  const r = o.r ?? 0.52, y = 0.28 + r, w = o.wing ?? o.c, l = o.legs ?? '#e8964a';
  return [
    b.egg(0, y, 0, r, r * 1.02, r * 0.92, o.c), b.egg(0, y - r * 0.32, r * 0.3, r * 0.72, r * 0.66, r * 0.68, o.belly),
    ...[-1, 1].flatMap((s) => [put(b.egg(0, -0.16, 0, 0.13, 0.32, 0.22, w), [s * r * 0.98, y + 0.02, -0.02], 0, 0, s * 0.35), b.tube(0.035, 0.035, 0.24, l, [s * 0.16, 0.05, 0.05], 10), b.egg(s * 0.16, 0.04, 0.12, 0.09, 0.04, 0.13, l)]),
    put(b.tube(o.long ? 0.1 : 0.12, 0.01, o.long ? 0.36 : 0.22, o.beak), [0, y + r * 0.1, r * 0.86], PI / 2 + 0.15),
    ...(o.eyeRing ? [-1, 1].map((s) => b.egg(s * 0.21, y + r * 0.3, r * 0.76, 0.16, 0.17, 0.08, o.eyeRing!)) : []),
    b.face(0, y + r * 0.3, r * 0.88, 1.05, 0.2, 'none', o.cheek === undefined ? '#f58fa3' : o.cheek),
    put(b.egg(0, 0, 0, 0.16, 0.06, 0.28, w), [0, y - 0.18, -r * 0.95], 0.5),
    ...(o.crest ? row(3, (i) => put(b.egg(0, 0.1, 0, 0.05, 0.14, 0.05, o.crest!), [(i - 1) * 0.09, y + r * 0.92, 0], 0, 0, (1 - i) * 0.35)) : []),
  ];
}

export interface Swimmer { c: string; belly: string; fin?: string; coat?: (x: number, y: number, z: number) => boolean; c2?: string; long?: number; shark?: boolean }
/** Fish seen from the side, looking left. */
export function swimmer(b: Bench, o: Swimmer): O3[] {
  const f = o.fin ?? o.c, L = o.long ?? 0.62, A = b.m(o.c), B = b.m(o.belly), C = b.m(o.c2 ?? o.c);
  const g = b.g([-0.08, 0.75, 0], b.k.geo(new THREE.SphereGeometry(1, 40, 30), (x, y, z) => (y < -0.25 ? B : o.coat?.(x, y, z) ? C : A)));
  g.scale.set(L, 0.42, 0.34);
  return [g,
    b.cookie(o.shark ? [[0, 0], [0.3, 0.42], [0.18, 0.05], [0.26, -0.24]] : [[0, 0], [0.3, 0.3], [0.24, 0], [0.3, -0.3]], 0.08, f, [L - 0.16, 0.76, 0]),
    b.cookie(o.shark ? [[-0.2, 0], [0.1, 0.38], [0.2, 0]] : [[-0.25, 0], [-0.05, 0.24], [0.25, 0.16], [0.25, 0]], 0.07, f, [-0.02, 1.08, 0]),
    put(b.egg(0.12, 0, 0, 0.19, 0.09, 0.04, f), [0.02, 0.66, 0.34], 0, 0, -0.5),
    b.face(-L * 0.55, 0.82, 0.3, 1.05, 0.15, 'smile'),
  ];
}

export interface Person { skin?: string; hair?: string; style?: 'kurz' | 'lang' | 'zoepfe' | 'dutt' | 'glatze' | 'keine'; top: string; bottom?: string; beard?: string; long?: boolean; arms?: string; mouth?: 'smile' | 'o' }
/** Little person, everything rounded. Extra pieces are added by the caller; the head sits at y = 1.08, r = 0.42. */
export function person(b: Bench, o: Person): O3[] {
  const skin = o.skin ?? '#ffd9b8', hair = o.hair ?? '#7a4a34', arm = o.arms ?? o.top;
  const out: O3[] = [
    b.lathe(o.long ? [[0, 0], [0.42, 0], [0.44, 0.06], [0.2, 0.72], [0, 0.76]] : [[0, 0.16], [0.3, 0.16], [0.31, 0.22], [0.2, 0.72], [0, 0.76]], o.top),
    ...(o.long ? [] : [-1, 1].flatMap((s) => [b.tube(0.1, 0.1, 0.22, o.bottom ?? '#5a6ea8', [s * 0.14, 0.02, 0], 12), b.egg(s * 0.14, 0.05, 0.05, 0.12, 0.07, 0.16, '#5b4152')])),
    ...[-1, 1].flatMap((s) => [b.limb([s * 0.22, 0.6, 0.02], [s * 0.42, 0.34, 0.1], 0.085, 0.075, arm), b.ball(s * 0.44, 0.3, 0.12, 0.085, skin)]),
    b.egg(0, 1.08, 0, 0.43, 0.4, 0.39, skin), b.face(0, 1.06, 0.37, 1, 0.17, o.mouth ?? 'smile'),
  ];
  const s = o.style ?? 'kurz', cap = (low: number) => b.sdf(S.cut(S.egg(0, 1.11, -0.03, 0.47, 0.44, 0.44), S.box(0, low - 0.6, 0.3, 1, 0.72, 0.42, 0.06), 0.05), hair, [-0.6, 0.6, -0.6], [0.6, 1.65, 0.55], 0.05);
  if (s !== 'glatze' && s !== 'keine') out.push(cap(1.12));
  if (s === 'lang') out.push(...[-1, 1].map((q) => b.limb([q * 0.38, 1.1, -0.1], [q * 0.42, 0.62, -0.08], 0.14, 0.1, hair)));
  if (s === 'zoepfe') out.push(...[-1, 1].flatMap((q) => [b.limb([q * 0.44, 1.1, -0.05], [q * 0.56, 0.72, 0], 0.1, 0.06, hair), b.ball(q * 0.45, 1.06, -0.02, 0.07, '#ef6f7f')]));
  if (s === 'dutt') out.push(b.ball(0, 1.56, -0.08, 0.18, hair));
  if (o.beard) out.push(b.sdf(S.melt(0.08, S.egg(0, 0.86, 0.26, 0.28, 0.2, 0.14), S.egg(0, 0.68, 0.26, 0.17, 0.2, 0.1)), o.beard, [-0.5, 0.3, 0], [0.5, 1.2, 0.55], 0.045));
  return out;
}

/** Stem with two leaves and a blossom made by the caller at y = 1.15. */
export const stem = (b: Bench, h = 1.0, c = '#6fb35c'): O3[] => [b.rope([[0, 0, 0], [0.05, h * 0.5, 0], [0, h, 0]], 0.05, c), put(b.egg(0.17, 0, 0, 0.2, 0.08, 0.1, c), [0.03, 0.3, 0.02], 0, 0, 0.5), put(b.egg(-0.17, 0, 0, 0.2, 0.08, 0.1, c), [0.02, 0.42, 0.02], 0, 0, -0.5)];
export const flame = (b: Bench, x: number, y: number, z: number, s = 1): O3[] => [b.sdf(S.melt(0.08 * s, S.ball(x, y + 0.12 * s, z, 0.13 * s), S.limb([x, y + 0.2 * s, z], [x + 0.03 * s, y + 0.44 * s, z], 0.08 * s, 0.015 * s)), '#ff9d3c!', [x - 0.3 * s, y - 0.1 * s, z - 0.3 * s], [x + 0.3 * s, y + 0.6 * s, z + 0.3 * s], 0.035), b.egg(x, y + 0.13 * s, z + 0.1 * s, 0.06 * s, 0.11 * s, 0.05 * s, '#ffe680!')];
export const pine = (b: Bench, x: number, z: number, s: number, c = '#4f9a6a'): O3[] => [b.tube(0.08 * s, 0.07 * s, 0.25 * s, '#8a5a44', [x, 0, z], 10), b.tube(0.42 * s, 0.1 * s, 0.5 * s, c, [x, 0.2 * s, z]), b.tube(0.33 * s, 0.07 * s, 0.45 * s, c, [x, 0.52 * s, z]), b.tube(0.23 * s, 0.01, 0.42 * s, c, [x, 0.84 * s, z])];
export const cloudy = (b: Bench, x: number, y: number, z: number, s: number, c: string): O3 => b.sdf(S.melt(0.1 * s, S.ball(x, y, z, 0.3 * s), S.ball(x - 0.33 * s, y - 0.06 * s, z, 0.21 * s), S.ball(x + 0.34 * s, y - 0.05 * s, z, 0.22 * s), S.ball(x + 0.13 * s, y + 0.14 * s, z, 0.22 * s)), c, [x - 0.7 * s, y - 0.45 * s, z - 0.4 * s], [x + 0.7 * s, y + 0.5 * s, z + 0.4 * s], 0.045);
/** Leaves on a rough ball. */
export const crown = (b: Bench, x: number, y: number, z: number, r: number, c: string, c2: string): O3 => b.sdf((X, Y, Z) => hypot(X - x, (Y - y) * 1.08, Z - z) - r - 0.05 * sin(X * 11) * sin(Y * 10 + 1) * cos(Z * 11), b.mix(c, c2, (X, Y, Z) => sin(X * 13) * sin(Y * 12) * cos(Z * 9) > 0.32), [x - r - 0.12, y - r - 0.12, z - r - 0.12], [x + r + 0.12, y + r + 0.12, z + r + 0.12], 0.055);
