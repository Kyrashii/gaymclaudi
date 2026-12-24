import './ui.css';
import iconsUrl from '../art/icons.png?url';
import wanda from '../art/putzer-wanda.png?url';
import frieda from '../art/putzer-frieda.png?url';
import igor from '../art/putzer-igor.png?url';
import okta from '../art/putzer-okta.png?url';
import fritz from '../art/putzer-fritz.png?url';
import type { Atlas } from '@kit';
import type { Mode, Outcome, Progress, Trip } from '../progress';
import { BOSSES, BOSS_IDS } from '../sim/bosses';
import { FIGURES, FOES, GAUGE, SCENTS, SHELF, SHIPS, SHIP_IDS, WORLDS, WORLD_IDS, type BossId, type FoeId, type ScentId, type ShelfId, type ShipId, type WorldId } from '../sim/data';
import { PROPS } from '../sim/ground';
import { medalsOf } from '../sim/medals';
import { PIECES, STAGES, daySeed, stageOf, type StageDef } from '../sim/stages';
import { PERKS, type PerkId } from '../sim/perks';
import type { PropKind, World } from '../sim/world';
import { ICONS, type Icon } from './icons';

const PORTRAIT: Record<ShipId, string> = { wanda, frieda, igor, okta, fritz };
const MEDAL = ['', 'bronze', 'silber', 'gold'] as const;
const FIND: Record<PerkId, Icon> = { schwamm: 'schwamm', heiss: 'flamme', frost: 'flocke', kette: 'politur', seiten: 'dauer', flicken: 'zuber', sauger: 'magnet', mut: 'zitrone', glanz: 'nachglanz', rest: 'schaum', riese: 'blase', anker: 'herz' };
type Kid = Node | string | null | false | undefined;
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...kids.filter((k): k is Node | string => !!k));
  return e;
}
const icon = (name: Icon, size = 1) => { const i = el('i', 'sp-icon'); i.style.setProperty('--i', String(ICONS.indexOf(name))); i.style.setProperty('--z', String(size)); return i; };
const portrait = (id: ShipId, locked = false) => { const p = el('div', `sp-portrait${locked ? ' locked' : ''}`); p.style.setProperty('--img', `url(${PORTRAIT[id]})`); return p; };
export const num = (n: number) => Math.round(n).toLocaleString('de-DE');

export interface Actions {
  sound(kind: 'tap' | 'back' | 'nope' | 'buy' | 'count' | 'medal' | 'gold'): void;
  fly(o: { mode: Mode; stage?: string; hard?: boolean }): void;
  resume(): void;
  backdrop(w: WorldId): void;
  special(): void;
}

export class Ui {
  private screen: HTMLElement | null = null; private hudEl: HTMLElement | null = null;
  private bits: Record<string, HTMLElement> = {}; private shown: Record<string, string> = {};
  private toastEl = el('p', 'sp-toast'); private toastTimer = 0; private told = 0; private hints: number[] = []; private timers: number[] = [];

  constructor(private root: HTMLElement, private atlas: Atlas, private p: Progress, private act: Actions, private haptic: (k: 'tick' | 'bump') => void) {
    root.style.setProperty('--icons', `url(${iconsUrl})`); root.style.setProperty('--icon-count', String(ICONS.length));
    this.toastEl.setAttribute('role', 'status'); root.append(this.toastEl);
  }
  private show(e: HTMLElement | null) { this.timers.forEach(clearTimeout); this.timers = []; this.screen?.remove(); this.screen = e; if (e) this.root.append(e); }
  close() { this.show(null); }
  private button(label: string | Kid[], cls: string, run: () => void, sound: 'tap' | 'back' | null = 'tap') {
    const b = el('button', cls, ...(Array.isArray(label) ? label : [label]));
    b.type = 'button'; b.onclick = () => { if (sound) this.act.sound(sound); this.haptic('tick'); run(); };
    return b;
  }
  /** A foe from the atlas on a small canvas. */
  private picture(sheet: string, zoom = 2, most = 60) {
    const c = el('canvas'), a = this.atlas, { frame } = a.look(sheet, 'move', 0), f = a.json.frames, [x, y, w, h] = [f[frame * 6], f[frame * 6 + 1], f[frame * 6 + 2], f[frame * 6 + 3]], k = Math.min(zoom, most / Math.max(w, h));
    c.width = w; c.height = h; c.style.width = `${w * k}px`; c.style.height = `${h * k}px`;
    c.getContext('2d')!.drawImage(a.color, x, y, w, h, 0, 0, w, h);
    return c;
  }
  private panel(title: string, back: () => void, ...kids: Kid[]) {
    return el('section', 'sp-panel', el('header', '', this.button('Zurück', 'sp-back', back, 'back'), el('h2', '', title), el('span', 'sp-dust', icon('stern', 0.9), num(this.p.data.dust))), ...kids);
  }

  /* ------------------------------------------------------------ title */
  title(resume: Trip | null) {
    const { p } = this, d = p.data;
    let at = SHIP_IDS.indexOf(d.ship);
    const face = el('div', 'sp-face'), info = el('div', 'sp-info'), go = el('div', 'sp-go');
    const draw = () => {
      const id = SHIP_IDS[at], s = SHIPS[id], has = p.hasShip(id);
      face.replaceChildren(portrait(id, !has));
      info.replaceChildren(...[el('h3', '', has ? `${s.name}, ${s.animal}` : 'Noch nicht dabei'), el('p', 'sp-line', has ? s.line : `Kommt mit ${s.needs} Sternstücken (du hast ${p.pieces})`),
        has && el('div', 'sp-bars', ...(['Kraft', 'Breite', 'Tempo'] as const).map((n, i) => el('span', '', n, el('i', '', ...Array.from({ length: 5 }, (_, k) => el('b', k < s.bars[i] ? 'on' : '')))))),
        has && el('p', 'sp-tools', el('b', '', s.shot), el('br'), `${s.special}: ${s.specialText}`)].filter((x) => !!x));
      if (has && d.ship !== id) { d.ship = id; p.write(); }
      const next = p.next, first = !d.totals.flights;
      go.replaceChildren(
        ...(resume ? [this.button(['Weiterfliegen', el('small', '', this.tripName(resume))], 'key sp-main', () => this.act.resume())] : []),
        this.button(first ? 'Losputzen' : next ? [`Nächster Flug`, el('small', '', next.name)] : 'Himmelskarte', `key sp-main${resume ? ' quiet' : ''}`, () => (next ? this.act.fly({ mode: 'flug', stage: next.id }) : this.map())));
      (go.lastElementChild as HTMLButtonElement).disabled = !has;
    };
    const turn = (n: number) => { at = (at + n + SHIP_IDS.length) % SHIP_IDS.length; draw(); };
    let x0 = 0; face.onpointerdown = (e) => { x0 = e.clientX; }; face.onpointerup = (e) => { if (Math.abs(e.clientX - x0) > 30) turn(e.clientX < x0 ? 1 : -1); };
    const tab = (i: Icon, label: string, run: () => void, badge?: string) => this.button([icon(i, 1.2), label, badge ? el('em', '', badge) : null], 'sp-tab', run);
    const less = el('button', 'sp-turn', '‹'), more = el('button', 'sp-turn', '›'); less.ariaLabel = 'Voriger Putzer'; more.ariaLabel = 'Nächster Putzer'; less.onclick = () => { this.act.sound('tap'); turn(-1); }; more.onclick = () => { this.act.sound('tap'); turn(1); };
    draw();
    const back = el('a', 'sp-back', 'Alle Spiele'); back.href = '/';
    const scent = d.scents.length > 1 ? this.button([icon(d.scent), SCENTS[d.scent].name], 'sp-chip', () => this.scents()) : null;
    this.show(el('section', 'sp-title', el('header', '', back, el('span', 'sp-dust', icon('stueck', 0.9), `${p.pieces}/${PIECES}`, icon('stern', 0.9), num(d.dust))), el('h1', 'sp-logo', 'Sternputzer'),
      el('div', 'sp-pick', less, face, more, scent), info,
      el('footer', '', go, el('nav', '', tab('stueck', 'Karte', () => this.map()), tab('tag', 'Extraflüge', () => this.extras(), d.day.seed === daySeed() ? undefined : 'neu'), tab('schrank', 'Schrank', () => this.shelf(), (Object.keys(SHELF) as ShelfId[]).some((k) => { const c = p.cost(k); return c !== null && c <= d.dust; }) ? '!' : undefined), tab('buch', 'Fundbuch', () => this.book())))));
  }
  tripName(t: Trip) { return t.mode === 'flug' ? `${stageOf(t.stage).name}${t.hard ? ', blitzend' : ''}` : t.mode === 'tag' ? 'Tagesflug' : t.mode === 'parade' ? 'Bossparade' : 'Dauerputz'; }
  private home = () => this.onHome();
  onHome: () => void = () => {};

  /* ------------------------------------------------------------ map */
  map(world: WorldId = this.p.data.world, pick?: string) {
    const { p } = this, i = WORLD_IDS.indexOf(world), def = WORLDS[world], open = p.hasWorld(world), list = STAGES.filter((s) => s.world === world);
    p.data.world = world; this.act.backdrop(world);
    let sel = list.find((s) => s.id === pick) ?? list.find((s) => p.open(s) && !p.log(s.id).done) ?? list[0], hard = false;
    const rows = el('div', 'sp-stages'), foot = el('div', 'sp-foot');
    const draw = () => {
      rows.replaceChildren(...list.map((s, n) => {
        const l = p.log(s.id), can = p.open(s), m = p.medal(s.id);
        return this.button([el('b', '', s.boss ? 'Boss' : String(n + 1)), el('span', 'sp-name', can ? s.name : '???', el('small', '', ...this.dots(s, l.pieces))), m ? icon(MEDAL[m] as Icon) : can ? null : icon('schloss', 0.8)], `sp-stage${sel === s ? ' on' : ''}${s.boss ? ' boss' : ''}`, () => { if (!can) return; sel = s; draw(); });
      }));
      [...rows.children].forEach((b, n) => ((b as HTMLButtonElement).disabled = !p.open(list[n])));
      const l = p.log(sel.id), goals = medalsOf(sel.id, hard && l.done), best = hard ? l.hard : l.best;
      if (!l.done) hard = false;
      foot.replaceChildren(el('div', 'sp-goals', ...goals.map((g, n) => el('span', best >= g ? 'got' : '', icon(MEDAL[n + 1] as Icon, 0.8), num(g))), el('span', 'best', best ? `Bestwert ${num(best)}` : 'Noch nicht geflogen')),
        el('div', 'sp-launch', this.button([el('i', 'sp-check', hard ? '✓' : ''), el('span', '', 'Blitzend', el('small', '', l.done ? 'Doppelter Dreck' : 'Erst einmal putzen'))], `sp-toggle${hard ? ' on' : ''}`, () => { hard = !hard; draw(); }), this.button('Losfliegen', 'key', () => this.act.fly({ mode: 'flug', stage: sel.id, hard }))));
      (foot.querySelector('.sp-toggle') as HTMLButtonElement).disabled = !l.done;
    };
    const go = (n: number) => this.map(WORLD_IDS[(i + n + WORLD_IDS.length) % WORLD_IDS.length]);
    const left = this.button('‹', 'sp-turn', () => go(-1)), right = this.button('›', 'sp-turn', () => go(1)); left.ariaLabel = 'Vorige Gegend'; right.ariaLabel = 'Nächste Gegend';
    const got = p.piecesOf(world), all = list.reduce((n, s) => n + s.pieces, 0), sky = this.figure(world);
    let x0 = 0; sky.onpointerdown = (e) => { x0 = e.clientX; }; sky.onpointerup = (e) => { if (Math.abs(e.clientX - x0) > 40) go(e.clientX < x0 ? 1 : -1); };
    const e = this.panel('Himmelskarte', this.home, el('div', 'sp-world', left, el('div', '', el('h3', '', open ? def.name : 'Noch zu dreckig'), el('p', 'sp-line', open ? def.line : 'Putz erst den Boss davor blank')), right), el('div', 'sp-sky', sky, el('p', '', got === all ? `Sternbild fertig: ${def.figure}` : `${got} von ${all} Sternstücken`)));
    if (open) { draw(); e.append(rows, foot); }
    this.show(e);
  }
  private dots(s: StageDef, mask: number) { return Array.from({ length: s.pieces }, (_, k) => el('i', `sp-dot${mask & (1 << k) ? ' on' : ''}`)); }
  /** The star picture of a world; found pieces shine. */
  private figure(world: WorldId) {
    const c = el('canvas', 'sp-figure'), g = c.getContext('2d')!, f = FIGURES[world], lit: boolean[] = [];
    c.width = 132; c.height = 92;
    for (const s of STAGES.filter((x) => x.world === world)) { const mask = this.p.log(s.id).pieces; for (let k = 0; k < s.pieces; k++) lit.push(!!(mask & (1 << k))); }
    const at = (n: number) => [16 + f.points[n][0], 6 + f.points[n][1]];
    for (const [a, b] of f.lines) {
      const [x0, y0] = at(a), [x1, y1] = at(b), n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)), on = lit[a] && lit[b];
      g.fillStyle = on ? '#7fe3e0' : '#ffffff'; g.globalAlpha = on ? 0.95 : 0.22;
      for (let k = 3; k < n - 2; k++) if (on || k % 4 < 2) g.fillRect(Math.round(x0 + ((x1 - x0) * k) / n), Math.round(y0 + ((y1 - y0) * k) / n), 1, 1);
    }
    f.points.forEach((_, n) => { const [x, y] = at(n); g.globalAlpha = lit[n] ? 1 : 0.4; g.fillStyle = lit[n] ? '#ffd84a' : '#cfd6ff'; g.fillRect(x - 1, y - 1, 3, 3); if (lit[n]) { g.fillRect(x - 3, y, 7, 1); g.fillRect(x, y - 3, 1, 7); g.fillStyle = '#ffffff'; g.fillRect(x, y, 1, 1); } });
    return c;
  }

  /* ------------------------------------------------------------ extra flights */
  private extras() {
    const { p } = this, d = p.data, row = (m: Mode, i: Icon, name: string, text: string, best: string, how: string) => {
      const on = p.extra(m), b = this.button([icon(on ? i : 'schloss', 1.7), el('span', 'sp-text', el('strong', '', name), el('small', '', on ? text : how), on && best ? el('em', '', best) : null)], 'sp-row', () => this.act.fly({ mode: m })); b.disabled = !on; return b;
    };
    this.show(this.panel('Extraflüge', this.home, el('div', 'sp-list',
      row('tag', 'tag', 'Tagesflug', 'Jeden Tag ein neuer Mix mit Boss am Ende. Für alle gleich, ganz ohne Schrank.', p.today ? `Heute ${num(p.today)}` : 'Heute noch nicht geflogen', ''),
      row('dauer', 'dauer', 'Dauerputz', 'Immer weiter, immer dichter. Alle drei Abschnitte suchst du dir ein Fundstück aus.', d.dauer ? `Bestwert ${num(d.dauer)}, Abschnitt ${d.dauerSection}` : '', 'Putz Mama Wollmaus blank'),
      row('parade', 'parade', 'Bossparade', 'Alle sechs Bosse hintereinander.', d.parade ? `Bestwert ${num(d.parade)}` : '', 'Putz die Dosenkrabbe blank'))));
  }

  /* ------------------------------------------------------------ cupboard */
  private shelf() {
    const { p } = this, list = el('div', 'sp-list');
    const e = this.panel('Putzschrank', this.home, list, this.button([icon(p.data.scent), 'Düfte'], 'key quiet', () => this.scents()));
    const draw = () => {
      e.querySelector('.sp-dust')!.lastChild!.textContent = num(p.data.dust);
      list.replaceChildren(...(Object.keys(SHELF) as ShelfId[]).map((id) => {
        const s = SHELF[id], have = p.data.shelf[id], cost = p.cost(id), can = cost !== null && cost <= p.data.dust;
        const b = this.button([icon(id, 1.7), el('span', 'sp-text', el('strong', '', s.name), el('small', '', s.text), el('span', 'sp-pips', ...s.cost.map((_, i) => el('i', i < have ? 'on' : '')))), el('em', '', cost === null ? 'Voll' : num(cost))], `sp-row${can ? ' can' : ''}`, () => { if (p.buy(id)) { this.act.sound('buy'); draw(); } else { this.act.sound('nope'); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); } }, null);
        return b;
      }));
    };
    draw(); this.show(e);
  }
  private scents() {
    const { p } = this, d = p.data;
    this.show(this.panel('Düfte', this.home, el('p', 'sp-line', 'Ein Duft ändert eine Regel. Du trägst immer nur einen.'), el('div', 'sp-list', ...(Object.keys(SCENTS) as ScentId[]).map((id) => {
      const s = SCENTS[id], has = d.scents.includes(id), b = this.button([icon(has ? id : 'schloss', 1.7), el('span', 'sp-text', el('strong', '', has ? s.name : '???'), el('small', '', has ? s.text : s.how))], `sp-row${d.scent === id ? ' on' : ''}`, () => { d.scent = id; p.write(); this.scents(); });
      b.disabled = !has; return b;
    }))));
  }

  /* ------------------------------------------------------------ book */
  private book() {
    const { p } = this, d = p.data, t = d.totals, note = el('p', 'sp-note', 'Tipp jemanden an.');
    const cell = (id: string, name: string, text: string) => { const n = d.met[id] ?? 0, b = this.button([this.picture(id, 2, id in BOSSES ? 74 : 52), el('small', '', n ? name : '???'), el('em', '', n ? num(n) : '')], `sp-cell${n ? '' : ' unknown'}`, () => { note.textContent = n ? text : 'Den hast du noch nicht geputzt.'; }); return b; };
    const foes = Object.keys(FOES) as FoeId[];
    const rule = (i: Icon, name: string, text: string) => el('div', 'sp-row', icon(i, 1.4), el('span', 'sp-text', el('strong', '', name), el('small', '', text)));
    this.show(this.panel('Fundbuch', this.home, el('div', 'sp-list sp-book',
      el('h3', '', 'So gibt es Punkte'),
      rule('nachglanz', 'Glanz', 'Alle Punkte mal Glanz, bis zu 9,9. Er wächst mit Sternen und knappen Manövern. Ein Treffer oder ein Daumen in der Luft kostet Glanz.'),
      rule('schaum', 'Schaum', 'Füllt sich, wenn Dreck knapp vorbeifliegt. Schaum macht aus jedem Klecks einen Stern. Am besten also mitten im dicksten Hagel.'),
      rule('stern', 'Goldene Linie', 'Flieg ganz nach oben, dann kommen alle Sterne von allein.'),
      rule('stueck', 'Sternstücke', 'Goldene Gegner tragen sie. Bosse geben eines für jede Runde ohne Treffer.'),
      rule('politur', 'Blitzblank', 'Wisch eine ganze Gruppe weg, bevor jemand entkommt.'),
      el('h3', '', 'Bosse'), el('div', 'sp-grid wide', ...BOSS_IDS.map((id: BossId) => cell(id, BOSSES[id].name, `${BOSSES[id].title}. „${BOSSES[id].bye}“`))),
      el('h3', '', 'Dreckspatzen'), el('div', 'sp-grid', ...foes.map((id) => cell(id, FOES[id].name, `${FOES[id].name}: ${num(FOES[id].points)} Punkte, schon ${num(d.met[id] ?? 0)} Mal geputzt.`))),
      el('h3', '', 'Was so herumtreibt'), ...(Object.keys(PROPS) as PropKind[]).filter((id) => d.seen.includes(id)).map((id) => el('div', 'sp-row', id === 'pfuetze' ? icon('keiner', 1.4) : id === 'sog' ? icon('dauer', 1.4) : this.picture(`g-${id}`, 1.4, 40), el('span', 'sp-text', el('strong', '', PROPS[id].name), el('small', '', PROPS[id].text)))), d.seen.length ? null : el('p', 'sp-line', 'Noch nichts gesehen.'),
      el('h3', '', 'Zahlen'), el('p', 'sp-numbers', `${num(t.flights)} Flüge, ${num(t.time / 60)} Minuten in der Luft, ${num(t.foes)} Gegner geputzt, ${num(t.stars)} Sterne gefangen, ${num(t.graze)} Mal knapp vorbei, größter Schaum: ${num(t.swapped)} Kleckse.`)), note));
  }

  /* ------------------------------------------------------------ in flight */
  hud(on: boolean, w?: World) {
    this.hints.forEach(clearTimeout); this.hints = []; this.told = 0;
    this.hudEl?.remove(); this.hudEl = null; this.shown = {}; this.root.querySelector('.sp-intro')?.remove();
    if (!on || !w) return;
    const b = (this.bits = { score: el('strong', 'sp-score'), shine: el('span', 'sp-shine'), hp: el('span', 'sp-hp'), pieces: el('span', 'sp-found'), bossbar: el('i'), bossname: el('span'), bosstime: el('em'), boss: el('div', 'sp-boss'), special: el('button', 'sp-special'), rest: el('p', 'sp-rest', 'Zeit läuft zäh. Daumen drauf!') });
    b.boss.append(el('p', '', b.bossname, b.bosstime), el('div', '', b.bossbar)); b.boss.hidden = true; b.rest.hidden = true;
    const s = b.special as HTMLButtonElement; s.type = 'button'; s.ariaLabel = SHIPS[w.setup.ship].special; s.append(icon('schaum', 1.35), el('b'));
    s.onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); this.act.special(); };
    s.hidden = w.setup.scent === 'kernseife';
    this.hudEl = el('div', 'sp-hud', el('div', 'sp-top', b.hp, b.score, b.shine), el('div', 'sp-second', b.pieces, b.boss), s, b.rest);
    this.root.prepend(this.hudEl);
  }
  private set(key: string, v: string, f: (v: string) => void) { if (this.shown[key] !== v) { this.shown[key] = v; f(v); } }
  tick(w: World, resting: boolean) {
    const b = this.bits; if (!this.hudEl) return;
    this.set('score', num(w.score), (v) => (b.score.textContent = v));
    this.set('shine', w.shine.toFixed(1).replace('.', ','), (v) => { b.shine.textContent = `×${v}`; b.shine.style.setProperty('--w', `${(w.shine - 1) / 8.9}`); });
    this.set('hp', `${w.hp}/${w.maxHp}`, () => { const old = b.hp.childElementCount; b.hp.replaceChildren(...Array.from({ length: w.maxHp }, (_, i) => { const h = icon('herz', 0.75); if (i >= w.hp) h.classList.add('gone'); return h; })); if (old) b.hp.animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], 260); });
    this.set('pieces', w.gold.join(), () => b.pieces.replaceChildren(...w.gold.map(() => icon('stueck', 0.75))));
    this.set('special', `${Math.floor(w.gauge / 4)}`, () => { const n = w.special; b.special.style.setProperty('--fill', `${n >= 2 ? 100 : w.gauge % GAUGE}%`); b.special.classList.toggle('full', n > 0); b.special.lastElementChild!.textContent = n > 1 ? '2' : ''; });
    const boss = w.boss, s = boss?.boss;
    this.set('boss', s ? `${s.id}${s.phase}` : '', (v) => { b.boss.hidden = !v; if (s) b.bossname.textContent = BOSSES[s.id].phases[s.phase].name; b.boss.style.setProperty('--left', String(s ? s.phases - s.phase - 1 : 0)); });
    if (boss && s) { this.set('bossbar', (s.rest > 0 ? 1 : boss.hp / boss.max).toFixed(3), (v) => (b.bossbar.style.transform = `scaleX(${v})`)); this.set('bosstime', String(Math.ceil(BOSSES[s.id].phases[s.phase].time - s.time)), (v) => { b.bosstime.textContent = v; b.bosstime.classList.toggle('late', Number(v) < 10); }); }
    this.set('rest', resting ? '1' : '', (v) => (b.rest.hidden = !v));
  }
  bossIntro(id: BossId) {
    const d = BOSSES[id], e = el('div', 'sp-intro', el('h2', '', d.name), el('p', '', d.title), el('q', '', d.hello));
    this.root.append(e); setTimeout(() => e.classList.add('off'), 2200); setTimeout(() => e.remove(), 2600);
  }
  bye(id: BossId) { this.toast(`„${BOSSES[id].bye}“`, 4); }
  toast(s: string, seconds = 2.2) { this.toastEl.textContent = s; this.toastEl.classList.add('on'); clearTimeout(this.toastTimer); this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove('on'), seconds * 1000); }

  /** Hints wait for each other, so none is wiped away half read. */
  tell(s: string) {
    const now = performance.now(), at = Math.max(now, this.told); this.told = at + 3800;
    this.hints.push(window.setTimeout(() => this.toast(s, 3.6), at - now));
  }

  /* ------------------------------------------------------------ finds of an endless flight */
  choose(w: World, pick: (id: PerkId) => void) {
    const have = Object.entries(w.perks) as [PerkId, number][], list = (w.choice ?? []).map((id) => {
      const p = PERKS[id], n = w.perk(id);
      return this.button([icon(FIND[id], 1.7), el('span', 'sp-text', el('strong', '', p.name), el('small', '', p.text), p.most > 1 && el('span', 'sp-pips', ...Array.from({ length: p.most }, (_, i) => el('i', i < n ? 'on' : i === n ? 'next' : ''))))], 'sp-row', () => pick(id), null);
    });
    this.hints.forEach(clearTimeout); this.told = 0; this.toastEl.classList.remove('on');
    // The thumb may just be tapping for foam.
    list.forEach((b) => (b.disabled = true));
    this.show(el('section', 'sp-card-wrap sp-choose', el('div', '', el('h2', '', 'Such dir etwas aus'), el('p', 'sp-line', `Abschnitt ${w.section + 2} wartet`), ...list, have.length ? el('p', 'sp-have', ...have.map(([id, n]) => el('span', '', icon(FIND[id], 0.8), n > 1 ? String(n) : ''))) : null)));
    this.timers.push(window.setTimeout(() => list.forEach((b) => (b.disabled = false)), 450));
  }

  /* ------------------------------------------------------------ after the flight */
  lost(w: World, o: { canRetry: boolean; retry(): void; again(): void; leave(): void }) {
    const n = w.section + 1, all = w.stage.sections.length;
    this.show(el('section', 'sp-card-wrap', el('div', 'sp-card', el('h2', '', 'Kopfüber im Schaum!'), portrait(w.setup.ship), el('p', '', w.stage.more ? `Abschnitt ${n} erreicht` : `Du warst in Abschnitt ${n} von ${all}`), el('p', 'sp-big', num(w.score)),
      o.canRetry && this.button(['Hier weiterputzen', el('small', '', 'Punkte zählen dann nicht für Medaillen')], 'key sp-main', o.retry), this.button('Von vorn', `key${o.canRetry ? ' quiet' : ''}`, o.again), this.button('Aufhören', 'sp-text-key', o.leave, 'back'))));
  }
  over(w: World, t: Trip, r: Outcome, o: { again(): void; next: StageDef | null; go(s: StageDef): void; leave(): void }) {
    const won = w.phase === 'won', flug = t.mode === 'flug', big = el('p', 'sp-big', '0'), medal = el('div', 'sp-medal'), goals = flug ? medalsOf(t.stage, t.hard) : null, news = el('ul', 'sp-news', ...r.news.map((n) => el('li', '', n)));
    const line = (a: string, v: string) => el('span', '', a, el('b', '', v));
    const keys = [o.next && this.button(['Nächster Flug', el('small', '', o.next.name)], 'key sp-main', () => o.go(o.next!)), this.button('Nochmal', `key${o.next ? ' quiet' : ''}`, o.again), this.button(flug ? 'Zur Karte' : 'Fertig', 'sp-text-key', o.leave, 'back')];
    this.show(el('section', 'sp-card-wrap', el('div', 'sp-card', el('h2', '', won ? 'Blitzblank!' : 'Schön geputzt!'), el('p', '', this.tripName(t)), medal, big,
      el('p', 'sp-best', t.patched ? 'Mit Neustart unterwegs, daher ohne Medaille' : r.record ? 'Neuer Bestwert!' : r.best ? `Bestwert ${num(r.best)}` : ''),
      goals && !t.patched && r.medal < 3 ? el('p', 'sp-aim', icon(MEDAL[r.medal + 1] as Icon, 0.7), `noch ${num(goals[r.medal] - w.score)}`) : null,
      el('div', 'sp-stats', line('Sterne', num(w.dust)), line('Bester Glanz', `×${w.topShine.toFixed(1).replace('.', ',')}`), line('Knapp vorbei', num(w.graze)), line('Treffer', num(w.hits))),
      flug ? el('div', 'sp-pieces', ...Array.from({ length: stageOf(t.stage).pieces }, (_, k) => { const i = icon('stueck', 1.2); if (!r.pieces.includes(k)) i.classList.add('gone'); else if (r.fresh.includes(k)) i.classList.add('fresh'); return i; })) : null,
      r.news.length ? news : null, ...keys)));
    // The score counts up, then the medal lands.
    for (let i = 1; i <= 20; i++) this.timers.push(window.setTimeout(() => { big.textContent = num((w.score * i) / 20); this.act.sound('count'); if (i === 20) { if (r.medal) { medal.append(icon(MEDAL[r.medal] as Icon, 2.6)); this.act.sound('medal'); this.haptic('bump'); } if (r.fresh.length) this.act.sound('gold'); } }, 250 + i * 32));
  }
}
