import type { Audio, Sfx, Song, Track } from '@kit/audio';

const CHORDS: Record<string, [bass: string, tones: string[]]> = {
  C: ['C2', ['G3', 'C4', 'E4', 'G4']], F: ['F2', ['A3', 'C4', 'F4', 'A4']], G: ['G2', ['G3', 'B3', 'D4', 'G4']], Am: ['A1', ['A3', 'C4', 'E4', 'A4']], Dm: ['D2', ['A3', 'D4', 'F4', 'A4']], Em: ['E2', ['G3', 'B3', 'E4', 'G4']],
  Bb: ['Bb1', ['Bb3', 'D4', 'F4', 'Bb4']], D: ['D2', ['F#3', 'A3', 'D4', 'F#4']], A: ['A1', ['A3', 'C#4', 'E4', 'A4']], Bm: ['B1', ['F#3', 'B3', 'D4', 'F#4']], Gm: ['G1', ['G3', 'Bb3', 'D4', 'G4']], E: ['E2', ['G#3', 'B3', 'E4', 'G#4']],
};
/** Toy orchestra: plucked rubber band, thimble taps and a music box. `tune` and `box` are written in eighths. */
function song(bpm: number, chords: string, o: { pluck: string; bass: string; tune: string; box?: string; swing?: number; taps?: string; thump?: string; lead?: OscillatorType; warm?: number }): Song {
  const bars = chords.split(' ').map((c) => CHORDS[c]), fill = (p: string, f: (n: number, b: (typeof bars)[number]) => string) => bars.map((b) => p.split('').map((ch) => (ch === '.' || ch === '-' ? ch : f(Number(ch), b))).join(' ')).join(' '), up = (n: string) => n.replace(/\d$/, (d) => String(Number(d) + 1)), hits = (p: string) => p.split('').join(' ');
  const tracks: Track[] = [
    { voice: 'triangle', notes: fill(o.bass, (n, [b]) => (n > 1 ? up(b) : b)), gain: 0.3, length: 0.55, soft: 560 },
    { voice: 'square', notes: fill(o.pluck, (n, [, t]) => t[n]), gain: 0.035, length: 0.3, soft: 1500, echo: 0.18 },
    { voice: 'sine', notes: bars.map(([, t]) => `${t[0]}+${t[1]}+${t[2]} - - -`).join(' '), steps: 1, gain: 0.06 * (o.warm ?? 1), attack: 0.4, length: 1.1, soft: 1000 },
    { voice: o.lead ?? 'triangle', notes: o.tune, steps: 2, gain: 0.15, length: 0.85, soft: 3000, echo: 0.36, attack: 0.02 },
  ];
  if (o.box) tracks.push({ voice: 'sine', notes: o.box, steps: 2, gain: 0.07, length: 0.45, echo: 0.6 });
  if (o.taps) tracks.push({ voice: 'hat', notes: hits(o.taps), gain: 0.03 });
  if (o.thump) tracks.push({ voice: 'kick', notes: hits(o.thump), gain: 0.18 });
  return { bpm, swing: o.swing, tracks };
}
const REST = '. . . . . . . .';

export const SONGS = {
  titel: song(96, 'C F C G Am F G C', {
    swing: 0.24, pluck: '0.2.3.2.0.2.3.2.', bass: '1...2...1...2...', taps: 'x...x.x.x...x.x.', warm: 1.3,
    tune: 'G4 - C5 E5 - D5 C5 - | A4 - C5 F5 - E5 D5 - | E5 - G5 E5 - C5 G4 - | D5 - - - B4 - - - | C5 - E5 A5 - G5 E5 - | F5 - A5 G5 - F5 E5 - | D5 - E5 F5 - D5 B4 - | C5 - - - - - . .',
    box: `${REST} | . . . . . . A5 C6 | ${REST} | . . G5 B5 D6 - . . | ${REST} | . . . . . . C6 A5 | ${REST} | . . E6 C6 G5 C6 - -`,
  }),
  dorf: song(108, 'G Em C D G Bm C D Em C G D C D G G', {
    swing: 0.22, pluck: '0.2.1.2.3.2.1.2.', bass: '1.....1.2...1...', taps: 'x.x.x.x.x.x.x.x.', thump: 'x.......x.......',
    tune: 'B4 - D5 G5 - F#5 E5 D5 | E5 - B4 G4 - - . . | C5 - E5 G5 - E5 C5 - | A4 - D5 F#5 - - . . | G5 - B5 A5 - G5 D5 - | F#5 - D5 B4 - - . . | E5 - G5 C6 - B5 G5 - | A5 - F#5 D5 - - . . | G5 - E5 B4 E5 - G5 - | E5 - C5 G4 C5 - E5 - | D5 - G5 B5 - A5 G5 - | F#5 - A5 - D5 - . . | C5 E5 G5 - E5 - C5 - | D5 F#5 A5 - C6 - A5 - | G5 - B4 D5 G5 - - - | . . . . . . . .',
    box: `${REST} | . . . . B5 E6 G6 - | ${REST} | . . . . A5 D6 F#6 - | ${REST} | . . . . D6 F#6 B5 - | ${REST} | . . . . F#6 D6 A5 - | ${REST} | ${REST} | ${REST} | . . . . . . A5 D6 | ${REST} | ${REST} | . . . . . . D6 B5 | G5 D6 B5 G6 - - . .`,
  }),
  herbst: song(92, 'Dm F C Am Bb F Gm A Dm F C Am Bb C Dm Dm', {
    swing: 0.26, pluck: '0..2..1.3..2..1.', bass: '1.......2.1.....', taps: '....x.......x.x.', warm: 1.3,
    tune: 'A4 - D5 F5 - E5 D5 - | C5 - F5 A5 - G5 F5 - | G5 - E5 C5 - D5 E5 - | C5 - A4 - - - . . | D5 - F5 Bb5 - A5 F5 - | A5 - F5 C5 - F5 - - | D5 - Bb4 G4 - Bb4 D5 - | C#5 - E5 - A4 - . . | F5 - A5 D6 - C6 A5 - | C6 - A5 F5 - A5 - - | G5 - E5 G5 - C6 - - | B5 A5 E5 - C5 - . . | D5 - F5 - Bb5 - A5 - | G5 - E5 - C5 - E5 - | D5 - - - - - - - | . . . . . . . .',
    box: `${REST} | ${REST} | ${REST} | . . . . A5 C6 E6 - | ${REST} | ${REST} | ${REST} | . . . . E6 C#6 A5 - | ${REST} | ${REST} | ${REST} | . . . . . . E6 A5 | ${REST} | ${REST} | . . A5 D6 F6 - . . | A6 F6 D6 - A5 - . .`,
  }),
  winter: song(82, 'F C Dm Am Bb F Gm C F C Dm Am Bb C F F', {
    pluck: '3...2...1...2...', bass: '1...............', taps: 'x...x...x...x...', lead: 'sine', warm: 1.6,
    tune: 'C5 - F5 - A5 - G5 F5 | E5 - G5 - C5 - - - | F5 - A5 - D6 - C6 A5 | C6 - - - A5 - . . | Bb5 - A5 G5 F5 - D5 - | A5 - F5 - C5 - - - | D5 - G5 - Bb5 - A5 G5 | G5 - - - - - . . | C5 - F5 - A5 - G5 F5 | E5 - G5 - C6 - - - | D6 - C6 A5 F5 - A5 - | C6 - A5 - E5 - - - | D5 - F5 - Bb5 - D6 - | C6 - Bb5 - G5 - E5 - | F5 - - - - - - - | . . . . . . . .',
    box: `F6 - C6 - A5 - . . | ${REST} | ${REST} | . . E6 C6 A5 - . . | ${REST} | . . . . F6 A6 C7 - | ${REST} | . . C6 E6 G6 - . . | ${REST} | . . . . G6 E6 - - | ${REST} | . . . . C6 E6 A6 - | ${REST} | ${REST} | . . A5 C6 F6 - . . | A6 F6 C7 - - - . .`,
  }),
  nacht: song(68, 'F Am Dm Bb F C Bb C', {
    pluck: '0.....2.....3...', bass: '1...............', lead: 'sine', warm: 2,
    tune: 'A4 - - C5 F5 - - - | E5 - - C5 A4 - - - | F5 - - A5 G5 - F5 - | D5 - - - - - . . | C5 - - F5 A5 - - - | G5 - - E5 C5 - - - | D5 - F5 - Bb4 - D5 - | C5 - - - - - . .',
    box: `${REST} | . . . . . . E6 A5 | ${REST} | . . F6 D6 Bb5 - . . | ${REST} | . . . . . E6 G6 - | ${REST} | . . G6 E6 C6 - - -`,
  }),
  dunkel: song(78, 'Em C G D Em C Am Bm', {
    swing: 0.18, pluck: '0..1..2..1..2...', bass: '1.......1.......', thump: 'x.......x.......', taps: '....x.......x...', lead: 'sine', warm: 1.8,
    tune: 'E5 - - G5 B5 - - - | G5 - E5 - C5 - - - | D5 - - G5 B5 - A5 - | F#5 - - - - - . . | G5 - - B5 E6 - D6 - | C6 - G5 - E5 - - - | A5 - G5 - E5 - C5 - | B4 - D5 - F#5 - - -',
    box: `. . . . . . B5 E6 | ${REST} | . . . . . . D6 G6 | . . D6 F#6 A6 - . . | ${REST} | . . . . . . G6 E6 | ${REST} | . . F#6 D6 B5 - - -`,
  }),
  fest: song(138, 'D A Bm G D A G A D A Bm G D A D D', {
    swing: 0.2, pluck: '0.2.1.3.0.2.1.3.', bass: '1...2...1...2...', taps: 'x.xxx.xxx.xxx.xx', thump: 'x...x...x...x...', lead: 'triangle',
    tune: 'D5 F#5 A5 - F#5 A5 - F#5 | E5 A5 C#6 - A5 E5 - - | F#5 B5 D6 - B5 F#5 - B5 | B5 A5 G5 - D5 - G5 - | F#5 A5 D6 - A5 F#5 - D5 | C#5 E5 A5 - E5 - C#5 - | B4 D5 G5 - B5 - G5 - | A5 - A5 - E5 - . . | D6 - A5 F#5 - A5 D6 - | C#6 - A5 E5 - A5 - - | B5 D6 B5 F#5 - B5 - - | G5 B5 D6 - B5 G5 - - | A5 F#5 D5 F#5 A5 - D6 - | C#6 A5 E5 - A5 - C#6 - | D6 - A5 F#5 D5 - - - | . . . . . . . .',
    box: `${REST} | . . . . . . C#6 E6 | ${REST} | . . . . . . B5 D6 | ${REST} | . . . . . . E6 C#6 | ${REST} | . . . . . . C#6 E6 | F#6 - - - D6 - - - | E6 - - - C#6 - - - | D6 - - - F#6 - - - | B5 - - - D6 - - - | F#6 - - - A6 - - - | E6 - - - - - - - | F#6 D6 A5 - D6 - - - | . . F#6 A6 D7 - . .`,
  }),
} satisfies Record<string, Song>;

const s = <T extends Record<string, Sfx>>(x: T) => x;
export const SFX = s({
  tap: { wave: 'triangle', from: 600, to: 760, time: 0.06, gain: 0.18 },
  back: { wave: 'triangle', from: 520, to: 340, time: 0.09, gain: 0.17 },
  nope: { wave: 'triangle', from: 210, to: 160, time: 0.14, gain: 0.22, soft: 900 },
  page: { wave: 'noise', from: 2600, to: 5200, time: 0.12, gain: 0.12, attack: 0.02 },
  drawer: { wave: 'noise', from: 500, to: 1500, time: 0.14, gain: 0.16, attack: 0.04, and: { wave: 'triangle', from: 260, to: 390, time: 0.1, gain: 0.14 } },
  hop: { wave: 'triangle', from: 420, to: 560, time: 0.05, gain: 0.12, vary: 1, gap: 0.05 },
  place: { wave: 'noise', from: 900, to: 240, time: 0.12, gain: 0.3, and: { wave: 'triangle', from: 220, to: 95, time: 0.14, gain: 0.4 } },
  stone: { wave: 'noise', from: 1500, to: 600, time: 0.06, gain: 0.2, vary: 2, gap: 0.05, and: { wave: 'triangle', from: 900, to: 620, time: 0.05, gain: 0.1, vary: 3, gap: 0.05 } },
  remove: { wave: 'noise', from: 800, to: 180, time: 0.3, gain: 0.26, and: { wave: 'triangle', from: 300, to: 110, time: 0.24, gain: 0.2 } },
  hammer: { wave: 'triangle', from: 820, to: 420, time: 0.05, gain: 0.07, vary: 2, gap: 0.12, and: { wave: 'noise', from: 1900, to: 700, time: 0.04, gain: 0.07, gap: 0.12 } },
  built: { wave: 'triangle', from: 523, time: 0.42, gain: 0.2, arp: [0, 4, 7, 12], echo: 0.4 },
  up: { wave: 'triangle', from: 440, time: 0.6, gain: 0.22, arp: [0, 5, 9, 12, 17], echo: 0.5 },
  wonder: { wave: 'triangle', from: 392, time: 1.3, gain: 0.26, arp: [0, 4, 7, 12, 16, 19, 24], echo: 0.7, and: { wave: 'sine', from: 98, time: 1.2, gain: 0.26, attack: 0.05 } },
  born: { wave: 'square', from: 880, time: 0.16, gain: 0.05, arp: [0, 5, 9], soft: 2800, vary: 2, gap: 0.3, echo: 0.3 },
  wusel: { wave: 'square', from: 780, to: 960, time: 0.1, gain: 0.07, soft: 2600, vary: 5, vibrato: 0.05 },
  quak: { wave: 'sawtooth', from: 520, to: 330, time: 0.2, gain: 0.14, soft: 1900, vary: 1, and: { wave: 'square', from: 1040, to: 640, time: 0.18, gain: 0.04 } },
  pling: { wave: 'triangle', from: 1568, time: 0.5, gain: 0.08, gap: 1.2, echo: 0.5, and: { wave: 'noise', from: 700, to: 1600, time: 0.05, gain: 0.08, gap: 1.2 } },
  knopf: { wave: 'triangle', from: 1175, time: 0.2, gain: 0.16, arp: [0, 5, 12], echo: 0.4 },
  handel: { wave: 'triangle', from: 988, time: 0.16, gain: 0.15, arp: [0, 7], echo: 0.3, and: { wave: 'noise', from: 4000, to: 2600, time: 0.08, gain: 0.07 } },
  krah: { wave: 'sawtooth', from: 430, time: 0.42, gain: 0.12, arp: [0, -3, 1, -5], soft: 1500, vibrato: 0.08 },
  wunsch: { wave: 'sine', from: 784, time: 0.36, gain: 0.13, arp: [0, 3, 7], echo: 0.5 },
  erfuellt: { wave: 'triangle', from: 587, time: 0.6, gain: 0.2, arp: [0, 4, 7, 11, 14], echo: 0.6 },
  ziel: { wave: 'triangle', from: 523, time: 0.7, gain: 0.23, arp: [0, 7, 4, 12, 16], echo: 0.5 },
  sieg: { wave: 'triangle', from: 523, time: 1.6, gain: 0.26, arp: [0, 4, 7, 12, 7, 12, 16, 19, 24], echo: 0.7, and: { wave: 'sine', from: 131, time: 1.4, gain: 0.24 } },
  stern: { wave: 'triangle', from: 880, time: 0.3, gain: 0.2, arp: [0, 7, 12], echo: 0.6 },
  saison: { wave: 'sine', from: 659, time: 0.9, gain: 0.15, arp: [0, 3, 7, 10, 14], echo: 0.7 },
  traurig: { wave: 'triangle', from: 440, time: 0.5, gain: 0.14, arp: [0, -2, -5, -9], echo: 0.4 },
  regen: { wave: 'noise', from: 3600, to: 2600, time: 0.16, gain: 0.018, attack: 0.05, vary: 5, gap: 0.03 },
  wind: { wave: 'noise', from: 380, to: 700, time: 2.2, gain: 0.05, attack: 0.9, vary: 3 },
  vogel: { wave: 'sine', from: 2300, time: 0.3, gain: 0.028, arp: [0, 4, 2, 5], vary: 5, echo: 0.6 },
  grille: { wave: 'square', from: 4100, time: 0.24, gain: 0.005, arp: [0, -12, 0, -12, 0, -12], soft: 6000 },
  stapf: { wave: 'sine', from: 95, to: 44, time: 0.2, gain: 0.34, vary: 1.5, gap: 0.2, and: { wave: 'noise', from: 420, to: 140, time: 0.12, gain: 0.12, gap: 0.2 } },
  miau: { wave: 'sawtooth', from: 520, to: 760, time: 0.42, gain: 0.1, soft: 1700, vibrato: 0.05, echo: 0.3 },
  schnurr: { wave: 'sawtooth', from: 58, to: 52, time: 0.42, gain: 0.2, soft: 320, vibrato: 0.35, attack: 0.05, gap: 0.12 },
  schmatz: { wave: 'noise', from: 700, to: 1700, time: 0.07, gain: 0.16, vary: 3, gap: 0.12, and: { wave: 'triangle', from: 300, to: 480, time: 0.06, gain: 0.12, vary: 3, gap: 0.12 } },
  plopp: { wave: 'sine', from: 320, to: 760, time: 0.12, gain: 0.24, vary: 2 },
  rakete: { wave: 'noise', from: 1500, to: 260, time: 0.55, gain: 0.13, vary: 3, echo: 0.4, and: { wave: 'triangle', from: 1400, to: 900, time: 0.3, gain: 0.03, vary: 5, echo: 0.5 } },
  foto: { wave: 'noise', from: 5200, to: 1800, time: 0.07, gain: 0.24, and: { wave: 'square', from: 1800, to: 900, time: 0.05, gain: 0.05 } },
  trudi: { wave: 'triangle', from: 660, to: 720, time: 0.055, gain: 0.12, vary: 3.5, gap: 0.055 },
  kora: { wave: 'sawtooth', from: 250, to: 215, time: 0.06, gain: 0.1, soft: 1300, vary: 2.5, gap: 0.065 },
});
export type Sound = keyof typeof SFX;
export const play = (audio: Audio, name: Sound, pitch = 0) => audio.sfx(SFX[name], pitch);
