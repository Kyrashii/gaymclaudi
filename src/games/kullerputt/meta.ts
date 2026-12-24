import type { GameMeta } from '@kit/game';

export default {
  title: 'Kullerputt',
  tagline: 'Minigolf mit Kugeln, die ein Gesicht haben',
  about: 'Zieh zurück, ziel und lass los: Kuller rollt durch Windmühlen, Wackelpudding, Kanonen und schwarze Löcher. 54 Bahnen in sechs schwebenden Welten, dazu Spiegelbahnen, eine Tagesrunde und ein Dauerlauf.',
  added: '2026-12-23',
  colors: { night: '#2d4a75', glow: '#ffcf4a' },
  facts: ['Ein Daumen reicht', '54 Bahnen in 6 Welten', '26 Kugeln zum Sammeln'],
  cover: { frames: 6, fps: 6 },
  view: { pixel: false },
} satisfies GameMeta;
