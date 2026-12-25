import { clamp } from '@kit/math';

/** Seconds from one morning to the next. Time only passes outdoors. */
export const DAY = 540;
export const MORNING = 0.04, EVENING = 0.68;
const ramp = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
/** How dark it is, 0 to 1. `tod` runs from 0 (sunrise) to 1. */
export const dark = (tod: number) => ramp(tod, 0.6, 0.69) * (1 - ramp(tod, 0.93, 0.99));
/** Red light at both ends of the night. */
export const glowing = (tod: number) => ramp(tod, 0.52, 0.61) * (1 - ramp(tod, 0.63, 0.7)) + ramp(tod, 0.94, 0.98) * (1 - ramp(tod, 0.98, 1)) + (1 - ramp(tod, 0, 0.03)) * 0.4;
/** Fireflies are out. */
export const night = (tod: number) => dark(tod) > 0.45;

/** Where the firefly that lives at x, y is right now. */
export function flight(x: number, y: number, time: number) { const s = x * 0.37 + y * 0.61; return { x: x + Math.cos(time * 0.9 + s) * 11 + Math.sin(time * 2.1 + s) * 3, y: y + Math.sin(time * 1.3 + s) * 7 }; }
