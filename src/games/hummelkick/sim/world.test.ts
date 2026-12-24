import { expect, test } from 'vitest';
import { FIGUREN, PLAETZE, REGELN, SPIELE, type FigurId, type Spiel, type Stats } from './data';
import { World } from './world';

const kader = (ids: readonly FigurId[], plus = 0) => ids.map((id) => ({ id, stats: Object.fromEntries(Object.entries(FIGUREN[id].stats).map(([k, v]) => [k, v + plus])) as Stats }));
const START: FigurId[] = ['moppel', 'pieks', 'flitzi', 'lotti'];
function partie(s: Spiel, seed: number, plus: number, auto = true) {
  const w = new World({ platz: s.platz, heim: kader(START, plus), gast: kader(PLAETZE[s.platz].team), regeln: s.regeln, staerke: s.staerke, seed }); w.auto = auto; if (auto) w.skill[0] = 0.5;
  for (let t = 0; t < 60 * 300 && w.phase !== 'ende'; t++) { w.step(1 / 60); w.events = []; const b = w.ball; if (!(b.x > -20 && b.x < 290 && b.y > -30 && b.y < 550 && b.z < 400)) throw new Error(`Hilde left the pitch in ${s.id}: ${b.x}, ${b.y}, ${b.z}`); }
  return w;
}

test('every match of the season ends with a winner and a modest team can win it', () => {
  const zu: string[] = [];
  SPIELE.forEach((s, i) => { let siege = 0; for (let n = 0; n < 5; n++) { const w = partie(s, n * 77 + 5, Math.floor(i / 8)); expect(w.phase, s.id).toBe('ende'); expect(w.tore[0], s.id).not.toBe(w.tore[1]); if (w.tore[0] > w.tore[1]) siege++; } if (!siege) zu.push(s.id); });
  expect(zu).toEqual([]);
}, 60000);

test('nobody wins the later matches by leaving the phone on the table', () => {
  let siege = 0; for (const s of SPIELE.filter((x) => x.nr === 4).slice(3)) for (let n = 0; n < 4; n++) { const w = partie(s, n * 31 + 9, 0, false); if (w.tore[0] > w.tore[1]) siege++; }
  expect(siege).toBeLessThan(8);
}, 60000);

const leer = () => { const w = new World({ platz: 'wiese', heim: kader(START), gast: kader(PLAETZE.wiese.team), regeln: REGELN, staerke: 0, seed: 3 }); while (w.phase !== 'spiel') w.step(1 / 60); w.events = []; return w; };
test('a flick at a team mate passes, a flick at the goal shoots inside the posts', () => {
  const w = leer(), p = w.active, m = w.players[2]; w.wisch(m.x - p.x, m.y - p.y, 0.4, 0);
  expect(w.ball.ziel).toBe(m); expect(w.active).toBe(m);
  const q = leer(); q.active.x = q.ball.x = 100; q.active.y = 150; q.ball.y = 141; q.wisch(0.05, -1, 0.7, 0);
  expect(q.ball.schuss).toBe(true); const hit = q.ball.x + (q.ball.vx / -q.ball.vy) * q.ball.y; expect(Math.abs(hit - 132)).toBeLessThan(42);
});
test('four passes charge the special shot, and it empties the flowers', () => {
  const w = leer(); w.bluten[0] = 4; const p = w.active; w.schuss(p, 132, 1, 0); expect(w.ball.super?.art).toBe('komet'); expect(w.bluten[0]).toBe(0);
});
test('a match goes on from a saved state with the same score, clock and flowers', () => {
  const w = leer(); w.tore = [2, 1]; w.bluten = [3, 0]; w.zeit = 41; const v = new World(w.a, JSON.parse(JSON.stringify(w.stand())));
  expect([v.tore, v.bluten, v.zeit, v.phase]).toEqual([[2, 1], [3, 0], 41, 'anstoss']);
});
