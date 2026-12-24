import * as THREE from 'three';
import type { P3 } from '../sim/course';
import { Brush, mix } from './brush';
import type { Stage } from './gl';

const MOST = 80;
export const powerColor = (p: number) => (p < 0.5 ? mix('#ffffff', '#ffd84a', p * 2) : mix('#ffd84a', '#ff5a5f', (p - 0.5) * 2));

/** The dotted path ahead of the ball, and the rubber band behind it. */
export class Aim {
  readonly root = new THREE.Group();
  private dots: THREE.InstancedMesh; private ring: THREE.Mesh; private o = new THREE.Object3D(); private clock = 0;
  constructor(stage: Stage) {
    const b = new Brush(); b.ball(1, '#ffffff', { glow: 1, size: [1, 0.55, 1] }, 10);
    this.dots = new THREE.InstancedMesh(b.geometry(), stage.toy, MOST); this.dots.frustumCulled = false; this.dots.userData.noShadow = true; this.dots.count = 0;
    for (let i = 0; i < MOST; i++) this.dots.setColorAt(i, new THREE.Color(1, 1, 1));
    const r = new Brush(); r.torus(0.36, 0.03, '#ffffff', { turn: [Math.PI / 2, 0, 0], glow: 1, size: [1, 1, 0.4] }, 28); this.ring = new THREE.Mesh(r.geometry(), stage.toy); this.ring.userData.noShadow = true;
    this.root.add(this.dots, this.ring);
  }
  update(dt: number, ball: P3, o: { ready: boolean; path: P3[]; power: number; angle: number; tip: boolean; last?: P3[] } ) {
    this.clock += dt; let n = 0;
    const put = (x: number, y: number, h: number, r: number, c: THREE.Color) => { if (n >= MOST) return; this.o.position.set(x, h, -y); this.o.scale.setScalar(r); this.o.updateMatrix(); this.dots.setMatrixAt(n, this.o.matrix); this.dots.setColorAt(n++, c); };
    // Where the last putt from here went, as a yardstick.
    if (o.last?.length && o.path.length && !o.tip) { const c = new THREE.Color('#cfd8f0'); let gone = 0, next = 0.5, [lx, ly] = ball; for (const [x, y, h] of o.last) { gone += Math.hypot(x - lx, y - ly); lx = x; ly = y; if (gone >= next && n < 26) { next += 0.36; put(x, y, h - 0.15, 0.055, c); } } }
    if (o.path.length) {
      const c = new THREE.Color(o.tip ? '#8ff0d0' : powerColor(o.power)); let gone = 0, next = 0.34 + ((this.clock * 0.9) % 0.3), [lx, ly] = ball, total = 0;
      for (const [x, y] of o.path) { total += Math.hypot(x - lx, y - ly); lx = x; ly = y; }
      [lx, ly] = ball;
      for (const [x, y, h] of o.path) { gone += Math.hypot(x - lx, y - ly); lx = x; ly = y; if (gone >= next) { next += 0.3; const u = gone / Math.max(total, 0.1); put(x, y, h - 0.12, 0.085 * (1 - 0.55 * u), c); } }
      if (!o.tip) for (let i = 1; i <= 7; i++) { const d = 0.26 + (i / 7) * (0.25 + o.power * 1.5); put(ball[0] - Math.cos(o.angle) * d, ball[1] - Math.sin(o.angle) * d, ball[2] - 0.12, 0.075 + (i === 7 ? 0.06 : 0), c); }
    }
    this.dots.count = n; this.dots.instanceMatrix.needsUpdate = true; if (this.dots.instanceColor) this.dots.instanceColor.needsUpdate = true;
    this.ring.visible = o.ready && !o.path.length; this.ring.position.set(ball[0], ball[2] - 0.18, -ball[1]); const k = 1 + 0.13 * Math.sin(this.clock * 4.5); this.ring.scale.set(k, 1, k);
  }
}
