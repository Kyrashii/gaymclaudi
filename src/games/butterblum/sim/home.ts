import { COZY, furniture, type FloorId, type FurnitureId, type PaperId } from './furniture';
import { H, W } from './map';
export * from './furniture';

export interface HomeState { put: [FurnitureId, number][]; paper: PaperId; floor: FloorId; own: string[] }
/** The upper left tile of the floor. The door stays where it is when the house grows. */
export const HOME = { x: 13, y: 15, door: 4 };
const T = (x: number, y: number) => (HOME.y + y) * W + HOME.x + x;
export const freshHome = (): HomeState => ({ put: [['herd', T(1, 0)], ['bett', T(6, 0)], ['fenster', T(3, -1)], ['fenster', T(5, -1)]], paper: 'creme', floor: 'dielen', own: ['creme', 'dielen'] });

/** The room behind the front door. Like the mine it borrows a corner of the valley's grid. */
export class Home {
  readonly block = new Uint8Array(W * H); readonly w: number; readonly h: number;
  /** One step further and Pip is outside. */
  readonly exit: number;
  constructor(readonly s: HomeState, big: boolean) { this.w = big ? 11 : 8; this.h = big ? 8 : 6; this.exit = T(HOME.door, this.h); this.build(); }
  private inside(t: number) { const x = (t % W) - HOME.x, y = Math.floor(t / W) - HOME.y; return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  build() { this.block.fill(1); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) this.block[T(x, y)] = 0; this.block[this.exit] = 0; for (const p of this.s.put) if (furniture(p[0]).on === 'boden') for (const t of this.tiles(...p)) this.block[t] = 1; }
  tiles(id: FurnitureId, t: number) { const f = furniture(id), out: number[] = []; for (let y = 0; y < f.d; y++) for (let x = 0; x < f.w; x++) out.push(t + y * W + x); return out; }
  /** The piece on a tile. Things that stand win over rugs. */
  piece(t: number, solid = false) { const all = this.s.put.filter((p) => this.tiles(...p).includes(t)); return all.find((p) => furniture(p[0]).on !== 'teppich') ?? (solid ? null : all[0]) ?? null; }
  /** The upper left tile so that the piece is centred on a finger. */
  snap(id: FurnitureId, x: number, y: number) { const f = furniture(id), cx = Math.max(0, Math.min(this.w - f.w, Math.round(x - HOME.x - f.w / 2))); return T(cx, f.on === 'wand' ? -1 : Math.max(0, Math.min(this.h - f.d, Math.round(y - HOME.y - f.d / 2)))); }
  fits(id: FurnitureId, t: number, pip?: number) {
    const f = furniture(id), mine = this.tiles(id, t);
    if (f.on === 'wand') { const x = (t % W) - HOME.x; return Math.floor(t / W) === HOME.y - 1 && x >= 0 && x + f.w <= this.w && !this.s.put.some((p) => furniture(p[0]).on === 'wand' && this.tiles(...p).some((q) => mine.includes(q))); }
    if (!mine.every((q) => this.inside(q)) || this.s.put.some((p) => furniture(p[0]).on === f.on && this.tiles(...p).some((q) => mine.includes(q)))) return false;
    if (f.on === 'teppich') return true;
    if (mine.includes(this.exit - W) || (pip !== undefined && mine.includes(pip))) return false;
    // Nothing useful may be walled in, and Pip neither.
    const seen = new Set([this.exit]), shut = (q: number) => !!this.block[q] || mine.includes(q);
    for (const q of seen) for (const n of [q - 1, q + 1, q - W, q + W]) if (!shut(n)) seen.add(n);
    if (pip !== undefined && !seen.has(pip)) return false;
    return [...this.s.put, [id, t] as [FurnitureId, number]].every((p) => !furniture(p[0]).use || this.tiles(...p).some((q) => [q - 1, q + 1, q - W, q + W].some((n) => seen.has(n))));
  }
  /** A good first guess for a new piece: against the back wall if it can. */
  spot(id: FurnitureId, pip: number) { for (let y = -1; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.fits(id, T(x, y), pip)) return T(x, y); return T(1, 2); }
  /** Middle of the front edge. */
  front(id: FurnitureId, t: number): [number, number] { const f = furniture(id); return [(t % W) + f.w / 2, Math.floor(t / W) + f.d]; }
  at(id: FurnitureId) { return this.s.put.find((p) => p[0] === id) ?? null; }
}
export const cozyOf = (s: HomeState) => [...new Set(s.put.map((p) => p[0]))].reduce((n, id) => n + furniture(id).cozy, 0) + (s.paper === 'creme' ? 0 : 3) + (s.floor === 'dielen' ? 0 : 3);
export const cozyLevel = (n: number) => COZY.filter((k) => n >= k).length;
