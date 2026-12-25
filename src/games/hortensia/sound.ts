import type { Audio, Sfx, Song, Track } from '@kit/audio';

const CH: Record<string, [string, string[]]> = {
  C: ['C2', ['G3', 'C4', 'E4', 'G4']], Am: ['A1', ['A3', 'C4', 'E4', 'A4']], F: ['F2', ['A3', 'C4', 'F4', 'A4']], G: ['G1', ['G3', 'B3', 'D4', 'G4']], Dm: ['D2', ['A3', 'D4', 'F4', 'A4']], Em: ['E2', ['G3', 'B3', 'E4', 'G4']],
  D: ['D2', ['F#3', 'A3', 'D4', 'F#4']], Bm: ['B1', ['F#3', 'B3', 'D4', 'F#4']], A: ['A1', ['A3', 'C#4', 'E4', 'A4']], Bb: ['Bb1', ['F3', 'Bb3', 'D4', 'F4']], Gm: ['G1', ['G3', 'Bb3', 'D4', 'G4']], Fj: ['F2', ['A3', 'C4', 'E4', 'A4']], E: ['E2', ['G#3', 'B3', 'E4', 'G#4']],
};
const up = (n: string) => n.replace(/\d$/, (d) => String(Number(d) + 1));
interface Band { swing?: number; bass: string; pluck: string; lead?: OscillatorType; drums?: [string, string, string]; bells?: string }
/** `1` and `2` in the bass are the root and its octave, digits in the pluck are chord tones. */
function band(bpm: number, chords: string, tune: string, o: Band): Song {
  const bars = chords.split(' ').map((c) => CH[c]), each = (p: string, f: (n: number, b: [string, string[]]) => string) => bars.map((b) => p.split('').map((c) => (/\d/.test(c) ? f(Number(c), b) : c)).join(' ')).join(' ');
  const tracks: Track[] = [
    { voice: 'triangle', notes: each(o.bass, (n, b) => (n === 2 ? up(b[0]) : b[0])), gain: 0.27, length: 0.8, soft: 560 },
    { voice: 'triangle', notes: each(o.pluck, (n, b) => b[1][n]), gain: 0.085, length: 0.5, soft: 1700, echo: 0.35 },
    { voice: o.lead ?? 'triangle', notes: tune, steps: 2, gain: 0.12, length: 0.92, soft: 2600, echo: 0.4, attack: 0.015 },
  ];
  if (o.bells) tracks.push({ voice: 'sine', notes: each(o.bells, (n, b) => up(up(b[1][n]))), gain: 0.028, length: 0.4, echo: 0.6 });
  if (o.drums) tracks.push({ voice: 'kick', notes: o.drums[0].split('').join(' '), gain: 0.26 }, { voice: 'snare', notes: o.drums[1].split('').join(' '), gain: 0.05 }, { voice: 'hat', notes: o.drums[2].split('').join(' '), gain: 0.03 });
  return { bpm, swing: o.swing, tracks };
}

export const SONGS = {
  // The cave: an unhurried walk that does not get in the way for hours.
  hoehle: band(88, 'C Am F G Em Am Dm G F Em Dm C F G Am G',
    'E5 - G5 - - E5 D5 C5 | A4 - C5 - - - . . | A4 - C5 - F5 - E5 D5 | D5 - - B4 - - . . | G5 - E5 - B4 - E5 - | C5 - - A4 - - . . | F5 - E5 D5 - A4 D5 - | B4 - D5 - G4 - . . | A4 C5 F5 - A5 - G5 F5 | G5 - E5 - - - . . | F5 - D5 - A4 - D5 F5 | E5 - - - C5 - . . | A5 - F5 - C5 - A4 - | B4 - D5 - G5 - - - | E5 - C5 - A4 - C5 - | D5 - - - B4 - . .',
    { swing: 0.24, bass: '1.....2...1.....', pluck: '..0.2...1...3.2.', drums: ['x.........x.....', '........x.......', '..x...x...x...xx'], bells: '......3.......2.' }),
  // The rooms: a music box in three.
  zimmer: band(100, 'F Dm Bb C F Am Bb C Dm Am Bb F Gm C F C',
    'A4 - C5 F5 - - | D5 - - A4 - - | Bb4 - D5 F5 - D5 | C5 - - - - . | C5 - F5 A5 - G5 | E5 - - C5 - - | D5 - F5 Bb5 - A5 | G5 - - - - . | A5 - F5 D5 - F5 | E5 - C5 A4 - - | D5 - Bb4 F4 - Bb4 | C5 - A4 F4 - - | G4 - Bb4 D5 - G5 | E5 - D5 C5 - - | F5 - - A4 - C5 | E5 - - - . .',
    { lead: 'sine', bass: '1.....2.....', pluck: '..1.3...2.3.', bells: '3.....1.....' }),
  // The puzzle box: curious, on tiptoe.
  raetsel: band(96, 'Am Dm Am E F Dm E Am',
    'A4 . C5 . E5 . D5 C5 | D5 - F5 - - - . . | E5 . C5 . A4 . C5 E5 | B4 - G#4 - - - . . | A4 . C5 . F5 . E5 C5 | D5 - A4 - F4 - . . | G#4 . B4 . E5 . D5 B4 | C5 - A4 - - - . .',
    { swing: 0.2, bass: '1...2...1...2.1.', pluck: '..1...3...2...3.', drums: ['x.......x.......', '....x.......x...', 'x.x.x.x.x.x.x.x.'], bells: '..........3.2...' }),
  // The mine: slow steps, drops of water, something sparkles ahead.
  stollen: band(76, 'Dm Bb Gm A Dm F Gm A Bb F Gm Dm Bb Gm A Dm',
    'D5 - - A4 F4 - . . | D5 - F5 - D5 - . . | Bb4 - - G4 D5 - - . | C#5 - - - A4 - . . | D5 - - A4 F5 - E5 D5 | C5 - - - A4 - . . | Bb4 - D5 - G5 - F5 D5 | E5 - - - - . . . | F5 - - D5 Bb4 - . . | A4 - C5 - F5 - . . | D5 - - Bb4 G4 - Bb4 - | A4 - - - . . . . | F5 - D5 - Bb4 - . . | G4 - Bb4 - D5 - . . | C#5 - E5 - A4 - C#5 - | D5 - - - - . . .',
    { bass: '1.......2.......', pluck: '..1.2...3...2...', drums: ['x...............', '............x...', '....x.......x.x.'], bells: '......3.....2.3.' }),
} satisfies Record<string, Song>;
export type SongName = keyof typeof SONGS;

export const SFX = {
  tap: { wave: 'triangle', from: 520, to: 690, time: 0.07, gain: 0.17 }, zu: { wave: 'triangle', from: 500, to: 340, time: 0.09, gain: 0.15 }, nein: { wave: 'triangle', from: 210, to: 160, time: 0.14, gain: 0.16, soft: 900 },
  nehmen: { wave: 'noise', from: 2200, to: 3600, time: 0.06, gain: 0.08, vary: 1 }, legen: { wave: 'noise', from: 1500, to: 500, time: 0.08, gain: 0.13, vary: 1, and: { wave: 'sine', from: 190, to: 110, time: 0.08, gain: 0.16 } },
  legte: { wave: 'triangle', from: 392, to: 400, time: 0.2, gain: 0.2, arp: [0, 7, 12], echo: 0.25, and: { wave: 'noise', from: 1200, to: 300, time: 0.09, gain: 0.14 } },
  glut: { wave: 'triangle', from: 440, to: 460, time: 0.26, gain: 0.22, arp: [0, 4, 7, 12], echo: 0.4, and: { wave: 'noise', from: 500, to: 2400, time: 0.24, gain: 0.15, attack: 0.03 } },
  fauch: { wave: 'noise', from: 420, to: 1500, time: 0.42, gain: 0.2, attack: 0.06, and: { wave: 'sine', from: 150, to: 90, time: 0.3, gain: 0.12 } },
  geroell: { wave: 'noise', from: 700, to: 260, time: 0.12, gain: 0.24, vary: 2 }, bruch: { wave: 'noise', from: 900, to: 140, time: 0.28, gain: 0.3, vary: 2, and: { wave: 'sine', from: 160, to: 60, time: 0.18, gain: 0.25 } },
  fund: { wave: 'sine', from: 300, to: 620, time: 0.11, gain: 0.2, vary: 2 }, gluecksfund: { wave: 'triangle', from: 660, to: 670, time: 0.16, gain: 0.14, arp: [0, 5, 12], echo: 0.3 }, truhe: { wave: 'noise', from: 600, to: 1500, time: 0.07, gain: 0.1, and: { wave: 'square', from: 130, to: 180, time: 0.06, gain: 0.05, soft: 700 } },
  taler: { wave: 'square', from: 1180, to: 1190, time: 0.12, gain: 0.05, arp: [0, 5], soft: 4200, echo: 0.2, gap: 0.05 }, hort: { wave: 'triangle', from: 320, to: 480, time: 0.16, gain: 0.18, arp: [0, 3, 7] },
  danke: { wave: 'triangle', from: 523, to: 523, time: 0.42, gain: 0.2, arp: [0, 4, 7, 12, 16], echo: 0.4 }, neu: { wave: 'sine', from: 784, to: 784, time: 0.36, gain: 0.16, arp: [0, 7, 12, 19], echo: 0.5 },
  kauf: { wave: 'triangle', from: 392, to: 392, time: 0.5, gain: 0.22, arp: [0, 4, 7, 12, 7, 12], echo: 0.4, and: { wave: 'noise', from: 300, to: 120, time: 0.16, gain: 0.3 } }, farbe: { wave: 'sine', from: 500, to: 900, time: 0.18, gain: 0.16, echo: 0.3 },
  fest: { wave: 'triangle', from: 523, to: 523, time: 0.9, gain: 0.22, arp: [0, 4, 7, 12, 7, 12, 16, 19], echo: 0.5 }, knack: { wave: 'noise', from: 2600, to: 900, time: 0.09, gain: 0.3, vary: 1 }, schlupf: { wave: 'sine', from: 660, to: 1100, time: 0.22, gain: 0.2, vibrato: 12, echo: 0.3 },
  quiek: { wave: 'sine', from: 880, to: 1250, time: 0.12, gain: 0.13, vary: 3, gap: 0.08 }, schnipp: { wave: 'noise', from: 4200, to: 2400, time: 0.08, gain: 0.2 }, gaehn: { wave: 'sine', from: 520, to: 260, time: 0.5, gain: 0.14, vibrato: 5 }, blaettern: { wave: 'noise', from: 1800, to: 3400, time: 0.12, gain: 0.1 },
} satisfies Record<string, Sfx>;
export type SfxName = keyof typeof SFX;
// Shifted copies are kept, so the shortest gap between two plays also holds for them.
const shifted = new Map<string, Sfx>();
export function play(audio: Audio, name: SfxName, semi = 0) {
  const base: Sfx = SFX[name];
  if (!semi) return audio.sfx(base);
  const key = name + semi; let s = shifted.get(key);
  if (!s) { const k = 2 ** (semi / 12); shifted.set(key, (s = { ...base, from: base.from * k, to: base.to && base.to * k })); }
  audio.sfx(s);
}
