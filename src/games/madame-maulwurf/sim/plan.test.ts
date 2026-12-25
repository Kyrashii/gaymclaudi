import { describe, expect, it } from 'vitest';
import { loese } from './loeser.ts';
import { ORTE } from './orte.ts';
import { meisterLegung, reiseLegung, tagLegung, type Plan, type Wurf } from './plan.ts';
import planDatei from './plan.json';
import { alsText, ausText, gib, rest, tu, gewonnen, type Legung } from './spiel.ts';

const plan = planDatei as unknown as Plan;
/** Plays the way of the solver by the real rules, through the text that saves use. */
function beweise(l: Legung, w: Wurf, wo: string) {
  const { tisch, stand } = gib(l), weg = loese(tisch, stand, 500); if (!weg) throw new Error(`${wo}: no way found`);
  let s = stand; for (const z of weg.zuege) { const r = tu(tisch, s, ausText(alsText(z))); if (!r) throw new Error(`${wo}: move refused`); s = r.s; }
  if (!gewonnen(s) || rest(s) < w[3] || w[3] <= w[2]) throw new Error(`${wo}: three candles are out of reach (${rest(s)} of ${w[3]})`);
}
describe('every table can be won with three candles and no big card', () => {
  for (const o of ORTE.keys()) it(ORTE[o].name, () => {
    for (let n = o * 12; n < o * 12 + 12; n++) { expect(plan.reise[n]).toHaveLength(3); plan.reise[n].forEach((w, i) => beweise(reiseLegung(n, w), w, `table ${n}, deal ${i}`)); }
    plan.meister[o].forEach((w, i) => beweise(meisterLegung(o, w), w, `master ${o}, deal ${i}`));
  }, 60000);
  it('the cards of 400 days', () => { expect(plan.tage).toHaveLength(400); plan.tage.forEach((w, t) => beweise(tagLegung(t, w), w, `day ${t}`)); }, 120000);
});
