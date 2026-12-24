/** Lets the bot play and prints what happened: npx esbuild ... then node play.cjs <table> <games> [skill] */
import { World, type SimEvent } from '../sim/world';
import { Bot } from '../sim/bot';
import { Rng } from '@kit/math';
import type { TableId } from '../sim/table';

const [, , table, games = '6', skill = '0.7', done = ''] = process.argv, tally: Record<string, number> = {};
for (let g = 0; g < Number(games); g++) {
  const w = new World({ table: table as TableId, armor: 'eisen', ups: {}, hard: false, done: done ? done.split(',') : [], seed: g + 1 }), r = new Rng(g + 99), bot = new Bot(Number(skill), () => r.next()), floors = [0, 0, 0];
  const spots: Record<string, number> = {}; let kicks = 0, bossAt = 0, bossEnd = 0; const t0 = Date.now(), fails: string[] = [], won: string[] = [];
  const seen = (e: SimEvent) => { const k = 'id' in e && e.id && !/^(sling)/.test(e.id) ? `${e.t}:${e.id}` : e.t === 'boss' ? `boss:${e.what}` : e.t === 'item' ? `item:${e.item}` : e.t; tally[k] = (tally[k] ?? 0) + 1; if (e.t === 'mission') { if (e.what === 'done') won.push(e.mission.id); if (e.what === 'fail') fails.push(e.mission.id); } if (e.t === 'boss' && e.what === 'wake') bossAt = w.time; if (e.t === 'boss' && e.what === 'down') bossEnd = w.time; };
  while (w.phase !== 'over' && w.time < 1500) { bot.step(w, 1 / 60); w.step(1 / 60); for (const b of w.ph.balls) if (b.still > 2.45 && b.still < 2.468) { kicks++; const k = `${b.x.toFixed(0)},${(b.y % 300).toFixed(0)}@${2 - Math.floor(b.y / 300)}`; spots[k] = (spots[k] ?? 0) + 1; } floors[w.floor]++; w.events.splice(0).forEach(seen); }
  const T = floors.reduce((a, b) => a + b);
  console.log(`${table} #${g} ${w.time.toFixed(0)}s score ${w.score} coins ${w.coins.toFixed(0)} floors ${floors.map((f) => ((f / T) * 100).toFixed(0)).join('/')} stuck ${kicks} ${kicks ? JSON.stringify(spots) : ''} multi ${w.stats.siblings} jp ${w.stats.jackpots} combo ${w.stats.combo} won [${won}] failed [${fails}] boss ${bossAt.toFixed(0)}-${bossEnd.toFixed(0)} hp ${w.boss.hp} (${Date.now() - t0} ms)`);
}
console.log(Object.entries(tally).sort().map(([k, v]) => `${k}=${v}`).join(' '));
