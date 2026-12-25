import { Atlas, Renderer, TAU, clamp, damp, hash2, lerp, rgb, type Rgb } from '@kit';
import { T, mid, route, type Kind } from '../sim/level';
import { TRAITS, World, flies, isStatue, type Ev, type Guard } from '../sim/world';
import { TREATS } from '../data/leckereien';
import { Held } from './held';
import { LIFT, LOOKS, furnish, paint, type Piece } from './paint';

const C = { cream: rgb('#fff3df'), ink: rgb('#2b1d33'), gold: rgb('#ffd35c'), warm: rgb('#ffe9a8'), orange: rgb('#ff9f3a'), red: rgb('#ff5a5f'), pink: rgb('#ff9fb8'), blue: rgb('#8fd0ff'), white: [1, 1, 1] as Rgb, dust: rgb('#d9c3a8'), green: rgb('#9fe08a') };
interface Bit { x: number; y: number; vx: number; vy: number; g: number; t: number; life: number; c: Rgb; s: number; add?: boolean }
interface Wave { x: number; y: number; r: number; t: number; loud: boolean }
interface Note { s: string; x: number; y: number; t: number; c: Rgb }
/** Somebody who only stands around, for the restaurant. */
export interface Extra { sheet: string; x: number; y: number; clip?: string; heading?: number; phase?: number; treat?: string }
export interface Shown {
  /** Where the camera looks when nobody plays. */
  focus?: { x: number; y: number; /** CSS pixels of a headline above. */ above: number }; hud: boolean; aim: { x: number; y: number } | null; extras?: Extra[]; stick?: { x: number; y: number; kx: number; ky: number; run: boolean } | null;
  /** CSS pixels of a menu at the bottom. */
  below?: number; pose?: 'cheer' | 'idle' | null; fade?: number;
}

export class View {
  readonly held: Held; cup = 0; time = 0; shake = 0;
  camX = 0; camY = 0; private snap = true;
  private level: World['level'] | null = null; private look = 0; private pieces: Piece[] = []; private bits: Bit[] = []; private waves: Wave[] = []; private notes: Note[] = [];
  private seeThrough = new Map<Piece, number>(); private ways: { x: number; y: number }[][] = []; private squash = 0; private wobble = 0; private faceT = 0; private moteT = 0;
  safe = { top: 0, right: 0, bottom: 0, left: 0 }; css = 2;

  constructor(readonly r: Renderer, readonly atlas: Atlas) { this.held = new Held(r, atlas); }

  enter(w: World, look = w.def.floor) {
    if (this.level !== w.level || this.look !== look) {
      this.level = w.level; this.look = look; this.r.setImage('raum', paint(w.level, look)); this.pieces = furnish(w.level, look);
    }
    this.seeThrough.clear(); this.bits = []; this.waves = []; this.notes = []; this.snap = true;
    // The rounds as dots, for a good nose.
    this.ways = w.def.guards.map((g) => {
      const R = route(g).map((p) => w.level.points[p.at]), out: { x: number; y: number }[] = [];
      if (R.length < 2) return out;
      R.forEach((p, i) => { const q = R[(i + 1) % R.length]; if (flies(g.k)) { const d = Math.hypot(q.x - p.x, q.y - p.y); for (let k = 0; k < d; k += 8) out.push({ x: lerp(p.x, q.x, k / d), y: lerp(p.y, q.y, k / d) }); return; } let a = p; for (const n of w.way(p.x, p.y, q.x, q.y) ?? []) { const b = mid(n, w.level.w); out.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, b); a = b; } });
      return out;
    });
  }

  /* ------------------------------------------------------------ what happened */
  private puff(x: number, y: number, n: number, c: Rgb, v = 26, more: Partial<Bit> = {}) { for (let i = 0; i < n && this.bits.length < 260; i++) { const a = Math.random() * TAU, q = v * (0.4 + Math.random() * 0.8); this.bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q * 0.7 - 8, g: 30, t: 0, life: 0.35 + Math.random() * 0.4, c, s: Math.random() < 0.4 ? 2 : 1, ...more }); } }
  note(s: string, x: number, y: number, c: Rgb = C.cream) { this.notes.push({ s, x, y, t: 0, c }); }
  on(e: Ev) {
    switch (e.t) {
      case 'laut': if ((e.r ?? 0) > 26) this.waves.push({ x: e.x, y: e.y, r: e.r!, t: 0, loud: (e.r ?? 0) > 80 }); break;
      case 'tapp': this.puff(e.x, e.y + 3, 2, C.dust, 12); break;
      case 'platsch': this.puff(e.x, e.y + 2, 6, C.blue, 26, { g: 90 }); break;
      case 'knarz': this.puff(e.x, e.y + 2, 3, C.gold, 14); this.note('knarz', e.x, e.y - 18, C.gold); break;
      case 'mampf': this.squash = 1; this.puff(e.x, e.y - 6, 7, C.warm, 30); break;
      case 'voll': if (!this.notes.length) this.note('Backen voll!', e.x, e.y - 26, C.pink); break;
      case 'abladen': this.puff(e.x, e.y - 8, 18, C.gold, 46, { add: true }); this.squash = 1; this.note(`+${e.n}`, e.x, e.y - 26, C.gold); break;
      case 'spuck': case 'fiep': this.squash = 0.8; if (e.t === 'fiep') this.note('fiep!', e.x, e.y - 26); break;
      case 'plopp': this.puff(e.x, e.y, 6, C.cream, 22); break;
      case 'becher': this.wobble = 1; this.puff(e.x, e.y + 2, 8, C.dust, 24); break;
      case 'becherweg': this.puff(e.x, e.y - 6, 5, C.cream, 24); break;
      case 'loch': case 'lochraus': this.puff(e.x, e.y, 9, C.dust, 26); break;
      case 'tuer': this.puff(e.x, e.y, 14, C.dust, 36); this.shake = 2; break;
      case 'knopf': this.puff(e.x, e.y, 8, C.green, 26, { add: true }); break;
      case 'klick': this.note('klick!', e.x, e.y - 18, C.green); this.puff(e.x, e.y - 6, 8, C.green, 28, { add: true }); break;
      case 'gesehen': this.shake = 3; this.puff(e.x, e.y - 24, 10, C.red, 40, { add: true }); break;
      case 'erwischt': this.shake = 5; this.puff(e.x, e.y - 6, 18, C.cream, 52); break;
      case 'zurueck': this.puff(e.x, e.y, 14, C.dust, 34); this.snap = false; break;
      case 'schrei': this.note(e.k === 'zwerg' ? 'TRÜÜÜT!' : 'KRAAAH!', e.x, e.y - 34, C.red); break;
      case 'quak': this.note('quak', e.x, e.y - 14, C.gold); break;
      case 'ring': this.note('rrring', e.x, e.y - 16, C.gold); break;
      case 'schnueff': this.note('schnüff', e.x, e.y - 20); break;
      case 'scheu': if (Math.random() < 0.2) this.note('huch', e.x, e.y - 26, C.blue); break;
      case 'knopfglueck': this.note('Glück gehabt!', e.x, e.y - 28, C.green); this.puff(e.x, e.y - 10, 16, C.green, 44, { add: true }); break;
      case 'sturz': this.puff(e.x, e.y, 14, C.dust, 40); this.shake = 2; break;
    }
  }

  /* ------------------------------------------------------------ light cones */
  private rays = new Float32Array(100);
  /** Fills what somebody can see, row by row, so it ends exactly at walls. */
  private cone(w: World, g: Guard) {
    const { r } = this, s = TRAITS[g.k], hot = g.mood === 'jagt' || g.mood === 'ruft', c = hot ? C.red : g.sure > 0.02 || g.mood !== 'ruhig' ? C.orange : flies(g.k) ? (g.k === 'geist' ? C.blue : rgb('#c9b8ff')) : C.warm, far = w.sight(g), a = hot ? 0.34 : 0.2 + g.sure * 0.12 + (g.mood !== 'ruhig' ? 0.06 : 0);
    if (w.blind(g)) return;
    if (s.half > 3) {
      const x = Math.round(g.x), y = Math.round(g.y);
      r.ring(x, y, far, far, c, 0.5, 1.5); r.disc(x, y, far, far, c, a * 0.6);
      return;
    }
    const full = w.def.dark ? s.sight : far, n = Math.max(12, Math.min(99, Math.ceil(s.half * 2 * full * 0.6))), x0 = g.x, y0 = g.y;
    for (let i = 0; i <= n; i++) this.rays[i] = w.ray(x0, y0, g.h - s.half + (i / n) * s.half * 2, full);
    const cos = Math.cos(g.h), sin = Math.sin(g.h), L = Math.floor(Math.max(x0 - full, r.camX)), R = Math.ceil(Math.min(x0 + full, r.camX + r.width)), top = Math.floor(Math.max(y0 - full, r.camY)), bot = Math.ceil(Math.min(y0 + full, r.camY + r.height)), pulse = (this.time * 22) % 16;
    for (let y = top; y < bot; y++) {
      let from = -1, kind = 0;
      for (let x = L; x <= R; x++) {
        const dx = x + 0.5 - x0, dy = y + 0.5 - y0, f = dx * cos + dy * sin; let k = 0;
        if (x < R && f > 0) {
          const d = Math.hypot(dx, dy), t = Math.atan2(dy * cos - dx * sin, f);
          if (d < full && Math.abs(t) < s.half) {
            const i = ((t + s.half) / (2 * s.half)) * n, q = this.rays[Math.round(i)];
            if (d < q && (d < far || w.bright(x, y))) k = Math.abs(t) > s.half - 1.1 / Math.max(6, d) || (d > far - 1.6 && d < far) ? 3 : d < full * 0.42 ? 2 : (d - pulse + 32) % 16 < 1.4 ? 2 : 1;
          }
        }
        if (k !== kind) { if (kind) r.rectAt(from - r.camX, y - r.camY, x - from, 1, c, kind === 3 ? a * 1.9 : kind === 2 ? a * 1.25 : a * 0.75); from = x; kind = k; }
      }
    }
  }

  private guardClip(g: Guard): [string, number] {
    if (g.mood === 'aus') return ['aus', 0];
    if (g.asleep && g.mood === 'ruhig') return ['sleep', this.time + g.n];
    if (g.mood === 'ruft') return ['ruf', this.time];
    if (g.mood === 'stutzt') return ['huh', this.time];
    if (g.mood === 'jagt') return ['run', this.time];
    if (g.mood === 'spur') return ['spur', this.time];
    return g.moving && !flies(g.k) && g.k !== 'robo' ? ['walk', this.time * (g.mood === 'hin' ? 1.35 : 1)] : ['idle', this.time + g.n * 0.7];
  }

  draw(w: World, dt: number, alpha: number, o: Shown) {
    const { r, atlas } = this, h = w.hero, L = w.level, K = LOOKS[this.look];
    this.time += dt;
    const hx = lerp(h.px, h.x, alpha), hy = lerp(h.py, h.y, alpha), g0 = h.grabbed > 0 ? w.guards[h.grabber] : null;

    /* camera: a little ahead of where Bommel goes, never far outside of the flat */
    const W = L.w * T, H = L.h * T, below = (o.below ?? 0) / this.css, vh = r.height - below, fx = o.focus?.x ?? (g0 ? g0.x : hx + h.vx * 0.32), fy = o.focus?.y ?? (g0 ? g0.y : hy + h.vy * 0.36);
    // On a phone held upright the thumb covers the lower third, so Bommel stays a bit above the middle and the last row can rise above the buttons.
    const wantX = W + 12 < r.width ? (W - r.width) / 2 : clamp(fx - r.width / 2, -6, W - r.width + 6), sideways = r.width > r.height, minY = -LIFT - this.safe.top - 44, maxY = H - vh + (sideways ? 10 : 150 / this.css), wantY = maxY < minY ? (sideways ? (minY + maxY) / 2 : minY + (maxY - minY) * 0.3) : clamp(fy - vh * (sideways ? 0.5 : 0.44), minY, maxY);
    const k = this.snap ? 1e6 : 5; this.camX = damp(this.camX, wantX, k, dt); this.camY = damp(this.camY, o.focus ? o.focus.y - (o.focus.above / this.css + vh) / 2 : wantY, k, dt); this.snap = false;
    this.shake = Math.max(0, this.shake - dt * 14);
    r.begin(this.camX + (this.shake ? Math.sin(this.time * 70) * this.shake * 0.6 : 0), this.camY + (this.shake ? Math.cos(this.time * 57) * this.shake * 0.6 : 0));

    r.image('raum', 0, 0, W, H + LIFT, 0, -LIFT);

    /* things that lie flat */
    for (const p of L.plates) { const q = mid(p.i, L.w), down = w.open.includes(p.key), c = p.key === 'D' ? rgb('#e0a06a') : rgb('#7fb8d9'); r.disc(q.x, q.y + 1, 7, 5.5, C.ink, 0.6); r.disc(q.x, q.y - (down ? 0 : 2), 6, 4.6, c); if (!down) r.disc(q.x - 1, q.y - 3, 3, 2, C.white, 0.45 + Math.sin(this.time * 4) * 0.2); }
    for (const s of L.switches) { const q = mid(s.i, L.w), on = w.lit[s.lamp]; r.rect(q.x, q.y + 0.5, 13, 10, C.ink, 0.7); r.rect(q.x, q.y - 0.5, 11, 8, C.cream); r.rect(q.x + (on ? 2.5 : -2.5), q.y - 0.5, 4, 6, on ? C.gold : rgb('#8a7fa8')); }
    if (w.has('nase') && o.hud) this.ways.forEach((p, n) => { const c = [C.gold, C.blue, C.pink, C.green, C.orange][n % 5]; p.forEach((q, i) => { if ((i + Math.floor(this.time * 4)) % 3) r.rect(q.x, q.y, 2, 2, c, 0.55); }); });
    if (w.guards.some((g) => g.k === 'dackel')) for (const p of w.trail) { const a = clamp(1 - (w.time - p.t) / 6); if (a > 0) r.disc(p.x, p.y + 2, 1.6, 1.2, C.cream, a * 0.5); }
    for (const t of w.treats) if (t.state === 'zuhause' ? false : t.state === 'da') r.disc(t.x, t.y + 3, 5, 2.4, C.ink, 0.25);

    /* everything that stands, back to front */
    const list: { y: number; f: () => void }[] = [], put = (y: number, f: () => void) => list.push({ y, f }), spr = (sheet: string, clip: string, t: number, x: number, y: number, heading?: number, opt: Parameters<Renderer['sprite']>[3] = {}) => { const l = atlas.look(sheet, clip, t, heading); r.sprite(l.frame, x, y, { flip: l.flip, ...opt }); };
    const at = w.index(hx, hy);
    for (const p of this.pieces) {
      const inside = p.hide && h.grabbed <= 0 && p.tiles.includes(at) && o.hud, a = damp(this.seeThrough.get(p) ?? 1, inside ? 0.42 : 1, 14, dt); this.seeThrough.set(p, a);
      put(p.y, () => { r.disc(p.x, p.y - 2, p.w * 8, 3, C.ink, 0.25 * a); spr(p.sheet, 'idle', 0, p.x, p.y, undefined, { alpha: a }); });
    }
    for (const d of L.doors) if (!w.open.includes(d.key)) { const q = mid(d.i, L.w); put(q.y + 7, () => spr(d.key === 'D' ? 'tuer' : 'tuer2', 'idle', 0, q.x, q.y + 8)); }
    L.lamps.forEach((i, n) => { const q = mid(i, L.w), on = w.lit[n]; put(q.y + 6, () => { r.disc(q.x, q.y + 4, 6, 2.5, C.ink, 0.3); spr('lampe', on ? 'an' : 'aus', 0, q.x, q.y + 5); }); });
    L.clocks.forEach((i, n) => { const q = mid(i, L.w), t = w.clockT[n]; put(q.y + 4, () => { r.disc(q.x, q.y + 3, 5, 2.4, C.ink, 0.3); spr('uhr', t > 0 && t <= 4 ? 'ring' : 'idle', this.time, q.x, q.y + 4 - (t > 4 ? Math.abs(Math.sin(t * 9)) : 0)); }); });
    for (const d of w.ducks) put(d.y + 4, () => { r.disc(d.x, d.y + 3, 5, 2.4, C.ink, 0.3); spr('ente', d.t > 0 ? 'geh' : 'idle', this.time, d.x, d.y + 4, d.vx || d.vy ? Math.atan2(d.vy, d.vx) : Math.PI / 2); });
    w.treats.forEach((t, n) => { if (t.state === 'da') { const bob = Math.sin(this.time * 2.6 + n * 1.7) * 1.2; put(t.y + 3, () => { if (t.order) { r.ring(t.x, t.y + 3, 9 + Math.sin(this.time * 3) * 1.5, 5, C.gold, 0.7, 1.5); } r.sprite(this.treat(t.id), t.x, t.y + 2 + bob); }); } });
    for (const e of o.extras ?? []) put(e.y, () => { if (e.treat) { r.sprite(this.treat(e.treat), e.x, e.y); return; } r.disc(e.x, e.y, 9, 3, C.ink, 0.3); spr(e.sheet, e.clip ?? 'idle', this.time + (e.phase ?? 0), e.x, e.y, e.heading); });

    for (const g of w.guards) {
      const x = lerp(g.px, g.x, alpha), y = lerp(g.py, g.y, alpha), [clip, t] = this.guardClip(g), owl = g.k === 'eule', ghost = g.k === 'geist', lift = owl ? (g.mood === 'jagt' && g.t > 0.75 ? lerp(42, 6, clamp((g.t - 0.75) * 2.4)) : g.mood === 'schaut' ? 14 : 42) + Math.sin(this.time * 2) * 2 : 0;
      put(owl ? 9999 : y + 5, () => {
        if (owl) { r.disc(x, y, 15, 9, C.ink, 0.42); r.disc(x - 13, y - 2 + Math.sin(this.time * 6) * 2, 9, 4, C.ink, 0.36); r.disc(x + 13, y - 2 + Math.sin(this.time * 6) * 2, 9, 4, C.ink, 0.36); }
        else r.disc(x, y + 3, g.k === 'robo' ? 12 : isStatue(g.k) ? 8 : 10, 4, C.ink, ghost ? 0.14 : 0.32);
        spr(g.k, clip, t, x, y + 5 - lift, g.h, { alpha: ghost ? 0.82 : 1 });
        if (h.grabbed > 0 && h.grabber === g.n && h.grabbed < 1.9) { const l = atlas.look('bommel0', 'ouch', this.time, Math.PI / 2), q = Math.cos(g.h) * 12; this.held.draw(l, x + q, y - 4 - lift - Math.abs(Math.sin(this.time * 9)) * 2); }
      });
    }

    /* Bommel */
    const n = h.cheeks.length, full = n === 0 ? 0 : n < 3 ? 1 : n < 6 ? 2 : 3;
    this.squash = Math.max(0, this.squash - dt * 5); this.wobble = Math.max(0, this.wobble - dt * 3);
    if (!(h.grabbed > 0 && h.grabbed < 1.9) && h.hole <= 0 && (o.hud || o.pose)) put(hy + 4.5, () => {
      r.disc(hx, hy + 3, h.cup ? 9 : 7, 3, C.ink, 0.34);
      if (h.cup) {
        const go = h.vx || h.vy, l = atlas.look(`becher${this.cup}`, 'idle', 0), drop = this.wobble * this.wobble * 12;
        if (go) for (const s of [-1, 1]) r.disc(hx + s * 4, hy + 4 + Math.max(0, Math.sin(this.time * 16 + s)) * -1.5, 2, 1.4, C.pink);
        r.sprite(l.frame, hx, hy + 4 - drop - (go ? Math.abs(Math.sin(this.time * 12)) * 1.6 : 0), { rot: go ? Math.sin(this.time * 12) * 0.09 : this.wobble * Math.sin(this.time * 24) * 0.12 });
        // Two eyes under the rim while nobody is near.
        if (!go && drop < 1 && (this.time % 3.4) > 0.16) for (const s of [-1, 1]) { r.rect(hx + s * 3, hy + 1.5, 2, 2, C.ink); }
        return;
      }
      const moving = h.vx || h.vy, clip = o.pose ?? (h.grabbed > 0 ? 'ouch' : this.flown(w) ? 'spit' : moving ? (h.run ? 'run' : 'sneak') : 'idle'), sq = Math.sin(this.squash * Math.PI) * 0.16, blink = h.safe > 0 && Math.floor(this.time * 12) % 2;
      const l = atlas.look(`bommel${full}`, clip, clip === 'spit' ? this.faceT : this.time, h.h);
      this.held.draw(l, hx, hy + 5, { sx: 1 + sq, sy: 1 - sq, alpha: blink ? 0.5 : 1 });
    });
    this.faceT += dt;
    for (const f of w.flights) { const x = lerp(f.x0, f.x1, f.t), y = lerp(f.y0, f.y1, f.t), z = Math.sin(f.t * Math.PI) * 26 + 6 * (1 - f.t); put(y + 4, () => { r.disc(x, y + 2, 4, 2, C.ink, 0.3); if (f.item < 0) r.disc(x, y - z, 3, 3, C.blue); else r.sprite(this.treat(w.treats[f.item].id), x, y - z + 3, { rot: f.t * 7 }); }); }
    list.sort((a, b) => a.y - b.y).forEach((q) => q.f());

    /* light */
    if (o.hud || o.pose) r.light(hx, hy - 6, w.def.dark ? 62 : 74, [1, 0.86, 0.66], w.def.dark ? 0.62 : 0.42, 0.6);
    r.light(L.home.x, L.home.y - 10, 44, [1, 0.74, 0.4], 0.95 + Math.sin(this.time * 7) * 0.05, 0.6);
    L.lamps.forEach((i, m) => { if (w.lit[m]) { const q = mid(i, L.w); r.light(q.x, q.y - 12, 92, K.lamp, 1.15, 0.6); } });
    if (this.look === 6) for (const [x, y] of [[0.2, 0.34], [0.8, 0.34], [0.5, 0.7]]) r.light(W * x, H * y, 96, K.lamp, 0.85 + Math.sin(this.time * 6 + x * 9) * 0.05, 0.7);
    for (const g of w.guards) if (g.k === 'geist') r.light(g.x, g.y - 8, 40, [0.6, 0.75, 1], 0.6); else if (g.k === 'robo' && g.mood !== 'aus') r.light(g.x + Math.cos(g.h) * 12, g.y + Math.sin(g.h) * 12 - 4, 26, [0.4, 1, 0.9], 0.5);
    for (const t of w.treats) if (t.order && t.state === 'da') r.light(t.x, t.y - 4, 34, [1, 0.8, 0.4], 0.6 + Math.sin(this.time * 3) * 0.12);

    /* on top */
    r.onTop(() => {
      if (o.hud) for (const g of w.guards) this.cone(w, g);
      for (const v of this.waves) { v.t += dt * 1.6; const a = 1 - v.t; if (a > 0) { const q = v.r * (0.25 + 0.75 * (1 - (1 - v.t) ** 2)); r.ring(v.x, v.y, q, q * 0.86, v.loud ? C.orange : C.cream, a * (v.loud ? 0.5 : 0.28), 1.5); } }
      if (o.aim) { const p = w.landing(o.aim.x, o.aim.y); r.ring(p.x, p.y, 96, 83, C.gold, 0.22, 1.5); for (let i = 1; i < 9; i++) { const t = i / 9; r.disc(lerp(hx, p.x, t), lerp(hy, p.y, t) - Math.sin(t * Math.PI) * 26 - 4 * (1 - t), 1.6, 1.6, C.gold, 0.9); } }
      for (const b of this.bits) if (b.add) r.rect(b.x, b.y, b.s + 1, b.s + 1, b.c, 1 - b.t / b.life);
      // Dust in the moonlight.
      for (let i = 0; i < 26; i++) { const x = (hash2(i, 1) * (W + 40) + this.time * (3 + hash2(i, 4) * 5)) % W, y = hash2(i, 2) * H + Math.sin(this.time * 0.6 + i) * 9; r.rect(x, y, 1, 1, this.look === 4 ? C.green : C.warm, 0.25 + 0.25 * Math.sin(this.time * 1.7 + i * 2)); }
    }, true);
    r.onTop(() => {
      if (o.aim) { const p = w.landing(o.aim.x, o.aim.y); r.ring(p.x, p.y, 7, 5, C.gold, 1, 2); }
      for (const b of this.bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += b.g * dt; b.vx *= 1 - dt * 2.4; if (!b.add) r.rect(Math.round(b.x), Math.round(b.y), b.s, b.s, b.c, clamp((1 - b.t / b.life) * 1.6)); }
      if (o.hud) for (const g of w.guards) this.mood(g, lerp(g.px, g.x, alpha), lerp(g.py, g.y, alpha));
      for (const q of this.notes) { q.t += dt; const a = clamp((1.1 - q.t) * 3); if (a > 0) r.text(q.s, q.x, q.y - q.t * 13, { color: q.c, alpha: a }); }
      if (o.stick) this.stick(o.stick);
    });
    this.bits = this.bits.filter((b) => b.t < b.life); this.waves = this.waves.filter((v) => v.t < 1); this.notes = this.notes.filter((q) => q.t < 1.1);
    const dark = w.def.dark ? 0.52 : 1;
    r.end({ ambient: K.ambient.map((v) => v * dark) as unknown as Rgb, vignette: w.def.dark ? 0.5 : 0.3, haze: [0.05, 0.035, 0.03], clear: rgb('#1d1430'), fade: o.fade ?? 0, fadeTo: rgb('#1d1430') });
  }
  private flown(w: World) { const f = w.flights.at(-1); if (f && f.t < 0.6) { this.faceT = f.t * 0.45; return true; } return false; }
  treat(id: string) { return this.atlas.json.sheets.lecker.clips.idle.frames[0][Math.max(0, TREATS.indexOf(id as never))]; }

  /** Question mark, exclamation mark, sleep, and how sure somebody is. */
  private mood(g: Guard, x: number, y: number) {
    const { r } = this, top = y - ({ katze: 34, robo: 20, papagei: 38, dackel: 26, zwerg: 38, eule: 62, geist: 32 } as Record<Kind, number>)[g.k];
    if (g.mood === 'aus') { const n = Math.ceil(7 - g.t); r.text('z', x + 5, top + 4 - (this.time % 1) * 5, { color: C.cream, alpha: 0.8 }); for (let i = 0; i < n; i++) r.rect(x - 9 + i * 3, top + 13, 2, 2, C.green, 0.9); return; }
    if (g.asleep && g.mood === 'ruhig') { const t = (this.time * 0.6 + g.n * 0.4) % 1; r.text('z', x + 8 + t * 5, top + 12 - t * 12, { color: C.cream, alpha: 1 - t }); r.text('z', x + 5 + ((t + 0.5) % 1) * 5, top + 12 - ((t + 0.5) % 1) * 12, { color: C.cream, alpha: 1 - ((t + 0.5) % 1), scale: 1 }); return; }
    const hot = g.mood === 'jagt' || g.mood === 'ruft', huh = g.mood === 'stutzt' || g.mood === 'hin' || g.mood === 'schaut' || g.mood === 'spur';
    if (!hot && !huh && g.sure < 0.03) return;
    const pop = hot ? 1 + Math.max(0, 0.4 - g.t) * 1.4 : 1, c = hot ? C.red : g.sure > 0.6 ? C.orange : C.gold;
    const edge = x < r.camX + 6 || x > r.camX + r.width - 6 || top < r.camY + 4 || y > r.camY + r.height - 4, X = clamp(x, r.camX + 9, r.camX + r.width - 9), Y = clamp(top, r.camY + this.safe.top + 46, r.camY + r.height - 14);
    r.disc(X, Y, 8 * pop, 8 * pop, C.ink, 0.85); r.disc(X, Y, 6.6 * pop, 6.6 * pop, c, edge ? 1 : 0.28);
    if (!hot && g.sure > 0) { const f = clamp(g.sure), q = 6.6; for (let v = 0; v < 13; v++) { const yy = 6 - v; if (v / 13 > f) break; const ww = Math.sqrt(Math.max(0, q * q - yy * yy)); r.rectAt(Math.round(X - ww) - r.camX, Math.round(Y) + yy - r.camY, Math.round(ww * 2), 1, c, 0.95); } } else if (hot) r.disc(X, Y, 6.6 * pop, 6.6 * pop, c);
    if (hot) { r.rect(X, Y - 1.5, 2, 6, C.white); r.rect(X, Y + 4, 2, 2, C.white); } else r.text('?', X + 0.5, Y, { color: C.white, scale: 1 });
  }
  private stick(s: NonNullable<Shown['stick']>) {
    const { r } = this, q = 56 / this.css, x = s.x + r.camX, y = s.y + r.camY, c = s.run ? C.orange : C.cream;
    r.ring(x, y, q, q, c, s.run ? 0.5 : 0.22, 1.5); r.ring(x, y, q * 0.7, q * 0.7, C.cream, s.run ? 0.15 : 0.4, 1.5); r.disc(s.kx + r.camX, s.ky + r.camY, q * 0.32, q * 0.32, c, 0.55);
  }
  destroy() { this.r.destroy(); }
}
