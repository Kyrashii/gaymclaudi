import type { Audio, Sfx, Song, Track } from '@kit/audio';
import type { Tier } from './sim/typen';

/** Chords as a bass note and four tones from low to high, with the soft sevenths of a smoky little jazz bar. */
const CH: Record<string, [string, string[]]> = {
  Am7: ['A1', ['G3', 'C4', 'E4', 'A4']], Dm7: ['D2', ['F3', 'A3', 'C4', 'E4']], G7: ['G1', ['F3', 'B3', 'D4', 'E4']], Cmaj: ['C2', ['E3', 'G3', 'B3', 'D4']], Fmaj: ['F1', ['E3', 'A3', 'C4', 'G4']], E7: ['E2', ['G#3', 'D4', 'E4', 'G4']], Bm: ['B1', ['F3', 'A3', 'D4', 'E4']],
  Gm7: ['G1', ['F3', 'Bb3', 'D4', 'G4']], C7: ['C2', ['E3', 'Bb3', 'D4', 'G4']], Bbmaj: ['Bb1', ['F3', 'A3', 'D4', 'F4']], A7: ['A1', ['G3', 'C#4', 'E4', 'Bb4']], Em7: ['E2', ['G3', 'B3', 'D4', 'G4']], D7: ['D2', ['F#3', 'C4', 'E4', 'A4']], Cm7: ['C2', ['Eb3', 'G3', 'Bb3', 'D4']], Abmaj: ['Ab1', ['Eb3', 'G3', 'C4', 'Eb4']], Eb: ['Eb2', ['G3', 'Bb3', 'D4', 'G4']], Fm7: ['F1', ['Eb3', 'Ab3', 'C4', 'G4']], Gmaj: ['G1', ['F#3', 'B3', 'D4', 'A4']], Amaj: ['A1', ['G#3', 'C#4', 'E4', 'B4']],
};
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], FLAT: Record<string, string> = { Bb: 'A#', Eb: 'D#', Ab: 'G#' };
const schritt = (n: string, d: number) => { const m = /^([A-G][b#]?)(\d)$/.exec(n)!, i = NAMES.indexOf(FLAT[m[1]] ?? m[1]) + d + Number(m[2]) * 12; return NAMES[((i % 12) + 12) % 12] + Math.floor(i / 12); };
const drum = (p: string) => p.split('').join(' ');
interface Band { swing?: number; bass: string; comp: string; lead?: OscillatorType; leadGain?: number; kick?: string; snare?: string; hat?: string; counter?: string }
/** The bass walks: 1 root, 2 octave, 3 third-ish, 5 fifth, < a half step below the next root. In `comp`, x is the whole chord and digits are single tones. */
function band(bpm: number, chords: string, tune: string, o: Band): Song {
  const bars = chords.split(' ').map((c) => CH[c]), n = bars.length;
  const bass = bars.map((b, i) => o.bass.split('').map((c) => (c === '1' ? schritt(b[0], 12) : c === '2' ? schritt(b[0], 24) : c === '5' ? schritt(b[0], 19) : c === '3' ? schritt(b[1][0], b[1][0].endsWith('3') ? -12 : 0) : c === '<' ? schritt(bars[(i + 1) % n][0], 11) : c)).join(' ')).join(' ');
  const griff = (p: string) => bars.map((b) => p.split('').map((c) => (c === 'x' ? b[1].join('+') : /\d/.test(c) ? b[1][Number(c)] : c)).join(' ')).join(' ');
  const tracks: Track[] = [
    { voice: 'triangle', notes: bass, gain: 0.3, length: 0.72, soft: 560 },
    { voice: 'triangle', notes: griff(o.comp), gain: 0.05, length: 0.5, soft: 1700, echo: 0.3 },
    { voice: o.lead ?? 'triangle', notes: tune, steps: 2, gain: o.leadGain ?? 0.14, length: 0.88, soft: 2300, echo: 0.4, attack: 0.02 },
  ];
  if (o.counter) tracks.push({ voice: 'square', notes: griff(o.counter), gain: 0.03, length: 0.4, soft: 2200, echo: 0.4, layer: 'eng' });
  if (o.kick) tracks.push({ voice: 'kick', notes: drum(o.kick), gain: 0.22 }, { voice: 'snare', notes: drum(o.snare!), gain: 0.05 }, { voice: 'hat', notes: drum(o.hat!), gain: 0.035 });
  return { bpm, swing: o.swing ?? 0.34, tracks };
}
const BESEN = { kick: 'x.......x.......', snare: '....x.......x...', hat: 'x...x..xx...x..x' };
export const SONGS = {
  // The agency: rain on the window, tea on the stove.
  buero: band(92, 'Fmaj Em7 Dm7 Cmaj Fmaj Em7 Dm7 G7 Am7 D7 Dm7 G7 Cmaj Am7 Dm7 G7',
    'A4 - C5 E5 - - D5 C5 | B4 - - G4 - - . . | F4 - A4 C5 - - B4 A4 | G4 - - - - - . . | A4 - C5 E5 - - G5 E5 | D5 - - B4 - - G4 - | A4 - F4 A4 C5 - B4 A4 | B4 - - - D5 - . . | E5 - - C5 - A4 - . | F#4 - A4 - D5 - - . | C5 - - A4 - F4 - . | D5 - B4 - G4 - - . | E5 - D5 B4 - - G4 - | C5 - B4 A4 - - E4 - | F4 - A4 - C5 - D5 - | B4 - - - - - . .',
    { bass: '1.....5...1...<.', comp: '....x.......x...', ...BESEN }),
  // Looking for clues on tiptoe.
  spuren: band(108, 'Am7 Am7 Dm7 Am7 Fmaj E7 Am7 E7',
    'A4 . C5 . E5 - . D5 | C5 . A4 . . . . . | F5 . E5 . D5 - . C5 | A4 . . . E4 . . . | A4 . C5 . F5 - . E5 | D5 . B4 . G#4 - . . | A4 . B4 . C5 . E5 . | D5 - B4 - . . . .',
    { bass: '1...3...5...<...', comp: '......x.......x.', counter: '3..2..1.3..2..1.', kick: 'x.......x.....x.', snare: '....x.......x..x', hat: 'x..xx..xx..xx..x' }),
  // Night, theatre, trains.
  nacht: band(84, 'Cm7 Fm7 Abmaj G7 Cm7 Eb Fm7 G7',
    'G4 - - C5 - - Eb5 - | C5 - - Ab4 - - . . | G4 - C5 - Eb5 - D5 C5 | B4 - - - D5 - . . | Eb5 - - D5 - C5 G4 - | Bb4 - - G4 - - . . | Ab4 - C5 - F5 - Eb5 D5 | B4 - - G4 - - . .',
    { bass: '1.....2...5...<.', comp: '....x.....x.....', lead: 'sine', leadGain: 0.17, counter: '3...2...1...2...', ...BESEN }),
  // Sea air, garden, fresh bread.
  draussen: band(116, 'Cmaj Am7 Dm7 G7 Em7 Am7 Fmaj G7',
    'G4 - C5 - E5 - D5 C5 | A4 - C5 - E5 - - . | F5 - E5 D5 - A4 - . | B4 - D5 - G5 - - . | G5 - F#5 G5 B4 - D5 - | C5 - E5 - A4 - - . | A4 C5 - A4 C5 - F5 E5 | D5 - B4 - G4 - . .',
    { swing: 0.26, bass: '1...5...2...<...', comp: '..x...x...x...x.', counter: '0.1.2.3.2.1.0.1.', kick: 'x.......x.......', snare: '....x.......x...', hat: 'x.xxx.xxx.xxx.xx' }),
  // Somebody is not telling the truth.
  verdacht: band(122, 'Am7 Dm7 E7 Am7 Fmaj Bm E7 E7',
    'E5 - . E5 - D5 C5 - | F5 - . D5 - . A4 - | G#4 - B4 - D5 - E5 - | C5 - - A4 - . . . | A5 - . G5 - F5 E5 - | D5 - . F5 - . B4 - | E5 - D5 - B4 - G#4 - | B4 - - - . . . .',
    { bass: '1.1.3.3.5.5.<.<.', comp: '..x..x....x..x..', lead: 'square', leadGain: 0.05, counter: '3.3.2.2.1.1.2.2.', kick: 'x...x...x...x...', snare: '....x..x....x..x', hat: 'x.xxx.xxx.xxx.xx' }),
  // How it really was: a small waltz of memory.
  erinnerung: band(76, 'Fmaj G7 Em7 Am7 Dm7 G7 Cmaj Cmaj',
    'A4 - C5 - E5 - C5 - | D5 - B4 - G4 - - - | G4 - B4 - D5 - B4 - | C5 - A4 - E4 - - - | F4 - A4 - C5 - D5 - | B4 - D5 - F5 - - - | E5 - D5 - B4 - G4 - | C5 - - - - - . .',
    { swing: 0, bass: '1.......5.......', comp: '0.1.2.3.2.1.2.1.', lead: 'sine', leadGain: 0.18 }),
  // Snow on every roof, sleigh bells far away.
  winter: band(96, 'Cmaj Em7 Fmaj Cmaj Am7 Dm7 Gmaj G7',
    'E5 - - G5 - - C5 - | B4 - D5 - G4 - - . | A4 - C5 - E5 - - F5 | E5 - - C5 - - . . | C5 - E5 - A5 - G5 - | F5 - - D5 - A4 - . | B4 - D5 - F#5 - E5 D5 | D5 - B4 - G4 - . .',
    { swing: 0.2, bass: '1.......5.....<.', comp: '....x.......x...', lead: 'sine', leadGain: 0.17, counter: '3.2.3.1.3.2.3.1.', kick: 'x...............', snare: '................', hat: 'x.x.x.x.x.x.x.xx' }),
  // Good night, Herr Dachs.
  schlaf: band(60, 'Fmaj Cmaj Dm7 Am7 Bbmaj Fmaj Gm7 C7',
    'A4 - - C5 - - F5 - | E5 - - C5 - - - . | D5 - - F5 - - A4 - | C5 - - - - - . . | D5 - - F5 - - D5 - | C5 - - A4 - - - . | Bb4 - - D5 - - G4 - | G4 - - - - - . .',
    { swing: 0, bass: '1...............', comp: '0..1..2..3..2.1.', lead: 'sine', leadGain: 0.16 }),
  // Lanterns over the market square.
  fest: band(112, 'Cmaj G7 Am7 Em7 Fmaj Cmaj Dm7 G7',
    'E5 - G5 - E5 - C5 - | D5 - G5 - D5 - B4 - | C5 - E5 - A5 - G5 E5 | G5 - - E5 B4 - - . | A4 - C5 - F5 - E5 D5 | E5 - C5 - G4 - - . | F4 - A4 - D5 - C5 A4 | B4 - D5 - G5 - - .',
    { swing: 0.24, bass: '1...5...1...<...', comp: '..x...x...x...x.', counter: '3.2.1.2.3.2.1.2.', kick: 'x...x...x...x...', snare: '..x...x...x...x.', hat: 'x.xxx.xxx.xxx.xx' }),
} satisfies Record<string, Song>;
export type Lied = keyof typeof SONGS;

export const SFX = {
  tap: { wave: 'triangle', from: 520, to: 680, time: 0.06, gain: 0.17 }, zurueck: { wave: 'triangle', from: 500, to: 340, time: 0.08, gain: 0.16 }, papier: { wave: 'noise', from: 2200, to: 3800, time: 0.12, gain: 0.1, vary: 1 }, nein: { wave: 'triangle', from: 330, time: 0.3, gain: 0.16, arp: [0, -1, -5], and: { wave: 'noise', from: 500, to: 200, time: 0.12, gain: 0.12 } },
  fund: { wave: 'triangle', from: 587, time: 0.36, gain: 0.18, arp: [0, 4, 7, 11], echo: 0.45 }, geheim: { wave: 'triangle', from: 698, time: 0.5, gain: 0.18, arp: [0, 5, 9, 12, 17], echo: 0.6 }, dreh: { wave: 'noise', from: 1400, to: 1800, time: 0.03, gain: 0.05, gap: 0.03, vary: 2 }, notiz: { wave: 'noise', from: 3000, to: 4200, time: 0.09, gain: 0.07, gap: 0.05, and: { wave: 'triangle', from: 880, time: 0.12, gain: 0.08, arp: [0, 5] } },
  moment: { wave: 'triangle', from: 392, time: 0.5, gain: 0.24, arp: [0, 0, 7, 12], echo: 0.5, and: { wave: 'noise', from: 400, to: 2600, time: 0.4, gain: 0.16, attack: 0.2 } }, kranich: { wave: 'sine', from: 784, time: 0.9, gain: 0.18, arp: [0, 2, 7, 9, 14, 19], echo: 0.7 }, keks: { wave: 'noise', from: 2400, to: 700, time: 0.09, gain: 0.2, and: { wave: 'noise', from: 1800, to: 600, time: 0.16, gain: 0.14, attack: 0.07 } },
  stempel: { wave: 'noise', from: 700, to: 140, time: 0.16, gain: 0.36, and: { wave: 'sine', from: 150, to: 55, time: 0.2, gain: 0.4 } }, geloest: { wave: 'triangle', from: 523, time: 1.4, gain: 0.24, arp: [0, 4, 7, 12, 11, 12, 16, 19, 24], echo: 0.6 }, stern: { wave: 'triangle', from: 784, time: 0.3, gain: 0.18, arp: [0, 4, 7, 12], echo: 0.4 }, setz: { wave: 'triangle', from: 300, to: 380, time: 0.07, gain: 0.2, and: { wave: 'noise', from: 1200, to: 500, time: 0.05, gain: 0.1 } },
  schnarch: { wave: 'sawtooth', from: 88, to: 62, time: 0.9, gain: 0.12, soft: 420, attack: 0.3, vibrato: 0.05 }, happs: { wave: 'noise', from: 2600, to: 500, time: 0.12, gain: 0.3, and: { wave: 'triangle', from: 240, to: 420, time: 0.12, gain: 0.18 } }, wind: { wave: 'noise', from: 300, to: 1300, time: 1.6, gain: 0.2, attack: 0.6 }, arie: { wave: 'sawtooth', from: 98, time: 2, gain: 0.13, soft: 700, arp: [0, 5, 7, 12, 10, 7], vibrato: 0.04, echo: 0.3 }, geist: { wave: 'sine', from: 330, to: 440, time: 2, gain: 0.18, attack: 0.5, vibrato: 0.08, echo: 0.9 },
  platsch: { wave: 'noise', from: 2400, to: 260, time: 0.35, gain: 0.32, and: { wave: 'sine', from: 420, to: 110, time: 0.2, gain: 0.2 } }, rumms: { wave: 'noise', from: 800, to: 90, time: 0.5, gain: 0.45, and: { wave: 'sine', from: 120, to: 36, time: 0.5, gain: 0.5 } }, glitzer: { wave: 'sine', from: 1319, time: 0.6, gain: 0.12, arp: [0, 4, 7, 12, 16], echo: 0.7 }, voegel: { wave: 'sine', from: 2100, to: 2700, time: 0.7, gain: 0.07, arp: [0, 3, 0, 5, 2, 0], vary: 2, echo: 0.6 }, wusch: { wave: 'noise', from: 3000, to: 300, time: 0.45, gain: 0.24, attack: 0.1 },
  tut: { wave: 'sawtooth', from: 98, time: 1.3, gain: 0.16, soft: 500, attack: 0.08, echo: 0.5 }, pfeif: { wave: 'sine', from: 1568, time: 0.9, gain: 0.16, arp: [0, 4, 7, 12, 12, 12], vibrato: 0.03, echo: 0.3 }, dreh2: { wave: 'square', from: 180, time: 0.4, gain: 0.05, arp: [0, 2, 0, 2, 0, 2], soft: 1400 }, spieldose: { wave: 'sine', from: 1047, time: 2.4, gain: 0.14, arp: [0, 4, 7, 12, 11, 7, 4, 7, 5, 2, 4, 0], echo: 0.8 }, falt: { wave: 'noise', from: 2600, to: 4400, time: 0.3, gain: 0.12, arp: [0, 3, 6] },
  schalter: { wave: 'square', from: 700, to: 320, time: 0.05, gain: 0.12, and: { wave: 'triangle', from: 880, time: 0.4, gain: 0.12, attack: 0.05, arp: [0, 7] } }, wisch: { wave: 'noise', from: 900, to: 1700, time: 0.09, gain: 0.06, gap: 0.07, vary: 3 },
  schritt: { wave: 'noise', from: 520, to: 300, time: 0.05, gain: 0.05, gap: 0.12, vary: 2 },
} satisfies Record<string, Sfx>;
export type Klang = keyof typeof SFX;

/** Everybody mumbles in a voice of their own. */
const STIMME: Record<Tier, [OscillatorType, number]> = { daune: ['triangle', 720], dachs: ['triangle', 190], pauline: ['triangle', 520], fridolin: ['square', 300], estella: ['sawtooth', 640], pips: ['sine', 1050], kasimir: ['sawtooth', 330], ottilie: ['sine', 430], wendelin: ['triangle', 140], finja: ['square', 560], hanno: ['triangle', 400], schorsch: ['sawtooth', 110], rocco: ['square', 240], olga: ['triangle', 600], schneemann: ['sine', 260] };
export const murmel = (audio: Audio, wer: Tier) => { const [wave, from] = STIMME[wer]; audio.sfx({ wave, from, to: from * 1.12, time: 0.055, gain: wave === 'square' ? 0.035 : wave === 'sawtooth' ? 0.045 : 0.11, soft: 2200, vary: 3, gap: 0.06 }); };
