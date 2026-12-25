import { GH, GW, beside, itemOf, spot, way, type Plan } from './garden';
import { read } from './sim/parse';
import type { Scene } from './view/scene';
import type { Sound } from './sound';

const XY = (c: number): [number, number] => [(c % GW) + 0.5, Math.floor(c / GW) + 0.5];
const START = GW * (GH - 1) + 2, MAMA_AT = GW + 5;

/** Runs the moon garden: the calf wanders about, the finger carries furniture. */
export class Gardener {
  private route: number[] = []; private goal = ''; private rest = 1; private last = '';
  private held: { id: string; from: number; moved: boolean } | null = null;
  constructor(private scene: Scene, private plan: Plan, private o: { mama: boolean; sister: boolean; save(): void; sound(k: Sound): void; music(): void; changed(): void }) {
    const rows = Array.from({ length: GH }, (_, y) => (y === GH - 1 ? '..@....' : '.......')).join('\n');
    const l = read({ name: 'Mondgarten', map: rows, sun: 'w', par: 0 });
    if (o.sister) l.start = { ...l.start, pal: START - 1 };
    scene.load(l, l.start, 9, 77); scene.home = true;
    for (const id of Object.keys(plan)) if (!itemOf(id) || plan[id]! < 0 || plan[id]! >= GW * GH) delete plan[id];
    for (const [id, c] of Object.entries(plan)) this.stand(id, c!);
    if (o.mama) scene.mama = { x: XY(MAMA_AT)[0], y: XY(MAMA_AT)[1], clip: 'idle' };
    // Whatever stands where the calf begins would trap it, so it starts on a free cell.
    const free = plan && Object.values(plan).includes(START) ? spot(this.taken(false)) : START; if (free >= 0 && free !== START) scene.show({ ...l.start, hero: free, ...(o.sister && { pal: free }) });
  }
  private get here() { return this.scene.state.hero; }
  private taken(calf = true) { return [...Object.values(this.plan) as number[], ...(this.o.mama ? [MAMA_AT] : []), ...(calf ? [this.here] : [])]; }
  private solid() { return new Set([...Object.entries(this.plan).filter(([id]) => itemOf(id)!.high > 0 || id === 'teich').map(([, c]) => c!), ...(this.o.mama ? [MAMA_AT] : [])]); }
  private stand(id: string, c: number) { const [x, y] = XY(c); this.scene.props.push({ id, x, y, high: itemOf(id)!.high, lift: 0, age: 0 }); }

  /** From the shelf: puts a piece on the island or back. */
  toggle(id: string) {
    if (this.plan[id] !== undefined) { this.remove(id); this.o.sound('back'); }
    else { const c = spot(this.taken()); if (c < 0) return; this.plan[id] = c; this.stand(id, c); this.scene.dust(...XY(c)); this.o.sound('place'); this.goal = id; this.route = []; this.rest = 0.6; this.wake(); this.o.save(); }
    this.o.changed();
  }
  private remove(id: string) { delete this.plan[id]; this.scene.props = this.scene.props.filter((p) => p.id !== id); if (id === 'bett') this.wake(); this.o.save(); }
  private wake() { this.scene.perch = 0; this.scene.mood('idle'); }

  private at(x: number, y: number) { return x < 0 || y < 0 || x >= GW || y >= GH ? -1 : Math.floor(y) * GW + Math.floor(x); }
  down(x: number, y: number) { const c = this.at(x, y), up = this.at(x, y + 1), of = (q: number) => (q < 0 ? undefined : Object.keys(this.plan).find((k) => this.plan[k] === q)); const id = of(c) ?? (c !== this.here && up >= 0 && itemOf(of(up) ?? '')?.high ? of(up) : undefined); if (id) this.held = { id, from: this.plan[id]!, moved: false }; }
  /** Moves what is held; the piece hovers above the finger so it stays visible. */
  move(x: number, y: number) {
    const h = this.held, p = h && this.scene.props.find((q) => q.id === h.id); if (!h || !p) return;
    const [fx, fy] = XY(h.from); if (!h.moved && Math.hypot(x - fx, y - fy) < 0.7) return;
    if (!h.moved) { h.moved = true; this.o.sound('lift'); if (h.id === 'bett') this.wake(); } p.x = x; p.y = y; p.lift = 12;
  }
  up(x: number, y: number) {
    const h = this.held; this.held = null; if (!h) return false;
    if (!h.moved) return false;
    const p = this.scene.props.find((q) => q.id === h.id)!, c = this.at(x, y); p.lift = 0;
    if (x < -0.6 || y < -1 || x > GW + 0.6 || y > GH + 0.4) { this.remove(h.id); this.o.sound('back'); this.o.changed(); return true; }
    const others = this.taken().filter((q) => q !== h.from || q === this.here), to = c >= 0 && !others.includes(c) ? c : h.from; [p.x, p.y] = XY(to); p.age = 0.12;
    this.plan[h.id] = to; this.scene.dust(p.x, p.y); this.o.sound('place'); this.route = []; this.goal = ''; this.o.save(); return true;
  }
  tap(x: number, y: number) {
    const c = this.at(x, y); if (c < 0) return;
    const above = y - Math.floor(y) > 0.35 ? -1 : c - GW;
    if (c === this.here || c + GW === this.here && above !== -1) { this.wake(); this.scene.mood('joy'); this.scene.love(...XY(this.here)); this.o.sound('love'); this.rest = 1.6; this.route = []; return; }
    if (this.o.sister && (c === this.scene.state.pal || c + GW === this.scene.state.pal)) { this.scene.palMood('joy'); this.scene.love(...XY(this.scene.state.pal!)); this.o.sound('love'); return; }
    if (this.o.mama && (c === MAMA_AT || c + GW === MAMA_AT)) { this.greet(); return; }
    const id = Object.keys(this.plan).find((k) => this.plan[k] === c) ?? Object.keys(this.plan).find((k) => this.plan[k] === c + GW && itemOf(k)!.high > 0);
    if (id === 'musik') this.o.music();
    this.wake(); this.goal = id ?? ''; this.rest = 0; this.route = id ? [] : way(this.here, c, this.solid()) ?? []; this.o.sound('tap');
    if (!id && !this.route.length) this.rest = 1; else if (id) this.head(id);
  }
  private greet() { const m = this.scene.mama!; m.clip = 'joy'; this.scene.love(m.x, m.y - 0.6, 9); this.o.sound('love'); this.mamaRest = 1.8; }
  private mamaRest = 6;

  /** Walks to a piece of furniture. The bed is climbed, everything else is visited from beside. */
  private head(id: string) {
    const solid = this.solid(), c = id === 'mama' ? MAMA_AT : this.plan[id]!, ends = id === 'bett' ? [c] : beside(c).filter((q) => !solid.has(q));
    const ways = ends.map((e) => way(this.here, e, solid)).filter((w): w is number[] => !!w).sort((a, b) => a.length - b.length);
    this.goal = ways.length ? id : ''; this.route = ways[0] ?? []; if (!ways.length) this.rest = 1.5;
  }
  update(dt: number) {
    const s = this.scene;
    if (s.mama && (this.mamaRest -= dt) < 0) { s.mama.clip = s.mama.clip === 'idle' && Math.random() < 0.3 ? 'sleep' : 'idle'; this.mamaRest = 5 + Math.random() * 6; }
    if (s.strolling || (this.rest -= dt) > 0) return;
    if (this.route.length) { s.perch = 0; const c = this.route.shift()!; if (this.solid().has(c)) { this.route = []; return; } s.stroll(c); this.rest = 0; return; }
    if (this.goal) {
      const id = this.goal, c = id === 'mama' ? MAMA_AT : this.plan[id]; this.goal = '';
      if (c === undefined) return;
      if (id !== 'bett' && !beside(c).includes(this.here)) { this.head(id); return; }
      if (id === 'bett' && c !== this.here) { this.head(id); return; }
      const d = c - this.here, dir = d === 1 ? 1 : d === -1 ? 3 : d > 0 ? 2 : 0, use = id === 'mama' ? 'joy' : itemOf(id)!.use; this.last = id;
      if (use === 'sleep') { s.perch = 7; s.mood('sleep'); this.rest = 9; }
      else if (use === 'joy') { s.mood('joy'); s.love(...XY(this.here), 4); this.rest = 2; if (id === 'mama') this.greet(); }
      else { s.mood('idle', dir); this.rest = 2.6; }
      return;
    }
    s.perch = 0; s.mood('idle');
    const all = [...Object.keys(this.plan), ...(this.o.mama ? ['mama'] : [])].filter((i) => i !== this.last);
    if (all.length && Math.random() < 0.7) this.head(all[Math.floor(Math.random() * all.length)]);
    else { const to = Math.floor(Math.random() * GW * GH); if (!this.solid().has(to)) this.route = way(this.here, to, this.solid())?.slice(0, 4) ?? []; this.rest = 0.8 + Math.random() * 1.5; }
  }
}
