import './ui.css';
import atlasJson from '../art/atlas.json';
import atlasUrl from '../art/atlas.png?url';
import iconsUrl from '../art/icons.png?url';
import bigUrl from '../art/ulla-gross.png?url';
import { world } from '../data/rooms';
import { GIFTS, NAMES, QUESTS, SHOP, SKILLS, WISHES, ZONES, isQuest } from '../data/talk';
import { CW, T, type Item, type Zone } from '../sim/room';
import { TADS, wishes, type State, type Tad } from '../sim/state';
import { ICONS, type Icon } from './icons';
import { SQ, paintMap } from './map';

type Kid = Node | string | null | false | undefined;
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]): HTMLElementTagNameMap[K] { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter((k): k is Node | string => !!k)); return e; }
const icon = (name: Icon, size = 1) => { const i = el('i', 'wu-icon'); i.style.setProperty('--i', String(ICONS.indexOf(name))); i.style.setProperty('--z', String(size)); return i; };
const big = (cls = '') => { const d = el('div', `wu-ulla ${cls}`); d.style.setProperty('--img', `url(${bigUrl})`); return d; };
/** Any figure of the game as a picture for a menu. */
function figure(sheet: string, k: number) {
  const s = (atlasJson.sheets as Record<string, { clips: Record<string, { frames: number[][] }> }>)[sheet], f = Object.values(s.clips)[0].frames[0][0] * 6, [x, y, w, h] = atlasJson.frames.slice(f, f + 4), d = el('div', 'wu-figure');
  d.style.cssText = `width:${w * k}px;height:${h * k}px;background:url(${atlasUrl}) ${-x * k}px ${-y * k}px / ${atlasJson.w * k}px ${atlasJson.h * k}px`; return d;
}
export const clock = (s: number) => `${Math.floor(s / 3600) ? `${Math.floor(s / 3600)} Std. ` : ''}${Math.floor((s % 3600) / 60)} Min.`;
/** Everything there is to find, in percent. */
export function percent(s: State) { const all = [...world(false).rooms.values()].reduce((n, r) => n + r.items.length, 0) + 6 + Object.keys(QUESTS).length + SHOP.length + GIFTS.length; return Math.floor((100 * (s.items.length + s.bosses.length + Object.keys(QUESTS).filter((q) => (s.talk[q] ?? 0) > 1).length + s.bought.length + s.gifts)) / all); }

export type Beep = 'tap' | 'back' | 'nope' | 'buy' | 'talk' | 'page' | 'map';
export interface Actions { sound(k: Beep, pitch?: number): void; go(): void; fresh(mirror: boolean): void; ride(room: string): void; buy(id: string): boolean; wear(t: Tad): 'an' | 'aus' | 'voll'; /** A screen over the game was closed. */ back(): void }

export class Ui {
  private screen: HTMLElement | null = null; private cover: HTMLElement | null = null; private toastTimer = 0; private toastEl = el('p', 'wu-toast'); private frame = 0;
  onKey: ((code: string) => void) | null = null;
  constructor(private root: HTMLElement, private act: Actions, private haptic: (k: 'tick' | 'bump') => void) {
    root.style.setProperty('--icons', `url(${iconsUrl})`); root.style.setProperty('--icon-count', String(ICONS.length)); this.toastEl.setAttribute('role', 'status'); root.append(this.toastEl);
  }
  get busy() { return !!this.screen; }
  private show(e: HTMLElement | null, cover: HTMLElement | null = null) { cancelAnimationFrame(this.frame); this.screen?.remove(); this.screen = e; this.cover = cover; this.onKey = null; if (e) this.root.append(e); }
  close() { this.show(null); }
  /** CSS pixels at the bottom that a menu hides, so the picture can move up. */
  covered() { return this.cover ? Math.max(0, window.innerHeight - this.cover.getBoundingClientRect().top) : 0; }
  toast(text: string, seconds = 2.6) { clearTimeout(this.toastTimer); this.toastEl.textContent = text; this.toastEl.classList.add('on'); this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove('on'), seconds * 1000); }
  /** Big letters over the running game. */
  private banner = el('div', 'wu-banner'); private bannerTimer = 0;
  headline(text: string, small: string) { clearTimeout(this.bannerTimer); this.banner.remove(); this.banner = el('div', 'wu-banner', text ? el('b', '', text) : null, small ? el('span', '', small) : null); this.root.append(this.banner); this.bannerTimer = window.setTimeout(() => this.banner.remove(), 3200); }
  private button(kids: string | Kid[], cls: string, run: () => void, sound: Beep | null = 'tap') { const b = el('button', cls, ...(Array.isArray(kids) ? kids : [kids])); b.type = 'button'; b.onclick = () => { if (sound) this.act.sound(sound); this.haptic('tick'); run(); }; return b; }
  private leave = () => { this.close(); this.act.back(); };

  /* ------------------------------------------------------------ title and stories */
  title(s: State) {
    const home = el('a', 'wu-back', 'Setzkasten'), begun = !!s.talk.start; home.href = '/';
    const again = (mirror: boolean) => { if (!begun) this.act.fresh(mirror); else this.ask(mirror ? 'In den Spiegelbrunnen?' : 'Wirklich neu anfangen?', mirror ? 'Dieselbe Welt, aber verkehrt herum. Die Seufzer halten mehr aus und tun mehr weh. Dein jetziger Spielstand geht dabei verloren.' : 'Dein jetziger Spielstand geht dabei verloren.', () => this.act.fresh(mirror), () => this.title(s)); };
    const card = el('div', 'wu-start', begun ? el('p', 'wu-stand', el('span', '', icon('wunsch', 0.8), `${wishes(s)}/24`), el('span', '', `${percent(s)} %`), el('span', '', clock(s.time))) : null,
      this.button(begun ? 'Weiter' : 'Hinein in den Brunnen', 'key', () => this.act.go()),
      begun ? el('div', 'wu-two', this.button('Neu anfangen', 'wu-link', () => again(false)), s.done || s.mirror ? this.button('Spiegelbrunnen', 'wu-link gold', () => again(true)) : null) : null);
    this.show(el('section', 'wu-title', el('header', '', home), el('h2', 'wu-logo', ...['Wünschel', 'Unke'].map((w, i) => el('span', '', ...[...w].map((c, k) => { const x = el('b', '', c); x.style.setProperty('--d', String(k + i * 8)); return x; })))), el('p', 'wu-sub', s.mirror ? 'Der Spiegelbrunnen' : 'Ganz unten im Wunschbrunnen'), card), card);
    this.onKey = (k) => { if (k === 'Enter' || k === 'Space') card.querySelector('button')?.click(); };
  }
  private ask(name: string, text: string, yes: () => void, no: () => void) { const card = el('div', 'wu-card', el('h3', '', name), el('p', '', text), el('div', 'wu-two', this.button('Lieber nicht', 'key quiet', no, 'back'), this.button('Ja, los', 'key', yes))); this.show(el('section', 'wu-over', card), card); }
  story(lines: string[], last: string, done: () => void) {
    let i = 0; const p = el('p', '', lines[0]), next = this.button(lines.length > 1 ? 'Weiter' : last, 'key', () => { if (++i >= lines.length) { done(); return; } p.textContent = lines[i]; p.classList.remove('in'); void p.offsetWidth; p.classList.add('in'); next.textContent = i === lines.length - 1 ? last : 'Weiter'; }, 'page'), card = el('div', 'wu-card wu-letter', big(), p, next);
    this.show(el('section', 'wu-over', card), card); this.onKey = (k) => { if (['Enter', 'Space', 'KeyX', 'KeyZ'].includes(k)) next.click(); };
  }
  /** Somebody talks. Letters appear one after the other; a tap shows all, the next one goes on. */
  talk(who: string, lines: string[], done: () => void = this.leave) {
    let i = 0, n = 0; const p = el('p', 'wu-words'), rest = el('span', 'ghost'), said = el('span'), card = el('div', 'wu-card wu-talk', el('div', 'wu-face', figure(who === 'krämer' ? 'kraemer' : who, 2)), el('div', 'wu-say', el('strong', '', NAMES[who]), p), el('i', 'wu-next')); p.append(said, rest);
    const type = () => { n += 0.75; const k = Math.floor(n), all = lines[i]; if (k <= all.length && k !== Math.floor(n - 0.75)) { said.textContent = all.slice(0, k); rest.textContent = all.slice(k); if (k % 4 === 1) this.act.sound('talk', who.length + (k % 5)); } card.classList.toggle('full', k >= all.length); this.frame = requestAnimationFrame(type); };
    const go = () => { if (n < lines[i].length) { n = lines[i].length; said.textContent = lines[i]; rest.textContent = ''; return; } this.haptic('tick'); this.act.sound('page'); n = 0; if (++i >= lines.length) { cancelAnimationFrame(this.frame); done(); } };
    const s = el('section', 'wu-over tap', card); s.onclick = go; this.show(s, card); this.onKey = (k) => { if (['Enter', 'Space', 'KeyX', 'KeyZ', 'KeyY', 'KeyJ', 'KeyK', 'ArrowUp'].includes(k)) go(); }; type();
  }
  /** Something was found. */
  found(i: { icon: Icon; over?: string; name: string; text: string; how?: string }, done: () => void = this.leave) {
    const ok = this.button('Schön!', 'key', done), card = el('div', 'wu-card wu-found', el('div', 'wu-shine', icon(i.icon, 3)), i.over ? el('small', '', i.over) : null, el('h3', '', i.name), el('p', '', i.text), i.how ? el('p', 'wu-how', i.how) : null, ok);
    this.show(el('section', 'wu-over', card), card); const from = performance.now(); ok.disabled = true; setTimeout(() => { ok.disabled = false; }, 450); this.onKey = (k) => { if (performance.now() - from > 450 && ['Enter', 'Space', 'KeyX', 'KeyZ'].includes(k)) ok.click(); };
  }
  item(i: Item, s: State) {
    if (i.kind === 'skill') { const k = SKILLS[i.what as keyof typeof SKILLS]; this.found({ icon: i.what as Icon, over: 'Neue Fähigkeit', name: k.name, text: k.text, how: k.how }); }
    else if (i.kind === 'wish') { const n = wishes(s); this.found({ icon: 'wunsch', over: `Wunsch ${n} von 24`, name: 'Ein verlorener Wunsch', text: `„${WISHES[(n - 1) % WISHES.length]}“` }); }
    else if (i.kind === 'heart') this.found({ icon: 'herzblatt', name: 'Herzblatt', text: 'Du hast jetzt ein Herz mehr, für immer.' });
    else if (i.kind === 'pepper') this.found({ icon: 'pfeffer', name: 'Pfefferkorn', text: 'Scharf! Deine Zunge trifft jetzt härter.' });
    else if (i.kind === 'tad') { const t = TADS[i.what as Tad]; this.found({ icon: i.what as Icon, over: 'Neue Kaulquappe', name: t.name, text: t.text, how: 'Wer mitschwimmt, wählst du auf jeder Seerose' }); }
    else { const q = Object.entries(QUESTS).find(([, v]) => v.item === i.what)!; this.found({ icon: i.what as Icon, over: 'Fundstück', name: q[1].name, text: `Das gehört ${q[0] === 'quacki' ? 'zu Mama Quacki' : NAMES[q[0]]}. Bring es dorthin zurück.` }); }
  }

  /* ------------------------------------------------------------ panels */
  private panel(name: string, line: string, s: State, body: HTMLElement, cls = '', head: Kid = this.purse(s)) { const out = this.button('Zurück', 'key quiet', this.leave, 'back'); this.show(el('section', `wu-panel ${cls}`, el('header', '', el('h2', '', name), head), line ? el('p', 'wu-line', line) : null, body, out)); this.onKey = (k) => { if (k === 'Escape' || k === 'KeyX') out.click(); }; }
  private purse(s: State) { return el('div', 'wu-purse', el('span', '', icon('wunsch', 0.8), String(wishes(s))), el('span', '', icon('groschen', 0.8), String(s.coins))); }
  shop(s: State, scroll = 0) {
    const list = el('div', 'wu-list', ...SHOP.map((g) => { const own = s.bought.includes(g.id), can = !own && s.coins >= g.price, b = el('button', `wu-row${own ? ' own' : can ? ' can' : ''}`, icon(g.icon as Icon, 1.4), el('span', 'wu-text', el('strong', '', g.name), el('small', '', g.text)), el('em', '', ...(own ? ['Gehört dir'] : [icon('groschen', 0.7), String(g.price)]))); b.type = 'button'; b.disabled = own;
      b.onclick = () => { if (this.act.buy(g.id)) { this.act.sound('buy'); this.haptic('bump'); this.shop(s, list.scrollTop); } else { this.act.sound('nope'); this.toast(`Dir fehlen ${g.price - s.coins} Groschen`); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); } }; return b; }));
    this.panel('Krämerladen', 'Alles aus zweiter Schale, alles gut erhalten.', s, list); list.scrollTop = scroll;
  }
  pond(s: State, scroll = 0) {
    const ids = Object.keys(TADS) as Tad[], list = el('div', 'wu-list', ...ids.map((t) => { const own = s.tads.includes(t), on = s.wear.includes(t); if (!own) return el('div', 'wu-row shut', icon(t, 1.4), el('span', 'wu-text', el('strong', '', '???'), el('small', '', 'Schwimmt noch irgendwo herum'))); const b = el('button', `wu-row own${on ? ' on' : ''}`, icon(t, 1.4), el('span', 'wu-text', el('strong', '', TADS[t].name), el('small', '', TADS[t].text)), el('em', '', on ? 'Dabei' : '')); b.type = 'button'; b.setAttribute('aria-pressed', String(on)); b.onclick = () => { const r = this.act.wear(t); this.haptic('tick'); if (r === 'voll') { this.act.sound('nope'); this.toast(s.slots > 1 ? `Mehr als ${s.slots} passen nicht hinter dich` : 'Vorerst kann nur eine mitschwimmen. Der Wunschbaum macht Platz für mehr'); } else { this.act.sound(r === 'an' ? 'buy' : 'back'); this.pond(s, list.scrollTop); } }; return b; }));
    this.panel('Kaulquappen', s.slots > 1 ? `${s.slots} dürfen mitschwimmen. Jede kann etwas anderes.` : 'Eine darf mitschwimmen. Jede kann etwas anderes.', s, list, '', el('div', 'wu-slots', ...Array.from({ length: s.slots }, (_, i) => (s.wear[i] ? icon(s.wear[i], 1) : icon('slot', 1))))); list.scrollTop = scroll;
  }
  tree(s: State) {
    const n = wishes(s), next = GIFTS[s.gifts], list = el('div', 'wu-list', next ? el('div', 'wu-goal', icon('wunsch', 1.2), el('span', '', `Noch ${next.at - n} ${next.at - n === 1 ? 'Wunsch' : 'Wünsche'} bis zum nächsten Geschenk`)) : null, el('div', 'wu-gifts', ...GIFTS.map((g, i) => el('div', i < s.gifts ? 'have' : '', icon(i < s.gifts ? ({ slot: 'slot', tad: 'polli', pepper: 'pfeffer', heart: 'herzblatt', crown: 'krone' } as const)[g.what] : 'wunsch', 1), el('small', '', String(g.at))))), ...WISHES.slice(0, n).map((w) => el('q', 'wu-wish', w)));
    this.panel('Wunschbaum', n ? 'Diese Wünsche hast du heimgebracht. Sie leuchten schon.' : 'Er war einmal voller Lichter. Bring ihm verlorene Wünsche.', s, list);
  }
  bucket(s: State, here: string) {
    const rooms = world(s.mirror).rooms, list = el('div', 'wu-list', ...s.buckets.map((id) => rooms.get(id)!).sort((a, b) => a.cy - b.cy).map((r) => { const b = this.button([el('i', 'wu-zone'), el('span', 'wu-text', el('strong', '', r.def.name ?? ''), el('small', '', ZONES[r.zone])), r.id === here ? el('em', '', 'Hier') : null], `wu-row own zone-${r.zone}${r.id === here ? ' on' : ''}`, () => { if (r.id !== here) this.act.ride(r.id); }); b.disabled = r.id === here; return b; }));
    this.panel('Eimerfahrt', 'Einsteigen, festhalten, wohin darf es gehen?', s, list);
  }
  map(s: State, target: string | null) {
    const c = el('canvas', 'wu-map'), box = el('div', 'wu-chart', c), me = big('wu-me'), at = paintMap(c, s, target), k = () => c.clientWidth / c.width; box.append(me); c.style.width = `${c.width * 1.35}px`;
    const zones = [...new Set(s.seen.map((i) => { for (const r of world(s.mirror).rooms.values()) { const x = i % 26, y = Math.floor(i / 26); if (x >= r.cx && x < r.cx + r.cw && y >= r.cy && y < r.cy + r.ch) return r.zone; } return 'grund' as Zone; }))];
    this.panel('Karte', target ? 'Der rote Kreis zeigt, wohin Gustav dich schickt.' : 'Gelbe Stummel sind Wege, die du noch nicht gegangen bist.', s, box, 'wu-chartpanel', el('div', 'wu-purse', el('span', '', `${percent(s)} %`)));
    box.after(el('div', 'wu-legend', ...zones.map((z) => el('span', `zone-${z}`, el('i', 'wu-zone'), ZONES[z]))));
    me.style.left = `${at.x * k()}px`; me.style.top = `${at.y * k()}px`; box.scrollLeft = at.x * k() - box.clientWidth / 2; box.scrollTop = at.y * k() - box.clientHeight / 2; void SQ; void CW; void T;
  }
  end(s: State, done: () => void) {
    const n = wishes(s), card = el('div', 'wu-card wu-end', big('wu-cheer'), el('small', '', s.mirror ? 'Auch im Spiegel' : 'Der Brunnen ist frei'), el('h3', '', n === 24 ? 'Alle Wünsche sind oben!' : 'Die Wünsche steigen wieder!'), el('div', 'wu-tally', ...([['wunsch', `${n}/24`, 'Wünsche'], ['herz', String(s.falls), s.falls === 1 ? 'Nickerchen' : 'Nickerchen'], ['krone', `${percent(s)} %`, 'gefunden'], ['zack', clock(s.time), 'unterwegs']] as const).map(([i, b, t]) => el('div', '', icon(i), el('b', '', b), el('small', '', t)))), el('p', '', s.mirror ? 'Danke, dass du noch einmal hinabgestiegen bist.' : 'Im Titel wartet jetzt der Spiegelbrunnen. Aber vielleicht gibt es hier unten noch etwas zu finden?'), this.button('Weiter quaken', 'key', done));
    this.show(el('section', 'wu-over', card), card);
  }
}
export { isQuest };
