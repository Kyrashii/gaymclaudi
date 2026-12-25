import iconsUrl from '../art/icons.png?url';
import { ALLIES, FOES, FOE_ORDER, FX, HEROES, HEIGHTS, ITEMS, PATCHES, SKILLS, TALENT_LEVELS, TILES, isFoe, isHero, nameOf, type FoeId, type Fx, type HeroId, type Kind, type Skill } from '../sim/data';
import { figures, type Battle, type Goal, type Mission, type Unit } from '../sim/battle';
import { CHAPTERS, CHAPTER_ORDER, MISSIONS, missionIndex, missionOf, type Chapter, type Line } from '../sim/maps';
import { BOONS } from '../sim/tower';
import { HEARTS, PAIRS, type Pair } from '../sim/friends';
import { NUTS, NUT_GROUPS, PER_GROUP, type Nut } from '../sim/nuts';
import { starsOf, type Progress, type Saved } from '../progress';
import { bar, button, el, face, icon, named, stars, type Kid } from './dom';
import './ui.css';

export interface Hooks {
  sound(name: string): void;
  start(id: string, hard: boolean, squad: HeroId[]): void; tower(squad: HeroId[]): void; nut(id: string): void; clue(): void; resume(): void; home(): void;
  hero(id: number): void; skill(id: string): void; rest(): void; undo(): void; endRound(): void; go(): void; cancel(): void; threat(): void; speed(): void;
}
/** What the forecast card says about one figure. */
export interface Outcome { kind: Kind; before: number; after: number; self: boolean; notes: string[] }
export interface Hud {
  b: Battle; busy: boolean; speed: number; threat: boolean; undo: boolean; squadOut: number;
  hero: Unit | null; skill: string | null; targets: number; forecast: Outcome[] | null; planned: boolean;
  /** A riddle: one round, hints, and starting over instead of the other side's turn. */ nut: boolean;
  info: Unit | null; tile: number | null; tip: string | null; point: 'skill' | 'go' | 'end' | null; order: number[]; tag: string;
}
const GOALS: Record<Goal['t'], (g: Goal) => string> = {
  alle: () => 'Besiege alle Gegner', boss: (g) => `Besiege ${nameOf((g as { kind: FoeId }).kind)}`, ausgang: (g) => `Bring ${(g as { n: number }).n} Figuren zum Ausgang`, halten: (g) => `Halte ${(g as { rounds: number }).rounds} Runden durch`,
  sammeln: (g) => { const q = g as { item: 'batterie' | 'puzzle'; n: number }; return `Sammle ${q.n} ${q.item === 'batterie' ? 'Batterien' : 'Puzzleteile'}`; }, schalter: () => 'Besetze alle Stöpsel gleichzeitig', zug: () => 'Bring die Eisenbahn ans Ziel',
};
export const goalText = (m: Mission) => GOALS[m.goal.t](m.goal);
function goalChip(b: Battle) {
  const [n, of] = b.tally();
  switch (b.m.goal.t) { case 'alle': return `Gegner ${n}/${of}`; case 'boss': return 'Boss'; case 'ausgang': return `Ausgang ${n}/${of}`; case 'halten': return `Halten ${n}/${of}`; case 'sammeln': return `${b.m.goal.item === 'batterie' ? 'Batterien' : 'Puzzle'} ${n}/${of}`; case 'schalter': return `Stöpsel ${n}/${of}`; case 'zug': return `Strecke ${Math.round((n / of) * 100)} %`; }
}
const span = (s: Skill) => (s.range[1] === 0 ? 'rundherum' : s.range[1] === 1 ? 'daneben' : s.range[0] === s.range[1] ? `${s.range[1]} Felder` : `${s.range[0]} bis ${s.range[1]} Felder`);

export class Ui {
  private layers: Record<'page' | 'hud' | 'card' | 'talk' | 'toast', HTMLElement>;
  private hudKey = ''; private rowKey = ''; private parts: Record<string, HTMLElement> = {}; private who: HeroId = 'oskar'; private squad: HeroId[] = []; private hard = false; private toastTimer = 0;
  place: 'title' | 'page' | 'battle' = 'title';

  constructor(private root: HTMLElement, private hooks: Hooks, private progress: Progress) {
    root.style.setProperty('--icons', `url(${iconsUrl})`);
    const make = (n: string) => { const e = el('div', `kb-layer kb-${n}-layer`); root.append(e); return e; };
    this.layers = { hud: make('hud'), page: make('page'), card: make('card'), talk: make('talk'), toast: make('toast') };
  }
  private tap(run: () => void, sound = 'tap') { return () => { this.hooks.sound(sound); run(); }; }
  private key(label: Kid, run: () => void, cls = '', sound = 'tap') { return button(`key ${cls}`, this.tap(run, sound), label); }

  /* ------------------------------------------------------------- the fort */
  title(run: Saved | null) {
    this.place = 'title'; this.hideHud(); this.card(null); this.hush();
    const p = this.progress, back = el('a', 'kb-back', 'Alle Spiele'); back.href = '/';
    const talent = p.team.some((h) => p.pending(h) >= 0), shop = p.shelf().some((x) => x.open && !x.mine && x.cost <= p.data.buttons);
    const nav = (name: string, pic: string, go: () => void, dot = false, shut = false) => named(button(`kb-nav${shut ? ' shut' : ''}`, this.tap(go, shut ? 'nein' : 'blaettern'), icon(shut ? 'schloss' : pic, 33), el('span', '', name), dot && !shut && el('b', 'kb-dot')), name.replace('\u00AD', '') + (dot ? ', neu' : ''));
    const logo = el('h1', 'kb-logo', ...'Kissenburg'.split('').map((c, i) => { const s = el('span', '', c); s.style.setProperty('--n', String(i)); return s; })); logo.setAttribute('aria-label', 'Kissenburg');
    const next = p.next, label = run ? (run.kind === 'karte' ? missionOf(run.id).name : `Traumturm, Etage ${run.floor}`) : p.finished ? 'Alle Karten' : next.name;
    this.show(el('div', 'kb-title', el('header', '', back), logo, el('div', 'kb-gap'),
      el('div', 'kb-foot',
        el('div', 'kb-main-keys', this.key(el('span', 'kb-two', el('small', '', run ? 'Weiterspielen' : p.done ? (p.finished ? 'Schnuffel ist wieder da' : 'Nächstes Abenteuer') : 'Das Abenteuer beginnt'), label), () => (run ? this.hooks.resume() : p.done ? this.map(p.finished ? undefined : next.id) : this.hooks.start('z1', false, ['oskar', 'lotte'])), 'big'), run && this.key('Karte', () => this.map(), 'quiet')),
        el('nav', 'kb-navs', !run && nav('Karte', 'krone', () => this.map()), nav('Truppe', 'tatze', () => this.team(), talent), nav('Näh-Ecke', 'nadel', () => this.shop(), shop), nav('Traum\u00ADturm', 'turm', () => (p.towerOpen ? this.towerPage() : this.toast('Öffnet nach Rappel, dem Wecker')), false, !p.towerOpen), nav('Kopf\u00ADnüsse', 'nuss', () => (p.won('z2') ? this.nutPage() : this.toast('Öffnet, wenn Rums frei ist')), false, !p.won('z2')), nav('Buch', 'buch', () => this.book(p.talks.length ? 'freunde' : 'regeln'), p.talks.length > 0)))));
  }
  private show(e: HTMLElement) { this.layers.page.replaceChildren(e); }
  private page(title: string, side: Kid, ...kids: Kid[]) {
    this.place = 'page';
    const list = el('div', 'kb-list', ...kids);
    this.show(el('div', 'kb-page', el('header', '', named(button('kb-x', this.tap(() => this.hooks.home(), 'zurueck'), icon('zurueck', 33)), 'Zurück'), el('h2', '', title), side), list));
    return list;
  }
  private purse() { return named(el('span', 'kb-purse', icon('knopf', 22), this.progress.data.buttons), `${this.progress.data.buttons} Knöpfe`); }

  /* ----------------------------------------------------------- quilt map */
  map(open?: string) {
    const p = this.progress;
    const list = this.page('Die Flickendecke', el('span', 'kb-purse', icon('stern', 22), `${p.stars}`), ...CHAPTER_ORDER.map((c) => {
      const ms = MISSIONS.filter((m) => m.chapter === c), any = p.open(ms[0].id);
      return el('section', `kb-strip ${c}${any ? '' : ' shut'}`, el('h3', '', any ? CHAPTERS[c].name : '???', el('small', '', any ? CHAPTERS[c].text : 'Noch zu dunkel')), el('div', 'kb-patches', ...ms.map((m) => {
        const can = p.open(m.id), won = p.won(m.id), n = missionIndex(m.id) + 1;
        return named(button(`kb-patch${won ? ' won' : ''}${can ? '' : ' shut'}${!won && can ? ' next' : ''}`, this.tap(() => (can ? this.mission(m.id) : this.toast('Erst das Feld davor')), can ? 'wahl' : 'nein'), can ? (m.goal.t === 'boss' ? face(m.goal.kind, 44) : el('b', '', n)) : icon('schloss', 22), can && stars(starsOf(p.data.stars[m.id]), 14.67), p.data.hard[m.id] ? el('i', 'kb-gold') : null), `${n}, ${m.name}`);
      })));
    }));
    if (open) this.mission(open); else requestAnimationFrame(() => list.querySelector('.next')?.scrollIntoView({ block: 'center' }));
  }
  private foesOf(m: Mission) { return [...new Set([...Object.values(m.who ?? {}).map(([k]) => k), ...(m.waves ?? []).flatMap((w) => w.foes.map(([k]) => k))])].filter((k) => k !== 'stecker'); }
  mission(id: string, keep = false) {
    const p = this.progress, m = missionOf(id), choice = p.choice(m), fixed = !!m.cast && !p.won(id); if (!keep) { this.squad = p.squadFor(m); this.hard = false; }
    const need = Math.min(m.squad, fixed ? m.cast!.length : choice.length), bits = starsOf((this.hard ? p.data.hard : p.data.stars)[id]);
    this.card(el('div', `kb-card kb-mission ${m.chapter}`, this.closer(), el('small', 'kb-over', `${CHAPTERS[m.chapter].name}, ${missionIndex(id) % 4 + 1}. Feld`), el('h2', '', m.name), el('p', '', m.about),
      el('div', 'kb-goal', icon('haken', 22), goalText(m)),
      el('ul', 'kb-wishes', ...['Geschafft', 'Niemand musste ausruhen', `In höchstens ${m.par} Runden`].map((t, i) => el('li', bits[i] ? 'on' : '', icon(bits[i] ? 'stern' : 'sternleer', 22), t))),
      el('div', 'kb-line', el('small', '', `Stufe ${m.level + (this.hard ? 2 : 0)}`), ...this.foesOf(m).map((k) => named(face(k, 37.3), nameOf(k)))),
      this.squadPick(choice, need, fixed ? m.cast! : null, () => this.mission(id, true)),
      p.won(id) && button(`kb-hard${this.hard ? ' on' : ''}`, this.tap(() => { this.hard = !this.hard; this.mission(id, true); }, 'wahl'), icon('krone', 22), this.hard ? 'Schwer: Gegner sind stärker' : 'Normal, tippe für Schwer'),
      this.key('Los geht’s!', () => { if (this.squad.length < need && !fixed) return this.toast(`Noch ${need - this.squad.length} Platz frei`); this.card(null); this.hooks.start(id, this.hard, fixed ? m.cast! : this.squad); }, 'big')));
  }
  private squadPick(choice: HeroId[], need: number, cast: HeroId[] | null, redo: () => void) {
    const p = this.progress, on = cast ?? this.squad;
    return el('div', 'kb-squad', el('small', '', cast ? 'Diesmal gehen' : choice.length <= need ? 'Es kommen alle mit' : `Wer kommt mit? ${on.length} von ${need}`), el('div', 'kb-heads', ...(cast ?? choice).map((h) => named(button(`kb-head${on.includes(h) ? ' on' : ''}`, this.tap(() => {
      if (cast || choice.length <= need) return; const s = this.squad; if (s.includes(h)) this.squad = s.filter((x) => x !== h); else { if (s.length >= need) s.shift(); this.squad = [...s, h]; } redo();
    }, 'wahl'), face(h, 46.7), el('small', '', p.hero(h).level)), `${HEROES[h].name}, Stufe ${p.hero(h).level}`))));
  }
  private closer(run?: () => void) { return named(button('kb-x kb-close', this.tap(run ?? (() => this.card(null)), 'zurueck'), '×'), 'Schließen'); }

  /* ----------------------------------------------------------- squad page */
  team(who?: HeroId) {
    const p = this.progress; if (who) this.who = who; else { const w = p.team.find((h) => p.pending(h) >= 0); if (w) this.who = w; } if (!p.team.includes(this.who)) this.who = 'oskar';
    const id = this.who, d = HEROES[id], g = p.hero(id), f = figures(id, g.level, g.talents, g.patches), stat = (pic: string, name: string, n: number) => el('span', 'kb-stat', icon(pic, 22), el('b', '', n), el('small', '', name));
    const wide = el('div', 'kb-heads kb-tabs', ...p.team.map((h) => named(button(`kb-head${h === id ? ' on' : ''}`, this.tap(() => this.team(h), 'wahl'), face(h, 46.7), el('small', '', p.hero(h).level), p.pending(h) >= 0 && el('b', 'kb-dot')), HEROES[h].name)));
    const card = el('section', 'kb-sheet kb-person', el('div', 'kb-big', face(id, 112)), el('div', 'kb-words', el('h3', '', d.name), el('small', '', `${d.what}, ${d.role}`), el('p', '', d.about), el('div', 'kb-xp', el('b', '', `Stufe ${g.level}`), bar(g.level >= 15 ? 1 : g.xp / 100, 'xp'))),
      el('div', 'kb-statrow', stat('watte', 'Watte', f.max), stat('tatze', 'Kraft', f.atk), stat('schild', 'Fell', f.def), stat('schritt', 'Schritte', f.move)));
    const skills = el('section', 'kb-sheet', el('h4', '', 'Kunststücke'), ...d.skills.map((s) => { const k = SKILLS[s], has = (k.level ?? 0) <= g.level; return el('div', `kb-item${has ? '' : ' shut'}`, icon(has ? k.icon : 'schloss', 33), el('div', 'kb-words', el('strong', '', k.name), el('small', '', has ? k.text : `Ab Stufe ${k.level}`), has && el('small', 'kb-dim', `${span(k)}${k.cd ? `, alle ${k.cd} Runden` : ''}`))); }));
    const talents = el('section', 'kb-sheet', el('h4', '', 'Talente', el('small', '', 'Du kannst sie jederzeit umtauschen')), ...d.talents.map((pair, i) => { const open = g.level >= TALENT_LEVELS[i], now = g.talents[i]; return el('div', 'kb-pair', ...(open ? pair.map((t, n) => button(`kb-talent${now === n ? ' on' : ''}${now === 0 || now === 1 ? '' : ' new'}`, this.tap(() => { p.talent(id, i, n); this.keep(() => this.team(id)); }, 'stufe'), el('strong', '', t.name), el('small', '', t.text))) : [el('small', 'kb-later', icon('schloss', 22), `Ab Stufe ${TALENT_LEVELS[i]}`)])); }));
    const sewn = el('section', 'kb-sheet', el('h4', '', 'Flicken'), el('div', 'kb-pair', ...[0, 1].map((n) => { const x = g.patches[n]; if (n >= p.slots(id)) return el('small', 'kb-later', icon('schloss', 22), 'Ab Stufe 6'); return button('kb-slot', this.tap(() => this.pickPatch(id, n), 'wahl'), x ? this.patch(x, 40) : el('i', 'kb-swatch empty', '+'), el('span', 'kb-words', el('strong', '', x ? PATCHES[x].name : 'Frei'), el('small', '', x ? PATCHES[x].text : 'Hier passt ein Flicken hin'))); })));
    this.page('Truppe', this.purse(), wide, card, talents, sewn, skills);
  }
  /** Redraws a page without losing the scroll position. */
  private keep(run: () => void) { const y = this.root.querySelector('.kb-list')?.scrollTop ?? 0; run(); const l = this.root.querySelector('.kb-list'); if (l) l.scrollTop = y; }
  private patch(id: string, size: number) { const s = el('i', 'kb-swatch'); s.style.setProperty('--c', PATCHES[id].color); s.style.setProperty('--s', `${size}px`); return s; }
  private pickPatch(h: HeroId, slot: number) {
    const p = this.progress, mine = p.shelf().filter((x) => x.mine), now = p.hero(h).patches[slot];
    this.card(el('div', 'kb-card', this.closer(), el('h2', '', 'Welcher Flicken?'), !mine.length && el('p', '', 'Noch keiner da. In der Näh-Ecke gibt es welche für Knöpfe.'), !mine.length && this.key('Zur Näh-Ecke', () => { this.card(null); this.shop(); }),
      el('div', 'kb-scroll', ...mine.map((x) => button(`kb-item tap${now === x.id ? ' on' : ''}`, this.tap(() => { p.sew(h, slot, now === x.id ? null : x.id); this.card(null); this.keep(() => this.team(h)); }, 'naehen'), this.patch(x.id, 40), el('span', 'kb-words', el('strong', '', x.name), el('small', '', x.text)), x.on && face(x.on, 37.3)))),
      now && this.key('Abtrennen', () => { p.sew(h, slot, null); this.card(null); this.keep(() => this.team(h)); }, 'quiet')));
  }

  /* ------------------------------------------------------------------ shop */
  shop() {
    const p = this.progress, all = p.shelf(), later = all.filter((x) => !x.open).length;
    this.page('Näh-Ecke', this.purse(), el('p', 'kb-note', 'Knöpfe liegen auf den Karten, und für jeden neuen Stern gibt es einen dazu.'), ...all.filter((x) => x.open).map((x) => {
      const buy = x.mine ? button('kb-buy have', this.tap(() => this.wear(x.id), 'wahl'), x.on ? face(x.on, 37.3) : 'Annähen') : named(button(`kb-buy${x.cost > p.data.buttons ? ' poor' : ''}`, () => { if (p.buy(x.id)) { this.hooks.sound('naehen'); this.keep(() => this.shop()); this.wear(x.id); } else { this.hooks.sound('nein'); this.toast(`Dir fehlen ${x.cost - p.data.buttons} Knöpfe`); } }, icon('knopf', 22), x.cost), `${x.name} für ${x.cost} Knöpfe`);
      return el('div', `kb-sheet kb-item${x.mine ? ' mine' : ''}`, this.patch(x.id, 48), el('div', 'kb-words', el('strong', '', x.name), el('small', '', x.text)), buy);
    }), later > 0 && el('p', 'kb-note', `${later} weitere Flicken kommen mit den nächsten Karten.`));
  }
  private wear(id: string) {
    const p = this.progress, on = p.team.find((h) => p.hero(h).patches.includes(id)), x = PATCHES[id];
    this.card(el('div', 'kb-card', this.closer(), this.patch(id, 64), el('h2', '', x.name), el('p', '', `${x.text}. Wer bekommt ihn?`), el('div', 'kb-heads', ...p.team.map((h) => named(button(`kb-head${h === on ? ' on' : ''}`, this.tap(() => { const full = p.hero(h).patches.length >= p.slots(h); if (h === on) p.sew(h, p.hero(h).patches.indexOf(id), null); else p.sew(h, full ? p.slots(h) - 1 : p.hero(h).patches.length, id); this.card(null); this.keep(() => this.shop()); }, 'naehen'), face(h, 46.7), el('small', '', `${p.hero(h).patches.length}/${p.slots(h)}`)), HEROES[h].name))), el('small', 'kb-dim', 'Jeden Flicken gibt es einmal. Ab Stufe 6 passen zwei auf eine Figur.')));
  }

  /* ----------------------------------------------------------------- tower */
  towerPage(keep = false) {
    const p = this.progress, need = Math.min(4, p.team.length); if (!keep) this.squad = [...p.data.squad.filter((h) => p.team.includes(h)), ...p.team.filter((h) => !p.data.squad.includes(h))].slice(0, need);
    this.page('Traumturm', this.purse(), el('section', 'kb-sheet kb-dream', icon('turm', 66), el('h3', '', p.data.tower.best ? `Höchste Etage: ${p.data.tower.best}` : 'Noch nie bestiegen'), el('p', '', 'Wenn alle schlafen, träumen sie sich höher und höher. Jede Etage sieht anders aus, nach jeder gibt es ein Geschenk, und jede fünfte bewacht ein Boss.'),
      el('ul', 'kb-wishes', el('li', '', icon('watte', 22), 'Watte bleibt, wie sie ist. Zwischen den Etagen kommt die Hälfte dazu.'), el('li', '', icon('knopf', 22), 'Ein Knopf für jede neue Etage.'), el('li', '', icon('tatze', 22), 'Alle sind so stark, wie es die Etage braucht. Talente und Flicken zählen.'))),
      el('section', 'kb-sheet', this.squadPick(p.team, need, null, () => this.keep(() => this.towerPage(true)))), this.key('Einschlafen', () => (this.squad.length < need ? this.toast(`Noch ${need - this.squad.length} Platz frei`) : this.hooks.tower(this.squad)), 'big'));
  }
  presents(ids: string[], floor: number, notes: Kid[], pick: (id: string) => void) {
    this.card(el('div', 'kb-card kb-dream', el('small', 'kb-over', `Etage ${floor} geschafft`), el('h2', '', 'Such dir ein Geschenk aus'), ...notes, ...ids.map((id) => button('kb-item tap', this.tap(() => { this.card(null); pick(id); }, 'stufe'), icon(BOONS[id].icon, 44), el('span', 'kb-words', el('strong', '', BOONS[id].name), el('small', '', BOONS[id].text))))));
  }

  /* --------------------------------------------------------------- riddles */
  nutPage() {
    const p = this.progress, done = p.data.nuts, can = (q: Nut) => q.squad.every((h) => p.team.includes(h)), next = NUTS.find((q) => can(q) && !done.includes(q.id));
    const list = this.page('Kopfnüsse', named(el('span', 'kb-purse', icon('nuss', 22), `${done.length}/${NUTS.length}`), `${done.length} von ${NUTS.length} geknackt`),
      el('p', 'kb-note', 'Eine Runde, keine zweite: Räumt alles weg, bevor die Staubbande dran ist. Zurücknehmen geht so oft du magst, und für jede Nuss gibt es einen Knopf.'),
      ...NUT_GROUPS.map((name, g) => el('section', `kb-strip kb-nuts ${['tisch', 'bad', 'bett'][g]}`, el('h3', '', name), el('div', 'kb-patches', ...NUTS.slice(g * PER_GROUP, (g + 1) * PER_GROUP).map((q) => {
        const ok = can(q), won = done.includes(q.id), who = q.squad.find((h) => !p.team.includes(h));
        return named(button(`kb-patch${won ? ' won' : ''}${ok ? '' : ' shut'}${q === next ? ' next' : ''}`, this.tap(() => (ok ? this.hooks.nut(q.id) : this.toast(who === 'schnuffel' ? 'Dafür fehlt noch jemand Wichtiges' : 'Dafür fehlt noch jemand aus der Truppe')), ok ? 'wahl' : 'nein'), ok ? el('b', '', q.n) : icon('schloss', 22), ok && el('span', 'kb-crew', ...q.squad.map((h) => face(h, 22)))), `${q.n}, ${q.name}${won ? ', geknackt' : ''}`);
      })))));
    requestAnimationFrame(() => list.querySelector('.next')?.scrollIntoView({ block: 'center' }));
  }
  cracked(q: Nut, fresh: boolean, on: () => void, home: () => void) {
    const more = q.n < NUTS.length;
    this.card(el('div', 'kb-card kb-win', el('small', 'kb-over', `Kopfnuss ${q.n}`), icon('nuss', 88), el('h2', '', 'Geknackt!'), el('p', '', q.name), fresh && el('div', 'kb-loot', icon('knopf', 33), '1 Knopf dazu'), el('div', 'kb-keys', this.key('Alle Nüsse', home, more ? 'quiet' : 'big'), more && this.key('Nächste', on, 'big'))));
  }

  /* --------------------------------------------------------------- friends */
  private hearts(n: number, size = 22) { return named(el('span', 'kb-hearts', ...[0, 1, 2].map((i) => { const h = icon('herz', size); if (i >= n) h.classList.add('off'); return h; })), `${n} von 3 Herzen`); }
  /** The talk of a pair, with a card in front. */
  async chat(pair: Pair) { await this.talk(pair.lines); this.progress.heard(pair.id); }
  private friends(tabs: HTMLElement) {
    const p = this.progress, all = PAIRS.filter((x) => p.team.includes(x.a) && p.team.includes(x.b)), of = (x: Pair) => p.data.bonds[x.id] ?? 0;
    this.page('Buch', named(el('span', 'kb-purse', icon('herz', 22), all.reduce((n, x) => n + p.hearts(x.id), 0)), 'Herzen'), tabs,
      el('p', 'kb-note', 'Wer zusammen loszieht, sich hilft und Gegner in die Zange nimmt, wird befreundet. Ab einem Herz schlägt der Freund in der Zange mit zu.'),
      ...[...all].sort((a, b) => of(b) - of(a)).map((x) => {
        const n = p.hearts(x.id), fresh = n > 0 && !p.data.heard.includes(x.id), goal = HEARTS[Math.min(2, n)], from = n ? HEARTS[n - 1] : 0;
        return named(button(`kb-sheet kb-item kb-bond${n ? '' : ' shut'}`, this.tap(() => { if (!n) return this.toast('Zieht erst ein paarmal zusammen los'); void this.chat(x).then(() => { if (this.place === 'page') this.keep(() => this.book('freunde')); }); }, n ? 'blaettern' : 'nein'),
          face(x.a, 46.7), face(x.b, 46.7), el('span', 'kb-words', el('strong', '', n ? x.name : `${HEROES[x.a].name} und ${HEROES[x.b].name}`), this.hearts(n), n < 3 && bar((of(x) - from) / (goal - from), 'love')), fresh && el('b', 'kb-dot')), `${HEROES[x.a].name} und ${HEROES[x.b].name}, ${n} von 3 Herzen${fresh ? ', neues Gespräch' : ''}`);
      }));
  }

  /* ------------------------------------------------------------------ book */
  book(tab: 'regeln' | 'freunde' | 'gegner' | 'boden' = 'regeln', who?: FoeId) {
    const p = this.progress, tabs = el('div', 'kb-tabrow', ...([['regeln', 'Kniffe'], ['freunde', 'Freunde'], ['gegner', 'Gegner'], ['boden', 'Gelände']] as const).map(([id, name]) => button(`kb-tab${id === tab ? ' on' : ''}`, this.tap(() => this.book(id), 'blaettern'), name, id === 'freunde' && p.talks.length > 0 && el('b', 'kb-dot'))));
    if (tab === 'freunde') return this.friends(tabs);
    const row = (pic: string, name: string, text: string) => el('div', 'kb-sheet kb-item', icon(pic, 33), el('div', 'kb-words', el('strong', '', name), el('small', '', text)));
    if (tab === 'regeln') return void this.page('Buch', null, tabs, row('wirbel', 'Zange', 'Steht auf der anderen Seite des Gegners ein Freund, trifft jeder Hieb 25 % härter.'), row('herz', 'Zu zweit', 'Sind die beiden in der Zange befreundet, schlägt der Freund bei einfachen Angriffen gleich mit zu.'), row('sprung', 'Höhe', 'Von oben 25 % mehr Schaden und 1 Feld mehr Reichweite, von unten 25 % weniger Schaden.'), row('schubsen', 'Schubsen', 'Wer gegen etwas knallt, nimmt Schaden. Wer vom Rand fällt, ist weg.'), row('tatze', 'Gegenwehr', 'Auf einfache Angriffe folgt eine halbe Antwort, wenn der Gegner dich erreicht. Auf Kunststücke nicht.'), row('gefahr', 'Rote Felder', 'Dort kracht es in der nächsten Gegnerrunde. Auch Gegner können hineingeschubst werden.'), row('turm', 'Klötzchentürme', 'Hau sie um. Sie fallen von dir weg und treffen zwei Felder.'), row('strom', 'Wasser und Strom', 'Wer nass ist oder in einer Pfütze steht, spürt Strom 50 % stärker.'), row('schild', 'Fell', 'Fell zieht vom Schaden ab. Mondmagie beachtet nur die Hälfte davon.'), row('zurueck', 'Zurück', 'Innerhalb deiner Runde kannst du alles beliebig oft zurücknehmen.'));
    if (tab === 'boden') return void this.page('Buch', null, tabs, ...Object.values(TILES).filter((t) => t.name !== 'Boden').map((t) => el('div', 'kb-sheet kb-item', el('div', 'kb-words', el('strong', '', t.name), el('small', '', t.text)))), el('div', 'kb-sheet kb-item', el('div', 'kb-words', el('strong', '', 'Bücherstapel'), el('small', '', 'Eine Stufe hoch kommt jeder. Zwei Stufen schaffen nur Kletterer und wer fliegt.'))));
    const id = who ?? p.data.met[0], d = id && FOES[id];
    this.page('Buch', el('span', 'kb-purse', `${p.data.met.filter((f) => f !== 'stecker').length}/${FOE_ORDER.length - 1}`), tabs, d ? el('section', 'kb-sheet kb-person', el('div', 'kb-big', face(id, 112)), el('div', 'kb-words', el('h3', '', d.name), el('p', '', d.about), ...d.skills.map((s) => el('small', '', `${SKILLS[s].name}: ${[span(SKILLS[s]), SKILLS[s].text].filter(Boolean).join('. ')}`)))) : el('p', 'kb-note', 'Noch niemanden getroffen.'),
      el('div', 'kb-grid', ...FOE_ORDER.filter((f) => f !== 'stecker').map((f) => { const met = p.data.met.includes(f); return named(button(`kb-foe${met ? '' : ' unknown'}${f === id ? ' on' : ''}`, this.tap(() => met && this.keep(() => this.book('gegner', f)), met ? 'wahl' : 'nein'), face(f, 56)), met ? FOES[f].name : 'Unbekannt'); })));
  }

  /* ----------------------------------------------------------------- cards */
  card(e: HTMLElement | null) { this.layers.card.replaceChildren(...(e ? [e] : [])); this.layers.card.classList.toggle('open', !!e); }
  get covered() { return this.layers.card.classList.contains('open') || this.layers.talk.classList.contains('open'); }
  toast(text: string) { const t = el('div', 'kb-toast', text); this.layers.toast.replaceChildren(t); clearTimeout(this.toastTimer); this.toastTimer = window.setTimeout(() => t.remove(), 1900); }
  banner(text: string, cls = '') { const t = el('div', `kb-banner ${cls}`, el('span', '', text)); this.layers.toast.replaceChildren(t); clearTimeout(this.toastTimer); this.toastTimer = window.setTimeout(() => t.remove(), 1050); }

  /** Cuts a conversation off, for example when the player leaves. */
  private hush() { this.layers.talk.classList.remove('open'); this.layers.talk.replaceChildren(); }
  /** Speech, one tap per line. */
  talk(lines: Line[]): Promise<void> {
    if (!lines.length) return Promise.resolve();
    return new Promise((done) => {
      const layer = this.layers.talk; let i = 0, chars = 0, timer = 0;
      const close = () => { clearInterval(timer); layer.classList.remove('open'); layer.replaceChildren(); done(); };
      const draw = () => {
        const [who, text] = lines[i], name = who === 'alle' ? 'Alle' : nameOf(who), foe = who !== 'alle' && isFoe(who), words = el('p', ''), rest = el('span', 'kb-rest', text); words.append(rest); chars = 0;
        const box = button(`kb-talk${foe ? ' foe' : ''}`, next, who !== 'alle' && face(who, 84), el('div', 'kb-words', el('strong', '', name), words), el('i', 'kb-more', '▾'));
        layer.replaceChildren(box, button('kb-skip', this.tap(close, 'zurueck'), 'Überspringen'));
        clearInterval(timer); timer = window.setInterval(() => { chars += 2; if (chars % 6 === 0) this.hooks.sound('reden'); words.replaceChildren(text.slice(0, chars), el('span', 'kb-rest', text.slice(chars))); if (chars >= text.length) clearInterval(timer); }, 28);
      };
      const next = () => { const text = lines[i][1]; if (chars < text.length) { chars = text.length; clearInterval(timer); layer.querySelector('p')?.replaceChildren(text); return; } if (++i >= lines.length) return close(); this.hooks.sound('blaettern'); draw(); };
      layer.classList.add('open'); draw();
    });
  }
  /** Shows a card and waits for its button. */
  tell(label: string, ...kids: Kid[]): Promise<void> { return new Promise((done) => this.card(el('div', 'kb-card', ...kids, this.key(label, () => { this.card(null); done(); }, 'big')))); }
  joined(h: HeroId) { const d = HEROES[h]; this.hooks.sound('befreit'); return this.tell('Willkommen!', el('small', 'kb-over', 'Neu in der Truppe'), face(h, 112), el('h2', '', d.name), el('p', '', `${d.what}, ${d.role}`), el('p', 'kb-dim', d.about), el('div', 'kb-line', ...d.skills.slice(0, 2).map((s) => el('span', 'kb-chip', icon(SKILLS[s].icon, 22), SKILLS[s].name)))); }
  chooseTalent(h: HeroId, i: number): Promise<number> {
    return new Promise((done) => this.card(el('div', 'kb-card', el('small', 'kb-over', `${HEROES[h].name} hat etwas gelernt`), face(h, 84), el('h2', '', 'Welches Talent?'), ...HEROES[h].talents[i].map((t, n) => button('kb-talent new', this.tap(() => { this.card(null); done(n); }, 'stufe'), el('strong', '', t.name), el('small', '', t.text))), el('small', 'kb-dim', 'Umtauschen geht jederzeit in der Truppe.'))));
  }
  result(o: { name: string; stars: boolean[]; round: number; par: number; buttons: number; team: { id: HeroId; level: number; xp: number; up: boolean }[]; hearts: { pair: Pair; hearts: number }[]; again: () => void; on: () => void; last: boolean }) {
    this.card(el('div', 'kb-card kb-win', el('small', 'kb-over', o.name), el('h2', '', 'Geschafft!'), el('div', 'kb-bigstars', ...o.stars.map((on, i) => { const s = icon(on ? 'stern' : 'sternleer', 66); s.style.setProperty('--n', String(i)); if (on) window.setTimeout(() => this.hooks.sound('stern'), 250 + i * 260); return s; })),
      el('ul', 'kb-wishes', ...['Geschafft', 'Niemand musste ausruhen', `${o.round} von höchstens ${o.par} Runden`].map((t, i) => el('li', o.stars[i] ? 'on' : '', icon(o.stars[i] ? 'haken' : 'sternleer', 22), t))), o.buttons > 0 && el('div', 'kb-loot', icon('knopf', 33), `${o.buttons} ${o.buttons === 1 ? 'Knopf' : 'Knöpfe'} dazu`),
      el('div', 'kb-gains', ...o.team.map((h) => el('span', h.up ? 'up' : '', face(h.id, 46.7), el('small', '', h.up ? `Stufe ${h.level}!` : `Stufe ${h.level}`), bar(h.xp / 100, 'xp')))), o.hearts.length > 0 && el('div', 'kb-closer', ...o.hearts.slice(0, 3).map((x) => named(el('span', '', face(x.pair.a, 37.3), this.hearts(x.hearts), face(x.pair.b, 37.3)), `${HEROES[x.pair.a].name} und ${HEROES[x.pair.b].name} sind sich näher`))), el('div', 'kb-keys', this.key('Noch mal', o.again, 'quiet'), this.key(o.last ? 'Zur Kissenburg' : 'Weiter', o.on, 'big'))));
  }
  lost(o: { name: string; why: string; rewind: (() => void) | null; again: () => void; home: () => void }) {
    this.card(el('div', 'kb-card', el('small', 'kb-over', o.name), el('h2', '', 'Kurze Verschnaufpause'), el('p', '', o.why), el('p', 'kb-dim', 'Was alle gelernt haben, bleibt.'), o.rewind && this.key('Zwei Runden zurück', o.rewind, 'big'), this.key('Von vorn', o.again, o.rewind ? 'quiet' : 'big'), this.key('Zur Kissenburg', o.home, 'quiet')));
  }
  awake(floor: number, record: boolean, home: () => void, again: () => void) { this.card(el('div', 'kb-card kb-dream', el('small', 'kb-over', 'Traumturm'), icon('schlaf', 66), el('h2', '', 'Aufgewacht!'), el('p', '', record ? `Neuer Rekord: Etage ${floor}!` : `Du warst auf Etage ${floor}.`), this.key('Noch einmal einschlafen', again, 'big'), this.key('Zur Kissenburg', home, 'quiet'))); }

  /* ------------------------------------------------------------------- hud */
  private hideHud() { this.layers.hud.replaceChildren(); this.hudKey = this.rowKey = ''; this.parts = {}; }
  battle() {
    this.place = 'battle'; this.layers.page.replaceChildren(); this.hideHud(); this.hush();
    const part = (n: string, cls: string) => (this.parts[n] = el('div', cls));
    this.layers.hud.append(part('top', 'kb-top'), part('boss', 'kb-boss'), part('tip', 'kb-tip'), el('div', 'kb-panel', part('main', 'kb-main'), part('row', 'kb-row')));
  }
  /** Edges the panels cover, in CSS pixels. */
  edges(wide: boolean) {
    const r = this.root.getBoundingClientRect(), panel = this.root.querySelector('.kb-panel')?.getBoundingClientRect(), top = this.parts.top?.getBoundingClientRect(); if (!panel || !top) return { top: 0, right: 0, bottom: 0, left: 0 };
    return wide ? { top: 0, right: r.right - panel.left, bottom: 0, left: 0 } : { top: Math.max(top.bottom, this.parts.boss.getBoundingClientRect().bottom) - r.top, right: 0, bottom: r.bottom - panel.top, left: 0 };
  }
  hud(h: Hud) {
    if (!this.parts.top) return;
    const { b } = h, { s } = b, units = h.order.map((id) => b.unit(id)).filter((u): u is Unit => !!u), boss = s.units.find((u) => u.boss);
    const key = JSON.stringify([h.busy, h.speed, h.threat, h.undo, h.hero && [h.hero.id, h.hero.hp, h.hero.acted, h.hero.moved, h.hero.cd, h.hero.fx, h.hero.level], h.skill, h.targets, h.forecast, h.planned, h.info && [h.info.id, h.info.hp, h.info.fx], h.tile, h.tip, h.point, s.phase]);
    const row = JSON.stringify([units.map((u) => [u.id, u.hp, u.acted, u.shield, u.level]), h.hero?.id, h.busy, h.point, s.round, b.tally(), boss?.hp, s.units.length, s.got]);
    if (row !== this.rowKey) {
      this.rowKey = row; const free = units.filter((u) => !u.acted).length;
      this.parts.top.replaceChildren(button('kb-chip kb-goalchip', this.tap(() => this.toast(goalText(b.m))), icon('haken', 22), goalChip(b)), h.nut ? '' : named(el('span', `kb-chip${s.round > b.m.par ? ' late' : ''}`, icon('uhr', 22), `${s.round}/${b.m.par}`), `Runde ${s.round}, drei Sterne bis Runde ${b.m.par}`), s.got.knopf ? el('span', 'kb-chip', icon('knopf', 22), s.got.knopf) : '');
      this.parts.boss.replaceChildren(...(boss ? [face(boss.kind, 37.3), el('span', '', el('small', '', nameOf(boss.kind)), bar(boss.hp / boss.max, 'boss'))] : [])); this.parts.boss.classList.toggle('on', !!boss);
      this.parts.row.replaceChildren(el('div', 'kb-heads', ...units.map((u) => { const low = u.hp / u.max < 0.35, x = named(button(`kb-head${u.id === h.hero?.id ? ' on' : ''}${u.acted ? ' done' : ''}`, this.tap(() => this.hooks.hero(u.id), 'wahl'), face(u.kind, 46.7), bar(u.hp / u.max, low ? 'low' : '')), `${nameOf(u.kind)}, ${u.hp} von ${u.max} Watte${u.acted ? ', fertig' : ''}`); return x; })),
        button(`key kb-end${free || h.busy ? '' : ' ready'}${h.point === 'end' ? ' point' : ''}`, this.tap(this.hooks.endRound, h.nut ? 'zurueck' : 'tap'), h.nut ? 'Von vorn' : h.busy && s.phase !== 'hero' ? '…' : 'Runde beenden'));
      (this.parts.row.querySelector('.kb-end') as HTMLButtonElement).disabled = h.busy;
    }
    if (key === this.hudKey) return;
    this.hudKey = key;
    this.parts.tip.replaceChildren(...(h.tip ? [el('span', '', h.tip)] : [])); this.parts.tip.classList.toggle('on', !!h.tip);
    const tools = (few: boolean) => { const t = (pic: string, name: string, run: () => void, o: { on?: boolean; off?: boolean } = {}) => { const x = named(button(`kb-tool${o.on ? ' on' : ''}`, this.tap(run), icon(pic, 22), !few && el('span', '', name)), name); x.disabled = !!o.off; return x; }; return [t('zurueck', 'Zurück', this.hooks.undo, { off: !h.undo || h.busy }), ...(few ? [] : [h.nut ? t('herz', 'Tipp', this.hooks.clue, { off: h.busy }) : t('gefahr', 'Gefahr', this.hooks.threat, { on: h.threat }), t('uhr', `Tempo ${h.speed}`, this.hooks.speed, { on: h.speed > 1 })])]; };
    const main = this.parts.main;
    if (h.forecast && h.hero && h.skill) {
      const k = b.skill(h.hero, h.skill);
      main.replaceChildren(el('div', 'kb-fore', el('div', 'kb-forehead', icon(k.icon, 33), el('strong', '', k.name), h.tag && el('small', 'kb-bonus', h.tag)), el('div', 'kb-outs', ...h.forecast.map((o) => el('span', `kb-out${o.self ? ' self' : ''}${o.after <= 0 ? ' gone' : ''}`, face(o.kind, 37.3), el('b', '', o.after <= 0 ? (isHero(o.kind) ? 'K. o.' : 'Weg!') : o.after === o.before ? '–' : `${o.after > o.before ? '+' : ''}${o.after - o.before}`), ...o.notes.map((n) => el('small', '', n)))), !h.forecast.length && el('small', 'kb-dim', 'Trifft gerade niemanden'))),
        el('div', 'kb-keys', this.key('Lieber nicht', this.hooks.cancel, 'quiet', 'zurueck'), this.key('Los!', this.hooks.go, `big${h.point === 'go' ? ' point' : ''}`)));
    } else if (h.hero) {
      const u = h.hero, k = h.skill ? b.skill(u, h.skill) : null, first = h.skill === u.skills[0];
      main.replaceChildren(el('div', 'kb-who', el('strong', '', nameOf(u.kind)), el('small', '', k && !first ? `${k.text}${h.targets ? '' : ' Hier ist niemand in Reichweite.'}` : u.acted ? 'Ist für diese Runde fertig' : `Stufe ${u.level}   Watte ${u.hp}/${u.max}   Kraft ${u.atk}   Fell ${u.def}`), ...this.effects(u)),
        el('div', 'kb-skills', ...u.skills.map((id, i) => { const q = b.skill(u, id), wait = u.cd[id] ?? 0, x = named(button(`kb-skill${id === h.skill ? ' on' : ''}${wait ? ' wait' : ''}${h.point === 'skill' && i === 1 ? ' point' : ''}`, this.tap(() => this.hooks.skill(id), 'wahl'), icon(q.icon, 33), el('small', '', q.name), wait > 0 && el('b', '', wait)), `${q.name}${wait ? `, wieder in ${wait} Runden` : ''}`); x.disabled = u.acted || h.busy || s.phase !== 'hero'; return x; }), el('div', 'kb-sidekeys', ...tools(true), h.nut ? named(button('kb-tool', this.tap(this.hooks.clue), icon('herz', 22)), 'Tipp') : named(button('kb-tool', this.tap(this.hooks.rest), icon('warten', 22)), 'Warten'))));
    } else if (h.info) {
      const u = h.info, d = isFoe(u.kind) ? FOES[u.kind] : null;
      main.replaceChildren(el('div', 'kb-about', face(u.kind, 74.7), el('div', 'kb-words', el('strong', '', nameOf(u.kind), el('small', '', `Stufe ${u.level}`)), el('small', '', `Watte ${u.hp}/${u.max}   Kraft ${u.atk}   Fell ${u.def}   Schritte ${u.move}`), el('small', 'kb-dim', d ? d.about : isFoe(u.kind) ? '' : `${ALLIES[u.kind as keyof typeof ALLIES]?.name ?? ''} braucht euren Schutz`), ...this.effects(u))));
    } else {
      const i = h.tile, t = i !== null ? TILES[s.t[i]] : null, up = i !== null ? s.h[i] : 0, it = i !== null ? s.item[i] : null;
      main.replaceChildren(el('div', 'kb-who', el('strong', '', it ? ITEMS[it] : t ? (up && s.t[i!] === 'boden' ? HEIGHTS[up] : t.name) : s.phase === 'foe' || h.busy ? 'Augenblick …' : units.some((u) => !u.acted) ? (h.nut ? b.m.name : 'Du bist dran') : h.nut ? 'Noch nicht ganz' : 'Alle waren dran'), el('small', '', it === 'keks' ? 'Gibt ein Drittel der Watte zurück' : it ? 'Lauf darüber, um ihn mitzunehmen' : t ? (up && s.t[i!] === 'boden' ? 'Von oben triffst du härter und weiter' : t.text) : h.busy ? 'Tippe, damit es schneller geht' : units.some((u) => !u.acted) ? (h.nut ? 'Alle Gegner weg, in dieser einen Runde' : 'Tippe auf eine Figur oder schau dir einen Gegner an') : h.nut ? 'Nimm etwas zurück oder fang von vorn an' : 'Beende die Runde oder nimm etwas zurück')), el('div', 'kb-tools', ...tools(false)));
    }
  }
  private effects(u: Unit) { const l = (Object.keys(u.fx) as Fx[]).map((f) => el('span', `kb-fx${FX[f].good ? ' good' : ''}`, FX[f].name)); if (u.shield) l.push(el('span', 'kb-fx good', `Polster ${u.shield}`)); return l; }
}
export type { Chapter };
