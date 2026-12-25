import { parseNotes } from '@kit/audio';
import { describe, expect, it } from 'vitest';
import nights from './data/naechte.json';
import { LEVELS } from './data/levels';
import times from './data/zeiten.json';
import { mirrored, parse, type LevelDef } from './sim/level';
import { solve } from './sim/solver';
import { World } from './sim/world';
import { SONGS } from './sound';

const room = (map: string, more: Partial<LevelDef> = {}): LevelDef => ({ id: 't', name: '', floor: 0, order: ['keks'], loot: ['nuss'], guards: [], map, ...more });
const run = (w: World, s: number, x = 0, y = 0) => { for (let i = 0; i < s * 60; i++) w.step(1 / 60, { x, y }); };

// All thirty take a while; `tools/pruefe.ts` does them after every change to a map or a guard.
it.each(['a3', 'b2', 'c2', 'd4', 'e3', 'f4'])('flat %s can be emptied unseen in the stored time', (id) => {
  const r = solve(LEVELS.find((l) => l.id === id)!);
  expect(r.ok && r.seen === 0).toBe(true);
  expect(Math.abs(r.time - (times as Record<string, number>)[id])).toBeLessThan(2);
});
it('a stored night can be emptied unseen the other way round too', () => {
  for (const n of [5, 60, 110]) expect(solve(mirrored({ ...nights[n], id: 'n', name: '' } as unknown as LevelDef)).ok).toBe(true);
});
it('every flat on the house plan and in the night can be read', () => { for (const l of [...LEVELS, ...(nights as unknown as LevelDef[])]) expect(parse(l).loot.length).toBeGreaterThan(1); expect(Object.keys(times)).toHaveLength(LEVELS.length); });

describe('the rules of the night', () => {
  const hall = `
############
#@........$#
#..........#
#a.......*.#
############`;
  it('a cup hides whoever stands still, and only then', () => {
    const seen = (cup: boolean) => { const w = new World(room(hall, { guards: [{ k: 'katze', r: 'a', face: 'E' }] })); Object.assign(w.hero, { x: 80, y: 56, px: 80, py: 56, cup, still: 1 }); run(w, 4); return w.seen; };
    expect(seen(true)).toBe(0); expect(seen(false)).toBeGreaterThan(0);
  });
  it('running wakes a sleeper that sneaking does not', () => {
    const woke = (x: number) => { const w = new World(room(hall, { guards: [{ k: 'katze', r: 'a', asleep: true }] })); run(w, 0.8, x); return w.guards[0].mood !== 'ruhig'; };
    expect(woke(0.5)).toBe(false); expect(woke(1)).toBe(true);
  });
  it('being caught puts everything back and ends nothing', () => {
    const w = new World(room(hall, { guards: [{ k: 'katze', r: 'a', face: 'E' }] })); w.treats[0].state = 'backe'; w.hero.cheeks = [0]; Object.assign(w.hero, { x: 60, y: 56 }); w.guards[0].sure = 1;
    run(w, 6);
    expect(w.caught).toBe(1); expect(w.hero.cheeks).toEqual([]); expect(w.treats.every((t) => t.state === 'da')).toBe(true);
  });
  it('a flat goes on from a save as if nothing had happened', () => {
    const l = LEVELS.find((q) => q.id === 'c4')!, a = new World(l); run(a, 5, 0, 0.5);
    const b = new World(l).restore(JSON.parse(JSON.stringify(a.plain()))); run(a, 5, 0.5); run(b, 5, 0.5);
    expect(JSON.stringify(b.plain())).toBe(JSON.stringify(a.plain()));
  });
});

it('the voices of a song stay together', () => {
  SONGS.forEach((s, i) => { const beats = s.tracks.map((t) => parseNotes(t.notes).length / (t.steps ?? 4)), long = Math.max(...beats); for (const b of beats) expect(long % b, `song ${i}`).toBe(0); });
});
