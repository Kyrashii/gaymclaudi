import './ui.css';
import type { Atlas } from '@kit';
import type { Progress, Result } from '../progress';
import { ARMORS, BOONS, INFO, TWISTS, SCORE_GOALS, TABLE_ORDER, UPS, crests, type ArmorId, type BoonId, type Mission, type UpId } from '../sim/data';
import type { TableId } from '../sim/table';
import type { Snapshot, World } from '../sim/world';

const PICTURES = import.meta.glob<string>('../art/*-*.png', { eager: true, query: '?url', import: 'default' });
type Kid = Node | string | null | false | undefined;
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...kids.filter((k): k is Node | string => !!k));
  return e;
}
export const num = (n: number) => Math.round(n).toLocaleString('de-DE');
/** A strip of six frames that plays forever. */
const figure = (name: string, cls = '') => { const p = el('div', `kr-figure ${cls}`); p.style.backgroundImage = `url(${PICTURES[`../art/${name}.png`]})`; return p; };

export interface Actions {
  sound(kind: 'tap' | 'back' | 'nope' | 'buy' | 'count' | 'crest'): void;
  start(t: TableId, hard: boolean): void;
  resume(): void;
  backdrop(t: TableId): void;
  choose(o: Mission | 'boss'): void;
  pick(b: BoonId): void;
  daily(): void;
}

export class Ui {
  private screen: HTMLElement | null = null; private hudEl: HTMLElement | null = null;
  private bits: Record<string, HTMLElement> = {}; private shown: Record<string, string> = {};
  private say_ = el('p', 'kr-say'); private lines: { text: string; big: boolean; time: number }[] = []; private sayLeft = 0;
  onHome: () => void = () => {};

  constructor(private root: HTMLElement, private atlas: Atlas, private p: Progress, private act: Actions, private haptic: (k: 'tick' | 'bump') => void) { this.say_.setAttribute('role', 'status'); root.append(this.say_); }

  private show(e: HTMLElement | null) { this.screen?.remove(); this.screen = e; if (e) this.root.append(e); }
  close() { this.show(null); }
  get busy() { return !!this.screen; }
  private button(label: string | Kid[], cls: string, run: () => void, sound: 'tap' | 'back' | null = 'tap') {
    const b = el('button', cls, ...(Array.isArray(label) ? label : [label]));
    b.type = 'button'; b.onclick = () => { if (sound) this.act.sound(sound); this.haptic('tick'); run(); };
    return b;
  }
  /** Something from the atlas on a small canvas. */
  private picture(sheet: string, zoom = 2, clip = 'idle') {
    const c = el('canvas', 'kr-pic'), a = this.atlas, { frame } = a.look(sheet, clip, 0, Math.PI / 2), f = a.json.frames, [x, y, w, h] = [0, 1, 2, 3].map((k) => f[frame * 6 + k]);
    c.width = w; c.height = h; c.style.width = `${w * zoom}px`; c.style.height = `${h * zoom}px`;
    c.getContext('2d')!.drawImage(a.color, x, y, w, h, 0, 0, w, h);
    return c;
  }
  private icon(name: string, zoom = 1) { return this.picture(`ikone-${name}`, zoom); }
  private purse() { return el('span', 'kr-purse', this.picture('muenze', 1.6), num(this.p.data.coins)); }
  private panel(title: string, back: () => void, ...kids: Kid[]) { return el('section', 'kr-panel', el('header', '', this.button('Zurück', 'kr-back', back, 'back'), el('h2', '', title), this.purse()), ...kids); }

  /* ------------------------------------------------ title */
  title(run: Snapshot | null) {
    const { p } = this, back = el('a', 'kr-back', 'Alle Spiele'), first = !p.crests && !Object.keys(p.data.tables).length; back.href = '/';
    const crowns = el('div', 'kr-crowns', ...TABLE_ORDER.filter((t) => t !== 'himmel' || p.open(t)).map((t) => { const i = this.icon('krone', 1.4); if (!p.log(t).beaten) i.classList.add('dim'); return i; }));
    const tab = (icon: string, label: string, run2: () => void, badge = false) => this.button([this.icon(icon, 1.6), label, badge && el('em', '', '!')], 'kr-tab', run2);
    this.show(el('section', 'kr-title', el('header', '', back, this.purse()), el('h1', 'kr-logo', 'Kugelritter'), crowns, figure(`rollo-${p.data.armor}`, 'rollo'),
      el('p', 'kr-line', p.crowns === 6 ? 'Hoch lebe Ritter Rollo, Hüter der Krone!' : p.crowns === 5 ? 'Die Krone war kaum ganz, da hat eine Elster sie geklaut!' : first ? 'Fünf Bosse haben die Krone geklaut. Ritter Rollo rollt los!' : `${p.crowns} von 5 Kronenstücken zurückgeholt`),
      el('footer', '', run && this.button(['Weiterrollen', el('small', '', `${INFO[run.setup.table].name}, ${num(run.score)} Punkte`)], 'key', () => this.act.resume()),
        this.button(first ? 'Losrollen' : 'Tisch wählen', `key${run ? ' quiet' : ''}`, () => (first ? this.act.start('wald', false) : this.tables())),
        el('nav', '', tab('tag', 'Tagesrolle', () => this.daily(), !first && !p.today().won), tab('rempler', 'Schmiede', () => this.smithy(), p.shopping), tab('wappen', 'Wappen', () => this.book()), tab('sanduhr', 'Anleitung', () => this.help())))));
  }

  /* ------------------------------------------------ tables */
  tables(t: TableId = this.p.data.table) {
    const { p } = this, i = TABLE_ORDER.indexOf(t), info = INFO[t], open = p.open(t), log = p.log(t); let hard = false;
    this.act.backdrop(t);
    const go = (n: number) => this.tables(TABLE_ORDER[(i + n + TABLE_ORDER.length) % TABLE_ORDER.length]), left = this.button('‹', 'kr-turn', () => go(-1)), right = this.button('›', 'kr-turn', () => go(1)); left.ariaLabel = 'Voriger Tisch'; right.ariaLabel = 'Nächster Tisch';
    const stage = el('div', 'kr-stage', left, open ? figure(`boss-${info.boss}`, 'big') : el('div', 'kr-shut', this.icon('schloss', 3)), right);
    let x0 = 0; stage.onpointerdown = (e) => { x0 = e.clientX; }; stage.onpointerup = (e) => { if (Math.abs(e.clientX - x0) > 40) go(e.clientX < x0 ? 1 : -1); };
    const kids: Kid[] = [stage, el('div', 'kr-about', el('h3', '', info.name), el('p', 'kr-line', open ? info.line : `Besiege erst ${INFO[TABLE_ORDER[i - 1]].bossName}.`))];
    if (open) {
      const night = this.button([el('i', 'kr-check'), el('span', '', 'Bei Nacht', el('small', '', log.beaten ? 'Härter, 50 % mehr Punkte' : `Erst ${info.bossName} besiegen`))], 'kr-toggle', () => { hard = !hard; night.classList.toggle('on', hard); night.firstElementChild!.textContent = hard ? '✓' : ''; });
      night.disabled = !log.beaten;
      kids.push(el('div', 'kr-row-crests', ...crests(t).map((c) => { const w = this.icon('wappen', 1.3); w.title = c.name; if (!log.crests.includes(c.id)) w.classList.add('dim'); return w; })),
        el('p', 'kr-facts', el('span', '', `Aufträge ${log.done.length}/6`), el('span', '', log.best ? `Bestwert ${num(log.best)}` : 'Noch nicht gespielt')), el('div', 'kr-launch', night, this.button('Losrollen', 'key', () => this.act.start(t, hard))));
    }
    this.show(this.panel('Tische', this.onHome, ...kids));
  }

  /* ------------------------------------------------ the roll of the day */
  private daily() {
    const { p } = this, t = p.today(), info = INFO[t.table];
    this.act.backdrop(t.table);
    this.show(this.panel('Tagesrolle', this.onHome, el('div', 'kr-stage', el('span'), figure(`gast-${info.host}`, 'big'), el('span')),
      el('div', 'kr-about', el('h3', '', info.name), el('p', 'kr-line', t.won ? 'Heute geschafft! Morgen gibt es neue Regeln.' : 'Jeden Tag ein anderer Tisch mit anderen Regeln.')),
      el('div', 'kr-rules', ...t.twists.map((w) => el('div', 'kr-item', el('span', 'kr-hole', this.icon(TWISTS[w].icon, 1.7)), el('span', 'kr-text', el('strong', '', TWISTS[w].name), el('small', '', TWISTS[w].text))))),
      el('p', 'kr-facts', el('span', '', `Ziel ${num(t.goal)}`), el('span', '', t.best ? `Heute ${num(t.best)}` : `${60 + 10 * Math.min(7, t.streak + 1)} Münzen`), t.streak > 0 && el('span', '', t.streak === 1 ? '1 Tag in Folge' : `${t.streak} Tage in Folge`)),
      el('div', 'kr-launch one', this.button(t.best ? 'Nochmal rollen' : 'Losrollen', 'key', () => this.act.daily()))));
  }

  /* ------------------------------------------------ smithy */
  private smithy() {
    const { p } = this, d = p.data, list = el('div', 'kr-list'), e = this.panel('Schmiede', () => this.onHome(), list);
    const refuse = (b: HTMLElement) => { this.act.sound('nope'); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); };
    const draw = () => {
      e.querySelector('.kr-purse')!.replaceWith(this.purse());
      list.replaceChildren(el('h3', '', 'Rüstungen'), ...(Object.keys(ARMORS) as ArmorId[]).map((id) => {
        const a = ARMORS[id], has = d.owned.includes(id), known = has || p.crests >= a.crests, on = d.armor === id, can = !has && known && a.cost <= d.coins;
        const b = this.button([known ? figure(`rollo-${id}`, 'small') : el('span', 'kr-hole', this.icon('schloss', 1.8)), el('span', 'kr-text', el('strong', '', known ? a.name : '???'), el('small', '', known ? a.text : `Ab ${a.crests} Wappen, du hast ${p.crests}`)), el('em', '', on ? 'An' : has ? '' : known ? num(a.cost) : '')], `kr-item${on ? ' on' : can ? ' can' : ''}`,
          () => { if (on) return this.act.sound('tap'); if (p.wear(id)) { this.act.sound(has ? 'tap' : 'buy'); draw(); } else refuse(b); }, null);
        return b;
      }), el('h3', '', 'Ausrüstung'), ...(Object.keys(UPS) as UpId[]).map((id) => {
        const u = UPS[id], have = d.ups[id] ?? 0, cost = p.cost(id), can = cost !== null && cost <= d.coins;
        const b = this.button([el('span', 'kr-hole', this.icon(u.icon, 1.9)), el('span', 'kr-text', el('strong', '', u.name), el('small', '', u.text), el('span', 'kr-pips', ...u.costs.map((_, k) => el('i', k < have ? 'on' : '')))), el('em', '', cost === null ? 'Fertig' : num(cost))], `kr-item${can ? ' can' : ''}`, () => { if (p.buyUp(id)) { this.act.sound('buy'); draw(); } else refuse(b); }, null);
        return b;
      }));
    };
    draw(); this.show(e);
  }

  /* ------------------------------------------------ crests and help */
  private book() {
    const { p } = this;
    this.show(this.panel('Wappen', () => this.onHome(), el('p', 'kr-line', `${p.crests} von ${TABLE_ORDER.length * 8} Wappen. Neue Rüstungen gibt es in der Schmiede.`), el('div', 'kr-list', ...TABLE_ORDER.flatMap((t) => {
      const log = p.log(t), open = p.open(t);
      return [el('h3', '', open ? INFO[t].name : '???'), ...(open ? crests(t).map((c) => { const got = log.crests.includes(c.id), w = this.icon('wappen', 1.7); if (!got) w.classList.add('dim'); return el('div', `kr-item${got ? ' got' : ''}`, el('span', 'kr-hole', w), el('span', 'kr-text', el('strong', '', c.name), el('small', '', c.text))); }) : [])];
    }))));
  }
  private help() {
    const { p } = this, rule = (pic: Node, name: string, text: string) => el('div', 'kr-item', el('span', 'kr-hole', pic), el('span', 'kr-text', el('strong', '', name), el('small', '', text)));
    const one = this.button([el('i', 'kr-check', p.data.oneThumb ? '✓' : ''), el('span', '', 'Ein Daumen', el('small', '', 'Jedes Tippen bewegt beide Flipper'))], `kr-toggle${p.data.oneThumb ? ' on' : ''}`, () => { p.data.oneThumb = !p.data.oneThumb; p.write(); one.classList.toggle('on', p.data.oneThumb); one.firstElementChild!.textContent = p.data.oneThumb ? '✓' : ''; });
    this.show(this.panel('Anleitung', () => this.onHome(), el('div', 'kr-list', one,
      rule(this.icon('rempler', 1.8), 'Flippern', 'Links tippen hebt den linken Flipper, rechts tippen den rechten. Halten fängt Rollo auf.'),
      rule(this.icon('feder', 1.8), 'Starten', 'Halten spannt die Feder, loslassen schießt. Triffst du den Stern, ist es ein Meisterschuss.'),
      rule(this.picture('muenze', 2), 'Rempeln', 'Wisch zur Seite und der ganze Tisch wackelt. Das rettet manche Kugel.'),
      rule(this.icon('sanduhr', 1.8), 'Aufträge', 'Goldene Pfeile zeigen, wohin. Neue gibt es im Häuschen oder auf den Sternen neben den Flippern. Nach drei Aufträgen ist der Boss dran.'),
      rule(this.icon('stern', 1.8), 'Gaben', 'Für jeden Auftrag darfst du dir eine von drei Gaben aussuchen. Sie wirken, bis das Spiel endet.'),
      rule(this.picture('schwester', 1.5), 'Käfig', 'Wirf die Schilde davor um und roll hinein. Dann hilft dir deine Schwester und Pfeile zahlen Jackpots.'),
      rule(this.icon('krone', 1.8), 'Kombos', 'Triffst du kurz nacheinander verschiedene Pfeile, zählt jeder Schuss mehr.'))));
  }

  /* ------------------------------------------------ errands */
  choose(w: World) {
    if (w.gifts) return this.gifts(w, w.gifts);
    const { info } = w, offers = w.offers(), boss = offers.includes('boss'), hint = (m: Mission) => m.steps.map((s) => (s.do === 'shots' ? s.say : `${s.say} (${s.n})`)).join(', dann: ');
    this.show(el('section', 'kr-choose', el('div', 'kr-sheet',
      el('div', 'kr-host', figure(`gast-${info.host}`, 'mid'), el('div', 'kr-bubble', el('b', '', info.hostName), boss ? `${info.bossName} hat die Krone! ${info.bossTip}` : w.no === 1 && !w.done.length ? 'Ein Ritter! Du kommst wie gerollt. Hast du Zeit für einen Auftrag?' : 'Was machst du als Nächstes, Rollo?')),
      ...offers.map((o) => (o === 'boss' ? this.button([figure(`boss-${info.boss}`, 'small'), el('span', 'kr-text', el('strong', '', `Zu ${info.bossName}`), el('small', '', 'Der Aufzug bringt dich ganz nach oben.'))], 'kr-item boss', () => this.act.choose(o))
        : this.button([el('span', 'kr-text', el('strong', '', o.name), el('small', '', o.text), el('small', 'how', hint(o))), w.done.includes(o.id) ? el('em', '', '✓') : null], 'kr-item', () => this.act.choose(o)))))));
  }

  /** Three gifts, one may be taken. */
  private gifts(w: World, three: BoonId[]) {
    const { info } = w;
    this.show(el('section', 'kr-choose', el('div', 'kr-sheet',
      el('div', 'kr-host', figure(`gast-${info.host}`, 'mid'), el('div', 'kr-bubble', el('b', '', info.hostName), w.boons.length ? 'Noch etwas für dich. Greif zu!' : 'Zum Dank für deine Hilfe: Such dir eine Gabe aus!')),
      el('div', 'kr-gifts', ...three.map((b) => this.button([this.icon(BOONS[b].icon, 2.2), el('strong', '', BOONS[b].name), el('small', '', BOONS[b].text)], 'kr-gift', () => this.act.pick(b), null))))));
  }

  /* ------------------------------------------------ in play */
  hud(w: World | null) {
    this.hudEl?.remove(); this.hudEl = null; this.shown = {}; this.lines = []; this.say_.className = 'kr-say';
    if (!w) return;
    const b = (this.bits = { score: el('b', 'kr-score', '0'), balls: el('span', 'kr-balls'), mult: el('span', 'kr-mult'), task: el('div', 'kr-task'), text: el('span', ''), n: el('b', ''), bar: el('i', ''), extra: el('div', 'kr-extra') });
    b.task.append(el('p', '', b.text, b.n), el('div', 'kr-bar', b.bar));
    this.hudEl = el('div', 'kr-hud', el('div', 'kr-top', b.score, b.mult, b.balls), b.task, b.extra);
    this.root.prepend(this.hudEl);
  }
  /** Lower edge of the score board in CSS pixels. */
  get headHeight() { return this.hudEl ? this.bits.task.getBoundingClientRect().bottom - this.root.getBoundingClientRect().top : 0; }
  private set(key: string, v: string, f: (e: HTMLElement) => void) { if (this.shown[key] === v) return; this.shown[key] = v; f(this.bits[key.split(':')[0]]); }

  tick(w: World, dt: number) {
    if (!this.hudEl) return;
    this.set('score', num(w.score), (e) => { e.textContent = num(w.score); });
    this.set('mult', String(w.mult), (e) => { e.textContent = w.mult > 1 ? `x${w.mult}` : ''; });
    this.set('balls', String(w.balls), (e) => e.replaceChildren(...Array.from({ length: Math.min(6, w.balls) }, () => el('i'))));
    const s = w.stepText(), boss = w.boss.awake;
    const text = boss ? w.info.bossName : s ? s.say : w.calling ? 'Neuer Auftrag: Roll über einen Stern' : w.multi ? 'Alle Pfeile zahlen Jackpots!' : w.waiting ? 'Halten und loslassen' : w.stats.bossWon ? 'Krone geholt! Sammle weiter Punkte' : w.bossReady ? `Auf zu ${w.info.bossName}!` : w.owed ? `Gabe abholen: ${w.info.hostName}` : `Roll zu ${w.info.hostName}`;
    this.set('text', text, (e) => { e.textContent = text; });
    const n = boss ? '' : s ? `${s.n}/${s.of}` : ''; this.set('n', n, (e) => { e.textContent = n; });
    const q = w.quest, k = boss ? w.boss.hp / w.boss.max : q ? q.left / q.total : 0, late = !!q && !boss && q.left < 15;
    this.set('bar', k.toFixed(2), (e) => { e.style.transform = `scaleX(${k})`; });
    this.set('task', `${boss}${late}${!!q}`, (e) => { e.className = `kr-task${boss ? ' boss' : late ? ' late' : ''}${q || boss ? '' : ' free'}`; });
    this.set('extra', `${w.combo}${w.boons.length}`, (e) => e.replaceChildren(...[w.boons.length > 0 && el('div', 'kr-boons', ...w.boons.map((x) => this.icon(BOONS[x].icon, 0.7))), w.combo > 1 && el('span', 'combo', `Kombo x${w.combo}`)].filter((x): x is HTMLElement => !!x)));
    if (this.lines.length && this.sayLeft <= 0) { const l = this.lines.shift()!; this.sayLeft = l.time; this.say_.textContent = l.text; this.say_.className = 'kr-say'; void this.say_.offsetWidth; this.say_.className = `kr-say on${l.big ? (l.text.length > 34 ? ' long' : ' big') : ''}`; }
    else if (this.sayLeft > 0 && (this.sayLeft -= dt * (this.lines.length ? 1.8 : 1)) <= 0) this.say_.className = 'kr-say';
  }
  /** A line across the table. Small talk makes room for what matters. */
  say(text: string, big = false, time = big ? 1.8 : 2.2) { if (this.lines.some((l) => l.text === text)) return; if (big) this.lines = this.lines.filter((l) => l.big); else if (this.lines.length > 1) return; this.lines.push({ text, big, time }); }

  /* ------------------------------------------------ after a fight, after a game */
  won(w: World, first: boolean, o: { on(): void; next: (() => void) | null }) {
    const { info } = w, next = TABLE_ORDER[TABLE_ORDER.indexOf(w.setup.table) + 1], last = first && next === 'himmel', end = first && !next, day = !!w.setup.day;
    this.show(el('section', 'kr-over', el('div', 'kr-card', el('h2', '', end ? 'Hoch lebe Ritter Rollo!' : last ? 'Die Krone ist wieder ganz!' : w.setup.table === 'himmel' ? 'Krone zurückgeholt!' : 'Kronenstück geholt!'), figure(end ? 'rollo-krone' : `boss-${info.boss}`, 'big'), el('p', 'kr-quote', `„${info.bossWon}“`),
      first && !day && el('p', 'kr-line', last ? 'Doch da rauscht es in der Luft. Eine Elster! Schon ist die ganze Krone weg. Ihr nach, ins Wolkenschloss!' : next ? `Neuer Tisch: ${INFO[next].name}. Und hier wird es jetzt auch Nacht.` : 'Alle sechs Bosse sind besiegt und die Krone sitzt. Bei Nacht warten sie auf eine Revanche.'),
      this.button('Weiter Punkte sammeln', 'key', o.on), o.next && this.button(next && first && !day ? `Auf nach ${INFO[next].name}` : 'Aufhören und einsacken', 'key quiet', o.next))));
  }
  over(run: Snapshot, r: Result, o: { again(): void; tables(): void }) {
    const s = run.stats, t = run.setup.table, best = this.p.log(t).best, score = el('b', 'kr-final', '0'), next = SCORE_GOALS[t].find((g) => g > best), t0 = performance.now();
    const count = () => { const k = Math.min(1, (performance.now() - t0) / 900); score.textContent = num(run.score * (1 - (1 - k) ** 3)); if (!score.isConnected) return; this.act.sound('count'); if (k < 1) requestAnimationFrame(count); };
    const fact = (n: string, v: string | number) => el('span', '', el('small', '', n), String(v));
    this.show(el('section', 'kr-over', el('div', 'kr-card', el('h2', '', s.bossWon ? 'Ruhmreich gerollt!' : 'Ausgerollt'), score, el('p', 'kr-line', r.prize ? `Tagesziel geschafft! ${r.prize} Münzen extra` : r.record ? 'Neuer Bestwert!' : run.setup.day ? `Tagesrolle, heute am besten ${num(this.p.today().best)}` : next ? `Noch ${num(next - best)} bis zum nächsten Punktewappen` : `Bestwert ${num(best)}`),
      el('div', 'kr-stats', fact('Aufträge', s.missions), fact('Beste Kombo', s.combo), fact('Jackpots', s.jackpots), fact('Münzen', `+${num(r.coins)}`)),
      ...r.crests.map((c) => el('div', 'kr-item got', el('span', 'kr-hole', this.icon('wappen', 1.7)), el('span', 'kr-text', el('strong', '', `Wappen: ${c.name}`), el('small', '', c.text)))),
      el('div', 'kr-end', this.button('Nochmal', 'key', o.again), el('div', 'kr-two', this.button(['Schmiede', this.p.shopping && el('em', '', '!')], 'key quiet', () => { this.onHome(); this.smithy(); }), this.button('Tische', 'key quiet', o.tables))))));
    requestAnimationFrame(count);
    if (r.crests.length) setTimeout(() => this.act.sound('crest'), 950);
  }
}
