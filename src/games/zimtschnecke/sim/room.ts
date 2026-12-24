/** The café floor: what stands where, who can reach which chair, and how cosy it all is. */
import { FLOORS, STYLES, WALLS, furniture, type FloorId, type FurnitureId, type PlaceId, type Style, type WallId } from './data';

export interface Placed { id: FurnitureId; x: number; y: number; flip?: boolean }
export interface Room { w: number; d: number; wall: WallId; floor: FloorId; items: Placed[]; /** Chosen look; without one the café dresses for the place. */ hat?: PlaceId; awning?: PlaceId }
export interface SeatSpot { x: number; y: number; face: 1 | -1 | 0; px: number; py: number; path: [number, number][] }

export const FIRST_ROOM: Room = {
  w: 6, d: 4, wall: 'creme', floor: 'dielen',
  items: [{ id: 'tisch_wald', x: 0, y: 1 }, { id: 'hocker', x: 0, y: 3 }, { id: 'farn', x: 0, y: 0 }, { id: 'fenster', x: 1, y: 0 }, { id: 'fenster', x: 3, y: 0 }],
};

/** The door is always in the last column of the back wall. */
export const doorX = (r: Pick<Room, 'w'>) => r.w - 1;

export function fits(room: Room, p: Placed, skip = -1): boolean {
  const f = furniture(p.id);
  if (p.x < 0 || p.x + f.w > room.w || p.y < 0) return false;
  if (f.at === 'wall') {
    if (p.x + f.w > doorX(room)) return false;
    return !room.items.some((o, i) => i !== skip && furniture(o.id).at === 'wall' && o.x < p.x + f.w && p.x < o.x + furniture(o.id).w);
  }
  if (p.y + f.d > room.d) return false;
  if (f.at === 'floor' && p.y === 0 && p.x + f.w > doorX(room)) return false;
  return !room.items.some((o, i) => {
    const g = furniture(o.id);
    return i !== skip && g.at === f.at && o.x < p.x + f.w && p.x < o.x + g.w && o.y < p.y + f.d && p.y < o.y + g.d;
  });
}

/** Can this be here without shutting a chair away? */
export function placeable(room: Room, p: Placed, skip = -1): 'ok' | 'full' | 'blocked' {
  if (!fits(room, p, skip)) return 'full';
  if (furniture(p.id).at !== 'floor') return 'ok';
  const items = room.items.filter((_, i) => i !== skip);
  return seatsOf({ ...room, items: [...items, p] }).every((s) => s.path.length) ? 'ok' : 'blocked';
}

/** First free spot, nearest to the middle, or null. */
export function freeSpot(room: Room, id: FurnitureId): Placed | null {
  const f = furniture(id), spots: Placed[] = [];
  for (let y = 0; y < (f.at === 'wall' ? 1 : room.d); y++) for (let x = 0; x < room.w; x++) spots.push({ id, x, y });
  const far = (p: Placed) => Math.abs(p.x + f.w / 2 - room.w / 2) + Math.abs(p.y + f.d / 2 - room.d / 2);
  return spots.sort((a, b) => far(a) - far(b)).find((p) => placeable(room, p) === 'ok') ?? null;
}

export function blockedTiles(room: Room): Uint8Array {
  const m = new Uint8Array(room.w * room.d);
  for (const p of room.items) {
    const f = furniture(p.id);
    if (f.at === 'floor') for (let y = 0; y < f.d; y++) for (let x = 0; x < f.w; x++) m[(p.y + y) * room.w + p.x + x] = 1;
  }
  return m;
}

/** Shortest way over free tiles. The goal itself may be a chair. Empty when there is none. */
export function findPath(room: Room, blocked: Uint8Array, from: [number, number], to: [number, number]): [number, number][] {
  const { w, d } = room, goal = to[1] * w + to[0], start = from[1] * w + from[0], prev = new Int16Array(w * d).fill(-1), queue = [start];
  prev[start] = start;
  for (let i = 0; i < queue.length; i++) {
    const c = queue[i];
    if (c === goal) { const out: [number, number][] = []; for (let k = c; ; k = prev[k]) { out.unshift([k % w, Math.floor(k / w)]); if (k === start) return out; } }
    const x = c % w, y = Math.floor(c / w);
    for (const [dx, dy] of [[0, 1], [-1, 0], [1, 0], [0, -1]]) {
      const nx = x + dx, ny = y + dy, n = ny * w + nx;
      if (nx < 0 || ny < 0 || nx >= w || ny >= d || prev[n] >= 0 || (blocked[n] && n !== goal)) continue;
      prev[n] = c; queue.push(n);
    }
  }
  return [];
}

export function seatsOf(room: Room): SeatSpot[] {
  const blocked = blockedTiles(room), out: SeatSpot[] = [];
  for (const p of room.items) {
    const f = furniture(p.id);
    for (const s of f.seats ?? []) {
      const fx = p.flip ? f.w - 1 - s.x : s.x, px = p.flip ? f.w - 1 - s.px : s.px, face = (p.flip ? -s.face || 0 : s.face) as SeatSpot['face'];
      out.push({ x: p.x + fx, y: p.y + s.y, face, px: p.x + px, py: p.y + s.py, path: findPath(room, blocked, [doorX(room), 0], [p.x + fx, p.y + s.y]) });
    }
  }
  return out;
}

/** Points for every item, less for repeats, and a bonus for a style that comes together. */
export function cosiness(room: Room): { total: number; style: Style | null; bonus: number } {
  const seen: Record<string, number> = {}, styles: Partial<Record<Style, Set<string>>> = {};
  let sum = WALLS[room.wall].cosy + FLOORS[room.floor].cosy;
  for (const p of room.items) {
    const f = furniture(p.id), n = (seen[p.id] = (seen[p.id] ?? 0) + 1);
    sum += f.cosy * (n === 1 || f.seats ? 1 : n === 2 ? 0.6 : n === 3 ? 0.3 : 0.1);
    if (f.style) (styles[f.style] ??= new Set()).add(p.id);
  }
  let style: Style | null = null, most = 0;
  for (const s of Object.keys(STYLES) as Style[]) if ((styles[s]?.size ?? 0) > most) { most = styles[s]!.size; style = s; }
  const share = most >= 7 ? 0.35 : most >= 5 ? 0.22 : most >= 3 ? 0.1 : 0, bonus = Math.round(sum * share);
  return { total: Math.round(sum) + bonus, style: share ? style : null, bonus };
}
