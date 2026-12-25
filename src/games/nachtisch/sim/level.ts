/** Text maps and what they mean. Nothing in here changes while a level is played. */
export const T = 16;

export type Kind = 'katze' | 'robo' | 'papagei' | 'dackel' | 'zwerg' | 'eule' | 'geist';
export interface GuardDef {
  k: Kind;
  /** Letters on the map in walking order, a digit behind one is the wait in seconds: 'a b2 c b'. */
  r: string;
  /** Where somebody without a way looks, one after the other: 'S', 'EW'. */
  face?: string;
  /** Sees nothing, wakes up from noise. */
  asleep?: boolean;
}
export interface LevelDef {
  id: string; name: string;
  /** 0 to 5, from the ground floor to the attic. */
  floor: number;
  /**
   * # wall, . floor, `,` carpet (silent), : tiles (loud), ! creaking board, ~ puddle,
   * T tall furniture, U furniture to hide under, L low thing (in the way, but not in sight), + lamp,
   * @ the hole home, O and Q mouse holes in pairs, D and E doors with their buttons P and B,
   * % egg timer, & wind-up duck, = light switch, $ ordered treat, * other treats, 1-9 tips, a-z points of the rounds.
   */
  map: string;
  guards: GuardDef[];
  order: string[];
  loot?: string[];
  tips?: string[];
  /** Only the lamps give light; guards see less far outside of it. */
  dark?: boolean;
}

export interface Spot { x: number; y: number }
export interface Level {
  def: LevelDef; w: number; h: number;
  /** One character per tile, floor under everything that stands on it. */
  tiles: string[]; ground: string[];
  home: Spot;
  loot: (Spot & { id: string; order: boolean })[];
  points: Record<string, Spot>;
  holes: Record<number, number>;
  doors: { i: number; key: string }[]; plates: { i: number; key: string }[];
  clocks: number[]; ducks: number[]; lamps: number[]; switches: { i: number; lamp: number }[];
  tips: { i: number; text: string }[];
}

const GROUND = '.,:!~';
export const mid = (i: number, w: number): Spot => ({ x: (i % w) * T + 8, y: Math.floor(i / w) * T + 8 });

const cache = new WeakMap<LevelDef, Level>();
export function parse(def: LevelDef): Level {
  const old = cache.get(def);
  if (old) return old;
  const rows = def.map.replace(/^\n+|\s+$/g, '').split('\n').map((r) => r.trimEnd()), w = Math.max(...rows.map((r) => r.length)), h = rows.length;
  const tiles: string[] = [], ground: string[] = [], L: Level = { def, w, h, tiles, ground, home: { x: 0, y: 0 }, loot: [], points: {}, holes: {}, doors: [], plates: [], clocks: [], ducks: [], lamps: [], switches: [], tips: [] };
  const open: Record<string, number> = {}, orders = [...def.order], rest = def.loot ?? [];
  let extra = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, c = rows[y][x] ?? '#', at = mid(i, w);
    const near = [rows[y][x - 1], rows[y][x + 1], rows[y - 1]?.[x], rows[y + 1]?.[x], '.'].find((q) => q && ',:.'.includes(q))!;
    ground[i] = GROUND.includes(c) ? c : near;
    tiles[i] = c;
    if (/[a-z]/.test(c)) { L.points[c] = at; tiles[i] = near; }
    else if (/[1-9]/.test(c)) { L.tips.push({ i, text: def.tips?.[Number(c) - 1] ?? '' }); tiles[i] = near; }
    else if (c === '@') { L.home = at; }
    else if (c === '$') { const id = orders.shift(); if (!id) throw new Error(`${def.id}: more $ than orders`); L.loot.push({ ...at, id, order: true }); tiles[i] = near; }
    else if (c === '*') { L.loot.push({ ...at, id: rest[extra++ % rest.length] ?? 'keks', order: false }); tiles[i] = near; }
    else if (c === 'O' || c === 'Q') { if (c in open) { L.holes[i] = open[c]; L.holes[open[c]] = i; delete open[c]; } else open[c] = i; }
    else if (c === 'D' || c === 'E') L.doors.push({ i, key: c });
    else if (c === 'P' || c === 'B') { L.plates.push({ i, key: c === 'P' ? 'D' : 'E' }); }
    else if (c === '%') L.clocks.push(i);
    else if (c === '&') { L.ducks.push(i); tiles[i] = near; }
    else if (c === '+') L.lamps.push(i);
    else if (c === '=') L.switches.push({ i, lamp: -1 });
  }
  if (orders.length) throw new Error(`${def.id}: ${orders.length} orders have no $`);
  if (Object.keys(open).length) throw new Error(`${def.id}: a mouse hole leads nowhere`);
  if (!L.home.x) throw new Error(`${def.id}: no way home`);
  for (const s of L.switches) { const a = mid(s.i, w); s.lamp = L.lamps.map((l, n) => ({ n, d: Math.hypot(mid(l, w).x - a.x, mid(l, w).y - a.y) })).sort((p, q) => p.d - q.d)[0].n; }
  for (const g of def.guards) for (const p of route(g)) if (!L.points[p.at]) throw new Error(`${def.id}: no point ${p.at} on the map`);
  cache.set(def, L);
  return L;
}

export const route = (g: GuardDef) => g.r.trim().split(/\s+/).map((s) => ({ at: s[0], wait: s.length > 1 ? Number(s.slice(1)) : 0.7 }));
const FACES: Record<string, number> = { E: 0, S: Math.PI / 2, W: Math.PI, N: -Math.PI / 2 };
export const faces = (g: GuardDef) => [...(g.face ?? 'S')].map((c) => FACES[c]);

/** Mirrored left to right, so a stored night looks new. */
export function mirrored(def: LevelDef): LevelDef {
  const rows = def.map.replace(/^\n+|\s+$/g, '').split('\n'), w = Math.max(...rows.map((r) => r.length));
  return { ...def, id: `${def.id}~`, map: rows.map((r) => [...r.padEnd(w, '#')].reverse().join('')).join('\n'), guards: def.guards.map((g) => ({ ...g, face: g.face?.replace(/[EW]/g, (c) => (c === 'E' ? 'W' : 'E')) })) };
}
