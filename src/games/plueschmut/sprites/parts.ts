import { S, THREE, sheet, type Kit, type Mat, type Pose, type SheetDef } from '@sprites';

export const { sin, cos, PI, abs, max, min } = Math;
export type V = [number, number, number];
export const INK = '#2b1d33';

/** A thread sewn along points: short dashes with gaps. */
export function thread(k: Kit, pts: V[], mat: Mat, r = 0.025, dash = 0.11, gap = 0.08) {
  const g = k.group(), curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), len = curve.getLength();
  for (let d = 0; d < len; d += dash + gap) {
    const a = curve.getPointAt(d / len), b = curve.getPointAt(min(1, (d + dash) / len)), mid = a.clone().add(b).multiplyScalar(0.5);
    const m = k.geo(new THREE.CapsuleGeometry(r, a.distanceTo(b), 3, 8), mat, [mid.x, mid.y, mid.z]);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.add(m);
  }
  return g;
}
/** Smooth tube through points: arms, cables, springs. */
export function rope(k: Kit, pts: V[], r: number, mat: Mat, seg = 32) {
  return k.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 8), mat);
}

export interface EyeOptions {
  x: number; y: number; z: number; r?: number;
  /** 'dot' is a dark bead, 'white' has a pupil, 'glow' shines in the dark. */
  kind?: 'dot' | 'white' | 'glow';
  color?: string;
  /** Heavy eyelid in this material; `tilt` above 0 looks grumpy, below 0 sad. */
  lid?: Mat; tilt?: number;
  blush?: string | null;
  mouth?: 'smile' | 'frown' | 'open' | 'fang' | null;
  mouthY?: number;
  look?: number;
}
export function face(k: Kit, o: EyeOptions) {
  const g = k.group(), r = o.r ?? 0.13, kind = o.kind ?? 'dot';
  const ink = k.mat(o.color ?? INK, { flat: true, weight: 4, soft: true, glow: kind === 'glow' ? 0.9 : 0 }), white = k.mat('#fff8ee', { weight: 2.5, soft: true }), shine = k.mat('#ffffff', { flat: true, weight: 7, soft: true });
  for (const s of [-1, 1]) {
    if (kind === 'white') {
      g.add(k.ball(r, white, [o.x * s, o.y, o.z], [0.95, 1.15, 0.5]), k.ball(r * 0.56, ink, [o.x * s + (o.look ?? 0) * r, o.y - r * 0.1, o.z + r * 0.36], [0.9, 1.2, 0.5]));
    } else {
      g.add(k.ball(r, ink, [o.x * s, o.y, o.z], [0.85, 1.25, 0.45]));
      if (kind === 'dot') g.add(k.ball(r * 0.27, shine, [o.x * s - r * 0.28, o.y + r * 0.5, o.z + r * 0.42]));
    }
    if (o.lid) { const lid = k.box(r * 2.5, r * 0.85, r * 1.1, o.lid, [o.x * s, o.y + r * 1.05, o.z + r * 0.12]); lid.rotation.z = s * (o.tilt ?? 0.35); g.add(lid); }
    if (o.blush !== null) g.add(k.ball(r * 0.75, k.mat(o.blush ?? '#f2929b', { weight: 1.5, soft: true }), [o.x * s * 1.55, o.y - r * 1.5, o.z - r * 0.5], [1.1, 0.6, 0.4]));
  }
  const my = o.y - (o.mouthY ?? r * 1.7), mz = o.z + r * 0.15;
  if (o.mouth === 'smile' || o.mouth === 'frown') { const m = k.geo(new THREE.TorusGeometry(r * 0.5, r * 0.17, 6, 12, PI), ink, [0, my, mz]); if (o.mouth === 'smile') m.rotation.z = PI; g.add(m); }
  if (o.mouth === 'open' || o.mouth === 'fang') g.add(k.ball(r * 0.75, k.mat('#7a2f45', { flat: true, weight: 3 }), [0, my, mz - r * 0.1], [1.2, 0.9, 0.4]));
  if (o.mouth === 'fang') for (const s of [-1, 1]) { const t = k.tube(r * 0.24, 0.005, r * 0.55, white, [s * r * 0.45, my + r * 0.5, mz + r * 0.2], 9); t.rotation.x = PI; g.add(t); }
  return g;
}

/** Squash and stretch that keeps the volume. */
export const squash = (o: THREE.Object3D, y: number) => o.scale.set(1 / Math.sqrt(y), y, 1 / Math.sqrt(y));

export type FoePose = Pose & { /** 0 at rest, 1 in the middle of a blow. */ u: number };
/** A foe looks to the left, towards the hero, and brings a short lunge. */
export function foe(name: string, o: { scale: number; canvas?: number | [number, number]; centerY?: number; fps?: number; frames?: number; yaw?: number }, build: (k: Kit) => { root: THREE.Object3D; pose?(p: FoePose): void }): SheetDef {
  return sheet({
    name, scale: o.scale, canvas: o.canvas ?? 96, pitch: 16, centerY: o.centerY ?? 0.7, dirs: [o.yaw ?? -32], contrast: 0.92,
    clips: { idle: { frames: o.frames ?? 6, fps: o.fps ?? 7 }, act: { frames: 5, fps: 14, loop: false } },
    build(k) {
      const m = build(k), lean = k.group([0, 0, 0], m.root);
      return {
        root: k.group([0, 0, 0], lean),
        pose(p) {
          const act = p.clip === 'act', u = act ? [0, 0.35, 1, 0.8, 0.25][p.frame] : 0;
          m.pose?.({ ...p, a: act ? 0 : p.a, u });
          lean.rotation.x = act ? [-0.12, -0.26, 0.34, 0.24, 0.06][p.frame] : 0;
          lean.position.z = act ? [-0.05, -0.12, 0.2, 0.14, 0.03][p.frame] : 0;
        },
      };
    },
  });
}
