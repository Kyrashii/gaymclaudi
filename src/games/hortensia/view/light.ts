import { lerp, type Rgb } from '@kit';

const STOPS: [hour: number, c: Rgb, lamp: number][] = [
  [0, [0.62, 0.6, 0.92], 1.1], [5, [0.66, 0.62, 0.92], 1], [7.5, [0.96, 0.84, 0.84], 0.6], [10, [1, 1, 1], 0.35], [16, [1, 0.98, 0.94], 0.4], [18.5, [1, 0.8, 0.74], 0.75], [21, [0.7, 0.62, 0.9], 1], [24, [0.62, 0.6, 0.92], 1.1],
];
/** The light outside follows the clock of the player. */
export function ambientAt(hour: number): { rgb: Rgb; lamp: number } {
  let i = 0; while (i < STOPS.length - 2 && STOPS[i + 1][0] <= hour) i++;
  const [h0, a, l0] = STOPS[i], [h1, b, l1] = STOPS[i + 1], k = (hour - h0) / (h1 - h0);
  return { rgb: [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)], lamp: lerp(l0, l1, k) };
}
let now = { rgb: [1, 1, 1] as Rgb, lamp: 0.4 }, at = -1;
export function ambientNow() { const t = Date.now(); if (t - at > 20000 || at < 0) { at = t; const d = new Date(); now = ambientAt(d.getHours() + d.getMinutes() / 60); } return now; }
