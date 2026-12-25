import type { GameMeta } from '@kit/game';

export default {
  title: 'Mumpeltal',
  tagline: 'Fünfzig kleine Freunde und ein verlorenes Lied',
  shelf: 'abenteuer', genre: 'Monster sammeln',
  about: 'Die große Spieluhr ist verstummt, und niemand im Tal kann mehr schlafen. Freunde dich mit fünfzig Mumpeln an, lass sie sich entwickeln, kämpfe im Takt gegen vier Klanghüter und bring das Schlaflied zurück.',
  added: '2026-12-23',
  colors: { night: '#2b2352', glow: '#ffc96b' },
  facts: ['50 Mumpel zum Sammeln', 'Abenteuer für viele Stunden', 'Eigene Wiese zum Einrichten'],
  cover: { frames: 6, fps: 6 },
  view: { short: 216 },
} satisfies GameMeta;
