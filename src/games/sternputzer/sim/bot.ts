import { H, W } from './data';
import { RADIUS, type World } from './world';

/**
 * Plays by looking a short way ahead. `eyes` is how many seconds of bullet flight it can foresee,
 * `slip` how often it reacts late. Used by the tests and behind the title.
 */
export class Bot {
  private mx = 0; private my = 0; private wait = 0;
  constructor(private o: { eyes?: number; pace?: number; every?: number; special?: boolean } = {}) {}
  move(w: World, dt: number): [number, number] {
    if (w.choice) w.choose(w.choice[0]);
    const v = this.o.pace ?? 150;
    if ((this.wait -= dt) <= 0) { this.wait = this.o.every ?? 0.066; this.think(w, v); }
    return [this.mx * v * dt, this.my * v * dt];
  }
  private think(w: World, v: number) {
    const eyes = this.o.eyes ?? 0.75, near = w.bullets.filter((b) => Math.abs(b.x - w.x) < 90 && Math.abs(b.y - w.y) < 100);
    if (this.o.special !== false && w.special && (near.filter((b) => Math.hypot(b.x - w.x, b.y - w.y) < 44).length > 9 || (w.boss && w.special > 1))) w.releaseSpecial();
    const prey = w.foes.filter((f) => f.y > 5 && f.y < w.y - 20).sort((a, b) => b.gold - a.gold || (b.boss ? 1 : 0) - (a.boss ? 1 : 0) || a.id - b.id)[0];
    const item = w.items.filter((i) => i.kind !== 'stern' && i.y > 60).sort((a, b) => b.y - a.y)[0];
    const reach = w.setup.ship === 'igor' ? 66 : 200, gx = item ? item.x : prey ? prey.x : W / 2, gy = item ? Math.max(120, item.y) : prey ? Math.min(H - 50, Math.max(150, prey.y + reach)) : H - 80;
    let best = 1e9;
    for (let k = 0; k < 17; k++) {
      const a = (k / 8) * Math.PI * 2, s = k === 16 ? 0 : k < 8 ? 1 : 0.45, dx = Math.cos(a) * s, dy = Math.sin(a) * s;
      let cost = 0;
      const ex = Math.min(W - 8, Math.max(8, w.x + dx * v * 0.4)), ey = Math.min(H - 12, Math.max(24, w.y + dy * v * 0.4));
      cost += Math.hypot(ex - gx, (ey - gy) * 0.7) * 0.02 + (ex < 18 || ex > W - 18 ? 0.5 : 0);
      for (let t = 0.05; t <= eyes; t += 0.07) {
        const x = Math.min(W - 8, Math.max(8, w.x + dx * v * Math.min(t, 0.45))), y = Math.min(H - 12, Math.max(24, w.y + dy * v * Math.min(t, 0.45)));
        for (const b of near) { const d = Math.hypot(b.x + Math.cos(b.a) * b.sp * t - x, b.y + Math.sin(b.a) * b.sp * t - y) - RADIUS[b.kind]; if (d < 4) cost += 60 * (1.1 - t); else if (d < 9) cost += 1.2 * (1.1 - t); }
        for (const p of w.props) if (p.kind === 'schrott' || p.kind === 'eis' || p.kind === 'sog') { const d = Math.hypot(p.x - x, p.y + p.vy * t - y) - p.r; if (d < 3) cost += 50 * (1.1 - t); else if (d < 12) cost += 1.5 * (1.1 - t); }
        for (const f of w.foes) if (Math.hypot(f.x + (f.x - f.px) * 60 * t - x, f.y + (f.y - f.py) * 60 * t - y) < f.r + 5) cost += 50 * (1.1 - t);
      }
      if (cost < best) { best = cost; this.mx = dx; this.my = dy; }
    }
  }
}
