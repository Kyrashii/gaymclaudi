import type { Audio, Sfx, Song, Track } from '@kit/audio';

/** Chords as a bass note and four tones from low to high. */
const CH: Record<string, [string, string[]]> = {
  C: ['C2', ['G3', 'C4', 'E4', 'G4']], Am: ['A1', ['A3', 'C4', 'E4', 'A4']], F: ['F2', ['A3', 'C4', 'F4', 'A4']], G: ['G1', ['G3', 'B3', 'D4', 'G4']], Dm: ['D2', ['A3', 'D4', 'F4', 'A4']], Em: ['E2', ['G3', 'B3', 'E4', 'G4']],
  E: ['E2', ['G#3', 'B3', 'E4', 'G#4']], Gm: ['G1', ['G3', 'Bb3', 'D4', 'G4']], Cm: ['C2', ['G3', 'C4', 'Eb4', 'G4']], Ab: ['Ab1', ['Ab3', 'C4', 'Eb4', 'Ab4']], Bb: ['Bb1', ['F3', 'Bb3', 'D4', 'F4']], D: ['D2', ['F#3', 'A3', 'D4', 'F#4']], Eb: ['Eb2', ['G3', 'Bb3', 'Eb4', 'G4']], Fm: ['F2', ['Ab3', 'C4', 'F4', 'Ab4']], A: ['A1', ['A3', 'C#4', 'E4', 'A4']], Bm: ['B1', ['F#3', 'B3', 'D4', 'F#4']],
};
const up = (n: string) => n.replace(/\d$/, (d) => String(Number(d) + 1));
const drum = (p: string) => p.split('').join(' ');
interface Band { swing?: number; bass: string; pluck: string; lead?: OscillatorType; kick?: string; snare?: string; hat?: string; steps?: number; counter?: string }
/** `1` and `2` in the bass are the root and its octave; digits in the pluck are chord tones. Capital layers wait for `layer()`. */
function band(bpm: number, chords: string, tune: string, o: Band): Song {
  const bars = chords.split(' ').map((c) => CH[c]), each = (p: string, f: (n: number, b: [string, string[]]) => string) => bars.map((b) => p.split('').map((c) => (/\d/.test(c) ? f(Number(c), b) : c)).join(' ')).join(' ');
  const tracks: Track[] = [
    { voice: 'triangle', notes: each(o.bass, (n, b) => (n === 2 ? up(b[0]) : b[0])), gain: 0.32, length: 0.8, soft: 620 },
    { voice: 'triangle', notes: each(o.pluck, (n, b) => b[1][n]), gain: 0.1, length: 0.55, soft: 1900, echo: 0.3 },
    { voice: o.lead ?? 'triangle', notes: tune, steps: 2, gain: 0.15, length: 0.9, soft: 3000, echo: 0.35, attack: 0.012 },
  ];
  if (o.counter) tracks.push({ voice: 'square', notes: each(o.counter, (n, b) => up(b[1][n])), gain: 0.035, length: 0.45, soft: 2600, echo: 0.4, layer: 'eng' });
  if (o.kick) tracks.push({ voice: 'kick', notes: drum(o.kick), gain: 0.36 }, { voice: 'snare', notes: drum(o.snare!), gain: 0.09 }, { voice: 'hat', notes: drum(o.hat!), gain: 0.045 });
  return { bpm, swing: o.swing, tracks };
}

export const SONGS = {
  // A lullaby in three for the title and the bedroom.
  schlaflied: band(96, 'C Em Am F C Em Dm G C G Am Em F C Dm G',
    'E5 - - G5 - - | B4 - - E5 - - | C5 - D5 E5 - C5 | A4 - - - - - | G4 - - C5 - E5 | D5 - - B4 - - | F5 - E5 D5 - A4 | B4 - - D5 - - | G5 - - E5 - C5 | D5 - - B4 - G4 | C5 - E5 A5 - G5 | E5 - - B4 - - | A5 - G5 F5 - A4 | G5 - E5 C5 - - | D5 - F5 E5 - D5 | B4 - - G4 - -',
    { bass: '1.....2.....', pluck: '..1.2...3.2.', lead: 'sine' }),
  karte: band(104, 'F Am Dm Bb F C Bb C',
    'A4 - C5 - F5 - - E5 | E5 - C5 - A4 - - - | F5 - E5 D5 A4 - D5 - | D5 - - F5 Bb4 - - - | C5 - F5 - A5 - G5 F5 | G5 - E5 - C5 - - - | D5 - F5 - Bb5 - A5 F5 | G5 - - - E5 - C5 -',
    { swing: 0.22, bass: '1.....2.1...2...', pluck: '..0.1.2...3.2.1.', kick: 'x.........x.....', snare: '............x...', hat: '..x...x...x...x.' }),
  keller: band(112, 'Am Dm Am E F C Dm E',
    'A4 - . C5 - . E5 - | D5 - . F5 - E5 D5 - | C5 - . A4 - . E4 - | G#4 - B4 - - - . . | A4 - C5 - F5 - . E5 | E5 - . G5 - E5 C5 - | D5 - . A4 - D5 F5 - | E5 - - D5 B4 - G#4 -',
    { swing: 0.28, bass: '1..2..1...2.1.2.', pluck: '..1...2...1...3.', kick: 'x.....x...x.....', snare: '....x.......x..x', hat: 'x.x.x.x.x.x.x.xx', counter: '3...2...1...2.3.' }),
  kueche: band(126, 'C C F C Am D G G',
    'G5 . E5 . C5 . E5 . | G5 - A5 G5 E5 - . . | A5 . F5 . C5 . F5 . | E5 - G5 E5 C5 - . . | A4 . C5 . E5 . A5 . | F#5 - A5 F#5 D5 - . . | G5 - F5 - E5 - D5 - | B4 - D5 - G4 - - -',
    { swing: 0.18, bass: '1...2...1...2.1.', pluck: '..2...2...2...3.', lead: 'square', kick: 'x...x...x...x...', snare: '..x...x...x...x.', hat: 'x..xx..xx..xx.xx', counter: '0.1.2.3.2.1.2.3.' }),
  bad: band(116, 'F Dm Bb C F Am Gm C',
    'C5 . F5 . A5 . F5 . | D5 - F5 - A4 - . . | Bb4 . D5 . F5 . D5 . | E5 - G5 - C5 - . . | A5 . F5 . C5 . F5 A5 | G5 - E5 - C5 - . . | Bb4 . D5 . G5 - F5 D5 | E5 - C5 - G4 - - -',
    { swing: 0.24, bass: '1.....1.2.....2.', pluck: '0...2...3...2.1.', lead: 'sine', kick: 'x.......x.......', snare: '....x.......x...', hat: '..x...xx..x...xx', counter: '..3...2...3.1.2.' }),
  unterbett: band(98, 'Cm Ab Fm G Cm Eb Ab G',
    'G4 - - C5 - - Eb5 - | D5 - C5 - Ab4 - - - | F5 - - Eb5 - C5 Ab4 - | G4 - B4 - D5 - - - | C5 - Eb5 - G5 - - F5 | G5 - Eb5 - Bb4 - - - | C5 - Eb5 - Ab5 - G5 F5 | D5 - - B4 - - G4 -',
    { swing: 0.3, bass: '1.......2...1...', pluck: '0..1..2..3..2.1.', lead: 'sine', kick: 'x......x..x.....', snare: '........x.......', hat: '..x..x..x..x..xx', counter: '3.....2.....1...' }),
  boss: band(140, 'Dm Dm Bb C Dm Gm A A',
    'D5 D5 F5 D5 A5 - G5 F5 | D5 D5 F5 D5 C5 - A4 - | Bb4 D5 F5 - Bb5 - A5 F5 | G5 - E5 C5 G5 - - - | A5 - F5 D5 A4 - D5 F5 | G5 - Bb5 G5 D5 - Bb4 - | C#5 - E5 - A5 - G5 E5 | C#5 - A4 - E5 - C#5 -',
    { bass: '1.1.2.1.1.1.2.12', pluck: '0213021302130213', lead: 'square', kick: 'x..x..x.x..x..x.', snare: '....x..x....x..x', hat: 'xxx.xxx.xxx.xxxx', counter: '3232101232321012' }),
} satisfies Record<string, Song>;
export type SongName = keyof typeof SONGS;

export const SFX = {
  tap: { wave: 'triangle', from: 540, to: 720, time: 0.07, gain: 0.2 }, back: { wave: 'triangle', from: 520, to: 350, time: 0.09, gain: 0.18 }, nope: { wave: 'square', from: 180, to: 140, time: 0.13, gain: 0.08, soft: 900 },
  nehmen: { wave: 'noise', from: 2600, to: 4200, time: 0.06, gain: 0.1, vary: 1 }, ziehen: { wave: 'noise', from: 1900, to: 3400, time: 0.07, gain: 0.1, vary: 2, gap: 0.03 }, legen: { wave: 'noise', from: 2600, to: 900, time: 0.12, gain: 0.14 }, mischen: { wave: 'noise', from: 1500, to: 3600, time: 0.32, gain: 0.12, attack: 0.08 },
  patsch: { wave: 'noise', from: 1500, to: 260, time: 0.12, gain: 0.3, vary: 2, gap: 0.03, and: { wave: 'sine', from: 210, to: 70, time: 0.13, gain: 0.32, vary: 2, gap: 0.03 } },
  wumms: { wave: 'noise', from: 900, to: 120, time: 0.24, gain: 0.4, and: { wave: 'sine', from: 170, to: 38, time: 0.32, gain: 0.5 } },
  dumpf: { wave: 'noise', from: 520, to: 200, time: 0.12, gain: 0.26, vary: 2, gap: 0.03 }, quietsch: { wave: 'sine', from: 720, to: 1250, time: 0.1, gain: 0.07, vary: 3, gap: 0.08 },
  kissen: { wave: 'noise', from: 420, to: 1200, time: 0.18, gain: 0.2, attack: 0.03, gap: 0.05 }, heilen: { wave: 'triangle', from: 523, time: 0.32, gain: 0.17, arp: [0, 4, 7, 12], echo: 0.4 }, au: { wave: 'triangle', from: 480, to: 210, time: 0.2, gain: 0.18, vary: 1, and: { wave: 'noise', from: 800, to: 200, time: 0.12, gain: 0.22 } },
  stark: { wave: 'triangle', from: 330, time: 0.24, gain: 0.16, arp: [0, 5, 12], echo: 0.25, gap: 0.06 }, schwach: { wave: 'triangle', from: 440, time: 0.26, gain: 0.14, arp: [0, -3, -7], gap: 0.06 }, kichern: { wave: 'triangle', from: 880, time: 0.24, gain: 0.1, arp: [0, 3, 0, 4, 0], vary: 2, gap: 0.08 }, abwehr: { wave: 'square', from: 988, time: 0.16, gain: 0.06, arp: [0, -5] },
  verbraucht: { wave: 'noise', from: 3000, to: 5200, time: 0.22, gain: 0.08, attack: 0.05 }, puste: { wave: 'sine', from: 392, to: 784, time: 0.16, gain: 0.16 }, traum: { wave: 'triangle', from: 392, time: 0.6, gain: 0.16, arp: [0, 4, 7, 11, 14], echo: 0.6 },
  boing: { wave: 'triangle', from: 140, to: 760, time: 0.42, gain: 0.32, vibrato: 0.35, and: { wave: 'noise', from: 1400, to: 200, time: 0.2, gain: 0.25 } },
  maeh: { wave: 'sawtooth', from: 420, to: 370, time: 0.24, gain: 0.07, soft: 1600, vibrato: 0.07, vary: 2, gap: 0.1 }, hopp: { wave: 'sine', from: 320, to: 880, time: 0.2, gain: 0.16, vary: 1 },
  umfallen: { wave: 'triangle', from: 660, to: 120, time: 0.42, gain: 0.18, vary: 2, echo: 0.3, and: { wave: 'noise', from: 700, to: 160, time: 0.25, gain: 0.22 } }, fundstueck: { wave: 'triangle', from: 784, time: 0.16, gain: 0.09, arp: [0, 7], echo: 0.3, gap: 0.05 },
  runde: { wave: 'triangle', from: 440, time: 0.2, gain: 0.12, arp: [0, 7] }, ende: { wave: 'triangle', from: 494, time: 0.2, gain: 0.12, arp: [0, -5] }, knopf: { wave: 'square', from: 1175, time: 0.13, gain: 0.07, arp: [0, 5], echo: 0.2, gap: 0.05 }, kaufen: { wave: 'triangle', from: 523, time: 0.3, gain: 0.2, arp: [0, 4, 7, 12], echo: 0.3, and: { wave: 'square', from: 1175, time: 0.13, gain: 0.05, arp: [0, 5] } },
  naehen: { wave: 'square', from: 220, time: 0.42, gain: 0.05, arp: [0, 12, 0, 12, 0, 12, 0, 12], soft: 2000, and: { wave: 'triangle', from: 659, time: 0.5, gain: 0.17, arp: [0, 5, 9, 12], echo: 0.4 } }, weg: { wave: 'noise', from: 3600, to: 500, time: 0.3, gain: 0.16 }, naschen: { wave: 'square', from: 300, to: 180, time: 0.07, gain: 0.1, soft: 1400, and: { wave: 'triangle', from: 587, time: 0.3, gain: 0.15, arp: [0, 4, 9], echo: 0.3 } },
  schritt: { wave: 'triangle', from: 294, to: 392, time: 0.1, gain: 0.2 }, truhe: { wave: 'triangle', from: 392, time: 0.8, gain: 0.22, arp: [0, 5, 9, 12, 17, 21], echo: 0.6 }, schlafen: { wave: 'sine', from: 392, time: 1.1, gain: 0.2, arp: [0, -3, -5, -8, -12], echo: 0.6 },
  boss: { wave: 'sawtooth', from: 92, to: 58, time: 1, gain: 0.22, soft: 700, vibrato: 0.06, echo: 0.6 }, sieg: { wave: 'triangle', from: 523, time: 0.9, gain: 0.24, arp: [0, 4, 7, 12, 7, 12, 16], echo: 0.5 }, triumph: { wave: 'triangle', from: 523, time: 1.6, gain: 0.26, arp: [0, 4, 7, 12, 7, 12, 16, 24, 19, 24], echo: 0.7 }, verloren: { wave: 'triangle', from: 440, time: 1.3, gain: 0.22, arp: [0, -2, -4, -7, -12], echo: 0.6 }, stern: { wave: 'triangle', from: 880, time: 0.12, gain: 0.1, gap: 0.05 },
} satisfies Record<string, Sfx>;
export type Sound = keyof typeof SFX;
export const play = (audio: Audio, name: Sound, pitch = 0) => audio.sfx(SFX[name], pitch);
