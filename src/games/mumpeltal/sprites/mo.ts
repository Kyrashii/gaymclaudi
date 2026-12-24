import { S, THREE, sheet, type Kit, type Mat, type Paint, type Pose, type Sdf, type SheetDef } from '@sprites';

export const { sin, cos, PI, abs, hypot, max, min } = Math;
export type V = [number, number, number];
type Opt = Partial<Omit<Mat, 'id' | 'ramp'>>;

/** A creature under construction: shapes find their own size, faces sit on the surface by themselves. */
export class Mo {
  root: THREE.Group;
  private anims: ((p: Pose, act: number) => void)[] = [];
  private mats = new Map<string, Mat>();
  private lids: THREE.Object3D[] = [];
  /** `tiny` is the figure that walks on the map: same model, larger eyes. */
  constructor(readonly k: Kit, readonly tiny: boolean) { this.root = k.group(); }

  m(color: string | string[], o: Opt = {}) {
    const key = JSON.stringify([color, o]);
    if (!this.mats.has(key)) this.mats.set(key, this.k.mat(color, o));
    return this.mats.get(key)!;
  }
  glow(color: string | string[], g = 0.8) { return this.m(color, { glow: g, weight: 1.4 }); }
  group(at: V = [0, 0, 0], ...kids: THREE.Object3D[]) { return this.k.group(at, ...kids); }
  add(...o: THREE.Object3D[]) { this.root.add(...o); return o[0]; }
  on(f: (p: Pose, act: number) => void) { this.anims.push(f); }

  /** Organic shape; the bounding box is searched on a coarse grid. */
  sdf(f: Sdf, paint: Paint, at: V = [0, 0, 0], cell = this.tiny ? 0.08 : 0.05) {
    const lo: V = [9, 9, 9], hi: V = [-9, -9, -9], h = 0.16;
    for (let x = -3.2; x <= 3.2; x += h) for (let y = -2.4; y <= 4; y += h) for (let z = -3.2; z <= 3.2; z += h) if (f(x, y, z) < h) {
      lo[0] = min(lo[0], x); lo[1] = min(lo[1], y); lo[2] = min(lo[2], z); hi[0] = max(hi[0], x); hi[1] = max(hi[1], y); hi[2] = max(hi[2], z);
    }
    const p = 0.12;
    return this.k.sdf(f, paint, [[lo[0] - p, lo[1] - p, lo[2] - p], [hi[0] + p, hi[1] + p, hi[2] + p]], cell, at);
  }
  ball(r: number, paint: Paint, at: V = [0, 0, 0], squash: V = [1, 1, 1]) { return this.k.ball(r, paint, at, squash); }

  /** A group on the surface of `f`, looking outwards. */
  stick(f: Sdf, from: V, dir: V) {
    const l = hypot(...dir), d = dir.map((v) => v / l) as V;
    let t = 0; while (t < 4 && f(from[0] + d[0] * t, from[1] + d[1] * t, from[2] + d[2] * t) < 0) t += 0.01;
    const p: V = [from[0] + d[0] * t, from[1] + d[1] * t, from[2] + d[2] * t], e = 0.03;
    const n = new THREE.Vector3(f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)).normalize();
    const g = this.group(p); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
    return g;
  }

  /** Eyes, cheeks and mouth. `x`, `y` are the direction of the right eye as seen from `from`. */
  face(head: THREE.Object3D, f: Sdf, o: { from?: V; x?: number; y?: number; r?: number; iris?: string; dark?: string; blush?: string | null; mouth?: 'smile' | 'cat' | 'o' | 'none'; mouthY?: number; mouthR?: number; look?: 'big' | 'sleepy' | 'brave' | 'dot' | 'glow'; lid?: string; cheekX?: number; cheekY?: number } = {}) {
    const from = o.from ?? [0, 0, 0], r = (o.r ?? 0.15) * (this.tiny ? 1.15 : 1), x = o.x ?? 0.5, y = o.y ?? 0.1, look = o.look ?? 'big';
    const dark = this.m(o.dark ?? '#2b1d33', { flat: true, soft: true, weight: 3 }), iris = this.m(o.iris ?? '#9a74c8', { flat: true, soft: true, weight: 3 }), shine = this.m('#ffffff', { flat: true, soft: true, weight: this.tiny ? 5 : 7, glow: 0.3 });
    for (const s of [-1, 1]) {
      const e = this.stick(f, from, [x * s, y, 1]), g = this.group();
      if (look === 'glow') g.add(this.ball(r, this.m(o.iris ?? '#ffe27a', { glow: 1, flat: true, soft: true, weight: 4 }), [0, 0, 0], [0.95, 1.1, 0.3]));
      else {
        g.add(this.ball(r, dark, [0, 0, 0], [0.88, 1.2, 0.35]));
        if (look !== 'dot' && !this.tiny) g.add(this.ball(r * 0.72, iris, [0, -r * 0.42, r * 0.16], [0.86, 0.7, 0.35]));
        g.add(this.ball(r * (this.tiny ? 0.42 : 0.36), shine, [-r * 0.28, r * 0.5, r * 0.34], [1, 1, 0.4]));
      }
      if ((look === 'sleepy' || look === 'brave') && !this.tiny) {
        const lid = this.k.box(r * 2.4, r * 0.95, r * 0.7, this.m(o.lid ?? '#8a7a9a', { soft: true, weight: 2 }), [0, r * (look === 'sleepy' ? 0.95 : 1.2), r * 0.12]);
        lid.rotation.z = look === 'brave' ? s * 0.42 : -s * 0.08; g.add(lid);
      }
      e.add(g); this.lids.push(g); head.add(e);
      if (o.blush !== null) { const c = this.stick(f, from, [(o.cheekX ?? x * 1.45) * s, y - (o.cheekY ?? 0.36), 1]); c.add(this.ball(r * 0.72, this.m(o.blush ?? '#f58fa0', { soft: true, weight: 1.6 }), [0, 0, 0], [1.15, 0.7, 0.18])); head.add(c); }
    }
    const kind = o.mouth ?? 'smile', my = o.mouthY ?? y - 0.3, R = o.mouthR ?? 0.09;
    if (kind !== 'none') {
      const g = this.stick(f, from, [0, my, 1]), closed = this.group(), open = this.group();
      const arc = (cx: number) => { const a = this.k.geo(new THREE.TorusGeometry(R, 0.026, 6, 14, PI), dark, [cx, R * 0.5, 0]); a.rotation.z = PI; return a; };
      if (kind === 'smile') closed.add(arc(0)); else if (kind === 'cat') closed.add(arc(-R), arc(R)); else closed.add(this.ball(R * 0.7, dark, [0, 0, 0], [1, 1, 0.4]));
      open.add(this.ball(R * 1.7, dark, [0, -R * 0.4, 0], [1, 1.1, 0.4]), this.ball(R * 1.1, this.m('#f0697c', { flat: true, soft: true, weight: 3 }), [0, -R * 1.1, R * 0.35], [1, 0.7, 0.4]));
      g.add(closed, open); head.add(g);
      this.on((_p, act) => { closed.visible = act < 1; open.visible = act >= 1; });
    }
  }

  /** Little feet that step in turn. `at` lists the right side; the left is mirrored. */
  feet(paint: Paint, at: V[], r = 0.17, squash: V = [0.95, 0.85, 1.2]) {
    at.forEach(([x, y, z], i) => [-1, 1].forEach((s) => {
      if (!x && s < 0) return;
      const g = this.group([x * s, y, z], this.ball(r, paint, [0, 0, 0], squash)); this.add(g);
      const phase = (i % 2 ? PI : 0) + (s > 0 ? PI : 0);
      this.on(({ a, clip }) => { if (clip === 'walk') { g.position.z = z + sin(a + phase) * r * 1.1; g.position.y = y + max(0, cos(a + phase)) * r * 0.9; } });
    }));
  }

  /** Swings a part: `axis` amplitude in idle, more while walking. */
  sway(o: THREE.Object3D, amp: V, phase = 0, walk = 1.8) {
    const r = o.rotation.clone();
    this.on(({ a, clip }, act) => { const k = clip === 'walk' ? walk : 1, s = sin(a + phase) * k; o.rotation.set(r.x + amp[0] * s - act * amp[0] * 2, r.y + amp[1] * s, r.z + amp[2] * s); });
  }
  /** Bat or bird wings: right wing, mirrored. */
  flap(make: () => THREE.Object3D, at: V, amp = 0.5, speed = 1) {
    for (const s of [-1, 1]) { const g = this.group([at[0] * s, at[1], at[2]], make()); if (s < 0) g.scale.x = -1; this.add(g); this.on(({ a }, act) => { g.rotation.z = s * (sin(a * speed) * amp + act * 0.3); }); }
  }

  pose(p: Pose, hover: number) {
    const act = p.clip === 'act' ? p.frame : -1, walk = p.clip === 'walk', s = sin(p.a);
    this.root.position.y = hover ? hover + s * 0.07 : walk ? abs(s) * 0.12 : 0;
    this.root.rotation.x = act === 0 ? -0.14 : act === 1 ? 0.2 : walk ? 0.05 : 0;
    this.root.rotation.z = walk ? s * 0.06 : 0;
    const y = act === 0 ? 0.88 : act === 1 ? 1.06 : 1 + s * 0.022, w = 1 / Math.sqrt(y);
    this.root.scale.set(w, y, w);
    const blink = p.clip === 'idle' && p.frame === 4;
    for (const l of this.lids) l.scale.y = blink ? 0.16 : 1;
    for (const f of this.anims) f(p, max(0, act));
  }
}

export interface MonShape { id: string; size?: number; hover?: number; build(o: Mo): void }

/** Two sheets per creature: `m-` for battles and menus, `w-` for the map. */
export const mon = (s: MonShape): SheetDef[] => [false, true].map((tiny) => sheet({
  name: `${tiny ? 'w' : 'm'}-${s.id}`,
  scale: (tiny ? 9.6 : 25) * (tiny ? 1 + ((s.size ?? 1) - 1) * 0.6 : (s.size ?? 1)), canvas: tiny ? 56 : 144, pitch: tiny ? 30 : 16, centerY: 1.3,
  dirs: tiny ? [0, 45, 90, 135, 180] : [28, 150], contrast: 0.92,
  clips: tiny ? { walk: { frames: 4, fps: 7 } } : { idle: { frames: 6, fps: 6 }, act: { frames: 2, fps: 6, loop: false } },
  build(k) { const o = new Mo(k, tiny); s.build(o); return { root: k.group([0, 0, 0], o.root), pose: (p) => o.pose(p, s.hover ?? 0) }; },
}));

export { S, THREE };
export type { Kit, Mat, Paint, Sdf };
