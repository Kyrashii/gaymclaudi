import type { Viewport } from '@kit';
import type { Satz, Tier } from '../sim/typen';
import { NAMEN } from '../sim/typen';
import type { Buehne } from '../view/buehne';
import { vorladen, bild } from '../view/bilder';
import type { Klang } from '../sound';
import { h, knopf, kopf } from './bits';

export interface Werk { view: Viewport; buehne: Buehne; klang(k: Klang, hoch?: number): void; murmel(t: Tier): void; haptic(k: 'tick' | 'bump' | 'thud' | 'cheer'): void }

/** The desk under (or beside) the room: everything that is read or tapped lives here. */
export class Ui {
  readonly root: HTMLElement; readonly tisch = h('section.dd-tisch'); readonly oben = h('div.dd-oben'); readonly vorn = h('div.dd-vorn'); private voll: HTMLElement | null = null; private zettel = h('div.dd-zettel', { 'aria-live': 'polite' });
  quer = false; private redet: { weiter(): void; ueberspringen(): void } | null = null;
  constructor(readonly w: Werk, parent: HTMLElement) {
    this.root = h('div.dd', { style: `--dinge: url("${bild.dinge}")` }, this.oben, this.vorn, this.tisch, this.zettel); parent.append(this.root); this.lege();
  }
  /** Splits the screen: room on top and desk below, or side by side. */
  lege() {
    const { view, buehne } = this.w, W = view.width, H = view.height; this.quer = W > H * 1.05; this.root.classList.toggle('quer', this.quer);
    if (this.quer) { const t = Math.min(Math.round(W * 0.46), Math.max(Math.round(310 / view.css), Math.round(W * 0.36))) + Math.round(view.safe.right); buehne.passe({ x: 0, y: 0, w: W - t, h: H }); this.root.style.setProperty('--teil', `${(W - t) * view.css}px`); }
    else { const s = Math.min(288, Math.round(H * 0.6), Math.max(150, Math.round(H - 284 / view.css))); buehne.passe({ x: 0, y: 0, w: W, h: s }); this.root.style.setProperty('--teil', `${s * view.css}px`); }
  }
  private uhr = 0;
  /** Replaces what lies on the desk. */
  zeig(cls: string, ...kids: (Node | null)[]) { this.redet = null; this.tisch.onclick = null; clearInterval(this.uhr); this.vorn.replaceChildren(); this.tisch.className = `dd-tisch ${cls}`; this.tisch.replaceChildren(...kids.filter((x): x is Node => !!x)); this.tisch.scrollTop = 0; return this.tisch; }

  /** A sheet over everything. Returns a function that closes it. */
  blatt(cls: string, titel: string, kids: (Node | null)[], zu?: (() => void) | null) {
    this.schliess();
    const schliess = () => { if (this.voll === el) { el.remove(); this.voll = null; } };
    const el = h('section.dd-voll', { role: 'dialog', 'aria-label': titel }, h('header.dd-kopfzeile', null, zu === null ? null : knopf('Zurück', () => { this.w.klang('zurueck'); schliess(); zu?.(); }, 'key quiet dd-zu'), h('h2', null, titel)), h('div.dd-inhalt', null, ...kids));
    el.classList.add(...cls.split(' ')); this.root.append(el); this.voll = el; this.zurueck = zu === null ? null : () => { schliess(); zu?.(); }; return schliess;
  }
  private zurueck: (() => void) | null = null;
  schliess() { this.voll?.remove(); this.voll = null; this.zurueck = null; }
  get offen() { return !!this.voll; }
  taste(k: string) {
    if (k === 'Escape' || k === 'Backspace') { if (this.voll && this.zurueck) this.zurueck(); return; }
    if ((k === 'Space' || k === 'Enter') && !this.voll && !(document.activeElement instanceof HTMLButtonElement)) this.redet?.weiter();
  }

  /** Small note that slides in and leaves by itself. */
  notiz(text: string, cls = '') { const e = h('p', { class: cls }, text); this.zettel.append(e); while (this.zettel.childElementCount > 3) this.zettel.firstElementChild!.remove(); setTimeout(() => e.classList.add('weg'), 2600); setTimeout(() => e.remove(), 3000); }

  /** Plays talk line by line. A tap finishes the line, the next one goes on. */
  sprich(saetze: Satz[], film = false) {
    const { buehne, klang, murmel } = this.w;
    return new Promise<void>((fertig) => {
      let i = -1, n = 0, blinz = 0;
      const bild3 = kopf('dachs', 'ruhig', 'gross'), name = h('strong.dd-name'), text = h('p.dd-text'), pfeil = h('i.dd-weiter', { 'aria-hidden': 'true' });
      const kasten = h('div.dd-rede', { role: 'button', tabindex: '0', 'aria-label': 'Weiter' }, name, text, pfeil);
      const vor = knopf('Überspringen', (e) => { e.stopPropagation(); this.redet?.ueberspringen(); }, 'dd-vor');
      for (const w of new Set(saetze.map((s) => s.wer))) if (w) vorladen(bild.kopf(w));
      const ende = () => { clearInterval(this.uhr); this.redet = null; kasten.classList.remove('voll'); buehne.spricht(null); fertig(); };
      const zeile = () => {
        const s = saetze[++i]; if (!s) return ende(); n = 0; clearInterval(this.uhr);
        this.tisch.classList.toggle('erzaehlt', !s.wer); kasten.classList.remove('voll');
        if (s.wer) { bild3.zeige(s.wer, s.laune); bild3.classList.remove('hops'); void bild3.offsetWidth; bild3.classList.add('hops'); if (s.laune === 'schreck') this.w.haptic('tick'); }
        name.textContent = s.wer ? NAMEN[s.wer] : ''; if (!film) buehne.spricht(s.wer, s.laune);
        // The whole line is there from the start, so the lines never jump; letters only become visible.
        const da = h('span'), rest = h('span.dd-rest', null, s.text); text.replaceChildren(da, rest); kasten.setAttribute('aria-label', `${s.wer ? `${NAMEN[s.wer]}: ` : ''}${s.text}`);
        this.uhr = window.setInterval(() => {
          n = Math.min(s.text.length, n + 2); da.textContent = s.text.slice(0, n); rest.textContent = s.text.slice(n);
          if (s.wer) { blinz++; bild3.zeige(s.wer, s.laune, blinz % 6 < 3 ? 1 : 0); if (blinz % 3 === 0 && /\S/.test(s.text[n - 1] ?? '')) murmel(s.wer); }
          if (n >= s.text.length) voll();
        }, 30);
      };
      const voll = () => { clearInterval(this.uhr); const s = saetze[i]; n = s.text.length; text.textContent = s.text; kasten.classList.add('voll'); if (s.wer) { const w = s.wer; bild3.zeige(w, s.laune); buehne.spricht(film ? null : w, 'ruhig'); if (!film) { const f = buehne.figur(w); if (f && f.clip === 'rede') f.clip = 'ruhe'; } this.uhr = window.setInterval(() => { bild3.zeige(w, s.laune, 2); setTimeout(() => { if (saetze[i] === s) bild3.zeige(w, s.laune); }, 130); }, 2700); } };
      const weiter = () => { if (n < saetze[i].text.length) voll(); else { klang('tap'); zeile(); } };
      this.zeig('redet', bild3, kasten, saetze.length > 3 ? vor : null);
      this.tisch.onclick = weiter; this.redet = { weiter, ueberspringen: ende };
      zeile();
    }).then(() => { this.tisch.onclick = null; });
  }
  /** Tap on the picture above also moves the talk on. */
  tippWeiter() { if (!this.redet || this.voll) return false; this.redet.weiter(); return true; }

  /** Big banner in the middle of a contradiction. */
  ruf(wer: Tier, text: string, ms = 1250) {
    const k = kopf(wer, 'froh', 'riesig'); k.zeige(wer, 'schreck', 1);
    const e = h('div.dd-ruf', { 'aria-hidden': 'true' }, h('div.strahlen'), k, h('strong', null, text)); this.root.append(e);
    return new Promise<void>((f) => setTimeout(() => { e.remove(); f(); }, ms));
  }
  frag(titel: string, text: string, ja: string, run: () => void) { const zu = this.blatt('klein', titel, [h('p', null, text), h('div.dd-knoepfe', null, knopf(ja, () => { zu(); run(); }), knopf('Doch nicht', () => { this.w.klang('zurueck'); zu(); }, 'key quiet'))], null); }
  /** Drops everything that floats above the picture. */
  raeum() { this.schliess(); this.zeig('leer'); this.oben.replaceChildren(); this.root.querySelectorAll('.dd-film, .dd-titel, .dd-ruf').forEach((e) => e.remove()); }
  destroy() { clearInterval(this.uhr); this.root.remove(); }
}
