import { sheet, type Kit } from '@sprites';
import { ICONS } from '../ui/icons';
import { thing } from './dinge';
import { THREE } from './parts';

/** All pictures side by side, one frame each, scaled to the same size. */
const all = (size: number) => (k: Kit) => {
  const root = k.group(), list = ICONS.map((id) => {
    const o = thing(k, id), g = k.group([0, 0, 0], o), b = new THREE.Box3().setFromObject(g), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), f = size / Math.max(s.x, s.y);
    g.scale.setScalar(f); g.position.set(-c.x * f, -c.y * f, 0); root.add(g); return g;
  });
  return { root, pose: ({ frame }: { frame: number }) => list.forEach((g, i) => { g.visible = i === frame; }) };
};
const clips = { idle: { frames: ICONS.length, fps: 1 } };
export default [
  sheet({ name: 'icons', standalone: true, scale: 15, canvas: 32, pitch: 12, centerY: 0, contrast: 0.95, clips, build: all(1.86) }),
  sheet({ name: 'ware', scale: 6, canvas: 18, pitch: 12, centerY: 0, contrast: 0.95, clips, build: all(1.9) }),
];
