import { T, type BossKind } from './room';
import type { World } from './world';

export interface Boss {
  kind: BossKind; x: number; y: number; vx: number; vy: number; hp: number; max: number; face: 1 | -1;
  mood: string; t: number; n: number; hurt: number; lashed: number; stun: number; awake: boolean; dead: number; tx: number; last: string;
}
export const BOSSES: Record<BossKind, { name: string; title: string; hp: number; w: number; h: number; hurts: number }> = {
  maulwurf: { name: 'Baron Buddel', title: 'gräbt, wo er will', hp: 16, w: 16, h: 30, hurts: 1 },
  krabbe: { name: 'Klunkerkarla', title: 'teilt nicht gern', hp: 24, w: 24, h: 28, hurts: 1 },
  quietsch: { name: 'Admiral Quietsch', title: 'Herr der Badewanne', hp: 30, w: 24, h: 40, hurts: 1 },
  schnecke: { name: 'Dampf-Ottokar', title: 'hat Druck auf dem Kessel', hp: 36, w: 26, h: 38, hurts: 1 },
  laterne: { name: 'Laternella', title: 'träumt im Dunkeln', hp: 42, w: 22, h: 34, hurts: 1 },
  storch: { name: 'Graf Adebar', title: 'sitzt auf dem Brunnen', hp: 60, w: 15, h: 58, hurts: 2 },
};
export const newBoss = (kind: BossKind, x: number, y: number, tough = 1): Boss => { const hp = Math.round(BOSSES[kind].hp * tough); return { kind, x, y, vx: 0, vy: 0, hp, max: hp, face: -1, mood: 'schlaf', t: 0, n: 0, hurt: 0, lashed: -1, stun: 0, awake: false, dead: 0, tx: 0, last: '' }; };

/** Out of reach: under the ground, in the shell or behind the beak. */
export function shut(b: Boss) { return !b.awake || (b.stun <= 0 && ((b.kind === 'maulwurf' && (b.mood === 'grab' || b.mood === 'warn')) || (b.kind === 'krabbe' && b.mood === 'kreisel') || (b.kind === 'schnecke' && b.mood === 'rolle'))); }
/** Does touching it hurt right now? */
export const sharp = (b: Boss) => b.awake && b.stun <= 0 && !(b.kind === 'maulwurf' && (b.mood === 'grab' || b.mood === 'warn' || b.mood === 'wirr')) && b.mood !== 'pause' && b.mood !== 'muede' && b.t > 0.3;

export function stepBoss(b: Boss, w: World, dt: number) {
  const h = w.hero, W = w.room.w * T, floor = 12 * T, left = 26, right = W - 26, angry = b.hp < b.max * 0.5, to = (h.x < b.x ? -1 : 1) as 1 | -1, set = (m: string) => { b.mood = m; b.t = 0; b.n = 0; };
  const in_ = (x: number, m = 0) => Math.max(left + m, Math.min(right - m, x)), at = (s: number) => b.t >= s && b.t - dt < s, fall = (g = 700) => { b.vy += g * dt; b.y += b.vy * dt; if (b.y >= floor) { b.y = floor; const hard = b.vy > 60; b.vy = 0; return hard; } return false; };
  const choose = (list: string[]) => { const l = list.filter((m) => m !== b.last); b.last = l[Math.floor(w.rnd() * l.length)]; set(b.last); };
  b.t += dt; b.hurt -= dt; b.stun -= dt;
  if (b.dead) { b.dead += dt; return; }
  if (b.stun > 0) { b.vx = 0; if (b.kind !== 'laterne' && b.kind !== 'quietsch') fall(); return; }
  switch (b.kind) {
    case 'maulwurf':
      switch (b.mood) {
        case 'pause': if (b.t > 0.5) { set('grab'); w.say('dig', b.x, floor); } break;
        case 'grab': b.y = floor; b.x = in_(b.x + Math.sign(h.x - b.x) * Math.min(Math.abs(h.x - b.x), (angry ? 150 : 112) * dt)); if (b.t > (angry ? 0.9 : 1.4) && Math.abs(h.x - b.x) < 26 || b.t > 2.6) set('warn'); break;
        case 'warn': if (b.t > (angry ? 0.36 : 0.5)) { set('sprung'); b.vy = -330; b.face = to; b.vx = to * 34; w.say('bossjump', b.x, floor); for (const q of angry ? [-2, -1, 0, 1, 2] : [-1.4, -0.5, 0.5, 1.4]) w.shoot({ kind: 'erde', x: b.x, y: floor - 8, vx: q * 58, vy: -210 - Math.abs(q) * -18, g: 420, r: 5, life: 3 }); } break;
        case 'sprung': b.x = in_(b.x + b.vx * dt); if (fall()) { w.say('bossland', b.x, b.y); if (angry && b.last !== 'zwei') { b.last = 'zwei'; set('grab'); } else { b.last = ''; set('wirr'); } if (angry) for (let i = 0; i < 3; i++) w.shoot({ kind: 'erde', x: in_(h.x + (i - 1) * 54), y: 26, vx: 0, vy: 0, g: 240, r: 6, life: 4, wait: 0.5 + i * 0.16 }); } break;
        case 'wirr': if (b.t > (angry ? 1.35 : 1.8)) set('pause'); break;
      }
      break;
    case 'krabbe':
      switch (b.mood) {
        case 'pause': b.face = to; if (b.t > (angry ? 0.45 : 0.75)) choose(['lauf', 'klopf', 'kreisel', 'funkel']); break;
        case 'lauf': b.x = in_(b.x + b.face * (angry ? 92 : 68) * dt); if (Math.abs(h.x - b.x) < 40 && b.t > 0.4) set('klopf'); else if (b.t > 1.8) set('pause'); break;
        case 'klopf': if (at(0.05)) w.say('bosscast', b.x, b.y - 20); if (at(0.5) || (angry && at(0.95))) { w.say('bossland', b.x + b.face * 26, floor); for (const s of [-1, 1]) w.shoot({ kind: 'welle', x: b.x + s * 24, y: floor - 6, vx: s * 128, vy: 0, r: 7, life: 1.7, ghost: true }); } if (b.t > (angry ? 1.35 : 1)) set('pause'); break;
        case 'kreisel': if (at(0.05)) w.say('bosscast', b.x, b.y); if (b.t < 0.55) b.vx = 0; else { if (at(0.55)) b.vx = to * (angry ? 205 : 165); b.x += b.vx * dt; if (b.x < left || b.x > right) { b.x = in_(b.x); b.vx *= -1; b.n++; w.say('bossland', b.x, b.y); if (angry) w.shoot({ kind: 'splitter', x: in_(h.x), y: 24, vx: 0, vy: 0, g: 330, r: 5, life: 3, wait: 0.35 }); } } if (b.n >= 3) set('pause'); break;
        case 'funkel': if (at(0.05)) w.say('bosscast', b.x, b.y - 20); if (at(0.3)) for (let i = 0; i < (angry ? 7 : 5); i++) w.shoot({ kind: 'splitter', x: in_(h.x + (i - (angry ? 3 : 2)) * 46 + (w.rnd() - 0.5) * 14), y: 24, vx: 0, vy: 0, g: 330, r: 5, life: 4, wait: 0.6 + i * 0.1 }); if (b.t > 1.7) set('pause'); break;
      }
      break;
    case 'quietsch': {
      const surf = 11 * T + 6, l = 176, r = W - 176;
      if (b.mood !== 'hops') b.y = surf + Math.sin(w.time * 2.2) * 2;
      switch (b.mood) {
        case 'pause': b.face = to; b.x += to * 18 * dt; if (b.t > (angry ? 0.6 : 0.95)) choose(['blasen', 'welle', 'hops', angry ? 'kueken' : 'blasen']); break;
        case 'blasen': if (at(0.1)) w.say('quiek', b.x, b.y - 30); for (let i = 0; i < (angry ? 7 : 5); i++) if (at(0.4 + i * 0.16)) { w.shoot({ kind: 'seife', x: b.x + b.face * 20, y: b.y - 28, vx: (h.x - b.x) * 0.42 + (i - 2) * 22, vy: -86 - i * 9, g: 62, r: 8, life: 5, soft: true, ghost: true }); w.say('blow', b.x, b.y); } if (b.t > 1.9) set('pause'); break;
        case 'welle': if (at(0.05)) { w.say('bosscast', b.x, b.y - 20); b.face = to; } if (b.t > 0.6) { b.x += b.face * (angry ? 236 : 190) * dt; if (b.x < l || b.x > r) { b.x = Math.max(l, Math.min(r, b.x)); b.face = -b.face as 1 | -1; w.say('splashbig', b.x, b.y); if (++b.n > (angry ? 1 : 0)) set('pause'); } } break;
        case 'hops': if (at(0.05)) w.say('bosscast', b.x, b.y); if (b.t > 0.45) { if (!b.n) { b.n = 1; b.vy = -390; b.tx = Math.max(l, Math.min(r, h.x)); b.vx = (b.tx - b.x) / 1.1; w.say('bossjump', b.x, b.y); } b.vy += 700 * dt; b.y += b.vy * dt; b.x += b.vx * dt; if (b.y > surf && b.vy > 0) { w.say('splashbig', b.x, surf); for (const s of [-1, 1]) for (const v of angry ? [70, 130, 190] : [80, 150]) w.shoot({ kind: 'tropfen', x: b.x + s * 14, y: surf - 6, vx: s * v, vy: -200, g: 420, r: 5, life: 3, ghost: true }); set('pause'); } } break;
        case 'kueken': if (at(0.3)) { w.say('quiek', b.x, b.y - 30); for (const s of [-1, 1]) w.shoot({ kind: 'kueken', x: b.x + s * 26, y: surf - 4, vx: s * 92, vy: 0, r: 7, life: 5, ghost: true, bounce: true }); } if (b.t > 1.1) set('pause'); break;
      }
      break;
    }
    case 'schnecke':
      switch (b.mood) {
        case 'pause': b.face = to; b.x = in_(b.x + to * 22 * dt); if (b.t > (angry ? 0.5 : 0.8)) choose(['schuss', 'rohre', 'rolle', angry ? 'raeder' : 'rohre']); break;
        case 'schuss': if (at(0.05)) w.say('bosscast', b.x, b.y - 30); for (let i = 0; i < (angry ? 5 : 3); i++) if (at(0.5 + i * 0.24)) { const a = Math.atan2(h.y - 9 - (b.y - 30), h.x - b.x); w.shoot({ kind: 'dampf', x: b.x + b.face * 20, y: b.y - 30, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, r: 7, life: 2.6 }); w.say('steam', b.x, b.y); } if (b.t > (angry ? 2 : 1.6)) set('pause'); break;
        case 'rohre': if (at(0.05)) { w.say('bosscast', b.x, b.y - 30); const n = angry ? 6 : 4; for (let i = 0; i < n; i++) w.jet(in_(h.x + (i - (n - 1) / 2) * 62 + (w.rnd() - 0.5) * 20), floor, 0.75 + (angry ? (i % 2) * 0.4 : 0)); } if (b.t > (angry ? 1.7 : 1.9)) set('pause'); break;
        case 'rolle': if (at(0.05)) w.say('bosscast', b.x, b.y); if (b.t > 0.65) { if (!b.vx) b.vx = to * 80; b.vx += Math.sign(b.vx) * 210 * dt; b.vx = Math.max(-270, Math.min(270, b.vx)); b.x += b.vx * dt; if (b.x < left || b.x > right) { b.x = in_(b.x); b.vx = 0; w.say('bossland', b.x, b.y); for (let i = 0; i < 3; i++) w.shoot({ kind: 'mutter', x: in_(h.x + (i - 1) * 50), y: 26, vx: 0, vy: 0, g: 320, r: 5, life: 3, wait: 0.3 + i * 0.12 }); if (angry && !b.n) b.n = 1; else { set('pause'); b.stun = 1.5; w.say('dizzy', b.x, b.y - 40); } } } else b.vx = 0; break;
        case 'raeder': if (at(0.3)) for (const s of [-1, 1]) w.shoot({ kind: 'rad', x: b.x + s * 24, y: floor - 9, vx: s * 118, vy: 0, r: 8, life: 4.5, ghost: true, bounce: true }); if (b.t > 1) set('pause'); break;
      }
      break;
    case 'laterne': {
      const mid = W / 2;
      switch (b.mood) {
        case 'pause': { const a = w.time * 0.9; b.x += (mid + Math.sin(a) * (mid - 110) - b.x) * 1.8 * dt; b.y += (104 + Math.sin(a * 2) * 26 - b.y) * 2.2 * dt; b.face = to; if (b.t > (angry ? 1.1 : 1.6)) choose(['kreis', 'dunkel', 'sog', angry ? 'regen' : 'kreis']); break; }
        case 'kreis': if (at(0.05)) w.say('bosscast', b.x, b.y - 20); for (const q of angry ? [0.55, 1, 1.45] : [0.6, 1.2]) if (at(q)) { const n = 9, o = w.rnd() * 7; for (let i = 0; i < n; i++) w.shoot({ kind: 'licht', x: b.x, y: b.y - 16, vx: Math.cos(o + (i / n) * 6.283) * 78, vy: Math.sin(o + (i / n) * 6.283) * 78, r: 5, life: 3.4, ghost: true }); w.say('orb', b.x, b.y); } if (b.t > 1.9) set('pause'); break;
        case 'dunkel': if (at(0.05)) w.say('dark', b.x, b.y); if (b.t < 0.7) break; if (at(0.7)) { b.face = w.rnd() < 0.5 ? 1 : -1; b.x = b.face > 0 ? 30 : W - 30; b.y = Math.min(floor - 4, h.y + 8); w.say('glint', b.x + b.face * 14, b.y - 30); } if (b.t > (angry ? 1.35 : 1.55)) { b.x += b.face * (angry ? 330 : 285) * dt; if (b.x < 24 || b.x > W - 24) { b.x = Math.max(24, Math.min(W - 24, b.x)); if (angry && !b.n) { b.n = 1; b.t = 0.68; } else set('pause'); } } break;
        case 'sog': b.face = to; if (at(0.05)) w.say('bosscast', b.x, b.y); b.y += (floor - 26 - b.y) * 3 * dt; if (b.t > 0.7 && b.t < 2.5) { const p = Math.sign(b.x - h.x) * (angry ? 92 : 72) * dt; if (!w.terrain.hits(h.x + p - 7, h.y - 16, h.x + p + 7, h.y - 1)) h.x += p; w.say('suck', b.x + b.face * 24, b.y - 14); } if (b.t > 2.9) set('pause'); break;
        case 'regen': for (let i = 0; i < 9; i++) if (at(0.3 + i * 0.17)) w.shoot({ kind: 'licht', x: 40 + w.rnd() * (W - 80), y: 24, vx: 0, vy: 74, r: 5, life: 3.4, ghost: true }); if (b.t > 2.1) set('pause'); break;
      }
      break;
    }
    case 'storch':
      switch (b.mood) {
        case 'pause': b.face = to; b.x = in_(b.x + to * 30 * dt); fall(); if (b.t > (angry ? 0.45 : 0.8)) choose(Math.abs(h.x - b.x) < 80 ? ['pick', 'pick2', 'klapper', 'flug'] : ['klapper', 'sturz', 'flug', angry ? 'wind' : 'sturz']); break;
        case 'pick2': b.mood = 'pick'; break;
        case 'pick': if (at(0.05)) w.say('bosscast', b.x, b.y - 50); if (at(0.5) || (angry && at(0.95))) { b.tx = b.x + b.face * 38; w.say('peck', b.tx, floor); w.strike(b.tx, floor - 12, 22); w.shoot({ kind: 'welle', x: b.tx, y: floor - 6, vx: b.face * 140, vy: 0, r: 7, life: 1.8, ghost: true }); b.face = to; } if (b.t > (angry ? 1.35 : 1.05)) set('pause'); break;
        case 'klapper': for (let i = 0; i < (angry ? 5 : 3); i++) if (at(0.4 + i * 0.36)) { w.say('clack', b.x + b.face * 26, b.y - 46); w.shoot({ kind: 'klapp', x: b.x + b.face * 26, y: i % 2 ? floor - 36 : floor - 10, vx: b.face * 158, vy: 0, r: 8, life: 3.6, ghost: true }); } if (b.t > (angry ? 2.4 : 1.8)) set('pause'); break;
        case 'flug': if (at(0.05)) { w.say('wings', b.x, b.y - 30); b.tx = b.x < W / 2 ? W - 60 : 60; } if (b.t < 0.5) break; b.y += (76 - b.y) * 4 * dt; b.face = b.tx > b.x ? 1 : -1; b.x += b.face * 176 * dt; b.n += dt; if (b.n > (angry ? 0.2 : 0.3)) { b.n = 0; w.shoot({ kind: 'daune', x: b.x, y: b.y - 10, vx: 0, vy: 40, g: 60, r: 5, life: 4, wave: true }); } if (Math.abs(b.x - b.tx) < 8) set('sturz'); break;
        case 'sturz': if (at(0.05)) { w.say('wings', b.x, b.y - 30); b.vy = 0; } if (b.t < 0.5) { b.y += (70 - b.y) * 6 * dt; b.face = to; b.tx = in_(h.x); } else if (b.t < 0.75) { b.y += (64 - b.y) * 6 * dt; } else { const dx = b.tx - b.x; b.x += Math.sign(dx) * Math.min(Math.abs(dx), 330 * dt); b.y += 330 * dt; if (b.y >= floor) { b.y = floor; b.vy = 0; w.say('bossland', b.x, floor); for (const s of [-1, 1]) w.shoot({ kind: 'welle', x: b.x + s * 12, y: floor - 6, vx: s * 150, vy: 0, r: 7, life: 1.5, ghost: true }); set('muede'); } } break;
        case 'muede': fall(); if (b.t > (angry ? 0.8 : 1.15)) set('pause'); break;
        case 'wind': fall(); if (at(0.05)) w.say('wings', b.x, b.y - 30); if (b.t > 0.6 && b.t < 2.6) { const p = b.face * 84 * dt; if (!w.terrain.hits(h.x + p - 7, h.y - 16, h.x + p + 7, h.y - 1)) h.x += p; if ((b.n += dt) > 0.3) { b.n = 0; w.shoot({ kind: 'daune', x: b.x + b.face * 16, y: floor - 8 - w.rnd() * 66, vx: b.face * 190, vy: 0, r: 5, life: 3 }); } w.say('gust', b.x, b.y); } if (b.t > 3) set('pause'); break;
      }
      break;
  }
}
