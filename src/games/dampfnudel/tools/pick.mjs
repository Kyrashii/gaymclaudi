#!/usr/bin/env node
// Picks one candidate per level and writes it into sim/: node src/games/dampfnudel/tools/pick.mjs <reise|tage> <in.json> [more.json]
import { readFileSync, writeFileSync } from 'node:fs';
const [what, ...files] = process.argv.slice(2), all = new Map();
for (const f of files) for (const x of JSON.parse(readFileSync(f, 'utf8'))) all.set(x.name, [...(all.get(x.name) ?? []), ...x.best]);
/** Drops outer rows and columns that hold nothing but scenery. */
const crop = (l) => {
  let rows = Array.from({ length: l.h }, (_, y) => l.map.slice(y * l.w, (y + 1) * l.w)); const empty = (r) => /^#*$/.test(r);
  while (empty(rows[0])) rows.shift(); while (empty(rows.at(-1))) rows.pop();
  while (rows.every((r) => r[0] === '#')) rows = rows.map((r) => r.slice(1)); while (rows.every((r) => r.at(-1) === '#')) rows = rows.map((r) => r.slice(0, -1));
  return { ...l, w: rows[0].length, h: rows.length, map: rows.join('') };
};
const value = (l) => l.score + (l.gold.length > l.sol.length ? 1.5 : 0) + (l.map.includes('.') ? 0 : -1);
const out = [...all].map(([name, best]) => { if (!best.length) throw new Error(`nothing for ${name}`); const l = crop(best.sort((a, b) => value(b) - value(a))[0]); return { name, hard: l.hard, l: { w: l.w, h: l.h, map: l.map, seats: l.seats, ...(l.steam && { steam: l.steam }), ...(l.stack && { stack: true }), par: l.par, sol: l.sol, gold: l.gold } }; });
const lines = (list) => `[\n${list.map((x) => JSON.stringify(x)).join(',\n')}\n]\n`;
if (what === 'tage') writeFileSync(new URL('../sim/tage.json', import.meta.url), lines(out.map((x) => x.l)));
else {
  const at = (n) => n.split('-').map(Number); out.sort((a, b) => at(a.name)[0] - at(b.name)[0] || at(a.name)[1] - at(b.name)[1]);
  // Saves count stations by number, so rides that are already out keep their place; only named ones are replaced or added.
  const file = new URL('../sim/reise.json', import.meta.url), list = JSON.parse(readFileSync(file, 'utf8')); for (const x of out) list[(at(x.name)[0] - 1) * 15 + at(x.name)[1] - 1] = x.l;
  writeFileSync(file, lines(list));
}
console.log(out.length, 'levels,', out.filter((x) => x.l.gold.length > x.l.sol.length).length, 'with a longer way for the stamp');
