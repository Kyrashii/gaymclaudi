import { CHAINS, DRAGONS, KEEPSAKES, PIECES, ROOMS, TOP, VISITORS, type Extra } from './data';
import type { State } from './game';

export interface Medal { id: string; name: string; text: string; goal: number; now(s: State): number; gift: [Extra, number] }
const friends = (s: State, n: number) => VISITORS.filter((v) => (s.hearts[v.id] ?? 0) >= n).length;
const stars = (s: State) => Object.values(s.puzzles).reduce((a, b) => a + b, 0);
const seen = (s: State) => CHAINS.reduce((n, c) => n + (s.seen[c] ?? 0), 0);
const m = (id: string, name: string, text: string, goal: number, now: Medal['now'], gift: Medal['gift']): Medal => ({ id, name, text, goal, now, gift });

export const MEDALS: Medal[] = [
  m('legen1', 'Zusammenlegerin', '100-mal Sachen zusammengelegt', 100, (s) => s.stats.merges, ['funke', 1]),
  m('legen2', 'Stapelkünstlerin', '1000-mal Sachen zusammengelegt', 1000, (s) => s.stats.merges, ['ei', 2]),
  m('legen3', 'Ordnung ist das halbe Chaos', '5000-mal Sachen zusammengelegt', 5000, (s) => s.stats.merges, ['ei', 3]),
  m('glut1', 'Zündfunke', 'Eine Kettenglut mit 3 Gliedern', 3, (s) => s.stats.chain, ['funke', 1]),
  m('glut2', 'Lauffeuer', 'Eine Kettenglut mit 5 Gliedern', 5, (s) => s.stats.chain, ['ei', 2]),
  m('glut3', 'Feuerwerk', 'Eine Kettenglut mit 7 Gliedern', 7, (s) => s.stats.chain, ['ei', 3]),
  m('gluten', 'Dauerbrenner', '200 Kettengluten gezündet', 200, (s) => s.stats.chains, ['ei', 2]),
  m('wunsch1', 'Gute Gastgeberin', '25 Wünsche erfüllt', 25, (s) => s.stats.wishes, ['taler', 3]),
  m('wunsch2', 'Wunschlos glücklich', '150 Wünsche erfüllt', 150, (s) => s.stats.wishes, ['ei', 3]),
  m('wunsch3', 'Tag der offenen Höhle', '500 Wünsche erfüllt', 500, (s) => s.stats.wishes, ['taler', 5]),
  m('freund1', 'Kein Drachentöter', 'Ein Besucher ist dein bester Freund', 1, (s) => friends(s, 55), ['ei', 2]),
  m('freund2', 'Volles Haus', '14 Besucher haben dir etwas erzählt', VISITORS.length, (s) => friends(s, 3), ['ei', 3]),
  m('freund3', 'Der klügste Hort', '14 beste Freunde', VISITORS.length, (s) => friends(s, 55), ['taler', 5]),
  m('raum1', 'Eingezogen', 'Ein Zimmer fertig eingerichtet', 7, (s) => Object.keys(s.placed).length, ['ei', 2]),
  m('raum2', 'Halber Berg', 'Vier Zimmer fertig eingerichtet', 28, (s) => Object.keys(s.placed).length, ['ei', 3]),
  m('raum3', 'Ganz zu Hause', 'Alle acht Zimmer eingerichtet', PIECES.length, (s) => Object.keys(s.placed).length, ['taler', 5]),
  m('farben', 'Geschmackssache', '30 neue Farben ausgesucht', 30, (s) => Object.values(s.styles).reduce((a, x) => a + x.length - 1, 0), ['ei', 3]),
  m('hort1', 'Sammlerin', '25 Fundsachen im Hortbuch', 25, seen, ['funke', 1]),
  m('hort2', 'Kennerin', '50 Fundsachen im Hortbuch', 50, seen, ['ei', 3]),
  m('hort3', 'Nichts geht verloren', 'Alle 80 Fundsachen im Hortbuch', CHAINS.length * TOP, seen, ['taler', 5]),
  m('nest1', 'Nestwärme', 'Drei Drachenkinder ausgebrütet', 3, (s) => Object.keys(s.dragons).length, ['ei', 2]),
  m('nest2', 'Rasselbande', 'Alle zwölf Drachenkinder ausgebrütet', DRAGONS.length, (s) => Object.keys(s.dragons).length, ['taler', 5]),
  m('knobel1', 'Knobelflamme', '30 Sterne in der Rätselkiste', 30, stars, ['ei', 2]),
  m('knobel2', 'Kistenknackerin', '120 Sterne in der Rätselkiste', 120, stars, ['ei', 3]),
  m('tag', 'Knobelwoche', 'Sieben Tagesrätsel gelöst', 7, (s) => s.daily.length, ['ei', 3]),
  m('stollen1', 'Mit Grubenlampe', 'Fünf Sohlen tief gegraben', 5, (s) => s.mine.depth - 1, ['ei', 2]),
  m('stollen2', 'Omas Andenken', 'Alle zwanzig Andenken geborgen', KEEPSAKES.length, (s) => s.mine.depth - 1, ['ei', 3]),
  m('stollen3', 'Mittelpunkt der Erde', 'Vierzig Sohlen tief gegraben', 40, (s) => s.mine.depth - 1, ['taler', 5]),
  m('spreng', 'Sprengmeisterin', '25 große Gluten im Stollen', 25, (s) => s.mine.blasts, ['funke', 1]),
  m('schau', 'Feuerkünstlerin', '20 Feuerwünsche erfüllt', 20, (s) => s.stats.shows, ['ei', 3]),
  m('kiste', 'Bodenlos', 'Eine Truhe voll ausgebaut', 6, (s) => Math.max(...s.chests.map((c) => c.lv)) + 1, ['funke', 1]),
];
export const roomsDone = (s: State) => ROOMS.filter((r) => r.pieces.every((p) => p.id in s.placed)).length;
