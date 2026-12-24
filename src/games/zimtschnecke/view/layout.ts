/** Where everything is on the screen, in game pixels. Drawing and touching share these boxes. */
import type { Viewport } from '@kit';
import { dish, type DishId, type StationId, type ToppingId } from '../sim/data';
import { STATION_ORDER, stationDishes } from '../sim/day';

export interface Box { x: number; y: number; w: number; h: number }
export const TILE_W = 24, TILE_H = 18, WALL_H = 46, ROOF_H = 11;
export interface Layout {
  W: number; H: number; portrait: boolean;
  /** Middle and lower edge of the room. */
  roomX: number; floorY: number; roomTop: number;
  kitchen: Box; tickets: Box; tray: Box; chef: Box; plates: Box[]; jars: { id: ToppingId; box: Box }[];
  stations: Record<StationId, { box: Box; machine: Box; chips: { id: DishId; box: Box }[]; small: boolean }>;
}
export const inside = (b: Box, x: number, y: number, pad = 0) => x >= b.x - pad && y >= b.y - pad && x < b.x + b.w + pad && y < b.y + b.h + pad;
export const mid = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });

/** Pixels for a room of this depth with its roof and Zimta's head above it. */
export const roomNeeds = (depth: number) => depth * TILE_H + WALL_H + ROOF_H + 47;
export const KITCHEN_MIN = 188;

export function layout(v: Pick<Viewport, 'width' | 'height' | 'safe'>, menu: DishId[], tops: ToppingId[], plates: number, depth = 4): Layout {
  const W = v.width, H = v.height, bottom = H - Math.max(v.safe.bottom * 0.7, 2), portrait = H >= W * 1.05;
  const kw = Math.min(portrait ? W : Math.max(208, W * 0.47), 256), kh = portrait ? Math.max(KITCHEN_MIN, Math.min(246, bottom - v.safe.top - roomNeeds(depth))) : Math.min(250, bottom - v.safe.top - 34);
  const kx = Math.round(portrait ? (W - kw) / 2 : W - kw - v.safe.right), ky = Math.round(bottom - kh);
  const kitchen = { x: kx, y: ky, w: kw, h: kh }, slipH = Math.round(Math.min(46, Math.max(40, kh * 0.2))), trayH = kh > 210 ? 36 : 31, jarH = tops.length ? (kh > 210 ? 30 : 26) : 0;
  const tickets = { x: kx, y: ky, w: kw, h: slipH }, chefW = 40, tray = { x: kx + chefW, y: ky + slipH + 2, w: kw - chefW - 3, h: trayH }, pw = tray.w / plates;
  const jarY = tray.y + trayH + 1, jw = Math.min(44, (kw - 6) / Math.max(1, tops.length)), jx = kx + (kw - jw * tops.length) / 2;
  const top = jarY + jarH + 2, sh = Math.floor((ky + kh - top - 3) / 2), sw = Math.floor((kw - 9) / 2);
  const stations = Object.fromEntries(STATION_ORDER.map((st, i) => {
    const box = { x: kx + 3 + (i % 2) * (sw + 3), y: top + Math.floor(i / 2) * (sh + 3), w: sw, h: sh }, list = stationDishes(menu, st), cw = 32, ch = list.length > 1 ? (sh - 5) / 2 : Math.min(sh - 4, 46);
    return [st, { box, machine: { x: box.x, y: box.y, w: sw - cw - 3, h: sh }, small: sh < 60, chips: list.map((id, k) => ({ id, box: { x: box.x + sw - cw - 2, y: box.y + (list.length > 1 ? 2 + k * (ch + 1) : (sh - ch) / 2), w: cw, h: ch } })) }];
  })) as Layout['stations'];
  return {
    W, H, portrait, roomX: Math.round(portrait ? W / 2 : (v.safe.left + kx) / 2), floorY: portrait ? ky - 5 : bottom - 12, roomTop: v.safe.top,
    kitchen, tickets, tray, chef: { x: kx, y: tray.y - 12, w: chefW, h: trayH + 12 }, plates: Array.from({ length: plates }, (_, i) => ({ x: tray.x + i * pw, y: tray.y, w: pw, h: trayH })),
    jars: tops.map((id, i) => ({ id, box: { x: jx + i * jw, y: jarY, w: jw, h: jarH } })), stations,
  };
}
/** Slots inside a machine, left to right. */
export function slotX(m: Box, n: number, i: number, st: 'ofen' | 'eisen') { const w = st === 'ofen' ? Math.min(m.w - 10, 60) : Math.min(m.w, 72); return m.x + m.w / 2 - w / 2 + (w / n) * (i + 0.5); }
export const isDrink = (id: DishId) => dish(id).station === 'tasse';
