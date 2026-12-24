import type { GameMeta } from '@kit/game';

export default {
  title: 'Kullerputt',
  tagline: 'Minigolf mit Kugeln, die ein Gesicht haben',
  about: 'Zieh zurück, ziel und lass los: Kuller rollt durch Windmühlen, Wackelpudding, Kanonen und schwarze Löcher. 63 Bahnen in sieben schwebenden Welten, dazu Spiegelbahnen, 28 Kunststücke, eine Tagesrunde, ein Dauerlauf und Partien zu mehrt an einem Handy.',
  added: '2026-12-23',
  colors: { night: '#2d4a75', glow: '#ffcf4a' },
  facts: ['Ein Daumen reicht', '63 Bahnen in 7 Welten', 'Zu viert an einem Handy'],
  cover: { frames: 6, fps: 6 },
  view: { pixel: false },
} satisfies GameMeta;
