import { STREAM, type Area } from '../sim/area';
import { regionAt } from '../data/valley';
import { alive } from '../view/view';
import { flag, type State } from '../sim/state';

/** Side of a patch of fog on the big map, in tiles. */
export const PATCH = 8;
const INK = '#4a3340', PAPER = '#ead3a4';
const COLOR: Record<string, string> = { '#': '#8f7470', ' ': '#8f7470', W: '#3f7a4c', '.': '#8ec465', ':': '#e2bd86', s: '#f0d69a', _: '#f1f6fd', f: '#6aa85f', '~': '#5ba4d8', w: '#93d0ea', O: '#3c3f66', '=': '#a8754c', e: '#c4e6f8', '{': '#c8ecff', '}': '#c8ecff', A: '#c8ecff', V: '#c8ecff' };
export interface Mark { x: number; y: number; kind: 'hero' | 'goal' | 'hole' | 'moos' | 'house' | 'dungeon' }

function dot(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) { g.fillStyle = INK; g.fillRect(x - r - 1, y - r - 1, r * 2 + 2, r * 2 + 2); g.fillStyle = color; g.fillRect(x - r, y - r, r * 2, r * 2); }

export function drawValley(c: HTMLCanvasElement, area: Area, s: State, marks: Mark[], blink: boolean) {
  const k = 3, g = c.getContext('2d')!; c.width = area.w * k; c.height = area.h * k;
  g.fillStyle = PAPER; g.fillRect(0, 0, c.width, c.height);
  for (let y = 0; y < area.h; y++) for (let x = 0; x < area.w; x++) {
    if (!flag(s, `fog:${x >> 3},${y >> 3}`)) { if ((x + y) % 7 === 0 && (x * 3 + y) % 5 === 0) { g.fillStyle = '#d8bc88'; g.fillRect(x * k, y * k, 2, 2); } continue; }
    const t = area.g(x, y); g.fillStyle = COLOR[t] ?? COLOR['.']; g.globalAlpha = alive(s, regionAt(x, y)) ? 1 : 0.62; g.fillRect(x * k, y * k, k, k); g.globalAlpha = 1;
    if (t === 'W' && (x + y) % 3 === 0) { g.fillStyle = '#2f6040'; g.fillRect(x * k, y * k, 2, 2); }
    if (t === '#' && area.g(x, y + 1) !== '#') { g.fillStyle = '#6b5256'; g.fillRect(x * k, y * k + 1, k, 2); }
  }
  for (const m of marks) {
    const x = m.x * k + 1, y = m.y * k + 1;
    if (m.kind !== 'hero' && m.kind !== 'goal' && !flag(s, `fog:${m.x >> 3},${m.y >> 3}`)) continue;
    if (m.kind === 'hero') { const r = blink ? 5 : 4; dot(g, x - 5, y - r, 2, '#ff7d4a'); dot(g, x + 5, y - r, 2, '#ff7d4a'); dot(g, x, y, r, blink ? '#ff7d4a' : '#ffb27a'); }
    else if (m.kind === 'goal') { g.strokeStyle = '#e0405a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 6, y - 6); g.lineTo(x + 6, y + 6); g.moveTo(x + 6, y - 6); g.lineTo(x - 6, y + 6); g.stroke(); }
    else dot(g, x, y, m.kind === 'house' ? 3 : m.kind === 'dungeon' ? 4 : 2, m.kind === 'house' ? '#fff3df' : m.kind === 'dungeon' ? '#b06bd8' : m.kind === 'hole' ? '#ffd76e' : '#c8f77e');
  }
}

export function drawDungeon(c: HTMLCanvasElement, area: Area, s: State, room: number, bossRoom: number, blink: boolean) {
  const g = c.getContext('2d')!, k = 3, whole = !!s.maps[area.id]; c.width = area.w * k + 12; c.height = area.h * k + 12;
  g.fillStyle = PAPER; g.fillRect(0, 0, c.width, c.height);
  area.rooms.forEach((r, i) => {
    const seen = flag(s, `seen:${area.id}:${r.key}`) > 0;
    if (!seen && !whole) return;
    const x = r.x0 * k + 6, y = r.y0 * k + 6, w = (r.x1 - r.x0) * k, h = (r.y1 - r.y0) * k;
    g.fillStyle = INK; g.fillRect(x, y, w, h); g.fillStyle = i === room ? '#f7a35c' : seen ? '#b98a5c' : '#d9bd8c'; g.fillRect(x + 2, y + 2, w - 4, h - 4);
    if (seen) for (let ty = r.y0; ty < r.y1; ty++) for (let tx = r.x0; tx < r.x1; tx++) if (tx > r.x0 && ty > r.y0 && tx < r.x1 - 1 && ty < r.y1 - 1) { const t = area.g(tx, ty); if (t === '#' || t === '~' || area.pit(tx, ty)) { g.fillStyle = t === '~' || area.theme === 'wolke' && t !== '#' ? (t in STREAM ? '#d4f0ff' : '#5ba4d8') : t === 'O' ? '#4a3a52' : '#7a5648'; g.fillRect(tx * k + 6, ty * k + 6, k, k); } }
  });
  // Openings between rooms.
  g.fillStyle = '#fff3df';
  for (let y = 0; y < area.h; y++) for (let x = 0; x < area.w; x++) {
    if (area.wall(x, y)) continue;
    const a = area.room(x, y); if (a < 0) continue;
    for (const [dx, dy] of [[1, 0], [0, 1]]) { const b = area.room(x + dx, y + dy); if (b >= 0 && b !== a && !area.wall(x + dx, y + dy) && [a, b].some((q) => whole || flag(s, `seen:${area.id}:${area.rooms[q].key}`))) g.fillRect(x * k + 6 + (dx ? 1 : 0), y * k + 6 + (dy ? 1 : 0), k + 1, k + 1); }
  }
  if (whole) for (const t of area.things) { if (t.s.k === 'chest' && !flag(s, t.id)) dot(g, t.tx * k + 7, t.ty * k + 7, 3, '#ffd76e'); }
  if (whole && bossRoom >= 0 && !flag(s, `boss:${area.id}`)) { const r = area.rooms[bossRoom]; dot(g, ((r.x0 + r.x1) / 2) * k + 6, ((r.y0 + r.y1) / 2) * k + 6, 5, '#e0405a'); }
  if (blink) { const r = area.rooms[room]; dot(g, Math.min(Math.max(s.x / 16, r.x0 + 1), r.x1 - 1) * k + 6, Math.min(Math.max(s.y / 16, r.y0 + 1), r.y1 - 1) * k + 6, 4, '#ff7d4a'); }
}
