import { THREE, sheet } from '@sprites';
import { MARKS, MARK_SIZE } from '../ui/marks';
import { THINGS } from './dinge';

export default sheet({
  name: 'symbole', standalone: true, scale: 10.6, canvas: MARK_SIZE, pitch: 14, centerY: 0, contrast: 0.95, clips: { all: { frames: MARKS.length, fps: 1 } },
  build(k) { const root = new THREE.Group(); return { root, pose: ({ frame }) => { root.clear(); root.add(THINGS[MARKS[frame]](k)); } }; },
});
