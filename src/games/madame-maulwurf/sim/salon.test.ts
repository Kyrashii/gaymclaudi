import { expect, it } from 'vitest';
import { fertig, gibAus, stapel, zieheUm, type Art, type Partie } from './salon.ts';
import seeds from './salon.json';
import { loeseSalon } from './salonloeser.ts';

const anzahl = (p: Partie) => p.haufen.reduce((a, h) => a + h.karten.length, 0);
for (const [art, liste] of Object.entries(seeds)) it(`${art}: deals of the list can be won by the rules, without losing a card`, () => {
  for (const seed of liste.slice(0, 4)) {
    let p = gibAus(art as Art, seed); const n = anzahl(p), weg = loeseSalon(p, 60); if (!weg) throw new Error(`seed ${seed} has no way`);
    for (const z of weg) { const q = z === 'stapel' ? stapel(p) : zieheUm(p, z); if (!q) throw new Error(`seed ${seed}: move refused`); p = q; expect(anzahl(p)).toBe(n); }
    expect(fertig(p)).toBe(true); expect(new Set(p.haufen.flatMap((h) => h.karten.map((c) => c.id))).size).toBe(n);
  }
}, 60000);
