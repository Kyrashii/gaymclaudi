import { Area } from '../sim/area';
import { DUNGEONS } from './dungeons';
import { inside, traum } from './inside';
import { valley } from './valley';

/** A fresh copy of a map; the world changes it while playing. */
export function makeArea(id: string): Area {
  return id === 'welt' ? valley() : Area.fromDef(id === 'innen' ? inside : id === 'traum' ? traum : DUNGEONS[id as keyof typeof DUNGEONS]);
}
export const AREAS = ['welt', 'd1', 'd2', 'd3', 'd4', 'd5', 'innen'];
