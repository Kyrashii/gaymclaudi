import { describe, expect, it } from 'vitest';
import { play } from './ai';
import { Battle, pairOf, recruit } from './battle';
import { HERO_ORDER } from './data';
import { PAIRS } from './friends';
import { NUTS, nutSetup } from './nuts';

describe('riddles', () => {
  it('can all be cracked the way the hints say, and nobody is hurt too much', () => {
    for (const q of NUTS) {
      const b = new Battle(nutSetup(q)), team = b.heroes;
      for (const [who, skill, tile] of q.way) expect(skill ? b.act(team[who], skill, tile) : b.move(team[who], tile), `${q.id} ${q.name}: ${skill || 'walk'} to ${tile}`).toBe(true);
      expect([q.id, b.s.phase, b.s.downs]).toEqual([q.id, 'won', []]);
    }
  });
  it('need more than hitting whatever is near', () => {
    for (const q of NUTS) { const b = new Battle(nutSetup(q)); play(b); expect([q.id, b.s.phase]).toEqual([q.id, 'hero']); }
  });
});

describe('friends', () => {
  const pair = (bonds?: Record<string, number>) => new Battle({ mission: { id: 'x', name: '', level: 5, goal: { t: 'alle' }, squad: 2, par: 5, map: ['. @ .', '. A .', '. @ .'], who: { A: ['klammer', 'fest', 9] } }, squad: [recruit('oskar', 5), recruit('rums', 5)], seed: 1, bonds });
  it('join in when they have a foe between them, and grow closer by it', () => {
    const run = (bonds?: Record<string, number>) => { const b = pair(bonds), [bear] = b.heroes, [crab] = b.foes; b.act(bear, 'tatze', b.i(1, 1)); return { lost: crab.max - crab.hp, near: b.s.near }; };
    const plain = run(), close = run({ [pairOf('rums', 'oskar')]: 3 });
    expect(close.lost).toBeGreaterThan(plain.lost);
    expect(plain.near).toEqual({ 'oskar+rums': 2 });
  });
  it('have a talk for every pair', () => {
    expect(PAIRS).toHaveLength((HERO_ORDER.length * (HERO_ORDER.length - 1)) / 2);
    expect(PAIRS.filter((p) => p.lines.length < 3).map((p) => p.id)).toEqual([]);
  });
});
