import * as THREE from 'three';
import { rgb3 } from './gl';

const MAX = 420;
interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; life: number; size: number; end: number; r: number; g: number; b: number; fall: number; drag: number; floor: number }
export interface Burst { n: number; colors: string[]; speed: number; up?: number; life?: number; size?: number; end?: number; fall?: number; drag?: number; spread?: number; floor?: number }

/** Points as crisp squares; `look` is colour and size in art pixels. */
export const pixelMaterial = () => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3,
      vertexShader: 'in vec4 look; out vec3 vC; void main() { vC = look.rgb; gl_PointSize = max(1.0, floor(look.a + 0.5)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'precision highp float; in vec3 vC; layout(location = 0) out vec4 a; layout(location = 1) out vec4 b; void main() { a = vec4(vC, 1.0); b = vec4(0.5, 1.0, 0.5, 0.0); }' });

/** Square pixels that fly about. */
export class Fx {
  readonly points: THREE.Points;
  private bits: Bit[] = []; private pos = new Float32Array(MAX * 3); private col = new Float32Array(MAX * 4);
  private geo = new THREE.BufferGeometry(); private memo = new Map<string, THREE.Vector3>();
  constructor() {
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); this.geo.setAttribute('look', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    this.points = new THREE.Points(this.geo, pixelMaterial());
    this.points.frustumCulled = false; this.points.userData.noShadow = true; this.points.renderOrder = 5;
  }
  private rgb(c: string) { let v = this.memo.get(c); if (!v) this.memo.set(c, (v = rgb3(c))); return v; }
  /** Coordinates are the plan's: x, y, height. */
  burst(x: number, y: number, h: number, o: Burst) {
    for (let i = 0; i < o.n; i++) {
      if (this.bits.length >= MAX) this.bits.shift();
      const a = Math.random() * Math.PI * 2, s = o.speed * (0.35 + Math.random() * 0.65), c = this.rgb(o.colors[Math.floor(Math.random() * o.colors.length)]), p = o.spread ?? 0.08;
      this.bits.push({ x: x + (Math.random() - 0.5) * p * 2, y: h + (Math.random() - 0.5) * p, z: -y + (Math.random() - 0.5) * p * 2, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: (o.up ?? 0) * (0.5 + Math.random() * 0.6), age: 0, life: (o.life ?? 0.6) * (0.6 + Math.random() * 0.6), size: o.size ?? 3, end: o.end ?? 1, r: c.x, g: c.y, b: c.z, fall: o.fall ?? 9, drag: o.drag ?? 1, floor: o.floor ?? -99 });
    }
  }
  update(dt: number) {
    let n = 0; const keep: Bit[] = [];
    for (const b of this.bits) {
      if ((b.age += dt) > b.life) continue;
      const k = Math.exp(-b.drag * dt); b.vx *= k; b.vz *= k; b.vy = b.vy * k - b.fall * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (b.y < b.floor) { b.y = b.floor; b.vy *= -0.4; }
      keep.push(b); const u = b.age / b.life;
      this.pos.set([b.x, b.y, b.z], n * 3); this.col.set([b.r, b.g, b.b, b.size + (b.end - b.size) * u], n * 4); n++;
    }
    this.bits = keep; this.geo.setDrawRange(0, n);
    this.geo.getAttribute('position').needsUpdate = true; this.geo.getAttribute('look').needsUpdate = true;
  }
  clear() { this.bits = []; }
}
