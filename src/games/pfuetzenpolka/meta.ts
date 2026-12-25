import type { GameMeta } from '@kit/game';

export default {
  title: 'Pfützenpolka',
  tagline: 'Wo Regen fällt, spielt Musik',
  shelf: 'flink', genre: 'Rhythmus',
  about: 'Der Regen ist stumm geworden. Eine Band in Gummistiefeln zieht los und bringt ihm das Klingen wieder bei: tippen, halten, gleiten, wegwischen und trommeln. 21 eigene Lieder von Polka bis Drum and Bass, fünf Duelle, jeden Tag ein neues Lied, endloser Dauerregen und eine Werkstatt für eigene Lieder.',
  added: '2026-12-24',
  colors: { night: '#2c3f73', glow: '#ffd23f' },
  facts: ['21 eigene Lieder', 'Vier Stufen, eine geht mit einem Daumen', 'Stellt sich auf dein Handy ein'],
  cover: { frames: 8, fps: 8 },
  view: { short: 212 },
} satisfies GameMeta;
