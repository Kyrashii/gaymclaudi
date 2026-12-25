import type { Audio, Sfx, Song, Track } from '@kit/audio';
import type { WorldId } from './sim/level';

const CHORDS: Record<string, [bass: string, tones: string[]]> = {
  C: ['C2', ['G3', 'C4', 'E4', 'G4']], F: ['F2', ['A3', 'C4', 'F4', 'A4']], G: ['G1', ['G3', 'B3', 'D4', 'G4']], Am: ['A1', ['A3', 'C4', 'E4', 'A4']], Dm: ['D2', ['A3', 'D4', 'F4', 'A4']], Em: ['E2', ['G3', 'B3', 'E4', 'G4']], E: ['E2', ['G#3', 'B3', 'E4', 'G#4']],
  A: ['A1', ['A3', 'C#4', 'E4', 'A4']], D: ['D2', ['F#3', 'A3', 'D4', 'F#4']], Bm: ['B1', ['F#3', 'B3', 'D4', 'F#4']], 'F#m': ['F#1', ['F#3', 'A3', 'C#4', 'F#4']], Bb: ['Bb1', ['F3', 'Bb3', 'D4', 'F4']], Gm: ['G1', ['G3', 'Bb3', 'D4', 'G4']], Eb: ['Eb2', ['G3', 'Bb3', 'Eb4', 'G4']], Cm: ['C2', ['G3', 'C4', 'Eb4', 'G4']], Ab: ['Ab1', ['Ab3', 'C4', 'Eb4', 'Ab4']],
};
type Drums = [kick: string, snare: string, hat: string];

/** Bass, chords, arpeggio and drums from a chord line; the tune is written by hand in eighths, one bar between two lines. */
function song(bpm: number, chords: string, tune: string, o: { swing?: number; bass: string; arp: string; stab?: string; drums?: Drums; lead?: OscillatorType; hot?: string; second?: string }): Song {
  const bars = chords.split(' ').map((c) => CHORDS[c]);
  const fill = (pattern: string, f: (n: number, bar: (typeof bars)[number]) => string) => bars.map((b) => pattern.split('').map((ch) => (ch === '.' || ch === '-' ? ch : f(Number(ch), b))).join(' ')).join(' ');
  const up = (n: string) => n.replace(/\d$/, (d) => String(Number(d) + 1)), fifth = (t: string[]) => t[2].replace(/\d$/, (d) => String(Number(d) - 2));
  const tracks: Track[] = [
    // Bass figures: 1 root, 2 octave, 3 fifth.
    { voice: 'triangle', notes: fill(o.bass, (n, [b, t]) => (n === 2 ? up(b) : n === 3 ? fifth(t) : b)), gain: 0.34, length: 0.8, soft: 800 },
    { voice: 'triangle', notes: fill(o.stab ?? '0---------------', (_, [, t]) => `${t[0]}+${t[1]}+${t[2]}`), gain: o.stab ? 0.1 : 0.12, attack: o.stab ? 0.01 : 0.2, length: o.stab ? 0.6 : 1.05, soft: 1500, echo: 0.15 },
    { voice: 'square', notes: fill(o.arp, (n, [, t]) => t[n]), gain: 0.04, length: 0.65, soft: 2200, echo: 0.35 },
    { voice: o.lead ?? 'triangle', notes: tune, steps: 2, gain: o.lead === 'square' ? 0.07 : 0.16, length: 0.9, soft: 3200, echo: 0.35, attack: 0.012 },
  ];
  if (o.second) tracks.push({ voice: 'sine', notes: o.second, steps: 2, gain: 0.09, length: 0.95, echo: 0.5, attack: 0.03 });
  if (o.drums) {
    const [k, s, h] = o.drums, rep = (p: string) => p.split('').map((c) => (c === 'x' ? 'x' : '.')).join(' ');
    tracks.push({ voice: 'kick', notes: rep(k), gain: 0.4, layer: 'drums' }, { voice: 'snare', notes: rep(s), gain: 0.12, layer: 'drums' }, { voice: 'hat', notes: rep(h), gain: 0.055, layer: 'drums' });
  }
  if (o.hot) tracks.push({ voice: 'square', notes: fill(o.hot, (n, [, t]) => up(t[n])), gain: 0.045, length: 0.5, soft: 3000, echo: 0.3, layer: 'hot' });
  return { bpm, swing: o.swing, tracks };
}

export const SONGS: Record<WorldId | 'menu' | 'boss' | 'ende', Song> = {
  menu: song(96, 'F Am Bb C F Dm Gm C',
    'C5 - A4 C5 F5 - E5 D5 | C5 - A4 - E4 - A4 - | D5 - Bb4 D5 F5 - D5 - | E5 D5 C5 - G4 - - - | C5 - A4 C5 F5 - G5 A5 | F5 - D5 - A4 - D5 - | Bb4 - D5 - G5 - F5 D5 | E5 - C5 - . . Bb4 -',
    { swing: 0.28, bass: '1.....3.2...3...', arp: '..1...2...3...2.', stab: '....0.......0...' }),
  wiese: song(126, 'C C F G C Am F G Am Em F C Dm G C G',
    'G4 - C5 D5 E5 - G5 - | E5 - D5 C5 G4 - . . | A4 - C5 F5 A5 - G5 F5 | D5 - . B4 D5 - G5 - | G4 - C5 D5 E5 - G5 - | A5 - G5 E5 C5 - A4 - | F5 - E5 F5 A5 - C5 - | D5 E5 D5 B4 G4 - . . | C5 - . A4 C5 - E5 - | B4 - . G4 B4 - E5 - | A4 - C5 - F5 - A5 - | G5 - E5 - C5 - . . | F5 - D5 F5 A5 - F5 - | G5 - F5 D5 B4 - D5 - | C5 - E5 C5 G5 - E5 - | C5 - . . D5 - B4 -',
    { swing: 0.2, bass: '1...3...2...3.1.', arp: '0.2.1.3.0.2.1.3.', stab: '....0.......0.0.', drums: ['x.......x.x.....', '....x.......x...', 'x.x.x.xxx.x.x.x.'], hot: '3.2.1.2.3.2.1.2.' }),
  honig: song(104, 'Dm G Dm G Bb C Dm Dm Gm Dm Gm Dm Bb F Gm A',
    'D5 - . A4 F5 - E5 D5 | B4 - D5 - G4 - - - | D5 - . A4 F5 - G5 A5 | G5 - F5 D5 B4 - . . | F5 - D5 - Bb4 - D5 - | E5 - C5 - G4 - C5 - | D5 - - - A4 - F4 - | A4 - . . . . A4 C5 | D5 - Bb4 D5 G5 - F5 - | F5 E5 D5 - A4 - - - | D5 - Bb4 D5 G5 - A5 - | F5 - D5 - . . . . | Bb5 - A5 F5 D5 - F5 - | A5 - F5 C5 A4 - C5 - | Bb4 - D5 - G5 - Bb5 - | A5 - G5 E5 C#5 - . .',
    { swing: 0.33, bass: '1..1..2.1...3.2.', arp: '0..1..2..3..2.1.', drums: ['x.....x...x.....', '....x.......x..x', 'x..xx..xx..xx.xx'], hot: '3..2..3..1..2.3.' }),
  eis: song(116, 'A E F#m D A E D E Bm F#m D A Bm D E E',
    'E5 - A5 - C#6 - B5 A5 | G#5 - B5 - E5 - - - | A5 - C#5 - F#5 - A5 - | F#5 - E5 D5 A4 - . . | E5 - A5 - C#6 - D6 C#6 | B5 - G#5 - E5 - G#5 - | A5 - F#5 - D5 - F#5 - | E5 - - - . . B4 C#5 | D5 - F#5 - B5 - A5 - | C#5 - F#5 - A5 - - - | D5 - F#5 - A5 - D6 - | C#6 - A5 - E5 - . . | B5 - A5 F#5 D5 - F#5 - | A5 - F#5 D5 A4 - D5 - | E5 - G#5 - B5 - G#5 - | E5 - . . . . . .',
    { bass: '1.......3...2...', arp: '0123210301232103', lead: 'sine', drums: ['x.......x.......', '....x.......x...', 'x.x.x.x.x.x.x.x.'], hot: '3.1.2.0.3.1.2.0.', second: '. . . . . . . . | . . . . . . B4 - | C#5 - - - - - - - | D5 - - - F#5 - - - | . . . . . . . . | . . . . . . B4 - | F#4 - - - A4 - - - | G#4 - - - B4 - - - | F#5 - - - D5 - - - | A4 - - - C#5 - - - | F#5 - - - - - - - | E5 - - - C#5 - - - | D5 - - - F#5 - - - | F#5 - - - D5 - - - | B4 - - - - - - - | G#4 - - - B4 - - -' }),
  kakao: song(136, 'Am Am E E Am F Dm E Am Am F C Dm Am E Am',
    'A4 - A4 C5 E5 - C5 A4 | A5 - G5 E5 C5 - E5 - | G#4 - B4 - E5 - D5 B4 | G#5 - E5 - B4 - . . | A4 - A4 C5 E5 - A5 - | F5 - E5 C5 A4 - C5 - | D5 - F5 - A5 - F5 D5 | E5 - - - G#4 - B4 - | C5 - B4 A4 E5 - - - | C5 - B4 A4 A5 - - - | F5 - A5 F5 C5 - F5 - | G5 - E5 C5 G4 - C5 - | F5 - D5 - A4 - D5 - | E5 - C5 - A4 - C5 - | B4 - G#4 B4 E5 - G#5 - | A5 - - - . . E4 G#4',
    { bass: '1..1..1.2..1..3.', arp: '0.3.2.1.0.3.2.1.', stab: '..0...0...0...0.', drums: ['x..x..x.x..x..x.', '....x.......x.x.', 'x.x.x.x.x.x.x.xx'], hot: '3231323132313231', lead: 'square' }),
  sahne: song(132, 'F C Dm Am Bb F Gm C F C Dm Am Bb C F F',
    'C5 - F5 - A5 - G5 F5 | E5 - G5 - C5 - . . | D5 - F5 - A5 - C6 - | A5 - E5 - C5 - . . | D5 - F5 - Bb5 - A5 G5 | A5 - F5 - C5 - F5 - | G5 - Bb5 - D5 - G5 - | E5 - C5 - G4 - Bb4 - | C5 F5 A5 C6 A5 - F5 - | G5 - E5 C5 E5 - G5 - | F5 A5 D5 F5 A5 - D6 - | C6 - A5 - E5 - . . | Bb5 - F5 D5 F5 - Bb5 - | C6 - G5 E5 G5 - Bb5 - | A5 - F5 - C5 - A4 - | F5 - . . F5 - . .',
    { swing: 0.16, bass: '1...3...2...3...', arp: '0.1.2.3.2.3.2.1.', stab: '....0.0.....0...', lead: 'sine', drums: ['x.....x.x.......', '....x.......x...', 'x.xxx.x.x.xxx.x.'], hot: '3.2.3.1.3.2.3.1.' }),
  boss: song(148, 'Dm Dm Bb A Dm Dm Gm A Dm C Bb A Gm Dm A Dm',
    'D5 D5 F5 D5 A5 - F5 D5 | D5 D5 F5 D5 G5 - F5 E5 | F5 - D5 Bb4 F5 - Bb5 - | A5 - E5 C#5 A4 - C#5 - | D5 D5 F5 D5 A5 - F5 D5 | A5 - G5 F5 E5 - D5 - | Bb5 - G5 D5 Bb4 - D5 - | C#5 E5 A5 E5 C#5 - . . | F5 - - E5 D5 - A4 - | E5 - - D5 C5 - G4 - | D5 - - C5 Bb4 - F4 - | A4 - C#5 - E5 - A5 - | G5 - Bb5 - D5 - G5 - | F5 - A5 - D5 - F5 - | E5 - C#5 - A4 - E5 - | D5 - . D5 D5 - . .',
    { bass: '1.1.2.1.1.1.2.3.', arp: '0321032103210321', drums: ['x..x..x.x..x..x.', '....x.......x..x', 'xxxxxxxxxxxxxxxx'], hot: '3232323232323232', lead: 'square' }),
  ende: song(84, 'C Am F G Em Am Dm G',
    'E5 - - G5 C6 - B5 G5 | A5 - - E5 C5 - - - | F5 - - A5 C6 - A5 F5 | G5 - - D5 B4 - D5 - | E5 - - G5 B5 - G5 E5 | C5 - - E5 A5 - - - | F5 - D5 - A4 - F5 - | D5 - B4 - G4 - - -',
    { swing: 0.12, bass: '1.......3.......', arp: '0.1.2.3.2.1.2.1.' }),
};

const s = <T extends Record<string, Sfx>>(x: T) => x;
export const SFX = s({
  tap: { wave: 'triangle', from: 560, to: 760, time: 0.07, gain: 0.24 },
  back: { wave: 'triangle', from: 560, to: 360, time: 0.09, gain: 0.22 },
  nope: { wave: 'square', from: 190, to: 145, time: 0.13, gain: 0.1, soft: 900 },
  buy: { wave: 'triangle', from: 523, time: 0.34, gain: 0.25, arp: [0, 4, 7, 12], echo: 0.4 },
  brew: { wave: 'sine', from: 300, to: 640, time: 0.22, gain: 0.2, vibrato: 0.05, echo: 0.3 },
  hop: { wave: 'sine', from: 330, to: 560, time: 0.12, gain: 0.16 },
  jump: { wave: 'sine', from: 300, to: 620, time: 0.13, gain: 0.17, vary: 0.6 },
  walljump: { wave: 'sine', from: 360, to: 760, time: 0.13, gain: 0.17, vary: 0.6 },
  land: { wave: 'noise', from: 520, to: 180, time: 0.07, gain: 0.09, gap: 0.1 },
  dash: { wave: 'noise', from: 1400, to: 5200, time: 0.22, gain: 0.2, and: { wave: 'sine', from: 520, to: 980, time: 0.16, gain: 0.1 } },
  updash: { wave: 'noise', from: 1000, to: 6000, time: 0.28, gain: 0.2, and: { wave: 'sine', from: 460, to: 1240, time: 0.22, gain: 0.12 } },
  pound: { wave: 'sine', from: 700, to: 260, time: 0.16, gain: 0.14 },
  thud: { wave: 'sine', from: 150, to: 44, time: 0.24, gain: 0.42, and: { wave: 'noise', from: 420, to: 90, time: 0.18, gain: 0.26 } },
  load: { wave: 'sine', from: 500, to: 240, time: 0.14, gain: 0.18 },
  cannon: { wave: 'sine', from: 240, to: 900, time: 0.26, gain: 0.24, and: { wave: 'noise', from: 900, to: 3600, time: 0.2, gain: 0.24 } },
  gast: { wave: 'triangle', from: 523, time: 0.5, gain: 0.24, arp: [0, 4, 7, 4, 12], echo: 0.4 },
  spring: { wave: 'triangle', from: 260, to: 900, time: 0.26, gain: 0.2, vibrato: 0.12 },
  bubble: { wave: 'sine', from: 520, to: 1300, time: 0.13, gain: 0.18, echo: 0.3 },
  crumble: { wave: 'noise', from: 2300, to: 500, time: 0.12, gain: 0.16, vary: 3 },
  crash: { wave: 'noise', from: 3000, to: 260, time: 0.24, gain: 0.3, and: { wave: 'square', from: 210, to: 90, time: 0.12, gain: 0.09, soft: 1200 } },
  key: { wave: 'triangle', from: 784, time: 0.3, gain: 0.2, arp: [0, 5, 12], echo: 0.4 },
  unlock: { wave: 'square', from: 392, time: 0.36, gain: 0.1, arp: [0, 7, 12, 19], soft: 2600, echo: 0.4 },
  bump: { wave: 'sine', from: 190, to: 110, time: 0.07, gain: 0.14, gap: 0.12 },
  puff: { wave: 'noise', from: 900, to: 500, time: 0.09, gain: 0.08 },
  sugar: { wave: 'triangle', from: 988, time: 0.1, gain: 0.12, arp: [0, 5], gap: 0.03 },
  spoon: { wave: 'triangle', from: 523, time: 0.75, gain: 0.25, arp: [0, 4, 7, 12, 16, 19, 24], echo: 0.6 },
  lamp: { wave: 'triangle', from: 392, time: 0.5, gain: 0.22, arp: [0, 7, 12, 16], echo: 0.6, and: { wave: 'noise', from: 500, to: 2600, time: 0.4, gain: 0.12, attack: 0.08 } },
  pop: { wave: 'triangle', from: 760, to: 210, time: 0.14, gain: 0.22, vary: 2, and: { wave: 'noise', from: 2600, to: 600, time: 0.1, gain: 0.18 } },
  squish: { wave: 'sine', from: 230, to: 720, time: 0.2, gain: 0.24, vibrato: 0.1 },
  shoot: { wave: 'noise', from: 2400, to: 900, time: 0.12, gain: 0.13, gap: 0.08 },
  splat: { wave: 'noise', from: 900, to: 240, time: 0.12, gain: 0.13, gap: 0.08 },
  charge: { wave: 'sawtooth', from: 160, to: 330, time: 0.26, gain: 0.09, soft: 1200, gap: 0.2 },
  drip: { wave: 'sine', from: 900, to: 1300, time: 0.06, gain: 0.07 },
  clank: { wave: 'square', from: 1500, to: 1150, time: 0.09, gain: 0.08, soft: 3800, echo: 0.3, gap: 0.12 },
  beat: { wave: 'square', from: 660, time: 0.05, gain: 0.025, soft: 2000 },
  ouch: { wave: 'sawtooth', from: 380, to: 130, time: 0.22, gain: 0.17, soft: 1400, and: { wave: 'noise', from: 900, to: 240, time: 0.12, gain: 0.2 } },
  poof: { wave: 'noise', from: 1500, to: 280, time: 0.32, gain: 0.22, and: { wave: 'sine', from: 520, to: 150, time: 0.3, gain: 0.16 } },
  back2: { wave: 'sine', from: 260, to: 520, time: 0.18, gain: 0.12 },
  dead: { wave: 'triangle', from: 440, time: 0.8, gain: 0.22, arp: [0, -3, -7, -12], echo: 0.5 },
  jet: { wave: 'noise', from: 700, to: 3400, time: 0.5, gain: 0.24, attack: 0.03, gap: 0.2 },
  bosswake: { wave: 'sawtooth', from: 98, to: 62, time: 1, gain: 0.26, soft: 700, vibrato: 0.06, echo: 0.6 },
  bosscast: { wave: 'sawtooth', from: 130, to: 250, time: 0.32, gain: 0.11, soft: 1000 },
  bossland: { wave: 'sine', from: 120, to: 36, time: 0.34, gain: 0.5, and: { wave: 'noise', from: 340, to: 80, time: 0.28, gain: 0.32 } },
  bosshit: { wave: 'square', from: 420, to: 130, time: 0.24, gain: 0.14, soft: 2600, and: { wave: 'noise', from: 3400, to: 300, time: 0.22, gain: 0.3 } },
  bossdown: { wave: 'triangle', from: 523, time: 1.5, gain: 0.28, arp: [0, 4, 7, 12, 7, 12, 16, 19, 24], echo: 0.7, and: { wave: 'noise', from: 2000, to: 120, time: 1.2, gain: 0.3 } },
  won: { wave: 'triangle', from: 523, time: 1.1, gain: 0.27, arp: [0, 4, 7, 12, 11, 12, 16, 19], echo: 0.6 },
  tick: { wave: 'triangle', from: 1175, time: 0.05, gain: 0.08, gap: 0.03 },
  rekord: { wave: 'triangle', from: 659, time: 0.6, gain: 0.24, arp: [0, 5, 9, 12, 17], echo: 0.5 },
  star: { wave: 'triangle', from: 784, time: 0.35, gain: 0.22, arp: [0, 7, 12], echo: 0.5 },
});
export const play = (audio: Audio, name: keyof typeof SFX, pitch = 0) => audio.sfx(SFX[name], pitch);
