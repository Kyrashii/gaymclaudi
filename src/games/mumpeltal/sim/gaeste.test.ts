import { Rng } from '@kit/math';
import { describe, expect, it } from 'vitest';
import { FAMILIES } from '../data/gaeste';
import { PIECES, PIECE_IDS, type PieceId, type Placed } from '../data/moebel';
import { maps } from '../world/maps';
import { HOME as MEADOW, fits, near } from '../world/heim';
import { EVERY, LONGEST, NO_VISITS, ROOM, claim, pass, settled, type Place, type Visits } from './gaeste';

const wild = (...ids: string[]): Place['wild'] => { const out: Place['wild'] = {}; for (const m of Object.values(maps())) if (!ids.length || ids.includes(m.id)) for (const [id, w] of m.wild) out[id] = Math.max(out[id] ?? 0, w); return out; };
const fresh = (): Visits => structuredClone(NO_VISITS), starter: Placed[] = [['decke', 18, 14], ['schaukel', 20, 17]];
/** Someone who always puts out what there is and buys whatever the catalogue offers. */
function host(seed: number, visits: number, where: Place['wild'], food: 'beere' | 'kuchen') {
  const v = fresh(), rng = new Rng(seed), pieces = [...starter]; let t = 0;
  for (let n = 0; n < visits; n++) {
    v.food ??= { id: food, n: 1 }; const known = Object.keys(v.book).length; for (const id of PIECE_IDS) if (PIECES[id].need <= known && !pieces.some(([p]) => p === id)) pieces.push([id, 0, 0]);
    for (const g of pass(v, { pieces, wild: where, level: 20 }, (t += EVERY.play), 0, rng).came) claim(v, g);
  }
  return { v, pieces };
}

describe('guests of the meadow', () => {
  it('fill the whole book and open the whole catalogue in a bearable time', () => {
    for (let seed = 1; seed <= 12; seed++) { const { v, pieces } = host(seed, 260, wild(), 'beere'); expect(FAMILIES.filter((f) => !v.book[f]), `seed ${seed}`).toEqual([]); expect(new Set(pieces.map(([p]) => p)).size).toBe(PIECE_IDS.length); }
  });
  it('never run dry for someone who has only seen the first meadows', () => {
    // The first new pieces need three different guests, so these must live close by.
    for (let seed = 1; seed <= 12; seed++) expect(Object.keys(host(seed, 40, wild('mohnweg'), 'beere').v.book).length, `seed ${seed}`).toBeGreaterThanOrEqual(3);
  });
  it('come while the game is closed, but only so many, and nobody is forgotten', () => {
    const v = fresh(), p: Place = { pieces: starter, wild: wild(), level: 10 }, rng = new Rng(3); v.food = { id: 'torte', n: 8 };
    pass(v, p, 0, 1, rng); const after = pass(v, p, 0, 1 + 30 * 86400e3, rng);
    expect(after.came).toHaveLength(ROOM); expect(v.here).toHaveLength(ROOM); expect(v.nr).toBe(LONGEST); expect(v.post).toHaveLength(LONGEST - ROOM);
    // A clock that was turned back brings nothing and breaks nothing.
    expect(pass(v, p, 0, 5, rng).came).toEqual([]);
  });
  it('ask to stay after the fourth visit, and again only after four more', () => {
    const v = fresh(), g = () => ({ nr: 1, id: 'zwirp' as const, gold: false, gift: { item: 'beere' as const, n: 1 } }), visit = () => { const x = g(); const l = claim(v, x); return [l.keepsake, settled(v, x)]; };
    expect([visit(), visit(), visit(), visit()]).toEqual([[false, false], [false, false], [true, false], [false, true]]);
    v.stayed.zwirp = 1; expect([visit(), visit(), visit(), visit()].map(([, s]) => s)).toEqual([false, false, false, true]);
  });
});

describe('furnishing', () => {
  const map = maps()[MEADOW];
  it('has room for one of everything, and the way through stays open', () => {
    const list: Placed[] = []; for (const id of [...PIECE_IDS].sort((a, b) => PIECES[b].w * PIECES[b].h - PIECES[a].w * PIECES[a].h)) { const [x, y] = near(map, list, id, 15, 14), p: Placed = [id, x, y]; expect(fits(map, list, p), id).toBe(true); list.push(p); }
  });
  it('never lets anyone be fenced in', () => {
    // A wall of fences from the pond to the trees must stop before the last gap closes.
    const list: Placed[] = []; for (let y = 1; y < map.h - 1; y++) for (const x of [22, 24]) if (fits(map, list, ['zaun', x, y])) list.push(['zaun', x, y]);
    const swing: Placed = ['schaukel' as PieceId, 16, 17]; expect(fits(map, list, swing)).toBe(true);
    const ring: Placed[] = [...[15, 16, 17, 18].flatMap((x): Placed[] => [['zaun', x, 16], ['zaun', x, 18]]), ['zaun', 15, 17]]; expect(fits(map, [swing, ...ring], ['zaun', 18, 17])).toBe(false);
  });
});
