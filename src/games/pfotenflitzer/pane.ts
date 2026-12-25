/** The part of the screen that belongs to one player. Shares of the whole, from the top left. */
export interface Pane { x: number; y: number; w: number; h: number; /** Upside down, for somebody who sits on the other side of the table. */ flip: boolean }

const WHOLE: Pane = { x: 0, y: 0, w: 1, h: 1, flip: false };
/** An upright phone lies between two players who face each other, a wide one is held or stood up side by side. */
export const panes = (players: number, w: number, h: number): Pane[] => (players < 2 ? [WHOLE] : h >= w
  ? [{ x: 0, y: 0.5, w: 1, h: 0.5, flip: false }, { x: 0, y: 0, w: 1, h: 0.5, flip: true }]
  : [{ x: 0, y: 0, w: 0.5, h: 1, flip: false }, { x: 0.5, y: 0, w: 0.5, h: 1, flip: false }]);

/** A point on the screen as its player sees it, or null when it belongs to somebody else. */
export function within(p: Pane, x: number, y: number, w: number, h: number, anywhere = false) {
  const u = x - p.x * w, v = y - p.y * h, W = p.w * w, H = p.h * h;
  if (!anywhere && (u < 0 || v < 0 || u >= W || v >= H)) return null;
  return p.flip ? { x: W - u, y: H - v } : { x: u, y: v };
}
