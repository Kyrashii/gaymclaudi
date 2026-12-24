/** Everything made of HTML: title, signs over the water, talks, harbour, logbook, chart. */
import { STAR_GIFTS, type Progress } from '../progress';
import { CREATURES, GATES, GEAR, GEAR_IDS, GUARDIANS, ISLANDS, LURES, LURE_IDS, PEOPLE, RARITY, REGIONS, REGION_IDS, TEMPERS, TROPHY, WHEN, WORLD, creature, harborOf, island, ofRegion, type Island, type LureId, type PersonId, type RegionId } from '../sim/data';
import { isTrophy, type Catch } from '../sim/deep';
import { goalCount, goalText, homeOf, type Line, type Quest } from '../sim/quests';
import { PLAY, SLOTS, THINGS, THING_IDS, loved, type ThingId } from '../sim/moebel';
import { CUPS, MEDALS, MEDAL_NAMES, TIME, prize, type Medal, type Pokal } from '../sim/pokal';
import { rainAt } from '../sim/sea';
import type { Sound } from '../sound';
import { CHART, SCALE, chart, type Fog } from './map';
import { Pictures, el, type Kid } from './dom';

export type Room = 'hafen' | 'hotel' | 'werkstatt' | 'schlafen' | 'post' | 'pokal';
export interface Host {
  sound(s: Sound, pitch?: number): void; tick(): void;
  start(): void; act(): void; reel(): void; again(): void; sail(): void;
  map(): void; book(r?: RegionId): void; quests(): void; lure(id: LureId): void;
  talk(who: PersonId): void; room(r: Room): void; floor(r: RegionId): void;
  sleep(days: number): void; fly(r: RegionId): void; gift(): void; tips(): void; reset(): void;
  furnish(slot: number, id: ThingId | null): boolean; places(): { x: number; y: number }[]; cup(): void;
}
export type Act = 'angeln' | 'anlegen' | 'einholen';
const ICON: Record<Act, [string, string]> = { angeln: ['i-haken', 'Angeln'], anlegen: ['i-anker', 'Anlegen'], einholen: ['i-ruder', 'Einholen'] };
const LURE_ICON = (id: LureId) => `k-${id}`;
const nf = (n: number) => n.toLocaleString('de');

export class Ui {
  private screen: HTMLElement | null = null; private hudEl = el('div', 'og-hud'); private toasts = el('div', 'og-toasts'); private tipEl = el('div', 'og-tip'); private bannerEl: HTMLElement | null = null;
  private pearls = el('b'); private tub = el('b'); private hour = el('span'); private quest = el('button', 'og-quest'); private act = el('button', 'og-act'); private bait = el('button', 'og-round og-bait'); private depth = el('div', 'og-depth'); private clock = el('div', 'og-clock'); private tubPill: HTMLElement; private nav: HTMLElement;
  private last: Record<string, unknown> = {}; private typing = 0;
  onBack: (() => void) | null = null;

  constructor(private root: HTMLElement, private host: Host, private pics: Pictures, private p: Progress) {
    this.tubPill = el('span', 'og-pill', pics.pic('i-eimer', 1, { box: 24 }), this.tub);
    const pill = el('div', 'og-top', el('span', 'og-pill', pics.pic('perle', 2, { box: 20 }), this.pearls), this.tubPill, el('span', 'og-pill og-hour', this.hour));
    this.nav = el('div', 'og-nav', this.round('i-karte', 'Karte', () => host.map()), this.round('i-buch', 'Logbuch', () => host.book()));
    this.quest.onclick = () => { host.sound('tap'); host.quests(); }; this.act.onclick = () => { host.tick(); host.act(); }; this.bait.onclick = () => { host.sound('tap'); this.baits(); };
    this.hudEl.append(pill, this.quest, this.depth, this.clock, this.nav, this.bait, this.act); this.hudEl.hidden = true; this.tipEl.hidden = true;
    root.append(this.hudEl, this.tipEl, this.toasts);
  }
  tick(dt: number) { this.pics.tick(dt); }
  private round(icon: string, label: string, f: () => void) { const b = el('button', 'og-round', this.pics.pic(icon, 1.5, { box: 40 })); b.setAttribute('aria-label', label); b.onclick = () => { this.host.sound('tap'); f(); }; return b; }
  private key(text: Kid, f: () => void, cls = '') { const b = el('button', `key ${cls}`, text); b.onclick = () => { this.host.tick(); f(); }; return b; }
  private set(k: string, v: unknown) { if (this.last[k] === v) return false; this.last[k] = v; return true; }

  /* ------------------------------------------------ one screen at a time */
  open(node: HTMLElement, back: (() => void) | null = null) { this.close(); this.screen = node; this.root.insertBefore(node, this.toasts); this.onBack = back; return node; }
  close() { cancelAnimationFrame(this.typing); this.screen?.remove(); this.screen = null; this.onBack = null; }
  get busy() { return this.screen !== null; }
  /** CSS pixels a sheet at the bottom hides. */
  get covered() { const s = this.screen?.querySelector<HTMLElement>('.og-sheet, .og-talk'); return s ? s.offsetHeight : 0; }
  toast(text: Kid, icon?: string, time = 2.8) { while (this.toasts.children.length > 1) this.toasts.firstChild!.remove(); const t = el('div', 'og-toast', icon ? this.pics.pic(icon, 1.5, { box: 28 }) : null, el('span', '', text)); this.toasts.append(t); setTimeout(() => { t.classList.add('gone'); setTimeout(() => t.remove(), 300); }, time * 1000); }
  tip(text: string | null, low = false) { if (this.set('tip', text)) { this.tipEl.hidden = !text; this.tipEl.textContent = text ?? ''; } if (this.set('low', low)) this.tipEl.classList.toggle('low', low); }
  banner(title: string, sub: string) { this.bannerEl?.remove(); const b = (this.bannerEl = el('div', 'og-banner', el('strong', '', title), el('span', '', sub))); this.root.insertBefore(b, this.toasts); setTimeout(() => b.remove(), 3600); }

  /** A wave rolls over the screen; `then` runs while nobody can see anything. */
  wave(then: () => void, night = false) { const v = el('div', `og-wave ${night ? 'night' : ''}`); this.root.append(v); let ran = false; const run = () => { if (!ran) { ran = true; then(); } }; setTimeout(run, 330); setTimeout(() => v.remove(), 760); return run; }

  /* ------------------------------------------------ title */
  title(started: boolean) {
    this.hud(null); const { p, host } = this, box = el('div', 'og-title');
    const home = el('a', 'og-home', '‹ Setzkasten'); home.href = '/';
    const logo = el('div', 'og-logo'); logo.setAttribute('aria-hidden', 'true'); const word = (s: string, n: number) => el('span', '', ...[...s].map((c, i) => { const b = el('b', '', c); b.style.setProperty('--i', String(i + n)); return b; })); logo.append(word('Otter', 0), word('glück', 5));
    const ask = el('button', 'og-link', 'Von vorn anfangen'); ask.onclick = () => { if (ask.dataset.sure) return host.reset(); ask.dataset.sure = '1'; ask.textContent = 'Wirklich alles löschen? Noch mal tippen'; };
    box.append(home, logo, el('div', 'og-start', started ? el('p', 'og-stand', this.pics.pic('stern', 1, { box: 22 }), `${nf(p.species())} von 72 Arten im Logbuch`) : el('p', 'og-stand', 'Omas Boot. Ein halb leeres Logbuch. Sechs Meere.'), this.key(started ? 'Weitersegeln' : 'Leinen los', () => { host.sound('land'); host.start(); }, 'og-main'), started ? ask : null));
    this.open(box);
  }

  /* ------------------------------------------------ signs over the water */
  hud(kind: 'sea' | 'deep' | 'pokal' | null) { this.hudEl.hidden = !kind; if (!kind) this.tip(null); this.hudEl.dataset.kind = kind ?? ''; this.last = {}; this.tipEl.hidden = true; }
  values(o: { pearls: number; tub: number; room: number; icon: string; part: string }) {
    if (this.set('pearls', o.pearls)) { this.pearls.textContent = nf(o.pearls); }
    if (this.set('tub', `${o.tub}/${o.room}`)) { this.tub.textContent = `${o.tub}/${o.room}`; this.tubPill.classList.toggle('full', o.tub >= o.room); }
    if (this.set('hour', o.icon)) { this.hour.replaceChildren(this.pics.pic(o.icon, 1, { box: 26 })); this.hour.setAttribute('aria-label', o.part); }
  }
  goal(name: string | null, text: string, share: string) { if (this.set('goal', `${name}${text}${share}`)) { this.quest.hidden = !name; this.quest.replaceChildren(el('strong', '', text), share ? el('span', '', share) : ''); } }
  action(a: Act | null) { if (this.set('act', a)) { this.act.hidden = !a; if (a) this.act.replaceChildren(this.pics.pic(ICON[a][0], 2, { box: 50 }), el('span', '', ICON[a][1])); } }
  deep(o: { m: number; line: number; lure: LureId; calm: boolean }) {
    if (this.set('m', `${o.m}/${o.line}`)) this.depth.replaceChildren(el('strong', '', `${o.m} m`), el('span', '', `Schnur ${o.line} m`));
    if (this.set('lure', `${o.lure}${o.calm}`)) { this.bait.hidden = !o.calm || this.p.data.lures.length < 2; this.bait.replaceChildren(this.pics.pic(LURE_ICON(o.lure), 2.5, { box: 40 })); this.bait.setAttribute('aria-label', 'Köder wechseln'); }
  }
  cupHud(c: Pokal) {
    const s = Math.ceil(c.left); if (!this.set('cup', `${s}/${c.points}/${c.now}/${c.combo}`)) return;
    const old = Number(this.clock.dataset.points ?? 0), bar = el('i'); bar.style.width = `${(c.left / TIME) * 100}%`; this.clock.dataset.points = String(c.points); this.clock.classList.toggle('late', s <= 10);
    const points = el('strong', c.points > old ? 'up' : '', nf(c.points)); this.clock.replaceChildren(el('div', 'og-time', bar, el('b', '', s ? `${s} s` : 'Letzter Fisch!')), el('div', 'og-score', points, el('span', '', `${c.now}. Platz`), c.combo ? el('span', 'og-combo', `×${c.factor.toLocaleString('de')}`) : null));
  }
  private baits() {
    const { p, host } = this, close = () => { this.close(); };
    this.open(this.sheet('Köder', el('div', 'og-list', ...p.data.lures.map((id) => { const b = el('button', `og-row ${p.data.lure === id ? 'on' : ''}`, this.pics.pic(LURE_ICON(id), 3, { box: 44 }), el('span', 'og-what', el('strong', '', LURES[id].name), el('small', '', this.fans(id)))); b.onclick = () => { host.lure(id); close(); }; return b; })), close), close);
  }
  /** Which creatures, already met, love this bait. */
  private fans(id: LureId) { const names = CREATURES.filter((c) => c.likes === id && this.p.data.log[c.id] && c.rarity < 4).slice(-3).map((c) => c.name); return names.length ? `Lieben: ${names.join(', ')}` : LURES[id].text; }

  /* ------------------------------------------------ frames */
  private sheet(title: Kid, body: Kid | Kid[], back?: () => void, foot?: Kid) {
    const x = back ? el('button', 'og-x', '×') : null; if (x) { x.setAttribute('aria-label', 'Schließen'); x.onclick = () => { this.host.sound('back'); back!(); }; }
    return el('div', 'og-low', el('section', 'og-sheet', el('header', '', el('h2', '', title), x), el('div', 'og-body', ...(Array.isArray(body) ? body : [body])), foot ? el('footer', '', foot) : null));
  }
  private page(title: Kid, body: Kid[], back: () => void, head?: Kid) {
    const b = el('button', 'og-back', '‹'); b.setAttribute('aria-label', 'Zurück'); b.onclick = () => { this.host.sound('back'); back(); };
    return el('div', 'og-page', el('header', '', b, el('h2', '', title), head ?? null), el('div', 'og-body', ...body));
  }
  private money(n: number, cls = '') { return el('span', `og-money ${cls}`, this.pics.pic('perle', 1.5, { box: 18 }), nf(n)); }
  private stars(n: number, zoom = 1) { return el('span', 'og-stars', ...[0, 1, 2].map((i) => this.pics.pic(i < n ? 'stern' : 'stern-leer', zoom))); }

  /* ------------------------------------------------ talks */
  talk(lines: Line[], done: () => void) {
    let i = 0, full = '', shown = 0, from = 0;
    const face = el('div', 'og-face'), name = el('strong'), job = el('small'), text = el('p'), skip = el('button', 'og-link', 'Überspringen'), box = el('div', 'og-talk', face, el('div', 'og-say', el('div', 'og-who', name, job), text), el('i', 'og-next')), node = el('div', 'og-low tap', box, lines.length > 2 ? skip : null);
    const type = (now: number) => { from ||= now; const n = Math.min(full.length, Math.floor((now - from) / 18)); if (n !== shown) { shown = n; text.firstChild!.textContent = full.slice(0, n); (text.lastChild as HTMLElement).textContent = full.slice(n); if (n % 3 === 1) this.host.sound('talk', lines[i][0].length * 1.7 - 9); } box.classList.toggle('done', n >= full.length); if (n < full.length) this.typing = requestAnimationFrame(type); };
    const show = () => { const [who, say] = lines[i], { name: n, job: j } = PEOPLE[who]; full = say; shown = 0; from = 0; face.replaceChildren(this.pics.anim(`b-${who}`, 3, { max: 156 })); face.classList.toggle('left', who === 'pelle'); name.textContent = n; job.textContent = j; text.replaceChildren(el('span'), el('span', 'og-ghost', say)); cancelAnimationFrame(this.typing); this.typing = requestAnimationFrame(type); };
    const end = () => { this.close(); done(); }, next = () => { if (shown < full.length) { from = -1e6; return; } this.host.sound('tap'); if (++i < lines.length) show(); else end(); };
    node.onclick = next; skip.onclick = (e) => { e.stopPropagation(); this.host.sound('back'); end(); };
    this.open(node, next); show();
  }
  reward(q: Quest, done: () => void) {
    const { p } = this, shell = q.goal.t === 'guardian' && q.goal.r !== 'stern', next = p.story;
    const row = (icon: string, a: string, b: string) => el('div', 'og-gain', this.pics.pic(icon, 2.5, { box: 52 }), el('span', 'og-what', el('strong', '', a), el('small', '', b)));
    this.open(el('div', 'og-mid', el('section', 'og-card', el('em', '', 'Geschafft'), el('h2', '', q.name), el('div', 'og-gains', row('perle-gross', `${nf(q.pearls)} Perlen`, 'Von Herzen'), shell ? row('muschel', 'Klangmuschel', `Ton ${REGION_IDS.indexOf(q.region) + 1} von 5`) : null, q.gate ? row('i-schluessel', GATES[q.gate].name, GATES[q.gate].text) : null, q.lure ? row(`k-${q.lure}`, LURES[q.lure].name, LURES[q.lure].text) : null), q.main && next ? el('p', 'og-after', `Als Nächstes: ${next.name}`) : null, this.key('Schön!', () => { this.close(); done(); }, 'og-main'))), () => { this.close(); done(); });
  }

  /* ------------------------------------------------ ashore */
  harbor(i: Island, o: { fresh: number; region: RegionId }) {
    const { p, host } = this, leave = () => { host.sound('back'); host.sail(); };
    const badge = (who: PersonId) => { const t = p.talk(who, i.region); return t ? el('span', `og-badge ${t.part}`, t.part === 'end' ? '!' : '…') : null; };
    const door = (icon: Kid, title: string, sub: string, f: () => void, mark: Kid = null, cls = '') => { const b = el('button', `og-door ${cls}`, icon, el('span', 'og-what', el('strong', '', title), el('small', '', sub)), mark); b.onclick = () => { host.sound('tap'); f(); }; return b; };
    const person = (who: PersonId, sub?: string) => door(this.pics.pic(`p-${who}`, 2, { box: 52 }), PEOPLE[who].name, sub ?? PEOPLE[who].job, () => host.talk(who), badge(who)), note = el('blockquote', 'og-note', el('p', '', i.note), el('cite', '', 'Oma Ottilie'));
    if (o.fresh) note.append(el('span', 'og-found', 'Dahinter klebten ', this.money(o.fresh)));
    const doors: Kid[] = [];
    if (i.who) doors.push(person(i.who));
    if (i.harbor) {
      const n = p.data.bucket.length;
      doors.push(door(this.pics.pic('hotel', 1, { box: 52 }), 'Fischhotel', n ? `${n} ${n === 1 ? 'Gast' : 'Gäste'} an Bord` : p.tips ? `${nf(p.tips)} Perlen Trinkgeld` : `${nf(p.guestCount)} Gäste wohnen hier`, () => host.room('hotel'), badge('kropf') ?? (n || p.tips > 20 ? el('span', 'og-badge end', n || '+') : null)));
      doors.push(door(this.pics.pic('i-hammer', 2, { box: 52 }), 'Werkstatt', 'Boot, Rute und Köder', () => host.room('werkstatt'), badge('flint') ?? (GEAR_IDS.some((g) => { const c = p.cost(g); return c !== null && c <= p.data.pearls; }) ? el('span', 'og-badge can', '+') : null)));
      doors.push(door(this.pics.pic('i-bett', 2, { box: 52 }), 'Schlafen', 'Tageszeit abwarten', () => host.room('schlafen')));
      if (p.harbors.length > 1) doors.push(door(this.pics.pic('moewe', 2, { box: 52 }), 'Möwenpost', 'In einen anderen Hafen', () => host.room('post')));
      if (p.cupOpen(i.region)) { const c = p.data.cups[i.region], next = CUPS[i.region].rivals[c?.medal ?? 0]; doors.push(door(this.pics.pic(`pokal-${MEDALS[c?.medal || 3]}`, 1.5, { box: 52, cls: c?.medal ? '' : 'dark' }), CUPS[i.region].name, next ? `${MEDAL_NAMES[(c?.medal ?? 0) + 1]} ab ${next[1]} Punkten` : `Rekord: ${nf(c!.best)} Punkte`, () => host.room('pokal'), c ? null : el('span', 'og-badge can', '!'))); }
      const g = p.starGift; if (g && p.stars >= g[0]) doors.unshift(door(this.pics.pic('stern', 2, { box: 52 }), 'Sternprämie', `${g[0]} Sterne! ${nf(g[1])} Perlen`, () => host.gift(), el('span', 'og-badge end', '!'), 'gold'));
    }
    const away = this.key('Ablegen', leave, 'og-main');
    this.open(this.sheet(i.name, [i.harbor && !o.fresh ? null : note, el('div', `og-doors ${doors.length < 3 ? 'few' : ''}`, ...doors)], undefined, away), leave);
  }
  workshop(back: () => void) {
    const { p, host } = this, body = el('div', 'og-list'), purse = el('span');
    const fill = () => {
      purse.replaceChildren(this.money(p.data.pearls, 'big'));
      const rows = GEAR_IDS.map((id) => {
        const g = GEAR[id], n = p.data.gear[id], c = p.cost(id), b = this.key(c === null ? 'Fertig' : this.money(c), () => { if (p.upgrade(id)) { host.sound('buy'); fill(); this.toast(`${g.name}: ${g.unit(p.gear(id))}`); } else { host.sound('nope'); this.toast(`Es fehlen noch ${nf(c! - p.data.pearls)} Perlen`); } }, 'og-buy'); b.disabled = c === null; b.classList.toggle('poor', c !== null && c > p.data.pearls);
        return el('div', 'og-row', el('span', 'og-what', el('strong', '', g.name), el('small', '', g.text), el('span', 'og-step', el('span', '', g.unit(g.steps[n])), c === null ? null : el('b', '', ` › ${g.unit(g.steps[n + 1])}`)), el('span', 'og-pips', ...g.steps.slice(1).map((_, i) => el('i', i < n ? 'on' : '')))), b);
      });
      const lures = LURE_IDS.map((id) => { const l = LURES[id], own = p.data.lures.includes(id), open = p.lureOpen(id), b = this.key(own ? 'Dabei' : this.money(l.cost), () => { if (p.buyLure(id)) { host.sound('buy'); fill(); this.toast(`${l.name} ist an Bord`, `k-${id}`); } else { host.sound('nope'); this.toast(`Es fehlen noch ${nf(l.cost - p.data.pearls)} Perlen`); } }, 'og-buy'); b.disabled = own || !open; b.classList.toggle('poor', !own && l.cost > p.data.pearls); return el('div', 'og-row', this.pics.pic(`k-${id}`, 3, { box: 44, cls: open ? '' : 'dark' }), el('span', 'og-what', el('strong', '', open ? l.name : 'Noch geheim'), el('small', '', open ? l.text : `Gibt es ab: ${REGIONS[l.region].name}`)), b); });
      const gates = p.data.gates.map((id) => el('div', 'og-row flat', this.pics.pic(id === 'muschelklang' ? 'muschel' : 'i-schluessel', 2, { box: 44 }), el('span', 'og-what', el('strong', '', GATES[id].name), el('small', '', GATES[id].text))));
      body.replaceChildren(...rows, el('h3', '', 'Köder'), ...lures, ...(gates.length ? [el('h3', '', 'Eingebaut'), ...gates] : []));
    };
    fill(); this.open(this.page('Werkstatt', [body], back, purse), back);
  }
  /** Guests move in one by one while the money counts up. */
  checkin(list: Catch[], sum: number, fresh: string[], done: () => void) {
    const total = el('b', '', '0'), rows = list.map((c, i) => { const q = creature(c.id), r = el('div', 'og-row flat pop', this.pics.pic(`f-${c.id}`, 2, { box: 48 }), el('span', 'og-what', el('strong', '', q.name), el('small', '', `${c.cm} cm${c.perfect ? ', perfekt' : ''}${c.shiny ? ', schillernd' : ''}`)), fresh.includes(c.id) ? el('span', 'og-tag', 'Neuer Gast') : null, this.money(this.p.worth(c))); r.style.setProperty('--i', String(i)); fresh = fresh.filter((f) => f !== c.id); return r; });
    this.open(this.sheet('Willkommen im Fischhotel', el('div', 'og-list', ...rows), done, el('div', 'og-total', el('span', '', 'Finderlohn ', this.pics.pic('perle', 2, { box: 22 }), total), this.key('Schön', done))), done);
    let n = 0; const step = () => { if (!total.isConnected) return; n = Math.min(list.length, n + 1); total.textContent = nf(Math.round((sum * n) / list.length)); this.host.sound('coin', n); if (n < list.length) setTimeout(step, 110); }; setTimeout(step, 250);
  }
  hotel(region: RegionId, back: () => void) {
    const { p, host } = this, tabs = el('div', 'og-tabs', ...REGION_IDS.map((r) => { const open = p.reached(r), b = el('button', r === region ? 'on' : '', open ? REGIONS[r].name : '?'); b.disabled = !open; b.onclick = () => { host.sound('tap'); host.floor(r); }; return b; }));
    const n = ofRegion(region).filter((c) => c.rarity < 4 && p.data.guests[c.id]).length, tips = p.tips, b = this.key(tips ? el('span', '', '+', this.money(tips)) : 'Kein Trinkgeld', () => host.tips(), 'og-tipkey'); b.disabled = !tips;
    const out = el('button', 'og-back', '‹'); out.setAttribute('aria-label', 'Zurück'); out.onclick = () => { host.sound('back'); back(); };
    this.open(el('div', 'og-hotel', el('header', '', out, el('h2', '', 'Fischhotel Kropf')), el('div', 'og-desk', tabs, el('p', '', `${n} von 11 Zimmern belegt. ${n ? `Alle zusammen geben ${nf(p.tipsPerDay)} Perlen Trinkgeld am Tag.` : 'Hier wohnt noch niemand.'}`), el('div', 'og-two', this.key('Einrichten', () => { host.sound('tap'); this.furnish(region, () => host.floor(region)); }, 'quiet'), b))), back);
  }
  /** The house keeps shop on the shelf below, while the places light up in the tank above. */
  furnish(region: RegionId, back: () => void, slot = Math.max(0, this.p.floor(region).indexOf(null))) {
    const { p, host } = this, shelf = el('div', 'og-shelf'), marks = el('div', 'og-marks'), title = el('strong'), sub = el('small'), purse = el('span'), live = p.residents(region);
    const fill = () => {
      const floor = p.floor(region), full = floor.filter(Boolean).length, now = floor[slot], { hangs } = SLOTS[slot];
      title.textContent = now ? THINGS[now].name : hangs ? 'Etwas zum Aufhängen' : 'Etwas zum Hinstellen'; sub.textContent = now ? `${PLAY[THINGS[now].play].text}${loved(now, live) ? ', hier heiß geliebt' : ''}` : `${full} von 5 Plätzen eingerichtet`; purse.replaceChildren(this.money(p.data.pearls));
      marks.replaceChildren(...host.places().map((at, i) => { const b = el('button', `og-mark ${i === slot ? 'on' : ''} ${floor[i] ? 'full' : ''}`, floor[i] ? '' : '+'); b.style.left = `${at.x}px`; b.style.top = `${at.y + (SLOTS[i].hangs ? 30 : -30)}px`; b.setAttribute('aria-label', `Platz ${i + 1}`); b.onclick = () => { host.sound('tap'); slot = i; fill(); }; return b; }));
      const at = shelf.scrollLeft, list = THING_IDS.filter((id) => !!THINGS[id].hangs === hangs).sort((a, b) => Number(p.data.things.includes(b)) - Number(p.data.things.includes(a)) || THINGS[a].cost - THINGS[b].cost);
      const cards = list.map((id) => {
        const t = THINGS[id], own = p.data.things.includes(id), open = p.reached(t.region), here = floor.indexOf(id), b = el('button', `og-thing ${here === slot ? 'on' : ''} ${open || own ? '' : 'no'}`, this.pics.pic(`h-${id}`, 1.5, { box: 76, cls: open || own ? '' : 'dark' }), el('strong', '', open || own ? t.name : '???'), own ? el('small', '', here === slot ? 'Steht hier' : here >= 0 ? 'Umstellen' : PLAY[t.play].text) : open ? this.money(t.cost, t.cost > p.data.pearls ? 'poor' : '') : el('small', '', REGIONS[t.region].name), loved(id, live) && (open || own) ? el('span', 'og-heart', this.pics.pic('herz', 1.5)) : null);
        b.onclick = () => { if (here === slot) return void host.sound('tap'); if (!open && !own) { host.sound('nope'); return this.toast(`Gibt es ab: ${REGIONS[t.region].name}`); } if (!own && t.cost > p.data.pearls) { host.sound('nope'); return this.toast(`Es fehlen noch ${nf(t.cost - p.data.pearls)} Perlen`); } if (host.furnish(slot, id)) { host.sound(own ? 'land' : 'buy'); this.host.tick(); fill(); } }; return b;
      });
      if (now) { const b = el('button', 'og-thing free', el('span', 'og-box big', '×'), el('strong', '', 'Freiräumen')); b.onclick = () => { host.furnish(slot, null); host.sound('back'); fill(); }; cards.push(b); }
      shelf.replaceChildren(...cards); shelf.scrollLeft = at;
    };
    const out = el('button', 'og-back', '‹'); out.setAttribute('aria-label', 'Zurück'); const leave = () => { host.sound('back'); back(); }; out.onclick = leave;
    this.open(el('div', 'og-hotel', el('header', '', out, el('h2', '', REGIONS[region].name), purse), marks, el('div', 'og-desk', el('div', 'og-what', title, sub), shelf, this.key('Fertig', leave, 'og-main'))), leave); fill(); requestAnimationFrame(() => requestAnimationFrame(fill));
  }

  /* ------------------------------------------------ cups */
  cup(region: RegionId, back: () => void) {
    const { p, host } = this, c = p.data.cups[region], cup = CUPS[region];
    const rows = [...cup.rivals].reverse().map(([who, n], i) => { const m = (3 - i) as Medal, won = (c?.medal ?? 0) >= m; return el('div', `og-row flat ${won ? 'won' : ''}`, this.pics.pic(`pokal-${MEDALS[m]}`, 1.5, { box: 44, cls: won ? '' : 'dark' }), el('span', 'og-what', el('strong', '', `${MEDAL_NAMES[m]}: ${n} Punkte`), el('small', '', `Schlage ${PEOPLE[who].name}`)), won ? el('span', 'og-tag mint', 'Geschafft') : this.money(prize(region, m))); });
    this.open(this.sheet(cup.name, [el('p', 'og-rules', `${TIME} Sekunden, eine Leihangel für alle. Fänge in Folge zählen mehr, der goldene Fisch zählt doppelt.`), el('div', 'og-list', ...rows), c ? el('p', 'og-sum', `Dein Rekord: ${nf(c.best)} Punkte`) : null], back, this.key('Los geht’s', () => host.cup(), 'og-main')), back);
  }
  cupEnd(c: Pokal, o: { won: number; record: boolean }, back: () => void) {
    const { host } = this, m = c.medal, all: [PersonId, number][] = [...CUPS[c.region].rivals, ['pelle', c.points] as [PersonId, number]].sort((a, b) => b[1] - a[1] || (a[0] === 'pelle' ? -1 : 1));
    const rows = all.map(([who, n], i) => { const e = el('div', `og-row flat pop ${who === 'pelle' ? 'on' : ''}`, el('b', 'og-rank', `${i + 1}.`), this.pics.pic(`p-${who}`, 1.5, { box: 40 }), el('span', 'og-what', el('strong', '', PEOPLE[who].name)), el('b', '', nf(n))); e.style.setProperty('--i', String(3 - i)); return e; });
    this.open(el('div', 'og-mid', el('section', `og-card og-cupcard ${m === 3 ? 'r4' : ''}`, m ? el('span', 'og-rays') : null, el('em', '', o.record ? 'Neuer Rekord' : CUPS[c.region].name), m ? el('div', 'og-prize flat', this.pics.pic(`pokal-${MEDALS[m]}`, 3)) : null, el('h2', '', m ? `${MEDAL_NAMES[m]}!` : 'Knapp daneben'), el('div', 'og-list wide', ...rows), o.won ? el('p', 'og-after', 'Preisgeld ', this.money(o.won)) : el('p', 'og-after', `${c.n} Fänge, der beste brachte ${c.best} Punkte`), el('div', 'og-two', this.key('Nochmal', () => host.cup()), this.key('Zum Hafen', back, 'quiet')))), back);
  }
  bed(clock: number, back: () => void) {
    const now = clock % 1, go = (at: number) => { const d = (at - now + 1) % 1; return d < 0.02 ? 1 : d; }, opts: [string, string, number, string][] = [['i-sonne', 'Morgen', 0.03, 'Zeit der Scheuen'], ['i-abend', 'Abend', 11 / 24 + 0.01, 'Die Dämmerung lockt'], ['i-mond', 'Nacht', 14 / 24 + 0.01, 'Alles, was leuchtet']];
    const rows = opts.map(([icon, name, at, sub]) => { const d = go(at), wet = rainAt(clock + d + 0.02), b = el('button', 'og-row', this.pics.pic(icon, 2, { box: 48 }), el('span', 'og-what', el('strong', '', `Bis zum ${name}`.replace('zum Nacht', 'zur Nacht')), el('small', '', sub)), wet ? el('span', 'og-tag wet', this.pics.pic('i-regen', 1, { box: 24 }), 'Regen') : null); b.onclick = () => this.host.sleep(d); return b; });
    this.open(this.sheet('Schlafen', el('div', 'og-list', ...rows), back), back);
  }
  post(here: RegionId, back: () => void) {
    this.open(this.sheet('Möwenpost', el('div', 'og-list', ...this.p.harbors.filter((r) => r !== here).map((r) => { const b = el('button', 'og-row', this.pics.pic(`m-${harborOf(r).mark}`, 1, { box: 56 }), el('span', 'og-what', el('strong', '', harborOf(r).name), el('small', '', REGIONS[r].name))); b.onclick = () => this.host.fly(r); return b; })), back), back);
  }

  /* ------------------------------------------------ after a catch */
  card(c: Catch, r: { fresh: boolean; record: boolean; stars: number; before: number }, o: { full: boolean; more: boolean; aboard: boolean }) {
    const q = creature(c.id), boss = q.rarity === 4, { host, p } = this, tag = (t: string, cls = '') => el('span', `og-tag ${cls}`, t);
    const foot = el('div', 'og-two', boss || !o.more || o.full ? null : this.key('Nochmal', () => host.again()), this.key(boss ? 'Weiter' : 'Weitersegeln', () => host.sail(), boss || !o.more || o.full ? '' : 'quiet'));
    this.open(el('div', 'og-mid', el('section', `og-card catch r${q.rarity}`, el('div', 'og-rays'), el('em', '', boss ? 'Wächter besänftigt' : r.fresh ? 'Neu im Logbuch' : RARITY[q.rarity]), el('div', `og-prize ${c.shiny ? 'shiny' : ''}`, this.pics.anim(this.big(c.id), 3, { max: 216 })), el('h2', '', q.name), el('div', 'og-line', c.id === 'luma' ? el('strong', '', '24 Meter') : el('strong', '', `${nf(c.cm)} cm`), this.stars(r.stars, 1)), el('div', 'og-tags', r.record ? tag('Rekord', 'gold') : null, isTrophy(q, c.cm) && !boss ? tag('Prachtstück', 'gold') : null, c.perfect ? tag('Perfekt', 'mint') : null, c.shiny ? tag('Schillernd', 'pink') : null), r.fresh ? el('p', '', q.text) : null, boss ? null : o.aboard ? el('small', 'og-worth', 'An Bord. Finderlohn ', this.money(p.worth(c))) : el('small', 'og-worth full', 'Die Wanne ist voll. Es winkt und taucht ab.'), o.full && !boss ? el('small', '', 'Bring deine Gäste ins Fischhotel.') : null, foot)), () => host.sail());
  }
  chest(n: number, more: boolean) { this.open(el('div', 'og-mid', el('section', 'og-card catch r3', el('div', 'og-rays'), el('em', '', 'Vom Grund geholt'), el('div', 'og-prize', this.pics.pic('truhe-auf', 5)), el('h2', '', 'Eine Truhe!'), el('div', 'og-line', this.money(n, 'big')), el('div', 'og-two', more ? this.key('Nochmal', () => this.host.again()) : null, this.key('Weitersegeln', () => this.host.sail(), more ? 'quiet' : '')))), () => this.host.sail()); }
  private big(id: string) { return creature(id).rarity === 4 ? `f-${id}` : `g-${id}`; }

  /* ------------------------------------------------ logbook */
  book(region: RegionId, back: () => void) {
    const { p, host } = this, tabs = el('div', 'og-tabs', ...REGION_IDS.map((r) => { const b = el('button', r === region ? 'on' : '', p.reached(r) ? REGIONS[r].name : '?'); b.disabled = !p.reached(r); b.onclick = () => { host.sound('page'); this.book(r, back); }; return b; })), list = ofRegion(region), g = STAR_GIFTS[p.data.stars];
    const cards = list.map((c) => { const e = p.data.log[c.id], b = el('button', `og-beast r${c.rarity} ${e ? '' : 'no'}`, this.pics.pic(this.big(c.id), 1, { box: 72, cls: e ? '' : 'dark' }), el('strong', '', e ? c.name : '???'), this.stars(p.starsOf(c.id), 0.5)); if (e?.shiny) b.append(this.pics.pic('funkel', 2, { cls: 'og-shine' })); b.onclick = () => { host.sound('tap'); this.beast(c.id, () => this.book(region, back)); }; return b; });
    const notes = ISLANDS.filter((i) => i.region === region), read = notes.filter((i) => p.data.islands.includes(i.id));
    this.open(this.page('Omas Logbuch', [tabs, el('p', 'og-sum', `${p.species(region)} von 12 Arten. `, g && g[0] <= p.stars ? 'Im Hafen wartet eine Sternprämie.' : g ? `Noch ${g[0] - p.stars} Sterne bis zur Prämie.` : 'Alle Prämien abgeholt.'), el('div', 'og-grid', ...cards), el('h3', '', `Zettel von Oma ${read.length}/${notes.length}`), ...read.map((i) => el('blockquote', 'og-note small', el('p', '', i.note), el('cite', '', i.name)))], back, el('span', 'og-money big', this.pics.pic('stern', 1, { box: 22 }), `${p.stars}/216`)), back);
  }
  private beast(id: string, back: () => void) {
    const c = creature(id), e = this.p.data.log[id], n = this.p.starsOf(id), fact = (a: string, b: string) => el('div', '', el('small', '', a), el('span', '', b)), size = Math.ceil(c.size[0] + (c.size[1] - c.size[0]) * TROPHY);
    const goal = (ok: boolean, t: string) => el('li', ok ? 'ok' : '', this.pics.pic(ok ? 'stern' : 'stern-leer', 1), t);
    this.open(this.sheet(e ? c.name : 'Noch unbekannt', [el('div', `og-prize flat ${e ? '' : 'dark'}`, e ? this.pics.anim(this.big(id), 3, { max: 190 }) : this.pics.pic(this.big(id), 2)), e ? el('p', 'og-quote', c.text) : null, el('div', 'og-facts', fact('Zeit', c.region === 'stern' ? 'immer' : WHEN[c.when]), fact('Tiefe', c.ground ? `am Grund, ab ${c.depth[0]} m` : `${c.depth[0]} bis ${c.depth[1]} m`), fact('Art', TEMPERS[c.temper].name), fact('Liebt', e ? LURES[c.likes].name : '?')), el('p', 'og-hint', TEMPERS[c.temper].tip), el('ul', 'og-goals', goal(n > 0, e ? `Gefunden, ${e.n}-mal gefangen` : 'Einmal fangen'), goal(!!e && isTrophy(c, e.best), c.rarity === 4 ? 'Besänftigen' : `Mindestens ${size} cm${e ? `, bisher ${e.best} cm` : ''}`), goal(!!e?.perfect, 'Perfekt: goldene Spannung halten, nie überdehnen'))], back), back);
  }
  quests(back: () => void) {
    const { p } = this, s = p.story, act = p.active, card = (q: Quest, open: boolean) => { const have = Math.min(p.have(q.goal), goalCount(q.goal)), all = goalCount(q.goal), ready = open && p.ready(q); return el('div', `og-task ${q.main ? 'main' : ''} ${ready ? 'ready' : ''}`, this.pics.pic(`p-${q.who}`, 2, { box: 52 }), el('span', 'og-what', el('strong', '', q.name), el('small', '', open ? (ready ? `Fertig! ${PEOPLE[q.who].name} wartet: ${homeOf(q).name}` : goalText(q.goal)) : `Sprich mit ${PEOPLE[q.who].name}: ${homeOf(q).name}`), open && all > 1 ? el('span', 'og-meter', el('i')) : null), open && all > 1 ? el('b', '', `${have}/${all}`) : null); };
    const fill = (q: Quest, open: boolean) => { const c = card(q, open), m = c.querySelector<HTMLElement>('.og-meter i'); if (m) m.style.width = `${(100 * Math.min(p.have(q.goal), goalCount(q.goal))) / goalCount(q.goal)}%`; return c; };
    this.open(this.sheet('Aufgaben', el('div', 'og-list', s && !act.includes(s) ? fill(s, false) : null, ...act.map((q) => fill(q, true)), !s && !act.length ? el('p', '', 'Alles erledigt. Das Meer gehört dir.') : null), back), back);
  }

  /* ------------------------------------------------ chart */
  map(fog: Fog, at: { x: number; y: number }, target: { x: number; y: number } | null, back: () => void) {
    const zoom = 3.2, spot = (x: number, y: number, cls: string, ...k: Kid[]) => { const e = el('span', cls, ...k); e.style.left = `${((x - WORLD.x0) / SCALE) * zoom}px`; e.style.top = `${((y - WORLD.y0) / SCALE) * zoom}px`; return e; }, sheet = el('div', 'og-chart'), wrap = el('div', 'og-scroll', sheet), c = chart(fog);
    c.style.width = `${CHART.w * zoom}px`; c.style.height = `${CHART.h * zoom}px`; sheet.append(c);
    for (const r of REGION_IDS) { const R = REGIONS[r]; sheet.append(spot(R.x, R.y - 640, `og-sea ${this.p.reached(r) ? '' : 'no'}`, this.p.reached(r) ? R.name : r === 'stern' || r === 'glut' || r === 'eis' || r === 'nebel' || r === 'koralle' ? R.name : '?')); }
    for (const i of ISLANDS) if (fog.at(i.x, i.y)) { const been = this.p.data.islands.includes(i.id); sheet.append(spot(i.x, i.y, `og-isle ${been ? '' : 'new'}`, i.harbor ? this.pics.pic('i-anker', 1) : null, el('b', '', been ? i.name : '?'))); }
    if (target) sheet.append(spot(target.x, target.y, 'og-goal', this.pics.pic('ruf', 2))); sheet.append(spot(at.x, at.y, 'og-me', this.pics.anim('p-pelle', 2)));
    this.open(this.page('Seekarte', [wrap], back, el('span', 'og-money big', `${this.p.data.islands.length}/${ISLANDS.length} Inseln`)), back); this.screen!.classList.add('og-mapped');
    wrap.scrollLeft = ((at.x - WORLD.x0) / SCALE) * zoom - wrap.clientWidth / 2; wrap.scrollTop = ((at.y - WORLD.y0) / SCALE) * zoom - wrap.clientHeight / 2;
  }

  /* ------------------------------------------------ the end, which is none */
  ending(done: () => void) {
    const { p } = this, d = p.data, row = (a: string, b: string) => el('div', '', el('small', '', a), el('span', '', b));
    this.open(el('div', 'og-mid og-end', el('section', 'og-card', el('div', 'og-prize flat', this.pics.anim('f-luma', 1.5, { max: 300 })), el('h2', '', 'Der Mondwal singt wieder'), el('p', '', 'Und wenn du nachts am Wasser ganz still bist, hörst du irgendwo dahinter zwei Otter, die leise falsch mitsummen.'), el('div', 'og-facts', row('Arten', `${p.species()} von 72`), row('Sterne', `${p.stars} von 216`), row('Inseln', `${d.islands.length} von ${ISLANDS.length}`), row('Hotelgäste', nf(p.guestCount))), el('p', 'og-after', 'Im Logbuch sind noch Seiten leer.'), this.key('Heimwärts', () => { this.close(); done(); }, 'og-main'))), () => { this.close(); done(); });
  }
}
