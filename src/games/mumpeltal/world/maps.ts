import type { GameMap } from './builder';
import { mapsA } from './maps-a';
import { mapsB } from './maps-b';

let all: Record<string, GameMap> | undefined;
export const maps = () => (all ??= Object.fromEntries([...mapsA(), ...mapsB()].map((m) => [m.id, m])));
