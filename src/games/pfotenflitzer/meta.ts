import type { GameMeta } from '@kit/game';

export default {
  title: 'Pfotenflitzer',
  tagline: 'Acht Pfoten, acht Kisten, ein Pokal',
  shelf: 'flink', genre: 'Kartrennen',
  about: 'Ein Kartrennen in 3D mit Krümel und seinen Freunden. Drifte durch fünfzehn Strecken von der Schafwiese bis zum Drachenberg, auch nachts und im Regen, besteh die Pfotenprüfung, wirf mit Wollknäueln und Marmelade und hol dir alle Pokale. Ein Daumen reicht, und zu zweit teilt ihr euch einfach das Handy.',
  added: '2026-12-23',
  colors: { night: '#24406b', glow: '#ffd35c' },
  facts: ['Allein oder zu zweit an einem Handy', '15 Strecken, 12 Fahrer', '25 Prüfungen mit Sternen'],
  cover: { frames: 6, fps: 8 },
  view: { pixel: false },
} satisfies GameMeta;
