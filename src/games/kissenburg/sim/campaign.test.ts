import { describe, expect, it } from 'vitest';
import { play, think } from './ai';
import { Battle, recruit, stars, type Recruit } from './battle';
import { HERO_ORDER, MAX_LEVEL, PATCHES, TALENT_LEVELS, type HeroId } from './data';
import { MISSIONS } from './maps';

/** Plays the whole campaign once: no replays, no shop until the first buttons are there, talents picked blindly. */
export function campaign(seed: number, log?: (line: string) => void, hard = false) {
  const box = new Map<HeroId, Recruit>([['oskar', recruit('oskar')], ['lotte', recruit('lotte')]]), out: { id: string; won: boolean; rounds: number; tries: number; stars: number }[] = [];
  let buttons = 0;
  for (const m of MISSIONS) {
    let b!: Battle, tries = 0;
    for (; tries < 4; ) {
      tries++;
      const squad = [...box.values()].filter((h) => !m.cast || m.cast.includes(h.id)).sort((a, c) => c.level * 100 + c.xp - a.level * 100 - a.xp).slice(0, m.squad);
      b = new Battle({ mission: m, squad, seed: seed + tries, hard });
      while (!b.ended && b.s.round < 30) { play(b); if (!b.ended) b.endPhase(think); }
      if (b.s.phase === 'won') break;
      // Even a lost night teaches something.
      for (const h of b.heroes) Object.assign(box.get(h.kind as HeroId) ?? {}, { level: h.level, xp: h.xp });
    }
    for (const h of b.heroes) { const r = box.get(h.kind as HeroId); if (r) Object.assign(r, { level: h.level, xp: h.xp }); }
    if (m.joins && !box.has(m.joins)) box.set(m.joins, recruit(m.joins, m.level));
    // The fort: those who stayed at home catch up, new talents, new patches.
    buttons += b.s.got.knopf + 2;
    for (const r of box.values()) {
      if (r.level < m.level) { r.level = m.level; r.xp = 0; }
      r.xp += 25; if (r.xp >= 100 && r.level < MAX_LEVEL) { r.xp -= 100; r.level++; }
      TALENT_LEVELS.forEach((l, i) => { if (r.level >= l) r.talents[i] ??= (seed + i) % 2; });
      if (!r.patches.length && buttons >= 4) { r.patches = [['leder', 'cord'][(seed + r.level) % 2]]; buttons -= PATCHES[r.patches[0]].cost; }
    }
    const res = { id: m.id, won: b.s.phase === 'won', rounds: b.s.round, tries, stars: stars(b).filter(Boolean).length };
    out.push(res);
    log?.(`${m.id} ${res.won ? 'won ' : 'LOST'} tries ${tries} rounds ${b.s.round}/${m.par} stars ${res.stars} out ${b.s.downs.join('+') || '-'} buttons ${b.s.got.knopf} levels ${HERO_ORDER.filter((h) => box.has(h)).map((h) => box.get(h)!.level).join(' ')}`);
  }
  return out;
}

describe('campaign', () => {
  it('can be finished without replaying old nights', () => {
    const lines: string[] = [], runs = campaign(1, (l) => lines.push(l));
    if (process.env.LOG) console.log(lines.join('\n'));
    expect(runs.filter((r) => !r.won).map((r) => r.id)).toEqual([]);
  });
});
