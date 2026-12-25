import { rgb } from '@kit';
import { TILE } from '../sim/map';
import type { Stage } from '../sim/stage';
import { C, SHADOW, type View } from './view';

type Lit = (x: number, y: number, rad: number, p: number, c?: typeof C.warm) => void;
/** Everybody and everything that belongs to a scene. */
export function drawStage(v: View, g: Stage, dt: number, things: { y: number; draw(): void }[], lit: Lit) {
  const { r } = v, add = (y: number, draw: () => void) => things.push({ y, draw });
  for (const p of g.props.values()) {
    const l = v.frame(p.sheet, 'idle', g.t), x = p.x * TILE, y = p.y * TILE;
    if (p.sheet !== 'boot' && p.sheet !== 'hecht') r.disc(x, y - 1, p.sheet === 'schild' ? 22 : p.sheet === 'wespe' ? 4 : 12, p.sheet === 'wespe' ? 2 : 4, SHADOW, 0.24);
    add(p.y + (p.sheet === 'wespe' ? 0.3 : 0), () => r.sprite(l.frame, x, y - p.z, { flip: p.sheet === 'wespe' && !!p.to && p.to[0] > p.x }));
  }
  for (const a of g.actors.values()) {
    if (a.hidden) continue;
    const cat = a.sheet === 'katze', small = cat || a.sheet === 'ente-klein', x = a.x * TILE, hop = a.hop > 0 ? Math.abs(Math.sin((a.hop / 0.35) * Math.PI)) * 9 : 0, y = a.y * TILE, swim = a.follow?.startsWith('*') ? 9 : 0;
    const l = v.frame(a.hat ? `${a.sheet}-muetze` : a.sheet, a.hop > 0 && a.id === 'pip' ? 'cheer' : a.hop > 0 && small ? 'happy' : a.moving ? 'walk' : 'idle', a.t, a.hop > 0 && a.id === 'pip' ? Math.PI / 2 : a.face);
    if (!swim) r.disc(x, y - 1, small ? 6 : 9, small ? 2.5 : 3.5, SHADOW, 0.26);
    add(a.y + (swim ? -0.05 : 0), () => r.sprite(l.frame, x, y - hop - a.z - swim, { flip: l.flip })); lit(a.x, a.y - 0.6, 54, 0.45);
    if (a.emo) v.bubble(things, a.x, a.y - (small ? 1.5 : 2.4) - Math.min(1, (1.7 - a.emo.left) * 6) * 0.15, a.emo.sign, a.y + 1);
  }
  for (const b of g.balls) { const x = (b.a.x + (b.b.x - b.a.x) * b.t) * TILE, y = (b.a.y + (b.b.y - b.a.y) * b.t - 0.7) * TILE, z = Math.sin(b.t * Math.PI) * 26; r.disc(x, y + 14, 3, 1.5, SHADOW, 0.2); add(99, () => { r.disc(x, y - z, 3.6, 3.6, C.white); r.disc(x + 1, y - z + 1, 2, 2, rgb('#cfe0f4')); }); }
  v.stars = v.stars.filter((s) => (s.t += dt * 0.9) < 1);
  for (const s of v.stars) { const x = s.x - s.t * 130 + 65, y = s.y + s.t * 58 - 20, k = Math.sin(s.t * Math.PI); r.onTop(() => { for (let i = 0; i < 16; i++) r.rect(x + i * 3, y - i * 1.35, 2, i < 3 ? 2 : 1, i < 4 ? C.white : C.gold, k * (1 - i / 16)); r.rect(x, y, 5, 1, C.white, k); r.rect(x, y, 1, 5, C.white, k); }); r.light(x, y, 60, C.gold, k * 0.8); }
  for (const f of v.glows) { f.a += dt; const x = f.x + Math.sin(f.a * 1.3) * 14, y = f.y + Math.sin(f.a * 2.1) * 9 - 14, k = 0.55 + Math.sin(g.t * 5) * 0.45; const l = v.frame('gluehwurm', 'fly', f.a, Math.cos(f.a * 1.3) > 0 ? 0 : Math.PI); add(98, () => r.sprite(l.frame, x, y, { flip: l.flip })); r.light(x, y - 4, 40, rgb('#d8f05a'), 0.35 + k * 0.65); }
}
