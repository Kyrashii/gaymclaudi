import type { BossKind } from './level';
import type { World } from './world';

export interface Arena { x0: number; x1: number; floor: number }
export const BOSS_NAMES: Record<BossKind, string> = { toaster: 'Röstbert', summsel: 'Königin Summsel', gustl: 'Gletscher-Gustl', espresso: 'Graf Espresso', baiser: 'Baronin Baiser' };

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Shared by all of them: hearts, rage in three steps, and the moment in which they can be hit. */
export abstract class Boss {
  vx = 0; vy = 0; face: 1 | -1 = -1;
  mode = 'schlaf'; t = 0; n = 0; age = 0;
  hp: number;
  awake = false; open = false;
  /** Flashes after a hit. */
  hurt = 0; dying = 0;
  /** Touching it does no harm while it is open and for a moment after, so nobody gets bitten by surprise. */
  private mild = 0;
  abstract w: number; abstract tall: number;
  constructor(readonly kind: BossKind, public x: number, public y: number, readonly arena: Arena, readonly maxHp: number) { this.hp = maxHp; }
  /** 0, 1, 2: they speed up twice. */
  get rage() { return this.hp > (this.maxHp * 2) / 3 ? 0 : this.hp > this.maxHp / 3 ? 1 : 2; }
  protected go(mode: string) { this.mode = mode; this.t = 0; this.open = false; }

  step(w: World, dt: number) {
    this.age += dt; this.t += dt; this.hurt -= dt;
    if (this.dying > 0) { this.dying += dt; this.vy += 300 * dt; if (this.dying > 2.4) w.win(); return; }
    if (!this.awake) { if (w.hero.x > this.arena.x0 + 26) { this.awake = true; this.go('auf'); w.tell('bosswake', this.x, this.y, 0, this.kind); } return; }
    if (this.mode === 'auf') { this.rise(dt); if (this.t > 1.5) this.next(w); return; }
    if (w.phase !== 'play') return;
    this.act(w, dt);
    this.mild = this.open ? 0.6 : this.mild - dt;
    if (this.hurt <= 0 && w.strike(this, this.open, this.mild <= 0)) {
      this.hp--; this.hurt = 0.7; this.open = false;
      w.tell('bosshit', this.x, this.y - this.tall / 2, this.hp);
      if (this.hp <= 0) { this.dying = 0.001; w.shots = []; w.jets = []; w.puddles = []; w.terrain.flood = Infinity; w.gust = 0; w.safe = 9; w.tell('bossdown', this.x, this.y - this.tall / 2); return; }
      this.struck(w);
    }
  }
  protected rise(_dt: number) {}
  protected abstract act(w: World, dt: number): void;
  protected abstract next(w: World): void;
  protected struck(w: World) { this.next(w); }
  protected look(w: World) { this.face = w.hero.x < this.x ? -1 : 1; }
  /** Gravity; true in the moment of landing. */
  protected drop(dt: number, g = 820) { this.vy += g * dt; this.y += this.vy * dt; this.x = clamp(this.x + this.vx * dt, this.arena.x0 + this.w, this.arena.x1 - this.w); if (this.y < this.arena.floor || this.vy < 0) return false; this.y = this.arena.floor; this.vy = this.vx = 0; return true; }
}

/** A toaster that hops, then shoots its slices into the air and has to cool down. */
class Toaster extends Boss {
  w = 21; tall = 36; private slices = 0;
  protected next() { this.n = 0; this.go('duck'); }
  protected act(w: World, dt: number) {
    const r = this.rage;
    if (this.mode === 'duck') { this.look(w); if (this.t > 0.5 - r * 0.1) { this.go('hop'); this.vy = -300; this.vx = clamp((w.hero.x - this.x) / 0.74, -120 - r * 20, 120 + r * 20); } }
    else if (this.mode === 'hop') { if (this.drop(dt)) { w.tell('bossland', this.x, this.y); for (const d of [-1, 1]) w.shoot('welle', this.x + d * 20, this.y, d * (92 + r * 12), 0, { r: 6, life: 2.6 }); if (++this.n > 1 + (r > 1 ? 1 : 0)) { this.slices = 3 + r; this.go('glut'); w.tell('bosscast', this.x, this.y); } else this.go('duck'); } }
    else if (this.mode === 'glut') { if (this.t > 0.9) { this.go('werfen'); this.n = 0; } }
    else if (this.mode === 'werfen') {
      if (this.t > this.n * 0.26 && this.n < this.slices) {
        const { x0, x1, floor } = this.arena, aim = clamp(w.hero.x + w.hero.vx * 0.5 + (this.n % 2 ? 1 : -1) * Math.ceil(this.n / 2) * 42, x0 + 10, x1 - 10);
        w.shoot('toast', aim, floor - 230, 0, 60, { g: 330, r: 8, wait: 0.75 }); w.tell('shoot', this.x, this.y - 30, 0, 'toast'); this.n++;
      }
      if (this.n >= this.slices && this.t > this.slices * 0.26 + 0.5) { this.go('leer'); this.open = true; }
    } else if (this.mode === 'leer' && this.t > 2.7 - r * 0.3) this.next();
  }
  protected struck() { this.go('duck'); this.n = 0; this.t = -0.5; }
}

/** The wasp queen drops honey, calls her court and dives; the sting gets stuck. */
class Summsel extends Boss {
  w = 17; tall = 34; private aim = 0; private turn = 0; private dives = 0;
  private get high() { return this.arena.floor - 104; }
  protected rise(dt: number) { this.y += (this.high - this.y) * Math.min(1, 3 * dt); }
  protected next(w: World) { this.n = 0; const k = this.turn++ % (this.rage ? 4 : 3); this.dives = this.rage; this.go(['honig', 'zielen', 'hof', 'stacheln'][this.rage ? k : [0, 1, 1][k]]); if (this.mode === 'hof') this.call(w); }
  private call(w: World) {
    w.tell('bosscast', this.x, this.y);
    w.foes = w.foes.filter((f) => !f.gone);
    for (const d of [-1, 1]) if (w.foes.length < 2) { const x = clamp(this.x + d * 70, this.arena.x0 + 60, this.arena.x1 - 60); w.foes.push({ kind: 'wespe', x, y: this.arena.floor - 40, vx: 0, vy: 0, face: 1, mode: 0, t: 0, age: d, hx: x, hy: this.arena.floor - 30, up: false, gone: false, squash: 0 }); }
  }
  private hover(w: World, dt: number, speed: number) {
    const { x0, x1 } = this.arena, mid = (x0 + x1) / 2, goal = mid + Math.sin(this.age * (0.9 + this.rage * 0.15)) * ((x1 - x0) / 2 - 30);
    this.x += clamp((goal - this.x) * 3, -speed, speed) * dt; this.y += (this.high + Math.sin(this.age * 3) * 7 - this.y) * Math.min(1, 3.5 * dt); this.look(w);
  }
  protected act(w: World, dt: number) {
    const r = this.rage;
    switch (this.mode) {
      case 'honig': this.hover(w, dt, 150); if (this.t > 0.5 + this.n * (0.55 - r * 0.08) && this.n < 3 + r) { this.n++; w.shoot('honig', this.x, this.y - 4, clamp((w.hero.x - this.x) * 0.5, -60, 60), -30, { g: 420, r: 6 }); w.tell('shoot', this.x, this.y, 0, 'honig'); } if (this.n >= 3 + r && this.t > 2.6) this.next(w); break;
      case 'hof': this.hover(w, dt, 150); if (this.t > 1.8) this.next(w); break;
      case 'stacheln': this.hover(w, dt, 60); if (this.t > 0.7 + this.n * 0.7 && this.n < 1 + r) { this.n++; const a0 = Math.atan2(w.hero.y - 8 - this.y + 15, w.hero.x - this.x); for (let i = -2; i <= 2; i++) w.shoot('stachel', this.x, this.y - 15, Math.cos(a0 + i * 0.38) * 105, Math.sin(a0 + i * 0.38) * 105, { r: 4, life: 3 }); w.tell('shoot', this.x, this.y, 0, 'stachel'); } if (this.t > 1.7 + r * 0.7) this.next(w); break;
      case 'zielen': { const go = clamp(w.hero.x, this.arena.x0 + 20, this.arena.x1 - 20); this.x += clamp((go - this.x) * 6, -190, 190) * dt; this.y += (this.high - 8 - this.y) * Math.min(1, 5 * dt); this.look(w); if (this.t > 0.95 - r * 0.15) { this.aim = this.x; this.go('halt'); w.tell('charge', this.x, this.y); } break; }
      case 'halt': this.x = this.aim + Math.sin(this.t * 70) * 1.2; if (this.t > 0.34) { this.go('sturz'); this.vy = 330; } break;
      case 'sturz': this.y += this.vy * dt; if (this.y >= this.arena.floor + 4) { this.y = this.arena.floor + 4; w.tell('bossland', this.x, this.y); if (this.dives-- > 0) this.go('hoch'); else { this.go('fest'); this.open = true; } } break;
      case 'fest': if (this.t > 2.4 - r * 0.25) this.go('hoch2'); break;
      case 'hoch': this.y -= 330 * dt; if (this.y < this.high) this.go('zielen'); break;
      case 'hoch2': this.y -= 190 * dt; if (this.y < this.high) this.next(w); break;
    }
  }
  protected struck() { this.go('hoch2'); }
}

/** Three scoops of ice cream. Every three hits one of them melts away. */
class Gustl extends Boss {
  w = 18; private turn = 0;
  get scoops() { return Math.max(1, Math.ceil(this.hp / 3)); }
  get tall() { return 16 + this.scoops * 15; }
  protected next() { this.n = 0; this.go(['werfen', 'sprung', 'rollen'][this.turn++ % 3]); }
  protected act(w: World, dt: number) {
    const r = this.rage, { x0, x1, floor } = this.arena;
    switch (this.mode) {
      case 'werfen': this.look(w); if (this.t > 0.7 + this.n * (0.62 - r * 0.1) && this.n < 2 + r) { this.n++; const dx = w.hero.x - this.x, T0 = 0.95; w.shoot('schnee', this.x + this.face * 12, this.y - this.tall + 12, dx / T0, -210, { g: 480, r: 7 }); w.tell('shoot', this.x, this.y, 0, 'schnee'); } if (this.t > 1.4 + (2 + r) * 0.6) this.next(); break;
      case 'sprung': this.look(w); if (this.t > 0.55) { this.go('luft'); this.vy = -330; this.vx = clamp((w.hero.x - this.x) / 0.8, -110, 110); w.tell('bosscast', this.x, this.y); } break;
      case 'luft': if (this.drop(dt)) {
        w.tell('bossland', this.x, this.y, 1);
        const many = 4 + r, off = w.rng.range(0, 30);
        for (let i = 0; i < many; i++) w.shoot('zapfen', clamp(x0 + 14 + off + (i * (x1 - x0 - 28)) / many, x0 + 8, x1 - 8), floor - 190, 0, 0, { g: 420, r: 5, wait: 0.75 + i * 0.12 });
        if (r > 0) for (const d of [-1, 1]) w.shoot('welle', this.x + d * 18, this.y, d * 110, 0, { r: 6, life: 2.4 });
        this.go('ruhe');
      } break;
      case 'ruhe': if (this.t > 1.5 - r * 0.2) this.next(); break;
      case 'rollen': this.look(w); if (this.t > 0.75) { this.go('kugel'); this.vx = this.face * (150 + r * 25); w.tell('charge', this.x, this.y); } break;
      case 'kugel': this.x += this.vx * dt; if (this.x < x0 + this.w || this.x > x1 - this.w) { this.x = clamp(this.x, x0 + this.w, x1 - this.w); w.tell('bossland', this.x, this.y); if (this.n++ < r) this.vx = -this.vx; else { this.go('duselig'); this.open = true; } } break;
      case 'duselig': if (this.t > 2.8 - r * 0.3) this.next(); break;
    }
  }
  protected struck() { if (this.hp % 3) { this.go('duselig'); this.open = true; this.t = 1.2; } else this.next(); }
}

/** The big machine: steam from the floor, a rain of beans, cups, and in the end a flood of cocoa. */
class Espresso extends Boss {
  w = 24; tall = 50; private turn = 0; private goal = 0;
  protected next(w: World) { this.n = 0; w.terrain.flood = Infinity; const plan = [['dampf', 'tassen', 'auf-klappe'], ['bohnen', 'dampf', 'auf-klappe', 'tassen', 'dampf', 'auf-klappe'], ['flut', 'auf-klappe', 'bohnen', 'dampf', 'auf-klappe']][this.rage]; this.go(plan[this.turn++ % plan.length]); if (this.mode === 'auf-klappe') { this.open = true; w.tell('bosscast', this.x, this.y, 1); } if (this.mode === 'flut') { w.tell('bosscast', this.x, this.y); } }
  protected act(w: World, dt: number) {
    const r = this.rage, { x0, x1, floor } = this.arena, wide = x1 - x0;
    const glide = () => { this.x += clamp((this.goal - this.x) * 2.5, -120, 120) * dt; this.look(w); };
    if (!this.goal) this.goal = this.x;
    switch (this.mode) {
      case 'dampf': {
        glide();
        if (this.t > 0.4 + this.n * 1.75 && this.n < 2 + (r ? 1 : 0)) {
          const cols = 6, open = w.rng.int(0, cols - 1), near = clamp(Math.floor(((w.hero.x - x0) / wide) * cols), 0, cols - 1);
          for (let i = 0; i < cols; i++) if (i !== open && (i % 2 === this.n % 2 || i === near || r > 1 && i !== (open + 1) % cols)) w.jets.push({ x: x0 + ((i + 0.5) * wide) / cols, w: wide / cols - 6, t: 0, warn: 0.95 - r * 0.08, blow: 0.6 });
          this.n++; w.tell('charge', this.x, this.y);
        }
        if (this.t > 0.6 + (2 + (r ? 1 : 0)) * 1.75) this.next(w); break;
      }
      case 'tassen': glide(); if (this.t > 0.5 + this.n * 0.6 && this.n < 3 + r) { this.n++; w.shoot('tasse', this.x + this.face * 18, this.y - 34, (w.hero.x + w.hero.vx * 0.4 - this.x) / 0.95, -200, { g: 460, r: 7 }); w.tell('shoot', this.x, this.y, 0, 'tasse'); } if (this.t > 1.2 + (3 + r) * 0.6) { this.goal = this.x > (x0 + x1) / 2 ? x0 + 40 : x1 - 40; this.next(w); } break;
      case 'bohnen': glide(); if (this.t > 0.4 + this.n * 0.2 && this.n < 12 + r * 3) { const lane = w.rng.range(x0 + 10, x1 - 10); w.shoot('bohne', this.n % 3 ? lane : clamp(w.hero.x, x0 + 10, x1 - 10), floor - 215, 0, 20, { g: 170, r: 5, wait: 0.55 }); this.n++; } if (this.t > 1.8 + (12 + r * 3) * 0.2) this.next(w); break;
      case 'flut': {
        this.goal = (x0 + x1) / 2; glide();
        // 1.4 s of bubbling, then the cocoa comes up as high as the first planks.
        const k = this.t < 1.4 ? 0 : this.t < 2.2 ? (this.t - 1.4) / 0.8 : this.t < 5.2 ? 1 : Math.max(0, 1 - (this.t - 5.2) / 0.8);
        w.terrain.flood = k > 0 ? floor + 8 - k * 40 : Infinity;
        this.y = floor - Math.max(0, k * 40 - 8);
        if (this.t > 2.6 + this.n * 0.85 && this.n < 3) { this.n++; w.shoot('tasse', this.x, this.y - 40, (w.hero.x - this.x) / 0.95, -210, { g: 460, r: 7 }); w.tell('shoot', this.x, this.y, 0, 'tasse'); }
        if (this.t > 6.1) { this.y = floor; this.next(w); } break;
      }
      case 'auf-klappe': if (this.t > 3 - r * 0.3) { this.goal = this.x > (x0 + x1) / 2 ? x0 + 40 : x1 - 40; this.next(w); } break;
    }
  }
  protected struck(w: World) { if (this.hp % 3) { this.go('auf-klappe'); this.open = true; this.t = 1.3; } else { this.goal = this.x > (this.arena.x0 + this.arena.x1) / 2 ? this.arena.x0 + 40 : this.arena.x1 - 40; this.turn = 0; this.next(w); } }
}

/** A meringue lady who never comes down. Only a kettle shot out of a piping bag brings her to the ground. */
class Baiser extends Boss {
  w = 18; tall = 38; private turn = 0; private side: 1 | -1 = 1;
  get high() { return this.arena.floor - 92; }
  protected rise(dt: number) { this.y += (this.high - this.y) * Math.min(1, 3 * dt); }
  protected next(w: World) {
    this.n = 0; w.gust = 0;
    const plan = [['makro', 'lockt'], ['wirbel', 'lockt', 'sturm', 'lockt'], ['sturm', 'lockt', 'wirbel', 'makro', 'lockt']][this.rage];
    this.go(plan[this.turn++ % plan.length]);
    if (this.mode !== 'lockt') w.tell('bosscast', this.x, this.y);
  }
  private float(w: World, dt: number, wide: number) {
    const { x0, x1 } = this.arena, goal = (x0 + x1) / 2 + Math.sin(this.age * 0.9) * wide;
    this.x += clamp((goal - this.x) * 3, -110, 110) * dt; this.y += (this.high + Math.sin(this.age * 2.4) * 4 - this.y) * Math.min(1, 3 * dt); this.look(w);
  }
  protected act(w: World, dt: number) {
    const r = this.rage, { x0, x1, floor } = this.arena, wide = x1 - x0;
    // Any time she is up there, a flying kettle hits.
    if (!this.open && this.mode !== 'faellt' && w.hero.fly > 0 && Math.abs(w.hero.x - this.x) < this.w + 9 && w.hero.y > this.y - this.tall - 8 && w.hero.y - 14 < this.y + 8) {
      w.shots = []; w.gust = 0; w.hero.fly = 0; w.hero.vx *= -0.3; w.hero.vy = -120; w.safe = Math.max(w.safe, 0.9); this.vy = -60; this.go('faellt'); w.tell('clank', this.x, this.y - 20); w.tell('jet', this.x, this.y); return;
    }
    switch (this.mode) {
      case 'makro': this.float(w, dt, wide / 2 - 50); if (this.t > 0.6 + this.n * (0.6 - r * 0.06) && this.n < 3 + r) { this.n++; w.shoot('makro', this.x, this.y - 20, clamp((w.hero.x + w.hero.vx * 0.3 - this.x) / 0.9, -150, 150), -90, { g: 400, r: 7 }); w.tell('shoot', this.x, this.y, 0, 'makro'); } if (this.t > 1.2 + (3 + r) * 0.6) this.next(w); break;
      case 'wirbel': this.float(w, dt, 24); if (this.t > 0.8 + this.n * 1.7 && this.n < 1 + r) { this.n++; this.side = this.side > 0 ? -1 : 1; w.shoot('wirbel', this.side > 0 ? x0 + 6 : x1 - 6, floor, this.side * (98 + r * 8), 0, { r: 8, life: wide / (98 + r * 8) - 0.05, wait: 0 }); w.tell('jet', this.x, this.y); } if (this.t > 1.4 + (1 + r) * 1.7) this.next(w); break;
      case 'sturm': {
        this.float(w, dt, 24);
        if (this.t > 0.7) w.gust = this.side * 44 * Math.min(1, this.t - 0.7);
        if (this.t > 0.7 + this.n * 0.42 && this.n < 6 + r * 2) { const lane = this.n % 3 === 1 ? clamp(w.hero.x + this.side * 20, x0 + 10, x1 - 10) : w.rng.range(x0 + 10, x1 - 10); w.shoot('kirsche', lane, floor - 200, 0, 30, { g: 220, r: 6, wait: 0.75 }); this.n++; }
        if (this.t > 1.9 + (6 + r * 2) * 0.42) { this.side = this.side > 0 ? -1 : 1; this.next(w); } break;
      }
      // Laughs in the middle, right where the bags point. A single macaron now and then keeps things moving.
      case 'lockt': this.float(w, dt, 8); if (this.t > 2.6 + this.n * 2.2) { this.n++; w.shoot('makro', this.x, this.y - 20, clamp((w.hero.x - this.x) / 0.9, -150, 150), -90, { g: 400, r: 7 }); w.tell('shoot', this.x, this.y, 0, 'makro'); } if (this.t > 9) this.next(w); break;
      case 'faellt': if (this.drop(dt, 620)) { w.tell('bossland', this.x, this.y); this.go('fest'); this.open = true; } break;
      case 'fest': if (this.t > 3.1 - r * 0.25) this.go('hoch'); break;
      case 'hoch': this.y -= 130 * dt; if (this.y < this.high) this.next(w); break;
    }
  }
  protected struck() { if (this.hp % 3) { this.go('fest'); this.open = true; this.t = 1.3; } else this.go('hoch'); }
}

export function makeBoss(kind: BossKind, x: number, y: number, a: Arena): Boss {
  switch (kind) {
    case 'toaster': return new Toaster(kind, x, y, a, 6);
    case 'summsel': return new Summsel(kind, x, y, a, 6);
    case 'gustl': return new Gustl(kind, x, y, a, 9);
    case 'espresso': return new Espresso(kind, x, y, a, 9);
    case 'baiser': return new Baiser(kind, x, y, a, 9);
  }
}
