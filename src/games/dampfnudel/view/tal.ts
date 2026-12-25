import { ease, hash2 } from '@kit';
import { ring, type Tal } from '../progress';
import { near, type Step } from '../sim/regeln';
import { WELTEN } from '../sim/welten';
import { dirAt, hinten, pose, px, winkel, zelle, type Lage } from './bahn';
import { maleBoden } from './boden';
import { hexRgb } from './farben';
import { Reihe, breit, platz, umland, zoom, type Buehne } from './szene';

interface Wer { cell: number; kind: number; seat: number; since: number; x: number; y: number; fx: number; fy: number; t: number }
/** A valley of one's own: lay rails, put things down, watch the train go round. */
export class TalView {
  lage!: Lage; tool = 'gleis'; private far: ReturnType<typeof umland> = []; private steps: Step[] = []; private s = 0; private count = 0; private time = 0; private wer: Wer[] = []; private pops = new Map<number, number>(); private reihe = new Reihe(); private finger: { id: number; cell: number; drew: boolean } | null = null; private puff = 0;
  constructor(private b: Buehne, private tal: Tal, private changed: () => void, readonly still = false, private neben = false) { this.layout(); this.start(); }
  get welt() { return WELTEN.find((w) => w.id === this.tal.boden) ?? WELTEN[0]; }
  layout() {
    const v = this.b.view, w = this.welt; this.b.gleise.setBed(w.bed);
    if (this.neben) { this.lage = platz(v, this.tal.w, this.tal.h, 34, breit(v) ? 0 : Math.min(v.height * v.css * 0.56 / zoom(v), 430)); if (breit(v)) this.lage.x = Math.round(v.width * 0.24 - (this.lage.w * 30) / 2); }
    else this.lage = this.still ? platz(v, this.tal.w, this.tal.h, breit(v) ? 0 : 120, breit(v) ? 0 : 130) : platz(v, this.tal.w, this.tal.h, 58, 128, 92);
    if (this.still && !this.neben && breit(v)) this.lage.x = Math.round(v.width * 0.66 - (this.lage.w * 30) / 2);
    this.b.r.setImage('boden', maleBoden(v.width, v.height, this.lage, w, 77)); this.far = umland(v.width, v.height, this.lage, w, 77);
    for (const q of this.wer) q.t = 1;
  }
  private mid(c: number) { return px(this.lage, c % this.tal.w, Math.floor(c / this.tal.w)); }
  private start() {
    const c = this.tal.gleis.findIndex((m) => m > 0); this.steps = []; this.s = 0; for (const w of this.wer) w.seat = -1; if (c < 0) return;
    const out = [0, 1, 2, 3].find((d) => this.tal.gleis[c] >> d & 1)!; this.steps = [{ cell: c, dir: this.tal.gleis[c] >> ((out + 2) % 4) & 1 ? out : out }]; this.s = 0;
  }
  private grow() {
    const st = this.steps[this.steps.length - 1], m = this.tal.gleis[st.cell], back = (st.dir + 2) % 4, ways = [0, 1, 2, 3].filter((d) => m >> d & 1 && d !== back); this.count++;
    const d = !ways.length ? back : ways.length === 3 ? st.dir : ways.length === 2 ? ways[hash2(this.count, st.cell, 4) > 0.5 ? 1 : 0] : ways[0], n = near(this.tal, st.cell, d);
    if (n < 0 || !(this.tal.gleis[n] >> ((d + 2) % 4) & 1)) { this.start(); return false; }
    this.steps.push({ cell: n, dir: d }); if (this.steps.length > 40) { this.steps.splice(0, 20); this.s -= 20; }
    return true;
  }
  /* ------------------------------------------------------------ building */
  private at(x: number, y: number) { const z = zelle(this.lage, x, y); return z.x < 0 || z.y < 0 || z.x >= this.tal.w || z.y >= this.tal.h ? -1 : z.y * this.tal.w + z.x; }
  down(id: number, x: number, y: number) { if (this.still) { this.b.sound(this.b.stand().pfiff === 'tuut' ? 'pfiff' : 'kuckuck'); return; } if (this.finger) return; const c = this.at(x, y); this.finger = { id, cell: c, drew: false }; if (c >= 0 && this.tool !== 'gleis') this.put(c); }
  move(id: number, x: number, y: number) {
    const f = this.finger; if (f?.id !== id) return; const c = this.at(x, y); if (c < 0 || c === f.cell) { return; }
    if (this.tool !== 'gleis') { f.cell = c; this.put(c); return; }
    if (f.cell < 0) { f.cell = c; return; }
    // A quick finger skips cells, so walk there one by one.
    for (let guard = 0; guard < 12 && f.cell !== c; guard++) { const w = this.tal.w, dx = (c % w) - (f.cell % w), dy = Math.floor(c / w) - Math.floor(f.cell / w), d = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3, n = near(this.tal, f.cell, d); if (n < 0) break; this.link(f.cell, n, d); f.cell = n; f.drew = true; }
  }
  up(id: number) { const f = this.finger; if (f?.id !== id) return; this.finger = null; if (this.tool === 'gleis' && !f.drew && f.cell >= 0) { this.b.toast('Zieh mit dem Finger, dann liegen Gleise.'); } this.changed(); }
  private link(a: number, b: number, d: number) {
    const g = this.tal.gleis; for (const c of [a, b]) if (this.tal.ding[c]) this.tal.ding[c] = '';
    if (g[a] >> d & 1) return; g[a] |= 1 << d; g[b] |= 1 << ((d + 2) % 4); this.pops.set(b, 0.18); this.b.sound('gleis', [0, 2, 4, 7, 9][b % 5]); this.b.haptic('tick'); if (!this.steps.length) this.start(); this.folk();
  }
  private put(c: number) {
    const t = this.tal, clear = () => { for (let d = 0; d < 4; d++) if (t.gleis[c] >> d & 1) { const n = near(t, c, d); if (n >= 0) t.gleis[n] &= ~(1 << ((d + 2) % 4)); } const was = t.gleis[c] > 0; t.gleis[c] = 0; if (was) this.start(); };
    const m = this.mid(c);
    if (this.tool === 'weg') { if (!t.ding[c] && !t.gleis[c]) return; clear(); t.ding[c] = ''; this.b.sound('weg'); this.b.fx.staub(m.x, m.y); }
    else { if (t.ding[c] === this.tool) return; clear(); t.ding[c] = this.tool; this.pops.set(c, 0.25); this.b.sound('setz'); this.b.haptic('tick'); this.b.fx.staub(m.x, m.y + 6, '#ffffff', 4); }
    this.folk();
  }
  private folk() { this.wer = this.tal.ding.flatMap((n, cell) => { if (!n.startsWith('h-')) return []; const old = this.wer.find((w) => w.cell === cell && w.kind === Number(n[2])), m = this.mid(cell); return [old ?? { cell, kind: Number(n[2]), seat: -1, since: 0, x: m.x - 10, y: m.y + 11, fx: 0, fy: 0, t: 1 }]; }); }
  /* -------------------------------------------------------------- living */
  update(dt: number) {
    this.time += dt; for (const [k, v] of this.pops) { if (v - dt <= 0) this.pops.delete(k); else this.pops.set(k, v - dt); }
    if (this.wer.length !== this.tal.ding.filter((d) => d.startsWith('h-')).length) this.folk();
    if (this.steps.length) {
      const was = Math.floor(this.s + 0.5); this.s += dt * 1.9; while (this.steps.length && this.steps.length - 1 < this.s + 1.2) if (!this.grow()) break;
      const now = Math.floor(this.s + 0.5);
      if (now !== was && this.steps[now]) { if (!this.still) this.b.sound('tschu'); this.visit(this.steps[now].cell); }
      this.puff += dt * 4; if (this.puff > 1) { this.puff = 0; const p = pose(this.steps, this.tal.w, this.s), q = px(this.lage, p.x, p.y); this.b.fx.rauch(this.b.stand().rauch, q.x, q.y - 22); }
    }
    for (const w of this.wer) {
      const h = this.mid(w.cell); let x = h.x - 10, y = h.y + 11;
      if (w.seat >= 0) { const p = pose(this.steps, this.tal.w, this.s - hinten(w.seat)), q = px(this.lage, p.x, p.y); x = q.x; y = q.y - 8; }
      w.t = Math.min(1, w.t + dt * 3); const e = ease.inOut(w.t); w.x = w.t < 1 ? w.fx + (x - w.fx) * e : x; w.y = w.t < 1 ? w.fy + (y - w.fy) * e - Math.sin(e * Math.PI) * 16 : y; w.since += dt;
    }
  }
  private visit(cell: number) {
    for (let d = 0; d < 4; d++) {
      const w = this.wer.find((q) => q.cell === near(this.tal, cell, d)); if (!w || w.since < 4) continue;
      if (w.seat >= 0) w.seat = -1; else { const free = [0, 1, 2, 3].slice(0, this.tal.wagen).find((k) => !this.wer.some((q) => q.seat === k)); if (free === undefined) continue; w.seat = free; }
      w.fx = w.x; w.fy = w.y; w.t = 0; w.since = 0; if (!this.still) this.b.sound('steigt', w.kind); if (w.seat < 0) for (let i = 0; i < 3; i++) { const m = this.mid(w.cell); this.b.fx.pic('herz', m.x + i * 7 - 7, m.y - 14, '#ff7f9f', { vy: -24, life: 0.9, wob: 8 }); }
    }
  }
  render() {
    const { r, atlas, gleise, lack, fx, view } = this.b, t = this.tal, w = this.welt, R = this.reihe, s = this.b.stand(), dark = w.day[0] < 0.9, spr = (n: string, x: number, y: number, clip = 'idle', q = 0, o = {}) => r.sprite(atlas.look(n, clip, q).frame, Math.round(x), Math.round(y), o), shade = (x: number, y: number, a = 11, b = 4) => r.disc(x, y, a, b, [0.16, 0.1, 0.26], 0.22), warm = [1, 0.82, 0.5] as const;
    r.begin(0, 0); r.image('boden', 0, 0, view.width, view.height, 0, 0);
    t.gleis.forEach((m, c) => { if (!m) return; const q = this.mid(c); let mask = 0; for (let d = 0; d < 4; d++) if (m >> d & 1) mask |= 1 << dirAt(this.lage, d); gleise.draw(mask, q.x, q.y, 'gleis', { flash: (this.pops.get(c) ?? 0) * 2 }); });
    for (const f of this.far) R.add(f.y, () => { shade(f.x, f.y, 10, 3.5); spr(`d-${f.name}`, f.x, f.y); });
    t.ding.forEach((n, c) => { if (!n) return; const q = this.mid(c), p = this.pops.get(c) ?? 0, k = p ? { sx: 1 + Math.sin(p * 25) * 0.12, sy: 1 - Math.sin(p * 25) * 0.14 } : {}, home = n.startsWith('h-'); R.add(q.y + 6, () => { shade(q.x, q.y + 6, 12, 4.5); spr(home ? n : `d-${n}`, q.x, q.y + (n === 'ballon' ? 2 + Math.sin(this.time * 1.3) * 3 : 7), 'idle', 0, k); if (dark) r.light(q.x, q.y - 6, 44, warm, home || n === 'laterne' || n === 'mond' ? 0.9 : 0.3); }); });
    if (this.steps.length) for (let k = -1; k < t.wagen; k++) { const u = this.s - (k < 0 ? 0 : hinten(k)); if (u < -0.4) continue; const p = pose(this.steps, t.w, u), q = px(this.lage, p.x, p.y), a = winkel(this.lage, p.a); R.add(q.y, () => { shade(q.x, q.y + 1, 12, 6); lack.draw(k < 0 ? 'lok' : 'wagen', q.x, q.y - Math.abs(Math.sin(u * 9)), a, this.s * 0.6, { lack: s.lack, hut: s.hut }); }); if (dark && k < 0) r.light(q.x + Math.cos(a) * 26, q.y + Math.sin(a) * 22, 46, [1, 0.92, 0.7], 1); }
    for (const g of this.wer) { const sit = g.seat >= 0 && g.t >= 1; R.add(sit ? g.y + 8.5 : g.y + 6, () => { if (!sit) shade(g.x, g.y + 4, 6, 2.5); spr(`f-${g.kind}`, g.x, g.y + (sit ? 0 : 4), sit ? 'sitz' : g.t < 1 ? 'froh' : g.since < 2.5 ? 'winkt' : 'idle', this.time + g.cell * 0.4); }); }
    R.draw(); fx.draw(); fx.luft(w.air, this.time);
    // Whoever has a wish thinks of it out loud.
    const wish = this.still ? null : s.wunsch; if (wish) { const c = t.ding.indexOf(`h-${wish.kind}`); if (c >= 0) { const m = this.mid(c), y = m.y - 40 + Math.sin(this.time * 2.4) * 1.5; r.disc(m.x + 5, y + 16, 2, 2, [1, 1, 1], 1); r.disc(m.x + 7, y + 11, 3, 3, [1, 1, 1], 1); r.disc(m.x + 10, y - 2, 14, 12, [1, 1, 1], 0.95); r.sprite(atlas.look(`d-${wish.id}`, 'idle', 0).frame, Math.round(m.x + 10), Math.round(y + 6), { sx: 0.6, sy: 0.6 }); } }
    if (this.finger && this.tool === 'gleis' && this.finger.cell >= 0) { const m = this.mid(this.finger.cell); r.disc(m.x, m.y, 5, 4, hexRgb('#ffffff'), 0.6); }
    r.end({ ambient: w.day, vignette: dark ? 0.3 : 0.14, haze: [0, 0, 0] });
  }
}
/** The little valley behind the title. */
export const TITELTAL: Tal = (() => {
  const w = 7, h = 7, gleis: number[] = Array(49).fill(0), ding: string[] = Array(49).fill(''), link = (a: number, d: number) => { const n = near({ w, h }, a, d); gleis[a] |= 1 << d; gleis[n] |= 1 << ((d + 2) % 4); return n; };
  let c = 7 + 1; for (const d of [...'rrrrddddllulldluuu'].map((q) => 'rdlu'.indexOf(q))) { const n = near({ w, h }, c, d); if (n < 0) break; c = link(c, d); }
  if (c !== 8) while (c !== 8) c = link(c, c % 7 > 1 ? 2 : c % 7 < 1 ? 0 : c > 8 ? 3 : 1);
  for (const [i, n] of [[16, 'h-0'], [18, 'h-1'], [25, 'h-2'], [23, 'd'], [24, 'teich'], [30, 'busch'], [44, 'h-4'], [47, 'windrad'], [6, 'bluete'], [0, 'h-3'], [48, 'busch'], [20, 'baum'], [27, 'heu']] as [number, string][]) if (!gleis[i]) ding[i] = n === 'd' ? 'kuh' : n;
  return { w, h, gleis, ding, boden: 'wiese', wagen: 3 };
})();
/** A short loop to parade in front of the shed. */
export const SCHAUTAL: Tal = { w: 6, h: 4, gleis: ring(6, 4, 0, 0, 6, 4), ding: Array(24).fill('').map((_, i) => ({ 7: 'busch', 8: 'h-1', 10: 'kuh', 13: 'bluete', 15: 'h-2', 16: 'busch' } as Record<number, string>)[i] ?? ''), boden: 'wiese', wagen: 3 };
