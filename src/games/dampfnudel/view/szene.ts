import { clamp, hash2, type Atlas, type GameContext, type Renderer, type Rgb, type Viewport } from '@kit';
import type { Stand } from '../progress';
import type { SfxName } from '../sound';
import type { Welt } from '../sim/welten';
import { TH, TW, type Lackierer, type Lage } from './bahn';
import type { Fx } from './fx';
import type { Gleise } from './gleise';

/** What every screen needs to draw and to be heard. */
export interface Buehne { r: Renderer; atlas: Atlas; view: Viewport; fx: Fx; gleise: Gleise; lack: Lackierer; sound(n: SfxName, semi?: number): void; haptic: GameContext['haptic']; stand(): Stand; toast(t: string): void }
/** Things that stand up are collected and drawn from back to front. */
export class Reihe {
  private list: { y: number; f: () => void }[] = [];
  add(y: number, f: () => void) { this.list.push({ y, f }); }
  draw() { this.list.sort((a, b) => a.y - b.y).forEach((x) => x.f()); this.list = []; }
}
/** Menus grow on tablets and desktops, which sit further away. */
export const zoom = (v: Viewport) => clamp((Math.min(v.width, v.height) * v.css) / 430, 1, 1.6);
export const breit = (v: Viewport) => v.width > v.height * 1.15;
/** Middle of the free space between the bars, for a board of w x h cells. */
export function platz(v: Viewport, w: number, h: number, top: number, bottom: number, side = 0): Lage {
  const wide = breit(v), flip = wide && h > w, bw = (flip ? h : w) * TW, bh = (flip ? w : h) * TH, k = zoom(v) / v.css;
  const l = v.safe.left + (wide ? side * k : 0), r = v.width - v.safe.right - (wide ? side * k : 0), t = v.safe.top + (wide ? 0 : top * k), b = v.height - v.safe.bottom - (wide ? 0 : bottom * k);
  return { x: Math.round((l + r - bw) / 2), y: Math.round(Math.max(t, (t + b - bh) / 2) + (wide ? 2 : 0)), w: flip ? h : w, h: flip ? w : h, flip };
}
/** Something to say, in a bubble whose tip points at (x, y). */
export function blase({ r, view }: Buehne, text: string, x: number, y: number, t: number) {
  const w = r.measure(text) + 11, k = Math.min(1, t * 7), X = Math.max(r.camX + w / 2 + 3, Math.min(r.camX + view.width - w / 2 - 3, x)), Y = y - 13 + (1 - k) * 5, ink: Rgb = [0.23, 0.15, 0.28], paper: Rgb = [1, 0.97, 0.9];
  r.onTop(() => {
    r.rect(X, Y, w, 15, ink); r.rect(X, Y, w + 2, 13, ink); r.rect(x, Y + 9, 5, 4, ink); r.rect(X, Y, w, 13, paper); r.rect(X, Y, w - 2, 13, paper); r.rect(x, Y + 7.5, 3, 4, paper);
    r.text(text, X, Y, { color: ink, shadow: null });
  });
}
/** Trees and rocks around a clearing, always the same for the same seed. */
export function umland(W: number, H: number, l: Lage, w: Welt, seed: number, dicht = 0.62): { x: number; y: number; name: string }[] {
  const out: { x: number; y: number; name: string }[] = [];
  for (let j = -2 - Math.ceil(l.y / 20); j < H / 20 + 2; j++) for (let i = -2; i < W / 24 + 2; i++) {
    const x = i * 24 + ((j & 1) * 12) + (hash2(i, j, seed) - 0.5) * 10, y = l.y + j * 20 + (hash2(i, j, seed + 1) - 0.5) * 8;
    // Nothing may hide a cell: more room below, because things are tall.
    if (x > l.x - 15 && x < l.x + l.w * TW + 15 && y > l.y - 7 && y < l.y + l.h * TH + 33) continue;
    const near = x > l.x - 40 && x < l.x + l.w * TW + 40 && y > l.y - 40 && y < l.y + l.h * TH + 60;
    if (hash2(i, j, seed + 2) > (w.kind === 'wasser' ? 0.05 : w.kind === 'himmel' ? 0.16 : near ? dicht + 0.16 : dicht)) continue;
    out.push({ x, y, name: w.far[Math.floor(hash2(i, j, seed + 3) * w.far.length)] });
  }
  return out.sort((a, b) => a.y - b.y);
}
