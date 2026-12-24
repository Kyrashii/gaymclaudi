import { KARTEN } from './levels/karte';
import type { WorldId } from './sim/level';
import { World } from './sim/world';
import type { MapNode } from './view/view';
import type { Progress } from './progress';

/** The map screen: a small level in which the kettle hops from tea light to tea light by itself. */
export class Karte {
  world!: World;
  at = 0;
  private from = { x: 0, y: 0 }; private hop = 1;
  constructor(public id: WorldId, node: number, private progress: Progress) { this.open(id, node); }

  open(id: WorldId, node: number) {
    this.id = id; this.at = node; this.hop = 1;
    this.world = new World(KARTEN[id]); this.world.safe = 0;
    if (this.progress.mark(`${id}-5`).done) this.world.boss = null;
    const s = this.world.level.lamps[node]; Object.assign(this.world.hero, { x: s.x + 1, y: s.y, face: 1 });
  }
  get level() { return `${this.id}-${this.at + 1}`; }
  get moving() { return this.hop < 1; }

  go(node: number) {
    if (node === this.at || node < 0 || node > 5) return false;
    const h = this.world.hero;
    this.from = { x: h.x, y: h.y }; this.hop = 0; h.face = this.world.level.lamps[node].x < h.x ? -1 : 1; this.at = node;
    return true;
  }

  /** Returns true in the moment the kettle lands. */
  step(dt: number) {
    const w = this.world, h = w.hero, to = w.level.lamps[this.at];
    w.time += dt; w.terrain.step(dt);
    if (this.hop >= 1) return false;
    const far = Math.hypot(to.x - this.from.x, to.y - this.from.y), was = h.y;
    this.hop = Math.min(1, this.hop + dt / (0.3 + far / 420));
    const k = this.hop, y = this.from.y + (to.y - this.from.y) * k - Math.sin(k * Math.PI) * (26 + far * 0.18);
    h.x = this.from.x + (to.x + 1 - this.from.x) * k; h.y = k < 1 ? y : to.y; h.vy = (h.y - was) / dt; h.ground = k >= 1;
    if (k >= 1) h.vy = 0;
    return k >= 1;
  }

  nodes(): MapNode[] { return this.world.level.lamps.map((_, i) => { const id = `${this.id}-${i + 1}`; return { here: i === this.at, state: this.progress.mark(id).done ? 'fertig' : this.progress.shut(id) ? 'zu' : 'offen' }; }); }
  /** The tea light closest to a spot, if one is near. */
  near(x: number, y: number) { let best = -1, d = 40; this.world.level.lamps.forEach((s, i) => { const q = Math.hypot(s.x - x, s.y - 10 - y); if (q < d) { d = q; best = i; } }); return best; }
}
