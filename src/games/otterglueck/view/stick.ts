import type { FloatingStick, Renderer } from '@kit';
import { C } from './palette';

/** The thumb's ring, only as visible as it needs to be. */
export function drawStick(r: Renderer, base: FloatingStick['base'], css: number) {
  if (!base) return;
  const R = 44 / css, x = base.x + r.camX, y = base.y + r.camY;
  r.disc(x, y, R, R, C.dark, 0.16); r.ring(x, y, R, R, C.white, 0.35, 1); r.disc(base.kx + r.camX, base.ky + r.camY, R * 0.4, R * 0.4, C.white, 0.45);
}
