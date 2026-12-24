import { expect, test } from 'vitest';
import { parseNotes } from '@kit/audio';
import { SONGS } from './sound';

test('every voice of a song has the same length, so nothing drifts apart', () => {
  for (const [name, song] of Object.entries(SONGS)) {
    const beats = song.tracks.map((t) => parseNotes(t.notes).length / (t.steps ?? 4)), most = Math.max(...beats);
    for (const [i, b] of beats.entries()) expect(most % b, `${name}, track ${i}: ${b} of ${most} beats`).toBe(0);
  }
});
