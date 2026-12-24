import './ui.css';
import iconsUrl from '../art/icons.png?url';
import heldUrl from '../art/held.png?url';
import { GOODS, NAMES, type Good } from '../data/talk';
import type { Gift, ItemId } from '../sim/area';
import { FOES } from '../sim/foes';
import { GIFTS, ITEM_ORDER, MOOS_ALL, goal, type State } from '../sim/state';
import { REST, type World } from '../sim/world';
import { ICONS, type Icon } from './icons';

const HEADS = Object.fromEntries(Object.entries(import.meta.glob<string>('../art/kopf-*.png', { query: '?url', import: 'default', eager: true })).map(([k, v]) => [k.slice(k.indexOf('kopf-') + 5, -4), v]));
const HEAD_OF: Record<string, string> = { dornkind: 'dornling' };
type Kid = Node | string | null | false | undefined;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...kids.filter((k): k is Node | string => !!k));
  return e;
}
const icon = (name: Icon, size = 1) => { const i = el('i', 'mh-icon'); i.style.setProperty('--i', String(ICONS.indexOf(name))); i.style.setProperty('--z', String(size)); return i; };
const KEYS: Record<string, ItemId> = { Digit1: 'ahorn', Digit2: 'nuss', Digit3: 'ranke', Digit4: 'glut', KeyK: 'ahorn', KeyL: 'nuss', KeyI: 'ranke', KeyO: 'glut' };
const ITEM_NAMES: Record<ItemId, string> = { nadel: 'Grasnadel', ahorn: 'Ahornflügler', nuss: 'Knallnuss', ranke: 'Hakenranke', glut: 'Glutlaterne' };
export const clock = (s: number) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h} Std ${m} Min` : `${m} Min`; };

export interface Actions {
  sound(kind: 'tap' | 'back' | 'nope' | 'buy' | 'talk'): void;
  attack(): void; release(): void; item(id: ItemId): void; bag(): void;
}
export interface Line { who: string; text: string }
export interface Choice { label: string; cost?: number; run: () => void }

export class Ui {
  private screen: HTMLElement | null = null;
  private hudEl: HTMLElement | null = null;
  private bits: Record<string, HTMLElement> = {};
  private shown: Record<string, string> = {};
  private toastEl = el('p', 'mh-toast');
  private bannerEl = el('p', 'mh-banner');
  private timers = { toast: 0, banner: 0, type: 0 };
  /** Runs on Enter, Space or the main button while a box is open. */
  private next: (() => void) | null = null;
  private escape: (() => void) | null = null;
  redraw: (() => void) | null = null;

  constructor(private root: HTMLElement, private act: Actions, private haptic: (k: 'tick' | 'bump') => void) {
    root.style.setProperty('--icons', `url(${iconsUrl})`); root.style.setProperty('--icon-count', String(ICONS.length)); root.style.setProperty('--held', `url(${heldUrl})`);
    this.toastEl.setAttribute('role', 'status');
    root.append(this.bannerEl, this.toastEl);
  }
  /** Returns true when a menu used the key. */
  key(code: string) {
    if (this.next && ['Enter', 'Space', 'KeyJ'].includes(code) && !(document.activeElement instanceof HTMLButtonElement)) { this.next(); return true; }
    if (this.escape && ['Escape', 'KeyM', 'Tab', 'Backspace'].includes(code)) { this.escape(); return true; }
    if (this.screen) return true;
    if (KEYS[code]) { this.act.item(KEYS[code]); return true; }
    return false;
  }
  private show(e: HTMLElement | null) { clearInterval(this.timers.type); this.screen?.remove(); this.screen = e; this.next = this.escape = this.redraw = null; if (e) this.root.append(e); }
  close() { this.show(null); }
  get open() { return !!this.screen; }
  private button(kids: string | Kid[], cls: string, run: () => void, sound: 'tap' | 'back' | null = 'tap') {
    const b = el('button', cls, ...(Array.isArray(kids) ? kids : [kids])); b.type = 'button';
    b.onclick = () => { if (sound) this.act.sound(sound); this.haptic('tick'); run(); };
    return b;
  }
  private back(run: () => void) { const b = this.button('Zurück', 'key quiet', run, 'back'); this.escape = () => b.click(); return b; }

  /* ------------------------------------------------ title */
  title(s: State, start: () => void, fresh: () => void) {
    const logo = el('h1', 'mh-logo'); logo.ariaLabel = 'Moosherz';
    [...'Moosherz'].forEach((c, i) => { const x = el('span', '', c); x.style.setProperty('--d', String(i)); logo.append(x); });
    const home = el('a', 'mh-back', 'Setzkasten'); home.href = '/';
    const done = !!s.flags.ende;
    const sheet = el('div', 'mh-title', el('header', '', home), logo, el('p', 'mh-sub', done ? 'Das Tal blüht wieder' : 'Eine Haselmaus, eine Nadel, ein ganzes Tal'), el('div', 'mh-held'),
      el('div', 'mh-bottom',
        s.begun && el('p', 'mh-save', this.hearts(s), el('span', '', `${s.moos}/${MOOS_ALL}`, icon('moos', 0.8)), el('span', '', clock(s.seconds))),
        this.button(s.begun ? 'Weiterspielen' : 'Aufwachen', 'key', start),
        s.begun ? this.button('Neu anfangen', 'mh-link', () => this.sure(s, start, fresh)) : null));
    this.show(sheet);
  }
  private sure(s: State, start: () => void, fresh: () => void) {
    this.show(el('div', 'mh-panel', el('div', 'mh-paper', el('h2', '', 'Wirklich neu anfangen?'), el('p', '', 'Dein Spielstand geht dabei verloren.'), el('div', 'mh-row', this.button('Lieber nicht', 'key', () => this.title(s, start, fresh), 'back'), this.button('Neu anfangen', 'key quiet', fresh)))));
  }
  private hearts(s: State) { const h = el('span', 'mh-hearts'); h.ariaLabel = `${s.hp / 2} von ${s.max / 2} Herzen`; for (let i = 0; i < s.max; i += 2) h.append(icon(s.hp >= i + 2 ? 'herz' : s.hp === i + 1 ? 'herz-halb' : 'herz-leer', 0.75)); return h; }

  /* ------------------------------------------------ while playing */
  hud(on: boolean) {
    this.hudEl?.remove(); this.hudEl = null; this.shown = {};
    if (!on) return;
    const press = (b: HTMLElement, down: () => void, up?: () => void) => {
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* synthetic event */ } b.classList.add('down'); down(); });
      for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { if (!b.classList.contains('down')) return; b.classList.remove('down'); up?.(); });
      b.addEventListener('click', (e) => { if (e.detail === 0) { down(); up?.(); } });
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    };
    const b = (this.bits = { hearts: el('div'), coins: el('span'), keys: el('span', 'mh-keys'), honey: el('span', 'mh-keys'), boss: el('div', 'mh-boss', el('b'), el('div', '', el('i'))), attack: el('button', 'mh-attack'), items: el('div', 'mh-items'), bag: el('button', 'mh-bag', icon('tasche', 1.15)) });
    (b.attack as HTMLButtonElement).type = (b.bag as HTMLButtonElement).type = 'button'; b.bag.ariaLabel = 'Tasche und Karte'; b.boss.hidden = true;
    press(b.attack, () => this.act.attack(), () => this.act.release());
    (b.bag as HTMLButtonElement).onclick = () => this.act.bag();
    for (const id of ITEM_ORDER) { const x = el('button', `mh-item ${id}`, el('span'), icon(id, 1.05)); x.type = 'button'; x.ariaLabel = ITEM_NAMES[id]; x.dataset.id = id; press(x, () => this.act.item(id)); b.items.append(x); }
    this.hudEl = el('div', 'mh-hud', el('div', 'mh-top', b.hearts, el('div', 'mh-purse', el('span', '', icon('taler', 0.75), b.coins), b.keys, b.honey)), b.boss, b.bag, el('div', 'mh-pad', b.items, b.attack));
    this.root.prepend(this.hudEl);
  }
  private put(key: string, v: string, f: () => void) { if (this.shown[key] !== v) { this.shown[key] = v; f(); } }
  tick(w: World) {
    const s = w.state, b = this.bits, id = w.area.id, f = w.focus();
    if (!this.hudEl) return;
    this.put('hp', `${s.hp}/${s.max}`, () => { b.hearts.replaceChildren(this.hearts(s)); b.hearts.classList.toggle('low', s.hp <= 2); });
    this.put('coins', String(s.coins), () => { b.coins.textContent = String(s.coins); });
    this.put('keys', `${s.keys[id] ?? 0}${s.big[id] ? 'b' : ''}`, () => { b.keys.replaceChildren(...Array.from({ length: s.keys[id] ?? 0 }, () => icon('key', 0.75)), ...(s.big[id] && !s.flags[`boss:${id}`] ? [icon('big', 0.75)] : [])); });
    this.put('honey', String(s.honey), () => { b.honey.replaceChildren(...Array.from({ length: s.honey }, () => icon('honig', 0.75))); });
    const label = f ? (f.k === 'npc' ? 'Reden' : f.k === 'sign' ? 'Lesen' : f.k === 'hole' ? 'Loch' : 'Öffnen') : '';
    this.put('act', `${label}${s.items.nadel}`, () => { const i: Icon | null = f ? (f.k === 'npc' ? 'reden' : f.k === 'sign' ? 'lesen' : f.k === 'hole' ? 'loch' : 'oeffnen') : s.items.nadel ? 'nadel' : null; b.attack.replaceChildren(...(i ? [icon(i, 1.5)] : []), ...(label ? [el('small', '', label)] : [])); b.attack.hidden = !i; b.attack.ariaLabel = label || 'Nadel'; b.attack.classList.toggle('use', !!label); });
    this.put('charge', w.hero.charge > 0.55 && s.spin ? '1' : '', () => b.attack.classList.toggle('charged', w.hero.charge > 0.55));
    for (const x of b.items.children as HTMLCollectionOf<HTMLElement>) {
      const k = x.dataset.id as ItemId, busy = (k === 'ahorn' && !!w.wing) || (k === 'nuss' && w.bombs.length > 0), rest = REST[k] > 0.5 ? Math.ceil((w.rest[k] / REST[k]) * 20) * 5 : 0;
      this.put(k, `${s.items[k]}${busy}${rest}`, () => { x.hidden = !s.items[k]; x.classList.toggle('busy', busy || rest > 0); x.style.setProperty('--rest', `${rest}%`); });
    }
    const boss = w.boss;
    this.put('boss', boss ? String(Math.round((boss.hp / boss.max) * 100)) : '', () => { b.boss.hidden = !boss; if (boss) { b.boss.querySelector('b')!.textContent = FOES[boss.kind].name; (b.boss.querySelector('i') as HTMLElement).style.width = `${(boss.hp / boss.max) * 100}%`; } });
  }
  swap(left: boolean) { this.root.classList.toggle('mh-left', left); }
  toast(text: string, seconds = 2.6) { clearTimeout(this.timers.toast); this.toastEl.textContent = text; this.toastEl.classList.add('on'); this.timers.toast = window.setTimeout(() => this.toastEl.classList.remove('on'), seconds * 1000); }
  banner(text: string) { clearTimeout(this.timers.banner); this.bannerEl.textContent = text; this.bannerEl.classList.add('on'); this.timers.banner = window.setTimeout(() => this.bannerEl.classList.remove('on'), 2200); }

  /* ------------------------------------------------ talking */
  say(lines: Line[], done: () => void, choices: Choice[] = [], coins = 0) {
    let at = 0, shown = 0, typing = true;
    const face = el('div', 'mh-face'), name = el('b', 'mh-name'), text = el('p'), more = el('i', 'mh-more'), options = el('div', 'mh-options'), box = el('div', 'mh-box', face, el('div', 'mh-words', name, text), more), layer = el('div', 'mh-talk', options, box);
    const finish = () => {
      typing = false; clearInterval(this.timers.type); text.textContent = lines[at].text;
      const last = at === lines.length - 1; more.hidden = last && choices.length > 0;
      if (last && choices.length) options.replaceChildren(...choices.map((c, i) => { const b = this.button(c.cost ? [c.label, el('span', 'mh-price', icon('taler', 0.75), String(c.cost))] : c.label, `key${i ? ' quiet' : ''}`, c.run); b.disabled = !!c.cost && coins < c.cost; return b; }));
    };
    const line = () => {
      const l = lines[at], head = HEADS[HEAD_OF[l.who] ?? l.who]; typing = true; shown = 0;
      face.hidden = !head; if (head) face.style.setProperty('--img', `url(${head})`);
      name.textContent = NAMES[l.who] ?? ''; more.hidden = true;
      // The whole text is there from the start, so the box never jumps.
      const seen = el('span'), rest = el('span', 'mh-unsaid', l.text); text.replaceChildren(seen, rest);
      clearInterval(this.timers.type);
      this.timers.type = window.setInterval(() => { shown += 2; seen.textContent = l.text.slice(0, shown); rest.textContent = l.text.slice(shown); if (shown % 6 === 0 && l.who !== 'schild') this.act.sound('talk'); if (shown >= l.text.length) finish(); }, 33);
    };
    const go = () => { if (typing) { finish(); return; } if (at < lines.length - 1) { at++; this.act.sound('tap'); line(); } else if (!choices.length) { this.close(); done(); } };
    this.show(layer); this.next = go;
    layer.onclick = (e) => { if (!(e.target as HTMLElement).closest('button')) go(); };
    line();
  }

  gift(g: Gift, s: State, done: () => void) {
    const key = g.startsWith('taler') ? 'taler' : g, info = GIFTS[key], extra = g === 'herzblatt' ? (s.leaves === 0 ? 'Das war das vierte. Ein neues Herz!' : `Du hast jetzt ${s.leaves} von 4.`) : '';
    const card = el('div', 'mh-gift', icon((key === 'herz' ? 'herz' : key) as Icon, 2), el('div', '', el('b', '', info.name), el('p', '', extra || info.text)), el('i', 'mh-more')), layer = el('div', 'mh-talk', card);
    this.show(layer);
    const born = performance.now(), go = () => { if (performance.now() - born < 450) return; this.act.sound('tap'); this.close(); done(); };
    this.next = go; layer.onclick = go;
  }

  /* ------------------------------------------------ bag */
  bag(s: State, map: HTMLCanvasElement, where: string, draw: () => void, done: () => void, swap: () => void) {
    const g = goal(s), items = el('div', 'mh-things');
    const add = (i: Icon, name: string, text: string) => { const b = this.button([icon(i, 1)], 'mh-thing', () => { note.replaceChildren(el('b', '', name), ` ${text}`); }); b.ariaLabel = name; items.append(b); };
    const note = el('p', 'mh-note', el('b', '', 'Als Nächstes: '), g.text);
    if (s.items.nadel) add('nadel', ['', 'Grasnadel.', 'Geschliffene Nadel.', 'Sternenstahl.'][s.needle], s.spin ? 'Halten und loslassen gibt einen Wirbel.' : 'Hilft gegen Büsche und schlechte Laune.');
    for (const id of ITEM_ORDER) if (s.items[id]) add(id, `${ITEM_NAMES[id]}.`, GIFTS[id].text);
    if (s.flags.kreisel && !s.flags.kreiselzurueck) add('kreisel', 'Bunter Kreisel.', GIFTS.kreisel.text);
    if (s.flags.hut && !s.flags.hutzurueck) add('hut', 'Nasser Hut.', GIFTS.hut.text);
    const sheet = el('div', 'mh-panel', el('header', '', el('h2', '', where)), el('div', 'mh-map', map), note, items,
      el('div', 'mh-facts', el('span', '', icon('herzblatt', 0.8), `${s.leaves}/4`), el('span', '', icon('moos', 0.8), `${s.moos}/${MOOS_ALL}`), el('span', '', icon('taler', 0.8), String(s.coins)), el('span', '', icon('honig', 0.8), String(s.honey))),
      el('div', 'mh-row', this.button('Knöpfe links/rechts', 'mh-link', swap)));
    this.show(sheet); sheet.append(this.back(() => { this.close(); done(); }));
    this.redraw = draw; draw();
  }

  travel(holes: { name: string; here: boolean; run: () => void }[], done: () => void) {
    const sheet = el('div', 'mh-panel', el('header', '', el('h2', '', 'Wohin rutschen?')), el('div', 'mh-list', ...holes.map((h) => { const b = this.button([icon('loch', 1), el('span', '', h.name), h.here && el('small', '', 'Hier bist du')], 'mh-card', h.run); b.disabled = h.here; return b; })));
    this.show(sheet); sheet.append(this.back(() => { this.close(); done(); }));
  }

  shop(s: State, buy: (g: Good) => void, done: () => void) {
    const list = el('div', 'mh-list'), purse = el('span', 'mh-price');
    const draw = () => {
      purse.replaceChildren(icon('taler', 0.9), String(s.coins));
      list.replaceChildren(...GOODS.map((g) => {
        const sold = g.sold(s), b = this.button([icon(g.icon, 1.2), el('span', '', el('b', '', g.name), el('small', '', g.text)), sold ? el('em', '', sold) : el('span', 'mh-price', icon('taler', 0.75), String(g.cost))], 'mh-card', () => { if (s.coins < g.cost) { this.act.sound('nope'); this.haptic('bump'); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); return; } this.act.sound('buy'); buy(g); draw(); }, null);
        b.disabled = !!sold; if (!sold && s.coins < g.cost) b.classList.add('poor');
        return b;
      }));
    };
    draw();
    const sheet = el('div', 'mh-panel', el('header', '', el('h2', '', 'Schnecks Laden'), purse), list);
    this.show(sheet); sheet.append(this.back(() => { this.close(); done(); }));
  }

  nap(text: string, done: () => void) { const b = this.button('Aufwachen', 'key', () => { this.close(); done(); }); this.show(el('div', 'mh-nap', el('h2', '', 'Kurz weggenickt'), el('p', '', text), b)); this.next = () => b.click(); }

  credits(s: State, leaves: number, done: () => void) {
    const fact = (k: string, v: string) => el('div', '', el('dt', '', k), el('dd', '', v));
    const b = this.button('Weiter durchs Tal', 'key', () => { this.close(); done(); });
    this.show(el('div', 'mh-nap mh-end', el('h2', '', 'Das Moosherz schlägt'), el('dl', '', fact('Unterwegs', clock(s.seconds)), fact('Nickerchen', String(s.naps)), fact('Moosmännchen', `${s.moos}/${MOOS_ALL}`), fact('Herzen', `${s.max / 2}/11`)), el('p', '', s.moos < MOOS_ALL || leaves > 0 ? 'Im Tal gibt es noch einiges zu finden.' : 'Du hast wirklich alles gefunden. Oma ist sehr stolz.'), b));
  }
}
