/**
 * Sprite pipeline API: describe a small 3D model, get pixel art.
 * See README.md, "3D models to pixel art".
 */
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export { THREE };

export interface Mat {
  id: number;
  /** Base colour, or a full ramp from darkest to lightest. */
  ramp: string[];
  /** 0..1, how much the pixel glows on its own, whatever the scene light is. */
  glow: number;
  /** Weight in the downsampling vote. Raise it for tiny details such as eyes. */
  weight: number;
  /** Ignore shading: always the middle ramp colour. */
  flat: boolean;
  /** Draw no inner contour line on this material. */
  soft: boolean;
}

export type Paint = Mat | ((x: number, y: number, z: number) => Mat);
type V3 = [number, number, number];

export interface Pose {
  clip: string;
  /** 0..1 through the clip; loops are seamless when a pose uses sin/cos of `a`. */
  t: number;
  /** t as an angle, 0..2π */
  a: number;
  frame: number;
  /** Heading in degrees. 0 looks at the camera, 90 looks right. */
  yaw: number;
}

export interface Rig {
  root: THREE.Object3D;
  pose?(p: Pose): void;
}

export interface Clip {
  frames: number;
  fps: number;
  loop?: boolean;
}

export interface SheetDef {
  /** Frames end up in the atlas as `<name>/<clip>/<dir>/<frame>`. */
  name: string;
  /** Pixels per model unit. */
  scale: number;
  /** Render canvas in pixels; frames are trimmed afterwards, so be generous. */
  canvas?: number | [number, number];
  /** Camera pitch in degrees: 0 is a side view, 90 is top-down. */
  pitch?: number;
  /** Headings to render, in degrees. The runtime mirrors the missing half. */
  dirs?: number[];
  clips?: Record<string, Clip>;
  /** 'auto' tints the outline by the material next to it. */
  outline?: 'auto' | 'none' | string;
  /** Contrast of the baked light. Lower it for games that light sprites live. */
  contrast?: number;
  /** Model y that sits at the vertical middle of the canvas. */
  centerY?: number;
  /** Write a standalone, untrimmed PNG strip (covers, page art) instead of using the atlas. */
  standalone?: boolean;
  /** Direction towards the key light, in view space. */
  light?: V3;
  build(k: Kit): Rig;
}

export const sheet = (def: SheetDef): SheetDef => def;

/* ---------------------------------------------------------------- colour */

type Lch = { L: number; C: number; h: number };
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

export function toLch(hex: string): Lch {
  const n = parseInt(hex.slice(1), 16);
  const r = lin((n >> 16) / 255), g = lin(((n >> 8) & 255) / 255), b = lin((n & 255) / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, C: Math.hypot(A, B), h: (Math.atan2(B, A) * 180) / Math.PI };
}

export function fromLch({ L, C, h }: Lch): string {
  const rgb = (c: number) => {
    const a = c * Math.cos((h * Math.PI) / 180), b = c * Math.sin((h * Math.PI) / 180);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ];
  };
  let c = C, v = rgb(c);
  while (c > 0.002 && v.some((x) => x < -0.002 || x > 1.002)) v = rgb((c *= 0.93));
  return '#' + v.map((x) => Math.round(255 * gam(Math.min(1, Math.max(0, x)))).toString(16).padStart(2, '0')).join('');
}

const turn = (h: number, to: number, by: number) => {
  const d = ((to - h + 540) % 360) - 180;
  return h + Math.sign(d) * Math.min(Math.abs(d), by);
};

/** Five tones with hue shift: shadows drift to violet, lights to warm yellow. */
export function autoRamp(hex: string): string[] {
  const { L, C, h } = toLch(hex);
  const tone = (dL: number, kC: number, to: number, by: number) => {
    const grey = C < 0.03;
    return fromLch({
      L: Math.min(0.985, Math.max(0.12, L + dL)),
      C: grey && dL < 0 ? Math.max(C, 0.028) : C * kC,
      h: grey && dL < 0 ? 290 : turn(h, to, by),
    });
  };
  const up = Math.min(1, (1 - L) / 0.3);
  return [tone(-0.25, 0.95, 290, 34), tone(-0.13, 1.03, 290, 18), hex, tone(0.075 * up, 0.96, 95, 9), tone(0.15 * up, 0.75, 95, 16)];
}

/* --------------------------------------------------------------- signed distance shapes */

export type Sdf = (x: number, y: number, z: number) => number;

export const S = {
  ball: (x: number, y: number, z: number, r: number): Sdf => (a, b, c) => Math.hypot(a - x, b - y, c - z) - r,
  egg: (x: number, y: number, z: number, rx: number, ry: number, rz: number): Sdf => (a, b, c) => {
    const u = (a - x) / rx, v = (b - y) / ry, w = (c - z) / rz;
    const k0 = Math.hypot(u, v, w), k1 = Math.hypot(u / rx, v / ry, w / rz);
    return k1 === 0 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
  },
  /** Capsule from p to q whose radius goes from r0 to r1. */
  limb: (p: V3, q: V3, r0: number, r1 = r0): Sdf => {
    const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1e-6;
    return (a, b, c) => {
      const t = Math.min(1, Math.max(0, ((a - p[0]) * d[0] + (b - p[1]) * d[1] + (c - p[2]) * d[2]) / l2));
      return Math.hypot(a - p[0] - t * d[0], b - p[1] - t * d[1], c - p[2] - t * d[2]) - (r0 + (r1 - r0) * t);
    };
  },
  box: (x: number, y: number, z: number, hx: number, hy: number, hz: number, r = 0.05): Sdf => (a, b, c) => {
    const u = Math.abs(a - x) - hx + r, v = Math.abs(b - y) - hy + r, w = Math.abs(c - z) - hz + r;
    return Math.hypot(Math.max(u, 0), Math.max(v, 0), Math.max(w, 0)) + Math.min(Math.max(u, v, w), 0) - r;
  },
  /** Smooth union: parts melt together over the distance k. */
  melt: (k: number, ...f: Sdf[]): Sdf => (x, y, z) => {
    let d = f[0](x, y, z);
    for (let i = 1; i < f.length; i++) {
      const e = f[i](x, y, z), h = Math.max(k - Math.abs(d - e), 0) / k;
      d = Math.min(d, e) - (h * h * k) / 4;
    }
    return d;
  },
  cut: (f: Sdf, g: Sdf, k = 0.03): Sdf => (x, y, z) => {
    const d = f(x, y, z), e = -g(x, y, z), h = Math.max(k - Math.abs(d - e), 0) / k;
    return Math.max(d, e) + (h * h * k) / 4;
  },
  mirror: (f: Sdf): Sdf => (x, y, z) => f(Math.abs(x), y, z),
};

/** Surface nets: turns a distance function into a smooth mesh. */
export function mesh(f: Sdf, lo: V3, hi: V3, cell = 0.05): THREE.BufferGeometry {
  const n = [0, 1, 2].map((i) => Math.max(2, Math.ceil((hi[i] - lo[i]) / cell) + 1));
  const at = (i: number, j: number, k: number) => i + n[0] * (j + n[1] * k);
  const v = new Float32Array(n[0] * n[1] * n[2]);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) v[at(i, j, k)] = f(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  const idx = new Int32Array(v.length).fill(-1), pos: number[] = [], tri: number[] = [];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let sx = 0, sy = 0, sz = 0, c = 0;
    const edge = (a: V3, b: V3) => {
      const p = v[at(i + a[0], j + a[1], k + a[2])], q = v[at(i + b[0], j + b[1], k + b[2])];
      if (p < 0 === q < 0) return;
      const t = p / (p - q);
      sx += a[0] + t * (b[0] - a[0]); sy += a[1] + t * (b[1] - a[1]); sz += a[2] + t * (b[2] - a[2]); c++;
    };
    for (let u = 0; u < 2; u++) for (let w = 0; w < 2; w++) { edge([0, u, w], [1, u, w]); edge([u, 0, w], [u, 1, w]); edge([u, w, 0], [u, w, 1]); }
    if (!c) continue;
    idx[at(i, j, k)] = pos.length / 3;
    pos.push(lo[0] + (i + sx / c) * cell, lo[1] + (j + sy / c) * cell, lo[2] + (k + sz / c) * cell);
  }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) tri.push(a, c, b, a, d, c); else tri.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const s = v[at(i, j, k)] < 0;
    if (s !== v[at(i + 1, j, k)] < 0) quad(idx[at(i, j - 1, k - 1)], idx[at(i, j, k - 1)], idx[at(i, j, k)], idx[at(i, j - 1, k)], !s);
    if (s !== v[at(i, j + 1, k)] < 0) quad(idx[at(i - 1, j, k - 1)], idx[at(i - 1, j, k)], idx[at(i, j, k)], idx[at(i, j, k - 1)], !s);
    if (s !== v[at(i, j, k + 1)] < 0) quad(idx[at(i - 1, j - 1, k)], idx[at(i, j - 1, k)], idx[at(i, j, k)], idx[at(i - 1, j, k)], !s);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(tri);
  const e = cell * 0.5, nor: number[] = [];
  for (let i = 0; i < pos.length; i += 3) {
    const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]];
    const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(a, b, c) || 1;
    nor.push(a / l, b / l, c / l);
  }
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}

/* ------------------------------------------------------------------- kit */

const cache = new Map<string, THREE.BufferGeometry>();

export class Kit {
  mats: Mat[] = [];
  constructor(readonly surface: THREE.Material) {}

  /** A material. Pass one colour for an automatic ramp, or the whole ramp dark to light. */
  mat(color: string | string[], o: Partial<Omit<Mat, 'id' | 'ramp'>> = {}): Mat {
    const m: Mat = { id: this.mats.length + 1, ramp: Array.isArray(color) ? color : autoRamp(color), glow: 0, weight: 1, flat: false, soft: false, ...o };
    this.mats.push(m);
    return m;
  }

  group(at: V3 = [0, 0, 0], ...kids: THREE.Object3D[]) {
    const g = new THREE.Group();
    g.position.set(...at);
    if (kids.length) g.add(...kids);
    return g;
  }

  /** Any three.js geometry, painted with one material or per point in model space. */
  geo(geometry: THREE.BufferGeometry, paint: Paint, at: V3 = [0, 0, 0]) {
    let g = geometry;
    if (!g.getAttribute('normal')) { g = mergeVertices(g); g.computeVertexNormals(); }
    g = g.index ? g.toNonIndexed() : g.clone();
    const p = g.getAttribute('position'), ids = new Float32Array(p.count);
    for (let i = 0; i < p.count; i += 3) {
      const m = typeof paint === 'function'
        ? paint((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3)
        : paint;
      ids[i] = ids[i + 1] = ids[i + 2] = m.id;
    }
    g.setAttribute('mid', new THREE.BufferAttribute(ids, 1));
    const o = new THREE.Mesh(g, this.surface);
    o.position.set(...at);
    return o;
  }

  /** Organic shape from a distance function. `box` is [min, max]. */
  sdf(f: Sdf, paint: Paint, box: [V3, V3], cell = 0.05, at: V3 = [0, 0, 0]) {
    return this.geo(mesh(f, box[0], box[1], cell), paint, at);
  }

  private memo(key: string, make: () => THREE.BufferGeometry) {
    if (!cache.has(key)) cache.set(key, make());
    return cache.get(key)!;
  }

  ball(r: number, paint: Paint, at: V3 = [0, 0, 0], squash: V3 = [1, 1, 1]) {
    const m = this.geo(this.memo('ball', () => new THREE.SphereGeometry(1, 32, 24)), paint, at);
    m.scale.set(r * squash[0], r * squash[1], r * squash[2]);
    return m;
  }

  box(w: number, h: number, d: number, paint: Paint, at: V3 = [0, 0, 0]) {
    return this.geo(new THREE.BoxGeometry(w, h, d), paint, at);
  }

  /** Cylinder or cone standing on `at`. */
  tube(r0: number, r1: number, h: number, paint: Paint, at: V3 = [0, 0, 0], sides = 24) {
    const g = new THREE.CylinderGeometry(r1, r0, h, sides, 6);
    g.translate(0, h / 2, 0);
    if (sides > 8) return this.geo(g, paint, at);
    const flat = g.toNonIndexed();
    flat.computeVertexNormals();
    return this.geo(flat, paint, at);
  }

  /** Spin a profile of [radius, y] points around the y axis. */
  lathe(profile: [number, number][], paint: Paint, at: V3 = [0, 0, 0], sides = 32) {
    return this.geo(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), sides), paint, at);
  }

  torus(r: number, tube: number, paint: Paint, at: V3 = [0, 0, 0]) {
    return this.geo(new THREE.TorusGeometry(r, tube, 12, 32), paint, at);
  }

  /** Flat outline extruded along z; good for stars, leaves and signs. */
  cookie(points: [number, number][], depth: number, paint: Paint, at: V3 = [0, 0, 0], bevel = 0.04) {
    const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 });
    g.translate(0, 0, -depth / 2);
    return this.geo(g, paint, at);
  }
}

export const star = (n: number, r0: number, r1: number, turnBy = Math.PI / 2): [number, number][] =>
  Array.from({ length: n * 2 }, (_, i) => {
    const r = i % 2 ? r1 : r0, a = turnBy + (i * Math.PI) / n;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });

/** Small deterministic random source, so a re-render gives the same picture. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
