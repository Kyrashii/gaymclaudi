import './ui.css';
import iconsUrl from '../art/icons.png?url';
import fox from '../art/held-fox.png?url';
import rabbit from '../art/held-rabbit.png?url';
import hedgehog from '../art/held-hedgehog.png?url';
import frog from '../art/held-frog.png?url';
import { HEROES, NIGHT, PASSIVES, PERMS, QUESTS, STAGES, STAGE_ORDER, TOP_LEVEL, WEAPONS, type HeroId, type PermId, type StageId, type WeaponStats } from '../sim/data';
import { NOVA_COST, type Offer, type World } from '../sim/world';
import type { Progress } from '../progress';
import { ICONS, type Icon } from './icons';

const PORTRAIT: Record<HeroId, string> = { fox, rabbit, hedgehog, frog };
type Kid = Node | string | null | false | undefined;
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...kids.filter((k): k is Node | string => !!k));
  return e;
}
const icon = (name: Icon, size = 2) => { const i = el('i', 'fw-icon'); i.style.setProperty('--i', String(ICONS.indexOf(name))); i.style.setProperty('--z', String(size)); return i; };
const portrait = (id: HeroId, locked = false) => { const p = el('div', `fw-portrait${locked ? ' locked' : ''}`); p.style.setProperty('--img', `url(${PORTRAIT[id]})`); return p; };
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const nice = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');

export function offerIcon(o: Offer): Icon { return o.kind === 'heal' ? 'herz' : o.kind === 'dust' ? 'staub' : (o.id as Icon); }
export function offerName(o: Offer) {
  return o.kind === 'heal' ? 'Verschnaufpause' : o.kind === 'dust' ? 'Sternenstaub' : o.kind === 'evo' ? WEAPONS[o.id].evo.name : o.kind === 'weapon' ? WEAPONS[o.id].name : PASSIVES[o.id].name;
}
const WORDS: Record<keyof WeaponStats, (a: number, b: number) => string> = {
  dmg: (a, b) => `Schaden ${nice(a)} auf ${nice(b)}`, n: (a, b) => `+${b - a} Stück`, cd: (a, b) => `${Math.round((a / b - 1) * 100)} % schneller bereit`, area: (a, b) => `${Math.round((b / a - 1) * 100)} % größer`,
  pierce: () => 'Fliegt durch mehr Grummel', lasting: (a, b) => `${Math.round((b / a - 1) * 100)} % länger`, speed: (a, b) => `${Math.round((b / a - 1) * 100)} % flotter`,
};
/** What a card promises, worked out from the level table so text and numbers cannot drift apart. */
export function offerText(o: Offer) {
  if (o.kind === 'heal') return 'Heilt 40 Herzkraft';
  if (o.kind === 'dust') return '15 Sternenstaub für die Werkstatt';
  if (o.kind === 'evo') return WEAPONS[o.id].evo.text;
  if (o.kind === 'passive') return PASSIVES[o.id].text;
  if (o.level === 1) return WEAPONS[o.id].text;
  const a = WEAPONS[o.id].levels[o.level - 2], b = WEAPONS[o.id].levels[o.level - 1];
  return (Object.keys(WORDS) as (keyof WeaponStats)[]).filter((k) => a[k] !== b[k]).map((k) => WORDS[k](a[k], b[k])).join(', ');
}

export interface Actions {
  sound(kind: 'tap' | 'back' | 'nope' | 'buy'): void;
  start(o: { hero: HeroId; stage: StageId; endless: boolean }): void;
  resume(): void;
  look(hero: HeroId, stage: StageId): void;
  buy(id: PermId): boolean;
  nova(): void;
  home(): void;
}

export class Ui {
  private screen: HTMLElement | null = null;
  private hudEl: HTMLElement | null = null;
  private bits: Record<string, HTMLElement> = {};
  private shown: Record<string, string> = {};
  private toastTimer = 0;
  private toastEl = el('p', 'fw-toast');
  onKey: ((code: string) => void) | null = null;

  constructor(private root: HTMLElement, private act: Actions, private haptic: (k: 'tick' | 'bump') => void) {
    root.style.setProperty('--icons', `url(${iconsUrl})`);
    root.style.setProperty('--icon-count', String(ICONS.length));
    this.toastEl.setAttribute('role', 'status');
    root.append(this.toastEl);
  }

  private show(e: HTMLElement | null) { this.lift = null; this.screen?.remove(); this.screen = e; this.onKey = null; if (e) this.root.append(e); }
  close() { this.show(null); }
  private button(label: string | Kid[], cls: string, run: () => void, sound: 'tap' | 'back' | null = 'tap') {
    const b = el('button', cls, ...(Array.isArray(label) ? label : [label]));
    b.type = 'button';
    b.onclick = () => { if (sound) this.act.sound(sound); this.haptic('tick'); run(); };
    return b;
  }

  /* ------------------------------------------------ title */
  title(p: Progress, resumeAt: { time: number; hero: HeroId } | null) {
    const heroes = Object.keys(HEROES) as HeroId[];
    let hero = p.data.hero, stage = p.data.stage, endless = false;
    const face = el('div', 'fw-hero'), info = el('div', 'fw-hero-info'), stages = el('div', 'fw-stages'), go = el('div', 'fw-go');
    const turn = (d: number) => { hero = heroes[(heroes.indexOf(hero) + d + heroes.length) % heroes.length]; draw(); if (p.hasHero(hero)) this.act.look(hero, stage); };
    const draw = () => {
      const open = p.hasHero(hero), H = HEROES[hero], quest = Object.values(QUESTS).find((q) => q.hero === hero);
      face.replaceChildren(portrait(hero, !open));
      info.replaceChildren(
        el('h3', '', open ? H.name : '???'),
        open ? el('p', 'fw-line', H.line) : el('p', 'fw-line', el('span', '', `${quest!.text} (${Math.min(quest!.goal, Math.floor(quest!.read(p.data.totals, p.data.best)))}/${quest!.goal})`)),
        open ? el('p', 'fw-bonus', icon(H.weapon, 1), ` ${WEAPONS[H.weapon].name}. ${H.bonusText}.`) : null as never);
      stages.replaceChildren(...STAGE_ORDER.map((s, i) => {
        const free = p.hasStage(s), b = this.button([free ? null : icon('schloss', 1), STAGES[s].name], `fw-stage${s === stage ? ' on' : ''}`, () => {
          if (!free) { this.toast(`Beruhige zuerst: ${STAGES[STAGE_ORDER[i - 1]].name}`); return; }
          stage = s; endless = false; this.act.look(p.hasHero(hero) ? hero : p.data.hero, stage); draw();
        });
        b.setAttribute('aria-pressed', String(s === stage));
        if (!free) b.classList.add('shut');
        return b;
      }));
      const start = this.button(resumeAt ? 'Neue Nacht' : 'Los geht’s', `key${resumeAt ? ' quiet' : ''}`, () => this.act.start({ hero, stage, endless }));
      start.disabled = !open;
      go.replaceChildren(...[
        p.data.best.won.includes(stage) ? this.button(endless ? 'Endlose Nacht: an' : 'Endlose Nacht: aus', `fw-toggle${endless ? ' on' : ''}`, () => { endless = !endless; draw(); }) : el('p', 'fw-line', STAGES[stage].line),
        resumeAt ? this.button(`Weiter wachen (${clock(resumeAt.time)})`, 'key', () => this.act.resume()) : null,
        start].filter((x) => x !== null));
    };
    const ready = Object.keys(PERMS).filter((id) => p.canBuy(id as PermId)).length, dust = el('span', 'fw-dust', icon('staub', 1), String(p.data.dust));
    const back = el('a', 'fw-back', 'Setzkasten'); back.href = '/';
    const s = el('section', 'fw-title',
      el('header', '', back, dust),
      el('h2', 'fw-logo', ...[...'Funkelwacht'].map((c, i) => { const x = el('span', '', c); x.style.setProperty('--d', String(i)); return x; })),
      el('div', 'fw-pick', this.button('‹', 'fw-turn', () => turn(-1)), face, this.button('›', 'fw-turn', () => turn(1))), info,
      el('div', 'fw-bottom', stages, go, el('nav', 'fw-nav',
        this.button([icon('schein', 1), 'Werkstatt', ready ? el('b', 'fw-badge', String(ready)) : null], 'fw-small', () => this.workshop(p, () => this.title(p, resumeAt))),
        this.button([icon('klee', 1), 'Aufgaben'], 'fw-small', () => this.quests(p, () => this.title(p, resumeAt))))));
    (s.querySelectorAll('.fw-turn')[0] as HTMLElement).ariaLabel = 'Vorherige Figur'; (s.querySelectorAll('.fw-turn')[1] as HTMLElement).ariaLabel = 'Nächste Figur';
    let x0 = 0;
    face.addEventListener('pointerdown', (e) => { x0 = e.clientX; face.setPointerCapture(e.pointerId); });
    face.addEventListener('pointerup', (e) => { const d = e.clientX - x0; if (Math.abs(d) > 24) turn(d < 0 ? 1 : -1); });
    draw();
    this.show(s);
    this.onKey = (k) => { if (k === 'ArrowLeft' || k === 'KeyA') turn(-1); if (k === 'ArrowRight' || k === 'KeyD') turn(1); };
  }

  /** How far the feet of the big portrait stand above the middle of the screen, in game pixels. */
  portraitLift(css: number) {
    if (this.lift === null) { const f = this.screen?.querySelector('.fw-hero')?.getBoundingClientRect(); this.lift = f ? (window.innerHeight / 2 - (f.top + f.height / 2) - 60) / css : 0; }
    return this.lift;
  }
  private lift: number | null = null;

  private panel(name: string, dust: number | null, body: HTMLElement, done: () => void) {
    this.show(el('section', 'fw-panel', el('header', '', el('h2', '', name), dust === null ? null : el('span', 'fw-dust', icon('staub', 1), String(dust))), body, this.button('Zurück', 'key quiet', done, 'back')));
    this.onKey = (k) => { if (k === 'Escape') done(); };
  }

  private workshop(p: Progress, done: () => void, scroll = 0) {
    const list = el('div', 'fw-list', ...(Object.keys(PERMS) as PermId[]).map((id) => {
      const d = PERMS[id], n = p.data.perms[id] ?? 0, full = n >= d.costs.length, cost = d.costs[n];
      const b = el('button', `fw-row${full ? ' full' : p.canBuy(id) ? ' can' : ''}`, icon(d.icon as Icon, 1.5), el('span', 'fw-text', el('strong', '', d.name), el('small', '', d.text), el('span', 'fw-pips', ...d.costs.map((_, i) => el('i', i < n ? 'on' : '')))), full ? el('em', '', 'Voll') : el('em', '', icon('staub', 1), String(cost)));
      b.type = 'button'; b.disabled = full;
      b.onclick = () => { if (this.act.buy(id)) { this.act.sound('buy'); this.haptic('bump'); this.workshop(p, done, list.scrollTop); } else { this.act.sound('nope'); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); } };
      return b;
    }));
    this.panel('Werkstatt', p.data.dust, list, done);
    list.scrollTop = scroll;
  }

  private quests(p: Progress, done: () => void) {
    this.panel('Aufgaben', null, el('div', 'fw-list', ...Object.entries(QUESTS).sort(([a], [b]) => Number(p.data.done.includes(a)) - Number(p.data.done.includes(b))).map(([id, q]) => {
      const ok = p.data.done.includes(id), v = ok ? q.goal : Math.min(q.goal, Math.floor(q.read(p.data.totals, p.data.best))), bar = el('span', 'fw-bar', el('i')); (bar.firstChild as HTMLElement).style.width = `${(v / q.goal) * 100}%`;
      return el('div', `fw-row${ok ? ' full' : ''}`, icon(q.hero ? 'herz' : ok ? 'klee' : 'stern', 1.5), el('span', 'fw-text', el('strong', '', q.text), q.hero ? el('small', '', `Weckt ${HEROES[q.hero].name}`) : null, bar), el('em', '', ok ? 'Geschafft' : `${v}/${q.goal}`));
    })), done);
  }

  /* ------------------------------------------------ during a night */
  hud(on: boolean) {
    this.hudEl?.remove(); this.hudEl = null; this.shown = {};
    if (!on) return;
    const b = (this.bits = { xp: el('i'), level: el('b', 'fw-level'), time: el('b', 'fw-time'), sleep: el('span'), dust: el('span'), boss: el('div', 'fw-boss', el('span'), el('div', '', el('i'))), gifts: el('div', 'fw-gifts'), nova: el('button', 'fw-nova', icon('funke', 2)) });
    const nova = b.nova as HTMLButtonElement; nova.type = 'button'; nova.ariaLabel = 'Funkelstoß'; b.boss.hidden = true;
    nova.addEventListener('pointerdown', (e) => { e.preventDefault(); this.act.nova(); });
    nova.addEventListener('click', (e) => { if (e.detail === 0) this.act.nova(); });
    this.hudEl = el('div', 'fw-hud', el('div', 'fw-xp', b.xp), el('div', 'fw-stats', b.level, el('span', '', icon('staub', 1), b.dust), b.time, el('span', 'fw-zzz', b.sleep)), b.gifts, b.boss, nova);
    this.root.prepend(this.hudEl);
  }
  private put(key: string, v: string, f: (v: string) => void) { if (this.shown[key] !== v) { this.shown[key] = v; f(v); } }
  tick(w: World) {
    const b = this.bits;
    if (!this.hudEl) return;
    this.put('xp', (Math.min(1, w.xp / w.need()) * 100).toFixed(1), (v) => (b.xp.style.width = `${v}%`));
    this.put('level', `Stufe ${w.level}`, (v) => (b.level.textContent = v));
    this.put('time', clock(w.time), (v) => { b.time.textContent = v; b.time.classList.toggle('late', !w.setup.endless && w.time > NIGHT - 20 && w.time < NIGHT); });
    this.put('sleep', String(w.sleep), (v) => (b.sleep.textContent = `${v} zZ`));
    this.put('dust', String(w.dust), (v) => (b.dust.textContent = v));
    const full = w.nova >= NOVA_COST;
    this.put('nova', String(Math.round((w.nova / NOVA_COST) * 24)), (v) => { b.nova.style.setProperty('--fill', `${(Number(v) / 24) * 100}%`); b.nova.classList.toggle('full', full); });
    this.put('gifts', JSON.stringify([w.weapons.map((x) => [x.id, x.level]), w.passives]), () => b.gifts.replaceChildren(
      el('div', '', ...w.weapons.map((x) => { const i = icon(x.id, 0.75); if (x.level > TOP_LEVEL) i.classList.add('evo'); return i; })), el('div', '', ...w.passives.map((x) => icon(x.id, 0.75)))));
    this.put('boss', w.boss ? (Math.max(0, w.boss.hp / w.boss.maxHp) * 100).toFixed(1) : '', (v) => { b.boss.hidden = !v; if (v) (b.boss.lastChild!.firstChild as HTMLElement).style.width = `${v}%`; });
  }
  bossName(name: string) { (this.bits.boss?.firstChild as HTMLElement | null)?.replaceChildren(name); }
  toast(text: string, seconds = 2.6) {
    clearTimeout(this.toastTimer);
    this.toastEl.textContent = text; this.toastEl.classList.add('on');
    this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove('on'), seconds * 1000);
  }

  /* ------------------------------------------------ choices */
  private card(o: Offer, w: World, run: (() => void) | null, i: number) {
    const pair = o.kind === 'weapon' ? WEAPONS[o.id].pair : null, own = pair && w.passives.some((p) => p.id === pair);
    const feeds = o.kind === 'passive' ? w.weapons.find((x) => WEAPONS[x.id].pair === o.id && x.level <= TOP_LEVEL) : null;
    const tag = o.kind === 'evo' ? 'Erstrahlt!' : o.kind === 'heal' || o.kind === 'dust' ? '' : o.level === 1 ? 'Neu' : `Stufe ${o.level}`;
    const hint = o.kind === 'weapon' && pair ? el('span', `fw-pair${own ? ' own' : ''}`, 'Erstrahlt mit', icon(pair, 1)) : feeds ? el('span', 'fw-pair own', 'Lässt erstrahlen:', icon(feeds.id, 1)) : null;
    const kids: Kid[] = [icon(offerIcon(o), 2), el('span', 'fw-text', el('strong', '', offerName(o)), el('small', '', offerText(o)), hint), tag && el('em', '', tag)];
    const c = el(run ? 'button' : 'div', `fw-card ${o.kind}`, ...kids);
    c.style.setProperty('--d', String(i));
    if (run) c.onclick = run;
    return c;
  }
  choose(w: World, offers: Offer[], pick: (o: Offer) => void, reroll: () => void) {
    // The thumb is usually still steering when this opens, so ignore the first moment.
    const born = performance.now(); let done = false;
    const take = (o: Offer, c?: HTMLElement) => { if (done || performance.now() - born < 380) return; done = true; this.haptic('bump'); c?.classList.add('taken'); s.classList.add('leaving'); setTimeout(() => pick(o), 170); };
    const cards = offers.map((o, i) => { const c = this.card(o, w, () => take(o, c), i); return c; });
    const again = this.button([icon('wuerfel', 1), `Neu würfeln (${w.rerolls})`], 'fw-small', () => { if (!done && w.rerolls > 0) { done = true; reroll(); } });
    again.disabled = w.rerolls < 1;
    const s = el('section', 'fw-choose', el('div', 'fw-choose-top', el('h2', '', w.pending > 1 ? `${w.pending} Geschenke warten` : 'Such dir etwas aus'), el('p', '', `Stufe ${w.level - w.pending + 1}`)), el('div', 'fw-cards', ...cards), again);
    this.show(s);
    this.onKey = (k) => { const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(k); if (i >= 0 && offers[i]) take(offers[i], cards[i]); };
  }
  chest(w: World, gifts: Offer[], done: () => void) {
    const born = performance.now(), b = this.button('Danke!', 'key', () => { if (performance.now() - born > 600) done(); });
    this.show(el('section', 'fw-choose fw-chest', el('div', 'fw-choose-top', el('div', 'fw-chest-icon', icon('truhe', 4)), el('h2', '', gifts.some((g) => g.kind === 'evo') ? 'Etwas erstrahlt!' : 'Eine Schatztruhe')), el('div', 'fw-cards', ...gifts.map((o, i) => this.card(o, w, null, i + 2))), b));
    this.onKey = (k) => { if (k === 'Enter' || k === 'Space') b.click(); };
  }

  over(w: World, o: { won: boolean; dust: number; quests: string[]; opened: string | null }, again: () => void, home: () => void) {
    const born = performance.now(), guard = (f: () => void) => () => { if (performance.now() - born > 700) f(); };
    const row = (a: string, b: string) => el('div', '', el('dt', '', a), el('dd', '', b));
    this.show(el('section', `fw-over${o.won ? ' won' : ''}`,
      el('div', 'fw-over-top', portrait(w.setup.hero), el('h2', '', o.won ? 'Die Nacht ist hell' : 'Licht aus'), el('p', '', o.won ? `${STAGES[w.setup.stage].name} schläft jetzt friedlich.` : ['Morgen brennt die Laterne wieder.', 'Ein Kakao, und dann noch einmal.', 'Die Grummel winken dir zum Abschied.'][w.sleep % 3])),
      el('dl', 'fw-tally', row('Gewacht', clock(w.time)), row('Eingeschlafen', String(w.sleep)), row('Laternen', `${w.lit}/6`), row('Stufe', String(w.level))),
      el('p', 'fw-gain', icon('staub', 1.5), `+${o.dust} Sternenstaub`),
      o.opened ? el('p', 'fw-news', o.opened) : null,
      ...o.quests.map((q) => el('p', 'fw-news', `${QUESTS[q].text}: geschafft! +${QUESTS[q].dust}${QUESTS[q].hero ? `, ${HEROES[QUESTS[q].hero].name} wacht mit` : ''}`)),
      el('div', 'fw-over-keys', this.button('Noch eine Nacht', 'key', guard(again)), this.button('Zur Übersicht', 'key quiet', guard(home), 'back'))));
  }
}
