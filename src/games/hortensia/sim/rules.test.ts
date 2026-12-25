import { describe, expect, it } from 'vitest';
import { play } from './bot';
import { Board, ROCK, type Item } from './board';
import { CHESTS, DRAGONS, KEEPSAKES, PIECES, topOf } from './data';
import { Dig, dig, digger, findAt } from './dig';
import { Game, SIZE, fresh, type State } from './game';
import { PACKS, Puzzle, parse, solve } from './puzzle';
import puzzles from './puzzles.json';

const w = (l: number, web = false): Item => ({ k: 'wolle', l, ...(web ? { web } : {}) });
const plain = (s: State) => JSON.parse(JSON.stringify(s)) as State;

describe('laying together', () => {
  it('lets the glow run up the levels, cell by cell, and shakes the rubble at every step', () => {
    //  5 . .
    //  3 3 4     3 onto 3 makes 4, takes the 4 on the right, then the 5 above
    //  R . .
    const b = new Board(3, 3, [w(5), null, null, w(3), w(3), w(4), null, null, null], [0, 0, 0, 0, 0, 0, 2, 0, 0]);
    // The middle one goes left, so its place is empty and the 4 is out of reach.
    expect(b.copy().merge(4, 3).steps).toEqual([]);
    const m = b.merge(3, 4);
    expect(m.steps).toEqual([{ from: 5, l: 5 }]);
    expect([b.cells[4]?.l, b.cells[5]]).toEqual([5, null]);
    const c = new Board(3, 1, [w(3), w(2), w(2)], [0, 0, 0]), d = new Board(2, 2, [w(2), w(2), w(3), null], [0, 0, 0, 2]);
    expect(c.merge(2, 1).steps).toHaveLength(1); expect(c.cells.filter(Boolean)).toHaveLength(1);
    expect(d.merge(0, 1).hits).toEqual([{ i: 3, left: 1, n: 0 }]);
  });
  it('never goes beyond the last level, moves nothing out of a web and never breaks rock', () => {
    const top = topOf('wolle'), b = new Board(3, 1, [w(top), w(top), w(2, true)], [0, 0, 0]);
    expect(b.canMerge(0, 1)).toBe(false); expect(b.movable(2)).toBe(false);
    const near = new Board(3, 1, [w(1), w(1), null], [0, 0, ROCK]);
    expect(near.merge(0, 1).hits).toEqual([]); expect(near.rubble[2]).toBe(ROCK);
  });
});

describe('the cave', () => {
  it('can be furnished to the last piece by a player who never plans ahead', () => {
    for (const seed of [4, 11]) {
      const d = play(seed, { minutes: 700, each: 0.9, stop: (g) => g.count >= PIECES.length }), { s } = d.game;
      expect(d.game.count).toBe(PIECES.length);
      expect(d.minutes).toBeGreaterThan(110);
      // No long wait at the start, and later only when all chests are being upgraded in between.
      expect(d.pieces[2].minute).toBeLessThan(5);
      d.pieces.slice(1).forEach((p, i) => expect(p.minute - d.pieces[i].minute).toBeLessThan(30));
      expect(Object.keys(s.dragons)).toHaveLength(DRAGONS.length);
      expect(s.rubble.some(Boolean)).toBe(false);
    }
  });
  it('goes on from a save exactly where it was', () => {
    const a = play(5, { minutes: 40 }).game, b = new Game(plain(a.data));
    for (const g of [a, b]) for (let i = 0; i < 60; i++) { g.tick(1); g.draw(i % CHESTS.length); const p = g.board.pair(); if (p) g.move(...p); g.hoard(i % (SIZE * SIZE)); }
    expect(plain(b.data)).toEqual(plain(a.data));
  });
  it('only asks for things that can come out of an open chest', () => {
    for (const seed of [1, 2, 3]) play(seed, { minutes: 90, stop: (g) => { for (const x of g.s.wishes) for (const n of x?.need ?? []) expect(g.open(n.k)).toBe(true); return false; } });
  });
  it('counts a glow wish as met once the glow was long enough, wherever it ran', () => {
    const g = new Game(fresh(1)); g.board.cells.fill(null); g.board.rubble.fill(0);
    g.s.wishes[0] = { who: 'berta', need: [], taler: 30, gift: null, say: 0, fan: true, glow: 3 };
    [w(1), w(1), w(2)].forEach((c, i) => { g.board.cells[i] = c; }); g.move(0, 1);
    expect(g.ready(0)).toBe(false); expect(g.fulfil(0)).toBeNull();
    [w(1), w(1), w(2)].forEach((c, i) => { g.board.cells[7 + i] = c; }); g.board.cells[15] = null; g.board.cells[1] = w(3); g.board.cells[0] = null; g.board.cells[14] = w(1); g.board.cells[7] = null; g.board.cells[8] = w(1);
    expect(g.move(14, 8)?.merge?.steps).toHaveLength(2);
    expect(g.ready(0)).toBe(true); expect(g.fulfil(0)?.wish.taler).toBe(30); expect(g.s.stats.shows).toBe(1);
  });
  it('never loses a present: a full board fills the sack', () => {
    const g = new Game(fresh(1)); g.board.cells.forEach((_, i) => { g.board.rubble[i] = 0; g.board.cells[i] = w(8); });
    g.gift('ei', 2); expect(g.s.sack).toEqual([{ k: 'ei', l: 2 }]); expect(g.unpack()).toBeNull();
    g.hoard(20); expect(g.unpack()).toBe(20); expect(g.board.cells[20]).toEqual({ k: 'ei', l: 2 });
  });
  it('takes the money back when something returns from the hoard', () => {
    const g = new Game(fresh(1)); g.board.cells[24] = w(6); const n = g.hoard(24)!;
    expect(n).toBeGreaterThan(0); expect(g.s.taler).toBe(n);
    expect(g.undo()).toBe(24); expect(g.s.taler).toBe(0); expect(g.undo()).toBe(-1);
  });
  it('gathers while nobody is there, but not without end', () => {
    const g = play(2, { minutes: 60 }).game; g.empty(); const rest = g.s.chests[0]; rest.rest = 0;
    g.away(3600); expect(Math.abs(g.s.basket - g.pace)).toBeLessThan(1); expect(rest.rest).toBeGreaterThan(0);
    g.away(1e9); expect(g.s.basket).toBe(g.basketMax);
    g.away(-500); expect(g.s.basket).toBe(g.basketMax);
  });
});

describe('the mine', () => {
  const kinds = ['wolle', 'tee', 'gruen'] as const;
  it('can be won on every level with the light it gives, but not by laying things together just anywhere', () => {
    let lost = 0;
    for (let d = 1; d <= 60; d++) {
      const s = dig(d, [...kinds]);
      expect(digger(structuredClone(s), s.left), `depth ${d}`).not.toBeNull();
      if (d > 10 && digger(structuredClone(s), s.left, true) === null) lost++;
    }
    expect(lost).toBeGreaterThan(35);
  });
  it('hits the corners with a glow and blasts rock with the third link', () => {
    const at = () => new Board(3, 3, [null, w(3), null, w(1), w(1), w(2), null, null, null], [ROCK, 0, 2, 0, 0, 0, 1, 1, 1], true), short = at(); short.cells[1] = null;
    short.merge(3, 4); expect([short.rubble[0], short.rubble[2], short.rubble[6]]).toEqual([ROCK, 1, 0]);
    const long = at(); long.merge(3, 4); expect([long.rubble[0], long.rubble[2]]).toEqual([0, 0]);
    const cave = new Board(3, 3, at().cells, at().rubble); cave.merge(3, 4); expect([cave.rubble[0], cave.rubble[2]]).toEqual([ROCK, 2]);
  });
  it('gives the same finds on every try, and goes on from a save', () => {
    const a = new Dig(dig(7, [...kinds])); expect(dig(7, [...kinds])).toEqual(a.s);
    const first = a.next(); expect(findAt(7, a.s.kinds, 0)).toEqual(first);
    a.put(); const b = new Dig(JSON.parse(JSON.stringify(a.s)));
    expect(b.next()).toEqual(a.next()); expect(b.s).toEqual(a.s);
  });
  it('pays once per level, keeps bought light for a second try and leads on for ever', () => {
    const g = play(3, { minutes: 200, stop: (x) => x.mineOpen }).game; g.s.taler = 5000;
    const left = g.enter().s.left; expect(g.light()).toBe(true); expect(g.enter(true).s.left).toBeGreaterThan(left);
    for (let d = 1; d <= KEEPSAKES.length + 2; d++) {
      const x = g.enter(); expect(g.raiseTreasure()).toBeNull();
      expect(digger(x.s)).not.toBeNull();
      const got = g.raiseTreasure()!; expect(got.depth).toBe(d); expect(g.raiseTreasure()).toBeNull();
      if (d <= KEEPSAKES.length) expect(got.id).toBe(KEEPSAKES[d - 1]);
    }
    expect(g.keepsakes).toBe(KEEPSAKES.length); expect(g.s.medals).toContain('stollen2');
  });
});

describe('the puzzle box', () => {
  const all = Object.entries(puzzles).flatMap(([pack, list]) => list.map((p, i) => ({ name: `${pack} ${i + 1}`, ...p })));
  it('has twelve riddles in every pack and no two alike', () => {
    for (const p of PACKS) expect(puzzles[p.id]).toHaveLength(12);
    expect(new Set(all.map((p) => p.rows.join('/'))).size).toBe(all.length);
  });
  // Every riddle of the packs, and a few of the daily ones: the solver finds nothing shorter than the promised number of moves.
  const some = all.filter((p, i) => !p.name.startsWith('tag') || i % 12 === 0);
  it.each(some)('$name can be done in $par moves and not in fewer', ({ rows, par }) => {
    const way = solve(parse(rows))!, p = new Puzzle({ rows, par });
    expect(way).toHaveLength(par);
    for (const [a, b] of way) { expect(p.solved).toBe(false); expect(p.move(a, b)).not.toBeNull(); }
    expect(p.solved).toBe(true); expect(p.stars).toBe(3);
    while (p.undo()); expect(p.board.cells).toEqual(parse(rows).cells); expect(p.moves).toBe(0);
  });
});
