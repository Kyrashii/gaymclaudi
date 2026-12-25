import './ui.css';
import iconsUrl from '../art/icons.png?url';
import moonsUrl from '../art/monde.png?url';
import sunUrl from '../art/sonne.png?url';
import hatsUrl from '../art/garderobe.png?url';
import homeUrl from '../art/zuhause.png?url';
import { HATS, type Hat } from '../hats';
import { CLOVER, HOME, PAR, TO_OPEN, TO_SISTER, type Progress } from '../progress';
import shelfUrl from '../art/moebel.png?url';
import bricksUrl from '../art/bausteine.png?url';
import mamaUrl from '../art/mama-bild.png?url';
import islesUrl from '../art/inseln.png?url';
import puffsUrl from '../art/wolken.png?url';
import { ITEMS, type Item } from '../garden';
import { LETTERS } from '../letters';
import { BRICKS } from './bricks';
import { BH, BW, decode } from '../workshop';
import { LOOKS } from '../view/worlds';
import { FIRST, dateOf, dayName, monthName, today, weekday } from '../levels/daily';
import { MAIN, OWN, PER_WORLD, SISTER, WORLDS, type LevelRef } from '../levels/index';
import { ICONS, type Icon } from './icons';

type Kid = Node | string | null | false | undefined;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]): HTMLElementTagNameMap[K] { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter((k): k is Node | string => !!k)); return e; }
const icon = (name: Icon, size = 1) => { const i = el('i', 'mk-icon'); i.style.setProperty('--i', String(ICONS.indexOf(name))); i.style.setProperty('--z', String(size)); return i; };
const moon = (n: number, size = 40) => { const m = el('i', 'mk-moon'); m.style.setProperty('--i', String(n)); m.style.setProperty('--s', `${size}px`); return m; };
/** The calf with hat number i, or bare for -1. */
const dressed = (i: number, size = 84) => { const e = el('i', 'mk-hat'); e.style.setProperty('--i', String(i + 1)); e.style.setProperty('--s', `${size}px`); return e; };
const strip = (cls: string, i: number, n: number) => { const e = el('i', cls); e.style.backgroundPositionX = `${(i / (n - 1)) * 100}%`; e.style.backgroundSize = `${n * 100}% 100%`; return e; };
/** One world as a floating island. */
const isle = (w: number, size = 156) => { const e = strip('mk-isle', w, WORLDS.length); e.style.setProperty('--s', `${size}px`); return e; };
/** The way up, in worlds from the meadow to the moon. Flocke's world lies beside it. x in per cent of the width, y in steps. */
const WAY: [world: number, x: number, y: number][] = [[0, 30, 0], [1, 69, 0.8], [2, 28, 1.65], [SISTER, 78, 2.25], [3, 34, 2.95], [4, 70, 3.75], [5, 29, 4.6], [6, 68, 5.45], [7, 31, 6.3], [8, 71, 7.1], [9, 33, 7.95]], STEP = 172;
const marks = (got: number) => el('span', 'mk-marks', ...([[HOME, 'mond'], [CLOVER, 'klee'], [PAR, 'stern']] as const).map(([bit, name]) => { const i = icon(name, 0.75); if (!(got & bit)) i.classList.add('off'); return i; }));

export interface Actions {
  sound(k: 'tap' | 'back'): void;
  play(r: LevelRef): void; home(): void; worlds(world?: number): void; calendar(): void; hats(): void; wear(h: Hat | null): void; garden(): void; furnish(id: string): void; workshop(): void; letter(world: number): void;
  build(slot: number): void; tryBoard(): void; share(): void; drop(slot: number): void; scenery(): void;
  turn(by: 1 | -1 | 0): void; undo(): void; restart(): void; hint(): void;
  /** Quarter turns the finger has dragged the sun, or null when it lets go. */
  drag(q: number | null): void;
}
export interface Result { now: number; fresh: number; all: number; turns: number; par: number; best: number; next: LevelRef | null; opened: number[]; moon: number; full: boolean; hat: (typeof HATS)[number] | null; clovers: number; streak: number; item: Item | null; own: boolean }

export class Ui {
  private screen: HTMLElement | null = null; private hudEl: HTMLElement | null = null;
  private dial: HTMLElement | null = null; private count: HTMLElement | null = null; private low: HTMLElement | null = null; private undoKey: HTMLButtonElement | null = null; private hintKey: HTMLButtonElement | null = null;
  private toastEl = el('p', 'mk-toast'); private toastTimer = 0;

  constructor(private root: HTMLElement, private act: Actions, private haptic: (k: 'tick') => void) {
    for (const [k, v] of [['--icons', iconsUrl], ['--moons', moonsUrl], ['--sun', sunUrl], ['--home', homeUrl], ['--hats', hatsUrl], ['--shelf', shelfUrl], ['--bricks', bricksUrl], ['--mama', mamaUrl], ['--isles', islesUrl], ['--puffs', puffsUrl]]) root.style.setProperty(k, `url(${v})`);
    root.style.setProperty('--icon-count', String(ICONS.length)); root.style.setProperty('--hat-count', String(HATS.length + 1));
    this.toastEl.setAttribute('role', 'status'); root.append(this.toastEl);
  }
  private show(e: HTMLElement | null) { this.screen?.remove(); this.screen = e; if (e) this.root.append(e); }
  close() { this.show(null); }
  /** Light texts over a dark sky. */
  night(on: boolean) { this.root.classList.toggle('mk-night', on); }
  private button(kids: Kid | Kid[], cls: string, run: () => void, sound: 'tap' | 'back' | null = 'tap', label?: string) {
    const b = el('button', cls, ...(Array.isArray(kids) ? kids : [kids])); b.type = 'button'; if (label) b.setAttribute('aria-label', label);
    b.onclick = () => { if (sound) this.act.sound(sound); this.haptic('tick'); run(); };
    return b;
  }

  title(p: Progress) {
    this.hud(null);
    const at = p.onward(), fresh = !p.marks(), day = today(), some = (name: Icon, text: string, run: () => void, news: boolean) => { const b = this.button([icon(name), text], 'mk-tab', run); if (news) b.append(el('i', 'mk-new')); return b; }, back = el('a', 'mk-back', 'Setzkasten'); back.href = '/';
    this.show(el('div', 'mk-title', el('header', '', back, el('span', 'mk-sum', icon('mond'), `${p.marks()}/${WORLDS.length * PER_WORLD * 3}`)),
      el('h2', 'mk-logo', ...[...'Mondkalb'].map((c, i) => { const s = el('span', '', c); s.style.setProperty('--d', String(i)); return s; })), el('p', 'mk-claim', 'Dreh die Sonne, bleib im Schatten'), el('div', 'mk-gap'),
      el('div', 'mk-bottom', el('div', 'mk-phase', moon(p.moon(), 60), el('p', '', p.moon() === MAIN ? 'Der Mond ist voll. Willkommen daheim!' : fresh ? 'Es ist vom Mond gefallen und will nach Hause.' : `${p.moon()} von ${MAIN} Welten ganz gelöst`)),
        this.button(fresh ? 'Los geht’s' : `Weiter: ${at.world + 1}-${at.n + 1}`, 'key', () => this.act.play(at)), el('div', 'mk-tabs', some('karte', 'Karte', () => this.act.worlds(), false), some('tag', 'Tagesrätsel', () => this.act.calendar(), !fresh && !(p.got({ world: -1, n: day }) & HOME)), some('garten', 'Mondgarten', () => this.act.garden(), p.items() > p.data.itemsSeen || p.hats() > p.data.hatsSeen), some('bauen', 'Werkstatt', () => this.act.workshop(), false)))));
  }

  /** All worlds as islands in the sky, from the meadow at the bottom up to the moon. */
  map(p: Progress) {
    this.hud(null);
    const at = p.data.at.world, high = STEP * 10.75, y = (n: number) => high - 150 - n * STEP, sky = el('div', 'mk-sky'), full = p.moon();
    sky.style.height = `${high}px`;
    const line = (a: number, b: number) => { const [, x0, y0] = WAY[a], [, x1, y1] = WAY[b], open = p.open(WAY[b][0]), dots = el('i', `mk-trail${open ? '' : ' shut'}`), n = 9; dots.append(...Array.from({ length: n }, (_, i) => { const t = (i + 1.7) / (n + 2.4), d = el('b'); d.style.left = `${x0 + (x1 - x0) * t}%`; d.style.top = `${y(y0) + (y(y1) - y(y0)) * t + Math.sin(t * Math.PI) * 16}px`; return d; })); return dots; };
    const main = WAY.flatMap(([w], i) => (w === SISTER ? [] : [i])), side = WAY.findIndex(([w]) => w === SISTER);
    sky.append(...Array.from({ length: 13 }, (_, i) => { const c = el('i', `mk-puff${i % 2 ? ' b' : ''}`); c.style.left = `${(i * 41) % 104 - 12}%`; c.style.top = `${240 + i * 113}px`; c.style.setProperty('--t', `${18 + (i % 5) * 5}s`); return c; }), ...main.slice(1).map((b, i) => line(main[i], b)), line(side - 1, side));
    const top = this.button([moon(full, 132), el('strong', '', full === MAIN ? 'Zu Hause' : 'Mamas Mond'), el('span', '', full === MAIN ? 'Zum Mondgarten' : `${full} von ${MAIN} Welten ganz gelöst`)], 'mk-luna', () => this.act.garden()); sky.append(top);
    WAY.forEach(([w, x, up], i) => {
      const open = p.open(w), left = w === SISTER ? TO_SISTER - p.solved() : TO_OPEN - p.homes(w - 1), fresh = open && !(p.data.letters & (1 << w)) && w > 0;
      const b = this.button([isle(w), at === w ? dressed(p.data.hat ? HATS.findIndex((h) => h.id === p.data.hat) : -1, 70) : null, el('span', 'mk-sign-post', el('strong', '', WORLDS[w].name), open ? el('span', 'mk-sum', icon(p.homes(w) === PER_WORLD ? 'mond' : 'stern', 0.75), `${p.marks(w)}/${PER_WORLD * 3}`) : el('span', 'mk-sum', icon('schloss', 0.75), w !== SISTER && !p.open(w - 1) ? 'noch weit weg' : `noch ${left} Rätsel`)), fresh ? el('em', '', 'Neu!') : null], `mk-stop w${w}${open ? '' : ' shut'}${at === w ? ' here' : ''}`, () => this.act.worlds(w), 'tap', WORLDS[w].name);
      b.disabled = !open; b.style.left = `${x}%`; b.style.top = `${y(up)}px`; b.style.setProperty('--d', `${-i * 0.7}s`); sky.append(b);
    });
    const roll = el('div', 'mk-roll', sky);
    this.show(el('div', 'mk-map', roll, el('header', '', this.button('‹', 'mk-key small mk-flip', () => this.act.home(), 'back', 'Zurück'), el('span', 'mk-sum', icon('mond', 0.75), `${p.marks()}/${WORLDS.length * PER_WORLD * 3}`))));
    const spot = WAY.find(([w]) => w === at)!; roll.scrollTop = y(spot[2]) - roll.clientHeight * 0.55;
  }

  /** The twelve levels of a world. */
  world(p: Progress, i: number) {
    this.hud(null);
    const w = WORLDS[i], home = p.homes(i), next = i + 1 < WORLDS.length && i + 1 !== SISTER && !p.open(i + 1) ? WORLDS[i + 1].name : null;
    const grid = el('div', 'mk-grid', ...w.levels.map((l, n) => { const r = { world: i, n }, can = p.playable(r), b = this.button([el('strong', '', String(n + 1)), can ? marks(p.got(r)) : icon('schloss', 0.75)], `mk-cell${p.got(r) & HOME ? ' done' : ''}${p.data.at.world === i && p.data.at.n === n ? ' here' : ''}`, () => this.act.play(r), 'tap', `${n + 1}: ${l.name}`); b.disabled = !can; return b; }));
    const panel = el('div', `mk-panel mk-in w${i}`, el('header', '', el('h2', '', w.name), el('span', 'mk-sum', p.data.letters & (1 << i) ? this.button(icon('brief'), 'mk-key small', () => this.act.letter(i), 'tap', `Mamas Brief: ${w.name}`) : null, `${p.marks(i)}/${PER_WORLD * 3}`)),
      el('div', 'mk-list', el('div', 'mk-view', isle(i, 208), el('p', '', w.idea)), grid, el('p', 'mk-note', home === PER_WORLD ? (p.marks(i) === PER_WORLD * 3 ? 'Alles gefunden, schöner geht es nicht.' : 'Alle daheim. Klee und Sterne warten noch.') : next ? `Noch ${TO_OPEN - home} Rätsel, dann geht es weiter: ${next}` : `${home} von ${PER_WORLD} Rätseln gelöst`)),
      this.button('Zur Karte', 'key quiet', () => this.act.worlds(), 'back'));
    panel.style.setProperty('--sky-a', LOOKS[i].sky[0]); panel.style.setProperty('--sky-b', LOOKS[i].sky[1]); this.show(panel);
  }

  /** One month of puzzles; past days stay open. */
  calendar(p: Progress, now: number, day: number) {
    this.hud(null);
    const d = dateOf(day), y = d.getUTCFullYear(), m = d.getUTCMonth(), first = Math.floor(Date.UTC(y, m, 1) / 864e5), end = Math.floor(Date.UTC(y, m + 1, 1) / 864e5), streak = p.streak(now), grid = el('div', 'mk-days', ...['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((t) => el('span', '', t)));
    for (let n = first; n < end; n++) {
      const got = p.got({ world: -1, n }), b = this.button([el('strong', '', String(n - first + 1)), got ? marks(got) : null], `mk-day${got & HOME ? ' done' : ''}${n === now ? ' here' : ''}`, () => this.act.play({ world: -1, n }), 'tap', dayName(n));
      b.disabled = n > now || n < FIRST; if (n === first) b.style.gridColumnStart = String(weekday(n) + 1); grid.append(b);
    }
    const flip = (sign: string, label: string, to: number, can: boolean) => { const b = this.button(sign, 'mk-key small mk-flip', () => this.calendar(p, now, to), 'tap', label); b.disabled = !can; return b; }, solved = !!(p.got({ world: -1, n: now }) & HOME);
    this.show(el('div', 'mk-panel', el('header', '', el('h2', '', 'Tagesrätsel'), streak ? el('span', 'mk-sum', icon('stern'), streak === 1 ? '1 Tag in Folge' : `${streak} Tage in Folge`) : null),
      el('div', 'mk-list', el('section', 'mk-world', el('div', 'mk-month', flip('‹', 'Monat davor', first - 1, first > FIRST), el('h3', '', `${monthName(m)} ${y}`), flip('›', 'Monat danach', end, end <= now)), grid), el('p', 'mk-note', 'Montags leicht, sonntags knifflig. Verpasste Tage kannst du nachholen, und jeder Mondklee zählt für die Hüte.')),
      this.button(solved ? 'Heute nochmal' : `Heute: ${dayName(now)}`, 'key', () => this.act.play({ world: -1, n: now })), this.button('Zurück', 'key quiet', () => this.act.home(), 'back')));
    grid.querySelector('.here')?.scrollIntoView({ block: 'nearest' });
  }

  /** Mama's letter for a world, over whatever is on screen. */
  letter(world: number, then: (() => void) | null) {
    const card = el('div', 'mk-letter', el('div', 'mk-paper', el('i', 'mk-mama'), el('p', '', LETTERS[world]), el('p', 'mk-sign', 'Deine Mama'), this.button(then ? 'Los!' : 'Zurück', 'key', () => { card.remove(); then?.(); })));
    this.root.append(card);
  }

  /* ---- the moon garden */
  garden(p: Progress) {
    const top = el('div', 'mk-top', this.button('‹', 'mk-key small mk-flip', () => this.act.home(), 'back', 'Zurück'), el('div', '', el('strong', '', 'Mondgarten'), el('span', 'mk-count', icon('stern', 0.75), ` ${p.stars()}`)), this.button([icon('hut'), 'Hüte'], 'mk-hatkey', () => this.act.hats()));
    if (p.hats() > p.data.hatsSeen) top.lastElementChild!.append(el('i', 'mk-new'));
    this.hud(null); this.hudEl = el('div', 'mk-hud', top, el('div', 'mk-controls', el('p', 'mk-word'), el('div', 'mk-shelf'))); this.root.append(this.hudEl);
    this.shelf(p); p.data.itemsSeen = p.items(); p.write();
  }
  shelf(p: Progress) {
    const box = this.hudEl?.querySelector('.mk-shelf'), have = p.stars(), next = ITEMS.find((i) => i.at > have); if (!box) return;
    this.hudEl!.querySelector('.mk-word')!.textContent = have < ITEMS[0].at ? 'Löse Rätsel sparsam. Jeder Stern bringt dich zu neuen Möbeln.' : !Object.keys(p.data.garden).length ? 'Tipp ein Möbelstück an, dann schieb es, wohin du magst.' : next ? `Noch ${next.at - have} ${next.at - have === 1 ? 'Stern' : 'Sterne'} bis zum nächsten Stück` : 'Alles da. Ein richtiges Zuhause!';
    const at = box.scrollLeft; box.replaceChildren(...ITEMS.map((it, i) => {
      const can = it.at <= have, on = p.data.garden[it.id] !== undefined, b = this.button([strip('mk-piece', i, ITEMS.length), can ? el('span', '', it.name) : el('span', 'mk-sum', icon('stern', 0.75), String(it.at))], `mk-ware${on ? ' on' : ''}${can ? '' : ' shut'}`, () => this.act.furnish(it.id), null, can ? it.name : `Ab ${it.at} Sternen`);
      b.disabled = !can; if (can && i >= p.data.itemsSeen) b.append(el('i', 'mk-new')); return b;
    })); box.scrollLeft = at;
  }

  /* ---- the workshop */
  brick = '2';
  workshop(boards: string[]) {
    this.hud(null);
    const list = el('div', 'mk-list', el('p', 'mk-note', boards.length ? 'Tipp ein Rätsel an, um weiterzubauen.' : 'Bau deine eigenen Rätsel und verschick sie an Freunde. Ein Link reicht.'), el('div', 'mk-boards', ...boards.map((code, i) => {
      const b = this.button(this.preview(code), 'mk-board', () => this.act.build(i), 'tap', `Rätsel ${i + 1}`), del = this.button('×', 'mk-del', () => { if (del.classList.contains('sure')) this.act.drop(i); else { del.classList.add('sure'); del.textContent = 'Weg?'; setTimeout(() => { del.classList.remove('sure'); del.textContent = '×'; }, 2500); } }, 'back', `Rätsel ${i + 1} löschen`);
      return el('div', 'mk-slot', b, del);
    })));
    const add = this.button('Neues Rätsel', 'key', () => this.act.build(-1)); add.disabled = boards.length >= 24;
    this.show(el('div', 'mk-panel', el('header', '', el('h2', '', 'Werkstatt')), list, add, this.button('Zurück', 'key quiet', () => this.act.home(), 'back')));
  }
  /** A tiny map of a board. */
  private preview(code: string) {
    const cv = document.createElement('canvas'), b = decode(code), g = cv.getContext('2d')!; cv.width = BW * 6; cv.height = BH * 6; if (!b) return cv;
    const look = LOOKS[b.look], tint: Record<string, string> = { '~': look.water[0], '=': '#6a6296', s: '#e9a94c', m: '#8d86c9', h: '#3f63a8', x: '#7a6aa8' }, dot: Record<string, string> = { '@': '#ffffff', x: '#d8f3ff', '*': '#4fcf86', 1: '#5e8f6a', 2: '#4a7a70', 3: '#355c66', a: '#a86a42', b: '#a9b6dc', f: '#ffc83d', o: '#3f8f45', c: '#e08f4c', Z: '#74aee6', N: '#74aee6' };
    b.cells.forEach((ch, c) => { const x = (c % BW) * 6, y = Math.floor(c / BW) * 6; if (ch === ' ') return; g.fillStyle = tint[ch] ?? look.ground[((c % BW) + Math.floor(c / BW)) % 2]; g.fillRect(x, y, 6, 6); if (dot[ch]) { g.fillStyle = dot[ch]; const z = ch === '1' || ch === 'x' ? 1 : 0; g.fillRect(x + 1 + z, y + 1 + z, 4 - z, 4 - z); } });
    return cv;
  }
  build() {
    const word = el('span', 'mk-count'), palette = el('div', 'mk-shelf mk-bricks'), pick = () => palette.querySelectorAll('button').forEach((b, i) => { b.classList.toggle('on', BRICKS[i].ch === this.brick); });
    palette.append(...BRICKS.map((b, i) => this.button([strip('mk-brick', i, BRICKS.length), el('span', '', b.name)], 'mk-ware', () => { this.brick = b.ch; pick(); }))); pick();
    this.hud(null);
    this.hudEl = el('div', 'mk-hud', el('div', 'mk-top', this.button('‹', 'mk-key small mk-flip', () => this.act.workshop(), 'back', 'Zur Werkstatt'), el('div', '', el('strong', '', 'Werkstatt'), word)),
      el('div', 'mk-controls', palette, el('div', 'mk-row', this.button(icon('links', 1.25), 'mk-key', () => this.act.turn(-1), 'tap', 'Sonne gegen den Uhrzeiger'), this.button(icon('rechts', 1.25), 'mk-key', () => this.act.turn(1), 'tap', 'Sonne im Uhrzeiger'), this.button(icon('karte'), 'mk-key', () => this.act.scenery(), 'tap', 'Andere Landschaft'), this.button('Spielen', 'key mk-try', () => this.act.tryBoard()), this.button(icon('teilen'), 'key mk-send', () => this.act.share(), 'tap', 'Teilen'))));
    this.root.append(this.hudEl);
  }
  verdict(v: 'wait' | 'ok' | 'stuck' | 'bright' | 'hole', par = 0) {
    const w = this.hudEl?.querySelector('.mk-count'); if (!w) return;
    if (v !== 'wait') w.textContent = { ok: par ? `Lösbar, ${par}× Sonne` : 'Lösbar ohne Drehen', stuck: 'Noch kein Weg nach Hause', bright: 'Das Kalb steht in der Sonne', hole: 'Es fehlt das zweite Mondloch' }[v];
    this.hudEl!.querySelectorAll<HTMLButtonElement>('.mk-try, .mk-send').forEach((b) => (b.disabled = v !== 'ok' && v !== 'wait'));
  }

  hats(p: Progress) {
    this.hud(null);
    const have = p.clovers(), list = el('div', 'mk-hats'), next = HATS.find((h) => h.at > have);
    p.data.hatsSeen = p.hats(); p.write();
    const fill = () => list.replaceChildren(...[null, ...HATS].map((h, i) => {
      const can = !h || h.at <= have, b = this.button([dressed(i - 1), el('strong', '', h ? (can ? h.name : '???') : 'Ohne Hut'), can ? null : el('span', 'mk-sum', icon('klee', 0.75), `${h!.at}`)], `mk-wear${(h?.id ?? null) === p.data.hat ? ' on' : ''}${can ? '' : ' shut'}`, () => { this.act.wear(h?.id ?? null); fill(); }, null);
      b.disabled = !can; b.setAttribute('aria-pressed', String((h?.id ?? null) === p.data.hat)); return b;
    }));
    fill();
    this.show(el('div', 'mk-panel', el('header', '', el('h2', '', 'Hüte'), el('span', 'mk-sum', icon('klee'), String(have))), el('div', 'mk-list', el('p', 'mk-note', next ? `Noch ${next.at - have} Mondklee bis zum nächsten Hut.` : 'Alle Hüte gefunden. Was für ein schickes Kalb!'), list), this.button('Zurück', 'key quiet', () => this.act.garden(), 'back')));
  }

  /** Builds the controls of a level, or takes them away. */
  hud(o: { ref: LevelRef; name: string; par: number; dusk: boolean; tip?: string } | null) {
    this.hudEl?.remove(); this.hudEl = null; this.toastEl.classList.remove('on');
    if (!o) return;
    const dial = this.dial = el('div', 'mk-dial', el('i', 'mk-ring'), el('i', 'mk-orbit', el('i', 'mk-sun'))); dial.setAttribute('role', 'slider'); dial.setAttribute('aria-label', 'Sonne drehen'); dial.setAttribute('aria-valuetext', '');
    this.wireDial(dial);
    this.count = el('span', 'mk-count');
    this.undoKey = this.button(icon('zurueck'), 'mk-key', () => { if (!this.rewound) this.act.undo(); this.rewound = false; }, null, 'Einen Zug zurück'); this.wireRewind(this.undoKey); this.hintKey = this.button(icon('tipp'), 'mk-key', () => this.act.hint(), null, 'Tipp');
    this.low = o.dusk ? this.button([icon('tief'), el('span', '', 'Sonne senken')], 'mk-low', () => this.act.turn(0), null) : null;
    this.hudEl = el('div', 'mk-hud', el('div', 'mk-top', this.button(icon('karte'), 'mk-key small', () => o.ref.world === OWN ? this.act.workshop() : o.ref.world < 0 ? this.act.calendar() : this.act.worlds(o.ref.world), 'back', o.ref.world === OWN ? 'Zur Werkstatt' : o.ref.world < 0 ? 'Zum Kalender' : 'Zur Welt'), el('div', '', el('strong', '', o.ref.world < 0 ? o.name : `${o.ref.world + 1}-${o.ref.n + 1} ${o.name}`), this.count)), o.tip ? el('p', 'mk-tip', o.tip) : null,
      el('div', 'mk-controls', this.low, el('div', 'mk-row', this.undoKey, this.button(icon('links', 1.25), 'mk-key turn', () => this.act.turn(-1), null, 'Sonne gegen den Uhrzeiger'), dial, this.button(icon('rechts', 1.25), 'mk-key turn', () => this.act.turn(1), null, 'Sonne im Uhrzeiger'), this.hintKey)));
    this.root.append(this.hudEl);
  }
  /** Free space for the board in CSS pixels, relative to the canvas. */
  area() {
    const s = this.root.getBoundingClientRect(), top = this.hudEl?.querySelector('.mk-tip') ?? this.hudEl?.querySelector('.mk-top'), low = this.hudEl?.querySelector('.mk-controls');
    if (!top || !low) return s.width > s.height && s.height < 620 ? { x: 0, y: s.height * 0.3, w: s.width * 0.62, h: s.height * 0.62 } : { x: 0, y: s.height * 0.25, w: s.width, h: s.height * 0.4 };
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

  /** Holding undo rewinds move after move. */
  private rewound = false;
  private wireRewind(b: HTMLButtonElement) {
    let timer = 0; const stop = () => clearTimeout(timer), again = () => { if (!b.isConnected || b.disabled) return; this.rewound = true; this.act.undo(); timer = window.setTimeout(again, 95); };
    b.addEventListener('pointerdown', () => { this.rewound = false; stop(); timer = window.setTimeout(again, 380); });
    for (const e of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(e, stop);
    b.oncontextmenu = (e) => e.preventDefault();
  }

  private wireDial(d: HTMLElement) {
    let last: number | null = null, sum = 0;
    const angle = (e: PointerEvent) => { const r = d.getBoundingClientRect(); return Math.atan2(e.clientX - r.left - r.width / 2, -(e.clientY - r.top - r.height / 2)) / (Math.PI / 2); };
    d.onpointerdown = (e) => { e.preventDefault(); d.setPointerCapture(e.pointerId); last = angle(e); sum = 0; d.classList.add('held'); };
    d.onpointermove = (e) => { if (last === null) return; const a = angle(e); let s = a - last; if (s > 2) s -= 4; if (s < -2) s += 4; sum += s; last = a; this.act.drag(sum); };
    d.onpointerup = d.onpointercancel = () => { if (last === null) return; last = null; d.classList.remove('held'); this.act.drag(null); };
  }
  toast(text: string, seconds = 2.2) { this.toastEl.textContent = text; this.toastEl.classList.add('on'); clearTimeout(this.toastTimer); this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove('on'), seconds * 1000); }

  done(r: Result, o: { again(): void; next(): void; leave(): void }) {
    const row = (bit: number, name: Icon, text: string) => { const e = el('div', `mk-mark${r.all & bit ? '' : ' off'}${r.fresh & bit ? ' fresh' : ''}`, icon(name, 1.5), el('span', '', text)); return e; };
    const best = r.turns <= r.par ? 'Sparsam' : `Sparsam: ${r.par}×`;
    this.hudEl?.classList.add('away');
    this.show(el('div', 'mk-done', el('div', 'mk-card', el('h2', '', r.now === 7 ? 'Perfekt!' : 'Zu Hause!'), el('div', 'mk-row3', row(HOME, 'mond', 'Daheim'), row(CLOVER, 'klee', 'Mondklee'), row(PAR, 'stern', best)),
      el('p', '', `Sonne ${r.turns}× bewegt, Bestwert ${r.best}×`), r.moon ? el('p', 'mk-news', moon(r.moon, 40), 'Der Mond nimmt zu!') : null, ...r.opened.map((w) => el('p', 'mk-news', isle(w, 62), `Neue Welt: ${WORLDS[w].name}`)), r.streak > 1 ? el('p', 'mk-news', icon('stern'), `${r.streak} Tage in Folge!`) : null, this.hatNews(r), r.item ? el('p', 'mk-news', strip('mk-piece', ITEMS.findIndex((i) => i.id === r.item!.id), ITEMS.length), `Neu im Mondgarten: ${r.item.name}`) : null,
      r.next ? this.button(['Weiter', icon('vor')], 'key', o.next) : this.button(r.own ? 'Zur Werkstatt' : r.streak ? 'Zum Kalender' : 'Zur Welt', 'key', o.leave), el('div', 'mk-two', this.button('Nochmal', 'mk-small', o.again), this.button('Karte', 'mk-small', () => this.act.worlds())))));
  }
  private hatNews(r: Result) {
    const { hat } = r, next = HATS.find((h) => h.at > r.clovers);
    if (hat) { const b = this.button([dressed(HATS.indexOf(hat), 56), el('span', '', `Neuer Hut: ${hat.name}`), el('b', '', 'Aufsetzen')], 'mk-news mk-gift', () => { this.act.wear(hat.id); b.disabled = true; b.lastChild!.textContent = 'Steht dir!'; }, null); return b; }
    return r.fresh & CLOVER && next ? el('p', 'mk-soon', icon('klee', 0.75), `Noch ${next.at - r.clovers} bis zum nächsten Hut`) : null;
  }
  ending(done: () => void) { this.hud(null); this.show(el('div', 'mk-ending', el('div', 'mk-home'), el('h2', '', 'Der Mond ist wieder voll'), el('p', '', 'Acht Welten, sechsundneunzig Schatten, und jetzt endlich wieder bei Mama. Sie wartet ab heute auch im Mondgarten auf dich.'), this.button('Gute Nacht', 'key', done))); }
}
