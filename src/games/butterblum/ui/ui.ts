import './ui.css';
import iconsUrl from '../art/icons.png?url';
import { DECOR, ITEMS, type DecorId } from '../sim/data';
import { counted, el, icon, thing, type Kid } from './dom';
import { ICONS } from './icons';

/** What lies around the windows: title, short messages, the night curtain and the bar for placing things. */
export class Ui {
  private screen: HTMLElement | null = null;
  private toasts = el('div', 'bb-toasts');
  private dark = el('div', 'bb-night', icon('nacht', 3));
  constructor(private root: HTMLElement, private tap: () => void) {
    root.style.setProperty('--icons', `url(${iconsUrl})`); root.style.setProperty('--icon-count', String(ICONS.length));
    this.toasts.setAttribute('role', 'status');
    root.append(this.toasts, this.dark);
  }
  show(e: HTMLElement | null) { this.screen?.remove(); this.screen = e; if (e) this.root.prepend(e); }
  private key(kids: Kid | Kid[], cls: string, run: () => void) { const b = el('button', cls, ...(Array.isArray(kids) ? kids : [kids])); b.type = 'button'; b.onclick = () => { this.tap(); run(); }; return b; }

  title(saved: string | null, go: () => void, fresh: () => void) {
    const back = el('a', 'bb-home', 'Setzkasten'); back.href = '/';
    const keys = el('div', 'bb-title-keys');
    const plain = () => keys.replaceChildren(...(saved ? [el('small', '', saved), this.key('Weiter', 'key', go), this.key('Neu anfangen', 'key quiet', ask)] : [this.key('Los geht’s', 'key', fresh)]));
    const ask = () => keys.replaceChildren(el('small', '', 'Dein Hof wird dann überschrieben. Wirklich?'), this.key('Nein, behalten', 'key', plain), this.key('Ja, neu anfangen', 'key quiet', fresh));
    plain();
    this.show(el('section', 'bb-title', el('header', '', back), el('h2', 'bb-logo', ...[...'Butterblum'].map((c, i) => { const s = el('span', '', c); s.style.setProperty('--d', String(i)); return s; })), el('p', 'bb-tag', 'Ein Tal, ein Beet und sieben gute Nachbarn'), keys));
  }
  placing(id: DecorId | null, left: number, put: () => void, done: () => void) {
    this.show(el('div', 'bb-placing', el('p', '', id ? `Tipp auf einen Platz für: ${DECOR[id].name} (${left})` : 'Tipp etwas an, um es aufzuheben'), el('div', 'bb-btns', id && this.key('Hinstellen', 'bb-btn', put), this.key('Fertig', 'bb-btn plain', done))));
  }

  private put(e: HTMLElement, seconds: number) {
    while (this.toasts.childElementCount > 2) this.toasts.firstElementChild!.remove();
    this.toasts.append(e);
    setTimeout(() => { e.classList.add('gone'); setTimeout(() => e.remove(), 320); }, seconds * 1000);
  }
  toast(text: string, sign = 'butterblume', seconds = 3) { for (const t of this.toasts.children) if (t.textContent === text) return; this.put(el('div', 'bb-toast', ITEMS[sign] ? thing(sign) : icon(sign), el('span', '', text)), seconds); }
  prize(head: string, sign: string, gift: Record<string, number>, money = 0) {
    this.put(el('div', 'bb-toast big', icon(sign, 1.4), el('span', '', head, el('small', '', money > 0 && el('span', '', icon('taler', 0.7), `+${money}`), ...Object.entries(gift).map(([id, n]) => el('span', '', thing(id, 0.8), ` ${counted(id, n)}`))))), 4.2);
  }
  /** Fades to night, runs `f` in the dark, fades back. */
  night(f: () => void) { this.dark.classList.add('on'); setTimeout(() => { f(); setTimeout(() => this.dark.classList.remove('on'), 350); }, 750); }
}
