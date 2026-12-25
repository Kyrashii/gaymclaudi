import { expect, test } from 'vitest';
import { world } from '../data/rooms';
import { fight } from '../tools/bot';
import { STILL, newHero } from './hero';
import type { BossKind, Skill } from './room';
import { fresh } from './state';
import { World } from './world';

// Every boss with the hearts, peppers and skills that somebody has who goes straight there.
const ALL: Skill[] = ['hook', 'wall', 'quak', 'flat', 'stone', 'bubble', 'glow'];
const STAGES: [BossKind, string, hearts: number, pepper: number, skills: number][] = [['maulwurf', 'w9', 4, 0, 1], ['krabbe', 'k8', 5, 0, 3], ['quietsch', 'b8', 5, 0, 4], ['schnecke', 'p8', 6, 1, 5], ['laterne', 't6', 6, 1, 6], ['storch', 'h7', 7, 1, 7]];
const enter = (room: string, hearts: number, pepper: number, skills: number, seed: number) => {
  const w = new World({ ...fresh(), hearts, hp: hearts, pepper, skills: ALL.slice(0, skills), seen: [1] }, seed), r = world(false).rooms.get(room)!;
  w.enter(r, newHero(r.boss!.x - 110, 192)); return w;
};
test.each(STAGES)('%s can be beaten, but not by standing around', (_, room, hearts, pepper, skills) => {
  const fights = [3, 11, 29].map((seed) => fight(enter(room, hearts, pepper, skills, seed), { ahead: 60, every: 6 }));
  expect(fights.filter((f) => f.won).length, JSON.stringify(fights)).toBeGreaterThanOrEqual(2);
  const lazy = enter(room, hearts, pepper, skills, 5); for (let i = 0; i < 60 * 120 && !lazy.dead; i++) lazy.step(1 / 60, STILL);
  expect(lazy.dead).toBeGreaterThan(0);
}, 60000);
