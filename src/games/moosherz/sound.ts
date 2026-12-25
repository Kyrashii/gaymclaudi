import type { Audio, Sfx, Song, Track } from '@kit/audio';

const CHORDS: Record<string, [bass: string, tones: string[]]> = {
  C: ['C2', ['G3', 'C4', 'E4', 'G4']], D: ['D2', ['F#3', 'A3', 'D4', 'F#4']], Dm: ['D2', ['A3', 'D4', 'F4', 'A4']], Em: ['E2', ['G3', 'B3', 'E4', 'G4']], F: ['F2', ['A3', 'C4', 'F4', 'A4']], G: ['G1', ['G3', 'B3', 'D4', 'G4']], Am: ['A1', ['A3', 'C4', 'E4', 'A4']],
  Bb: ['Bb1', ['Bb3', 'D4', 'F4', 'Bb4']], Bm: ['B1', ['F#3', 'B3', 'D4', 'F#4']], A: ['A1', ['A3', 'C#4', 'E4', 'A4']], E: ['E2', ['G#3', 'B3', 'E4', 'G#4']], Gm: ['G1', ['G3', 'Bb3', 'D4', 'G4']], Cm: ['C2', ['G3', 'C4', 'Eb4', 'G4']], Ab: ['G#1', ['G#3', 'C4', 'Eb4', 'G#4']], Eb: ['Eb2', ['G3', 'Bb3', 'Eb4', 'G4']], Fm: ['F2', ['G#3', 'C4', 'F4', 'G#4']],
};
interface Parts { swing?: number; bass: string; arp: string; drums?: [kick: string, snare: string, hat: string]; lead?: OscillatorType; soft?: number; hot?: string; second?: string }
/** Bass, pad and arpeggio follow a chord line; the tune is written by hand in eighths. */
function song(bpm: number, chords: string, tune: string, o: Parts): Song {
  const bars = chords.split(' ').map((c) => CHORDS[c]), up = (n: string) => n.replace(/\d$/, (d) => String(Number(d) + 1));
  const fill = (pattern: string, f: (n: number, bar: (typeof bars)[number]) => string) => bars.map((b) => pattern.split('').map((ch) => (ch === '.' || ch === '-' ? ch : f(Number(ch), b))).join(' ')).join(' ');
  const tracks: Track[] = [
    { voice: 'triangle', notes: fill(o.bass, (n, [b, t]) => (n === 3 ? t[0] : n === 2 ? up(b) : b)), gain: 0.32, length: 0.85, soft: 700 },
    { voice: 'triangle', notes: bars.map(([, t]) => `${t[0]}+${t[1]}+${t[2]} - - -`).join(' '), steps: 1, gain: 0.12, attack: 0.25, length: 1.05, soft: 1300 },
    { voice: 'square', notes: fill(o.arp, (n, [, t]) => t[n]), gain: 0.04, length: 0.7, soft: 2000, echo: 0.35 },
    { voice: o.lead ?? 'triangle', notes: tune, steps: 2, gain: o.lead === 'square' ? 0.07 : 0.16, length: 0.92, soft: o.soft ?? 3200, echo: 0.4, attack: 0.015 },
  ];
  if (o.second) tracks.push({ voice: 'sine', notes: o.second, steps: 2, gain: 0.08, length: 0.95, attack: 0.04, echo: 0.4 });
  if (o.drums) { const [k, s, h] = o.drums, rep = (p: string) => p.split('').map((c) => (c === 'x' ? 'x' : '.')).join(' '); tracks.push({ voice: 'kick', notes: rep(k), gain: 0.4 }, { voice: 'snare', notes: rep(s), gain: 0.11 }, { voice: 'hat', notes: rep(h), gain: 0.05 }); }
  if (o.hot) tracks.push({ voice: 'square', notes: fill(o.hot, (n, [, t]) => up(t[n])), gain: 0.045, length: 0.5, soft: 3000, echo: 0.3 });
  return { bpm, swing: o.swing, tracks };
}

export const SONGS = {
  /** Title, grandma's room and everything soft. */
  linde: song(76, 'C Em F G Am F Dm G',
    'E5 - - G5 - E5 C5 - | B4 - - D5 E5 - - - | A4 - C5 - F5 - E5 C5 | D5 - - - B4 - G4 - | C5 - - E5 - A5 G5 - | F5 - E5 C5 A4 - - - | D5 - F5 - E5 - D5 A4 | B4 - D5 - G4 - - -',
    { swing: 0.2, bass: '1.....3.2...3...', arp: '0.1.2.3.2.1.2.1.' }),
  dorf: song(104, 'F C Dm Bb F C Bb C',
    'A4 C5 F5 - E5 D5 C5 - | G4 C5 E5 - D5 C5 G4 - | F4 A4 D5 - C5 A4 F4 - | D5 - C5 Bb4 - F4 Bb4 - | A4 C5 F5 - G5 A5 G5 F5 | E5 - C5 - G5 - E5 - | D5 F5 D5 Bb4 C5 D5 Bb4 - | C5 - - - E5 - G5 -',
    { swing: 0.22, bass: '1...3...2...3...', arp: '0.12..1.0.12..1.', drums: ['x.......x.......', '....x.......x...', 'x.x.x.x.x.x.x.xx'] }),
  /** Out in the valley: a tune to walk to. */
  tal: song(122, 'G D Em C G D C D G D Em C Am C D D',
    'G4 - B4 - D5 - G5 F#5 | E5 - D5 - A4 - - - | G4 - B4 - E5 - F#5 G5 | E5 - D5 - C5 - - B4 | B4 - D5 - G5 - A5 B5 | A5 - F#5 - D5 - - - | E5 - G5 - E5 - C5 E5 | D5 - - - A4 - D5 - | B5 - A5 G5 D5 - G5 - | A5 - G5 F#5 D5 - - - | G5 - F#5 E5 B4 - E5 - | G5 - E5 - C5 - - - | C5 - E5 - A5 - G5 E5 | G5 - E5 C5 E5 - G5 - | F#5 - - G5 A5 - F#5 - | D5 - - - . . . .',
    { bass: '1..1..2.1..1.2.3', arp: '0121321201213212', drums: ['x.....x.x.......', '....x.......x..x', 'x.xxx.xxx.xxx.xx'] }),
  schnee: song(92, 'Em C G D Em Am C D',
    'B4 - E5 - G5 - F#5 E5 | G5 - - E5 C5 - - - | D5 - G5 - B5 - A5 G5 | A5 - - F#5 D5 - - - | E5 - G5 - B5 - G5 E5 | C5 - E5 - A5 - - G5 | G5 - E5 - C5 - E5 G5 | F#5 - - - D5 - B4 -',
    { bass: '1.......2...3...', arp: '3.2.1.2.3.2.1.0.', lead: 'sine', drums: ['x.........x.....', '........x.......', 'x...x...x...x.x.'] }),
  /** Down below. */
  tief: song(88, 'Am Am F E Am C Dm E',
    'A4 - - C5 - - E5 - | D5 - C5 - B4 - A4 - | A4 - - C5 - - F5 - | E5 - - - B4 - - - | C5 - E5 - A5 - G5 E5 | G5 - - E5 C5 - - - | D5 - F5 - A5 - F5 D5 | E5 - - G#4 B4 - - -',
    { swing: 0.18, bass: '1..1....2.....3.', arp: '0..2..1..3..2.1.', drums: ['x.......x..x....', '............x...', '..x...x...x...x.'] }),
  dorn: song(100, 'Dm Bb Gm A Dm F Gm A',
    'D5 - A4 - F5 - E5 D5 | D5 - - Bb4 F4 - Bb4 - | G4 - Bb4 - D5 - G5 F5 | E5 - C#5 - A4 - - - | A4 - D5 - F5 - A5 G5 | F5 - - C5 A4 - C5 - | Bb4 - D5 - G5 - F5 D5 | C#5 - E5 - A5 - - -',
    { bass: '1.1...2.1.1...3.', arp: '0.2.1.3.0.2.1.3.', drums: ['x..x....x..x....', '....x.......x...', 'x.x.x.xxx.x.x.xx'] }),
  /** Fights in a dream: the lullaby, but wide awake. */
  traum: song(138, 'F Am Dm Bb F Am Bb C',
    'C5 - F5 A5 - G5 F5 C5 | E5 - A5 - E5 - C5 - | D5 - F5 A5 - G5 F5 D5 | F5 - D5 - Bb4 - - - | C5 F5 A5 - C6 - A5 F5 | E5 - A5 G5 E5 - C5 - | D5 - F5 - Bb5 - A5 F5 | G5 - E5 - C5 - - -',
    { swing: 0.14, bass: '1..1..2.1..1.3.2', arp: '0213021302130213', drums: ['x..x....x..x....', '....x.......x...', 'x.xxx.xxx.xxx.xx'], hot: '3...3.2.3...1...' }),
  boss: song(146, 'Am Am F G Am C Dm E',
    'A4 A4 E5 - D5 C5 B4 C5 | A4 A4 G5 - E5 D5 C5 B4 | F5 - C5 A4 F5 E5 C5 A4 | G5 - D5 B4 G5 F5 D5 B4 | A5 - E5 - C5 E5 A5 G5 | G5 - E5 - C5 - E5 G5 | F5 A5 F5 D5 A4 D5 F5 - | E5 - G#5 - B5 - G#5 E5',
    { bass: '1.1.2.1.1.1.2.3.', arp: '0321032103210321', drums: ['x..x..x.x..x..x.', '....x.......x..x', 'xxxxxxxxxxxxxxxx'], hot: '3.2.3.1.3.2.3.1.', lead: 'square', soft: 2400 }),
  /** Above the clouds: light feet, a lot of air below them. */
  wolke: song(112, 'F G Em Am Dm G C C F G Em Am Bb G C C',
    'C5 - F5 - A5 - G5 F5 | D5 - G5 - B5 - - - | B4 - E5 - G5 - B5 A5 | A5 - - G5 E5 - C5 - | D5 - F5 A5 - - G5 F5 | G5 - D5 - B4 - D5 - | E5 - G5 - C6 - B5 G5 | G5 - - - . . . . | A5 - C6 - A5 F5 C5 - | B5 - G5 - D5 - G5 - | G5 - B5 - E5 - G5 - | A5 - E5 - C5 - - - | D5 - F5 - Bb5 - A5 F5 | G5 - B5 - D6 - B5 G5 | C6 - - G5 E5 - G5 - | C5 - - - . . . .',
    { swing: 0.16, bass: '1.....3...2...3.', arp: '0213.213021.3123', lead: 'sine', drums: ['x.........x.....', '........x.......', 'x.x.x.xxx.x.x.x.'], hot: '..3...2...3...1.' }),
  /** Night over the valley: long notes, a glockenspiel far away. */
  nacht: song(72, 'Am F C G Dm Am Bb E',
    'E5 - - - C5 - A4 - | A4 - C5 - F5 - - - | E5 - - G5 - - E5 - | D5 - - - B4 - - - | F5 - - E5 D5 - A4 - | C5 - - - E5 - - - | D5 - - F5 - - D5 - | B4 - - - G#4 - - -',
    { swing: 0.12, bass: '1.......3.......', arp: '0...2...3...2...', lead: 'sine', soft: 2200, second: '. . . . . . E6 - | . . . . . . C6 - | . . . . . . G5 - | . . . . . . D6 - | . . . . . . A5 - | . . . . . . E6 - | . . . . . . F6 - | . . . . . . . .' }),
  /** Two laps, no time to think. */
  rennen: song(158, 'C G Am F C G F G',
    'G5 E5 C5 E5 G5 - A5 - | B5 G5 D5 G5 B5 - - - | C6 B5 A5 E5 A5 - C6 - | A5 F5 C5 F5 A5 - G5 - | E5 G5 C6 G5 E5 - G5 - | D5 G5 B5 G5 D5 - - - | F5 A5 C6 A5 F5 - A5 - | G5 - B5 - D6 - - -',
    { bass: '1.1.3.1.2.1.3.1.', arp: '0213021302130213', lead: 'square', drums: ['x...x...x...x...', '....x.......x.x.', 'x.x.x.x.x.x.x.x.'] }),
  fest: song(116, 'C G Am F C G F G',
    'E5 G5 C6 - B5 A5 G5 - | D5 G5 B5 - A5 G5 D5 - | C5 E5 A5 - G5 E5 C5 - | F5 A5 - G5 F5 E5 D5 C5 | E5 G5 C6 - D6 - C6 B5 | B5 A5 G5 - D5 - G5 - | A5 - G5 F5 E5 F5 A5 - | G5 - B5 - D6 - - -',
    { swing: 0.18, bass: '1..32...1..32.3.', arp: '0121321201213212', drums: ['x.....x.x.....x.', '....x.......x...', 'x.xxx.xxx.xxx.xx'], hot: '3...2...3...1...' }),
} satisfies Record<string, Song>;
export type Tune = keyof typeof SONGS;

const s = <X extends Record<string, Sfx>>(x: X) => x;
export const SFX = s({
  tap: { wave: 'triangle', from: 520, to: 700, time: 0.07, gain: 0.22 },
  back: { wave: 'triangle', from: 520, to: 340, time: 0.09, gain: 0.2 },
  nope: { wave: 'square', from: 180, to: 140, time: 0.13, gain: 0.09, soft: 900 },
  buy: { wave: 'triangle', from: 523, time: 0.3, gain: 0.24, arp: [0, 4, 7, 12], echo: 0.4 },
  talk: { wave: 'triangle', from: 360, to: 420, time: 0.045, gain: 0.1, vary: 2.5, gap: 0.055 },
  slash: { wave: 'noise', from: 2600, to: 900, time: 0.11, gain: 0.17, vary: 1, and: { wave: 'triangle', from: 900, to: 420, time: 0.08, gain: 0.05 } },
  smite: { wave: 'noise', from: 3200, to: 500, time: 0.2, gain: 0.24, and: { wave: 'triangle', from: 1250, to: 260, time: 0.16, gain: 0.1, echo: 0.25 } },
  roll: { wave: 'noise', from: 420, to: 1500, time: 0.2, gain: 0.15, attack: 0.03, and: { wave: 'triangle', from: 260, to: 520, time: 0.14, gain: 0.1 } },
  shield: { wave: 'triangle', from: 1568, time: 0.4, gain: 0.18, arp: [0, 7, 12], echo: 0.6 },
  comb: { wave: 'triangle', from: 659, time: 0.24, gain: 0.15, arp: [0, 4, 9], echo: 0.4 },
  chime: { wave: 'sine', from: 1976, time: 0.3, gain: 0.08, arp: [0, 5], echo: 0.7 },
  wave: { wave: 'triangle', from: 392, time: 0.4, gain: 0.2, arp: [0, 7, 12, 14], echo: 0.6 },
  spin: { wave: 'noise', from: 700, to: 3600, time: 0.34, gain: 0.24, and: { wave: 'triangle', from: 300, to: 1100, time: 0.3, gain: 0.12, echo: 0.4 } },
  charge: { wave: 'triangle', from: 784, time: 0.18, gain: 0.14, arp: [0, 7], echo: 0.4 },
  throw: { wave: 'noise', from: 900, to: 2200, time: 0.2, gain: 0.13, attack: 0.03 },
  hook: { wave: 'sawtooth', from: 240, to: 620, time: 0.16, gain: 0.07, soft: 2200 },
  hooked: { wave: 'triangle', from: 300, to: 760, time: 0.16, gain: 0.2 },
  glut: { wave: 'noise', from: 500, to: 1900, time: 0.28, gain: 0.2, attack: 0.02 },
  hit: { wave: 'square', from: 300, to: 130, time: 0.08, gain: 0.12, soft: 2000, vary: 2, and: { wave: 'noise', from: 1600, to: 400, time: 0.07, gain: 0.18 } },
  clink: { wave: 'triangle', from: 1900, to: 1500, time: 0.09, gain: 0.12, vary: 1, echo: 0.25, gap: 0.06 },
  stun: { wave: 'triangle', from: 880, time: 0.24, gain: 0.14, arp: [0, 3, 0, 3] },
  sleep: { wave: 'triangle', from: 520, to: 180, time: 0.2, gain: 0.16, vary: 2 },
  cut: { wave: 'noise', from: 3600, to: 1500, time: 0.1, gain: 0.17, vary: 2, gap: 0.04 },
  smash: { wave: 'noise', from: 1500, to: 300, time: 0.2, gain: 0.24, gap: 0.05, and: { wave: 'square', from: 420, to: 120, time: 0.1, gain: 0.06, soft: 1500 } },
  burn: { wave: 'noise', from: 700, to: 1500, time: 0.4, gain: 0.13, attack: 0.06, gap: 0.12 },
  fire: { wave: 'triangle', from: 440, time: 0.3, gain: 0.2, arp: [0, 7, 12], echo: 0.5, and: { wave: 'noise', from: 500, to: 2000, time: 0.3, gain: 0.14 } },
  melt: { wave: 'sine', from: 1300, to: 420, time: 0.34, gain: 0.14, echo: 0.4, and: { wave: 'noise', from: 4200, to: 1500, time: 0.3, gain: 0.09 } },
  freeze: { wave: 'triangle', from: 700, to: 1900, time: 0.3, gain: 0.12, echo: 0.5 },
  boom: { wave: 'sine', from: 160, to: 34, time: 0.42, gain: 0.5, and: { wave: 'noise', from: 900, to: 90, time: 0.42, gain: 0.42 } },
  target: { wave: 'triangle', from: 988, time: 0.22, gain: 0.18, arp: [0, 5], echo: 0.4 },
  switch: { wave: 'square', from: 330, time: 0.16, gain: 0.09, arp: [0, 7], soft: 2400 },
  plate: { wave: 'square', from: 200, to: 280, time: 0.09, gain: 0.1, soft: 1200 },
  push: { wave: 'noise', from: 260, to: 180, time: 0.26, gain: 0.24 },
  plop: { wave: 'sine', from: 260, to: 560, time: 0.09, gain: 0.12, vary: 2, gap: 0.05 },
  dash: { wave: 'noise', from: 400, to: 1300, time: 0.24, gain: 0.15, gap: 0.08 },
  thud: { wave: 'sine', from: 140, to: 50, time: 0.2, gain: 0.3, gap: 0.06, and: { wave: 'noise', from: 500, to: 120, time: 0.14, gain: 0.18 } },
  rumble: { wave: 'noise', from: 130, to: 90, time: 0.6, gain: 0.34, attack: 0.1 },
  tick: { wave: 'square', from: 440, time: 0.1, gain: 0.08, soft: 2400 },
  go: { wave: 'square', from: 880, time: 0.3, gain: 0.1, soft: 3000, echo: 0.3 },
  gate: { wave: 'triangle', from: 660, time: 0.22, gain: 0.2, arp: [0, 7, 12], echo: 0.35 },
  glow: { wave: 'sine', from: 784, time: 0.6, gain: 0.2, arp: [0, 5, 9, 12, 17], echo: 0.6 },
  glide: { wave: 'triangle', from: 523, to: 1046, time: 0.3, gain: 0.13, echo: 0.5, and: { wave: 'noise', from: 900, to: 2600, time: 0.35, gain: 0.08, attack: 0.08 } },
  gust: { wave: 'noise', from: 500, to: 1500, time: 0.8, gain: 0.2, attack: 0.2, gap: 0.3 },
  flap: { wave: 'noise', from: 900, to: 300, time: 0.18, gain: 0.16, gap: 0.08 },
  zap: { wave: 'square', from: 1500, to: 160, time: 0.16, gain: 0.1, soft: 3000, gap: 0.05, and: { wave: 'noise', from: 5000, to: 900, time: 0.2, gain: 0.2 } },
  crumble: { wave: 'noise', from: 1300, to: 600, time: 0.22, gain: 0.08, gap: 0.06 },
  splash: { wave: 'noise', from: 2600, to: 500, time: 0.35, gain: 0.2 },
  sprout: { wave: 'triangle', from: 196, time: 1.1, gain: 0.24, arp: [0, 4, 7, 12, 16, 19, 24], echo: 0.6, and: { wave: 'noise', from: 200, to: 900, time: 1, gain: 0.2, attack: 0.2 } },
  land: { wave: 'sine', from: 130, to: 36, time: 0.38, gain: 0.5, and: { wave: 'noise', from: 340, to: 80, time: 0.32, gain: 0.35 } },
  lid: { wave: 'square', from: 620, to: 190, time: 0.3, gain: 0.13, soft: 2400, echo: 0.3, and: { wave: 'noise', from: 2200, to: 500, time: 0.26, gain: 0.24 } },
  ouch: { wave: 'sawtooth', from: 360, to: 120, time: 0.2, gain: 0.15, soft: 1400, and: { wave: 'noise', from: 700, to: 200, time: 0.12, gain: 0.18 } },
  fall: { wave: 'sine', from: 900, to: 120, time: 0.55, gain: 0.18, echo: 0.3 },
  honey: { wave: 'triangle', from: 523, time: 0.8, gain: 0.26, arp: [0, 4, 7, 12, 16, 19], echo: 0.6 },
  coin: { wave: 'square', from: 988, time: 0.12, gain: 0.06, arp: [0, 5], gap: 0.04 },
  heart: { wave: 'triangle', from: 587, time: 0.26, gain: 0.18, arp: [0, 5, 9], echo: 0.4 },
  chest: { wave: 'square', from: 170, to: 330, time: 0.24, gain: 0.09, soft: 1300 },
  small: { wave: 'triangle', from: 523, time: 0.4, gain: 0.22, arp: [0, 4, 7, 12], echo: 0.5 },
  gift: { wave: 'triangle', from: 392, time: 1.3, gain: 0.27, arp: [0, 4, 7, 12, 9, 12, 16, 19], echo: 0.6, and: { wave: 'square', from: 196, time: 1.3, gain: 0.05, arp: [0, 0, 7, 7, 5, 5, 12, 12], soft: 1800 } },
  moos: { wave: 'triangle', from: 784, time: 0.42, gain: 0.2, arp: [0, 4, 2, 7, 12], echo: 0.5 },
  door: { wave: 'square', from: 140, to: 260, time: 0.26, gain: 0.1, soft: 1100, and: { wave: 'noise', from: 500, to: 900, time: 0.24, gain: 0.14 } },
  solved: { wave: 'triangle', from: 659, time: 0.6, gain: 0.22, arp: [0, -1, -4, -8, 3, 8], echo: 0.6 },
  bell: { wave: 'sine', from: 660, to: 655, time: 1.6, gain: 0.3, echo: 0.8, and: { wave: 'sine', from: 1583, to: 1575, time: 1.1, gain: 0.11, echo: 0.8 } },
  boss: { wave: 'sawtooth', from: 98, to: 58, time: 1.1, gain: 0.26, soft: 700, vibrato: 0.06, echo: 0.6 },
  won: { wave: 'triangle', from: 523, time: 1.4, gain: 0.28, arp: [0, 4, 7, 12, 7, 12, 16, 24], echo: 0.7 },
  dead: { wave: 'triangle', from: 440, time: 1.1, gain: 0.22, arp: [0, -2, -4, -7, -12], echo: 0.6 },
  leave: { wave: 'noise', from: 400, to: 1200, time: 0.3, gain: 0.12, attack: 0.08 },
  slide: { wave: 'sine', from: 700, to: 160, time: 0.7, gain: 0.2, vibrato: 0.1, echo: 0.4 },
});
export type Sound = keyof typeof SFX;
export const play = (audio: Audio, name: Sound, pitch = 0) => audio.sfx(SFX[name], pitch);
