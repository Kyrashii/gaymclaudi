import type { FoeId } from './foes';
import type { PinId } from './pins';
import type { RunId } from '../data/races';

/** Side of a tile in game pixels. */
export const T = 16;
/** Size of one dungeon cell in tiles; rooms are one or more cells. */
export const CW = 13, CH = 15;

export type Theme = 'welt' | 'wurzel' | 'muehle' | 'frost' | 'dorn' | 'haus' | 'hoehle' | 'traum' | 'wolke';
export type ItemId = 'nadel' | 'ahorn' | 'nuss' | 'ranke' | 'glut';
/** What a chest or a person can hand over. */
export type Gift = ItemId | 'key' | 'big' | 'map' | 'herzblatt' | 'herz' | 'honig' | 'kreisel' | 'hut' | 'schirm' | `taler:${number}` | `pin:${PinId}`;

export type Spec =
  | { k: 'tree'; look: string } | { k: 'deco'; look: string; solid?: boolean } | { k: 'house'; look: string; w: number; h: number }
  | { k: 'bush'; moos?: boolean } | { k: 'grass' } | { k: 'pot'; moos?: boolean } | { k: 'boulder'; moos?: boolean } | { k: 'thorn' } | { k: 'ice' } | { k: 'post' }
  | { k: 'torch'; lit: boolean } | { k: 'block' } | { k: 'pillar' } | { k: 'plate' } | { k: 'target' } | { k: 'switch' } | { k: 'peg'; blue: boolean }
  | { k: 'chest'; gives: Gift; hidden?: boolean } | { k: 'door'; lock: 'key' | 'big' | 'shut' | 'crack' | 'cage'; side: boolean } | { k: 'portal'; link: string; look?: string }
  | { k: 'sign'; text: string } | { k: 'npc'; who: string } | { k: 'leaf' } | { k: 'moos' } | { k: 'hole'; name: string } | { k: 'bell'; opens: string }
  | { k: 'foe'; foe: FoeId; big?: boolean } | { k: 'boss' } | { k: 'puff' } | { k: 'glow' } | { k: 'start'; run: RunId } | { k: 'roller'; dx: number; dy: number };
export type Kind = Spec['k'];

export interface Thing {
  /** Stable across sessions, used for save flags. */
  id: string;
  s: Spec;
  k: Kind;
  tx: number; ty: number;
  /** Middle of the tile. */
  x: number; y: number;
  room: number;
  solid: boolean;
  /** Kind specific: 1 is open, lit, pressed or gone. */
  on: number;
  /** Seconds since `on` changed, for animation. */
  t: number;
  gone: boolean;
}

export interface Room { key: string; x0: number; y0: number; x1: number; y1: number; def: RoomDef | null }
export interface RoomDef {
  map: string[];
  /** What opens shut doors, shows hidden chests and builds bridges. */
  solve?: 'clear' | 'plates' | 'targets' | 'torches';
  dark?: boolean;
  theme?: Theme;
  name?: string;
  /** Contents of `$` and `%` chests in reading order. */
  chests?: Gift[];
  /** Any other letter. */
  more?: Record<string, Spec>;
}
export interface AreaDef { id: string; name: string; theme: Theme; layout: string[]; rooms: Record<string, RoomDef> }

const FOE_CHARS: Record<string, FoeId> = { 1: 'tropf', 2: 'distel', 3: 'kaefer', 4: 'blume', 5: 'fledder', 6: 'krabbe', 7: 'assel', 8: 'flocke', 9: 'wicht' };
const SOLID: ReadonlySet<Kind> = new Set(['tree', 'house', 'bush', 'pot', 'boulder', 'thorn', 'ice', 'post', 'torch', 'block', 'pillar', 'target', 'switch', 'chest', 'door', 'sign', 'npc', 'bell', 'start']);
/** Terrain letters of room maps. Everything else is an object standing on some ground. */
const TERRAIN = '.:s~#=fOe^v<>+ w{}AV';
/** Winds that blow over the open sky and carry whoever glides: left, right, up, down. */
export const STREAM: Record<string, readonly [number, number]> = { '{': [-1, 0], '}': [1, 0], A: [0, -1], V: [0, 1] };

/** A map: terrain letters plus the things on it. */
export class Area {
  readonly ground: string[][];
  readonly things: Thing[] = [];
  private grid: (Thing | undefined)[];
  /** Bridge tiles that wait for their room to be solved. */
  readonly bridges: { x: number; y: number; room: number }[] = [];
  private roomAt: Int16Array;

  constructor(readonly id: string, readonly name: string, readonly theme: Theme, readonly w: number, readonly h: number, readonly rooms: Room[]) {
    this.ground = Array.from({ length: h }, () => Array<string>(w).fill(' '));
    this.grid = new Array(w * h);
    this.roomAt = new Int16Array(w * h).fill(-1);
    rooms.forEach((r, i) => { for (let y = r.y0; y < r.y1; y++) for (let x = r.x0; x < r.x1; x++) this.roomAt[y * w + x] = i; });
  }

  static fromDef(d: AreaDef): Area {
    const cw = Math.max(...d.layout.map((l) => l.length)), ch = d.layout.length, rooms: Room[] = [], seen = new Map<string, Room>();
    d.layout.forEach((line, cy) => [...line].forEach((key, cx) => {
      if (key === '.') return;
      const r = seen.get(key), x0 = cx * CW, y0 = cy * CH;
      if (r) { r.x0 = Math.min(r.x0, x0); r.y0 = Math.min(r.y0, y0); r.x1 = Math.max(r.x1, x0 + CW); r.y1 = Math.max(r.y1, y0 + CH); return; }
      const room: Room = { key, x0, y0, x1: x0 + CW, y1: y0 + CH, def: d.rooms[key] };
      if (!room.def) throw new Error(`${d.id}: no room "${key}"`);
      seen.set(key, room); rooms.push(room);
    }));
    const a = new Area(d.id, d.name, d.theme, cw * CW, ch * CH, rooms);
    for (const r of rooms) a.stamp(r);
    a.checkDoors();
    return a;
  }

  private stamp(r: Room) {
    const def = r.def!, w = r.x1 - r.x0, h = r.y1 - r.y0, chests = [...(def.chests ?? [])];
    if (def.map.length !== h || def.map.some((l) => l.length !== w)) throw new Error(`${this.id}/${r.key}: map must be ${w}x${h}, is ${def.map.map((l) => l.length).join(',')} (${def.map.length} rows)`);
    def.map.forEach((line, j) => [...line].forEach((c, i) => {
      const x = r.x0 + i, y = r.y0 + j, rim = i === 0 || j === 0 || i === w - 1 || j === h - 1;
      if (c === '+') { this.ground[y][x] = line[i - 1] === '~' || line[i + 1] === '~' ? '~' : 'O'; this.bridges.push({ x, y, room: this.rooms.indexOf(r) }); return; }
      if (TERRAIN.includes(c)) { this.ground[y][x] = c; return; }
      this.ground[y][x] = '.';
      if (def.more?.[c]) { if (def.more[c].k === 'puff') this.ground[y][x] = 'O'; this.add(x, y, def.more[c]); return; }
      const side = i === 0 || i === w - 1;
      if (rim && 'LBSC'.includes(c)) {
        // Doors in a south wall are built into the visible face of the wall below.
        const south = j === h - 1, d = this.add(x, south ? y + 1 : y, { k: 'door', lock: ({ L: 'key', B: 'big', S: 'shut', C: 'crack' } as const)[c as 'L'], side });
        d.room = this.rooms.indexOf(r);
        return;
      }
      const gift = () => { const g = chests.shift(); if (!g) throw new Error(`${this.id}/${r.key}: chest without contents`); return g; };
      const s: Spec | null = FOE_CHARS[c] ? { k: 'foe', foe: FOE_CHARS[c] } : ({
        p: { k: 'pot' }, X: { k: 'block' }, x: { k: 'pillar' }, _: { k: 'plate' }, '!': { k: 'target' }, '&': { k: 'switch' }, o: { k: 'peg', blue: false }, u: { k: 'peg', blue: true },
        t: { k: 'torch', lit: false }, T: { k: 'torch', lit: true }, h: { k: 'post' }, '*': { k: 'thorn' }, i: { k: 'ice' }, k: { k: 'boulder' }, ',': { k: 'grass' }, b: { k: 'bush' },
        '-': { k: 'roller', dx: 1, dy: 0 }, '|': { k: 'roller', dx: 0, dy: 1 }, '@': { k: 'boss' }, H: { k: 'leaf' }, m: { k: 'pot', moos: true }, E: { k: 'portal', link: this.id === 'innen' ? `innen:${r.key}` : this.id },
      } as Record<string, Spec>)[c] ?? null;
      if (c === '$') this.add(x, y, { k: 'chest', gives: gift() });
      else if (c === '%') this.add(x, y, { k: 'chest', gives: gift(), hidden: true });
      else if (s) this.add(x, y, s);
      else throw new Error(`${this.id}/${r.key}: unknown letter "${c}" at ${i},${j}`);
    }));
    if (chests.length) throw new Error(`${this.id}/${r.key}: ${chests.length} gifts have no chest`);
  }

  /** Every opening has to meet one on the other side. */
  private checkDoors() {
    for (const r of this.rooms) for (let y = r.y0; y < r.y1; y++) for (let x = r.x0; x < r.x1; x++) {
      if (this.wall(x, y)) continue;
      for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) if (this.room(x + dx, y + dy) !== this.room(x, y) && this.wall(x + dx, y + dy) && this.at(x, y)?.k !== 'portal') throw new Error(`${this.id}/${r.key}: the opening at ${x - r.x0},${y - r.y0} leads nowhere`);
    }
  }

  add(tx: number, ty: number, s: Spec): Thing {
    const t: Thing = { id: `${this.id}:${tx},${ty}`, s, k: s.k, tx, ty, x: tx * T + T / 2, y: ty * T + T / 2, room: this.room(tx, ty), solid: SOLID.has(s.k) || (s.k === 'deco' && !!s.solid), on: 0, t: 9, gone: false };
    if (s.k === 'torch' && s.lit) t.on = 1;
    this.things.push(t);
    if (s.k === 'house') { for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) this.grid[(ty - j) * this.w + tx - (s.w >> 1) + i] = t; }
    else if (s.k !== 'foe' && s.k !== 'boss' && s.k !== 'roller') this.grid[ty * this.w + tx] = t;
    return t;
  }

  at(tx: number, ty: number): Thing | undefined { const t = tx >= 0 && ty >= 0 && tx < this.w && ty < this.h ? this.grid[ty * this.w + tx] : undefined; return t?.gone ? undefined : t; }
  /** Pushed blocks change their tile. */
  move(t: Thing, tx: number, ty: number) {
    const i = t.ty * this.w + t.tx, under = this.things.find((o) => o !== t && !o.gone && o.k === 'plate' && o.tx === t.tx && o.ty === t.ty);
    this.grid[i] = under; t.tx = tx; t.ty = ty; this.grid[ty * this.w + tx] = t;
  }
  room(tx: number, ty: number) { return tx < 0 || ty < 0 || tx >= this.w || ty >= this.h ? -1 : this.roomAt[ty * this.w + tx]; }
  g(tx: number, ty: number) { return this.ground[ty]?.[tx] ?? ' '; }
  /** Walls, cliffs and thick woods (W). */
  wall(tx: number, ty: number) { const c = this.g(tx, ty); return c === '#' || c === 'W' || c === ' '; }
  /** Water holds walkers back, a pit swallows them. Whatever flies passes both. */
  water(tx: number, ty: number) { return this.g(tx, ty) === '~'; }
  pit(tx: number, ty: number) { const c = this.g(tx, ty); return c === 'O' || c in STREAM; }
  stream(tx: number, ty: number) { return STREAM[this.g(tx, ty)]; }
}
