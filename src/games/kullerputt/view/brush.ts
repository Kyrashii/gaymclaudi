import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { K } from './gl';

export type V3 = [number, number, number];
export type Paint = string | ((x: number, y: number, z: number) => string);
export interface Look { at?: V3; turn?: V3; size?: number | V3; kind?: number; glow?: number; sway?: number; ao?: number }

const cache = new Map<string, THREE.BufferGeometry>();
const memo = (key: string, make: () => THREE.BufferGeometry) => { let g = cache.get(key); if (!g) { g = make(); if (g.index) g = g.toNonIndexed(); cache.set(key, g); } return g; };
const colors = new Map<string, V3>();
export const hexRgb = (hex: string): V3 => { let c = colors.get(hex); if (!c) { const n = parseInt(hex.slice(1), 16); colors.set(hex, (c = [n >> 16, (n >> 8) & 255, n & 255])); } return c; };
export const mix = (a: string, b: string, t: number) => { const p = hexRgb(a), q = hexRgb(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

/** Collects painted shapes into one mesh. */
export class Brush {
  private pos: number[] = []; private nor: number[] = []; private col: number[] = []; private fx: number[] = []; private uv: number[] = [];
  private m = new THREE.Matrix4(); private base = new THREE.Matrix4(); private v = new THREE.Vector3(); private e = new THREE.Euler(); private q = new THREE.Quaternion();

  /** Everything painted inside `f` is moved, turned and scaled together. */
  within(o: Pick<Look, 'at' | 'turn' | 'size'>, f: () => void) { const keep = this.base.clone(); this.base.multiply(this.matrix(o)); f(); this.base.copy(keep); return this; }
  private matrix(o: Pick<Look, 'at' | 'turn' | 'size'>) {
    const s = o.size ?? 1, k = typeof s === 'number' ? [s, s, s] : s;
    return new THREE.Matrix4().compose(new THREE.Vector3(...(o.at ?? [0, 0, 0])), this.q.setFromEuler(this.e.set(...(o.turn ?? [0, 0, 0]))), new THREE.Vector3(...(k as V3)));
  }

  add(g: THREE.BufferGeometry, paint: Paint, o: Look = {}) {
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), m = this.m.multiplyMatrices(this.base, this.matrix(o)), nm = new THREE.Matrix3().getNormalMatrix(m), { v } = this;
    const kind = o.kind ?? K.matte, glow = Math.round((o.glow ?? 0) * 255), sway = Math.round((o.sway ?? 0) * 255), ao = Math.round((o.ao ?? 1) * 255), flip = m.determinant() < 0;
    for (let i = 0; i < p.count; i += 3) {
      const c = hexRgb(typeof paint === 'string' ? paint : paint((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3));
      for (const j of flip ? [i, i + 2, i + 1] : [i, i + 1, i + 2]) {
        v.fromBufferAttribute(p, j).applyMatrix4(m); this.pos.push(v.x, v.y, v.z);
        v.fromBufferAttribute(n, j).applyMatrix3(nm).normalize(); this.nor.push(v.x, v.y, v.z);
        this.col.push(...c); this.fx.push(kind, ao, sway, glow); this.uv.push(0, 0);
      }
    }
    return this;
  }
  ball(r: number, paint: Paint, o: Look = {}, detail = 14) { return this.add(memo(`ball${detail}`, () => new THREE.SphereGeometry(1, detail, Math.ceil(detail * 0.7))), paint, scaled(o, r, r, r)); }
  box(w: number, h: number, d: number, paint: Paint, o: Look = {}) { return this.add(memo('box', () => new THREE.BoxGeometry(1, 1, 1)), paint, scaled(o, w, h, d)); }
  /** Box with soft edges. */
  pad(w: number, h: number, d: number, r: number, paint: Paint, o: Look = {}) { return this.add(memo(`pad${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 2, r)), paint, o); }
  /** Cylinder or cone standing on its place. */
  tube(r0: number, r1: number, h: number, paint: Paint, o: Look = {}, sides = 14) { return this.add(memo(`tube${r0},${r1},${h},${sides}`, () => { const g = new THREE.CylinderGeometry(r1, r0, h, sides, 1).translate(0, h / 2, 0); if (sides > 8) return g; const f = g.toNonIndexed(); f.computeVertexNormals(); return f; }), paint, o); }
  torus(r: number, t: number, paint: Paint, o: Look = {}, seg = 24) { return this.add(memo(`torus${r},${t},${seg}`, () => new THREE.TorusGeometry(r, t, 8, seg)), paint, o); }
  lathe(points: [number, number][], paint: Paint, o: Look = {}, seg = 16) { return this.add(memo(`lathe${points},${seg}`, () => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), seg)), paint, o); }
  /** Flat outline with thickness along z. */
  cookie(points: [number, number][], depth: number, paint: Paint, o: Look = {}, bevel = 0.03) { return this.add(memo(`cookie${points},${depth},${bevel}`, () => new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1 }).translate(0, 0, -depth / 2)), paint, o); }
  /** Tube along points. */
  hose(pts: V3[], r: number, paint: Paint, o: Look = {}, seg = 20, closed = false) { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed); return this.add(new THREE.TubeGeometry(c, seg, r, 7, closed).toNonIndexed(), paint, o); }

  /** Raw triangle; normals per corner. `fx` is [kind, ao, sway, glow] with 0..1 except the kind. */
  tri(p: V3[], n: V3[], c: string, kind: number, ao: [number, number, number] = [1, 1, 1], uv: [number, number][] = [[0, 0], [0, 0], [0, 0]], glow = 0) {
    const k = hexRgb(c);
    for (let i = 0; i < 3; i++) { this.pos.push(...p[i]); this.nor.push(...n[i]); this.col.push(...k); this.fx.push(kind, Math.round(Math.min(1, Math.max(0, ao[i])) * 255), 0, Math.round(glow * 255)); this.uv.push(...uv[i]); }
    return this;
  }
  quad(a: V3, b: V3, c: V3, d: V3, color: string, n?: V3 | [V3, V3, V3, V3], kind: number = K.matte, ao = 1) {
    let ns: [V3, V3, V3, V3];
    if (n && Array.isArray(n[0])) ns = n as [V3, V3, V3, V3];
    else { let q = n as V3 | undefined; if (!q) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; q = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...q) || 1; q = q.map((x) => x / l) as V3; } ns = [q, q, q, q]; }
    this.tri([a, b, c], [ns[0], ns[1], ns[2]], color, kind, [ao, ao, ao]); return this.tri([a, c, d], [ns[0], ns[2], ns[3]], color, kind, [ao, ao, ao]);
  }

  get empty() { return !this.pos.length; }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('tint', new THREE.BufferAttribute(new Uint8Array(this.col), 3, true)); g.setAttribute('fx', new THREE.BufferAttribute(new Uint8Array(this.fx), 4, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    return g;
  }
}
function scaled(o: Look, x: number, y: number, z: number): Look { const s = o.size ?? 1, k = typeof s === 'number' ? [s, s, s] : s; return { ...o, size: [k[0] * x, k[1] * y, k[2] * z] }; }

export const star = (n: number, r0: number, r1: number): [number, number][] => Array.from({ length: n * 2 }, (_, i) => { const r = i % 2 ? r1 : r0, a = Math.PI / 2 + (i * Math.PI) / n; return [Math.cos(a) * r, Math.sin(a) * r]; });
