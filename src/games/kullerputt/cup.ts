import { Rng } from '@kit/math';
import { keyOf, unkey, type Key } from './progress';
import type { WorldId } from './sim/course';
import { HOLES, type HoleId } from './sim/holes';
import recorded from './sim/rivals.json';
import type { Shot } from './sim/solve';
import type { SkinId } from './view/balls';

/** Rounds the rivals have played beforehand, from good to clumsy. tools/rivals.mjs makes them. */
const ROUNDS = recorded as unknown as Record<string, Shot[][]>;
type Mood = 'frech' | 'scheu' | 'fein' | 'traum';
type Line = 'hallo' | 'loch' | 'verloren' | 'geteilt' | 'sieg' | 'ende';
const LINES: Record<Mood, Record<Line, string[]>> = {
  frech: { hallo: ['Zieh dich warm an!', 'Ich roll dich platt. Nett gemeint.'], loch: ['Tja! Übung macht den Meister.', 'War das alles?'], verloren: ['Das war der Wind!', 'Pff. Glück.'], geteilt: ['Fast hätte ich dich gehabt.', 'Na warte.'], sieg: ['Pokal? Der passt zu mir.', 'Komm, noch einmal. Ich hab Zeit.'], ende: ['Na gut. Der war verdient.', 'Beim nächsten Mal aber!'] },
  scheu: { hallo: ['Oh. Hallo. Du spielst bestimmt besser.', 'Bitte nicht so genau hingucken.'], loch: ['Huch! War ich das?', 'Tut mir leid …'], verloren: ['Schön gespielt!', 'Das hab ich mir gedacht.'], geteilt: ['Wir teilen? Teilen ist schön.', 'Gleich gut! Wirklich?'], sieg: ['Ich … habe gewonnen?', 'Darf ich trotzdem nett sein?'], ende: ['Du warst toll!', 'Ich feuere dich jetzt an.'] },
  fein: { hallo: ['Möge der Bessere gewinnen. Also ich.', 'Bitte Ruhe auf der Bahn.'], loch: ['Wie es sich gehört.', 'Eine Frage der Haltung.'], verloren: ['Ungewöhnlich. Sehr ungewöhnlich.', 'Ich notiere: Respekt.'], geteilt: ['Ein Remis. Annehmbar.', 'Nun gut, auf Augenhöhe.'], sieg: ['Ich danke meinem Publikum.', 'Standesgemäß.'], ende: ['Ich verneige mich.', 'Der Pokal steht dir ausgezeichnet.'] },
  traum: { hallo: ['Oh, ein Turnier? Ich dachte, Picknick.', 'Hast du die Wolke gesehen?'], loch: ['Oh, da war ja ein Loch.', 'Die Kugel wollte dahin.'], verloren: ['Schön, wie die rollt.', 'War ich schon dran?'], geteilt: ['Gleich viele. Wie Socken.', 'Das reimt sich fast.'], sieg: ['Ich träume wohl.', 'Gibt es jetzt Kuchen?'], ende: ['Du glitzerst ein bisschen.', 'Das war ein schöner Tag.'] },
};
/** Three rivals per cup, the last one is the toughest. */
export const RIVALS: Record<WorldId, [SkinId, Mood][]> = {
  wiese: [['kueken', 'scheu'], ['ferkel', 'traum'], ['fuchs', 'frech']], zucker: [['donut', 'traum'], ['erdbeere', 'fein'], ['keks', 'frech']], lagune: [['ente', 'traum'], ['kokos', 'frech'], ['frosch', 'fein']],
  spuk: [['geist', 'scheu'], ['kuerbis', 'frech'], ['katze', 'fein']], frost: [['schnee', 'traum'], ['pinguin', 'fein'], ['hase', 'frech']], sterne: [['mond', 'traum'], ['saturn', 'fein'], ['roboter', 'frech']],
  spiel: [['teddy', 'scheu'], ['marie', 'traum'], ['disco', 'frech']], schloss: [['ritter', 'fein'], ['drache', 'scheu'], ['zauberer', 'frech']], rummel: [['ballon', 'traum'], ['popcorn', 'scheu'], ['clown', 'frech']],
};
export const STAGES = ['Viertelfinale', 'Halbfinale', 'Finale'], LEGS = 3;

export interface Cup { world: WorldId; /** 1 silver, 2 gold: mirrored holes and better rivals. */ tier: 1 | 2; stage: number; seed: number; /** Strokes per hole so far. */ mine: number[]; theirs: number[] }
export const startCup = (world: WorldId, tier: 1 | 2, stage = 0, seed = new Rng().state): Cup => ({ world, tier, stage, seed, mine: [], theirs: [] });
export const rivalOf = (c: Cup) => { const [skin, mood] = RIVALS[c.world][c.stage]; return { skin, mood }; };
export function say(c: Cup, line: Line) { const l = LINES[rivalOf(c).mood][line]; return l[(c.seed + c.mine.length + c.stage) % l.length]; }

/** Holes won by each side. */
export const score = (c: Cup): [number, number] => c.mine.reduce<[number, number]>(([a, b], m, i) => [a + Number(m < c.theirs[i]), b + Number(m > c.theirs[i])], [0, 0]);
/** Three holes each; a lead that cannot be caught up ends it early, a draw goes on until one hole decides. */
export function outcome(c: Cup): 'open' | 'won' | 'lost' {
  const [a, b] = score(c), left = Math.max(0, LEGS - c.mine.length);
  return a > b + left ? 'won' : b > a + left ? 'lost' : 'open';
}
export function cupHole(c: Cup): Key {
  const n = c.mine.length, all = HOLES[c.world].length, i = n < LEGS ? c.stage * LEGS + n : new Rng((c.seed + n * 977) >>> 0).int(0, all - 1);
  return keyOf(`${c.world}/${i}` as HoleId, c.tier === 2);
}
/** Books a hole. */
export const played = (c: Cup, mine: number): Cup => ({ ...c, mine: [...c.mine, mine], theirs: [...c.theirs, rivalRound(c).length] });
/** Which of its recorded rounds the rival plays on the current hole. */
export function rivalRound(c: Cup): Shot[] {
  const { id, def } = unkey(cupHole(c)), list = ROUNDS[id], u = new Rng((c.seed * 31 + c.mine.length * 7 + c.stage) >>> 0).next(), level = c.stage + (c.tier - 1) * 1.5;
  // From a stroke or two over par in the first match to under par in the golden final.
  const off = u < 0.3 - level * 0.07 ? 1 : u < 0.75 - level * 0.08 ? 0 : -1, want = Math.max(1, def.par + Math.round(1.1 - level * 0.55) + off);
  return list.reduce((a, b) => (Math.abs(b.length - want) < Math.abs(a.length - want) ? b : a));
}
export const PRIZE = { 1: 15, 2: 25 } as const;
