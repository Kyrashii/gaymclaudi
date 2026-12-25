import { ALBUM, ANIMALS, BUILDS, CROPS, CROP_IDS, DECOR, FEASTS, FRUITS, GEAR, LAYERS, ORES, TREASURES, FEAST_DAY, FISH, ITEMS, KIND_NAME, MACHINES, MEALS, SEASON_DAYS, SEASON_NAME, SKILLS, SKILL_STEPS, TOOLS, WILD, WISH_IDS, animal, build, crop, decor, meal, wish, type AnimalId, type BuildId, type CropId, type DecorId, type Kind, type MachineId, type MealId, type Season, type SkillId, type ToolId, type WildId, type FishId, type FruitId, type GearId, type OreId, type TreasureId, type WishId } from '../sim/data';
import { GOALS } from '../sim/goals';
import { H, SITES, W, type FieldId } from '../sim/map';
import { HEARTS, PERSON_IDS, person, type PersonId } from '../sim/people';
import { BIRTHDAY, STORIES, story, type Story } from '../sim/stories';
import { PARTIES } from '../sim/party';
import { GROWN, HOUR, type Report, type World } from '../sim/world';
import { COZY, COZY_NAME, FLOORS, FURNITURE_IDS, PAPERS, cozyLevel, furniture, furnitureOf, goodOf, type FloorId, type FurnitureId, type PaperId } from '../sim/home';
import type { Sound } from '../sound';
import { bar, counted, el, face, gifts, hearts, icon, nameOf, nice, thing, type Kid } from './dom';

export interface Host {
  world(): World;
  sound(name: Sound, pitch?: number): void;
  speak(id: PersonId): void;
  haptic(k: 'tick' | 'bump' | 'cheer'): void;
  opened(): void;
  closed(): void;
  sleep(): void;
  place(id: string | null): void;
  /** Through the front door. */
  enter(): void;
  /** A sprite of the game as a picture for a list. */
  picture(sheet: string): HTMLCanvasElement;
  sample(kind: 'paper' | 'floor', id: string): HTMLCanvasElement;
  restyle(): void;
  travel(id: string): void;
  /** Plays a scene, or shows it once more. */
  scene(id: string, replay: boolean): void;
  /** Into the mine, or out of it with 0. */
  /** Starts a feast game. */
  party(kind: Season): void;
  mine(floor: number): void;
  toast(text: string, sign?: string): void;
  wished(id: WishId): void;
  map(): HTMLCanvasElement;
  voice(kind: AnimalId, young: boolean): void;
}
const SKY_NAME = { sonne: 'Sonne', regen: 'Regen', wind: 'Wind', schnee: 'Schnee' };
const BAG_ORDER: Kind[] = ['ernte', 'obst', 'hof', 'glas', 'gericht', 'fisch', 'wild', 'berg', 'schatz', 'saat', 'stoff', 'moebel', 'deko'];
type Draw = () => HTMLElement;
type BookTab = 'ziele' | 'freunde' | 'album' | 'koennen' | 'karte';

/** Every window of the game. A window is a function that draws itself, so any change just draws it again. */
export class Menus {
  private el: HTMLElement | null = null;
  private draw: Draw | null = null;
  private typing = 0;
  onBack: (() => void) | null = null;
  constructor(private root: HTMLElement, private host: Host) {}
  get isOpen() { return !!this.el; }
  private get w() { return this.host.world(); }

  private open(draw: Draw, back: (() => void) | null = () => this.close()) {
    const fresh = !this.el;
    clearInterval(this.typing);
    this.draw = draw; this.onBack = back;
    this.el?.remove(); this.el = draw(); this.root.append(this.el);
    if (fresh) this.host.opened();
  }
  private redraw() {
    if (!this.draw || !this.el) return;
    const top = this.el.querySelector('.bb-body')?.scrollTop ?? 0, next = this.draw();
    next.classList.add('bb-still'); this.el.replaceWith(next); this.el = next;
    const b = next.querySelector('.bb-body'); if (b) b.scrollTop = top;
  }
  close(quiet = false) {
    clearInterval(this.typing);
    if (!this.el) return;
    this.el.remove(); this.el = null; this.draw = null; this.onBack = null;
    if (!quiet) this.host.sound('back');
    this.host.closed();
  }

  /* ------------------------------------------------ parts */
  private btn(kids: Kid | Kid[], cls: string, run: () => boolean | void, sound: Sound | null = 'tap', off = false) {
    const b = el('button', cls, ...(Array.isArray(kids) ? kids : [kids]));
    b.type = 'button'; b.disabled = off;
    b.onclick = () => { this.host.haptic('tick'); if (run() === false) { this.host.sound('nope'); const live = b.isConnected ? b : null; live?.classList.remove('no'); void live?.offsetWidth; live?.classList.add('no'); } else if (sound) this.host.sound(sound); };
    return b;
  }
  private sheet(title: string, o: { money?: boolean; tabs?: HTMLElement; foot?: Kid[]; two?: boolean; back?: () => void }, ...body: Kid[]) {
    const x = this.btn('×', 'bb-x', o.back ?? (() => this.close(true)), 'back'); x.ariaLabel = o.back ? 'Zurück' : 'Schließen'; if (o.back) x.textContent = '‹';
    const s = el('section', 'bb-sheet', el('header', '', el('h2', '', title), o.money && el('span', 'bb-money', icon('taler', 0.85), nice(this.w.s.money)), x), o.tabs, el('div', 'bb-body', ...body), o.foot?.some(Boolean) ? el('div', `bb-foot${o.two ? ' two' : ''}`, ...o.foot) : null);
    const v = el('div', 'bb-veil', s);
    const born = performance.now(); v.addEventListener('click', (e) => { if (e.target === v && performance.now() - born > 300) (o.back ?? (() => this.close()))(); });
    return v;
  }
  private card(cls: string, ...kids: Kid[]) { return el('div', 'bb-veil bb-card-veil', el('section', `bb-card ${cls}`, ...kids)); }
  private shot(sheet: string) { const c = this.host.picture(sheet); return el('div', 'bb-shot', c); }
  /** Big buttons on cards wait a moment, because the thumb is often still busy. */
  private go(label: string, run: () => void, cls = 'key') { const born = performance.now(); return this.btn(label, cls, () => { if (performance.now() - born > 450) run(); }); }
  private row(pic: Kid, title: string, sub: Kid | Kid[], right: Kid, cls = '') { const list = Array.isArray(sub) ? sub : [sub]; return el('div', `bb-row ${cls}`, pic, el('div', 'bb-text', el('strong', '', title), ...list.map((s) => (typeof s === 'string' ? s && el('small', '', s) : s))), right); }
  private needs(needs: Record<string, number>, given: Record<string, number> = {}) { return el('div', 'bb-needs', ...Object.entries(needs).map(([k, n]) => { const have = given[k] ?? this.w.stock(k); return el('span', have >= n ? '' : 'miss', thing(k, 0.8), `${Math.min(n, have)}/${n}`); })); }
  private tile(id: string, n: number | null, run: () => void, o: { on?: boolean; off?: boolean; mark?: string } = {}) { const b = this.btn([thing(id, 1.5), n !== null && el('em', '', n), o.mark && el('span', 'mark', icon(o.mark, 0.7))], `bb-tile${o.on ? ' on' : ''}${o.off ? ' off' : ''}`, run); b.ariaLabel = `${ITEMS[id].name}${n ? `, ${n}` : ''}`; return b; }
  private groups(bag: Record<string, number>, kinds: Kind[], tile: (id: string, n: number) => HTMLElement): Kid[] {
    return kinds.flatMap((k) => { const ids = Object.keys(bag).filter((i) => ITEMS[i].kind === k); return ids.length ? [el('h3', '', KIND_NAME[k]), el('div', 'bb-grid', ...ids.sort((a, b) => ITEMS[a].sell - ITEMS[b].sell).map((i) => tile(i, bag[i])))] : []; });
  }
  private about(id: string) {
    const it = ITEMS[id], c = it.kind === 'saat' ? crop(id.slice(5) as CropId) : null;
    return [c ? `${SEASON_NAME[c.season]}, reif nach ${c.days} Tagen${c.again ? `, danach alle ${c.again} Tage neu` : ''}.` : it.text ?? '', it.energy ? `Gibt ${it.energy} Puste.` : '', it.sell ? `Bringt ${nice(this.w.price(id))} Taler.` : ''].filter(Boolean).join(' ');
  }

  /* ------------------------------------------------ letter and reports */
  letter(done: () => void) {
    const pages = [
      ['Liebe Pip,', 'wenn du das liest, bin ich auf Weltreise und mein kleiner Hof steht leer. Das geht natürlich nicht.', 'Du hast schon als Mäuschen lieber in der Erde gewühlt als still gesessen. Darum gehört er jetzt dir.'],
      ['Und noch etwas:', 'Mitten im Dorf steht der alte Butterblumenbaum. Er schläft, seit der Sturm die Brücke mitgenommen hat. Vielleicht weckst du ihn ja wieder auf.', 'Iss ordentlich, geh nicht zu spät ins Bett und grüß die Nachbarn.', 'Deine Tante Butterblum'],
    ];
    let i = 0;
    const d = () => this.card('letter', el('h2', '', pages[i][0]), ...pages[i].slice(1).map((p) => el('p', '', p)), this.go(i < pages.length - 1 ? 'Umblättern' : 'Los geht’s', () => { this.host.sound('page'); if (++i < pages.length) this.open(d, null); else { this.close(true); done(); } }));
    this.open(d, null);
  }
  report(r: Report, done: () => void) {
    const w = this.w;
    this.host.sound(r.built ? 'built' : 'morning');
    this.open(() => this.card('', r.season ? el('h2', `bb-season ${r.season}`, r.season === 'fruehling' ? `Frühling im ${w.year}. Jahr` : `Es ist ${SEASON_NAME[r.season]}`) : el('h2', '', 'Guten Morgen!'),
      el('p', 'bb-note', `${SEASON_NAME[w.season]}, Tag ${w.date}. ${{ sonne: 'Die Sonne scheint.', regen: 'Es regnet, alle Beete sind schon nass.', wind: 'Draußen pfeift der Wind.', schnee: 'Es schneit leise.' }[w.weather]}`),
      r.tired && el('p', '', 'Du bist im Gehen eingeschlafen. Balduin hat dich nach Hause getragen und nichts gesagt. Nur ein bisschen geschnauft.'),
      r.sold.length > 0 && el('div', 'bb-tally', ...r.sold.sort((a, b) => b[2] - a[2]).map(([id, n, m]) => el('div', '', thing(id), el('span', '', counted(id, n)), el('b', '', nice(m))))),
      r.sold.length > 0 && el('div', 'bb-sum', icon('taler'), `+${nice(r.money)}`),
      (r.built || r.notes.length > 0) && el('ul', 'bb-notes', r.built && el('li', '', `Balduin ist fertig: ${build(r.built).name}. ${build(r.built).text}`), ...r.notes.map((n) => el('li', '', n))),
      r.invite && this.letterFrom(r.invite),
      this.go('Aufstehen', () => { this.close(true); done(); })), null);
  }
  private letterFrom(t: Story) { return el('div', 'bb-invite', face(t.who), el('div', '', el('strong', '', `${person(t.who).name} lädt dich ein`), el('br'), el('span', '', `„${t.note}“`))); }
  invite() {
    const t = this.w.meeting; if (!t) return;
    this.host.sound('page');
    this.open(() => this.card('', el('h2', '', t.title), this.letterFrom(t), el('p', 'bb-note', 'Die Zeit auf dem Hof bleibt so lange stehen.'), this.go('Hingehen', () => { this.close(true); this.host.scene(t.id, false); }), this.go('Später', () => this.close(true), 'key quiet')));
  }
  /** After the scene. */
  remember(t: Story, done: () => void) {
    this.host.sound('wish'); this.host.haptic('cheer');
    this.open(() => this.card('', el('div', 'bb-stars', icon('herz', 2), icon('einladung', 3), icon('herz', 2)), el('h2', '', t.title), el('p', '', t.memory), gifts(t.gift), el('p', 'bb-note', 'Im Notizbuch unter Freunde kannst du es dir noch einmal ansehen.'), this.go('Das war schön', () => { this.close(true); done(); })), null);
  }
  otto() {
    const all = ['Na, Mausekind? Ich zähle Wellen. Bis jetzt sind es alle.', 'Ottilie kommt jeden Morgen und sagt mir, dass ich falsch sitze. Es ist herrlich.', 'Mein Boot ist schnell. Ich bin es nicht. Zusammen sind wir genau richtig.', 'Bruno hat mir heute drei Kuchen gebracht. Ich fürchte, ich muss noch etwas bleiben.', 'Weißt du, was das Beste am Wegfahren ist? Dass man dann irgendwo ankommen kann. Zum Beispiel hier.', 'In Norwegen sagt man zu Regen „flüssiger Nebel“. Kann sein, dass ich das falsch verstanden habe.'];
    const d = this.w.s.day, text = all[(d + (this.w.hour > 14 ? 3 : 0)) % all.length], z = el('div', 'bb-veil talk', el('section', 'bb-talk quiet', face('otto'), el('div', 'bb-name', el('strong', '', 'Otto'), el('small', '', 'Seebär auf Urlaub')), el('div', 'bb-say', el('p', '', text), el('div', '', el('div', 'bb-choices', this.btn('Ahoi', 'bb-btn wide', () => this.close(true), 'back'))))));
    this.open(() => z);
  }
  wishDone(id: WishId, last: boolean, done: () => void) {
    const x = wish(id);
    this.host.sound('wish'); this.host.haptic('cheer');
    this.open(() => this.card('', el('div', 'bb-stars', icon('butterblume', 3)), el('h2', '', x.name), el('p', '', x.done), gifts(x.gift, x.money), this.go(last ? 'Schau nach oben' : 'Wie schön', () => { this.close(true); done(); })), null);
  }
  ending(done: () => void) {
    const w = this.w, s = w.s.stats, list: [string, string][] = [['Tage im Tal', nice(w.s.day + 1)], ['Pflanzen geerntet', nice(s.harvested ?? 0)], ['Fische gefangen', nice(s.fished ?? 0)], ['Gerichte gekocht', nice(s.cooked ?? 0)], ['Geschenke gemacht', nice(s.gifts ?? 0)], ['Tiere gestreichelt', nice(s.petted ?? 0)]];
    this.open(() => this.card('', el('div', 'bb-stars', icon('butterblume', 2), icon('butterblume', 3), icon('butterblume', 2)), el('h2', '', 'Der Baum ist wach'), el('p', '', 'Sieben Äste, sieben Wünsche, und jeder davon blüht. Das ganze Dorf steht darunter und keiner sagt etwas. Nicht einmal Gerlinde.'), el('p', '', '„Siehst du?“, raschelt der Baum. „Du hast gar keinen Hof geerbt. Du hast ein Zuhause gefunden.“'),
      el('div', 'bb-tally', ...list.map(([a, b]) => el('div', '', icon('haken', 0.8), el('span', '', a), el('b', '', b)))), el('p', 'bb-note', 'Danke fürs Spielen! Das Tal bleibt offen, und deine Ernte bringt ab jetzt ein Zehntel mehr.'), this.go('Weiter gärtnern', () => { this.close(true); done(); })), null);
  }

  /* ------------------------------------------------ bag and seeds */
  bag(pick: string | null = null) {
    const d = (): HTMLElement => {
      const w = this.w, s = w.s, ids = Object.keys(s.bag); if (pick && !s.bag[pick]) pick = null;
      const it = pick ? ITEMS[pick] : null, p = pick!;
      return this.sheet('Rucksack', { money: true, foot: it ? [el('div', '', el('div', 'bb-item', el('div', '', thing(p, 2), el('div', 'bb-text', el('strong', '', it.name), el('small', '', this.about(p)))), el('div', 'bb-btns',
        it.energy ? this.btn([icon('puste', 0.9), w.s.energy >= w.maxEnergy ? 'Puste ist voll' : 'Essen'], 'bb-btn leaf', () => { if (!w.eat(p)) return false; this.redraw(); }, 'eat', w.s.energy >= w.maxEnergy) : null,
        it.kind === 'deko' && !w.stube ? this.btn('Aufstellen', 'bb-btn', () => { this.close(true); this.host.place(p); }) : null,
        it.kind === 'moebel' || (w.stube && furnitureOf(p)) ? this.btn(w.stube ? 'Hier aufstellen' : 'Gehört ins Haus', 'bb-btn', () => { this.close(true); this.host.place(p); }, 'tap', !w.stube) : null,
        it.kind === 'saat' ? this.btn(s.seed === p.slice(5) ? 'Wird gesät' : 'Als Nächstes säen', 'bb-btn', () => { s.seed = p.slice(5) as CropId; this.redraw(); }, 'tap', s.seed === p.slice(5)) : null)))] : undefined },
        ids.length ? null : el('p', 'bb-note', 'Noch ganz leer. Im Wald, am Wasser und auf dem Feld gibt es genug zu finden.'),
        ...this.groups(s.bag, BAG_ORDER, (id, n) => this.tile(id, n, () => { pick = pick === id ? null : id; this.redraw(); }, { on: pick === id })),
        !w.stube && Object.keys(s.decor).length > 0 && this.btn('Aufgestelltes umräumen', 'bb-btn plain', () => { this.close(true); this.host.place(null); }));
    };
    this.open(d);
  }
  seeds(field: FieldId | null, done: () => void) {
    this.open(() => {
      const w = this.w, all = CROP_IDS.filter((c) => w.has(`saat-${c}`)), fits = (c: CropId) => field === 4 || crop(c).season === w.season || (field === null && !!w.s.built.glasgarten);
      const row = (c: CropId) => this.btn([thing(`saat-${c}`, 1.4), el('div', 'bb-text', el('strong', '', `${crop(c).name}${w.s.seed === c ? ' (in der Pfote)' : ''}`), el('small', '', `${fits(c) ? '' : `Wächst nur im ${SEASON_NAME[crop(c).season]}. `}Reif nach ${crop(c).days} Tagen${crop(c).again ? `, danach alle ${crop(c).again}` : ''}.`)), el('strong', '', `${w.has(`saat-${c}`)}×`)], `bb-row${fits(c) ? '' : ' done'}${w.s.seed === c ? ' hot' : ''}`, () => { if (!fits(c)) return false; w.s.seed = c; this.close(true); done(); });
      return this.sheet('Was säen wir?', {}, ...[...all].sort((a, b) => Number(fits(b)) - Number(fits(a))).map(row), !all.some(fits) && el('p', 'bb-note', `Dir fehlen Samen für ${field === 4 ? 'den Glasgarten' : `den ${SEASON_NAME[w.season]}`}. Wilma im Dorf hat bunte Tüten.`));
    });
  }

  /* ------------------------------------------------ notebook */
  book(tab: BookTab = 'ziele', pick: string | null = null) {
    const names: Record<BookTab, string> = { ziele: 'Ziele', freunde: 'Freunde', album: 'Album', koennen: 'Können', karte: 'Karte' };
    const d = (): HTMLElement => this.sheet('Notizbuch', { tabs: el('nav', 'bb-tabs', ...(Object.keys(names) as BookTab[]).map((t) => this.btn(names[t], t === tab ? 'on' : '', () => { tab = t; pick = null; this.open(d); this.el!.classList.add('bb-still'); }, 'page'))) }, ...{ ziele: () => this.pageGoals(), freunde: () => this.pageFriends(), album: () => this.pageAlbum(pick, (p) => { pick = p; this.redraw(); }), koennen: () => this.pageSkills(), karte: () => this.pageMap() }[tab]());
    this.open(d);
  }
  private pageGoals(): Kid[] {
    const w = this.w, open = GOALS.filter((g) => !w.s.goals[g.id]), done = GOALS.length - open.length;
    return [...(w.s.requests.length ? [el('h3', '', 'Bitten der Nachbarn'), ...w.s.requests.map((r) => this.requestRow(r.who))] : []), el('h3', '', 'Als Nächstes'),
      ...open.slice(0, 4).map((g, i) => { const v = Math.min(g.n, g.read(w)); return el('div', `bb-row${i ? '' : ' hot'}`, icon('stern', 1.2), el('div', 'bb-text', el('strong', '', g.text), el('small', '', g.how), g.n > 1 && bar(v / g.n), gifts(g.gift, g.money)), g.n > 1 && el('strong', '', `${nice(v)}/${nice(g.n)}`)); }),
      el('p', 'bb-note', open.length ? `${done} von ${GOALS.length} Zielen geschafft.` : 'Alle Ziele geschafft. Jetzt gehört dir der Tag ganz allein.')];
  }
  private requestRow(who: PersonId) {
    const w = this.w, r = w.requestOf(who)!, left = r.until - w.s.day, have = w.has(r.item) >= r.n;
    return this.row(face(who), `${person(who).name} braucht ${counted(r.item, r.n)}`, [left < 1 ? 'Nur noch heute' : `Noch ${left} ${left === 1 ? 'Tag' : 'Tage'}`, el('div', 'bb-needs', el('span', have ? '' : 'miss', thing(r.item, 0.8), `${Math.min(r.n, w.has(r.item))}/${r.n}`), el('span', '', icon('taler', 0.8), nice(r.pay)), el('span', '', icon('herz', 0.7)))], null, have ? 'hot' : '');
  }
  private pageFriends(): Kid[] {
    const w = this.w, day = (id: PersonId) => `${w.birthday === id ? 'Hat heute Geburtstag!' : `Geburtstag: ${BIRTHDAY[id][1]}. ${SEASON_NAME[BIRTHDAY[id][0]]}`}`, seen = Object.entries(w.s.stories).sort((a, b) => b[1] - a[1]).map(([id]) => story(id));
    const list = PERSON_IDS.map((id) => {
      const b = w.s.people[id], p = person(id), h = w.hearts(id), known = Object.keys(w.s.stats).filter((k) => k.startsWith(`kennt-${id}-`)).map((k) => k.slice(7 + id.length)).filter((i) => ITEMS[i]), nice2 = known.filter((i) => ['love', 'like'].includes(w.taste(id, i)));
      if (!b.met) { const f = face(id); f.style.filter = 'brightness(0) opacity(0.3)'; return this.row(f, '???', 'Ihr kennt euch noch nicht.', null); }
      const next = HEARTS[h], last = h ? HEARTS[h - 1] : 0;
      return this.row(face(id), `${p.name}, ${p.role}`, [hearts(h), h < 5 ? bar((b.p - last) / (next - last)) : null, `${b.day === w.s.day ? 'Heute geredet' : 'Heute noch nicht geredet'}, ${w.canGift(id) ? 'Geschenk möglich' : 'schon beschenkt'}`, day(id), nice2.length ? el('div', 'bb-needs', ...nice2.sort((a) => (w.taste(id, a) === 'love' ? -1 : 1)).slice(0, 7).map((i) => el('span', '', thing(i, 0.85), w.taste(id, i) === 'love' && icon('herz', 0.5)))) : null], null, w.birthday === id ? 'hot' : '');
    });
    return [...list, el('h3', '', `Erinnerungen ${seen.length}/${STORIES.length}`), w.meeting ? this.row(icon('einladung', 1.6), w.meeting.title, `${person(w.meeting.who).name} wartet auf dich.`, this.btn('Hin', 'bb-btn', () => { this.close(true); this.invite(); }, 'open'), 'hot') : null,
      !seen.length && !w.meeting && el('p', 'bb-note', 'Wenn dich die Nachbarn besser kennen, laden sie dich ein. Was ihr zusammen erlebt, steht dann hier.'),
      w.s.photo && (() => { const i = el('img'); i.src = w.s.photo!; i.alt = 'Das ganze Dorf auf einem Bild'; return el('div', 'bb-pages', el('div', 'bb-photo', i, el('span', '', 'Alle da.'))); })(),
      ...seen.map((t) => this.row(face(t.who), t.title, t.memory, this.btn('Nochmal', 'bb-btn plain', () => { this.close(true); this.host.scene(t.id, true); }, 'open', w.feastOpen)))];
  }
  private pageAlbum(pick: string | null, set: (id: string | null) => void): Kid[] {
    const w = this.w, all = Object.keys(ITEMS).filter((i) => ALBUM.includes(ITEMS[i].kind)), have = all.filter((i) => w.s.album[i]);
    const hint = (id: string) => { const k = ITEMS[id].kind, list = (s?: readonly string[]) => (s && s.length < 4 ? s.map((x) => SEASON_NAME[x as Season]).join(', ') : 'Das ganze Jahr');
      if (k === 'obst') return `Vom ${FRUITS[id as FruitId].tree}, im ${SEASON_NAME[FRUITS[id as FruitId].season]}. Wilma verkauft junge Bäume.`;
      if (k === 'berg') return id === 'leuchtpilz' ? 'Leuchtet überall im Stollen.' : `Im Stollen, ab Etage ${ORES[id as OreId].from}.`; if (k === 'schatz') return `In einer Truhe im Stollen, ${LAYERS[TREASURES[id as TreasureId].layer]} oder tiefer.${w.s.album[id] ? ` ${TREASURES[id as TreasureId].text}` : ''}`;
      if (k === 'ernte') return `Wächst im ${SEASON_NAME[crop(id as CropId).season]}.`; if (k === 'wild') { const x = WILD[id as WildId]; return `${x.where === 'wald' ? 'Im Wald' : 'Am Strand'}. ${list(x.seasons)}.`; }
      if (k === 'fisch') { const x = FISH[id as FishId] as { where: readonly string[]; seasons?: readonly string[]; night?: boolean; day?: boolean; rain?: boolean }; return `${x.where.map((q) => ({ fluss: 'Fluss', teich: 'Teich', meer: 'Meer' })[q]).join(' und ')}. ${list(x.seasons)}${x.night ? ', nur nachts' : ''}${x.rain ? ', nur bei Regen' : ''}${x.day ? ', nur am Tag' : ''}.`; }
      if (k === 'gericht') { const m = meal(id as MealId); return w.s.recipes.includes(id as MealId) ? 'Koch es an deinem Herd.' : m.idea ? `Die Idee dazu kommt dir, wenn du zum ersten Mal ${ITEMS[m.idea].name} in der Pfote hast.` : `Das Rezept kennt ${m.from}.`; } if (k === 'glas') return 'Aus der Einmachküche.'; return Object.values(ANIMALS).some((a) => a.gives === id) ? 'Von einem Tier.' : id === 'honig' ? 'Aus dem Bienenstock.' : 'Aus Hofküche oder Webstuhl.'; };
    return [el('p', 'bb-note', `${have.length} von ${all.length} entdeckt.`), bar(have.length / all.length), ...ALBUM.flatMap((k) => { const ids = all.filter((i) => ITEMS[i].kind === k); return [el('h3', '', `${KIND_NAME[k]} ${ids.filter((i) => w.s.album[i]).length}/${ids.length}`),
      pick && ITEMS[pick].kind === k ? el('div', 'bb-item', el('div', '', w.s.album[pick] ? thing(pick, 2) : (() => { const t = thing(pick, 2); t.classList.add('dark'); return t; })(), el('div', 'bb-text', el('strong', '', w.s.album[pick] ? ITEMS[pick].name : '???'), el('small', '', `${hint(pick)}${w.s.album[pick] ? ` Bisher ${nice(w.s.album[pick])} Stück.` : ''}`)))) : null,
      el('div', 'bb-grid', ...ids.map((i) => { const b = this.tile(i, null, () => set(pick === i ? null : i), { on: pick === i }); if (!w.s.album[i]) { b.firstElementChild!.classList.add('dark'); b.ariaLabel = 'Noch unbekannt'; } return b; }))]; })];
  }
  private pageSkills(): Kid[] {
    const w = this.w, signs: Record<SkillId, string> = { garten: 'schere', tiere: 'pfote', natur: 'axt', angeln: 'angel' };
    return [...(Object.keys(SKILLS) as SkillId[]).map((k) => { const l = w.level(k), a = l ? SKILL_STEPS[l - 1] : 0, b = SKILL_STEPS[l]; return this.row(icon(signs[k], 1.5), `${SKILLS[k].name}, Stufe ${l}`, [`Vorteil: ${SKILLS[k].perk}.`, b ? bar((w.s.skills[k] - a) / (b - a)) : 'Besser geht es nicht.'], null); }),
      el('h3', '', 'Werkzeug'), ...(Object.keys(TOOLS) as ToolId[]).map((t) => { const l = TOOLS[t].levels[w.s.tools[t]]; return this.row(icon(t, 1.5), l.name, l.text, null); }),
      ...(Object.keys(w.s.gear) as GearId[]).map((g) => this.row(icon(g, 1.5), GEAR[g].name, GEAR[g].text, null)),
      el('h3', '', 'Bisher im Tal'), el('div', 'bb-tally', ...([['Tage', w.s.day + 1], ['Taler verdient', w.s.stats.earned], ['Geerntet', w.s.stats.harvested], ['Fische', w.s.stats.fished], ['Gefunden', w.s.stats.foraged], ['Gekocht', w.s.stats.cooked], ['Bitten erfüllt', w.s.stats.requests], ['Tiefste Etage', w.s.deep], ['Truhen geöffnet', w.s.stats.chests]] as [string, number | undefined][]).map(([a, b]) => el('div', '', el('span'), el('span', '', a), el('b', '', nice(b ?? 0)))))];
  }
  private pageMap(): Kid[] {
    const w = this.w, at = (e: HTMLElement, x: number, y: number) => { e.style.left = `${(x / W) * 100}%`; e.style.top = `${(y / H) * 100}%`; return e; }, SIGN: Record<string, string> = { haus: 'haus', laden: 'tuete', baeckerei: 'radieschenbrot', werkstatt: 'hammer', gehege: 'pfote', hoehle: 'axt', fischerhuette: 'angel', turm: 'buch', baum: 'butterblume' }, you = at(face('pip'), w.s.x, w.s.y - 1), run = (id: string) => { this.close(true); this.host.travel(id); };
    you.className = 'bb-face you'; you.style.cssText += ';width:44px;background-color:transparent';
    return [el('div', 'bb-map', this.host.map(), ...SITES.filter((s) => SIGN[s.id]).map((s) => { const b = this.btn(icon(SIGN[s.id], 0.95), 'bb-pin', () => run(s.id), null); b.ariaLabel = `Zu: ${s.label}`; return at(b, s.x, s.y - 1.5); }), you), el('p', 'bb-note', 'Tipp auf ein Ziel, und Pip flitzt hin.'),
      el('div', 'bb-ways', ...[['haus', 'Dein Haus'], ['baum', 'Großer Baum'], ['laden', 'Laden'], ['baeckerei', 'Backstube'], ['werkstatt', 'Baumeister'], ['hoehle', 'Schmiede'], ['gehege', 'Tiere'], ['fischerhuette', 'Fischerin'], ['turm', 'Eulalia']].map(([id, t]) => this.btn([icon(SIGN[id], 0.85), t], 'bb-btn plain', () => run(id), null)))];
  }

  /* ------------------------------------------------ talking */
  talk(id: PersonId) {
    const w = this.w, r = w.talk(id);
    this.say(id, r.say, r.gift ? { gift: r.gift, recipe: r.recipe } : null);
    if (r.gift) this.host.sound('gift');
  }
  private say(id: PersonId, pages: string[], extra: { gift?: Record<string, number>; money?: number; recipe?: string } | null = null) {
    const p = person(id); let i = 0, ready = false;
    const d = (): HTMLElement => {
      const w = this.w, last = i === pages.length - 1, text = pages[i], a = el('span', '', ready ? text : ''), rest = el('i', '', ready ? '' : text), r = w.requestOf(id), have = !!r && w.has(r.item) >= r.n;
      const box = el('section', `bb-talk${ready ? ' quiet' : ''}`, face(id), el('div', 'bb-name', el('strong', '', p.name), el('small', '', p.role), hearts(w.hearts(id), 0.8)), el('div', 'bb-say', el('p', '', a, rest)));
      const foot = el('div'); box.lastElementChild!.append(foot);
      const finish = () => {
        ready = true; clearInterval(this.typing); a.textContent = text; rest.textContent = ''; box.classList.add('quiet');
        if (!last) { foot.replaceChildren(el('div', 'bb-choices', this.btn('Weiter', 'bb-btn wide', () => { i++; ready = false; this.open(d); }, null))); return; }
        foot.replaceChildren(...[extra && gifts(extra.gift ?? {}, extra.money), extra?.recipe && el('div', 'bb-gifts', el('span', '', icon('topf'), `Neues Rezept: ${meal(extra.recipe as MealId).name}`)),
          r && !extra ? el('div', 'bb-gifts', el('span', '', thing(r.item), `${p.ask[r.text].replace('{x}', counted(r.item, r.n))}`)) : null,
          el('div', 'bb-choices',
            r && !extra ? this.btn([thing(r.item, 0.9), have ? 'Hier, bitte' : `${w.has(r.item)} von ${r.n}`], 'bb-btn leaf wide', () => { const q = w.deliver(id); if (!q) return false; this.say(id, [p.thanks], { money: q.pay }); }, 'coins', !have) : null,
            p.shop && this.btn(p.shop.label, 'bb-btn', () => this.shop(p.shop!.id), 'open'),
            this.btn([icon('geschenk', 0.9), w.canGift(id) ? 'Schenken' : 'Beschenkt'], 'bb-btn', () => this.present(id), 'tap', !w.canGift(id) || !this.presents().length),
            this.btn('Tschüss', `bb-btn plain${p.shop ? ' wide' : ''}`, () => this.close(true), 'back'))].filter((x): x is HTMLDivElement => !!x));
      };
      if (ready) finish(); else {
        let n = 0; const born = performance.now(); clearInterval(this.typing);
        this.typing = window.setInterval(() => { n += 1; if (n >= text.length) { finish(); return; } a.textContent = text.slice(0, n); rest.textContent = text.slice(n); if (n % 3 === 1 && /\p{L}/u.test(text[n])) this.host.speak(id); }, 22);
        box.addEventListener('click', () => { if (!ready && performance.now() - born > 250) finish(); });
      }
      return el('div', 'bb-veil talk', box);
    };
    this.open(d);
  }
  private presents() { return Object.keys(this.w.s.bag).filter((i) => !['saat', 'deko', 'moebel'].includes(ITEMS[i].kind) && i !== 'mehl' && i !== 'zucker' && i !== 'kompost'); }
  private present(id: PersonId) {
    this.open(() => {
      const w = this.w, bag = Object.fromEntries(this.presents().map((i) => [i, w.s.bag[i]]));
      return this.sheet(`Für ${person(id).name}`, { back: () => this.close() }, el('p', 'bb-note', 'Was gefällt wohl? Was du schon weißt, steht dabei.'), ...this.groups(bag, BAG_ORDER, (i, n) => { const k = w.s.stats[`kennt-${id}-${i}`] ? w.taste(id, i) : null; return this.tile(i, n, () => { const g = w.gift(id, i); if (!g) return; this.host.sound(g.t === 'love' ? 'heart' : g.t === 'hate' ? 'lost' : 'gift'); this.host.haptic(g.t === 'love' ? 'cheer' : 'bump'); if (g.party) { this.host.sound('wish'); this.host.haptic('cheer'); } this.say(id, g.say); }, { mark: k === 'love' ? 'herz' : k === 'like' ? 'haken' : undefined, off: k === 'hate' }); }));
    });
  }

  /* ------------------------------------------------ shops */
  shop(id: 'laden' | 'bau' | 'werkzeug' | 'tiere' | 'backstube' | 'fisch') { ({ laden: () => this.store(), bau: () => this.builder(), werkzeug: () => this.smith(), tiere: () => this.beasts(), backstube: () => this.bakery(), fisch: () => this.fishBox() })[id](); }
  private ware(id: string, price: number, sub: string, many: number[]) {
    const w = this.w, have = w.has(id), buy = (n: number) => this.btn([n > 1 ? `${n}×` : '', icon('taler', 0.7), nice(price * n)], `bb-btn${n > 1 ? ' plain' : ''}`, () => { if (!w.buy(id, price, n)) return false; if (id.startsWith('saat-') && (!w.s.seed || !w.has(`saat-${w.s.seed}`) || crop(w.s.seed).season !== w.season)) w.s.seed = id.slice(5) as CropId; this.redraw(); }, 'buy', w.s.money < price * n);
    return this.row(el('div', 'bb-pic', thing(id, 1.4), have > 0 && el('em', '', have)), ITEMS[ITEMS[id].of ?? id].name, sub, el('div', 'bb-btns', ...many.map(buy)));
  }
  private store() {
    this.open(() => {
      const w = this.w, glass = !!w.s.built.glasgarten, left = SEASON_DAYS - w.date, seedRow = (c: CropId) => { const x = crop(c), late = !glass && x.season === w.season && x.days > left; return this.ware(`saat-${c}`, x.seed, late ? 'Wird vor der neuen Jahreszeit nicht mehr reif.' : `${x.days} Tage${x.again ? `, dann alle ${x.again}` : ''}. Bringt ${x.sell}.`, [1, 5]); };
      return this.sheet('Wilmas Laden', { money: true }, el('h3', '', `Samen für den ${SEASON_NAME[w.season]}`), ...CROP_IDS.filter((c) => CROPS[c].season === w.season).map(seedRow), glass && el('h3', '', 'Für den Glasgarten'), ...(glass ? CROP_IDS.filter((c) => CROPS[c].season !== w.season).map(seedRow) : []),
        el('h3', '', 'Für den Hof'), this.ware('kompost', 14, 'Verdoppelt oft die Ernte.', [1, 5]), this.ware('heu', 10, 'Für Regen und Winter.', [1, 10]),
        el('h3', '', 'Junge Obstbäume'), ...(Object.keys(DECOR) as DecorId[]).filter((k) => decor(k).fruit).map((k) => this.ware(k, decor(k).cost!, decor(k).text, [1])),
        el('h3', '', 'Hübsches'), ...(Object.keys(DECOR) as DecorId[]).filter((k) => decor(k).cost && !decor(k).fruit).map((k) => this.ware(k, decor(k).cost!, decor(k).text, k === 'zaun' || k === 'trittstein' ? [1, 5] : [1])));
    });
  }
  private bakery() {
    this.open(() => { const w = this.w, today = (['radieschenbrot', 'karottenkuchen', 'erdbeerkuchen', 'honigmilch', 'pilzpfanne'] as MealId[])[w.s.day % 5]; return this.sheet('Brunos Backstube', { money: true }, this.ware('mehl', 15, 'Für Brot, Kuchen und Pizza.', [1, 5]), this.ware('zucker', 18, 'Für alles Süße.', [1, 5]), el('h3', '', 'Frisch aus dem Ofen'), ...[...new Set<MealId>(['radieschenbrot', today])].map((m) => this.ware(m, Math.round(ITEMS[m].sell * 1.4 / 5) * 5, `Gibt ${ITEMS[m].energy} Puste.`, [1])), el('p', 'bb-note', 'Jeden Tag gibt es etwas anderes.')); });
  }
  private fishBox() {
    this.open(() => {
      const w = this.w, ids = Object.keys(w.s.bag).filter((i) => ITEMS[i].kind === 'fisch'), sell = (i: string, n: number) => this.btn([n > 1 ? `Alle ${n}` : '1', icon('taler', 0.7), nice(Math.round(w.price(i) * 1.2) * n)], `bb-btn${n > 1 ? '' : ' plain'}`, () => { w.sellFish(i, n); this.redraw(); }, 'coins');
      return this.sheet('Ottilies Fischkiste', { money: true }, el('p', 'bb-note', ids.length ? 'Ottilie zahlt sofort und ein Fünftel mehr als die Kiste am Hof.' : 'Du hast gerade keine Fische dabei. Stell dich ans Wasser und tipp hinein.'), ...ids.map((i) => this.row(thing(i, 1.4), ITEMS[i].name, `${w.has(i)} Stück`, el('div', 'bb-btns', ...(w.has(i) > 1 ? [sell(i, 1), sell(i, w.has(i))] : [sell(i, 1)])))));
    });
  }
  private builder(tab: 'hof' | 'boden' | 'teppich' | 'wand' = 'hof') {
    const names = { hof: 'Hof', boden: 'Möbel', teppich: 'Teppiche', wand: 'Wand' } as const;
    const LOOK: Partial<Record<BuildId, string>> = { haus2: 'hof-2', feld2: 'acker', feld3: 'acker', glasgarten: 'glasbogen', huehnerstall2: 'huehnerstall', stall2: 'stall' };
    const d = (): HTMLElement => {
      const w = this.w, s = w.s, ids = (Object.keys(BUILDS) as BuildId[]).filter((b) => !s.built[b]);
      const yard = () => [s.pending && this.row(this.shot(LOOK[s.pending] ?? s.pending), build(s.pending).name, 'Wird heute Nacht gebaut.', null, 'hot'), ...ids.filter((b) => b !== s.pending).map((b) => { const x = build(b), shut = x.after && !s.built[x.after]; return this.row(this.shot(LOOK[b] ?? b), x.name, [x.text, shut ? `Erst nach: ${build(x.after as BuildId).name}` : this.needs(x.needs)], this.btn(shut ? icon('schloss', 0.8) : [icon('taler', 0.7), nice(x.cost)], 'bb-btn', () => { if (!w.order(b)) return false; this.host.haptic('bump'); this.redraw(); }, 'built', !!s.pending || !!shut || !w.canPay(x.needs, x.cost)), shut ? 'done' : ''); }), !ids.length && el('p', 'bb-note', 'Alles gebaut. Balduin poliert jetzt nur noch Türklinken.')];
      const pieces = (on: string) => [...FURNITURE_IDS.filter((f) => furniture(f).on === on && furniture(f).cost).sort((a, b) => furniture(a).cost! - furniture(b).cost!).map((f) => this.piece(f))];
      return this.sheet('Balduin baut', { money: true, tabs: el('nav', 'bb-tabs', ...(Object.keys(names) as (keyof typeof names)[]).map((t) => this.btn(names[t], t === tab ? 'on' : '', () => { tab = t; this.open(d); this.el!.classList.add('bb-still'); }, 'page'))) }, ...(tab === 'hof' ? yard() : pieces(tab)));
    };
    this.open(d);
  }
  private piece(f: FurnitureId) {
    const w = this.w, x = furniture(f), have = w.has(goodOf(f)) + w.s.home.put.filter((p) => p[0] === f).length;
    return this.row(this.shot(`moebel-${f}`), x.name, [x.text, el('div', 'bb-needs', el('span', '', icon('herz', 0.7), have ? 'schon da' : `+${x.cozy}`), ...Object.entries(x.needs ?? {}).map(([k, n]) => el('span', w.stock(k) >= n ? '' : 'miss', thing(k, 0.8), `${Math.min(n, w.stock(k))}/${n}`)))], this.btn([icon('taler', 0.7), nice(x.cost!)], `bb-btn${have ? ' plain' : ''}`, () => { if (!w.buyFurniture(f)) return false; this.host.haptic('bump'); this.host.toast(`${x.name}: liegt im Rucksack.`, goodOf(f)); this.redraw(); }, 'built', !w.canPay(x.needs ?? {}, x.cost!)));
  }
  private smith() {
    this.open(() => {
      const w = this.w;
      return this.sheet('Grabos Schmiede', { money: true }, ...(Object.keys(TOOLS) as ToolId[]).map((t) => { const n = w.s.tools[t], now = TOOLS[t].levels[n], next = TOOLS[t].levels[n + 1]; return this.row(icon(t, 1.5), next ? next.name : now.name, next ? [`${next.text} Bisher: ${now.name}.`, this.needs(next.needs)] : `${now.text} Mehr geht nicht.`, next && this.btn([icon('taler', 0.7), nice(next.cost)], 'bb-btn', () => { if (!w.improve(t)) return false; this.host.haptic('bump'); this.host.toast(`${next.name} ist fertig!`, t); this.redraw(); }, 'clink', !w.canPay(next.needs, next.cost)), next ? '' : 'done'); }),
        el('h3', '', 'Aus Erz, zum Anziehen'), el('p', 'bb-note', 'Erz steckt im alten Stollen, gleich hinter der Schmiede.'), ...(Object.keys(GEAR) as GearId[]).sort((a, b) => (w.s.gear[a] ?? 0) - (w.s.gear[b] ?? 0)).map((g) => { const x = GEAR[g], mine = !!w.s.gear[g]; return this.row(icon(g, 1.5), x.name, mine ? `${x.text} Gehört dir.` : [x.text, this.needs(x.needs)], !mine && this.btn([icon('taler', 0.7), nice(x.cost)], 'bb-btn', () => { if (!w.forge(g)) return false; this.host.haptic('cheer'); this.host.toast(`${x.name} ist fertig!`, g); this.redraw(); }, 'clink', !w.canPay(x.needs, x.cost)), mine ? 'done' : ''); }));
    });
  }
  private beasts() {
    this.open(() => {
      const w = this.w;
      return this.sheet('Gerlindes Tiere', { money: true }, el('p', 'bb-note', 'Die Kleinen brauchen zwei Tage, bis sie groß sind. Streicheln hilft immer.'), ...(Object.keys(ANIMALS) as AnimalId[]).map((k) => { const a = animal(k), there = !!w.s.built[a.home], room = w.room(a.home); return this.row(thing(a.gives, 1.4), a.name, [a.text, there ? (room ? `Noch ${room} ${room === 1 ? 'Platz' : 'Plätze'} im Stall.` : 'Der Stall ist voll.') : `Braucht: ${build(a.home).name}`], this.btn([icon('taler', 0.7), nice(a.cost)], 'bb-btn', () => { const p = w.adopt(k); if (!p) return false; this.host.voice(k, true); this.host.haptic('cheer'); this.host.toast(`${p.name} zieht bei dir ein!`, 'herz'); this.redraw(); }, 'heart', room < 1 || w.s.money < a.cost), there ? '' : 'done'); }));
    });
  }

  kruemel() {
    this.host.sound('miau');
    this.open(() => this.card('', el('div', 'bb-portrait', face('katze')), el('h2', '', 'Miau?'), el('p', '', 'Die kleine Katze schnuppert an deiner Pfote, niest und setzt sich auf deinen Schwanz. Am Halsband steht „Krümel“.'), el('p', '', 'Sie läuft dir jetzt nach. Unterwegs hat sie eine gute Nase. Wenn sie buddelt, sieh nach!'), this.go('Komm mit, Krümel', () => this.close(true))), null);
  }

  /* ------------------------------------------------ places */
  site(id: string) {
    const w = this.w, host = this.host, keeper = ({ laden: 'wilma', baeckerei: 'bruno', werkstatt: 'balduin', gehege: 'gerlinde', hoehle: 'grabo', fischerhuette: 'ottilie', turm: 'eulalia' } as Record<string, PersonId>)[id];
    if (keeper) {
      const p = person(keeper), q = w.people.find((x) => x.id === keeper)!;
      if (q.home && (w.hour >= p.bed || w.hour < 7)) { host.sound('nope'); host.toast(`${p.name} schläft ${w.hour < 7 ? 'noch' : 'schon'}. Leise!`, 'nacht'); return; }
      if (!w.s.people[keeper].met && !q.home) { this.talk(keeper); return; }
      host.sound('door');
      if (p.shop) this.shop(p.shop.id); else this.tower();
      return;
    }
    switch (id) {
      case 'haus': host.sound('door'); host.enter(); break; case 'kiste': this.box(); break; case 'baum': this.tree(); break; case 'brett': this.board(); break; case 'tafel': this.feast(); break;
      case 'huehnerstall': case 'stall': this.barn(id); break;
      case 'einmachkueche': case 'kaeserei': case 'webstuhl': this.machine(id); break;
      case 'bienenstock': if (w.takeHoney()) host.sound('ernten'); else host.toast(w.season === 'winter' ? 'Die Bienen kuscheln bis zum Frühling.' : 'Summ. Alle zwei Tage gibt es neuen Honig.', 'honig'); break;
      case 'muehle': if (!w.wished('muehle')) host.toast('Die Flügel stehen still. Der Baum im Dorf träumt davon, dass sie sich drehen.', 'butterblume'); else if (w.flour()) host.sound('buy'); else host.toast('Morgen ist neues Mehl da.', 'mehl'); break;
      case 'brunnen': if (!w.wished('brunnen')) host.toast('Ganz trocken. Der Baum im Dorf wünscht sich, dass er wieder plätschert.', 'butterblume'); else { const t = w.coin(); host.sound(t ? 'splash' : 'nope'); host.toast(t ?? (w.s.money < 1 ? 'Dir fehlt ein Taler zum Werfen.' : 'Ein Wunsch am Tag genügt.'), 'taler'); } break;
      case 'stollen': this.mine(); break;
      case 'geroell': host.toast('Hier kommt keine Maus durch. Vielleicht weiß der große Baum Rat.', 'butterblume'); break;
      case 'absperrung': host.toast('Die Brücke ans Meer ist kaputt. Der große Baum im Dorf erinnert sich an sie.', 'butterblume'); break;
    }
  }
  private mine() {
    this.open(() => {
      const w = this.w, go = (n: number) => this.btn(n === 1 ? 'Ganz oben anfangen' : [icon('leiter', 0.85), `Etage ${n}`], `bb-btn${n === 1 ? ' wide' : ' plain'}`, () => { this.close(true); this.host.mine(n); }, null);
      return this.sheet('Der alte Stollen', {}, el('p', 'bb-note', w.s.deep ? `Du warst schon auf Etage ${w.s.deep}. Der Aufzug hält an jedem Lagerfeuer.` : 'Unter einem der Steine auf jeder Etage steckt eine Leiter nach unten. Alle fünf Etagen brennt ein Lagerfeuer, und dort hält auch der Aufzug.'),
        el('p', 'bb-note', w.s.energy < 20 ? 'Mit so wenig Puste kommst du nicht weit. Iss vorher etwas.' : w.s.cat ? 'Krümel riecht die Leiter, wenn du ihr einen Moment Zeit gibst.' : 'Wer hier unten kullert oder flattert, ist nicht böse, nur kitzlig.'), el('div', 'bb-ways', go(1), ...w.lifts().map(go)));
    });
  }
  /** The ladder up. */
  leave() {
    this.open(() => this.card('', el('div', 'bb-stars', icon('leiter', 3)), el('h2', '', 'Zurück ans Licht?'), el('p', '', this.w.cave?.camp ? 'Von hier fährt später auch der Aufzug wieder herunter.' : 'Der Aufzug hält nur an den Lagerfeuern, alle fünf Etagen.'), this.go('Hinauf', () => { this.close(true); this.host.mine(0); }), this.go('Noch bleiben', () => this.close(true), 'key quiet')));
  }
  private tower() {
    const w = this.w;
    if (!w.wished('sterne')) { this.host.toast('Eulalia sucht noch Teile für ihr Fernrohr. Frag den großen Baum.', 'buch'); return; }
    this.open(() => this.sheet('Durchs Fernrohr', {}, el('p', 'bb-note', 'Eulalia sieht das Wetter der ganzen Woche.'), ...w.s.sky.slice(1, 8).map((x, i) => this.row(icon(x, 1.4), i ? `In ${i + 1} Tagen` : 'Morgen', SKY_NAME[x], null))));
  }
  bed() {
    const w = this.w, dry = Object.keys(w.s.plots).some((t) => w.s.plots[t].c && !w.s.plots[t].wet && !w.ripe(w.s.plots[t]));
    this.open(() => this.card('', el('div', 'bb-stars', icon('nacht', 3)), el('h2', '', w.hour < 18 ? 'Schon ins Bett?' : 'Gute Nacht?'),
      el('p', '', w.hour < 18 ? `Es ist erst ${Math.floor(w.hour)} Uhr und du hast noch ${Math.round(w.s.energy)} Puste.` : 'Über Nacht wächst alles, was gegossen ist, und die Kiste wird abgeholt.'), dry && el('p', 'bb-note', 'Draußen haben noch ein paar Pflanzen Durst.'),
      this.go('Unter die Decke', () => { this.close(true); this.host.sleep(); }), this.go('Noch nicht', () => this.close(true), 'key quiet')));
  }
  /** Who swims in the tank at home. */
  tank() {
    this.open(() => { const w = this.w, all = Object.keys(FISH) as FishId[], own = all.filter((f) => w.s.album[f]); return this.sheet('Aquarium', {}, el('p', 'bb-note', own.length ? `${own.length} von ${all.length} Fischen kennst du schon. Jeder neue zieht hier ein.` : 'Noch schwimmt hier nur Wasser. Fang einen Fisch, dann zieht einer ein.'), el('div', 'bb-grid', ...own.map((f) => this.tile(f, null, () => this.host.sound('splash'))))); });
  }
  /** Furniture in the bag, wallpaper and floors. */
  decorate(tab: 'moebel' | 'paper' | 'floor' = 'moebel') {
    const names = { moebel: 'Möbel', paper: 'Tapete', floor: 'Boden' } as const;
    const d = (): HTMLElement => {
      const w = this.w, h = w.s.home, n = w.cozy, l = cozyLevel(n), own = FURNITURE_IDS.filter((f) => w.has(goodOf(f)));
      const style = (kind: 'paper' | 'floor') => Object.entries(kind === 'paper' ? PAPERS : FLOORS).map(([id, x]) => { const mine = h.own.includes(id), on = h[kind] === id; return this.row(el('div', 'bb-shot full', this.host.sample(kind, id)), x.name, on ? 'So sieht es gerade aus.' : mine ? 'Gehört dir schon.' : '', this.btn(on ? 'Schön' : mine ? 'Nehmen' : [icon('taler', 0.7), nice(x.cost)], `bb-btn${on ? ' plain' : ''}`, () => { if (!w.redecorate(kind, id as PaperId | FloorId)) return false; this.host.haptic('bump'); this.host.restyle(); this.redraw(); }, 'place', on || (!mine && w.s.money < x.cost)), on ? 'hot' : ''); });
      return this.sheet('Einrichten', { money: tab !== 'moebel', tabs: el('nav', 'bb-tabs', ...(Object.keys(names) as (keyof typeof names)[]).map((t) => this.btn(names[t], t === tab ? 'on' : '', () => { tab = t; this.open(d); this.el!.classList.add('bb-still'); }, 'page'))), foot: tab === 'moebel' ? [this.btn('Umstellen und wegräumen', 'key', () => { this.close(true); this.host.place(null); })] : undefined },
        ...(tab === 'moebel' ? [this.row(icon('herz', 1.5), COZY_NAME[l], [bar(COZY[l] ? n / COZY[l] : 1), COZY[l] ? `${n} von ${COZY[l]}. Die nächste Stufe gibt 6 Puste am Tag dazu.` : `${n}. Gemütlicher geht es nicht.`], null, 'hot'),
          own.length ? el('div', 'bb-grid', ...own.map((f) => this.tile(goodOf(f), w.has(goodOf(f)), () => { this.close(true); this.host.place(goodOf(f)); }))) : el('p', 'bb-note', 'Im Rucksack ist gerade kein Möbelstück. Balduin im Dorf baut dir welche.'),
          own.length > 0 && el('p', 'bb-note', 'Tipp etwas an, um es aufzustellen.')] : style(tab)));
    };
    this.open(d);
  }
  kitchen() {
    this.open(() => {
      const w = this.w, left = Object.keys(MEALS).length - w.s.recipes.length, ok = (m: MealId) => w.canPay(meal(m).needs);
      return this.sheet('Am Herd', {}, ...[...w.s.recipes].sort((a, b) => Number(ok(b)) - Number(ok(a))).map((m) => this.row(thing(m, 1.5), meal(m).name, [`${meal(m).energy} Puste, bringt ${nice(w.price(m))} Taler`, this.needs(meal(m).needs)], this.btn('Kochen', 'bb-btn', () => { if (!w.cook(m)) return false; this.host.haptic('bump'); this.host.toast(`${meal(m).name} ist fertig`, m); this.redraw(); }, 'cook', !ok(m)), ok(m) ? 'hot' : '')), left > 0 && el('p', 'bb-note', `${left} Rezepte fehlen noch. Manche verraten dir Freunde, auf andere bringt dich eine neue Zutat.`));
    });
  }
  private box() {
    let pick: string | null = null;
    this.open(() => {
      const w = this.w, bag = Object.fromEntries(Object.entries(w.s.bag).filter(([i]) => ITEMS[i].sell > 0)), sum = Object.entries(w.s.bin).reduce((n, [i, k]) => n + w.price(i) * k, 0), crops = Object.keys(bag).filter((i) => ['ernte', 'obst', 'hof', 'glas'].includes(ITEMS[i].kind));
      if (pick && !bag[pick]) pick = null; const p = pick;
      return this.sheet('Verkaufskiste', { money: true, foot: p ? [el('div', 'bb-item', el('div', '', thing(p, 1.8), el('div', 'bb-text', el('strong', '', ITEMS[p].name), el('small', '', `${nice(w.price(p))} Taler pro Stück`))), el('div', 'bb-btns', ...[1, 5].filter((n) => bag[p] > n).map((n) => this.btn(`${n} hinein`, 'bb-btn plain', () => { w.toBin(p, n); this.redraw(); }, 'drop')), this.btn([bag[p] > 1 ? `Alle ${bag[p]}` : 'Hinein damit', icon('taler', 0.7), nice(w.price(p) * bag[p])], 'bb-btn', () => { w.toBin(p, bag[p]); this.redraw(); }, 'drop')))] : undefined },
        el('p', 'bb-note', sum ? `Heute Nacht gibt es dafür ${nice(sum)} Taler. Antippen holt etwas zurück.` : 'Was hier liegt, wird nachts abgeholt und bezahlt.'),
        sum > 0 && el('div', 'bb-grid', ...Object.entries(w.s.bin).map(([i, n]) => this.tile(i, n, () => { w.fromBin(i); this.redraw(); }, { on: true }))),
        crops.length > 1 && this.btn('Ernte und alles vom Hof hinein', 'bb-btn leaf', () => { for (const i of crops) w.toBin(i, w.has(i)); this.redraw(); }, 'drop'),
        ...this.groups(bag, BAG_ORDER, (i, n) => this.tile(i, n, () => { pick = pick === i ? null : i; this.redraw(); }, { on: pick === i })));
    });
  }
  private machine(id: MachineId) {
    this.open(() => {
      const w = this.w, m = MACHINES[id], job = w.s.machines[id], wait = job ? Math.ceil((job.at - w.now()) / HOUR) : 0;
      return this.sheet(m.name, {}, job ? this.row(thing(job.out, 1.5), counted(job.out, job.n), wait > 0 ? `Noch ${wait} ${wait === 1 ? 'Stunde' : 'Stunden'}.` : 'Fertig!', this.btn('Nehmen', 'bb-btn leaf', () => { if (!w.unload(id)) return false; this.redraw(); }, 'buy', wait > 0), wait > 0 ? '' : 'hot') : el('p', 'bb-note', `Macht bis zu ${m.slots} Stück auf einmal, in ${m.hours} Stunden.`),
        ...Object.entries(m.takes).filter(([i]) => w.has(i)).map(([i, o]) => this.row(thing(i, 1.4), `${ITEMS[i].name} wird ${ITEMS[o].name}`, `${nice(w.price(i))} Taler werden ${nice(w.price(o))}. Du hast ${w.has(i)}.`, this.btn(`${Math.min(m.slots, w.has(i))} hinein`, 'bb-btn', () => { if (!w.load(id, i)) return false; this.redraw(); }, 'cook', !!job))), !job && !Object.keys(m.takes).some((i) => w.has(i)) && el('p', 'bb-note', `Bring ${Object.keys(m.takes).slice(0, 4).map((i) => ITEMS[i].name).join(', ')}${Object.keys(m.takes).length > 4 ? ' oder andere Früchte' : ''} vorbei.`));
    });
  }
  private barn(id: 'huehnerstall' | 'stall') {
    this.open(() => {
      const w = this.w, all = w.s.animals.filter((a) => animal(a.kind).home === id), out = w.herd.length > 0;
      return this.sheet(id === 'stall' ? 'Weidestall' : 'Hühnerstall', {}, el('p', 'bb-note', `${out ? 'Alle sind draußen auf der Weide.' : 'Alle sind drinnen, warm und trocken.'} Heu im Vorrat: ${w.has('heu')}. An Regentagen und im Winter frisst jedes Tier eins.`), ...all.map((a) => {
        const k = animal(a.kind), young = a.age < GROWN;
        return this.row(a.ready ? thing(k.gives, 1.4) : icon('pfote', 1.4), a.name, [`${k.name}${young ? ', noch klein' : ''}. ${a.love > 70 ? 'Liebt dich sehr.' : a.love > 35 ? 'Mag dich.' : 'Noch etwas schüchtern.'}`, bar(a.love / 100), el('div', 'bb-btns', this.btn('Anderer Name', 'bb-btn plain', () => { const n = k.names.filter((q) => !w.s.animals.some((b) => b.name === q)); if (!n.length) return false; a.name = n[Math.floor(Math.random() * n.length)]; this.redraw(); }))],
          this.btn(a.ready ? 'Holen' : a.petted ? 'Schnurrt' : 'Streicheln', 'bb-btn leaf', () => { w.cuddle(a.id); this.host.voice(a.kind, young); this.host.haptic('bump'); this.redraw(); }, null, !!a.petted && !a.ready), a.ready ? 'hot' : '');
      }), w.s.gear.glocke && all.length > 0 && this.btn([icon('glocke', 0.9), w.s.daily.glocke ? 'Heute schon geläutet' : 'Glocke läuten'], 'bb-btn wide', () => { if (!w.ring()) return false; this.host.sound('glocke'); this.host.haptic('cheer'); this.redraw(); }, null, !!w.s.daily.glocke), !all.length && el('p', 'bb-note', 'Noch wohnt hier niemand. Gerlinde im Dorf vermittelt Tiere.'));
    });
  }
  private tree() {
    this.open(() => {
      const w = this.w, n = w.wishes(), open = WISH_IDS.filter((i) => !w.wished(i));
      return this.sheet('Der Butterblumenbaum', {}, el('p', 'bb-note', n === 0 ? 'Ein Ast knarrt. Der Baum murmelt im Schlaf, was ihm fehlt.' : open.length ? `${n} von ${WISH_IDS.length} Ästen blühen.` : 'Alle sieben Äste blühen. Es riecht nach Honig.'),
        ...open.map((i) => { const x = wish(i), g = w.s.wishes[i]?.given ?? {}, can = Object.entries(x.needs).some(([k, c]) => (g[k] ?? 0) < c && w.stock(k) > 0);
          return el('div', `bb-row${can ? ' hot' : ''}`, el('div', 'bb-text', el('strong', '', x.name), el('small', '', `„${x.ask}“`), el('div', 'bb-needs', ...Object.entries(x.needs).map(([k, c]) => el('span', (g[k] ?? 0) >= c ? '' : 'miss', thing(k, 0.9), `${g[k] ?? 0}/${c} ${nameOf(k)}`)))), this.btn('Geben', 'bb-btn', () => { let m = 0; for (const k of Object.keys(x.needs)) m += w.contribute(i, k); if (!m) return false; this.host.haptic('bump'); if (w.fulfil(i)) { this.close(true); this.host.wished(i); } else this.redraw(); }, 'gift', !can)); }),
        ...WISH_IDS.filter((i) => w.wished(i)).map((i) => this.row(icon('butterblume', 1.4), wish(i).name, wish(i).done, null, 'done')));
    });
  }
  private board() {
    this.open(() => {
      const w = this.w, f = FEASTS[w.season], born = (n: number) => PERSON_IDS.find((p) => BIRTHDAY[p][0] === w.season && BIRTHDAY[p][1] === n && w.s.people[p].met), guests = PERSON_IDS.filter((p) => BIRTHDAY[p][0] === w.season && BIRTHDAY[p][1] >= w.date && w.s.people[p].met).sort((a, b) => BIRTHDAY[a][1] - BIRTHDAY[b][1]), first = w.s.day - w.date + 1;
      return this.sheet('Zettelbrett', {}, el('h3', '', `${SEASON_NAME[w.season]}, Jahr ${w.year}`), el('div', 'bb-days', ...Array.from({ length: SEASON_DAYS }, (_, i) => el('span', `${i + 1 === w.date ? 'now ' : ''}${i + 1 < w.date ? 'past ' : ''}${i + 1 === FEAST_DAY ? 'fest' : ''}`, i + 1, el('small', '', i + 1 === FEAST_DAY ? icon('stern', 0.8) : born(i + 1) ? face(born(i + 1)!) : null)))),
        this.row(icon('stern', 1.4), `${f.name} am ${FEAST_DAY}.`, f.text, null), ...guests.map((p) => this.row(face(p), `${person(p).name} hat ${BIRTHDAY[p][1] === w.date ? 'heute' : `am ${BIRTHDAY[p][1]}.`} Geburtstag`, 'Ein Geschenk zählt an diesem Tag dreifach.', null, BIRTHDAY[p][1] === w.date ? 'hot' : '')), this.row(icon(w.s.sky[1], 1.4), `Morgen: ${SKY_NAME[w.s.sky[1]]}`, first + SEASON_DAYS - 1 === w.s.day ? 'Und es beginnt eine neue Jahreszeit.' : w.s.sky[1] === 'regen' ? 'Da musst du nicht gießen.' : w.wished('sterne') ? 'Mehr weiß Eulalia in ihrem Turm.' : '', null),
        ...(w.feastOpen || !w.games().length ? [] : [el('h3', '', 'Festspiele üben'), ...w.games().map((k) => this.game(k))]), el('h3', '', 'Bitten der Nachbarn'), ...w.s.requests.map((r) => this.requestRow(r.who)), !w.s.requests.length && el('p', 'bb-note', 'Gerade hängt hier nichts. Schau morgen wieder vorbei.'));
    });
  }
  private feast() {
    const pick: string[] = [];
    this.open(() => {
      const w = this.w, f = FEASTS[w.season], bag = Object.fromEntries(Object.entries(w.s.bag).filter(([i]) => ALBUM.includes(ITEMS[i].kind)));
      if (!w.feastOpen) return this.sheet(f.name, {}, el('p', 'bb-note', w.hour < 10 ? 'Die Tafel wird gerade gedeckt. Ab 10 Uhr geht es los.' : 'Das Fest ist vorbei. Schön war’s.'));
      if (w.s.feasts[String(w.s.day)]) return this.sheet(f.name, {}, this.game(w.season), el('p', 'bb-note', 'Deine Sachen stehen auf der Tafel, und alle greifen zu. Misch dich unter die Leute!'));
      const slots = [0, 1, 2].map((k) => { const i = pick[k]; if (!i) { const e = el('div', 'bb-tile off', icon('frage', 1.3)); return e; } return this.tile(i, null, () => { pick.splice(k, 1); this.redraw(); }, { on: true }); }), kinds = new Set(pick.map((i) => ITEMS[i].kind)).size;
      return this.sheet(f.name, { foot: [this.btn(pick.length ? 'Auf die Tafel damit' : 'Such etwas aus', 'key', () => { const r = w.celebrate(pick); if (!r) return false; this.feastResult(r); }, null, !pick.length)] }, this.game(w.season), el('h3', '', 'Die Festtafel'), el('p', 'bb-note', f.text), el('div', 'bb-grid', ...slots), pick.length > 1 && el('p', 'bb-note', kinds === pick.length ? 'Schön bunt gemischt!' : 'Etwas mehr Abwechslung wäre noch besser.'), ...this.groups(bag, ALBUM, (i, n) => { const used = pick.filter((x) => x === i).length; return this.tile(i, n - used, () => { if (pick.length < 3 && used < n) { pick.push(i); this.redraw(); } }, { off: used >= n }); }), !Object.keys(bag).length && el('p', 'bb-note', 'Dein Rucksack ist leer. Bis 21 Uhr ist noch Zeit, etwas zu holen.'));
    });
  }
  /** One feast game with its button. */
  private game(kind: Season) {
    const g = PARTIES[kind], best = this.w.s.party[kind], rank = best === undefined ? 0 : g.goals.filter((n) => best >= n).length;
    return this.row(icon(g.icon, 1.6), g.name, best === undefined ? g.how : `${g.how} Rekord: ${best} ${g.what[best === 1 ? 0 : 1]}${rank ? `, ${['', 'Bronze', 'Silber', 'Gold'][rank]}` : ''}.`, this.btn('Spielen', 'bb-btn', () => { this.close(true); this.host.party(kind); }, 'open'), 'hot');
  }
  /** After the whistle. */
  partyOver(r: ReturnType<World['prize']>, again: () => void) {
    const g = PARTIES[r.kind], next = g.goals[r.rank]; this.host.sound(r.rank === 3 ? 'wish' : r.rank ? 'landed' : 'lost'); this.host.haptic('cheer');
    this.open(() => this.card('', el('div', 'bb-stars', ...[0, 1, 2].map((i) => { const s = icon(i < r.rank ? 'stern' : 'herz-leer', 2.5); s.style.setProperty('--d', String(i)); return s; })), el('h2', '', `${r.score} ${g.what[r.score === 1 ? 0 : 1]}`), el('p', '', r.record ? `Neuer Rekord! Vorher waren es ${r.best}.` : r.rank === 3 ? 'Gold! Das ganze Dorf jubelt dir zu.' : next ? `Für ${['Bronze', 'Silber', 'Gold'][r.rank]} brauchst du ${next}.` : ''), (r.money > 0 || Object.keys(r.gift).length > 0) && gifts(r.gift, r.money), this.go('Nochmal', () => { this.close(true); again(); }), this.go('Genug gespielt', () => this.close(true), 'key quiet')), null);
  }
  private feastResult(r: { rank: 1 | 2 | 3; gift: Record<string, number>; money: number }) {
    this.host.sound(r.rank === 3 ? 'wish' : 'landed'); this.host.haptic('cheer');
    this.open(() => this.card('', el('div', 'bb-stars', ...[0, 1, 2].map((i) => { const s = icon(i < r.rank ? 'stern' : 'herz-leer', 2.5); s.style.setProperty('--d', String(i)); return s; })), el('h2', '', { 1: 'Nett angerichtet', 2: 'Ein Festschmaus', 3: 'Das Beste seit Jahren!' }[r.rank]), el('p', '', { 1: 'Alle probieren, alle nicken, und Bruno nimmt zweimal.', 2: 'Es wird geklatscht. Ottilie pfeift auf zwei Pfoten.', 3: 'Das ganze Dorf steht auf und jubelt. Gerlinde hat etwas im Auge.' }[r.rank]), gifts(r.gift, r.money), el('p', 'bb-note', 'Alle Nachbarn mögen dich jetzt ein bisschen mehr.'), this.go('Mitfeiern', () => this.close(true))), null);
  }
}
