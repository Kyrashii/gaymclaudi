import { hash2 } from '@kit/math';
import { KINDS, type GameMap } from './builder';

/** How many golden buttons lie hidden on which map: 24 in all. */
const SHARE: Record<string, number> = { knoepfingen: 1, mohnweg: 2, butterbach: 2, sonnenhang: 3, raschelwald: 3, kieselkueste: 3, moewenmund: 2, brummhoehle: 2, glimmstein: 1, windkamm: 3, stillmoor: 2 };
export const BUTTONS = Object.values(SHARE).reduce((a, b) => a + b, 0);
export interface Button { id: string; x: number; y: number }

/** Quiet corners off the path, always the same ones, and always within reach. */
export function hide(m: GameMap): Button[] {
  const n = SHARE[m.id] ?? 0; if (!n) return [];
  const at = (x: number, y: number) => y * m.w + x, full = new Set<number>(), out: Button[] = [];
  for (const t of m.things) for (let j = 0; j < t.h; j++) for (let i = 0; i < t.w; i++) full.add(at(t.x + i, t.y + j));
  for (const p of [...m.pickups, ...m.berries, ...m.npcs]) full.add(at(Math.floor(p.x), Math.floor(p.y)));
  // Flood from the first way in; closed ways count as closed.
  const e = m.exits.find((q) => !q.door)!, start = at(Math.min(m.w - 1, Math.max(0, Math.floor(e.x + e.w / 2))), Math.min(m.h - 1, Math.max(0, Math.floor(e.y + e.h / 2)))), seen = new Set([start]), todo = [start], shut = new Set(m.things.filter((t) => t.solid).map((t) => at(t.x, t.y)));
  while (todo.length) { const p = todo.pop()!, x = p % m.w, y = (p / m.w) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b = y + dy, q = at(a, b); if (a < 0 || b < 0 || a >= m.w || b >= m.h || seen.has(q) || m.solid[q] || shut.has(q)) continue; seen.add(q); todo.push(q); } }
  const road = (x: number, y: number) => ['weg', 'pflaster', 'steg', 'wasser', 'eis'].includes(KINDS[m.kind[at(x, y)]]);
  const list = [...seen].map((p) => ({ x: p % m.w, y: (p / m.w) | 0 })).filter(({ x, y }) => x > 2 && y > 2 && x < m.w - 3 && y < m.h - 3 && !full.has(at(x, y)) && !m.tall[at(x, y)] && !road(x, y))
    .map(({ x, y }) => { let far = 6, walls = 0; for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const a = x + i, b = y + j; if (a < 0 || b < 0 || a >= m.w || b >= m.h) continue; if (road(a, b)) far = Math.min(far, Math.hypot(i, j)); if (Math.abs(i) < 2 && Math.abs(j) < 2 && m.solid[at(a, b)]) walls++; } return { x, y, v: far + Math.min(walls, 4) * 0.6 + hash2(x, y, 77) * 2 }; }).sort((a, b) => b.v - a.v);
  for (const c of list) { if (out.length >= n) break; if (out.every((o) => Math.hypot(o.x - c.x, o.y - c.y) > 12)) out.push({ id: `gk:${m.id}:${out.length}`, x: c.x, y: c.y }); }
  return out;
}
