import { PIECES, type PieceId, type Placed } from '../data/moebel';
import type { State } from '../state';
import { TILE } from './builder';
import { fits, near } from './heim';
import type { World } from './world';

/** Furnishing the meadow with one finger: pan the view, pick things up, push them around, let go where it is green. */
export class Build {
  on = false;
  /** In the hand: `from` is its place in the list, or null when it comes out of the shed. */
  held: { id: PieceId; x: number; y: number; from: number | null; ok: boolean } | null = null;
  cam: [number, number] = [0, 0];
  private grip: { kind: 'pan' | 'piece'; x: number; y: number; ax: number; ay: number } | null = null;
  private moved = false;
  constructor(private st: State, private world: World, private hooks: { changed: () => void; sound: (n: string) => void }) {}
  private get list() { return this.st.d.moebel; }
  /** Everything but the one in the hand. */
  get rest(): Placed[] { return this.held?.from == null ? this.list : this.list.filter((_, i) => i !== this.held!.from); }

  start() { this.on = this.world.idyll = true; this.held = null; this.grip = null; this.cam = [this.world.x, this.world.y - 8]; this.clampCam(); }
  stop() { this.held = null; this.grip = null; this.on = this.world.idyll = false; this.world.lifted = -1; this.world.furnish(); }
  /** Takes one out of the shed and holds it over the nearest free spot. */
  take(id: PieceId) { const [x, y] = near(this.world.map, this.list, id, Math.floor(this.cam[0] / TILE) - Math.floor((PIECES[id].w - 1) / 2), Math.floor(this.cam[1] / TILE)); this.held = { id, x, y, from: null, ok: false }; this.check(); this.hooks.changed(); }
  private check() { const h = this.held; if (h) h.ok = fits(this.world.map, this.rest, [h.id, h.x, h.y]); }
  private under(px: number, py: number) { for (let i = this.list.length - 1; i >= 0; i--) { const [id, x, y] = this.list[i], { w, h } = PIECES[id]; if (px > x * TILE - 2 && px < (x + w) * TILE + 2 && py > y * TILE - 14 && py < (y + h) * TILE + 3) return i; } return -1; }
  private over(px: number, py: number) { const h = this.held; if (!h) return false; const { w, h: b } = PIECES[h.id]; return px > h.x * TILE - 9 && px < (h.x + w) * TILE + 9 && py > h.y * TILE - 20 && py < (h.y + b) * TILE + 9; }

  /** `x`, `y` on the screen, `wx`, `wy` on the map. */
  down(x: number, y: number, wx: number, wy: number) {
    if (!this.held) { const i = this.under(wx, wy); if (i >= 0) { const [id, px, py] = this.list[i]; this.held = { id, x: px, y: py, from: i, ok: true }; this.world.lifted = i; this.world.furnish(); this.hooks.sound('pfluecken'); this.hooks.changed(); } }
    this.moved = false; if (this.over(wx, wy)) this.grip = { kind: 'piece', x: wx, y: wy, ax: this.held!.x, ay: this.held!.y }; else this.grip = { kind: 'pan', x, y, ax: this.cam[0], ay: this.cam[1] };
  }
  move(x: number, y: number, wx: number, wy: number) {
    const g = this.grip; if (!g) return;
    if (g.kind === 'pan') { this.cam = [g.ax - (x - g.x), g.ay - (y - g.y)]; this.clampCam(); return; }
    this.shift(g.ax + Math.round((wx - g.x) / TILE), g.ay + Math.round((wy - g.y) / TILE));
  }
  /** A piece that was already standing drops where the finger lets go. */
  up() { const g = this.grip; this.grip = null; if (g?.kind === 'piece' && this.moved && this.held?.from != null && this.held.ok) { this.hooks.sound('buy'); this.drop(); } }
  /** A tap on the grass brings the piece there. */
  tap(wx: number, wy: number) { const h = this.held; if (h && !this.over(wx, wy)) this.shift(Math.round(wx / TILE - PIECES[h.id].w / 2), Math.floor(wy / TILE)); }
  private shift(x: number, y: number) { const h = this.held; if (!h || (h.x === x && h.y === y)) return; h.x = x; h.y = y; this.moved = true; this.check(); this.hooks.sound('tap'); this.hooks.changed(); }
  private clampCam() { const { map } = this.world; this.cam = [Math.min(map.w * TILE, Math.max(0, this.cam[0])), Math.min(map.h * TILE, Math.max(0, this.cam[1]))]; }

  /** Puts the held piece down. */
  drop() {
    const h = this.held; if (!h?.ok) return false;
    if (h.from === null) { const { lager } = this.st.d, n = (lager[h.id] ?? 0) - 1; if (n < 0) { this.held = null; return false; } if (n) lager[h.id] = n; else delete lager[h.id]; this.list.push([h.id, h.x, h.y]); } else this.list[h.from] = [h.id, h.x, h.y];
    this.held = null; this.world.lifted = -1; this.world.furnish(); this.hooks.changed(); return true;
  }
  /** Back into the shed, or never taken out of it. */
  stash() {
    const h = this.held; if (!h) return;
    if (h.from !== null) { this.list.splice(h.from, 1); this.st.d.lager[h.id] = (this.st.d.lager[h.id] ?? 0) + 1; this.world.lifted = -1; this.world.furnish(); }
    this.held = null; this.hooks.changed();
  }
}
