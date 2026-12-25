import { Wuerfel, farbe, wert } from './karten.ts';
import { fertig, griff, heim, schritte, stapel, stapelGeht, zieheUm, type Partie, type Schritt } from './salon.ts';

export type Tat = Schritt | 'stapel';
const id = (p: Partie) => p.haufen.map((h) => String.fromCharCode(...h.karten.map((k) => 40 + k.k + (k.auf ? 60 : 0)))).sort().join('|');
const note = (p: Partie) => {
  let n = 0; const spinne = p.art.startsWith('spider');
  for (let i = 0; i < p.haufen.length; i++) { const h = p.haufen[i], l = h.karten;
    if (h.art === 'z') n += l.length * (spinne ? 5 : 4);
    else if (h.art === 'f') n -= l.length * 2.2;
    else if (h.art === 't') {
      if (p.art === 'pyramide') { n -= l.length * 5; continue; }
      if (!l.length) n += 7;
      for (let j = 0; j < l.length; j++) { if (!l[j].auf) n -= 4.5; else if (j && l[j - 1].auf) { const a = l[j - 1].k, b = l[j].k; if (wert(a) === wert(b) + 1) n += spinne ? (farbe(a) === farbe(b) ? 2.6 : 0.5) : 0.9; else n -= wert(a) < wert(b) ? 1.8 : 0.4; } }
      if (spinne) n += griff(p, i) * 0.25;
    } else if (h.art === 's' && spinne) n += l.length * 0.06;
  }
  return n;
};
interface Knoten { p: Partie; tat: Tat | null; vor: Knoten | null; w: number }
/** Beam search over the open cards. Null means only that it found nothing. */
export function loeseSalon(start: Partie, breite = 120, tiefe = 260, w = new Wuerfel(1)): Tat[] | null {
  let strahl: Knoten[] = [{ p: start, tat: null, vor: null, w: 0 }]; const gesehen = new Set([id(start)]);
  for (let d = 0; d < tiefe && strahl.length; d++) {
    const neu: Knoten[] = [];
    for (const k of strahl) {
      const s = heim(k.p), taten: Tat[] = s ? [s] : [...schritte(k.p), ...(stapelGeht(k.p) ? ['stapel' as const] : [])];
      for (const t of taten) { const p = t === 'stapel' ? stapel(k.p) : zieheUm(k.p, t); if (!p) continue; const q = id(p); if (gesehen.has(q)) continue; gesehen.add(q); const n = { p, tat: t, vor: k, w: note(p) + w.next() * 1.5 }; if (fertig(p)) { const r: Tat[] = []; for (let x: Knoten | null = n; x?.tat; x = x.vor) r.push(x.tat); return r.reverse(); } neu.push(n); }
    }
    neu.sort((a, b) => b.w - a.w); neu.length = Math.min(neu.length, breite); strahl = neu;
  }
  return null;
}
