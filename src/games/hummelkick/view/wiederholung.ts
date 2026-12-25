import { clamp, lerp } from '@kit';
import type { Ball, Player, World } from '../sim/world';

interface Bild { spieler: Player[]; ball: Ball }
const LAENGE = 110, TEMPO = 0.42;

/** Remembers the last two seconds of a match and plays them once more in slow motion. */
export class Wiederholung {
  private band: Bild[] = []; private geist: World | null = null; private t = 0;
  get laeuft() { return !!this.geist; }
  leeren() { this.band = []; this.geist = null; }
  nimm(w: World) {
    const spieler = w.players.map((p) => ({ ...p })), wer = (p: Player | null) => (p ? spieler[w.players.indexOf(p)] ?? null : null), b = w.ball;
    this.band.push({ spieler, ball: { ...b, owner: wer(b.owner), last: wer(b.last), kicker: wer(b.kicker), ziel: wer(b.ziel), super: b.super && { ...b.super } } }); if (this.band.length > LAENGE) this.band.shift();
  }
  /** Shows the recording through a stand-in for the world, so that the view needs to know nothing about it. */
  start(w: World) {
    if (this.band.length < 40) return false; this.t = 0; const wert = (value: unknown) => ({ value, writable: true });
    this.geist = Object.create(w, { players: wert(this.band[0].spieler.map((p) => ({ ...p }))), ball: wert({ ...this.band[0].ball }), phase: wert('spiel'), golden: wert(w.golden) }) as World; return true;
  }
  ende() { this.leeren(); }
  /** Moves on; false once it is over. */
  weiter(dt: number) { this.t += dt * 60 * TEMPO; return this.t < this.band.length + 10; }
  bild(): World {
    const g = this.geist!, i = clamp(this.t, 0, this.band.length - 1), a = this.band[Math.floor(i)], b = this.band[Math.min(this.band.length - 1, Math.floor(i) + 1)], f = i % 1, nah = (p: { x: number; y: number }, q: { x: number; y: number }) => Math.hypot(p.x - q.x, p.y - q.y) < 40;
    g.players.forEach((p, n) => { const u = a.spieler[n], v = b.spieler[n]; Object.assign(p, u, { x: lerp(u.x, v.x, f), y: lerp(u.y, v.y, f) }); });
    const wer = (p: Player | null) => (p ? g.players[a.spieler.indexOf(p)] ?? null : null), u = a.ball, v = b.ball, k = nah(u, v) ? f : 0;
    Object.assign(g.ball, u, { x: lerp(u.x, v.x, k), y: lerp(u.y, v.y, k), z: lerp(u.z, v.z, k), owner: wer(u.owner), last: wer(u.last), kicker: wer(u.kicker), ziel: wer(u.ziel) }); return g;
  }
}
