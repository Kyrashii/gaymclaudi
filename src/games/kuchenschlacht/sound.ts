import type { Audio, Sfx, Song, Track } from '@kit/audio';
import type { WorldId } from './sim/maps';

const CHORDS: Record<string, [bass: string, tones: string[]]> = {
  C: ['C2', ['G3', 'C4', 'E4', 'G4']], G: ['G1', ['G3', 'B3', 'D4', 'G4']], Am: ['A1', ['A3', 'C4', 'E4', 'A4']], F: ['F1', ['A3', 'C4', 'F4', 'A4']], Dm: ['D2', ['A3', 'D4', 'F4', 'A4']], Em: ['E2', ['G3', 'B3', 'E4', 'G4']], G7: ['G1', ['F3', 'B3', 'D4', 'F4']],
  A7: ['A1', ['G3', 'C#4', 'E4', 'A4']], D: ['D2', ['F#3', 'A3', 'D4', 'F#4']], Bm: ['B1', ['F#3', 'B3', 'D4', 'F#4']], A: ['A1', ['A3', 'C#4', 'E4', 'A4']], E7: ['E2', ['G#3', 'B3', 'D4', 'G#4']], Bb: ['Bb1', ['Bb3', 'D4', 'F4', 'Bb4']], Eb: ['Eb2', ['G3', 'Bb3', 'Eb4', 'G4']], Gm: ['G1', ['G3', 'Bb3', 'D4', 'G4']], Cm: ['C2', ['G3', 'C4', 'Eb4', 'G4']],
};
interface Score { swing?: number; /** Patterns in sixteenths; their length sets the length of a bar. */ bass: string; pluck: string; lead?: OscillatorType; second?: string; drums: [kick: string, snare: string, hat: string]; hot: string }

/** Oom-pah bass, plucked chords, a bell tune in eighths, drums that join when guests arrive. */
function song(bpm: number, chords: string, tune: string, o: Score): Song {
  const bars = chords.split(' ').map((c) => CHORDS[c]);
  const fill = (p: string, f: (n: number, bar: (typeof bars)[number]) => string) => bars.map((b) => p.split('').map((ch) => (ch === '.' || ch === '-' ? ch : f(Number(ch), b))).join(' ')).join(' ');
  const up = (n: string) => n.replace(/\d$/, (d) => String(Number(d) + 1)), rep = (p: string) => p.split('').join(' ');
  const tracks: Track[] = [
    { voice: 'triangle', notes: fill(o.bass, (n, [b, t]) => (n === 5 ? t[0].replace(/\d$/, '2') : n > 1 ? up(b) : b)), gain: 0.36, length: 0.6, soft: 800 },
    { voice: 'triangle', notes: fill(o.pluck, (_n, [, t]) => `${t[1]}+${t[2]}+${t[3]}`), gain: 0.13, length: 0.45, soft: 1800, attack: 0.004 },
    { voice: o.lead ?? 'sine', notes: tune, steps: 2, gain: 0.19, length: 0.8, echo: 0.35, attack: 0.006 },
    { voice: 'square', notes: tune, steps: 2, gain: 0.022, length: 0.35, soft: 2600, attack: 0.004 },
    { voice: 'kick', notes: rep(o.drums[0]), gain: 0.36, layer: 'drums' }, { voice: 'snare', notes: rep(o.drums[1]), gain: 0.1, layer: 'drums' }, { voice: 'hat', notes: rep(o.drums[2]), gain: 0.05, layer: 'drums' },
    { voice: 'square', notes: fill(o.hot, (n, [, t]) => up(t[n])), gain: 0.04, length: 0.45, soft: 3000, echo: 0.25, layer: 'hot' },
  ];
  return { bpm, swing: o.swing, tracks };
}
const POLKA: Score = { bass: '1...5...1...5...', pluck: '..1...1...1...1.', drums: ['x.......x.......', '....x.......x...', '..x...x...x...x.'], hot: '3.2.1.2.3.2.1.2.' };

export const SONGS: Record<WorldId | 'menu' | 'boss' | 'reise', Song> = {
  // A slow waltz: twelve sixteenths to the bar.
  menu: song(104, 'C Am F G C Em Dm G7 F G Em Am Dm G7 C C',
    'E5 - G5 - E5 - | C5 - E5 - A4 - | A4 - C5 - F5 - | D5 - - - B4 - | E5 - G5 - C6 - | B5 - G5 - E5 - | F5 - E5 - D5 - | G5 - - - . . | A5 - F5 - C5 - | B5 - G5 - D5 - | G5 - E5 - B4 - | C5 - - - E5 - | F5 - D5 - A4 - | B4 - D5 - F5 - | E5 - - - C5 - | C5 - - - . .',
    { bass: '1...........', pluck: '....1...1...', drums: ['x...........', '........x...', '....x...x...'], hot: '1.2.3.2.3.2.' }),
  wiese: song(120, 'C C F G C Am Dm G7 F C G Am Dm G C G7',
    'G4 C5 E5 C5 G5 - E5 - | D5 E5 D5 C5 G4 - - - | A4 C5 F5 A5 G5 F5 E5 F5 | D5 - B4 - G4 - . . | G4 C5 E5 C5 G5 - A5 G5 | E5 - C5 - A4 - C5 - | D5 F5 E5 D5 A4 - D5 - | G5 F5 D5 B4 G4 - - - | A5 - F5 A5 C6 - A5 - | G5 - E5 G5 C5 - - - | B4 D5 G5 D5 B5 - G5 - | A5 G5 E5 C5 A4 - . . | F5 - D5 F5 A5 - F5 - | G5 - D5 G5 B5 - G5 - | C6 - G5 E5 C5 - E5 - | D5 - B4 - G4 - . .',
    { ...POLKA, swing: 0.12 }),
  strand: song(104, 'F Bb C F Dm Gm C F Bb C Am Dm Gm C F C',
    'C5 - F5 A5 - G5 F5 - | D5 - F5 Bb5 - A5 F5 - | G5 - E5 G5 - C5 - . | A5 - F5 C5 - - . . | D5 - F5 A5 - F5 D5 - | Bb4 - D5 G5 - F5 D5 - | E5 - G5 C6 - Bb5 G5 - | A5 - - F5 - - . . | F5 F5 - D5 F5 - Bb5 - | G5 G5 - E5 G5 - C6 - | E5 - A5 - C6 - A5 - | F5 - D5 - A4 - - . | Bb4 - D5 - G5 - Bb5 - | C6 - Bb5 G5 E5 - C5 - | F5 - A5 F5 C5 - F5 - | G5 - E5 - C5 - . .',
    { bass: '1..1..5.1..1..5.', pluck: '..1..1..1..1..1.', drums: ['x..x....x..x....', '....x..x....x...', 'x.x.x.x.x.x.x.x.'], hot: '3..2..1.3..2..1.', swing: 0.06 }),
  fest: song(112, 'Am Dm E7 Am F C E7 Am Dm Am E7 Am F Dm E7 E7',
    'A4 - C5 E5 - D5 C5 B4 | D5 - F5 A5 - G5 F5 E5 | E5 - G#4 B4 - D5 C5 B4 | C5 - A4 - E4 - . . | A4 C5 F5 - A5 - G5 F5 | E5 G5 C5 - E5 - - . | D5 B4 G#4 B4 D5 - F5 - | E5 - C5 - A4 - . . | F5 - D5 F5 A5 - F5 - | E5 - C5 E5 A5 - E5 - | D5 - B4 D5 G#5 - E5 - | A5 - E5 C5 A4 - . . | C5 F5 A5 F5 C6 - A5 - | A4 D5 F5 D5 A5 - F5 - | B4 E5 G#5 E5 B5 - G#5 - | E5 - D5 - B4 - G#4 -',
    { ...POLKA, bass: '1...5...1...5.1.', lead: 'triangle', swing: 0.2, hot: '1.3.2.3.1.3.2.3.' }),
  winter: song(116, 'D G D A Bm G A7 D G A D Bm G A D A',
    'D5 F#5 A5 F#5 D6 - A5 - | B5 - G5 B5 D6 - B5 - | A5 F#5 D5 F#5 A5 - F#5 - | E5 - C#5 E5 A4 - . . | B4 D5 F#5 D5 B5 - F#5 - | G5 - B5 - D6 - B5 - | A5 G5 E5 C#5 G5 - E5 - | D5 - F#5 - A5 - . . | B5 D6 B5 G5 D5 - G5 - | C#6 - A5 E5 C#5 - E5 - | D6 - A5 F#5 A5 - F#5 - | B5 - F#5 D5 B4 - - . | G5 - B5 G5 D5 - B4 - | A4 C#5 E5 A5 C#6 - A5 - | D6 - A5 - F#5 - D5 - | E5 - C#5 - A4 - . .',
    { bass: '1...5...1...5...', pluck: '..1.1...1.1...1.', drums: ['x.......x.......', '....x.......x...', 'x.xxx.xxx.xxx.xx'], hot: '3.1.2.1.3.1.2.1.' }),
  // The night shift hums while the belt runs.
  stube: song(108, 'F Dm Gm C F Dm Bb C Am D Gm C F A7 Dm C',
    'A4 - C5 - F5 - E5 C5 | D5 - - F5 A4 - - . | Bb4 - D5 - G5 - F5 D5 | E5 - - C5 G4 - . . | A4 - C5 - F5 - A5 G5 | F5 - D5 - A4 - D5 - | D5 F5 Bb5 - A5 - F5 - | G5 - E5 - C5 - . . | C6 - A5 - E5 - A5 - | F#5 - A5 - D5 - . . | Bb5 - G5 - D5 - G5 - | E5 G5 C6 - Bb5 - G5 - | A5 - F5 - C5 - F5 - | E5 - C#5 - A4 - E5 - | F5 - A5 - D5 - F5 - | E5 - D5 - C5 - . .',
    { bass: '1..15..11..15...', pluck: '....1..1....1.1.', drums: ['x.....x.x.......', '....x.......x..x', 'x.xxx.xxx.xxx.xx'], hot: '1.2.3.2.1.3.2.3.', swing: 0.24 }),
  // Open road, windows down.
  reise: song(126, 'G D Em C G D C D C G Am Em C D G D',
    'G4 B4 D5 - B4 D5 G5 - | F#5 - D5 - A4 - - . | G4 B4 E5 - B4 E5 G5 - | E5 D5 C5 - G4 - . . | B4 D5 G5 - A5 G5 D5 - | F#5 E5 D5 - A5 - - . | G5 - E5 - C5 E5 G5 - | F#5 - A5 - D5 - . . | E5 G5 C6 - B5 A5 G5 - | D5 G5 B5 - A5 G5 D5 - | C5 E5 A5 - G5 E5 C5 - | B4 E5 G5 - E5 - - . | C5 E5 G5 E5 C6 - G5 - | A5 F#5 D5 F#5 A5 - C6 - | B5 - G5 - D5 - B4 - | A4 - D5 - F#5 - . .',
    { bass: '1..15...1..15.1.', pluck: '..1...1...1...1.', drums: ['x..x....x..x....', '....x.......x...', 'x.x.x.x.x.x.x.x.'], hot: '1.2.3.2.1.2.3.2.', swing: 0.16 }),
  boss: song(148, 'Cm Cm Bb G Cm Eb Gm G',
    'C5 C5 Eb5 C5 G5 - F5 Eb5 | D5 Eb5 D5 C5 G4 - - - | D5 D5 F5 D5 Bb5 - G5 F5 | D5 - B4 - G4 - B4 - | C5 Eb5 G5 - C6 - Bb5 G5 | G5 - Eb5 - Bb4 - Eb5 - | D5 G5 Bb5 - A5 G5 F#5 G5 | B5 - G5 - D5 - B4 -',
    { bass: '1.1.5.1.1.1.5.1.', pluck: '..1...1...1...1.', lead: 'triangle', drums: ['x...x...x...x...', '....x.......x..x', 'xxxxxxxxxxxxxxxx'], hot: '3231323132313231' }),
};

const s = <T extends Record<string, Sfx>>(x: T) => x;
export const SFX = s({
  tap: { wave: 'triangle', from: 620, to: 820, time: 0.07, gain: 0.22 }, back: { wave: 'triangle', from: 560, to: 380, time: 0.09, gain: 0.2 }, nope: { wave: 'square', from: 190, to: 140, time: 0.14, gain: 0.1, soft: 900 },
  build: { wave: 'sine', from: 260, to: 520, time: 0.14, gain: 0.3, and: { wave: 'noise', from: 900, to: 300, time: 0.12, gain: 0.18 } },
  upgrade: { wave: 'triangle', from: 523, time: 0.36, gain: 0.24, arp: [0, 4, 7, 12], echo: 0.35 }, master: { wave: 'triangle', from: 392, time: 0.9, gain: 0.28, arp: [0, 4, 7, 12, 16, 19, 24], echo: 0.6 },
  sell: { wave: 'square', from: 1040, time: 0.18, gain: 0.07, arp: [0, -5, 4], soft: 4000 }, coin: { wave: 'square', from: 1180, time: 0.1, gain: 0.032, arp: [0, 5], soft: 5000, gap: 0.07, vary: 0.4 },
  toaster: { wave: 'triangle', from: 880, to: 1500, time: 0.05, gain: 0.07, vary: 2, gap: 0.07 }, waffel: { wave: 'noise', from: 900, to: 2600, time: 0.14, gain: 0.12, gap: 0.1 }, muffin: { wave: 'sine', from: 190, to: 90, time: 0.16, gain: 0.26, gap: 0.09, vary: 1 },
  splash: { wave: 'noise', from: 700, to: 240, time: 0.18, gain: 0.2, gap: 0.08, vary: 2 }, pfeffer: { wave: 'noise', from: 3600, to: 1400, time: 0.12, gain: 0.08, gap: 0.12, vary: 2 }, sneeze: { wave: 'noise', from: 1400, to: 4200, time: 0.24, gain: 0.2, gap: 0.3, and: { wave: 'sawtooth', from: 700, to: 260, time: 0.18, gain: 0.05, soft: 2200, gap: 0.3 } },
  eis: { wave: 'triangle', from: 1320, to: 1760, time: 0.08, gain: 0.06, vary: 2, gap: 0.09 }, freeze: { wave: 'triangle', from: 1760, time: 0.2, gain: 0.07, arp: [0, 7, 12], echo: 0.4, gap: 0.16 }, storm: { wave: 'noise', from: 5200, to: 1200, time: 0.4, gain: 0.16, gap: 0.2 },
  tee: { wave: 'noise', from: 1800, to: 2600, time: 0.24, gain: 0.05, attack: 0.05, gap: 0.22 }, nuss: { wave: 'square', from: 320, to: 90, time: 0.09, gain: 0.13, soft: 1800, gap: 0.08, and: { wave: 'noise', from: 2600, to: 900, time: 0.05, gain: 0.16, gap: 0.08 } }, wrap: { wave: 'sine', from: 420, to: 720, time: 0.18, gain: 0.12, vibrato: 0.05, gap: 0.15 },
  full: { wave: 'sine', from: 330, to: 660, time: 0.12, gain: 0.12, vary: 3, gap: 0.05 }, bigFull: { wave: 'triangle', from: 262, time: 1.1, gain: 0.3, arp: [0, 4, 7, 12, 7, 12, 16, 24], echo: 0.6 },
  steal: { wave: 'square', from: 440, to: 220, time: 0.26, gain: 0.11, soft: 1600, arp: [0, -3, -7], echo: 0.3 }, lost: { wave: 'triangle', from: 330, time: 0.6, gain: 0.24, arp: [0, -2, -5, -9], echo: 0.4 }, returned: { wave: 'triangle', from: 659, time: 0.34, gain: 0.22, arp: [0, 5, 9, 12], echo: 0.4 },
  wave: { wave: 'triangle', from: 392, time: 0.4, gain: 0.22, arp: [0, 7, 12], echo: 0.4 }, boss: { wave: 'sawtooth', from: 98, to: 62, time: 1, gain: 0.24, soft: 700, vibrato: 0.05, echo: 0.5 },
  fall: { wave: 'sine', from: 900, to: 180, time: 0.5, gain: 0.14 }, land: { wave: 'sine', from: 150, to: 40, time: 0.3, gain: 0.5, and: { wave: 'noise', from: 600, to: 120, time: 0.28, gain: 0.35 } }, coffee: { wave: 'triangle', from: 440, time: 0.4, gain: 0.2, arp: [0, 3, 7, 10, 14], echo: 0.3 }, dome: { wave: 'sine', from: 1568, to: 1560, time: 0.7, gain: 0.18, echo: 0.6 },
  unplug: { wave: 'square', from: 500, to: 70, time: 0.24, gain: 0.09, soft: 1500, gap: 0.2 }, dig: { wave: 'noise', from: 300, to: 160, time: 0.4, gain: 0.3 }, roar: { wave: 'sawtooth', from: 130, to: 60, time: 0.8, gain: 0.3, soft: 900, vibrato: 0.12, echo: 0.4 }, smoke: { wave: 'noise', from: 500, to: 1500, time: 0.6, gain: 0.22, attack: 0.05 }, clang: { wave: 'square', from: 740, to: 700, time: 0.16, gain: 0.08, soft: 3200 },
  popcorn: { wave: 'triangle', from: 1100, to: 620, time: 0.05, gain: 0.08, vary: 5, gap: 0.05 }, show: { wave: 'triangle', from: 523, time: 0.5, gain: 0.18, arp: [0, 4, 7, 11, 14], echo: 0.4 }, combo: { wave: 'triangle', from: 988, time: 0.18, gain: 0.1, arp: [0, 7], echo: 0.3, gap: 0.5 },
  boing: { wave: 'sine', from: 160, to: 620, time: 0.3, gain: 0.26, vibrato: 0.1, gap: 0.2 }, gone: { wave: 'sine', from: 420, to: 120, time: 0.24, gain: 0.18 }, set: { wave: 'sine', from: 300, to: 480, time: 0.16, gain: 0.14, gap: 0.1 },
  lever: { wave: 'square', from: 220, to: 330, time: 0.2, gain: 0.1, soft: 1600, and: { wave: 'noise', from: 500, to: 1400, time: 0.3, gain: 0.2 } }, rally: { wave: 'sawtooth', from: 392, time: 0.36, gain: 0.08, arp: [0, 5, 0, 7], soft: 2400, gap: 0.5 }, fade: { wave: 'sine', from: 900, to: 500, time: 0.3, gain: 0.06, vibrato: 0.2, gap: 0.3 },
  go: { wave: 'triangle', from: 523, time: 0.14, gain: 0.18, arp: [0, 7] }, pan: { wave: 'square', from: 420, to: 260, time: 0.07, gain: 0.06, soft: 2600, vary: 2, gap: 0.12 }, spoon: { wave: 'sine', from: 210, to: 120, time: 0.1, gain: 0.16, vary: 2, gap: 0.12 }, radish: { wave: 'triangle', from: 700, to: 1100, time: 0.06, gain: 0.06, vary: 3, gap: 0.1 },
  whirl: { wave: 'noise', from: 700, to: 3000, time: 0.36, gain: 0.22, and: { wave: 'square', from: 520, to: 260, time: 0.12, gain: 0.1, soft: 2600 } }, woof: { wave: 'sawtooth', from: 330, to: 150, time: 0.2, gain: 0.26, soft: 1100, and: { wave: 'noise', from: 900, to: 400, time: 0.14, gain: 0.14 } }, express: { wave: 'triangle', from: 659, time: 0.4, gain: 0.2, arp: [0, 5, 9, 12, 17], echo: 0.3 },
  honk: { wave: 'square', from: 392, time: 0.26, gain: 0.08, arp: [0, 5, 0], soft: 1800, echo: 0.2 }, motor: { wave: 'sawtooth', from: 74, to: 118, time: 1.3, gain: 0.12, soft: 420, vibrato: 0.2, attack: 0.1 },
  nap: { wave: 'sine', from: 392, time: 0.6, gain: 0.16, arp: [0, -3, -7], echo: 0.4 }, level: { wave: 'triangle', from: 587, time: 0.5, gain: 0.22, arp: [0, 4, 7, 12], echo: 0.5 }, cards: { wave: 'triangle', from: 440, time: 0.5, gain: 0.2, arp: [0, 5, 7, 12], echo: 0.5 }, bang: { wave: 'noise', from: 2200, to: 600, time: 0.1, gain: 0.1, gap: 0.08, vary: 3 }, caught: { wave: 'square', from: 300, time: 0.26, gain: 0.1, arp: [0, 6], soft: 1800 },
  star: { wave: 'triangle', from: 784, time: 0.3, gain: 0.24, arp: [0, 4, 12], echo: 0.5 }, won: { wave: 'triangle', from: 523, time: 1.3, gain: 0.28, arp: [0, 4, 7, 12, 7, 12, 16, 24], echo: 0.6 }, over: { wave: 'triangle', from: 440, time: 1.1, gain: 0.24, arp: [0, -2, -4, -7, -12], echo: 0.5 },
});
export const play = (audio: Audio, name: keyof typeof SFX, pitch = 0) => audio.sfx(SFX[name], pitch);
