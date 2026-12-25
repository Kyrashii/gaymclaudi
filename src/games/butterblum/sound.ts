import type { Audio, Sfx, Song, Track } from '@kit/audio';
import type { AnimalId, Season } from './sim/data';
import type { PersonId } from './sim/people';

const CHORDS: Record<string, [bass: string, tones: string[]]> = {
  C: ['C2', ['G3', 'C4', 'E4', 'G4']], F: ['F2', ['A3', 'C4', 'F4', 'A4']], G: ['G2', ['G3', 'B3', 'D4', 'G4']], Am: ['A1', ['A3', 'C4', 'E4', 'A4']], Dm: ['D2', ['A3', 'D4', 'F4', 'A4']], Em: ['E2', ['G3', 'B3', 'E4', 'G4']],
  Bb: ['Bb1', ['Bb3', 'D4', 'F4', 'Bb4']], D: ['D2', ['F#3', 'A3', 'D4', 'F#4']], A: ['A1', ['A3', 'C#4', 'E4', 'A4']], Bm: ['B1', ['F#3', 'B3', 'D4', 'F#4']], Gm: ['G1', ['G3', 'Bb3', 'D4', 'G4']], E: ['E2', ['G#3', 'B3', 'E4', 'G#4']],
  Fmaj7: ['F2', ['A3', 'C4', 'E4', 'A4']], Cadd: ['C2', ['G3', 'D4', 'E4', 'G4']], Gsus: ['G2', ['G3', 'C4', 'D4', 'G4']], Eb: ['Eb2', ['G3', 'Bb3', 'Eb4', 'G4']],
};

/**
 * A small parlour band: plucked chords, a soft bass, a whistle for the tune and a music box that answers.
 * The tune is written by hand in eighths; `answer` fills its gaps.
 */
function song(bpm: number, chords: string, o: { pluck: string; bass: string; tune: string; answer?: string; swing?: number; shaker?: string; knock?: string; lead?: OscillatorType; warm?: number }): Song {
  const bars = chords.split(' ').map((c) => CHORDS[c]), fill = (p: string, f: (n: number, b: (typeof bars)[number]) => string) => bars.map((b) => p.split('').map((ch) => (ch === '.' || ch === '-' ? ch : f(Number(ch), b))).join(' ')).join(' ');
  const up = (n: string) => n.replace(/\d$/, (d) => String(Number(d) + 1)), hits = (p: string) => p.split('').join(' ');
  const tracks: Track[] = [
    { voice: 'triangle', notes: fill(o.bass, (n, [b]) => (n > 1 ? up(b) : b)), gain: 0.3, length: 0.8, soft: 620 },
    { voice: 'triangle', notes: fill(o.pluck, (n, [, t]) => t[n]), gain: 0.12, length: 0.62, soft: 2300, echo: 0.22 },
    { voice: 'sine', notes: bars.map(([, t]) => `${t[0]}+${t[1]}+${t[2]} - - -`).join(' '), steps: 1, gain: 0.07 * (o.warm ?? 1), attack: 0.5, length: 1.1, soft: 1100 },
    { voice: o.lead ?? 'triangle', notes: o.tune, steps: 2, gain: 0.15, length: 0.94, soft: 2800, echo: 0.42, attack: 0.03 },
  ];
  if (o.answer) tracks.push({ voice: 'sine', notes: o.answer, steps: 2, gain: 0.075, length: 0.5, echo: 0.6 });
  if (o.shaker) tracks.push({ voice: 'hat', notes: hits(o.shaker), gain: 0.028 });
  if (o.knock) tracks.push({ voice: 'kick', notes: hits(o.knock), gain: 0.2 });
  return { bpm, swing: o.swing, tracks };
}
const REST = '. . . . . . . .';

export const SONGS: Record<Season | 'titel' | 'nacht' | 'fest' | 'stollen', Song> = {
  titel: song(84, 'F C Dm Bb F C Bb C F Am Bb F Gm C F F', {
    swing: 0.18, pluck: '0.2.3.2.1.2.3.2.', bass: '1.......2...1...', warm: 1.3,
    tune: 'C5 - A4 C5 F5 - E5 - | G4 - C5 - E5 - - - | F5 - E5 D5 A4 - D5 - | D5 - C5 Bb4 F4 - - - | C5 - A4 C5 F5 - G5 - | E5 - C5 - G4 - - - | Bb4 - D5 F5 E5 D5 - - | C5 - - - - - . . | A5 - G5 F5 C5 - F5 - | E5 - C5 - A4 - - - | D5 - F5 - Bb5 - A5 - | A5 - F5 - C5 - - - | Bb4 - D5 - G5 - F5 - | E5 - G5 - C5 - E5 - | F5 - - - - - - - | . . . . . . . .',
    answer: `${REST} | . . . . . . G5 C6 | ${REST} | . . . . . Bb5 D6 F6 | ${REST} | . . . . . . E6 G6 | ${REST} | . . . . C6 E6 G6 - | ${REST} | . . . . . C6 E6 A5 | ${REST} | . . . . . . F6 C6 | ${REST} | ${REST} | . . F6 C6 A5 C6 F6 - | A6 - F6 - C6 - - -`,
  }),
  fruehling: song(104, 'C G Am F C G F G C Em F C Dm G C C', {
    swing: 0.2, pluck: '0.23..2.1.23..2.', bass: '1.....1.2...1...', shaker: 'x...x.x.x...x.x.',
    tune: 'E5 - G5 - C5 - D5 E5 | D5 - B4 - G4 - - - | C5 - E5 - A5 - G5 E5 | F5 - E5 - C5 - - - | E5 - G5 - C6 - B5 G5 | D5 - G5 - B5 - - - | A5 - G5 F5 E5 - D5 - | D5 - - - - - . . | G5 - E5 C5 E5 - G5 - | B5 - G5 - E5 - - - | A5 - F5 C5 F5 - A5 - | G5 - E5 - C5 - - - | F5 E5 D5 - A4 - D5 F5 | E5 D5 B4 - G4 - B4 D5 | C5 - - - - - - - | . . . . . . . .',
    answer: `${REST} | . . . . . . D6 G5 | ${REST} | . . . . . . A5 C6 | ${REST} | . . . . . . G6 D6 | ${REST} | . . G5 A5 B5 D6 G6 - | ${REST} | . . . . . B5 E6 - | ${REST} | . . . . . . E6 G6 | ${REST} | ${REST} | . . E6 D6 C6 G5 C6 - | E6 - D6 - C6 - - -`,
  }),
  sommer: song(96, 'D G D A Bm G A D G D Em A D G A D', {
    swing: 0.28, pluck: '0..2.3..1..2.3..', bass: '1..1....2..1....', shaker: 'x.x.x.x.x.x.x.x.', knock: 'x.......x.......', lead: 'sine',
    tune: 'F#5 - A5 - - F#5 D5 - | B4 - D5 - G5 - - - | A5 - F#5 - D5 - F#5 - | E5 - - - . . A4 - | B4 - D5 - F#5 - B5 - | A5 - G5 - D5 - - - | C#5 - E5 - G5 - E5 - | F#5 - - - - - . . | G5 - B5 - D6 - B5 - | A5 - F#5 - D5 - - - | E5 - G5 - B5 - G5 - | A5 - - - E5 - C#5 - | D5 - F#5 A5 D6 - A5 - | B5 - G5 - D5 - G5 - | F#5 - E5 - C#5 - E5 - | D5 - - - - - - -',
    answer: `${REST} | . . . . . . D6 B5 | ${REST} | . . C#6 E6 A5 - . . | ${REST} | . . . . . . B5 D6 | ${REST} | . . D6 F#6 A5 D6 - - | ${REST} | . . . . . . F#6 A6 | ${REST} | ${REST} | ${REST} | . . . . . . D6 B5 | ${REST} | . . A5 D6 F#6 - D6 -`,
  }),
  herbst: song(88, 'Am F C G Am F Dm E Am Em F C Dm Am E Am', {
    swing: 0.24, pluck: '0.1.2.3.2.1.2.1.', bass: '1.......1.2.....', shaker: '....x.......x.x.', warm: 1.3,
    tune: 'E5 - C5 A4 C5 - E5 - | F5 - - - C5 - A4 - | G5 - E5 - C5 - E5 - | D5 - - - B4 - G4 - | A4 - C5 E5 A5 - G5 - | F5 - E5 - C5 - - - | D5 - F5 - A5 - F5 - | E5 - - - G#4 - B4 - | C5 - E5 - A5 - B5 - | G5 - E5 - B4 - - - | A4 - C5 - F5 - A5 - | G5 - - - E5 - - - | F5 - D5 - A4 - D5 - | E5 - C5 - A4 - - - | B4 - D5 - E5 - G#5 - | A5 - - - - - . .',
    answer: `${REST} | . . A5 C6 - - . . | ${REST} | . . D6 B5 - - . . | ${REST} | . . . . . . A5 C6 | ${REST} | . . B5 E6 - - . . | ${REST} | . . . . . . G5 B5 | ${REST} | . . C6 E6 - - G6 - | ${REST} | . . . . . . C6 E6 | ${REST} | . . . . . . E6 A5`,
  }),
  winter: song(80, 'F Am Bb F Dm Am Bb C F C Dm Am Bb F C F', {
    pluck: '3.2.1.2.3.2.1.2.', bass: '1...............', warm: 1.6, lead: 'sine', shaker: 'x.......x.......',
    tune: 'A5 - - - F5 - C5 - | E5 - - - C5 - - - | D5 - F5 - Bb5 - A5 - | A5 - - - - - . . | F5 - - - D5 - A4 - | C5 - - - E5 - - - | D5 - Bb4 - D5 - F5 - | E5 - - - - - . . | A5 - - - C6 - A5 - | G5 - - - E5 - C5 - | F5 - A5 - D6 - A5 - | C6 - - - E5 - - - | D5 - F5 - Bb5 - D6 - | C6 - A5 - F5 - - - | G5 - E5 - G5 - Bb5 - | A5 - - - F5 - - -',
    answer: 'C6 F6 A6 - . . . . | . . E6 A6 C6 - . . | ${} | F6 A6 C7 - . . . .'.replace('${}', REST) + ` | . . D6 F6 A6 - . . | . . . . E6 C6 - - | ${REST} | G6 E6 C6 - G5 - . . | ${REST} | . . C6 E6 G6 - . . | ${REST} | . . . . A6 E6 - - | ${REST} | . . . . C6 F6 A6 - | ${REST} | . . F6 - A6 - C7 -`,
  }),
  nacht: song(66, 'Fmaj7 Cadd Dm Am Bb F Gsus G', {
    pluck: '0...2...3...2...', bass: '1...............', warm: 2, lead: 'sine',
    tune: 'A4 - - - C5 - E5 - | D5 - - - G4 - - - | A4 - - - F5 - E5 - | C5 - - - - - . . | D5 - - - F5 - A5 - | G5 - F5 - C5 - - - | D5 - - - C5 - - - | B4 - - - - - . .',
    answer: `${REST} | . . . . . E6 G6 - | ${REST} | . . E6 A5 C6 - . . | ${REST} | . . . . . . A5 F6 | ${REST} | . . D6 G6 - B5 - -`,
  }),
  stollen: song(76, 'Dm Bb F C Dm Gm A A Dm F C Gm Bb F A Dm', {
    swing: 0.2, pluck: '0...2.3.1...2...', bass: '1.......1.......', warm: 1.7, lead: 'sine', knock: 'x.......x.......', shaker: '....x.......x...',
    tune: 'D5 - - F5 A5 - - - | F5 - D5 - Bb4 - - - | C5 - F5 - A5 - G5 - | E5 - - - . . . . | D5 - - F5 A5 - D6 - | Bb5 - G5 - D5 - - - | E5 - C#5 - A4 - C#5 - | E5 - - - - - . . | A5 - - F5 D5 - F5 - | C6 - A5 - F5 - - - | G5 - E5 - C5 - E5 - | D5 - - - Bb4 - - - | D5 - F5 - Bb5 - A5 - | A5 - F5 - C5 - - - | E5 - A4 - C#5 - E5 - | D5 - - - - - - -',
    answer: `. . . . . . D6 A5 | ${REST} | . . . . . . C6 F6 | . . . . G5 C6 E6 - | ${REST} | . . . . . . G6 D6 | ${REST} | . . C#6 E6 A6 - - - | ${REST} | . . . . . . A5 C6 | ${REST} | . . . . D6 G6 - - | ${REST} | . . . . C6 F6 - - | ${REST} | . . . . A5 D6 A6 -`,
  }),
  fest: song(126, 'G C G D Em C D G C G Am D G C D G', {
    swing: 0.12, pluck: '0.2.1.3.0.2.1.3.', bass: '1...2...1...2...', shaker: 'x.xxx.xxx.xxx.xx', knock: 'x...x...x...x...',
    tune: 'D5 - G5 B5 - G5 D5 - | E5 - G5 C6 - G5 E5 - | D5 - B4 D5 G5 - B5 - | A5 - F#5 - D5 - - - | E5 - G5 B5 - G5 E5 - | C5 E5 G5 - E5 - C5 - | D5 - F#5 A5 C6 - A5 - | B5 - G5 - - - . . | C6 - G5 E5 G5 - C6 - | B5 - G5 D5 G5 - B5 - | A5 - E5 C5 E5 - A5 - | F#5 - A5 - D6 - - - | B5 - G5 D5 G5 B5 D6 - | C6 - G5 - E5 G5 C6 - | A5 B5 A5 F#5 D5 - F#5 - | G5 - - - G5 - - -',
    answer: `${REST} | . . . . . . C6 E6 | ${REST} | . . D6 F#6 A6 - . . | ${REST} | ${REST} | ${REST} | . . G5 B5 D6 G6 - - | ${REST} | ${REST} | ${REST} | ${REST} | ${REST} | ${REST} | ${REST} | . . D6 G6 - D6 G6 -`,
  }),
};

const s = <T extends Record<string, Sfx>>(x: T) => x;
export const SFX = s({
  tap: { wave: 'triangle', from: 560, to: 720, time: 0.06, gain: 0.2 },
  back: { wave: 'triangle', from: 520, to: 340, time: 0.09, gain: 0.18 },
  nope: { wave: 'triangle', from: 210, to: 160, time: 0.14, gain: 0.22, soft: 900 },
  page: { wave: 'noise', from: 2600, to: 5200, time: 0.12, gain: 0.12, attack: 0.02 },
  step: { wave: 'noise', from: 900, to: 500, time: 0.05, gain: 0.045, vary: 3 },
  snow: { wave: 'noise', from: 2600, to: 1400, time: 0.09, gain: 0.05, vary: 2 },
  plank: { wave: 'triangle', from: 190, to: 130, time: 0.06, gain: 0.12, vary: 2 },
  hacken: { wave: 'noise', from: 500, to: 180, time: 0.13, gain: 0.34, vary: 2, gap: 0.05, and: { wave: 'triangle', from: 150, to: 70, time: 0.1, gain: 0.3, gap: 0.05 } },
  saeen: { wave: 'triangle', from: 700, to: 420, time: 0.07, gain: 0.14, vary: 3, gap: 0.04, and: { wave: 'noise', from: 3000, to: 1800, time: 0.06, gain: 0.05 } },
  giessen: { wave: 'noise', from: 2400, to: 900, time: 0.28, gain: 0.14, attack: 0.03, gap: 0.08, vary: 1, and: { wave: 'sine', from: 900, to: 1300, time: 0.12, gain: 0.05, vary: 3, gap: 0.08 } },
  ernten: { wave: 'triangle', from: 330, to: 760, time: 0.1, gain: 0.2, vary: 1, gap: 0.05, and: { wave: 'noise', from: 1800, to: 3400, time: 0.07, gain: 0.1 } },
  gain: { wave: 'triangle', from: 880, time: 0.12, gain: 0.12, arp: [0, 7], gap: 0.06, echo: 0.2 },
  chop: { wave: 'noise', from: 1300, to: 380, time: 0.07, gain: 0.3, vary: 1.5, and: { wave: 'triangle', from: 240, to: 110, time: 0.08, gain: 0.3 } },
  clink: { wave: 'triangle', from: 1500, to: 1100, time: 0.09, gain: 0.14, vary: 2, echo: 0.3, and: { wave: 'noise', from: 1500, to: 600, time: 0.06, gain: 0.2 } },
  fall: { wave: 'noise', from: 900, to: 160, time: 0.6, gain: 0.3, attack: 0.05, and: { wave: 'sine', from: 120, to: 45, time: 0.5, gain: 0.35 } },
  crumble: { wave: 'noise', from: 700, to: 200, time: 0.3, gain: 0.34, and: { wave: 'triangle', from: 170, to: 60, time: 0.2, gain: 0.3 } },
  rustle: { wave: 'noise', from: 3600, to: 2000, time: 0.14, gain: 0.13, attack: 0.02, vary: 2 },
  cast: { wave: 'noise', from: 700, to: 3200, time: 0.2, gain: 0.12, attack: 0.06 },
  splash: { wave: 'noise', from: 1400, to: 400, time: 0.26, gain: 0.2, and: { wave: 'sine', from: 500, to: 180, time: 0.14, gain: 0.16 } },
  bite: { wave: 'square', from: 784, time: 0.26, gain: 0.09, arp: [0, 5, 0, 5], soft: 2600 },
  reel: { wave: 'triangle', from: 420, to: 560, time: 0.07, gain: 0.08, gap: 0.09 },
  lost: { wave: 'triangle', from: 440, time: 0.4, gain: 0.18, arp: [0, -3, -7], echo: 0.3 },
  landed: { wave: 'triangle', from: 587, time: 0.6, gain: 0.24, arp: [0, 4, 7, 12, 16], echo: 0.5 },
  open: { wave: 'triangle', from: 392, time: 0.12, gain: 0.16, arp: [0, 5] },
  miau: { wave: 'triangle', from: 620, to: 880, time: 0.3, gain: 0.16, vibrato: 0.05, vary: 1, echo: 0.2, soft: 2400 },
  schnurr: { wave: 'sawtooth', from: 62, to: 70, time: 0.7, gain: 0.16, soft: 420, vibrato: 0.35, attack: 0.08 },
  hauruck: { wave: 'noise', from: 420, to: 140, time: 0.24, gain: 0.34, and: { wave: 'triangle', from: 120, to: 60, time: 0.22, gain: 0.36 } },
  leiter: { wave: 'triangle', from: 330, time: 0.4, gain: 0.2, arp: [0, -2, -5, -7], echo: 0.4 },
  erz: { wave: 'triangle', from: 1175, time: 0.3, gain: 0.16, arp: [0, 5, 12], echo: 0.5, and: { wave: 'noise', from: 900, to: 260, time: 0.18, gain: 0.24 } },
  fund: { wave: 'triangle', from: 494, time: 0.6, gain: 0.22, arp: [0, 5, 9, 12], echo: 0.6 },
  kichern: { wave: 'square', from: 1047, time: 0.34, gain: 0.06, arp: [0, 4, 0, 4, 7, 4], soft: 3000, vary: 3, echo: 0.3 },
  kracks: { wave: 'noise', from: 2200, to: 500, time: 0.12, gain: 0.3, and: { wave: 'square', from: 700, to: 1100, time: 0.12, gain: 0.07, soft: 2400 } },
  aua: { wave: 'triangle', from: 520, to: 260, time: 0.2, gain: 0.26, and: { wave: 'noise', from: 600, to: 200, time: 0.12, gain: 0.24 } },
  truhe: { wave: 'triangle', from: 440, time: 0.9, gain: 0.24, arp: [0, 4, 7, 9, 12, 16], echo: 0.6, and: { wave: 'noise', from: 300, to: 900, time: 0.25, gain: 0.14 } },
  tropf: { wave: 'sine', from: 1500, to: 800, time: 0.09, gain: 0.05, vary: 6, echo: 0.8 },
  taste: { wave: 'triangle', from: 523, time: 0.5, gain: 0.2, echo: 0.5 },
  standuhr: { wave: 'sine', from: 330, time: 1.2, gain: 0.24, arp: [0, -4, -2, -9], echo: 0.6 },
  tick: { wave: 'triangle', from: 1200, to: 900, time: 0.03, gain: 0.035 },
  knister: { wave: 'noise', from: 2600, to: 900, time: 0.04, gain: 0.07, vary: 5 },
  sofa: { wave: 'noise', from: 500, to: 200, time: 0.3, gain: 0.12, attack: 0.05 },
  glocke: { wave: 'triangle', from: 880, time: 1.4, gain: 0.2, arp: [0, 7, 0, 7, 12], echo: 0.7 },
  idee: { wave: 'triangle', from: 784, time: 0.5, gain: 0.18, arp: [0, 7, 12, 16], echo: 0.5 },
  door: { wave: 'triangle', from: 988, time: 0.4, gain: 0.14, arp: [0, -4], echo: 0.5 },
  buy: { wave: 'triangle', from: 659, time: 0.22, gain: 0.2, arp: [0, 5, 9], echo: 0.3 },
  coins: { wave: 'square', from: 1319, time: 0.16, gain: 0.06, arp: [0, 5], echo: 0.3, gap: 0.05 },
  drop: { wave: 'triangle', from: 260, to: 170, time: 0.09, gain: 0.25 },
  eat: { wave: 'noise', from: 1500, to: 700, time: 0.08, gain: 0.2, and: { wave: 'triangle', from: 300, to: 520, time: 0.16, gain: 0.16 } },
  cook: { wave: 'noise', from: 3500, to: 2400, time: 0.6, gain: 0.12, attack: 0.05, and: { wave: 'triangle', from: 523, time: 0.5, gain: 0.18, arp: [0, 4, 7, 9], echo: 0.4 } },
  place: { wave: 'triangle', from: 200, to: 120, time: 0.1, gain: 0.32, and: { wave: 'noise', from: 800, to: 300, time: 0.08, gain: 0.16 } },
  gift: { wave: 'triangle', from: 698, time: 0.4, gain: 0.18, arp: [0, 4, 7, 11], echo: 0.5 },
  heart: { wave: 'triangle', from: 523, time: 0.7, gain: 0.24, arp: [0, 4, 7, 11, 14], echo: 0.6 },
  goal: { wave: 'triangle', from: 523, time: 0.55, gain: 0.24, arp: [0, 7, 4, 12], echo: 0.5 },
  level: { wave: 'triangle', from: 440, time: 0.7, gain: 0.22, arp: [0, 3, 7, 10, 12, 15], echo: 0.6 },
  wish: { wave: 'triangle', from: 392, time: 1.8, gain: 0.28, arp: [0, 4, 7, 11, 12, 16, 19, 24], echo: 0.8, and: { wave: 'noise', from: 400, to: 4200, time: 1.4, gain: 0.1, attack: 0.5 } },
  built: { wave: 'triangle', from: 262, time: 0.7, gain: 0.26, arp: [0, 0, 7, 0, 7, 12], echo: 0.3 },
  sleep: { wave: 'sine', from: 523, time: 1.6, gain: 0.24, arp: [0, -3, -5, -8, -12], echo: 0.7 },
  morning: { wave: 'triangle', from: 392, time: 0.9, gain: 0.2, arp: [0, 5, 9, 12, 9, 12], echo: 0.6 },
  summ: { wave: 'sawtooth', from: 190, to: 240, time: 0.9, gain: 0.06, soft: 900, vibrato: 0.12, attack: 0.1, vary: 2 },
  piep: { wave: 'square', from: 1568, time: 0.4, gain: 0.05, arp: [0, 5, 0, 5], soft: 3600, vary: 2, echo: 0.2 },
  quietsch: { wave: 'sawtooth', from: 700, to: 1250, time: 0.34, gain: 0.09, soft: 2600, vibrato: 0.06, attack: 0.04, echo: 0.2 },
  platsch: { wave: 'noise', from: 900, to: 220, time: 0.55, gain: 0.34, and: { wave: 'sine', from: 260, to: 70, time: 0.3, gain: 0.3 } },
  klick: { wave: 'noise', from: 5200, to: 1800, time: 0.05, gain: 0.3, and: { wave: 'triangle', from: 1760, time: 0.5, gain: 0.12, arp: [0, 12], echo: 0.6 } },
  schnee: { wave: 'noise', from: 2400, to: 500, time: 0.14, gain: 0.26, vary: 3, and: { wave: 'triangle', from: 300, to: 160, time: 0.09, gain: 0.2 } },
  bird: { wave: 'sine', from: 2300, time: 0.3, gain: 0.035, arp: [0, 4, 2, 5], vary: 5, echo: 0.6 },
  cricket: { wave: 'square', from: 4100, time: 0.24, gain: 0.006, arp: [0, -12, 0, -12, 0, -12], soft: 6000 },
  rain: { wave: 'noise', from: 3600, to: 2600, time: 0.16, gain: 0.022, attack: 0.05, vary: 5, gap: 0.03 },
  wind: { wave: 'noise', from: 380, to: 700, time: 2.2, gain: 0.07, attack: 0.9, vary: 3 },
  wave: { wave: 'noise', from: 500, to: 1100, time: 2.6, gain: 0.06, attack: 1.1 },
});
export type Sound = keyof typeof SFX;
export const play = (audio: Audio, name: Sound, pitch = 0) => audio.sfx(SFX[name], pitch);

const CALLS: Record<AnimalId, Sfx> = {
  huhn: { wave: 'square', from: 620, time: 0.3, gain: 0.07, arp: [0, 0, 0, 7], soft: 2200, vary: 2 }, ente: { wave: 'sawtooth', from: 330, to: 250, time: 0.16, gain: 0.12, soft: 1500, vary: 2 },
  schaf: { wave: 'sawtooth', from: 360, to: 310, time: 0.45, gain: 0.1, soft: 1300, vibrato: 0.09, vary: 1.5 }, kuh: { wave: 'sawtooth', from: 130, to: 165, time: 0.7, gain: 0.18, soft: 600, attack: 0.12, vary: 1 }, schwein: { wave: 'sawtooth', from: 170, to: 120, time: 0.14, gain: 0.18, soft: 800, vibrato: 0.2, vary: 2 },
};
export const call = (audio: Audio, kind: AnimalId, young: boolean) => audio.sfx(CALLS[kind], young ? 9 : 0);

export type Voice = PersonId | 'otto' | 'kruemel';
const VOICE: Record<Voice, Sfx> = {
  otto: { wave: 'triangle', from: 210, to: 260, time: 0.07, gain: 0.22, vary: 4, gap: 0.06 }, kruemel: { wave: 'triangle', from: 700, to: 900, time: 0.08, gain: 0.08, vary: 4, gap: 0.12 },
  wilma: { wave: 'triangle', from: 520, to: 470, time: 0.06, gain: 0.13, vary: 2.5, gap: 0.06 }, bruno: { wave: 'triangle', from: 170, to: 150, time: 0.08, gain: 0.26, vary: 2, gap: 0.07 }, balduin: { wave: 'square', from: 230, to: 210, time: 0.05, gain: 0.07, soft: 1200, vary: 2, gap: 0.06 },
  grabo: { wave: 'triangle', from: 250, to: 200, time: 0.08, gain: 0.2, vary: 3, gap: 0.075 }, gerlinde: { wave: 'square', from: 440, to: 390, time: 0.05, gain: 0.06, soft: 1700, vary: 2, gap: 0.055 }, ottilie: { wave: 'triangle', from: 600, to: 720, time: 0.05, gain: 0.13, vary: 4, gap: 0.05 }, eulalia: { wave: 'sine', from: 390, to: 440, time: 0.09, gain: 0.2, vary: 2, gap: 0.08 },
};
export const speak = (audio: Audio, id: Voice) => audio.sfx(VOICE[id]);
