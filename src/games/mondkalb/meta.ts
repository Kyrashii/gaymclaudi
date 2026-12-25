import type { GameMeta } from '@kit/game';

export default {
  title: 'Mondkalb',
  tagline: 'Dreh die Sonne, bleib im Schatten',
  shelf: 'knobeln', genre: 'Schattenrätsel',
  about: 'Ein kleines Kalb ist vom Mond gefallen und verträgt kein Sonnenlicht. Dreh die Sonne, lass die Schatten wandern und bring es über Schattenbrücken nach Hause. Kisten, Sonnenblumen, Katzen und Wolken helfen mit, und die kleine Schwester Flocke macht dir jeden Schritt nach. Mit deinen Sternen richtest du dem Kalb einen Garten auf dem Mond ein, und in der Werkstatt baust du eigene Rätsel für Freunde.',
  added: '2026-12-23',
  colors: { night: '#2b2a5e', glow: '#ffd566' },
  facts: ['132 Rätsel in 11 Welten', 'Jeden Tag ein neues Rätsel', 'Mondgarten zum Einrichten', 'Eigene Rätsel bauen und teilen'],
  cover: { frames: 6, fps: 6 },
  view: { short: 216 },
} satisfies GameMeta;
