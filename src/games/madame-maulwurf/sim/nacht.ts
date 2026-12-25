import { Wuerfel } from './karten.ts';
import { spieler } from './loeser.ts';
import { nachtLegung } from './plan.ts';
import { gewonnen, gib } from './spiel.ts';

const PROBEN = 8;
/** How many of eight careful tries should win: the first guests are easy, the later ones are not. */
const soll = (runde: number) => Math.max(2, Math.round(PROBEN - 1 - runde * 0.5));
/** Looks for a deal that suits the hour and what is left in the stock. Returns its number for `nachtLegung`. */
export function nachtWurf(seed: number, runde: number, gross: string[], start: { zieh: number; kekse: number }): number {
  let best = 0, viel = -1;
  for (let v = 0; v < 24; v++) {
    const { tisch, stand } = gib(nachtLegung(seed, runde, v), gross, start); let n = 0;
    for (let b = 0; b < PROBEN; b++) if (gewonnen(spieler(tisch, stand, new Wuerfel(b * 31 + v)))) n++;
    if (n >= soll(runde)) return v; if (n > viel) { viel = n; best = v; }
  }
  return best;
}
