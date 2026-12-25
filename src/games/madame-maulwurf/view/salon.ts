import { clamp } from '@kit';
import { farbe, wert } from '../sim/karten.ts';
import { darf, fertig, gibAus, griff, heim, letzte, nurNochAufraeumen, pyramideFrei, reihe, schritte, stapel, stapelGeht, zieheUm, type Art, type Partie, type Schritt } from '../sim/salon.ts';
import type { Bild } from './bild';
import type { Fx } from './fx';
import { karteBild, M, rueckenBild, S8, TON, XS, type Mass } from './karten';
import type { Melder } from './tisch';
import { maleLand } from './gelaende';
import { maleTuch, tuchKante, TUECHER } from './tuch';

interface Lage { x: number; y: number; auf: number; z: number }
interface Ziehen { von: number; n: number; dx: number; dy: number; x: number; y: number; bewegt: boolean }
export type Zugzeile = [number, number, number] | [];
/** The classics: cards are carried with a finger, or a tap sends them where they belong. */
export class Salonbild {
  p: Partie; log: Zugzeile[] = []; private alt: Partie[] = []; vorbei = false;
  private wo = new Map<number, Lage>(); private hand: Ziehen | null = null; private wahl = -1; private zeit = 0; private zeig: { s: Schritt | null; t: number } | null = null; private aufraeumen = 0; private hoeher = 0;
  private kante = 0; private raum: HTMLCanvasElement | null = null; private freude = 0;
  private tuch!: HTMLCanvasElement; private hinten!: HTMLCanvasElement; m: Mass = M; private k = 1; private ort: { x: number; y: number; dy: number; dz: number; dx: number }[] = [];
  constructor(private b: Bild, private fx: Fx, private meld: Melder, readonly art: Art, readonly seed: number, private look: { ruecken: string; tuch: string; gast: string; land: string }, log: Zugzeile[] = []) {
    this.p = gibAus(art, seed); for (const z of log) { const n = z.length ? zieheUm(this.p, { von: z[0], nach: z[1], n: z[2] }) : stapel(this.p); if (!n) break; this.alt.push(this.p); this.p = n; this.log.push(z); }
    this.layout(); if (!log.length) { const s = this.ort[0]; let i = 0; for (const h of this.p.haufen) for (const c of h.karten) this.wo.set(c.id, { x: s.x, y: s.y, auf: 0, z: -i++ * 0.012 }); }
  }
  get kannZurueck() { return this.alt.length > 0 && !this.vorbei; }

  layout() {
    const { b, art } = this, { w, h } = b, rand = (b.breit ? 8 : b.css(60)) + b.view.safe.top / b.s, unten = h - (b.breit ? 6 : b.css(80)) - b.view.safe.bottom / b.s, links = (b.breit ? b.css(160) : 0) + b.view.safe.left / b.s, breite = w - links - (b.breit ? b.css(66) : 0) - b.view.safe.right / b.s;
    // On a tall screen Mathilde sits across the table.
    this.kante = !b.breit && unten - rand > 335 ? rand + 58 : 0; const oben = this.kante ? this.kante + 9 : rand + 4; this.raum = this.kante ? maleLand(b, this.look.land, w, this.kante * 1.7, true) : null;
    this.tuch = maleTuch(this.look.tuch, w, h - this.kante); this.ort = [];
    const spalten = art === 'freecell' ? 8 : art.startsWith('spider') ? 10 : 7; this.m = spalten === 10 ? XS : spalten === 8 ? S8 : M; this.k = 1;
    // Room left over goes into larger cards, in whole steps of device pixels.
    const wunsch = Math.min(breite / (spalten * (this.m.w + 1)), (unten - oben) / (this.m.h * (art === 'pyramide' ? 4.4 : 3.9)), 1.6); if (wunsch > 1.12 || wunsch < 1) this.k = Math.max(1, Math.floor(wunsch * b.s)) / b.s;
    const cw = this.m.w * this.k, ch = this.m.h * this.k, ab = Math.min(cw + 7, breite / spalten), x0 = links + (breite - ab * (spalten - 1) - cw) / 2, x = (i: number) => x0 + i * ab, p = this.p;
    this.hinten = rueckenBild(this.look.ruecken, this.m); const setz = (i: number, px: number, py: number, dy = 0, dz = 0, dx = 0) => { this.ort[i] = { x: b.rund(px), y: b.rund(py), dy, dz, dx }; };
    const reihe2 = oben + ch + 9;
    if (art === 'pyramide') {
      const hoehe = Math.min(ch * 0.62, (unten - oben - ch * 2 - 12) / 6), mx = links + breite / 2; for (let i = 0; i < 28; i++) { const { r, c } = reihe(i); setz(3 + i, mx + (c - r / 2) * ab - cw / 2, oben + r * hoehe); }
      const y = Math.min(unten - ch, oben + 6 * hoehe + ch + 14); setz(0, mx - cw * 1.2, y); setz(1, mx + cw * 0.2, y); setz(2, links + breite - cw - 4, oben);
    } else if (art === 'freecell') { for (let i = 0; i < 8; i++) setz(i, x(i), oben); for (let i = 0; i < 8; i++) setz(8 + i, x(i), reihe2); }
    else if (spalten === 10) { setz(0, x(9), oben); for (let i = 0; i < 8; i++) setz(1 + i, x(0) + i * Math.min(ab, cw * 0.62), oben); for (let i = 0; i < 10; i++) setz(9 + i, x(i), reihe2); }
    else { setz(0, x(6), oben); setz(1, x(5) - (art === 'klondike3' ? cw * 0.3 : 0), oben, 0, 0, art === 'klondike3' ? -cw * 0.38 : 0); for (let i = 0; i < 4; i++) setz(2 + i, x(i), oben); for (let i = 0; i < 7; i++) setz(6 + i, x(i), reihe2); }
    // A long pile moves closer together, so the last card stays on the screen.
    p.haufen.forEach((q, i) => { if (q.art !== 't' || art === 'pyramide') return; const o = this.ort[i], zuK = q.karten.filter((c) => !c.auf).length, offen = q.karten.length - zuK; let dz = 5 * this.k, dy = (unten - oben > 260 ? 18 : this.m.art === 's' ? 13 : 14) * this.k; const platz = unten - o.y - ch, braucht = zuK * dz + Math.max(0, offen - 1) * dy; if (braucht > platz) { const f = platz / braucht; dy *= f; dz *= f; } o.dy = dy; o.dz = dz; });
  }
  private ziel(h: number, j: number) {
    const o = this.ort[h], q = this.p.haufen[h], n = q.karten.length; if (q.art === 't' && this.art !== 'pyramide') { let y = o.y; for (let i = 0; i < j; i++) y += q.karten[i].auf ? o.dy : o.dz; return { x: o.x, y }; }
    if (o.dx) return { x: o.x + o.dx * Math.min(2, n - 1 - j), y: o.y }; return { x: o.x, y: o.y };
  }

  /* ------------------------------------------------------------ moves */
  private setze(n: Partie | null, z: Zugzeile): boolean {
    if (!n) return false; const vor = this.p; this.alt.push(vor); this.log.push(z); this.p = n; this.zeig = null; this.wahl = -1; this.hoeher = 0; this.layout();
    const { fx, m, k } = this, cw = m.w * k, ch = m.h * k;
    n.haufen.forEach((h, i) => { if (h.art === 'z' && h.karten.length > vor.haufen[i].karten.length) { const o = this.ort[i]; this.meld.ton('nimm', Math.min(24, h.karten.length * 2)); this.meld.tick('tick'); this.freude = 1.2; const f = farbe(letzte(h)!.k); fx.funken(o.x + cw / 2, o.y + ch / 2, [TON[f][0], TON[f][1], '#fff6d8'], h.karten.length >= 13 ? 26 : 8); if (h.karten.length === 13 && this.art !== 'pyramide') fx.wort(o.x + cw / 2, o.y + ch + 6, 'Fertig!', '#ffe27a'); } });
    if (fertig(n)) { this.vorbei = true; fx.jubel(80); this.meld.ton('fertig'); this.meld.tick('cheer'); } this.meld.geaendert(); return true;
  }
  zug(s: Schritt) { const ok = this.setze(zieheUm(this.p, s), [s.von, s.nach, s.n]); if (ok) this.meld.ton('leg'); return ok; }
  stock() { const war = this.p.haufen[0].karten.length; if (this.setze(stapel(this.p), [])) this.meld.ton(war ? 'zieh' : 'zurueck'); else { this.meld.ton('nein'); this.meld.sag(this.art === 'pyramide' ? 'Der Stapel ist zu Ende.' : 'Hier liegt nichts mehr.'); } }
  zurueck() { if (!this.kannZurueck) return; this.p = this.alt.pop()!; this.log.pop(); this.zeig = null; this.wahl = -1; this.aufraeumen = 0; this.layout(); this.meld.ton('zurueck'); this.meld.geaendert(); }
  tipp() {
    if (this.vorbei) return; const h = heim(this.p, false), l = schritte(this.p), s = h ?? l.find((x) => !this.alt.slice(-1).some((v) => v.haufen[x.nach].karten.some((c) => c.id === letzte(this.p.haufen[x.von])?.id))) ?? null;
    if (!s && !stapelGeht(this.p)) { this.meld.sag('Ich sehe keinen Zug mehr. Geh ein paar Schritte zurück.'); this.meld.ton('nein'); return; } this.zeig = { s, t: 2.6 }; this.meld.ton('orakel');
  }
  /** Where a tapped card would like to go. */
  private besterPlatz(von: number, n: number): number {
    let best = -1, w = -99; const k = this.p.haufen[von].karten[this.p.haufen[von].karten.length - n].k;
    this.p.haufen.forEach((h, nach) => { if (!darf(this.p, { von, nach, n })) return; const o = letzte(h); let v = h.art === 'z' ? 9 : h.art === 'f' ? -2 : o ? 4 + (farbe(o.k) === farbe(k) ? 2 : 0) + Math.min(2, h.karten.length / 9) : 0; if (h.art === 't' && !o && this.p.haufen[von].karten.length === n && this.p.haufen[von].art === 't') v = -9; if (v > w) { w = v; best = nach; } }); return w > -9 ? best : -1;
  }

  /* ------------------------------------------------------------ finger */
  private unter(x: number, y: number): { h: number; n: number } | null {
    const cw = this.m.w * this.k, ch = this.m.h * this.k; let best: { h: number; n: number } | null = null;
    for (let h = this.p.haufen.length - 1; h >= 0; h--) { const q = this.p.haufen[h], l = q.karten; for (let j = l.length - 1; j >= 0; j--) { const z = this.ziel(h, j); if (x >= z.x - 1 && x < z.x + cw + 1 && y >= z.y && y < z.y + ch) return { h, n: l.length - j }; } if (!l.length) { const o = this.ort[h]; if (x >= o.x - 1 && x < o.x + cw + 1 && y >= o.y && y < o.y + ch) best ??= { h, n: 0 }; } }
    return best;
  }
  down(x: number, y: number) {
    if (this.vorbei || this.aufraeumen > 0) return; const u = this.unter(x, y); this.hand = null; if (!u) { this.wahl = -1; return; } if (u.h === 0 && this.p.haufen[0].art === 's') { this.stock(); return; }
    const max = griff(this.p, u.h), q = this.p.haufen[u.h]; if (!u.n || !max || !q.karten[q.karten.length - u.n]?.auf) return;
    const n = u.n > max ? 0 : q.art === 'a' || q.art === 'z' ? 1 : u.n; if (!n) { this.meld.ton('nein'); return; } const z = this.ziel(u.h, q.karten.length - n); this.hand = { von: u.h, n, dx: x - z.x, dy: y - z.y, x, y, bewegt: false }; this.hoeher = 0;
  }
  move(x: number, y: number) { const h = this.hand; if (!h) return; if (!h.bewegt && Math.hypot(x - h.x, y - h.y) > 4) { h.bewegt = true; this.meld.ton('dreh'); } if (h.bewegt) { h.x = x; h.y = y; } }
  up() {
    const h = this.hand; if (!h) return; this.hand = null; const cw = this.m.w * this.k, ch = this.m.h * this.k;
    if (!h.bewegt) return this.tippe(h.von, h.n);
    // The place that the card covers most.
    const x = h.x - h.dx, y = h.y - h.dy; let best = -1, viel = 0; this.p.haufen.forEach((q, i) => { if (!darf(this.p, { von: h.von, nach: i, n: h.n })) return; const o = q.karten.length ? this.ziel(i, q.karten.length - 1) : this.ort[i], a = Math.max(0, cw - Math.abs(x - o.x)) * Math.max(0, ch * 1.5 - Math.abs(y - o.y)); if (a > viel) { viel = a; best = i; } });
    if (best < 0 || !this.zug({ von: h.von, nach: best, n: h.n })) { this.meld.ton('zurueck'); if (this.art === 'freecell' && h.n > 1) this.meld.sag('So viele Karten auf einmal gehen nur mit mehr freien Plätzen.'); }
  }
  private tippe(von: number, n: number) {
    if (this.art === 'pyramide') {
      if (wert(letzte(this.p.haufen[von])!.k) === 13) { this.zug({ von, nach: 2, n: 1 }); return; } if (this.wahl === von) { this.wahl = -1; this.meld.ton('zu'); return; }
      if (this.wahl >= 0 && this.zug({ von: this.wahl, nach: von, n: 1 })) return; if (this.wahl >= 0) this.meld.ton('nein'); this.wahl = von; this.meld.ton('tap'); return;
    }
    const nach = this.besterPlatz(von, n); if (nach < 0 || !this.zug({ von, nach, n })) { this.meld.ton('nein'); this.hoeher = 0.35; this.wackelt = von; }
  }
  private wackelt = -1;

  /* ------------------------------------------------------------ frames */
  update(dt: number) {
    this.zeit += dt; this.freude = Math.max(0, this.freude - dt); this.hoeher = Math.max(0, this.hoeher - dt); if (this.zeig && (this.zeig.t -= dt) <= 0) this.zeig = null; const h = this.hand, zeih = h?.bewegt ? h : null;
    this.p.haufen.forEach((q, i) => q.karten.forEach((c, j) => {
      const z = this.ziel(i, j); let l = this.wo.get(c.id); if (!l) this.wo.set(c.id, (l = { ...z, auf: c.auf ? 1 : 0, z: 0 })); if (l.z < 0) { l.z = Math.min(0, l.z + dt); if (l.z < 0) return; if (j === 0) this.meld.ton('dreh'); }
      const s = zeih && i === zeih.von && j >= q.karten.length - zeih.n; if (s) { const k = j - (q.karten.length - zeih.n), d = this.ort[i].dy || 13 * this.k; z.x = zeih.x - zeih.dx; z.y = zeih.y - zeih.dy + k * d - 3; }
      const f = s ? 1 : 1 - Math.exp(-dt * 17); l.x += (z.x - l.x) * f; l.y += (z.y - l.y) * f; if (Math.abs(z.x - l.x) + Math.abs(z.y - l.y) < 0.12) { l.x = z.x; l.y = z.y; } l.auf = clamp(l.auf + (c.auf ? 1 : -1) * dt * 6);
    }));
    if (!this.vorbei && nurNochAufraeumen(this.p) && !h) { this.aufraeumen += dt; if (this.aufraeumen > 0.11) { this.aufraeumen = 0.001; const s = heim(this.p, false); if (s) this.setze(zieheUm(this.p, s), [s.von, s.nach, s.n]); } } else this.aufraeumen = 0;
    if (this.vorbei) { this.ende += dt; if (this.ende > 1.5 && !this.gemeldet) { this.gemeldet = true; this.meld.fertig(0, 0); } }
  }
  private ende = 0; private gemeldet = false;
  render() {
    const { b, p, m, k } = this, { g } = b, cw = m.w * k, ch = m.h * k, saum = TUECHER[this.look.tuch]?.saum ?? '#ffcf5a', zieht = this.hand?.bewegt ? this.hand : null; b.anfang(); if (this.raum) { g.drawImage(this.raum, 0, 0); b.figur(this.look.gast, this.freude > 0 || this.vorbei ? 'froh' : 'idle', this.zeit, b.w / 2, this.kante + 30); } g.drawImage(this.tuch, 0, this.kante); if (this.kante) tuchKante(g, saum, this.kante, b.w);
    p.haufen.forEach((q, i) => {
      if (this.art === 'pyramide' && (q.art === 't' || q.art === 'z')) return; const o = this.ort[i], an = zieht && darf(p, { von: zieht.von, nach: i, n: zieht.n }); g.fillStyle = '#1c1238'; g.globalAlpha = 0.26; g.fillRect(o.x + 1, o.y + 1, cw - 2, ch - 2); g.globalAlpha = an ? 0.95 : 0.5; g.strokeStyle = an ? '#ffe27a' : saum; g.lineWidth = an ? 1.6 : 1; g.beginPath(); g.roundRect(o.x + 0.5, o.y + 0.5, cw - 1, ch - 1, 3); g.stroke(); g.globalAlpha = 0.7;
      if (q.art === 'z' && !q.karten.length && !this.art.startsWith('spider')) { g.font = '14px Jersey'; g.textAlign = 'center'; g.fillStyle = saum; g.fillText('A', o.x + cw / 2, o.y + ch / 2 + 4); } if (q.art === 's' && !q.karten.length && stapelGeht(p)) { g.strokeStyle = saum; g.lineWidth = 2; g.beginPath(); g.arc(o.x + cw / 2, o.y + ch / 2, 6, 0.6, 5.6); g.stroke(); } g.globalAlpha = 1;
    });
    const oben: (() => void)[] = [], tipp = this.zeig;
    p.haufen.forEach((q, i) => {
      const l = q.karten, spaet = q.art === 's' || q.art === 'z' || q.art === 'a';
      l.forEach((c, j) => {
        const w = this.wo.get(c.id); if (!w || w.z < 0) return; const z = this.ziel(i, j), weg = Math.abs(w.x - z.x) + Math.abs(w.y - z.y) > 1; if (spaet && !weg && j < l.length - (this.ort[i].dx ? 4 : 2)) return;
        const gezogen = zieht?.von === i && j >= l.length - zieht.n, zeigt = tipp && tipp.s && ((tipp.s.von === i && j >= l.length - tipp.s.n) || (tipp.s.nach === i && j === l.length - 1)), gew = this.wahl === i, frei = this.art !== 'pyramide' || q.art !== 't' || pyramideFrei(p, i);
        const mal = () => { const sx = w.auf > 0 && w.auf < 1 ? Math.max(0.05, Math.abs(Math.cos(w.auf * Math.PI))) : 1, dx = this.wackelt === i && j === l.length - 1 && this.hoeher ? Math.sin(this.hoeher * 50) * 2 : 0, x = b.rund(w.x + dx), y = b.rund(w.y - (zeigt || gew ? 1.5 + Math.sin(this.zeit * 7) : 0)), bild = w.auf > 0.5 ? karteBild(b, c.k, m, gew ? 2 : 0) : this.hinten;
          if (zeigt || gew) { g.fillStyle = '#ffe27a'; g.fillRect(x - 1.5, y - 1.5, cw + 3, ch + 3); } g.globalAlpha = 0.24; g.fillStyle = '#170d30'; g.fillRect(x + 1, y + 1 + (gezogen ? 3 : 1), cw - 1, ch - 1); g.globalAlpha = 1; g.drawImage(bild, x + (cw * (1 - sx)) / 2, y, cw * sx, ch); if (!frei && w.auf >= 1) { g.globalAlpha = 0.22; g.fillStyle = '#2a1a50'; g.fillRect(x + 1, y + 1, cw - 2, ch - 2); g.globalAlpha = 1; } };
        if (gezogen || weg) oben.push(mal); else mal();
      });
      if (tipp?.s && tipp.s.nach === i && !l.length) { g.strokeStyle = '#ffe27a'; g.lineWidth = 2; g.strokeRect(this.ort[i].x, this.ort[i].y, cw, ch); }
    });
    if (tipp && !tipp.s) { const o = this.ort[0]; g.strokeStyle = '#ffe27a'; g.lineWidth = 2; g.strokeRect(o.x - 1, o.y - 1 + Math.sin(this.zeit * 7), cw + 2, ch + 2); }
    oben.forEach((f) => f()); const st = p.haufen[0]; if (st.art === 's' && st.karten.length) { const o = this.ort[0], n = this.art.startsWith('spider') ? st.karten.length / 10 : st.karten.length; g.font = '10px Jersey'; g.textAlign = 'center'; const t = `${n}`, bw = g.measureText(t).width + 6; g.fillStyle = '#2f2456'; g.beginPath(); g.roundRect(o.x + cw / 2 - bw / 2, o.y + ch - 5, bw, 10, 3); g.fill(); g.fillStyle = '#ffe9b0'; g.fillText(t, o.x + cw / 2 + 0.3, o.y + ch + 3); }
  }
}
