import type { Audio, Sfx, Song, Track } from '@kit/audio';
import type { PlatzId } from './sim/data';

const AK: Record<string, [string, string[]]> = {
  C: ['C2', ['G3', 'C4', 'E4', 'G4']], Dm: ['D2', ['A3', 'D4', 'F4', 'A4']], Em: ['E2', ['G3', 'B3', 'E4', 'G4']], F: ['F2', ['A3', 'C4', 'F4', 'A4']], G: ['G1', ['G3', 'B3', 'D4', 'G4']], Am: ['A1', ['A3', 'C4', 'E4', 'A4']], D: ['D2', ['A3', 'D4', 'F#4', 'A4']], A: ['A1', ['A3', 'C#4', 'E4', 'A4']], Bm: ['B1', ['F#3', 'B3', 'D4', 'F#4']], E7: ['E2', ['G#3', 'B3', 'D4', 'E4']], Bb: ['Bb1', ['Bb3', 'D4', 'F4', 'Bb4']], Gm: ['G1', ['G3', 'Bb3', 'D4', 'G4']], C7: ['C2', ['G3', 'Bb3', 'C4', 'E4']], A7: ['A1', ['G3', 'A3', 'C#4', 'E4']],
};
const hoch = (n: string) => n.replace(/\d$/, (d) => String(Number(d) + 1));
/** Tuba bass, off-beat chords like a small brass band, claps, and a tune written in eighths. */
function lied(bpm: number, chords: string, tune: string, o: { swing?: number; bass: string; schlag: string; lead?: OscillatorType; drums: [string, string, string]; flirr: string }): Song {
  const bars = chords.split(' ').map((c) => AK[c]), rep = (p: string) => p.split('').join(' '), fill = (p: string, f: (n: number, b: [string, string[]]) => string) => bars.map((b) => p.split('').map((c) => (c === '.' || c === '-' ? c : f(Number(c), b))).join(' ')).join(' ');
  const tracks: Track[] = [
    { voice: 'triangle', notes: fill(o.bass, (n, [b, t]) => (n === 1 ? b : n === 2 ? hoch(b) : t[0].replace(/\d$/, '2'))), gain: 0.38, length: 0.62, soft: 700 },
    { voice: 'triangle', notes: fill(o.schlag, (_n, [, t]) => `${t[0]}+${t[1]}+${t[2]}`), gain: 0.13, length: 0.45, soft: 2200 },
    { voice: o.lead ?? 'triangle', notes: tune, steps: 2, gain: o.lead === 'square' ? 0.065 : 0.17, length: 0.82, soft: 3200, echo: 0.25, attack: 0.012 },
    { voice: 'sine', notes: tune, steps: 2, gain: 0.07, length: 0.6, attack: 0.02, layer: 'heiss' },
    { voice: 'square', notes: fill(o.flirr, (n, [, t]) => hoch(t[n])), gain: 0.032, length: 0.4, soft: 3400, echo: 0.3, layer: 'heiss' },
    { voice: 'kick', notes: rep(o.drums[0]), gain: 0.42 }, { voice: 'snare', notes: rep(o.drums[1]), gain: 0.12 }, { voice: 'hat', notes: rep(o.drums[2]), gain: 0.05 },
  ];
  return { bpm, swing: o.swing, tracks };
}
export const LIEDER = {
  menu: lied(104, 'F Dm Gm C7 F Dm Gm C7 Bb F Gm Dm Bb F C7 F', 'A4 - C5 - F5 - E5 D5 | C5 - A4 - F4 - A4 - | Bb4 - D5 - G5 - F5 D5 | E5 - D5 C5 G4 - - - | A4 - C5 - F5 - G5 A5 | F5 - D5 - A4 - - - | G4 Bb4 D5 - F5 - D5 - | C5 - - - E5 - G5 - | F5 - - D5 Bb4 - D5 - | C5 - F5 - A5 - F5 - | G5 - - F5 D5 - Bb4 - | A4 - D5 - F5 - - - | D5 - F5 - Bb5 - A5 G5 | A5 - F5 - C5 - A4 - | G4 - Bb4 - E5 - D5 C5 | F5 - - - . . . .', { swing: 0.3, bass: '1...3...1...3...', schlag: '....1.......1...', drums: ['x.......x.......', '....x.......x...', '..x...x...x...x.'], flirr: '0.1.2.3.2.1.2.3.' }),
  tag: lied(132, 'C Am Dm G C Am F G F C Dm G F C G C', 'G4 C5 E5 - G5 - E5 C5 | A4 C5 E5 - A5 - G5 - | F5 - E5 D5 A4 - D5 - | B4 - D5 - G5 - - - | E5 E5 G5 - C6 - G5 E5 | A5 - G5 E5 C5 - E5 - | F5 A5 G5 F5 C5 - F5 - | G5 - - - D5 - G5 - | A5 - - F5 C5 - F5 A5 | G5 - - E5 C5 - E5 - | F5 - D5 - A4 - D5 F5 | G5 - F5 - D5 - B4 - | A4 C5 F5 - A5 - G5 F5 | E5 G5 C6 - G5 - E5 - | D5 - G5 - B4 - D5 - | C5 - G5 - C5 - - -', { swing: 0.1, bass: '1..13..11..13.1.', schlag: '..1...1...1...1.', drums: ['x...x...x...x...', '....x.......x..x', 'x.xxx.xxx.xxx.xx'], flirr: '0.2.3.2.0.2.3.2.' }),
  sonne: lied(122, 'D A Bm G D A G A G D Em A Bm G A D'.replace('Em', 'G'), 'F#5 - - A5 F#5 - D5 - | E5 - C#5 - A4 - - - | D5 - F#5 - B5 - A5 F#5 | G5 - D5 - B4 - - - | A4 D5 F#5 - A5 - F#5 - | E5 - A5 - C#5 - E5 - | D5 - B4 - G4 - B4 D5 | C#5 - E5 - A5 - - - | B5 - G5 - D5 - G5 - | A5 - F#5 - D5 - - - | B4 D5 G5 - F#5 - D5 - | E5 - - C#5 A4 - C#5 E5 | F#5 - D5 - B4 - D5 F#5 | G5 - B5 - G5 - D5 - | E5 - C#5 - E5 - G5 - | F#5 - D5 - D5 - - -', { swing: 0.22, bass: '1..3..1.1..3..1.', schlag: '..1..1....1..1..', lead: 'square', drums: ['x..x..x.x..x..x.', '....x..x....x...', 'x.xxx.xxx.xxx.xx'], flirr: '3..2..1.3..2..1.' }),
  nacht: lied(116, 'Am F C G Am F Dm E7 F G Am C Dm Am E7 Am', 'A4 - E5 - D5 C5 A4 - | F4 - C5 - A4 - - - | G4 - E5 - D5 C5 G4 - | B4 - D5 - G5 - - - | A5 - G5 E5 C5 - E5 - | F5 - E5 C5 A4 - C5 - | D5 - F5 - A5 - F5 - | G#5 - E5 - B4 - - - | C5 - F5 - A5 - G5 F5 | G5 - D5 - B4 - D5 - | E5 - A5 - C5 - E5 - | G5 - E5 - C5 - - - | F5 - D5 - A4 - D5 - | E5 - C5 - A4 - C5 - | B4 - D5 - G#5 - E5 - | A5 - E5 - A4 - - -', { swing: 0.18, bass: '1.....3.1...3...', schlag: '....1..1....1...', drums: ['x......xx.......', '....x.......x.x.', 'x.x.x.xxx.x.x.x.'], flirr: '0.3.1.3.2.3.1.3.' }),
  finale: lied(146, 'Dm Dm Bb C Dm Gm A7 A7 Bb C F Dm Gm Bb A7 Dm', 'D5 - A4 D5 F5 - E5 D5 | A5 - F5 - D5 - - - | Bb4 D5 F5 - Bb5 - A5 - | G5 - E5 - C5 - - - | D5 F5 A5 - D6 - A5 F5 | G5 - Bb5 - D5 - G5 - | A5 - G5 E5 C#5 - E5 - | A4 - - - E5 - G5 - | F5 - D5 - Bb4 - F5 - | G5 - E5 - C5 - G5 - | A5 - F5 - C5 - F5 A5 | D6 - A5 - F5 - - - | Bb5 - G5 - D5 - G5 Bb5 | F5 - D5 - Bb4 - D5 - | C#5 - E5 - G5 - Bb5 - | D6 - A5 - D5 - - -', { bass: '1.1.3.1.1.1.3.1.', schlag: '..1...1...1...1.', lead: 'square', drums: ['x...x...x...x.x.', '....x.......x..x', 'xxxxxxxxxxxxxxxx'], flirr: '0321032103210321' }),
};
export const LIED: Record<PlatzId, keyof typeof LIEDER> = { wiese: 'tag', beet: 'sonne', teich: 'tag', strand: 'sonne', pilz: 'nacht', laub: 'sonne', winter: 'tag', mond: 'nacht' };

const s = <T extends Record<string, Sfx>>(x: T) => x;
export const SFX = s({
  tap: { wave: 'triangle', from: 520, to: 720, time: 0.07, gain: 0.24 }, back: { wave: 'triangle', from: 480, to: 320, time: 0.09, gain: 0.2 }, nope: { wave: 'square', from: 170, to: 130, time: 0.13, gain: 0.1, soft: 900 }, kauf: { wave: 'triangle', from: 523, time: 0.32, gain: 0.25, arp: [0, 4, 7, 12], echo: 0.4 },
  pass: { wave: 'sine', from: 240, to: 110, time: 0.09, gain: 0.34, vary: 1.5, and: { wave: 'noise', from: 1500, to: 600, time: 0.05, gain: 0.12 } }, schuss: { wave: 'sine', from: 200, to: 55, time: 0.17, gain: 0.5, vary: 1, and: { wave: 'noise', from: 2200, to: 300, time: 0.13, gain: 0.26 } },
  annahme: { wave: 'sine', from: 300, to: 210, time: 0.06, gain: 0.16, vary: 2, gap: 0.08 }, summ: { wave: 'sawtooth', from: 190, to: 235, time: 0.35, gain: 0.05, soft: 1100, vibrato: 0.06, gap: 0.3 },
  bluete: { wave: 'triangle', from: 660, time: 0.18, gain: 0.17, arp: [0, 7], echo: 0.4 }, bereit: { wave: 'triangle', from: 660, time: 0.45, gain: 0.25, arp: [0, 4, 7, 12, 16], echo: 0.5 },
  super: { wave: 'sawtooth', from: 130, to: 820, time: 0.5, gain: 0.2, soft: 2200, echo: 0.4, and: { wave: 'noise', from: 400, to: 5000, time: 0.5, gain: 0.3 } },
  graetsche: { wave: 'noise', from: 900, to: 2600, time: 0.22, gain: 0.15, gap: 0.1 }, klau: { wave: 'triangle', from: 440, to: 880, time: 0.1, gain: 0.2 }, weg: { wave: 'triangle', from: 420, to: 260, time: 0.13, gain: 0.16 }, sturz: { wave: 'sine', from: 210, to: 90, time: 0.16, gain: 0.3, and: { wave: 'triangle', from: 1400, to: 900, time: 0.18, gain: 0.06, vibrato: 0.1 } },
  bande: { wave: 'triangle', from: 170, to: 110, time: 0.1, gain: 0.3, vary: 2, gap: 0.07 }, pfosten: { wave: 'triangle', from: 1180, to: 1120, time: 0.55, gain: 0.32, echo: 0.5, and: { wave: 'square', from: 590, to: 580, time: 0.2, gain: 0.08 } }, prall: { wave: 'sine', from: 260, to: 150, time: 0.07, gain: 0.2, gap: 0.06 },
  halten: { wave: 'noise', from: 700, to: 300, time: 0.12, gain: 0.36, and: { wave: 'triangle', from: 392, time: 0.25, gain: 0.18, arp: [0, 5] } }, faust: { wave: 'sine', from: 320, to: 120, time: 0.14, gain: 0.4, and: { wave: 'noise', from: 1800, to: 500, time: 0.1, gain: 0.22 } },
  boing: { wave: 'sine', from: 180, to: 620, time: 0.26, gain: 0.3, vibrato: 0.08, echo: 0.2 }, loch: { wave: 'sine', from: 500, to: 90, time: 0.3, gain: 0.26 }, heraus: { wave: 'sine', from: 120, to: 640, time: 0.22, gain: 0.26 }, platsch: { wave: 'noise', from: 1100, to: 2800, time: 0.2, gain: 0.16, gap: 0.16 }, laub: { wave: 'noise', from: 3600, to: 5200, time: 0.18, gain: 0.12, gap: 0.14 }, blase: { wave: 'sine', from: 500, to: 1500, time: 0.09, gain: 0.25, and: { wave: 'noise', from: 3000, to: 900, time: 0.14, gain: 0.16 } },
  welle: { wave: 'noise', from: 500, to: 1500, time: 2.2, gain: 0.24, attack: 0.9 }, wind: { wave: 'noise', from: 600, to: 1300, time: 1.8, gain: 0.16, attack: 0.7 },
  pfiff: { wave: 'square', from: 2350, to: 2350, time: 0.3, gain: 0.07, vibrato: 0.05, soft: 5000 }, abpfiff: { wave: 'square', from: 2350, to: 2300, time: 0.95, gain: 0.08, vibrato: 0.05, soft: 5000 },
  tor: { wave: 'triangle', from: 523, time: 0.9, gain: 0.3, arp: [0, 4, 7, 12, 7, 12, 16, 19], echo: 0.5 }, gegentor: { wave: 'triangle', from: 440, time: 0.8, gain: 0.2, arp: [0, -2, -5, -9], echo: 0.4 },
  jubel: { wave: 'noise', from: 900, to: 1300, time: 2.6, gain: 0.34, attack: 0.18, and: { wave: 'noise', from: 2200, to: 1800, time: 2, gain: 0.14, attack: 0.1 } }, raunen: { wave: 'noise', from: 620, to: 420, time: 1.1, gain: 0.24, attack: 0.16, gap: 0.8 },
  stern: { wave: 'triangle', from: 784, time: 0.4, gain: 0.26, arp: [0, 5, 12], echo: 0.5 }, sieg: { wave: 'triangle', from: 523, time: 1.3, gain: 0.3, arp: [0, 4, 7, 12, 7, 12, 16, 19, 24], echo: 0.5 }, verloren: { wave: 'triangle', from: 392, time: 1, gain: 0.22, arp: [0, -1, -3, -5], echo: 0.4 }, neu: { wave: 'triangle', from: 587, time: 0.8, gain: 0.28, arp: [0, 4, 7, 11, 14, 19], echo: 0.6 }, rede: { wave: 'triangle', from: 420, to: 520, time: 0.05, gain: 0.12, vary: 5, gap: 0.05 },
});
export type Ton = keyof typeof SFX;

/** The murmur of the seats. It swells with the danger in front of the goals. */
export class Publikum {
  private g: GainNode | null = null; private bp: BiquadFilterNode | null = null; private src: AudioBufferSourceNode | null = null; private ziel = -1;
  constructor(private a: Audio) {}
  setze(laut: number) {
    if (!this.g) {
      if (laut <= 0) return; const o = this.a.open(); if (!o || o.context.state !== 'running') return; const c = o.context, n = c.sampleRate * 3, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); let p = 0;
      for (let i = 0; i < n; i++) { p = p * 0.94 + (Math.random() * 2 - 1) * 0.24; d[i] = p * (0.75 + 0.25 * Math.sin((i / c.sampleRate) * 9) * Math.sin((i / c.sampleRate) * 4.2)); } for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] = d[i] * k + d[n - 4000 + i] * (1 - k); }
      this.src = c.createBufferSource(); this.src.buffer = buf; this.src.loop = true; this.src.loopEnd = 3 - 4000 / c.sampleRate; this.bp = c.createBiquadFilter(); this.bp.type = 'bandpass'; this.bp.frequency.value = 650; this.bp.Q.value = 0.6; this.g = c.createGain(); this.g.gain.value = 0; this.src.connect(this.bp).connect(this.g).connect(o.effects); this.src.start();
    }
    if (Math.abs(laut - this.ziel) < 0.02 && laut !== 0) return; if (laut === this.ziel) return; this.ziel = laut; const t = this.g.context.currentTime; this.g.gain.setTargetAtTime(laut * 0.2, t, 0.35); this.bp!.frequency.setTargetAtTime(520 + laut * 700, t, 0.4);
  }
  stop() { try { this.src?.stop(); } catch { /* never started */ } this.g?.disconnect(); }
}
