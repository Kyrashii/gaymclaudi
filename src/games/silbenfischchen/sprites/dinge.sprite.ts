import { sheet, type SheetDef } from '@sprites';
import { COMPOUNDS, PICTURES } from '../sim/lists';
import { Bench, type Make } from './parts';
import { THINGS_1 } from './dinge-1';
import { THINGS_2 } from './dinge-2';
import { THINGS_3 } from './dinge-3';

const ALL: Record<string, Make> = { ...THINGS_1, ...THINGS_2, ...THINGS_3 };
/** Things per strip. The runtime counts on this number. */
const PER = 40;
const names = [...PICTURES, ...COMPOUNDS];

/** Strips of 52 px frames, two per thing: eyes open and a blink. */
const strips: SheetDef[] = Array.from({ length: Math.ceil(names.length / PER) }, (_, n) => sheet({
  name: `dinge-${n + 1}`, standalone: true, scale: 29, canvas: 56, pitch: 14, centerY: 0.8, dirs: [10], contrast: 0.95,
  clips: { alle: { frames: Math.min(PER, names.length - n * PER) * 2, fps: 1 } },
  build(k) {
    const list = names.slice(n * PER, n * PER + PER).map((w) => {
      const b = new Bench(k), g = k.group([0, 0, 0], ...(ALL[w]?.(b) ?? []));
      return { b, g };
    });
    return { root: k.group([0, 0, 0], ...list.map((x) => x.g)), pose: ({ frame }) => list.forEach(({ b, g }, i) => { g.visible = i === frame >> 1; for (const o of b.open) o.visible = !(frame & 1); for (const o of b.shut) o.visible = !!(frame & 1); }) };
  },
}));
export default strips;
