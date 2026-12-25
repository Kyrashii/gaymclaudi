import type { Audio, Sfx, Song, Track } from '@kit/audio';
import type { TableId } from './sim/table';

const CHORDS: Record<string, [bass: string, tones: string[]]> = {
  C: ['C2', ['G3', 'C4', 'E4', 'G4']], Dm: ['D2', ['A3', 'D4', 'F4', 'A4']], Em: ['E2', ['G3', 'B3', 'E4', 'G4']], F: ['F2', ['A3', 'C4', 'F4', 'A4']], G: ['G1', ['G3', 'B3', 'D4', 'G4']], Am: ['A1', ['A3', 'C4', 'E4', 'A4']],
  D: ['D2', ['F#3', 'A3', 'D4', 'F#4']], A: ['A1', ['A3', 'C#4', 'E4', 'A4']], E: ['E2', ['G#3', 'B3', 'E4', 'G#4']], Bm: ['B1', ['F#3', 'B3', 'D4', 'F#4']], Bb: ['Bb1', ['Bb3', 'D4', 'F4', 'Bb4']], Gm: ['G1', ['G3', 'Bb3', 'D4', 'G4']], Cm: ['C2', ['G3', 'C4', 'Eb4', 'G4']], Ab: ['Ab1', ['Ab3', 'C4', 'Eb4', 'Ab4']], Eb: ['Eb2', ['G3', 'Bb3', 'Eb4', 'G4']], Fm: ['F2', ['Ab3', 'C4', 'F4', 'Ab4']],
};
const up = (n: string) => n.replace(/\d$/, (d) => String(Number(d) + 1));
interface Style { swing?: number; bass: string; pluck: string; lead?: OscillatorType; drums: [string, string, string]; hot: string; pad?: number }

/** Chords become bass, pad and plucks; the tune is written by hand in eighths. `hot` joins during errands and fights. */
function song(bpm: number, chords: string, tune: string, o: Style): Song {
  const bars = chords.split(' ').map((c) => CHORDS[c]), beat = (p: string) => p.split('').map((c) => (c === 'x' ? 'x' : '.')).join(' ');
  const spread = (p: string, f: (n: number, bar: (typeof bars)[number]) => string) => bars.map((b) => p.split('').map((c) => (c === '.' || c === '-' ? c : f(Number(c), b))).join(' ')).join(' ');
  const [kick, snare, hat] = o.drums, tracks: Track[] = [
    { voice: 'triangle', notes: spread(o.bass, (n, [b]) => (n > 1 ? up(b) : b)), gain: 0.36, length: 0.8, soft: 750 },
    { voice: 'triangle', notes: bars.map(([, t]) => `${t[0]}+${t[1]}+${t[2]} - - -`).join(' '), steps: 1, gain: o.pad ?? 0.11, attack: 0.2, length: 1.02, soft: 1300 },
    { voice: 'square', notes: spread(o.pluck, (n, [, t]) => t[n]), gain: 0.04, length: 0.5, soft: 2200, echo: 0.35 },
    { voice: o.lead ?? 'triangle', notes: tune, steps: 2, gain: o.lead === 'square' ? 0.07 : 0.16, length: 0.88, soft: 3200, echo: 0.35, attack: 0.012 },
    { voice: 'kick', notes: beat(kick), gain: 0.4 }, { voice: 'snare', notes: beat(snare), gain: 0.11 }, { voice: 'hat', notes: beat(hat), gain: 0.05 },
    { voice: 'square', notes: spread(o.hot, (n, [, t]) => up(t[n])), gain: 0.045, length: 0.45, soft: 3200, layer: 'hot' }, { voice: 'hat', notes: beat('..x...x...x...x.'), gain: 0.07, layer: 'hot' },
  ];
  return { bpm, swing: o.swing, tracks };
}

const HOP = 'x.....x.x.......', MARCH = 'x.......x.......', BACK = '....x.......x...', TICK = 'x.x.x.x.x.x.x.x.';
export const SONGS: Record<TableId | 'menu' | 'boss', Song> = {
  menu: song(104, 'C Am F G C Em F G', 'E4 G4 C5 - B4 G4 E4 - | A4 - C5 A4 G4 - E4 - | F4 A4 C5 - A4 F4 A4 - | G4 - B4 - D5 - - . | E5 - D5 C5 G4 - E4 - | G4 B4 E5 - D5 B4 G4 - | A4 C5 F5 - E5 D5 C5 - | D5 - B4 - G4 - - .', { bass: '1...2...1...2...', pluck: '0.2.1.3.0.2.1.3.', drums: [MARCH, BACK, TICK], hot: '3...2...1...2...', swing: 0.18 }),
  wald: song(126, 'G C G D Em C Am D', 'D4 G4 B4 G4 D5 - B4 - | C5 - E5 C5 G4 - . . | B4 G4 D4 G4 B4 - D5 - | A4 - F#4 - D4 - . . | E4 G4 B4 - E5 - D5 B4 | C5 - G4 C5 E5 - C5 - | A4 C5 E5 - D5 C5 A4 - | D5 - F#5 - D5 - . .', { bass: '1..1..2.1..1..2.', pluck: '1.3.2.3.1.3.2.3.', drums: [HOP, BACK, TICK], hot: '3.1.2.1.3.1.2.1.', swing: 0.22 }),
  teich: song(112, 'F Am Bb C F Dm Gm C', 'C5 - A4 F4 A4 - C5 - | E5 - C5 - A4 - . . | D5 F5 - D5 Bb4 - D5 - | C5 - G4 - E4 - . . | A4 C5 F5 - E5 C5 A4 - | F4 A4 D5 - C5 A4 F4 - | G4 Bb4 D5 - F5 D5 Bb4 - | E5 - D5 - C5 - - .', { bass: '1.....2...1...2.', pluck: '0.1.2.3.2.1.0.1.', drums: ['x.........x.....', '....x.......x..x', 'x.xxx.xxx.xxx.xx'], hot: '0.2.3.2.0.2.3.2.', pad: 0.14 }),
  uhr: song(132, 'Dm Dm Gm A Dm Bb Gm A', 'D4 F4 A4 F4 D5 - A4 - | F5 E5 D5 A4 F4 - . . | G4 Bb4 D5 Bb4 G5 - D5 - | C#5 - E5 - A4 - . . | D5 A4 F4 A4 D5 - F5 - | D5 Bb4 F4 Bb4 D5 - . . | G5 F5 E5 D5 Bb4 - G4 - | A4 C#5 E5 C#5 A4 - . .', { bass: '1.2.1.2.1.2.1.2.', pluck: '0...3...1...3...', lead: 'square', drums: [MARCH, BACK, 'x...x...x...x...'], hot: '2.3.2.3.2.3.2.3.' }),
  spuk: song(108, 'Am E Am Dm Am F Dm E', 'A4 - E4 A4 C5 - B4 A4 | G#4 - B4 - E4 - . . | A4 C5 E5 - D5 C5 A4 - | F4 - A4 - D5 - . . | E5 - C5 A4 E4 - A4 - | F4 A4 C5 - A4 - F4 - | D5 - B4 G#4 B4 - D5 - | E5 - - B4 G#4 - . .', { bass: '1.....1.2.....1.', pluck: '3..2..1.3..2..1.', drums: ['x.....x.........', '....x.......x...', 'x..x..x.x..x..x.'], hot: '0.1.2.1.0.1.2.1.', swing: 0.2, pad: 0.15 }),
  drache: song(136, 'Em Em C D Em G Am Bm', 'E4 - G4 B4 E5 - D5 B4 | G4 - B4 - E4 - . . | C5 - E5 G5 E5 - C5 - | D5 - F#5 - A4 - . . | B4 E5 G5 - F#5 E5 D5 - | B4 D5 G5 - D5 - B4 - | C5 E5 A5 - G5 E5 C5 - | D5 - B4 - F#4 - . .', { bass: '1.1.2.1.1.1.2.1.', pluck: '0.0.3.0.2.0.3.0.', drums: ['x...x...x...x...', BACK, TICK], hot: '3.2.1.2.3.2.1.2.' }),
  himmel: song(120, 'C G Am Em F C Dm G', 'G4 C5 E5 - G5 E5 C5 - | D5 - B4 G4 B4 - . . | A4 C5 E5 - A5 G5 E5 - | G5 - E5 - B4 - . . | C5 F5 A5 - G5 F5 C5 - | E5 G5 E5 C5 G4 - . . | F4 A4 D5 - F5 E5 D5 - | B4 D5 G5 - D5 - . .', { bass: '1...1.2.1...2...', pluck: '0.2.3.2.1.2.3.2.', drums: [HOP, BACK, 'x..xx..xx..xx..x'], hot: '3.2.3.1.3.2.3.1.', swing: 0.15, pad: 0.15 }),
  boss: song(148, 'Cm Cm Ab Bb Cm Fm Ab G', 'C5 - G4 C5 Eb5 - D5 C5 | G5 - Eb5 - C5 - . . | Ab4 C5 Eb5 - Ab5 - G5 Eb5 | F5 - D5 - Bb4 - . . | C5 Eb5 G5 - F5 Eb5 C5 - | F5 - Ab5 F5 C5 - . . | Eb5 C5 Ab4 C5 Eb5 - Ab5 - | G5 - D5 - B4 - . .', { bass: '1.1.2.1.1.1.2.2.', pluck: '0.2.3.2.0.2.3.2.', lead: 'square', drums: ['x.x...x.x.x...x.', BACK, TICK], hot: '3.3.2.3.1.3.2.3.' }),
};

const all = <T extends Record<string, Sfx>>(s: T) => s as { [K in keyof T]: Sfx };
const SFX = all({
  tap: { wave: 'triangle', from: 620, to: 820, time: 0.06, gain: 0.18 }, back: { wave: 'triangle', from: 520, to: 340, time: 0.09, gain: 0.18 }, nope: { wave: 'square', from: 180, to: 140, time: 0.13, gain: 0.1, soft: 900 },
  buy: { wave: 'noise', from: 5200, to: 3000, time: 0.07, gain: 0.16, and: { wave: 'triangle', from: 523, time: 0.4, gain: 0.25, arp: [0, 4, 7, 12], echo: 0.4 } }, count: { wave: 'triangle', from: 880, time: 0.03, gain: 0.06, gap: 0.05 }, crest: { wave: 'triangle', from: 659, time: 0.5, gain: 0.25, arp: [0, 5, 9, 12], echo: 0.5 },
  flip: { wave: 'noise', from: 900, to: 380, time: 0.05, gain: 0.2, gap: 0.02, and: { wave: 'sine', from: 170, to: 90, time: 0.06, gain: 0.26 } }, drop: { wave: 'noise', from: 420, to: 300, time: 0.035, gain: 0.07 },
  launch: { wave: 'noise', from: 500, to: 2600, time: 0.3, gain: 0.18, and: { wave: 'triangle', from: 180, to: 760, time: 0.28, gain: 0.26 } }, wind: { wave: 'sine', from: 210, time: 0.05, gain: 0.12, gap: 0.08 },
  wald: { wave: 'sine', from: 300, to: 760, time: 0.11, gain: 0.3, vary: 2 }, teich: { wave: 'sine', from: 540, to: 260, time: 0.12, gain: 0.3, vary: 3 }, uhr: { wave: 'triangle', from: 1320, time: 0.22, gain: 0.26, vary: 0.2, arp: [0, 0], echo: 0.3 }, spuk: { wave: 'triangle', from: 330, to: 620, time: 0.16, gain: 0.3, vibrato: 0.05, vary: 2 }, drache: { wave: 'noise', from: 900, to: 220, time: 0.14, gain: 0.3, and: { wave: 'sine', from: 240, to: 110, time: 0.14, gain: 0.3 } },
  himmel: { wave: 'sine', from: 420, to: 980, time: 0.14, gain: 0.26, vary: 3, echo: 0.3 }, gift: { wave: 'triangle', from: 523, time: 0.8, gain: 0.28, arp: [0, 7, 12, 16, 19, 24], echo: 0.6 },
  sling: { wave: 'triangle', from: 420, to: 640, time: 0.06, gain: 0.16, vary: 1 }, target: { wave: 'triangle', from: 880, time: 0.12, gain: 0.2, arp: [0, 7] }, shield: { wave: 'noise', from: 1500, to: 600, time: 0.08, gain: 0.2, and: { wave: 'triangle', from: 494, to: 330, time: 0.1, gain: 0.22 } },
  bank: { wave: 'triangle', from: 587, time: 0.35, gain: 0.24, arp: [0, 4, 7, 12], echo: 0.4 }, lane: { wave: 'triangle', from: 1047, time: 0.1, gain: 0.14, arp: [0, 5] }, spin: { wave: 'square', from: 1500, to: 1300, time: 0.02, gain: 0.045, gap: 0.03, vary: 0.6 },
  crystal: { wave: 'triangle', from: 1760, time: 0.25, gain: 0.18, arp: [0, 3, 8, 15], echo: 0.5, and: { wave: 'noise', from: 6000, to: 3500, time: 0.12, gain: 0.1 } }, crash: { wave: 'noise', from: 700, to: 160, time: 0.2, gain: 0.3 }, rad: { wave: 'sawtooth', from: 210, to: 330, time: 0.09, gain: 0.09, soft: 1300 },
  shot: { wave: 'triangle', from: 523, time: 0.18, gain: 0.22, arp: [0, 7, 12], echo: 0.3 }, rail: { wave: 'noise', from: 1100, to: 2600, time: 0.5, gain: 0.1, attack: 0.1 }, hole: { wave: 'sine', from: 420, to: 110, time: 0.25, gain: 0.3 }, portal: { wave: 'sine', from: 260, to: 1200, time: 0.3, gain: 0.18, vibrato: 0.08, echo: 0.5, gap: 0.2 }, kick: { wave: 'triangle', from: 160, to: 900, time: 0.18, gain: 0.3 }, fire: { wave: 'noise', from: 800, to: 90, time: 0.4, gain: 0.4, and: { wave: 'sine', from: 150, to: 45, time: 0.35, gain: 0.45 } }, magnet: { wave: 'sawtooth', from: 90, to: 140, time: 0.6, gain: 0.1, soft: 600, vibrato: 0.1 },
  coin: { wave: 'square', from: 988, time: 0.16, gain: 0.07, arp: [0, 5] }, item: { wave: 'triangle', from: 698, time: 0.24, gain: 0.24, arp: [0, 4, 9], echo: 0.3 }, shoo: { wave: 'triangle', from: 900, to: 1700, time: 0.14, gain: 0.2, vibrato: 0.06, vary: 3 },
  start: { wave: 'triangle', from: 392, time: 0.45, gain: 0.26, arp: [0, 5, 7, 12], echo: 0.3 }, step: { wave: 'triangle', from: 587, time: 0.3, gain: 0.25, arp: [0, 7, 12], echo: 0.3 }, done: { wave: 'triangle', from: 523, time: 0.9, gain: 0.3, arp: [0, 4, 7, 12, 7, 12, 16, 19], echo: 0.5 }, fail: { wave: 'triangle', from: 392, time: 0.5, gain: 0.2, arp: [0, -2, -5] },
  jackpot: { wave: 'square', from: 523, time: 0.7, gain: 0.12, arp: [0, 7, 12, 16, 19, 24, 19, 24], echo: 0.5, soft: 4000 }, multi: { wave: 'triangle', from: 392, time: 0.8, gain: 0.3, arp: [0, 4, 7, 12, 16, 12, 16, 19], echo: 0.4 }, extra: { wave: 'triangle', from: 659, time: 0.8, gain: 0.3, arp: [0, 5, 9, 12, 17, 21], echo: 0.5 },
  saved: { wave: 'triangle', from: 220, to: 880, time: 0.22, gain: 0.28 }, drain: { wave: 'triangle', from: 440, time: 0.7, gain: 0.26, arp: [0, -3, -7, -12], soft: 1800, echo: 0.3 }, over: { wave: 'triangle', from: 523, time: 1.3, gain: 0.26, arp: [0, -1, -5, -8, -12], echo: 0.5 }, nudge: { wave: 'noise', from: 260, to: 130, time: 0.12, gain: 0.34 },
  wake: { wave: 'sawtooth', from: 98, time: 1.1, gain: 0.2, arp: [0, 0, 6, 5], soft: 900, echo: 0.5 }, hurt: { wave: 'square', from: 260, to: 620, time: 0.18, gain: 0.14, soft: 2200, and: { wave: 'noise', from: 1400, to: 300, time: 0.2, gain: 0.32 } }, tock: { wave: 'triangle', from: 300, to: 220, time: 0.06, gain: 0.18 }, act: { wave: 'sine', from: 180, to: 420, time: 0.25, gain: 0.2, gap: 0.2 }, warn: { wave: 'square', from: 440, time: 0.35, gain: 0.1, arp: [0, 6, 0, 6], soft: 1800 }, pop: { wave: 'sine', from: 380, to: 1200, time: 0.1, gain: 0.22 }, down: { wave: 'triangle', from: 392, time: 1.5, gain: 0.32, arp: [0, 4, 7, 12, 16, 12, 16, 19, 24, 19, 24, 28], echo: 0.6 },
});
export type SoundName = keyof typeof SFX;
export const play = (a: Audio, name: SoundName, pitch = 0) => a.sfx(SFX[name], pitch);
