import * as THREE from 'three';
import type { WorldId } from '../sim/course';
import { Brush, type V3 } from './brush';
import { pixelMaterial } from './fx';
import { K, rgb3, type Stage } from './gl';

const { sin, cos, PI, abs, floor } = Math;
interface Drift { n: number; colors: string[]; size: [number, number]; /** Units per second. */ v: V3; sway: number; h: [number, number]; blink?: boolean }
const DRIFT: Record<WorldId, Drift> = {
  wiese: { n: 26, colors: ['#ffc3d2', '#ffffff', '#ffe08a'], size: [2, 3], v: [0.5, -0.12, 0.25], sway: 0.5, h: [0.3, 3.2] },
  zucker: { n: 30, colors: ['#ff7fa5', '#7fd8c4', '#ffd45e', '#a98bff', '#ffffff'], size: [2, 3], v: [0.15, -0.5, 0.05], sway: 0.25, h: [0, 4] },
  lagune: { n: 16, colors: ['#ffffff', '#e6fbff'], size: [1, 2], v: [0.7, 0.05, 0.1], sway: 0.3, h: [0.2, 2.6], blink: true },
  spuk: { n: 30, colors: ['#ffe27a', '#8ef0b0', '#d59bff'], size: [2, 3], v: [0.08, 0.1, 0.05], sway: 0.8, h: [0.2, 2.4], blink: true },
  frost: { n: 60, colors: ['#ffffff', '#ffffff', '#d5ecff'], size: [2, 3], v: [0.35, -0.85, 0.2], sway: 0.35, h: [-0.5, 5] },
  sterne: { n: 26, colors: ['#ffffff', '#7ff0d8', '#ffcf5c'], size: [1, 3], v: [0.05, 0.12, 0.02], sway: 0.3, h: [0.2, 4], blink: true },
  spiel: { n: 26, colors: ['#ffffff', '#c4ecf7', '#ffd6e6'], size: [2, 4], v: [0.12, 0.28, 0.05], sway: 0.35, h: [0, 4], blink: true },
  schloss: { n: 28, colors: ['#ffe27a', '#ffffff', '#ffb8d8'], size: [2, 3], v: [0.1, 0.16, 0.05], sway: 0.6, h: [0, 3.6], blink: true },
  rummel: { n: 34, colors: ['#ffcf4a', '#ff8fb8', '#6fd8e8', '#ffffff'], size: [2, 3], v: [0.12, -0.3, 0.05], sway: 0.6, h: [0, 4], blink: true },
};

/** Animals and vehicles that pass by. `flap` parts beat with `beat`, everything heads along +x. */
const FLYER: Record<WorldId, { n: number; high: number; speed: number; beat: number; body(b: Brush, i: number): void; wing?(b: Brush, i: number): void }> = {
  wiese: { n: 4, high: 1.1, speed: 0.55, beat: 13, body(b) { b.ball(0.05, '#5a4468', { size: [2, 0.8, 0.8] }, 8); }, wing(b, i) { const c = ['#ff9dbd', '#ffd34f', '#8fb4ff', '#ffffff'][i % 4]; b.ball(0.13, c, { at: [0.05, 0, 0.13], size: [1, 0.12, 1.1] }, 9); b.ball(0.09, c, { at: [-0.1, 0, 0.11], size: [1, 0.12, 1] }, 8); } },
  zucker: { n: 3, high: 2.1, speed: 0.3, beat: 0, body(b, i) { const c = ['#ffc3d8', '#c9f0dc', '#ffe3a0'][i % 3]; for (const [x, y, r] of [[0, 0, 0.3], [0.3, -0.04, 0.22], [-0.3, -0.05, 0.2], [0.08, 0.17, 0.2]]) b.ball(r, c, { at: [x, y, 0], size: [1, 0.8, 0.9] }, 12); for (const s of [-1, 1]) b.ball(0.03, '#5a3a55', { at: [0.05 + s * 0.08, 0.02, 0.29], glow: 0.9 }, 7); } },
  lagune: { n: 3, high: 3, speed: 0.95, beat: 6, body(b) { b.ball(0.13, '#ffffff', { size: [1.8, 0.8, 0.9] }, 10); b.tube(0.03, 0.005, 0.12, '#ffb03c', { at: [0.22, 0.01, 0], turn: [0, 0, -PI / 2] }, 7); }, wing(b) { b.ball(0.2, '#ffffff', { at: [0, 0, 0.26], size: [0.6, 0.12, 1.2] }, 9); b.ball(0.1, '#8a94b0', { at: [-0.02, 0, 0.48], size: [0.7, 0.13, 0.9] }, 8); } },
  spuk: { n: 4, high: 2.3, speed: 1.1, beat: 15, body(b) { b.ball(0.1, '#4a3a6b', { size: [1.1, 1, 1] }, 10); for (const s of [-1, 1]) { b.tube(0.035, 0.004, 0.08, '#4a3a6b', { at: [0.02, 0.07, s * 0.05] }, 6); b.ball(0.018, '#ffe27a', { at: [0.09, 0.02, s * 0.04], glow: 1 }, 6); } }, wing(b) { b.ball(0.17, '#6a5596', { at: [0, 0.02, 0.2], size: [0.75, 0.12, 1.2] }, 8); } },
  frost: { n: 3, high: 1.9, speed: 0.7, beat: 9, body(b, i) { b.ball(0.11, i % 2 ? '#7fb8f0' : '#ff8f7f', { size: [1.4, 1, 1] }, 10); b.ball(0.08, '#fff6ea', { at: [0.05, -0.04, 0] }, 9); b.tube(0.02, 0.003, 0.06, '#ffb03c', { at: [0.15, 0.01, 0], turn: [0, 0, -PI / 2] }, 6); }, wing(b, i) { b.ball(0.11, i % 2 ? '#5f9ade' : '#e8705f', { at: [-0.02, 0, 0.14], size: [0.8, 0.15, 1.1] }, 8); } },
  sterne: { n: 2, high: 2.6, speed: 0.6, beat: 0, body(b, i) { if (i) { b.lathe([[0.01, -0.3], [0.13, -0.2], [0.16, 0.05], [0.01, 0.34]], (_x, y) => (y > 0.12 ? '#ff7f6b' : '#f4f2ff'), { turn: [0, 0, -PI / 2] }, 14); b.ball(0.06, '#6fd8ff', { at: [0.04, 0.12, 0.04], glow: 0.6 }, 8); b.ball(0.09, '#ffcf4a', { at: [-0.32, 0, 0], size: [1.7, 0.8, 0.8], glow: 1 }, 8); } else { b.ball(0.3, '#c3cbed', { size: [1.2, 0.3, 1.2] }, 16); b.ball(0.17, '#a8f4ff', { at: [0, 0.07, 0] }, 12); for (let k = 0; k < 6; k++) b.ball(0.035, '#ffcf5c', { at: [cos(k * 1.047) * 0.3, -0.02, sin(k * 1.047) * 0.3], glow: 1 }, 6); } } },
  spiel: { n: 3, high: 2.2, speed: 0.85, beat: 0, body(b, i) { const c = ['#ffffff', '#ffe08a', '#a8dcff'][i % 3]; for (const s of [-1, 1]) { b.quad([0.36, 0, 0], [-0.3, 0.05, s * 0.3], [-0.3, 0.02, s * 0.04], [0.36, 0, 0], c, [0, 1, 0]); b.quad([0.36, 0, 0], [-0.3, 0.02, s * 0.04], [-0.3, 0.05, s * 0.3], [0.36, 0, 0], c, [0, 1, 0]); } b.quad([0.36, 0, 0.001], [-0.3, 0.02, 0.03], [-0.3, -0.14, 0], [0.36, 0, 0.001], '#c9b8d6', [0, 0, 1]); } },
  // Baby dragons.
  schloss: { n: 3, high: 2.3, speed: 0.7, beat: 8, body(b, i) { const c = ['#7fd8b4', '#ff9fb8', '#8fb8ff'][i % 3]; b.ball(0.15, c, { size: [1.4, 1, 1] }, 12); b.ball(0.08, '#fff1c9', { at: [0.02, -0.07, 0], size: [1.5, 1, 1] }, 9); b.ball(0.12, c, { at: [0.24, 0.1, 0] }, 11); b.ball(0.065, c, { at: [0.35, 0.06, 0] }, 9); b.hose([[-0.18, 0, 0], [-0.36, 0.02, 0.03], [-0.48, 0.14, 0]], 0.035, c, {}, 7); b.tube(0.05, 0.003, 0.1, '#ffcf4a', { at: [-0.48, 0.12, 0], turn: [0, 0, 0.4] }, 5); for (const s of [-1, 1]) { b.tube(0.025, 0.004, 0.09, '#ffcf4a', { at: [0.2, 0.19, s * 0.06], turn: [0, 0, 0.5] }, 5); b.ball(0.026, '#33213f', { at: [0.31, 0.14, s * 0.075], glow: 0.9 }, 7); } }, wing(b, i) { b.ball(0.18, ['#ffcf4a', '#ffe08a', '#ffd0e0'][i % 3], { at: [-0.02, 0.05, 0.21], size: [0.8, 0.12, 1.15] }, 8); } },
  // Balloons that somebody let go of.
  rummel: { n: 4, high: 2.4, speed: 0.28, beat: 0, body(b, i) { const c = ['#ff6f8f', '#ffcf4a', '#6fd8e8', '#a8e088'][i % 4]; b.ball(0.2, c, { size: [0.95, 1.15, 0.95], kind: K.shiny }, 14); b.tube(0.045, 0.01, 0.06, c, { at: [0, -0.27, 0] }, 7); b.hose([[0, -0.27, 0], [0.04, -0.42, 0], [-0.03, -0.58, 0]], 0.01, '#fff0d8', {}, 6); for (const s of [-1, 1]) b.ball(0.024, '#33213f', { at: [s * 0.065, 0.03, 0.185], glow: 0.9 }, 7); } },
};

/** Things in the air that have nothing to do with the game: petals, snow, butterflies, paper planes. */
export class Life {
  readonly root = new THREE.Group();
  private geo = new THREE.BufferGeometry(); private pos: Float32Array; private look: Float32Array; private drift: Drift; private points: THREE.Points;
  private flyers: { root: THREE.Group; wings: THREE.Object3D[]; k: number }[] = []; private t = 0; private def: (typeof FLYER)[WorldId];

  constructor(private stage: Stage, private world: WorldId, private box: { x0: number; x1: number; y0: number; y1: number }, snow = false) {
    this.drift = snow && world !== 'frost' ? { ...DRIFT.frost, n: 44 } : DRIFT[world];
    const { n, colors } = this.drift; this.pos = new Float32Array(n * 3); this.look = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const c = rgb3(colors[i % colors.length]); this.look.set([c.x, c.y, c.z, 2], i * 4); }
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); this.geo.setAttribute('look', new THREE.BufferAttribute(this.look, 4));
    this.points = new THREE.Points(this.geo, pixelMaterial()); this.points.frustumCulled = false; this.points.userData.noShadow = true; this.root.add(this.points);
    const d = (this.def = FLYER[world]);
    for (let i = 0; i < d.n; i++) {
      const body = new Brush(); d.body(body, i);
      const root = new THREE.Group(), wings: THREE.Object3D[] = []; root.add(new THREE.Mesh(body.geometry(), stage.toy));
      if (d.wing) for (const s of [1, -1]) { const w = new Brush(); w.within({ size: [1, 1, s] }, () => d.wing!(w, i)); const m = new THREE.Mesh(w.geometry(), stage.toy); wings.push(m); root.add(m); }
      this.flyers.push({ root, wings, k: i * 2.4 + 0.7 }); this.root.add(root);
    }
  }
  /** `dt` in real seconds; the course clock stands still in some menus, the butterflies do not. */
  update(dt: number) {
    const t = (this.t += dt), { box: b, drift: d } = this, w = b.x1 - b.x0 + 6, l = b.y1 - b.y0 + 6, tall = d.h[1] - d.h[0], wrap = (v: number, m: number) => ((v % m) + m) % m;
    for (let i = 0; i < d.n; i++) {
      const r = (k: number) => { const q = sin(i * 12.9898 + k * 78.233) * 43758.5453; return q - floor(q); }, s = 0.7 + r(4) * 0.6;
      this.pos[i * 3] = b.x0 - 3 + wrap(r(0) * w + t * d.v[0] * s + sin(t * 0.9 + i) * d.sway, w); this.pos[i * 3 + 1] = d.h[0] + wrap(r(1) * tall + t * d.v[1] * s, tall); this.pos[i * 3 + 2] = -(b.y1 + 3) + wrap(r(2) * l + t * d.v[2] * s + cos(t * 0.7 + i * 2) * d.sway, l);
      this.look[i * 4 + 3] = d.blink && sin(t * (1 + r(5)) + i * 3) < -0.1 ? 0 : d.size[0] + r(3) * (d.size[1] - d.size[0]);
    }
    this.geo.getAttribute('position').needsUpdate = true; this.geo.getAttribute('look').needsUpdate = true;
    // Wide loops round the hole, never the same twice in a row.
    const f = this.def, mx = (b.x0 + b.x1) / 2, my = (b.y0 + b.y1) / 2, rx = (b.x1 - b.x0) / 2 + 1.3, ry = (b.y1 - b.y0) / 2 + 0.6;
    for (const { root, wings, k } of this.flyers) {
      const u = (t * f.speed) / (0.6 * (rx + ry)) + k, at = (q: number): V3 => [mx + cos(q) * rx * (0.82 + 0.25 * sin(q * 0.37 + k)), f.high + 0.35 * sin(q * 3.1 + k) + (this.world === 'wiese' ? 0.18 * sin(t * 5 + k) : 0), -(my + sin(q * 1.13 + k) * ry)], p = at(u), q = at(u + 0.02);
      root.position.set(...p); root.rotation.set(0, Math.atan2(-(q[2] - p[2]), q[0] - p[0]), 0.2 * sin(u * 3.1 + k));
      const flap = f.beat ? sin(t * f.beat + k) * 0.75 : 0; if (wings.length) { wings[0].rotation.x = -flap; wings[1].rotation.x = flap; if (this.world === 'lagune' && abs(sin(t * 0.5 + k)) > 0.6) { wings[0].rotation.x = -0.12; wings[1].rotation.x = 0.12; } }
    }
  }
  /** The points have a material of their own. */
  dispose() { (this.points.material as THREE.Material).dispose(); }
}
