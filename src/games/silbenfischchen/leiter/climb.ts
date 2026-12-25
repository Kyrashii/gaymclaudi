import type { GameContext } from '@kit';
import { damp } from '@kit/math';
import type { Look } from '../seiten/leute';
import type { Sound } from '../sound';
import { drawable, person, signHtml, small, text, thing } from '../view/art';
import { scenery, type Layer } from '../view/scenery';
import { apart, isWord, wayTo, type Ladder } from './leiter';

const ROWS = ['QWERTZUIOPÜ', 'ASDFGHJKLÖÄ', 'YXCVBNM'], SPINES = ['#e8707f', '#6fa8dc', '#8fc97a', '#ffc85a', '#b08fdc', '#f0986a', '#6fc0b5'];
const { round, min, max, sin, abs, PI } = Math;
export interface ClimbHooks { sound(k: Sound, pitch?: number): void; say(html: string): void; meet(w: string): void; changed(way: string[]): void; done(way: string[], hinted: boolean): void; hat(): number }

/** Silbe climbs a pile of books: every word is the next one. */
export class Climb {
  readonly el = document.createElement('div');
  way: string[]; hinted = false; over = false;
  private at = -1; private layers: Layer[] = []; private rect = { x: 0, y: 0, w: 1, h: 1 }; private lift = 0; private drop = 1; private time = 0; private look: Look = 'da'; private lookFor = 0; private pad = 0;
  constructor(parent: HTMLElement, private ctx: GameContext, readonly goal: Ladder, way: string[], private on: ClimbHooks) {
    this.way = way.length && way[0] === goal.from && way.every((w, i) => !i || apart(w, way[i - 1]) === 1) ? [...way] : [goal.from];
    this.el.className = 'sf-panel sf-climb'; this.el.innerHTML = `<div class="sf-goal"></div><div class="sf-word"></div><div class="sf-keys">${ROWS.map((r, i) => `<div>${i === 2 ? `<button class="wide" data-k="undo" aria-label="Zurück">${signHtml('undo', 26)}</button>` : ''}${[...r].map((c) => `<button data-k="${c}">${c}</button>`).join('')}${i === 2 ? `<button class="wide" data-k="hint" aria-label="Tipp">${signHtml('hint', 26)}</button>` : ''}</div>`).join('')}</div>`;
    parent.append(this.el);
    this.el.addEventListener('pointerdown', (e) => { const t = (e.target as HTMLElement).closest<HTMLElement>('[data-w]'); if (t && !this.over) { this.at = Number(t.dataset.w); on.sound('tap'); this.paint(); } });
    this.el.addEventListener('click', (e) => { const k = (e.target as HTMLElement).closest<HTMLElement>('[data-k]')?.dataset.k; if (k && !this.over) this.key(k); });
    this.lift = this.way.length; this.paint();
  }
  get word() { return this.way[this.way.length - 1]; }
  key(k: string) {
    if (k === 'undo') { if (this.way.length > 1) { this.way.pop(); this.at = -1; this.on.sound('undo'); this.on.changed(this.way); this.paint(); } return; }
    if (k === 'hint') { this.hint(); return; }
    if (this.at < 0) { this.on.say('Tipp erst auf den Buchstaben, den du tauschen willst.'); this.el.querySelector('.sf-word')!.classList.add('ask'); return; }
    const w = this.word.slice(0, this.at) + k + this.word.slice(this.at + 1); if (w === this.word) return;
    if (!isWord(w)) { this.on.sound('no'); this.on.say(`„${w}“ steht in keinem meiner Bücher.`); this.mood('traurig'); const r = this.el.querySelector<HTMLElement>('.sf-word')!; r.classList.remove('no'); void r.offsetWidth; r.classList.add('no'); return; }
    if (this.way.includes(w)) { this.way.length = this.way.indexOf(w) + 1; this.on.sound('undo'); this.on.say('Da waren wir schon. Zurück geklettert!'); } else { this.way.push(w); this.drop = 0; this.on.sound('rung', 2 ** (min(12, this.way.length) / 12)); this.ctx.haptic('tick'); this.mood('froh'); if (drawable(w)) this.on.meet(w); }
    this.at = -1; this.paint(); this.on.changed(this.way);
    if (this.word === this.goal.to) { this.over = true; this.mood('froh', 99); setTimeout(() => this.el.isConnected && this.on.done(this.way, this.hinted), 1100); }
  }
  hint() {
    const way = wayTo(this.word, this.goal.to) ?? wayTo([...this.way].reverse().find((w) => wayTo(w, this.goal.to)) ?? this.goal.from, this.goal.to)!; this.hinted = true; this.on.sound('hint');
    if (way[0] !== this.word) { this.on.say(`Hier weiß ich nicht weiter. Klettere zurück zu ${way[0]}.`); return; }
    const next = way[1]; this.at = [...next].findIndex((c, i) => c !== this.word[i]); this.paint(); this.el.querySelector(`[data-k="${next[this.at]}"]`)?.classList.add('hinted'); this.on.say(`Probier mal ein ${next[this.at]}. Dann wird es ${next}.`);
  }
  private mood(l: Look, s = 1.1) { this.look = l; this.lookFor = s; }
  private paint() {
    const { to } = this.goal, w = this.word; this.el.querySelector('.sf-goal')!.innerHTML = `Ziel ${[...to].map((c, i) => `<b class="${c === w[i] ? 'ok' : ''}">${c}</b>`).join('')}`;
    const el = this.el.querySelector<HTMLElement>('.sf-word')!; el.classList.remove('ask'); el.style.setProperty('--n', String(max(5, w.length))); el.innerHTML = [...w].map((c, i) => `<b class="sf-tile${i === this.at ? ' picked' : ''}" data-w="${i}" style="--r:${((i * 37) % 7) - 3}">${c}</b>`).join(''); this.el.querySelectorAll('.hinted').forEach((e) => e.classList.remove('hinted'));
    this.el.querySelector<HTMLButtonElement>('[data-k=undo]')!.disabled = this.way.length < 2;
  }
  layout(rect: { x: number; y: number; w: number; h: number }, pad: number) { this.rect = { x: round(rect.x), y: round(rect.y), w: round(rect.w), h: round(rect.h) }; this.pad = pad; this.layers = scenery(8, this.rect.w, this.rect.h, round(this.rect.h * 0.62), [round(this.rect.h * 0.9)]); }
  update(dt: number) { this.time += dt; this.lift = damp(this.lift, this.way.length, 9, dt); this.drop = min(1, this.drop + dt * 3.5); this.lookFor -= dt; if (this.lookFor < 0) this.look = 'da'; }
  draw(g: CanvasRenderingContext2D) {
    const { x, y, w, h } = this.rect, H = 17, ground = h - 12, head = this.pad + 84, room = max(2, Math.floor((ground - head) / H)), scroll = max(0, this.lift - room) * H, cx = round(w / 2);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.imageSmoothingEnabled = false; this.layers.forEach((l, i) => g.drawImage(l.img, 0, round(i * scroll * 0.12)));
    this.way.forEach((word, i) => { const last = i === this.way.length - 1, fall = last ? (1 - this.drop) ** 2 * 40 : 0, by = round(ground - (i + 1) * H + scroll - fall), W = 98 + ((i * 7) % 5) * 5, l = round(cx - W / 2 + (((i * 5) % 7) - 3) * 1.6), c = SPINES[i % SPINES.length]; if (by > h) return; g.fillStyle = '#4a3350'; g.fillRect(l - 1, by - 1, W + 2, H + 1); g.fillStyle = c; g.fillRect(l, by, W, H - 1); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(l, by, W, 2); g.fillStyle = 'rgba(58,32,70,.18)'; g.fillRect(l, by + H - 4, W, 3); g.fillStyle = '#fff6e0'; g.fillRect(l + 6, by + 2, 2, H - 5); g.fillRect(l + W - 8, by + 2, 2, H - 5); const t = text(word, '#4a3350'); g.fillRect(cx - round(t.width / 2) - 3, by + 1, t.width + 6, H - 3); g.drawImage(t, cx - round(t.width / 2), by + 1); if (drawable(word)) g.drawImage(small(word), l + W - 6, by - 12); });
    const top = ground - this.lift * H + scroll, hop = this.over ? abs(sin(this.time * 7)) * 8 : sin(this.drop * PI) * 13, img = person('silbe', this.look === 'da' && this.time % 3.4 < 0.12 ? 'blink' : this.look, this.on.hat()); g.drawImage(img, cx - 37, round(top - 71 - hop));
    const to = thing(this.goal.to)!, bx = min(w - 34, cx + 74), by = round(this.pad + 36 + sin(this.time * 1.8) * 2); g.fillStyle = '#e8a93c'; g.fillRect(bx - 32, by - 30, 64, 60); g.fillRect(bx - 30, by - 32, 60, 64); g.fillStyle = '#fffaf0'; g.fillRect(bx - 30, by - 29, 60, 58); g.fillRect(bx - 29, by - 30, 58, 60); if (this.over) { g.fillStyle = '#ffe9a8'; g.fillRect(bx - 29, by - 28, 58, 56); } g.drawImage(to, bx - 29, by - 29); g.fillStyle = '#e8a93c'; for (let i = 0; i < 3; i++) g.fillRect(bx - 38 - i * 7, by + 22 + i * 6, 5 - i, 5 - i);
    g.restore();
  }
  destroy() { this.el.remove(); }
}
