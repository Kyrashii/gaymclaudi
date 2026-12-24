import { Clay, starOutline, type Paint, type V3 } from './clay';
import type { BodyId, RacerId } from '../sim/data';
import { RACERS } from '../sim/data';

const { sin, cos, PI, hypot } = Math;
const INK = '#33203a', WHITE = '#fffaf0', BLUSH = '#ff9aa2';

export type Mood = 'calm' | 'blink' | 'glad' | 'ouch';
export const MOODS: Mood[] = ['calm', 'blink', 'glad', 'ouch'];
/** What the head being built looks like, and whether it leaves out its own hat. */
let mood: Mood = 'calm', bare = false;
/** Shut eyes, drawn from strokes `w` wide. */
function strokes(c: Clay, s: number, w: number, col: string) {
  const t = w * 0.2, arc = (up: number) => c.pipe(Array.from({ length: 7 }, (_, i) => { const u = (i / 3 - 1); return [u * w, up * (1 - u * u) * w * 0.75 - up * w * 0.3, 0] as V3; }), t, col, 7);
  if (mood === 'blink') arc(-0.7); else if (mood === 'glad') arc(1.25); else c.pipe([[w * 0.7 * s, w * 0.8, 0], [-w * 0.6 * s, 0, 0.01], [w * 0.7 * s, -w * 0.8, 0]], t, col, 7);
}
/** Shiny button eyes. `x` apart, on a head of radius r. */
function eyes(c: Clay, r: number, x: number, y: number, size = 0.115, tall = 1.25, line = INK) {
  c.both((s) => {
    const z = Math.sqrt(Math.max(0.05, r * r - x * x - y * y)) * 0.985;
    c.at([x * s, y, z], () => button(c, s, size, tall, line), [-(y / r) * 0.9, Math.atan2(x * s, z) * 0.9, 0]);
  });
}
function button(c: Clay, s: number, size: number, tall: number, line: string) {
  if (mood !== 'calm') return strokes(c, s, size * 1.15, line);
  c.ball([size, size * tall, size * 0.5], INK);
  c.glow = 1; c.ball([size * 0.36, size * 0.42, size * 0.2], '#ffffff', [size * 0.3, size * 0.45, size * 0.4]); c.ball(size * 0.17, '#e8e0ff', [-size * 0.35, -size * 0.4, size * 0.42]); c.glow = 0;
}
const blush = (c: Clay, r: number, x: number, y: number, col = BLUSH, w = 0.1) => c.both((s) => { const z = Math.sqrt(Math.max(0.02, r * r - x * x - y * y)); c.ball([w, w * 0.62, 0.03], col, [x * s, y, z * 0.985], [-y / r, Math.atan2(x * s, z), 0]); });
/** A little smile: two arcs under the nose. */
const mouth = (c: Clay, y: number, z: number, w = 0.055, col = INK) => c.both((s) => c.ring(w, 0.014, col, [w * s, y, z], [PI / 2, 0, 0], 0.5, 12));
const arms = (c: Clay, col: Paint, paw: Paint, r = 0.12) => c.both((s) => { c.pipe([[0.3 * s, 0.42, 0.05], [0.42 * s, 0.3, 0.28], [0.24 * s, 0.32, 0.52]], (t) => r * (1 - t * 0.15), col); c.ball(r * 1.12, paw, [0.23 * s, 0.33, 0.55]); });
const scarf = (c: Clay, col: string) => { c.ring(0.27, 0.085, col, [0, 0.6, 0.02]); c.sway = 0.9; c.pipe([[0.1, 0.6, -0.26], [0.16, 0.62, -0.5], [0.12, 0.6, -0.78]], (t) => 0.075 + t * 0.03, col); c.sway = 0; };

/** Body sits at the origin and looks along +z. The head is a mesh of its own so it can look around; its pivot is the neck. */
type Build = { body(c: Clay): void; head(c: Clay): void };
export const NECK = 0.66;
const HEAD: V3 = [0, 0.42, 0.02];

const FIGURES: Record<RacerId, Build> = {
  quak: {
    body(c) {
      const g = '#74c655', l = '#e4f3b0';
      c.ball([0.4, 0.4, 0.36], g, [0, 0.31, 0]); c.ball([0.31, 0.33, 0.28], l, [0, 0.29, 0.1]); arms(c, g, '#92d86c', 0.1);
      // Knees stick out next to the seat, as they do.
      c.both((s) => { c.ball([0.15, 0.2, 0.24], g, [0.4 * s, 0.17, 0.06], [-0.3, 0.3 * s, 0]); });
      c.ring(0.28, 0.075, '#f2803f', [0, 0.6, 0.02]); c.both((s) => c.ball([0.13, 0.085, 0.055], '#f2803f', [0.13 * s, 0.55, 0.31], [0, 0, 0.45 * s])); c.ball(0.055, '#ffd35c', [0, 0.55, 0.345]);
    },
    head(c) {
      const g = '#74c655', l = '#e4f3b0', r = 0.56;
      c.at([0, 0.38, 0.02], () => {
        c.ball([0.67, 0.46, 0.54], g, [0, 0, 0], undefined, 1.8); c.ball([0.56, 0.3, 0.45], l, [0, -0.15, 0.13], undefined, 1.6);
        c.both((s) => { c.ball([0.21, 0.22, 0.2], g, [0.29 * s, 0.4, 0.14]); c.at([0.3 * s, 0.43, 0.285], () => { if (mood === 'calm') c.ball([0.15, 0.16, 0.07], WHITE, [0, 0, 0]); c.at([-0.01 * s, 0, 0.055], () => button(c, s, 0.098, 1.25, INK)); }, [-0.1, 0.18 * s, 0]); });
        c.pipe(Array.from({ length: 11 }, (_, i) => { const u = i / 5 - 1; return [u * 0.36, -0.13 + u * u * 0.1, 0.585 - u * u * 0.13] as V3; }), 0.02, '#4d7f3c', 6);
        blush(c, r, 0.42, -0.04, '#ff9d8a', 0.09); c.both((s) => { c.ball([0.018, 0.024, 0.014], '#4d7f3c', [0.06 * s, 0.06, 0.538]); }); for (const [x, y, q] of [[0.2, 0.2, 0.11], [-0.24, 0.1, 0.085], [-0.02, 0.32, 0.075], [0.04, -0.06, 0.07]]) c.ball([q, q, 0.05], '#92d86c', [x, y, -0.53 * Math.sqrt(1 - (x / 0.67) ** 2 - (y / 0.46) ** 2)], [y * 1.4, x * -1.2, 0]);
      });
    },
  },
  hops: {
    body(c) {
      const w = '#f6efe8', b = '#5a9ee0';
      c.ball([0.36, 0.42, 0.33], w, [0, 0.32, 0]); c.ball([0.385, 0.27, 0.35], b, [0, 0.18, 0.005]); c.both((s) => { c.pipe([[0.17 * s, 0.34, 0.31], [0.2 * s, 0.52, 0.22], [0.18 * s, 0.62, 0]], 0.04, b, 6); c.ball(0.045, '#ffd35c', [0.17 * s, 0.36, 0.335]); });
      c.ball([0.19, 0.17, 0.05], '#78b6ee', [0, 0.27, 0.32], [0.1, 0, 0]); arms(c, w, WHITE); c.ball(0.17, '#ffffff', [0, 0.26, -0.38], undefined, 0.8);
    },
    head(c) {
      const w = '#f6efe8', g = '#cfc3cf', pink = '#ffb9c2', r = 0.55;
      c.at(HEAD, () => {
        c.ball([0.56, 0.52, 0.52], w, [0, 0, 0], undefined, 1.8); c.ball([0.36, 0.34, 0.42], g, [-0.2, 0.18, -0.06], undefined, 1.6);
        // One ear up, one ear that has given up.
        c.sway = 0.25; c.at([0.2, 0.42, -0.04], () => { c.ball([0.13, 0.4, 0.085], w, [0, 0.32, 0]); c.ball([0.075, 0.3, 0.05], pink, [0, 0.31, 0.055]); }, [-0.12, 0, -0.16]);
        c.at([-0.2, 0.42, -0.04], () => { c.ball([0.125, 0.25, 0.085], g, [0, 0.19, 0]); c.at([0, 0.38, 0.02], () => { c.ball([0.125, 0.25, 0.08], g, [0, 0.13, 0.02]); c.ball([0.07, 0.19, 0.045], pink, [0, 0.13, 0.075]); }, [0.55, 0, 1.75]); }, [-0.1, 0, 0.2]); c.sway = 0;
        eyes(c, r, 0.235, 0.03, 0.11); blush(c, r, 0.4, -0.13);
        c.ball([0.17, 0.115, 0.11], WHITE, [0, -0.14, 0.45]); c.ball([0.055, 0.04, 0.04], '#ef7f8d', [0, -0.07, 0.555]); mouth(c, -0.12, 0.555);
        c.box(0.105, 0.1, 0.035, '#ffffff', [0, -0.205, 0.545], [0.1, 0, 0], 0.015); c.box(0.01, 0.09, 0.01, '#d8cfd8', [0, -0.21, 0.565], [0.1, 0, 0], 0.002);
      });
    },
  },
  stups: {
    body(c) {
      const q = '#7d5b4c', f = '#f0d3ae';
      c.ball([0.39, 0.42, 0.33], f, [0, 0.31, 0.05]); c.ball([0.42, 0.44, 0.34], q, [0, 0.34, -0.09]); arms(c, f, '#e2bd92', 0.105);
      for (let i = 0; i < 24; i++) { const v = (i + 0.5) / 24, a = i * 2.4, y = 0.62 - v * 0.55, side = sin(a) * 0.95; c.at([side * 0.38, y, -0.1 - Math.abs(cos(a)) * 0.3], () => c.lathe([[0.075, 0], [0, 0.24]], i % 3 ? '#94705d' : '#c9a888', [0, 0, 0], undefined, 5), [-1.9, -side * 1.1, 0]); }
      c.ring(0.29, 0.07, '#c0564f', [0, 0.6, 0.04]); c.lathe([[0.2, 0], [0, 0.26]], '#c0564f', [0, 0.6, 0.29], [PI - 0.25, 0, 0], 3);
    },
    head(c) {
      const q = '#7d5b4c', f = '#f5dcb8', r = 0.53;
      c.at(HEAD, () => {
        c.ball([0.55, 0.5, 0.5], f, [0, -0.02, 0.04], undefined, 1.8); c.ball([0.6, 0.54, 0.5], q, [0, 0.06, -0.1], undefined, 1.6);
        for (let i = 0; i < 58; i++) { const y = 1 - (i + 0.5) / 42, a = i * 2.4, k = Math.sqrt(Math.max(0, 1 - y * y)), x = cos(a) * k, z = sin(a) * k; if (z > 0.42 + y * 0.12) continue; c.at([x * 0.55, 0.06 + y * 0.49, -0.1 + z * 0.45], () => c.lathe([[0.085, 0], [0, 0.27]], ['#94705d', '#a9826b', '#d8b795'][i % 3], [0, 0, 0], undefined, 5), [Math.atan2(hypot(x, z - 0.35), y + 0.3), Math.atan2(x, z - 0.35), 0]); }
        c.both((s) => { c.ball([0.13, 0.13, 0.07], f, [0.42 * s, 0.32, 0.17], [0, 0.4 * s, 0]); c.ball([0.075, 0.075, 0.04], '#e79a83', [0.43 * s, 0.32, 0.225], [0, 0.4 * s, 0]); });
        c.ball([0.17, 0.14, 0.24], f, [0, -0.09, 0.47]); c.ball([0.08, 0.07, 0.065], INK, [0, -0.045, 0.71]); c.ball([0.026, 0.016, 0.016], '#8d7a94', [-0.02, -0.01, 0.765]); mouth(c, -0.16, 0.655, 0.05);
        eyes(c, r, 0.225, 0.05, 0.1); blush(c, r, 0.37, -0.12, '#f2977c');
      });
    },
  },
  fauch: {
    body(c) {
      const d = '#f2705a', l = '#ffe3b0';
      c.ball([0.41, 0.44, 0.37], d, [0, 0.32, 0]); c.ball([0.31, 0.37, 0.27], l, [0, 0.3, 0.12]); for (let i = 0; i < 3; i++) c.ring(0.24 - i * 0.02, 0.014, '#f0bd85', [0, 0.2 + i * 0.13, 0.19 - i * 0.015], [0, 0, 0], 0.5, 12);
      arms(c, d, '#ff8b70', 0.115);
      c.sway = 0.35; c.both((s) => c.at([0.24 * s, 0.48, -0.32], () => { c.cookie([[0, 0], [0.18 * s, 0.4], [0.62 * s, 0.46], [0.5 * s, 0.2], [0.56 * s, 0], [0.32 * s, 0.03], [0.24 * s, -0.14]], 0.05, '#ffb35c'); c.pipe([[0, 0, 0], [0.18 * s, 0.4, 0], [0.62 * s, 0.46, 0]], 0.045, d, 6); }, [0.2, 0.45 * s, 0])); c.sway = 0;
      c.pipe([[0, 0.14, -0.3], [0.12, 0.12, -0.6], [0.1, 0.34, -0.82], [-0.02, 0.56, -0.8]], (t) => 0.15 - t * 0.09, d); c.glow = 0.7; c.ball([0.1, 0.17, 0.1], '#ffc23c', [-0.03, 0.68, -0.79]); c.ball([0.055, 0.1, 0.055], '#fff3b0', [-0.03, 0.66, -0.74]); c.glow = 0;
    },
    head(c) {
      const d = '#f2705a', l = '#ffe3b0', horn = '#fff0c8', r = 0.55;
      c.at(HEAD, () => {
        c.ball([0.58, 0.51, 0.53], d, [0, 0, 0], undefined, 1.8);
        c.both((s) => { c.pipe([[0.25 * s, 0.4, -0.08], [0.33 * s, 0.6, -0.16], [0.28 * s, 0.78, -0.13]], (t) => 0.085 * (1 - t * 0.85), horn, 8); c.at([0.5 * s, 0.13, -0.08], () => { c.cookie([[0, -0.13], [0.34 * s, 0.02], [0.27 * s, 0.13], [0.32 * s, 0.26], [0, 0.13]], 0.05, '#ffb35c'); }, [0, 0.5 * s, 0.1 * s]); });
        for (let i = 0; i < 5; i++) { const a = -0.05 + i * 0.46; c.lathe([[0.1, 0], [0, 0.22 - i * 0.02]], '#ffb35c', [0, cos(a) * 0.48, -sin(a) * 0.5], [-a, 0, 0], 6); }
        c.ball([0.28, 0.19, 0.2], l, [0, -0.13, 0.44]); c.both((s) => c.ball([0.03, 0.022, 0.02], '#c9655a', [0.09 * s, -0.03, 0.605])); mouth(c, -0.135, 0.635, 0.07);
        c.both((s) => c.lathe([[0.03, 0], [0, 0.07]], '#ffffff', [0.13 * s, -0.165, 0.6], [PI, 0, 0], 6));
        eyes(c, r, 0.245, 0.09, 0.115); blush(c, r, 0.43, -0.09, '#ffb08a');
      });
    },
  },
  kruemel: {
    body(c) {
      const cream = '#fff1dc', orange = '#f2994f', brown = '#8a5a48';
      c.ball([0.36, 0.42, 0.33], cream, [0, 0.32, 0]); c.ball([0.32, 0.36, 0.3], orange, [0, 0.36, -0.07]);
      arms(c, cream, WHITE); scarf(c, '#5cb8b2');
      c.pipe([[0, 0.12, -0.3], [0.1, 0.2, -0.62], [0.16, 0.62, -0.78], [0.05, 0.98, -0.66]], (t) => 0.1 - t * 0.02, (_x, y) => (y > 0.75 ? brown : orange));
    },
    head(c) {
      const cream = '#fff1dc', orange = '#f2994f', brown = '#8a5a48', r = 0.56;
      c.at(HEAD, () => {
        c.ball([0.6, 0.53, 0.54], cream, [0, 0, 0], undefined, 1.8);
        // Fur patches are balls that peek out of the head, so their edges stay crisp.
        c.ball([0.5, 0.46, 0.5], orange, [0.135, 0.105, -0.05], undefined, 1.8); c.ball([0.44, 0.44, 0.47], brown, [-0.19, 0.125, -0.09], undefined, 1.8);
        c.both((s) => { const col = s > 0 ? orange : brown; c.at([0.34 * s, 0.42, 0], () => { c.lathe([[0.2, 0], [0.13, 0.16], [0.03, 0.31], [0, 0.32]], col); c.at([0, 0.02, 0.075], () => c.lathe([[0.12, 0], [0.07, 0.12], [0, 0.22]], '#ffb3b8')); }, [0, 0, -0.3 * s]); });
        eyes(c, r, 0.235, 0.02); blush(c, r, 0.4, -0.12);
        c.ball([0.17, 0.11, 0.1], WHITE, [0, -0.13, 0.47]); c.ball([0.05, 0.036, 0.04], '#ef7f8d', [0, -0.07, 0.565]); mouth(c, -0.115, 0.56);
        c.both((s) => { for (const k of [0, 1]) c.pipe([[0.24 * s, -0.12 - k * 0.07, 0.47], [0.62 * s, -0.07 - k * 0.12, 0.36]], 0.012, '#e8cdb0', 5); });
      });
    },
  },
  pips: {
    body(c) {
      const y1 = '#ffd84f', y2 = '#ffe98c';
      c.ball([0.4, 0.42, 0.38], y1, [0, 0.32, 0]); c.ball([0.3, 0.32, 0.3], y2, [0, 0.29, 0.1]);
      c.both((s) => { c.sway = 0.3; c.ball([0.1, 0.24, 0.17], '#f7c23c', [0.4 * s, 0.36, 0.1], [-0.9, 0, 0.5 * s]); c.sway = 0; });
      c.at([0, 0.35, -0.36], () => c.both((s) => c.ball([0.07, 0.2, 0.07], '#f7c23c', [0.07 * s, 0.08, 0], [-0.6, 0, -0.35 * s])));
      c.ring(0.3, 0.06, '#e8574e', [0, 0.62, 0]); c.both((s) => c.ball([0.13, 0.09, 0.06], '#e8574e', [0.13 * s, 0.57, 0.33], [0, 0, 0.4 * s])); c.ball(0.055, '#c93f45', [0, 0.57, 0.36]);
    },
    head(c) {
      const y1 = '#ffd84f', r = 0.5;
      c.at([0, 0.36, 0.02], () => {
        c.ball([0.52, 0.49, 0.5], y1, [0, 0, 0], undefined, 1.6);
        c.sway = 0.35; for (const [x, a, h] of [[-0.07, 0.5, 0.24], [0.02, 0.05, 0.3], [0.09, -0.45, 0.22]] as const) c.ball([0.05, h * 0.6, 0.05], '#ffc933', [x, 0.52, -0.02], [-0.25, 0, a]); c.sway = 0;
        eyes(c, r, 0.235, 0.05, 0.1); blush(c, r, 0.36, -0.1, '#ff9d6e');
        c.at([0, -0.06, 0.46], () => { c.lathe([[0.13, 0], [0.09, 0.09], [0, 0.2]], '#ff9a3d', [0, 0.02, 0], [PI / 2, 0, 0]); c.ball([0.09, 0.03, 0.09], '#e87b2b', [0, -0.055, 0.03]); });
        // Aviator goggles pushed up.
        c.ring(0.5, 0.035, '#7a4a3a', [0, 0.17, 0], [-0.38, 0, 0], 1, 26);
        c.both((s) => c.at([0.15 * s, 0.34, 0.4], () => { c.tube(0.13, 0.12, 0.07, '#b98a4e', [0, 0, 0], [PI / 2, 0, 0]); c.glow = 0.4; c.ball([0.1, 0.1, 0.05], '#a7e5f2', [0, 0, 0.06]); c.glow = 0; }, [-0.62, 0.25 * s, 0]));
      });
    },
  },
  bruno: {
    body(c) {
      const b = '#9a6240', l = '#d9a877';
      c.ball([0.47, 0.48, 0.42], b, [0, 0.32, 0]); c.ball([0.34, 0.36, 0.3], l, [0, 0.3, 0.14]);
      arms(c, b, '#7d4d33', 0.15); c.ball(0.12, '#7d4d33', [0, 0.2, -0.44]);
      c.ring(0.3, 0.09, '#d9493f', [0, 0.66, 0.02]); c.sway = 0.8; c.pipe([[-0.1, 0.66, -0.28], [-0.18, 0.66, -0.52], [-0.12, 0.62, -0.8]], 0.09, '#d9493f'); c.sway = 0;
    },
    head(c) {
      const b = '#9a6240', l = '#e2b485', r = 0.58;
      c.at([0, 0.44, 0.04], () => {
        c.ball([0.61, 0.54, 0.55], b, [0, 0, 0], undefined, 1.6);
        c.both((s) => { c.ball([0.19, 0.19, 0.11], b, [0.42 * s, 0.42, -0.02]); c.ball([0.11, 0.11, 0.06], '#e79a83', [0.42 * s, 0.42, 0.075]); });
        c.ball([0.25, 0.19, 0.18], l, [0, -0.14, 0.46]); c.ball([0.095, 0.065, 0.06], INK, [0, -0.05, 0.63]); c.ball([0.03, 0.018, 0.02], '#8d7a94', [-0.02, -0.022, 0.685]); mouth(c, -0.16, 0.635, 0.06);
        eyes(c, r, 0.24, 0.07, 0.092, 1.15); blush(c, r, 0.43, -0.1, '#e88a72');
        c.both((s) => c.pipe([[0.17 * s, 0.25, 0.5], [0.3 * s, 0.27, 0.46]], 0.026, '#6f4029', 6));
      });
    },
  },
  mochi: {
    body(c) {
      const o = '#e9a35a', w = '#fff3df';
      c.ball([0.38, 0.43, 0.34], o, [0, 0.32, 0]); c.ball([0.3, 0.36, 0.28], w, [0, 0.31, 0.09]);
      arms(c, o, w); c.ring(0.26, 0.06, '#3f8fce', [0, 0.62, 0.02]); c.ball([0.2, 0.17, 0.05], '#3f8fce', [0, 0.47, 0.32], [0.2, 0, 0]); c.glow = 0.3; c.ball(0.07, '#ffd24a', [0, 0.42, 0.37]); c.glow = 0;
      c.at([0, 0.42, -0.4], () => { c.ring(0.17, 0.115, o, [0, 0.14, 0], [0, 0, PI / 2], 0.86); c.ring(0.15, 0.085, w, [0, 0.14, 0], [0, 0, PI / 2], 0.86); });
    },
    head(c) {
      const o = '#e9a35a', w = '#fff3df', r = 0.55;
      c.at(HEAD, () => {
        c.ball([0.6, 0.51, 0.53], o, [0, 0, 0], undefined, 1.8); c.both((s) => c.ball([0.4, 0.36, 0.4], w, [0.19 * s, -0.125, 0.115], undefined, 1.6));
        c.both((s) => c.at([0.36 * s, 0.38, 0], () => { c.lathe([[0.19, 0], [0.13, 0.15], [0.03, 0.29], [0, 0.3]], o); c.at([0, 0.02, 0.075], () => c.lathe([[0.11, 0], [0.06, 0.11], [0, 0.2]], w)); }, [0.1, 0, -0.22 * s]));
        c.both((s) => c.ball([0.06, 0.042, 0.03], w, [0.2 * s, 0.25, 0.445], [-0.5, 0.35 * s, 0.2 * s]));
        eyes(c, r, 0.235, 0.05, 0.092, 1.1); blush(c, r, 0.4, -0.12, '#ffab8c');
        c.ball([0.17, 0.125, 0.15], w, [0, -0.13, 0.48]); c.ball([0.07, 0.05, 0.05], INK, [0, -0.055, 0.62]); mouth(c, -0.13, 0.62, 0.055); c.ball([0.05, 0.075, 0.025], '#ff8791', [0, -0.215, 0.6], [0.3, 0, 0]);
      });
    },
  },
  lotte: {
    body(c) {
      const p = '#ffb3c8', l = '#ffd7e0';
      c.ball([0.35, 0.42, 0.32], p, [0, 0.32, 0]); c.ball([0.27, 0.34, 0.26], l, [0, 0.3, 0.09]); arms(c, p, '#ff9fba');
      c.sway = 0.5; c.at([0, 0.24, -0.5], () => c.ball([0.06, 0.25, 0.34], '#ff9fba', [0, 0.05, 0], [0.35, 0, 0])); c.sway = 0;
      c.ring(0.26, 0.07, '#8fd3c8', [0, 0.61, 0.02]); c.ball([0.08, 0.08, 0.05], '#ffe08a', [0.12, 0.58, 0.29]);
    },
    head(c) {
      const p = '#ffb3c8', r = 0.57;
      c.at([0, 0.38, 0.03], () => {
        c.ball([0.66, 0.47, 0.54], p, [0, 0, 0], undefined, 1.8);
        c.sway = 0.22; c.both((s) => { for (const [y, a, l] of [[0.24, 0.75, 0.36], [0.06, 0.2, 0.42], [-0.12, -0.35, 0.34]] as const) { const e: V3 = [(0.55 + cos(a) * l) * s, y + sin(a) * l, -0.16]; c.pipe([[0.52 * s, y * 0.8, -0.05], [(0.55 + cos(a) * l * 0.5) * s, y + sin(a) * l * 0.62, -0.12], e], (t) => 0.075 - t * 0.03, '#f0668c'); for (const k of [0.45, 0.75, 1]) c.ball(0.06, '#f78aa8', [(0.55 + cos(a) * l * k) * s, y + sin(a) * l * k + 0.055, -0.13]); } }); c.sway = 0;
        eyes(c, r, 0.33, 0.03, 0.082, 1.1); blush(c, r, 0.42, -0.13, '#ff7f9f', 0.105);
        c.pipe(Array.from({ length: 9 }, (_, i) => { const t = (i / 8 - 0.5) * 0.4; return [t, -0.12 - (0.04 - t * t) * 1.1, 0.525 - t * t * 0.5] as V3; }), 0.017, '#b8395f', 6);
        for (const [x, y] of [[-0.12, 0.3], [0.03, 0.34], [0.16, 0.28]]) c.ball([0.035, 0.025, 0.02], '#ff93b0', [x, y, 0.4]);
      });
    },
  },
  frack: {
    body(c) {
      const n = '#3b4a86', w = '#fdf6ec';
      c.ball([0.4, 0.46, 0.37], n, [0, 0.32, 0]); c.ball([0.32, 0.38, 0.29], w, [0, 0.29, 0.11]);
      c.both((s) => { c.sway = 0.15; c.ball([0.08, 0.28, 0.15], n, [0.42 * s, 0.34, 0.12], [-0.8, 0, 0.45 * s]); c.sway = 0; c.ball([0.11, 0.075, 0.05], '#d8434e', [0.1 * s, 0.63, 0.33], [0, 0, 0.35 * s]); }); c.ball(0.05, '#ad2f3f', [0, 0.63, 0.36]);
      for (const y of [0.44, 0.3]) c.ball(0.03, INK, [0, y, 0.37]);
    },
    head(c) {
      const n = '#3b4a86', w = '#fdf6ec', r = 0.54;
      c.at([0, 0.38, 0.02], () => {
        c.ball([0.55, 0.51, 0.52], n, [0, 0, 0], undefined, 1.8); c.both((s) => c.ball([0.3, 0.34, 0.34], w, [0.165 * s, -0.02, 0.2], undefined, 1.8)); c.ball([0.36, 0.26, 0.34], w, [0, -0.16, 0.19], undefined, 1.6);
        eyes(c, 0.575, 0.21, 0.03, 0.1, 1.2); blush(c, r, 0.34, -0.13, '#ffb0a0');
        c.lathe([[0.12, 0], [0.08, 0.09], [0, 0.2]], '#ffab3d', [0, -0.07, 0.48], [PI / 2 + 0.12, 0, 0]);
        // A top hat, slightly crooked.
        if (!bare) c.at([0.13, 0.43, -0.03], () => { c.lathe([[0, 0], [0.3, 0], [0.31, 0.02], [0.3, 0.05], [0.2, 0.05], [0.185, 0.34], [0.17, 0.36], [0, 0.36]], '#2b2a4a'); c.tube(0.203, 0.2, 0.09, '#d8434e', [0, 0.055, 0]); }, [-0.12, 0, -0.3]);
      });
    },
  },
  wanda: {
    body(c) {
      const g = '#8b8fa3', l = '#d6d5de', d = '#4a4560';
      c.ball([0.39, 0.43, 0.35], g, [0, 0.32, 0]); c.ball([0.3, 0.35, 0.29], l, [0, 0.3, 0.09]); arms(c, g, d);
      c.sway = 0.18; for (let i = 0; i < 9; i++) { const t = i / 8; c.ball(0.13 + sin(t * PI) * 0.07, i % 2 ? d : g, [-0.26 * sin(t * 2.2), 0.16 + t * t * 0.9, -0.36 - sin(t * 1.9) * 0.5], undefined, 0.9); } c.sway = 0;
      c.ball([0.34, 0.12, 0.31], '#58a868', [0, 0.6, 0.02]); c.at([0, 0.5, 0.31], () => c.cookie([[-0.2, 0.1], [0.2, 0.1], [0, -0.2]], 0.05, '#58a868'), [-0.2, 0, 0]);
    },
    head(c) {
      const g = '#9397ab', l = '#eceaf0', d = '#453f5c', r = 0.55;
      c.at(HEAD, () => {
        c.ball([0.6, 0.51, 0.53], g, [0, 0, 0], undefined, 1.8); c.ball([0.5, 0.42, 0.44], l, [0, -0.03, 0.115], undefined, 1.8);
        c.both((s) => c.ball([0.27, 0.155, 0.2], d, [0.27 * s, 0.0, 0.375], [0, 0.5 * s, -0.42 * s], 1.8)); c.ball([0.07, 0.24, 0.1], g, [0, 0.25, 0.455], [-0.45, 0, 0]);
        c.both((s) => { c.ball([0.17, 0.19, 0.09], g, [0.4 * s, 0.4, 0], [0, 0, -0.35 * s]); c.ball([0.1, 0.12, 0.05], l, [0.4 * s, 0.39, 0.065], [0, 0, -0.35 * s]); });
        eyes(c, 0.61, 0.225, 0.0, 0.09, 1.1, '#fff7ee');
        c.ball([0.16, 0.11, 0.16], l, [0, -0.14, 0.48]); c.ball([0.065, 0.048, 0.05], INK, [0, -0.07, 0.625]); mouth(c, -0.14, 0.625, 0.05);
      });
    },
  },
  woelkchen: {
    body(c) {
      const w = '#fff7ee';
      c.ball([0.36, 0.38, 0.34], w, [0, 0.32, 0]);
      for (let i = 0; i < 26; i++) { const y = 1 - (i + 0.5) / 13, a = i * 2.4, q = Math.sqrt(Math.max(0, 1 - y * y)); c.ball(0.15, i % 3 ? w : '#f4e8e4', [cos(a) * q * 0.37, 0.33 + y * 0.36, sin(a) * q * 0.35], undefined, 0.8); }
      c.both((s) => { c.pipe([[0.36 * s, 0.4, 0.12], [0.4 * s, 0.32, 0.36], [0.24 * s, 0.33, 0.54]], 0.09, '#5b4a5e'); });
      c.glow = 0.25; c.ball(0.09, '#ffd24a', [0, 0.54, 0.42]); c.glow = 0; c.ring(0.3, 0.035, '#b07ae0', [0, 0.62, 0.03], [0.15, 0, 0]);
    },
    head(c) {
      const w = '#fff7ee', f = '#6b5468', r = 0.47;
      c.at([0, 0.38, 0.06], () => {
        c.ball([0.46, 0.44, 0.47], f, [0, 0, 0], undefined, 1.5);
        for (let i = 0; i < 24; i++) { const y = 1 - (i + 0.5) / 16, a = i * 2.4, q = Math.sqrt(Math.max(0, 1 - y * y)), z = sin(a) * q; if (z > 0.35 && y < 0.62) continue; c.ball(0.18, i % 3 ? w : '#f4e8e4', [cos(a) * q * 0.45, 0.1 + y * 0.42, z * 0.44 - 0.08], undefined, 0.8); }
        c.both((s) => { c.sway = 0.2; c.ball([0.22, 0.09, 0.12], f, [0.58 * s, 0.03, 0.02], [0, 0, -0.35 * s]); c.sway = 0; });
        // Light eyes on a dark face.
        c.both((s) => c.at([0.19 * s, 0.03, 0.42], () => { if (mood !== 'calm') return strokes(c, s, 0.12, '#fff7ee'); c.ball([0.115, 0.13, 0.05], '#fff7ee'); c.ball([0.075, 0.092, 0.05], INK, [-0.01 * s, -0.01, 0.025]); c.glow = 1; c.ball(0.03, '#ffffff', [0.02, 0.035, 0.07]); c.glow = 0; }, [0, 0.36 * s, 0]));
        blush(c, r, 0.31, -0.12, '#c9788a', 0.08); c.ball([0.05, 0.032, 0.03], '#f0a0ae', [0, -0.1, 0.46]); mouth(c, -0.14, 0.455, 0.045, '#33203a');
      });
    },
  },
};

export interface Chassis { /** [x, y radius, z] of the front and rear axle. */ front: V3; rear: V3; seat: V3; build(c: Clay, color: string): void; wheel?: string }
const wheelRim: Record<BodyId, string> = { seifenkiste: '#f6d9a8', teetasse: '#ffd24a', eichel: '#e9b872', pantoffel: '#ffe6ee', wanne: '#e8eef5', hoernchen: '#ffe2ae', sardine: '#ff7f6b', komet: '#ffe98c' };
const steering = (c: Clay, y: number, z: number, col = '#5a4056') => { c.pipe([[0, y - 0.28, z + 0.32], [0, y, z]], 0.035, col, 6); c.ring(0.17, 0.035, col, [0, y, z], [0.9, 0, 0]); };
const exhaust = (c: Clay, x: number, y: number, z: number) => c.both((s) => { c.pipe([[x * s, y, z + 0.3], [x * s, y + 0.03, z]], 0.075, '#a9a4b8'); c.ball([0.055, 0.055, 0.02], '#3d3548', [x * s, y + 0.03, z - 0.07]); });
/** Bumper and floor everything sits on. */
const floor = (c: Clay, col: string, w = 0.62, l = 1.0) => { c.box(w * 1.7, 0.16, l * 2, col, [0, 0.3, 0], undefined, 0.07); };

export const CHASSIS: Record<BodyId, Chassis> = {
  seifenkiste: {
    front: [0.66, 0.27, 0.74], rear: [0.7, 0.32, -0.66], seat: [0, 0.42, -0.22],
    build(c, col) {
      const wood = (k: number): Paint => (k % 2 ? '#c98f58' : '#d9a56c');
      floor(c, '#8d5c3f', 0.5, 1.02);
      for (let i = 0; i < 4; i++) c.box(0.26, 0.09, 1.75, wood(i), [(i - 1.5) * 0.265, 0.4, 0.02], undefined, 0.03);
      c.both((s) => { c.box(0.09, 0.32, 1.35, col, [0.52 * s, 0.56, -0.15], undefined, 0.04); c.box(0.1, 0.07, 1.4, WHITE, [0.525 * s, 0.6, -0.15], undefined, 0.03); });
      c.at([0, 0.52, 0.72], () => { c.box(1.0, 0.34, 0.5, col, [0, 0.02, 0], [0.14, 0, 0], 0.13); c.at([0, 0.03, 0.265], () => { c.ball([0.2, 0.18, 0.03], WHITE); c.ball([0.075, 0.06, 0.03], '#5a4056', [0, -0.045, 0.02]); for (const [x, y] of [[-0.095, 0.01], [-0.035, 0.07], [0.035, 0.07], [0.095, 0.01]]) c.ball([0.028, 0.033, 0.025], '#5a4056', [x, y, 0.02]); }); c.both((s) => { c.ball([0.11, 0.11, 0.08], '#8d5c3f', [0.36 * s, 0.05, 0.24]); c.glow = 0.7; c.ball([0.085, 0.085, 0.06], '#fff0a8', [0.36 * s, 0.05, 0.285]); c.glow = 0; }); });
      c.box(0.95, 0.5, 0.12, '#c98f58', [0, 0.72, -0.76], [-0.15, 0, 0], 0.05); c.box(0.72, 0.3, 0.1, col, [0, 0.78, -0.69], [-0.15, 0, 0], 0.05);
      steering(c, 0.86, 0.3); exhaust(c, 0.32, 0.42, -1.02);
    },
  },
  teetasse: {
    front: [0.6, 0.25, 0.62], rear: [0.64, 0.28, -0.6], seat: [0, 0.5, -0.05],
    build(c, col) {
      // Saucer, cup, handle at the back and a tea bag that hangs out.
      c.lathe([[0, 0.26], [0.5, 0.26], [0.95, 0.36], [1.0, 0.41], [0.96, 0.43], [0.5, 0.35], [0, 0.34]], (x, _y, z) => (hypot(x, z) > 0.84 ? col : '#fdf5ea'), [0, 0, 0], undefined, 30);
      c.lathe([[0.42, 0.34], [0.52, 0.38], [0.68, 0.55], [0.76, 0.78], [0.78, 0.98], [0.75, 1.0], [0.71, 0.98], [0.68, 0.8], [0.5, 0.62], [0, 0.6]], (_x, y) => (y > 0.93 ? col : '#fdf5ea'), [0, 0, 0], undefined, 30);
      for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2 + 0.2; c.at([sin(a) * 0.735, 0.72, cos(a) * 0.735], () => { for (let k = 0; k < 5; k++) c.ball([0.05, 0.05, 0.02], col, [cos(k * 1.257) * 0.06, sin(k * 1.257) * 0.06, 0]); c.ball([0.035, 0.035, 0.03], '#ffd24a'); }, [-0.18, a, 0]); }
      c.ring(0.22, 0.065, '#fdf5ea', [0, 0.72, -0.88], [0, 0, PI / 2]); c.lathe([[0, 0.66], [0.69, 0.66]], '#c98a4a', [0, 0, 0], undefined, 24);
      c.pipe([[0.5, 1.0, 0.55], [0.56, 0.86, 0.66], [0.58, 0.68, 0.68]], 0.012, WHITE, 5); c.sway = 0.1; c.box(0.17, 0.2, 0.03, '#ffe08a', [0.58, 0.58, 0.7], [0, 0.7, 0]); c.sway = 0;
      steering(c, 1.0, 0.4, '#b0723c');
    },
  },
  eichel: {
    front: [0.58, 0.25, 0.7], rear: [0.62, 0.3, -0.58], seat: [0, 0.48, -0.18],
    build(c, col) {
      // An acorn on its side, the cap is the nose.
      floor(c, '#7a5138', 0.42, 0.95);
      c.at([0, 0.58, 0.05], () => {
        c.lathe([[0, -1.02], [0.06, -0.98], [0.3, -0.86], [0.5, -0.5], [0.56, 0], [0.54, 0.42]], (_x, y) => (y < -0.8 ? '#b87a3e' : '#d99a50'), [0, 0, 0], [PI / 2, 0, 0], 22);
        c.lathe([[0.54, 0.36], [0.68, 0.38], [0.7, 0.48], [0.6, 0.76], [0.36, 0.95], [0, 1.02]], '#8d5f3c', [0, 0, 0], [PI / 2, 0, 0], 22);
        for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++) { const a = (i + r * 0.5) / 12 * PI * 2, q = [0.68, 0.58, 0.4][r]; c.ball(0.075, r % 2 ? '#a06f48' : '#7a5138', [sin(a) * q, cos(a) * q, [0.5, 0.74, 0.91][r]], undefined, 0.6); }
        c.pipe([[0, 0, 0.98], [0.03, 0.06, 1.12], [0.02, 0.18, 1.2]], 0.055, '#7a5138');
      });
      c.ball([0.42, 0.1, 0.5], '#5e3d2c', [0, 1.05, -0.18]); c.ring(0.42, 0.06, col, [0, 1.06, -0.18]);
      c.both((s) => { c.ball([0.06, 0.18, 0.34], '#7cc46a', [0.58 * s, 0.78, -0.62], [0.5, 0.3 * s, 0.3 * s]); });
      steering(c, 1.2, 0.2);
    },
  },
  pantoffel: {
    front: [0.6, 0.26, 0.7], rear: [0.6, 0.28, -0.72], seat: [0, 0.5, -0.36],
    build(c, col) {
      c.ball([0.6, 0.13, 1.12], '#f2e2cf', [0, 0.34, 0]); c.ball([0.58, 0.1, 1.08], '#c9a07e', [0, 0.27, 0]);
      c.ball([0.6, 0.46, 0.64], (_x, y) => (y < -0.05 ? '#f2e2cf' : col), [0, 0.46, 0.48], undefined, 1.8);
      for (let i = 0; i < 17; i++) { const a = -PI * 0.12 + (i / 16) * PI * 1.24; c.ball(0.105, i % 2 ? '#fffaf2' : '#f4e6e0', [cos(a) * 0.55, 0.48 + sin(a) * 0.36, 0.1], undefined, 0.7); }
      // Bunny face on the toe.
      c.both((s) => { c.sway = 0.25; c.ball([0.1, 0.3, 0.06], '#fffaf2', [0.2 * s, 1.02, 0.5], [-0.5, 0, -0.25 * s]); c.ball([0.055, 0.2, 0.03], '#ffb3c4', [0.2 * s, 1.02, 0.545], [-0.5, 0, -0.25 * s]); c.sway = 0; c.ball(0.06, INK, [0.2 * s, 0.66, 0.98]); });
      c.ball([0.16, 0.12, 0.1], '#fffaf2', [0, 0.55, 1.06]); c.ball(0.05, '#ff8fa6', [0, 0.6, 1.15]);
      c.both((s) => c.ball([0.11, 0.17, 0.62], col, [0.5 * s, 0.5, -0.5])); c.ball([0.5, 0.24, 0.12], col, [0, 0.52, -1.0]);
      steering(c, 1.02, 0.16);
    },
  },
  wanne: {
    front: [0.68, 0.26, 0.74], rear: [0.7, 0.32, -0.68], seat: [0, 0.5, -0.24],
    build(c, col) {
      const w = '#fbfdff';
      c.at([0, 0, 0], () => c.lathe([[0.4, 0.28], [0.58, 0.32], [0.68, 0.55], [0.72, 0.84], [0.8, 0.88], [0.8, 0.94], [0.72, 0.95], [0.66, 0.9], [0.62, 0.7], [0, 0.66]], (_x, y) => (y > 0.83 ? w : y < 0.5 ? mix(col) : col), [0, 0, 0], undefined, 30), [0, 0, 0], [0.94, 1, 1.42]);
      const foam: [number, number, number, number][] = [[0.3, 0.8, 0.5, 0.2], [0, 0.82, 0.66, 0.24], [-0.32, 0.8, 0.45, 0.2], [0.42, 0.8, 0.1, 0.17], [-0.45, 0.8, 0, 0.17], [0.15, 0.95, 0.72, 0.14], [-0.4, 0.8, -0.5, 0.16], [0.38, 0.8, -0.55, 0.17], [0.05, 0.8, -0.82, 0.18]];
      for (const [x, y, z, r] of foam) c.ball(r, '#eefbff', [x, y, z]);
      // Tap at the front, gold like the feet.
      c.pipe([[0, 0.85, 1.05], [0, 1.2, 1.05], [0, 1.28, 0.95], [0, 1.2, 0.84]], 0.06, '#f0c24c'); c.both((s) => { c.box(0.18, 0.07, 0.07, '#f0c24c', [0.13 * s, 1.02, 1.05]); c.ball(0.06, s > 0 ? '#e8574e' : '#5aa7e8', [0.24 * s, 1.02, 1.05]); });
      // Rubber duck on the rim.
      c.at([0.5, 0.98, 0.62], () => { c.ball([0.13, 0.1, 0.16], '#ffd84f', [0, 0.07, 0]); c.ball(0.09, '#ffd84f', [0, 0.22, 0.07]); c.ball([0.05, 0.02, 0.05], '#ff9a3d', [0, 0.2, 0.17]); c.both((s) => c.ball(0.018, INK, [0.045 * s, 0.24, 0.145])); }, [0, 0.5, 0]);
      steering(c, 1.08, 0.3, '#f0c24c'); exhaust(c, 0.3, 0.42, -1.1);
    },
  },
  hoernchen: {
    front: [0.62, 0.26, 0.66], rear: [0.62, 0.3, -0.62], seat: [0, 0.56, -0.12],
    build(c, col) {
      floor(c, '#a8683a', 0.44, 0.8);
      const N = 9;
      for (let i = 0; i < N; i++) { const t = i / (N - 1) - 0.5, a = t * 2.5, R = 0.95, r = 0.46 * (1 - Math.abs(t) * 1.25) + 0.1, x = sin(a) * R, z = cos(a) * R - 0.35; c.ball([r * 0.78, r, r * 1.05], i % 2 ? '#e0a050' : '#eab566', [x, 0.42 + r * 0.42, z], [0, a + PI / 2, 0]); c.ball([r * 0.4, r * 0.62, r * 0.9], '#c67f38', [sin(a + 0.13) * R, 0.42 + r * 0.36, cos(a + 0.13) * R - 0.35], [0, a + PI / 2, 0]); }
      c.box(0.98, 0.3, 0.9, '#eab566', [0, 0.52, -0.38], undefined, 0.14); c.box(0.8, 0.55, 0.16, col, [0, 0.86, -0.78], [-0.2, 0, 0], 0.08);
      for (let i = 0; i < 9; i++) c.ball([0.05, 0.02, 0.03], '#fff6dc', [sin(i * 2.1) * 0.35, 0.985 - Math.abs(sin(i * 2.1)) * 0.06, 0.5 + cos(i * 3.7) * 0.14], [0, i, 0]);
      steering(c, 1.06, 0.26);
    },
  },
  sardine: {
    front: [0.66, 0.25, 0.7], rear: [0.68, 0.29, -0.66], seat: [0, 0.44, -0.2],
    build(c, col) {
      const m = '#c9d6e2', d = '#93a5b8';
      c.box(1.18, 0.42, 1.95, (_x, y) => (y > 0.13 || y < -0.13 ? d : col), [0, 0.5, 0], undefined, 0.19); c.box(1.24, 0.07, 2.02, m, [0, 0.7, 0], undefined, 0.034);
      c.box(0.98, 0.03, 1.7, '#e8c65a', [0, 0.73, 0], undefined, 0.012);
      c.both((s) => { c.at([0.585 * s, 0.5, 0.1], () => { c.ball([0.02, 0.1, 0.24], WHITE); c.at([0, 0, -0.26], () => c.ball([0.02, 0.1, 0.07], WHITE)); c.ball(0.025, INK, [0.012 * s, 0.03, 0.14]); }); });
      // The lid rolls up at the back, sardines look out in front.
      c.tube(0.17, 0.17, 1.1, m, [-0.55, 0.88, -0.95], [0, 0, -PI / 2], 16); c.ring(0.1, 0.03, d, [0.6, 0.88, -0.95], [0, 0, PI / 2]);
      for (const [x, y, r] of [[-0.3, 0.8, 0.25], [0, 0.83, 0], [0.3, 0.79, -0.2]] as const) c.at([x, y, 0.62], () => { c.ball([0.11, 0.1, 0.32], '#7fb2cf'); c.ball([0.09, 0.06, 0.28], '#dfeef5', [0, -0.05, 0.02]); c.both((s) => { c.ball(0.032, WHITE, [0.075 * s, 0.045, 0.2]); c.ball(0.018, INK, [0.092 * s, 0.05, 0.215]); }); }, [-0.2, r, 0]);
      steering(c, 1.02, 0.24); exhaust(c, 0.35, 0.42, -1.08);
    },
  },
  komet: {
    front: [0.64, 0.25, 0.66], rear: [0.68, 0.3, -0.64], seat: [0, 0.5, -0.16],
    build(c, col) {
      c.glow = 0.18; c.at([0, 0.52, 0.12], () => c.cookie(starOutline(5, 1.12, 0.66), 0.34, '#ffdc5e'), [-PI / 2, 0, 0]);
      c.ball([0.62, 0.34, 0.66], '#ffe98c', [0, 0.6, 0.08]); c.glow = 0;
      c.ring(0.5, 0.075, col, [0, 0.8, -0.1]); c.ball([0.46, 0.06, 0.46], '#6a4a9a', [0, 0.82, -0.1]);
      c.both((s) => { c.ball([0.065, 0.085, 0.05], INK, [0.2 * s, 0.68, 0.7], [-0.3, 0.2 * s, 0]); c.ball([0.09, 0.05, 0.03], '#ff9f80', [0.36 * s, 0.6, 0.64], [0, 0.45 * s, 0]); }); mouth(c, 0.62, 0.75, 0.05);
      c.glow = 0.5; c.both((s) => { c.sway = 0.3; c.pipe([[0.34 * s, 0.55, -0.7], [0.42 * s, 0.6, -1.05], [0.36 * s, 0.66, -1.36]], (t) => 0.15 * (1 - t * 0.8), s > 0 ? '#ff8fc0' : '#7fd0ff'); }); c.pipe([[0, 0.6, -0.75], [0, 0.68, -1.15], [0, 0.78, -1.55]], (t) => 0.18 * (1 - t * 0.85), '#b89bff'); c.sway = 0; c.glow = 0;
      steering(c, 1.06, 0.26, '#6a4a9a');
    },
  },
};
function mix(col: string) { const n = parseInt(col.slice(1), 16), f = (v: number) => Math.round(v * 0.82); return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, '0')).join(''); }

export function buildBody(id: RacerId, detail = 1) { const c = new Clay(); c.detail = detail; FIGURES[id].body(c); return c.ground(0, 0.6, 0.35).build(); }
export function buildHead(id: RacerId, detail = 1, look: Mood = 'calm', noHat = false) { const c = new Clay(); c.detail = detail; mood = look; bare = noHat; FIGURES[id].head(c); mood = 'calm'; bare = false; return c.ground(-0.15, 0.5, 0.18).build(); }
export function buildChassis(id: BodyId, racer: RacerId, detail = 1) { const c = new Clay(); c.detail = detail; CHASSIS[id].build(c, RACERS[racer].color); return c.ground(0.15, 0.8, 0.38).build(); }
/** Radius 1, lies on the x axis; scaled per axle. */
export function buildWheel(id: BodyId, detail = 1) {
  const c = new Clay(), rim = wheelRim[id];
  c.detail = detail;
  c.at([0, 0, 0], () => {
    c.lathe([[0.55, -0.42], [0.86, -0.42], [1, -0.26], [1, 0.26], [0.86, 0.42], [0.55, 0.42]], '#4b3f58', [0, 0, 0], undefined, Math.round(18 * detail));
    c.both((s) => { c.ball([0.6, 0.14, 0.6], rim, [0, 0.33 * s, 0]); c.ball([0.2, 0.12, 0.2], '#7a5a70', [0, 0.43 * s, 0]); for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; c.ball([0.09, 0.05, 0.09], '#a8839a', [cos(a) * 0.38, 0.44 * s, sin(a) * 0.38], undefined, 0.6); } });
  }, [0, 0, PI / 2]);
  return c.build();
}
