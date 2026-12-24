import './ui.css';
import iconsUrl from '../art/icons.png?url';
import rot from '../art/kanne-rot.png?url';
import minze from '../art/kanne-minze.png?url';
import delft from '../art/kanne-delft.png?url';
import kupfer from '../art/kanne-kupfer.png?url';
import rose from '../art/kanne-rose.png?url';
import nacht from '../art/kanne-nacht.png?url';
import { BY_ID } from '../levels';
import type { WorldId } from '../sim/level';
import { TEAS, type TeaId } from '../sim/teas';
import type { World } from '../sim/world';
import { BOSS_GOALS, WORLDS, type Progress, type Result } from '../progress';
import { ICONS, type Icon } from './icons';
import { SKINS, type SkinId } from './skins';

const FACE: Record<SkinId, string> = { rot, minze, delft, kupfer, rose, nacht };
type Kid = Node | string | null | false | undefined;
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...kids.filter((k): k is Node | string => !!k));
  return e;
}
const icon = (name: Icon, size = 1) => { const i = el('i', 'pf-icon'); i.style.setProperty('--i', String(ICONS.indexOf(name))); i.style.setProperty('--z', String(size)); return i; };
const kettle = (id: SkinId, cls = '') => { const p = el('div', `pf-kettle ${cls}`); p.style.setProperty('--img', `url(${FACE[id]})`); return p; };
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')},${Math.floor((s * 10) % 10)}`;
/** '1-3' for 'wiese-3'; the bonus level is a star of its own. */
export const label = (id: string) => { const [w, n] = id.split('-'); return `${WORLDS.findIndex((x) => x.id === w) + 1}-${n === '6' ? 'Bonus' : n === '5' ? 'Boss' : n}`; };

export type Beep = 'tap' | 'back' | 'nope' | 'buy' | 'brew' | 'star' | 'tick';
export interface Actions {
  sound(kind: Beep, pitch?: number): void;
  open(): void;
  resume(): void;
  title(): void;
  map(): void;
  start(id: string): void;
  move(by: number): void;
  world(id: WorldId): void;
}

export class Ui {
  private screen: HTMLElement | null = null;
  private cover: HTMLElement | null = null;
  private toastTimer = 0;
  private timers: number[] = [];
  private toastEl = el('p', 'pf-toast');
  onKey: ((code: string) => void) | null = null;

  constructor(private root: HTMLElement, private act: Actions, private haptic: (k: 'tick' | 'bump') => void) {
    root.style.setProperty('--icons', `url(${iconsUrl})`);
    root.style.setProperty('--icon-count', String(ICONS.length));
    this.toastEl.setAttribute('role', 'status');
    root.append(this.toastEl);
  }

  private show(e: HTMLElement | null, cover: HTMLElement | null = null) { this.timers.forEach(clearTimeout); this.timers = []; this.screen?.remove(); this.screen = e; this.cover = cover; this.onKey = null; if (e) this.root.append(e); }
  close() { this.show(null); }
  /** CSS pixels at the bottom that a menu hides, so the picture can move up. */
  covered() { return this.cover ? Math.max(0, window.innerHeight - this.cover.getBoundingClientRect().top) : 0; }
  toast(text: string, seconds = 2.4) {
    clearTimeout(this.toastTimer);
    this.toastEl.textContent = text; this.toastEl.classList.add('on');
    this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove('on'), seconds * 1000);
  }
  private button(kids: string | Kid[], cls: string, run: () => void, sound: Beep | null = 'tap') {
    const b = el('button', cls, ...(Array.isArray(kids) ? kids : [kids]));
    b.type = 'button';
    b.onclick = () => { if (sound) this.act.sound(sound); this.haptic('tick'); run(); };
    return b;
  }
  private purse(p: Progress) { return el('div', 'pf-purse', el('span', '', icon('loeffel'), String(p.spoons())), el('span', '', icon('zucker'), String(p.data.sugar))); }

  title(p: Progress, resume: string | null) {
    const back = el('a', 'pf-back', 'Setzkasten'); back.href = '/';
    const card = el('div', 'pf-start',
      resume ? this.button(`Weiter in ${label(resume)}`, 'key', () => this.act.resume()) : null,
      this.button(p.spoons() || p.mark('wiese-1').done ? 'Zur Karte' : 'Los geht’s', `key${resume ? ' quiet' : ''}`, () => this.act.open()),
      this.button([p.data.easy ? 'Gemütlich: 3 Herzen mehr' : 'Normal: 3 Herzen'], 'pf-link', () => { p.data.easy = !p.data.easy; p.write(); this.title(p, resume); }));
    this.show(el('section', 'pf-title', el('header', '', back),
      el('h2', 'pf-logo', ...[...'Pfiffikus'].map((c, i) => { const x = el('span', '', c); x.style.setProperty('--d', String(i)); return x; })),
      el('p', 'pf-sub', 'Ein kleiner Teekessel macht Dampf'), card), card);
    this.onKey = (k) => { if (k === 'Enter') card.querySelector('button')?.click(); };
  }

  map(p: Progress, id: string) {
    const [world, n] = id.split('-') as [WorldId, string], def = BY_ID[id], m = p.mark(id), shut = p.shut(id);
    const go = this.button(shut ? [icon('schloss'), 'Noch zu'] : m.done ? 'Noch einmal' : 'Los!', 'key', () => (shut ? this.toast(shut) : this.act.start(id)), shut ? 'nope' : null);
    const turn = (by: number, name: string, sign: string) => { const b = this.button(sign, 'pf-turn', () => this.act.move(by), null); b.ariaLabel = name; return b; };
    const card = el('div', 'pf-card',
      el('div', 'pf-worlds', ...WORLDS.map((w, i) => { const open = p.worldOpen(w.id), b = this.button([open ? null : icon('schloss', 0.7), w.id === world ? w.name : String(i + 1)], `pf-world${w.id === world ? ' on' : ''}${open ? '' : ' shut'}`, () => (open ? this.act.world(w.id) : this.toast(p.shut(`${w.id}-1`)!))); b.setAttribute('aria-pressed', String(w.id === world)); b.ariaLabel = w.name; return b; })),
      el('div', 'pf-level', turn(-1, 'Level davor', '‹'), el('div', '', el('small', '', label(id)), el('h3', '', shut && n === '6' ? 'Geheimes Level' : def.name),
        shut ? el('p', 'pf-why', shut) : el('div', 'pf-marks', ...[0, 1, 2].map((i) => icon(m.spoons.includes(i) ? 'loeffel' : 'loeffel-leer')), n === '5' ? null : icon(m.clock ? 'uhr' : 'uhr-leer'), el('small', '', m.best ? clock(m.best) : `Ziel ${clock(def.par).slice(0, -2)}`))), turn(1, 'Nächstes Level', '›')),
      go,
      el('nav', 'pf-nav', this.button([icon('hagebutte'), 'Teeregal'], 'pf-small', () => this.shelf(p, id)), this.button([icon('dampf'), 'Kannen'], 'pf-small', () => this.pots(p, id))));
    this.show(el('section', 'pf-map', el('header', '', this.button('Titel', 'pf-back', () => this.act.title(), 'back'), this.purse(p)), card), card);
    this.onKey = (k) => { if (k === 'ArrowLeft' || k === 'KeyA') this.act.move(-1); if (k === 'ArrowRight' || k === 'KeyD') this.act.move(1); if (k === 'Enter' || k === 'Space') go.click(); if (k === 'Escape') this.act.title(); };
  }

  private panel(name: string, line: string, p: Progress, list: HTMLElement, id: string) {
    const done = () => this.map(p, id);
    this.show(el('section', 'pf-panel', el('header', '', el('h2', '', name), this.purse(p)), el('p', 'pf-line', line), list, this.button('Zurück', 'key quiet', done, 'back')));
    this.onKey = (k) => { if (k === 'Escape') done(); };
  }
  private shelf(p: Progress, id: string, scroll = 0) {
    const d = p.data, list = el('div', 'pf-list', ...(Object.keys(TEAS) as TeaId[]).map((t) => {
      const tea = TEAS[t], own = d.teas.includes(t), on = d.cup.includes(t), can = !own && d.sugar >= tea.price;
      const b = el('button', `pf-row${on ? ' on' : own ? ' own' : can ? ' can' : ''}`, icon(t, 1.5), el('span', 'pf-text', el('strong', '', tea.name), el('small', '', tea.text)), own ? el('em', '', on ? 'Im Kessel' : 'Im Regal') : el('em', '', icon('zucker', 0.8), String(tea.price)));
      b.type = 'button'; b.setAttribute('aria-pressed', String(on));
      b.onclick = () => {
        const r = p.tea(t);
        if (r === 'arm' || r === 'voll') { this.act.sound('nope'); this.toast(r === 'arm' ? `Dir fehlen ${tea.price - d.sugar} Zuckerstücke` : 'Zwei Sorten passen in den Kessel. Nimm erst eine heraus'); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); return; }
        this.act.sound(r === 'gekauft' ? 'buy' : 'brew'); this.haptic('bump'); this.shelf(p, id, list.scrollTop);
      };
      return b;
    }));
    this.panel('Teeregal', 'Zwei Sorten passen gleichzeitig in den Kessel.', p, list, id);
    list.scrollTop = scroll;
  }
  private pots(p: Progress, id: string) {
    const n = p.spoons(), list = el('div', 'pf-list pf-grid', ...SKINS.map((s) => {
      const open = n >= s.spoons, b = el('button', `pf-pot${p.data.skin === s.id ? ' on' : ''}${open ? '' : ' shut'}`, kettle(s.id), el('strong', '', open ? s.name : '???'), open ? null : el('small', '', icon('loeffel', 0.7), `${n}/${s.spoons}`));
      b.type = 'button'; b.setAttribute('aria-pressed', String(p.data.skin === s.id));
      b.onclick = () => { if (!open) { this.act.sound('nope'); this.toast(`Dafür brauchst du ${s.spoons} Goldlöffel`); return; } p.data.skin = s.id; p.write(); this.act.sound('brew'); this.haptic('bump'); this.pots(p, id); };
      return b;
    }));
    this.panel('Kannen', 'Goldlöffel öffnen neue Kannen.', p, list, id);
  }

  result(p: Progress, w: World, r: Result, next: string | null) {
    const { def } = w, boss = !!def.boss, born = performance.now(), guard = (f: () => void) => () => { if (performance.now() - born > 450) f(); };
    const spoon = (i: number) => { const have = r.spoons.includes(i), x = el('div', `pf-prize${have ? ' have' : ''}${r.fresh.includes(i) ? ' fresh' : ''}`, icon(have ? 'loeffel' : 'loeffel-leer', 2), boss ? el('small', '', i === 2 ? `Unter ${clock(def.par).slice(0, -2)}` : BOSS_GOALS[i]) : null); x.style.setProperty('--d', String(i)); if (have) this.timers.push(window.setTimeout(() => this.act.sound('star', i * 2), 300 + i * 190)); return x; };
    const keys = el('div', 'pf-keys', next ? this.button(`Weiter zu ${label(next)}`, 'key', guard(() => this.act.start(next))) : this.button('Zur Karte', 'key', guard(() => this.act.map())),
      el('div', 'pf-nav', this.button('Noch einmal', 'pf-small', guard(() => this.act.start(def.id))), next ? this.button('Karte', 'pf-small', guard(() => this.act.map())) : null));
    const sheet = el('div', 'pf-sheet', kettle(p.data.skin),
      el('small', '', label(def.id)), el('h2', '', boss ? 'Besiegt!' : 'Tee ist fertig!'), el('p', 'pf-line', def.name),
      el('div', 'pf-prizes', spoon(0), spoon(1), spoon(2)),
      el('div', 'pf-tally', el('div', r.clock && !boss ? 'have' : '', icon(boss || r.clock ? 'uhr' : 'uhr-leer'), el('b', '', clock(w.time)), el('small', '', r.record && !r.first ? 'Neue Bestzeit!' : `Ziel ${clock(def.par).slice(0, -2)}`)), el('div', '', icon('zucker'), el('b', '', `+${r.sugar}`), el('small', '', `${p.data.sugar} im Vorrat`))),
      ...r.news.map((n) => el('p', 'pf-news', n)), keys);
    this.show(el('section', 'pf-over', sheet), sheet);
    this.onKey = (k) => { if (k === 'Enter' || k === 'Space') keys.querySelector('button')!.click(); };
  }

  /** A page of story, one tap each. */
  story(pages: string[], face: SkinId, last: string, done: () => void) {
    let i = 0;
    const text = el('p', ''), b = this.button('Weiter', 'key', () => { if (++i >= pages.length) done(); else draw(); }), draw = () => { text.textContent = pages[i]; text.classList.remove('in'); void text.offsetWidth; text.classList.add('in'); b.textContent = i === pages.length - 1 ? last : 'Weiter'; };
    draw();
    const card = el('div', 'pf-letter', kettle(face), text, b);
    this.show(el('section', 'pf-story', card), card);
    this.onKey = (k) => { if (k === 'Enter' || k === 'Space') b.click(); };
  }
}
