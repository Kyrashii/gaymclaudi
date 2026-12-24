import { TAU } from '@kit/math';
import { H, W } from './data';

/** Position after t seconds; null once the foe has left. */
export type Path = (t: number) => [number, number] | null;
export type PathOf = (i: number, n: number) => Path;

const { sin, cos, PI, max, min } = Math;
const at = (i: number, n: number, a: number, b: number) => (n > 1 ? a + ((b - a) * i) / (n - 1) : (a + b) / 2);
const soft = (t: number) => 1 - (1 - min(1, max(0, t))) ** 3;

/** Straight down, spread from x0 to x1. */
export const fall = (x0: number, x1: number, v = 60): PathOf => (i, n) => { const x = at(i, n, x0, x1); return (t) => { const y = -16 + v * t; return y > H + 20 ? null : [x, y]; }; };
/** One behind the other on a wavy line. */
export const snake = (x: number, amp: number, v = 70, freq = 1): PathOf => () => (t) => { const y = -16 + v * t; return y > H + 20 ? null : [x + sin(t * freq * 2.4) * amp, y]; };
/** From side to side through a low arc. `side` -1 starts left. */
export const swoop = (side: number, y0: number, deep: number, v = 95): PathOf => () => (t) => { const u = (v * t) / (W + 44); return u > 1 ? null : [side < 0 ? -22 + u * (W + 44) : W + 22 - u * (W + 44), y0 + sin(u * PI) * deep]; };
/** Down along one side, round the bottom and out at the other side. */
export const hook = (side: number, x: number, y: number, v = 90): PathOf => () => {
  const r = 34, s = side, x0 = s < 0 ? x : W - x, down = y - r + 16, quarter = (r * PI) / 2;
  return (t) => {
    const d = v * t;
    if (d < down) return [x0, -16 + d];
    if (d < down + quarter) { const a = (d - down) / r; return [x0 - s * r * (1 - cos(a)), y - r + sin(a) * r]; }
    const px = x0 - s * (r + d - down - quarter);
    return px < -22 || px > W + 22 ? null : [px, y];
  };
};
/** Crosses the screen with a full loop in the middle. */
export const loop = (side: number, y: number, r = 34, v = 105): PathOf => () => {
  const half = W / 2 + 22, round = TAU * r;
  return (t) => {
    const d = v * t, dir = -side;
    if (d < half) return [W / 2 - dir * (half - d), y];
    if (d < half + round) { const a = (d - half) / r; return [W / 2 + dir * sin(a) * r, y - r + cos(a) * r]; }
    const x = W / 2 + dir * (d - half - round);
    return x < -22 || x > W + 22 ? null : [x, y];
  };
};
/** Glides to a line, waits, and leaves upwards. `bend` curves the line. */
export const dock = (x0: number, x1: number, y: number, hold = 5, bend = 0): PathOf => (i, n) => {
  const x = at(i, n, x0, x1), u = n > 1 ? (i / (n - 1)) * 2 - 1 : 0, y1 = y + bend * u * u;
  return (t) => (t < 1.3 ? [x, -20 + (y1 + 20) * soft(t / 1.3)] : t < 1.3 + hold ? [x, y1 + sin((t - 1.3) * 2) * 3] : (() => { const o = t - 1.3 - hold, yy = y1 + sin(hold * 2) * 3 - o * o * 90; return yy < -26 ? null : [x, yy] as [number, number]; })());
};
/** Like dock, but swaying from side to side. */
export const sway = (x0: number, x1: number, y: number, hold = 7, amp = 24, freq = 1): PathOf => (i, n) => {
  const x = at(i, n, x0, x1);
  return (t) => { const u = max(0, t - 1.3), yy = t < 1.3 ? -20 + (y + 20) * soft(t / 1.3) : y - max(0, u - hold) ** 2 * 90; return yy < -26 ? null : [x + sin(u * freq * 1.6) * amp, yy]; };
};
/** A round dance around a point; it opens up and leaves after `hold` seconds. */
export const orbit = (cx: number, cy: number, r: number, hold = 7, spin = 1.2): PathOf => (i, n) => {
  const a0 = (i / n) * TAU;
  return (t) => { const a = a0 + t * spin, grow = max(0, t - hold), rr = r * soft(t / 1.4) + grow * grow * 120, y = cy - (1 - soft(t / 1.2)) * (cy + 60) + sin(a) * rr; return rr > 330 ? null : [cx + cos(a) * rr, y]; };
};
/** Straight across the screen, stacked from y0 to y1. */
export const cross = (side: number, y0: number, y1: number, v = 70): PathOf => (i, n) => { const y = at(i, n, y0, y1); return (t) => { const x = side < 0 ? -20 + v * t : W + 20 - v * t; return x < -22 || x > W + 22 ? null : [x, y]; }; };
/** Zigzag with sharp corners. */
export const zig = (x0: number, x1: number, v = 60, every = 0.8): PathOf => (i) => (t) => { const y = -16 + v * t, u = (t / every + i) % 2, k = u < 1 ? u : 2 - u; return y > H + 20 ? null : [x0 + (x1 - x0) * k, y]; };
/** Wedge that points down. */
export const wedge = (x: number, gapX: number, gapY: number, v = 75): PathOf => (i, n) => { const m = i - (n - 1) / 2; return (t) => { const y = -16 + v * t - Math.abs(m) * gapY; return y > H + 20 ? null : [x + m * gapX, max(-30, y)]; }; };
/** Drops in fast, stops, then dives at where it hangs. */
export const dive = (x0: number, x1: number, y: number, hold = 1.2, v = 210): PathOf => (i, n) => { const x = at(i, n, x0, x1), wait = 0.9 + hold + i * 0.28; return (t) => { const yy = t < wait ? -20 + (y + 20) * soft(t / 0.9) - (t > wait - 0.35 ? (t - wait + 0.35) * 26 : 0) : y - 9 + (t - wait) * v; return yy > H + 20 ? null : [x, yy]; }; };
