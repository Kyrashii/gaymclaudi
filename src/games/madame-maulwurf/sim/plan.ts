import { Wuerfel } from './karten.ts';
import { MUSTER } from './muster.ts';
import { ORTE, teilVon } from './orte.ts';
import type { Legung } from './spiel.ts';

/** [seed, cards to draw, left over for the second candle, for the third]. Written by tools/baue.ts, proven by sim/plan.test.ts. */
export type Wurf = [number, number, number, number];
export interface Plan { reise: Wurf[][]; meister: Wurf[][]; tage: Wurf[] }

const LEER = { gunst: 0.6 };
/** Table n of the journey. The first ones are kind. */
export function reiseLegung(n: number, w: Wurf): Legung { const { ort, teil, gast } = teilVon(n), stufe = n % 12; return { ...LEER, ...ORTE[ort].dazu(stufe), gunst: gunst(n), muster: ORTE[ort].gaeste[gast].teile[teil].muster, seed: w[0], zieh: w[1] }; }
export function meisterLegung(ort: number, w: Wurf): Legung { return { ...ORTE[ort].dazu(12), gunst: 0.55, muster: ORTE[ort].meister.muster, seed: w[0], zieh: w[1] }; }
const gunst = (n: number) => Math.round((0.85 - 0.3 * Math.min(1, n / 80)) * 100) / 100;

/** Table of a day: the date rolls shape and extras, so changing anything here changes all later days. Day 0 is 2026-12-25. */
export function tagLegung(tag: number, w: Wurf): Legung {
  const r = new Wuerfel(9001 + (tag % 400) * 77), alle = Object.keys(MUSTER), muster = alle[r.int(alle.length)], ort = r.int(8);
  return { ...ORTE[ort].dazu(r.int(12)), gunst: 0.65, muster, seed: w[0], zieh: w[1] };
}
/** Table of the long night, endless and always different. */
export function nachtLegung(seed: number, runde: number, wurf = 0): Legung {
  const r = new Wuerfel(seed + runde * 7919), alle = Object.keys(MUSTER).filter((m) => MUSTER[m].length <= 15 + runde * 1.3), a = ORTE[r.int(Math.min(8, 1 + runde))].dazu(Math.min(11, runde)), b = runde > 5 ? ORTE[r.int(8)].dazu(3) : {};
  return { ...b, ...a, gunst: Math.max(0.5, 0.95 - runde * 0.03), muster: alle[r.int(alle.length)], seed: r.int(1e9) + wurf * 13, zieh: 0 };
}
