import './ui.css';
import titleUrl from '../art/titel.png?url';
import {
  DISHES, DISH_IDS, EVENTS, FLOORS, FRIENDS, FURNITURE_IDS, HELPERS, HELPER_IDS, KINDS, MAX_LEVEL, PLACES, PLACE_ORDER, RANKS, SPECIES, STATIONS, STATION_ORDER, STYLES, TAGS, TOPPINGS, TOPPING_IDS, UPGRADES, UPGRADE_IDS, WALLS,
  dish, furniture, priceOf, rankOf, repFor, type DishId, type FurnitureId, type Kind, type PlaceId, type UpgradeId,
} from '../sim/data';
import { stationOpen, type DaySetup, type DayStats } from '../sim/day';
import { STICKERS, TROPHIES, wishHave, wishIcon, wishText, type Wish } from '../sim/album';
import { CHARMS, LIVES, NIGHT_GIFTS, twistOf, type CharmId, type NightState } from '../sim/nacht';
import { TALES, type Line } from '../sim/geschichten';
import { FEASTS, medalOf, MEDALS, MEDAL_NAMES } from '../sim/feste';
import { GLAZES, NAMES, NAME_MAX, housePrice, ownsPart, partKeys, partOf, type PartKind } from '../sim/haus';
import { cosiness } from '../sim/room';
import { PUPILS, STAGES, pocketMoney } from '../sim/lehrlinge';
import type { DayResult, Lock, NightResult, Progress } from '../progress';
import type { Sound } from '../sound';
import { el, type Kid, type Pictures } from './dom';

export type Page = 'karte' | 'einrichten' | 'werkstatt' | 'team' | 'reise' | 'gaeste' | 'haus' | 'nacht';
export interface Actions {
  sound(s: Sound): void; tick(): void;
  enter(): void; open(): void; feast(): void; midnight(): void; tale(id: string): void; page(p: Page | null): void; travel(p: PlaceId): void; changed(): void; reset(): void;
  teach(id: PlaceId): boolean;
  glue(id: string): { pay: number; gift: FurnitureId | null } | null;
  edit: { pick(id: FurnitureId): void; drop(): boolean; store(): void; turn(): void; cancel(): void };
}
const num = (n: number) => n.toLocaleString('de-DE');

/** Long dish names may break where a German reader would break them. */
const soft = (t: string) => t.replace(/(Pfannkuchen|Beeren|Kirschblüten|Regenbogen|Schnuppen|Lebkuchen|Hochzeits|Hütten|Wackel)(?=[a-zä-ü])/gi, '$1\u00ad');

export class Ui {
  private screen: HTMLElement | null = null; private hudEl: HTMLElement; private toastEl = el('p', 'cz-toast'); private tipEl = el('p', 'cz-tip'); private toastTimer = 0; private bits: Record<string, HTMLElement> = {}; private shown: Record<string, string> = {};
  onBack: (() => void) | null = null;
  private roadTab: 'orte' | 'kinder' = 'orte';
  private tab: 'floor' | 'rug' | 'wall' | 'surface' = 'floor'; private cakeTab: PartKind = 'form'; private bookTab: 'gaeste' | 'tales' | 'album' = 'gaeste'; private kitchenTab: 'ofen' | 'tasse' | 'eisen' | 'schuessel' | 'top' = 'tasse';

  constructor(private root: HTMLElement, private act: Actions, private p: Pictures) {
    const coins = el('b', '', '0'), sun = el('i', 'cz-sun'), track = el('div', 'cz-track', sun), day = el('span', 'cz-daynum');
    const wish = el('div', 'cz-hudwish'); this.bits = { coins, sun, track, day, wish };
    this.hudEl = el('div', 'cz-hud', wish, el('div', 'cz-purse', p.pic('taler', 1.5, { cls: 'day' }), p.pic('stern', 1.5, { cls: 'late' }), coins), track, day);
    this.toastEl.setAttribute('role', 'status'); this.hudEl.hidden = true; this.tipEl.hidden = true;
    root.append(this.hudEl, this.toastEl, this.tipEl);
  }
  private show(e: HTMLElement | null) { this.screen?.remove(); this.screen = e; this.onBack = null; if (e) this.root.append(e); }
  close() { this.show(null); }
  private set(k: string, v: string) { if (this.shown[k] === v) return false; this.shown[k] = v; return true; }
  button(kids: Kid | Kid[], cls: string, run: () => void, sound: Sound | null = 'tap') { const b = el('button', cls, ...(Array.isArray(kids) ? kids : [kids])); b.type = 'button'; b.onclick = () => { if (sound) this.act.sound(sound); this.act.tick(); run(); }; return b; }
  private shakeNo(b: HTMLElement) { this.act.sound('nope'); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); }
  private money(n: number, cls = '') { return el('span', `cz-money ${cls}`, this.p.pic('taler', 1), num(n)); }
  private icon(name: string, z = 1.5) { return this.p.pic(name, z); }

  toast(text: string, s = 2.2) { this.toastEl.textContent = text.replace(/-mal/g, '-\u2060mal'); this.toastEl.classList.add('on'); clearTimeout(this.toastTimer); this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove('on'), s * 1000); }
  /** Lesson text during play. */
  tip(text: string | null, bottom = 0) { if (this.set('tip', text ?? '')) { this.tipEl.hidden = !text; this.tipEl.textContent = text ?? ''; } if (text && this.set('tipAt', String(bottom))) this.tipEl.style.bottom = `${bottom}px`; }

  /* ------------------------------------------------ during the day */
  hud(on: boolean, night = false) { this.hudEl.hidden = !on; this.hudEl.classList.toggle('night', night); this.bits.track.classList.remove('late'); if (!on) this.tip(null); this.shown = {}; }
  tick(coins: number, share: number, day: number) {
    if (this.set('coins', String(coins))) this.bits.coins.textContent = num(coins);
    const s = (Math.min(1, share) * 100).toFixed(1); if (this.set('sun', s)) { this.bits.track.style.setProperty('--t', `${s}%`); this.bits.track.classList.toggle('late', share > 0.75); }
    if (this.set('day', String(day))) this.bits.day.textContent = `Tag ${day}`;
  }
  /** Small counters under the clock. */
  wishes(list: Wish[], s: DayStats) {
    const have = list.map((w) => wishHave(w, s)), key = have.join() + list.map(wishText).join();
    if (this.set('wish', key)) this.bits.wish.replaceChildren(...list.map((w, i) => el('span', have[i] >= w.n ? 'done' : '', this.p.pic(wishIcon(w), 1, { box: 20 }), have[i] >= w.n && w.key !== 'calm' ? this.icon('haken', 1) : `${have[i]}/${w.n}`)));
  }
  /** During a feast the wishes make room for the way to the medals. */
  feastMeter(share: number) {
    const pct = Math.round(share * 100), m = medalOf(share);
    if (this.set('wish', `fest${pct}`)) { const bar = el('i'); bar.style.width = `${pct}%`; this.bits.wish.replaceChildren(el('span', 'cz-run', this.medal(m), el('div', 'cz-meter', bar, ...MEDALS.map((n) => { const t = el('b'); t.style.left = `${n * 100}%`; return t; })))); }
  }
  /** Midnight has no clock and no money: points, the round, and hearts that must not run out. */
  nightHud(n: NightState, share: number) {
    if (this.set('coins', String(n.score))) this.bits.coins.textContent = num(n.score);
    if (this.set('day', `r${n.round}`)) this.bits.day.textContent = `Runde ${n.round}`;
    const s = (share * 100).toFixed(0); if (this.set('sun', s)) this.bits.track.style.setProperty('--t', `${s}%`);
    const twist = twistOf(n.round);
    if (this.set('wish', `nacht${n.lives}${n.round}`)) this.bits.wish.replaceChildren(el('span', 'cz-lives', ...Array.from({ length: Math.max(LIVES, n.lives) }, (_, i) => this.p.pic(i < n.lives ? 'herz' : 'herzleer', 1.5))), ...(twist ? [el('span', 'cz-twist', twist.name)] : []));
  }
  bump() { const b = this.bits.coins.parentElement!; b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }

  /* ------------------------------------------------ title */
  title(pr: Progress, running: boolean) {
    const fresh = pr.data.day === 1 && !running, art = el('div', 'cz-art'); art.style.setProperty('--img', `url(${titleUrl})`);
    const back = el('a', 'cz-home', '‹ Setzkasten'); back.href = '/';
    const s = el('section', `cz-title${PLACE_ORDER.some((id) => pr.pupilOpen(id)) ? ' kids' : ''}`, back,
      el('h2', 'cz-logo', el('small', '', 'Café'), el('span', '', ...[...'Zimtschnecke'].map((c, i) => { const x = el('b', '', c); x.style.setProperty('--d', String(i)); return x; }))), art,
      el('div', 'cz-start', fresh ? el('p', '', 'Ein Café auf dem Rücken einer Riesenschnecke') : el('p', '', `Tag ${pr.data.day} · ${PLACES[pr.data.place].name} · Stufe ${pr.level}`),
        this.button(fresh ? 'Schürze umbinden' : running ? 'Zurück an den Tresen' : 'Weiterbacken', 'key cz-main', () => this.act.enter()),
        fresh ? null : this.button('Neu anfangen', 'cz-link', () => this.ask('Wirklich alles von vorn?', 'Café, Rezepte und Freundschaften sind dann weg.', 'Ja, neu anfangen', () => this.act.reset(), () => this.title(pr, running)))));
    this.show(s);
  }
  private ask(q: string, text: string, yes: string, run: () => void, no: () => void) { this.show(el('section', 'cz-veil', el('div', 'cz-card', el('h2', '', q), el('p', '', text), this.button('Lieber nicht', 'key', no, 'back'), this.button(yes, 'cz-link', run)))); }

  /* ------------------------------------------------ talk */
  talk(lines: Line[], done: () => void) {
    let i = 0; const face = el('div', 'cz-face'), name = el('strong'), text = el('p'), more = el('span', 'cz-more', '▾'), box = el('button', 'cz-talk', face, el('div', '', name, text), more); box.type = 'button';
    const kid = (w: Line['who']) => (w.startsWith('kl-') ? (w.split('-')[1] as PlaceId) : null);
    const draw = () => { const l = lines[i], k = kid(l.who); face.replaceChildren(k ? this.p.pic(l.who, 1.5, { box: 84 }) : this.p.pic(l.who === 'nelke' ? 'nelke' : l.who === 'zimta' ? 'z-wald' : `${l.who}-f-s`, 2.5, l.who === 'zimta' ? { cls: 'tall' } : {})); name.textContent = k ? PUPILS[k].name : l.who === 'nelke' ? 'Nelke' : l.who === 'zimta' ? 'Zimta' : FRIENDS[l.who as Kind].name; text.textContent = l.text; text.classList.remove('in'); void text.offsetWidth; text.classList.add('in'); };
    const next = () => { this.act.sound('tap'); if (++i >= lines.length) { this.close(); done(); } else draw(); };
    const s = el('section', 'cz-stage', box); s.onclick = next; draw(); this.show(s); this.onBack = next;
  }

  /* ------------------------------------------------ hub */
  hub(pr: Progress) {
    this.roadTab = 'orte';
    const { data } = pr, ev = EVENTS[data.tomorrow.event], lvl = pr.level, from = repFor(lvl), to = repFor(lvl + 1), menu = data.menu, place = PLACES[data.place];
    const canBuy = {
      karte: DISH_IDS.some((d) => !data.recipes.includes(d) && !pr.recipeLock(d) && data.coins >= dish(d).cost) || TOPPING_IDS.some((t) => !data.toppings.includes(t) && !pr.lock(TOPPINGS[t]) && data.coins >= TOPPINGS[t].cost) || menu.length < Math.min(pr.k.menu, data.recipes.length) && data.recipes.some((d) => !menu.includes(d) && pr.menuRoom(d) === 'ok'),
      einrichten: Object.values(data.store).some((n) => n! > 0),
      werkstatt: UPGRADE_IDS.some((u) => this.canUpgrade(pr, u)), team: HELPER_IDS.some((h) => { const c = pr.helperCost(h); return c !== null && !data.helpers[h] && !pr.lock(HELPERS[h]) && data.coins >= c; }),
      reise: !!pr.next || pr.canTeach || (!pr.feastLock && !pr.medals(data.place) && data.coins >= pr.feastCost), gaeste: pr.readyStickers > 0 || KINDS.some((k) => pr.hearts(k) > 0 && !data.seen.includes(`herz:${k}:${pr.hearts(k)}`)),
    };
    const nav = (id: Page, label: string, icon: string) => this.button([this.icon(icon, id === 'team' ? 1 : 2), el('span', '', label), id !== 'haus' && id !== 'nacht' && canBuy[id] ? el('b', 'cz-dot') : null], 'cz-nav', () => this.act.page(id));
    const level = el('div', 'cz-level', el('b', '', this.icon('stern', 1.5), `Stufe ${lvl}`), el('div', 'cz-meter', (() => { const i = el('i'); i.style.width = `${lvl >= MAX_LEVEL ? 100 : ((data.rep - from) / (to - from)) * 100}%`; return i; })()));
    const home = el('a', 'cz-out', '‹'); home.href = '/'; home.ariaLabel = 'Zurück zum Setzkasten';
    this.show(el('section', 'cz-hub', el('header', 'cz-top', home, level, this.money(data.coins, 'big')),
      el('div', 'cz-board',
        el('div', 'cz-today', el('div', '', el('strong', '', `Tag ${data.day}: ${ev.name}`), el('small', '', data.tomorrow.craving ? `Alle wollen ${DISHES[data.tomorrow.craving].name}!${menu.includes(data.tomorrow.craving) ? '' : ' Steht noch nicht auf der Karte.'}` : data.tomorrow.event === 'normal' ? `${place.name}: Hier mag man ${TAGS[place.demand]}.` : ev.text)), el('div', 'cz-menu', ...menu.map((d) => this.p.pic(`d-${d}`, 1.5, { box: 36 })))),
        data.wishes.length ? el('div', 'cz-wishes', ...data.wishes.map((w) => el('div', '', this.p.pic(wishIcon(w), 1.5, { box: 24 }), el('span', '', soft(wishText(w))), el('b', '', `+${num(w.pay)}`)))) : null,
        el('nav', 'cz-navs', nav('karte', 'Karte', 'ic-karte'), nav('einrichten', 'Einrichten', 'ic-sessel'), nav('werkstatt', 'Werkstatt', 'ic-werk'), nav('team', 'Team', 'kellner'), nav('reise', 'Reise', 'ic-koffer'), nav('gaeste', 'Gäste', 'ic-freunde')),
        el('div', 'cz-open', this.button('Café öffnen', 'key cz-main', () => this.act.open()), pr.nightLock ? null : this.button([this.p.pic('i-mondlampe', 1.5, { box: 32 }), el('span', '', 'Nacht')], 'cz-nav cz-moon', () => this.act.page('nacht'))))));
  }
  private canUpgrade(pr: Progress, u: UpgradeId) { const s = pr.nextStep(u); return !!s && !pr.lock(s) && pr.data.coins >= s.cost && !(u === 'platte' && !pr.data.up.eisen) && !(u === 'besen' && !pr.data.up.schuessel); }
  get board() { return this.screen?.querySelector<HTMLElement>('.cz-board, .cz-shop')?.offsetHeight ?? 0; }

  /* ------------------------------------------------ pages */
  private page(name: string, pr: Progress, body: Kid[], o: { tabs?: HTMLElement; note?: string } = {}) {
    const list = el('div', 'cz-list', ...body), done = () => this.act.page(null);
    this.show(el('section', 'cz-page', el('div', 'cz-awning'), el('header', '', el('h2', '', name), this.money(pr.data.coins, 'big')), o.note ? el('p', 'cz-note', o.note) : null, o.tabs ?? null, list, this.button('Zurück', 'key quiet', done, 'back')));
    this.onBack = done; return list;
  }
  private lockText(l: Lock | 'station') { return l === 'station' ? 'Station fehlt' : !l ? '' : 'place' in l ? PLACES[l.place].name : `Stufe ${l.level}`; }
  private again<A extends unknown[]>(f: (...a: A) => HTMLElement, ...a: A) { const y = this.screen?.querySelector('.cz-list')?.scrollTop ?? 0; const l = f.apply(this, a); l.scrollTop = y; }
  private tabs(list: [string, string, Node | null][], on: string, pick: (id: string) => void) { return el('div', 'cz-tabs', ...list.map(([id, label, icon]) => { const b = this.button([icon, label ? el('span', '', label) : null], `cz-tab${id === on ? ' on' : ''}`, () => pick(id)); b.setAttribute('aria-pressed', String(id === on)); return b; })); }
  private pay(b: HTMLElement, ok: boolean, redraw: () => void) { if (ok) { this.act.sound('buy'); this.act.changed(); redraw(); } else this.shakeNo(b); }

  karte(pr: Progress): HTMLElement {
    const { data } = pr, st = this.kitchenTab, redraw = () => this.again(this.karte, pr);
    const rows: Kid[] = st === 'top' ? TOPPING_IDS.map((t) => {
      const T = TOPPINGS[t], own = data.toppings.includes(t), lock = pr.lock(T);
      const b = el('button', `cz-row${own ? ' own' : lock ? ' shut' : data.coins >= T.cost ? ' can' : ''}`, this.p.pic(`jar-${t}`, 2, { box: 52 }), el('span', 'cz-text', el('strong', '', T.name), el('small', '', `+${T.price} Taler auf passenden Tellern`)), own ? this.icon('haken') : lock ? el('em', '', this.icon('schloss', 1), this.lockText(lock)) : this.money(T.cost));
      b.type = 'button'; b.onclick = () => (own ? undefined : this.pay(b, pr.buyTopping(t), redraw)); return b;
    }) : DISH_IDS.filter((d) => dish(d).station === st).map((d) => {
      const D = dish(d), own = data.recipes.includes(d), lock = own ? null : pr.recipeLock(d), on = data.menu.includes(d), n = data.served[d] ?? 0, rank = rankOf(n), hide = !!lock && lock !== 'station' && 'place' in lock;
      const b = el('button', `cz-row${on ? ' on' : own ? ' own' : lock ? ' shut' : data.coins >= D.cost ? ' can' : ''}`, this.p.pic(`d-${d}`, 2, { box: 56, cls: hide ? 'dark' : '' }), el('span', 'cz-text', el('strong', '', hide ? '???' : D.name), own ? el('span', 'cz-stars', ...RANKS.map((_, i) => this.p.pic(i < rank ? 'stern' : 'sternleer', 1)), el('small', '', rank < RANKS.length ? `noch ${RANKS[rank] - n}` : 'Meisterwerk')) : null, el('small', '', hide ? 'Wartet an einem anderen Ort' : own ? D.tags.map((t) => TAGS[t]).join(', ') : D.text)),
        el('span', 'cz-side', own ? this.money(priceOf(d, n)) : null, own ? el('em', on ? 'yes' : '', on ? 'Auf der Karte' : 'Dazu') : lock ? el('em', '', this.icon('schloss', 1), this.lockText(lock)) : this.money(D.cost)));
      b.type = 'button';
      b.onclick = () => { if (!own) return this.pay(b, pr.learn(d), d === 'haus' ? () => this.act.page('haus') : redraw); const r = pr.toggleMenu(d); if (r !== 'ok') { this.shakeNo(b); this.toast(r === 'last' ? 'Etwas muss es schon geben' : r === 'station' ? 'Höchstens zwei Gerichte pro Station' : `Die Karte ist voll (${pr.k.menu}). Mehr Platz gibt es in der Werkstatt.`, 3); } else { this.act.sound(on ? 'back' : 'place'); this.act.changed(); redraw(); } };
      return b;
    });
    if (st === 'ofen' && data.recipes.includes('haus')) rows.unshift(this.button([this.p.pic('d-haus', 2, { box: 56 }), el('span', 'cz-text', el('strong', '', 'Haustorte gestalten'), el('small', '', 'Form, Guss, Krönung und Name')), el('em', '', '›')], 'cz-row can', () => this.act.page('haus')));
    if (st !== 'top' && !stationOpen(data.up, st)) rows.unshift(el('p', 'cz-empty', `${STATIONS[st].name} gibt es in der Werkstatt.`));
    const tabs = this.tabs([...STATION_ORDER.map((s) => [s, '', this.p.pic({ tasse: 'd-kaffee', ofen: 'd-schnecke', eisen: 'd-waffel', schuessel: 'd-pudding' }[s], 1.5, { box: 38 })] as [string, string, Node]), ['top', '', this.p.pic('jar-beeren', 1.5, { box: 38 })]], st, (id) => { this.kitchenTab = id as typeof st; this.karte(pr); });
    [...tabs.children].forEach((c, i) => { (c as HTMLElement).ariaLabel = [...STATION_ORDER.map((s) => STATIONS[s].name), 'Obendrauf'][i]; });
    return this.page('Speisekarte', pr, rows, { tabs, note: st === 'top' ? 'Was obendrauf kommt' : `${STATIONS[st].name}: ${STATIONS[st].how}. Karte ${data.menu.length} von ${pr.k.menu}` });
  }

  /** Nelke's drawing board. Every card shows the whole cake with just that part changed. */
  haus(pr: Progress): HTMLElement {
    const { house } = pr.data, kind = this.cakeTab, redraw = () => this.again(this.haus, pr);
    const input = el('input', 'cz-name'); input.value = house.name; input.maxLength = NAME_MAX; input.ariaLabel = 'Name der Haustorte'; input.enterKeyHint = 'done'; input.autocomplete = 'off'; input.spellcheck = false;
    input.onchange = () => { pr.christen(input.value); input.value = house.name; this.act.sound('glue'); }; input.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') input.blur(); };
    const dice = this.button('Idee', 'cz-small', () => { const free = NAMES.filter((n) => n !== house.name); pr.christen(free[Math.floor(Math.random() * free.length)]); input.value = house.name; });
    const cards = partKeys(kind).map((id) => {
      const P = partOf(kind, id), on = house[kind] === id, own = ownsPart(house, kind, id), can = pr.data.coins >= P.cost, tags = kind === 'glaze' ? GLAZES[id as keyof typeof GLAZES].tags.map((t) => TAGS[t]).join(', ') : P.price ? `+${P.price} Taler` : 'Klassisch';
      const b = el('button', `cz-item${on ? ' on' : own ? '' : can ? ' can' : ''}`, el('span', 'cz-box cz-cakebox', this.p.house({ ...house, [kind]: id }, 2)), el('strong', '', P.name), el('small', '', tags), own ? el('em', on ? 'yes' : '', on ? 'Gewählt' : 'Nehmen') : this.money(P.cost)); b.type = 'button';
      b.onclick = () => { if (own) { pr.part(kind, id); this.act.sound('place'); this.act.changed(); redraw(); } else this.pay(b, pr.part(kind, id), redraw); }; return b;
    });
    const tabs = this.tabs([['form', 'Form', null], ['glaze', 'Guss', null], ['deco', 'Krönung', null]], kind, (id) => { this.cakeTab = id as PartKind; this.haus(pr); });
    const list = this.page('Haustorte', pr, cards, { tabs });
    list.classList.add('cz-parts');
    list.parentElement!.querySelector('header')!.after(el('div', 'cz-atelier', el('div', 'cz-stand', this.p.house(house, 4)), el('div', '', el('div', 'cz-namerow', input, dice), el('small', '', `${GLAZES[house.glaze].tags.map((t) => TAGS[t]).join(', ')}`), el('small', '', `${priceOf('haus', pr.data.served.haus)} Taler, ${num(pr.data.served.haus ?? 0)}-mal serviert`))));
    this.onBack = () => this.act.page('karte'); list.parentElement!.querySelector<HTMLElement>(':scope > .key')!.onclick = () => { this.act.sound('back'); this.act.page('karte'); };
    return list;
  }

  /** The door to midnight: the record, and what further rounds bring. */
  nacht(pr: Progress): HTMLElement {
    const best = pr.data.night, go = this.button('Um Mitternacht öffnen', 'key cz-main', () => this.act.midnight(), null);
    const rows = NIGHT_GIFTS.map(({ round, gift, coins }) => { const ok = best.round >= round; return el('div', `cz-row${ok ? ' on' : ''}`, gift ? this.p.pic(`i-${gift}`, 1.5, { box: 56, cls: ok ? '' : 'dark' }) : this.p.pic('talerberg', 2, { box: 56 }), el('span', 'cz-text', el('strong', '', `Runde ${round}`), el('small', '', gift ? (ok ? furniture(gift).name : 'Ein Möbelstück, das es nirgends zu kaufen gibt') : `${num(coins!)} Taler`)), ok ? this.icon('haken') : null); });
    const list = this.page('Mitternacht', pr, [el('div', 'cz-nightcard', el('p', '', 'Das Team schläft, die Stadt nicht. Runde um Runde kommen mehr Gäste. Nach jeder Runde nimmst du einen Zauber mit. Gehen drei Gäste hungrig, ist die Nacht vorbei.'), el('div', '', el('span', '', el('small', '', 'Weiteste Runde'), el('b', '', best.round ? num(best.round) : '–')), el('span', '', el('small', '', 'Meiste Punkte'), el('b', '', best.score ? num(best.score) : '–')))), ...rows]);
    list.after(go); return list;
  }
  /** A breath between two rounds: take one of three. */
  charms(n: NightState, pick: (id: CharmId) => void) {
    const next = twistOf(n.round + 1), own = Object.entries(n.charms) as [CharmId, number][];
    this.toastEl.classList.remove('on');
    this.show(el('section', 'cz-veil cz-breath', el('div', 'cz-card', el('h2', '', `Runde ${n.round} geschafft!`), el('div', 'cz-lives', ...Array.from({ length: Math.max(LIVES, n.lives) }, (_, i) => this.p.pic(i < n.lives ? 'herz' : 'herzleer', 2))),
      next ? el('p', 'cz-next', el('strong', '', `Gleich: ${next.name}`), el('small', '', next.text)) : el('p', '', 'Such dir einen Zauber aus.'),
      ...n.offer!.map((id, i) => { const c = CHARMS[id], have = n.charms[id] ?? 0, b = this.button([this.p.pic(c.pic, 2, { box: 54 }), el('span', 'cz-text', el('strong', '', c.name), el('small', '', c.text)), have && id !== 'schnuppe' && id !== 'herz' ? el('em', '', `Stufe ${have + 1}`) : null], 'cz-row cz-charm', () => { this.close(); pick(id); }, 'wish'); b.style.setProperty('--d', String(i)); return b; }),
      own.length ? el('div', 'cz-own', ...own.map(([id, k]) => el('span', '', this.p.pic(CHARMS[id].pic, 1.5, { box: 36 }), k > 1 ? el('b', '', String(k)) : null))) : null)));
  }
  nightResult(r: NightResult, again: () => void, done: () => void) {
    this.toastEl.classList.remove('on');
    const far = r.round > r.best.round, high = r.score > r.best.score, next = NIGHT_GIFTS.find((g) => g.round > Math.max(r.round, r.best.round));
    this.show(el('section', 'cz-veil', el('div', 'cz-card cz-bill cz-dawn', el('div', 'cz-awning'), el('h2', '', 'Der Morgen graut'), el('div', 'cz-nightcard', el('div', '', el('span', far ? 'new' : '', el('small', '', far ? 'Neuer Rekord: Runde' : 'Runde'), el('b', '', num(r.round))), el('span', high ? 'new' : '', el('small', '', high ? 'Neuer Rekord: Punkte' : 'Punkte'), el('b', '', num(r.score))))),
      el('p', '', `${num(r.plates)} Teller um Mitternacht. ${far || high ? 'So lang war noch keine Nacht!' : `Dein Rekord: Runde ${num(r.best.round)}, ${num(r.best.score)} Punkte.`}`),
      ...r.won.map(({ gift, coins }) => el('p', 'cz-news gold', gift ? this.p.pic(`i-${gift}`, 1, { box: 34 }) : this.icon('taler', 1.5), gift ? `Geschenk: ${furniture(gift).name}. Steht im Lager.` : `${num(coins!)} Taler für Runde ${NIGHT_GIFTS.find((g) => g.coins === coins)!.round}`)),
      next ? el('small', 'cz-soft', `Das nächste Geschenk wartet in Runde ${next.round}.`) : null, this.button('Noch eine Nacht', 'key cz-main', again, null), this.button('Schlafen gehen', 'cz-link', done, 'back'))));
    this.onBack = done;
  }

  werkstatt(pr: Progress): HTMLElement {
    const { data } = pr, icons: Record<UpgradeId, string> = { raum: 'door', karte: 'ic-karte', eisen: 'st-platte', schuessel: 'st-schuessel-k', ofen: 'st-ofen-k', glut: 'i-kamin', platte: 'd-waffel', tablett: 'd-keks', kanne: 'st-tasse-k', besen: 'besen', team: 'kellner', zauber: 'z-wald' };
    const list = [...UPGRADE_IDS].sort((a, b) => rank(a) - rank(b)); function rank(u: UpgradeId) { const s = pr.nextStep(u); return !s ? 9e5 : s.level * 1000 + s.cost / 10; }
    return this.page('Werkstatt', pr, list.map((u) => {
      const U = UPGRADES[u], s = pr.nextStep(u), n = data.up[u], need = u === 'platte' && !data.up.eisen ? 'Eisen fehlt' : u === 'besen' && !data.up.schuessel ? 'Schüssel fehlt' : '', lock = s && pr.lock(s), can = this.canUpgrade(pr, u);
      const b = el('button', `cz-row${!s ? ' own' : can ? ' can' : lock || need ? ' shut' : ''}`, this.p.pic(icons[u], 2, { box: 52 }), el('span', 'cz-text', el('strong', '', U.name), el('small', '', s ? `${U.text}. Nächstes: ${s.note}` : U.text), U.steps.length > 1 ? el('span', 'cz-pips', ...U.steps.map((_, i) => el('i', i < n ? 'on' : ''))) : null), !s ? this.icon('haken') : need ? el('em', '', need) : lock ? el('em', '', this.icon('schloss', 1), this.lockText(lock)) : this.money(s.cost));
      b.type = 'button'; b.disabled = !s; b.onclick = () => this.pay(b, pr.upgrade(u), () => { if (u === 'eisen' || u === 'schuessel') this.toast('Neue Station steht in der Küche!', 3); this.again(this.werkstatt, pr); }); return b;
    }));
  }
  team(pr: Progress): HTMLElement {
    const { data } = pr, redraw = () => this.again(this.team, pr);
    return this.page('Team', pr, HELPER_IDS.map((h) => {
      const H = HELPERS[h], n = data.helpers[h] ?? 0, lock = pr.lock(H), cost = pr.helperCost(h), on = data.team.includes(h);
      const train = cost === null ? el('em', '', 'Ausgelernt') : lock ? el('em', '', this.icon('schloss', 1), this.lockText(lock)) : this.button([n ? 'Schulen' : 'Einstellen', this.money(cost)], `cz-small${data.coins >= cost ? ' can' : ''}`, () => { const ok = pr.hire(h); if (ok) { this.act.sound('buy'); this.act.changed(); redraw(); } else { this.act.sound('nope'); this.toast('Dafür reichen die Taler noch nicht'); } }, null);
      return el('div', `cz-row tall${on ? ' on' : lock && !n ? ' shut' : ''}`, this.p.pic(h, 2.5, { box: 72, cls: lock && !n ? 'dark' : '' }), el('span', 'cz-text', el('strong', '', `${H.name}, ${H.job}`), el('small', '', H.text), n ? el('span', 'cz-pips', ...[0, 1, 2, 3, 4].map((i) => el('i', i < n ? 'on' : ''))) : null, el('small', '', `Lohn ${n ? pr.wage(h) : H.wage} Taler am Tag`), el('span', 'cz-pair', train, n ? this.button(on ? 'Hat Dienst' : 'Hat frei', `cz-small${on ? ' yes' : ''}`, () => { if (pr.toggleTeam(h)) { this.act.changed(); redraw(); } else { this.act.sound('nope'); this.toast(`Nur ${pr.k.team} ${pr.k.team > 1 ? 'Helfer' : 'Platz'} in der Personalstube`); } }) : null)));
    }), { note: `${data.team.length} von ${pr.k.team} im Dienst` });
  }

  /** The young snails: who lives where, what they carry, and what that is good for at home. */
  private kinder(pr: Progress, tabs: HTMLElement): HTMLElement {
    const open = PLACE_ORDER.filter((id) => pr.pupilOpen(id)), done = PLACE_ORDER.filter((id) => pr.data.pupils[id] === 3).length, money = pocketMoney(pr.data.pupils);
    return this.page('Reise', pr, [...PLACE_ORDER.map((id) => {
      const P = PUPILS[id], ok = pr.pupilOpen(id), n = pr.data.pupils[id] ?? 0, cost = pr.pupilCost(id);
      if (!ok) return id === PLACE_ORDER[open.length] ? el('div', 'cz-row shut', this.p.pic(`kl-${id}-0`, 1.5, { box: 84, cls: 'dark' }), el('span', 'cz-text', el('strong', '', '???'), el('small', '', id === 'blueten' ? 'Wohnt dort, wo Zimta geschlüpft ist' : 'Meldet sich, wenn ihr weiterzieht'))) : null;
      const b = cost === null ? el('em', 'yes', this.icon('haken', 1), 'Fertig!') : this.button([`${STAGES[n]} bauen`, this.money(cost)], `cz-small${pr.data.coins >= cost ? ' can' : ''}`, () => { if (!this.act.teach(id)) { this.shakeNo(b); this.toast('Dafür reichen die Taler noch nicht'); } }, null);
      return el('div', `cz-row tall cz-kid${n === 3 ? ' on' : ''}`, this.p.pic(`kl-${id}-${n}`, 1.5, { box: 96 }), el('span', 'cz-text', el('strong', '', P.name), el('small', '', P.about), el('span', 'cz-pips', ...[0, 1, 2].map((i) => el('i', i < n ? 'on' : ''))), el('small', 'cz-perk', n ? P.perkText(n) : `Hilft dann: ${P.perkText(1)}`), n && n < 3 ? el('small', '', `Mit ${STAGES[n]}: ${P.perkText(n + 1)}`) : null, b));
    })], { tabs, note: done === 6 ? 'Sechs kleine Cafés. Was für eine Bande!' : money ? `Sie schicken euch jeden Abend ${num(money)} Taler` : 'Hilf ihnen beim Anfangen, dann helfen sie dir' });
  }
  /** All seven crawl through the meadow. */
  reunion(pr: Progress, done: () => void) {
    const t = pr.data.totals, art = el('div', 'cz-art'); art.style.setProperty('--img', `url(${titleUrl})`);
    this.toastEl.classList.remove('on');
    this.show(el('section', 'cz-crawl cz-reunion', el('h2', '', 'Das große Schneckentreffen'), el('p', '', 'Sieben Cafés auf sieben Rücken'), art, el('div', 'cz-meadow'), el('div', 'cz-start', el('div', 'cz-thanks', ...([['Tage', pr.data.day - 1], ['Teller', t.served], ['Perfekte', t.perfect], ['Herzen', pr.allHearts]] as const).map(([a, n]) => el('span', '', el('b', '', num(n)), el('small', '', a)))), this.button('Danke, Zimta!', 'key cz-main', done))));
  }

  reise(pr: Progress): HTMLElement {
    const bar = PLACE_ORDER.some((id) => pr.pupilOpen(id)) ? this.tabs([['orte', 'Orte', null], ['kinder', 'Schneckenkinder', null]], this.roadTab, (id) => { this.roadTab = id as 'orte'; this.reise(pr); }) : undefined;
    if (bar && pr.canTeach && this.roadTab !== 'kinder') bar.lastElementChild!.append(el('b', 'cz-dot'));
    if (bar && this.roadTab === 'kinder') return this.kinder(pr, bar);
    const { data } = pr, goals = pr.goals(), far = PLACE_ORDER.indexOf(data.far);
    const list = this.page('Reise', pr, PLACE_ORDER.map((id, i) => {
      const P = PLACES[id], here = data.place === id, open = i <= far, next = pr.next === id, pic = el('div', `cz-view v-${id}`, this.p.pic(`sz-${id}`, 1.5)); if (!open && !next) pic.classList.add('dark');
      const go = here ? el('em', 'yes', 'Hier seid ihr') : open || next ? this.button(next ? 'Weiterziehen' : 'Zurückkriechen', `cz-small${next ? ' can' : ''}`, () => this.act.travel(id), null) : el('em', '', this.icon('schloss', 1), i === far + 1 ? 'Erst die Ziele' : 'Noch weit');
      return el('div', `cz-place${here ? ' here' : ''}`, pic, el('div', 'cz-place-text', el('strong', '', open || next ? P.name : '???'), el('small', '', open || next ? `${P.line}. Gefragt: ${TAGS[P.demand]}` : 'Zimta summt nur geheimnisvoll'), here && i === far ? el('ul', 'cz-goals', ...goals.map((g) => el('li', g.done ? 'done' : '', this.p.pic(g.done ? 'haken' : 'sternleer', 1), el('span', '', g.goal.text), el('b', '', `${num(g.have)}/${num(g.goal.n)}`)))) : null, go, open ? this.feastBox(pr, id, here) : null));
    }), { tabs: bar, note: data.far === 'blueten' && goals.every((g) => g.done) ? 'Alle Ziele erreicht. Zimta ist sehr stolz auf dich.' : 'Sind alle Ziele geschafft, zieht Zimta weiter' });
    const here = list.querySelector<HTMLElement>('.here'); if (here) list.scrollTop = here.offsetTop - list.offsetTop;
    return list;
  }

  private medal(n: number) { const m = el('i', `cz-medal m${n}`); m.ariaLabel = MEDAL_NAMES[n]; return m; }
  private feastBox(pr: Progress, id: PlaceId, here: boolean) {
    const F = FEASTS[id], best = pr.medals(id), lock = pr.feastLock;
    const b = here && !lock ? this.button(['Fest feiern', this.money(pr.feastCost)], `cz-small${pr.data.coins >= pr.feastCost ? ' can' : ''}`, () => { if (pr.data.coins < pr.feastCost) { this.shakeNo(b!); this.toast('Dafür reichen die Taler noch nicht'); } else this.act.feast(); }, null) : null;
    return el('div', 'cz-feast', this.medal(best), el('div', '', el('strong', '', F.name), el('small', '', lock ? `Ab ${this.lockText(lock)}` : F.rule), here && !lock ? el('small', '', best < 3 ? `Gold bringt: ${furniture(F.prize).name}` : 'Gold! Schöner geht es nicht.') : null, b));
  }
  private bookTabs(pr: Progress) { return this.tabs([['gaeste', 'Stammgäste', null], ['tales', 'Plausch', null], ['album', pr.readyStickers ? `Album (${pr.readyStickers})` : 'Album', null]], this.bookTab, (id) => { this.bookTab = id as 'gaeste'; this.gaeste(pr); }); }
  /** Sticker book. Finished ones wait to be glued in by hand, that is the fun of it. */
  private album(pr: Progress, last = ''): HTMLElement {
    const n = pr.data.stickers.length, next = TROPHIES.find(([k]) => n < k && pr.data.stickers.length < k), order = { ready: 0, open: 1, glued: 1 };
    const list = this.page('Gästebuch', pr, STICKERS.map((s, i) => ({ s, i, state: pr.sticker(s.id) })).sort((a, b) => order[a.state] - order[b.state] || a.i - b.i).map(({ s, state }) => {
      const have = Math.min(s.n, s.have(pr)), b = this.button([this.p.pic(s.pic, 2, { box: 54, cls: state === 'open' ? 'dark' : '' }), el('strong', '', s.name), state === 'open' ? el('small', '', s.text) : null, state === 'glued' ? null : state === 'ready' ? el('em', '', 'Einkleben') : s.n > 1 ? el('div', 'cz-meter', (() => { const q = el('i'); q.style.width = `${(have / s.n) * 100}%`; return q; })()) : null], `cz-sticker ${state}${last === s.id ? ' fresh' : ''}`, () => {
        const r = this.act.glue(s.id);
        if (!r) return this.toast(state === 'glued' ? s.text : `${s.text} (${num(have)} von ${num(s.n)})`);
        this.toast(`${s.name}: +${num(r.pay)} Taler`); if (r.gift) { this.act.sound('won'); this.gift(r.gift, 'Das Stickeralbum', () => this.album(pr)); } else this.again(this.album, pr, s.id);
      }, state === 'ready' ? null : 'tap'); return b;
    }), { tabs: this.bookTabs(pr), note: next ? `${n} von ${STICKERS.length} Stickern. Bei ${next[0]} gibt es ein Geschenk.` : n < STICKERS.length ? `${n} von ${STICKERS.length} Stickern` : 'Alle Sticker eingeklebt. Was für ein Album!' });
    list.classList.add('cz-stickers'); return list;
  }
  /** Stories told after closing time, to read again. */
  private tales(pr: Progress): HTMLElement {
    const rows = TALES.map((t) => { const told = pr.data.tales.includes(t.id), faces = el('span', 'cz-duo', ...t.who.map((k) => this.p.pic(`${k}-f-s`, 1.5, { box: 46, cls: pr.hearts(k) ? '' : 'dark' })));
      const need = t.who.filter((k) => pr.hearts(k) < t.hearts).map((k) => (pr.data.friends[k] ? FRIENDS[k].name : '???')), text = told ? 'Noch einmal lauschen' : need.length ? `${need.join(' und ')}: ${t.hearts} ${t.hearts > 1 ? 'Herzen' : 'Herz'} nötig` : 'Kommt an einem der nächsten Abende';
      return told ? this.button([faces, el('span', 'cz-text', el('strong', '', t.name), el('small', '', text)), el('em', '', '›')], 'cz-row on', () => this.act.tale(t.id)) : el('div', 'cz-row shut', faces, el('span', 'cz-text', el('strong', '', '???'), el('small', '', text))); });
    return this.page('Gästebuch', pr, rows, { tabs: this.bookTabs(pr), note: `${pr.data.tales.length} von ${TALES.length} Geschichten nach Ladenschluss` });
  }
  gaeste(pr: Progress): HTMLElement {
    if (this.bookTab === 'tales') return this.tales(pr);
    if (this.bookTab === 'album') return this.album(pr);
    const list = this.page('Gästebuch', pr, KINDS.map((k) => {
      const F = FRIENDS[k], n = pr.data.friends[k] ?? 0, h = pr.hearts(k), met = n > 0;
      return el('div', `cz-row tall friend${met ? '' : ' shut'}`, this.p.pic(`${k}-f-s`, 2.5, { box: 78, cls: met ? '' : 'dark' }), el('span', 'cz-text', el('strong', '', met ? F.name : '???'), el('span', 'cz-stars', ...[0, 1, 2, 3].map((i) => this.p.pic(i < h ? 'herz' : 'herzleer', 1.5))), el('small', '', met ? `${F.about}. Liebt ${h ? DISHES[F.loves].name : 'noch ein Geheimnis'}.` : `Eine ${SPECIES[k].name}-Bekanntschaft. ${SPECIES[k].places.map((p) => (PLACE_ORDER.indexOf(p) <= PLACE_ORDER.indexOf(pr.data.far) ? PLACES[p].name : '???')).slice(0, 2).join(', ')}`.replace('Eine ', 'Noch nicht getroffen: ').replace('-Bekanntschaft', '')), ...F.lines.slice(0, h).map((l) => el('q', '', l))));
    }), { tabs: this.bookTabs(pr), note: `${pr.allHearts} von ${KINDS.length * 4} Herzen` });
    for (const k of KINDS) if (pr.hearts(k)) pr.data.seen.push(`herz:${k}:${pr.hearts(k)}`); pr.data.seen = [...new Set(pr.data.seen)]; pr.write();
    return list;
  }

  /* ------------------------------------------------ furnishing */
  shop(pr: Progress, editing: FurnitureId | null, left = 0) {
    const { data } = pr, cosy = cosiness(data.room), tab = this.tab, redraw = () => this.shop(pr, null, strip.scrollLeft);
    const strip = el('div', 'cz-strip');
    if (tab === 'surface') strip.append(...(['wall', 'floor'] as const).flatMap((kind) => Object.entries(kind === 'wall' ? WALLS : FLOORS).map(([id, S0]) => {
      const S = S0 as { name: string; cost: number; level: number; cosy: number; place?: PlaceId }, own = ((kind === 'wall' ? data.walls : data.floors) as string[]).includes(id), on = (kind === 'wall' ? data.room.wall : data.room.floor) === id, lock = own ? null : pr.lock(S);
      const b = el('button', `cz-item${on ? ' on' : lock ? ' shut' : ''}`, this.p.pic(`${kind === 'wall' ? 'w' : 'b'}-${id}-0`, 1.5, { box: 62 }), el('strong', '', S.name), own ? el('em', '', on ? 'Aktiv' : 'Nehmen') : lock ? el('em', '', this.lockText(lock)) : this.money(S.cost)); b.type = 'button';
      b.onclick = () => this.pay(b, on || pr.surface(kind, id), redraw); return b;
    })), ...(['hat', 'awning'] as const).flatMap((kind) => [null, ...PLACE_ORDER.slice(0, PLACE_ORDER.indexOf(data.far) + 1)].map((id) => {
      const on = (data.room[kind] ?? null) === id, look = id ?? data.place, n = PLACE_ORDER.indexOf(look);
      const pic = kind === 'hat' ? this.p.pic(`z-${look}`, 1, { box: 62 }) : el('span', 'cz-box cz-stripes', ...[0, 1, 0, 1].map((i) => this.p.pic(`awn-${n}-${i}`, 1.5))), b = el('button', `cz-item${on ? ' on' : ''}`, pic, el('strong', '', id ? `${kind === 'hat' ? 'Hut' : 'Markise'} ${PLACES[id].name}` : kind === 'hat' ? 'Hut passend zum Ort' : 'Markise passend zum Ort'), el('em', '', on ? 'Aktiv' : 'Nehmen')); b.type = 'button';
      b.onclick = () => { pr.dress(kind, id); this.act.sound('place'); this.act.changed(); redraw(); }; return b;
    })));
    else {
      const items = FURNITURE_IDS.filter((id) => furniture(id).at === tab && (!furniture(id).gift || (data.store[id] ?? 0) > 0)), rank = (id: FurnitureId) => ((data.store[id] ?? 0) ? 0 : pr.lock(furniture(id)) ? 2e6 + furniture(id).level * 1e4 : 1e6) + furniture(id).cost;
      strip.append(...items.sort((a, b) => rank(a) - rank(b)).map((id) => {
        const f = furniture(id), n = data.store[id] ?? 0, lock = n ? null : pr.lock(f);
        const b = el('button', `cz-item${lock ? ' shut' : ''}`, this.p.pic(`i-${id}`, 1.5, { box: 62, cls: lock && 'place' in lock ? 'dark' : '' }), el('strong', '', f.name), el('small', '', el('i', 'cz-heart'), `${f.cosy}`, f.seats ? ` · ${f.seats.length} ${f.seats.length > 1 ? 'Plätze' : 'Platz'}` : ''), n ? el('em', 'yes', `Im Lager: ${n}`) : lock ? el('em', '', this.lockText(lock)) : this.money(f.cost)); b.type = 'button';
        b.onclick = () => { if (lock) return this.shakeNo(b); if (!n && !pr.buy(id)) return this.shakeNo(b); if (!n) this.act.sound('buy'); this.act.edit.pick(id); }; return b;
      }));
    }
    const bar = editing ? el('div', 'cz-editbar', el('strong', '', furniture(editing).name), el('div', '', furniture(editing).w > 1 || furniture(editing).at === 'floor' ? this.button('Drehen', 'cz-small', () => this.act.edit.turn()) : null, this.button('Ins Lager', 'cz-small', () => this.act.edit.store(), 'back'), this.button('Hinstellen', 'key', () => { if (!this.act.edit.drop()) { this.act.sound('nope'); this.toast('Hier passt es nicht'); } }, null)), el('small', '', 'Zum Verschieben im Raum ziehen'))
      : el('div', '', this.tabs([['floor', 'Möbel', null], ['rug', 'Teppiche', null], ['wall', 'Wand', null], ['surface', 'Aussehen', null]], tab, (id) => { this.tab = id as typeof tab; this.shop(pr, null); }), strip);
    const done = () => (editing ? this.act.edit.store() : this.act.page(null));
    this.show(el('section', 'cz-edit', el('header', 'cz-top', this.button('‹', 'cz-out', done, 'back'), el('div', 'cz-cosy', el('i', 'cz-heart'), el('b', '', `${cosy.total} Gemütlichkeit`), el('small', '', cosy.style ? `${STYLES[cosy.style]} +${cosy.bonus}` : 'Mehr Trinkgeld und Geduld')), this.money(data.coins, 'big')),
      el('div', `cz-shop${editing ? ' editing' : ''}`, bar, editing ? null : this.button('Fertig', 'key quiet', done, 'back'))));
    strip.scrollLeft = left; this.onBack = done;
  }

  /* ------------------------------------------------ evening */
  result(pr: Progress, setup: DaySetup, st: DayStats, r: DayResult, done: () => void) {
    this.toastEl.classList.remove('on');
    const line = (a: string, n: number, cls = '') => el('div', cls, el('span', '', a), el('b', '', `${n < 0 ? '−' : ''}${num(Math.abs(n))}`));
    const stars = Number(st.served > 0) + Number(st.served > 0 && !st.angry) + Number(st.served > 0 && st.perfect >= st.served * 0.6), fav = Object.entries(st.dishes).sort((a, b) => b[1] - a[1])[0] as [DishId, number] | undefined;
    const news: Kid[] = [
      ...r.goals.map((g) => el('p', 'cz-news', this.icon('haken', 1), `Ziel geschafft: ${g.text}`)), r.canTravel ? el('p', 'cz-news gold', this.icon('ic-koffer', 1), 'Zimta scharrt mit dem Fuß. Weiter geht die Reise!') : null,
      ...r.ranks.map((d) => el('p', 'cz-news', this.p.pic(`m-${d}`, 1.5), `${DISHES[d].name}: ein Stern mehr, höherer Preis`)), r.record ? el('p', 'cz-news', this.icon('taler', 1), 'Neuer Kassenrekord!') : null,
    ];
    const f = r.feast, party = f ? el('div', 'cz-party', this.medal(f.medal), el('div', '', el('strong', '', f.medal ? `${MEDAL_NAMES[f.medal]}!` : 'Knapp vorbei'), el('div', 'cz-meter', (() => { const i = el('i'); i.style.width = `${Math.min(100, f.share * 100)}%`; return i; })(), ...MEDALS.map((m) => { const t = el('b'); t.style.left = `${m * 100}%`; return t; })), el('small', '', [f.medal < 3 ? `Für ${MEDAL_NAMES[f.medal + 1]} fehlen ${Math.max(1, Math.ceil((MEDALS[f.medal] - f.share) * 100))} von 100 Punkten` : 'Das ganze Tal redet davon', f.prize ? `Preisgeld ${num(f.prize)} Taler` : '', f.gift ? `${furniture(f.gift).name} im Lager` : ''].filter(Boolean).join('. ')))) : null;
    const lv = r.level > r.levelBefore ? el('div', 'cz-up', el('strong', '', `Stufe ${r.level}!`), el('small', '', Array.from({ length: r.level - r.levelBefore }, (_, i) => pr.unlocks(r.levelBefore + 1 + i)).flat().slice(0, 6).join(' · ') || 'Das Café spricht sich herum')) : null;
    this.show(el('section', 'cz-veil', el('div', 'cz-card cz-bill', el('div', 'cz-awning'), el('h2', '', f ? FEASTS[f.place].name : `Tag ${setup.day}`), party ?? el('div', 'cz-rating', ...[0, 1, 2].map((i) => { const s = this.p.pic(i < stars ? 'stern' : 'sternleer', 3); s.style.setProperty('--d', String(i)); return s; })),
      el('p', '', `${st.served} Teller, davon ${st.perfect} perfekt${st.angry ? `. ${st.angry} ${st.angry > 1 ? 'Gäste gingen' : 'Gast ging'} hungrig` : ''}${fav ? `. Renner: ${DISHES[fav[0]].name}` : ''}`),
      el('div', 'cz-sums', line('Verkauft', r.sales), line('Trinkgeld', r.tips), line('Zutaten', -r.goods), r.wages ? line('Löhne', -r.wages) : null, r.pocket ? line('Von den Schneckenkindern', r.pocket) : null, line('Gewinn', r.net, 'sum'), line('Ansehen', r.rep, 'rep')), r.wishes.length ? el('div', 'cz-wishes', ...r.wishes.map(({ wish: w, done: ok }) => el('div', ok ? 'done' : 'missed', this.p.pic(wishIcon(w), 1.5, { box: 26 }), el('span', '', soft(wishText(w))), el('b', '', ok ? `+${num(w.pay)}` : '')))) : null, lv, ...news, this.button('Feierabend', 'key cz-main', done))));
    this.count(); this.onBack = done;
  }
  /** The sums roll up one after the other. */
  private count() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const card = this.screen, rows = [...card!.querySelectorAll<HTMLElement>('.cz-sums b')].map((b) => ({ b, to: Number(b.textContent!.replace(/\./g, '').replace('−', '-')) })), t0 = performance.now(); let heard = -1;
    const step = () => {
      if (this.screen !== card) return;
      const t = (performance.now() - t0) / 1000 - 0.3, at = Math.floor(t / 0.22);
      rows.forEach(({ b, to }, i) => { const n = Math.round(to * Math.min(1, Math.max(0, (t - i * 0.22) / 0.4))); b.textContent = `${n < 0 ? '−' : ''}${num(Math.abs(n))}`; });
      if (at > heard && at < rows.length) { heard = at; this.act.sound('coin'); }
      if (t < rows.length * 0.22 + 0.4) requestAnimationFrame(step);
    };
    step();
  }
  gift(id: FurnitureId, from: string, done: () => void) { this.show(el('section', 'cz-veil', el('div', 'cz-card cz-gift', el('h2', '', 'Ein Geschenk!'), el('div', 'cz-present', this.p.pic(`i-${id}`, 3)), el('p', '', `${from} schenkt dir: ${furniture(id).name}. Es steht im Lager unter Einrichten.`), this.button('Danke!', 'key cz-main', done)))); }
  /** Zimta crawls through the picture while the place changes. */
  crawl(to: PlaceId, done: () => void) {
    const art = el('div', 'cz-art'); art.style.setProperty('--img', `url(${titleUrl})`);
    this.show(el('section', 'cz-crawl', el('h2', '', PLACES[to].name), el('div', 'cz-crawler', art))); window.setTimeout(done, 2600);
  }
}
