import './ui.css';
import iconsUrl from '../art/icons.png?url';
import toolsUrl from '../art/geraete.png?url';
import guestsUrl from '../art/gaeste.png?url';
import cakesUrl from '../art/torten.png?url';
import cooksUrl from '../art/koeche.png?url';
import perksUrl from '../art/zutaten.png?url';
import { CAKES, CAKE_NAMES, MEDALS, type CakeId, type Medal } from '../orden';
import { STAMPS, type Progress } from '../progress';
import type { Dish } from '../sim/daily';
import { AIMS, BOOK, BOOK_ORDER, GUESTS, SPELLS, SPELL_ORDER, TASTES, TILE, TOWERS, TOWER_ORDER, TWISTS, type Aim, type BookId, type GuestId, type Level, type SpellId, type Taste, type TowerId } from '../sim/data';
import { COOKS, COOK_ORDER, type CookId } from '../sim/koch';
import { ELITES, PERKS, PERK_ORDER, type EliteId, type PerkId } from '../sim/zutaten';
import { MAPS, WORLDS, WORLD_ORDER, mapById, type MapDef, type WorldId } from '../sim/maps';
import { BREAK, type Mode, type Tower, type World } from '../sim/world';
import { ICONS, type Icon } from './icons';

/** Order of the frames in art/geraete.png (three each) and art/gaeste.png. */
const TOOL_STRIP: TowerId[] = ['toaster', 'honig', 'muffin', 'pfeffer', 'eis', 'tee', 'nuss', 'dose', 'pudding', 'popcorn'];
export const GUEST_STRIP: GuestId[] = ['ameise', 'kaefer', 'schnecke', 'wespe', 'maus', 'raupe', 'falter', 'krebs', 'moewe', 'frosch', 'igel', 'waschbaer', 'fledermaus', 'pinguin', 'elch', 'dachs', 'krebsbaron', 'langfinger', 'brummbaer', 'hamster', 'ente', 'kueken', 'gespenst', 'koenigin'];
export const MODES: Record<Mode, { name: string; text: string }> = {
  normal: { name: 'Normal', text: '' },
  hart: { name: 'Heißhunger', text: 'Alle sind hungriger, und ein Teil der Küche fehlt.' },
  endlos: { name: 'Endlos', text: 'Es hört nicht auf. Dafür gibt es alle drei Wellen eine Geheimzutat.' },
  tag: { name: 'Tagesgericht', text: '' },
};
/** What a player picks on the map screen. */
const PICKS: Mode[] = ['normal', 'hart', 'endlos'];
/** Which tastes work together. */
const PAIRS: Partial<Record<Taste, string>> = { scharf: 'Kombi: 35 % mehr bei klebrigen Gästen', salzig: 'Kombi: 35 % mehr bei gefrorenen Gästen' };

type Kid = Node | string | number | null | false | undefined;
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...kids.filter((k): k is Node | string | number => k !== null && k !== false && k !== undefined).map((k) => (typeof k === 'number' ? String(k) : k)));
  return e;
}
const strip = (cls: string, i: number, size: number) => { const e = el('i', `ks-pic ${cls}`); e.style.setProperty('--i', String(i)); e.style.setProperty('--s', `${size}px`); return e; };
const icon = (name: Icon, size = 24) => strip('icon', ICONS.indexOf(name), size);
const tool = (id: TowerId, look: 0 | 1 | 2 = 0, size = 60) => strip('tool', TOOL_STRIP.indexOf(id) * 3 + look, size);
const cakePic = (id: CakeId, size: number) => strip('cake', CAKES.indexOf(id), size);
const face = (id: GuestId, size = 40) => strip('guest', GUEST_STRIP.indexOf(id), size);
const cookPic = (id: CookId, size: number) => strip('cook', COOK_ORDER.indexOf(id), size);
const perkPic = (id: PerkId, size: number) => strip('perk', PERK_ORDER.indexOf(id), size);
const SKILL: Record<CookId, Icon> = { minka: 'wirbel', bruno: 'wuff', flora: 'eilig' };
const nice = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
const taste = (t: Taste, word = false) => el('span', `ks-taste ${t}`, icon(t, 24), word && TASTES[t].name);
const starRow = (n: number, of = 3, size = 24) => { const e = el('span', 'ks-stars', ...Array.from({ length: of }, (_, i) => icon(i < n ? 'stern' : 'sternleer', size))); e.setAttribute('role', 'img'); e.ariaLabel = `${n} von ${of} Sternen`; return e; };
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** What a level does, in figures. `next` shows where each of them goes. */
function figures(kind: TowerId, a: Level, next?: Level) {
  const out: HTMLElement[] = [], per = (l: Level) => (l.cd ? 1 / l.cd : 0);
  const row = (i: Icon, name: string, now: number, then: number | undefined, text: (n: number) => string) => {
    if (!now && !then) return;
    const grows = then !== undefined && text(then) !== text(now), e = el('li', grows ? 'up' : '', icon(i, 24), el('span', '', name), el('b', '', grows ? (now ? `${text(now)} → ${text(then!)}` : text(then!)) : text(now)));
    out.push(e);
  };
  const flow = kind === 'honig' || kind === 'tee' || kind === 'pudding';
  row('schaden', flow ? 'Sättigt pro Sekunde' : 'Sättigt', a.dmg, next?.dmg, (n) => String(Math.round(n)));
  row('stueck', 'Bissen', a.bites ?? 0, next && (next.bites ?? 0), (n) => String(Math.round(n)));
  if (kind === 'pudding') { row('tempo', 'Neu nach', a.again!, next?.again, (n) => `${nice(n)} s`); return el('ul', 'ks-figures', ...out); }
  if (!flow || next?.hold) row('tempo', 'Pro Sekunde', per(a), next && per(next), nice);
  row('weite', 'Reichweite', a.range, next?.range, (n) => `${nice(n / TILE)} Felder`);
  row('klebrig', 'Bremst', (a.slow ?? 0) * 100, next && (next.slow ?? 0) * 100, (n) => `${Math.round(n)} %`);
  row('taler', 'Taler pro Welle', a.coins ?? 0, next && (next.coins ?? 0), (n) => String(n));
  row('stern', 'Nachbarn stärker', (a.boost ?? 0) * 100, next && (next.boost ?? 0) * 100, (n) => `${Math.round(n)} %`);
  return el('ul', 'ks-figures', ...out);
}

export interface Actions {
  sound(kind: 'tap' | 'back' | 'nope' | 'upgrade' | 'star'): void;
  look(map: string): void;
  start(map: string, mode: Mode): void;
  daily(dish: Dish): void;
  cake(id: CakeId): void;
  resume(): void;
  build(kind: TowerId): void;
  ghost(kind: TowerId | null): void;
  /** A thing pulled off the shelf: where the finger is, and whether it let go. */
  drag(kind: TowerId, x: number, y: number, end: 'no' | 'drop' | 'cancel'): void;
  upgrade(path: 0 | 1 | null): void;
  sell(): void;
  aim(a: Aim): void;
  spell(id: SpellId): void;
  cook(): void;
  skill(): void;
  wave(): void;
  speed(): void;
  shut(): void;
  /** The space for the map changed. */
  layout(): void;
}
export interface Resume { map: string; mode: Mode; wave: number }

export class Ui {
  private screen: HTMLElement | null = null;
  private hudEl: HTMLElement | null = null;
  private sheetEl: HTMLElement | null = null;
  private bits: Record<string, HTMLElement> = {};
  private seen: Record<string, unknown> = {};
  private toasts: { kids: Kid[]; time: number; cls: string }[] = [];
  private toastTimer = 0; private toastEl = el('div', 'ks-toast');
  private tipEl: HTMLElement | null = null; private tipText = '';
  private ghost: TowerId | null = null;
  /** What the open sheet depends on, so it is only rebuilt when that changes. */
  private sheetKey = ''; private refresh: (() => void) | null = null;
  wide = false;

  constructor(private root: HTMLElement, private act: Actions, private haptic: (k: 'tick' | 'bump') => void) {
    for (const [k, u] of [['icons', iconsUrl], ['tools', toolsUrl], ['guests', guestsUrl], ['cakes', cakesUrl], ['cooks', cooksUrl], ['perks', perksUrl]]) root.style.setProperty(`--${k}`, `url(${u})`);
    this.toastEl.setAttribute('role', 'status');
    root.append(this.toastEl);
  }

  private button(label: Kid | Kid[], cls: string, run: () => void, sound: 'tap' | 'back' | null = 'tap', name = '') {
    const b = el('button', cls, ...(Array.isArray(label) ? label : [label]));
    b.type = 'button'; if (name) b.ariaLabel = name;
    b.onclick = () => { if (sound) this.act.sound(sound); this.haptic('tick'); run(); };
    return b;
  }
  private show(e: HTMLElement | null) { this.screen?.remove(); this.screen = e; if (e) this.root.append(e); this.act.layout(); }
  close() { this.show(null); }
  get open() { return !!this.screen; }

  /** Screen edges that menus cover, in CSS pixels. */
  covered() {
    const W = innerWidth, H = innerHeight, box = (e?: Element | null) => e?.getBoundingClientRect();
    if (this.hudEl) {
      const top = box(this.bits.top)!, bottom = box(this.sheetEl && !this.wide ? this.sheetEl : this.bits.bar)!;
      return this.wide ? { top: 0, right: W - box(this.hudEl.querySelector('.ks-side'))!.left, bottom: 0, left: 0 } : { top: top.bottom, right: 0, bottom: H - bottom.top, left: 0 };
    }
    const card = box(this.screen?.querySelector('.ks-card')), head = box(this.screen?.querySelector('.ks-logo'));
    if (!card || !head) return { top: 0, right: 0, bottom: 0, left: 0 };
    return card.left > W * 0.3 ? { top: 0, right: W - card.left, bottom: 0, left: 0 } : { top: head.bottom, right: 0, bottom: H - card.top, left: 0 };
  }

  /* ------------------------------------------------ title */
  title(p: Progress, resume: Resume | null, map = p.data.map) {
    this.hud(null); this.tip(null);
    let id = p.open(map) ? map : 'w1', mode: Mode = 'normal';
    const tabs = el('div', 'ks-tabs'), body = el('div', 'ks-map');
    const s = el('section', 'ks-title'), pick = (m: string) => { id = m; mode = 'normal'; p.data.map = m; p.write(); this.act.look(m); draw(); };
    const firstOf = (w: WorldId) => MAPS.filter((m) => m.world === w);
    const draw = () => {
      const m = mapById(id), W = WORLDS[m.world], won = p.won(id);
      tabs.replaceChildren(...WORLD_ORDER.map((w) => {
        const list = firstOf(w), free = p.open(list[0].id);
        const b = this.button([free ? null : icon('schloss', 24), el('span', '', free ? WORLDS[w].tab : '???')], `ks-tab ${w}${w === m.world ? ' on' : ''}${free ? '' : ' shut'}`, () => {
          if (!free) { this.toast(['Schaffe zuerst alle Karten davor.']); return; }
          pick([...list].reverse().find((x) => p.open(x.id))!.id);
        });
        b.setAttribute('aria-pressed', String(w === m.world));
        return b;
      }));
      const cookies = el('div', 'ks-cookies', ...firstOf(m.world).map((x, i) => {
        const free = p.open(x.id), boss = i === 4, b = this.button([el('span', `ks-cookie${boss ? ' boss' : ''}`, free ? i + 1 : icon('schloss', 24)), starRow(p.data.stars[x.id] ?? 0, 3, 16), (p.data.hard[x.id] ?? 0) > 0 && el('span', 'ks-hot', icon('chili', 24))], `ks-level${x.id === id ? ' on' : ''}${free ? '' : ' shut'}`, () => {
          if (free) pick(x.id); else this.toast([`Erst kommt „${mapById(MAPS[MAPS.indexOf(x) - 1].id).name}“.`]);
        }, 'tap', `${x.name}${free ? '' : ', noch zu'}`);
        b.setAttribute('aria-pressed', String(x.id === id));
        return b;
      }));
      const best = p.data.endless[id];
      const modes = won ? el('div', 'ks-modes', ...PICKS.map((k) => { const b = this.button([k === 'hart' ? icon('chili', 24) : k === 'endlos' ? icon('endlos', 24) : null, MODES[k].name], `ks-mode${k === mode ? ' on' : ''}`, () => { mode = k; draw(); }); b.setAttribute('aria-pressed', String(k === mode)); return b; })) : null;
      const words = mode === 'hart' ? `${MODES.hart.text} Ohne: ${m.without.filter((t) => p.kitchen.includes(t)).map((t) => TOWERS[t].name).join(', ') || 'nichts'}.` : mode === 'endlos' ? `${MODES.endlos.text}${best ? ` Bisher ${best}.` : ''}` : W.line;
      const old = resume && el('div', 'ks-again', this.button([`Weiterspielen: ${resume.mode === 'tag' ? MODES.tag.name : mapById(resume.map).name}, ${resume.wave ? `Welle ${resume.wave}` : 'Aufbau'}`], 'key', () => this.act.resume()));
      body.replaceChildren(cookies, el('div', 'ks-about', el('h3', '', m.name), el('p', '', words)), ...[modes].filter((x) => x !== null), ...[old].filter((x) => !!x), el('div', 'ks-start', p.cook ? this.button([cookPic(p.cook, 60), p.newCook && el('b', 'ks-badge', '!')], 'ks-who', () => this.cooks(p, again), 'tap', `Koch: ${COOKS[p.cook].name}. Wechseln`) : null, this.button(resume ? 'Neu anfangen' : 'Los geht’s', `key${resume ? ' quiet' : ''}`, () => this.act.start(id, mode))));
      s.dataset.world = m.world;
      this.act.layout();
    };
    const back = el('a', 'ks-back', 'Setzkasten'); back.href = '/';
    const dish = p.dailyOpen && this.button([icon('teller', 24), el('span', '', 'Tagesgericht'), p.eaten ? icon('haken', 24) : el('b', 'ks-badge', '!')], 'ks-dish', () => this.dish(p, again));
    const news = BOOK_ORDER.some((b) => p.canLearn(b)), again = () => this.title(p, resume, id);
    s.append(
      el('header', '', back, el('span', 'ks-purse', icon('stern', 24), `${p.earned}/${MAPS.length * 4}`)),
      el('h2', 'ks-logo', ...['Kuchen', 'schlacht'].map((w, k) => el('span', 'ks-word', ...[...w].map((c, i) => { const x = el('span', '', c); x.style.setProperty('--d', String(i + k * 6)); return x; })))),
      ...(dish ? [dish] : []),
      el('div', 'ks-card', tabs, body, el('nav', '',
        this.button([icon('buch', 24), 'Rezepte', news && el('b', 'ks-badge', p.free)], 'ks-nav', () => this.recipes(p, again)),
        this.button([icon('gaestebuch', 24), 'Gäste'], 'ks-nav', () => this.guestbook(p, again)),
        this.button([icon('orden', 24), 'Orden', p.data.medals.length > p.data.seen && el('b', 'ks-badge', p.data.medals.length - p.data.seen)], 'ks-nav', () => this.medals(p, again)))));
    draw(); this.show(s); this.act.layout();
  }

  private page(name: string, right: Kid, body: HTMLElement, done: () => void) {
    this.show(el('section', 'ks-page', el('header', '', this.button('‹', 'ks-x', done, 'back', 'Zurück'), el('h2', '', name), right), body));
  }

  /** Lasting upgrades, paid with stars. They can be put back at any time. */
  private recipes(p: Progress, done: () => void, scroll = 0) {
    const list = el('div', 'ks-list', el('p', 'ks-note', 'Jeder neue Stern bringt ein Rezept. Tippe auf ein Gerät, um es nachzuschlagen.'));
    for (const id of BOOK_ORDER) {
      const rank = p.data.recipes[id] ?? 0, cost = p.cost(id), next = BOOK[id][rank], known = p.has(id);
      if (!known) { list.append(el('div', 'ks-recipe locked', icon('schloss', 48), el('div', 'ks-words', el('strong', '', '???'), el('small', '', id === 'koch' ? `Nach der Karte „${mapById(COOKS.minka.after).name}“ hilft dir jemand.` : 'Kommt später in die Küche.')))); continue; }
      const b = next ? this.button([icon('stern', 24), cost], `ks-buy${p.canLearn(id) ? '' : ' poor'}`, () => {
        if (p.learn(id as BookId)) { this.act.sound('upgrade'); this.haptic('bump'); this.recipes(p, done, list.scrollTop); } else { this.act.sound('nope'); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); }
      }, null, `Lernen für ${cost} Sterne`) : el('span', 'ks-full', icon('haken', 24));
      list.append(el('div', `ks-recipe${next ? '' : ' done'}`, id === 'kueche' ? icon('pfannkuchen', 48) : id === 'koch' ? cookPic(p.cook!, 60) : this.button(tool(id, 0, 60), 'ks-peek', () => this.toolPage(p, id, () => this.recipes(p, done, list.scrollTop)), 'tap', `${TOWERS[id].name} nachschlagen`), el('div', 'ks-words', el('strong', '', id === 'kueche' ? 'Küche' : id === 'koch' ? 'Köche' : TOWERS[id].name), el('small', '', next ? next.text : 'Alles gelernt'), el('span', 'ks-pips', ...BOOK[id].map((_, i) => el('i', i < rank ? 'on' : '')))), b));
    }
    if (p.spent) list.append(this.button('Alle Rezepte zurücklegen', 'ks-plain', () => { p.forget(); this.recipes(p, done); }));
    this.page('Rezeptbuch', el('span', 'ks-purse', icon('stern', 24), p.free), list, done);
    list.scrollTop = scroll;
  }

  /** Everything there is to know about one thing. */
  private toolPage(p: Progress, id: TowerId, done: () => void) {
    const d = TOWERS[id], step = (title: string, text: string | null, look: 0 | 1 | 2, a: Level, b?: Level) => el('div', 'ks-lore', tool(id, look, 80), el('div', 'ks-words', el('strong', '', title), text && el('small', '', text), figures(id, a, b)));
    const pair = d.taste && PAIRS[d.taste], good = GUEST_STRIP.filter((g) => p.data.met.includes(g) && d.taste && GUESTS[g].likes === d.taste), bad = GUEST_STRIP.filter((g) => p.data.met.includes(g) && d.taste && GUESTS[g].hates === d.taste);
    this.page(d.name, d.taste && el('span', 'ks-purse', taste(d.taste, true)), el('div', 'ks-list',
      el('p', 'ks-note', d.text), step('Von Stufe 1 bis 3', null, 0, d.levels[0], d.levels[2]), ...d.paths.map((b, i) => step(b.name, b.text, (i + 1) as 1 | 2, b.levels[0], b.levels[1])),
      pair && el('p', 'ks-note', pair), good.length ? el('div', 'ks-menu', el('small', '', 'Schmeckt besonders'), el('div', 'ks-tools', ...good.map((g) => face(g, 40)))) : '', bad.length ? el('div', 'ks-menu', el('small', '', 'Schmeckt gar nicht'), el('div', 'ks-tools', ...bad.map((g) => face(g, 40)))) : ''), done);
  }

  /** Who comes along. */
  private cooks(p: Progress, done: () => void) {
    for (const id of p.team) if (!p.data.cooks.includes(id)) p.data.cooks.push(id);
    p.write();
    const list = el('div', 'ks-list', el('p', 'ks-note', 'Ein Koch kommt mit. Schick ihn über die Karte, wohin du ihn brauchst.'), ...COOK_ORDER.map((id) => {
      const c = COOKS[id], has = p.team.includes(id), on = p.cook === id;
      if (!has) return el('div', 'ks-recipe locked', el('span', 'ks-shade', cookPic(id, 80)), el('div', 'ks-words', el('strong', '', '???'), el('small', '', `Kommt nach der Karte „${mapById(c.after).name}“ dazu.`)));
      const b = this.button([cookPic(id, 80), this.cookWords(id), on ? icon('haken', 24) : null], `ks-recipe ks-pick${on ? ' done' : ''}`, () => { p.data.cook = id; p.write(); this.cooks(p, done); }); b.setAttribute('aria-pressed', String(on)); return b;
    }));
    this.page('Köche', el('span', 'ks-purse', `${p.team.length}/${COOK_ORDER.length}`), list, done);
  }
  private cookWords(id: CookId) { const c = COOKS[id]; return el('div', 'ks-words', el('strong', '', c.name, taste(c.taste, true)), el('small', '', c.text), el('span', 'ks-skill-line', icon(SKILL[id], 24), el('span', '', el('b', '', c.skill.name.replace(/!?$/, ':')), ` ${c.skill.text}`))); }
  newCook(id: CookId, done: () => void) {
    const c = COOKS[id];
    this.show(el('section', 'ks-over soft', el('div', 'ks-prize', el('p', 'ks-ribbon', 'Neu im Team'), el('div', 'ks-shine', cookPic(id, 160)), el('h2', '', c.name), el('p', '', c.text), el('div', 'ks-best', icon(SKILL[id], 48), el('div', 'ks-words', el('strong', '', c.skill.name), el('small', '', c.skill.text))), this.button('Willkommen!', 'key', done))));
  }

  /** Three ingredients, one goes into the pot. */
  offer(w: World, take: (id: PerkId) => void) {
    const have = PERK_ORDER.filter((id) => w.perk(id)); let picked = false;
    this.toastEl.classList.remove('on'); this.toastTimer = 0;
    this.show(el('section', 'ks-over soft', el('div', 'ks-prize pot', el('p', 'ks-ribbon', w.wave > 1 ? `Vor Welle ${w.wave}` : 'Zum Anfang'), el('h2', '', 'Welche Geheimzutat?'),
      el('div', 'ks-cards', ...w.offer!.map((id, i) => { const n = w.perk(id), b = this.button([perkPic(id, 72), el('div', 'ks-words', el('strong', '', PERKS[id].name, n ? el('em', '', `×${n + 1}`) : null), el('small', '', PERKS[id].text))], 'ks-ingredient', () => { if (picked) return; picked = true; b.classList.add('got'); setTimeout(() => take(id), 260); }, null); b.style.setProperty('--d', String(i)); return b; })),
      have.length ? el('div', 'ks-pot', el('small', '', 'Schon im Topf'), this.pot(w)) : null)));
  }
  private pot(w: World) { return el('div', 'ks-tools', ...PERK_ORDER.filter((id) => w.perk(id)).map((id) => { const e = el('span', '', perkPic(id, 36), w.perk(id) > 1 && el('b', '', w.perk(id))); e.title = PERKS[id].name; return e; })); }
  /** A gourmet of a kind that has not been seen today. */
  gourmet(id: EliteId, g: GuestId) { this.toast([face(g, 60), el('span', '', el('strong', '', ELITES[id].name), el('small', '', `${ELITES[id].text} Zahlt vierfach.`))], 4.2, 'guest'); }

  /** One dish a day: a map, a small kitchen and house rules. */
  private dish(p: Progress, done: () => void) {
    const d = p.dish(), m = mapById(d.map), left = p.data.stamps % STAMPS, full = p.eaten && left === 0;
    const row = el('div', 'ks-stamps', ...Array.from({ length: STAMPS }, (_, i) => el('span', i < (full ? STAMPS : left) ? 'on' : '', icon('kaffee', 24))), el('i', '', '='), icon('stern', 48));
    this.page('Tagesgericht', null, el('div', 'ks-list',
      el('div', 'ks-menu', el('small', '', new Date(`${d.day}T12:00`).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })), el('h3', '', m.name), el('small', '', WORLDS[m.world].name),
        ...d.twists.map((t) => el('div', 'ks-twist', el('strong', '', TWISTS[t].name), el('small', '', TWISTS[t].text))),
        el('small', '', 'In der Küche steht heute:'), el('div', 'ks-tools', ...d.kitchen.map((t) => { const e = tool(t, 0, 60); e.title = TOWERS[t].name; e.setAttribute('role', 'img'); e.ariaLabel = TOWERS[t].name; return e; }))),
      this.button(p.eaten ? 'Nochmal kochen' : 'Auftischen', `key${p.eaten ? ' quiet' : ''}`, () => this.act.daily(d)),
      el('div', 'ks-menu', row, el('small', '', p.eaten ? `Heute geschafft${p.data.streak > 1 ? `, ${p.data.streak} Tage in Folge` : ''}. Morgen gibt es etwas Neues.` : `${STAMPS} geschaffte Tagesgerichte bringen einen Stern fürs Rezeptbuch.`))), done);
  }

  private medalRow(p: Progress, m: Medal) {
    const n = Math.min(m.goal, m.value(p.data)), got = p.data.medals.includes(m.id), bar = el('span', 'ks-bar-thin', el('i', '')); bar.style.setProperty('--k', `${(n / m.goal) * 100}%`);
    return el('div', `ks-recipe medal${got ? ' done' : ''}`, el('span', 'ks-medal', icon(m.icon, 48)), el('div', 'ks-words', el('strong', '', m.name), el('small', '', m.text), got ? null : bar), got ? icon('haken', 24) : m.cake ? cakePic(m.cake, 60) : el('span', 'ks-count', `${n}/${m.goal}`));
  }
  private medals(p: Progress, done: () => void) {
    p.data.seen = p.data.medals.length; p.write();
    const cakes = el('div', 'ks-cakes'), name = el('p', 'ks-note'), paint = () => {
      cakes.replaceChildren(...CAKES.map((id) => { const has = p.hasCake(id), b = this.button(has ? cakePic(id, 76) : [cakePic(id, 76), icon('schloss', 24)], `ks-cake${p.data.cake === id ? ' on' : ''}${has ? '' : ' shut'}`, () => { if (has) { this.act.cake(id); paint(); } else { const m = MEDALS.find((x) => x.cake === id)!; name.textContent = `${CAKE_NAMES[id]} gibt es für den Orden „${m.name}“.`; } }, 'tap', CAKE_NAMES[id]); b.setAttribute('aria-pressed', String(p.data.cake === id)); return b; }));
      name.textContent = `Auf dem Tisch: ${CAKE_NAMES[p.data.cake]}`;
    };
    paint();
    const order = [...MEDALS].sort((a, b) => Number(p.data.medals.includes(a.id)) - Number(p.data.medals.includes(b.id)));
    this.page('Orden', el('span', 'ks-purse', `${p.data.medals.length}/${MEDALS.length}`), el('div', 'ks-list', cakes, name, ...order.map((m) => this.medalRow(p, m))), done);
  }

  private guestbook(p: Progress, done: () => void) {
    const more = el('div', 'ks-guest-more'), grid = el('div', 'ks-grid'), met = (g: GuestId) => p.data.met.includes(g);
    const pick = (g: GuestId, b: HTMLElement) => { grid.querySelector('.on')?.classList.remove('on'); b.classList.add('on'); more.replaceChildren(met(g) ? this.guestCard(g) : el('p', 'ks-note', 'Diesen Gast kennst du noch nicht.')); };
    for (const g of GUEST_STRIP) { const b: HTMLElement = this.button(face(g, 60), `ks-face${met(g) ? '' : ' unknown'}${GUESTS[g].boss ? ' boss' : ''}`, () => pick(g, b), 'tap', met(g) ? GUESTS[g].name : 'Unbekannt'); grid.append(b); }
    const first = GUEST_STRIP.findIndex(met);
    this.page('Gästebuch', el('span', 'ks-purse', `${p.data.met.length}/${GUEST_STRIP.length}`), el('div', 'ks-book', more, grid, el('p', 'ks-note', `${plural(p.data.served, 'Gast', 'Gäste')} satt gemacht, ${plural(p.data.rescued, 'Dieb', 'Diebe')} erwischt.`)), done);
    pick(GUEST_STRIP[Math.max(0, first)], grid.children[Math.max(0, first)] as HTMLElement);
  }
  private guestCard(g: GuestId, n = 0) {
    const d = GUESTS[g];
    return el('div', 'ks-guest', face(g, 80), el('div', 'ks-words', el('strong', '', n ? `${n} × ${d.name}` : d.name), el('small', '', d.trick ?? d.line), el('span', 'ks-tags', d.likes && el('span', '', 'Mag ', taste(d.likes, true)), d.hates && el('span', 'bad', 'Mag nicht ', taste(d.hates, true)), !!d.shell && el('span', '', icon('panzer', 24), 'Panzer'), d.air && el('span', '', icon('flug', 24), 'Fliegt'))));
  }

  /** New thing in the kitchen. */
  gift(kind: TowerId, done: () => void) {
    const d = TOWERS[kind];
    this.show(el('section', 'ks-over soft', el('div', 'ks-prize', el('p', 'ks-ribbon', 'Neu in der Küche'), el('div', 'ks-shine', tool(kind, 0, 160)), el('h2', '', d.name), el('p', '', d.text),
      el('div', 'ks-ways', ...d.paths.map((b, i) => el('div', '', tool(kind, (i + 1) as 1 | 2, 80), el('strong', '', b.name), el('small', '', b.text)))), this.button('Ab in die Küche', 'key', done))));
  }

  /* ------------------------------------------------ battle */
  hud(w: World | null, speed = 1) {
    this.hudEl?.remove(); this.hudEl = this.sheetEl = null; this.bits = {}; this.seen = {}; this.sheetKey = ''; this.refresh = null; this.ghost = null;
    this.root.classList.remove('bossed'); this.toasts = []; this.toastTimer = 0; this.toastEl.classList.remove('on');
    if (!w) return;
    const b = this.bits, stat = (k: string, i: Icon, label: string) => { b[k] = el('b', ''); const e = el('span', `ks-stat ${k}`, icon(i, 24), b[k]); e.title = label; b[`${k}Box`] = e; return e; };
    b.top = el('div', 'ks-top', stat('coins', 'taler', 'Taler'), stat('cake', 'stueck', 'Stücke auf der Torte'), stat('wave', 'welle', 'Welle'));
    const spells = SPELL_ORDER.map((id) => { const e = this.button([icon(id, 48), (b[`${id}N`] = el('em', ''))], 'ks-spell', () => this.act.spell(id), null, SPELLS[id].name); b[id] = e; return e; });
    b.speed = this.button([(b.speedN = el('b', '', '1×'))], 'ks-speed', () => this.act.speed(), 'tap', 'Tempo');
    b.next = this.button([(b.nextFaces = el('span', 'ks-faces'))], 'ks-next', () => this.nextWave(w), 'tap', 'Nächste Welle ansehen');
    b.go = this.button([(b.goText = el('span', '')), (b.goSmall = el('small', ''))], 'ks-go', () => this.act.wave(), null);
    b.team = el('div', 'ks-team');
    if (w.cook) {
      const c = COOKS[w.cook.kind];
      b.skill = this.button([icon(SKILL[w.cook.kind], 48), (b.skillN = el('em', ''))], 'ks-spell ks-skill', () => this.act.skill(), null, c.skill.name);
      b.cook = this.button([cookPic(w.cook.kind, 60), (b.cookN = el('em', '')), (b.cookBar = el('i', ''))], 'ks-cook', () => this.act.cook(), null, `${c.name} schicken`);
      b.team.append(b.skill, b.cook);
    }
    b.bar = el('div', 'ks-bar', el('div', 'ks-spells', ...spells), b.speed, b.go);
    b.boss = el('div', 'ks-boss'); b.boss.hidden = true;
    b.side = el('div', 'ks-side', b.top, b.boss, el('div', 'ks-gap', (b.ahead = el('div', 'ks-ahead'))), el('div', 'ks-low', b.next, b.team), b.bar);
    this.hudEl = el('div', `ks-hud${this.wide ? ' wide' : ''}`, b.side);
    this.root.append(this.hudEl);
    this.tick(w, speed, false); this.act.layout();
  }
  setWide(on: boolean) { if (this.wide !== on) { this.wide = on; this.hudEl?.classList.toggle('wide', on); } }

  private put(k: string, v: string) { if (this.seen[k] !== v) { this.seen[k] = v; this.bits[k].textContent = v; return true; } return false; }
  private bump(k: string) { const e = this.bits[k]; e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }

  tick(w: World, speed: number, aiming: boolean, sending = false) {
    if (!this.hudEl) return;
    const b = this.bits, before = Number(this.seen.coins ?? w.coins);
    if (this.put('coins', String(Math.floor(w.coins))) && w.coins > before) this.bump('coinsBox');
    const cake = Number(this.seen.cakeWas ?? w.slices);
    if (this.put('cake', `${w.slices}/${w.cakeSize}`)) { b.cakeBox.classList.toggle('low', w.slices <= w.cakeSize * 0.4); if (w.slices !== cake) this.bump('cakeBox'); }
    this.seen.cakeWas = w.slices;
    this.put('wave', w.endless ? String(w.wave) : `${w.wave}/${w.waves}`);
    this.put('speedN', `${speed}×`); b.speed.classList.toggle('fast', speed > 1);
    for (const id of SPELL_ORDER) {
      const left = w.spells[id], k = Math.ceil(left);
      if (this.seen[`${id}K`] !== k) { this.seen[`${id}K`] = k; b[id].style.setProperty('--wait', `${(left / w.spellTime(id)) * 100}%`); b[id].classList.toggle('wait', k > 0); this.put(`${id}N`, k ? String(k) : ''); }
      b[id].classList.toggle('on', (id === 'pfannkuchen' && aiming) || (id === 'kaffee' && w.coffee > 0) || (id === 'glocke' && w.dome > 0));
    }
    if (w.cook) {
      const c = w.cook, k = Math.ceil(c.skill), nap = Math.ceil(c.nap), full = Math.round((c.nap > 0 ? 0 : c.stamina) * 20) * 5;
      if (this.seen.skillK !== k) { this.seen.skillK = k; b.skill.style.setProperty('--wait', `${(c.skill / w.skillTime(c.kind)) * 100}%`); this.put('skillN', k ? String(k) : ''); }
      b.skill.classList.toggle('wait', k > 0 || nap > 0);
      this.put('cookN', nap ? String(nap) : ''); b.cook.classList.toggle('wait', nap > 0); b.cook.classList.toggle('on', sending);
      if (this.seen.cookK !== full) { this.seen.cookK = full; b.cookBar.style.setProperty('--k', `${full}%`); }
    }
    const boss = w.guests.find((g) => GUESTS[g.kind].boss && !g.out);
    if (this.seen.boss !== boss?.kind) { this.seen.boss = boss?.kind; b.boss.hidden = !boss; this.root.classList.toggle('bossed', !!boss); if (boss) b.boss.replaceChildren(face(boss.kind, 40), el('span', '', el('strong', '', GUESTS[boss.kind].name), (b.bossBar = el('i', '')))); }
    if (boss) { const k = Math.ceil((boss.hunger / boss.max) * 100); if (this.seen.bossK !== k) { this.seen.bossK = k; b.bossBar.style.setProperty('--k', `${k}%`); } }
    const can = w.canCall, last = w.wave >= w.waves, wait = Math.ceil(w.countdown), early = can && w.wave > 0 ? Math.ceil(Math.max(0, w.countdown) * (1 + w.wave * 0.06)) : 0;
    this.put('goText', last ? 'Finale' : w.wave === 0 ? 'Gäste rufen' : can ? 'Rufen' : `Welle ${w.wave}`);
    this.put('goSmall', last ? 'Letzte Welle' : w.wave === 0 ? '' : can ? `${wait} s, +${early}` : 'läuft');
    b.go.classList.toggle('off', !can); b.go.classList.toggle('first', can && w.wave === 0); b.go.style.setProperty('--k', String(can && w.wave ? w.countdown / BREAK : 1));
    if (this.seen.nextOf !== w.wave) {
      this.seen.nextOf = w.wave;
      const plan = last ? [] : merge(w, w.wave);
      b.nextFaces.replaceChildren(el('small', '', 'Gleich:'), ...plan.map(([g, n]) => el('span', GUESTS[g].boss ? 'boss' : '', face(g, 40), el('b', '', n))));
      b.next.hidden = !plan.length;
      b.ahead.replaceChildren(el('h3', '', last ? 'Das war die letzte Welle' : `Gleich: Welle ${w.wave + 1}`), ...plan.map(([g, n]) => this.guestCard(g, n)));
    }
    // Prices turn affordable while a sheet is open.
    if (this.refresh) this.refresh();
    if (this.toastTimer > 0 || this.toasts.length) this.toastStep(1 / 60);
  }

  private sheet(key: string, cls: string, ...kids: Kid[]) {
    this.sheetEl?.remove(); this.sheetKey = key;
    this.sheetEl = el('section', `ks-sheet ${cls}`, this.button('×', 'ks-x', () => this.act.shut(), 'back', 'Schließen'), ...kids);
    this.wide ? this.bits.side.querySelector('.ks-gap')!.append(this.sheetEl) : this.hudEl!.append(this.sheetEl);
    this.hudEl!.classList.add('sheeted'); this.act.layout();
  }
  shut() { if (!this.sheetEl) return; this.sheetEl.remove(); this.sheetEl = null; this.sheetKey = ''; this.refresh = null; this.ghost = null; this.hudEl?.classList.remove('sheeted'); this.act.layout(); }
  get sheetOpen() { return !!this.sheetEl; }

  /** Everything on the shelf: the first tap shows one on the lawn, the second builds it. Pulling one off the shelf carries it to its place. */
  build(w: World, c: number, r: number) {
    this.ghost = null;
    const info = el('div', 'ks-info'), keys = new Map<TowerId, HTMLButtonElement>();
    const road = !w.board.free(c, r), here = TOWER_ORDER.filter((k) => w.setup.kitchen.includes(k) && (!road || TOWERS[k].road));
    const shelf = el('div', `ks-shelf${here.length > 8 ? ' five' : ''}${here.length > 3 ? '' : ' few'}`, ...here.map((k) => {
      const off = !w.allowed(k), b = this.button([tool(k, 0, 60), el('span', 'ks-price', off ? 'Fehlt' : icon('taler', 24), off ? null : w.buildPrice(k))], `ks-thing${off ? ' off' : ''}`, () => {
        if (off) { this.act.sound('nope'); return; }
        if (this.ghost === k && road === !!TOWERS[k].road) { this.act.build(k); return; }
        this.act.sound('tap'); this.ghost = k; this.act.ghost(k); draw();
      }, null, TOWERS[k].name);
      if (!off) this.pull(b, k);
      keys.set(k, b); return b;
    }));
    let state = '';
    const draw = () => {
      const k = this.ghost;
      for (const [id, b] of keys) b.classList.toggle('on', id === k);
      if (!k) { info.replaceChildren(el('p', 'ks-note', w.board.at(c, r) === 'deckchen' ? 'Ein Spitzendeckchen! Hier reicht alles 20 % weiter.' : 'Was soll hier stehen?')); return; }
      const d = TOWERS[k], poor = w.coins < w.buildPrice(k), spare = w.mostPuddings - w.puddings;
      if (d.road && (!road || !spare)) { info.replaceChildren(el('div', 'ks-words', el('strong', '', d.name, d.taste && taste(d.taste, true)), el('small', '', spare ? 'Gehört auf den Weg: Zieh ihn auf einen rosa Punkt oder tippe dort hin.' : `Mehr als ${w.mostPuddings} Puddings passen nicht auf den Weg.`))); return; }
      const go = this.button([poor ? 'Zu teuer' : 'Bauen'], `key${poor ? ' poor' : ''}`, () => this.act.build(k), null);
      info.replaceChildren(el('div', 'ks-words', el('strong', '', d.name, d.taste && taste(d.taste, true)), el('small', '', d.text)), go);
    };
    const paint = () => { const s = [...keys.keys()].map((k) => Number(w.coins >= w.buildPrice(k))).join(''); if (s === state) return; state = s; for (const [k, b] of keys) b.classList.toggle('poor', w.coins < w.buildPrice(k)); draw(); };
    this.sheet(`build${c},${r}`, 'building', info, shelf);
    this.refresh = paint; paint();
    if (road) { this.ghost = 'pudding'; this.act.ghost('pudding'); draw(); }
  }
  private pull(b: HTMLButtonElement, k: TowerId) {
    let from: [number, number] | null = null, on = false;
    const end = (e: PointerEvent, how: 'drop' | 'cancel') => { if (on) { this.hudEl?.classList.remove('pulling'); this.act.drag(k, e.clientX, e.clientY, how); setTimeout(() => { on = false; }); } from = null; };
    b.addEventListener('pointerdown', (e) => { from = [e.clientX, e.clientY]; on = false; });
    b.addEventListener('pointermove', (e) => {
      if (!from) return;
      if (!on && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 16) { on = true; b.setPointerCapture(e.pointerId); this.hudEl?.classList.add('pulling'); this.act.sound('tap'); }
      if (on) this.act.drag(k, e.clientX, e.clientY, 'no');
    });
    b.addEventListener('pointerup', (e) => end(e, 'drop')); b.addEventListener('pointercancel', (e) => end(e, 'cancel'));
    // The click that follows a drop is not a tap on the shelf.
    b.addEventListener('click', (e) => { if (on) { e.stopImmediatePropagation(); on = false; } }, { capture: true });
  }
  /** Presses a thing on the shelf from the keyboard. */
  press(n: number) { (this.sheetEl?.querySelectorAll('.ks-thing, .ks-step')[n] as HTMLElement | undefined)?.click(); }

  tower(w: World, t: Tower) {
    const d = TOWERS[t.kind], ups = w.upgrades(t), l = w.level(t), look = (t.path === null ? 0 : t.path + 1) as 0 | 1 | 2, name = t.path === null ? d.name : d.paths[t.path].name;
    const steps = ups.map((u) => {
      const then = w.figures(t.kind, t.level + 1, u.path, t.c, t.r), b = u.path === null ? null : d.paths[u.path], fork = ups.length > 1;
      return this.button([fork ? tool(t.kind, (u.path! + 1) as 1 | 2, 80) : null, el('div', 'ks-words', el('strong', '', b ? b.name : `Stufe ${t.level + 1}`), fork ? el('small', '', b!.text) : figures(t.kind, l, then)), el('span', 'ks-price', icon('taler', 24), u.cost)], `ks-step${fork ? ' fork' : ''}`, () => this.act.upgrade(u.path), null);
    });
    const aims = d.air || d.ground ? (t.kind === 'pfeffer' || t.kind === 'pudding' || t.kind === 'popcorn' || (t.kind === 'honig' && t.path !== 1) || (t.kind === 'eis' && t.path === 0) ? null : this.button([icon('ziel', 24), AIMS[t.aim]], 'ks-plain', () => { const all = Object.keys(AIMS) as Aim[]; this.act.aim(all[(all.indexOf(t.aim) + 1) % 3]); })) : null;
    let sure = false, back = w.fresh(t);
    const offer = () => `${back ? 'Zurückgeben' : 'Verkaufen'}, +${w.sellPrice(t)}`;
    const sell = this.button([icon('verkaufen', 24), offer()], 'ks-plain', () => { if (sure || back) this.act.sell(); else { sure = true; sell.replaceChildren(icon('verkaufen', 24), 'Wirklich?'); sell.classList.add('sure'); } });
    this.sheet(`tower${t.id}`, 'towering',
      el('div', 'ks-info', tool(t.kind, look, 60), el('div', 'ks-words', el('strong', '', name, d.taste && taste(d.taste, true)), el('span', 'ks-pips', ...Array.from({ length: 5 }, (_, i) => el('i', i < t.level ? 'on' : ''))), t.sated ? el('small', '', `${plural(t.sated, 'Gast', 'Gäste')} satt gemacht`) : null)),
      steps.length ? el('div', 'ks-steps', ...steps) : el('div', 'ks-max', figures(t.kind, l), el('p', 'ks-note', 'Meisterstück! Besser geht es nicht.')),
      d.taste && PAIRS[d.taste] && t.kind !== 'dose' ? el('p', 'ks-pair', icon(d.taste === 'scharf' ? 'klebrig' : 'eisig', 24), PAIRS[d.taste]!) : null,
      el('div', 'ks-row', aims, sell));
    let state = '';
    this.refresh = () => { if (back && !w.fresh(t)) { back = false; sell.replaceChildren(icon('verkaufen', 24), offer()); } const s = ups.map((u) => Number(w.coins >= u.cost)).join(''); if (s !== state) { state = s; steps.forEach((b, i) => b.classList.toggle('poor', w.coins < ups[i].cost)); } };
    this.refresh();
  }

  private nextWave(w: World) {
    if (this.sheetKey === 'next') { this.act.shut(); return; }
    this.act.shut();
    this.sheet('next', 'nexting', el('h3', '', `Welle ${w.wave + 1}`), el('div', 'ks-list', ...merge(w, w.wave).map(([g, n]) => this.guestCard(g, n))));
  }

  /* ------------------------------------------------ words */
  toast(kids: Kid[], time = 2.2, cls = '') { this.toasts.push({ kids, time, cls }); if (this.toasts.length > 4) this.toasts.splice(1, 1); if (!this.hudEl) this.toastNow(); }
  /** A guest nobody has seen before. */
  meet(g: GuestId) { const d = GUESTS[g]; this.toast([face(g, 60), el('span', '', el('strong', '', d.name), el('small', '', d.trick ?? d.line))], 4.6, 'guest'); }
  private toastNow() {
    const t = this.toasts.shift(); if (!t) return;
    this.toastEl.className = `ks-toast ${t.cls}`; this.toastEl.replaceChildren(...t.kids.filter((k): k is Node | string => !!k)); void this.toastEl.offsetWidth; this.toastEl.classList.add('on'); this.toastTimer = t.time;
    if (!this.hudEl) setTimeout(() => { if (!this.hudEl) this.toastEl.classList.remove('on'); }, t.time * 1000);
  }
  private toastStep(dt: number) { if (this.toastTimer > 0) { this.toastTimer -= dt; if (this.toastTimer <= 0) { this.toastEl.classList.remove('on'); this.toastTimer = this.toasts.length ? -0.2 : 0; } } else if ((this.toastTimer += dt) >= 0) this.toastNow(); }

  /** A speech bubble that stays until it is done. `at` puts a bouncing arrow over a button. */
  tip(text: string | null, at: 'go' | 'pfannkuchen' | 'cook' | null = null) {
    const key = text ? `${text}${at}` : ''; if (key === this.tipText) return;
    this.tipText = key; this.tipEl?.remove(); this.tipEl = null; this.root.querySelectorAll('.ks-point').forEach((e) => e.classList.remove('ks-point'));
    if (!text) return;
    this.tipEl = el('p', 'ks-tip', text); this.root.append(this.tipEl);
    if (at) this.bits[at]?.classList.add('ks-point');
  }

  /* ------------------------------------------------ result */
  over(w: World, r: { stars: number; fresh: number; record: boolean; waves: number; next: MapDef | null; gift: TowerId | null; stamp: boolean; medals: Medal[] }, o: { next: (() => void) | null; again: () => void; home: () => void }) {
    this.hud(null); this.tip(null);
    const won = w.phase === 'won', endless = w.endless, tip = won ? null : LOST[(w.wave + w.served) % LOST.length];
    const stars = el('div', 'ks-bigstars', ...Array.from({ length: w.setup.mode === 'hart' ? 1 : 3 }, (_, i) => { const e = icon(i < r.stars ? 'stern' : 'sternleer', 72); e.style.setProperty('--d', String(i)); if (i < r.stars) { e.classList.add('got'); setTimeout(() => { if (e.isConnected) { this.act.sound('star'); this.haptic('bump'); } }, 350 + i * 320); } return e; }));
    const fact = (k: string, v: string | number) => el('div', '', el('dt', '', k), el('dd', '', v));
    const news: Kid[] = [];
    if (r.fresh) news.push(el('p', 'ks-news', `${plural(r.fresh, 'neuer Stern', 'neue Sterne')} fürs Rezeptbuch!`));
    if (r.stamp) news.push(el('p', 'ks-news', icon('kaffee', 24), ' Stempel fürs Tagesgericht!'));
    for (const m of r.medals) news.push(el('p', 'ks-news medal', icon('orden', 48), el('span', '', el('strong', '', `Orden: ${m.name}`), el('small', '', m.cake ? `Neue Torte: ${CAKE_NAMES[m.cake]}` : m.text))));
    if (r.next && r.next.world !== w.map.world) news.push(el('p', 'ks-news', `Neue Gegend: ${WORLDS[r.next.world].name}`));
    if (won && r.fresh && !r.next && w.map === MAPS.at(-1) && w.setup.mode === 'normal') news.push(el('p', 'ks-news', `Alle ${MAPS.length} Karten geschafft! Wer noch Appetit hat: Heißhunger und Endlos warten überall.`));
    if (r.record && w.wave > 1) news.push(el('p', 'ks-news', 'Neuer Rekord!'));
    const best = w.towers.reduce<Tower | null>((a, t) => ((t.sated ?? 0) > (a?.sated ?? 0) ? t : a), null);
    this.show(el('section', `ks-over${won ? ' won' : ''}`, el('div', 'ks-prize',
      el('h2', '', won ? (r.stars === 3 && w.setup.mode === 'normal' ? 'Kein Krümel fehlt!' : 'Torte gerettet!') : endless ? 'Alles aufgegessen' : 'Die Torte ist weg'),
      endless ? el('p', 'ks-big', plural(r.waves, 'Welle', 'Wellen'), ' geschafft') : won ? stars : el('div', 'ks-sad', face(w.guests[0]?.kind ?? 'ameise', 120)),
      el('dl', 'ks-tally', fact('Satte Gäste', w.served), fact('Diebe', w.thieves), fact('Stücke übrig', `${w.slices}/${w.cakeSize}`)),
      best && el('div', 'ks-best', tool(best.kind, (best.path === null ? 0 : best.path + 1) as 0 | 1 | 2, 60), el('div', 'ks-words', el('small', '', 'Gerät des Tages'), el('strong', '', best.path === null ? TOWERS[best.kind].name : TOWERS[best.kind].paths[best.path].name), el('small', '', `hat ${plural(best.sated!, 'Gast', 'Gäste')} satt gemacht`))),
      w.cook && w.cook.sated ? el('div', 'ks-best', cookPic(w.cook.kind, 60), el('div', 'ks-words', el('strong', '', `${COOKS[w.cook.kind].name}, Stufe ${w.cook.level}`), el('small', '', `hat ${plural(w.cook.sated, 'Gast', 'Gäste')} satt gemacht`))) : null,
      Object.keys(w.perks).length ? el('div', 'ks-pot', el('small', '', 'Im Topf'), this.pot(w)) : null,
      ...news, tip && el('p', 'ks-note', tip),
      el('div', 'ks-keys', o.next && this.button('Nächste Karte', 'key', o.next), this.button(won && !endless ? 'Nochmal' : 'Neuer Versuch', `key${o.next ? ' quiet' : ''}`, o.again), this.button('Zur Übersicht', 'ks-plain', o.home, 'back')))));
  }
}

const LOST = [
  'Diebe laufen den ganzen Weg zurück. Ein Gerät am Eingang holt viele Stücke wieder.',
  'Stell deinen Koch dorthin, wo viele Geräte hinreichen. Was er aufhält, wird dort satt.',
  'Tippe vor jeder Welle auf die Vorschau. Dort steht, was die Gäste mögen.',
  'Honig vor der Pfeffermühle oder der Teekanne: Scharfes wirkt auf klebrige Gäste stärker.',
  'Lieber wenige Geräte weit ausbauen als viele kleine hinstellen.',
  'Im Rezeptbuch machst du deine Lieblingsgeräte mit Sternen dauerhaft besser.',
  'Eingefrorene Gäste werden von Toast und Nüssen viel schneller satt.',
];
function merge(w: World, n: number) { const m = new Map<GuestId, number>(); for (const g of w.plan(n)) m.set(g.kind, (m.get(g.kind) ?? 0) + g.n); return [...m]; }
