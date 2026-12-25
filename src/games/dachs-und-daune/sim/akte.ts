import type { Ding } from './dinge';
import { TIERE, geheim, type Fall, type Frage, type Gespraech, type Laune, type Ort, type Person, type Reihe, type Satz, type Spur, type Stelle, type Tier, type Widerspruch, type Wortart } from './typen';

export const KEKSE = 5;
/** All that is remembered of a case in progress. */
export interface Stand { id: string; ort: Ort; weiss: string[]; spuren: string[]; gesagt: string[]; widerlegt: string[]; getroffen: Tier[]; gelesen: string[]; fehler: number; auftakt: boolean; kranich: boolean; tinte: Record<string, string> }
export const neuerStand = (f: Fall): Stand => ({ id: f.id, ort: f.start, weiss: [], spuren: [], gesagt: [], widerlegt: [], getroffen: [], gelesen: [], fehler: 0, auftakt: false, kranich: false, tinte: {} });

export type Schritt =
  | { art: 'bericht' } | { art: 'widerspruch'; w: Widerspruch } | { art: 'auswahl' } | { art: 'reihe' } | { art: 'drehen'; spur: string }
  | { art: 'suchen'; stelle: Stelle } | { art: 'fragen'; frage: Frage } | { art: 'fertig' };

export const saetze = (g: Gespraech): Satz[] => g.trim().split('\n').map((zeile) => {
  const z = zeile.trim();
  if (z.startsWith('- ')) return { wer: null, laune: 'ruhig', text: z.slice(2) };
  const m = /^(\w+)(?: (\w+))?: (.+)$/.exec(z);
  if (!m || !TIERE.includes(m[1] as Tier)) throw new Error(`nobody says this: ${z}`);
  return { wer: m[1] as Tier, laune: (m[2] ?? 'ruhig') as Laune, text: m[3] };
});

/** A case being worked on. Holds no pictures and no words of its own, so a test can play it too. */
export class Akte {
  constructor(readonly fall: Fall, readonly s: Stand = neuerStand(fall)) {}
  kennt(id: string) { return this.s.weiss.includes(id); }
  gilt(wenn?: string[]) { return !wenn || wenn.every((w) => (w[0] === '!' ? !this.kennt(w.slice(1)) : this.kennt(w))); }
  lerne(ids: string[] = []) { const neu = ids.filter((i) => !this.kennt(i)); this.s.weiss.push(...neu); return neu; }

  stellen(ort = this.s.ort): Stelle[] { return this.fall.stellen.filter((x) => x.ort === ort && this.gilt(x.wenn) && !(x.weg && x.spur && this.s.spuren.includes(x.spur))); }
  personen(ort = this.s.ort): Person[] { return this.fall.personen.filter((p) => p.ort === ort && this.gilt(p.wenn)); }
  fragen(wer: Tier): Frage[] { return this.fall.fragen.filter((f) => f.wer === wer && this.gilt(f.wenn)); }
  gefragt(id: string) { return this.s.gesagt.includes(id); }
  /** What somebody has claimed so far, newest last. */
  aussagen(wer?: Tier) { return this.s.weiss.filter((i) => this.fall.aussagen[i] && (!wer || this.fall.aussagen[i].wer === wer)); }
  /** The order of events is worked out once, when everything about it is known. */
  reihe(): Reihe | null { const r = this.fall.reihe; return r && this.gilt(r.wenn) && !r.gibt.every((g) => this.kennt(g)) ? r : null; }
  /** `folge` holds the numbers of the cards. Returns how many stand in the right place. */
  ordne(folge: number[]) { const r = this.reihe()!, n = folge.filter((k, i) => k === i).length; if (n === r.karten.length) this.lerne(r.gibt); else this.s.fehler++; return n; }
  auswahl() { const a = this.fall.auswahl; return a && this.gilt(a.wenn) ? a : null; }

  finde(id: string) { const neu = !this.s.spuren.includes(id); if (neu) this.s.spuren.push(id); this.lerne([id]); return neu; }
  gedreht(id: string) { return this.kennt(`${id}!`); }
  /** The hidden side came into view. */
  drehe(id: string) { const s = this.fall.spuren[id], d = s && geheim(s); if (!d || this.gedreht(id)) return false; this.lerne([`${id}!`, ...(d.gibt ?? [])]); return true; }
  frage(id: string) { const f = this.fall.fragen.find((x) => x.id === id)!; if (!this.gefragt(id)) this.s.gesagt.push(id); return { frage: f, neu: this.lerne(f.gibt) }; }

  /** Holds a clue against a statement. `naeher`: right clue, but its secret side has not been seen. */
  vorwurf(aussage: string, spur: string): { ok: true; w: Widerspruch } | { ok: false; naeher: boolean; nah?: Gespraech } {
    const w = this.fall.widersprueche.find((x) => x.aussage === aussage && x.spur.replace('!', '') === spur);
    if (w && this.kennt(w.spur)) { if (!this.s.widerlegt.includes(aussage)) this.s.widerlegt.push(aussage); this.lerne(w.gibt); return { ok: true, w }; }
    const nah = this.fall.widersprueche.find((x) => x.aussage === aussage && x.nah?.[spur])?.nah![spur];
    if (!w && !nah) this.s.fehler++;
    return { ok: false, naeher: !!w, ...(nah ? { nah } : {}) };
  }
  waehle(ding: Ding) { const a = this.auswahl(); if (!a) return false; if (ding !== a.loesung) { this.s.fehler++; return false; } this.lerne(a.gibt); return true; }

  woerter(art: Wortart): { id: string; text: string }[] { return Object.entries(this.fall.woerter).filter(([id, w]) => w.art === art && this.kennt(id)).map(([id, w]) => ({ id, text: w.text })); }
  verdacht(): Tier[] { return [...new Set(this.fall.personen.map((p) => p.wer))]; }
  get bereit() { return this.gilt(this.fall.bericht.wenn); }
  /** Number of wrong words, or 0 when the report is right. */
  pruefe(tinte: Record<string, string>) { const n = Object.entries(this.fall.bericht.luecken).filter(([k, l]) => tinte[k] !== l.loesung).length; if (n) this.s.fehler++; return n; }

  /** The next useful thing to do. The hint button and the test that plays every case both ask here. */
  next(): Schritt {
    const { fall, s } = this;
    if (this.bereit) return { art: 'bericht' };
    const w = fall.widersprueche.find((x) => this.kennt(x.aussage) && !s.widerlegt.includes(x.aussage) && this.kennt(x.spur)); if (w) return { art: 'widerspruch', w };
    if (this.auswahl()) return { art: 'auswahl' };
    if (this.reihe()) return { art: 'reihe' };
    const d = s.spuren.find((id) => geheim(fall.spuren[id]) && !this.gedreht(id)); if (d) return { art: 'drehen', spur: d };
    const orte = [s.ort, ...fall.orte.filter((o) => o !== s.ort)];
    for (const o of orte) { const x = this.stellen(o).find((y) => y.spur && !fall.spuren[y.spur].extra && !s.spuren.includes(y.spur)); if (x) return { art: 'suchen', stelle: x }; }
    for (const o of orte) for (const p of this.personen(o)) { const q = this.fragen(p.wer).find((f) => !this.gefragt(f.id) && f.gibt?.length); if (q) return { art: 'fragen', frage: q }; }
    for (const o of orte) { const x = this.stellen(o).find((y) => y.spur ? !s.spuren.includes(y.spur) : y.gibt?.some((g) => !this.kennt(g))); if (x) return { art: 'suchen', stelle: x }; }
    return { art: 'fertig' };
  }
  /** Clues found and there to find in one place. */
  zaehler(ort = this.s.ort) {
    const alle = [...new Set(this.fall.stellen.filter((x) => x.ort === ort && x.spur).map((x) => x.spur!))];
    return { da: alle.filter((x) => this.s.spuren.includes(x)).length, von: alle.length };
  }
  get alleSpuren() { return Object.keys(this.fall.spuren).every((k) => this.s.spuren.includes(k)); }
  get pfoten() { return 1 + (this.s.fehler <= 2 ? 1 : 0) + (this.alleSpuren ? 1 : 0); }
  spur(id: string): Spur { return this.fall.spuren[id]; }
}
