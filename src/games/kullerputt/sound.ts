import type { Audio, Sfx, Song, Track } from '@kit/audio';
import type { WorldId } from './sim/course';

const CHORDS: Record<string, [bass: string, tones: string[]]> = {
  C: ['C2', ['G3', 'C4', 'E4', 'G4']], F: ['F2', ['A3', 'C4', 'F4', 'A4']], G: ['G2', ['G3', 'B3', 'D4', 'G4']], Am: ['A2', ['A3', 'C4', 'E4', 'A4']], Dm: ['D2', ['A3', 'D4', 'F4', 'A4']], Em: ['E2', ['G3', 'B3', 'E4', 'G4']],
  D: ['D2', ['A3', 'D4', 'F#4', 'A4']], A: ['A1', ['A3', 'C#4', 'E4', 'A4']], Bm: ['B1', ['F#3', 'B3', 'D4', 'F#4']], E: ['E2', ['G#3', 'B3', 'E4', 'G#4']], Bb: ['Bb1', ['F3', 'Bb3', 'D4', 'F4']], Gm: ['G2', ['G3', 'Bb3', 'D4', 'G4']], Eb: ['Eb2', ['G3', 'Bb3', 'Eb4', 'G4']], Cm: ['C2', ['G3', 'C4', 'Eb4', 'G4']], Ab: ['Ab1', ['Ab3', 'C4', 'Eb4', 'Ab4']], B: ['B1', ['F#3', 'B3', 'D#4', 'F#4']],
};
const rep = (p: string) => p.split('').map((c) => (c === 'x' ? 'x' : '.')).join(' ');

/** Plucky little arrangement: bass, off-beat chords, arpeggio, tune and brushes. */
function song(bpm: number, chords: string, tune: string, o: { swing?: number; bass: string; chop: string; arp: string; drums: [string, string, string]; lead?: OscillatorType; soft?: number }): Song {
  const bars = chords.split(' ').map((c) => CHORDS[c]), fill = (p: string, f: (n: number, b: (typeof bars)[number]) => string) => bars.map((b) => p.split('').map((ch) => (ch === '.' || ch === '-' ? ch : f(Number(ch), b))).join(' ')).join(' ');
  const up = (n: string, k = 1) => n.replace(/\d$/, (d) => String(Number(d) + k));
  const tracks: Track[] = [
    { voice: 'triangle', notes: fill(o.bass, (n, [b, t]) => (n === 1 ? b : n === 2 ? up(b) : up(t[0], -1))), gain: 0.32, length: 0.7, soft: 800 },
    { voice: 'triangle', notes: fill(o.chop, (_n, [, t]) => `${t[1]}+${t[2]}+${t[3]}`), gain: 0.1, length: 0.45, soft: 1900 },
    { voice: 'sine', notes: fill(o.arp, (n, [, t]) => up(t[n])), gain: 0.06, length: 0.6, echo: 0.4 },
    { voice: o.lead ?? 'triangle', notes: tune, steps: 2, gain: 0.15, length: 0.86, soft: o.soft ?? 3000, echo: 0.35, attack: 0.012 },
    { voice: 'kick', notes: rep(o.drums[0]), gain: 0.3 }, { voice: 'snare', notes: rep(o.drums[1]), gain: 0.07 }, { voice: 'hat', notes: rep(o.drums[2]), gain: 0.04 },
  ];
  return { bpm, swing: o.swing, tracks };
}
export const SONGS: Record<WorldId | 'menu', Song> = {
  menu: song(92, 'C Am F G C Am Dm G', 'E5 - G5 E5 C5 - D5 - | E5 - C5 A4 - - - - | F5 - A5 F5 C5 - D5 E5 | D5 - B4 G4 - - - - | E5 - G5 E5 C5 - D5 - | E5 - A5 - G5 E5 C5 - | D5 - F5 E5 D5 C5 A4 - | G4 - B4 D5 G5 - - -',
    { swing: 0.3, bass: '1.......3.......', chop: '....0.......0...', arp: '0...2...1...3...', drums: ['x.......x.......', '....x.......x...', 'x...x.x.x...x.x.'] }),
  wiese: song(112, 'C G Am F C G F G', 'G4 - C5 - E5 D5 C5 - | D5 - B4 - G4 - - - | A4 - C5 - E5 - D5 C5 | A4 - C5 - F5 - - - | G5 - E5 - C5 D5 E5 - | D5 - G5 - B4 - D5 - | C5 - A4 - F4 A4 C5 - | B4 - D5 - G5 - - -',
    { swing: 0.22, bass: '1...3...1...3...', chop: '..0...0...0...0.', arp: '0.1.2.1.3.1.2.1.', drums: ['x.......x.x.....', '....x.......x...', 'x.x.x.x.x.x.x.xx'] }),
  zucker: song(124, 'F Bb C F Dm Gm C C', 'C5 F5 A5 - G5 F5 - - | D5 F5 Bb5 - A5 G5 - - | E5 G5 C5 - E5 - G5 - | A5 - F5 - C5 - - - | F5 A5 D5 - F5 E5 D5 - | G5 - D5 - Bb4 - D5 - | C5 E5 G5 - E5 C5 - - | Bb4 - G4 - C5 - - -',
    { swing: 0.12, bass: '1..1..3.1..1..3.', chop: '..0...0...0..00.', arp: '3210321032103210', drums: ['x...x...x...x...', '....x.......x.x.', '..x...x...x...x.'], lead: 'square', soft: 1700 }),
  lagune: song(104, 'D G D A Bm G A D', 'F#5 - - E5 D5 - A4 - | B4 - D5 - G5 - - - | F#5 - - E5 D5 - F#5 - | E5 - C#5 - A4 - - - | D5 - - C#5 B4 - F#4 - | G4 - B4 - D5 - G5 - | F#5 E5 - C#5 - E5 - - | D5 - - - . . . .',
    { swing: 0.1, bass: '1..1..3...1.3...', chop: '...0..0....0..0.', arp: '0..1..2..3..2.1.', drums: ['x..x..x...x.x...', '......x.......x.', 'x.xxx.x.x.xxx.x.'] }),
  spuk: song(96, 'Am Am Dm E Am F Dm E', 'A4 - E5 - D#5 - E5 - | C5 - A4 - - - - - | F5 - D5 - A4 - D5 - | E5 - G#4 - B4 - - - | A4 - C5 - E5 - A5 - | G5 F5 - C5 - A4 - - | D5 - F5 - E5 D5 - C5 | B4 - G#4 - E4 - - -',
    { swing: 0.34, bass: '1.....2.3.....2.', chop: '....0.......0.0.', arp: '0...3...2...1...', drums: ['x.........x.....', '....x.......x..x', 'x..xx..xx..xx..x'], soft: 2200 }),
  frost: song(108, 'Em C G D Em C Am D', 'B4 - E5 - G5 - F#5 - | E5 - C5 - G4 - - - | D5 - G5 - B5 - A5 - | F#5 - D5 - A4 - - - | G5 - F#5 E5 - B4 - - | C5 - E5 - G5 - - E5 | A4 - C5 E5 - A5 G5 - | F#5 - - - D5 - - -',
    { swing: 0.08, bass: '1...2...1...2...', chop: '..0.....0.0.....', arp: '0123210301232103', drums: ['x.......x.......', '....x.......x...', 'xxx.xxx.xxx.xxx.'], lead: 'sine' }),
  // A little fairground organ, round and round.
  rummel: song(138, 'C G C G F C G C', 'E5 - G5 - C6 - G5 E5 | D5 - G5 - B5 - G5 - | E5 - G5 - C6 - E6 - | D6 - B5 - G5 - - - | A5 - C6 - F5 - A5 - | G5 - E5 - C5 - E5 - | D5 - F5 - B4 D5 F5 - | E5 C5 - - C5 - - -',
    { swing: 0.2, bass: '1...3...1...3...', chop: '..0.0.....0.0...', arp: '0.1.2.3.2.1.0.1.', drums: ['x.......x.......', '....x..x....x...', 'x.x.x.x.x.x.x.x.'], lead: 'square', soft: 1900 }),
  sterne: song(116, 'Am F C G Am F Dm E', 'E5 - - A5 - - G5 - | F5 - - C5 - - A4 - | G5 - - E5 - - C5 - | D5 - - B4 - - G4 - | C5 - E5 - A5 - C5 - | A4 - F5 - E5 - C5 - | D5 - F5 - A5 - F5 - | E5 - G#5 - B5 - - -',
    { bass: '1.1.2.1.1.1.2.1.', chop: '......0.......0.', arp: '0231023102310231', drums: ['x...x...x...x...', '....x.......x...', '..x...x...x...x.'], lead: 'sine' }),
  spiel: song(120, 'G Em C D G Bm C D', 'D5 G5 - B4 D5 - G4 - | B4 E5 - G4 B4 - E4 - | C5 E5 G5 - E5 - C5 - | D5 - F#5 - A5 - - - | G5 - F#5 G5 D5 - B4 - | F#5 - D5 - B4 - - - | E5 G5 - E5 C5 - A4 - | F#5 E5 D5 - G5 - - -',
    { swing: 0.16, bass: '1...3...1...3.3.', chop: '..0...0...0...0.', arp: '0.2.1.3.0.2.1.3.', drums: ['x.....x.x.......', '....x.......x...', 'x.xxx.x.x.xxx.xx'], lead: 'sine', soft: 2600 }),
  schloss: song(100, 'D A Bm G D G A D', 'D5 - F#5 A5 - G5 F#5 - | E5 - C#5 A4 - B4 C#5 - | D5 - F#5 B5 - A5 F#5 - | G5 F#5 E5 D5 B4 - - - | A5 - F#5 D5 F#5 - A5 - | B5 - G5 D5 G5 - B5 - | A5 G5 F#5 E5 C#5 - E5 - | D5 - - F#5 D5 - - -',
    { bass: '1...3.1.2...3...', chop: '....0..0....0..0', arp: '0.1.2.3.2.1.2.3.', drums: ['x.......x..x....', '....x.......x.xx', 'x...x...x...x...'], soft: 2800 }),
};

const s = <T extends Record<string, Sfx>>(x: T) => x;
export const SFX = s({
  tap: { wave: 'triangle', from: 560, to: 760, time: 0.07, gain: 0.24 },
  back: { wave: 'triangle', from: 520, to: 340, time: 0.09, gain: 0.22 },
  nope: { wave: 'square', from: 180, to: 140, time: 0.13, gain: 0.09, soft: 900 },
  stretch: { wave: 'triangle', from: 240, to: 270, time: 0.045, gain: 0.09, gap: 0.03 },
  putt: { wave: 'triangle', from: 420, to: 190, time: 0.09, gain: 0.36, and: { wave: 'noise', from: 2600, to: 900, time: 0.05, gain: 0.34 } },
  swing: { wave: 'noise', from: 500, to: 2600, time: 0.2, gain: 0.16, attack: 0.03 },
  wall: { wave: 'sine', from: 330, to: 210, time: 0.08, gain: 0.3, vary: 1.2, gap: 0.05, and: { wave: 'noise', from: 1500, to: 700, time: 0.035, gain: 0.2, gap: 0.05 } },
  land: { wave: 'sine', from: 210, to: 90, time: 0.12, gain: 0.32, gap: 0.08 },
  boing: { wave: 'sine', from: 240, to: 760, time: 0.26, gain: 0.32, vibrato: 0.1, echo: 0.2, and: { wave: 'triangle', from: 480, to: 1200, time: 0.12, gain: 0.12 } },
  bonk: { wave: 'triangle', from: 260, to: 130, time: 0.12, gain: 0.32, vary: 1 },
  boost: { wave: 'sawtooth', from: 220, to: 1100, time: 0.36, gain: 0.1, soft: 2400, echo: 0.3 },
  jump: { wave: 'noise', from: 500, to: 4200, time: 0.4, gain: 0.26, and: { wave: 'sine', from: 260, to: 980, time: 0.35, gain: 0.24 } },
  portal: { wave: 'sine', from: 980, to: 240, time: 0.4, gain: 0.2, vibrato: 0.12, echo: 0.6, and: { wave: 'triangle', from: 330, time: 0.4, gain: 0.12, arp: [0, 7, 12, 19] } },
  rail: { wave: 'noise', from: 700, to: 2800, time: 0.7, gain: 0.2, attack: 0.1, and: { wave: 'triangle', from: 300, to: 900, time: 0.6, gain: 0.12 } },
  load: { wave: 'square', from: 160, time: 0.8, gain: 0.07, arp: [0, 2, 4, 5, 7, 9, 11, 12], soft: 1500 },
  boom: { wave: 'sine', from: 170, to: 40, time: 0.45, gain: 0.55, and: { wave: 'noise', from: 1200, to: 120, time: 0.42, gain: 0.42 } },
  coin: { wave: 'triangle', from: 988, time: 0.26, gain: 0.2, arp: [0, 5, 12], echo: 0.4 },
  bag: { wave: 'triangle', from: 660, time: 0.3, gain: 0.22, arp: [0, 4, 9, 12], echo: 0.4, and: { wave: 'noise', from: 2400, to: 5200, time: 0.14, gain: 0.1 } },
  hopp: { wave: 'triangle', from: 240, to: 900, time: 0.28, gain: 0.3, vibrato: 0.12 },
  halt: { wave: 'sine', from: 420, to: 90, time: 0.2, gain: 0.36, and: { wave: 'noise', from: 700, to: 200, time: 0.12, gain: 0.2 } },
  kurs: { wave: 'triangle', from: 523, time: 0.32, gain: 0.24, arp: [0, 12, 7, 19], echo: 0.5, and: { wave: 'noise', from: 900, to: 3600, time: 0.25, gain: 0.12 } },
  bell: { wave: 'triangle', from: 880, time: 0.9, gain: 0.26, arp: [0, 0, 7], echo: 0.6, and: { wave: 'sine', from: 1760, to: 1750, time: 0.7, gain: 0.12 } },
  lip: { wave: 'triangle', from: 700, time: 0.24, gain: 0.18, arp: [0, -3, 1, -5] },
  cup: { wave: 'sine', from: 620, to: 180, time: 0.16, gain: 0.4, and: { wave: 'triangle', from: 310, time: 0.4, gain: 0.2, arp: [0, -4, 0, -5, -7] } },
  splash: { wave: 'noise', from: 1500, to: 380, time: 0.5, gain: 0.34, and: { wave: 'sine', from: 520, to: 120, time: 0.3, gain: 0.22 } },
  fall: { wave: 'sine', from: 760, to: 160, time: 0.5, gain: 0.2, vibrato: 0.04 },
  back2: { wave: 'triangle', from: 440, time: 0.2, gain: 0.14, arp: [0, 7] },
  note: { wave: 'triangle', from: 392, to: 392, time: 0.5, gain: 0.26, echo: 0.4, and: { wave: 'sine', from: 784, to: 784, time: 0.3, gain: 0.1 } },
  click: { wave: 'square', from: 300, to: 620, time: 0.09, gain: 0.12, soft: 2000 },
  gate: { wave: 'triangle', from: 392, time: 0.5, gain: 0.24, arp: [0, 4, 7, 12], echo: 0.4, and: { wave: 'noise', from: 900, to: 300, time: 0.35, gain: 0.2 } },
  toot: { wave: 'square', from: 622, time: 0.32, gain: 0.07, soft: 1800, arp: [0, 0, 0] },
  slow: { wave: 'sine', from: 330, to: 196, time: 0.5, gain: 0.16, echo: 0.4 },
  star: { wave: 'triangle', from: 660, time: 0.3, gain: 0.24, arp: [0, 7, 12], echo: 0.5 },
  good: { wave: 'triangle', from: 523, time: 0.7, gain: 0.24, arp: [0, 4, 7, 12], echo: 0.5 },
  ace: { wave: 'triangle', from: 523, time: 1.3, gain: 0.28, arp: [0, 4, 7, 12, 7, 12, 16, 19, 24], echo: 0.7, and: { wave: 'square', from: 262, time: 1.1, gain: 0.05, arp: [0, 0, 7, 7, 12, 12], soft: 1800 } },
  crank: { wave: 'square', from: 200, time: 0.5, gain: 0.08, arp: [0, 1, 0, 1, 0, 1], soft: 1200 },
  prize: { wave: 'triangle', from: 440, time: 0.9, gain: 0.26, arp: [0, 5, 9, 12, 17, 21, 24], echo: 0.6 },
  sad: { wave: 'triangle', from: 440, time: 1, gain: 0.22, arp: [0, -2, -4, -7, -12], echo: 0.5 },
});
export type Sound = keyof typeof SFX;
export const play = (a: Audio, name: Sound, pitch = 0) => a.sfx(SFX[name], pitch);
