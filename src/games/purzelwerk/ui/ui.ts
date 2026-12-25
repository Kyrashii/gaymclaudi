import './ui.css';
import iconsUrl from '../art/icons.png?url';
import omaUrl from '../art/oma.png?url';
import dressUrl from '../art/schmuck.png?url';
import waresUrl from '../art/teile.png?url';
import { DRESS, type Dress } from '../models/dress';
import { HOME, TO_OPEN, type Progress } from '../progress';
import { INFO, type Kind } from '../sim/kinds';
import { FIRST, GIANT, GIANTS, LEVELS, PER_WORLD, WORLD_COUNT, giantAt, today, type Ref } from '../sim/levels';
import type { Board } from '../sim/share';
import { WORLDS } from '../view/worlds';
import { ICONS, TRAY, type Icon, type Ware } from './icons';
import { ENDING, LETTERS } from './words';

type Kid = Node | string | null | false | undefined;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]): HTMLElementTagNameMap[K] { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter((k): k is Node | string => !!k)); return e; }
const icon = (name: Icon, z = 1) => { const i = el('i', 'pw-icon'); i.style.setProperty('--i', String(ICONS.indexOf(name))); i.style.setProperty('--z', String(z)); return i; };
const ware = (w: Ware) => { const i = el('i', 'pw-ware'); i.style.setProperty('--i', String(TRAY.indexOf(w))); return i; };
const dressed = (i: number) => { const e = el('i', 'pw-dress'); e.style.setProperty('--i', String(i)); return e; };
const fruits = (got: number, z = 0.75) => el('span', 'pw-fruits', ...[0, 1, 2].map((n) => { const i = icon('beere', z); if (!(got & (1 << n))) i.classList.add('off'); return i; }));
export const WARE_NAME: Record<Ware, string> = { ...(Object.fromEntries(Object.entries(INFO).map(([k, v]) => [k, v.name])) as Record<Kind, string>), start: 'Start', nest: 'Laubnest', beere: 'Beere' };

export interface Actions {
  sound(k: 'tap' | 'back'): void; home(): void; worlds(world?: number): void; play(r: Ref): void; dresses(): void; wear(d: Dress | null): void; calendar(day?: number): void; workshop(): void; build(slot: number, tall?: boolean): void; giants(): void; drop(slot: number): void;
  grab(w: Ware, e: PointerEvent): void; go(): void; stop(): void; fast(on: boolean): void; turn(by: 1 | -1): void; bin(): void; done(): void; hint(): void; own(): void; scenery(): void; share(): void; back(): void; tint(): void;
}
export interface Result { fresh: number; all: number; dress: (typeof DRESS)[number] | null; world: number; giant: boolean; ending: boolean; next: Ref | null; ref: Ref; run: number; streak: number; up: boolean }
export interface Drawer { wares: { w: Ware; n: number }[]; chosen: { ware: Ware; turn: boolean; flip: boolean; own?: boolean; tint?: boolean; bin: boolean } | null; running: boolean; build: boolean; ready: boolean; proven: boolean }

export class Ui {
  private screen: HTMLElement | null = null; private hud: HTMLElement | null = null; private tray = el('div', 'pw-tray'); private toastEl = el('p', 'pw-toast'); private toastTimer = 0; private bar: HTMLElement | null = null; private hintKey: HTMLButtonElement | null = null; private tipEl: HTMLElement | null = null; private last = ''; private thumb: HTMLElement | null = null;

  constructor(readonly root: HTMLElement, private act: Actions, private haptic: (k: 'tick') => void) {
    for (const [k, v] of [['--icons', iconsUrl], ['--wares', waresUrl], ['--dress', dressUrl], ['--oma', omaUrl]]) root.style.setProperty(k, `url(${v})`);
    root.style.setProperty('--icon-count', String(ICONS.length)); root.style.setProperty('--ware-count', String(TRAY.length)); root.style.setProperty('--dress-count', String(DRESS.length)); this.toastEl.setAttribute('role', 'status'); root.append(this.toastEl);
  }
  private show(e: HTMLElement | null) { this.screen?.remove(); this.screen = e; if (e) this.root.append(e); }
  close() { this.show(null); }
  private button(kids: Kid | Kid[], cls: string, run: () => void, label?: string, sound: 'tap' | 'back' | null = 'tap') { const b = el('button', cls, ...(Array.isArray(kids) ? kids : [kids])); b.type = 'button'; if (label) b.setAttribute('aria-label', label); b.onclick = () => { if (sound) this.act.sound(sound); this.haptic('tick'); run(); }; return b; }
  toast(text: string, seconds = 2.6) { this.toastEl.textContent = text; this.toastEl.classList.add('on'); clearTimeout(this.toastTimer); this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove('on'), seconds * 1000); }
  hush() { this.toastEl.classList.remove('on'); }
  leaveHud() { this.hud?.remove(); this.hud = null; this.hush(); }

  /** The free part of the screen in CSS pixels. */
  area() {
    const box = this.root.getBoundingClientRect(), pad = getComputedStyle(this.root), top = parseFloat(pad.paddingTop) || 0, low = parseFloat(pad.paddingBottom) || 0, wide = box.width > box.height * 1.05;
    if (!this.hud) return { x: 0, y: top + 60, w: box.width, h: box.height - top - low - (wide ? 70 : 312) };
    const side = wide ? 236 : 0; return { x: side, y: top + 54, w: box.width - side * 2, h: box.height - top - low - 54 - (wide ? 8 : 116) };
  }
  trayTop() { return this.tray.getBoundingClientRect(); }

  title(p: Progress) {
    this.leaveHud(); const at = p.onward(), fresh = !Object.keys(p.data.got).length, day = today(), tab = (name: Icon, text: string, run: () => void, news = false) => { const b = this.button([icon(name), text], 'pw-tab', run); if (news) b.append(el('i', 'pw-new')); return b; }, back = el('a', 'pw-back', 'Setzkasten'); back.href = '/';
    this.show(el('div', 'pw-title', el('header', '', back, el('span', 'pw-sum', icon('beere', 0.85), `${p.berries()}`)), el('h2', 'pw-logo', ...[...'Purzelwerk'].map((c, i) => { const s = el('span', '', c); s.style.setProperty('--d', String(i)); return s; })), el('p', 'pw-claim', 'Ein Igel, eine Schublade und lauter Unfug'), el('div', 'pw-gap'),
      el('div', 'pw-bottom', this.button(fresh ? 'Los geht’s' : `Weiter: ${at.world + 1}-${at.n + 1}`, 'key', () => this.act.play(at)), this.button([icon('riese', 1.5), el('span', '', 'Riesenmaschinen'), p.waiting().length ? el('i', 'pw-new') : null], 'pw-tab pw-wide', () => this.act.giants()), el('div', 'pw-tabs', tab('karte', 'Welten', () => this.act.worlds()), tab('tag', 'Tagesmaschine', () => this.act.calendar(), !fresh && !(p.got({ world: -1, n: day }) & HOME)), tab('schmuck', 'Stachelschmuck', () => this.act.dresses(), p.dresses() > Math.max(1, p.data.seen)), tab('bauen', 'Bastelzimmer', () => this.act.workshop())))));
  }

  worlds(p: Progress, focus = Math.max(0, p.data.at.world)) {
    this.leaveHud(); const list = el('div', 'pw-list');
    WORLDS.slice(0, WORLD_COUNT).forEach((w, i) => {
      const open = p.open(i), card = el('section', `pw-world${open ? '' : ' shut'}`); card.style.setProperty('--c', w.color);
      card.append(el('div', 'pw-world-top', el('div', '', el('h3', '', w.name), el('p', '', open ? w.line : `Öffnet sich nach ${TO_OPEN} Maschinen davor`)), open ? el('span', 'pw-sum', icon('beere', 0.75), `${p.berries(i)}/${PER_WORLD * 3}`) : icon('schloss')));
      if (open) card.append(el('div', 'pw-grid', ...LEVELS[i].map((l, n) => { const r = { world: i, n }, can = p.playable(r), got = p.got(r), b = this.button([el('strong', '', String(n + 1)), can ? fruits(got, 0.5) : icon('schloss', 0.75)], `pw-cell${got & HOME ? ' done' : ''}${p.data.at.world === i && p.data.at.n === n ? ' here' : ''}`, () => this.act.play(r), `${n + 1}: ${l.name}`); b.disabled = !can; return b; })));
      list.append(card);
    });
    this.show(el('div', 'pw-panel', el('header', '', el('h2', '', 'Welten'), el('span', 'pw-sum', icon('beere', 0.85), String(p.berries()))), list, this.button('Zurück', 'key quiet', () => this.act.home(), undefined, 'back'))); list.children[focus]?.scrollIntoView({ block: 'start' });
  }

  giants(p: Progress) {
    this.leaveHud(); const got = GIANTS.reduce((n, _, i) => n + [1, 2, 4].filter((b) => p.got({ world: GIANT, n: i }) & b).length, 0), list = el('div', 'pw-list', el('p', 'pw-note', 'Doppelt so hoch und mit viel mehr Teilen. Wisch über die Wand, dann siehst du alles.'));
    GIANTS.forEach((l, n) => {
      const { world, need } = giantAt(n), can = p.giant(n), left = need - p.homes(world), r = { world: GIANT, n }, state = p.got(r), b = this.button([el('i', 'pw-tower'), el('span', 'pw-giant-name', el('strong', '', l.name), el('span', '', can ? WORLDS[world].name : p.open(world) ? `Noch ${left} ${left === 1 ? 'Maschine' : 'Maschinen'} ${WORLDS[world].name}` : `Erst muss „${WORLDS[world].name}“ offen sein`)), can ? fruits(state, 0.85) : icon('schloss')], `pw-giant${state & HOME ? ' done' : ''}`, () => this.act.play(r)); b.disabled = !can; b.style.setProperty('--c', WORLDS[world].color); list.append(b);
    });
    this.show(el('div', 'pw-panel', el('header', '', el('h2', '', 'Riesenmaschinen'), el('span', 'pw-sum', icon('beere', 0.85), `${got}/${GIANTS.length * 3}`)), list, this.button('Zurück', 'key quiet', () => this.act.home(), undefined, 'back')));
  }

  calendar(p: Progress, day: number) {
    this.leaveHud(); const now = today(), d = new Date(day * 864e5), y = d.getUTCFullYear(), m = d.getUTCMonth(), first = Date.UTC(y, m, 1) / 864e5, end = Date.UTC(y, m + 1, 1) / 864e5, streak = p.streak(now), grid = el('div', 'pw-days', ...['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((t) => el('span', '', t)));
    for (let n = first; n < end; n++) { const got = p.got({ world: -1, n }), date = new Date(n * 864e5), b = this.button([el('strong', '', String(date.getUTCDate())), got ? fruits(got, 0.42) : null], `pw-day${got & HOME ? ' done' : ''}${n === now ? ' here' : ''}`, () => this.act.play({ world: -1, n }), date.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', timeZone: 'UTC' })); b.disabled = n > now || n < FIRST; if (n === first) b.style.gridColumnStart = String(((date.getUTCDay() + 6) % 7) + 1); grid.append(b); }
    const flip = (sign: string, label: string, to: number, can: boolean) => { const b = this.button(sign, 'pw-small', () => this.act.calendar(to), label); b.disabled = !can; return b; };
    this.show(el('div', 'pw-panel', el('header', '', el('h2', '', 'Tagesmaschine'), streak ? el('span', 'pw-sum', streak === 1 ? '1 Tag in Folge' : `${streak} Tage in Folge`) : null), el('div', 'pw-list', el('section', 'pw-world', el('div', 'pw-month', flip('‹', 'Monat davor', first - 1, first > FIRST), el('h3', '', d.toLocaleDateString('de-DE', { month: 'long', year: 'numeric', timeZone: 'UTC' })), flip('›', 'Monat danach', end, end <= now)), grid), el('p', 'pw-note', 'Jeden Tag steht hier eine neue Maschine. Verpasste kannst du nachholen, und die Beeren zählen mit.')),
      this.button('Heute bauen', 'key', () => this.act.play({ world: -1, n: now })), this.button('Zurück', 'key quiet', () => this.act.home(), undefined, 'back')));
  }

  dresses(p: Progress) {
    this.leaveHud(); const have = p.berries(), next = DRESS.find((d) => d.at > have), list = el('div', 'pw-list pw-dresses', ...DRESS.map((d, i) => { const can = d.at <= have, on = p.data.dress === d.id, b = this.button([dressed(i), can ? el('span', '', d.name) : el('span', 'pw-sum', icon('beere', 0.75), String(d.at))], `pw-wear${on ? ' on' : ''}${can ? '' : ' shut'}`, () => { this.act.wear(on ? null : d.id); this.dresses(p); }, can ? d.name : `Ab ${d.at} Beeren`); b.disabled = !can; return b; })), at = this.screen?.querySelector('.pw-list')?.scrollTop ?? 0;
    this.show(el('div', 'pw-panel', el('header', '', el('h2', '', 'Stachelschmuck'), el('span', 'pw-sum', icon('beere', 0.85), String(have))), el('p', 'pw-note', next ? `Noch ${next.at - have} Beeren, dann bleibt wieder etwas Neues hängen.` : 'Mehr passt wirklich nicht auf einen Igel.'), list, this.button('Zurück', 'key quiet', () => this.act.home(), undefined, 'back'))); list.scrollTop = at; p.data.seen = p.dresses(); p.write();
  }

  workshop(boards: (Board | null)[]) {
    this.leaveHud(); const list = el('div', 'pw-list', ...boards.map((b, i) => b && el('section', 'pw-world pw-slot', this.button([el('strong', '', `Maschine ${i + 1}`), el('span', '', `${WORLDS[b.world].name}, ${b.items.length} ${b.items.length === 1 ? 'Teil' : 'Teile'}${b.tall ? ', riesig' : ''}${b.done ? ', läuft' : ''}`)], 'pw-open', () => this.act.build(i)), (() => { const k = this.button(icon('weg'), 'pw-small', () => { if (k.classList.contains('sure')) this.act.drop(i); else { k.classList.add('sure'); this.toast('Nochmal tippen, dann ist sie weg'); } }, 'Wegwerfen'); return k; })())));
    if (!boards.length) list.append(el('div', 'pw-empty', el('i', 'pw-oma'), el('p', 'pw-note', 'Hier darfst du alles. Häng auf, was du magst, bring Purzel ins Nest und schick deine Maschine an Freunde. Was du in die Schublade legst, müssen sie selbst aufhängen.')));
    const fresh = this.button('Neue Maschine', 'key', () => this.act.build(-1)); const huge = this.button('Neue Riesenmaschine', 'key', () => this.act.build(-1, true)); huge.disabled = fresh.disabled = boards.length >= 20; this.show(el('div', 'pw-panel', el('header', '', el('h2', '', 'Bastelzimmer')), list, el('div', 'pw-two pw-new-boards', fresh, huge), this.button('Zurück', 'key quiet', () => this.act.home(), undefined, 'back')));
  }

  /** Header and drawer of a puzzle. */
  play(name: string, got: number, tip: string | undefined, build: boolean) {
    this.show(null); this.leaveHud(); this.last = ''; this.tray = el('div', 'pw-tray'); this.hintKey = build ? null : this.button(icon('tipp'), 'pw-round', () => this.act.hint(), 'Tipp', null);
    this.bar = el('div', 'pw-bar', this.button('‹', 'pw-round pw-flip', () => this.act.back(), 'Zurück', 'back'), el('div', 'pw-name', el('strong', '', name), build ? null : fruits(got, 0.6)), this.hintKey, build ? this.button(icon('karte'), 'pw-round', () => this.act.scenery(), 'Andere Welt') : null, build ? this.button(icon('teilen'), 'pw-round pw-share', () => this.act.share(), 'Teilen') : null);
    this.tipEl = tip ? this.button([el('i', 'pw-oma small'), el('span', '', tip)], 'pw-tip', () => this.hideTip(), 'Tipp schließen') : null; this.hud = el('div', 'pw-hud', this.bar, this.tipEl, this.tray); this.root.append(this.hud);
  }
  /** Grandma's note hangs where it hides least; every spot is [x, y, half width, half height, weight] in css pixels. */
  placeTip(spots: number[][]) {
    const t = this.tipEl; if (!t || innerWidth > innerHeight) return; const h = t.offsetHeight, top = t.offsetTop, end = this.tray!.offsetTop - h - 10; let best = top, cost = Infinity;
    for (let y = top; y <= end; y += 8) { let c = (y - top) / 2000; for (const [, sy, , sh, w] of spots) if (sy + sh > y - 6 && sy - sh < y + h + 6) c += w; if (c < cost) { cost = c; best = y; } }
    t.style.top = `${best}px`;
  }
  /** A small tower at the edge shows which part of a giant is on screen; marks are [height 0 to 1, kind]. */
  tower(marks: [number, string][] | null) { this.thumb = null; this.hud?.querySelector('.pw-map')?.remove(); if (!marks || !this.hud) return; this.thumb = el('i', 'pw-thumb'); const m = el('div', 'pw-map', this.thumb, ...marks.map(([y, k]) => { const i = el('b', k); i.style.bottom = `${y * 100}%`; return i; })); this.hud.append(m); }
  scrolled(low: number, high: number) { const t = this.thumb; if (!t) return; const v = `${low.toFixed(3)} ${high.toFixed(3)}`; if (t.dataset.v === v) return; t.dataset.v = v; t.style.bottom = `${low * 100}%`; t.style.height = `${(high - low) * 100}%`; }
  hideTip() { this.tipEl?.classList.add('gone'); }
  berries(got: number) { this.bar?.querySelectorAll('.pw-fruits .pw-icon').forEach((i, n) => i.classList.toggle('off', !(got & (1 << n)))); }
  nudgeHint(on: boolean) { this.hintKey?.classList.toggle('nudge', on); }

  drawer(d: Drawer) {
    const key = JSON.stringify(d); if (key === this.last) return; this.last = key; const { tray } = this, c = d.chosen; tray.className = `pw-tray${d.running ? ' run' : c ? ' pick' : ''}`; const old = tray.querySelector('.pw-wares')?.scrollLeft ?? 0;
    if (d.running) {
      const fast = el('button', 'pw-tool wide', icon('schnell'), el('span', '', 'Schneller')); fast.type = 'button'; fast.onpointerdown = (e) => { fast.setPointerCapture(e.pointerId); this.act.fast(true); }; fast.onpointerup = fast.onpointercancel = () => this.act.fast(false);
      tray.replaceChildren(fast, this.button([icon('zurueck'), 'Zurück'], 'key pw-go stop', () => this.act.stop(), undefined, 'back')); return;
    }
    if (c) {
      const tool = (i: Icon, text: string, run: () => void, cls = '') => this.button([icon(i), el('span', '', text)], `pw-tool ${cls}`, run, text, null);
      tray.replaceChildren(el('div', 'pw-tools', ...(c.turn ? (c.flip ? [tool('rechts', 'Umdrehen', () => this.act.turn(1))] : [tool('links', 'Links', () => this.act.turn(-1)), tool('rechts', 'Rechts', () => this.act.turn(1))]) : [el('p', 'pw-what', el('strong', '', WARE_NAME[c.ware]), c.ware in INFO ? INFO[c.ware as Kind].text : 'Schieb es, wohin du magst.')]), c.tint ? tool('karte', 'Farbe', () => this.act.tint()) : null, c.own !== undefined ? tool('lade', c.own ? 'Schublade' : 'Fest', () => this.act.own(), c.own ? 'on' : '') : null, c.bin ? tool('weg', 'Weg', () => this.act.bin()) : null), this.button([icon('ok'), 'Fertig'], 'key pw-go ok', () => this.act.done())); return;
    }
    const wares = el('div', 'pw-wares', ...d.wares.map(({ w, n }) => { const b = el('button', `pw-piece${n ? '' : ' none'}`, ware(w), d.build ? null : el('b', '', String(n))); b.type = 'button'; b.setAttribute('aria-label', `${WARE_NAME[w]}${d.build ? '' : `, ${n} übrig`}`); b.disabled = !n; b.onpointerdown = (e) => this.act.grab(w, e); return b; }));
    const go = this.button([icon('vor'), 'Los!'], `key pw-go${d.ready ? ' ready' : ''}`, () => this.act.go(), undefined, null); tray.replaceChildren(wares, go); wares.scrollLeft = old; this.bar?.querySelector('.pw-share')?.classList.toggle('off', !d.proven);
  }

  /** Oma Distel has something to say. */
  letter(world: number, then: (() => void) | null) { const card = el('div', 'pw-cover', el('div', 'pw-paper', el('i', 'pw-oma'), el('h3', '', WORLDS[world].name), el('p', '', LETTERS[world]), this.button('Ist gut, Oma', 'key', () => { card.remove(); then?.(); }))); this.root.append(card); }
  done(r: Result, act: { again(): void; next(): void; list(): void }) {
    const line = r.ref.world === -2 ? 'Die Maschine läuft!' : r.all === 7 ? (r.fresh ? 'Alle Beeren an den Stacheln!' : 'Alles schon gesammelt.') : r.run ? 'Ein paar Beeren hängen noch.' : 'Purzel liegt im Laub und schnarcht.';
    const card = el('div', `pw-done${r.up ? ' up' : ''}`, el('div', 'pw-paper', el('h3', '', 'Purzel ist daheim!'), r.ref.world === -2 ? null : el('div', 'pw-won', ...[0, 1, 2].map((n) => { const i = icon('beere', 1.7); if (!(r.all & (1 << n))) i.classList.add('off'); if (r.fresh & (1 << n)) i.classList.add('new'); i.style.setProperty('--d', String(n)); return i; })), el('p', '', line),
      r.dress ? el('div', 'pw-gift', dressed(DRESS.indexOf(r.dress)), el('p', '', `Neu für die Stacheln: ${r.dress.name}`)) : null, r.giant ? el('p', 'pw-open-world', 'Eine Riesenmaschine ist jetzt offen!') : null, r.world ? el('p', 'pw-open-world', `${WORLDS[r.world].name} ist jetzt offen!`) : null, r.streak > 1 ? el('p', '', `${r.streak} Tage in Folge`) : null,
      this.button(r.ending ? 'Weiter' : r.next ? (r.ref.world === GIANT ? 'Nächster Riese' : 'Nächste Maschine') : r.ref.world === GIANT ? 'Zu den Riesen' : r.ref.world === -1 ? 'Zum Kalender' : r.ref.world === -2 ? 'Fertig' : 'Zu den Welten', 'key', r.ending ? () => this.ending(act.list) : r.next ? act.next : act.list), el('div', 'pw-two', this.button('Nochmal', 'pw-tab', act.again), r.next ? this.button(r.ref.world === GIANT ? 'Alle Riesen' : 'Welten', 'pw-tab', act.list) : null)));
    this.show(card);
  }
  private ending(then: () => void) { this.show(el('div', 'pw-cover pw-night', el('div', 'pw-paper', el('i', 'pw-oma'), el('h3', '', 'Gute Nacht, Purzel'), ...ENDING.map((t) => el('p', '', t)), this.button('Schlaf schön', 'key', then)))); }
}
