import type { Audio, Sfx, Song, Track } from '@kit/audio';
import type { WorldId } from './sim/data';

const CHORDS: Record<string, [bass: string, tones: string[]]> = {
  C: ['C2', ['G3', 'C4', 'E4', 'G4']], Dm: ['D2', ['A3', 'D4', 'F4', 'A4']], Em: ['E2', ['G3', 'B3', 'E4', 'G4']], F: ['F2', ['A3', 'C4', 'F4', 'A4']], G: ['G1', ['G3', 'B3', 'D4', 'G4']], Am: ['A1', ['A3', 'C4', 'E4', 'A4']],
  Bb: ['Bb1', ['Bb3', 'D4', 'F4', 'Bb4']], Gm: ['G1', ['G3', 'Bb3', 'D4', 'G4']], Eb: ['Eb2', ['G3', 'Bb3', 'Eb4', 'G4']], Cm: ['C2', ['G3', 'C4', 'Eb4', 'G4']], Ab: ['Ab1', ['Ab3', 'C4', 'Eb4', 'Ab4']],
  D: ['D2', ['F#3', 'A3', 'D4', 'F#4']], A: ['A1', ['A3', 'C#4', 'E4', 'A4']], E: ['E2', ['G#3', 'B3', 'E4', 'G#4']], Bm: ['B1', ['F#3', 'B3', 'D4', 'F#4']], 'F#m': ['F#1', ['A3', 'C#4', 'F#4', 'A4']], B: ['B1', ['F#3', 'B3', 'D#4', 'F#4']],
};
const up = (n: string) => n.replace(/\d$/, (d) => String(Number(d) + 1));

/** Bass, pad, arpeggio and drums from a line of chords; the tunes are written by hand in eighths. */
function song(bpm: number, chords: string, tune: string, o: { swing?: number; bass: string; arp: string; lead?: OscillatorType; drums: [string, string, string]; hot: string }): Song {
  const bars = chords.split(' ').map((c) => CHORDS[c]), rep = (p: string) => p.split('').map((c) => (c === 'x' ? 'x' : '.')).join(' ');
  const fill = (p: string, f: (n: number, bar: (typeof bars)[number]) => string) => bars.map((b) => p.split('').map((c) => (c === '.' || c === '-' ? c : f(Number(c), b))).join(' ')).join(' ');
  const [kick, snare, hat] = o.drums;
  const tracks: Track[] = [
    { voice: 'triangle', notes: fill(o.bass, (n, [b]) => (n > 1 ? up(b) : b)), gain: 0.36, length: 0.8, soft: 800 },
    { voice: 'triangle', notes: bars.map(([, t]) => `${t[0]}+${t[1]}+${t[2]} - - -`).join(' '), steps: 1, gain: 0.12, attack: 0.2, length: 1.04, soft: 1400 },
    { voice: 'square', notes: fill(o.arp, (n, [, t]) => t[n]), gain: 0.042, length: 0.6, soft: 2400, echo: 0.4 },
    { voice: o.lead ?? 'triangle', notes: tune, steps: 2, gain: o.lead === 'square' ? 0.07 : 0.16, length: 0.9, soft: 3400, echo: 0.35, attack: 0.012 },
    { voice: 'kick', notes: rep(kick), gain: 0.4, layer: 'drums' }, { voice: 'snare', notes: rep(snare), gain: 0.12, layer: 'drums' }, { voice: 'hat', notes: rep(hat), gain: 0.055, layer: 'drums' },
    { voice: 'square', notes: fill(o.hot, (n, [, t]) => up(t[n])), gain: 0.045, length: 0.5, soft: 3200, echo: 0.3, layer: 'hot' },
  ];
  return { bpm, swing: o.swing, tracks };
}

export const SONGS: Record<WorldId | 'menu' | 'boss' | 'finale', Song> = {
  menu: song(92, 'C Am F G C Am Dm G F Em Am D F G C C',
    'E4 - G4 C5 - B4 G4 - | A4 - C5 E5 - - C5 - | A4 - C5 - F5 - E5 D5 | D5 - - - B4 - G4 - | E5 - D5 C5 - G4 E4 - | A4 - C5 - E5 - - - | F5 - E5 D5 A4 - D5 - | B4 - D5 - G4 - - - | A5 - G5 F5 - C5 - - | G5 - F5 E5 - B4 - - | C5 - E5 - A5 - G5 E5 | F#5 - D5 - A4 - - - | A4 - C5 - F5 - A5 - | G5 - F5 - D5 - B4 - | C5 - G4 - E4 - G4 - | C5 - - - . . . .',
    { swing: 0.26, bass: '1...2.1.1...2...', arp: '0.1.2.3.1.2.3.2.', drums: ['x.......x.x.....', '....x.......x...', 'x.x.x.x.x.x.x.x.'], hot: '3...2...3...1...' }),
  staub: song(124, 'Am F C G Am F G E F G Am C Dm F E E',
    'A4 C5 E5 - D5 C5 A4 - | F4 A4 C5 - F5 - E5 C5 | G4 C5 E5 - G5 - E5 - | D5 - B4 - G4 - - - | A4 C5 E5 - A5 - G5 E5 | F5 - E5 - C5 - A4 - | B4 D5 G5 - F5 D5 B4 - | E5 - - - G#4 - B4 - | F5 - A5 - G5 F5 C5 - | G5 - B5 - A5 G5 D5 - | A5 - G5 E5 - C5 A4 - | G5 - E5 - C5 - - - | D5 F5 A5 - F5 - D5 - | C5 F5 A5 - G5 - F5 - | E5 - G#5 - B5 - G#5 - | E5 - - - . . . .',
    { swing: 0.1, bass: '1.1.2.1.1.1.2.2.', arp: '0123210301232103', drums: ['x..x..x.x..x....', '....x.......x...', 'x.xxx.xxx.xxx.xx'], hot: '3.2.3.1.3.2.3.0.' }),
  milch: song(116, 'F Dm Bb C F Am Bb C Dm Am Bb F Gm Bb C C',
    'C5 - A4 C5 F5 - - C5 | D5 - A4 D5 F5 - - - | D5 - Bb4 D5 F5 - G5 - | E5 - C5 - G4 - - - | A5 - F5 C5 - F5 A5 - | G5 - E5 - C5 - A4 - | Bb4 - D5 F5 - Bb5 A5 - | G5 - - - E5 - C5 - | F5 - A5 - D5 - F5 - | E5 - A5 - C5 - - - | D5 F5 Bb5 - A5 - F5 - | A5 - F5 - C5 - - - | Bb4 D5 G5 - F5 - D5 - | F5 - D5 - Bb4 - D5 - | C5 - E5 - G5 - Bb5 - | C5 - - - . . . .',
    { swing: 0.3, bass: '1..1..2.1..1..2.', arp: '0.2.1.3.0.2.1.3.', lead: 'sine', drums: ['x.....x.x.....x.', '....x.......x...', 'x..xx..xx..xx..x'], hot: '3..2..3.1..2..3.' }),
  rost: song(132, 'Em Em C D Em G Am B C D Em G Am C B B',
    'E4 E4 G4 B4 - A4 G4 - | E4 E4 G4 B4 D5 - B4 - | C5 C5 E5 G5 - E5 C5 - | D5 - F#5 - A4 - D5 - | E5 E5 G5 B5 - A5 G5 - | D5 - B4 D5 G5 - - - | A4 C5 E5 A5 - G5 E5 - | F#5 - D#5 - B4 - - - | G5 - - E5 C5 - G5 - | A5 - - F#5 D5 - A5 - | B5 - A5 G5 E5 - B4 - | G5 - D5 - B4 - - - | C5 E5 A5 - E5 C5 A4 - | G4 C5 E5 - G5 - E5 - | F#5 - B5 - D#5 - F#5 - | B4 - - - . . . .',
    { bass: '1.11..1.2.11..2.', arp: '0.3.2.3.1.3.2.3.', lead: 'square', drums: ['x...x...x...x.x.', '....x.......x..x', 'xx.xxx.xxx.xxx.x'], hot: '3322331133223311' }),
  tinte: song(108, 'Dm Bb F C Dm Gm A A Bb C Dm F Gm Bb A A',
    'D5 - - F5 A5 - G5 F5 | F5 - D5 - Bb4 - - - | C5 - - F5 A5 - F5 - | G5 - E5 - C5 - - - | D5 - F5 - A5 - D6 - | Bb5 - A5 G5 - D5 - - | E5 - G5 - C#5 - E5 - | A4 - - - C#5 - E5 - | F5 - - D5 Bb4 - F5 - | G5 - - E5 C5 - G5 - | A5 - F5 - D5 - A5 - | C6 - A5 - F5 - - - | Bb5 - G5 - D5 - G5 - | F5 - D5 - Bb4 - D5 - | C#5 - E5 - G5 - Bb5 - | A5 - - - . . . .',
    { swing: 0.16, bass: '1.....1.2..1....', arp: '0.1.2.1.3.1.2.1.', lead: 'sine', drums: ['x......xx.......', '....x.......x.x.', 'x.x.x.xxx.x.x.x.'], hot: '3.1.2.1.3.1.2.1.' }),
  kalk: song(120, 'D A Bm F#m G D Em A Bm G D A G A D D',
    'F#5 - A5 - F#5 - D5 - | E5 - A5 - C#5 - - - | D5 - F#5 - B5 - A5 F#5 | A5 - F#5 - C#5 - - - | B4 D5 G5 - F#5 G5 B5 - | A5 - F#5 - D5 - - - | G5 - E5 - B4 - E5 - | C#5 - E5 - A5 - - - | B5 - - A5 F#5 - D5 - | G5 - - F#5 D5 - B4 - | A4 D5 F#5 - A5 - F#5 - | E5 - C#5 - A4 - - - | B4 - D5 - G5 - B5 - | A5 - E5 - C#5 - E5 - | D5 - F#5 - A5 - D6 - | D5 - - - . . . .',
    { bass: '1.1...2.1.1...2.', arp: '3210321032103210', drums: ['x...x...x...x...', '....x.......x...', 'x.xxx.xxx.xxx.xx'], hot: '3.1.2.1.3.1.2.1.' }),
  loch: song(112, 'Cm Ab Eb Bb Cm Ab Gm G Ab Bb Cm Eb Ab Gm G G',
    'C5 - - Eb5 G5 - - - | Ab5 - G5 Eb5 C5 - - - | Bb4 - Eb5 - G5 - F5 Eb5 | D5 - - F5 Bb4 - - - | C5 - Eb5 - G5 - C6 - | Ab5 - - G5 Eb5 - C5 - | D5 - G5 - Bb5 - A5 G5 | B4 - D5 - G5 - - - | Eb5 - - C5 Ab4 - Eb5 - | F5 - - D5 Bb4 - F5 - | G5 - Eb5 - C5 - G5 - | Bb5 - G5 - Eb5 - - - | C6 - Ab5 - Eb5 - C5 - | Bb5 - G5 - D5 - Bb4 - | B4 - D5 - F5 - Ab5 - | G5 - - - . . . .',
    { bass: '1..1....2..1..1.', arp: '0.3.1.3.2.3.1.3.', drums: ['x..x....x..x..x.', '....x.......x...', 'x.x.xxx.x.x.xxx.'], hot: '3210321032103210' }),
  boss: song(148, 'Am Am F G Am C Dm E F G Am Am Dm F E E',
    'A4 - A4 C5 E5 - C5 E5 | A5 - G5 E5 - C5 A4 - | F5 - F5 E5 C5 - A4 C5 | D5 - B4 D5 G5 - - - | A4 - A4 C5 E5 - A5 - | G5 - E5 C5 - E5 G5 - | F5 E5 D5 - A4 - D5 - | E5 - G#5 - B5 - - - | A5 - F5 C5 - F5 A5 - | B5 - G5 D5 - G5 B5 - | C6 - B5 A5 - E5 C5 - | E5 - A5 - E5 - C5 - | D5 F5 A5 - A5 F5 D5 - | C5 F5 A5 - C6 - A5 - | B5 - G#5 - E5 - B4 - | E5 - G#5 - B5 - - -',
    { bass: '1.1.1.2.1.1.1.2.', arp: '0321032103210321', lead: 'square', drums: ['x..x..x.x..x..x.', '....x.......x..x', 'xxxxxxxxxxxxxxxx'], hot: '3231323132313231' }),
  finale: song(140, 'Cm Cm Ab Bb Cm Eb Fm G Ab Bb Cm Cm Ab Bb C C'.replace('Fm', 'Ab'),
    'C5 - G4 C5 Eb5 - D5 C5 | G5 - Eb5 - C5 - G4 - | Ab4 C5 Eb5 - Ab5 - G5 - | F5 - D5 - Bb4 - - - | C5 - Eb5 G5 - C6 - - | Bb5 - G5 Eb5 - G5 Bb5 - | Ab5 - G5 - Eb5 - C5 - | D5 - G5 - B5 - - - | C6 - Ab5 - Eb5 - Ab5 - | D6 - Bb5 - F5 - Bb5 - | Eb6 - D6 C6 - G5 Eb5 - | G5 - C6 - G5 - - - | Ab5 - C6 - Eb6 - C6 - | Bb5 - D6 - F5 - Bb5 - | E5 - G5 - C6 - E6 - | C6 - - - G5 - - -',
    { bass: '1.121.121.121.12', arp: '0123012301230123', lead: 'square', drums: ['x..x..x.x.x...x.', '....x.......x.xx', 'x.xxx.xxx.xxx.xx'], hot: '3.323.123.323.12' }),
};

const s = <T extends Record<string, Sfx>>(x: T) => x;
export const SFX = s({
  tap: { wave: 'triangle', from: 560, to: 760, time: 0.07, gain: 0.24 },
  back: { wave: 'triangle', from: 520, to: 340, time: 0.09, gain: 0.2 },
  nope: { wave: 'square', from: 180, to: 140, time: 0.13, gain: 0.1, soft: 900 },
  buy: { wave: 'triangle', from: 523, time: 0.32, gain: 0.25, arp: [0, 4, 7, 12], echo: 0.4 },
  start: { wave: 'noise', from: 500, to: 3200, time: 0.55, gain: 0.2, attack: 0.15, and: { wave: 'triangle', from: 392, time: 0.4, gain: 0.2, arp: [0, 5, 9, 12, 17], echo: 0.4 } },
  wanda: { wave: 'noise', from: 2600, to: 1500, time: 0.05, gain: 0.05, gap: 0.085, vary: 2 },
  frieda: { wave: 'sine', from: 420, to: 760, time: 0.07, gain: 0.05, gap: 0.12, vary: 3 },
  igor: { wave: 'noise', from: 4200, to: 2400, time: 0.04, gain: 0.055, gap: 0.07, vary: 2 },
  okta: { wave: 'noise', from: 900, to: 1700, time: 0.08, gain: 0.06, gap: 0.14, vary: 2 },
  fritz: { wave: 'noise', from: 6200, to: 5200, time: 0.07, gain: 0.04, gap: 0.06 },
  hit: { wave: 'triangle', from: 1500, to: 900, time: 0.03, gain: 0.035, gap: 0.06, vary: 3 },
  pop: { wave: 'sine', from: 380, to: 1100, time: 0.1, gain: 0.17, vary: 4, gap: 0.04, and: { wave: 'noise', from: 2600, to: 700, time: 0.12, gain: 0.1, gap: 0.04 } },
  bigpop: { wave: 'noise', from: 1400, to: 160, time: 0.6, gain: 0.34, echo: 0.3, and: { wave: 'sine', from: 220, to: 660, time: 0.35, gain: 0.25 } },
  group: { wave: 'triangle', from: 784, time: 0.24, gain: 0.16, arp: [0, 4, 7], echo: 0.4, gap: 0.1 },
  graze: { wave: 'triangle', from: 2300, to: 3100, time: 0.045, gain: 0.07, gap: 0.05, vary: 2 },
  star: { wave: 'triangle', from: 1047, to: 1320, time: 0.05, gain: 0.05, gap: 0.045 },
  soap: { wave: 'triangle', from: 523, time: 0.28, gain: 0.24, arp: [0, 7, 12, 16], echo: 0.3 },
  heart: { wave: 'sine', from: 440, time: 0.35, gain: 0.26, arp: [0, 5, 9, 12], echo: 0.4 },
  gold: { wave: 'triangle', from: 659, time: 0.55, gain: 0.28, arp: [0, 5, 7, 12, 17, 24], echo: 0.6 },
  ouch: { wave: 'sawtooth', from: 420, to: 70, time: 0.38, gain: 0.2, soft: 1600, and: { wave: 'noise', from: 1500, to: 200, time: 0.35, gain: 0.28 } },
  dead: { wave: 'triangle', from: 523, time: 1, gain: 0.26, arp: [0, -3, -7, -12, -15], echo: 0.5 },
  fluff: { wave: 'noise', from: 900, to: 2600, time: 0.22, gain: 0.2, gap: 0.05, and: { wave: 'sine', from: 300, to: 900, time: 0.16, gain: 0.2 } },
  crack: { wave: 'triangle', from: 2100, to: 1300, time: 0.12, gain: 0.13, gap: 0.05, vary: 4, and: { wave: 'noise', from: 5200, to: 2600, time: 0.1, gain: 0.09 } },
  find: { wave: 'triangle', from: 587, time: 0.5, gain: 0.24, arp: [0, 4, 7, 11, 14], echo: 0.5 },
  ready: { wave: 'triangle', from: 880, time: 0.3, gain: 0.2, arp: [0, 7, 12], echo: 0.5 },
  swap: { wave: 'triangle', from: 700, to: 900, time: 0.06, gain: 0.1, gap: 0.03 },
  swipe: { wave: 'noise', from: 400, to: 3600, time: 0.75, gain: 0.36, attack: 0.06, echo: 0.3, and: { wave: 'sine', from: 180, to: 520, time: 0.5, gain: 0.25 } },
  boss: { wave: 'sawtooth', from: 98, time: 1.1, gain: 0.2, arp: [0, 0, 6, 5], soft: 900, echo: 0.5 },
  cast: { wave: 'sine', from: 260, to: 520, time: 0.2, gain: 0.12, gap: 0.2 },
  phase: { wave: 'noise', from: 2200, to: 200, time: 0.8, gain: 0.32, echo: 0.4, and: { wave: 'triangle', from: 392, time: 0.5, gain: 0.25, arp: [0, 4, 7, 12, 16] } },
  won: { wave: 'triangle', from: 523, time: 1.2, gain: 0.3, arp: [0, 4, 7, 12, 7, 12, 16, 19, 24], echo: 0.5 },
  medal: { wave: 'triangle', from: 784, time: 0.4, gain: 0.25, arp: [0, 5, 12], echo: 0.5 },
  count: { wave: 'triangle', from: 900, time: 0.03, gain: 0.05, gap: 0.05 },
});
export type SoundName = keyof typeof SFX;
export const play = (a: Audio, name: SoundName, pitch = 0) => a.sfx(SFX[name], pitch);
