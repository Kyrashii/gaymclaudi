import type { Season, Weather } from './data';
import { PERSON_IDS, type PersonId } from './people';
import { story, type Story } from './stories';

export interface Actor { id: string; sheet: string; x: number; y: number; z: number; face: number; moving: boolean; t: number; hop: number; hidden: boolean; hat: boolean; emo: { sign: string; left: number } | null; to: { x: number; y: number; v: number; leap?: { t: number; x: number; y: number } } | null; follow: string | null; dance: string | null }
export interface Prop { id: string; sheet: string; x: number; y: number; z: number; to: [number, number, number] | null; follow: string | null }
/** What the outside has to show or play. */
export type Cue = { t: 'fx'; kind: string; x: number; y: number } | { t: 'sfx' | 'song'; name: string } | { t: 'photo' } | { t: 'step'; x: number; y: number };
const SIDE: Record<string, number> = { l: Math.PI, r: 0, u: -Math.PI / 2, d: Math.PI / 2 };
const SHEET: Record<string, string> = { kruemel: 'katze', kueken1: 'ente-klein', kueken2: 'ente-klein', kueken3: 'ente-klein', kueken4: 'ente-klein' };
export const parse = (s: Story) => s.script.trim().split('\n').map((l) => l.trim());

/** Plays one scene. It knows nothing of the farm, so time and work outside stand still. */
export class Stage {
  readonly story: Story;
  actors = new Map<string, Actor>(); props = new Map<string, Prop>(); balls: { a: Actor; b: Actor; t: number }[] = [];
  cam: [number, number]; private aim: string | null = null;
  hour: number | null = null; readonly season: Season | null; readonly weather: Weather | null;
  /** Waits for a tap, or for an answer when there are choices. */
  line: { who: string | null; text: string; choices: string[] } | null = null;
  cues: Cue[] = []; done = false; t = 0;
  private steps: string[]; private i = 0; private pause = 0; private answer = 0; private waitFor: 'walk' | 'balls' | null = null;
  constructor(id: string, readonly replay = false) {
    this.story = story(id); this.steps = parse(this.story); this.cam = [...this.story.at]; this.season = this.story.season ?? null; this.weather = this.story.weather ?? (this.story.season ? null : 'sonne');
    // Whoever is there from the start and the first look of the camera are set before the curtain opens.
    while (/^(at|cam|hour|prop|song) /.test(this.steps[this.i] ?? '')) this.run(this.steps[this.i++]);
  }
  get busy() { return [...this.actors.values()].some((a) => a.to) || [...this.props.values()].some((p) => p.to); }
  actor(id: string) { const a = this.actors.get(id); if (!a) throw new Error(`${this.story.id}: nobody called ${id}`); return a; }
  private place(id: string, x: number, y: number, side = 'd') { this.actors.set(id, { id, sheet: SHEET[id] ?? id, x, y, z: 0, face: SIDE[side] ?? SIDE.d, moving: false, t: this.actors.size * 0.7, hop: 0, hidden: false, hat: this.actors.get(id)?.hat ?? false, emo: null, to: null, follow: null, dance: null }); }
  /** A tap: the next line. */
  next(answer = 0) { if (!this.line) return; if (this.line.choices.length) { if (!answer) return; this.answer = answer; } this.line = null; }

  step(dt: number) {
    this.t += dt;
    for (const a of this.actors.values()) this.move(a, dt);
    for (const p of this.props.values()) {
      const f = p.follow && this.actors.get(p.follow), goal = f ? [f.x - Math.cos(f.face) * 1.1, f.y - Math.sin(f.face) * 0.9, 22 + Math.sin(this.t * 6) * 4] : p.to;
      if (!goal) continue;
      const dx = goal[0] - p.x, dy = goal[1] - p.y, l = Math.hypot(dx, dy), v = Math.min(l, (f ? 4.6 : 3) * dt); if (l > 0.01) { p.x += (dx / l) * v; p.y += (dy / l) * v; }
      p.z += (goal[2] - p.z) * Math.min(1, dt * 4); if (!f && l < 0.03) p.to = null;
      for (const a of this.actors.values()) if (a.follow === `*${p.id}`) { a.x = p.x - 0.85; a.y = p.y - 0.1; }
    }
    this.balls = this.balls.filter((b) => { b.t += dt / 0.55; if (b.t < 1) return true; b.b.hop = 0.35; b.b.face = Math.atan2(b.a.y - b.b.y, b.a.x - b.b.x); this.cues.push({ t: 'fx', kind: 'snow', x: b.b.x, y: b.b.y - 0.9 }, { t: 'sfx', name: 'schnee' }); return false; });
    if (this.aim) { const a = this.actor(this.aim); this.cam = [a.x, a.y - 0.8]; }
    if ((this.pause -= dt) > 0 || this.line) return;
    if (this.waitFor === 'walk' && this.busy) return; if (this.waitFor === 'balls' && this.balls.length) return;
    this.waitFor = null; this.pause = 0;
    while (!this.line && !this.waitFor && this.pause <= 0) { if (this.i >= this.steps.length) { this.done = true; return; } this.run(this.steps[this.i++]); }
  }
  private move(a: Actor, dt: number) {
    a.t += dt; a.hop = Math.max(0, a.hop - dt); if (a.emo && (a.emo.left -= dt) < 0) a.emo = null;
    if (a.to?.leap) { const l = a.to.leap; l.t = Math.min(1, l.t + dt / 0.5); a.x = l.x + (a.to.x - l.x) * l.t; a.y = l.y + (a.to.y - l.y) * l.t; a.z = Math.sin(l.t * Math.PI) * 22; if (l.t >= 1) { a.to = null; a.z = 0; } return; }
    if (a.dance) { const b = this.actors.get(a.dance)!, first = a.id < b.id, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, w = this.t * 1.9 + (first ? 0 : Math.PI); a.x = mx + Math.cos(w) * 0.5; a.y = my + Math.sin(w) * 0.32; a.face = w + Math.PI; a.moving = true; return; }
    let gx: number, gy: number, v: number;
    if (a.follow && a.follow[0] !== '*' && !a.to) { const f = this.actors.get(a.follow)!, d = Math.hypot(f.x - a.x, f.y - a.y); if (d < 0.95) { a.moving = false; return; } gx = f.x; gy = f.y; v = Math.min(4.4, 1.6 + (d - 0.9) * 3); }
    else if (a.to) { gx = a.to.x; gy = a.to.y; v = a.to.v; } else { a.moving = false; return; }
    const dx = gx - a.x, dy = gy - a.y, l = Math.hypot(dx, dy);
    if (l <= v * dt) { a.x = gx; a.y = gy; a.to = null; a.moving = false; return; }
    const before = Math.floor(a.t * 3.4); a.x += (dx / l) * v * dt; a.y += (dy / l) * v * dt; a.face = Math.atan2(dy, dx); a.moving = true; if (Math.floor((a.t + dt) * 3.4) !== before) this.cues.push({ t: 'step', x: a.x, y: a.y });
  }
  private run(raw: string) {
    let l = raw; const only = /^([12])> (.*)$/.exec(l); if (only) { if (Number(only[1]) !== this.answer) return; l = only[2]; }
    const said = /^(\w*): (.*)$/.exec(l);
    if (said) { const who = said[1] || null; if (who) this.actor(who); this.line = { who, text: said[2], choices: [] }; return; }
    if (l[0] === '?') { this.line = { who: null, text: '', choices: l.slice(1).split('|').map((c) => c.trim()) }; return; }
    const on = l.endsWith(' &'), [cmd, a, b, c, d] = l.replace(/ &$/, '').split(' '), x = Number(b), y = Number(c), each = (f: (q: Actor) => void) => (a === 'all' ? [...this.actors.values()] : [this.actor(a)]).forEach(f);
    switch (cmd) {
      case 'at': case 'put': this.place(a, x, y, d); break;
      case 'hide': this.actor(a).hidden = true; break;
      case 'go': case 'run': { const q = this.actor(a); q.follow = null; q.dance = null; q.to = { x, y, v: cmd === 'run' ? 5.6 : 2.7 }; if (!on) this.waitFor = 'walk'; break; }
      case 'jump': { const q = this.actor(a); q.face = Math.atan2(y - q.y, x - q.x); q.to = { x, y, v: 0, leap: { t: 0, x: q.x, y: q.y } }; if (!on) this.waitFor = 'walk'; break; }
      case 'follow': { const p = this.props.get(a); if (p) { p.follow = b ?? null; p.to = null; } else this.actor(a).follow = b ?? null; break; }
      case 'ride': this.actor(a).follow = b ? `*${b}` : null; break;
      case 'dance': this.actor(a).dance = b; this.actor(b).dance = a; break;
      case 'look': { const q = this.actor(a); if (b in SIDE) q.face = SIDE[b]; else { const o = this.actor(b); q.face = Math.atan2(o.y - q.y, o.x - q.x); } this.pause = 0.12; break; }
      case 'emo': this.actor(a).emo = { sign: b, left: 1.7 }; if (!on) this.pause = 0.9; break;
      case 'hop': each((q) => { q.hop = 0.7; }); if (!on) this.pause = 0.45; break;
      case 'hat': each((q) => { if (q.id !== 'pip' && q.sheet === q.id) q.hat = true; }); this.cues.push({ t: 'sfx', name: 'place' }); break;
      case 'fx': this.cues.push({ t: 'fx', kind: a, x, y }); if (a === 'star') this.pause = 0.35; break;
      case 'prop': if (!b) this.props.delete(a); else this.props.set(a, { id: a, sheet: b, x: Number(c), y: Number(d), z: Number(l.split(' ')[5] ?? 0), to: null, follow: null }); break;
      case 'fly': { const p = this.props.get(a); if (!p) throw new Error(`${this.story.id}: no ${a}`); p.follow = null; p.to = [x, y, Number(d ?? 0)]; if (this.i > 0 && !on) this.waitFor = 'walk'; break; }
      case 'ball': this.balls.push({ a: this.actor(a), b: this.actor(b), t: 0 }); this.actor(a).face = Math.atan2(this.actor(b).y - this.actor(a).y, this.actor(b).x - this.actor(a).x); this.pause = 0.28; if (this.steps[this.i]?.[0] !== 'b') this.waitFor = 'balls'; break;
      case 'cam': if (b === undefined) this.aim = a; else { this.aim = null; this.cam = [Number(a), x]; } break;
      case 'hour': this.hour = Number(a); break;
      case 'song': case 'sfx': this.cues.push({ t: cmd, name: a }); break;
      case 'photo': this.cues.push({ t: 'photo' }); this.pause = 0.4; break;
      case 'wait': this.pause = Number(a); break;
      case 'sync': this.waitFor = 'walk'; break;
      default: throw new Error(`${this.story.id}: ${l}`);
    }
  }
  /** Neighbours who took part. */
  get cast(): PersonId[] { return PERSON_IDS.filter((p) => this.actors.has(p)); }
}
