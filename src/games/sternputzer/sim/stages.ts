import { Rng } from '@kit/math';
import { BOSSES } from './bosses';
import { WORLD_IDS, W, type BossId, type FoeId, type WorldId } from './data';
import { aim, burst, chain, curtain, drip, once, petal, ring, spiral, stare } from './fire';
import { GROUND } from './ground';
import { cross, dive, dock, fall, hook, loop, orbit, snake, sway, swoop, wedge, zig, type PathOf } from './paths';
import type { Script, Section, Stage, Wave } from './world';

export interface StageDef { id: string; world: WorldId; name: string; boss?: BossId; pieces: number; sections: Section[] }

type Extra = Partial<Pick<Wave, 'fire' | 'drop' | 'gold'>>;
/** `at` seconds into the section, `n` foes, one every `gap` seconds. */
const w = (at: number, foe: FoeId, n: number, gap: number, path: PathOf, fire?: Script, o: Extra = {}): Wave => ({ at, foe, n, gap, path, fire, ...o });
const s = (...waves: Wave[]): Section => ({ waves });
const L = -1, R = 1, M = W / 2;
const soap = { drop: 'seife' } as const, heart = { drop: 'herz' } as const, foam = { drop: 'schaum' } as const;

const stage = (world: WorldId, no: number, name: string, ...sections: Section[]): StageDef => ({ id: `${world}-${no}`, world, name, pieces: 3, sections });
const bossStage = (world: WorldId, boss: BossId, ...sections: Section[]): StageDef => ({ id: `${world}-4`, world, name: BOSSES[boss].name, boss, pieces: BOSSES[boss].phases.length, sections: [...sections, { waves: [], boss, gold: true }] });

export const STAGES: StageDef[] = [
  /* ================================================================ Staubgürtel: learn to dodge, chase and graze */
  stage('staub', 1, 'Unterm Sofa',
    s(w(0, 'wollmaus', 4, 0.5, fall(40, 100)), w(3, 'wollmaus', 4, 0.5, fall(172, 112)), w(6, 'wollmaus', 5, 0.35, wedge(M, 26, 14), undefined, soap)),
    s(w(0, 'wollmaus', 6, 0.35, swoop(L, 50, 60), once(70)), w(3.4, 'wollmaus', 6, 0.35, swoop(R, 50, 60), once(70)), w(7, 'kruemel', 1, 0, sway(M, M, 80, 6, 40), aim(3, 1.8, 66, 0.6), { gold: 0 })),
    s(w(0, 'socke', 5, 0.45, snake(60, 26), undefined), w(2.6, 'socke', 5, 0.45, snake(152, 26)), w(6, 'wollmaus', 6, 0.2, dock(30, 182, 70, 3, 24), aim(1, 1.6, 72), soap)),
    s(w(0, 'kruemel', 2, 0.6, dock(56, 156, 74, 6), ring(8, 2.2, 52)), w(3, 'wollmaus', 5, 0.3, cross(L, 130, 90, 80), undefined, { gold: 1 }), w(6.5, 'wollmaus', 5, 0.3, cross(R, 130, 90, 80))),
    s(w(0, 'wollmaus', 6, 0.4, zig(24, 100, 70), once(72)), w(2.5, 'wollmaus', 6, 0.4, zig(188, 112, 70), once(72)), w(6, 'socke', 6, 0.35, loop(R, 120), undefined, soap), w(9, 'kruemel', 2, 0.4, sway(66, 146, 66, 5, 24), aim(2, 1.6, 70, 0.4))),
    s(w(0, 'wollmaus', 6, 0.3, hook(L, 60, 150)), w(1.6, 'wollmaus', 6, 0.3, hook(R, 60, 150)), w(5, 'wollmausXL', 1, 0, sway(M, M, 78, 20, 40), petal(8, 1.7, 58), { gold: 2, drop: 'herz' }))),
  stage('staub', 2, 'Sockenschwarm',
    s(w(0, 'socke', 6, 0.35, snake(M, 60, 80), undefined, soap), w(4, 'socke', 4, 0.4, zig(30, 90, 62), once(74)), w(4.2, 'socke', 4, 0.4, zig(182, 122, 62), once(74))),
    s(w(0, 'wollmaus', 8, 0.25, orbit(M, 100, 48, 6), aim(1, 2.4, 70)), w(5, 'socke', 5, 0.4, loop(L, 130), undefined, { gold: 0 })),
    s(w(0, 'kruemel', 3, 0.4, dock(40, 172, 64, 6, -14), burst(8, 1, 2.8, 62)), w(4, 'socke', 6, 0.3, swoop(R, 90, 70), drip(0.7, 50), soap)),
    s(w(0, 'socke', 5, 0.3, hook(L, 40, 120)), w(1.5, 'socke', 5, 0.3, hook(R, 40, 120)), w(4, 'wollmaus', 7, 0.18, dive(28, 184, 60), undefined, { gold: 1 }), w(7.5, 'wollmaus', 7, 0.18, dive(184, 28, 60))),
    s(w(0, 'socke', 4, 0.3, dock(40, 172, 60, 5, 20), aim(2, 1.7, 74, 0.4)), w(3, 'wollmaus', 8, 0.25, swoop(L, 130, 50, 105)), w(5, 'wollmaus', 8, 0.25, swoop(R, 130, 50, 105), once(72), soap), w(9, 'kruemel', 2, 0.5, orbit(M, 80, 40, 6, 0.9), ring(9, 1.8, 54))),
    s(w(0, 'kruemel', 1, 0, sway(M, M, 70, 9, 60), ring(12, 1.7, 56), foam), w(1.5, 'socke', 6, 0.5, snake(34, 14, 75), once()), w(3, 'socke', 6, 0.5, snake(178, 14, 75), once()), w(8, 'socke', 8, 0.25, loop(R, 150, 44, 120), undefined, { gold: 2 }))),
  stage('staub', 3, 'Der große Kehraus',
    s(w(0, 'wollmaus', 7, 0.15, wedge(M, 24, 16, 82), once(80)), w(3, 'kruemel', 2, 0.3, dock(48, 164, 60, 5), aim(3, 1.6, 74), soap)),
    s(w(0, 'socke', 7, 0.3, swoop(L, 40, 110, 110), drip(0.6)), w(2.4, 'socke', 7, 0.3, swoop(R, 40, 110, 110), drip(0.6)), w(6.5, 'wollmaus', 6, 0.2, orbit(M, 90, 40, 5, -1.6), aim(1, 2, 80), { gold: 0 })),
    s(w(0, 'kruemel', 4, 0.5, orbit(M, 96, 58, 9, 0.7), ring(8, 2.4, 52), soap), w(4, 'wollmaus', 10, 0.3, cross(L, 60, 170, 90), once(70))),
    s(w(0, 'wollmausXL', 1, 0, dock(M, M, 74, 14), spiral(3, 0.15, 0.24, 60, 16, 1), foam), w(4, 'wollmaus', 5, 0.3, fall(20, 60, 85)), w(6, 'wollmaus', 5, 0.3, fall(192, 152, 85), undefined, { gold: 1 })),
    s(w(0, 'socke', 6, 0.3, zig(24, 188, 74, 1.1), once(80), soap), w(3, 'kruemel', 3, 0.3, sway(46, 166, 58, 6, 18), petal(6, 1.9, 58)), w(7, 'wollmaus', 12, 0.18, orbit(M, 110, 70, 5, 1.3), drip(1.4, 56))),
    s(w(0, 'socke', 4, 0.3, dive(36, 90, 56)), w(1, 'socke', 4, 0.3, dive(176, 122, 56)), w(4, 'wollmausXL', 2, 0.8, sway(60, 152, 72, 18, 20, 0.7), petal(7, 2, 60), { gold: 2, drop: 'herz' }), w(8, 'wollmaus', 8, 0.35, snake(M, 80, 70, 0.8), once()))),
  bossStage('staub', 'mama',
    s(w(0, 'wollmaus', 6, 0.25, swoop(L, 60, 70), once()), w(2.2, 'wollmaus', 6, 0.25, swoop(R, 60, 70), once(), soap)),
    s(w(0, 'wollmaus', 10, 0.2, orbit(M, 96, 56, 5, 1), aim(1, 2.2, 76), soap))),

  /* ================================================================ Milchstraße: big bullets that burst, sticky armour */
  stage('milch', 1, 'Verschüttet',
    s(w(0, 'milch', 6, 0.3, fall(30, 110, 80), drip(0.7, 60)), w(2.6, 'milch', 6, 0.3, fall(182, 102, 80), drip(0.7, 60), soap)),
    s(w(0, 'keks', 1, 0, sway(M, M, 72, 7, 50), spiral(2, 0.13, 0.3, 64, 14, 1)), w(4, 'milch', 8, 0.25, swoop(L, 100, 60, 105), undefined, { gold: 0 })),
    s(w(0, 'milch', 5, 0.15, dock(36, 176, 54, 5, 30), aim(1, 1.4, 84)), w(4, 'keks', 2, 0.6, zig(40, 172, 44, 1.4), ring(10, 1.8, 58), soap)),
    s(w(0, 'baerchen', 2, 0.5, dock(60, 152, 70, 8), burst(9, 1, 2.4, 70)), w(3, 'milch', 6, 0.3, hook(L, 30, 170, 105)), w(5, 'milch', 6, 0.3, hook(R, 30, 170, 105), undefined, { gold: 1 })),
    s(w(0, 'milch', 10, 0.2, zig(20, 192, 76, 1), once(84), soap), w(3, 'keks', 2, 0.3, dock(60, 152, 62, 6), ring(11, 1.5, 62)), w(7, 'milch', 8, 0.22, loop(R, 140, 40, 115), drip(0.8, 62))),
    s(w(0, 'keks', 3, 0.5, orbit(M, 92, 50, 9, 0.9), petal(8, 2, 56), foam), w(5, 'milch', 8, 0.2, dive(26, 186, 44), undefined, { gold: 2 }))),
  stage('milch', 2, 'Keksregen',
    s(w(0, 'keks', 4, 0.8, fall(34, 178, 48), ring(8, 1.7, 60), soap), w(4.5, 'milch', 7, 0.25, wedge(M, 26, 12, 90), once(86))),
    s(w(0, 'keks', 2, 0.1, dock(50, 162, 60, 8), spiral(2, 0.14, -0.26, 60, 18, 0.9)), w(3, 'milch', 10, 0.25, snake(M, 70, 85, 1.2), undefined, { gold: 0 })),
    s(w(0, 'baerchen', 1, 0, sway(M, M, 66, 10, 54), curtain(11, 1.9, 60), soap), w(2, 'milch', 4, 0.5, fall(18, 18, 74), aim(1, 1.6, 80)), w(3, 'milch', 4, 0.5, fall(194, 194, 74), aim(1, 1.6, 80))),
    s(w(0, 'keks', 5, 0.35, loop(L, 120, 40, 90), drip(0.45, 62)), w(3.5, 'keks', 5, 0.35, loop(R, 120, 40, 90), drip(0.45, 62), { gold: 1 })),
    s(w(0, 'baerchen', 2, 0.3, dock(44, 168, 58, 7), aim(4, 1.5, 78, 0.8), foam), w(3, 'keks', 4, 0.4, swoop(L, 90, 60, 80), ring(7, 1.3, 60)), w(7, 'milch', 9, 0.15, dive(24, 188, 40, 0.8))),
    s(w(0, 'baerchenXL', 1, 0, dock(M, M, 76, 20), burst(14, 1.1, 1.5, 76), { gold: 2, drop: 'herz' }), w(5, 'milch', 6, 0.3, cross(L, 150, 110, 95)), w(8, 'milch', 6, 0.3, cross(R, 150, 110, 95)))),
  stage('milch', 3, 'Bärchenbande',
    s(w(0, 'baerchen', 3, 0.3, dock(38, 174, 64, 7, -18), aim(5, 2, 70, 0.9), soap), w(3.5, 'milch', 8, 0.22, swoop(R, 110, 80, 115), once(80))),
    s(w(0, 'milch', 12, 0.18, orbit(M, 104, 66, 7, 0.9), drip(1.3, 58)), w(2, 'baerchen', 1, 0, dock(M, M, 104, 7), ring(12, 1.6, 54), { gold: 0 })),
    s(w(0, 'keks', 3, 0.6, zig(30, 182, 50, 1.2), petal(9, 1.7, 62), soap), w(4, 'baerchen', 2, 0.4, sway(60, 152, 62, 7, 24), chain(5, 1.5, 108))),
    s(w(0, 'baerchenXL', 1, 0, sway(M, M, 72, 18, 44, 0.8), spiral(4, 0.17, 0.2, 62, 20, 0.8), foam), w(4, 'milch', 6, 0.4, fall(16, 70, 90), undefined, { gold: 1 }), w(7, 'milch', 6, 0.4, fall(196, 142, 90))),
    s(w(0, 'milch', 8, 0.2, hook(L, 28, 180, 115), once(86)), w(2, 'milch', 8, 0.2, hook(R, 28, 180, 115), once(86), soap), w(5, 'keks', 3, 0.3, dock(44, 168, 66, 7, -20), spiral(2, 0.15, 0.28, 64, 14, 0.9))),
    s(w(0, 'keks', 4, 0.2, dive(40, 172, 60, 2), ring(8, 1.4, 58)), w(4, 'baerchen', 4, 0.4, orbit(M, 92, 54, 11, 0.6), burst(8, 1, 3, 64), { gold: 2, drop: 'herz' }))),
  bossStage('milch', 'wal',
    s(w(0, 'keks', 2, 0.2, dock(54, 158, 62, 5), ring(12, 1.7, 60), soap), w(2.5, 'milch', 8, 0.25, snake(M, 76, 88), once())),
    s(w(0, 'milch', 7, 0.2, dive(30, 182, 58), undefined, soap), w(3, 'milch', 7, 0.2, dive(182, 30, 58), undefined, heart))),

  /* ================================================================ Rostringe: fast needles, tanks that hold the middle */
  stage('rost', 1, 'Altmetall',
    s(w(0, 'schraube', 6, 0.25, cross(L, 60, 130, 130), once(96)), w(2, 'schraube', 6, 0.25, cross(R, 60, 130, 130), once(96), soap)),
    s(w(0, 'dose', 1, 0, dock(M, M, 72, 8), chain(6, 1.1, 116)), w(2.5, 'schraube', 5, 0.3, fall(24, 70, 120)), w(4, 'schraube', 5, 0.3, fall(188, 142, 120), undefined, { gold: 0 })),
    s(w(0, 'dose', 2, 0.4, sway(56, 156, 62, 8, 20), aim(4, 1.5, 88, 0.7), soap), w(4, 'schraube', 8, 0.18, dive(24, 188, 50, 0.8, 240))),
    s(w(0, 'satellit', 1, 0, sway(M, M, 78, 12, 36, 0.6), spiral(3, 0.12, 0.31, 70, 18, 0.9), { gold: 1, drop: 'schaum' }), w(5, 'schraube', 6, 0.22, hook(L, 26, 190, 130))),
    s(w(0, 'dose', 3, 0.4, zig(30, 182, 42, 1.6), aim(3, 1.4, 90, 0.5), soap), w(4, 'schraube', 12, 0.15, orbit(M, 104, 70, 4, 2), once(98)), w(8, 'satellit', 1, 0, dock(M, M, 74, 8), ring(14, 1.2, 64))),
    s(w(0, 'schraube', 10, 0.16, loop(L, 150, 46, 150), once(90)), w(3, 'dose', 3, 0.3, dock(40, 172, 58, 8, 22), burst(8, 0.9, 2.2, 80), { gold: 2 }))),
  stage('rost', 2, 'Umlaufbahn',
    s(w(0, 'schraube', 8, 0.2, orbit(M, 100, 60, 5, 2), aim(1, 1.8, 96), soap), w(4, 'schraube', 5, 0.15, wedge(M, 30, 20, 140))),
    s(w(0, 'satellit', 2, 1.5, cross(L, 60, 100, 26), ring(12, 1.6, 62), soap), w(3, 'schraube', 7, 0.3, zig(26, 186, 80, 0.7), undefined, { gold: 0 })),
    s(w(0, 'dose', 4, 0.3, orbit(M, 96, 52, 10, 0.8), chain(3, 1.6, 104)), w(5, 'schraube', 8, 0.25, swoop(L, 140, 60, 140), once(100))),
    s(w(0, 'satellit', 1, 0, dock(M, M, 66, 13), curtain(13, 1.5, 70), foam), w(3, 'schraube', 5, 0.4, fall(20, 20, 110), aim(1, 1.2, 96)), w(4, 'schraube', 5, 0.4, fall(192, 192, 110), aim(1, 1.2, 96), { gold: 1 })),
    s(w(0, 'dose', 2, 0.2, dock(34, 178, 64, 8), chain(5, 1.2, 114)), w(2, 'schraube', 6, 0.3, dive(70, 142, 50, 0.6, 250), undefined, soap), w(6, 'schraube', 12, 0.18, snake(M, 78, 120, 1.3), once(98))),
    s(w(0, 'doseXL', 1, 0, sway(M, M, 78, 22, 40, 0.7), stare(12, 2.5), { gold: 2, drop: 'herz' }), w(6, 'schraube', 8, 0.25, cross(R, 40, 170, 120)))),
  stage('rost', 3, 'Schrottpresse',
    s(w(0, 'dose', 2, 0.2, dock(40, 172, 60, 6), spiral(2, 0.13, 0.27, 68, 16, 0.8), soap), w(3, 'schraube', 8, 0.2, snake(M, 50, 130, 1.4), once(100))),
    s(w(0, 'schraube', 6, 0.12, dive(26, 96, 60, 0.6, 250)), w(1.4, 'schraube', 6, 0.12, dive(186, 116, 60, 0.6, 250)), w(3.6, 'satellit', 1, 0, dock(M, M, 80, 9), petal(12, 1.3, 70), { gold: 0 })),
    s(w(0, 'dose', 5, 0.5, fall(36, 176, 44), aim(3, 1.5, 92), soap), w(5, 'schraube', 10, 0.2, loop(R, 160, 50, 155), undefined, { gold: 1 })),
    s(w(0, 'satellit', 2, 0.5, sway(56, 156, 64, 12, 26, 0.8), stare(8, 2.7), foam), w(5, 'schraube', 8, 0.2, hook(L, 30, 200, 135)), w(7, 'schraube', 8, 0.2, hook(R, 30, 200, 135))),
    s(w(0, 'dose', 6, 0.25, orbit(M, 100, 62, 10, 0.9), ring(7, 2, 64), soap), w(4, 'satellit', 1, 0, dock(M, M, 100, 9), aim(7, 1.3, 86, 1.3)), w(8, 'schraube', 8, 0.18, cross(L, 60, 180, 140), once(100))),
    s(w(0, 'doseXL', 1, 0, dock(M, M, 72, 24), spiral(4, 0.13, 0.19, 74, 24, 0.7), { drop: 'herz', gold: 2 }), w(4, 'dose', 2, 0.3, dock(30, 182, 110, 9), chain(4, 1.8, 110)))),
  bossStage('rost', 'krabbe',
    s(w(0, 'schraube', 10, 0.15, wedge(M, 18, 12, 130), once(100), soap), w(2.5, 'dose', 2, 0.2, dock(48, 164, 62, 6), aim(5, 1.4, 90, 0.9))),
    s(w(0, 'satellit', 1, 0, dock(M, M, 74, 9), ring(16, 1.2, 66), soap), w(2, 'schraube', 8, 0.3, orbit(M, 74, 60, 6, 1.7), undefined, heart))),

  /* ================================================================ Tintennebel: curves */
  stage('tinte', 1, 'Erster Klecks',
    s(w(0, 'flieger', 5, 0.35, swoop(L, 40, 130, 130), once(96)), w(2, 'flieger', 5, 0.35, swoop(R, 40, 130, 130), once(96), soap)),
    s(w(0, 'klecks', 5, 0.25, dock(34, 178, 58, 6, 22), petal(6, 2.2, 58)), w(4, 'flieger', 7, 0.2, dive(30, 182, 48, 0.6, 230), undefined, { gold: 0 })),
    s(w(0, 'qualle', 1, 0, sway(M, M, 74, 10, 48, 0.7), spiral(3, 0.14, 0.23, 60, 20, 0.8, { turn: 0.35, turnFor: 2 }), soap), w(4, 'klecks', 6, 0.35, snake(M, 84, 66), once())),
    s(w(0, 'klecks', 8, 0.2, orbit(M, 100, 56, 8, -1.1), drip(0.9, 60)), w(4, 'flieger', 6, 0.25, cross(L, 170, 60, 150)), w(6, 'flieger', 6, 0.25, cross(R, 170, 60, 150), undefined, { gold: 1 })),
    s(w(0, 'flieger', 8, 0.25, loop(L, 150, 48, 150), drip(0.6, 66)), w(3, 'klecks', 4, 0.3, sway(40, 172, 62, 7, 20), petal(7, 1.8, 60), soap), w(7, 'flieger', 8, 0.2, loop(R, 150, 48, 150), once(98))),
    s(w(0, 'qualle', 2, 0.6, dock(56, 156, 66, 12), petal(10, 1.6, 62), foam), w(5, 'klecks', 6, 0.3, zig(26, 186, 64), aim(2, 1.6, 84), { gold: 2 }))),
  stage('tinte', 2, 'Papierkrieg',
    s(w(0, 'flieger', 9, 0.12, wedge(M, 22, 14, 125), once(104)), w(3, 'flieger', 6, 0.3, loop(L, 140, 44, 150), aim(1, 0.9, 92), soap)),
    s(w(0, 'klecks', 3, 0.3, sway(44, 168, 60, 8, 20), burst(9, 0.9, 2, 78)), w(3, 'flieger', 8, 0.25, hook(R, 30, 180, 140), undefined, { gold: 0 })),
    s(w(0, 'flieger', 12, 0.25, zig(20, 192, 90, 0.9), drip(0.6, 66), soap), w(4, 'qualle', 1, 0, dock(M, M, 70, 8), curtain(13, 1.5, 66))),
    s(w(0, 'qualle', 2, 0.3, orbit(M, 90, 50, 11, 0.9), stare(7, 2.6), foam), w(4, 'flieger', 6, 0.2, dive(24, 94, 50, 0.6, 250)), w(6, 'flieger', 6, 0.2, dive(188, 118, 50, 0.6, 250), undefined, { gold: 1 })),
    s(w(0, 'klecks', 8, 0.3, snake(M, 80, 70), petal(5, 1.8, 60), soap), w(5, 'flieger', 10, 0.14, wedge(M, 20, 12, 135), once(106)), w(7, 'klecks', 2, 0.2, dock(50, 162, 66, 7), spiral(3, 0.14, 0.25, 66, 16, 0.9))),
    s(w(0, 'klecksXL', 1, 0, sway(M, M, 78, 22, 42, 0.7), petal(16, 1.25, 66, 0.9, 5), { gold: 2, drop: 'herz' }), w(6, 'flieger', 8, 0.25, swoop(L, 150, 50, 150)))),
  stage('tinte', 3, 'Tiefseetinte',
    s(w(0, 'qualle', 2, 0.4, sway(60, 152, 64, 7, 28), aim(5, 1.4, 84, 1), soap), w(3, 'klecks', 7, 0.25, cross(L, 120, 60, 85), once())),
    s(w(0, 'klecks', 10, 0.2, orbit(M, 106, 70, 8, 0.8), petal(4, 2.4, 56), soap), w(3, 'klecks', 5, 0.2, orbit(M, 106, 34, 6, -1.4), undefined, { gold: 0 })),
    s(w(0, 'flieger', 8, 0.2, snake(50, 30, 125, 1.6), once(104)), w(1, 'flieger', 8, 0.2, snake(162, 30, 125, 1.6), once(104)), w(4, 'qualle', 1, 0, dock(M, M, 78, 9), spiral(5, 0.2, 0.17, 66, 26, 0.6), { gold: 1 })),
    s(w(0, 'qualle', 3, 0.5, dock(40, 172, 60, 12, 24), ring(11, 2, 58, 0.9, { turn: 0.4, turnFor: 2 }), foam), w(6, 'klecks', 7, 0.18, dive(28, 184, 90, 0.8))),
    s(w(0, 'flieger', 9, 0.16, hook(L, 26, 200, 145), once(100)), w(2, 'flieger', 9, 0.16, hook(R, 26, 200, 145), once(100), soap), w(5, 'qualle', 2, 0.2, dock(56, 156, 70, 9), petal(9, 1.3, 66)), w(8, 'klecks', 5, 0.2, dock(30, 182, 44, 7), drip(0.9, 70))),
    s(w(0, 'klecksXL', 2, 1, sway(60, 152, 74, 26, 22, 0.6), spiral(3, 0.17, 0.25, 64, 18, 1.2, { c: 5 }), { gold: 2, drop: 'herz' }), w(9, 'flieger', 8, 0.25, loop(R, 160, 40, 150)))),
  bossStage('tinte', 'tinto',
    s(w(0, 'klecks', 7, 0.18, dock(28, 184, 56, 5, 26), aim(2, 1.4, 88, 0.3), soap), w(3, 'flieger', 8, 0.2, swoop(L, 60, 120, 150))),
    s(w(0, 'qualle', 2, 0.3, dock(60, 152, 68, 9), petal(11, 1.4, 64), soap), w(3, 'flieger', 8, 0.2, swoop(R, 60, 120, 150), once(100), heart))),

  /* ================================================================ Kalkkomet: walls, gaps, things that hang and fall */
  stage('kalk', 1, 'Erster Frost',
    s(w(0, 'flocke', 6, 0.35, sway(30, 182, 60, 4, 16), ring(6, 2, 56)), w(3, 'zapfen', 7, 0.16, dive(24, 188, 34, 0.8, 260), undefined, soap)),
    s(w(0, 'flocke', 8, 0.3, snake(M, 74, 60), petal(5, 2, 58)), w(4, 'zapfen', 6, 0.14, dive(30, 100, 34, 0.7, 270)), w(5.4, 'zapfen', 6, 0.14, dive(182, 112, 34, 0.7, 270), undefined, { gold: 0 })),
    s(w(0, 'eule', 1, 0, sway(M, M, 72, 10, 56, 0.8), chain(7, 0.9, 122), soap), w(3, 'flocke', 6, 0.4, fall(24, 188, 56), once())),
    s(w(0, 'eule', 2, 0.4, dock(52, 160, 62, 10), aim(6, 1.6, 80, 1.3), foam), w(4, 'zapfen', 9, 0.12, dive(20, 192, 40, 1, 260), undefined, { gold: 1 })),
    s(w(0, 'zapfen', 5, 0.3, fall(24, 188, 100), once(90)), w(2, 'flocke', 6, 0.25, dock(28, 184, 58, 6, 24), petal(6, 1.8, 60), soap), w(6, 'flocke', 8, 0.25, swoop(R, 100, 70, 105), drip(0.7, 64)), w(9, 'zapfen', 7, 0.12, dive(188, 24, 34, 0.6, 270))),
    s(w(0, 'flocke', 10, 0.2, orbit(M, 100, 64, 9, 0.9), ring(5, 2.4, 60)), w(5, 'eule', 1, 0, dock(M, M, 100, 9), spiral(4, 0.15, 0.21, 68, 22, 0.8), { gold: 2 }))),
  stage('kalk', 2, 'Eiszapfenallee',
    s(w(0, 'zapfen', 8, 0.1, dive(20, 90, 30, 0.7, 280)), w(1.5, 'zapfen', 8, 0.1, dive(192, 122, 30, 0.7, 280)), w(4, 'flocke', 5, 0.2, dock(36, 176, 58, 5, 20), petal(7, 1.7, 62), soap)),
    s(w(0, 'eule', 1, 0, dock(M, M, 66, 11), curtain(14, 1.35, 72), soap), w(3, 'zapfen', 6, 0.5, dive(40, 172, 32, 0.6, 270), undefined, { gold: 0 })),
    s(w(0, 'flocke', 7, 0.25, loop(L, 130, 44, 100), drip(0.6, 60)), w(3, 'flocke', 7, 0.25, loop(R, 130, 44, 100), drip(0.6, 60)), w(6, 'eule', 1, 0, sway(M, M, 60, 7, 40), burst(12, 1, 1.5, 84), { gold: 1 })),
    s(w(0, 'eule', 3, 0.5, orbit(M, 92, 52, 12, 0.7), aim(3, 1.5, 92, 0.5), foam), w(5, 'zapfen', 10, 0.12, dive(192, 20, 36, 0.8, 270))),
    s(w(0, 'flocke', 8, 0.25, zig(20, 192, 66, 1.2), ring(5, 1.7, 60), soap), w(4, 'eule', 2, 0.2, sway(56, 156, 64, 8, 28), aim(5, 1.4, 86, 1)), w(8, 'zapfen', 8, 0.12, dive(26, 186, 34, 0.6, 280))),
    s(w(0, 'euleXL', 1, 0, sway(M, M, 76, 24, 46, 0.6), stare(14, 2.4), { gold: 2, drop: 'herz' }), w(6, 'flocke', 6, 0.4, fall(20, 60, 60), once()), w(8, 'flocke', 6, 0.4, fall(192, 152, 60), once()))),
  stage('kalk', 3, 'Lawine',
    s(w(0, 'flocke', 9, 0.14, wedge(M, 22, 16, 80), ring(5, 1.7, 64), soap), w(4, 'zapfen', 10, 0.1, dive(18, 194, 32, 0.6, 290))),
    s(w(0, 'eule', 2, 0.3, sway(58, 154, 66, 10, 30), spiral(2, 0.12, 0.29, 72, 20, 0.7), soap), w(4, 'flocke', 8, 0.25, cross(L, 150, 90, 90), once(), { gold: 0 })),
    s(w(0, 'flocke', 12, 0.2, orbit(M, 110, 74, 9, -0.7), petal(4, 2, 58)), w(2, 'eule', 1, 0, dock(M, M, 108, 10), ring(18, 1.1, 64), { gold: 1 })),
    s(w(0, 'eule', 2, 0.2, dock(36, 176, 60, 12), curtain(9, 1.8, 66), foam), w(3, 'zapfen', 6, 0.3, dive(70, 142, 32, 0.6, 270)), w(6, 'zapfen', 6, 0.3, dive(142, 70, 32, 0.6, 270))),
    s(w(0, 'zapfen', 7, 0.1, dive(20, 90, 32, 0.5, 290)), w(1.6, 'zapfen', 7, 0.1, dive(192, 122, 32, 0.5, 290), undefined, soap), w(4, 'flocke', 7, 0.2, dock(26, 186, 60, 8, 28), stare(4, 2.4)), w(8, 'eule', 1, 0, dock(M, M, 86, 8), ring(17, 1, 68))),
    s(w(0, 'euleXL', 1, 0, dock(M, M, 74, 28), petal(18, 1, 70, 0.9, 4), { gold: 2, drop: 'herz' }), w(5, 'eule', 2, 0.2, dock(32, 180, 104, 9), chain(5, 1.5, 116)))),
  bossStage('kalk', 'yeti',
    s(w(0, 'zapfen', 9, 0.12, dive(22, 190, 34, 0.7, 280), undefined, soap), w(2.5, 'eule', 2, 0.2, dock(54, 158, 64, 7), aim(5, 1.3, 88, 0.9))),
    s(w(0, 'flocke', 12, 0.15, orbit(M, 100, 60, 7, 1.1), ring(5, 2, 62), soap), w(4, 'zapfen', 8, 0.12, dive(190, 22, 34, 0.7, 280), undefined, heart))),

  /* ================================================================ Das schwarze Loch: everything together */
  stage('loch', 1, 'Sockenfriedhof',
    s(w(0, 'socke', 10, 0.2, swoop(L, 40, 140, 140), once(100)), w(2, 'motte', 6, 0.25, sway(30, 182, 58, 5, 22, 1.6), aim(3, 1.6, 86, 0.6), soap)),
    s(w(0, 'schatten', 4, 0.3, dock(38, 174, 62, 7, 20), stare(5, 2.4), soap), w(4, 'motte', 8, 0.2, snake(M, 84, 90, 1.2), drip(0.8, 66), { gold: 0 })),
    s(w(0, 'loechlein', 1, 0, dock(M, M, 80, 12), spiral(4, 0.12, 0.33, 70, 26, 0.7, { c: 5 }), foam), w(4, 'motte', 7, 0.2, hook(L, 26, 190, 130)), w(6, 'motte', 7, 0.2, hook(R, 26, 190, 130), undefined, { gold: 1 })),
    s(w(0, 'motte', 12, 0.15, orbit(M, 104, 64, 8, 1.3), aim(1, 1.9, 90)), w(3, 'schatten', 2, 0.2, dock(76, 136, 104, 7), petal(9, 1.5, 66), soap)),
    s(w(0, 'socke', 9, 0.2, zig(20, 100, 96, 0.8), once(92)), w(1, 'socke', 9, 0.2, zig(192, 112, 96, 0.8), once(92), soap), w(5, 'schatten', 3, 0.3, sway(48, 164, 62, 9, 22), spiral(2, 0.13, 0.3, 70, 18, 0.8)), w(9, 'motte', 8, 0.18, loop(L, 160, 50, 150), drip(0.6, 70))),
    s(w(0, 'schatten', 6, 0.2, dive(30, 182, 60, 2.4, 230), ring(9, 1.3, 62)), w(5, 'loechlein', 2, 0.4, sway(60, 152, 68, 13, 26, 0.7), burst(13, 1, 1.7, 80), { gold: 2, drop: 'herz' }))),
  stage('loch', 2, 'Kellertreppe',
    s(w(0, 'motte', 9, 0.12, wedge(M, 22, 15, 110), once(104)), w(3, 'schatten', 3, 0.3, sway(44, 168, 62, 7, 24), chain(5, 1.3, 118), soap)),
    s(w(0, 'loechlein', 1, 0, sway(M, M, 70, 12, 50, 0.7), curtain(15, 1.2, 74), soap), w(3, 'motte', 6, 0.4, fall(18, 40, 90), aim(1, 1.3, 90)), w(4, 'motte', 6, 0.4, fall(194, 172, 90), aim(1, 1.3, 90), { gold: 0 })),
    s(w(0, 'schatten', 6, 0.25, orbit(M, 98, 58, 11, 0.8), petal(6, 1.7, 64), foam), w(5, 'zapfen', 10, 0.1, dive(18, 194, 32, 0.6, 290), undefined, { gold: 1 })),
    s(w(0, 'satellit', 1, 0, dock(40, 40, 70, 12), spiral(3, 0.13, 0.3, 72, 20, 0.7)), w(0.3, 'eule', 1, 0, dock(172, 172, 70, 12), aim(7, 1.3, 86, 1.4), soap), w(5, 'flieger', 9, 0.2, loop(L, 160, 50, 160))),
    s(w(0, 'schatten', 4, 0.3, zig(28, 184, 46, 1.5), ring(9, 1.4, 64), soap), w(4, 'motte', 12, 0.16, orbit(M, 108, 72, 6, 1.5), once(96)), w(8, 'loechlein', 1, 0, dock(M, M, 76, 10), petal(16, 1.1, 68, 0.9, 5))),
    s(w(0, 'schattenXL', 1, 0, sway(M, M, 78, 26, 44, 0.6), stare(16, 2.2), { gold: 2, drop: 'herz' }), w(6, 'motte', 10, 0.25, cross(R, 60, 180, 110), once()))),
  stage('loch', 3, 'Kein Licht mehr',
    s(w(0, 'schatten', 5, 0.2, dock(32, 180, 58, 8, 26), aim(4, 1.3, 90, 0.8), soap), w(4, 'motte', 10, 0.16, swoop(R, 80, 110, 150), once(104))),
    s(w(0, 'loechlein', 2, 0.3, orbit(M, 92, 54, 13, 0.8), ring(15, 1.3, 66), soap), w(5, 'schraube', 10, 0.18, loop(L, 140, 50, 125), undefined, { gold: 0 })),
    s(w(0, 'qualle', 2, 0.2, dock(50, 162, 62, 12), petal(13, 1.2, 68), foam), w(3, 'motte', 12, 0.25, zig(18, 194, 80, 0.9), drip(0.7, 68), { gold: 1 })),
    s(w(0, 'schattenXL', 1, 0, dock(M, M, 74, 24), spiral(6, 0.16, 0.14, 76, 40, 0.8), heart), w(4, 'schatten', 4, 0.3, dive(28, 80, 100, 1.6, 230), ring(7, 1.2, 60)), w(6, 'schatten', 4, 0.3, dive(184, 132, 100, 1.6, 230), ring(7, 1.2, 60))),
    s(w(0, 'dose', 2, 0.2, dock(34, 178, 60, 9), aim(5, 1.2, 92, 0.9)), w(1, 'klecks', 6, 0.2, orbit(M, 96, 44, 8, -1.2), petal(5, 1.8, 62), soap), w(6, 'eule', 2, 0.2, dock(66, 146, 62, 9), curtain(13, 1.7, 72)), w(9, 'motte', 9, 0.18, hook(R, 26, 210, 140), once(100))),
    s(w(0, 'schattenXL', 2, 0.6, sway(58, 154, 76, 30, 22, 0.6), petal(12, 1.4, 68, 0.9, 5), { gold: 2, drop: 'schaum' }), w(8, 'loechlein', 1, 0, dock(M, M, 60, 14), burst(16, 1, 1.4, 86)))),
  bossStage('loch', 'schmuddel',
    s(w(0, 'schatten', 6, 0.18, dock(30, 182, 56, 7, 28), stare(5, 2.2), soap), w(3, 'motte', 9, 0.18, swoop(L, 90, 90, 150), once(104))),
    s(w(0, 'loechlein', 1, 0, dock(M, M, 82, 12), spiral(5, 0.14, 0.27, 72, 30, 0.6), soap), w(3, 'motte', 10, 0.2, orbit(M, 82, 66, 8, 1.4), once(), heart))),
];

for (const x of STAGES) for (const [n, props] of Object.entries(GROUND[x.id] ?? {})) x.sections[Number(n)].props = props;

export const stageOf = (id: string) => STAGES.find((x) => x.id === id)!;
export const PIECES = STAGES.reduce((n, x) => n + x.pieces, 0);
const plain = (sec: Section): Section => ({ ...sec, gold: false, waves: sec.waves.map((x) => ({ ...x, gold: undefined })) });

/** Seed of a calendar day in local time. */
export const daySeed = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();

/** The flight of the day: hand-made sections in a new order, easy to hard, and a boss at the end. */
export function daily(seed: number): Stage {
  const rng = new Rng(seed), theme = rng.pick(WORLD_IDS), picks = [0, 1, 1, 2, 3, 3].map((k) => { const pool = STAGES.filter((x) => !x.boss && x.world === WORLD_IDS[Math.min(5, k + rng.int(0, 1))]); return plain(rng.pick(rng.pick(pool).sections)); });
  return { theme, sections: [...picks, { waves: [], boss: rng.pick(['mama', 'wal', 'krabbe', 'tinto', 'yeti'] as const) }] };
}
/** All bosses in a row. */
export const parade = (): Stage => ({ theme: 'loch', sections: WORLD_IDS.flatMap((id): Section[] => [{ waves: [w(0, 'wollmaus', 5, 0.2, wedge(M, 26, 14, 95), undefined, id === 'staub' ? soap : id === 'rost' || id === 'kalk' ? heart : soap)] }, { waves: [], boss: STAGES.find((x) => x.world === id && x.boss)!.boss }]) });
/** Goes on for ever and gets denser. Every seventh section is a boss. */
export function endless(seed: number): Stage {
  const make = (n: number): Section => {
    const rng = new Rng(seed + n * 7919);
    const lap = Math.floor(n / 7);
    if (n % 7 === 6) return { waves: [], boss: (['mama', 'wal', 'krabbe', 'tinto', 'yeti', 'schmuddel'] as const)[lap % 6] };
    // Now and then somebody from the next sky drops in.
    const world = WORLD_IDS[(lap + (n % 7 > 2 && rng.next() < 0.4 ? 1 : 0)) % 6], sec = plain(rng.pick(rng.pick(STAGES.filter((x) => !x.boss && x.world === world)).sections));
    return sec;
  };
  // Restored flights need the sections before them to count.
  return { theme: 'staub', themeAt: (n) => WORLD_IDS[Math.floor(n / 7) % 6], sections: [make(0)], more: make };
}
