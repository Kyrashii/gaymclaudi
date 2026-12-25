import type { Audio, Sfx, Song, Track } from '@kit/audio';
import type { PlaceId } from './sim/data';

const CHORDS: Record<string, [bass: string, tones: [string, string, string, string]]> = {
  C: ['C3', ['G3', 'C4', 'E4', 'G4']], F: ['F2', ['A3', 'C4', 'F4', 'A4']], G: ['G2', ['G3', 'B3', 'D4', 'G4']], Am: ['A2', ['A3', 'C4', 'E4', 'A4']], Dm: ['D3', ['A3', 'D4', 'F4', 'A4']], Em: ['E2', ['G3', 'B3', 'E4', 'G4']],
  Fm: ['F2', ['Ab3', 'C4', 'F4', 'Ab4']], A7: ['A2', ['G3', 'C#4', 'E4', 'A4']], D7: ['D3', ['F#3', 'C4', 'D4', 'F#4']], Bb: ['Bb2', ['Bb3', 'D4', 'F4', 'Bb4']], Gm: ['G2', ['G3', 'Bb3', 'D4', 'G4']], Eb: ['Eb3', ['G3', 'Bb3', 'Eb4', 'G4']], D: ['D3', ['F#3', 'A3', 'D4', 'F#4']], Bm: ['B2', ['F#3', 'B3', 'D4', 'F#4']], A: ['A2', ['A3', 'C#4', 'E4', 'A4']], E: ['E2', ['G#3', 'B3', 'E4', 'G#4']], 'F#m': ['F#2', ['A3', 'C#4', 'F#4', 'A4']],
};
/**
 * Café music: a walking bass, plucked chords and a tune in eighths. The second voice and the
 * brushes come in with `voll`, when the room fills up.
 */
function song(bpm: number, chords: string, tune: string, o: { swing?: number; bass?: string; pluck?: string; lead?: OscillatorType; waltz?: boolean; bell?: string; soft?: number } = {}): Song {
  const bars = chords.split(' ').map((c) => CHORDS[c]), low = (n: string) => n.replace(/\d$/, (d) => String(Number(d) - 1)), up = (n: string) => n.replace(/\d$/, (d) => String(Number(d) + 1));
  const each = (pattern: string, f: (ch: string, b: (typeof bars)[number]) => string) => bars.map((b) => [...pattern].map((ch) => (ch === '.' || ch === '-' ? ch : f(ch, b))).join(' ')).join(' ');
  const bass = o.bass ?? (o.waltz ? '1-....' : '1-..5-3.'), pluck = o.pluck ?? (o.waltz ? '..x.x.' : '..x...x.');
  const tracks: Track[] = [
    { voice: 'triangle', notes: each(bass, (ch, [b, t]) => (ch === '1' ? b : ch === '5' ? low(t[0]) : low(t[2]))), steps: 2, gain: 0.32, length: 0.8, soft: 600 },
    { voice: 'triangle', notes: each(pluck, (_c, [, t]) => `${t[0]}+${t[1]}+${t[2]}`), steps: 2, gain: 0.13, length: 0.45, soft: 1700, echo: 0.15 },
    { voice: o.lead ?? 'triangle', notes: tune, steps: 2, gain: 0.15, length: 0.88, soft: o.soft ?? 2800, echo: 0.3, attack: 0.012 },
    { voice: 'sine', notes: each(o.bell ?? (o.waltz ? '0.2.3.' : '0.2.3.1.'), (ch, [, t]) => up(t[Number(ch)])), steps: 2, gain: 0.055, length: 0.5, echo: 0.5, layer: 'voll' },
    { voice: 'hat', notes: o.waltz ? '. . x . x .' : '. . x . . . x x', steps: 2, gain: 0.05, layer: 'voll' }, { voice: 'kick', notes: o.waltz ? 'x . . . . .' : 'x . . . x . . .', steps: 2, gain: 0.2, layer: 'voll' },
  ];
  return { bpm, swing: o.swing, tracks };
}
export const SONGS: Record<PlaceId | 'abend' | 'nacht', Song> = {
  nacht: song(126, 'Dm Gm C F Bb Gm A7 Dm Dm Bb C F Gm Dm A7 Dm', 'D5 - F5 D5 A5 - - G5 | F5 - D5 - Bb4 - - - | E5 - G5 E5 C6 - - Bb5 | A5 - F5 - C5 - - - | D5 - F5 - Bb5 - A5 G5 | G5 - F5 D5 Bb4 - - - | C#5 - E5 - G5 - E5 - | D5 - - - . . A4 - | A5 - . A5 G5 F5 D5 - | F5 - . F5 D5 - Bb4 - | G5 - . G5 E5 - C5 - | F5 - A5 - C6 - - - | Bb5 - A5 G5 - F5 D5 - | A5 - F5 D5 - - A4 - | G5 - E5 C#5 - A4 - - | D5 - - - . . . .', { swing: 0.12, bass: '1.1.5.3.', pluck: '.x.x.x.x', bell: '3.1.2.1.' }),
  abend: song(84, 'F Am Dm Bb F C Dm C', 'A4 - C5 - F5 - - E5 | E5 - C5 - A4 - - - | F4 - A4 - D5 - - C5 | D5 - Bb4 - F4 - - - | A4 - C5 - A5 - - G5 | G5 - E5 - C5 - - - | D5 - F5 - E5 - D5 - | C5 - - - . . . .', { swing: 0.2 }),
  wald: song(112, 'C Am F G C A7 Dm G C Am F Fm C G C C', 'E5 - G5 E5 C5 - D5 - | E5 - C5 A4 - - . . | F5 - A5 F5 C5 - D5 - | D5 - B4 G4 - - . . | E5 - G5 E5 C5 - E5 - | G5 - E5 C#5 - - A4 - | D5 F5 - A5 - G5 F5 D5 | B4 - D5 - G4 - - - | C5 - E5 G5 - E5 C5 - | A4 - C5 E5 - - . . | F5 - A5 - C6 - A5 F5 | Ab5 - F5 C5 - - . . | G5 - E5 C5 D5 - E5 - | D5 - B4 - G4 - B4 - | C5 - - E5 - G5 - - | C5 - - - . . . .', { swing: 0.22 }),
  bucht: song(120, 'F Bb F C F Bb C F', 'C5 - A4 C5 F5 - - A5 | - G5 F5 - D5 - Bb4 - | C5 - A4 C5 F5 - A5 - | G5 - - E5 - C5 - - | A5 - A5 G5 - F5 - C5 | D5 - F5 - Bb5 - A5 - | G5 - E5 - C5 - E5 G5 | F5 - - - . . . .', { bass: '1..1.5..', pluck: '.x.x.xx.', bell: '3.2.3.1.' }),
  stadt: song(104, 'Am Dm G C F Dm E Am', 'E5 - D5 E5 - A4 - - | F5 - E5 F5 - D5 - - | D5 - C5 D5 - B4 - G4 | E5 - D5 E5 - C5 - - | A5 - G5 F5 - C5 - - | F5 - E5 D5 - A4 - - | B4 - C5 D5 - B4 G#4 - | A4 - - - . . E5 -', { swing: 0.1, lead: 'square', soft: 1500, bell: '3.3.2.1.' }),
  berg: song(132, 'G D Em C G Am D G', 'B4 - D5 G5 - F#5 | A5 - F#5 D5 - - | G5 - E5 B4 - E5 | E5 - D5 C5 - - | B4 - D5 G5 - B5 | A5 - G5 E5 - C5 | D5 - F#5 A5 - F#5 | G5 - - - . .', { waltz: true }),
  sterne: song(88, 'D Bm G A D F#m G A', 'F#5 - A5 - D6 - - - | C#6 - B5 - F#5 - - - | G5 - B5 - D6 - B5 - | A5 - E5 - C#5 - - - | F#5 - - A5 - - D5 - | E5 - C#5 - A4 - - - | B4 - D5 - G5 - F#5 - | E5 - - - A4 - - -', { lead: 'sine', bell: '01233210', soft: 4000 }),
  blueten: song(116, 'G Em C D G Em Am D C D Bm Em Am D G G', 'D5 - B4 D5 G5 - B5 A5 | G5 - E5 - B4 - - - | C5 - E5 G5 E5 - C5 - | D5 - F#5 - A5 - - - | B5 - A5 G5 D5 - G5 - | E5 - G5 - B5 - - - | A5 - C6 - B5 A5 E5 - | D5 - - F#5 A5 - - - | G5 - E5 - C5 - E5 G5 | A5 - F#5 - D5 - F#5 A5 | B5 - - F#5 D5 - - - | G5 - E5 - B4 - - - | C5 E5 A5 - G5 - E5 - | D5 - F#5 - C6 - A5 - | B5 - G5 - D5 - B4 - | G5 - - - . . . .', { swing: 0.15, bell: '3.1.2.3.' }),
};
export const SFX = {
  tap: { wave: 'triangle', from: 560, to: 760, time: 0.06, gain: 0.22 }, back: { wave: 'triangle', from: 560, to: 360, time: 0.08, gain: 0.2 }, nope: { wave: 'triangle', from: 220, to: 160, time: 0.14, gain: 0.2 },
  buy: { wave: 'triangle', from: 523, time: 0.34, gain: 0.24, arp: [0, 4, 7, 12], echo: 0.4 }, place: { wave: 'sine', from: 180, to: 90, time: 0.12, gain: 0.35, and: { wave: 'noise', from: 900, to: 300, time: 0.06, gain: 0.14 } }, lift: { wave: 'sine', from: 260, to: 420, time: 0.09, gain: 0.2 },
  bell: { wave: 'sine', from: 1568, time: 0.5, gain: 0.13, echo: 0.4, and: { wave: 'sine', from: 2093, time: 0.4, gain: 0.07 } }, order: { wave: 'triangle', from: 740, time: 0.14, gain: 0.14, arp: [0, 5], vary: 1 },
  pour: { wave: 'noise', from: 700, to: 1500, time: 0.14, gain: 0.07, gap: 0.09, attack: 0.03 }, dough: { wave: 'sine', from: 200, to: 120, time: 0.1, gain: 0.3, and: { wave: 'noise', from: 500, to: 250, time: 0.09, gain: 0.14 } }, sizzle: { wave: 'noise', from: 5200, to: 3400, time: 0.42, gain: 0.09, attack: 0.02 },
  stir: { wave: 'noise', from: 1300, to: 800, time: 0.09, gain: 0.07, gap: 0.12, attack: 0.02, vary: 3 }, golden: { wave: 'sine', from: 1318, time: 0.24, gain: 0.13, arp: [0, 7], echo: 0.3 }, flip: { wave: 'triangle', from: 300, to: 780, time: 0.14, gain: 0.18, and: { wave: 'noise', from: 4200, to: 3000, time: 0.2, gain: 0.07 } },
  ok: { wave: 'triangle', from: 494, time: 0.14, gain: 0.18, arp: [0, 5] }, perfect: { wave: 'triangle', from: 659, time: 0.26, gain: 0.2, arp: [0, 5, 9], echo: 0.35 }, top: { wave: 'sine', from: 880, to: 520, time: 0.07, gain: 0.2, vary: 2 }, spill: { wave: 'noise', from: 900, to: 300, time: 0.3, gain: 0.2 },
  serve: { wave: 'triangle', from: 440, to: 880, time: 0.16, gain: 0.14 }, yum: { wave: 'triangle', from: 587, time: 0.28, gain: 0.17, arp: [0, 4, 7], echo: 0.35, vary: 1 }, coin: { wave: 'square', from: 988, time: 0.16, gain: 0.06, arp: [0, 5], soft: 4200, gap: 0.05 },
  burnt: { wave: 'sawtooth', from: 220, to: 90, time: 0.3, gain: 0.1, soft: 900, and: { wave: 'noise', from: 1200, to: 300, time: 0.4, gain: 0.12 } }, angry: { wave: 'triangle', from: 330, time: 0.4, gain: 0.2, arp: [0, -2, -5] }, toss: { wave: 'noise', from: 700, to: 200, time: 0.14, gain: 0.16 },
  ready: { wave: 'triangle', from: 784, time: 0.5, gain: 0.18, arp: [0, 4, 7, 12], echo: 0.6 }, magic: { wave: 'triangle', from: 392, time: 0.9, gain: 0.24, arp: [0, 4, 7, 12, 16, 19, 24], echo: 0.7, and: { wave: 'noise', from: 600, to: 5000, time: 0.7, gain: 0.12, attack: 0.1 } },
  coo: { wave: 'sine', from: 420, to: 340, time: 0.5, gain: 0.2, vibrato: 0.12, arp: [0, 3, 0], echo: 0.4 }, wish: { wave: 'sine', from: 880, time: 0.6, gain: 0.18, arp: [0, 4, 7, 11, 14], echo: 0.6 }, hello: { wave: 'triangle', from: 523, time: 0.2, gain: 0.18, arp: [0, 7], vary: 2, echo: 0.25 }, glue: { wave: 'noise', from: 2400, to: 700, time: 0.1, gain: 0.16, and: { wave: 'triangle', from: 660, time: 0.4, gain: 0.2, arp: [0, 7, 12], echo: 0.4 } },
  hick: { wave: 'triangle', from: 300, to: 900, time: 0.11, gain: 0.22, and: { wave: 'sine', from: 180, to: 90, time: 0.12, gain: 0.2 } }, piep: { wave: 'sine', from: 1900, to: 2500, time: 0.07, gain: 0.13, arp: [0, 4], vary: 2 },
  close: { wave: 'sine', from: 1046, time: 0.9, gain: 0.16, arp: [0, -5, 0, -5], echo: 0.5 }, won: { wave: 'triangle', from: 523, time: 0.9, gain: 0.24, arp: [0, 4, 7, 12, 7, 12, 16], echo: 0.6 }, heart: { wave: 'triangle', from: 698, time: 0.6, gain: 0.2, arp: [0, 5, 9, 12], echo: 0.6 }, level: { wave: 'triangle', from: 440, time: 0.8, gain: 0.24, arp: [0, 5, 9, 12, 17], echo: 0.6 }, crawl: { wave: 'sine', from: 130, to: 200, time: 0.5, gain: 0.25, vibrato: 0.05, echo: 0.3 },
} satisfies Record<string, Sfx>;
export type Sound = keyof typeof SFX;
export const play = (audio: Audio, name: Sound, pitch = 0) => audio.sfx(SFX[name] as Sfx, pitch);
