import { TAU, clamp, damp, hash2 } from '@kit/math';
import { rgb, type Renderer, type Rgb } from '@kit';
import { clock } from '../state';
import { alive } from '../sim/mon';
import { TILE, KINDS, type Thing } from './builder';
import { bake, type Shade } from './ground';
import { buttonsOf } from './maps';
import { VENT, type World } from './world';
import { bubble } from './wishes';

const GOLD: Rgb = [1.25, 1.02, 0.55], WHITE: Rgb = [1, 1, 1];
interface Bit { x: number; y: number; vx: number; vy: number; sheet: string; t: number; life: number; g: number; size: number; spin: number }
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** Light of the day by the hour. */
const SKY: [number, Rgb][] = [[0, [0.36, 0.4, 0.72]], [0.19, [0.38, 0.42, 0.74]], [0.25, [0.86, 0.72, 0.78]], [0.31, [1, 0.97, 0.92]], [0.68, [1.02, 1, 0.95]], [0.75, [1.04, 0.82, 0.68]], [0.81, [0.66, 0.54, 0.76]], [0.87, [0.38, 0.42, 0.74]], [1, [0.36, 0.4, 0.72]]];
export function daylight(c: number): Rgb { for (let i = 1; i < SKY.length; i++) if (c <= SKY[i][0]) { const [a, x] = SKY[i - 1], [b, y] = SKY[i]; return mix(x, y, (c - a) / (b - a)); } return SKY[0][1]; }

export class WorldView {
  cx = 0; cy = 0; shake = 0; focus: [number, number] | null = null; focusK = 0;
  /** 0 clear, 1 dark: used for doors and fights. */
  fade = 1;
  private bits: Bit[] = []; private baked = ''; private leaves: { x: number; y: number; t: number; k: number }[] = [];
  private chests = new Map<string, number>();
  constructor(readonly r: Renderer) { for (let i = 0; i < 14; i++) this.leaves.push({ x: hash2(i, 1), y: hash2(i, 2), t: hash2(i, 3) * 10, k: hash2(i, 4) }); }

  private foot(o: Thing): [number, number] { const { r } = this, s = r.atlas.size(r.atlas.look(o.name, 'idle', 0).frame); return [(o.x + o.w / 2) * TILE + o.ox, (o.y + o.h) * TILE - (s.h - s.oy) - (o.w === 1 && o.h === 1 ? 1 : 0)]; }
  /** Paints the floor again when the place or the screen changed. */
  enter(w: World) {
    const { r } = this, W = r.gl.canvas.width, H = r.gl.canvas.height, small = w.map.w * TILE < W + 8 || w.map.h * TILE < H + 8, key = `${w.map.id}:${small ? `${W}x${H}` : ''}`;
    if (key !== this.baked) {
      const shades: Shade[] = w.map.things.filter((o) => !o.flat && !o.when && !['bild', 'fenster', 'zahnrad', 'tor-a', 'tor-b'].includes(o.name) && !o.name.startsWith('gras')).map((o) => { const [x, y] = this.foot(o), s = r.atlas.size(r.atlas.look(o.name, 'idle', 0).frame); return { x: x + 2, y: y + 1, rx: s.w * (o.w > 1 ? 0.52 : s.h > 30 ? 0.36 : 0.42), ry: o.w > 1 ? Math.min(20, s.h * 0.24) : s.h > 30 ? 6 : 3.5 }; });
      r.setGround(bake(w.map, W, H, shades)); this.baked = key;
    }
    [this.cx, this.cy] = w.camera(0, 0, W, H, 0); this.bits = [];
  }
  forget() { this.baked = ''; }
  puff(x: number, y: number, sheet: string, n: number, o: { v?: number; g?: number; life?: number; up?: number; size?: number } = {}) {
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + Math.random(), v = (o.v ?? 26) * (0.6 + Math.random() * 0.6); this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - (o.up ?? 14), sheet, t: 0, life: (o.life ?? 0.7) * (0.8 + Math.random() * 0.4), g: o.g ?? 40, size: o.size ?? 1, spin: (Math.random() - 0.5) * 6 }); }
    if (this.bits.length > 240) this.bits.splice(0, this.bits.length - 240);
  }

  draw(w: World, dt: number, o: { stick?: { x: number; y: number; kx: number; ky: number } | null; still?: boolean } = {}) {
    const { r } = this, { atlas } = r, m = w.map, W = r.gl.canvas.width, H = r.gl.canvas.height, d = w.st.d, t = w.t, f = d.flags;
    this.shake = Math.max(0, this.shake - dt * 9);
    this.focusK = damp(this.focusK, this.focus ? 1 : 0, 5, dt);
    [this.cx, this.cy] = w.camera(this.cx, this.cy, W, H, dt, this.focus ?? undefined);
    r.begin(this.cx + Math.sin(t * 71) * this.shake, this.cy + Math.cos(t * 83) * this.shake); r.ground();
    const x0 = Math.floor(r.camX / TILE) - 2, y0 = Math.floor(r.camY / TILE) - 1, x1 = x0 + Math.ceil(W / TILE) + 4, y1 = y0 + Math.ceil(H / TILE) + 4, see = (x: number, y: number, a = 70) => x > r.camX - a && x < r.camX + W + a && y > r.camY - a && y < r.camY + H + a * 1.6;
    const c = clock(d.time), sky: Rgb = m.biome.indoor ? (m.biome.dark ? [0.42, 0.4, 0.62] : [0.92, 0.86, 0.86]) : daylight(c), dark = m.biome.dark ? 1 : m.biome.indoor ? 0.25 : clamp((0.95 - (sky[0] + sky[1]) / 2) * 1.9);

    /* water and currents move */
    for (let y = Math.max(0, y0); y < Math.min(m.h, y1); y++) for (let x = Math.max(0, x0); x < Math.min(m.w, x1); x++) {
      const k = KINDS[m.kind[y * m.w + x]];
      if (k === 'wasser') { const h = hash2(x, y, 31), p = (t * 0.35 + h) % 1; if (h > 0.45) { const a = Math.sin(p * Math.PI) * 0.5, gx = x * TILE + 3 + h * 8, gy = y * TILE + 4 + hash2(x, y, 32) * 9; r.rect(gx + p * 3, gy, 5, 1, WHITE, a); if (h > 0.75) r.rect(gx + 3 + p * 3, gy + 2, 3, 1, WHITE, a * 0.7); } }
      else if (k.startsWith('strom')) { const dx = k === 'strom-o' ? 1 : k === 'strom-w' ? -1 : 0, dy = k === 'strom-s' ? 1 : k === 'strom-n' ? -1 : 0; for (let i = 0; i < 3; i++) { const q = ((t * 1.5 + i / 3 + hash2(x, y, i) * 0.2) % 1) - 0.5, side = (i - 1) * 4.5; r.rect(x * TILE + 8 + dx * q * 16 + (dx ? 0 : side), y * TILE + 8 + dy * q * 16 + (dy ? 0 : side), dx ? 5 : 1, dy ? 5 : 1, WHITE, 0.75 * Math.cos(q * Math.PI)); } }
    }
    for (const g of m.gates) { const shut = (g.group === 'a') === (d.gates === 0); if (!shut) r.sprite(atlas.look(`tor-${g.group}-zu`, 'idle', 0).frame, g.x * TILE + 8, g.y * TILE + 12); }
    for (const v of m.vents) { const x = v.x * TILE, y = v.y * TILE; r.rect(x + 8, y + 8, 12, 12, [0.24, 0.16, 0.2]); const p = (w.time / VENT.period + v.phase) % 1, soon = p > 0.84; for (let i = 0; i < 3; i++) r.rect(x + 8, y + 4 + i * 4, 10, 1, soon || w.hot(v.phase) ? [1, 0.6, 0.25] : [0.5, 0.36, 0.38]); }
    for (const [i, p] of w.route.entries()) if (i === w.route.length - 1) { const s = 1 + Math.sin(t * 8) * 0.12; r.ring(p[0], p[1], 7 * s, 4 * s, [1, 0.95, 0.75], 0.75, 1.5); }

    /* everything that stands, sorted from back to front */
    const list: [number, () => void][] = [], put = (y: number, draw: () => void) => list.push([y, draw]);
    const shadow = (x: number, y: number, s: number) => r.disc(x, y, s, s * 0.45, [0.12, 0.08, 0.25], 0.3);
    for (const o of m.things) {
      const cx = (o.x + o.w / 2) * TILE, cy = (o.y + o.h) * TILE; if (!see(cx, cy, 90) || (o.when && !o.when(f))) continue;
      const [fx, fy] = this.foot(o), loose = o.name.startsWith('blume'), x = fx + (loose ? Math.round((hash2(o.x, o.y, 3) - 0.5) * 9) : 0), y = fy + (loose ? Math.round((hash2(o.x, o.y, 4) - 0.5) * 9) : 0), name = o.id === 'hebel' && d.gates ? 'hebel-an' : o.name, l = atlas.look(name, 'idle', t + o.x * 0.7);
      const float = name === 'ballon' ? Math.sin(t * 1.3 + o.x) * 1.6 : 0;
      const back = o.flat || o.name === 'bild' || o.name === 'fenster' || o.name === 'zahnrad';
      put(back ? -1e6 + cy : cy - 4, () => r.sprite(l.frame, x, y + float, { flip: l.flip, glow: o.light && dark > 0.4 ? 0.12 : 0 }));
      if (o.light && (dark > 0.25 || o.name === 'kamin' || o.name === 'stoepsel')) r.light(cx, cy - (o.name === 'laterne' ? 22 : o.name === 'leuchtturm' || o.name === 'spielturm' ? 62 : 12), o.light[0] * (0.96 + Math.sin(t * 7 + o.x) * 0.03), rgb(o.light[1]), (0.35 + dark * 0.75) * (o.name === 'stoepsel' ? 0.7 : 1), 0.5);
      if (dark > 0.35 && /^(haus|teestube|laden|labor|gilde)/.test(o.name) && !m.biome.indoor) r.light(cx, cy + 4, 46, [1, 0.74, 0.42], 0.6 * dark, 0.6);
    }
    for (const g of m.gates) if ((g.group === 'a') === (d.gates === 0)) put((g.y + 1) * TILE - 4, () => r.sprite(atlas.look(`tor-${g.group}`, 'idle', 0).frame, g.x * TILE + 8, (g.y + 1) * TILE - 4));
    for (const v of m.vents) if (w.hot(v.phase)) { const x = v.x * TILE + 8, y = v.y * TILE + 9; put(y, () => { for (let i = 0; i < 3; i++) r.sprite(atlas.look('fx-flamme', 'idle', t + i * 0.13 + v.x).frame, x + (i - 1) * 4, y - 4 - (i % 2) * 5 - ((t * 20 + i * 5) % 7), { glow: 1, sx: 1.2, sy: 1.5 }); }); if (v.x % 2) r.light(x, y - 8, 40, [1, 0.55, 0.25], 0.6); }
    for (const p of m.pickups) { const open = d.picked.includes(p.id); if ((open && !p.chest) || (p.when && !p.when(f))) continue; const x = p.x * TILE + 8, y = p.y * TILE + 12; if (!see(x, y)) continue; put(y, () => { r.sprite(atlas.look(p.chest ? (open ? 'truhe-offen' : 'truhe') : 'fund', 'idle', 0).frame, x, y); if (!open && Math.sin(t * 2.2 + p.x) > 0.86) r.sprite(atlas.look('fx-funkeln', 'idle', 0).frame, x + 5, y - 10, { glow: 1, sx: 0.7, sy: 0.7, rot: t * 3 }); }); }
    for (const b of m.berries) { const x = b.x * TILE + 8, y = b.y * TILE + 12; if (see(x, y)) put(y, () => r.sprite(atlas.look((d.berries[b.id] ?? 0) <= d.time ? 'beeren-voll' : 'beeren-leer', 'idle', 0).frame, x, y)); }
    for (let y = Math.max(0, y0); y < Math.min(m.h, y1); y++) for (let x = Math.max(0, x0); x < Math.min(m.w, x1); x++) if (m.tall[y * m.w + x]) {
      const gx = x * TILE + 8, gy = (y + 1) * TILE - 2, h = hash2(x, y, 8), who = Math.abs(w.x - gx) < 11 && Math.abs(w.y - gy + 5) < 9 && w.moving, l = atlas.look(h > 0.86 && m.biome.tall === 'gras' ? 'gras-blume' : m.biome.tall, 'idle', t * 0.7 + (x + y * 0.6) * 0.21 + (who ? t * 3 : 0));
      // A second tuft between four others closes the gaps between the rows.
      if (y && m.tall[(y - 1) * m.w + x] && m.tall[y * m.w + x + 1]) put(gy - 10, () => r.sprite(l.frame, gx + 8, gy - 8, { flip: h > 0.4 }));
      put(gy - 2, () => r.sprite(l.frame, gx + Math.round((h - 0.5) * 3), gy, { flip: h > 0.5, rot: who ? Math.sin(t * 22) * 0.12 : 0 }));
    }
    for (const a of w.actors) if (see(a.x, a.y)) put(a.y, () => {
      const l = atlas.look(a.npc.who, a.moving ? 'walk' : 'idle', a.t, a.heading); shadow(a.x, a.y, 6); r.sprite(l.frame, a.x, a.y, { flip: l.flip });
      const wish = w.busy || a.alert > 0 ? null : bubble(w.st.pockets, `${m.id}:${a.npc.id}`);
      if (wish && (!a.npc.trainer || w.beaten(a.npc))) { const s = 0.92 + Math.sin(t * (wish === 'bereit' ? 7 : 2.6) + a.x) * (wish === 'bereit' ? 0.1 : 0.04); r.sprite(atlas.look('fx-wunsch', 'idle', 0).frame, a.x + 1, a.y - 33 + Math.sin(t * 2.6 + a.x) * 1.5, { glow: 0.8, sx: s, sy: s }); }
      if (a.alert > 0) r.sprite(atlas.look('fx-ausruf', 'idle', 0).frame, a.x, a.y - 30 - Math.sin(clamp((1 - a.alert) * 5) * Math.PI) * 5, { glow: 1 });
      else if (!w.busy && a.npc.trainer && !w.beaten(a.npc)) r.sprite(atlas.look('fx-ausruf', 'idle', 0).frame, a.x + 0, a.y - 29 + Math.sin(t * 3) * 1, { glow: 1, sx: 0.6, sy: 0.6, alpha: 0.85 });
    });
    for (const q of w.roamers) if (see(q.x, q.y)) put(q.y, () => {
      const l = atlas.look(`w-${q.id}`, 'walk', q.goal || q.state !== 'bummel' ? q.t * 1.2 : q.t * 0.45, q.heading), s = q.pop, asleep = !!q.mon && w.night;
      shadow(q.x, q.y, 6); r.sprite(l.frame, q.x, q.y, { flip: l.flip, tint: q.gold ? GOLD : undefined, sx: s, sy: s * (1 + Math.sin(q.t * 6) * 0.03), glow: q.gold ? 0.3 : 0 });
      if (q.seen > 0) r.sprite(atlas.look(q.state === 'jagt' ? 'fx-ausruf' : 'fx-boe', 'idle', t).frame, q.x, q.y - 24, { glow: 1, sx: 0.8, sy: 0.8 });
      if (asleep && Math.sin(q.t) > 0) r.sprite(atlas.look('fx-zz', 'idle', 0).frame, q.x + 8, q.y - 18 - ((q.t * 6) % 8), { glow: 1 });
      if (q.gold && Math.sin(t * 5 + q.t) > 0.6) r.sprite(atlas.look('fx-funkeln', 'idle', 0).frame, q.x + Math.sin(t * 3) * 9, q.y - 12 + Math.cos(t * 4) * 7, { glow: 1, sx: 0.6, sy: 0.6 });
    });
    const lead = d.team.find(alive) ?? d.team[0];
    if (lead) { const p = w.pal, hop = Math.sin(clamp(p.hop) * Math.PI) * 9; put(p.y - 0.5, () => { const l = atlas.look(`w-${lead.id}`, 'walk', p.moving ? t * 1.3 : t * 0.4, p.moving ? p.heading : Math.atan2(w.y - p.y, w.x - p.x)); shadow(p.x, p.y, 6); r.sprite(l.frame, p.x, p.y - hop, { flip: l.flip, tint: lead.gold ? GOLD : undefined, alpha: Math.hypot(p.x - w.x, p.y - w.y) < 5 ? 0 : 1 }); }); }
    if (lead && w.pal.moodT > 0 && !w.busy) { const p = w.pal, k = p.moodT; r.onTop(() => r.sprite(atlas.look(p.mood!, 'idle', t * 0.6).frame, p.x + 4, p.y - 23 - (2.2 - k) * 3, { glow: 1, sx: 0.8, sy: 0.8, alpha: clamp(k * 2) * clamp((2.2 - k) * 5) })); }
    // Hidden buttons only blink when somebody with a good nose stands near.
    for (const b of buttonsOf(m.id)) if (!f[b.id] && w.pal.sniff === b) { const x = b.x * TILE + 8, y = b.y * TILE + 11, q = Math.sin(t * 5); put(y - 6, () => { if (q > 0) r.sprite(atlas.look('fx-funkeln', 'idle', 0).frame, x, y - 3, { glow: 1, sx: q * 0.8, sy: q * 0.8, rot: t }); }); r.light(x, y, 22, [1, 0.85, 0.4], 0.5); put(w.pal.y + 0.2, () => r.sprite(atlas.look('fx-ausruf', 'idle', 0).frame, w.pal.x, w.pal.y - 25, { glow: 1, sx: 0.7, sy: 0.7 })); }
    if (d.wolle && lead) {
      const y = w.yarn, k = d.wolle.left / d.wolle.all, s = 0.62 + 0.38 * k, soon = k < 0.06 ? Math.sin(t * 24) * 1.2 : 0, px = w.pal.x, py = w.pal.y - 2;
      put(y.y, () => { for (let i = 1; i < 9; i++) { const q = i / 9; r.rect(y.x + (px - y.x) * q, y.y - 2 + (py - y.y) * q + Math.sin(q * Math.PI) * 4, 2, 1, [0.95, 0.56, 0.68]); } shadow(y.x, y.y, 5 * s); r.sprite(atlas.look('fx-knaeuel', 'idle', (((y.rot / TAU) % 1) + 1) * 0.8).frame, y.x + soon, y.y - 5 * s, { sx: s, sy: s }); });
    }
    if (w.ball) { const b = w.ball; put(b.y + 0.4, () => { shadow(b.x, b.y, 3.5); r.sprite(atlas.look('fx-ball', 'idle', b.by ? 0 : b.t).frame, b.x, b.y - 4 - b.z); }); }
    put(w.y, () => { const l = atlas.look(d.look, w.moving ? 'walk' : 'idle', t, w.heading); shadow(w.x, w.y, 6); r.sprite(l.frame, w.x, w.y, { flip: l.flip }); });
    list.sort((a, b) => a[0] - b[0]); for (const [, draw] of list) draw();

    /* loose bits: dust, petals, sparks */
    for (const b of [...this.bits]) { b.t += dt; if (b.t > b.life) { this.bits.splice(this.bits.indexOf(b), 1); continue; } b.x += b.vx * dt; b.y += b.vy * dt; b.vy += b.g * dt; r.sprite(atlas.look(b.sheet, 'idle', b.t).frame, b.x, b.y, { alpha: clamp((1 - b.t / b.life) * 3), sx: b.size, sy: b.size, rot: b.spin ? b.spin * b.t : 0, glow: 0.4 }); }
    this.weather(m.biome.look, dt, W, H, dark);

    if (w.target && !w.busy) { const [x, y] = w.spotOf(w.target), up = w.target.t === 'npc' ? 34 : w.target.t === 'thing' ? 24 : 22; r.onTop(() => { const b = Math.sin(t * 5) * 1.5; r.rect(x, y - up + b, 5, 5, [0.22, 0.12, 0.3], 1, Math.PI / 4); r.rect(x, y - up + b, 3, 3, [1, 0.88, 0.45], 1, Math.PI / 4); }); }
    if (dark > 0.3) { const lamp = m.biome.dark ? (f.lampe ? 118 : 44) : 52; r.light(w.x, w.y - 10, lamp, [1, 0.8, 0.52], (m.biome.dark ? 1.15 : 0.5) * dark, 0.5); }
    if (o.stick) { const s = o.stick; r.onTop(() => { r.ring(s.x + r.camX, s.y + r.camY, 17, 17, WHITE, 0.35, 1.5); r.disc(s.kx + r.camX, s.ky + r.camY, 7, 7, WHITE, 0.5); }); }
    const tint = m.biome.tint ?? WHITE, amb: Rgb = [sky[0] * tint[0], sky[1] * tint[1], sky[2] * tint[2]];
    r.end({ ambient: m.biome.dark ? [amb[0] * 0.78, amb[1] * 0.78, amb[2] * 0.9] : amb, vignette: m.biome.dark ? 0.55 : 0.12 + dark * 0.22, fade: this.fade, fadeTo: [0.1, 0.07, 0.16], clear: [0.1, 0.08, 0.16] });
  }
  weather(look: string, dt: number, W: number, H: number, dark: number) {
    const { r } = this, t = performance.now() / 1000;
    const kind = look === 'schnee' ? 'schnee' : look === 'wald' ? 'fx-blatt' : look === 'wiese' ? 'fx-bluete' : look === 'glut' ? 'funke' : look === 'stern' ? 'stern' : look === 'moor' ? 'nebel' : null;
    if (kind === 'schnee') for (let i = 0; i < 46; i++) { const h = hash2(i, 5), v = 14 + h * 22, x = ((hash2(i, 6) * 700 + Math.sin(t * 0.8 + i) * 12 - r.camX * (0.4 + h * 0.6)) % W + W) % W, y = ((t * v + hash2(i, 7) * 900 - r.camY * (0.4 + h * 0.6)) % H + H) % H; r.rectAt(x, y, h > 0.6 ? 2 : 1, h > 0.6 ? 2 : 1, WHITE, 0.85); }
    else if (kind === 'fx-blatt' || kind === 'fx-bluete') for (const [i, l] of this.leaves.entries()) { if (kind === 'fx-bluete' && i > 5) break; l.t += dt; const x = ((l.x * 900 - t * (9 + l.k * 14) - r.camX) % (W + 40) + W + 40) % (W + 40) - 20, y = ((l.y * 900 + t * (7 + l.k * 9) - r.camY) % (H + 40) + H + 40) % (H + 40) - 20; r.spriteAt(r.atlas.look(kind, 'idle', l.t * 0.6).frame, x, y + Math.sin(l.t * 2) * 4, { sx: 0.7, sy: 0.7, alpha: 0.9 }); }
    else if (kind === 'funke') for (let i = 0; i < 16; i++) { const h = hash2(i, 5), x = ((hash2(i, 6) * 700 + Math.sin(t + i) * 9 - r.camX) % W + W) % W, y = ((hash2(i, 7) * 900 - t * (12 + h * 16) - r.camY) % H + H) % H; r.rectAt(x, y, 1, 1, [1, 0.72, 0.3], 0.5 + 0.5 * Math.sin(t * 3 + i)); }
    else if (kind === 'nebel') for (let i = 0; i < 7; i++) { const h = hash2(i, 5), x = ((hash2(i, 6) * 900 + t * (4 + h * 6) - r.camX * 0.9) % (W + 200) + W + 200) % (W + 200) - 100, y = ((hash2(i, 7) * 900 - r.camY * 0.9) % (H + 80) + H + 80) % (H + 80) - 40; r.disc(x + r.camX, y + r.camY, 70 + h * 40, 12 + h * 8, [0.82, 0.84, 0.92], 0.1); }
    // Fireflies come out at night, stars drift over the meadow above the clouds.
    if ((dark > 0.5 && ['wiese', 'wald', 'strand'].includes(look)) || kind === 'stern') for (let i = 0; i < 12; i++) { const x = ((hash2(i, 16) * 700 + Math.sin(t * 0.5 + i * 2) * 26 - r.camX) % W + W) % W, y = ((hash2(i, 17) * 900 + Math.cos(t * 0.4 + i) * 18 - r.camY) % H + H) % H, a = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7); if (a > 0.3) { r.rectAt(x, y, 2, 2, kind === 'stern' ? [1, 0.95, 0.75] : [0.9, 1, 0.5], a); r.light(x + r.camX, y + r.camY, 16, kind === 'stern' ? [0.9, 0.85, 1] : [0.8, 1, 0.4], a * 0.5); } }
  }
}
