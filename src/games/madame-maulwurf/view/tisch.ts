import { clamp, ease } from '@kit';
import { farbe, KEKS, WERTE, wert } from '../sim/karten.ts';
import { GROSS } from '../sim/grosse.ts';
import { loese } from '../sim/loeser.ts';
import { alsText, ausText, darfGross, frei, froschNaechstes, gefroren, gewonnen, gib, hatBit, karteJetzt, leuchtet, rest, spielbar, still, tu, warum, zahl, zu, type Legung, type Stand, type Tisch, type Zug } from '../sim/spiel.ts';
import { STUFEN, type Ton } from '../sound';
import type { Bild } from './bild';
import type { Fx } from './fx';
import { karteBild, kleinesZeichen, L, rueckenBild, TON, XS, zubehoer } from './karten';
import { maleLand } from './gelaende';
import { maleTuch, tuchKante, TUECHER } from './tuch';

interface Flug { k: number; x0: number; y0: number; x1: number; y1: number; t: number; dauer: number; dreh: number; bogen: number; hinten?: boolean; art?: 'keks'; an: () => void }
export interface Melder { ton(n: Ton, halb?: number): void; tick(k: 'tick' | 'bump' | 'thud' | 'cheer'): void; geaendert(): void; sag(text: string): void; fertig(rest: number, kette: number): void; still(): void }
const DX = 17.6, DY = 12;

/** The card table: draws a game of sim/spiel.ts, plays its moves back and takes the taps. */
export class Tischbild {
  readonly tisch: Tisch; s: Stand; readonly start: Stand;
  zuege: string[] = []; private alt: Stand[] = [];
  geholfen = false; vorbei = false;
  /** A big card that waits for its target. */ ziel: string | null = null;
  private flug: Flug[] = []; private zeit = 0;
  /** What lies in the paws right now; follows the flights. */ private hand: number[]; private offen: number[]; private wackel: number[]; private gelegt: number[]; private wach: number[]; private zeigeKekse: number; private zeigeFarben = 0; private zeigeKette = 0;
  private frosch: { x: number; y: number; t: number; vx: number; vy: number } | null = null; private froschBlatt = -1;
  private tippZug: { z: Zug; t: number } | null = null; private hoch = 0; private zugleich = 0;
  private kante = 0; private raum: HTMLCanvasElement | null = null; private freude = 0; private sorge = 0;
  private tuch!: HTMLCanvasElement; private hinten!: HTMLCanvasElement; private klein!: HTMLCanvasElement;
  /** Places in art pixels. */ ort = { bx: 0, by: 0, bk: 1, stapel: { x: 0, y: 0 }, kugel: { x: 0, y: 0 }, hand: [{ x: 0, y: 0 }], kekse: { x: 0, y: 0 }, kette: { x: 0, y: 0 } };

  constructor(private b: Bild, private fx: Fx, private m: Melder, readonly legung: Legung, readonly gross: string[], private look: { ruecken: string; tuch: string; /** Who sits across the table, and where. */ gast?: string; land?: string }, o: { zuege?: string[]; start?: { zieh?: number; kekse?: number } } = {}) {
    const r = gib(legung, gross, o.start); this.tisch = r.tisch; this.s = this.start = r.stand;
    for (const z of o.zuege ?? []) { const n = tu(this.tisch, this.s, ausText(z)); if (!n) break; this.alt.push(this.s); this.zuege.push(z); this.s = n.s; }
    const n = this.tisch.platz.length, neu = !this.zuege.length;
    this.hand = this.s.hand.slice(); this.zeigeKekse = this.s.kekse; this.zeigeFarben = this.s.farben; this.zeigeKette = this.s.kette;
    this.offen = Array.from({ length: n }, (_, i) => (this.liegtOffen(i) ? (neu ? -0.5 - i * 0.028 : 1) : 0)); this.wackel = Array(n).fill(0); this.wach = Array.from({ length: n }, () => Math.random() * 6); this.gelegt = Array.from({ length: n }, (_, i) => (neu ? -i * 0.028 : 1));
    this.layout();
  }
  get kannZurueck() { return this.alt.length > 0 && !this.vorbei; }
  private liegtOffen(i: number) { return this.tisch.platz[i].offen || this.tisch.gross.includes('mond') || frei(this.tisch, this.s, i); }

  layout() {
    const { b } = this, { w, h } = b, { safe, css } = b.view, s = b.s, sicher = { top: safe.top / s, right: safe.right / s, bottom: safe.bottom / s, left: safe.left / s }; void css;
    const p = this.tisch.platz, maxY = Math.max(...p.map((q) => q.y)) * DY + L.h, zwei = this.s.hand.length > 1, o = this.ort;
    let feld: { x: number; y: number; w: number; h: number };
    if (b.breit) {
      const rechts = zwei ? 100 : 92, cx = w - sicher.right - rechts / 2 - 6, links = b.css(150) + sicher.left; feld = { x: links, y: sicher.top + 6, w: w - links - rechts - sicher.right - 12, h: h - sicher.top - sicher.bottom - 12 };
      const m = h / 2 + 8; o.hand = zwei ? [{ x: cx - 37, y: m - 52 }, { x: cx + 3, y: m - 52 }] : [{ x: cx - 34, y: m - 52 }]; o.stapel = { x: cx - 42, y: m + 18 }; o.kugel = { x: cx + 21, y: m + 66 }; o.kette = { x: zwei ? cx : cx - 17, y: m + 4 }; o.kekse = { x: cx - 38, y: m - 98 };
      if (!zwei) o.kekse = { x: cx + 11, y: m - 46 };
    } else {
      const oben = b.css(62) + sicher.top, unten = b.css(70) + sicher.bottom, y = h - unten - L.h; feld = { x: 0, y: oben, w, h: y - 20 - oben };
      const breite = zwei ? 192 : 186, x = (w - breite) / 2; o.stapel = { x, y }; o.kugel = { x: x + (zwei ? 55 : 58), y: y + 46 }; o.hand = zwei ? [{ x: x + 80, y }, { x: x + 118, y }] : [{ x: x + 90, y }]; o.kekse = { x: x + (zwei ? 162 : 158), y: y + 6 }; o.kette = { x: o.hand[0].x + (zwei ? 37 : 17), y: y - 11 };
    }
    // If there is room, the guest looks over the edge of the table.
    const sitz = b.breit ? 0 : clamp(feld.h - maxY - 46, 46, 62); this.kante = this.look.gast && feld.h - maxY >= sitz + 6 ? feld.y + sitz : 0; if (this.kante) { feld.y += sitz; feld.h -= sitz; }
    // Narrow shapes get larger cards.
    const xs = p.map((q) => q.x * DX), x0 = Math.min(...xs), x1 = Math.max(...xs) + L.w; o.bk = Math.max(0.5, Math.min(1.3, (feld.w - 2) / (x1 - x0 + 1), feld.h / maxY)); if (o.bk > 1) o.bk = Math.max(1, Math.floor(o.bk * s) / s);
    o.bx = b.rund(feld.x + feld.w / 2 - ((x0 + x1) / 2) * o.bk); o.by = b.rund(feld.y + Math.max(0, (feld.h - maxY * o.bk) / (this.kante ? 3.2 : 2))); this.luecke = b.breit ? 0 : o.kette.y - 8 - (o.by + maxY * o.bk);
    this.tuch = maleTuch(this.look.tuch, w, h - this.kante); this.raum = this.kante && this.look.land ? maleLand(b, this.look.land, w, this.kante * 1.7, true) : null; this.hinten = rueckenBild(this.look.ruecken, L); this.klein = rueckenBild(this.look.ruecken, XS); void this.klein;
  }
  /** Art pixels between the cards and the paws, enough for a line of advice or not. */ luecke = 0;
  platz(i: number) { const p = this.tisch.platz[i], o = this.ort; return { x: o.bx + p.x * DX * o.bk, y: o.by + p.y * DY * o.bk }; }

  /* ------------------------------------------------------------ moves */
  tu(z: Zug): boolean {
    if (this.vorbei) return false; const r = tu(this.tisch, this.s, z), { m, fx, ort: o } = this; if (!r) return false;
    this.alt.push(this.s); this.zuege.push(alsText(z)); const vorher = this.s; this.s = r.s; this.tippZug = null; this.ziel = null; let warte = 0;
    for (const e of r.ev) {
      if (e.e === 'nimm') {
        const a = this.platz(e.i), ziel = o.hand[e.p], kette = e.kette, k = e.k, eis = hatBit(this.tisch.eis, e.i), farben = r.s.farben;
        if (e.mit) { warte = 0.16; this.zugleich++; }
        this.flug.push({ k, x0: a.x, y0: a.y, x1: ziel.x, y1: ziel.y, t: -warte, dauer: 0.27, dreh: Math.random() < 0.5 ? 6.283 : -6.283, bogen: 26, an: () => { this.hand[e.p] = k; this.zeigeKette = kette; this.zeigeFarben = farben; this.hoch = 1; m.ton('nimm', STUFEN[Math.min(STUFEN.length - 1, kette - 1)]); const f = farbe(k), t = f < 0 ? ['#ffffff', '#ffd25a', '#a9d8ff'] : TON[f]; fx.funken(ziel.x + 17, ziel.y + 20, [t[0], t[1], '#fff6d8'], 5 + Math.min(12, kette)); if (kette >= 3) this.freude = 0.9; if (kette >= 5 && kette % 5 === 0) { fx.wort(ziel.x + 17, ziel.y - 18, ['Fein!', 'Prächtig!', 'Schicksalhaft!', 'Unglaublich!', 'Potzblitz!'][Math.min(4, kette / 5 - 1)], '#ffe27a'); m.tick('bump'); } } });
        if (eis) { fx.funken(a.x + 17, a.y + 20, ['#ffffff', '#a9e4ff'], 14); m.ton('eis'); } m.tick('tick');
      } else if (e.e === 'zieh') {
        const ziel = o.hand[e.p], k = e.k; m.ton('zieh'); this.sorge = 1.3; this.freude = 0; if (e.riss >= 3) fx.wort(ziel.x + 17, ziel.y - 14, `Kette: ${e.riss}`);
        this.zeigeKette = r.s.kette; this.zeigeFarben = r.s.farben; this.flug.push({ k, x0: o.stapel.x, y0: o.stapel.y, x1: ziel.x, y1: ziel.y, t: 0, dauer: 0.2, dreh: 0, bogen: 10, hinten: true, an: () => { this.hand[e.p] = k; m.ton('leg'); } });
      } else if (e.e === 'keksgegessen') { const ziel = o.hand[e.p]; this.zeigeKekse--; this.flug.push({ k: KEKS, x0: o.kekse.x, y0: o.kekse.y, x1: ziel.x, y1: ziel.y, t: 0, dauer: 0.24, dreh: 6.283, bogen: 20, an: () => { this.hand[e.p] = KEKS; m.ton('knack'); m.tick('bump'); fx.funken(ziel.x + 17, ziel.y + 22, ['#ffd25a', '#f0a040', '#ffffff'], 16); } }); }
      else if (e.e === 'keks') { const a = e.warum === 'licht' ? this.platz(e.i) : { x: o.kette.x - 17, y: o.kette.y - 10 }; this.flug.push({ k: KEKS, art: 'keks', x0: a.x + 17, y0: a.y + 24, x1: o.kekse.x + 14, y1: o.kekse.y + 24, t: -0.3 - warte, dauer: 0.5, dreh: 0, bogen: 40, an: () => { this.zeigeKekse = Math.min(this.zeigeKekse + 1, this.s.kekse); m.ton(e.warum === 'licht' ? 'licht' : 'keks'); fx.ring(o.kekse.x + 14, o.kekse.y + 16, '#ffd25a'); fx.wort(o.kekse.x + 10, o.kekse.y - 2, 'Glückskeks!', '#ffd86a'); } }); }
      else if (e.e === 'schloss') { m.ton('schloss'); this.tisch.platz.forEach((_, i) => { if (hatBit(this.tisch.schloss, i) && hatBit(this.s.da, i)) { const a = this.platz(i); fx.funken(a.x + 17, a.y + 26, ['#ffd25a', '#d4d2e4', '#fff6d8'], 9); } }); }
      else if (e.e === 'frosch') { const a = this.platz(e.von); m.ton('frosch', Math.random() * 4); if (e.nach < 0) this.frosch = { x: a.x, y: a.y, t: 0, vx: 90 * (a.x > this.b.w / 2 ? 1 : -1), vy: -130 }; else this.frosch = { x: a.x, y: a.y, t: 0, vx: 0, vy: 0 }; this.froschBlatt = e.nach; }
      else if (e.e === 'weg') { const a = this.platz(e.i); fx.funken(a.x + 17, a.y + 22, ['#ffffff', '#cfe6ff', '#a9c8f0'], 22, 55); }
      else if (e.e === 'tausch') { const a = this.platz(e.i), q = o.hand[e.p], neu = r.s.hand[e.p], her = r.s.karten[e.i]; void her; this.flug.push({ k: neu, x0: a.x, y0: a.y, x1: q.x, y1: q.y, t: 0, dauer: 0.35, dreh: 0, bogen: 30, an: () => { this.hand[e.p] = neu; m.ton('leg'); } }); this.gelegt[e.i] = -0.1; fx.funken(a.x + 17, a.y + 22, ['#ff9fb0', '#fff0d0'], 12); }
      else if (e.e === 'gross') { m.ton('gross'); m.tick('bump'); fx.wort(this.b.w / 2, o.kette.y - 14, GROSS[e.id].name, '#ffe27a'); if (e.id === 'schnecke') fx.funken(o.kugel.x, o.kugel.y - 22, ['#c8b8ff', '#ffffff'], 12); }
      else if (e.e === 'fertig') this.ende();
    }
    void vorher; if (!this.vorbei && still(this.tisch, this.s)) { const da = this.s; this.nach(0.9, () => { if (this.s === da) { m.ton('still'); m.still(); } }); }
    m.geaendert(); return true;
  }
  private spaeter: { t: number; f: () => void }[] = [];
  private nach(t: number, f: () => void) { this.spaeter.push({ t, f }); }
  /** What is left over flies up card by card and counts. */
  private ende() {
    this.vorbei = true; const r = rest(this.s), n = this.s.stapel.length - this.s.pos, o = this.ort; this.nach(0.75, () => { this.fx.jubel(); this.m.ton('fertig'); this.m.tick('cheer'); });
    for (let i = 0; i < n; i++) this.nach(1 + i * 0.09, () => { this.uebrig = n - i - 1; this.fx.funken(o.stapel.x + 17, o.stapel.y + 8, ['#ffd25a', '#fff6d8'], 5); this.m.ton('dreh', i); this.flug.push({ k: 0, hinten: true, x0: o.stapel.x, y0: o.stapel.y, x1: this.b.w / 2 - 17, y1: -60, t: 0, dauer: 0.5, dreh: 3, bogen: -10, an: () => {} }); });
    this.nach(1.5 + n * 0.09, () => this.m.fertig(r, this.s.beste));
  }
  private uebrig = -1;
  zurueck() {
    if (!this.kannZurueck) return; this.s = this.alt.pop()!; this.zuege.pop(); this.flug = []; this.spaeter = []; this.frosch = null; this.tippZug = null; this.ziel = null; this.hand = this.s.hand.slice(); this.zeigeKekse = this.s.kekse; this.zeigeFarben = this.s.farben; this.zeigeKette = this.s.kette;
    this.gelegt = this.gelegt.map(() => 1); this.offen = this.offen.map((v, i) => (this.liegtOffen(i) ? Math.max(v, 0) : 0)); this.m.ton('zurueck'); this.m.geaendert();
  }
  /** Shows a good move. If nothing leads to the end from here, says how many steps back it still did. */
  tipp() {
    if (this.vorbei) return; this.geholfen = true; let l = loese(this.tisch, this.s, 260);
    if (l) { this.tippZug = { z: l.zuege[0], t: 3.2 }; this.m.ton('orakel'); if (l.zuege[0].t === 'zieh') this.m.sag('Die Kugel flüstert: Zieh eine Karte.'); if (l.zuege[0].t === 'keks') this.m.sag('Die Kugel flüstert: Jetzt wäre ein Keks schön.'); return; }
    for (let i = this.alt.length - 1, n = 1; i >= 0; i--, n++) { if (n > 12 && n % 4) continue; l = loese(this.tisch, this.alt[i], 160); if (l) { this.m.ton('orakel'); this.m.sag(`Von hier sehe ich nur Nebel. ${n === 1 ? 'Einen Schritt' : `${n} Schritte`} zurück ging es noch auf.`); return; } }
    this.m.sag('Von hier sehe ich nur Nebel. Leg am besten neu.');
  }

  /* ------------------------------------------------------------- taps */
  /** The topmost card under a finger. The finger may miss a free card by a few pixels. */
  treffer(x: number, y: number) {
    const k = this.ort.bk, n = this.tisch.platz.length; let best = -1, d = 7;
    for (let i = n - 1; i >= 0; i--) if (hatBit(this.s.da, i)) { const p = this.platz(i); if (x >= p.x && x < p.x + L.w * k && y >= p.y && y < p.y + L.h * k) return i; }
    for (let i = 0; i < n; i++) if (frei(this.tisch, this.s, i)) { const p = this.platz(i), q = Math.max(p.x - x, x - p.x - L.w * k, p.y - y, y - p.y - L.h * k, 0); if (q < d) { d = q; best = i; } }
    return best;
  }
  tippe(x: number, y: number) {
    if (this.vorbei || this.gelegt.some((v) => v < 0.4)) { this.gelegt = this.gelegt.map((v) => Math.max(v, 0.9)); this.offen = this.offen.map((v) => (v < 0 ? 0 : v)); if (this.vorbei) return; }
    const o = this.ort, in_ = (p: { x: number; y: number }, w: number, h: number, r = 4) => x >= p.x - r && x < p.x + w + r && y >= p.y - r && y < p.y + h + r;
    const i = this.treffer(x, y);
    if (i >= 0) return this.karte(i);
    if (in_(o.stapel, L.w, L.h, 6) || in_({ x: o.kugel.x - 19, y: o.kugel.y - 42 }, 38, 42)) { if (!this.tu({ t: 'zieh' })) { this.m.ton('nein'); this.m.sag('Der Stapel ist leer.'); } return; }
    if (in_(o.kekse, 30, 40, 5)) { if (!this.tu({ t: 'keks' })) { this.m.ton('nein'); this.m.sag(this.s.kekse ? 'Auf den Keks passt schon jede Karte.' : 'Für einen Glückskeks brauchst du Herz, Karo, Klee und Pik in einer Kette.'); } return; }
    o.hand.forEach((h, p) => { if (in_(h, L.w, L.h) && this.s.hand.length > 1 && this.tu({ t: 'pfote', p })) this.m.ton('tap'); });
  }
  karte(i: number) {
    if (this.ziel) { const id = this.ziel; if (!this.tu({ t: 'gross', id, i })) { this.m.ton('nein'); this.wackel[i] = 0.35; this.m.sag('Das geht nur mit einer freien Karte.'); } return; }
    const g = warum(this.tisch, this.s, i); if (!g) { this.tu({ t: 'karte', i }); return; }
    this.wackel[i] = 0.35; this.m.ton('nein'); const h = this.s.hand[this.s.pfote], v = wert(h);
    if (g === 'schloss') this.m.sag('Verschlossen. Erst die Karte mit dem Schlüssel nehmen.'); else if (g === 'frosch') this.m.sag('Da sitzt der Frosch. Beim Ziehen hüpft er weiter.'); else if (g === 'eis') this.m.sag(`Gefroren. Erst ${3 - this.s.kette === 1 ? 'noch eine Karte' : `noch ${3 - this.s.kette} Karten`} am Stück nehmen.`);
    else if (g === 'paar') this.m.sag('Die beiden tanzen nur, wenn beide Karten frei sind.'); else if (g === 'wert' && this.s.hand.length === 1) this.m.sag(`Auf ${WERTE[v]} passt ${WERTE[v === 1 ? 13 : v - 1]} oder ${WERTE[v === 13 ? 1 : v + 1]}.`); else if (g === 'wert') this.m.sag('Die passt gerade auf keine der beiden Pfoten.');
  }
  /** For the first steps: a card that can be taken now, or -1. */
  naechste() { return spielbar(this.tisch, this.s)[0] ?? -1; }
  wertVon(i: number) { return wert(this.s.karten[i]); }
  zeige(i: number) { this.tippZug = { z: i < 0 ? { t: 'zieh' } : { t: 'karte', i }, t: 60 }; }
  grosse(id: string) {
    if (this.ziel === id) { this.ziel = null; this.m.geaendert(); return; } if (!darfGross(this.tisch, this.s, id)) { this.m.ton('nein'); return; }
    if (GROSS[id].ziel) { this.ziel = id; this.m.ton('tap'); this.m.sag(id === 'wolke' ? 'Welche freie Karte soll davonschweben?' : 'Mit welcher freien Karte tauschen?'); this.m.geaendert(); } else this.tu({ t: 'gross', id });
  }

  /* ------------------------------------------------------------ frames */
  update(dt: number) {
    this.zeit += dt; this.freude = Math.max(0, this.freude - dt); this.sorge = Math.max(0, this.sorge - dt); this.hoch = Math.max(0, this.hoch - dt * 5); if (this.tippZug && (this.tippZug.t -= dt) <= 0) this.tippZug = null;
    for (const f of this.flug.slice()) { f.t += dt; if (f.t >= f.dauer) { this.flug.splice(this.flug.indexOf(f), 1); f.an(); } }
    if (this.spaeter.length) { const l = this.spaeter; this.spaeter = []; for (const e of l) { e.t -= dt; if (e.t <= 0) e.f(); else this.spaeter.push(e); } }
    for (let i = 0; i < this.offen.length; i++) {
      this.wackel[i] = Math.max(0, this.wackel[i] - dt); if (this.gelegt[i] < 1) { const v = this.gelegt[i]; this.gelegt[i] = Math.min(1, v + dt * 4.5); if (v < 0 && this.gelegt[i] >= 0) this.m.ton('dreh'); }
      if (hatBit(this.s.da, i) && this.offen[i] < 1 && this.liegtOffen(i)) { this.offen[i] = Math.min(1, this.offen[i] + dt * (this.offen[i] < 0 ? 1 : 5.5)); }
      if ((this.wach[i] -= dt) < -0.14) this.wach[i] = 2 + Math.random() * 6;
    }
    if (this.frosch) { this.frosch.t += dt; if (this.froschBlatt < 0) { this.frosch.x += this.frosch.vx * dt; this.frosch.y += this.frosch.vy * dt; this.frosch.vy += 360 * dt; if (this.frosch.t > 1.6) this.frosch = null; } else if (this.frosch.t > 0.36) this.frosch = null; }
  }
  private bild(c: HTMLCanvasElement, x: number, y: number, o: { k?: number; dreh?: number; sx?: number; a?: number; schatten?: number } = {}) {
    const { g } = this.b, k = o.k ?? 1, w = c.width, h = c.height; g.save(); if (o.a !== undefined) g.globalAlpha = o.a;
    g.translate(this.b.rund(x) + (w * k) / 2, this.b.rund(y) + (h * k) / 2); if (o.dreh) g.rotate(o.dreh); g.scale(k * (o.sx ?? 1), k);
    if (o.schatten) { g.globalAlpha *= 0.28; g.fillStyle = '#170d30'; g.fillRect(-w / 2 + 1, -h / 2 + 1 + o.schatten, w - 1, h - 1); g.globalAlpha = o.a ?? 1; }
    g.drawImage(c, -w / 2, -h / 2); g.restore();
  }
  render() {
    const { b, ort: o, s, tisch: t } = this, { g } = b; b.anfang(); if (this.kante) this.gegenueber(); g.drawImage(this.tuch, 0, this.kante);
    if (this.kante) tuchKante(g, TUECHER[this.look.tuch]?.saum ?? '#ffcf5a', this.kante, b.w);
    if (this.ziel) { g.globalAlpha = 0.35; g.fillStyle = '#140c2c'; g.fillRect(0, 0, b.w, b.h); g.globalAlpha = 1; }
    for (let i = 0; i < t.platz.length; i++) if (hatBit(s.da, i) && this.gelegt[i] > 0) this.legKarte(i);
    this.maleFrosch(); this.unten();
    for (const f of this.flug) if (f.t > 0) {
      const u = ease.inOut(clamp(f.t / f.dauer)), x = f.x0 + (f.x1 - f.x0) * u, y = f.y0 + (f.y1 - f.y0) * u - Math.sin(u * Math.PI) * f.bogen;
      if (f.art === 'keks') b.figur('d-keks', 'idle', 0, x, y, { rot: u * 6.283, k: 1 }); else if (f.hinten) { const v = this.vorbei ? 0 : u; this.bild(v > 0.5 ? karteBild(b, f.k) : this.hinten, x, y, { sx: Math.max(0.04, Math.abs(Math.cos(v * Math.PI))), dreh: f.dreh * u, schatten: 3 }); } else this.bild(karteBild(b, f.k, L, 2), x, y, { dreh: f.dreh * u, k: o.bk + (1 - o.bk) * u, schatten: 4 });
    }
  }
  private gegenueber() {
    const { b, kante: y, zeit: t } = this, { g } = b; if (this.raum) g.drawImage(this.raum, 0, 0); const x = b.w * 0.5, froh = this.freude > 0 || this.vorbei;
    b.figur(this.look.gast!, froh ? 'froh' : this.sorge > 0 ? 'frage' : 'idle', t, x, y + 15);
  }
  private legKarte(i: number) {
    const { b, tisch: t, s, ort: o } = this, { g } = b, p = this.platz(i), da = frei(t, s, i), v = this.gelegt[i], u = ease.out(clamp(v)), x = o.stapel.x + (p.x - o.stapel.x) * u + (this.wackel[i] ? Math.sin(this.wackel[i] * 50) * 2.2 * (this.wackel[i] / 0.35) : 0), y = o.stapel.y + (p.y - o.stapel.y) * u, f = clamp(this.offen[i]), k = o.bk, sx = f > 0 && f < 1 ? Math.max(0.04, Math.abs(Math.cos(f * Math.PI))) : 1, auf = f >= 0.5;
    const tipp = this.tippZug?.z.t === 'karte' && this.tippZug.z.i === i, wahl = this.ziel && da && s.frosch !== i, hub = tipp || wahl ? 1.5 + Math.sin(this.zeit * 7) * 1.5 : 0;
    if (tipp || wahl) { g.globalAlpha = 0.55 + Math.sin(this.zeit * 7) * 0.3; g.fillStyle = '#ffe27a'; g.fillRect(b.rund(x) - 2, b.rund(y - hub) - 2, L.w * k + 4, L.h * k + 4); g.globalAlpha = 1; }
    this.bild(auf ? karteBild(b, karteJetzt(t, s, i), L, da && this.wach[i] < 0 ? 1 : 0) : this.hinten, x, y - hub, { k, sx, schatten: da ? 2 : 1 });
    if (auf && f >= 1) {
      const z = (a: Parameters<typeof zubehoer>[0], n = 0) => this.bild(zubehoer(a, n), x, y - hub, { k });
      if (hatBit(t.mond, i)) z('mond'); if (t.schluessel === i) z('schluessel'); if (t.paar[i] >= 0 && hatBit(s.da, t.paar[i])) z('schleife', Math.min(i, t.paar[i])); if (hatBit(t.eis, i) && gefroren(t, s, i)) z('eis'); if (zu(t, s, i)) z('schloss');
    }
    if (!da && v >= 1) { g.globalAlpha = 0.2; g.fillStyle = '#2a1a50'; g.fillRect(b.rund(x) + 1, b.rund(y) + 1, L.w * k - 2, L.h * k - 2); g.globalAlpha = 1; }
    if (t.licht[i] >= 0 && v >= 1) { const an = leuchtet(t, s, i), wx = x + (L.w - 7) * k, wy = y + 12 * k + (an ? Math.sin(this.zeit * 3 + i) : 0); if (an) { g.globalAlpha = 0.25 + Math.sin(this.zeit * 4 + i) * 0.1; g.fillStyle = '#f0ff9a'; g.beginPath(); g.arc(wx, wy - 6, 11, 0, 7); g.fill(); g.globalAlpha = 1; } b.figur('wurm', an ? 'wach' : 'schlaf', this.zeit, wx, wy); if (an) { this.schild(`${t.licht[i] - s.gezogen + 1}`, wx + 1, wy + 7, '#3a5a20', '#eaff9a'); } }
  }
  private schild(text: string, x: number, y: number, grund: string, f: string) { const { g } = this.b; g.font = '10px Jersey'; g.textAlign = 'center'; const w = Math.ceil(g.measureText(text).width) + 5; g.fillStyle = grund; g.beginPath(); g.roundRect(this.b.rund(x - w / 2), this.b.rund(y - 7.5), w, 9.5, 3); g.fill(); g.fillStyle = f; g.fillText(text, x + 0.3, y); }
  private maleFrosch() {
    const { s, tisch: t, b, ort: o } = this, k = o.bk; if (s.frosch < 0 && !this.frosch) return; const fuss = (i: number) => { const p = this.platz(i); return { x: p.x + 17 * k, y: p.y + 40 * k }; };
    if (s.frosch >= 0 && s.pos < s.stapel.length && !this.vorbei && this.gelegt[s.frosch] >= 1) { const n = froschNaechstes(t, s); if (n >= 0) { const p = fuss(n); b.figur('s-seerose', 'idle', 0, p.x + 9 * k, p.y + 6 * k, { k: 0.42, a: 0.72 + Math.sin(this.zeit * 3) * 0.2 }); } }
    if (this.frosch && this.froschBlatt < 0) { b.figur('frosch', 'sprung', 0, this.frosch.x + 17, this.frosch.y + 40); return; }
    if (s.frosch < 0 || this.gelegt[s.frosch] < 1) return; const z = fuss(s.frosch);
    if (this.frosch) { const u = clamp(this.frosch.t / 0.34), x = this.frosch.x + 17 * k, y = this.frosch.y + 40 * k; b.figur('frosch', 'sprung', 0, x + (z.x - x) * u, y + (z.y - y) * u - Math.sin(u * Math.PI) * 38); } else b.figur('frosch', 'idle', this.zeit, z.x, z.y);
  }
  /** Stock, crystal ball, paws, cookies and what the chain has collected. */
  private unten() {
    const { b, s, ort: o, tisch: t } = this, { g } = b, saum = TUECHER[this.look.tuch]?.saum ?? '#ffcf5a', n = this.uebrig >= 0 ? this.uebrig : s.stapel.length - s.pos, ziehTipp = this.tippZug?.z.t === 'zieh', keksTipp = this.tippZug?.z.t === 'keks';
    const feld = (p: { x: number; y: number }) => { g.globalAlpha = 0.35; g.strokeStyle = saum; g.lineWidth = 1; g.beginPath(); g.roundRect(b.rund(p.x) + 0.5, b.rund(p.y) + 0.5, L.w - 1, L.h - 1, 3); g.stroke(); g.globalAlpha = 1; };
    feld(o.stapel); for (let i = Math.min(3, Math.ceil(n / 4)) - 1; i >= 0; i--) this.bild(this.hinten, o.stapel.x + (ziehTipp ? Math.sin(this.zeit * 8) : 0), o.stapel.y - (2 - i) * 0 - i * -1.4 + (i ? 0 : -1), { schatten: 1 }); if (n) this.schild(`${n}`, o.stapel.x + 17, o.stapel.y + L.h + 1, '#2f2456', '#ffe9b0');
    // The ball shows what comes next.
    const kx = o.kugel.x, ky = o.kugel.y, seh = t.gross.includes('brille') ? 3 : 1; g.globalAlpha = 0.22; g.fillStyle = '#c8b0ff'; g.beginPath(); g.arc(kx, ky - 24, 21 + Math.sin(this.zeit * 2) * 1.5, 0, 7); g.fill(); g.globalAlpha = 1; b.figur('kugel', 'idle', 0, kx, ky + 1);
    if (n && !this.vorbei) { for (let i = Math.min(seh, n) - 1; i >= 0; i--) this.bild(karteBild(b, s.stapel[s.pos + i], XS), kx - 10 + (seh > 1 ? (i - 1) * -11 : 0), ky - 41 + Math.sin(this.zeit * 2 + i) * 0.8 - (i ? 3 : 0), { a: i ? 0.8 : 0.93, dreh: seh > 1 ? (i - 1) * -0.16 : 0, k: i ? 0.85 : 1 }); g.globalAlpha = 0.5; g.fillStyle = '#ffffff'; g.fillRect(kx - 13, ky - 36, 2, 5); g.fillRect(kx - 11, ky - 38, 3, 2); g.globalAlpha = 1; }
    o.hand.forEach((p, i) => { feld(p); const an = o.hand.length > 1 && s.pfote === i, y = p.y - this.hoch * (s.pfote === i ? 2 : 0) - (an ? 2 : 0); if (an) { g.fillStyle = '#ffe27a'; g.beginPath(); g.roundRect(b.rund(p.x) - 2, b.rund(y) - 2, L.w + 4, L.h + 4, 4); g.fill(); } this.bild(karteBild(b, this.hand[i]), p.x, y, { schatten: 2, a: o.hand.length > 1 && !an ? 0.9 : 1 }); if (this.zeigeZusatz && i === s.pfote) this.schild(this.zeigeZusatz, p.x + 17, p.y + L.h + 1, '#c8506a', '#ffffff'); });
    // The four suits of this chain. All of them together bake a cookie.
    const kt = o.kette; g.globalAlpha = 0.5; g.fillStyle = '#1c1238'; g.beginPath(); g.roundRect(b.rund(kt.x - 24), b.rund(kt.y - 5), 48, 12, 6); g.fill(); g.globalAlpha = 1; for (let f = 0; f < 4; f++) { const an = (this.zeigeFarben >> f) & 1; kleinesZeichen(g, f, b.rund(kt.x - 20 + f * 11), b.rund(kt.y - 2 - (an ? 1 : 0)), an ? TON[f][1] : '#6a5a94'); }
    if (this.zeigeKette > 1) this.schild(`${this.zeigeKette}×`, kt.x + 33, kt.y + 4.5, '#ffcf5a', '#4a2a50');
    const c = o.kekse, voll = this.zeigeKekse > 0; b.figur('d-keks', 'idle', 0, c.x + 14, c.y + 27 + (voll ? Math.sin(this.zeit * 2.4) * 0.8 : 0) - (keksTipp ? Math.abs(Math.sin(this.zeit * 6)) * 5 : 0), { a: voll ? 1 : 0.3 }); this.schild(`${this.zeigeKekse}`, c.x + 14, c.y + 38, voll ? '#a8642c' : '#2f2456', voll ? '#fff0c8' : '#8a7ab4');
  }
  private get zeigeZusatz() { return [this.s.sprung && '±2', this.s.gleich && '=', this.s.faden && 'Faden'].filter(Boolean).join(' '); }
  get stand() { return { rest: rest(this.s), da: zahl(this.s.da), fertig: gewonnen(this.s) }; }
}
