import { describe, expect, it } from 'vitest';
import { Rng } from '@kit/math';
import { SPECIES, STARTERS, type SpeciesId } from '../data/species';
import { effect } from '../data/types';
import { TEAM } from '../state';
import type { GameMap } from '../world/builder';
import { play } from '../world/playthrough';
import { Battle, newBattle, reward, type Beat } from './battle';
import { alive, canEvolve, evolve, gainXp, heal, makeMon, maxHp, type Mon } from './mon';

interface Log { id: string; foes: number; mine: number; tries: number; left: number }

/** A player of modest skill: hits the beat half of the time, never uses the bag, fights a few wild ones on each road. */
async function journey(starter: SpeciesId, seed: number) {
  const rng = new Rng(seed), team: Mon[] = [], log: Log[] = []; let here: GameMap | null = null;
  const beat = (): Beat => (rng.chance(0.2) ? 2 : rng.chance(0.45) ? 1 : 0);
  const fight = (foes: Mon[], kind: 'wild' | 'trainer', wit: number, potions: number) => {
    const b = new Battle(newBattle(kind, team, foes, { seed: rng.int(1, 1e9), wit, potions })); b.start();
    for (let n = 0; !b.check() && n < 300; n++) {
      if (!alive(b.mon('foe'))) b.act('foe', { t: 'switch', to: b.nextFoe() });
      if (!alive(b.mon('me'))) { const d = SPECIES[b.mon('foe').id].types, best = team.map((m, i) => ({ i, m, v: Math.max(...SPECIES[m.id].types.map((t) => effect(t, d))) * m.lvl })).filter((q) => alive(q.m)).sort((x, y) => y.v - x.v)[0]; b.act('me', { t: 'switch', to: best.i }); }
      const mine = b.think('me'), theirs = b.think('foe');
      for (const w of b.order(mine, theirs)) { if (!alive(b.mon('me')) || !alive(b.mon('foe'))) break; const a = w === 'me' ? mine : theirs; if (a.t !== 'move') b.act(w, a); else if (b.wakes(w).ok) b.strike(w, a.id, beat()); }
      b.endTurn();
      if (!alive(b.mon('foe'))) for (const m of team) if (alive(m)) { const { learned } = gainXp(m, reward(b.mon('foe'), m, kind === 'trainer', b.s.fought.includes(m.uid))); for (const x of learned) if (!m.moves.includes(x)) m.moves[rng.int(1, 3)] = x; }
    }
    const left = team.reduce((s, m) => s + m.hp, 0) / team.reduce((s, m) => s + maxHp(m), 0), won = b.s.over === 'won';
    for (const m of team) { while (canEvolve(m)) evolve(m); heal(m); }
    return { won, left };
  };
  const stroll = (n: number) => { const map = here!; for (let i = 0; i < n; i++) { const w = rng.pick(map.wild); fight([makeMon(rng, w[0], rng.int(w[1], w[2]))], 'wild', 0.25, 0); } };
  await play({
    onMap: (map) => { if (!map.wild.length || !team.length) return; here = map; const w = rng.pick(map.wild); if (team.length < TEAM) team.push(makeMon(rng, w[0], w[2])); stroll(5); },
    onFight: (id, t, map) => {
      if (id.startsWith('re-')) return; // Rematches after the story may take practice.
      if (!team.length) team.push(makeMon(rng, starter, 5));
      if (map.wild.length) here = map;
      const top = Math.max(...team.map((m) => m.lvl)); let tries = 0, left = 0;
      for (;;) { tries++; const r = fight(t.team.map(([s, l]) => makeMon(rng, s, l, '', { gifts: t.boss ? [2, 2, 2, 2] : [1, 1, 1, 1] })), 'trainer', t.wit ?? 0.2, t.potions ?? 0); left = r.left; if (r.won || tries > 12) break; if (here && id !== 'rivale1') stroll(4); }
      log.push({ id, foes: Math.max(...t.team.map((x) => x[1])), mine: top, tries, left });
    },
  });
  return { log, team };
}

describe('the way through the valley', () => {
  it('is fair with every first friend, and no guild is a walk in the park', async () => {
    const runs: Log[][] = []; for (const [i, s] of STARTERS.entries()) for (const seed of [11, 40]) runs.push((await journey(s, seed + i)).log);
    const story = runs.flat();
    // Nobody gets stuck: a lost fight and a short stroll are enough to come back stronger.
    expect(story.filter((l) => l.tries > 4)).toEqual([]);
    // Nobody grows so far ahead that the rest of the way gets dull.
    expect(story.filter((l) => l.mine > l.foes + 7 && !l.id.startsWith('sonnenhang'))).toEqual([]);
    for (const id of ['gilde-1:rosalie', 'gilde-2:priel', 'gilde-3:esse', 'gilde-4:lunor', 'leise']) { const l = story.filter((q) => q.id === id); expect(l.length, id).toBe(runs.length); expect(l.reduce((s, q) => s + (q.tries > 1 ? 0 : q.left), 0) / l.length, id).toBeLessThan(0.75); }
  }, 30_000);
});
