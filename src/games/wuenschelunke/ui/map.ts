import { WORLD_H, WORLD_W, roomAt, world } from '../data/rooms';
import { CH, CW, Cell, T, type Room } from '../sim/room';
import type { State } from '../sim/state';
import { LOOKS } from '../view/look';

/** One square of the world on the map, in map pixels. */
export const SQ = { w: 34, h: 28 };
export interface Mark { x: number; y: number }

/** Openings of a square towards one side. */
export function open(r: Room, x: number, y: number, side: 'l' | 'r' | 'u' | 'd') {
  const free = (tx: number, ty: number) => { const c = r.cells[ty * r.w + tx]; return c !== Cell.Solid; }, ox = (x - r.cx) * CW, oy = (y - r.cy) * CH;
  if (side === 'l' || side === 'r') { const tx = side === 'l' ? 0 : r.w - 1; for (let i = 0; i < CH; i++) if (free(tx, oy + i)) return true; return false; }
  const ty = side === 'u' ? 0 : r.h - 1; for (let i = 1; i < CW - 1; i++) if (free(ox + i, ty)) return true; return false;
}

/** Paints the part of the world she has seen. Returns where she is, in map pixels. */
export function paintMap(c: HTMLCanvasElement, s: State, target: string | null): Mark {
  const { w, h } = SQ, W = world(s.mirror), g = c.getContext('2d')!, seen = new Set(s.seen), at = (x: number, y: number) => (seen.has(y * WORLD_W + x) ? roomAt(x, y, s.mirror) : null), here = (s.here && W.rooms.get(s.here.room)) ?? W.rooms.get(s.lily.room)!;
  c.width = WORLD_W * w; c.height = WORLD_H * h; g.fillStyle = '#0f1c2b'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#1a2c40'; for (let y = 6; y < c.height; y += 14) for (let x = (y % 28 ? 7 : 0); x < c.width; x += 14) g.fillRect(x, y, 2, 2);
  const cell = (x: number, y: number) => {
    const r = at(x, y); if (!r) return;
    const [, mid, light] = LOOKS[r.zone].cap, [dark, body] = LOOKS[r.zone].body, X = x * w, Y = y * h, same = (a: number, b: number) => a >= r.cx && a < r.cx + r.cw && b >= r.cy && b < r.cy + r.ch, wet = r.cells.includes(Cell.Water);
    g.fillStyle = dark; g.fillRect(X, Y, w, h); g.fillStyle = body; g.fillRect(X + 1, Y + 1, w - 2, h - 2); if (wet) { g.fillStyle = LOOKS[r.zone].water[1] + '55'; g.fillRect(X + 1, Y + h / 2, w - 2, h / 2 - 1); }
    for (const [side, a, b] of [['l', -1, 0], ['r', 1, 0], ['u', 0, -1], ['d', 0, 1]] as const) {
      const v = side === 'l' || side === 'r', px = side === 'r' ? X + w - 3 : X, py = side === 'd' ? Y + h - 3 : Y;
      if (same(x + a, y + b)) { g.fillStyle = body; if (v) g.fillRect(px, Y + 2, 3, h - 4); else g.fillRect(X + 2, py, w - 4, 3); continue; }
      g.fillStyle = light; if (v) g.fillRect(px, Y, 3, h); else g.fillRect(X, py, w, 3);
      if (!open(r, x, y, side)) continue;
      const next = at(x + a, y + b); g.fillStyle = next ? mid : '#ffc64a';
      if (v) g.fillRect(px, Y + h - 16, 3, 10); else g.fillRect(X + w / 2 - 6, py, 12, 3);
      // A way nobody has taken yet sticks out.
      if (!next && roomAt(x + a, y + b, s.mirror)) { if (v) g.fillRect(side === 'l' ? X - 5 : X + w, Y + h - 14, 5, 6); else g.fillRect(X + w / 2 - 3, side === 'u' ? Y - 5 : Y + h, 6, 5); }
    }
  };
  for (let y = 0; y < WORLD_H; y++) for (let x = 0; x < WORLD_W; x++) cell(x, y);
  const spot = (r: Room, p: { x: number; y: number }): Mark => ({ x: (r.cx + p.x / (CW * T)) * w, y: (r.cy + (p.y - 8) / (CH * T)) * h }), dot = (m: Mark, color: string, q = 4) => { g.fillStyle = '#0f1c2b'; g.fillRect(m.x - q - 1, m.y - q - 1, q * 2 + 2, q * 2 + 2); g.fillStyle = color; g.fillRect(m.x - q, m.y - q, q * 2, q * 2); }, known = (r: Room, p: { x: number; y: number }) => seen.has((r.cy + Math.min(r.ch - 1, Math.floor((p.y - 8) / (CH * T)))) * WORLD_W + r.cx + Math.floor(p.x / (CW * T)));
  for (const r of W.rooms.values()) {
    for (const l of r.lilies) if (known(r, l)) { const m = spot(r, l); dot(m, '#ff9cc4'); g.fillStyle = '#ffffff'; g.fillRect(m.x - 1, m.y - 1, 2, 2); }
    for (const b of r.buckets) if (known(r, b)) { const m = spot(r, b); g.fillStyle = '#0f1c2b'; g.fillRect(m.x - 5, m.y - 5, 10, 11); g.fillStyle = '#d9985c'; g.fillRect(m.x - 4, m.y - 1, 8, 6); g.fillStyle = '#e8eef8'; g.fillRect(m.x - 4, m.y - 4, 8, 2); }
    for (const f of r.folk) if (known(r, f)) { const m = spot(r, f); dot({ x: m.x, y: m.y }, '#fff1dc', 3); }
    if (s.wear.includes('schnueffel')) for (const i of r.items) if (!s.items.includes(i.id) && seen.has((r.cy + Math.floor((i.y - 8) / (CH * T))) * WORLD_W + r.cx + Math.floor(i.x / (CW * T)))) { const m = spot(r, i); g.fillStyle = '#ffd35c'; g.fillRect(m.x - 5, m.y - 1, 10, 2); g.fillRect(m.x - 1, m.y - 5, 2, 10); g.fillRect(m.x - 3, m.y - 3, 6, 6); }
  }
  const t = target ? W.rooms.get(target) : null;
  if (t) { const x = (t.cx + t.cw / 2) * w, y = (t.cy + t.ch / 2) * h; g.strokeStyle = '#ff5f73'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 10, 0, 7); g.stroke(); g.fillStyle = '#ff5f73'; g.fillRect(x - 2, y - 6, 4, 7); g.fillRect(x - 2, y + 3, 4, 3); }
  return spot(here, s.here ?? here.lilies[0] ?? { x: 0, y: 0 });
}
