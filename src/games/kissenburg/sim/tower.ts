import { Rng } from '@kit/math';
import type { Mission, Placement } from './battle';
import type { FoeId, Mod } from './data';
import type { ChapterId } from './maps';

/* The dream tower: endless floors, each built from a seed. */

export interface Boon { name: string; text: string; icon: string; mod: Mod }
/** Presents between two floors. They last until the dream is over and can be taken more than once. */
export const BOONS: Record<string, Boon> = {
  watte: { name: 'Extrawatte', text: 'Alle haben 6 Watte mehr', icon: 'herz', mod: { hp: 6 } },
  kraft: { name: 'Mutmilch', text: 'Alle haben 2 Kraft mehr', icon: 'tatze', mod: { atk: 2 } },
  fell: { name: 'Winterfell', text: 'Alle haben 2 Fell mehr', icon: 'schild', mod: { def: 2 } },
  polster: { name: 'Kissenburgmauer', text: 'Alle beginnen jede Etage mit einem Schutzpolster', icon: 'blase', mod: { p: ['polster'] } },
  regen: { name: 'Warmer Kakao', text: 'Alle erholen sich jede Runde ein wenig', icon: 'naht', mod: { p: ['regen'] } },
  zange: { name: 'Zwillingstrick', text: 'Die Zange gibt doppelten Bonus', icon: 'wirbel', mod: { p: ['zange'] } },
  hoch: { name: 'Hochbett', text: 'Von oben gibt es doppelten Bonus', icon: 'sprung', mod: { p: ['hoch'] } },
  mampf: { name: 'Mitternachtskeks', text: 'Wer einen Gegner erledigt, erholt sich', icon: 'biss', mod: { p: ['mampf'] } },
  dornen: { name: 'Igelpyjama', text: 'Wer von nah angreift, piekst sich', icon: 'nadel', mod: { p: ['dornen'] } },
  schritt: { name: 'Hausschuhe mit Flügeln', text: 'Alle haben 1 Schritt mehr', icon: 'wind', mod: { move: 1 } },
  frosch: { name: 'Froschsocken', text: 'Alle klettern 2 Stufen auf einmal', icon: 'huf', mod: { jump: 2, hp: 2 } },
  gummi: { name: 'Gummistiefel', text: 'Pfützen bremsen nicht, spitze Steine tun nicht weh', icon: 'tropfen', mod: { p: ['trocken', 'noppen'], def: 1 } },
};
const RARE = new Set(['zange', 'hoch', 'schritt', 'regen', 'mampf', 'dornen', 'polster', 'frosch', 'gummi']);
export function offers(seed: number, floor: number, have: string[]): string[] {
  const r = new Rng((seed ^ (floor * 7717)) >>> 0), left = Object.keys(BOONS).filter((b) => !(RARE.has(b) && have.includes(b)));
  return r.shuffle(left).slice(0, 3);
}

const LOOKS: ChapterId[] = ['zimmer', 'bett', 'bad', 'tisch', 'dach'];
const CROWD: [FoeId, number, number][] = [['wollmaus', 1, 1], ['stift', 1, 1.2], ['socke', 2, 1.3], ['motte', 3, 1.2], ['spinne', 4, 1.4], ['klammer', 5, 1.6], ['kreisel', 6, 1.5], ['geist', 6, 1.4], ['brocken', 8, 2.4]];
const BOSSES: FoeId[] = ['wecker', 'fussel', 'krake', 'tacker', 'sauger'];
export const towerLevel = (floor: number) => Math.max(1, Math.round(1.4 + floor * 0.75));

export function towerFloor(seed: number, floor: number): Mission & { chapter: ChapterId } {
  const chapter = LOOKS[Math.floor((floor - 1) / 5) % LOOKS.length], boss = floor % 5 === 0 ? BOSSES[(floor / 5 - 1) % BOSSES.length] : null;
  for (let attempt = 0; ; attempt++) {
    const map = build(new Rng((seed + floor * 65537 + attempt * 911) >>> 0), floor, chapter, boss);
    if (map) return { ...map, chapter };
  }
}

function build(r: Rng, floor: number, chapter: ChapterId, boss: FoeId | null): Mission | null {
  const cols = 8, rows = 10 + r.int(0, 2), g: string[] = Array(cols * rows).fill('.'), t: string[] = Array(cols * rows).fill(''), at = (c: number, y: number) => y * cols + c;
  const blob = (ch: string, n: number, lo = 1, hi = rows - 3) => { let c = r.int(0, cols - 1), y = r.int(lo, hi); for (let k = 0; k < n; k++) { if (g[at(c, y)] === '.') g[at(c, y)] = ch; if (r.chance(0.5)) c = Math.min(cols - 1, Math.max(0, c + (r.chance(0.5) ? 1 : -1))); else y = Math.min(hi, Math.max(lo, y + (r.chance(0.5) ? 1 : -1))); } };
  for (let k = r.int(1, 3); k > 0; k--) blob('1', r.int(3, 6));
  g.forEach((ch, i) => { if (ch === '1' && r.chance(0.18)) g[i] = '2'; });
  for (let k = r.int(1, 2); k > 0; k--) blob('k', r.int(2, 3));
  for (let k = r.int(2, 5); k > 0; k--) blob('#', 1);
  if (chapter === 'bad') for (let k = 3; k > 0; k--) blob('~', r.int(3, 5)); else if (r.chance(0.3)) blob('~', 4);
  if (chapter === 'tisch') for (let k = 2; k > 0; k--) blob('_', r.int(3, 4), 2);
  if (chapter === 'zimmer' || chapter === 'dach' || r.chance(0.4)) { blob('T', 1); blob('T', 1); blob('^', 2); }
  // The lower two rows belong to the heroes, the big ones need their square at the top.
  for (let y = rows - 2; y < rows; y++) for (let c = 0; c < cols; c++) g[at(c, y)] = '.';
  if (boss) for (let y = 0; y < 3; y++) for (let c = 2; c < 6; c++) g[at(c, y)] = '.';
  for (let c = 2; c < 6; c++) t[at(c, rows - 1)] = '@';

  const reach = new Set([at(3, rows - 1)]), open = [...reach], height = (i: number) => Number(g[i]) || 0;
  for (let i; (i = open.pop()) !== undefined; ) for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = (i % cols) + x, q = Math.floor(i / cols) + y, n = at(c, q); if (c < 0 || q < 0 || c >= cols || q >= rows || reach.has(n) || '#T_'.includes(g[n]) || height(n) - height(i) > 1) continue; reach.add(n); open.push(n); }
  if (g.filter((ch, i) => !'#T_'.includes(ch) && !reach.has(i)).length) return null;

  const free = (lo: number, hi: number) => { for (let k = 0; k < 60; k++) { const i = at(r.int(0, cols - 1), r.int(lo, hi)); if (!t[i] && !'#T_^~'.includes(g[i]) && !(boss && Math.floor(i / cols) < 3)) return i; } return -1; };
  const who: Record<string, Placement> = {}, letters = [...'ABCDEFGHIJ'], level = towerLevel(floor);
  let budget = boss ? 1.5 + floor * 0.08 : Math.min(8.5, 3.2 + floor * 0.28);
  const put = (p: Placement, i: number) => { if (i < 0) return; const l = letters.shift()!; who[l] = p; t[i] = l; };
  if (boss) { put([boss, boss === 'wecker' || boss === 'tacker' ? 'jagd' : 'fest'], at(3, 0)); if (boss === 'sauger') put(['stecker', 'fest'], free(4, rows - 5)); }
  const waves: Mission['waves'] = [], late: Placement[] = [];
  while (budget > 0.9 && letters.length > 2) {
    const [k, , cost] = r.weighted(CROWD.filter(([, from, c]) => floor >= from && c <= budget + 0.4), ([, from]) => 1 + (floor - from < 3 ? 1 : 0));
    budget -= cost;
    if (!boss && r.chance(0.3)) late.push([k]); else put([k], free(0, Math.floor(rows / 2)));
  }
  if (late.length) waves.push({ round: 2, foes: late, at: [[r.int(0, 3), 0], [r.int(4, 7), 0], [0, 3], [7, 3]] });
  t[Math.max(0, free(2, rows - 3))] ||= 'o';
  t[Math.max(0, free(2, rows - 3))] ||= '*';
  let goal: Mission['goal'] = boss ? { t: 'boss', kind: boss } : { t: 'alle' };
  if (!boss && floor > 2 && r.chance(0.3)) { for (let k = 0; k < 3; k++) { const i = free(1, rows - 4); if (i < 0) return null; t[i] = 'b'; } goal = { t: 'sammeln', item: 'batterie', n: 3 }; }
  if (goal.t !== 'boss' && !Object.keys(who).length) return null;
  return { id: `turm-${floor}`, name: `Etage ${floor}`, level, goal, squad: 4, par: boss ? 10 : 7, who, waves, map: Array.from({ length: rows }, (_, y) => Array.from({ length: cols }, (_c, c) => (g[at(c, y)] + t[at(c, y)]).padEnd(2)).join(' ')) };
}
