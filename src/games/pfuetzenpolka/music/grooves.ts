import type { Drum } from './synth';

/**
 * How the band plays along. Patterns cover one bar with `per` steps per beat.
 * Drums: x loud, o normal, g ghost. Bass: 1 root, 3 third, 5 fifth (below), 8 octave, 7 seventh,
 * a step towards the next chord, - hold. Chords: x short, X accent, - hold. Arpeggio: digits are chord tones.
 */
export interface Groove {
  beats: number; per: number;
  /** Where the off-beat eighth sits in the beat: 0.5 is straight, 0.66 swings. */
  swing?: number;
  /** [lowest section level that plays it, sound, pattern, gain, pan] */
  drums: [level: number, drum: Drum, pattern: string, gain: number, pan?: number][];
  /** Replaces the last bar of a loud section. */
  fill: [Drum, string, number][];
  bass: string; bassLow?: string;
  comp: string; compLow?: string;
  arp?: string;
}

const g = <K extends string>(x: Record<K, Groove>) => x;
export const GROOVES = g({
  walk: { beats: 4, per: 4, swing: 0.56,
    drums: [[1, 'kick', 'x.......x.......', 0.5], [1, 'rim', '....x.......x...', 0.2, -0.2], [2, 'shaker', 'o.x.o.x.o.x.o.x.', 0.13, 0.35], [2, 'drip', '..............x.', 0.16, -0.5], [3, 'tamb', '....x.......x..o', 0.14, 0.3]],
    fill: [['rim', '....x...x.x.xxx.', 0.2], ['drip', '..x...x...x.x.x.', 0.2]],
    bass: '1---....5---..a.', bassLow: '1-------5-------', comp: '....x.x.....x.x.', compLow: 'X-------....x---', arp: '0.1.2.3.4.3.2.1.' },
  polka: { beats: 4, per: 4,
    drums: [[1, 'kick', 'x...x...x...x...', 0.55], [1, 'brush', '..x...x...x...x.', 0.26, 0.1], [2, 'snare', '..x...x...x...xg', 0.14, 0.1], [2, 'tamb', '....x.......x...', 0.13, -0.35], [3, 'hat', 'x.xxx.xxx.xxx.xx', 0.08, 0.3], [3, 'block', 'x..x..x.....x.x.', 0.1, -0.4]],
    fill: [['snare', 'x.xxx.xxx.x.xxxx', 0.2], ['kick', 'x...x...x...x...', 0.5]],
    bass: '1-..5-..1-..5-..', comp: '..x...x...x...x.', arp: '2.3.4.3.2.3.4.5.' },
  walzer: { beats: 3, per: 4,
    drums: [[1, 'kick', 'x...........', 0.55], [1, 'brush', '....x...x...', 0.24, 0.1], [2, 'tamb', '....o...o...', 0.12, -0.3], [3, 'snare', '....x...x.xx', 0.13, 0.1], [3, 'ting', 'x...........', 0.05, 0.5]],
    fill: [['snare', 'x...x.x.xxxx', 0.18], ['kick', 'x.......x...', 0.5]],
    bass: '1---........', comp: '....x...x...', arp: '0.2.3.4.3.2.' },
  swing: { beats: 4, per: 4, swing: 0.64,
    drums: [[1, 'hat', 'x...x.x.x...x.x.', 0.12, 0.3], [1, 'kick', 'x...o...x...o...', 0.32], [2, 'brush', '....x.......x...', 0.26, -0.1], [2, 'snare', '......g.......g.', 0.1], [3, 'snap', '....x.......x...', 0.2, -0.4], [3, 'open', '......o.......o.', 0.04, 0.3]],
    fill: [['snare', 'x...x.x...x.x.x.', 0.2], ['kick', 'x.......x...x...', 0.45], ['tom', '..x...x.x...x...', 0.16]],
    bass: '1-..3-..5-..a-..', bassLow: '1-......5-......', comp: '......x-......x.', compLow: 'X-....x.........' },
  blues: { beats: 4, per: 3,
    drums: [[1, 'kick', 'x....ox.....', 0.5], [1, 'hat', 'x.xx.xx.xx.x', 0.09, 0.3], [1, 'snare', '...x.....x..', 0.22, -0.1], [2, 'snare', '..g..g..g..g', 0.07, -0.1], [3, 'tamb', '...x.....x..', 0.14, -0.3]],
    fill: [['snare', '...x.xx.xxxx', 0.2], ['tom', 'x.xx........', 0.2], ['kick', 'x.....x.....', 0.5]],
    bass: '1-13-15-57-5', bassLow: '1--...5--...', comp: '..x.....x...', compLow: 'X-----......' },
  bossa: { beats: 4, per: 4,
    drums: [[1, 'kick', 'x..xx..xx..xx..x', 0.28], [1, 'rim', 'x..x..x...x..x..', 0.2, -0.25], [1, 'shaker', 'xoxoxoxoxoxoxoxo', 0.09, 0.35], [3, 'conga', '......xx......xx', 0.16, 0.3], [3, 'tumba', '....x.......x...', 0.13, 0.3]],
    fill: [['rim', 'x..x..x.x.x.xxx.', 0.2], ['conga', '....x.xx..x.x.xx', 0.2]],
    bass: '1--55---5--11---', comp: 'x..x..x...x..x..', compLow: 'X-----x---------' },
  ska: { beats: 4, per: 4,
    drums: [[1, 'kick', '....x.......x...', 0.5], [1, 'snare', '....x.......x...', 0.2], [1, 'hat', '..x...x...x...x.', 0.14, 0.3], [2, 'hat', 'o...o...o...o...', 0.07, 0.3], [2, 'kick', 'x.......x.......', 0.36], [3, 'open', '..o...o...o...o.', 0.05, 0.3], [3, 'bell', 'x...x...x...x...', 0.05, -0.4]],
    fill: [['snare', 'x..x..x.x.x.xxxx', 0.2], ['tom', '..x..x..........', 0.2], ['kick', 'x...x...x...x...', 0.45]],
    bass: '1-.13-.35-.58-.a', comp: '..x...x...x...x.' },
  lilt: { beats: 4, per: 3,
    drums: [[1, 'kick', 'x.....x.....', 0.36], [2, 'shaker', 'x.ox.ox.ox.o', 0.11, 0.35], [2, 'rim', '...x.....x..', 0.13, -0.3], [2, 'drip', '.....x.....x', 0.12, 0.5], [3, 'tamb', '...x.....x..', 0.12, 0.2]],
    fill: [['drip', '..x..x..x.xx', 0.16], ['rim', '...x..x..xxx', 0.15]],
    bass: '1--..55--..5', bassLow: '1-----5-----', comp: '..x..x..x..x', compLow: 'X-----X-----', arp: '012321012321' },
  shanty: { beats: 4, per: 3,
    drums: [[1, 'floor', 'x.....x.....', 0.42], [1, 'clap', '...x.....x..', 0.18], [2, 'tamb', 'x.ox.ox.ox.o', 0.1, 0.3], [2, 'kick', 'x..o..x..o..', 0.34], [3, 'snare', '...x.x...xxx', 0.13, -0.1]],
    fill: [['snare', 'x.xx.xxxxxxx', 0.17], ['floor', 'x..x..x..x..', 0.4]],
    bass: '1-.5-.1-.5-.', comp: '..x..x..x..x', compLow: 'X-----X-----' },
  funk: { beats: 4, per: 4, swing: 0.5,
    drums: [[1, 'kick', 'x..x..x...x..o..', 0.52], [1, 'snare', '....x..g.g..x..g', 0.24], [1, 'hat', 'x.x.x.x.x.x.x.x.', 0.11, 0.25], [2, 'hat', '.o.o.o.o.o.o.o.o', 0.06, 0.25], [2, 'clap', '....x.......x...', 0.13, -0.2], [3, 'conga', '..x..xx...x..xx.', 0.13, 0.4], [3, 'open', '..............x.', 0.07, 0.25]],
    fill: [['snare', 'x..xx.x.x.xxx.xx', 0.22], ['tom', '..x..x.x........', 0.2], ['kick', 'x.......x.......', 0.5]],
    bass: '1..1..8.1.75..a.', bassLow: '1..1....1.7.....', comp: '..x..x....x..x..', compLow: 'X---....x-......' },
  flight: { beats: 4, per: 4,
    drums: [[1, 'kick', 'x.......x.......', 0.45], [1, 'shaker', 'x.xxx.xxx.xxx.xx', 0.11, 0.3], [2, 'snare', '....x.......x...', 0.18], [2, 'kick', '......x.......x.', 0.3], [3, 'hat', '..x...x...x...x.', 0.12, -0.3], [3, 'tamb', 'x.x.x.x.x.x.x.x.', 0.07, 0.4]],
    fill: [['snare', 'x.x.x.x.xxxxxxxx', 0.16], ['kick', 'x...x...x...x...', 0.45]],
    bass: '1-1-5-5-8-8-5-5-', bassLow: '1-------5-------', comp: 'x...x...x...x...', compLow: 'X---------------' },
  tango: { beats: 4, per: 4,
    drums: [[1, 'kick', 'x..xx...x..xx...', 0.38], [1, 'rim', 'x...x...x...x...', 0.14, -0.2], [2, 'snare', '......gx......gx', 0.13], [3, 'snare', 'x..xx...x..xx.xx', 0.12], [3, 'clap', '............x...', 0.12, 0.3]],
    fill: [['snare', 'x..xx.xxx.xxxxxx', 0.16], ['kick', 'x...x...x...x...', 0.45]],
    bass: '1-.55-..1-.55-a-', comp: 'X..xX..xX..xX.X.', compLow: 'X...x...x...x...' },
  reggae: { beats: 4, per: 4, swing: 0.56,
    drums: [[1, 'kick', '........x.......', 0.6], [1, 'rim', '........x.......', 0.24, -0.1], [1, 'hat', 'x.x.x.x.x.x.x.xx', 0.1, 0.3], [2, 'shaker', 'o.xoo.xoo.xoo.xo', 0.09, -0.4], [3, 'conga', '...x..x....x..xx', 0.14, 0.35], [3, 'open', '......x.........', 0.06, 0.3]],
    fill: [['tom', 'x..x..x.........', 0.24], ['snare', '........x.xxx.x.', 0.2], ['kick', 'x.......x.......', 0.5]],
    bass: '....1-1-..3-5---', bassLow: '1---....5---....', comp: '....x.......x...' },
  calypso: { beats: 4, per: 4,
    drums: [[1, 'kick', 'x...x...x...x...', 0.42], [1, 'shaker', 'xoxoxoxoxoxoxoxo', 0.1, 0.35], [2, 'snare', '...x..x....x..x.', 0.15], [2, 'bell', 'x..x..x...x.x...', 0.06, -0.4], [3, 'conga', '..xx..x...xx..x.', 0.15, 0.35], [3, 'tumba', 'x.......x.......', 0.12, 0.35]],
    fill: [['conga', 'x.xxx.xxx.xxx.xx', 0.18], ['snare', '........x.x.xxxx', 0.17], ['kick', 'x...x...x...x...', 0.42]],
    bass: '1--..5-.8-..5-..', comp: '..x..x....x..x..', compLow: 'X-....x.........' },
  surf: { beats: 4, per: 4,
    drums: [[1, 'kick', 'x.......x.x.....', 0.5], [1, 'snare', '....x.x.....x...', 0.24], [1, 'hat', 'x.x.x.x.x.x.x.x.', 0.09, 0.3], [3, 'open', 'x.x.x.x.x.x.x.x.', 0.05, 0.3], [3, 'floor', 'x..x..x.x..x..x.', 0.16, -0.3]],
    fill: [['snare', 'x.x.x.x.........', 0.24], ['tom', '........x.x.....', 0.26], ['floor', '............x.x.', 0.3], ['kick', 'x...x...x...x...', 0.45]],
    bass: '1-1-1-1-5-5-3-a-', comp: '....x.x.....x...', compLow: 'X-------....x...' },
  lofi: { beats: 4, per: 4, swing: 0.57,
    drums: [[1, 'kick', 'x......x..x.....', 0.55], [1, 'snap', '....x.......x...', 0.26, 0.1], [2, 'hat', 'x.x.x.xxx.x.x.x.', 0.08, 0.3], [2, 'brush', '....x.......x...', 0.2], [2, 'drip', '......x........x', 0.13, -0.5], [3, 'shaker', 'oxoxoxoxoxoxoxox', 0.07, -0.3]],
    fill: [['snap', '....x...x..xx.x.', 0.22], ['kick', 'x..x..x.x.......', 0.5]],
    bass: '1-----.1-.5-....', comp: 'X-----....x-....', arp: '0.2.3.2.4.3.2.1.' },
  neon: { beats: 4, per: 4,
    drums: [[1, 'thump', 'x...x...x...x...', 0.55], [2, 'snare', '....x.......x...', 0.26], [2, 'clap', '....x.......x...', 0.16], [2, 'hat', '..x...x...x...x.', 0.14, 0.2], [3, 'hat', 'x.xxx.xxx.xxx.xx', 0.07, 0.3], [3, 'open', '..x...x...x...x.', 0.05, 0.2]],
    fill: [['snare', 'x...x...x.x.xxxx', 0.2], ['tom', '..x...x..x.x....', 0.22], ['thump', 'x...x...x...x...', 0.5]],
    bass: '1.1.1.1.1.1.8.8.', bassLow: '1-------1-------', comp: 'X---------------', arp: '0123432101234321' },
  jungle: { beats: 4, per: 4,
    drums: [[1, 'kick', 'x...............', 0.5], [2, 'kick', '..........x.....', 0.5], [1, 'snare', '....x.......x...', 0.26], [2, 'snare', '.......g.g.....g', 0.1], [2, 'hat', 'x.x.x.x.x.x.x.x.', 0.1, 0.3], [3, 'hat', '.o.o.o.o.o.o.o.o', 0.06, 0.3], [3, 'tamb', '....x.......x...', 0.12, -0.3]],
    fill: [['snare', '....x..x.xx.xxxx', 0.22], ['kick', 'x.....x...x.....', 0.5]],
    bass: '1-----1---5---a-', bassLow: '1---------------', comp: 'X-----x-..x-....', compLow: 'X---------------', arp: '4.3.2.4.3.2.4.3.' },
  storm: { beats: 4, per: 4,
    drums: [[1, 'floor', 'x..x..x.x..x..x.', 0.36], [1, 'kick', 'x.......x.......', 0.5], [2, 'snare', '....x.......x...', 0.26], [2, 'kick', '......x.......x.', 0.4], [2, 'hat', 'x.x.x.x.x.x.x.x.', 0.09, 0.3], [3, 'tamb', 'xoxoxoxoxoxoxoxo', 0.08, -0.3], [3, 'snare', '..............xx', 0.18]],
    fill: [['snare', 'x.xxx.xxx.xxxxxx', 0.2], ['floor', 'x...x...x.x.x.x.', 0.36], ['kick', 'x...x...x...x...', 0.5]],
    bass: '1.111.111.111.a.', bassLow: '1-------1-------', comp: 'X-----X-----X---', compLow: 'X---------------', arp: '0232023202320232' },
  parade: { beats: 4, per: 4, swing: 0.52,
    drums: [[1, 'kick', 'x...x...x...x...', 0.5], [1, 'snare', '..g.x..g..g.x.gg', 0.18], [2, 'clap', '....x.......x...', 0.16, 0.2], [2, 'tamb', 'x.x.x.x.x.x.x.x.', 0.09, 0.35], [3, 'snare', 'x..x..x...x.x...', 0.13], [3, 'ting', 'x...............', 0.05, 0.5]],
    fill: [['snare', 'xxx.xxx.xxx.xxxx', 0.18], ['kick', 'x...x...x...x...', 0.5], ['tom', '......x...x...x.', 0.2]],
    bass: '1-..5-..1-..5-a-', comp: '..x...x...x...x.', arp: '2.3.4.3.5.4.3.2.' },
});
export type GrooveId = keyof typeof GROOVES;
