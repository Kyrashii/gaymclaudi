#!/usr/bin/env node
// Lets rivals of different skill play every hole and stores the rounds in sim/rivals.json. The cups replay them next to the player.
//   node src/games/kullerputt/tools/rivals.mjs [hole or world]
import { fork } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const game = resolve(import.meta.dirname, '..'), out = resolve(game, '../../../.tmp/kullerputt-rivals.mjs'), file = resolve(game, 'sim/rivals.json');
if (process.send) {
  const { World, Rng, moments, compass, courseOf, parse, putt } = await import(pathToFileURL(out));
  process.on('message', (id) => {
    const rng = new Rng([...id].reduce((h, c) => h * 31 + c.charCodeAt(0), 5) >>> 0), c = courseOf(id), far = compass(c), { par } = parse(id).def, rounds = [];
    // The better the rival, the more putts it weighs up. Best rounds first, never two of the same kind more than twice.
    for (let n = 0; n < 26; n++) {
      const looks = [2, 4, 8, 16, 40, 110][n % 6], shots = []; let w = new World(c), over = false;
      for (let k = 0; k < 7 && !over; k++) {
        const options = [];
        for (let i = 0; i < looks; i++) {
          const v = new World(c, structuredClone(w.s)), shot = [Math.round((k ? 45 : 70) + rng.next() * 90), +(rng.next() * Math.PI * 2).toFixed(4), +(0.12 + 0.88 * rng.next() ** 1.3).toFixed(4)];
          if (c.def.things?.some((t) => t.kind === 'bag')) { const more = moments(() => new World(c, structuredClone(w.s)), shot, 1, () => rng.next()); if (more.length) shot.push(...more[Math.floor(rng.next() * more.length)].slice(3)); }
          const end = putt(v, shot);
          options.push({ v, shot, score: end === 'cup' ? -1 : far(v.s) + (end === 'lost' ? 6 : 0) });
        }
        const best = options.reduce((a, b) => (b.score < a.score ? b : a)); w = best.v; shots.push(best.shot); over = w.s.mode === 'cup';
      }
      shots.length = w.s.strokes; // Sometimes a machine nudges the ball in while it waits.
      if (over && rounds.filter((r) => r.length === shots.length).length < 2) rounds.push(shots);
    }
    process.send({ id, par, rounds: rounds.sort((a, b) => a.length - b.length).slice(0, 7) });
  });
} else {
  const { rolldown } = await import('rolldown');
  mkdirSync(resolve(out, '..'), { recursive: true });
  const b = await rolldown({ input: 'entry', plugins: [{ name: 'entry', resolveId: (id) => (id === 'entry' ? '\0entry' : null), load: (id) => (id === '\0entry' ? `export * from '${game}/sim/holes/index.ts'; export * from '${game}/sim/solve.ts'; export { World } from '${game}/sim/world.ts'; export { Rng } from '${resolve(game, '../../kit/math.ts')}';` : null) }] });
  await b.write({ file: out, format: 'esm' });
  const { ALL } = await import(pathToFileURL(out)), want = process.argv.slice(2);
  let store = {};
  try { store = JSON.parse(readFileSync(file, 'utf8')); } catch { /* first run */ }
  const todo = ALL.filter((id) => !want.length || want.some((w) => id === w || id.startsWith(`${w}/`)));
  await Promise.all(Array.from({ length: Math.min(todo.length, availableParallelism()) }, () => new Promise((done) => {
    const p = fork(import.meta.filename), next = () => { const id = todo.shift(); if (id) p.send(id); else { p.disconnect(); done(); } };
    p.on('message', (r) => { console.log(r.id.padEnd(10), `par ${r.par}`, r.rounds.map((x) => x.length).join(' ') || 'NO ROUND FOUND'); if (r.rounds.length) store[r.id] = r.rounds; next(); });
    next();
  })));
  writeFileSync(file, `{\n${ALL.filter((id) => store[id]).map((id) => `  "${id}": ${JSON.stringify(store[id])}`).join(',\n')}\n}\n`);
}
