import { describe, expect, test } from 'vitest';
import { Rng } from '@kit/math';
import { Progress, FRESH, TIERS } from '../progress';
import { cardParts, chipsOf } from '../ui/text';
import { MARKS } from '../ui/marks';
import { Battle } from './battle';
import { fight, play } from './bot';
import { CANDY } from './candy';
import { CARDS } from './cards';
import { EVENTS } from './events';
import { ACTS, FOES, SIDE, floorOf } from './foes';
import { ROWS, makeMap } from './map';
import { RELICS } from './relics';
import { Run, type Screen } from './run';
import type { HeroId } from './types';
import { WONDERS } from './wonders';

const HERO: HeroId[] = ['bruno', 'okka', 'wolke', 'pim'];
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x));

test('maps: every seam leads somewhere, none cross, and rests or shops never follow each other', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const map = makeMap(new Rng(seed)), into = new Set(map.flatMap((n) => n.to));
    map.forEach((n, i) => {
      if (n.row > 0) expect(into.has(i), `seed ${seed}: nobody gets to node ${i}`).toBe(true);
      if (n.kind !== 'boss') expect(n.to.length, `seed ${seed}: node ${i} is a dead end`).toBeGreaterThan(0);
      if (n.kind === 'elite') expect(n.row).toBeGreaterThanOrEqual(4);
      for (const t of n.to) {
        expect(map[t].row).toBe(n.row + 1);
        if (['elite', 'shop', 'rest'].includes(n.kind)) expect(map[t].kind, `seed ${seed}`).not.toBe(n.kind);
        if (n.row < ROWS - 1) for (const o of map) if (o.row === n.row && o.col > n.col) for (const u of o.to) expect(map[u].col, `seed ${seed}: seams cross`).toBeGreaterThanOrEqual(map[t].col);
      }
    });
  }
});

test('a run that is closed and reopened after every step ends exactly like one that never was', () => {
  for (const [i, hero] of HERO.entries()) {
    const straight = Run.start({ hero, seed: 77 + i }), torn = { r: Run.start({ hero, seed: 77 + i }) };
    play(straight);
    for (let guard = 0; guard < 500 && torn.r.s.screen.k !== 'over'; guard++) { let first = true; play(torn.r, () => { const go = first; first = false; return !go; }); torn.r = new Run(copy(torn.r.s)); }
    expect(torn.r.s).toEqual(straight.s);
  }
});

test('a fight reopened in the middle of a turn goes on with the same cards and the same foes', () => {
  const r = Run.start({ hero: 'okka', seed: 5 });
  r.fight(['falle'], 'elite');
  const b = r.battle!;
  b.play(b.s.hand.find((c) => b.playable(c))!.u, b.alive[0].key); b.endTurn();
  const again = new Battle(copy(b.party));
  fight(b); fight(again);
  expect(again.party).toEqual(b.party);
});

describe('every card', () => {
  test('can be played, sewn or not, and shows real numbers', () => {
    for (const id of Object.keys(CARDS)) for (const up of [false, true]) {
      const d = CARDS[id], r = Run.start({ hero: HERO.find((h) => h === d.hero) ?? 'bruno', seed: 9 });
      r.s.hp = r.s.max = 500; r.fight(['wollmaus', 'wollmaus'], 'fight');
      const b = r.battle!, c = r.card(id, up);
      b.s.puste = 9; b.s.hand.unshift(c); b.s.discard.push(r.card('fussel')); b.kissen(5); b.call('woll'); b.giveAll('kitzel', 2); b.s.hiebe = 1; b.hero.hp = 400; if (d.hero === 'pim') b.hero.st.schwung = 5;
      const shown = cardParts(c, b).map((x) => x.text).join('');
      expect(shown, id).not.toMatch(/undefined|NaN|[{}]/);
      for (const x of chipsOf(c, b)) expect(MARKS, `${id} shows ${x.mark}`).toContain(x.mark);
      if (d.cost === -2) { expect(b.play(c.u, b.alive[0].key), id).toBe(false); continue; }
      b.ev = [];
      expect(b.playable(c) ? b.play(c.u, b.alive[0].key) : 'later', id).toBeTruthy();
      expect(d.type === 'plunder' || b.ev.some((e) => !['play', 'used'].includes(e.t)) || b.s.picks.length > 0, `${id} does nothing`).toBe(true);
      while (b.s.picks.length) b.resolve([b.options(b.s.picks[0])[0].u]);
      b.endTurn();
      expect(Number.isFinite(b.hero.hp) && b.alive.every((f) => Number.isFinite(f.hp)), id).toBe(true);
    }
  });
});

test('behind each door wait its own foes, its own events and the boss it promised', () => {
  const kin = (a: (typeof ACTS)[number]) => new Set([...a.easy, ...a.hard, ...a.elites, ...a.bosses].flat());
  for (const door of [0, 1]) for (let seed = 1; seed <= 12; seed++) {
    const r = Run.start({ hero: HERO[seed % 4], seed: seed * 31 }); r.s.hp = r.s.max = 9999; r.s.screen = { k: 'treasure', relics: [] }; r.onward(null);
    const at = r.s.screen as Screen; if (at.k !== 'doors') throw new Error('no doors'); const { boss } = at.doors[door];
    r.climb(door); expect(r.s.boss).toEqual(boss); expect(r.s.act).toBe(1);
    const mine = kin(door ? SIDE[1] : ACTS[1]), room = floorOf(r.s).room; expect(mine).toContain(boss.at(-1));
    play(r, () => {
      const k = r.s.screen;
      if (r.s.act === 1 && k.k === 'event' && EVENTS[k.id].room) expect(EVENTS[k.id].room).toBe(room);
      if (r.s.act === 1 && k.k === 'battle' && r.s.map[r.s.at].kind !== 'event') for (const f of r.battle!.s.foes) if (!FOES[f.id].minion) expect(mine, `${room}: ${f.id}`).toContain(f.id);
      return r.s.act > 1;
    });
  }
});

test('a dream saved before there were doors goes on in the kitchen', () => {
  const r = Run.start({ hero: 'okka', seed: 4 }), old = copy(r.s); old.act = 1; delete old.side;
  expect(floorOf(new Run(old).s).room).toBe('kueche');
});

test('every option of every event leaves a run that can go on', () => {
  for (const id of Object.keys(EVENTS)) for (let i = 0; i < 4; i++) for (const poor of [false, true]) {
    const r = Run.start({ hero: 'wolke', seed: 31 });
    r.go(r.open()[0]); r.s.battle = null; r.battle = null; r.s.knoepfe = poor ? 0 : 300; r.s.hp = poor ? 3 : 40;
    r.s.screen = { k: 'event', id, result: null };
    const o = EVENTS[id].options(r)[i];
    if (!o || o.shut) continue;
    r.choose(i);
    if (r.s.ask) r.answer(r.candidates(r.s.ask).slice(0, r.s.ask.n).map((c) => c.u));
    const where = `${id}, option ${i}`;
    expect(r.s.hp, where).toBeGreaterThan(0); expect(r.s.hp, where).toBeLessThanOrEqual(r.s.max); expect(r.s.knoepfe, where).toBeGreaterThanOrEqual(0); expect(r.s.deck.length, where).toBeGreaterThan(4);
    if (r.s.screen.k === 'event') { expect(r.s.screen.result, where).toBeTruthy(); r.leave(); expect(r.open().length).toBeGreaterThan(0); } else expect(['battle', 'reward', 'map'], where).toContain((r.s.screen as { k: string }).k);
  }
});

describe('the rules a player relies on', () => {
  const start = () => { const r = Run.start({ hero: 'bruno', seed: 3 }); r.s.relics = []; r.fight(['knolle'], 'fight'); const b = r.battle!; b.s.hand = []; b.s.puste = 9; b.alive[0].st = {}; b.alive[0].block = 0; b.alive[0].hp = b.alive[0].max = 200; return { r, b, foe: b.alive[0] }; };
  test('the number above a foe is the number that hits', () => {
    for (const id of Object.keys(FOES)) {
      const r = Run.start({ hero: 'bruno', seed: 8 }); r.s.relics = []; r.s.hp = r.s.max = 900; r.fight([id], 'fight');
      const b = r.battle!, f = b.alive[0], m = b.move(f), said = b.foeHit(f, m) * (m.hit === undefined ? 0 : (m.times ?? 1));
      b.s.hero.st = {}; b.ev = []; const hp = b.hero.hp; b.endTurn();
      const hit = b.ev.filter((e) => e.t === 'hit' && e.who === 'hero' && e.kind === 'hieb').reduce((n, e) => n + (e.t === 'hit' ? e.n : 0), 0);
      expect(hit, id).toBe(said); expect(hp - b.hero.hp, id).toBeGreaterThanOrEqual(said ? 1 : 0);
    }
  });
  test('Kalk takes its share of every blow and only a strong one chips it', () => {
    const { b, foe } = start(), hit = (dmg: number) => { const hp = foe.hp; b.s.hero.st = { mumm: dmg - 6 }; b.s.hand = [{ u: 900 + dmg, id: 'kissenhieb', up: false }]; b.play(900 + dmg, foe.key); return hp - foe.hp; };
    foe.st = { kalk: 3 };
    expect([hit(6), foe.st.kalk]).toEqual([3, 3]); expect([hit(12), foe.st.kalk]).toEqual([9, 3]); expect([hit(13), foe.st.kalk]).toEqual([10, 2]);
    foe.st = { kalk: 50 }; expect(hit(6)).toBe(1);
  });
  test('a soap bubble that is left alone bursts on the third turn, hurts once and is gone', () => {
    const r = Run.start({ hero: 'bruno', seed: 3 }); r.s.hp = r.s.max = 200; r.fight(['blase', 'waage'], 'fight'); const b = r.battle!, key = b.alive[0].key;
    b.endTurn(); b.endTurn(); expect(b.foe(key)?.gone).toBeFalsy();
    const m = b.move(b.foe(key)!); expect(m.name).toBe('Platzen');
    b.endTurn(); expect(b.alive.map((f) => f.id)).toEqual(['waage']); expect(b.over).toBeFalsy();
  });
  test('Kissen soak up damage and are gone next turn, Kitzel goes straight through them', () => {
    const { b, foe } = start();
    foe.block = 5; b.hit(foe, 8); expect([foe.hp, foe.block]).toEqual([197, 0]);
    foe.block = 50; b.give(foe, 'kitzel', 4); b.kissen(30); expect(b.hero.block).toBeGreaterThan(0);
    b.endTurn();
    expect(foe.hp).toBe(193); expect(foe.st.kitzel).toBe(3); expect(b.hero.block).toBe(0);
  });
  test('Mumm, Offene Naht and Müde add up in the order the text promises', () => {
    const { b, foe } = start();
    b.give(b.hero, 'mumm', 2); expect(b.power(6, b.hero, foe)).toBe(8);
    b.give(foe, 'naht', 1); expect(b.power(6, b.hero, foe)).toBe(12);
    b.give(b.hero, 'muede', 1); expect(b.power(6, b.hero, foe)).toBe(9);
  });
  test('Schwung drives every blow of a Hieb, costs one, and goes off at ten', () => {
    const { r, b, foe } = start(), play = (id: string) => { const c = r.card(id); b.s.hand.push(c); expect(b.play(c.u, foe.key)).toBe(true); };
    b.give(b.hero, 'schwung', 2);
    play('klapperschnabel'); expect([200 - foe.hp, b.hero.st.schwung]).toEqual([18, 1]);
    play('schlitterpartie'); expect([200 - foe.hp, b.hero.st.schwung]).toEqual([35, 1]);
    play('schnabelpick'); play('schnabelpick'); expect([200 - foe.hp, b.hero.st.schwung]).toEqual([50, undefined]);
    b.give(b.hero, 'schwung', 9); expect(foe.hp).toBe(150);
    b.give(b.hero, 'schwung', 3); expect([200 - foe.hp, b.hero.st.schwung]).toEqual([64, undefined]);
  });
  test('the draw pile refills from the discard pile without losing or doubling a card', () => {
    const r = Run.start({ hero: 'bruno', seed: 12 }); r.fight(['knolle'], 'fight');
    const b = r.battle!, all = () => [...b.s.hand, ...b.s.draw, ...b.s.discard, ...b.s.gone].filter((c) => CARDS[c.id].type !== 'plunder').map((c) => c.u).sort((x, y) => x - y);
    const own = r.s.deck.map((c) => c.u).sort((x, y) => x - y);
    for (let t = 0; t < 6 && !b.over; t++) { expect(all()).toEqual(own); b.endTurn(); }
  });
});

test('locked cards, relics and heroes stay hidden until their stars are reached', () => {
  const data = structuredClone(FRESH), p = new Progress({ data, write() {} } as unknown as ConstructorParameters<typeof Progress>[0]), locked = new Set(p.locked());
  expect(p.hasHero('okka')).toBe(false);
  for (let seed = 1; seed <= 12; seed++) {
    const r = Run.start({ hero: HERO[seed % 4], seed, locked: [...locked] }), met = new Set<string>();
    play(r, () => { const k = r.s.screen; if (k.k === 'reward') { k.cards?.forEach((c) => met.add(c.id)); k.relics.forEach((x) => met.add(x)); } if (k.k === 'shop') { k.goods.cards.forEach((x) => met.add(x.c.id)); k.goods.relics.forEach((x) => met.add(x.id)); } r.s.relics.forEach((x) => met.add(x.id)); return false; });
    for (const id of met) expect(locked.has(id), `${id} showed up`).toBe(false);
  }
  data.stars = TIERS.at(-1)!.at;
  expect(p.locked()).toEqual([]); expect(HERO.every((h) => p.hasHero(h))).toBe(true);
});

test('everything that can be owned has a picture', () => { for (const id of [...Object.keys(RELICS), ...Object.keys(CANDY)]) expect(MARKS).toContain(id); });

test('every odd dream can be played to its end, and only a better result changes its medal', () => {
  const data = structuredClone(FRESH), p = new Progress({ data, write() {} } as unknown as ConstructorParameters<typeof Progress>[0]);
  for (const [i, wonder] of Object.keys(WONDERS).entries()) {
    const r = play(Run.start({ hero: HERO[i % 4], seed: 40 + i, wonder }));
    expect(r.s.screen.k, wonder).toBe('over');
    r.s.act = 1; r.s.screen = { k: 'over', won: false }; expect(p.finish(r), wonder).toMatchObject({ medal: 1, better: true });
    r.s.act = 0; expect(p.finish(r).better).toBe(false); expect(data.wonders[wonder]).toBe(1);
    r.s.screen = { k: 'over', won: true }; p.finish(r); expect(data.wonders[wonder]).toBe(3);
  }
  // A dream with odd rules may be easy, so it opens no Albtraum.
  expect(Object.values(data.open)).toEqual([0, 0, 0, 0]);
});
