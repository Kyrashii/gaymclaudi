import './ui.css';
import { ladderAt, type Ladder } from '../leiter/leiter';
import { EARS_NEEDED, HATS, HAT_FRAME, NEEDED, today, type Progress } from '../progress';
import { APPENDIX, CHAPTERS } from '../seiten/seiten';
import { LOOKS, NAME, PEOPLE, STORY, type Line } from '../seiten/leute';
import { LEVELS } from '../sim/dice';
import { COMPOUNDS, PICTURES } from '../sim/lists';
import { ENTRY } from '../sim/texts';
import { bodyHtml, hatHtml, picHtml, signHtml, type Sign } from '../view/art';

export const ALL = [...PICTURES, ...COMPOUNDS];
const stars = (n: number, px = 20) => [0, 1, 2].map((i) => signHtml(i < n ? 'star' : 'nostar', px)).join('');
export const nice = (w: string) => w.replace('+', '-');
const DAY = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

/** Menus, cards and talk. Every button carries data-a (what) and data-v (which). */
export class Ui {
  readonly root = document.createElement('div');
  private screen: HTMLElement | null = null; private top: HTMLElement; private note: HTMLElement; private noteTimer = 0; private onLine: (() => void) | null = null;
  constructor(parent: HTMLElement, private act: (a: string, v: string) => void, private sound: (k: 'tap' | 'page' | 'blabla' | 'star') => void) {
    this.root.className = 'sf'; this.root.innerHTML = '<div class="sf-top" hidden><button data-a="back" aria-label="Zurück"><b></b></button><span></span></div><div class="sf-note" role="status"></div>'; parent.append(this.root); this.top = this.root.querySelector('.sf-top')!; this.note = this.root.querySelector('.sf-note')!;
    this.root.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-a]'); if (!b || (b as HTMLButtonElement).disabled) return; this.sound('tap'); this.act(b.dataset.a!, b.dataset.v ?? ''); });
  }
  bar(title: string | null) { this.top.hidden = title === null; this.top.querySelector('span')!.innerHTML = title ?? ''; }
  toast(html: string, ms = 2600, low = false) { this.note.innerHTML = html; this.note.classList.toggle('low', low); this.note.classList.add('on'); clearTimeout(this.noteTimer); this.noteTimer = window.setTimeout(() => this.note.classList.remove('on'), ms); }
  hush() { this.note.classList.remove('on'); }
  close() { this.screen?.remove(); this.screen = null; this.onLine = null; }
  get open() { return !!this.screen; }
  private show(cls: string, html: string, keepScroll = false) { const y = keepScroll ? this.screen?.querySelector('.sf-scroll')?.scrollTop ?? 0 : 0; this.close(); const el = document.createElement('div'); el.className = `sf-screen ${cls}`; el.innerHTML = html; this.root.append(el); this.screen = el; if (y) el.querySelector('.sf-scroll')!.scrollTop = y; return el; }
  private paper(title: string, body: string, foot = '', keep = false, cls = '') { return this.show(`sf-paper ${cls}`, `<header><button class="sf-back" data-a="home" aria-label="Zurück"><b></b></button><h2>${title}</h2></header><div class="sf-scroll">${body}</div>${foot ? `<footer>${foot}</footer>` : ''}`, keep); }

  /* ------------------------------------------------ title */
  title(p: Progress) {
    const next = p.next(), begun = Object.keys(p.data.stars).length > 0 || !!p.data.begun, tiles = (w: string, k: number) => `<div>${[...w].map((c, i) => `<b class="sf-tile" style="--r:${((i * 5 + k * 3) % 7) - 3};--i:${i + k}">${c}</b>`).join('')}</div>`;
    const fresh = p.data.fresh.length, hats = HATS.filter((_, i) => p.hatOpen(i)).length - p.data.hatsSeen, day = p.data.days[today()] ?? 0;
    const tile = (a: string, s: Sign, name: string, o: { lock?: boolean; dot?: string | number | false } = {}) => `<button class="sf-mode${o.lock ? ' locked' : ''}" ${o.lock ? `data-a="locked" data-v="${a}"` : `data-a="${a}"`}>${signHtml(o.lock ? 'lock' : s, 39)}<span>${name}</span>${o.dot ? `<u>${o.dot}</u>` : ''}</button>`;
    this.show('sf-title', `<h1 aria-label="Silbenfischchen">${tiles('SILBEN', 0)}${tiles('FISCHCHEN', 6)}</h1><div class="sf-menu"><button class="key sf-go" data-a="read">${begun ? `Weiterlesen <small>Seite ${next.id}</small>` : 'Buch aufklappen'}</button><div class="sf-modes">
      ${tile('book', 'home', 'Kapitel')}${tile('ladder', 'ladder', 'Wortleiter', { lock: !p.open('leiter') })}${tile('day', 'calendar', 'Tagesblatt', { lock: !p.open('tag'), dot: p.open('tag') && day !== 7 && '!' })}${tile('loose', 'loose', 'Lose Blätter', { lock: !p.open('lose') })}
      ${tile('album', 'album', 'Wörterbuch', { dot: fresh })}${tile('hats', 'hat', 'Hüte', { dot: hats > 0 && hats })}${tile('own', 'own', 'Deine Seite', { lock: !p.open('eigene') })}<a class="sf-mode" href="/">${signHtml('undo', 39)}<span>Zum Regal</span></a></div></div>`);
  }

  /* ------------------------------------------------ chapters */
  book(p: Progress, c: number) {
    const s = STORY[c], pages = CHAPTERS[c], open = p.chapterOpen(c), got = pages.reduce((a, q) => a + p.stars(q.id), 0), ears = pages.filter((q) => p.data.ears.includes(q.id)).length, all = pages.filter((q) => q.secret).length;
    const body = open ? `<div class="sf-pages">${pages.map((q) => { const o = p.pageOpen(q), n = p.stars(q.id); return `<button class="sf-page${n ? ' done' : ''}${o ? '' : ' shut'}${p.data.ears.includes(q.id) ? ' ear' : n && q.secret ? ' noear' : ''}" ${o ? `data-a="page" data-v="${q.id}"` : 'disabled'}><b>${q.n + 1}</b><span>${o ? q.title : '…'}</span><em>${o ? stars(n, 18) : signHtml('lock', 20)}</em></button>`; }).join('')}</div>`
      : `<div class="sf-locked">${signHtml('lock', 78)}<p>${c === APPENDIX ? `Der Anhang klebt noch zu. Löse ${NEEDED} Seiten im Traum und finde ${EARS_NEEDED} goldene Eselsohren. Du hast ${p.data.ears.length}.` : `Löse ${NEEDED} Seiten in „${STORY[c - 1].name}“, dann klappt dieses Kapitel auf.`}</p></div>`;
    const el = this.paper('Kapitel', `<div class="sf-chapter" data-theme="${c}"><button data-a="book" data-v="${c - 1}" ${c ? '' : 'disabled'} aria-label="Voriges Kapitel">‹</button><div><small>${c === APPENDIX ? 'Bonus' : `Kapitel ${c + 1}`}</small><h3>${s.name}</h3><p>${s.sub}</p></div><button data-a="book" data-v="${c + 1}" ${c < APPENDIX ? '' : 'disabled'} aria-label="Nächstes Kapitel">›</button><div class="sf-cast">${[...new Set(s.cast)].slice(0, 4).map((w) => bodyHtml(w, open ? 'da' : 'blink', 72)).join('')}</div><div class="sf-sum"><span>${signHtml('star')} ${got}/${pages.length * 3}</span>${all ? `<span>${signHtml('ear')} ${ears}/${all}</span>` : ''}</div></div>${body}`);
    el.querySelector('.sf-page:not(.done):not(.shut)')?.scrollIntoView({ block: 'center' });
  }

  /* ------------------------------------------------ dictionary */
  album(p: Progress, which: string) {
    const seen = new Set(p.data.seen), fresh = new Set(p.data.fresh), list = which === 'neu' ? ALL.filter((w) => fresh.has(w)) : which === 'kleb' ? COMPOUNDS : [...PICTURES].sort((a, b) => a.localeCompare(b, 'de'));
    this.paper(`Wörterbuch <small>${seen.size}/${ALL.length}</small>`, `<div class="sf-grid">${list.map((w) => (seen.has(w) ? `<button data-a="entry" data-v="${w}">${picHtml(w)}<span>${nice(w)}</span>${fresh.has(w) ? '<u>neu</u>' : ''}</button>` : `<div class="unknown">${picHtml(w)}<span>${'·'.repeat(Math.min(12, w.length))}</span></div>`)).join('') || '<p class="sf-empty">Nichts Neues. Tausch ein paar Buchstaben!</p>'}</div>`, `<div class="sf-tabs">${[['alle', 'Alle'], ['kleb', 'Geklebt'], ['neu', `Neu${fresh.size ? ` ${fresh.size}` : ''}`]].map(([v, t]) => `<button class="${v === which ? 'on' : ''}" data-a="album" data-v="${v}">${t}</button>`).join('')}</div>`, false);
  }
  entry(w: string, close: string) { const el = document.createElement('div'); el.className = 'sf-over'; el.innerHTML = `<div class="sf-card sf-entry"><div class="sf-frame">${picHtml(w, 168, 'hop')}</div><h3>${nice(w)}</h3><p>${ENTRY.get(w)!.note}</p><small>Silbes Wörterbuch, ${w.length < 5 ? 'dünner Band' : w.includes('+') ? 'klebriger Band' : 'dicker Band'}</small><button class="key" data-a="shut" data-v="${close}">Zuklappen</button></div>`; this.screen?.append(el); }
  shut() { this.root.querySelector('.sf-over')?.remove(); }

  /* ------------------------------------------------ hats */
  hats(p: Progress) {
    this.paper(`Hüte <small>${signHtml('star')} ${p.allStars}</small>`, `<div class="sf-mirror">${bodyHtml('silbe', 'froh', 144, p.data.hat < 0 ? -1 : HAT_FRAME[p.data.hat])}</div><div class="sf-hats"><button class="${p.data.hat < 0 ? 'on' : ''}" data-a="hat" data-v="-1"><i class="sf-none"></i><span>Ohne</span></button>${HATS.map((h, i) => (p.hatOpen(i) ? `<button class="${p.data.hat === i ? 'on' : ''}" data-a="hat" data-v="${i}"><i class="sf-hat">${hatHtml(HAT_FRAME[i], 72)}</i><span>${h.name}</span></button>` : `<div class="shut"><i class="sf-hat">${hatHtml(HAT_FRAME[i], 72)}</i><span>${signHtml('star', 18)} ${h.at}</span></div>`)).join('')}</div>`, '', true);
  }

  /* ------------------------------------------------ the day and loose pages */
  day(p: Progress, now = today()) {
    const bits = p.data.days[now] ?? 0, n = p.streak(now), d = new Date();
    const row = (i: number, s: Sign, t: string, sub: string) => `<button class="sf-row${bits & (1 << i) ? ' done' : ''}" data-a="daily" data-v="${i}">${signHtml(s, 52)}<span><b>${t}</b><small>${sub}</small></span>${bits & (1 << i) ? signHtml('star', 39) : ''}</button>`;
    this.paper('Tagesblatt', `<div class="sf-date"><b>${d.getDate()}</b><span>${DAY[d.getDay()]}</span></div>${row(0, 'loose', 'Frühstücksseite', 'Zwei Wünsche, zum Wachwerden')}${row(1, 'hint', 'Abendseite', 'Etwas zum Grübeln')}${row(2, 'ladder', 'Leiter des Tages', 'Von einem Wort zum anderen')}<div class="sf-week">${Array.from({ length: 7 }, (_, k) => { const t = now - 6 + k, b = p.data.days[t] ?? 0; return `<i class="${b === 7 ? 'full' : b ? 'some' : ''}${t === now ? ' now' : ''}">${b === 7 ? signHtml('star') : ''}</i>`; }).join('')}</div><p class="sf-hintline">${n > 1 ? `${signHtml('flame')} ${n} Tage in Folge. Silbe ist stolz auf dich.` : 'Morgen liegt hier ein neues Blatt. Für alle dasselbe.'}</p>`);
  }
  loose(p: Progress) {
    this.paper('Lose Blätter', `<p class="sf-hintline">Diese Seiten sind aus dem Buch gefallen. Es werden nie weniger.</p>${LEVELS.map((l, i) => `<button class="sf-row" data-a="deal" data-v="${i}">${picHtml(['EI', 'KNOPF', 'BRILLE', 'LÖWE', 'FEE'][i], 56)}<span><b>${l.name}</b><small>${['Zwei Wünsche, wenige Züge', 'Schütteln erlaubt', 'Drei Wünsche, mit Kleber', 'Für Leute mit Wörterbuch im Bauch', 'Mit Fragezeichen und Gänsefüßchen'][i]}</small></span><em>${p.data.loose.done[i] || ''}</em></button>`).join('')}`);
  }

  /* ------------------------------------------------ ladders */
  ladder(p: Progress) {
    const n = p.data.ladder.n, l = ladderAt(n), row = (q: Ladder) => `<div class="sf-pair">${picHtml(q.from, 84)}<i>${signHtml('ladder', 52)}<small>${q.par} Sprossen</small></i>${picHtml(q.to, 84)}</div><div class="sf-names"><b>${q.from}</b><b>${q.to}</b></div>`;
    this.paper('Wortleiter', `<div class="sf-card flat"><small>Leiter ${n + 1}</small>${row(l)}<button class="key" data-a="climb">${p.data.ladder.way.length > 1 ? 'Weiterklettern' : 'Hochklettern'}</button></div><p class="sf-hintline">Tausch bei jeder Sprosse genau einen Buchstaben. Jedes Zwischenwort muss es wirklich geben, auch gebeugt. Wer einen kürzeren Weg findet als Silbe, bekommt eine Krone.</p><div class="sf-sum big"><span>${signHtml('ladder', 39)} ${n}</span><span>${signHtml('crown', 39)} ${p.data.ladder.crowns}</span></div>`);
  }

  /* ------------------------------------------------ talk */
  /** Plays a scene line by line; a tap finishes the line, the next one goes on. */
  talk(lines: Line[], hat: number, done: () => void) {
    const el = this.show('sf-talk', `<button class="sf-skip">Überspringen</button><div class="sf-actors"></div><div class="sf-speech"><h4></h4><p></p><i></i></div>`), p = el.querySelector('p')!, h = el.querySelector('h4')!, actors = el.querySelector('.sf-actors')!, last: Line[] = [];
    let at = -1, timer = 0, shown = 0, full = ''; const end = () => { clearInterval(timer); this.close(); done(); };
    const draw = () => { p.innerHTML = `${full.slice(0, shown)}<s>${full.slice(shown)}</s>`; };
    const next = () => {
      if (at >= 0 && shown < full.length) { shown = full.length; draw(); clearInterval(timer); face(false); return; }
      if (++at >= lines.length) { end(); return; } const l = lines[at], k = last.findIndex((x) => x.who === l.who); if (k >= 0) last[k] = l; else { if (last.length > 1) last.splice(last.findIndex((x) => x.who !== lines[at - 1].who && x.who !== 'silbe') >= 0 ? last.findIndex((x) => x.who !== lines[at - 1].who && x.who !== 'silbe') : 0, 1); last.push(l); last.sort((a, b) => Number(b.who === 'silbe') - Number(a.who === 'silbe')); }
      full = l.text; shown = 0; h.textContent = NAME[l.who]; h.className = l.who; draw(); face(true); clearInterval(timer); let n = 0; timer = window.setInterval(() => { if (!el.isConnected) { clearInterval(timer); return; } shown = Math.min(full.length, shown + 1); if (n++ % 3 === 0 && /\w/.test(full[shown - 1] ?? '')) this.sound('blabla'); draw(); if (n % 5 === 0) face(n % 10 === 0); if (shown >= full.length) { clearInterval(timer); face(false); } }, 24);
    };
    const face = (open: boolean) => { actors.innerHTML = last.map((l) => { const me = l === lines[at], look = me && open ? (l.look === 'traurig' || l.look === 'blink' ? l.look : 'rede') : l.look === 'rede' ? 'da' : l.look ?? 'da'; return `<div class="${me ? 'on' : ''}">${bodyHtml(l.who, LOOKS.includes(look) ? look : 'da', innerHeight > 700 ? 168 : 144, l.who === 'silbe' ? hat : -1)}</div>`; }).join(''); };
    this.onLine = next; el.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('.sf-skip')) end(); else this.onLine?.(); }); next();
  }

  /* ------------------------------------------------ results */
  result(o: { title: string; stars: number; text: string; moves: string; next: string | null; nextLabel?: string; again: boolean; ear?: string; crown?: boolean; hat: number; found: string[] }) {
    const el = this.show('sf-result', `<div class="sf-card"><div class="sf-hero">${bodyHtml('silbe', 'froh', 144, o.hat)}</div><h3>${o.title}</h3><div class="sf-stars">${[0, 1, 2].map((i) => `<i class="${i < o.stars ? 'on' : ''}" style="--i:${i}">${signHtml(i < o.stars ? 'star' : 'nostar', 52)}</i>`).join('')}</div><p>${o.text}</p><small>${o.moves}</small>${o.crown ? `<p class="sf-ear">${signHtml('crown', 39)} Kürzer als Silbes Weg!</p>` : ''}${o.ear ? `<p class="sf-ear">${signHtml('ear', 26)} ${o.ear}</p>` : ''}${o.found.length ? `<div class="sf-found">${o.found.slice(0, 6).map((w) => picHtml(w, 42)).join('')}<span>neu im Wörterbuch</span></div>` : ''}<div class="sf-pairkeys">${o.again ? '<button class="key quiet" data-a="again">Nochmal</button>' : ''}<button class="key" data-a="${o.next ?? 'leave'}">${o.nextLabel ?? 'Umblättern'}</button></div></div>`);
    for (let i = 0; i < o.stars; i++) setTimeout(() => el.isConnected && this.sound('star'), 350 + i * 260);
  }
  /** Explains something new, once. */
  lesson(title: string, text: string, demo: string, done: () => void) { const el = this.show('sf-result', `<div class="sf-card">${demo}<h3>${title}</h3><p>${text}</p><button class="key sf-ok">Alles klar</button></div>`); el.querySelector<HTMLElement>('.sf-ok')!.onclick = () => { this.sound('tap'); this.close(); done(); }; }
  /** The tray for one's own page. */
  own(p: Progress, hat: number, chosen: boolean, name: string) {
    const list = ALL.filter((w) => p.data.seen.includes(w)), cast = PEOPLE.filter((w) => w === 'silbe' || STORY.some((s, c) => s.cast.includes(w) && c <= APPENDIX && p.chapterOpen(c))), off = chosen ? '' : 'disabled'; const old = this.screen?.classList.contains('sf-own') ? this.screen.querySelector('.sf-tray')!.scrollLeft : 0;
    const el = this.show('sf-own', `<div class="sf-owntools"><button class="key quiet" data-a="back-drop">${name}</button><button class="key quiet" data-a="own-flip" ${off}>Drehen</button><button class="key quiet" data-a="own-front" ${off}>Nach vorn</button><button class="key quiet" data-a="own-off" ${off}>Weg</button><button class="key" data-a="own-photo">Foto</button></div><div class="sf-tray">${cast.map((w) => `<button data-a="own-add" data-v="@${w}" aria-label="${NAME[w]}">${bodyHtml(w, 'froh', 72, w === 'silbe' ? hat : -1)}</button>`).join('')}${list.map((w) => `<button data-a="own-add" data-v="${w}" aria-label="${nice(w)}">${picHtml(w)}</button>`).join('')}</div>`); el.querySelector('.sf-tray')!.scrollLeft = old;
  }
  flash() { const el = document.createElement('div'); el.className = 'sf-flash'; el.addEventListener('animationend', () => el.remove()); this.root.append(el); }
  get tray() { return this.screen?.getBoundingClientRect() ?? null; }
}
