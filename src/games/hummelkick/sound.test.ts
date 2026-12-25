import { expect, test } from 'vitest';
import { parseNotes } from '@kit/audio';
import { LIEDER } from './sound';

test('all tracks of a song have the same length, so the loop stays together', () => {
  for (const [name, l] of Object.entries(LIEDER)) { const bars = l.tracks.map((t) => parseNotes(t.notes).length / (t.steps ?? 4) / 4), max = Math.max(...bars); for (const b of bars) expect(max % b, name).toBe(0); }
});
