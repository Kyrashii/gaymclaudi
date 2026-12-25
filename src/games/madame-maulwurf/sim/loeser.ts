import { Wuerfel } from './karten.ts';
import { frei, gewonnen, hatBit, pfoteFuer, rest, tu, warum, zahl, type Stand, type Tisch, type Zug } from './spiel.ts';

interface Knoten { s: Stand; zug: Zug; vor: Knoten | null; w: number }
function zuege(t: Tisch, s: Stand): Zug[] {
  const r: Zug[] = [], zwei = s.hand.length > 1;
  for (let i = 0; i < t.platz.length; i++) if (hatBit(s.da, i) && !warum(t, s, i)) {
    if (!zwei) r.push({ t: 'karte', i }); else for (const p of [0, 1]) if (pfoteFuer(t, s, i, p) >= 0) r.push({ t: 'karte', i, p });
  }
  if (s.kekse) r.push({ t: 'keks' });
  if (s.pos < s.stapel.length) r.push({ t: 'zieh' });
  return r;
}
const wertung = (t: Tisch, s: Stand) => { let f = 0; for (let i = 0; i < t.platz.length; i++) if (frei(t, s, i)) f++; return -zahl(s.da) * 1.15 + (s.stapel.length - s.pos) * 0.85 + s.kekse * 1.5 + f * 0.22 + Math.min(s.kette, 6) * 0.08 + zahl(s.farben) * 0.2; };
const schluessel = (s: Stand) => `${s.da},${s.pos},${s.hand.join('-')},${s.pfote},${Math.min(3, s.kette)},${s.farben},${s.kekse},${s.frosch}`;

/** Beam search with open cards. Finds a way that leaves as much as possible, or null. */
export function loese(t: Tisch, start: Stand, breite = 400): { rest: number; zuege: Zug[] } | null {
  let strahl: Knoten[] = [{ s: start, zug: { t: 'zieh' }, vor: null, w: 0 }], best: Knoten | null = null;
  for (let tiefe = 0; tiefe < 120 && strahl.length; tiefe++) {
    const neu = new Map<string, Knoten>();
    for (const k of strahl) for (const z of zuege(t, k.s)) {
      const r = tu(t, k.s, z); if (!r) continue;
      if (gewonnen(r.s)) { if (!best || rest(r.s) > rest(best.s)) best = { s: r.s, zug: z, vor: k, w: 0 }; continue; }
      if (best && rest(r.s) + zahl(r.s.da) / 4 <= rest(best.s)) continue;
      const id = schluessel(r.s); if (!neu.has(id)) neu.set(id, { s: r.s, zug: z, vor: k, w: wertung(t, r.s) });
    }
    strahl = [...neu.values()]; if (strahl.length > breite) { strahl.sort((a, b) => b.w - a.w); strahl.length = breite; }
  }
  if (!best) return null;
  const weg: Zug[] = []; for (let k: Knoten | null = best; k?.vor; k = k.vor) weg.push(k.zug);
  return { rest: rest(best.s), zuege: weg.reverse() };
}

/** Plays like a person who sees only open cards. Tells how hard a table is. */
export function spieler(t: Tisch, start: Stand, w: Wuerfel, fehler = 0.15): Stand {
  let s = start;
  for (let n = 0; n < 200 && !gewonnen(s); n++) {
    const alle = zuege(t, s), k = alle.filter((z) => z.t === 'karte'); let z: Zug | undefined;
    if (k.length) {
      if (w.next() < fehler) z = k[w.int(k.length)];
      else { let b = -1e9; for (const c of k) if (c.t === 'karte') { const r = tu(t, s, c)!.s; let v = w.next() * 0.3 + (r.kekse - s.kekse) * 2 + (zahl(s.farben) < zahl(r.farben) ? 0.4 : 0); for (let i = 0; i < t.platz.length; i++) if (frei(t, r, i)) { v += 0.35; if (!frei(t, s, i)) v += 0.4; if (!warum(t, r, i)) v += 1; } if (v > b) { b = v; z = c; } } }
    } else if (s.kekse && (s.kette >= 3 || s.pos >= s.stapel.length || zahl(s.da) < 5)) z = { t: 'keks' };
    else z = alle.find((c) => c.t === 'zieh') ?? alle[0];
    if (!z) break; const r = tu(t, s, z); if (!r) break; s = r.s;
  }
  return s;
}

