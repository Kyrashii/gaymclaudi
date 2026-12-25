import type { Audio, Sfx, Song, Track } from '@kit/audio';

const CHORDS: Record<string, [string, string[]]> = {
  C: ['C2', ['G3', 'C4', 'E4', 'G4']], F: ['F2', ['A3', 'C4', 'F4', 'A4']], G: ['G2', ['G3', 'B3', 'D4', 'G4']], Am: ['A2', ['A3', 'C4', 'E4', 'A4']], Em: ['E2', ['G3', 'B3', 'E4', 'G4']], Dm: ['D2', ['A3', 'D4', 'F4', 'A4']],
  D: ['D2', ['A3', 'D4', 'F#4', 'A4']], Bm: ['B2', ['F#3', 'B3', 'D4', 'F#4']], A: ['A2', ['A3', 'C#4', 'E4', 'A4']], Bb: ['Bb2', ['Bb3', 'D4', 'F4', 'Bb4']], Gm: ['G2', ['G3', 'Bb3', 'D4', 'G4']], Eb: ['Eb2', ['G3', 'Bb3', 'Eb4', 'G4']], Cm: ['C2', ['G3', 'C4', 'Eb4', 'G4']], Ab: ['Ab2', ['Ab3', 'C4', 'Eb4', 'Ab4']], E: ['E2', ['G#3', 'B3', 'E4', 'G#4']],
};
/** A music box over a soft pad; unhurried, because people think along to it. The melody is written in eighths. */
function song(bpm: number, chords: string, tune: string, o: { bass: string; arp: string; swing?: number; lead?: OscillatorType; tick?: string }): Song {
  const bars = chords.split(' ').map((c) => CHORDS[c]), up = (n: string) => n.replace(/\d$/, (d) => String(Number(d) + 1));
  const fill = (p: string, f: (n: number, b: [string, string[]]) => string) => bars.map((b) => [...p].map((ch) => (ch === '.' || ch === '-' ? ch : f(Number(ch), b))).join(' ')).join(' ');
  const tracks: Track[] = [
    { voice: 'triangle', notes: fill(o.bass, (n, [b, t]) => (n === 1 ? b : n === 2 ? up(b) : t[0])), steps: 2, gain: 0.26, length: 0.8, soft: 620 },
    { voice: 'sine', notes: bars.map(([, t]) => `${t[0]}+${t[1]}+${t[2]} - - -`).join(' '), steps: 1, gain: 0.13, attack: 0.5, length: 1.1, soft: 1200 },
    { voice: 'triangle', notes: fill(o.arp, (n, [, t]) => up(t[n])), gain: 0.05, length: 0.6, soft: 2600, echo: 0.5 },
    { voice: o.lead ?? 'sine', notes: tune, steps: 2, gain: 0.15, length: 0.95, soft: 3000, echo: 0.55, attack: 0.012 },
  ];
  if (o.tick) tracks.push({ voice: 'hat', notes: [...o.tick].map((c) => (c === 'x' ? 'x' : '.')).join(' '), gain: 0.028 });
  return { bpm, swing: o.swing, tracks };
}
const SONGS = {
  menu: song(76, 'F Am Bb C F Dm Gm C', 'C5 - A4 C5 F5 - E5 - | E5 - C5 - A4 - - - | D5 - F5 D5 Bb4 - D5 - | C5 - - - G4 - - - | A4 - C5 F5 A5 - G5 - | F5 - D5 - A4 - - - | Bb4 - D5 G5 F5 - D5 - | C5 - E5 - G5 - - -', { bass: '1...3...', arp: '0.1.2.3.2.1.2.1.', swing: 0.2 }),
  wiese: song(92, 'C Am F G C Em F G', 'E5 - G5 - E5 D5 C5 - | C5 - E5 - A4 - - - | A4 - C5 F5 E5 - C5 - | D5 - - B4 G4 - - - | G4 - C5 E5 G5 - E5 - | B4 - E5 - G5 - - - | A5 - F5 - C5 - F5 - | E5 - D5 - B4 - - -', { bass: '1.3.2.3.', arp: '0..1..2..3..2.1.', swing: 0.22, tick: '....x.......x.x.' }),
  steine: song(80, 'Dm Bb F C Dm Gm Bb A', 'A4 - D5 - F5 - E5 D5 | D5 - - F5 Bb4 - - - | C5 - A4 - F5 - - - | E5 - C5 - G4 - - - | A4 - D5 - A5 - G5 F5 | G5 - D5 - Bb4 - - - | D5 - F5 - Bb5 - A5 - | E5 - C#5 - A4 - - -', { bass: '1...2...', arp: '0.2.1.3.0.2.1.3.' }),
  dorf: song(104, 'D Bm G A D Bm Em A', 'F#5 - D5 F#5 A5 - F#5 - | D5 - F#5 - B4 - - - | G5 - B4 D5 G5 - F#5 - | E5 - C#5 - A4 - - - | A4 - D5 - F#5 E5 D5 - | B4 - D5 F#5 B5 - A5 - | G5 - E5 - B4 - E5 - | C#5 - E5 - A5 - - -', { bass: '1.3.1.3.', arp: '0.3.2.3.1.3.2.3.', swing: 0.28, tick: 'x...x.x.x...x.x.', lead: 'triangle' }),
  berg: song(84, 'Eb Cm Ab Bb Eb Gm Ab Bb', 'Bb4 - Eb5 - G5 - - F5 | Eb5 - - C5 G4 - - - | C5 - Eb5 - Ab5 - G5 - | F5 - - D5 Bb4 - - - | G5 - Bb5 - G5 F5 Eb5 - | D5 - - G5 Bb4 - - - | C5 - Eb5 - C5 - Ab4 - | Bb4 - D5 - F5 - - -', { bass: '1...3.2.', arp: '3.2.1.0.1.2.3.2.' }),
  see: song(88, 'G Em C D G Bm C D', 'D5 - G5 B5 - A5 G5 - | E5 - G5 - B4 - - - | C5 - E5 G5 - E5 C5 - | D5 - F#5 - A4 - - - | B4 - D5 G5 - D5 B4 - | F#5 - D5 - B4 - - - | E5 - G5 - C5 - E5 - | D5 - A5 - F#5 - - -', { bass: '1..32...', arp: '0.1.2.3.1.2.3.2.', swing: 0.12, lead: 'triangle' }),
  mond: song(66, 'C Eb Ab Bb C Eb Gm Bb', 'G4 - - C5 E5 - - - | G5 - - F5 Eb5 - - - | C5 - Eb5 - Ab5 - - - | F5 - - D5 Bb4 - - - | E5 - - G5 C5 - - - | Bb5 - - G5 Eb5 - - - | D5 - G5 - Bb4 - - - | F5 - D5 - Bb4 - - -', { bass: '1.....2.', arp: '0...2...3...1...' }),
  abend: song(72, 'Am F C G Am Dm E Am', 'E5 - - C5 A4 - - - | A4 - C5 - F5 - E5 - | G5 - E5 - C5 - - - | D5 - B4 - G4 - - - | A4 - E5 - A5 - G5 - | F5 - - D5 A4 - - - | B4 - E5 - G#5 - - - | A5 - E5 - C5 - A4 -', { bass: '1...2.3.', arp: '0..2..1..3..2.1.', swing: 0.15 }),
  watte: song(108, 'F Dm Bb C F Am Bb C', 'A4 - C5 A4 F5 - C5 - | D5 - F5 D5 A4 - - - | Bb4 - D5 Bb4 G5 - F5 - | E5 - C5 - G4 - - - | F5 - A5 F5 C5 - A4 - | C5 - E5 - A5 - - - | G5 - F5 D5 Bb4 - D5 - | C5 - E5 - C5 - - -', { bass: '1.3.2.3.', arp: '0.2.3.2.1.2.3.2.', swing: 0.3, tick: '....x.......x...', lead: 'triangle' }),
};
export type Tune = keyof typeof SONGS;
export const JUKEBOX = Object.keys(SONGS) as (keyof typeof SONGS)[];
export const TUNES: Tune[] = ['wiese', 'dorf', 'wiese', 'steine', 'dorf', 'steine', 'berg', 'abend', 'see', 'mond', 'watte'];
export const tune = (audio: Audio, t: Tune | null) => audio.play(t && SONGS[t]);

const SFX = {
  tap: { wave: 'triangle', from: 560, to: 760, time: 0.07, gain: 0.22 },
  back: { wave: 'triangle', from: 560, to: 360, time: 0.09, gain: 0.2 },
  step: { wave: 'sine', from: 300, to: 190, time: 0.07, gain: 0.16, vary: 1.5, and: { wave: 'noise', from: 900, to: 500, time: 0.04, gain: 0.05 } },
  patter: { wave: 'sine', from: 520, to: 380, time: 0.06, gain: 0.09, vary: 2 },
  push: { wave: 'noise', from: 420, to: 260, time: 0.2, gain: 0.26, attack: 0.02, and: { wave: 'sine', from: 120, to: 95, time: 0.16, gain: 0.2 } },
  splash: { wave: 'noise', from: 1400, to: 380, time: 0.4, gain: 0.3, echo: 0.3, and: { wave: 'sine', from: 260, to: 700, time: 0.22, gain: 0.12 } },
  turn: { wave: 'sine', from: 392, time: 0.36, gain: 0.13, arp: [0, 5, 9], echo: 0.5, and: { wave: 'noise', from: 500, to: 1900, time: 0.34, gain: 0.07, attack: 0.12 } },
  bright: { wave: 'triangle', from: 640, to: 420, time: 0.24, gain: 0.2, vibrato: 0.09, gap: 0.3 },
  blocked: { wave: 'triangle', from: 170, to: 120, time: 0.09, gain: 0.2 },
  undo: { wave: 'triangle', from: 420, to: 620, time: 0.09, gain: 0.14 },
  clover: { wave: 'triangle', from: 784, time: 0.5, gain: 0.2, arp: [0, 4, 7, 12, 16], echo: 0.6 },
  rune: { wave: 'sine', from: 880, time: 0.35, gain: 0.13, arp: [0, 7], echo: 0.7 },
  gate: { wave: 'noise', from: 220, to: 130, time: 0.42, gain: 0.34, attack: 0.05, and: { wave: 'triangle', from: 196, time: 0.5, gain: 0.16, arp: [0, 7, 12], echo: 0.5 } },
  meow: { wave: 'sawtooth', from: 620, to: 430, time: 0.3, gain: 0.07, soft: 1500, attack: 0.06, vibrato: 0.03, vary: 2 },
  grow: { wave: 'sine', from: 220, to: 640, time: 0.3, gain: 0.15, vary: 1, gap: 0.05 },
  bloom: { wave: 'sine', from: 520, to: 780, time: 0.12, gain: 0.08, vary: 3, gap: 0.04 },
  puff: { wave: 'noise', from: 700, to: 1300, time: 0.4, gain: 0.1, attack: 0.14 },
  dive: { wave: 'sine', from: 300, to: 900, time: 0.35, gain: 0.18, echo: 0.4 },
  won: { wave: 'triangle', from: 523, time: 1, gain: 0.22, arp: [0, 4, 7, 12, 7, 12, 16], echo: 0.7 },
  mark: { wave: 'triangle', from: 880, time: 0.25, gain: 0.18, arp: [0, 5], echo: 0.5 },
  moon: { wave: 'sine', from: 392, time: 1.8, gain: 0.26, arp: [0, 4, 7, 11, 14, 19, 23], echo: 0.8 },
  warp: { wave: 'sine', from: 260, to: 1040, time: 0.42, gain: 0.17, vibrato: 0.05, echo: 0.6 },
  beam: { wave: 'sine', from: 1175, time: 0.4, gain: 0.1, arp: [0, 7, 12], echo: 0.7, gap: 0.1 },
  hat: { wave: 'triangle', from: 587, time: 0.3, gain: 0.18, arp: [0, 4, 9], echo: 0.3 },
  place: { wave: 'sine', from: 180, to: 110, time: 0.14, gain: 0.3, and: { wave: 'triangle', from: 660, time: 0.25, gain: 0.12, arp: [0, 7], echo: 0.4 } },
  lift: { wave: 'triangle', from: 300, to: 520, time: 0.1, gain: 0.18 },
  love: { wave: 'sine', from: 784, time: 0.4, gain: 0.17, arp: [0, 4, 9, 12], echo: 0.5, gap: 0.15 },
  letter: { wave: 'noise', from: 1500, to: 700, time: 0.22, gain: 0.14, and: { wave: 'triangle', from: 523, time: 0.6, gain: 0.16, arp: [0, 7, 12, 16], echo: 0.7 } },
  hint: { wave: 'sine', from: 660, time: 0.3, gain: 0.16, arp: [0, 3, 7], echo: 0.5 },
} satisfies Record<string, Sfx>;
export type Sound = keyof typeof SFX;
export const play = (audio: Audio, name: Sound, pitch = 0) => audio.sfx(SFX[name], pitch);
