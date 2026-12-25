// node src/games/madame-maulwurf/tools/baue.ts   (about two minutes)
// Looks for tables that can be won and are as hard as their place in the journey asks, and writes sim/plan.json.
// Existing players have saves by number, so only run it again when a table has to change: `baue.ts reise 14` redoes one.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Wuerfel } from '../sim/karten.ts';
import { loese, spieler } from '../sim/loeser.ts';
import { MUSTER } from '../sim/muster.ts';
import { meisterLegung, reiseLegung, tagLegung, type Plan, type Wurf } from '../sim/plan.ts';
import { gewonnen, gib, spielbar, tu, type Legung, type Stand, type Tisch } from '../sim/spiel.ts';

const ziel = resolve(import.meta.dirname, '../sim/plan.json'), [was, nur] = process.argv.slice(2);
/** Seeds whose table a careful person wins in `lo` to `hi` of all tries. */
function suche(mach: (w: Wurf) => Legung, seed: number, lo: number, hi: number, anzahl: number, pruefe: (t: Tisch, s: Stand) => boolean = () => true): Wurf[] {
  const r: Wurf[] = [], n = MUSTER[mach([0, 0, 0, 0]).muster].length; let zieh = Math.round(n * 0.5) + 2, zuLeicht = 0, zuSchwer = 0, best: { w: Wurf; q: number } | null = null;
  for (let v = 0; v < 6000 && r.length < anzahl; v++) {
    const s = seed + v * 13, { tisch, stand } = gib(mach([s, zieh, 0, 0])); if (!pruefe(tisch, stand)) continue; let siege = 0;
    for (let b = 0; b < 20; b++) if (gewonnen(spieler(tisch, stand, new Wuerfel(b * 31 + 5)))) siege++;
    const q = siege / 20;
    if (q > hi) { zuLeicht++; } else if (q < lo) zuSchwer++;
    if (v % 60 === 59) { if (zuSchwer > 52 && zieh < 24) zieh++; else if (zuLeicht > 45 && zieh > 7) zieh--; zuLeicht = zuSchwer = 0; }
    if (q < lo && !(best && r.length === 0 && v > 5000)) { if (!best || q > best.q) best = { w: [s, zieh, 0, 0], q }; continue; }
    if (q > hi) continue;
    const l = loese(tisch, stand, 500); if (!l || l.rest < 4) continue;
    r.push([s, zieh, Math.max(1, Math.round(l.rest * 0.34)), Math.max(2, Math.round(l.rest * 0.67))]);
  }
  if (r.length < anzahl) console.log('zu wenig', mach([0, 0, 0, 0]), r.length, best);
  return r;
}
/** The very first table starts with a chain, so the first tap already works. */
const freundlich = (t: Tisch, s: Stand) => { for (let i = 0; i < 4; i++) { const k = spielbar(t, s)[0]; if (k === undefined) return false; s = tu(t, s, { t: 'karte', i: k })!.s; } return true; };
const band = (n: number): [number, number] => { const u = Math.min(1, n / 90), leicht = n % 12 === 0 ? 0.15 : 0; return [0.6 - u * 0.4 + leicht, 0.95 - u * 0.35 + leicht]; };
const plan: Plan = was ? JSON.parse(readFileSync(ziel, 'utf8')) : { reise: [], meister: [], tage: [] };
if (!was || was === 'reise') for (let n = 0; n < 96; n++) if (!nur || Number(nur) === n) { plan.reise[n] = suche((w) => reiseLegung(n, w), 1000 + n * 100003, ...band(n), 3, n ? undefined : freundlich); }
if (!was || was === 'meister') for (let o = 0; o < 8; o++) if (!nur || Number(nur) === o) plan.meister[o] = suche((w) => meisterLegung(o, w), 77 + o * 900001, 0.08, 0.35, 3);
if (!was || was === 'tage') for (let t = 0; t < 400; t++) if (!nur || Number(nur) === t) plan.tage[t] = suche((w) => tagLegung(t, w), 5 + t * 50021, 0.3, 0.7, 1)[0];
writeFileSync(ziel, JSON.stringify(plan).replace(/\]\],/g, ']],\n'));
console.log('fertig', plan.reise.map((r) => r[0]?.[1]).join(' '));
