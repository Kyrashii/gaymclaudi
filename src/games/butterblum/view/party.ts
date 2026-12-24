import { clamp, hash2, rgb } from '@kit';
import type { Season } from '../sim/data';
import type { World } from '../sim/world';
import { TILE } from '../sim/map';
import type { View } from './view';

const SHADOW = rgb('#26304a'), GOLD = rgb('#ffcf4a'), WHITE = rgb('#ffffff'), LIME = rgb('#d8f05a'), WARM = rgb('#ffe9a0');
export const CONFETTI: Record<Season, ReturnType<typeof rgb>[]> = { fruehling: [rgb('#ff8fae'), rgb('#6cc4f0'), rgb('#8fd86a')], sommer: [LIME, rgb('#f0ff9a')], herbst: [rgb('#f9b4b8'), rgb('#ee8591')], winter: [GOLD, WHITE] };

/** Eggs, fireflies, piglets or falling stars. */
export function drawParty(v: View, w: World, dt: number, things: { y: number; draw(): void }[], cx: number, cy: number) {
  const p = w.party!, { r } = v, t = v.t, add = (y: number, draw: () => void) => things.push({ y, draw });
  for (const q of p.prey) {
    const x = q.x * TILE, y = q.y * TILE, hue = q.gold ? GOLD : LIME;
    if (p.kind === 'fruehling') {
      // Hidden, but every now and then something glints in the grass.
      if (Math.random() < dt * (q.gold ? 2.4 : 1.3) * (Math.sin(t * 1.1 + q.id * 2) > 0 ? 1.6 : 0.2)) v.bit({ x: x + (Math.random() - 0.5) * 12, y: y - 4 - Math.random() * 8, vy: -7, c: q.gold ? GOLD : WHITE, kind: 'spark', life: 0.55 });
      if (q.up > 0) { const all = Object.values(r.atlas.json.sheets.osterei.clips)[0].frames[0], hop = Math.sin(q.up * Math.PI) * 5; r.disc(x, y - 1, 6 * q.up, 2.6 * q.up, SHADOW, 0.24); add(q.y, () => r.sprite(all[q.gold ? 4 : q.look], x, y - hop + Math.sin(t * 6 + q.id) * 0.6, { sx: 0.6 + q.up * 0.4, sy: q.up })); }
    } else if (p.kind === 'sommer') {
      const l = v.frame('gluehwurm', 'fly', t + q.id, q.face), z = 13 + Math.sin(t * 3 + q.id) * 3, on = 0.75 + Math.sin(t * 4 + q.id * 1.7) * 0.25;
      r.disc(x, y - 1, 4, 1.8, SHADOW, 0.3); add(q.y + 0.2, () => r.sprite(l.frame, x, y - z, { flip: l.flip })); r.light(x, y - z, q.gold ? 74 : 54, hue, on * 1.1, 0.4);
      if (Math.random() < dt * (q.gold ? 12 : 4)) v.bit({ x: x + (Math.random() - 0.5) * 6, y: y - z + 2, vy: 9, c: hue, life: 0.6 });
    } else if (p.kind === 'herbst') {
      const tired = !q.scared && q.wait > 0 && q.t > 0.05, l = v.frame('schwein-klein', q.moving ? 'walk' : 'idle', q.moving ? t * (q.scared ? 2 : 1) : t + q.id, q.face);
      r.disc(x, y - 1, 7, 3, SHADOW, 0.24); add(q.y, () => r.sprite(l.frame, x, y - (q.scared ? Math.abs(Math.sin(t * 16)) * 3 : 0), { flip: l.flip }));
      if (q.scared && Math.random() < dt * 18) v.bit({ x, y, vz: 18, g: 50, c: rgb('#e6d0a8'), size: 2, life: 0.35 });
      if (tired && Math.random() < dt * 5) v.bit({ x: x + 5, y: y - 13, vx: 9, vy: -9, c: rgb('#9fdcf7'), life: 0.45, size: 2 });
      if (q.gold && Math.random() < dt * 7) v.bit({ x: x + (Math.random() - 0.5) * 14, y: y - Math.random() * 14, vy: -8, c: GOLD, kind: 'spark', life: 0.6 });
    } else {
      const f = q.up, soon = 1 - f;
      if (f > 0) {
        const z = f * 190, sx = x + f * 70; r.disc(x, y, 5 + 12 * soon, 2.4 + 5 * soon, q.gold ? GOLD : WARM, 0.25 + soon * 0.3); r.light(x, y, 24 + soon * 40, WARM, 0.3 + soon * 0.8, 0.4);
        const l = v.frame('sternchen', 'fall', t); add(q.y + 3, () => r.sprite(l.frame, sx, y - z, { flip: l.flip })); r.light(sx, y - z, 46, WARM, 0.45, 0.4);
        for (let i = 0; i < 2; i++) if (Math.random() < dt * 40) v.bit({ x: sx + (Math.random() - 0.5) * 6, y: y - z - 6, vx: 14, vy: -30, c: Math.random() < 0.5 ? GOLD : WHITE, life: 0.45, size: 2 });
      } else {
        const fade = clamp((2.4 + 1.7 - q.t) * 1.2), l = v.frame('sternchen', 'idle', t + q.id), hop = Math.max(0, Math.sin(Math.min(1, (q.t - 1.7) * 3) * Math.PI)) * 8;
        r.disc(x, y - 1, 6, 2.6, SHADOW, 0.25 * fade); add(q.y, () => r.sprite(l.frame, x, y - hop, { alpha: fade < 0.9 ? 0.4 + 0.5 * Math.abs(Math.sin(t * 14)) : 1 })); r.light(x, y - 8, 44, WARM, 0.45 * fade, 0.4);
      }
    }
  }
  /* pointers to what runs around outside the picture */
  if (p.ready <= 0 && (p.kind === 'sommer' || p.kind === 'herbst')) r.onTop(() => {
    for (const q of p.prey) { const sx = q.x * TILE - cx, sy = q.y * TILE - 8 - cy; if (sx > 0 && sx < v.w && sy > 0 && sy < v.h) continue; const a = clamp(sx, 7, v.w - 7), b = clamp(sy, 7, v.h - 7), s = 2 + Math.round(Math.abs(Math.sin(t * 4 + hash2(q.id, 1, 1) * 6))); r.rectAt(a - s, b - s, s * 2 + 2, s * 2 + 2, rgb('#3a2546')); r.rectAt(a - s + 1, b - s + 1, s * 2, s * 2, q.gold ? GOLD : p.kind === 'sommer' ? LIME : rgb('#f9b4b8')); }
  });
}
