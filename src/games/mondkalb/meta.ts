import type { GameMeta } from '@kit/game';

export default {
  title: 'Mondkalb',
  tagline: 'Dreh die Sonne, bleib im Schatten',
  about: 'Ein kleines Kalb ist vom Mond gefallen und verträgt kein Sonnenlicht. Dreh die Sonne, lass die Schatten wandern und bring es über Schattenbrücken nach Hause. Kisten, Sonnenblumen, Katzen und Wolken helfen mit.',
  added: '2026-12-23',
  colors: { night: '#2b2a5e', glow: '#ffd566' },
  facts: ['120 Rätsel in 10 Welten', 'Jeden Tag ein neues Rätsel', 'Hüte fürs Kalb'],
  cover: { frames: 6, fps: 6 },
  view: { short: 216 },
} satisfies GameMeta;
