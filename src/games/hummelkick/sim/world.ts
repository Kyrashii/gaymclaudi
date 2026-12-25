import { Rng, clamp } from '@kit/math';
import { BAR, CX, FIGUREN, GELAENDE, H, W, type Bonus, type FigurId, type Gelaende, type PlatzId, type Regeln, type Stats, type Super, type Talent } from './data';
import { think, keeper } from './ai';

export const DT = 1 / 60, R_BALL = 6, REACH = 11;
export type Tat = 'lauf' | 'schuss' | 'graetsche' | 'sturz' | 'hecht' | 'eis';
export interface Player {
  team: 0 | 1; slot: number; id: FigurId; stats: Stats; talent: Talent;
  x: number; y: number; vx: number; vy: number; dx: number; dy: number;
  /** What the body is doing and for how much longer. */
  tat: Tat; t: number; cool: number; sprint: number;
  /** Scratch values of the AI. */
  zx: number; zy: number; denk: number; druck: number;
}
export interface Ball {
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  /** Turn rate of the path in radians per second. */
  spin: number; kurve: boolean;
  owner: Player | null; last: Player | null; kicker: Player | null; kickT: number;
  /** Who the last pass was meant for. */
  ziel: Player | null; schuss: boolean; fromY: number; /** Where the last kick was. */ sx: number; sy: number;
  super: { art: Super; t: number; ox: number; oy: number; ax: number; ay: number; falsch: number; weg: number } | null;
  loch: number;
}
export interface Statistik { paesse: number; klau: number; brumm: number; kurve: number; frueh: number; fern: number; schuetzen: number[]; schuesse: number; gehalten: number }
export type Ereignis =
  | { art: 'pass' | 'schuss' | 'bande' | 'pfosten' | 'prall' | 'halten' | 'faust' | 'graetsche' | 'klau' | 'sturz' | 'loch' | 'heraus' | 'boing' | 'platsch' | 'laub' | 'welle' | 'wind' | 'anstoss' | 'pfiff' | 'golden' | 'annahme' | 'blase'; x: number; y: number; p?: Player; stark?: number }
  | { art: 'bluete'; team: 0 | 1; n: number; x: number; y: number } | { art: 'super'; p: Player; kind: Super; x: number; y: number }
  | { art: 'tor'; team: 0 | 1; p: Player | null; punkte: number; eigen: boolean; brumm: boolean; kurve: boolean; x: number; y: number };
export interface Kader { id: FigurId; stats: Stats }
/** A set piece: one shot at a goal past figures that stand or pace. */
export interface Szene { x: number; y: number; /** x, y and how far they pace sideways. */ mauer: [number, number, number][]; torwart: boolean; blumen: [number, number][] }
export interface Aufbau { szene?: Szene; platz: PlatzId; heim: Kader[]; gast: Kader[]; regeln: Regeln; staerke: number; seed: number; /** Skill of our own helpers. */ hilfe?: number; /** A second thumb steers the guests. */ zwei?: boolean }
export interface Stand { tore: [number, number]; zeit: number; bluten: [number, number]; stat: Statistik; golden: number }

const neueStatistik = (): Statistik => ({ paesse: 0, klau: 0, brumm: 0, kurve: 0, frueh: 0, fern: 0, schuetzen: [], schuesse: 0, gehalten: 0 });
const inOval = (l: readonly { x: number; y: number; rx: number; ry: number }[], x: number, y: number) => l.some((o) => ((x - o.x) / o.rx) ** 2 + ((y - o.y) / o.ry) ** 2 < 1);

export class World {
  readonly rng: Rng; readonly land: Gelaende; players: Player[] = []; ball!: Ball;
  phase: 'anstoss' | 'spiel' | 'tor' | 'ende' = 'anstoss'; phaseT = 0;
  zeit: number; uhr = 0; tore: [number, number]; bluten: [number, number] = [0, 0]; stat = neueStatistik(); golden = 0;
  events: Ereignis[] = [];
  /** The players the thumbs steer. Without a second thumb only the first one counts. */
  aktiv: [Player, Player]; auto = false; stick: [{ x: number; y: number }, { x: number; y: number }] = [{ x: 0, y: 0 }, { x: 0, y: 0 }];
  get active() { return this.aktiv[0]; } set active(p: Player) { this.aktiv[0] = p; }
  /** Is this side steered by somebody? */
  hand(t: 0 | 1) { return t ? !!this.a.zwei : !this.auto; }
  /** Guests led by the machine: weaker or stronger with the difficulty. */
  private fremd(p: Player) { return p.team === 1 && !this.a.zwei; }
  /** Current half widths of the goals, [top, bottom]. */
  weite: [number, number]; wind = { x: 0, y: 0, t: 6 }; welle = { t: 9, x: W + 40, an: false };
  letzterSchuetze: Player | null = null; ansagen = 0; private lottiZahl = 0; private anstossTeam: 0 | 1 = 0; private nachspiel = 0;
  skill: [number, number];
  /** Seconds the same player has kept Hilde. She gets dizzy from a long run on one foot and is easier to take. */
  allein = 0;
  /** First lesson: the clock rests and nobody steals. */
  schonung = false; gepflueckt = new Set<number>(); ausgang: '' | 'tor' | 'daneben' = ''; private ruhe = 0;

  constructor(readonly a: Aufbau, stand?: Stand) {
    this.rng = new Rng(a.seed); this.land = a.szene ? { ...GELAENDE[a.platz], loecher: [] } : GELAENDE[a.platz]; this.zeit = a.regeln.zeit; this.tore = [...a.regeln.start]; this.weite = [...a.regeln.tor];
    this.skill = [a.hilfe ?? 0.55, a.staerke];
    [a.heim, a.gast].forEach((k, team) => k.slice(0, a.regeln.feld[team] + 1).forEach((m, slot) => this.players.push({ team: team as 0 | 1, slot, id: m.id, stats: m.stats, talent: FIGUREN[m.id].talent, x: 0, y: 0, vx: 0, vy: 0, dx: 0, dy: team ? 1 : -1, tat: 'lauf', t: 0, cool: 0, sprint: 0, zx: 0, zy: 0, denk: 0, druck: 0 })));
    for (const p of this.players) if (p.talent === 'vorrat') this.bluten[p.team] = 1;
    if (stand) { this.tore = [...stand.tore]; this.zeit = stand.zeit; this.bluten = [...stand.bluten]; this.stat = structuredClone(stand.stat); this.golden = stand.golden; }
    this.aktiv = [this.players[1], this.players.find((p) => p.team === 1 && p.slot === 1) ?? this.players[1]];
    if (a.szene) this.aufstellen(); else this.anstoss(0);
  }
  stand(): Stand { return structuredClone({ tore: this.tore, zeit: this.zeit, bluten: this.bluten, stat: this.stat, golden: this.golden }); }

  /* ------------------------------------------------ helpers for the AI and the screen */
  team(t: 0 | 1) { return this.players.filter((p) => p.team === t); }
  torwart(t: 0 | 1) { return this.players.find((p) => p.team === t && !p.slot)!; }
  /** The y of the goal that team `t` shoots at. */
  zielY(t: 0 | 1) { return t ? H : 0; }
  braucht(t: 0 | 1) { return this.a.regeln.brumm ? 2 : this.players.some((p) => p.team === t && p.talent === 'star') ? 3 : 4; }
  brummt(t: 0 | 1) { return this.bluten[t] >= this.braucht(t); }
  /** 0 = fresh, 1 = as dizzy as it gets. Keepers do not run with her. */
  get schwindel() { return this.ball.owner?.slot && !this.schonung ? clamp((this.allein - 1.8) / 2.4) : 0; }
  tempo(p: Player) {
    let v = p.slot ? 60 + p.stats.tempo * 5 : 92;
    if (p.team && this.schonung) v *= 0.55;
    if (this.fremd(p)) v *= 0.88 + this.skill[1] * 0.14;
    if (this.ball.owner === p) v *= (p.talent === 'haken' ? 1 : 0.9) - 0.16 * this.schwindel;
    if (p.sprint > 0) v *= 1.3;
    if (p.talent !== 'wasser' && inOval(this.land.pfuetzen, p.x, p.y)) v *= 0.68;
    if (this.players.some((q) => q.team !== p.team && q.talent === 'schleim' && Math.hypot(q.x - p.x, q.y - p.y) < 34)) v *= 0.78;
    return v;
  }
  private emit(art: Extract<Ereignis, { p?: Player; stark?: number }>['art'], x: number, y: number, p?: Player, stark?: number) { this.events.push({ art, x, y, p, stark } as Ereignis); }

  /* ------------------------------------------------ the thumb */
  /** Finger lifted quickly without a direction: pass, tackle, or throw. */
  tipp(t: 0 | 1 = 0) {
    const { ball: b } = this, p = this.aktiv[t];
    if (this.a.szene) return;
    if (this.phase !== 'spiel' || b.super) return;
    if (b.owner === p) { const to = this.besterPass(p, p.dx, p.dy, 0.6); if (to) this.pass(p, to); else this.schuss(p, CX, 0.5, 0); }
    else if (b.owner?.team !== t) this.graetsche(p, b.x - p.x, b.y - p.y);
  }
  /** A flick. `kraft` 0..1, `bogen` the bend of the finger's path, positive to the right of the direction. */
  wisch(dx: number, dy: number, kraft: number, bogen: number, t: 0 | 1 = 0) {
    const { ball: b } = this, p = this.aktiv[t], s = t ? 1 : -1, l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    if (this.a.szene) return this.frei(dx, dy, kraft, bogen);
    if (this.phase !== 'spiel' || b.super) return;
    if (b.owner !== p) { if (b.owner?.team !== t) this.graetsche(p, dx, dy); return; }
    p.dx = dx; p.dy = dy;
    const vor = dy * s, dist = Math.abs(this.zielY(t) - b.y), hit = vor > 0.15 ? b.x + (dx / vor) * dist : NaN, half = this.weite[t], extra = 14 + dist * 0.2, atGoal = Math.abs(hit - CX) < half + extra;
    const to = p.slot || vor < 0.2 ? this.besterPass(p, dx, dy, 1) : this.besterPass(p, dx, dy, 0.8);
    if (p.slot && atGoal && (dist < 235 ? kraft > 0.22 || !to : !to || kraft > 0.85)) return this.schuss(p, clamp(hit, CX - half + 7, CX + half - 7), kraft, bogen);
    if (to) return this.pass(p, to, bogen);
    this.kick(p, dx, dy, 190 + kraft * 90, 60 + kraft * 70, 0);
    this.emit('pass', b.x, b.y, p);
  }
  graetsche(p: Player, dx: number, dy: number) {
    if (p.tat !== 'lauf' || p.cool > 0 || !p.slot) return;
    const l = Math.hypot(dx, dy) || 1; p.dx = dx / l; p.dy = dy / l; p.tat = 'graetsche'; p.t = p.talent === 'graben' ? 0.42 : 0.28; p.cool = 1.1; p.druck = 0;
    this.emit('graetsche', p.x, p.y, p);
  }

  /* ------------------------------------------------ kicking */
  /** Best team mate in a direction; `strikt` weighs how well the direction has to fit. */
  besterPass(p: Player, dx: number, dy: number, strikt: number) {
    let best: Player | null = null, top = strikt >= 1 ? -0.9 : -3;
    for (const q of this.players) {
      if (q.team !== p.team || q === p || q.tat === 'sturz' || q.tat === 'eis') continue;
      const ex = q.x + q.vx * 0.35 - p.x, ey = q.y + q.vy * 0.35 - p.y, d = Math.hypot(ex, ey) || 1, dot = (ex * dx + ey * dy) / d;
      if (strikt >= 1 && dot < 0.8) continue;
      const s = (dot - 1) * 3 * strikt - d / 700 - this.gegnerNah(q) * 0.5 - (q.slot ? 0 : 1);
      if (s > top) { top = s; best = q; }
    }
    return best;
  }
  /** 0 = free, 1 = an opponent stands on the toes. */
  gegnerNah(p: Player) { let d = 99; for (const q of this.players) if (q.team !== p.team) d = Math.min(d, Math.hypot(q.x - p.x, q.y - p.y)); return clamp(1 - d / 45); }
  /** Distance of the closest opponent to the line from a to b, without the first few steps. */
  gasse(team: 0 | 1, ax: number, ay: number, bx: number, by: number, mitTorwart = true) {
    const ex = bx - ax, ey = by - ay, l2 = ex * ex + ey * ey || 1; let d = 99;
    for (const q of this.players) { if (q.team === team || (!mitTorwart && !q.slot)) continue; const t = ((q.x - ax) * ex + (q.y - ay) * ey) / l2; if (t < 0.03 || t > 1) continue; d = Math.min(d, Math.hypot(q.x - ax - ex * t, q.y - ay - ey * t)); }
    return d;
  }
  private kick(p: Player, dx: number, dy: number, v: number, vz: number, spin: number) {
    const b = this.ball; b.owner = null; b.last = b.kicker = p; b.kickT = 0.28; b.vx = dx * v; b.vy = dy * v; b.vz = this.land.schwer < 300 ? vz * 0.75 + 18 : vz; b.z = Math.max(b.z, 3); b.spin = spin; b.kurve = Math.abs(spin) > 0.55; b.schuss = false; b.ziel = null; b.super = null; b.fromY = b.sy = b.y; b.sx = b.x;
    p.tat = 'schuss'; p.t = 0.24; p.dx = dx; p.dy = dy; p.sprint = 0;
  }
  pass(p: Player, to: Player, bogen = 0) {
    const b = this.ball, sk = this.fremd(p) ? 0.5 + this.skill[1] * 0.5 : 1, wackel = (this.rng.next() - 0.5) * 0.16 * (1.15 - p.stats.gefuehl / 11) * (2 - sk);
    let tx = to.x, ty = to.y, d = Math.hypot(tx - b.x, ty - b.y), t = d / 215;
    tx = clamp(to.x + to.vx * t * 0.8, 10, W - 10); ty = clamp(to.y + to.vy * t * 0.8, 12, H - 12); d = Math.hypot(tx - b.x, ty - b.y) || 1;
    // A blocked lane or a puddle in between is played over.
    const hoch = this.gasse(p.team, b.x, b.y, tx, ty) < 12 || (d > 60 && this.matsch(b.x, b.y, tx, ty)), a = Math.atan2(ty - b.y, tx - b.x) + wackel;
    if (hoch) { const v = Math.max(120, Math.min(230, d * 1.5)); t = d / v; const g = this.land.schwer, vz = (g * t) / 2; this.kick(p, Math.cos(a), Math.sin(a), v, g < 300 ? (vz - 18) / 0.75 : vz, 0); b.z = 18; /* clears somebody standing right in front */ }
    else { const v = 104 + d; const spin = clamp(bogen, -1, 1) * 0.9; t = d / (v * 0.75); const w = a - (spin * t) / 2; this.kick(p, Math.cos(w), Math.sin(w), v, 0, spin); }
    b.ziel = to; if (this.hand(p.team)) this.aktiv[p.team] = to; this.emit('pass', b.x, b.y, p);
  }
  private matsch(ax: number, ay: number, bx: number, by: number) { for (let i = 1; i < 6; i++) { const x = ax + ((bx - ax) * i) / 6, y = ay + ((by - ay) * i) / 6; if (inOval(this.land.pfuetzen, x, y) || inOval(this.land.laub, x, y) || this.land.pilze.some((m) => Math.hypot(m.x - x, m.y - y) < m.r + 6)) return true; } return false; }
  /** Towards a point on the goal line. */
  schuss(p: Player, zx: number, kraft: number, bogen: number) {
    const b = this.ball, zy = this.zielY(p.team), d = Math.hypot(zx - b.x, zy - b.y) || 1;
    if (!p.team) this.stat.schuesse++;
    if (this.brummt(p.team)) return this.superschuss(p, zx, zy);
    const err = (1 - p.stats.gefuehl / 11) * (this.fremd(p) ? 0.14 * (1.5 - this.skill[1]) : 0.05), a = Math.atan2(zy - b.y, zx - b.x) + (this.rng.next() - 0.5) * 2 * err;
    let v = 212 + p.stats.schuss * 8 + kraft * 78; if (p.talent === 'wucht' && d > 130) v *= 1.22;
    const spin = Math.abs(bogen) < 0.12 || d < 40 ? 0 : clamp(bogen, -1, 1) * 2.1, vz = 26 + kraft * 38 + Math.max(0, d - 130) * 0.18, w = this.vorhalt(b.x, b.y, a, v, vz, spin, zy);
    this.kick(p, Math.cos(a - w), Math.sin(a - w), v, vz, spin);
    b.schuss = true; this.emit('schuss', b.x, b.y, p, kraft);
  }
  /** How far to the side a bent ball has to start so that it still ends where it was aimed. */
  private vorhalt(x0: number, y0: number, a: number, v: number, vz: number, spin: number, zy: number) {
    if (!spin) return 0; const s = Math.sign(zy - y0), soll = x0 + (Math.cos(a) / Math.sin(a)) * (zy - y0); const luft = ((this.land.schwer < 300 ? vz * 0.75 + 18 : vz) * 2) / this.land.schwer; let lo = -1.15, hi = 1.15;
    const landet = (w: number) => { let x = x0, y = y0, r = a - w, u = v; for (let i = 0; i < 150 && (zy - y) * s > 0; i++) { r += spin / 50; u *= i / 50 < luft ? 0.9964 : 0.9812; x += (Math.cos(r) * u) / 50; y += (Math.sin(r) * u) / 50; } return x; };
    for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if ((landet(m) - soll) * s > 0) hi = m; else lo = m; }
    return (lo + hi) / 2;
  }
  private superschuss(p: Player, zx: number, zy: number) {
    const art = FIGUREN[p.id].super, b = this.ball, a = Math.atan2(zy - b.y, zx - b.x), v = { komet: 470, kringel: 300, hopser: 270, tunnel: 330, drilling: 330, zickzack: 340, blase: 135, frost: 350 }[art];
    this.kick(p, Math.cos(a), Math.sin(a), v + p.stats.schuss * 6, 0, 0); b.vz = 0; b.schuss = true; b.kurve = false;
    b.super = { art, t: 0, ox: b.x, oy: b.y, ax: Math.cos(a), ay: Math.sin(a), falsch: this.rng.int(0, 2), weg: 0 }; this.bluten[p.team] = 0;
    this.events.push({ art: 'super', p, kind: art, x: b.x, y: b.y });
  }

  /* ------------------------------------------------ one tick */
  step(dt: number, sx = 0, sy = 0, sx2 = 0, sy2 = 0) {
    this.uhr += dt; this.stick[0].x = sx; this.stick[0].y = sy; this.stick[1].x = sx2; this.stick[1].y = sy2;
    if (this.phase === 'ende') { this.phaseT += dt; this.rollen(dt); return; }
    if (this.phase === 'anstoss') { if ((this.phaseT -= dt) <= 0) { this.phase = 'spiel'; this.emit('pfiff', CX, H / 2); } this.players.forEach((p) => this.bewegen(p, 0, 0, dt)); return; }
    if (this.phase === 'tor') { this.phaseT -= dt; this.rollen(dt); this.players.forEach((p) => { if (p.t > 0) p.t -= dt; else p.tat = 'lauf'; this.bewegen(p, 0, 0, dt); }); if (this.phaseT <= 0) { if (this.vorbei()) this.schluss(); else this.anstoss(this.anstossTeam); } return; }
    if (this.a.szene) { this.umgebung(dt); this.szeneLauf(dt); return; }
    this.umgebung(dt); this.uhrLauf(dt); this.waehlen(0); if (this.a.zwei) this.waehlen(1);
    for (const p of this.players) this.spieler(p, dt);
    this.abstand(); this.balldt(dt);
  }
  private vorbei() { const { bis } = this.a.regeln, [a, b] = this.tore; return (bis > 0 && Math.max(a, b) >= bis) || (this.golden > 0 && a !== b) || (this.zeit <= 0 && a !== b); }
  private schluss() { this.phase = 'ende'; this.phaseT = 0; this.ball.owner = null; this.emit('pfiff', CX, H / 2, undefined, 1); }
  private uhrLauf(dt: number) {
    if (this.schonung) return;
    if (this.golden) { this.golden += dt; const g = Math.min(64, Math.max(0, this.golden - 2) * 2.2); this.weite = [this.a.regeln.tor[0] + g, this.a.regeln.tor[1] + g]; if (this.golden > 75) { this.tore[this.rng.chance(0.5) ? 0 : 1]++; this.schluss(); } return; }
    this.zeit = Math.max(0, this.zeit - dt);
    if (this.zeit > 0) return;
    // A ball in the air may still go in.
    if (this.ball.schuss && !this.ball.owner && (this.nachspiel += dt) < 1.6) return;
    if (this.tore[0] !== this.tore[1]) this.schluss(); else { this.golden = 0.01; this.emit('golden', CX, H / 2); }
  }
  anstoss(team: 0 | 1) {
    const { feld } = this.a.regeln;
    for (const p of this.players) {
      const s = p.team ? -1 : 1, own = p.team === team, y = !p.slot ? 246 : p.slot === 1 ? (own ? 12 : 62) : feld[p.team] === 2 ? 70 : own ? 46 : 104, x = !p.slot || p.slot === 1 ? 0 : feld[p.team] === 2 ? 58 : p.slot === 2 ? -72 : 72;
      Object.assign(p, { x: CX + x * s, y: H / 2 + y * s, vx: 0, vy: 0, dx: 0, dy: -s, tat: 'lauf', t: 0, cool: 0, sprint: 0, denk: 0.3, druck: 0 });
    }
    const p = this.players.find((q) => q.team === team && q.slot === 1)!;
    this.ball = { x: p.x, y: p.y + p.dy * 9, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, kurve: false, owner: p, last: p, kicker: null, kickT: 0, ziel: null, schuss: false, fromY: H / 2, sx: p.x, sy: p.y, super: null, loch: 0 };
    for (const t of [0, 1] as const) this.aktiv[t] = this.players.find((q) => q.team === t && q.slot === 1) ?? p;
    this.phase = 'anstoss'; this.phaseT = 1.1; this.nachspiel = 0; this.emit('anstoss', CX, H / 2);
  }

  /** Who the thumb steers: the one with Hilde, the one a pass goes to, else the closest, without flickering. */
  private waehlen(t: 0 | 1) {
    const { ball: b } = this, o = b.owner;
    if (o?.team === t) { this.aktiv[t] = o; return; }
    if (!o && b.ziel?.team === t) { this.aktiv[t] = b.ziel; return; }
    if (this.aktiv[t].tat === 'graetsche') return;
    let best = this.aktiv[t], d0 = this.naehe(best) - 26;
    if (!best.slot || best.tat === 'sturz' || best.tat === 'eis') d0 = Infinity;
    for (const p of this.players) if (p.team === t && p.slot && p.tat === 'lauf') { const d = this.naehe(p); if (d < d0) { d0 = d; best = p; } }
    this.aktiv[t] = best;
  }
  /** Rough time to the ball, in pixels; standing behind the ball counts as closer. */
  naehe(p: Player) { const b = this.ball, x = b.x + b.vx * 0.3, y = b.y + b.vy * 0.3, s = p.team ? -1 : 1; return Math.hypot(p.x - x, p.y - y) - (b.owner && (p.y - y) * s > 0 ? 24 : 0); }

  private spieler(p: Player, dt: number) {
    p.cool = Math.max(0, p.cool - dt); p.sprint = Math.max(0, p.sprint - dt);
    const b = this.ball;
    if (p.tat !== 'lauf') {
      p.t -= dt;
      if (p.tat === 'graetsche') { p.vx = p.dx * 215; p.vy = p.dy * 215; if (this.grapsch(p)) return; }
      else if (p.tat === 'hecht') { const k = Math.exp(-dt * 2); p.vx *= k; p.vy *= k; }
      else { const k = Math.exp(-dt * 7); p.vx *= k; p.vy *= k; }
      if (p.t <= 0) { if (p.tat === 'graetsche') { p.tat = 'sturz'; p.t = p.talent === 'feder' ? 0.12 : 0.38; } else p.tat = 'lauf'; }
      p.x += p.vx * dt; p.y += p.vy * dt; this.rand(p); return;
    }
    if (!p.slot) { const [x, y] = keeper(this, p, dt); this.bewegen(p, x, y, dt); return; }
    if (p === this.aktiv[p.team] && this.hand(p.team)) {
      let { x, y } = this.stick[p.team];
      // A resting thumb: run to the ball if it is ours to get, close down gently otherwise.
      if (!x && !y && b.owner !== p) { const ex = b.x + b.vx * 0.25 - p.x, ey = b.y + b.vy * 0.25 - p.y, l = Math.hypot(ex, ey) || 1; if (!b.owner && l > 4) { x = ex / l; y = ey / l; } else if (b.owner && b.owner.team !== p.team) { x = (ex / l) * 0.55; y = (ey / l) * 0.55; } }
      // Meeting a pass is helped along, so the thumb does not have to be exact.
      else if (b.ziel === p && !b.owner) { const ex = b.x + b.vx * 0.2 - p.x, ey = b.y + b.vy * 0.2 - p.y, l = Math.hypot(ex, ey) || 1; if (l > 6) { x = x * 0.45 + (ex / l) * 0.75; y = y * 0.45 + (ey / l) * 0.75; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } } }
      this.bewegen(p, x, y, dt);
    } else { const [x, y] = think(this, p, dt); if (p.tat === 'lauf') this.bewegen(p, x, y, dt); }
  }
  private bewegen(p: Player, x: number, y: number, dt: number) {
    const v = this.tempo(p), glatt = p.talent !== 'eis' && inOval(this.land.eis, p.x, p.y), k = 1 - Math.exp(-dt * (glatt ? 2 : 11));
    p.vx += (x * v - p.vx) * k; p.vy += (y * v - p.vy) * k;
    if (x || y) { const l = Math.hypot(x, y), t = 1 - Math.exp(-dt * 16); p.dx += (x / l - p.dx) * t; p.dy += (y / l - p.dy) * t; const m = Math.hypot(p.dx, p.dy) || 1; p.dx /= m; p.dy /= m; }
    p.x += p.vx * dt; p.y += p.vy * dt; this.rand(p);
  }
  private rand(p: Player) {
    p.x = clamp(p.x, 7, W - 7); p.y = clamp(p.y, 6, H - 6);
    for (const m of this.land.pilze) { const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy) || 1, r = m.r + 5; if (d < r) { p.x = m.x + (dx / d) * r; p.y = m.y + (dy / d) * r; } }
  }
  /** Bodies do not overlap. */
  private abstand() {
    const l = this.players;
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const p = l[i], q = l[j], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1; if (d < 13) { const s = (13 - d) / 2 / d; p.x -= dx * s; p.y -= dy * s; q.x += dx * s; q.y += dy * s; } }
  }
  umwerfen(p: Player, t: number, tat: Tat = 'sturz') { if (!p.slot && this.ball.owner === p) return; if (p.talent === 'feder' && tat === 'sturz') t = 0.12; p.tat = tat; p.t = t; p.druck = 0; if (tat === 'sturz') this.emit('sturz', p.x, p.y, p); }

  private nimm(p: Player) {
    const b = this.ball, vorher = b.last, kam = b.ziel !== null || (b.kicker !== null && b.kicker !== p);
    this.allein = 0; b.owner = p; b.vx = b.vy = b.vz = b.z = 0; b.spin = 0; b.super = null; b.schuss = false; b.ziel = null; b.kurve = false; p.druck = 0; p.denk = 0.12 + (1 - this.skill[p.team]) * 0.35;
    if (vorher && vorher !== p && vorher.team === p.team && kam && Math.hypot(b.sx - p.x, b.sy - p.y) > 45) {
      if (!p.team) this.stat.paesse++;
      const n = vorher.talent === 'punkte' && ++this.lottiZahl % 2 === 0 ? 2 : 1, max = this.braucht(p.team);
      if (this.bluten[p.team] < max) { this.bluten[p.team] = Math.min(max, this.bluten[p.team] + n); this.events.push({ art: 'bluete', team: p.team, n: this.bluten[p.team], x: p.x, y: p.y }); }
      p.sprint = p.talent === 'anlauf' ? 1.3 : 0.65;
      this.emit('annahme', p.x, p.y, p);
    } else if (vorher && vorher.team !== p.team) { if (!p.team && p.slot) this.stat.klau++; if (p.slot) p.druck = -0.9; if (b.kicker !== p) this.bluten[vorher.team] = Math.max(0, this.bluten[vorher.team] - 1); this.emit('klau', p.x, p.y, p); }
    else this.emit('annahme', p.x, p.y, p);
    b.last = p; b.kicker = null;
  }
  /** A sliding player reaches the ball? */
  private grapsch(p: Player) {
    const b = this.ball, o = b.owner;
    if (o?.team === p.team || b.super || b.loch || b.z > 16 || (o && !o.slot) || Math.hypot(b.x - p.x, b.y - p.y) > 13) return false;
    if (o) {
      if (o.talent === 'schere' && this.rng.chance(0.55)) { p.tat = 'sturz'; p.t = 0.5; this.emit('prall', b.x, b.y, p); return true; }
      if (o.talent === 'stachel') { this.umwerfen(p, 0.8); this.umwerfen(o, 0.45); b.owner = null; b.vx = o.dx * 90; b.vy = o.dy * 90; b.kicker = null; b.last = o; return true; }
      this.umwerfen(o, 0.65);
    }
    p.tat = 'lauf'; p.t = 0; p.cool = 0.5; this.nimm(p); return true;
  }

  /* ------------------------------------------------ set pieces */
  aufstellen() {
    const z = this.a.szene!; this.anstoss(0); this.gepflueckt.clear(); this.ausgang = ''; this.ruhe = 0; this.uhr = 0; this.tore = [0, 0]; this.weite = [...this.a.regeln.tor];
    this.players = this.players.filter((p) => (p.team ? (p.slot ? p.slot <= z.mauer.length : z.torwart) : p.slot === 1)); let vor = this.players.find((p) => p.team && p.slot);
    while (vor && this.players.filter((p) => p.team && p.slot).length < z.mauer.length) { vor = { ...vor, slot: vor.slot + 1 }; this.players.push(vor); }
    this.players.filter((p) => p.team && p.slot).forEach((p, i) => { p.slot = i + 1; p.x = z.mauer[i][0]; p.y = z.mauer[i][1]; p.vx = p.vy = 0; p.dx = 0; p.dy = 1; p.tat = 'lauf'; });
    const k = this.players[0]; Object.assign(k, { x: z.x, y: z.y, dx: 0, dy: -1 }); this.active = k; Object.assign(this.ball, { x: z.x, y: z.y - 9, owner: k }); this.phase = 'spiel'; this.phaseT = 0; this.events = [];
  }
  /** The free shot of a set piece: the finger decides everything, nothing is corrected. */
  frei(dx: number, dy: number, kraft: number, bogen: number) {
    const b = this.ball, p = this.active, l = Math.hypot(dx, dy) || 1; if (b.owner !== p || this.ausgang) return;
    const v = 235 + kraft * 75, d = Math.min(420, b.y / Math.max(0.25, -dy / l)), spin = Math.abs(bogen) < 0.1 ? 0 : clamp(bogen, -1, 1) * 2.9, w = clamp((spin * d) / v / 2, -1.1, 1.1), a = Math.atan2(dy, dx) - w;
    this.kick(p, Math.cos(a), Math.sin(a), v, 14 + kraft * 92, spin); b.schuss = true; this.emit('schuss', b.x, b.y, p, kraft);
  }
  private szeneLauf(dt: number) {
    const z = this.a.szene!, b = this.ball;
    this.players.forEach((p) => { if (p.team && p.slot) { const [x, , weg] = z.mauer[p.slot - 1], alt = p.x; if (weg && p.tat === 'lauf') p.x = x + Math.sin(this.uhr * 1.5 + p.slot) * weg; p.vx = weg ? (p.x - alt) / dt : 0; p.vy = 0; if (p.tat !== 'lauf' && (p.t -= dt) <= 0) p.tat = 'lauf'; if (p.cool > 0) p.cool -= dt; } else this.spieler(p, dt); });
    if (!b.owner) z.blumen.forEach(([x, y], i) => { if (!this.gepflueckt.has(i) && Math.hypot(b.x - x, b.y - y) < 12) { this.gepflueckt.add(i); this.events.push({ art: 'bluete', team: 0, n: this.gepflueckt.size, x, y }); } });
    this.balldt(dt);
    if (this.phase === ('tor' as string)) { this.ausgang = 'tor'; return; }
    const lahm = b.owner ? b.owner !== this.active : Math.hypot(b.vx, b.vy) < 26 || !b.schuss; if (!b.owner || b.owner !== this.active) this.ruhe += dt * (lahm ? 1 : 0.22); if (this.ruhe > 0.75) this.ausgang = 'daneben';
  }

  /* ------------------------------------------------ the pitch itself */
  private umgebung(dt: number) {
    const { land, wind, welle, ball: b } = this;
    if (land.wind && (wind.t -= dt) <= 0) { const still = wind.x || wind.y, a = this.rng.range(0, Math.PI * 2); wind.t = still ? 3.5 : 7; wind.x = still ? 0 : Math.cos(a) * land.wind; wind.y = still ? 0 : Math.sin(a) * land.wind * 0.8; if (!still) this.emit('wind', CX, H / 2); }
    if (land.welle) {
      welle.t -= dt;
      if (welle.t <= 0) { welle.an = !welle.an; welle.t = welle.an ? 5 : 11; if (welle.an) this.emit('welle', W, H / 2); }
      // The front rolls in, rests and runs back.
      const u = welle.an ? Math.sin(clamp((5 - welle.t) / 5) * Math.PI) : 0; welle.x = W + 40 - u * (W * 0.72);
      const kommt = welle.an && welle.t > 2.5, push = (x: number) => (x > welle.x ? (kommt ? -46 : 30) * dt : 0);
      for (const p of this.players) if (p.talent !== 'wasser') { p.x += push(p.x); this.rand(p); }
      if (!b.owner && !b.super) b.x = clamp(b.x + push(b.x) * 1.4, 7, W - 7);
    }
  }

  private balldt(dt: number) {
    const b = this.ball, { land } = this;
    b.kickT = Math.max(0, b.kickT - dt);
    if (b.loch > 0) { if ((b.loch -= dt) <= 0) { b.loch = 0; const a = this.rng.range(0, Math.PI * 2); b.vx = Math.cos(a) * 95; b.vy = Math.sin(a) * 95; b.vz = 120; b.z = 2; b.kicker = null; this.emit('heraus', b.x, b.y); } return; }
    if (b.owner) {
      this.allein += dt;
      const p = b.owner, hand = !p.slot, r = hand ? 7 : 9 + Math.sin(this.uhr * 15) * 1.6 * Math.min(1, Math.hypot(p.vx, p.vy) / 50), k = 1 - Math.exp(-dt * 26);
      b.x += (clamp(p.x + p.dx * r, 5, W - 5) - b.x) * k; b.y += (clamp(p.y + p.dy * r * 0.9, 5, H - 5) - b.y) * k; b.z = hand ? 8 : 0; b.vx = p.vx; b.vy = p.vy;
      if (!hand && p.tat === 'lauf') this.klauen(p, dt);
      return;
    }
    if (b.super) this.superlauf(dt);
    else {
      if (b.spin) { const c = Math.cos(b.spin * dt), s = Math.sin(b.spin * dt); [b.vx, b.vy] = [b.vx * c - b.vy * s, b.vx * s + b.vy * c]; }
      const luft = b.z > 0.5 || b.vz > 1; let reibung = luft ? 0.18 : 0.95;
      if (!luft) { if (inOval(land.eis, b.x, b.y)) reibung = 0.2; else if (inOval(land.pfuetzen, b.x, b.y)) { if (Math.hypot(b.vx, b.vy) > 90) this.emit('platsch', b.x, b.y); reibung = 4.2; } else if (inOval(land.laub, b.x, b.y)) { if (Math.hypot(b.vx, b.vy) > 80) this.emit('laub', b.x, b.y); reibung = 6; } }
      const k = Math.exp(-dt * reibung); b.vx = b.vx * k + this.wind.x * dt; b.vy = b.vy * k + this.wind.y * dt;
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (luft) { b.vz -= land.schwer * dt; b.z += b.vz * dt; if (b.z <= 0) { b.z = 0; b.vz = b.vz < -60 ? -b.vz * 0.5 : 0; if (b.vz) this.emit('prall', b.x, b.y, undefined, 0); } }
      if (!luft && b.kickT <= 0 && Math.hypot(b.vx, b.vy) < 250) for (const [i, h] of land.loecher.entries()) if (Math.hypot(b.x - h.x, b.y - h.y) < h.r - 2) { this.emit('loch', h.x, h.y); const z = land.loecher[(i + 1 + this.rng.int(0, land.loecher.length - 2)) % land.loecher.length]; b.x = z.x; b.y = z.y; b.loch = 0.7; b.vx = b.vy = 0; b.ziel = null; b.schuss = false; return; }
    }
    if (b.z < 22 && b.super?.art !== 'tunnel') for (const m of land.pilze) { const dx = b.x - m.x, dy = b.y - m.y, d = Math.hypot(dx, dy) || 1; if (d < m.r + 5) { const nx = dx / d, ny = dy / d, dot = b.vx * nx + b.vy * ny; b.x = m.x + nx * (m.r + 5.5); b.y = m.y + ny * (m.r + 5.5); if (dot < 0) { b.vx -= 2 * dot * nx; b.vy -= 2 * dot * ny; } const v = Math.hypot(b.vx, b.vy) || 1, w = Math.max(210, Math.min(330, v * 1.1)); b.vx *= w / v; b.vy *= w / v; b.spin = 0; b.super = null; b.kickT = 0; b.kicker = null; this.emit('boing', m.x, m.y, undefined, land.pilze.indexOf(m)); } }
    this.linien();
    if (this.phase !== 'spiel') return;
    this.beruehren();
  }
  /** An opponent close to Hilde works on her until she is theirs. */
  private klauen(o: Player, dt: number) {
    const b = this.ball; let nah = false;
    for (const q of this.players) {
      if (q.team === o.team || q.tat !== 'lauf' || !q.slot || Math.hypot(q.x - b.x, q.y - b.y) > REACH + 1) continue;
      if (q.team && this.schonung) continue;
      nah = true;
      const base = this.fremd(q) ? 1.05 + this.skill[1] * 1.3 : q === this.aktiv[q.team] && this.hand(q.team) ? 2.7 : 1.9, rate = base * (1 + (q.stats.abwehr - o.stats.gefuehl) * 0.09) * (o.talent === 'schere' ? 0.45 : 1);
      if ((o.druck += Math.max(0.3, rate) * (1 + this.schwindel * 1.1) * dt) >= 1) { o.cool = 0.6; o.tat = 'sturz'; o.t = o.talent === 'feder' ? 0.1 : 0.3; q.cool = 0.4; this.nimm(q); return; }
    }
    if (!nah) o.druck += clamp(-o.druck, -dt * 1.4, dt * 1.2);
  }

  private superlauf(dt: number) {
    const b = this.ball, s = b.super!, v = Math.hypot(b.vx, b.vy) || 1, team = b.kicker?.team ?? 0, rest = Math.abs(this.zielY(team) - (s.oy + s.ay * s.weg)); s.t += dt; s.weg += v * dt;
    let quer = 0, z = 6; const nx = -s.ay, ny = s.ax, ein = clamp(rest / 70);
    if (s.art === 'kringel') { quer = Math.sin(s.t * 13) * 26 * ein; z = 10 + Math.cos(s.t * 13) * 8; }
    else if (s.art === 'zickzack') { const u = (s.t * 4.2) % 2; quer = (u < 1 ? u * 2 - 1 : 3 - u * 2) * 34 * ein * Math.min(1, s.t * 6); }
    else if (s.art === 'hopser') z = Math.abs(Math.sin(s.t * 5.2)) * (rest < 60 ? 14 : 46);
    else if (s.art === 'tunnel') z = rest > 62 ? -8 : 5;
    else if (s.art === 'blase') { z = rest > 48 ? 34 + Math.sin(s.t * 4) * 5 : 8; quer = Math.sin(s.t * 2.6) * 16 * ein; if (rest < 48 && v < 300) { b.vx = s.ax * 420; b.vy = s.ay * 420; this.emit('blase', b.x, b.y); } }
    else z = 8;
    b.x = s.ox + s.ax * s.weg + nx * quer; b.y = s.oy + s.ay * s.weg + ny * quer; b.z = z;
    for (const q of this.players) {
      if (q.team === team || !q.slot) continue; const d = Math.hypot(q.x - b.x, q.y - b.y);
      if (s.art === 'frost' && d < 46 && q.tat !== 'eis') this.umwerfen(q, 1.5, 'eis'); else if (s.art === 'komet' && d < 18 && q.tat !== 'sturz') { this.umwerfen(q, 0.9); q.vx = s.ax * 120 + (q.x - b.x) * 6; q.vy = s.ay * 120; }
    }
    if (s.weg > 900) b.super = null;
  }

  private linien() {
    const b = this.ball, v = Math.hypot(b.vx, b.vy);
    for (const oben of [true, false]) {
      const half = this.weite[oben ? 0 : 1], dx = b.x - CX, drin = oben ? b.y < 0 : b.y > H, nah = oben ? b.y < 5 : b.y > H - 5;
      if (!nah) continue;
      const toward = oben ? b.vy < 0 : b.vy > 0;
      if (Math.abs(dx) < half - 2 && b.z < BAR) { if (drin) return this.tor(oben ? 0 : 1); return; }
      if (!toward) continue;
      const pfosten = Math.abs(Math.abs(dx) - half) < 5 && b.z < BAR + 6 || (Math.abs(dx) < half && b.z < BAR + 6);
      b.y = oben ? 5 : H - 5; b.vy *= -0.68; b.vx *= 0.85; if (pfosten) b.vx += Math.sign(dx) * 30; b.super = null; b.spin = 0; b.schuss = false; b.ziel = null; b.z = Math.max(0, b.z);
      this.emit(pfosten ? 'pfosten' : 'bande', b.x, b.y, undefined, v);
    }
    if (b.x < 5 || b.x > W - 5) { const l = b.x < 5; b.x = l ? 5 : W - 5; if (b.super) { const a = b.super; a.ox = b.x; a.oy = b.y; a.weg = 0; a.ax = l ? Math.abs(a.ax) : -Math.abs(a.ax); b.vx = a.ax * v; } else if (l ? b.vx < 0 : b.vx > 0) { b.vx *= -0.75; b.spin = 0; this.emit('bande', b.x, b.y, undefined, v); } }
  }
  private tor(team: 0 | 1) {
    const b = this.ball, p = b.last, eigen = !!p && p.team !== team, brumm = !!b.super, kurve = b.kurve, { doppelt } = this.a.regeln, punkte = !eigen && ((doppelt === 'brumm' && brumm) || (doppelt === 'kurve' && kurve)) ? 2 : 1;
    this.tore[team] += punkte; this.letzterSchuetze = p; this.phase = 'tor'; this.phaseT = 3.4; this.anstossTeam = team ? 0 : 1;
    if (!team && !eigen) { const s = this.stat; if (brumm) s.brumm++; if (kurve) s.kurve++; if (this.a.regeln.zeit - this.zeit <= 20 && !this.golden) s.frueh++; if (b.fromY > 235) s.fern++; if (p && !s.schuetzen.includes(p.slot)) s.schuetzen.push(p.slot); }
    this.events.push({ art: 'tor', team, p, punkte, eigen, brumm, kurve, x: b.x, y: b.y });
    b.super = null; b.spin = 0; b.vx *= 0.25; b.vy *= 0.3; b.vz = 30;
  }
  /** In the net, or after the whistle: just roll out. */
  private rollen(dt: number) {
    const b = this.ball, k = Math.exp(-dt * 3); if (b.owner) return; b.vx *= k; b.vy *= k; b.x += b.vx * dt; b.y += b.vy * dt; b.vz -= 430 * dt; b.z += b.vz * dt; if (b.z < 0) { b.z = 0; b.vz *= -0.45; }
    if (this.phase === 'tor') { b.y = b.y < H / 2 ? clamp(b.y, -15, 0) : clamp(b.y, H, H + 15); b.x = clamp(b.x, CX - this.weite[0] + 5, CX + this.weite[0] - 5); } else { b.x = clamp(b.x, 5, W - 5); b.y = clamp(b.y, 5, H - 5); }
  }

  private beruehren() {
    const b = this.ball, v = Math.hypot(b.vx, b.vy); let best: Player | null = null, top = 99;
    for (const p of this.players) {
      if ((p.team && p.slot && this.schonung) || p.tat === 'sturz' || p.tat === 'eis' || (p === b.kicker && b.kickT > 0) || p.tat === 'schuss') continue;
      const d = Math.hypot(p.x - b.x, p.y - b.y);
      if (!p.slot) { if (this.parade(p, d, v)) return; continue; }
      // A pass leaves the foot cleanly, also with somebody standing right in front.
      if (b.ziel && b.kickT > 0.13 && p.team !== b.kicker?.team) continue;
      if (b.super || b.z > (p.talent === 'sprung' ? 40 : 17) || d > REACH + (b.ziel === p ? 8 : 0)) continue;
      const e = b.ziel === p ? d - 9 : d; if (e >= top) continue; top = e; best = p;
    }
    if (!best) return;
    const p = best, eigen = b.kicker?.team === p.team;
    // Someone else's hard ball bounces off, softer ones are kept.
    if (!eigen && b.kicker && (this.a.szene || v > 165 + p.stats.abwehr * 9) && p !== b.ziel) { const a = Math.atan2(b.y - p.y, b.x - p.x) + (this.rng.next() - 0.5) * 0.9; b.vx = Math.cos(a) * v * 0.42; b.vy = Math.sin(a) * v * 0.42; b.vz = 60; b.spin = 0; b.schuss = false; b.ziel = null; b.kicker = p; b.kickT = 0.2; this.emit('prall', b.x, b.y, p, 1); return; }
    // A shot of our own passes by our own legs.
    if (eigen && (this.a.szene || (b.schuss && v > 150))) return;
    this.nimm(p);
  }
  private parade(p: Player, d: number, v: number): boolean {
    const b = this.ball, s = p.stats.abwehr, hecht = p.tat === 'hecht', reach = (b.schuss && b.kicker?.team !== p.team ? 8 : 11.5) + s * 0.4 + (hecht ? 4.5 : 0);
    if (d > reach || b.z > 30 || b.super?.art === 'tunnel' && b.z < 0) return false;
    if (b.kicker?.team === p.team && b.schuss) return false;
    const gegen = b.kicker?.team !== p.team;
    if (b.super && gegen) {
      // The keeper gets a hand on it, but a buzzing ball only slows down.
      const stark = b.super.art === 'komet' ? 0.4 : 0.48; if (p.cool > 0) return false; p.cool = 1; 
      if (this.rng.chance(stark + s * 0.035 + (p.team ? this.skill[1] * 0.08 : 0.08) - 0.1)) { this.abwehren(p, v, true); return true; }
      this.umwerfen(p, 0.9); p.vx = b.vx * 0.2; p.vy = b.vy * 0.15; this.emit('faust', b.x, b.y, p, 0); return false;
    }
    const fest = 232 + s * 11 + (p.talent === 'backen' ? 40 : 0) + (hecht ? -25 : 0);
    if (gegen && b.schuss) this.stat.gehalten += p.team ? 0 : 1;
    if (v < fest || !gegen) { this.nimm(p); p.tat = 'lauf'; p.t = 0; p.denk = 0.9; this.emit('halten', b.x, b.y, p); return true; }
    this.abwehren(p, v, false); return true;
  }
  private abwehren(p: Player, v: number, hart: boolean) {
    const b = this.ball, s = p.team ? 1 : -1, side = b.x === p.x ? (this.rng.chance(0.5) ? 1 : -1) : Math.sign(b.x - p.x), w = Math.min(230, v * 0.6);
    b.super = null; b.spin = 0; b.schuss = false; b.ziel = null; b.vx = side * w * this.rng.range(0.6, 1); b.vy = -s * w * this.rng.range(0.35, 0.8); b.vz = 90; b.kicker = p; b.last = p; b.kickT = 0.45; b.z = Math.max(4, b.z);
    b.y = p.team ? Math.min(b.y, p.y - 4) : Math.max(b.y, p.y + 4); b.y = clamp(b.y, 6, H - 6);
    this.emit('faust', b.x, b.y, p, hart ? 2 : 1);
  }

  erfuellt(k: Bonus) {
    const s = this.stat, [a, b] = this.tore, [a0, b0] = this.a.regeln.start;
    return { zunull: b === b0, drei: a - b >= 3, brumm: s.brumm > 0, paesse: s.paesse >= 8, kurve: s.kurve > 0, frueh: s.frueh > 0, fern: s.fern > 0, klau: s.klau >= 5, zwei: s.schuetzen.length >= 2, kopf: a - a0 >= 4 }[k];
  }
}
