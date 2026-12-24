import { expect, test } from 'vitest';
import { answer, ENCOUNTERS, ENCOUNTER_IDS } from './begegnungen';
import { playTour } from './bot';
import { TOWER_ORDER, type TowerId } from './data';
import type { FindId } from './funde';
import { MAPS, WORLD_ORDER, mapById } from './maps';
import { LEGS, ROWS_PER_LEG, buy, crates, drive, feastOf, feasted, leave, newRun, pick, ways, type Run } from './tour';
import { World, type Setup } from './world';

const run = (seed = 1, more: Partial<Parameters<typeof newRun>[0]> = {}) => newRun({ seed, grade: 0, cook: 'minka', crate: ['toaster', 'honig', 'pfeffer'], pool: [...TOWER_ORDER], worlds: [...WORLD_ORDER], ...more });
const park = (r: Run, kind: string) => { for (const [row, list] of r.legs[r.leg].rows.entries()) for (const [lane, s] of list.entries()) if (s?.kind === kind) { r.row = row; r.lane = lane; return true; } return false; };

test('on every road map each stop can be reached, each road ends at the boss, and no two roads cross', () => {
  for (let seed = 1; seed <= 300; seed++) for (const { rows } of run(seed).legs) {
    let reach = new Set(rows[0].flatMap((s, i) => (s ? [i] : [])));
    expect(reach.size).toBeGreaterThan(1);
    rows.forEach((row, n) => {
      expect(row.flatMap((s, i) => (s ? [i] : []))).toEqual([...reach].sort());
      if (n === ROWS_PER_LEG - 1) { expect(row[1]?.kind).toBe('boss'); return; }
      const next = new Set<number>(), roads: [number, number][] = [];
      row.forEach((s, i) => { if (!s) return; expect(s.to.length).toBeGreaterThan(0); for (const t of s.to) { next.add(t); roads.push([i, t]); } });
      for (const [a, b] of roads) for (const [c, d] of roads) expect((a - c) * (b - d)).toBeGreaterThanOrEqual(0);
      reach = next;
    });
    expect(rows[4].some((s) => s?.kind === 'rast')).toBe(true);
  }
});

test('mirrored maps keep their roads and leave about the same room to build', () => {
  const room = (id: string) => { const w = new World({ map: id, mode: 'normal', recipes: {}, kitchen: [...TOWER_ORDER] }); let n = 0; for (let r = 0; r < 13; r++) for (let c = 0; c < 9; c++) if (w.canStand(c, r)) n++; return { n, ways: w.board.ways.map((x) => Math.round(x.length)) }; };
  for (const m of MAPS) { const a = room(m.id), b = room(`${m.id}~`); expect(b.ways).toEqual(a.ways); expect(Math.abs(a.n - b.n), m.id).toBeLessThan(10); expect(mapById(`${m.id}~`).name).toBe(m.name); }
});

test('a tour stored at any point goes on exactly like the one that was never left', () => {
  const drives = (stored: boolean) => {
    let r = run(4), keep = () => { if (stored) r = JSON.parse(JSON.stringify(r)); };
    for (let i = 0; i < 60 && r.phase.t !== 'ende'; i++) {
      const p = r.phase; keep();
      if (p.t === 'weg') drive(r, ways(r)[0], ENCOUNTER_IDS);
      else if (p.t === 'kampf') { const w = new World(feastOf(r)); w.phase = 'won'; w.slices -= 1; feasted(r, w); }
      else if (p.t === 'beute' || p.t === 'funde') pick(r, 0);
      else if (p.t === 'frage') { if (p.said === null) answer(r, ENCOUNTERS[p.id].choices.findIndex((c) => !c.can || c.can(r))); else leave(r); }
      else if (p.t === 'markt') { p.wares.forEach((_, n) => buy(r, n)); leave(r); }
      else leave(r);
      keep();
    }
    return r;
  };
  const a = drives(false); expect(a.phase).toEqual({ t: 'ende', won: true }); expect(a.leg).toBe(LEGS - 1); expect(drives(true)).toEqual(a);
});

test('the cake comes out of a feast as it was left, and an eaten one ends the tour', () => {
  const r = run(); drive(r, ways(r)[0], ENCOUNTER_IDS);
  const w = new World(feastOf(r)); w.slices = 6; w.phase = 'won'; feasted(r, w);
  expect(r.slices).toBe(6); expect(new World(feastOf(r)).slices).toBe(6);
  pick(r, 0); drive(r, ways(r)[0], []);
  const q = run(); drive(q, ways(q)[0], ENCOUNTER_IDS); const lost = new World(feastOf(q)); lost.phase = 'over'; feasted(q, lost); expect(q.phase).toEqual({ t: 'ende', won: false });
});

test('no encounter can take the last slice or more tips than there are', () => {
  for (const id of ENCOUNTER_IDS) for (let i = 0; i < ENCOUNTERS[id].choices.length; i++) for (let seed = 1; seed < 30; seed++) for (const [slices, tips] of [[1, 0], [2, 10], [9, 90]]) {
    const r = run(seed); park(r, 'frage'); Object.assign(r, { slices, tips, phase: { t: 'frage', id, said: null } });
    const did = answer(r, i); expect(r.slices).toBeGreaterThan(0); expect(r.slices).toBeLessThanOrEqual(r.size); expect(r.tips).toBeGreaterThanOrEqual(0);
    if (did) { const text = r.phase.t === 'frage' && r.phase.said; expect(text).toBeTruthy(); expect(answer(r, i)).toBe(false); }
  }
});

test('every crate can be cooked with, also right after the first land', () => {
  const pool: TowerId[] = ['toaster', 'honig', 'muffin', 'pfeffer', 'eis', 'dose'];
  for (let s = 0; s < 20; s++) { const c = crates(pool, s); expect(c.length).toBeGreaterThan(1); for (const x of c) for (const t of x.things) expect(pool).toContain(t); }
  expect(run(3, { pool, worlds: ['wiese', 'strand'] }).legs).toHaveLength(LEGS);
});

const feast = (finds: FindId[]): World => { const r = run(9); drive(r, ways(r)[0], ENCOUNTER_IDS); r.finds = finds; const s: Setup = feastOf(r); return new World({ ...s, map: 'w1' }); };
const spot = (w: World) => { for (let r = 0; r < 13; r++) for (let c = 0; c < 9; c++) if (w.canStand(c, r)) return [c, r] as const; throw new Error('no room'); };
test('souvenirs do what their card says', () => {
  const plain = feast([]), [c, r] = spot(plain);
  expect(feast(['sparstrumpf']).coins).toBe(plain.coins + 80);
  const chair = feast(['klappstuhl']); chair.build('toaster', c, r); expect(chair.towers[0].level).toBe(3);
  const figure = (f: FindId[]) => { const w = feast(f); w.build('toaster', c, r); return { w, t: w.towers[0], l: w.level(w.towers[0]) }; }, base = figure([]);
  expect(figure(['krone']).l.dmg / base.l.dmg).toBeCloseTo(1.25); expect(figure(['fernrohr']).l.range / base.l.range).toBeCloseTo(1.15);
  const shelf = figure(['gewuerze']); expect(shelf.w.upgrades(shelf.t)[0].cost).toBeLessThan(base.w.upgrades(base.t)[0].cost * 0.6);
  const lace = (w: World) => w.board.spots.filter((s) => s === 'deckchen').length; expect(lace(feast(['decken']))).toBe(lace(plain) + 4);
  const dome = feast(['kuckuck']); dome.cast('glocke'); plain.cast('glocke'); expect(dome.dome).toBeCloseTo(plain.dome * 2);
  const big = run(); big.phase = { t: 'funde', cards: [{ t: 'fund', id: 'pranke' }] }; const was = big.size; pick(big, 0); expect(big.size).toBe(was + 5);
});

test('a decent player gets through some tours, but not through all', () => {
  const ends = [1, 2, 3, 4, 5, 6, 7, 8].map((s) => { const r = playTour(run(s), s); return r.phase.t === 'ende' && r.phase.won; }), won = ends.filter(Boolean).length;
  expect(won).toBeGreaterThan(0); expect(won).toBeLessThan(8);
}, 120000);
