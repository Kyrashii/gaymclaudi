import { clamp } from '@kit/math';
import type { BossId, Foe, How } from './foes';
import type { World } from './world';

interface Boss {
  step(f: Foe, w: World, dt: number): void;
  /** Returns the damage that gets through. */
  hit(f: Foe, w: World, how: How, dmg: number): number;
  /** It ran into a wall. */
  bump?(f: Foe, w: World): void;
}
const next = (f: Foe, mode: number) => { f.mode = mode; f.t = 0; };
const at = (f: Foe, w: World) => Math.atan2(w.hero.y - f.y, w.hero.x - f.x);
const run = (f: Foe, a: number, v: number) => { f.vx = Math.cos(a) * v; f.vy = Math.sin(a) * v; };
const stop = (f: Foe) => { f.vx = f.vy = 0; };
const ring = (w: World, kind: 'stein' | 'blase' | 'eis' | 'dorn' | 'feder', f: Foe, n: number, v: number, from = 0) => { for (let i = 0; i < n; i++) w.shoot(kind, f.x, f.y - 4, from + (i / n) * Math.PI * 2, v); };
const melee = (how: How) => how === 'nadel' || how === 'wirbel';

/** Names for the modes the drawing needs. */
export const KNURZ = { under: 0, warn: 1, up: 2, spin: 3, dizzy: 4 } as const;
export const KLAPP = { walk: 0, blow: 1, aim: 2, dash: 3, open: 4 } as const;
export const WIDDER = { aim: 0, charge: 1, dazed: 2, bare: 3, stomp: 4 } as const;
export const DORNLING = { armour: 0, bare: 1, fly: 2, fallen: 3, shell: 4, cracked: 5, talk: 6 } as const;
export const GANS = { fly: 0, gust: 1, aim: 2, dive: 3, sit: 4, rise: 5 } as const;

export const BOSSES: Record<BossId, Boss> = {
  /** Digs, pops up, whirls his leaves. The maple wing stops the leaves, then the needle counts. */
  knurz: {
    step(f, w) {
      const wild = f.hp < f.max * 0.5;
      switch (f.mode) {
        case KNURZ.under: {
          const d = Math.hypot(w.hero.x - f.x, w.hero.y - f.y);
          run(f, at(f, w), Math.min(d * 4, f.def.speed * (wild ? 1.25 : 1)));
          if (f.t > (wild ? 1.5 : 2.1)) { stop(f); next(f, KNURZ.warn); w.emit({ t: 'rumble', x: f.x, y: f.y }); }
          break;
        }
        case KNURZ.warn: stop(f); if (f.t > 0.6) { next(f, KNURZ.up); w.emit({ t: 'land', x: f.x, y: f.y }); w.blast(f.x, f.y, 25, 2); ring(w, 'stein', f, wild ? 8 : 6, 82, w.rng.range(0, 1)); } break;
        case KNURZ.up: if (f.t > 0.45) { f.n++; next(f, wild && f.n % 2 ? KNURZ.under : KNURZ.spin); } break;
        case KNURZ.spin: run(f, at(f, w), 20); if (f.t > 3.4) next(f, KNURZ.under); break;
        case KNURZ.dizzy: stop(f); if (f.t > 3.1 || f.guard <= 0) next(f, KNURZ.under); break;
      }
    },
    hit(f, w, how, dmg) {
      if (f.mode === KNURZ.spin || f.mode === KNURZ.up) { if (how === 'ahorn' || how === 'nuss') { next(f, KNURZ.dizzy); f.guard = 6; w.emit({ t: 'stun', x: f.x, y: f.y - 26 }); } return 0; }
      if (f.mode !== KNURZ.dizzy || how === 'ahorn') return 0;
      f.guard -= dmg; return dmg;
    },
  },
  /** Hides behind a lid. The vine hook tears it away. */
  klapp: {
    step(f, w) {
      const wild = f.hp < f.max * 0.5, room = w.roomRect(), mid = (room.x0 + room.x1) / 2;
      f.heading = Math.PI / 2;
      switch (f.mode) {
        case KLAPP.walk:
          if (f.t < 0.02) f.n = f.x < mid ? 1 : -1;
          f.vx = f.n * f.def.speed * (wild ? 1.4 : 1); f.vy = clamp((room.y0 + 62 - f.y) * 2, -70, 70);
          if (f.t > (wild ? 0.9 : 1.4)) next(f, w.rng.chance(0.55) ? KLAPP.blow : KLAPP.aim);
          break;
        case KLAPP.blow: {
          stop(f);
          const k = Math.floor((f.t - 0.35) / 0.32);
          if (k >= 0 && k !== f.guard && k < (wild ? 4 : 3)) { f.guard = k; for (const s of [-0.5, 0, 0.5]) w.shoot('blase', f.x, f.y + 6, at(f, w) + s + (k % 2 ? 0.25 : 0), 74); w.emit({ t: 'blub', x: f.x, y: f.y }); }
          if (f.t > (wild ? 1.9 : 1.6)) { f.guard = -1; next(f, KLAPP.walk); }
          break;
        }
        case KLAPP.aim: stop(f); if (f.t > 0.6) { run(f, at(f, w), 190); w.emit({ t: 'dash', x: f.x, y: f.y }); next(f, KLAPP.dash); } break;
        case KLAPP.dash: if (f.t > 0.62) next(f, KLAPP.walk); break;
        case KLAPP.open: {
          const a = at(f, w); run(f, a + Math.PI, f.t < 0.9 ? 0 : 42);
          if (f.t > (wild ? 3.2 : 4) || f.n <= 0) { f.guard = -1; next(f, KLAPP.aim); w.puff(f, 44); ring(w, 'blase', f, wild ? 10 : 7, 70); }
          break;
        }
      }
    },
    hit(f, w, how, dmg) {
      if (f.mode === KLAPP.open) { if (how === 'ahorn' || how === 'ranke') return 0; f.n -= dmg; return dmg; }
      if (how === 'ranke') { next(f, KLAPP.open); f.n = 7; stop(f); w.emit({ t: 'lid', x: f.x, y: f.y }); }
      return 0;
    },
  },
  /** Charges until a wall stops it. Fire melts the ice coat. */
  widder: {
    step(f, w, dt) {
      const wild = f.hp < f.max * 0.5, bare = f.guard <= 0;
      if (bare) { f.n -= dt; if (f.n <= 0) { f.guard = 2; w.emit({ t: 'freeze', x: f.x, y: f.y }); w.puff(f, 44); ring(w, 'eis', f, 10, 80); next(f, WIDDER.dazed); f.t = 0.6; } }
      switch (f.mode) {
        case WIDDER.aim: stop(f); f.heading = f.t < (wild ? 0.4 : 0.6) ? at(f, w) : f.heading; if (f.t > (wild ? 0.6 : 0.85)) { run(f, f.heading, f.def.speed * (wild ? 1.15 : 1) * (bare ? 0.75 : 1)); w.emit({ t: 'dash', x: f.x, y: f.y }); next(f, WIDDER.charge); } break;
        case WIDDER.charge: if (f.t > 1.6) next(f, WIDDER.aim); break;
        case WIDDER.dazed: case WIDDER.bare: stop(f); if (f.t > (bare ? 2.6 : 1.9)) next(f, wild && !bare && w.rng.chance(0.4) ? WIDDER.stomp : WIDDER.aim); break;
        case WIDDER.stomp:
          stop(f); f.z = Math.sin(clamp(f.t / 0.6) * Math.PI) * 26;
          if (f.t > 0.6) { f.z = 0; w.emit({ t: 'land', x: f.x, y: f.y }); w.blast(f.x, f.y, 34, 2); ring(w, 'eis', f, 12, 86, f.age); next(f, WIDDER.aim); }
          break;
      }
    },
    bump(f, w) {
      if (f.mode !== WIDDER.charge) return;
      next(f, WIDDER.dazed); w.emit({ t: 'land', x: f.x, y: f.y });
      const r = w.roomRect(), n = f.hp < f.max * 0.5 ? 6 : 4;
      for (let i = 0; i < n; i++) w.warn(i ? w.rng.range(r.x0 + 28, r.x1 - 28) : w.hero.x, i ? w.rng.range(r.y0 + 34, r.y1 - 28) : w.hero.y, 15, 0.8 + i * 0.12, 'zapfen');
    },
    hit(f, w, how, dmg) {
      if (f.guard > 0) {
        if (how === 'glut') { f.guard--; f.hurt = 0.2; w.emit({ t: 'melt', x: f.x, y: f.y - 10 }); if (f.guard <= 0) { f.n = 7; next(f, WIDDER.bare); w.emit({ t: 'stun', x: f.x, y: f.y - 24 }); } }
        return 0;
      }
      return how === 'ahorn' || how === 'ranke' ? 0 : dmg;
    },
  },
  /** Three shells around a small sulking tree: burn the first, knock down the second, blow up the third. */
  dornling: {
    step(f, w) {
      const room = w.roomRect(), cx = (room.x0 + room.x1) / 2, cy = (room.y0 + room.y1) / 2 - 8, phase = f.hp > (f.max * 2) / 3 ? 0 : f.hp > f.max / 3 ? 1 : 2;
      const cover = () => next(f, [DORNLING.armour, DORNLING.fly, DORNLING.shell][phase]);
      switch (f.mode) {
        case DORNLING.armour: {
          if (phase !== 0) { cover(); break; }
          run(f, at(f, w), 24);
          const k = Math.floor(f.t / 1.7);
          if (k > f.n) {
            f.n = k; const a = at(f, w);
            if (k % 3 === 0) ring(w, 'dorn', f, 10, 76, f.age);
            else for (let i = 1; i < 8; i++) w.warn(f.x + Math.cos(a) * i * 19, f.y + Math.sin(a) * i * 19, 10, 0.55 + i * 0.09, 'wurzel');
          }
          break;
        }
        case DORNLING.fly: {
          f.z += (26 - f.z) * 0.06;
          const a = f.age * 0.9; f.vx = (cx + Math.cos(a) * 58 - f.x) * 3; f.vy = (cy + Math.sin(a * 2) * 40 - f.y) * 3;
          const k = Math.floor(f.t / 0.24);
          if (f.t > 0.8 && k > f.n) { f.n = k; if (k % 16 < 10) for (const s of [0, Math.PI]) w.shoot('dorn', f.x, f.y - 6, k * 0.37 + s, 66); }
          break;
        }
        case DORNLING.shell: {
          f.z = Math.max(0, f.z - 2);
          const k = Math.floor(f.t / 2.1), q = f.t % 2.1;
          if (k > f.n) { f.n = k; f.heading = at(f, w); w.emit({ t: 'dash', x: f.x, y: f.y }); }
          if (k >= 0 && q > 0.4 && q < 1.3 && f.n === k) run(f, f.heading, 142); else stop(f);
          if (q > 1.5 && q < 1.52) { w.emit({ t: 'land', x: f.x, y: f.y }); ring(w, 'dorn', f, 8, 74, f.age); for (let i = 0; i < 3; i++) w.warn(w.hero.x + w.rng.range(-34, 34), w.hero.y + w.rng.range(-34, 34), 13, 0.75 + i * 0.12, 'wurzel'); }
          break;
        }
        case DORNLING.bare: case DORNLING.fallen: case DORNLING.cracked:
          stop(f); f.z = Math.max(0, f.z - 3);
          if (f.t > 4.2 || f.guard <= 0) { f.n = -1; cover(); w.puff(f, 46); w.emit({ t: 'freeze', x: f.x, y: f.y }); }
          break;
      }
    },
    bump(f) { if (f.mode === DORNLING.shell) f.heading += Math.PI + 0.7; },
    hit(f, w, how, dmg) {
      const open = (m: number) => { next(f, m); f.guard = 9; stop(f); w.emit({ t: 'stun', x: f.x, y: f.y - 24 }); return 0; };
      if (f.mode === DORNLING.armour) return how === 'glut' ? (w.emit({ t: 'melt', x: f.x, y: f.y - 10 }), open(DORNLING.bare)) : 0;
      if (f.mode === DORNLING.fly) return how === 'ahorn' ? open(DORNLING.fallen) : 0;
      if (f.mode === DORNLING.shell) return how === 'nuss' ? open(DORNLING.cracked) : 0;
      if (how === 'ahorn' || how === 'ranke') return 0;
      f.guard -= dmg; return melee(how) || how === 'glut' || how === 'nuss' ? dmg : 0;
    },
  },
  /** Circles over her nest and only rests on it. Whoever wants to reach her has to glide. */
  gans: {
    step(f, w, dt) {
      const wild = f.hp < f.max * 0.5, room = w.roomRect(), cx = room.x0 + 104, cy = room.y0 + 112;
      const to = (x: number, y: number, v: number) => { const d = Math.hypot(x - f.x, y - f.y), s = Math.min(v, d * 5); run(f, Math.atan2(y - f.y, x - f.x), s); return d; };
      const lift = (z: number, v: number) => { f.z += clamp(z - f.z, -v * dt, v * dt); };
      switch (f.mode) {
        case GANS.fly: {
          lift(26, 60); f.heading = at(f, w);
          const a = f.age * (wild ? 1.05 : 0.8), k = Math.floor((f.t - 0.7) / (wild ? 0.75 : 1));
          to(cx + Math.cos(a) * 58, cy + Math.sin(a) * 66, f.def.speed);
          if (k >= 0 && k !== f.n) { f.n = k; w.emit({ t: 'flap', x: f.x, y: f.y }); if (k % 3 === 2) ring(w, 'feder', f, wild ? 10 : 8, 68, f.age); else for (const s of wild ? [-0.5, -0.17, 0.17, 0.5] : [-0.3, 0, 0.3]) w.shoot('feder', f.x, f.y - 10, at(f, w) + s, 86); }
          if (f.t > (wild ? 3.7 : 4.4)) { const storm = w.rng.chance(0.55); f.n = storm ? w.rng.int(0, 3) : 0; next(f, storm ? GANS.gust : GANS.aim); }
          break;
        }
        // From one side of the room she beats up a storm that blows to the other.
        case GANS.gust: {
          const [dx, dy] = [[0, 1], [0, -1], [1, 0], [-1, 0]][f.n];
          lift(20, 60); to(cx - dx * 74, cy - dy * 84, 210); f.heading = Math.atan2(dy, dx);
          if (f.t > 1) {
            w.blow(dx, dy, dt); w.wind = { x: dx, y: dy };
            const k = Math.floor((f.t - 1) / (wild ? 0.34 : 0.46));
            if (k !== f.guard) { f.guard = k; const s = w.rng.range(-80, 80); w.shoot('feder', dx ? f.x : cx + s, dx ? cy + s : f.y, Math.atan2(dy, dx), 112); if (k % 3 === 0) w.emit({ t: 'gust', x: f.x, y: f.y }); }
          }
          if (f.t > 3.2) { f.n = 0; f.guard = -1; next(f, GANS.aim); }
          break;
        }
        case GANS.aim: lift(64, 130); to(w.hero.x, w.hero.y, 185); f.heading = Math.PI / 2; if (f.t > 1) { stop(f); next(f, GANS.dive); } break;
        case GANS.dive:
          stop(f); f.z = 64 * (1 - clamp((f.t - 0.22) / 0.26) ** 2);
          if (f.t > 0.48) { f.z = 0; w.emit({ t: 'land', x: f.x, y: f.y }); w.blast(f.x, f.y, 26, 2); ring(w, 'feder', f, wild ? 12 : 8, 80, f.age); f.n++; if (wild && f.n < 2) next(f, GANS.aim); else { f.n = 0; next(f, GANS.sit); } }
          break;
        case GANS.sit:
          if (!f.n) { lift(12, 60); f.heading = Math.PI / 2; if (to(cx, cy, 130) < 3) { stop(f); f.n = 1; f.t = 0; f.z = 0; f.guard = 14; w.emit({ t: 'stun', x: f.x, y: f.y - 26 }); } else if (f.t > 0.02) f.t = 0.02; }
          else { stop(f); f.z = 0; if (f.t > (wild ? 5 : 6) || f.guard <= 0) { f.n = -1; f.guard = -1; next(f, GANS.rise); w.hero.safe = Math.max(w.hero.safe, 1); w.emit({ t: 'flap', x: f.x, y: f.y }); } }
          break;
        case GANS.rise: stop(f); lift(26, 50); if (f.t > 0.6) next(f, GANS.fly); break;
      }
    },
    hit(f, _w, how, dmg) {
      if (f.mode !== GANS.sit || f.n !== 1 || how === 'ahorn' || how === 'ranke') return 0;
      f.guard -= dmg; return dmg;
    },
  },
};
