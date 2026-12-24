#!/usr/bin/env node
// Finds a way round every hole and stores it in sim/solutions.json. The tests replay it, the title screen plays it.
//   node src/games/kullerputt/tools/solve.mjs [hole or world, e.g. wiese/3, wiese or trick]
import { fork } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const game = resolve(import.meta.dirname, '..'), out = resolve(game, '../../../.tmp/kullerputt-sim.mjs'), file = resolve(game, 'sim/solutions.json');
if (process.send) {
  const { courseOf, courseOfTrick, judge, parse, solve, Rng, TRICKS } = await import(pathToFileURL(out));
  process.on('message', (id) => {
    const t = Date.now(), rng = new Rng(7), trick = id.startsWith('trick/') ? TRICKS[Number(id.slice(6))] : null, c = trick ? courseOfTrick(trick) : courseOf(id), moving = c.colliders.some((k) => k.at(0)?.x !== k.at(0.61)?.x || k.at(0)?.z1 !== k.at(0.61)?.z1 || !k.at(0) !== !k.at(0.61)) || c.decks.some((d) => d.def.move || d.def.on) || c.patches.some((p) => p.period);
    const r = solve(c, { ...(trick ? { par: trick.strokes, most: Math.min(6, trick.strokes), coins: trick.coins, won: (s) => judge(trick, s) === 'won', lost: (s) => s.mode !== 'cup' && judge(trick, s) === 'lost' } : { par: parse(id).def.par }), random: () => rng.next(), waits: moving ? [0, 40, 80, 130] : [0], angles: moving ? 48 : 72 });
    process.send({ id, seconds: (Date.now() - t) / 1000, shots: r?.shots ?? null, sure: r?.sure ?? 0, coins: r?.state.coins ?? 0 });
  });
} else {
  const { rolldown } = await import('rolldown');
  mkdirSync(resolve(out, '..'), { recursive: true });
  const b = await rolldown({ input: 'entry', plugins: [{ name: 'entry', resolveId: (id) => (id === 'entry' ? '\0entry' : null), load: (id) => (id === '\0entry' ? `export * from '${game}/sim/holes/index.ts'; export * from '${game}/sim/solve.ts'; export * from '${game}/sim/tricks.ts'; export { World } from '${game}/sim/world.ts'; export { Rng } from '${resolve(game, '../../kit/math.ts')}';` : null) }] });
  await b.write({ file: out, format: 'esm' });
  const { ALL, TRICKS, parse } = await import(pathToFileURL(out)), LIST = [...ALL, ...TRICKS.map((_, i) => `trick/${i}`)], info = (id) => (id.startsWith('trick/') ? { name: TRICKS[Number(id.slice(6))].name, par: TRICKS[Number(id.slice(6))].strokes } : parse(id).def), want = process.argv.slice(2);
  let store = {};
  try { store = JSON.parse(readFileSync(file, 'utf8')); } catch { /* first run */ }
  const todo = LIST.filter((id) => !want.length || want.some((w) => id === w || id.startsWith(`${w}/`)));
  await Promise.all(Array.from({ length: Math.min(todo.length, availableParallelism()) }, () => new Promise((done) => {
    const p = fork(import.meta.filename), next = () => { const id = todo.shift(); if (id) p.send(id); else { p.disconnect(); done(); } };
    p.on('message', (r) => { console.log(r.id.padEnd(10), info(r.id).name.padEnd(22), r.shots ? `${r.shots.length} of par ${info(r.id).par}` : 'NO WAY FOUND', `sure ${r.sure.toFixed(2)}`, `coins ${r.coins.toString(2)}`, `${r.seconds.toFixed(0)} s`); if (r.shots) store[r.id] = r.shots; else delete store[r.id]; next(); });
    next();
  })));
  writeFileSync(file, `{\n${LIST.filter((id) => store[id]).map((id) => `  "${id}": ${JSON.stringify(store[id])}`).join(',\n')}\n}\n`);
}
