import { KINDS, type Flags, type GameMap, type Kind } from './builder';

/** Everything about a map that decides where one can stand. Shared by the game and its tests. */
export interface Ground { map: GameMap; flags: Flags; /** 0: gates of group a are shut, 1: those of group b. */ gates: number; /** Tiles taken by what the player put there. */ extra?: Set<number> }

export const kindAt = (map: GameMap, x: number, y: number): Kind => (x < 0 || y < 0 || x >= map.w || y >= map.h ? 'leer' : KINDS[map.kind[y * map.w + x]]);
export function blocked({ map, flags, gates, extra }: Ground, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= map.w || y >= map.h || map.solid[y * map.w + x] || extra?.has(y * map.w + x)) return true;
  for (const g of map.gates) if (g.x === x && g.y === y) return (g.group === 'a') === (gates === 0);
  for (const t of map.things) if (t.when && t.solid && x >= t.x && x < t.x + t.w && y >= t.y && y < t.y + t.h && t.when(flags)) return true;
  return false;
}
const FLOW: Partial<Record<Kind, [number, number]>> = { 'strom-n': [0, -1], 'strom-s': [0, 1], 'strom-o': [1, 0], 'strom-w': [-1, 0] };
/** The next tile a slippery or flowing tile carries one to, or null where one stands on one's own feet. */
export function carried(g: Ground, x: number, y: number, dx: number, dy: number): [number, number] | null {
  const k = kindAt(g.map, x, y), flow = FLOW[k];
  if (flow) return blocked(g, x + flow[0], y + flow[1]) ? null : [x + flow[0], y + flow[1]];
  if (k !== 'eis' || (!dx && !dy) || blocked(g, x + dx, y + dy)) return null;
  return [x + dx, y + dy];
}
