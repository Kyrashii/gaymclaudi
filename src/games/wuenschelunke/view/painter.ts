import type { Room, Zone } from '../sim/room';
import { paintBack, paintSquare, rockOf, type Picture } from './paint';
import type { Done, Job, ZoneArt } from './paint.worker';

/**
 * Rock takes a phone a good while to paint. A worker does the neighbouring rooms while Ulla is still
 * on her way; whatever is not ready in time is painted on the spot.
 */
export class Painter {
  private worker: Worker | null = null; private zones = new Map<Zone, ZoneArt>(); private squares = new Map<string, Picture | null>(); private asked = new Set<string>();
  constructor() {
    try { this.worker = new Worker(new URL('./paint.worker.ts', import.meta.url), { type: 'module' }); } catch { return; }
    this.worker.onmessage = (e: MessageEvent<Done>) => { const { key, art, square } = e.data; if (art) this.zones.set(key as Zone, art); else { this.asked.delete(key); this.squares.set(key, square ?? null); } };
    this.worker.onerror = () => { this.worker = null; };
  }
  private send(j: Job) { if (this.worker && !this.asked.has(j.key)) { this.asked.add(j.key); this.worker.postMessage(j); } }
  zoneSoon(z: Zone) { if (!this.zones.has(z)) this.send({ key: z, zone: z }); }
  squareSoon(key: string, r: Room, mirror: boolean, x: number, y: number) { if (!this.squares.has(key)) this.send({ key, room: r.id, mirror, x, y }); }
  zone(z: Zone): ZoneArt { let a = this.zones.get(z); if (!a) { const [far, near] = paintBack(z); this.zones.set(z, (a = { deep: rockOf(z).deep, far, near })); } return a; }
  square(key: string, r: Room, x: number, y: number) { const p = this.squares.get(key); if (p === undefined) return paintSquare(r, x, y); this.squares.delete(key); return p; }
  /** Finished squares that nobody has picked up yet. */
  get ready() { return this.squares.keys().next().value as string | undefined; }
  pick(key: string) { const p = this.squares.get(key)!; this.squares.delete(key); return p; }
  destroy() { this.worker?.terminate(); }
}
