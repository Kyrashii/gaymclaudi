import { expect, test } from 'vitest';
import { think } from './bot';
import { CHAPTER, MISSIONS, seedOf, type Mission } from './missions';
import { Race } from './race';

/** Drives an exam like somebody who looks ahead but does not aim perfectly. */
function take(m: Mission, skill: number, aim = true) {
  const r = new Race({ track: m.track, cls: m.cls, racer: 'kruemel', body: 'seifenkiste', mode: 'exam', mission: m.id, sky: m.sky, seed: seedOf(m.id) }), k = r.me, p = r.track.main; k.skill = skill;
  const ahead = (s: number) => (((s - k.s) % p.len) + p.len) % p.len;
  while (!k.finish && r.time < 200) {
    let to: number | null = null; k.bot.branch = -1;
    if (m.kind === 'tore') { const g = r.job!.gates[r.job!.next]; if (g && g.s - k.prog < 45) to = g.lat; }
    if (m.kind === 'taler') { let best = 40; r.track.coins.forEach((c, i) => { const f = ahead(c.s); if (!r.coins[i] && f > 1.5 && f < best) { best = f; to = c.lat; } }); }
    if (m.kind === 'marmelade') {
      const jam = r.ents.map((e) => ({ f: ahead(e.s), lat: e.lat })).filter((e) => e.f > 1 && e.f < 24), first = Math.min(...jam.map((e) => e.f)), row = jam.filter((e) => e.f < first + 2), room = p.sample(p.half, k.s) - 1.5; let best = -9;
      if (row.length) for (let l = -room; l <= room; l += 0.3) { const free = Math.min(...row.map((e) => Math.abs(e.lat - l))) - Math.abs(l - k.lat) * 0.08; if (free > best) { best = free; to = l; } }
    }
    if (to !== null && aim) { k.bot.think = 1; k.bot.lat = to - p.sample(p.line, p.wrapS(k.s + 6 + k.v * 0.42)); }
    const d = think(r, k, 1 / 60); r.input = { ...d, use: m.kind === 'duell' && d.use, drift: d.drift && m.kind !== 'marmelade' && m.kind !== 'tore' }; r.step(1 / 60); r.events.length = 0;
  }
  return r.grade();
}

test('every exam can be passed, and the ones with a clear aim ask for that aim', () => {
  for (const m of MISSIONS.filter((x) => x.kind !== 'duell')) expect(Math.max(take(m, 0.6).stars, take(m, 1).stars), m.id).toBeGreaterThan(0);
  const stars = (aim: boolean) => MISSIONS.filter((m) => ['tore', 'taler', 'marmelade'].includes(m.kind)).reduce((n, m) => n + take(m, 1, aim).stars, 0);
  expect(stars(true)).toBeGreaterThan(stars(false) * 1.6);
}, 60000);

test('each chapter opens before the earlier ones are perfect', () => {
  const cups = Object.keys(CHAPTER) as (keyof typeof CHAPTER)[];
  cups.forEach((c, i) => expect(CHAPTER[c]).toBeLessThanOrEqual(MISSIONS.filter((m) => cups.indexOf(m.cup) < i).length * 3 * 0.7));
});
