import type { Audio, Sfx, Song, Track } from '@kit/audio';

const CH: Record<string, [string, string[]]> = {
  C: ['C2', ['G3', 'C4', 'E4', 'G4']], Am: ['A1', ['A3', 'C4', 'E4', 'A4']], F: ['F2', ['A3', 'C4', 'F4', 'A4']], G: ['G1', ['G3', 'B3', 'D4', 'G4']], Dm: ['D2', ['A3', 'D4', 'F4', 'A4']], Em: ['E2', ['G3', 'B3', 'E4', 'G4']], D: ['D2', ['F#3', 'A3', 'D4', 'F#4']], Bm: ['B1', ['F#3', 'B3', 'D4', 'F#4']],
  A: ['A1', ['A3', 'C#4', 'E4', 'A4']], Bb: ['Bb1', ['F3', 'Bb3', 'D4', 'F4']], Gm: ['G1', ['G3', 'Bb3', 'D4', 'G4']], E: ['E2', ['G#3', 'B3', 'E4', 'G#4']], Eb: ['Eb2', ['G3', 'Bb3', 'Eb4', 'G4']], Cm: ['C2', ['G3', 'C4', 'Eb4', 'G4']], Ab: ['Ab1', ['Ab3', 'C4', 'Eb4', 'Ab4']],
};
const up = (n: string) => n.replace(/\d$/, (d) => String(Number(d) + 1));
interface Band { swing?: number; bass: string; pluck: string; lead?: OscillatorType; bells?: string; /** Brushes on the snare, like a train over rail joints. */ takt?: string; kick?: string; hat?: string; pad?: boolean }
/** One bar is as long as the patterns; `1` and `2` in the bass are root and octave, digits in the pluck chord tones. */
function band(bpm: number, chords: string, tune: string, o: Band): Song {
  const bars = chords.split(' ').map((c) => CH[c]), n = o.bass.length, each = (p: string, f: (n: number, b: [string, string[]]) => string) => bars.map((b) => [...p].map((c) => (/\d/.test(c) ? f(Number(c), b) : c)).join(' ')).join(' ');
  const t: Track[] = [
    { voice: 'triangle', notes: each(o.bass, (q, b) => (q === 2 ? up(b[0]) : b[0])), gain: 0.26, length: 0.75, soft: 520 },
    { voice: 'triangle', notes: each(o.pluck, (q, b) => b[1][q]), gain: 0.075, length: 0.45, soft: 1900, echo: 0.3 },
    { voice: o.lead ?? 'triangle', notes: tune, steps: 2, gain: 0.12, length: 0.9, soft: 2500, echo: 0.35, attack: 0.018 },
  ];
  if (o.bells) t.push({ voice: 'sine', notes: each(o.bells, (q, b) => up(up(b[1][q]))), gain: 0.03, length: 0.35, echo: 0.6 });
  if (o.pad) t.push({ voice: 'sine', notes: bars.map((b) => [b[1].slice(0, 3).join('+'), ...Array(n - 1).fill('-')].join(' ')).join(' '), gain: 0.07, length: 1, attack: 0.5, soft: 900 });
  for (const [voice, p, gain] of [['snare', o.takt, 0.03], ['kick', o.kick, 0.2], ['hat', o.hat, 0.022]] as const) if (p) t.push({ voice, notes: [...p].join(' '), gain });
  return { bpm, swing: o.swing, tracks: t };
}
export const SONGS = {
  // Map and title: waking up, stretching, off we go.
  karte: band(104, 'F Bb F C F Bb C F Dm Gm C Am Bb F C F',
    'A4 - C5 - F5 - E5 C5 | D5 - F5 - D5 - . . | C5 - A4 - F4 - A4 C5 | G4 - - - . . C5 D5 | F5 - E5 C5 A4 - C5 - | D5 - F5 - Bb5 - A5 G5 | E5 - G5 - E5 - C5 - | F5 - - - . . . . | F5 - A5 - F5 - D5 - | G5 - F5 D5 Bb4 - . . | E5 - G5 - C6 - Bb5 G5 | A5 - - E5 C5 - . . | D5 - F5 - Bb5 - A5 F5 | C5 - F5 - A5 - F5 - | G5 - E5 - C5 - E5 - | F5 - - - . . . .',
    { swing: 0.18, bass: '1...2...1...2.1.', pluck: '..1.2.3...1.2.3.', takt: 'x.xxx.xxx.xxx.xx', kick: 'x.......x.......', bells: '..............3.' }),
  // Meadow and forest: a walk with the window open.
  wiese: band(92, 'C F C G Am F G C F C Dm G Em Am F G',
    'E5 - G5 - E5 D5 C5 - | A4 - C5 - F5 - . . | E5 - D5 C5 G4 - C5 - | D5 - - - . . . . | C5 - E5 - A5 - G5 E5 | F5 - A5 - F5 - C5 - | D5 - B4 - G4 - B4 D5 | C5 - - - . . . . | A5 - G5 F5 C5 - F5 - | G5 - E5 - C5 - . . | F5 - D5 - A4 - D5 F5 | G5 - - - D5 - . . | B4 - E5 - G5 - B5 - | A5 - E5 - C5 - . . | F5 - E5 D5 C5 - A4 - | B4 - D5 - G4 - . .',
    { swing: 0.22, bass: '1.....2...1.....', pluck: '..0.2...1...3.2.', takt: '..x...x...x...xx', bells: '......3.......2.' }),
  // Mountains and snow: a music box in three.
  berge: band(112, 'G D Em C G C D G Em Bm C G C G D G',
    'D5 - B4 G4 - - | A4 - D5 F#5 - - | G5 - F#5 E5 - B4 | C5 - - - - . | B4 - D5 G5 - F#5 | E5 - C5 G4 - C5 | D5 - A4 F#4 - A4 | G4 - - - - . | E5 - G5 B5 - G5 | F#5 - D5 B4 - - | E5 - G5 C5 - E5 | D5 - - B4 - - | C5 - E5 G5 - E5 | D5 - B4 G4 - B4 | A4 - C5 F#5 - E5 | G5 - - - - .',
    { lead: 'sine', bass: '1.....2.....', pluck: '..1.3...2.3.', bells: '3.....1.....', hat: '....x.......' }),
  // Harbour and desert: lazy, warm, a little sand in the shoes.
  meer: band(98, 'F Gm C F Bb F Gm C Dm Am Bb F Gm C F C',
    'C5 . A4 . C5 D5 - F5 | - D5 - Bb4 - . G4 - | E5 . C5 . E5 F5 - G5 | - F5 - - - . . . | D5 . F5 . Bb5 A5 - F5 | - C5 - A4 - . . . | Bb4 . D5 . G5 F5 - D5 | C5 - - E5 - . . . | F5 . D5 . A4 D5 - F5 | - E5 - C5 - . A4 - | D5 . F5 . D5 C5 - Bb4 | - A4 - C5 - . . . | G5 . F5 . D5 Bb4 - D5 | - E5 - G5 - . E5 - | F5 - C5 - A4 - F4 - | G4 - - - . . . .',
    { swing: 0.1, bass: '1..2..1.1..2..1.', pluck: '..1.2..3..1.2.3.', takt: 'x..x..x...x.x...', hat: '..x...x...x...x.' }),
  // Marsh and night: hushed, everybody is yawning.
  nacht: band(72, 'Dm Bb F C Gm Dm Bb A Dm Gm C F Bb Gm A Dm',
    'A4 - D5 - F5 - E5 D5 | D5 - - F4 Bb4 - . . | C5 - A4 - F5 - C5 - | E5 - - - G4 - . . | Bb4 - D5 - G5 - F5 D5 | A4 - - - F4 - . . | D5 - F5 - Bb5 - A5 F5 | E5 - - - C#5 - . . | D5 - F5 - A5 - F5 - | G5 - D5 - Bb4 - . . | E5 - G5 - C5 - E5 - | F5 - - C5 A4 - . . | D5 - Bb4 - F4 - Bb4 D5 | G4 - Bb4 - D5 - . . | C#5 - E5 - A4 - C#5 - | D5 - - - - - . .',
    { lead: 'sine', bass: '1.......2.......', pluck: '..1...2...3...2.', bells: '....3.....2...1.', pad: true, hat: '........x.......' }),
  // Cloud seven: a lullaby that has slept enough.
  wolke: band(84, 'F C Dm Bb F Am Bb C Dm Am Bb F Gm C F F',
    'C5 - F5 - A5 - G5 F5 | E5 - G5 - C5 - . . | D5 - F5 - A5 - F5 - | D5 - - Bb4 - . . . | C5 - A5 - F5 - C5 - | E5 - - C5 A4 - . . | D5 - F5 - Bb5 - A5 G5 | G5 - - - E5 - . . | F5 - A5 - D5 - F5 - | E5 - C5 - A4 - . . | Bb4 - D5 - F5 - D5 - | C5 - - - F5 - . . | G5 - Bb5 - A5 - G5 - | E5 - G5 - C5 - E5 - | F5 - - - . . . . | . . C5 - F5 - . .',
    { swing: 0.12, lead: 'sine', bass: '1.......2.......', pluck: '0.1.2.3.2.1.2.1.', bells: '3.....2.....1...', pad: true }),
  // Signal box: busy hands.
  werk: band(126, 'Am F C G Am F G E Am Dm G C F Dm E Am',
    'A4 . C5 . E5 . C5 A4 | F5 . E5 . C5 - . . | G4 . C5 . E5 . G5 E5 | D5 . B4 . G4 - . . | A4 . C5 . E5 . A5 G5 | F5 . A5 . F5 . C5 . | D5 . G5 . F5 . D5 B4 | E5 - G#4 - B4 - . . | C5 . E5 . A5 . E5 C5 | D5 . F5 . A5 - . . | G5 . F5 . D5 . B4 D5 | E5 - C5 - G4 - . . | A4 . C5 . F5 . A5 F5 | D5 . F5 . D5 . A4 . | B4 . E5 . G#5 . E5 B4 | A4 - - - . . . .',
    { swing: 0.08, bass: '1.2.1.2.1.2.1.2.', pluck: '0.1.2.1.0.1.3.1.', takt: 'x.xxx.xxx.xxx.xx', kick: 'x...x...x...x...', hat: '..x...x...x...x.' }),
} satisfies Record<string, Song>;
export type SongName = keyof typeof SONGS;

export const SFX = {
  tap: { wave: 'triangle', from: 540, to: 720, time: 0.07, gain: 0.17 }, zu: { wave: 'triangle', from: 520, to: 340, time: 0.09, gain: 0.15 }, nein: { wave: 'triangle', from: 200, to: 150, time: 0.13, gain: 0.17, soft: 900, gap: 0.2 },
  gleis: { wave: 'triangle', from: 392, to: 396, time: 0.13, gain: 0.16, echo: 0.15, gap: 0.015, and: { wave: 'noise', from: 2400, to: 900, time: 0.045, gain: 0.12, vary: 2, gap: 0.015 } },
  weg: { wave: 'noise', from: 900, to: 1900, time: 0.08, gain: 0.12, gap: 0.05 }, besen: { wave: 'noise', from: 700, to: 3000, time: 0.28, gain: 0.14, attack: 0.05 }, tipp: { wave: 'sine', from: 700, to: 700, time: 0.36, gain: 0.14, arp: [0, 5, 9], echo: 0.5 },
  tschu: { wave: 'noise', from: 620, to: 260, time: 0.11, gain: 0.09, vary: 1, gap: 0.05 }, steigt: { wave: 'sine', from: 420, to: 780, time: 0.15, gain: 0.18, echo: 0.2 }, daheim: { wave: 'triangle', from: 523, to: 523, time: 0.36, gain: 0.2, arp: [0, 4, 7, 12], echo: 0.4 },
  kuppel: { wave: 'square', from: 220, to: 130, time: 0.07, gain: 0.1, soft: 1500, and: { wave: 'noise', from: 1800, to: 500, time: 0.1, gain: 0.2 } }, wasser: { wave: 'sine', from: 300, to: 900, time: 0.3, gain: 0.14, vibrato: 0.15, and: { wave: 'noise', from: 900, to: 2600, time: 0.35, gain: 0.12, attack: 0.05 } },
  hebel: { wave: 'square', from: 300, to: 170, time: 0.08, gain: 0.09, soft: 1300, and: { wave: 'noise', from: 500, to: 1300, time: 0.2, gain: 0.12 } }, stempel: { wave: 'triangle', from: 880, to: 880, time: 0.26, gain: 0.15, arp: [0, 7, 12], echo: 0.4 }, plopp: { wave: 'noise', from: 500, to: 180, time: 0.09, gain: 0.34, and: { wave: 'sine', from: 170, to: 90, time: 0.1, gain: 0.3 } },
  pfiff: { wave: 'triangle', from: 740, to: 760, time: 0.5, gain: 0.13, vibrato: 0.012, attack: 0.03, soft: 2400, echo: 0.35, and: { wave: 'triangle', from: 932, to: 958, time: 0.5, gain: 0.11, vibrato: 0.012, attack: 0.03, soft: 2400 } },
  kuckuck: { wave: 'sine', from: 784, to: 784, time: 0.5, gain: 0.24, arp: [0, 0, -4, -4], echo: 0.35 }, quak: { wave: 'sawtooth', from: 190, to: 150, time: 0.3, gain: 0.14, arp: [0, -3, 2, -3], soft: 1100 }, spieluhr: { wave: 'sine', from: 1046, to: 1046, time: 0.7, gain: 0.17, arp: [0, 4, 7, 12, 7, 16], echo: 0.6 }, miau: { wave: 'sawtooth', from: 520, to: 340, time: 0.42, gain: 0.1, vibrato: 0.05, attack: 0.09, soft: 1500 }, fanfare: { wave: 'square', from: 392, to: 392, time: 0.6, gain: 0.09, arp: [0, 0, 0, 5, 5, 9], soft: 2400, echo: 0.3 },
  fest: { wave: 'triangle', from: 523, to: 523, time: 0.9, gain: 0.2, arp: [0, 4, 7, 12, 7, 12, 16, 19], echo: 0.5 }, lohn: { wave: 'triangle', from: 440, to: 440, time: 0.8, gain: 0.2, arp: [0, 5, 9, 12, 17, 21], echo: 0.5 }, falsch: { wave: 'triangle', from: 330, to: 180, time: 0.4, gain: 0.2, arp: [0, -2, -5], soft: 1200 }, blaettern: { wave: 'noise', from: 1800, to: 3400, time: 0.12, gain: 0.1 },
  weiche: { wave: 'square', from: 260, to: 420, time: 0.06, gain: 0.09, soft: 1900, and: { wave: 'noise', from: 2600, to: 1200, time: 0.05, gain: 0.16 } }, setz: { wave: 'sine', from: 240, to: 420, time: 0.1, gain: 0.2, vary: 2 }, gaehn: { wave: 'sine', from: 520, to: 260, time: 0.5, gain: 0.12, vibrato: 0.01 }, redet: { wave: 'triangle', from: 620, to: 700, time: 0.05, gain: 0.07, vary: 5, gap: 0.06 },
} satisfies Record<string, Sfx>;
export type SfxName = keyof typeof SFX;
// Shifted copies are kept, so the shortest gap between two plays also holds for them.
const shifted = new Map<string, Sfx>();
export function play(audio: Audio, name: SfxName, semi = 0) {
  const base: Sfx = SFX[name]; if (!semi) return audio.sfx(base);
  const key = name + semi; let s = shifted.get(key);
  if (!s) { const k = 2 ** (semi / 12); shifted.set(key, (s = { ...base, from: base.from * k, to: base.to && base.to * k })); }
  audio.sfx(s);
}
