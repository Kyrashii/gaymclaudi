import { TAU } from '@kit/math';
import type { Rgb } from '@kit';
import type { Armor } from '../sim/data';
import { R } from '../sim/physics';
import type { Theme } from './theme';

/** Small pictures made at load or, for the balls, every frame. Each comes with normals for the lights. */
export interface Strip { color: ImageData; normal: ImageData; w: number; h: number; n: number }
type C3 = [number, number, number];
export const hex = (h: string): C3 => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a: C3, b: C3, t: number): C3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const DARK: C3 = [36, 22, 52];

type Px = { c: C3; nx?: number; ny?: number; glow?: number; a?: number } | null;
function strip(n: number, w: number, h: number, f: (i: number, x: number, y: number) => Px): Strip {
  const color = new ImageData(w * n, h), normal = new ImageData(w * n, h);
  for (let i = 0; i < n; i++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = f(i, x, y); if (p) set(color, normal, i * w + x, y, p); }
  return { color, normal, w, h, n };
}
function set(color: ImageData, normal: ImageData, x: number, y: number, p: NonNullable<Px>) {
  const o = (y * color.width + x) * 4, c = color.data, m = normal.data;
  c[o] = p.c[0]; c[o + 1] = p.c[1]; c[o + 2] = p.c[2]; c[o + 3] = (p.a ?? 1) * 255;
  m[o] = ((p.nx ?? 0) * 0.5 + 0.5) * 255; m[o + 1] = ((p.ny ?? 0.6) * 0.5 + 0.5) * 255; m[o + 2] = (p.glow ?? 0) * 255; m[o + 3] = 255;
}

/* ------------------------------------------------ flippers */
export const PADDLES = 24, PAD = 74, PAD_C = 37;
/** All positions of the left and then the right flipper, from resting to raised. */
export function paddles(th: Theme, rest: number, up: number, len: number, r0: number, r1: number): Strip {
  const [rim, body, bolt] = th.paddle.map(hex);
  return strip(PADDLES * 2, PAD, PAD, (i, x, y) => {
    const side = i < PADDLES ? 1 : -1, a = rest + ((up - rest) * (i % PADDLES)) / (PADDLES - 1), c = Math.cos(a), s = Math.sin(a);
    const d = (X: number, Y: number) => { const px = (X - PAD_C + 0.5) * side, py = Y - PAD_C + 0.5, u = px * c + py * s, v = -px * s + py * c, t = Math.max(0, Math.min(1, u / len)); return { d: Math.hypot(u - t * len, v) - (r0 + (r1 - r0) * t), u, v }; };
    const q = d(x, y);
    if (q.d > 0.9) { const f = d(x, y - 3); if (f.d <= 0.6) return { c: mix(bolt, DARK, 0.45), ny: -0.7 }; const sh = d(x - 2, y - 6); return sh.d <= 0 ? { c: DARK, a: 0.3 } : null; }
    if (q.d > 0) return { c: mix(bolt, DARK, 0.5) };
    if (Math.hypot(q.u, q.v) < 2) return { c: Math.hypot(q.u + 0.6, q.v + 0.8) < 1.1 ? hex(th.wire[0]) : hex(th.wire[2]) };
    const lit = q.v < 0;
    if (q.d > -1.6) return { c: lit ? mix(rim, [255, 255, 255], 0.22) : rim, ny: lit ? 0.7 : -0.1 };
    return { c: Math.abs(q.v) < 0.7 && q.u > 5 && q.u < len - 3 ? mix(body, rim, 0.45) : lit ? body : mix(body, bolt, 0.18), ny: lit ? 0.7 : 0.3 };
  });
}

/* ------------------------------------------------ lamps in the floor */
export const GLYPH = 20;
/** 16 arrows by heading, then disc, star, ring, shield and bolt. All white, tinted when drawn. */
export const GLYPHS = { disc: 16, star: 17, ring: 18, shield: 19, spring: 20 } as const;
export function glyphs(): Strip {
  const W3: C3 = [255, 255, 255], half: C3 = [150, 140, 170];
  return strip(21, GLYPH, GLYPH, (i, X, Y) => {
    const x = X - GLYPH / 2 + 0.5, y = Y - GLYPH / 2 + 0.5, r = Math.hypot(x, y);
    let d: number;
    if (i < 16) { const a = (i / 16) * TAU, u = x * Math.cos(a) + y * Math.sin(a), v = Math.abs(-x * Math.sin(a) + y * Math.cos(a)); d = u > 0 ? (v + u * 0.95 - 7.2) * 0.72 : Math.max(v - 2.8, -u - 7); if (u > 0 && u < 0.8) d = Math.min(d, v - 7); }
    else if (i === GLYPHS.disc) d = r - 4.2;
    else if (i === GLYPHS.star) { const a = Math.atan2(x, -y), k = ((a / TAU) * 5 + 10) % 1, w = Math.abs(k - 0.5) * 2; d = r - (3.2 + 4.4 * w ** 1.4); }
    else if (i === GLYPHS.ring) d = Math.abs(r - 7.5) - 1;
    else if (i === GLYPHS.shield) d = y < 0 ? Math.max(Math.abs(x) - 5.5, -y - 6.5) : (Math.abs(x) / 5.5) ** 2 * 7 + y - 7.5;
    else d = Math.max(Math.abs(x) - 4.5, Math.abs(y) - 7, Math.abs(((y + 40) % 4) - 2 - x * 0.2) - 1.1);
    return d > 0.6 ? null : { c: d > -0.9 && i !== GLYPHS.ring && i !== GLYPHS.spring ? half : W3 };
  });
}

/* ------------------------------------------------ cog wheels */
export const COG_FRAMES = 10;
export function cog(r: number, th: Theme): Strip {
  const s = Math.ceil(r) * 2 + 14, teeth = Math.round(r / 2.2) + 2, [hi, mid, lo] = th.wire.map(hex);
  return strip(COG_FRAMES, s, s, (i, X, Y) => {
    const f = (x0: number, y0: number) => {
      const x = x0 - s / 2 + 0.5, y = y0 - s / 2 + 0.5, q = Math.hypot(x, y), a = (Math.atan2(y, x) / TAU) * teeth + i / COG_FRAMES, k = Math.abs((((a % 1) + 1) % 1) - 0.5) * 2;
      const spoke = Math.abs((((Math.atan2(y, x) / TAU) * 5 + (i / COG_FRAMES) * (5 / teeth) + 10) % 1) - 0.5) * q;
      return { d: q - (r - 1.8 + (k > 0.45 ? 2.8 : 0)), q, spoke, x, y };
    };
    const p = f(X, Y);
    if (p.d > 0) { if (f(X, Y - 3).d <= 0) return { c: mix(lo, DARK, 0.4), ny: -0.7 }; return f(X - 2, Y - 7).d <= 0 ? { c: DARK, a: 0.3 } : null; }
    if (p.q < r * 0.18) return { c: p.y < 0 ? hi : lo };
    const window = r > 13 && p.q > r * 0.34 && p.q < r * 0.66 && p.spoke > r * 0.07;
    if (window) return { c: mix(lo, DARK, 0.55) };
    if (p.d > -1.2) return { c: p.y + p.x < 0 ? hi : lo, nx: p.x / p.q, ny: -p.y / p.q };
    return { c: p.q > r * 0.66 && p.q < r * 0.74 ? lo : p.y + p.x < -r * 0.2 ? mix(mid, hi, 0.45) : mid, nx: (p.x / p.q) * 0.3, ny: 0.6 };
  });
}

/* ------------------------------------------------ mirrors and whirls */
export const SWIRL = 24, SWIRLS = 12;
export function swirl(dark: string, bright: string): Strip {
  const a0 = hex(dark), b0 = hex(bright);
  return strip(SWIRLS, SWIRL, SWIRL, (i, X, Y) => {
    const x = X - SWIRL / 2 + 0.5, y = Y - SWIRL / 2 + 0.5, r = Math.hypot(x, y); if (r > 10) return null;
    const v = Math.sin(Math.atan2(y, x) * 3 + r * 0.75 - (i / SWIRLS) * TAU);
    return { c: r > 8.8 ? b0 : mix(a0, b0, v > 0.55 ? 0.9 : v > 0 ? 0.45 : 0.1), glow: r > 8.8 ? 0.7 : 0.55 };
  });
}

/* ------------------------------------------------ the knight himself */
export const BALL = 16;
/**
 * A rolled-up woodlouse in armour. The shell is painted on a real sphere that turns with the ball, so bands,
 * trim and the little face roll by exactly as fast as the ball moves; the shine stays where the light is.
 */
export class Shell {
  color = new ImageData(BALL, BALL); normal = new ImageData(BALL, BALL);
  private m = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  private paint: { base: C3; band: C3; trim: C3 };
  constructor(colors: Armor['colors'], turn = 0) { this.paint = { base: hex(colors[0]), band: hex(colors[1]), trim: hex(colors[2]) }; this.rotate(0.55, 0.2, turn); }

  roll(dx: number, dy: number, spin: number) { this.rotate(-dy / R, dx / R, spin); }
  private rotate(x: number, y: number, z: number) {
    const a = Math.hypot(x, y, z); if (a < 1e-5) return;
    const c = Math.cos(a), s = Math.sin(a), t = 1 - c, u = x / a, v = y / a, w = z / a, m = this.m;
    const r = [t * u * u + c, t * u * v - s * w, t * u * w + s * v, t * u * v + s * w, t * v * v + c, t * v * w - s * u, t * u * w - s * v, t * v * w + s * u, t * w * w + c];
    this.m = [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => r[i * 3] * m[j] + r[i * 3 + 1] * m[3 + j] + r[i * 3 + 2] * m[6 + j]));
  }
  draw() {
    const { base, band, trim } = this.paint, m = this.m, rad = 6.2;
    for (let Y = 0; Y < BALL; Y++) for (let X = 0; X < BALL; X++) {
      const x = (X - 7.5) / rad, y = (Y - 7.5) / rad, r = x * x + y * y, o = (Y * BALL + X) * 4;
      if (r > 1.36) { this.color.data[o + 3] = 0; continue; }
      if (r > 0.98) { set(this.color, this.normal, X, Y, { c: mix(mix(base, DARK, 0.72), DARK, 0.2), nx: x * 0.6, ny: -y * 0.6 }); continue; }
      const z = Math.sqrt(1 - r);
      // Into the shell's own frame: p runs along the axis it curls around.
      const p = m[0] * x + m[3] * y + m[6] * z, q = m[1] * x + m[4] * y + m[7] * z, s = m[2] * x + m[5] * y + m[8] * z;
      const a = (Math.atan2(s, q) / TAU + 1) % 1, plate = (a * 8) % 1;
      let c: C3 = base, glow = 0;
      if (Math.abs(p) > 0.86) c = trim;
      else if (Math.abs(p) > 0.7) c = band;
      else if (a < 0.125) { c = [255, 226, 190]; if (Math.abs(Math.abs(p) - 0.3) < 0.15 && a > 0.03 && a < 0.1) c = [46, 28, 60]; else if (Math.abs(p) > 0.48) c = [250, 160, 150]; }
      else if (plate < 0.2) c = mix(base, DARK, 0.45);
      else if (plate < 0.42) c = band;
      const l = -0.45 * x - 0.62 * y + 0.64 * z, h = Math.max(0, l) ** 14;
      c = mix(c, DARK, Math.max(0, 0.46 - l * 0.6)); if (h > 0.55) c = mix(c, [255, 255, 255], h > 0.82 ? 0.95 : 0.45);
      set(this.color, this.normal, X, Y, { c, nx: x, ny: -y, glow });
    }
  }
}
export const SIBLING: Armor['colors'][] = [['#e58fb0', '#ffd5e2', '#8d62c9'], ['#7fc4a0', '#d8f5d0', '#e0a040']];
export type { Rgb };
