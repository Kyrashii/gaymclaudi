/**
 * Proves that the world can be finished: plays "explore everything, then use what you found" with the real
 * movement rules, and writes every way it finds to data/ways.json. The test only replays them.
 * How to run it again stands in sim/ways.test.ts.
 */
import { CH, CW, T, type Room, type Skill } from '../sim/room';
import { NO_SKILLS, type Skills } from '../sim/hero';
import { roomAt, world } from '../data/rooms';
import { solve, stand, type Goal, type Side, type Way } from '../sim/solver';

export interface Door { room: string; side: Side; x: number; y: number; to: string; tx: number; ty: number }
/** Every opening in the edge of a room, and where one comes out on the other side. */
export function doors(r: Room): Door[] {
  const out: Door[] = [], open = (x: number, y: number) => ![2, 5, 6, 7].includes(r.cells[y * r.w + x]);
  const add = (side: Side, x: number, y: number, cx: number, cy: number) => {
    const n = roomAt(cx, cy); if (!n) throw new Error(`${r.id}: door ${side} at ${x},${y} leads nowhere`);
    const wx = r.cx * CW * T + x, wy = r.cy * CH * T + y;
    out.push({ room: r.id, side, x, y, to: n.id, tx: wx - n.cx * CW * T, ty: wy - n.cy * CH * T });
  };
  for (let c = 0; c < r.ch; c++) for (const side of ['l', 'r'] as const) { const x = side === 'l' ? 0 : r.w - 1; if (open(x, c * CH + 11)) add(side, side === 'l' ? 0 : r.w * T, (c * CH + 12) * T, side === 'l' ? r.cx - 1 : r.cx + r.cw, r.cy + c); }
  for (let c = 0; c < r.cw; c++) for (const side of ['u', 'd'] as const) { const y = side === 'u' ? 0 : r.h - 1, solid = r.cells[y * r.w + c * CW + 7]; if (solid !== 2) add(side, (c * CW + 8) * T, side === 'u' ? 0 : r.h * T, r.cx + c, side === 'u' ? r.cy - 1 : r.cy + r.ch); }
  return out;
}
/** Where and how the hero stands after coming through a door. */
export function arrive(d: Door) {
  const h = stand(d.side === 'l' ? d.tx - 8 : d.side === 'r' ? d.tx + 8 : d.tx, d.side === 'd' ? 20 : d.side === 'u' ? d.ty + 4 : d.ty, d.side === 'l' ? -1 : 1);
  if (d.side === 'u') { h.vy = -330; h.ground = false; } else if (d.side === 'd') { h.vy = 60; h.ground = false; }
  return h;
}
export interface Edge { room: string; from: string; to: string; skills: string; way: Way }
export const key = (s: Skills) => (Object.keys(s) as Skill[]).filter((k) => s[k]).join('+');
export const doorKey = (d: Door) => `${d.side}${d.side === 'l' || d.side === 'r' ? Math.floor((d.y - 1) / (CH * T)) : Math.floor(d.x / (CW * T))}`;
export const backKey = (d: Door) => { const s = ({ l: 'r', r: 'l', u: 'd', d: 'u' } as const)[d.side]; return `${s}${s === 'l' || s === 'r' ? Math.floor((d.ty - 1) / (CH * T)) : Math.floor(d.tx / (CW * T))}`; };

/** A way stays good as long as the room, the goal and the skills are the same. */
export const memoKey = (r: Room, from: string, to: string, s: Skills) => `${r.def.rows.join('').split('').reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) | 0, 7)}:${r.id}:${from}>${to}:${key(s)}`;

export function explore(log: (s: string) => void, limit = 6000, memo: Record<string, Way | null> = {}) {
  const { rooms } = world(), skills = { ...NO_SKILLS }, edges: Edge[] = [], reached = new Map<string, ReturnType<typeof stand>>(), items = new Set<string>(), order: string[] = [], failed = new Map<string, string>();
  const start = rooms.get('g1')!; reached.set('g1:start', stand(start.start!.x, start.start!.y));
  const goals = (r: Room): [string, Goal, Door | null][] => [...doors(r).map((d): [string, Goal, Door] => [doorKey(d), { x: d.x, y: d.side === 'u' ? 8 : d.y, side: d.side }, d]), ...r.items.map((i): [string, Goal, null] => [i.id, { x: i.x, y: i.y, r: 14 }, null]), ...[...r.lilies, ...r.buckets].slice(0, 1).map((l): [string, Goal, null] => ['lily', { x: l.x, y: l.y }, null])];
  for (;;) {
    let news = false;
    for (const [at, hero] of [...reached]) {
      const [id, from] = at.split(':'), r = rooms.get(id)!;
      for (const [name, goal, door] of goals(r)) {
        const e = `${at}>${name}`;
        if (name === from || edges.some((x) => x.room === id && x.from === from && x.to === name) || failed.get(e) === key(skills)) continue;
        const k = memoKey(r, from, name, skills), way = k in memo ? memo[k] : (memo[k] = solve(r, hero, goal, skills, limit * Math.max(1, (r.cw * r.ch) / 3))?.way ?? null);
        if (!way) { failed.set(e, key(skills)); continue; }
        edges.push({ room: id, from, to: name, skills: key(skills), way });
        if (door) { const next = `${door.to}:${backKey(door)}`; if (!reached.has(next)) { reached.set(next, arrive(door)); news = true; } }
        else if (name !== 'lily' && !items.has(name)) { items.add(name); order.push(name); const it = r.items.find((i) => i.id === name)!; if (it.kind === 'skill') { skills[it.what as Skill] = true; log(`== ${it.what} in ${id} after ${reached.size} doors`); news = true; } }
      }
      if (news && order.length && rooms.get(id)!.items.some((i) => i.kind === 'skill' && items.has(i.id)) ) { /* go round again with the new skill */ }
    }
    if (!news) break;
  }
  const missing = [...rooms.values()].flatMap((r) => r.items.filter((i) => !items.has(i.id)).map((i) => i.id)), dark = [...rooms.values()].filter((r) => ![...reached.keys()].some((k) => k.startsWith(`${r.id}:`))).map((r) => r.id);
  return { edges, order, missing, dark, reached };
}
