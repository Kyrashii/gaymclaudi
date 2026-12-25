import { CHESTS } from './sim/data';
import type { Game } from './sim/game';
import type { Ui } from './ui/ui';
import type { Cave } from './view/cave';
import type { MineView } from './view/mine';

const TIPS: { id: string; text: string; when(g: Game, c: Cave): boolean; seconds: number }[] = [
  { id: 'geroell', text: 'Legst du neben Geröll etwas zusammen, bröckelt es weg. Darunter liegen Sachen!', when: (g) => g.s.stats.wishes >= 2 && g.s.stats.wishes < 8, seconds: 7 },
  { id: 'horten', text: 'Zu voll? Zieh etwas auf Hortensia. Sie legt es in ihren Hort und gibt dir Taler dafür.', when: (g) => g.board.cells.filter((c, i) => !c && !g.board.rubble[i]).length < 3, seconds: 7 },
  { id: 'ei', text: 'Ein Drachenei! Vier Stufen, dann schlüpft jemand.', when: (g) => !!g.s.seen.ei, seconds: 6 },
  { id: 'funke', text: 'Leg den Glutfunken auf eine Fundsache. Sie wird sofort eine Stufe schöner.', when: (g) => g.board.cells.some((c) => c?.k === 'funke'), seconds: 6 },
  { id: 'schere', text: 'Die Zauberschere macht aus einer Fundsache zwei kleinere.', when: (g) => g.board.cells.some((c) => c?.k === 'schere'), seconds: 6 },
  { id: 'doppelt', text: 'Zweimal auf dieselbe Sache tippen, und ihr nächster Zwilling kommt von selbst dazu.', when: (g) => g.s.stats.merges > 30, seconds: 7 },
  { id: 'feuer', text: 'Da will jemand Feuer sehen! Tipp den Gast an, dann steht da, wie es geht.', when: (g) => g.s.wishes.some((w) => w?.glow), seconds: 7 },
  { id: 'ausbau', text: 'Du kannst eine Truhe ausbauen. Dann findest du gleich schönere Sachen.', when: (g) => CHESTS.some((_, i) => g.chestOpen(i) && g.chestCost(i) !== null && g.chestCost(i)! <= g.s.taler), seconds: 6 },
];
let now: { id: string; until: number } | null = null;

/** Shows the first steps with a hand and says the rest once, when it matters. */
export function coach(g: Game, c: Cave, ui: Ui, said: string[]) {
  const { s } = g, cell = (k: string, l: number, not = -1) => g.board.cells.findIndex((x, i) => x?.k === k && x.l === l && !x.web && i !== not);
  let text: string | null = null, glow = ''; c.hand = null;
  const pair = (k: string, l: number) => { const a = cell(k, l), b = a < 0 ? -1 : cell(k, l, a); return b < 0 ? null : ([a, b] as const); };
  if (ui.blocked) { ui.coach(null); return; }
  if (!s.stats.wishes && !g.count) {
    const p = pair('wolle', 1) ?? pair('wolle', 2);
    if (g.ready(0)) { text = 'Genau die wollte Ritter Blech! Tipp ihn an.'; c.hand = { from: c.guestAt(0) }; }
    else if (p) { text = s.stats.merges ? 'Und gleich noch mal. Gleiches zu Gleichem!' : 'Zwei gleiche Fussel! Zieh einen auf den anderen.'; c.hand = { from: c.field.mid(p[1]), to: c.field.mid(p[0]) }; }
    else { text = 'Im Nähkorb ist noch mehr. Tipp drauf!'; c.hand = { from: c.chestAt(0) }; }
  } else if (!g.count) {
    if (s.taler >= 10) { text = 'Das reicht für ein Feuer im Kamin! Schau mal ins Zimmer.'; glow = 'zimmer'; } else { text = 'Schau, was die Besucher sich wünschen. Tipp auf den Nähkorb!'; c.hand = { from: c.chestAt(0) }; }
  } else if (!s.stats.chains && s.stats.merges < 60) {
    const p = g.board.pair();
    if (p && g.board.copy().merge(p[0], p[1]).steps.length) { text = 'Neben dem Ziel liegt schon das Nächste. Dann springt die Glut über!'; c.hand = { from: c.field.mid(p[0]), to: c.field.mid(p[1]) }; }
  }
  if (!text) {
    if (now && c.time > now.until) now = null;
    if (!now) { const t = TIPS.find((x) => !said.includes(x.id) && x.when(g, c)); if (t && g.count) { said.push(t.id); now = { id: t.id, until: c.time + t.seconds }; } }
    if (now) text = TIPS.find((t) => t.id === now!.id)!.text;
  }
  ui.coach(text); ui.glow(glow);
}

const DEEP: { id: string; text: string; when(m: MineView): boolean; done(m: MineView): boolean }[] = [
  { id: 'lore', text: 'In der Lore liegen Funde. Zieh sie dahin, wo du sie brauchst!', when: (m) => m.depth === 1, done: (m) => m.dig.s.drawn > 2 },
  { id: 'graben', text: 'Zusammenlegen bricht das Geröll ringsum. Leg den Schatz mit dem goldenen Rand frei!', when: (m) => m.depth === 1 && m.dig.s.drawn > 2, done: (m) => m.dig.s.drawn > 7 },
  { id: 'schieben', text: 'Schieben kostet nichts. Such dir die beste Stelle, bevor du zusammenlegst.', when: (m) => m.depth === 2, done: (m) => m.dig.s.drawn > 4 },
  { id: 'sprengen', text: 'Fels sprengt nur eine Glut mit drei Gliedern. Sie trifft auch schräg.', when: (m) => m.depth === 3, done: (m) => m.dig.s.drawn > 5 },
];
/** The first digs explain themselves too. */
export function coachMine(m: MineView, ui: Ui, said: string[]) {
  const t = ui.blocked ? undefined : DEEP.find((x) => !said.includes(x.id) && x.when(m));
  if (t?.done(m)) said.push(t.id);
  ui.coach(t && !t.done(m) && !m.dig.solved ? t.text : null);
}
