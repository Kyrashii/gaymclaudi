import { world } from '../data/rooms';
import type { Zone } from '../sim/room';
import { paintBack, paintSquare, rockOf } from './paint';

export type Job = { key: string; zone: Zone } | { key: string; room: string; mirror: boolean; x: number; y: number };
export interface ZoneArt { deep: ImageData; far: ImageData; near: ImageData }
export type Done = { key: string; art?: ZoneArt; square?: ReturnType<typeof paintSquare> };

self.onmessage = (e: MessageEvent<Job>) => {
  const j = e.data;
  if ('zone' in j) { const [far, near] = paintBack(j.zone); self.postMessage({ key: j.key, art: { deep: rockOf(j.zone).deep, far, near } } satisfies Done); return; }
  self.postMessage({ key: j.key, square: paintSquare(world(j.mirror).rooms.get(j.room)!, j.x, j.y) } satisfies Done);
};
