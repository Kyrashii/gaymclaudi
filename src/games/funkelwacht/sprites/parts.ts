import { sheet, type Kit, type Rig, type THREE } from '@sprites';

export const DIRS = [0, 45, 90, 135, 180];

/** Face for the Grummel: heavy eyelids make them look tired rather than evil. */
export function face(k: Kit, o: { x: number; y: number; z: number; r?: number; color?: string; lid?: ReturnType<Kit['mat']>; glow?: number; blush?: string; tilt?: number }) {
  const g = k.group(), r = o.r ?? 0.12;
  const eye = k.mat(o.color ?? '#2b1d33', { flat: true, weight: 4, soft: true, glow: o.glow ?? 0 });
  for (const s of [-1, 1]) {
    g.add(k.ball(r, eye, [o.x * s, o.y, o.z], [0.85, 1.25, 0.45]));
    if (o.lid) {
      const lid = k.box(r * 2.4, r * 0.9, r, o.lid, [o.x * s, o.y + r * 1.15, o.z + r * 0.12]);
      lid.rotation.z = s * (o.tilt ?? 0.3);
      g.add(lid);
    }
    if (o.blush) g.add(k.ball(r * 0.8, k.mat(o.blush, { weight: 1.5, soft: true }), [o.x * s * 1.6, o.y - r * 1.6, o.z - r * 0.7], [1, 0.6, 0.4]));
  }
  return g;
}

/** Squash and stretch that keeps the volume. */
export const squash = (o: THREE.Object3D, y: number) => o.scale.set(1 / Math.sqrt(y), y, 1 / Math.sqrt(y));

export const foe = (name: string, build: (k: Kit) => Rig, o: { frames?: number; fps?: number; scale?: number; canvas?: number; centerY?: number } = {}) =>
  sheet({ name, scale: o.scale ?? 14, canvas: o.canvas ?? 64, pitch: 30, centerY: o.centerY ?? 0.6, dirs: DIRS, contrast: 0.9, clips: { move: { frames: o.frames ?? 6, fps: o.fps ?? 9 } }, build });

export const boss = (name: string, build: (k: Kit) => Rig, frames = 8, fps = 9) => sheet({
  name, scale: 22, canvas: [150, 130], pitch: 28, centerY: 1.4, dirs: [0, 45, 90, 135, 180], contrast: 0.95,
  clips: { move: { frames, fps }, cast: { frames: 4, fps: 8 } }, build,
});
