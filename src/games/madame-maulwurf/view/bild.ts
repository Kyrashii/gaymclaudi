import { Atlas, type AtlasJson, type Viewport } from '@kit';
import atlasJson from '../art/atlas.json';
import atlasUrl from '../art/atlas.png?url';

export const ATLAS = atlasJson as unknown as AtlasJson;
export { atlasUrl };
export type G = CanvasRenderingContext2D;
export const leinwand = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
export const kontext = (c: HTMLCanvasElement) => { const g = c.getContext('2d')!; g.imageSmoothingEnabled = false; return g; };

/**
 * The canvas has every device pixel; one art pixel covers `s` of them. So pictures keep one grain,
 * while cards can still glide and turn smoothly.
 */
export class Bild {
  readonly g: G;
  /** Device pixels per art pixel. */ s = 1;
  /** Size in art pixels. */ w = 1; h = 1;
  readonly atlas: Atlas;
  private constructor(readonly view: Viewport, canvas: HTMLCanvasElement, bild: ImageBitmap) { this.g = canvas.getContext('2d', { alpha: false })!; this.atlas = new Atlas(ATLAS, bild, bild); }
  static async lade(view: Viewport, canvas: HTMLCanvasElement) {
    const r = await fetch(atlasUrl); if (!r.ok) throw new Error(`${atlasUrl}: ${r.status}`);
    const b = new Bild(view, canvas, await createImageBitmap(await r.blob())); return b;
  }
  layout() { const { width: w, height: h } = this.view, k = Math.min(Math.min(w, h) / 212, w > h * 1.05 ? w / 330 : h / 335); this.s = Math.max(0.5, k < 2 ? k : Math.floor(k)); this.w = this.view.width / this.s; this.h = this.view.height / this.s; }
  get breit() { return this.w > this.h * 1.05; }
  /** Css pixels to art pixels. */
  css(px: number) { return (px * this.zoom) / (this.s * this.view.css); }
  /** How much larger the HTML is on tablets. */
  get zoom() { const k = Math.min(this.view.width, this.view.height) * this.view.css; return k > 560 ? Math.min(2, k / 480) : 1; }
  anfang() { this.g.setTransform(this.s, 0, 0, this.s, 0, 0); this.g.imageSmoothingEnabled = false; this.g.globalAlpha = 1; }
  /** Whole device pixels, so resting pictures stay crisp. */
  rund(v: number) { return Math.round(v * this.s) / this.s; }
  /** Draws a frame with its foot at x, y. */
  figur(sheet: string, clip: string, t: number, x: number, y: number, o: { flip?: boolean; k?: number; a?: number; sx?: number; sy?: number; rot?: number; g?: G } = {}) {
    const g = o.g ?? this.g, f = this.atlas.look(sheet, clip, t).frame * 6, [sx, sy, w, h, ox, oy] = ATLAS.frames.slice(f, f + 6), k = o.k ?? 1; void oy;
    g.save(); if (o.a !== undefined) g.globalAlpha *= o.a; g.translate(this.rund(x), this.rund(y)); if (o.rot) g.rotate(o.rot); g.scale((o.flip ? -k : k) * (o.sx ?? 1), k * (o.sy ?? 1));
    // The pivot of the atlas is the middle of the canvas; here pictures stand on their lower edge.
    g.drawImage(this.atlas.color, sx, sy, w, h, -ox, -h, w, h); g.restore();
  }
  /** Draws into another picture, on whole pixels. */
  auf(g: G, sheet: string, clip: string, t: number, x: number, y: number, o: { flip?: boolean; k?: number; a?: number } = {}) { const s = this.s; this.s = 1; this.figur(sheet, clip, t, Math.round(x), Math.round(y), { ...o, g }); this.s = s; }
  mass(sheet: string, clip = 'idle') { const f = this.atlas.look(sheet, clip, 0).frame * 6; return { w: ATLAS.frames[f + 2], h: ATLAS.frames[f + 3] }; }
}
