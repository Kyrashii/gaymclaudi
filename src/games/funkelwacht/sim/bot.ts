import { TAU, dist2 } from '@kit/math';
import type { Offer, World } from './world';

/**
 * A mediocre player: steers away from danger, towards pickups and lanterns.
 * Used by the balance test and by the attract mode behind the title.
 */
export function steer(w: World): { x: number; y: number } {
  const h = w.hero, guest = w.guest, goal: { x: number; y: number } | undefined = guest ?? w.lanterns.filter((l) => !l.lit).sort((a, b) => dist2(a.x, a.y, h.x, h.y) - dist2(b.x, b.y, h.x, h.y))[0];
  let best = -Infinity, bx = 0, by = 0;
  for (let i = 0; i < 17; i++) {
    const a = (i / 16) * TAU, m = i === 16 ? 0 : 1, x = h.x + Math.cos(a) * 26 * m, y = h.y + Math.sin(a) * 26 * m;
    let s = 0;
    for (const f of w.foes) { if (!f.def.dmg || f.z > 60) continue; const d = Math.sqrt(dist2(f.x, f.y, x, y)); if (d < (f === w.boss ? 90 : 46)) s -= (f === w.boss ? 90 : 22) / (d + 4) * (d < 22 ? 3 : 1); }
    for (const f of w.foeShots) { const d = Math.sqrt(dist2(f.x + f.vx * 0.25, f.y + f.vy * 0.25, x, y)); if (d < 26) s -= 30 / (d + 3); }
    for (const z of w.zones) if (z.foe && dist2(z.x, z.y, x, y) < (z.r + 8) ** 2) s -= 14;
    for (const d of w.drops) { const q = Math.sqrt(dist2(d.x, d.y, x, y)); if (q < 150) s += (d.kind === 'funkel' ? 6 * d.tier : 22) / (q + 14); }
    if (goal) s -= Math.sqrt(dist2(goal.x, goal.y, x, y)) * (guest ? 0.018 : 0.012);
    if (s > best) { best = s; bx = Math.cos(a) * m; by = Math.sin(a) * m; }
  }
  if (goal && guest?.kind !== 'stibitz' && dist2(goal.x, goal.y, h.x, h.y) < 26 ** 2 && best > -3) return { x: 0, y: 0 };
  return { x: bx, y: by };
}

export function pick(w: World, offers: Offer[]): Offer {
  const worth = (o: Offer) => (o.kind === 'evo' ? 100 : o.kind === 'dream' ? 50 : o.kind === 'weapon' ? (o.level > 1 ? 12 + o.level : 14 - w.weapons.length * 2) : o.kind === 'passive' ? 9 : 1);
  return [...offers].sort((a, b) => worth(b) - worth(a))[0];
}
