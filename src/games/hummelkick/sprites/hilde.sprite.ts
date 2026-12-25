import { sheet } from '@sprites';
import { hilde } from './hilde';

export default [
  sheet({ name: 'hilde', scale: 14.5, canvas: 40, pitch: 28, centerY: 0.5, dirs: [0, 45, 90, 135, 180], contrast: 0.9, clips: { roll: { frames: 8, fps: 16 }, flug: { frames: 4, fps: 22 } }, build: hilde }),
  sheet({ name: 'hilde-gross', standalone: true, scale: 62, canvas: 96, pitch: 10, centerY: 0.58, dirs: [16], clips: { flug: { frames: 6, fps: 12 } }, build: hilde }),
];
