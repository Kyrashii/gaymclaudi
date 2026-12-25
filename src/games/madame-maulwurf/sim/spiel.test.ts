import { expect, it } from 'vitest';
import { KEKS } from './karten.ts';
import { nachtWurf } from './nacht.ts';
import { alsText, ausText, gib, still, tu, warum, type Legung, type Stand, type Tisch } from './spiel.ts';

/** A table of plain cards in one row, laid out by hand. Cards are suit * 13 + rank - 1. */
function reihe(karten: number[], hand: number, stapel: number[], mehr: Partial<Tisch> = {}): { t: Tisch; s: Stand } {
  const { tisch, stand } = gib({ muster: 'bank', seed: 1, zieh: 3 } as Legung), n = karten.length;
  return { t: { ...tisch, platz: tisch.platz.slice(0, n), auf: karten.map(() => []), licht: karten.map(() => -1), paar: karten.map(() => -1), ...mehr }, s: { ...stand, da: 2 ** n - 1, karten, hand: [hand], stapel, pos: 0 } };
}
const spiele = (t: Tisch, s: Stand, ...z: string[]) => z.reduce((a, b) => { const r = tu(t, a, ausText(b)); if (!r) throw new Error(`refused: ${b}`); return r.s; }, s);

it('king and ace are neighbours, everything else needs a step of one', () => {
  const { t, s } = reihe([12, 1, 5], 0, [7]);
  expect([0, 1, 2].map((i) => warum(t, s, i))).toEqual([null, null, 'wert']);
});
it('four suits in one chain bake a cookie, and drawing breaks the chain', () => {
  const { t, s } = reihe([1, 13 + 2, 26 + 3, 39 + 4], 0, [20]);
  expect(spiele(t, s, '0', '1', '2', '3').kekse).toBe(1);
  expect(spiele(t, { ...s, da: 31 & s.da }, '0', '1', 'z').farben).toBe(0);
});
it('a cookie fits on everything', () => {
  const { t, s } = reihe([5, 9], 0, []), mit = { ...s, kekse: 1 };
  expect(still(t, s)).toBe(true); expect(still(t, mit)).toBe(false);
  expect(spiele(t, mit, 'k').hand[0]).toBe(KEKS); expect(spiele(t, mit, 'k', '1').hand[0]).toBe(9);
});
it('ice melts in a warm chain, locks open with their key, pairs leave together', () => {
  const eis = reihe([1, 2, 3, 4], 0, [], { eis: 8 }); expect(warum(eis.t, spiele(eis.t, eis.s, '0', '1'), 3)).toBe('eis'); expect(warum(eis.t, spiele(eis.t, eis.s, '0', '1', '2'), 3)).toBe(null);
  const schloss = reihe([1, 2], 0, [], { schloss: 2, schluessel: 0 }); expect(warum(schloss.t, schloss.s, 1)).toBe('schloss'); expect(warum(schloss.t, spiele(schloss.t, schloss.s, '0'), 1)).toBe(null);
  const paar = reihe([1, 9], 0, [], { paar: [1, 0] }), nach = spiele(paar.t, paar.s, '0'); expect(nach.da).toBe(0); expect(nach.hand[0]).toBe(9);
});
it('moon cards grow with every draw and start again after the king', () => {
  const { t, s } = reihe([11], 11, [11, 11, 11], { mond: 1 }); expect(warum(t, s, 0)).toBe('wert'); expect(warum(t, spiele(t, s, 'z'), 0)).toBe(null); expect(warum(t, spiele(t, s, 'z', 'z'), 0)).toBe('wert');
});
it('the text of a move means the same move', () => {
  for (const z of ['3', '3/0', '3/1', 'z', 'k', 'p1', 'gwolke/7', 'gschnecke']) expect(alsText(ausText(z))).toBe(z);
});
it('the long night finds the same deal again', () => { const a = { zieh: 14, kekse: 1 }; expect(nachtWurf(5, 3, ['topf'], a)).toBe(nachtWurf(5, 3, ['topf'], a)); });
