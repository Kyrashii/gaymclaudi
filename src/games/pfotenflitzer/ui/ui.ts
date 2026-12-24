import './ui.css';
import type { GameContext } from '@kit/game';
import { CHAPTER, KINDS, MISSIONS, missionOf, starsFor, type MissionKind } from '../sim/missions';
import { BODIES, BODY_IDS, CLASSES, CLASS_IDS, CUPS, CUP_IDS, HATS, HAT_IDS, ITEMS, mixStats, RACERS, RACER_IDS, SKIES, SKY_OF, THEME_NAMES, type BodyId, type ClassId, type CupId, type HatId, type RacerId, type Sky } from '../sim/data';
import { tierOf } from '../sim/kart';
import type { Race } from '../sim/race';
import { buildTrack } from '../sim/track';
import { TRACKS } from '../sim/tracks';
import type { Controls } from '../control';
import { clock, cupOrder, cupPlace, duelOf, hatOpen, medal, medalTimes, skyOn, starsOf, TASKS, type Book, type CupRun, type Kind, type Outcome } from '../progress';
import type { View } from '../view/view';
import { themeOf } from '../view/themes';
import { mapShape, type MapShape } from './map';

export type Pictures = ReturnType<View['pictures']>;
export interface App {
  start(kind: Kind, o?: { track?: string; cls?: ClassId; cup?: CupId; mission?: string }): void; exams(): void; resume(): void; next(): void; again(): void; title(): void;
  garage(on: boolean): void; present(r: RacerId, b: BodyId, h: HatId | ''): void; voice(r: RacerId): void; sound(name: 'tap' | 'back' | 'nope' | 'buy' | 'sternchen', pitch?: number): void;
}
const track = (id: string) => TRACKS.find((t) => t.id === id)!;
const cupSvg = (n: number) => `<svg class="pf-cup n${n}" viewBox="0 0 16 16"><path d="M4 1h8v1h3v4l-2 2h-1.4L9.500 10v2H12v3H4v-3h2.500v-2L4.400 8H3L1 6V2h3z"/><path class="hi" d="M5.500 2.500H7v4H5.500z"/></svg>`;
const lock = '<svg class="pf-lock" viewBox="0 0 16 16"><path d="M5 7V5a3 3 0 0 1 6 0v2h1.500v7h-9V7zm1.600 0h2.800V5a1.400 1.400 0 0 0-2.800 0z"/></svg>';
const star = '<svg class="pf-star" viewBox="0 0 16 16"><path d="M8 1.200l2.100 4.500 4.900.600-3.600 3.400 1 4.900L8 12.200l-4.400 2.400 1-4.900L1 6.300l4.900-.600z"/></svg>';
/** Three stars, the first `n` of them lit. */
const stars = (n: number, more = '') => `<span class="pf-stars ${more}" aria-label="${n} von 3 Sternen">${[0, 1, 2].map((i) => star.replace('pf-star', `pf-star${i < n ? ' on' : ''}" style="--i:${i}`)).join('')}</span>`;
const SIGN: Record<MissionKind, string> = {
  tore: '<path d="M3 14V4m10 10V4M3 4c3 2 7 2 10 0" fill="none" stroke="#fff" stroke-width="1.800" stroke-linecap="round"/><circle cx="3" cy="3.500" r="1.500"/><circle cx="13" cy="3.500" r="1.500"/>',
  taler: '<circle cx="6.500" cy="9.500" r="4.500"/><circle cx="11" cy="5.500" r="3.500" opacity=".7"/>',
  drift: '<path d="M3 13c0-6 3-8 9-8M9 2l3.500 3L9 8" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8" cy="12.500" r="1.200"/><circle cx="12" cy="11" r="1"/>',
  marmelade: '<path d="M4 4h8v2H4zM3.500 6.500h9V13a1.500 1.500 0 0 1-1.500 1.500H5A1.500 1.500 0 0 1 3.500 13z"/>',
  duell: '<path d="M2 3l9 9M14 3l-9 9M3 13l2.500-2.500M13 13l-2.500-2.500" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>',
};
const sign = (k: MissionKind) => `<svg class="pf-sign ${k}" viewBox="0 0 16 16">${SIGN[k]}</svg>`;
const MEDALS = ['', 'Gold', 'Silber', 'Bronze'];

export class UI {
  private screen = document.createElement('div'); private hud = document.createElement('div');
  private maps = new Map<string, string>();
  pics!: Pictures;
  private pick: { kind: Kind; cls: ClassId; cup?: CupId; track?: string; mission?: string } = { kind: 'cup', cls: 'ruhig' };
  private tab: 'racer' | 'body' | 'hat' = 'racer'; private look!: { racer: RacerId; body: BodyId; hat: HatId | '' }; private from: () => void = () => {};
  private acts: Record<string, (arg: string) => void> = {};

  constructor(private ctx: GameContext, private book: Book, private app: App, private controls: Controls) {
    ctx.ui.append(this.hud, this.screen); this.hud.className = 'pf-hud'; this.hud.hidden = true;
    this.screen.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-do]'); if (!b) return; const [name, arg = ''] = b.dataset.do!.split(':'); this.acts[name]?.(arg); });
    this.buildHud();
  }

  private show(name: string, html: string, acts: typeof this.acts) { const same = this.screen.className === `pf-screen pf-${name}`, y = same ? this.screen.querySelector('.pf-scroll')?.scrollTop : 0, x = same ? this.screen.querySelector('.pf-strip')?.scrollLeft : 0; this.screen.className = `pf-screen pf-${name}`; this.screen.innerHTML = html; this.screen.hidden = false; this.acts = acts; this.screen.classList.toggle('still', same); if (y) this.screen.querySelector('.pf-scroll')!.scrollTop = y; if (x) this.screen.querySelector('.pf-strip')!.scrollLeft = x; }
  hide() { this.screen.hidden = true; this.screen.innerHTML = ''; }
  get open() { return !this.screen.hidden; }
  private taler() { return `<span class="pf-taler"><img src="${this.pics.coin}" alt="Taler">${this.book.p.taler}</span>`; }
  private head(title: string) { return `<header class="pf-head"><button class="pf-back" data-do="back" aria-label="Zurück"></button><h2>${title}</h2>${this.taler()}</header>`; }
  private tap<T extends unknown[]>(f: (...a: T) => void) { return (...a: T) => { this.app.sound('tap'); f(...a); }; }
  private back(f: () => void) { return () => { this.app.sound('back'); f(); }; }

  /* ------------------------------------------------ title */
  title() {
    this.app.garage(false);
    const run = this.book.running.data, p = this.book.p, daily = this.book.daily(), can = !!(run.race || run.cup), open = TASKS.length - p.tasks.length;
    const where = run.cup ? `${CUPS[run.cup.cup].name}, Rennen ${run.cup.round + 1}` : run.race ? track(run.race.setup.track).name : '';
    this.show('title', `
      <header class="pf-head"><a class="pf-home" href="/">Setzkasten</a>${this.taler()}</header>
      <div class="pf-logo" aria-hidden="true"><b>${[...'Pfoten'].map((c, i) => `<i style="--i:${i}">${c}</i>`).join('')}</b><b>${[...'flitzer'].map((c, i) => `<i style="--i:${i + 6}">${c}</i>`).join('')}</b></div>
      <div class="pf-menu">
        ${can ? `<button class="key pf-go" data-do="resume">Weiterfahren<small>${where}</small></button><button class="key quiet" data-do="cups">Neuer Cup</button>` : '<button class="key pf-go" data-do="cups">Cup fahren</button>'}
        <button class="pf-tile pf-exam" data-do="exams"><span><b>Pfotenprüfung</b><small>25 kurze Fahrten, 5 Duelle</small></span><em>${star}${starsOf(p)}/${MISSIONS.length * 3}</em></button>
        <div class="pf-pair"><button class="pf-tile" data-do="single"><b>Einzelrennen</b><small>Strecke aussuchen</small></button><button class="pf-tile pf-knock" data-do="knock"><b>Letzter fliegt</b><small>Der Ballon holt dich</small></button></div>
        <button class="pf-tile pf-day" data-do="daily"><img src="${this.pics.racer[daily.racer]}" alt=""><span><b>Rennen des Tages</b><small>${track(daily.track).name}${daily.sky === 'tag' ? '' : daily.sky === 'nacht' ? ' bei Nacht' : ' im Regen'} mit ${RACERS[daily.racer].name}</small></span>${p.daily.day === daily.day ? `<em>Platz ${p.daily.place}</em>` : '<em class="new">+30</em>'}</button>
        <div class="pf-nav"><button data-do="time">Zeitfahren</button><button data-do="garage">Garage</button><button data-do="tasks">Aufgaben${open ? `<small>${p.tasks.length}/${TASKS.length}</small>` : ''}</button><button data-do="options">Optionen</button></div>
      </div>`, {
      resume: this.tap(() => this.app.resume()), cups: this.tap(() => this.cups()), single: this.tap(() => this.tracks('single')), time: this.tap(() => this.tracks('time')), knock: this.tap(() => this.tracks('knock')),
      exams: this.tap(() => this.exams()), daily: this.tap(() => this.app.start('daily')), garage: this.tap(() => this.garage(null, () => this.title())), tasks: this.tap(() => this.tasks()), options: this.tap(() => this.options()),
    });
  }

  /* ------------------------------------------------ choosing */
  private classes(on: ClassId) { return `<div class="pf-seg">${CLASS_IDS.map((c) => { const open = this.book.classOpen(c); return `<button data-do="cls:${c}" class="${c === on ? 'on' : ''} ${open ? '' : 'shut'}">${open ? '' : lock}${CLASSES[c].name}</button>`; }).join('')}</div>`; }
  private chooseClass(c: string, again: () => void, note: string) {
    const cls = c as ClassId; if (!this.book.classOpen(cls)) { this.app.sound('nope'); const n = this.screen.querySelector(note); if (n) n.textContent = this.book.classHint(cls); return; }
    this.app.sound('tap'); this.book.p.cls = cls; this.book.write(); again();
  }
  cups() {
    const p = this.book.p; this.app.garage(false);
    this.show('cups', `${this.head('Cup fahren')}<div class="pf-panel">${this.classes(p.cls)}<p class="pf-note">${CLASSES[p.cls].line}</p><div class="pf-scroll pf-list">
      ${CUP_IDS.map((c, i) => { const open = this.book.cupOpen(c), won = p.cups[`${p.cls}:${c}`] ?? 9; return `<button class="pf-cupcard ${open ? '' : 'shut'}" style="--c:${CUPS[c].color}" data-do="cup:${c}"><span class="pf-emblem">${open ? cupSvg(won <= 3 ? won : 0) : lock}</span><span><b>${CUPS[c].name}</b><small>${open ? CUPS[c].tracks.map((t) => track(t).name).join(' · ') : `Öffnet mit Platz 3 im ${CUPS[CUP_IDS[i - 1]].name}`}</small></span></button>`; }).join('')}
    </div></div>`, {
      back: this.back(() => this.title()), cls: (c) => this.chooseClass(c, () => this.cups(), '.pf-note'),
      cup: (c) => { if (!this.book.cupOpen(c as CupId)) return this.app.sound('nope'); this.app.sound('tap'); this.pick = { kind: 'cup', cls: p.cls, cup: c as CupId }; this.garage(this.pick, () => this.cups()); },
    });
  }
  tracks(kind: 'single' | 'time' | 'knock') {
    const p = this.book.p, time = kind === 'time'; this.app.garage(false);
    this.show('tracks', `${this.head(time ? 'Zeitfahren' : kind === 'knock' ? 'Letzter fliegt' : 'Einzelrennen')}<div class="pf-panel">${time ? '<p class="pf-note">Drei Turbokekse, keine Gegner, nur die Uhr.</p>' : `${this.classes(p.cls)}<div class="pf-seg">${(Object.keys(SKIES) as Sky[]).map((k) => `<button data-do="sky:${k}" class="${k === p.sky ? 'on' : ''}">${SKIES[k]}</button>`).join('')}</div><p class="pf-note">${{ tag: CLASSES[p.cls].line, nacht: 'Mit Scheinwerfern und Laternen.', regen: 'Drifts laden auf nasser Straße schneller.' }[p.sky]}</p>`}<div class="pf-scroll pf-grid">
      ${TRACKS.map((t) => { const open = this.book.trackOpen(t.id), sky = time ? 'tag' : skyOn(t.id, p.sky), look = themeOf(t.theme, sky), best = time ? p.trial[t.id] : kind === 'knock' ? 0 : p.best[`${p.cls}:${t.id}${sky === 'regen' ? ':regen' : ''}`], m = time ? medal(t.id, best) : 0; return `<button class="pf-track ${open ? '' : 'shut'}" data-do="track:${t.id}" style="--a:${look.sky[0]};--b:${look.dark && sky === 'nacht' ? look.fog : look.ground[0]}"><img src="${this.map(t.id)}" alt=""><b>${t.name}</b><small>${open ? (best ? `${m ? `<i class="pf-medal m${m}"></i>` : ''}${clock(best)}` : THEME_NAMES[t.theme]) : `${lock}${CUPS[CUP_IDS.find((c) => CUPS[c].tracks.includes(t.id))!].name}`}</small></button>`; }).join('')}
    </div></div>`, {
      back: this.back(() => this.title()), cls: (c) => this.chooseClass(c, () => this.tracks(kind), '.pf-note'),
      sky: this.tap((k) => { p.sky = k as Sky; this.book.write(); this.tracks(kind); }),
      track: (t) => { if (!this.book.trackOpen(t)) return this.app.sound('nope'); this.app.sound('tap'); this.pick = { kind, cls: time ? 'flott' : p.cls, track: t }; this.garage(this.pick, () => this.tracks(kind)); },
    });
  }
  private map(id: string) {
    let m = this.maps.get(id);
    if (!m) { const c = document.createElement('canvas'); c.width = 240; c.height = 150; mapShape(buildTrack(track(id)), 240, 150, 16).paint(c.getContext('2d')!, '#fff6e6', '#3a254655', 7); this.maps.set(id, (m = c.toDataURL())); }
    return m;
  }

  /* ------------------------------------------------ exams */
  exams() {
    const p = this.book.p, all = starsOf(p); this.app.garage(false);
    this.show('exams', `${this.head('Pfotenprüfung')}<div class="pf-panel"><p class="pf-note"><b class="pf-sum">${star}${all}</b> von ${MISSIONS.length * 3} Sternen${(() => { const h = HAT_IDS.find((x) => (HATS[x].stars ?? 0) > all); return h ? `. Bei ${HATS[h].stars} wartet eine Mütze.` : '. Alle Mützen verdient!'; })()}</p><div class="pf-scroll pf-list">
      ${CUP_IDS.map((c) => { const open = this.book.chapterOpen(c), list = MISSIONS.filter((x) => x.cup === c); return `<section class="pf-chapter ${open ? '' : 'shut'}" style="--c:${CUPS[c].color}"><h3>${CUPS[c].name.replace(/-Cup$/, '')}${open ? `<small>${starsOf(p, c)}/${list.length * 3}</small>` : `<small>${lock} noch ${CHAPTER[c] - all} ${CHAPTER[c] - all === 1 ? 'Stern' : 'Sterne'}</small>`}</h3><div>${list.map((x) => `<button data-do="exam:${x.id}" aria-label="${KINDS[x.kind].name}">${x.boss ? `<img src="${this.pics.racer[x.boss.racer]}" alt="">` : sign(x.kind)}<b>${x.kind === 'marmelade' ? 'Kleckse' : KINDS[x.kind].name}</b>${stars(p.exams[x.id] ?? 0)}</button>`).join('')}</div></section>`; }).join('')}
    </div></div>`, {
      back: this.back(() => this.title()), exam: (id) => { if (!this.book.chapterOpen(missionOf(id).cup)) return this.app.sound('nope'); this.app.sound('tap'); this.exam(id); },
    });
  }
  /** What an exam asks for, before the kart is chosen. */
  exam(id: string) {
    const x = missionOf(id), K = KINDS[x.kind], p = this.book.p, best = p.marks[id], had = p.exams[id] ?? 0, T = track(x.track), join = x.boss && !p.racers.includes(x.boss.racer);
    const goal = (n: number) => (x.kind === 'duell' ? (n ? `mit ${K.unit(n)}` : 'Gewinnen') : x.kind === 'marmelade' ? (n ? `höchstens ${K.unit(n)}` : 'kein Klecks') : x.kind === 'tore' ? `unter ${n} Sekunden` : `${n} ${x.kind === 'taler' ? 'Taler' : 'Punkte'}`);
    this.show('result', `<div class="pf-card pf-brief" style="--c:${CUPS[x.cup].color}">${x.boss ? `<img class="pf-boss" src="${this.pics.racer[x.boss.racer]}" alt="">` : sign(x.kind)}<h2>${x.boss ? x.boss.name : K.name}</h2><p class="pf-sub">${T.name}${x.sky ? ` · ${SKIES[x.sky]}` : ''} · ${CLASSES[x.cls].name}${x.limit ? ` · ${x.limit} Sekunden` : ''}</p><p>${K.line}</p>
      <ul class="pf-goals">${x.stars.map((n, i) => `<li class="${had > i ? 'on' : ''}">${stars(i + 1)}<span>${goal(n)}</span></li>`).join('')}</ul>
      ${best !== undefined ? `<p class="pf-sub">Bisher ${x.kind === 'duell' && best <= 0 ? 'verloren' : K.unit(best)}</p>` : ''}${join ? `<p class="pf-new">Gewinnst du, fährt ${RACERS[x.boss!.racer].name} für dich mit.</p>` : ''}
      <div class="pf-foot"><button class="key quiet" data-do="back">Zurück</button><button class="key" data-do="go">Antreten</button></div></div>`, {
      back: this.back(() => this.exams()), go: this.tap(() => { this.pick = { kind: 'exam', cls: x.cls, track: x.track, mission: id }; this.garage(this.pick, () => this.exam(id)); }),
    });
  }
  private graded(out: Outcome) {
    const { mission: x, score, stars: n, best } = out.exam!, K = KINDS[x.kind], lost = x.kind === 'duell' && score <= 0, i = MISSIONS.indexOf(x), next = n ? MISSIONS[i + 1] : undefined, on = next && this.book.chapterOpen(next.cup) ? next : undefined, total = out.pay.reduce((a, b) => a + b.n, 0), need = x.stars[n];
    this.show('result', `<div class="pf-card"><h2>${['Fast!', 'Bestanden!', 'Stark!', 'Mit Auszeichnung!'][n]}</h2><p class="pf-sub">${x.boss ? `Duell gegen ${x.boss.name}` : `${K.name}, ${track(x.track).name}`}</p>${stars(n, 'big')}
      <div class="pf-time pf-mark"><strong>${lost ? 'Knapp daneben' : K.unit(score)}</strong>${out.record && !lost ? '<em>Bestwert</em>' : !lost ? `<em>Bestwert ${K.unit(best)}</em>` : ''}</div>${need === undefined ? '' : `<p class="pf-sub">Nächster Stern: ${x.kind === 'duell' ? (need ? K.unit(need) : 'gewinnen') : x.kind === 'marmelade' && !need ? 'kein einziger Klecks' : `${K.less ? 'höchstens ' : ''}${K.unit(need)}`}</p>`}
      <div class="pf-pay">${out.pay.map((q) => `<span>${q.what} <b>+${q.n}</b></span>`).join('')}<strong><img src="${this.pics.coin}" alt="Taler">+${total}</strong></div>
      ${out.joined ? `<p class="pf-new pf-join"><img src="${this.pics.racer[out.joined]}" alt="">${RACERS[out.joined].name} fährt jetzt mit!</p>` : ''}${this.news(out)}
      <div class="pf-foot"><button class="key quiet" data-do="again">Nochmal</button>${on && n > 0 ? `<button class="key" data-do="on">Nächste</button>` : '<button class="key" data-do="list">Weiter</button>'}</div>${on && n > 0 ? '<button class="pf-link" data-do="list">Zur Übersicht</button>' : ''}</div>`, { again: this.tap(() => this.app.again()), list: this.tap(() => this.app.exams()), on: this.tap(() => { this.app.exams(); this.exam(on!.id); }) });
    for (let k = 0; k < n; k++) setTimeout(() => { if (this.screen.querySelector('.pf-stars.big')) this.app.sound('sternchen', k * 3); }, 260 + k * 320);
  }
  private news(out: Outcome) { return `${out.tasks.map((t) => `<p class="pf-new">Geschafft: ${t.name}</p>`).join('')}${out.opened.map((t) => `<p class="pf-new">Neu offen: ${t}</p>`).join('')}${out.hats.map((h) => `<p class="pf-new">Neue Mütze: ${HATS[h].name}</p>`).join('')}`; }

  /* ------------------------------------------------ garage */
  garage(pick: typeof this.pick | null, from: () => void) { const p = this.book.p; this.look = { racer: p.racer, body: p.body, hat: p.hat }; this.from = from; this.app.garage(true); this.app.present(p.racer, p.body, p.hat); this.drawGarage(pick); }
  private drawGarage(pick: typeof this.pick | null) {
    const p = this.book.p, L = this.look, tab = this.tab, ready = p.racers.includes(L.racer) && p.bodies.includes(L.body) && (!L.hat || hatOpen(p, L.hat)), st = mixStats(L.racer, L.body);
    const goal = pick?.mission ? `${missionOf(pick.mission).boss ? 'Duell' : KINDS[missionOf(pick.mission).kind].name} · ${track(pick.track!).name}` : pick ? (pick.cup ? `${CUPS[pick.cup].name} · ${CLASSES[pick.cls].name}` : `${track(pick.track!).name}${pick.kind === 'time' ? '' : ` · ${CLASSES[pick.cls].name}`}`) : '';
    const bar = (name: string, v: number) => `<div><span>${name}</span><i style="--v:${v / 5}"></i></div>`;
    const hat = L.hat ? HATS[L.hat] : { name: 'Ohne Mütze', line: 'Der Wind in den Ohren reicht.', cost: 0, task: undefined, stars: undefined };
    const { ids, name, pic, has, id, what, cost } = {
      racer: { ids: RACER_IDS as string[], name: (x: string) => RACERS[x as RacerId].name, pic: (x: string) => this.pics.racer[x as RacerId], has: (x: string) => p.racers.includes(x as RacerId), id: L.racer as string, what: RACERS[L.racer] as { name: string; line: string }, cost: RACERS[L.racer].cost },
      body: { ids: BODY_IDS as string[], name: (x: string) => BODIES[x as BodyId].name, pic: (x: string) => this.pics.body[x as BodyId], has: (x: string) => p.bodies.includes(x as BodyId), id: L.body as string, what: BODIES[L.body], cost: BODIES[L.body].cost },
      hat: { ids: ['', ...HAT_IDS] as string[], name: (x: string) => (x ? HATS[x as HatId].name : 'Ohne Mütze'), pic: (x: string) => this.pics.hat[x as HatId], has: (x: string) => !x || hatOpen(p, x as HatId), id: L.hat as string, what: hat, cost: hat.cost ?? 0 },
    }[tab];
    const need = tab === 'hat' ? hat.stars : undefined, duel = tab === 'racer' ? duelOf(L.racer) : undefined, task = tab === 'hat' && hat.task ? TASKS.find((t) => t.id === hat.task)! : null;
    this.show('garage', `${this.head(pick ? 'Wer fährt?' : 'Garage')}<div class="pf-stage" data-turn></div><div class="pf-panel">
      <div class="pf-seg two">${([['racer', 'Fahrer'], ['body', 'Kart'], ['hat', 'Mütze']] as const).map(([t, n]) => `<button data-do="tab:${t}" class="${t === tab ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="pf-strip">${ids.map((x) => `<button data-do="see:${x}" class="${x === id ? 'on' : ''} ${has(x) ? '' : 'shut'}" aria-label="${name(x)}">${x ? `<img src="${pic(x)}" alt="">` : '<span class="pf-none"></span>'}${has(x) ? '' : lock}</button>`).join('')}</div>
      <div class="pf-who"><div><h3>${what.name}</h3><p>${what.line}</p></div>${tab === 'hat' ? '' : `<div class="pf-stats">${bar('Tempo', st.tempo)}${bar('Antritt', st.start)}${bar('Lenkung', st.lenk)}${bar('Wucht', st.wucht)}</div>`}</div>
      ${has(id) ? (pick ? `<button class="key pf-go" data-do="go" ${ready ? '' : 'disabled'}>Los geht’s<small>${goal}</small></button>` : `<button class="key" data-do="back">Fertig</button>`) : need ? `<button class="key quiet pf-ask" data-do="no">${need} Sterne in der Pfotenprüfung<small>${starsOf(p)} von ${need}</small></button>` : task ? `<button class="key quiet pf-ask" data-do="no">Aufgabe „${task.name}“<small>${task.line} (${Math.min(task.goal, task.have(p))}/${task.goal})</small></button>` : `<button class="key ${p.taler < cost ? 'quiet' : ''}" data-do="buy">${p.taler < cost ? `Noch ${cost - p.taler} Taler sparen` : `Für ${cost} Taler holen`}</button>${duel ? `<p class="pf-note">Oder im Duell schlagen (${CUPS[duel.cup].name.replace(/-Cup$/, '')}).</p>` : ''}`}
    </div>`, {
      back: this.back(() => this.from()), tab: this.tap((t) => { this.tab = t as 'racer'; L.racer = p.racer; L.body = p.body; L.hat = p.hat; this.app.present(L.racer, L.body, L.hat); this.drawGarage(pick); }), no: () => this.app.sound('nope'),
      see: this.tap((x) => { (L[tab] as string) = x; if (has(x)) { (p[tab] as string) = x; this.book.write(); } if (tab === 'racer') this.app.voice(L.racer); this.app.present(L.racer, L.body, L.hat); this.drawGarage(pick); }),
      buy: () => { if (!this.book.buy(tab, id as RacerId)) return this.app.sound('nope'); this.app.sound('buy'); this.ctx.haptic('cheer'); (p[tab] as string) = id; this.book.write(); this.drawGarage(pick); },
      go: () => { if (!pick) return; this.app.sound('tap'); this.app.start(pick.kind, pick); },
    });
  }

  tasks() {
    const p = this.book.p;
    this.show('tasks', `${this.head('Aufgaben')}<div class="pf-panel"><div class="pf-scroll pf-list">${[...TASKS].sort((a, b) => Number(p.tasks.includes(a.id)) - Number(p.tasks.includes(b.id))).map((t) => { const done = p.tasks.includes(t.id), n = Math.min(t.goal, t.have(p)); return `<div class="pf-task ${done ? 'done' : ''}"><span><b>${t.name}</b><small>${t.line}</small>${done ? '' : `<i style="--v:${n / t.goal}"></i>`}</span><em>${done ? 'Fertig' : `${n}/${t.goal}`}<small>${done ? '' : `<img src="${this.pics.coin}" alt="Taler">${t.pay}`}</small></em></div>`; }).join('')}</div></div>`, { back: this.back(() => this.title()) });
  }
  options() {
    const p = this.book.p, two = p.two;
    this.show('options', `${this.head('Optionen')}<div class="pf-panel"><h3>Steuerung</h3>
      <button class="pf-choice ${two ? '' : 'on'}" data-do="two:"><b>Ein Daumen</b><small>Ziehen lenkt, weit ziehen driftet, Tippen wirft</small></button>
      <button class="pf-choice ${two ? 'on' : ''}" data-do="two:1"><b>Zwei Daumen</b><small>Links lenken, rechts Knöpfe für Drift und Item</small></button>
      <h3>Lenkhilfe</h3><button class="pf-choice ${p.assist ? 'on' : ''}" data-do="assist"><b>${p.assist ? 'An' : 'Aus'}</b><small>Hält dich sanft auf der Straße und fängt dich am Abgrund ab</small></button>
      <p class="pf-note">Ton, Musik und Vibration stellst du in der Pause ein. Mit Tastatur: Pfeile lenken, Leertaste driftet, E wirft.</p></div>`, {
      back: this.back(() => this.title()), two: this.tap((v) => { p.two = !!v; this.book.write(); this.options(); }), assist: this.tap(() => { p.assist = !p.assist; this.book.write(); this.options(); }),
    });
  }
  loading(name: string, line: string) { this.show('loading', `<div><h2>${name}</h2><p>${line}</p></div>`, {}); }

  /* ------------------------------------------------ after the race */
  result(race: Race, kind: Kind, cup: CupRun | null, out: Outcome) {
    if (out.exam) return this.graded(out);
    const time = kind === 'time', rows = out.rows, first = rows[0].time, T = race.track.def, best = this.book.p.trial[T.id], total = out.pay.reduce((a, b) => a + b.n, 0);
    const title = time ? (out.medal ? `${MEDALS[out.medal]}!` : out.record ? 'Neue Bestzeit!' : 'Geschafft!') : out.place === 1 ? 'Gewonnen!' : out.place <= 3 ? `Platz ${out.place}!` : `Platz ${out.place}`;
    const list = time
      ? `<div class="pf-time"><strong>${clock(out.time)}</strong>${out.record ? '<em>Bestzeit</em>' : `<em>Bestzeit ${clock(best)}</em>`}<ul>${medalTimes(T.id).map((t, i) => `<li class="${out.medal && out.medal <= i + 1 ? 'on' : ''}"><i class="pf-medal m${i + 1}"></i>${clock(t)}</li>`).join('')}</ul><p>${race.me.laps.map((l, i) => `Runde ${i + 1}: ${clock(l)}`).join('<br>')}</p></div>`
      : `<ol class="pf-rows">${rows.map((r, i) => `<li class="${r.id ? '' : 'me'}" style="--i:${i}"><b>${i + 1}</b><img src="${this.pics.racer[r.racer]}" alt=""><span>${RACERS[r.racer].name}</span><small>${kind === 'knock' ? (!r.time ? 'noch dabei' : i ? `flog bei ${clock(r.time)}` : 'blieb übrig') : i ? `+${(r.time - first).toFixed(1).replace('.', ',')}` : clock(r.time)}</small>${cup ? `<em>+${cup.last[r.id]}</em>` : ''}</li>`).join('')}</ol>`;
    this.show('result', `<div class="pf-card"><h2>${title}</h2><p class="pf-sub">${T.name}${!time && out.record ? ' · Bestzeit!' : ''}</p>${list}
      <div class="pf-pay">${out.pay.map((x) => `<span>${x.what} <b>+${x.n}</b></span>`).join('')}<strong><img src="${this.pics.coin}" alt="Taler">+${total}</strong></div>
      ${this.news(out)}
      <div class="pf-foot">${cup ? '' : '<button class="key quiet" data-do="again">Nochmal</button>'}<button class="key" data-do="next">Weiter</button></div></div>`, { next: this.tap(() => (cup ? this.standings(race, cup) : this.app.title())), again: this.tap(() => this.app.again()) });
  }
  standings(race: Race, cup: CupRun) {
    const done = cup.round >= 3;
    if (done) return this.app.next();
    this.show('result', `<div class="pf-card"><h2>${CUPS[cup.cup].name}</h2><p class="pf-sub">Nach Rennen ${cup.round} von 3</p><ol class="pf-rows">${cupOrder(cup).map((r, i) => `<li class="${r.id ? '' : 'me'}" style="--i:${i}"><b>${i + 1}</b><img src="${this.pics.racer[race.karts[r.id].racer]}" alt=""><span>${RACERS[race.karts[r.id].racer].name}</span><small>+${r.last}</small><em>${r.n}</em></li>`).join('')}</ol>
      <p class="pf-sub">Als Nächstes: ${track(CUPS[cup.cup].tracks[cup.round]).name}</p><div class="pf-foot"><button class="key quiet" data-do="stop">Später</button><button class="key" data-do="next">Nächstes Rennen</button></div></div>`, { next: this.tap(() => this.app.next()), stop: this.back(() => this.app.title()) });
  }
  podium(cup: CupRun, out: Outcome) {
    const place = cupPlace(cup);
    this.show('podium', `<header><h2>${CUPS[cup.cup].name}</h2><p class="pf-sub">Klasse ${CLASSES[cup.cls].name}</p></header><div class="pf-card">${place <= 3 ? `<div class="pf-big">${cupSvg(place)}</div><h2>${['Goldener Pokal!', 'Silberner Pokal!', 'Bronzener Pokal!'][place - 1]}</h2>` : `<h2>Platz ${place}</h2><p class="pf-sub">Ab Platz 3 gibt es einen Pokal. Fast!</p>`}
      <p class="pf-sub">${cup.points[0]} Punkte</p>${out.opened.map((t) => `<p class="pf-new">Neu offen: ${t}</p>`).join('')}<button class="key pf-go" data-do="done">Weiter</button></div>`, { done: this.tap(() => this.app.title()) });
  }

  /* ------------------------------------------------ in the race */
  private el: Record<string, HTMLElement> = {}; private last: Record<string, unknown> = {};
  private shape: MapShape | null = null; private paper: HTMLCanvasElement | null = null; private g!: CanvasRenderingContext2D; private beat = 0;
  private buildHud() {
    this.hud.innerHTML = `<div class="pf-place" data-h="place"></div><div class="pf-lap" data-h="lap"></div><div class="pf-coins" data-h="coins"></div><div class="pf-clock" data-h="clock"></div><div class="pf-fuse" data-h="fuse"></div><div class="pf-aim" data-h="aim"></div>
      <div class="pf-slot" data-h="slot"><img alt=""><b></b></div><canvas class="pf-map" data-h="map" width="192" height="192"></canvas>
      <div class="pf-shout" data-h="shout"></div><div class="pf-toast" data-h="toast"></div><div class="pf-tip" data-h="tip"></div><div class="pf-wash" data-h="wash"></div>
      <div class="pf-stick" data-h="stick"><i></i></div><button class="pf-b pf-drift" data-h="drift" aria-label="Drift"><span>Drift</span></button><button class="pf-b pf-throw" data-h="throw" aria-label="Item"><img alt=""><b></b></button>`;
    this.hud.querySelectorAll<HTMLElement>('[data-h]').forEach((e) => { this.el[e.dataset.h!] = e; });
    this.g = (this.el.map as HTMLCanvasElement).getContext('2d')!;
    const hold = (el: HTMLElement, down: () => void, up?: () => void) => { el.addEventListener('pointerdown', (e) => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { /* synthetic */ } el.classList.add('on'); down(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, () => { el.classList.remove('on'); up?.(); }); };
    hold(this.el.drift, () => { this.controls.drift = true; }, () => { this.controls.drift = false; }); hold(this.el.throw, () => this.controls.use(false));
  }
  private set(key: string, value: string | number, f: (e: HTMLElement) => void) { if (this.last[key] !== value) { this.last[key] = value; f(this.el[key.split('.')[0]]); } }
  startHud(race: Race) {
    this.hud.hidden = false; this.last = {}; this.hud.classList.toggle('two', this.controls.two); this.hud.classList.toggle('solo', race.solo); this.hud.classList.toggle('knock', race.knock); this.hud.classList.toggle('exam', !!race.job); this.el.aim.innerHTML = ''; this.el.toast.textContent = this.el.shout.textContent = this.el.tip.textContent = ''; this.el.shout.className = 'pf-shout';
    this.shape = mapShape(race.track, 192, 192, 18); const c = (this.paper = document.createElement('canvas')); c.width = c.height = 192; this.shape.paint(c.getContext('2d')!, '#fff6e6', '#2b1d3399', 9);
  }
  stopHud() { this.hud.hidden = true; }
  shout(text: string, kind = '') { const e = this.el.shout; e.className = 'pf-shout'; void e.offsetWidth; e.textContent = text; e.className = `pf-shout go ${kind}`; }
  toast(text: string, kind = '') { const e = this.el.toast; e.className = 'pf-toast'; void e.offsetWidth; e.textContent = text; e.className = `pf-toast go ${kind}`; }
  tip(text: string) { this.set('tip.text', text, (e) => { e.innerHTML = text; e.classList.toggle('go', !!text); }); }
  drawHud(race: Race, time: number) {
    const k = race.me, last = race.laps, lapNow = Math.min(last, k.laps.length + 1);
    if (!race.solo) this.set('place.n', k.place, (e) => { e.innerHTML = `${k.place}<small>.</small>`; e.dataset.n = String(Math.min(4, k.place)); e.classList.remove('hop'); void e.offsetWidth; e.classList.add('hop'); });
    if (race.knock) {
      const left = race.left, over = left < 2 || k.finish > 0, me = !over && k.place === left;
      this.set('lap.n', left, (e) => { e.innerHTML = `Noch <b>${left}</b> dabei`; });
      this.set('fuse.n', over ? -1 : Math.ceil(race.fuse) + (me ? 100 : 0), (e) => { e.innerHTML = over ? '' : `${me ? 'Du fliegst' : 'Letzter fliegt'} in <b>${Math.ceil(race.fuse)}</b>`; e.classList.toggle('me', me); });
    } else if (race.job && race.job.mission.kind !== 'duell') {
      const j = race.job, x = j.mission, left = j.left(race.time), text = { tore: `Tor <b>${Math.min(j.next + 1, j.gates.length)}</b>/${j.gates.length}${j.missed ? ` <em>+${j.missed * 3} s</em>` : ''}`, taler: `<b>${j.coins}</b> Taler`, drift: `<b>${j.points}</b> Punkte${j.pending > 40 ? ` <em>+${Math.round(j.pending / 10) * 10}</em>` : ''}`, marmelade: `<b>${j.hits}</b> ${j.hits === 1 ? 'Klecks' : 'Kleckse'}`, duell: '' }[x.kind];
      this.set('lap.n', text, (e) => { e.innerHTML = text; });
      this.set('aim.n', starsFor(x, j.score(k.finish || Math.max(0, race.time), 0)), (e) => { const n = this.last['aim.n'] as number, first = !e.innerHTML; e.innerHTML = stars(n); if (!first) { e.classList.remove('hop'); void e.offsetWidth; e.classList.add('hop'); } });
      if (left !== null) this.set('clock.n', Math.ceil(left * 10), (e) => { e.textContent = left.toFixed(1).replace('.', ','); e.classList.toggle('low', left < 8); });
    } else this.set('lap.n', lapNow, (e) => { e.innerHTML = `Runde <b>${lapNow}</b>/${last}`; });
    this.set('coins.n', k.coins, (e) => { e.innerHTML = `<img src="${this.pics.coin}" alt="Taler">${k.coins}`; });
    if (race.solo && !race.job?.mission.limit) this.set('clock.n', Math.floor(Math.max(0, k.finish || race.time) * 10), (e) => { e.textContent = clock(Math.max(0, k.finish || race.time)); });
    const spin = k.roll > 0, shown = spin ? Object.keys(ITEMS)[Math.floor(time * 13) % 9] : k.item ?? '';
    for (const key of ['slot', 'throw']) this.set(`${key}.i`, `${shown}${spin}${k.count}`, (e) => { const img = e.querySelector('img')!; if (shown) img.src = this.pics.item[shown as keyof Pictures['item']]; img.hidden = !shown; e.querySelector('b')!.textContent = !spin && k.item && k.count > 1 ? `×${k.count}` : ''; e.classList.toggle('full', !spin && !!k.item); e.classList.toggle('spin', spin); });
    this.set('drift.t', tierOf(k.charge) + (k.drift ? 10 : 0), (e) => { e.dataset.t = k.drift ? String(tierOf(k.charge)) : ''; });
    const b = this.controls.base, st = this.el.stick;
    this.set('stick.on', b ? 1 : 0, () => { st.classList.toggle('on', !!b); });
    if (b) { st.style.transform = `translate(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px)`; (st.firstElementChild as HTMLElement).style.transform = `translate(${Math.max(-70, Math.min(70, b.k)).toFixed(1)}px,0)`; this.set('stick.t', k.drift ? tierOf(k.charge) + 1 : 0, () => { st.dataset.t = k.drift ? String(tierOf(k.charge)) : ''; }); }
    this.set('wash.on', k.small > 0 ? 'rain' : k.boost > 0 && k.rocket <= 0 ? 'fast' : k.star > 0 ? 'star' : '', (e) => { e.dataset.on = String(this.last['wash.on']); });
    if (this.beat++ % 3 === 0 && this.shape && this.paper) {
      const { g, shape: s } = this; g.clearRect(0, 0, 192, 192); g.drawImage(this.paper, 0, 0);
      const dot = (x: number, z: number, r: number, c: string, edge: string) => { g.beginPath(); g.arc(s.x + x * s.k, s.z + z * s.k, r, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 3; g.strokeStyle = edge; g.stroke(); };
      if (race.job) for (const [i, q] of race.job.gates.entries()) if (!q.state) { const at = race.track.main.place(q.s, q.lat); dot(at.x, at.z, i === race.job.next ? 7 : 3.5, i === race.job.next ? '#ff8a4a' : '#cfe6f8', '#2b1d33'); }
      for (let i = race.order.length - 1; i >= 0; i--) { const o = race.order[i]; if (!o.human && !o.gone) dot(o.x, o.z, 7, RACERS[o.racer].color, '#2b1d33'); } dot(k.x, k.z, 10, '#ffd35c', '#3a2546');
    }
  }
}
