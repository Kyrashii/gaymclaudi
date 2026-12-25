import { sheet } from '@sprites';
import type { Kind } from '../sim/data';
import { THINGS } from './sachen';

/** Finds in two sizes: on the board, and small for the wishes. */
export default Object.entries(THINGS).flatMap(([id, list]) => list!.flatMap((build, i) => ([['g', 23, 34], ['m', 15.5, 24]] as const).map(([size, scale, canvas]) => sheet({
  name: `${size}-${id as Kind}-${i + 1}`, scale, canvas, pitch: 24, centerY: 0.5, build: (k) => ({ root: k.group([0, 0, 0], ...build(k)) }),
}))));
