import type { Ball, Part } from './physics';
import { MATS, R, segment } from './physics';
import type { TableId } from './table';
import { INFO } from './data';
import type { World } from './world';

const LOOK: Record<TableId, { r: number; /** Seconds between two tricks. */ every: number }> = { wald: { r: 15, every: 5 }, teich: { r: 19, every: 6 }, uhr: { r: 18, every: 5 }, spuk: { r: 14, every: 6 }, drache: { r: 17, every: 6.5 }, himmel: { r: 16, every: 7 } };
const BURROWS: [number, number][] = [[104, 84], [52, 92], [156, 92], [78, 58], [130, 58]];

/** The one who wears the crown. Lives on the top floor and has one trick per table. */
export class Boss {
  hp: number; max: number;
  awake = false; gone = false;
  x: number; y: number;
  /** 'da' can be hurt, 'weg' is out of reach (dug in, behind the door, vanished). */
  state: 'da' | 'weg' = 'da';
  act: string | null = null; actTime = 0;
  hurt = 0; clock = 0; private next = 3;
  /** Mirror images, wings and lumps of earth. */
  fakes: Part[] = []; wings: Part[] = []; clods: { part: Part; age: number }[] = [];
  /** Stolen jewels that circle the magpie. */
  jewels: Part[] = [];
  caught: Ball | null = null;
  fire: { x: number; warn: number; left: number } | null = null;
  readonly part: Part;
  private from = { x: 0, y: 0 }; private to = { x: 0, y: 0 };

  constructor(private w: World, readonly table: TableId) {
    const { boss } = w.t;
    this.x = this.from.x = this.to.x = boss.x; this.y = this.from.y = this.to.y = boss.y;
    this.max = this.hp = Math.round(INFO[table].bossHp * (w.setup.hard ? 1.6 : 1));
    this.part = segment([boss.x, boss.y], [boss.x, boss.y], MATS.rubber, LOOK[table].r, { tag: 'boss', vx: 0, vy: 0 });
    w.ph.loose.push(this.part);
  }
  get angry() { return this.hp <= this.max / 2; }

  wake() {
    if (this.awake || this.gone) return;
    this.awake = true; this.next = 3; this.clock = 0;
    this.w.emit({ t: 'boss', what: 'wake', x: this.x, y: this.y });
    if (this.table === 'drache') for (const s of [-1, 1]) this.wings.push(this.loose(this.x + s * 34, this.y + 16, 8, 'fluegel'));
    if (this.table === 'uhr') this.state = 'weg';
    if (this.table === 'himmel') this.steal(3);
  }
  private loose(x: number, y: number, r: number, tag: string) { const p = segment([x, y], [x, y], tag !== 'klumpen' && tag !== 'trug' ? MATS.rubber : MATS.wall, r, { tag, vx: 0, vy: 0 }); this.w.ph.loose.push(p); return p; }
  private drop(p: Part) { const l = this.w.ph.loose, i = l.indexOf(p); if (i >= 0) l.splice(i, 1); }
  private move(p: Part, x: number, y: number, dt: number) { p.vx = (x - p.ax) / dt; p.vy = (y - p.ay) / dt; }
  private clear(x: number, y: number, r: number) { return !this.w.ph.balls.some((b) => Math.hypot(b.x - x, b.y - y) < r + R + 1); }

  hit(tag: string, p: Part, b: Ball, speed: number, nx: number, ny: number) {
    const w = this.w, x = b.x - nx * R, y = b.y - ny * R;
    if (tag === 'fluegel') { w.emit({ t: 'boss', what: 'tock', x, y }); w.add(100, x, y); return; }
    if (tag === 'juwel') {
      if (speed < 30 || this.act === 'greifen') return;
      this.drop(p); this.jewels.splice(this.jewels.indexOf(p), 1); w.emit({ t: 'boss', what: 'pop', x: p.ax, y: p.ay }); w.add(1500, x, y, true); w.coin(2);
      if (!this.jewels.length) { this.state = 'da'; this.begin('benommen', this.angry ? 6 : 7.5); w.emit({ t: 'say', text: 'Jetzt ist sie benommen!', big: true }); }
      return;
    }
    if (tag === 'trug') { if (speed < 40) return; this.drop(p); this.fakes.splice(this.fakes.indexOf(p), 1); w.emit({ t: 'boss', what: 'pop', x: p.ax, y: p.ay }); w.add(500, x, y, true); return; }
    if (this.hurt > 0 || speed < 45) return;
    b.vx += nx * 90; b.vy += ny * 90 + (this.awake ? 60 : 0);
    if (!this.awake) {
      this.hurt = 0.4; w.add(500, x, y, true);
      if (w.bossReady) this.wake(); else { w.emit({ t: 'boss', what: 'tock', x, y }); if (!this.gone) { const n = 3 - w.done.length; w.emit({ t: 'say', text: n === 1 ? 'Schläft tief und fest. Noch ein Auftrag!' : `Schläft tief und fest. Noch ${n} Aufträge!` }); } }
      return;
    }
    if (this.state === 'weg') { this.hurt = 0.25; w.emit({ t: 'boss', what: 'tock', x, y }); w.add(200, x, y); if (this.table === 'uhr') this.actTime -= 0.8; return; }
    const crit = speed > 380, n = 1 + (crit ? 1 : 0) + (w.arm.dmg ?? 0) + (w.has('wucht') ? 1 : 0);
    this.hp -= n; this.hurt = 1.1;
    w.add(4000 * n, x, y, true); w.emit({ t: 'boss', what: 'hurt', x, y, crit });
    if (this.hp > 0) { if (this.table === 'spuk') this.vanish(); else if (this.table === 'wald') this.next = Math.min(this.next, 0.7); return; }
    this.fall();
  }
  private fall() {
    const w = this.w;
    this.hp = 0; this.awake = false; this.gone = true; this.act = null; this.fire = null; this.state = 'da';
    for (const p of [...this.fakes, ...this.wings, ...this.jewels, ...this.clods.map((c) => c.part)]) this.drop(p);
    this.fakes = []; this.wings = []; this.clods = []; this.jewels = [];
    this.part.on = false; this.release();
    w.stats.bossWon = true; w.add(60000, this.x, this.y, true); w.coin(80); w.owed++; w.shower(12); w.saver = Math.max(w.saver, 10);
    w.emit({ t: 'boss', what: 'down', x: this.x, y: this.y });
  }
  private release() { const b = this.caught; if (!b) return; this.caught = null; b.held = null; b.numb = 0.3; b.x = this.x; b.y = this.y + 28; b.vx = (this.w.rng.chance(0.5) ? -1 : 1) * 45; b.vy = 170; }
  clod(p: Part, x: number, y: number) { const i = this.clods.findIndex((c) => c.part === p); if (i < 0) return; this.clods.splice(i, 1); this.drop(p); this.w.emit({ t: 'crash', x, y, id: 'klumpen', power: 0 }); }

  /** Pushes balls around: breath, gong and yawning. */
  pull(b: Ball): [number, number] | null {
    if (!this.awake || b.y > 320) return null;
    const f = this.fire;
    if (f && f.warn <= 0 && Math.abs(b.x - f.x) < 20 && b.y > this.y) return [(b.x - f.x) * 14, 1500];
    if (this.act === 'gong') { const dx = b.x - this.x, dy = b.y - this.y, d = Math.hypot(dx, dy) || 1; if (d < 120) return [(dx / d) * 1700, (dy / d) * 1700]; }
    if (this.act === 'gaehnen') { const dx = this.x - b.x, dy = this.y - b.y, d = Math.hypot(dx, dy) || 1; if (d < 130 && b.y < 190) return [(dx / d) * 620, (dy / d) * 620]; }
    if (this.act === 'platsch') return [0, 700];
    if (this.act === 'boe') return [Math.sign(b.x - this.x) * 260, 620];
    return null;
  }

  private begin(act: string, time: number, what: 'act' | 'warn' = 'act') { this.act = act; this.actTime = time; this.w.emit({ t: 'boss', what, x: this.x, y: this.y, act }); }

  step(dt: number) {
    const w = this.w;
    this.hurt = Math.max(0, this.hurt - dt);
    if (this.gone) return;
    if (!this.awake) { this.move(this.part, w.t.boss.x, w.t.boss.y, dt); return; }
    this.clock += dt; this.next -= dt; this.actTime -= dt;
    for (const c of this.clods) c.age += dt;
    const fast = this.angry ? 1.35 : 1;
    switch (this.table) {
      case 'wald': this.mole(fast); break;
      case 'teich': this.toad(dt, fast); break;
      case 'uhr': this.cuckoo(fast); break;
      case 'spuk': this.count(dt, fast); break;
      case 'drache': this.dragon(dt, fast); break;
      case 'himmel': this.magpie(dt, fast); break;
    }
    if (this.awake) this.move(this.part, this.x, this.y, dt);
  }

  private mole(fast: number) {
    const w = this.w;
    if (this.act === 'graben' && this.actTime <= 0) {
      const at = w.rng.pick(BURROWS.filter(([x, y]) => (x !== this.x || y !== this.y) && this.clear(x, y, 15)));
      if (!at) { this.actTime = 0.3; return; }
      [this.x, this.y] = at; this.part.ax = this.part.bx = this.x; this.part.ay = this.part.by = this.y;
      this.state = 'da'; this.part.on = true; this.begin('auf', 0.4);
      for (let i = 0; i < (this.angry ? 2 : 1) && this.clods.length < 4; i++) { const a = w.rng.range(0.3, 2.8), x = this.x + Math.cos(a) * 34, y = this.y + 14 + Math.sin(a) * 34; if (x > 22 && x < 186 && this.clear(x, y, 7)) this.clods.push({ part: this.loose(x, y, 7, 'klumpen'), age: 0 }); }
      this.next = LOOK.wald.every / fast;
    } else if (this.act === 'auf' && this.actTime <= 0) this.act = null;
    if (this.next <= 0 && this.act !== 'graben') { this.begin('graben', 0.8); this.state = 'weg'; this.part.on = false; }
  }

  private toad(dt: number, fast: number) {
    const w = this.w;
    this.x = 104 + Math.sin(this.clock * 0.55 * fast) * 46; this.y = 84 + Math.sin(this.clock * 1.1) * 5;
    if (this.act === 'zunge') {
      const b = this.caught;
      if (b) { const k = Math.min(1, dt * 7); b.x += (this.x - b.x) * k; b.y += (this.y + 12 - b.y) * k; }
      if (this.actTime <= 0) { if (b) { this.release(); w.emit({ t: 'boss', what: 'act', x: this.x, y: this.y, act: 'spucken' }); } this.act = null; this.next = LOOK.teich.every / fast; }
      return;
    }
    if (this.act === 'platsch' || this.act === 'lecken') { if (this.actTime > 0) return; const lick = this.act === 'lecken'; this.act = null; if (!lick) { this.next = 3 / fast; return; }
      const b = w.ph.balls.find((q) => !q.held && !q.rail && q.y < 215 && Math.hypot(q.x - this.x, q.y - this.y) < 125);
      if (b) { b.held = 'zunge'; this.caught = b; this.begin('zunge', 0.9); } else this.next = 2.2; return; }
    if (this.next <= 0) { if (this.angry && w.rng.chance(0.4)) this.begin('platsch', 0.45); else this.begin('lecken', 0.55, 'warn'); }
  }

  private cuckoo(fast: number) {
    this.x = 104 + Math.sin(this.clock * 0.9 * fast) * 26; this.y = 82 - Math.abs(Math.sin(this.clock * 0.9 * fast)) * 4;
    if (this.act === null || this.actTime <= 0) {
      if (this.act === 'gong') { this.act = 'draussen'; this.actTime = this.angry ? 4.2 : 5.5; this.state = 'da'; }
      else if (this.act === 'draussen') { this.state = 'weg'; this.begin('drin', 2.6 / fast); }
      else { this.state = 'da'; this.begin('gong', 0.3); }
    }
  }

  private count(dt: number, fast: number) {
    const w = this.w;
    if (this.state === 'weg') {
      if (this.actTime > 0) return;
      const at = ([[104, 70], [58, 84], [150, 84], [84, 108], [128, 108]] as [number, number][]).filter(([x, y]) => this.clear(x, y, 14)), me = at.length ? w.rng.pick(at) : null;
      if (!me) { this.actTime = 0.3; return; }
      this.from.x = this.to.x = this.x = me[0]; this.from.y = this.to.y = this.y = me[1];
      this.part.ax = this.part.bx = this.x; this.part.ay = this.part.by = this.y; this.part.on = true; this.state = 'da';
      for (const [x, y] of w.rng.shuffle(at.filter((q) => q !== me)).slice(0, this.angry ? 3 : 2)) this.fakes.push(this.loose(x, y, 12, 'trug'));
      this.begin('da', 0.4); this.next = LOOK.spuk.every / fast;
      return;
    }
    this.x = this.from.x + Math.sin(this.clock * 1.3) * 7; this.y = this.from.y + Math.cos(this.clock * 1.9) * 4;
    this.fakes.forEach((p, i) => this.move(p, p.ax + Math.cos(this.clock * 1.3 + i) * 9 * dt, p.ay + Math.sin(this.clock * 1.9 + i) * 8 * dt, dt));
    if (this.act && this.actTime <= 0) this.act = null;
    if (this.next <= 0) { if (w.rng.chance(0.5)) { this.begin('gaehnen', 1.3); this.next = 4 / fast; } else this.vanish(); }
  }
  private vanish() { for (const p of this.fakes) this.drop(p); this.fakes = []; this.state = 'weg'; this.part.on = false; this.begin('weg', 0.8); }

  /** Snatches jewels for a new shield. */
  private steal(n: number) {
    for (const p of this.jewels) this.drop(p);
    this.jewels = Array.from({ length: n }, () => this.loose(this.x, this.y, 6, 'juwel'));
    for (const p of this.jewels) p.on = false;
    this.state = 'weg'; this.next = 4; this.begin('greifen', 0.7);
  }
  /** Behind her jewels nothing hurts her. Without them she sees stars for a while. */
  private magpie(dt: number, fast: number) {
    const dizzy = this.act === 'benommen', to = dizzy ? 104 : 104 + Math.sin(this.clock * 0.7 * fast) * 40;
    this.x += (to - this.x) * Math.min(1, dt * 3); this.y += ((dizzy ? 96 : 80 + Math.sin(this.clock * 1.6) * 7) - this.y) * Math.min(1, dt * 4);
    const wide = this.act === 'greifen' ? 32 * (1 - Math.max(0, this.actTime) / 0.7) : 32;
    this.jewels.forEach((p, i) => { const a = this.clock * 1.25 * fast + (i / this.jewels.length) * Math.PI * 2; this.move(p, this.x + Math.cos(a) * wide, this.y + Math.sin(a) * wide * 0.9, dt); if (!p.on && this.act !== 'greifen' && this.clear(p.ax, p.ay, 6)) p.on = true; });
    if (dizzy) { if (this.actTime <= 0) this.steal(this.angry ? 4 : 3); return; }
    if (this.act && this.actTime <= 0) { const blow = this.act === 'luft'; this.act = null; if (blow) this.begin('boe', 0.6); else this.next = Math.max(this.next, LOOK.himmel.every / fast); }
    if (this.next <= 0 && !this.act) { this.begin('luft', 0.8, 'warn'); }
  }

  private dragon(dt: number, fast: number) {
    const w = this.w;
    if (!this.fire) this.to.x = 104 + Math.sin(this.clock * 0.5 * fast) * 44;
    this.x += (this.to.x - this.x) * Math.min(1, dt * 4); this.y = 78 + Math.sin(this.clock * 1.4) * 5;
    this.wings.forEach((p, i) => { const a = this.clock * 1.1 * fast + i * Math.PI; this.move(p, this.x + Math.cos(a) * 36, this.y + 8 + Math.sin(a) * 26, dt); });
    if (this.fire) {
      const f = this.fire; f.x = this.x;
      if (f.warn > 0) { if ((f.warn -= dt) <= 0) this.begin('feuer', f.left); }
      else if ((f.left -= dt) <= 0) { this.fire = null; this.act = null; this.next = LOOK.drache.every / fast; }
      return;
    }
    if (this.next <= 0) { const b = w.focus; if (b && b.y < 260) this.to.x = Math.max(50, Math.min(158, b.x)); this.fire = { x: this.x, warn: 0.9, left: this.angry ? 1.6 : 1.1 }; this.begin('luftholen', 0.9, 'warn'); }
  }
}
