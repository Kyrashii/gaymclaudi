import './ui.css';
import { DAILY, GOALS, GUESTS, PARTY_CAP, ranking, turnOf, type Party, HEARTS, NEED, TRAIL_PRICE, TRAILS, WORLD_NAMES, keyOf, runPar, unkey, verdict, type Gain, type Key, type Progress, type Run, type TrailId } from '../progress';
import { HOLES, WORLDS } from '../sim/holes';
import type { Treat, WorldId } from '../sim/course';
import { MODS, TRICKS, goalText, trickWorld } from '../sim/tricks';
import type { Sound } from '../sound';
import { SKIN_IDS, SKINS, type SkinId } from '../view/balls';
import type { Art, Icon } from '../view/icons';
import { THEMES } from '../view/theme';

type Kid = Node | string | null | false | undefined;
export function el<T extends keyof HTMLElementTagNameMap>(tag: T, cls = '', ...kids: Kid[]): HTMLElementTagNameMap[T] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...kids.filter((k): k is Node | string => !!k));
  return e;
}
export const strokesText = (n: number) => (n === 1 ? '1 Schlag' : `${n} Schläge`);
const overText = (d: number) => (d === 0 ? 'genau Par' : d < 0 ? `${-d} unter Par` : `${d} über Par`);

export interface Actions {
  sound(s: Sound, pitch?: number): void;
  play(k: Key): void; resume(): void; look(k: Key): void;
  daily(): void; run(): void; trick(i: number): void; party(skins: SkinId[], holes: number): void;
  cups(): void; shop(): void; /** From a test round back to the plan. */ rebuild(): void;
  wear(s: SkinId): void; trail(t: TrailId): void;
  again(): void; tip(): void; overview(on: boolean): void;
}
export interface HudInfo { title: string; sub: string; hearts?: number; /** A line about the special task, and no way to start over. */ task?: string; once?: boolean; /** A match against a rival, and whether the hole can go back to the drawing board. */ duel?: { me: SkinId; foe: SkinId; score: [number, number] }; build?: boolean }

/** Says who is new. A long line of newcomers shares one sentence, or the card grows past a small screen. */
const joins = (l: SkinId[]) => [...l.slice(0, l.length > 3 ? 2 : 3).map((s) => `${SKINS[s].name} rollt jetzt mit!`), ...(l.length > 3 ? [`Und ${l.length - 2} weitere Kugeln!`] : [])];
export class Ui {
  private screen: HTMLElement | null = null; private hudEl: HTMLElement | null = null; private bits: Record<string, HTMLElement> = {};
  private toastEl = el('p', 'kp-toast'); private timer = 0; private coachEl: HTMLElement | null = null;
  onKey: ((code: string) => void) | null = null;

  constructor(readonly root: HTMLElement, readonly art: Art, private p: Progress, readonly act: Actions, readonly haptic: (k: 'tick' | 'bump' | 'cheer') => void) { this.toastEl.setAttribute('role', 'status'); root.append(this.toastEl); }

  show(e: HTMLElement | null) { this.screen?.remove(); this.screen = e; this.onKey = null; if (e) this.root.append(e); }
  close() { this.show(null); }
  icon(name: Icon, z = 1) { const i = el('i', 'kp-i'); i.style.setProperty('--p', `url(${this.art[name]})`); i.style.setProperty('--z', String(z)); return i; }
  ball(id: SkinId, shut = false) { const i = el('i', `kp-ball${shut ? ' shut' : ''}`); i.style.setProperty('--p', `url(${this.art.balls[id]})`); return i; }
  button(label: Kid | Kid[], cls: string, run: () => void, sound: Sound | null = 'tap') { const b = el('button', cls, ...(Array.isArray(label) ? label : [label])); b.type = 'button'; b.onclick = () => { if (sound) this.act.sound(sound); this.haptic('tick'); run(); }; return b; }
  purse() { return el('span', 'kp-purse', this.icon('knopf'), String(this.p.data.buttons)); }
  private starCount() { return el('span', 'kp-purse', this.icon('stern'), String(this.p.stars() + this.p.stars(true))); }
  top(back: () => void, ...more: Kid[]) { return el('header', 'kp-top', this.button('Zurück', 'kp-back', back, 'back'), ...more); }

  /* ------------------------------------------------ title */
  title(o: { resume: string | null; dailyDone: boolean; /** Holes played so far. The menu grows with them. */ starter: number }) {
    const { p } = this, next = p.next(), n = unkey(next), back = el('a', 'kp-back', 'Setzkasten'); back.href = '/';
    const again = () => this.title(o), afford = p.left().length > 0 && p.data.buttons >= p.price;
    // One nudge at a time, the most useful first.
    const hint = !p.data.seen ? '' : p.cupOpen('wiese') && !Object.keys(p.data.cups).length ? 'pokal' : afford ? 'kugel' : !o.dailyDone ? 'tag' : !p.data.tricks.length ? 'trick' : !p.data.totals.built ? 'bau' : '';
    const tile = (i: Icon, text: string, run: () => void, dot = false) => this.button([this.icon(i, 1.4), text, dot && el('b', 'dot')], 'kp-tile', run);
    this.show(el('section', 'kp-screen kp-title', el('header', 'kp-top', back, this.starCount(), this.purse()),
      el('h2', 'kp-logo', ...[...'Kullerputt'].map((c, i) => { const x = el('span', '', c); x.style.setProperty('--d', String(i)); return x; })),
      el('div', 'kp-foot',
        o.resume ? this.button(['Weiterspielen', el('small', '', o.resume)], 'key', () => this.act.resume()) : this.button([p.data.seen ? 'Spielen' : 'Los geht’s', el('small', '', `${WORLD_NAMES[n.world]} ${n.index + 1}`)], 'key', () => this.act.play(next)),
        el('nav', `kp-tiles${o.starter > 2 || o.resume ? '' : ' few'}`, ...[tile('fahne', 'Welten', () => this.worlds(unkey(p.data.last).world, unkey(p.data.last).mirror, again)), tile('kalender', 'Tagesrunde', () => this.act.daily(), hint === 'tag'), tile('lauf', 'Dauerlauf', () => this.act.run()), tile('trick', 'Kunststücke', () => this.tricks(again), hint === 'trick'), tile('gruppe', 'Zu mehrt', () => this.partyCard(again)), tile('pokal', 'Pokale', () => this.act.cups(), hint === 'pokal'), tile('hammer', 'Baukasten', () => this.act.shop(), hint === 'bau'), tile('kugel', 'Kugeln', () => this.balls(again), hint === 'kugel')].filter((_, i) => o.starter > 2 || o.resume || [0, 4, 7, ...(o.starter ? [1] : [])].includes(i))))));
  }

  /* ------------------------------------------------ worlds */
  worlds(w: WorldId, mirror: boolean, back: () => void) {
    const { p } = this;
    const draw = (world: WorldId, flip: boolean, first = false) => {
      const i = WORLDS.indexOf(world), open = p.open(world, flip), go = (d: number) => { const n = WORLDS[i + d]; if (n) draw(n, flip); };
      this.act.look(keyOf(`${world}/${Math.min(8, p.finished(world, flip))}`, flip));
      const next = HOLES[world].findIndex((_, k) => p.data.best[keyOf(`${world}/${k}`, flip)] === undefined);
      const body = open
        ? el('div', 'kp-holes', ...HOLES[world].map((h, k) => {
          const key = keyOf(`${world}/${k}`, flip), can = p.playable(key), s = p.starsOf(key), plan = el('i', 'kp-plan'), b = this.button([plan, el('b', '', String(k + 1)), can ? el('span', '', ...[1, 2, 3].map((x) => this.icon(s >= x ? 'stern' : 'leer', 0.75))) : this.icon('schloss', 0.85), p.data.best[key] === 1 && (() => { const c = this.icon('krone'); c.classList.add('crown'); return c; })()], `kp-hole${can ? '' : ' shut'}${k === next ? ' next' : ''}`, () => { if (can) this.act.play(key); else { this.act.sound('nope'); this.toast('Erst die Bahn davor schaffen'); } }, null);
          plan.style.backgroundPosition = `${k * -44}px ${i * -60}px`; if (flip) plan.style.transform = 'scaleX(-1)';
          b.ariaLabel = `Bahn ${k + 1}: ${h.name}${can ? `, ${s} Sterne` : ', noch zu'}`;
          return b;
        }))
        : el('div', 'kp-locked', this.icon('schloss', 3), flip ? 'Schaffe erst alle neun Bahnen dieser Welt. Dann öffnet sich ihr Spiegelbild.' : el('span', '', `Öffnet mit ${NEED[world]} Sternen. Du hast ${p.stars()}.`));
      const sheet = el('div', 'kp-sheet', el('div', 'kp-pager', Object.assign(this.button('‹', 'kp-turn', () => go(-1)), { disabled: i === 0, ariaLabel: 'Vorherige Welt' }), el('div', '', el('h2', '', WORLD_NAMES[world]), el('p', '', this.icon('stern', 0.8), `${p.worldStars(world, flip)} von ${HOLES[world].length * 3}`)), Object.assign(this.button('›', 'kp-turn', () => go(1)), { disabled: i === WORLDS.length - 1, ariaLabel: 'Nächste Welt' })),
        el('nav', 'kp-chips', ...WORLDS.map((c) => { const can = p.open(c, flip), b = this.button(can ? null : this.icon('schloss', 0.6), `kp-chip${c === world ? ' on' : ''}${can ? '' : ' shut'}`, () => draw(c, flip)); b.style.setProperty('--felt', THEMES[c].felt); b.style.setProperty('--curb', THEMES[c].curb[1]); b.ariaLabel = WORLD_NAMES[c]; return b; })), body,
        this.button([this.icon('spiegel'), flip ? 'Zurück zu den normalen Bahnen' : 'Spiegelbahnen'], `kp-switch${flip ? ' on' : ''}`, () => draw(world, !flip)));
      if (!first) sheet.style.animation = 'none';
      let x0 = 0; sheet.addEventListener('pointerdown', (e) => { x0 = e.clientX; }); sheet.addEventListener('pointerup', (e) => { const d = e.clientX - x0; if (Math.abs(d) > 50) go(d < 0 ? 1 : -1); });
      this.show(el('section', 'kp-screen kp-worlds', this.top(back, this.starCount(), this.purse()), sheet));
      this.onKey = (k) => { if (k === 'ArrowLeft') go(-1); if (k === 'ArrowRight') go(1); if (k === 'Escape') back(); };
    };
    draw(w, mirror, true);
  }

  /* ------------------------------------------------ figures and trails */
  balls(back: () => void, tab: 'kugeln' | 'spuren' = 'kugeln', see: SkinId = this.p.data.skin, scroll = 0) {
    const { p } = this, d = p.data, own = d.skins.includes(see), goal = GOALS.find((g) => g.skin === see);
    const hero = el('div', 'kp-hero', this.ball(tab === 'kugeln' ? see : d.skin, tab === 'kugeln' && !own), el('h2', '', tab === 'spuren' ? 'Spuren' : own ? SKINS[see].name : '???'), el('p', '', tab === 'spuren' ? `Was ${SKINS[d.skin].name} beim Rollen hinterlässt.` : own ? SKINS[see].line : goal ? `${goal.text} (${Math.min(goal.goal, goal.read(p))} von ${goal.goal})` : 'Steckt noch im Kugelautomaten.'));
    const list = tab === 'kugeln'
      ? el('div', 'kp-grid', ...[...SKIN_IDS].sort((a, b) => Number(d.skins.includes(b)) - Number(d.skins.includes(a))).map((id) => { const has = d.skins.includes(id), b = this.button(this.ball(id, !has), `kp-cell${d.skin === id ? ' on' : ''}${see === id && d.skin !== id ? ' see' : ''}`, () => { if (has) this.act.wear(id); this.balls(back, tab, id, box.scrollTop); }); b.ariaLabel = has ? SKINS[id].name : 'Noch unbekannte Kugel'; return b; }))
      : el('div', '', ...(Object.keys(TRAILS) as TrailId[]).map((t) => { const has = d.trails.includes(t), T = TRAILS[t], dots = el('span', 'kp-dots', ...T.colors.map((c) => { const i = el('i'); i.style.background = c; return i; })); return this.button([el('span', '', T.name), dots, el('em', '', ...(d.trail === t ? ['An'] : has ? [''] : [this.icon('knopf'), String(TRAIL_PRICE)]))], `kp-row${d.trail === t ? ' on' : ''}`, () => { if (has) { this.act.trail(t); this.act.sound('tap'); } else if (p.buyTrail(t)) { this.act.sound('prize'); this.haptic('cheer'); } else { this.act.sound('nope'); this.toast(`Dafür fehlen noch ${TRAIL_PRICE - d.buttons} Knöpfe`); } this.balls(back, tab, see, box.scrollTop); }, null); }));
    const box = el('div', 'kp-box', list), gum = el('i', 'kp-gum'), left = p.left().length; gum.style.setProperty('--p', `url(${this.art.automat})`);
    const pull = this.button(left ? ['Kugel ziehen', el('span', 'kp-price', this.icon('knopf'), String(p.price))] : 'Automat ist leer', 'key', () => {
      const got = p.pull(); if (!got) { this.act.sound('nope'); this.toast(`Noch ${p.price - d.buttons} Knöpfe sammeln`); return; }
      pull.disabled = true; this.act.sound('crank'); gum.classList.add('shake'); setTimeout(() => { this.act.wear(got); this.reveal(got, () => this.balls(back, 'kugeln', got)); }, 780);
    }, null); pull.disabled = !left;
    this.show(el('section', 'kp-screen kp-panel kp-shelf', this.top(back, this.purse()), hero, el('div', 'kp-tabs', this.button(`Kugeln ${d.skins.length}/${SKIN_IDS.length}`, tab === 'kugeln' ? 'on' : '', () => this.balls(back, 'kugeln')), this.button(`Spuren ${d.trails.length}/${Object.keys(TRAILS).length}`, tab === 'spuren' ? 'on' : '', () => this.balls(back, 'spuren'))), box, el('div', 'kp-machine', gum, pull)));
    box.scrollTop = scroll;
    this.onKey = (k) => { if (k === 'Escape') back(); };
  }
  reveal(id: SkinId, done: () => void) {
    this.act.sound('prize'); this.haptic('cheer');
    this.show(el('section', 'kp-new', this.ball(id), el('h2', '', `${SKINS[id].name} rollt mit!`), el('p', '', SKINS[id].line), this.button('Hallo!', 'key', done)));
  }

  /* ------------------------------------------------ rounds */
  dailyCard(keys: Key[], scores: number[], best: number | null, start: () => void, back: () => void) {
    const at = scores.length, par = keys.reduce((s, k) => s + unkey(k).def.par, 0), sum = scores.reduce((a, b) => a + b, 0), done = at === DAILY;
    this.show(el('section', 'kp-screen kp-panel', this.top(back, this.purse()), el('div', 'kp-card', this.icon('kalender', 2.4), el('h2', '', done ? strokesText(sum) : 'Tagesrunde'), el('p', '', done ? `Heute ${overText(sum - par)}. Morgen gibt es fünf neue Bahnen.` : best !== null ? `Dein bestes Ergebnis heute: ${strokesText(best)}` : 'Jeden Tag fünf andere Bahnen, manche spiegelverkehrt. Einmal am Tag gibt es 10 Knöpfe.'),
      el('ol', 'kp-list', ...keys.map((k, i) => { const u = unkey(k); return el('li', i === at ? 'now' : '', u.mirror && this.icon('spiegel', 0.9), u.def.name, el('b', '', i < at ? `${scores[i]} / ${u.def.par}` : `Par ${u.def.par}`)); })),
      this.button(done ? 'Noch einmal versuchen' : at ? 'Nächste Bahn' : 'Loslegen', 'key', start))));
    this.onKey = (c) => { if (c === 'Enter') start(); };
  }
  runCard(best: number, start: () => void, back: () => void) {
    this.show(el('section', 'kp-screen kp-panel', this.top(back, this.purse()), el('div', 'kp-card', el('div', '', ...Array.from({ length: HEARTS }, () => this.icon('herz', 1.5))), el('h2', '', 'Dauerlauf'), el('p', '', 'Bunt gemischte Bahnen, so weit du kommst. Jeder Schlag über Par kostet ein Herz. Unter Par gibt es eins zurück. Ab Bahn 9 wird es strenger.'), best > 0 && el('p', '', `Dein Rekord: ${best} Bahnen`), this.button('Loslaufen', 'key', start))));
    this.onKey = (c) => { if (c === 'Enter') start(); };
  }
  /* ------------------------------------------------ challenges */
  tricks(back: () => void, scroll = 0) {
    const { p } = this, won = p.data.tricks, box = el('div', 'kp-box kp-tricks');
    for (const w of WORLDS) {
      const open = p.open(w), list = TRICKS.map((t, i) => ({ t, i })).filter(({ t }) => trickWorld(t) === w);
      box.append(el('h3', '', WORLD_NAMES[w], el('small', '', open ? `${list.filter(({ i }) => won.includes(i)).length} von ${list.length}` : `öffnet mit ${NEED[w]} Sternen`)));
      if (open) box.append(...list.map(({ t, i }) => this.button([won.includes(i) ? this.icon('medaille', 1.6) : el('i', 'kp-gap'), el('span', '', el('b', '', t.name), el('small', '', t.mod && el('em', '', MODS[t.mod]), goalText(t)))], `kp-trick${won.includes(i) ? ' on' : ''}`, () => this.act.trick(i))));
    }
    this.show(el('section', 'kp-screen kp-panel', this.top(back, el('span', 'kp-purse', this.icon('medaille'), `${won.length}/${TRICKS.length}`), this.purse()), el('div', 'kp-head', el('h2', '', 'Kunststücke'), el('p', '', 'Bekannte Bahnen, neue Regeln. Jede Medaille bringt zwei Knöpfe.')), box));
    box.scrollTop = scroll; this.onKey = (k) => { if (k === 'Escape') back(); };
  }
  trickDone(i: number, gain: { buttons: number; skins: SkinId[] }, o: { next: (() => void) | null; again: () => void; list: () => void; film: () => void }) {
    this.show(el('section', 'kp-screen kp-result', el('div', 'kp-card', el('div', 'kp-stars', this.icon('medaille', 3.6)), el('h2', '', 'Kunststück!'), el('p', '', `„${TRICKS[i].name}“ sitzt. Das sind ${this.p.data.tricks.length} von ${TRICKS.length} Medaillen.`), gain.buttons > 0 && el('p', 'kp-gain', this.icon('knopf'), `+${gain.buttons}`), ...joins(gain.skins).map((t) => el('p', 'kp-news', t)),
      this.filmButton(o.film), el('div', 'kp-keys', this.button('Übersicht', 'key quiet', o.list), this.button(o.next ? 'Nächstes' : 'Nochmal', 'key', o.next ?? o.again)))));
    this.onKey = (k) => { if (k === 'Enter' || k === 'Space') (o.next ?? o.again)(); };
  }

  /* ------------------------------------------------ several people, one phone */
  private guests: SkinId[] | null = null; private length = 3;
  partyCard(back: () => void) {
    const { p } = this, all = SKIN_IDS.filter((s) => p.data.skins.includes(s) || GUESTS.includes(s)), list = (this.guests ??= [p.data.skin, all.find((s) => s !== p.data.skin)!]), again = () => this.partyCard(back);
    const swap = (i: number) => { let k = all.indexOf(list[i]); do k = (k + 1) % all.length; while (list.includes(all[k]) && all[k] !== list[i]); list[i] = all[k]; again(); };
    this.show(el('section', 'kp-screen kp-panel', this.top(back), el('div', 'kp-card kp-party', el('h2', '', 'Zu mehrt'), el('p', '', `Alle spielen nacheinander, das Handy geht herum. Nach ${PARTY_CAP} Schlägen ist Schluss.`),
      el('div', 'kp-seats', ...list.map((s, i) => { const b = this.button([this.ball(s), el('span', '', SKINS[s].name)], 'kp-seat', () => swap(i)); b.ariaLabel = `Spieler ${i + 1}: ${SKINS[s].name}. Antippen zum Wechseln`; return b; })),
      el('p', 'kp-hint', 'Tippe eine Kugel an, um sie zu tauschen.'),
      el('div', 'kp-pick', ...[2, 3, 4].map((n) => this.button(`${n} Leute`, list.length === n ? 'on' : '', () => { while (list.length > n) list.pop(); while (list.length < n) list.push(all.find((s) => !list.includes(s))!); again(); }))),
      el('div', 'kp-pick', ...[3, 6, 9].map((n) => this.button(`${n} Bahnen`, this.length === n ? 'on' : '', () => { this.length = n; again(); }))),
      this.button('Loslegen', 'key', () => this.act.party([...list], this.length)))));
    this.onKey = (k) => { if (k === 'Escape') back(); };
  }
  /** Whose turn it is and how things stand; at the end, who has won. */
  partyTable(r: Party, note: string, o: { go: () => void; back: () => void; new?: SkinId[] }) {
    const turn = turnOf(r), rank = ranking(r), best = rank.filter((x) => x.place === 1), started = r.scores.some((s) => s.length), hole = turn && unkey(r.holes[turn.hole]);
    const table = el('ol', 'kp-list kp-rank', ...rank.map((x) => el('li', turn?.player === x.player || (!turn && x.place === 1) ? 'now' : '', !turn && el('i', '', `${x.place}.`), this.ball(r.skins[x.player]), el('span', '', SKINS[r.skins[x.player]].name), el('b', '', String(x.sum)))));
    this.show(el('section', 'kp-screen kp-panel', this.top(o.back), el('div', 'kp-card kp-party', note !== '' && el('p', 'kp-news', note), el('div', 'kp-winner', ...(turn ? [this.ball(r.skins[turn.player])] : best.map((x) => this.ball(r.skins[x.player])))),
      el('h2', '', turn ? `${SKINS[r.skins[turn.player]].name} ist dran` : best.length > 1 ? 'Unentschieden!' : `${SKINS[r.skins[best[0].player]].name} gewinnt!`), hole && el('p', '', `Bahn ${turn!.hole + 1} von ${r.holes.length}: ${hole.def.name}, Par ${hole.def.par}`), started && table, ...joins(o.new ?? []).map((t) => el('p', 'kp-news', t)),
      this.button(turn ? 'Bereit!' : 'Revanche', 'key', o.go))));
    this.onKey = (k) => { if (k === 'Enter' || k === 'Space') o.go(); };
  }
  /** The winter present. */
  gift(skin: SkinId | null, buttons: number, done: () => void) {
    // Opens by itself right after loading, when phones do not allow a buzz yet.
    this.act.sound('prize');
    this.show(el('section', 'kp-new', skin ? this.ball(skin) : this.icon('knopf', 6), el('h2', '', 'Frohes Fest!'), el('p', '', skin ? `${SKINS[skin].name} hat dir ${buttons} Knöpfe mitgebracht und bleibt gleich da.` : `Unter dem Baum lagen ${buttons} Knöpfe.`), this.button('Danke!', 'key', done)));
  }

  runOver(n: number, record: boolean, gain: number, skins: SkinId[], again: () => void, home: () => void) {
    this.show(el('section', 'kp-screen kp-panel', el('div', 'kp-card', el('h2', '', 'Puste aus'), el('div', 'kp-big', String(n)), el('p', '', n === 1 ? 'Bahn geschafft' : 'Bahnen geschafft'), record && el('p', 'kp-news', 'Neuer Rekord!'), ...joins(skins).map((t) => el('p', 'kp-news', t)), gain > 0 && el('p', 'kp-gain', this.icon('knopf'), `+${gain}`), el('div', 'kp-keys', this.button('Zurück', 'key quiet', home, 'back'), this.button('Nochmal', 'key', again)))));
  }

  /* ------------------------------------------------ on the course */
  hud(info: HudInfo | null) {
    this.hudEl?.remove(); this.hudEl = null; this.coach(false);
    if (!info) return;
    const strokes = el('span', 'kp-strokes'), coins = el('span'), hearts = el('span'), task = el('p', 'kp-task', info.task ?? ''), fast = el('div', 'kp-fast', this.icon('flink', 1.6)); fast.hidden = true; this.bits = { strokes, coins, hearts, task, fast };
    const theirs = el('em'), duel = info.duel && el('p', 'kp-duel', this.ball(info.duel.me), el('b', '', `${info.duel.score[0]} : ${info.duel.score[1]}`), this.ball(info.duel.foe), theirs); this.bits.theirs = theirs;
    const plan = info.build && this.button(this.icon('hammer'), 'kp-tool plan', () => this.act.rebuild()); if (plan) plan.ariaLabel = 'Bahn umbauen';
    const eye = el('button', 'kp-tool eye', this.icon('auge')), again = this.button(this.icon('nochmal'), 'kp-tool again', () => this.act.again()), tip = this.button(this.icon('tipp'), 'kp-tool tip', () => this.act.tip());
    eye.type = 'button'; eye.ariaLabel = 'Ganze Bahn zeigen'; again.ariaLabel = 'Bahn neu beginnen'; tip.ariaLabel = 'Tipp zeigen'; tip.hidden = true; again.hidden = info.hearts !== undefined || !!info.once; this.bits.tip = tip;
    let on = false; eye.onclick = () => { on = !on; eye.classList.toggle('on', on); this.act.sound('tap'); this.act.overview(on); }; this.bits.eye = eye; this.lookEnd = () => { if (on) { on = false; eye.classList.remove('on'); this.act.overview(false); } };
    if (info.hearts !== undefined) for (let i = 0; i < info.hearts; i++) hearts.append(this.icon('herz'));
    this.hudEl = el('div', 'kp-hud', el('div', 'kp-info', el('h3', '', info.title), el('p', '', strokes, el('span', '', info.sub), coins, hearts), info.task !== undefined && task, duel), fast, eye, tip, plan || '', again);
    this.root.prepend(this.hudEl);
  }
  lookEnd: () => void = () => {};
  /** The treat in hand, and whether a tap would use it now. */
  private treatEl: HTMLElement | null = null; private treatId = '';
  treat(t: Treat | null, live: boolean) {
    const id = t && this.hudEl ? `${t}${live}` : ''; if (id === this.treatId && (!id || this.treatEl?.isConnected)) return;
    this.treatId = id; this.treatEl?.remove(); this.treatEl = null; if (!id) return;
    this.hudEl!.append((this.treatEl = el('div', `kp-treat${live ? ' live' : ''}`, this.icon(t!, 1.7), el('b', '', live ? 'Tippen!' : { hopp: 'Hüpfer', halt: 'Kleber', kurs: 'Lochspürer' }[t!]))));
  }
  /** Hides the card while the last putt is shown again. */
  private filmEl: HTMLElement | null = null;
  film(on: boolean) { if (this.screen) this.screen.hidden = on; this.filmEl?.remove(); this.filmEl = null; if (on) this.root.append((this.filmEl = el('div', 'kp-film', el('p', '', this.icon('zeitlupe'), 'Zeitlupe'), el('p', '', 'Tippen zum Beenden')))); }
  private filmButton(run: () => void) { const b = this.button([this.icon('zeitlupe', 0.9), 'Zeitlupe'], 'kp-again', run); return b; }
  strokes(n: number, coins: number, hearts?: number) {
    if (!this.hudEl) return;
    this.bits.strokes.textContent = n ? strokesText(n) : 'Bereit';
    this.bits.coins.replaceChildren(...[1, 2, 4].map((b) => { const i = this.icon('knopf'); if (!(coins & b)) i.classList.add('off'); return i; }));
    if (hearts !== undefined) [...this.bits.hearts.children].forEach((h, i) => h.classList.toggle('off', i >= hearts));
  }
  /** What the rival has done on this hole so far. */
  rival(n: number, done: boolean) { if (this.hudEl && this.bits.theirs) this.bits.theirs.textContent = done ? `drin mit ${n}` : n ? strokesText(n) : 'zielt'; }
  task(text: string) { if (this.hudEl && this.bits.task.textContent !== text) this.bits.task.textContent = text; }
  hurry(on: boolean) { if (this.hudEl && this.bits.fast.hidden === on) this.bits.fast.hidden = !on; }
  tipButton(on: boolean) { if (this.hudEl) this.bits.tip.hidden = !on; }
  coach(on: boolean) { if (on === !!this.coachEl) return; this.coachEl?.remove(); this.coachEl = null; if (on) this.root.append((this.coachEl = el('div', 'kp-coach'))); }

  toast(text: string, seconds = 2.4, big = false) { clearTimeout(this.timer); this.toastEl.textContent = text; this.toastEl.className = `kp-toast${big ? ' big' : ''}`; void this.toastEl.offsetWidth; this.toastEl.classList.add('on'); this.timer = window.setTimeout(() => this.toastEl.classList.remove('on'), seconds * 1000); }
  hush() { clearTimeout(this.timer); this.toastEl.classList.remove('on'); }

  result(g: Gain, style: string, o: { film: () => void; next: string | null; go: () => void; again: () => void; home: () => void }) {
    const stars = el('div', 'kp-stars', ...[1, 2, 3].map((i) => { const s = this.icon(g.stars >= i ? 'stern' : 'leer', i === 2 ? 3.2 : 2.6); s.style.setProperty('--d', String(i)); return s; }));
    for (let i = 1; i <= g.stars; i++) setTimeout(() => { if (stars.isConnected) { this.act.sound('star', i * 2); this.haptic('tick'); } }, 150 + i * 200);
    const news = [g.world && `Neue Welt: ${WORLD_NAMES[g.world]}!`, g.mirror && `Spiegelbahnen offen: ${WORLD_NAMES[g.mirror]}`, ...joins(g.skins)].filter(Boolean) as string[];
    this.show(el('section', 'kp-screen kp-result', el('div', 'kp-card', stars, el('h2', '', verdict(g.par, g.strokes)), el('p', '', `${strokesText(g.strokes)}, Par ${g.par}${g.record ? '. Neuer Rekord!' : ''}`), style !== '' && el('p', 'kp-style', style), g.buttons > 0 && el('p', 'kp-gain', this.icon('knopf'), `+${g.buttons}`), ...news.map((n) => el('p', 'kp-news', n)),
      this.filmButton(o.film), el('div', 'kp-keys', this.button('Nochmal', 'key quiet', o.again), this.button(o.next ?? 'Zur Karte', 'key', o.next ? o.go : o.home)))));
    this.onKey = (k) => { if (k === 'Enter' || k === 'Space') (o.next ? o.go : o.home)(); if (k === 'KeyR') o.again(); };
  }
  /** Short stop between two holes of a run. */
  between(title: string, text: string, go: () => void) { this.show(el('section', 'kp-screen kp-result', el('div', 'kp-card', el('h2', '', title), el('p', '', text), this.button('Weiter', 'key', go)))); this.onKey = (k) => { if (k === 'Enter' || k === 'Space') go(); }; }
}
export const runInfo = (r: Run): HudInfo => ({ title: `${r.n + 1}. ${unkey(r.key).def.name}`, sub: `Par ${runPar(r)}`, hearts: r.hearts });
