import { H, KINDS, TALL, W, type Item, type Kind, type Level } from './kinds';
import { parts } from './machine';

/** A home-made machine: `own` pieces go into the drawer when somebody else opens it. */
export interface Board { world: number; /** Twice as high. */ tall?: boolean; start: Level['start']; nest: Level['nest']; items: (Item & { own?: boolean })[]; berries: [number, number][]; done: boolean }
const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', MOST = 40;
const one = (n: number) => AZ[Math.max(0, Math.min(63, Math.round(n)))], two = (v: number) => { const n = Math.max(0, Math.min(4095, Math.round(v * 100))); return AZ[n >> 6] + AZ[n & 63]; };

/** Letters for a link. Links are out in the world, so what a letter means must never change; add to the end only. */
export function encode(b: Board) {
  const spot = (x: number, y: number) => two(x) + two(y);
  return `1${one(b.world + (b.tall ? 7 : 0))}${b.done ? 'y' : 'n'}${b.start.dir > 0 ? 'r' : 'l'}${spot(b.start.x, b.start.y)}${spot(b.nest.x, b.nest.y)}${one(b.berries.length)}${b.berries.map(([x, y]) => spot(x, y)).join('')}${b.items.map((i) => one(KINDS.indexOf(i.k)) + spot(i.x, i.y) + one((i.a ?? 0) + 12) + one((i.g ?? 0) * 2 + (i.own ? 1 : 0)) + one((i.w ?? 0) * 4) + one((i.h ?? 0) * 4)).join('')}`;
}
export function decode(s: string): Board | null {
  let p = 0, top = H; const n = () => { const v = AZ.indexOf(s[p++] ?? '?'); if (v < 0) throw 0; return v; }, big = () => { const a = n(); return (a * 64 + n()) / 100; }, spot = (): [number, number] => { const x = big(), y = big(); if (x > W || y > top) throw 0; return [x, y]; };
  try {
    if (s[p++] !== '1' || s.length > 600) return null;
    const look = n(), tall = look > 6, world = tall ? look - 7 : look; if (world > 6) return null; if (tall) top = TALL;
    const done = s[p++] === 'y', dir = s[p++] === 'r' ? 1 : -1, [sx, sy] = spot(), [nx, ny] = spot(), berries = Array.from({ length: Math.min(3, n()) }, spot), items: Board['items'] = [];
    while (p < s.length) { const k = KINDS[n()]; if (!k || items.length >= MOST) return null; const [x, y] = spot(), a = n() - 12, f = n(), w = n() / 4, h = n() / 4, i: Board['items'][number] = { k, x, y, a }; if (Math.abs(a) > 12 || f >> 1 > 3) return null; if (f & 1) i.own = true; if (f >> 1) i.g = f >> 1; if (w) i.w = w; if (h) i.h = h; parts(i); items.push(i); }
    return { world, ...(tall ? { tall } : {}), start: { x: sx, y: sy, dir }, nest: { x: nx, y: ny }, items, berries, done };
  } catch { return null; }
}
/** The machine as a puzzle. */
export function toLevel(b: Board, name: string): Level {
  const tray: Partial<Record<Kind, number>> = {}, way = b.items.filter((i) => i.own).map(({ own: _, ...i }) => i); for (const i of way) tray[i.k] = (tray[i.k] ?? 0) + 1;
  return { name, ...(b.tall ? { h: TALL } : {}), start: b.start, nest: b.nest, items: b.items.filter((i) => !i.own), tray, berries: b.berries, way };
}
export const blank = (tall = false): Board => ({ world: 0, ...(tall ? { tall } : {}), start: { x: 2, y: tall ? 29 : 13, dir: 1 }, nest: { x: 9.5, y: 0.25 }, items: [], berries: [], done: false });
