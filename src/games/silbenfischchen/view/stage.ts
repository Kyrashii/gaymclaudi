import { Rng, clamp, damp } from '@kit/math';
import type { Look, Who } from '../seiten/leute';
import { drawable, person, shade, sheet, sign, small, text, thing } from './art';
import { THEMES, scenery, type Layer } from './scenery';

export interface Rect { x: number; y: number; w: number; h: number }
interface Thing { word: string; x: number; y: number; tx: number; ty: number; pop: number; squash: number; wobble: number; blink: number; seed: number; drag: boolean; born: number; flip?: boolean }
export interface Wish { who: Who; /** The one thing wanted, or null for a kind of thing. */ key: string | null; letters: number; done: string | null }
interface Guest { wish: Wish; x: number; y: number; hop: number; look: Look; pop: number; bx: number; by: number }
interface Bit { x: number; y: number; vx: number; vy: number; life: number; max: number; c: string; kind: 'dot' | 'star' | 'letter' | 'paper'; g: number; t?: string }

const { sin, cos, PI, round, max, min } = Math;
const back = (t: number) => { const k = 1.9, u = clamp(t) - 1; return 1 + (k + 1) * u ** 3 + k * u ** 2; };
const BOX = 56;

/** The pop-up page: paper scenery, things on two strips of ground, wishers behind them. */
export class Stage {
  rect: Rect = { x: 0, y: 0, w: 216, h: 280 };
  things: (Thing | null)[] = [];
  guests: Guest[] = [];
  /** Hat of a Silbe who stands on the page of one's own. */
  hat = -1;
  focus = 0; theme = 0; time = 0; fold = 1; ear = false; earPop = 0; hot = -1; shown = -1;
  /** Title: only Silbe, twice the size, and a few things that hop about. */
  hero: { hat: number; look: Look } | null = null;
  private layers: Layer[] = []; private bits: Bit[] = []; private motes: { x: number; y: number; s: number; p: number }[] = [];
  private old: HTMLCanvasElement | null = null; private turning = 0; private rng = new Rng(4); private far = 100; private rows: number[] = []; private shake = 0; private g: CanvasRenderingContext2D;
  constructor(private canvas: HTMLCanvasElement) { this.g = canvas.getContext('2d')!; }

  /* ------------------------------------------------ building a page */
  layout(rect: Rect, pad = 0, ground = 0) { this.pad = round(pad); this.ground = round(ground); this.rect = { x: round(rect.x), y: round(rect.y), w: round(rect.w), h: round(rect.h) }; this.place(true); }
  setup(o: { theme: number; words: string[]; wishes: Wish[]; ear: boolean; corner?: boolean; turn?: boolean }) {
    this.folded = !!o.corner;
    if (o.turn !== false && this.layers.length) this.turnPage();
    this.hero = null; this.free = false; this.theme = o.theme; this.ear = o.ear; this.earPop = 0; this.focus = 0; this.fold = 0; this.bits = []; this.shown = -1;
    this.things = o.words.map((w, i) => (w ? this.fresh(w, i) : null)); this.wishes(o.wishes); this.place(true);
  }
  titlePage(theme: number, words: string[], hat: number) { this.setup({ theme, words, wishes: [], ear: false }); this.hero = { hat, look: 'da' }; this.place(true); }
  private fresh(word: string, i: number): Thing { return { word, x: 0, y: 0, tx: 0, ty: 0, pop: 1, squash: 0, wobble: 0, blink: this.rng.range(1, 5), seed: this.rng.next() * 9, drag: false, born: -0.35 - i * 0.07 }; }
  /** Things anywhere, for the page of one's own. Positions are fractions of the stage. */
  freePage(theme: number, list: { w: string; x: number; y: number; flip?: boolean }[], fold = true) { this.hero = null; this.free = true; this.folded = false; this.theme = theme; this.guests = []; this.ear = false; if (fold) this.fold = 0; this.things = list.map((p, i) => { const t = this.fresh(p.w, fold ? i : -9); t.x = t.tx = p.x * this.rect.w; t.y = t.ty = p.y * this.rect.h; t.flip = !!p.flip; return t; }); this.place(true); }
  wishes(list: Wish[]) { this.guests = list.map((wish) => ({ wish, x: 0, y: 0, hop: 0, look: 'da', pop: 0, bx: 0, by: 0 })); this.place(false); }
  private place(repaint: boolean) {
    const { w, h } = this.rect, n = this.things.length, two = n > 3, m = this.guests.length, wide = w / max(1, m) > 104, top = this.pad + (m ? (wide ? 108 : 142) : 40);
    const low = h - 22, gap = two ? min(84, max(62, low - top)) : 0;
    this.rows = this.hero ? [this.ground || round(h * 0.9)] : two ? [round(low - gap), round(low)] : [round(low - max(2, min(40, (low - top) / 2)))];
    this.far = this.hero ? round(this.rows[0] - h * 0.13) : round(max(this.pad + (m ? (wide ? 60 : 94) : 40), min(this.rows[0] - 48, m ? this.pad + 150 : h, h * 0.46)));
    const split = two ? [Math.ceil(n / 2), n - Math.ceil(n / 2)] : [n]; let i = 0;
    split.forEach((k, r) => { const step = min(96, (w - 8) / max(k, two ? split[0] : k)); for (let c = 0; c < k; c++, i++) { const t = this.free ? null : this.things[i], x = w / 2 + (c - (k - 1) / 2) * (this.hero ? min(180, w - 58) : step), y = this.rows[r] + (this.hero ? 5 : 0) + (k === 3 && c === 1 ? 3 : 0); this.spots[i] = [x, y]; if (t) { t.tx = x; t.ty = y; if (repaint) { t.x = x; t.y = y; } } } });
    this.guests.forEach((q, k) => { const cw = min(120, (w - 6) / m), cx = w / 2 + (k - (m - 1) / 2) * cw; q.x = wide ? cx - 21 : cx; q.y = this.far; q.bx = wide ? cx + 27 : cx + (k % 2 ? 4 : -4); q.by = wide ? this.far - 40 : this.far - 74;  });
    if (repaint) { this.layers = scenery(this.theme, w, h, this.far, this.rows); const r = new Rng(3); this.motes = Array.from({ length: 16 }, () => ({ x: r.next() * w, y: r.next() * h, s: r.range(0.5, 1.4), p: r.next() * 9 })); }
  }
  private pad = 0;
  /** Title: where Silbe stands, just above the menu. */
  private ground = 0;
  /** Whether something is hidden behind the corner. */
  private folded = false;
  /** How close to the corner a finger has to come. */
  touch = 30;
  /** Free places instead of rows, for the page of one's own. */
  free = false;
  private spots: [number, number][] = [];
  private turnPage() { const { x, y, w, h } = this.rect, [c, g] = sheet(w, h); g.drawImage(this.canvas, x, y, w, h, 0, 0, w, h); this.old = c; this.turning = 0; }

  /* ------------------------------------------------ what happens */
  /** The thing on place `i` turns into another one. */
  become(i: number, word: string, how: 'swap' | 'quiet' = 'swap') {
    const t = this.things[i];
    if (!word) { this.things[i] = null; return; }
    if (!t) { const n = this.fresh(word, 0); n.born = 0; [n.x, n.y] = [n.tx, n.ty] = this.spots[i]; this.things[i] = n; this.puff(i, 10); return; }
    if (t.word === word) return;
    t.word = word; t.pop = 0; t.squash = 1; if (how === 'swap') this.puff(i, 14);
  }
  puff(i: number, n: number) { const t = this.things[i]; if (!t) return; const c = ['#ffffff', '#fff0c0', '#ffd0dc', '#d0ecff']; for (let k = 0; k < n; k++) { const a = this.rng.next() * PI * 2, s = this.rng.range(20, 70); this.bits.push({ x: t.x + cos(a) * 12, y: t.y - 22 + sin(a) * 14, vx: cos(a) * s, vy: sin(a) * s * 0.8 - 12, life: 0, max: this.rng.range(0.35, 0.7), c: c[k % 4], kind: k % 3 ? 'dot' : 'star', g: 20 }); } }
  no(i: number) { const t = this.things[i]; if (t) t.wobble = 1; }
  grant(k: number, word: string | null) {
    const q = this.guests[k]; if (!q) return; const was = q.wish.done; q.wish.done = word;
    if (word && !was) { q.hop = 1; q.pop = 1; for (let i = 0; i < 9; i++) this.bits.push({ x: q.bx, y: q.by, vx: this.rng.range(-45, 45), vy: this.rng.range(-60, -10), life: 0, max: 0.8, c: ['#ff8fa8', '#ffd24d'][i % 2], kind: 'star', g: 70 }); }
  }
  findEar(silent = false) { this.ear = true; if (silent) return; this.earPop = 1; const { w, h } = this.rect; for (let i = 0; i < 16; i++) this.bits.push({ x: w - 12, y: h - 12, vx: this.rng.range(-90, 10), vy: this.rng.range(-90, -10), life: 0, max: 1, c: '#ffd24d', kind: 'star', g: 90 }); }
  party() {
    for (const q of this.guests) q.hop = 1; for (const t of this.things) if (t) t.squash = 1;
    const { w, h } = this.rect; for (let i = 0; i < 46; i++) this.bits.push({ x: this.rng.range(0, w), y: this.rng.range(-h * 0.5, 0), vx: this.rng.range(-12, 12), vy: this.rng.range(40, 80), life: 0, max: 4, c: ['#ff8fa8', '#ffd24d', '#8fd9e8', '#c9a5f0', '#a5d98a'][i % 5], kind: i % 5 ? 'paper' : 'letter', g: 8, t: 'ABDEFGHKLMNOPRSTUZ'[i % 18] });
  }
  /** The corner flutters when tapped. */
  nudge() { this.earPop = 1; }
  rumble() { this.shake = 1; }
  spot(i: number): [number, number] { const s = this.spots[i] ?? [0, 0]; return [this.rect.x + s[0], this.rect.y + s[1] - 24]; }
  /** Thing or guest under a finger, in canvas pixels. */
  at(px: number, py: number): { thing: number } | { guest: number } | { corner: true } | null {
    const x = px - this.rect.x, y = py - this.rect.y; if (this.folded && this.rect.w - x < this.touch && this.rect.h - y < this.touch) return { corner: true }; let best = -1, d = 40;
    this.things.forEach((t, i) => { if (!t || (t.drag && !this.free)) return; const e = Math.hypot((x - t.x) * 1.05, y - (t.y - 20)); if (e < d) { d = e; best = i; } });
    if (best >= 0) return { thing: best };
    const g = this.guests.findIndex((q) => (Math.abs(x - q.x) < 26 && y > q.y - 58 && y < q.y + 6) || (Math.abs(x - q.bx) < 23 && Math.abs(y - q.by) < 24)); return g >= 0 ? { guest: g } : null;
  }
  carry(i: number, px: number, py: number) { const t = this.things[i]; if (!t) return; t.drag = true; t.x = px - this.rect.x; t.y = py - this.rect.y + 14; }
  drop(i: number) { const t = this.things[i]; if (t) { t.drag = false; t.squash = 0.6; } }

  /* ------------------------------------------------ time */
  update(dt: number) {
    this.time += dt; this.fold = min(1, this.fold + dt / 0.85); if (this.old) { this.turning += dt / 0.5; if (this.turning >= 1) this.old = null; }
    this.earPop = max(0, this.earPop - dt * 1.2); this.shake = max(0, this.shake - dt * 2.5);
    for (const t of this.things) if (t) { t.born = min(1, t.born + dt * 2.6); t.pop = min(1, t.pop + dt * 3.6); t.squash = max(0, t.squash - dt * 2.2); t.wobble = max(0, t.wobble - dt * 2.4); t.blink -= dt; if (t.blink < -0.13) t.blink = this.rng.range(2, 6); if (!t.drag) { t.x = damp(t.x, t.tx, 14, dt); t.y = damp(t.y, t.ty, 14, dt); } }
    for (const q of this.guests) { q.hop = max(0, q.hop - dt * 1.4); q.pop = max(0, q.pop - dt * 2); q.look = q.wish.done ? 'froh' : this.shown === this.guests.indexOf(q) ? (Math.floor(this.time * 5) % 2 && this.time < this.talkUntil ? 'rede' : 'da') : Math.floor(this.time * 1.1 + q.x) % 5 === 0 && (this.time * 1.1 + q.x) % 1 < 0.14 ? 'blink' : 'da'; }
    for (const b of this.bits) { b.life += dt; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; } this.bits = this.bits.filter((b) => b.life < b.max);
  }
  private talkUntil = 0;
  talk(k: number) { this.shown = k; this.talkUntil = this.time + 1.4; }

  /* ------------------------------------------------ drawing */
  private sprite(img: CanvasImageSource & { width: number; height: number }, x: number, foot: number, sx: number, sy: number, rot = 0) {
    const g = this.g; g.save(); g.translate(round(x), round(foot)); if (rot) g.rotate(rot); g.scale(sx, sy); g.imageSmoothingEnabled = false; g.drawImage(img, -img.width / 2, img.width > BOX + 2 ? -67 : -52); g.restore();
  }
  private label(word: string, x: number, y: number, hot: boolean) {
    const g = this.g, t = text(word.replace('+', '-'), hot ? '#ffffff' : '#4a3350'), w = t.width + 5, l = round(clamp(x - w / 2, 1, this.rect.w - w - 1)); y = round(y);
    g.fillStyle = 'rgba(58,32,70,.25)'; g.fillRect(l, y + 1, w, 13); g.fillStyle = hot ? '#e8586a' : '#fffaf0'; g.fillRect(l + 1, y - 1, w - 2, 13); g.fillRect(l, y, w, 11); g.drawImage(t, l + 3, y - 2);
  }
  private cloudFor(word: string): HTMLCanvasElement {
    const key = `☁${word.length}`; let c = Stage.clouds.get(key);
    if (!c) { const [k, q] = sheet(BOX + 2, BOX + 2); c = k; const d = (x: number, y: number, r: number, col: string) => { q.fillStyle = col; for (let i = -r; i <= r; i++) { const h = Math.round(Math.sqrt(r * r - i * i + 1)); q.fillRect(x + i, y - h, 1, h * 2); } }; for (const [col, o] of [['#8f84b5', 1], ['#fffaf0', 0]] as const) for (const [x, y, r] of [[29, 28, 13], [16, 33, 9], [43, 32, 10], [29, 36, 10]]) d(x, y, r + o, col); for (const [x, y, r] of [[26, 24, 5], [15, 31, 3]]) d(x, y, r, '#ffffff'); for (const x of [22, 35]) { q.fillStyle = '#4a3350'; q.fillRect(x, 30, 2, 3); } q.fillRect(27, 34, 1, 1); q.fillRect(28, 35, 2, 1); q.fillRect(30, 34, 1, 1); q.fillStyle = '#ffc2cf'; q.fillRect(18, 34, 3, 2); q.fillRect(37, 34, 3, 2); Stage.clouds.set(key, c); }
    return c;
  }
  private static clouds = new Map<string, HTMLCanvasElement>();
  private drawThing(t: Thing, i: number) {
    if (t.born <= 0) return;
    const who = t.word[0] === '@' ? (t.word.slice(1) as Who) : null;
    const g = this.g, foc = i === this.focus && !this.hero && !this.free, float = drawable(t.word) ? 0 : sin(this.time * 2 + t.seed) * 2 - 3, breath = sin(this.time * 2.2 + t.seed) * 0.018, sq = sin(t.squash * PI * 3) * t.squash * 0.16, rise = back(t.born), grow = t.pop < 1 ? back(t.pop) : 1;
    const hop = foc && !t.drag ? Math.abs(sin(this.time * 3.2)) * 2.4 : 0, rot = sin(t.wobble * 22) * t.wobble * 0.13 + (t.drag ? sin(this.time * 9) * 0.05 : 0);
    g.fillStyle = this.free && t.y < this.far ? 'transparent' : 'rgba(58,32,70,.2)'; const sw = (t.drag ? 14 : 20) * grow; for (let k = -2; k <= 2; k++) g.fillRect(round(t.x - sw * Math.sqrt(1 - (k / 3) ** 2)), round(t.y + k + (t.drag ? 12 : 0)), round(sw * 2 * Math.sqrt(1 - (k / 3) ** 2)), 1);
    if (foc && !t.drag) { const a = this.time * 0.8; for (let k = 0; k < 14; k++) { const q = a + (k / 14) * PI * 2; g.fillStyle = k % 2 ? '#ffffff' : '#ffd24d'; g.fillRect(round(t.x + cos(q) * 27) - 1, round(t.y + 1 + sin(q) * 7) - 1, 2, 2); } }
    if (this.hot === i) { g.fillStyle = 'rgba(255,210,77,.5)'; for (let k = -5; k <= 5; k++) { const W = 30 * Math.sqrt(1 - (k / 6) ** 2); g.fillRect(round(t.x - W), round(t.y + k), round(W * 2), 1); } }
    this.sprite(who ? person(who, t.drag ? 'froh' : t.blink < 0 ? 'blink' : 'da', who === 'silbe' ? this.hat : -1) : thing(t.word, t.blink < 0) ?? this.cloudFor(t.word), t.x, t.y + (who ? 0 : float) - hop - (t.drag ? 6 : 0), (t.flip ? -1 : 1) * (1 + sq) * grow * (0.4 + 0.6 * min(1, rise)), (1 + breath - sq) * grow * rise, rot);
    if (!this.hero && !this.free && !t.drag && t.born > 0.6) this.label(t.word, t.x, t.y + 4, foc);
  }
  private bubble(q: Guest, i: number) {
    const g = this.g, x = round(q.bx), y = round(q.by + sin(this.time * 1.7 + i) * 1), done = q.wish.done, on = this.shown === i, W = 20 + (q.pop > 0 ? round(sin(q.pop * PI) * 4) : 0), H = 19, l = x - W, t = y - H;
    const fill = done ? '#fff3c4' : '#fffaf0', rim = done ? '#e8a93c' : on ? '#e8586a' : '#8f7aa8'; g.fillStyle = rim; g.fillRect(l + 2, t - 1, W * 2 - 4, H * 2 + 2); g.fillRect(l - 1, t + 2, W * 2 + 2, H * 2 - 4); g.fillRect(l, t, W * 2, H * 2);
    const dx = clamp(q.x - x, -12, 12) + (Math.abs(q.x - x) > 20 ? -7 : 0); for (let k = 0; k < 5; k++) { g.fillStyle = rim; g.fillRect(round(x + dx - 4 + k), y + H + k, max(1, 8 - k * 2), 1); g.fillStyle = fill; if (k < 4) g.fillRect(round(x + dx - 3 + k), y + H - 1 + k, max(1, 6 - k * 2), 1); }
    g.fillStyle = fill; g.fillRect(l + 1, t + 1, W * 2 - 2, H * 2 - 2); g.fillRect(x + dx - 3, y + H - 1, 6, 2);
    if (done) { g.drawImage(small(done), x - 15, y - 17); g.drawImage(sign('heart'), 0, 0, 28, 28, x + W - 9, t - 5, 14, 14); }
    else if (q.wish.key) { g.drawImage(shade(q.wish.key), x - 15, y - 19); const n = q.wish.letters, s = n > 9 ? 2 : 3; for (let k = 0; k < n; k++) { g.fillStyle = '#b5a5c9'; g.fillRect(round(x - (n * (s + 1) - 1) / 2 + k * (s + 1)), y + 13, s, 2); } }
    else { g.drawImage(text('?', '#e8586a'), 0, 0, 9, 15, x - 9, y - 15, 18, 30); }
  }
  draw() {
    const g = this.g, { x, y, w, h } = this.rect; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x + round(sin(this.time * 60) * this.shake * 2), y); g.imageSmoothingEnabled = false;
    this.layers.forEach((l, i) => { const t = i === 0 || !l.foot ? 1 : back(clamp(this.fold * 2.1 - i * 0.2)); if (t <= 0) return; if (t === 1) g.drawImage(l.img, 0, 0); else { const s = max(0.01, t); g.drawImage(l.img, 0, round(h - h * s), w, round(h * s) + 1); } if (i === 2) this.drawGuests(); });
    this.drawMotes();
    if (this.hero) { const f = this.rows[0], s = this.hero, look = s.look === 'da' && (this.time * 0.6) % 2.4 < 0.1 ? 'blink' : s.look, img = person('silbe', look, s.hat), b = sin(this.time * 2) * 0.015; g.fillStyle = 'rgba(58,32,70,.2)'; for (let k = -4; k <= 4; k++) { const W = 40 * Math.sqrt(1 - (k / 5) ** 2); g.fillRect(round(w / 2 - W), f + k, round(W * 2), 1); } g.save(); g.translate(round(w / 2), f); g.scale(2 * (1 - b), 2 * (1 + b)); g.drawImage(img, -37, -67); g.restore(); }
    const order = this.things.map((_, i) => i).filter((i) => this.things[i]).sort((a, b) => Number(this.things[a]!.drag) - Number(this.things[b]!.drag) || this.things[a]!.y - this.things[b]!.y); for (const i of order) this.drawThing(this.things[i]!, i);
    if (this.fold > 0.6) this.guests.forEach((q, i) => this.bubble(q, i));
    for (const b of this.bits) { const k = 1 - b.life / b.max; g.fillStyle = b.c; if (b.kind === 'letter') g.drawImage(text(b.t!, '#e8586a'), round(b.x), round(b.y)); else if (b.kind === 'paper') g.fillRect(round(b.x + sin(b.life * 5 + b.vx) * 3), round(b.y), sin(b.life * 9 + b.vx) > 0 ? 3 : 1, 3); else if (b.kind === 'star') { const r = round(k * 2.4); g.fillRect(round(b.x) - r, round(b.y), r * 2 + 1, 1); g.fillRect(round(b.x), round(b.y) - r, 1, r * 2 + 1); } else { const r = max(1, round(k * 3)); g.fillRect(round(b.x), round(b.y), r, r); } }
    if (!this.hero) this.corner();
    if (this.old) { const t = this.turning, k = cos(min(1, t) * PI * 0.5); g.drawImage(this.old, 0, 0, w, h, 0, 0, round(w * k), h); g.fillStyle = `rgba(58,32,70,${0.35 * t})`; g.fillRect(0, 0, round(w * k), h); g.fillStyle = '#fffaf0'; g.fillRect(round(w * k) - 2, 0, 3, h); g.fillStyle = 'rgba(58,32,70,.18)'; g.fillRect(round(w * k) + 1, 0, 8, h); }
    g.restore();
  }
  private drawGuests() { if (this.fold < 0.35) return; const g = this.g; for (const q of this.guests) { const r = back(clamp((this.fold - 0.35) * 2.2)), hop = Math.abs(sin(q.hop * PI * 3)) * 9 * q.hop + (q.wish.done ? Math.abs(sin(this.time * 4 + q.x)) * 1.5 : 0); g.fillStyle = 'rgba(58,32,70,.2)'; g.fillRect(round(q.x - 17), round(q.y - 1), 34, 3); g.save(); g.translate(round(q.x), round(q.y - hop)); g.scale(1, max(0.01, r) * (1 + sin(this.time * 2 + q.x) * 0.012)); g.drawImage(person(q.wish.who, q.look), -37, -67); g.restore(); } }
  private drawMotes() {
    const g = this.g, { w, h } = this.rect, T = THEMES[this.theme], t = this.time;
    this.motes.forEach((m, i) => {
      g.fillStyle = T.motes[i % T.motes.length]; let X = m.x, Y = m.y, s = m.s > 1 ? 2 : 1;
      switch (T.mote) {
        case 'schnee': X = (m.x + sin(t * 0.7 + m.p) * 9 + t * 5) % w; Y = (m.y + t * 16 * m.s) % h; break;
        case 'blatt': X = (m.x + t * 9 * m.s) % w; Y = (m.y + t * 6 + sin(t + m.p) * 6) % (h * 0.8); if (i > 8) return; s = 2; break;
        case 'konfetti': Y = (m.y + t * 12 * m.s) % h; X = m.x + sin(t * 2 + m.p) * 4; if (i > 10) return; break;
        case 'dampf': Y = h - ((h - m.y + t * 9 * m.s) % h); X = m.x + sin(t + m.p) * 5; if (i > 7) return; g.globalAlpha = 0.6; s = 2; break;
        case 'glimm': X = m.x + sin(t * 0.5 + m.p) * 14; Y = m.y + cos(t * 0.7 + m.p) * 9; if (sin(t * 1.6 + m.p * 3) < 0) return; break;
        case 'stern': if (sin(t * 1.4 + m.p * 3) < 0.2) return; g.fillRect(round(X) - 1, round(Y), 3, 1); g.fillRect(round(X), round(Y) - 1, 1, 3); return;
        case 'gischt': Y = m.y * 0.6 + sin(t * 1.2 + m.p) * 3; X = (m.x + t * 7) % w; if (i > 6) return; s = 1; break;
        default: X = m.x + sin(t * 0.3 + m.p) * 10; Y = (m.y + t * 3) % h; g.globalAlpha = 0.5;
      }
      g.fillRect(round(X), round(Y), s, s); g.globalAlpha = 1;
    });
  }
  /** The folded corner at the bottom right. */
  private corner() {
    if (!this.folded) return;
    const g = this.g, { w, h } = this.rect, n = this.ear ? 20 + round(sin(this.earPop * PI * 3) * this.earPop * 8) : 14 + round(max(0, sin(this.time * 1.3)) ** 12 * 3 + sin(this.earPop * PI * 3) * this.earPop * 7);
    for (let k = 0; k < n; k++) { g.fillStyle = '#5b4468'; g.fillRect(w - n + k, h - 1 - k, n - k, 1); g.fillStyle = this.ear ? (k < 2 ? '#fff3c4' : '#ffcb4d') : '#f3e3c3'; g.fillRect(w - n, h - n + k, k + 1, 1); }
    g.fillStyle = this.ear ? '#c9822e' : '#b59a7a'; for (let k = 0; k < n; k++) g.fillRect(w - n + k, h - 1 - (n - 1 - k), 1, 1);
  }
  get busy() { return !!this.old || this.fold < 0.9; }
}
