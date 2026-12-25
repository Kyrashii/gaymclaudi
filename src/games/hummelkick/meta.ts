import type { GameMeta } from '@kit/game';

export default {
  title: 'Hummelkick',
  tagline: 'Fußball mit einer Hummel, die fliegen will',
  shelf: 'flink', genre: 'Fußball',
  about: 'Hilde ist eine Hummel und zu rund zum Fliegen. Es sei denn, jemand schießt sie. Also gründen Hamster, Igel, Maus und Marienkäfer einen Fußballverein. Kurze Spiele, Kurvenschüsse mit dem Daumen, Brummschüsse mit Schleifen, Tunneln und Blasen, und acht Plätze, von der Pfützenwiese bis zum Mond.',
  added: '2026-12-24',
  colors: { night: '#1d4a3c', glow: '#ffc93c' },
  facts: ['90 Sekunden pro Spiel', '32 Spiele, 16 Spieler, 24 Freistöße', 'Jeden Tag ein neuer Pokal'],
  cover: { frames: 8, fps: 9 },
  view: { short: 216 },
} satisfies GameMeta;
