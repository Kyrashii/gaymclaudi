import { ANY, QUOTE, known, nailed, sortLetters, type Rules } from '../sim/rules';
import { bodyHtml, drawable, picHtml, signHtml } from '../view/art';
import type { Look } from '../seiten/leute';

export interface Hands {
  swap(at: number, letter: string): void; add(at: number, letter: string): void; eat(at: number): void; quote(at: number): void; shake(to: string): void;
  undo(): void; hint(): void; cut(): void; glue(): void; reset(): void; riddle(): void;
  /** The finger carries a letter over the stage. */
  over(x: number, y: number): void;
  sound(k: 'lift' | 'back' | 'tap' | 'slide'): void;
  say(text: string): void;
}
interface Held { from: 'belly' | 'word'; i: number; letter: string }
type Aim = { t: 'swap' | 'gap' | 'move'; at: number } | { t: 'eat' } | null;
/** How a tile looks: the quotation marks are one sign in the belly. */
const face = (c: string) => (c === QUOTE ? '„“' : c), odd = (c: string) => (c === QUOTE ? ' quote' : c === ANY ? ' any' : '');
const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);

/** The lower part of the screen: a riddle, the word in letters, Silbe's belly and a few tools. */
export class Panel {
  readonly el = document.createElement('div');
  private word = ''; private belly = ''; private slot = 0; private rules: Rules = {};
  /** Letters of the word in a loose order, while somebody shuffles them. */
  private draft: number[] | null = null;
  private picked: Held | null = null; private drag: { held: Held; id: number; x0: number; y0: number; moved: boolean; ghost: HTMLElement; tile: HTMLElement } | null = null; private aim: Aim = null; private stop = new AbortController(); private lookTimer = 0;
  hat = -1;
  constructor(parent: HTMLElement, private on: Hands) {
    this.el.className = 'sf-panel';
    this.el.innerHTML = `<button class="sf-say" data-t="riddle"><span class="sf-face"></span><span class="sf-text"></span></button><div class="sf-word"></div><div class="sf-belly"><span class="sf-silbe"></span><div class="sf-letters"></div></div>
      <div class="sf-tools"><button data-t="undo" aria-label="Zurück">${signHtml('undo', 39)}</button><button data-t="hint" aria-label="Tipp">${signHtml('hint', 39)}</button><button data-t="glue" aria-label="Kleben">${signHtml('glue', 39)}</button><button data-t="cut" aria-label="Schere">${signHtml('cut', 39)}</button><button data-t="reset" aria-label="Von vorn">${signHtml('shake', 39)}</button><span class="sf-count"></span></div>`;
    parent.append(this.el);
    this.el.addEventListener('click', (e) => { const t = (e.target as HTMLElement).closest<HTMLElement>('[data-t]')?.dataset.t as 'undo' | undefined; if (t) { this.clear(); this.on[t](); } });
    const o = { signal: this.stop.signal };
    this.el.addEventListener('pointerdown', (e) => this.down(e), o); addEventListener('pointermove', (e) => this.move(e), o);
    addEventListener('pointerup', (e) => this.up(e, false), o); addEventListener('pointercancel', (e) => this.up(e, true), o);
    this.look('da');
  }
  private q<T extends HTMLElement = HTMLElement>(s: string) { return this.el.querySelector<T>(s)!; }

  /* ------------------------------------------------ showing */
  show(word: string, belly: string, slot: number, rules: Rules, o: { undo: boolean; moves: string; pairs: boolean; room: boolean }) {
    const same = slot === this.slot && word === this.word, oldWord = slot === this.slot ? this.word : '', oldBelly = this.belly;
    this.word = word; this.belly = belly; this.slot = slot; this.rules = rules; if (!same) this.draft = null; this.picked = null;
    this.el.querySelector('.sf-choose')?.remove(); this.paintWord(oldWord); this.paintBelly(oldBelly); this.tools(o);
  }
  tools(o: { undo: boolean; moves: string; pairs: boolean; room: boolean }) {
    this.q<HTMLButtonElement>('[data-t=undo]').disabled = !o.undo; this.q('[data-t=glue]').hidden = !this.rules.glue || this.word.includes('+'); this.q('[data-t=cut]').hidden = !this.word.includes('+'); this.q('.sf-count').innerHTML = o.moves;
  }
  private paintWord(old: string) {
    const glued = this.word.includes('+'), cs = [...this.word], order = this.draft ?? cs.map((_, i) => i), n = cs.length, el = this.q('.sf-word');
    el.style.setProperty('--n', String(n)); el.classList.toggle('loose', !!this.draft); el.classList.toggle('grow', !!this.rules.grow && !glued);
    // Only letters that changed place or shape hop.
    const was = [...old], fresh = (i: number) => old && was[i] !== cs[i] && was[i + (was.length - n)] !== cs[i];
    el.innerHTML = order.map((i, k) => (cs[i] === '+' ? '<i class="sf-glue"></i>' : `<b class="sf-tile${nailed(this.rules, this.slot, i) ? ' nail' : ''}${glued ? ' stuck' : ''}${fresh(i) ? ' in' : ''}" data-w="${k}" style="--r:${((i * 37 + this.slot * 13) % 7) - 3}">${cs[i]}</b>`)).join('');
  }
  private paintBelly(old: string) {
    const left = [...old]; this.q('.sf-letters').innerHTML = [...this.belly].map((c, i) => { const k = left.indexOf(c); if (k >= 0) left.splice(k, 1); return `<b class="sf-tile soft${odd(c)}${k < 0 && old !== '' ? ' in' : ''}" data-b="${i}" style="--r:${((i * 29) % 9) - 4}">${face(c)}</b>`; }).join('') || '<em>Bauch leer</em>';
    this.q('.sf-letters').style.setProperty('--m', String(Math.max(4, this.belly.length)));
  }
  say(face: string, html: string, mood = '') { this.q('.sf-face').innerHTML = face; const t = this.q('.sf-text'); t.innerHTML = html; t.style.fontSize = ''; const s = this.q('.sf-say'); s.className = `sf-say ${mood}`; void s.offsetWidth; s.classList.add('new'); for (let px = 18; px > 13 && t.offsetHeight > s.clientHeight - 4; px--) t.style.fontSize = `${px}px`; }
  /** Silbe's face next to her belly. */
  look(l: Look, ms = 0) { this.q('.sf-silbe').innerHTML = bodyHtml('silbe', l, 72, this.hat); clearTimeout(this.lookTimer); if (ms) this.lookTimer = window.setTimeout(() => this.look('da'), ms); }
  wiggle() { const w = this.q('.sf-word'); w.classList.remove('no'); void w.offsetWidth; w.classList.add('no'); }
  /** Shows where a letter should go: glowing tiles, and a ghost that wanders there. */
  hint(o: { letter?: string; at?: number; kind: 'swap' | 'add' | 'eat' | 'shake' | 'glue' | 'cut' | 'quote' }) {
    this.unhint(); const at = o.at ?? 0, tiles = [...this.el.querySelectorAll<HTMLElement>('[data-w]')];
    let from: HTMLElement | undefined, to: HTMLElement | undefined;
    if (o.kind === 'swap' || o.kind === 'add' || o.kind === 'quote') { from = this.q(`[data-b="${this.belly.indexOf(o.letter!)}"]`); to = tiles[Math.min(at, tiles.length - 1)]; } else if (o.kind === 'eat') { from = tiles[at]; to = this.q('.sf-letters'); } else if (o.kind === 'cut' || o.kind === 'glue') this.q(`[data-t=${o.kind}]`).classList.add('hinted'); else tiles.forEach((t) => t.classList.add('hinted'));
    if (!from || !to) return; from.classList.add('hinted'); if (o.kind !== 'eat') to.classList.add('hinted');
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), g = document.createElement('b'); g.className = 'sf-tile sf-ghost sf-way'; g.textContent = from.textContent; const dx = b.left + b.width / 2 - a.left - a.width / 2 + (o.kind === 'add' ? (at >= tiles.length ? b.width * 0.55 : -b.width * 0.55) : 0);
    g.style.cssText = `left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px;--dx:${dx}px;--dy:${b.top + b.height / 2 - a.top - a.height / 2}px`; this.el.append(g);
  }
  /** Lights up one of the tools. */
  glow(tool: 'undo' | 'reset') { this.unhint(); this.q(`[data-t=${tool}]`).classList.add('hinted'); }
  unhint() { this.el.querySelectorAll('.hinted').forEach((e) => e.classList.remove('hinted')); this.el.querySelector('.sf-way')?.remove(); }
  /** Puts loose letters back. */
  clear() { this.pick(null); if (this.draft) { this.draft = null; this.paintWord(''); } }
  get loose() { return !!this.draft; }

  /* ------------------------------------------------ fingers */
  private held(e: Event): { held: Held; tile: HTMLElement } | null {
    const tile = (e.target as HTMLElement).closest<HTMLElement>('.sf-tile'); if (!tile || tile.classList.contains('sf-way')) return null;
    if (tile.dataset.b !== undefined) return { tile, held: { from: 'belly', i: Number(tile.dataset.b), letter: this.belly[Number(tile.dataset.b)] } };
    return tile.dataset.w !== undefined ? { tile, held: { from: 'word', i: Number(tile.dataset.w), letter: tile.textContent! } } : null;
  }
  private down(e: PointerEvent) {
    if (this.drag || (e.pointerType === 'mouse' && e.button)) return; const h = this.held(e); if (!h) return; e.preventDefault(); this.unhint();
    const r = h.tile.getBoundingClientRect(), ghost = document.createElement('b'); ghost.className = `sf-tile sf-ghost${h.held.from === 'belly' ? ` soft${odd(h.held.letter)}` : ''}`; ghost.textContent = face(h.held.letter); ghost.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    this.drag = { ...h, id: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false, ghost };
  }
  private move(e: PointerEvent) {
    const d = this.drag; if (!d || e.pointerId !== d.id) return; const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
    if (!d.moved) { if (Math.hypot(dx, dy) < 7) return; if (d.held.from === 'word' && this.word.includes('+')) return; d.moved = true; this.pick(null); if (d.held.from === 'belly' && this.draft) { this.draft = null; this.paintWord(''); } this.el.append(d.ghost); d.tile.classList.add('gone'); this.on.sound('lift'); }
    // The tile floats above the finger, or nobody sees it.
    const up = e.pointerType === 'mouse' ? 0 : 30; d.ghost.style.transform = `translate(${dx}px,${dy - up}px) rotate(${Math.max(-12, Math.min(12, dx * 0.08))}deg) scale(1.1)`;
    const was = JSON.stringify(this.aim); this.aim = this.target(d.held, e.clientX, e.clientY - up * 0.5); if (JSON.stringify(this.aim) !== was) { this.showAim(); if (this.aim) this.on.sound('slide'); }
    if (!this.aim && d.held.from === 'belly') this.on.over(e.clientX, e.clientY - up);
  }
  private target(h: Held, x: number, y: number): Aim {
    const row = this.q('.sf-word').getBoundingClientRect(), tiles = [...this.el.querySelectorAll<HTMLElement>('.sf-word [data-w]')]; if (this.word.includes('+')) return null;
    const lock = nailed(this.rules, this.slot);
    if (y > row.top - 26 && y < row.bottom + 16) {
      const boxes = tiles.map((t) => ({ l: t.offsetLeft + row.left, w: t.offsetWidth }));
      if (h.from === 'word') { if (!this.rules.shake || lock) return null; let at = boxes.findIndex((b) => x < b.l + b.w); if (at < 0) at = boxes.length - 1; return at === h.i ? null : { t: 'move', at }; }
      if (this.rules.grow && !lock && h.letter !== QUOTE) for (let i = 0; i < boxes.length; i++) { const b = boxes[i], r = (x - b.l) / b.w; if (r < 0.2) return { t: 'gap', at: i }; if (r <= 0.8) return { t: 'swap', at: i }; if (i === boxes.length - 1) return { t: 'gap', at: i + 1 }; }
      let best = -1, d = 40; boxes.forEach((b, i) => { const e = Math.abs(x - b.l - b.w / 2); if (e < d) { d = e; best = i; } }); return best >= 0 ? { t: 'swap', at: best } : null;
    }
    const low = this.q('.sf-belly').getBoundingClientRect(); return h.from === 'word' && y > low.top - 8 && y < low.bottom + 30 ? { t: 'eat' } : null;
  }
  private showAim() {
    const tiles = [...this.el.querySelectorAll<HTMLElement>('.sf-word [data-w]')], a = this.aim, from = this.drag?.held;
    tiles.forEach((t, i) => { let shift = 0; if (a?.t === 'gap') shift = i < a.at ? -9 : 9; if (a?.t === 'move' && from) { if (i > from.i && i <= a.at) shift = -t.offsetWidth; if (i < from.i && i >= a.at) shift = t.offsetWidth; } t.style.setProperty('--shift', `${shift}px`); t.classList.toggle('aim', a?.t === 'swap' && a.at === i); });
    this.q('.sf-belly').classList.toggle('aim', a?.t === 'eat');
  }
  private up(e: PointerEvent, cancelled: boolean) {
    const d = this.drag; if (!d || e.pointerId !== d.id) return; this.drag = null; const aim = this.aim; this.aim = null; d.ghost.remove(); d.tile.classList.remove('gone'); this.showAim();
    if (cancelled) return; if (!d.moved) { this.tap(d.held); return; } if (!aim) { this.on.sound('back'); if (d.held.from === 'word' && !this.word.includes('+')) this.why(); return; } this.act(d.held, aim);
  }
  private why() { if (nailed(this.rules, this.slot)) this.on.say('Festgenagelt! Da rührt sich nichts.'); else if (!this.rules.grow && !this.rules.shake) this.on.say('Hier darf ich nur tauschen: Zieh einen Buchstaben aus meinem Bauch auf das Wort.'); }
  private act(h: Held, a: NonNullable<Aim>) {
    if (h.from === 'belly' && h.letter === QUOTE) { if (a.t === 'swap') this.on.quote(a.at); return; }
    if (a.t === 'swap') { if (nailed(this.rules, this.slot, a.at)) { this.on.say('Der Buchstabe ist festgenagelt!'); this.wiggle(); return; } this.on.swap(a.at, h.letter); }
    else if (a.t === 'gap') this.on.add(a.at, h.letter);
    else if (a.t === 'eat') { const at = this.draft ? this.draft[h.i] : h.i; if (!this.rules.grow) { this.why(); this.on.sound('back'); return; } this.clear(); this.on.eat(at); }
    else this.reorder(h.i, a.at);
  }
  private reorder(from: number, to: number) {
    const order = [...(this.draft ?? [...this.word].map((_, i) => i))], [x] = order.splice(from, 1); order.splice(to, 0, x); const w = order.map((i) => this.word[i]).join('');
    if (w === this.word) { this.draft = null; this.paintWord(''); this.on.sound('back'); return; }
    if (known(w) && sortLetters(w) === sortLetters(this.word)) { this.draft = null; this.on.shake(w); return; }
    this.draft = order; this.paintWord(''); this.on.sound('slide'); this.on.say(`„${esc(w)}“ … noch nicht. Weiter schütteln!`);
  }
  /** The same without dragging: tap one, then the other. */
  private tap(h: Held) {
    const p = this.picked; this.on.sound('tap');
    if (this.word.includes('+') && h.from === 'word') { this.on.say('Das klebt. Mit der Schere geht es auseinander.'); return; }
    if (!p) { this.pick(h); if (h.from === 'word' && this.rules.grow && !nailed(this.rules, this.slot)) this.q('.sf-belly').classList.add('ask'); return; }
    if (p.from === h.from && p.i === h.i) { this.pick(null); return; }
    if (p.from === 'belly' && h.from === 'belly') { this.pick(h); return; }
    this.pick(null);
    if (p.from === 'belly') this.act(p, { t: 'swap', at: h.i }); else if (h.from === 'belly') { this.clear(); this.act(h, { t: 'swap', at: p.i }); } else if (this.rules.shake) this.act(p, { t: 'move', at: h.i }); else this.pick(h);
  }
  private pick(h: Held | null) {
    this.picked = h; this.el.querySelectorAll('.picked,.ask').forEach((e) => e.classList.remove('picked', 'ask')); this.el.querySelectorAll('.sf-gap').forEach((e) => e.remove()); if (!h) return;
    this.el.querySelector(`[data-${h.from === 'belly' ? 'b' : 'w'}="${h.i}"]`)?.classList.add('picked');
    if (h.from === 'belly' && h.letter !== QUOTE && this.rules.grow && !this.word.includes('+') && !nailed(this.rules, this.slot)) { const row = this.q('.sf-word'), tiles = [...row.querySelectorAll<HTMLElement>('[data-w]')]; for (let i = 0; i <= tiles.length; i++) { const t = tiles[Math.min(i, tiles.length - 1)], b = document.createElement('button'); b.className = 'sf-gap'; b.ariaLabel = `Einfügen an Stelle ${i + 1}`; b.style.left = `${t.offsetLeft + (i === tiles.length ? t.offsetWidth : 0)}px`; b.onclick = (e) => { e.stopPropagation(); const l = h.letter; this.pick(null); this.on.add(i, l); }; row.append(b); } }
    const silbe = this.q('.sf-silbe'); silbe.onclick = () => { const q = this.picked; if (q?.from === 'word' && this.rules.grow) { this.pick(null); this.act(q, { t: 'eat' }); } };
  }
  /** The question mark could become several letters here: the player picks one. */
  choose(list: { letter: string; word: string }[], pick: (letter: string) => void) {
    const el = document.createElement('div'); el.className = 'sf-choose'; el.innerHTML = `<p>Was soll das ? sein?</p><div>${list.map((o) => `<button data-l="${o.letter}"><b class="sf-tile soft any">${o.letter}</b><span>${o.word}</span>${drawable(o.word) ? picHtml(o.word, 42) : '<i class="sf-cloud"></i>'}</button>`).join('')}</div><button class="sf-never" data-l="">Doch nicht</button>`;
    el.onclick = (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-l]'); if (!b) return; el.remove(); this.on.sound(b.dataset.l ? 'tap' : 'back'); if (b.dataset.l) pick(b.dataset.l); }; this.el.querySelector('.sf-choose')?.remove(); this.el.append(el);
  }
  destroy() { this.stop.abort(); this.el.remove(); }
}
