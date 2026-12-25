import { STARTERS } from '../data/species';
import type { ItemId } from '../data/items';
import type { Flags, GameMap, TrainerDef } from './builder';
import { maps } from './maps';
import type { Story } from './story-api';
import { blocked, carried } from './walk';

/* For the tests: plays the whole story without a screen. */
export const all = maps();
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
export interface Run { flags: Flags; bag: Partial<Record<string, number>>; fought: Set<string>; met: Set<string>; onFight?: (id: string, t: TrainerDef, map: GameMap) => void; onMap?: (map: GameMap) => void }

/** Plays the scripts without a screen: every fight is won, every question gets the first answer. */
function story(run: Run, map: GameMap): Story {
  const s: Story = {
    flags: run.flags, player: 'Test', team: [],
    say: async () => {}, read: async () => {}, ask: async (q) => (q.includes('Witz') ? 2 : 0), find: async () => {}, yarn: async () => true, heim: async () => {}, post: async () => {}, wish: async (id, step) => { run.flags[`w:${id}`] = step; },
    give: async (i, n = 1) => { run.bag[i] = (run.bag[i] ?? 0) + n; }, take: () => true, count: (i: ItemId) => run.bag[i] ?? 0,
    has: () => true, receive: async (id) => { run.met.add(id); },
    fight: async (id, _n, _w, t) => { if (!run.fought.has(id)) run.onFight?.(id, t, map); run.fought.add(id); await t.won?.(s); return true; },
    meet: async (id) => { run.met.add(id); return 'caught'; },
    heal: async () => {}, shop: async () => {}, walk: async (id) => { if (id && !map.npcs.some((n) => n.id === id)) throw new Error(`${map.id}: ${id} is not here`); },
    face: (id) => { if (id && !map.npcs.some((n) => n.id === id)) throw new Error(`${map.id}: ${id} is not here`); },
    refresh: () => {}, wait: async () => {}, fade: async () => {}, go: async (to) => { if (!all[to]) throw new Error(`there is no ${to}`); }, sound: () => {}, shake: () => {}, look: async () => {}, toggleGates: async () => {},
    starter: async () => STARTERS[0], note: async () => {}, credits: async () => {}, tower: async () => {}, travel: async () => {}, save: () => {},
  };
  return s;
}
/** The places one step leads to from a place, with gates, currents and ice; `tiles` collects what one passes. */
function next(map: GameMap, flags: Flags, state: string, tiles: Set<string>) {
  const [x, y, gates] = state.split(',').map(Number), g = { map, flags, gates }, out: string[] = [];
  tiles.add(`${x},${y}`);
  if (map.gates.length) for (const t of map.things) if (t.id === 'hebel' && Math.abs(t.x - x) + Math.abs(t.y - y) === 1) out.push(`${x},${y},${1 - gates}`);
  for (const [dx, dy] of DIRS) {
    let a = x + dx, b = y + dy; if (blocked(g, a, b)) continue;
    for (let n = 0; n < 200; n++) { tiles.add(`${a},${b}`); const to = carried(g, a, b, dx, dy); if (!to) break; [a, b] = to; }
    out.push(`${a},${b},${gates}`);
  }
  return out;
}
export function reach(map: GameMap, flags: Flags, starts: string[]) {
  const back = new Map<string, string[]>(starts.map((s) => [s, []])), todo = [...starts], tiles = new Set<string>();
  while (todo.length) { const s = todo.pop()!; for (const k of next(map, flags, s, tiles)) { const from = back.get(k); if (from) from.push(s); else { back.set(k, [s]); todo.push(k); } } }
  return { tiles, back };
}

export async function play(hooks: Pick<Run, 'onFight' | 'onMap'> = {}) {
  const run: Run = { flags: {}, bag: {}, fought: new Set(), met: new Set(), ...hooks }, starts: Record<string, Set<string>> = { zuhause: new Set(['5,8,0']) }, tiles: Record<string, Set<string>> = {}, used = new Set<string>(), exits = new Set<string>();
  const order: string[] = [];
  for (let changed = true; changed;) {
    changed = false;
    for (const id of Object.keys(starts)) {
      const map = all[id], s = story(run, map), before = JSON.stringify(run.flags);
      if (!tiles[id]) { order.push(id); run.onMap?.(map); if (map.onEnter) await map.onEnter(s); if (map.town) run.flags[`ort:${id}`] = 1; }
      const { tiles: here } = reach(map, run.flags, [...starts[id]]); if (here.size !== tiles[id]?.size) changed = true; tiles[id] = here;
      const near = (x: number, y: number, w = 1, h = 1) => { for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) if (here.has(`${x + i},${y + j}`)) return true; return false; };
      for (const n of map.npcs.filter((n) => !n.when || n.when(run.flags))) if (near(Math.floor(n.x), Math.floor(n.y))) { const k = `${id}:${n.id}`; if (n.trainer) { if (!run.fought.has(k)) { run.onFight?.(k, n.trainer, map); run.fought.add(k); run.flags[`t:${k}`] = 1; await n.trainer.won?.(s); } else await n.trainer.then?.(s); } else if (typeof n.talk === 'function') await n.talk(s); used.add(k); }
      for (const t of map.things) if (t.use && t.id !== 'hebel' && (!t.when || t.when(run.flags)) && near(t.x, t.y, t.w, t.h)) await t.use(s);
      for (const p of map.spots) if ((!p.when || p.when(run.flags)) && near(p.x, Math.floor(p.y), p.w, Math.ceil(p.h))) await p.run(s);
      for (const b of map.berries) if (!used.has(b.id) && near(b.x, b.y)) { used.add(b.id); run.bag.beere = (run.bag.beere ?? 0) + 2; }
      for (const p of map.pickups) if (near(p.x, p.y)) used.add(p.id);
      for (const e of map.exits) {
        // One has to be able to stand close enough to trip it.
        const hit = [...here].some((k) => { const [x, y] = k.split(',').map(Number); return x + 1 > e.x && x < e.x + e.w && y + 1 > e.y - 0.3 && y < e.y + e.h + 0.3; });
        if (!hit || (e.when && !e.when(run.flags))) continue;
        exits.add(`${id}>${e.to}`); const at = (starts[e.to] ??= new Set()), k = `${Math.floor(e.tx)},${Math.floor(e.ty)},0`; if (!at.has(k)) { at.add(k); changed = true; }
      }
      if (run.flags.walzer) for (const m of Object.values(all)) if (m.town) (starts[m.id] ??= new Set()).add(`${Math.floor(m.town.x)},${Math.floor(m.town.y)},0`);
      if (JSON.stringify(run.flags) !== before) changed = true;
    }
  }
  return { run, tiles, used, exits, order };
}
