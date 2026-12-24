import { describe, expect, test } from 'vitest';
import type { ClassId } from './data';
import { Race } from './race';
import { buildTrack, GAP } from './track';
import { TRACKS } from './tracks';

/** A whole field of bots, the player included. */
function run(track: string, cls: ClassId, seed = 3) {
  const r = new Race({ track, cls, racer: 'kruemel', body: 'seifenkiste', mode: 'race', seed }); let falls = 0, lost = 0;
  r.me.human = false; r.me.skill = 0.7;
  while (r.karts.some((k) => !k.finish) && r.time < 240) { r.step(1 / 60); falls += r.events.filter((e) => e.t === 'fall').length; lost = Math.max(lost, ...r.karts.map((k) => k.lost)); r.events.length = 0; }
  return { r, falls, lost };
}

describe.each(TRACKS.map((t) => t.id))('%s', (id) => {
  test('never runs into itself', () => {
    const m = buildTrack(TRACKS.find((t) => t.id === id)!).main, n = m.x.length, gap = Math.ceil(45 / (m.len / n));
    for (let i = 0; i < n; i += 3) for (let j = i + gap; j < n; j += 3) {
      if (n - (j - i) < gap || Math.abs(m.y[i] - m.y[j]) > 4) continue;
      expect(Math.hypot(m.x[i] - m.x[j], m.z[i] - m.z[j]), `${i} and ${j}`).toBeGreaterThan(m.half[i] + m.half[j]);
    }
  });
  test('gets everybody home, both ways around and at both ends of the speed range', () => {
    for (const cls of ['ruhig', 'spiegel'] as const) {
      const { r, falls, lost } = run(id, cls), times = r.karts.map((k) => k.finish);
      expect(Math.min(...times), cls).toBeGreaterThan(50);
      expect(Math.max(...times), cls).toBeLessThan(160);
      // The field stays together, so the player always has company.
      expect(Math.max(...times) - Math.min(...times)).toBeLessThan(22);
      expect(falls).toBeLessThan(9); expect(lost).toBeLessThan(2.5);
    }
  }, 40000);
  test('keeps coins, boxes and pads on the road', () => {
    const t = buildTrack(TRACKS.find((x) => x.id === id)!);
    for (const o of [...t.coins, ...t.pads]) { const p = t.paths[o.path]; expect(Math.abs(o.lat)).toBeLessThan(p.sample(p.half, o.s)); expect(p.flag(o.s) & GAP).toBe(0); }
    for (const b of t.boxes) { expect(Math.abs(b.lat)).toBeLessThan(t.main.sample(t.main.half, b.s)); expect(t.main.flag(b.s) & GAP).toBe(0); }
  });
});
