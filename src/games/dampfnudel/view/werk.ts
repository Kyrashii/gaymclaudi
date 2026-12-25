import { ease, hash2 } from '@kit';
import { HERZEN, SCHICHTEN, Stellwerk, type Zug } from '../sim/stellwerk';
import { WELTEN } from '../sim/welten';
import type { Lack } from '../sim/lohn';
import { TH, TW, dirAt, hinten, pose, px, winkel, type Lage } from './bahn';
import { maleBoden } from './boden';
import { hexRgb } from './farben';
import { Reihe, platz, umland, type Buehne } from './szene';

export const ZUGFARBE: Lack[] = [['#ff8fae', '#fff0f4'], ['#6cc463', '#f4ffd8'], ['#ffd34a', '#ff9a4a'], ['#5f86dc', '#ffffff'], ['#f58a3c', '#fff0dc'], ['#9a72d8', '#ffd0ea'], ['#5b5574', '#c8e86a']].map(([body, trim], i) => ({ name: String(i), body, trim, wagon: body }));
const AUF = ['#ffd34a', '#7fc4f0', '#ff9fbf', '#8fdc8a'];
/** The signal box as a picture you can tap. */
export class Werk {
  sim: Stellwerk; lage!: Lage; private far: ReturnType<typeof umland> = []; private t = 0; private flip = new Map<number, number>(); private wipp = new Map<number, number>(); private reihe = new Reihe(); private puff = 0; readonly welt;
  constructor(private b: Buehne, readonly n: number, readonly endless: boolean, private m: { changed(): void; over(won: boolean): void }) { this.sim = new Stellwerk(SCHICHTEN[n], Math.random, endless); this.welt = WELTEN[[0, 1, 4, 2, 5, 3, 0, 6, 2, 4][n]]; b.gleise.setBed(this.welt.bed); this.layout(); }
  layout() { const v = this.b.view; this.lage = platz(v, 7, 10, 58, 16, 60); this.b.r.setImage('boden', maleBoden(v.width, v.height, this.lage, this.welt, this.n + 40)); this.far = umland(v.width, v.height, this.lage, this.welt, this.n + 40); }
  private mid(c: number) { return px(this.lage, c % 7, Math.floor(c / 7)); }
  down(x: number, y: number) {
    let best = -1, d = 46; for (const c of this.sim.plan.weichen.keys()) { const m = this.mid(c), q = Math.hypot(m.x - x, (m.y - y) * 1.1); if (q < d) { d = q; best = c; } }
    if (best < 0) return;
    if (this.sim.tap(best)) { this.b.sound('weiche', this.sim.plan.weichen.get(best)!.on * 3); this.b.haptic('tick'); this.flip.set(best, 0.18); } else this.b.sound('nein');
  }
  update(dt: number) {
    this.t += dt; const { fx, sound, haptic } = this.b, was = this.sim.zuege.map((z) => Math.floor(z.s * 2)).join(); this.sim.update(dt);
    if (this.sim.zuege.map((z) => Math.floor(z.s * 2)).join() !== was && this.sim.zuege.some((z) => z.s > 0)) sound('tschu', -2);
    for (const map of [this.flip, this.wipp]) for (const [k, v] of map) { if (v - dt <= 0) map.delete(k); else map.set(k, v - dt); }
    this.puff += dt * 3; if (this.puff > 1) { this.puff = 0; for (const z of this.sim.zuege) if (!z.done && z.s > 0) { const p = pose(z.steps, 7, z.s), q = px(this.lage, p.x, p.y); fx.rauch(z.express ? 'stern' : 'wolke', q.x, q.y - 22); } }
    for (const e of this.sim.take()) {
      if (e.t === 'da') { const m = this.mid(e.home!); sound('daheim', Math.min(12, this.sim.combo)); haptic('bump'); this.wipp.set(e.home!, 0.5); for (let i = 0; i < 5; i++) fx.pic(e.zug.express ? 'stern' : 'herz', m.x + (Math.random() - 0.5) * 20, m.y - 14, e.zug.express ? '#ffd84a' : '#ff7f9f', { vy: -28, vx: (Math.random() - 0.5) * 26, life: 0.9, wob: 8 }); this.m.changed(); }
      if (e.t === 'falsch') { const m = this.mid(e.home!); sound('falsch'); haptic('thud'); fx.staub(m.x, m.y, '#8f87a3', 9); this.b.toast(['Falsche Haustür!', 'Hier wohnt jemand anders!', 'Upsi, falsch abgebogen!'][Math.floor(Math.random() * 3)]); this.m.changed(); }
      if (e.t === 'ende') this.m.over(e.won);
    }
  }
  render() {
    const { r, atlas, gleise, lack, fx, view } = this.b, { sim, lage } = this, p = sim.plan, R = this.reihe, spr = (s: string, x: number, y: number, clip = 'idle', t = 0, o = {}) => r.sprite(atlas.look(s, clip, t).frame, Math.round(x), Math.round(y), o), shade = (x: number, y: number, w = 11, h = 4) => r.disc(x, y, w, h, [0.16, 0.1, 0.26], 0.22);
    r.begin(0, 0); r.image('boden', 0, 0, view.width, view.height, 0, 0);
    for (const c of p.cells) {
      const m = this.mid(c), e = p.entry.get(c), w = p.weichen.get(c), a = 1 << dirAt(lage, ((e ?? p.dir) + 2) % 4);
      if (!w) { gleise.draw(a | (1 << dirAt(lage, p.next.get(c)!)), m.x, m.y); continue; }
      const f = this.flip.get(c) ?? 0; r.disc(m.x, m.y, 18 + f * 20, 16 + f * 18, hexRgb('#ffffff'), 0.5); r.disc(m.x, m.y, 16, 14, hexRgb(AUF[w.on]), 0.75);
      w.ways.forEach((d, i) => { if (i !== w.on) gleise.draw(a | (1 << dirAt(lage, d)), m.x, m.y, 'matt', { alpha: 0.5 }); }); gleise.draw(a | (1 << dirAt(lage, w.ways[w.on])), m.x, m.y, 'gleis');
    }
    for (const c of p.weichen.keys()) { const w = p.weichen.get(c)!, m = this.mid(c), d = dirAt(lage, w.ways[w.on]), k = 9 + Math.sin(this.t * 5) * 1.5, x = m.x + [k + 4, 0, -k - 4, 0][d], y = m.y + [0, k + 2, 0, -k - 2][d], col = hexRgb(sim.busy(c) ? '#9a92ae' : '#ff5f7a'); for (let i = 0; i < 4; i++) { const q = 4 - i; if (d % 2) r.rect(x, y + (d === 1 ? i : -i) * 1.5, q * 2.4, 1.6, col); else r.rect(x + (d === 0 ? i : -i) * 1.5, y, 1.6, q * 2.2, col); } }
    for (const f of this.far) R.add(f.y, () => { shade(f.x, f.y, 10, 3.5); spr(`d-${f.name}`, f.x, f.y); });
    const taken = new Set([...p.cells, ...p.homes.keys()]);
    for (let c = 0; c < 70; c++) if (!taken.has(c) && hash2(c, this.n, 8) < 0.3) { const m = this.mid(c), n = this.welt.props[Math.floor(hash2(c, this.n, 9) * this.welt.props.length)]; R.add(m.y + 6, () => { shade(m.x, m.y + 6, 12, 4.5); spr(`d-${n}`, m.x, m.y + 7); }); }
    for (const [c, k] of p.homes) { const m = this.mid(c), h = this.wipp.get(c) ?? 0; R.add(m.y + 7, () => { r.disc(m.x, m.y + 5, 15, 8, hexRgb(ZUGFARBE[k].body), 0.6); spr(`h-${k}`, m.x, m.y + 8, 'idle', 0, h ? { sx: 1 + Math.sin(h * 25) * 0.09, sy: 1 - Math.sin(h * 25) * 0.1 } : {}); }); }
    for (const z of sim.zuege) if (z.s > -0.5) this.zug(z, R);
    const s0 = this.mid(p.start); R.add(s0.y + 9, () => spr('schuppen', s0.x, s0.y + 2));
    R.draw();
    // Who comes next is shown over the shed.
    const next = sim.zuege.filter((z) => z.s <= -0.5).slice(0, 2);
    r.onTop(() => next.forEach((z) => { const x = s0.x + (s0.x > view.width - 50 ? -30 : 30), y = s0.y - 2; r.disc(x, y, 13, 12, hexRgb('#ffffff')); r.disc(x, y, 11, 10, hexRgb(ZUGFARBE[z.kind].body)); r.sprite(atlas.look(`f-${z.kind}`, 'sitz', this.t).frame, Math.round(x), Math.round(y + 9)); if (z.express) r.text('!', x + 13, y - 15, { color: [1, 0.85, 0.3] }); }));
    fx.draw(); fx.luft(this.welt.air, this.t); r.end({ ambient: [1, 1, 1], vignette: 0.14, haze: [0, 0, 0] });
  }
  private zug(z: Zug, R: Reihe) {
    const { r, atlas, lack } = this.b, l = pose(z.steps, 7, z.s), q = px(this.lage, l.x, l.y), a = winkel(this.lage, l.a), gone = z.done ? Math.max(0, 1 - z.age * 1.4) : 1, id = `z${z.kind}`, own = ZUGFARBE[z.kind], w = pose(z.steps, 7, z.s - hinten(0)), wq = px(this.lage, w.x, w.y);
    if (gone > 0) {
      R.add(q.y, () => { r.disc(q.x, q.y + 1, 13, 7, [0.16, 0.1, 0.26], 0.22 * gone); lack.draw('lok', q.x, q.y - Math.abs(Math.sin(z.s * 9)), a, z.s * 0.6, { lack: id, own, alpha: gone, hut: z.express ? 'stern' : '' }); });
      if (z.s - hinten(0) > 0.1) R.add(wq.y, () => { lack.draw('wagen', wq.x, wq.y, winkel(this.lage, w.a), 0, { lack: id, own, alpha: gone }); });
    }
    if (!z.done) { if (z.s - hinten(0) > 0.1) R.add(wq.y + 0.5, () => r.sprite(atlas.look(`f-${z.kind}`, 'sitz', this.t).frame, Math.round(wq.x), Math.round(wq.y - 8))); return; }
    const h = this.mid(z.end), u = Math.min(1, z.age * 2.5), e = ease.inOut(u);
    if (z.done > 0) R.add(h.y + 12, () => r.sprite(atlas.look(`f-${z.kind}`, 'froh', this.t).frame, Math.round(wq.x + (h.x - 9 - wq.x) * e), Math.round(wq.y - 6 + (h.y + 17 - wq.y) * e - Math.sin(e * Math.PI) * 16), { alpha: Math.min(1, (1.4 - z.age) * 3) }));
    else R.add(wq.y + 30, () => r.text('?', wq.x, wq.y - 34 - z.age * 6, { color: [1, 0.9, 0.5], alpha: Math.min(1, (1.4 - z.age) * 3) }));
  }
  get herzen() { return HERZEN; }
}
void TW; void TH;
