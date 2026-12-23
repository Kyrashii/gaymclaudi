import './ui.css';
import iconsUrl from '../art/icons.png?url';
import moonsUrl from '../art/monde.png?url';
import sunUrl from '../art/sonne.png?url';
import homeUrl from '../art/zuhause.png?url';
import { CLOVER, HOME, PAR, TO_OPEN, type Progress } from '../progress';
import { PER_WORLD, WORLDS, type LevelRef } from '../levels/index';
import { ICONS, type Icon } from './icons';

type Kid = Node | string | null | false | undefined;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]): HTMLElementTagNameMap[K] { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter((k): k is Node | string => !!k)); return e; }
const icon = (name: Icon, size = 1) => { const i = el('i', 'mk-icon'); i.style.setProperty('--i', String(ICONS.indexOf(name))); i.style.setProperty('--z', String(size)); return i; };
const moon = (n: number, size = 40) => { const m = el('i', 'mk-moon'); m.style.setProperty('--i', String(n)); m.style.setProperty('--s', `${size}px`); return m; };
const marks = (got: number) => el('span', 'mk-marks', ...([[HOME, 'mond'], [CLOVER, 'klee'], [PAR, 'stern']] as const).map(([bit, name]) => { const i = icon(name, 0.75); if (!(got & bit)) i.classList.add('off'); return i; }));

export interface Actions {
  sound(k: 'tap' | 'back'): void;
  play(r: LevelRef): void; home(): void; worlds(world?: number): void;
  turn(by: 1 | -1 | 0): void; undo(): void; restart(): void; hint(): void;
  /** Quarter turns the finger has dragged the sun, or null when it lets go. */
  drag(q: number | null): void;
}
export interface Result { now: number; fresh: number; all: number; turns: number; par: number; best: number; next: LevelRef | null; opened: number; moon: number; full: boolean }

export class Ui {
  private screen: HTMLElement | null = null; private hudEl: HTMLElement | null = null;
  private dial: HTMLElement | null = null; private count: HTMLElement | null = null; private low: HTMLElement | null = null; private undoKey: HTMLButtonElement | null = null; private hintKey: HTMLButtonElement | null = null;
  private toastEl = el('p', 'mk-toast'); private toastTimer = 0;

  constructor(private root: HTMLElement, private act: Actions, private haptic: (k: 'tick') => void) {
    for (const [k, v] of [['--icons', iconsUrl], ['--moons', moonsUrl], ['--sun', sunUrl], ['--home', homeUrl]]) root.style.setProperty(k, `url(${v})`);
    root.style.setProperty('--icon-count', String(ICONS.length));
    this.toastEl.setAttribute('role', 'status'); root.append(this.toastEl);
  }
  private show(e: HTMLElement | null) { this.screen?.remove(); this.screen = e; if (e) this.root.append(e); }
  close() { this.show(null); }
  private button(kids: Kid | Kid[], cls: string, run: () => void, sound: 'tap' | 'back' | null = 'tap', label?: string) {
    const b = el('button', cls, ...(Array.isArray(kids) ? kids : [kids])); b.type = 'button'; if (label) b.setAttribute('aria-label', label);
    b.onclick = () => { if (sound) this.act.sound(sound); this.haptic('tick'); run(); };
    return b;
  }

  title(p: Progress) {
    this.hud(null);
    const { at } = p.data, fresh = !p.marks(), back = el('a', 'mk-back', 'Setzkasten'); back.href = '/';
    this.show(el('div', 'mk-title', el('header', '', back, el('span', 'mk-sum', icon('mond'), `${p.marks()}/${WORLDS.length * PER_WORLD * 3}`)),
      el('h2', 'mk-logo', ...[...'Mondkalb'].map((c, i) => { const s = el('span', '', c); s.style.setProperty('--d', String(i)); return s; })), el('p', 'mk-claim', 'Dreh die Sonne, bleib im Schatten'), el('div', 'mk-gap'),
      el('div', 'mk-bottom', el('div', 'mk-phase', moon(p.moon(), 60), el('p', '', p.moon() === 8 ? 'Der Mond ist voll. Willkommen daheim!' : fresh ? 'Es ist vom Mond gefallen und will nach Hause.' : `${p.moon()} von 8 Welten ganz gelöst`)),
        this.button(fresh ? 'Los geht’s' : `Weiter: ${at.world + 1}-${at.n + 1}`, 'key', () => this.act.play(at)), this.button([icon('karte'), 'Welten'], 'key quiet', () => this.act.worlds()))));
  }

  worlds(p: Progress, focus = p.data.at.world) {
    this.hud(null);
    const list = el('div', 'mk-list');
    WORLDS.forEach((w, i) => {
      const open = p.open(i), card = el('section', `mk-world w${i}${open ? '' : ' shut'}`);
      card.append(el('div', 'mk-world-top', moon(p.homes(i) === PER_WORLD ? i + 1 : 0, 40), el('div', '', el('h3', '', w.name), el('p', '', open ? w.idea : `Öffnet sich nach ${TO_OPEN} Rätseln davor`)), open ? el('span', 'mk-sum', `${p.marks(i)}/${PER_WORLD * 3}`) : icon('schloss')));
      if (open) card.append(el('div', 'mk-grid', ...w.levels.map((l, n) => { const r = { world: i, n }, can = p.playable(r), b = this.button([el('strong', '', String(n + 1)), can ? marks(p.got(r)) : icon('schloss', 0.75)], `mk-cell${p.got(r) & HOME ? ' done' : ''}${p.data.at.world === i && p.data.at.n === n ? ' here' : ''}`, () => this.act.play(r), 'tap', `${n + 1}: ${l.name}`); b.disabled = !can; return b; })));
      list.append(card);
    });
    this.show(el('div', 'mk-panel', el('header', '', el('h2', '', 'Welten'), el('span', 'mk-legend', icon('mond', 0.75), 'daheim ', icon('klee', 0.75), 'Klee ', icon('stern', 0.75), 'sparsam')), list, this.button('Zurück', 'key quiet', () => this.act.home(), 'back')));
    list.children[focus]?.scrollIntoView({ block: 'start' });
  }

  /** Builds the controls of a level, or takes them away. */
  hud(o: { ref: LevelRef; name: string; par: number; dusk: boolean; tip?: string } | null) {
    this.hudEl?.remove(); this.hudEl = null; this.toastEl.classList.remove('on');
    if (!o) return;
    const dial = this.dial = el('div', 'mk-dial', el('i', 'mk-ring'), el('i', 'mk-orbit', el('i', 'mk-sun'))); dial.setAttribute('role', 'slider'); dial.setAttribute('aria-label', 'Sonne drehen'); dial.setAttribute('aria-valuetext', '');
    this.wireDial(dial);
    this.count = el('span', 'mk-count');
    this.undoKey = this.button(icon('zurueck'), 'mk-key', () => this.act.undo(), null, 'Einen Zug zurück'); this.hintKey = this.button(icon('tipp'), 'mk-key', () => this.act.hint(), null, 'Tipp');
    this.low = o.dusk ? this.button([icon('tief'), el('span', '', 'Sonne senken')], 'mk-low', () => this.act.turn(0), null) : null;
    this.hudEl = el('div', 'mk-hud', el('div', 'mk-top', this.button(icon('karte'), 'mk-key small', () => this.act.worlds(o.ref.world), 'back', 'Zu den Welten'), el('div', '', el('strong', '', `${o.ref.world + 1}-${o.ref.n + 1} ${o.name}`), this.count)), o.tip ? el('p', 'mk-tip', o.tip) : null,
      el('div', 'mk-controls', this.low, el('div', 'mk-row', this.undoKey, this.button(icon('links', 1.25), 'mk-key turn', () => this.act.turn(-1), null, 'Sonne gegen den Uhrzeiger'), dial, this.button(icon('rechts', 1.25), 'mk-key turn', () => this.act.turn(1), null, 'Sonne im Uhrzeiger'), this.hintKey)));
    this.root.append(this.hudEl);
  }
  /** Free space for the board in CSS pixels, relative to the canvas. */
  area() {
    const s = this.root.getBoundingClientRect(), top = this.hudEl?.querySelector('.mk-tip') ?? this.hudEl?.querySelector('.mk-top'), low = this.hudEl?.querySelector('.mk-controls');
    if (!top || !low) return { x: 0, y: s.height * 0.25, w: s.width, h: s.height * 0.4 };
    const t = top.getBoundingClientRect(), c = low.getBoundingClientRect(), beside = c.left - s.left > s.width / 2;
    return beside ? { x: 0, y: t.bottom - s.top, w: c.left - s.left, h: s.bottom - t.bottom } : { x: 0, y: t.bottom - s.top, w: s.width, h: c.top - t.bottom };
  }
  tick(o: { sunAt: number; low: boolean; turns: number; par: number; canUndo: boolean }) {
    if (!this.dial || !this.hudEl) return;
    this.dial.style.setProperty('--a', `${o.sunAt * 90}deg`); this.dial.classList.toggle('low', o.low);
    const text = o.par || o.turns ? `Sonne bewegt: ${o.turns} von ${o.par}` : 'Geht ohne Sonnendrehen'; if (this.count!.textContent !== text) { this.count!.textContent = text; this.count!.classList.toggle('over', o.turns > o.par); }
    this.undoKey!.disabled = !o.canUndo;
    if (this.low && this.low.classList.contains('up') !== o.low) { this.low.classList.toggle('up', o.low); this.low.replaceChildren(icon(o.low ? 'hoch' : 'tief'), el('span', '', o.low ? 'Sonne heben' : 'Sonne senken')); }
  }
  /** Lights up the control a hint talks about. */
  point(turn?: number) { this.hudEl?.querySelectorAll('.call').forEach((e) => e.classList.remove('call')); if (turn !== undefined) (turn ? this.hudEl?.querySelectorAll('.turn')[turn > 0 ? 1 : 0] : this.low)?.classList.add('call'); }
  nudgeHint() { this.hintKey?.classList.add('call'); }

  private wireDial(d: HTMLElement) {
    let last: number | null = null, sum = 0;
    const angle = (e: PointerEvent) => { const r = d.getBoundingClientRect(); return Math.atan2(e.clientX - r.left - r.width / 2, -(e.clientY - r.top - r.height / 2)) / (Math.PI / 2); };
    d.onpointerdown = (e) => { e.preventDefault(); d.setPointerCapture(e.pointerId); last = angle(e); sum = 0; d.classList.add('held'); };
    d.onpointermove = (e) => { if (last === null) return; const a = angle(e); let s = a - last; if (s > 2) s -= 4; if (s < -2) s += 4; sum += s; last = a; this.act.drag(sum); };
    d.onpointerup = d.onpointercancel = () => { if (last === null) return; last = null; d.classList.remove('held'); this.act.drag(null); };
  }
  toast(text: string, seconds = 2.2) { this.toastEl.textContent = text; this.toastEl.classList.add('on'); clearTimeout(this.toastTimer); this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove('on'), seconds * 1000); }

  done(r: Result, o: { again(): void; next(): void }) {
    const row = (bit: number, name: Icon, text: string) => { const e = el('div', `mk-mark${r.all & bit ? '' : ' off'}${r.fresh & bit ? ' fresh' : ''}`, icon(name, 1.5), el('span', '', text)); return e; };
    const best = r.turns <= r.par ? 'Sparsam' : `Sparsam: ${r.par}×`;
    this.hudEl?.classList.add('away');
    this.show(el('div', 'mk-done', el('div', 'mk-card', el('h2', '', r.now === 7 ? 'Perfekt!' : 'Zu Hause!'), el('div', 'mk-row3', row(HOME, 'mond', 'Daheim'), row(CLOVER, 'klee', 'Mondklee'), row(PAR, 'stern', best)),
      el('p', '', `Sonne ${r.turns}× bewegt, Bestwert ${r.best}×`), r.moon ? el('p', 'mk-news', moon(r.moon, 40), 'Der Mond nimmt zu!') : null, r.opened >= 0 ? el('p', 'mk-news', `Neue Welt: ${WORLDS[r.opened].name}`) : null,
      r.next ? this.button(['Weiter', icon('vor')], 'key', o.next) : this.button('Zu den Welten', 'key', () => this.act.worlds()), el('div', 'mk-two', this.button('Nochmal', 'mk-small', o.again), this.button('Welten', 'mk-small', () => this.act.worlds())))));
  }
  ending(done: () => void) { this.hud(null); this.show(el('div', 'mk-ending', el('div', 'mk-home'), el('h2', '', 'Der Mond ist wieder voll'), el('p', '', 'Acht Welten, sechsundneunzig Schatten, und jetzt endlich Schlafenszeit. Gute Nacht, kleines Mondkalb.'), this.button('Gute Nacht', 'key', done))); }
}
