import { describe, expect, it } from 'vitest';
import { Rng } from '@kit/math';
import { MOVES } from '../data/moves';
import { SPECIES_IDS, type SpeciesId } from '../data/species';
import { Battle, newBattle, type Action, type BattleState, type Event } from './battle';
import { alive, makeMon, maxHp, pickMoves } from './mon';

const team = (rng: Rng, ...l: [SpeciesId, number][]) => l.map(([id, lvl]) => makeMon(rng, id, lvl, '', { gifts: [1, 1, 1, 1], nature: 0, gold: undefined }));
/** One full turn without a screen, the way the director drives it. */
function turn(b: Battle, mine: Action, theirs: Action): Event[] {
  const ev: Event[] = [];
  if (!alive(b.mon('foe'))) ev.push(...b.act('foe', { t: 'switch', to: b.nextFoe() }));
  if (!alive(b.mon('me'))) ev.push(...b.act('me', { t: 'switch', to: b.s.me.team.findIndex(alive) }));
  for (const w of b.order(mine, theirs)) { if (b.s.over || !alive(b.mon('me')) || !alive(b.mon('foe'))) break; const a = w === 'me' ? mine : theirs; if (a.t !== 'move') ev.push(...b.act(w, a)); else { const k = b.wakes(w); ev.push(...k.ev); if (k.ok) ev.push(...b.strike(w, a.id, 1)); } }
  return [...ev, ...b.endTurn()];
}

describe('a fight', () => {
  it('ends for every pair of creatures, and nobody leaves the bounds', () => {
    for (let i = 0; i < 150; i++) {
      const rng = new Rng(900 + i), lvl = rng.int(5, 55), some = (): [SpeciesId, number] => [rng.pick(SPECIES_IDS), lvl], b = new Battle(newBattle('trainer', team(rng, some(), some()), team(rng, some(), some()), { seed: i + 1, wit: 0.8, potions: 1 }));
      b.start(); let n = 0;
      while (!b.check() && n++ < 200) { turn(b, b.think('me'), b.think('foe')); for (const s of [b.s.me, b.s.foe]) { expect(s.breath).toBeGreaterThanOrEqual(0); expect(s.breath).toBeLessThanOrEqual(5); for (const m of s.team) { expect(m.hp).toBeGreaterThanOrEqual(0); expect(m.hp).toBeLessThanOrEqual(maxHp(m)); } } }
      expect(b.s.over, `${b.s.me.team.map((m) => m.id)} against ${b.s.foe.team.map((m) => m.id)}`).toMatch(/won|lost/);
    }
  });
  it('lets a close friend hold on once, and a stranger never', () => {
    const last = (heart: number) => { let held = 0; for (let i = 0; i < 60; i++) { const rng = new Rng(i + 1), mine = team(rng, ['tulpino', 10]), b = new Battle(newBattle('trainer', mine, team(rng, ['kaminster', 50]), { seed: i + 1 })); mine[0].heart = heart; b.start(); b.strike('foe', 'glutbiss', 0); if (alive(mine[0])) { held += mine[0].hp === 1 ? 1 : 0; for (let k = 0; k < 9 && alive(mine[0]); k++) b.strike('foe', 'glutbiss', 0); expect(alive(mine[0])).toBe(false); } } return held; };
    expect(last(100)).toBeGreaterThan(15); expect(last(100)).toBeLessThan(45); expect(last(20)).toBe(0);
  });
  it('goes on exactly where a closed tab cut it off', () => {
    const rng = new Rng(3), b = new Battle(newBattle('trainer', team(rng, ['tulpino', 20], ['kuller', 20]), team(rng, ['flauderling', 20], ['munkel', 21]), { seed: 77, wit: 0.6 }));
    b.start(); for (let i = 0; i < 2; i++) turn(b, b.think('me'), b.think('foe'));
    const c = new Battle(JSON.parse(JSON.stringify(b.s)) as BattleState);
    for (let i = 0; i < 6 && !b.check(); i++) expect(turn(c, c.think('me'), c.think('foe'))).toEqual(turn(b, b.think('me'), b.think('foe')));
    expect(c.s).toEqual(b.s);
  });
  it('rewards the beat on both sides', () => {
    const hurt = (who: 'me' | 'foe', beat: 0 | 1 | 2) => { let sum = 0; for (let i = 0; i < 40; i++) { const rng = new Rng(5), b = new Battle(newBattle('wild', team(rng, ['kuller', 30]), team(rng, ['mooslamm', 30]), { seed: i + 1 })); const to = b.mon(who === 'me' ? 'foe' : 'me'), was = to.hp; b.strike(who, b.mon(who).moves[0], beat); sum += was - to.hp; } return sum; };
    expect(hurt('me', 2)).toBeGreaterThan(hurt('me', 1)); expect(hurt('me', 1)).toBeGreaterThan(hurt('me', 0));
    expect(hurt('foe', 2)).toBeLessThan(hurt('foe', 1)); expect(hurt('foe', 1)).toBeLessThan(hurt('foe', 0));
  });
  it('makes tired, trusting creatures easier to befriend', () => {
    const rng = new Rng(8), b = new Battle(newBattle('wild', team(rng, ['tulpino', 20]), team(rng, ['orkauz', 26]), { seed: 1 })), fit = b.chance('schleife');
    b.mon('foe').hp = 3; const weak = b.chance('schleife'); b.mon('foe').status = 'schlaf'; const asleep = b.chance('schleife'); b.act('me', { t: 'treat', id: 'beere' }); const fed = b.chance('schleife');
    expect(weak).toBeGreaterThan(fit); expect(asleep).toBeGreaterThan(weak); expect(fed).toBeGreaterThan(asleep); expect(b.chance('goldschleife')).toBeGreaterThanOrEqual(fed);
  });
});
it('gives every creature a free attack that hurts, at any level', () => {
  for (const id of SPECIES_IDS) for (let l = 2; l <= 60; l += 2) { const m = pickMoves(id, l); expect(m.some((x) => MOVES[x].cost === 0 && MOVES[x].power > 0), `${id} ${l}`).toBe(true); }
});
