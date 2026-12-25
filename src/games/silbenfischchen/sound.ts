import type { Audio, Sfx, Song, Track } from '@kit/audio';

const CHORDS: Record<string, [string, string[]]> = {
  C: ['C3', ['G3', 'C4', 'E4', 'G4']], F: ['F2', ['A3', 'C4', 'F4', 'A4']], G: ['G2', ['G3', 'B3', 'D4', 'G4']], Am: ['A2', ['A3', 'C4', 'E4', 'A4']], Em: ['E2', ['G3', 'B3', 'E4', 'G4']], Dm: ['D3', ['A3', 'D4', 'F4', 'A4']], D: ['D3', ['A3', 'D4', 'F#4', 'A4']], Bm: ['B2', ['F#3', 'B3', 'D4', 'F#4']], A: ['A2', ['A3', 'C#4', 'E4', 'A4']], Bb: ['Bb2', ['Bb3', 'D4', 'F4', 'Bb4']], Gm: ['G2', ['G3', 'Bb3', 'D4', 'G4']], Eb: ['Eb3', ['G3', 'Bb3', 'Eb4', 'G4']], Cm: ['C3', ['G3', 'C4', 'Eb4', 'G4']], E: ['E2', ['G#3', 'B3', 'E4', 'G#4']],
};
/** A toy box band: music box on top, plucked strings below, a page rustling the beat. Six eighths to a bar, like turning pages. */
function song(bpm: number, chords: string, tune: string, o: { box?: string; bass?: string; lead?: OscillatorType; dry?: boolean; pad?: boolean; second?: string } = {}): Song {
  const bars = chords.split(' ').map((c) => CHORDS[c]), up = (n: string, by = 1) => n.replace(/\d$/, (d) => String(Number(d) + by)), fill = (p: string, f: (n: number, b: [string, string[]]) => string) => bars.map((b) => [...p].map((c) => (c === '.' || c === '-' ? c : f(Number(c), b))).join(' ')).join(' | ');
  const tracks: Track[] = [
    { voice: 'triangle', notes: fill(o.bass ?? '1..3..', (n, [b, t]) => (n === 1 ? b : t[0])), steps: 2, gain: 0.26, length: 0.6, soft: 800 },
    { voice: 'triangle', notes: fill(o.box ?? '.12.32', (n, [, t]) => t[n]), steps: 2, gain: 0.1, length: 0.35, soft: 2400, attack: 0.004, echo: 0.2 },
    { voice: o.lead ?? 'sine', notes: tune, steps: 2, gain: 0.17, length: 0.85, attack: 0.006, echo: 0.4 },
    { voice: 'triangle', notes: tune.split(' ').map((n) => (/^[A-G]/.test(n) ? up(n) : n)).join(' '), steps: 2, gain: 0.035, length: 0.25, attack: 0.002, echo: 0.5 },
  ];
  if (!o.dry) tracks.push({ voice: 'hat', notes: 'x . . x . x x . . x . .', steps: 2, gain: 0.018 });
  if (o.pad) tracks.push({ voice: 'sine', notes: fill('1-----', (_n, [, t]) => `${t[0]}+${t[1]}+${t[2]}`), steps: 2, gain: 0.05, length: 1, attack: 0.3 });
  if (o.second) tracks.push({ voice: 'triangle', notes: o.second, steps: 2, gain: 0.06, length: 0.6, soft: 1600 });
  return { bpm, tracks };
}
export const SONGS = {
  titel: song(98, 'C Am F G C Am F G Em Am Dm G C F G C', 'E5 - G5 C6 - B5 | A5 - E5 C5 - - | F5 - A5 G5 - F5 | D5 - - G4 - - | E5 - G5 C6 - D6 | C6 - A5 E5 - - | F5 A5 C6 A5 - F5 | G5 - - D5 - - | B4 E5 G5 B5 - G5 | A5 - C6 E5 - - | F5 - D5 A5 - F5 | G5 - B5 D6 - - | C6 - G5 E5 - G5 | A5 - F5 C5 - F5 | D5 - G5 B5 A5 B5 | C6 - - - . .'),
  tag: song(112, 'G C G D Em C Am D', 'D5 - B4 G4 - B4 | E5 - G5 C5 - - | D5 G5 B5 A5 - G5 | F#5 - A5 D5 - - | G5 - E5 B4 - E5 | C5 - E5 G5 - - | A5 - E5 C5 E5 A5 | F#5 - D5 A4 - -'),
  kueche: song(120, 'F Bb F C Dm Gm C F', 'C5 F5 A5 F5 - C5 | D5 - F5 Bb5 - - | A5 - F5 C5 - A4 | G4 C5 E5 G5 - - | F5 - D5 A5 - F5 | G5 - Bb5 D5 - - | E5 G5 C6 Bb5 - G5 | A5 - F5 . . .', { box: '1.21.2' }),
  hafen: song(90, 'D A Bm G D G A D', 'F#5 - - A5 - F#5 | E5 - C#5 A4 - - | D5 - F#5 B5 - A5 | G5 - - D5 - B4 | A4 D5 F#5 A5 - - | B5 - G5 D5 - G5 | E5 - A5 C#5 - E5 | D5 - - - . .', { box: '123321', pad: true }),
  nacht: song(74, 'Am F Dm E Am Dm E Am', 'E5 - - C5 - - | A4 - C5 F5 - - | D5 - F5 A5 - G5 | G#5 - - E5 - - | A5 - E5 C5 - E5 | F5 - D5 A4 - - | B4 - E5 G#5 - B5 | A5 - - - . .', { pad: true, dry: true, box: '1.2.3.' }),
  trubel: song(132, 'C G C F Am Dm G C', 'G5 E5 C5 E5 - G5 | F5 D5 B4 D5 - G5 | E5 G5 C6 G5 - E5 | A5 - F5 C5 - - | C6 A5 E5 A5 - C6 | D6 A5 F5 D5 - F5 | G5 B5 D6 B5 A5 G5 | C6 - G5 E5 - -', { box: '.22.22', lead: 'triangle' }),
  burg: song(96, 'Dm C Bb A Dm Gm A Dm', 'A5 - F5 D5 - F5 | G5 - E5 C5 - - | F5 - D5 Bb4 - D5 | E5 - C#5 A4 - - | D5 F5 A5 D6 - A5 | Bb5 - G5 D5 - G5 | A5 - E5 C#5 E5 G5 | F5 - D5 - . .', { bass: '1.31.3' }),
  schnee: song(80, 'Eb Bb Cm Gm Eb Cm Bb Eb', 'G5 - - Bb5 - Eb5 | F5 - - D5 - - | Eb5 - G5 C6 - G5 | Bb5 - - D5 - - | G5 - Eb5 Bb4 - Eb5 | G5 - C6 Eb5 - - | F5 - Bb5 D5 - F5 | Eb5 - - - . .', { box: '123123', pad: true, dry: true }),
  leiter: song(124, 'G Em C D Bm C Am D', 'G4 B4 D5 G5 - D5 | E5 - G5 B5 - - | C5 E5 G5 C6 - G5 | A5 - F#5 D5 - - | B4 D5 F#5 B5 - F#5 | G5 - E5 C5 - E5 | A4 C5 E5 A5 G5 E5 | F#5 - A5 D6 - -', { box: '1.2.3.', bass: '1.31.3' }),
};
export type Tune = keyof typeof SONGS;
/** Per chapter. */
export const TUNES: Tune[] = ['tag', 'kueche', 'hafen', 'nacht', 'trubel', 'burg', 'schnee', 'titel', 'leiter'];

const SFX = {
  tap: { wave: 'triangle', from: 620, to: 780, time: 0.05, gain: 0.16 }, back: { wave: 'triangle', from: 480, to: 330, time: 0.08, gain: 0.16 }, lift: { wave: 'triangle', from: 380, to: 680, time: 0.07, gain: 0.16 }, slide: { wave: 'triangle', from: 540, time: 0.025, gain: 0.06, gap: 0.04 },
  /** A bite: two crunches. */
  chew: { wave: 'noise', from: 2600, to: 1400, time: 0.05, gain: 0.2, and: { wave: 'noise', from: 1800, to: 900, time: 0.09, gain: 0.14 } },
  become: { wave: 'triangle', from: 523, time: 0.24, gain: 0.2, arp: [0, 4, 7, 12], echo: 0.3, vary: 1, and: { wave: 'noise', from: 1200, to: 5000, time: 0.18, gain: 0.05 } }, known: { wave: 'triangle', from: 392, time: 0.14, gain: 0.18, arp: [0, 5], echo: 0.2 }, fresh: { wave: 'sine', from: 1046, time: 0.3, gain: 0.12, arp: [0, 7, 12], echo: 0.5 },
  no: { wave: 'triangle', from: 210, to: 150, time: 0.14, gain: 0.24, and: { wave: 'square', from: 90, time: 0.08, gain: 0.05, soft: 500 } }, shake: { wave: 'noise', from: 3000, time: 0.22, gain: 0.12, and: { wave: 'triangle', from: 440, time: 0.22, gain: 0.16, arp: [0, 7, 3, 10, 12] } },
  glue: { wave: 'sine', from: 220, to: 660, time: 0.2, gain: 0.24, and: { wave: 'triangle', from: 660, time: 0.25, gain: 0.14, arp: [0, 5, 9] } }, cut: { wave: 'noise', from: 5000, to: 2500, time: 0.07, gain: 0.2, and: { wave: 'square', from: 1500, to: 900, time: 0.05, gain: 0.05 } }, undo: { wave: 'triangle', from: 620, to: 310, time: 0.12, gain: 0.16 },
  grant: { wave: 'triangle', from: 659, time: 0.36, gain: 0.2, arp: [0, 5, 8, 12], echo: 0.4 }, lose: { wave: 'triangle', from: 440, to: 300, time: 0.2, gain: 0.14 }, hint: { wave: 'sine', from: 880, time: 0.3, gain: 0.14, arp: [0, 3, 7], vibrato: 0.02, echo: 0.4 },
  page: { wave: 'noise', from: 900, to: 4200, time: 0.32, gain: 0.13, and: { wave: 'noise', from: 3000, to: 700, time: 0.2, gain: 0.07 } }, ear: { wave: 'sine', from: 784, time: 0.6, gain: 0.18, arp: [0, 4, 7, 12, 16, 19], echo: 0.6 }, win: { wave: 'triangle', from: 523, time: 0.75, gain: 0.24, arp: [0, 4, 7, 12, 7, 12, 16], echo: 0.4, and: { wave: 'sine', from: 262, time: 0.75, gain: 0.14, arp: [0, 7, 12] } }, star: { wave: 'sine', from: 988, to: 1318, time: 0.18, gain: 0.18, echo: 0.4 }, rung: { wave: 'triangle', from: 330, to: 440, time: 0.09, gain: 0.24, and: { wave: 'noise', from: 700, time: 0.05, gain: 0.14 } }, hat: { wave: 'triangle', from: 523, time: 0.2, gain: 0.18, arp: [0, 7, 4, 12] },
  blabla: { wave: 'triangle', from: 420, time: 0.045, gain: 0.09, vary: 4, soft: 1800, gap: 0.05 },
} satisfies Record<string, Sfx>;
export type Sound = keyof typeof SFX;
export const play = (audio: Audio, k: Sound, pitch = 1) => { const s: Sfx = SFX[k]; audio.sfx(pitch === 1 ? s : { ...s, from: s.from * pitch, to: s.to && s.to * pitch }); };
