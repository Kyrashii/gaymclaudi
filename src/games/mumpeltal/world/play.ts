import { TAU, clamp } from '@kit/math';
import type { PieceId } from '../data/moebel';

/** How someone moves on a piece, in units of its model: right, up, towards the viewer. */
export interface Pose { x: number; y: number; z: number; rot?: number; /** Turns around the belly instead of the feet. */ spin?: boolean; sx?: number; sy?: number; face: number; run?: boolean }
const { sin, cos, PI, abs, floor } = Math, S = PI / 2, lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** Angle of the swing; it hangs almost still when nobody sits on it. */
export const swing = (t: number, busy: boolean) => (busy ? sin(t * 2.7) * 0.72 : sin(t * 1.1) * 0.05);
/** Tilt of the seesaw: alone one sits at the bottom and bobs a little. */
export const tilt = (t: number, left: boolean, right: boolean) => (left && right ? sin(t * 2.5) * 0.3 : left ? -0.3 + abs(sin(t * 3)) * 0.1 : 0.3 - (right ? abs(sin(t * 3)) * 0.1 : 0));
const SLIDE: [number, number][] = [[-0.62, 1.42], [-0.1, 1.24], [0.42, 0.68], [0.88, 0.32], [1.38, 0.26]];
const TUNE = [0, 2, 4, 5, 4, 2, 1, 3, 5, 6, 5, 3, 2, 4, 1, 0];
/** The bar that is hit right now, and the note it plays in semitones. */
export const bar = (t: number) => { const n = floor(t * 2.6), i = TUNE[n % TUNE.length]; return { n, i, pitch: [0, 2, 4, 7, 9, 12, 14][i] }; };

export function pose(id: PieceId, seat: number, t: number, others: number): Pose {
  switch (id) {
    case 'schaukel': { const a = swing(t, true); return { x: sin(a) * 1.3, y: 1.92 - cos(a) * 1.3, z: 0.04, rot: -a, face: cos(t * 2.7) > 0 ? 0.3 : PI - 0.3 }; }
    case 'trampolin': { const q = (t * 3.1) / PI, n = floor(q), k = q - n, up = sin(k * PI); return { x: 0, y: 0.46 + up * 2, z: 0, rot: n % 3 === 2 ? k * TAU : 0, spin: true, sx: 1 + (up < 0.2 ? 0.16 : -0.05), sy: 1 - (up < 0.2 ? 0.18 : -0.08), face: S }; }
    case 'sandkasten': return { x: (seat ? 0.45 : -0.2) + sin(t * 0.8) * 0.22, y: 0.2, z: 0.35, rot: sin(t * 9) * 0.1, sy: 1 + sin(t * 9) * 0.07, face: seat ? PI - 0.6 : 0.6 };
    case 'becken': { const a = t * 0.8 + seat * PI; return { x: cos(a) * 0.4, y: 0.06 + sin(t * 3 + seat) * 0.05, z: sin(a) * 0.24, face: a + S }; }
    case 'rutsche': {
      const c = (t + seat * 2.3) % 4.6;
      if (c < 1.4) return { x: lerp(-1.3, -0.72, c / 1.4), y: (c / 1.4) * 1.42, z: 0, face: 0, run: true };
      if (c < 1.9) return { x: -0.66, y: 1.42 + abs(sin((c - 1.4) * 12)) * 0.12, z: 0, face: S };
      if (c < 2.7) { const q = ((c - 1.9) / 0.8) ** 1.5 * 4, i = Math.min(3, floor(q)), k = q - i; return { x: lerp(SLIDE[i][0], SLIDE[i + 1][0], k), y: lerp(SLIDE[i][1], SLIDE[i + 1][1], k), z: 0.02, rot: 0.35, face: 0 }; }
      if (c < 3.05) { const k = (c - 2.7) / 0.35; return { x: lerp(1.38, 1.5, k), y: 0.26 * (1 - k) + sin(k * PI) * 0.4, z: k * 0.8, face: S }; }
      return { x: lerp(1.5, -1.3, (c - 3.05) / 1.55), y: 0, z: 0.8, face: PI, run: true };
    }
    case 'wippe': { const a = tilt(t, seat === 0 || others > 1, seat === 1 || others > 1), s = seat ? 1 : -1; return { x: s * 1.02 * cos(a), y: 0.52 - s * sin(a) * 1.02, z: 0.02, rot: a * 0.6, face: seat ? PI : 0 }; }
    case 'klangspiel': { const q = t * 2.6, n = floor(q), k = q - n, a = TUNE[n % TUNE.length], b = TUNE[(n + 1) % TUNE.length], m = clamp((k - 0.3) / 0.7); return { x: -0.81 + 0.27 * lerp(a, b, m), y: 0.4 + sin(m * PI) * 0.7, z: 0.02, sy: k < 0.2 ? 0.86 : 1, face: b > a ? 0 : PI }; }
    case 'feuer': return { x: [-1.0, 1.0, 0.05][seat], y: 0, z: [0.25, 0.25, 0.95][seat], sy: 0.94 + sin(t * 2 + seat) * 0.03, face: [0.2, PI - 0.2, -S][seat] };
    case 'haengematte': return { x: 0.02, y: 0.78, z: 0.05, rot: -1.25 + sin(t * 1.3) * 0.09, spin: true, face: S };
    case 'karussell': { const a = -t * 0.95 + (seat * TAU) / 3; return { x: cos(a) * 0.86, y: 0.28 + sin(t * 3 + seat * 2) * 0.13, z: sin(a) * 0.86, face: a - S }; }
    case 'baumhaus': return seat ? { x: 0.42, y: 1.28, z: 0.5, face: S, sy: 1 + sin(t * 2.4) * 0.05 } : { x: -0.58, y: 1.28 + abs(sin(t * 4)) * (sin(t * 0.9) > 0 ? 0.35 : 0), z: 0.4, face: S + sin(t * 0.8) };
    case 'kugel': { const a = t * 0.6 + (seat * TAU) / 3; return { x: cos(a) * 1.15, y: abs(sin(t * 5)) * 0.4, z: sin(a) * 0.85 + 0.1, rot: sin(t * 5) * 0.22, face: floor(t * 1.25 + seat) * S }; }
    case 'decke': return { x: [-0.72, 0.8, 0.12][seat], y: 0.06, z: [0.45, 0.3, 0.7][seat], rot: sin(t * 7 + seat) * 0.09, face: [0, PI, -S][seat] };
    case 'zelt': return { x: 0.02, y: 0, z: 0.86, sy: 0.92 + sin(t * 1.6) * 0.05, face: S };
    default: return { x: 0, y: 0, z: 0, face: S };
  }
}
