import { sheet, type SheetDef } from '@sprites';
import { TIERE, type Tier } from '../sim/typen';
import { LAUNEN } from '../sim/typen';
import { CLIPS, puppe } from './tiere';

const BUESTE: Partial<Record<Tier, [scale: number, middle: number]>> = { daune: [62, 1.22], pips: [66, 1.12], hanno: [50, 1.92], wendelin: [48, 1.9], dachs: [52, 1.84], pauline: [52, 1.86], estella: [54, 1.8], finja: [54, 1.78], schorsch: [54, 1.7], olga: [54, 1.7], schneemann: [50, 1.86] };

/** The whole figure for the scenes, and a bust with every mood for conversations. */
const sheets: SheetDef[] = TIERE.flatMap((id) => [
  sheet({ name: id, scale: 25, canvas: 110, pitch: 20, centerY: 1.1, dirs: [24], contrast: 0.92, clips: CLIPS, build(k) { const p = puppe(k, id); return { root: k.group([0, 0, 0], p.root), pose: (q) => p.akt(q) }; } }),
  sheet({
    name: `kopf-${id}`, standalone: true, scale: BUESTE[id]?.[0] ?? 54, canvas: [96, 104], pitch: 8, centerY: BUESTE[id]?.[1] ?? 1.72, dirs: [16], contrast: 0.92, clips: { alle: { frames: LAUNEN.length * 3, fps: 6 } },
    build(k) { const p = puppe(k, id); const root = k.group([0, 0, 0], p.root); return { root, pose({ frame, clip, t, a, yaw }) { p.akt({ clip: 'ruhe', t, a: 0, frame: 0, yaw }); void clip; void a; p.gesicht.zeig(LAUNEN[Math.floor(frame / 3)], frame % 3 === 1, frame % 3 === 2); } }; },
  }),
]);
export default sheets;
