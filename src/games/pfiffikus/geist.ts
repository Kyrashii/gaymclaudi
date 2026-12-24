import type { World } from './sim/world';

/** Samples per second. */
const RATE = 10;
export const POSES = ['idle', 'run', 'jump', 'fall', 'dash', 'updash', 'pound', 'slide', 'ouch', 'cheer'];
const code = (v: number, n: number) => Math.max(0, Math.min(36 ** n - 1, Math.round(v))).toString(36).padStart(n, '0');

/** Writes down where the kettle was: six letters per sample, about 3 KB for a level. */
export class Recorder {
  private out = '';
  private laps: number[] = [];
  private n = 0;
  add(w: World, pose: string) {
    while (this.n <= w.time * RATE) { this.out += code(w.hero.x, 3) + code(w.hero.y, 2) + code(Math.max(0, POSES.indexOf(pose)) * 2 + (w.hero.face < 0 ? 1 : 0), 1); this.n++; }
  }
  lap(lamp: number, time: number) { this.laps[lamp] = Math.round(time * 10) / 10; }
  text() { return `${Array.from(this.laps, (l) => l ?? 0).join(',')}|${this.out}`; }
}

export interface Shade { x: number; y: number; pose: string; flip: boolean }
/** Runs an earlier visit again. */
export class Geist {
  private laps: number[];
  private track: string;
  constructor(text: string) { const [a, b = ''] = text.split('|'); this.laps = a ? a.split(',').map(Number) : []; this.track = b; }
  /** Seconds at which it reached a tea light, or 0. */
  lap(lamp: number) { return this.laps[lamp] ?? 0; }
  at(time: number): Shade | null {
    const f = time * RATE, i = Math.floor(f), read = (k: number) => { const s = this.track.slice(k * 6, k * 6 + 6), p = parseInt(s[5], 36); return { x: parseInt(s.slice(0, 3), 36), y: parseInt(s.slice(3, 5), 36), pose: POSES[p >> 1] ?? 'idle', flip: p % 2 === 1 }; };
    if ((i + 1) * 6 > this.track.length) return null;
    const a = read(i);
    if ((i + 2) * 6 > this.track.length) return a;
    const b = read(i + 1), k = f - i;
    // Back at a tea light: a jump, not a glide.
    return Math.hypot(a.x - b.x, a.y - b.y) > 60 ? a : { ...a, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
  }
}
