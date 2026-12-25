import './ui.css';
import bauUrl from '../art/bau.png?url';
import fundeUrl from '../art/funde.png?url';
import iconsUrl from '../art/icons.png?url';
import { BAU, DAY, GOODS, GOOD_IDS, NEEDS, NODES, PLANTS, SEASON_DAYS, SEASON_NAME, TIERS, WAYS, WAY_IDS, bau, isWay, type BauId, type Good, type Plan, type Tab, type WayId } from '../sim/data';
import { FEST_TIME, GUESTS, feed, festBlocked, festCost } from '../sim/besuch';
import { FUNDE, FUND_IDS, PAGES } from '../sim/funde';
import { GROUNDS, RANKS, SCENES, TAB_NAME, isOpen, planName, type FreePick, type Goal, type Ground, type Who } from '../sim/scenes';
import type { House, World, Wusel } from '../sim/world';
import type { Sound } from '../sound';
import { bar, costOf, el, face, goodName, icon, nice, pic, price, type Kid } from './dom';
import { ICONS, PICTURES } from './icons';

export interface Host {
  world(): World; sound(n: Sound, pitch?: number): void; haptic(k: 'tick' | 'bump' | 'thud' | 'cheer'): void;
  build(p: Plan): void; brush(p: WayId | 'radierer' | null): void; confirm(): void; cancel(): void;
  speed(): number; setSpeed(n: number): void; select(h: House | null): void; move(h: House): void; remove(h: House): void; upgrade(h: House): void;
  goTo(x: number, y: number): void; follow(w: Wusel | null): void;
  /** A window that stops the clock opened or closed. */ paused(on: boolean): void;
  leave(): void; seen: Set<string>; found(): readonly string[]; feast(h: House): void; /** Takes the picture as a postcard. */ snap(): Promise<Blob | null>;
}
export interface Slot { pick: FreePick; name: string; pop: number; rank: number }
export interface Menu { stars: Record<string, number>; saved(id: string): boolean; slots: (Slot | null)[]; last: string | null; play(id: string, fresh: boolean): void; free(slot: number, pick: FreePick | null): void; drop(slot: number): void }

const TAB_SIGN: Record<Tab, string> = { wohnen: 'bau-haus', sammeln: 'beeren', handwerk: 'hammer', freude: 'note', schmuck: 'bluete', wege: 'weg' };
const TABS = Object.keys(TAB_NAME) as Tab[];
const LACK: Record<string, string> = { niemand: 'Hier arbeitet noch niemand. Freie Wusel kommen von allein.', voll: 'Das Lager ist voll. Mehr Streichholzschachteln schaffen Platz.', winter: 'Im Winter ist hier Pause.', leer: 'Ringsum ist gerade alles abgeerntet.' };
const SEASON_SIGN = { fruehling: 'bluete', sommer: 'sonne', herbst: 'blatt', winter: 'schnee' } as const;

/** Everything made of HTML: title, heads-up display, building drawer, sheets and talks. */
export class Ui {
  readonly hud = el('div', 'kh-hud'); private toasts = el('div', 'kh-toasts'); private low = el('div', 'kh-low'); private side = el('div', 'kh-side'); private screen: HTMLElement | null = null; private veil: HTMLElement | null = null; private sheet: HTMLElement | null = null; private refresh: (() => void) | null = null; private onClose: (() => void) | null = null;
  private tab: Tab = 'wohnen'; private keys: Record<string, string> = {}; private wait = 0; /** What the lower part shows. */ low_: 'keys' | 'drawer' | 'place' | 'brush' | 'sheet' | 'foto' = 'keys';
  private p = { pop: el('span'), glad: el('span'), knopf: el('span'), season: el('div', 'kh-season'), goal: this.key([], 'kh-goal', () => this.book('ziele')), stock: this.key([], 'kh-stock', () => this.book('lager')), speed: this.key([], 'kh-round', () => this.speed()) };
  constructor(private root: HTMLElement, private host: Host) {
    root.style.setProperty('--icons', `url(${iconsUrl})`); root.style.setProperty('--icon-count', String(ICONS.length)); root.style.setProperty('--bau', `url(${bauUrl})`); root.style.setProperty('--bau-count', String(PICTURES.length)); root.style.setProperty('--funde', `url(${fundeUrl})`); root.style.setProperty('--funde-count', String(FUND_IDS.length));
    this.toasts.setAttribute('role', 'status'); this.p.stock.setAttribute('aria-label', 'Lager'); this.p.speed.setAttribute('aria-label', 'Tempo');
    const plate = this.key([el('span', 'kh-num', icon('wusel', 0.86), this.p.pop), el('span', 'kh-num', icon('herz', 0.8), this.p.glad), el('span', 'kh-num', icon('knopf', 0.8), this.p.knopf), this.p.season], 'kh-plate', () => this.book('dorf')); plate.setAttribute('aria-label', 'Dorfbuch');
    this.hud.append(plate, this.p.goal, this.p.stock, this.side, this.low); root.append(this.toasts);
  }
  key(kids: Kid | Kid[], cls: string, run: () => void, sound: Sound | null = 'tap') { const b = el('button', cls, ...(Array.isArray(kids) ? kids : [kids])); b.type = 'button'; b.onclick = (e) => { e.stopPropagation(); if (sound) this.host.sound(sound); this.host.haptic('tick'); run(); }; return b; }
  private round(sign: string, label: string, run: () => void, cls = '') { const b = this.key(icon(sign, 1.15), `kh-round ${cls}`, run); b.setAttribute('aria-label', label); return b; }

  /* ------------------------------------------------ title and chapters */
  show(e: HTMLElement | null) { this.screen?.remove(); this.screen = e; if (e) this.root.prepend(e); }
  title(m: Menu) {
    const back = el('a', 'kh-home', 'Setzkasten'); back.href = '/';
    const name = m.last ? (m.last.startsWith('frei') ? m.slots[Number(m.last.slice(4))]?.name : SCENES.find((s) => s.id === m.last)?.name) : undefined;
    const keys = el('div', 'kh-title-keys', name && this.key([el('span', '', 'Weiter', el('small', '', name))], 'key', () => (m.last!.startsWith('frei') ? m.free(Number(m.last!.slice(4)), null) : m.play(m.last!, false))), this.key(name ? 'Kapitel' : 'Los geht’s', `key ${name ? 'quiet' : ''}`, () => (name || Object.keys(m.stars).length ? this.chapters(m) : m.play('stiefel', false))), this.key('Freies Spiel', 'key quiet', () => this.meadows(m)), this.host.found().length > 0 && this.key([el('span', '', 'Fundbuch', el('small', '', `${this.host.found().length} von ${FUNDE.length}`))], 'key quiet', () => this.page('Fundbuch', () => this.title(m), ...this.finds())));
    this.show(el('section', 'kh-title', el('header', '', back), el('h2', 'kh-logo', ...[...'Knopfhausen'].map((c, i) => { const s = el('span', '', c); s.style.setProperty('--d', String(i)); return s; })), el('p', 'kh-tag', 'Ein Dorf aus verlorenen Sachen'), keys));
  }
  private page(head: string, back: () => void, ...kids: Kid[]) { const x = this.key('‹', 'kh-x', back, 'back'); x.setAttribute('aria-label', 'Zurück'); this.show(el('section', 'kh-page', el('header', '', x, el('h2', '', head)), el('div', 'kh-body', ...kids))); }
  chapters(m: Menu) {
    const first = SCENES.findIndex((s) => s.after);
    this.page('Kapitel', () => this.title(m), ...SCENES.flatMap((s, i) => {
      const bits = m.stars[s.id] ?? 0, can = isOpen(i, m.stars), saved = m.saved(s.id);
      const b = this.key([el('span', 'kh-nr', i + 1), el('span', 'kh-text', el('strong', '', can ? s.name : '???'), el('small', '', can ? s.sub : `Schaffe erst Kapitel ${s.after ? SCENES.findIndex((q) => q.id === s.after) + 1 : i}`)), can ? el('span', 'kh-stars', ...[1, 2, 4].map((n) => { const q = icon('stern', 0.8); if (!(bits & n)) q.classList.add('off'); return q; })) : icon('schloss', 0.9)], `kh-row ${can && !(bits & 1) ? 'hot' : ''}`, () => (saved ? this.again(s.name, () => m.play(s.id, false), () => m.play(s.id, true)) : m.play(s.id, true)));
      b.disabled = !can; return i === first ? [el('h3', '', 'Zugabe'), b] : [b];
    }));
  }
  private again(name: string, go: () => void, fresh: () => void) { this.modal(el('div', 'kh-card', el('h2', '', name), el('p', '', 'Hier steht schon ein Dorf von dir.'), this.key('Weiterbauen', 'key', () => { this.close(); go(); }), this.key('Von vorn anfangen', 'key quiet', () => { this.close(); fresh(); }))); }
  meadows(m: Menu) {
    this.page('Freies Spiel', () => this.title(m), el('p', 'kh-note', 'Bau, so lange du magst. Jeder Rang bringt neue Baupläne, vom Lagerplatz bis zur Knopfstadt.'), ...m.slots.map((s, i) => s
      ? el('div', 'kh-slot', this.key([icon('bau-haus', 1.4), el('span', 'kh-text', el('strong', '', s.name), el('small', '', `${RANKS[s.rank]}, ${s.pop} Wusel`))], 'kh-row hot', () => m.free(i, null)), this.round('kreuz', `${s.name} löschen`, () => this.sure('Dieses Dorf löschen?', 'Es ist dann für immer weg.', 'Löschen', () => { m.drop(i); this.meadows(m); })))
      : this.key([icon('bluete', 1.2), el('span', 'kh-text', el('strong', '', 'Neues Dorf'), el('small', '', 'Freies Plätzchen'))], 'kh-row', () => this.found(m, i))));
  }
  private found(m: Menu, slot: number) {
    const pick: FreePick = { ground: 'wiese', seed: 1 + Math.floor(Math.random() * 9999), calm: false };
    const draw = () => this.page('Neues Dorf', () => this.meadows(m), el('h3', '', 'Wo?'), ...(Object.keys(GROUNDS) as Ground[]).map((g) => this.key([icon({ wiese: 'bluete', inseln: 'steg', sand: 'kiesel', dunkel: 'lampe' }[g], 1.2), el('span', 'kh-text', el('strong', '', GROUNDS[g].name), el('small', '', GROUNDS[g].text))], `kh-row ${pick.ground === g ? 'on' : ''}`, () => { pick.ground = g; draw(); })),
      el('h3', '', 'Wie?'), el('div', 'kh-two', ...[false, true].map((c) => this.key([icon(c ? 'sonne' : 'schnee', 1), c ? 'Immer Sommer' : 'Jahreszeiten'], `kh-btn plain ${pick.calm === c ? 'on' : ''}`, () => { pick.calm = c; draw(); }))), this.key('Dorf gründen', 'key', () => m.free(slot, pick)));
    draw();
  }

  /* ------------------------------------------------ windows that stop the clock */
  get busy() { return !!this.veil; }
  modal(card: HTMLElement, o: { cls?: string; closed?: () => void; refresh?: () => void } = {}) {
    const old = !!this.veil; this.veil?.remove(); this.onClose = null; this.veil = el('div', `kh-veil ${o.cls ?? ''} ${old ? 'still' : ''}`, card); this.root.append(this.veil); this.onClose = o.closed ?? null; this.refresh = o.refresh ?? null; if (!old) this.host.paused(true);
  }
  close() { if (!this.veil) return; this.veil.remove(); this.veil = null; this.refresh = null; const f = this.onClose; this.onClose = null; this.host.paused(false); f?.(); }
  private panel(head: Kid, body: Kid[], tabs?: HTMLElement) { const x = this.key('×', 'kh-x', () => this.close(), 'back'); x.setAttribute('aria-label', 'Schließen'); return el('div', 'kh-panel', el('header', '', el('h2', '', head), x), tabs, el('div', 'kh-body', ...body)); }
  sure(head: string, text: string, yes: string, run: () => void) { this.modal(el('div', 'kh-card', el('h2', '', head), el('p', '', text), el('div', 'kh-two', this.key('Nein', 'kh-btn plain', () => this.close(), 'back'), this.key(yes, 'kh-btn red', () => { this.close(); run(); })))); }

  /** Somebody speaks. The text appears letter by letter, a tap shows it all. */
  talk(who: Who, text: string, goals: Goal[], open: Plan[], done: () => void) {
    const p = el('p'), parts = [...text].map((c) => { const i = el('i', '', c); p.append(i); return i; }); let n = 0, timer = 0;
    const box = el('div', 'kh-talk', face(who), el('strong', 'kh-name', who === 'trudi' ? 'Trudi' : 'Kora'), el('div', 'kh-say', p, open.length > 0 && el('div', 'kh-new', el('small', '', 'Neu:'), ...open.map((q) => el('span', '', pic(q, open.length > 3 ? 1.35 : 1.1), open.length > 3 ? null : planName(q)))), goals.length > 0 && el('ul', 'kh-goals', ...goals.map((g) => el('li', '', icon(g.sign, 0.95), g.text))), this.key('Alles klar', 'key', () => { if (n < parts.length) { finish(); return; } clearInterval(timer); this.close(); }, null)));
    const finish = () => { n = parts.length; for (const i of parts) i.className = 'on'; box.classList.add('quiet'); };
    timer = window.setInterval(() => { if (!box.isConnected) { clearInterval(timer); return; } for (let k = 0; k < 2 && n < parts.length; k++) parts[n++].className = 'on'; if (n >= parts.length) { box.classList.add('quiet'); clearInterval(timer); } else if (/\p{L}/u.test(text[n] ?? '')) this.host.sound(who); }, 34);
    box.onclick = () => { if (n < parts.length) finish(); }; this.modal(box, { cls: 'talk', closed: done });
  }
  won(w: World, bits: number, next: (() => void) | null) {
    const row = el('div', 'kh-stars big', ...[1, 2, 4].map((n, i) => { const q = icon('stern', 2); q.style.setProperty('--d', String(i)); if (!(bits & n)) q.classList.add('off'); return q; }));
    this.modal(el('div', 'kh-card', row, el('h2', '', w.scene.free ? RANKS[7] : 'Geschafft!'), el('p', '', w.scene.end), !w.scene.free && el('ul', 'kh-goals', ...w.scene.bonus.map((g, i) => el('li', w.s.bonus[i] ? 'done' : '', icon(w.s.bonus[i] ? 'haken' : 'stern', 0.9), g.text))), next && this.key('Nächstes Kapitel', 'key', () => { this.close(); next(); }), this.key(next ? 'Hier weiterbauen' : 'Weiterbauen', `key ${next ? 'quiet' : ''}`, () => this.close())));
  }

  /* ------------------------------------------------ the village book */
  book(tab: 'dorf' | 'lager' | 'ziele' | 'wusel' | 'funde' = 'dorf') {
    const w = this.host.world(); this.host.sound('page');
    const tabs = el('div', 'kh-tabs', ...(['ziele', 'dorf', 'wusel', 'lager', 'funde'] as const).map((t) => this.key({ ziele: 'Ziele', dorf: 'Dorf', wusel: 'Wusel', lager: 'Lager', funde: 'Funde' }[t], t === tab ? 'on' : '', () => this.book(t), null)));
    this.modal(this.panel(w.scene.free ? `${RANKS[Math.min(7, w.s.step)]}` : w.scene.name, tab === 'ziele' ? this.goals(w) : tab === 'lager' ? this.store(w) : tab === 'wusel' ? this.everybody(w) : tab === 'funde' ? this.finds() : this.village(w), tabs), { cls: 'full' });
  }
  private goals(w: World) {
    const row = (g: Goal, won = false) => { const n = Math.min(g.n, g.read(w)), ok = won || n >= g.n; return el('div', `kh-goalrow ${ok ? 'done' : ''}`, icon(ok ? 'haken' : g.sign, 1), el('span', 'kh-text', el('strong', '', g.text), !ok && bar(n / g.n)), !ok && el('em', '', `${nice(n)}/${nice(g.n)}`), !ok && g.plan && w.allow.includes(g.plan) && !isWay(g.plan) && this.key('Bauen', 'kh-btn', () => { this.close(); this.host.build(g.plan!); })); };
    return [el('p', 'kh-note', w.s.won ? w.scene.end : w.chapter.say), ...(w.s.won ? [] : w.chapter.goals.map((g) => row(g))), w.scene.bonus.length > 0 && el('h3', '', 'Für die Sterne'), ...w.scene.bonus.map((g, i) => row(g, w.s.bonus[i]))];
  }
  /** Everybody by name; a tap finds them on the meadow. */
  private everybody(w: World) {
    return [el('p', 'kh-note', 'Tipp auf einen Namen, und du siehst, wo er gerade steckt.'), el('div', 'kh-names', ...[...w.s.folk].sort((a, b) => a.name.localeCompare(b.name, 'de')).map((q) => { const job = q.job ? w.house(q.job) : undefined; return this.key([job ? pic(job.k, 1.15) : icon('wusel', 1.05), el('span', 'kh-text', el('strong', '', q.name), el('small', '', job ? w.name(job) : 'hilft überall'))], 'kh-row', () => { this.close(); this.host.follow(q); }); }))];
  }
  /** The collection. What is missing shows only its shape. */
  private finds() {
    const found = this.host.found(), text = el('p', 'kh-tale', found.length ? 'Tipp auf ein Fundstück.' : 'Im Gras glitzert manchmal etwas. Tipp darauf, dann landet es hier.');
    return [text, ...PAGES.flatMap((p) => {
      const n = p.list.filter((q) => found.includes(q.id)).length, full = n === p.list.length;
      return [el('h3', 'kh-pagehead', el('span', '', p.name), el('small', '', `${n}/${p.list.length}`)), el('div', 'kh-finds', ...p.list.map((q) => { const has = found.includes(q.id), i = el('i', `kh-find ${has ? '' : 'off'}`), b = this.key(i, has ? 'has' : '', () => { text.replaceChildren(el('strong', '', has ? q.name : 'Noch verschollen'), has ? q.text : 'Das liegt noch irgendwo im Gras.'); }); i.style.setProperty('--i', String(FUND_IDS.indexOf(q.id))); b.setAttribute('aria-label', has ? q.name : 'Noch nicht gefunden'); return b; })),
        el('div', `kh-gift ${full ? 'on' : ''}`, pic(p.gift, 1.5), el('span', '', full ? `${bau(p.gift).name} steht jetzt im Bauplan unter Schmuck, in jedem Dorf.` : `Volle Seite: ${bau(p.gift).name} für alle Dörfer`))];
    })];
  }
  private store(w: World) {
    const cap = w.cap(), known = GOOD_IDS.filter((g) => w.knows(g));
    return [el('p', 'kh-note', `Von jeder Ware passen ${cap} hinein. Die kleinen Zahlen zeigen, was in der letzten Minute dazukam und was die Wusel verbraucht haben.`), ...known.map((g) => { const n = Math.floor(w.stock(g)), a = Math.round(w.plus[g] ?? 0), b = Math.round(w.minus[g] ?? 0); return el('div', 'kh-good', icon(g, 1), el('span', 'kh-text', el('strong', '', GOODS[g].name), bar(n / cap, n >= cap ? 'full' : '')), el('b', '', n), el('small', '', el('i', 'plus', `+${a}`), el('i', 'minus', `−${b}`))); })];
  }
  private village(w: World) {
    const homes = w.s.houses.filter((h) => h.ok && w.live(h).length), needs = [...new Set(homes.flatMap((h) => w.needsOf(h)))], work = w.s.folk.filter((q) => q.job).length;
    return [this.key([icon('foto', 1), 'Postkarte machen'], 'kh-btn wide', () => { this.close(); this.photo(); }), el('div', 'kh-facts', el('span', '', icon('wusel', 1), el('b', '', w.pop), 'Wusel'), el('span', '', icon('bett', 1), el('b', '', Math.max(0, w.beds - w.pop)), 'freie Betten'), el('span', '', icon('hammer', 1), el('b', '', work), 'bei der Arbeit'), el('span', '', icon('knopf', 1), el('b', '', `+${Math.round(homes.reduce((a, h) => a + TIERS[h.tier].rent * h.glad * w.live(h).length, 0))}`), 'pro Minute')),
      el('h3', '', 'Was sich die Wusel wünschen'), ...needs.map((k) => { const l = homes.filter((h) => w.needsOf(h).includes(k)), m = l.reduce((a, h) => a + (h.mood[k] ?? 0), 0) / l.length; return el('div', 'kh-good', icon(NEEDS[k].sign, 1), el('span', 'kh-text', el('strong', '', NEEDS[k].name), bar(m, m < 0.5 ? 'low' : '')), el('b', '', `${Math.round(m * 100)} %`)); }),
      el('p', 'kh-note', w.free > 1 ? `${w.free} Wusel haben gerade frei. Sie tragen und bauen, bis eine Werkstatt sie braucht.` : 'Fast alle haben zu tun. Mehr Häuser bringen neue Helfer.')];
  }

  /* ------------------------------------------------ visits */
  trade() {
    const w = this.host.world(); if (!w.s.crow.here) return; const side = (g: Good | 'knopf', n: number) => el('span', 'kh-swap', icon(g, 1.1), el('b', '', n));
    this.modal(this.panel('Kora tauscht', [el('div', 'kh-kora', face('kora'), el('p', '', w.s.crow.deals.every((d) => d.done) ? '„Krah! Alles weg. Bis bald, Kleiner.“' : '„Schau, was ich im Schnabel habe. Beste Ware, kaum gebraucht!“')), ...w.s.crow.deals.map((d, i) => { const can = !d.done && (d.give === 'knopf' ? w.s.knopf : w.stock(d.give)) >= d.giveN, b = this.key(d.done ? 'Weg' : 'Tausch', 'kh-btn', () => { if (w.deal(i)) { this.host.sound('handel'); this.host.haptic('bump'); this.trade(); } else this.host.sound('nope'); }, null); b.disabled = !can; return el('div', `kh-deal ${d.done ? 'done' : ''}`, side(d.give, d.giveN), el('i', '', '›'), side(d.get, d.getN), b); }), el('p', 'kh-note', 'Du gibst, was links steht, und bekommst, was rechts steht.')]), { cls: 'full' });
  }
  wish() {
    const w = this.host.world(), q = w.s.wish; if (!q) return; const have = q.give ? Math.floor(w.stock(q.give)) : w.count(q.build!) - q.from, give = this.key('Schenken', 'key', () => { if (w.giveWish()) this.close(); }); give.disabled = !!q.give && have < q.n;
    this.modal(el('div', 'kh-card', icon('wunsch', 2), el('h2', '', `${q.name} wünscht sich etwas`), el('p', '', `„${q.text}“`), el('div', 'kh-swap big', q.give ? icon(q.give, 1.4) : pic(q.build!, 2), el('b', '', `${Math.max(0, Math.min(have, q.n))}/${q.n}`), el('span', '', q.give ? goodName(q.give) : planName(q.build!))), el('p', 'kh-pay', 'Dafür gibt es', icon('knopf', 0.8), el('b', '', q.pay)), q.give ? give : this.key('Aufstellen', 'key', () => { this.close(); this.host.build(q.build!); }), el('div', 'kh-two', this.key('Lieber nicht', 'kh-btn plain', () => { w.dropWish(); this.close(); }, 'back'), this.key('Später', 'kh-btn plain', () => this.close(), 'back'))));
  }

  /** What the hedgehog would like to eat. */
  hungry() {
    const w = this.host.world(), g = w.s.guest; if (g?.k !== 'igel' || !g.want) return; if (g.done || g.phase !== 'da') { this.toast(g.done ? 'Ignaz ist pappsatt.' : 'Ignaz ist noch unterwegs.', 'igel'); return; }
    const { g: k, n } = g.want, have = Math.floor(w.stock(k)), give = this.key('Füttern', 'key', () => { if (feed(w)) this.close(); }); give.disabled = have < n;
    this.modal(el('div', 'kh-card', icon('igel', 2.4), el('h2', '', 'Ignaz hat Hunger'), el('p', '', '„Schnüff. Riecht gut bei euch. Hättet ihr wohl ein Häppchen? Oder ein paar?“'), el('div', 'kh-swap big', icon(k, 1.4), el('b', '', `${Math.min(have, n)}/${n}`), el('span', '', goodName(k))), el('p', 'kh-note', 'Satte Igel pflanzen Beeren und lassen Fundstücke da.'), give, this.key('Später', 'kh-btn plain', () => this.close(), 'back')));
  }

  /* ------------------------------------------------ postcards */
  /** Everything but the shutter goes away; the meadow can still be moved. */
  photo() {
    const x = this.key(icon('kreuz', 1.2), 'kh-round no', () => this.host.cancel(), 'back'), snap = this.key(icon('foto', 1.7), 'kh-round yes', () => void this.shoot(), null); x.setAttribute('aria-label', 'Abbrechen'); snap.setAttribute('aria-label', 'Auslösen'); this.host.cancel(); this.hush();
    this.setLow('foto', x, el('span', 'kh-finder', 'Such dir einen schönen Ausschnitt'), snap);
  }
  private async shoot() {
    this.host.sound('foto'); this.host.haptic('bump'); const blob = await this.host.snap(); if (!blob) return; const url = URL.createObjectURL(blob), file = new File([blob], 'knopfhausen.png', { type: 'image/png' }), img = el('img', 'kh-card-photo'); img.src = url; img.alt = 'Deine Postkarte aus Knopfhausen';
    const save = el('a', 'key', 'Speichern'); save.href = url; save.download = 'knopfhausen.png'; const share = navigator.canShare?.({ files: [file] });
    this.modal(el('div', 'kh-post', img, el('div', 'kh-two', share && this.key('Teilen', 'key', () => { navigator.share({ files: [file] }).catch(() => {}); }), save, this.key('Zurück', 'key quiet', () => this.close(), 'back'))), { closed: () => { URL.revokeObjectURL(url); this.host.cancel(); } });
  }

  /* ------------------------------------------------ the lower part of the screen */
  private setLow(mode: Ui['low_'], ...kids: Kid[]) { this.low_ = mode; this.low.className = `kh-low is-${mode}`; this.low.replaceChildren(...(kids.filter(Boolean) as Node[])); this.hud.classList.toggle('open', mode !== 'keys'); this.hud.classList.toggle('foto', mode === 'foto'); this.sheet = null; this.keys = {}; }
  idle() {
    const news = this.fresh().length, b = this.key([icon('hammer', 1.2), 'Bauen'], 'key kh-build', () => this.drawer(), 'drawer'); if (news) b.append(el('em', '', news));
    this.setLow('keys', this.round('buch', 'Dorfbuch', () => this.book('ziele')), this.p.speed, b); this.wait = 0;
  }
  private fresh() { return this.host.world().allow.filter((p) => !this.host.seen.has(p)); }
  private speed() { this.host.setSpeed({ 1: 3, 3: 0, 0: 1 }[this.host.speed()] ?? 1); this.wait = 0; }
  drawer(tab = this.tab) {
    this.hush();
    const w = this.host.world(), tabs = TABS.filter((t) => w.allow.some((p) => (isWay(p) ? 'wege' : bau(p).tab) === t)); if (!tabs.includes(tab)) tab = tabs[0]; this.tab = tab; const fresh = new Set(this.fresh());
    if (tab === 'wege') { this.host.brush(WAY_IDS.find((p) => w.allow.includes(p))!); return; }
    const plans = (Object.keys(BAU) as BauId[]).filter((p) => w.allow.includes(p) && bau(p).tab === tab); for (const p of plans) this.host.seen.add(p);
    const x = this.key('×', 'kh-x', () => this.host.cancel(), 'back'); x.setAttribute('aria-label', 'Schließen');
    this.setLow('drawer', this.tabs(tabs, tab, fresh), el('div', 'kh-shelf', ...plans.map((p) => { const [g, k] = costOf(p), b = this.key([pic(p, 1.9), el('strong', '', planName(p)), price(w, g, k), fresh.has(p) && el('em', '', 'Neu'), bau(p).kind === 'wunder' && w.count(p, false) > 0 && el('em', '', 'Steht')], 'kh-plan', () => this.host.build(p)); b.dataset.plan = p; return b; })), x);
  }
  private tabs(tabs: Tab[], on: Tab, fresh: Set<Plan>) { return el('nav', 'kh-nav', ...tabs.map((t) => { const b = this.key([icon(TAB_SIGN[t], 0.95), el('span', '', TAB_NAME[t])], t === on ? 'on' : '', () => { if (t !== 'wege') this.host.cancel(); this.drawer(t); }); if ([...fresh].some((p) => (isWay(p) ? 'wege' : bau(p).tab) === t) && t !== on) b.classList.add('new'); return b; })); }
  placing(p: BauId, moving: boolean) {
    const [g, k] = costOf(p), no = this.key(icon('kreuz', 1.2), 'kh-round no', () => this.host.cancel(), 'back'), yes = this.key(icon('haken', 1.5), 'kh-round yes', () => this.host.confirm(), null); no.setAttribute('aria-label', 'Abbrechen'); yes.setAttribute('aria-label', 'Hinstellen');
    this.setLow('place', el('div', 'kh-ask', el('strong', '', planName(p)), el('small', '', moving ? 'Schieb es an den neuen Platz. Umziehen kostet nichts.' : bau(p).text), !moving && price(this.host.world(), g, k)), no, yes);
  }
  /** Says why the ghost cannot stand here. */
  reason(text: string | null) { if (this.low_ !== 'place') return; const yes = this.low.querySelector<HTMLButtonElement>('.yes')!, s = this.low.querySelector('.kh-ask')!; yes.classList.toggle('off', !!text); let q = s.querySelector('.kh-why'); if (!q) s.append((q = el('span', 'kh-why'))); if (q.textContent !== (text ?? '')) q.textContent = text ?? ''; s.classList.toggle('bad', !!text); }
  brushing(p: WayId | 'radierer') {
    const w = this.host.world(), ways = WAY_IDS.filter((q) => w.allow.includes(q)); for (const q of ways) this.host.seen.add(q);
    this.setLow('brush', el('div', 'kh-ask', el('strong', '', p === 'radierer' ? 'Radierer' : planName(p)), el('small', '', p === 'radierer' ? 'Zieh über Wege und Stege, um sie wegzunehmen. Du bekommst alles zurück.' : WAYS[p].text), p !== 'radierer' && price(w, ...costOf(p))),
      el('div', 'kh-brushes', ...ways.map((q) => { const b = this.key(pic(q, 1.5), `kh-round ${q === p ? 'on' : ''}`, () => this.host.brush(q)); b.setAttribute('aria-label', planName(q)); return b; }), this.round('radierer', 'Radierer', () => this.host.brush('radierer'), p === 'radierer' ? 'on' : ''), this.key('Fertig', 'kh-btn', () => this.host.cancel(), 'back')));
  }

  /** Card of a building. It keeps itself up to date while the village goes on. */
  house(h: House) { const e = el('div', 'kh-sheet'); this.setLow('sheet', e); this.sheet = e; this.fill(h); }
  private fill(h: House) {
    const w = this.host.world(), b = bau(h.k), home = h.k === 'haus' || h.k === 'stiefel', staff = w.staff(h).length, live = home ? w.live(h) : [], blocked = h.k === 'haus' && h.tier < 4 ? w.upBlocked(h) : null, up = TIERS[h.tier + 1], can = h.k === 'haus' && h.tier < 4 && w.mayTier(h.tier + 1);
    const state = JSON.stringify([h.ok, h.works && [h.works.got, Math.floor((h.works.done / h.works.time) * 20)], staff, h.crew, h.off, h.lack, h.in, h.out, h.plant, h.tier, live.map((q) => q.id), h.works ? 0 : Math.round(h.glad * 20), Object.values(h.mood).map((m) => m! > 0.5), blocked, Math.floor(h.grow * 10), Math.round(h.charm * 10), can && [Math.floor(w.s.knopf) >= (up?.knopf ?? 0), up && Object.entries(up.up ?? {}).map(([g, n]) => w.stock(g as Good) >= n!)], w.s.crow.here, b.kind === 'fest' && [festBlocked(w, h), festCost(w), Math.ceil(w.s.fest?.t ?? 0)]]);
    if (this.keys.sheet === state || !this.sheet) return; this.keys.sheet = state;
    const x = this.key('×', 'kh-x', () => this.host.select(null), 'back'); x.setAttribute('aria-label', 'Schließen'); const box = this.sheet, goods = (l: Partial<Record<Good, number>>) => Object.entries(l).filter(([, n]) => n! >= 0.5).map(([g, n]) => el('span', '', icon(g, 0.72), Math.round(n!)));
    const kids: Kid[] = [el('header', '', pic(h.k === 'haus' && h.tier > 1 ? `haus-${h.tier}` : h.k, 1.7), el('span', 'kh-text', el('strong', '', w.name(h)), el('small', '', this.word(h, w))), x)];
    if (h.works) { const k = h.works; kids.push(el('div', 'kh-price', ...Object.entries(k.need).map(([g, n]) => el('span', (k.got[g as Good] ?? 0) >= n! ? '' : 'miss', icon(g, 0.8), `${k.got[g as Good] ?? 0}/${n}`))), bar(k.done / k.time)); }
    if (home && h.ok) {
      kids.push(el('div', 'kh-needs', ...w.needsOf(h).map((k) => { const s = el('span', (h.mood[k] ?? 0) > 0.5 ? 'ok' : 'miss', icon(NEEDS[k].sign, 0.85)); s.title = NEEDS[k].name; return s; }), h.k === 'haus' && el('span', h.charm > 0.3 ? 'ok' : 'soft', icon('bluete', 0.85))), el('div', 'kh-glad', icon('herz', 0.75), bar(h.glad, h.glad < 0.4 ? 'low' : '')));
      if (can && !h.works) { const ok = !blocked && Object.entries(up.up!).every(([g, n]) => w.stock(g as Good) >= n!), u = this.key([icon('hoch', 0.9), el('span', '', up.name), price(w, up.up!, up.knopf)], 'kh-btn wide', () => { if (blocked) { this.host.sound('nope'); this.toast(blocked, 'herz'); } else this.host.upgrade(h); }, null); if (blocked || !ok) u.classList.add('dim'); kids.push(u); if (blocked) kids.push(el('small', 'kh-hint', blocked)); }
    }
    if (h.ok && b.jobs) { const crew = (d: number) => { const q = this.key(d > 0 ? '+' : '−', 'kh-step', () => { h.crew = Math.max(0, Math.min(b.jobs!, h.crew + d)); this.fill(h); }); q.disabled = d > 0 ? h.crew >= b.jobs! : h.crew <= 0; q.setAttribute('aria-label', d > 0 ? 'Mehr Helfer' : 'Weniger Helfer'); return q; }; kids.push(el('div', 'kh-crew', crew(-1), el('span', '', ...Array.from({ length: b.jobs }, (_, i) => { const q = icon('wusel', 0.95); if (i >= staff) q.classList.add('off'); if (i >= h.crew) q.classList.add('none'); return q; })), crew(1), el('span', 'kh-price', ...goods(h.in), (Object.keys(h.in).length > 0 || b.makes) && el('i', '', '›'), ...goods(h.out), !goods(h.out).length && b.makes && el('span', 'soft', icon(b.makes, 0.72))))); if (b.kind === 'feld') kids.push(bar(h.grow)); }
    if (h.k === 'gaertner' && h.ok) kids.push(el('div', 'kh-brushes', ...PLANTS.map((p) => { const q = this.key(icon({ busch: 'zweige', beere: 'beeren', puste: 'flausch', blume: 'honig' }[p], 1.1), `kh-round ${h.plant === p ? 'on' : ''}`, () => { h.plant = p; this.fill(h); }); q.setAttribute('aria-label', NODES[p].name); return q; })));
    if (b.kind === 'fest' && h.ok) {
      if (w.s.fest) kids.push(bar(w.s.fest.t / FEST_TIME));
      else { const why = festBlocked(w, h), go = this.key([icon('fest', 1), el('span', '', 'Fest feiern'), el('span', 'kh-price', icon('beeren', 0.72), icon('fisch', 0.72), icon('brot', 0.72), festCost(w))], 'kh-btn wide', () => { if (why) { this.host.sound('nope'); this.toast(why, 'fest'); } else this.host.feast(h); }, null); if (why) go.classList.add('dim'); kids.push(go, el('small', 'kh-hint', why ?? 'Danach sind alle eine Weile glücklicher, und neue Wusel kommen schneller.')); }
    }
    if (h.k === 'post' && w.s.crow.here) kids.push(this.key([icon('kraehe', 1), 'Mit Kora handeln'], 'kh-btn wide', () => this.trade()));
    if (h.k !== 'stiefel') kids.push(el('div', 'kh-acts', this.key([icon('umzug', 0.8), 'Umziehen'], 'kh-btn plain', () => this.host.move(h)), h.ok && !!b.jobs && this.key([icon('schlaf', 0.8), h.off ? 'Wecken' : 'Pause'], `kh-btn plain ${h.off ? 'on' : ''}`, () => { h.off = !h.off; this.fill(h); }), this.key([icon('kreuz', 0.8), 'Abbauen'], 'kh-btn plain', () => this.sure(`${w.name(h)} abbauen?`, 'Du bekommst alles zurück, was drinsteckt.', 'Abbauen', () => this.host.remove(h)))));
    box.replaceChildren(...(kids.filter(Boolean) as Node[]));
  }
  private word(h: House, w: World): string {
    const b = bau(h.k), live = w.live(h);
    if (h.works) return h.works.up ? 'Hier wird umgebaut.' : 'Wird gerade gebaut.';
    if (h.off) return 'Macht Pause.';
    if (h.lack) return LACK[h.lack] ?? `Es fehlt: ${GOODS[h.lack as Good].name}.`;
    if (h.k === 'haus' || h.k === 'stiefel') { if (!live.length) return `${w.bedsOf(h)} freie Betten`; const bad = w.needsOf(h).filter((k) => (h.mood[k] ?? 0) < 0.5); return bad.length ? `Sie wünschen sich ${NEEDS[bad[0]].want}.` : `Hier wohnen ${live.slice(0, 3).map((q) => q.name).join(', ')}${live.length > 3 ? ` und ${live.length - 3} mehr` : ''}.`; }
    if (b.kind === 'fest') return w.s.fest ? 'Alle tanzen!' : (w.s.festT ?? 0) > w.s.t ? `Alle ruhen sich aus, noch ${Math.ceil(w.s.festT! - w.s.t)} Sekunden.` : b.text;
    if (h.k === 'post') return w.s.crow.here ? 'Kora ist da!' : `Kora kommt in ${Math.ceil(w.s.crow.t)} Sekunden.`;
    if (b.kind === 'feld') { const s = w.soilOf(h.x, h.y); return h.sown ? (h.grow >= 1 ? 'Reif für die Ernte!' : s > 0.5 ? 'Wächst prächtig auf dunkler Erde.' : 'Wächst. Auf dunkler Erde ginge es schneller.') : 'Gleich wird gesät.'; }
    return b.text;
  }
  wusel(q: Wusel) {
    const w = this.host.world(), job = q.job ? w.house(q.job) : undefined, home = w.house(q.home), st = q.steps.find((s) => s.o !== 'go' && s.o !== 'take'), bad = home && w.needsOf(home).filter((k) => (home.mood[k] ?? 0) < 0.4)[0];
    const does = q.bag ? 'zieht gerade ein' : !st ? 'überlegt, was zu tun ist' : ({ store: 'trägt etwas ins Lager', site: 'bringt Material zur Baustelle', feed: 'bringt Nachschub', home: 'holt etwas für zu Hause', pick: 'sammelt', drop: 'sammelt', make: 'werkelt', field: 'arbeitet auf dem Feld', plant: 'pflanzt', hammer: 'hämmert', visit: st.o === 'visit' ? { musik: 'geht tanzen', bad: 'geht baden', lesen: 'hört eine Geschichte' }[st.k as string] ?? 'ist zu Besuch' : '', rest: 'macht Pause' } as Record<string, string>)[st.o];
    const x = this.key('×', 'kh-x', () => this.host.follow(null), 'back'); x.setAttribute('aria-label', 'Schließen');
    this.setLow('sheet', el('div', 'kh-sheet', el('header', '', icon('wusel', 1.7), el('span', 'kh-text', el('strong', '', q.name), el('small', '', does)), x), el('p', 'kh-thought', bad ? `„Ich hätte so gern ${NEEDS[bad].want}.“` : ['„Heute ist ein guter Tag.“', '„Hast du meinen Knopf gesehen?“', '„Riechst du das auch?“', '„Ich mag es hier.“', '„Später zähle ich Grashalme.“'][q.id % 5]), el('div', 'kh-acts', home && this.key([icon('bett', 0.8), w.name(home)], 'kh-btn plain', () => this.host.select(home)), job && this.key([icon('hammer', 0.8), w.name(job)], 'kh-btn plain', () => this.host.select(job)))));
  }

  /* ------------------------------------------------ keeping numbers fresh */
  private set(k: string, e: HTMLElement, state: string, kids: () => Kid[]) { if (this.keys[k] === state) return; this.keys[k] = state; e.replaceChildren(...kids().filter((q): q is Node | string => q !== null && q !== undefined && q !== false).map((q) => (typeof q === 'number' ? String(q) : q))); }
  tick(dt: number, sel: House | null) {
    if ((this.wait -= dt) > 0) return; this.wait = 0.25; const w = this.host.world(), s = w.s, p = this.p;
    this.set('pop', p.pop, `${w.pop}/${w.beds}`, () => [w.pop, el('small', '', `/${w.beds}`)]); this.set('glad', p.glad, String(Math.round(w.glad * 100)), () => [Math.round(w.glad * 100), el('small', '', '%')]); this.set('knopf', p.knopf, String(Math.floor(s.knopf)), () => [nice(s.knopf)]);
    const cold = !w.scene.calm, part = 1 - w.seasonLeft / (DAY * SEASON_DAYS); this.set('season', p.season, `${w.season}${s.weather}${Math.floor(part * 24)}`, () => [icon(SEASON_SIGN[w.season], 0.72), cold && bar(part), s.weather !== 'sonne' && icon(w.winter ? 'schnee' : s.weather, 0.72)]); p.season.title = SEASON_NAME[w.season];
    const food = Math.floor(w.stock('beeren') + w.stock('fisch') + w.stock('brot')), list: [string, number, boolean][] = [['zweige', w.stock('zweige'), w.winter && w.stock('zweige') < 8], ['bretter', w.stock('bretter'), false], ['kiesel', w.stock('kiesel'), false], ['tau', w.stock('tau'), w.stock('tau') < 3], ['beeren', food, food < 5]].filter(([g]) => g === 'beeren' || w.knows(g as Good)).map(([g, n, l]) => [g as string, Math.floor(n as number), l as boolean]);
    this.set('stock', p.stock, JSON.stringify(list), () => list.map(([g, n, l]) => el('span', l ? 'low' : '', icon(g, 0.78), n)));
    const goal = s.won ? undefined : w.chapter.goals.find((g) => g.read(w) < g.n), n = goal ? Math.max(0, Math.floor(goal.read(w))) : 0; this.set('goal', p.goal, goal ? `${s.step}${goal.text}${n}` : 'x', () => (goal ? [icon(goal.sign, 0.9), el('span', '', goal.text), goal.n > 1 && el('b', '', `${nice(n)}/${nice(goal.n)}`)] : [])); p.goal.hidden = !goal;
    const sp = this.host.speed(); this.set('speed', p.speed, String(sp), () => [el('i', `kh-speed s${sp}`, ...(sp === 0 ? [el('b'), el('b')] : Array.from({ length: sp === 3 ? 2 : 1 }, () => el('u'))))]); p.speed.classList.toggle('on', sp !== 1);
    this.set('side', this.side, `${!!s.wish}${s.crow.here}${s.guest?.k}${s.guest?.done}${s.guest?.phase}${s.wish?.give && w.stock(s.wish.give) >= s.wish.n}`, () => [s.guest && s.guest.phase !== 'geht' && this.round(s.guest.k, `${GUESTS[s.guest.k].name} ist zu Besuch`, () => { const g = w.s.guest; if (!g) return; this.host.goTo(g.x, g.y - 1); if (g.k === 'igel' && g.phase === 'da' && !g.done) this.hungry(); }, s.guest.done ? '' : 'glow'), s.wish && this.round('wunsch', `Wunsch von ${s.wish.name}`, () => this.wish(), s.wish.give && w.stock(s.wish.give) >= s.wish.n ? 'glow' : ''), s.crow.here && this.round('kraehe', 'Kora ist da', () => this.trade(), 'glow')]);
    if (sel && this.sheet) this.fill(sel);
    if (this.low_ === 'drawer') { const k = `${Math.floor(s.knopf / 3)}${GOOD_IDS.map((g) => Math.floor(w.stock(g))).join()}`; if (this.keys.drawer && this.keys.drawer !== k) for (const e of this.low.querySelectorAll<HTMLElement>('[data-plan]')) { const q = costOf(e.dataset.plan as Plan); e.querySelector('.kh-price')!.replaceWith(price(w, ...q)); } this.keys.drawer = k; }
    this.refresh?.();
  }

  /** Old hints go once the player did what they say. */
  hush() { this.toasts.replaceChildren(); }
  toast(text: string, sign = 'herz', seconds = 3) {
    for (const t of this.toasts.children) if (t.textContent === text) return;
    while (this.toasts.childElementCount > 1) this.toasts.firstElementChild!.remove();
    const e = el('div', 'kh-toast', icon(sign, 0.95), el('span', '', text)); this.toasts.append(e); setTimeout(() => { e.classList.add('gone'); setTimeout(() => e.remove(), 320); }, seconds * 1000);
  }
}
