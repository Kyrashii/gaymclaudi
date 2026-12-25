import type { Audio, Sfx, Song, Track } from '@kit/audio';

const CHORDS: Record<string, [string, string[]]> = {
  C: ['C2', ['G3', 'C4', 'E4', 'G4']], F: ['F2', ['A3', 'C4', 'F4', 'A4']], G: ['G2', ['G3', 'B3', 'D4', 'G4']], Am: ['A2', ['A3', 'C4', 'E4', 'A4']], Em: ['E2', ['G3', 'B3', 'E4', 'G4']], Dm: ['D2', ['A3', 'D4', 'F4', 'A4']], D: ['D2', ['A3', 'D4', 'F#4', 'A4']], Bm: ['B2', ['F#3', 'B3', 'D4', 'F#4']], A: ['A2', ['A3', 'C#4', 'E4', 'A4']], Bb: ['Bb2', ['Bb3', 'D4', 'F4', 'Bb4']], Gm: ['G2', ['G3', 'Bb3', 'D4', 'G4']], Eb: ['Eb2', ['G3', 'Bb3', 'Eb4', 'G4']], Cm: ['C2', ['G3', 'C4', 'Eb4', 'G4']], Ab: ['Ab2', ['Ab3', 'C4', 'Eb4', 'Ab4']],
};
/**
 * A little workshop band: plucked bass on one and three, an off-beat squeezebox, wood blocks and a whistled tune in eighths.
 * The drum layer only joins while a machine is running.
 */
function song(bpm: number, chords: string, tune: string, o: { bass?: string; off?: string; lead?: OscillatorType; swing?: number; soft?: boolean } = {}): Song {
  const bars = chords.split(' ').map((c) => CHORDS[c]), up = (n: string) => n.replace(/\d$/, (d) => String(Number(d) + 1)), fill = (p: string, f: (n: number, b: [string, string[]]) => string) => bars.map((b) => [...p].map((ch) => (ch === '.' || ch === '-' ? ch : f(Number(ch), b))).join(' ')).join(' ');
  const tracks: Track[] = [
    { voice: 'triangle', notes: fill(o.bass ?? '1...3...', (n, [b, t]) => (n === 1 ? b : n === 2 ? up(b) : t[0])), steps: 2, gain: 0.3, length: 0.55, soft: 700 },
    { voice: o.soft ? 'sine' : 'square', notes: fill(o.off ?? '..1...1.', (_n, [, t]) => `${t[1]}+${t[2]}+${t[3]}`), steps: 2, gain: o.soft ? 0.12 : 0.05, length: 0.42, soft: 1500, attack: 0.02 },
    { voice: o.lead ?? 'triangle', notes: tune, steps: 2, gain: 0.17, length: 0.82, soft: 2800, echo: 0.35, attack: 0.015 },
    { voice: 'hat', notes: '. . x . . . x . . . x . . x x .', gain: o.soft ? 0.015 : 0.035 },
    { voice: 'kick', notes: 'x . . . . . x . x . . . . . . .', gain: 0.3, layer: 'los' }, { voice: 'snare', notes: '. . . . x . . . . . . . x . . x', gain: 0.07, layer: 'los' }, { voice: 'sine', notes: fill('0123321001233210', (n, [, t]) => up(t[n])), gain: 0.045, length: 0.4, layer: 'los', echo: 0.3 },
  ];
  return { bpm, swing: o.swing ?? 0.24, tracks };
}
export const SONGS = {
  menu: song(96, 'F Bb F C F Bb C F', 'C5 - F5 A5 - G5 F5 - | D5 - F5 - Bb4 - - - | A4 - C5 F5 - E5 C5 - | G4 - C5 - E5 - - - | F5 - A5 C5 - F5 A5 - | G5 F5 D5 - Bb4 - D5 - | E5 - G5 - C5 - E5 - | F5 - - - . - C5 -'),
  garten: song(108, 'C G Am F C G F G', 'G4 - C5 E5 - D5 C5 - | B4 - D5 - G4 - - - | A4 - C5 E5 - D5 C5 - | A4 - F4 - C5 - - - | E5 - G5 E5 - D5 C5 - | D5 - B4 G4 - A4 B4 - | C5 - A4 F4 - A4 C5 - | B4 - D5 - G5 - - -'),
  kueche: song(118, 'G Em C D G Em Am D', 'D5 . B4 . D5 G5 - . | E5 . B4 . G4 - - - | E5 . C5 . E5 G5 - . | F#5 . D5 . A4 - - - | B4 D5 G5 . F#5 E5 D5 . | E5 . G5 . B4 - - - | C5 E5 A5 . G5 E5 C5 . | D5 . F#5 . A5 - - -', { off: '.1.1.1.1' }),
  boden: song(88, 'Dm Gm A Dm Bb F Gm A', 'D5 - - F5 E5 - D5 - | Bb4 - D5 - G5 - - - | E5 - - C#5 A4 - - - | D5 - A4 - F4 - - - | F5 - D5 - Bb4 - D5 - | C5 - A4 - F5 - - - | G5 - - F5 D5 - Bb4 - | A4 - C#5 - E5 - - -', { swing: 0.3, bass: '1..23...' }),
  teich: song(92, 'Eb Cm Ab Bb Eb Gm Ab Bb', 'G5 - - F5 Eb5 - Bb4 - | C5 - Eb5 - G5 - - - | Ab5 - G5 - Eb5 - C5 - | D5 - F5 - Bb4 - - - | Eb5 - G5 - Bb5 - G5 - | D5 - - G5 Bb4 - - - | C5 - Eb5 - Ab5 - G5 - | F5 - D5 - Bb4 - - -', { soft: true, lead: 'sine' }),
  wiese: song(124, 'D A Bm G D A G A', 'F#5 - A5 - F#5 E5 D5 - | C#5 - E5 - A4 - - - | D5 - F#5 - B5 A5 F#5 - | G5 - D5 - B4 - - - | A5 - F#5 D5 - F#5 A5 - | E5 - C#5 - A4 - C#5 - | B4 D5 G5 - F#5 - D5 - | E5 - A5 - C#5 - - -', { off: '..1.1.1.' }),
  bau: song(100, 'Gm Eb Bb F Gm Cm F Gm', 'G4 . G4 Bb4 D5 - . . | Eb5 . D5 Bb4 G4 - . . | F5 . D5 Bb4 D5 - . . | C5 . A4 F4 C5 - . . | D5 . D5 F5 G5 - . . | Eb5 . C5 G4 C5 - . . | A4 . C5 F5 A5 - . . | G5 - D5 - G4 - - -', { bass: '1.3.1.2.' }),
  schnee: song(84, 'Ab Eb Cm Bb Ab Eb Bb Eb', 'C5 - Eb5 - Ab5 - G5 - | G5 - - Eb5 Bb4 - - - | Eb5 - G5 - C5 - Eb5 - | D5 - - F5 Bb4 - - - | Ab5 - G5 - Eb5 - C5 - | Bb4 - Eb5 - G5 - - - | F5 - D5 - Bb4 - D5 - | Eb5 - - - . - - -', { soft: true, lead: 'sine', swing: 0.12 }),
  riesen: song(112, 'F C Dm Bb F Gm C F', 'C5 - C5 F5 A5 - F5 - | G5 - E5 C5 G4 - - - | A4 - D5 F5 A5 - F5 - | D5 - F5 - Bb5 - A5 G5 | A5 . F5 . C5 . F5 . | G5 - Bb5 G5 D5 - Bb4 - | C5 - E5 G5 Bb5 - G5 E5 | F5 - C5 - F4 - - -', { bass: '1.2.3.2.', off: '..1.1.1.' }),
};
export type Tune = keyof typeof SONGS;
export const TUNES: Tune[] = ['garten', 'kueche', 'boden', 'teich', 'wiese', 'bau', 'schnee'];
export const tune = (audio: Audio, t: Tune) => audio.play(SONGS[t]);

const SFX = {
  tap: { wave: 'triangle', from: 520, to: 700, time: 0.07, gain: 0.22 }, back: { wave: 'triangle', from: 520, to: 340, time: 0.09, gain: 0.2 },
  lift: { wave: 'triangle', from: 300, to: 560, time: 0.09, gain: 0.2 }, hang: { wave: 'noise', from: 900, to: 400, time: 0.06, gain: 0.3, and: { wave: 'triangle', from: 220, to: 160, time: 0.1, gain: 0.32 } }, slide: { wave: 'triangle', from: 440, time: 0.03, gain: 0.07, gap: 0.03 }, turn: { wave: 'square', from: 180, to: 240, time: 0.05, gain: 0.08, soft: 1200, and: { wave: 'noise', from: 2400, time: 0.03, gain: 0.1 } }, bin: { wave: 'triangle', from: 420, to: 150, time: 0.16, gain: 0.22 }, no: { wave: 'triangle', from: 190, to: 130, time: 0.12, gain: 0.24 },
  go: { wave: 'sine', from: 260, to: 780, time: 0.2, gain: 0.24, and: { wave: 'triangle', from: 523, time: 0.3, gain: 0.14, arp: [0, 7, 12] } },
  wood: { wave: 'triangle', from: 210, to: 140, time: 0.09, gain: 0.3, vary: 2, gap: 0.05, and: { wave: 'noise', from: 1100, to: 600, time: 0.04, gain: 0.16 } }, floor: { wave: 'sine', from: 130, to: 70, time: 0.13, gain: 0.4, vary: 1, gap: 0.06 }, keks: { wave: 'noise', from: 2600, to: 1500, time: 0.05, gain: 0.22, vary: 3, gap: 0.04, and: { wave: 'square', from: 620, to: 480, time: 0.04, gain: 0.06, soft: 2000 } },
  boing: { wave: 'sine', from: 170, to: 620, time: 0.32, gain: 0.34, vibrato: 0.12, vary: 1 }, gulp: { wave: 'sine', from: 420, to: 110, time: 0.22, gain: 0.34 }, spit: { wave: 'sawtooth', from: 120, to: 420, time: 0.16, gain: 0.12, soft: 900, and: { wave: 'noise', from: 700, to: 2600, time: 0.2, gain: 0.22 } },
  bubble: { wave: 'sine', from: 340, to: 900, time: 0.3, gain: 0.2, vibrato: 0.08, echo: 0.3 }, burst: { wave: 'sine', from: 1300, to: 500, time: 0.07, gain: 0.25 }, pop: { wave: 'noise', from: 1800, to: 500, time: 0.12, gain: 0.5, and: { wave: 'sine', from: 700, to: 200, time: 0.1, gain: 0.3 } }, snip: { wave: 'square', from: 1800, to: 1300, time: 0.04, gain: 0.1, and: { wave: 'triangle', from: 330, to: 440, time: 0.25, gain: 0.16, vibrato: 0.1 } },
  press: { wave: 'square', from: 330, to: 300, time: 0.06, gain: 0.14, soft: 1800, and: { wave: 'triangle', from: 659, time: 0.35, gain: 0.18, arp: [0, 5, 9], echo: 0.4 } }, gate: { wave: 'noise', from: 260, to: 700, time: 0.4, gain: 0.22, attack: 0.08 }, dive: { wave: 'noise', from: 500, to: 180, time: 0.2, gain: 0.3, and: { wave: 'sine', from: 500, to: 140, time: 0.25, gain: 0.22 } }, rise: { wave: 'noise', from: 200, to: 700, time: 0.18, gain: 0.3, and: { wave: 'sine', from: 180, to: 640, time: 0.2, gain: 0.24 } },
  berry: { wave: 'triangle', from: 784, time: 0.34, gain: 0.22, arp: [0, 4, 7, 12], echo: 0.5 }, home: { wave: 'noise', from: 2200, to: 700, time: 0.5, gain: 0.3, echo: 0.2 }, won: { wave: 'triangle', from: 523, time: 0.95, gain: 0.24, arp: [0, 4, 7, 12, 7, 12, 16, 19], echo: 0.5 }, wet: { wave: 'noise', from: 1500, to: 350, time: 0.5, gain: 0.45, and: { wave: 'sine', from: 240, to: 720, time: 0.2, gain: 0.16 } }, stuck: { wave: 'triangle', from: 392, time: 0.5, gain: 0.18, arp: [0, -2, -5], vibrato: 0.02 },
  kuckuck: { wave: 'sine', from: 988, time: 0.42, gain: 0.3, arp: [0, -4], echo: 0.35, and: { wave: 'noise', from: 900, to: 300, time: 0.08, gain: 0.3 } },
  hint: { wave: 'sine', from: 660, time: 0.3, gain: 0.18, arp: [0, 3, 7], echo: 0.5 }, dress: { wave: 'triangle', from: 587, time: 0.4, gain: 0.2, arp: [0, 4, 9, 12], echo: 0.4 }, letter: { wave: 'noise', from: 1500, to: 700, time: 0.22, gain: 0.14, and: { wave: 'triangle', from: 523, time: 0.5, gain: 0.16, arp: [0, 7, 12], echo: 0.5 } },
} satisfies Record<string, Sfx>;
export type Sound = keyof typeof SFX;
export const play = (audio: Audio, k: Sound, pitch = 0) => audio.sfx(SFX[k], pitch);
