import { expect, test } from 'vitest';
import { CX, FIGUREN, PLAETZE, SPIELE, spiel, type FigurId, type Spiel } from './data';
import { World } from './world';

/* Plays through the same calls as a thumb, with the delay of a person. */
const kader = (ids: readonly FigurId[], plus = 0) => ids.map((id) => { const s = FIGUREN[id].stats; return { id, stats: { tempo: s.tempo + plus, schuss: s.schuss + plus, gefuehl: s.gefuehl + plus, abwehr: s.abwehr + plus } }; });
function partie(s: Spiel, seed: number, passt: boolean, plus = 0) {
  const w = new World({ platz: s.platz, heim: kader(['moppel', 'pieks', 'flitzi', 'lotti'], plus), gast: kader(PLAETZE[s.platz].team), regeln: s.regeln, staerke: s.staerke, seed, hilfe: 0.62 });
  let warte = 0, x = 0, y = 0, unterwegs = false, versucht = 0, angekommen = 0;
  for (let n = 0; n < 60 * 240 && w.phase !== 'ende'; n++) {
    if (w.phase === 'spiel' && (warte -= 1 / 60) <= 0) {
      warte = 0.22 + w.rng.next() * 0.15; const p = w.active, b = w.ball, dx = b.x - p.x, dy = b.y + 10 - p.y, l = Math.hypot(dx, dy) || 1;
      if (b.owner !== p) { x = dx / l; y = dy / l; if (b.owner?.team === 1 && l < 28 && w.rng.chance(0.35)) w.tipp(); }
      else {
        x = (CX - p.x) / 200; y = -1;
        if (b.y < 120) w.wisch(CX + (w.torwart(1).x > CX ? -1 : 1) * (w.weite[0] - 9) - b.x, -b.y, 0.7, 0);
        else if (passt && w.allein > 1) { const q = w.besterPass(p, 0, -1, 0.6); if (q?.slot) { w.pass(p, q); versucht++; unterwegs = true; } }
      }
    }
    w.step(1 / 60, x, y);
    for (const e of w.events) if (unterwegs && (e.art === 'annahme' || e.art === 'klau' || e.art === 'prall' || e.art === 'halten') && e.p) { unterwegs = false; if (!e.p.team) angekommen++; }
    w.events = [];
  }
  return { sieg: w.tore[0] > w.tore[1], versucht, angekommen };
}

test('passes arrive', () => {
  let n = 0, an = 0; for (const id of ['wiese-1', 'strand-1', 'laub-1']) for (let i = 0; i < 4; i++) { const r = partie(spiel(id), i * 77 + 3, true); n += r.versucht; an += r.angekommen; }
  expect(n).toBeGreaterThan(80); expect(an / n).toBeGreaterThan(0.7);
}, 60000);

test('later on, passing beats running straight ahead', () => {
  const spaet = SPIELE.filter((s) => ['laub', 'winter', 'mond'].includes(s.platz) && s.nr !== 3), siege = (passt: boolean) => spaet.reduce((n, s) => n + [1, 2, 3].filter((i) => partie(s, i * 91, passt, 2).sieg).length, 0);
  expect(siege(true)).toBeGreaterThan(siege(false) + 2);
}, 60000);
