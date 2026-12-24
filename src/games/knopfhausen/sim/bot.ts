import { BAU, BAU_IDS, GOODS, NEEDS, TIERS, bau, isWay, type BauId, type Good, type Need, type NodeKind } from './data';
import { feed, festBlocked, festCost, startFest, touch } from './besuch';
import { T } from './maps';
import { World } from './world';

/** Plays a village the way a relaxed person would: one thing at a time, near what is already there. */
export class Bot {
  log: string[] = [];
  constructor(readonly w: World, private o: { every?: number } = {}) {}
  private wait = 0;

  step(dt: number) { this.w.step(dt); this.w.events = []; if ((this.wait -= dt) <= 0) { this.wait = this.o.every ?? 4; this.think(); } }

  /** Best free spot: close to the middle of things, or to the plants a hut needs. */
  spot(k: BauId): [number, number] | null {
    const { w } = this, b = bau(k), stores = w.s.houses.filter((h) => h.k === 'lager' || h.k === 'stiefel'), boot = w.boot, comp = w.comp[boot.y * w.size + boot.x]; let best: [number, number] | null = null, q = -Infinity;
    for (let y = 1; y < w.size - b.h; y++) for (let x = 1; x < w.size - b.w; x++) {
      if (w.comp[y * w.size + x] !== comp || w.blocked(k, x, y)) continue;
      const cx = x + b.w / 2, cy = y + b.h / 2, d = Math.min(...stores.map((h) => Math.hypot(h.x + 1 - cx, h.y + 1 - cy)));
      let v = -d; let lost = 0;
      for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) if (w.nodes.has((y + j) * w.size + x + i)) lost++;
      v -= lost * 2.5;
      // Leave room for paws between the houses.
      for (let j = -1; j <= b.h; j++) for (let i = -1; i <= b.w; i++) if (w.inside(x + i, y + j) && w.occ[(y + j) * w.size + x + i]) v -= 0.35;
      if (b.node) { const near = w.nodesNear(b.node, cx, cy, b.radius!); if (near.length < (b.node === 'fels' ? 2 : 4)) continue; v += Math.min(8, near.length) * 1.1; for (const h of w.s.houses) if (BAU[h.k].kind === 'sammeln' && bau(h.k).node === b.node && Math.hypot(h.x - x, h.y - y) < 6) v -= 12; }
      if (b.kind === 'feld') v += w.soilOf(x, y) * 14;
      if (k === 'lager') v = this.need(cx, cy);
      if (v > q) { q = v; best = [x, y]; }
    }
    return best;
  }
  private need(x: number, y: number) { let v = 0; for (const h of this.w.s.houses) { const d = Math.hypot(h.x - x, h.y - y); if (h.k === 'lager' || h.k === 'stiefel') v -= Math.max(0, 12 - d) * 3; else v += Math.max(0, 6 - d) * (BAU[h.k].kind === 'schmuck' ? 0 : 1); } return v; }

  private sites() { return this.w.s.houses.filter((h) => !h.ok).length; }
  build(k: BauId): boolean {
    const short0 = this.w.chapter.goals.some((g) => g.sign === bau(k).makes || g.plan === k);
    const { w } = this; if (!w.allow.includes(k) || this.sites() >= 2 + Math.floor(w.pop / 25) || w.s.knopf < (bau(k).knopf ?? 0) || w.s.houses.some((h) => !h.ok && h.k === k)) return false;
    // More workshops than paws help nobody.
    if (bau(k).jobs && w.s.houses.filter((h) => h.lack === 'niemand' || (!h.ok && bau(h.k).jobs)).length > (short0 ? 3 : 1)) return false;
    // Nobody starts what the stock cannot carry at all.
    for (const g in bau(k).cost) if (w.stock(g as Good) < Math.min(20, bau(k).cost[g as Good]! * 0.6)) return false;
    let p = this.spot(k); if (!p && w.scene.dark) return this.lamp(bau(k).node ?? null);
    if (!p && this.bridge(k)) p = this.spot(k);
    if (!p) return false;
    const h = w.place(k, ...p); if (h) { this.begun.set(k, w.s.t); this.log.push(`${this.clock()} ${k}`); }; return !!h;
  }
  clock() { const t = Math.floor(this.w.s.t); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; }
  private lamp(node: NodeKind | null) {
    const { w } = this; let best: [number, number] | null = null, q = -Infinity;
    for (let y = 1; y < w.size - 1; y++) for (let x = 1; x < w.size - 1; x++) { if (w.blocked('laterne', x, y)) continue; let v = 0; for (const h of w.s.houses) if (h.k === 'laterne' || h.k === 'stiefel') v = Math.min(v, Math.hypot(h.x - x, h.y - y) - 5); if (node) v += w.nodesNear(node, x, y, 6).length * 2; v -= Math.hypot(x - w.boot.x, y - w.boot.y) * 0.1; if (v > q) { q = v; best = [x, y]; } }
    if (!best || w.s.houses.some((h) => !h.ok && h.k === 'laterne')) return false; return !!w.place('laterne', ...best);
  }
  /** Builds a jetty to the nearest shore that is still cut off. */
  private bridge(k: BauId): boolean {
    const { w } = this; if (!w.allow.includes('steg')) return false;
    const { size } = w, home = w.comp[w.boot.y * size + w.boot.x], g = w.land.ground, from = new Int32Array(size * size).fill(-2), todo: number[] = [], b = bau(k), goals = new Set<number>();
    for (let y = 1; y < size - b.h; y++) for (let x = 1; x < size - b.w; x++) { const t = y * size + x; if (w.comp[t] !== home && w.comp[t] >= 0 && !w.blocked(k, x, y) && (!b.node || w.nodesNear(b.node, x + 1, y + 1, 5.5).length >= 4)) goals.add(w.comp[t]); }
    for (let t = 0; t < size * size; t++) if (w.comp[t] === home) { from[t] = -1; todo.push(t); }
    for (let i = 0; i < todo.length; i++) {
      const t = todo[i], x = t % size, y = Math.floor(t / size);
      if (goals.has(w.comp[t])) { const way: number[] = []; for (let j = from[t]; j >= 0 && from[j] !== -1; j = from[j]) way.push(j); if (way.length > w.stock('bretter')) return false; for (const j of way) w.paint('steg', j % size, Math.floor(j / size)); this.log.push(`${this.clock()} Steg ${way.length}`); return true; }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, c = y + dy, n = c * size + a; if (!w.inside(a, c) || from[n] !== -2 || (g[n] !== T.Wasser && !goals.has(w.comp[n]))) continue; from[n] = t; todo.push(n); }
    }
    return false;
  }

  think() {
    const { w } = this, s = w.s, n = w.pop, have = (k: BauId) => s.houses.filter((h) => h.k === k).length, can = (k: BauId) => w.allow.includes(k), want = (k: BauId, m: number) => can(k) && have(k) < m && this.build(k);
    for (const [t, d] of w.nodes) if (d.k === 'fund' && w.comp[t] === w.comp[w.boot.y * w.size + w.boot.x]) { w.collect(t); break; }
    if (s.crow.here) s.crow.deals.forEach((d, i) => { if (d.give !== 'knopf' ? w.stock(d.give) - d.giveN > 12 : s.knopf - d.giveN > 80 && w.stock(d.get as Good) < 8) w.deal(i); });
    if (s.wish?.give && w.stock(s.wish.give) > s.wish.n + 8) w.giveWish();
    for (const h of s.houses) if (h.k === 'haus' && w.homes(h.tier + 1) <= w.count('haus') * 0.85 && !s.houses.some((o) => o.works?.up) && !w.missing(TIERS[h.tier + 1]?.up ?? {}).length && w.upgrade(h)) { this.log.push(`${this.clock()} Ausbau ${h.tier + 1}`); break; }
    const big = s.guest; if (big) { if (big.k === 'igel') { if (big.want && w.stock(big.want.g) > big.want.n + 3) feed(w); } else for (let i = 0; i < 3; i++) touch(w); }
    const fire = s.houses.find((h) => h.k === 'feuer' && h.ok); if (fire && !festBlocked(w, fire) && w.stock('beeren') + w.stock('fisch') + w.stock('brot') > festCost(w) * 1.7) startFest(w, fire);
    const pot = s.houses.find((h) => h.k === 'gaertner'); if (pot) pot.plant = 'busch';

    const food = w.stock('beeren') + w.stock('fisch'), per = (x: number) => Math.ceil(n / x);
    if (want('beerler', 1) || want('brunnen', 1) || want('zweigler', 1)) return;
    if (w.scene.dark && want('laterne', 4)) return;
    for (const g of w.chapter.goals) {
      if (g.read(w) >= g.n || !g.plan || g.plan === 'haus' || (g.plan === 'feuer' && have('feuer'))) continue;
      if (isWay(g.plan)) { for (let y = 1; y < w.size - 1; y++) for (let x = 1; x < w.size - 1; x++) if (g.read(w) < g.n && Math.hypot(x - w.boot.x, y - w.boot.y) < 14) w.paint(g.plan, x, y); continue; }
      if (s.houses.some((h) => h.k === g.plan && !h.ok)) continue;
      const b = bau(g.plan); if (b.kind === 'wunder' ? !w.missing(b.cost).some((x) => w.stock(x) < b.cost[x]! * 0.6) && this.build(g.plan) : this.build(g.plan)) return;
    }
    if (food < n * 0.7 && this.old('beerler', 70) && (want('beerler', per(12)) || want('angler', per(14)))) return;
    if (w.stock('tau') < n * 0.4 && this.old('brunnen', 60) && want('brunnen', per(8))) return;
    if (w.stock('zweige') < 20 && this.old('zweigler', 60) && want('zweigler', per(11))) return;
    if (w.beds - n < 3 && food > 5 && w.count('haus') < 34 && this.build('haus')) return;
    if (want('spitzer', 1) || (n > 14 && want('kiesler', 1)) || want('lager', Math.floor(n / 13)) || (w.stock('bretter') < 6 && this.old('spitzer', 90) && want('spitzer', per(25)))) return;
    // Whatever a workshop or a home waits for gets one more maker.
    const short = new Set<string>(s.houses.map((h) => h.lack)); for (const h of s.houses) for (const k in h.mood) if (h.mood[k as Need]! < 0.4) { const q = NEEDS[k as Need] as { goods?: readonly Good[]; at?: BauId }; if (q.goods) short.add(q.goods[q.goods.length - 1]); else if (this.old(q.at!, 90) && want(q.at!, per(20))) return; }
    for (const g of w.chapter.goals) if (g.read(w) < g.n && g.sign in GOODS) short.add(g.sign);
    // A wonder is saved up for, so nothing pretty in the meantime.
    let saving = false; for (const g of w.chapter.goals) if (g.plan && !isWay(g.plan) && bau(g.plan).kind === 'wunder' && !have(g.plan)) { saving = true; for (const x of w.missing(bau(g.plan).cost)) short.add(x); }
    if (n > 9) for (const k of BAU_IDS) { const m = bau(k).makes; if (m && !['beeren', 'tau', 'zweige', 'bretter'].includes(m) && short.has(m) && this.old(k, 100) && want(k, 1 + Math.floor(n / 14))) return; }
    const chain: [number, BauId[]][] = [[10, ['hafer', 'muehle', 'toaster', 'spieluhr']], [16, ['feuer']], [18, ['puster', 'spule', 'strick', 'post']], [24, ['minze', 'teestube', 'badetasse', 'gaertner']], [30, ['hummeln', 'glas', 'kerzler', 'papierer', 'tinte', 'buecherei']]];
    for (const [m, list] of chain) if (n > m) for (const k of list) if (want(k, 1)) return;
    if (s.houses.some((h) => h.lack === 'leer') && this.old('gaertner', 120) && want('gaertner', 3)) return;
    if (s.knopf > 60 && n > 12 && !saving) for (const k of ['blumen', 'domino', 'laterne', 'zwerg', 'kreisel', 'murmeln'] as const) if (want(k, k === 'murmeln' ? 1 : per(9))) return;
  }
  /** At least `t` seconds since the last one of these was started. */
  private old(k: BauId, t: number) { return this.w.s.t - (this.begun.get(k) ?? -1e9) > t; }
  private begun = new Map<BauId, number>();
}
/** Runs until the story is over or `minutes` have passed. */
export function play(w: World, minutes: number, onMinute?: (m: number, b: Bot) => void) { const b = new Bot(w); for (let m = 0; m < minutes && !w.s.won; m++) { for (let i = 0; i < 60; i++) b.step(1); onMinute?.(m + 1, b); } return b; }
