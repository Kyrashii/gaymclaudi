import { describe, expect, it } from 'vitest';
import { FAELLE } from '../faelle';

import { Akte, saetze } from './akte';
import { aufBild, RAUM } from './masse';
import { ARTEN, deutungen, krumel, type Sitzfall } from './krumel';
import { LAUNEN, geheim } from './typen';
import { FRISCH, Fortschritt } from '../fortschritt';
import { SFX } from '../sound';
import { pruefeSzene } from '../spiel/film';

/** Plays a case the way the hints tell to, and reports where it gets stuck. */
function spiele(a: Akte, stop = 999) {
  for (let i = 0; i < 200 && i < stop; i++) {
    const n = a.next();
    if (n.art === 'bericht') return 'bericht';
    if (n.art === 'fertig') return `stuck, knows ${a.s.weiss.join(' ')}`;
    if (n.art === 'suchen') { a.s.ort = n.stelle.ort; if (n.stelle.spur) a.finde(n.stelle.spur); a.lerne(n.stelle.gibt); }
    if (n.art === 'drehen') a.drehe(n.spur);
    if (n.art === 'fragen') { a.s.ort = a.fall.personen.find((p) => p.wer === n.frage.wer)!.ort; a.frage(n.frage.id); }
    if (n.art === 'widerspruch') expect(a.vorwurf(n.w.aussage, n.w.spur.replace('!', '')).ok).toBe(true);
    if (n.art === 'reihe') expect(a.ordne(a.reihe()!.karten.map((_, i) => i))).toBe(a.fall.reihe!.karten.length);
    if (n.art === 'auswahl') expect(a.waehle(a.auswahl()!.loesung)).toBe(true);
  }
  return 'too long';
}

describe.each(FAELLE.map((f) => [f.id, f] as const))('case %s', (_, f) => {
  it('can be solved from start to end, with every word of the report collected', () => {
    const a = new Akte(f); expect(spiele(a)).toBe('bericht');
    for (const [k, l] of Object.entries(f.bericht.luecken)) {
      const da = l.art === 'wer' ? a.verdacht() : a.woerter(l.art).map((w) => w.id);
      expect(da, k).toContain(l.loesung); expect(da.length, `gap ${k} needs something to choose from`).toBeGreaterThan(1);
    }
    const tinte = Object.fromEntries(Object.entries(f.bericht.luecken).map(([k, l]) => [k, l.loesung]));
    expect(a.pruefe(tinte)).toBe(0); expect(a.s.fehler).toBe(0);
  });
  it('allows a perfect score: every clue can be found, also after the solution is known', () => {
    const a = new Akte(f); spiele(a);
    for (let i = 0; i < 9; i++) for (const o of f.orte) for (const s of a.stellen(o)) if (s.spur) { a.finde(s.spur); a.drehe(s.spur); }
    expect(a.alleSpuren).toBe(true); expect(a.pfoten).toBe(3);
  });
  it('cannot be reported before the contradictions are uncovered', () => {
    const a = new Akte(f);
    for (let i = 0; i < 9; i++) { for (const o of f.orte) for (const s of a.stellen(o)) if (s.spur) { a.finde(s.spur); a.drehe(s.spur); } for (const p of f.personen) for (const q of a.fragen(p.wer)) a.frage(q.id); }
    expect(a.bereit).toBe(false);
  });
  it('mentions only what exists', () => {
    expect(pruefeSzene(f.szene, Object.keys(SFX))).toEqual([]); if (f.nachspiel) expect(pruefeSzene(f.nachspiel, Object.keys(SFX), ['dachs', 'daune', 'pips'])).toEqual([]);
    const texte = [f.auftakt, f.ende, ...f.personen.map((p) => p.gruss), ...f.personen.map((p) => p.wieder), ...f.fragen.map((q) => q.text), ...f.widersprueche.flatMap((w) => [w.text, ...Object.values(w.nah ?? {})]), ...f.stellen.flatMap((s) => (s.text ? [s.text] : [])), ...(f.auswahl ? [f.auswahl.text] : []), ...(f.reihe ? [f.reihe.text] : [])];
    for (const t of texte) for (const s of saetze(t)) expect(LAUNEN).toContain(s.laune);
    const gibt = new Set([...f.stellen.flatMap((s) => [...(s.gibt ?? []), ...(s.spur ? [s.spur] : [])]), ...f.fragen.flatMap((q) => q.gibt ?? []), ...f.widersprueche.flatMap((w) => w.gibt ?? []), ...(f.auswahl?.gibt ?? []), ...(f.reihe?.gibt ?? []), ...Object.entries(f.spuren).flatMap(([k, s]) => (geheim(s) ? [`${k}!`, ...(geheim(s)!.gibt ?? [])] : []))]);
    const braucht = [...Object.keys(f.woerter), ...Object.keys(f.aussagen), ...f.bericht.wenn, ...(f.reihe?.wenn ?? []), ...Object.values(f.dunkel ?? {}), ...[...f.stellen, ...f.fragen, ...f.personen].flatMap((x) => x.wenn ?? []), ...f.widersprueche.flatMap((w) => [w.aussage, w.spur])].map((w) => w.replace(/^!/, ''));
    expect(braucht.filter((b) => !gibt.has(b))).toEqual([]);
    for (const s of f.stellen) { if (s.spur) expect(f.spuren[s.spur], s.spur).toBeDefined(); const p = aufBild(...s.at); expect(p.x > 6 && p.x < RAUM.w - 6 && p.y > 6 && p.y < RAUM.h, `${s.spur ?? s.ding} is outside the picture`).toBe(true); expect(f.orte).toContain(s.ort); }
    for (const w of f.widersprueche) for (const k of Object.keys(w.nah ?? {})) expect(f.spuren[k], k).toBeDefined();
    for (const luecke of f.bericht.text.matchAll(/\{(\w+)\}/g)) expect(f.bericht.luecken[luecke[1]], luecke[1]).toBeDefined();
  });
});

it('a saved case goes on where it was', () => {
  const f = FAELLE[2], a = new Akte(f); spiele(a, 9);
  const b = new Akte(f, JSON.parse(JSON.stringify(a.s)));
  expect(b.next()).toEqual(a.next()); expect(spiele(b)).toBe('bericht');
});

it('a wrong accusation costs a biscuit, a clue whose secret side is unseen does not', () => {
  const a = new Akte(FAELLE[0]); a.frage('nacht'); a.finde('muetze'); a.finde('netz');
  expect(a.vorwurf('s-schlaf', 'muetze')).toEqual({ ok: false, naeher: true }); expect(a.s.fehler).toBe(0);
  a.vorwurf('s-schlaf', 'netz'); expect(a.s.fehler).toBe(1);
});

it('three puzzles a day make a streak that breaks when a day is missed', () => {
  const f = new Fortschritt({ data: structuredClone(FRISCH), write() {}, reset() {} }), tag = (d: string) => ['sitz', 'flunker', 'fund'].map((a) => f.tagFertig(a, d));
  expect(tag('2026-12-31')).toEqual([false, false, true]); expect(tag('2027-01-01').at(-1)).toBe(true); expect(f.d.tag.serie).toBe(2);
  expect(f.tagFertig('sitz', '2027-01-01')).toBe(false); tag('2027-01-03'); expect(f.d.tag.serie).toBe(1);
});

describe('small puzzles', () => {
  const wechsel = (n: number): number[][] => (n ? wechsel(n - 1).flatMap((p) => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)])) : [[]]);
  it.each(ARTEN.flatMap((a) => [0, 1, 2].map((s) => [a, s] as const)))('%s, level %i: always exactly one answer', (art, stufe) => {
    for (let seed = 1; seed <= (art === 'sitz' && stufe === 2 ? 12 : 60); seed++) {
      const k = krumel(art, stufe, seed * 7919, () => [[0, 1, -2]]);
      if (k.art === 'sitz') { const { hinweise, platz, gabe } = k as Sitzfall, P = wechsel(platz.length), G = gabe.length ? P : [[]]; const passt = P.flatMap((p) => G.filter((g) => hinweise.every((h) => h.gilt(p, g))).map((g) => [p, g])); expect(passt).toEqual([[platz, gabe]]); expect(hinweise.length).toBeLessThanOrEqual(9); }
      if (k.art === 'flunker') expect(deutungen(k)).toEqual([{ taeter: k.taeter, luegt: k.luegt }]);
      if (k.art === 'fund') { const d = k.liegt.map((l) => l.ding); expect(d.length).toBe([9, 13, 17][stufe]); expect(new Set(d).size).toBe(d.length); for (const g of k.gesucht) expect(d).toContain(g); }
    }
  });
});
