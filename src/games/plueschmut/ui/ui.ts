import type { Atlas, Viewport } from '@kit';
import type { Sound } from '../sound';
import { LEVELS, MAX_LEVEL, TIERS, type Progress, today } from '../progress';
import { canSew, type Battle } from '../sim/battle';
import { CANDY } from '../sim/candy';
import { BAD_DREAMS, CARDS } from '../sim/cards';
import { EVENTS } from '../sim/events';
import { ACTS, FOES, SIDE, floorOf } from '../sim/foes';
import { COLS, ROWS, type NodeKind } from '../sim/map';
import { RELICS } from '../sim/relics';
import { HEROES, type Ask, type Door, type Run } from '../sim/run';
import type { CardInst, HeroId } from '../sim/types';
import type { Room, Stage } from '../view/stage';
import { MEDALS, WONDERS } from '../sim/wonders';
import { PORTRAIT, button, cardName, entry, eventArt, glossary, h, mark, mini, plain, still, tally, wide, type Entry } from './bits';

export interface App {
  view: Viewport; stage: Stage; atlas: Atlas; layer: HTMLElement; progress: Progress;
  sound(name: Sound, pitch?: number): void; haptic(k: 'tick' | 'bump' | 'thud' | 'cheer'): void;
  begin(o: { hero: HeroId; level: number; daily?: boolean; wonder?: string }): void; resume(): void; saved(): { hero: HeroId; act: number; side?: boolean; level: number } | null;
  /** The run moved on: save it and show whatever comes next. */
  next(): void; save(): void; home(): void;
  candy(slot: number): void;
}
export const NODE: Record<NodeKind, [mark: string, name: string, text: string]> = {
  fight: ['hieb', 'Kampf', 'Ein paar Bewohner im Weg. Dafür gibt es Knöpfe und eine Karte.'], elite: ['raufbold', 'Raufbold', 'Ein harter Brocken. Er bewacht ein Fundstück.'], event: ['frage', 'Wer weiß', 'Hier kann alles passieren.'],
  shop: ['laden', 'Krämer', 'Karten, Fundstücke und Süßes gegen Knöpfe.'], rest: ['kuscheln', 'Kuschelecke', 'Schlafen oder eine Karte nähen.'], chest: ['kiste', 'Kiste', 'Darin liegt ein Fundstück.'], boss: ['boss', 'Boss', 'An dem führt kein Weg vorbei.'],
};
const ORDER: HeroId[] = ['bruno', 'okka', 'wolke', 'pim'];
const LABEL: Record<Ask['kind'], [title: string, go: string]> = { naehen: ['Welche Karte nähst du?', 'Nähen'], raus: ['Welche Karte fliegt raus?', 'Weg damit'], doppelt: ['Welche Karte gibt es zweimal?', 'Verdoppeln'], tauschen: ['Welche Karte tauschst du?', 'Tauschen'] };

const BEDTIME: Record<HeroId, string> = {
  bruno: 'Bruno plumpst auf die Decke und brummt zufrieden.', okka: 'Okka deckt sich mit allen acht Armen zu.',
  wolke: 'Wolke zählt noch ein letztes Schaf: sich selbst.', pim: 'Pims Uhrwerk tickt langsamer, dann schläft es ein.',
};

/** Every screen except the fight itself. */
export class Ui {
  readonly root: HTMLElement;
  private hud = h('header.pm-hud'); private screen: HTMLElement | null = null; private scene: HTMLElement | null = null; private overs: { el: HTMLElement; shut: () => void }[] = [];
  private hpEl = h('b'); private coinEl = h('b'); private candies = h('div.pm-candies'); private relics = h('div.pm-relics'); private deckN = h('b'); private coins = 0; private bed = false; private watch = new ResizeObserver(() => this.place()); private roof = h('div.pm-roof');
  private run: Run | null = null;
  constructor(private app: App) {
    this.root = app.layer;
    const hp = button([mark('watte'), this.hpEl], () => this.tellFloor(), 'pm-chip', { 'aria-label': 'Watte' }), coin = h('span.pm-chip', null, mark('knopf'), this.coinEl), deck = button([mark('karten'), this.deckN], () => this.pile('Dein Deck', [...this.run!.s.deck].sort((a, b) => CARDS[a.id].type.localeCompare(CARDS[b.id].type) || CARDS[a.id].name.localeCompare(CARDS[b.id].name))), 'pm-chip', { 'aria-label': 'Dein Deck' });
    this.hud.append(h('div.pm-row', null, hp, coin, deck), h('div.pm-row.pm-things', null, this.candies, this.relics)); this.hud.hidden = true;
    this.root.append(this.roof, this.hud);
  }

  /* ------------------------------------------------ frame */
  private show(cls: string, ...kids: (Node | string | null | false)[]) {
    this.leave(); this.screen = h(`section.pm-screen.${cls}` as 'section', null, ...kids); this.root.append(this.screen);
    this.scene = this.screen.querySelector('.pm-scene'); this.place(); this.watch.disconnect(); if (this.scene) this.watch.observe(this.scene);
    return this.screen;
  }
  /** Takes the current screen and everything on top of it away. */
  leave() { while (this.overs.length) this.overs[0].shut(); this.screen?.remove(); this.screen = null; this.scene = null; this.bed = false; }
  /** Tall phones see more wall than the rooms have: the rest sinks into the dark. */
  shade() { const y = Math.max(0, this.app.stage.roof * this.app.view.css); if (this.roof.dataset.y !== String(y)) { this.roof.dataset.y = String(y); this.roof.hidden = y <= 0; this.roof.style.height = `${y + 70}px`; this.roof.style.setProperty('--y', `${y + 2}px`); } }
  /** Puts the stage floor where the open part of the screen is. */
  place() {
    const { view, stage } = this.app, el = this.scene;
    if (!el) return;
    const r = el.getBoundingClientRect(), css = view.css, top = r.top / css, bottom = r.bottom / css, x = (r.left + r.width / 2) / css;
    const aside = this.bed ? 134 : 0;
    Object.assign(stage, { field: { top, bottom, left: r.left / css - aside, right: r.right / css - aside } });
    const feet = Math.round(bottom - 11 - Math.max(0, bottom - top - 130) * 0.16);
    stage.floor = Math.round(Math.max(feet - 64, Math.min(feet - 5, 215 + top * 0.5)));
    stage.actors.forEach((a) => { a.tx = Math.round(x + (Number(a.pop) || 0)); a.ty = this.bed ? stage.floor - 47 : feet; a.x = a.tx; a.y = a.ty; });
  }
  /** Room and figures behind a menu; `dx` counts from the middle. */
  private people(room: Room, list: [who: string, sheet: string, dx: number, dir?: number][], pop = false) { const { stage } = this.app; stage.clear(); stage.go(room); for (const [who, sheet, dx, dir] of list) { const a = stage.add(who, sheet, 0, 0, pop ? 'pop' : 'none', dir ?? 1); a.pop = dx; } }
  private over(kids: (Node | string | null | false)[], o: { cls?: string; close?: () => void; stay?: boolean } = {}) {
    const box = h('div.pm-box', { role: 'dialog' }, ...kids), el = h('div.pm-over', { onclick: (e: Event) => { if (e.target === el && !o.stay) shut(true); } }, box);
    if (o.cls) el.classList.add(o.cls);
    const mine = { el, shut: () => shut(false) }, shut = (told: boolean) => { const i = this.overs.indexOf(mine); if (i < 0) return; this.overs.splice(i, 1); el.remove(); if (told) { this.app.sound('back'); o.close?.(); } };
    this.overs.push(mine); this.root.append(el);
    return { el, box, shut };
  }
  destroy() { this.watch.disconnect(); }
  /** Escape or the like: closes the top sheet. */
  back() { const o = this.overs.at(-1); if (!o || o.el.classList.contains('must')) return false; this.app.sound('back'); o.shut(); return true; }
  toast(text: string, icon?: string) { const el = h('div.pm-toast', null, icon ? mark(icon) : null, text); this.root.querySelectorAll('.pm-toast').forEach((x) => x.remove()); this.root.append(el); setTimeout(() => el.remove(), 2600); }
  sprite(sheet: string, scale = 2, clip = 'idle') { return still(this.app.atlas, sheet, scale, clip); }

  /* ------------------------------------------------ the bar at the top */
  bar(run: Run | null) {
    this.run = run; this.hud.hidden = !run; this.root.classList.toggle('running', !!run);
    if (!run) return;
    const { s } = run;
    // In a fight the hero's own bar leads: the rules are always a few pictures ahead.
    if (!run.battle) this.health(s.hp, s.max);
    if (s.knoepfe !== this.coins && this.coinEl.textContent) tally(this.coinEl, this.coins, s.knoepfe, 500); else this.coinEl.textContent = String(s.knoepfe);
    this.coins = s.knoepfe; this.deckN.textContent = String(s.deck.length);
    this.candies.replaceChildren(...s.candy.map((id, i) => button(id ? mark(id) : '', () => (id ? this.tapCandy(i) : undefined), id ? 'pm-slot' : 'pm-slot empty', { 'aria-label': id ? CANDY[id].name : 'Leere Tasche', disabled: !id })));
    const odd = s.wonder ? 1 : 0;
    if (this.relics.childElementCount !== s.relics.length + odd || this.relics.dataset.of !== s.relics.map((r) => r.id).join()) {
      this.relics.dataset.of = s.relics.map((r) => r.id).join();
      this.relics.replaceChildren(...s.relics.map((r) => button([mark(r.id), RELICS[r.id].counts ? h('small') : null], () => { this.app.sound('tap'); this.explain(RELICS[r.id].name, 'Fundstück', [{ mark: r.id, name: '', text: RELICS[r.id].text }]); }, 'pm-relic', { 'aria-label': RELICS[r.id].name, 'data-id': r.id })));
      if (odd) { const w = WONDERS[s.wonder!]; this.relics.prepend(button(mark(w.mark), () => { this.app.sound('tap'); this.explain(w.name, 'Wundertraum', [{ mark: w.mark, name: '', text: w.text }]); }, 'pm-odd', { 'aria-label': `Wundertraum: ${w.name}` })); }
      this.relics.scrollLeft = 9999;
    }
    s.relics.forEach((r) => { const el = this.relics.querySelector(`[data-id="${r.id}"] small`); if (el) el.textContent = String(r.n); });
  }
  health(hp: number, max: number) { this.hpEl.textContent = `${Math.max(0, hp)}/${max}`; this.hpEl.parentElement!.classList.toggle('low', hp < max * 0.3); }
  pulse(id: string) { const el = this.relics.querySelector<HTMLElement>(`[data-id="${id}"]`); if (!el) return; this.relics.scrollLeft = el.offsetLeft - this.relics.clientWidth / 2; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); }
  private tellFloor() { const { s } = this.run!, a = floorOf(s); this.app.sound('tap'); this.explain(a.name, a.line, [{ mark: 'watte', name: 'Watte', text: 'Ist sie alle, ist der Traum vorbei. In der Kuschelecke füllst du sie auf.' }, { mark: 'tuer', name: `Schritt ${s.path.length} von ${ROWS + 1}`, text: `Teil ${s.act + 1} von ${ACTS.length}.` }, ...(s.level ? [{ mark: 'schlaf', name: `Albtraum ${s.level}`, text: LEVELS.slice(1, s.level + 1).join(' ') }] : [])]); }
  private tapCandy(i: number) {
    const run = this.run!, id = run.s.candy[i]!;
    if (run.battle) return this.app.candy(i);
    const d = CANDY[id];
    this.app.sound('tap');
    const o = this.over([h('div.pm-thing', null, mark(id, 'huge'), h('strong', null, d.name), h('p', null, d.text), d.anytime ? null : h('small', null, id === 'notkeks' ? 'Hilft von allein.' : 'Kannst du im Kampf naschen.')), h('div.pm-actions', null, d.anytime ? button('Naschen', () => { if (run.snack(i)) { this.app.sound('naschen'); o.shut(false); this.app.save(); this.bar(run); } }) : null, button('Wegwerfen', () => { run.s.candy[i] = null; this.app.sound('weg'); o.shut(false); this.app.save(); this.bar(run); }, 'key quiet'))]);
  }

  /* ------------------------------------------------ sheets that explain */
  explain(title: string, sub: string, list: Entry[]) { const o = this.over([h('h2', null, title), sub ? h('p.pm-sub', null, sub) : null, h('ul.pm-list', null, ...list.map(entry)), button('Alles klar', () => o.shut(true), 'key quiet')]); }
  detail(c: CardInst, b: Battle | null = null, act?: { label: string; run: () => void; disabled?: boolean; note?: string }) {
    const words = glossary(plain(c)), other = canSew(c) ? { ...c, up: true, now: undefined } : null, slot = h('div', null, wide(c, b));
    let sewn = false;
    const flip = other && button([mark('naehen'), 'Genäht ansehen'], () => { sewn = !sewn; this.app.sound('nehmen'); slot.replaceChildren(wide(sewn ? other : c, b)); flip!.lastChild!.textContent = sewn ? 'Ungenäht ansehen' : 'Genäht ansehen'; }, 'pm-link');
    const o = this.over([slot, flip || null, words.length ? h('ul.pm-list', null, ...words.map(entry)) : null, act?.note ? h('p.pm-sub', null, act.note) : null, h('div.pm-actions', null, act ? button(act.label, () => { o.shut(false); act.run(); }, 'key', { disabled: act.disabled }) : null, button('Zurück', () => o.shut(true), 'key quiet'))]);
  }
  pile(title: string, cards: CardInst[], hint = '') {
    this.app.sound('tap');
    const o = this.over([h('h2', null, title), hint ? h('p.pm-sub', null, hint) : null, cards.length ? h('div.pm-grid', null, ...cards.map((c) => button(mini(c), () => { this.app.sound('nehmen'); this.detail(c); }, 'pm-pick'))) : h('p.pm-sub', null, 'Hier liegt gerade nichts.'), button('Zurück', () => o.shut(true), 'key quiet')], { cls: 'tall' });
  }
  /** Choose `n` cards from a grid; the chosen one is shown large before it counts. */
  choose(o: { title: string; cards: CardInst[]; n: number; label: string; sewn?: boolean; cancel?: () => void }, done: (us: number[]) => void) {
    const taken: number[] = [], show = h('div.pm-peek', null, h('p.pm-sub', null, o.n > 1 ? `Such dir ${o.n} Karten aus.` : 'Tippe eine Karte an.')), go = button(o.label, () => { box.shut(false); done(taken); }, 'key', { disabled: true });
    const grid = h('div.pm-grid', null, ...o.cards.map((c) => { const el = button(mini(c), () => {
      const i = taken.indexOf(c.u); this.app.sound(i < 0 ? 'nehmen' : 'back'); this.app.haptic('tick');
      if (i >= 0) taken.splice(i, 1); else { if (taken.length >= o.n) taken.shift(); taken.push(c.u); }
      grid.querySelectorAll<HTMLElement>('.pm-pick').forEach((x) => x.classList.toggle('on', taken.includes(Number(x.dataset.u))));
      go.disabled = taken.length < Math.min(o.n, o.cards.length); if (i < 0) show.replaceChildren(wide(o.sewn ? { ...c, up: true } : c));
    }, 'pm-pick', { 'data-u': c.u }); return el; }));
    const box = this.over([h('h2', null, o.title), grid, show, h('div.pm-actions', null, go, o.cancel ? button('Doch nicht', () => { box.shut(true); }, 'key quiet') : null)], { cls: 'tall', stay: true, close: o.cancel });
    box.el.classList.add('must');
  }
  /** Shows the open question of a run, if there is one. */
  private asking(run: Run, back: () => void) {
    const a = run.s.ask;
    if (!a) return back();
    const cards = run.candidates(a), end = (us: number[]) => { run.answer(us); if (us.length) this.app.sound(a.kind === 'naehen' ? 'naehen' : a.kind === 'raus' ? 'weg' : 'legen'); this.app.save(); this.bar(run); back(); };
    if (!cards.length) return end([]);
    const free = run.s.screen.k === 'shop' || run.s.screen.k === 'rest';
    this.choose({ title: a.n > 1 ? LABEL[a.kind][0].replace('Welche Karte nähst', 'Welche Karten nähst').replace('Welche Karte tauschst', 'Welche Karten tauschst') : LABEL[a.kind][0], cards, n: a.n, label: LABEL[a.kind][1], sewn: a.kind === 'naehen', cancel: free ? () => end([]) : undefined }, end);
  }

  /* ------------------------------------------------ title */
  title() {
    const { progress } = this.app, d = progress.data, saved = this.app.saved();
    this.bar(null); this.people('stube', []);
    const { stage, view } = this.app, name = h('h2'), line = h('p.pm-line'), way = h('p.pm-way'), pic = h('div.pm-held', { 'aria-hidden': 'true' }), acts = h('div.pm-actions'), level = h('div.pm-level'), dots = h('div.pm-dots', null, ...ORDER.map(() => h('i')));
    const draw = () => {
      const id = d.hero, k = HEROES[id], open = progress.hasHero(id), tier = TIERS.find((t) => t.hero === id);
      name.textContent = k.name; line.textContent = open ? `${k.kind}. ${k.line}` : 'Schläft noch in der Spielzeugkiste.'; way.textContent = open ? k.way : `Noch ${tier!.at - d.stars} Sterne, dann wacht hier jemand auf.`;
      pic.style.backgroundImage = `url("${PORTRAIT[id]}")`; pic.classList.toggle('dark', !open);
      [...dots.children].forEach((x, i) => x.classList.toggle('on', ORDER[i] === id));
      const max = d.open[id], now = Math.min(d.level[id], max), set = (n: number) => { d.level[id] = Math.max(0, Math.min(max, n)); progress.write(); this.app.sound('tap'); draw(); };
      level.hidden = !open || !max;
      if (max) level.replaceChildren(button('−', () => set(now - 1), 'pm-round', { disabled: !now, 'aria-label': 'Leichter' }), h('div', null, h('strong', null, now ? `Albtraum ${now}` : 'Süße Träume'), h('small', null, LEVELS[now])), button('+', () => set(now + 1), 'pm-round', { disabled: now >= max, 'aria-label': 'Schwerer' }));
      const fresh = () => { if (saved) this.confirm('Neu anfangen?', `Dein Traum mit ${HEROES[saved.hero].name} ist dann vorbei.`, 'Neu anfangen', () => this.app.begin({ hero: id, level: now })); else this.app.begin({ hero: id, level: now }); };
      const mates = home.filter((x) => x !== id);
      stage.clear(); mates.forEach((x, i) => { const side = i % 2 ? 1 : -1; stage.add(x, x, Math.round(view.width / 2 + side * (i > 1 ? 88 : 68)), stage.floor - (i > 1 ? 30 : 14), 'none', -side); });
      acts.replaceChildren(...[saved ? button(`Weiterträumen (${HEROES[saved.hero].name}, ${floorOf(saved).name})`, () => this.app.resume(), 'key pm-main') : null, button(saved ? 'Neuer Traum' : 'Los geht’s', fresh, saved ? 'key quiet' : 'key pm-main', { disabled: !open })].filter((x) => x !== null));
    };
    const turn = (by: number) => { d.hero = ORDER[(ORDER.indexOf(d.hero) + by + ORDER.length) % ORDER.length]; progress.write(); this.app.sound('schritt'); draw(); pic.animate([{ translate: `${by * 40}px`, opacity: 0 }, { translate: '0', opacity: 1 }], { duration: 180, easing: 'ease-out' }); };
    const next = progress.next, last = [...TIERS].reverse().find((t) => d.stars >= t.at)?.at ?? 0;
    const track = h('button.pm-track', { type: 'button', onclick: () => { this.app.sound('tap'); this.explain('Sterne', 'Jeder Traum bringt Sterne, auch wenn er schiefgeht.', TIERS.map((t) => ({ mark: d.stars >= t.at ? 'stern' : 'kiste', name: `${t.at} Sterne${d.stars >= t.at ? ', geschafft' : ''}`, text: t.name }))); } }, mark('stern'), h('span', null, h('b', null, String(d.stars)), next ? ` Sterne, bei ${next.at}: ${next.name}` : ' Sterne. Alles gefunden!'), h('i', { '--k': next ? (d.stars - last) / (next.at - last) : 1 }));
    const el = this.show('pm-title', h('h1', null, 'Plüsch', h('span', null, 'mut')), h('div.pm-stagey', null, button('‹', () => turn(-1), 'pm-arrow-key', { 'aria-label': 'Vorheriges Kuscheltier' }), pic, button('›', () => turn(1), 'pm-arrow-key', { 'aria-label': 'Nächstes Kuscheltier' })), h('div.pm-panel', null, dots, name, line, way, level, acts,
      h('div.pm-small', null, button([mark('traum'), 'Wunderträume'], () => this.wonders(), 'pm-chipkey'), button([mark('album'), 'Album'], () => this.album(), 'pm-chipkey'), button([mark('frage'), 'So geht’s'], () => this.help(), 'pm-chipkey')), track));
    let x0 = 0; const stagey = el.querySelector<HTMLElement>('.pm-stagey')!; stagey.addEventListener('pointerdown', (e) => { x0 = e.clientX; }); stagey.addEventListener('pointerup', (e) => { if (Math.abs(e.clientX - x0) > 40) turn(e.clientX < x0 ? 1 : -1); });
    stage.floor = Math.round(Math.min(view.height * 0.5, 224)); stage.field = { top: 0, bottom: view.height, left: 0, right: view.width };
    // Whoever made it to bed once is at home here.
    const home = ORDER.filter((x) => d.wins[x] > 0);
    draw();
  }
  /** Dreams with odd rules, and the one everybody shares today. */
  private wonders() {
    const { progress } = this.app, d = progress.data, saved = this.app.saved(), hero = progress.hasHero(d.hero) ? d.hero : 'bruno', won = Object.values(d.wonders).filter((n) => n === 3).length;
    const begin = (title: string, text: string, o: { daily?: boolean; wonder?: string }) => () => {
      this.app.sound('tap');
      this.confirm(title, `${text} Du träumst als ${HEROES[hero].name}.${saved ? ' Dein laufender Traum endet dann.' : ''}`, 'Träumen', () => { list.shut(false); this.app.begin({ hero, level: 0, ...o }); });
    };
    const row = (icon: string, name: string, text: string, badge: Node | string, run: () => void, id: string) => button(h('div.pm-gift', null, mark(icon, 'big'), h('div', null, h('strong', null, name), h('p', null, text)), badge), run, 'pm-take', { 'data-wonder': id });
    const shared = 'Heute träumen alle denselben Traum: gleiche Wege, gleiche Gegner.', score = d.daily.day === today() && d.daily.score;
    this.app.sound('tap');
    const list = this.over([h('h2', null, 'Wunderträume'), h('p.pm-sub', null, `Bronze gibt es für den Keller, Silber für das zweite Stockwerk, Gold fürs Bett. ${won} von ${Object.keys(WONDERS).length} sind vergoldet.`),
      h('div.pm-book.pm-wonders', null, row('uhr', 'Tagestraum', shared, score ? h('b', null, `${score}`, mark('stern')) : '', begin('Tagestraum', shared, { daily: true }), 'heute'),
        ...Object.entries(WONDERS).map(([id, w]) => { const m = d.wonders[id] ?? 0; return row(w.mark, w.name, w.text, m ? h('span', { role: 'img', 'aria-label': MEDALS[m] }, mark(['bronze', 'silber', 'gold'][m - 1], 'big')) : '', begin(w.name, w.text, { wonder: id }), id); })),
      button('Zurück', () => list.shut(true), 'key quiet')], { cls: 'tall' });
  }
  /** Asks before something is lost. */
  confirm(title: string, text: string, yes: string, run: () => void) { const o = this.over([h('h2', null, title), h('p.pm-sub', null, text), h('div.pm-actions', null, button(yes, () => { o.shut(false); run(); }), button('Lieber nicht', () => o.shut(true), 'key quiet'))]); }
  help() {
    this.app.sound('tap');
    this.explain('So geht’s', 'Du bist in den Wäscheschacht gefallen. Dein Bett ist drei Stockwerke weiter oben.', [
      { mark: 'karten', name: 'Karten spielen', text: 'Tippe eine Karte an, dann steht unten, was sie macht. Zieh sie auf einen Gegner oder nach oben.' }, { mark: 'puste', name: 'Puste', text: 'Jede Karte kostet Puste. Nächste Runde hast du wieder volle.' },
      { mark: 'hieb', name: 'Was Gegner vorhaben', text: 'Steht über ihrem Kopf. Tippe sie an, um alles zu lesen.' }, { mark: 'kissen', name: 'Kissen', text: 'Fangen Schaden ab, aber nur bis zu deiner nächsten Runde.' },
      { mark: 'naehen', name: 'Dein Deck', text: 'Nach jedem Kampf darfst du eine Karte nehmen. Wenige gute sind besser als viele.' }, { mark: 'stern', name: 'Wieder von vorn', text: 'Verloren? Die Sterne bleiben und schalten Neues frei.' },
    ]);
  }
  album() {
    const d = this.app.progress.data, body = h('div.pm-book');
    this.app.sound('tap');
    const cards = Object.keys(CARDS).filter((id) => CARDS[id].hero !== 'plunder' || BAD_DREAMS.includes(id)), relics = Object.keys(RELICS), foes = Object.keys(FOES);
    const tabs: [string, number, number, () => HTMLElement][] = [
      ['Karten', cards.filter((x) => d.cards.includes(x)).length, cards.length, () => h('div.pm-grid', null, ...cards.map((id, u) => { const c = { u, id, up: false }; return d.cards.includes(id) ? button(mini(c), () => { this.app.sound('nehmen'); this.detail(c); }, 'pm-pick') : h('div.pm-hole', null, '?'); }))],
      ['Fundstücke', relics.filter((x) => d.relics.includes(x)).length, relics.length, () => h('div.pm-shelf', null, ...relics.map((id) => (d.relics.includes(id) ? button(mark(id, 'big'), () => { this.app.sound('tap'); this.explain(RELICS[id].name, 'Fundstück', [{ mark: id, name: '', text: RELICS[id].text }]); }, 'pm-find', { 'aria-label': RELICS[id].name }) : h('div.pm-hole', null, '?'))))],
      ['Gegner', foes.filter((x) => d.foes.includes(x)).length, foes.length, () => h('div.pm-foes', null, ...foes.map((id) => (d.foes.includes(id) ? h('div.pm-foe', null, this.sprite(id, 1.5), h('strong', null, FOES[id].name), h('small', null, FOES[id].line)) : h('div.pm-foe.pm-hole', null, '?'))))],
    ];
    const keys = tabs.map(([n, a, b], i) => button([n, h('small', null, `${a}/${b}`)], () => { this.app.sound('nehmen'); open(i); }, 'pm-tab')), open = (i: number) => { keys.forEach((k, j) => k.classList.toggle('on', i === j)); body.replaceChildren(tabs[i][3]()); body.scrollTop = 0; };
    const wins = ORDER.reduce((n, k) => n + d.wins[k], 0);
    const o = this.over([h('h2', null, 'Album'), h('p.pm-sub', null, `${d.runs === 1 ? 'Ein Traum' : `${d.runs} Träume`}, ${wins}-mal im Bett angekommen${d.hits ? `, bester Schlag ${d.hits}` : ''}.`), h('div.pm-tabs', null, ...keys), body, button('Zurück', () => o.shut(true), 'key quiet')], { cls: 'tall' });
    open(0);
  }

  /* ------------------------------------------------ the map */
  map(run: Run) {
    const { s } = run, act = floorOf(s), open = run.open(), W = 100 / COLS, H = 82, tall = (ROWS + 1) * H + 160, x = (n: { row: number; col: number }) => (n.row === ROWS ? 50 : (n.col + 0.5) * W + (((n.row * 7 + n.col * 13) % 5) - 2) * 1), y = (n: { row: number; col: number }) => tall - 54 - n.row * H - (n.row === ROWS ? 24 : ((n.row * 5 + n.col * 11) % 5) * 3);
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', `0 0 100 ${tall}`); svg.setAttribute('preserveAspectRatio', 'none');
    const seam = (a: number, b: number) => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'), m = s.map[a], n = s.map[b], my = (y(m) + y(n)) / 2; p.setAttribute('d', `M${x(m)} ${y(m)} C${x(m)} ${my} ${x(n)} ${my} ${x(n)} ${y(n)}`); p.setAttribute('vector-effect', 'non-scaling-stroke'); const i = s.path.indexOf(a); p.setAttribute('class', i >= 0 && s.path[i + 1] === b ? 'done' : a === s.at ? 'next' : ''); svg.append(p); };
    s.map.forEach((n, a) => n.to.forEach((b) => seam(a, b)));
    const patches = h('div.pm-patches', null, ...Array.from({ length: COLS * (ROWS + 2) }, (_, i) => h('i', { 'data-k': (i * 7 + Math.floor(i / COLS) * 3) % 6 })));
    const quilt = h('div.pm-quilt', { 'data-act': act.room, style: `height:${tall}px` }, patches);
    quilt.append(svg);
    s.map.forEach((n, i) => {
      const [m, name, text] = NODE[n.kind], can = open.includes(i), past = s.path.includes(i), el = button(n.kind === 'boss' ? this.sprite(s.boss.at(-1)!, 1.1) : mark(m), () => {
        if (!can) { this.app.sound('tap'); this.explain(n.kind === 'boss' ? s.boss.map((b) => FOES[b].name).filter((v, j, l) => l.indexOf(v) === j).join(' und ') : name, '', [{ mark: m, name: n.kind === 'boss' ? 'Boss' : '', text: n.kind === 'boss' ? FOES[s.boss.at(-1)!].line : text }]); return; }
        this.app.sound('schritt'); this.app.haptic('tick'); el.classList.add('go'); this.root.classList.add('busy');
        setTimeout(() => { this.root.classList.remove('busy'); run.go(i); if (n.kind === 'boss') this.app.sound('boss'); this.app.next(); }, 260);
      }, `pm-node ${n.kind} ${can ? 'can' : past ? 'past' : ''}`, { style: `left:${x(n)}%;top:${y(n)}px`, 'aria-label': `${name}${can ? ', erreichbar' : ''}` });
      if (i === s.at) el.append(h('span.pm-me', null, this.sprite(s.hero, 1)));
      quilt.append(el);
    });
    const scroll = h('div.pm-scroll', null, quilt);
    this.show('pm-map', scroll, h('div.pm-sign', null, h('strong', null, act.name), h('small', null, s.at < 0 ? act.line : 'Wohin jetzt?')));
    const to = s.at < 0 ? tall : y(s.map[s.at]) - scroll.clientHeight * 0.62;
    scroll.scrollTop = to;
    if (s.at < 0) { scroll.scrollTop = 0; requestAnimationFrame(() => scroll.scrollTo({ top: tall, behavior: 'smooth' })); }
  }

  /* ------------------------------------------------ rewards */
  private relicRow(id: string, price?: number, cls = '') { return h('div.pm-gift', { class: `pm-gift ${cls}` }, mark(id, 'big'), h('div', null, h('strong', null, RELICS[id].name), h('p', null, RELICS[id].text)), price === undefined ? null : h('span.pm-price', null, mark('knopf'), String(price))); }
  reward(run: Run) {
    const k = run.s.screen; if (k.k !== 'reward') return;
    const list = h('div.pm-loot'), acts = h('div.pm-actions'); let pick = -1;
    const draw = () => {
      const kids: Node[] = [h('div.pm-gift.pm-coins', null, mark('knopf', 'big'), h('div', null, h('strong', null, `${k.knoepfe} Knöpfe`)))];
      k.relics.forEach((id, i) => kids.push(button(this.relicRow(id), () => { run.gain(id); k.relics.splice(i, 1); this.app.sound('truhe'); this.app.haptic('cheer'); this.app.save(); this.bar(run); draw(); }, 'pm-take')));
      if (k.candy) { const id = k.candy, full = !run.s.candy.includes(null); kids.push(button(h('div.pm-gift', null, mark(id, 'big'), h('div', null, h('strong', null, CANDY[id].name), h('p', null, full ? 'Deine Taschen sind voll. Tippe oben auf eine Nascherei, um Platz zu machen.' : CANDY[id].text))), () => { if (run.sweet(id)) { k.candy = null; this.app.sound('nehmen'); this.app.save(); this.bar(run); draw(); } else this.app.sound('nope'); }, 'pm-take')); }
      if (k.cards) { kids.push(h('h3', null, 'Such dir eine Karte aus')); k.cards.forEach((c, i) => kids.push(button(wide(c), () => { pick = pick === i ? -1 : i; this.app.sound('nehmen'); this.app.haptic('tick'); draw(); }, `pm-take card ${pick === i ? 'on' : ''}`))); }
      list.replaceChildren(...kids);
      const c = k.cards?.[pick], more = k.relics.length > 0;
      acts.replaceChildren(...[c ? button(`${cardName(c)} nehmen`, () => { run.take(c); k.cards = null; pick = -1; this.app.sound('legen'); this.app.save(); this.bar(run); if (!k.relics.length && !k.candy) go(); else draw(); }) : null, button(k.cards && !c ? 'Keine Karte' : more ? 'Liegen lassen und weiter' : 'Weiter', go, c ? 'key quiet' : k.cards ? 'key quiet' : 'key')].filter((q) => q !== null));
    }, go = () => { this.app.sound('tap'); run.leave(); this.app.next(); };
    this.show('pm-reward', h('h2', null, k.boss ? 'Boss besiegt!' : 'Geschafft!'), list, acts); draw();
  }
  chest(run: Run) {
    const k = run.s.screen; if (k.k !== 'chest') return;
    this.people(floorOf(run.s).room, [['kiste', 'kiste', 0]]);
    const a = this.app.stage.actor('kiste')!; a.clip = k.open ? 'auf' : 'zu'; if (k.open) a.t = 9;
    const panel = h('div.pm-panel'), leave = button('Weiter', () => { this.app.sound('tap'); run.leave(); this.app.next(); });
    const full = () => panel.replaceChildren(h('h2', null, 'Eine Kiste!'), this.relicRow(k.relic), h('p.pm-sub', null, `Und ${k.knoepfe} Knöpfe.`), h('div.pm-actions', null, leave));
    const open = () => { if (k.open) return; k.open = true; k.knoepfe = run.earn(k.knoepfe); run.gain(k.relic); this.app.stage.play(a, 'auf'); this.app.stage.burst('stern', a.x, a.y - 40, 12, 110); this.app.stage.burst('knopf', a.x, a.y - 40, 8, 90); this.app.stage.flash(0.4); this.app.sound('truhe'); this.app.haptic('cheer'); this.app.save(); setTimeout(() => { this.bar(run); full(); }, 450); };
    panel.append(h('h2', null, 'Eine Kiste!'), h('p.pm-sub', null, 'Sie ist nicht abgeschlossen.'), h('div.pm-actions', null, button('Aufmachen', open)));
    if (k.open) full();
    this.show('pm-place', h('button.pm-scene', { type: 'button', onclick: open, 'aria-label': 'Kiste aufmachen' }), panel);
  }
  treasure(run: Run) {
    const k = run.s.screen; if (k.k !== 'treasure') return;
    let pick = -1; const list = h('div.pm-loot'), acts = h('div.pm-actions'), go = (id: string | null) => { this.app.sound(id ? 'truhe' : 'tap'); run.onward(id); this.app.next(); };
    const draw = () => { list.replaceChildren(...k.relics.map((id, i) => button(this.relicRow(id), () => { pick = i; this.app.sound('nehmen'); draw(); }, `pm-take ${pick === i ? 'on' : ''}`))); acts.replaceChildren(button(pick < 0 ? 'Such dir eins aus' : `${RELICS[k.relics[pick]].name} nehmen`, () => go(k.relics[pick]), 'key', { disabled: pick < 0 }), button('Keins davon', () => go(null), 'pm-link')); };
    this.show('pm-reward', h('h2', null, 'Ein großes Fundstück'), h('p.pm-sub', null, SIDE[run.s.act + 1] ? 'Nimm eins mit. Danach geht es die Treppe hinauf.' : `Nimm eins mit. Danach geht es hinauf: ${ACTS[run.s.act + 1].name}.`), list, acts); draw();
  }

  /** Two ways up. Both show the room behind them and who waits at its end. */
  doors(run: Run) {
    const k = run.s.screen, act = run.s.act + 1; if (k.k !== 'doors') return;
    let pick = -1; const acts = h('div.pm-actions'), name = (d: Door) => floorOf({ act, side: d.side }).name;
    const keys = k.doors.map((d, i) => { const a = floorOf({ act, side: d.side }), boss = d.boss.at(-1)!; return button([h('span.pm-frame-door', null, this.sprite(`raum-${a.room}`, 1), this.sprite(boss, 1)), h('strong', null, a.name), h('small', null, a.line), h('em', null, mark('boss'), FOES[boss].name)], () => { pick = i; this.app.sound('nehmen'); this.app.haptic('tick'); draw(); }, 'pm-door', { 'data-room': a.room }); });
    const draw = () => { keys.forEach((el, i) => { el.classList.toggle('on', i === pick); el.setAttribute('aria-pressed', String(i === pick)); }); acts.replaceChildren(button(pick < 0 ? 'Such dir eine Tür aus' : `Hinein: ${name(k.doors[pick])}`, () => { this.app.sound('schritt'); run.climb(pick); this.app.next(); }, 'key', { disabled: pick < 0 })); };
    this.people(floorOf(run.s).room, []);
    this.show('pm-doorway', h('h2', null, 'Zwei Türen'), h('p.pm-sub', null, 'Aus der einen duftet es, aus der anderen tropft es. Wohin?'), h('div.pm-doors', null, ...keys), acts); draw();
  }

  /* ------------------------------------------------ places */
  rest(run: Run) {
    const k = run.s.screen; if (k.k !== 'rest') return;
    this.people('stube', [['hero', run.s.hero, 0]]);
    const panel = h('div.pm-panel'), out = button('Weiter', () => { this.app.sound('tap'); run.leave(); this.app.next(); });
    const option = (m: string, name: string, text: string, go: () => void, off = false) => button([mark(m, 'big'), h('span', null, h('strong', null, name), h('small', null, text))], go, 'pm-option', { disabled: off });
    const draw = () => {
      if (k.done) { panel.replaceChildren(h('h2', null, 'Die Kuschelecke'), h('p.pm-sub', null, k.done), h('div.pm-actions', null, out)); return; }
      const gain = Math.min(run.sleepHeal, run.s.max - run.s.hp), sew = run.s.deck.some(canSew), no = run.has('schlafmaske');
      panel.replaceChildren(h('h2', null, 'Die Kuschelecke'), h('p.pm-sub', null, 'Jemand hat hier eine Lampe angelassen.'), option('schlaf', 'Schlafen', no ? 'Mit Schlafmaske geht das nicht mehr.' : `Heile ${gain} Watte.`, () => { run.rest('schlafen'); this.app.sound('schlafen'); const a = this.app.stage.actor('hero'); if (a) { this.app.stage.play(a, 'down'); this.app.stage.rise('zzz', a, 5); } this.app.save(); this.bar(run); draw(); }, no), option('naehen', 'Nähen', sew ? 'Mach eine Karte für immer stärker.' : 'Alle Karten sind schon genäht.', () => { this.app.sound('tap'); run.rest('naehen'); this.asking(run, () => { const a = this.app.stage.actor('hero'); if (k.done && a) { this.app.stage.play(a, 'win'); this.app.stage.rise('faden', a, 8); } draw(); }); }, !sew), run.s.relics.length && no && !sew ? out : '');
    };
    this.show('pm-place', h('div.pm-scene'), panel); draw();
    if (run.s.ask) this.asking(run, draw);
  }
  shop(run: Run) {
    const k = run.s.screen; if (k.k !== 'shop') return;
    this.people('stube', [['maus', 'kraemer', 0]]);
    const g = k.goods, body = h('div.pm-goods'), talk = h('p.pm-talk', null, '„Alles Handarbeit, alles einmalig. Fast alles.“');
    const buy = (kind: 'cards' | 'relics' | 'candy', i: number) => { if (run.buy(kind, i)) { this.app.sound('kaufen'); this.app.haptic('bump'); talk.textContent = ['„Eine kluge Pfote!“', '„Das stand dir gleich.“', '„Umtausch nur bei Vollmond.“', '„Ich vermisse es jetzt schon.“'][(i + g.cards.length + run.s.knoepfe) % 4]; const a = this.app.stage.actor('maus'); if (a) { a.vel += 5; this.app.stage.burst('knopf', a.x, a.y - 50, 6, 70); } } else { this.app.sound('nope'); talk.textContent = kind === 'candy' && !run.s.candy.includes(null) ? '„Deine Taschen sind voll.“' : '„Da fehlen noch ein paar Knöpfe.“'; } this.app.save(); this.bar(run); draw(); };
    const price = (n: number, sold: boolean, sale = false) => h('span', { class: `pm-price ${n > run.s.knoepfe && !sold ? 'dear' : ''} ${sale ? 'sale' : ''}` }, ...(sold ? ['Weg'] : [mark('knopf'), String(n)]));
    const thing = (id: string, name: string, text: string, n: number, sold: boolean, go: () => void) => button([mark(id, 'big'), price(n, sold)], () => { this.app.sound('tap'); const o = this.over([h('div.pm-thing', null, mark(id, 'huge'), h('strong', null, name), h('p', null, text)), h('div.pm-actions', null, button(`Für ${n} Knöpfe kaufen`, () => { o.shut(false); go(); }, 'key', { disabled: n > run.s.knoepfe }), button('Zurück', () => o.shut(true), 'key quiet'))]); }, `pm-ware ${sold ? 'sold' : ''}`, { disabled: sold, 'aria-label': name });
    const draw = () => body.replaceChildren(
      h('div.pm-grid.pm-cards', null, ...g.cards.map((x, i) => button([mini(x.c), price(x.price, x.sold, x.sale)], () => { this.app.sound('nehmen'); this.detail(x.c, null, { label: `Für ${x.price} Knöpfe kaufen`, run: () => buy('cards', i), disabled: x.price > run.s.knoepfe, note: x.sale ? 'Heute zum halben Preis!' : undefined }); }, `pm-pick ${x.sold ? 'sold' : ''}`, { disabled: x.sold }))),
      h('div.pm-wares', null, ...g.relics.map((x, i) => thing(x.id, RELICS[x.id].name, RELICS[x.id].text, x.price, x.sold, () => buy('relics', i))), ...g.candy.map((x, i) => thing(x.id, CANDY[x.id].name, CANDY[x.id].text, x.price, x.sold, () => buy('candy', i)))),
      button([mark('raus', 'big'), h('span', null, h('strong', null, 'Eine Karte loswerden'), h('small', null, 'Ein schlankes Deck zieht öfter, was du brauchst.')), price(g.out.price, g.out.sold)], () => { if (run.buy('out')) { this.app.sound('tap'); this.asking(run, draw); } else { this.app.sound('nope'); talk.textContent = '„Da fehlen noch ein paar Knöpfe.“'; } }, 'pm-option', { disabled: g.out.sold }));
    this.show('pm-place.pm-shop', h('div.pm-scene', null, talk), h('div.pm-panel', null, body, h('div.pm-actions', null, button('Weiterziehen', () => { this.app.sound('tap'); run.leave(); this.app.next(); }, 'key quiet')))); draw();
    if (run.s.ask) this.asking(run, draw);
  }
  event(run: Run) {
    const k = run.s.screen; if (k.k !== 'event') return;
    const d = EVENTS[k.id], panel = h('div.pm-panel');
    const draw = () => {
      this.bar(run);
      if (k.result !== null) { panel.replaceChildren(h('h2', null, d.name), h('p.pm-tale', null, k.result), h('div.pm-actions', null, button('Weiter', () => { this.app.sound('tap'); run.leave(); this.app.next(); }))); return; }
      panel.replaceChildren(h('h2', null, d.name), h('p.pm-tale', null, d.text), ...d.options(run).map((o, i) => button(h('span', null, h('strong', null, o.label), h('small', null, o.hint)), () => {
        const hp = run.s.hp, n = run.s.relics.length, coins = run.s.knoepfe; run.choose(i); this.app.save();
        if (run.s.screen.k !== 'event') return this.app.next();
        this.app.sound(run.s.relics.length > n ? 'truhe' : run.s.hp < hp ? 'au' : run.s.hp > hp ? 'heilen' : run.s.knoepfe > coins ? 'kaufen' : 'tap'); if (run.s.hp < hp) this.app.haptic('bump');
        this.bar(run); this.asking(run, draw);
      }, 'pm-option', { disabled: !!o.shut })));
    };
    this.show('pm-event', h('div.pm-frame', null, eventArt(k.id)), panel); draw();
    if (run.s.ask) this.asking(run, draw);
  }

  /* ------------------------------------------------ the end */
  finish(run: Run, r: ReturnType<Progress['finish']>) {
    const { s } = run, won = s.screen.k === 'over' && s.screen.won, t = s.tally, n = h('b', null, String(r.before)), { progress } = this.app;
    const friends = won ? ORDER.filter((x) => x !== s.hero && progress.data.wins[x] > 0) : [];
    this.people(won ? 'stube' : floorOf(s).room, [...friends.map((x, i): [string, string, number, number] => [x, x, [-37, 38, 74][i], i === 1 ? -1 : 1]), ['hero', s.hero, 0]]); const a = this.app.stage.actor('hero')!; a.clip = 'down';
    friends.forEach((x, i) => { const f = this.app.stage.actor(x)!; f.t = i * 0.7; if (i === 1) f.clip = 'down'; });
    this.bar(null);
    const next = progress.next, base = [...TIERS].reverse().find((x) => progress.data.stars >= x.at)?.at ?? 0, time = Math.round(t.seconds / 60), fact = (v: string | number, l: string) => h('div', null, h('b', null, String(v)), h('small', null, l));
    const opened = [...r.opened.map((x) => x.name), ...(r.harder ? [`Albtraum ${progress.data.open[s.hero]} für ${HEROES[s.hero].name}`] : [])];
    this.show(`pm-place.pm-end-screen${won ? '.pm-won' : ''}`, h('div.pm-scene'), h('div.pm-panel', null, h('h2', null, won ? 'Endlich im Bett!' : 'Ausgeträumt'), h('p.pm-sub', null, won ? `${BEDTIME[s.hero]} ${friends.length ? `${new Intl.ListFormat('de').format(friends.map((x) => HEROES[x].name))} ${friends.length > 1 ? 'haben' : 'hat'} schon das Kissen angewärmt.` : 'Neben dem Kissen ist noch Platz für die anderen.'} Gute Nacht.` : `Bis „${floorOf(s).name}“, Schritt ${s.path.length}. Jemand sammelt die Watte ein und näht dich wieder zusammen.`),
      h('div.pm-facts', null, fact(t.fights + t.elites + t.bosses, 'Kämpfe'), fact(t.best, 'bester Schlag'), fact(s.deck.length, 'Karten'), fact(`${time} min`, 'Zeit')),
      h('div.pm-track', null, mark('stern'), h('span', null, n, ` Sterne (+${r.stars})`, next ? `, bei ${next.at}: ${next.name}` : ''), h('i', { '--k': next ? (progress.data.stars - base) / (next.at - base) : 1 })),
      s.wonder ? h('div.pm-new', null, mark(r.medal ? ['bronze', 'silber', 'gold'][r.medal - 1] : WONDERS[s.wonder].mark, 'big'), h('div', null, h('strong', null, `Wundertraum „${WONDERS[s.wonder].name}“`), h('p', null, r.better ? `Neue Medaille: ${MEDALS[r.medal]}!` : r.medal ? MEDALS[r.medal] : 'Schaffst du den Keller, gibt es Bronze.'))) : null,
      opened.length ? h('div.pm-new', null, mark('kiste', 'big'), h('div', null, h('strong', null, 'Neu freigeschaltet'), h('p', null, opened.join(', ')))) : null,
      h('div.pm-actions', null, button('Noch ein Traum', () => this.app.begin({ hero: s.hero, level: s.wonder ? 0 : progress.data.level[s.hero], wonder: s.wonder ?? undefined })), button('Dein Deck', () => this.pile('Dein Deck', s.deck), 'key quiet'), button('Zum Anfang', () => this.app.home(), 'key quiet'))));
    if (won) { this.bed = true; this.place(); const mine = this.screen, snore = () => { if (this.screen !== mine) return; this.app.stage.rise('zzz', a, 2); setTimeout(snore, 1500); }; this.app.stage.rise('stern', a, 12); setTimeout(snore, 900); }
    setTimeout(() => tally(n, r.before, r.before + r.stars, 1100, () => this.app.sound('stern')), 500);
  }
}
