import { THREE } from '@sprites';
import { TAU, damp, ease, hash2 } from '@kit/math';
import { H, W, type Item, type Level } from '../sim/kinds';
import { R, type Machine } from '../sim/machine';
import { NOTCH } from '../sim/trig';
import * as M from '../models/things';
import type { Dress } from '../models/dress';
import { curled, sitting, trinket } from '../models/purzel';
import { Fx } from './fx';
import { SHEAR, Stage, WALL, fuse, type Look } from './stage';
import { WORLDS, paintWall } from './worlds';

type O = THREE.Object3D;
/** One piece on screen. `move` gets the machine once it runs. */
export interface Toy { item: Item; root: O; look: Look; pop: number; move?(t: number, m: Machine | null, n: number, dt: number): void; act: number }
const sway = (t: number, n: number) => Math.sin(t * 2.4 + n * 1.7);

export class Scene {
  readonly stage: Stage; readonly fx: Fx;
  toys: Toy[] = []; ghost: Toy | null = null;
  /** Last run, as x and y in turns. */
  trail: number[] = []; /** Where he will fly first. */ peek: number[] = []; time = 0; level: Level | null = null;
  world = -1; hog!: { ball: O; up: ReturnType<typeof sitting>; root: O }; dress: Dress | null = null; mood: 'wait' | 'happy' | 'sad' | 'sleep' = 'wait';
  grid = 0; target: { x: number; y: number } | null = null;
  private stock = new Map<string, O>(); private set = new THREE.Group(); private box = new THREE.Group(); private start: O | null = null; private nest!: { root: O; heap: O }; private berries: { o: O; got: number }[] = []; private stuck: O[] = [];
  private area = { x: 0, y: 0, w: 100, h: 100 }; private painted = ''; private base = 0; private scroll = 0; private goal: number | null = null; private fling = 0; private calm = 0; private squash = 0; private trinketAt: O | null = null; private landed = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.stage = new Stage(canvas); this.fx = new Fx(this.stage); this.stage.scene.add(this.box, this.set);
    const { kit } = this.stage, up = sitting(kit), ball = kit.group([0, 0, 0], fuse(curled(kit))); for (const c of [...up.body.children]) if (c !== up.head && !up.arms.includes(c as THREE.Group)) { const f = fuse(c); f.position.copy(c.position); f.quaternion.copy(c.quaternion); f.scale.copy(c.scale); }
    this.hog = { ball, up, root: kit.group([0, 0, 0], ball, up.root) }; this.casts(this.hog.root); this.set.add(this.hog.root);
    this.nest = M.nest(kit); this.nest.heap = this.swap(this.nest.root, this.nest.heap); this.casts(this.nest.root); this.set.add(this.nest.root); this.set.visible = false;
  }
  private casts(o: O) { o.traverse((c) => { c.layers.enable(1); c.frustumCulled = false; }); return o; }
  private swap(parent: O, o: O) { const f = fuse(o); f.position.copy(o.position); parent.remove(o); parent.add(f); return f; }
  /** Still models are built once and shared. */
  private still(key: string, make: () => O): O { let o = this.stock.get(key); if (!o) { o = fuse(make()); this.stock.set(key, o); } return o.clone(); }

  toy(item: Item): Toy {
    const { kit } = this.stage, root = new THREE.Group(), t: Toy = { item, root, look: 'plain', pop: 1, act: 0 }, a = (item.a ?? 0) * NOTCH, w = item.w ?? 2, h = item.h ?? (item.k === 'mauer' ? 0.5 : 3);
    const body = (m: Machine | null, n: number, o: O) => { const b = m?.bodies[n]; if (b) { o.position.set(b.x - item.x, b.y - item.y, 0); o.rotation.z = b.a - root.rotation.z; } else { o.position.set(0, 0, 0); o.rotation.z = 0; } };
    root.position.set(item.x, item.y, 0);
    switch (item.k) {
      case 'mauer': root.add(this.still(`mauer${w}x${h}w${this.world}`, () => M.beam(kit, w, h, this.world))); root.rotation.z = a; break;
      case 'brett': root.add(this.still('brett', () => M.plank(kit, 3))); root.rotation.z = a; break;
      case 'leiste': root.add(this.still('leiste', () => M.plank(kit, 1.8))); root.rotation.z = a; break;
      case 'eis': case 'honig': root.add(this.still(item.k, () => M.plank(kit, 3, item.k as 'eis'))); root.rotation.z = a; break;
      case 'pilz': { const foot = this.still('pilzfuss', () => { const m = M.mushroom(kit); m.root.remove(m.head); return m.root; }), head = this.still('pilzhut', () => { const m = M.mushroom(kit).head; m.position.set(0, 0, 0); return m; }); root.add(foot, head); root.rotation.z = a; t.move = (now, _m, _n, dt) => { t.act = Math.max(0, t.act - dt * 2.6); const s = 1 + Math.sin(t.act * 20) * t.act * 0.45 + sway(now, item.x) * 0.02; head.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s)); head.position.y = -0.14; }; break; }
      case 'kiste': { const c = this.still('kiste', () => M.crate(kit)); root.add(c); t.move = (_t, m, n) => body(m, n, c); break; }
      case 'nuss': { const c = this.still('nuss', () => M.walnut(kit)); root.add(c); t.move = (_t, m, n) => body(m, n, c); break; }
      case 'wippe': { const board = this.still('wippe', () => M.seesaw(kit).board), post = this.still('wippenfuss', () => M.seesaw(kit).post); root.add(post, board); t.move = (_t, m, n) => { board.rotation.z = m?.bodies[n]?.a ?? (item.a ? -0.4 : 0.4); }; break; }
      case 'kekse': { const c = [-0.8, 0, 0.8].map((x) => { const o = this.still('keks', () => M.biscuit(kit)); o.position.set(x, 0.25, 0); root.add(o); return o; }); t.move = (_t, m, n) => { const b = m?.p.bodies.filter((q) => q.item === n); c.forEach((o, i) => { if (b?.[i]) { o.position.set(b[i].x - item.x, b[i].y - item.y, 0); o.rotation.z = b[i].a; } else { o.position.set((i - 1) * 0.8, 0.25, 0); o.rotation.z = 0; } }); }; break; }
      case 'raupe': { const c = M.caterpillar(kit), rings = c.rings.map((r) => this.swap(c.root, r)), head = this.swap(c.root, c.head); root.add(c.root); c.root.scale.x = item.a ? -1 : 1; t.move = (now, m) => { const v = m && m.mode !== 'sit' ? 12 : 3; rings.forEach((r, i) => { r.position.y = Math.sin(now * v - i * 1.1) * 0.05; }); head.position.y = 0.02 + Math.sin(now * v - 6.6) * 0.04; c.root.scale.x = item.a ? -1 : 1; }; break; }
      case 'frosch': { const f = M.frog(kit), all = this.still('frosch', () => f.root); root.add(all); root.rotation.z = a; t.move = (now, m, n, dt) => { t.act = Math.max(0, t.act - dt * 2.4); const full = m?.holder === n, s = full ? 1.18 + Math.sin(now * 26) * 0.05 : 1 + sway(now, item.x) * 0.025 + Math.sin(t.act * 16) * t.act * 0.3; all.scale.set(full ? 1.22 : 2 - s, s, full ? 1.2 : 1); }; break; }
      case 'blase': { const b = this.still('blase', () => M.bubble(kit)); root.add(b); t.move = (now, m, n) => { const inside = m?.mode === 'bubble' && [...m.gone].filter((g) => m.items[g].k === 'blase').pop() === n; b.visible = !m?.gone.has(n) || inside; if (inside) b.position.set(m!.hog.x - item.x, m!.hog.y - item.y, 0.6); else b.position.set(0, sway(now, item.x) * 0.05, 0); const s = (inside ? 1.75 : 1) * (1 + Math.sin(now * 5) * 0.03); b.scale.set(s, (inside ? 3.5 : 2) - s, 1); }; break; }
      case 'puste': { const p = M.puffer(kit), b = this.swap(p.root, p.body), tail = p.tail, side = p.side; root.add(p.root); root.rotation.z = a; p.root.scale.y = Math.abs(item.a ?? 0) > 6 ? -1 : 1; this.swapInner(tail); this.swapInner(side); t.move = (now, m) => { const s = 1 + Math.sin(now * 9) * (m && m.mode !== 'sit' ? 0.05 : 0.025); b.scale.set(2 - s, s, s); tail.rotation.y = Math.sin(now * 8) * 0.5; side.rotation.x = Math.sin(now * 10) * 0.4; if (m ? m.mode !== 'sit' : Math.floor(now * 3 + item.x) % 3 === 0) this.fx.wind(item, now); }; break; }
      case 'loch': { const l = M.molehill(kit), hill = this.still('huegel', () => { l.root.remove(l.mole); return l.root; }), mole = this.still('maulwurf', () => l.mole); root.add(hill, mole); root.rotation.z = a; t.move = (now, m, n, dt) => { const busy = m && (m.holder >= 0 && m.mode === 'hole'); t.act = damp(t.act, busy ? 0 : m && m.mode !== 'sit' ? 0.15 : Math.max(0, Math.sin(now * 0.9 + item.x * 2)) , 7, dt); mole.position.set(0, -0.55 + t.act * 0.62, -0.08); mole.visible = t.act > 0.08; void n; }; break; }
      case 'knopf': { const b = M.button(kit, item.g ?? 0), cap = this.swap(b.root, b.cap); this.swapRest(b.root, cap); root.add(b.root); root.rotation.z = a; t.move = (_t, m) => { cap.position.y = m && m.pressed & (1 << (item.g ?? 0)) ? -0.02 : 0.08; }; break; }
      case 'tor': { const g = this.still(`tor${h}g${item.g ?? 0}`, () => M.gate(kit, h, item.g ?? 0)); root.add(g); root.rotation.z = a; t.move = (_t, m) => { const o = m?.open[item.g ?? 0] ?? 0, e = ease.inOut(o); g.position.y = (h / 2) * e; g.scale.set(1, 1 - e * 0.88, 1); }; break; }
      case 'rad': { const r = this.still('rad', () => M.wheel(kit).wheel), post = this.still('radfuss', () => M.wheel(kit).post); root.add(post, r); t.move = (now, m, n) => { r.rotation.z = m && m.mode !== 'sit' ? m.bodies[n]!.a : (item.a ? 1 : -1) * Math.sin(now * 1.2) * 0.12; }; break; }
      case 'kuckuck': { const house = this.still('uhr', () => M.cuckoo(kit).house), bird = this.still('vogel', () => M.cuckoo(kit).bird), hand = this.still('pendel', () => M.cuckoo(kit).swing); root.add(house, bird, hand); const to = item.a ? -1 : 1; bird.scale.x = to; t.move = (now, _m, _n, dt) => { t.act = Math.max(0, t.act - dt * 1.7); const out = Math.sin(Math.min(1, t.act * 1.6) * Math.PI / 2); bird.position.set(to * (0.12 + out * 0.95 + (t.act ? 0 : Math.max(0, Math.sin(now * 0.8 + item.x)) * 0.14)), 0.08, 0); hand.rotation.z = Math.sin(now * 3) * 0.35; }; break; }
      case 'pfuetze': { const p = this.still(`pfuetze${w}`, () => M.puddle(kit, w)); root.add(p); t.move = (now) => { p.position.y = Math.sin(now * 1.5) * 0.02; }; break; }
      case 'haenger': { const c = this.still('kiste', () => M.crate(kit)); root.add(c, this.still('haken', () => M.hook(kit))); t.move = (now, m, n) => { const b = m?.bodies[n]; if (b) { c.position.set(b.x - item.x, b.y - item.y, 0); c.rotation.z = b.a; } else { c.rotation.z = Math.sin(now * 1.3 + item.x) * 0.03; c.position.set(Math.sin(now * 1.3 + item.x) * 0.06, -h - 0.5, 0); } }; break; }
      case 'schwebe': { const c = this.still('kiste', () => M.crate(kit)), b = this.still('ballon', () => M.balloon(kit)); root.add(c, b); t.move = (now, m, n) => { body(m, n, c); b.visible = !m?.gone.has(n); b.position.set(Math.sin(now * 1.7 + item.x) * 0.07, 1.5 + Math.sin(now * 2.1) * 0.04, 0); }; break; }
    }
    this.casts(root); return t;
  }
  private swapInner(o: O) { const f = fuse(o); o.clear(); f.position.set(0, 0, 0); o.add(f); }
  private swapRest(root: O, keep: O) { root.remove(keep); const f = fuse(root); root.clear(); root.add(f, keep); }

  /** Sets up a puzzle. */
  load(level: Level, world: number) {
    if (this.level !== level && (this.level?.h !== level.h || !level.h)) { this.scroll = 0; this.goal = null; this.fling = 0; }
    this.level = level; this.set.visible = true; this.clear();
    if (world !== this.world) { this.world = world; this.painted = ''; this.floor(); }
    const { kit } = this.stage; this.start = this.still(`start${level.start.dir}`, () => M.ledge(kit, level.start.dir)); this.start.position.set(level.start.x, level.start.y, 0); this.set.add(this.casts(this.start));
    this.nest.root.position.set(level.nest.x, level.nest.y, 0); this.toys = level.items.map((i) => this.toy(i)); for (const t of this.toys) this.set.add(t.root);
    this.berries = level.berries.map(([x, y]) => { const o = this.casts(this.still('beere', () => M.berry(kit))); o.position.set(x, y, 0); this.set.add(o); return { o, got: 0 }; }); this.reset(); this.paint();
  }
  private clear() { for (const t of this.toys) this.set.remove(t.root); for (const b of this.berries) this.set.remove(b.o); if (this.start) this.set.remove(this.start); if (this.ghost) this.set.remove(this.ghost.root); this.ghost = null; this.toys = []; this.trail = []; this.peek = []; }
  /** Everything back to where it hung before the run. */
  reset() { this.fx.clear(); this.mood = 'wait'; this.landed = 0; for (const s of this.stuck) s.parent?.remove(s); this.stuck = []; for (const b of this.berries) { b.got = 0; b.o.visible = true; b.o.scale.setScalar(1); } }
  add(i: Item) { const t = this.toy(i); t.pop = 0; this.toys.push(t); this.set.add(t.root); return t; }
  remove(t: Toy) { this.set.remove(t.root); this.toys = this.toys.filter((q) => q !== t); }
  /** Moves or turns a piece; pieces are cheap, so it is simply made again. */
  change(t: Toy, i: Item) { if (i.a === t.item.a && i.k === t.item.k) { t.item.x = i.x; t.item.y = i.y; t.root.position.set(i.x, i.y, 0); return; } const n = this.toy(i); t.item = i; this.set.remove(t.root); t.root = n.root; t.move = n.move; this.set.add(t.root); if (t.look !== 'plain') this.paintToy(t, t.look); }
  paintToy(t: Toy, look: Look) { t.look = look; this.stage.look(t.root, look); }
  hint(i: Item | null) { if (this.ghost) this.set.remove(this.ghost.root); this.ghost = i && this.toy(i); if (this.ghost) { this.stage.look(this.ghost.root, 'ghost'); this.ghost.root.traverse((c) => c.layers.disable(1)); this.set.add(this.ghost.root); } }
  wear(id: Dress | null) { if (this.dress === id && this.trinketAt) return; this.dress = id; this.trinketAt?.parent?.remove(this.trinketAt); this.trinketAt = null; if (!id) return; const t = this.casts(fuse(trinket(this.stage.kit, id))); t.scale.setScalar(1.15); this.trinketAt = t; }

  private floor() {
    const { kit } = this.stage, w = WORLDS[this.world]; this.box.clear();
    const top = kit.mat(w.floor, { glow: -1 }), rim = kit.mat(w.floor), earth = kit.mat(w.earth), dark = kit.mat(w.earth.replace(/../g, (s) => s)), post = kit.mat(w.post);
    const ground = kit.box(70, 14, 3 - (WALL + 1.5), earth, [6, -7.02, 0.03]), lawn = kit.box(70, 0.3, 3 - (WALL + 1.5), top, [6, -0.15, 0.05]); this.box.add(fuse(kit.group([0, 0, 0], ground)), fuse(kit.group([0, 0, 0], lawn)));
    const bits = kit.group(); for (let x = -28; x < 40; x += 0.42) bits.add(kit.ball(0.17, rim, [x, -0.28, 1.5], [1.4, 0.8 + (Math.abs(x * 7.3) % 1) * 0.9, 0.5])); for (let i = 0; i < 60; i++) bits.add(kit.ball(0.12 + (i % 4) * 0.05, dark, [((i * 7.7) % 50) - 19, -1 - ((i * 2.3) % 6), 1.52], [1.5, 1, 0.3])); this.box.add(fuse(bits));
    for (const s of [-1, 1]) { const p = fuse(kit.group([0, 0, 0], kit.box(0.42, 44, 2.1, post, [0, 0, 0]))); p.position.set(s < 0 ? -0.21 : W + 0.21, 21.5, -0.35); this.box.add(p); }
    this.casts(this.box); this.box.children.slice(0, 3).forEach((c) => c.layers.disable(1));
  }

  /** Fits the box into a part of the screen, given in canvas pixels. */
  fit(width: number, height: number, area: { x: number; y: number; w: number; h: number }) {
    this.stage.size(width, height); this.area = area; const lift = 0.5, u = Math.min(area.w / (W + 0.5), area.h / (H + 0.9)), v = this.stage.view; v.u = u;
    v.x = W / 2 - (area.x + area.w / 2) / u; this.base = -lift - (height - area.y - area.h) / u; this.paint(); this.pan(0);
  }
  get top() { return this.level?.h ?? H; }
  /** Which part of a giant is on screen, as the lowest and the highest height. */
  get seen(): [number, number] { return [this.scroll, this.scroll + H]; }
  /** Moves the view up by so many units; giants only. */
  pan(by: number) { const v = this.stage.view; this.scroll = Math.max(0, Math.min(this.top - H, this.scroll + by)); const px = Math.round(this.scroll * v.u); v.y = this.base + px / v.u; this.stage.slide(px); }
  /** Glides to a height, after a moment of waiting. */
  glide(y: number, wait = 0) { this.goal = y - H / 2; this.calm = -wait; this.fling = 0; }
  /** A finger moves the wall; `speed` lets it run on. */
  shove(by: number, speed = 0) { this.goal = null; this.pan(by); this.fling = speed; }
  private follow(dt: number, m: Machine | null) {
    if (this.top === H) return;
    if (m && m.mode !== 'sit') { this.goal = null; this.fling = 0; const h = m.hog, y = m.mode === 'home' ? this.level!.nest.y : h.y + (m.over ? 0 : Math.max(-5, Math.min(2, h.vy * 0.22))); this.pan((y - H / 2 - this.scroll) * (1 - Math.exp(-6 * dt))); return; }
    if (this.goal !== null) { if ((this.calm += dt) < 0) return; const to = Math.max(0, Math.min(this.top - H, this.goal)), d = to - this.scroll; this.pan(Math.sign(d) * Math.min(Math.abs(d), Math.max(0.6, Math.min(15, Math.abs(d) * 3.4)) * dt * Math.min(1, 0.15 + this.calm * 2))); if (Math.abs(d) < 0.03) this.goal = null; return; }
    if (Math.abs(this.fling) > 0.3) { this.pan(this.fling * dt); this.fling *= Math.exp(-4 * dt); }
  }
  private paint() {
    const { w, h } = { w: this.stage.gl.domElement.width, h: this.stage.gl.domElement.height }, v = this.stage.view, key = `${this.world},${w},${h},${v.u.toFixed(3)},${v.x.toFixed(2)},${this.base.toFixed(2)},${this.top}`; if (this.world < 0 || key === this.painted || !this.area) return; this.painted = key;
    const lift = -WALL * SHEAR; this.stage.paint(paintWall(this.world, w, h + Math.ceil((this.top - H) * v.u), v.u, v.x, this.base - lift, lift, this.top > H));
  }
  at(px: number, py: number): [number, number] { const v = this.stage.view; return [v.x + px / v.u, v.y + (this.stage.gl.domElement.height - py) / v.u]; }
  px(x: number, y: number): [number, number] { const v = this.stage.view; return [(x - v.x) * v.u, this.stage.gl.domElement.height - (y - v.y) * v.u]; }

  bump(n: number) { const t = this.toys[n]; if (t) t.act = 1; }
  flinch() { this.squash = 1; }
  eat(n: number) { this.berries[n].got = 0.001; }

  draw(dt: number, m: Machine | null, alpha: number) {
    this.time += dt; const { time, hog, level } = this; if (!level) return; this.follow(dt, m);
    this.toys.forEach((t, n) => { if (t.pop < 1) { t.pop = Math.min(1, t.pop + dt * 4.5); } t.root.scale.setScalar(t.look === 'chosen' ? 1.05 : 0.6 + 0.4 * ease.back(t.pop)); t.move?.(time, m, n, dt); this.rope(t, m, n); }); this.ghost?.move?.(time, null, 0, dt);
    this.berries.forEach((b, i) => { if (b.got) { b.got += dt * 5; b.o.scale.setScalar(Math.max(0.01, 1 + b.got * 0.4 - b.got * b.got)); if (b.got > 1.2 && b.o.visible) { b.o.visible = false; this.stick(i); } } else { b.o.position.y = level.berries[i][1] + Math.sin(time * 2.6 + i * 2) * 0.05; b.o.rotation.y = Math.sin(time * 1.6 + i) * 0.7; } });
    this.squash = Math.max(0, this.squash - dt * 5); const mode = m?.mode ?? 'sit', rolling = mode === 'roll' || mode === 'bubble', { up, ball, root } = hog; ball.visible = rolling; up.root.visible = !rolling && mode !== 'frog' && mode !== 'hole';
    if (this.trinketAt) { const to = rolling ? ball : up.head; if (this.trinketAt.parent !== to) to.add(this.trinketAt); this.trinketAt.position.set(rolling ? 0.02 : 0.05, rolling ? 0.46 : 0.36, rolling ? 0.3 : 0.05); }
    for (const [i, s] of this.stuck.entries()) { const to = rolling ? ball : up.body; if (s.parent !== to) to.add(s); const a = 2.3 - i * 0.75 + (rolling ? 0 : 0.1); if (rolling) s.position.set(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.18); else s.position.set(Math.cos(a) * 0.58, 0.6 + Math.sin(a) * 0.5, -0.02); }
    let face = this.mood;
    if (rolling) { const h = m!.hog, back = (1 - alpha) / 60; root.position.set(h.x - h.vx * back, h.y - h.vy * back, 0); root.rotation.z = 0; ball.rotation.z = h.a - h.w * back; const s = 1 - this.squash * 0.16; root.scale.set(1 / s, s, 1); }
    else {
      root.rotation.z = 0; const h = m?.hog, home = mode === 'home';
      if (home) { this.landed = Math.min(1, this.landed + dt * 1.6); const e = ease.back(this.landed); root.position.set(level.nest.x, level.nest.y - 0.35 + e * 0.5, -0.12); root.scale.set(1, Math.max(0.1, e), 1); face = 'happy'; }
      else if (mode === 'sit') { root.position.set(level.start.x, level.start.y, 0); root.scale.setScalar(1); } else if (mode === 'wet' && h) { root.position.set(h.x, 0.02, 0.2); root.scale.setScalar(1); face = 'sad'; } else if (h) { root.position.set(h.x, h.y - R, 0); root.scale.setScalar(1); face = 'sad'; }
      const breath = Math.sin(time * 2.6) * 0.018, joy = face === 'happy'; up.body.scale.set(1.12 - breath, 1.12 + breath, 1.12); up.root.position.y = joy ? Math.abs(Math.sin(time * 7)) * 0.14 : 0;
      up.head.rotation.set(face === 'sad' ? 0.28 : 0, mode === 'sit' ? 0.32 * level.start.dir : 0, Math.sin(time * 1.3) * 0.06 + (face === 'sad' ? Math.sin(time * 9) * 0.05 : 0)); const wave = mode === 'sit' && time % 5 < 1.5; up.arms[0].rotation.z = joy ? -2.5 + Math.sin(time * 14) * 0.3 : 0; up.arms[1].rotation.z = joy ? 2.5 + Math.sin(time * 14) * 0.3 : wave ? 2.4 + Math.sin(time * 13) * 0.4 : 0;
      const blink = joy || time % 3.7 < 0.13; up.awake.visible = !blink; up.shut.visible = blink; root.rotation.z = 0;
    }
    this.nest.heap.scale.set(1, mode === 'home' ? 1 + Math.sin(this.landed * 9) * (1 - this.landed) * 0.3 : 1 + Math.sin(time * 1.8) * 0.02, 1);
    this.air(); this.lines(m); this.fx.draw(dt); this.stage.draw();
  }
  private stick(_i: number) { const o = this.casts(this.still('beere', () => M.berry(this.stage.kit))); o.scale.setScalar(0.8); this.stuck.push(o); }

  private rope(t: Toy, m: Machine | null, n: number) {
    const i = t.item, { stage } = this, u = stage.view.u, thread = (x0: number, y0: number, x1: number, y1: number, sag = 0) => { const c = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * u); for (let j = 0; j <= c; j += 1) { const q = j / c; stage.dot(x0 + (x1 - x0) * q, y0 + (y1 - y0) * q - Math.sin(q * Math.PI) * sag, 2, j % 6 < 3 ? 0xfff6e0 : 0xe0b890); } };
    if (i.k === 'haenger') { const r = m?.ropes[n]; if (r && !r.on) { const cut = Math.min(1, m!.time); thread(i.x, i.y, i.x + Math.sin(this.time * 6) * 0.15 * cut, i.y - 0.7); } else { const b = r?.body, x = b ? b.x - b.s * 0.5 : i.x + Math.sin(this.time * 1.3 + i.x) * 0.06, y = b ? b.y + b.c * 0.5 : i.y - (i.h ?? 3); thread(i.x, i.y, x, y); } }
    else if (i.k === 'schwebe' && !m?.gone.has(n)) thread(i.x, i.y + 0.5, i.x + Math.sin(this.time * 1.7 + i.x) * 0.07, i.y + 0.95);
  }
  /** Something small is always in the air: butterflies, dust, dragonflies, seeds, fireflies, snow. */
  private air() {
    const { stage, time: t, world } = this, v = stage.view, el = stage.gl.domElement, w = el.width / v.u + 2, h = el.height / v.u + 2, wrap = (a: number, n: number) => ((a % n) + n) % n;
    const drift = (n: number, vx: number, vy: number, f: (x: number, y: number, r: number, i: number) => void) => { for (let i = 0; i < n; i++) { const r = hash2(i, world, 21), q = hash2(i, world, 22), s = 0.6 + r * 0.8; f(v.x - 1 + wrap(q * 97 + t * vx * s + Math.sin(t * 0.7 + i * 2) * 0.5, w), v.y - 1 + wrap(r * 131 + t * vy * s - v.y, h), r, i); } };
    const wings = (x: number, y: number, i: number, a: number, b: number) => { const open = Math.abs(Math.sin(t * 9 + i)) * 0.13 + 0.05, up = Math.sin(t * 1.3 + i * 3) * 0.6; for (const s of [-1, 1]) { stage.dot(x + s * open, y + up + 0.06, 3, a); stage.dot(x + s * open * 0.8, y + up - 0.07, 2, a); } stage.dot(x, y + up, 2, b); };
    if (world === 0) drift(3, 0.7, 0.1, (x, y, _r, i) => wings(x, y, i, [0xff9ac0, 0xffffff, 0xffd45a][i], 0x5a3f6a));
    else if (world === 1) drift(9, 0.1, 0.22, (x, y, r) => stage.dot(x, y, r > 0.5 ? 2 : 1, 0xffffff));
    else if (world === 2) drift(16, 0.12, -0.1, (x, y, r, i) => { if (Math.sin(t * 0.9 + i) > -0.3) stage.dot(x, y, r > 0.6 ? 2 : 1, 0xfff0c8); });
    else if (world === 3) drift(3, 1.5, 0.05, (x, y, _r, i) => { wings(x, y, i, 0xeafcff, 0x2f8fa8); const up = Math.sin(t * 1.3 + i * 3) * 0.6; for (let j = 1; j < 5; j++) stage.dot(x - j * 0.09, y + up, 2, 0x3fa8bc); });
    else if (world === 4) drift(10, 1.1, 0.25, (x, y, _r, i) => { const a = Math.sin(t * 1.5 + i) * 0.1; stage.dot(x, y, 2, 0xc09a6a); for (const s of [-1, 0, 1]) stage.dot(x + s * 0.1 + a, y + 0.2 - Math.abs(s) * 0.03, 2, 0xffffff); });
    else if (world === 5) drift(12, 0.25, 0.12, (x, y, _r, i) => { const glow = Math.sin(t * 1.6 + i * 2.1); if (glow > -0.2) { if (glow > 0.5) stage.dot(x, y, 4, 0xc89a4a, true); stage.dot(x, y, 2, 0xfff2a0); } });
    else drift(34, 0.25, -0.9, (x, y, r) => stage.dot(x, y, r > 0.7 ? 3 : 2, r > 0.35 ? 0xffffff : 0xc8d8f8, r > 0.7));
  }
  /** Last path, the grid while something is carried, and the way frogs, fish and holes point. */
  private lines(m: Machine | null) {
    const { stage } = this, idle = !m || m.mode === 'sit';
    if (idle) for (let i = 0; i < this.trail.length; i += 2) if ((i >> 1) % 2 === 0) { stage.dot(this.trail[i], this.trail[i + 1], 5, 0x4a3558, true); stage.dot(this.trail[i], this.trail[i + 1], 3, 0xffffff, true); }
    if (idle) { const n = this.peek.length / 2, q = (this.time * 7) % 5; for (let i = 2 + q; i < n; i += 5) { const a = Math.floor(i) * 2, big = i < n * 0.75; stage.dot(this.peek[a], this.peek[a + 1], big ? 5 : 4, 0x4a3558, true); stage.dot(this.peek[a], this.peek[a + 1], big ? 3 : 2, 0xffe27a, true); } }
    if (this.grid > 0) for (let x = 1; x < W; x++) for (let y = Math.max(1, Math.floor(this.scroll)); y < Math.min(this.top, this.scroll + H + 3); y++) stage.dot(x, y, 2, 0xffffff);
    if (idle) for (const t of [...this.toys, ...(this.ghost ? [this.ghost] : [])]) {
      const i = t.item; if (i.k === 'rad') { for (let j = 0; j < 7; j++) { const b = (i.a ? 1 : -1) * (j * 0.13 + this.time * 0.9) + TAU / 4; for (const c of [0, TAU / 2]) stage.dot(i.x + Math.cos(b + c) * 1.75, i.y + Math.sin(b + c) * 1.75, j === 6 ? 5 : 3, 0xfff2b0, true); } continue; } if (i.k === 'kuckuck') { const to = i.a ? -1 : 1; for (let j = 0; j < 4; j++) stage.dot(i.x + to * (0.8 + j * 0.34 + ((this.time * 0.8) % 1) * 0.34), i.y, 4 - (j >> 1), 0xfff2b0, true); continue; }
      if (i.k !== 'frosch' && i.k !== 'loch' && i.k !== 'pilz' && i.k !== 'puste') continue; if (i.k === 'pilz' && t.look === 'plain') continue;
      const a = (i.a ?? 0) * NOTCH + (i.k === 'puste' ? 0 : TAU / 4), dx = Math.cos(a), dy = Math.sin(a); if (i.k === 'puste') continue;
      for (let j = 0; j < 4; j++) { const q = 0.95 + j * 0.34 + ((this.time * 0.8) % 1) * 0.34; stage.dot(i.x + dx * q, i.y + dy * q, 4 - (j >> 1), 0xfff2b0, true); }
    }
  }
}
