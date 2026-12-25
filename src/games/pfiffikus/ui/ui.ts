import './ui.css';
import iconsUrl from '../art/icons.png?url';
import rot from '../art/kanne-rot.png?url';
import minze from '../art/kanne-minze.png?url';
import delft from '../art/kanne-delft.png?url';
import kupfer from '../art/kanne-kupfer.png?url';
import rose from '../art/kanne-rose.png?url';
import nacht from '../art/kanne-nacht.png?url';
import hummel from '../art/kanne-hummel.png?url';
import lok from '../art/kanne-lok.png?url';
import taube from '../art/kanne-taube.png?url';
import marmelade from '../art/kanne-marmelade.png?url';
import fest from '../art/kanne-fest.png?url';
import guss from '../art/kanne-guss.png?url';
import gold from '../art/kanne-gold.png?url';
import { BY_ID } from '../levels';
import { gastOf } from '../levels/gaeste';
import type { WorldId } from '../sim/level';
import { TEAS, type TeaId } from '../sim/teas';
import type { World } from '../sim/world';
import { BOSS_GOALS, FEAST, WORLDS, type Feast, type Progress, type Result } from '../progress';
import { ICONS, type Icon } from './icons';
import { EXTRAS, hearts, type Climb, type Extra } from '../sim/turm';
import { SKINS, STEAMS, type SkinId, type SteamId } from './skins';

const FACE: Record<SkinId, string> = { rot, minze, delft, kupfer, rose, nacht, hummel, lok, taube, guss, gold, marmelade, fest };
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
  /** Into the steam tower; `fresh` drops a climb that was left half way. */
  climb(fresh: boolean): void;
  choose(e: Extra): void;
  reroll(): void;
  /** Visits the long table. */
  table(): void;
  /** All bosses in a row; `fresh` drops a feast that was left half way. */
  feast(fresh: boolean): void;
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
        shut ? el('p', 'pf-why', shut) : el('div', 'pf-marks', ...[0, 1, 2].map((i) => icon(m.spoons.includes(i) ? 'loeffel' : 'loeffel-leer')), n === '5' ? null : icon(m.clock ? 'uhr' : 'uhr-leer'), gastOf(id) ? icon(p.data.guests.includes(id) ? 'gast' : 'gast-leer') : null, el('small', '', m.best ? clock(m.best) : `Ziel ${clock(def.par).slice(0, -2)}`))), turn(1, 'Nächstes Level', '›')),
      go,
      el('nav', 'pf-nav four', this.button([icon('hagebutte'), 'Teeregal'], 'pf-small', () => this.shelf(p, id)), this.button([icon('dampf'), 'Kannen'], 'pf-small', () => this.pots(p, id)),
        this.button([icon(p.turmOpen() ? 'turm' : 'schloss'), 'Turm'], `pf-small${p.turmOpen() ? '' : ' shut'}`, () => (p.turmOpen() ? this.turm(p, id) : this.toast('Der Turm öffnet, wenn der Toaster besiegt ist')), p.turmOpen() ? 'tap' : 'nope'),
        this.button([icon('gast'), 'Tisch'], 'pf-small', () => this.act.table())));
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
  private pots(p: Progress, id: string, scroll = 0) {
    const unit = { loeffel: 'Goldlöffel', uhr: 'Uhren', turm: 'Meter im Turm', torte: 'Sieg im Boss-Büfett', gast: 'Gäste am Tisch' }, d = p.data;
    const again = () => { this.haptic('bump'); this.pots(p, id, list.scrollTop); };
    const pots = SKINS.map((s) => {
      const { have, need } = p.toward(s.id), open = have >= need, b = el('button', `pf-pot${d.skin === s.id ? ' on' : ''}${open ? '' : ' shut'}`, kettle(s.id), el('strong', '', open ? s.name : '???'), open ? null : el('small', '', icon(s.need, 0.7), `${have}/${need}`));
      b.type = 'button'; b.setAttribute('aria-pressed', String(d.skin === s.id));
      b.onclick = () => { if (!open) { this.act.sound('nope'); this.toast(`Dafür brauchst du ${need} ${unit[s.need]}`); return; } d.skin = s.id; p.write(); this.act.sound('brew'); again(); };
      return b;
    });
    const steams = (Object.keys(STEAMS) as SteamId[]).map((t) => {
      const q = STEAMS[t], own = d.steams.includes(t), on = d.steam === t, b = el('button', `pf-steam${on ? ' on' : own ? ' own' : d.sugar >= q.price ? ' can' : ''}`, el('span', `pf-cloud ${q.shape}`, ...[0, 1, 2].map((i) => { const c = el('i'); c.style.background = q.colors.length ? q.colors[Math.floor((i * q.colors.length) / 3)] : '#fff'; return c; })), el('strong', '', q.name), el('small', '', ...(own ? [on ? 'Im Kessel' : 'Im Regal'] : [icon('zucker', 0.7), String(q.price)])));
      b.type = 'button'; b.setAttribute('aria-pressed', String(on));
      b.onclick = () => { const r = p.pickSteam(t); if (r === 'arm') { this.act.sound('nope'); this.toast(`Dir fehlen ${q.price - d.sugar} Zuckerstücke`); return; } this.act.sound(r === 'gekauft' ? 'buy' : 'brew'); again(); };
      return b;
    });
    const list = el('div', 'pf-list pf-grid', ...pots, el('h3', '', 'Dampf'), ...steams);
    this.panel('Kannen', 'Löffel, Uhren, Gäste und der Turm öffnen Kannen.', p, list, id);
    list.scrollTop = scroll;
  }

  private stat(name: Icon, big: string, small: string, cls = '') { return el('div', cls, icon(name), el('b', '', big), el('small', '', small)); }
  /** The door of the steam tower. */
  turm(p: Progress, id: string) {
    const t = p.turmDay(), c = t.climb, back = () => this.map(p, id), next = SKINS.filter((s) => s.need === 'turm' && !p.skinOpen(s.id))[0];
    const go = this.button(c ? `Weiter bei ${c.metres} m` : 'Losklettern', 'key', () => this.act.climb(false));
    const sheet = el('div', 'pf-sheet pf-tower', el('div', 'pf-badge', icon('turm', 3)), el('h2', '', 'Dampfturm'), el('p', 'pf-line', 'Von unten kocht das Frühstück hoch. Wie weit kommst du? Jeden Tag steht hier ein neuer Turm.'),
      el('div', 'pf-tally', this.stat('turm', `${t.today} m`, 'Heute'), this.stat('loeffel', `${t.best} m`, 'Rekord', t.best ? 'have' : '')),
      next ? el('p', 'pf-gift', icon('dampf', 0.8), `Neue Kanne ab ${next.much} m`) : null,
      el('div', 'pf-keys', go, this.button([icon(p.feastOpen() ? 'torte' : 'schloss'), 'Boss-Büfett'], `pf-small${p.feastOpen() ? '' : ' shut'}`, () => (p.feastOpen() ? this.feast(p, id) : this.toast('Das Büfett öffnet, wenn alle fünf Bosse besiegt sind')), p.feastOpen() ? 'tap' : 'nope'), el('div', 'pf-nav', c ? this.button('Von vorn', 'pf-small', () => this.act.climb(true)) : null, this.button('Zur Karte', 'pf-small', back, 'back'))));
    this.show(el('section', 'pf-over', sheet), sheet);
    this.onKey = (k) => { if (k === 'Escape') back(); if (k === 'Enter' || k === 'Space') go.click(); };
  }
  /** The door of the feast. */
  feast(p: Progress, id: string) {
    const t = p.data.torte, f = t.run, back = () => this.turm(p, id);
    const go = this.button(f ? `Weiter beim ${f.stage + 1}. Gang` : 'Guten Appetit!', 'key', () => this.act.feast(false));
    const sheet = el('div', 'pf-sheet pf-tower', el('div', 'pf-badge', icon('torte', 3)), el('h2', '', 'Boss-Büfett'), el('p', 'pf-line', 'Alle fünf Bosse hintereinander, mit einem einzigen Satz Herzen. Nach jedem Gang gibt es eins zurück.'),
      el('div', 'pf-tally', this.stat('uhr', t.best ? clock(t.best) : '–', 'Bestzeit', t.best ? 'have' : ''), this.stat('torte', String(t.wins), t.wins === 1 ? 'Sieg' : 'Siege')),
      p.skinOpen('gold') ? null : el('p', 'pf-gift', icon('dampf', 0.8), 'Der Preis: die Goldkanne'),
      el('div', 'pf-keys', go, el('div', 'pf-nav', f ? this.button('Von vorn', 'pf-small', () => this.act.feast(true)) : null, this.button('Zurück', 'pf-small', back, 'back'))));
    this.show(el('section', 'pf-over', sheet), sheet);
    this.onKey = (k) => { if (k === 'Escape') back(); if (k === 'Enter' || k === 'Space') go.click(); };
  }
  private feastEnd(p: Progress, head: string, line: string, tally: HTMLElement[], news: string[]) {
    const born = performance.now(), guard = (f: () => void) => () => { if (performance.now() - born > 600) f(); };
    const go = this.button('Noch einmal', 'key', guard(() => this.act.feast(true)));
    const sheet = el('div', 'pf-sheet', kettle(p.data.skin), el('small', '', 'Boss-Büfett'), el('h2', '', head), el('p', 'pf-line', line), el('div', 'pf-tally', ...tally), ...news.map((n) => el('p', 'pf-news', n)), el('div', 'pf-keys', go, el('div', 'pf-nav', this.button('Zur Karte', 'pf-small', guard(() => this.act.map())))));
    this.show(el('section', 'pf-over', sheet), sheet);
    this.onKey = (k) => { if (k === 'Enter' || k === 'Space') go.click(); };
  }
  feasted(p: Progress, f: Feast, r: { record: boolean; news: string[] }) {
    this.feastEnd(p, 'Alles verputzt!', f.hits ? `Fünf Bosse, ${f.hits} Treffer kassiert` : 'Fünf Bosse und kein einziger Kratzer!', [this.stat('uhr', clock(f.time), 'Deine Zeit', r.record ? 'have' : ''), this.stat('loeffel', clock(p.data.torte.best), r.record ? 'Neuer Rekord!' : 'Rekord')], r.news);
  }
  burnt(p: Progress, stage: number, at: string, time: number) {
    this.feastEnd(p, `${stage} von ${FEAST.length} Gängen`, `${BY_ID[at].name.split(',')[0]} war zu stark. Beim nächsten Mal!`, [this.stat('uhr', clock(time), 'Deine Zeit'), this.stat('torte', p.data.torte.best ? clock(p.data.torte.best) : '–', 'Bestzeit')], []);
  }

  /** Between two stages: one of three ingredients. */
  brew(p: Progress, c: Climb, price: number) {
    const born = performance.now(), most = hearts(c, p.data.easy);
    const pick = (c.offer ?? []).map((e) => { const x = EXTRAS[e], have = c.extras.filter((q) => q === e).length, b = el('button', 'pf-row own', icon(e, 1.5), el('span', 'pf-text', el('strong', '', x.name), el('small', '', x.text)), have ? el('em', '', `×${have}`) : null); b.type = 'button'; b.onclick = () => { if (performance.now() - born < 350) return; this.act.sound('brew'); this.haptic('bump'); this.act.choose(e); }; return b; });
    const roll = this.button([`Andere Zutaten`, icon('zucker', 0.8), String(price)], `pf-small pf-roll${p.data.sugar + c.sugar >= price ? '' : ' shut'}`, () => this.act.reroll(), null);
    const sheet = el('div', 'pf-sheet pf-brew', kettle(p.data.skin), el('small', '', `Etappe ${c.stage} geschafft`), el('h2', '', `${c.metres} Meter`),
      el('div', 'pf-hearts', ...Array.from({ length: most }, (_, i) => { const h = icon('herz', 0.8); if (i >= c.hp) h.classList.add('off'); return h; })),
      el('p', 'pf-line', 'Was kommt in den Tee?'), ...pick, roll);
    this.show(el('section', 'pf-over', sheet), sheet);
  }
  fallen(p: Progress, metres: number, sugar: number, r: { record: boolean; day: boolean; news: string[] }) {
    const born = performance.now(), guard = (f: () => void) => () => { if (performance.now() - born > 600) f(); }, t = p.data.turm;
    const go = this.button('Noch einmal', 'key', guard(() => this.act.climb(true)));
    const sheet = el('div', 'pf-sheet', kettle(p.data.skin), el('small', '', 'Dampfturm'), el('h2', '', `${metres} Meter`), el('p', 'pf-line', r.record ? 'So hoch warst du noch nie!' : r.day ? 'Dein bester Aufstieg heute!' : metres > t.best * 0.8 ? 'Ganz knapp am Rekord!' : 'Der Tee ist übergekocht'),
      el('div', 'pf-tally', this.stat('loeffel', `${t.best} m`, r.record ? 'Neuer Rekord!' : 'Rekord', r.record ? 'have' : ''), this.stat('zucker', `+${sugar}`, `${p.data.sugar} im Vorrat`)),
      ...r.news.map((n) => el('p', 'pf-news', n)), el('div', 'pf-keys', go, el('div', 'pf-nav', this.button('Zur Karte', 'pf-small', guard(() => this.act.map())))));
    this.show(el('section', 'pf-over', sheet), sheet);
    this.onKey = (k) => { if (k === 'Enter' || k === 'Space') go.click(); };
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
