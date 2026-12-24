/** Tile size in game pixels, and the size of one square on the map in tiles. */
export const T = 16, CW = 16, CH = 14;

export enum Cell { Air, Water, Solid, Plank, Spike, Crack, Crystal, Dream, Left, Right }
export type Zone = 'grund' | 'wurzel' | 'klunker' | 'bad' | 'pumpe' | 'tiefe' | 'himmel';
export type FoeKind = 'tropf' | 'assel' | 'motte' | 'wicht' | 'pilz' | 'kaefer' | 'fleder' | 'schwamm' | 'ente' | 'ventil' | 'zahnrad' | 'irrlicht' | 'angler' | 'feder';
export type BossKind = 'maulwurf' | 'krabbe' | 'quietsch' | 'schnecke' | 'laterne' | 'storch';
export type Skill = 'hook' | 'wall' | 'quak' | 'flat' | 'stone' | 'bubble' | 'glow';
export type ItemKind = 'wish' | 'heart' | 'pepper' | 'tad' | 'skill' | 'quest';

export interface RoomDef {
  id: string; name?: string; zone: Zone;
  /** Place on the map, in squares. */
  at: [cx: number, cy: number, w: number, h: number];
  rows: string[];
  skill?: Skill; boss?: BossKind;
  /** Which tadpoles, quest things, signs and people the marks stand for, in reading order. */
  tads?: string[]; quests?: string[]; signs?: string[]; folk?: string[];
  dark?: boolean;
}
export interface Spot { x: number; y: number }
export interface Item extends Spot { id: string; kind: ItemKind; what: string }
export interface Room {
  def: RoomDef; id: string; zone: Zone; cx: number; cy: number; cw: number; ch: number;
  w: number; h: number; cells: Uint8Array;
  items: Item[]; hooks: Spot[]; springs: Spot[]; fans: (Spot & { top: number })[];
  lilies: Spot[]; buckets: Spot[]; pots: Spot[]; signs: (Spot & { text: string })[]; folk: (Spot & { who: string })[];
  foes: (Spot & { kind: FoeKind })[]; boss: (Spot & { kind: BossKind }) | null; start: Spot | null; jets: Spot[];
}

const TILE: Record<string, Cell> = { '#': Cell.Solid, '=': Cell.Plank, '~': Cell.Water, '^': Cell.Spike, X: Cell.Crack, C: Cell.Crystal, T: Cell.Dream, '<': Cell.Left, '>': Cell.Right };
const FOES: Record<string, FoeKind> = { d: 'tropf', a: 'assel', m: 'motte', r: 'wicht', j: 'pilz', k: 'kaefer', b: 'fleder', s: 'schwamm', e: 'ente', v: 'ventil', z: 'zahnrad', i: 'irrlicht', g: 'angler', f: 'feder' };

/** Turns a text map into a room. `mirror` is the width of the whole world, for the looking-glass well. */
export function parse(def: RoomDef, mirror = 0): Room {
  const [cx, cy, cw, ch] = def.at, w = cw * CW, h = ch * CH, cells = new Uint8Array(w * h);
  if (def.rows.length !== h) throw new Error(`${def.id}: ${def.rows.length} rows instead of ${h}`);
  const r: Room = { def, id: def.id, zone: def.zone, cx: mirror ? mirror - cx - cw : cx, cy, cw, ch, w, h, cells, items: [], hooks: [], springs: [], fans: [], lilies: [], buckets: [], pots: [], signs: [], folk: [], foes: [], boss: null, start: null, jets: [] };
  const count: Record<string, number> = {};
  const nth = (k: string) => (count[k] = (count[k] ?? 0) + 1) - 1;
  for (let y = 0; y < h; y++) {
    const row = def.rows[y];
    if (row.length !== w) throw new Error(`${def.id}: row ${y} has ${row.length} tiles instead of ${w}`);
    for (let x = 0; x < w; x++) {
      const c = row[x], X = mirror ? w - 1 - x : x, i = y * w + X, p = { x: X * T + T / 2, y: (y + 1) * T };
      if (c in TILE) { cells[i] = c === '<' && mirror ? Cell.Right : c === '>' && mirror ? Cell.Left : TILE[c]; continue; }
      // Things float in whatever is beside them.
      let l = x, q = x;
      while (l > 0 && !(row[l] in TILE) && row[l] !== '.') l--;
      while (q < w - 1 && !(row[q] in TILE) && row[q] !== '.') q++;
      if (c !== '.' && (row[l] === '~' || row[q] === '~')) cells[i] = Cell.Water;
      const item = (kind: ItemKind, what = '') => r.items.push({ ...p, kind, what, id: `${def.id}/${kind}${nth(kind)}` });
      switch (c) {
        case '.': break;
        case 'w': item('wish'); break;
        case 'h': item('heart'); break;
        case 'p': item('pepper'); break;
        case 'q': item('tad', def.tads?.[count.tad ?? 0] ?? ''); break;
        case 'Q': item('quest', def.quests?.[count.quest ?? 0] ?? ''); break;
        case 'A': item('skill', def.skill ?? ''); break;
        case 'o': r.hooks.push({ x: p.x, y: p.y - T / 2 }); break;
        case 'M': r.springs.push(p); break;
        case 'F': r.fans.push({ ...p, top: 0 }); break;
        case 'J': r.jets.push(p); break;
        case 'L': r.lilies.push(p); break;
        case 'E': r.buckets.push(p); break;
        case '$': r.pots.push(p); break;
        case 'S': r.signs.push({ ...p, text: def.signs?.[nth('sign')] ?? '' }); break;
        case 'N': r.folk.push({ ...p, who: def.folk?.[nth('folk')] ?? '' }); break;
        case 'B': r.boss = { ...p, kind: def.boss! }; break;
        case '@': r.start = p; break;
        default: if (FOES[c]) r.foes.push({ ...p, kind: FOES[c] }); else throw new Error(`${def.id}: unknown mark ${c}`);
      }
    }
  }
  for (const f of r.fans) { const x = Math.floor(f.x / T); let y = f.y / T - 1; while (y > 0 && f.y / T - y < 11 && ![Cell.Solid, Cell.Crack, Cell.Crystal].includes(cells[(y - 1) * w + x])) y--; f.top = y * T; }
  return r;
}
