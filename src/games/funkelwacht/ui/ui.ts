import './ui.css';
import iconsUrl from '../art/icons.png?url';
import fox from '../art/held-fox.png?url';
import rabbit from '../art/held-rabbit.png?url';
import hedgehog from '../art/held-hedgehog.png?url';
import frog from '../art/held-frog.png?url';
import cat from '../art/held-cat.png?url';
import owl from '../art/held-owl.png?url';
import type { Atlas } from '@kit';
import { BONDS, DREAMS, FOES, FRIENDS, HEROES, LORE, MOONS, MOON_RULES, NIGHT, NOVAS, PASSIVES, PERMS, QUESTS, STAGES, STAGE_ORDER, TOP_LEVEL, WEAPONS, type FoeId, type HeroId, type PermId, type StageId, type WeaponId, type WeaponStats } from '../sim/data';
import { NOVA_COST, type Offer, type RunSetup, type World } from '../sim/world';
import { DAILY_DUST, nightOfTheDay, today, type Progress } from '../progress';
import { CHAPTERS, type Chapter } from '../story';
import { ICONS, type Icon } from './icons';

const PORTRAIT: Record<HeroId, string> = { fox, rabbit, hedgehog, frog, cat, owl };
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

export function offerIcon(o: Offer): Icon { return o.kind === 'heal' ? 'herz' : o.kind === 'dust' ? 'staub' : o.kind === 'dream' ? (DREAMS[o.id].icon as Icon) : (o.id as Icon); }
export function offerName(o: Offer) {
  return o.kind === 'heal' ? 'Verschnaufpause' : o.kind === 'dust' ? 'Sternenstaub' : o.kind === 'dream' ? DREAMS[o.id].name : o.kind === 'evo' ? WEAPONS[o.id].evo.name : o.kind === 'weapon' ? WEAPONS[o.id].name : PASSIVES[o.id].name;
}
const WORDS: Record<keyof WeaponStats, (a: number, b: number) => string> = {
  dmg: (a, b) => `Schaden ${nice(a)} auf ${nice(b)}`, n: (a, b) => `+${b - a} Stück`, cd: (a, b) => `${Math.round((a / b - 1) * 100)} % schneller bereit`, area: (a, b) => `${Math.round((b / a - 1) * 100)} % größer`,
  pierce: () => 'Fliegt durch mehr Grummel', lasting: (a, b) => `${Math.round((b / a - 1) * 100)} % länger`, speed: (a, b) => `${Math.round((b / a - 1) * 100)} % flotter`,
};
/** What a card promises, worked out from the level table so text and numbers cannot drift apart. */
export function offerText(o: Offer) {
  if (o.kind === 'heal') return 'Heilt 40 Herzkraft';
  if (o.kind === 'dust') return '15 Sternenstaub für die Werkstatt';
  if (o.kind === 'dream') return DREAMS[o.id].text;
  if (o.kind === 'evo') return WEAPONS[o.id].evo.text;
  if (o.kind === 'passive') return PASSIVES[o.id].text;
  if (o.level === 1) return WEAPONS[o.id].text;
  const a = WEAPONS[o.id].levels[o.level - 2], b = WEAPONS[o.id].levels[o.level - 1];
  return (Object.keys(WORDS) as (keyof WeaponStats)[]).filter((k) => a[k] !== b[k]).map((k) => WORDS[k](a[k], b[k])).join(', ');
}

const hearts = (points: number) => {
  const n = BONDS.filter((b) => points >= b.need).length, h = el('span', 'fw-hearts', ...BONDS.map((b, i) => { const e = el('i', i < n ? 'on' : ''); if (i === n) e.style.setProperty('--part', `${Math.round(((points - (BONDS[i - 1]?.need ?? 0)) / (b.need - (BONDS[i - 1]?.need ?? 0))) * 100)}%`); return e; }));
  h.setAttribute('role', 'img'); h.ariaLabel = `${n} von 5 Herzen`;
  return h;
};

/** What stands around in the story, far to near. */
const BACKDROP: Record<StageId, string[]> = { garten: ['baum-a', 'baum-b'], moor: ['baum-c', 'zelt-moor'], gipfel: ['schneetanne', 'iglu'], strand: ['palme', 'sandburg'], wolken: ['wolkenbaum', 'wolkenschloss'], mond: ['mondbaum-b', 'standuhr'] };

export interface Actions {
  sound(kind: 'tap' | 'back' | 'nope' | 'buy' | 'page'): void;
  start(o: Omit<RunSetup, 'perms'> & { perms?: RunSetup['perms'] }): void;
  resume(): void;
  look(hero: HeroId, stage: StageId): void;
  /** The hero at this point of the title picture. */
  touch(x: number, y: number): HeroId | null;
  buy(id: PermId): boolean;
  befriend(id: FoeId | null): void;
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

  constructor(private root: HTMLElement, private atlas: Atlas, private act: Actions, private haptic: (k: 'tick' | 'bump') => void) {
    root.style.setProperty('--icons', `url(${iconsUrl})`);
    root.style.setProperty('--icon-count', String(ICONS.length));
    this.toastEl.setAttribute('role', 'status');
    root.append(this.toastEl);
  }

  private show(e: HTMLElement | null) { this.hearth = null; this.screen?.remove(); this.screen = e; this.onKey = null; if (e) this.root.append(e); }
  close() { this.show(null); }
  private button(label: string | Kid[], cls: string, run: () => void, sound: 'tap' | 'back' | null = 'tap') {
    const b = el('button', cls, ...(Array.isArray(label) ? label : [label]));
    b.type = 'button';
    b.onclick = () => { if (sound) this.act.sound(sound); this.haptic('tick'); run(); };
    return b;
  }

  /* ------------------------------------------------ title */
  hero: HeroId = 'fox';
  title(p: Progress, resumeAt: { time: number; hero: HeroId } | null) {
    const heroes = Object.keys(HEROES) as HeroId[], back0 = () => this.title(p, resumeAt);
    const played = p.data.daily.day === today();
    let stage = p.data.stage, endless = false, moon = 0;
    this.hero = p.data.hero;
    const face = el('div', 'fw-hero'), info = el('div', 'fw-hero-info'), place = el('div', 'fw-place'), go = el('div', 'fw-go');
    const choose = (h: HeroId) => { this.hero = h; this.act.look(h, stage); draw(); };
    const turn = (d: number) => choose(heroes[(heroes.indexOf(this.hero) + d + heroes.length) % heroes.length]);
    const travel = (d: number) => { stage = STAGE_ORDER[(STAGE_ORDER.indexOf(stage) + d + STAGE_ORDER.length) % STAGE_ORDER.length]; endless = false; moon = 0; this.act.look(this.hero, stage); draw(); };
    const step = (label: string, sign: string, run: () => void) => { const b = this.button(sign, 'fw-turn', run); b.ariaLabel = label; return b; };
    const draw = () => {
      const { hero } = this, open = p.hasHero(hero), free = p.hasStage(stage), H = HEROES[hero], quest = Object.values(QUESTS).find((q) => q.hero === hero), points = p.data.bond[hero] ?? 0;
      face.replaceChildren(portrait(hero, !open));
      if (open) { const b = this.button([hearts(points)], 'fw-bond', () => this.bond(p, hero, back0)); b.ariaLabel = `Herzen von ${H.name}`; info.replaceChildren(el('h3', '', H.name, b), el('p', 'fw-bonus', icon(H.weapon, 1), ` ${WEAPONS[H.weapon].name}. ${H.bonusText}.`), el('p', 'fw-bonus burst', el('b', '', `${NOVAS[hero].name}: `), NOVAS[hero].text)); }
      else info.replaceChildren(el('h3', '', '???'), el('p', 'fw-line', `${quest!.text} (${Math.min(quest!.goal, Math.floor(quest!.read(p.data.totals, p.data.best)))}/${quest!.goal})`));
      const i = STAGE_ORDER.indexOf(stage), dots = el('span', 'fw-dots', ...STAGE_ORDER.map((s) => el('i', `${s === stage ? 'on' : ''}${p.data.best.won.includes(s) ? ' won' : ''}${p.hasStage(s) ? '' : ' shut'}`)));
      place.replaceChildren(step('Vorheriger Ort', '‹', () => travel(-1)), el('div', free ? '' : 'shut', el('strong', '', free ? null : icon('schloss', 0.75), STAGES[stage].name), el('small', '', free ? STAGES[stage].line : `Beruhige zuerst: ${STAGES[STAGE_ORDER[i - 1]].name}`), dots), step('Nächster Ort', '›', () => travel(1)));
      const start = this.button(resumeAt ? 'Neue Nacht' : 'Los geht’s', `key${resumeAt ? ' quiet' : ''}`, () => this.act.start({ hero, stage, endless, moon, pal: p.data.pal, perms: {} }));
      start.disabled = !open || !free;
      go.replaceChildren(...[
        p.data.best.won.includes(stage) ? el('div', 'fw-modes',
          this.button([icon('mond', 1), el('span', '', el('strong', '', MOONS[moon]), el('small', '', MOON_RULES[moon]))], `fw-toggle${moon ? ' on' : ''}`, () => { moon = (moon + 1) % (p.topMoon(stage) + 1); draw(); }),
          this.button([el('b', 'fw-check', endless ? '✓' : ''), 'Endlos'], `fw-toggle${endless ? ' on' : ''}`, () => { endless = !endless; draw(); })) : null,
        resumeAt ? el('div', 'fw-pair-keys', this.button(`Weiter wachen (${clock(resumeAt.time)})`, 'key', () => this.act.resume()), start) : start].filter((x) => x !== null));
    };
    const pal = p.data.pal, near = p.friends().length;
    const friend = this.button([pal ? this.picture(FOES[pal].sheet, 40) : el('b', '', '+'), el('small', '', pal ? FRIENDS[pal]!.name : 'Freund')], `fw-pal${pal ? '' : ' none'}`, () => this.pals(p, back0));
    friend.ariaLabel = pal ? `Freund: ${FRIENDS[pal]!.name}` : 'Freund aussuchen'; if (near) friend.append(el('i', '', String(near)));
    const ready = Object.keys(PERMS).filter((id) => p.canBuy(id as PermId)).length, dust = el('span', 'fw-dust', icon('staub', 1), String(p.data.dust));
    const back = el('a', 'fw-back', 'Setzkasten'); back.href = '/';
    const tab = (i: Icon, name: string, badge: string | null, open: () => void, cls = '') => this.button([icon(i, 1), name, badge ? el('b', 'fw-badge', badge) : null], `fw-small${cls}`, open);
    const s = el('section', 'fw-title',
      el('header', '', back, dust),
      el('h2', 'fw-logo', ...[...'Funkelwacht'].map((c, i) => { const x = el('span', '', c); x.style.setProperty('--d', String(i)); return x; })),
      el('div', 'fw-pick', step('Vorherige Figur', '‹', () => turn(-1)), face, step('Nächste Figur', '›', () => turn(1)), friend), info,
      el('div', 'fw-bottom', place, go, el('nav', 'fw-nav',
        tab('schein', 'Werkstatt', ready ? String(ready) : null, () => this.workshop(p, back0)), tab('klee', 'Aufgaben', null, () => this.quests(p, back0)), tab('buch', 'Traumbuch', null, () => this.book(p, back0)), tab('stern', 'Heute', played ? null : '!', () => this.daily(p, back0), ' fw-daily'))));
    let x0 = 0;
    face.addEventListener('pointerdown', (e) => { x0 = e.clientX; face.setPointerCapture(e.pointerId); });
    face.addEventListener('pointerup', (e) => { const d = e.clientX - x0; if (Math.abs(d) > 24) { turn(d < 0 ? 1 : -1); return; } const h = this.act.touch(e.clientX, e.clientY); if (h) { this.act.sound('tap'); this.haptic('tick'); choose(h); } });
    draw();
    this.show(s);
    this.onKey = (k) => { if (k === 'ArrowLeft' || k === 'KeyA') turn(-1); if (k === 'ArrowRight' || k === 'KeyD') turn(1); if (k === 'ArrowUp' || k === 'KeyW') travel(1); if (k === 'ArrowDown' || k === 'KeyS') travel(-1); };
  }

  /** Where the fire burns behind the big portrait, away from the middle of the screen in game pixels. */
  fireplace(css: number) {
    if (this.hearth) return this.hearth;
    const f = this.screen?.querySelector('.fw-pick')?.getBoundingClientRect(), logo = this.screen?.querySelector('.fw-logo')?.getBoundingClientRect();
    const at = f ? { dx: (f.left + f.width * 0.63 - window.innerWidth / 2) / css, dy: (f.top + f.height * 0.72 - window.innerHeight / 2) / css, room: (f.top + f.height * 0.72 - (logo?.bottom ?? 0)) / css } : { dx: 26, dy: -40, room: 0 };
    if (f) this.hearth = at;
    return at;
  }
  private hearth: { dx: number; dy: number; room: number } | null = null;

  /** What a hero gives back for the nights you spent together. */
  private bond(p: Progress, hero: HeroId, done: () => void) {
    const points = p.data.bond[hero] ?? 0, n = p.rank(hero), next = BONDS[n];
    this.panel(HEROES[hero].name, null, el('div', 'fw-list',
      el('div', 'fw-day-top', portrait(hero), el('div', '', el('h3', '', n ? BONDS[n - 1].name : 'Noch ganz neu'), hearts(points), el('p', '', next ? `Noch ${next.need - points} Punkte bis zum nächsten Herz` : 'Mehr Herz geht nicht.'))),
      el('p', 'fw-note', 'Jede gewachte Minute, jede Laterne und jede ruhige Nacht bringt euch näher zusammen.'),
      ...BONDS.map((b, i) => el('div', `fw-row${i < n ? ' can' : ' shut'}`, icon('herz', 1.5), el('span', 'fw-text', el('strong', '', b.name), el('small', '', b.text)), el('em', '', i < n ? 'Da' : `${b.need}`)))), done);
  }

  /** The story: a big picture, a paper with words, a tap for the next one. */
  story(c: Chapter, hero: HeroId, done: () => void) {
    let i = 0, over = false;
    const pic = el('div', 'fw-tale-pic'), name = el('strong', ''), text = el('p', ''), dots = el('span', 'fw-dots'), born = () => performance.now(); let shown = 0;
    const end = () => { if (!over) { over = true; done(); } };
    const page = () => {
      const g = c.pages[i], who = g.who; shown = born();
      pic.replaceChildren(who === 'hero' ? portrait(hero) : this.picture(who, 230, 5)); pic.classList.remove('in'); void pic.offsetWidth; pic.classList.add('in');
      name.textContent = who === 'hero' ? HEROES[hero].name : who in LORE ? LORE[who as FoeId][0] : c.name; text.textContent = g.text; text.classList.toggle('song', !!g.song);
      dots.replaceChildren(...c.pages.map((_, k) => el('i', k === i ? 'on' : k < i ? 'won' : '')));
    };
    const next = () => { if (born() - shown < 260) return; this.act.sound('page'); this.haptic('tick'); if (++i >= c.pages.length) end(); else page(); };
    const box = el('button', 'fw-tale-box', name, text, dots); box.type = 'button';
    const skip = this.button('Überspringen', 'fw-tale-skip', end, 'back'), s = el('section', `fw-tale at-${c.stage}`, el('header', '', el('h2', '', c.name), skip), el('div', 'fw-tale-land', ...BACKDROP[c.stage].map((p) => this.picture(p, 170, 3))), pic, box);
    s.onclick = (e) => { if (e.target !== skip) next(); };
    page(); this.show(s);
    this.onKey = (k) => { if (k === 'Enter' || k === 'Space' || k === 'ArrowRight') next(); if (k === 'Escape') end(); };
  }

  private panel(name: string, dust: number | null, body: HTMLElement, done: () => void) {
    this.show(el('section', 'fw-panel', el('header', '', el('h2', '', name), dust === null ? null : el('span', 'fw-dust', icon('staub', 1), String(dust))), body, this.button('Zurück', 'key quiet', done, 'back')));
    this.onKey = (k) => { if (k === 'Escape') done(); };
  }

  /** Everybody who can come along, and how close the others are. */
  private pals(p: Progress, done: () => void) {
    const list = el('div', 'fw-list', el('p', 'fw-note', 'Wer oft genug in den Schlaf geleuchtet wurde, wird dein Freund und kommt mit in die Nacht.'));
    const row = (id: FoeId | null) => {
      const F = id && FRIENDS[id]!, ok = !id || p.isFriend(id), n = id ? p.data.book[id] ?? 0 : 0, on = p.data.pal === id, bar = el('span', 'fw-bar', el('i'));
      if (F) (bar.firstChild as HTMLElement).style.width = `${Math.min(1, n / F.need) * 100}%`;
      const b = this.button([el('span', `fw-face${n || !id ? '' : ' unknown'}`, id ? this.picture(FOES[id].sheet, 48) : el('b', '', '–')), el('span', 'fw-text', el('strong', '', F ? (ok ? F.name : LORE[id!][0]) : 'Allein losziehen'), el('small', '', F ? (ok ? F.text : n ? `Noch ${F.need - n} Mal in den Schlaf leuchten` : 'Noch nie getroffen') : 'Auch schön.'), ok ? null : bar), el('em', '', on ? 'Dabei' : '')], `fw-row${on ? ' can' : ok ? '' : ' shut'}`, () => {
        if (!ok) { this.toast(F ? `${LORE[id!][0]} kennt dich noch nicht gut genug` : ''); return; }
        this.act.befriend(id); done();
      });
      return b;
    };
    list.append(row(null), ...(Object.keys(FRIENDS) as FoeId[]).sort((a, b) => Number(p.isFriend(b)) - Number(p.isFriend(a))).map(row));
    this.panel('Freunde', null, list, done);
  }

  /** The night of the day: everything is given, only the walking is yours. */
  private daily(p: Progress, done: () => void) {
    const day = today(), n = nightOfTheDay(day, STAGE_ORDER.filter((s) => p.hasStage(s))), d = p.data.daily, played = d.day === day, D = DREAMS[n.daily!.dream], g = n.daily!.gift, W = WEAPONS[HEROES[n.hero].weapon];
    const line = (i: Icon, a: string, b: string) => el('div', 'fw-row', icon(i, 1.5), el('span', 'fw-text', el('strong', '', a), el('small', '', b)));
    this.panel('Nacht des Tages', null, el('div', 'fw-list fw-day',
      el('div', 'fw-day-top', portrait(n.hero), el('div', '', el('h3', '', `${HEROES[n.hero].name} wacht`), el('p', '', STAGES[n.stage].name), el('p', 'fw-bonus', played ? `Heute dein Bestes: ${d.best.toLocaleString('de')} Punkte` : `Erste Runde heute: +${DAILY_DUST} Sternenstaub`), d.row > 1 && (played || d.row) ? el('p', '', `${d.row} Tage hintereinander`) : null)),
      line(HEROES[n.hero].weapon, W.name, `Damit fängt ${HEROES[n.hero].name} an.`), line(g, `${WEAPONS[g].name}, Stufe 3`, WEAPONS[g].text), line(D.icon as Icon, `Traum: ${D.name}`, D.text),
      this.button(played ? 'Noch einmal versuchen' : 'Los geht’s', 'key', () => this.act.start({ ...n, pal: p.data.pal }))), done);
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

  /** One frame of a sheet as a still picture. */
  private picture(sheet: string, size: number, most = 3) {
    const { json, color } = this.atlas, { clips } = json.sheets[sheet], f = (clips.move ?? clips.idle).frames[0][0] * 6, [x, y, w, h] = json.frames.slice(f, f + 4), c = document.createElement('canvas'), z = Math.min(most, size / Math.max(w, h)), k = z >= 1 ? Math.floor(z) : z;
    c.width = w; c.height = h; c.style.width = `${w * k}px`; c.style.height = `${h * k}px`;
    c.getContext('2d')!.drawImage(color, x, y, w, h, 0, 0, w, h);
    return c;
  }
  private book(p: Progress, done: () => void) {
    const foes = Object.keys(FOES) as FoeId[], gifts = Object.keys(WEAPONS) as WeaponId[], note = el('p', 'fw-note', 'Tippe etwas an, um mehr zu erfahren.');
    const cell = (known: boolean, pic: Node, name: string, count: string, text: string) => {
      const b = this.button([pic, el('small', '', known ? name : '???'), el('em', '', known ? count : '')], `fw-cell${known ? '' : ' unknown'}`, () => { note.replaceChildren(el('strong', '', known ? `${name}. ` : 'Noch nicht entdeckt. '), `${known ? text : 'Wer weiß, wer sich da versteckt.'}`); });
      b.ariaLabel = known ? name : 'Noch nicht entdeckt';
      return b;
    };
    const met = foes.filter((f) => p.data.book[f]).length;
    const list = el('div', 'fw-list fw-book',
      el('h3', '', `Schläfer ${met}/${foes.length}`),
      el('div', 'fw-grid', ...foes.map((f) => { const n = p.data.book[f] ?? 0; return cell(n > 0, this.picture(FOES[f].sheet, 60), LORE[f][0], n.toLocaleString('de'), LORE[f][1] + (FRIENDS[f] && !p.isFriend(f) ? ` Wird nach ${FRIENDS[f]!.need} Mal dein Freund.` : '')); })),
      el('h3', '', `Erstrahlte Gaben ${p.data.shone.length}/${gifts.length}`),
      el('div', 'fw-grid', ...gifts.map((g) => { const W = WEAPONS[g], on = p.data.shone.includes(g); return cell(on, icon(g, 2), W.evo.name, '', `${W.evo.text} Entsteht aus ${W.name} und ${PASSIVES[W.pair].name}.`); })));
    const told = Object.entries(CHAPTERS).filter(([id]) => p.data.told.includes(id));
    if (told.length) list.prepend(el('h3', '', `Geschichte ${told.length}/${Object.keys(CHAPTERS).length}`), el('div', 'fw-chapters', ...told.map(([, c]) => this.button([c.name], 'fw-small', () => this.story(c, p.data.hero, () => this.book(p, done))))));
    list.append(el('h3', '', 'Träume'), el('div', 'fw-grid', ...Object.values(DREAMS).map((D) => cell(true, icon(D.icon as Icon, 2), D.name, '', D.text))));
    this.panel('Traumbuch', null, el('div', 'fw-pages', list, note), done);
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
    this.put('gifts', JSON.stringify([w.weapons.map((x) => [x.id, x.level]), w.passives, w.dreams]), () => b.gifts.replaceChildren(
      el('div', '', ...w.weapons.map((x) => { const i = icon(x.id, 0.75); if (x.level > TOP_LEVEL) i.classList.add('evo'); return i; })), el('div', '', ...w.passives.map((x) => icon(x.id, 0.75))), el('div', 'dreams', ...w.dreams.map((x) => icon(DREAMS[x].icon as Icon, 0.75)))));
    this.put('boss', w.boss ? (Math.max(0, w.boss.hp / w.boss.maxHp) * 100).toFixed(1) : '', (v) => { b.boss.hidden = !v; if (v) (b.boss.lastChild!.firstChild as HTMLElement).style.width = `${v}%`; });
  }
  bossName(name: string) { (this.bits.boss?.firstChild as HTMLElement | null)?.replaceChildren(name); }
  toast(text: string, seconds = 2.6) {
    clearTimeout(this.toastTimer);
    this.toastEl.textContent = text; this.toastEl.classList.add('on');
    this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove('on'), seconds * 1000);
  }

  /** Name plate while the camera looks at the boss. */
  intro(name: string) {
    this.hush();
    const e = el('div', 'fw-intro', el('p', '', el('strong', '', name), 'ist aufgewacht'));
    this.root.append(e); setTimeout(() => e.remove(), 2350);
  }
  hush() { clearTimeout(this.toastTimer); this.toastEl.classList.remove('on'); }

  /* ------------------------------------------------ choices */
  private card(o: Offer, w: World, run: (() => void) | null, i: number) {
    const pair = o.kind === 'weapon' ? WEAPONS[o.id].pair : null, own = pair && w.passives.some((p) => p.id === pair);
    const feeds = o.kind === 'passive' ? w.weapons.find((x) => WEAPONS[x.id].pair === o.id && x.level <= TOP_LEVEL) : null;
    const tag = o.kind === 'evo' ? 'Erstrahlt!' : o.kind === 'dream' ? 'Traum' : o.kind === 'heal' || o.kind === 'dust' ? '' : o.level === 1 ? 'Neu' : `Stufe ${o.level}`;
    const hint = o.kind === 'weapon' && pair ? el('span', `fw-pair${own ? ' own' : ''}`, 'Erstrahlt mit', icon(pair, 1)) : feeds ? el('span', 'fw-pair own', 'Lässt erstrahlen:', icon(feeds.id, 1)) : null;
    const kids: Kid[] = [icon(offerIcon(o), 2), el('span', 'fw-text', el('strong', '', offerName(o)), el('small', '', offerText(o)), hint), tag && el('em', '', tag)];
    const c = el(run ? 'button' : 'div', `fw-card ${o.kind}`, ...kids);
    c.style.setProperty('--d', String(i));
    if (run) c.onclick = run;
    return c;
  }
  choose(w: World, offers: Offer[], pick: (o: Offer) => void, reroll: () => void) {
    // The thumb is usually still steering when this opens, so ignore the first moment.
    this.hush();
    const born = performance.now(); let done = false;
    const take = (o: Offer, c?: HTMLElement) => { if (done || performance.now() - born < 380) return; done = true; this.haptic('bump'); c?.classList.add('taken'); s.classList.add('leaving'); setTimeout(() => pick(o), 170); };
    const cards = offers.map((o, i) => { const c = this.card(o, w, () => take(o, c), i); return c; });
    const again = this.button([icon('wuerfel', 1), `Neu würfeln (${w.rerolls})`], 'fw-small', () => { if (!done && w.rerolls > 0) { done = true; reroll(); } });
    again.disabled = w.rerolls < 1;
    const dream = offers[0]?.kind === 'dream', s = el('section', `fw-choose${dream ? ' fw-dreaming' : ''}`, el('div', 'fw-choose-top', el('h2', '', dream ? 'Such dir einen Traum aus' : w.pending > 1 ? `${w.pending} Geschenke warten` : 'Such dir etwas aus'), el('p', '', dream ? 'Ein Traum verändert die ganze Nacht' : `Stufe ${w.level - w.pending + 1}`)), el('div', 'fw-cards', ...cards), again);
    this.show(s);
    this.onKey = (k) => { const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(k); if (i >= 0 && offers[i]) take(offers[i], cards[i]); };
  }
  chest(w: World, gifts: Offer[], done: () => void) {
    this.hush();
    const born = performance.now(), b = this.button('Danke!', 'key', () => { if (performance.now() - born > 600) done(); });
    this.show(el('section', 'fw-choose fw-chest', el('div', 'fw-choose-top', el('div', 'fw-chest-icon', icon('truhe', 4)), el('h2', '', gifts.some((g) => g.kind === 'evo') ? 'Etwas erstrahlt!' : 'Eine Schatztruhe')), el('div', 'fw-cards', ...gifts.map((o, i) => this.card(o, w, null, i + 2))), b));
    this.onKey = (k) => { if (k === 'Enter' || k === 'Space') b.click(); };
  }

  over(w: World, o: { won: boolean; dust: number; quests: string[]; opened: string | null; friends: FoeId[]; bond: { gained: number; up: boolean } | null; hearts: number; daily: { score: number; best: number; record: boolean; row: number } | null }, again: () => void, home: () => void) {
    this.hush();
    const names: Record<string, string> = { nova: 'Funkelstoß', licht: 'Laternen und Gläser', freund: w.pal ? FRIENDS[w.pal.kind]!.name : 'Freund', traum: 'Träume' }, dealt = Object.entries(w.dealt).sort((a, b) => b[1] - a[1]).slice(0, 5), top = dealt[0]?.[1] ?? 1;
    const born = performance.now(), guard = (f: () => void) => () => { if (performance.now() - born > 700) f(); };
    const row = (a: string, b: string) => el('div', '', el('dt', '', a), el('dd', '', b));
    this.show(el('section', `fw-over${o.won ? ' won' : ''}`,
      el('div', 'fw-over-top', portrait(w.setup.hero), el('h2', '', o.won ? 'Die Nacht ist hell' : 'Licht aus'), el('p', '', o.won ? `${STAGES[w.setup.stage].name} schläft jetzt friedlich${w.moon ? `, trotz ${MOONS[w.moon]}` : ''}.` : ['Morgen brennt die Laterne wieder.', 'Ein Kakao, und dann noch einmal.', 'Die Grummel winken dir zum Abschied.'][w.sleep % 3])),
      el('p', 'fw-gain', icon('staub', 1.5), `+${o.dust} Sternenstaub`),
      o.bond ? el('div', `fw-closer${o.bond.up ? ' up' : ''}`, hearts(o.hearts), el('span', '', o.bond.up ? `Ein Herz mehr: ${BONDS.filter((b) => o.hearts >= b.need).at(-1)!.text}` : `${HEROES[w.setup.hero].name} mag dich jetzt noch lieber`)) : null,
      o.daily ? el('p', 'fw-news day', `${o.daily.score.toLocaleString('de')} Punkte${o.daily.record ? ', dein Bestes heute!' : `. Dein Bestes heute: ${o.daily.best.toLocaleString('de')}`}${o.daily.row > 1 ? ` ${o.daily.row} Tage hintereinander.` : ''}`) : null,
      ...o.friends.map((f) => el('div', 'fw-news friend', this.picture(FOES[f].sheet, 48), el('span', '', el('strong', '', `${FRIENDS[f]!.name} ist jetzt dein Freund!`), el('small', '', FRIENDS[f]!.text)))),
      o.opened ? el('p', 'fw-news', o.opened) : null,
      ...o.quests.map((q) => el('p', 'fw-news', `${QUESTS[q].text}: geschafft! +${QUESTS[q].dust}${QUESTS[q].hero ? `, ${HEROES[QUESTS[q].hero].name} wacht mit` : ''}`)),
      el('dl', 'fw-tally', row('Gewacht', clock(w.time)), row('Eingeschlafen', String(w.sleep)), row('Laternen', `${w.lit}/6`), row('Stufe', String(w.level))),
      dealt.length ? el('div', 'fw-dealt', ...dealt.map(([id, n]) => {
        const gift = w.weapons.find((x) => x.id === id), W = WEAPONS[id as WeaponId], bar = el('i'); bar.style.width = `${(n / top) * 100}%`;
        return el('div', '', icon((W ? id : ({ nova: 'funke', freund: 'herz', traum: 'mond' } as Record<string, Icon>)[id] ?? 'schein') as Icon, 1), el('span', '', el('small', '', W ? (gift && gift.level > TOP_LEVEL ? W.evo.name : W.name) : names[id]), bar), el('b', '', n < 10000 ? String(Math.round(n)) : `${Math.round(n / 1000)}k`));
      })) : null,
      el('div', 'fw-over-keys', this.button('Noch eine Nacht', 'key', guard(again)), this.button('Zur Übersicht', 'key quiet', guard(home), 'back'))));
  }
}
