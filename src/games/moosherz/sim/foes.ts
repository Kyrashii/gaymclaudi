import { clamp } from '@kit/math';
import type { World } from './world';

export type FoeId = 'tropf' | 'distel' | 'kaefer' | 'blume' | 'fledder' | 'krabbe' | 'assel' | 'flocke' | 'wicht' | 'schaf' | 'donner' | 'nebel' | 'nebelkind';
export type BossId = 'knurz' | 'klapp' | 'widder' | 'dornling' | 'gans';
export type How = 'nadel' | 'wirbel' | 'ahorn' | 'nuss' | 'ranke' | 'glut' | 'spiegel' | 'rolle' | 'blitz';

export interface FoeDef { name: string; hp: number; dmg: number; r: number; speed: number; /** Pushed by hits: 0 is immovable. */ light: number; fly?: boolean }
export const FOES: Record<FoeId | BossId, FoeDef> = {
  tropf: { name: 'Tautropf', hp: 2, dmg: 1, r: 7, speed: 60, light: 1 },
  distel: { name: 'Pieksel', hp: 3, dmg: 1, r: 7, speed: 26, light: 1 },
  kaefer: { name: 'Schildkäfer', hp: 4, dmg: 1, r: 8, speed: 34, light: 0.6 },
  blume: { name: 'Spuckblume', hp: 3, dmg: 1, r: 8, speed: 0, light: 0 },
  fledder: { name: 'Fledder', hp: 1, dmg: 1, r: 6, speed: 58, light: 1.3, fly: true },
  krabbe: { name: 'Klackkrabbe', hp: 3, dmg: 1, r: 8, speed: 105, light: 0.8 },
  assel: { name: 'Rollassel', hp: 4, dmg: 2, r: 8, speed: 135, light: 0.7 },
  flocke: { name: 'Flöckling', hp: 3, dmg: 1, r: 7, speed: 40, light: 1, fly: true },
  wicht: { name: 'Dornwicht', hp: 5, dmg: 2, r: 7, speed: 70, light: 0.8 },
  schaf: { name: 'Pusteschäfchen', hp: 5, dmg: 1, r: 9, speed: 30, light: 0.8, fly: true },
  donner: { name: 'Donnerchen', hp: 5, dmg: 1, r: 8, speed: 52, light: 0.9, fly: true },
  nebel: { name: 'Nebling', hp: 6, dmg: 1, r: 9, speed: 34, light: 0.9, fly: true },
  nebelkind: { name: 'Neblingskind', hp: 2, dmg: 1, r: 6, speed: 58, light: 1.4, fly: true },
  knurz: { name: 'Knurz, der Knollenkönig', hp: 22, dmg: 2, r: 17, speed: 62, light: 0 },
  klapp: { name: 'Klapp, die Mühlenkrabbe', hp: 34, dmg: 2, r: 18, speed: 70, light: 0 },
  widder: { name: 'Der Frostwidder', hp: 44, dmg: 2, r: 17, speed: 215, light: 0 },
  dornling: { name: 'Dornling', hp: 54, dmg: 2, r: 15, speed: 50, light: 0 },
  gans: { name: 'Plustra, die Wolkengans', hp: 56, dmg: 2, r: 17, speed: 150, light: 0, fly: true },
};

export interface Foe {
  id: number; kind: FoeId | BossId; def: FoeDef;
  x: number; y: number; px: number; py: number; z: number;
  vx: number; vy: number;
  /** Push from hits, fades on its own. */
  kvx: number; kvy: number;
  /** Direction it looks at, radians. */
  heading: number;
  hp: number; max: number;
  /** State of the brain and seconds in it. */
  mode: number; t: number; age: number;
  hurt: number; stun: number;
  big: boolean; boss: boolean;
  room: number;
  /** Free counter for brains. */
  n: number; guard: number;
}

const near = (f: Foe, w: World) => Math.hypot(w.hero.x - f.x, w.hero.y - f.y);
const to = (f: Foe, w: World) => Math.atan2(w.hero.y - f.y, w.hero.x - f.x);
export const gap = (a: number, b: number) => Math.abs(((((a - b) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
const go = (f: Foe, a: number, v: number) => { f.vx = Math.cos(a) * v; f.vy = Math.sin(a) * v; f.heading = a; };
const next = (f: Foe, mode: number) => { f.mode = mode; f.t = 0; };

/** One brain per kind. They set `vx`/`vy`; the world moves and collides. Returns nothing. */
export const BRAINS: Record<FoeId, (f: Foe, w: World, dt: number) => void> = {
  // Sits, squashes, hops at the hero.
  tropf(f, w) {
    if (f.mode === 0) { f.vx = f.vy = 0; f.z = 0; if (f.t > 0.65 + (f.id % 5) * 0.09) { go(f, near(f, w) < 120 ? to(f, w) + w.rng.range(-0.35, 0.35) : w.rng.range(0, 6.28), f.def.speed); next(f, 1); } }
    else { f.z = Math.sin(clamp(f.t / 0.42) * Math.PI) * 9; if (f.t > 0.42) next(f, 0); }
  },
  // Strolls, then puffs up its spikes: only fire, bombs or patience help while it is round.
  distel(f, w) {
    if (f.mode === 0) { if (f.t < 0.02 || f.t > f.n) { f.n = f.t + 0.8; go(f, near(f, w) < 90 ? to(f, w) + w.rng.range(-0.7, 0.7) : w.rng.range(0, 6.28), f.def.speed); } if (f.age > 1.2 && f.t > 1.7 && near(f, w) < 80) { f.n = 0; next(f, 1); } }
    else if (f.mode === 1) { f.vx = f.vy = 0; if (f.t > 0.35) next(f, 2); }
    else { f.vx = f.vy = 0; if (f.t > 1.3) { f.n = 0; next(f, 0); } }
  },
  // Always turns its shield to the hero, but turns slowly and needs a breath after a lunge.
  kaefer(f, w, dt) {
    const a = to(f, w), d = near(f, w);
    const turn = Math.atan2(Math.sin(a - f.heading), Math.cos(a - f.heading));
    if (f.mode === 0) {
      f.heading += clamp(turn, -1.9 * dt, 1.9 * dt);
      const v = d < 130 ? f.def.speed : 0; f.vx = Math.cos(f.heading) * v; f.vy = Math.sin(f.heading) * v;
      if (d < 52 && Math.abs(turn) < 0.4 && f.t > 1.3) next(f, 1);
    } else if (f.mode === 1) { f.vx = f.vy = 0; if (f.t > 0.4) { w.emit({ t: 'dash', x: f.x, y: f.y }); next(f, 2); } }
    else if (f.mode === 3) { f.vx = f.vy = 0; if (f.t > 0.75) next(f, 0); }
    else { const v = 150 * (1 - f.t / 0.4); f.vx = Math.cos(f.heading) * v; f.vy = Math.sin(f.heading) * v; if (f.t > 0.4) next(f, 3); }
  },
  blume(f, w) {
    f.vx = f.vy = 0; f.heading = to(f, w);
    if (f.mode === 0) { if (near(f, w) < 150 && f.t > 1.5) next(f, 1); }
    else if (f.t > 0.45) { w.shoot('samen', f.x, f.y - 2, f.heading, 92); if (f.big) for (const s of [-0.4, 0.4]) w.shoot('samen', f.x, f.y - 2, f.heading + s, 92); next(f, 0); }
  },
  fledder(f, w, dt) {
    f.z = 13 + Math.sin(f.age * 5) * 3;
    const want = near(f, w) < 125 ? to(f, w) : f.n;
    if (f.t > 1.4) { f.n = w.rng.range(0, 6.28); next(f, 0); }
    const k = 2.6 * dt; f.vx += (Math.cos(want) * f.def.speed - f.vx) * k + Math.cos(f.age * 7) * 2; f.vy += (Math.sin(want) * f.def.speed - f.vy) * k + Math.sin(f.age * 9) * 2;
    f.heading = Math.atan2(f.vy, f.vx);
  },
  // Waits, then darts sideways past the hero.
  krabbe(f, w) {
    if (f.mode === 0) { f.vx = f.vy = 0; f.heading = Math.PI / 2; if (f.t > 0.7 + (f.id % 4) * 0.12) { const a = to(f, w); f.vx = Math.sign(Math.cos(a) || 1) * f.def.speed; f.vy = near(f, w) < 140 ? clamp((w.hero.y - f.y) * 1.3, -60, 60) : w.rng.range(-50, 50); next(f, 1); } }
    else if (f.t > 0.55) next(f, 0);
  },
  // Rolls in a straight line when the hero is in line; a wall makes it dizzy.
  assel(f, w) {
    if (f.mode === 0) {
      if (f.t < 0.02 || f.t > f.n) { f.n = f.t + 1; go(f, w.rng.int(0, 3) * (Math.PI / 2), 24); }
      const dx = w.hero.x - f.x, dy = w.hero.y - f.y;
      if (f.t > 0.7 && near(f, w) < 170 && (Math.abs(dx) < 12 || Math.abs(dy) < 12)) { go(f, Math.abs(dx) < Math.abs(dy) ? (dy > 0 ? Math.PI / 2 : -Math.PI / 2) : dx > 0 ? 0 : Math.PI, 0); f.n = 0; next(f, 1); }
    } else if (f.mode === 1) { f.vx = f.vy = 0; if (f.t > 0.45) { go(f, f.heading, f.def.speed); w.emit({ t: 'dash', x: f.x, y: f.y }); next(f, 2); } }
    else { go(f, f.heading, f.def.speed); if (f.t > 2.4) next(f, 0); }
  },
  // Keeps its distance and throws three splinters.
  flocke(f, w, dt) {
    f.z = 8 + Math.sin(f.age * 3) * 2;
    const d = near(f, w), a = to(f, w), want = d < 62 ? a + Math.PI : d > 105 && d < 170 ? a : a + Math.PI / 2 * (f.id % 2 ? 1 : -1), v = d < 170 ? f.def.speed : 12;
    f.vx += (Math.cos(want) * v - f.vx) * 2 * dt; f.vy += (Math.sin(want) * v - f.vy) * 2 * dt; f.heading = a;
    if (f.mode === 0) { if (d < 150 && f.t > 2) next(f, 1); }
    else { f.vx *= 0.9; f.vy *= 0.9; if (f.t > 0.5) { for (const s of f.big ? [-0.6, -0.3, 0, 0.3, 0.6] : [-0.32, 0, 0.32]) w.shoot('eis', f.x, f.y - 4, a + s, 88); next(f, 0); } }
  },
  // Skips around the hero, then leaps in.
  wicht(f, w) {
    const a = to(f, w), d = near(f, w);
    if (f.mode === 0) { if (f.t > f.n) { f.n = f.t + 0.5; go(f, d < 46 ? a + Math.PI : a + (w.rng.chance(0.5) ? 1.2 : -1.2), d < 160 ? f.def.speed : 0); } f.z = Math.abs(Math.sin(f.age * 9)) * 4; f.heading = a; if (f.t > 1.5 && d < 110) { f.z = 0; f.n = 0; next(f, 1); } }
    else if (f.mode === 1) { f.vx = f.vy = 0; f.heading = a; if (f.t > 0.4) { go(f, a, 190); w.emit({ t: 'dash', x: f.x, y: f.y }); next(f, 2); } }
    else if (f.mode === 2) { f.z = Math.sin(clamp(f.t / 0.4) * Math.PI) * 14; if (f.t > 0.4) { f.z = 0; next(f, 3); } }
    else { f.vx = f.vy = 0; if (f.t > 0.6) next(f, 0); }
  },
  // Takes a deep breath and blows. The wind does not hurt, but the edge is close.
  schaf(f, w, dt) {
    f.z = 5 + Math.sin(f.age * 2.4) * 2;
    const a = to(f, w), d = near(f, w), turn = Math.atan2(Math.sin(a - f.heading), Math.cos(a - f.heading));
    if (f.mode === 0) { f.heading = a; const v = d > 74 && d < 170 ? f.def.speed : d < 44 ? -f.def.speed : 0; f.vx = Math.cos(a) * v; f.vy = Math.sin(a) * v; if (f.t > 1.6 && d < 105) next(f, 1); }
    else if (f.mode === 1) { f.vx = f.vy = 0; f.heading = a; if (f.t > 0.7) { w.emit({ t: 'gust', x: f.x, y: f.y }); next(f, 2); } }
    else { f.vx = f.vy = 0; f.heading += clamp(turn, -0.7 * dt, 0.7 * dt); if (d < 118 && gap(a, f.heading) < 0.45) w.blow(Math.cos(f.heading), Math.sin(f.heading), dt); if (f.t > 1.3) next(f, 0); }
  },
  // Hovers until it is right above the hero, holds still and lets go.
  donner(f, w, dt) {
    f.z = 22 + Math.sin(f.age * 3) * 2;
    const a = to(f, w), d = near(f, w), v = f.mode === 0 && d < 190 ? f.def.speed * clamp(d / 24, 0.2, 1) : 0;
    f.vx += (Math.cos(a) * v - f.vx) * 3 * dt; f.vy += (Math.sin(a) * v - f.vy) * 3 * dt; f.heading = a;
    if (f.mode === 0) { if (f.t > 1.3 && d < 15) { w.warn(f.x, f.y, 17, 0.7, 'blitz'); next(f, 1); } }
    else { f.vx = f.vy = 0; if (f.t > 1.1) next(f, 0); }
  },
  // Drifts along. A strike does not end it, it only makes two of it.
  nebel(f, w, dt) { drift(f, w, dt); },
  nebelkind(f, w, dt) { drift(f, w, dt); },
};
function drift(f: Foe, w: World, dt: number) {
  f.z = 3 + Math.sin(f.age * 3 + f.id) * 2;
  const a = near(f, w) < 150 ? to(f, w) + Math.sin(f.age * 1.7 + f.id * 2) * 0.9 : f.id + f.age * 0.4, v = f.def.speed * (0.7 + Math.sin(f.age * 4 + f.id) * 0.4);
  f.vx += (Math.cos(a) * v - f.vx) * 3 * dt; f.vy += (Math.sin(a) * v - f.vy) * 3 * dt; f.heading = a;
}

/** What a hit does, before bosses get their say. */
export function blocks(f: Foe, how: How, fromX: number, fromY: number): boolean {
  if (how === 'nuss' || f.stun > 0) return false;
  const front = gap(f.heading, Math.atan2(fromY - f.y, fromX - f.x)) < 1.25;
  switch (f.kind) {
    case 'distel': return f.mode === 2 && how !== 'glut';
    case 'kaefer': return front && f.mode !== 1 && f.mode !== 3 && how !== 'ahorn';
    case 'assel': return f.mode === 2 && how !== 'glut';
    default: return false;
  }
}
/** A roller that runs into something sits there with stars around its head. */
export function bump(f: Foe, w: World) {
  if (f.kind === 'assel' && f.mode === 2) { f.stun = 1.7; next(f, 0); w.emit({ t: 'thud', x: f.x, y: f.y }); }
  else if (f.kind === 'fledder') { f.n = Math.atan2(-f.vy, -f.vx); f.vx *= -0.6; f.vy *= -0.6; }
  else if (f.kind === 'distel') f.n = 0;
}
