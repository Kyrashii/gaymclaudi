import type { Audio, Sfx, Song, Track } from '@kit/audio';
import type { StageId } from './sim/data';

const CHORDS: Record<string, [bass: string, tones: string[]]> = {
  F: ['F2', ['A3', 'C4', 'F4', 'A4']], Dm: ['D2', ['A3', 'D4', 'F4', 'A4']], Bb: ['Bb1', ['Bb3', 'D4', 'F4', 'Bb4']], C: ['C2', ['G3', 'C4', 'E4', 'G4']], Am: ['A1', ['A3', 'C4', 'E4', 'A4']],
  Bm: ['B1', ['F#3', 'B3', 'D4', 'F#4']], 'F#m': ['F#1', ['A3', 'C#4', 'F#4', 'A4']],
  G: ['G1', ['G3', 'B3', 'D4', 'G4']], E: ['E2', ['G#3', 'B3', 'E4', 'G#4']], Gm: ['G1', ['G3', 'Bb3', 'D4', 'G4']], A: ['A1', ['A3', 'C#4', 'E4', 'A4']], Em: ['E2', ['G3', 'B3', 'E4', 'G4']], D: ['D2', ['F#3', 'A3', 'D4', 'F#4']], B: ['B1', ['F#3', 'B3', 'D#4', 'F#4']],
};

/** Bass, pad, arpeggio and drums from a chord line; the tune is written by hand in eighths. */
function song(bpm: number, chords: string, tune: string, o: { swing?: number; bass: string; arp: string; drums?: [kick: string, snare: string, hat: string]; lead?: OscillatorType; hot?: string }): Song {
  const bars = chords.split(' ').map((c) => CHORDS[c]);
  const fill = (pattern: string, f: (n: number, bar: (typeof bars)[number]) => string) => bars.map((b) => pattern.split('').map((ch) => (ch === '.' || ch === '-' ? ch : f(Number(ch), b))).join(' ')).join(' ');
  const up = (n: string) => n.replace(/\d$/, (d) => String(Number(d) + 1));
  const tracks: Track[] = [
    { voice: 'triangle', notes: fill(o.bass, (n, [b]) => (n > 1 ? up(b) : b)), gain: 0.34, length: 0.85, soft: 700 },
    { voice: 'triangle', notes: bars.map(([, t]) => `${t[0]}+${t[1]}+${t[2]} - - -`).join(' '), steps: 1, gain: 0.13, attack: 0.25, length: 1.05, soft: 1300 },
    { voice: 'square', notes: fill(o.arp, (n, [, t]) => t[n]), gain: 0.045, length: 0.7, soft: 2100, echo: 0.35 },
    { voice: o.lead ?? 'triangle', notes: tune, steps: 2, gain: 0.15, length: 0.92, soft: 3200, echo: 0.4, attack: 0.015 },
  ];
  if (o.drums) {
    const [k, s, h] = o.drums, rep = (p: string) => p.split('').map((c) => (c === 'x' ? 'x' : '.')).join(' ');
    tracks.push({ voice: 'kick', notes: rep(k), gain: 0.42, layer: 'drums' }, { voice: 'snare', notes: rep(s), gain: 0.13, layer: 'drums' }, { voice: 'hat', notes: rep(h), gain: 0.06, layer: 'drums' });
  }
  if (o.hot) tracks.push({ voice: 'square', notes: fill(o.hot, (n, [, t]) => up(t[n])), gain: 0.05, length: 0.5, soft: 3000, echo: 0.3, layer: 'hot' });
  return { bpm, swing: o.swing, tracks };
}

export const SONGS: Record<StageId | 'menu' | 'boss', Song> = {
  menu: song(82, 'F Dm Bb C F Am Bb C Dm Am Bb F Gm C F C',
    'A4 - C5 - F5 - E5 C5 | D5 - - A4 F4 - A4 - | Bb4 - D5 - F5 - D5 Bb4 | C5 - - - G4 - Bb4 - | A4 - C5 - F5 - G5 A5 | E5 - - C5 A4 - C5 - | D5 - F5 - Bb4 - D5 - | C5 - - - . . . . | F5 - E5 D5 - A4 - - | E5 - C5 - A4 - - - | D5 - F5 - Bb5 - A5 G5 | A5 - - F5 C5 - - - | G5 - F5 D5 Bb4 - D5 - | E5 - - G5 C5 - - - | A4 - C5 - F5 - - - | E5 - D5 - C5 - - -',
    { swing: 0.24, bass: '1.....1.2...1...', arp: '0.1.2.3.2.1.2.1.' }),
  garten: song(110, 'Am F C G Am F Dm E F G Em Am F G E E',
    'A4 - C5 E5 - D5 C5 - | A4 - F4 A4 - C5 - - | G4 - E5 - D5 C5 G4 - | B4 - D5 - - B4 G4 - | A4 - C5 E5 - A5 G5 - | F5 - E5 C5 - A4 - - | D5 - F5 - E5 D5 A4 - | B4 - G#4 - E5 - - - | A5 - - G5 F5 - C5 - | B4 - D5 - G5 - - - | G5 - F#5 E5 B4 - G4 - | C5 - - - E5 - A4 - | A4 C5 F5 A5 - G5 F5 - | D5 - B4 - G4 - D5 - | E5 - - - G#5 - - - | B5 - G#5 E5 D5 - B4 -',
    { swing: 0.16, bass: '1..1..2.1..1.2..', arp: '0121321201213212', drums: ['x.....x.x.......', '....x.......x...', 'x.x.x.x.x.x.x.xx'], hot: '3.2.3.1.3.2.3.1.' }),
  moor: song(98, 'Dm Dm Bb C Dm Gm A A Gm Dm Bb F Gm Dm A A',
    'D5 - - A4 - F4 A4 - | D5 - E5 F5 - E5 D5 - | F5 - - D5 - Bb4 D5 - | E5 - C5 - G4 - - - | A4 - D5 - F5 - A5 - | G5 - - F5 D5 - Bb4 - | A4 - C#5 - E5 - G5 - | E5 - - - . . A4 - | Bb4 - D5 - G5 - - F5 | E5 - D5 - A4 - - - | D5 - F5 - Bb5 - A5 - | A5 - - F5 C5 - - - | G5 - A5 Bb5 - G5 D5 - | F5 - - E5 D5 - A4 - | C#5 - - E5 - - G5 - | A5 - - - . . . .',
    { swing: 0.3, bass: '1...1..21.....2.', arp: '0..2..1..3..2.1.', drums: ['x.......x..x....', '....x.......x..x', 'x..xx..xx..xx..x'], hot: '3..3..2..2..3.2.' }),
  gipfel: song(118, 'Em C G D Em C Am B C D Em G C D B B',
    'E5 - B4 - G4 - B4 - | E5 - G5 - - E5 C5 - | D5 - B4 - G4 - D5 - | F#5 - - E5 D5 - A4 - | B4 - E5 - G5 - B5 - | A5 - G5 E5 - C5 - - | C5 - E5 - A5 - G5 - | F#5 - D#5 - B4 - - - | G5 - - E5 C5 - E5 - | A5 - F#5 - D5 - - - | B5 - - G5 E5 - B4 - | D5 - G5 - B5 - A5 - | G5 - E5 - C5 - G4 - | F#5 - A5 - D5 - F#5 - | B4 - D#5 - F#5 - B5 - | A5 - F#5 - D#5 - - -',
    { bass: '1.1.2.1.1.1.2.1.', arp: '3210321032103210', drums: ['x...x...x...x...', '....x.......x...', 'x.xxx.xxx.xxx.xx'], hot: '3.3.2.2.3.3.1.1.', lead: 'sine' }),
  strand: song(104, 'G Em C D G Em Am D C D G Em C D G D',
    'B4 - D5 - G5 - - F#5 | E5 - - B4 G4 - - - | E5 - G5 - C5 - E5 - | D5 - - A4 F#4 - A4 - | B4 - D5 - G5 - A5 - | B5 - - G5 E5 - - - | C5 - E5 D5 C5 - A4 - | D5 - F#5 - A5 - - - | E5 - - G5 C5 - - - | F#5 - A5 - D5 - - - | D5 - B4 - G4 - B4 - | E5 - G5 - B5 - - - | A5 - G5 E5 C5 - E5 - | F#5 - - E5 D5 - A4 - | G5 - - - D5 - B4 - | A4 - D5 - F#5 - - -',
    { swing: 0.22, bass: '1..2..1.1..2....', arp: '0.2.3.2.1.2.3.1.', drums: ['x..x....x..x....', '....x.......x...', 'x.xxx.xxx.xxx.x.'], hot: '3..2..3.1..2..3.', lead: 'sine' }),
  wolken: song(112, 'D A Bm G D A G A Bm F#m G D Em A D A',
    'F#5 - A5 - D5 - F#5 - | E5 - - C#5 A4 - - - | D5 - F#5 - B4 - D5 - | G5 - F#5 D5 B4 - - - | A5 - - F#5 D5 - A5 - | B5 - A5 E5 C#5 - - - | B4 - D5 - G5 - B5 - | A5 - - - E5 - C#5 - | F#5 - - D5 B4 - F#5 - | A5 - F#5 C#5 A4 - - - | G5 - B5 - D5 - G5 - | F#5 - - - D5 - A4 - | E5 - G5 - B5 - G5 - | A5 - E5 - C#5 - E5 - | D5 - F#5 - A5 - D6 - | C#6 - A5 - E5 - - -',
    { swing: 0.18, bass: '1..1..2...1.2...', arp: '0.1.2.3.1.2.3.2.', drums: ['x.....x...x.....', '....x.......x...', 'x.x.x.xxx.x.x.x.'], hot: '3.2.1.2.3.2.1.3.', lead: 'sine' }),
  // The lullaby of the story, line by line, wide awake.
  mond: song(100, 'C Am F G C Em F G Am Em F C Dm Am F G',
    'E5 - G5 - C5 - E5 - | A5 - G5 E5 C5 - - - | F5 - A5 - C6 - A5 - | G5 - - D5 B4 - - - | E5 - G5 - C6 - B5 - | G5 - - E5 B4 - - - | A5 - F5 - C5 - F5 - | D5 - - - G5 - B5 - | C6 - - A5 E5 - A5 - | G5 - B5 - E5 - - - | F5 - A5 - G5 - F5 - | E5 - - - C5 - G4 - | D5 - F5 - A5 - D5 - | C5 - E5 - A4 - - - | F5 - E5 D5 C5 - A4 - | D5 - - - B4 - G4 -',
    { swing: 0.26, bass: '1...2.1.1...2...', arp: '0.2.1.3.0.2.1.3.', drums: ['x.....x...x.....', '....x.......x...', 'x..xx..xx..xx.x.'], hot: '3.1.2.1.3.1.2.1.', lead: 'sine' }),
  boss: song(138, 'Am Am F G Am Am F E Dm Am Dm Am F G E E',
    'A4 A4 C5 A4 E5 - D5 C5 | A4 A4 C5 A4 G5 - E5 - | F5 F5 E5 C5 A4 - C5 - | D5 D5 B4 G4 D5 - G5 - | A5 - E5 C5 A4 - C5 E5 | A5 - G5 E5 C5 - A4 - | F5 - C5 - A4 C5 F5 - | G#5 - E5 - B4 - E5 - | D5 D5 F5 D5 A5 - F5 - | C5 C5 E5 C5 A5 - E5 - | D5 D5 F5 D5 A5 - B4 - | C5 - E5 - A5 - - - | F5 E5 F5 A5 - F5 C5 - | G5 F5 G5 B5 - G5 D5 - | G#5 - B5 - E5 - G#5 - | E5 - D5 - B4 - G#4 -',
    { bass: '1.1.2.1.1.1.2.1.', arp: '0321032103210321', drums: ['x..x..x.x..x..x.', '....x.......x..x', 'xxxxxxxxxxxxxxxx'], hot: '3232323232323232', lead: 'square' }),
};

const s = <T extends Record<string, Sfx>>(x: T) => x;
export const SFX = s({
  tap: { wave: 'triangle', from: 520, to: 700, time: 0.07, gain: 0.25 },
  back: { wave: 'triangle', from: 520, to: 340, time: 0.09, gain: 0.22 },
  nope: { wave: 'square', from: 180, to: 140, time: 0.13, gain: 0.1, soft: 900 },
  buy: { wave: 'triangle', from: 523, time: 0.3, gain: 0.25, arp: [0, 4, 7, 12], echo: 0.4 },
  funke: { wave: 'triangle', from: 900, to: 420, time: 0.09, gain: 0.09, vary: 1.5, gap: 0.09 },
  ruebe: { wave: 'sine', from: 330, to: 620, time: 0.16, gain: 0.12, vary: 1, gap: 0.12 },
  stachel: { wave: 'noise', from: 3800, to: 1500, time: 0.08, gain: 0.12, gap: 0.14 },
  blase: { wave: 'sine', from: 300, to: 760, time: 0.12, gain: 0.12, vary: 2, gap: 0.1 },
  plopp: { wave: 'sine', from: 760, to: 260, time: 0.09, gain: 0.15, vary: 3, gap: 0.06 },
  wolke: { wave: 'noise', from: 5200, to: 700, time: 0.2, gain: 0.2, gap: 0.1, and: { wave: 'sawtooth', from: 640, to: 90, time: 0.12, gain: 0.06, soft: 2500, gap: 0.1 } },
  wind: { wave: 'noise', from: 500, to: 1700, time: 0.32, gain: 0.16, attack: 0.07, gap: 0.2 },
  pilz: { wave: 'sine', from: 240, to: 150, time: 0.1, gain: 0.12, gap: 0.15 },
  puff: { wave: 'noise', from: 900, to: 240, time: 0.26, gain: 0.2, gap: 0.08 },
  stern: { wave: 'triangle', from: 1300, to: 300, time: 0.2, gain: 0.13, vary: 2, gap: 0.09, and: { wave: 'noise', from: 1200, to: 200, time: 0.18, gain: 0.14, gap: 0.09 } },
  wolle: { wave: 'sine', from: 420, to: 640, time: 0.09, gain: 0.12, vary: 2, gap: 0.12 },
  melodie: { wave: 'triangle', from: 1047, time: 0.4, gain: 0.08, arp: [0, 4, 7, 11], echo: 0.6, gap: 0.3 },
  flieger: { wave: 'noise', from: 1400, to: 3600, time: 0.18, gain: 0.08, attack: 0.05, gap: 0.2 },
  guest: { wave: 'triangle', from: 659, time: 0.6, gain: 0.2, arp: [0, 5, 7, 12], echo: 0.6 },
  guestdone: { wave: 'triangle', from: 523, time: 0.9, gain: 0.24, arp: [0, 4, 7, 12, 16, 19, 24], echo: 0.7 },
  light: { wave: 'sine', from: 784, to: 1180, time: 0.2, gain: 0.2, echo: 0.6 },
  jar: { wave: 'noise', from: 6500, to: 2600, time: 0.12, gain: 0.16, and: { wave: 'triangle', from: 1568, time: 0.16, gain: 0.1, arp: [0, 5], echo: 0.3 } },
  bang: { wave: 'sine', from: 160, to: 50, time: 0.3, gain: 0.4, and: { wave: 'noise', from: 1500, to: 200, time: 0.3, gain: 0.3 } },
  dream: { wave: 'triangle', from: 440, time: 1.1, gain: 0.24, arp: [0, 3, 7, 10, 14, 19], echo: 0.8 },
  leader: { wave: 'sawtooth', from: 110, time: 0.6, gain: 0.16, soft: 1100, arp: [0, 0, 3], echo: 0.5 },
  shell: { wave: 'sine', from: 900, to: 1300, time: 0.05, gain: 0.08, vary: 3, gap: 0.06 },
  gust: { wave: 'noise', from: 300, to: 1500, time: 1.4, gain: 0.22, attack: 0.5 },
  ring: { wave: 'square', from: 1760, time: 0.7, gain: 0.07, arp: [0, 4, 0, 4, 0, 4, 0, 4], soft: 5000, gap: 0.25 },
  dark: { wave: 'noise', from: 2400, to: 260, time: 1.1, gain: 0.26, attack: 0.15, and: { wave: 'triangle', from: 330, time: 1, gain: 0.16, arp: [0, -3, -6, -9], echo: 0.7 } },
  heartUp: { wave: 'triangle', from: 659, time: 0.9, gain: 0.24, arp: [0, 4, 7, 11, 14, 16], echo: 0.7 },
  page: { wave: 'noise', from: 2600, to: 4200, time: 0.09, gain: 0.08 },
  inhale: { wave: 'noise', from: 300, to: 2400, time: 1.9, gain: 0.24, attack: 0.6 },
  pal: { wave: 'square', from: 700, to: 1050, time: 0.08, gain: 0.05, soft: 2600, vary: 3, gap: 0.25 },
  novaFox: { wave: 'noise', from: 900, to: 3800, time: 0.5, gain: 0.26 },
  novaRabbit: { wave: 'sine', from: 260, to: 780, time: 0.4, gain: 0.28, arp: [0, 4, 7], echo: 0.4 },
  novaHedgehog: { wave: 'sawtooth', from: 90, to: 210, time: 0.7, gain: 0.2, soft: 900 },
  novaFrog: { wave: 'sine', from: 180, to: 900, time: 0.8, gain: 0.3, echo: 0.6, vibrato: 0.05 },
  novaCat: { wave: 'triangle', from: 520, to: 900, time: 0.3, gain: 0.24, arp: [0, 5, 0, 9], echo: 0.4 },
  novaOwl: { wave: 'triangle', from: 784, time: 1.6, gain: 0.24, arp: [0, -3, -5, -8, -12], echo: 0.8 },
  friend: { wave: 'triangle', from: 587, time: 1, gain: 0.26, arp: [0, 5, 9, 12, 9, 12, 17], echo: 0.6 },
  dodge: { wave: 'noise', from: 700, to: 2600, time: 0.16, gain: 0.16, attack: 0.03 },
  pop: { wave: 'sine', from: 180, to: 420, time: 0.12, gain: 0.16, vary: 3, gap: 0.05 },
  angry: { wave: 'sawtooth', from: 70, to: 150, time: 0.9, gain: 0.26, soft: 900, vibrato: 0.08, echo: 0.6 },
  hit: { wave: 'square', from: 260, to: 150, time: 0.045, gain: 0.05, soft: 1800, vary: 3, gap: 0.06 },
  crit: { wave: 'square', from: 520, to: 260, time: 0.08, gain: 0.08, soft: 2600, vary: 2, gap: 0.08 },
  sleep: { wave: 'triangle', from: 420, to: 190, time: 0.13, gain: 0.1, vary: 4, gap: 0.05 },
  pick: { wave: 'triangle', from: 880, time: 0.09, gain: 0.1, arp: [0, 7], gap: 0.045 },
  heart: { wave: 'triangle', from: 587, time: 0.3, gain: 0.2, arp: [0, 5, 9], echo: 0.4 },
  dust: { wave: 'square', from: 988, time: 0.18, gain: 0.07, arp: [0, 5], echo: 0.3 },
  magnet: { wave: 'sawtooth', from: 200, to: 900, time: 0.4, gain: 0.09, soft: 1800, echo: 0.4 },
  ouch: { wave: 'sawtooth', from: 330, to: 110, time: 0.2, gain: 0.16, soft: 1300, and: { wave: 'noise', from: 700, to: 200, time: 0.12, gain: 0.2 } },
  level: { wave: 'triangle', from: 523, time: 0.5, gain: 0.24, arp: [0, 4, 7, 12, 16], echo: 0.5 },
  lantern: { wave: 'triangle', from: 392, time: 0.9, gain: 0.26, arp: [0, 4, 7, 11, 12, 19], echo: 0.7, and: { wave: 'noise', from: 400, to: 2600, time: 0.5, gain: 0.14, attack: 0.1 } },
  nova: { wave: 'sine', from: 90, to: 700, time: 0.45, gain: 0.35, echo: 0.6, and: { wave: 'noise', from: 300, to: 4200, time: 0.55, gain: 0.26 } },
  novaReady: { wave: 'triangle', from: 784, time: 0.35, gain: 0.16, arp: [0, 7, 12], echo: 0.6 },
  boss: { wave: 'sawtooth', from: 92, to: 58, time: 1.1, gain: 0.26, soft: 700, vibrato: 0.06, echo: 0.6 },
  cast: { wave: 'sawtooth', from: 130, to: 240, time: 0.3, gain: 0.1, soft: 900 },
  land: { wave: 'sine', from: 130, to: 38, time: 0.35, gain: 0.5, and: { wave: 'noise', from: 300, to: 80, time: 0.3, gain: 0.35 } },
  beat: { wave: 'triangle', from: 220, time: 0.45, gain: 0.2, arp: [0, 1, 0, 1], echo: 0.5 },
  chest: { wave: 'triangle', from: 392, time: 0.8, gain: 0.25, arp: [0, 5, 9, 12, 17, 21], echo: 0.6 },
  won: { wave: 'triangle', from: 523, time: 1.3, gain: 0.28, arp: [0, 4, 7, 12, 7, 12, 16, 24], echo: 0.7 },
  dead: { wave: 'triangle', from: 440, time: 1.2, gain: 0.24, arp: [0, -2, -4, -7, -12], echo: 0.6 },
  evo: { wave: 'square', from: 440, time: 0.9, gain: 0.12, arp: [0, 7, 12, 16, 19, 24], echo: 0.7, soft: 3500 },
});
export const play = (audio: Audio, name: keyof typeof SFX, pitch = 0) => audio.sfx(SFX[name], pitch);
