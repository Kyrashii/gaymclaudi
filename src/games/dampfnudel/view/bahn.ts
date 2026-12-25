import type { Atlas, Renderer } from '@kit';
import type { Step } from '../sim/regeln';
import { LACKE, type Lack } from '../sim/lohn';
import { bake, type Baked } from './farben';

/** Pixels of a cell. */
export const TW = 30, TH = 26;
/** Where a board lies on the screen. `flip` swaps rows and columns, for a phone held sideways. */
export interface Lage { x: number; y: number; w: number; h: number; flip: boolean }
export const px = (l: Lage, x: number, y: number) => (l.flip ? { x: l.x + (y + 0.5) * TW, y: l.y + (x + 0.5) * TH } : { x: l.x + (x + 0.5) * TW, y: l.y + (y + 0.5) * TH });
export const zelle = (l: Lage, sx: number, sy: number) => { const a = Math.floor((sx - l.x) / TW), b = Math.floor((sy - l.y) / TH); return l.flip ? { x: b, y: a } : { x: a, y: b }; };
/** Direction on the board to direction on the screen, r d l u. */
export const dirAt = (l: Lage, d: number) => (l.flip ? [1, 0, 3, 2][d] : d);
const X = [1, 0, -1, 0], Y = [0, 1, 0, -1];

export interface Pose { x: number; y: number; a: number; /** Inside a tunnel or not on the track. */ hidden: boolean }
/** Point on the track in cells. `s` counts steps; rails run from edge to edge and bend as quarter circles. */
export function pose(steps: readonly Step[], w: number, s: number): Pose {
  const n = steps.length, i = Math.max(0, Math.min(n - 1, Math.floor(s + 0.5))), u = s + 0.5 - i, st = steps[i], cx = st.cell % w, cy = Math.floor(st.cell / w), next = steps[i + 1];
  let a = st.dir, b = next && !next.jump ? next.dir : st.jump || next?.jump ? st.dir : st.dir;
  if (a < 0) a = b < 0 ? 1 : b; if (b < 0) b = a;
  const hidden = s < -0.35 || (!!next?.jump && u > 0.22) || (!!st.jump && u < 0.78);
  if (a === b) return { x: cx + X[a] * (u - 0.5), y: cy + Y[a] * (u - 0.5), a: Math.atan2(Y[a], X[a]), hidden };
  if ((a + 2) % 4 === b) { const back = u > 0.5, t = back ? 1 - u : u; return { x: cx + X[a] * (t - 0.5), y: cy + Y[a] * (t - 0.5), a: Math.atan2(Y[back ? b : a], X[back ? b : a]), hidden }; }
  // The centre of the bend is the corner between the entry edge and the exit edge.
  const ox = cx + (X[b] - X[a]) * 0.5, oy = cy + (Y[b] - Y[a]) * 0.5, sx = cx - X[a] * 0.5 - ox, sy = cy - Y[a] * 0.5 - oy, t = u * Math.PI / 2, sgn = X[a] * Y[b] - Y[a] * X[b];
  const c = Math.cos(t), q = Math.sin(t) * sgn;
  return { x: ox + sx * c - sy * q, y: oy + sx * q + sy * c, a: Math.atan2(Y[a], X[a]) + t * sgn, hidden };
}
export const winkel = (l: Lage, a: number) => (l.flip ? Math.PI / 2 - a : a);
/** Distance of the k-th wagon behind the engine, in cells. */
export const hinten = (k: number) => 0.92 + k * 0.76;

/** Draws engines and wagons in any paint. */
export class Lackierer {
  private baked = new Map<string, Baked>();
  constructor(private r: Renderer, private atlas: Atlas) {}
  private get(id: string, lack: Lack) { let b = this.baked.get(id); if (!b) { b = bake(this.atlas, lack); this.baked.set(id, b); this.r.setImage(`lack-${id}`, b.color, b.normal); } return b; }
  /** Screen point of the wheels, heading in radians. */
  draw(part: 'lok' | 'wagen', x: number, y: number, a: number, t: number, o: { lack?: string; own?: Lack; hut?: string; alpha?: number; flash?: number; screen?: boolean } = {}) {
    const id = o.lack ?? 'himbeer', b = this.get(id, o.own ?? LACKE[id] ?? LACKE.himbeer), k = this.atlas.look(part, '', t, a), s = b.spot.get(k.frame * 2 + Number(k.flip))!, dx = Math.round(x) - s[4], dy = Math.round(y) - s[5], d = { alpha: o.alpha ?? 1, flash: o.flash ?? 0 };
    if (o.screen) this.r.imageAt(`lack-${id}`, s[0], s[1], s[2], s[3], dx, dy, d); else this.r.image(`lack-${id}`, s[0], s[1], s[2], s[3], dx, dy, d);
    if (part === 'lok' && o.hut) { const h = this.atlas.look(`hut-${o.hut}`, 'idle', 0, a), q = { flip: h.flip, ...d }; if (o.screen) this.r.spriteAt(h.frame, Math.round(x), Math.round(y), q); else this.r.sprite(h.frame, Math.round(x), Math.round(y), q); }
  }
}
