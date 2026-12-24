import type { Audio, Sfx, Song, Track } from '@kit/audio';
import type { RegionId } from './sim/data';

const CHORDS: Record<string, [bass: string, tones: [string, string, string, string]]> = {
  C: ['C3', ['G3', 'C4', 'E4', 'G4']], D: ['D3', ['F#3', 'A3', 'D4', 'F#4']], E: ['E2', ['G#3', 'B3', 'E4', 'G#4']], F: ['F2', ['A3', 'C4', 'F4', 'A4']], G: ['G2', ['G3', 'B3', 'D4', 'G4']], A: ['A2', ['A3', 'C#4', 'E4', 'A4']], Bb: ['Bb2', ['Bb3', 'D4', 'F4', 'Bb4']], Eb: ['Eb3', ['G3', 'Bb3', 'Eb4', 'G4']],
  Am: ['A2', ['A3', 'C4', 'E4', 'A4']], Bm: ['B2', ['F#3', 'B3', 'D4', 'F#4']], Cm: ['C3', ['G3', 'C4', 'Eb4', 'G4']], Dm: ['D3', ['A3', 'D4', 'F4', 'A4']], Em: ['E2', ['G3', 'B3', 'E4', 'G4']], Fm: ['F2', ['Ab3', 'C4', 'F4', 'Ab4']], Gm: ['G2', ['G3', 'Bb3', 'D4', 'G4']], A7: ['A2', ['G3', 'C#4', 'E4', 'A4']],
};
/**
 * One song per sea in three states: `land` is the tune while sailing, `tief` the bubbling bells
 * under water, `kampf` the drums as soon as something is on the hook. Fading between them keeps the beat.
 */
function song(bpm: number, chords: string, tune: string, o: { waltz?: boolean; swing?: number; bass?: string; pluck?: string; lead?: OscillatorType; soft?: number; drops?: string } = {}): Song {
  const bars = chords.split(' ').map((c) => CHORDS[c]), low = (n: string) => n.replace(/\d$/, (d) => String(Number(d) - 1)), up = (n: string) => n.replace(/\d$/, (d) => String(Number(d) + 1));
  const each = (pattern: string, f: (ch: string, b: (typeof bars)[number]) => string) => bars.map((b) => [...pattern].map((ch) => (ch === '.' || ch === '-' ? ch : f(ch, b))).join(' ')).join(' ');
  const deepBass = (ch: string, [b, t]: (typeof bars)[number]) => (ch === '1' ? b : ch === '5' ? low(t[0]) : low(t[2]));
  const tracks: Track[] = [
    { voice: 'triangle', notes: each(o.bass ?? (o.waltz ? '1-..5.' : '1-..5-3.'), deepBass), steps: 2, gain: 0.3, length: 0.85, soft: 520 },
    { voice: 'triangle', notes: each(o.pluck ?? (o.waltz ? '..x.x.' : '..x...x.'), (_c, [, t]) => `${t[0]}+${t[1]}+${t[2]}`), steps: 2, gain: 0.11, length: 0.5, soft: 1500, echo: 0.2 },
    { voice: o.lead ?? 'triangle', notes: tune, steps: 2, gain: 0.15, length: 0.9, soft: o.soft ?? 2600, echo: 0.35, attack: 0.015, layer: 'land' },
    { voice: 'sine', notes: each(o.drops ?? (o.waltz ? '0.2.31' : '0.2.13.2'), (ch, [, t]) => up(t[Number(ch)])), steps: 2, gain: 0.075, length: 0.6, echo: 0.8, attack: 0.02, layer: 'tief' },
    { voice: 'sine', notes: each(o.waltz ? '0-----' : '0-------', (_c, [, t]) => `${t[0]}+${t[2]}`), steps: 2, gain: 0.08, length: 1, soft: 900, attack: 0.4, layer: 'tief' },
    { voice: 'kick', notes: o.waltz ? 'x . . x . .' : 'x . . x x . . .', steps: 2, gain: 0.26, layer: 'kampf' }, { voice: 'hat', notes: 'x x', steps: 4, gain: 0.045, layer: 'kampf' }, { voice: 'snare', notes: o.waltz ? '. . x . . x' : '. . x . . . x .', steps: 2, gain: 0.09, layer: 'kampf' },
    { voice: 'square', notes: each(o.waltz ? '113113' : '11311153', deepBass), steps: 2, gain: 0.06, length: 0.5, soft: 700, layer: 'kampf' },
  ];
  return { bpm, swing: o.swing, tracks };
}
export type SongId = RegionId | 'hafen' | 'waechter' | 'mondlied';
export const SONGS: Record<SongId, Song> = {
  hafen: song(98, 'F C Dm Bb F C Bb F', 'A4 - C5 - F5 - E5 - | G5 - E5 - C5 - - - | D5 - F5 - A5 - G5 F5 | D5 - - - Bb4 - C5 - | A4 - C5 - F5 - A5 - | G5 - E5 C5 E5 - G5 - | F5 - D5 - Bb4 - E5 - | F5 - - - . . . .', { swing: 0.2 }),
  heimat: song(132, 'D G D A Bm G A D D Bm G D Em A D D', 'A4 - D5 F#5 - E5 | D5 - B4 G4 - B4 | A4 - D5 F#5 - A5 | E5 - - - . . | F#5 - D5 B4 - D5 | G5 - F#5 E5 - D5 | C#5 - E5 A5 - G5 | F#5 - - - . . | A5 - A5 F#5 - D5 | B5 - A5 F#5 - - | G5 - B5 A5 - G5 | F#5 - D5 A4 - - | B4 - E5 G5 - F#5 | E5 - C#5 A4 - C#5 | D5 - - - F#5 - | D5 - - - . .', { waltz: true }),
  koralle: song(120, 'F Bb C F Dm Bb C F', 'C5 - F5 A5 - G5 F5 - | D5 - F5 Bb5 - - A5 - | G5 - E5 C5 - E5 G5 - | A5 - - F5 - - . . | F5 E5 D5 - A4 - D5 F5 | G5 - F5 D5 - Bb4 - - | E5 - G5 - Bb5 A5 G5 E5 | F5 - - - . C5 - -', { bass: '1..1.5..', pluck: '.x.x.xx.', drops: '3.2.3.1.' }),
  nebel: song(76, 'Am F Dm E Am C Dm E', 'E5 - - C5 - - A4 - | C5 - - - A4 - - - | D5 - - F5 - E5 D5 - | B4 - - - - - . . | A4 - C5 - E5 - A5 - | G5 - - E5 - - C5 - | F5 - E5 - D5 - A4 - | G#4 - - - B4 - - -', { lead: 'sine', soft: 3000, drops: '0..2..3.' }),
  eis: song(90, 'G Em C D G Bm C D', 'D5 - G5 - B5 - - A5 | G5 - E5 - B4 - - - | C5 - E5 - G5 - - F#5 | A5 - - - F#5 - D5 - | B5 - - G5 D5 - G5 - | F#5 - - D5 B4 - - - | E5 - G5 - C6 - B5 A5 | A5 - - - . . . .', { lead: 'sine', soft: 4000, drops: '0123.321' }),
  glut: song(108, 'Dm C Bb A7 Dm F Gm A7', 'D5 - F5 D5 A4 - D5 - | E5 - G5 E5 C5 - - - | D5 - F5 - Bb5 - A5 G5 | A5 - - - E5 - C#5 - | F5 - E5 D5 A5 - F5 - | A5 - G5 F5 C5 - - - | Bb4 - D5 - G5 - F5 E5 | E5 - C#5 - A4 - - -', { lead: 'square', soft: 1200, bass: '1.1.5.3.', pluck: '..x..x..' }),
  stern: song(70, 'C Em F Fm C Am Dm G', 'G5 - - - E5 - C5 - | B4 - - - G4 - - - | A4 - C5 - F5 - A5 - | Ab5 - - - F5 - C5 - | E5 - - G5 - - C6 - | B5 - A5 - E5 - - - | F5 - - E5 D5 - A4 - | D5 - - - B4 - - -', { lead: 'sine', soft: 5000, drops: '01233210' }),
  waechter: song(140, 'Am G F E Am Dm F E', 'A4 - C5 E5 - A5 - E5 | G5 - D5 B4 - G4 - - | F5 - A5 F5 C5 - F5 - | E5 - G#5 - B5 - - - | C6 - B5 A5 - E5 - C5 | D5 - F5 A5 - F5 - D5 | C5 - F5 - A5 - C6 - | B5 - G#5 - E5 - - -', { lead: 'square', soft: 1500, bass: '1.115.3.' }),
  mondlied: song(66, 'F Dm Bb C F Am Bb C F', 'C5 - - F5 - - A5 - | A5 - - - F5 - D5 - | D5 - - F5 - - Bb5 - | G5 - - - - - E5 - | F5 - - A5 - - C6 - | C6 - - - A5 - E5 - | D5 - F5 - Bb5 - A5 - | G5 - - - C5 - E5 - | F5 - - - - - . .', { lead: 'sine', soft: 5000 }),
};
export const SFX = {
  tap: { wave: 'triangle', from: 540, to: 720, time: 0.06, gain: 0.2 }, back: { wave: 'triangle', from: 540, to: 360, time: 0.08, gain: 0.18 }, nope: { wave: 'triangle', from: 210, to: 160, time: 0.15, gain: 0.2 }, page: { wave: 'noise', from: 2600, to: 1100, time: 0.13, gain: 0.12, attack: 0.02 },
  talk: { wave: 'triangle', from: 420, time: 0.05, gain: 0.1, vary: 4, gap: 0.055, soft: 1800 }, buy: { wave: 'triangle', from: 523, time: 0.36, gain: 0.22, arp: [0, 4, 7, 12], echo: 0.4 }, coin: { wave: 'sine', from: 1180, time: 0.16, gain: 0.13, arp: [0, 5], gap: 0.05, vary: 1 }, pearl: { wave: 'sine', from: 1320, time: 0.2, gain: 0.16, arp: [0, 7], echo: 0.5, vary: 1 },
  cast: { wave: 'noise', from: 900, to: 3400, time: 0.3, gain: 0.12, attack: 0.08 }, splash: { wave: 'noise', from: 1500, to: 420, time: 0.38, gain: 0.26, echo: 0.2, and: { wave: 'sine', from: 260, to: 110, time: 0.16, gain: 0.2 } }, plop: { wave: 'sine', from: 330, to: 760, time: 0.08, gain: 0.24, vary: 2 },
  bubble: { wave: 'sine', from: 480, to: 920, time: 0.07, gain: 0.1, vary: 5, gap: 0.09 }, floor: { wave: 'sine', from: 130, to: 70, time: 0.13, gain: 0.3 }, notice: { wave: 'sine', from: 620, time: 0.14, gain: 0.12, arp: [0, 3], echo: 0.3 }, nibble: { wave: 'triangle', from: 300, to: 420, time: 0.07, gain: 0.22, vary: 1 },
  bite: { wave: 'square', from: 880, time: 0.24, gain: 0.12, arp: [0, 7, 12], soft: 4200, echo: 0.2, and: { wave: 'sine', from: 160, to: 90, time: 0.14, gain: 0.35 } }, set: { wave: 'noise', from: 2200, to: 5200, time: 0.12, gain: 0.16, and: { wave: 'triangle', from: 330, to: 990, time: 0.16, gain: 0.22 } }, miss: { wave: 'triangle', from: 440, time: 0.34, gain: 0.18, arp: [0, -3, -7] }, flee: { wave: 'noise', from: 800, to: 2000, time: 0.12, gain: 0.08 },
  reel: { wave: 'triangle', from: 1050, time: 0.025, gain: 0.07, gap: 0.05, vary: 1 }, warn: { wave: 'square', from: 520, time: 0.12, gain: 0.08, arp: [0, 0], soft: 2200 }, dash: { wave: 'noise', from: 500, to: 1400, time: 0.3, gain: 0.16, attack: 0.03 }, gold: { wave: 'sine', from: 1046, time: 0.12, gain: 0.09, echo: 0.3 }, strain: { wave: 'sawtooth', from: 190, to: 240, time: 0.09, gain: 0.07, soft: 900, gap: 0.1 }, tired: { wave: 'triangle', from: 659, time: 0.24, gain: 0.18, arp: [0, 5, 9], echo: 0.3 },
  snap: { wave: 'noise', from: 5200, to: 700, time: 0.22, gain: 0.26, and: { wave: 'triangle', from: 740, to: 130, time: 0.4, gain: 0.22 } }, slip: { wave: 'sine', from: 620, to: 190, time: 0.4, gain: 0.2, vibrato: 0.05 }, zap: { wave: 'sawtooth', from: 900, to: 140, time: 0.26, gain: 0.13, soft: 3000, vibrato: 0.3 }, special: { wave: 'sawtooth', from: 70, to: 130, time: 0.9, gain: 0.2, soft: 500, vibrato: 0.1, echo: 0.5 },
  caught: { wave: 'triangle', from: 523, time: 0.7, gain: 0.24, arp: [0, 4, 7, 12, 16], echo: 0.5 }, fresh: { wave: 'triangle', from: 587, time: 0.95, gain: 0.24, arp: [0, 4, 7, 12, 7, 12, 16, 19], echo: 0.6 }, star: { wave: 'sine', from: 988, time: 0.3, gain: 0.18, arp: [0, 5, 12], echo: 0.5 }, chest: { wave: 'triangle', from: 392, time: 0.9, gain: 0.24, arp: [0, 5, 9, 12, 17, 21], echo: 0.6 },
  bump: { wave: 'sine', from: 170, to: 70, time: 0.18, gain: 0.4, and: { wave: 'noise', from: 500, to: 200, time: 0.12, gain: 0.16 } }, wind: { wave: 'noise', from: 500, to: 2600, time: 0.7, gain: 0.14, attack: 0.2 }, land: { wave: 'triangle', from: 392, time: 0.5, gain: 0.2, arp: [0, 7, 12], echo: 0.4 }, bell: { wave: 'sine', from: 1318, time: 0.7, gain: 0.14, echo: 0.5, and: { wave: 'sine', from: 1976, time: 0.5, gain: 0.06 } }, gate: { wave: 'sine', from: 220, time: 0.6, gain: 0.2, arp: [0, -1, -5], vibrato: 0.04, echo: 0.5 },
  quest: { wave: 'triangle', from: 440, time: 0.9, gain: 0.24, arp: [0, 5, 9, 12, 9, 17], echo: 0.6 }, region: { wave: 'sine', from: 523, time: 1.2, gain: 0.2, arp: [0, 7, 12, 16, 19], echo: 0.8 }, sleep: { wave: 'sine', from: 659, time: 1.1, gain: 0.16, arp: [12, 7, 4, 0], echo: 0.7 }, gull: { wave: 'sawtooth', from: 1250, to: 820, time: 0.28, gain: 0.05, soft: 3200, vibrato: 0.05, echo: 0.3 }, shell: { wave: 'sine', from: 392, time: 2, gain: 0.24, arp: [0, 4, 7, 12, 16, 19, 24], echo: 0.9 }, whale: { wave: 'sine', from: 180, to: 330, time: 1.8, gain: 0.26, vibrato: 0.03, attack: 0.5, echo: 0.9 }, hello: { wave: 'triangle', from: 494, time: 0.2, gain: 0.16, arp: [0, 7], vary: 3, echo: 0.3 },
} satisfies Record<string, Sfx>;
export type Sound = keyof typeof SFX;
export const play = (audio: Audio, name: Sound, pitch = 0) => audio.sfx(SFX[name] as Sfx, pitch);
