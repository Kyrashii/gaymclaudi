import type { BufferGeometry } from 'three';
import { GATE } from '../sim/missions';
import { Clay, starOutline } from './clay';
import { CREAM } from './face';

export type GateLook = 'wait' | 'next' | 'ok' | 'miss';
const LOOK: Record<GateLook, [post: string, cloth: string, glow: number]> = { wait: ['#5a9fd8', '#cfe6f8', 0.15], next: ['#ff8a4a', '#ffd35c', 0.7], ok: ['#5cb86a', '#b9f0b0', 0.3], miss: ['#8d84a0', '#b8b0c6', 0] };
const made = new Map<GateLook, BufferGeometry>();
/** Two poles and a ribbon to drive through, looking along the road. */
export function gateShape(look: GateLook) {
  let g = made.get(look);
  if (!g) {
    const c = new Clay(), [post, cloth, glow] = LOOK[look], W = GATE + 0.35; c.detail = 0.8;
    c.both((s) => { c.tube(0.17, 0.13, 3.1, post, [W * s, 0, 0]); for (let k = 0; k < 3; k++) c.tube(0.18, 0.17, 0.32, CREAM, [W * s, 0.45 + k * 0.95, 0]); c.ball([0.45, 0.16, 0.45], post, [W * s, 0.08, 0]); c.glow = glow; c.ball(0.3, cloth, [W * s, 3.25, 0]); c.glow = 0; });
    c.glow = glow; const at = (u: number) => 3.05 - (1 - u * u) * 0.32;
    for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 4.5 - 1; c.lathe([[0.26, 0], [0, -0.55]], i % 2 ? post : cloth, [u * W, at(u), 0], undefined, 4); }
    c.pipe(Array.from({ length: 9 }, (_, i) => { const u = i / 4 - 1; return [u * W, at(u), 0]; }), 0.05, CREAM, 5);
    if (look === 'next' || look === 'ok') c.cookie(starOutline(5, 0.62, 0.32), 0.2, look === 'ok' ? '#ffffff' : '#ff8a4a', [0, 3.55, 0]);
    made.set(look, (g = c.build()));
  }
  return g;
}
