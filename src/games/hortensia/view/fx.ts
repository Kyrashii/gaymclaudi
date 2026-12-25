import { TAU, clamp, ease, lerp, rgb, type Renderer, type Rgb } from '@kit';

interface Bit { x: number; y: number; vx: number; vy: number; g: number; t: number; life: number; c: Rgb; size: number; drag: number }
interface Flyer { sheet: string; x0: number; y0: number; x1: number; y1: number; t: number; time: number; bend: number; done?: () => void }
interface Word { s: string; x: number; y: number; t: number; time: number; c: Rgb; scale: number }
interface Wave { x: number; y: number; r: number; t: number; time: number; c: Rgb }

export const FIRE = ['#fff3c0', '#ffd66a', '#ffab4a', '#ff7d4a', '#e8558a'].map(rgb);
export const PARTY = ['#ffd66a', '#ff8fb0', '#8fd8ff', '#a8e88a', '#c8a0ff'].map(rgb);
const CREAM = rgb('#fff6e0');

/** Everything that flies through the air: crumbs, sparks, coins, words. Screen coordinates. */
export class Fx {
  private bits: Bit[] = []; private flyers: Flyer[] = []; private words: Word[] = []; private waves: Wave[] = [];
  constructor(private look: (sheet: string, t: number) => number) {}
  clear() { this.bits = []; this.flyers.forEach((f) => f.done?.()); this.flyers = []; this.words = []; this.waves = []; }

  burst(x: number, y: number, n: number, colors: Rgb[], speed = 60, o: { g?: number; life?: number; size?: number; up?: number } = {}) {
    if (this.bits.length > 900) return;
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = speed * (0.35 + Math.random() * 0.8); this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up ?? 20), g: o.g ?? 120, t: 0, life: (o.life ?? 0.6) * (0.6 + Math.random() * 0.6), c: colors[Math.floor(Math.random() * colors.length)], size: o.size ?? (Math.random() < 0.4 ? 2 : 1), drag: 2.2 }); }
  }
  /** A stream of fire from the dragon's mouth to a spot. */
  breath(x0: number, y0: number, x1: number, y1: number) {
    for (let i = 0; i < 34; i++) { const t = 0.28 + Math.random() * 0.22, k = 0.8 + Math.random() * 0.3; this.bits.push({ x: x0 - (i / 34) * (x1 - x0) * 0.12, y: y0 - (i / 34) * (y1 - y0) * 0.12, vx: ((x1 - x0) / t) * k + (Math.random() - 0.5) * 26, vy: ((y1 - y0) / t) * k + (Math.random() - 0.5) * 26, g: 0, t: -i * 0.006, life: t, c: FIRE[Math.floor(Math.random() * 4)], size: Math.random() < 0.5 ? 3 : 2, drag: 0 }); }
  }
  ember(x: number, y: number, c: Rgb, v = 14) { if (this.bits.length < 900) this.bits.push({ x, y, vx: (Math.random() - 0.5) * 10, vy: -v, g: -6, t: 0, life: 0.7 + Math.random() * 0.6, c, size: 1, drag: 0.4 }); }
  fly(sheet: string, x0: number, y0: number, x1: number, y1: number, o: { time?: number; wait?: number; bend?: number; done?: () => void } = {}) { this.flyers.push({ sheet, x0, y0, x1, y1, t: -(o.wait ?? 0), time: o.time ?? 0.5, bend: o.bend ?? 30, done: o.done }); }
  say(s: string, x: number, y: number, c: Rgb = CREAM, o: { time?: number; scale?: number; wait?: number } = {}) { this.words.push({ s, x, y, t: -(o.wait ?? 0), time: o.time ?? 0.9, c, scale: o.scale ?? 1 }); }
  wave(x: number, y: number, r: number, c: Rgb, time = 0.4, wait = 0) { this.waves.push({ x, y, r, t: -wait, time, c }); }

  update(dt: number) {
    for (const b of this.bits) { if ((b.t += dt) < 0) continue; const k = Math.exp(-b.drag * dt); b.vx *= k; b.vy = b.vy * k + b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
    this.bits = this.bits.filter((b) => b.t < b.life);
    for (const f of this.flyers) if ((f.t += dt) >= f.time) f.done?.();
    this.flyers = this.flyers.filter((f) => f.t < f.time);
    for (const w of this.words) w.t += dt;
    this.words = this.words.filter((w) => w.t < w.time);
    for (const w of this.waves) w.t += dt;
    this.waves = this.waves.filter((w) => w.t < w.time);
  }
  draw(r: Renderer, time: number) {
    for (const w of this.waves) if (w.t > 0) { const k = ease.out(w.t / w.time); r.ring(w.x, w.y, w.r * k, w.r * k, w.c, 1 - k, 2 + 3 * (1 - k)); }
    for (const b of this.bits) if (b.t >= 0) { const k = b.t / b.life, s = b.size > 1 && k > 0.6 ? b.size - 1 : b.size; r.rectAt(Math.round(b.x - s / 2), Math.round(b.y - s / 2), s, s, b.c, k > 0.85 ? 0.5 : 1); }
    for (const f of this.flyers) if (f.t >= 0) { const k = ease.inOut(f.t / f.time); r.spriteAt(this.look(f.sheet, time), lerp(f.x0, f.x1, k), lerp(f.y0, f.y1, k) - Math.sin(k * Math.PI) * f.bend, { sx: 1 - k * 0.25, sy: 1 - k * 0.25 }); }
    for (const w of this.words) if (w.t >= 0) { const k = w.t / w.time, s = w.scale; r.text(w.s, clamp(w.x, r.measure(w.s) * s * 0.5 + 3, r.width - r.measure(w.s) * s * 0.5 - 3), w.y - ease.out(k) * 16, { color: w.c, scale: s, alpha: k > 0.75 ? (1 - k) * 4 : 1, screen: true }); }
  }
}
