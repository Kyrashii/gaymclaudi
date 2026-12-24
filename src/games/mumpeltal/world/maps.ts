import type { GameMap } from './builder';
import { mapsA } from './maps-a';
import { mapsB } from './maps-b';
import { hide, type Button } from './buttons';

let hidden: Record<string, Button[]> | undefined;
/** The golden buttons of a map. */
export const buttonsOf = (id: string) => (hidden ??= Object.fromEntries(Object.values(maps()).map((m) => [m.id, hide(m)])))[id] ?? [];
let all: Record<string, GameMap> | undefined;
export const maps = () => (all ??= Object.fromEntries([...mapsA(), ...mapsB()].map((m) => [m.id, m])));
