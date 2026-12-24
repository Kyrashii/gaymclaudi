import type { Audio, Sfx } from '@kit/audio';

const s = <T extends Record<string, Sfx>>(x: T) => x;
export const SFX = s({
  tap: { wave: 'triangle', from: 520, to: 700, time: 0.07, gain: 0.22 },
  back: { wave: 'triangle', from: 520, to: 340, time: 0.09, gain: 0.2 },
  nope: { wave: 'square', from: 180, to: 140, time: 0.13, gain: 0.09, soft: 900 },
  buy: { wave: 'triangle', from: 523, time: 0.32, gain: 0.24, arp: [0, 4, 7, 12], echo: 0.4 },
  wear: { wave: 'sine', from: 380, to: 760, time: 0.12, gain: 0.22 },
  hit: { wave: 'sine', from: 760, to: 1500, time: 0.05, gain: 0.13, gap: 0.01 },
  empty: { wave: 'sine', from: 260, to: 190, time: 0.06, gain: 0.1, gap: 0.05 },
  roll: { wave: 'noise', from: 2600, to: 1400, time: 0.06, gain: 0.2, gap: 0.03 },
  flick: { wave: 'noise', from: 900, to: 4200, time: 0.12, gain: 0.12, attack: 0.02 },
  miss: { wave: 'sine', from: 210, to: 120, time: 0.12, gain: 0.18, gap: 0.12 },
  rainbow: { wave: 'triangle', from: 784, time: 0.5, gain: 0.15, arp: [0, 4, 7, 12, 16, 19], echo: 0.6 },
  star: { wave: 'triangle', from: 659, time: 0.34, gain: 0.24, arp: [0, 5, 12], echo: 0.5 },
  crown: { wave: 'triangle', from: 523, time: 0.9, gain: 0.24, arp: [0, 4, 7, 12, 16, 24], echo: 0.7 },
  wish: { wave: 'triangle', from: 587, time: 0.5, gain: 0.2, arp: [0, 7, 9, 14], echo: 0.6 },
  over: { wave: 'triangle', from: 440, time: 0.9, gain: 0.22, arp: [0, -2, -4, -7], echo: 0.5 },
  talk: { wave: 'square', from: 330, to: 390, time: 0.05, gain: 0.06, soft: 1800, vary: 5, gap: 0.05 },
});
export type SfxName = keyof typeof SFX;
export const play = (audio: Audio, name: SfxName, pitch = 0) => audio.sfx(SFX[name], pitch);
