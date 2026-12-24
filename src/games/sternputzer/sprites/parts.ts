import { S, sheet, type Clip, type Kit, type Mat, type Rig, type THREE } from '@sprites';

export const { sin, cos, abs, max, min, PI, hypot, atan2 } = Math;

/** Big shiny eyes, pink cheeks and a small mouth: the face everybody in this game has. */
export function face(k: Kit, o: { x: number; y: number; z: number; r?: number; color?: string; shine?: string; blush?: string | null; mouth?: 'smile' | 'o' | 'grump' | null; lid?: Mat; tilt?: number; glow?: number }) {
  const g = k.group(), r = o.r ?? 0.15, eye = k.mat(o.color ?? '#2b1d33', { flat: true, weight: 4, soft: true, glow: o.glow ?? 0 }), dot = k.mat(o.shine ?? '#ffffff', { flat: true, weight: 5, soft: true });
  for (const s of [-1, 1]) {
    g.add(k.ball(r, eye, [o.x * s, o.y, o.z], [0.88, 1.2, 0.45]));
    if (o.shine !== '') g.add(k.ball(r * 0.4, dot, [o.x * s - r * 0.25, o.y + r * 0.5, o.z + r * 0.45]));
    if (o.lid) { const l = k.box(r * 2.5, r * 0.9, r, o.lid, [o.x * s, o.y + r * 1.1, o.z + r * 0.2]); l.rotation.z = s * (o.tilt ?? 0.35); g.add(l); }
    if (o.blush !== null) g.add(k.ball(r * 0.75, k.mat(o.blush ?? '#ff9aa8', { weight: 1.6, soft: true }), [o.x * s * 1.65, o.y - r * 1.5, o.z - r * 0.5], [1.1, 0.65, 0.4]));
  }
  const m = o.mouth === undefined ? 'smile' : o.mouth;
  if (m === 'o') g.add(k.ball(r * 0.5, eye, [0, o.y - r * 1.7, o.z + 0.02], [1, 1.2, 0.5]));
  else if (m) for (const s of [-1, 1]) { const b = k.box(r * 0.75, r * 0.36, r * 0.4, eye, [s * r * 0.33, o.y - r * 1.55, o.z + 0.03]); b.rotation.z = (m === 'smile' ? 1 : -1) * s * 0.55; g.add(b); }
  return g;
}

/** Squash and stretch that keeps the volume. */
export const squash = (o: THREE.Object3D, y: number) => o.scale.set(1 / Math.sqrt(y), y, 1 / Math.sqrt(y));

type Build = (k: Kit) => Rig;
/** An ordinary foe, plus a big version of the same model when `xl` is set. */
export const foe = (name: string, build: Build, o: { frames?: number; fps?: number; scale?: number; xl?: number; pitch?: number } = {}) => {
  const make = (n: string, scale: number) => sheet({ name: n, scale, canvas: Math.round(scale * 4.6), pitch: o.pitch ?? 24, centerY: 0, dirs: [0], contrast: 0.95, clips: { move: { frames: o.frames ?? 6, fps: o.fps ?? 9 } }, build });
  return [make(name, o.scale ?? 13), ...(o.xl ? [make(`${name}XL`, o.xl)] : [])];
};
export const boss = (name: string, build: Build, clips: Record<string, Clip> = {}, scale = 24) => sheet({ name, scale, canvas: [150, 130], pitch: 22, centerY: 0, dirs: [0], contrast: 0.95, clips: { move: { frames: 8, fps: 8 }, cast: { frames: 5, fps: 11, loop: false }, ...clips }, build });

/** 0, 1, 0 over the cast clip; nothing during the others. */
export const push = (clip: string, t: number) => (clip === 'cast' ? sin(min(1, t * 1.15) * PI) : 0);
export const fluff = (r: number, n: number, bump: number, y = 0) => S.melt(0.16, S.ball(0, y, 0, r), ...Array.from({ length: n }, (_, i) => { const h = 1 - ((i + 0.5) / n) * 2, a = i * 2.39996, q = Math.sqrt(1 - h * h); return S.ball(cos(a) * q * r * 0.86, y + h * r * 0.86, sin(a) * q * r * 0.86, bump); }));
