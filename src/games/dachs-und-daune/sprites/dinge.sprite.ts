import { sheet, type SheetDef } from '@sprites';
import { DINGE, DREHBAR, RICHTUNGEN } from '../sim/dinge';
import { DING } from './dinge';

/** All things in one strip; every frame shows another one. */
const alle = (name: string, scale: number, canvas: number, standalone: boolean): SheetDef => sheet({
  name, standalone, scale, canvas, pitch: 20, centerY: 0.62, dirs: [name === 'dinge' ? 14 : 8], clips: { alle: { frames: DINGE.length, fps: 1 } },
  build(k) { const g = DINGE.filter((d) => d !== 'plane' || !standalone).map((d) => k.group([0, 0, 0], ...DING[d](k))), leer = k.group(); if (standalone) g.splice(DINGE.indexOf('plane'), 0, leer); return { root: k.group([0, 0, 0], ...g), pose: ({ frame }) => g.forEach((o, i) => { o.visible = i === frame; }) }; },
});
export default [
  alle('dinge', 25, 40, true),
  { ...alle('ding', 15, 96, false), scale: 25 * 0.62 } as SheetDef,
  ...DREHBAR.map((d) => sheet({ name: `dreh-${d}`, standalone: true, scale: 62, canvas: [112, 104], pitch: 12, centerY: 0.62, dirs: Array.from({ length: RICHTUNGEN }, (_, i) => (i * 360) / RICHTUNGEN), build: (k) => ({ root: k.group([0, 0, 0], ...DING[d](k)) }) })),
];
