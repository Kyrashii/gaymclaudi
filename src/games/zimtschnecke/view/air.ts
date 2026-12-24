/** What drifts through the sky: every place has its own, and the weather comes on top. */
import { TAU, clamp, hash2, rgb, type Renderer, type Rgb } from '@kit';
import type { EventId, PlaceId } from '../sim/data';

export interface Air { r: Renderer; W: number; H: number; time: number; dusk: number; put(name: string, x: number, y: number, o?: { sx?: number; sy?: number; alpha?: number; flip?: boolean }): void }
const { sin, cos, floor, abs } = Math, wrap = (v: number, n: number) => ((v % n) + n) % n;
const c = (hex: string) => rgb(hex);
const LEAF = ['#8fcf6a', '#f0b04a', '#d97a45'].map(c), PETAL = ['#ffb3cb', '#ffd3e0', '#ff9dbd'].map(c), BULB = ['#ffb45a', '#ff8f6b', '#ffd35e'].map(c), WHITE = c('#ffffff'), BUG = c('#f4ffa0'), RAIN = c('#cfe6ff'), STAR = c('#fff6c8');

/** Behind the café. */
export function air(a: Air, place: PlaceId, event: EventId, feast = false) {
  const { r, W, H, time: t, dusk } = a;
  const flakes = (n: number, colors: Rgb[], speed: number, sway: number, w: number, h: number) => { for (let i = 0; i < n; i++) { const y = wrap(hash2(i, 1) * H + t * speed * (0.7 + hash2(i, 4) * 0.6), H), x = wrap(hash2(i, 2) * W + sin(t * 1.3 + i * 2) * sway + t * speed * 0.4, W), turn = sin(t * 3 + i) > 0; r.rectAt(floor(x), floor(y), turn ? w : h, turn ? h : w, colors[i % colors.length], 0.95); } };
  if (event === 'regen') return;
  if (place === 'wald') { flakes(7, LEAF, 11, 10, 3, 2); if (dusk > 0.2) for (let i = 0; i < 12; i++) { const x = wrap(hash2(i, 7) * W + sin(t * 0.7 + i) * 14, W), y = H * (0.45 + hash2(i, 8) * 0.5) + cos(t * 0.9 + i * 2) * 8, k = clamp(sin(t * 2 + i * 1.9)) * dusk; r.disc(x, y, 3, 3, BUG, k * 0.25); r.rectAt(floor(x), floor(y), 1, 1, BUG, k); } }
  if (place === 'bucht') for (let i = 0; i < 3; i++) { const x = wrap(hash2(i, 3) * W + t * (9 + i * 3), W + 60) - 30; a.put('moewe', x, 58 + i * 21 + sin(t * 0.8 + i * 2) * 7, { sx: 1 - i * 0.15, sy: 1 - i * 0.15, alpha: 1 - dusk * 0.3 }); }
  if (place === 'stadt') for (let i = 0; i < 9; i++) { const y = H - wrap(hash2(i, 1) * H + t * (4 + hash2(i, 6) * 4), H + 20), x = wrap(hash2(i, 2) * W + sin(t * 0.5 + i) * 8, W), q = 0.75 + sin(t * 4 + i) * 0.12, col = BULB[i % 3]; r.disc(x, y, 7, 8, col, 0.16 * q); r.rectAt(floor(x) - 2, floor(y) - 3, 4, 5, col, q); r.rectAt(floor(x) - 1, floor(y) + 2, 2, 1, STAR, q); }
  if (place === 'berg') flakes(34, [WHITE], 15, 9, 2, 2);
  if (place === 'sterne') { for (let m = 0; m < (feast ? 6 : 1); m++) { const u = t + m * 0.71, k = wrap(u, 4.2) / 0.7, n = floor(u / 4.2) + m * 17, x0 = W * (0.2 + hash2(n, 1) * 0.7), y0 = 20 + hash2(n, 2) * H * 0.3; if (k < 1) for (let i = 0; i < 14; i++) r.rectAt(floor(x0 - k * 90 + i * 3), floor(y0 + k * 42 - i * 1.4), 2, 1, STAR, (1 - i / 14) * (1 - k)); } for (let i = 0; i < 8; i++) { const q = abs(sin(t * 1.4 + i * 1.3)); a.put('funkel', hash2(i, 5) * W, 30 + hash2(i, 6) * H * 0.6, { sx: 0.25 + q * 0.3, sy: 0.25 + q * 0.3, alpha: q }); } }
  if (place === 'blueten') { flakes(18, PETAL, 13, 14, 3, 2); for (let i = 0; i < 3; i++) { const x = wrap(hash2(i, 3) * W + t * 7 + sin(t * 1.1 + i * 2) * 22, W + 30) - 15; a.put(`falter-${i}`, x, H * (0.4 + i * 0.16) + sin(t * 1.9 + i * 3) * 12, { alpha: 1 - dusk * 0.6 }); } }
}
/** Rain falls in front of the shell and splashes on the roof. */
export function rain(a: Air, roof: { x: number; y: number; w: number }) {
  const { r, W, H, time: t } = a;
  r.rectAt(0, 0, W, H, c('#5a6a8a'), 0.16);
  for (let i = 0; i < 46; i++) { const y = wrap(hash2(i, 1) * H + t * (190 + hash2(i, 3) * 80), H), x = wrap(hash2(i, 2) * W - y * 0.16, W); if (y > roof.y && x > roof.x && x < roof.x + roof.w) continue; r.rectAt(floor(x), floor(y), 1, 6, RAIN, 0.55); }
  for (let i = 0; i < 9; i++) { const k = wrap(t * 2.4 + hash2(i, 5), 1), n = floor(t * 2.4 + hash2(i, 5)), x = roof.x + hash2(n, i) * roof.w; r.rectAt(floor(x - k * 3), floor(roof.y - 1 - sin(k * Math.PI) * 4), 1, 1, RAIN, 1 - k); r.rectAt(floor(x + k * 3), floor(roof.y - 1 - sin(k * Math.PI) * 4), 1, 1, RAIN, 1 - k); }
}
/** A big sun with turning rays. */
export function heat(a: Air, x: number, y: number) {
  const { r, time: t } = a;
  for (let i = 0; i < 10; i++) { const q = (i / 10) * TAU + t * 0.25; for (let k = 0; k < 4; k++) r.rectAt(floor(x + cos(q) * (24 + k * 3)) - 1, floor(y + sin(q) * (24 + k * 3)) - 1, 2, 2, STAR, 0.8 - k * 0.15); }
}
/** Pennants from one end of the roof to the other. */
export function bunting(a: Air, x: number, y: number, w: number) {
  const n = floor(w / 9), cols = ['#ff7f92', '#ffd35e', '#6fb8f0', '#8fdc8a'].map(c), at = (k: number) => y + sin(k * Math.PI * 2) ** 2 * 7;
  for (let i = 0; i <= w; i += 2) a.r.rectAt(floor(x + i), floor(at(i / w)), 2, 1, WHITE);
  for (let i = 0; i < n; i++) { const px = floor(x + (i + 0.5) * (w / n)) - 2, py = floor(at((i + 0.5) / n)) + 1, s = sin(a.time * 3 + i) > 0.4 ? 1 : 0; for (let k = 0; k < 3; k++) a.r.rectAt(px + k + (k === 2 ? s : 0), py + k * 2, 5 - k * 2, 2, cols[i % 4]); }
}
/** Quavers rising from Lotte's accordion. */
export function notes(a: Air, x: number, y: number) {
  for (let i = 0; i < 3; i++) { const k = wrap(a.time * 0.45 + i / 3, 1), px = floor(x + 8 + k * 12 + sin(a.time * 3 + i * 2) * 4), py = floor(y - k * 30), al = clamp((1 - k) * 3) * clamp(k * 6), col = [c('#ffe08a'), WHITE, c('#ffb3cb')][i]; a.r.rectAt(px, py, 3, 2, col, al); a.r.rectAt(px + 2, py - 5, 1, 6, col, al); a.r.rectAt(px + 3, py - 5, 2, 2, col, al); }
}
