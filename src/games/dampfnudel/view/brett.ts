import { clamp, damp, ease, hash2, type Rgb } from '@kit';
import { DIRS, DX, DY, Track, isAnimal, isHome, kindOf, mate, near, type Happening, type Level, type Step, type Why } from '../sim/regeln';
import type { Welt } from '../sim/welten';
import { TH, TW, dirAt, hinten, pose, px, winkel, zelle, type Lage } from './bahn';
import { maleBoden } from './boden';
import { hexRgb } from './farben';
import { FREUNDE } from '../sim/freunde';
import { Reihe, blase, platz, umland, type Buehne } from './szene';

const KIND_COLOR = ['#ff8fae', '#6fcf6a', '#ffd34a', '#6f9af0', '#ff9a4a', '#b08af0', '#c8e86a'].map(hexRgb);
export const SPRUCH: Record<Why, string> = { rand: '', voll: '', belegt: '', weg: '', fertig: '', eis: 'Hier geht es nur geradeaus!', kreuz: 'Über die Kreuzung geht es nur geradeaus!', dampf: 'Der Kessel ist leer. Fahr früher an einem Wasserturm vorbei!', floss: 'Das Floß ist abgetaucht. Ein Hebel holt es hoch!', wolke: 'Zu schwer! Die Wolke trägt nur einen leeren Zug.', bogen: 'Der Regenbogen hält nur, wenn alle Plätze besetzt sind.', warten: 'Halt! Es sind noch nicht alle zu Hause.' };
interface Gast { cell: number; kind: number; place: string; x: number; y: number; fx: number; fy: number; t: number; seat: number }
export interface Melder { changed(): void; why(w: Why): void; won(): void; happened(h: Happening): void }

/** One level: the finger lays rails, the train follows on its own. */
export class Brett {
  track: Track; lage: Lage = { x: 0, y: 0, w: 1, h: 1, flip: false };
  won = false; time = 0; hint: number[] = []; private hintFor = '';
  private s = 0; private v = 0; private way: { steps: Step[]; log: Happening[] }; private pops: number[] = [];
  private gaeste: Gast[] = []; private wipp = new Map<number, number>(); private far: ReturnType<typeof umland> = []; private back: string[] = []; private wrote = 0; private wonAt = 0; private turnOver: boolean | null = null;
  private finger: { id: number; cell: number; from: number; moved: boolean; shifts: { i: number; dx: number; dy: number }[]; before: string } | null = null; private shake = { cell: -1, t: 0 };
  private reihe = new Reihe(); private seed: number; private puff = 0; private flips = 0; private flipT = 1; private sagt: { g: Gast; text: string; t: number } | null = null;

  constructor(private b: Buehne, readonly level: Level, readonly welt: Welt, private m: Melder, moves = '') {
    this.track = new Track(level); this.seed = [...level.map].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);
    if (moves) this.track.play(moves);
    this.way = { steps: [...this.track.steps], log: [...this.track.log] }; this.s = this.track.steps.length - 1; this.pops = this.track.steps.map(() => 1); this.flips = this.track.flips;
    this.gaeste = this.track.waiting.map((cell) => ({ cell, kind: kindOf(level.map[cell]), place: 'x', x: 0, y: 0, fx: 0, fy: 0, t: 1, seat: 0 }));
    b.gleise.setBed(welt.bed); this.layout();
  }
  private mid(c: number) { return px(this.lage, c % this.level.w, Math.floor(c / this.level.w)); }
  layout() {
    const { view, r } = this.b, l = (this.lage = platz(view, this.level.w, this.level.h, 62, 92, 74)), ch = (x: number, y: number) => this.level.map[(l.flip ? y : x) + 0 * this.level.w + (l.flip ? x : y) * this.level.w];
    r.setImage('boden', maleBoden(view.width, view.height, l, this.welt, this.seed, (x, y) => { const c = ch(x, y); return c === '~' ? '~' : c === 'u' || c === 'o' ? 'o' : c === '=' || c === '^' ? 'h' : ''; }));
    this.far = umland(view.width, view.height, l, this.welt, this.seed);
    for (const g of this.gaeste) { g.place = 'x'; g.t = 1; }
  }

  /* ------------------------------------------------------------- laying */
  private spur(x: number, y: number) { const z = zelle(this.lage, x, y); return z; }
  down(id: number, x: number, y: number) {
    if (this.won || this.finger) return;
    const z = this.spur(x, y); if (z.x < -1 || z.y < -1 || z.x > this.level.w || z.y > this.level.h) return;
    const c = z.x < 0 || z.y < 0 || z.x >= this.level.w || z.y >= this.level.h ? -1 : z.y * this.level.w + z.x, i = this.last(c), n = this.track.steps.length - 1;
    this.finger = { id, cell: c, from: i >= 0 && i < n ? i : -1, moved: false, shifts: [], before: this.track.moves };
    // A cell next to the end of the track is a wish, an older rail waits for what the finger does.
    if (i < 0 || (this.level.map[c] === '+' && i < n)) this.follow(z.x, z.y, true);
  }
  move(id: number, x: number, y: number) {
    const f = this.finger; if (!f || f.id !== id || this.won) return;
    const z = this.spur(x, y), c = z.y * this.level.w + z.x; if (c === f.cell && !f.moved) return;
    if (!f.moved && f.from >= 0) this.cut(f.from);
    f.moved = true; f.cell = c; this.follow(z.x, z.y, false);
  }
  up(id: number) {
    const f = this.finger; if (!f || f.id !== id) return; this.finger = null;
    if (!f.moved && f.from >= 0) this.cut(f.from);
    if (this.track.moves !== f.before) { this.back.push(f.before); if (this.back.length > 60) this.back.shift(); }
    this.m.changed();
  }
  private last(c: number) { for (let i = this.track.steps.length - 1; i >= 0; i--) if (this.track.steps[i].cell === c) return i; return -1; }
  /** Brings the end of the track to where the finger is, or takes rails back. */
  private follow(fx: number, fy: number, first: boolean) {
    const { level: l, track: t } = this, f = this.finger!;
    for (let guard = 0; guard < 14; guard++) {
      const X = fx + f.shifts.reduce((a, q) => a + q.dx, 0), Y = fy + f.shifts.reduce((a, q) => a + q.dy, 0), tip = t.tip, tx = tip.cell % l.w, ty = Math.floor(tip.cell / l.w), dx = X - tx, dy = Y - ty, n = t.steps.length;
      if (!dx && !dy) return;
      if (tip.jump && dx === -DX[tip.dir] && dy === -DY[tip.dir]) { this.cut(n - 3); return; }
      const step = Math.abs(dx) + Math.abs(dy) === 1, one = step ? [0, 1, 2, 3].find((d) => DX[d] === dx && DY[d] === dy)! : -1;
      if (!(step && !t.why(one)) && X >= 0 && Y >= 0 && X < l.w && Y < l.h) { const k = this.last(Y * l.w + X); if (k >= 0 && k < n - 1) { this.cut(k); return; } }
      if (first && !step && dx && dy) return;
      const a = dx ? (dx > 0 ? 0 : 2) : -1, b = dy ? (dy > 0 ? 1 : 3) : -1, order = Math.abs(dx) >= Math.abs(dy) ? [a, b] : [b, a], dir = order.find((d) => d >= 0 && !t.why(d));
      if (dir === undefined) { if (step) this.refuse(one); return; }
      this.lay(dir);
      if (t.tip.jump) { const m = t.steps[t.steps.length - 2].cell, q = t.tip.cell; f.shifts.push({ i: t.steps.length - 1, dx: (q % l.w) - (m % l.w), dy: Math.floor(q / l.w) - Math.floor(m / l.w) }); return; }
      if (t.done) { this.finger = null; if (t.moves !== f.before) this.back.push(f.before); return; }
    }
  }
  private refuse(dir: number) {
    const w = this.track.why(dir); if (!w || w === 'weg' || w === 'fertig') return;
    const c = near(this.level, this.track.tip.cell, dir); if (this.shake.cell === c && this.shake.t > 0) return;
    this.shake = { cell: c, t: 0.35 }; this.b.sound('nein'); this.m.why(w);
  }
  private lay(dir: number) {
    const had = this.track.log.length; if (!this.track.push(dir)) return false;
    while (this.pops.length < this.track.steps.length) this.pops.push(0);
    this.b.sound('gleis', [0, 2, 4, 7, 9][(this.track.rails - 1) % 5] + 12 * (Math.floor((this.track.rails - 1) / 5) % 2)); this.b.haptic('tick');
    for (const h of this.track.log.slice(had)) if (h.t === 'lever') { this.b.sound('hebel'); this.flipT = 0; this.flips = this.track.flips; }
    if (this.hint.length) { if (this.hint[0] === dir) this.hint.shift(); else this.hint = []; }
    this.sync(); this.m.changed(); return true;
  }
  private cut(n: number) { const had = this.track.steps.length; this.track.cut(Math.max(0, n)); if (this.track.steps.length === had) return; this.pops.length = this.track.steps.length; if (this.finger) this.finger.shifts = this.finger.shifts.filter((q) => q.i < this.track.steps.length); this.b.sound('weg'); if (this.flips !== this.track.flips) { this.flips = this.track.flips; this.flipT = 0; } this.hint = []; this.sync(); this.m.changed(); }
  private set(moves: string) { this.track.reset(); this.track.play(moves); this.pops = this.track.steps.map((_, i) => this.pops[i] ?? 0); this.flips = this.track.flips; this.hint = []; this.sync(); this.m.changed(); }
  get canUndo() { return this.back.length > 0 && !this.won; }
  undo() { if (this.won) return; const m = this.back.pop(); if (m === undefined) return; this.set(m); this.b.sound('weg'); }
  clear() { if (this.won || this.track.steps.length < 2) return; this.back.push(this.track.moves); this.set(''); this.b.sound('besen'); }
  key(dir: number) { if (this.won) return; const d = this.lage.flip ? [1, 0, 3, 2][dir] : dir, t = this.track.tip; if (t.dir >= 0 && (d + 2) % 4 === t.dir) { this.back.push(this.track.moves); this.cut(this.track.steps.length - (t.jump ? 3 : 2)); return; } const before = this.track.moves; if (this.track.why(d)) this.refuse(d); else { this.back.push(before); this.lay(d); } }
  /** Shows the next rails of a stored way; first goes back to where the track still fits. Returns how far it had to go back. */
  help() {
    if (this.won) return 0;
    const now = this.track.moves, same = (a: string) => { let i = 0; while (i < a.length && i < now.length && a[i] === now[i]) i++; return i; }, { sol, gold } = this.level, a = same(sol), g = same(gold), way = g > a ? gold : sol, k = Math.max(a, g), gone = now.length - k;
    if (gone) { this.back.push(now); this.set(now.slice(0, k)); }
    this.hint = [...way.slice(k, k + 4)].map((c) => DIRS.indexOf(c)); this.hintFor = this.track.moves; this.b.sound('tipp'); return gone;
  }
  /** The train keeps its old rails until it has backed out of them. */
  private sync() { const a = this.way.steps, b = this.track.steps; let k = 0; while (k < a.length && k < b.length && a[k].cell === b[k].cell && a[k].dir === b[k].dir) k++; if (k >= a.length || this.s <= k - 1 + 0.01) this.way = { steps: [...b], log: [...this.track.log] }; }

  /* -------------------------------------------------------------- moving */
  private get seats() { return this.level.seats + this.way.log.filter((h) => h.t === 'wagon' && h.step <= this.s + 0.3).length; }
  private wagon(k: number) { const p = pose(this.way.steps, this.level.w, this.s - hinten(k)), q = px(this.lage, p.x, p.y); return { ...q, a: winkel(this.lage, p.a), hidden: p.hidden || this.s - hinten(k) < 0.25 }; }
  private haus(kind: number, step: number) { const c = this.way.steps[step]?.cell ?? 0; for (let d = 0; d < 4; d++) { const n = near(this.level, c, d); if (n >= 0 && isHome(this.level.map[n]) && kindOf(this.level.map[n]) === kind) return n; } return -1; }
  update(dt: number) {
    this.time += dt; this.shake.t -= dt; this.flipT = Math.min(1, this.flipT + dt * 4); if (this.sagt && (this.sagt.t += dt) > 1.7) this.sagt = null;
    for (let i = 0; i < this.pops.length; i++) this.pops[i] = Math.min(1, this.pops[i] + dt * 6);
    for (const [k, v] of this.wipp) { if (v - dt <= 0) this.wipp.delete(k); else this.wipp.set(k, v - dt); }
    const a = this.way.steps, b = this.track.steps; let k = 0; while (k < a.length && k < b.length && a[k].cell === b[k].cell && a[k].dir === b[k].dir) k++;
    const goal = (k < a.length ? k : b.length) - 1, far = goal - this.s, want = far > 0 ? clamp(far * 3.4, 2.6, 9) : -clamp(-far * 6, 6, 22);
    this.v = damp(this.v, Math.abs(far) < 0.01 ? 0 : want, 9, dt);
    const old = this.s; this.s = far > 0 ? Math.min(goal, this.s + Math.max(0.6, this.v) * dt) : far < 0 ? Math.max(goal, this.s + Math.min(-1, this.v) * dt) : this.s;
    if (Math.abs(this.s - goal) < 0.005) this.s = goal;
    if (k < a.length && this.s <= k - 1 + 0.01) this.way = { steps: [...b], log: [...this.track.log] };
    if (this.s > old) {
      if (Math.floor(this.s * 2) !== Math.floor(old * 2)) this.b.sound('tschu', Math.floor(this.s * 2) % 2 ? 0 : -3);
      for (const h of this.way.log) if (h.step > old + 0.3 - 1e-6 && h.step <= this.s + 0.3 - 1e-6) this.happen(h);
    }
    this.puff += Math.abs(this.s - old) * 3 + dt * 0.9;
    if (this.puff > 1) { this.puff = 0; const p = pose(this.way.steps, this.level.w, this.s); if (!p.hidden && this.s > 0.4) { const q = px(this.lage, p.x + Math.cos(p.a) * 0.18, p.y + Math.sin(p.a) * 0.18); this.b.fx.rauch(this.b.stand().rauch, q.x, q.y - 22); } }
    this.people(dt);
    if (this.track.done && !this.won && this.s === b.length - 1 && this.way.steps.length === b.length) { this.won = true; this.wonAt = this.time; const q = this.mid(this.track.goal); this.b.fx.jubel(q.x, q.y - 14, 30); this.b.sound('pfiff'); this.b.haptic('cheer'); this.m.won(); }
    if (this.won && this.time - this.wonAt < 2.2 && Math.random() < 0.4) this.b.fx.regen(1);
    // Only now does anybody save; laying rails must stay smooth.
    this.wrote += dt;
  }
  private happen(h: Happening) {
    const q = this.mid(h.cell), { fx, sound } = this.b;
    if (h.t === 'on' || h.t === 'off') { const f = FREUNDE[h.kind!], list = h.t === 'on' ? f.rein : f.raus; this.sagt = { g: this.gaeste.find((g) => g.cell === h.cell)!, text: list[Math.floor(Math.random() * list.length)], t: 0 }; }
    if (h.t === 'on') sound('steigt', h.kind ?? 0); if (h.t === 'wagon') { sound('kuppel'); fx.staub(q.x, q.y); } if (h.t === 'steam') { sound('wasser'); fx.jubel(q.x, q.y - 16, 6, 'blase'); this.wipp.set(h.cell, 0.4); }
    if (h.t === 'stamp') { sound('stempel'); fx.jubel(q.x, q.y - 8, 8, 'stern'); }
    if (h.t === 'off') { const c = this.haus(h.kind!, h.step); if (c >= 0) { const m = this.mid(c); this.wipp.set(c, 0.5); for (let i = 0; i < 4; i++) fx.pic('herz', m.x + (Math.random() - 0.5) * 18, m.y - 16, '#ff7f9f', { vy: -22 - Math.random() * 12, vx: (Math.random() - 0.5) * 16, life: 0.9, wob: 8 }); } sound('daheim', this.way.log.filter((x) => x.t === 'off' && x.step <= h.step).indexOf(h) * 2); this.b.haptic('bump'); }
    this.m.happened(h);
  }
  private people(dt: number) {
    for (const g of this.gaeste) {
      let place = 'wait', step = 0;
      for (const h of this.way.log) { if (h.cell !== g.cell || h.step > this.s + 0.3) continue; if (h.t === 'on') { place = `seat${h.seat}`; g.seat = h.seat!; } if (h.t === 'off') { place = 'home'; step = h.step; } }
      let q = this.mid(g.cell), home = -1;
      if (place === 'home') { home = this.haus(g.kind, step); q = this.mid(home); const twin = this.gaeste.filter((o) => o !== g && o.cell < g.cell && o.kind === g.kind).length; q.x += twin ? 10 : -10; q.y += 11; }
      else if (place[0] === 's') { const w = this.wagon(g.seat); q = { x: w.x, y: w.y - 8 }; }
      if (g.place === 'x') { g.place = place; g.t = 1; g.x = q.x; g.y = q.y; }
      if (g.place !== place) { g.place = place; g.fx = g.x; g.fy = g.y; g.t = 0; }
      g.t = Math.min(1, g.t + dt * 3.2); const e = ease.inOut(g.t);
      g.x = g.t < 1 ? g.fx + (q.x - g.fx) * e : q.x; g.y = (g.t < 1 ? g.fy + (q.y - g.fy) * e - Math.sin(e * Math.PI) * 18 : q.y);
    }
  }

  /* ------------------------------------------------------------- drawing */
  render() {
    const { r, atlas, gleise, lack, fx } = this.b, { level: l, track: t, lage, welt } = this, stand = this.b.stand(), T = this.time, dark = welt.day[0] < 0.9, R = this.reihe;
    r.begin(0, 0); r.image('boden', 0, 0, this.b.view.width, this.b.view.height, 0, 0);
    const spr = (sheet: string, x: number, y: number, clip = 'idle', time = 0, o = {}) => r.sprite(atlas.look(sheet, clip, time).frame, Math.round(x), Math.round(y), o), shade = (x: number, y: number, w = 11, h = 4) => r.disc(x, y, w, h, [0.16, 0.1, 0.26], 0.22);
    const used = new Set(t.steps.map((s) => s.cell)), warm: Rgb = [1, 0.82, 0.5], train = this.s;
    // Flat things first.
    for (let c = 0; c < l.map.length; c++) {
      const ch = l.map[c], m = this.mid(c);
      if (ch === '+') gleise.draw(15, m.x, m.y, 'alt');
      if (ch === 'u' || ch === 'o') { const up = t.up(c, this.flips) || used.has(c), q = up ? this.flipT : 1 - this.flipT; spr('floss', m.x, m.y + (up ? (1 - q) * 5 : 0) + Math.sin(T * 2 + c) * 0.6, up && q > 0.4 ? 'oben' : 'unten', 0, { alpha: up ? 1 : 0.75 }); }
      if (ch === '=' || ch === '^') { const on = used.has(c) || t.bears(ch); spr(ch === '=' ? 'wolkenfeld' : 'bogenfeld', m.x, m.y + (on ? Math.sin(T * 1.6 + c) * 0.7 : 3), 'idle', 0, { alpha: on ? 1 : 0.38 }); }
      if (isAnimal(ch)) spr('bahnsteig', m.x, m.y);
      if (ch === 'x') r.rect(m.x, m.y, TW - 6, TH - 6, hexRgb('#ffd05a'), used.has(c) ? 0.35 : 0.7);
      if (ch === 'S' || ch === 'Z') r.rect(m.x, m.y, TW - 2, TH - 2, hexRgb(ch === 'S' ? '#b9c2ff' : '#ffc9ae'), 0.6);
    }
    t.steps.forEach((st, i) => {
      const next = t.steps[i + 1], m = this.mid(st.cell), a = st.dir < 0 || st.jump ? 0 : 1 << dirAt(lage, (st.dir + 2) % 4), b = next && !next.jump ? 1 << dirAt(lage, next.dir) : 0, p = this.pops[i] ?? 1;
      gleise.draw(a | b, m.x, m.y, 'gleis', { pop: p < 1 ? 0.6 + ease.back(p) * 0.4 : 1, flash: p < 1 ? (1 - p) * 0.5 : 0 });
    });
    if (this.hint.length && this.hintFor === t.moves.slice(0, this.hintFor.length)) {
      let c = t.tip.cell, d = t.tip.dir; const al = 0.84 + Math.sin(T * 5) * 0.16;
      for (const [i, h] of this.hint.entries()) { if (i) { const q = this.mid(c); if (mate(l, c) < 0) gleise.draw((1 << dirAt(lage, (d + 2) % 4)) | (1 << dirAt(lage, h)), q.x, q.y, 'hell', { alpha: al }); } c = near(l, c, h); d = h; const m = mate(l, c); if (m >= 0) c = m; }
      const q = this.mid(c); gleise.draw(1 << dirAt(lage, (d + 2) % 4), q.x, q.y, 'hell', { alpha: al });
    }
    // Where the next rail may go.
    if (!this.won) for (let d = 0; d < 4; d++) if (!t.why(d)) { const m = this.mid(near(l, t.tip.cell, d)), q = 2.2 + Math.sin(T * 4 + d) * 0.6; r.disc(m.x, m.y, q + 1, q, hexRgb('#ffffff'), 0.75); }
    // Everything that stands.
    for (const f of this.far) R.add(f.y, () => { shade(f.x, f.y, 10, 3.5); spr(`d-${f.name}`, f.x, f.y); if (dark && (f.name === 'sternbaum' || f.name === 'kristall')) r.light(f.x, f.y - 12, 34, f.name === 'kristall' ? [0.7, 0.6, 1] : warm, 0.5); });
    for (let c = 0; c < l.map.length; c++) {
      const ch = l.map[c], m = this.mid(c), hop = this.wipp.get(c) ?? 0, wob = this.shake.cell === c && this.shake.t > 0 ? Math.sin(this.shake.t * 50) * 2 : 0, sq = hop ? { sx: 1 + Math.sin(hop * 25) * 0.08, sy: 1 - Math.sin(hop * 25) * 0.1 } : {};
      if (ch === '#') { const n = welt.props[Math.floor(hash2(c, this.seed, 5) * welt.props.length)]; R.add(m.y + 6, () => { shade(m.x, m.y + 6, 12, 4.5); spr(`d-${n}`, m.x + wob, m.y + 7); if (dark) r.light(m.x, m.y - 12, 40, n === 'kristall' ? [0.7, 0.6, 1] : warm, n === 'laterne' || n === 'mond' ? 0.9 : 0.45); }); }
      else if (isHome(ch)) R.add(m.y + 7, () => { const k = kindOf(ch); r.disc(m.x, m.y + 5, 14, 7, KIND_COLOR[k], 0.55); spr(`h-${k}`, m.x + wob, m.y + 8, 'idle', 0, sq); if (dark) r.light(m.x, m.y + 2, 46, warm, 0.85); });
      else if (ch === 'T') R.add(m.y + 6, () => { shade(m.x, m.y + 7, 12, 5); spr('wasserturm', m.x + wob, m.y + 7, 'idle', 0, sq); });
      else if (ch === '1' || ch === '2') R.add(m.y + 9, () => { spr(`tunnel-${ch}`, m.x + wob, m.y + 5); });
      else if (ch === 'S') R.add(m.y + 8, () => spr('schuppen', m.x, m.y + 2));
      else if (ch === 'Z') R.add(m.y + 8.5, () => { spr('bahnhof', m.x + wob, m.y + 2, t.home.length === t.waiting.length ? 'frei' : 'rot'); if (dark) r.light(m.x, m.y - 8, 50, t.home.length === t.waiting.length ? [0.5, 1, 0.6] : [1, 0.5, 0.5], 0.7); });
      else if (ch === 'x') R.add(m.y - 5, () => spr('hebel', m.x - 9, m.y - 6, this.flips % 2 ? 'rechts' : 'links'));
      else if (ch === '*' && !this.way.log.some((h) => h.t === 'stamp' && h.step <= train + 0.3)) R.add(m.y + 3, () => { shade(m.x, m.y + 3, 6, 2.5); spr('stempel', m.x, m.y + 3 + Math.sin(T * 3) * 1.2, 'idle', T); });
      else if (ch === 'w' && !this.way.log.some((h) => h.t === 'wagon' && h.step <= train + 0.3)) R.add(m.y, () => { shade(m.x, m.y, 12, 6); lack.draw('wagen', m.x, m.y, Math.PI / 2 - 0.8, 0, { lack: stand.lack }); });
    }
    const lp = pose(this.way.steps, l.w, this.s), lq = px(lage, lp.x, lp.y), la = winkel(lage, lp.a), run = Math.abs(this.v) > 0.3 && this.s !== t.steps.length - 1;
    if (!lp.hidden) R.add(lq.y, () => { shade(lq.x, lq.y + 1, 13, 7); lack.draw('lok', lq.x, lq.y - (run ? Math.abs(Math.sin(this.s * 9)) * 1.2 : Math.abs(Math.sin(T * 2.4)) * 0.7), la, (this.s * 6) / 10, { lack: stand.lack, hut: stand.hut }); });
    if (dark && !lp.hidden) r.light(lq.x + Math.cos(la) * 26, lq.y + Math.sin(la) * 22, 46, [1, 0.92, 0.7], 1);
    const seats = this.seats; let door = -1; if (l.stack) for (const g of this.gaeste) if (g.place[0] === 's') door = Math.max(door, g.seat);
    for (let k = 0; k < seats; k++) { const w = this.wagon(k); if (!w.hidden) R.add(w.y, () => { shade(w.x, w.y + 1, 11, 6); lack.draw('wagen', w.x, w.y - (run ? Math.abs(Math.sin(this.s * 9 + k * 2 + 1)) : 0), w.a, 0, { lack: stand.lack }); }); }
    for (const g of this.gaeste) {
      const seat = g.place[0] === 's', w = seat ? this.wagon(g.seat) : null;
      if (w?.hidden && g.t >= 1) continue;
      const sit = seat && g.t >= 1, near2 = g.place === 'wait' && Math.hypot(g.x - lq.x, g.y - lq.y) < 75;
      R.add(sit ? w!.y + 0.5 : g.t < 1 ? g.y + 30 : g.y + 6, () => { const y = sit ? g.y : g.y + 4; if (!sit) shade(g.x, g.t < 1 ? g.y + 16 : y, 6, 2.5); spr(`f-${g.kind}`, g.x, y, sit ? 'sitz' : g.place === 'home' || this.won || g.t < 1 ? 'froh' : near2 ? 'winkt' : 'idle', T + g.cell * 0.37); if (sit && l.stack && g.seat === door) r.onTop(() => r.text('!', g.x, g.y - 25 + Math.sin(T * 5), { color: [1, 0.9, 0.5] })); });
    }
    R.draw(); fx.draw();
    if (this.sagt && !(this.sagt.g.place[0] === 's' && this.sagt.g.t >= 1 && this.wagon(this.sagt.g.seat).hidden)) blase(this.b, this.sagt.text, Math.round(this.sagt.g.x), Math.round(this.sagt.g.y) - 21, this.sagt.t);
    fx.luft(welt.air, T);
    if (dark) { const c = Math.min(1, 0.5); r.light(this.b.view.width / 2, this.b.view.height / 2, 260, [0.6, 0.65, 1], 0.25 * c, 1.5); }
    r.end({ ambient: welt.day, vignette: dark ? 0.3 : 0.16, haze: [0, 0, 0] });
  }
  /** Screen points along the stored way, for the pointing hand in the first level. */
  weg(u: number) { const sol = new Track(this.level); sol.play(this.level.sol); const p = pose(sol.steps, this.level.w, u * (sol.steps.length - 1)); return px(this.lage, p.x, p.y); }
}
