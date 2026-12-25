import { clamp, damp, hash2 } from '@kit';
import { PRO, TOR, WELT, bits, geschafft, levelOffen, naechstes, weltOffen } from '../progress';
import type { Step } from '../sim/regeln';
import { WELTEN } from '../sim/welten';
import { TH, TW, hinten, pose } from './bahn';
import { maleBoden } from './boden';
import { hexRgb } from './farben';
import { maleGleis, paare } from './gleise';
import { Reihe, zoom, type Buehne } from './szene';

const RAND = 160;

const ROWS = 14, HOCH = ROWS * TH, SPALTEN = 7;
/** The whole line as one track, seven cells wide; `KNOTEN` holds the step of every station. */
const WEG: Step[] = [], KNOTEN: number[] = [];
{
  const add = (x: number, y: number) => { const cell = y * SPALTEN + x, p = WEG[WEG.length - 1]; const d = !p ? 1 : cell === p.cell + 1 ? 0 : cell === p.cell - 1 ? 2 : 1; WEG.push({ cell, dir: d }); };
  for (let w = 0; w < WELT; w++) {
    const m = (x: number) => (w % 2 ? 6 - x : x), Y = w * ROWS; if (w) add(m(1), Y); add(m(1), Y + 1);
    for (let r = 0; r < 5; r++) { const xs = r % 2 ? [5, 4, 3, 2, 1] : [1, 2, 3, 4, 5]; for (const x of xs) { add(m(x), Y + 2 + r * 2); if (x % 2) KNOTEN.push(WEG.length - 1); } add(m(xs[4]), Y + 3 + r * 2); }
    add(m(5), Y + 12); if (w < WELT - 1) add(m(5), Y + 13);
  }
}
/** The branch line, all nine stretches of it, to scroll through. */
export class Karte {
  y = 0; private vy = 0; private s = 0; private finger: { id: number; y: number; last: number; from: number; moved: boolean } | null = null; private painted = new Map<number, string>(); private time = 0; private reihe = new Reihe(); private puff = 0; private goal = 0; private hold = 0;
  constructor(private b: Buehne, private open: (n: number) => void, private no: (n: number) => void) { this.s = KNOTEN[naechstes(b.stand())] - 1; }
  private get x0() { return Math.round((this.b.view.width - SPALTEN * TW) / 2); }
  private at(cell: number) { return { x: this.x0 + ((cell % SPALTEN) + 0.5) * TW, y: (Math.floor(cell / SPALTEN) + 0.5) * TH }; }
  private knoten(n: number) { return this.at(WEG[KNOTEN[n]].cell); }
  layout() { for (const w of this.painted.keys()) this.b.r.dropImage(`karte-${w}`); this.painted.clear(); this.rand = 0; this.clampY(); }
  private top() { return (58 * zoom(this.b.view)) / this.b.view.css + this.b.view.safe.top; }
  private bottom() { return (96 * zoom(this.b.view)) / this.b.view.css + this.b.view.safe.bottom; }
  private clampY() { this.y = clamp(this.y, -this.top(), Math.max(0, WELT * HOCH - this.b.view.height + this.bottom())); }
  /** Goes to the current station; `drive` lets the train roll there from the one before. */
  show(drive: boolean, n = naechstes(this.b.stand())) { this.goal = KNOTEN[n] - (n ? 0.95 : 0.6); if (!drive) this.s = this.goal; else if (this.s > this.goal || this.goal - this.s > 12) this.s = Math.max(0, this.goal - 2); this.y = this.knoten(n).y - this.b.view.height * 0.5; this.clampY(); this.vy = 0; this.painted.clear(); this.hold = 0; }
  jump(w: number) { this.y = w * HOCH - this.top() + 4; this.clampY(); this.vy = 0; }
  down(id: number, _x: number, y: number) { if (this.finger) return; this.finger = { id, y, last: y, from: this.y, moved: false }; this.vy = 0; }
  move(id: number, _x: number, y: number) { const f = this.finger; if (f?.id !== id) return; if (Math.abs(y - f.y) > 5) f.moved = true; if (f.moved) { this.y = f.from - (y - f.y); this.vy = damp(this.vy, (f.last - y) * 60, 20, 1 / 60); this.clampY(); } f.last = y; }
  up(id: number, x: number, y: number) {
    const f = this.finger; if (f?.id !== id) return; this.finger = null; if (f.moved) return; this.vy = 0;
    let best = -1, d = 17; KNOTEN.forEach((_, n) => { const k = this.knoten(n), q = Math.hypot(k.x - x, k.y - this.y - y); if (q < d) { d = q; best = n; } });
    if (best >= 0) (levelOffen(this.b.stand(), best) ? this.open : this.no)(best);
  }
  wheel(dy: number) { this.y += dy / this.b.view.css; this.clampY(); }
  update(dt: number) {
    this.time += dt; this.hold += dt;
    if (!this.finger) { this.y += this.vy * dt; this.vy = damp(this.vy, 0, 3.5, dt); this.clampY(); }
    if (this.hold > 0.5 && this.s < this.goal) { this.s = Math.min(this.goal, this.s + dt * 2.2); this.puff += dt * 7; if (Math.floor(this.s * 2) !== Math.floor((this.s - dt * 2.2) * 2)) this.b.sound('tschu'); }
    this.puff += dt * 1.2; if (this.puff > 1) { this.puff = 0; const p = pose(WEG, SPALTEN, this.s); this.b.fx.rauch(this.b.stand().rauch, this.x0 + (p.x + 0.5) * TW, (p.y + 0.5) * TH - 20); }
  }
  /** Ground above the first stretch and below the last one, where the bars lie. */
  private rand = 0;
  private raender(cam: number) {
    const { r, view, atlas } = this.b, W = view.width;
    for (const [w, Y] of [[0, -RAND], [WELT - 1, WELT * HOCH]]) {
      const v = WELTEN[w]; if (this.rand !== W) r.setImage(`karte-rand-${w}`, maleBoden(W, RAND, null, { ...v, out: v.a, out2: v.b, edge: v.dark, kind: v.kind === 'wasser' ? 'sand' : v.kind }, w + 90));
      if (Y > cam + view.height || Y + RAND < cam) continue;
      r.image(`karte-rand-${w}`, 0, 0, W, RAND, 0, Y);
      for (let j = 0; j < 8; j++) for (let i = 0; i < W / 26 + 1; i++) { if (hash2(i, j, w + 5) > 0.6) continue; const x = i * 26 + (hash2(i, j, 2) - 0.5) * 12, y = Y + 14 + j * 18; if (y > -6 && y < 6) continue; this.reihe.add(y, () => { r.disc(x, y, 10, 3.5, [0.16, 0.1, 0.26], 0.2); r.sprite(atlas.look(`d-${v.far[Math.floor(hash2(i, j, 7) * v.far.length)]}`, 'idle', 0).frame, Math.round(x), y); }); }
    }
    this.rand = W;
  }
  private paint(w: number) {
    const s = this.b.stand(), key = `${this.b.view.width}|${geschafft(s, w)}|${weltOffen(s, w)}`; if (this.painted.get(w) === key) return; this.painted.set(w, key);
    const v = WELTEN[w], W = this.b.view.width, land = { ...v, out: v.a, out2: v.b, edge: v.dark, kind: v.kind === 'wasser' ? ('sand' as const) : v.kind }, img = maleBoden(W, HOCH, null, land, w * 31 + 5), n = parseInt(v.bed.slice(1), 16), bed = [n >> 16, (n >> 8) & 255, n & 255], til = weltOffen(s, w) ? KNOTEN[Math.min(WELT * PRO - 1, naechstes(s))] : -1;
    WEG.forEach((st, i) => { const y = Math.floor(st.cell / SPALTEN) - w * ROWS; if (y < 0 || y >= ROWS) return; const next = WEG[i + 1], mask = (i ? 1 << ((st.dir + 2) % 4) : 0) | (next ? 1 << next.dir : 0); maleGleis(img.data, W, this.x0 + (st.cell % SPALTEN) * TW, y * TH, paare(mask), i <= til || geschafft(s, w) >= PRO ? 'gleis' : 'matt', bed); });
    this.b.r.setImage(`karte-${w}`, img);
  }
  render() {
    const { r, atlas, lack, fx, view } = this.b, s = this.b.stand(), T = this.time, R = this.reihe, cam = Math.round(this.y), at = cam + view.height * 0.45, now = clamp(Math.floor(at / HOCH), 0, WELT - 1);
    r.begin(0, cam); this.raender(cam);
    for (let w = 0; w < WELT; w++) {
      const Y = w * HOCH; if (Y > cam + view.height || Y + HOCH < cam) continue;
      this.paint(w); r.image(`karte-${w}`, 0, 0, view.width, HOCH, 0, Y);
      const v = WELTEN[w];
      for (let j = 0; j < ROWS * 1.4; j++) for (let i = -4; i < 12; i++) {
        const h = hash2(i, j, w * 7 + 3), x = this.x0 + i * 26 + (hash2(i, j, 1) - 0.5) * 12, y = Y + j * 18.6 + 10, cx = Math.floor((x - this.x0) / TW), out = cx < 0 || cx > 6, row = Math.floor((y - Y) / TH);
        if (h > (out ? 0.75 : 0.5) || x < -20 || x > view.width + 20) continue;
        // Free ground only: a cell away from rails, and nothing in front of the sign.
        const clash = (dx: number, dy: number) => { const c = Math.floor((x + dx - this.x0) / TW), q = Math.floor((y + dy) / TH); return c >= 0 && c < 7 && WEGE.has(q * 7 + c); };
        if (clash(-9, 0) || clash(9, 0) || clash(-7, -14) || clash(7, -14) || clash(0, 6) || (row < 2 && cx > 0 && cx < 6)) continue;
        const n = (out ? v.far : [...v.props, ...v.far])[Math.floor(hash2(i, j, w + 11) * (out ? v.far.length : v.props.length + v.far.length))];
        R.add(y, () => { r.disc(x, y, 10, 3.5, [0.16, 0.1, 0.26], 0.2); r.sprite(atlas.look(`d-${n}`, 'idle', 0).frame, Math.round(x), Math.round(y)); });
      }
    }
    KNOTEN.forEach((_, n) => {
      const k = this.knoten(n); if (k.y < cam - 30 || k.y > cam + view.height + 30) return;
      const b = s.sterne[n], open = levelOffen(s, n), cur = n === naechstes(s) && open, last = (n + 1) % PRO === 0;
      R.add(k.y - 3, () => {
        if (cur) r.disc(k.x, k.y, 15 + Math.sin(T * 4) * 1.5, 13 + Math.sin(T * 4) * 1.5, [1, 1, 1], 0.45);
        r.disc(k.x, k.y + 2, 12, 10.5, [0.2, 0.12, 0.3], 0.5); r.disc(k.x, k.y, 12, 10.5, hexRgb(open ? '#fff6e6' : '#b9b1c8')); r.disc(k.x, k.y, 9.5, 8.2, hexRgb(!open ? '#8f87a3' : b ? (last ? '#ffb52e' : '#ff7f8f') : '#6fae8f'));
        r.text(String((n % PRO) + 1), k.x + 0.5, k.y - 1, { color: open ? [1, 1, 1] : [0.8, 0.76, 0.86], shadow: null });
        if (b) for (let i = 0; i < 3; i++) { const on = i < bits(b); fx && r.image('fx', 8, 0, 7, 7, Math.round(k.x - 12 + i * 8.5), Math.round(k.y + 8 + (i === 1 ? 1.5 : 0)), { tint: on ? [1, 0.82, 0.25] : [0.35, 0.28, 0.42], glow: 0.5 }); }
      });
    });
    for (let k = -1; k < 2; k++) { const p = pose(WEG, SPALTEN, this.s - (k < 0 ? 0 : hinten(k))), x = this.x0 + (p.x + 0.5) * TW, y = (p.y + 0.5) * TH; if (this.s - (k < 0 ? 0 : hinten(k)) > -0.3) R.add(y + 0.5, () => { r.disc(x, y + 1, 12, 6, [0.16, 0.1, 0.26], 0.22); lack.draw(k < 0 ? 'lok' : 'wagen', x, y - (k < 0 ? Math.abs(Math.sin(T * 2.5)) * 0.8 : 0), p.a, this.s * 0.6, { lack: s.lack, hut: s.hut }); }); }
    const start = this.at(WEG[0].cell), end = this.at(WEG[WEG.length - 1].cell);
    R.add(start.y - 14, () => r.sprite(atlas.look('schuppen', 'idle', 0).frame, start.x, start.y - 10)); R.add(end.y + 6, () => r.sprite(atlas.look('bahnhof', s.sterne[WELT * PRO - 1] ? 'frei' : 'rot', 0).frame, end.x, end.y + 2));
    R.draw(); fx.draw();
    // Signs with the names, and dusk over what is still closed.
    for (let w = 0; w < WELT; w++) {
      const Y = w * HOCH, x = this.x0 + (w === 0 ? 125 : w % 2 ? 84 : 126), open = weltOffen(s, w), done = geschafft(s, w); if (Y > cam + view.height || Y + HOCH < cam) continue;
      if (!open) r.rect(view.width / 2, Y + HOCH / 2, view.width, HOCH, [0.2, 0.15, 0.36], 0.5);
      r.onTop(() => {
        const label = open ? `${done} von ${PRO}` : `Erst ${TOR} Halte in „${WELTEN[w - 1].name}“`.replace(/[„“]/g, '"'), bw = Math.max(r.measure(WELTEN[w].name), r.measure(label)) + 16;
        r.rect(x, Y + 27, bw + 2, 38, hexRgb('#4a3050')); r.rect(x, Y + 26, bw, 36, hexRgb(open ? '#fff3df' : '#c9c0d6')); r.rect(x, Y + 42, bw, 3, hexRgb('#e8b97a'));
        r.text(WELTEN[w].name, x, Y + 18, { color: hexRgb('#3a2546'), shadow: null }); r.text(label, x, Y + 32, { color: hexRgb('#8d5f6e'), shadow: null });
      });
    }
    fx.luft(WELTEN[now].air, T);
    r.end({ ambient: [1, 1, 1], vignette: 0.12, haze: [0, 0, 0] });
  }
  get welt() { return clamp(Math.floor((this.y + this.b.view.height * 0.45) / HOCH), 0, WELT - 1); }
  /** For checks: where a station is on the screen. */
  punkt(n: number) { const k = this.knoten(n); return [k.x, k.y - Math.round(this.y)]; }
}
const WEGE = new Set(WEG.map((s) => s.cell));
