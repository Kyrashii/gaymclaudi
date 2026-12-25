import type { GameMeta } from '@kit/game';

export default {
  title: 'Kullerputt',
  tagline: 'Minigolf mit Kugeln, die ein Gesicht haben',
  shelf: 'flink', genre: 'Minigolf',
  about: 'Zieh zurück, ziel und lass los: Kuller rollt durch Windmühlen, Wackelpudding, Kanonen und schwarze Löcher. 81 Bahnen in neun schwebenden Welten, vom Kleehügel bis zum Rummel bei Nacht, dazu Pokale gegen freche Rivalen, Spiegelbahnen, 36 Kunststücke, eine Tagesrunde, ein Dauerlauf und Partien zu mehrt an einem Handy. Und im Baukasten entstehen eigene Bahnen, die du per Link verschickst.',
  added: '2026-12-23',
  colors: { night: '#2d4a75', glow: '#ffcf4a' },
  facts: ['Ein Daumen reicht', '81 Bahnen in 9 Welten', 'Eigene Bahnen bauen'],
  cover: { frames: 6, fps: 6 },
  view: { pixel: false },
} satisfies GameMeta;
