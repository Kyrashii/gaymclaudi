#!/usr/bin/env node
// Looks for levels: node src/games/dampfnudel/tools/build.mjs <reise|tage> <out.json> [seconds per level] [seed] [only, e.g. 1-,3-4]
// The output holds up to three candidates per level; pick.mjs writes the chosen ones into sim/.
import { fork } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '../../../..'), out = resolve(root, '.tmp/dampfnudel-build.mjs');
if (process.send) {
  const { attempt, Rng } = await import(pathToFileURL(out));
  process.on('message', ({ n, recipe, seconds, seed }) => {
    const rng = new Rng(seed * 1000 + n), end = Date.now() + seconds * 1000, best = []; let tries = 0;
    while (Date.now() < end) { tries++; const l = attempt(recipe, rng, end); if (l) { best.push(l); best.sort((a, b) => b.score - a.score); best.length = Math.min(best.length, 3); } }
    process.send({ n, tries, best });
  });
} else {
  const { rolldown } = await import('rolldown'), [what, to, seconds = '10', seed = '1', only = ''] = process.argv.slice(2);
  const b = await rolldown({ input: `${import.meta.dirname}/build.ts` });
  await b.write({ file: out, format: 'esm' });
  const { recipes, daily } = await import(pathToFileURL(out)), want = only ? only.split(',') : [''];
  const list = (what === 'tage' ? daily(400) : recipes()).filter((r) => want.some((o) => (o.endsWith('-') || !o ? r.name.startsWith(o) : r.name === o))), found = [];
  const todo = list.map((recipe, n) => ({ n, recipe, seconds: Number(seconds), seed: Number(seed) }));
  await Promise.all(Array.from({ length: 4 }, () => new Promise((done) => {
    const p = fork(import.meta.filename), next = () => { const t = todo.shift(); if (t) p.send(t); else { p.disconnect(); done(); } };
    p.on('message', (r) => { found[r.n] = { name: list[r.n].name, best: r.best }; writeFileSync(to, JSON.stringify(found.filter(Boolean))); console.log(list[r.n].name.padEnd(6), `${r.tries} tries`, r.best.map((l) => `hard ${l.hard.toFixed(1)}/${list[r.n].hard.toFixed(1)} par ${l.par} count ${l.count}`).join(' | ') || 'NOTHING'); next(); }); next();
  })));
}
