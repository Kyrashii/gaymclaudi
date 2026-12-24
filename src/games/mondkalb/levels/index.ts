import type { Sketch } from '../sim/parse';
import weide from './weide';
import hof from './hof';
import feld from './feld';
import stein from './stein';
import dorf from './dorf';
import garten from './garten';
import berg from './berg';
import abend from './abend';

export interface LevelRef { world: number; n: number }
export interface World { name: string; idea: string; levels: Sketch[] }
export const PER_WORLD = 12;
export const WORLDS: World[] = [
  { name: 'Apfelweide', idea: 'Dreh die Sonne', levels: weide },
  { name: 'Heuhof', idea: 'Schieb deinen Schatten vor dir her', levels: hof },
  { name: 'Blumenfeld', idea: 'Sonnenblumen ducken sich im Schatten', levels: feld },
  { name: 'Steinkreis', idea: 'Runen öffnen Tore', levels: stein },
  { name: 'Katzendorf', idea: 'Katzen laufen der Sonne nach', levels: dorf },
  { name: 'Bohnengarten', idea: 'Bohnen wachsen im Licht', levels: garten },
  { name: 'Wolkenberge', idea: 'Die Sonne pustet Wolken vor sich her', levels: berg },
  { name: 'Abendland', idea: 'Tiefe Sonne, lange Schatten', levels: abend },
];
/** Key in the save. Levels may change their look, but keep their place. */
export const levelId = (r: LevelRef) => `${r.world + 1}-${r.n + 1}`;
