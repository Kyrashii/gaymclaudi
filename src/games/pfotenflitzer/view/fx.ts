import { BufferAttribute, BufferGeometry, CanvasTexture, CustomBlending, DynamicDrawUsage, Mesh, OneFactor, OneMinusSrcAlphaFactor } from 'three';
import { TAU } from '@kit/math';
import { rgb } from './clay';
import { plainMaterial } from './shade';

export type Dot = 'puff' | 'spark' | 'star' | 'ring' | 'petal' | 'flake' | 'drop' | 'note' | 'heart';
const DOTS: Dot[] = ['puff', 'spark', 'star', 'ring', 'petal', 'flake', 'drop', 'note', 'heart'];
const MOST = 420, CELL = 64;

function paint() {
  const cv = document.createElement('canvas'); cv.width = CELL * DOTS.length; cv.height = CELL;
  const g = cv.getContext('2d')!; g.fillStyle = g.strokeStyle = '#fff';
  DOTS.forEach((d, i) => {
    g.save(); g.translate(i * CELL + 32, 32);
    if (d === 'puff') { const k = g.createRadialGradient(-6, -8, 2, 0, 0, 28); k.addColorStop(0, '#fff'); k.addColorStop(0.72, 'rgba(235,228,245,1)'); k.addColorStop(0.88, 'rgba(215,205,235,.9)'); k.addColorStop(1, 'rgba(215,205,235,0)'); g.fillStyle = k; g.beginPath(); g.arc(0, 0, 28, 0, TAU); g.fill(); }
    if (d === 'spark') { const k = g.createRadialGradient(0, 0, 0, 0, 0, 30); k.addColorStop(0, '#fff'); k.addColorStop(0.25, 'rgba(255,255,255,.85)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(-32, -32, 64, 64); }
    if (d === 'star') { g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU - TAU / 4, r = k % 2 ? 13 : 27; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.lineJoin = 'round'; g.lineWidth = 5; g.stroke(); g.fill(); }
    if (d === 'ring') { g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 26, 0, TAU); g.stroke(); }
    if (d === 'petal') { g.beginPath(); g.ellipse(0, 0, 12, 24, 0.4, 0, TAU); g.fill(); }
    if (d === 'flake') { g.beginPath(); g.arc(0, 0, 17, 0, TAU); g.fill(); }
    if (d === 'drop') { g.beginPath(); g.moveTo(0, -26); g.quadraticCurveTo(20, 4, 0, 24); g.quadraticCurveTo(-20, 4, 0, -26); g.fill(); }
    if (d === 'note') { g.beginPath(); g.ellipse(-8, 16, 11, 8, -0.3, 0, TAU); g.fill(); g.fillRect(0, -26, 5, 42); g.beginPath(); g.moveTo(5, -26); g.quadraticCurveTo(24, -14, 12, 4); g.quadraticCurveTo(16, -10, 5, -12); g.fill(); }
    if (d === 'heart') { g.beginPath(); g.moveTo(0, 24); g.bezierCurveTo(-42, -4, -18, -34, 0, -12); g.bezierCurveTo(18, -34, 42, -4, 0, 24); g.fill(); }
    g.restore();
  });
  return new CanvasTexture(cv);
}

export interface Emit { dot: Dot; x: number; y: number; z: number; vx?: number; vy?: number; vz?: number; size: number; grow?: number; life: number; color: string; /** 1 adds light, 0 covers. */ light?: number; pull?: number; drag?: number; spin?: number; alpha?: number }
interface Bit { on: boolean; dot: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; size: number; grow: number; life: number; age: number; r: number; g: number; b: number; light: number; pull: number; drag: number; turn: number; spin: number; alpha: number }

/** Every puff, spark and star of the game in a single draw call. */
export class Particles {
  readonly mesh: Mesh;
  private bits: Bit[] = Array.from({ length: MOST }, () => ({ on: false }) as Bit);
  private next = 0;
  private pos = new Float32Array(MOST * 12); private look = new Float32Array(MOST * 16); private tint = new Float32Array(MOST * 16);
  constructor() {
    const g = new BufferGeometry(), idx = new Uint16Array(MOST * 6), attr = (n: string, a: Float32Array, k: number) => { const b = new BufferAttribute(a, k); b.setUsage(DynamicDrawUsage); g.setAttribute(n, b); };
    for (let i = 0; i < MOST; i++) idx.set([0, 1, 2, 0, 2, 3].map((k) => k + i * 4), i * 6);
    attr('position', this.pos, 3); attr('look', this.look, 4); attr('tint', this.tint, 4); g.setIndex(new BufferAttribute(idx, 1));
    const m = plainMaterial(/* glsl */ `
attribute vec4 look, tint; varying vec2 vU; varying vec4 vT;
void main() { vec4 q = viewMatrix * bend(vec4(position, 1.0)); q.xy += look.xy; vU = look.zw; vT = tint; gl_Position = projectionMatrix * q; }`, /* glsl */ `
varying vec2 vU; varying vec4 vT; uniform sampler2D uDots;
void main() { vec4 t = texture2D(uDots, vU); float light = step(1.5, vT.a), a = t.a * (vT.a - light * 2.0); if (a < 0.01) discard; gl_FragColor = vec4(t.rgb * vT.rgb * a, a * (1.0 - light)); }`, { uDots: { value: paint() } }, { transparent: true });
    m.blending = CustomBlending; m.blendSrc = OneFactor; m.blendDst = OneMinusSrcAlphaFactor; m.depthWrite = false; m.premultipliedAlpha = true;
    this.mesh = new Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8;
  }
  emit(e: Emit) {
    const b = this.bits[this.next]; this.next = (this.next + 1) % MOST;
    const [r, g, bl] = rgb(e.color);
    Object.assign(b, { on: true, dot: DOTS.indexOf(e.dot), x: e.x, y: e.y, z: e.z, vx: e.vx ?? 0, vy: e.vy ?? 0, vz: e.vz ?? 0, size: e.size, grow: e.grow ?? 0, life: e.life, age: 0, r: r / 255, g: g / 255, b: bl / 255, light: e.light ?? 0, pull: e.pull ?? 0, drag: e.drag ?? 0, turn: e.spin === undefined ? 0 : Math.random() * TAU, spin: e.spin ?? 0, alpha: e.alpha ?? 1 });
  }
  clear() { for (const b of this.bits) b.on = false; }
  update(dt: number) {
    const n = DOTS.length, { pos, look, tint } = this;
    this.bits.forEach((b, i) => {
      if (b.on) {
        b.age += dt; if (b.age >= b.life) b.on = false;
        const k = Math.exp(-b.drag * dt); b.vx *= k; b.vz *= k; b.vy = b.vy * k - b.pull * dt;
        b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.turn += b.spin * dt; b.size = Math.max(0, b.size + b.grow * dt);
      }
      const t = b.on ? b.age / b.life : 1, s = b.on ? b.size * Math.min(1, b.age * 22 + 0.35) : 0, a = b.on ? Math.min(1, (1 - t) * 2.4) * b.alpha : 0, c = Math.cos(b.turn || 0) * s, d = Math.sin(b.turn || 0) * s, u = b.on ? b.dot : 0;
      for (let q = 0; q < 4; q++) {
        const x = q === 0 || q === 3 ? -1 : 1, y = q < 2 ? -1 : 1, p = i * 12 + q * 3, l = i * 16 + q * 4;
        pos[p] = b.x || 0; pos[p + 1] = b.y || 0; pos[p + 2] = b.z || 0;
        look[l] = x * c - y * d; look[l + 1] = x * d + y * c; look[l + 2] = (u + 0.5 + x * 0.49) / n; look[l + 3] = 0.5 + y * 0.49;
        tint[l] = b.r || 0; tint[l + 1] = b.g || 0; tint[l + 2] = b.b || 0; tint[l + 3] = a + (b.light ? 2 : 0);
      }
    });
    for (const k of ['position', 'look', 'tint']) (this.mesh.geometry.getAttribute(k) as BufferAttribute).needsUpdate = true;
  }
}

const MARKS = 360;
/** Tyre marks: a ring buffer of short strips that fade by age. */
export class Skids {
  readonly mesh: Mesh;
  private pos = new Float32Array(MARKS * 12); private born = new Float32Array(MARKS * 4).fill(-99); private side = new Float32Array(MARKS * 4);
  private next = 0; private last = new Map<number, [number, number, number, number, number, number]>();
  constructor() {
    const g = new BufferGeometry(), idx = new Uint16Array(MARKS * 6);
    for (let i = 0; i < MARKS; i++) { idx.set([0, 1, 2, 0, 2, 3].map((k) => k + i * 4), i * 6); this.side.set([-1, 1, 1, -1], i * 4); }
    for (const [n, a, k] of [['position', this.pos, 3], ['born', this.born, 1], ['side', this.side, 1]] as const) { const b = new BufferAttribute(a, k); b.setUsage(DynamicDrawUsage); g.setAttribute(n, b); }
    g.setIndex(new BufferAttribute(idx, 1));
    const m = plainMaterial('attribute float born, side; varying float vA, vS; void main() { vA = clamp(1.0 - (uTime - born) / 4.0, 0.0, 1.0); vS = side; gl_Position = projectionMatrix * viewMatrix * bend(vec4(position, 1.0)); }', 'varying float vA, vS; void main() { gl_FragColor = vec4(uShade * 0.35, vA * 0.38 * smoothstep(1.0, 0.6, abs(vS))); }', {}, { transparent: true, double: true });
    m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -3; m.polygonOffsetUnits = -3;
    this.mesh = new Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2;
  }
  /** `on` false lifts the wheel. */
  draw(wheel: number, on: boolean, x: number, y: number, z: number, a: number, now: number) {
    if (!on) { this.last.delete(wheel); return; }
    const w = 0.2, cx = Math.cos(a) * w, cz = -Math.sin(a) * w, l = this.last.get(wheel), p: [number, number, number, number, number, number] = [x - cx, y, z - cz, x + cx, y, z + cz];
    if (!l) { this.last.set(wheel, p); return; }
    const d = (p[0] - l[0]) ** 2 + (p[2] - l[2]) ** 2; if (d < 0.36) return;
    this.last.set(wheel, p); if (d > 16) return;
    const i = this.next; this.next = (this.next + 1) % MARKS;
    this.pos.set([l[0], l[1], l[2], l[3], l[4], l[5], p[3], p[4], p[5], p[0], p[1], p[2]], i * 12); this.born.fill(now, i * 4, i * 4 + 4);
    (this.mesh.geometry.getAttribute('position') as BufferAttribute).needsUpdate = true; (this.mesh.geometry.getAttribute('born') as BufferAttribute).needsUpdate = true;
  }
  clear() { this.born.fill(-99); this.last.clear(); (this.mesh.geometry.getAttribute('born') as BufferAttribute).needsUpdate = true; }
}
