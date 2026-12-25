import type { Viewport } from '@kit';
import type { Sound } from '../sound';
import type { Battle } from '../sim/battle';
import { CANDY, eat } from '../sim/candy';
import { CARDS } from '../sim/cards';
import { EFFECTS } from '../sim/effects';
import { FOES } from '../sim/foes';
import type { Run } from '../sim/run';
import type { CardInst, Ev, Face, Foe, Who } from '../sim/types';
import type { Actor, Stage } from '../view/stage';
import { TYPE_NAME, button, cardName, cardText, costOf, chips, effectMark, h, mark, mini, still, type Entry } from './bits';
import { planOf } from './intent';

export interface BattleHost {
  view: Viewport; stage: Stage; layer: HTMLElement;
  sound(name: Sound, pitch?: number): void; haptic(k: 'tick' | 'bump' | 'thud' | 'cheer'): void;
  fast(): boolean;
  /** Something was decided: save it and refresh the numbers at the top. */
  changed(): void;
  hp(face: Face): void; relic(id: string): void;
  detail(c: CardInst, b: Battle | null): void; pile(title: string, cards: CardInst[], hint?: string): void;
  pickFrom(title: string, cards: CardInst[], label: string, done: (u: number) => void): void;
  explain(title: string, sub: string, entries: Entry[]): void;
  /** A hint for someone who does not know this yet, or nothing. */
  tip(b: Battle): string;
  /** The last picture of the fight has been shown. */
  done(): void;
}
interface Tag { el: HTMLElement; bar: HTMLElement; ghost: HTMLElement; num: HTMLElement; block: HTMLElement; spring?: HTMLElement; marks: HTMLElement; plan?: HTMLElement; zone: HTMLButtonElement }
type Sel = { card: number } | { candy: number } | null;
const PICK: Record<string, [string, string]> = { verbrauchen: ['Welche Karte verbrauchst du?', 'Verbrauchen'], ablegen: ['Welche Karte legst du ab?', 'Ablegen'], naehen: ['Welche Karte nähst du?', 'Nähen'], kopieren: ['Welche Karte kopierst du?', 'Kopieren'], holen: ['Welche Karte holst du dir?', 'Holen'] };
/** Counters that change so often that a label would only be noise. */
const QUIET = new Set(['druck', 'sandzeit', 'tickt', 'mummweg', 'doppelkniff', 'gleichkarten', 'gleichpuste', 'gleichkissen', 'schlaf', 'igeln', 'trotz', 'schlapp']);

/** The fight on screen: plays back what the rules report and turns thumbs into moves. */
export class BattleUi {
  readonly el = h('section.pm-battle');
  private field = h('div.pm-field'); private strip = h('div.pm-strip'); private hand = h('div.pm-hand'); private arrow = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  private puste = h('span'); private drawN = h('b'); private dropN = h('b'); private goneN = h('b'); private end!: HTMLButtonElement; private goneB!: HTMLButtonElement;
  private tags = new Map<Who, Tag>(); private faces = new Map<Who, Face>();
  private cards: { c: CardInst; el: HTMLElement; x: number; y: number }[] = [];
  private queue: (() => number)[] = []; private wait = 0; private locked = false; private closing = false; private dirty = true; private stale = true; private beat = 7; private hot = false;
  private sel: Sel = null; private drag: { id: number; x: number; y: number; on: boolean; was: boolean; moved: boolean; px: number; py: number } | null = null; private target: number | null = null;
  private run!: Run; private b!: Battle; private flock: string[] = []; private stop = new AbortController(); private tip = '';

  constructor(private host: BattleHost) {
    this.arrow.setAttribute('class', 'pm-arrow');
    this.arrow.innerHTML = '<path class="a"/><path class="b"/><g><path class="n" d="M-3 0 L0 -22 L3 0 L1.6 9 L-1.6 9 Z"/></g>';
    const pile = (id: string, label: string, n: HTMLElement, open: () => void) => { const p = button([mark(id), n], open, 'pm-pile', { 'aria-label': label }); return p; };
    this.end = button('Runde beenden', () => this.endTurn(), 'key pm-end');
    this.goneB = pile('raus', 'Verbraucht', this.goneN, () => host.pile('Verbraucht', this.b.s.gone, 'Diese Karten kommen erst im nächsten Kampf wieder.'));
    const left = h('div.pm-left', null, h('div.pm-puste', { title: 'Puste' }, mark('puste'), this.puste), pile('karten', 'Nachziehstapel', this.drawN, () => host.pile('Nachziehstapel', [...this.b.s.draw].sort((x, y) => CARDS[x.id].name.localeCompare(CARDS[y.id].name)), 'Nach Namen sortiert, nicht in der Reihenfolge.')));
    const right = h('div.pm-right', null, this.goneB, pile('plunder', 'Ablage', this.dropN, () => host.pile('Ablage', this.b.s.discard)), this.end);
    this.el.append(this.field, this.strip, this.hand, h('div.pm-foot', null, left, right), this.arrow);
    this.hand.addEventListener('pointerdown', (e) => this.down(e)); this.hand.addEventListener('pointermove', (e) => this.moved(e));
    this.hand.addEventListener('pointerup', (e) => this.up(e)); this.hand.addEventListener('pointercancel', () => this.cancel());
    this.strip.onclick = () => { const c = this.chosen(); if (c && !this.drag) this.host.detail(c, this.b); };
    window.addEventListener('keydown', (e) => this.key(e), { signal: this.stop.signal });
  }
  get open() { return this.el.isConnected; }
  get busy() { return this.queue.length > 0 || this.wait > 0; }
  destroy() { this.stop.abort(); }

  start(run: Run) {
    this.run = run; this.b = run.battle!; this.queue = []; this.wait = 0.25; this.locked = false; this.closing = false; this.sel = null; this.drag = null; this.cards = []; this.tags.clear(); this.faces.clear(); this.flock = [];
    this.field.replaceChildren(); this.hand.replaceChildren(); this.host.layer.append(this.el);
    const { stage } = this.host, { s } = this.b, fresh = this.b.ev.length > 0;
    stage.clear();
    stage.add('hero', run.s.hero, 40, 200, 'left', 1); this.tag('hero'); this.face('hero', this.b.face(s.hero));
    for (const f of s.foes) if (!f.gone) this.enter(f);
    if (!fresh) { for (const c of s.hand) this.addCard(c); this.flock = s.sheep.map((o) => o.k); }
    this.layout(true); this.feed(); this.dirty = true;
    if (fresh && this.b.s.kind === 'boss') this.announce();
  }
  /** Bosses get a banner of their own. A tap sends it away. */
  private announce() {
    const id = this.b.s.foes.at(-1)!.id, d = FOES[id], { stage, layer } = this.host, slow = this.host.fast() ? 1.3 : 2.1;
    const el = h('div.pm-intro', { role: 'status', style: `--t:${slow}s`, onpointerdown: () => { if (this.wait > 0.3 && el.isConnected) this.wait = 0.3; el.remove(); } }, h('div', null, still(stage.r.atlas, id, 2), h('p', null, h('strong', null, d.name), h('small', null, d.line))));
    layer.append(el); this.wait = slow; stage.shake(4); this.host.haptic('thud'); setTimeout(() => el.remove(), slow * 1000);
  }
  close() { this.host.layer.querySelector('.pm-intro')?.remove(); this.el.remove(); this.setSel(null); this.tags.clear(); }

  /* ------------------------------------------------ places */
  private foes() { return this.b.s.foes.filter((f) => this.tags.has(f.key)); }
  private enter(f: Foe) { if (this.tags.has(f.key)) return; this.host.stage.add(f.key, f.id, 200, 200, 'right', -1); this.tag(f.key, FOES[f.id].name); this.face(f.key, this.b.face(f)); }
  layout(now = false) {
    if (!this.open) return;
    const { view, stage } = this.host, r = this.field.getBoundingClientRect(), css = view.css, W = r.width / css;
    if (!W) return;
    const top = r.top / css, bottom = r.bottom / css, floor = bottom - (this.run.s.hero === 'pim' ? 60 : 50) / css, x0 = r.left / css;
    Object.assign(stage, { floor: Math.round(Math.max(floor - 46, Math.min(floor - 4, 215 + top * 0.5))), field: { top, bottom, left: x0, right: x0 + W } });
    const wide = Math.min(W, 330), mid = x0 + W / 2, hero = stage.actor('hero'), foes = this.foes(), n = foes.length;
    const put = (a: Actor | undefined, x: number, y: number) => { if (!a) return; a.tx = Math.round(x); a.ty = Math.round(y); if (now) { a.x = a.who === 'hero' ? a.tx - 90 : a.tx + 110; a.y = a.ty; } };
    put(hero, mid - wide * 0.31, floor);
    const from = mid - wide * 0.06, to = mid + wide / 2 - 6, sizes = foes.map((f) => stage.actor(f.key)?.w ?? 50), sum = sizes.reduce((a, w) => a + w, 0) || 1, room = to - from, spread = Math.min(1, room / sum);
    let x = from + Math.max(0, room - sum - 6 * (n - 1)) * 0.55;
    // Neighbours stand at different depths, so three foes fit on a phone and every bar stays readable.
    foes.forEach((f, i) => { const w = sizes[i] * spread + (spread < 1 ? 0 : 6), back = n > 1 && (n - 1 - i) % 2 === 1; put(stage.actor(f.key), x + w / 2, floor - (back ? Math.min(34, (floor - top) * 0.2) : 0)); x += w; });
    const slots = this.b.s.slots, px = mid - wide * 0.31;
    stage.pen = Array.from({ length: slots }, (_, i) => { const k = slots === 1 ? 0 : i / (slots - 1) - 0.5, step = Math.min(24, (wide * 0.42) / Math.max(1, slots - 1)); return { x: Math.max(x0 + 11, px + (slots > 4 ? 8 : 0) - k * step * (slots - 1)), y: Math.max(top + 24, floor - 72 - Math.cos(k * Math.PI) * 9) }; });
    stage.setSheep(this.flock);
    this.placeTags(); this.layoutHand();
  }
  private placeTags() {
    const { view, stage } = this.host, r = this.field.getBoundingClientRect(), css = view.css;
    for (const [who, t] of this.tags) {
      const a = stage.actor(who);
      if (!a) continue;
      const w = Math.max(58, Math.min(112, a.w * css * 0.95)), x = Math.max(w / 2 + 3, Math.min(r.width - w / 2 - 3, a.tx * css - r.left)), y = a.ty * css - r.top;
      t.el.style.cssText = `left:${x}px;top:${y + 5}px;width:${w}px`;
      t.zone.style.cssText = `left:${a.tx * css - r.left}px;top:${y + 34}px;width:${Math.max(54, a.w * css * 0.9)}px;height:${Math.max(70, a.h * css + 40)}px`;
      if (t.plan) t.plan.style.cssText = `left:${x}px;top:${Math.max(2, y - a.h * css - 34)}px`;
    }
  }
  private tag(who: Who, name?: string) {
    const bar = h('i.pm-fill'), ghost = h('i.pm-ghost'), num = h('b'), block = h('span.pm-block'), marks = h('div.pm-marks'), plan = who === 'hero' ? undefined : h('div.pm-plan');
    const zone = button('', () => this.tapped(who), 'pm-zone', { 'aria-label': name ?? 'Du' });
    const spring = who === 'hero' && this.run.s.hero === 'pim' ? h('div.pm-spring', null, ...Array.from({ length: this.b.brink }, () => h('i'))) : undefined;
    const el = h('div.pm-tag', null, h('div.pm-bar', null, ghost, bar, num), block, spring ?? '', marks);
    this.field.append(zone, el); if (plan) this.field.append(plan);
    this.tags.set(who, { el, bar, ghost, num, block, spring, marks, plan, zone });
  }
  private untag(who: Who) { const t = this.tags.get(who); if (t) { t.el.remove(); t.zone.remove(); t.plan?.remove(); this.tags.delete(who); } }
  private face(who: Who, f: Face) {
    this.faces.set(who, f);
    if (who === 'hero') this.host.hp(f);
    const t = this.tags.get(who);
    if (!t) return;
    const k = Math.max(0, f.hp / f.max);
    t.bar.style.transform = t.ghost.style.transform = `scaleX(${k})`; t.num.textContent = `${Math.max(0, f.hp)}/${f.max}`;
    t.block.hidden = !f.block; if (f.block) t.block.replaceChildren(mark('kissen'), String(f.block));
    t.el.classList.toggle('padded', f.block > 0);
    if (t.spring) { const n = f.st.schwung ?? 0; [...t.spring.children].forEach((x, i) => x.classList.toggle('on', i < n)); t.spring.classList.toggle('near', n >= t.spring.childElementCount - 3); }
    t.marks.replaceChildren(...Object.entries(f.st).filter(([id, n]) => n && EFFECTS[id] && !(t.spring && id === 'schwung')).map(([id, n]) => h('span', { class: EFFECTS[id].good === n > 0 ? 'good' : 'bad' }, mark(n < 0 ? 'fies' : effectMark(id)), n === 1 && ['deckenburg', 'blitzherde', 'ansteckend', 'schlaf', 'teilt', 'nochmal'].includes(id) ? '' : String(n))));
  }
  private showPlan(key: number) {
    const f = this.b.foe(key), t = this.tags.get(key);
    if (!f || !t?.plan || f.gone) return;
    t.plan.replaceChildren(...planOf(this.b, f).icons.map((i) => h('span', { class: i.mark === 'hieb' ? 'hit' : '' }, mark(i.mark), i.text))); t.plan.hidden = false;
  }

  /* ------------------------------------------------ playing back */
  /** Takes over what the rules reported since last time. */
  private feed() { const list = this.b.ev; this.b.ev = []; for (const e of list) this.queue.push(() => this.show(e)); this.dirty = this.stale = true; }
  update(dt: number) {
    if (!this.open) return;
    const speed = (this.host.fast() ? 1.9 : 1) * (this.queue.length > 14 ? 1.5 : 1);
    this.wait -= dt * speed;
    while (this.wait <= 0 && this.queue.length) this.wait = Math.max(0, this.wait) + this.queue.shift()!();
    if (this.wait < 0) this.wait = 0;
    if (!this.queue.length && this.wait <= 0) {
      if (this.b.over) { if (!this.closing) { this.closing = true; this.host.done(); } return; }
      if (this.dirty) this.settle();
    } else if (this.stale && !this.locked) { this.stale = false; this.refresh(); }
  }
  /** Nothing left to show: line up everything with the rules. */
  private settle() {
    const { s } = this.b;
    this.dirty = false; this.locked = false;
    for (const k of [...this.cards]) if (!s.hand.some((c) => c.u === k.c.u)) this.dropCard(k.c.u, 'drop');
    for (const c of s.hand) if (!this.cards.some((k) => k.c.u === c.u)) this.addCard(c);
    this.face('hero', this.b.face(s.hero));
    for (const f of s.foes) if (!f.gone) { this.enter(f); this.face(f.key, this.b.face(f)); }
    this.flock = s.sheep.map((o) => o.k); this.tip = this.b.over ? '' : this.host.tip(this.b); this.layout(); this.refresh();
    const p = s.picks[0];
    if (p && p.from !== 'hand') this.host.pickFrom(PICK[p.kind][0], this.b.options(p), PICK[p.kind][1], (u) => { this.b.resolve([u]); this.host.changed(); this.feed(); });
  }
  private refresh() {
    const { b } = this, { s } = b, sel = this.chosen(), foe = this.target === null ? null : b.foe(this.target), pick = s.picks[0];
    // The rules are already past the foes' round, so the counters wait until it has been shown.
    if (!this.locked) {
      this.puste.textContent = `${s.puste}/${b.pusteMax()}`;
      this.puste.parentElement!.classList.toggle('out', s.puste === 0);
      this.drawN.textContent = String(s.draw.length); this.dropN.textContent = String(s.discard.length); this.goneN.textContent = String(s.gone.length); this.goneB.hidden = !s.gone.length;
    }
    let any = false;
    for (const k of this.cards) {
      const live = s.hand.find((c) => c.u === k.c.u); if (live) k.c = live;
      const ok = pick ? pick.from === 'hand' && b.options(pick).some((c) => c.u === k.c.u) : b.playable(k.c);
      any ||= ok;
      k.el.classList.toggle('off', !ok); k.el.classList.toggle('sel', k.c.u === sel?.u); k.el.classList.toggle('free', b.cost(k.c) >= 0 && k.c.now === 0);
      k.el.toggleAttribute('data-sewn', k.c.up);
      k.el.querySelector('.pm-cost')!.textContent = costOf(k.c, b); 
      k.el.querySelector('.pm-chips')!.replaceChildren(...chips(k.c, b, k.c.u === sel?.u ? foe : null));
    }
    this.end.disabled = this.locked || !!pick || b.over; this.end.classList.toggle('ready', !any && !this.locked && !pick && !this.busy);
    for (const f of b.alive) if (!this.locked) this.showPlan(f.key);
    this.fillStrip();
  }
  private fillStrip() {
    const { b } = this, { s } = b, pick = s.picks[0], c = this.chosen(), kids: (Node | string)[] = [];
    this.strip.dataset.type = c ? CARDS[c.id].type : ''; this.strip.classList.toggle('on', !!c || !!pick || !!(this.sel && 'candy' in this.sel));
    if (this.sel && 'candy' in this.sel) {
      const id = this.run.s.candy[this.sel.candy]; if (!id) return;
      const d = CANDY[id], slot = this.sel.candy;
      kids.push(mark(id, 'big'), h('div', null, h('strong', null, d.name), h('p', null, d.text), d.aim ? h('small', null, 'Tippe auf einen Gegner.') : null), h('div.pm-acts', null, d.eat || d.anytime ? (d.aim && b.alive.length > 1 ? null : button('Naschen', (e) => { e.stopPropagation(); this.eatNow(slot, b.alive[0]?.key); }, 'key')) : null, button('Wegwerfen', (e) => { e.stopPropagation(); this.run.s.candy[slot] = null; this.host.sound('weg'); this.setSel(null); this.host.changed(); }, 'pm-link')));
    } else if (c) {
      const d = CARDS[c.id], foe = this.target === null ? null : b.foe(this.target);
      const hint = pick ? '' : !b.playable(c) ? (b.cost(c) === -2 ? '' : 'Dafür fehlt dir Puste.') : d.aim && b.alive.length > 1 ? 'Zieh sie auf einen Gegner oder tippe ihn an.' : 'Zieh sie hoch oder tippe sie noch einmal an.';
      kids.push(h('div', null, h('strong', null, cardName(c), h('small', null, TYPE_NAME[d.type])), h('p', null, ...cardText(c, b, foe)), this.run.s.act === 0 && s.turn < 4 && hint ? h('small', null, hint) : hint.startsWith('Dafür') ? h('small', null, hint) : null));
      if (pick) kids.push(h('div.pm-acts', null, button(PICK[pick.kind][1], (e) => { e.stopPropagation(); this.answer(c.u); }, 'key')));
    } else if (pick) kids.push(h('div', null, h('strong', null, PICK[pick.kind][0]), h('small', null, 'Tippe eine Karte auf deiner Hand an.')));
    else if (this.tip && !this.locked) kids.push(h('div', null, h('p', null, this.tip)));
    else {
      const come = b.alive.reduce((n, f) => n + planOf(b, f).hit, 0), pad = s.hero.block, wool = s.sheep.reduce((n, o) => n + (o.k === 'woll' ? b.count('woll', false) : 0), 0) + (s.hero.st.polster ?? 0), lost = Math.max(0, come - pad - wool);
      if (this.locked) kids.push(h('div', null, h('strong', null, 'Die Gegner sind dran')));
      else kids.push(h('div.pm-sum', null, h('strong', null, `Runde ${s.turn}`), come ? h('p', null, 'Es drohen ', h('b.low', null, String(come)), ' Schaden. ', lost ? h('span', null, 'Du verlierst ', h('b.low', null, String(lost)), ' Watte.') : h('b.up', null, 'Deine Kissen reichen.')) : h('p', null, 'Gerade droht kein Schaden.')));
    }
    this.strip.replaceChildren(...kids.filter(Boolean));
  }

  private pos(who: Who) { const a = this.host.stage.actor(who); return a ? { a, x: a.tx, y: a.ty - a.h * 0.5, top: a.ty - a.h } : null; }
  private impact(e: Extract<Ev, { t: 'hit' }>) {
    const { stage, sound, haptic } = this.host, p = this.pos(e.who), hero = e.who === 'hero', soft = e.n - e.lost;
    if (!p) return 0;
    const heavy = Math.min(1, e.lost / (hero ? 22 : 28));
    if (e.kind === 'kitzel') { stage.burst('kitzel', p.x, p.y, 5, 50); sound('kichern'); }
    else if (e.lost > 0) { sound(e.lost >= 15 ? 'wumms' : 'patsch'); if (hero) sound('au'); else sound('quietsch'); }
    else sound('dumpf');
    if (e.lost > 0) {
      stage.hurt(p.a, heavy); if (e.kind !== 'kitzel') { stage.bang(p.x + (hero ? 8 : -8), p.y, 0.8 + heavy * 0.7); stage.burst('watte', p.x, p.y, 2 + Math.round(heavy * 6), 60 + heavy * 50); }
      stage.label(String(e.lost), p.x + (this.beat = -this.beat), p.y - 8 + this.beat * 0.6, hero ? '#ff8f8f' : e.kind === 'kitzel' ? '#ff9fd0' : '#fff3b0', heavy > 0.5 ? 2 : 1.5);
      if (hero) haptic(heavy > 0.5 ? 'thud' : 'bump'); else if (heavy > 0.5) haptic('bump');
    }
    if (soft > 0) { stage.burst('feder', p.x, p.y, 3, 50); if (!e.lost) { p.a.shake = 2; stage.label('Geblockt', p.x, p.y - 8, '#a9dcff', 1); } }
    this.face(e.who, e.face);
    return hero ? 0.2 : 0.13;
  }
  private show(e: Ev): number {
    const { stage, sound, haptic } = this.host;
    switch (e.t) {
      case 'turn': this.locked = false; this.dirty = this.stale = true; if (e.n > 1) { sound('runde'); return 0.3; } return 0.12;
      case 'foeRound': this.locked = true; this.setSel(null); this.refresh(); return 0.18;
      case 'play': {
        this.dropCard(e.c.u, e.at === null ? 'up' : 'aim'); this.hot = true;
        const d = CARDS[e.c.id], me = this.pos('hero');
        if (d.type === 'traum' && me) { sound('traum'); stage.rise('stern', me.a, 9); stage.glow(me.a, '#cdbcff'); return 0.25; }
        sound('legen'); if (d.type === 'kniff' && me) me.a.vel += 3.4;
        return 0.06;
      }
      case 'draw': case 'made': {
        const to = e.t === 'draw' ? 'hand' : e.to;
        if (to === 'hand') { this.addCard(e.c); this.layoutHand(); sound('ziehen'); return e.t === 'draw' ? 0.06 : 0.09; }
        const me = this.pos('hero'); if (me) stage.label(`${CARDS[e.c.id].name} ${to === 'draw' ? 'in den Stapel' : 'auf die Ablage'}`, me.x + 14, me.top - 2, '#d9d0e6', 1, 1.2);
        sound('legen'); return 0.14;
      }
      case 'shuffle': sound('mischen'); return 0.2;
      case 'discard': for (const k of [...this.cards]) this.dropCard(k.c.u, 'drop'); return 0.12;
      case 'used': this.dropCard(e.c.u, 'burn'); sound('verbraucht'); return 0.07;
      case 'hit': {
        const by = e.by === null ? null : stage.actor(e.by), p = this.pos(e.who);
        if (!by || !p || e.kind !== 'hieb') return this.impact(e);
        if (e.by === 'hero') { if (!this.hot && by.lunge > 0.25) return this.impact(e); this.hot = false; }
        stage.strike(by); stage.swing(p.x + (e.by === 'hero' ? -10 : 10), p.y, 0.9);
        this.queue.unshift(() => this.impact(e));
        return 0.14;
      }
      case 'block': { const p = this.pos(e.who); this.face(e.who, e.face); if (p) { stage.rise('kissen', p.a, Math.min(5, 1 + Math.round(e.n / 5))); stage.label(`+${e.n}`, p.x, p.y, '#a9dcff', 1.5); p.a.vel += 1.6; } sound('kissen'); return 0.1; }
      case 'heal': { const p = this.pos(e.who); this.face(e.who, e.face); if (p) { stage.rise('herzklein', p.a, 6); stage.label(`+${e.n}`, p.x, p.y, '#a5f0b0', 1.5); } sound('heilen'); return 0.12; }
      case 'st': {
        const p = this.pos(e.who); this.face(e.who, e.face);
        if (!p) return 0;
        if (e.resisted) { stage.label('Abgewehrt', p.x, p.top, '#ffe9a0'); sound('abwehr'); return 0.12; }
        const d = EFFECTS[e.id];
        if (!d || !e.n || (e.n < 0 && e.id !== 'mumm' && e.id !== 'flausch') || QUIET.has(e.id)) return 0;
        const good = d.good === e.n > 0;
        stage.label(`${e.n > 0 ? '+' : ''}${e.n} ${d.name}`, p.x, p.top + 6, good ? '#ffe28a' : '#e0a9ff', 1, 1.15);
        if (e.id === 'kitzel') { stage.burst('kitzel', p.x, p.y, 3, 40); sound('kichern'); } else if (good) { stage.rise('funkel', p.a, 5); sound('stark'); } else { stage.glow(p.a, '#b98ae0'); sound('schwach'); }
        return 0.1;
      }
      case 'act': {
        const p = this.pos(e.who), f = this.b.s.foes.find((x) => x.key === e.who), m = f && FOES[f.id].moves[e.move], t = this.tags.get(e.who);
        if (t?.plan) t.plan.hidden = true;
        if (!p || !m) return 0;
        stage.label(m.name, p.x, p.top - 12, '#fff3df', 1, 1);
        if (m.hit === undefined) { stage.strike(p.a); return 0.3; }
        return 0.16;
      }
      case 'intent': if (!this.locked) this.showPlan(e.who); return 0;
      case 'down': { const p = this.pos(e.who); if (p) stage.leave(p.a); this.untag(e.who); if (this.target === e.who) this.target = null; sound('umfallen'); haptic('bump'); return 0.24; }
      case 'join': { const f = this.b.foe(e.who); if (f && !f.gone) { this.enter(f); const a = stage.actor(e.who); this.layout(); if (a) a.x = a.tx + 60; } return 0.22; }
      case 'phase': { const p = this.pos(e.who); if (p) { this.bubble(p.a, e.say); stage.shake(4); p.a.vel += 5; } sound('boss'); return 0.7; }
      case 'sheep': this.flock.push(e.k); stage.setSheep(this.flock); sound('maeh'); return 0.13;
      case 'jump': {
        const p = stage.pen[0] ?? { x: 40, y: 100 }, to = this.pos(e.k === 'woll' || e.k === 'traum' ? 'hero' : (this.foes()[0]?.key ?? 'hero'));
        if (!e.again && this.flock[0] === e.k) { this.flock.shift(); stage.setSheep(this.flock); }
        if (to) stage.hop(e.k, p.x, p.y, to.x, to.y); sound('hopp'); return 0.34;
      }
      case 'baa': stage.baa(e.i); if (e.k === 'bock') { const s = stage.sheep[e.i], to = this.pos(this.foes()[0]?.key ?? 'hero'); if (s && to) stage.throw('stern', s.x, s.y - 8, to.x, to.y); } sound('maeh'); return e.k === 'bock' ? 0.2 : 0.1;
      case 'relic': this.host.relic(e.id); sound('fundstueck'); return 0.04;
      case 'puste': { const me = this.pos('hero'); if (me && e.n > 0) stage.label(`+${e.n} Puste`, me.x, me.top, '#ffcf7a'); sound('puste'); this.dirty = this.stale = true; return 0.06; }
      case 'sewn': { const me = this.pos('hero'); if (me) { stage.rise('faden', me.a, 10); stage.label('Alles genäht', me.x, me.top, '#c9ffcb'); } sound('naehen'); this.stale = true; return 0.3; }
      case 'boing': {
        const me = this.pos('hero');
        if (me) { stage.strike(me.a); me.a.vel += 9; stage.burst('spirale', me.x, me.y, 7, 150); stage.burst('funkel', me.x, me.y, 8, 110); stage.label('Boing!', me.x + 10, me.top - 6, '#ffd45e', 2.2, 1.2); for (const f of this.foes()) { const p = this.pos(f.key); if (p) stage.throw('spirale', me.x, me.y, p.x, p.y); } }
        stage.shake(4); stage.flash(0.25); sound('boing'); haptic('thud'); return 0.3;
      }
      case 'candy': sound('naschen'); return 0.12;
      case 'sync': this.face(e.who, e.face); return 0;
      case 'won': { const me = stage.actor('hero'); if (me) { stage.play(me, 'win'); stage.rise('stern', me, 12); } sound('sieg'); haptic('cheer'); this.locked = true; this.setSel(null); this.end.disabled = true; for (const k of [...this.cards]) this.dropCard(k.c.u, 'drop'); return 1.05; }
      case 'lost': { const me = stage.actor('hero'); if (me) { stage.play(me, 'down'); stage.burst('watte', me.x, me.y - 20, 12, 80); } sound('verloren'); this.locked = true; this.setSel(null); return 1.6; }
    }
  }
  private bubble(a: Actor, text: string) { const css = this.host.view.css, r = this.field.getBoundingClientRect(), el = h('div.pm-say', null, text); this.field.append(el); const w = el.offsetWidth / 2 + 6; el.style.left = `${Math.max(w, Math.min(r.width - w, a.tx * css - r.left))}px`; el.style.top = `${Math.max(40, (a.ty - a.h) * css - r.top)}px`; setTimeout(() => el.remove(), 1900); }

  /* ------------------------------------------------ the hand */
  private addCard(c: CardInst) {
    if (this.cards.some((k) => k.c.u === c.u)) return;
    const el = mini(c, this.b), r = this.hand.getBoundingClientRect();
    el.style.transform = `translate(${-20}px, ${r.height + 20}px) rotate(-18deg) scale(0.4)`;
    this.hand.append(el); this.cards.push({ c, el, x: 0, y: 0 });
    void el.offsetWidth;
  }
  private dropCard(u: number, how: 'up' | 'aim' | 'drop' | 'burn') {
    const i = this.cards.findIndex((k) => k.c.u === u);
    if (i < 0) return;
    const [k] = this.cards.splice(i, 1), W = this.hand.clientWidth;
    k.el.classList.remove('sel', 'held'); k.el.classList.add('gone', how);
    k.el.style.transform = how === 'drop' ? `translate(${W - 60}px, 120px) rotate(30deg) scale(0.3)` : how === 'burn' ? `translate(${k.x}px, ${k.y - 40}px) scale(0.8)` : `translate(${W / 2 - 42}px, -190px) scale(0.55)`;
    setTimeout(() => k.el.remove(), 380);
    if (this.sel && 'card' in this.sel && this.sel.card === u) this.sel = null;
    this.layoutHand();
  }
  private layoutHand() {
    const n = this.cards.length, W = this.hand.clientWidth, w = this.cards[0]?.el.offsetWidth ?? 84, sel = this.chosen(), step = n > 1 ? Math.min(w + 5, (W - w - 32) / (n - 1)) : 0, x0 = (W - w - step * (n - 1)) / 2, at = this.cards.findIndex((k) => k.c.u === sel?.u), tight = Math.max(0, w - step);
    this.hand.classList.toggle('tight', tight > 16);
    this.cards.forEach((k, i) => {
      if (this.drag?.on && k.c.u === sel?.u && !CARDS[k.c.id].aim) return;
      const m = i - (n - 1) / 2, on = i === at;
      k.x = x0 + i * step + (at >= 0 && !on ? Math.sign(i - at) * Math.min(tight * 0.55, 16) : 0); k.y = on ? -5 : Math.abs(m) * Math.abs(m) * (n > 5 ? 0.55 : 1.2) + 4;
      k.el.style.transform = `translate(${k.x}px, ${k.y}px) rotate(${on ? 0 : m * (n > 6 ? 1.6 : 2.4)}deg) scale(${on ? 1.1 : 1})`; k.el.style.zIndex = on ? '40' : String(i + 1);
    });
  }
  private chosen() { const s = this.sel; return s && 'card' in s ? (this.cards.find((k) => k.c.u === s.card)?.c ?? null) : null; }
  private setSel(s: Sel) {
    this.sel = s; this.target = null; const { stage } = this.host, c = this.chosen(), d = c && CARDS[c.id];
    stage.aim = null; stage.aimAll = !!d && !d.aim && !this.b.s.picks.length && this.b.playable(c!) && /allen|alle Gegner|zufällig/.test(d.text);
    this.el.classList.toggle('aiming', !!(d?.aim && !this.b.s.picks.length && this.b.playable(c!)) || !!(s && 'candy' in s && CANDY[this.run.s.candy[s.candy] ?? '']?.aim));
    this.layoutHand(); if (this.open) this.refresh();
  }
  private cardAt(x: number) { const r = this.hand.getBoundingClientRect(), px = x - r.left; let hit = this.cards[0]; for (const k of this.cards) if (px >= k.x - 2) hit = k; const w = hit?.el.offsetWidth ?? 0; return hit && px <= hit.x + w + 14 && px >= this.cards[0].x - 14 ? hit : null; }

  private down(e: PointerEvent) {
    if (this.drag || this.locked || this.b.over) return;
    const k = this.cardAt(e.clientX);
    if (!k) { this.setSel(null); return; }
    e.preventDefault();
    try { this.hand.setPointerCapture(e.pointerId); } catch { /* synthetic event */ }
    const was = this.chosen()?.u === k.c.u;
    this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false, was, moved: false, px: k.x, py: k.y };
    if (!was) { this.host.sound('nehmen'); this.host.haptic('tick'); this.setSel({ card: k.c.u }); this.drag.px = k.x; this.drag.py = k.y; }
  }
  private moved(e: PointerEvent) {
    const g = this.drag;
    if (!g || g.id !== e.pointerId) return;
    const c = this.chosen(), top = this.hand.getBoundingClientRect().top, dy = e.clientY - g.y, dx = e.clientX - g.x;
    if (Math.hypot(dx, dy) > 9) g.moved = true;
    if (!c) return;
    if (!g.on) {
      if (dy < -26 && e.clientY < top + 34 && !this.b.s.picks.length) {
        if (!this.b.playable(c)) { if (g.moved && !g.was) { this.host.sound('nope'); g.was = true; this.cards.find((k) => k.c.u === c.u)?.el.animate([{ translate: '-5px' }, { translate: '5px' }, { translate: '0' }], { duration: 160 }); } return; }
        g.on = true; this.cards.find((k) => k.c.u === c.u)?.el.classList.add('held');
      } else if (Math.abs(dx) > 14 && e.clientY > top - 20) { const k = this.cardAt(e.clientX); if (k && k.c.u !== c.u) { g.was = false; this.host.sound('nehmen'); this.host.haptic('tick'); this.setSel({ card: k.c.u }); g.px = k.x; g.py = k.y; } }
    }
    if (g.on) this.aimAt(e.clientX, e.clientY, c);
  }
  private aimAt(x: number, y: number, c: CardInst) {
    const g = this.drag!, k = this.cards.find((q) => q.c.u === c.u)!, r = this.hand.getBoundingClientRect(), { stage, view } = this.host;
    if (!CARDS[c.id].aim) { k.el.style.transform = `translate(${g.px + x - g.x}px, ${g.py + y - g.y}px) scale(1.1)`; k.el.style.zIndex = '60'; this.el.classList.toggle('drop', y < r.top - 10); return; }
    let best: number | null = null, near = Infinity;
    for (const f of this.b.alive) { const a = stage.actor(f.key); if (!a) continue; const d = Math.hypot(a.tx * view.css - x, ((a.ty - a.h * 0.45) * view.css - y) * 0.55); if (d < near) { near = d; best = f.key; } }
    if (y > r.top - 26) best = null;
    if (best !== this.target) { this.target = best; stage.aim = best; if (best !== null) this.host.haptic('tick'); this.refresh(); }
    // Needle and thread point at the target.
    const box = this.el.getBoundingClientRect(), x0 = r.left + k.x + k.el.offsetWidth / 2 - box.left, y0 = r.top + k.y - box.top + 6; let x1 = x - box.left, y1 = y - box.top;
    const a = best === null ? null : stage.actor(best); if (a) { x1 = a.tx * view.css - box.left; y1 = (a.ty - a.h * 0.42) * view.css - box.top; }
    const mx = x0 + (x1 - x0) * 0.15, my = y1 + (y0 - y1) * 0.18, path = `M${x0} ${y0} Q${mx} ${my} ${x1} ${y1}`, ang = (Math.atan2(y1 - my, x1 - mx) * 180) / Math.PI + 90;
    this.arrow.querySelectorAll('path.a, path.b').forEach((p) => p.setAttribute('d', path)); this.arrow.querySelector('g')!.setAttribute('transform', `translate(${x1} ${y1}) rotate(${ang}) scale(1.5)`); this.arrow.classList.toggle('on', true); this.arrow.classList.toggle('lock', best !== null);
  }
  private up(e: PointerEvent) {
    this.moved(e); // A quick flick can end before its last move arrives.
    const g = this.drag, c = this.chosen(), over = e.clientY < this.hand.getBoundingClientRect().top - 10, t = this.target;
    if (!g || g.id !== e.pointerId) return;
    this.cancel();
    if (!c) return;
    if (g.on) { if (CARDS[c.id].aim ? t !== null : over) this.play(c.u, t ?? undefined); else this.setSel({ card: c.u }); return; }
    if (g.was && !g.moved) { if (this.b.s.picks.length) this.answer(c.u); else if (!CARDS[c.id].aim || this.b.alive.length === 1) this.play(c.u, this.b.alive[0]?.key); else this.setSel(null); }
  }
  private cancel() { this.drag = null; this.arrow.classList.remove('on', 'lock'); this.el.classList.remove('drop'); this.host.stage.aim = null; this.cards.forEach((k) => k.el.classList.remove('held')); this.layoutHand(); }

  private play(u: number, foe?: number) {
    const c = this.cards.find((k) => k.c.u === u);
    if (!c || !this.b.playable(c.c)) { this.host.sound('nope'); this.host.haptic('tick'); return; }
    const before = this.b.s.foes.reduce((n, f) => n + Math.max(0, f.hp), 0);
    this.sel = null; this.target = null;
    if (!this.b.play(u, foe)) { this.host.sound('nope'); this.setSel(null); return; }
    this.run.s.tally.best = Math.max(this.run.s.tally.best, before - this.b.s.foes.reduce((n, f) => n + Math.max(0, f.hp), 0));
    this.setSel(null); this.host.changed(); this.feed();
  }
  private answer(u: number) { if (!this.b.options(this.b.s.picks[0]).some((c) => c.u === u)) return this.host.sound('nope'); this.host.sound('tap'); const kind = this.b.s.picks[0].kind; if (kind === 'naehen') this.host.sound('naehen'); this.b.resolve([u]); this.setSel(null); this.host.changed(); this.feed(); }
  endTurn() { if (this.locked || this.b.over || this.b.s.picks.length) return; this.setSel(null); this.locked = true; this.host.sound('ende'); this.b.endTurn(); this.host.changed(); this.feed(); }

  /** A sweet from the bar at the top was tapped. */
  candy(slot: number) { if (this.locked || this.b.over || !this.run.s.candy[slot]) return; this.host.sound('tap'); this.setSel(this.sel && 'candy' in this.sel && this.sel.candy === slot ? null : { candy: slot }); }
  private eatNow(slot: number, foe?: number) { if (eat(this.b, slot, foe)) { this.setSel(null); this.host.changed(); this.feed(); } else this.host.sound('nope'); }

  private tapped(who: Who) {
    if (this.locked) return;
    const c = this.chosen(), s = this.sel;
    if (typeof who === 'number' && !this.b.s.picks.length) {
      if (c && CARDS[c.id].aim) return this.play(c.u, who);
      if (s && 'candy' in s && CANDY[this.run.s.candy[s.candy] ?? '']?.aim) return this.eatNow(s.candy, who);
    }
    if (c || s) return this.setSel(null);
    this.host.sound('tap');
    const f = who === 'hero' ? this.b.hero : this.b.foe(who), list: Entry[] = [];
    if (!f) return;
    if (who !== 'hero') { const p = planOf(this.b, f as Foe); list.push({ mark: p.icons[0]?.mark ?? 'frage', name: `Als Nächstes: ${p.name}`, text: p.lines.join(' ') }); }
    if (f.block) list.push({ mark: 'kissen', name: `${f.block} Kissen`, text: 'Fangen Schaden ab, bevor es an die Watte geht.' });
    for (const [id, n] of Object.entries(f.st)) if (n && EFFECTS[id]) list.push({ mark: n < 0 ? 'fies' : effectMark(id), name: EFFECTS[id].name, text: EFFECTS[id].text.replace('#', String(n)) });
    if (who === 'hero') for (const o of this.b.s.sheep) if (o.k === 'schwarz') list.push({ mark: 'schaf', name: 'Schwarzes Schaf', text: `Hat ${o.n} Schaden gesammelt.` });
    this.host.explain(who === 'hero' ? 'Du' : FOES[(f as Foe).id].name, who === 'hero' ? 'So geht es dir gerade.' : FOES[(f as Foe).id].line, list);
  }
  private key(e: KeyboardEvent) {
    if (!this.open || this.locked || this.b.over || document.querySelector('dialog[open]') || this.host.layer.querySelector('.pm-over')) return;
    const n = this.cards.length, i = this.cards.findIndex((k) => k.c.u === this.chosen()?.u), pick = (j: number) => { const k = this.cards[(j + n) % n]; if (k) { this.host.sound('nehmen'); this.setSel({ card: k.c.u }); } };
    if (/^Digit\d$/.test(e.code)) { const j = (Number(e.code[5]) + 9) % 10; if (j < n) pick(j); }
    else if (e.code === 'ArrowRight') pick(i + 1); else if (e.code === 'ArrowLeft') pick(i < 0 ? n - 1 : i - 1);
    else if (e.code === 'KeyE') this.endTurn();
    else if (e.code === 'Enter' && !(e.target instanceof HTMLButtonElement)) { const c = this.chosen(); if (c) { if (this.b.s.picks.length) this.answer(c.u); else this.play(c.u, this.b.alive[0]?.key); } }
  }
}
