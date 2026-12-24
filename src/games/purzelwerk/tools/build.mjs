#!/usr/bin/env node
// Looks for new puzzles: node src/games/purzelwerk/tools/build.mjs <recipes.json> <out.json> [seconds per recipe] [seed]
import { fork } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '../../../..'), out = resolve(root, '.tmp/purzelwerk-build.mjs');
if (process.send) {
  const { attempt, Rng } = await import(pathToFileURL(out));
  process.on('message', ({ n, recipe, seconds, seed }) => {
    const rng = new Rng(seed * 1000 + n), end = Date.now() + seconds * 1000, best = []; let tries = 0;
    while (Date.now() < end) { tries++; const l = attempt(recipe, rng); if (l) { best.push(l); best.sort((a, b) => b.score - a.score); best.length = Math.min(best.length, 4); } }
    process.send({ n, tries, best });
  });
} else {
  const { rolldown } = await import('rolldown'), [file, to, seconds = '20', seed = '1'] = process.argv.slice(2);
  const b = await rolldown({ input: 'entry', plugins: [{ name: 'entry', resolveId: (id) => (id === 'entry' ? '\0entry' : null), load: (id) => (id === '\0entry' ? `export * from '${import.meta.dirname}/build.ts'; export { Rng } from '${root}/src/kit/math.ts';` : null) }] });
  await b.write({ file: out, format: 'esm' });
  const recipes = JSON.parse(readFileSync(file, 'utf8')), todo = recipes.map((recipe, n) => ({ n, recipe, seconds: Number(seconds), seed: Number(seed) })), found = [];
  await Promise.all(Array.from({ length: 4 }, () => new Promise((done) => {
    const p = fork(import.meta.filename), next = () => { const t = todo.shift(); if (t) p.send(t); else { p.disconnect(); done(); } };
    p.on('message', (r) => { found[r.n] = r.best; console.log(recipes[r.n].name.padEnd(24), `${r.tries} tries`, r.best.map((l) => `${l.score.toFixed(1)}/${(l.luck * 100).toFixed(1)}%`).join('  ') || 'NOTHING'); next(); }); next();
  })));
  writeFileSync(to, JSON.stringify(found));
}
