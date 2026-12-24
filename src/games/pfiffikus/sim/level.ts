/** Turns the text maps in levels/ into tiles and things. */
export const T = 16;

export enum Cell { Air, Solid, Ice, Honey, Plank, Biscuit, Crumble, Spike, Liquid, Fake, Beat1, Beat2, Right, Left, Lock, WindRight, WindLeft }
const CELLS: Record<string, Cell> = { '#': Cell.Solid, I: Cell.Ice, H: Cell.Honey, '=': Cell.Plank, B: Cell.Biscuit, c: Cell.Crumble, '^': Cell.Spike, '~': Cell.Liquid, '%': Cell.Fake, '1': Cell.Beat1, '2': Cell.Beat2, '>': Cell.Right, '<': Cell.Left, X: Cell.Lock, '}': Cell.WindRight, '{': Cell.WindLeft };

export type FoeKind = 'kruemel' | 'wespe' | 'toast' | 'pfeffer' | 'olive' | 'zitrone' | 'tropfen' | 'mello' | 'geist' | 'makrone' | 'wolke';
const FOES: Record<string, FoeKind> = { a: 'kruemel', w: 'wespe', W: 'wespe', t: 'toast', p: 'pfeffer', s: 'olive', z: 'zitrone', d: 'tropfen', r: 'mello', g: 'geist', M: 'makrone', N: 'wolke' };
/** Piping bags that shoot the kettle: angle in degrees, 0 = right, 90 = up. `R` swings from side to side. */
const GUNS: Record<string, number | null> = { u: 90, n: 45, y: 135, e: 0, q: 180, R: null };

export type WorldId = 'wiese' | 'honig' | 'eis' | 'kakao' | 'sahne';
export type BossKind = 'toaster' | 'summsel' | 'gustl' | 'espresso' | 'baiser';

export interface LevelDef {
  id: string;
  world: WorldId;
  name: string;
  /** Seconds for the clock medal. */
  par: number;
  /** Maps are placed side by side, their bottom rows aligned; `lift` raises one by some rows. */
  maps: (string | { lift: number; map: string })[];
  /** Texts for the signs `?`, from left to right. */
  signs?: string[];
  /** Only the kettle's own fire and lamps give light. */
  dark?: boolean;
  boss?: BossKind;
  /** Opens with spoons instead of the level before it. */
  bonus?: boolean;
  /** A stage of the steam tower, see turm.ts. */
  tower?: boolean;
}

export interface Spot { x: number; y: number }
export interface MoverDef { ax: number; ay: number; bx: number; by: number; w: number; period: number }
/** `angle` null: swings. */
export interface GunDef extends Spot { angle: number | null }
export interface FoeDef extends Spot { kind: FoeKind; up: boolean }
export interface FanDef { x: number; y: number; top: number; hot: boolean; phase: number }

/** x is the middle of a tile, y its floor. */
export class Level {
  w = 0; h = 0;
  /** Where the last map begins, in tiles. Boss levels use it as the arena. */
  last = 0;
  cells: Uint8Array;
  start: Spot = { x: 24, y: 0 };
  exit: Spot | null = null;
  boss: Spot | null = null;
  lamps: Spot[] = []; sugar: Spot[] = []; spoons: Spot[] = []; bubbles: Spot[] = []; springs: Spot[] = []; keys: Spot[] = []; signs: (Spot & { text: string })[] = [];
  movers: MoverDef[] = []; foes: FoeDef[] = []; fans: FanDef[] = []; guns: GunDef[] = [];

  constructor(readonly def: LevelDef) {
    const parts = def.maps.map((m) => { const { lift, map } = typeof m === 'string' ? { lift: 0, map: m } : m; const rows = map.replace(/^\n/, '').replace(/\n\s*$/, '').split('\n'); return { lift, rows, w: Math.max(...rows.map((r) => r.length)) }; });
    this.w = parts.reduce((s, p) => s + p.w, 0);
    this.h = Math.max(...parts.map((p) => p.rows.length + p.lift));
    const grid = Array.from({ length: this.h }, () => new Array<string>(this.w).fill('.'));
    let x0 = 0;
    for (const p of parts) {
      this.last = x0;
      // A cave has a closed top row. Its rock goes on upwards; a hill that touches the top row does not.
      const cave = p.rows[0].length > p.w * 0.6 && /^[#IH]+$/.test(p.rows[0]);
      for (let x = 0; x < p.w; x++) {
        const at = (r: number) => p.rows[r]?.[x] ?? (cave && r === 0 ? '#' : '.'), top = this.h - p.lift - p.rows.length;
        for (let y = 0; y < this.h; y++) {
          const r = y - top;
          // Rock and liquid continue below their map.
          grid[y][x0 + x] = r < 0 ? (cave ? at(0) : '.') : r >= p.rows.length ? ('#IH^~'.includes(at(p.rows.length - 1)) ? (at(p.rows.length - 1) === '~' ? '~' : '#') : '.') : at(r);
        }
      }
      x0 += p.w;
    }
    this.cells = new Uint8Array(this.w * this.h);
    const texts = [...(def.signs ?? [])], signs: Spot[] = [];
    for (let x = 0; x < this.w; x++) for (let y = 0; y < this.h; y++) {
      const c = grid[y][x], i = y * this.w + x, spot = { x: x * T + 8, y: y * T + 16 };
      if (c === ' ' || c === '.' || c === ':') continue;
      if (c in CELLS) { this.cells[i] = CELLS[c]; continue; }
      if (grid[y][x - 1] === '%' || grid[y][x + 1] === '%') this.cells[i] = Cell.Fake;
      // Things that hang in the wind do not stop it.
      for (const q of [grid[y][x - 1], grid[y][x + 1]]) if (q === '{' || q === '}') this.cells[i] = CELLS[q];
      if (c in GUNS) { this.guns.push({ x: spot.x, y: spot.y - 8, angle: GUNS[c] }); continue; }
      if (c in FOES) { this.foes.push({ ...spot, kind: FOES[c], up: c === 'W' }); continue; }
      switch (c) {
        case 'S': this.start = spot; break;
        case 'E': this.exit = spot; break;
        case 'Q': this.boss = spot; break;
        case 'C': this.lamps.push(spot); break;
        case 'o': this.sugar.push(spot); break;
        case 'G': this.spoons.push(spot); break;
        case 'b': this.bubbles.push(spot); break;
        case 'm': this.springs.push(spot); break;
        case 'K': this.keys.push(spot); break;
        case '?': signs.push(spot); break;
        case 'h': case 'v': {
          let bx = x, by = y;
          if (c === 'h') while (bx < this.w && grid[y][bx] !== ':') bx++; else while (by >= 0 && grid[by][x] !== ':') by--;
          if (bx >= this.w || by < 0) throw new Error(`${def.id}: mover without its end ":" at ${x},${y}`);
          this.movers.push({ ax: spot.x, ay: y * T, bx: bx * T + 8, by: by * T, w: 40, period: 1.6 + (2 * (bx - x + y - by) * T) / 62 });
          break;
        }
        case 'F': case 'f': {
          let top = y;
          while (top > 0 && y - top < 9 && !'#IHB12X=><'.includes(grid[top - 1][x])) top--;
          this.fans.push({ x: spot.x, y: (y + 1) * T, top: top * T, hot: c === 'f', phase: (x % 2) * 0.5 });
          break;
        }
        default: throw new Error(`${def.id}: unknown sign "${c}" at column ${x}, row ${y}`);
      }
    }
    signs.sort((a, b) => a.x - b.x).forEach((s) => { const text = texts.shift(); if (text) this.signs.push({ ...s, text }); });
    this.lamps.sort((a, b) => a.x - b.x);
  }

  at(tx: number, ty: number): Cell {
    if (tx < 0) tx = 0; else if (tx >= this.w) tx = this.w - 1;
    if (ty < 0) { const c = this.cells[tx]; return c >= Cell.Solid && c <= Cell.Honey ? c : Cell.Air; }
    if (ty >= this.h) { const c = this.cells[(this.h - 1) * this.w + tx]; return c === Cell.Liquid ? c : c === Cell.Spike || (c >= Cell.Solid && c <= Cell.Honey) ? Cell.Solid : Cell.Air; }
    return this.cells[ty * this.w + tx];
  }
}
