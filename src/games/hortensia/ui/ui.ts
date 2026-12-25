import type { Viewport } from '@kit';
import { goalsOf } from '../view/mine';
import { OIL, type Dig } from '../sim/dig';
import { CHAIN, CHAINS, CHESTS, DRAGONS, DROPS, EXTRA, EXTRAS, HATS, HEARTS, KEEPSAKES, MINE_FROM, PERK, PIECES, ROOMS, TOP, TREASURES, VISITORS, ZONES, chestRest, nameOf, textOf, zoneAt, type Chain, type HatId, type Kind } from '../sim/data';
import type { Game } from '../sim/game';
import { MEDALS } from '../sim/medals';
import { PACKS } from '../sim/puzzle';
import puzzles from '../sim/puzzles.json';
import type { SfxName } from '../sound';
import { animate, button, fit, fmt, h, pic, plural, price, thing } from './bits';

export type Screen = 'title' | 'cave' | 'room' | 'puzzle' | 'mine';
export type PackId = (typeof PACKS)[number]['id'];
/** Stars needed to open each pack. */
export const PACK_STARS = [0, 9, 24, 42, 64];
/** Pieces that have to stand before the puzzle box turns up. */
export const PUZZLES_FROM = 3;

export interface App {
  game: Game; view: Viewport; layer: HTMLElement;
  sound(name: SfxName, semi?: number): void;
  go(screen: Screen): void;
  begin(): void;
  serve(i: number): void; send(i: number): void;
  hoard(i: number): void; bringBack(): void; unpack(): void;
  puzzle(pack: PackId | 'tag', n: number): void;
  puzzleAct(what: 'undo' | 'reset' | 'hint'): void;
  room: { index(): number; turn(by: number): void; pick(piece: string, style?: number): void; piece(): { id: string; style: number }; buy(): void; paint(): void };
  mine: { enter(): void; again(): void; light(): void };
  changed(): void;
  today(): string;
  /** Number of the riddle of the day. */
  dayPuzzle(): number;
}
const hearts = (n: number) => { const next = HEARTS.find((x) => n < x) ?? HEARTS[3], from = [0, ...HEARTS][HEARTS.filter((x) => n >= x).length] ?? 0; return { part: HEARTS.filter((x) => n >= x).length, k: n >= HEARTS[3] ? 1 : (n - (n >= HEARTS[3] ? 0 : from)) / (next - from || 1), next }; };
/** What visitors say who want to see fire. */
const FIRE_HELLO = ['Du bist doch ein Drache? Zeig mal was Feuriges!', 'Mir ist langweilig. Mach mal Funken!', 'Ich habe extra Marshmallows dabei.'];
const who = (id: string) => VISITORS.find((v) => v.id === id)!;
const bar = (k: number) => h('span.ho-bar', { '--k': Math.max(0, Math.min(1, k)) }, h('i'));

export class Ui {
  screen: Screen = 'title';
  private top = h('div.ho-top'); private nav = h('nav.ho-nav'); private side = h('section.ho-room'); private riddle = h('div.ho-riddle'); private titleBox = h('div.ho-title'); private tips = h('div.ho-toasts', { role: 'status', 'aria-live': 'polite' }); private coachBox = h('div.ho-coach', { hidden: true });
  private open: HTMLElement | null = null; private queue: (() => void)[] = []; private calm = 0; private shown = -1; private selected = -1; private soldT = 0; private tab: 'dinge' | 'freunde' | 'nest' | 'pokale' = 'dinge';
  private taler = h('b'); private purse: HTMLElement; private roomKey = ''; private headKey = ''; private navKey = '';

  constructor(private o: App) {
    this.purse = h('span.ho-purse', { 'aria-label': 'Taler' }, pic('m-taler-1'), this.taler);
    o.layer.append(this.top, this.side, this.riddle, this.titleBox, this.nav, this.coachBox, this.tips);
  }
  get blocked() { return !!this.open; }
  private get hat() { return `hort-${this.g.s.hat || 'ohne'}`; }
  private get g() { return this.o.game; }

  /* ------------------------------------------------ frame */
  go(screen: Screen) {
    this.screen = screen; this.o.layer.dataset.screen = screen; this.close(); this.selected = -1; this.roomKey = '';
    this.coach(null); this.refresh();
    if (screen === 'title') this.title();
    if (screen === 'cave') this.calm = 0;
  }
  /** Everything that shows numbers. Cheap enough to call after every move. */
  refresh() {
    const { g } = this, { s } = g;
    this.top.hidden = this.screen === 'title' || this.screen === 'puzzle' || this.screen === 'mine';
    // Buttons are only rebuilt when they change, or a tap that is under way would get lost.
    const head = [this.screen, s.sack.length, s.sack[0]?.k, s.sack[0]?.l, Math.floor(s.basket), g.basketMax > 0].join();
    if (head !== this.headKey) this.top.replaceChildren(this.purse, ...(this.screen === 'cave' && s.sack.length ? [button('ho-chip', [thing(s.sack[0].k, s.sack[0].l, 0.8), h('b', null, s.sack.length)], () => this.o.unpack(), { 'aria-label': `Beutel, ${plural(s.sack.length, 'Sache', 'Sachen')}. Auspacken` })] : []), ...(this.screen === 'room' && g.basketMax ? [button('ho-chip', [pic('z-korb', 0.9), h('b', null, fmt(s.basket))], () => this.basket(), { 'aria-label': 'Korb der Drachenkinder leeren' })] : []));
    this.headKey = head;
    if (this.shown < 0) this.shown = s.taler;
    this.taler.textContent = fmt(this.shown);
    if (this.screen === 'cave') this.bottom();
    if (this.screen === 'room') this.room();
  }
  tick(dt: number, time: number) {
    animate(time);
    const { taler } = this.g.s;
    if (this.shown !== taler && this.shown >= 0) { const d = taler - this.shown, v = Math.sign(d) * Math.max(1, Math.ceil(Math.abs(d) * Math.min(1, dt * 7))); this.shown = Math.abs(v) >= Math.abs(d) ? taler : this.shown + v; this.taler.textContent = fmt(this.shown); }
    if (this.soldT > 0 && (this.soldT -= dt) <= 0) this.refresh();
    if (!this.open && this.queue.length && (this.calm += dt) > 0.7) { this.calm = 0; this.queue.shift()!(); }
    if (this.open) this.calm = 0;
  }
  /** Shows a window as soon as nothing else is going on. */
  later(run: () => void) { this.queue.push(run); }

  toast(text: string, icon?: HTMLElement) {
    for (const t of [...this.tips.children]) if (t.textContent === text) t.remove();
    while (this.tips.children.length > 1) this.tips.firstChild!.remove();
    const el = h('div.ho-toast', null, icon, h('span', null, text)); this.tips.append(el);
    setTimeout(() => el.classList.add('out'), 2400 + text.length * 35); setTimeout(() => el.remove(), 2800 + text.length * 35);
  }
  coach(text: string | null) { if (text === null) { this.coachBox.hidden = true; this.coachBox.dataset.text = ''; return; } if (this.coachBox.dataset.text === text) return; this.coachBox.dataset.text = text; this.coachBox.hidden = false; this.coachBox.replaceChildren(h('span', null, text)); }
  /** Lets one of the buttons at the bottom glow. */
  glow(which: string) { for (const b of this.nav.querySelectorAll<HTMLElement>('[data-nav]')) b.classList.toggle('glow', b.dataset.nav === which); }

  close() { const w = this.open; if (!w) return; this.open = null; w.classList.add('out'); setTimeout(() => w.remove(), 160); this.calm = 0; }
  private window(title: string, body: (Node | null)[], o: { cls?: string; close?: boolean; feet?: Node[]; after?: () => void } = {}) {
    if (this.open) { this.open.remove(); this.open = null; }
    const shut = () => { this.o.sound('zu'); this.close(); o.after?.(); };
    const box = h('section.ho-window', { role: 'dialog', 'aria-modal': true, 'aria-label': title }, h('header', null, h('h2', null, title), o.close === false ? null : button('ho-x', pic('z-kreuz', 0.9), shut, { 'aria-label': 'Schließen' })), h('div.ho-body', null, ...body), o.feet ? h('footer', null, ...o.feet) : null);
    if (o.cls) box.classList.add(...o.cls.split(' '));
    const veil = h('div.ho-veil', { onclick: (e: Event) => { if (e.target === veil && o.close !== false) shut(); } }, box);
    this.tips.replaceChildren(); this.o.layer.append(veil); this.open = veil;
    return box;
  }
  private key(label: string | Node | (string | Node)[], run: () => void, cls = 'key', props: Record<string, unknown> = {}) { return button(cls, label, () => { this.o.sound('tap'); run(); }, props); }

  /* ------------------------------------------------ title */
  private title() {
    const { s } = this.g, played = s.stats.merges > 0;
    this.titleBox.replaceChildren(h('h1', null, 'Hortensia'), h('p', null, 'Eine kleine Drachin hortet, was andere verlieren'), h('div.ho-start', null,
      this.key(played ? 'Weiter horten' : 'Loslegen', () => this.o.begin()),
      played ? h('small', null, `${this.g.count} von ${PIECES.length} Möbeln · ${Object.keys(s.dragons).length} von ${DRAGONS.length} Drachenkindern`) : null));
  }

  /* ------------------------------------------------ the bar at the bottom */
  select(i: number) { this.selected = i; this.soldT = 0; this.bottom(); }
  private last: { k: Kind; l: number; n: number } | null = null;
  sold(n: number, k: Kind, l: number) { this.last = { k, l, n }; this.soldT = 4.5; this.selected = -1; this.bottom(); }
  private bottom() {
    const { g } = this, { s } = g, it = this.selected >= 0 ? g.board.cells[this.selected] : null;
    if (it) {
      const at = this.selected, n = g.worth(it), web = !!it.web;
      this.navKey = '';
      this.nav.className = 'ho-nav info';
      this.nav.replaceChildren(thing(it.k, it.l), h('div', null, h('b', null, nameOf(it.k, it.l), h('small', null, ` Stufe ${it.l}`)), h('span', null, web ? 'Hängt im Netz. Leg etwas Gleiches drauf.' : textOf(it.k, it.l))),
        web ? '' : button('key small', ['Horten', price(n)], () => { this.o.hoard(at); }));
      return;
    }
    if (this.soldT > 0 && this.last && g.canUndo) {
      this.navKey = '';
      this.nav.className = 'ho-nav info';
      this.nav.replaceChildren(thing(this.last.k, this.last.l), h('div', null, h('b', null, 'Liegt jetzt im Hort'), h('span', null, `${nameOf(this.last.k, this.last.l)} für ${plural(this.last.n, 'Taler', 'Taler')}`)), button('key quiet small', [pic('z-zurueck', 0.8), 'Zurück'], () => { this.soldT = 0; this.o.bringBack(); this.bottom(); }));
      return;
    }
    const buy = this.next(), up = CHESTS.some((_, i) => g.chestOpen(i) && g.chestCost(i) !== null && g.chestCost(i)! <= s.taler), riddles = g.count >= PUZZLES_FROM, mine = g.mineOpen, daily = riddles && !s.daily.includes(this.o.today());
    const key = [!!buy && buy.price <= s.taler, up, riddles, daily, mine].join();
    if (key === this.navKey) return;
    this.navKey = key;
    const glow = this.nav.querySelector<HTMLElement>('.glow')?.dataset.nav, tab = (id: string, icon: string, label: string, dot: boolean, run: () => void, off = false) => { const b = button('ho-tab', [pic(icon, icon.startsWith('truhe') ? 0.72 : 1), h('span', null, label), dot && !off ? h('i.ho-dot') : null], () => { this.o.sound('tap'); run(); }, { 'data-nav': id }); if (off) b.classList.add('off'); if (glow === id) b.classList.add('glow'); return b; };
    this.nav.className = 'ho-nav';
    this.nav.replaceChildren(
      tab('zimmer', 'z-haus', 'Zimmer', !!buy && buy.price <= s.taler, () => this.o.go('room')),
      tab('truhen', 'truhe-truhe', 'Truhen', up, () => this.chests()),
      tab('stollen', 'z-hacke', 'Stollen', false, () => (mine ? this.mine() : this.toast(`Hinter dem Kamin klopft es hohl. Stell erst ${MINE_FROM} Möbel auf.`)), !mine),
      tab('raetsel', 'z-raetsel', 'Rätsel', daily, () => (riddles ? this.riddles() : this.toast(`Die Rätselkiste taucht auf, wenn ${PUZZLES_FROM} Möbel stehen.`)), !riddles),
      tab('buch', 'z-buch', 'Buch', false, () => this.book()));
  }
  private next() { const { g } = this; return PIECES.filter((p, i) => !(p.id in g.s.placed) && g.roomOpen(Math.floor(i / 7))).sort((a, b) => a.price - b.price)[0]; }

  /* ------------------------------------------------ cave windows */
  wish(i: number) {
    const w = this.g.s.wishes[i];
    if (!w) return;
    const v = who(w.who), n = this.g.s.hearts[v.id] ?? 0, k = hearts(n), found = this.g.match(w);
    if (w.glow) {
      const c = this.g.chains[0], like = Array.from({ length: w.glow }, (_, j) => thing(c, j + 1, 1));
      this.window(v.name, [
        h('div.ho-talk', null, pic(`gast-${v.id}`, 1.7, 'idle'), h('p.ho-say', null, FIRE_HELLO[w.say])),
        h('div.ho-fire', null, pic('z-glut', 1.6), h('b', null, `Kettenglut mit ${w.glow} Gliedern`)),
        h('div.ho-chain.eq', null, thing(c, 1, 1), h('b', null, '+'), like[0], ...like.slice(1).flatMap((p) => [h('b', null, '+'), p])),
        h('p.ho-lead', null, 'Leg die nächsten Stufen neben das Ziel. Dann springt die Glut von einer zur anderen. Welche Sorte, ist egal.'),
        h('p.ho-gain', null, 'Dafür gibt es ', price(w.taler), w.gift ? [' und ', thing(w.gift.k, w.gift.l, 0.8)] : null, ' und zwei Herzen'),
      ], { feet: [this.key('Später', () => { this.close(); this.o.send(i); }, 'key quiet'), this.key('Pass mal auf!', () => this.close())] });
      return;
    }
    this.window(v.name, [
      h('div.ho-talk', null, pic(`gast-${v.id}`, 1.7, 'idle'), h('p.ho-say', null, v.hello[w.say])),
      h('div.ho-wants', null, ...w.need.map((q, j) => h(`div.ho-want${found[j] !== null ? '.ok' : ''}`, null, thing(q.k, q.l, 1.4), h('b', null, nameOf(q.k, q.l)), h('small', null, `${CHAIN[q.k].name}, Stufe ${q.l}`), found[j] !== null ? pic('z-haken', 0.8) : null))),
      h('div.ho-chain', null, ...this.path(w.need[0].k, w.need[0].l)),
      h('p.ho-gain', null, 'Dafür gibt es ', price(w.taler), w.gift ? [' und ', thing(w.gift.k, w.gift.l, 0.8)] : null, w.fan ? ' und zwei Herzen' : ' und ein Herz'),
      h('div.ho-heart', null, pic('z-herz', 0.8), bar(k.k), h('small', null, k.part >= 4 ? 'Beste Freunde' : `${n} von ${k.next}`)),
    ], { feet: [this.key('Später', () => { this.close(); this.o.send(i); }, 'key quiet'), this.key('Mach ich', () => this.close())] });
  }
  /** The way up to a thing, so nobody has to remember it. */
  private path(k: Chain, l: number) { const seen = this.g.s.seen[k] ?? 0; return Array.from({ length: l }, (_, i) => thing(k, i + 1, 0.8, i + 1 > Math.max(seen, l - 1))); }

  chests() {
    const { g } = this, { s } = g;
    this.window('Truhen', [h('p.ho-lead', null, 'Ausgeruhte Truhen geben Funde, die eine Stufe schöner sind. Leer werden sie nie.'), ...CHESTS.map((c, i) => {
      const open = g.chestOpen(i), st = s.chests[i], list = g.chainsOf(i), cost = g.chestCost(i);
      if (!open) return h('div.ho-chest.off', null, pic(`truhe-${c.id}`, 1.1, '', true), h('div', null, h('b', null, c.name), h('small', null, `Geht ab ${Math.min(...c.chains.map((k) => CHAIN[k].from))} Möbeln auf`)));
      const p = DROPS[st.lv].map((x, l) => [l + 1, Math.round(x * 100)]).filter(([, x]) => x), odds = p.length > 1 ? `Stufe ${p[0][0]} bis ${p.at(-1)![0]}: ${p.map(([, x]) => x).join(', ')} %` : `Immer Stufe ${p[0][0]}`;
      return h('div.ho-chest', null, pic(`truhe-${c.id}`, 1.1), h('div', null, h('b', null, c.name, h('small', null, ` Ausbau ${st.lv} von 5`)), h('small', null, odds), h('small', null, `Ausgeruht: ${st.rest} von ${chestRest(st.lv)}`)),
        h('div.ho-row', null, list.length > 1 ? h('div.ho-pick', { role: 'group', 'aria-label': 'Was soll herauskommen?' }, ...[0, 1, 2].map((p) => button(st.pick === p ? 'on' : '', p ? thing(list[p - 1], Math.min(4, Math.max(1, s.seen[list[p - 1]] ?? 1)), 0.9) : pic('z-tausch', 0.9), () => { st.pick = p as 0 | 1 | 2; this.o.sound('tap'); this.o.changed(); this.chests(); }, { 'aria-label': p ? `Nur ${CHAIN[list[p - 1]].name}` : 'Gemischt', 'aria-pressed': st.pick === p }))) : h('small.ho-only', null, CHAIN[list[0]].name),
          cost === null ? h('small.ho-full', null, 'Voll ausgebaut') : button('key small', ['Ausbauen', price(cost)], () => { if (g.upgrade(i)) { this.o.sound('kauf'); this.o.changed(); this.chests(); } }, { disabled: cost > s.taler })));
    })]);
  }

  basket() {
    const got = this.g.empty();
    if (!got) { this.o.sound('nein'); this.toast('Der Korb ist noch leer. Die Drachenkinder suchen schon.'); return; }
    this.o.sound('taler'); this.o.sound('danke'); this.o.changed();
    this.toast(`${plural(got.taler, 'Taler', 'Taler')} aus dem Korb${got.things.length ? ` und ${plural(got.things.length, 'Fund', 'Funde')} für den Beutel` : ''}`, pic('z-korb'));
  }
  /** After a longer break. */
  welcome(o: { basket: boolean; parcel: { k: Kind; l: number }[] | null }) {
    const { g } = this, kids = DRAGONS.filter((d) => g.s.dragons[d.id]).slice(0, 4), taler = Math.floor(g.s.basket), finds = Math.floor(g.s.basketFinds);
    if (!o.parcel && !(o.basket && taler > 0)) return;
    this.later(() => this.window('Da bist du ja!', [
      h('div.ho-group', null, pic(this.hat, 1.6, 'happy'), ...kids.map((d) => pic(`kind-${d.id}`, 1.3, 'happy'))),
      o.basket && taler > 0 ? h('p', null, 'Die Drachenkinder haben gesammelt: ', price(taler), finds ? ` und ${plural(finds, 'Fund', 'Funde')}` : '') : null,
      o.parcel ? h('div.ho-parcel', null, h('p', null, 'Erna war da. Dein Päckchen für heute:'), h('div.ho-wants', null, ...o.parcel.map((t) => h('div.ho-want', null, thing(t.k, t.l, 1.4), h('b', null, nameOf(t.k, t.l)))))) : null,
    ], { close: false, feet: [this.key('Danke!', () => { this.close(); if (o.basket && taler > 0) this.basket(); this.o.changed(); })] }));
  }
  story(id: string, part: number) {
    const v = who(id);
    this.later(() => { this.o.sound('neu'); this.window(v.name, [h('div.ho-talk.big', null, pic(`gast-${id}`, 2, 'happy'), h('p.ho-say', null, v.story[part])), h('div.ho-hearts', null, ...HEARTS.map((_, i) => pic('z-herz', 1, '', i > part))), h('p.ho-lead', null, part === 3 ? 'Beste Freunde. Dafür gibt es ein Wackelei.' : 'Ihr kennt euch jetzt besser. Dafür gibt es ein Drachenei.')], { cls: 'glad', close: false, feet: [this.key('Wie schön', () => this.close())] }); });
  }
  chain(k: Chain) {
    const c = CHESTS.find((x) => x.chains.includes(k))!;
    this.later(() => { this.o.sound('neu'); this.window(`Neu: ${CHAIN[k].name}`, [h('div.ho-group', null, pic(`truhe-${c.id}`, 1.8, 'auf'), thing(k, 1, 1.5), thing(k, 2, 1.5), thing(k, 3, 1.5)), h('p.ho-lead', null, `Kommt ab jetzt aus: ${c.name}. ${c.chains[1] === k ? 'Unter »Truhen« kannst du aussuchen, was du brauchst.' : 'Die neue Truhe ist frisch ausgeruht.'}`)], { cls: 'glad', close: false, feet: [this.key('Her damit', () => this.close())] }); });
  }
  roomDone(id: string) {
    const i = ROOMS.findIndex((r) => r.id === id), r = ROOMS[i], next = ROOMS[i + 1];
    this.later(() => { this.o.sound('fest'); this.window(`${r.name} ist fertig!`, [h('div.ho-group', null, pic(this.hat, 1.8, 'happy')), h('p.ho-say.wide', null, r.done), h('p.ho-lead', null, next ? `Hinter dem nächsten Vorhang: ${next.name}. Und auf dem Brett wartet ein Wackelei.` : 'Der ganze Berg ist eingerichtet. Farben, Rätsel, Freunde und Kettengluten gehen weiter, so lange du magst.')], { cls: 'glad', close: false, feet: [this.key(next ? 'Weiter gehts' : 'Mein Zuhause', () => { this.close(); if (next && this.screen === 'room') this.o.room.turn(1); })] }); });
  }
  hatched(id: string, first: boolean) {
    const d = DRAGONS.find((x) => x.id === id)!;
    this.later(() => { this.o.sound('schlupf'); this.window(first ? `Hallo, ${d.name}!` : `${d.name} hat Besuch`, [h('div.ho-group', null, pic(`kind-${id}`, 3, 'happy')), h('p.ho-say.wide', null, first ? d.text : 'Ein Geschwisterchen! Es zieht zu Oma und lässt dir etwas da.'), first ? h('p.ho-lead', null, PERK[d.perk]) : null], { cls: 'glad', close: false, feet: [this.key(first ? 'Willkommen zu Hause' : 'Gute Reise', () => this.close())] }); });
  }
  /* ------------------------------------------------ Grandmother's mine */
  mineFound() {
    this.later(() => { this.o.sound('neu'); this.window('Hinter dem Kamin klopft es hohl', [h('div.ho-group', null, pic('hort-lampe', 1.8, 'happy'), pic('lore', 1.3)), h('p.ho-say.wide', null, 'Ein alter Stollen! An der Wand steht: »Hier hat Hortulana alles hingeräumt, was sie nicht mehr sehen wollte.« Das war Oma.'), h('p.ho-lead', null, 'Grab dich nach unten und hol Omas Andenken zurück.')], { cls: 'glad', close: false, feet: [this.key('Später', () => { this.close(); this.glow('stollen'); }, 'key quiet'), this.key('Hinab!', () => { this.close(); this.o.mine.enter(); })] }); });
  }
  mine() {
    const { g } = this, { mine: m } = g.s, own = g.keepsakes, zone = ZONES[zoneAt(m.depth)];
    this.window('Omas Stollen', [
      h('div.ho-daily.deep', null, pic('hort-lampe', 1.1), h('div', null, h('b', null, `Sohle ${m.depth}`), h('small', null, zone.name + (m.dig?.drawn ? `, noch ${plural(m.dig.left, 'Fund', 'Funde')}` : ''))), this.key(m.dig?.drawn ? 'Weiter' : 'Graben', () => { this.close(); this.o.mine.enter(); }, 'key small')),
      h('p.ho-lead', null, own < KEEPSAKES.length ? `${own} von ${KEEPSAKES.length} Andenken geborgen. Je tiefer, desto länger ist es her.` : 'Alle Andenken sind wieder da. Unten warten Geoden, Knochen und sehr alte Schnecken.'),
      h('div.ho-shelf', null, ...KEEPSAKES.map((id, i) => (i < own ? button('ho-cell', fit(`a-${id}`, 36, 38), () => this.keepsake(id), { 'aria-label': TREASURES[id].name }) : h('span.ho-cell.off', null, i === own ? h('i.ho-crop', null, (() => { const p = fit(`a-${id}`, 30, 32); p.classList.add('dark'); return p; })()) : '?')))),
      own === KEEPSAKES.length ? h('p.ho-say.wide', null, 'Oma sitzt jetzt öfter am Kamin. Auf ihrem Schoß liegt ein altes Schaf und schaut zufrieden.') : null,
    ]);
  }
  private keepsake(id: string) {
    this.o.sound('tap');
    this.window(TREASURES[id].name, [h('div.ho-group', null, pic(`a-${id}`, this.near)), h('p.ho-diary', null, `»${TREASURES[id].text}«`), h('p.ho-lead', null, 'Aus Omas Tagebuch')], { cls: 'glad', close: false, feet: [this.key('Zurück', () => this.mine())] });
  }
  /** Treasures are shown large where there is room for it. */
  private get near() { return this.o.layer.classList.contains('wide') ? 1 : 2; }
  private digKey = '';
  /** Head and buttons around a dig. */
  dig(d: Dig) {
    const goals = goalsOf(d), cost = this.g.oilCost, key = [d.s.depth, goals.map((x) => x.up), d.s.drawn > 0, d.solved, cost, cost <= this.g.s.taler].join();
    if (key === this.digKey && this.riddle.childElementCount) return;
    this.digKey = key;
    this.riddle.replaceChildren(h('header', null, h('h2', null, `Sohle ${d.s.depth}`, h('small', null, ` ${ZONES[zoneAt(d.s.depth)].name}`)), h('div.ho-goals', null, ...goals.map((x) => { const p = fit(`a-${x.id}`, 22, 17); if (!x.up) p.classList.add('dark'); return h(`span${x.up ? '.up' : ''}`, { title: x.name }, p); }))),
      h('footer.three', null, this.key('Zum Brett', () => { this.o.go('cave'); }, 'key quiet small'), button('key quiet small', 'Neu', () => this.o.mine.again(), { disabled: !d.s.drawn || d.solved }), button('key small', [pic('z-licht', 0.8), `+${OIL}`, price(cost)], () => this.o.mine.light(), { disabled: cost > this.g.s.taler || d.solved, 'aria-label': `${OIL} weitere Funde für ${cost} Taler` })));
  }
  digDone(o: { depth: number; id: string; taler: number; gift: { k: Kind; l: number } }) {
    const t = TREASURES[o.id], last = o.depth === KEEPSAKES.length, story = o.depth <= KEEPSAKES.length;
    this.later(() => this.window(t.name, [h('div.ho-group', null, last ? pic('gast-oma', this.near * 0.9, 'happy') : null, pic(`a-${o.id}`, this.near)), h(story ? 'p.ho-diary' : 'p.ho-say.wide', null, story ? `»${t.text}«` : t.text), last ? h('p.ho-say.wide', null, 'Oma sagt gar nichts. Sie drückt das Schaf an sich, ganz lange. Dann sagt sie: »Rutsch mal, Kind. Wir zwei bleiben zum Tee.«') : null, h('p.ho-gain', null, 'Dazu ', price(o.taler), ' und für den Beutel ', thing(o.gift.k, o.gift.l, 0.9))], { cls: 'glad', close: false, feet: [this.key('Zum Brett', () => this.o.go('cave'), 'key quiet'), this.key('Tiefer', () => { this.close(); this.o.mine.enter(); })] }));
  }
  digOver() {
    const cost = this.g.oilCost;
    this.later(() => { this.o.sound('gaehn'); this.window('Das Licht ist aus', [h('div.ho-group', null, pic('hort-lampe', 1.8, 'sleep')), h('p.ho-lead', null, 'Macht nichts. Beim nächsten Versuch liegt alles genauso da, und in der Lore kommt dasselbe in derselben Reihenfolge.'), h('p.ho-lead', null, 'Tipp: Leg so zusammen, dass ringsum möglichst viel Geröll liegt.')], { cls: 'glad', close: false, feet: [this.key('Nochmal', () => { this.close(); this.o.mine.again(); }, 'key quiet'), button('key', [`+${OIL} Funde`, price(cost)], () => { this.close(); this.o.mine.light(); }, { disabled: cost > this.g.s.taler })] }); });
  }

  medal(id: string) { const m = MEDALS.find((x) => x.id === id)!; this.toast(`Medaille: ${m.name}`, pic('z-pokal')); this.o.sound('neu'); const hat = HATS.find((x) => x[2] && x[2] === this.g.s.medals.length); if (hat) this.toast(`Neuer Hut in der Hutschachtel: ${hat[1]}`, pic('z-hut')); }

  /* ------------------------------------------------ the book */
  book() {
    const { g } = this, { s } = g, seen = CHAINS.reduce((n, c) => n + (s.seen[c] ?? 0), 0), tabs = { dinge: 'Funde', freunde: 'Freunde', nest: 'Nest', pokale: 'Medaillen' } as const;
    const body: Record<typeof this.tab, () => Node[]> = {
      dinge: () => [h('p.ho-lead', null, `${seen} von ${CHAINS.length * TOP} Fundsachen entdeckt`), ...CHAINS.map((k) => {
        const top = s.seen[k] ?? 0;
        return g.open(k) || top ? h('div.ho-set', null, h('h3', null, CHAIN[k].name, h('small', null, `${top} von ${TOP}`)), h('div.ho-grid', null, ...CHAIN[k].items.map(([n], i) => (i < top ? button('ho-cell', thing(k, i + 1), () => this.detail(k, i + 1), { 'aria-label': n }) : h('span.ho-cell.off', null, i === top ? thing(k, i + 1, 1, true) : '?'))))) : h('div.ho-set.off', null, h('h3', null, '???', h('small', null, `ab ${CHAIN[k].from} Möbeln`)));
      }), h('div.ho-set', null, h('h3', null, 'Besonderes'), h('div.ho-grid', null, ...EXTRAS.flatMap((k) => EXTRA[k].items.map((_, i) => ((s.seen[k] ?? 0) > i ? button('ho-cell', thing(k, i + 1), () => this.detail(k, i + 1), { 'aria-label': nameOf(k, i + 1) }) : h('span.ho-cell.off', null, '?'))))))],
      freunde: () => VISITORS.map((v) => {
        const n = s.hearts[v.id] ?? 0, k = hearts(n);
        if (!n) return h('div.ho-friend.off', null, pic(`gast-${v.id}`, 1, '', true), h('div', null, h('b', null, v.from <= g.count ? v.name : '???'), h('small', null, v.from <= g.count ? 'Schaut bestimmt bald vorbei' : `Kommt ab ${v.from} Möbeln`)));
        return h('div.ho-friend', null, pic(`gast-${v.id}`, 1.1, 'idle'), h('div', null, h('b', null, v.name), h('small', null, 'Mag ', v.likes.map((l) => CHAIN[l].name).join(' und ')), h('div.ho-heart', null, pic('z-herz', 0.7), bar(k.k), h('small', null, k.part >= 4 ? 'Beste Freunde' : `${n} von ${k.next}`)), k.part ? h('details', null, h('summary', null, `Was ${v.name} erzählt hat`), ...v.story.slice(0, k.part).map((t) => h('p', null, `»${t}«`))) : null));
      }),
      nest: () => [h('p.ho-lead', null, Object.keys(s.dragons).length ? `Zusammen finden sie ${fmt(g.pace)} Taler in der Stunde, auch wenn du weg bist.` : 'Leg gleiche Eier zusammen. Aus dem Schlüpfei kommt ein Drachenkind.'), h('div.ho-nest', null, ...DRAGONS.map((d) => (s.dragons[d.id] ? h('div.ho-kid', null, pic(`kind-${d.id}`, 1.5, 'idle'), h('b', null, d.name), h('small', null, d.text), h('small.ho-perk', null, PERK[d.perk])) : h('div.ho-kid.off', null, pic('g-ei-1', 1.3, '', true), h('b', null, '???')))))],
      pokale: () => [h('div.ho-hats', { role: 'group', 'aria-label': 'Hutschachtel' }, ...HATS.map(([id, name, need]) => { const mine = id === 'lampe', own = mine ? s.mine.depth > 5 : s.medals.length >= need; return button(`ho-hat${s.hat === id ? ' on' : ''}${own ? '' : ' off'}`, [pic(`hort-${id || 'ohne'}`, 1, '', !own), h('small', null, own ? name : mine ? 'ab Sohle 5' : `${need} Medaillen`)], () => { if (!own) { this.o.sound('nein'); return; } s.hat = id as HatId; this.o.sound('farbe'); this.o.changed(); this.book(); }, { 'aria-pressed': s.hat === id }); })),
        ...MEDALS.map((m) => { const own = s.medals.includes(m.id), now = Math.min(m.goal, m.now(s)); return h(`div.ho-medal${own ? '' : '.off'}`, null, pic('z-pokal', 1, '', !own), h('div', null, h('b', null, m.name), h('small', null, m.text), own ? null : h('div.ho-heart', null, bar(now / m.goal), h('small', null, `${fmt(now)} von ${fmt(m.goal)}`)))); })],
    };
    const old = this.open?.querySelector('.ho-body')?.scrollTop ?? 0, was = this.open?.dataset.tab;
    const box = this.window('Hortbuch', [h('div.ho-tabs', { role: 'tablist' }, ...(Object.keys(tabs) as (typeof this.tab)[]).map((t) => button(t === this.tab ? 'on' : '', tabs[t], () => { this.tab = t; this.o.sound('blaettern'); this.book(); }, { role: 'tab', 'aria-selected': t === this.tab }))), ...body[this.tab]()], { cls: 'book' });
    this.open!.dataset.tab = this.tab;
    if (was === this.tab) box.querySelector('.ho-body')!.scrollTop = old;
  }
  private detail(k: Kind, l: number) { this.o.sound('tap'); this.toast(`${nameOf(k, l)}: ${textOf(k, l)}`, thing(k, l)); }

  /* ------------------------------------------------ rooms */
  private room() {
    const { g } = this, { s } = g, i = this.o.room.index(), r = ROOMS[i], cur = this.o.room.piece(), n = r.pieces.filter((p) => p.id in s.placed).length;
    const key = [i, cur.id, cur.style, s.taler, n, JSON.stringify(s.styles[cur.id] ?? ''), g.room].join();
    if (key === this.roomKey) return;
    const list = this.side.querySelector('.ho-cards'), scroll = list?.scrollTop ?? 0, same = this.roomKey.split(',')[0] === String(i);
    this.roomKey = key;
    const arrow = (by: number, on: boolean) => button(`ho-arrow${by < 0 ? '' : ' right'}`, '', () => { this.o.sound('blaettern'); this.o.room.turn(by); }, { disabled: !on, 'aria-label': by < 0 ? 'Voriges Zimmer' : 'Nächstes Zimmer' });
    const head = h('header', null, arrow(-1, i > 0), h('div', null, h('h2', null, r.name), h('div.ho-heart', null, bar(n / 7), h('small', null, `${n} von 7`))), arrow(1, i < g.room));
    let body: Node;
    const p = r.pieces.find((q) => q.id === cur.id);
    if (p) {
      const own = p.id in s.placed, paid = own && s.styles[p.id].includes(cur.style), cost = own ? (paid ? 0 : g.styleCost(p.id)) : p.price, same = own && s.placed[p.id] === cur.style;
      body = h('div.ho-piece', null, h('b', null, p.name), h('div.ho-styles', { role: 'group', 'aria-label': 'Farbe' }, ...r.styles.map((st, j) => button(`${cur.style === j ? 'on' : ''}`, [h('span.ho-crop.tall', null, fit(`m-${p.id}-${j}`, 62, 74)), h('small', null, st)], () => { this.o.sound('farbe'); this.o.room.pick(p.id, j); }, { 'aria-pressed': cur.style === j }))),
        h('div.ho-row', null, this.key('Zurück', () => this.o.room.pick(''), 'key quiet'), same ? h('span.ho-full', null, 'Steht schon da') : button('key', own ? ['Umfärben', cost ? price(cost) : null] : ['Aufstellen', price(cost)], () => (own ? this.o.room.paint() : this.o.room.buy()), { disabled: cost > s.taler })),
        cost > s.taler ? h('small.ho-short', null, `Noch ${fmt(cost - s.taler)} Taler. Erfüll ein paar Wünsche!`) : null);
    } else {
      body = h('div.ho-cards', null, h('p.ho-lead', null, n === 7 ? r.done : r.text), ...[...r.pieces].sort((a, b) => Number(a.id in s.placed) - Number(b.id in s.placed)).map((q) => { const own = q.id in s.placed; return button(`ho-card${own ? ' own' : q.price <= s.taler ? ' can' : ''}`, [h('span.ho-crop', null, fit(`m-${q.id}-${own ? s.placed[q.id] : 0}`, 58, 46)), h('span', null, q.name), own ? h('small', null, 'Farbe ändern') : price(q.price)], () => { this.o.sound('tap'); this.o.room.pick(q.id); }); }));
    }
    this.side.replaceChildren(head, body, button('key small ho-home', [pic('z-zurueck', 0.8), 'Zum Brett'], () => { this.o.sound('zu'); this.o.go('cave'); }));
    if (same && !p) body instanceof HTMLElement && (body.scrollTop = scroll);
  }

  /* ------------------------------------------------ puzzles */
  riddles() {
    const { s } = this.g, stars = Object.values(s.puzzles).reduce((a, b) => a + b, 0), today = s.daily.includes(this.o.today());
    this.window('Rätselkiste', [
      h('p.ho-lead', null, 'Leg alles zusammen, bis von jeder Sorte nur noch ein Stück übrig ist. Hier zählt jeder Zug.'),
      h('div.ho-daily', null, pic('z-raetsel', 1.4), h('div', null, h('b', null, 'Rätsel des Tages'), h('small', null, today ? 'Gelöst. Morgen liegt ein neues da.' : 'Wer es löst, bekommt ein Wackelei.')), this.key(today ? 'Nochmal' : 'Los', () => this.o.puzzle('tag', this.o.dayPuzzle()), today ? 'key quiet small' : 'key small')),
      h('p.ho-stars', null, pic('z-stern', 0.9), ` ${stars} von ${PACKS.length * 36} Sternen`),
      ...PACKS.map((p, i) => { const open = stars >= PACK_STARS[i], list = puzzles[p.id];
        return h(`div.ho-set${open ? '' : '.off'}`, null, h('h3', null, p.name, h('small', null, open ? `${list.reduce((n, _, j) => n + (s.puzzles[`${p.id}-${j}`] ?? 0), 0)} von 36` : `ab ${PACK_STARS[i]} Sternen`)), open ? h('p', null, p.text) : null, open ? h('div.ho-levels', null, ...list.map((_, j) => { const n = s.puzzles[`${p.id}-${j}`] ?? 0; return button(n ? 'done' : '', [h('b', null, j + 1), h('span', null, ...[1, 2, 3].map((q) => h(`i${q <= n ? '.on' : ''}`)))], () => { this.o.sound('tap'); this.o.puzzle(p.id, j); }, { 'aria-label': `Rätsel ${j + 1}, ${plural(n, 'Stern', 'Sterne')}` }); })) : null); }),
    ]);
  }
  /** Head and buttons around a riddle. */
  puzzle(o: { pack: PackId | 'tag'; n: number; moves: number; par: number; canUndo: boolean }) {
    this.digKey = '';
    const p = PACKS.find((x) => x.id === o.pack), left = o.par - o.moves, stars = o.moves <= o.par ? 3 : o.moves === o.par + 1 ? 2 : 1;
    this.riddle.replaceChildren(h('header', null, h('h2', null, p ? `${p.name} ${o.n + 1}` : 'Rätsel des Tages'), h('div.ho-moves', null, h('span.ho-three', null, ...[1, 2, 3].map((q) => pic(q <= stars ? 'z-stern' : 'z-sternleer', 0.9))), h('small', null, left >= 0 ? `Drei Sterne: noch ${plural(left, 'Zug', 'Züge')}` : `${plural(o.moves, 'Zug', 'Züge')}, möglich sind ${o.par}`))),
      h('footer', null, this.key('Kiste', () => { this.o.go('cave'); this.riddles(); }, 'key quiet small'), button('key quiet small', pic('z-lupe'), () => this.o.puzzleAct('hint'), { 'aria-label': 'Tipp' }), button('key quiet small', 'Neu', () => this.o.puzzleAct('reset'), { disabled: !o.moves }), button('key small', [pic('z-zurueck', 0.8), 'Zurück'], () => this.o.puzzleAct('undo'), { disabled: !o.canUndo })));
  }
  puzzleDone(o: { pack: PackId | 'tag'; n: number; stars: number; gift: { k: Kind; l: number } | null; next: boolean }) {
    this.later(() => this.window(['', 'Geschafft!', 'Fein geknobelt!', 'Glatt aufgegangen!'][o.stars], [h('div.ho-hearts.big', null, ...[1, 2, 3].map((q) => pic(q <= o.stars ? 'z-stern' : 'z-sternleer', 2))), o.gift ? h('p.ho-gain', null, 'In deinem Beutel: ', thing(o.gift.k, o.gift.l), ` ${nameOf(o.gift.k, o.gift.l)}`) : h('p.ho-lead', null, o.stars < 3 ? 'Es geht noch kürzer. Magst du?' : 'Kürzer geht es nicht.')], { cls: 'glad', close: false, feet: [this.key('Zur Kiste', () => { this.o.go('cave'); this.riddles(); }, 'key quiet'), o.next ? this.key('Nächstes', () => { this.close(); this.o.puzzle(o.pack, o.n + 1); }) : this.key('Zum Brett', () => this.o.go('cave'))] }));
  }
}
