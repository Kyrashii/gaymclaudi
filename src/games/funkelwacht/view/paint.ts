import { hash2 } from '@kit/math';
import type { Renderer } from '@kit';
import type { StageId } from '../sim/data';
import type { Land } from '../sim/terrain';

const SIZE = 128, KEEP = 70;
/** Trail tones from edge to middle, water from shore to deep, and the shore itself. */
const TONES: Record<StageId, { trail: string[]; speck: string[]; water: string[]; shore: string; glint: string }> = {
  garten: { trail: ['#4a7561', '#617c66', '#75866b', '#848c6e'], speck: ['#b5ab86', '#5f6a5c'], water: ['#3f8f98', '#2f7390', '#275c84', '#234d78'], shore: '#8f9c74', glint: '#a6e6ea' },
  moor: { trail: ['#5c6650', '#726f54', '#857a5b', '#8f8462'], speck: ['#a99b72', '#565743'], water: ['#4d7a6a', '#3c6563', '#33535c', '#2d4855'], shore: '#75805a', glint: '#a8d6b0' },
  gipfel: { trail: ['#8d9fcc', '#8193c2', '#7588b9', '#6c7fb2'], speck: ['#b5c6e6', '#60719f'], water: ['#b8e4f2', '#97cfea', '#7fb9e0', '#6fa6d6'], shore: '#d9e8f6', glint: '#ffffff' },
  // A rainbow to walk on, and holes with the sky in them.
  wolken: { trail: ['#f2a7c3', '#f7d59a', '#b7e6b0', '#a6cff2'], speck: ['#ffffff', '#e8dcff'], water: ['#5c59a8', '#443f8c', '#342f74', '#292460'], shore: '#eeeaff', glint: '#fff6c8' },
  // Moon dust, and lakes of warm milk.
  mond: { trail: ['#b9b2cc', '#cdc6dd', '#ddd7ea', '#ebe6f4'], speck: ['#fff2b8', '#a59fbd'], water: ['#e9ecff', '#d3d9fb', '#bfc7f5', '#aeb7ee'], shore: '#7d7899', glint: '#ffffff' },
  strand: { trail: ['#cdb5a8', '#d8c2b0', '#e2cfb8', '#e8d6bd'], speck: ['#fff0d8', '#b79f9c'], water: ['#5fb6c0', '#3f97b4', '#337da6', '#2c6896'], shore: '#d6bfae', glint: '#d6fbff' },
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const rgb = (h: string) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };

/** Paints trails and ponds in small tiles, a little ahead of the camera, and forgets the ones left behind. */
export class Painter {
  private tiles = new Map<string, boolean>();
  private land: Land | null = null;
  constructor(private r: Renderer) {}

  use(land: Land) {
    for (const [k, drawn] of this.tiles) if (drawn) this.r.dropImage(k);
    this.tiles.clear(); this.land = land;
  }

  draw() {
    const { r } = this, i0 = Math.floor(r.camX / SIZE), i1 = Math.floor((r.camX + r.width) / SIZE), j0 = Math.floor(r.camY / SIZE), j1 = Math.floor((r.camY + r.height) / SIZE);
    let budget = 1;
    for (let j = j0 - 1; j <= j1 + 1; j++) for (let i = i0 - 1; i <= i1 + 1; i++) {
      const key = `land${i},${j}`, seen = i >= i0 && i <= i1 && j >= j0 && j <= j1;
      let drawn = this.tiles.get(key);
      if (drawn === undefined) {
        // What is on screen has to be there now, the rim may wait for the next frame.
        if (!seen && budget-- <= 0) continue;
        const img = this.paint(i * SIZE, j * SIZE);
        if (img) r.setImage(key, img);
        this.tiles.set(key, (drawn = !!img));
      }
      if (drawn && seen) r.image(key, 0, 0, SIZE, SIZE, i * SIZE, j * SIZE);
    }
    if (this.tiles.size > KEEP) for (const [k, drawn] of this.tiles) {
      const [i, j] = k.slice(4).split(',').map(Number);
      if (i < i0 - 3 || i > i1 + 3 || j < j0 - 3 || j > j1 + 3) { if (drawn) r.dropImage(k); this.tiles.delete(k); }
    }
  }

  private paint(x0: number, y0: number): ImageData | null {
    const land = this.land!, T = land.trail, near = T.flatMap((p, i) => { const n = T[i + 1]; return n && p.x > x0 - 36 && p.x < x0 + SIZE + 36 && p.y > y0 - 36 && p.y < y0 + SIZE + 36 ? [{ x: p.x, y: p.y, dx: n.x - p.x, dy: n.y - p.y, l: (n.x - p.x) ** 2 + (n.y - p.y) ** 2 || 1 }] : []; }), ponds = land.pondsNear(x0, y0, x0 + SIZE, y0 + SIZE);
    if (!near.length && !ponds.length) return null;
    const img = new ImageData(SIZE, SIZE), d = img.data, tone = TONES[land.stage], trail = tone.trail.map(rgb), speck = tone.speck.map(rgb), water = tone.water.map(rgb), shore = rgb(tone.shore), glint = rgb(tone.glint);
    let any = false;
    for (let v = 0; v < SIZE; v++) for (let u = 0; u < SIZE; u++) {
      const x = x0 + u, y = y0 + v, dither = BAYER[(x & 3) + (y & 3) * 4] / 16 - 0.5;
      let c: number[] | null = null;
      if (near.length) {
        let q = Infinity;
        for (const p of near) { if (p.x - x > 32 || x - p.x > 32 || p.y - y > 32 || y - p.y > 32) continue; const k = Math.max(0, Math.min(1, ((x - p.x) * p.dx + (y - p.y) * p.dy) / p.l)), e = (p.x + p.dx * k - x) ** 2 + ((p.y + p.dy * k - y) * 1.25) ** 2; if (e < q) q = e; }
        const edge = 12.5 + Math.sin(x * 0.11 + y * 0.05) * 2 + Math.sin(y * 0.17 - x * 0.04) * 1.6 - Math.sqrt(q) + dither * 5;
        if (edge > 0) { const h = hash2(x >> 1, y >> 1, 77); c = edge > 3 && h > 0.965 ? speck[h > 0.985 ? 1 : 0] : trail[Math.min(3, Math.floor(edge / 3.2))]; }
      }
      for (const p of ponds) {
        if (Math.hypot(x - p.x, (y - p.y) * 1.4) > p.r * 1.31 + 3) continue;
        const e = land.depth(p, x, y);
        if (e < -3) continue;
        // Shore, a bright waterline, then steps into the deep with a few still ripples.
        c = e < 0 ? shore : e < 1.4 ? glint : water[Math.max(0, Math.min(3, Math.floor(e / 8 + dither * 0.9)))];
        if (e > 5 && hash2(x >> 3, y, 91) > 0.988) c = glint;
      }
      if (!c) continue;
      const i = (v * SIZE + u) * 4;
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; any = true;
    }
    return any ? img : null;
  }
}
