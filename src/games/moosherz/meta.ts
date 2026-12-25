import type { GameMeta } from '@kit/game';

export default {
  title: 'Moosherz',
  tagline: 'Eine Haselmaus, eine Nadel, ein ganzes Tal',
  shelf: 'abenteuer', genre: 'Abenteuer',
  about: 'Jemand hat der Alten Linde das Moosherz gestohlen, und das Tal verliert seine Farbe. Zieh mit Haselmaus Mirle los: erkunde Wald, See, Dünen und Schneegipfel, löse die Rätsel der Dungeons, fang nachts Glühwürmchen und lauf um Medaillen.',
  added: '2026-12-23',
  colors: { night: '#1f3a35', glow: '#d6f08a' },
  facts: ['Fünf Dungeons, ein Tal', 'Tag, Nacht und Wettläufe', 'Speichert von allein'],
  cover: { frames: 6, fps: 6 },
  view: { short: 208 },
} satisfies GameMeta;
