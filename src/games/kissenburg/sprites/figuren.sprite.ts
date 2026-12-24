import { sheet, type SheetDef } from '@sprites';
import { ALLIES, BOSSES, FOES, GIANTS, HEROES, schnuffel, stecker, type Build } from './toys';

// Down, sideways and up, each turned a little towards the viewer. The runtime mirrors left.
const DIRS = [16, 58, 152];
const clips = { idle: { frames: 6, fps: 7 }, walk: { frames: 6, fps: 13 }, hit: { frames: 6, fps: 15, loop: false } };
const big = (name: string, build: Build, o: Partial<SheetDef> = {}) => sheet({ name, scale: 14, canvas: 72, pitch: 25, centerY: 0.9, dirs: DIRS, clips, contrast: 0.92, build, ...o });
/** Small creatures are drawn larger, so their faces stay readable. */
const size: Record<string, number> = { wollmaus: 20, stift: 17.5, socke: 18.5, motte: 19, klammer: 18, spinne: 18, kreisel: 18, geist: 17, brocken: 16 };
const all = (list: Record<string, Build>, o?: Partial<SheetDef>) => Object.entries(list).map(([n, b]) => big(n, b, o));

/** Everybody's face for dialogues, cards and the book. The order is in ui/icons.ts. */
const heads: Record<string, Build> = { ...HEROES, ...FOES, ...BOSSES, ...GIANTS, ...ALLIES, stecker, schnuffel };
const zoom: Record<string, number> = { wecker: 21, tacker: 20, fussel: 16, krake: 16.5, sauger: 15, brocken: 24, hotte: 21, wollmaus: 34, kreisel: 32, klammer: 29, spinne: 31, motte: 28, kiri: 24, zug: 29, spieluhr: 29 };
const mid: Record<string, number> = { wecker: 1.05, tacker: 0.95, fussel: 1.35, krake: 1.35, sauger: 1.2, hotte: 1.05, wollmaus: 0.52, kreisel: 0.65, klammer: 0.55, spinne: 0.6, brocken: 0.85, motte: 1.05, kiri: 1.05, luna: 1.15, zug: 0.7, spieluhr: 0.75, geist: 0.95 };
const faces = Object.entries(heads).map(([n, build]) => sheet({ name: `kopf-${n}`, scale: zoom[n] ?? 25, canvas: 56, pitch: 12, centerY: mid[n] ?? 0.95, dirs: [n === 'tacker' || n === 'hotte' || n === 'zug' ? 32 : 12], clips: { idle: { frames: 1, fps: 1 } }, standalone: true, build }));

export default [
  ...all(HEROES), ...Object.entries(FOES).map(([n, build]) => big(n, build, { scale: size[n] ?? 17 })), ...all(BOSSES, { canvas: 88, centerY: 1 }),
  ...all(GIANTS, { canvas: 112, centerY: 1.2, dirs: [0], scale: 17 }), big('stecker', stecker, { dirs: [0] }),
  big('spieluhr', ALLIES.spieluhr, { dirs: [0], clips: { idle: clips.idle } }), big('zug', ALLIES.zug, { dirs: [0, 90, 180], clips: { idle: clips.idle, walk: clips.walk } }),
  big('schnuffel', schnuffel, { dirs: [18], clips: { idle: clips.idle } }),
  ...faces,
];
