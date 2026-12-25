/** Plays a boss fight: tries a handful of moves in a copy of the world and takes the best one. */
import type { Pad } from '../sim/hero';
import { World } from '../sim/world';

const MOVES: Pad[] = [];
for (const x of [0, 1, -1]) { MOVES.push({ x, y: 0, jump: false, tongue: false }, { x, y: 0, jump: true, tongue: false }); }
for (const x of [1, -1]) MOVES.push({ x, y: 0, jump: false, tongue: true }, { x, y: 0, jump: true, tongue: true });
MOVES.push({ x: 0, y: -1, jump: false, tongue: true }, { x: 0, y: -1, jump: true, tongue: true });

export function copy(w: World): World {
  const c: World = Object.assign(Object.create(World.prototype), w);
  c.hero = { ...w.hero }; c.boss = w.boss && { ...w.boss }; c.shots = w.shots.map((q) => ({ ...q })); c.jets = w.jets.map((q) => ({ ...q })); c.foes = w.foes.map((q) => ({ ...q })); c.coins = []; c.events = [];
  c.s = { ...w.s, here: null, bosses: [...w.s.bosses], items: [...w.s.items], seen: [...w.s.seen], broken: {} }; c.gone = new Set(w.gone); return c;
}
const press = (p: Pad, i: number): Pad => ({ ...p, jump: p.jump && i > 0 && i < 20, tongue: p.tongue && i % 14 > 0 && i % 14 < 5 });
function value(w: World, p: Pad, ahead: number) {
  const c = copy(w), hp = c.s.hp, b = c.boss!, was = b.hp;
  let sore = 0, now = hp;
  // A hit that is still far away can be dodged later.
  for (let i = 0; i < ahead && !c.dead; i++) { c.step(1 / 60, press(p, i)); if (c.s.hp < now) { sore += 400 * (1 - (i / ahead) * 0.85); now = c.s.hp; } }
  const far = Math.abs(c.hero.x - b.x);
  return -sore + (was - b.hp) * 22 - Math.abs(far - 40) * 0.14 - (Math.abs(c.hero.x - (c.room.w * 8)) > c.room.w * 8 - 40 ? 5 : 0);
}
export interface Fight { won: boolean; seconds: number; hits: number }
/** `late`: how many frames the bot reacts too late, like a person does. */
export function fight(w: World, { ahead = 44, every = 10, late = 0, limit = 240 } = {}): Fight {
  let pad = MOVES[0], since = 0, hits = 0; const line: Pad[] = [], start = w.s.time;
  while (w.s.time - start < limit) {
    if (since % every === 0) { let best = -1e9; for (const p of MOVES) { const v = value(w, p, ahead); if (v > best) { best = v; pad = p; } } since = 0; }
    line.push(press(pad, since)); since++;
    w.step(1 / 60, line.length > late ? line.shift()! : { x: 0, y: 0, jump: false, tongue: false });
    for (const e of w.events) if (e.t === 'ouch' || e.t === 'thorn') { hits++; } w.events = [];
    if (w.dead) return { won: false, seconds: w.s.time - start, hits };
    if (w.boss?.dead) return { won: true, seconds: w.s.time - start, hits };
  }
  return { won: false, seconds: limit, hits };
}
