import { describe, expect, it } from 'vitest';
import { SPECIES, SPECIES_IDS, type SpeciesId } from '../data/species';
import { BUTTONS } from './buttons';
import { buttonsOf } from './maps';
import { WISHES } from './wishes';
import { all, play, reach } from './playthrough';
import { blocked, kindAt } from './walk';

describe('the valley', () => {
  it('can be played from the first bed to the last star', async () => {
    const { run, tiles, used, exits, order } = await play();
    expect(run.flags).toMatchObject({ note1: 1, note2: 1, note3: 1, note4: 1, leise: 1, walzer: 1 });
    expect(Object.keys(all).filter((m) => !tiles[m])).toEqual([]);
    const missing = Object.values(all).flatMap((m) => [...m.npcs.map((n) => `${m.id}:${n.id}`), ...m.pickups.map((p) => p.id)]).filter((k) => !used.has(k));
    expect(missing).toEqual([]);
    expect(Object.values(all).flatMap((m) => m.exits.map((e) => `${m.id}>${e.to}`)).filter((k) => !exits.has(k))).toEqual([]);
    // Every wish can be granted, and every golden button can be walked to.
    expect(WISHES.filter((w) => run.flags[`w:${w.id}`] !== 9).map((w) => w.id)).toEqual([]);
    const buttons = Object.keys(all).flatMap((m) => buttonsOf(m).map((b) => ({ m, ...b })));
    expect(buttons).toHaveLength(BUTTONS); expect(buttons.filter((b) => !tiles[b.m].has(`${b.x},${b.y}`))).toEqual([]);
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
