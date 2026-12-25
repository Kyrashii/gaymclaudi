import { rgb, type Renderer, type Rgb } from '@kit';

export const INK = rgb('#3a2546'), CREAM = rgb('#fff3df'), GOLD = rgb('#ffd66a'), MINT = rgb('#d8f5c0'), LEAF = rgb('#3f8f4a');
/** Rounded box in whole pixels. */
export function box(r: Renderer, x: number, y: number, w: number, h: number, fill: Rgb, line: Rgb = INK, alpha = 1) {
  x = Math.round(x); y = Math.round(y);
  r.rectAt(x + 2, y - 1, w - 4, h + 2, line, alpha); r.rectAt(x - 1, y + 2, w + 2, h - 4, line, alpha); r.rectAt(x, y, w, h, line, alpha);
  r.rectAt(x + 1, y, w - 2, h, fill, alpha); r.rectAt(x, y + 1, w, h - 2, fill, alpha);
}
/** Speech bubble with its tail at x, y. */
export function bubble(r: Renderer, x: number, y: number, w: number, h: number, fill: Rgb, tail = 0) {
  const x0 = Math.round(x - w / 2 + tail), y0 = Math.round(y - h - 4);
  box(r, x0, y0, w, h, fill);
  for (let i = 0; i < 4; i++) { r.rectAt(Math.round(x) - 4 + i, y0 + h + i, 8 - i * 2, 1, INK); if (i < 3) r.rectAt(Math.round(x) - 3 + i, y0 + h + i, 6 - i * 2, 1, fill); }
}
export function badge(r: Renderer, x: number, y: number, text: string, fill: Rgb, ink: Rgb = INK) {
  const w = Math.max(11, r.measure(text) + 6);
  box(r, x - w / 2, y - 6, w, 12, fill);
  r.text(text, Math.round(x) + 0.5, y, { color: ink, shadow: null, screen: true });
}
