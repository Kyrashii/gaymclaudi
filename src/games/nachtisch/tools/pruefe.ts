// node --experimental-transform-types src/games/nachtisch/tools/pruefe.ts [level]
// Without a level it starts itself four times, one share of the flats each.
// Solves every flat unseen and writes the times to data/zeiten.json. Run it after changing a map or a guard.
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { LEVELS } from '../data/levels.ts';
import { solve } from '../sim/solver.ts';

const only = process.argv[2], times: Record<string, number> = {}, file = resolve(import.meta.dirname, '../data/zeiten.json');
let bad = 0;
if (!only) {
  const parts = await Promise.all([0, 1, 2, 3].map((n) => new Promise<string>((done) => {
    const c = spawn(process.execPath, ['--no-warnings', '--experimental-transform-types', import.meta.filename, LEVELS.filter((_, i) => i % 4 === n).map((l) => l.id).join()]);
    let out = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.pipe(process.stderr); c.on('close', () => done(out));
  })));
  const lines = parts.join('').trim().split('\n').sort();
  console.log(lines.join('\n'));
  for (const l of lines) { const [id, ok, t] = l.split(/\s+/); if (ok === 'ok') times[id] = parseInt(t); else bad++; }
  if (!bad) writeFileSync(file, `${JSON.stringify(times)}\n`);
  process.exit(bad ? 1 : 0);
}
for (const l of LEVELS) {
  if (!only.split(',').some((o) => l.id.startsWith(o))) continue;
  const t0 = Date.now(), r = solve(l);
  if (!r.ok) bad++;
  console.log(l.id, r.ok ? 'ok  ' : 'FAIL', `${r.time.toFixed(0)}s`, r.tricks.join(' '), r.why ?? '', `(${((Date.now() - t0) / 1000).toFixed(1)}s)`);
}
process.exit(bad ? 1 : 0);
