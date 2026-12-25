import { BOONS, CAPS, CUPS, HELPS } from '../data/laden';
import { FLOORS, LEVELS } from '../data/levels';
import { TREAT, TREATS, isTreat, type TreatId } from '../data/leckereien';
import { NAMES, type Line } from '../data/talk';
import type { Kind, LevelDef } from '../sim/level';
import { ALL, QUICK, UNSEEN, goal, isOpen, next, nightOpen, stars, today, total, type State } from '../state';
import { bommel, h, icon, pic, treat } from './bits';

export interface Result { def: LevelDef; stars: number; before: number; time: number; crumbs: number; seen: number; caught: number; left: number; items: string[]; record: boolean }
export interface Acts {
  sound(k: string, pitch?: number): void; tick(): void;
  play(def: LevelDef): void; night(day: boolean): void; nightOn(): void; boon(id: string): void; giveUp(): void;
  title(): void; home(): void; again(): void; buy(what: 'cap' | 'cup' | 'help', id: string): boolean; wear(what: 'cap' | 'cup' | 'help', id: string | null): void;
}
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const ROMAN = ['EG', '1.', '2.', '3.', '4.', 'Dach'];
const KIND: Record<Kind, string> = { katze: 'Kater Mikado', robo: 'Rudi, der Saugroboter', papagei: 'Der Admiral', dackel: 'Dackel Wurst', zwerg: 'Gartenzwerg', eule: 'Frau Uhl', geist: 'Huibert' };

export class Ui {
  readonly hud: HTMLElement; readonly spit: HTMLButtonElement; readonly cup: HTMLButtonElement; readonly leave: HTMLButtonElement;
  private box: HTMLElement; private toastEl: HTMLElement; private goods: HTMLElement; private watch: HTMLElement; private hearts: HTMLElement; private tipEl: HTMLElement;
  private toastT = 0; private shown = ''; onKey: ((k: string) => void) | null = null;

  constructor(private root: HTMLElement, private act: Acts, private s: () => State) {
    this.goods = h('div.nt-goods'); this.watch = h('span.nt-watch'); this.hearts = h('span.nt-hearts');
    this.spit = h('button.nt-act.nt-spit', { type: 'button', 'aria-label': 'Ausspucken oder fiepen, ziehen zum Zielen' }); this.cup = h('button.nt-act.nt-cup', { type: 'button', 'aria-label': 'Unter den Becher' }); this.leave = h('button.key.nt-leave', { type: 'button', hidden: true }, icon('haken', 22), 'Feierabend');
    this.tipEl = h('p.nt-tip', { role: 'status' });
    this.hud = h('div.nt-hud', { hidden: true }, h('div.nt-top', null, this.goods, h('div.nt-line', null, this.hearts, this.watch)), this.tipEl, this.leave, this.cup, this.spit);
    this.toastEl = h('p.nt-toast', { role: 'status' }); this.box = h('div.nt-box');
    root.append(this.hud, this.box, this.toastEl);
  }

  /* ------------------------------------------------------------ while playing */
  play(on: boolean) { this.hud.hidden = !on; if (on) this.close(); this.tip(''); this.shown = ''; }
  close() { this.box.replaceChildren(); this.box.className = 'nt-box'; this.onKey = null; }
  get height() { const p = this.box.querySelector<HTMLElement>('[data-below]'); return p ? p.offsetHeight : 0; }
  get above() { return this.box.querySelector<HTMLElement>('.nt-sky')?.offsetHeight ?? 60; }
  private tipT = 0;
  tip(text: string, time = 6, low = false) { if (text) { this.tipEl.classList.toggle('low', low); if (low) { this.toastT = 0; this.toastEl.classList.remove('on'); } } this.tipEl.textContent = text || this.tipEl.textContent; this.tipEl.classList.toggle('on', !!text); this.tipT = text ? time : 0; }
  toast(text: string, time = 2.4) { this.toastEl.textContent = text; this.toastEl.classList.add('on'); this.toastT = time; }
  frame(dt: number) { if (this.toastT > 0 && (this.toastT -= dt) <= 0) this.toastEl.classList.remove('on'); if (this.tipT > 0 && (this.tipT -= dt) <= 0) this.tipEl.classList.remove('on'); }
  /** Only touches the page when something changed. */
  state(o: { treats: { id: string; order: boolean; state: string }[]; cheeks: string[]; marbles: number; cup: boolean; cupArt: number; home: boolean; served: boolean; time: number; seen: boolean; quick: number | null; hearts?: number; canCup: boolean }) {
    this.watch.textContent = clock(o.time); this.watch.classList.toggle('late', o.quick !== null && o.time > o.quick);
    const key = JSON.stringify([o.treats.map((t) => t.state), o.cheeks, o.marbles, o.cup, o.home && o.served, o.seen, o.hearts, o.canCup]);
    if (key === this.shown) return;
    this.shown = key;
    this.goods.replaceChildren(...[...o.treats].sort((a, b) => Number(b.order) - Number(a.order)).map((t) => treat(t.id, 0.75, `${t.state === 'zuhause' ? 'in' : t.state === 'da' ? 'out' : 'on'}${t.order ? ' ask' : ''}`)));
    this.hearts.replaceChildren(...(o.hearts !== undefined ? Array.from({ length: o.hearts }, () => icon('herz', 20, 'red')) : [icon('auge', 22, o.seen ? 'red' : 'ok')]));
    const top = o.cheeks.at(-1);
    this.spit.replaceChildren(o.marbles ? h('i.nt-marble') : top ? treat(top, 1.25) : icon('fiep', 34), h('small', null, o.marbles ? `Murmel ${o.marbles}` : top ? `${o.cheeks.length}/8` : 'Fiep'));
    this.spit.classList.toggle('empty', !top && !o.marbles);
    this.cup.replaceChildren(pic(`becher${o.cupArt}`, 1.8)); this.cup.classList.toggle('on', o.cup); this.cup.hidden = !o.canCup;
    this.leave.hidden = !(o.home && o.served);
  }

  /* ------------------------------------------------------------ building blocks */
  private show(cls: string, ...kids: Parameters<typeof h>[2][]) { this.onKey = null; this.box.className = `nt-box ${cls}`; this.box.replaceChildren(...(kids.flat() as Node[]).filter(Boolean)); this.box.scrollTop = 0; }
  private key(label: Parameters<typeof h>[2] | Parameters<typeof h>[2][], run: () => void, cls = '', o: Record<string, unknown> = {}) { return h('button.key', { type: 'button', ...o, class: undefined, onclick: () => { this.act.sound(cls.includes('back') ? 'back' : 'tap'); this.act.tick(); run(); } }, label as Node); }
  private head(title: string, back: () => void) { this.onKey = (k) => { if (k === 'Escape') back(); }; return h('header.nt-head', null, (() => { const b = h('button.nt-back', { type: 'button', 'aria-label': 'Zurück', onclick: () => { this.act.sound('back'); back(); } }, '‹'); return b; })(), h('h2', null, title), h('span.nt-purse', null, icon('krume', 20), this.s().crumbs)); }
  private three(bits: number, size = 16) { return h('span.nt-three', { 'aria-label': `${[1, 2, 4].filter((b) => bits & b).length} von 3 Sternen` }, [1, 2, 4].map((b) => icon('stern', size, bits & b ? 'gold' : 'dim'))); }

  /* ------------------------------------------------------------ title and house */
  title(resume: string | null) {
    const s = this.s(), n = next(s), logo = h('h1.nt-logo', { 'aria-label': 'Nachtisch' }, [...'Nachtisch'].map((c, i) => h('span', { '--i': i }, c)));
    const go = this.key(resume ? ['Weiterspielen'] : s.done.a1 ? (n ? ['Heute Nacht: ', n.name] : ['Noch einmal los']) : ['Losschleichen'], () => (resume ? this.act.again() : !n ? this.house() : s.done.a1 ? this.brief(n) : this.act.play(n)), 'main'); go.classList.add('nt-main');
    const tile = (ic: string, t: string, f: () => void, off?: string) => { const b = h('button.nt-tile', { type: 'button', onclick: () => { if (off) { this.act.sound('nope'); this.toast(off); return; } this.act.sound('tap'); this.act.tick(); f(); } }, icon(off ? 'schloss' : ic, 24), h('span', null, t)); if (off) b.classList.add('off'); return b; };
    this.show('nt-title', h('div.nt-sky', null, h('a.nt-exit', { href: '/' }, '‹ Spiele'), logo, h('p.nt-sub', null, s.done.a1 ? `${total(s)} von ${LEVELS.length * 3} Sternen` : 'Ein Hamster, zwei Backen, kein Mucks')),
      h('div.nt-dock', { 'data-below': true }, go, s.done.a1 ? h('div.nt-tiles', null, tile('haus', 'Haus', () => this.house()), tile('tasche', 'Laden', () => this.shop()), tile('mond', 'Nacht', () => this.night(), nightOpen(s) ? undefined : 'Öffnet, wenn Oma Ernas Küche geschafft ist'), tile('teller', 'Karte', () => this.menu())) : null));
    this.onKey = (k) => { if (k === 'Enter') go.click(); };
  }
  house() {
    const s = this.s(), n = next(s), rows = [5, 4, 3, 2, 1, 0].map((f) => {
      const own = LEVELS.filter((l) => l.floor === f), got = own.reduce((a, l) => a + stars(s, l.id), 0), any = own.some((l) => isOpen(s, LEVELS.indexOf(l)));
      const w = own.map((l, i) => { const open = isOpen(s, LEVELS.indexOf(l)), d = s.done[l.id], b = h('button.nt-window', { type: 'button', 'aria-label': `${l.name}${open ? '' : ', noch zu'}`, onclick: () => { if (!open) { this.act.sound('nope'); this.toast('Erst die Wohnung davor'); return; } this.act.sound('tap'); this.brief(l); } }, d ? treat(l.order[0], 1) : open ? h('b', null, i + 1) : icon('schloss', 20), this.three(d?.s ?? 0, 13)); if (d) b.classList.add('lit'); if (!open) b.classList.add('shut'); if (l === n) b.classList.add('now'); return b; });
      return h(`section.nt-floor`, { 'data-floor': f, 'data-shut': !any }, h('div.nt-plate', null, h('b', null, ROMAN[f]), h('span', null, FLOORS[f]), h('small', null, `${got}/15`)), h('div.nt-windows', null, w));
    });
    this.show('nt-page nt-house', this.head('Das Haus', () => this.act.title()), h('div.nt-scroll', null, h('div.nt-roof', null), ...rows, h('div.nt-street', null)));
    this.box.querySelector('.nt-window.now')?.scrollIntoView({ block: 'center' });
  }
  /** What is on the slip before a flat. */
  brief(l: LevelDef) {
    const s = this.s(), d = s.done[l.id], i = LEVELS.indexOf(l), who = [...new Set(l.guards.map((g) => g.k))], row = (bit: number, t: string) => h('li', null, icon('stern', 20, (d?.s ?? 0) & bit ? 'gold' : 'dim'), h('span', null, t));
    const helps = HELPS.filter((q) => s.helps.includes(q.id)), slot = helps.length ? h('div.nt-helps', { role: 'group', 'aria-label': 'Helfer' }, helps.map((q) => { const b = h('button.nt-chip', { type: 'button', 'aria-pressed': String(s.help === q.id), onclick: () => { this.act.sound('tap'); this.act.wear('help', s.help === q.id ? null : q.id); this.brief(l); } }, q.name); return b; })) : null;
    this.show('nt-page nt-brief', this.head(`${ROMAN[l.floor]} ${l.floor === 5 ? '' : 'Stock'}`.replace('EG Stock', 'Erdgeschoss'), () => this.house()), h('div.nt-scroll', null,
      h('div.nt-slip', null, h('small', null, `Wohnung ${i % 5 + 1}`), h('h3', null, l.name), h('div.nt-order', null, l.order.map((o) => treat(o, 2.5)), h('p', null, h('b', null, isTreat(l.order[0]) ? TREAT[l.order[0]][0] : ''), ' für die Gäste')),
        h('ul.nt-goals', null, row(ALL, 'Alles einsacken'), row(UNSEEN, 'Niemand entdeckt dich'), row(QUICK, `In ${clock(goal(l.id))} fertig`)), d ? h('p.nt-best', null, `Bestzeit ${clock(d.best)}`) : null),
      h('div.nt-watchers', null, who.map((k) => h('figure', null, pic(`kopf-${k}`, 1.5), h('figcaption', null, KIND[k])))), slot ? h('p.nt-label', null, 'Einen Helfer mitnehmen') : null, slot),
      h('footer.nt-foot', null, (() => { const b = this.key('Los', () => this.act.play(l)); b.classList.add('nt-main'); return b; })()));
    const back = this.onKey; this.onKey = (k) => { if (k === 'Enter') this.act.play(l); else back?.(k); };
  }

  /* ------------------------------------------------------------ talking */
  talk(lines: Line[], then: () => void) {
    let i = 0, shown = 0, timer = 0;
    const face = h('div.nt-face'), name = h('b.nt-name'), said = h('span'), rest = h('span.nt-unsaid'), box = h('div.nt-say', null, face, h('div', null, name, h('p', null, said, rest)), h('i.nt-more'));
    const set = () => { const [who, text] = lines[i]; shown = 0; face.replaceChildren(who === 'bommel' ? bommel(this.s().cap, 1) : pic(`kopf-${who}`, 1.75)); name.textContent = NAMES[who]; box.classList.toggle('right', who === 'bommel'); clearInterval(timer); timer = window.setInterval(() => { shown = Math.min(text.length, shown + 1); said.textContent = text.slice(0, shown); rest.textContent = text.slice(shown); if (shown % 3 === 1) this.act.sound('talk', who === 'webel' ? -3 : who === 'flusi' ? 6 : who === 'lumi' ? 9 : who === 'robo' ? 2 : who === 'katze' ? -5 : who === 'bommel' ? 12 : 0); if (shown >= text.length) clearInterval(timer); }, 24); };
    const step = () => { const t = lines[i][1]; if (shown < t.length) { shown = t.length; clearInterval(timer); said.textContent = t; rest.textContent = ''; return; } if (++i >= lines.length) { clearInterval(timer); this.close(); then(); } else { this.act.sound('tap'); set(); } };
    const skip = lines.length > 2 ? h('button.nt-skip', { type: 'button', onclick: (e: Event) => { e.stopPropagation(); clearInterval(timer); this.close(); then(); } }, 'Überspringen') : null;
    const all = h('div.nt-talk', { onclick: step }, skip, h('div', { 'data-below': true }, box));
    this.show('nt-over', all); set(); this.onKey = (k) => { if (k === 'Enter' || k === 'Space') step(); };
  }

  /* ------------------------------------------------------------ after a flat */
  result(r: Result, on: () => void) {
    const s = this.s(), row = (bit: number, text: string, i: number) => { const got = r.stars & bit, e = h('li', { '--i': i }, icon('stern', 34, got ? 'gold' : 'dim'), h('span', null, text)); if (got) e.classList.add('got'); return e; };
    const text = r.stars === 7 ? 'Perfekte Nacht!' : r.seen ? 'Puh, geschafft!' : 'Kein Mucks!', after = LEVELS[LEVELS.indexOf(r.def) + 1];
    this.show('nt-page nt-result', h('div.nt-scroll', null, h('div.nt-hero', null, bommel(s.cap, 2)), h('h2', null, text), h('div.nt-haul', null, r.items.map((t, i) => { const e = treat(t, 1.25); e.style.setProperty('--d', `${i * 0.07}s`); return e; })),
      h('ul.nt-goals.big', null, row(ALL, r.left ? `Noch ${r.left} liegen gelassen` : 'Alles eingesackt', 0), row(UNSEEN, r.seen ? `${r.seen}-mal entdeckt` : 'Niemand hat dich entdeckt', 1), row(QUICK, `${clock(r.time)} von ${clock(goal(r.def.id))}${r.record ? ', neue Bestzeit' : ''}`, 2)), h('p.nt-gain', null, icon('krume', 24), `+${r.crumbs} Krümel`)),
      h('footer.nt-foot.two', null, (() => { const b = this.key('Nochmal', () => this.act.play(r.def)); b.classList.add('quiet'); return b; })(), (() => { const b = this.key(after && isOpen(s, LEVELS.indexOf(after)) ? 'Weiter' : 'Zum Restaurant', on); b.classList.add('nt-main'); return b; })()));
    [1, 2, 4].forEach((b, i) => { if (r.stars & b) setTimeout(() => this.act.sound('star', i * 2), 420 + i * 260); });
    this.onKey = (k) => { if (k === 'Enter') on(); };
  }
  /** A new ingredient on the shelf. */
  found(id: TreatId, n: number, then: () => void) {
    this.show('nt-page nt-found', h('div.nt-scroll', null, h('div.nt-rays', null, treat(id, 5)), h('small', null, `Zutat ${n} von 6`), h('h2', null, TREAT[id][0]), h('p', null, TREAT[id][1]), h('div.nt-haul', null, INGREDIENTS.map((q, i) => treat(q, 1.25, i < n ? '' : 'shadow')))), h('footer.nt-foot', null, (() => { const b = this.key('Ab ins Regal', then); b.classList.add('nt-main'); return b; })()));
    this.act.sound('feier'); this.onKey = (k) => { if (k === 'Enter') then(); };
  }

  /* ------------------------------------------------------------ shop and menu */
  shop(tab: 'cap' | 'cup' | 'help' = 'cap', look?: string) {
    const s = this.s(), tabs = ([['cap', 'Mützen'], ['cup', 'Becher'], ['help', 'Helfer']] as const).map(([k, t]) => h('button.nt-tab', { type: 'button', 'aria-pressed': String(k === tab), onclick: () => { this.act.sound('tap'); this.shop(k); } }, t));
    const card = (id: string, art: Node | null, name: string, text: string | null, price: number, own: boolean, on: boolean) => { const b = h('button.nt-card', { type: 'button', onclick: () => {
      if (own) { this.act.sound('tap'); this.act.wear(tab, tab === 'help' && on ? null : id); this.shop(tab, id); return; }
      if (this.act.buy(tab, id)) { this.act.sound('buy'); this.act.wear(tab, id); this.shop(tab, id); } else { this.act.sound('nope'); this.toast(`Dafür fehlen noch ${price - s.crumbs} Krümel`); } } }, art, h('span', null, h('b', null, name), text ? h('small', null, text) : null), h('em', null, on ? 'an' : own ? (tab === 'help' ? 'mitnehmen' : 'anziehen') : [icon('krume', 18), price])); if (on) b.classList.add('on'); if (!own) b.classList.add('sale'); return b; };
    const list = tab === 'cap' ? CAPS.map((c) => { const i = h('i.nt-swatch', { '--c': c.ramp[2] ?? '#4a68d8', '--c2': c.ramp[1] ?? '#34489e' }); return card(c.id, i, c.name, null, c.price, s.caps.includes(c.id), s.cap === c.id); }) : tab === 'cup' ? CUPS.map((c, i) => card(String(i), pic(`becher${i}`, 1.7), c.name, null, c.price, s.cups.includes(i), s.cup === i)) : HELPS.map((q) => card(q.id, null, q.name, q.text, q.price, s.helps.includes(q.id), s.help === q.id));
    const top = this.box.querySelector('.nt-scroll')?.scrollTop ?? 0, keep = look !== undefined;
    this.show('nt-page nt-shop', this.head('Krämerladen', () => this.act.title()), h('div.nt-stage', null, bommel(s.cap, 1.5), pic(`becher${s.cup}`, 3)), h('div.nt-tabs', null, tabs), h('div.nt-scroll', null, tab === 'help' ? h('p.nt-label', null, 'Ein Helfer darf mit. Du kannst vor jeder Wohnung wechseln.') : null, h('div.nt-cards', null, list)));
    if (keep) this.box.querySelector('.nt-scroll')!.scrollTop = top;
  }
  menu(sel?: TreatId) {
    const s = this.s(), known = TREATS.filter((t) => s.book[t]).length, pick = sel ?? TREATS.find((t) => s.book[t]), note = h('div.nt-note'), say = (t?: TreatId) => { if (!t) { note.replaceChildren(h('p', null, 'Noch leer. Bring etwas mit!')); return; } const n = s.book[t] ?? 0; note.replaceChildren(treat(t, 2, n ? '' : 'shadow'), h('p', null, h('b', null, n ? TREAT[t][0] : '???'), h('br'), n ? TREAT[t][1] : 'Das hatte Bommel noch nie in der Backe.', n ? h('small', null, `${n}-mal serviert`) : null)); };
    say(pick); const grid = TREATS.map((t) => { const b = h('button.nt-dish', { type: 'button', 'aria-label': s.book[t] ? TREAT[t][0] : 'Unbekannt', onclick: () => { this.act.sound('tap'); say(t); } }, treat(t, 1.35, s.book[t] ? '' : 'shadow')); return b; });
    this.show('nt-page nt-menu', this.head('Speisekarte', () => this.act.title()), note, h('div.nt-scroll', null, h('p.nt-label', null, `${known} von ${TREATS.length} Leckereien`), h('div.nt-dishes', null, grid)));
  }

  /* ------------------------------------------------------------ night shift */
  night() {
    const s = this.s(), n = s.night, day = today(), fresh = n.day !== day;
    const b1 = this.key(['Nacht des Tages'], () => this.act.night(true)), b2 = this.key('Freie Nachtschicht', () => this.act.night(false)); b1.classList.add('nt-main'); b2.classList.add('quiet');
    this.show('nt-page nt-night', this.head('Nachtschicht', () => this.act.title()), h('div.nt-scroll', null, h('div.nt-hero', null, bommel(s.cap, 1.5)), h('p.nt-lead', null, 'Wohnung um Wohnung, bis der Morgen kommt. Du hast drei Herzen. Wirst du geschnappt, ist eins weg. Nach jeder Wohnung suchst du dir einen Vorteil aus.'),
      h('dl.nt-record', null, h('div', null, h('dt', null, 'Rekord'), h('dd', null, n.best)), h('div', null, h('dt', null, 'Wohnungen'), h('dd', null, n.far)), h('div', null, h('dt', null, 'Heute'), h('dd', null, fresh ? '–' : n.dayBest))),
      s.run ? h('p.nt-label', null, `Eine Nacht läuft noch: Wohnung ${s.run.n + 1}, ${s.run.score} Punkte`) : h('p.nt-label', null, 'Die Nacht des Tages ist für alle gleich.')),
      h('footer.nt-foot.two', null, s.run ? [(() => { const b = this.key('Aufgeben', () => this.act.giveUp()); b.classList.add('quiet'); return b; })(), (() => { const b = this.key('Weiter', () => this.act.nightOn()); b.classList.add('nt-main'); return b; })()] : [b2, b1]));
  }
  boons(ids: string[], o: { n: number; score: number; gain: number; hearts: number }) {
    this.show('nt-page nt-boons', h('div.nt-scroll', null, h('small', null, `Wohnung ${o.n} geschafft`), h('h2', null, `+${o.gain} Punkte`), h('p.nt-gain', null, Array.from({ length: o.hearts }, () => icon('herz', 26, 'red')), ` ${o.score} Punkte`), h('p.nt-label', null, 'Such dir etwas für die nächste aus'),
      h('div.nt-cards', null, ids.map((id) => { const q = BOONS.find((x) => x.id === id)!; return h('button.nt-card.boon', { type: 'button', onclick: () => { this.act.sound('buy'); this.act.boon(id); } }, h('span', null, h('b', null, q.name), h('small', null, q.text))); }))));
  }
  dawn(o: { n: number; score: number; record: boolean; crumbs: number; day: boolean }, then: () => void, again: () => void) {
    this.show('nt-page nt-dawn', h('div.nt-scroll', null, h('div.nt-hero', null, bommel(this.s().cap, 2)), h('h2', null, o.record ? 'Neuer Rekord!' : 'Guten Morgen, Bommel'), h('p.nt-big', null, o.score), h('p', null, `Punkte aus ${o.n} ${o.n === 1 ? 'Wohnung' : 'Wohnungen'}`), h('p.nt-gain', null, icon('krume', 24), `+${o.crumbs} Krümel`)),
      h('footer.nt-foot.two', null, (() => { const b = this.key('Fertig', then); b.classList.add('quiet'); return b; })(), (() => { const b = this.key('Noch eine Nacht', again); b.classList.add('nt-main'); return b; })()));
  }
}
export const INGREDIENTS: TreatId[] = ['vanille', 'sahne', 'salz', 'streusel', 'honigwabe', 'mondzucker'];
