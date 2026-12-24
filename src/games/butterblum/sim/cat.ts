import { WILD, type WildId } from './data';
import { W, at, isYard } from './map';
import { route } from './path';
import type { World } from './world';

/** Krümel trots after Pip on Pip's own trail, naps when nothing happens and now and then smells something in the ground. */
export class Cat {
  x: number; y: number; face = Math.PI / 2; moving = false; t = 0; /** How high she sits, in pixels. */ up = 0; mood: 'folgt' | 'sitzt' | 'schläft' | 'buddelt' = 'sitzt';
  /** Where she is digging something up. */
  dig: { x: number; y: number; t: number } | null = null;
  private trail: [number, number][] = []; private still = 0; private nose = 16; private way: [number, number][] = [];
  constructor(private w: World) { [this.x, this.y] = [w.s.x + 1.4, w.s.y + 0.5]; if (w.block[at(this.x, this.y)]) [this.x, this.y] = [w.s.x, w.s.y]; }

  /** How often a day she finds something. */
  get most() { const l = this.w.s.cat?.love ?? 0; return l >= 70 ? 4 : l >= 30 ? 3 : 2; }
  step(dt: number) {
    const { w } = this, s = w.s;
    if (w.cave) this.hunt(dt);
    this.t += dt;
    // At home her tree is hers.
    const tree = w.stube?.at('katzenbaum'); if (tree) { const [x, y] = w.stube!.front(...tree); this.x = x; this.y = y; this.moving = false; this.up = 21; this.mood = Math.hypot(s.x - x, s.y - y) < 1.6 ? 'sitzt' : 'schläft'; this.face = Math.PI / 2; this.dig = null; return; }
    this.up = 0;
    const last = this.trail.at(-1);
    if (!last || Math.hypot(last[0] - s.x, last[1] - s.y) > 0.4) { this.trail.push([s.x, s.y]); if (this.trail.length > 40) this.trail.shift(); }
    const far = Math.hypot(s.x - this.x, s.y - this.y);
    if (this.dig) {
      if ((this.dig.t -= dt) < 0 || (w.cave ? w.cave.ladder.open : far > 8)) this.back();
      else if (this.way.length) { this.go(this.way, 4.6 * dt); return; }
      else { this.mood = 'buddelt'; this.moving = false; return; }
    }
    if (far > 11 && this.trail.length > 8) { this.trail = this.trail.slice(-8); [this.x, this.y] = this.trail[0]; }
    if (far > 1.5 && this.trail.length > 1) {
      this.still = 0; this.mood = 'folgt';
      // Cut the loop when Pip came back past her.
      for (let i = this.trail.length - 1; i > 0; i--) if (Math.hypot(this.trail[i][0] - this.x, this.trail[i][1] - this.y) < 0.45) { this.trail.splice(0, i); break; }
      this.go(this.trail, (far > 4 ? 7 : w.speed * 1.02) * dt);
    } else { this.moving = false; this.still += dt; this.mood = this.still > 14 ? 'schläft' : 'sitzt'; if (this.still < 0.3) this.face = Math.atan2(s.y - this.y, s.x - this.x); }
    if (!w.inside && w.moving && !isYard(s.x, s.y) && (s.daily.nase ?? 0) < this.most && (this.nose -= dt) < 0) { this.nose = 22 + w.rng.next() * 20; this.sniff(); }
  }
  private go(way: [number, number][], v: number) {
    const [x, y] = way[0], dx = x - this.x, dy = y - this.y, l = Math.hypot(dx, dy);
    this.moving = true;
    if (l <= v) { this.x = x; this.y = y; if (way !== this.trail || way.length > 1) way.shift(); } else { this.x += (dx / l) * v; this.y += (dy / l) * v; this.face = Math.atan2(dy, dx); }
  }
  /** The trail has moved on while she was digging, so she looks for her own way back to it. */
  private back() { this.dig = null; this.way = []; this.still = 0; const { w } = this, home = route(w.cave?.wall ?? w.block, this.x, this.y, (t) => t === at(w.s.x, w.s.y)); if (home) this.trail = [...home, [w.s.x, w.s.y]]; }
  /** In the mine she smells fresh air: after a while she sits down next to the rock with the ladder. */
  private hunt(dt: number) {
    const { w } = this, c = w.cave!;
    if (c.ladder.open || this.dig || (c.clue -= dt) > 0) return;
    const [x, y] = [c.ladder.tile % W, Math.floor(c.ladder.tile / W)], spot = [[0, 1], [1, 0], [-1, 0], [0, -1]].map(([i, j]) => (y + j) * W + x + i).filter((t) => !c.wall[t]).sort((a, b) => c.block[a] - c.block[b])[0], way = route(c.wall, this.x, this.y, (t) => t === spot);
    c.clue = 20;
    if (!way) return;
    this.way = way; this.dig = { x: x + 0.5, y: y + 0.5, t: 60 }; w.events.push({ t: 'miau', x: this.x, y: this.y });
  }
  private sniff() {
    const { w } = this;
    for (let i = 0; i < 12; i++) {
      const a = w.rng.next() * 6.283, d = 1.8 + w.rng.next() * 1.6, x = Math.floor(w.s.x + Math.cos(a) * d) + 0.5, y = Math.floor(w.s.y + Math.sin(a) * d) + 0.6, t = at(x, y);
      if (w.block[t] || w.s.wild[t] || w.node(t) || w.isField(t)) continue;
      const way = route(w.block, this.x, this.y, (q) => q === t);
      if (!way || way.length > 9) continue;
      this.way = [...way, [x, y]]; this.dig = { x, y, t: 26 }; w.s.daily.nase = (w.s.daily.nase ?? 0) + 1;
      w.events.push({ t: 'miau', x: this.x, y: this.y });
      return;
    }
  }
  /** Pip looks what she has got. */
  found(): [string, number] {
    const { w } = this, r = w.rng.next(), beach = this.y > 50, wild = (Object.keys(WILD) as WildId[]).filter((k) => WILD[k].where === (beach ? 'strand' : 'wald') && (WILD[k].seasons as readonly string[]).includes(w.season));
    this.back();
    if (r < 0.14) return ['kristall', 1];
    if (r < 0.3) return ['stein', 4];
    if (r < 0.46) return [`saat-${w.rng.pick(w.seasonCrops())}`, 3];
    if (r < 0.54) return ['kompost', 3];
    return [w.rng.pick(wild), 2];
  }
}
