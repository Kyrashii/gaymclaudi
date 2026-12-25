import type { Sketch } from '../sim/parse';
import weide from './weide';
import hof from './hof';
import feld from './feld';
import stein from './stein';
import dorf from './dorf';
import garten from './garten';
import berg from './berg';
import abend from './abend';
import see from './see';
import mond from './mond';
import watte from './watte';
import { daily } from './daily';
import { own } from '../workshop';

/** `world` is -1 for the puzzle of a day, `n` then counts days since 1970. -2 is a home-made board. */
export interface LevelRef { world: number; n: number }
export interface World { name: string; idea: string; levels: Sketch[] }
export const OWN = -2;
export const PER_WORLD = 12;
/** The moon fills up over the first eight worlds. What lies behind it is extra. */
export const MAIN = 8;
/** Flocke's world, a side trip. */
export const SISTER = 10;
export const WORLDS: World[] = [
  { name: 'Apfelweide', idea: 'Dreh die Sonne', levels: weide },
  { name: 'Heuhof', idea: 'Schieb deinen Schatten vor dir her', levels: hof },
  { name: 'Blumenfeld', idea: 'Sonnenblumen ducken sich im Schatten', levels: feld },
  { name: 'Steinkreis', idea: 'Runen öffnen Tore', levels: stein },
  { name: 'Katzendorf', idea: 'Katzen laufen der Sonne nach', levels: dorf },
  { name: 'Bohnengarten', idea: 'Bohnen wachsen im Licht', levels: garten },
  { name: 'Wolkenberge', idea: 'Die Sonne pustet Wolken vor sich her', levels: berg },
  { name: 'Abendland', idea: 'Tiefe Sonne, lange Schatten', levels: abend },
  { name: 'Spiegelsee', idea: 'Kristalle werfen das Licht um die Ecke', levels: see },
  { name: 'Hinter dem Mond', idea: 'Mondlöcher führen woandershin', levels: mond },
  { name: 'Wattewolken', idea: 'Flocke macht dir alles nach', levels: watte },
];
/** Key in the save. Levels may change their look, but keep their place. */
export const levelId = (r: LevelRef) => (r.world === OWN ? 'eigen' : r.world < 0 ? `tag-${r.n}` : `${r.world + 1}-${r.n + 1}`);
export const sketchOf = (r: LevelRef): Sketch => (r.world === OWN ? own() : r.world < 0 ? daily(r.n) : WORLDS[r.world].levels[r.n]);
/** Index of the scenery. */
export const lookOf = (r: LevelRef) => (r.world === OWN ? own().look : r.world < 0 ? daily(r.n).look : r.world);
