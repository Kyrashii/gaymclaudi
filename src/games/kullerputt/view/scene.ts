import * as THREE from 'three';
import { Rng, hash2 } from '@kit/math';
import { CUP, CURB, type Course, type Deck, type Patch, type WorldId } from '../sim/course';
import { cut, disc, grow, trace, type P, type Shape } from '../sim/shape';
import type { World } from '../sim/world';
import { Brush, mix, type V3 } from './brush';
import { K, rgb3, type Stage } from './gl';
import { CROWD, PROPS } from './props';
import { THEMES } from './theme';
import { Life } from './life';
import { thing, type Model } from './things';

const { hypot, min, max, sin, cos, PI, abs } = Math;
const FLOOR = { grass: K.felt, ice: K.ice, sand: K.sand, cream: K.cream, wood: K.wood } as const;
const smooth = (t: number) => { t = min(1, max(0, t)); return t * t * (3 - 2 * t); };
const noise = (x: number, y: number, s = 0) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j), h = (a: number, b: number) => hash2(i + a, j + b, s); return (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v; };

/** One hole with its island, ready to draw. Plan (x, y, h) becomes three.js (x, h, -y). */
export class HoleView {
  readonly root = new THREE.Group();
  readonly bounds: { x0: number; x1: number; y0: number; y1: number };
  private models: (Model | null)[] = [];
  private decks: { group: THREE.Group; deck: Deck; mat?: THREE.ShaderMaterial }[] = [];
  private coins: THREE.Mesh[] = [];
  private flag = new THREE.Group(); private cloth!: THREE.Mesh; private crowd: { m: THREE.Mesh; y: number; k: number }[] = [];
  private life: Life; private near = 0; private party = 0; private lamps: V3[] = [];
  private land!: Shape; private keys: { patch: Patch; keys: { m: THREE.Mesh; h: number }[] }[] = [];

  constructor(private stage: Stage, readonly course: Course, readonly world: WorldId, seed = 1, /** Only lanes and machines, for pictures. */ plain = false) {
    const { box } = course;
    this.bounds = { x0: box[0], x1: box[2], y0: box[1], y1: box[3] };
    const T = THEMES[world];
    if (!plain) stage.mood(T.mood);
    this.buildDecks(); this.buildPatches(); if (!plain) this.buildLand(new Rng(seed));
    const kit = { stage, course, world, theme: T };
    (course.def.things ?? []).forEach((t, i) => { const m = thing(t, i, kit); this.models.push(m); if (m) this.root.add(m.root); });
    this.buildCup(!plain); this.buildTee();
    const month = new Date().getMonth() * 100 + new Date().getDate();
    this.life = new Life(stage, world, this.bounds, world === 'wiese' && (month >= 1100 || month <= 6)); if (!plain) this.root.add(this.life.root);
    course.coins.forEach(([x, y, h]) => {
      const b = new Brush(); b.tube(0.17, 0.17, 0.07, '#ffcf4a', { at: [0, 0, -0.035], turn: [PI / 2, 0, 0], kind: K.shiny, glow: 0.25 }, 18); b.torus(0.16, 0.035, '#ffe58a', { glow: 0.3 }, 18);
      for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.ball(0.026, '#a8643f', { at: [a * 0.05, c * 0.05, 0.035], size: [1, 1, 0.6], glow: 0.5 }, 6);
      const m = new THREE.Mesh(b.geometry(), stage.toy); m.position.set(x, h + 0.06, -y); this.coins.push(m); this.root.add(m);
    });
    if (plain) return;
    const glow = T.lamp ? rgb3(T.lamp).multiplyScalar(world === 'spuk' || world === 'rummel' ? 0.62 : 0.4) : new THREE.Vector3();
    for (let i = 0; i < 6; i++) { const p = this.lamps[i]; if (p && T.lamp) stage.lamp(i, p[0], p[1], p[2], 2.7, glow); else stage.lamp(i, 0, -99, 0, 1); }
  }

  private add(b: Brush, parent: THREE.Object3D = this.root, mat = this.stage.toy) { if (b.empty) return null; const m = new THREE.Mesh(b.geometry(), mat); parent.add(m); return m; }

  /** A surface that follows a height function. */
  private sheet(b: Brush, s: Shape, h: (x: number, y: number) => number, kind: number, color: string | ((x: number, y: number) => string), cell: number, ao: (x: number, y: number) => number, uv: (x: number, y: number) => [number, number] = (x, y) => [x, y], glow = 0) {
    const e = 0.02, memo = new Map<string, { p: V3; n: V3; ao: number; uv: [number, number] }>();
    const at = ([x, y]: P) => { const key = `${x.toFixed(4)},${y.toFixed(4)}`; let v = memo.get(key); if (!v) { const gx = (h(x + e, y) - h(x - e, y)) / (2 * e), gy = (h(x, y + e) - h(x, y - e)) / (2 * e), l = hypot(gx, gy, 1); memo.set(key, (v = { p: [x, h(x, y), -y], n: [-gx / l, 1 / l, gy / l], ao: ao(x, y), uv: uv(x, y) })); } return v; };
    for (const c of trace(s, cell).cells) { const v = c.map(at), k = typeof color === 'string' ? color : color(c[0][0], c[0][1]); for (let i = 2; i < v.length; i++) b.tri([v[0].p, v[i - 1].p, v[i].p], [v[0].n, v[i - 1].n, v[i].n], k, kind, [v[0].ao, v[i - 1].ao, v[i].ao], [v[0].uv, v[i - 1].uv, v[i].uv], glow); }
  }

  private buildDecks() {
    const { course: c, stage } = this, T = THEMES[this.world], [cx, cy] = c.def.cup, colors = { grass: T.felt, ice: T.ice, sand: T.sand, cream: T.cream, wood: T.wood };
    const home = c.decks.filter((d) => !d.def.move && !d.def.on && d.shape.d(cx, cy) < 0).sort((a, b) => b.h(cx, cy) - a.h(cx, cy))[0];
    for (const d of c.decks) {
      const group = new THREE.Group(), b = new Brush(), mat = d.def.on ? stage.material() : undefined, shape = d === home ? cut(d.shape, disc(cx, cy, CUP * 0.94)) : d.shape;
      const other = c.decks.filter((e) => e !== d && !e.def.move && !e.def.on);
      const closed = (x: number, y: number) => (d.def.bare ? 1 : min(1, (-d.shape.d(x, y) + (other.some((e) => e.shape.d(x, y) < 0.3) ? 0.3 : 0)) / 0.3));
      this.sheet(b, shape, d.h, FLOOR[d.floor], colors[d.floor], 0.2, closed);
      this.curbs(b, d);
      if (d.def.bridge && !d.def.on) this.stilts(b, d);
      if (d.def.move && d.def.pivot) { const [px, py] = d.def.pivot, h = d.h(px, py), r = d.shape.box[2] - px; b.torus(r * 0.6, 0.05, T.curb[1], { at: [px, h + 0.005, -py], turn: [PI / 2, 0, 0], size: [1, 1, 0.3] }, 40); b.torus(r * 0.25, 0.05, T.curb[0], { at: [px, h + 0.005, -py], turn: [PI / 2, 0, 0], size: [1, 1, 0.3] }, 30); }
      // The underside of a drawbridge is what you see while it is up.
      if (d.by) { const [x0, y0, x1, y1] = d.shape.box, h = d.h(0, y0) - 0.14, n = 5; for (let i = 0; i < n; i++) b.box((x1 - x0) / n - 0.04, 0.08, y1 - y0, i % 2 ? '#b97f58' : '#cf9a6c', { at: [x0 + ((i + 0.5) * (x1 - x0)) / n, h, -(y0 + y1) / 2] }); for (const y of [y0 + 0.4, y1 - 0.4]) b.box(x1 - x0, 0.05, 0.16, '#ffcf4a', { at: [(x0 + x1) / 2, h - 0.05, -y] }); }
      const m = this.add(b, group, mat);
      if (d.def.pivot && m) { m.position.set(-d.def.pivot[0], 0, d.def.pivot[1]); }
      this.root.add(group); this.decks.push({ group, deck: d, mat });
    }
  }

  private curbs(b: Brush, d: Deck) {
    const T = THEMES[this.world], ground = this.course.ground - 0.7, thin = d.def.bridge || d.def.move || d.def.on;
    // Neighbouring wall pieces of one kind become a single run.
    const runs: { pts: P[]; curb: boolean; closed: boolean }[] = [];
    for (const w of d.walls) {
      const r = runs[runs.length - 1], e = r?.pts[r.pts.length - 1];
      if (r && r.curb === w.curb && abs(e[0] - w.ax) < 1e-6 && abs(e[1] - w.ay) < 1e-6) r.pts.push([w.bx, w.by]); else runs.push({ pts: [[w.ax, w.ay], [w.bx, w.by]], curb: w.curb, closed: false });
    }
    const same = (p: P, q: P) => abs(p[0] - q[0]) < 1e-6 && abs(p[1] - q[1]) < 1e-6;
    for (let i = 0; i < runs.length; i++) { const r = runs[i]; if (same(r.pts[0], r.pts[r.pts.length - 1])) { r.closed = true; r.pts.pop(); continue; } const j = runs.findIndex((q, k) => k !== i && q.curb === r.curb && !q.closed && same(q.pts[q.pts.length - 1], r.pts[0])); if (j >= 0) { runs[j].pts.push(...r.pts.slice(1)); runs.splice(i, 1); i = -1; } }
    for (const run of runs) {
      const { pts, closed, curb } = run, n = pts.length, dirs: P[] = [];
      for (let i = 0; i < (closed ? n : n - 1); i++) { const a = pts[i], q = pts[(i + 1) % n], l = hypot(q[0] - a[0], q[1] - a[1]) || 1; dirs.push([(q[1] - a[1]) / l, -(q[0] - a[0]) / l]); }
      const nodes = pts.map((p, i) => { const u = dirs[closed ? (i + n - 1) % n : max(0, i - 1)], v = dirs[closed ? i : min(n - 2, i)], x = u[0] + v[0], y = u[1] + v[1], k = max(0.45, (x * x + y * y) / 2); return { p, o: [x / k, y / k] as P }; });
      if (closed) nodes.push(nodes[0]);
      let s = 0; const STRIPE = 0.5;
      for (let i = 0; i + 1 < nodes.length; i++) {
        const A = nodes[i], B = nodes[i + 1], len = hypot(B.p[0] - A.p[0], B.p[1] - A.p[1]);
        for (let t0 = 0; t0 < len - 1e-6;) {
          const t1 = min(len, (Math.floor((s + t0) / STRIPE + 1e-4) + 1) * STRIPE - s, t0 + 0.4), odd = Math.floor((s + t0) / STRIPE + 1e-4) % 2, mk = (t: number) => { const k = t / len; return { x: A.p[0] + (B.p[0] - A.p[0]) * k, y: A.p[1] + (B.p[1] - A.p[1]) * k, ox: A.o[0] + (B.o[0] - A.o[0]) * k, oy: A.o[1] + (B.o[1] - A.o[1]) * k }; };
          const p = mk(t0), q = mk(t1), hp = d.h(p.x, p.y), hq = d.h(q.x, q.y), o = dirs[i], c = odd ? T.curb[1] : T.curb[0];
          const v = (m: typeof p, out: number, h: number): V3 => [m.x + m.ox * out, h, -(m.y + m.oy * out)], face = (o0: number, h0: number, o1: number, h1: number, col: string, nn: V3, ao = 1) => b.quad(v(q, o0, hq + h0), v(p, o0, hp + h0), v(p, o1, hp + h1), v(q, o1, hq + h1), col, nn, K.matte, ao);
          const out: V3 = [o[0], 0, -o[1]], tilt = (k: number): V3 => { const l = hypot(k, 1); return [(out[0] * k) / l, 1 / l, (out[2] * k) / l]; };
          if (curb) { face(0, -0.08, 0, 0.17, c, [-out[0], 0, -out[2]]); face(0, 0.17, 0.05, CURB, c, tilt(-1)); face(0.05, CURB, 0.17, CURB, c, [0, 1, 0]); face(0.17, CURB, 0.22, 0.17, c, tilt(1)); face(0.22, 0.17, 0.22, -0.1, c, out); }
          const w = curb ? 0.2 : 0, y0 = -0.1, low = thin ? -0.26 : null;
          if (!curb) {
            face(0, 0, 0, -0.1, mix(T.curb[0], T.skirt, 0.35), out);
            const mx = (p.x + q.x) / 2 + o[0] * 0.08, my = (p.y + q.y) / 2 + o[1] * 0.08;
            if (!this.course.decks.some((e) => e !== d && !e.def.on && e.shape.d(mx, my) < 0.05 && abs(e.h(mx, my) - hp) < 0.13)) face(-0.09, 0.012, 0, 0.012, T.curb[0], [0, 1, 0]);
          }
          b.quad(v(q, w, hq + y0), v(p, w, hp + y0), v(p, w, low === null ? ground : hp + low), v(q, w, low === null ? ground : hq + low), odd ? T.skirt : mix(T.skirt, '#2b1d33', 0.08), out);
          if (T.coaster && curb && odd) { const v0 = v(mk((t0 + t1) / 2), 0.11, (hp + hq) / 2 + CURB + 0.02); b.ball(0.05, ['#ffe27a', '#ffb0cc', '#a8ecf5'][Math.floor((s + t0) / STRIPE / 2) % 3], { at: v0, glow: 1 }, 5); }
          t0 = t1;
        }
        s += len;
      }
      if (!closed && curb) for (const i of [0, nodes.length - 1]) { const m = nodes[i], [x, y] = m.p, h = d.h(x, y), o = m.o; b.tube(0.15, 0.13, CURB + 0.16, T.curb[1], { at: [x + o[0] * 0.11, h - 0.08, -(y + o[1] * 0.11)] }, 10); b.ball(0.13, T.curb[1], { at: [x + o[0] * 0.11, h + CURB + 0.08, -(y + o[1] * 0.11)], size: [1, 0.6, 1] }, 9); }
    }
  }

  private stilts(b: Brush, d: Deck) {
    const [x0, y0, x1, y1] = d.shape.box, T = THEMES[this.world];
    for (let y = y0 + 0.5; y < y1; y += 1.7) for (const x of [x0 + 0.12, x1 - 0.12]) if (d.shape.d(x, y) < 0) { const h = d.h(x, y), g = this.course.ground - 0.6; b.tube(0.1, 0.09, h - g - 0.12, mix(T.wood, '#5a3f4f', 0.35), { at: [x, g, -y] }, 8); if (d.def.bare) { b.tube(0.05, 0.05, 0.2, T.curb[0], { at: [x < (x0 + x1) / 2 ? x0 - 0.04 : x1 + 0.04, h - 0.14, -y] }, 7); } }
  }

  private buildPatches() {
    const { course: c } = this, T = THEMES[this.world];
    c.patches.forEach((p: Patch) => {
      const b = new Brush(), a = 'dir' in p ? (p.dir * PI) / 180 : 0;
      if (p.kind === 'wind') { this.fan(p); return; }
      if (p.kind === 'keys') { this.piano(p); return; }
      const inside: Shape = { d: (x, y) => { let d = Infinity; for (const k of c.decks) if (!k.def.move && !k.def.on) d = min(d, k.shape.d(x, y)); return max(d, p.shape.d(x, y), CUP - hypot(x - c.def.cup[0], y - c.def.cup[1])); }, box: p.shape.box };
      const lift = p.kind === 'sand' || p.kind === 'cream' ? 0.03 : 0.014, h = (x: number, y: number) => c.staticTop(x, y) + lift * (p.kind === 'sand' || p.kind === 'cream' ? smooth(-p.shape.d(x, y) / 0.12) + 0.3 : 1), top = (x: number, y: number) => { const v = h(x, y); return v === -Infinity ? c.floorAt(x, y) + lift : v; };
      const kind = { sand: K.sand, ice: K.ice, cream: K.cream, water: K.water, boost: K.boost, belt: K.belt }[p.kind], color = p.kind === 'boost' ? '#ff9d4a' : p.kind === 'belt' ? '#8d6a86' : T[p.kind];
      const mx = (p.shape.box[0] + p.shape.box[2]) / 2, my = (p.shape.box[1] + p.shape.box[3]) / 2;
      this.sheet(b, grow(inside, -0.02), top, kind, color, 0.2, (x, y) => (p.kind === 'water' ? -p.shape.d(x, y) / 3 : 1), (x, y) => { const u = (x - mx) * cos(a) + (y - my) * sin(a), v = -(x - mx) * sin(a) + (y - my) * cos(a); return p.kind === 'belt' ? [p.speed, u] : [v, u]; });
      const m = this.add(b); if (m) m.userData.noShadow = true;
      if (p.kind === 'belt') { const e = new Brush(), [x0, y0, x1, y1] = p.shape.box, side = abs(cos(a)) > 0.7; for (const k of [0, 1]) { const y = k ? y1 : y0, x = k ? x1 : x0; if (side) e.box(x1 - x0, 0.03, 0.07, '#ffe3a8', { at: [mx, top(mx, my) + 0.012, -y] }); else e.box(0.07, 0.03, y1 - y0, '#ffe3a8', { at: [x + (k ? -0.04 : 0.04), top(mx, my) + 0.012, -my] }); } const q = this.add(e); if (q) q.userData.noShadow = true; }
    });
  }

  /** Light and dark keys across the lane. They dip when the ball is on them. */
  private piano(p: Extract<Patch, { kind: 'keys' }>) {
    const { course: c } = this, [x0, y0, x1, y1] = p.shape.box, a = (p.dir * PI) / 180, side = abs(cos(a)) > 0.7, long = side ? x1 - x0 : y1 - y0, wide = (side ? y1 - y0 : x1 - x0) - 0.06, step = long / p.n, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    const keys = Array.from({ length: p.n }, (_, i) => {
      const u = (i + 0.5) * step - long / 2, x = mx + cos(a) * u, y = my + sin(a) * u, b = new Brush(), dark = [1, 3, 6].includes(i % 7), col = dark ? '#5a4668' : '#fffaf0';
      b.pad(side ? step - 0.05 : wide, 0.05, side ? wide : step - 0.05, 0.02, col); b.box(side ? step * 0.4 : 0.16, 0.012, side ? 0.16 : step * 0.4, dark ? '#a88bf0' : ['#ff7f8f', '#ffcf4a', '#5fc9a8', '#6fb8ff'][i % 4], { at: [0, 0.028, 0] });
      const m = this.add(b)!; m.position.set(x, c.floorAt(x, y) + 0.01, -y); m.userData.noShadow = true;
      return { m, h: m.position.y };
    });
    this.keys.push({ patch: p, keys });
  }

  /** Something that blows, standing beside the lane. */
  private fan(p: Extract<Patch, { kind: 'wind' }>) {
    const dragon = this.world === 'schloss';
    const T = THEMES[this.world], [x0, y0, x1, y1] = p.shape.box, a = (p.dir * PI) / 180, mx = (x0 + x1) / 2 - cos(a) * ((x1 - x0) / 2 + 0.75), my = (y0 + y1) / 2 - sin(a) * ((y1 - y0) / 2 + 0.75), h = this.course.floorAt((x0 + x1) / 2, (y0 + y1) / 2);
    const b = new Brush(), w = new Brush(), g = new THREE.Group();
    if (dragon) { this.dragon(b); w.ball(0.001, '#ffffff'); } else { b.tube(0.28, 0.2, 1.2, '#7f9fd0', { at: [0, -0.9, 0] }, 12); b.torus(0.62, 0.09, '#ffffff', { at: [0, 0.75, 0.06] }, 28); b.ball(0.28, T.flag, { at: [0, 0.75, -0.2], size: [1, 1, 1.2] }, 14);
    for (let i = 0; i < 4; i++) w.ball(0.27, i % 2 ? '#8fc4f2' : '#6fa3dc', { at: [cos((i * PI) / 2) * 0.3, sin((i * PI) / 2) * 0.3, 0], size: [1, 0.55, 0.16], turn: [0.3, 0, (i * PI) / 2] }, 10); w.ball(0.1, '#ffcf4a', {}, 8); }
    this.add(b, g); const wheel = this.add(w, g)!; wheel.position.set(0, 0.75, 0.06);
    g.position.set(mx, h, -my); g.rotation.y = Math.atan2(cos(a), 0.55 - sin(a));
    const bits = ['#ffb04c', '#ff7f5c', '#ffe27a']; this.root.add(g);
    const puffs = Array.from({ length: 9 }, (_, i) => { const q = new Brush(); if (dragon) q.ball(0.1 + (i % 3) * 0.035, bits[i % 3], { glow: 1 }, 8); else q.box(0.34 + (i % 3) * 0.12, 0.03, 0.03, '#ffffff', { glow: 1 }); const m = this.add(q)!; m.userData.noShadow = true; m.rotation.y = a; return m; });
    const on = (t: number) => (p.period ? smooth((0.5 - 0.5 * cos(2 * PI * (t / p.period + (p.phase ?? 0))) - 0.36) / 0.12) : 1), long = abs(cos(a)) * (x1 - x0) + abs(sin(a)) * (y1 - y0), wide = abs(sin(a)) * (x1 - x0) + abs(cos(a)) * (y1 - y0);
    this.models.push({ root: g, update(t, dt) { const k = on(t); if (dragon) { g.scale.set(1 - 0.06 * k, 1 + 0.05 * k + 0.02 * sin(t * 2.4), 1 + 0.14 * k); } else wheel.rotation.z -= dt * (1.5 + 22 * k); puffs.forEach((m, i) => { const u = ((t * 1.5 + i * 0.37) % 1) * (long + 0.6) - long / 2 - 0.3, v = (((i * 0.618) % 1) - 0.5) * wide * 0.9; m.visible = k > 0.5; m.position.set((x0 + x1) / 2 + cos(a) * u - sin(a) * v, h + 0.25 + (i % 3) * 0.14, -((y0 + y1) / 2 + sin(a) * u + cos(a) * v)); }); } });
  }

  /** Sits beside the lane and huffs across it, looking along +z. */
  private dragon(b: Brush) {
    const c = '#6fcfa8', d = '#fff1c9';
    b.ball(0.5, c, { at: [0, -0.1, -0.35], size: [1, 1.1, 1] }, 18); b.ball(0.36, d, { at: [0, -0.12, -0.08], size: [0.95, 1.15, 0.8] }, 14); b.ball(0.38, c, { at: [0, 0.62, -0.05], size: [1.1, 0.9, 1] }, 18); b.ball(0.24, c, { at: [0, 0.5, 0.26], size: [1.15, 0.8, 1] }, 14); b.ball(0.12, '#7a3f5a', { at: [0, 0.44, 0.45], size: [1.3, 0.75, 0.5] }, 10);
    for (const s of [-1, 1]) { b.ball(0.03, '#3f8f78', { at: [s * 0.1, 0.62, 0.46] }, 7); b.ball(0.12, '#ffffff', { at: [s * 0.2, 0.8, 0.2] }, 10); b.ball(0.065, '#33213f', { at: [s * 0.2, 0.81, 0.3], glow: 0.9 }, 9); b.ball(0.06, '#ff9d9d', { at: [s * 0.3, 0.56, 0.26] }, 8); b.tube(0.07, 0.01, 0.24, '#ffcf4a', { at: [s * 0.17, 0.92, -0.08], turn: [-0.3, 0, -s * 0.3] }, 7); b.ball(0.3, '#ffcf4a', { at: [s * 0.55, 0.25, -0.45], size: [1.1, 0.8, 0.16], turn: [0, s * 0.4, s * 0.6] }, 10); b.ball(0.13, c, { at: [s * 0.36, -0.12, 0.05], size: [0.8, 0.8, 1.2] }, 9); }
    for (let i = 0; i < 4; i++) b.tube(0.09, 0.01, 0.18, '#ffcf4a', { at: [0, 0.98 - i * 0.24, -0.25 - i * 0.18], turn: [-0.8, 0, 0] }, 5);
  }

  private buildTee() {
    const { course: c } = this, T = THEMES[this.world], [x, y] = c.def.tee, h = c.floorAt(x, y) + 0.012, b = new Brush(), dark = mix(T.felt, '#2b1d33', 0.16);
    const s = 0.44, r = 0.07; for (const k of [-1, 1]) { b.box(s * 2, 0.012, r, dark, { at: [x, h, -y + k * s] }); b.box(r, 0.012, s * 2, dark, { at: [x + k * s, h, -y] }); }
    for (const k of [-1, 1]) b.ball(0.075, T.flag, { at: [x + k * 0.62, h + 0.05, -y], kind: K.shiny }, 9);
    this.add(b);
  }

  private buildCup(crowd: boolean) {
    const { course: c } = this, T = THEMES[this.world], [x, y] = c.def.cup, h = c.floorAt(x, y), b = new Brush();
    b.lathe([[CUP * 0.97, 0.01], [CUP * 0.94, -0.36], [0.001, -0.37]].reverse() as [number, number][], '#5a4468', { at: [0, 0, 0] }, 24);
    b.torus(CUP + 0.015, 0.035, '#ffffff', { at: [0, 0.012, 0], turn: [PI / 2, 0, 0], size: [1, 1, 0.5], glow: 0.35 }, 28);
    const cup = this.add(b)!; cup.position.set(x, h, -y); cup.material = this.stage.material({ double: true });
    const pole = new Brush(); pole.tube(0.026, 0.024, 1.75, '#ffffff', {}, 8); pole.ball(0.06, '#ffcf4a', { at: [0, 1.78, 0], kind: K.shiny }, 9); this.add(pole, this.flag);
    const f = new Brush(), n = 7; for (let i = 0; i < n; i++) { const x0 = i / n, x1 = (i + 1) / n, w = 0.72, z = (u: number) => 0.06 * sin(u * 5), k = (u: number) => 0.22 * (1 - u * 0.86), q = (u: number, s: number): V3 => [0.02 + u * w, 1.5 + s * k(u), z(u)]; const col = i % 2 ? T.flag : mix(T.flag, '#ffffff', 0.16); f.quad(q(x0, -1), q(x1, -1), q(x1, 1), q(x0, 1), col, [0, 0.35, 0.94]); f.quad(q(x0, 1), q(x1, 1), q(x1, -1), q(x0, -1), col, [0, 0.35, 0.94]); }
    this.cloth = this.add(f, this.flag)!; this.flag.position.set(x, h, -y); this.root.add(this.flag);
    if (!crowd) return;
    // The crowd stands where there is room near the cup.
    const near: { x: number; y: number; d: number }[] = [];
    for (let i = 0; i < 90; i++) { const a = i * 2.399, r = 1.2 + i * 0.045, px = x + cos(a) * r, py = y + sin(a) * r; if (this.lane(px, py) > 0.5 && this.land.d(px, py) < -0.3 && !this.blocked(px, py, 0.35) && near.every((q) => hypot(q.x - px, q.y - py) > 0.62)) near.push({ x: px, y: py, d: r }); }
    const paint = new Brush(); CROWD[this.world](paint); const geo = paint.geometry();
    for (const q of near.slice(0, 5)) { const m = new THREE.Mesh(geo, this.stage.toy), g = this.height(q.x, q.y); m.position.set(q.x, g, -q.y); m.rotation.y = max(-0.8, min(0.8, Math.atan2(x - q.x, -(y - q.y)) * 0.5)); this.root.add(m); this.crowd.push({ m, y: g, k: hash2(Math.round(q.x * 9), Math.round(q.y * 9)) }); }
  }

  /* ------------------------------------------------ island */

  private lane(x: number, y: number) { let d = Infinity; for (const k of this.course.decks) if (!k.def.move && !k.def.on) d = min(d, k.shape.d(x, y)); return d; }
  private blocked(x: number, y: number, r: number) {
    for (const k of this.course.rails) for (let i = 0; i <= k.n; i += 4) if (hypot(k.pts[i * 3] - x, k.pts[i * 3 + 1] - y) < r + 0.5) return true;
    if (this.course.patches.some((p) => p.kind === 'wind' && p.shape.d(x, y) < 1.7)) return true;
    return this.course.decks.some((d) => (d.def.move || d.def.on) && [0, 1, 2, 3, 4, 5, 6].some((t) => { const m = d.def.move?.(t) ?? {}; return d.shape.d(x - (m.x ?? 0), y - (m.y ?? 0)) < r + 0.3; })) || (this.course.def.things ?? []).some((t) => (t.kind === 'train' ? t.pts.some((p) => hypot(p[0] - x, p[1] - y) < 0.8 + r) : t.kind === 'pendulum' ? hypot(t.at[0] - x, t.at[1] - y) < 2.2 + r : false));
  }
  private height(x: number, y: number) {
    const g = this.course.ground, d = this.lane(x, y), e = -this.land.d(x, y);
    if (d < -0.05) return g - 0.55;
    if (this.world === 'lagune') return g - 0.42 + 0.62 * smooth(e / 1.1) + 0.12 * noise(x * 0.7, y * 0.7, 5) * smooth(e / 1.5);
    return g + (noise(x * 0.42 + 9, y * 0.42, 3) * 0.75) * smooth((d - 0.45) / 1.4) - 0.16 * smooth(1 - e / 0.5);
  }

  private buildLand(rng: Rng) {
    const { course: c, world } = this, T = THEMES[world], sea = world === 'lagune', margin = c.def.margin ?? 1.7, [x0, y0, x1, y1] = c.box, pad = margin + 1.2;
    const solid = c.decks.filter((d) => !d.def.move && !d.def.on && !(sea && (d.def.bridge || d.def.bare)) && !(d.def.bridge && !c.def.ponds));
    const ponds = c.def.ponds ?? [];
    const lane = (x: number, y: number) => { let d = Infinity; for (const k of solid) d = min(d, k.shape.d(x, y)); return d; };
    this.land = { d: (x, y) => lane(x, y) - (sea ? 1.25 : margin) - (noise(x * 0.55, y * 0.55, 1) - 0.5) * 1.3 - (noise(x * 1.7, y * 1.7, 2) - 0.5) * 0.35, box: [x0 - pad, y0 - pad, x1 + pad, y1 + pad] };
    // Nothing lies below floating plates and black holes.
    const gaps: Shape[] = sea ? [] : [
      ...c.decks.filter((d) => (d.def.move && !d.def.pivot) || d.def.on).map((d): Shape => { const at = d.def.move ? Array.from({ length: 12 }, (_, i) => d.def.move!(i * 0.6)) : [{}], [a0, b0, a1, b1] = d.shape.box; return { d: (x, y) => { let v = Infinity; for (const m of at) v = min(v, max(a0 - 0.2 - x + (m.x ?? 0), x - a1 - 0.2 - (m.x ?? 0), b0 - y + (m.y ?? 0), y - b1 - (m.y ?? 0))); return v; }, box: d.shape.box }; }),
      ...(c.def.things ?? []).flatMap((t) => (t.kind === 'well' && !t.core ? [disc(...t.at, 1.35)] : [])),
    ];
    const b = new Brush(), dry = ponds.length + gaps.length ? cut(this.land, ...ponds, ...gaps) : this.land, h = (x: number, y: number) => this.height(x, y);
    this.sheet(b, dry, h, K.land, (x, y) => (noise(x * 0.8, y * 0.8, 8) > 0.56 ? T.land[1] : T.land[0]), 0.4, (x, y) => min(1, this.lane(x, y) / 0.5));
    if (!sea) {
      // Layers of earth, each a little smaller than the one above.
      let top = 0, inset = 0;
      const deep = [0.55, 0.9, 1.3, 1.6], step = [0.12, 0.35, 0.75, 1.2];
      T.rock.forEach((col, i) => {
        const s: Shape = i === 0 ? dry : { d: (x, y) => (gaps.length ? dry : this.land).d(x, y) + inset + (noise(x * 1.1, y * 1.1, 20 + i) - 0.5) * 0.5, box: this.land.box }, y1a = c.ground - top - (i ? 0.02 : 0), y0a = c.ground - top - deep[i] - 0.3;
        for (const loop of trace(s, i ? 0.55 : 0.4).loops) for (let k = 0; k < loop.length; k++) { const p = loop[k], q = loop[(k + 1) % loop.length], l = hypot(q[0] - p[0], q[1] - p[1]) || 1, ox = (q[1] - p[1]) / l, oy = -(q[0] - p[0]) / l, jag = (v: P) => (noise(v[0] * 2.3, v[1] * 2.3, 40 + i) - 0.5) * 0.35, nn: V3 = [ox * 0.95, -0.25, -oy * 0.95]; b.quad([q[0], i ? y1a : h(...q), -q[1]], [p[0], i ? y1a : h(...p), -p[1]], [p[0], y0a + jag(p), -p[1]], [q[0], y0a + jag(q), -q[1]], hash2(Math.round(p[0] * 2), Math.round(p[1] * 2), i) > 0.75 ? mix(col, '#ffffff', 0.09) : col, nn); if (i === 0) { const g0 = mix(T.land[1], '#2b1d33', 0.1); b.quad([q[0] + ox * 0.03, h(...q) + 0.01, -(q[1] + oy * 0.03)], [p[0] + ox * 0.03, h(...p) + 0.01, -(p[1] + oy * 0.03)], [p[0] + ox * 0.05, h(...p) - 0.14 + jag(p) * 0.5, -(p[1] + oy * 0.05)], [q[0] + ox * 0.05, h(...q) - 0.14 + jag(q) * 0.5, -(q[1] + oy * 0.05)], g0, [ox * 0.9, 0.3, -oy * 0.9]); } }
        top += deep[i]; inset += step[i];
      });
    }
    this.add(b);
    const w = new Brush();
    if (sea) { const s: Shape = { d: (x, y) => max(x0 - 16 - x, x - x1 - 16, y0 - 16 - y, y - y1 - 16), box: [x0 - 16, y0 - 16, x1 + 16, y1 + 16] }; this.sheet(w, s, () => c.ground - 0.06, K.water, T.water, 0.7, (x, y) => (this.land.d(x, y) + 0.45) / 3); }
    for (const p of ponds) this.sheet(w, { d: (x, y) => max(p.d(x, y), this.land.d(x, y)), box: this.land.box }, () => c.ground - 0.22, K.water, T.water, 0.3, (x, y) => -p.d(x, y) / 3);
    const m = this.add(w); if (m) m.userData.noShadow = true;

    // Scenery. Tall things must not stand in front of a lane.
    const defs = PROPS[world], spots: { x: number; y: number; r: number }[] = [], lists = defs.map(() => [] as { x: number; y: number; s: number; a: number; c: string }[]), total = defs.reduce((s, d) => s + d.n, 0), area = (x1 - x0 + 2 * pad) * (y1 - y0 + 2 * pad), tries = Math.round(area * 5);
    for (let i = 0; i < tries; i++) {
      let r = rng.next() * total, k = 0; while ((r -= defs[k].n) > 0 && k < defs.length - 1) k++;
      const d = defs[k], [s0, s1] = d.size ?? [0.85, 1.15], s = s0 + (s1 - s0) * rng.next(), x = rng.range(x0 - pad, x1 + pad), y = rng.range(y0 - pad, y1 + pad), a = rng.range(-0.5, 0.5), tint = d.tint ? rng.pick(d.tint) : '#ffffff', R = d.r * s;
      if (this.land.d(x, y) > -R * 0.75 - (sea ? 0.3 : 0.1) || this.lane(x, y) < R + 0.32 || [...ponds, ...gaps].some((p) => p.d(x, y) < R + 0.1)) continue;
      if (spots.some((q) => hypot(q.x - x, q.y - y) < q.r + R)) continue;
      let hides = false; for (let u = 0.2; u < d.tall * s * 0.85; u += 0.25) if (this.lane(x, y + u) < 0.05 || this.lane(x - R * 0.6, y + u) < 0.05 || this.lane(x + R * 0.6, y + u) < 0.05) { hides = true; break; }
      if (hides || (d.tall > 0.3 && hypot(x - c.def.cup[0], y - c.def.cup[1]) < 1.7) || this.blocked(x, y, R)) continue;
      spots.push({ x, y, r: R }); lists[k].push({ x, y, s, a, c: tint });
      if (T.lamp && d.tall === 1.5 && this.lamps.length < 6) this.lamps.push([x, h(x, y) + 1.2 * s, -y]);
    }
    lists.forEach((l, k) => {
      if (!l.length) return;
      const p = new Brush(); defs[k].paint(p);
      const inst = new THREE.InstancedMesh(p.geometry(), this.stage.toy, l.length), o = new THREE.Object3D();
      l.forEach((q, i) => { o.position.set(q.x, h(q.x, q.y) - 0.02, -q.y); o.rotation.set(0, q.a, 0); o.scale.setScalar(q.s); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); inst.setColorAt(i, new THREE.Color(q.c)); });
      inst.frustumCulled = false; this.root.add(inst);
    });
  }

  /* ------------------------------------------------ life */

  poke(index: number) { this.models[index]?.poke?.(); }
  cheer() { this.party = 2.6; }
  takeCoin(i: number) { this.coins[i].visible = false; }
  showCoins(taken: number) { this.coins.forEach((m, i) => (m.visible = !(taken & (1 << i)))); }

  update(w: World, dt: number, alpha: number) {
    const t = (w.s.tick + alpha) / 60;
    this.life.update(dt);
    for (const m of this.models) m?.update?.(t, dt, w.s.flags ?? 0, w.s.bags ?? 0);
    for (const { group, deck, mat } of this.decks) {
      const [px, py] = deck.def.pivot ?? [0, 0], m = deck.def.move?.(t);
      group.position.set(px + (m?.x ?? 0), m?.h ?? 0, -py - (m?.y ?? 0)); group.rotation.y = m?.turn ?? 0;
      if (deck.by && mat) {
        // A drawbridge hangs from the far bank until its switches are down.
        const down = ((w.s.flags ?? 0) & deck.by) === deck.by ? 1 : 0, far = deck.shape.box[3], h = deck.h(0, far), k = (group.userData.k = (group.userData.k ?? down) + (down - (group.userData.k ?? down)) * min(1, dt * 4)), a = (1 - k) * 1.25;
        mat.uniforms.uAlpha.value = 1; group.rotation.x = -a; group.position.set(0, h - h * cos(a) + far * sin(a), -far + far * cos(a) + h * sin(a)); continue;
      }
      if (deck.def.on && mat) { const on = deck.def.on(t), last = !deck.def.on(t + 0.7), next = deck.def.on(t + 0.4); mat.uniforms.uAlpha.value = on ? (last && sin(t * 40) > 0 ? 0.6 : 1) : next ? 0.4 : 0.14; group.position.y -= on ? (last ? 0.03 : 0) : 0.22; }
    }
    this.coins.forEach((m, i) => { m.rotation.y = t * 2.4 + i; });
    for (const { patch, keys } of this.keys) { const on = w.ball.ground && patch.shape.d(w.ball.x, w.ball.y) < 0; keys.forEach(({ m, h }, i) => { m.position.y += ((on && w.s.key === i ? h - 0.035 : h) - m.position.y) * min(1, dt * 22); }); }
    const b = w.ball, d = hypot(b.x - this.course.def.cup[0], b.y - this.course.def.cup[1]);
    this.near += ((d < 1.7 || w.s.mode === 'cup' ? 1 : 0) - this.near) * min(1, dt * 7);
    this.flag.children[0].position.y = this.near * 1.1; this.cloth.position.y = this.near * 1.1;
    this.cloth.rotation.y = 0.35 * sin(t * 2.1) - 0.15; this.cloth.scale.y = 1 + 0.06 * sin(t * 5);
    this.party = max(0, this.party - dt);
    for (const c of this.crowd) { const j = this.party > 0 ? abs(sin(t * 7 + c.k * 6)) * 0.45 * min(1, this.party) : this.near * abs(sin(t * 4 + c.k * 6)) * 0.07; c.m.position.y = c.y + j; const q = this.party > 0 ? 0.12 * sin(t * 14 + c.k * 6) : 0.02 * sin(t * 2 + c.k * 9); c.m.scale.set(1 - q * 0.6, 1 + q, 1 - q * 0.6); }
  }

  dispose() { this.life.dispose(); this.root.removeFromParent(); this.root.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); if (m.material && m.material !== this.stage.toy) (m.material as THREE.Material).dispose(); if (o instanceof THREE.InstancedMesh) o.dispose(); }); }
}
