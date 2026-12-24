import { describe, expect, it } from 'vitest';
import { danger, play, think } from './ai';
import { Battle, copyState, recruit, type Mission, type Recruit } from './battle';
import { HEROES, HERO_ORDER, SKILLS } from './data';
import { MISSIONS } from './maps';
import { towerFloor } from './tower';

const arena = (map: string[], extra: Partial<Mission> = {}, squad: Recruit[] = [recruit('oskar', 6)]) =>
  new Battle({ mission: { id: 'test', name: '', level: 3, goal: { t: 'alle' }, squad: squad.length, par: 5, map, who: { A: ['wollmaus', 'fest'], B: ['klammer', 'fest'], C: ['socke', 'fest', 8] }, ...extra }, squad, seed: 1 });

describe('pushing', () => {
  it('throws a foe over the edge', () => {
    const b = arena(['_ . . . .', '_ . A @ .', '. . . . B']), [bear] = b.heroes;
    b.act(bear, 'schubser', b.i(2, 1));
    expect(b.foes.map((f) => f.kind)).toEqual(['klammer']);
  });
  it('hurts both when a foe is pushed into another', () => {
    const b = arena(['. . . . .', '. A B @ .', '. . . . .']), [bear] = b.heroes, mouse = b.foes[0], crab = b.foes[1], hp = mouse.hp;
    b.act(bear, 'schubser', b.i(2, 1));
    expect(mouse.hp).toBe(hp - b.rough);
    expect([crab.c, crab.r]).toEqual([2, 1]);
  });
  it('brings a friend back from the edge, and a wall stops the slide', () => {
    const b = arena(['_ _ . .', '# C @ .', '. . . _'], { who: { C: ['kreisel', 'fest', 6] } }), [bear] = b.heroes, foe = b.foes[0];
    bear.c = 2; bear.r = 1; foe.c = 2; foe.r = 0;
    b.act(foe, 'rempeln', b.i(2, 1));
    expect(b.heroes).toHaveLength(1);
    expect([bear.c, bear.r]).toEqual([2, 2]);
  });
});

describe('skills', () => {
  it('current jumps through a puddle and stuns', () => {
    const b = arena(['@ . A ~B A', '. . . . .'], {}, [recruit('bolle', 3)]), [bolle] = b.heroes;
    const [first, wet] = b.foes, n = b.damage(bolle, wet, SKILLS.stromstoss);
    wet.hp = wet.max = 99;
    b.act(bolle, 'stromstoss', b.i(1, 0));
    expect(99 - wet.hp).toBe(n); expect(wet.fx.schlaf).toBe(1); expect(first.fx.schlaf).toBeUndefined();
  });
  it('a preview says exactly what will happen, answer included', () => {
    const b = arena(['. . C .', '. . @ .', '. . . .']), [bear] = b.heroes, foe = b.foes[0], p = b.preview(bear, 'tatze', b.i(2, 0));
    expect(foe.hp).toBe(foe.max);
    b.act(bear, 'tatze', b.i(2, 0));
    expect(p.after.s.units).toEqual(b.s.units);
    expect(bear.hp).toBeLessThan(bear.max);
  });
  it('a block tower falls away from whoever hits it', () => {
    const b = arena(['@ T A B', '. . . .']), hp = b.foes.map((f) => f.hp);
    b.act(b.heroes[0], 'tatze', b.i(1, 0));
    expect(b.foes.length < 2 || b.foes.every((f, i) => f.hp < hp[i])).toBe(true);
    expect(b.s.t.slice(0, 4)).toEqual(['boden', 'boden', 'spitz', 'spitz']);
  });
  it('a friend who was wound up may act again', () => {
    const b = arena(['A @ @', '. . .'], {}, [recruit('oskar', 3), recruit('bolle', 3)]), [bear, bolle] = b.heroes;
    b.act(bear, 'tatze', b.i(0, 0)); expect(bear.acted).toBe(true);
    b.act(bolle, 'aufziehen', b.i(1, 0)); expect(bear.acted || bear.moved).toBe(false);
  });
});

describe('fairness', () => {
  it('the danger map never misses a tile that a foe can really hit', () => {
    for (const m of MISSIONS.filter((x) => x.goal.t === 'alle')) {
      const b = new Battle({ mission: m, squad: HERO_ORDER.slice(0, m.squad).map((h) => recruit(h, m.level)), seed: 3 });
      for (let round = 0; round < 3 && !b.ended; round++) {
        const red = new Set(b.foes.filter((f) => !f.boss).flatMap((f) => [...danger(b, f)])), from = b.events.length;
        // Heroes stay where they are, so the map from before must hold.
        const at = new Map(b.heroes.map((h) => [h.id, b.i(h.c, h.r)])), first = new Set<number>();
        b.endPhase(think);
        for (const e of b.events.slice(from)) {
          if (e.t === 'ko' || e.t === 'slide') break;
          if (e.t === 'hurt' && at.has(e.id) && !first.has(e.id)) { first.add(e.id); expect(red.has(at.get(e.id)!), `${m.id} round ${round}`).toBe(true); }
        }
      }
    }
  });
  it('a saved battle goes on exactly like the original', () => {
    const m = MISSIONS[10], squad = HERO_ORDER.slice(0, 4).map((h) => recruit(h, 6)), a = new Battle({ mission: m, squad, seed: 9 });
    play(a); a.endPhase(think);
    const b = new Battle(a.setup, JSON.parse(JSON.stringify(copyState(a.s))));
    for (const x of [a, b]) { play(x); x.endPhase(think); }
    expect(JSON.stringify(b.s)).toBe(JSON.stringify(a.s));
  });
  it('every button and every goal can be walked to', () => {
    for (const m of MISSIONS) {
      const b = new Battle({ mission: m, squad: HERO_ORDER.slice(0, m.squad).map((h) => recruit(h, m.level)), seed: 1 });
      b.s.units = b.heroes;
      const u = b.heroes[0], can = b.reach(u, 99).cost, blocked = new Set(b.heroes.map((h) => b.i(h.c, h.r)));
      b.s.item.forEach((x, i) => { if (x) expect(can.has(i) || blocked.has(i), `${m.id}: ${x} at ${i % b.s.cols},${Math.floor(i / b.s.cols)}`).toBe(true); });
      b.s.t.forEach((x, i) => { if (x === 'ziel' || x === 'schalter') expect(can.has(i), `${m.id}: goal ${i}`).toBe(true); });
      expect(b.s.item.filter((x) => x === 'knopf').length, `${m.id} buttons`).toBe(3);
    }
  });
});

describe('dream tower', () => {
  it('builds floors that a grown squad can win, and that get too hard some day', () => {
    const run = (floor: number, level: number, seed: number) => { const b = new Battle({ mission: towerFloor(seed, floor), squad: ['oskar', 'lotte', 'rums', 'luna'].map((h) => recruit(h as keyof typeof HEROES, level)), seed }); while (!b.ended && b.s.round < 25) { play(b); if (!b.ended) b.endPhase(think); } return b.s.phase === 'won'; };
    let won = 0;
    for (let f = 1; f <= 15; f++) won += Number(run(f, Math.max(3, Math.round(f * 0.75) + 2), 77 + f));
    expect(won).toBeGreaterThan(12);
    expect([1, 2, 3, 4].filter((s) => run(39, 15, s)).length).toBeLessThan(2);
  });
});
