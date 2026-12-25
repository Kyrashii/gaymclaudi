import { rgb, type Atlas, type Renderer, type Rgb, type Viewport } from '@kit';
import { MEMBERS, type BossId, type HatId, type MemberId, type PlaceId } from '../data';
import type { Score } from '../music/arrange';
import { LANES, laneAt, type Note } from '../play/chart';
import type { Stage, StageEvent } from '../play/stage';

const PICTURES = import.meta.glob<string>('../art/ort-*.png', { eager: true, query: '?url', import: 'default' });
const LANE_RGB = MEMBERS.map((m) => rgb(m.color)), WHITE: Rgb = [1, 1, 1], GOLD = rgb('#ffd23f'), INK = rgb('#231a3a');
const BOW = ['#ff8f9f', '#ffb87a', '#ffe08a', '#9fe0a8', '#8fc8f5', '#b9a0ee'].map(rgb);
export const GRADES = ['Daneben', 'Okay', 'Gut', 'Perfekt'] as const;
const GRADE_RGB = [rgb('#b9b4cf'), rgb('#9fd0ff'), rgb('#a8f0a0'), rgb('#ffe15e')];
const MOOD: Record<PlaceId, { dark: Rgb; lamp: Rgb; rain: Rgb }> = {
  tonne: { dark: [0.74, 0.76, 0.84], lamp: [1, 0.92, 0.75], rain: rgb('#e6fbff') }, daecher: { dark: [0.72, 0.7, 0.9], lamp: [1, 0.86, 0.7], rain: rgb('#b9c4ff') }, teich: { dark: [0.7, 0.8, 0.84], lamp: [1, 1, 0.75], rain: rgb('#c4f5e4') },
  bucht: { dark: [0.76, 0.68, 0.8], lamp: [1, 0.84, 0.66], rain: rgb('#ffe0d0') }, wolken: { dark: [0.7, 0.68, 0.86], lamp: [1, 0.92, 0.95], rain: rgb('#ffffff') },
};
/** Feet of the band below the drum skins; leaves room for hats. */
export const STAND = 62;
const ROW = 400, PIC_W = 512, PIC_H = 600;

interface Actor { clip: string; time: number }
interface Bit { x: number; y: number; vx: number; vy: number; life: number; max: number; color: Rgb; size: number; kind: 'drop' | 'ring' | 'note' | 'heart' | 'paper' }
interface Label { text: string; x: number; y: number; life: number; color: Rgb; scale: number }
export interface Show {
  place: PlaceId; worn: Partial<Record<MemberId, HatId | null>>;
  /** Everything below only exists during a song. */
  stage?: Stage; score?: Score; boss?: BossId | null;
  /** Seconds in the recording that the picture shows. */
  at: number;
  /** Seconds a note is visible before it lands. */
  fall: number;
  points?: number;
  /** Count-in number after a pause. */
  count?: number;
  /** 0..1, how full the audience is. */
  crowd: number;
  /** Beats since the start, for everything that bobs. */
  beat: number;
  /** Puts the stage higher, for the menus. As a part of the screen height. */
  lift?: number;
  /** Where the middle of the band is, as a part of the width. */
  centre?: number;
  /** Shows only one drum with a drop on every beat, for the calibration. */
  tuning?: { beat: number; drop: boolean } | null;
  keys?: boolean;
}

export class View {
  laneW = 52; x0 = 0; line = 300;
  private time = 0; private actors: Actor[] = MEMBERS.map((_, i) => ({ clip: 'idle', time: i * 0.3 }));
  private bits: Bit[] = []; private labels: Label[] = []; private drums = [9, 9, 9, 9]; private lit = [0, 0, 0, 0];
  private place: PlaceId | null = null; private loading: PlaceId | null = null; private fade = 1; private ambient: Rgb = [0.8, 0.8, 0.9]; private boom = 0; private crowdUp = 0; private big: Label | null = null; private bossTime = 0; private bossClip = 'idle'; private bossIn = 0; private rolls = 0; private bow = 0; private streakPop = 0; private lineNow = 0; private mid = 0; private down = new Set<number>(); private party = 0; private section = -1; private livesNow = 0; private hurt = 0;

  constructor(readonly r: Renderer, private view: Viewport) {}
  private get atlas(): Atlas { return this.r.atlas; }

  /** Loads the picture of a place; the old one stays until the new one is there. */
  async go(place: PlaceId) {
    if (this.loading === place) return;
    this.loading = place;
    try {
      const url = PICTURES[`../art/ort-${place}.png`], b = await createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: 'none' }), c = new OffscreenCanvas(b.width, b.height), g = c.getContext('2d')!;
      g.drawImage(b, 0, 0); b.close();
      if (this.loading !== place) return;
      this.r.setImage('place', g.getImageData(0, 0, c.width, c.height)); this.place = place; this.fade = 0.7;
    } catch (e) { console.warn('No backdrop', e); this.loading = null; }
  }

  private layout(s: Show) {
    const { width: w, height: h, safe } = this.view, low = h - safe.bottom;
    this.laneW = Math.min(60, Math.floor((w * Math.min(1, 2 * (s.centre ?? 0.5)) - 8 - safe.left - safe.right) / LANES)); const mid = w * (s.centre ?? 0.5); this.mid = this.mid ? this.mid + (mid - this.mid) * 0.16 : mid; if (Math.abs(this.mid - mid) < 0.7) this.mid = mid;
    this.x0 = Math.round(this.mid - this.laneW * 2);
    // Thumbs need room below the band, but on a wide screen they rest beside it.
    const want = s.lift !== undefined ? h * s.lift : h > w ? Math.min(low - 112, h * 0.7) : low - 68;
    this.lineNow = this.lineNow ? this.lineNow + (want - this.lineNow) * 0.16 : want; if (Math.abs(this.lineNow - want) < 0.7) this.lineNow = want;
    this.line = Math.round(this.lineNow);
  }
  laneX(l: number) { return this.x0 + (l + 0.5) * this.laneW; }
  /** Finger position as a lane with fractions, 0 is the middle of the left lane. */
  laneOf(x: number) { return (x - this.x0) / this.laneW - 0.5; }
  press(lane: number, on: boolean) { const l = Math.max(0, Math.min(3, Math.round(lane))); if (on) this.lit[l] = 1; }
  holdLanes(lanes: Iterable<number>) { this.down = new Set([...lanes].map((l) => Math.max(0, Math.min(3, Math.round(l))))); }

  private act(i: number, clip: string) { this.actors[i] = { clip, time: 0 }; }
  /** Moves everybody on a beat in the menus. */
  strike(i: number) { this.act(i, 'play'); this.drums[i] = 0; this.splash(this.laneX(i), this.line, LANE_RGB[i], 5); }
  private splash(x: number, y: number, color: Rgb, n: number, power = 1) { for (let i = 0; i < n; i++) { const a = -Math.PI * (0.12 + 0.76 * Math.random()), v = (50 + Math.random() * 90) * power; this.bits.push({ x, y: y - 3, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: 0.35 + Math.random() * 0.3, color: Math.random() < 0.3 ? WHITE : color, size: Math.random() < 0.4 ? 3 : 2, kind: 'drop' }); } }
  private ring(x: number, y: number, color: Rgb, size = 26) { this.bits.push({ x, y, vx: 0, vy: 0, life: 0, max: 0.32, color, size, kind: 'ring' }); }
  private say(text: string, x: number, y: number, color: Rgb, scale = 1) { this.labels = this.labels.filter((l) => l.scale !== scale || Math.abs(l.x - x) > 20 || l.life > 0.35); this.labels.push({ text, x, y, life: 0, color, scale }); }
  shout(text: string, color: Rgb = WHITE) { this.big = { text, x: 0, y: 0, life: 0, color, scale: this.r.measure(text) * 2 > this.view.width - 12 ? 1 : 2 }; }
  reset() { this.bits = []; this.labels = []; this.big = null; this.bossIn = 0; this.rolls = 0; this.actors = MEMBERS.map((_, i) => ({ clip: 'idle', time: i * 0.3 })); this.boom = 0; this.section = -1; }
  /** Paper rain for a chorus or a finale. */
  confetti(n: number) { const w = this.view.width; for (let i = 0; i < n; i++) this.bits.push({ x: Math.random() * w, y: -Math.random() * 70, vx: (Math.random() - 0.5) * 30, vy: 45 + Math.random() * 60, life: 0, max: 2.2 + Math.random() * 1.6, color: BOW[i % 6], size: Math.random() * 6, kind: 'paper' }); }

  on(e: StageEvent) {
    if (e.t === 'hit' || e.t === 'end') {
      const x = this.laneX(e.lane), c = e.note.gold ? GOLD : LANE_RGB[e.lane];
      this.drums[e.lane] = 0; this.act(e.lane, e.t === 'hit' && e.note.end > e.note.at ? 'long' : 'play'); this.lit[e.lane] = 1;
      this.splash(x, this.line, c, e.grade === 3 ? 12 : 7, e.grade === 3 ? 1.15 : 0.8); this.ring(x, this.line, e.grade === 3 ? WHITE : c, e.grade === 3 ? 32 : 24);
      if (e.note.kind === 'flick') this.bits.push({ x, y: this.line - 6, vx: (Math.random() - 0.5) * 60, vy: -210, life: 0, max: 0.7, color: c, size: e.lane, kind: 'note' });
      this.say(GRADES[e.grade], x, this.line - 27, GRADE_RGB[e.grade]);
      if (e.note.gold) this.bits.push({ x, y: this.line - 8, vx: (Math.random() - 0.5) * 30, vy: -60, life: 0, max: 0.7, color: GOLD, size: 0, kind: 'heart' });
    } else if (e.t === 'miss') { this.act(e.lane, 'sad'); this.say(e.saved ? 'Schirm!' : GRADES[0], this.laneX(e.lane), this.line - 27, e.saved ? rgb('#ff9f8a') : GRADE_RGB[0]); }
    else if (e.t === 'rolltap') { this.rolls = 1; this.drums[e.lane] = 0; this.act(e.lane, 'play'); this.splash(this.laneX(e.lane), this.line, WHITE, 5); this.boom = Math.min(1, this.boom + 0.15); }
    else if (e.t === 'empty') this.lit[e.lane] = Math.max(this.lit[e.lane], 0.5);
    else if (e.t === 'rainbow' && e.on) { this.shout('Regenbogen!', GOLD); this.boom = 1; for (let i = 0; i < LANES; i++) { this.act(i, 'cheer'); this.splash(this.laneX(i), this.line, BOW[i], 14, 1.4); } }
    else if (e.t === 'streak') { this.streakPop = 1; this.shout(`${e.n}er Serie!`, WHITE); }
  }
  /** A note of the boss: it pops out above their head. */
  call(pitch: number) { this.bits.push({ x: this.bossX + (pitch - 0.5) * 40, y: this.bossY - 74, vx: (pitch - 0.5) * 60 + (Math.random() - 0.5) * 16, vy: -46, life: 0, max: 0.9, color: BOW[Math.floor(pitch * 5.99)], size: -1, kind: 'note' }); }
  cheer() { for (let i = 0; i < LANES; i++) this.act(i, 'cheer'); }
  sad() { for (let i = 0; i < LANES; i++) this.act(i, 'sad'); }
  private get wide() { return this.view.width > this.view.height * 1.15; }
  private get bossX() { return this.wide ? Math.max(52, this.x0 - 66) : this.view.width / 2; }
  private get bossY() { return this.wide ? this.line + 26 : Math.round(this.line * 0.5); }

  draw(s: Show, dt: number) {
    const { r } = this, { width: w, height: h, safe } = this.view, mood = MOOD[this.place ?? s.place];
    this.time += dt; this.layout(s); if (s.place !== this.place) void this.go(s.place);
    this.fade = Math.max(0, this.fade - dt * 2.4); this.boom = Math.max(0, this.boom - dt * 2.5); this.streakPop = Math.max(0, this.streakPop - dt * 3); this.hurt = Math.max(0, this.hurt - dt * 2.5);
    const line = this.line, playing = !!s.stage, beat = s.beat, pulse = Math.max(0, 1 - ((beat % 1) + 1) % 1 * 2.4), rainbow = (s.stage?.rainbowLeft ?? 0) > 0;
    this.bow += ((rainbow ? 1 : 0) - this.bow) * Math.min(1, dt * 4);
    r.begin(0, 0);

    /* the place */
    if (this.place) {
      const free = PIC_W - w, u = Math.round(free > 0 ? Math.max(0, Math.min(free, PIC_W / 2 - this.mid)) : free / 2), v = ROW - line, u0 = Math.max(0, u), dx = u0 - u, pw = Math.min(PIC_W - u0, w), v0 = Math.max(0, v), dy = v0 - v, ph = Math.min(PIC_H - v0, h - dy);
      r.image('place', u0, v0, pw, ph, dx, dy);
      if (dy > 0) r.image('place', u0, 0, pw, 1, dx, 0, { sy: dy });
      if (dy + ph < h) r.image('place', u0, PIC_H - 1, pw, 1, dx, dy + ph, { sy: h - dy - ph });
      if (dx > 0) for (const [cu, cx] of [[0, 0], [PIC_W - 1, dx + pw]]) { r.image('place', cu, v0, 1, ph, cx, dy, { sx: dx + 1 }); if (dy > 0) r.image('place', cu, 0, 1, 1, cx, 0, { sx: dx + 1, sy: dy }); }
    } else r.rect(w / 2, h / 2, w, h, INK);
    if (this.bow > 0.02) BOW.forEach((c, i) => r.ring(this.mid, line - 20, (this.laneW * 2.5 + 40 - i * 7), (this.laneW * 2.5 + 40 - i * 7) * 1.12, c, this.bow * (0.55 + 0.2 * Math.sin(this.time * 6 + i)), 7));

    /* rain, thicker when the band plays louder */
    const part = s.score?.parts.findLast((p) => p.at <= s.at), drops = Math.round(((part?.level ?? 1) * 9 + 8) * Math.min(2.4, w / 220));
    for (let i = 0; i < drops; i++) { const sp = 210 + (i % 5) * 46, len = 5 + (i % 4) * 2, y = (this.time * sp + i * 97.3) % (h + 40) - 20, x = (i * 61.7 + Math.floor((this.time * sp + i * 97.3) / (h + 40)) * 37 + 400 - y * 0.08) % w; r.rect(x, y, 1, len, mood.rain, 0.3); }

    /* a chorus gets spotlights, paper rain and an audience that jumps */
    const index = playing && part ? s.score!.parts.indexOf(part) : -1, loud = playing && part?.level === 3 && s.at < s.score!.bars[s.score!.bars.length - 1];
    if (index !== this.section) { if (index >= 0 && this.section >= 0 && loud) { this.confetti(46); this.boom = 1; for (let i = 0; i < LANES; i++) this.act(i, 'cheer'); } this.section = index; }
    this.party += ((loud ? 1 : 0) - this.party) * Math.min(1, dt * 2.5);
    if (this.party > 0.02) r.onTop(() => { for (let k = 0; k < 4; k++) { const sway = Math.sin((beat / 4 + k * 0.25) * Math.PI) * w * 0.16, x0 = w * (0.14 + k * 0.24), x1 = this.laneX(k) + sway; for (let i = 0; i < 14; i++) { const f = i / 14, bw = 5 + f * 34; r.rectAt(x0 + (x1 - x0) * f - bw / 2, (line + 40) * f, bw, (line + 40) / 14 + 1, LANE_RGB[k], this.party * (0.1 + pulse * 0.05) * (1 - f * 0.6)); } } }, true);

    /* the opponent */
    if (s.boss) this.drawBoss(s, dt);

    /* lanes: a soft shade keeps the notes readable on every backdrop */
    if (playing || s.tuning) for (let l = 0; l < LANES; l++) {
      const x = this.x0 + l * this.laneW, on = this.down.has(l) ? 0.5 : 0, glow = Math.max(on, this.lit[l] * 0.7), steps = 9, y0 = 0;
      for (let i = 0; i < steps; i++) { const a = Math.round(y0 + ((line - y0) * i) / steps), b = Math.round(y0 + ((line - y0) * (i + 1)) / steps); r.rectAt(x, a, this.laneW - 1, b - a, INK, 0.2 + (i / steps) * 0.24); if (glow > 0.03) r.rectAt(x, a, this.laneW - 1, b - a, LANE_RGB[l], glow * (i / steps) ** 2 * 0.42); }
      this.lit[l] = Math.max(0, this.lit[l] - dt * 4);
    }

    /* stands, band, drums */
    const bodyY = line + STAND;
    MEMBERS.forEach((m, l) => {
      const x = this.laneX(l), a = this.actors[l]; a.time += dt;
      const dur = this.atlas.duration(m.id, a.clip), over = a.clip === 'play' ? dur : a.clip === 'sad' ? 0.5 : a.clip === 'cheer' ? 1.4 : Infinity;
      const holding = s.stage?.chart.notes.some((n) => n.at <= s.at + 0.1 && n.end > s.at && n.end > n.at && n.kind !== 'roll' && s.stage!.held(n) && Math.round(laneAt(n, s.at)) === l);
      if (holding && a.clip !== 'long') this.act(l, 'long'); else if ((a.clip === 'long' && !holding && a.time > 0.12) || a.time > over) this.act(l, 'idle');
      const now = this.actors[l], t = now.clip === 'idle' ? ((beat + l * 0.5) / 2) : now.time, y = bodyY - (now.clip === 'idle' ? Math.round(pulse * 1.4) : 0);
      r.disc(x, bodyY, 17, 4, INK, 0.3); r.rect(x, line + 32, 3, STAND - 6, rgb('#5a3d56'));
      const look = this.atlas.look(m.id, now.clip, t); r.sprite(look.frame, x, y);
      const hat = s.worn[m.id]; if (hat) r.sprite(this.atlas.look(`${m.id}-${hat}`, now.clip, t).frame, x, y);
      r.light(x, bodyY - 26, 46, mood.lamp, 0.5 + (now.clip === 'play' ? 0.5 : 0) + pulse * 0.1, 0.9);
    });
    for (let l = 0; l < LANES; l++) { this.drums[l] += dt; const hit = this.drums[l] < 0.25; r.sprite(this.atlas.look(`drum${l}`, hit ? 'hit' : 'rest', hit ? this.drums[l] : 0).frame, this.laneX(l), line + 8); if (this.drums[l] < 0.2) r.light(this.laneX(l), line, 60, LANE_RGB[l], 1.5 * (1 - this.drums[l] / 0.2)); }

    /* audience */
    this.crowdUp += (s.crowd - this.crowdUp) * Math.min(1, dt * 1.6);
    if (this.crowdUp > 0.02) { const n = Math.ceil(w / 23), wave = rainbow || (s.stage?.streak ?? 0) >= 40; for (let i = 0; i < n; i++) { const shy = ((i * 37) % n) / n, up = Math.max(0, Math.min(1, (this.crowdUp - shy * 0.8) * 5)); const gx = (i + 0.5) * (w / n); if (!up || (this.wide && Math.abs(gx - this.mid) < this.laneW * 2.1) || (this.wide && s.boss && Math.abs(gx - this.bossX) < 34)) continue; const hop = Math.abs(Math.sin((beat + (i % 2) * 0.5) * Math.PI)) * (5 + this.party * 5) * up; r.sprite(this.atlas.look(`gast${(i * 7 + 2) % 6}`, wave && i % 2 ? 'wave' : 'idle', this.time + i).frame, gx, h - 13 - safe.bottom * 0.5 + (1 - up) * 34 - hop + (i % 3) * 3, { flip: i % 2 === 0 }); } }

    r.onTop(() => {
      if (s.stage) this.drawNotes(s, s.stage, dt);
      if (s.tuning?.drop) { const f = s.tuning.beat - Math.floor(s.tuning.beat), x = this.laneX(1.5); r.spriteAt(this.atlas.look('dropg', 'fall', this.time).frame, x, line - (1 - f) * line * 0.75); }
      this.drawBits(dt);
    });
    r.onTop(() => { if (playing) this.drawHud(s, s.stage!, w, safe.top, safe.left); this.drawLabels(s, w, line, dt); });

    this.ambient = [0, 1, 2].map((k) => this.ambient[k] + ((playing ? mood.dark[k] * 0.86 : mood.dark[k] * 1.12) + this.bow * 0.12 - this.ambient[k]) * Math.min(1, dt * 1.5)) as unknown as Rgb;
    r.end({ ambient: this.ambient.map((c) => c + pulse * 0.02 + this.boom * 0.12) as unknown as Rgb, haze: [0.04, 0.03, 0.03], vignette: 0.3, fade: this.fade, fadeTo: INK });
  }

  private drawBoss(s: Show, dt: number) {
    const { r } = this, sc = s.score, bar = sc ? sc.bars.findLastIndex((t) => t <= s.at + 0.02) : -1, part = sc?.parts.findLast((p) => p.at <= s.at + 0.02), turn = part?.turns?.[bar - part.bar] ?? null;
    this.bossIn = Math.min(1, this.bossIn + dt * 1.4); this.bossTime += dt;
    const done = !!sc && s.at > sc.bars[sc.bars.length - 1], clip = done ? 'lost' : turn === 'b' ? 'sing' : 'idle'; if (clip !== this.bossClip) { this.bossClip = clip; this.bossTime = 0; }
    const y = this.bossY - Math.round((1 - this.bossIn) ** 2 * (this.bossY + 40)), x = this.bossX, t = clip === 'idle' ? s.beat / 2 : this.bossTime;
    r.sprite(this.atlas.look(s.boss!, clip, t).frame, x, y); r.light(x, y - 40, 90, [1, 0.9, 0.8], clip === 'sing' ? 1.5 : 0.7, 0.9);
  }

  private drawNotes(s: Show, stage: Stage, dt: number) {
    const { r, line } = this, { notes } = stage.chart, speed = line / s.fall, yOf = (t: number) => line - (t - s.at) * speed, hud = this.view.safe.top + 22, clear = (y: number) => Math.max(0.12, Math.min(1, (y - hud) / 26)); this.rolls = Math.max(0, this.rolls - dt * 8);
    const seen: Note[] = []; for (const n of notes) { if (n.at > s.at + s.fall * 1.15) break; if (n.end > s.at - 0.5) seen.push(n); }
    for (const n of seen) {
      if (n.kind !== 'hold' && n.kind !== 'slide') continue;
      const st = stage.state[n.id]; if (st.done) continue;
      const held = stage.held(n), missed = st.head === null && s.at > n.at + 0.2, c = n.gold ? GOLD : LANE_RGB[n.lane], from = st.head !== null ? Math.max(n.at, s.at) : n.at, strong = missed ? 0.25 : held ? 0.95 : st.head !== null ? 0.5 : 0.75, y1 = Math.min(line + 60, yOf(from)), y0 = Math.max(-4, yOf(n.end));
      for (let y = Math.floor(y1); y > y0; y -= 3) {
        const t = s.at + (line - y) / speed, xa = this.laneX(laneAt(n, t)), xb = this.laneX(laneAt(n, Math.min(n.end, t + 3 / speed))), x = (xa + xb) / 2, wob = Math.sin(t * 22 - this.time * 14), w = 13 + (held ? 3 : 0) + wob * 1.2 + Math.abs(xa - xb), a = strong * clear(y), tone = n.kind === 'slide' ? mix(c, LANE_RGB[Math.round(laneAt(n, t))], 0.7) : c;
        r.rectAt(Math.round(x - w / 2) - 1, y - 3, w + 2, 3, INK, a * 0.55); r.rectAt(Math.round(x - w / 2), y - 3, w, 3, tone, a); r.rectAt(Math.round(x - w / 2) + 2, y - 3, 3, 3, WHITE, a * (0.4 + wob * 0.2));
      }
      const ex = this.laneX(laneAt(n, n.end)); if (y0 > 0) { r.rectAt(ex - 9, y0 - 3, 18, 4, WHITE, strong * clear(y0)); }
      if (held) { const x = this.laneX(laneAt(n, s.at)); r.ring(x, line, 20 + Math.sin(this.time * 30) * 2, 11, WHITE, 0.8, 2); if (Math.random() < dt * 40) this.splash(x, line, c, 1, 0.9); }
      else if (st.head !== null) r.ring(this.laneX(laneAt(n, s.at)), line, 24, 13, rgb('#ff6f7f'), 0.5 + 0.5 * Math.sin(this.time * 30), 2);
    }
    for (const n of seen) if (n.twin !== undefined && n.twin > n.id && !stage.state[n.id].done && !stage.state[n.twin].done) { const a = this.laneX(n.lane), b = this.laneX(notes[n.twin].lane), y = Math.round(yOf(n.at)); r.rectAt(Math.min(a, b), y - 2, Math.abs(a - b), 5, INK, 0.5 * clear(y)); r.rectAt(Math.min(a, b), y - 1, Math.abs(a - b), 3, n.gold ? GOLD : WHITE, 0.9 * clear(y)); }
    for (let i = seen.length - 1; i >= 0; i--) {
      const n = seen[i], st = stage.state[n.id];
      if (n.kind === 'roll') { if (!st.done) this.drawRoll(n, s, st.taps, yOf); continue; }
      if (st.head !== null || (st.done && s.at > n.at + 0.45)) continue;
      const y = yOf(n.at), x = this.laneX(n.lane), late = Math.max(0, s.at - n.at), alpha = late > 0.14 ? Math.max(0, 1 - (late - 0.14) * 4) : clear(y), key = n.gold ? 'g' : String(n.lane);
      // The ring closes on the drum as the drop arrives.
      const left = n.at - s.at; if (left > 0 && left < 0.55) r.ring(x, line, 17 + left * 46, 10 + left * 27, n.gold ? GOLD : LANE_RGB[n.lane], (0.55 - left) * 1.5, 2);
      if (n.kind === 'flick') { for (let c = 0; c < 2; c++) { const cy = Math.round(y - 20 - c * 6 - ((this.time * 9) % 6)); for (let q = 0; q < 5; q++) { r.rectAt(x - 1 - q, cy + q, 2, 3, WHITE, alpha * (0.9 - c * 0.35)); r.rectAt(x + q, cy + q, 2, 3, WHITE, alpha * (0.9 - c * 0.35)); } } }
      r.spriteAt(this.atlas.look(n.kind === 'flick' ? `fish${key}` : `drop${key}`, 'fall', this.time + n.id * 0.13).frame, x, y - 1, { alpha, sx: 1.12, sy: 1.12 });
    }
  }
  private drawRoll(n: Note, s: Show, taps: number, yOf: (t: number) => number) {
    const { r, line } = this, hover = line - 74, y = Math.min(hover, yOf(n.at)), x = this.laneX(1.5), active = s.at >= n.at - 0.1, hit = this.rolls > 0.4;
    if (active) { const full = Math.min(1, taps / n.hits!), w = this.laneW * 3; for (let l = 0; l < LANES; l++) r.ring(this.laneX(l), line, 19 + Math.sin(this.time * 24 + l) * 4, 11, WHITE, 0.7, 2); r.rectAt(x - w / 2 - 1, y + 27, w + 2, 8, INK, 0.8); r.rectAt(x - w / 2, y + 28, w * full, 6, full >= 1 ? GOLD : BOW[4]); r.text('Trommeln!', x, y + 45, { screen: true, color: GOLD, scale: 1 }); for (let i = 0; i < 6; i++) { const f = (this.time * 2.2 + i / 6) % 1; r.rectAt(x + (((i * 53) % 90) - 45), y + 16 + f * (line - y - 16), 3, 3, WHITE, 0.8); } }
    r.spriteAt(this.atlas.look('roll', hit ? 'hit' : 'idle', this.time).frame, x, y, { sx: 1.5, sy: 1.5 });
  }

  private drawBits(dt: number) {
    const { r } = this;
    for (const b of this.bits) {
      b.life += dt; const u = b.life / b.max; if (u >= 1) continue;
      if (b.kind === 'ring') { r.ring(b.x, b.y, 12 + b.size * u, (12 + b.size * u) * 0.56, b.color, (1 - u) * 0.9, 2.5); continue; }
      b.x += b.vx * dt; b.y += b.vy * dt; if (b.kind === 'drop') b.vy += 420 * dt; else if (b.kind === 'note' && b.size >= 0) b.vy += 160 * dt;
      if (b.kind === 'paper') { const s = Math.sin(b.life * 7 + b.size); r.rectAt(Math.round(b.x + s * 5), Math.round(b.y), 1 + Math.abs(s) * 3, 3, b.color, Math.min(1, (1 - u) * 3) * 0.85); continue; }
      if (b.kind === 'drop') r.rectAt(Math.round(b.x), Math.round(b.y), b.size, b.size, b.color, 1 - u * u);
      else if (b.kind === 'heart') r.spriteAt(this.atlas.look('i-stern', 'idle', 0).frame, b.x, b.y + 8, { sx: 0.5, sy: 0.5, alpha: 1 - u });
      else r.spriteAt(b.size < 0 ? this.atlas.look('note', 'idle', 0).frame : this.atlas.look(`fish${b.size}`, 'fall', this.time).frame, b.x, b.y, b.size < 0 ? { tint: b.color, alpha: 1 - u * u } : { rot: u * 9, alpha: 1 - u * u });
    }
    this.bits = this.bits.filter((b) => b.life < b.max); if (this.bits.length > 260) this.bits.splice(0, this.bits.length - 260);
  }
  private drawLabels(s: Show, w: number, line: number, dt: number) {
    const { r } = this;
    for (const l of this.labels) { l.life += dt; const u = l.life / 0.55; if (u < 1) r.text(l.text, l.x, l.y - (1 - (1 - u) ** 3) * 11, { screen: true, color: l.color, alpha: u > 0.6 ? (1 - u) / 0.4 : 1, scale: l.scale }); }
    this.labels = this.labels.filter((l) => l.life < 0.55);
    const y = Math.round(line * 0.62);
    if (this.big) { const b = this.big; b.life += dt; const u = b.life / 1.3; if (u >= 1) this.big = null; else r.text(b.text, w / 2, y - Math.max(0, 1 - u * 8) * 14, { screen: true, color: b.color, scale: b.scale, alpha: u > 0.75 ? (1 - u) * 4 : 1 }); }
    if (s.count) r.text(String(s.count), w / 2, y, { screen: true, color: WHITE, scale: 5 });
  }

  private drawHud(s: Show, stage: Stage, w: number, top: number, left: number) {
    const { r } = this, sc = s.score!, end = sc.bars[sc.bars.length - 1], x = left + 7, y = top + 7, room = w - left - 62;
    r.rectAt(x - 1, y - 1, room + 2, 6, INK, 0.65); r.rectAt(x, y, room * Math.max(0, Math.min(1, (s.at - sc.start) / (end - sc.start))), 4, rgb('#fff3df'), 0.95);
    // The rainbow fills up below, one colour after the other.
    const cell = room / 6; r.rectAt(x - 1, y + 7, room + 2, 7, INK, 0.65); BOW.forEach((c, i) => { const f = Math.max(0, Math.min(1, stage.rainbow * 6 - i)); r.rectAt(x + cell * i, y + 8, cell * f, 5, c, stage.rainbowLeft > 0 ? 0.75 + 0.25 * Math.sin(this.time * 12 + i) : 0.95); });
    r.text(String(Math.round(s.points ?? stage.score)), x, y + 25, { screen: true, align: 0 }); r.text(`${Math.round(stage.accuracy * 100)}%`, x + room, y + 25, { screen: true, align: 1, color: rgb('#d8d0f0') });
    if (stage.streak > 4) { const big = this.streakPop > 0 ? 3 : 2, cy = this.wide ? 70 : Math.round(this.line * 0.3), cx = this.wide ? Math.min(w - 40, this.x0 + this.laneW * 4 + 44) : w / 2; if (!s.boss || this.wide) { r.text(String(stage.streak), cx, cy, { screen: true, scale: big, alpha: 0.92 }); if (stage.multiplier > 1) r.text(`×${stage.multiplier}`, cx, cy + 22, { screen: true, color: stage.rainbowLeft > 0 ? BOW[Math.floor(this.time * 10) % 6] : GOLD }); } else r.text(`${stage.streak}  ×${stage.multiplier}`, x + room / 2, y + 25, { screen: true, color: stage.multiplier > 1 ? GOLD : WHITE }); }
    if (Number.isFinite(stage.lives)) { const n = stage.lives, gone = this.livesNow - n; if (gone > 0) this.hurt = 1; this.livesNow = n; for (let i = 0; i < n; i++) r.spriteAt(this.atlas.look('i-schirm', 'idle', 0).frame, x + 6 + i * 13 + (this.hurt > 0 ? Math.sin(this.time * 60) * this.hurt * 2 : 0), y + 50, { sx: 0.5, sy: 0.5 }); }
    if (s.keys) ['D', 'F', 'J', 'K'].forEach((k, l) => r.text(k, this.laneX(l), this.line + STAND + 14, { screen: true, alpha: 0.8 }));
  }
}
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
