import { describe, expect, it } from 'vitest';
import { SPECIES, SPECIES_IDS, STARTERS, type SpeciesId } from '../data/species';
import type { ItemId } from '../data/items';
import type { Flags, GameMap } from './builder';
import { maps } from './maps';
import type { Story } from './story-api';
import { blocked, carried, kindAt } from './walk';

const all = maps();
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
interface Run { flags: Flags; bag: Partial<Record<string, number>>; fought: Set<string>; met: Set<string> }

/** Plays the scripts without a screen: every fight is won, every question gets the first answer. */
function story(run: Run, map: GameMap): Story {
  const s: Story = {
    flags: run.flags, player: 'Test', team: [],
    say: async () => {}, read: async () => {}, ask: async () => 0,
    give: async (i, n = 1) => { run.bag[i] = (run.bag[i] ?? 0) + n; }, take: () => true, count: (i: ItemId) => run.bag[i] ?? 0,
    has: () => true, receive: async (id) => { run.met.add(id); },
    fight: async (id, _n, _w, t) => { run.fought.add(id); await t.won?.(s); return true; },
    meet: async (id) => { run.met.add(id); return 'caught'; },
    heal: async () => {}, shop: async () => {}, walk: async (id) => { if (id && !map.npcs.some((n) => n.id === id)) throw new Error(`${map.id}: ${id} is not here`); },
    face: (id) => { if (id && !map.npcs.some((n) => n.id === id)) throw new Error(`${map.id}: ${id} is not here`); },
    refresh: () => {}, wait: async () => {}, fade: async () => {}, go: async (to) => { expect(all[to], to).toBeDefined(); }, sound: () => {}, shake: () => {}, look: async () => {}, toggleGates: async () => {},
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
function reach(map: GameMap, flags: Flags, starts: string[]) {
  const back = new Map<string, string[]>(starts.map((s) => [s, []])), todo = [...starts], tiles = new Set<string>();
  while (todo.length) { const s = todo.pop()!; for (const k of next(map, flags, s, tiles)) { const from = back.get(k); if (from) from.push(s); else { back.set(k, [s]); todo.push(k); } } }
  return { tiles, back };
}

async function play() {
  const run: Run = { flags: {}, bag: {}, fought: new Set(), met: new Set() }, starts: Record<string, Set<string>> = { zuhause: new Set(['5,8,0']) }, tiles: Record<string, Set<string>> = {}, used = new Set<string>(), exits = new Set<string>();
  const order: string[] = [];
  for (let changed = true; changed;) {
    changed = false;
    for (const id of Object.keys(starts)) {
      const map = all[id], s = story(run, map), before = JSON.stringify(run.flags);
      if (!tiles[id]) { order.push(id); if (map.onEnter) await map.onEnter(s); if (map.town) run.flags[`ort:${id}`] = 1; }
      const { tiles: here } = reach(map, run.flags, [...starts[id]]); if (here.size !== tiles[id]?.size) changed = true; tiles[id] = here;
      const near = (x: number, y: number, w = 1, h = 1) => { for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) if (here.has(`${x + i},${y + j}`)) return true; return false; };
      for (const n of map.npcs.filter((n) => !n.when || n.when(run.flags))) if (near(Math.floor(n.x), Math.floor(n.y))) { const k = `${id}:${n.id}`; if (n.trainer) { if (!run.fought.has(k)) { run.fought.add(k); await n.trainer.won?.(s); } } else if (typeof n.talk === 'function') await n.talk(s); used.add(k); }
      for (const t of map.things) if (t.use && t.id !== 'hebel' && (!t.when || t.when(run.flags)) && near(t.x, t.y, t.w, t.h)) await t.use(s);
      for (const p of map.spots) if ((!p.when || p.when(run.flags)) && near(p.x, Math.floor(p.y), p.w, Math.ceil(p.h))) await p.run(s);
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

describe('the valley', () => {
  it('can be played from the first bed to the last star', async () => {
    const { run, tiles, used, exits, order } = await play();
    expect(run.flags).toMatchObject({ note1: 1, note2: 1, note3: 1, note4: 1, leise: 1, walzer: 1 });
    expect(Object.keys(all).filter((m) => !tiles[m])).toEqual([]);
    const missing = Object.values(all).flatMap((m) => [...m.npcs.map((n) => `${m.id}:${n.id}`), ...m.pickups.map((p) => p.id)]).filter((k) => !used.has(k));
    expect(missing).toEqual([]);
    expect(Object.values(all).flatMap((m) => m.exits.map((e) => `${m.id}>${e.to}`)).filter((k) => !exits.has(k))).toEqual([]);
    // Every guild opens the way to the next one.
    const at = (id: string) => order.indexOf(id);
    for (const [a, b] of [['gilde-1', 'raschelwald'], ['gilde-2', 'brummhoehle'], ['gilde-3', 'windkamm'], ['gilde-4', 'stillmoor'], ['turm-3', 'sternenwiese']]) expect(at(a), `${a} before ${b}`).toBeLessThan(at(b));
  });
  it('never puts anyone inside a wall and never throws them straight back out', () => {
    for (const m of Object.values(all)) for (const e of m.exits) {
      const to = all[e.to], x = Math.floor(e.tx), y = Math.floor(e.ty), g = { map: to, flags: { walzer: 1 }, gates: 0 };
      expect(blocked(g, x, y), `${m.id} > ${e.to}`).toBe(false);
      for (const o of to.exits) expect(e.tx + 0.3 > o.x && e.tx - 0.3 < o.x + o.w && e.ty + 0.35 > o.y && e.ty - 0.35 < o.y + o.h, `${m.id} > ${e.to} lands on the way to ${o.to}`).toBe(false);
      expect(to.exits.some((o) => o.to === m.id), `${e.to} leads back to ${m.id}`).toBe(true);
    }
    for (const m of Object.values(all)) if (m.town) expect(blocked({ map: m, flags: {}, gates: 0 }, Math.floor(m.town.x), Math.floor(m.town.y)), m.id).toBe(false);
  });
  it('has no puzzle one can get stuck in', () => {
    for (const id of ['gilde-1', 'gilde-2', 'gilde-3', 'gilde-4', 'turm-1', 'turm-2', 'windkamm', 'flockenau']) {
      const m = all[id], from = Object.values(all).flatMap((o) => o.exits.filter((e) => e.to === id).map((e) => `${Math.floor(e.tx)},${Math.floor(e.ty)},0`));
      const { back } = reach(m, { walzer: 1, riss: 1, pscht2: 1 }, from), safe = new Set([from[0]]), todo = [from[0]];
      while (todo.length) for (const k of back.get(todo.pop()!)!) if (!safe.has(k)) { safe.add(k); todo.push(k); }
      expect([...back.keys()].filter((k) => !safe.has(k)), id).toEqual([]);
    }
  });
  it('lets every creature be found', () => {
    const wild = new Set<SpeciesId>(['walzer', 'pssst', 'aurorabe']);
    for (const m of Object.values(all)) { for (const w of m.wild) wild.add(w[0]); if (m.wild.length) expect(m.tall.some(Boolean), m.id).toBe(true); }
    for (let n = 0; n !== wild.size;) { n = wild.size; for (const id of [...wild]) { const e = SPECIES[id].evo; if (e) wild.add(e.to); } }
    expect(SPECIES_IDS.filter((id) => !wild.has(id))).toEqual([]);
  });
  it('keeps people out of walls and water', () => {
    for (const m of Object.values(all)) for (const n of m.npcs) {
      const x = Math.floor(n.x), y = Math.floor(n.y);
      expect(m.solid[y * m.w + x], `${m.id}: ${n.id}`).toBe(0); expect(kindAt(m, x, y), `${m.id}: ${n.id}`).not.toBe('wasser');
    }
  });
});
