import { expect, test } from 'vitest';
import { openSave } from '@kit/save';
import { parseNotes } from '@kit/audio';
import { FRESH, Progress, type Trip } from './progress';
import { MEDALS } from './sim/medals';
import { PIECES, STAGES } from './sim/stages';
import { FIGURES, SHIPS, WORLD_IDS } from './sim/data';
import { SONGS } from './sound';
import type { World } from './sim/world';

const fresh = () => new Progress(openSave('t', FRESH, {}, null));
const trip = (o: Partial<Trip> = {}): Trip => ({ mode: 'flug', stage: 'staub-1', hard: false, seed: 1, ship: 'wanda', scent: 'keiner', patched: false, ...o });
const flown = (o: Partial<World>) => ({ phase: 'won', dust: 10, graze: 0, groups: 0, time: 60, swapped: 0, gold: [], score: 0, hits: 1, section: 5, ...o }) as World;

test('star pieces count even when the flight is lost, but only once', () => {
  const p = fresh();
  expect(p.finish(flown({ phase: 'dead', gold: [0, 2] }), trip()).fresh).toEqual([0, 2]);
  expect(p.finish(flown({ gold: [2, 1] }), trip()).fresh).toEqual([1]);
  expect(p.pieces).toBe(3);
});
test('flights, worlds and the hard round open one after the other', () => {
  const p = fresh(), open = () => STAGES.filter((s) => p.open(s)).map((s) => s.id);
  expect(open()).toEqual(['staub-1']);
  p.finish(flown({ phase: 'dead' }), trip()); expect(open()).toHaveLength(1);
  for (const n of [1, 2, 3, 4]) p.finish(flown({}), trip({ stage: `staub-${n}` }));
  expect(open().at(-1)).toBe('milch-1'); expect(p.data.scents).toContain('lavendel');
});
test('a restarted flight opens the next one but wins no medal', () => {
  const p = fresh(), r = p.finish(flown({ score: 1e6 }), trip({ patched: true }));
  expect([r.medal, p.medal('staub-1'), p.log('staub-1').done]).toEqual([0, 0, true]);
});
test('every ship is within reach and every flight has medals and every star picture enough points', () => {
  for (const s of Object.values(SHIPS)) expect(s.needs).toBeLessThan(PIECES);
  for (const s of STAGES) { const [a, b, c] = MEDALS[s.id]; expect(a < b && b < c, s.id).toBe(true); }
  for (const w of WORLD_IDS) { const f = FIGURES[w]; expect(f.points.length).toBe(STAGES.filter((s) => s.world === w).reduce((n, s) => n + s.pieces, 0)); expect(Math.max(...f.lines.flat())).toBeLessThan(f.points.length); }
});
test('all voices of a song are equally long, otherwise they drift apart', () => {
  for (const [name, song] of Object.entries(SONGS)) { const beats = song.tracks.map((t) => parseNotes(t.notes).length / (t.steps ?? 4)); const longest = Math.max(...beats); for (const b of beats) expect(longest % b, name).toBe(0); }
});
