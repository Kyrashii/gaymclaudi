import type { Audio, Sfx, Song, Track } from '@kit';

export const SFX = {
  tap: { wave: 'triangle', from: 520, to: 660, time: 0.06, gain: 0.12 },
  zu: { wave: 'triangle', from: 480, to: 330, time: 0.08, gain: 0.12 },
  nein: { wave: 'triangle', from: 210, to: 160, time: 0.13, gain: 0.16, soft: 900 },
  nimm: { wave: 'triangle', from: 523, time: 0.3, gain: 0.2, echo: 0.22, soft: 3600, and: { wave: 'noise', from: 3400, to: 1500, time: 0.05, gain: 0.1 } },
  zieh: { wave: 'noise', from: 1500, to: 3800, time: 0.09, gain: 0.17, vary: 1.5 },
  dreh: { wave: 'noise', from: 2600, to: 4200, time: 0.045, gain: 0.07, vary: 3, gap: 0.03 },
  leg: { wave: 'noise', from: 900, to: 500, time: 0.06, gain: 0.2, vary: 1 },
  keks: { wave: 'triangle', from: 784, time: 0.42, gain: 0.18, arp: [0, 4, 7, 12], echo: 0.35 },
  knack: { wave: 'noise', from: 2200, to: 800, time: 0.12, gain: 0.32, and: { wave: 'triangle', from: 660, time: 0.35, arp: [0, 7, 12], gain: 0.15, echo: 0.3 } },
  frosch: { wave: 'square', from: 190, to: 330, time: 0.11, gain: 0.09, soft: 1300, vibrato: 0.12 },
  schloss: { wave: 'square', from: 880, time: 0.3, arp: [0, -5, 7, 12], gain: 0.09, soft: 2600, echo: 0.2 },
  eis: { wave: 'triangle', from: 2100, to: 1500, time: 0.3, gain: 0.12, echo: 0.4, arp: [0, 3, 7] },
  licht: { wave: 'sine', from: 988, time: 0.4, arp: [0, 5, 9, 12], gain: 0.16, echo: 0.45 },
  gross: { wave: 'triangle', from: 392, time: 0.7, arp: [0, 7, 12, 16, 19, 24], gain: 0.18, echo: 0.5 },
  zurueck: { wave: 'triangle', from: 620, to: 420, time: 0.09, gain: 0.12 },
  kerze: { wave: 'triangle', from: 659, time: 0.4, gain: 0.2, echo: 0.4, and: { wave: 'noise', from: 900, to: 2600, time: 0.16, gain: 0.08 } },
  fertig: { wave: 'triangle', from: 523, time: 0.95, arp: [0, 4, 7, 12, 7, 12, 16, 24], gain: 0.2, echo: 0.45 },
  still: { wave: 'triangle', from: 392, time: 0.7, arp: [0, -2, -5], gain: 0.15, echo: 0.3, soft: 1500 },
  redet: { wave: 'triangle', from: 300, time: 0.16, arp: [0, 3, 1, 5], gain: 0.13, soft: 1700, vary: 2 },
  gast: { wave: 'square', from: 440, time: 0.14, arp: [0, 4, 2], gain: 0.06, soft: 1700, vary: 5 },
  orakel: { wave: 'sine', from: 330, time: 1.2, arp: [0, 7, 12, 15, 19, 24], gain: 0.16, echo: 0.6 },
  geschenk: { wave: 'triangle', from: 440, time: 0.9, arp: [0, 4, 7, 12, 16, 19, 24], gain: 0.18, echo: 0.4 },
  seite: { wave: 'noise', from: 1200, to: 2600, time: 0.12, gain: 0.14 },
} satisfies Record<string, Sfx>;
export type Ton = keyof typeof SFX;
export const spiel = (a: Audio, n: Ton, halb = 0) => a.sfx(SFX[n], halb);
/** Every further card of a chain climbs one step of a friendly scale. */
export const STUFEN = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];

/* Songs. Chords carry a bass and a plucked figure, the tune is written out. */
const AK: Record<string, string[]> = { C: ['C3', 'E3', 'G3', 'C4'], Am: ['A2', 'E3', 'A3', 'C4'], F: ['F2', 'C3', 'F3', 'A3'], G: ['G2', 'D3', 'G3', 'B3'], Em: ['E2', 'B2', 'E3', 'G3'], Dm: ['D3', 'F3', 'A3', 'D4'], E: ['E2', 'B2', 'E3', 'G#3'], Bb: ['A#2', 'D3', 'F3', 'A#3'], D: ['D3', 'F#3', 'A3', 'D4'], Bm: ['B2', 'F#3', 'B3', 'D4'], A: ['A2', 'E3', 'A3', 'C#4'], Gm: ['G2', 'D3', 'G3', 'A#3'], C7: ['C3', 'E3', 'A#3', 'C4'], Fm: ['F2', 'C3', 'F3', 'G#3'], G7: ['G2', 'D3', 'F3', 'B3'] };
/** Eighths. A figure picks chord notes by number, "." rests. */
const zupf = (akkorde: string, figur: string) => akkorde.split(' ').map((a) => [...figur].map((z) => (z === '.' ? '.' : AK[a][Number(z)])).join(' ')).join(' | ');
const lied = (bpm: number, akkorde: string, figur: string, melodie: string, o: { swing?: number; stimme?: Track['voice']; bass?: string; schlag?: string; hut?: string; soft?: number; zweite?: string } = {}): Song => ({ bpm, swing: o.swing, tracks: [
  { voice: 'triangle', notes: zupf(akkorde, figur), steps: 2, gain: 0.13, length: 1.3, soft: 1800, echo: 0.12 },
  { voice: 'sine', notes: zupf(akkorde, o.bass ?? '0' + '.'.repeat(figur.length - 1)), steps: 2, gain: 0.2, length: 2.6 },
  { voice: o.stimme ?? 'triangle', notes: melodie, steps: 2, gain: 0.17, length: 0.92, soft: o.soft ?? 2600, echo: 0.3, attack: 0.02 },
  ...(o.zweite ? [{ voice: 'sine' as const, notes: o.zweite, steps: 2, gain: 0.08, length: 0.95, echo: 0.4, attack: 0.06 }] : []),
  ...(o.schlag ? [{ voice: 'kick' as const, notes: o.schlag, steps: 2, gain: 0.16 }] : []), ...(o.hut ? [{ voice: 'hat' as const, notes: o.hut, steps: 2, gain: 0.035 }] : []),
] });
export const LIEDER = {
  /** Mathilde's tune, a slow waltz. */
  titel: lied(104, 'Am Am Dm Dm G G C E Am Am Dm Dm F E Am Am', '012321',
    'E4 - - A4 - B4 | C5 - - B4 - A4 | D5 - - C5 - A4 | F4 - - - - . | G4 - - B4 - D5 | F5 - - E5 - D5 | E5 - C5 G4 - - | B4 - - - - . | E5 - - C5 - A4 | E4 - - A4 - C5 | D5 - F5 A5 - F5 | D5 - - - - . | C5 - - A4 - F4 | E4 - G#4 B4 - D5 | C5 - B4 A4 - - | - - - - - .', { zweite: 'A3 - - - - - | - - - - - - | F3 - - - - - | - - - - - - | G3 - - - - - | B3 - - - - - | C4 - - - - - | G#3 - - - - - | A3 - - - - - | C4 - - - - - | A3 - - - - - | - - - - - - | A3 - - - - - | G#3 - - - - - | A3 - - - - - | - - - - - -' }),
  reise: lied(112, 'C G Am F C G F G C G Am F Dm G C C', '01232123',
    'E5 . G5 . E5 D5 C5 . | D5 . B4 . G4 - - . | C5 . E5 . C5 B4 A4 . | A4 G4 F4 G4 A4 - - . | G4 . C5 . E5 . G5 . | F5 E5 D5 . B4 - - . | A4 . C5 . F5 E5 D5 C5 | D5 - - - G4 . . . | E5 . G5 . E5 D5 C5 . | D5 . B4 . G4 A4 B4 . | C5 . E5 . A5 . G5 . | F5 E5 C5 D5 E5 - - . | F5 . D5 . A4 . D5 . | G5 F5 D5 B4 G4 . B4 . | C5 - - . E5 . D5 . | C5 - - - . . . .', { swing: 0.18, schlag: 'x . . . x . . .', hut: '. . x . . . x .' }),
  /** At the table: quiet, so one can think. */
  tisch: lied(88, 'F Am Bb C F Dm Gm C F Am Bb Fm C C7 F F', '01232123',
    'A4 - - . C5 - - . | E4 - - - - . . . | D5 - - . A#4 - - . | G4 - - - - . . . | A4 - C5 - F5 - - . | E5 - D5 - A4 - - . | A#4 - - . D5 - C5 . | G4 - - - - . . . | C5 - - . A4 - F4 . | E4 - G4 - C5 - - . | D5 - F5 - D5 - A#4 . | G#4 - - - F4 . . . | G4 - - . C5 - - . | E5 - D5 - C5 - A#4 . | A4 - - - - - - . | . . . . . . . .', { stimme: 'sine', soft: 2200 }),
  abend: lied(76, 'Am Em F C Dm Am Bb E Am Em F C Dm E Am Am', '01232321',
    'E5 - - - C5 - A4 . | B4 - - - G4 - - . | A4 - C5 - F5 - E5 . | E5 - - - - . . . | D5 - F5 - A5 - F5 . | E5 - - - C5 - - . | D5 - - - A#4 - F4 . | G#4 - B4 - E5 - - . | C5 - - - A4 - E4 . | G4 - - - B4 - - . | C5 - A4 - F4 - A4 . | G4 - - - - . . . | F4 - A4 - D5 - C5 . | B4 - G#4 - E4 - B4 . | A4 - - - - - - . | . . . . . . . .', { stimme: 'sine' }),
  markt: lied(168, 'G D Em Bm C G D D G D Em Bm C D G G', '0.2.2.',
    'D5 . B4 . G4 . | A4 . D5 . F#5 . | G5 . E5 . B4 . | D5 - - B4 . . | E5 . C5 . E5 . | D5 . B4 . G4 . | A4 . B4 . C5 . | D5 - - - . . | D5 . B4 . G4 . | F#5 . D5 . A4 . | G5 . B5 . G5 . | F#5 - - D5 . . | E5 . G5 . C5 . | F#5 . E5 . D5 . | G5 - - D5 . B4 | G4 - - . . .', { stimme: 'square', soft: 1500, schlag: 'x . . . . .', hut: '. . x . x .' }),
  salon: lied(116, 'Dm G7 C Am Dm G7 C C Gm C7 F Fm Dm G7 C C', '0.2.13.2',
    'F4 . A4 C5 . A4 . . | B4 . D5 F5 . D5 . . | E5 - . C5 . G4 . . | A4 . C5 . E5 - - . | D5 . . F5 . E5 D5 . | B4 . G4 . B4 D5 . . | C5 - - - . G4 A4 . | C5 . . . . . . . | A#4 . D5 F5 . D5 . . | E5 . C5 A#4 . G4 . . | A4 - . C5 . F5 . . | G#4 - . C5 . F5 - . | A4 . D5 . F5 . A5 . | G5 . F5 D5 . B4 . . | C5 - - . E5 . G5 . | C5 - - - . . . .', { swing: 0.32, hut: 'x . x x x . x x', schlag: 'x . . . x . . .' }),
} satisfies Record<string, Song>;
export type Lied = keyof typeof LIEDER;
