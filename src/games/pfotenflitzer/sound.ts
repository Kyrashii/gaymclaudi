import type { Audio, Sfx, Song, Track } from '@kit/audio';
import type { RacerId } from './sim/data';
import type { ThemeId } from './sim/track';

const N = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const note = (midi: number) => `${N[midi % 12]}${Math.floor(midi / 12) - 1}`;
const ROOT: Record<string, number> = { C: 0, Db: 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };
/** 'Am7' to its bass note and four voices that stay close to middle C. */
function chord(name: string) {
  const [, r, kind] = /^([A-G](?:b|#)?)(.*)$/.exec(name)!, steps = { '': [0, 4, 7, 12], m: [0, 3, 7, 12], '7': [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], '6': [0, 4, 7, 9], sus: [0, 5, 7, 12] }[kind]!, root = ROOT[r];
  return { bass: 36 + (root > 7 ? root - 12 : root), tones: steps.map((s) => { let n = 60 + root + s; while (n > 73) n -= 12; return n; }).sort((a, b) => a - b) };
}

interface Style { bass: string; comp: string; arp?: string; drums: [kick: string, snare: string, hat: string]; swing?: number; lead?: OscillatorType; leadSoft?: number; compVoice?: OscillatorType; arpUp?: number }
/**
 * Two halves of eight bars. Patterns are sixteenths: digits pick a chord voice, for the bass 1 root, 2 octave, 5 fifth.
 * The tune is written by hand in eighths.
 */
function song(bpm: number, chords: string, tune: string, o: Style): Song {
  const bars = chords.trim().split(/\s+/).filter((c) => c !== '|').map(chord), up = o.arpUp ?? 12;
  const each = (p: string, f: (d: number, b: ReturnType<typeof chord>) => string) => bars.map((b) => [...p].map((c) => (c === '.' || c === '-' ? c : f(+c, b))).join(' ')).join(' ');
  const drum = (p: string) => [...p].map((c) => (c === 'x' ? 'x' : '.')).join(' ');
  const tracks: Track[] = [
    { voice: 'triangle', notes: each(o.bass, (d, b) => note(b.bass + (d === 2 ? 12 : d === 5 ? 7 : d === 3 ? 4 : 0))), gain: 0.36, length: 0.8, soft: 900 },
    { voice: o.compVoice ?? 'triangle', notes: each(o.comp, (_d, b) => b.tones.slice(0, 3).map(note).join('+')), gain: 0.13, length: 0.55, soft: 1700, attack: 0.006 },
    { voice: o.lead ?? 'square', notes: tune, steps: 2, gain: o.lead === 'triangle' || o.lead === 'sine' ? 0.17 : 0.075, length: 0.86, soft: o.leadSoft ?? 2600, echo: 0.3, attack: 0.012 },
    { voice: 'kick', notes: drum(o.drums[0]), gain: 0.42 }, { voice: 'snare', notes: drum(o.drums[1]), gain: 0.14 }, { voice: 'hat', notes: drum(o.drums[2]), gain: 0.055 },
    { voice: 'hat', notes: drum('..x...x...x...xx'), gain: 0.07, layer: 'hot' },
    { voice: 'triangle', notes: each('3...2...3...1.2.', (d, b) => note(b.tones[d] + 12)), gain: 0.09, length: 0.4, soft: 4200, echo: 0.3, layer: 'hot' },
  ];
  if (o.arp) tracks.push({ voice: 'square', notes: each(o.arp, (d, b) => note(b.tones[d] + up)), gain: 0.03, length: 0.55, soft: 2600, echo: 0.35 });
  return { bpm, swing: o.swing, tracks };
}

type Music = 'wiese' | 'wald' | 'strand' | 'naschi' | 'schnee' | 'laternen' | 'sterne' | 'zimmer' | 'riff' | 'vulkan' | 'menu' | 'ende';
export const SONGS: Record<Music, Song> = {
  menu: song(104, 'F Dm7 Bb C F Am7 Gm7 C',
    'C5 - A4 C5 F5 - E5 - | D5 - A4 - F4 - A4 - | Bb4 - D5 F5 - D5 Bb4 - | C5 - - G4 - A4 Bb4 - | C5 - A4 C5 F5 - G5 - | A5 - G5 E5 - C5 - - | D5 - Bb4 D5 F5 - D5 - | E5 - C5 - - - . .'.replaceAll('Bb', 'A#'),
    { swing: 0.22, bass: '1.....5.2...5...', comp: '....1.....1.1...', arp: '0.1.2.3.2.1.2.1.', drums: ['x.......x.x.....', '....x.......x...', 'x.x.x.x.x.x.x.x.'], lead: 'triangle' }),
  wiese: song(148, 'G Em7 C D G Em7 Am7 D | C D Bm7 Em C D G G'.replace('Bm7', 'Bm'),
    'B4 D5 - G5 - F#5 D5 - | E5 - D5 B4 - G4 B4 - | C5 - E5 G5 - E5 C5 - | D5 - F#5 - A5 - F#5 - | G5 - D5 B4 - D5 G5 - | B5 - A5 G5 - E5 D5 - | C5 - E5 A5 - G5 E5 - | F#5 - E5 D5 - A4 - - | E5 - G5 - C6 - B5 A5 | F#5 - A5 - D6 - C6 A5 | B5 - F#5 - D5 - F#5 B5 | G5 - E5 - B4 - E5 G5 | E5 - G5 - C6 - B5 A5 | A5 - F#5 D5 - F#5 A5 - | G5 - B5 - D6 - B5 G5 | G5 - - - . . D5 -',
    { swing: 0.12, bass: '1...5...2...5...', comp: '..1...1...1...1.', arp: '0.2.1.3.0.2.1.3.', drums: ['x.....x.x.......', '....x.......x...', 'x.x.x.x.x.x.x.x.'] }),
  wald: song(132, 'Dm Dm Gm A7 Dm Bb Gm A7 | F C Gm Dm Bb F Gm A7',
    'D5 - - A4 D5 - F5 - | E5 - D5 - A4 - - - | G4 - A#4 D5 - G5 F5 - | E5 - C#5 - A4 - C#5 E5 | F5 - - D5 A5 - G5 F5 | D5 - A#4 - F5 - D5 - | G5 - F5 D5 - A#4 G4 - | A4 - C#5 E5 - G5 - - | A5 - F5 C5 - F5 A5 - | G5 - E5 C5 - E5 G5 - | A#5 - A5 G5 - D5 G5 - | F5 - - A5 - F5 D5 - | F5 - D5 A#4 - D5 F5 - | A5 - F5 C5 - A4 C5 - | D5 - G5 - A#5 - G5 - | A5 - - - G5 - E5 C#5',
    { swing: 0.26, bass: '1.....1.5...2...', comp: '....1.......1.1.', arp: '0..1..2..3..2.1.', drums: ['x.......x..x....', '....x.......x..x', 'x..xx..xx..xx..x'], lead: 'triangle', leadSoft: 3400 }),
  strand: song(140, 'C F G C Am F G G | F G Em Am F G C C',
    '. E5 G5 - E5 G5 - A5 | - G5 - F5 - A4 C5 - | . D5 F5 - D5 G5 - F5 | - E5 - D5 - C5 - - | . C5 E5 - A5 - G5 E5 | - F5 - C5 - A4 C5 - | . B4 D5 - G5 - F5 D5 | - G5 - - - - . . | A5 - A5 G5 - F5 - A5 | B5 - B5 A5 - G5 - B5 | G5 - E5 - B4 E5 - G5 | A5 - - E5 - C5 - - | F5 - A5 - C6 - A5 F5 | G5 - B5 - D6 - B5 G5 | C6 - G5 E5 - G5 C6 - | C6 - - - . . . .',
    { bass: '1..1..5.2..5..1.', comp: '..1..1....1..1..', arp: '0..2..1.3..1..2.', drums: ['x...x...x...x...', '....x..x....x..x', '..x...x...x...x.'], swing: 0.06 }),
  naschi: song(156, 'Eb Cm Ab Bb Eb Gm Ab Bb | Ab Bb Gm Cm Fm Bb Eb Eb',
    'G5 A#5 G5 D#5 - G5 - - | C5 D#5 G5 - - D#5 C5 - | G#4 C5 D#5 - G#5 - G5 F5 | D5 F5 A#5 - - F5 D5 - | G5 A#5 G5 D#5 - G5 A#5 - | D6 - A#5 - G5 - D5 - | C6 - G#5 D#5 - C5 D#5 - | F5 - D5 - A#4 - - - | C6 - - G#5 C6 - D#6 - | D6 - - A#5 D6 - F6 - | A#5 - G5 - D5 G5 A#5 - | C6 - G5 D#5 - G5 C6 - | G#5 - F5 C5 - F5 G#5 - | A#5 - F5 D5 - F5 A#5 - | G5 - D#5 - A#4 - D#5 G5 | D#5 - - - . . . .',
    { swing: 0.18, bass: '1.1.2.1.1.1.2.5.', comp: '..1...1...1...1.', arp: '3.2.1.0.3.2.1.0.', drums: ['x...x...x...x...', '....x.......x...', '..x...x...x...x.'], arpUp: 12 }),
  schnee: song(138, 'D Bm G A D F#m G A | G A F#m Bm Em A D D'.replaceAll('m7', 'm'),
    'F#5 - A5 - D6 - A5 F#5 | D5 - F#5 - B5 - F#5 D5 | B4 - D5 G5 - F#5 D5 - | E5 - C#5 - A4 - C#5 E5 | F#5 - A5 - D6 - C#6 A5 | A5 - F#5 C#5 - F#5 A5 - | G5 - B5 - D6 - B5 G5 | A5 - - - E5 - - - | B5 - G5 - D5 - G5 B5 | C#6 - A5 - E5 - A5 C#6 | A5 - F#5 - C#5 F#5 - - | B5 - F#5 D5 - B4 D5 - | G5 - E5 - B4 - E5 G5 | A5 - G5 E5 - C#5 E5 - | D5 - F#5 A5 D6 - - - | D6 - - - . . . .',
    { bass: '1...5...1...5...', comp: '....1.......1...', arp: '0123012301230123', drums: ['x.......x.x.....', '....x.......x...', 'xxxxxxxxxxxxxxxx'], lead: 'sine', leadSoft: 5000 }),
  laternen: song(134, 'Am G F E Am C F E | F G C Am Dm Am E E',
    'E5 - D5 E5 - A4 C5 - | D5 - B4 - G4 - B4 D5 | C5 - A4 C5 - F5 E5 - | E5 - D5 B4 - G#4 B4 - | E5 - D5 E5 - A5 G5 - | G5 - E5 C5 - E5 G5 - | A5 - F5 C5 - F5 A5 - | G#5 - - E5 - B4 - - | A5 - G5 F5 - C5 F5 - | B5 - A5 G5 - D5 G5 - | G5 - E5 - C6 - G5 - | A5 - - E5 - C5 A4 - | D5 - F5 A5 - G5 F5 - | E5 - C5 A4 - C5 E5 - | G#5 - B5 - E5 - G#5 B5 | E5 - - - . . . .',
    { bass: '1.1...1.5.1...2.', comp: '..1.1.....1.1...', arp: '0.3.2.1.0.3.2.1.', drums: ['x..x....x..x....', '....x.......x.x.', 'x.xxx.xxx.xxx.xx'], lead: 'triangle', leadSoft: 3000 }),
  sterne: song(152, 'Fmaj7 G Em Am Fmaj7 G C C | Ab Bb C C Ab Bb C G'.replace('Em Am', 'Em7 Am7'),
    'A4 C5 E5 - A5 - G5 E5 | B4 D5 G5 - B5 - A5 G5 | G5 - E5 B4 - E5 G5 - | C6 - A5 E5 - C5 E5 - | A4 C5 E5 - A5 - C6 - | B5 - G5 D5 - G5 B5 - | C6 - - G5 - E5 G5 - | C5 - - - . . G5 - | G#5 - D#5 C5 - D#5 G#5 - | A#5 - F5 D5 - F5 A#5 - | C6 - G5 E5 - G5 C6 - | E6 - - D6 - C6 G5 - | G#5 - C6 D#6 - C6 G#5 - | A#5 - D6 F6 - D6 A#5 - | G6 - E6 C6 - G5 C6 - | B5 - - - G5 - B5 -',
    { bass: '1.2.1.2.1.2.1.2.', comp: '1.....1.....1...', arp: '0213021302130213', drums: ['x...x...x...x...', '....x.......x...', 'x.xxx.xxx.xxx.xx'], leadSoft: 3400 }),
  zimmer: song(146, 'C G Am Em F C Dm G | F G C Am Dm G C C',
    'G4 C5 E5 G5 - E5 C5 - | D5 - B4 D5 G5 - D5 - | C5 E5 A5 - G5 E5 C5 - | B4 - E5 - G5 - - - | A5 - A5 G5 F5 - C5 - | G5 - E5 C5 - E5 G5 - | F5 D5 A4 D5 F5 - A5 - | G5 - - F5 D5 - B4 - | C6 - A5 F5 - A5 C6 - | D6 - B5 G5 - B5 D6 - | E6 - C6 G5 - C6 E6 - | C6 - A5 E5 - A5 - - | F5 A5 D6 - C6 A5 F5 - | G5 B5 D6 - B5 G5 F5 - | E5 G5 C6 - G5 E5 C5 - | C5 - - - . . . .',
    { swing: 0.2, bass: '1...5...1...5...', comp: '..1...1...1...1.', arp: '3.1.2.1.3.1.2.1.', drums: ['x...x...x...x...', '....x..x....x.xx', 'x...x...x...x...'], lead: 'triangle', leadSoft: 4200, arpUp: 24 }),
  riff: song(128, 'A F#m D E A F#m D E | D E A F#m Bm E A A',
    'E5 - - C#5 - - A4 - | C#5 - - F#5 - - E5 - | F#5 - A5 - F#5 - D5 - | E5 - - B4 - - G#4 - | A4 - C#5 - E5 - A5 - | A5 - - F#5 - - C#5 - | D5 - F#5 - A5 - F#5 - | E5 - - - - - B4 - | A5 - - F#5 - D5 - - | B5 - - G#5 - E5 - - | C#6 - A5 - E5 - A5 - | A5 - F#5 - C#5 - F#5 - | B5 - - F#5 - D5 - B4 | G#5 - - E5 - B4 - G#4 | A4 - C#5 - E5 - C#5 - | A4 - - - - - . .',
    { bass: '1.....1.5.....2.', comp: '1.....1...1.....', arp: '0.1.2.3.2.1.2.3.', drums: ['x.....x...x.....', '........x.......', '..x...x...x...x.'], lead: 'sine', leadSoft: 5000, compVoice: 'sine' }),
  vulkan: song(150, 'Em Em C D Em G Am B | C D Em G Am C D B7',
    'E5 - B4 E5 - G5 F#5 E5 | B4 - - E5 - G4 B4 - | C5 - E5 G5 - E5 C5 - | D5 - F#5 A5 - F#5 D5 - | E5 - B4 E5 - G5 A5 G5 | B5 - G5 - D5 - G5 - | A5 - E5 C5 - E5 A5 - | B5 - F#5 D#5 - F#5 - - | G5 - E5 C5 - E5 G5 C6 | A5 - F#5 D5 - F#5 A5 D6 | B5 - - G5 - E5 B4 - | D6 - B5 G5 - B5 - - | C6 - A5 E5 - A5 C6 - | G5 - E5 - C5 - E5 G5 | A5 - F#5 - D5 - F#5 A5 | B5 - - - A5 - F#5 D#5',
    { bass: '1.1.2.1.1.1.5.2.', comp: '..1..1....1..1..', arp: '0.2.3.2.0.2.3.2.', drums: ['x..x..x.x..x..x.', '....x.......x..x', 'x.x.x.xxx.x.x.xx'], leadSoft: 3000 }),
  ende: song(112, 'C F C G Am F G C',
    'G4 C5 E5 G5 - E5 C5 - | A5 - G5 F5 - A4 C5 - | G5 - E5 C5 - G4 C5 - | D5 - B4 - G4 - - - | E5 - C5 A4 - C5 E5 - | F5 - A5 - C6 - A5 - | B5 - G5 D5 - F5 B4 - | C5 - - - . . . .',
    { swing: 0.2, bass: '1.....5.2...5...', comp: '....1.......1...', arp: '0.1.2.3.2.1.2.1.', drums: ['x.......x.......', '....x.......x...', 'x.x.x.x.x.x.x.x.'], lead: 'triangle' }),
};
const late = new Map<Song, Song>();
/** The same song in a hurry, for the last lap. */
export function hurry(s: Song): Song { let f = late.get(s); if (!f) late.set(s, (f = { ...s, bpm: Math.round(s.bpm * 1.13) })); return f; }
export const songOf = (theme: ThemeId): Song => SONGS[theme === 'hafen' ? 'strand' : theme];

const s = <T extends Record<string, Sfx>>(x: T) => x;
export const SFX = s({
  tap: { wave: 'triangle', from: 560, to: 760, time: 0.07, gain: 0.24 },
  back: { wave: 'triangle', from: 520, to: 340, time: 0.09, gain: 0.22 },
  nope: { wave: 'square', from: 180, to: 140, time: 0.13, gain: 0.09, soft: 900 },
  buy: { wave: 'triangle', from: 523, time: 0.45, gain: 0.25, arp: [0, 4, 7, 12, 16], echo: 0.5 },
  screech: { wave: 'noise', from: 2500, to: 2200, time: 0.12, gain: 0.05, attack: 0.03, gap: 0.09, vary: 1 },
  hop: { wave: 'sine', from: 300, to: 520, time: 0.09, gain: 0.16 },
  tier: { wave: 'triangle', from: 660, to: 990, time: 0.13, gain: 0.2, echo: 0.3 },
  turbo: { wave: 'sawtooth', from: 170, to: 620, time: 0.32, gain: 0.12, soft: 1700, echo: 0.2, and: { wave: 'noise', from: 500, to: 3200, time: 0.42, gain: 0.2, attack: 0.03 } },
  pad: { wave: 'triangle', from: 440, time: 0.24, gain: 0.18, arp: [0, 7, 12], and: { wave: 'noise', from: 700, to: 3500, time: 0.35, gain: 0.15 } },
  wind: { wave: 'noise', from: 900, to: 2600, time: 0.5, gain: 0.16, attack: 0.12 },
  jump: { wave: 'sine', from: 260, to: 880, time: 0.3, gain: 0.22, echo: 0.3 },
  trick: { wave: 'triangle', from: 784, time: 0.26, gain: 0.2, arp: [0, 4, 7, 12], echo: 0.4 },
  land: { wave: 'sine', from: 120, to: 46, time: 0.16, gain: 0.34, and: { wave: 'noise', from: 380, to: 130, time: 0.11, gain: 0.2 } },
  wall: { wave: 'sine', from: 190, to: 70, time: 0.13, gain: 0.3, gap: 0.12, and: { wave: 'noise', from: 900, to: 300, time: 0.08, gain: 0.2, gap: 0.12 } },
  knock: { wave: 'triangle', from: 330, to: 170, time: 0.09, gain: 0.2, gap: 0.12, vary: 2 },
  coin: { wave: 'square', from: 988, time: 0.16, gain: 0.055, arp: [0, 5], echo: 0.25, gap: 0.04 },
  box: { wave: 'triangle', from: 1046, to: 1568, time: 0.12, gain: 0.16, and: { wave: 'noise', from: 4200, to: 1800, time: 0.12, gain: 0.12 } },
  roll: { wave: 'triangle', from: 700, time: 0.05, gain: 0.1, gap: 0.05 },
  got: { wave: 'triangle', from: 784, time: 0.2, gain: 0.2, arp: [0, 5, 9], echo: 0.3 },
  keks: { wave: 'noise', from: 1700, to: 900, time: 0.1, gain: 0.26, and: { wave: 'sawtooth', from: 200, to: 760, time: 0.4, gain: 0.12, soft: 1900, echo: 0.3 } },
  throw: { wave: 'sine', from: 760, to: 320, time: 0.18, gain: 0.2 },
  buzz: { wave: 'sawtooth', from: 210, to: 260, time: 0.35, gain: 0.08, soft: 1200, vibrato: 0.09, gap: 0.3 },
  splat: { wave: 'sine', from: 240, to: 90, time: 0.14, gain: 0.24, and: { wave: 'noise', from: 600, to: 220, time: 0.1, gain: 0.15 } },
  bubble: { wave: 'sine', from: 280, to: 900, time: 0.26, gain: 0.2, echo: 0.4 },
  pop: { wave: 'sine', from: 900, to: 300, time: 0.08, gain: 0.26, and: { wave: 'noise', from: 3400, to: 1200, time: 0.07, gain: 0.16 } },
  horn: { wave: 'sawtooth', from: 330, to: 262, time: 0.55, gain: 0.2, soft: 1500, vibrato: 0.03, echo: 0.4, and: { wave: 'square', from: 415, to: 330, time: 0.55, gain: 0.09, soft: 1700 } },
  star: { wave: 'square', from: 659, time: 0.7, gain: 0.08, arp: [0, 4, 7, 12, 7, 12, 16, 19], echo: 0.5 },
  thunder: { wave: 'noise', from: 240, to: 60, time: 0.8, gain: 0.5, echo: 0.4, and: { wave: 'sawtooth', from: 900, to: 120, time: 0.22, gain: 0.1, soft: 2200 } },
  rocket: { wave: 'noise', from: 260, to: 1900, time: 1.1, gain: 0.32, attack: 0.1, and: { wave: 'sawtooth', from: 90, to: 330, time: 1, gain: 0.12, soft: 900 } },
  ouch: { wave: 'triangle', from: 620, to: 190, time: 0.4, gain: 0.26, vibrato: 0.12, and: { wave: 'noise', from: 700, to: 200, time: 0.15, gain: 0.2 } },
  hitThem: { wave: 'triangle', from: 698, time: 0.2, gain: 0.18, arp: [0, 7], echo: 0.3 },
  fall: { wave: 'sine', from: 820, to: 130, time: 0.8, gain: 0.22 },
  rescued: { wave: 'triangle', from: 440, time: 0.35, gain: 0.18, arp: [0, 3, 7, 12], echo: 0.4 },
  count: { wave: 'triangle', from: 440, time: 0.28, gain: 0.32, echo: 0.2 },
  go: { wave: 'triangle', from: 880, time: 0.6, gain: 0.36, echo: 0.4, and: { wave: 'square', from: 440, time: 0.4, gain: 0.06 } },
  lap: { wave: 'triangle', from: 659, time: 0.4, gain: 0.24, arp: [0, 5, 9, 12], echo: 0.4 },
  last: { wave: 'square', from: 587, time: 0.7, gain: 0.1, arp: [0, 0, 5, 0, 5, 9, 12], echo: 0.3, soft: 3000 },
  up: { wave: 'triangle', from: 660, to: 880, time: 0.09, gain: 0.13, gap: 0.2 },
  down: { wave: 'triangle', from: 500, to: 370, time: 0.1, gain: 0.12, gap: 0.2 },
  won: { wave: 'triangle', from: 523, time: 1.3, gain: 0.3, arp: [0, 4, 7, 12, 7, 12, 16, 24], echo: 0.6 },
  done: { wave: 'triangle', from: 440, time: 0.8, gain: 0.26, arp: [0, 5, 9, 12, 9], echo: 0.5 },
  sigh: { wave: 'triangle', from: 440, time: 0.8, gain: 0.22, arp: [0, -2, -4, -7], echo: 0.5 },
  miau: { wave: 'sawtooth', from: 610, to: 360, time: 0.42, gain: 0.11, soft: 1500, attack: 0.05, vibrato: 0.02, vary: 1, gap: 0.5 },
  piep: { wave: 'sine', from: 1700, to: 2500, time: 0.1, gain: 0.16, arp: [0, 4], vary: 2, gap: 0.5 },
  brumm: { wave: 'sawtooth', from: 150, to: 96, time: 0.5, gain: 0.2, soft: 700, vibrato: 0.05, vary: 1, gap: 0.5 },
  wuff: { wave: 'sawtooth', from: 430, to: 170, time: 0.14, gain: 0.18, soft: 1300, vary: 2, gap: 0.5, and: { wave: 'noise', from: 900, to: 350, time: 0.09, gain: 0.14 } },
  blubb: { wave: 'sine', from: 240, to: 760, time: 0.18, gain: 0.22, vary: 2, gap: 0.5, echo: 0.3 },
  noet: { wave: 'square', from: 290, to: 335, time: 0.3, gain: 0.075, soft: 1100, vary: 1, gap: 0.5 },
  chrr: { wave: 'sawtooth', from: 330, to: 540, time: 0.3, gain: 0.09, soft: 1700, vibrato: 0.2, vary: 2, gap: 0.5 },
  maeh: { wave: 'sawtooth', from: 370, to: 320, time: 0.55, gain: 0.11, soft: 1500, vibrato: 0.08, attack: 0.04, vary: 1, gap: 0.5 },
  quak: { wave: 'sawtooth', from: 175, to: 265, time: 0.26, gain: 0.17, soft: 1250, vibrato: 0.16, vary: 1, gap: 0.5 },
  fiep: { wave: 'triangle', from: 1250, to: 1750, time: 0.09, gain: 0.17, arp: [0, 3, 0], vary: 2, gap: 0.5 },
  schnauf: { wave: 'noise', from: 1500, to: 2600, time: 0.13, gain: 0.2, vary: 2, gap: 0.5, and: { wave: 'triangle', from: 520, to: 700, time: 0.16, gain: 0.12 } },
  hicks: { wave: 'sine', from: 420, to: 1150, time: 0.1, gain: 0.24, vary: 2, gap: 0.5, and: { wave: 'noise', from: 500, to: 1500, time: 0.4, gain: 0.16, attack: 0.08 } },
  gate: { wave: 'triangle', from: 880, time: 0.22, gain: 0.2, arp: [0, 7], echo: 0.35 },
  miss: { wave: 'square', from: 240, to: 165, time: 0.22, gain: 0.08, soft: 1000 },
  bank: { wave: 'triangle', from: 698, time: 0.34, gain: 0.2, arp: [0, 4, 7, 11], echo: 0.4 },
  sternchen: { wave: 'triangle', from: 1046, time: 0.4, gain: 0.24, arp: [0, 7, 12], echo: 0.5 },
  crowd: { wave: 'noise', from: 900, to: 1700, time: 1.5, gain: 0.2, attack: 0.25, soft: 2600, gap: 1, and: { wave: 'triangle', from: 740, to: 990, time: 0.9, gain: 0.07, arp: [0, 4, 2, 7, 4, 9], vibrato: 0.05, echo: 0.4 } },
  float: { wave: 'sine', from: 330, to: 990, time: 0.9, gain: 0.18, vibrato: 0.04, echo: 0.4 },
  task: { wave: 'triangle', from: 587, time: 0.6, gain: 0.24, arp: [0, 7, 12, 19], echo: 0.6 },
});
/** A toy motor: a soft growl that putters slowly at rest and purrs at speed. */
export class Engine {
  private parts: { a: OscillatorNode; b: OscillatorNode; beat: OscillatorNode; tone: BiquadFilterNode; out: GainNode } | null = null;
  constructor(private audio: Audio) {}
  /** `speed` 0..1.6, `push` while a turbo burns; `on` false fades it out. */
  run(speed: number, push: number, on: boolean) {
    if (!this.parts) { if (!on) return; this.build(); }
    const p = this.parts; if (!p) return;
    const t = p.out.context.currentTime, hz = 46 + speed * 62 + push * 16;
    p.a.frequency.setTargetAtTime(hz, t, 0.07); p.b.frequency.setTargetAtTime(hz * 2.01, t, 0.07); p.beat.frequency.setTargetAtTime(9 + speed * 15, t, 0.1);
    p.tone.frequency.setTargetAtTime(260 + speed * 420 + push * 500, t, 0.08); p.out.gain.setTargetAtTime(on ? 0.05 + speed * 0.02 : 0, t, 0.08);
  }
  private build() {
    const o = this.audio.open(); if (!o) return;
    const c = o.context, a = c.createOscillator(), b = c.createOscillator(), beat = c.createOscillator(), depth = c.createGain(), putt = c.createGain(), soft = c.createGain(), tone = c.createBiquadFilter(), out = c.createGain();
    a.type = 'sawtooth'; b.type = 'triangle'; beat.type = 'sine'; tone.type = 'lowpass'; tone.Q.value = 1.5; depth.gain.value = 0.42; putt.gain.value = 0.58; soft.gain.value = 0.7; out.gain.value = 0;
    a.connect(tone); b.connect(soft); soft.connect(tone); tone.connect(putt); beat.connect(depth); depth.connect(putt.gain); putt.connect(out); out.connect(o.effects);
    a.start(); b.start(); beat.start(); this.parts = { a, b, beat, tone, out };
  }
  destroy() { if (this.parts) { this.parts.a.stop(); this.parts.b.stop(); this.parts.beat.stop(); this.parts.out.disconnect(); this.parts = null; } }
}

/** A loop of soft noise for the rain. */
export class Rain {
  private parts: { src: AudioBufferSourceNode; out: GainNode } | null = null;
  constructor(private audio: Audio) {}
  run(on: boolean) {
    if (!this.parts) {
      const o = on ? this.audio.open() : null; if (!o) return;
      const c = o.context, n = c.sampleRate * 2, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0), src = c.createBufferSource(), low = c.createBiquadFilter(), high = c.createBiquadFilter(), out = c.createGain();
      // Hiss with single drops in it; the ends match well enough for noise.
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.0016 ? 1 : 0.3);
      src.buffer = buf; src.loop = true; low.type = 'lowpass'; low.frequency.value = 3800; high.type = 'highpass'; high.frequency.value = 700; out.gain.value = 0;
      src.connect(low); low.connect(high); high.connect(out); out.connect(o.effects); src.start(); this.parts = { src, out };
    }
    this.parts.out.gain.setTargetAtTime(on ? 0.1 : 0, this.parts.out.context.currentTime, 0.4);
  }
  destroy() { if (this.parts) { this.parts.src.stop(); this.parts.out.disconnect(); this.parts = null; } }
}

export type Sound = keyof typeof SFX;
export const VOICES: Record<RacerId, Sound> = { kruemel: 'miau', pips: 'piep', bruno: 'brumm', mochi: 'wuff', lotte: 'blubb', frack: 'noet', wanda: 'chrr', woelkchen: 'maeh', quak: 'quak', hops: 'fiep', stups: 'schnauf', fauch: 'hicks' };
export const play = (audio: Audio, name: Sound, pitch = 0) => audio.sfx(SFX[name], pitch);
