// node src/games/madame-maulwurf/tools/salon.ts <kind> <how many> [beam] [seconds]
// Finds deals of the classics that can be won and adds them to sim/salon.json. Lists only ever grow, saves point into them.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gibAus, type Art } from '../sim/salon.ts';
import { loeseSalon } from '../sim/salonloeser.ts';

const [art, soll, breite = '60', zeit = '100'] = process.argv.slice(2), datei = resolve(import.meta.dirname, '../sim/salon.json');
const lies = (): Record<string, number[]> => (existsSync(datei) ? JSON.parse(readFileSync(datei, 'utf8')) : {}), r = lies()[art] ?? [], ende = Date.now() + Number(zeit) * 1000;
for (let s = (r[r.length - 1] ?? 0) + 1; r.length < Number(soll) && Date.now() < ende; s++) if (loeseSalon(gibAus(art as Art, s), Number(breite))) r.push(s);
writeFileSync(datei, JSON.stringify({ ...lies(), [art]: r }).replace(/\],/g, '],\n'));
console.log(art, r.length, 'bis', r[r.length - 1]);
