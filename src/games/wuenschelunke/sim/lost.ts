import { T, type Room } from './room';

/** Where the big lost things lie: room and spot. Each one exists once, and Ulla writes it into her book. */
export const LOST_AT = {
  uhr: ['g2', 408, 192], stiefel: ['g4', 312, 192], kanne: ['g5', 392, 640], giesskanne: ['w2', 184, 416], schirm: ['w3', 440, 160], schluessel: ['k1', 264, 192], murmeln: ['k2', 456, 416], ring: ['k5', 184, 192],
  schiffchen: ['b3', 168, 208], zahnputzbecher: ['b5', 680, 192], wecker: ['p1', 376, 192], grammophon: ['p3', 664, 192], laterne: ['t2', 88, 192], teddy: ['t4', 280, 192], drachen: ['h3', 616, 192],
} as const;
export type Lost = keyof typeof LOST_AT;
export interface LostSpot { what: Lost; x: number; y: number }
export const lostIn = (r: Room, mirror: boolean): LostSpot | null => { for (const what of Object.keys(LOST_AT) as Lost[]) { const [room, x, y] = LOST_AT[what]; if (room === r.id) return { what, x: mirror ? r.w * T - x : x, y }; } return null; };
